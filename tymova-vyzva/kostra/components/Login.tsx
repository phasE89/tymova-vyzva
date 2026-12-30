"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Delete } from "lucide-react";
import config from "@/vyzva.config";
import type { PublicPlayer, Roster } from "@/lib/types";
import { api, ApiError, message } from "@/lib/client";
import { GUESSABLE_PIN, guessablePin } from "@/lib/pin-rules";
import { playSound } from "@/lib/sound";
import { Crest } from "./Crest";
import { dayDigits } from "./dates";
import { Jersey } from "./Jersey";
import { asksForCode, codeFromLink, TeamCode } from "./TeamCode";
import "./login.css";
import { SHIRT } from "@/lib/motif";
import { coach } from "@/lib/words";

const byName = new Intl.Collator("cs", { sensitivity: "base" });

/** Pick a shirt, then type the PIN: twice the first time. A locked game asks for the team's code first. */
export function Login({ onLogin }: { onLogin: () => Promise<void> }) {
  const [roster, setRoster] = useState<Roster>();
  const [who, setWho] = useState<PublicPlayer>();
  const [error, setError] = useState("");
  const [locked, setLocked] = useState<{ refused: string } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const left = useRef("");

  async function load() {
    setError("");
    let refused = "";
    try {
      await codeFromLink().catch(e => { if (!asksForCode(e)) throw e; refused = message(e); });
      const data = await api<Roster>("/api/roster");
      setLocked(null);
      data.players.sort((a, b) => byName.compare(a.name, b.name) || a.jersey_number - b.jersey_number);
      setRoster(data);
      return data.players;
    } catch (e) {
      if (asksForCode(e)) return void setLocked(old => ({ refused: refused || old?.refused || "" }));
      setLocked(null);
      setError(message(e));
    }
  }
  useEffect(() => { void load(); }, []);
  // Back from the PIN: the finger's place is the shirt that was picked.
  useEffect(() => {
    if (who) { left.current = who.id; scrollTo(0, 0); }
    else if (left.current) list.current?.querySelector<HTMLElement>(`[data-player="${left.current}"]`)?.focus();
  }, [who]);

  const waiting = roster && roster.today < roster.settings.start_date;
  return <main className="entry" id="obsah">
    <header className="entry-head">
      <Crest size={64} />
      <h1>{config.name}</h1>
      <p>{roster?.settings.team_name ?? config.team}</p>
      <p className="entry-about">{config.about}</p>
    </header>
    <section className="entry-paper">
      {locked ? <TeamCode key={locked.refused} refused={locked.refused} onDone={load} />
      : who ? <PinPad key={who.id + who.has_pin} who={who} onBack={() => setWho(undefined)} onLogin={onLogin}
        reload={async () => { const next = (await load())?.find(p => p.id === who.id); setWho(next); return next; }} />
      : <>
        <h2>{roster?.players.length === 0 ? "Zatím tu nikdo není." : SHIRT.choose}</h2>
        {waiting && <p className="entry-note">Výzva začíná {dayDigits(roster.settings.start_date)} PIN si můžeš nastavit už teď.</p>}
        {error && <p className="error" role="alert">{error} <button type="button" onClick={() => void load()}>Zkusit znovu</button></p>}
        {!roster && !error && <p className="empty" role="status">Načítám soupisku…</p>}
        {roster && <div className="shirts" ref={list}>
          {roster.players.map(p => <button key={p.id} type="button" className="shirt" data-player={p.id} data-long={p.name.length > 9 || undefined}
            aria-label={p.name + ", " + SHIRT.said + " " + p.jersey_number} onClick={() => { playSound("tuk"); setWho(p); }}>
            <Jersey number={p.jersey_number} size={84} /><strong>{p.name}</strong>
          </button>)}
        </div>}
      </>}
      {(locked || !who) && <p className="entry-links">
        {config.features.guests && <a href="/rodice">Vstup pro rodiče</a>}<a href="/admin">Pro {coach.whom}</a>
      </p>}
    </section>
  </main>;
}

function PinPad({ who, onBack, onLogin, reload }: {
  who: PublicPlayer; onBack: () => void; onLogin: () => Promise<void>; reload: () => Promise<PublicPlayer | undefined>;
}) {
  const [pin, setPin] = useState("");
  /** The new PIN from the first round; the second one has to match it. */
  const [first, setFirst] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(digits: string) {
    setBusy(true);
    try {
      await api("/api/login", { player_id: who.id, pin: digits, ...(first ? { confirm_pin: first } : {}) });
      playSound("vstup");
      await onLogin();
    } catch (e) {
      playSound("chyba");
      setError(message(e));
      setPin("");
      setFirst("");
      setBusy(false);
      // The coach may have reset the PIN or changed the roster while this screen was open.
      if (asksForCode(e) || (e instanceof ApiError && [404, 409].includes(e.status))) await reload();
    }
  }
  function type(digits: string) {
    if (busy || digits.length > 4) return;
    setPin(digits);
    setError("");
    if (digits.length < 4) return;
    if (who.has_pin || first === digits) return void send(digits);
    setPin("");
    const refusal = first ? "PINy se liší. Vymysli si PIN ještě jednou." : guessablePin(digits) ? GUESSABLE_PIN : "";
    if (refusal) playSound("chyba");
    setError(refusal);
    setFirst(refusal ? "" : digits);
  }
  const press = (key: string) => {
    playSound(key === "del" ? "minus" : "tuk");
    type(key === "del" ? pin.slice(0, -1) : pin + key);
  };
  const latest = useRef(press);
  latest.current = press;
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (/^\d$/.test(event.key)) latest.current(event.key);
      else if (event.key === "Backspace") latest.current("del");
      else if (event.key === "Escape") onBack();
    };
    addEventListener("keydown", keys);
    return () => removeEventListener("keydown", keys);
  }, [onBack]);

  return <div className="pin">
    <button type="button" className="back" onClick={onBack} disabled={busy}><ArrowLeft aria-hidden="true" />{SHIRT.back}</button>
    <div className="pin-who"><Jersey number={who.jersey_number} size={72} /><strong>{who.name}</strong></div>
    <h2 aria-live="polite">{who.has_pin ? "Zadej PIN ke hře" : first ? "Zadej PIN ještě jednou" : "Vymysli si PIN ke hře"}</h2>
    <p className="pin-hint">{who.has_pin ? SHIRT.inside : first ? "Stejné čtyři číslice, ať je to jisté."
      : "Čtyři číslice, které znáš jen ty. Zapamatuj si je."}</p>
    <p className="pin-dots" role="status" aria-label={"Zadané číslice: " + pin.length + " ze 4"}>
      {[0, 1, 2, 3].map(i => <i key={i} className={i < pin.length || busy ? "on" : ""} />)}</p>
    {error && <p className="error" role="alert">{error}</p>}
    <div className="keypad">
      {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map(key => key === "" ? <span key="mezera" />
        : <button key={key} type="button" disabled={busy} aria-label={key === "del" ? "Smazat číslici" : key} onClick={() => press(key)}>
          {key === "del" ? <Delete aria-hidden="true" /> : key}</button>)}
    </div>
    {who.has_pin && <p className="pin-help">Zapomenutý PIN? Napiš {coach.to}, zruší ho a vymyslíš si nový.</p>}
  </div>;
}
