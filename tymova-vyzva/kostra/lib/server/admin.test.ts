import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shiftDay } from "../scoring";
import type { ActivityView, AdminState } from "../types";
import { COACH_PIN, startGame, today, type Game } from "../../scripts/test-game";

// The coach's page. Every test has a team of its own.
let game: Game, coach: Awaited<ReturnType<Game["coach"]>>;
beforeEach(async () => { game = await startGame(); coach = await game.coach(); });
afterEach(() => game.close());
const admin = async () => (await coach.call("admin")).body as AdminState;
const log = (player_id: string, daysAgo: number, amounts: object, id: string = randomUUID()) =>
  coach.call("admin/log", { create: true, id, player_id, log_date: shiftDay(today, -daysAgo), amounts });

describe("přístup", () => {
  it("bez trenérského PINu nic nečte ani nemění", async () => {
    const adam = await game.player("Adam", 12), stranger = game.device();
    for (const { call } of [adam, stranger]) {
      for (const path of ["admin", "admin/activity", "admin/export", "admin/logs"]) expect((await call(path)).status, path).toBe(401);
      for (const path of ["player", "pin-reset", "settings", "log", "guest", "team-code", "prestart", "enter"]) expect((await call("admin/" + path, { confirm: "START" })).status, path).toBe(401);
    }
    expect((await stranger.call("admin/neco")).status).toBe(404);
  });
  it("v ostrém provozu odmítne slabý PIN a hádání zastaví", async () => {
    const thief = game.device();
    for (let i = 0; i < 8; i++) expect((await thief.call("admin/login", { pin: "00000" + i })).status).toBe(401);
    expect((await thief.call("admin/login", { pin: COACH_PIN })).status).toBe(429);
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("ADMIN_PIN", "2468");
    expect((await game.device().call("admin/login", { pin: "2468" })).status).toBe(503);
  });
});

describe("soupiska a cíl", () => {
  it("cíl roste s hráči, dokud ho trenér nenapíše sám", async () => {
    for (const [name, number] of [["Adam", 12], ["Kuba", 9], ["Nela", 3]]) await coach.call("admin/player", { name, jersey_number: number });
    let { settings, players } = await admin();
    expect(settings).toMatchObject({ daily_goal_points: 220, goal_points: 4620, goal_auto: true });
    expect(settings.milestones.at(-1)!.points).toBe(4620);
    expect((await coach.call("admin/player", { name: "Eva", jersey_number: 9 })).body.error).toMatch(/Číslo 9 už má Kuba/);
    await coach.call("admin/player", { id: players[0].id, is_active: false });
    expect((await admin()).settings.daily_goal_points).toBe(140);
    expect((await coach.call("roster")).body.players).toHaveLength(2);
    expect((await coach.call("admin/settings", { goal_auto: false, goal_points: 7000, daily_goal_points: 350 })).status).toBe(200);
    await coach.call("admin/player", { name: "Eva", jersey_number: 8 });
    ({ settings } = await admin());
    expect(settings).toMatchObject({ goal_points: 7000, daily_goal_points: 350, goal_auto: false });
    expect(settings.milestones.at(-1)!.points).toBe(7000);
  });
  it("vybojovaná odměna zůstane, i když přibude hráč", async () => {
    const adam = await game.player("Adam", 12);
    const first = (await admin()).settings.milestones[0].points;
    for (let daysAgo = 5; daysAgo >= 1; daysAgo--) await log(adam.id, daysAgo, { nozicky: 180 });
    expect((await admin()).team_points).toBeGreaterThanOrEqual(first);
    await coach.call("admin/player", { name: "Eva", jersey_number: 8 });
    const { settings } = await admin();
    expect(settings.milestones[0].points).toBe(first);
    expect(settings.goal_points).toBeGreaterThan(2000);
    expect(settings.milestones[1].points).toBeGreaterThan(first);
    // Nor does a later save of something else on the coach's page raise it.
    await coach.call("admin/settings", { streak_min_points: 50 });
    expect((await admin()).settings.milestones[0].points).toBe(first);
  });
  it("odmítne nastavení, které nedává smysl", async () => {
    const { settings } = await admin(), m = settings.milestones;
    for (const form of [
      { end_date: shiftDay(settings.start_date, -1) }, { start_date: "2027-02-30" }, { end_date: "2099-01-01" }, { streak_min_points: 181 },
      { daily_point_cap: 0 }, { drill_caps: { nozicky: 0 } }, { drill_caps: { plank: 45 } }, { drill_caps: { nozicky: 501 } }, { drill_caps: { plavani: 5 } },
      { drill_caps: { nozicky: 10, drepy: 10, plank: 30 } }, { milestones: [] }, { goal_auto: false, milestones: [m[1], m[0], m[2]] },
      { goal_auto: false, goal_points: 10 }, { goal_auto: "ano" }, { team_name: " " },
    ]) expect((await coach.call("admin/settings", form)).status, JSON.stringify(form)).toBe(400);
    expect((await admin()).settings).toEqual(settings);
  });
});

describe("tréninky", () => {
  it("doplní minulý den, opraví a smaže; body, série a odznaky sedí", async () => {
    const adam = await game.player("Adam", 12);
    for (const daysAgo of [4, 3, 2]) expect((await log(adam.id, daysAgo, { nozicky: 70 })).status).toBe(200);
    let state = await adam.state();
    expect(state.rankings[0].stats).toMatchObject({ points: 210, longest_streak: 3, streak: 0 });
    expect(state.badges.map(b => b.code)).toContain("streak_1");
    expect(state.events.filter(e => e.kind === "streak")).toMatchObject([{ data: { days: 3 } }]);
    // Yesterday closes the gap and today's streak lives on.
    await log(adam.id, 1, { nozicky: 70 });
    expect((await adam.state()).rankings[0].stats.streak).toBe(4);

    const middle = (await admin()).logs.find(l => l.log_date === shiftDay(today, -3))!;
    await coach.call("admin/log", { id: middle.id, player_id: adam.id, amounts: { nozicky: 10 } });
    state = await adam.state();
    expect(state.rankings[0].stats).toMatchObject({ points: 220, longest_streak: 2 });
    expect(state.events.filter(e => e.kind === "streak")).toEqual([]);
    expect(state.events.find(e => e.id === "training-" + middle.id)!.data).toMatchObject({ points: 10, amounts: { nozicky: 10 } });
    expect(state.badges.map(b => b.code)).toContain("streak_1");
    await coach.call("admin/log", { id: middle.id, player_id: adam.id, delete: true });
    expect((await adam.state()).team_points).toBe(210);
  });
  it("nejde zapsat dopředu ani mimo výzvu, pokud to není povolené", async () => {
    const adam = await game.player("Adam", 12);
    expect((await log(adam.id, -1, { nozicky: 5 })).status).toBe(400);
    expect((await log(adam.id, 11, { nozicky: 5 })).status).toBe(400);
    await coach.call("admin/settings", { allow_logging_outside_window: true });
    expect((await log(adam.id, 11, { nozicky: 5 })).status).toBe(200);
  });
});

describe("odměny a oslava", () => {
  it("odměna i cíl se ohlásí jednou a trenér vidí, kdo otevřel oslavu", async () => {
    const adam = await game.player("Adam", 12), kuba = await game.player("Kuba", 9);
    const milestones = (await admin()).settings.milestones.slice(0, 2).map((m, i) => ({ ...m, points: [100, 150][i] }));
    await coach.call("admin/settings", { goal_auto: false, goal_points: 150, daily_goal_points: 50, milestones });
    expect(((await coach.call("admin/activity")).body as ActivityView).party).toBeNull();
    expect((await adam.train({ nozicky: 120 })).body.goal_reached).toBe(false);
    expect((await kuba.train({ nozicky: 40 })).body.goal_reached).toBe(true);
    expect((await kuba.train({ nozicky: 40 })).body.goal_reached).toBe(false);
    const posts = (await adam.state()).events.filter(e => e.player_id === null).map(e => e.kind + " " + (e.data.title ?? ""));
    expect(posts.sort()).toEqual(["goal Druhá", "milestone První", "team_day "]);
    await adam.send("party");
    expect((await adam.state()).deeds.party).toBe(today);
    const view = (await coach.call("admin/activity")).body as ActivityView;
    expect(view.party).toEqual({ opened: ["Adam"], missing: ["Kuba"] });
    expect(view.lines.some(l => l.kind === "party" && l.player === "Adam")).toBe(true);
  });
});

describe("dění, trenérský pohled a čistý start", () => {
  it("ukáže, kdo dnes a tři dny necvičil, a návštěvu nejvýš jednou za 10 minut", async () => {
    const noon = game.noon();
    game.later(noon - 4 * 24 * 60);
    const adam = await game.player("Adam", 12), kuba = await game.player("Kuba", 9);
    await game.player("Nela", 3);
    game.later(noon);
    await game.player("Kuba", 21);
    await adam.train({ drepy: 5 });
    await log(kuba.id, 2, { drepy: 5 });
    game.later(noon + 20);
    await adam.call("state");
    adam.cookies.delete("vyzva_navsteva");
    await adam.call("state");
    const view = (await coach.call("admin/activity")).body as ActivityView;
    expect(view.quiet_today).toEqual(["Kuba č.\u00a09", "Kuba č.\u00a021", "Nela"]);
    expect(view.quiet_three_days, "nový hráč tam nepatří").toEqual(["Nela"]);
    expect(view.lines.filter(l => l.kind === "visit")).toEqual([expect.objectContaining({ player: "Adam" })]);
    expect((await admin()).players.find(p => p.id === adam.id)!.last_seen).toBeTruthy();
  });
  it("trenérský účet hru ukáže, ale do týmu se nepočítá", async () => {
    const adam = await game.player("Adam", 12);
    expect((await coach.call("admin/enter", {})).status).toBe(200);
    expect((await coach.call("admin/enter", {})).status).toBe(200);
    const { body } = await coach.call("state");
    expect(body).toMatchObject({ coach_entry: true, me: { name: "Trenér" } });
    const send = (path: string, form: object) => coach.call(path, { expected_player_id: body.me.id, ...form });
    expect((await send("training", { id: randomUUID(), amounts: { nozicky: 100 } })).body.awarded_points).toBe(100);
    expect((await send("pass", { to: adam.id })).status).toBe(403);
    expect((await coach.call("login", { player_id: body.me.id, pin: "1234" })).status).toBe(404);
    const state = await adam.state();
    expect([state.team_points, state.rankings.length, state.events.length]).toEqual([0, 1, 0]);
    expect((await admin()).players).toHaveLength(1);
  });
  it("kdo se odhlásí ze správy, nenechá na zařízení otevřenou hru pod jménem trenéra", async () => {
    const adam = await game.player("Adam", 12);
    await adam.train({ drepy: 5 });
    const tablet = await game.coach();
    await tablet.call("admin/enter", {});
    const { me, rev, events } = (await tablet.call("state")).body;
    await tablet.call("admin/logout", {});
    expect((await tablet.call("reaction", { expected_player_id: me.id, event_id: events[0].id, emoji: "🔥", enabled: true })).status).toBe(401);
    expect(tablet.cookies.has("vyzva_hrac")).toBe(true);
    expect((await tablet.call("state?rev=" + rev)).status).toBe(401);
    // The dead session is gone, so the parents' entrance offers its PIN again.
    expect(tablet.cookies.has("vyzva_hrac")).toBe(false);
  });
  it("vyčistit jde jen před startem a hráči s PINy zůstanou", async () => {
    const adam = await game.player("Adam", 12);
    await adam.train({ nozicky: 100 });
    expect((await coach.call("admin/prestart", { confirm: "start" })).status).toBe(400);
    expect((await coach.call("admin/prestart", { confirm: "START" })).status).toBe(409);
    await coach.call("admin/settings", { start_date: shiftDay(today, 2), end_date: shiftDay(today, 20), allow_logging_outside_window: true, confirm: true });
    expect((await adam.train({ nozicky: 100 })).status).toBe(200);
    expect((await coach.call("admin/prestart", { confirm: "START" })).status).toBe(200);
    const state = await adam.state();
    expect(state).toMatchObject({ team_points: 0, logs: [], badges: [], events: [], deeds: {}, settings: { allow_logging_outside_window: false } });
    expect((await adam.train({ nozicky: 1 })).body.error).toMatch(/nezapisují/);
  });
  it("vyveze tabulku pro Excel a jméno neudělá vzorec", async () => {
    await coach.call("admin/player", { name: "=1+1", jersey_number: 5 });
    const { body, headers } = await coach.call("admin/export");
    expect(body).toMatch(/"Hráč";"Dres";"Body celkem".*"Plank \(vteřiny\)"/);
    expect(body).toContain('"\'=1+1";"5";"0"');
    expect(headers.get("content-disposition")).toContain("testovaci-tym.csv");
  });
});
