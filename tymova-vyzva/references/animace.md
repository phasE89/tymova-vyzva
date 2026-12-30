# Animace

**Kdy číst:** než přidáš nový cvik, změníš maskota nebo oslavu. Kostra (ukázková hra) má hotové figurky; když stačí, přečti si jen bod 9.

**Oslava** v textu znamená animaci s maskotem, která se otevře, když tým splní cíl.

## 1. Co nefunguje a co ano

| Pokus | Jak to dopadlo |
|---|---|
| Několik obrázků póz, které kód plynule prolíná | Napůl průhledné ruce a nohy, tvář se mezi pózami mění. Odmítnuto. |
| List se sedmi pózami přehraný za sebou | Trhá se, na každé póze je trochu jiný kluk. Odmítnuto. |
| Dopočítání mezisnímků mezi dvěma hodně odlišnými pózami | Tělo se roztéká, oblečení mizí (bod 5) |
| **Video z jednoho výchozího obrázku**, vyříznuté pozadí, souvislý úsek uložený do listu snímků | Funguje: stejná postava, skutečná váha a pohyb |
| **Loutka z částí s klouby** řízená kódem | Funguje pro maskota a oslavu, kde se pohyb mění podle hráče |

Pravidlo: opakovaný pohyb člověka (cvik) dělej z videa, postavu, která reaguje, dělej jako loutku.

## 2. List snímků (sheet)

Jeden obrázek s mřížkou buněk. Stránka posouvá výřez a tím přehrává pohyb. V kostře:
- `public/art/cviky/<art>.webp` je klidový postoj, `public/art/cviky/<art>-serie.webp` je list,
- rozměry jsou v `lib/sheets.ts`: `columns, rows, frames, ms, width, height` (`width` a `height` jsou jedna buňka),
- buňka 0 je klidový postoj, list obsahuje celé opakování tam i zpět a přehrává se rovnoměrně.

Příklad: dřep 9 × 3 buňky, 26 snímků, 760 ms, buňka 262 × 380 px. To je asi 34 snímků za vteřinu.

- **Kolik snímků:** pro cvik 22 až 60. Pod 15 je vidět trhání. U rychlého pohybu nepomůže víc snímků, když je videomodel rozmazal; rozmazané vynech a o chvíli podrž dopad.
- **Rovnoměrný čas.** Zrychlení a zpomalení ať je už ve snímcích. Když ho přidal kód, stál jeden obrázek na konci pohybu až 100 ms a působilo to jako málo snímků.
- **Klidový stav** může mít nepatrné dýchání. Nehybná figurka, která se hnula až po klepnutí, přispěla ke stížnosti, že animace má málo snímků.

## 3. Výroba cviku krok za krokem

1. **Napiš, jak cvik správně vypadá**, a nech to potvrdit trenérem: která část nohy, kam jdou kolena, kde jsou ruce. Špatnou techniku děti napodobí.
2. **Výchozí obrázek.** Uprav stávající figurku, ať má stejnou postavu a styl. Dres nech zelený jako na originálech v `art-zdroj/`, barvu klubu dodá až `scripts/prebarvi.mjs`. Pozadí je rovná jednolitá růžová plocha `#FF00FF` (v postavě se nevyskytuje), celé tělo v obraze, pohled z boku.
3. **Místo pro pohyb.** Videomodel rád drží postavu uprostřed, a když vykročí, posune celý svět. Postav figurku ke kraji a nech prázdno na straně, kam se pohybuje.
4. **Video**, 5 až 8 vteřin, jedno pomalé opakování. Zadání:
```text
Static locked-off side-view camera, no zoom, no pan, no cuts. Solid flat bright magenta
background, no floor texture, no shadow, no other objects. A stylised 3D cartoon boy with
short brown hair in a green football shirt, green shorts and white boots stands on the right
side of the picture, facing right, hands on his hips. He performs ONE slow, controlled
reverse lunge. His front foot stays glued to the exact same spot on the ground through the
entire movement: it never lifts, never slides. He steps far BACKWARD into the empty space
behind him until both knees are bent at ninety degrees, pauses, pushes up and returns to
exactly the same upright pose he started in, then stands still until the end. His whole body
stays inside the frame; his look, proportions, clothes and hair stay identical throughout.
No text, no ball, no second repetition.
```
   Popis kamery, pozadí, jednoho opakování a toho, co se nesmí hnout, rozhodoval víc než popis postavy.
5. **Rozlož video na snímky** (`ffmpeg`) a vyber **jeden souvislý úsek** od klidu do klidu. Nikdy nespojuj dva záběry, spoj je vidět.
6. **Vyřízni růžovou** i s růžovým nádechem na okrajích vlasů a rukou. Zkontroluj na bílém, tmavém a zeleném podkladu.
7. **Navazování.** Posledních asi šest snímků plynule převeď do prvního. Dopočítávat smíš jen mezi sousedními snímky videa.
8. **Zarovnej** nohy na stejnou výšku, ulož list jako `art-zdroj/cviky/<jméno>-serie.webp`, zapiš ho do `lib/sheets.ts` a spusť přebarvení, to vyrobí obrázky v `public/art/`. Rozměry spočítej, neodhaduj. Cvik potřebuje i klidový obrázek `art-zdroj/cviky/<jméno>.webp` a nášivku `art-zdroj/nasivky/<jméno>.webp`.
9. **Zkontroluj** podle bodu 5 a ukaž člověku v kartě cviku přímo ve hře.

## 4. Všechny figurky dohromady

- **Stejná výška země.** V kostře stojí figurka nohama u spodního okraje buňky.
- **Stejné měřítko.** Porovnávej hlavu, ne výšku buňky; ležící postava v prknu má být stejně velký kluk jako ten, co stojí.
- **Stejné místo v kartě cviku.** Postavu vycentruj podle klidového postoje.
- **Stejný styl** světla, dresu a obrysu, **různé děti**: jiná tvář, vlasy, postava. Jen jiná barva vlasů nestačí.
- V dívčím týmu ať cvičí dívky.
- Klidový postoj vzpřímený, uvolněný, s hlavou nahoře. Mírný předklon vypadal, jako by kluka bolelo břicho.

## 5. Kontrola po snímcích

Přehrané video chyby schová. Vždycky vyrob **pás**: 8 až 16 snímků vedle sebe s časem u každého, jednou ve velikosti na telefonu a jednou **2×**.

Pás udělá `qa/pas.py` z běžící ukázky. Hodiny stránky posouvá sám, takže časy sedí i na pomalém počítači; nahrávka obrazovky snímky vynechává a ukazuje chyby, které ve hře nejsou.

```bash
python3 qa/pas.py klik.png --krok "klepni:button[aria-label^='Kliky přidat']" --snimku 16 --po 66 --vyrez ".drill:has([data-art=kliky])" --sloupcu 4
python3 qa/pas.py maskot.png --adresa "/?maskot=vse" --snimku 18 --po 120
```

| Co hledat | Jak |
|---|---|
| Klouzající chodidla | Změř polohu špičky stojné nohy ve všech snímcích. Má se lišit nejvýš o pár pixelů. Dodatečné připíchnutí špičky nepomohlo, začalo cestovat celé tělo. Natoč video znovu. |
| Ruce | Spočítej je (oslava jednou měla čtyři). Palec na správné straně, pět prstů, zápěstí navazuje. |
| Klouby | Ohýbají se správným směrem, délka končetiny se nemění |
| Skok ve smyčce | Polož poslední a první snímek přes sebe |
| Tvář | Stejná v celém listu, žádné mrkání napůl |
| Okraje | Růžový lem, uříznutá bota, díra ve vlasech |
| Míč | Dotýká se nohy ve chvíli kopu, neprochází tělem |
| Dopočítané snímky | **Otevři celý list a projdi každou buňku zvlášť ve 200 %.** Hledej duchy rukou, rozpité oblečení a kůži tam, kde má být látka |

Poslední řádek není pro formu. V dřepu se při vstávání čtyři dopočítané snímky rozpily tak, že holčičce zmizel kus kraťasů. Trvalo to desetinu vteřiny a v malém náhledu jsme to přehlédli. Našli to až dva posuzovatelé, kteří dostali jen pásy, a kvůli té chybě by hru dětem nepustili. Když je mezisnímek rozpitý, vynech ho a sousední kresbu podrž déle, nebo nech nakreslit čistou mezifázi. Švih švihadla dokresli kódem, dopočítaný se roztrhá.

Posudek nech na někom, kdo animaci nedělal, a dej mu jen pásy. Názvy souborů ať neprozrazují, co má postava dělat.

Co takový posudek udělá, je vidět na `ukazky/pohyb-pred-po.webp`. Přihrávka o zeď měla nejdřív kop špičkou, nohu zdviženou do pasu a žádnou zeď. Dva posuzovatelé jí dali 5 a 4 z 10. Nová verze přihrává vnitřní stranou nohy, chodidlo zůstává nízko, míč se odrazí od zdi a noha ho zpracuje. Dva jiní posuzovatelé jí dali 8 a 8.

## 6. Maskot jako loutka

- Nakresli postavu po částech (tělo, hlava, paže, předloktí, ruce, stehna, lýtka, chodidla) s překryvem u kloubů. Okraj rukávu nebo nohavice spoj schová.
- **Jedna soustava kloubů pro všechny pohyby.** První verze oslavy byla hotová postava s přilepenými rukama navíc.
- **Pohyb počítej z času**: `póza = funkce(čas)`. Nikdy „předchozí póza plus kousek“: po zadrhnutí by se pohyb rozešel a nešel by zopakovat pro kontrolu.
- Když hraje hudba, udává čas ona. Jedna konstanta pro délku doby, pohyby na doby a jejich násobky.
- **Váha:** loket jde o 40 až 60 ms dřív než dlaň, ruka při chycení míče o kousek klesne, po dopadu se pokrčí kolena.
- Odpověz na klepnutí do 100 ms aspoň očima nebo číslem, i když velký pohyb čeká na dobu.
- Maskot chodí sám, asi po 20 až 30 vteřinách klidu a na chvíli. Uhne, když dítě píše nebo má otevřené okno. Nikdy nezakrývá tlačítko, nebere klepnutí a nebývá smutný kvůli hráči. V kostře se místo, kam nesmí, označí atributem `data-mascot-avoid`.
- Krátké výstupy, stejný nikdy dvakrát po sobě. Tlačítko na vypnutí maskota trenér odmítl; stačí systémové omezení pohybu (bod 8).

### Časy, které v kostře obstály
| Co | Jak dlouho |
|---|---|
| Pohyb tlačítka plus | 170 až 210 ms. Začne hned a další klepnutí nečeká, až doběhne. |
| Bod letí k poháru | 480 ms, součet se změní až při dopadu |
| Mezi gólem nebo dopadem bodu a oknem s odznakem | 350 až 450 ms. Se 100 ms si dítě radost neužilo. |
| Míč opřený o nárt | 60 ms. Když se ho noha jen dotkne, vypadá kop jako úder rukou. |
| Doba v tanci | 500 ms, jedna konstanta pro pohyb i zvuk |
| Tanec bez nudy | 16 frází za 64 s: stejné čtyři kroky a párkrát za minutu pohled na dítě, otočka nebo kousek s míčem |

### Nový kousek pro maskota z kostry
Maskot je ve složce hry v `components/mascot/`. Díly těla jsou v jednom obrázku (`public/art/maskot.webp`), klouby v `puppet.ts` a každý kousek je krátká funkce času v `acts.ts`:

```ts
const pozdrav = visit("pozdrav", 1600, t => ({ pose: idle(t) }));   // a přidej ho do seznamu `acts`
```

Začni a skonči ve stoji, cestu a otočku obstará `visit`. Podívej se na `/?maskot=pozdrav` a na pás `/?maskot=pas&list=pozdrav&n=10&k=2` (jen na tvém počítači). Tanec oslavy je v `dance.ts`, náhled `/?oslava=1`, délku doby určuje `BEAT_MS` v `lib/sound.ts`.

### Přátelský obličej
Poslední průchod oslavy řešil jen obličej: dokořán otevřená černá pusa, malé zorničky s bělmem dokola a jiný výraz každou půlvteřinu působily strašidelně.
- Základ je úsměv se zavřenou pusou. Otevřená pusa jen krátce a nejvýš třetinu času.
- Duhovka přes dvě třetiny oka, odlesk, bělmo nesmí obklopovat duhovku ze všech stran.
- Výraz vydrží aspoň dvě doby hudby.
- Obličej posuď nejdřív ve velikosti, v jaké ho dítě uvidí, potom 2×. Otázka: „Bylo by nesmělému osmiletému dítěti s tou tváří dobře?“

## 7. Hudba a zvuk

- Bez dotyku nesmí nic hrát a prohlížeče to ani nedovolí. První zvuk spusť přímo v obsluze klepnutí.
- Zvuk se dá vypnout a hra si volbu pamatuje.
- Změř hlasitost po vteřinách a konec smyčky; skok na spoji je slyšet hned.
- Zvuk poslechem agent nezkontroluje. Napiš člověku, že zvuk nikdo neslyšel, a popros ho o půl minuty poslechu.
- Hudba jen vlastní, vytvořená pro hru, nebo s dohledatelnou licencí.

## 8. Telefon a rychlost

- **Paměť.** Rozbalený obrázek zabere `šířka × výška × 4` bajty. List 11 × 328 na 2 × 380 px má asi 11 MB, i když soubor má pár set kB. Tři listy po 25 až 31 MB nám na iPhonu zmizely, po zmenšení na 8 až 11 MB zůstaly. V počítačové napodobenině telefonu se to neprojevilo (zkušenost z jedné hry).
- Před přehráním počkej na `img.decode()`. Do té doby ukazuj klidový postoj. Jinak uvidíš první snímky prázdné.
- Animuj jen `transform` a `opacity`.
- Smyčka se zastaví, když je stránka skrytá nebo když na scéně nic není. V klidu žádná práce navíc.
- **Omezení pohybu** (`prefers-reduced-motion`): místo animace jeden dobrý snímek, klepnutí dál funguje.
- Změněný list dostane nové jméno (viz `grafika.md`, bod 7).
- Nahrávku pro kontrolu dělej posouváním času stránky po snímcích. Nahrávání ve skutečném čase se na vytíženém počítači trhá a budeš opravovat chybu, která ve hře není.

## 9. Čím to vyrobit

Služby se mění: během tří týdnů nám jedna videoslužba skončila a u druhé došel kredit. Postup proto stojí na krocích, ne na jedné značce.

| Co člověk má | Co jde |
|---|---|
| **Nic navíc** | Figurky z kostry. Barvu dresu změní `node scripts/prebarvi.mjs` podle `vyzva.config.ts`. Hotové cviky k výběru jsou v `lib/cviky-katalog.ts`. Nový cvik smí dostat cizí figurku, jen když ukazuje **stejný pohyb** (výskoky ze dřepu ne, dřepy s výdrží ano). Jinak ho do hry nedávej, děti by napodobily něco jiného. Trenérovi napiš: „Na most zatím nemáme postavičku a jiná by dětem ukazovala špatný pohyb. Hra může začít bez něj, nebo místo něj dát sed u zdi. Přidat půjde i později, až k němu bude obrázek.“ |
| **Nástroj na obrázky, ale ne na video** | Cvik jen s klidovým obrázkem. Hodí se hlavně na výdrže, u kterých se skoro nic nehýbe (výdrž ve výpadu). Ulož obrázek a nášivku jako v bodu 3, kroku 8, list nedělej a do `lib/sheets.ts` nic nepiš: figurka na klepnutí jen poskočí, u cviku na čas se nadechne. Dítě na obrázku musí být v konečné poloze cviku a ve stejné velikosti jako ostatní figurky. |
| **Předplatné ChatGPT s Codexem** | Výchozí obrázky, úpravy postav, nášivky, části maskota. V zadání pro Codex napiš `$imagegen`, předlohu přilož přes `-i`. Čerpá z limitu předplatného 3 až 5× rychleji než běžná práce. Podle ceníku ho má Plus a Pro, bezplatný tarif ne. (Ověřeno 29. 12. 2026: learn.chatgpt.com/docs/image-generation a /docs/pricing) |
| **Jiný nástroj na obrázky nebo video** | Stejná zadání. Potřebuješ „video z obrázku“, pevnou kameru a volbu výchozího snímku. |

Placenou službu použij až po souhlasu: řekni název, odhad ceny a strop. Vytvořeného člověka popisuj jako kreslenou postavu, nikdy podle fotky dítěte.
