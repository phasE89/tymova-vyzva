// What is drawn over the club's colour on the shirt, the crest and the app icons. app/layout.tsx turns it into CSS
// variables, scripts/prebarvi.mjs draws the icons with it.
import { contrast } from "./config-check.ts";

const READABLE = 4.5;
const mix = (from: string, to: string, share: number) => "#" + [1, 3, 5].map(i => {
  const [a, b] = [from, to].map(hex => parseInt(hex.slice(i, i + 2), 16));
  return Math.round(a + share * (b - a)).toString(16).padStart(2, "0");
}).join("");

/** ink: numbers, letters and trims, always at least 4.5 : 1. It is the paper or the darker club colour, whichever reads
 *  better; on a middle tone, where neither is enough, a lighter paper or a darker club colour.
 *  shade: laid thinly over one side. It lies on the other side of the club's colour than the ink, so letters that
 *  cross it read even better. edge: the outline a light shirt needs on a light card, "none" for a dark one. */
export function clubInk({ club, clubDark, paper }: { club: string; clubDark: string; paper: string }) {
  const until = (start: string, end: string) => {
    let share = 0;
    while (share < 1 && contrast(mix(start, end, share), club) < READABLE) share += .05;
    const color = mix(start, end, Math.min(1, share));
    return { color, share, contrast: contrast(color, club) };
  };
  const light = until(paper, "#ffffff"), dark = until(clubDark, "#000000");
  const isDark = dark.contrast >= READABLE && (light.contrast < READABLE || dark.share < light.share || (dark.share === light.share && dark.contrast > light.contrast));
  return isDark ? { ink: dark.color, shade: paper, edge: mix(club, "#000000", .38) } : { ink: light.color, shade: clubDark, edge: "none" };
}
