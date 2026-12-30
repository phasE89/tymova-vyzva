// Makes the two secrets the live game needs and writes them to a file. The values never appear in the terminal,
// because an assistant's terminal is a part of the conversation.
//   npm run klice
import { stop } from "./prostredi.mjs";
import { randomBytes, randomInt } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { weakCoachPin } from "../lib/pin-rules.ts";

const name = "klice-pro-vercel.txt", file = fileURLToPath(new URL("../" + name, import.meta.url));
if (existsSync(file)) stop(`Soubor ${name} už existuje. Kdyby hra dostala nové klíče, všichni by se museli znovu přihlásit. Jestli to opravdu chceš, starý soubor nejdřív smaž.`);
let pin;
do pin = String(randomInt(1e7, 1e8)); while (weakCoachPin(pin));
writeFileSync(file, `Tyhle dvě hodnoty vlož ve Vercelu do Settings → Environment Variables (Production, typ Secret).
Nikomu je neposílej, ani do chatu s AI. Až budou ve Vercelu, zapiš si PIN trenéra tam, kde máš hesla, a soubor smaž.

APP_SECRET
${randomBytes(32).toString("hex")}

ADMIN_PIN (tímhle PINem se přihlásíš na adrese hry s /admin na konci)
${pin}
`, { mode: 0o600 });
console.log(`Hotovo. Klíče jsou v souboru ${name} ve složce hry. Otevři ho sám, sem je nevypisuju.`);
