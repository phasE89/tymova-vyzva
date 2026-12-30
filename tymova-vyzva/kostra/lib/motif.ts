// `motif` in vyzva.config.ts: what the fixed part of the game is drawn and told with. "fotbal" has a ball there,
// "hvezda" a star, for any other sport or a school class. Every such picture and word is chosen in this file or by
// byMotif(); what belongs to a drill (its figure, its badge) comes with the drill.
import config from "../vyzva.config.ts";
import { sceneName, scenes } from "./sceny.ts";

const star = config.motif === "hvezda";
export const byMotif = <T>(football: T, other: T): T => star ? other : football;

/** Patches with a ball that have a twin without it in public/art/nasivky/hvezda. */
export const TWINS = ["prvni-den", "posledni-den", "vikend", "spoluhraci", "prihravky", "souhra", "tajny-nalez", "koruna"];
/** Patches that are football through and through. */
export const FOOTBALL = ["gol", "hattrick", "lob", "mic", "ohen", "rukavice", "nozicky", "nozicky-divka", "prihravky-zed"];
export const patch = (art: string) => star && TWINS.includes(art) ? "hvezda/" + art : art;

/** What flies between teammates, and the words for it. `counts`: one, two to four, five and more. */
interface PassWords { counts: [string, string, string]; name: string; send: string; sent: string; got: string; back: string; may: string }
export const PASS = byMotif<PassWords>({ counts: ["přihrávku", "přihrávky", "přihrávek"], name: "přihrávka", send: "Přihrát", sent: "Přihráno, další zítra", got: "Přihráli ti", back: "Vrátit", may: "a může ti ji vrátit" },
  { counts: ["hvězdu", "hvězdy", "hvězd"], name: "hvězda", send: "Poslat hvězdu", sent: "Posláno, další zítra", got: "Poslali ti hvězdu", back: "Poslat taky", may: "a může ti taky poslat" });
/** The page with what the others did. A gym club or a class has no dressing room. */
export const FEED = byMotif({ name: "Kabina", on: "v Kabině" }, { name: "Nástěnka", on: "na Nástěnce" });
/** The number on the shirt: a gymnast has one only in the game. */
export const SHIRT = byMotif({ choose: "Vyber si dres", back: "Zpět na dresy", number: "Číslo dresu", inside: "Čtyři číslice a jsi v kabině.", said: "dres číslo", column: "Dres" },
  { choose: "Najdi svoje jméno", back: "Zpět na jména", number: "Číslo", inside: "Čtyři číslice a jsi ve hře.", said: "číslo", column: "Číslo" });
export const PASS_PICTURE = byMotif("/art/mic.webp", "/art/hvezda.webp");
export const MASCOT_SHEET = byMotif("/art/maskot.webp", "/art/maskot-hvezda.webp");
export const scene = scenes[sceneName(config)];
