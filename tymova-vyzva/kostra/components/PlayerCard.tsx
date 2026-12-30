"use client";
import { days, fmt } from "@/lib/czech";
import { drills, tally } from "@/lib/drills";
import { useBadges, useGame } from "./game-context";
import { Jersey } from "./Jersey";
import { PassButton } from "./Passes";
import { Avatar, Dialog, Patch, WornBadge } from "./ui";
import "./player-card.css";

/** A teammate's card: what the ranking already knows, the badges and a pass. */
export function PlayerCard({ id, onClose }: { id: string; onClose: () => void }) {
  const { s, showBadge } = useGame();
  const badgesOf = useBadges();
  const p = s.rankings.find(player => player.id === id);
  if (!p) return null;
  const badges = badgesOf(p.badges);
  return <Dialog label={"Karta: " + p.name} className="player-card" onClose={onClose}>
    <header data-long={p.name.length > 9 || undefined}>
      <Avatar id={p.avatar} name={p.name} size={72} />
      <h2>{p.name}<WornBadge code={p.worn} size={30} /></h2>
      <Jersey number={p.jersey_number} size={64} />
    </header>
    <PassButton to={p} />
    <dl className="facts">
      <div className="big"><dt>Body</dt><dd>{fmt(p.stats.points)}</dd></div>
      <div className="big"><dt>Dnes</dt><dd>{fmt(p.stats.today.points)}</dd></div>
      <div className="big"><dt>Série</dt><dd>{days(p.stats.streak)}</dd></div>
      {drills.map(d => <div key={d.key}><dt>{d.name}</dt><dd>{tally(d, p.stats.amounts[d.key] ?? 0)}</dd></div>)}
    </dl>
    <h3>Odznaky <span>{badges.length}</span></h3>
    {badges.length ? <ul className="card-badges">{badges.map(badge => <li key={badge.code}>
      <button type="button" aria-label={badge.title} onClick={() => showBadge(badge.code, p.name)}><Patch art={badge.art} step={badge.step} size={52} /></button></li>)}</ul>
      : <p className="muted">První teprve přijde.</p>}
  </Dialog>;
}
