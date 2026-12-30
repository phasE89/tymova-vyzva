// Reads vyzva.config.ts the way a careful friend would: what is wrong and what to change it to. Used by
// scripts/priprav-databazi.mjs; the points of a day (checkPoints) are checked by the same rules in /admin.
import type { ChallengeConfig, DrillConfig } from "./config-types";
import { bestDay, challengeLength, drillsBest, goalFor } from "./goal.ts";
import { FOOTBALL } from "./motif.ts";
import { sceneName, scenes } from "./sceny.ts";
import { ROLES } from "./words.ts";
import type { Amounts } from "./types";

export interface ConfigCheck { errors: string[]; notes: string[] }

const isDay = (day: string) => {
  const at = new Date(day + "T12:00:00Z");
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(+at) && at.toISOString().slice(0, 10) === day;
};
const shift = (day: string, n: number) => new Date(Date.parse(day + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const MOST = 100_000;
const isCount = (n: unknown, most = MOST) => Number.isInteger(n) && (n as number) > 0 && (n as number) <= most;
/** "Švihadlo přes nohu" → "svihadlopresnohu" */
const plain = (name: string) => name.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "").slice(0, 30) || "cvik";
/** WCAG contrast of two "#rrggbb" colours, 1 to 21. */
export function contrast(a: string, b: string) {
  const light = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [dark, bright] = [light(a), light(b)].sort((x, y) => x - y);
  return (bright + 0.05) / (dark + 0.05);
}
/** The codes of the game's own badges (lib/badges.ts). */
export const OWN_CODE = /^(first_log|all_drills|first_day|last_day|weekend|avatar|pass_back|(pass|cheer|streak|full_day|points|drill_[a-z]+)_\d|secret_\w+)$/;
const repeated = (values: readonly string[]) => values.filter((value, i) => values.indexOf(value) !== i);

/** The numbers a day of the game is counted from, and what the reader calls them. */
export interface DayRules { drills: readonly DrillConfig[]; caps: Amounts; dayCap: number; streak: number }
export interface DayNames { dayCap: string; streak: string; cap: (drill: DrillConfig) => string }
/** Whole numbers the database takes, and nothing the players could never reach. */
export function checkPoints({ drills, caps, dayCap, streak }: DayRules, names: DayNames): string[] {
  const errors: string[] = [], must = (ok: boolean, message: string) => { if (!ok) errors.push(message); return ok; };
  const whole = (name: string, n: unknown) => must(isCount(n), `${name} je ${n}. Napiš celé číslo od 1 do ${MOST}.`);
  for (const d of drills) {
    const cap = caps[d.key], name = names.cap(d);
    if (d.retired || !whole(name, cap)) continue;
    must(cap >= d.per, `${name} je jen ${cap}, body ale dává každých ${d.per}. Nastav aspoň ${d.per}, líp ${d.per * 10}.`);
    must(cap <= d.maxPerDay, `${name} je ${cap}, to je víc, než kolik jde za den zapsat. Nastav nejvýš ${d.maxPerDay}.`);
    must(d.unit !== "seconds" || cap < d.per || cap % d.per === 0, `${name} je ${cap}. Body jsou za každých ${d.per} vteřin, nastav proto ${Math.max(1, Math.round(cap / d.per)) * d.per}.`);
  }
  if (!whole(names.dayCap, dayCap) || !whole(names.streak, streak) || errors.length) return errors;
  const best = drillsBest(drills, caps);
  must(best >= dayCap, `Kdo splní stropy všech cviků, má jen ${best} bodů za den, ale ${names.dayCap} je ${dayCap}. `
    + `Na plný den by nikdo nedosáhl: nastav ${names.dayCap} nejvýš na ${best}, nebo zvyš stropy cviků.`);
  must(streak <= Math.min(best, dayCap), `${names.streak} je ${streak}, za den jde ale získat nejvýš ${Math.min(best, dayCap)}. Nastav zhruba třetinu: ${Math.max(1, Math.round(Math.min(best, dayCap) / 3))}.`);
  return errors;
}

/** Words about boys in the texts of a girls' team, and about a coach where a woman or somebody else leads. */
const BOYS = /(?<!\p{L})(?:(?:spolu)?hráč(?!k|ek)\p{L}*|klu[ck]\p{L}*|(?:dokáza|zvlád|splni|vybojova|získa)li(?!\p{L}))/giu;
const HE_COACH = /(?<!\p{L})trenér(?:a|ovi|em)?(?!\p{L})/giu, ANY_COACH = /(?<!\p{L})trené\p{L}*/giu;

/** `teams`: for how many players the goal is counted in the notes. */
export function checkConfig(c: ChallengeConfig, teams: readonly number[] = c.players ? [c.players] : [10, 15, 20, 25]): ConfigCheck {
  const errors: string[] = [], notes: string[] = [];
  const must = (ok: boolean, message: string) => { if (!ok) errors.push(message); };

  must(c.team.trim().length >= 1 && c.team.length <= 100, `team má ${c.team.length} znaků. Název týmu musí mít 1 až 100.`);

  must(c.players === undefined || Number.isInteger(c.players) && c.players >= 1 && c.players <= 999, `players je ${c.players}. Napiš počet dětí v týmu, třeba 14.`);

  // ---- Dates ----
  for (const key of ["start", "end"] as const) must(isDay(c[key]), `${key} je „${c[key]}“. Napiš skutečné datum ve tvaru RRRR-MM-DD, třeba "2027-01-04".`);
  const datesOk = isDay(c.start) && isDay(c.end), length = datesOk ? challengeLength(c.start, c.end) : 0;
  if (datesOk) {
    must(length >= 1, `Výzva končí (${c.end}) dřív, než začne (${c.start}). Nastav end na pozdější den, třeba "${shift(c.start, 20)}" (tři týdny).`);
    must(length <= 366, `Výzva trvá ${length} dní, nejvýš může trvat 366. Nastav end nejpozději na "${shift(c.start, 365)}".`);
    if (length >= 1 && length < 7) notes.push(`Výzva trvá jen ${length} dní. Aby měly série smysl, nastav end aspoň na "${shift(c.start, 6)}".`);
    if (length > 42) notes.push(`Výzva trvá ${length} dní. Dětem obvykle vydrží nadšení tři až čtyři týdny, třeba do "${shift(c.start, 27)}".`);
  }
  try { new Intl.DateTimeFormat("cs", { timeZone: c.timezone || "?" }); }
  catch { errors.push(`Časové pásmo „${c.timezone}“ neexistuje. Pro Česko i Slovensko nastav timezone na "Europe/Prague".`); }
  for (const [name, color] of Object.entries(c.colors))
    must(/^#[0-9a-f]{6}$/i.test(color), `Barva colors.${name} je „${color}“. Napiš ji jako # a šest znaků, třeba "#1f5fa8".`);
  // All text in the app stands on one of these two pairs; `club` never carries text except the shirt number.
  const { clubDark, paper, accent } = c.colors;
  if (Object.values(c.colors).every(color => /^#[0-9a-f]{6}$/i.test(color))) {
    must(contrast(clubDark, paper) >= 7, `Text na papíru by se špatně četl: colors.clubDark ${clubDark} a colors.paper ${paper} jsou si moc blízké. Ztmav clubDark (třeba na odstín blízký černé), nebo zesvětli paper, třeba na "#f7f2e7".`);
    must(contrast(clubDark, accent) >= 4.5, `Písmo na zvýrazněných tlačítkách by se špatně četlo: zesvětli colors.accent ${accent}, nebo ztmav colors.clubDark ${clubDark}.`);
  }

  must((c.coach.role ?? "trener") in ROLES, `coach.role je „${c.coach.role}“. Napiš "trener", "vedouci" nebo "ucitel", nebo řádek vynech.`);

  // ---- Who the texts speak to and about ----
  const texts = [c.about, c.coach.hello, c.coach.sign, c.party.headline, ...c.party.message, c.party.prize?.title, c.party.prize?.text,
    ...c.milestones.flatMap(m => [m.title, m.description]), ...c.dayBadges.flatMap(b => [b.title, b.description])].join("\n");
  const said = (words: RegExp) => [...new Set(texts.match(words) ?? [])].map(word => `„${word}“`).join(", ");
  const boys = c.girls ? said(BOYS) : "", leader = c.coach.role && c.coach.role !== "trener" ? said(ANY_COACH) : c.coach.woman ? said(HE_COACH) : "";
  if (boys) notes.push(`Tým je dívčí, ale v textech je ${boys}. Přepiš je pro holky, třeba „Dokázaly jste to!“.`);
  if (leader) notes.push(`Hru vede ${ROLES[c.coach.role ?? "trener"]?.[c.coach.woman ? 1 : 0][0]}, ale v textech je ${leader}. Uprav je.`);

  // ---- Motif and scene ----
  const places = Object.keys(scenes).map(name => `"${name}"`).join(", ").replace(/, ([^,]*)$/, " nebo $1");
  must(["fotbal", "hvezda"].includes(c.motif), `motif je „${c.motif}“. Napiš "fotbal", nebo "hvezda" (pro florbal, atletiku, školní třídu).`);
  must(sceneName(c) in scenes, `scene je „${c.scene}“, takové místo hra nemá. Napiš ${places}, nebo řádek vynech.`);
  if (c.motif === "hvezda") {
    must(!scenes[sceneName(c)]?.football, `Motiv hvezda je pro týmy bez fotbalu, ale scene "${c.scene}" je fotbalové hřiště s míčem. Napiš "telocvicna" nebo "draha", nebo řádek vynech. Pro fotbal nastav motif na "fotbal".`);
    must(!c.reactions.some(([glyph]) => glyph === "⚽"), `Motiv hvezda je bez fotbalu, ale v reactions je ⚽. Dej místo něj třeba ["⭐", "hvězda"].`);
    for (const b of c.dayBadges) must(!FOOTBALL.includes(b.art ?? ""), `Motiv hvezda je bez fotbalu, ale odznak „${b.title}“ má art "${b.art}" s fotbalovým míčem. Vyber jiný, třeba "hvezda".`);
  }

  // ---- Drills ----
  const played = c.drills.filter(d => !d.retired).length;
  must(played >= 2 && played <= 5, `Cviků je ${played}. Nech v drills dva až pět, nejlíp tři.`);
  for (const key of repeated(c.drills.map(d => d.key))) errors.push(`Dva cviky mají stejný key „${key}“. Dej každému jiný.`);
  for (const d of c.drills) checkDrill(d, must);
  const caps = Object.fromEntries(c.drills.map(d => [d.key, d.dailyCap]));
  errors.push(...checkPoints({ drills: c.drills, caps, dayCap: c.dailyPointCap, streak: c.streakMin },
    { dayCap: "dailyPointCap", streak: "streakMin", cap: d => `dailyCap u cviku „${d.name}“` }));

  // ---- Goal and rewards ----
  const best = bestDay(c.drills, caps, c.dailyPointCap), share = Math.max(1, Math.round(best * 0.4));
  const goalOk = isCount(c.goalPerPlayerDay) && c.goalPerPlayerDay <= best;
  must(goalOk, `goalPerPlayerDay je ${c.goalPerPlayerDay}, za den jde získat nejvýš ${best}. Nastav celé číslo, zhruba 40 % stropu: ${share}.`);
  if (goalOk && c.goalPerPlayerDay > best * 0.6)
    notes.push(`goalPerPlayerDay ${c.goalPerPlayerDay} je přes 60 % denního stropu. Každý den necvičí všichni, takže to tým nejspíš nesplní. Vyzkoušených je 40 %: ${share}.`);
  must(c.milestones.length >= 1 && c.milestones.length <= 5, `Odměn (milestones) je ${c.milestones.length}. Nech jednu až pět, nejlíp tři.`);
  c.milestones.forEach((m, i) => {
    const before = c.milestones[i - 1]?.points ?? 0;
    if (!isCount(m.points, MOST * 100)) return must(false, `Odměna „${m.title}“ je za ${m.points} bodů. Napiš celé číslo od 1.`);
    must(m.points > before, `Odměna „${m.title}“ je za ${m.points} bodů, předchozí za ${before}. Seřaď odměny od nejmenší a dej téhle víc než ${before}.`);
  });

  if (!errors.length && played > 2) {
    const given = c.drills.filter(d => !d.retired).map(d => ({ d, best: drillsBest([d], caps) })).sort((a, b) => a.best - b.best), [x, y] = given;
    const short = given.filter(({ best: own }) => drillsBest(c.drills, caps) - own < c.dailyPointCap);
    if (!short.length && x.best + y.best < c.dailyPointCap) notes.push(`Kdo dělá jen cviky „${x.d.name}“ a „${y.d.name}“, má nejvýš ${x.best + y.best} z ${c.dailyPointCap} bodů za den. Jestli mají na plný den stačit kterékoli dva cviky, zvyš jim body nebo stropy.`);
    for (const { d, best: own } of short) notes.push(`Bez cviku „${d.name}“ nejde splnit plný den: ostatní dají jen ${drillsBest(c.drills, caps) - own} z ${c.dailyPointCap} bodů. Kdo ho doma dělat nemůže, na plný den nedosáhne. Zvyš ostatním body nebo stropy, nebo sniž dailyPointCap.`);
  }

  // ---- Badges, reactions ----
  for (const code of repeated(c.dayBadges.map(b => b.code))) errors.push(`Dva odznaky v dayBadges mají stejný code „${code}“. Dej každému jiný.`);
  const dates = new Set(Array.from({ length: Math.min(length, 366) }, (_, i) => shift(c.start, i).slice(5)));
  for (const b of c.dayBadges) {
    must(/^[a-z][a-z0-9_]{0,40}$/.test(b.code), `Odznak „${b.title}“ má code „${b.code}“. Použij jen malá písmena bez háčků, číslice a podtržítko, třeba "${plain(b.title)}".`);
    must(!OWN_CODE.test(b.code), `Odznak „${b.title}“ má code „${b.code}“, ten už má jiný odznak hry. Dej mu vlastní, třeba "den_${b.code}".`);
    must(/^\d{2}-\d{2}$/.test(b.day), `Odznak „${b.title}“ má day „${b.day}“. Napiš měsíc a den ve tvaru MM-DD, třeba "01-14" pro 14. ledna.`);
    if (length && !dates.has(b.day)) notes.push(`Odznak „${b.title}“ je za ${b.day}, to do výzvy nespadá a v albu nebude. Změň mu day, nebo ho vyřaď.`);
  }
  must(c.reactions.length >= 1, `V reactions není žádná reakce. Přidej aspoň jednu, třeba ["👏", "potlesk"].`);
  for (const emoji of repeated(c.reactions.map(([glyph]) => glyph))) errors.push(`Reakce ${emoji} je v reactions dvakrát. Jednu vyřaď.`);

  if (!errors.length) for (const players of teams) {
    const goal = goalFor(players, c.start, c.end, best, c.milestones.length, c);
    notes.push(`S ${players} ${c.girls ? "hráčkami" : "hráči"} bude cíl ${goal.goal_points} bodů (${goal.daily_goal_points} za den) a odměny za ${goal.thresholds.join(", ")}.`);
  }
  return { errors, notes };
}

function checkDrill(d: DrillConfig, must: (ok: boolean, message: string) => void) {
  const who = `Cvik „${d.name}“`;
  must(/^[a-z]{1,30}$/.test(d.key), `${who} má key „${d.key}“. Použij jen malá písmena bez háčků a mezer, třeba "${plain(d.name)}".`);
  for (const key of ["points", "per", "maxPerLog", "maxPerDay"] as const) must(isCount(d[key]), `${who} má ${key} ${d[key]}. Napiš celé číslo od 1 do ${MOST}.`);
  must(d.maxPerLog >= d.per, `${who}: body dává každých ${d.per}, ale do jednoho zápisu se vejde jen ${d.maxPerLog}. Zvyš maxPerLog aspoň na ${d.per}.`);
  must(d.unit !== "seconds" || d.maxPerLog % d.per === 0 || d.maxPerLog < d.per, `${who} má maxPerLog ${d.maxPerLog}. Čas se zapisuje po ${d.per} vteřinách, nastav proto ${Math.round(d.maxPerLog / d.per) * d.per}.`);
  must(d.maxPerLog <= d.maxPerDay, `${who}: maxPerLog ${d.maxPerLog} je víc než maxPerDay ${d.maxPerDay}. Zvyš maxPerDay aspoň na ${d.maxPerLog}.`);
  must(d.ladder.every(n => isCount(n, MOST * 10)) && d.ladder[0] < d.ladder[1] && d.ladder[1] < d.ladder[2], `${who} má ladder ${d.ladder.join(", ")}. Tři celá čísla musí růst, třeba ${d.dailyCap}, ${d.dailyCap * 4}, ${d.dailyCap * 10}.`);
}
