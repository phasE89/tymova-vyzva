import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { SEEN_COOKIE } from "../cookies";
import { dayOf, shiftDay } from "../scoring";
import type { ActivityView } from "../types";
import { nameIn } from "../words";
import { now } from "./clock";
import { isPlaying } from "./settle";
import { rpc, type Overview, type PlayerRow } from "./store";

type Kind = "pin_set" | "login" | "visit" | "guest" | "party";
/** Bookkeeping for the coach: a failure here never breaks a sign-in or a page. */
export async function note(player: string | null, kind: Kind) {
  try { await rpc("challenge_note", { actor: player, what: kind, stamp: now().toISOString() }); }
  catch (error) { console.error("[výzva] note", kind, error instanceof Error ? error.message : error); }
}
/** Notes that the player has the game open. The cookie saves the database a call on every refresh. */
export async function noteVisit(response: NextResponse, request: NextRequest, player: string) {
  if (request.cookies.get(SEEN_COOKIE)?.value === player) return response;
  await note(player, "visit");
  response.cookies.set(SEEN_COOKIE, player, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600 });
  return response;
}

const DAYS = 3, LINES = 120;
/** The team as the coach sees it, with what happened in the last three days. */
export const readTeam = (at: Date) =>
  rpc<Overview>("challenge_coach", { today: dayOf(at), since: new Date(+at - DAYS * 86400000).toISOString() });

/** What the coach sees under "Dění". */
export async function activityView(): Promise<ActivityView> {
  const at = now(), today = dayOf(at), { settings, players, sums, recent } = await readTeam(at);
  const roster = players.filter(isPlaying).sort((a, b) => a.name.localeCompare(b.name, "cs"));
  const label = nameIn(roster);
  const names = new Map(roster.map(p => [p.id, label(p)]));
  const lines = recent.filter(line => line.player === null || names.has(line.player)).slice(0, LINES)
    .map(line => ({ ...line, player: line.player && names.get(line.player)! }));

  /** Who has not trained since the day; nobody while that part of the challenge has not been played. */
  const quietSince = (day: string) => day < settings.start_date || today > settings.end_date ? [] : roster.filter(p => {
    const days = Object.keys(sums[p.id].days);
    return !days.some(played => played >= day) && (days.length > 0 || dayOf(p.created_at) <= day); // not one who has only just come
  }).map(label);
  const opened = (p: PlayerRow) => "party" in p.deeds;
  const points = roster.reduce((sum, p) => sum + Object.values(sums[p.id].days).reduce((a, b) => a + b, 0), 0);
  return {
    lines, quiet_today: quietSince(today), quiet_three_days: quietSince(shiftDay(today, 1 - DAYS)),
    party: points < settings.goal_points ? null
      : { opened: roster.filter(opened).map(label), missing: roster.filter(p => !opened(p)).map(label) },
  };
}
