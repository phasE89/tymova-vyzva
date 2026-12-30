import config from "../../vyzva.config";
import { everyDrill, unknownDrills } from "../drills";
import { byRank, dayOf, drillCap, sumsStats } from "../scoring";
import type { AdminState, FeedEvent, FeedPage, LogsPage, PassView, PlayerState, PublicPlayer, RankedPlayer, Roster, SameState, Settings } from "../types";
import type { sharedKeys } from "./auth";
import { now } from "./clock";
import { check } from "./http";
import { waitsFor } from "./player";
import { isPlaying } from "./settle";
import type { BadgeRow, Overview, Page, PlayerRow, Screen, Team } from "./store";
import { SHIRT } from "@/lib/motif";
import { byTeam } from "@/lib/words";

// What leaves the server. PIN hashes never do.
const publicPlayer = (p: PlayerRow): PublicPlayer => ({
  id: p.id, name: p.name, jersey_number: p.jersey_number, avatar: p.avatar, has_pin: p.pin_hash !== null, is_active: p.is_active,
});
export const rosterView = ({ settings: s, players }: Team): Roster => ({
  today: dayOf(now()), settings: { team_name: s.team_name, start_date: s.start_date, end_date: s.end_date },
  players: players.filter(isPlaying).map(publicPlayer).sort((a, b) => a.name.localeCompare(b.name, "cs")),
});

/** A drill added to vyzva.config.ts later has no cap in the database yet: the one from the config holds. */
const withCaps = (s: Settings): Settings => ({ ...s, drill_caps: Object.fromEntries(everyDrill.map(d => [d.key, drillCap(s, d.key)])) });
export function ranking({ settings, sums }: Pick<Overview, "settings" | "sums">, players: PlayerRow[], today: string) {
  return players.map(p => {
    const mine = sums[p.id];
    return {
      ...publicPlayer(p), badges: mine.badges, worn: worn(p, mine.badges), stats: sumsStats(mine, settings, today),
      reached: mine.reached ? Date.parse(mine.reached) : Infinity,
    };
  }).sort(byRank);
}
const newestBadge = (a: BadgeRow, b: BadgeRow) => Date.parse(b.unlocked_at) - Date.parse(a.unlocked_at) || a.code.localeCompare(b.code);
const worn = (p: PlayerRow, held: string[]) => p.worn_badge && held.includes(p.worn_badge) ? p.worn_badge : null;

// ---- Feed ----
const PAGE = 30;
export function readCursor(cursor: string | null) {
  if (!cursor) return { cursor_time: null, cursor_id: null };
  const [time, id] = Buffer.from(cursor, "base64url").toString().split(" ");
  check(Number.isFinite(Date.parse(time)) && /^[a-z0-9_-]{1,120}$/.test(id ?? ""), "Tahle stránka příspěvků neexistuje.");
  return { cursor_time: time, cursor_id: id };
}
export function feedView(page: Page): FeedPage {
  // The coach's reactions count too: children see that he is watching.
  const names = new Map(page.players.filter(p => p.is_active).map(p => [p.id, p.name]));
  const events = page.feed_events.slice(0, PAGE).map(({ id, player_id, kind, created_at, data }) => ({
    id, player_id, kind: kind as FeedEvent["kind"], created_at, data,
    reactions: config.reactions.map(([emoji]) => ({
      emoji, players: page.reactions.filter(r => r.event_id === id && r.emoji === emoji && names.has(r.player_id))
        .map(r => ({ id: r.player_id, name: names.get(r.player_id)! })),
    })).filter(r => r.players.length),
  }));
  const last = events.at(-1);
  const more = last && page.feed_events.length > PAGE;
  return { events, next_cursor: more ? Buffer.from(last.created_at + " " + last.id).toString("base64url") : null };
}

// ---- The player's screens ----
/** Everything an answer depends on: what is stored, the day and whose it is. */
type Numbers = Pick<Screen, "revision" | "reactions_revision">;
const revOf = ({ revision, reactions_revision }: Numbers, today: string, id: string) => [revision, reactions_revision, today, id.slice(0, 8)].join(".");
const version = () => process.env.GAME_VERSION ?? "";
/** Could the page's `rev` still hold, before the database is asked? */
export const isToday = (rev: string | null, id: string) => !!rev?.endsWith(`.${dayOf(now())}.${id.slice(0, 8)}`);
export const sameView = (rev: string | null, numbers: Numbers, id: string): SameState | null =>
  rev === revOf(numbers, dayOf(now()), id) ? { same: true, version: version() } : null;
function passesView(page: Screen, me: PlayerRow, today: string): PassView | null {
  if (!config.features.passes || me.is_coach) return null;
  const mates = new Set(page.players.filter(isPlaying).map(p => p.id)), sent = page.passes.filter(x => x.from_player === me.id);
  return {
    sent_today: sent.filter(x => x.day === today).map(x => x.to_player), sent: sent.length,
    waiting: waitsFor(page, me.id, today).filter(x => mates.has(x.from_player))
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).map(x => ({ id: x.id, from: x.from_player, created_at: x.created_at })),
    returned: page.passes.filter(x => x.to_player === me.id && x.returned).length,
  };
}
export function playerView(page: Screen, me: PlayerRow, today: string): PlayerState {
  const rankings: RankedPlayer[] = ranking(page, page.players.filter(isPlaying), today)
    .map(({ reached, ...p }) => p);
  const badges = page.player_badges.sort(newestBadge);
  return {
    me: publicPlayer(me), today, rev: revOf(page, today, me.id), version: version(), settings: withCaps(page.settings), rankings,
    logs: page.training_logs.sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)),
    badges: badges.map(({ code, unlocked_at }) => ({ code, unlocked_at })), worn: worn(me, badges.map(b => b.code)),
    deeds: me.deeds, passes: passesView(page, me, today), cheers: page.cheers,
    team_points: rankings.reduce((sum, p) => sum + p.stats.points, 0), team_today: rankings.reduce((sum, p) => sum + p.stats.today.points, 0),
    ...(me.is_coach ? { coach_entry: true as const } : {}), ...feedView(page),
  };
}
/** A parent sees the team as the players do and an empty profile. */
export const GUEST_ID = "00000000-0000-4000-8000-000000000000";
export const guestView = (page: Screen, today: string): PlayerState => ({
  ...playerView(page, {
    id: GUEST_ID, name: "Host", jersey_number: 0, pin_hash: null, avatar: null, worn_badge: null, deeds: {}, is_active: true, is_coach: false, created_at: "",
  }, today), passes: null, guest: true,
});

// ---- The coach ----
export function adminView(team: Overview, { logs, total }: LogsPage, keys: Awaited<ReturnType<typeof sharedKeys>>): AdminState {
  const today = dayOf(now()), rows = ranking(team, team.players.filter(p => !p.is_coach), today);
  return {
    settings: withCaps(team.settings), today, ...keys, team_points: rows.reduce((sum, p) => sum + (p.is_active ? p.stats.points : 0), 0),
    players: rows.map(({ stats, reached, badges, worn, ...p }) => ({
      ...p, total_points: stats.points, today_points: stats.today.points, active_days: stats.active_days, last_seen: team.last_seen[p.id] ?? null,
    })),
    logs, logs_total: total, unknown_drills: [...new Set(rows.flatMap(p => unknownDrills(p.stats.amounts)))],
  };
}
/** For a spreadsheet: semicolons and a byte order mark, so Czech Excel opens it at once. Times go out in seconds. */
export function csvReport(team: Overview) {
  const rows = ranking(team, team.players.filter(p => !p.is_coach), dayOf(now()));
  const cell = (value: string | number) =>
    // A name starting with = or + must not become a formula.
    `"${(typeof value === "string" && /^\s*[=@+\-]/.test(value) ? "'" + value : String(value)).replaceAll('"', '""')}"`;
  return "\uFEFF" + [
    [byTeam("Hráč", "Hráčka"), SHIRT.column, "Body celkem", "Body dnes", "Dny s tréninkem", "Série", "Nejdelší série",
      ...everyDrill.map(d => d.name + (d.unit === "seconds" ? " (vteřiny)" : "")), "Odznaky", "Ve hře"],
    ...rows.map(p => [p.name, p.jersey_number, p.stats.points, p.stats.today.points, p.stats.active_days, p.stats.streak, p.stats.longest_streak,
      ...everyDrill.map(d => p.stats.amounts[d.key]), p.badges.length, p.is_active ? "ano" : "ne"]),
  ].map(row => row.map(cell).join(";")).join("\r\n") + "\r\n";
}
