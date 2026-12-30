import "server-only";
import type { PlayerSums } from "../scoring";
import type { Amounts, Settings, TrainingLog } from "../types";
import { ApiError } from "./http";
import { coach } from "@/lib/words";

// ---- Rows as the database has them ----
export interface PlayerRow {
  id: string; name: string; jersey_number: number; pin_hash: string | null; avatar: string | null; worn_badge: string | null;
  deeds: Record<string, string>; is_active: boolean; is_coach: boolean; created_at: string;
}
export interface BadgeRow { player_id: string; code: string; unlocked_at: string }
export interface EventRow {
  id: string; player_id: string | null; kind: string; data: Record<string, unknown>; log_id: string | null; created_at: string;
}
export interface PassRow {
  id: string; from_player: string; to_player: string; day: string; created_at: string; settled_at: string | null; returned: boolean;
}
export interface Team { revision: number; settings: Settings; players: PlayerRow[] }
export interface Page extends Team {
  feed_events: (Omit<EventRow, "data"> & { data: { amounts?: Amounts; points?: number } })[];
  reactions: { event_id: string; player_id: string; emoji: string }[];
}
/** The page of the main screen: of the others only sums, whole trainings of the actor. */
export interface Screen extends Page {
  reactions_revision: number; sums: Record<string, PlayerSums>;
  training_logs: TrainingLog[]; player_badges: BadgeRow[]; passes: PassRow[]; cheers: number;
}
/** What the coach's page is made of (challenge_coach). */
export interface Overview extends Team {
  sums: Record<string, PlayerSums>; last_seen: Record<string, string>;
  recent: { at: string; player: string | null; kind: "training" | "badge" | "pin_set" | "login" | "visit" | "guest" | "party" }[];
}
/** What one change works on (challenge_read in supabase/schema.sql). */
export interface Draft extends Team {
  /** The only player whose rows are loaded; null: everybody's. */
  actor: string | null;
  training_logs: TrainingLog[]; player_badges: BadgeRow[]; passes: PassRow[];
  /** Announcements that depend on points; trainings and badges are not loaded. */
  feed_events: EventRow[];
  cheers: Record<string, number>;
  /** Team points of the players who are not loaded, by day. */
  other_days: Record<string, number>;
}

/** Calls a function of supabase/schema.sql. scripts/local-db.mjs answers the same address locally. */
export async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new ApiError(503, `Databáze ještě není připojená. Dej vědět ${coach.to}.`);
  const response = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${name}`, {
    method: "POST", cache: "no-store", signal: AbortSignal.timeout(15000),
    // The new secret keys (sb_secret_…) go only into apikey; the older service_role key is a JWT and needs both.
    headers: { "content-type": "application/json", apikey: key, ...(key.startsWith("sb_") ? {} : { authorization: "Bearer " + key }) },
    body: JSON.stringify(args),
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Database call ${name} failed: ${response.status} ${body.slice(0, 200)}`);
  return (body ? JSON.parse(body) : null) as T;
}

/** Reads, lets `change` edit a copy and stores what differs in one step. When somebody else stored something
 *  meanwhile, it reads and decides again, so `change` may run more than once and must not do anything else. */
export async function transact<T>(actor: string | null, change: (draft: Draft, before: Draft) => T): Promise<T> {
  for (let attempt = 1; attempt <= 24; attempt++) {
    const before = await rpc<Draft>("challenge_read", { actor });
    const draft = structuredClone(before), result = change(draft, before), changes = difference(before, draft);
    try { if (!changes || await rpc<boolean>("challenge_commit", { expected_revision: before.revision, changes })) return result; }
    catch (error) {
      // The new row's id or number belongs to somebody else's row.
      if (String(error).includes("23505")) throw new ApiError(409, "Tenhle zápis se nepovedl. Obnov stránku a zkus to znovu.");
      throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 5 + Math.random() * 15 * attempt));
  }
  throw new ApiError(409, "Tým právě zapisuje naplno. Zkus to za chvilku znovu.");
}

function difference(before: Draft, after: Draft) {
  const changes: Record<string, unknown> = {}, removed: Record<string, string[]> = {};
  const compare = <Row extends object>(table: string, old: Row[], rows: Row[], key: (row: Row) => string) => {
    const was = new Map(old.map(row => [key(row), JSON.stringify(row)]));
    const changed = rows.filter(row => was.get(key(row)) !== JSON.stringify(row));
    if (changed.length) changes[table] = changed;
    const is = new Set(rows.map(key)), gone = [...was.keys()].filter(id => !is.has(id));
    if (gone.length) removed[table] = gone;
  };
  const id = (row: { id: string }) => row.id;
  compare("players", before.players, after.players, id);
  compare("training_logs", before.training_logs, after.training_logs, id);
  compare("player_badges", before.player_badges, after.player_badges, b => b.player_id + b.code);
  compare("feed_events", before.feed_events, after.feed_events, id);
  compare("passes", before.passes, after.passes, id);
  if (JSON.stringify(before.settings) !== JSON.stringify(after.settings)) changes.settings = after.settings;
  if (Object.keys(removed).length) changes.removed = removed;
  return Object.keys(changes).length ? changes : null;
}
