// What the server and the page say to each other. Both sides import from here.
export type Amounts = Record<string, number>;

export interface PublicPlayer { id: string; name: string; jersey_number: number; avatar: string | null; has_pin: boolean; is_active: boolean }
export interface TrainingLog { id: string; player_id: string; amounts: Amounts; raw_points: number; awarded_points: number; log_date: string; created_at: string }
export interface Milestone { id: string; points: number; title: string; description: string }
/** One row in the database. Starts from vyzva.config.ts; from then on the coach owns it (/admin). */
export interface Settings {
  team_name: string; start_date: string; end_date: string;
  goal_points: number; daily_goal_points: number; goal_auto: boolean;
  daily_point_cap: number; streak_min_points: number;
  /** Daily cap of each drill by its key. */
  drill_caps: Amounts;
  milestones: Milestone[];
  allow_logging_outside_window: boolean;
}
export interface DayStats { points: number; amounts: Amounts }
export interface PlayerStats extends DayStats {
  today: DayStats; streak: number; longest_streak: number; active_days: number; full_days: number; days: Record<string, DayStats>;
}
export interface BadgeRow { code: string; unlocked_at: string }
/** A badge as the album shows it: value of target, held or not. A secret badge shows only its hint until it is won. */
export interface BadgeProgress { code: string; title: string; description: string; art: string; page: "cviky" | "vydrz" | "tym" | "tajne"; value: number; target: number; unlocked: boolean; step?: 1 | 2 | 3 }
export interface RankedPlayer extends PublicPlayer { stats: Omit<PlayerStats, "days">; badges: string[]; worn: string | null }
export type EventKind = "training" | "full_day" | "badge" | "streak" | "team_day" | "milestone" | "goal";
export interface FeedEvent {
  id: string; player_id: string | null; kind: EventKind; created_at: string;
  /** training: amounts and points; badge: codes; streak: days; milestone: title. */
  data: { amounts?: Amounts; points?: number; badges?: string[]; days?: number; title?: string };
  reactions: { emoji: string; players: { id: string; name: string }[] }[];
}
export interface FeedPage { events: FeedEvent[]; next_cursor: string | null }
/** A pass is a small nudge to a teammate: at most one a day to each, returned with one tap. */
export interface PassView { sent_today: string[]; waiting: { id: string; from: string; created_at: string }[]; sent: number; returned: number }
export interface PlayerState extends FeedPage {
  /** Goes back in /api/state?rev=…; while nothing has changed since, SameState comes instead of all this. */
  rev: string;
  me: PublicPlayer; today: string; version: string; settings: Settings;
  rankings: RankedPlayer[]; logs: TrainingLog[]; badges: BadgeRow[]; worn: string | null;
  /** Secrets found and other one-time deeds: id -> day. */
  deeds: Record<string, string>;
  team_points: number; team_today: number;
  passes: PassView | null;
  /** Posts of others the player has reacted to (for the badges for cheering). */
  cheers: number;
  /** An adult looking around with the parents' PIN: nothing is stored. */
  guest?: true;
  /** The coach's hidden account entered from /admin: not ranked, no team points; signing out leads back to /admin. */
  coach_entry?: true;
}
export interface SameState { same: true; version: string }
export interface Roster { players: PublicPlayer[]; settings: Pick<Settings, "team_name" | "start_date" | "end_date">; today: string }
export interface TrainingResult { ok: true; awarded_points: number; new_badges: string[]; goal_reached: boolean }

export interface AdminState {
  settings: Settings; today: string; team_points: number;
  players: (PublicPlayer & { total_points: number; today_points: number; active_days: number; last_seen: string | null })[];
  /** The newest trainings; the older ones come from /api/admin/logs by player and day. */
  logs: TrainingLog[]; logs_total: number;
  guest: { open: boolean; changed_at: string | null };
  /** Null: anybody with the address sees the roster. */
  team_code: string | null;
  /** Drills in the trainings that vyzva.config.ts no longer has. */
  unknown_drills: string[];
}
export interface LogsPage { logs: TrainingLog[]; total: number }
export interface ActivityView {
  lines: { at: string; player: string | null; kind: "pin_set" | "login" | "visit" | "guest" | "training" | "badge" | "party" }[];
  /** Active players with no training today / none in the last three days. */
  quiet_today: string[]; quiet_three_days: string[];
  /** Who has opened the celebration; null before the goal. */
  party: { opened: string[]; missing: string[] } | null;
}
