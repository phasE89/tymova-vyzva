import config from "../vyzva.config";
import { counted, days, fmt, inDays, points } from "./czech";
import { asked, clock, drills, everyDrill } from "./drills";
import { challengeLength, mostADay, startSettings } from "./goal";
import { PASSES_PER_DAY } from "./limits";
import { byMotif, FEED, PASS, patch, scene } from "./motif";
import { scenes } from "./sceny";
import { challengeDates, drillCap, fullDayPoints, playerStats, shiftDay } from "./scoring";
import type { BadgeProgress, PlayerState, PlayerStats, Settings } from "./types";
import { byTeam } from "./words.ts";

/** Everything a badge may depend on. */
export interface BadgeFacts {
  stats: PlayerStats; avatar: boolean; cheers: number; sent: number; returned: number; deeds: Record<string, string>;
}
export interface Badge {
  code: string; title: string; description: string; art: string; page: BadgeProgress["page"];
  target: number; value: (f: BadgeFacts) => number; step?: 1 | 2 | 3; secret?: true;
  /** Of a drill that is no longer played or of a scene the team does not have now: only who has it sees it. */
  retired?: true;
}

// A short challenge must not have badges nobody can win: the top step of a family is at most 85 % of what
// a player can reach, and the lower steps shrink with it. Targets only shrink, never grow.
const REACH = 0.85;
/** `max`: what a player can reach. `grains`: the targets are multiples of the first one all steps have room for.
 *  Where even three small steps do not fit under `max`, the higher ones are left out. */
export function fitSteps(steps: readonly number[], max: number, grains: readonly number[] = [1], least = 1): number[] {
  const top = steps[steps.length - 1];
  if (top <= max * REACH) return [...steps];
  const grain = grains.find(g => g * steps.length <= max) ?? grains[grains.length - 1];
  const fitted = steps.map(step => Math.max(least, grain, Math.round(step * max * REACH / top / grain) * grain));
  for (let i = 1; i < fitted.length; i++) fitted[i] = Math.max(fitted[i], fitted[i - 1] + grain);
  return fitted.filter((step, i) => step <= max && step > (fitted[i - 1] ?? 0));
}

type Common = Pick<Badge, "art" | "page" | "value" | "retired">;
/** Three steps of one thing (fewer when the targets are fewer): codes name_1, name_2, name_3. */
function ladder(name: string, titles: readonly string[], targets: readonly number[], text: (n: number) => string, common: Common): Badge[] {
  return targets.map((target, i) => ({
    ...common, code: `${name}_${i + 1}`, title: titles[i], description: text(target), target,
    ...(titles.length > 1 ? { step: (i + 1) as 1 | 2 | 3 } : {}),
  }));
}
const once = (code: string, title: string, description: string, common: Common): Badge => ({ code, title, description, target: 1, ...common });

const ALL_DRILLS = ["", "svůj cvik", "oba cviky", "všechny tři cviky", "všechny čtyři cviky", "všech pět cviků"];
const isWeekendPair = (day: string, has: (day: string) => boolean) =>
  new Date(day + "T12:00:00Z").getUTCDay() === 6 && has(day) && has(shiftDay(day, 1));

/** All badges of the game with their targets. `mates`: teammates a player can pass to. */
export function badgeList(s: Settings, mates: number): Badge[] {
  const length = challengeLength(s.start_date, s.end_date) || 1;
  const dates = challengeDates(s), full = fullDayPoints(s);
  const list: Badge[] = [
    once("first_log", byMotif("První výkop", "První krok"), "Zapiš svůj první trénink.", { art: "pistalka", page: "cviky", value: f => f.stats.active_days }),
    once("all_drills", "Celá sestava", `Dej si v jednom dni ${ALL_DRILLS[drills.length]}.`, {
      art: "vsechny-cviky", page: "cviky",
      value: f => Number(Object.values(f.stats.days).some(day => drills.every(d => day.amounts[d.key] > 0))),
    }),
    ...everyDrill.flatMap(d => ladder("drill_" + d.key, d.ladderTitles,
      fitSteps(d.ladder, mostADay(d, drillCap(s, d.key)) * length, d.unit === "seconds" ? [60, d.per] : [10, 5, 1]),
      n => d.unit === "seconds" ? `${d.name}: nasbírej celkem ${clock(n)}.` : `Zvládni celkem ${asked(d, n)}.`,
      { art: d.art, page: "cviky", value: f => f.stats.amounts[d.key], ...(d.retired ? { retired: true as const } : {}) })),
    ...ladder("streak", ["Rozjetý motor", "Železný týden", "Nezastavitelný stroj"], fitSteps([3, 7, 14], length, [1], 2),
      n => `Získej aspoň ${points(s.streak_min_points)} denně ${days(n)} v řadě.`,
      { art: "serie", page: "vydrz", value: f => f.stats.longest_streak }),
    ...ladder("full_day", ["Plný plyn", "Motor týmu", "Nádrž bez dna"], fitSteps([1, 5, 10], length),
      n => n === 1 ? `Získej za den ${points(full)}.` : `Získej za den ${points(full)}, a to ${inDays(n)}.`,
      { art: "plny-den", page: "vydrz", value: f => f.stats.full_days }),
    ...ladder("points", ["Platná posila", "Opora týmu", "Legenda výzvy"], fitSteps([500, 1500, 3000], full * length, [100, 50, 10, 5, 1]),
      n => `Přispěj týmu ${fmt(n)} ${n === 1 ? "bodem" : "body"}.`, { art: "body", page: "vydrz", value: f => f.stats.points }),
    once("first_day", "Od první minuty", "Zapiš trénink hned první den výzvy.", { art: "prvni-den", page: "vydrz", value: f => Number(s.start_date in f.stats.days) }),
    once("last_day", byMotif("Závěrečný hvizd", "Cílová páska"), "Zapiš trénink poslední den výzvy.", { art: "posledni-den", page: "vydrz", value: f => Number(s.end_date in f.stats.days) }),
  ];
  if (dates.some(day => isWeekendPair(day, d => dates.includes(d)))) {
    list.push(once("weekend", byMotif("Víkendová liga", "Víkendová dvojka"), "Zacvič si v sobotu a hned další den v neděli.", {
      art: "vikend", page: "vydrz", value: f => Number(Object.keys(f.stats.days).some(day => isWeekendPair(day, d => d in f.stats.days))),
    }));
  }
  for (const b of config.dayBadges) {
    if (!dates.some(day => day.endsWith(b.day))) continue;
    list.push(once(b.code, b.title, b.description, {
      art: b.art ?? "zapisnik", page: "vydrz", value: f => Number(Object.keys(f.stats.days).some(day => day.endsWith(b.day))),
    }));
  }
  list.push(
    once("avatar", "Nová tvář", "Vyber si v profilu obrázek.", { art: "spoluhraci", page: "tym", value: f => Number(f.avatar) }),
    ...ladder("cheer", ["První potlesk", byMotif("Hlas z kotle", "Hlasitá podpora")], [1, 10],
      n => n === 1 ? `Povzbuď někoho ${FEED.on}: přidej k příspěvku reakci.` : `Povzbuď tým u ${n} různých příspěvků ${FEED.on}.`,
      { art: "palec", page: "tym", value: f => f.cheers }),
  );
  if (config.features.passes && mates > 0) list.push(
    ...ladder("pass", byMotif(["Rychlá narážečka", "Na jeden dotek", "Tiki-taka"], ["Podaná ruka", "Rozdávám radost", "Duše týmu"]), fitSteps([1, 10, 25], Math.min(mates, PASSES_PER_DAY) * length),
      n => n === 1 ? `Otevři v Žebříčku kartu ${byTeam("spoluhráče", "spoluhráčky")} a klepni na ${PASS.send}.` : `Pošli ${byTeam("spoluhráčům", "spoluhráčkám")} celkem ${counted(n, ...PASS.counts)}.`,
      { art: "prihravky", page: "tym", value: f => f.sent }),
    once("pass_back", "Souhra", byMotif(`Vrať přihrávku ${byTeam("spoluhráči, který ti ji poslal", "spoluhráčce, která ti ji poslala")}.`, `Dostaneš hvězdu? Pošli taky jednu ${byTeam("tomu, kdo ji poslal", "té, která ji poslala")}.`), { art: "souhra", page: "tym", value: f => f.returned }),
  );
  // The finds of the other places stay known: a change of the scene in a running game takes nobody's badge.
  const finds = new Map(Object.values(scenes).flatMap(place => place.secrets).map(x => [x.id, x]));
  for (const x of finds.values()) list.push({
    ...once("secret_" + x.id, x.title, x.hint, { art: x.art, page: "tajne", value: f => Number(x.id in f.deeds) }), secret: true,
    ...(config.features.scene && scene.secrets.includes(x) ? {} : { retired: true as const }),
  });
  return list.map(b => ({ ...b, art: patch(b.art) }));
}

/** The whole album of the signed-in player, page by page. */
export function albumBadges(state: PlayerState): BadgeProgress[] {
  const held = new Set(state.badges.map(b => b.code));
  const mates = state.rankings.filter(p => p.id !== state.me.id).length;
  const facts: BadgeFacts = {
    stats: playerStats(state.logs, state.settings, state.today), avatar: !!state.me.avatar, cheers: state.cheers,
    sent: state.passes?.sent ?? 0, returned: state.passes?.returned ?? 0, deeds: state.deeds,
  };
  return badgeList(state.settings, mates).filter(b => !b.retired || held.has(b.code)).map(({ value, secret, retired, ...b }) => {
    const unlocked = held.has(b.code);
    // The server awards; a target already met shows as won only once its row is there.
    return { ...b, title: secret && !unlocked ? "Tajný odznak" : b.title, unlocked, value: unlocked ? b.target : Math.min(value(facts), b.target) };
  });
}

const known = new Map(badgeList({ ...startSettings(), start_date: "2028-01-01", end_date: "2028-12-31" }, 10).map(b => [b.code, b]));
/** Picture and words of a badge outside the album: next to a name, in the feed. A short challenge asks for less (badgeTask). */
export function badgeInfo(code: string) {
  const badge = known.get(code);
  if (!badge) return undefined;
  const { title, description, art, step, secret } = badge;
  return { code, title, description, art, ...(step ? { step } : {}), ...(secret ? { secret } : {}) };
}
/** What this challenge asks for the badge, as the album says it. */
export const badgeTask = (code: string, { settings, rankings, me }: PlayerState) =>
  badgeList(settings, rankings.filter(p => p.id !== me.id).length).find(b => b.code === code)?.description ?? known.get(code)?.description;
