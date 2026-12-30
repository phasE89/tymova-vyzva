// The mascot is a cut-out puppet: a dozen painted parts (public/art/maskot.webp) on a small skeleton.
// Units: the ground is y = 0, up is minus, he stands about 118 units tall and looks towards +x.
// A Pose says where every joint is; draw() paints it. What he does with his body is in acts.ts.
import { MASCOT_SHEET } from "@/lib/motif";
import { turnedHead } from "./turn";

export interface Point { x: number; y: number }
export interface Foot extends Point { /** Ankle. */ pitch: number }
/** Angles of the upper arm and the forearm from straight down, + is forwards; `open` shows the palm with fingers up. */
export interface Arm { upper: number; fore: number; open: number }
export interface Pose {
  hip: Point; lean: number; tilt: number; tail: number;
  /** [far, near]: the far limbs are behind the body. */
  feet: [Foot, Foot]; arms: [Arm, Arm];
  face: "calm" | "happy"; blink: boolean;
  /** Whole body turned around the feet, and squashed (below 1) or stretched. */
  rot: number; squash: number; shadowX?: number; gaze?: number; spin?: number;
}
export interface Ball extends Point { turn: number; /** Under his near arm. */ held?: boolean; opacity?: number }
export const FAR = 0, NEAR = 1;
/** What one canvas shows, in units around his feet. */
export const VIEW = { side: 86, up: 150, down: 26 };

// --- the sheet: box of each part in pixels, and its joint in units from the box's top left ------------------
const PX = 4; // pixels per unit
const PARTS = {
  head: [2, 2, 192, 170, 23, 41.9], happy: [198, 2, 192, 170, 23, 41.9], blink: [394, 2, 192, 170, 23, 41.9],
  torso: [2, 176, 127, 183, 15.9, 39.9], arm: [133, 176, 62, 146, 7.7, 7.2], leg: [199, 176, 73, 172, 9.1, 8.2],
  paw: [276, 176, 78, 112, 7.9, 10], open: [358, 176, 93, 114, 9.9, 21.6], tail: [2, 363, 113, 79, 24.6, 6.4],
  boot: [119, 363, 86, 53, 4.25, 3.8], neck: [209, 363, 66, 40, 8.4, 4.7], ball: [279, 363, 50, 51, 6.3, 6.4],
} as const;
type Part = keyof typeof PARTS;
export const THIGH = 17, SHIN = 16, UPPER = 12.5, FORE = 11, ANKLE = 8.9, BALL = 6.1;
const HIPS: [Point, Point] = [{ x: 6, y: 1 }, { x: -6, y: 2 }], SHOULDERS: [Point, Point] = [{ x: 11.7, y: -31.8 }, { x: -10.9, y: -31 }];
const NECK: Point = { x: .5, y: -38 };

// Centre of a ball resting on the laces, in the boot's rotating frame.
export function instep(f: Foot): Point {
  const c = Math.cos(f.pitch), s = Math.sin(f.pitch), h = BALL + 1.65;
  return { x: f.x + 10 * c + h * s, y: f.y + 10 * s - h * c };
}

export function stand(): Pose {
  return {
    hip: { x: 0, y: -41.4 }, lean: 0, tilt: 0, tail: 0,
    feet: [{ x: 6.5, y: -ANKLE, pitch: 0 }, { x: -6.5, y: -ANKLE, pitch: 0 }],
    arms: [{ upper: .16, fore: .3, open: 0 }, { upper: -.1, fore: .12, open: 0 }],
    face: "calm", blink: false, rot: 0, squash: 1,
  };
}

// --- geometry ------------------------------------------------------------------------------------------------
const along = (from: Point, angle: number, length: number): Point => ({ x: from.x + Math.sin(angle) * length, y: from.y + Math.cos(angle) * length });
/** A point given from the hip, on the leaning trunk. */
const onTrunk = (p: Pose, q: Point): Point => {
  const c = Math.cos(p.lean), s = Math.sin(p.lean);
  return { x: p.hip.x + c * q.x - s * q.y, y: p.hip.y + s * q.x + c * q.y };
};
/** Two bones from `a` reach towards `b`; `bend` +1 or -1 picks the side the joint in between points to. */
function joint(a: Point, b: Point, one: number, two: number, bend: number): [Point, Point] {
  const far = Math.hypot(b.x - a.x, b.y - a.y) || .01;
  const d = Math.min(one + two - .05, Math.max(Math.abs(one - two) + 1, far));
  const line = Math.atan2(b.x - a.x, b.y - a.y);
  const inner = Math.acos(Math.min(1, Math.max(-1, (one * one + d * d - two * two) / (2 * one * d))));
  return [along(a, line + bend * inner, one), along(a, line, d)];
}
export const shoulder = (p: Pose, side: 0 | 1) => onTrunk(p, SHOULDERS[side]);
/** Puts a hand on a point; the elbow points down and back. */
export function reach(p: Pose, side: 0 | 1, to: Point, open = false) {
  const a = shoulder(p, side), [elbow, wrist] = joint(a, to, UPPER, FORE, -1);
  p.arms[side] = { upper: Math.atan2(elbow.x - a.x, elbow.y - a.y), fore: Math.atan2(wrist.x - elbow.x, wrist.y - elbow.y), open: Number(open) };
}

// --- drawing -------------------------------------------------------------------------------------------------
export interface Sheet { light: CanvasImageSource; dark: CanvasImageSource }
let loading: Promise<Sheet> | undefined;
/** Loads the parts once and keeps a darker copy for the limbs behind the body. */
export function loadSheet(src = MASCOT_SHEET): Promise<Sheet> {
  return loading ??= new Promise((resolve, reject) => {
    const light = new Image();
    light.onerror = () => { loading = undefined; reject(new Error("maskot")); };
    light.onload = () => {
      const dark = document.createElement("canvas");
      dark.width = light.naturalWidth; dark.height = light.naturalHeight;
      const g = dark.getContext("2d")!;
      g.drawImage(light, 0, 0);
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "rgba(24,26,52,.26)";
      g.fillRect(0, 0, dark.width, dark.height);
      resolve({ light, dark });
    };
    light.src = src;
  });
}

export function draw(g: CanvasRenderingContext2D, sheet: Sheet, p: Pose, options: { ball?: Ball; height?: number } = {}) {
  const spin = p.spin ?? 0, facing = p.gaze ?? Math.sin(spin), back = facing < -.5;
  const front = Math.sin(spin) ** 2;
  const image = (far: boolean) => far && front < .62 ? sheet.dark : sheet.light;
  /** One rigid part, its joint on a point, turned by an angle. */
  function put(part: Part, at: Point, angle = 0, far = false, mirror = false, size = 1) {
    const [x, y, w, h, jx, jy] = PARTS[part];
    g.save(); g.translate(at.x, at.y); g.rotate(angle); g.scale(mirror ? -size : size, size);
    g.drawImage(image(far), x, y, w, h, -jx, -jy, w / PX, h / PX);
    g.restore();
  }
  /** A limb is one straight picture laid in thin slices along its bones, so the elbow or the knee bends softly. */
  function limb(part: "arm" | "leg", a: Point, k: Point, b: Point, end: number, far: boolean) {
    const [x, y, w, h, jx, top] = PARTS[part], length = Math.hypot(k.x - a.x, k.y - a.y), rest = Math.hypot(b.x - k.x, b.y - k.y), all = length + rest;
    const one = Math.atan2(k.y - a.y, k.x - a.x), two = Math.atan2(b.y - k.y, b.x - k.x);
    const turn = Math.atan2(Math.sin(two - one), Math.cos(two - one)), soft = Math.min(7, length, rest);
    const radius = soft / Math.max(1e-6, Math.tan(Math.abs(turn) / 2)), side = turn < 0 ? -1 : 1;
    const start = { x: k.x - Math.cos(one) * soft, y: k.y - Math.sin(one) * soft };
    // Two straight cuts per limb. Only subdivide the bend, with overlap to hide sampling seams.
    function slice(px: number, py: number, angle: number, from: number, to: number, over: number, origin = 0) {
      const row = (s: number) => {
        const d = s + origin;
        return d < 0 ? top + d : d < all ? top + d / all * (end - top) : end + d - all;
      };
      const lo = Math.max(0, row(from) - over), hi = Math.min(h / PX, row(to) + over);
      g.save(); g.translate(px, py); g.rotate(angle - Math.PI / 2);
      g.drawImage(image(far), x, y + lo * PX, w, (hi - lo) * PX, -jx, from - (row(from) - lo), w / PX, to - from + hi - row(to) + row(from) - lo);
      g.restore();
    }
    slice(a.x, a.y, one, -top, length - soft, .7);
    const cuts = Math.max(2, Math.ceil(Math.abs(turn) * 7));
    for (let i = 0; i < cuts; i++) {
      const t = (i + .5) / cuts, angle = one + turn * t;
      const px = Math.abs(turn) < .00001 ? start.x + 2 * soft * t * Math.cos(one) : start.x + side * radius * (Math.sin(angle) - Math.sin(one));
      const py = Math.abs(turn) < .00001 ? start.y + 2 * soft * t * Math.sin(one) : start.y - side * radius * (Math.cos(angle) - Math.cos(one));
      slice(px, py, angle, -soft / cuts, soft / cuts, 1.15, length - soft + 2 * soft * t);
    }
    slice(k.x, k.y, two, soft, rest + h / PX - end, .7, length);
  }
  function leg(side: 0 | 1) {
    const far = side === FAR, foot = p.feet[side], root = onTrunk({ ...p, lean: p.lean * .4 }, HIPS[side]);
    // Counter the width change at the planted ankle.
    const ankle = { x: foot.x * p.squash, y: foot.y };
    const [knee] = joint(root, ankle, THIGH, SHIN, 1);
    // As the toes turn out the knees face the camera and project closer to the hip.
    knee.x += front * (root.x + (far ? 6 : -6) - knee.x);
    limb("leg", root, knee, ankle, 38.4, far);
    const outward = !far && front > .5;
    put("boot", ankle, outward ? -foot.pitch : foot.pitch, far, outward);
  }
  function arm(side: 0 | 1) {
    const far = side === FAR, { upper, fore, open } = p.arms[side], root = shoulder(p, side);
    const elbow = along(root, upper, UPPER), wrist = along(elbow, fore, FORE);
    limb("arm", root, elbow, wrist, 31, far);
    // The two cuts point in opposite directions. Keep the thumb and wrist registered as the fingers spread.
    if (open < 1) {
      g.globalAlpha = Math.min(1, (1 - open) * 2);
      put("paw", wrist, -fore, far, !far && fore < -.35, .86 + .1 * open);
    }
    if (open > 0) {
      g.globalAlpha = Math.min(1, open * 1.8);
      put("open", wrist, Math.PI - fore, far, far, .66 + .24 * open);
    }
    g.globalAlpha = 1;
  }
  const height = options.height ?? 0; // how high above the ground he is
  if (height > -1 && height < 90) {
    g.fillStyle = `rgba(20,24,40,${.2 - .14 * Math.min(1, height / 60)})`;
    g.beginPath(); g.ellipse(p.shadowX ?? p.hip.x * .5 + 3, height + .5, 25 - height * .12, 3.2, 0, 0, 7); g.fill();
  }
  g.save(); g.rotate(p.rot); g.scale(1 / p.squash, p.squash);
  if (Math.cos(spin) < 0) g.scale(-1, 1);
  if (!back) put("tail", onTrunk(p, { x: -9 * (1 - front), y: -4 }), -.55 - .8 * front + p.tail + p.lean * .5);
  leg(FAR); arm(FAR);
  const neck = onTrunk(p, NECK);
  put("neck", neck, p.lean * .6);
  put("torso", p.hip, p.lean);
  leg(NEAR);
  if (back) {
    const turn = Math.abs(Math.cos(spin));
    put("tail", p.hip, -Math.PI / 2 + 1.65 * turn, false, false, .55 + .52 * turn);
  }
  const tilt = p.tilt + p.lean * .5;
  if (Math.abs(facing) > .5) {
    g.save(); g.translate(neck.x, neck.y); g.rotate(tilt);
    turnedHead(g, sheet.light, facing, p.blink);
    g.restore();
  } else put(p.face === "happy" ? "happy" : p.blink ? "blink" : "head", neck, tilt);
  const ball = options.ball;
  if (ball?.held) put("ball", ball, ball.turn);
  arm(NEAR);
  g.restore();
  if (ball && !ball.held) {
    g.globalAlpha = ball.opacity ?? 1;
    put("ball", ball, ball.turn);
    g.globalAlpha = 1;
  }
}
