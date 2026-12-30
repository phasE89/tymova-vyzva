// A phone keeps the game open in the background for days, and the page then still runs the code it was opened
// with. Every /api/state names the server's version; when it is another one, the page loads itself again, but only
// while nobody is in the middle of anything. A started training stays (lib/training-draft.ts).

/** This build (next.config.mjs). Empty on a local server, where nothing reloads. */
const VERSION = process.env.GAME_VERSION || "";
const TRIED = "vyzva:verze";
/** An open page nobody has touched for this long counts as put aside. */
const QUIET_MS = 10 * 60_000;

/** touched: the time of the last tap, 0 right after the page was opened or brought back. Says yes once per version
 *  and tab, so a server that keeps handing out the old page cannot make it reload for ever. */
export function timeToReload(served: string, touched: number, now = Date.now(), own = VERSION): boolean {
  if (!served || !own || served === own || now - touched < QUIET_MS) return false;
  // An open card (a new badge, the celebration) is read first; the next return asks again.
  if (document.querySelector("dialog[open]")) return false;
  try {
    const tried = (sessionStorage.getItem(TRIED) ?? "").split(" ");
    if (tried.includes(served)) return false;
    sessionStorage.setItem(TRIED, [...tried.slice(-4), served].join(" ").trim());
    return true;
  } catch {
    return false; // Without storage a second try could not be told from the first.
  }
}
