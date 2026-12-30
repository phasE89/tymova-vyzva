"use client";
import { useEffect, useState } from "react";
import { Check, Star, Undo2 } from "lucide-react";
import config from "@/vyzva.config";
import { byMotif, PASS, PASS_PICTURE } from "@/lib/motif";
import type { PlayerState, RankedPlayer } from "@/lib/types";
import { api, memory, message } from "@/lib/client";
import { playSound } from "@/lib/sound";
import { when } from "./dates";
import { useGame } from "./game-context";
import { Avatar } from "./ui";

const Back = byMotif(Undo2, Star);

/** Waiting passes the profile has not shown yet: the number on its tab. */
export function useFreshPasses(s: PlayerState | null | undefined, shown: boolean) {
  const waiting = s?.passes?.waiting ?? [], key = "prihravky:" + s?.me.id;
  const newest = waiting.reduce((last, p) => p.created_at > last ? p.created_at : last, "");
  const [seen, setSeen] = useState("");
  useEffect(() => { if (s) setSeen(memory.get(key) ?? ""); }, [key, !s]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!shown || !newest || newest <= seen) return;
    memory.set(key, newest);
    setSeen(newest);
  }, [shown, newest, seen, key]);
  return waiting.filter(p => p.created_at > seen).length;
}

/** A small nudge on a teammate's card: one a day to each. */
export function PassButton({ to }: { to: RankedPlayer }) {
  const { s, refresh } = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!config.features.passes || !s.passes || s.guest || to.id === s.me.id) return null;
  const sent = s.passes.sent_today.includes(to.id);
  async function send() {
    setBusy(true);
    setError("");
    try {
      await api("/api/pass", { to: to.id, expected_player_id: s.me.id });
      playSound("kop");
      await refresh();
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }
  return <div className="pass">
    <button type="button" className={"main-button" + (sent ? " sent" : "")} disabled={busy || sent} onClick={() => void send()}>
      {sent ? <><Check aria-hidden="true" />{PASS.sent}</> : <><img src={PASS_PICTURE} width="24" height="24" alt="" />{PASS.send}</>}</button>
    {!s.passes.sent && <p className="pass-first">{to.name} ji uvidí v profilu {PASS.may}.</p>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}

/** Passes from teammates that wait in the profile: send them back, or let them be. */
export function WaitingPasses() {
  const { s, refresh } = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const waiting = s.passes?.waiting ?? [];
  if (!config.features.passes || s.guest || !waiting.length) return null;
  async function send(url: string, body: object) {
    setBusy(true);
    setError("");
    try {
      await api(url, { ...body, expected_player_id: s.me.id });
      if (url === "/api/pass-back") playSound("kop");
      await refresh();
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }
  return <section className="waiting" aria-labelledby="waiting-title">
    <h2 id="waiting-title"><img src={PASS_PICTURE} width="26" height="26" alt="" />{PASS.got}</h2>
    <ul>{waiting.map(pass => {
      const from = s.rankings.find(p => p.id === pass.from);
      return from && <li key={pass.id}>
        <Avatar id={from.avatar} name={from.name} size={40} />
        <p><strong>{from.name}</strong><span>{when(pass.created_at, s.today)}</span></p>
        <button type="button" disabled={busy} onClick={() => void send("/api/pass-back", { id: pass.id })}><Back aria-hidden="true" />{PASS.back}</button>
      </li>;
    })}</ul>
    <button type="button" className="quiet-button" disabled={busy} onClick={() => void send("/api/pass-seen", {})}>Nechat být</button>
    {error && <p className="error" role="alert">{error}</p>}
  </section>;
}
