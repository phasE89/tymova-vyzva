import { existsSync, readdirSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ChallengeConfig } from "./config-types";
import { startSettings } from "./goal";
import { sceneName, scenes } from "./sceny";
import type { PlayerState } from "./types";

const patches = readdirSync("public/art/nasivky");
/** The badges and the motif as a team with these settings has them. */
async function team(change: Partial<ChallengeConfig>) {
  vi.resetModules();
  vi.doMock("../vyzva.config", async original => ({ default: { ...(await original<typeof import("../vyzva.config")>()).default, ...change } }));
  return { ...await import("./badges"), ...await import("./motif") };
}
afterEach(() => { vi.doUnmock("../vyzva.config"); vi.resetModules(); });
const album = (badges: string[]) => ({ settings: startSettings(), today: "2027-01-05", logs: [], rankings: [], cheers: 0, deeds: {}, passes: null,
  me: { id: "p", avatar: null }, badges: badges.map(code => ({ code, unlocked_at: "" })) }) as unknown as PlayerState;

describe("scény", () => {
  it("každá má tři tajné odznaky, na každý je na scéně věc a všechny obrázky existují", () => {
    for (const [name, place] of Object.entries(scenes)) {
      const toys = place.toys.map(t => t.id);
      expect(new Set(toys).size, name).toBe(toys.length);
      expect(place.secrets, name).toHaveLength(3);
      for (const s of place.secrets) {
        expect(toys, name).toContain(s.id);
        expect(patches, name).toContain(s.art + ".webp");
        expect(s.taps > 1 && s.taps <= 20 && !/\d/.test(s.hint), s.hint).toBe(true);
      }
      for (const image of ["pozadi", ...(place.post ? [place.post] : []), ...place.toys.map(t => t.image)])
        expect(existsSync(`public/art/${place.folder}/${image}.webp`), `${name} ${image}`).toBe(true);
    }
  });
  it("stejné id znamená stejný odznak, jinak by nález z jedné scény platil za něco jiného v druhé", () => {
    const secrets = new Set(Object.values(scenes).flatMap(place => place.secrets)), ids = [...secrets].map(s => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(scenes.zima.secrets).toBe(scenes.hriste.secrets);
    expect(ids.filter(id => !/^[a-z]{1,30}$/.test(id) || id === "party")).toEqual([]);
  });
  it("bez zadané scény rozhodne motiv", () => {
    expect(sceneName({ motif: "fotbal" })).toBe("hriste");
    expect(sceneName({ motif: "hvezda" })).toBe("telocvicna");
    expect(sceneName({ motif: "hvezda", scene: "draha" })).toBe("draha");
  });
  it("na zimním hřišti jsou odznaky z letního jen jednou a pořád se počítají", async () => {
    const { albumBadges } = await team({ scene: "zima" });
    expect(albumBadges(album(["secret_mic"])).filter(b => b.page === "tajne").map(b => [b.code, b.unlocked]))
      .toEqual([["secret_mic", true], ["secret_lampa", false], ["secret_pistalka", false]]);
  });
  it("odznak z dřívější scény vidí v albu jen ten, kdo ho má, a ostatním se počet nemění", async () => {
    const { albumBadges, badgeInfo } = await team({ scene: "draha" });
    const secret = (badges: string[]) => albumBadges(album(badges)).filter(b => b.page === "tajne").map(b => b.code + (b.unlocked ? " má" : ""));
    expect(secret([])).toEqual(["secret_kolik", "secret_praporek", "secret_lahev"]);
    expect(secret(["secret_mic"])).toEqual(["secret_mic má", "secret_kolik", "secret_praporek", "secret_lahev"]);
    expect(badgeInfo("secret_mic")).toMatchObject({ title: "Kanonýr", art: "gol" });
    expect((await team({ features: { passes: true, guests: true, mascot: true, scene: false, sounds: true } })).albumBadges(album([])).filter(b => b.page === "tajne")).toEqual([]);
  });
});

describe("motiv", () => {
  it("hvezda nemá mimo cviky nikde fotbal, kódy a cíle odznaků zůstávají", async () => {
    const list = async (motif: ChallengeConfig["motif"]) => {
      const game = await team({ motif, dayBadges: [{ code: "tri_kralove", title: "Tři králové", description: "x", day: "01-06", art: "koruna" }] });
      return { ...game, badges: game.badgeList(startSettings(), 10) };
    };
    const football = await list("fotbal"), star = await list("hvezda");
    expect(star.badges.filter(b => !b.retired).map(b => [b.code, b.target]).filter(([code]) => !String(code).startsWith("secret_")))
      .toEqual(football.badges.filter(b => !b.retired).map(b => [b.code, b.target]).filter(([code]) => !String(code).startsWith("secret_")));
    const own = star.badges.filter(b => !b.retired && !b.code.startsWith("drill_"));
    expect(own.filter(b => [...star.FOOTBALL, ...star.TWINS].includes(b.art)).map(b => b.code)).toEqual([]);
    expect(own.map(b => b.title).join(", ")).not.toMatch(/výkop|hvizd|narážeč|dotek|tiki|liga|kotle|Kanonýr|karta/i);
    expect(own.filter(b => !existsSync(`public/art/nasivky/${b.art}.webp`)).map(b => b.art)).toEqual([]);
    expect(football.badges.filter(b => b.art.includes("/"))).toEqual([]);
    for (const name of star.TWINS) expect(existsSync(`public/art/nasivky/hvezda/${name}.webp`), name).toBe(true);
    for (const file of [star.PASS_PICTURE, star.MASCOT_SHEET]) expect(existsSync("public" + file), file).toBe(true);
    expect([star.scene, football.scene].map(place => place.folder)).toEqual(["scena-telocvicna", "scena"]);
  });
});
