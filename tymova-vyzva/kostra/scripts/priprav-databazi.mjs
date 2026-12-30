// Writes databaze.sql: one file for the Supabase SQL editor. First it checks vyzva.config.ts.
//   node scripts/priprav-databazi.mjs [file]      --kontrola [players] only checks and counts the goal, for so many players or for `players` in the settings
import { loadConfig, stop } from "./prostredi.mjs";
import { readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const config = await loadConfig();
const { checkConfig } = await import("../lib/config-check.ts");
let result;
try {
  const players = Number(process.argv[process.argv.indexOf("--kontrola") + 1]);
  result = checkConfig(config, players > 0 && players <= 999 ? [Math.round(players)] : undefined);
  result.errors.push(...await missingPictures());
}
catch (error) { stop(`Ve vyzva.config.ts něco chybí nebo má jiný tvar, než má mít (${error.message}). Místo ukáže: npm run typecheck`); }
if (result.errors.length) stop("Ve vyzva.config.ts oprav:\n" + result.errors.map(error => "  ✗ " + error).join("\n"));
console.log("Nastavení je v pořádku.");
for (const note of result.notes) console.log("  · " + note);

if (!process.argv.includes("--kontrola")) {
  const { databaseSql } = await import("./databaze.mjs"), { newTeamCode } = await import("../lib/team-code.ts");
  const file = resolve(process.argv[2] ?? "databaze.sql");
  await writeFile(file, await databaseSql({}, newTeamCode()));
  console.log(`\nHotovo: ${file}
Otevři v Supabase SQL Editor, vlož tam celý obsah souboru a jednou ho spusť. Jde to jen do prázdné databáze.
Od té chvíle platí termín, cíl a stropy z /admin; hráče tam přidáš taky.
Kód týmu je zapnutý: bez něj soupisku nikdo cizí neuvidí. Odkaz pro děti, který ho obsahuje, je v /admin v záložce Soupiska.`);
}

/** Pictures the config names but public/art does not have, and what the chosen scene lacks. */
async function missingPictures() {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const names = async folder => {
    const files = await readdir(`${root}public/art/${folder}`).catch(() => stop(`Chybí složka s obrázky public/art/${folder}. Zkopíruj ze šablony celou složku public a zkus to znovu.`));
    return files.filter(f => f.endsWith(".webp")).map(f => f.slice(0, -5));
  };
  const patches = await names("nasivky"), missing = [];
  // A drill needs the figure and the badge. The movement is a third file, for the drills that lib/sheets.ts describes.
  const { sheets } = await import("../lib/sheets.ts"), figures = await names("cviky");
  const drills = figures.filter(name => patches.includes(name) && figures.includes(name + "-serie") === name in sheets);
  const need = (what, art, folder, have) => {
    if (art && !have.includes(art)) missing.push(`${what} má art „${art}“, ale soubor public/art/${folder}/${art}.webp není. Vyber z: ${have.join(", ")}.`);
  };
  for (const d of config.drills) if (!drills.includes(d.art))
    missing.push(`Cvik „${d.name}“ má art „${d.art}“, k tomu ale nejsou všechny obrázky (public/art/cviky/${d.art}.webp, public/art/nasivky/${d.art}.webp a u cviku s pohybem i cviky/${d.art}-serie.webp a řádek v lib/sheets.ts). Vyber z: ${drills.join(", ")}.`);
  for (const b of config.dayBadges) need(`Odznak „${b.title}“`, b.art, "nasivky", patches);
  const { scenes, sceneName } = await import("../lib/sceny.ts"), scene = scenes[sceneName(config)];
  if (!scene || !config.features.scene) return missing;
  const pictures = await names(scene.folder), wanted = ["pozadi", ...(scene.post ? [scene.post] : []), ...scene.toys.map(t => t.image)];
  for (const name of wanted) if (!pictures.includes(name)) missing.push(`Scéně chybí obrázek public/art/${scene.folder}/${name}.webp. Zkopíruj ho ze šablony.`);
  for (const s of scene.secrets) {
    need(`Tajný odznak „${s.title}“ (lib/sceny.ts)`, s.art, "nasivky", patches);
    if (!scene.toys.some(t => t.id === s.id)) missing.push(`Tajný odznak „${s.title}“ má id „${s.id}“, ale taková věc na scéně není. Vyber z: ${scene.toys.map(t => t.id).join(", ")}.`);
  }
  return missing;
}
