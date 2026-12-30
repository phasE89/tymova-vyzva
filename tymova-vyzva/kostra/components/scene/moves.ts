// Each key carries the easing *out* of that point. A rising ball slows, a falling one accelerates.
const key = (offset: number, transform: string, easing = "ease-in-out"): Keyframe => ({ offset, transform, easing });
const home = key(1, "none");
const swing = (degrees: number[]) => degrees.map((d, i) =>
  key(i ? (i - .5) / (degrees.length - 1.5) : 0, `rotate(${d}deg)`, i ? "ease-in-out" : "ease-out"));

export const lantern = swing([0, 15, -10, 5, -2, 0]);
export const whistle = swing([0, 29, -19, 15, -9, 5, -2, 0]);
export const trill = swing([0, 49, -22, 32, -19, 16, -10, 5, -2, 0]);

export const cones = [
  key(0, "none"), key(.14, "scale(1.16,.862)", "ease-out"),
  key(.38, "translateY(-28%) rotate(-9deg) scale(.93,1.075)", "ease-in"),
  key(.61, "scale(1.1,.91)", "ease-out"),
  key(.78, "translateY(-6%) rotate(-3deg)", "ease-in"), home,
];
export const robin = [
  key(0, "none"), key(.11, "scale(1.11,.9)", "ease-out"),
  key(.31, "translate(-9%,-58%) rotate(9deg)", "ease-in"),
  key(.49, "scale(1.08,.926)", "ease-out"),
  key(.61, "translateY(-19%) rotate(-4deg)", "ease-in"),
  key(.73, "none"), key(.83, "rotate(-16deg)"), home,
];
export const bounce = [
  key(0, "none", "ease-out"), key(.06, "translateY(6%) scale(1.14,.877)", "ease-out"),
  key(.35, "translateY(-116%) rotate(144deg)", "ease-in"),
  key(.63, "translateY(4%) scale(1.09,.917) rotate(270deg)", "ease-out"),
  key(.77, "translateY(-24%) rotate(314deg)", "ease-in"),
  key(.91, "rotate(352deg)", "ease-out"), key(1, "rotate(360deg)"),
];

// The ball and the mesh share a clock. Wait for the mesh to settle before revealing the badge.
export const GOAL_MS = 1280, IMPACT = 380, REVEAL = IMPACT + 355;
const at = (ms: number, transform: string, easing?: string) => key(ms / GOAL_MS, transform, easing);
export const goal = [
  key(0, "none", "ease-out"), at(225, "translate(-125%,-196%) scale(.66) rotate(-195deg)", "ease-in"),
  at(IMPACT, "translate(-233%,-156%) scale(.29) rotate(-340deg)", "ease-out"),
  at(460, "translate(-236%,-164%) scale(.27) rotate(-354deg)"),
  at(580, "translate(-229%,-146%) scale(.31) rotate(-361deg)"),
  at(820, "translate(-229%,-146%) scale(.31) rotate(-368deg)", "ease-out"),
  at(1040, "translate(-95%,-159%) scale(.63) rotate(-175deg)", "ease-in"),
  at(1210, "translateY(4%) scale(1.09,.917) rotate(-5deg)"), home,
];
export const net = [
  key(0, "none"), at(IMPACT, "none", "ease-out"),
  at(460, "translate(-4%,-13%) scale(1.18,1.42) skewX(-5deg)"),
  at(550, "translate(2%,4%) scale(1.1,1.16)"),
  at(630, "translate(-1%,-5%) scale(1.04,1.13)"), at(REVEAL, "none"), home,
];

export function play(node: Element, frames: Keyframe[], duration: number) {
  // A second kick starts at the ball's current height.
  const playing = node.getAnimations();
  const from = playing.length ? { ...frames[0], transform: getComputedStyle(node).transform } : frames[0];
  playing.forEach(a => a.cancel());
  node.animate([from, ...frames.slice(1)], duration);
}

// --- the gym ---
export const rattle = swing([0, 13, -10, 6, -3, 0]);
export const whirl = [key(0, "none", "ease-in"), key(.7, "rotate(742deg)"), key(.86, "rotate(711deg)"), key(1, "rotate(720deg)")];
export const bell = swing([0, 17, -14, 9, -5, 2, 0]);
export const ringing = swing([0, 35, -33, 30, -25, 18, -11, 5, -2, 0]);
export const rope = swing([0, 17, -13, 8, -4, 2, 0]);
export const heavy = [
  key(0, "none"), key(.17, "scale(1.1,.88)", "ease-out"), key(.4, "translateY(-13%) scale(.97,1.04)", "ease-in"),
  key(.62, "scale(1.08,.91)", "ease-out"), key(.8, "translateY(-2%)", "ease-in"), home,
];
// Goal centre is (460, 512) on the wide floor, the ball starts from (790, 737).
export const gymGoal = [
  key(0, "none", "ease-out"), at(225, "translate(-146%,-214%) scale(.66) rotate(-195deg)", "ease-in"),
  at(IMPACT, "translate(-274%,-172%) scale(.27) rotate(-340deg)", "ease-out"),
  at(460, "translate(-277%,-178%) scale(.25) rotate(-354deg)"),
  at(580, "translate(-270%,-158%) scale(.29) rotate(-361deg)"),
  at(820, "translate(-270%,-158%) scale(.29) rotate(-368deg)", "ease-out"),
  at(1040, "translate(-112%,-174%) scale(.63) rotate(-175deg)", "ease-in"),
  at(1210, "translateY(4%) scale(1.09,.917) rotate(-5deg)"), home,
];

// --- the track ---
// Every other key closes the wings.
export const butterfly = [
  key(0, "none"), key(.1, "translate(6%,-16%) scaleX(.45) rotate(4deg)"), key(.22, "translate(20%,-36%) scaleX(1) rotate(12deg)"),
  key(.34, "translate(36%,-52%) scaleX(.45) rotate(14deg)"), key(.47, "translate(46%,-66%) scaleX(1) rotate(6deg)"),
  key(.6, "translate(32%,-70%) scaleX(.45) rotate(-8deg)"), key(.73, "translate(10%,-50%) scaleX(1) rotate(-14deg)"),
  key(.87, "translate(-3%,-18%) scaleX(.45) rotate(-7deg)"), home,
];
export const hurdle = swing([0, -9, 7, -4, 2, 0]);
export const flag = swing([0, -15, 12, -8, 5, -2, 0]);
export const waving = swing([0, -34, 27, -31, 23, -17, 9, -4, 0]);
export const toss = [
  key(0, "none", "ease-out"), key(.44, "translateY(-132%) rotate(190deg)", "ease-in"),
  key(.8, "translateY(3%) rotate(352deg)", "ease-out"), key(.91, "translateY(-13%) rotate(362deg)", "ease-in"), key(1, "translateY(0%) rotate(360deg)"),
];
export const handover = [
  key(0, "none", "ease-out"), key(.45, "translateY(-226%) rotate(560deg)", "ease-in"),
  key(.84, "translateY(4%) rotate(1072deg)", "ease-out"), key(.93, "translateY(-22%) rotate(1086deg)", "ease-in"), key(1, "translateY(0%) rotate(1080deg)"),
];
export const bottle = swing([0, 13, -10, 6, -3, 0]);
export const tip = [
  key(0, "none", "ease-in"), key(.3, "rotate(86deg)", "ease-out"), key(.4, "rotate(77deg)", "ease-in"), key(.48, "rotate(86deg)"),
  key(.64, "rotate(86deg)"), key(.86, "rotate(-8deg)"), home,
];
