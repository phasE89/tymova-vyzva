# Vzhled obrazovek

**Kdy číst:** než přidáš novou obrazovku, kartu nebo tlačítko, nebo když chceš změnit rozložení. Obrázky jsou v `grafika.md`, pohyb v `animace.md`.

Myšlenka: **hřiště a týmový zápisník.** Dítě večer pozná svůj dres, zapíše trénink a vidí, o kolik posunulo tým k poháru. Každá obrazovka má jednu zřejmou hlavní věc. Na telefonu 390 × 844 je v prvním pohledu nejvýš šest celků a asi osmnáct krátkých údajů. Každý údaj jen jednou, podrobnosti až po klepnutí.

## 1. Co má která obrazovka svoje

| Obrazovka | Nápad, který ji drží |
|---|---|
| Domů | Klubová šála pod záhlavím, záložka s názvem výzvy vyrůstá z papíru. Cviky jsou řádky jednoho listu, postavy stojí na středovém kruhu. Po uložení se místo tlačítka objeví stejně vysoké potvrzení, aby stránka neposkočila. |
| Kabina | Klidný seznam oddělený linkou, žádné karty v kartách |
| Žebříček | Stuhy jen pro první tři, světle zlatý podklad jen pro vlastní řádek, čísla zarovnaná doprava. Celý tým podle abecedy je dole, rozbalí se po klepnutí. |
| Odznaky | Místa v albu. Získaná nášivka má barvu a stín, zamčená je šedá v čárkovaném kruhu. |
| Profil | Vstupenka s ústřižkem na dres a body, dny výzvy jako razítka |
| Přihlášení, kód týmu, rodiče, trenér | Stejný papír, šála a tlačítka. Popisek je nad políčkem. |

Když přidáváš obrazovku, vymysli jí taky **jeden** nápad ze světa týmu (soupiska, rozpis, tabulka, lístek) a zbytek nech obyčejný. Víc nápadů na jedné obrazovce si navzájem překáží.

## 2. Barvy

Čtyři se nastavují ve `vyzva.config.ts`, ostatní odstíny se z nich počítají přes `color-mix` na začátku `app/globals.css`. Barvu nikdy nepiš přímo do komponenty, jinému klubu by zůstala cizí.

| Proměnná | K čemu |
|---|---|
| `--papir` | podklad |
| `--klub-tmava` (`--ink`) | písmo, záhlaví, tlačítko plus |
| `--klub` | plochy: dres, šála, kruh pod postavou. **Nikdy písmo**, může být světlá. |
| `--zlata` | hlavní akce, postup k odměně, vlastní řádek |

Vedle zlaté už nic dalšího nezvýrazňuj, jinak přestane fungovat. Čitelnost hlídá `npm run databaze -- --kontrola` a poradí, co ztmavit.

## 3. Písmo a mezery

- Nunito je přibalené. Běžný text 17 až 19 px, vedlejší údaje nejméně 14 px, nadpis oddílu 22 px, hlavní nadpis na telefonu 28 až 34 px.
- Váhu 900 až 1000 mají jen nadpisy a čísla, na kterých záleží.
- Mezery po 4 px: uvnitř skupiny 8 až 12, mezi celky 16 až 24, na počítači i 32.
- Rohy listu 14 až 18 px, okna 22 px. Prošitý okraj má jen pohár a odměny.

## 4. Ovládání

- Klepací plocha aspoň 44 × 44 px a nejde o ni přijít ani na šířce 320 px.
- Tlačítko Uložit má být vidět bez posouvání. Obrázek i řádky se proto na nízkém telefonu samy zmenší (`--room` v `components/home.css`). Když nad ně něco přidáš, ubereš jim místo. Se čtyřmi a pěti cviky se na nejmenších telefonech posouvat musí.
- Plus je plné. Minus, které jde použít, má okraj; vypnuté je ploché a bledší. Rozdíl musí být vidět i na bílém papíru.
- Velké číslo se nesmí naklepávat po jedné: jde napsat, držené plus počítá čím dál rychleji a po osmi klepnutích to hra poradí.
- Když se hra ptá, jestli smazat nebo zahodit, výraznější nebo stejně silná je ta odpověď, která nic neztratí.
- Chybu napiš u místa, kde vznikla, a řekni, co má dítě udělat.
- Názvy pro čtečku (`aria-label`) a značky `data-…` nech, visí na nich pohyb, zvuk i `qa/pruchod.py`.

## 5. Počítač

Od 1024 px je navigace v záhlaví. Vlevo je hřiště spojené s pohárem, vpravo zápis. Dva nebo tři cviky stojí vedle sebe, čtyři a pět pod sebou. Není to roztažený telefon: u žebříčku jsou vlevo filtry, u profilu vedle součtů historie.

## 6. Než změnu ukážeš

Prohlédni ji na 320, 390 a 1440 px a na 390 × 664 (tolik zbude na iPhonu mezi lištami Safari), se dvěma, třemi a pěti cviky, s vymyšleným jménem o 14 znacích a trojmístným číslem dresu. Stačí jeden z těch případů vynechat a právě v něm text přeteče.
