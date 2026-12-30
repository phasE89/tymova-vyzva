import { randomUUID } from "node:crypto";
import config from "../../vyzva.config";
import { checkPoints } from "../config-check";
import { counted, days as countDays, fmt, points } from "../czech";
import { everyDrill, unknownDrills } from "../drills";
import { challengeLength, goalFor, keepWon, withThresholds } from "../goal";
import { dayOf, loggingAllowed, momentOf, mostPoints, shiftDay } from "../scoring";
import type { LogsPage, Milestone, Settings } from "../types";
import { now } from "./clock";
import { ApiError, check, date, integer, text, uuid, type Form } from "./http";
import { addTraining, afterLast, readAmounts } from "./player";
import { isPlaying, settle, teamPoints, trainingPost } from "./settle";
import { rpc, transact, type Draft, type Team } from "./store";
import { SHIRT } from "@/lib/motif";
import { byTeam, playerCount } from "@/lib/words";

const MILLION = 1_000_000;

/** While goal_auto is on, the goal follows the players, the dates and the points a day from the config. What the team
 *  has already won stays won; `stored` are the rewards before this change. */
function followRoster(draft: Draft, stored: readonly Milestone[]) {
  const { settings: s } = draft, players = draft.players.filter(isPlaying).length;
  if (!s.goal_auto || !players) return;
  const { thresholds, daily_goal_points } = goalFor(players, s.start_date, s.end_date, mostPoints(s), s.milestones.length);
  const kept = keepWon(s.milestones, thresholds, stored, teamPoints(draft));
  draft.settings = { ...s, daily_goal_points, goal_points: kept.at(-1)!, milestones: withThresholds(s.milestones, kept) };
}

/** A reward keeps its id: by it the feed knows which one it has already announced. */
function readMilestones(value: unknown, stored: readonly Milestone[]): Milestone[] {
  const free = new Set(stored.map(m => m.id));
  check(Array.isArray(value) && value.length >= 1 && value.length <= 5, "Nastav jednu až pět odměn.");
  return value.map((m: Partial<Milestone> | null, i) => ({
    id: m?.id && free.delete(m.id) ? m.id : randomUUID(), points: integer(m?.points, 1, 10 * MILLION, `Body za ${i + 1}. odměnu`),
    title: text(m?.title, 100, `Název ${i + 1}. odměny`), description: text(m?.description, 250, `Popis ${i + 1}. odměny`),
  }));
}
function readSettings(old: Settings, form: Form): Settings {
  const s = { ...old };
  if ("team_name" in form) s.team_name = text(form.team_name, 100, "Tým");
  if ("start_date" in form) s.start_date = date(form.start_date);
  if ("end_date" in form) s.end_date = date(form.end_date);
  const length = challengeLength(s.start_date, s.end_date);
  check(length >= 1 && length <= 366, "Poslední den musí být po prvním a výzva může trvat nejvýš rok.");
  for (const [key, label] of [["daily_point_cap", "Bodů za den nejvýš"], ["streak_min_points", "Body pro sérii"],
    ["daily_goal_points", "Denní cíl"], ["goal_points", "Celkový cíl"]] as const) {
    if (key in form) s[key] = integer(form[key], 1, 10 * MILLION, label);
  }
  if ("drill_caps" in form) {
    const caps = (form.drill_caps ?? {}) as Settings["drill_caps"];
    check(typeof caps === "object" && Object.keys(caps).every(key => everyDrill.some(d => d.key === key)), "Tenhle cvik do výzvy nepatří.");
    // The caps of drills that are not in the form stay, also those of the retired ones.
    s.drill_caps = { ...s.drill_caps, ...caps };
  }
  if (["drill_caps", "daily_point_cap", "streak_min_points"].some(key => key in form)) {
    const caps = Object.fromEntries(everyDrill.map(d => [d.key, s.drill_caps[d.key] ?? d.dailyCap]));
    const [wrong] = checkPoints({ drills: everyDrill, caps, dayCap: s.daily_point_cap, streak: s.streak_min_points },
      { dayCap: "„Bodů za den nejvýš“", streak: "„Bodů pro sérii“", cap: d => `Strop cviku ${d.name}` });
    check(!wrong, wrong);
  }
  for (const key of ["goal_auto", "allow_logging_outside_window"] as const) {
    if (!(key in form)) continue;
    check(typeof form[key] === "boolean", "Neplatné nastavení přepínače.");
    s[key] = form[key];
  }
  if ("milestones" in form) s.milestones = readMilestones(form.milestones, old.milestones);
  return s;
}

/** What the coach should know before he saves; nothing when it is all right. */
function doubts(draft: Draft, old: Settings, form: Form) {
  const { settings: s } = draft, found: string[] = [], coach = draft.players.find(p => p.is_coach)?.id;
  const outside = ({ start_date, end_date }: Settings) =>
    draft.training_logs.filter(l => l.player_id !== coach && (l.log_date < start_date || l.log_date > end_date)).length;
  const left = outside(s);
  if (left > outside(old)) found.push(`Mimo nový termín ${left >= 2 && left <= 4 ? "zůstanou" : "zůstane"} ${counted(left, "zapsaný trénink", "zapsané tréninky", "zapsaných tréninků")}. `
    + "Jejich body se týmu počítají dál, dokud je v části Tréninky nesmažeš.");
  const players = draft.players.filter(isPlaying).length, length = challengeLength(s.start_date, s.end_date), day = players * mostPoints(s);
  const team = `${playerCount(players)} ${players >= 2 && players <= 4 ? "získají" : "získá"} nejvýš`;
  if (players && ["goal_auto", "goal_points", "daily_goal_points", "start_date", "end_date", "drill_caps", "daily_point_cap"].some(key => key in form)) {
    if (s.goal_points > day * length) found.push(`Cíl ${points(s.goal_points)} nejde splnit: ${team} ${fmt(day * length)} za ${countDays(length)}.`);
    if (s.daily_goal_points > day) found.push(`Denní cíl ${points(s.daily_goal_points)} nejde splnit: ${team} ${fmt(day)} za den.`);
  }
  return found;
}
/** Takes only the fields the coach changed, so a page open for a long time brings nothing old back. */
export function saveSettings(form: Form) {
  const at = now();
  return transact(null, (draft, before) => {
    draft.settings = readSettings(draft.settings, form);
    followRoster(draft, before.settings.milestones);
    // The last reward is the goal itself.
    const s = draft.settings, last = s.milestones.length - 1;
    s.milestones = withThresholds(s.milestones, s.milestones.map((m, i) => i === last ? s.goal_points : m.points));
    check(s.milestones.every((m, i) => !i || m.points > s.milestones[i - 1].points), "Body za odměny musí postupně růst a poslední je celkový cíl.");
    const found = form.confirm === true ? [] : doubts(draft, before.settings, form);
    if (found.length) throw new ApiError(409, found.join(" ") + " Uložit i\u00a0tak?", "confirm");
    settle(draft, before, at);
    return { ok: true };
  });
}

export function savePlayer(form: Form) {
  const id = form.id == null ? randomUUID() : uuid(form.id), at = now();
  return transact(id, (draft, before) => {
    const player = form.id == null ? null : draft.players.find(p => p.id === id && !p.is_coach);
    check(player !== undefined, byTeam("Hráč na soupisce není.", "Hráčka na soupisce není."), 404);
    const name = text(form.name ?? player?.name, 40, "Jméno"), jersey_number = integer(form.jersey_number ?? player?.jersey_number, 1, 999, SHIRT.number);
    const is_active = form.is_active ?? player?.is_active ?? true;
    check(typeof is_active === "boolean", byTeam("Neplatný stav hráče.", "Neplatný stav hráčky."));
    const holder = draft.players.find(p => p.id !== id && p.jersey_number === jersey_number);
    check(!holder, `Číslo ${jersey_number} už má ${holder?.name}${holder?.is_active ? "" : byTeam(" (skrytý hráč)", " (skrytá hráčka)")}.`, 409);
    if (player) Object.assign(player, { name, jersey_number, is_active });
    else draft.players.push({
      id, name, jersey_number, is_active, pin_hash: null, avatar: null, worn_badge: null, deeds: {}, is_coach: false, created_at: at.toISOString(),
    });
    followRoster(draft, before.settings.milestones);
    settle(draft, before, at);
    return { ok: true };
  });
}
/** The player chooses a new PIN at the next sign-in; the old one stops working everywhere at once. */
export function resetPin(form: Form) {
  const id = uuid(form.id);
  return transact(id, draft => {
    const player = draft.players.find(p => p.id === id && !p.is_coach);
    check(player, byTeam("Hráč na soupisce není.", "Hráčka na soupisce není."), 404);
    player.pin_hash = null;
    return { ok: true };
  });
}

/** The newest trainings of everybody, or those of one player or one day. */
const LOGS = 200;
export const readLogs = (player: string | null, day: string | null) =>
  rpc<LogsPage>("challenge_logs", { player: player && uuid(player), day: day && date(day), most: LOGS });

/** Where a training entered for `day` stands in the feed: today now, earlier days in the late afternoon of the team's
 *  time zone, everybody at another minute, after the player's other trainings of that day and never in the future. */
function standsAt(draft: Draft, id: string, day: string, received: Date) {
  if (day === dayOf(received)) return afterLast(draft, received);
  const usual = momentOf(day, "17:00").getTime() + parseInt(id.slice(0, 4), 16) % 90 * 60000;
  const others = draft.training_logs.filter(l => l.log_date === day && l.id !== id).map(l => Date.parse(l.created_at) + 60000);
  return new Date(Math.min(Math.max(usual, ...others), +momentOf(shiftDay(day, 1), "00:00") - 1, +received));
}
/** Adds a training for any day of the challenge so far (`create`, with an id made by the form: sent twice, it is stored
 *  once and the second numbers win), corrects one, or deletes one. */
export function saveLog(form: Form) {
  const id = uuid(form.id), player_id = uuid(form.player_id), received = now(), today = dayOf(received);
  return transact(player_id, (draft, before) => {
    const player = draft.players.find(p => p.id === player_id), log = draft.training_logs.find(l => l.id === id);
    check(player, byTeam("Hráč na soupisce není.", "Hráčka na soupisce není."), 404);
    let at = received;
    if (form.delete === true) {
      check(log, "Tenhle trénink už v historii není.", 404);
      draft.training_logs = draft.training_logs.filter(l => l !== log);
    } else {
      check(log || form.create === true, "Tenhle trénink už v historii není.", 404);
      const [lost] = unknownDrills(log?.amounts ?? {});
      check(!lost, `V tomhle tréninku je cvik „${lost}“, který v nastavení hry chybí. Vrať ho do vyzva.config.ts s retired: true, pak půjde upravit.`, 409);
      // A page opened before a drill was retired may still offer it.
      const amounts = readAmounts(form.amounts, everyDrill.filter(d => !d.retired || (log?.amounts[d.key] ?? 0) > 0)), day = date(form.log_date ?? log?.log_date);
      check(day <= today, "Trénink nejde zapsat dopředu.");
      check(day === log?.log_date || loggingAllowed(draft.settings, day), "Tenhle den do výzvy nepatří.");
      if (day !== log?.log_date) at = standsAt(draft, id, day, received);
      if (!log) addTraining(draft, { id, player_id, amounts, log_date: day, created_at: at.toISOString() }, player);
      else {
        // Its post goes to the other day with it.
        if (day !== log.log_date) draft.feed_events.push(trainingPost(Object.assign(log, { created_at: at.toISOString() })));
        Object.assign(log, { amounts, log_date: day });
      }
    }
    settle(draft, before, at);
    return { ok: true };
  });
}

/** The clean start. Only before the first day: later it would throw away the children's work. */
export async function prestart(form: Form) {
  check(form.confirm === "START", "Pro vyčištění napiš přesně START.");
  const today = dayOf(now()), { settings, revision } = await rpc<Team>("challenge_players");
  check(today < settings.start_date, "Výzva už běží, vyčistit ji nejde. Když chceš opravdu začít znovu, nejdřív posuň první den.", 409);
  // The database checks both once more while nobody else can write.
  check(await rpc<boolean>("challenge_clear", { expected_revision: revision, today }), "Mezitím se ve hře něco změnilo, nic se nesmazalo. Zkontroluj první den a tréninky a zkus to znovu.", 409);
  return { ok: true };
}
export const exportName = () => config.team.normalize("NFD").replace(/[^\w ]/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ".csv";
