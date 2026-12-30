// To add an act, call visit("name", durationMs, t => ({ pose: idle(t) })) and include it in acts below.
// Animate in local milliseconds. Keep the start and end close to stand(). Feet are ground-relative,
// angles in radians, positive x towards the pitch. The stage handles the opposite edge and clear space.
import { ANKLE, BALL, FAR, NEAR, instep, type Arm, type Ball, type Point, type Pose } from "./puppet";
import { arc, blend, blinks, clamp, gait, hold, idle, mix, RUN, step, travel, WALK, wave, type Act, type Frame, type Stage } from "./motion";
export type { Act, Frame, Stage } from "./motion";

/** The ball under his near arm, the hand below it. */
function carried(p: Pose): Ball {
  p.arms[NEAR] = { ...CARRY };
  return { ...HIP(p), turn: 0, held: true };
}
const CARRY: Arm = { upper: -.75, fore: 1.1, open: 0 }, HIP = (p: Pose): Point => ({ x: p.hip.x + 4.5, y: p.hip.y - 13.5 });
type Action = (t: number, stage: Stage) => Pick<Frame, "pose" | "ball"> & { y?: number };

// Match the supporting ankle to the standing pose, then let the trailing toe lift into the stride.
function atRest(d: number, run = 0) {
  const stride = gait(d + (run ? 8.3 : 9.92), run), reach = run ? 8 : 10;
  if (Math.abs(d) >= reach) return stride;
  const pose = blend(idle(0), stride.pose, step(Math.abs(d), 0, reach));
  pose.feet[FAR] = stride.pose.feet[FAR];
  pose.feet[NEAR].y -= 3 * arc(Math.abs(d) / reach);
  return { pose, y: stride.y };
}

function visit(name: string, ms: number, thing: Action, carry = false): Act {
  const way = (s: Stage) => travel(s.spot + 38, WALK), turn = 380;
  return {
    name, kind: "stop", ms: s => 2 * way(s) + ms + turn,
    frame(t, s) {
      const now = t - way(s);
      if (now >= 0 && now < ms) return { x: s.spot, y: 0, face: 1, ...thing(now, s) };
      const leaving = now >= ms, u = (now - ms) / turn;
      const d = WALK * (leaving ? Math.max(0, now - ms - turn) : now) / 1000;
      const { pose: p } = atRest(d);
      const hop = arc((u - .25) / .56);
      p.hip.y += 5 * (hold(u, 0, .18, .2, .3) + hold(u, .8, .87, .88, 1));
      p.tilt -= .11 * hold(u, 0, .24, .65, 1);
      p.tail += .28 * hop;
      p.blink = blinks(t + 900);
      return { x: s.spot - Math.abs(d), y: -7 * hop, face: u < .54 ? 1 : -1, pose: p, ball: carry ? carried(p) : undefined };
    },
  };
}

const hello = visit("zamava", 1850, (t, stage) => {
  const p = idle(t), up = hold(t, 130, 410, 1410, 1760);
  p.hip.y += 3 * hold(t, 0, 115, 130, 300);
  p.hip.x += 4.5 * up;
  p.arms[NEAR].upper -= .23 * up;
  p.lean -= .12 * up;
  p.tilt += -.12 * hold(t, 220, 540, 920, 1640) + .04 * Math.sin(t / 172) * up;
  p.tail += .31 * hold(t, 250, 560, 1430, 1850);
  wave(p, stage.nearWave ? NEAR : FAR, t, up);
  return { pose: p };
});

const squats = visit("drepy", 2290, t => {
  const p = idle(t);
  const k = hold(t, 0, 470, 650, 980) + hold(t, 1160, 1500, 1770, 2070);
  p.hip.y += 13.5 * k; p.hip.x -= 7 * k; p.lean += .42 * k;
  p.tilt -= .24 * k; p.tail += .34 * (hold(t, 140, 540, 750, 1110) + hold(t, 1300, 1630, 1810, 2230));
  for (const i of [FAR, NEAR] as const) {
    const a = p.arms[i];
    a.upper = mix(a.upper, i ? 1.28 : 1.62, k);
    a.fore = mix(a.fore, i ? 1.46 : 1.76, k);
  }
  return { pose: p };
});

// Two quick touches, a higher one, then catch the ball on the way down.
const juggle = visit("pinka", 2580, t => {
  const p = idle(t), active = hold(t, 0, 280, 2130, 2490);
  const times = [400, 900, 1400, 2100];
  const kick = Math.max(...times.map(at => hold(t - at, -185, 30, 48, 260)));
  p.hip.x = 5 * active; p.hip.y += 2.4 * (active - kick);
  p.tilt += .24 * active - .32 * hold(t, 1410, 1690, 1800, 2050);
  p.lean -= .12 * kick; p.tail -= .24 * kick;
  p.arms[NEAR] = { upper: -.75, fore: mix(CARRY.fore, -.28, active), open: 0 };
  p.arms[FAR].upper -= .57 * active;
  const hand = HIP(p), at = times.findIndex(ms => t <= ms + 30);
  const reach = Math.max(...times.map(ms => hold(t - ms, -198, -30, 48, 258)));
  const boot = (k: number) => ({ x: 21, y: -ANKLE - 4 - 11 * k, pitch: -.14 * k });
  const foot = p.feet[NEAR] = boot(kick);
  foot.x = mix(-6.5, foot.x, reach); foot.y += 4 * (1 - active);
  // Give every bounce 60 ms on the rising instep so it survives a dropped frame.
  const low = instep(boot(step(-30, -185, 30))), high = instep(boot(1));
  if (at >= 0 && t >= times[at] - 30) return { pose: p, ball: { ...instep(foot), turn: 1 + at * 2 * Math.PI / 3 } };
  if (at <= 0) {
    const drop = at === 0, k = clamp(drop ? t / 370 : 1 - (t - 2130) / 390), target = drop ? low : high;
    return { pose: p, ball: { x: mix(hand.x, target.x, k), y: mix(hand.y, target.y, k * k) - (drop ? 0 : 17 * arc(k)), turn: k, held: k < .27 } };
  }
  const u = (t - times[at - 1] - 30) / (times[at] - times[at - 1] - 60);
  return { pose: p, ball: { x: mix(high.x, low.x, u) + (at === 3 ? 11 : 4) * arc(u),
    y: mix(high.y, low.y, u) - (at === 3 ? 56 : 33) * arc(u), turn: 1 + (at - 1 + u) * 2 * Math.PI / 3 } };
}, true);

const joy = visit("raduje se", 1760, t => {
  const p = idle(t), air = arc((t - 245) / 460);
  const dip = hold(t, 0, 165, 190, 260) + hold(t, 690, 790, 830, 1080);
  p.hip.y += 10 * dip; p.lean += .19 * dip; p.tilt -= .12 * air;
  p.squash = 1 + .035 * air - .04 * dip;
  p.feet[NEAR].x -= 7 * air; p.feet[NEAR].y -= 11 * air; p.feet[NEAR].pitch = .74 * air;
  for (const i of [FAR, NEAR] as const) {
    const k = hold(t, 145, 370, i ? 835 : 1220, i ? 1290 : 1690), s = i ? -1 : 1;
    const arm = p.arms[i];
    arm.upper = mix(arm.upper, s * 1.92, k); arm.fore = mix(arm.fore, s * 2.32, k); arm.open = step(k, .22, .71);
  }
  p.tail += .37 * hold(t, 350, 570, 740, 1030);
  p.face = t >= 305 && t < 1410 ? "happy" : "calm";
  return { pose: p, y: -22 * air };
});

const cross: Act = {
  name: "prejde", kind: "pass", ms: s => travel(s.w + 84, WALK),
  frame(t) {
    const x = -42 + WALK * t / 1000, { pose, y } = gait(x);
    pose.blink = blinks(t);
    const up = hold(t, 2690, 3020, 3570, 3910);
    wave(pose, FAR, t, up);
    pose.lean -= .08 * up;
    pose.tilt -= .17 * hold(t, 2430, 2890, 3250, 3910);
    return { x, y, face: 1, pose };
  },
};

const dribble: Act = {
  name: "probehne s micem", kind: "pass", ms: s => travel(s.w + 120, RUN),
  frame(t) {
    const x = -70 + RUN * t / 1000, { pose, y } = gait(x, 1), u = ((x / 80) % 1 + 1) % 1;
    pose.tilt += .15 - .11 * arc(u);
    const lead = 36 + 13 * arc(u);
    return { x, y, face: 1, pose, ball: { x: lead, y: -BALL - y - 3 * arc(u * 1.5), turn: (x + lead) / BALL } };
  },
};

const peek: Act = {
  name: "vykoukne", kind: "edge", ms: () => 2700,
  frame(t) {
    const out = hold(t, 0, 460, 2090, 2690), p = idle(t);
    p.lean = .66 * out; p.tilt = -.38 * out + .22 * hold(t, 540, 820, 1260, 1500);
    p.hip.x += 7 * out;
    p.tail += .33 * hold(t, 180, 640, 2210, 2700);
    wave(p, FAR, t, hold(t, 870, 1170, 1860, 2110));
    p.arms[FAR].fore -= .35 * out;
    return { x: mix(-55, -24, out), y: 0, face: 1, pose: p };
  },
};

const under: Act = {
  name: "vykoukne zdola", kind: "below", ms: () => 2620,
  frame(t, s) {
    const up = hold(t, 0, 350, 2190, 2580), p = idle(t);
    p.tilt += -.22 * hold(t, 490, 780, 1370, 1680) + .16 * hold(t, 1500, 1770, 2080, 2310);
    p.lean += .11 * hold(t, 310, 750, 1300, 1730);
    return { x: s.spot, y: mix(128, 76, up) - 5 * arc((t - 250) / 460), face: 1, pose: p };
  },
};

export function dodge(from: Frame, away: 1 | -1): Act {
  const x1 = from.x + away * 32;
  function catchBall(p: Pose, t: number) {
    if (!from.ball) return;
    const k = step(t, 0, 230), aim = HIP(p);
    p.arms[NEAR].upper = mix(p.arms[NEAR].upper, CARRY.upper, k);
    p.arms[NEAR].fore = mix(p.arms[NEAR].fore, CARRY.fore, k);
    return { x: mix(from.ball.x, aim.x, k), y: mix(from.ball.y, aim.y, k) - 7 * arc(k),
      turn: from.ball.turn + k * 2, held: from.ball.held || k > .74 };
  }
  return {
    name: "uhne", kind: "pass", ms: s => 820 + travel((away > 0 ? s.w - x1 : x1) + 52, RUN),
    frame(t) {
      if (t < 820) {
        const air = arc((t - 90) / 330), p = blend(from.pose, idle(0), step(t, 0, 210));
        p.face = from.pose.face;
        p.hip.y += 6 * (hold(t, 0, 65, 68, 130) + hold(t, 405, 485, 505, 650));
        p.tail -= .32 * hold(t, 190, 320, 420, 645);
        p.tilt -= .2 * hold(t, 80, 255, 560, 810);
        for (const i of [FAR, NEAR] as const) {
          p.arms[i].upper += (i ? -1 : 1) * 1.24 * air;
          p.arms[i].fore += (i ? -1 : 1) * 1.44 * air;
        }
        return { x: mix(from.x, x1, step(t, 90, 420)), y: mix(from.y, 0, step(t, 0, 290)) - 18 * air,
          face: t < 240 ? from.face : away, pose: p, ball: catchBall(p, t) };
      }
      const gone = RUN * (t - 820) / 1000, { pose, y } = atRest(gone, 1);
      pose.face = from.pose.face;
      return { x: x1 + away * gone, y, face: away, pose, ball: catchBall(pose, t) };
    },
  };
}

export const acts: Act[] = [hello, cross, juggle, peek, squats, dribble, under, joy];
