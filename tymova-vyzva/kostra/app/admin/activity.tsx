"use client";
import { useEffect, useState } from "react";
import { clockTime, dayDigits, dayTitle } from "@/components/dates";
import { api, message } from "@/lib/client";
import { fmt, from, points } from "@/lib/czech";
import { dayOf, shiftDay } from "@/lib/scoring";
import type { ActivityView } from "@/lib/types";
import { Notice, useCoach } from "./ui";
import { unusual, workoutText } from "@/lib/drills";
import { byTeam, nameIn } from "@/lib/words";

const WORDS: Record<ActivityView["lines"][number]["kind"], string> = {
  pin_set: "nastavený PIN, je ve hře", login: "přihlášení", visit: "otevřená hra", guest: "Vstup rodičů",
  training: "nový trénink", badge: "nový odznak", party: "otevřená oslava",
};
const PAGE = 10;

export function Activity() {
  const { data } = useCoach(), { settings: s, today } = data;
  const [view, setView] = useState<ActivityView | null>(null);
  const [error, setError] = useState("");
  const [shown, show] = useState(PAGE);
  // Every reload of the page's data brings fresh lines too.
  useEffect(() => { api<ActivityView>("/api/admin/activity").then(setView, e => setError(message(e))); }, [data]);

  const active = data.players.filter(p => p.is_active), label = nameIn(active);
  const trained = active.map(label).filter(name => !view?.quiet_today.includes(name)).sort((a, b) => a.localeCompare(b, "cs"));
  const without = active.filter(p => !p.has_pin).map(label), day = active.reduce((sum, p) => sum + p.today_points, 0);
  const odd = data.logs.filter(l => l.log_date > shiftDay(today, -3) && unusual(l.amounts, s.drill_caps)).flatMap(l => {
    const p = active.find(p => p.id === l.player_id);
    return p ? [`${label(p)}: ${workoutText(l.amounts)}`] : [];
  });
  return <>
    <div className="panel">
      <h2>Tým</h2>
      <p className="big">{fmt(data.team_points)} <small>{from(s.goal_points)} {points(s.goal_points)}</small></p>
      <progress max={s.goal_points} value={data.team_points} aria-label="Body týmu z celkového cíle" />
      <p className="soft">{today < s.start_date ? `Výzva začíná ${dayDigits(s.start_date)}` : today > s.end_date ? "Výzva skončila." : `Dnes ${fmt(day)} ${from(s.daily_goal_points)} ${points(s.daily_goal_points)} denního cíle.`}</p>
    </div>
    {error && <Notice note={{ text: error, bad: true }} />}
    {view && today >= s.start_date && today <= s.end_date && <div className="panel">
      <Names title={`Dnes cvičili (${trained.length} z ${active.length})`} names={trained} none="Zatím nikdo." />
      <Names title="Dnes ještě ne" names={view.quiet_today} none={byTeam("Cvičili všichni!", "Cvičily všechny!")} />
      <Names title="Tři dny bez tréninku" names={view.quiet_three_days} none="Nikdo takový není." alert />
      {odd.length > 0 && <Names title="Nezvykle vysoké zápisy" names={[...new Set(odd)]} none="" alert />}
    </div>}
    {view?.party && <div className="panel">
      <Names title="Oslavu otevřeli" names={view.party.opened} none="Zatím nikdo." />
      <Names title={byTeam("Ještě ji neviděli", "Ještě ji neviděly")} names={view.party.missing} none={byTeam("Viděli ji všichni.", "Viděly ji všechny.")} />
    </div>}
    {without.length > 0 && <div className="panel"><Names title="Zatím bez PINu" names={without} none="" />
      <p className="soft">PIN si {byTeam("hráč vymyslí sám", "hráčka vymyslí sama")} při prvním přihlášení.</p></div>}
    <div className="panel">
      <h2>Poslední tři dny</h2>
      {view && !view.lines.length && <p className="soft">Zatím se nic nestalo.</p>}
      <ol className="lines">{view?.lines.slice(0, shown).map((line, i, all) => {
        const at = dayOf(line.at), first = i === 0 || dayOf(all[i - 1].at) !== at;
        return <li key={i}>{first && <h3>{dayTitle(at, today)}</h3>}
          <p><time dateTime={line.at}>{clockTime(line.at)}</time>{line.player && <b>{line.player}</b>} {WORDS[line.kind]}</p></li>;
      })}</ol>
      {view && view.lines.length > shown && <button type="button" className="secondary" onClick={() => show(shown + PAGE)}>Ukázat starší</button>}
    </div>
  </>;
}

function Names({ title, names, none, alert }: { title: string; names: string[]; none: string; alert?: boolean }) {
  return <div className="names"><h2>{title}</h2>
    {names.length ? <ul className={alert ? "chips alert" : "chips"}>{names.map(name => <li key={name}>{name}</li>)}</ul> : <p className="soft">{none}</p>}
  </div>;
}
