// Imported first by the scripts people start: says in Czech what is missing, before anything else is loaded.
export function stop(message) {
  console.error("\n" + message + "\n");
  process.exit(1);
}
const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 18))
  stop(`Tady běží Node.js ${process.versions.node}, hra potřebuje 22.18 nebo novější. Nainstaluj ho z https://nodejs.org (nebo: nvm install 22) a spusť příkaz znovu.`);

/** vyzva.config.ts, or an explanation why it cannot be read. */
export async function loadConfig() {
  try { return (await import("../vyzva.config.ts")).default; }
  catch (error) {
    stop(`Soubor vyzva.config.ts nejde přečíst: ${error.message}\nNejčastěji chybí čárka, uvozovka nebo závorka. Řádek s chybou ukáže: npm run typecheck`);
  }
}
/** A module that needs the libraries from node_modules. */
export async function load(path) {
  try { return await import(path); }
  catch (error) {
    if (error.code === "ERR_MODULE_NOT_FOUND" && error.message.includes("package")) stop("Chybí knihovny. Spusť nejdřív: npm install");
    throw error;
  }
}
