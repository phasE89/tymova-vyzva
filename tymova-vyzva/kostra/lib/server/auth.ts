import "server-only";
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { NextResponse, type NextRequest } from "next/server";
import config from "../../vyzva.config";
import { ADMIN_COOKIE, GUEST_COOKIE, PLAYER_COOKIE, TEAM_COOKIE } from "../cookies";
import { GUESSABLE_PIN, guessablePin, weakCoachPin } from "../pin-rules";
import { note } from "./activity";
import { now } from "./clock";
import { ApiError, check, uuid, type Form } from "./http";
import { isPlaying } from "./settle";
import { rpc, transact, type PlayerRow, type Team } from "./store";
import { newTeamCode } from "../team-code";
import { byTeam, capital, coach } from "@/lib/words";

const derive = promisify(scrypt) as (pin: string, salt: string, length: number) => Promise<Buffer>;
const DAY = 24 * 3600;
type Role = "player" | "guest" | "admin" | "team";
// Children stay signed in as long as a browser keeps a cookie. The coach sees everybody's data and guests share
// one PIN, so theirs end sooner.
const ROLES: Record<Role, { cookie: string; seconds: number }> = {
  player: { cookie: PLAYER_COOKIE, seconds: 400 * DAY },
  guest: { cookie: GUEST_COOKIE, seconds: 14 * DAY },
  admin: { cookie: ADMIN_COOKIE, seconds: 30 * DAY },
  team: { cookie: TEAM_COOKIE, seconds: 400 * DAY },
};
const AGAIN = "Přihlas se, prosím, znovu.";
const WRONG_PIN = "Tenhle PIN nesedí. Zkus to znovu.";

// ---- PINs ----
async function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + (await derive(pin, salt, 32)).toString("hex");
}
async function pinFits(pin: string, stored: string) {
  const [salt, hash] = stored.split(":");
  // The coach's account holds a random key without a salt: no PIN fits it.
  return !!hash && equal((await derive(pin, salt, 32)).toString("hex"), hash);
}
const digest = (value: string) => createHash("sha256").update(value).digest();
const equal = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

function adminPin() {
  const pin = process.env.ADMIN_PIN ?? "";
  check(/^\d{4,12}$/.test(pin), `PIN ${coach.of} ještě není nastavený.`, 503);
  check(process.env.VERCEL_ENV !== "production" || !weakCoachPin(pin),
    `PIN ${coach.of} je moc jednoduchý. Nastav delší ADMIN_PIN: aspoň 6 náhodných číslic.`, 503);
  return pin;
}

/** Lets a device try a secret of an account: `fits` finds out whether it is the right one. Only wrong tries count, by
 *  device and by account together (challenge_attempt says how many), so mistakes on another phone or somebody's guessing
 *  never lock out the player who knows the PIN. */
async function tryPin(request: NextRequest, account: string, fits: () => boolean | Promise<boolean>, wrong: () => ApiError, perHour = 60) {
  const address = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "?";
  const device = account + ":" + digest(address).toString("base64url").slice(0, 24);
  check(await rpc<boolean>("challenge_attempt", { device, account, most: perHour }), "Příliš mnoho pokusů. Zkus to za 10 minut.", 429);
  if (!await fits()) throw wrong();
  await rpc("challenge_attempt_right", { device, account });
}
const wrongPin = () => new ApiError(401, WRONG_PIN);

// ---- Sessions: a signed cookie [role, id, stamp, expires]. The stamp is made from the stored PIN, so a new PIN
// ends every session that was opened with the old one. ----
function mac(value: string) {
  const key = process.env.APP_SECRET ?? "";
  check(Buffer.byteLength(key) >= 32, `Přihlášení ještě není nastavené. Dej vědět ${coach.to}.`, 503);
  return createHmac("sha256", key).update(value).digest("base64url");
}
function setCookie(response: NextResponse, request: NextRequest, role: Role, value: string) {
  response.cookies.set(ROLES[role].cookie, value, {
    httpOnly: true, secure: !!process.env.VERCEL || request.nextUrl.protocol === "https:", path: "/",
    // "lax" for the others: they open the game from a link in a chat and must stay signed in.
    sameSite: role === "admin" ? "strict" : "lax", maxAge: value ? ROLES[role].seconds : 0,
  });
  return response;
}
function signIn(response: NextResponse, request: NextRequest, role: Role, id: string, secret: string) {
  const data = Buffer.from(JSON.stringify([role, id, mac(role + "|" + secret), Math.floor(Date.now() / 1000) + ROLES[role].seconds])).toString("base64url");
  return setCookie(response, request, role, data + "." + mac(data));
}
/** Drops a session that no longer holds; a dead one would keep the parents out of a phone where a child was signed in. */
export const forgetPlayer = (response: NextResponse, request: NextRequest) => setCookie(response, request, "player", "");
export const signOut = (request: NextRequest, role: Role) => setCookie(NextResponse.json({ ok: true }), request, role, "");
function session(request: NextRequest, role: Role) {
  const [data = "", signature = ""] = (request.cookies.get(ROLES[role].cookie)?.value ?? "").split(".");
  check(data && equal(mac(data), signature), AGAIN, 401);
  const [kind, id, stamp, expires] = JSON.parse(Buffer.from(data, "base64url").toString()) as [string, string, string, number];
  check(kind === role && expires > Date.now() / 1000, AGAIN, 401);
  return { id, fits: (secret: string) => equal(stamp, mac(role + "|" + secret)) };
}
/** Is the check passed? A refusal means no; anything else (no database) is still an error. */
async function passes(test: () => unknown) {
  try { await test(); return true; }
  catch (error) { if (error instanceof ApiError) return false; throw error; }
}

export function requireAdmin(request: NextRequest) {
  check(session(request, "admin").fits(adminPin()), `Přihlas se PINem ${coach.of}.`, 401);
}
export async function requireGuest(request: NextRequest, known?: Entrances) {
  // Also ends the sessions opened before the parents' entrance was switched off in vyzva.config.ts.
  check(config.features.guests, AGAIN, 401);
  const guest = session(request, "guest"), { pin_hash, generation } = known ?? await entrances();
  check(pin_hash !== null && guest.fits(generation), AGAIN, 401);
}
/** The coach's hidden account. The fixed id lets every request see at once that it is the coach's. */
const COACH_ID = "c0ac4000-0000-4000-8000-000000000000";
/** The player of the session. `identify` finds the player among rows read later and checks that the PIN still fits. */
export function authorizePlayer(request: NextRequest, form?: Form) {
  const { id, fits } = session(request, "player");
  // Whoever signs out of the administration leaves the game too: the device may be a child's.
  if (id === COACH_ID) requireAdmin(request);
  // Two players on one phone: a tap from a page opened by the first must not be saved for the second.
  check(!form || form.expected_player_id === id, byTeam("Změnil se přihlášený hráč. Obnov stránku.", "Změnila se přihlášená hráčka. Obnov stránku."), 409, "other_player");
  const identify = (team: Pick<Team, "players">): PlayerRow => {
    const player = team.players.find(p => p.id === id);
    check(player?.pin_hash && player.is_active && fits(player.pin_hash), AGAIN, 401);
    return player;
  };
  return { id, identify };
}

// ---- The team's code: whoever does not have it sees nothing, not even the names ----
const ASK_CODE = `Zadej kód týmu. Je v odkazu od ${coach.of}.`;
/** Has this browser a session signed by us? Whether it still holds is for its own handler to find out. */
export const hasSession = (request: NextRequest) => passes(() => session(request, "player")).then(yes => yes || passes(() => session(request, "guest")));
/** Lets in everybody when the code is off, otherwise the holder of the code and whoever is signed in already: a new
 *  code asks only those who are not. */
export async function requireTeam(request: NextRequest) {
  const known = await entrances(), code = known.team_code;
  if (code === null) return;
  const inside = await passes(() => check(session(request, "team").fits(code), ASK_CODE, 401))
    || await passes(() => requireAdmin(request)) || await passes(() => requireGuest(request, known))
    || await passes(async () => authorizePlayer(request).identify(await rpc<Team>("challenge_players")));
  check(inside, ASK_CODE, 401, "team_code");
}
export async function enterTeam(request: NextRequest, form: Form) {
  const { team_code: code } = await entrances(), response = NextResponse.json({ ok: true });
  if (code === null) return response;
  const given = typeof form.kod === "string" ? form.kod.toUpperCase().replace(/[^A-Z0-9]/g, "") : "";
  await tryPin(request, "team:" + code, () => equal(given, code), () => new ApiError(401, `Tenhle kód nesedí. Zkontroluj ho v odkazu od ${coach.of}.`, "team_code"), 300);
  return signIn(response, request, "team", "team", code);
}
/** Switches the code on, changes it (`on: true` again) or switches it off. */
export async function setTeamCode(form: Form) {
  check(typeof form.on === "boolean", "Neplatné nastavení přepínače.");
  const code = form.on ? newTeamCode() : null;
  await rpc("challenge_code_set", { code });
  return { ok: true, team_code: code };
}

// ---- Signing in ----
/** The first sign-in to a shirt sets its PIN. Whoever is inside the team can take a shirt that is still free, also a
 *  teammate's: a code for every child would keep more children out than cheaters. The coach sees every new PIN in /admin
 *  (Dění) and cancels a wrong one with one tap (Soupiska, Nový PIN); strangers are kept out by the team's code. */
export async function playerLogin(request: NextRequest, form: Form) {
  const { pin } = form, id = uuid(form.player_id);
  check(typeof pin === "string" && /^\d{4}$/.test(pin), "PIN má přesně čtyři číslice.");
  const player = (await rpc<Team>("challenge_players")).players.find(p => p.id === id && isPlaying(p));
  check(player, byTeam("Tenhle hráč teď není na soupisce.", "Tahle hráčka teď není na soupisce."), 404);
  let hash = player.pin_hash;
  if (hash) {
    check(form.confirm_pin == null, "PIN už je nastavený. Vrať se k přihlášení.", 409);
    const stored = hash;
    // The counter belongs to this PIN: after the coach resets it, the child starts with a clean one.
    await tryPin(request, id + ":" + stored.slice(0, 8), () => pinFits(pin, stored), wrongPin);
  } else {
    check(!guessablePin(pin), GUESSABLE_PIN);
    check(form.confirm_pin === pin, "PINy se neshodují. Napiš oba stejně.");
    const created = hash = await hashPin(pin);
    await transact(id, draft => {
      const current = draft.players.find(p => p.id === id && isPlaying(p));
      check(current && !current.pin_hash, "PIN už je nastavený. Vrať se k přihlášení.", 409);
      current.pin_hash = created;
    });
  }
  const response = signIn(NextResponse.json({ ok: true }), request, "player", id, hash);
  await note(id, player.pin_hash ? "login" : "pin_set");
  return response;
}
export async function adminLogin(request: NextRequest, form: Form) {
  const right = adminPin();
  await tryPin(request, "admin", () => typeof form.pin === "string" && equal(form.pin, right), wrongPin);
  return signIn(NextResponse.json({ ok: true }), request, "admin", "coach", right);
}

/** "Podívat se, jak hra vypadá": a player's session for the coach's hidden account, made on the first use. */
export async function enterAsCoach(request: NextRequest) {
  const key = randomBytes(32).toString("hex"), id = COACH_ID, at = now().toISOString();
  const account = await transact(id, draft => {
    let hidden = draft.players.find(p => p.is_coach);
    if (!hidden) {
      const numbers = new Set(draft.players.map(p => p.jersey_number));
      hidden = {
        id, name: capital(coach.who), jersey_number: [0, 999, 998, 997].find(n => !numbers.has(n)) ?? 996, pin_hash: key, avatar: null, worn_badge: null,
        deeds: {}, is_active: true, is_coach: true, created_at: at,
      };
      draft.players.push(hidden);
    }
    return hidden;
  });
  return signIn(NextResponse.json({ ok: true }), request, "player", account.id, account.pin_hash!);
}

// ---- Parents: one shared PIN, reading only ----
interface Entrances { pin_hash: string | null; generation: string; changed_at: string | null; team_code: string | null }
const entrances = () => rpc<Entrances>("challenge_entrances");
export async function sharedKeys() {
  const { pin_hash, changed_at, team_code } = await entrances();
  return { guest: { open: pin_hash !== null, changed_at }, team_code };
}
const guestPin = (pin: unknown): pin is string => typeof pin === "string" && /^\d{4,8}$/.test(pin);
export async function guestLogin(request: NextRequest, form: Form) {
  check(guestPin(form.pin), "PIN pro rodiče má 4 až 8 číslic.");
  const access = await entrances();
  check(access.pin_hash !== null, "Vstup pro rodiče teď není otevřený.", 403);
  const pin = form.pin, stored = access.pin_hash;
  await tryPin(request, "guest:" + access.generation, () => pinFits(pin, stored), () => new ApiError(401, "Tenhle PIN nesedí."), 300);
  const response = signIn(NextResponse.json({ ok: true }), request, "guest", "guest", access.generation);
  await note(null, "guest");
  return response;
}
/** A new PIN opens the entrance, null closes it. Both sign every guest out. */
export async function setGuestPin(form: Form) {
  const { pin } = form;
  check(pin === null || guestPin(pin), "PIN pro rodiče má 4 až 8 číslic.");
  check(pin === null || !equal(pin, adminPin()), "Tenhle PIN už otevírá administraci. Pro rodiče zvol jiný.");
  await rpc("challenge_guest_set", { hash: pin === null ? null : await hashPin(pin), stamp: now().toISOString() });
  return { ok: true, guest: (await sharedKeys()).guest };
}
