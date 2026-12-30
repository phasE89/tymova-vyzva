#!/usr/bin/env node
// node nova-hra.mjs <folder>: copies the skeleton into an empty folder ("." is this one) and starts the team's notebook.
// Works on Windows, macOS and Linux; needs only Node 22.18.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18)) fail(`Potřebuju Node 22.18 nebo novější, tady je ${process.versions.node}. Stáhni ho na nodejs.org.`);

const from = resolve(dirname(fileURLToPath(import.meta.url)), "..", "kostra");
const arg = process.argv[2];
if (!arg) fail("Napiš, kam mám hru založit: node nova-hra.mjs . (do téhle složky), nebo node nova-hra.mjs nase-vyzva");
const to = resolve(arg);

if (!existsSync(join(from, "vyzva.config.ts"))) fail(`Kostra chybí: ${from}`);
if (to === from || to.startsWith(from + sep)) fail("Hru založ mimo složku skillu, ať kostra zůstane čistá.");
// Folders of the assistant itself and of the system do not make a folder used.
const own = new Set([".claude", ".agents", ".codex", ".git", ".DS_Store", "desktop.ini"]);
const inTheWay = existsSync(to) ? readdirSync(to).filter((name) => !own.has(name)) : [];
if (inTheWay.length) fail(`Složka ${to} není prázdná (${inTheWay.slice(0, 4).join(", ")}${inTheWay.length > 4 ? ", …" : ""}). Vyber jinou, nic nepřepisuju.`);

const skip = new Set(["node_modules", ".next", ".vercel", ".git", ".local-db", "next-env.d.ts", "databaze.sql", "tsconfig.tsbuildinfo"]);
mkdirSync(to, { recursive: true });
cpSync(from, to, {
  recursive: true,
  filter: (path) => {
    const parts = relative(from, path).split(sep);
    const name = basename(path);
    return !parts.some((part) => skip.has(part)) && !(name.startsWith(".env") && name !== ".env.example");
  },
});

const today = new Date().toLocaleDateString("cs-CZ");
if (!existsSync(join(to, "ZAPISNIK.md"))) writeFileSync(join(to, "ZAPISNIK.md"), `# Zápisník hry

Založeno ${today}. Sem patří rozhodnutí, která by se jinak ztratila s koncem konverzace. Žádná příjmení, PINy ani klíče.

## Zadání od trenéra
- Tým a barvy:
- Hráči (počet, věk, kolik chodí pravidelně):
- Termín:
- Cviky a denní stropy:
- Odměny:
- Znak nebo maskot klubu (kdo a kdy povolil):
- Za údaje dětí odpovídá:
- Datum smazání údajů po skončení:

## Výchozí hodnoty, které jsem doplnil sám

## Schváleno

## Odmítnuto a proč

## Co ještě není ověřené
`);

console.log(`Hra je založená: ${to}

Dál:
  cd "${to}"
  npm install
  (uprav vyzva.config.ts)
  node scripts/prebarvi.mjs
  npm run ukazka`);

function fail(message) {
  console.error(message);
  process.exit(1);
}
