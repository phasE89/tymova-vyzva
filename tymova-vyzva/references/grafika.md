# Grafika

**Kdy číst:** když přidáváš nášivku, scénu, avatar, pohár nebo měníš barvy klubu. Pohyb je v `animace.md`.

## 1. Začni tím, co už v kostře je

Kostra obsahuje hotové obrázky v jednom stylu (`public/art/`): cviky, nášivky, tváře, samolepky, scénu, pohár a míč. Pro první spuštění většinou stačí:
1. Nastav barvy a zkratku ve `vyzva.config.ts` (`colors.club`, `clubDark`, `paper`, `accent`, `initials`).
2. Spusť `node scripts/prebarvi.mjs`. Přebarví dresy a vyrobí ikony. Originály v `art-zdroj/` zůstanou, takže barvu můžeš měnit opakovaně.
3. Prohlédni výsledek na telefonu. Hodně tmavá nebo hodně světlá barva potřebuje zkontrolovat záhyby dresu a čitelnost bílého textu na `clubDark`.

Přebarvení trvá půl minuty až tři, na vytíženém počítači i pět. Po změně zkratky nebo motivu stačí `node scripts/prebarvi.mjs --jen ikony`.

**Když to není fotbal, nebo tým nevede trenér**, změň ve `vyzva.config.ts`:

| Co | Hodnoty |
|---|---|
| `motif` | `"fotbal"` má míč ve znaku, na odznacích i u přihrávek a fotbalové názvy odznaků. `"hvezda"` má místo něj hvězdu, hráči si místo přihrávek posílají hvězdy a názvy odznaků sedí na florbal, atletiku i školní třídu. Figurky a odznaky na dřepy a výpady mají dál sportovní dres, štulpny a kopačky. Řekni to trenérovi předem; jiné oblečení by se muselo nakreslit znovu. |
| `scene` | `"hriste"`, `"zima"` (stejné hřiště pod sněhem), `"telocvicna"` (florbalová branka, míček, medicinbal, švihadlo; gymnastům nebo šermířům to řekni předem) nebo `"draha"` (atletická dráha s překážkou a kolíkem). Každá má svoje předměty na klepnutí a tři tajné odznaky, zimní má stejné jako letní. Bez téhle řádky je u fotbalu hřiště, jinak tělocvična. |
| `girls` | `true` pro čistě dívčí tým („hráčka“, dívčí tváře napřed). U smíšeného týmu ho vynech: hra říká „hráč“ a názvy odznaků rod nemají. |
| `coach.role`, `coach.woman` | `role: "vedouci"` pro vedoucí kroužku, `"ucitel"` pro školní třídu, bez řádku je to trenér. S `woman: true` je z toho trenérka nebo učitelka ve všech textech. Podpis pod vzkazy (`sign`) napiš, jak chceš. |

U dívčího týmu vyber i dívčí figurky tam, kde jsou dvě: `nozicky-divka`, `plank`. S hvězdou vyměň ⚽ v `reactions` a po změně motivu spusť `node scripts/prebarvi.mjs --jen ikony` (po změně barev celé přebarvení).

S hvězdou se změní i slova: Kabina je Nástěnka, místo „Vyber si dres“ je „Najdi svoje jméno“ a přihrávka je hvězda. Jiná slova napiš na jednom místě, v `lib/motif.ts`.

**Obrázky k odznakům na datum** (`art` v `dayBadges`), které nemají jiný stálý význam: `darek`, `hodiny`, `hvezda`, `koruna`, `lucerna` a `zvonek` (na zdi), `pistalka`, `pohar`, `praporek` (červený), `raketa` (ohňostroj), `sala` (klubová), `sval`, `vlajky`, `vlocka`. K florbalu se hodí i `micek`, k atletice `kolik`.

Nové obrázky vyráběj, až když něco opravdu chybí.

## 2. Jednotný styl

Různé styly na jedné obrazovce působí jako slepenec víc než jeden slabší obrázek.
- Vyber **předlohu stylu**: jeden nebo dva hotové obrázky z kostry. Přikládej je ke každému zadání.
- U předlohy vždy napiš, k čemu je: „kopíruj způsob kresby, tloušťku obrysu, světlo a barvy; nekopíruj, co je na ní nakreslené“.
- Celou sadu (třeba deset nášivek) vyrob v jednom tahu se stejnou předlohou.
- Všechny nové obrázky slož vedle stávajících na jeden list a podívej se, jestli některý vyčnívá.

## 3. Vzorová zadání

Naše zadání byla anglicky; česká jsme nezkoušeli. Text do obrázku nenech kreslit modelem. Patří do stránky, kde ho jde opravit a kde ho přečte čtečka.

**Nášivka odznaku**
```text
Reference ref-1 is a sheet of six existing embroidered badges. Copy their craft exactly:
the same embroidery stitches, thick stitched border, soft light from the top left, the same
palette. Do not copy their motifs.
Make ONE new die-cut embroidered patch: a football resting on a snow-covered bench.
The patch must still read at 60 pixels: one big shape, at most two small details.
Fully TRANSPARENT background, no glow, no shadow outside the patch.
Never include text, letters, numbers, logos, people or brand marks. Square picture.
```

**Pozadí scény**
```text
Reference ref-1 shows the style: copy its line, light and palette, not its content.
A small winter football pitch at dusk behind a village school: empty goal, low fence,
floodlight on the left, snow on the ground, warm windows far away.
The picture is cropped two ways: a wide strip on a phone and a tall panel on a computer.
Keep everything important in the middle third. Keep the bottom left corner calm, a title
is placed there. The pitch itself stays EMPTY: no ball, no cones, no birds.
Never include text, letters, logos, crests, people or a mascot.
```
Z hotového obrázku pak vyřízni dva soubory: široký pro telefon a vysoký pro počítač.

**Úprava stávající postavy**
```text
Edit this image. Change only the pose: the boy stands upright and relaxed, seen from the
side, facing right, head up, light friendly smile, arms hanging, both feet flat on the ground.
Keep his size, his place in the picture, face, hair, clothes, colours and style exactly the
same. The background stays the same flat bright magenta with no shadow.
```

Co v zadání rozhodovalo: účel předlohy, co má zůstat prázdné, v jaké velikosti se obrázek uvidí a věta s tím, co na něm být nesmí.

## 4. Průhledné pozadí

- Nejdřív si řekni o průhledné pozadí. Když ho model neumí, chtěj jednolitou růžovou `#FF00FF` a vyřízni ji.
- Zkontroluj na bílém i tmavém podkladu: světlý lem, růžový nádech, díry uvnitř obrázku.
- Ořízni na skutečný tvar, ať průhledný okraj nezmenšuje odznak a neposouvá střed.

## 5. Vrstvy: pozadí zvlášť, předměty zvlášť

Když se má předmět na scéně hnout (míč, lampa, pták), musí být od začátku samostatný.
1. Vyrob **pozadí bez předmětů**.
2. Vyrob každý předmět zvlášť, průhledný, ve stejném světle.
3. Slož je ve stránce. Stín předmětu nesmí být nakreslený v pozadí, patří k předmětu.

Dodatečné odstranění předmětu z hotového obrázku je pracné. Rozmazaná záplata je vidět hned, jakmile se předmět hne. Když jinak nejde:
- vyřízni okolí předmětu a nech model předmět odstranit na místě,
- výsledek srovnej polohou i barvou s původním obrázkem,
- vrať zpátky jen změněnou část s měkkým okrajem,
- ověř, že scéna s předmětem na původním místě vypadá stejně jako předtím,
- **podívej se, co po odebrání zbylo.** Jednou z postavy na pozadí zbyl tvar, který vypadal nevhodně, a opravovali jsme to do hodiny po nasazení.

## 6. Velikosti

| Obrázek | Rozumná velikost | Proč |
|---|---|---|
| Nášivka | 200 až 256 px | V albu 60 až 100 px, v detailu dvojnásobek |
| Tvář (avatar) | 256 × 256 px, čtverec s barevným pozadím | Stránka ho ořízne do kruhu |
| Buňka cviku | výška kolem 380 px | Na telefonu se kreslí asi 180 px |
| Scéna | zvlášť pro telefon a pro počítač | Telefon nemá stahovat obrázek pro počítač |
| Náhled odkazu | 1200 × 630 px | Ukáže se po vložení odkazu do chatu |

- Formát WebP. Obrázek ulož ve velikosti, v jaké se ukáže, krát dva.
- Pozor na rozbalenou velikost v paměti (`animace.md`, bod 8).
- Mnoho nekonečných pohybů na pozadí zatíží i počítač. Zastav je, jakmile scéna odjede z obrazovky. Na počítači u nás běžely dál, i když byla scéna mimo obrazovku, a po opravě kleslo vytížení z desítek procent na jednotky.
- Z hotových souborů odstraň skrytá data (EXIF). Fotoaparát a některé programy do nich ukládají jméno nebo místo.

## 7. Změněný obrázek potřebuje novou adresu

Prohlížeč si obrázky pamatuje. Když pod stejnou adresou nahraješ jiný obrázek, část dětí uvidí starý. Když je to list snímků s jiným rozložením, uvidí rozsypanou postavu. Stalo se nám to a kontroly to nenašly, protože začínaly s prázdnou pamětí.

- Změněný soubor dostane **nové jméno** (`drepy2-serie.webp`; u cviku se pak změní i `art` v nastavení a jméno klidového obrázku a nášivky). U listu snímků s jiným rozložením je to nutné, protože otevřené stránky potřebují starý soubor dál.
- Kde se mění jen kresba, stačí ke všem odkazům přidat `?v=2`.
- Najdi všechna místa, kde se obrázek používá: stránka, styly, přednačítání, `lib/sheets.ts`, testy.
- Soubor pod starým jménem nech pár dní na serveru.
- Zkouška: otevři starou verzi, nasaď novou, obnov stránku bez mazání paměti.

## 8. Práva a lidé

| Co | Pravidlo |
|---|---|
| **Znak klubu, dres, maskot, hymna** | Jen s výslovným souhlasem klubu. Zapiš si kdo a kdy. Bez souhlasu nech kreslený znak ze zkratky (`initials`). Vlastní znak: ulož ho do `public/art/znak.webp` (čtverec 512 px s průhledným okrajem) a v `components/Crest.tsx` vrať místo kresby `<img>` se stejným popisem a velikostí. Jakmile v `Crest.tsx` kreslený znak není, `prebarvi.mjs` ikony přeskočí a nic ti nepřepíše. Vyrob je ze znaku sám: `public/icon-512.png`, `public/icon-192.png`, `app/apple-icon.png` (180 px) a `app/icon.png` (96 px). |
| **Oficiální název** | Ověř přesný tvar. Akademie, oddíl a první tým se můžou jmenovat jinak. |
| **Skutečné osoby** | Žádné portréty hráčů ani trenérů, ani nakreslené modelem. |
| **Fotky dětí** | Žádné. Ani jako předloha pro kreslenou postavu, ani odeslané do obrázkové služby. |
| **Fotky z internetu, e-shopu, sociálních sítí** | Nepoužívat. Volná licence znamená dohledat autora, licenci a podmínky a zapsat je. |
| **Hudba** | Viz `animace.md`, bod 7. |
| **Obrázky z modelu** | Zkontroluj, že na nich není cizí logo, text nebo značka na botách. |

Seznam zdrojů veď v souboru: obrázek, čím vznikl, kdy, licence. Hodí se, až se někdo zeptá.

## 9. Než obrázek pustíš do hry

- [ ] Leží vedle ostatních na jednom listu a nevyčnívá.
- [ ] Je čitelný v nejmenší velikosti, ve které se ukáže.
- [ ] Nemá text, cizí logo ani skutečnou tvář.
- [ ] Vypadá dobře i černobíle a na tmavém podkladu.
- [ ] Obrys sám o sobě nepřipomíná nic nevhodného.
- [ ] Má novou adresu, pokud nahrazuje starý.
- [ ] Obrázek, který nese informaci, má popis pro čtečku (`alt="…"`), ozdoba prázdný `alt=""`.
- [ ] Viděl ho člověk.
