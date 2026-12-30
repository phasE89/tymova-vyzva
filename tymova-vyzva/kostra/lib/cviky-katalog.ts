import type { DrillConfig } from "./config-types";

// Every drill that has a figure, ready to be copied into `drills` of vyzva.config.ts (two to five of them).
// The points are set so that any two of them are enough for a full day of 180 points: a child without a rope or a ball
// must not be left out. The ladders suit a challenge of three weeks.
// `key` goes to the database with every training: keep it once the players have started.
const reps = { unit: "reps", per: 1, maxPerLog: 300, maxPerDay: 1000 } as const;

export const catalogue: readonly DrillConfig[] = [
  { ...reps, key: "nozicky", name: "Nožičky", art: "nozicky", // the same with a girl: art "nozicky-divka"
    forms: ["nožička", "nožičky", "nožiček"], accusative: ["nožičku", "nožičky", "nožiček"],
    points: 1, maxPerDay: 2000, dailyCap: 180, ladder: [100, 500, 1500], ladderTitles: ["Míč u nohy", "Technik", "Mistr žonglér"] },
  { ...reps, key: "drepy", name: "Dřepy", art: "drepy",
    forms: ["dřep", "dřepy", "dřepů"], accusative: ["dřep", "dřepy", "dřepů"],
    points: 2, dailyCap: 45, ladder: [100, 250, 500], ladderTitles: ["Pevné nohy", "Nohy jako pružiny", "Dřepová mašina"] },
  { ...reps, key: "kliky", name: "Kliky", art: "kliky",
    forms: ["klik", "kliky", "kliků"], accusative: ["klik", "kliky", "kliků"],
    points: 3, dailyCap: 30, ladder: [50, 150, 300], ladderTitles: ["Silné ruce", "Dlouhý aut", "Mistr kliků"] }, // without football: "Pevné paže" for "Dlouhý aut"
  { ...reps, key: "vypady", name: "Výpady", art: "vypady",
    forms: ["výpad", "výpady", "výpadů"], accusative: ["výpad", "výpady", "výpadů"],
    points: 2, dailyCap: 45, ladder: [100, 250, 500], ladderTitles: ["Dlouhý krok", "Skluz pod kontrolou", "Sedmimílové boty"] },
  { ...reps, key: "anglicaky", name: "Angličáky", art: "anglicaky",
    forms: ["angličák", "angličáky", "angličáků"], accusative: ["angličák", "angličáky", "angličáků"],
    points: 5, maxPerLog: 100, maxPerDay: 300, dailyCap: 18, ladder: [30, 100, 250], ladderTitles: ["Zahřívací kolo", "Tryskáč", "Nezastavitelný"] },
  { ...reps, key: "zed", name: "Přihrávky o zeď", art: "prihravky-zed",
    forms: ["přihrávka o zeď", "přihrávky o zeď", "přihrávek o zeď"], accusative: ["přihrávku o zeď", "přihrávky o zeď", "přihrávek o zeď"],
    points: 1, maxPerDay: 2000, dailyCap: 150, ladder: [100, 500, 1500], ladderTitles: ["Kamarádka zeď", "Přesná noha", "Metronom"] },
  { key: "plank", name: "Plank", art: "plank", unit: "seconds", // the same with a boy: art "plank-kluk"
    forms: ["plank", "planky", "planků"], accusative: ["plank", "planky", "planků"],
    points: 15, per: 30, maxPerLog: 600, maxPerDay: 1200, dailyCap: 180, ladder: [300, 900, 1800], ladderTitles: ["Pevné břicho", "Prkno", "Betonový střed"] },
  { key: "svihadlo", name: "Švihadlo", art: "svihadlo", unit: "seconds",
    forms: ["švihadlo", "švihadla", "švihadel"], accusative: ["švihadlo", "švihadla", "švihadel"],
    points: 10, per: 30, maxPerLog: 900, maxPerDay: 1800, dailyCap: 300, ladder: [300, 900, 1800], ladderTitles: ["První švih", "Lehké nohy", "Boxerské tempo"] },
  { key: "sed", name: "Sed u zdi", art: "sed-u-zdi", unit: "seconds",
    forms: ["sed u zdi", "sedy u zdi", "sedů u zdi"], accusative: ["sed u zdi", "sedy u zdi", "sedů u zdi"],
    points: 15, per: 30, maxPerLog: 600, maxPerDay: 1200, dailyCap: 180, ladder: [300, 900, 1800], ladderTitles: ["Neviditelná židle", "Železná stehna", "Kamenný sed"] },
];
