import { byMotif } from "@/lib/motif";
import config from "@/vyzva.config";

// A drawn crest: a shield in the club's colours with the initials from vyzva.config.ts and a ball or a star. A club with
// a real crest puts it into public/art and returns an <img> here. scripts/prebarvi.mjs reads the shapes from this file
// and draws the app icons with them; data-motif marks those of one motif. What is dark and what is light on the club's
// colour decides lib/club-ink.ts.
/** Rough width of a letter of the app's heaviest font, in parts of its size. */
const width = (letter: string) => /[IÍJ]/.test(letter) ? .36 : /[FLEÉĚZŽTŤSŠYÝ\d]/.test(letter) ? .64 : /[MW]/.test(letter) ? 1.02 : .75;
export function Crest({ size = 48, className }: { size?: number; className?: string }) {
  const letters = config.initials.slice(0, 4), hooks = /[ÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/.test(letters);
  // Hooks and accents need their place under the edge of the shield.
  const font = Math.min(hooks ? 28 : 33, 61 / [...letters].reduce((sum, letter) => sum + width(letter) + .02, 0));
  return <svg className={className} width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={"Znak " + config.team}>
    <path d="M50 3C62 10 77 12 91 11V49C91 72 74 88 50 98C26 88 9 72 9 49V11C23 12 38 10 50 3Z" fill="var(--na-klubu)" />
    <path d="M50 8.5C62 15 75 17 86.5 16.5V49C86.5 69 71.5 83.5 50 92.8C28.5 83.5 13.5 69 13.5 49V16.5C25 17 38 15 50 8.5Z" fill="var(--klub)" />
    <path d="M13.5 49V16.5C25 17 38 15 50 8.5V92.8C28.5 83.5 13.5 69 13.5 49Z" fill="var(--klub-stin)" opacity=".28" />
    <path d="M13.6 52H86.4" stroke="var(--na-klubu)" strokeWidth="3" />
    <text x="50" y={(hooks ? 35.5 : 34) + font * .353} textAnchor="middle" fontSize={font} fontWeight="900" fill="var(--na-klubu)" letterSpacing={font * .02}>{letters}</text>
    {byMotif(<>
      <circle data-motif="fotbal" cx="50" cy="71" r="14.5" fill="var(--papir)" stroke="var(--klub-obrys)" strokeWidth="1.5" />
      <path data-motif="fotbal" d="M50 64.2L56.5 68.9L54 76.5H46L43.5 68.9Z M50 56.5L53.6 59.1L50 61.6L46.4 59.1Z M63.9 66.9L62.5 71.2L59.3 69.2L60.7 65Z M36.1 66.9L37.5 71.2L40.7 69.2L39.3 65Z M58.5 82.7L54.3 85L54.5 80.8L57.9 78.9Z M41.5 82.7L45.7 85L45.5 80.8L42.1 78.9Z" fill="var(--klub-tmava)" />
    </>,
      <path data-motif="hvezda" d="M50 56.1L54.06 66.02L64.74 66.81L56.56 73.73L59.11 84.14L50 78.5L40.89 84.14L43.44 73.73L35.26 66.81L45.94 66.02Z" fill="var(--na-klubu)" stroke="var(--na-klubu)" strokeWidth="3" strokeLinejoin="round" />)}
  </svg>;
}
