# Pravidla hry

**Kdy číst:** jakmile znáš odpovědi trenéra (fáze 1 a 2), a pokaždé, když chce změnit body, cíl, odznaky nebo délku výzvy.

Čísla o chování dětí jsou z jedné hry: 28 dětí kolem deseti let, 22 dní přes zimní pauzu, tři cviky. Ber je jako první odhad pro svůj tým, ne jako normu.

Dvě slova, která se opakují: **kabina** (v nefotbalové hře „Nástěnka“) je stránka s tím, co se komu povedlo, kde si děti dávají reakce z pevné nabídky. **Přihrávka** je povzbuzení, které hráč pošle spoluhráči jedním klepnutím.

## 1. Co mají pravidla zařídit

1. Tým má společný cíl a každý k němu může přispět.
2. Nikdo nevyhraje tím, že doma cvičí tři hodiny.
3. Kdo vynechá den, týden nebo začne pozdě, má pořád proč otevřít hru.
4. Dítě spočítá své body z hlavy.
5. Hra nikoho nezahanbí před ostatními.

## 2. Body a stropy

Výchozí nastavení kostry (`vyzva.config.ts`):

| Cvik | Body za kus | Denní strop | Nejvýš bodů |
|---|---|---|---|
| Nožička | 1 | 180 | 180 |
| Dřep | 2 | 45 | 90 |
| Klik | 3 | 30 | 90 |

**Denní strop bodů je 180 ze všech cviků dohromady.** Plný den jde splnit samými nožičkami, nebo třeba 45 dřepy a 30 kliky. Splněný den, který drží sérii, je od 60 bodů.

Proč takhle:
- Strop vyrovná silné a slabé: nejvýš jde získat stejně pro každého. Rozhoduje, kolik dní dítě přišlo.
- Nedá důvod dělat stovky kliků denně. Bezpečnou dávku ale neurčuje, tu musí říct trenér.
- Opakování nad strop se zapíšou do profilu, jen už nenesou body. Nepobízej k nim. Popisek „nad denní limit“ je srozumitelnější než „0 bodů“.

**Jak body zvolit pro jiné cviky:** zeptej se trenéra, kolik má dítě z jeho týmu zvládnout za den bez bolesti. To je strop. Body nastav tak, aby i dva cviky, které dají nejmíň, daly dohromady celé denní maximum. Dítě bez švihadla nebo míče pak nepřijde o body. Když má hra jen dva cviky, ať na plný den stačí ten, který nic nepotřebuje. Když pomůcku chtějí oba, řekni to trenérovi a nabídni třetí cvik bez ní; výběr je na něm. `npm run databaze -- --kontrola` tě upozorní, když to nevychází.

**Doma cvičí dítě samo.** Do hry patří jen to, co děti bezpečně zvládnou bez dopomoci, bez žíněnky a bez nářadí (míč a švihadlo nevadí). Salto a cviky se zátěží do ní nedávej ani na přání. Most, stojku nebo kotoul sám nenabízej, a když je trenér chce, zeptej se: „Můžou to všechny děti bezpečně dělat doma, i když u toho nikdo není?“ Bez jasného ano navrhni bezpečnější cvik, který připravuje totéž.

**Mladší děti nebo „jen čtvrt hodiny denně“:** body za kus nech stejné a sniž stropy cviků. Zároveň sniž denní strop bodů, minimum pro sérii i cíl na hráče, jinak na ně nedosáhnou. Příklad, který si pro atletický kroužek osmi- až desetiletých navrhl jeden zkušební stavitel (žádné děti podle něj zatím necvičily, je to jen odhad ke schválení):

| | Denní strop | Bodů |
|---|---|---|
| Dřepy, výpady | po 30 | po 60 |
| Angličáky (5 bodů) | 12 | 60 |
| Plank (15 bodů za 30 vteřin) | 2 minuty | 60 |
| Švihadlo (10 bodů za 30 vteřin) | 3 minuty | 60 |
| **Den celkem** | | **120**, série od 40, cíl 48 na hráče a den |

Na plný den tu stačí kterékoli dva cviky, všech pět i s přestávkami zabere asi čtvrt hodiny. Dávku vždycky potvrdí trenér.

**Cviky na čas** (plank, sed u zdi, švihadlo): počítej po celých půlminutách, například 15 bodů za 30 vteřin planku a 10 bodů za 30 vteřin švihadla. Tak je mají i hotové cviky v `lib/cviky-katalog.ts`. V nastavení je to `unit: "seconds"`, `per: 30`. Tlačítka + a − jdou po stejném kroku a co je nad celý krok, se zahodí. Krátké výdrže, třeba stoj na jedné noze nebo výdrž ve výpadu, a u dětí mladších osmi let i plank, proto počítej po 5 nebo 10 vteřinách (plank 5 bodů za 10 vteřin). Kdo vydrží dvacet vteřin, by s půlminutami dostal nulu.

**Cviky v sériích:** v jiné naší výzvě s pěti cviky se zapisovaly série místo opakování. Dětem musí být jasné, co znamená „1“. Napiš to k tlačítku: „1 série = 10 výpadů“.

Pravidlo si ověř s trenérem na dvou příkladech z jeho cviků, jednom pod stropem a jednom přes něj (vzor je ve `SKILL.md`, fáze 2). Přesně na tohle se ptal i náš trenér, i když hru sám zadával.

## 3. Společný cíl

```text
denní cíl    = počet hráčů × denní strop × podíl
celkový cíl  = denní cíl × počet dní
milníky      ≈ třetina, dvě třetiny, celek
```
Denní cíl hra zaokrouhlí na desítky a odměny na hezká čísla, proto se od tvého výpočtu o trochu liší. Platí to, co ukáže `--kontrola`.

Kostra začíná s podílem 40 % (`goalPerPlayerDay: 72` při stropu 180) a cíl se přepočítává podle soupisky, dokud ho trenér nepřepíše ručně. S ním se samy přepočítají i odměny; body u `milestones` určují jen poměr mezi nimi. Kolik to vyjde pro 10 až 25 hráčů, vypíše `npm run databaze -- --kontrola`; s číslem na konci (`--kontrola 22`) počítá právě pro tolik dětí. 14 hráčů × 72 × 21 dní ≈ 21 000 bodů.

**Co se opravdu dělo** (denní průměry jsou z prvních 14 dní téže výzvy):
- Cvičilo 13 až 20 dětí z 28 denně, průměrně 16, tedy asi 57 %.
- Kdo cvičil, sebral v průměru asi 170 ze 180 bodů. Strop se stal denní normou.
- Tým sbíral kolem 2 700 bodů denně proti cíli 2 000 a hotový byl 17. den z 22.
- Po prvních devíti dnech: 4 děti ještě nezačaly, 5 cvičilo 1 až 3 dny, 9 dětí 4 až 6 dní, 10 dětí 7 až 9 dní.

Z toho plyne:
- Pro zapálený tým byl podíl 40 % nízký. Podíl 45 až 50 % by vyšel blíž ke konci výzvy. U jiných našich týmů byl stejný podíl naopak příliš vysoký. Zeptej se proto trenéra, kolik dětí obvykle chodí na trénink.
- **Naplánuj, co bude po cíli.** Oslava, dál se dá zapisovat a získávat odznaky. Jinak nemají děti v posledních dnech proč hru otevřít.
- Snížit cíl v půlce je lepší než ho nestihnout. Zvyšovat ho, když se tým blíží, je nefér. Když trenér během výzvy někoho přidá, cíl a další odměny se o něco posunou, a to i za dny, které už proběhly; co tým vybojoval, mu hra nechá. Správa to před přidáním ukáže. Kdo nechce cíl zvedat, vypne nejdřív v záložce Cíl a odměny „Počítat cíl podle počtu hráčů“.

## 4. Pořadí a spravedlnost

- Hlavní číslo na úvodní obrazovce patří týmu. Žebříček je na vlastní stránce.
- Ukazuj prvních deset a vlastní řádek hráče. Pod nimi je celý tým podle abecedy, bez pořadí a bodů: každého jde najít kvůli přihrávce nebo ho najde rodič, a nikdo není veřejně poslední. Nikdy seznam „kdo dnes necvičil“; ten vidí jen trenér.
- Shoda bodů: stejné místo, výš je, kdo je měl dřív.
- Zkušební účty a účet trenéra se nepočítají do pořadí ani do týmu.
- Odměny jsou společné. Trenér je napíše sám; hned první ať je něco, co zažijí spolu.

## 5. Série a zameškaný den

- Série = dny za sebou, ve kterých dítě splnilo nejmenší počet bodů (`streakMin`, v kostře 60; v běžící hře platí číslo z `/admin`).
- Včerejší série platí do půlnoci dneška, i když je dnešní zápis zatím malý. U nás to chvíli bylo špatně a dítě vidělo nulu uprostřed cvičení.
- Zameškaný den nejde dohnat dvojitou dávkou. Dítě smí zapsat jen dnešek, starší den doplní trenér.
- Přerušená série se nekomentuje. Hra ukáže nejdelší sérii, ta zůstává navždy.
- Vedle série měj odznaky za **počet dní celkem**. Ty dostane i ten, kdo byl týden nemocný.

## 6. Odznaky

- Každý cvik má odznak ve třech stupních (například 100, 250 a 500 dřepů za celou výzvu). K nim odznaky za dny, za sérii, za povzbuzení druhých a pár tajných.
- První odznak dej za první zápis. Dítě má odejít první den s něčím v ruce.
- **Krátká výzva:** nejvyšší stupeň nesmí chtít víc než asi 85 % toho, co jde za celou dobu sebrat. U výzvy na 12 dní by odznak za 20 dní nezískal nikdo. Hra stupně podle délky výzvy sníží sama, ale jen na to, co zvládne dítě se skoro plným stropem každý den. Pro výzvu kratší než tři týdny proto stupně cviků (`ladder`) sniž ve stejném poměru jako délku a album si prohlédni. Cvik přidaný v půlce počítej jen ze zbývajících dnů.
- Projdi všechny odznaky a u každého si odpověz: jde získat na telefonu širokém 320 px? Jde získat i o víkendu, bez počítače, bez pomoci druhého? Dá se nenávratně minout?
- Odznak vázaný na jedno datum je v pořádku, když o něm dítě ví předem.
- Nevymýšlej odznak, který za jeden den vyžaduje víc než denní strop. Dítě by za něj cvičilo a body nedostalo.

## 7. Podvádění bez podezírání

Zápis stojí na čestném slově. Řekni to dětem jednou větou a dál je nehlídej.

Co hlídá server, tiše a pro všechny stejně:
- stropy bodů a rozumné nejvyšší počty na jeden zápis a den,
- jen dnešní datum podle hodin serveru,
- vlastní zápis jde smazat do 15 minut od uložení, potom ho opraví trenér,
- stejný zápis odeslaný dvakrát se počítá jednou.

Trenér vidí všechny zápisy a může je opravit. Hra nikdy nepíše „to je podezřelé“. Když číslo nesedí, promluví si trenér s dítětem.

## 8. Tajná překvapení

- Věci na scéně jdou rozhýbat klepnutím a některé přinesou tajný odznak. V kostře má každá scéna svoje tři v `lib/sceny.ts` (`secrets`): co, kolik klepnutí, nápověda. Když scénu ve hře vyměníš, už získané odznaky dětem zůstanou.
- Nápověda navede, ale neřekne počet. „Lampa nevydrží všechno.“
- Musí jít najít na nejmenším telefonu i na počítači. Zkus to opravdu proklepat.
- Kdo tajemství nenajde, nesmí přijít o body ani o odměnu týmu.
- Dvě až pět stačí. Prozrazení nech na dětech.

## 9. Novinky v průběhu

- Novinka uprostřed výzvy přinesla víc hraní, ne víc cvičení: vánoční překvapení se ukázalo na přihrávkách a odznacích, počet cvičících dětí nezvýšilo (zkušenost z jedné hry).
- Lidé si nové funkce všímají pomalu. Reakce v kabině první dny nikdo nepoužil, přihrávky za celou dobu poslala asi polovina dětí. Novinku ať ohlásí trenér v týmové skupině.
- Body, stropy a cviky uprostřed výzvy měň jen z vážného důvodu, třeba když dětem něco ubližuje. Platí to pak pro další tréninky, už připsané body, odznaky i plné dny zůstanou. Když strop zvedneš, cíl nech, kde je: zvyšovat ho uprostřed výzvy je nefér (`spusteni-a-provoz.md`, bod 5).
- Hromada příspěvků je spam: víc odznaků jednoho dítěte patří do jednoho řádku, tréninky mají přednost.
- Kabina nemá volný text, jen reakce z pevné nabídky. Není co hlídat a nikdo tam nikoho neurazí.

## 10. Trenér rozhoduje o zapojení

Jeden náš tým s 29 dětmi na soupisce nezapsal první týden nic. Příčinu neznáme; nabízí se, že o hře nikdo dětem neřekl. V týmu, kde trenér poslal odkaz a sám vysvětlil pravidla, cvičila většina dětí od prvního dne. Neber to jako důkaz, ale jako důvod domluvit se s trenérem předem, kdo a kdy pošle první zprávu a kdy připomene odměnu.

## 11. Vyhrocené situace

**„Zapsal jsem to a ono se to neuložilo.“**
1. Nejdřív dítěti věř a poděkuj za zprávu.
2. Trenér se podívá v administraci, jestli zápis existuje a jestli hra ten den návštěvu dítěte zaznamenala.
3. Trenér tam vidí i to, jestli ten den prošly zápisy ostatních dětí. Ty do administrace nechoď.
4. Drž se jen toho, co data ukazují: „Ten den od něj na server nic nedorazilo, ostatní zápisy prošly.“ To neznamená, že dítě lže. Mohlo vidět starou stránku nebo nemít signál. Trénink uložený bez signálu čeká v telefonu a pošle se, až dítě hru znovu otevře. Když mezitím přešla půlnoc, hra ho sama do nového dne nezapíše a nechá čísla na dítěti.
5. Rozhodne trenér. Když zápis doplní za starší den, ať se u dítěte podívá i na sérii a odznaky.

**Dva sourozenci na jednom telefonu.** Přihlášený je vždycky jen jeden. V Profilu se odhlásí a druhý si vybere svůj dres; rozepsaná čísla se nepomíchají.

**Dítě se přihlásilo za spoluhráče.** Trenér zruší PIN ve chvíli, kdy má to správné dítě hru u sebe otevřenou: účet se odhlásí všude a dítě si hned nastaví nový. Kdo je první, ten dres má. Pokusy o PIN se počítají hlavně pro dvojici zařízení a účet (v kostře 8 za 10 minut), společný strop účtu je mnohem vyšší. Kdyby platil jen přísný strop pro účet, děti by si účty navzájem zamykaly.

**Rodič nesouhlasí, že je dítě v žebříčku.** Nejdřív nabídni přezdívku nebo jméno „Hráč 14“: body týmu zůstanou. Spoluhráči ho ale podle čísla můžou poznat, řekni to rodiči rovnou. Teprve když to nestačí, trenér hráče na soupisce skryje. Tím z týmového součtu zmizí i jeho body, takže to trenérovi řekni předem a dítě kvůli tomu nepřemlouvejte.

**Tým zjevně nestíhá.** Trenér sníží cíl a řekne to dětem. Hra o tom nic neoznamuje.

**Dítě přehání.** Nad strop už hra body nedává, cvičit ale dítěti nezabrání. Když píše vysoká čísla opakovaně, promluví si trenér s ním a s rodiči, ne hra.
