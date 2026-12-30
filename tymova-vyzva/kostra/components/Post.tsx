"use client";
import { useEffect, useRef, useState } from "react";
import { Flag, SmilePlus, Trophy } from "lucide-react";
import config from "@/vyzva.config";
import type { FeedEvent } from "@/lib/types";
import { api, message } from "@/lib/client";
import { days, points } from "@/lib/czech";
import { workoutText } from "@/lib/drills";
import { playSound } from "@/lib/sound";
import { reaction } from "./scene/feedback";
import { when } from "./dates";
import { useBadges, useGame } from "./game-context";
import { Avatar, Patch, WornBadge } from "./ui";

const teamLines: Partial<Record<FeedEvent["kind"], (title?: string) => [heading: string, text: string]>> = {
  team_day: () => ["Dnešní týmový úkol", "Splněno! Tohle byla souhra."],
  milestone: title => ["Týmová odměna", title ? "Vybojovali jsme: " + title : "Máme ji!"],
  goal: () => ["Cíl splněn!", "Celý tým došel až k poháru."],
};

const family = (code: string) => code.replace(/_\d$/, "");
/** The one the reactions belong to: the training, otherwise the oldest, which stays when another badge joins. */
export const mainEvent = (group: FeedEvent[]) => group.find(e => e.kind === "training") ?? group[group.length - 1];

export function Post({ group }: { group: FeedEvent[] }) {
  const { s, showPlayer, showBadge } = useGame();
  const badgesOf = useBadges();
  const main = mainEvent(group);
  const team = teamLines[main.kind];
  if (team) {
    const [heading, text] = team(main.data.title);
    return <article className="post team-post">
      <div className="post-head">{main.kind === "team_day" ? <Flag aria-hidden="true" /> : <Trophy aria-hidden="true" />}
        <strong>{heading}</strong><time dateTime={main.created_at}>{when(main.created_at, s.today)}</time></div>
      <p>{text}</p>
      <Reactions event={main} />
    </article>;
  }
  const player = s.rankings.find(p => p.id === main.player_id);
  if (!player) return null;
  const mine = player.id === s.me.id;
  const won = badgesOf(group.flatMap(e => e.data.badges ?? []));
  // Two steps of one badge at once: the higher one says it all.
  const badges = won.filter(b => !won.some(other => family(other.code) === family(b.code) && other.code > b.code));
  const short = badges.length > 0 && !main.data.amounts;
  const streak = group.find(e => e.kind === "streak")?.data.days;
  const extras = [group.some(e => e.kind === "full_day") && "Dnes plný den!", streak && days(streak) + " v řadě!"].filter(Boolean);
  return <article className={"post" + (short ? " badge-post" : "")}>
    <div className="post-head">
      <Avatar id={player.avatar} name={player.name} size={44} />
      <p><button type="button" className="name-button" onClick={() => showPlayer(player.id)}>{player.name}</button><WornBadge code={player.worn} />
        <time dateTime={main.created_at}>{when(main.created_at, s.today)}</time></p>
      {!!main.data.points && <strong className="post-points" aria-label={points(main.data.points)}>+{main.data.points}</strong>}
    </div>
    {main.data.amounts && <p className="post-done">{workoutText(main.data.amounts)}</p>}
    {extras.length > 0 && <p className="post-extra">{extras.join(" ")}</p>}
    {badges.length > 0 && <ul className="post-badges" aria-label="Nové odznaky">{badges.map(badge => <li key={badge.code}>
      <button type="button" onClick={() => showBadge(badge.code, mine ? undefined : player.name)}><Patch art={badge.art} step={badge.step} size={44} /><span className={short && badges.length > 1 ? "sr-only" : undefined}>{badge.title}</span></button></li>)}</ul>}
    <Reactions event={main} own={mine} />
  </article>;
}

/** One reaction per player and post, none on one's own. The tap shows at once and goes back if it was refused. */
function Reactions({ event, own = false }: { event: FeedEvent; own?: boolean }) {
  const { s, refresh } = useGame();
  const { me } = s;
  const [picked, setPicked] = useState<string | null>();
  const [picking, setPicking] = useState(false);
  const [names, setNames] = useState(false);
  const [error, setError] = useState("");
  const sending = useRef(false);
  const palette = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!sending.current) setPicked(undefined); }, [event]);
  useEffect(() => { if (picking) palette.current?.querySelector("button")?.focus({ preventScroll: true }); }, [picking]);

  const stored = event.reactions.find(r => r.players.some(p => p.id === me.id))?.emoji ?? null;
  const mine = picked === undefined ? stored : picked;
  const shown = config.reactions.map(([emoji]) => ({
    emoji, players: [
      ...(event.reactions.find(r => r.emoji === emoji)?.players.filter(p => p.id !== me.id).map(p => p.name) ?? []),
      ...(mine === emoji ? [me.name] : []),
    ],
  })).filter(r => r.players.length);

  async function react(emoji: string) {
    setPicking(false);
    if (sending.current) return;
    sending.current = true;
    const enabled = mine !== emoji;
    playSound(enabled ? "reakce" : "minus");
    setPicked(enabled ? emoji : null);
    setError("");
    try {
      await api("/api/reaction", { event_id: event.id, emoji, enabled, expected_player_id: me.id });
      await refresh();
    } catch (e) {
      setPicked(undefined);
      setError(message(e));
    } finally { sending.current = false; }
  }

  if (own && !shown.length) return null;
  return <div className="reactions">
    <div className="reactions-row">
      {shown.length > 0 && <button type="button" className="reaction-pill" aria-expanded={names} onClick={() => setNames(!names)}
        aria-label={"Kdo reagoval: " + shown.map(r => r.emoji + " " + r.players.length).join(", ")}>
        {shown.map(r => <span key={r.emoji} ref={picked === r.emoji ? reaction : undefined} className={r.emoji === mine ? "mine" : ""}>{r.emoji}<b>{r.players.length}</b></span>)}</button>}
      {!own && !s.guest && <button type="button" className="react-button" aria-expanded={picking} aria-label={mine ? "Změnit reakci" : "Přidat reakci"}
        onClick={() => setPicking(!picking)}><SmilePlus aria-hidden="true" />{!shown.length && <span>Reagovat</span>}</button>}
    </div>
    {picking && <div className="palette" ref={palette} role="group" aria-label="Vyber reakci"
      onKeyDown={e => { if (e.key === "Escape") setPicking(false); }}>
      {config.reactions.map(([emoji, name]) => <button key={emoji} type="button" aria-label={name} aria-pressed={emoji === mine}
        onClick={() => void react(emoji)}>{emoji}</button>)}</div>}
    {names && shown.length > 0 && <ul className="reaction-names">{shown.map(r => <li key={r.emoji}><span>{r.emoji}</span>{r.players.join(", ")}</li>)}</ul>}
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
