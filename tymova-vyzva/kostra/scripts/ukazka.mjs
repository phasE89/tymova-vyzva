// A made-up team on the ninth day of the challenge, sooner in a very short one (UKAZKA_DEN chooses another day).
// Everything goes through the game's own API, so points, badges and posts come out exactly as they would from real players.
import { randomUUID } from "node:crypto";
import { challengeLength, drillsBest } from "../lib/goal.ts";
import config from "../vyzva.config.ts";
import { stop } from "./prostredi.mjs";

const LENGTH = Math.max(2, challengeLength(config.start, config.end)), PLAYED = Math.min(8, Math.max(1, LENGTH - 2));
// More drills or fewer days would give everybody full days and the goal at once; the way to it is what the sample is for.
const PACE = Math.min(1, 2 * config.dailyPointCap / drillsBest(config.drills, {})) * Math.min(1, LENGTH / (2 * PLAYED));
const dayOf = at => new Intl.DateTimeFormat("sv-SE", { timeZone: config.timezone }).format(at);
const shift = (day, n) => new Date(Date.parse(day + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
/** Which day of the challenge today is: the one after PLAYED, or UKAZKA_DEN: a number (0 is the day before the start), posledni, po. */
const wanted = process.env.UKAZKA_DEN ?? String(PLAYED + 1);
const DAY = { posledni: LENGTH, po: LENGTH + 1 }[wanted] ?? Number(wanted);
if (!Number.isInteger(DAY) || DAY < -30 || DAY > LENGTH + 30) stop(`UKAZKA_DEN je „${wanted}“. Napiš číslo dne od 0 (den před začátkem) do ${LENGTH}, nebo posledni, nebo po.`);
/** Noon of the day DAY in the real term, for the sample with --termin: its own dates and the badges for them. */
export const realMoment = () => Date.parse(shift(config.start, DAY - 1) + "T12:00:00Z");
/** The challenge as long as in the config, moved so that today is its day DAY. */
export function sampleDates(now) {
  const start_date = shift(dayOf(now), 1 - DAY);
  return { start_date, end_date: shift(start_date, LENGTH - 1) };
}

// name, shirt, how much of the daily caps, days with a training (x; the last sign is today), has a PIN, picture
const team = [
  ["Adam", 12, 0.56, "xxxxxxxx.", true, "kulich"], ["Eliška", 8, 0.62, "xxxx.xxxx", true, "copanek"], ["Kuba", 9, 0.45, "x.xxxxxxx", true, "ksiltovka"],
  ["Nela", 3, 0.5, "xx.xx.xxx", true, "drdulky"], ["Matěj", 7, 0.4, "xxxxx....", true, "bryle"], ["Ondra", 4, 0.36, ".xx.xx.x.", true],
  ["Vojta", 10, 0.3, "..xx..x.x", true, "jezura"], ["Tonda", 15, 0.2, "...x.....", false],
];
// The same team as girls, with `girls: true` in vyzva.config.ts.
const girls = { Adam: ["Ema", "satek"], Kuba: ["Klára", "sponka"], Matěj: ["Julie", "kudrliny"], Ondra: ["Anna"], Vojta: ["Týna", "uzliky"], Tonda: ["Zoe"] };
if (config.girls) for (const p of team) [p[0], p[5]] = girls[p[0]] ?? [p[0], p[5]];
// `players` in the settings, or --hracu 16: more children train like the first ones, each a bit differently. The last one stays without a PIN.
const more = (config.girls ? "Sofie Lucie Adéla Tereza Natálie Karolína Barbora Laura Markéta Veronika Simona Alice Kristýna Nikola Magda Amálie"
  : "Marek Petr David Filip Honza Jakub Lukáš Tomáš Šimon Daniel Michal Pavel Dominik Robin Viktor Kryštof").split(" ");
const LEAST = team.length, MOST = LEAST + more.length, asked = process.argv.indexOf("--hracu"), size = asked < 0 ? Math.min(MOST, Math.max(LEAST, config.players ?? LEAST)) : Number(process.argv[asked + 1]);
if (!Number.isInteger(size) || size < LEAST || size > MOST) stop(`Za --hracu napiš počet dětí od ${LEAST} do ${MOST}, třeba --hracu 16.`);
for (const [i, name] of more.slice(0, size - LEAST).entries()) {
  const [, , share, days] = team[i % 7];
  team.splice(-1, 0, [name, 16 + i, share * 0.9, days.slice(i % 5) + days.slice(0, i % 5), true]);
}
const PIN = "2580", PARENTS = "1357";

export async function seedSample(url, adminPin) {
  await answering(url);
  const coach = client(url);
  await coach("admin/login", { pin: adminPin });
  for (const [name, jersey_number] of team) await coach("admin/player", { name, jersey_number });
  const { players, settings, today } = await coach("roster");
  const people = team.map(([name, , share, days, hasPin, face], order) => ({ ...players.find(p => p.name === name), share, days, hasPin, face, order }));

  const amounts = (share, day) => Object.fromEntries(config.drills.filter(d => !d.retired).map((d, i) => {
    // Everybody has a favourite drill and better and worse days, the same at every start.
    const wave = 0.75 + 0.25 * Math.sin(day * 2.1 + i * 1.7 + share * 9);
    return [d.key, Math.min(d.maxPerLog, Math.round(d.dailyCap * share * PACE * wave / d.per) * d.per)];
  }));
  for (let day = 0; day < Math.min(PLAYED, DAY - 1); day++) for (const p of people) {
    if (p.days[day] === "x") await coach("admin/log", { create: true, id: randomUUID(), player_id: p.id, log_date: shift(settings.start_date, day), amounts: amounts(p.share, day + p.order) });
  }
  const signedIn = [];
  for (const p of people.filter(p => p.hasPin)) {
    const player = client(url);
    await player("login", { player_id: p.id, pin: PIN, confirm_pin: PIN });
    const send = (path, body) => player(path, { ...body, expected_player_id: p.id });
    if (p.face) await send("avatar", { avatar: p.face });
    signedIn.push({ ...p, send, read: path => player(path) });
  }
  for (const [i, p] of signedIn.entries()) {
    const { events } = await p.read("feed");
    for (const [n, event] of events.filter(e => e.player_id !== p.id).entries()) {
      if ((n + i) % 3 === 0) await p.send("reaction", { event_id: event.id, emoji: config.reactions[(n + i) % config.reactions.length][0], enabled: true });
    }
    if (config.features.passes && i > 0) await p.send("pass", { to: signedIn[i % 2 ? 0 : i - 1].id });
    const { badges } = await p.read("state");
    if (badges.length && i % 2 === 0) await p.send("wear", { badge: badges[(i * 3) % badges.length].code });
  }
  if (DAY >= 1 && DAY <= LENGTH) for (const p of signedIn) if (p.days.at(-1) === "x") await p.send("training", { id: randomUUID(), amounts: amounts(p.share, p.order) });
  if (config.features.guests) await coach("admin/guest", { pin: PARENTS });
  return `Ukázka z ${today}: ${config.girls ? "hráčky" : "hráči"} mají PIN ${PIN} (${team.at(-1)[0]} ještě žádný)${config.features.guests ? `, rodiče na ${url}/rodice PIN ${PARENTS}` : ""}.\n`;
}

/** Calls the API and keeps the cookies of one person. */
function client(url) {
  const cookies = new Map();
  return async (path, body) => {
    const response = await fetch(`${url}/api/${path}`, {
      method: body ? "POST" : "GET", body: body && JSON.stringify(body),
      headers: { "content-type": "application/json", cookie: [...cookies].map(pair => pair.join("=")).join("; ") },
    });
    for (const line of response.headers.getSetCookie()) cookies.set(...line.split(";")[0].split(/=(.*)/s).slice(0, 2));
    const data = await response.json();
    if (!response.ok) throw new Error(`${path}: ${data.error}`);
    return data;
  };
}
async function answering(url) {
  for (let i = 0; i < 180; i++) {
    if (await fetch(url + "/api/roster").then(r => r.ok, () => false)) return;
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error("server neodpovídá");
}
