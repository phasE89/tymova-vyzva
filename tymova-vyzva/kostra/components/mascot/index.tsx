"use client";

import { useEffect, useRef } from "react";
import { acts, dodge, type Act, type Frame } from "./acts";
import { CONTROL, place, type Place } from "./stage";
import { loadSheet, VIEW, type Sheet } from "./puppet";
import { paint } from "./paint";
import "./mascot.css";

// The mascot lives in the app on his own: now and then he comes, does one act and goes. He has no switch. He never
// takes a tap, stays away while somebody types or a window is open, and does not come at all to those who asked
// their device for less motion. What he can do is in acts.ts, how he is drawn in puppet.ts.

const FIRST = [5000, 9000], PAUSE = [20000, 38000], QUIET = 3500; // calm in ms: at the start, between visits, after a touch
const TYPING = "input,textarea,select,[contenteditable=true]";
const WINDOW = "dialog[open],[aria-modal=true]";
/** ?maskot=vse or an act's name is a preview. Read once: the game changes its address later. */
const asked = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("maskot");
const between = ([a, b]: number[]) => a + Math.random() * (b - a);

export function Mascot() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => roamOn(canvas.current!), []);
  return <div className="mascot-layer" aria-hidden="true"><canvas className="mascot" ref={canvas} /></div>;
}

function roamOn(canvas: HTMLCanvasElement) {
  if (process.env.NODE_ENV === "development" && asked === "pas") {
    void import("./proof").then(m => m.proof(canvas));
    return;
  }
  const layer = canvas.parentElement!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let timer = 0, frame = 0, turn = 0, bag: Act[] = [], gone = false;
  let on: (Place & { start: number; last?: Frame }) | undefined;
  let sheet: Sheet | undefined, due = 0;

  const busy = () => document.hidden || still.matches || !!document.querySelector(WINDOW) || !!document.activeElement?.matches(TYPING);
  function choose() {
    if (asked) bag = [acts.find(a => a.name === asked) ?? acts[turn++ % acts.length]];
    if (!bag.length) {
      bag = [...acts].sort(() => Math.random() - .5);
      if (!turn++) bag = [acts[0], ...bag.filter(a => a !== acts[0])];
    }
    let pick = place(layer, bag, !!asked);
    if (!pick) {
      bag = [];
      pick = place(layer, acts.filter(a => a.kind === "below"), !!asked);
    }
    if (pick) bag = bag.filter(a => a !== pick.act);
    else bag = [];
    return pick;
  }
  function plan(delay: number) {
    clearTimeout(timer);
    due = performance.now() + delay;
    if (!gone && !document.hidden && !still.matches) timer = window.setTimeout(come, delay);
  }
  async function come() {
    if (on || gone || busy()) return;
    const deadline = due;
    try { sheet ??= await loadSheet(); } catch { return; }
    if (gone || busy() || on || due !== deadline) return;
    const picked = choose();
    if (!picked) return plan(6000);
    on = { ...picked, start: performance.now() };
    layer.dataset.act = on.act.name;
    layer.style.bottom = Math.max(0, innerHeight - on.ground) + "px";
    canvas.style.width = 2 * VIEW.side * on.scale + "px";
    frame = requestAnimationFrame(tick);
  }
  function leave(delay = asked ? 500 : between(PAUSE)) {
    on = undefined; delete layer.dataset.act;
    canvas.style.opacity = "0"; layer.style.bottom = "";
    cancelAnimationFrame(frame);
    plan(delay);
  }
  function tick(now: number) {
    if (!on || !sheet) return;
    const t = Math.max(0, now - on.start);
    if (t >= on.act.ms(on.stage)) return leave();
    const f = on.last = on.act.frame(t, on.stage);
    const { scale, width, side, ground } = on;
    const x = side > 0 ? f.x * scale : width - f.x * scale;
    paint(canvas, scale, sheet, f, side < 0);
    canvas.style.opacity = "1";
    canvas.style.transform = `translate3d(${x - VIEW.side * scale}px,${ground + (f.y - VIEW.up) * scale}px,0)`;
    frame = requestAnimationFrame(tick);
  }
  function tapped(e: PointerEvent) {
    if (!on?.last || (e.target as Element)?.closest?.(CONTROL)) return quiet();
    const { scale, side, last: f, width, ground } = on;
    const x = side > 0 ? f.x * scale : width - f.x * scale, y = ground + f.y * scale;
    if (Math.abs(e.clientX - x) > Math.max(26, 30 * scale) || e.clientY < y - 124 * scale || e.clientY > Math.min(y, ground)) return quiet();
    if (on.act.kind === "below" || on.act.kind === "edge" || on.act.name === "uhne") return leave();
    const away = on.act.kind === "pass" && f.x > on.stage.w / 2 ? 1 : -1;
    on = { ...on, act: dodge(f, away), start: performance.now(), last: undefined };
    layer.dataset.act = "uhne";
  }
  // Invalidate the reserved strip on layout changes rather than reading layout every frame.
  const quiet = () => leave(asked ? 600 : Math.max(QUIET, due - performance.now()));
  const changes = new MutationObserver(quiet);
  changes.observe(document.querySelector(".shell")!, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["open"] });
  window.addEventListener("pointerdown", tapped, { passive: true });
  const events = ["scroll", "resize", "keydown", "focusin", "focusout", "visibilitychange"];
  for (const event of events) window.addEventListener(event, quiet, true);
  still.addEventListener("change", quiet);
  plan(asked ? 600 : between(FIRST));
  return () => {
    gone = true; changes.disconnect(); leave();
    window.removeEventListener("pointerdown", tapped);
    for (const event of events) window.removeEventListener(event, quiet, true);
    still.removeEventListener("change", quiet);
  };
}
