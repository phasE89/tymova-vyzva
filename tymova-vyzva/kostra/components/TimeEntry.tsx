"use client";
import { useState, type ChangeEvent } from "react";
import type { DrillConfig } from "@/lib/config-types";
import { clock } from "@/lib/drills";
import { Dialog } from "./ui";

/** Minutes and seconds as read from a stopwatch. Whole blocks count, so the rest is dropped and the hint says so. */
export function TimeEntry({ drill, value, onDone, onClose }: {
  drill: DrillConfig; value: number; onDone: (seconds: number) => void; onClose: () => void;
}) {
  const [minutes, setMinutes] = useState(value ? String(Math.floor(value / 60)) : "");
  const [seconds, setSeconds] = useState(value ? String(value % 60).padStart(2, "0") : "");
  const typed = Number(minutes) * 60 + Number(seconds);
  const whole = Math.min(drill.maxPerLog, typed - typed % drill.per);
  const hint = typed > drill.maxPerLog ? "Najednou jde zapsat nejvýš " + clock(drill.maxPerLog) + "."
    : typed !== whole ? clock(typed) + " se počítá jako " + clock(whole) + "." : drill.per > 4 ? "Počítá se každých celých " + drill.per + " vteřin." : "Napiš čas, jak ho ukázaly stopky.";
  const digits = (set: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => set(event.target.value.replace(/\D/g, "").slice(0, 3));
  return <Dialog label={drill.name + ": kolik času?"} className="time-entry" onClose={onClose}>
    {close => <form onSubmit={event => { event.preventDefault(); onDone(whole); close(); }}>
      <h2>{drill.name}: kolik času?</h2>
      <div className="time-fields">
        <label><input inputMode="numeric" autoComplete="off" placeholder="0" value={minutes} onChange={digits(setMinutes)} />min</label>
        <b aria-hidden="true">:</b>
        <label><input inputMode="numeric" autoComplete="off" placeholder="00" value={seconds} onChange={digits(setSeconds)} />s</label>
      </div>
      <p aria-live="polite">{hint}</p>
      <button type="submit" className="main-button">Zapsat {clock(whole)}</button>
    </form>}
  </Dialog>;
}
