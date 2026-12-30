import { badgeList } from "../badges";
import { dayOf, fullDayPoints, playerStats, pointsByDay, scoreLogs, streakEnding } from "../scoring";
import type { TrainingLog } from "../types";
import type { Draft, EventRow, PlayerRow } from "./store";

/** Days in a row that the feed announces. */
const STREAKS = [3, 7, 14, 21];
export const isPlaying = (p: PlayerRow) => p.is_active && !p.is_coach;
/** The players whose rows the draft holds. */
const loaded = (draft: Draft) => draft.players.filter(p => !draft.actor || p.id === draft.actor);
const logsOf = (logs: readonly TrainingLog[], id: string) => logs.filter(log => log.player_id === id);

export const teamPoints = (draft: Draft) => {
  const playing = new Set(draft.players.filter(isPlaying).map(p => p.id));
  return Object.values(draft.other_days).reduce((a, b) => a + b, 0)
    + draft.training_logs.reduce((sum, log) => sum + (playing.has(log.player_id) ? log.awarded_points : 0), 0);
};

/** Points once given never change by themselves: only the days of a player on which this change added, corrected or
 *  removed a training are counted anew. New points, caps and drills therefore hold from the next training on. */
function rescore(draft: Draft, before: Draft) {
  const place = (log: TrainingLog) => log.player_id + log.log_date, moved = new Set<string>();
  const compare = (logs: TrainingLog[], others: TrainingLog[]) => {
    const other = new Map(others.map(log => [log.id, JSON.stringify(log)]));
    for (const log of logs) if (other.get(log.id) !== JSON.stringify(log)) moved.add(place(log));
  };
  compare(draft.training_logs, before.training_logs);
  compare(before.training_logs, draft.training_logs);
  const untouched = draft.training_logs.filter(log => !moved.has(place(log))), rest = draft.training_logs.filter(log => moved.has(place(log)));
  draft.training_logs = [...untouched, ...loaded(draft).flatMap(p => scoreLogs(logsOf(rest, p.id), draft.settings))];
}

/** Brings points, announcements and badges in line with the trainings and settings of the draft. Called last in
 *  every change that can move any of them. `now`: the time its posts get. Returns the badges each player has just won. */
export function settle(draft: Draft, before: Draft, now: Date): Record<string, string[]> {
  rescore(draft, before);
  announce(draft, before, now);

  const won: Record<string, string[]> = {}, stamp = now.toISOString();
  const others = draft.players.filter(isPlaying).length;
  for (const player of loaded(draft)) {
    const mine = draft.passes.filter(x => x.from_player === player.id || x.to_player === player.id);
    const facts = {
      stats: playerStats(logsOf(draft.training_logs, player.id), draft.settings, dayOf(now)),
      avatar: !!player.avatar, cheers: draft.cheers[player.id] ?? 0, deeds: player.deeds,
      sent: mine.filter(x => x.from_player === player.id).length,
      returned: mine.filter(x => x.to_player === player.id && x.returned).length,
    };
    const held = new Set(draft.player_badges.filter(b => b.player_id === player.id).map(b => b.code));
    const codes = badgeList(draft.settings, others - Number(isPlaying(player)))
      .filter(b => !b.retired && !held.has(b.code) && b.value(facts) >= b.target).map(b => b.code);
    if (!codes.length) continue;
    won[player.id] = codes;
    // A badge is only ever added: a corrected training or a higher target takes nothing away.
    draft.player_badges.push(...codes.map(code => ({ player_id: player.id, code, unlocked_at: stamp })));
    if (!player.is_coach) draft.feed_events.push(event(`badge-${player.id}-${codes[0]}`, "badge", player.id, now, 3, { badges: codes }));
  }
  return won;
}

// Posts of one moment keep this order in the feed: the training below, what it brought above it.
function event(id: string, kind: string, player_id: string | null, at: Date | string, order: number, data: object): EventRow {
  return { id, kind, player_id, data: { ...data }, log_id: null, created_at: new Date(new Date(at).getTime() + order).toISOString() };
}
export const trainingPost = (log: TrainingLog): EventRow => ({
  ...event("training-" + log.id, "training", log.player_id, log.created_at, 0, {}), log_id: log.id,
});

/** What is true about the trainings: a full day, a streak, the team's day, a reward reached. */
function facts(draft: Draft, logs: readonly TrainingLog[], now: Date) {
  const { settings: s } = draft, found = new Map<string, EventRow>();
  const say = (...args: Parameters<typeof event>) => found.set(args[0], event(...args));
  const full = fullDayPoints(s), team: Record<string, number> = { ...draft.other_days };
  const last = (day: string, own: readonly TrainingLog[]) =>
    own.filter(log => log.log_date === day).reduce((at, log) => log.created_at > at ? log.created_at : at, "");
  for (const player of loaded(draft)) {
    if (player.is_coach) continue;
    const own = logsOf(logs, player.id), days = pointsByDay(playerStats(own, s, dayOf(now)).days);
    for (const [day, points] of Object.entries(days)) {
      if (player.is_active) team[day] = (team[day] ?? 0) + points;
      if (points >= full) say(`full_day-${player.id}-${day}`, "full_day", player.id, last(day, own), 1, {});
      const run = streakEnding(days, day, s.streak_min_points);
      if (STREAKS.includes(run)) say(`streak-${player.id}-${day}-${run}`, "streak", player.id, last(day, own), 2, { days: run });
    }
  }
  for (const [day, points] of Object.entries(team)) {
    if (points >= s.daily_goal_points) say("team_day-" + day, "team_day", null, last(day, logs) || now, 4, { points: s.daily_goal_points });
  }
  const total = Object.values(team).reduce((a, b) => a + b, 0);
  s.milestones.forEach((m, i) => {
    if (total < m.points) return;
    const goal = i === s.milestones.length - 1;
    say(goal ? "goal" : "milestone-" + m.id, goal ? "goal" : "milestone", null, now, 5, { points: m.points, title: m.title });
  });
  return found;
}

/** Adds what this change made true and removes what it made untrue. Both sides are judged by the new settings and
 *  roster: only a corrected training takes back a post, never a new cap, a higher goal or a player who left. */
function announce(draft: Draft, before: Draft, now: Date) {
  const was = facts({ ...before, settings: draft.settings, players: draft.players }, before.training_logs, now), is = facts(draft, draft.training_logs, now);
  draft.feed_events = draft.feed_events.filter(e => !was.has(e.id) || is.has(e.id));
  const posted = new Set(draft.feed_events.map(e => e.id));
  for (const [id, post] of is) {
    // A reward can also come within reach when the coach lowers the goal.
    if (!posted.has(id) && (!was.has(id) || post.kind === "milestone" || post.kind === "goal")) draft.feed_events.push(post);
  }
}
