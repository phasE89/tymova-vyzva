import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import config from "../../vyzva.config";
import { PLAYER_COOKIE, TEAM_COOKIE } from "../cookies";
import { PIN, startGame, type Game } from "../../scripts/test-game";

// Who gets in: the team's code, limits of wrong PINs, the parents' switch.
let game: Game, coach: Awaited<ReturnType<Game["coach"]>>, adam: Awaited<ReturnType<Game["player"]>>;
beforeAll(async () => { game = await startGame(); coach = await game.coach(); adam = await game.player("Adam", 12); });
afterAll(() => game.close());
const turn = async (on: boolean) => (await coach.call("admin/team-code", { on })).body.team_code as string;
type Device = ReturnType<Game["device"]>;
const login = (phone: Device, pin: string, player_id = adam.id) => phone.call("login", { player_id, pin }).then(r => r.status);

describe("kód týmu", () => {
  it("bez kódu cizí nevidí ani jména, s kódem se dostane k soupisce", async () => {
    const stranger = game.device();
    expect((await stranger.call("roster")).body.players).toHaveLength(1);
    expect((await stranger.call("tym", { kod: "cokoli" })).body).toEqual({ ok: true });
    await coach.call("admin/guest", { pin: "8264" });
    const code = await turn(true);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect((await coach.call("admin")).body.team_code).toBe(code);
    for (const path of ["roster", "state", "feed", "guest/state", "guest/feed"])
      expect(await stranger.call(path), path).toMatchObject({ status: 401, body: { code: "team_code", error: expect.stringMatching(/kód týmu/) } });
    for (const [path, form] of [["login", { player_id: adam.id, pin: PIN }], ["guest/login", { pin: "8264" }], ["training", {}], ["reaction", {}]] as const)
      expect(await stranger.call(path, form), path).toMatchObject({ status: 401, body: { code: "team_code" } });
    expect(JSON.stringify((await stranger.call("roster")).body)).not.toContain("Adam");

    expect(await stranger.call("tym", { kod: "ABCDEF" })).toMatchObject({ status: 401, body: { code: "team_code" } });
    const entry = await stranger.call("tym", { kod: ` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)} ` });
    expect(entry.headers.getSetCookie()[0]).toMatch(/HttpOnly/i);
    expect(entry.headers.getSetCookie()[0]).toMatch(new RegExp("Max-Age=" + 400 * 86400));
    expect((await stranger.call("roster")).body.players).toHaveLength(1);
    expect(await login(stranger, PIN)).toBe(200);
  });
  it("změna kódu odhlásí jen cookie týmu; hráč, host a trenér zůstanou", async () => {
    const phone = game.device(), parent = game.device();
    await phone.call("tym", { kod: await turn(true) });
    await parent.call("tym", { kod: (await coach.call("admin")).body.team_code });
    await parent.call("guest/login", { pin: "8264" });
    const forged = [...phone.cookies.get(TEAM_COOKIE)!].reverse().join("");
    await turn(true);
    expect(await phone.call("roster")).toMatchObject({ status: 401, body: { code: "team_code" } });
    for (const { call } of [adam, coach, parent]) expect((await call("roster")).status).toBe(200);
    expect((await adam.call("state")).status).toBe(200);
    expect((await parent.call("guest/state")).status).toBe(200);
    phone.cookies.set(TEAM_COOKIE, forged);
    expect((await phone.call("roster")).status).toBe(401);
    await turn(false);
  });
  it("hráč se zrušeným PINem potřebuje kód", async () => {
    const eva = await game.player("Eva", 8);
    await turn(true);
    await coach.call("admin/pin-reset", { id: eva.id });
    expect((await eva.call("roster")).body.code).toBe("team_code");
    expect(await turn(false)).toBeNull();
    expect((await game.device().call("roster")).status).toBe(200);
  });
  it("hádání kódu zastaví", async () => {
    await turn(true);
    const thief = game.device(), tries = [];
    for (let i = 0; i < 9; i++) tries.push((await thief.call("tym", { kod: "ABCDE" + (i % 7 + 2) })).status);
    expect(tries).toEqual([...Array(8).fill(401), 429]);
    await turn(false);
  });
});

describe("limity PINu", () => {
  it("správné přihlášení se nepočítá, ani když jich je hodně", async () => {
    const phone = game.device();
    for (let i = 0; i < 3; i++) {
      for (let n = 0; n < 7; n++) expect(await login(phone, "0001")).toBe(401);
      expect(await login(phone, PIN)).toBe(200);
    }
    const { rows } = await game.db.query<{ attempts: number }>("select attempts from public.login_windows where scope like $1 and scope not like '%:%:%'", [adam.id + ":%"]);
    expect(rows).toEqual([{ attempts: 21 }]);
  });
  it("hádání z mnoha adres nezamkne hráče, který PIN zná", async () => {
    const vojta = await game.player("Vojta", 10);
    for (let i = 0; i < 60; i++) expect(await login(game.device(), "0" + (100 + i), vojta.id)).toBe(401);
    expect(await login(game.device(), PIN, vojta.id)).toBe(200);
    // Every other device gets only three tries from now on.
    const thief = game.device(), tries = [];
    for (let i = 0; i < 4; i++) tries.push(await login(thief, "000" + i, vojta.id));
    expect(tries).toEqual([401, 401, 401, 429]);
    expect(await login(thief, PIN, vojta.id)).toBe(429);
  });
  it("mnoho pokusů poslaných najednou limitem neproklouzne", async () => {
    const nela = await game.player("Nela", 3), thief = game.device();
    const tries = await Promise.all(Array.from({ length: 20 }, (_, i) => login(thief, "0" + (200 + i), nela.id)));
    expect(tries.filter(status => status === 401)).toHaveLength(8);
  });
});

it("vypnutý vstup rodičů odhlásí i ty, kdo už jsou uvnitř", async () => {
  const parent = game.device();
  await coach.call("admin/guest", { pin: "8264" });
  await parent.call("guest/login", { pin: "8264" });
  expect((await parent.call("guest/state")).status).toBe(200);
  config.features.guests = false;
  try { for (const path of ["guest/state", "guest/feed"]) expect((await parent.call(path)).status, path).toBe(401); }
  finally { config.features.guests = true; }
});

it("čtení stavu přihlášení neprodlužuje", async () => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 200 * 86400000);
  const { status, headers } = await adam.call("state");
  clock.mockRestore();
  expect(status).toBe(200);
  expect(headers.getSetCookie().filter(line => line.startsWith(PLAYER_COOKIE))).toEqual([]);
});
