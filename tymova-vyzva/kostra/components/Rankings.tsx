"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { RankedPlayer } from "@/lib/types";
import { fmt } from "@/lib/czech";
import { drills, tally } from "@/lib/drills";
import { useGame } from "./game-context";
import { Avatar, Choice, WornBadge } from "./ui";
import "./rankings.css";

const TOP = 10;
const measures = [["body", "Body"], ...drills.map(d => [d.key, d.name] as const), ["odznaky", "Odznaky"]] as const;

/** The value a player is ranked by. */
function valueOf(p: RankedPlayer, measure: string, today: boolean) {
  if (measure === "odznaky") return p.badges.length;
  const stats = today ? p.stats.today : p.stats;
  return measure === "body" ? stats.points : stats.amounts[measure] ?? 0;
}

export function Rankings() {
  const { s } = useGame();
  const [period, setPeriod] = useState<"dnes" | "celkem">("celkem");
  const [measure, setMeasure] = useState("body");
  // A badge has no day here: the album counts them all together.
  const today = period === "dnes" && measure !== "odznaky";
  const drill = drills.find(d => d.key === measure);
  const rows = s.rankings.map(p => ({ p, value: valueOf(p, measure, today) })).filter(row => row.value > 0)
    .sort((a, b) => b.value - a.value);
  // Equal values share a place.
  const places = rows.map(row => ({ ...row, place: rows.findIndex(r => r.value === row.value) + 1 }));
  const own = places.findIndex(row => row.p.id === s.me.id);
  const row = ({ p, value, place }: typeof places[number]) => <li key={p.id} className={p.id === s.me.id ? "me" : ""}><Row p={p} place={place}
    value={drill ? tally(drill, value) : fmt(value)} /></li>;
  return <section className="rankings">
    <div className="rank-filter">
      <header>
        <h1>Žebříček</h1>
        <Choice label="Období" value={today ? "dnes" : "celkem"} options={[["celkem", "Celkem"], ["dnes", "Dnes"]]}
          onPick={value => { setPeriod(value); if (measure === "odznaky") setMeasure("body"); }} />
      </header>
      <Choice label="Podle čeho" value={measure} options={measures} onPick={setMeasure} className="measure" />
    </div>
    <div className="standings">
      {places.length ? <ol className="table">{places.slice(0, TOP).map(row)}</ol>
        : <p className="empty">{today ? "Dnes ještě nikdo nic nezapsal. Buď první!" : "Zatím tu nikdo není. Buď první!"}</p>}
      {own >= TOP && <><p className="table-gap">Tvoje místo</p><ol className="table">{row(places[own])}</ol></>}
      {own < 0 && places.length > 0 && !s.guest && !s.coach_entry && <p className="table-gap">{today ? "Zapiš dnešní trénink a objevíš se tu." : "Zapiš trénink a objevíš se tu."}</p>}
      {/* Nobody is shown as the last one, yet everybody can be found: for a pass, or by their parents. */}
      {s.rankings.length > 0 && <details className="everyone" open={s.guest}>
        <summary>Celý tým podle abecedy<ChevronDown aria-hidden="true" /></summary>
        <ul className="table">{[...s.rankings].sort((a, b) => a.name.localeCompare(b.name, "cs")).map(p => <li key={p.id}><Name p={p} /></li>)}</ul>
      </details>}
    </div>
  </section>;
}

function Name({ p }: { p: RankedPlayer }) {
  const { showPlayer } = useGame();
  return <button type="button" onClick={() => showPlayer(p.id)}>
    <Avatar id={p.avatar} name={p.name} size={40} />
    <span className="row-name" data-long={p.name.length > 10 || undefined}>{p.name}</span>
  </button>;
}

function Row({ p, place, value }: { p: RankedPlayer; place: number; value: string }) {
  const { s, showPlayer } = useGame();
  return <button type="button" onClick={() => showPlayer(p.id)} aria-label={`${place}. místo, ${p.name}, ${value}`}>
    <b className={"place place-" + place}>{place}.</b>
    <Avatar id={p.avatar} name={p.name} size={40} />
    <span className="row-name" data-long={p.name.length > 10 || undefined}>{p.name}{p.id === s.me.id && <small>to jsi ty</small>}<WornBadge code={p.worn} /></span>
    <strong>{value}</strong>
  </button>;
}
