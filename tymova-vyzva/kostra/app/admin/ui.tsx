"use client";
import { createContext, useContext, useEffect, useState, type ReactNode, type RefObject } from "react";
import type { DrillConfig } from "@/lib/config-types";
import type { AdminState } from "@/lib/types";

/** Sends one change; `done` is what the page says after it was saved. */
export type Save = (path: string, body: object, done?: string) => Promise<boolean>;
export const CoachContext = createContext<{ data: AdminState; save: Save; busy: boolean; unsaved: RefObject<boolean> } | null>(null);
export const useCoach = () => useContext(CoachContext)!;
/** While `changed`, the page asks before it leaves this part. */
export function useUnsaved(changed: boolean) {
  const { unsaved } = useCoach();
  useEffect(() => { unsaved.current = changed; return () => { unsaved.current = false; }; }, [unsaved, changed]);
}

export function Notice({ note }: { note: { text: string; bad?: boolean } | null }) {
  return <p className={note?.bad ? "notice bad" : "notice"} role={note?.bad ? "alert" : "status"} hidden={!note}>{note?.text}</p>;
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
/** A whole number, a multiple of `step`. The field may be empty while typing; an empty one is sent as 0 and the server
 *  refuses it. */
export function NumberInput({ value, onChange, min = 0, step = 1, disabled, hint = "0" }: { hint?: string; value: number; onChange: (n: number) => void; min?: number; step?: number; disabled?: boolean }) {
  return <input type="number" inputMode="numeric" min={min} step={step} disabled={disabled} value={value || ""} placeholder={hint}
    onFocus={e => e.target.select()} onChange={e => onChange(Math.trunc(Number(e.target.value)) || 0)} />;
}
export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (on: boolean) => void }) {
  return <label className="switch"><input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} />
    <span>{label}{hint && <small>{hint}</small>}</span></label>;
}
/** The label and the smallest step of a drill's field: a part of a block of time would earn nothing. */
export const drillField = (d: DrillConfig) => d.unit === "seconds" ? { label: `${d.name} (vteřiny${d.per > 1 ? ", po " + d.per : ""})`, step: d.per } : { label: d.name, step: 1 };
/** An address to send to the team. */
export const Link = ({ label, path }: { label: string; path: string }) => <Copy label={label} id={path} text={location.origin + path} />;
/** A text to send, with a button that copies it. */
export function Copy({ label, id, text, rows }: { label: string; id: string; text: string; rows?: number }) {
  const [copied, setCopied] = useState(false), field = { id, readOnly: true, value: text, onFocus: (e: { target: { select(): void } }) => e.target.select() };
  async function copy() {
    // Without https there is no clipboard; the text can still be selected by hand.
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(setCopied, 2500, false); }
    catch { document.getElementById(id)?.focus(); }
  }
  return <div className="row link">
    <Field label={label}>{rows ? <textarea rows={rows} {...field} /> : <input {...field} />}</Field>
    <button type="button" className="primary" onClick={() => void copy()} aria-live="polite">{copied ? "Zkopírováno" : "Kopírovat"}</button>
  </div>;
}
/** A button that asks once more before it does something that cannot be taken back. */
export function Confirm({ children, question, yes, onYes }: { children: ReactNode; question: string; yes: string; onYes: () => void }) {
  const [asking, ask] = useState(false);
  const { busy } = useCoach();
  if (!asking) return <button type="button" className="secondary danger" disabled={busy} onClick={() => ask(true)}>{children}</button>;
  return <div className="confirm" role="group" aria-label={question}>
    <p>{question}</p>
    <button type="button" className="primary danger" autoFocus disabled={busy} onClick={() => { ask(false); onYes(); }}>{yes}</button>
    <button type="button" className="secondary" onClick={() => ask(false)}>Nechat být</button>
  </div>;
}
