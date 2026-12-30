"use client";
import { useState, useSyncExternalStore } from "react";
import { Flame, LogOut, Medal, Pencil, Volume2, VolumeX } from "lucide-react";
import config from "@/vyzva.config";
import { avatars } from "@/lib/avatars";
import { api, message } from "@/lib/client";
import { days, fmt } from "@/lib/czech";
import { drills, tally } from "@/lib/drills";
import { challengeDates, fullDayPoints, playerStats } from "@/lib/scoring";
import { onSoundSetting, playSound, setSoundOn, soundOn } from "@/lib/sound";
import { dayDigits, weekColumn } from "./dates";
import { useGame } from "./game-context";
import { History } from "./History";
import { Jersey } from "./Jersey";
import { WaitingPasses } from "./Passes";
import { Avatar, Dialog, WornBadge } from "./ui";
import "./profile.css";
import { byTeam, coach } from "@/lib/words";

export function Profile() {
  const { s, logout } = useGame();
  const [choosing, setChoosing] = useState(false);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);
  const stats = playerStats(s.logs, s.settings, s.today);
  async function leave() {
    setLeaving(true);
    try { await logout(); }
    catch (e) { setError(message(e)); setLeaving(false); }
  }
  const out = <button type="button" className="more-button" disabled={leaving} onClick={() => void leave()}><LogOut aria-hidden="true" />{s.guest ? "Odejít" : "Odhlásit se"}</button>;
  if (s.guest) return <section className="profile">
    <h1>Profil</h1>
    <p className="empty">Každé dítě tu má svoji kartu, dny výzvy, historii a obrázek. Jak se vede tomu vašemu, uvidíte v Žebříčku. Úplně dole je celý tým podle abecedy, klepněte na jeho jméno.</p>
    <div className="profile-end"><SoundSwitch />{out}</div>
  </section>;
  return <section className="profile">
    <h1 className="sr-only">Profil</h1>
    <div className="record">
      <WaitingPasses />
      <header className="ticket" data-long={s.me.name.length > 8 || undefined}>
        <button type="button" className="ticket-face" aria-label="Změnit obrázek" onClick={() => setChoosing(true)}>
          <Avatar id={s.me.avatar} name={s.me.name} size={92} /><span><Pencil aria-hidden="true" /></span></button>
        <div className="ticket-name"><h2>{s.me.name}<WornBadge code={s.worn} size={30} /></h2>
          <p><Flame aria-hidden="true" />{stats.streak ? days(stats.streak) + " v řadě" : stats.longest_streak ? "Nová série čeká" : "Zatím bez série"}</p>
          <p><Medal aria-hidden="true" /><a href="#odznaky">Odznaky: {s.badges.length}</a></p></div>
        <div className="ticket-stub"><Jersey number={s.me.jersey_number} size={64} /><strong>{fmt(stats.points)}</strong><span>bodů</span></div>
      </header>
      <DaysBoard days={stats.days} longest={stats.longest_streak} />
      <section className="sums" aria-labelledby="sum-title"><h2 id="sum-title">Moje součty</h2>
        <dl className="facts">{drills.map(d => <div key={d.key} className="big"><dt>{d.name}</dt><dd>{tally(d, stats.amounts[d.key] ?? 0)}</dd></div>)}</dl></section>
    </div>
    <History />
    <div className="profile-end"><SoundSwitch />{out}</div>
    {error && <p className="error" role="alert">{error}</p>}
    {choosing && <AvatarPicker onClose={() => setChoosing(false)} />}
  </section>;
}

/** Every day of the challenge as one printed field: trained, enough for the streak, or a full day of points. */
function DaysBoard({ days: mine, longest }: { days: Record<string, { points: number }>; longest: number }) {
  const { s } = useGame();
  const dates = challengeDates(s.settings), full = fullDayPoints(s.settings);
  const label = (day: string) => {
    const p = mine[day]?.points;
    return dayDigits(day) + (p === undefined ? day < s.today ? " bez tréninku" : "" : " " + fmt(p) + " b.");
  };
  return <section className="paper" aria-labelledby="days-title">
    <h2 id="days-title">Dny výzvy</h2>
    <ol className="days">{dates.map((day, i) => <li key={day} title={label(day)} aria-label={label(day)} aria-current={day === s.today ? "date" : undefined}
      style={i ? undefined : { gridColumnStart: weekColumn(day) + 1 }}
      className={!mine[day] ? day < s.today ? "missed" : "" : mine[day].points >= full ? "full" : mine[day].points >= s.settings.streak_min_points ? "good" : "some"}>
      {Number(day.slice(8))}</li>)}</ol>
    <p className="days-key"><span className="some">trénink</span><span className="good">počítá se do série</span><span className="full">plný den</span></p>
    <p className="muted">Do série se počítá den aspoň za {fmt(s.settings.streak_min_points)} bodů.{longest > 0 && ` Nejdelší série: ${days(longest)}.`}</p>
  </section>;
}

function AvatarPicker({ onClose }: { onClose: () => void }) {
  const { s, refresh } = useGame();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function pick(id: string, close: () => void) {
    setBusy(true);
    setError("");
    try {
      await api("/api/avatar", { avatar: id, expected_player_id: s.me.id });
      playSound("odznak");
      close();
      await refresh();
    } catch (e) { setError(message(e)); setBusy(false); }
  }
  return <Dialog label="Vyber si obrázek" className="avatars" onClose={onClose}>
    {close => <><h2>Vyber si obrázek</h2>
      <ul>{avatars.map(a => <li key={a.id}><button type="button" disabled={busy} aria-pressed={a.id === s.me.avatar} aria-label={a.name} onClick={() => void pick(a.id, close)}>
        <Avatar id={a.id} name={a.name} size={76} /></button></li>)}</ul>
      {error && <p className="error" role="alert">{error}</p>}</>}
  </Dialog>;
}

function SoundSwitch() {
  const on = useSyncExternalStore(onSoundSetting, soundOn, () => false);
  if (!config.features.sounds) return null;
  return <label className="switch">{on ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}Zvuky
    <input type="checkbox" role="switch" checked={on} onChange={event => { setSoundOn(event.target.checked); playSound("vstup"); }} /></label>;
}
