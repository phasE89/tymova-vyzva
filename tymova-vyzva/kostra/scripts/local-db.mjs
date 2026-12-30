// A PostgreSQL inside Node (PGlite) that answers like Supabase: POST /rest/v1/rpc/<function>. For trying the game
// and for the tests; nothing to install, no account.
import { randomBytes } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { databaseSql } from "./databaze.mjs";

/** directory: where the data stay; without it they live in memory. settings: changes of the first settings row. */
export async function openDatabase({ directory, settings } = {}) {
  if (directory) await lock(directory);
  const db = await PGlite.create(directory ? join(directory, "data") : undefined);
  const { rows: [{ ready }] } = await db.query("select to_regclass('public.settings') is not null as ready");
  if (!ready) {
    // The three roles every Supabase project has, and everything new open to them as in many projects: the schema
    // must take it back.
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
      alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
      alter default privileges in schema public grant all on functions to anon, authenticated, service_role;`);
    await db.exec(await databaseSql(settings));
  }
  return db;
}

/** Two processes writing to one folder would break the data, so the folder belongs to one of them. */
async function lock(directory) {
  await mkdir(directory, { recursive: true });
  const file = join(directory, "pid"), owner = Number(await readFile(file, "utf8").catch(() => 0));
  if (owner && owner !== process.pid && isRunning(owner)) throw new Error(`Databázi ve složce ${directory} už používá jiná spuštěná hra (proces ${owner}). Nejdřív ji ukonči klávesami Ctrl+C.`);
  await writeFile(file, String(process.pid));
  process.once("exit", () => { void rm(file, { force: true }); });
}
function isRunning(pid) {
  try { process.kill(pid, 0); return true; } catch (error) { return error.code === "EPERM"; }
}

export async function serveDatabase(db) {
  const key = randomBytes(24).toString("hex");
  const { rows } = await db.query("select proname as name, proargnames as args from pg_proc where pronamespace = 'public'::regnamespace and proname like 'challenge%'");
  const functions = new Map(rows.map(row => [row.name, row.args ?? []]));
  await db.exec("set role service_role");
  const server = createServer(async (request, response) => {
    const send = (status, body) => response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body ?? null));
    const name = /^\/rest\/v1\/rpc\/(\w+)$/.exec(request.url ?? "")?.[1];
    if (request.headers.apikey !== key || !functions.has(name)) return send(404, { message: "not found" });
    try {
      let body = "";
      for await (const chunk of request) body += chunk;
      const input = JSON.parse(body), args = functions.get(name).filter(arg => arg in input);
      const values = args.map(arg => input[arg] !== null && typeof input[arg] === "object" ? JSON.stringify(input[arg]) : input[arg]);
      const { rows: [row] } = await db.query(`select public.${name}(${args.map((arg, i) => `${arg} => $${i + 1}`).join(", ")}) as result`, values);
      send(200, row.result);
    } catch (error) { send(400, { code: error.code, message: error.message }); }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  return { url: "http://127.0.0.1:" + server.address().port, key, close: () => server.close() };
}
