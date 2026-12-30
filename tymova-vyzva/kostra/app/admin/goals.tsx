"use client";
import { useState, type FormEvent } from "react";
import { counted, days as countDays, fmt, points } from "@/lib/czech";
import { drills } from "@/lib/drills";
import { challengeLength, goalFor, keepWon, settingsChange, withThresholds } from "@/lib/goal";
import { mostPoints } from "@/lib/scoring";
import type { Settings } from "@/lib/types";
import { drillField, Field, NumberInput, Switch, useCoach, useUnsaved } from "./ui";
import { byTeam, playerCount } from "@/lib/words";

/** Starts again from what the server stored after every save (it numbers new rewards and sorts them). */
export function Goals() {
  return <GoalForm key={JSON.stringify(useCoach().data.settings)} />;
}
function GoalForm() {
  const { data, save, busy } = useCoach();
  const [draft, setDraft] = useState<Settings>(data.settings);
  const set = (change: Partial<Settings>) => setDraft({ ...draft, ...change });
  const players = data.players.filter(p => p.is_active).length, length = challengeLength(draft.start_date, draft.end_date), best = mostPoints(draft);

  // The same sum the server makes, so the coach sees the numbers before saving.
  const auto = draft.goal_auto && players > 0 && length > 0 ? goalFor(players, draft.start_date, draft.end_date, best, draft.milestones.length) : null;
  const kept = auto && keepWon(draft.milestones, auto.thresholds, data.settings.milestones, data.team_points);
  const goal = kept?.at(-1) ?? draft.goal_points, daily = auto?.daily_goal_points ?? draft.daily_goal_points;
  const last = draft.milestones.length - 1;
  const rewards = kept ? withThresholds(draft.milestones, kept) : draft.milestones.map((m, i) => i === last ? { ...m, points: goal } : m);
  const reward = (i: number, change: object) => set({ milestones: rewards.map((m, n) => n === i ? { ...m, ...change } : m) });
  const now: Settings = { ...draft, goal_points: goal, daily_goal_points: daily, milestones: rewards };
  const changed = JSON.stringify(now) !== JSON.stringify(data.settings);
  useUnsaved(changed);
  const share = players && length ? Math.round(goal / players / length) : 0;
  const newCaps = data.logs_total > 0 && (draft.daily_point_cap !== data.settings.daily_point_cap
    || drills.some(d => draft.drill_caps[d.key] !== data.settings.drill_caps[d.key]));

  /** Another reward with the words of the one before: children would read both. */
  const oldText = (m: Settings["milestones"][number]) => data.settings.milestones.some(old => old.id === m.id && old.title !== m.title && old.description === m.description);

  function submit(event: FormEvent) {
    event.preventDefault();
    // With the goal counted from the roster, its numbers are the server's.
    void save("admin/settings", settingsChange(auto ? draft : now, data.settings), "Nastavení je uložené.");
  }

  return <form onSubmit={submit}>
    <div className="panel">
      <h2>Termín</h2>
      <div className="row pair">
        <Field label="První den"><input type="date" required value={draft.start_date} onChange={e => set({ start_date: e.target.value })} /></Field>
        <Field label="Poslední den"><input type="date" required min={draft.start_date} value={draft.end_date} onChange={e => set({ end_date: e.target.value })} /></Field>
      </div>
      <p className="soft">{length ? `Výzva trvá ${countDays(length)}.` : "Poslední den musí být po prvním."}</p>
    </div>

    <div className="panel">
      <h2>Cíl týmu</h2>
      <Switch label={byTeam("Počítat cíl podle počtu hráčů", "Počítat cíl podle počtu hráček")} hint="Když někoho přidáš nebo skryješ, cíl se sám upraví. Co už tým vybojoval, mu zůstane." checked={draft.goal_auto}
        onChange={goal_auto => setDraft({ ...now, goal_auto })} />
      <div className="row pair">
        <Field label="Celkový cíl"><NumberInput value={goal} disabled={draft.goal_auto} min={1} onChange={goal_points => set({ goal_points })} /></Field>
        <Field label="Denní cíl týmu" hint={!auto && length ? `z celkového cíle vychází ${fmt(Math.ceil(goal / length))}` : undefined}><NumberInput value={daily} disabled={draft.goal_auto} min={1} onChange={daily_goal_points => set({ daily_goal_points })} /></Field>
      </div>
      {share > 0 && <p className={share > best * .6 ? "sum warn" : "sum"}>Vychází to na <b>{points(share)} na {byTeam("hráče", "hráčku")} a den</b>
        {share > best ? `. To nejde splnit: za den se dá získat nejvýš ${best}.` : share > best * .6
          ? `. To je hodně, protože každý den ${byTeam("necvičí všichni", "necvičí všechny")}.` : ` (${playerCount(players)}, za den se dá získat nejvýš ${best}).`}</p>}
    </div>

    <div className="panel">
      <h2>Odměny</h2>
      {rewards.map((m, i) => <fieldset key={i}>
        <legend>{i === last ? "Poslední odměna: celkový cíl" : `${i + 1}. odměna`}</legend>
        <div className="row">
          <Field label="Za kolik bodů"><NumberInput value={m.points} disabled={draft.goal_auto || i === last} min={1} onChange={value => reward(i, { points: value })} /></Field>
          <Field label="Název"><input required maxLength={100} value={m.title} onChange={e => reward(i, { title: e.target.value })} /></Field>
        </div>
        <Field label="Popis" hint={oldText(m) ? "Název je nový. Sedí k němu ještě popis?" : undefined}><textarea required rows={2} maxLength={250} value={m.description} onChange={e => reward(i, { description: e.target.value })} /></Field>
        {rewards.length > 1 && <button type="button" className="secondary" onClick={() => set({ milestones: rewards.filter((_, n) => n !== i) })}>Odebrat odměnu</button>}
      </fieldset>)}
      {rewards.length < 5 && <button type="button" className="secondary" onClick={() => set({
        milestones: [...rewards.slice(0, last), { id: "", points: Math.round(((rewards[last - 1]?.points ?? 0) + goal) / 2), title: "", description: "" }, rewards[last]],
      })}>Přidat odměnu</button>}
    </div>

    <div className="panel">
      <h2>Body za den</h2>
      <div className="row numbers">
        <Field label="Bodů za den nejvýš"><NumberInput value={draft.daily_point_cap} min={1} onChange={daily_point_cap => set({ daily_point_cap })} /></Field>
        <Field label="Bodů pro sérii" hint="za den, aby série běžela"><NumberInput value={draft.streak_min_points} min={1} onChange={streak_min_points => set({ streak_min_points })} /></Field>
        {drills.map(d => { const { label, step } = drillField(d), cap = draft.drill_caps[d.key] ?? d.dailyCap; return <Field key={d.key} label={label}
          hint={`nejvýš ${fmt(d.points * Math.floor(cap / d.per))} b.`}>
          <NumberInput value={cap} min={step} step={step} onChange={n => set({ drill_caps: { ...draft.drill_caps, [d.key]: n } })} /></Field>; })}
      </div>
      <p className="soft">U cviků je to počet, za který {byTeam("hráč", "hráčka")} ještě dostane body. Cvičit může i dál, jen už bez bodů.</p>
      {newCaps && <p className="sum">Platí pro další tréninky. Body za dny, které už jsou zapsané, se nemění.</p>}
    </div>
    {changed && <div className="save-bar"><button className="primary" disabled={busy || !length}>Uložit změny</button></div>}
  </form>;
}
