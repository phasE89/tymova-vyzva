"use client";
import { useState, type FormEvent } from "react";
import { when } from "@/components/dates";
import { points } from "@/lib/czech";
import { goalFor, keepWon } from "@/lib/goal";
import { mostPoints } from "@/lib/scoring";
import type { AdminState } from "@/lib/types";
import { Confirm, Field, Link, NumberInput, useCoach, useUnsaved } from "./ui";
import { SHIRT } from "@/lib/motif";
import { byTeam } from "@/lib/words";

type Player = AdminState["players"][number];

export function Roster() {
  const { data, save, busy } = useCoach();
  const [name, setName] = useState(""), [number, setNumber] = useState(0), [open, setOpen] = useState("");
  useUnsaved(!!name.trim());
  const [codeFirst] = useState(!data.team_code); // stays where the coach has turned it on
  const byNumber = [...data.players].sort((a, b) => a.jersey_number - b.jersey_number);
  const active = byNumber.filter(p => p.is_active), hidden = byNumber.filter(p => !p.is_active);
  const s = data.settings, next = s.goal_auto ? goalFor(active.length + 1, s.start_date, s.end_date, mostPoints(s), s.milestones.length).thresholds : [];
  const goal = keepWon(s.milestones, next, s.milestones, data.team_points).at(-1);
  async function add(event: FormEvent) {
    event.preventDefault();
    if (await save("admin/player", { name, jersey_number: number }, `${name} je na soupisce.`)) { setName(""); setNumber(0); }
  }
  const row = (p: Player) => <PlayerRow key={p.id + p.name + p.jersey_number} player={p} open={open === p.id} toggle={() => setOpen(open === p.id ? "" : p.id)} />;
  return <>
    {codeFirst && active.length > 0 && <TeamCode />}
    <form className="panel" onSubmit={add}>
      <h2>{byTeam("Přidat hráče", "Přidat hráčku")}</h2>
      <div className="row">
        <Field label="Jméno nebo přezdívka"><input required maxLength={40} value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label={SHIRT.number}><NumberInput value={number} onChange={setNumber} min={1} hint="např. 7" /></Field>
        <button className="primary" disabled={busy || !name.trim() || !number}>Přidat</button>
      </div>
      <p className="soft">Příjmení sem nepiš: jména vidí celý tým i rodiče.</p>
      {name && active.length > 0 && goal && goal !== s.goal_points ? <p className="soft">Cíl se podle počtu dětí změní z {points(s.goal_points)} na <b>{points(goal)}</b>. Posunou se i odměny, které tým ještě nemá.{data.today > s.start_date && <> Nechceš v půlce výzvy cíl zvedat? Vypni nejdřív v záložce Cíl a odměny „{byTeam("Počítat cíl podle počtu hráčů", "Počítat cíl podle počtu hráček")}“.</>}</p> : null}
    </form>
    <div className="panel">
      <h2>Soupiska ({active.length})</h2>
      {active.length ? <ul className="list">{active.map(row)}</ul> : <p className="soft">Zatím tu nikdo není.</p>}
    </div>
    {hidden.length > 0 && <div className="panel"><h2>{byTeam("Skrytí hráči", "Skryté hráčky")}</h2>
      <p className="soft">Ve hře nejsou vidět a jejich body se týmu nepočítají. Dají se vrátit.</p><ul className="list">{hidden.map(row)}</ul></div>}
    {(!codeFirst || !active.length) && <TeamCode />}
  </>;
}

function TeamCode() {
  const { data: { team_code: code, players }, save, busy } = useCoach(), start = () => turn(true, "Kód je zapnutý. Pošli týmu nový odkaz.");
  const turn = (on: boolean, done: string) => void save("admin/team-code", { on }, done);
  return <div className="panel">
    <h2>{code ? <>Kód týmu je <span className="code">{code}</span></> : "Kód týmu je vypnutý"}</h2>
    <p>{code ? "Bez kódu nikdo cizí neuvidí ani soupisku. Odkaz ho už obsahuje, děti ho nemusí opisovat."
      : "Kdo zná adresu hry, vidí soupisku a může si vzít dres, ke kterému ještě nikdo nemá PIN. S\u00a0kódem se dovnitř dostane jen ten, komu pošleš odkaz."}</p>
    <Link key={code} label="Odkaz pro děti" path={code ? "/?kod=" + code : "/"} />
    <div className="actions">
      {code ? <>
        <Confirm question="Starý odkaz přestane platit. Kdo už je přihlášený, zůstane přihlášený." yes="Vytvořit nový kód"
          onYes={() => turn(true, "Kód je nový. Pošli týmu nový odkaz.")}>Změnit kód</Confirm>
        <Confirm question="Soupisku zase uvidí každý, kdo zná adresu hry." yes="Vypnout kód" onYes={() => turn(false, "Kód týmu je vypnutý.")}>Vypnout kód</Confirm>
      </> : players.some(p => p.has_pin)
        ? <Confirm question="Odkaz, který už děti mají, přestane stačit a pošleš jim nový. Kdo už je přihlášený, zůstane přihlášený." yes="Zapnout kód" onYes={start}>Zapnout kód týmu</Confirm>
        : <button type="button" className="secondary" disabled={busy} onClick={start}>Zapnout kód týmu</button>}
    </div>
  </div>;
}

function PlayerRow({ player: p, open, toggle }: { player: Player; open: boolean; toggle: () => void }) {
  const { data, save, busy } = useCoach();
  const [name, setName] = useState(p.name), [number, setNumber] = useState(p.jersey_number);
  const change = (body: object, done: string) => save("admin/player", { id: p.id, ...body }, done);
  return <li>
    <button type="button" className="list-row" aria-expanded={open} onClick={toggle}>
      <i className="shirt">{p.jersey_number}</i>
      <span><b>{p.name}</b><small>{points(p.total_points)} · {!p.has_pin ? "ještě bez PINu" : p.last_seen ? "naposledy ve hře " + when(p.last_seen, data.today) : "PIN má"}</small></span>
    </button>
    {open && <div className="detail">
      <form className="row" onSubmit={e => { e.preventDefault(); void change({ name, jersey_number: number }, "Uloženo."); }}>
        <Field label="Jméno"><input required maxLength={40} value={name} onChange={e => setName(e.target.value)} /></Field>
        <Field label={SHIRT.number}><NumberInput value={number} onChange={setNumber} min={1} hint="např. 7" /></Field>
        <button className="primary" disabled={busy || (name === p.name && number === p.jersey_number)}>Uložit</button>
      </form>
      <div className="actions">
        {p.has_pin && <Confirm question={`${p.name}: starý PIN hned přestane platit a při dalším přihlášení ${byTeam("si hráč vymyslí", "si hráčka vymyslí")} nový.`} yes="Zrušit starý PIN"
          onYes={() => void save("admin/pin-reset", { id: p.id }, `${p.name} si při přihlášení nastaví nový PIN.`)}>Nový PIN</Confirm>}
        <button type="button" className="secondary" disabled={busy}
          onClick={() => void change({ is_active: !p.is_active }, p.is_active ? `${p.name} už ve hře není vidět.` : `${p.name} je zpátky ve hře.`)}>
          {p.is_active ? "Skrýt ze hry" : "Vrátit do hry"}</button>
      </div>
    </div>}
  </li>;
}
