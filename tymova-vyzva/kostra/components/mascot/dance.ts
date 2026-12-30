import { BEAT_MS } from "@/lib/sound";
import { arc, blend, clamp, hold, mix, step, wave, type Frame } from "./motion";
import { ANKLE, FAR, NEAR, instep, stand, type Ball, type Pose } from "./puppet";


function stance(): Pose {
  const p = stand();
  p.feet[FAR].x = 11; p.feet[NEAR].x = -11;
  p.arms[FAR] = { upper: .68, fore: .87, open: 0 };
  p.arms[NEAR] = { upper: -.68, fore: -.87, open: 0 };
  p.hip.y += 4;
  return p;
}

function lift(p: Pose, i: 0 | 1, k: number, angle: number, open = true) {
  const s = i ? -1 : 1;
  p.arms[i] = { upper: s * mix(.68, angle - .35, k), fore: s * mix(.87, angle + .2, k), open: open ? step(k, .24, .69) : 0 };
}

function star(p: Pose, k: number) {
  lift(p, NEAR, k, 2.26); lift(p, FAR, k, 2.08);
}

function entrance(b: number): Frame {
  const p = stance(), air = arc((b - .31) / .86), down = hold(b, 1.15, 1.31, 1.36, 1.78);
  const up = hold(b, .12, .61, 1.29, 1.97);
  p.hip.y += 10 * down - 3 * air; p.lean = .22 * down;
  p.tilt = -.15 * up + .08 * down; p.tail = .45 * hold(b, .54, .97, 1.14, 1.8);
  p.squash = 1 + .03 * air - .04 * down;
  star(p, up);
  p.feet[NEAR].x -= 5 * air; p.feet[NEAR].y -= 12 * air; p.feet[NEAR].pitch = .6 * air;
  return { x: 0, y: 145 * (1 - step(b, 0, .52)) - 20 * air, face: 1, pose: p };
}

// The downbeat belongs to the planted boot. The other knee comes up under the opposite paw.
function stepUp(p: Pose, n: number, u: number, style: number) {
  const right = n % 2 === 0, s = right ? 1 : -1;
  const support = right ? FAR : NEAR, free = right ? NEAR : FAR;
  const k = hold(u, 0, .32, n === 2 ? .68 : .51, 1), knee = hold(u, .09, .41, .61, .94);
  const dip = hold(u, 0, .14, .15, .41) + .55 * hold(u, .71, .91, .92, 1);
  p.hip.x = 9 * s * k; p.hip.y += 5 * dip - 3 * k;
  p.lean = s * .105 * k; p.tilt = -.24 * s * hold(u, .07, .46, .63, 1);
  const foot = p.feet[free], kick = (style === 1 && right) || n === 3 || (!right && style === 2);
  foot.y -= (kick ? 14 : 18) * knee;
  foot.x += (right ? (kick ? -13 : -6) : kick ? 14 : 8) * knee;
  foot.pitch = (right ? (kick ? .93 : .72) : kick ? -.21 : .17) * knee;
  lift(p, support, k, style === 2 ? 1.3 : right ? 2.09 : 2.38);
  lift(p, free, knee, style === 2 ? 1.91 : 1.02, false);
  if (style === 3 && free === NEAR) p.arms[free].fore += 1.35 * knee;
  if (style === 3 && free === FAR) {
    p.arms[free].upper += .25 * knee;
    p.arms[free].fore -= .56 * knee;
  }
}

// Each reply takes two beats and returns to the same stance.
function reply(p: Pose, b: number, style: number) {
  const side = Math.sin(Math.PI * b), dip = Math.sin(Math.PI * b) ** 2;
  p.hip.x = side * (style === 2 ? 5 : 8);
  p.hip.y += (style === 2 ? 8 : 7) * dip;
  p.lean = .19 * dip - .23 * side;
  p.tilt = .16 * side;
  const k = hold(b, 0, .43, 1.47, 2);
  for (const i of [FAR, NEAR] as const) {
    const swish = (i ? -1 : 1) * side;
    const arm = [1.54 + .62 * swish, 2.1 - .5 * dip, 1.25, 1.72 - .62 * swish][style];
    lift(p, i, k, i === FAR ? Math.min(arm, 1.95) : arm);
  }
}

function leap(p: Pose, b: number, style: number) {
  // Two small skips answer the long jump every fourth time.
  const double = style === 3;
  if (double) b = (b % 1) * 2;
  const dip = hold(b, 0, .29, .33, .5) + hold(b, 1.28, 1.43, 1.51, 1.95);
  const air = arc((b - .49) / .82);
  p.hip.y += (double ? 5 : 10) * dip - 3 * air; p.lean = .25 * dip; p.tilt = -.18 * air;
  p.squash = 1 + .036 * air - .04 * dip;
  const up = hold(b, .26, .71, 1.2, 1.92);
  star(p, double ? .69 * up : up);
  for (const i of [FAR, NEAR] as const) {
    const wide = style === 1 || style === 3;
    const foot = p.feet[i], tuck = style === 2 ? i === FAR : i === NEAR;
    foot.x += (wide ? (i ? -9 : 9) : tuck ? -6 : 3) * air;
    foot.y -= (wide ? 8 : tuck ? 16 : 4) * air;
    foot.pitch = (tuck ? .73 : -.1) * air;
  }
  return -(double ? 8 : 21) * air;
}

// Only turn in flight. The arms gather for the spin and open to brake it before landing.
function spin(p: Pose, b: number) {
  const u = clamp((b - .34) / 1.18), air = arc(u);
  const dip = hold(b, 0, .23, .24, .38) + hold(b, 1.49, 1.63, 1.66, 2);
  p.spin = 2 * Math.PI * (u > .5 ? u - 1 : u);
  p.hip.y += 8 * dip - 2 * air;
  p.lean = .21 * dip;
  p.tilt = -.1 * air * Math.cos(p.spin);
  const wide = hold(b, 0, .36, 1.56, 2);
  for (const i of [FAR, NEAR] as const) {
    lift(p, i, wide, 2.12 - 1.35 * air + .47 * Math.sin(p.spin) ** 2, false);
    p.feet[i].x += (i ? -1 : 1) * (4 * Math.sin(p.spin) ** 2 + air);
    p.feet[i].y -= 6 * air;
    p.feet[i].pitch = .36 * air;
  }
  return -25 * air;
}

function greet(p: Pose, b: number) {
  const up = hold(b, 0, .44, 2.34, 3), nod = Math.sin(2 * Math.PI * b) * up;
  p.gaze = hold(b, 0, .43, 2.56, 3);
  p.hip.y += 3 * nod; p.tilt = -.1 * up + .065 * nod;
  wave(p, NEAR, b * BEAT_MS, up);
  lift(p, FAR, up, 1.35);
}

function kickingBoot(k: number, reach: number) {
  return { x: mix(-11, 33, reach), y: -ANKLE - 18 * k, pitch: -.21 * k };
}

// Catch the ball on the boot for half a beat, pop it up and volley the return.
function doubleTouch(p: Pose, b: number): Ball {
  const up = hold(b, .14, .88, 3.2, 3.87), toss = arc((b - 1.5) / 1.35);
  const flick = hold(b, 1.32, 1.5, 1.54, 1.84) + hold(b, 2.85, 3, 3.08, 3.35);
  const k = up * (.82 + .18 * flick) - .18 * toss;
  p.hip.x = 11 * up; p.lean = -.24 * up; p.tilt = .27 * up - .48 * toss - .47 * hold(b, 2.92, 3.4, 3.56, 4);
  lift(p, NEAR, up, 1.67 + .48 * toss);
  lift(p, FAR, up, 2.16 + .28 * toss);
  const foot = p.feet[NEAR] = kickingBoot(k, up);
  const incoming = Math.max(0, .92 - b), out = Math.max(0, b - 3);
  const { x, y } = instep(incoming ? kickingBoot(.82, 1) : out || toss ? kickingBoot(1, 1) : foot);
  return { x: x + 250 * incoming ** 2 + 20 * toss + 190 * out,
    y: y - 85 * incoming + 57 * incoming ** 2 - 68 * toss - 147 * out + 61 * out ** 2, turn: 8 * (out - incoming + clamp((b - 1.5) / 1.35)) };
}

export function dancing(time: number): Frame {
  const beats = time / BEAT_MS;
  if (beats < 2) return entrance(beats);
  // Wrap in milliseconds so a comparison at a blink or pose boundary agrees on every lap.
  const elapsed = (time - 2 * BEAT_MS) % (128 * BEAT_MS);
  const b = elapsed % (8 * BEAT_MS) / BEAT_MS, phrase = Math.floor(elapsed / (8 * BEAT_MS));
  const p = stance(), n = Math.floor(b), style = phrase % 4;
  const hello = phrase === 4 || phrase === 13, turn = phrase === 7 || phrase === 14;
  let y = 0, ball: Ball | undefined;
  if (n < 4) {
    // Every fourth hook holds the first knee through the clap, then answers with two fast steps.
    if (style === 3 && b < 2) stepUp(p, 0, b / 2, style);
    else if (style === 3 && n === 2) stepUp(p, Math.floor(2 * b) - 3, (b * 2) % 1, style);
    else stepUp(p, n, b - n, style);
  } else if (hello && b < 7) greet(p, b - 4);
  else if (hello) y = leap(p, 2 * (b - 7), 1);
  else if (phrase === 10) ball = doubleTouch(p, b - 4);
  else if (n < 6) reply(p, b - 4, (style + Math.floor(phrase / 4)) % 4);
  else if (turn) y = spin(p, b - 6);
  else y = leap(p, b - 6, (phrase + Math.floor(phrase / 4)) % 4);
  p.tail = .27 * Math.sin((b - .17) * Math.PI) * step(beats, 2, 2.4) - .11 * Math.sin(2 * Math.PI * b);
  p.face = !hello && phrase !== 10 && !turn && phrase % 2 === 0 && b >= 5.6 && b < 7.7 ? "happy" : "calm";
  p.blink = (b > 2.76 && b < 2.96) || (!!p.gaze && p.gaze > .2 && p.gaze < .8);
  return { x: 0, y, face: 1, pose: p, ball };
}

export function portrait(): Frame {
  const p = stance();
  lift(p, FAR, 1, 2.09); lift(p, NEAR, 1, 1.43);
  p.tilt = -.1;
  return { pose: p, x: 0, y: 0, face: 1 };
}

// A tap interrupts the phrase, but the band keeps playing. Rejoin the current beat, even on a second tap.
export interface Trick { which: number; start: number; from: Frame }
export const tricks = [header, plane, volley];
export function show(time: number, trick?: Trick): Frame {
  const base = dancing(time);
  if (!trick) return base;
  const u = (time - trick.start) / (2 * BEAT_MS);
  if (u >= 1) return base;
  const f = tricks[trick.which % tricks.length](u);
  const a = u < .5 ? trick.from : base, k = hold(u, 0, .18, .77, 1);
  f.pose = blend(a.pose, f.pose, k);
  f.pose.face = base.pose.face; f.pose.blink = base.pose.blink;
  // On wide stages the whole arc can fit. Fade the endpoints, including a trick interrupted by another tap.
  const visible = hold(u, 0, .08, .92, 1);
  if (a.ball && visible < .5) f.ball = { ...a.ball, opacity: (a.ball.opacity ?? 1) * (1 - visible * 2) };
  else if (f.ball) f.ball.opacity = a.ball ? 2 * visible - 1 : visible;
  f.y = mix(a.y, f.y, k);
  return f;
}

function header(u: number): Frame {
  const p = stance(), hit = arc((u - .25) / .42);
  p.hip.y += 8 * (hold(u, 0, .16, .19, .29) + hold(u, .65, .71, .74, .94));
  p.tilt = -.21; p.tail = .4 * hit;
  lift(p, NEAR, 1, 1.6); lift(p, FAR, 1, 1.4);
  const t = u - .46, y = -11 * hit;
  return { pose: p, x: 0, y, face: 1, ball: { x: 2 - 206 * t, y: -128 - y - 145 * Math.abs(t) + 330 * t * t, turn: -10 * u } };
}

function plane(u: number): Frame {
  const p = stance(), soar = hold(u, .1, .32, .66, .91), rock = Math.sin((u - .29) * 15);
  p.hip.x = -6 * soar; p.lean = (.52 + .08 * rock) * soar; p.tilt = -.38 * soar;
  p.feet[NEAR].x -= 24 * soar; p.feet[NEAR].y -= 23 * soar; p.feet[NEAR].pitch = 1.06 * soar;
  p.tail = -.44 * soar; p.shadowX = mix(3, p.feet[FAR].x + 6, soar);
  lift(p, NEAR, 1, 1.52 + .34 * rock); lift(p, FAR, 1, 1.5 - .28 * rock);
  return { x: 0, y: 0, face: 1, pose: p };
}

function volley(u: number): Frame {
  const p = stance(), k = hold(u, .18, .46, .54, .87);
  p.hip.x = 11 * k; p.lean = -.24 * k; p.tilt = .27 - .4 * k;
  const foot = p.feet[NEAR] = kickingBoot(k, hold(u, .2, .4, .55, .85));
  lift(p, NEAR, 1, 1.14 + .48 * k); lift(p, FAR, 1, 1.68 + .46 * k);
  // During the strike the ball rides the rising laces. Both free flights start at those exact endpoints.
  const t = u - .46, aim = instep(foot);
  if (u < .4) {
    const d = .4 - u, hit = instep(kickingBoot(step(.4, .18, .46), 1));
    aim.x = hit.x + 178 * d + 365 * d * d;
    aim.y = hit.y - 113 * d + 300 * d * d;
  } else if (t > 0) {
    const hit = instep(kickingBoot(1, 1));
    aim.x = hit.x + 197 * t + 132 * t * t;
    aim.y = hit.y - 312 * t + 224 * t * t;
  }
  return { x: 0, y: 0, face: 1, pose: p, ball: { ...aim, turn: 13 * Math.abs(t) } };
}
