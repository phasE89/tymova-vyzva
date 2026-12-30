import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import config from "../../vyzva.config";
import { avatars } from "../avatars";
import type { DrillConfig } from "../config-types";
import { counted } from "../czech";
import { asked, clock, drills, hasReps } from "../drills";
import { DELETE_MINUTES, PASS_WAITS_DAYS, PASSES_PER_DAY, SAVES_PER_DAY } from "../limits";
import { PASS, scene } from "../motif";
import { dayOf, loggingAllowed, shiftDay } from "../scoring";
import type { Amounts, TrainingLog, TrainingResult } from "../types";
import { note } from "./activity";
import { authorizePlayer } from "./auth";
import { now } from "./clock";
import { check, uuid, type Form } from "./http";
import { isPlaying, settle, teamPoints, trainingPost } from "./settle";
import { rpc, transact, type Draft, type PlayerRow } from "./store";
import { byTeam, coach } from "@/lib/words";

type Won = { ok: true; new_badges: string[] };
/** One change made by the signed-in player: checks the session on the very rows it changes, then settles. */
function change(request: NextRequest, form: Form, act: (draft: Draft, me: PlayerRow, at: Date) => void): Promise<Won> {
  // The time of the request, not of a later try: a change sent before midnight belongs to that day.
  const { id, identify } = authorizePlayer(request, form), at = now();
  return transact(id, (draft, before) => {
    const me = identify(draft);
    act(draft, me, at);
    return { ok: true as const, new_badges: settle(draft, before, at)[id] ?? [] };
  });
}

// ---- Trainings ----
/** What was done, without zeros. `from`: the drills that may be there. */
export function readAmounts(value: unknown, from: readonly DrillConfig[] = drills): Amounts {
  check(value && typeof value === "object", "Přidej alespoň jeden cvik.");
  const given = value as Record<string, unknown>;
  check(Object.keys(given).every(key => !given[key] || from.some(d => d.key === key)), "Tenhle cvik do výzvy nepatří.");
  const amounts = Object.fromEntries(from.map(d => {
    const n = given[d.key] ?? 0;
    check(typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= d.maxPerLog, `${d.name}: do jednoho zápisu se vejde nejvýš ${asked(d, d.maxPerLog)}.`);
    // A part of a block would earn nothing and still use up the day's cap.
    check(d.unit !== "seconds" || n % d.per === 0, `${d.name}: zapisuje se po ${d.per} vteřinách, třeba ${clock(d.per)} nebo ${clock(2 * d.per)}.`);
    return [d.key, n] as const;
  }).filter(([, n]) => n > 0));
  check(hasReps(amounts), "Přidej alespoň jeden cvik.");
  return amounts;
}
/** Not a scoring rule: it stops mistyped and endless numbers. The coach is not held by it. */
function checkDay(earlier: TrainingLog[], amounts: Amounts) {
  check(earlier.length < SAVES_PER_DAY, `Dnes už máš ${counted(SAVES_PER_DAY, "zápis", "zápisy", "zápisů")}. Další přidej zítra.`);
  for (const d of drills) {
    const left = Math.max(0, d.maxPerDay - earlier.reduce((sum, log) => sum + (log.amounts[d.key] ?? 0), 0));
    check((amounts[d.key] ?? 0) <= left, left ? `Dnes už můžeš zapsat nejvýš ${asked(d, left)}.` : `${d.name}: na dnešek už máš zapsáno dost.`);
  }
}
const sameAmounts = (a: Amounts, b: Amounts) => drills.every(d => (a[d.key] ?? 0) === (b[d.key] ?? 0));

export function saveTraining(request: NextRequest, form: Form): Promise<TrainingResult> {
  const { id: player, identify } = authorizePlayer(request, form);
  const id = uuid(form.id), amounts = readAmounts(form.amounts);
  // When it arrived: a second try after midnight must not move it to the next day.
  const at = now(), today = dayOf(at);
  return transact(player, (draft, before): TrainingResult => {
    const me = identify(draft);
    const saved = draft.training_logs.find(log => log.id === id);
    if (saved) {
      // The phone lost our answer and sends the same training again: the first one counts.
      check(sameAmounts(saved.amounts, amounts), "Tenhle zápis už je uložený s jinými čísly. Obnov stránku.", 409);
      return { ok: true, awarded_points: saved.awarded_points, new_badges: [], goal_reached: false };
    }
    // A phone that was offline over midnight must not put yesterday's training on today unasked.
    check(form.expected_day === undefined || form.expected_day === today, "Mezitím začal nový den. Zkontroluj čísla a ulož je znovu.", 409);
    check(loggingAllowed(draft.settings, today), "Dnes se tréninky do výzvy nezapisují.");
    checkDay(draft.training_logs.filter(log => log.log_date === today), amounts);
    addTraining(draft, { id, player_id: player, amounts, log_date: today, created_at: afterLast(draft, at).toISOString() }, me);
    const won = settle(draft, before, at), goal = draft.settings.goal_points;
    return {
      ok: true, new_badges: won[player] ?? [],
      awarded_points: draft.training_logs.find(log => log.id === id)!.awarded_points,
      goal_reached: teamPoints(before) < goal && teamPoints(draft) >= goal,
    };
  });
}
/** Always after the player's previous training, whichever server's clock is behind. */
export const afterLast = (draft: Draft, at: Date) => new Date(Math.max(+at, ...draft.training_logs.map(log => Date.parse(log.created_at) + 1)));
export function addTraining(draft: Draft, log: Omit<TrainingLog, "raw_points" | "awarded_points">, player: PlayerRow) {
  const training = { ...log, raw_points: 0, awarded_points: 0 };
  draft.training_logs.push(training);
  if (!player.is_coach) draft.feed_events.push(trainingPost(training));
}
export function deleteTraining(request: NextRequest, form: Form) {
  const id = uuid(form.id);
  return change(request, form, (draft, _, at) => {
    // The draft holds only the player's own trainings.
    const log = draft.training_logs.find(row => row.id === id);
    check(log, "Tenhle trénink už v historii není.", 404);
    check(+at - Date.parse(log.created_at) <= DELETE_MINUTES * 60000, `Po ${DELETE_MINUTES} minutách už může trénink upravit jen ${coach.who}.`, 403);
    draft.training_logs = draft.training_logs.filter(row => row !== log);
  });
}

// ---- Feed ----
export async function react(request: NextRequest, form: Form): Promise<Won> {
  const { id, identify } = authorizePlayer(request, form), { event_id, emoji, enabled } = form;
  check(typeof event_id === "string" && event_id.length <= 120, "Příspěvek už tu není.", 404);
  check(config.reactions.some(([glyph]) => glyph === emoji) && typeof enabled === "boolean", "Vyber reakci z nabídky.");
  const team = await rpc<Pick<Draft, "players">>("challenge_players");
  identify(team);
  const cheers = await rpc<number | null>("challenge_react", { actor: id, event: event_id, glyph: emoji, enabled });
  check(cheers !== null, "Příspěvek už tu není.", 404);
  check(cheers >= 0, "Na svůj příspěvek reagovat nejde.", 403);
  // Only the first ten reactions can win a badge, so the others stay one quick call.
  return enabled && cheers <= 10 ? change(request, form, () => {}) : { ok: true, new_badges: [] };
}

// ---- Profile ----
export function saveAvatar(request: NextRequest, form: Form) {
  const { avatar } = form;
  check(typeof avatar === "string" && avatars.some(a => a.id === avatar), "Vyber si obrázek z nabídky.");
  return change(request, form, (_, me) => { me.avatar = avatar; });
}
export function wearBadge(request: NextRequest, form: Form) {
  const { badge } = form;
  return change(request, form, (draft, me) => {
    check(badge === null || draft.player_badges.some(b => b.code === badge), "Tenhle odznak ještě nemáš.");
    me.worn_badge = badge as string | null;
  });
}
/** A find hidden in the app. Before and after the challenge nothing is stored, so nobody starts with a lead. */
export function saveDeed(request: NextRequest, form: Form) {
  const { id } = form;
  check(typeof id === "string" && config.features.scene && scene.secrets.some(s => s.id === id), "Tohle do výzvy nepatří.");
  return change(request, form, (draft, me, at) => {
    const today = dayOf(at);
    if (loggingAllowed(draft.settings, today) && !(id in me.deeds)) me.deeds = { ...me.deeds, [id]: today };
  });
}
/** The celebration at the trophy was opened: the coach sees who has read it. */
export async function saveParty(request: NextRequest, form: Form): Promise<Won> {
  let first = false;
  const won = await change(request, form, (draft, me, at) => {
    first = !("party" in me.deeds) && teamPoints(draft) >= draft.settings.goal_points;
    if (first) me.deeds = { ...me.deeds, party: dayOf(at) };
  });
  if (first) await note(String(form.expected_player_id), "party");
  return won;
}

// ---- Passes ----
export const waitsFor = (draft: Pick<Draft, "passes">, me: string, today: string) =>
  draft.passes.filter(x => x.to_player === me && !x.settled_at && x.day > shiftDay(today, -PASS_WAITS_DAYS));

/** At most one pass a day to each teammate. False when today's has already gone. */
function pass(draft: Draft, me: PlayerRow, to: string, at: Date) {
  check(!me.is_coach, `Účet ${coach.of} hru jen ukazuje. Posílat ${PASS.counts[1]} můžou jen ${byTeam("hráči", "hráčky")}.`, 403);
  check(to !== me.id, `Sobě ${PASS.counts[0]} poslat nejde.`);
  check(draft.players.some(p => p.id === to && isPlaying(p)), byTeam("Tenhle hráč teď v žebříčku není.", "Tahle hráčka teď v žebříčku není."), 404);
  const day = dayOf(at), today = draft.passes.filter(x => x.from_player === me.id && x.day === day);
  if (today.some(x => x.to_player === to)) return false;
  check(today.length < PASSES_PER_DAY, `Dnešních ${PASSES_PER_DAY} ${PASS.counts[2]} je rozdaných. Další můžeš poslat zítra.`, 429);
  draft.passes.push({ id: randomUUID(), from_player: me.id, to_player: to, day, created_at: at.toISOString(), settled_at: null, returned: false });
  return true;
}
export function sendPass(request: NextRequest, form: Form) {
  const to = uuid(form.to);
  return change(request, form, (draft, me, at) => {
    if (loggingAllowed(draft.settings, dayOf(at)))
      check(pass(draft, me, to, at), `Dnešní ${PASS.name} už je odeslaná. Další můžeš poslat zítra.`, 409);
  });
}
export function passBack(request: NextRequest, form: Form) {
  const id = uuid(form.id);
  return change(request, form, (draft, me, at) => {
    if (!loggingAllowed(draft.settings, dayOf(at))) return;
    const waiting = waitsFor(draft, me.id, dayOf(at)), chosen = waiting.find(x => x.id === id);
    check(chosen, `Tahle ${PASS.name} už nečeká.`, 404);
    // One pass back answers all that wait from the same teammate, also when today's pass has already gone.
    pass(draft, me, chosen.from_player, at);
    for (const x of waiting) if (x.from_player === chosen.from_player) Object.assign(x, { settled_at: at.toISOString(), returned: true });
  });
}
/** Puts all waiting passes aside; the senders are not told. */
export const passesSeen = (request: NextRequest, form: Form) => change(request, form, (draft, me, at) => {
  for (const x of draft.passes) if (x.to_player === me.id && !x.settled_at) x.settled_at = at.toISOString();
});
