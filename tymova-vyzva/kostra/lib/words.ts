// Czech words that change with the people: `girls`, `coach.role` and `coach.woman` in vyzva.config.ts.
import config from "../vyzva.config.ts";
import { counted } from "./czech.ts";

/** Words about the players: "hráč" for boys and mixed teams, "hráčka" for a team of girls. */
export const byTeam = <T>(he: T, she: T): T => config.girls ? she : he;
/** How the coach's page calls a player. The shirt's number stands only where two have the same name: "Eliška 8" reads as a score. */
export const nameIn = (players: readonly { name: string; jersey_number: number }[]) => (p: { name: string; jersey_number: number }) =>
  players.some(x => x.name === p.name && x.jersey_number !== p.jersey_number) ? `${p.name} č.\u00a0${p.jersey_number}` : p.name;
/** "14 hráčů", "14 hráček" */
export const playerCount = (n: number) => config.girls ? counted(n, "hráčka", "hráčky", "hráček") : counted(n, "hráč", "hráči", "hráčů");

/** The leader in the cases the texts need: jen `who`, zpráva od `of`, napiš `to`, pro `whom`. */
export const ROLES = {
  trener: [["trenér", "trenéra", "trenérovi", "trenéra"], ["trenérka", "trenérky", "trenérce", "trenérku"]],
  vedouci: [["vedoucí", "vedoucího", "vedoucímu", "vedoucího"], ["vedoucí", "vedoucí", "vedoucí", "vedoucí"]],
  ucitel: [["učitel", "učitele", "učiteli", "učitele"], ["učitelka", "učitelky", "učitelce", "učitelku"]],
} as const;
// An unknown role is named by lib/config-check.ts.
const [who, of, to, whom] = (ROLES[config.coach.role ?? "trener"] ?? ROLES.trener)[config.coach.woman ? 1 : 0];
export const coach = { who, of, to, whom };
export const capital = (word: string) => word[0].toUpperCase() + word.slice(1);
