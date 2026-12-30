"use client";
import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import type { TrainingLog } from "@/lib/types";
import { api, message } from "@/lib/client";
import { counted, points } from "@/lib/czech";
import { workoutText } from "@/lib/drills";
import { DELETE_MINUTES } from "@/lib/limits";
import { clockTime, dayTitle } from "./dates";
import { useGame } from "./game-context";
import "./history.css";

const FIRST_DAYS = 5;
/** The page stops offering it a little sooner than the server does. */
const DELETE_MS = (DELETE_MINUTES - .5) * 60_000;

/** The player's trainings by day, the newest first. A fresh one can still be deleted. */
export function History() {
  const { s, refresh } = useGame();
  const [all, setAll] = useState(false);
  const [asking, setAsking] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 15_000);
    return () => clearInterval(timer);
  }, []);
  const byDay: Record<string, TrainingLog[]> = {};
  for (const log of [...s.logs].sort((a, b) => b.created_at.localeCompare(a.created_at))) (byDay[log.log_date] ??= []).push(log);
  const dates = Object.keys(byDay).sort().reverse();
  async function remove(id: string) {
    setBusy(true);
    setError("");
    try {
      await api("/api/delete-log", { id, expected_player_id: s.me.id });
      setAsking("");
    } catch (e) { setError(message(e)); }
    finally { await refresh(); setBusy(false); }
  }
  return <section className="paper history" aria-labelledby="history-title">
    <h2 id="history-title">Moje tréninky</h2>
    {!dates.length && <p className="muted">Po prvním zápisu tu uvidíš svůj trénink.</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {(all ? dates : dates.slice(0, FIRST_DAYS)).map(day => <div key={day} className="history-day">
      <h3><b>{dayTitle(day, s.today)}</b><span>{points(byDay[day].reduce((sum, log) => sum + log.awarded_points, 0))}</span></h3>
      <ul>{byDay[day].map(log => <li key={log.id}>
        <time dateTime={log.created_at}>{clockTime(log.created_at)}</time>
        <span>{workoutText(log.amounts)}{log.raw_points > 0 && !log.awarded_points && <small>nad denní limit</small>}</span>
        {now - Date.parse(log.created_at) < DELETE_MS && (asking === log.id
          ? <p className="history-ask"><span>Smazat tenhle zápis?</span><button type="button" disabled={busy} onClick={() => void remove(log.id)}>Smazat</button>
            <button type="button" disabled={busy} onClick={() => setAsking("")}>Nechat</button></p>
          : <button type="button" className="history-delete" aria-label="Smazat zápis" onClick={() => setAsking(log.id)}><Trash2 aria-hidden="true" /></button>)}
      </li>)}</ul>
    </div>)}
    {dates.length > FIRST_DAYS && !all && <button type="button" className="quiet-button" onClick={() => setAll(true)}>
      Ukázat i starší ({counted(dates.length - FIRST_DAYS, "den", "dny", "dní")})</button>}
  </section>;
}
