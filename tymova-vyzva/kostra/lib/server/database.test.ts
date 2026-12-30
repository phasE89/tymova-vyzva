import { randomUUID } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openDatabase } from "../../scripts/local-db.mjs";

// The database by itself: what it refuses even when the server makes a mistake.
let db: PGlite;
const a = randomUUID(), b = randomUUID(), at = "2027-01-05T10:00:00Z";
const commit = async (changes: object, revision?: number) => {
  const now = (await db.query<{ revision: number }>("select revision::int from public.settings")).rows[0].revision;
  return (await db.query<{ ok: boolean }>("select public.challenge_commit($1, $2) as ok", [revision ?? now, JSON.stringify(changes)])).rows[0].ok;
};
const training = (change: object = {}) => ({
  id: randomUUID(), player_id: a, amounts: { drepy: 5 }, raw_points: 10, awarded_points: 10, log_date: "2027-01-05", created_at: at, ...change,
});

beforeAll(async () => {
  db = await openDatabase();
  await db.query("insert into public.players(id, name, jersey_number) values ($1, 'Adam', 12), ($2, 'Kuba', 9)", [a, b]);
});
afterAll(() => db.close());

describe("práva", () => {
  it("veřejný klíč nečte, nezapisuje a nevolá nic; všude je zapnuté RLS", async () => {
    const tables = (await db.query<{ name: string; secured: boolean }>(
      "select relname as name, relrowsecurity as secured from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'")).rows;
    expect(tables.length).toBe(10);
    expect(tables.filter(t => !t.secured)).toEqual([]);
    const open = (await db.query(`select r.role, c.relname from pg_class c cross join (values ('anon'), ('authenticated')) r(role)
      where c.relnamespace = 'public'::regnamespace and c.relkind in ('r','S')
        and (has_table_privilege(r.role, c.oid, 'select, insert, update, delete, truncate') or (c.relkind = 'S' and has_sequence_privilege(r.role, c.oid, 'usage, select, update')))`)).rows;
    expect(open).toEqual([]);
    const callable = (await db.query(`select r.role, p.proname from pg_proc p cross join (values ('anon'), ('authenticated')) r(role)
      where p.pronamespace = 'public'::regnamespace and has_function_privilege(r.role, p.oid, 'execute')`)).rows;
    expect(callable).toEqual([]);
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      await expect(db.query("select * from public.players")).rejects.toThrow(/permission denied/);
      await expect(db.query("select public.challenge_players()")).rejects.toThrow(/permission denied/);
      await db.exec("reset role");
    }
  });
});

describe("kontroly", () => {
  it("odmítne nesmyslná čísla", async () => {
    for (const amounts of [{ drepy: -1 }, { drepy: 1.5 }, { drepy: "5" }, { Drepy: 5 }, [5], { drepy: null }, 5])
      await expect(commit({ training_logs: [training({ amounts })] }), JSON.stringify(amounts)).rejects.toThrow();
    await expect(commit({ training_logs: [training({ awarded_points: 11 })] })).rejects.toThrow(/check/);
    await expect(commit({ training_logs: [training({ awarded_points: -1 })] })).rejects.toThrow(/check/);
  });
  it("změna ze staré revize se neuloží a chybná se neuloží ani zčásti", async () => {
    expect(await commit({ training_logs: [training()] }, 9999)).toBe(false);
    await expect(commit({
      players: [{ id: a, name: "Jiný", jersey_number: 12, deeds: {}, is_active: true, is_coach: false, created_at: at }], training_logs: [training({ awarded_points: 99 })],
    })).rejects.toThrow();
    expect((await db.query("select name from public.players where id = $1", [a])).rows).toEqual([{ name: "Adam" }]);
    expect((await db.query("select * from public.training_logs")).rows).toEqual([]);
  });
  it("zápis nejde přepsat zápisem jiného hráče", async () => {
    const mine = training();
    expect(await commit({ training_logs: [mine] })).toBe(true);
    await expect(commit({ training_logs: [{ ...mine, player_id: b, amounts: { drepy: 1 } }] })).rejects.toThrow(/another player/);
  });
  it("s tréninkem zmizí i jeho příspěvek a reakce", async () => {
    const log = training(), post = "training-" + log.id;
    await commit({ training_logs: [log], feed_events: [{ id: post, player_id: a, kind: "training", data: {}, log_id: log.id, created_at: at }] });
    await db.query("select public.challenge_react($1, $2, '👏', true)", [b, post]);
    await commit({ removed: { training_logs: [log.id] } });
    expect((await db.query("select 1 from public.feed_events where id = $1", [post])).rows).toEqual([]);
    expect((await db.query("select 1 from public.reactions")).rows).toEqual([]);
  });
});
