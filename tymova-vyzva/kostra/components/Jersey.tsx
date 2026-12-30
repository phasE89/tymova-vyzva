/** The back of a shirt in the club's colours with the player's number; without a number it stays plain. `size` is its
 *  height. What is dark and what is light on the club's colour decides lib/club-ink.ts. */
export function Jersey({ number, size = 48, className }: { number?: number; size?: number; className?: string }) {
  return <svg className={className} width={Math.round(size * .94)} height={size} viewBox="0 0 94 100" role="img" aria-label={number === undefined ? "Dres" : "Dres číslo " + number}>
    <path d="M32 6C38 11 56 11 62 6L77 12C83 15 86 20 88 27L92.5 43L77.5 49L73 38V91C73 94 71 96 68 96H26C23 96 21 94 21 91V38L16.5 49L1.5 43L6 27C8 20 11 15 17 12Z" fill="var(--klub)" stroke="var(--klub-obrys)" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M73 38V91C73 94 71 96 68 96H61C64 78 64 58 62 42C68 41 71 36 72 28Z M21 38V91C21 94 23 96 26 96H28C26 78 26 60 27 45C24 43 22.5 37 22 30Z" fill="var(--klub-stin)" opacity=".3" />
    <path d="M32 6C38 11 56 11 62 6L65.5 7.4C58 16.5 36 16.5 28.5 7.4Z M92.5 43L77.5 49L75.9 45L91.3 38.8Z M1.5 43L16.5 49L18.1 45L2.7 38.8Z M21 87.5H73V91.5H21Z" fill="var(--na-klubu)" />
    {/* The light collar and cuffs need an edge of their own on a light page. */}
    <path d="M32 6C38 11 56 11 62 6L77 12C83 15 86 20 88 27L92.5 43L77.5 49L73 38V91C73 94 71 96 68 96H26C23 96 21 94 21 91V38L16.5 49L1.5 43L6 27C8 20 11 15 17 12Z" fill="none" stroke="var(--klub-tmava)" strokeOpacity=".4" strokeWidth="1.4" strokeLinejoin="round" />
    {number !== undefined && <text x="47" y="68" textAnchor="middle" fontSize={number > 99 ? 31 : 42} fontWeight="900" fill="var(--na-klubu)" letterSpacing="-1.5">{number}</text>}
  </svg>;
}
