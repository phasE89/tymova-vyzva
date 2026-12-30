"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Check, CircleHelp, Lock } from "lucide-react";
import config from "@/vyzva.config";
import { byMotif } from "@/lib/motif";
import type { Amounts, TrainingResult } from "@/lib/types";
import { api, ApiError, guestMode, message } from "@/lib/client";
import { counted, fmt, points } from "@/lib/czech";
import { clock, drills, listed, workoutText } from "@/lib/drills";
import { loggingAllowed, playerStats, previewPoints, rawPoints } from "@/lib/scoring";
import { playSound } from "@/lib/sound";
import { amountsOf, emptyDraft, hasNumbers, loadDraft, saveDraft, type TrainingDraft } from "@/lib/training-draft";
import { challengeDay, dayDigits } from "./dates";
import { sendPoints } from "./scene/feedback";
import { DrillCard } from "./DrillCard";
import { useGame } from "./game-context";
import { TimeEntry } from "./TimeEntry";
import { Dialog } from "./ui";
import "./training.css";
import { coach } from "@/lib/words";

type Drill = typeof config.drills[number];
const cheers = [byMotif("Dobrá práce, takhle se hraje!", "Dobrá práce, takhle se trénuje!"), "Zase o kus blíž k poháru.",
  `Zápisník ${coach.of} má nový řádek.`, byMotif("Míč je v síti, trénink v kabině!", "Hvězda svítí, trénink je zapsaný!")];
/** The amount as a child reads it aloud: "2:00" looks like two o'clock. */
const said = (d: Drill, n: number) => d.unit !== "seconds" ? listed(d, n) : n < 60 ? counted(n, "vteřina", "vteřiny", "vteřin")
  : n % 60 ? clock(n) + "\u00a0min" : counted(n / 60, "minuta", "minuty", "minut");
/** With five drills the message stands under the bottom bar: it has to come up by itself. */
const intoView = (el: HTMLElement | null) => el?.scrollIntoView({ block: "nearest" });
/** After so many taps in a row a child wants a quicker way. */
const MANY_TAPS = 8;
const NEW_DAY = "Je nový den. Zkontroluj čísla a ulož je.";

/** What the saved training gave, shown in the button's place until the next number is typed. */
interface Receipt { id: string; done: string; gain: number; goal: boolean }

export function Training() {
  const { s, refresh } = useGame();
  const [draft, setDraft] = useState(() => loadDraft(s.me.id, s.today));
  // Quick taps share the newest draft even before React draws again.
  const latest = useRef(draft);
  const sending = useRef(false), missed = useRef(false);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");
  const [timing, setTiming] = useState<Drill | null>(null);
  const [rules, setRules] = useState(false);
  const taps = useRef({ key: "", count: 0 }), form = useRef<HTMLFormElement>(null);
  const [tip, setTip] = useState<Drill | null>(null);

  const store = useCallback((next: TrainingDraft) => {
    latest.current = next;
    saveDraft(s.me.id, hasNumbers(next) ? next : null);
    setDraft(next);
  }, [s.me.id]);
  const done = useCallback((next: Receipt) => {
    store(emptyDraft(s.today));
    setError("");
    setReceipt(next);
  }, [store, s.today]);

  useEffect(() => {
    // Numbers typed before midnight stay for the new day; nothing is sent by itself.
    if (draft.day !== s.today && !draft.requestId) {
      if (hasNumbers(draft)) setError(NEW_DAY);
      store({ ...draft, day: s.today });
    }
    // A training whose answer got lost on the way is confirmed as soon as it shows up in the history.
    const saved = draft.requestId && !sending.current ? s.logs.find(log => log.id === draft.requestId) : undefined;
    if (saved) done({ id: saved.id, done: workoutText(saved.amounts), gain: saved.awarded_points, goal: false });
  }, [s.today, s.logs, draft, store, done, busy]);

  // What was sent without a signal goes again by itself, also when the game is opened again; the server knows it by its id.
  useEffect(() => {
    const again = () => {
      missed.current = sending.current; // the signal came back while the last try was still dying
      if (latest.current.requestId && !sending.current) form.current?.requestSubmit();
    };
    if (navigator.onLine) again();
    addEventListener("online", again);
    return () => removeEventListener("online", again);
  }, []);

  // Only once the page has settled: without a signal a line comes up at its top too and would push this one under the tabs.
  useEffect(() => {
    if (busy || !missed.current) return;
    missed.current = false;
    if (latest.current.requestId) form.current?.requestSubmit();
  }, [busy]);
  useEffect(() => { if (error && !busy) intoView(form.current!.querySelector(".error")); }, [error, busy]);

  const amounts = amountsOf(draft.values);
  // What was already sent is judged by the server: a limit lowered meanwhile must not lock the form.
  const wrong = draft.requestId ? undefined : drills.find(d => !Number.isInteger(amounts[d.key]) || amounts[d.key] < 0 || amounts[d.key] > d.maxPerLog);
  const stats = s.rankings.find(p => p.id === s.me.id)?.stats ?? playerStats(s.logs, s.settings, s.today);
  const filled = hasNumbers(draft);
  const gain = wrong ? 0 : previewPoints(stats.today, amounts, s.settings);
  const open = loggingAllowed(s.settings, s.today);
  const locked = busy || !!draft.requestId || !open;
  const day = challengeDay(s.today, s.settings);
  const team = s.coach_entry ? " na zkoušku" : " pro tým";

  function edit(key: string, value: string, stepped = false) {
    if (latest.current.requestId || sending.current) return;
    setReceipt(null);
    setError("");
    if (!stepped) { setTip(null); taps.current.count = 0; }
    store({ ...latest.current, values: { ...latest.current.values, [key]: value } });
  }
  function step(drill: Drill, direction: 1 | -1, held: boolean) {
    taps.current = { key: drill.key, count: held || direction < 0 ? 0 : taps.current.key === drill.key ? taps.current.count + 1 : 1 };
    if (taps.current.count === MANY_TAPS) setTip(drill);
    const now = Math.trunc(Number(latest.current.values[drill.key]) || 0);
    edit(drill.key, String(Math.max(0, Math.min(drill.maxPerLog, now - now % drill.per + direction * drill.per)) || ""), true);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current || wrong || !filled || !open) return;
    sending.current = true;
    setBusy(true);
    setError("");
    setTip(null);
    taps.current.count = 0;
    // The id is stored before the request leaves: after a lost answer the same training is asked about, not added again.
    const sent = { ...latest.current, requestId: latest.current.requestId ?? crypto.randomUUID() };
    store(sent);
    try {
      const result = await api<TrainingResult>("/api/training", { id: sent.requestId, expected_player_id: s.me.id, expected_day: sent.day, amounts });
      playSound("ulozeno");
      done({ id: sent.requestId, done: workoutText(amounts), gain: result.awarded_points, goal: result.goal_reached });
    } catch (e) {
      if (!guestMode()) playSound("chyba");
      // Signed out, somebody else signed in, or too many tries: the training may already be stored and keeps its id.
      const waits = e instanceof ApiError && ([401, 408, 429].includes(e.status) || e.code === "other_player");
      if (waits) setError(message(e));
      else if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
        store({ ...sent, requestId: null });
        setError(message(e));
      } else setError(navigator.onLine ? "Potvrzení ještě nepřišlo. Klepni na Poslat znovu." : "Trénink počká tady. Až bude signál, pošle se sám.");
    } finally {
      await refresh();
      sending.current = false;
      setBusy(false);
    }
  }

  return <section className="training" aria-labelledby="training-title">
    <header className="training-head">
      <h1 id="training-title">Zapiš trénink</h1>
      <p>{day.date}<span>{day.status}</span></p>
    </header>
    {!open && <p className="training-closed"><Lock aria-hidden="true" />{s.today < s.settings.start_date
      ? "Zapisovat se začne " + dayDigits(s.settings.start_date) : "Výzva skončila. Díky, týme!"}</p>}
    {open && !s.guest && !s.logs.length && !receipt && <p className="training-hello">{config.coach.hello} <strong>{config.coach.sign}</strong></p>}
    <form onSubmit={submit} noValidate ref={form}>
      <div className="drill-deck" data-count={drills.length}>
        {drills.map((drill, i) => <DrillCard key={drill.key} drill={drill} index={i} value={draft.values[drill.key] ?? ""} locked={locked}
          invalid={wrong === drill} onStep={(direction, held) => step(drill, direction, held)} onType={value => edit(drill.key, value)}
          onTime={() => setTiming(drill)} />)}
      </div>
      {wrong ? <p className="training-hint" id="training-hint" role="status" ref={intoView}>{wrong.name}: zadej číslo od 0 do {fmt(wrong.maxPerLog)}.</p>
      : !receipt && <button className="save" data-sending={busy || undefined} type="submit" data-mascot-avoid disabled={busy || !filled || !open}>
        <strong>{busy ? "Ukládám…" : draft.requestId ? "Poslat znovu" : "Uložit trénink"}</strong>
        {filled && !busy && !draft.requestId && <span>{!gain ? "jen do profilu, dnešní body už máš" : gain < rawPoints(amounts) ? `+${points(gain)}, zbytek jen do profilu` : "+" + points(gain) + team}</span>}
      </button>}
      <div className={receipt ? "receipt" : "sr-only"} role="status" key={receipt?.id} ref={sendPoints} data-gain={receipt?.gain}>
        {receipt && <><Check aria-hidden="true" /><p><strong>Zapsáno! {receipt.gain ? "+" + points(receipt.gain) + team : "Je to v profilu."}</strong>
          <span>{receipt.done}</span>
          <em>{receipt.goal ? "Společný cíl je splněný! Klepni dole na pohár." : cheers[parseInt(receipt.id.slice(-4), 16) % cheers.length]}</em></p></>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {tip && !wrong && !error && <p className="training-tip" role="status">Jde to i rychleji: {tip.unit === "seconds" ? "klepni na čas" : "klepni na číslo"} a napiš ho, nebo plus podrž.</p>}
    </form>
    <button type="button" className="quiet-button" onClick={() => setRules(true)}><CircleHelp aria-hidden="true" />Jak získám body?</button>
    {timing && <TimeEntry drill={timing} value={amounts[timing.key]} onClose={() => setTiming(null)}
      onDone={seconds => edit(timing.key, seconds ? String(seconds) : "")} />}
    {rules && <Dialog label="Jak získám body?" className="rules" onClose={() => setRules(false)}>
      <h2>Jak získám body?</h2>
      <ul>{drills.map(d => <li key={d.key}><strong>{d.name}</strong>
        <span>{said(d, d.per)} = {points(d.points)}. Za den se počítá nejvýš {said(d, s.settings.drill_caps[d.key])}.</span></li>)}</ul>
      <p>Dnes máš <strong>{points(stats.today.points)}</strong>. Za jeden den jich můžeš získat nejvýš {fmt(s.settings.daily_point_cap)}, ať má tělo čas odpočívat. Do série stačí {fmt(s.settings.streak_min_points)}.</p>
      <p>Co uděláš navíc, uvidíš v profilu a počítá se do odznaků.</p>
      <p>Velké číslo nemusíš naklepat: klepni na něj a napiš ho, nebo plus podrž.</p>
    </Dialog>}
  </section>;
}
