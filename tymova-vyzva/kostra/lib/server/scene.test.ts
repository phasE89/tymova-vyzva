import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { startGame, today, type Game } from "../../scripts/test-game";

// The coach changes `scene` in the middle of the challenge and deploys: the same database, a new version.
let game: Game;
beforeAll(async () => { game = await startGame(); });
afterAll(async () => { await game.close(); vi.doUnmock("../../vyzva.config"); vi.resetModules(); });

it("změna scény nikomu nevezme získaný odznak a nová scéna rozdává svoje", async () => {
  const adam = await game.player("Adam", 12), kuba = await game.player("Kuba", 9);
  expect((await adam.send("deed", { id: "mic" })).body.new_badges).toEqual(["secret_mic"]);
  await adam.send("wear", { badge: "secret_mic" });
  const codes = async (who: typeof adam) => (await who.state()).badges.map(b => b.code).filter(code => code.startsWith("secret_"));

  await game.redeploy({ scene: "draha" });
  expect((await adam.send("deed", { id: "lampa" })).status).toBe(400);
  expect((await adam.send("deed", { id: "kolik" })).body.new_badges).toEqual(["secret_kolik"]);
  // Every save settles the badges anew.
  expect((await adam.train({ nozicky: 10 })).status).toBe(200);
  expect((await kuba.train({ nozicky: 10 })).status).toBe(200);
  expect(await adam.state()).toMatchObject({ worn: "secret_mic", deeds: { mic: today, kolik: today } });
  expect((await codes(adam)).sort()).toEqual(["secret_kolik", "secret_mic"]);
  expect(await codes(kuba)).toEqual([]);
  // Taken off and put on again, like any other badge.
  await adam.send("wear", { badge: null });
  expect((await adam.send("wear", { badge: "secret_mic" })).status).toBe(200);

  await game.redeploy({ scene: "hriste", motif: "fotbal" });
  expect((await adam.send("deed", { id: "mic" })).body.new_badges).toEqual([]);
  expect((await codes(adam)).sort()).toEqual(["secret_kolik", "secret_mic"]);
});
