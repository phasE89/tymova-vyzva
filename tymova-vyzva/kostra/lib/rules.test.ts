import { describe, expect, it } from "vitest";
import { albumBadges, badgeInfo, badgeList, badgeTask, fitSteps } from "./badges";
import { OWN_CODE } from "./config-check";
import config from "../vyzva.config";
import { counted, inDays, outOf } from "./czech";
import { clock, listed, drills, workoutText } from "./drills";
import { goalFor, settingsChange, startSettings } from "./goal";
import { guessablePin, weakCoachPin } from "./pin-rules";
import { byRank, dayOf, emptyDay, fullDayPoints, loggingAllowed, momentOf, playerStats, previewPoints, rawPoints, scoreLogs, shiftDay } from "./scoring";
import type { Amounts, PlayerState, TrainingLog } from "./types";

const settings = startSettings();
const log = (log_date: string, amounts: Amounts, id = log_date): TrainingLog =>
  ({ id, player_id: "p", amounts, raw_points: 0, awarded_points: 0, log_date, created_at: log_date + "T15:00:00Z" });

describe("dny", () => {
  it("řadí zápis do dne podle časového pásma týmu", () => {
    expect(dayOf("2027-01-05T22:59:00Z")).toBe("2027-01-05");
    expect(dayOf("2027-01-05T23:01:00Z")).toBe("2027-01-06");
    expect(dayOf("2027-07-05T22:01:00Z")).toBe("2027-07-06");
  });
  it("najde okamžik podle hodin týmu, v zimě i v létě", () => {
    expect(momentOf("2027-01-05", "17:00").toISOString()).toBe("2027-01-05T16:00:00.000Z");
    expect(momentOf("2027-07-05", "00:00").toISOString()).toBe("2027-07-04T22:00:00.000Z");
  });
  it("posune den i přes změnu času", () => {
    expect(shiftDay("2027-03-27", 2)).toBe("2027-03-29");
    expect(shiftDay("2027-01-01", -1)).toBe("2026-12-31");
  });
  it("mimo termín se zapisuje, jen když to trenér povolí", () => {
    expect(loggingAllowed(settings, "2027-01-03")).toBe(false);
    expect(loggingAllowed(settings, "2027-01-24")).toBe(true);
    expect(loggingAllowed({ ...settings, allow_logging_outside_window: true }, "2027-01-25")).toBe(true);
  });
});

describe("body", () => {
  it("počítá celé bloky každého cviku", () => {
    expect(rawPoints({ nozicky: 10, drepy: 5, plank: 89 })).toBe(10 + 10 + 10);
  });
  it("nad strop cviku a dne se body nepřičítají", () => {
    expect(previewPoints(emptyDay(), { nozicky: 300 }, settings)).toBe(180);
    expect(previewPoints(emptyDay(), { drepy: 100 }, settings)).toBe(90);
    expect(previewPoints({ points: 170, amounts: { nozicky: 170 } }, { drepy: 45 }, settings)).toBe(10);
    expect(previewPoints({ points: 90, amounts: { drepy: 45 } }, { drepy: 5 }, settings)).toBe(0);
  });
  it("rozdělí body dne podle pořadí zápisů", () => {
    const logs = scoreLogs([{ ...log("2027-01-05", { nozicky: 150 }, "b"), created_at: "2027-01-05T18:00:00Z" }, log("2027-01-05", { nozicky: 100 }, "a")], settings);
    expect(logs.map(l => [l.id, l.raw_points, l.awarded_points])).toEqual([["a", 100, 100], ["b", 150, 80]]);
  });
  it("plný den respektuje i nízké stropy cviků", () => {
    expect(fullDayPoints(settings)).toBe(180);
    expect(fullDayPoints({ ...settings, drill_caps: { nozicky: 50, drepy: 10, plank: 60 } })).toBe(80);
  });
  it("malý dnešní zápis sérii neshodí, po půlnoci už ano", () => {
    const run = (today: number) => scoreLogs([log("2027-01-08", { nozicky: 60 }), log("2027-01-09", { nozicky: today })], settings);
    expect(playerStats(run(59), settings, "2027-01-09").streak).toBe(1);
    expect(playerStats(run(60), settings, "2027-01-09").streak).toBe(2);
    expect(playerStats(run(59), settings, "2027-01-10").streak).toBe(0);
  });
  it("série drží, dokud dnešek nemá trénink, a mezera ji přeruší", () => {
    const logs = scoreLogs(["05", "06", "07", "09"].map(day => log("2027-01-" + day, { nozicky: 60 })), settings);
    expect(playerStats(logs, settings, "2027-01-10")).toMatchObject({ streak: 1, longest_streak: 3, active_days: 4, points: 240 });
    expect(playerStats(logs, settings, "2027-01-11").streak).toBe(0);
    expect(playerStats([], settings, "2027-01-11")).toMatchObject({ points: 0, streak: 0, longest_streak: 0 });
  });
  it("při stejných bodech je výš ten, kdo je měl dřív", () => {
    const row = (name: string, points: number, reached: number) => ({ name, stats: { points, amounts: {} }, reached });
    const order = [row("Žaneta", 0, Infinity), row("Adam", 50, 2), row("Kuba", 50, 1), row("Čeněk", 0, Infinity), row("Eva", 90, 9)].sort(byRank);
    expect(order.map(r => r.name)).toEqual(["Eva", "Kuba", "Adam", "Čeněk", "Žaneta"]);
  });
});

describe("cíl", () => {
  it("roste s počtem hráčů a odměny se drží svého podílu", () => {
    expect(goalFor(8, "2027-01-04", "2027-01-24")).toEqual({ daily_goal_points: 580, goal_points: 12180, thresholds: [4000, 8000, 12180] });
    expect(goalFor(25, "2027-01-04", "2027-01-24").goal_points).toBe(1800 * 21);
  });
  it("odměny vždycky rostou, i u malého cíle a jiného počtu", () => {
    for (const [players, end, count] of [[1, "2027-01-04", 5], [1, "2027-01-05", 3], [3, "2027-01-08", 4]] as const) {
      const { thresholds, goal_points } = goalFor(players, "2027-01-04", end, undefined, count);
      expect(thresholds).toHaveLength(count);
      expect(thresholds.every((p, i) => p > (thresholds[i - 1] ?? 0))).toBe(true);
      expect(thresholds.at(-1)).toBe(goal_points);
    }
  });
  it("s nižšími stropy klesne tak, aby na něj tým dosáhl", () => {
    for (const best of [1, 2, 7, 30, 180]) for (const players of [1, 3, 25]) {
      const { goal_points, daily_goal_points } = goalFor(players, "2027-01-04", "2027-01-24", best);
      expect(goal_points, `${players} hráčů po ${best}`).toBeLessThanOrEqual(players * best * 21);
      expect(daily_goal_points).toBeLessThanOrEqual(players * best);
    }
    expect(goalFor(8, "2027-01-04", "2027-01-24", 90).daily_goal_points).toBe(290);
  });
  it("z trenérovy stránky odejde jen to, co změnil", () => {
    expect(settingsChange({ ...settings, streak_min_points: 50, drill_caps: { ...settings.drill_caps } }, settings)).toEqual({ streak_min_points: 50 });
    expect(settingsChange({ ...settings, drill_caps: { ...settings.drill_caps, drepy: 60 } }, settings)).toEqual({ drill_caps: { drepy: 60 } });
  });
});

describe("odznaky", () => {
  it("v krátké výzvě jdou splnit všechny", () => {
    for (const [end, mates] of [["2027-01-04", 1], ["2027-01-06", 2], ["2027-01-10", 7], ["2027-01-24", 20]] as const) {
      const short = { ...settings, end_date: end }, length = Number(end.slice(-2)) - 3;
      const best: Amounts = { nozicky: 180, drepy: 45, plank: 300 };
      const days = Array.from({ length }, (_, i) => log(shiftDay("2027-01-04", i), best));
      const facts = {
        stats: playerStats(scoreLogs(days, short), short, end), avatar: true, cheers: 10, returned: 1,
        sent: length * Math.min(mates, 10), deeds: { mic: "2027-01-04", lampa: "2027-01-04", pistalka: "2027-01-04" },
      };
      expect(badgeList(short, mates).filter(b => !b.retired && b.value(facts) < b.target).map(b => b.code)).toEqual([]);
    }
  });
  it("jdou splnit při jakkoli malých stropech", () => {
    for (const [nozicky, drepy, plank, cap] of [[1, 1, 30, 1], [1, 1, 30, 8], [3, 2, 30, 9], [10, 5, 60, 25], [40, 45, 300, 180]]) for (const length of [1, 2, 3, 5, 9, 21]) {
      const small = { ...settings, drill_caps: { nozicky, drepy, plank }, daily_point_cap: cap, streak_min_points: 1, end_date: shiftDay(settings.start_date, length - 1) };
      const days = Array.from({ length }, (_, i) => log(shiftDay(small.start_date, i), { nozicky, drepy, plank }));
      const facts = { stats: playerStats(scoreLogs(days, small), small, small.end_date), avatar: true, cheers: 10, returned: 1, sent: length * 7, deeds: { mic: small.start_date, lampa: small.start_date, pistalka: small.start_date } };
      const list = badgeList(small, 7).filter(b => !b.retired);
      expect(list.filter(b => b.value(facts) < b.target).map(b => `${b.code} ${b.target}`), JSON.stringify([nozicky, drepy, plank, cap, length])).toEqual([]);
      expect(list.every((b, i) => b.target > 0 && (b.step ?? 1) === (i && b.step && b.step > 1 ? list[i - 1].step! + 1 : b.step ?? 1))).toBe(true);
    }
  });
  it("vyřazený cvik má v albu jen ten, kdo jeho odznak získal", () => {
    const state = (badges: string[]) => ({ settings, today: "2027-01-05", logs: [], rankings: [], cheers: 0, deeds: {}, passes: null, me: { id: "p", avatar: null },
      badges: badges.map(code => ({ code, unlocked_at: "" })) }) as unknown as PlayerState;
    const codes = (badges: string[]) => albumBadges(state(badges)).map(b => b.code).filter(code => code.startsWith("drill_kliky"));
    expect([codes([]), codes(["drill_kliky_1"])]).toEqual([[], ["drill_kliky_1"]]);
  });
  it("karta odznaku říká totéž co album, i v krátké výzvě", () => {
    const state = { settings: { ...settings, end_date: settings.start_date }, today: settings.start_date, logs: [], rankings: [{ id: "p" }, { id: "q" }],
      cheers: 0, deeds: {}, passes: null, me: { id: "p", avatar: null }, badges: [] } as unknown as PlayerState;
    const { code, description } = albumBadges(state).find(b => b.code === "drill_nozicky_1")!;
    expect(badgeTask(code, state)).toBe(description);
    expect(badgeInfo(code)!.description).not.toBe(description);
  });
  it("kódy odznaků hry nejdou dát vlastnímu odznaku", () => {
    const days = config.dayBadges.map(b => b.code);
    for (const { code } of badgeList(settings, 5)) expect(OWN_CODE.test(code), code).toBe(!days.includes(code));
  });
  it("cíle se jen zmenšují a zůstanou v pořadí", () => {
    expect(fitSteps([100, 500, 1500], 3780, [10])).toEqual([100, 500, 1500]);
    expect(fitSteps([100, 500, 1500], 1260, [10])).toEqual([70, 360, 1070]);
    expect(fitSteps([3, 7, 14], 7, [1], 2)).toEqual([2, 3, 6]);
    expect(fitSteps([100, 500, 1500], 21, [10, 5, 1])).toEqual([5, 10, 20]);
    expect(fitSteps([100, 500, 1500], 2, [10, 5, 1])).toEqual([1, 2]);
    expect(fitSteps([3, 7, 14], 1, [1], 2)).toEqual([]);
  });
  it("co do termínu nebo týmu nepatří, v albu není", () => {
    const codes = (end_date: string, mates: number) => badgeList({ ...settings, end_date }, mates).map(b => b.code);
    expect(codes("2027-01-24", 5)).toEqual(expect.arrayContaining(["polocas", "weekend", "pass_3", "drill_plank_1", "secret_mic"]));
    expect(codes("2027-01-08", 0).filter(code => /polocas|weekend|pass/.test(code))).toEqual([]);
  });
  it("tajný odznak ukáže jen nápovědu a držený odznak zůstane i pod cílem", () => {
    const state = {
      settings, today: "2027-01-05", logs: [], rankings: [], cheers: 3, deeds: {}, passes: null, me: { id: "p", avatar: null },
      badges: [{ code: "streak_1", unlocked_at: "" }],
    } as unknown as PlayerState;
    const album = albumBadges(state), find = (code: string) => album.find(b => b.code === code)!;
    expect(find("secret_mic")).toMatchObject({ title: "Tajný odznak", description: "Míč na hřišti neleží jen pro ozdobu.", unlocked: false });
    expect(find("streak_1")).toMatchObject({ unlocked: true, value: 3, target: 3, step: 1 });
    expect(find("cheer_2")).toMatchObject({ unlocked: false, value: 3, target: 10 });
    expect(badgeInfo("secret_mic")).toMatchObject({ title: "Kanonýr", secret: true });
    expect(badgeInfo("nic")).toBeUndefined();
  });
});

describe("čeština a PIN", () => {
  it("skloňuje počty", () => {
    expect([1, 3, 5, 0].map(n => counted(n, "bod", "body", "bodů"))).toEqual(["1\u00a0bod", "3\u00a0body", "5\u00a0bodů", "0\u00a0bodů"]);
    expect([5, 60, 53, 100, 12, 24].map(n => outOf(1, n))).toEqual(["1 z 5", "1 ze 60", "1 z 53", "1 ze 100", "1 ze 12", "1 ze 24"]);
    expect([1, 3, 5].map(inDays)).toEqual(["v jednom dni", "ve 3 různých dnech", "v 5 různých dnech"]);
    expect(workoutText({ nozicky: 2, drepy: 0, plank: 90 })).toBe("2\u00a0nožičky\u00a0· plank\u00a01:30");
    expect(clock(605)).toBe("10:05");
    expect(listed(drills[1], 45)).toBe("45\u00a0dřepů");
  });
  it("odmítne PIN, který uhodne každý", () => {
    expect(["1111", "1234", "9876", "8901", "2015", "0000"].filter(pin => !guessablePin(pin))).toEqual([]);
    expect(["4826", "1987", "2580"].filter(guessablePin)).toEqual([]);
    expect(["2468", "111111", "123456", "121212", "73918"].filter(pin => !weakCoachPin(pin))).toEqual([]);
    expect(weakCoachPin("739182")).toBe(false);
  });
});
