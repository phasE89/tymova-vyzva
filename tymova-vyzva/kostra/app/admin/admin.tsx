"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Download, Eye, LogOut } from "lucide-react";
import { api, ApiError, message } from "@/lib/client";
import type { AdminState } from "@/lib/types";
import config from "@/vyzva.config";
import { Activity } from "./activity";
import { Goals } from "./goals";
import { Logs } from "./logs";
import { Parents } from "./parents";
import { Prestart } from "./prestart";
import { Roster } from "./roster";
import { CoachContext, Field, Notice, type Save } from "./ui";
import { capital, coach } from "@/lib/words";

const TABS: readonly (readonly [id: string, name: string, view: () => ReactNode])[] = [
  ["deni", "Dění", () => <Activity />], ["soupiska", "Soupiska", () => <Roster />], ["treninky", "Tréninky", () => <Logs />],
  ["cil", "Cíl a odměny", () => <Goals />], ...(config.features.guests ? [["rodice", "Rodiče", () => <Parents />] as const] : []),
  ["start", "Před startem", () => <Prestart />],
];

export function Admin() {
  const [data, setData] = useState<AdminState | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [tab, setTab] = useState("deni");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  /** What the coach has to say yes to first, and what happens then. */
  const [doubt, setDoubt] = useState<{ text: string; yes: string; go: () => unknown } | null>(null);
  const unsaved = useRef(false), shown = useRef("");
  /** Asks first when something typed on this part of the page would be lost. */
  const leave = useCallback((go: () => unknown) => {
    if (unsaved.current) setDoubt({ text: "Změny ještě nejsou uložené.", yes: "Zahodit změny", go: () => { unsaved.current = false; setDoubt(null); return go(); } });
    else go();
  }, []);

  const load = useCallback(async () => {
    try {
      setData(await api<AdminState>("/api/admin"));
      setSignedOut(false);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) { setData(null); setSignedOut(true); }
      else setNote({ text: message(error), bad: true });
    }
  }, []);
  useEffect(() => {
    void load();
    const follow = () => {
      const next = location.hash.slice(1) || "deni";
      if (next === shown.current) return;
      if (unsaved.current) history.replaceState(null, "", "#" + shown.current);
      leave(() => { shown.current = next; if (location.hash.slice(1) !== next) history.replaceState(null, "", "#" + next); setTab(next); });
    };
    follow();
    addEventListener("hashchange", follow);
    const close = (event: BeforeUnloadEvent) => { if (unsaved.current) event.preventDefault(); };
    addEventListener("beforeunload", close);
    // Back from the game: the browser may show this page as it was left.
    const back = (event: PageTransitionEvent) => { if (event.persisted) { setBusy(false); void load(); } };
    addEventListener("pageshow", back);
    return () => { removeEventListener("hashchange", follow); removeEventListener("beforeunload", close); removeEventListener("pageshow", back); };
  }, [load, leave]);

  /** Sends one change and reads everything again. True when it was saved. */
  const save: Save = async (path, body, done) => {
    setBusy(true);
    setNote(null);
    setDoubt(null);
    try {
      await api("/api/" + path, body);
      // Off the screen at once, even when the next reading fails.
      if (path === "admin/logout") { setData(null); setSignedOut(true); return true; }
      await load();
      if (done) setNote({ text: done });
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.code === "confirm") setDoubt({ text: error.message, yes: "Uložit i tak", go: () => save(path, { ...body, confirm: true }, done) });
      else setNote({ text: message(error), bad: true });
      return false;
    } finally { setBusy(false); }
  };

  if (signedOut) return <SignIn busy={busy} note={note} save={save} />;
  if (!data) return <main className="coach"><Notice note={note} />{!note && <p className="soft">Načítám…</p>}</main>;
  const [id, name, view] = TABS.find(([key]) => key === tab) ?? TABS[0];
  return <CoachContext value={{ data, save, busy, unsaved }}>
    <main className="coach">
      <header className="coach-head">
        <h1>{data.settings.team_name}<small>Stránka pro {coach.whom}</small></h1>
        <button type="button" className="secondary" disabled={busy} onClick={() => leave(async () => { if (await save("admin/enter", {})) location.href = "/"; })}>
          <Eye aria-hidden="true" />Podívat se, jak hra vypadá</button>
      </header>
      <nav className="coach-tabs" aria-label="Části stránky">
        {TABS.map(([key, title]) => <a key={key} href={"#" + key} aria-current={key === id ? "page" : undefined} onClick={() => { setNote(null); setDoubt(null); }}>{title}</a>)}
      </nav>
      <Notice note={note} />
      {doubt && <div className="panel confirm" role="alertdialog" aria-label={doubt.text}>
        <p>{doubt.text}</p>
        <button type="button" className="primary" autoFocus onClick={() => setDoubt(null)}>Zpět k úpravám</button>
        <button type="button" className="secondary danger" disabled={busy} onClick={() => void doubt.go()}>{doubt.yes}</button>
      </div>}
      {/* The next tap takes the last message away, so it does not hang over other work. */}
      <section aria-label={name} key={id} onClickCapture={() => setNote(null)}>{view()}</section>
      <footer className="actions">
        <a className="secondary" href="/api/admin/export" download><Download aria-hidden="true" />Stáhnout výsledky</a>
        <button type="button" className="secondary" disabled={busy} onClick={() => leave(() => save("admin/logout", {}))}><LogOut aria-hidden="true" />Odhlásit</button>
      </footer>
    </main>
  </CoachContext>;
}

function SignIn({ busy, note, save }: { busy: boolean; note: { text: string; bad?: boolean } | null; save: Save }) {
  const [pin, setPin] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    void save("admin/login", { pin }).then(ok => { if (!ok) setPin(""); });
  }
  return <main className="coach">
    <form className="panel sign-in" onSubmit={submit}>
      <h1>{capital(coach.who)}<small>{config.team}</small></h1>
      <Field label={"PIN " + coach.of}>
        <input type="password" inputMode="numeric" autoComplete="current-password" autoFocus required value={pin} onChange={e => setPin(e.target.value)} />
      </Field>
      <Notice note={note} />
      <button className="primary" disabled={busy || !pin}>Přihlásit</button>
      <a className="soft" href="/">Zpátky do hry</a>
    </form>
  </main>;
}
