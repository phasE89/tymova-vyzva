import { ANKLE, FAR, NEAR, stand, type Ball, type Point, type Pose } from "./puppet";

export interface Frame { x: number; /** minus = above the ground */ y: number; /** 1 looks where he came to, -1 back to his edge */ face: 1 | -1; pose: Pose; ball?: Ball }
/** Width of the screen and the place where he stops, in units from his edge. */
export interface Stage { w: number; spot: number; nearWave?: boolean }
export interface Act {
  name: string;
  /** stop: needs a free place on the ground; pass: goes through; edge: stays at the edge; below: looks out from under. */
  kind: "stop" | "pass" | "edge" | "below";
  ms: (s: Stage) => number;
  frame: (t: number, s: Stage) => Frame;
}

// --- small tools ----------------------------------------------------------------------------------------------
export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** 0 before a, 1 after b, smooth between. */
export const step = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** Up over [a, b], down over [c, d]. */
export const hold = (t: number, a: number, b: number, c: number, d: number) => step(t, a, b) * (1 - step(t, c, d));
/** A throw: 0 at both ends, 1 in the middle. */
export const arc = (u: number) => 4 * clamp(u) * (1 - clamp(u));
export const blinks = (t: number) => (t + 1210) % 3170 > 3060;

/** Standing still is never quite still: he breathes and blinks. */
export function idle(t: number): Pose {
  const p = stand(), breath = Math.sin(t / 420);
  p.hip.y += .6 * breath; p.lean = .012 * breath; p.tilt = .02 * Math.sin(t / 700); p.tail = .13 * Math.sin((t - 180) / 380);
  p.arms[FAR].fore += .04 * breath; p.arms[NEAR].fore += .04 * breath; p.blink = blinks(t);
  return p;
}

/** Walking or running, by the distance gone: a foot on the ground stays on its spot while the body moves over it.
 *  `run` 0 is a walk (one foot always down), 1 a run (both feet in the air for a moment). */
export function gait(distance: number, run = 0): { pose: Pose; y: number } {
  const p = stand(), reachOut = mix(23, 40, run), down = mix(.54, .345, run), cycle = ((distance / (2 * reachOut)) % 1 + 1) % 1;
  for (const side of [FAR, NEAR] as const) {
    const u = (cycle + (side === FAR ? 0 : .5)) % 1, foot = p.feet[side], half = down * reachOut, base = (side === FAR ? 4 : -4) - run * 3;
    if (u < down) {
      const k = u / down;
      foot.x = base + half - 2 * half * k;
      foot.pitch = -.22 * (1 - step(k, 0, .22));
      const heel = step(k, .62, 1) * .62; // the heel comes up over the toe before the foot leaves
      const toe = 13;
      foot.pitch += heel;
      foot.x += toe * (1 - Math.cos(heel)) + ANKLE * Math.sin(heel);
      foot.y = -ANKLE * Math.cos(heel) - Math.sin(heel) * toe;
    } else {
      const k = (u - down) / (1 - down), lift = mix(6, 17, run);
      foot.x = base + mix(-half + 7.6, half, smooth(k)); foot.y = -ANKLE - lift * arc(Math.pow(k, .8)) - 5.9 * (1 - step(k, 0, .45));
      foot.pitch = mix(.62, -.22, step(k, .05, .85)) + .25 * run * arc(k);
    }
  }
  // Highest when a leg passes under him; in a run that is the moment he is lowest and the flight lifts him.
  const beat = Math.cos(4 * Math.PI * (cycle - down / 2)), swing = Math.cos(2 * Math.PI * cycle - .32); // an arm goes against its leg
  p.hip.y += mix(1.6 - 1.5 * beat, 3.2 + 1.6 * beat, run);
  p.lean = mix(.05, .2, run); p.tilt = mix(-.02, -.08, run) + .02 * beat; p.tail = .22 * Math.sin(4 * Math.PI * cycle - 1) + .09 * swing;
  for (const i of [FAR, NEAR] as const) {
    const by = (i ? 1 : -1) * swing, upper = mix(.42 * by, .82 * by - .55, run);
    const bend = mix(.3 - .18 * upper, 1.74, run);
    p.arms[i] = { upper, fore: upper + bend, open: 0 };
  }
  return { pose: p, y: run ? -6 * run * arc((cycle % .5 - down) / (.5 - down)) : 0 };
}
export const WALK = 69, RUN = 182; // units a second

export const travel = (distance: number, speed: number) => (distance / speed) * 1000;

/** Between two poses. */
export function blend(a: Pose, b: Pose, k: number): Pose {
  const m = (x: number, y: number) => mix(x, y, k), at = <T extends Point>(p: T, q: T) => ({ x: m(p.x, q.x), y: m(p.y, q.y) });
  const foot = (i: 0 | 1) => ({ ...at(a.feet[i], b.feet[i]), pitch: m(a.feet[i].pitch, b.feet[i].pitch) });
  const arm = (i: 0 | 1) => ({ upper: m(a.arms[i].upper, b.arms[i].upper), fore: m(a.arms[i].fore, b.arms[i].fore), open: m(a.arms[i].open, b.arms[i].open) });
  return { hip: at(a.hip, b.hip), lean: m(a.lean, b.lean), tilt: m(a.tilt, b.tilt), tail: m(a.tail, b.tail), feet: [foot(0), foot(1)], arms: [arm(0), arm(1)],
    face: (k > .5 ? b : a).face, blink: (k > .5 ? b : a).blink, rot: m(a.rot, b.rot), squash: m(a.squash, b.squash),
    gaze: a.gaze || b.gaze ? m(a.gaze ?? 0, b.gaze ?? 0) : undefined,
    spin: m(a.spin ?? 0, b.spin ?? 0),
    shadowX: m(a.shadowX ?? a.hip.x * .5 + 3, b.shadowX ?? b.hip.x * .5 + 3) };
}
/** Raises an arm sideways and waves the open palm. `up` 0 to 1. */
export function wave(p: Pose, side: 0 | 1, t: number, up: number) {
  const s = side === FAR ? 1 : -1, rest = p.arms[side], sway = Math.sin(t / 90) * .32;
  p.arms[side] = { upper: mix(rest.upper, s * (1.72 + .08 * Math.sin(t / 100)), up), fore: mix(rest.fore, s * 2.25 + sway, up), open: step(up, .32, .78) };
}

