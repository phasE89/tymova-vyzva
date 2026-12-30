"use client";
import { useState, type FormEvent } from "react";
import { Confirm, Copy, Field, Link, useCoach, useUnsaved } from "./ui";
import { byTeam } from "@/lib/words";

export function Parents() {
  const { data, save, busy } = useCoach(), { open } = data.guest;
  const [pin, setPin] = useState(""), [message, setMessage] = useState("");
  useUnsaved(!!pin);
  const path = "/rodice" + (data.team_code ? "?kod=" + data.team_code : "");
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!await save("admin/guest", { pin }, "Hotovo. Zprávu pro rodiče máš tady dole.")) return;
    setMessage(`Dobrý den, tady uvidíte, jak se našemu týmu daří: ${location.origin}${path}\nPIN pro rodiče: ${pin}\nSvé dítě najdete v Žebříčku úplně dole, klepněte na jeho jméno. Zapisovat můžou jen děti, takže nic nepokazíte.`);
    setPin("");
  }
  return <div className="panel">
    <h2>Vstup pro rodiče je {open ? "otevřený" : "zavřený"}</h2>
    <p>Rodiče mají jeden společný PIN. Vidí to samé co {byTeam("hráči", "hráčky")}, ale nic nezapíšou.</p>
    {open && message ? <Copy label="Zpráva pro rodiče" id="zprava" rows={7} text={message} /> : <Link label="Odkaz pro rodiče" path={path} />}
    <form className="row" onSubmit={submit}>
      <Field label={open ? "Nový PIN pro rodiče" : "PIN pro rodiče"} hint="4 až 8 číslic">
        <input inputMode="numeric" autoComplete="off" pattern="\d{4,8}" required value={pin} onChange={e => setPin(e.target.value.trim())} />
      </Field>
      <button className="primary" disabled={busy || !/^\d{4,8}$/.test(pin)}>{open ? "Změnit PIN" : "Otevřít vstup"}</button>
    </form>
    {open && <>
      <p className="soft">PIN si zapiš, tahle stránka ho podruhé neukáže. Když ho zapomeneš, nastav nový. Všichni rodiče se pak přihlásí znovu.</p>
      <Confirm question="Všichni rodiče se odhlásí a dovnitř už nepůjde nikdo." yes="Zavřít vstup"
        onYes={() => void save("admin/guest", { pin: null }, "Vstup pro rodiče je zavřený.")}>Zavřít vstup</Confirm>
    </>}
  </div>;
}
