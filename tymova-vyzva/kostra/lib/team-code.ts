import { randomInt } from "node:crypto";

/** Six characters that nobody mistakes for one another: no O, 0, I and 1. */
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newTeamCode = () => Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
