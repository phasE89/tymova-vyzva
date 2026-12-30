import { describe, expect, it } from "vitest";
import { clubInk } from "./club-ink";
import { contrast } from "./config-check";

const paper = "#f7f2e7", clubDark = "#143d6e";
const hex = (...rgb: number[]) => "#" + rgb.map(v => v.toString(16).padStart(2, "0")).join("");

describe("písmo na klubové barvě", () => {
  it("je na světlé tmavé a na tmavé světlé", () => {
    for (const club of ["#ffd400", "#f2c200", "#ffffff", "#8fd3ff", "#ff8a00"]) expect(clubInk({ club, clubDark, paper }).ink).toBe(clubDark);
    for (const club of ["#1f5fa8", "#c8102e", "#0b5d2a", "#111111", "#5b2a86"]) expect(clubInk({ club, clubDark, paper }).ink).toBe(paper);
  });
  it("má vůči každé barvě kontrast aspoň 4,5 : 1", () => {
    const steps = [0, 36, 73, 109, 118, 128, 146, 182, 219, 255];
    for (const dark of [clubDark, "#111111", "#5e0716"]) for (const r of steps) for (const g of steps) for (const b of steps) {
      const club = hex(r, g, b), { ink } = clubInk({ club, clubDark: dark, paper });
      expect(contrast(ink, club), `${ink} na ${club}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
