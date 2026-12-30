"use client";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { points } from "@/lib/czech";
import type { DrillConfig } from "@/lib/config-types";
import { clock, drills } from "@/lib/drills";
import { countTap } from "./scene/feedback";
import { byMotif } from "@/lib/motif";
import { sheets } from "@/lib/sheets";
import { playSound } from "@/lib/sound";
import { calm } from "./ui";
import "./drill.css";

/** One repetition: every cell of the sheet in turn, in hard steps, and back to the first one. */
function repetition({ columns, rows, frames }: { columns: number; rows: number; frames: number }): Keyframe[] {
  return Array.from({ length: frames + 1 }, (_, i) => {
    const cell = i % frames;
    return { offset: i / frames, easing: "steps(1, end)",
      transform: `translate(${-100 * (cell % columns) / columns}%, ${-100 * Math.floor(cell / columns) / rows}%)` };
  });
}
/** Some drills here are measured in time. */
const timed = drills.some(d => d.unit === "seconds");
// A drill without a sheet still answers the tap: the figure hops, in a timed hold it only breathes in.
const breath: Keyframe[] = [{ transform: "none" }, { transform: "scale(1.015, 1.03)" }, { transform: "none" }];
const hop: Keyframe[] = [{ transform: "none" }, { transform: "scale(1.04, .92)" }, { transform: "translateY(-9%) scale(.97, 1.05)" }, { transform: "none" }];

/** The figure stands still and does one repetition per tap. Taps during a repetition add at most one more, so it
 *  always settles soon after the last one. */
function useFigure({ art, unit }: DrillConfig) {
  const image = useRef<HTMLImageElement>(null);
  const running = useRef<Animation | null>(null);
  const sheet = sheets[art];
  const move = useCallback((direction: 1 | -1) => {
    if (direction < 0) {
      running.current?.cancel();
      running.current = null;
      return;
    }
    if (!image.current || calm()) return;
    const now = running.current;
    if (now?.playState === "running") {
      const { progress, currentIteration } = now.effect!.getComputedTiming();
      if ((progress ?? 0) > .35) now.effect!.updateTiming({ iterations: (currentIteration ?? 0) + 2 });
      now.playbackRate = Math.min(1.25, now.playbackRate + .06);
      return;
    }
    const hold = unit === "seconds";
    running.current = image.current.animate(sheet ? repetition(sheet) : hold ? breath : hop, { duration: sheet?.ms ?? (hold ? 900 : 380) });
  }, [sheet, unit]);
  return { image, sheet, move };
}

/** A held button keeps counting, faster and faster. The tap itself stays an ordinary click, also from a keyboard. */
function useHold(step: (direction: 1 | -1, held: boolean) => void) {
  const latest = useRef(step), timer = useRef(0), counted = useRef(false);
  latest.current = step;
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => stop, []);
  return (direction: 1 | -1) => ({
    onPointerDown({ currentTarget: button, button: which, pointerId }: PointerEvent<HTMLButtonElement>) {
      stop();
      counted.current = false;
      if (which) return;
      // A touch belongs to the button until it ends; let go, so that a finger moved away stops the counting.
      if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
      let wait = 190;
      const again = () => {
        if (button.disabled) return;
        counted.current = true;
        latest.current(direction, true);
        timer.current = window.setTimeout(again, wait = Math.max(45, wait * .9));
      };
      timer.current = window.setTimeout(again, 420);
    },
    onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop,
    onContextMenu: (event: { preventDefault(): void }) => event.preventDefault(),
    onClick({ detail }: { detail: number }) {
      if (!counted.current || !detail) latest.current(direction, false); // detail 0: the keyboard
      counted.current = false;
    },
  });
}

export function DrillCard({ drill, index, value, locked, invalid, onStep, onType, onTime }: {
  drill: DrillConfig; index: number; value: string; locked: boolean; invalid: boolean;
  onStep: (direction: 1 | -1, held: boolean) => void; onType: (value: string) => void; onTime: () => void;
}) {
  const { image, sheet, move } = useFigure(drill);
  // The still picture stands in the sheet's place until the whole sheet is unpacked.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (sheet) image.current?.decode().then(() => setReady(true), () => {});
  }, [sheet, image]);
  const time = drill.unit === "seconds", amount = Number(value) || 0;
  const by = time ? clock(drill.per) : String(drill.per);
  // "2 body" alone is clear until a drill measured in time stands next to it. A longer word than "dřep" would break the line.
  const one = drill.accusative[0], what = drill.per > 1 && !time ? drill.per : time ? drill.per === 1 ? "vteřinu" : drill.per < 60 ? drill.per + "\u00a0s" : clock(drill.per) : one.length < 5 ? one : "kus";
  const worth = drill.per === 1 && !time && !timed ? points(drill.points) : `${drill.points} b. za ${what}`;
  function step(direction: 1 | -1, held: boolean) {
    playSound(direction > 0 ? "plus" : "minus");
    move(direction);
    onStep(direction, held);
  }
  const press = useHold(step);
  const still = `/art/cviky/${drill.art}.webp`;
  return <article className={"drill tile-" + (index % 5 + 1)} data-invalid={invalid || undefined}>
    <label className={"drill-picture" + byMotif("", " plain")} data-art={drill.art} htmlFor={"plus-" + drill.key} aria-hidden="true">
      {sheet ? <span className="film" style={{
        width: `min(100cqw, ${92 * (sheet.grow ?? 1) * sheet.width / sheet.height}cqh)`,
        aspectRatio: `${sheet.width} / ${sheet.height}`,
        backgroundImage: ready ? "none" : `url(${still})` }}>
        <img ref={image} fetchPriority="low" src={`/art/cviky/${drill.art}-serie.webp`} alt="" draggable={false}
          style={{ width: sheet.columns * 100 + "%", height: sheet.rows * 100 + "%", opacity: ready ? 1 : 0 }} /></span>
      : <img ref={image} className="still" src={still} alt="" draggable={false} />}
    </label>
    <div className="drill-words">
      <h2><label htmlFor={"cvik-" + drill.key}>{drill.name}</label></h2>
      <p>{worth}</p>
    </div>
    <div className="drill-count" onClickCapture={countTap}>
      <button type="button" className="less" disabled={locked || amount <= 0} aria-label={drill.name + " ubrat " + by} {...press(-1)}>
        <span><Minus aria-hidden="true" /></span></button>
      {time ? <button type="button" id={"cvik-" + drill.key} className="amount" disabled={locked} aria-haspopup="dialog"
        aria-label={drill.name + " " + clock(amount) + ", napsat čas"} onClick={onTime}>{clock(amount)}</button>
      : <input id={"cvik-" + drill.key} className="amount" type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder="0"
        maxLength={5} readOnly={locked} value={value} aria-invalid={invalid} aria-describedby={invalid ? "training-hint" : undefined}
        onFocus={event => event.currentTarget.select()} onChange={event => onType(event.target.value.replace(/\D/g, ""))} />}
      <button type="button" id={"plus-" + drill.key} className="more" disabled={locked || amount >= drill.maxPerLog}
        aria-label={drill.name + " přidat " + by} {...press(1)}><span><Plus aria-hidden="true" /></span></button>
    </div>
  </article>;
}
