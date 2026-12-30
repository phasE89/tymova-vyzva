import { NextResponse, type NextRequest } from "next/server";
import config from "@/vyzva.config";
import { activityView, noteVisit, readTeam } from "@/lib/server/activity";
import { exportName, prestart, readLogs, resetPin, saveLog, savePlayer, saveSettings } from "@/lib/server/admin";
import {
  adminLogin, authorizePlayer, enterAsCoach, enterTeam, forgetPlayer, guestLogin, hasSession, playerLogin, requireAdmin, requireGuest, requireTeam, setGuestPin,
  setTeamCode, sharedKeys, signOut,
} from "@/lib/server/auth";
import { now } from "@/lib/server/clock";
import { ApiError, readForm, type Form } from "@/lib/server/http";
import { deleteTraining, passBack, passesSeen, react, saveAvatar, saveDeed, saveParty, saveTraining, sendPass, wearBadge } from "@/lib/server/player";
import { rpc, type Page, type Screen, type Team } from "@/lib/server/store";
import { adminView, csvReport, feedView, GUEST_ID, guestView, isToday, playerView, readCursor, rosterView, sameView } from "@/lib/server/views";
import { dayOf } from "@/lib/scoring";

export const dynamic = "force-dynamic";
type Handler = (request: NextRequest) => Promise<unknown>;
type Change = (request: NextRequest, form: Form) => unknown;

const parameter = (request: NextRequest, name: string) => request.nextUrl.searchParams.get(name);
const readFeed = (request: NextRequest, actor: string) => rpc<Page>("challenge_page", { actor, ...readCursor(parameter(request, "cursor")), today: null });
/** The main screen, or a short "nothing has changed" for a page that already shows this very state. */
async function readScreen(request: NextRequest, actor: string, view: (page: Screen, today: string) => object) {
  const rev = parameter(request, "rev");
  const same = isToday(rev, actor) && sameView(rev, await rpc<Screen>("challenge_revision"), actor);
  // One day for the whole answer, also when midnight comes before the database replies.
  const today = dayOf(now());
  return same || view(await rpc<Screen>("challenge_page", { actor, ...readCursor(null), today }), today);
}

const reads: Record<string, Handler> = {
  roster: async () => rosterView(await rpc<Team>("challenge_players")),
  state: async request => {
    // A new PIN or a hidden player raises the revision, so "the same" also says that the session still holds.
    const { id, identify } = authorizePlayer(request);
    return noteVisit(NextResponse.json(await readScreen(request, id, (page, today) => playerView(page, identify(page), today))), request, id);
  },
  feed: async request => {
    const { id, identify } = authorizePlayer(request), page = await readFeed(request, id);
    identify(page);
    return feedView(page);
  },
  "guest/state": async request => { await requireGuest(request); return readScreen(request, GUEST_ID, guestView); },
  "guest/feed": async request => { await requireGuest(request); return feedView(await readFeed(request, GUEST_ID)); },
};
const adminReads: Record<string, Handler> = {
  admin: async () => adminView(...await Promise.all([readTeam(now()), readLogs(null, null), sharedKeys()])),
  "admin/logs": request => readLogs(parameter(request, "player"), parameter(request, "day")),
  "admin/activity": activityView,
  "admin/export": async () => new NextResponse(csvReport(await readTeam(now())), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${exportName()}"` },
  }),
};
const signIns: Record<string, Change> = {
  tym: enterTeam, login: playerLogin, logout: request => signOut(request, "player"),
  ...(config.features.guests ? { "guest/login": guestLogin } : {}), "guest/logout": request => signOut(request, "guest"),
  "admin/login": adminLogin, "admin/logout": request => signOut(request, "admin"),
};
const playerChanges: Record<string, Change> = {
  training: saveTraining, "delete-log": deleteTraining, reaction: react, avatar: saveAvatar, wear: wearBadge, deed: saveDeed, party: saveParty,
  ...(config.features.passes ? { pass: sendPass, "pass-back": passBack, "pass-seen": passesSeen } : {}),
};
const adminChanges: Record<string, Change> = {
  "admin/player": (_, form) => savePlayer(form), "admin/pin-reset": (_, form) => resetPin(form),
  "admin/settings": (_, form) => saveSettings(form), "admin/log": (_, form) => saveLog(form),
  ...(config.features.guests ? { "admin/guest": (_, form) => setGuestPin(form) } : {}), "admin/team-code": (_, form) => setTeamCode(form), "admin/prestart": (_, form) => prestart(form), "admin/enter": enterAsCoach,
};
/** These answer everybody who is inside the team; the others check a session of their own. */
const forTeam = ["roster", "login", "guest/login"];
const open = (path: string) => path === "tym" || path.startsWith("admin") || path.endsWith("logout");
const own = <T,>(table: Record<string, T>, key: string) => Object.hasOwn(table, key) ? table[key] : undefined;

const gate = async (request: NextRequest, path: string) => {
  if (!open(path) && (forTeam.includes(path) || !await hasSession(request))) await requireTeam(request);
};
async function answer(request: NextRequest, path: string): Promise<unknown> {
  const missing = () => new ApiError(404, "Tahle stránka neexistuje.");
  if (request.method === "GET") {
    const forCoach = own(adminReads, path), read = forCoach ?? own(reads, path);
    if (!read) throw missing();
    if (forCoach) requireAdmin(request);
    await gate(request, path);
    return read(request);
  }
  const forCoach = own(adminChanges, path), forPlayer = own(playerChanges, path), change = forCoach ?? forPlayer ?? own(signIns, path);
  if (!change) throw missing();
  if (forCoach) requireAdmin(request);
  const form = await readForm(request);
  await gate(request, path);
  if (forPlayer) authorizePlayer(request, form);
  return change(request, form);
}

async function handle(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  let response: NextResponse;
  try {
    const result = await answer(request, path);
    response = result instanceof NextResponse ? result : NextResponse.json(result);
  }
  catch (error) {
    const known = error instanceof ApiError;
    if (!known) console.error("[výzva]", error instanceof Error ? error.message : error);
    response = NextResponse.json({ error: known ? error.message : "Spojení se nepovedlo. Zkus to za chvilku.", ...(known && error.code ? { code: error.code } : {}) },
      { status: known ? error.status : 503 });
    if (path === "state" && known && error.status === 401) forgetPlayer(response, request);
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export { handle as GET, handle as POST };
