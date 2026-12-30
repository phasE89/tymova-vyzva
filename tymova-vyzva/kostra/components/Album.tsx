"use client";
import { useState } from "react";
import type { BadgeProgress } from "@/lib/types";
import { albumBadges } from "@/lib/badges";
import { api, message } from "@/lib/client";
import { fmt, outOf } from "@/lib/czech";
import { clock, everyDrill } from "@/lib/drills";
import { dayOf } from "@/lib/scoring";
import { playSound } from "@/lib/sound";
import { dayDigits } from "./dates";
import { useGame } from "./game-context";
import { Choice, Dialog, Meter, Patch } from "./ui";
import "./album.css";

const pages = [["cviky", "Cviky"], ["vydrz", "Výdrž"], ["tym", "Tým"], ["tajne", "Tajné"]] as const;
const secretly = (badge: BadgeProgress) => badge.page === "tajne" && !badge.unlocked;

/** Badges for a drill counted in seconds show a time. */
function progressText(badge: BadgeProgress) {
  const timed = everyDrill.some(d => d.unit === "seconds" && badge.code.startsWith(`drill_${d.key}_`));
  const text = timed ? clock : fmt;
  return text(Math.min(badge.value, badge.target)) + " / " + text(badge.target);
}

export function Album() {
  const { s } = useGame();
  const badges = albumBadges(s);
  const [page, setPage] = useState<BadgeProgress["page"]>("cviky");
  const [picked, setPicked] = useState<string>();
  const open = badges.find(b => b.code === picked);
  return <section className="album">
    <header className="album-head"><h1>Odznaky</h1><p>{outOf(badges.filter(b => b.unlocked).length, badges.length)}</p></header>
    <Choice label="Stránky alba" value={page} options={pages} onPick={setPage} />
    <ul className="shelf">{badges.filter(b => b.page === page).map(b => <li key={b.code}>
      <button type="button" className={"slot" + (b.unlocked ? " won" : "") + (secretly(b) ? " secret" : "")}
        aria-label={secretly(b) ? "Tajný odznak" : b.title + (b.unlocked ? ", máš ho" : ", " + progressText(b))}
        onClick={() => { playSound(b.unlocked ? "odznak" : "tuk"); setPicked(b.code); }}>
        <Patch art={b.art} step={b.step} size={84} />
        <strong>{secretly(b) ? "???" : b.title}</strong>
        {b.unlocked ? s.worn === b.code && <small>u jména</small> : !secretly(b) && b.target > 1 && <Meter label={b.title} value={b.value} max={b.target} />}
      </button></li>)}</ul>
    {open && <BadgeDetail key={open.code} badge={open} onClose={() => setPicked(undefined)} />}
  </section>;
}

/** The badge's own card. The front shows how far it is; a tap turns it over to the hint. */
function BadgeDetail({ badge, onClose }: { badge: BadgeProgress; onClose: () => void }) {
  const { s, refresh } = useGame();
  const [turned, setTurned] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const worn = s.worn === badge.code, since = s.badges.find(b => b.code === badge.code)?.unlocked_at;
  async function wear() {
    setBusy(true);
    setError("");
    try {
      await api("/api/wear", { badge: worn ? null : badge.code, expected_player_id: s.me.id });
      playSound(worn ? "minus" : "odznak");
      await refresh();
    } catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }
  const title = secretly(badge) ? "Tajný odznak" : badge.title;
  return <Dialog label={title} className="badge-card" onClose={onClose}>
    <button type="button" className={"flip" + (turned ? " turned" : "") + (badge.unlocked ? " won" : "") + (secretly(badge) ? " secret" : "")}
      aria-label={title + ". Otočit kartu."} onClick={() => { playSound("otocka"); setTurned(!turned); }}>
      <span className="flip-front" aria-hidden={turned}>
        <Patch art={badge.art} step={badge.step} size={150} />
        <strong>{title}</strong>
        <span>{badge.unlocked ? "Máš ho" + (since ? " od " + dayDigits(dayOf(since)) : "") : secretly(badge) ? "Otoč kartu, najdeš nápovědu." : progressText(badge)}</span>
      </span>
      <span className="flip-back" aria-hidden={!turned}>
        <em>{badge.unlocked ? "Splněný úkol" : secretly(badge) ? "Nápověda" : "Jak ho získat"}</em>
        <strong>{title}</strong>
        <span>{badge.description}</span>
      </span>
    </button>
    <p className="flip-hint" aria-hidden="true">Klepnutím kartu otočíš</p>
    {badge.unlocked && !s.guest && <button type="button" className="main-button" disabled={busy} onClick={() => void wear()}>{worn ? "Sundat ze jména" : "Nosit u jména"}</button>}
    {error && <p className="error" role="alert">{error}</p>}
  </Dialog>;
}
