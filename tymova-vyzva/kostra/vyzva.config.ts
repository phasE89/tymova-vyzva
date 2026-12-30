import type { ChallengeConfig } from "./lib/config-types";

// Tady se nastavuje celá hra: tým, barvy, cviky, body, odměny a texty. Měň jen to, co je v uvozovkách, a čísla.
// Jestli je všechno v pořádku, řekne příkaz `npm run databaze -- --kontrola`. Další hotové cviky ke zkopírování jsou
// v lib/cviky-katalog.ts.
const config: ChallengeConfig = {
  name: "Zimní výzva",
  team: "SK Kaštanov U11",
  initials: "SKK",
  about: "Nožičky, dřepy a kliky na každý den. Body sbíráme dohromady jako tým.",
  timezone: "Europe/Prague",
  // Kolik dětí tým má. Pro tolik se spočítá cíl v kontrole a tolik vymyšlených hráčů má ukázka (nejmíň 8, nejvýš 24).
  // Skutečnou soupisku zadá trenér až ve hře, v /admin.
  players: 14,
  // Co je ve znaku, na odznacích a v textech mimo cviky: "fotbal" (míč), nebo "hvezda" (hvězda) pro florbal, atletiku,
  // gymnastiku i školní třídu. S hvězdou změň i `scene` o kousek níž a ⚽ v `reactions`, třeba na ["⭐", "hvězda"],
  // a spusť `node scripts/prebarvi.mjs --jen ikony`.
  motif: "fotbal",
  // Obrázek nad zápisem: "hriste", "zima" (totéž hřiště pod sněhem), "telocvicna" (s florbalovou brankou a míčkem) nebo
  // "draha" (atletická). Věci na něm schovávají tři tajné odznaky z lib/sceny.ts. Když řádek smažeš, má fotbal hřiště
  // a hvězda tělocvičnu.
  scene: "zima",
  // První a poslední den, rok-měsíc-den.
  start: "2027-01-04",
  end: "2027-01-24",
  // Barva klubu, její tmavší odstín, papír v pozadí a zvýraznění. Po změně spusť `node scripts/prebarvi.mjs`: přebarví dresy.
  colors: { club: "#1f5fa8", clubDark: "#143d6e", paper: "#f7f2e7", accent: "#f2b632" },
  // Jen holky? Přidej sem samostatný řádek `girls: true,`
  coach: {
    // Vede je trenérka? Přidej `woman: true,` a podpis "Trenérka". Vedoucí kroužku má `role: "vedouci",` a školní třída
    // `role: "ucitel",`. Texty ve hře se podle toho změní samy.
    sign: "Trenér",
    hello: "Každý den chvilka cvičení doma. Zapiš ji sem a pomoz týmu k odměnám.",
  },
  // Cviky. `points` je počet bodů za `per` opakování (u cviku na čas vteřin), `dailyCap` kolik jich za den nese body,
  // `maxPerLog` a `maxPerDay` kolik nejvíc jde zapsat najednou a za den, `ladder` za kolik opakování jsou tři odznaky.
  // Už připsané body se nikdy nemění, nové platí až pro další tréninky. Cvik, který už někdo zapsal, nemaž, dej mu
  // `retired: true`. Stropy (dailyCap, dailyPointCap) platí na začátku; v běžící hře je tady nech a měň je v /admin.
  drills: [
    {
      key: "nozicky", name: "Nožičky", art: "nozicky", unit: "reps",
      forms: ["nožička", "nožičky", "nožiček"], accusative: ["nožičku", "nožičky", "nožiček"],
      points: 1, per: 1, maxPerLog: 300, maxPerDay: 2000, dailyCap: 180,
      ladder: [100, 500, 1500], ladderTitles: ["Míč u nohy", "Technik", "Mistr žonglér"],
    },
    {
      key: "drepy", name: "Dřepy", art: "drepy", unit: "reps",
      forms: ["dřep", "dřepy", "dřepů"], accusative: ["dřep", "dřepy", "dřepů"],
      points: 2, per: 1, maxPerLog: 300, maxPerDay: 1000, dailyCap: 45,
      ladder: [100, 250, 500], ladderTitles: ["Pevné nohy", "Nohy jako pružiny", "Dřepová mašina"],
    },
    {
      key: "kliky", name: "Kliky", art: "kliky", unit: "reps",
      forms: ["klik", "kliky", "kliků"], accusative: ["klik", "kliky", "kliků"],
      points: 3, per: 1, maxPerLog: 300, maxPerDay: 1000, dailyCap: 30,
      ladder: [50, 150, 300], ladderTitles: ["Silné ruce", "Dlouhý aut", "Mistr kliků"],
    },
  ],
  // Nejvíc bodů za den, od kolika bodů se počítá den do série a kolik bodů na hráče a den chce společný cíl.
  dailyPointCap: 180,
  streakMin: 60,
  goalPerPlayerDay: 72,
  // Společné odměny. U bodů záleží jen na poměru, skutečný cíl si hra spočítá podle soupisky.
  // Každá odměna je slib dětem, takže všechny musí schválit trenér.
  milestones: [
    { points: 4000, title: "Zápas s trenéry", description: "Na tréninku si zahrajeme zápas. Trenéři budou namíchaní v týmech s hráči." },
    { points: 8000, title: "Trénink podle vás", description: "Jeden celý trénink vymyslíte vy. Trenéři budou poslouchat." },
    { points: 12000, title: "Tajná odměna", description: "Prozradíme ji, až ji tým vybojuje." },
  ],
  // Okno s oslavou po splnění cíle. Napiš do něj svoje cviky.
  party: {
    headline: "Dokázali jste to!",
    message: [
      "Celý tým došel až k poháru. Každý klik, každý dřep a každá nožička se počítaly.",
      "Mám z vás radost. Uvidíme se na tréninku!",
    ],
    // Zvědavé dítě může tenhle text najít v kódu stránky už první den. Opravdové tajemství sem nepiš.
    prize: { title: "Tajná odměna", text: "Co to bude, prozradí trenér na prvním tréninku po výzvě." },
  },
  reactions: [["🔥", "oheň"], ["💪", "síla"], ["⚽", "míč"], ["👏", "potlesk"], ["😂", "smích"], ["💙", "srdce"], ["😮", "údiv"]],
  // Odznaky za trénink v jeden den. Do každého termínu napiš vlastní, nebo nech seznam prázdný. Obrázek (`art`) vyber
  // z: "darek", "hodiny", "hvezda", "koruna", "lucerna", "pistalka", "pohar", "praporek", "raketa", "sala", "sval",
  // "vlajky", "vlocka", "zvonek". Všechny jsou ve složce public/art/nasivky.
  dayBadges: [
    { code: "tri_kralove", title: "Tříkrálový trénink", description: "Zapiš trénink 6. ledna.", day: "01-06", art: "koruna" },
    { code: "prvni_vikend", title: "První víkend", description: "Zapiš trénink v sobotu 9. ledna.", day: "01-09", art: "vlocka" },
    { code: "polocas", title: "Poločas", description: "Zapiš trénink 14. ledna, přesně v půlce výzvy.", day: "01-14", art: "hodiny" },
    { code: "posledni_vikend", title: "Poslední víkend", description: "Zapiš trénink v sobotu 23. ledna.", day: "01-23", art: "sala" },
  ],
  // Co ve hře je (true) a co ne (false): přihrávky mezi spoluhráči, vstup pro rodiče, maskot, obrázek nad zápisem, zvuky.
  features: { passes: true, guests: true, mascot: true, scene: true, sounds: true },
};

export default config;
