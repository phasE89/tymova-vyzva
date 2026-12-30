"use client";
import { useState, type FormEvent } from "react";
import { dayDigits } from "@/components/dates";
import { Field, Switch, useCoach } from "./ui";
import { PASS } from "@/lib/motif";
import { byTeam } from "@/lib/words";

export function Prestart() {
  const { data, save, busy } = useCoach(), { settings: s, today } = data;
  const [word, setWord] = useState("");
  const running = today >= s.start_date, short = (day: string) => dayDigits(day).replace(" ", "\u00a0");
  async function clear(event: FormEvent) {
    event.preventDefault();
    if (await save("admin/prestart", { confirm: word }, "Hra je čistá a připravená na první den.")) setWord("");
  }
  return <>
    <div className="panel">
      <h2>Zkouška nanečisto</h2>
      <Switch label="Povolit zápis i mimo termín výzvy" checked={s.allow_logging_outside_window}
        hint={`Jinak se tréninky zapisují jen od ${short(s.start_date)} do ${short(s.end_date)}`}
        onChange={on => void save("admin/settings", { allow_logging_outside_window: on }, on ? "Zapisovat se dá i mimo termín." : "Zapisovat se dá jen v termínu.")} />
    </div>
    <form className="panel" onSubmit={clear}>
      <h2>Čistý start</h2>
      <p>Smaže všechny tréninky, body, odznaky, {PASS.counts[1]} a příspěvky. Zůstanou {byTeam("hráči", "hráčky")}, jejich PINy a obrázky, cíl a odměny. Zápis mimo termín se vypne.</p>
      {running ? <p className="sum warn">Výzva už běží, vyčistit ji nejde. Kdyby bylo opravdu potřeba začít znovu, posuň nejdřív první den v části Cíl a odměny.</p> : <div className="row">
        <Field label="Pro potvrzení napiš START"><input autoComplete="off" autoCapitalize="characters" value={word} onChange={e => setWord(e.target.value)} /></Field>
        <button className="primary danger" disabled={busy || word !== "START"}>Vyčistit hru</button>
      </div>}
    </form>
  </>;
}
