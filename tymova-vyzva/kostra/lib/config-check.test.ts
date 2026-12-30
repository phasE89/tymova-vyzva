import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { databaseSql } from "../scripts/databaze.mjs";
import config from "../scripts/test-config";
import own from "../vyzva.config";
import { catalogue } from "./cviky-katalog";
import { checkConfig } from "./config-check";
import type { ChallengeConfig } from "./config-types";
import { newTeamCode } from "./team-code";

const broken = (change: Partial<ChallengeConfig>) => checkConfig({ ...config, ...change }).errors.join("\n");
const [first, ...others] = config.drills;

describe("nastavení týmu", () => {
  it("vyzva.config.ts je v pořádku", () => expect(checkConfig(own).errors).toEqual([]));
  it("každý cvik z katalogu jde rovnou použít", () => {
    for (const drill of catalogue) expect(broken({ drills: [drill, ...catalogue.filter(d => d.key !== drill.key).slice(0, 2)] })).toBe("");
  });
  it("pohlídá, aby šel text přečíst v jakýchkoli barvách klubu", () => {
    const paint = (club: string, clubDark: string, accent: string) => broken({ colors: { ...config.colors, club, clubDark, accent } });
    expect(paint("#c8102e", "#5e0716", "#f2b632")).toBe("");
    expect(paint("#ffd400", "#1a1a1a", "#ffd400")).toBe("");
    expect(paint("#1f5fa8", "#5f8fc8", "#f2b632")).toMatch(/Ztmav clubDark/);
    expect(paint("#1f5fa8", "#143d6e", "#2f6fb0")).toMatch(/zesvětli colors.accent/);
  });
  it("upozorní na texty pro kluky u dívčího týmu a na trenéra, kde vede někdo jiný", () => {
    const boys: ChallengeConfig = { ...config, party: { headline: "Dokázali jste to!", message: ["Napíše vám trenér."] },
      milestones: [{ points: 4000, title: "Zápas s trenéry", description: "Zahrajeme si zápas." }] };
    const notes = (change: Partial<ChallengeConfig>) => checkConfig({ ...boys, ...change }).notes.join("\n");
    const girls = { headline: "Dokázaly jste to!", message: ["Hráčky, spoluhráček si važte."], prize: undefined };
    expect(notes({})).not.toMatch(/v textech je/);
    expect(notes({ girls: true })).toMatch(/Tým je dívčí, ale v textech je .*„Dokázali“/);
    expect(notes({ girls: true, party: girls, milestones: [{ points: 4000, title: "Zápas", description: "Zahrajeme si zápas." }] })).not.toMatch(/dívčí/);
    expect(notes({ coach: { ...config.coach, woman: true } })).toMatch(/Hru vede trenérka, ale v textech je .*„trenér“/);
    expect(notes({ coach: { ...config.coach, role: "ucitel" } })).toMatch(/Hru vede učitel, ale v textech je .*„trenéry“/);
  });
  it("pozná překlep v motivu a scéně a fotbal tam, kde nemá být", () => {
    const star = { motif: "hvezda", scene: undefined, reactions: [["⭐", "hvězda"]] } as const;
    expect(broken({ scene: "telocvična" as "telocvicna" })).toMatch(/scene je „telocvična“.*Napiš "hriste", "zima", "telocvicna" nebo "draha"/);
    expect(broken({ motif: "florbal" as "hvezda" })).toMatch(/motif je „florbal“.*"hvezda" \(pro florbal/);
    expect(broken(star)).toBe("");
    expect(broken({ ...star, scene: "draha" })).toBe("");
    expect(broken({ scene: "zima" })).toBe("");
    expect(broken({ ...star, scene: "zima" })).toMatch(/scene "zima" je fotbalové hřiště/);
    expect(broken({ ...star, scene: "hriste" })).toMatch(/fotbalové hřiště s míčem\. Napiš "telocvicna" nebo "draha"/);
    expect(broken({ ...star, reactions: [["⚽", "míč"]] })).toMatch(/v reactions je ⚽/);
    expect(broken({ ...star, dayBadges: [{ ...config.dayBadges[0], art: "gol" }] })).toMatch(/art "gol" s fotbalovým míčem/);
  });
  it("řekne, když na plný den nestačí dva nejslabší cviky, a cíl spočítá pro daný počet dětí", () => {
    const notes = (change: Partial<ChallengeConfig>, teams?: number[]) => checkConfig({ ...config, ...change }, teams).notes.join("\n");
    const four = [...config.drills, catalogue.find(d => d.key === "zed")!];
    expect(notes({})).toMatch(/Bez cviku „Nožičky“ nejde splnit plný den: ostatní dají jen 140 z 180/);
    expect(notes({ drills: four })).toMatch(/jen cviky „Plank“ a „Dřepy“, má nejvýš 140 z 180/);
    expect(notes({ drills: four, dailyPointCap: 140 })).not.toMatch(/Kdo dělá jen|Bez cviku/);
    expect(notes({}, [22])).toMatch(/^.*S 22 hráči bude cíl/m);
    expect(notes({}, [22])).not.toMatch(/S 10 hráči/);
    expect(notes({ players: 9 })).toMatch(/^S 9 hráči bude cíl/m);
    expect(notes({ players: 9 })).not.toMatch(/S 10 hráči/);
    expect(broken({ players: 0 })).toMatch(/players je 0/);
    expect(broken({ coach: { ...config.coach, role: "teta" as "vedouci" } })).toMatch(/coach\.role je „teta“/);
  });
  it("pozná špatné datum, cvik, strop i odměny", () => {
    expect(broken({ end: "2020-01-01" })).toMatch(/Nastav end na pozdější den, třeba "2027-01-24"/);
    expect(broken({ start: "4. 1. 2027" })).toMatch(/RRRR-MM-DD/);
    expect(broken({ start: "2027-02-30" })).toMatch(/RRRR-MM-DD/);
    expect(broken({ drills: [{ ...first, key: "nožičky" }, ...others] })).toMatch(/třeba "nozicky"/);
    expect(broken({ drills: [first, first] })).toMatch(/stejný key/);
    expect(broken({ dailyPointCap: 5000, streakMin: 60 })).toMatch(/nastav dailyPointCap nejvýš na 320/);
    expect(broken({ milestones: [...config.milestones].reverse() })).toMatch(/Seřaď odměny/);
    expect(broken({ timezone: "Praha" })).toMatch(/Europe\/Prague/);
  });
  it("pohlídá celá čísla a to, aby šlo všeho dosáhnout i přes limity zápisu", () => {
    const small = (change: object) => broken({ drills: [{ ...first, ...change }, ...others] });
    expect(small({ points: 1.5 })).toMatch(/points 1\.5\. Napiš celé číslo/);
    expect(small({ dailyCap: NaN })).toMatch(/dailyCap u cviku .* je NaN\. Napiš celé číslo/);
    expect(small({ dailyCap: 2 ** 40 })).toMatch(/Napiš celé číslo od 1 do 100000/);
    expect(small({ ladder: [10, 20.5, 30] })).toMatch(/Tři celá čísla/);
    expect(broken({ streakMin: 0.5 })).toMatch(/streakMin je 0\.5\. Napiš celé číslo/);
    expect(broken({ milestones: [{ points: 10.5, title: "Půl", description: "x" }] })).toMatch(/je za 10\.5 bodů\. Napiš celé číslo/);
    // Twenty trainings of five repetitions are the most a day takes, whatever the cap says.
    const slow = config.drills.filter(d => !d.retired).map(d => ({ ...d, points: 1, per: 1, unit: "reps" as const, maxPerLog: 5, maxPerDay: 1000, dailyCap: 500 }));
    expect(broken({ drills: slow, dailyPointCap: 100 * slow.length + 1, streakMin: 1, goalPerPlayerDay: 1 })).toMatch(new RegExp("nejvýš na " + 100 * slow.length));
    expect(broken({ drills: slow, dailyPointCap: 100 * slow.length, streakMin: 1, goalPerPlayerDay: 1 })).toBe("");
  });
  it("nepustí vlastnímu odznaku kód, který hra už používá, a zápis času mimo celé bloky", () => {
    expect(broken({ dayBadges: [{ ...config.dayBadges[0], code: "weekend" }] })).toMatch(/„weekend“, ten už má jiný odznak hry/);
    const plank = config.drills.find(d => d.unit === "seconds")!;
    expect(broken({ drills: config.drills.map(d => d === plank ? { ...d, maxPerLog: plank.per * 3 + 10 } : d) })).toMatch(new RegExp("nastav proto " + plank.per * 3));
    expect(broken({ team: "x".repeat(101) })).toMatch(/1 až 100/);
    expect(broken({ timezone: undefined as unknown as string })).toMatch(/Europe\/Prague/);
  });
  it("cvik na čas má strop po celých blocích a vyřazený cvik se do počtu nepočítá", () => {
    const timed = { ...first, unit: "seconds" as const, per: 30, maxPerLog: 600, maxPerDay: 1800 };
    expect(broken({ drills: [{ ...timed, dailyCap: 100 }, ...others] })).toMatch(/nastav proto 90/);
    expect(broken({ drills: [...config.drills.slice(0, 1), ...others.map(d => ({ ...d, retired: true as const }))] })).toMatch(/Cviků je 1/);
  });
});

describe("rady k nastavení", () => {
  it("řekne, bez kterého cviku nejde splnit plný den", () => {
    const [rope, squats, plank] = ["svihadlo", "drepy", "plank"].map(key => catalogue.find(d => d.key === key)!);
    const notes = (drills: ChallengeConfig["drills"]) => checkConfig({ ...config, drills }).notes.join("\n");
    expect(notes([rope, squats, plank])).not.toMatch(/Bez cviku/);
    expect(notes([rope, squats, { ...plank, dailyCap: 60 }])).toMatch(/Bez cviku „Švihadlo“ nejde splnit plný den/);
  });
  it("body z katalogu dají u každých dvou cviků plný den", () => {
    const worth = catalogue.map(d => d.points * d.dailyCap / d.per).sort((a, b) => a - b);
    expect(worth[0] + worth[1]).toBeGreaterThanOrEqual(180);
  });
});

describe("databáze pro Supabase", () => {
  it("schema.sql hned nahoře řekne, že se vkládá databaze.sql", () => {
    expect(readFileSync("supabase/schema.sql", "utf8").split("\n").slice(0, 3).join("\n")).toMatch(/NEVKLÁDEJ[\s\S]*npm run databaze/);
  });
  it("databaze.sql naopak řekne, že se vkládá, a má v sobě i nastavení", async () => {
    const sql = await databaseSql();
    expect(sql).toMatch(/^-- Vlož celý soubor do Supabase/);
    expect(sql).not.toContain("NEVKLÁDEJ");
    expect(sql).toMatch(/begin;[\s\S]*insert into public\.settings[\s\S]*commit;\n$/);
    expect(await databaseSql({}, "ABC234")).toMatch(/update public\.entrances set team_code = 'ABC234' where id = 1;\n\ncommit;\n$/);
    expect(newTeamCode()).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
  it("databáze vznikne i z řádků ukončených jako ve Windows", async () => {
    const folder = mkdtempSync(join(tmpdir(), "vyzva-"));
    try {
      for (const name of ["lib", "scripts", "supabase", "vyzva.config.ts", "package.json"]) cpSync(name, join(folder, name), { recursive: true });
      writeFileSync(join(folder, "supabase/schema.sql"), readFileSync("supabase/schema.sql", "utf8").replaceAll("\n", "\r\n"));
      const run = spawnSync(process.execPath, ["-e", 'import("./scripts/databaze.mjs").then(async m => process.stdout.write(await m.databaseSql()))'], { cwd: folder, encoding: "utf8" });
      expect(run.stdout.match(/^create table/gm)).toHaveLength(10);
    } finally { rmSync(folder, { recursive: true, force: true }); }
  });
  it("chybějící složku obrázků ohlásí větou", () => {
    const copy = mkdtempSync(join(tmpdir(), "vyzva-"));
    try {
      for (const part of ["scripts", "lib", "vyzva.config.ts"]) cpSync(part, join(copy, part), { recursive: true });
      writeFileSync(join(copy, "package.json"), '{"type":"module"}');
      const { status, stderr } = spawnSync(process.execPath, ["scripts/priprav-databazi.mjs", "--kontrola"], { cwd: copy, encoding: "utf8" });
      expect(stderr).toMatch(/Chybí složka s obrázky public\/art\/nasivky/);
      expect([status, /ENOENT/.test(stderr)]).toEqual([1, false]);
    } finally { rmSync(copy, { recursive: true, force: true }); }
  });
});
