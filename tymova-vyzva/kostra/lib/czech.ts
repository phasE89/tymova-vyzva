import type { Forms } from "./config-types";

const numbers = new Intl.NumberFormat("cs-CZ");
export const fmt = (n: number) => numbers.format(n);

/** 1 klik, 2 kliky, 5 kliků. The space does not break: a number alone at the end of a line reads badly. */
export function counted(n: number, one: string, few: string, many: string) {
  return fmt(n) + "\u00a0" + (n === 1 ? one : n >= 2 && n <= 4 ? few : many);
}
export const points = (n: number) => counted(n, "bod", "body", "bodů");
export const days = (n: number) => counted(n, "den", "dny", "dní");
export const countedForms = (n: number, forms: Forms) => counted(n, ...forms);

/** "ve 3 různých dnech", "v jednom dni" */
export const inDays = (n: number) => n === 1 ? "v jednom dni" : `${n <= 4 ? "ve" : "v"} ${fmt(n)} různých dnech`;

// The leading word of a number said in the genitive (dvou, tří, čtyř, šesti, sedmi, sta …) asks for "ze".
const soft = (digit: number) => [2, 3, 4, 6, 7].includes(digit);
/** "z" or "ze" before a number as it is said: z 5 (pěti), ze 60 (šedesáti), ze 100 (sta), ze 4 000 (čtyř tisíc). */
export function from(n: number) {
  let lead = Math.floor(Math.abs(n));
  while (lead >= 1000) {
    if (lead < 2000) return "z";
    lead = Math.floor(lead / 1000);
  }
  if (lead >= 100) return lead < 200 || soft(Math.floor(lead / 100)) ? "ze" : "z";
  if (lead >= 20) return soft(Math.floor(lead / 10)) ? "ze" : "z";
  return soft(lead >= 10 ? lead - 10 : lead) ? "ze" : "z";
}
/** "12 ze 60", "0 z 53" */
export const outOf = (n: number, total: number) => `${fmt(n)} ${from(total)} ${fmt(total)}`;
