import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dayOf, momentOf, shiftDay } from "../scoring";
import config from "../../scripts/test-config";
import { catalogue } from "../cviky-katalog";
import type { AdminState, LogsPage } from "../types";
import { startGame, today, type Game } from "../../scripts/test-game";

// What a later change may and may not do to trainings already stored. Every test has a team of its own.
let game: Game, coach: Awaited<ReturnType<Game["coach"]>>, adam: Awaited<ReturnType<Game["player"]>>;
beforeEach(async () => { game = await startGame(); coach = await game.coach(); adam = await game.player("Adam", 12); });
afterEach(async () => { vi.unstubAllGlobals(); await game.close(); });

const ago = (days: number) => shiftDay(today, -days);
const log = (day: string, amounts: object, id: string = randomUUID()) => coach.call("admin/log", { create: true, id, player_id: adam.id, log_date: day, amounts });
const settings = (form: object) => coach.call("admin/settings", form);
const logs = async (day: string) => ((await coach.call("admin/logs?day=" + day)).body as LogsPage).logs;
const pointsOf = async (day: string) => (await logs(day)).reduce((sum, l) => sum + l.awarded_points, 0);
/** Runs `first` just before the database gets the first call of this function. */
function before(name: string, first: () => unknown) {
  const real = fetch;
  let done = false;
  vi.stubGlobal("fetch", async (...args: Parameters<typeof fetch>) => {
    if (!done && String(args[0]).endsWith("/" + name)) {
      done = true;
      const answer = await first();
      if (answer instanceof Response) return answer;
    }
    return real(...args);
  });
}

describe("body jednou připsané se nemění", () => {
  it("nový strop platí jen pro den, na kterém se změnil zápis", async () => {
    await log(ago(3), { nozicky: 170 });
    await log(ago(2), { nozicky: 170 });
    await settings({ daily_point_cap: 100, streak_min_points: 30, drill_caps: { nozicky: 100 } });
    expect([await pointsOf(ago(3)), await pointsOf(ago(2))]).toEqual([170, 170]);
    expect((await adam.state()).team_points).toBe(340);
    // Another player's training and a new day do not touch the old ones either.
    await adam.train({ nozicky: 150 });
    expect([await pointsOf(ago(3)), await pointsOf(ago(2)), await pointsOf(today)]).toEqual([170, 170, 100]);
    // One more training on an old day counts that day anew, and only that one.
    await log(ago(2), { drepy: 1 });
    expect([await pointsOf(ago(3)), await pointsOf(ago(2))]).toEqual([170, 100]);
  });
  it("přesun na jiný den přepočítá oba dny a žádný další", async () => {
    const moved = randomUUID();
    await log(ago(4), { nozicky: 150 });
    await log(ago(3), { nozicky: 100 });
    await log(ago(3), { nozicky: 100 }, moved);
    await log(ago(2), { nozicky: 150 });
    expect(await pointsOf(ago(3))).toBe(180);
    await settings({ drill_caps: { nozicky: 160 }, daily_point_cap: 160 });
    await coach.call("admin/log", { id: moved, player_id: adam.id, log_date: ago(2), amounts: { nozicky: 100 } });
    expect([await pointsOf(ago(4)), await pointsOf(ago(3)), await pointsOf(ago(2))]).toEqual([150, 100, 160]);
  });
  it("vyřazený cvik zůstane v historii, bodech i odznacích a jde opravit, ale nejde přidat", async () => {
    const id = randomUUID(), at = momentOf(ago(3), "17:00").toISOString();
    await game.db.query("insert into public.training_logs values ($1, $2, $3, 60, 60, $4, $5)", [id, adam.id, JSON.stringify({ kliky: 20 }), ago(3), at]);
    await game.db.query("insert into public.player_badges values ($1, 'drill_kliky_1', $2)", [adam.id, at]);
    await adam.train({ drepy: 1 });
    const state = await adam.state();
    expect(state).toMatchObject({ team_points: 62, badges: expect.arrayContaining([expect.objectContaining({ code: "drill_kliky_1" })]) });
    expect(state.rankings[0].stats.amounts).toMatchObject({ kliky: 20, drepy: 1 });
    expect((await adam.train({ kliky: 5 })).body.error).toMatch(/nepatří/);
    expect((await coach.call("admin/log", { id, player_id: adam.id, amounts: { kliky: 10 } })).status).toBe(200);
    expect((await adam.state()).team_points).toBe(32);
    // The coach's page opened before the drill was retired still offers it.
    expect((await log(ago(2), { kliky: 10 })).body.error).toMatch(/nepatří/);
  });
  it("zápis s cvikem, který z nastavení zmizel, body drží a trenér se o něm dozví", async () => {
    const id = randomUUID();
    await game.db.query("insert into public.training_logs values ($1, $2, $3, 50, 50, $4, $5)", [id, adam.id, JSON.stringify({ plavani: 10, drepy: 5 }), ago(3), momentOf(ago(3), "17:00").toISOString()]);
    await log(ago(3), { drepy: 5 });
    expect(await pointsOf(ago(3))).toBe(60);
    expect(((await coach.call("admin")).body as AdminState).unknown_drills).toEqual(["plavani"]);
    expect(await coach.call("admin/log", { id, player_id: adam.id, amounts: { drepy: 1 } })).toMatchObject({ status: 409, body: { error: expect.stringMatching(/plavani.*retired/) } });
  });
});

describe("vyšší denní strop a cvik navíc uprostřed výzvy", () => {
  afterEach(() => { vi.doUnmock("../../vyzva.config"); vi.resetModules(); });
  // The new drill comes with the file, the cap from the coach.
  const change = async () => {
    await game.redeploy({ drills: [...config.drills, catalogue.find(d => d.key === "zed")!] });
    expect((await settings({ daily_point_cap: 220 })).status).toBe(200);
  };
  it("nikomu nevezme plný den a cíl týmu nechá, kde byl", async () => {
    for (const days of [6, 5, 4, 3]) await log(ago(days), { nozicky: 180 });
    await settings({ team_name: "Tým" });
    const before = await adam.state();
    await change();
    const after = await adam.state();
    expect([before.rankings[0].stats.full_days, after.rankings[0].stats.full_days]).toEqual([4, 4]);
    expect(after.settings).toMatchObject({ daily_point_cap: 220, goal_points: before.settings.goal_points, milestones: before.settings.milestones });
    expect([after.team_points, after.badges, after.events]).toEqual([before.team_points, before.badges, before.events]);
  });
  it("dá body do nového stropu a plný den se počítá jako dřív", async () => {
    for (const days of [6, 5, 4, 3]) await log(ago(days), { nozicky: 180 });
    await change();
    expect((await adam.train({ nozicky: 30, zed: 160 })).body).toMatchObject({ awarded_points: 180, new_badges: expect.arrayContaining(["full_day_2", "drill_zed_1"]) });
    expect((await adam.train({ drepy: 45 })).body.awarded_points).toBe(40);
    expect((await adam.state()).rankings[0].stats).toMatchObject({ full_days: 5, today: { points: 220 } });
  });
  it("nižší strop platí i pro plný den", async () => {
    await settings({ daily_point_cap: 100, streak_min_points: 30 });
    await adam.train({ nozicky: 100 });
    expect((await adam.state()).rankings[0].stats.full_days).toBe(1);
  });
});

describe("nastavení", () => {
  it("zkrácení termínu, mimo který zůstanou zápisy, chce potvrzení a body nechá", async () => {
    for (const days of [9, 8, 2]) await log(ago(days), { nozicky: 50 });
    const refused = await settings({ start_date: ago(5) });
    expect(refused).toMatchObject({ status: 409, body: { code: "confirm", error: expect.stringMatching(/zůstanou 2\u00a0zapsané tréninky.*počítají dál/) } });
    expect(((await coach.call("admin")).body as AdminState).settings.start_date).toBe(ago(10));
    expect((await settings({ start_date: ago(5), confirm: true })).status).toBe(200);
    expect((await adam.state()).team_points).toBe(150);
    // Nothing more falls out, so nothing is asked.
    expect((await settings({ start_date: ago(4) })).status).toBe(200);
  });
  it("cíl, na který tým nedosáhne, chce potvrzení", async () => {
    const goal = { goal_auto: false, goal_points: 9000, daily_goal_points: 100 };
    expect(await settings(goal)).toMatchObject({ status: 409, body: { code: "confirm", error: expect.stringMatching(/nejde splnit/) } });
    expect((await settings({ ...goal, confirm: true })).status).toBe(200);
  });
  it("odebraná nebo přidaná odměna neumlčí ani nezopakuje oznámení ostatních", async () => {
    const reward = (points: number, id = "") => ({ id, points, title: "Za " + points, description: "Odměna." });
    const stored = async () => ((await coach.call("admin")).body as AdminState).settings.milestones;
    const said = async () => (await adam.state()).events.filter(e => e.kind === "milestone").map(e => e.data.title).sort();
    await settings({ goal_auto: false, goal_points: 900, daily_goal_points: 100, milestones: [reward(50), reward(100), reward(900)], confirm: true });
    await adam.train({ nozicky: 60 });
    expect(await said()).toEqual(["Za 50"]);
    await settings({ milestones: (await stored()).slice(1) });
    await adam.train({ nozicky: 60 });
    expect(await said()).toEqual(["Za 100", "Za 50"]);
    const [hundred, goal] = await stored();
    await settings({ milestones: [reward(70), hundred, goal] });
    await adam.train({ drepy: 1 });
    expect((await said()).filter(title => title === "Za 100")).toHaveLength(1);
  });
  it("cvik přidaný do nastavení později má strop hned", async () => {
    await game.db.query("update public.settings set drill_caps = drill_caps - 'plank'");
    expect((await adam.state()).settings.drill_caps.plank).toBe(300);
    expect((await adam.train({ plank: 330 })).body.awarded_points).toBe(50);
  });
  it("strop jednoho cviku nechá stropy ostatních, jak je mezitím nastavil někdo jiný", async () => {
    await settings({ drill_caps: { drepy: 60 } });
    await settings({ drill_caps: { plank: 240 } });
    expect(((await coach.call("admin")).body as AdminState).settings.drill_caps).toMatchObject({ nozicky: 180, drepy: 60, plank: 240, kliky: 40 });
  });
});

describe("čas a opakování", () => {
  it("zápis odeslaný před půlnocí patří do svého dne, i když se ukládá po ní", async () => {
    const midnight = +momentOf(shiftDay(today, 1), "00:00");
    game.later((midnight - 60_000 - Date.now()) / 60_000);
    before("challenge_commit", () => { game.later((midnight + 120_000 - Date.now()) / 60_000); return Response.json(false); });
    expect((await adam.train({ drepy: 5 })).status).toBe(200);
    expect((await adam.state()).logs.map(l => l.log_date)).toEqual([today]);
  });
  it("zápis, který se přes půlnoc neodeslal, nespadne sám do nového dne", async () => {
    const midnight = +momentOf(shiftDay(today, 1), "00:00"), [arrived, lost] = [randomUUID(), randomUUID()];
    game.later((midnight - 60_000 - Date.now()) / 60_000);
    expect((await adam.train({ drepy: 5 }, arrived, today)).status).toBe(200);
    game.later((midnight + 120_000 - Date.now()) / 60_000);
    // The one that got through is only confirmed, the other waits for the player to look at it.
    expect((await adam.train({ drepy: 5 }, arrived, today)).status).toBe(200);
    expect(await adam.train({ drepy: 7 }, lost, today)).toMatchObject({ status: 409, body: { error: expect.stringMatching(/nový den/) } });
    expect((await adam.train({ drepy: 7 }, lost, shiftDay(today, 1))).status).toBe(200);
    expect((await adam.state()).logs.map(l => l.log_date)).toEqual([shiftDay(today, 1), today]);
  });
  it("doplněný trénink stojí ve svém dni a nikdy v budoucnosti", async () => {
    const early = +momentOf(today, "00:30");
    game.later((early - Date.now()) / 60_000);
    for (const day of [today, today, ago(1), ago(1), ago(3)]) expect((await log(day, { drepy: 1 })).status).toBe(200);
    const { logs } = (await coach.call("admin")).body as AdminState;
    for (const l of logs) expect([dayOf(l.created_at), Date.parse(l.created_at) <= early + 60_000], l.log_date).toEqual([l.log_date, true]);
    // After five in the afternoon by the team's clock, one after another.
    const [second, first] = logs.filter(l => l.log_date === ago(1)).map(l => Date.parse(l.created_at));
    expect(first).toBeGreaterThanOrEqual(+momentOf(ago(1), "17:00"));
    expect(second).toBeGreaterThan(first);
  });
  it("při přesunu na jiný den jde příspěvek s tréninkem", async () => {
    const id = randomUUID();
    await log(ago(1), { drepy: 5 }, id);
    await coach.call("admin/log", { id, player_id: adam.id, log_date: ago(4), amounts: { drepy: 5 } });
    const state = await adam.state(), post = state.events.find(e => e.id === "training-" + id)!;
    expect([dayOf(post.created_at), dayOf(state.logs[0].created_at)]).toEqual([ago(4), ago(4)]);
  });
  it("trenérův zápis poslaný znovu se neuloží dvakrát", async () => {
    const id = randomUUID();
    for (let i = 0; i < 2; i++) expect((await log(ago(1), { drepy: 5 }, id)).status).toBe(200);
    expect(await logs(ago(1))).toMatchObject([{ id, amounts: { drepy: 5 }, awarded_points: 10 }]);
    expect((await coach.call("admin/log", { create: true, player_id: adam.id, log_date: ago(1), amounts: { drepy: 5 } })).status).toBe(400);
  });
  it("čas na cviku jde uložit jen po celých blocích", async () => {
    expect((await adam.train({ plank: 45 })).body.error).toMatch(/po 30 vteřinách, třeba 0:30 nebo 1:00/);
    expect((await log(ago(1), { plank: 100 })).status).toBe(400);
    expect((await adam.train({ plank: 60 })).body.awarded_points).toBe(10);
  });
});

it("čistý start se zastaví, když výzva mezitím začala nebo někdo zapsal", async () => {
  await settings({ start_date: shiftDay(today, 1), allow_logging_outside_window: true });
  await adam.train({ drepy: 5 });
  // Somebody else moved the first day back while this request was on its way.
  before("challenge_clear", () => game.db.query("update public.settings set start_date = $1", [today]));
  expect((await coach.call("admin/prestart", { confirm: "START" })).status).toBe(409);
  vi.unstubAllGlobals();
  await game.db.query("update public.settings set start_date = $1", [shiftDay(today, 1)]);
  before("challenge_clear", () => adam.train({ drepy: 1 }));
  expect((await coach.call("admin/prestart", { confirm: "START" })).status).toBe(409);
  vi.unstubAllGlobals();
  expect((await adam.state()).logs).toHaveLength(2);
  expect((await coach.call("admin/prestart", { confirm: "START" })).status).toBe(200);
  expect((await adam.state()).logs).toEqual([]);
});
