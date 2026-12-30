import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { vi } from "vitest";
import type { ChallengeConfig } from "../lib/config-types";
import { dayOf, shiftDay } from "../lib/scoring";
import type { Amounts, PlayerState, Settings } from "../lib/types";
import { openDatabase, serveDatabase } from "./local-db.mjs";
import config from "./test-config";

export const COACH_PIN = "739182";
export const PIN = "4826";
export const today = dayOf(new Date());
const MINUTE = 60_000;

/** The real API over a real database in memory. The challenge has been running for ten days unless `settings` say otherwise. */
export async function startGame(settings: Partial<Settings> = {}) {
  const db = await openDatabase({ settings: { start_date: shiftDay(today, -10), end_date: shiftDay(today, 10), ...settings } });
  const api = await serveDatabase(db);
  const env = {
    SUPABASE_URL: api.url, SUPABASE_SERVICE_ROLE_KEY: api.key, ADMIN_PIN: COACH_PIN, APP_SECRET: "x".repeat(40),
    VERCEL: "", VERCEL_ENV: "", QA_CLOCK_OFFSET: "",
  };
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  let route = await import("../app/api/[...path]/route");
  /** The same database under a newly deployed version with these settings changed. */
  async function redeploy(change: Partial<ChallengeConfig>) {
    vi.resetModules();
    vi.doMock("../vyzva.config", async original => ({ default: { ...(await original<typeof import("../vyzva.config")>()).default, ...change } }));
    route = await import("../app/api/[...path]/route");
  }
  let addresses = 0;

  /** One device with its own cookies and address. */
  function device(address = `10.0.0.${++addresses}`) {
    const cookies = new Map<string, string>();
    async function call(path: string, body?: object, headers: Record<string, string> = {}) {
      const request = new NextRequest("http://127.0.0.1/api/" + path, {
        method: body ? "POST" : "GET", body: body && JSON.stringify(body),
        headers: { "content-type": "application/json", "x-forwarded-for": address, cookie: [...cookies].map(c => c.join("=")).join("; "), ...headers },
      });
      const response = await route[body ? "POST" : "GET"](request, { params: Promise.resolve({ path: path.split("?")[0].split("/") }) });
      for (const line of response.headers.getSetCookie()) {
        const [, name, value] = /^([^=]+)=([^;]*)/.exec(line)!;
        if (value) cookies.set(name, value); else cookies.delete(name);
      }
      const text = await response.text();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return { status: response.status, body: (/^[[{]/.test(text) ? JSON.parse(text) : text) as any, headers: response.headers };
    }
    return { call, cookies };
  }
  async function coach() {
    const me = device();
    await me.call("admin/login", { pin: COACH_PIN });
    return me;
  }
  /** Adds a player to the roster and signs in. */
  async function player(name: string, jersey_number: number) {
    await (await coach()).call("admin/player", { name, jersey_number });
    const me = device(), id: string = (await me.call("roster")).body.players.find((p: { name: string }) => p.name === name).id;
    await me.call("login", { player_id: id, pin: PIN, confirm_pin: PIN });
    const send = (path: string, body: object = {}) => me.call(path, { expected_player_id: id, ...body });
    return {
      id, ...me, send,
      train: (amounts: Amounts, training = randomUUID() as string, expected_day?: string) => send("training", { id: training, amounts, expected_day }),
      state: async () => (await me.call("state")).body as PlayerState,
    };
  }
  return {
    db, device, coach, player, redeploy,
    later: (minutes: number) => { vi.stubEnv("QA_CLOCK_OFFSET", String(minutes * MINUTE)); },
    /** Minutes from now to today's noon by the team's clock: a test that starts there never runs into midnight. */
    noon: () => { const [h, m] = new Date().toLocaleTimeString("en-GB", { timeZone: config.timezone }).split(":").map(Number); return 12 * 60 - h * 60 - m; },
    close: async () => { api.close(); await db.close(); vi.unstubAllEnvs(); },
  };
}
export type Game = Awaited<ReturnType<typeof startGame>>;
