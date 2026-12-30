"use client";
import { useEffect, useState } from "react";
import { afterPoints } from "./scene/feedback";
import { badgeTask } from "@/lib/badges";
import { playSound } from "@/lib/sound";
import { useBadges, useGame } from "./game-context";
import { Dialog, Patch } from "./ui";
import "./album.css";

/** A badge opened outside the album: what it is and whose. */
export function BadgeCard({ code, owner, onClose }: { code: string; owner?: string; onClose: () => void }) {
  const { s } = useGame(), [badge] = useBadges()([code]);
  if (!badge) return null;
  return <Dialog label={badge.title} className="badge-card" onClose={onClose}>
    <Patch art={badge.art} step={badge.step} size={150} />
    <h2>{badge.title}</h2>
    <p><em>Úkol:</em> {badge.secret ? badge.description : badgeTask(code, s)}</p>
    {owner && <p className="badge-owner">Ve sbírce: {owner}</p>}
  </Dialog>;
}

/** The moment a badge is won, whatever earned it. */
export function NewBadges({ codes, onClose }: { codes: string[]; onClose: () => void }) {
  const { s } = useGame();
  const badges = useBadges()(codes);
  const [ready, setReady] = useState(false);
  useEffect(() => afterPoints(() => { setReady(true); playSound("odmena"); }, 450), []);
  if (!ready || !badges.length) return null;
  const title = badges.length > 1 ? "Máš nové odznaky!" : "Máš nový odznak!";
  return <Dialog label={title} className="badge-card new-badges" onClose={onClose}>
    {close => <>
      <h2>{title}</h2>
      <ul data-count={Math.min(badges.length, 4)}>{badges.map(badge => <li key={badge.code}>
        <Patch art={badge.art} step={badge.step} size={badges.length > 1 ? 92 : 150} />
        <strong>{badge.title}</strong><span><em>Úkol:</em> {badge.secret ? badge.description : badgeTask(badge.code, s)}</span></li>)}</ul>
      <button type="button" className="main-button" onClick={close}>Paráda!</button>
      {!s.worn && <p className="badge-owner">V Odznacích si můžeš jeden dát ke jménu.</p>}
    </>}
  </Dialog>;
}
