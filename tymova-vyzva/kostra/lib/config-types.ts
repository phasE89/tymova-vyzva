// The shape of vyzva.config.ts, the one file a new team edits first.

/** What the pictures and words outside the drills are about: football, or a star for any other sport and for a class. */
export type Motif = "fotbal" | "hvezda";
/** The places above the training form; see lib/sceny.ts. */
export type SceneName = "hriste" | "zima" | "telocvicna" | "draha";

/** Czech plural forms: 1 klik, 2 kliky, 5 kliků. */
export type Forms = readonly [one: string, few: string, many: string];

export interface DrillConfig {
  /** Stored in the database with every training: lower-case letters only. Never rename it once players have logged. */
  key: string;
  /** No longer played. A drill somebody has logged is never deleted from the file: with `retired: true` nobody can add
   *  it any more, and it stays in the history, the points and the badges. */
  retired?: true;
  /** Heading: "Kliky". */
  name: string;
  forms: Forms;
  /** The same after "udělej": "1 nožičku, 2 nožičky, 5 nožiček". */
  accusative: Forms;
  /** Plain repetitions, or seconds shown as 1:30. */
  unit: "reps" | "seconds";
  /** Points for one block of `per` repetitions (or seconds); whole blocks only. `per` is also the step of + and −. */
  points: number;
  per: number;
  /** Most that one saved training may hold, and most a player may save in a day. */
  maxPerLog: number;
  maxPerDay: number;
  /** Repetitions a day that still earn points (the coach can change it in /admin). */
  dailyCap: number;
  /** Name of the figure's files in public/art/cviky (see references/animace.md of the skill). */
  art: string;
  /** Lifetime repetitions for the drill's three badges and the badges' names. */
  ladder: readonly [number, number, number];
  ladderTitles: readonly [string, string, string];
}

export interface MilestoneConfig { points: number; title: string; description: string }

/** A badge for training on a given day of the year, "MM-DD". */
export interface DayBadgeConfig { code: string; title: string; description: string; day: string; art?: string }

export interface ChallengeConfig {
  /** "Zimní výzva" */
  name: string;
  /** "SK Kaštanov U11" */
  team: string;
  /** Two or three letters for the drawn crest: "SKK". */
  initials: string;
  /** One sentence for the link preview and the sign-in page. */
  about: string;
  timezone: string;
  /** "fotbal": a ball in the crest, on the badges and by the passes, and football titles. "hvezda": a star and titles
   *  that suit florbal, athletics or a school class. The badges' codes are the same, so it can be changed any time. */
  motif: Motif;
  /** The picture above the training form with its toys and three hidden badges: "hriste" (a football pitch),
   *  "zima" (the same pitch under snow, for a winter challenge),
   *  "telocvicna" (a gym) or "draha" (a running track). Left out: hriste for "fotbal", telocvicna for "hvezda".
   *  It can be changed during the game: a hidden badge somebody has found stays his. */
  scene?: SceneName;
  /** How many children the team has: `--kontrola` counts the goal for them and the sample game invents as many (8 to 24).
   *  The real game counts the roster in /admin. */
  players?: number;
  /** First and last day, YYYY-MM-DD. Only the starting values: the coach changes them in /admin. */
  start: string;
  end: string;
  colors: { club: string; clubDark: string; paper: string; accent: string };
  /** Who leads the team: `role` "trener" (also without it), "vedouci" of a club or "ucitel"; `woman: true` makes it
   *  trenérka or učitelka in every text. `sign` stands under the messages, in any words. */
  coach: { sign: string; hello: string; role?: "trener" | "vedouci" | "ucitel"; woman?: boolean };
  /** true for a team of girls only: "hráčka", "spoluhráčka". Without it "hráč", as Czech says it of a mixed team. */
  girls?: boolean;
  /** Two to five drills, not counting the retired ones. Points once given never change: new points, caps and drills
   *  count from the next training on. */
  drills: readonly DrillConfig[];
  /** The most points a day, and what a full day is. Only the starting value, like the dates: in a running game the coach
   *  changes it in /admin and this stays, so that nobody loses the full days he has. */
  dailyPointCap: number;
  /** Points a day that keep the streak alive. */
  streakMin: number;
  /** Goal per player and day; the team's goal follows the number of players until the coach types his own. */
  goalPerPlayerDay: number;
  /** Shares of the goal (0–1) are written as points of the starting goal; the last one is the goal itself. */
  milestones: readonly MilestoneConfig[];
  /** The popup at the trophy after the goal is reached. */
  party: { headline: string; message: readonly string[]; prize?: { title: string; text: string } };
  reactions: readonly (readonly [emoji: string, name: string])[];
  dayBadges: readonly DayBadgeConfig[];
  /** `passes`: players send each other a pass ("Přihrát", with the star "Poslat hvězdu"); without it the button and its badges are gone. */
  features: { passes: boolean; guests: boolean; mascot: boolean; scene: boolean; sounds: boolean };
}
