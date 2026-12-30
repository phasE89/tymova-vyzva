---
name: tymova-vyzva
description: Postaví dětskému sportovnímu týmu vlastní týmovou výzvu, malou webovou hru do telefonu, kam si děti zapisují domácí cvičení, sbírají body a odznaky a společně plní cíl za odměnu. Obsahuje hotovou kostru aplikace (hráči, trenér, rodiče), grafiku, maskota a postup, jak ji s pomocí více agentů upravit, ohodnotit, spustit a provozovat. Použij vždy, když trenér, rodič nebo klub chce zimní, letní nebo prázdninovou výzvu, appku na zapisování kliků, dřepů, nožiček nebo jiných cviků, hru na doma přes přestávku, motivaci dětí k domácímu tréninku, žebříček a odznaky pro mládežnický tým, nebo když chce existující výzvu upravit, rozšířit o cvik, animaci či další ročník. Platí pro fotbal, florbal, hokej, atletiku, gymnastiku i školní třídu.
---

# Týmová výzva

Cílem je hra, kterou děti samy od sebe otevřou druhý den znovu. Základ ve složce `kostra/` to podstatné už umí a je vyzkoušený. Tvoje práce je udělat z ní hru konkrétního týmu, pohlídat kvalitu a bezpečně ji dostat k dětem.

Mluv s trenérem česky, krátce a bez technických slov. Trenér většinou neprogramuje: nepotřebuje vědět, co je databáze, potřebuje vědět, co má udělat a co se stane.

## Co je v balíku

| Kde | Co |
|---|---|
| `kostra/` | Celá spustitelná aplikace. Nastavení týmu je v jednom souboru `vyzva.config.ts`. |
| `scripts/nova-hra.mjs` | Založí z kostry novou hru v jiné složce |
| `ukazky/` | Obrázky, co s tím jde udělat. Ukaž je trenérovi, když si neumí představit výsledek. V `ukazky/README.md` je u každého napsáno, jestli je to snímek běžící hry, nebo jen návrh. |
| `references/` | Postupy. Čti je, až na ně přijde řada; u každé fáze je napsáno které. |

## Pravidla, která platí pořád

Jsou tu, protože jejich porušení nejde vzít zpátky: ve hře jsou údaje dětí a práce, kterou si samy zapsaly.

1. **Bez výslovného „ano“ nenasazuj, neměň ostrou databázi a nespouštěj nic placeného.** Ano k jedné věci neplatí pro ostatní. Čti jen soubory hry a její veřejnou stránku; do ostré databáze, do `/admin` běžící hry a do záloh nechoď, jsou v nich údaje dětí.
2. **O dětech jen křestní jméno nebo přezdívka a číslo dresu.** Žádné příjmení, fotky ani kontakty. Na snímcích a v dotazech jiným modelům jen vymyšlená jména. O soupisku si neříkej, stačí počet; jména zadá trenér sám v `/admin`. Když ji do chatu přesto vloží, nepoužij ji, nikam ji neukládej a řekni mu, kam patří. Pomocníkům ani jiným modelům nedávej žádné `.env*`, `.vercel`, `databaze.sql`, `klice-pro-vercel.txt` ani zálohy.
3. **Ostré klíče, PINy, kód týmu a odkaz, který ho obsahuje, nevypisuj, neposílej jiným modelům a neukládej do kódu ani do zápisníku.** Klíče a PIN trenéra patří jen do nastavení serveru, kam je vkládá trenér; kód týmu a ostatní PINy jsou jen v databázi. Když něco hledáš v celém projektu, vynech `.env*`, `databaze.sql`, `klice-pro-vercel.txt`, `.local-db`, `.vercel`, `.next` a `node_modules`, ať se nic z toho nedostane do konverzace. Zkušební PINy z místní ukázky trenérovi napsat smíš.
4. **Hotovo znamená spuštěno a prohlédnuto.** Snímek nestačí uložit, otevři ho: testy projdou, i když text na malém telefonu přetéká přes tlačítko. Co jsi neověřil, napiš.
5. **Znak klubu, hymnu a cizí obrázky jen se souhlasem.** Skutečné lidi nekresli, ani trenéra na jeho přání: podobizna dítěte nebo kolegy ve hře snadno ublíží a zpátky se nevezme.
6. **Nová věc na obrazovce musí něco nahradit, nebo se ukázat až po klepnutí.** Přeplácanost je nejčastější způsob, jak dobrou hru pokazit.
7. **Rozhodnutí trenéra zapisuj do `ZAPISNIK.md`** ve složce hry. Konverzace se zkracují, soubor zůstane.

## Postup

**Nejdřív se podívej, jestli tu hra už není** (`vyzva.config.ts` nebo `ZAPISNIK.md` v téhle složce nebo o úroveň níž). Složka `kostra/` v balíku se nepočítá: je to předloha, nic v ní neměň a hru z ní vždycky založ skriptem jinam.

Když jsi nějakou našel a trenér neřekl jasně, jestli chce upravit ji, nebo novou (další tým, další ročník), zeptej se. Novou zakládej vždycky do vlastní prázdné složky.

- **Upravuješ hru, která už běží nebo je rozdělaná:** přečti `ZAPISNIK.md`, nic nezakládej a začni fází, kterou trenér potřebuje: úprava 3 až 6, spuštění 7, provoz a konec 8. Než v běžící hře změníš cviky, body nebo termín, přečti `references/spusteni-a-provoz.md`, bod 5: je tam i celý postup, jak přidat hotový cvik.
- **Začínáš od nuly:** fáze 0 až 2 zvládneš sám za jedno sezení. Když trenérovi stačí základ s jeho barvami, přeskoč 3 a 4 a pokračuj fází 5. První hra má být u dětí brzy a bez experimentů.

U každé fáze je v závorce soubor, který si přečti, než ji začneš.

### 0. Otázky
Na to, co už trenér napsal, se znovu neptej. Na zbytek se zeptej najednou:
1. Jak se tým přesně jmenuje a jaké má barvy?
2. Kolik je hráčů, jak jsou staří, kluci, holky, nebo smíšený tým? Kolik jich pravidelně chodí na trénink?
3. Od kdy do kdy výzva poběží?
4. Jaké cviky (dva až pět)? U každého: kolik opakování nebo vteřin denně je pro tyhle děti přiměřené?
5. Jaké tři společné odměny? (Poslední může být tajná.)
6. Chcete ve hře znak klubu a máte k němu souhlas? Jinak hra nakreslí znak ze zkratky. (Vlastní znak je malá úprava kódu: `references/grafika.md`, bod 8.)

Když trenér něco neví, vezmi pro místní ukázku výchozí hodnotu z kostry a řekni mu jakou. Termín, denní dávku každého cviku, denní strop a odměny ale musí před spuštěním výslovně schválit. Když si jeho údaje odporují („devět dětí, holek o dvě víc než kluků“), nedomýšlej si to: vezmi hodnotu, se kterou hra funguje v obou případech, a na rozpor se zeptej.

**Chce cvik, který v `lib/cviky-katalog.ts` není, nebo se u něj dítě může zranit** (most, stojka, salto)? Než ho slíbíš, přečti `references/pravidla-hry.md`, bod 2, a `references/animace.md`, bod 9. **Ptá se na rodiče?** Mají vlastní vstup `/rodice` se společným PINem: vidí totéž co děti, dole v Žebříčku si otevřou kartu svého dítěte a nic nezapíšou.

Kdo odpovídá za údaje dětí, kdo napíše rodičům a kdo založí účty, řeš až před fází 7; na začátku ho tím nezahlcuj. Když běžíš bez možnosti dostat odpověď, postav místní ukázku s výchozími hodnotami a na konci vypiš, co z toho trenér ještě neschválil. Bez toho hra k dětem nesmí.

### 1. Založení a nastavení
```bash
node "<složka, kde leží tenhle SKILL.md>/scripts/nova-hra.mjs" vyzva-jaro
cd vyzva-jaro
npm install
```
Jméno složky zvol podle týmu, jen malá písmena bez háčků, číslice a pomlčky (`sk-kastanov-jaro`): později z něj bude adresa hry. Všechny další příkazy pouštěj z ní. Potřebuje Node 22.18 nebo novější.

Uprav `vyzva.config.ts` (všechno je v něm popsané; hotové cviky k výběru jsou v `lib/cviky-katalog.ts`). **Projdi ho celý, ne jen název a barvy:** v `about`, `coach`, `milestones`, `party`, `dayBadges` a `ladderTitles` jsou texty ukázkového týmu, a tak by v jarní florbalové hře zůstal tříkrálový odznak, nožičky a cizí odměny.

**Odměna je slib dětem.** V místní ukázce můžou být i vymyšlené, když do zprávy napíšeš, že čekají na trenérovo ano. Do hry pro děti smí jen potvrzené. „Tajná odměna“ s textem „Prozradí ji trenér“ je taky slib: použij ji, když trenér řekl, že nějaká bude, a jen ji chce zatím utajit. Hra umí jen odměny za společný cíl: co děti dostanou tak jako tak (třeba medaile na konci), mezi ně nedávej, nebo se zeptej, jestli to má být až za cíl. Ze tří odměn jich trenér většinou zná jednu, ostatní navrhni takové, které nic nestojí (děti vymyslí rozcvičku, vyberou hru na konec tréninku).

**Není to fotbal, je to dívčí tým, nebo ho nevede trenér, ale trenérka, vedoucí či učitelka?** Nastav `motif`, `scene`, `girls`, `coach.role` a `coach.woman` hned teď, jinak hra zůstane plná míčů, „hráčů“ a „trenérů“. (`references/grafika.md`, bod 1.)

Dávky, stropy, body, cíl a stupně odznaků počítej podle `references/pravidla-hry.md`, bodů 2, 3 a 6.

Potom `npm run databaze -- --kontrola` řekne, co v nastavení nesedí a jaký cíl vyjde pro `players` dětí (jiný počet zkusíš číslem na konci: `--kontrola 22`), a `node scripts/prebarvi.mjs` přebarví dresy a ikony. `npm run ukazka` spustí na <http://localhost:3020> hru s tvým nastavením, doplní vymyšlené hráče uprostřed výzvy a vypíše zkušební PINy. Foť, až ten výpis uvidíš, do té doby se hráči teprve doplňují. Kolik jich je, určuje taky `players` (ukázka umí 8 až 24). Výzvu přitom posune kolem dneška; `npm run ukazka -- --termin` ji ukáže devátý den skutečného termínu i s odznaky na datum. Tenhle devátý den uvidí i trenér, když poklepe na `spustit-ukazku.cmd` (na Macu `spustit-ukazku.command`). Je to běžící server, pusť ho na pozadí a vypni ho tím, že ukončíš proces `scripts/local.mjs` (v okně Ctrl+C). Když je port obsazený, dej jiný: `PORT=3030 npm run ukazka` (ve Windows v Příkazovém řádku `set PORT=3030&& npm run ukazka`, v PowerShellu `$env:PORT=3030; npm.cmd run ukazka`).

Udělej snímek hlavní obrazovky v rozměru telefonu na výšku (390 × 844) i počítače, prohlédni si ho a teprve pak hru ukaž trenérovi: „Sedí název, barvy a cviky?“ Na snímky použij prohlížeč, který umíš ovládat, nebo `qa/pas.py` (potřebuje Python: `pip install playwright pillow` a `playwright install chromium`, když to `pip` odmítne, tak ve virtuálním prostředí; před instalací se zeptej). Když nemáš nic z toho, řekni to a nech trenéra poslat snímek. (`references/grafika.md`, body 1 a 8.)

### 2. Pravidla nanečisto
Projdi denní maximum, cíl a odměny a album odznaků pro zvolenou délku. Napiš trenérovi dva příklady na jeho vlastních cvicích, jeden pod denním stropem a jeden přes něj. U výchozí kostry by to bylo: „Kdo udělá 30 dřepů a 10 kliků, má 90 bodů. Kdo udělá 180 nožiček a 45 dřepů, má 180, ne 270. Je to tak?“ Denní strop je nejdůležitější číslo celé hry. (`references/pravidla-hry.md`)

### 3. Co chybí
Napiš nejvýš pět úprav nad rámec kostry, seřazených podle užitku pro děti, a nech si je schválit. Typicky: jiný cvik s animací, vlastní maskot, jiná scéna, vlastní oslava, vlastní odznaky. (`references/animace.md`, `references/grafika.md`, `references/vzhled-obrazovek.md`)

### 4. Stavba
Po jedné úpravě: postav, podívej se, posuď, oprav, znovu se podívej. Jak na to s pomocníky, je níž v části „Jak pracovat“.

### 5. Cizí oko
Dělej ji i u hry bez úprav. Dva posuzovatelé, kteří hru nestavěli a neznají záměr. Jeden se dívá očima devítiletého dítěte na snímky hry, druhý očima trenéra, který má v šatně tři minuty, na hru i administraci. Zadání pro oba k překopírování je v `references/iterace-a-hodnoceni.md`, bodě 6. „Dítě“ dostane očíslované snímky cesty hráče: vypni běžící ukázku a spusť `python3 qa/pruchod.py --cesta <složka>` (snímky rodiče a správy mu nedávej). „Trenér“ dostane adresu místní ukázky a zkušební PIN. Bez Pythonu a Playwrightu vyfoť stejnou cestu prohlížečem, který umíš ovládat. Oprav všechno, co brání ve hře, a z ostatního to, co by vadilo i tobě na snímku.

### 6. Kontroly
`npm test`, `npm run typecheck`, `npm run databaze -- --kontrola` a na sestavené verzi seznam „Před nasazením“ z `references/kontroly.md`, bodu 2. Druhá část seznamu potřebuje skutečný telefon a přijde ve fázi 7. `qa/pruchod.py` projde hru v prohlížeči sám, ale potřebuje Python a Playwright. Bez nich projdi stejnou cestu jiným nástrojem nebo s trenérem. Co zůstalo neověřené, napiš; bez šesti věcí ze začátku toho seznamu ale hru dětem nedávej. (`references/kontroly.md`)

### 7. Spuštění
Účty zakládá trenér, ty ho vedeš po jednom kroku. Domluv se s ním, kdo a kdy dětem pošle odkaz a kdo bude odpovídat, když něco nepůjde. Před každým nasazením si řekni o ano. Hotovou adresu si nejpozději dva dny před začátkem zkouší jen trenér, s vymyšleným hráčem, na skutečném iPhonu a Androidu; aby šel vyzkoušet i zápis, povolí v `/admin` dočasně zápis mimo termín (vyčištění ho zase vypne). Druhý den ověří, že zůstal přihlášený, a ještě před prvním dnem výzvy hru v `/admin` vyčistí, zadá soupisku a teprve pak pošle dětem odkaz, který v sobě má kód týmu. První přihlášení ať udělají děti nejlíp společně na tréninku: dres dostane, kdo si k němu první nastaví PIN. (`references/spusteni-a-provoz.md`)

### 8. Provoz a konec
Do administrace a k údajům dětí chodí trenér, ty mu říkáš, kam se podívat a co stáhnout. Chyby opravuj po jeho souhlasu a připomínej zálohy. Měj připraveno, co bude po splnění cíle: tým k němu může dojít dřív. Po skončení trenéra proveď stažením výsledků a smazáním údajů dětí. (`references/spusteni-a-provoz.md`)

## Jak pracovat

Takhle vznikla hra, ze které je kostra. Podrobnosti a vzorová zadání jsou v `references/spoluprace-agentu.md` a `references/iterace-a-hodnoceni.md`; přečti je před fází 4, a když ji přeskakuješ, tak před fází 5.

**Role.** Ty jsi vedoucí: mluvíš s trenérem, rozhoduješ, píšeš zadání a sám si prohlížíš výsledky. Když umíš spouštět pomocníky (agenty), rozděl mezi ně samostatné části:

| Role | Dostane | Vrátí |
|---|---|---|
| Stavitel | Cíl, co číst, které soubory vlastní, co nesmí, co znamená hotovo | Změny, snímky, co neověřil |
| Posuzovatel | Jen snímky, pásy pohybu nebo místní ukázku a zadání své role, žádné vysvětlování záměru | Tři nejhorší místa a závěr pustit / nepustit |
| Zkoušející | Místní ukázku s vymyšlenými hráči a úkoly hráče a trenéra | Chyby s kroky k zopakování |
| Jiný model, když ho máš | Celý kontext v jednom zadání, bez osobních údajů | Druhý názor na návrh, češtinu, animaci |

- Kdo stavěl, neposuzuje. Autor vidí na obrázku svůj záměr, cizí vidí chybu.
- Dva až tři stavitelé najednou, každý s vlastními soubory a vlastní kopií. Víc jich neutáhne počítač a ty je nestihneš kontrolovat.
- Malé věci udělej sám. Zadání pomocníkovi se vyplatí, když je práce samostatná a umíš ji jasně popsat.
- Zprávu pomocníka ber jako tvrzení. Otevři snímek a podívej se.

**Bez pomocníků** pracuj po jedné obrazovce a cizí oko nahraď novou konverzací, do které trenér vloží jen snímky a zadání posuzovatele. Když trenér není u počítače, projdi snímky podle zadání posuzovatele sám, najdi u každého nejslabší místo a do zprávy napiš, že cizí oko ještě chybí.

**Smyčka.** Kritéria hotového si napiš předem (tabulka je v `iterace-a-hodnoceni.md`). U obrazovky počítej se 3 až 5 koly, u animace s více. Přestaň, když dva noví posuzovatelé řeknou „pustit“ nebo „po drobných opravách“, ty opravy jsou hotové, nikdo nenašel nic, co brání ve hře, a trenér řekl ano. Když druhé kolo nepomohlo, neopakuj stejný postup potřetí a změň způsob.

**Animace.** Tři věci, na kterých se pozná amatérská práce: prolínání póz, klouzající nohy a strašidelný obličej. **Když nemáš nástroj na obrázky a video, použij figurky z kostry a jen je přebarvi.** Nekresli náhradní v kódu, vypadají hůř než ty hotové. Jinak cvik dělej z videa jednoho pohybu rozloženého na snímky v jednom obrázku a maskota jako postavičku s klouby, kterou hýbe kód podle času. Kontroluj po snímcích vedle sebe ve dvojnásobné velikosti, ne přehráváním. Než začneš se vzhledem nebo pohybem, vyber si příručku v `references/inspirace.md`. (`references/animace.md`)

## Co odevzdat trenérovi

Krátkou zprávu bez technických slov: odkaz nebo jak si hru otevřít (ve Windows poklepe ve složce hry na `spustit-ukazku.cmd`, na Macu na `spustit-ukazku.command`), dva až čtyři snímky, co jsi vyzkoušel, co jsi neověřil, co je teď na něm. Když potřebuješ schválení, polož jednu otázku, na kterou jde odpovědět ano nebo ne.
