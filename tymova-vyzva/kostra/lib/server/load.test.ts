import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { shiftDay } from "../scoring";
import type { AdminState, PlayerState } from "../types";
import { startGame, today, type Game } from "../../scripts/test-game";

// How much is read and sent: an open screen asks every few seconds, for the whole team and the whole challenge.
let game: Game, coach: Awaited<ReturnType<Game["coach"]>>;
type Player = Awaited<ReturnType<Game["player"]>>;
let adam: Player, kuba: Player;
let answers: { name: string; body: Record<string, unknown> }[] = [];
beforeAll(async () => {
  game = await startGame();
  [coach, adam, kuba] = [await game.coach(), await game.player("Adam", 12), await game.player("Kuba", 9)];
  await game.db.query(`insert into public.training_logs
    select gen_random_uuid(), p.id, '{"drepy": 5, "plank": 30}', 15, 15, $1::date - n % 9, ($1::date - n % 9)::timestamptz + n * interval '1 minute'
    from public.players p, generate_series(1, 130) n`, [shiftDay(today, -1)]);
  const real = fetch;
  vi.stubGlobal("fetch", async (...args: Parameters<typeof fetch>) => {
    const answer = await real(...args);
    answers.push({ name: String(args[0]).split("/").at(-1)!, body: await answer.clone().json() });
    return answer;
  });
});
beforeEach(() => { answers = []; });
afterAll(async () => { vi.unstubAllGlobals(); await game.close(); });
const again = async (who: Player, rev: string) => (await who.call("state?rev=" + encodeURIComponent(rev))).body as PlayerState | { same: true; version: string };

it("beze změny pošle jen „nic nového“, po změně celý stav", async () => {
  let { rev } = await adam.state();
  answers = [];
  expect(await again(adam, rev)).toEqual({ same: true, version: expect.any(String) });
  expect(answers.map(a => a.name)).not.toContain("challenge_page");
  // Somebody trained, somebody clapped, the coach changed the settings: each one is news.
  const event_id = (await kuba.train({ drepy: 1 })).status === 200 && (await kuba.state()).events[0].id;
  // The first clap also wins a badge; the second one changes nothing but itself.
  await adam.send("reaction", { event_id, emoji: "🔥", enabled: true });
  for (const change of [
    () => kuba.train({ drepy: 1 }), () => adam.send("reaction", { event_id, emoji: "👏", enabled: true }),
    () => coach.call("admin/settings", { streak_min_points: 50 }), () => coach.call("admin/player", { name: "Eva", jersey_number: 8 }),
  ]) {
    ({ rev } = await adam.state());
    await change();
    expect(await again(adam, rev)).toMatchObject({ me: { name: "Adam" }, rev: expect.any(String) });
  }
});
it("značka platí jen pro svého hráče, svůj den a přihlášeného", async () => {
  const { rev } = await adam.state();
  expect(await again(kuba, rev)).toMatchObject({ me: { name: "Kuba" } });
  expect(await again(adam, "nesmysl")).toMatchObject({ me: { name: "Adam" } });
  game.later(24 * 60);
  expect(await again(adam, rev)).toMatchObject({ me: { name: "Adam" }, today: shiftDay(today, 1) });
  game.later(0);
  expect((await game.device().call("state?rev=" + rev)).status).toBe(401);
  await coach.call("admin/pin-reset", { id: adam.id });
  expect((await adam.call("state?rev=" + rev)).status).toBe(401);
  await adam.call("login", { player_id: adam.id, pin: "4826", confirm_pin: "4826" });
});
it("cizí tréninky databáze pošle jen jako součty a statistiky sedí", async () => {
  const { rankings, logs, team_points } = await adam.state(), [page] = answers.filter(a => a.name === "challenge_page");
  expect((page.body.training_logs as { player_id: string }[]).every(l => l.player_id === adam.id)).toBe(true);
  expect(logs).toHaveLength(130);
  expect(JSON.stringify(page.body).split("awarded_points").length - 1).toBe(130);
  const mine = rankings.find(p => p.id === adam.id)!.stats;
  expect(mine).toMatchObject({ points: 130 * 15, amounts: { drepy: 650, plank: 3900 }, active_days: 9, longest_streak: 9, full_days: 9, streak: 9 });
  expect(team_points).toBe(rankings.reduce((sum, p) => sum + p.stats.points, 0));
});
it("trenér dostane posledních 200 tréninků a starší na dotaz", async () => {
  const { logs, logs_total } = (await coach.call("admin")).body as AdminState;
  expect(logs).toHaveLength(200);
  expect(logs_total).toBeGreaterThan(259);
  expect([...logs].sort((a, b) => b.log_date.localeCompare(a.log_date) || Date.parse(b.created_at) - Date.parse(a.created_at))).toEqual(logs);
  const oldest = shiftDay(today, -9), ask = async (query: string) => (await coach.call("admin/logs?" + query)).body as { logs: AdminState["logs"]; total: number };
  const one = await ask(`player=${kuba.id}&day=${oldest}`);
  expect(one.total).toBe(one.logs.length);
  expect(one.logs.length).toBeGreaterThan(10);
  expect(one.logs.every(l => l.player_id === kuba.id && l.log_date === oldest)).toBe(true);
  expect((await ask("player=" + kuba.id)).logs.length).toBeGreaterThan(129);
  expect((await coach.call("admin/logs?player=" + randomUUID())).body).toEqual({ logs: [], total: 0 });
  expect((await coach.call("admin/logs?day=vcera")).status).toBe(400);
});
