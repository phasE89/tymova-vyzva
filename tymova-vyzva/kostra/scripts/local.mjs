// The game on this computer with its own database, no account needed.
//   node scripts/local.mjs             the team from vyzva.config.ts; data stay in .local-db
//   node scripts/local.mjs --ukazka    a made-up team with a few days of trainings, new at every start
//   ... --ukazka --termin              the same in the real term of the challenge, with the badges for its dates
//   ... --ukazka --hracu 16            another number of made-up children than `players` in vyzva.config.ts
//   ... --start                        runs the built version (npm run build) instead of the development one
//   ... --otevrit                      opens the browser when the game is ready (spustit-ukazku.cmd and .command)
// PORT, ADMIN_PIN and QA_FORCE_CLOCK=2027-01-10T17:00:00+01:00 (the server lives in that moment) can be set.
import { load, loadConfig, stop } from "./prostredi.mjs";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

await loadConfig();
const { openDatabase, serveDatabase } = await load("./local-db.mjs"), { realMoment, sampleDates, seedSample } = await load("./ukazka.mjs");
const root = fileURLToPath(new URL("..", import.meta.url));
const sample = process.argv.includes("--ukazka"), mode = process.argv.includes("--start") ? "start" : "dev";
const port = process.env.PORT || "3020", pin = process.env.ADMIN_PIN || "2468";
const moment = process.env.QA_FORCE_CLOCK ? Date.parse(process.env.QA_FORCE_CLOCK) : sample && process.argv.includes("--termin") ? realMoment() : Date.now();
const offset = moment - Date.now();
if (Number.isNaN(offset)) stop(`QA_FORCE_CLOCK je „${process.env.QA_FORCE_CLOCK}“. Napiš čas takhle: 2027-01-10T17:00:00+01:00`);

const db = await openDatabase(sample ? { settings: sampleDates(new Date(Date.now() + offset)) } : { directory: root + ".local-db" }).catch(error => stop(error.message));
const api = await serveDatabase(db);
const next = spawn(process.execPath, [createRequire(import.meta.url).resolve("next/dist/bin/next"), mode, ...(mode === "dev" ? ["--webpack"] : []),
  "--hostname", "127.0.0.1", "--port", port], {
  cwd: root, stdio: "inherit",
  env: {
    ...process.env, SUPABASE_URL: api.url, SUPABASE_SERVICE_ROLE_KEY: api.key, ADMIN_PIN: pin, QA_CLOCK_OFFSET: String(offset),
    // A fixed key keeps the browser signed in between starts of the local game.
    APP_SECRET: process.env.APP_SECRET || (sample ? randomBytes(32).toString("hex") : "jen-pro-mistni-zkouseni-na-tomhle-pocitaci"),
  },
});
let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { stopping = true; next.kill(signal); });
next.once("exit", async code => {
  if (code && !stopping) console.error(`\nHra skončila s chybou, důvod je o pár řádků výš. Když je port ${port} obsazený, spusť ji na jiném: PORT=${Number(port) + 1}`
    + "\n„Another next dev server is already running“ znamená, že hra z téhle složky už běží v jiném okně. Tu nejdřív zastav (Ctrl+C)."
    + (mode === "start" ? "\nKdyž chybí sestavená verze, spusť nejdřív: npm run build" : ""));
  api.close();
  await db.close();
  process.exit(stopping ? 0 : code ?? 0);
});

const url = "http://127.0.0.1:" + port;
console.log(`\nHra: ${url}\nSpráva: ${url}/admin, PIN ${pin}`);
if (sample) await seedSample(url, pin).then(console.log, error => console.error("Ukázkový tým se nepovedlo naplnit:", error.message, "\nZkus to spustit znovu."));
if (process.argv.includes("--otevrit")) {
  const [command, ...args] = { win32: ["cmd", "/c", "start", "", url], darwin: ["open", url] }[process.platform] ?? ["xdg-open", url];
  spawn(command, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
  console.log("Hru vypneš zavřením tohohle okna.");
}
