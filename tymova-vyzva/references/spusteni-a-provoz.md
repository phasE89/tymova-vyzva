# Spuštění a provoz

**Kdy číst:** když hra funguje na počítači a má jít k dětem, před každým zásahem do běžící hry a po skončení výzvy.

Údaje o službách jsou ověřené v jejich dokumentaci **29. 12. 2026**. Podmínky, ceny i názvy tlačítek se mění: před spuštěním je znovu ověř na uvedených stránkách.

## 1. Co je potřeba

| Služba | K čemu | Bezplatný tarif | Zdroj |
|---|---|---|---|
| **Supabase** | Databáze: hráči, zápisy, body | 2 aktivní projekty, 500 MB na projekt, bez automatických záloh, při malé aktivitě během 7 dní se projekt uspí | supabase.com/pricing, supabase.com/docs/guides/platform/free-project-pausing |
| **Vercel** | Adresa a server hry | 1 milion volání funkcí a 100 GB přenosu měsíčně; jen pro osobní a nekomerční použití | vercel.com/docs/plans/hobby, vercel.com/legal/terms (bod 4) |

Jeden tým s 28 dětmi se do obou bezplatných tarifů vešel. **Nekomerční podmínka:** podmínky Vercelu přesně nevysvětlují, co je „nekomerční“. Když klub za hru vybírá peníze, má na ní reklamu sponzora nebo ji provozuje jako firma, ať si to s Vercelem vyjasní, nebo použije placený tarif či jiný hosting.

Oba účty zakládá **trenér nebo klub na svůj e-mail**. Agent si účet nezakládá a hesla nechce.

## 2. Postup pro začátečníka

Pokračuj ve složce hry z fáze 1, která už prošla kontrolami (`kontroly.md`); novou nezakládej. Začni nejpozději dva dny před prvním dnem výzvy: zkouška na telefonu potřebuje den a vyčistit hru jde jen před začátkem.

Agent vede trenéra po jednom kroku a po každém počká na „hotovo“. Když má trenér napsat příkaz sám, dostane ho celý ke zkopírování i se složkou a větou, kde okno otevřít. Ve Windows je to **Příkazový řádek** a `cd /d "<celá cesta ke hře>"`, na Macu **Terminál** a `cd "<celá cesta ke hře>"`. PowerShell na čistých Windows `npm` a `npx` odmítne; když v něm pracuješ ty, piš `npm.cmd` a `npx.cmd` a nastavení počítače kvůli tomu neměň.

**A. Databáze**
1. Trenér se přihlásí na supabase.com a založí projekt. Region zvolí v Evropské unii, nejlépe Frankfurt (`eu-central-1`). Později region změnit nejde.
2. Heslo k databázi uloží do správce hesel. Do chatu ho neposílá.
3. Agent spustí `npm run databaze`. Vznikne `databaze.sql`: tabulky ze `supabase/schema.sql`, nastavení z `vyzva.config.ts` a kód týmu, bez kterého nikdo cizí neuvidí jména. Agent soubor nečte.
4. Trenér otevře `databaze.sql` v Poznámkovém bloku (na Macu v TextEditu), označí všechno a zkopíruje. V levém menu Supabase otevře **SQL Editor**, vloží to a **jednou** spustí. Výsledek má být hláška o úspěchu bez chyby. Soubor pak smaže, je v něm kód týmu.
5. Trenér si najde adresu projektu (tlačítko **Connect**). Má tvar `https://….supabase.co`; řetězec začínající `postgresql://` to není. A v **Settings → API Keys** si najde **tajný klíč** (`sb_secret_…`). Starší klíč `service_role` Supabase ruší začátkem roku 2027, nový projekt ať ho nepoužívá. Zdroj: supabase.com/docs/guides/api/api-keys

**B. Server**
1. Trenér se přihlásí na vercel.com a potom ve složce hry příkazem `npx vercel login`. Spustí ho sám ve vlastním okně, protože se příkaz ptá a otevírá prohlížeč.
2. Agent ukáže příkazem `npx vercel deploy --dry`, co by se nahrálo, řekne trenérovi, pod jakým jménem hra na internetu bude (název projektu se bere ze složky a je vidět v adrese), a **počká na ano**. Pak spustí `npx vercel --yes`. **První nasazení nového projektu je vždy ostré**, i bez `--prod`. Hra zatím hlásí, že databáze není připojená.
3. V **Settings → Functions** se nastaví region Frankfurt (`fra1`). Výchozí je Washington a každý dotaz by letěl přes oceán.
4. V **Settings → Environment Variables** trenér vloží pro Production čtyři hodnoty jako typ **Secret**:

| Proměnná | Co v ní je |
|---|---|
| `SUPABASE_URL` | Adresa projektu |
| `SUPABASE_SERVICE_ROLE_KEY` | Tajný klíč `sb_secret_…` (jméno proměnné je historické) |
| `APP_SECRET` | Náhodný text ze souboru, který vyrobí `npm run klice` |
| `ADMIN_PIN` | PIN trenéra ze stejného souboru |

   Agent spustí `npm run klice`. Zapíše obě hodnoty do `klice-pro-vercel.txt` a nic nevypíše. Agent soubor nečte. Trenér z něj hodnoty přenese do Vercelu, PIN si uloží tam, kde má hesla, a soubor hned smaže.
5. Agent ověří, že `klice-pro-vercel.txt` ani `databaze.sql` ve složce už nejsou, řekne si o druhé ano a **nasadí znovu** (`npx vercel --prod`). Běžící verze má pořád staré hodnoty; platí to po každé změně proměnných.
6. Stálá adresa hry je v **Settings → Domains**, ve tvaru název projektu a `.vercel.app`. Zatím ji zná jen trenér. Dlouhé adresy jednotlivých nasazení nepoužívej, můžou chtít přihlášení do Vercelu. Jméno účtu a projektu si agent zapíše do `ZAPISNIK.md`, příště podle nich pozná, že nasazuje na správné místo.

**C. Před ostrým startem**

Tohle pořadí drž: skutečná jména přijdou do hry až nakonec.
1. Klub rozhodne, jestli rodičům stačí dát vědět, nebo potřebuje jejich souhlas, a trenér jim napíše (bod 4).
2. Trenér v `/admin` zkontroluje termín, stropy a odměny a v záložce **Soupiska** přidá jednoho **vymyšleného** hráče.
3. Zkopíruje ze Soupisky odkaz pro děti a otevře ho: jméno hráče má vidět. Pak v novém anonymním okně otevře holou adresu hry: má chtít kód a jméno neukázat.
4. Dočasně povolí zápis mimo termín a na svém telefonu projde celou cestu hráče i se zápisem. Druhý den hru otevře znovu a ověří, že zůstal přihlášený (`kontroly.md`, body 2 a 3).
5. V `/admin` spustí vyčištění před startem (potvrzuje se slovem START). Smaže zápisy a zápis mimo termín zase vypne. Hráč a jeho PIN zůstanou: trenér ho přepíše na prvního skutečného a PIN zruší.
6. Zadá soupisku. Cíl a odměny se podle ní přepočítají, proto je teď zkontroluje znovu.
7. V záložce **Rodiče** nastaví společný PIN pro rodiče.
8. Odkaz pro děti pošle do uzavřené týmové skupiny. Kód je v odkazu, děti ho neopisují. Rodičům pošle odkaz ze záložky **Rodiče** a PIN.
9. První přihlášení udělají děti nejlíp společně na tréninku: každé si vybere svůj dres a nastaví PIN, který nikomu neukáže. Dres totiž dostane, kdo je první, a uzavřená skupina nezabrání tomu, aby si někdo z legrace vzal cizí. Komu se to stane, tomu trenér PIN zruší.

**Když výzva mezitím začala**, vyčistit hru už nejde, protože by se smazala práce dětí. Trenér pak vypne zápis mimo termín, zkušební zápisy smaže po jednom v záložce **Tréninky**, vymyšleného hráče přepíše na prvního skutečného, zruší mu PIN, zkontroluje, že tým má nula bodů, a pokračuje krokem 6. Zkoušku na telefonu a přihlášení druhý den ale nevynechá: odkaz počká, až je má za sebou.

Kdo dostane celý odkaz, dostane s ním i kód. Když se odkaz dostane mimo tým, trenér kód v Soupisce změní a pošle nový. Kdo už je přihlášený, zůstane, i kdyby byl cizí: v záložce **Dění** proto trenér projde, kdo si v té době založil PIN, a u koho si není jistý, tomu PIN zruší.

## 3. Hesla a klíče

- Patří jen do nastavení serveru a do místního souboru `.env.local`, který se nikam nenahrává. Soubor z `npm run klice` je jen na přenesení a hned se maže.
- Tajný klíč Supabase obejde všechna pravidla databáze. Nesmí být v kódu, v proměnné začínající `NEXT_PUBLIC_` (tu Next.js vloží do stránky) ani na snímku obrazovky.
- Agent hodnoty nevypisuje, neposílá je jinému modelu a nepíše je do zápisníku.
- Když klíč unikne: v Supabase vyrob nový, vlož ho do Vercelu, nasaď a starý zruš.
- Všechny tabulky mají zapnuté RLS (Row Level Security: databáze pustí jen toho, komu to pravidlo dovolí) a žádné pravidlo pro veřejnost. Čte a píše jen server hry. Když přidáš tabulku, udělej to taky.
- `.vercelignore` drž jako seznam povoleného (`/*` a pak `!/app`, `!/lib`…; v kostře už tak je). Poznámky a zkoušky se tak na server nedostanou. Co by se nahrálo, ukáže `npx vercel deploy --dry`.
- Když jde kód na GitHub, platí totéž pro `.gitignore`. Repozitář nech soukromý a zálohy s údaji dětí drž mimo složku projektu. Pozor na propojení GitHubu s Vercelem: odeslání změn pak hru samo nasadí, takže i na něj potřebuješ ano.

## 4. Soukromí dětí

Tohle není právní rada. Za údaje odpovídá klub nebo trenér, který hru provozuje; ne autor šablony a ne agent.

- **Co nejméně údajů:** křestní jméno nebo přezdívka a číslo dresu. Žádné příjmení, ani první písmeno, žádné datum narození, telefon, e-mail ani fotka.
- PIN je v databázi jen jako nevratný otisk (hash). Trenér ho nevidí, umí ho jen zrušit.
- Žádný volný text mezi dětmi.
- Rodiče mají vlastní vstup (`/rodice`) se společným PINem, který nastaví trenér. Vidí to co hráči, ale nic neuloží.
- Hra žádá vyhledávače, aby ji neukazovaly (`noindex`). Kód týmu je zapnutý od začátku; když ho trenér vypne, uvidí seznam jmen a čísel každý, kdo zná adresu. Odkaz s kódem nedávej na web ani na sociální sítě.
- **Právní důvod.** Úřad pro ochranu osobních údajů uvádí, že spolek zpracovává údaje pro svou vnitřní potřebu většinou bez souhlasu, třeba z oprávněného zájmu, a že chtít souhlas, když existuje jiný důvod, je chyba. Zveřejnění fotografií je jiná věc a svolení potřebuje. Zdroj: uoou.gov.cz, poradna „Vyžadování souhlasu pro činnost spolku“. Jestli pro hru stačí oprávněný zájem, nebo je lepší souhlas rodičů, ať rozhodne klub. Pokud se hra opře o souhlas, dítě ho samo může dát až od 15 let (§ 7 zákona č. 110/2019 Sb.), za mladší rodiče. Dítě pak přidej, až když rodič opravdu souhlasil; mlčení souhlas není.
- **Rodiče informuj vždycky**, i když souhlas nepotřebuješ:
```text
Dobrý den, od [datum] do [datum] poběží týmová výzva: děti doma cvičí a zapisují si počty
do jednoduché hry na telefonu. Hra ukládá křestní jméno (nebo přezdívku), číslo dresu,
zapsané cvičení, body a odznaky, povzbuzení spoluhráčům a to, kdy se dítě přihlásilo.
Výsledky vidí tým, trenéři a rodiče. Žádné fotky ani zprávy mezi dětmi.
Data jsou uložená u služeb Supabase a Vercel.
Do [datum] všechny údaje smažeme. Zodpovídá [jméno trenéra, klub, kontakt].
Když nechcete, aby se vaše dítě účastnilo nebo aby mělo ve hře své jméno, napište mi.
Podrobnosti o zpracování údajů a o vašich právech: [odkaz na zásady klubu].
```
  Je to vzor, ne celé poučení podle GDPR: právní důvod a práva rodičů má klub obvykle ve svých zásadách, proto ten odkaz. Když je klub nemá, ať text před odesláním doplní někdo, kdo za údaje odpovídá.
  Když klub souhlas potřebuje, nahraď předposlední řádek: „Do hry přidám jen děti, u kterých mi to potvrdíte. Souhlas můžete kdykoli vzít zpátky.“
- **Po skončení** trenér smaže projekt v Supabase i ve Vercelu a zálohy v počítači. Nejdřív ověří, že projekt patří tomuhle týmu. Datum smazání si zapiš hned na začátku. Ve staženém CSV jsou pořád údaje dětí: když si trenér chce výsledky nechat, ať si schová jen součty bez jmen, nebo to rodičům předem napíše.

## 5. Změny v běžící hře

Jakmile do hry zapisují děti, platí:
1. **Před každým nasazením, změnou databáze i nastavení se zeptej.** Ukaž snímek před a po, řekni riziko, počkej na výslovné ano.
2. „Ano“ k jedné věci neplatí pro ostatní, které jsi mezitím přidal.
3. Změnu si vyzkoušej na kopii s vymyšlenými daty.
4. **Popros trenéra o zálohu** (bod 6) a pokračuj, až ji potvrdí.
5. Nejdřív databáze, potom kód. Databázi jen rozšiřuj; nic nemaž, dokud běží stará verze stránky.
6. Nasazuj, když děti nehrají, ne v podvečer. A tak, abys byl půl hodiny poté k dispozici.
7. Ověř naživo jen čtením (`kontroly.md`, bod 4) a napiš, co je venku.

**Kde se co mění.** Soubor `vyzva.config.ts` říká, s čím hra **začala**. Od té chvíle má termín, cíl, odměny a stropy v databázi trenér:

| Co chceš změnit | Kde |
|---|---|
| Termín, cíl, odměny, denní strop bodů („Bodů za den nejvýš“), minimum pro sérii, strop jednotlivého cviku | Trenér v `/admin`, záložka **Cíl a odměny**. Platí hned, nasazovat se nic nemusí. |
| Nový cvik, body za kus, texty, odznaky na datum | `vyzva.config.ts` a nové nasazení |
| Barvy, zkratka ve znaku, motiv | Totéž a před nasazením `node scripts/prebarvi.mjs`, jinak zůstanou staré dresy a ikony |

- `dailyPointCap` a `dailyCap` ve `vyzva.config.ts` běžící hry **nech být**. Strop by se dětem nezvedl a hra by podle nich začala jinak počítat plné dny a cíl.
- Body jednou připsané se nemění. Nové body, stropy a cviky platí až pro další tréninky, ať dítěti přes noc nic nezmizí. Plný den zůstane po zvednutí stropu takový, jaký byl na začátku.
- Cvik, který už někdo zapsal, nemaž: dej mu `retired: true`. Ze zápisu zmizí, v historii, bodech i odznacích zůstane. `key` cviku se nikdy nemění.
- Zkrácení termínu nechá dřívější zápisy v bodech; administrace na to upozorní a chce potvrzení.

**Přidat hotový cvik do běžící hry**
1. Vezmi ho z `lib/cviky-katalog.ts` a vlož do `drills` ve `vyzva.config.ts`. Obrázky, pohyb i nášivku už má, grafiku nepotřebuješ.
2. Dávku si nech schválit. Tři stupně odznaku (`ladder`) spočítej jen ze zbývajících dnů: nejvyšší asi 60 % toho, co jde do konce získat (denní strop cviku krát počet zbývajících dnů).
3. Zeptej se, jestli se má zvednout i denní strop bodů. Většinou nemusí: nový cvik je další cesta ke stejným bodům. Když ano, trenér ho změní v `/admin` až po nasazení. Cíl nechte být.
4. Najdi text, který vyjmenovává cviky (`about`, `party`), a doplň ho.
5. `npm run databaze -- --kontrola`, `npm test`, `npm run ukazka` a snímek na telefonu 320 px: karet je o jednu víc. Přechod ze staré verze na novou zkoušej podle `kontroly.md`, bodu 2.
6. Ukaž trenérovi snímek před a po, popros ho o zálohu, počkej na ano a nasaď.

**Než nasadíš, ověř kam.** Když je ve složce hry `.vercel`, `npx vercel project inspect` vypíše propojený projekt; porovnej ho se jménem v `ZAPISNIK.md`. Zkopírovaná složka si totiž propojení nese s sebou a přepsal bys hru jiného týmu. Když `.vercel` chybí nebo projekt nesedí, propoj složku se **stávajícím** projektem: `npx vercel link --yes --project <jméno projektu>` (kdo je ve víc týmech Vercelu, přidá `--scope <tým>`). Bez propojení by `npx vercel --prod` založil nový, prázdný. Jméno projektu ti řekne trenér.

**Návrat zpět:** v bezplatném tarifu Vercelu vrátí **Instant Rollback** jen bezprostředně předchozí verzi. Databázi ani proměnné nevrátí a po návratu se další nasazení samo nezveřejní, dokud ho ve Vercelu ručně nezveřejníš (**Promote**). Zdroj: vercel.com/docs/instant-rollback

## 6. Zálohy

Bezplatný tarif Supabase automatické zálohy nemá. Zálohu dělá vždycky trenér, jsou v ní údaje dětí: agent mu připraví příkazy, ale nespouští je a soubory neotvírá.
- **Nejjednodušší:** trenér jednou za pár dní v `/admin` klepne na **Stáhnout výsledky**.
- **Úplná, pro toho, kdo si s příkazy rozumí:** vedle hry založ složku `zalohy` a spusť `supabase db dump --remote -f ../zalohy/schema.sql` pro tabulky a `supabase db dump --remote --data-only -f ../zalohy/data.sql` pro data. Dva různé soubory, jinak druhý příkaz přepíše první. Potřebuje Supabase CLI, projekt propojený příkazem `supabase link` a běžící Docker. Zdroj: supabase.com/docs/reference/cli/supabase-db-dump
- Vždycky před změnou databáze nebo kódu v běžící hře.
- Záloha obsahuje údaje dětí. Drž ji jen na jednom počítači a po skončení ji smaž.
- Obnovu si jednou vyzkoušej, dokud jsou ve hře jen vymyšlená data.

## 7. Víc týmů

- Každý tým má **vlastní adresu, vlastní administraci a vlastní data**. Trenér nevidí do cizího týmu.
- Každý tým má proto i svůj projekt v Supabase a ve Vercelu. Bezplatná Supabase dovolí dva aktivní projekty na účet; na další tým si založí účet jeho trenér, nebo klub zaplatí tarif. Jednu databázi pro víc týmů tenhle návod nepokrývá: tajný klíč otevře všechno, co v ní je.
- Každý trenér si jména, termín, cíl a odměny zadá sám.
- Opravu připrav pro všechny týmy a nasaď ji každému, jehož trenér řekl ano. Výjimky jednoho týmu drž v jeho nastavení. Každá kopie s vlastním kódem je další hra, kterou musíš udržovat.
- `APP_SECRET` a `ADMIN_PIN` má každý tým jiné.

## 8. Když něco nejde

| Příznak | Nejdřív zkontroluj |
|---|---|
| Hra se neotevře vůbec | Stav Vercelu a Supabase; není projekt v Supabase uspaný? Obnovuje se tlačítkem **Resume project**, a to do jednoho roku. |
| Otevře se, ale nic nenačte | Proměnné prostředí a nové nasazení po jejich změně |
| Jen jedno dítě má problém | Obnovit stránku, zkusit jiný prohlížeč, zrušit PIN |
| Dítě vidí starý vzhled | Zavřít a znovu otevřít; u obrázků chybí nová adresa (`grafika.md`, bod 7) |
| „Zápis se neuložil“ | Postup v `pravidla-hry.md`, bod 11 |
| Po nasazení je chyba u všech | Vrátit předchozí verzi, potom hledat příčinu |
| Trenér zapomněl PIN | Nový `ADMIN_PIN` ve Vercelu a znovu nasadit |

Na záznamy serveru se nespoléhej: v bezplatném tarifu Vercelu zůstávají jen **jednu hodinu**. Co chceš vědět druhý den, musí být v databázi hry (přehled dění v `/admin`).

Uspání databáze hrozí hlavně **mezi založením a startem**. Supabase předem posílá e-mail. Den před startem trenér hru otevře odkazem pro děti a ověří, že ukazuje soupisku a den začátku.
