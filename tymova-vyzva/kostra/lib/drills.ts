import config from "../vyzva.config";
import { countedForms, fmt } from "./czech";
import type { DrillConfig } from "./config-types";
import type { Amounts } from "./types";

/** Also the retired ones: they stay in the history, the points and the badges. */
export const everyDrill: readonly DrillConfig[] = config.drills;
/** The drills players log now. */
export const drills = everyDrill.filter(d => !d.retired);

export const noAmounts = (): Amounts => Object.fromEntries(everyDrill.map(d => [d.key, 0]));
export const hasReps = (amounts: Amounts) => everyDrill.some(d => (amounts[d.key] ?? 0) > 0);
/** Keys of drills that somebody has logged and vyzva.config.ts no longer has: what they were worth is not known. */
export const unknownDrills = (amounts: Amounts) => Object.keys(amounts).filter(key => amounts[key] > 0 && !everyDrill.some(d => d.key === key));

/** Three times what still earns points, in one entry: a slip of the finger, or a story. Only the coach sees it. */
export const unusual = (amounts: Amounts, caps: Amounts) => everyDrill.some(d => amounts[d.key] > 3 * (caps[d.key] ?? d.dailyCap));

/** 90 → "1:30" */
export const clock = (seconds: number) => Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
/** The bare amount: "1 250", or "12:30" for a drill counted in seconds. */
export const tally = (drill: DrillConfig, n: number) => drill.unit === "seconds" ? clock(n) : fmt(n);
/** The amount with the drill's word: "45 dřepů", "plank 1:30". */
export const listed = (drill: DrillConfig, n: number) =>
  drill.unit === "seconds" ? `${drill.forms[0]}\u00a0${clock(n)}` : countedForms(n, drill.forms);
/** The same after "udělej": "1 nožičku", "plank 1:30". */
export const asked = (drill: DrillConfig, n: number) =>
  drill.unit === "seconds" ? `${drill.accusative[0]}\u00a0${clock(n)}` : countedForms(n, drill.accusative);
/** "45 dřepů · 12 kliků" */
export const workoutText = (amounts: Amounts) =>
  everyDrill.filter(d => amounts[d.key] > 0).map(d => listed(d, amounts[d.key])).join("\u00a0· ");
