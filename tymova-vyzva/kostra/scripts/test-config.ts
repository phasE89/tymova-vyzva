import type { ChallengeConfig } from "../lib/config-types";

/** The team the tests play with: two drills counted in repetitions, one in seconds and one no longer played. */
const config: ChallengeConfig = {
  name: "Zkouška", team: "Testovací tým", initials: "TT", about: "Zkouška.", timezone: "Europe/Prague", motif: "fotbal",
  start: "2027-01-04", end: "2027-01-24",
  colors: { club: "#1f5fa8", clubDark: "#143d6e", paper: "#f7f2e7", accent: "#f2b632" },
  coach: { sign: "Trenér", hello: "Ahoj." },
  drills: [
    { key: "nozicky", name: "Nožičky", art: "nozicky", unit: "reps", forms: ["nožička", "nožičky", "nožiček"], accusative: ["nožičku", "nožičky", "nožiček"],
      points: 1, per: 1, maxPerLog: 300, maxPerDay: 500, dailyCap: 180, ladder: [100, 500, 1500], ladderTitles: ["N1", "N2", "N3"] },
    { key: "drepy", name: "Dřepy", art: "drepy", unit: "reps", forms: ["dřep", "dřepy", "dřepů"], accusative: ["dřep", "dřepy", "dřepů"],
      points: 2, per: 1, maxPerLog: 300, maxPerDay: 1000, dailyCap: 45, ladder: [100, 250, 500], ladderTitles: ["D1", "D2", "D3"] },
    { key: "plank", name: "Plank", art: "plank", unit: "seconds", forms: ["plank", "planky", "planků"], accusative: ["plank", "planky", "planků"],
      points: 5, per: 30, maxPerLog: 600, maxPerDay: 1800, dailyCap: 300, ladder: [600, 1800, 3600], ladderTitles: ["P1", "P2", "P3"] },
    { key: "kliky", name: "Kliky", art: "kliky", unit: "reps", forms: ["klik", "kliky", "kliků"], accusative: ["klik", "kliky", "kliků"], retired: true,
      points: 3, per: 1, maxPerLog: 100, maxPerDay: 200, dailyCap: 40, ladder: [10, 100, 300], ladderTitles: ["K1", "K2", "K3"] },
  ],
  dailyPointCap: 180, streakMin: 60, goalPerPlayerDay: 72,
  milestones: [
    { points: 4000, title: "První", description: "První odměna." }, { points: 8000, title: "Druhá", description: "Druhá odměna." },
    { points: 12000, title: "Třetí", description: "Třetí odměna." },
  ],
  party: { headline: "Hurá!", message: ["Hurá."] },
  reactions: [["🔥", "oheň"], ["👏", "potlesk"]],
  dayBadges: [{ code: "polocas", title: "Poločas", description: "Zapiš trénink 14. ledna.", day: "01-14" }],
  features: { passes: true, guests: true, mascot: true, scene: true, sounds: true },
};
export default config;
