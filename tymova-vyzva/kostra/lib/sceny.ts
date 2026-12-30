// The places above the training form: what stands there, what moves and what is hidden there. `scene` in vyzva.config.ts
// chooses one; its pictures are the only ones the phone loads. A new place is one more entry here, its pictures in
// public/art and its name in SceneName. The movements themselves are in components/scene/moves.ts.
import type { ChallengeConfig, SceneName } from "./config-types";

export type SceneSound = "kop" | "cvak" | "piskot" | "cinkot" | "pip";
export type SceneMove = "lantern" | "cones" | "bounce" | "goal" | "robin" | "whistle" | "trill"
  | "rattle" | "whirl" | "bell" | "ringing" | "gymGoal" | "heavy" | "rope"
  | "butterfly" | "hurdle" | "flag" | "waving" | "toss" | "handover" | "bottle" | "tip";
export interface Toy {
  id: string; name: string; image: string; sound: SceneSound;
  /** Middle, bottom and width in units of the picture, which is 1536 x 1024. */
  x: number; y: number; w: number;
  /** The same in a tall window (a computer), where only the right part of the picture is seen. */
  tall?: { x: number; y: number };
  /** Stands on the ground and throws a shadow there. */
  shadow?: true;
  /** Hangs high on a wall: `y` is its top, and the box for the finger grows down. */
  high?: true;
  /** Hangs on a bracket that stays still while the rest swings; scene.css cuts the picture in two. */
  hook?: true;
  /** What it hangs on or turns around, for transform-origin. */
  pivot: string; ms: number; move: SceneMove;
  /** The tap that finds the badge. With `goal` it needs a wide window, where the goal is in sight. */
  found?: SceneMove; goal?: true;
}
/** A hidden find: tapping the toy with the same id `taps` times in a row brings the badge. The hint must not name the
 *  number. `art` is a patch from public/art/nasivky. */
export interface Secret { id: string; title: string; hint: string; taps: number; art: string }
export interface Place {
  /** A football pitch: not for a team with the motif "hvezda". */
  football?: true;
  /** Pictures in public/art/<folder>: pozadi.webp and one for every toy. */
  folder: string;
  /** The colour of a shadow on this ground. A light ground needs it full further from the middle, hence the stop. */
  ground: string;
  /** The lamp's post. */
  post?: string;
  /** The mesh of the goal in the background, inside the posts: left, top, width, height. It shakes after a goal. */
  net?: readonly [number, number, number, number];
  toys: readonly Toy[];
  /** Three in every place. One id means one find: a badge won in one place stays the player's in all of them. */
  secrets: readonly Secret[];
}

const pitch: Place = {
  football: true, folder: "scena", ground: "#041306", post: "sloupek", net: [461, 464, 155, 64],
  toys: [
    { id: "lampa", name: "Lampa", image: "lampa", sound: "cvak", x: 262, y: 566, w: 158, hook: true,
      pivot: "64% 29%", ms: 980, move: "lantern" },
    { id: "kuzele", name: "Kužely", image: "kuzele", sound: "cinkot", x: 610, y: 700, w: 104, shadow: true,
      tall: { x: 930, y: 700 }, pivot: "50% 100%", ms: 480, move: "cones" },
    { id: "mic", name: "Míč", image: "mic", sound: "kop", x: 860, y: 790, w: 138, shadow: true,
      tall: { x: 1040, y: 850 }, pivot: "50% 50%", ms: 710, move: "bounce", found: "goal", goal: true },
    { id: "ptacek", name: "Ptáček", image: "ptacek", sound: "pip", x: 1260, y: 806, w: 112,
      pivot: "33% 100%", ms: 650, move: "robin" },
    { id: "pistalka", name: "Píšťalka", image: "pistalka", sound: "piskot", x: 1477, y: 872, w: 44,
      pivot: "50% 3%", ms: 840, move: "whistle", found: "trill" },
  ],
  secrets: [
    { id: "mic", title: "Kanonýr", hint: "Míč na hřišti neleží jen pro ozdobu.", taps: 3, art: "gol" },
    { id: "lampa", title: "Kdo zhasnul?", hint: "Lampa nevydrží všechno. Zjisti, kolik toho snese.", taps: 5, art: "lucerna" },
    { id: "pistalka", title: "Žlutá karta", hint: "Kdo pořád píská, ten si o něco říká.", taps: 4, art: "karta" },
  ],
};

export const scenes: Record<SceneName, Place> = {
  hriste: pitch,
  // The same place under snow, so its things and its finds are the same too.
  zima: { ...pitch, folder: "scena-zima", ground: "#1a2f55 55%" },
  telocvicna: {
    folder: "scena-telocvicna", ground: "#2a1204", net: [377, 462, 167, 86],
    toys: [
      { id: "hodiny", name: "Hodiny", image: "hodiny", sound: "cvak", x: 108, y: 334, w: 118, high: true,
        tall: { x: 1176, y: 118 }, pivot: "50% 50%", ms: 900, move: "rattle", found: "whirl" },
      { id: "zvonek", name: "Zvonek", image: "zvonek", sound: "cinkot", x: 322, y: 330, w: 92, high: true, hook: true,
        tall: { x: 1176, y: 300 }, pivot: "67% 17%", ms: 980, move: "bell", found: "ringing" },
      { id: "micek", name: "Míček", image: "micek", sound: "kop", x: 790, y: 800, w: 122, shadow: true,
        tall: { x: 960, y: 850 }, pivot: "50% 50%", ms: 710, move: "bounce", found: "gymGoal", goal: true },
      { id: "medicinbal", name: "Medicinbal", image: "medicinbal", sound: "kop", x: 1130, y: 742, w: 142, shadow: true,
        tall: { x: 1240, y: 760 }, pivot: "50% 100%", ms: 620, move: "heavy" },
      { id: "svihadlo", name: "Švihadlo", image: "svihadlo", sound: "cvak", x: 1418, y: 540, w: 96,
        pivot: "50% 3%", ms: 1000, move: "rope" },
    ],
    secrets: [
      { id: "micek", title: "Přesná muška", hint: "Míček na parketách čeká na pořádnou ránu.", taps: 3, art: "micek" },
      { id: "hodiny", title: "Konec hodiny", hint: "Hodiny v tělocvičně jdou pomalu. Popožeň je.", taps: 5, art: "rychle-hodiny" },
      { id: "zvonek", title: "Už zvoní!", hint: "Kdo zazvoní jen jednou, toho nikdo neslyší.", taps: 4, art: "zvonek" },
    ],
  },
  draha: {
    folder: "scena-draha", ground: "#1d0a06",
    toys: [
      { id: "motyl", name: "Motýl", image: "motyl", sound: "pip", x: 210, y: 520, w: 104,
        tall: { x: 800, y: 330 }, pivot: "50% 50%", ms: 1300, move: "butterfly" },
      { id: "prekazka", name: "Překážka", image: "prekazka", sound: "cvak", x: 470, y: 690, w: 176, shadow: true,
        tall: { x: 800, y: 660 }, pivot: "50% 100%", ms: 700, move: "hurdle" },
      { id: "praporek", name: "Praporek", image: "praporek", sound: "piskot", x: 740, y: 640, w: 112,
        tall: { x: 1050, y: 620 }, pivot: "13% 100%", ms: 900, move: "flag", found: "waving" },
      { id: "kolik", name: "Štafetový kolík", image: "kolik", sound: "cinkot", x: 960, y: 800, w: 138, shadow: true,
        tall: { x: 980, y: 840 }, pivot: "50% 50%", ms: 860, move: "toss", found: "handover" },
      { id: "lahev", name: "Láhev s vodou", image: "lahev", sound: "cvak", x: 1270, y: 872, w: 56, shadow: true,
        tall: { x: 1290, y: 900 }, pivot: "50% 100%", ms: 860, move: "bottle", found: "tip" },
    ],
    secrets: [
      { id: "kolik", title: "Předávka", hint: "Kolík na dráze čeká, až ho někdo zvedne.", taps: 3, art: "kolik" },
      { id: "praporek", title: "Startér", hint: "Jedno mávnutí na start nestačí.", taps: 5, art: "praporek" },
      { id: "lahev", title: "Pitný režim", hint: "Kdo běhá, musí pít. A nejen jeden lok.", taps: 4, art: "lahev" },
    ],
  },
};

/** The place the settings ask for; left out, it follows the motif, so a team without football gets no pitch. */
export const sceneName = (c: Pick<ChallengeConfig, "scene" | "motif">): SceneName => c.scene ?? (c.motif === "hvezda" ? "telocvicna" : "hriste");
