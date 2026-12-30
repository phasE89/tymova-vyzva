// The team's goal. Until the coach types his own, it follows the roster: players × points a day × days.
// The .ts endings let Node read this file directly in scripts/.
import config from "../vyzva.config.ts";
import type { ChallengeConfig, DrillConfig } from "./config-types";
import { SAVES_PER_DAY } from "./limits.ts";
import type { Amounts, Milestone, Settings } from "./types";

/** Days of the challenge, both ends included; 0 when the dates make no challenge. */
export function challengeLength(start: string, end: string) {
  const days = Math.round((Date.parse(end + "T12:00:00Z") - Date.parse(start + "T12:00:00Z")) / 86400000) + 1;
  return days >= 1 ? days : 0;
}

/** How much of a drill counts in a day: up to its cap and as far as the limits of one saved training and of one day let. */
export const mostADay = (d: DrillConfig, cap = d.dailyCap) => Math.min(cap, d.maxPerDay, Math.floor(d.maxPerLog / d.per) * d.per * SAVES_PER_DAY);
/** Points one player can get in a day from the drills alone. */
export const drillsBest = (drills: readonly DrillConfig[], caps: Amounts) =>
  drills.filter(d => !d.retired).reduce((sum, d) => sum + d.points * Math.floor(mostADay(d, caps[d.key]) / d.per), 0);
export const bestDay = (drills: readonly DrillConfig[], caps: Amounts, dayCap: number) => Math.min(dayCap, drillsBest(drills, caps));

/** To a number that is easy to say: 4 032 → 4 000, 5 880 → 6 000, 11 760 → 12 000. */
function round(points: number) {
  const power = 10 ** Math.floor(Math.log10(Math.max(1, points)));
  const step = Math.max(1, points < 2 * power ? power / 10 : power / 2);
  return Math.max(1, Math.round(points / step) * step);
}

/** The same by vyzva.config.ts alone: what the challenge started with. */
export const startBest = (from: ChallengeConfig) => bestDay(from.drills, {}, from.dailyPointCap);

export interface Goal { daily_goal_points: number; goal_points: number; thresholds: number[] }
/** The goal for this many players. `best`: most points a player can get in a day now; when the coach lowers the caps, the
 *  goal goes down with them. `count`: how many rewards there are; their shares come from the config. */
export function goalFor(players: number, start: string, end: string, best = startBest(config), count = config.milestones.length, from: ChallengeConfig = config): Goal {
  const share = players * Math.min(1, best / startBest(from)) * from.goalPerPlayerDay, rounded = Math.round(share / 10) * 10;
  const daily = rounded > 0 && rounded <= players * best ? rounded : Math.max(1, Math.round(share));
  const total = Math.max(count, daily * Math.max(1, challengeLength(start, end)));
  const top = from.milestones.at(-1)!.points;
  const thresholds: number[] = [];
  for (let i = 0; i < count; i++) {
    const part = from.milestones.length === count ? from.milestones[i].points / top : (i + 1) / count;
    // Rewards must grow and end at the goal itself, also where rounding would join two of them.
    thresholds.push(i === count - 1 ? total : Math.min(total - (count - 1 - i), Math.max((thresholds[i - 1] ?? 0) + 1, round(total * part))));
  }
  return { daily_goal_points: daily, goal_points: total, thresholds };
}
export const withThresholds = (milestones: readonly Milestone[], points: readonly number[]) =>
  milestones.map((m, i) => ({ ...m, points: points[i] }));

/** A reward the team has already won stays won: a goal that grows with the roster or the dates must not take it back.
 *  `stored`: the rewards as they stood, found by their id; `total`: the team's points. */
export function keepWon(milestones: readonly Milestone[], thresholds: readonly number[], stored: readonly Milestone[], total: number) {
  const old = new Map(stored.map(m => [m.id, m.points]));
  const kept = thresholds.map((n, i) => {
    const was = old.get(milestones[i].id);
    return was !== undefined && was <= total ? Math.min(n, was) : n;
  });
  // Rewards must still grow, also with a new one put between two that are won.
  for (let i = kept.length - 2; i >= 0; i--) kept[i] = Math.min(kept[i], kept[i + 1] - 1);
  return kept;
}

/** The fields the coach changed on his page; the server keeps the others, whoever set them meanwhile. */
export function settingsChange(mine: Settings, stored: Settings) {
  const change = Object.fromEntries(Object.entries(mine)
    .filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(stored[key as keyof Settings]))) as Partial<Settings>;
  if (change.drill_caps) change.drill_caps = Object.fromEntries(Object.entries(change.drill_caps).filter(([key, cap]) => cap !== stored.drill_caps[key]));
  return change;
}

/** The settings row a new database starts with. */
export function startSettings(from: ChallengeConfig = config): Settings {
  const goal = from.milestones.at(-1)!.points;
  return {
    team_name: from.team, start_date: from.start, end_date: from.end,
    goal_points: goal, goal_auto: true,
    daily_goal_points: Math.max(1, Math.round(goal / Math.max(1, challengeLength(from.start, from.end)))),
    daily_point_cap: from.dailyPointCap, streak_min_points: from.streakMin,
    drill_caps: Object.fromEntries(from.drills.map(d => [d.key, d.dailyCap])),
    milestones: from.milestones.map((m, i) => ({ id: "m" + (i + 1), ...m })),
    allow_logging_outside_window: false,
  };
}
