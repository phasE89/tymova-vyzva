"use client";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { X } from "lucide-react";
import { playSound } from "@/lib/sound";
import { useBadges } from "./game-context";
import "./dialog.css";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  return <div className="meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max}
    aria-valuenow={Math.min(max, value)}>
    <i style={{ width: "100%", transform: `scaleX(${Math.min(1, value / Math.max(1, max))})`, transformOrigin: "left" }} />
  </div>;
}

/** A paper card over the page. Mount it to open it; it closes by the cross, Esc or a tap beside it. */
export function Dialog({ label, className = "", onClose, children }: {
  label: string; className?: string; onClose: () => void; children: ReactNode | ((close: () => void) => ReactNode);
}) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (box.current!.open) return;
    box.current!.showModal();
    // The browser gives the focus to the cross; a form wants it in its first field.
    box.current!.querySelector("input")?.focus();
  }, []);
  const close = () => box.current?.close();
  return <dialog ref={box} className={"card-dialog " + className} aria-label={label} onClose={onClose}
    onClick={event => { if (event.target === box.current) close(); }}>
    <div className="card-dialog-paper">
      <button type="button" className="dialog-close" aria-label="Zavřít" onClick={close}><X aria-hidden="true" /></button>
      {typeof children === "function" ? children(close) : children}
    </div>
  </dialog>;
}

/** The chosen face, or the first letter of the name until one is chosen. */
export function Avatar({ id, name, size = 44 }: { id: string | null; name: string; size?: number }) {
  return <span className="avatar" style={{ "--face": size + "px" } as CSSProperties} aria-hidden="true">
    {id ? <img src={`/art/tvare/${id}.webp`} width={size} height={size} alt="" loading="lazy" /> : name.slice(0, 1).toUpperCase()}
  </span>;
}

/** A sewn patch; the drills' badges carry one to three stars. */
export function Patch({ art, step, size = 96 }: { art: string; step?: number; size?: number }) {
  return <span className="patch-art" style={{ "--patch": size + "px" } as CSSProperties} aria-hidden="true">
    <img src={`/art/nasivky/${art}.webp`} width={size} height={size} alt="" loading="lazy" />
    {step && <span className="patch-stars" style={{ fontSize: Math.max(9, size * .15) }}>{Array.from({ length: step }, (_, i) =>
      <svg key={i} viewBox="0 0 24 24"><path d="M12 1.8l3 6.7 7.2.8-5.4 4.9 1.5 7.2L12 17.7l-6.3 3.7 1.5-7.2L1.8 9.3l7.2-.8z" /></svg>)}</span>}
  </span>;
}

/** The badge somebody wears next to the name. */
export function WornBadge({ code, size = 24 }: { code: string | null; size?: number }) {
  const [badge] = useBadges()(code ? [code] : []);
  return badge ? <img className="worn-badge" src={`/art/nasivky/${badge.art}.webp`} width={size} height={size}
    alt={"odznak " + badge.title} title={badge.title} /> : null;
}

/** A row of choices where one is always picked. */
export function Choice<T extends string>({ label, value, options, onPick, className = "" }: {
  label: string; value: T; options: readonly (readonly [T, string])[]; onPick: (value: T) => void; className?: string;
}) {
  return <div className={"choice " + className} role="group" aria-label={label}>
    {options.map(([id, text]) => <button key={id} type="button" aria-pressed={id === value}
      onClick={() => { if (id !== value) { playSound("tuk"); onPick(id); } }}>{text}</button>)}
  </div>;
}
