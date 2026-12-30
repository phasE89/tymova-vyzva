# Iterace a hodnocení

**Kdy číst:** než začneš hru upravovat nad rámec nastavení (kritéria se píšou předem), před fází 5 a pokaždé, když si říkáš „to už je hotové“.

## 1. Smyčka

**Postav → podívej se → posuď → oprav → znovu se podívej.**

1. **Postav** jednu věc v plném rozsahu, i s chybovým a prázdným stavem.
2. **Podívej se** na skutečný snímek z běžícího prohlížeče: telefon 390×844, malý telefon 320×568, počítač 1440×900. U pohybu na pás snímků (viz `animace.md`).
3. **Posuď** podle kritérií z bodu 3. Nejdřív napiš, co je na snímku vidět, teprve potom, co jsi chtěl.
4. **Oprav** nejhorší věc, ne nejsnazší.
5. **Znovu se podívej.** Oprava často rozbije něco vedle. Porovnej snímek před a po.

Věta „mělo by to fungovat“ znamená, že jsi krok 2 vynechal.

## 2. Kolik kol a kdy přestat

| Co | Kolik kol nám stačilo (zkušenost z jedné hry) |
|---|---|
| Běžná obrazovka | 3 až 5 |
| Figurka cviku | 4 kola s připomínkami člověka, uvnitř každého několik vlastních |
| Větší animovaná oslava | 5 průchodů, v každém 8 až 15 vykreslení a oprav |
| Texty | návrh, kontrola češtiny, schválení člověkem |

Přestaň, když platí všechno tohle:
- dva noví posuzovatelé řeknou „pustit“, nebo „pustit po drobných opravách“ a ty opravy jsou hotové,
- nikdo nenašel nic, co brání ve hře,
- člověk to viděl a řekl ano.

Když cizí oko nebylo k dispozici, napiš to trenérovi a rozhodnutí nech na něm.

Když druhé kolo nepřinese zlepšení, neopakuj stejný postup potřetí. Změň způsob (u figurek jsme přešli z prolínání póz na video) nebo věc vypusť. Co už člověk schválil, dál neměň: v dalším kole oprav jen to, na co si stěžoval.

## 3. Kritéria napsaná předem

Tabulku si zkopíruj do zápisníku a u každé obrazovky vyplň ano/ne a důkaz (snímek nebo číslo). Známky od jedné do deseti nestačí: vlastní posuzovatelé dávali naší přeplácané verzi 7 až 8 bodů z 10, protože nikdo neměřil množství. Čísla níže jsou naše pracovní hranice, ne norma.

| Oblast | Otázka | Jak to poznáš |
|---|---|---|
| **Srozumitelnost** | Ví dítě do pěti vteřin, co má udělat? | Ukaž snímek někomu, kdo hru nezná, a zeptej se „co bys zmáčkl?“ |
| | Je hlavní věc vidět bez posouvání? | Snímek 390×664 bez posunutí (iPhone s lištami prohlížeče) |
| | Je na obrazovce jen jedno výrazné tlačítko? | Spočítej plná barevná tlačítka |
| **Čitelnost** | Je nejmenší písmo aspoň 14 px a běžné 17 až 19 px? | Změř v prohlížeči |
| | Vejde se jméno o 14 písmenech a trojciferné číslo? | Zkušební hráč s dlouhým jménem, 300 opakování |
| **Radost** | Odpoví hra na každé klepnutí do 100 ms? | Zpomalené video nebo snímky po 50 ms |
| | Usměje se dítě aspoň jednou za návštěvu? | Zeptej se dítěte, ne sebe |
| | Dá se krátká oslava po zápisu přeskočit a netrvá přes 4 vteřiny? | Stopky |
| **Telefon** | Dá se vše zmáčknout palcem, prvky aspoň 44 px (hlavní tlačítko 48) a mezery 8 až 12 px? | Změř; projdi na skutečném telefonu |
| | Neposouvá se stránka do strany na 320 px? | `scrollWidth` = šířka okna |
| **Klid** | Je na telefonu bez posouvání vidět nejvýš 6 bloků a 18 krátkých údajů? | Spočítej na snímku |
| | Hýbe se v klidu nejvýš jedna věc? (maskot, nebo jemné dýchání figurky) | Dívej se 10 vteřin bez dotyku |
| | Je každá informace na obrazovce jen jednou? | Hledej stejné číslo dvakrát |
| | Jsou nejvýš dva ukazatele postupu? | Spočítej |
| **Texty** | Je nadpis do tří slov a vysvětlení do jedné věty? | Přečti nahlas |
| | Sedí skloňování pro 1, 2, 5 a 21 a rod u chlapce i dívky? | Zkušební data |
| | Nedá se věta přečíst dvojsmyslně? | Přečti ji někomu, kdo hru nezná |
| | Nevyčítá nic dítěti, že necvičilo? | Hledej „zapomněl“, „nesplnil“, „ztratíš“ |
| **Rychlost** | Je zápis hotový do pěti klepnutí? | Spočítej |
| | Je stránka použitelná na pomalém telefonu do tří vteřin? | Zpomal v prohlížeči síť a procesor 4× |

## 4. Přeplácanost

Tohle byla naše největší chyba. Velká přestavba přidala desítky překvapení a drobných ozdob. Trenér ji označil za přeplácanou a nepřehlednou a zahodili jsme ji.

Jak se to pozná:
- k hlavnímu úkolu dne se musí posouvat,
- stejný údaj je na obrazovce dvakrát až pětkrát,
- všechno má obrys, stín a barvu, takže nevyniká nic,
- ovládání zvuku, maskota a nastavení je vidět pořád,
- každá novinka přidala na obrazovku něco trvalého.

Jak z toho ven:
1. Napiš jednou větou, k čemu obrazovka je. Co té větě nepomáhá, schovej nebo odeber.
2. Zábavu přesuň do pohybu, zvuku a překvapení, která se ukážou až po klepnutí.
3. Co odebereš, musí být dostupné nejvýš dvěma klepnutími, nebo to nikomu nechybělo.
4. Nová funkce nesmí přidat další prvek, který je vidět pořád. Když ho opravdu potřebuje, něco jiného odejde.

## 5. Posuzování naslepo

- Posuzovatel dostane jen snímky, nebo místní ukázku s vymyšlenými hráči, nikdy hru, ve které hrají děti. Nečte kód, zadání ani cizí posudky a neslyší „chtěli jsme, aby…“. Vzor zadání je v `spoluprace-agentu.md`, bod 5.
- Dva posuzovatelé nezávisle na sobě. Když oba ukážou na stejné místo, je to skoro jistě skutečná chyba.
- Před snímkem odsuň myš z tlačítek. Dva naši posuzovatelé hlásili „vybledlé tlačítko“ a byla to jen myš, která na něm po klepnutí zůstala. Počkej i na konec animace: okno vyfocené napůl otevřené vypadá jako nečitelné. Nástroje v `qa/` dělají obojí samy.
- Limit slov a závěr na výběr ze tří možností. Bez toho dostaneš dlouhý seznam drobností.
- Na každé kolo nový posuzovatel.

### Párové srovnání
Známky se u různých posuzovatelů liší, odpověď „A, nebo B?“ je spolehlivější. Hodí se pro výběr ze dvou návrhů nebo pro „je nová verze lepší než stará?“. (V naší hře jsme porovnávali tři návrhy vzhledu vedle sebe; prohazování pořadí je doporučení navíc.)

```text
Na snímcích A a B je stejná obrazovka dětské hry, dvě verze. Nevíš, která je novější.
1. Na které devítileté dítě dřív najde, kde zapsat trénink? Proč?
2. Která je klidnější?
3. Kterou bys pustil dětem a co bys z té druhé převzal?
Odpověz: A / B / nerozhodně, a nejvýš tři věty.
```

Druhému posuzovateli snímky prohoď. Když každý vybere jinou verzi, je to nerozhodně. Ukazuj stejná data a stejnou velikost.

## 6. Dva pohledy, které nevynechávej

**Devítileté dítě otevře hru poprvé**
```text
Je ti devět, trenér poslal odkaz. Držíš tátův telefon, čteš pomalu a nechceš číst dlouhé věty.
Dívej se jen na snímky v pořadí a u každého řekni:
co je to za hru; co teď zmáčkneš; co podle tebe znamená každé číslo; čemu nerozumíš;
co je trapné nebo pro malé děti; co chceš zkusit znovu.
Na konec: pustit / pustit po drobných opravách / ještě ne.
```

**Trenér v šatně s telefonem**
```text
Jsi trenér. Za tři minuty začíná trénink, kolem je hluk, v ruce máš jeden telefon.
Hra běží na <adresa>, administrace na <adresa>/admin, PIN <zkušební PIN>. Všichni hráči jsou vymyšlení.
Úkoly: přidej nového hráče; dítě zapomnělo PIN; dítě říká, že se včerejší zápis neuložil;
zjisti, kdo dnes cvičil; změň druhou odměnu.
U každého: kolik klepnutí, kde ses zasekl, co ses bál zmáčknout.
Na konec: pustit / pustit po drobných opravách / ještě ne.
```

Snímky pro „dítě“ mají být očíslované v pořadí cesty: výběr hráče, PIN, prázdný zápis, vyplněný zápis, potvrzení, kabina, žebříček, odznaky. Přesně takové vyrobí `python3 qa/pruchod.py --cesta <složka>`, za nimi i pohled rodiče a záložky správy. Snímky z průchodu bez `--cesta` se na to nehodí: cíl si schválně sníží, aby došel k oslavě.

Agent v roli dítěte je jen pomůcka. Se skutečnými dětmi jsme hru předem nezkoušeli a některé věci jsme se dozvěděli až za provozu, třeba že se po otevření odkazu z chatu musely znovu přihlašovat PINem. Když to jde, nech hru před spuštěním projít dvě děti a jen se dívej.

## 7. Jak ukazovat výsledek člověku

- **Skutečné snímky** z místní ukázky, telefon i počítač, s vymyšlenými daty, jaká budou mít děti. Prázdná hra se samými nulami nic neřekne.
- **Před a po** vedle sebe, stejná obrazovka a velikost.
- **Jedna otázka, na kterou jde říct ano nebo ne:** „Mám to takhle nasadit?“ Dvě otázky v jedné zprávě se vrátí s jednou odpovědí.
- Napiš, **co ověřené není** („na skutečném iPhonu jsem to neviděl“).
- U pohybu pošli pás snímků, a když ho umíš natočit, i krátké video. Popis nestačí.
- Jména na snímcích jen vymyšlená, i když se posílají jen trenérovi.
- Neposílej průběžné zprávy o každém kroku. Trenér posuzuje hotovou věc.

Vzor zprávy:
```text
Kabina (stránka s tím, co se komu povedlo) má nově jeden řádek na hráče a den. Vlevo je dosavadní stav, vpravo nový.
Vyzkoušeno na telefonu i počítači s vymyšlenými hráči, na iPhonu jsem to neviděl.
Mám to nasadit? Změna se dětem ukáže hned, zápisy se jí netýkají.
```

## 8. Jak zacházet s připomínkami

1. Přečti všechny zprávy, než začneš stavět. Další zpráva často tu předchozí mění nebo ruší.
2. Rozliš **příkaz**, **otázku** a **hlasité přemýšlení**. Na otázku odpověz, nestav.
3. Když nevíš, co člověk myslí, zeptej se jednou větou a nabídni dvě možnosti.
4. Hledej příčinu. Stížnost na málo snímků v animaci jednou znamenala pomalý rozběh, ne počet snímků.
5. Oprav ohlášenou věc a najdi stejnou chybu na ostatních místech.
6. Texty, které člověk napsal sám, jen oprav. Nepřepisuj mu styl.
7. U textů a názvů pošli nejdřív pár návrhů, stav až po výběru.
8. Svou chybu přiznej rovnou a napiš, co jsi s ní udělal.
9. Rozhodnutí zapiš, ať se k odmítnuté věci nevrátíš.
