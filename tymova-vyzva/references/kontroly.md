# Kontroly

**Kdy číst:** před spuštěním, před každou změnou v běžící hře a při hledání chyby, kterou „u nás není vidět“.

## 1. Kdy co zkoušet

| Kdy | Co |
|---|---|
| Po každé úpravě kódu | `npm run databaze -- --kontrola` (nastavení), `npm run typecheck` a `npm test`: rychlé testy výpočtů (body, série, stropy, odznaky, datum, čeština). Testy počítají s vlastním zkušebním týmem; tvoje cviky a stropy hlídá `--kontrola`. |
| | Na běžném počítači minuta až dvě, na vytíženém `npm install` i `npm test` pět minut a `npm run build` sedm. Dej jim deset minut, než je prohlásíš za zaseknuté. |
| Po dokončení obrazovky | Snímky ve třech velikostech, prázdný stav, chyba, dlouhé jméno, malý telefon |
| Před nasazením | Seznam „Před nasazením“ z bodu 2 na sestavené verzi |
| Po nasazení, než pošleš odkaz | Druhá část bodu 2, na opravdovém telefonu |
| Před změnou v běžící hře | Dotčená část, vracející se hráč, stará stránka na pozadí, hlavní cesta: přihlásit, zapsat, žebříček |
| Hned po nasazení | Kontrola naživo jen čtením (bod 4) |
| Den předtím, než se něco spustí podle data | Projít hru s datem posunutým na ten den |

**Dva hotové nástroje** (chtějí Python s `playwright` a `pillow`):
- `python3 qa/pruchod.py` projde hru jako hráč, trenér i rodič, vyfotí obrazovky a trvá minutu až pět podle toho, co všechno počítač dělá. Z práce trenéra zkouší přihlášení a změnu cíle; cíl si přitom schválně sníží, aby došel k oslavě, proto na jeho snímcích čísla nesedí. Hru si spustí sám na volném portu (jiný mu dáš proměnnou `PORT`). Proto před ním ukázku ve stejné složce vypni. S `--cesta` nic nezkouší a jen vyfotí očíslovanou cestu pro posuzovatele.
- `python3 qa/pas.py domu.png` vyfotí jednu obrazovku (`--cela` i s tím, co je pod okrajem) nebo pás pohybu. Potřebuje běžící `npm run ukazka`. Volby jsou nahoře v souborech.

Ve Windows piš místo `python3` jen `python` nebo `py`. Zápis `JMÉNO=hodnota příkaz` platí pro Mac a Linux. V Příkazovém řádku je to `set JMÉNO=hodnota&& příkaz` a po skončení `set JMÉNO=`, v PowerShellu `$env:JMÉNO="hodnota"; příkaz` a pak `Remove-Item Env:JMÉNO`; jinak hodnota zůstane i pro další příkazy. V PowerShellu piš `npm.cmd` místo `npm`.

Před spuštěním hry zkoušej **sestavenou** verzi, ne jen vývojovou: `npm run build` a potom `python3 qa/pruchod.py --sestavena`. Rukou ji otevřeš přes `node scripts/local.mjs --ukazka --start` (místní databáze a vymyšlený tým). Nezkoušej na ostré databázi, ve které už hrají děti; jediná výjimka je v bodu 4.

## 2. Seznam před spuštěním

### Před nasazením

**Bez těchhle šesti hru dětem nedávej**, ani když zbytek seznamu nestihneš:
- [ ] Dítě se přihlásí a po zavření a otevření prohlížeče je pořád přihlášené.
- [ ] Zápis se uloží jednou a připíše se správnému hráči do správného dne.
- [ ] Termín, cíl, stropy a odměny v `/admin` jsou ty, které trenér schválil.
- [ ] Bez kódu týmu není vidět ani jedno jméno.
- [ ] Bez PINu trenéra se do `/admin` nikdo nedostane.
- [ ] Ve hře není nic z ukázkového týmu.

**Hlavní cesta**
- [ ] Nové dítě: otevřít odkaz s kódem → vybrat jméno → vytvořit PIN → zapsat → vidět body týmu.
- [ ] Trenér: přidat hráče, zrušit mu PIN (nový si dítě vymyslí samo), doplnit zápis za včerejšek, stáhnout výsledky.
- [ ] Rodič: vstoupit přes `/rodice` PINem od trenéra, všechno si prohlédnout, ale nic nezapsat.

**Ukládání**
- [ ] Dvojí klepnutí na Uložit = jeden zápis.
- [ ] Odpověď serveru se ztratí a hra odešle zápis znovu se stejným `id` = jeden zápis.
- [ ] Bez signálu: srozumitelná věta, rozepsaná čísla zůstanou i po obnovení stránky. Uložený trénink se po návratu signálu pošle sám a jen jednou; když dítě hru mezitím zavřelo, tak po dalším otevření ve stejný den.
- [ ] Dvě otevřené karty s různými hráči: zápis nesmí přistát druhému (`expected_player_id`).
- [ ] Všechny děti ukládají naráz. Zkoušeli jsme 28 současných zápisů a celou sezónu, asi 1 800 zápisů; nejpomalejší trval 2,3 s.

**Datum**
- [ ] Zápis ve 23:59 a v 00:01 podle času v `timezone`, i když má telefon hodiny posunuté o dvě hodiny.
- [ ] Den před začátkem: hra jasně říká, kdy začne, a zápis nejde (pokud trenér dočasně nepovolil zápis mimo termín).
- [ ] První den, poslední den, den po konci. Ukázka začíná devátým dnem (u kratší výzvy dřív); jiný nastavíš proměnnou `UKAZKA_DEN`: `0` je den před začátkem, `1` první den, `posledni`, `po`. Například `UKAZKA_DEN=posledni npm run ukazka`.
- [ ] Album a kalendář ve skutečném termínu: `npm run ukazka -- --termin`. Bez toho ukázka výzvu posouvá kolem dneška a odznaky na datum v ní nejsou vidět.
- [ ] Každý zvláštní den (svátek, odznak na datum) s vynuceným datem: `QA_FORCE_CLOCK=2027-01-23T10:00:00+01:00 npm run dev`. Na ostrém serveru je to schválně vypnuté. `npm run dev` i ukázka mají vždycky vlastní databázi v počítači, i kdyby ve složce ležel `.env.local`.

**Změna v běžící hře: nová verze nad starými daty**
Ukázka začíná vždycky znovu, takže tohle neodhalí. Místní hra z `npm run dev` má ale data ve složce `.local-db`:
- [ ] Ve složce se starou verzí spusť `npm run dev`, v `/admin` (PIN 2468) přidej dva vymyšlené hráče, doplň jim pár dní a hru zastav.
- [ ] Zkopíruj `.local-db` do složky s novou verzí a spusť `npm run dev` tam.
- [ ] Body, plné dny v Profilu, odznaky, cíl a odměny jsou stejné jako předtím. Teprve potom udělej v `/admin` změnu, kterou chystáš, a podívej se znovu.

**Obrazovka**
- [ ] Šířky 320, 360, 390, 430, 768, 1024, 1440 px a telefon na šířku. Stránka nejde posunout do strany.
- [ ] Písmo zvětšené na 200 %.
- [ ] Jméno o 14 znacích, dvojciferné i trojciferné číslo, 0 bodů, 9 999 bodů.
- [ ] Spodní lišta nezakrývá tlačítko Uložit.

**Čeština**
- [ ] 1 klik, 2 kliky, 5 kliků, 21 kliků, 0 kliků.
- [ ] Věty o dívce i o chlapci. Nejjistější je vazba bez rodu: „Eliška: 45 dřepů“.
- [ ] Oslovení. Když hra neumí pátý pád, použij větu, která ho nepotřebuje.
- [ ] Žádné anglické slovo, ani v chybové hlášce, ani v názvu karty prohlížeče.

**Přístupnost**
- [ ] Celá hra klávesnicí, obrys kolem vybraného prvku je vidět.
- [ ] Automatická kontrola přístupnosti bez vážných chyb: kontrast, popisky tlačítek (rozšíření axe DevTools v prohlížeči, nebo Lighthouse v Chromu).
- [ ] Omezení pohybu v systému: hra funguje a nic se nehýbe samo.
- [ ] Stav není poznat jen podle barvy.

**Slabý telefon a síť**
- [ ] Zpomalená síť (Slow 4G) a procesor 4×: něco použitelného do tří vteřin.
- [ ] Stránka nechaná deset minut na pozadí a znovu otevřená.

**Bezpečnost**
- [ ] Bez přihlášení vrátí `/api/state` a `/api/admin` chybu 401.
- [ ] Seznam hráčů (`/api/roster`) prozradí jen jméno, číslo, obrázek a jestli už má dítě PIN. Když je zapnutý kód týmu a požadavek ho nemá, vrátí 401.
- [ ] Ve složce `.next/static` po `npm run build` není `SUPABASE_SERVICE_ROLE_KEY`, `APP_SECRET`, `ADMIN_PIN` ani `sb_secret_`. Soubory s klíči kvůli tomu neotvírej.
- [ ] Opakované hádání PINu se zpomalí.

### Po nasazení, než trenér pošle odkaz

Tohle na počítači nezjistíš. Dělá to trenér s vymyšleným hráčem, kterého pak ze hry vyčistí (`spusteni-a-provoz.md`, bod 2C):
- [ ] Projde na skutečném iPhonu a Androidu bod 3.
- [ ] Druhý den hru otevře a je pořád přihlášený.
- [ ] Holá adresa bez kódu nic neprozradí a `/admin` pustí jen s jeho PINem.

## 3. Skutečný telefon

Zmenšené okno prohlížeče neodhalí všechno. Popros člověka, ať projde na **iPhonu a na Androidu**:
1. Otevřít odkaz z chatu, ve kterém přijde dětem.
2. Přidat na plochu, zavřít, otevřít z plochy.
3. Zapsat trénink, přehrát figurku, poslechnout zvuk i s vypnutým vyzváněním.
4. Zamknout telefon, za hodinu odemknout a pokračovat.
5. Zapnout omezení pohybu.

Co jsme zjistili jen díky opravdovému telefonu: figurky z velkých listů na iPhonu zmizely, odkaz z chatu chtěl znovu přihlášení (cookie s `SameSite=Strict`; pomohlo `Lax`), dlouhé jméno se na iPhonu uřízlo.

## 4. Kontrola naživo bez zápisu

Po nasazení do běžící hry nic nezapisuj, zkušební zápis smí udělat jen trenér. Proto:
- V prohlížeči zablokuj všechny požadavky kromě čtení a spočítej, kolik jich hra chtěla odeslat:
```python
def only_read(route):
    if route.request.method not in ("GET", "HEAD", "OPTIONS"):
        blocked.append(route.request.url)
        return route.abort()
    return route.continue_()
page.route("**/*", only_read)
```
  Prohlížeč otevři s `service_workers="block"`, jinak část požadavků projde mimo tohle pravidlo.
- Ověř na holé adrese: otevře se zadání kódu týmu, není na něm chyba, šířka stránky = šířka okna, bez přihlášení vrací `/api/state` chybu 401. Nová adresa změněného obrázku (třeba `/art/…`) vrátí stav 200, zeptej se na ni přímo. Kód týmu na to nepotřebuješ a neříkej si o něj; co je za ním, zkontroluje trenér.
- Hned po nasazení může první načtení ukázat ještě starou verzi. Počkej půl minuty a zkus to jednou znovu.
- Zápis zkoušej jen na zkušební kopii. Když je potřeba ověřit ukládání naživo, udělá to trenér: v `/admin` klepne na **Podívat se, jak hra vypadá**, zapíše jeden trénink a hned ho smaže.
- Do zprávy napiš, co je ověřené jen čtením, co zkusil trenér a co ověřené není.

## 5. Co naše kontroly přehlédly

Kontroly procházely a chyba se přesto dostala k dětem nebo k trenérovi. U každé je, čím ji příště chytit.

| Chyba | Proč ji kontrola neviděla | Co přidat |
|---|---|---|
| Starý list snímků s novým stylem, rozsypaná postava | Zkouška začínala s prázdnou pamětí prohlížeče | Otevři nejdřív starou verzi, pak novou bez mazání paměti |
| Fronta oznámení z dřívějška zablokovala novou funkci | Čistý prohlížeč neměl stará data | Vlož do `localStorage` hodnoty vymyšleného hráče po týdnu místní hry, nikdy z telefonu skutečného dítěte |
| Na sváteční den stránka o pár pixelů přetékala do strany | Zkoušelo se jen dnešní datum | Spusť zkoušky s vynuceným datem |
| Stránka otevřená několik dní nerozuměla novým datům | Zkoušky vždy otevřely novou stránku | Kostra stránku po vydání sama jednou načte (`lib/new-version.ts`). Ověř to při každém vydání. |
| Figurky zmizely na iPhonu | Počítač má dost paměti | Hlídej rozbalenou velikost listu testem, zkus iPhone |
| Po návratu tlačítkem Zpět zůstalo „Mažu…“ | Zkouška se nevracela | Přidej krok zpět a vpřed |
| Náhled odkazu a název karty nesly jméno jiného týmu | Hledělo se jen na obrazovky | Prohledej staré názvy ve zdrojových souborech a nastavení (co vynechat, je ve `SKILL.md`, pravidlo 3) |
| Nikdo nepoznal, že počet opakování jde přepsat, a chystal se klepat stokrát | Autor to věděl, tak mu to na obrazovce nechybělo | Ukaž snímky někomu, kdo hru nezná, a zeptej se, jak by zapsal 100 nožiček |
| Reakce překryly odznaky, když jich bylo pět | Kontrola hlásila jen „malé tlačítko“ a vypadalo to jako drobnost | Každou výtku si najdi na snímku, než ji opravíš nebo přejdeš |
| Na snímku pro člověka byla skutečná jména | Snímek vznikl z ostrých dat | Snímky vždy z vymyšleného týmu |

Naopak důkladná prohlídka před spuštěním chyby našla včas: tlačítko Uložit schované pod spodní lištou, uříznuté trojciferné číslo, uhodnutelný PIN trenéra, zkušební účet v žebříčku a zkušební zápisy započítané do bodů týmu.

## 6. Když zkouška spadne

1. **Přečti chybu**, než začneš měnit hru. Část pádů byla ve zkoušce samotné: čekala jinou soupisku, mezeru v čísle nebo rychlejší počítač.
2. Spusť ji samostatně na klidném počítači. Přetížený počítač hlásí vypršení času i u dobré hry.
3. Když spadne znovu, zopakuj chybu ručně a najdi příčinu.
4. Po opravě napiš zkoušku, která tu chybu chytí.
5. Zkouška, která jednou spadne a podruhé projde, je taky nález. Hledej příčinu, nespouštěj ji dokola, dokud náhodou neprojde.

## 7. Závěrečná zpráva z kontroly

```text
Vyzkoušeno: 9 kontrol na sestavené verzi, 320 až 1440 px, Chromium a Firefox. Vše prošlo.
Nalezeno a opraveno: uříznuté číslo 120 na telefonu 320 px (snímek před a po).
Neověřeno: skutečný iPhone, zvuk poslechem, čtečka obrazovky.
Riziko: změna se dotýká ukládání. Doporučuji nasadit dopoledne, kdy děti nehrají.
```

Řádek „Neověřeno“ nevynechávej. Zvuk poslechem, čtečku obrazovky ani zkoušku s dětmi jsme sami nikdy neudělali.
