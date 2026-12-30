import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { avatars } from "../avatars";
import { PIN, startGame, today, type Game } from "../../scripts/test-game";

// Players and parents, through the real API over a real database.
let game: Game;
type Player = Awaited<ReturnType<Game["player"]>>;
let adam: Player, kuba: Player;
const count = async (sql: string) => (await game.db.query<{ n: number }>("select count(*)::int as n from " + sql)).rows[0].n;

beforeAll(async () => {
  game = await startGame();
  adam = await game.player("Adam", 12);
  kuba = await game.player("Kuba", 9);
});
afterAll(() => game.close());

describe("přihlášení", () => {
  it("PIN si hráč nastaví jednou a do odpovědí se nedostane", async () => {
    const phone = game.device();
    expect((await phone.call("login", { player_id: adam.id, pin: "5937", confirm_pin: "5937" })).status).toBe(409);
    expect((await phone.call("login", { player_id: adam.id, pin: "5937" })).status).toBe(401);
    expect((await phone.call("login", { player_id: adam.id, pin: PIN })).status).toBe(200);
    expect(JSON.stringify([await adam.state(), (await phone.call("roster")).body])).not.toMatch(/pin_hash|[a-f0-9]{32}:/);
  });
  it("snadný a nepotvrzený PIN nepustí", async () => {
    const admin = await game.coach();
    await admin.call("admin/player", { name: "Nela", jersey_number: 3 });
    const phone = game.device(), id = (await phone.call("roster")).body.players.find((p: { name: string }) => p.name === "Nela").id;
    expect((await phone.call("login", { player_id: id, pin: "1234", confirm_pin: "1234" })).body.error).toMatch(/uhodl/);
    expect((await phone.call("login", { player_id: id, pin: "4826", confirm_pin: "4827" })).status).toBe(400);
  });
  it("po osmi chybách zavře jedno zařízení, druhé pustí", async () => {
    const thief = game.device("6.6.6.6");
    const tries = [];
    for (let i = 0; i < 9; i++) tries.push((await thief.call("login", { player_id: kuba.id, pin: "000" + i })).status);
    expect(tries).toEqual([401, 401, 401, 401, 401, 401, 401, 401, 429]);
    expect((await thief.call("login", { player_id: kuba.id, pin: PIN })).status).toBe(429);
    expect((await game.device().call("login", { player_id: kuba.id, pin: PIN })).status).toBe(200);
  });
  it("nový PIN od trenéra ukončí stará přihlášení", async () => {
    const eva = await game.player("Eva", 8);
    expect((await eva.call("state")).status).toBe(200);
    await (await game.coach()).call("admin/pin-reset", { id: eva.id });
    expect((await eva.call("state")).status).toBe(401);
    expect((await eva.call("login", { player_id: eva.id, pin: "7319", confirm_pin: "7319" })).status).toBe(200);
  });
  it("podvržená cookie a cizí stránka neprojdou", async () => {
    const fake = game.device(), [name, value] = [...adam.cookies][0];
    fake.cookies.set(name, value.slice(0, -2) + "xx");
    expect((await fake.call("state")).status).toBe(401);
    expect((await adam.call("training", {}, { origin: "https://jinde.example" })).status).toBe(403);
    expect((await adam.call("training", {}, { "content-type": "text/plain" })).status).toBe(415);
    expect((await adam.call("logout", {})).headers.getSetCookie()[0]).toMatch(/Max-Age=0/);
    await adam.call("login", { player_id: adam.id, pin: PIN });
    const cookie = (await game.device().call("login", { player_id: adam.id, pin: PIN })).headers.getSetCookie()[0];
    expect(cookie).toMatch(/HttpOnly/i);
  });
});

describe("tréninky", () => {
  it("body končí na stropech a stejné odeslání se nepočítá dvakrát", async () => {
    const id = randomUUID();
    const first = await adam.train({ nozicky: 100, drepy: 10 }, id);
    expect(first.body).toMatchObject({ ok: true, awarded_points: 120, goal_reached: false });
    expect(first.body.new_badges).toEqual(expect.arrayContaining(["first_log", "drill_nozicky_1"]));
    expect((await adam.train({ nozicky: 100, drepy: 10 }, id)).body).toMatchObject({ ok: true, awarded_points: 120, new_badges: [] });
    expect((await adam.train({ nozicky: 5 }, id)).status).toBe(409);
    expect((await adam.train({ nozicky: 100 })).body.awarded_points).toBe(60);
    const state = await adam.state();
    expect(state.logs).toHaveLength(2);
    expect(state).toMatchObject({ team_points: 180, team_today: 180, today });
    expect(state.events.filter(e => e.kind === "training")).toHaveLength(2);
    expect(state.events.some(e => e.kind === "full_day")).toBe(true);
  });
  it("souběžné zápisy se neztratí a strop drží", async () => {
    const tonda = await game.player("Tonda", 15);
    const before = (await adam.state()).team_points;
    const replies = await Promise.all([...Array(8)].flatMap(() => [tonda.train({ nozicky: 30 }), kuba.train({ nozicky: 20 })]));
    expect(replies.filter(r => r.status !== 200).map(r => r.body)).toEqual([]);
    const { rankings, team_points } = await adam.state(), of = (id: string) => rankings.find(p => p.id === id)!.stats;
    expect(of(tonda.id)).toMatchObject({ points: 180, amounts: { nozicky: 240 } });
    expect(of(kuba.id).points).toBe(160);
    expect(team_points).toBe(before + 340);
  });
  it("stejné ID poslané najednou se uloží jednou", async () => {
    const id = randomUUID(), logs = await count("public.training_logs");
    await Promise.all([1, 2, 3].map(() => kuba.train({ drepy: 1 }, id)));
    expect(await count("public.training_logs")).toBe(logs + 1);
  });
  it("cizí zápis nejde smazat ani přepsat, vlastní jen do 15 minut", async () => {
    const mine = randomUUID();
    await adam.train({ drepy: 3 }, mine);
    expect((await kuba.send("delete-log", { id: mine })).status).toBe(404);
    expect((await kuba.train({ drepy: 1 }, mine)).status).toBe(409);
    expect((await adam.send("delete-log", { id: mine })).status).toBe(200);
    const late = randomUUID();
    await adam.train({ drepy: 3 }, late);
    game.later(16);
    expect((await adam.send("delete-log", { id: late })).status).toBe(403);
    game.later(0);
  });
  it("odmítne nesmysly, cizí hráče a příliš mnoho", async () => {
    for (const amounts of [{}, { nozicky: 0 }, { nozicky: 301 }, { nozicky: -1 }, { nozicky: 1.5 }, { nozicky: "5" }, { kliky: 5 }])
      expect((await adam.train(amounts as never)).status, JSON.stringify(amounts)).toBe(400);
    expect((await adam.send("training", { id: randomUUID(), amounts: { drepy: 1 }, expected_player_id: kuba.id })).status).toBe(409);
    expect((await adam.train({ nozicky: 300 })).body.awarded_points).toBe(0);
    expect((await adam.train({ nozicky: 1 })).body.error).toMatch(/zapsáno dost/);
  });
  it("smazaný trénink vezme body, ale ne odznak", async () => {
    const jan = await game.player("Jan", 21), id = randomUUID();
    expect((await jan.train({ nozicky: 200 }, id)).body.new_badges).toContain("full_day_1");
    await jan.send("delete-log", { id });
    const state = await jan.state();
    expect(state.rankings.find(p => p.id === jan.id)!.stats.points).toBe(0);
    expect(state.badges.map(b => b.code)).toContain("full_day_1");
    expect(state.events.some(e => e.player_id === jan.id && (e.kind === "training" || e.kind === "full_day"))).toBe(false);
  });
});

describe("Kabina, přihrávky a nálezy", () => {
  it("jedna reakce na příspěvek, žádná na vlastní, odznak za první", async () => {
    const { events } = await adam.state();
    const own = events.find(e => e.player_id === adam.id)!, other = events.find(e => e.player_id === kuba.id && e.kind === "training")!;
    expect((await adam.send("reaction", { event_id: own.id, emoji: "🔥", enabled: true })).status).toBe(403);
    expect((await adam.send("reaction", { event_id: other.id, emoji: "🦄", enabled: true })).status).toBe(400);
    expect((await adam.send("reaction", { event_id: "nic", emoji: "🔥", enabled: true })).status).toBe(404);
    expect((await adam.send("reaction", { event_id: other.id, emoji: "🔥", enabled: true })).body.new_badges).toEqual(["cheer_1"]);
    expect((await adam.send("reaction", { event_id: other.id, emoji: "👏", enabled: true })).body.new_badges).toEqual([]);
    const after = await adam.state();
    expect(after.cheers).toBe(1);
    expect(after.events.find(e => e.id === other.id)!.reactions).toEqual([{ emoji: "👏", players: [{ id: adam.id, name: "Adam" }] }]);
  });
  it("stránky Kabiny na sebe navazují bez děr a opakování", async () => {
    const seen: string[] = [];
    let cursor: string | null = "";
    while (cursor !== null) {
      const { events, next_cursor }: { events: { id: string }[]; next_cursor: string | null } = (await adam.call("feed" + (cursor && "?cursor=" + cursor))).body;
      seen.push(...events.map(e => e.id));
      cursor = next_cursor;
    }
    expect(seen.length).toBeGreaterThan(30);
    expect(new Set(seen).size).toBe(seen.length);
    expect(seen.length).toBe(await count("public.feed_events"));
    expect((await adam.call("feed?cursor=xx")).status).toBe(400);
  });
  it("přihrávka jednou denně, vrátí se jedním klepnutím", async () => {
    expect((await adam.send("pass", { to: kuba.id })).body.new_badges).toEqual(["pass_1"]);
    expect((await adam.send("pass", { to: kuba.id })).status).toBe(409);
    expect((await adam.send("pass", { to: adam.id })).status).toBe(400);
    const [waiting] = (await kuba.state()).passes!.waiting;
    expect(waiting.from).toBe(adam.id);
    expect((await adam.send("pass-back", { id: waiting.id })).status).toBe(404);
    expect((await kuba.send("pass-back", { id: waiting.id })).body.new_badges).toEqual(expect.arrayContaining(["pass_1", "pass_back"]));
    expect((await kuba.state()).passes).toMatchObject({ sent_today: [adam.id], waiting: [], sent: 1, returned: 1 });
    expect((await adam.state()).passes!.waiting).toHaveLength(1);
    await adam.send("pass-seen");
    expect((await adam.state()).passes!.waiting).toEqual([]);
  });
  it("nález, obrázek a nošený odznak", async () => {
    expect((await kuba.send("deed", { id: "mic" })).body.new_badges).toEqual(["secret_mic"]);
    expect((await kuba.send("deed", { id: "mic" })).body.new_badges).toEqual([]);
    expect((await kuba.send("deed", { id: "party" })).status).toBe(400);
    expect((await kuba.send("avatar", { avatar: avatars[0].id })).body.new_badges).toEqual(["avatar"]);
    expect((await kuba.send("avatar", { avatar: "../x" })).status).toBe(400);
    expect((await kuba.send("wear", { badge: "points_3" })).status).toBe(400);
    expect((await kuba.send("wear", { badge: "secret_mic" })).status).toBe(200);
    expect(await kuba.state()).toMatchObject({ worn: "secret_mic", deeds: { mic: today }, me: { avatar: avatars[0].id } });
    // Before the goal the celebration has not happened, so nothing is stored.
    await kuba.send("party");
    expect((await kuba.state()).deeds).toEqual({ mic: today });
  });
});

describe("rodiče", () => {
  it("vstup je zavřený, dokud trenér nedá PIN; host jen čte", async () => {
    const parent = game.device(), admin = await game.coach();
    expect((await parent.call("guest/login", { pin: "8264" })).status).toBe(403);
    expect((await admin.call("admin/guest", { pin: "8264" })).body.guest.open).toBe(true);
    expect((await parent.call("guest/login", { pin: "8265" })).status).toBe(401);
    expect((await parent.call("guest/login", { pin: "8264" })).status).toBe(200);
    const { status, body } = await parent.call("guest/state");
    expect(status).toBe(200);
    expect(body).toMatchObject({ guest: true, passes: null, me: { name: "Host" }, logs: [], badges: [] });
    expect(body.rankings.length).toBeGreaterThan(2);
    const before = await count("public.reactions");
    for (const path of ["training", "reaction", "pass", "deed", "avatar", "wear", "party", "delete-log"])
      expect((await parent.call(path, { expected_player_id: adam.id, id: randomUUID() })).status, path).toBe(401);
    for (const path of ["state", "feed", "admin", "admin/export"]) expect((await parent.call(path)).status, path).toBe(401);
    expect(await count("public.reactions")).toBe(before);
    await admin.call("admin/guest", { pin: null });
    expect((await parent.call("guest/state")).status).toBe(401);
  });
});

it("chyba databáze se hráči ukáže srozumitelně a bez podrobností", async () => {
  const silent = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "spatny-klic");
  const { status, body } = await game.device().call("roster");
  expect([status, body.error]).toEqual([503, "Spojení se nepovedlo. Zkus to za chvilku."]);
  silent.mockRestore();
});
