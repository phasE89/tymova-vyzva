import config from "../vyzva.config";
import { everyDrill, noAmounts, unknownDrills } from "./drills";
import { bestDay, startBest } from "./goal";
import type { Amounts, DayStats, PlayerStats, Settings, TrainingLog } from "./types";

// ---- Days. A day is a civil date of the team's time zone, written YYYY-MM-DD. ----
const civil = new Intl.DateTimeFormat("sv-SE", { timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit" });
export const dayOf = (at: Date | string) => civil.format(new Date(at));
const wall = new Intl.DateTimeFormat("sv-SE", { timeZone: config.timezone, dateStyle: "short", timeStyle: "medium" });
/** The moment when the team's clock shows this day and time ("17:30"). */
export function momentOf(day: string, time: string) {
  // What the clock shows at the same time of UTC tells how far the zone is from it.
  const utc = Date.parse(`${day}T${time}:00Z`), shown = Date.parse(wall.format(utc).replace(" ", "T") + "Z");
  return new Date(utc - (shown - utc));
}

// Arithmetic on the label in UTC: a local day of 23 or 25 hours still moves by one.
export function shiftDay(day: string, count: number) {
  const utc = new Date(day + "T12:00:00Z");
  utc.setUTCDate(utc.getUTCDate() + count);
  return utc.toISOString().slice(0, 10);
}
export function challengeDates({ start_date, end_date }: Pick<Settings, "start_date" | "end_date">) {
  const days: string[] = [];
  for (let day = start_date; day <= end_date; day = shiftDay(day, 1)) days.push(day);
  return days;
}
export const loggingAllowed = (s: Settings, day: string) =>
  s.allow_logging_outside_window || (day >= s.start_date && day <= s.end_date);

// ---- Points ----
/** Every drill gives its points for each whole block of `per` repetitions. */
export const rawPoints = (amounts: Amounts) =>
  everyDrill.reduce((sum, d) => sum + d.points * Math.floor((amounts[d.key] ?? 0) / d.per), 0);
export const drillCap = (s: Settings, key: string) => s.drill_caps[key] ?? everyDrill.find(d => d.key === key)?.dailyCap ?? 0;
/** The most a day can give now: the day's cap, or less when the drills' caps cannot add up to it. */
export const mostPoints = (s: Settings) => bestDay(everyDrill, s.drill_caps, s.daily_point_cap);
/** Points that make a full day, in the calendar and for the badges: as many as a day gave at the start. A cap the coach
 *  raises during the challenge so takes nobody the full days he has; a lowered one counts. */
export const fullDayPoints = (s: Settings) => Math.min(startBest(config), mostPoints(s));

/** Points one training adds to its day. Repetitions over a drill's daily cap are kept but earn nothing. */
export function previewPoints(today: DayStats, amounts: Amounts, s: Settings) {
  const counted = Object.fromEntries(everyDrill.map(d =>
    [d.key, Math.max(0, Math.min(amounts[d.key] ?? 0, drillCap(s, d.key) - (today.amounts[d.key] ?? 0)))]));
  return Math.max(0, Math.min(rawPoints(counted), s.daily_point_cap - today.points));
}

const inOrder = (a: TrainingLog, b: TrainingLog) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id.localeCompare(b.id);
export const emptyDay = (): DayStats => ({ points: 0, amounts: noAmounts() });

/** One player's trainings with their points counted anew in the order they were saved. The server asks for it only for
 *  a day on which a training was added, changed or removed (lib/server/settle.ts), so points once given stay. */
export function scoreLogs(logs: readonly TrainingLog[], s: Settings): TrainingLog[] {
  const days: Record<string, DayStats> = {};
  return [...logs].sort(inOrder).map(log => {
    const day = days[log.log_date] ??= emptyDay();
    // A drill deleted from vyzva.config.ts has no value to count with, so its training keeps what it got.
    const points = unknownDrills(log.amounts).length ? {} : { raw_points: rawPoints(log.amounts), awarded_points: previewPoints(day, log.amounts, s) };
    const scored = { ...log, ...points };
    add(day, scored);
    return scored;
  });
}
function add(to: DayStats, log: TrainingLog) {
  to.points += log.awarded_points;
  for (const d of everyDrill) to.amounts[d.key] += log.amounts[d.key] ?? 0;
}

// ---- Statistics of one player ----
type DayPoints = Record<string, number>;
/** Days in a row, ending with `end`, that reached the streak's minimum. */
export function streakEnding(days: DayPoints, end: string, minimum: number) {
  let count = 0;
  for (let day = end; (days[day] ?? -1) >= minimum; day = shiftDay(day, -1)) count++;
  return count;
}
function daysStats(days: DayPoints, s: Settings, today: string) {
  const all = Object.keys(days), full = fullDayPoints(s);
  return {
    // Yesterday's streak stands all day long, also while today has only a small training.
    streak: streakEnding(days, (days[today] ?? 0) >= s.streak_min_points ? today : shiftDay(today, -1), s.streak_min_points),
    longest_streak: Math.max(0, ...all.map(day => streakEnding(days, day, s.streak_min_points))),
    active_days: all.length, full_days: all.filter(day => days[day] >= full).length,
  };
}
export const pointsByDay = (days: Record<string, DayStats>): DayPoints => Object.fromEntries(Object.entries(days).map(([day, { points }]) => [day, points]));
export function playerStats(logs: readonly TrainingLog[], s: Settings, today: string): PlayerStats {
  const total = emptyDay(), days: Record<string, DayStats> = {};
  for (const log of logs) {
    add(total, log);
    add(days[log.log_date] ??= emptyDay(), log);
  }
  return { ...total, days, today: days[today] ?? emptyDay(), ...daysStats(pointsByDay(days), s, today) };
}
/** What the database adds up about a player whose trainings are not loaded (challenge_sums in supabase/schema.sql). */
export interface PlayerSums { days: DayPoints; reached: string | null; amounts: Amounts; today: Amounts; badges: string[] }
export const sumsStats = (sums: PlayerSums, s: Settings, today: string): Omit<PlayerStats, "days"> => ({
  points: Object.values(sums.days).reduce((a, b) => a + b, 0), amounts: { ...noAmounts(), ...sums.amounts },
  today: { points: sums.days[today] ?? 0, amounts: { ...noAmounts(), ...sums.today } }, ...daysStats(sums.days, s, today),
});

/** Ranking order: more points first; with equal points the one who had them first; then the alphabet. `reached`: when
 *  the player's total last grew, Infinity without points. */
export function byRank<T extends { name: string; stats: DayStats; reached: number }>(a: T, b: T) {
  return b.stats.points - a.stats.points || a.reached - b.reached || a.name.localeCompare(b.name, "cs");
}
