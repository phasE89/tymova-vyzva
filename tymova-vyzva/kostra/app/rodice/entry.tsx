"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import config from "@/vyzva.config";
import { Crest } from "@/components/Crest";
import { asksForCode, codeFromLink, TeamCode } from "@/components/TeamCode";
import { api, message } from "@/lib/client";
import "@/components/login.css";
import { SHIRT } from "@/lib/motif";
import { byTeam, coach } from "@/lib/words";

/** The parents' entrance: the shared PIN opens the game to look at, nothing is stored. */
export function ParentsEntry({ player }: { player: boolean }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState<{ refused: string } | null>(null);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => { codeFromLink().catch(e => { if (asksForCode(e)) setLocked({ refused: message(e) }); }); }, []);

  async function enter(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await api("/api/guest/login", { pin });
      location.assign("/");
    } catch (e) {
      // The PIN stays typed under the code's screen.
      if (asksForCode(e)) setLocked({ refused: "" });
      else setError(message(e));
      setBusy(false);
      field.current?.select();
    }
  }
  return <main className="entry">
    <header className="entry-head"><Crest size={64} /><h1>{config.name}</h1><p>{config.team}</p></header>
    <section className="entry-paper">
      {locked ? <TeamCode refused={locked.refused} onDone={async () => setLocked(null)} />
      : <form className="entry-form" onSubmit={enter}>
        <h2>Vstup pro rodiče</h2>
        {player ? <>
          <p>Na tomhle zařízení {byTeam("je přihlášený hráč. Hra se otevře pod jeho jménem.", "je přihlášená hráčka. Hra se otevře pod jejím jménem.")}</p>
          <a className="main-button" href="/">Otevřít hru</a>
        </> : <>
          <p>Hra se otevře tak, jak ji vidí děti. Nic se neukládá.</p>
          <label>PIN od {coach.of}
            <input ref={field} name="pin" type="text" inputMode="numeric" autoComplete="off" required minLength={4} maxLength={8} pattern="[0-9]{4,8}"
              value={pin} onChange={event => setPin(event.target.value.replace(/\D/g, ""))} /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="main-button" type="submit" disabled={busy || pin.length < 4}>{busy ? "Otevírám…" : "Otevřít hru"}</button>
        </>}
      </form>}
      <p className="entry-links"><a href="/">{SHIRT.back}</a></p>
    </section>
  </main>;
}
