"use client";
import { useState } from "react";
import { Check, ChevronDown, Lock } from "lucide-react";
import config from "@/vyzva.config";
import { memory } from "@/lib/client";
import { fmt, from, points } from "@/lib/czech";
import { loggingAllowed } from "@/lib/scoring";
import { useGame } from "./game-context";
import { Party, previewParty } from "./Party";
import { useLandedTotal, welcomeCup } from "./scene/feedback";
import { Meter } from "./ui";
import "./team-goal.css";

/** The team's points on the way to the goal, with the rewards along it. Reached, the cup opens the celebration. */
export function TeamGoal() {
  const { s } = useGame();
  const { settings } = s, total = useLandedTotal(previewParty() ? settings.goal_points : s.team_points);
  const milestones = [...settings.milestones].sort((a, b) => a.points - b.points);
  const next = milestones.find(m => m.points > total);
  const finished = total >= settings.goal_points;
  const [party, setParty] = useState(false);
  const [opened, setOpened] = useState(() => !!s.deeds.party || memory.get("oslava") === s.me.id);
  const cup = <img src="/art/pohar.webp" width="88" height="88" alt="" />;
  return <section className={"goal" + (finished ? " finished" : "")} aria-labelledby="goal-title">
    <div className="goal-top">
      {finished ? <button type="button" ref={opened ? undefined : welcomeCup} className={"cup" + (opened ? "" : " fresh")} aria-haspopup="dialog" aria-label="Otevřít oslavu"
        onClick={() => { if (!previewParty()) memory.set("oslava", s.me.id); setOpened(true); setParty(true); }}>{cup}<span>{opened ? "Oslava" : "Klepni!"}</span></button>
      : <span className="cup">{cup}</span>}
      <div>
        <h2 id="goal-title">{finished ? "Cíl splněn!" : "Společný cíl"}</h2>
        <p className="goal-total"><strong>{fmt(total)}</strong> <span>{from(settings.goal_points)} {fmt(settings.goal_points)} bodů</span></p>
      </div>
    </div>
    <div className="goal-road">
      <Meter label="Společný cíl" value={total} max={settings.goal_points} />
      {milestones.map(m => <span key={m.id} className={"goal-stop" + (m.points <= total ? " reached" : "")} aria-hidden="true"
        style={{ left: Math.min(100, 100 * m.points / settings.goal_points) + "%" }}>{m.points <= total && <Check />}</span>)}
    </div>
    {next && <p className="goal-next">Další odměna: <strong>{next.title}</strong> <span>ještě {points(next.points - total)}</span></p>}
    <details className="goal-more">
      <summary>Všechny odměny <ChevronDown aria-hidden="true" /></summary>
      <ul>{milestones.map(m => <li key={m.id} className={m.points <= total ? "reached" : ""}>
        {m.points <= total ? <Check aria-hidden="true" /> : <Lock aria-hidden="true" />}
        <div><strong>{m.title}</strong> <span>{m.points <= total ? "vybojováno!" : fmt(m.points) + " b."}</span>{m.description && <p>{m.description}</p>}</div>
      </li>)}</ul>
    </details>
    {loggingAllowed(settings, s.today) && <div className="goal-today">
      <p>Dnes jako tým <strong>{fmt(s.team_today)}</strong> {from(settings.daily_goal_points)} {fmt(settings.daily_goal_points)} bodů{s.team_today >= settings.daily_goal_points ? ". Splněno!" : ""}</p>
      <Meter label="Dnešní týmový úkol" value={s.team_today} max={settings.daily_goal_points} />
    </div>}
    {party && <Party onClose={() => setParty(false)} sign={config.coach.sign} />}
  </section>;
}
