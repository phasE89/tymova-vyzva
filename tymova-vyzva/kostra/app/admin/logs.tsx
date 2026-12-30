"use client";
import { useEffect, useState, type FormEvent } from "react";
import { dayTitle } from "@/components/dates";
import { api, message } from "@/lib/client";
import type { DrillConfig } from "@/lib/config-types";
import { fmt, points } from "@/lib/czech";
import { drills, everyDrill, hasReps, noAmounts, unusual, workoutText } from "@/lib/drills";
import { challengeDates } from "@/lib/scoring";
import type { Amounts, LogsPage, TrainingLog } from "@/lib/types";
import { Confirm, drillField, Field, NumberInput, Notice, useCoach, useUnsaved } from "./ui";
import { FEED } from "@/lib/motif";
import { byTeam, nameIn } from "@/lib/words";

const PAGE = 20;

export function Logs() {
  const { data, save, busy } = useCoach(), { today, settings } = data;
  const players = data.players.filter(p => p.is_active).sort((a, b) => a.name.localeCompare(b.name, "cs"));
  const days = challengeDates(settings).filter(day => day <= today).reverse();
  if (settings.allow_logging_outside_window && !days.includes(today)) days.unshift(today);
  const [player, setPlayer] = useState(""), [day, setDay] = useState(days[0] ?? ""), [amounts, setAmounts] = useState(noAmounts);
  // Made here, so a training sent again after a lost answer is not stored twice.
  const [id, setId] = useState(() => crypto.randomUUID());
  const [filter, setFilter] = useState({ player: "", day: "" }), [shown, show] = useState(PAGE), [open, setOpen] = useState("");
  useUnsaved(hasReps(amounts));
  const { logs, total, failed } = useLogs(filter);
  const choose = (change: Partial<typeof filter>) => { setFilter({ ...filter, ...change }); show(PAGE); };
  const call = nameIn(data.players), names = new Map(data.players.map(p => [p.id, call(p)]));
  async function add(event: FormEvent) {
    event.preventDefault();
    // The amounts stay when saving fails.
    if (await save("admin/log", { create: true, id, player_id: player, log_date: day, amounts: only(drills, amounts) }, `${names.get(player)}: trénink je zapsaný.`)) {
      setAmounts(noAmounts());
      setId(crypto.randomUUID());
    }
  }
  const options = players.map(p => <option key={p.id} value={p.id}>{call(p)}</option>);
  return <>
    <form className="panel" onSubmit={add}>
      <h2>Doplnit trénink</h2>
      {!days.length ? <p className="soft">Zapisovat půjde od prvního dne výzvy.</p> : <>
        <div className="row">
          <Field label={byTeam("Hráč", "Hráčka")}><select required value={player} onChange={e => { setPlayer(e.target.value); setId(crypto.randomUUID()); }}><option value="">{byTeam("Vyber hráče", "Vyber hráčku")}</option>{options}</select></Field>
          <Field label="Den"><select value={day} onChange={e => setDay(e.target.value)}>{days.map(d => <option key={d} value={d}>{dayTitle(d, today)}</option>)}</select></Field>
        </div>
        <AmountFields of={drills} amounts={amounts} onChange={setAmounts} />
        <button className="primary" disabled={busy || !player || !hasReps(amounts)}>Zapsat</button>
      </>}
    </form>
    <div className="panel">
      <h2>Zapsané tréninky ({fmt(total)})</h2>
      <div className="row pair">
        <Field label={byTeam("Hráč", "Hráčka")}><select value={filter.player} onChange={e => choose({ player: e.target.value })}><option value="">{byTeam("Všichni", "Všechny")}</option>{options}</select></Field>
        <Field label="Den"><input type="date" max={today} value={filter.day} onChange={e => choose({ day: e.target.value })} /></Field>
      </div>
      <Notice note={failed ? { text: failed, bad: true } : null} />
      {data.unknown_drills.length > 0 && <p className="sum warn">V nastavení hry chybí cvik, který už někdo zapsal: <b>{data.unknown_drills.join(", ")}</b>. Body za něj platí dál, ale
        v historii není vidět. Vrať ho do vyzva.config.ts a přidej k němu retired: true.</p>}
      <ol className="list">{logs.slice(0, shown).map((log, i) => <li key={log.id}>
        {(i === 0 || logs[i - 1].log_date !== log.log_date) && <h3>{dayTitle(log.log_date, today)}</h3>}
        <button type="button" className="list-row" aria-expanded={open === log.id} onClick={() => setOpen(open === log.id ? "" : log.id)}>
          <span><b>{names.get(log.player_id)}{unusual(log.amounts, settings.drill_caps) && <mark>nezvykle moc</mark>}</b><small>{workoutText(log.amounts)}</small></span><em>{points(log.awarded_points)}</em>
        </button>
        {open === log.id && <LogDetail log={log} days={days} close={() => setOpen("")} />}
      </li>)}</ol>
      {logs.length > shown && <button type="button" className="secondary" onClick={() => show(shown + PAGE)}>Ukázat starší</button>}
      {logs.length <= shown && total > logs.length && <p className="soft">Tady je posledních {logs.length}. Starší najdeš, když vybereš {byTeam("hráče", "hráčku")} nebo den.</p>}
      {!total && <p className="soft">Zatím tu nic není.</p>}
    </div>
  </>;
}

/** The newest trainings are on the page already; those of one player or one day are read when the coach asks. */
function useLogs({ player, day }: { player: string; day: string }) {
  const { data } = useCoach(), asked = player + "|" + day;
  const [found, setFound] = useState<LogsPage & { asked: string } | null>(null), [failed, setFailed] = useState("");
  useEffect(() => {
    if (!player && !day) return setFailed("");
    let current = true;
    const query = new URLSearchParams({ ...(player && { player }), ...(day && { day }) });
    api<LogsPage>("/api/admin/logs?" + query).then(page => { if (current) { setFound({ ...page, asked }); setFailed(""); } }, e => { if (current) setFailed(message(e)); });
    return () => { current = false; };
    // `data` changes after every saved change, so the list follows it.
  }, [player, day, asked, data]);
  if (!player && !day) return { logs: data.logs, total: data.logs_total, failed };
  return found?.asked === asked ? { ...found, failed } : { logs: [], total: 0, failed };
}

function LogDetail({ log, days, close }: { log: TrainingLog; days: string[]; close: () => void }) {
  const { data, save, busy } = useCoach();
  const [amounts, setAmounts] = useState<Amounts>({ ...noAmounts(), ...log.amounts }), [day, setDay] = useState(log.log_date);
  // A drill no longer played can be corrected only where it was logged.
  const fields = everyDrill.filter(d => !d.retired || log.amounts[d.key] > 0);
  async function send(body: object, done: string) { if (await save("admin/log", { id: log.id, player_id: log.player_id, ...body }, done)) close(); }
  return <form className="detail" onSubmit={e => { e.preventDefault(); void send({ amounts: only(fields, amounts), log_date: day }, "Trénink je opravený."); }}>
    <AmountFields of={fields} amounts={amounts} onChange={setAmounts} />
    <Field label="Den"><select value={day} onChange={e => setDay(e.target.value)}>
      {[...new Set([log.log_date, ...days])].sort().reverse().map(d => <option key={d} value={d}>{dayTitle(d, data.today)}</option>)}</select></Field>
    <div className="actions">
      <button className="primary" disabled={busy || !hasReps(amounts)}>Uložit opravu</button>
      <Confirm question={byTeam(`Trénink zmizí i s příspěvkem ${FEED.on}. Odznaky hráči zůstanou.`, `Trénink zmizí i s příspěvkem ${FEED.on}. Odznaky hráčce zůstanou.`)} yes="Smazat trénink" onYes={() => void send({ delete: true }, "Trénink je smazaný.")}>Smazat</Confirm>
    </div>
  </form>;
}
const only = (of: readonly DrillConfig[], amounts: Amounts): Amounts => Object.fromEntries(of.map(d => [d.key, amounts[d.key]]));
function AmountFields({ of, amounts, onChange }: { of: readonly DrillConfig[]; amounts: Amounts; onChange: (amounts: Amounts) => void }) {
  return <div className="row numbers">{of.map(d => { const { label, step } = drillField(d); return <Field key={d.key} label={label}>
    <NumberInput value={amounts[d.key]} step={step} onChange={n => onChange({ ...amounts, [d.key]: n })} /></Field>; })}</div>;
}
