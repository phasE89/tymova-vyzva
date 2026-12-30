# Spolupráce agentů

**Kdy číst:** než práci rozdělíš mezi víc agentů, a znovu, když některý pomocník nejde podle plánu.

Postup vznikl při stavbě jedné skutečné hry pro dětský fotbalový tým (asi 28 dětí, tři týdny provozu, několik verzí pro další týmy). Kde je napsáno „zkušenost z jedné hry“, neber to jako obecnou pravdu.

Slovník: **vedoucí** je agent, se kterým mluví člověk. **Pomocník** je agent, kterého vedoucí spustil. **Člověk** je trenér, který hru chce. **Kostra** je ukázková hra přiložená k tomuto postupu, ze které se staví.

## 1. Kdy práci rozdělit

| Rozděl | Nerozděluj |
|---|---|
| Nezávislé obrazovky (zápis, žebříček, kabina, administrace), každá ve vlastních souborech | Oprava textu, barvy, jednoho tlačítka |
| Server, hráčská část a obrázky zároveň, když je předem dané rozhraní | Změna, která sahá do stejných souborů jako jiná rozdělaná práce |
| Posouzení hotové věci někým, kdo ji nestavěl | Kontrola, kterou uděláš sám dvěma příkazy |
| Dlouhá samostatná práce: animace, zátěžová zkouška, návod pro trenéra | Úkol, který neumíš jasně napsat. Nejdřív si ho ujasni sám. |

Víc agentů samo o sobě nepřinese lepší hru: největší noční vlna pomocníků u nás vyrobila verzi, kterou trenér celou odmítl. Rozdělení zrychlí práci, o kvalitě rozhoduje zadání a posouzení.

## 2. Role

| Role | Co dělá | Co nedělá |
|---|---|---|
| **Vedoucí** | Mluví s člověkem, rozhoduje, píše zadání, sám si prohlédne snímky, slučuje práci, žádá o souhlas, nasazuje | Nepřebírá práci jen podle zprávy pomocníka |
| **Stavitel** | Postaví jednu část ve svých souborech, spustí ji, prohlédne a opraví | Nesahá do cizích souborů, nenasazuje, nemluví s člověkem |
| **Nezávislý posuzovatel** | Dívá se na snímky nebo běžící hru a říká, co je špatně | Nezná záměr, nečte zadání ani kód, nic neopravuje |
| **Zkoušející** | Projde hru jako hráč i trenér, hledá chyby, dokládá je | Nic neopravuje. Kdo opravuje, přestává hledat. |

Jeden agent může hrát víc rolí, jen ne stavitele a posuzovatele téže věci ve stejné konverzaci.

## 3. Co připravit, než někoho spustíš

1. **Rozhraní.** V této kostře je to `lib/config-types.ts` (tvar nastavení) a `lib/types.ts` (co si posílá server a stránka). Změny rozhraní zapisuj jednou řádkou do společného souboru, například `ZMENY.md`: co, proč, koho se to týká.
2. **Vlastnictví souborů.** Každý soubor má jednoho vlastníka. Kdo potřebuje změnu v cizím souboru, napíše mu ji.
3. **Vlastní kopie projektu** pro každého stavitele: vlastní složka (nebo git worktree), vlastní port, vlastní zkušební databáze. Ve společné složce stačí jeden rozepsaný soubor a stránka se rozbije všem. Do kopie nepatří `.env.local`, `.vercel`, `databaze.sql`, `klice-pro-vercel.txt` ani zálohy: pomocník pracuje jen s vymyšlenými daty.
4. **Zápisník.** Soubor s tím, co už je rozhodnuté, co člověk schválil a co odmítl. Konverzace se zkracují a počítače se restartují, soubor zůstane.
5. **Záloha** výchozího stavu.

## 4. Vzor zadání pro stavitele

Pomocník obvykle neví nic z tvé konverzace. Co v zadání chybí, to si domyslí. Některé nástroje ale umí spustit i pomocníka, který celou konverzaci zdědí; když v ní padla skutečná jména nebo klíče, takového nespouštěj.

```text
CÍL
Postav obrazovku Žebříček v týmové výzvě pro děti 9–11 let. Dítě na ní má do dvou
vteřin najít sebe a poznat, kolik mu chybí na místo před ním.

PROČ
Minulá verze ukazovala celý tým. Trenér ji odmítl: kdo je poslední, nemá být na očích.
Ukazujeme prvních deset a pak vlastní řádek hráče.

NEJDŘÍV SI PŘEČTI
vyzva.config.ts, lib/types.ts (PlayerState, RankedPlayer), app/globals.css, components/ui.tsx

VLASTNÍŠ (jen tyto soubory smíš měnit)
components/Ranking.tsx, components/ranking.module.css

NESMÍŠ
- měnit výpočet bodů ani lib/types.ts; potřebnou změnu napiš do ZMENY.md
- přidat knihovnu, nasazovat, sahat na ostrou databázi
- nic mazat (na konci napiš, co je zbytečné), spouštět čekací smyčky, spouštět druhý prohlížeč

PRACUJ TADY
Kopie projektu: <složka>. Server: port 3012. Build nikdy dva najednou (na Linuxu: flock <zámek> npm run build)

POŽADAVKY
1. Prvních deset + můj řádek. Shodné body: výš je, kdo je měl dřív, místo je stejné.
2. Každé tlačítko nejméně 44 px vysoké, hlavní 48. Žádné písmo pod 14 px.
3. Stavy: nikdo nemá body; já jsem první; já jsem dvacátý; jméno o 14 znacích; chyba spojení.

HOTOVO ZNAMENÁ
Snímky 320×568, 390×844 a 1440×900 ve všech stavech. Podívej se, oprav a podívej se znovu, dokud je co opravovat (obvykle tři kola),
typecheck a testy bez chyb. Snímky si opravdu prohlédni.

V ZÁVĚREČNÉ ZPRÁVĚ NAPIŠ
Změněné soubory; odchylky od zadání; které kontroly jsi spustil a s jakým výsledkem;
co je slabé nebo nedokončené; cesty ke snímkům. Obrazovku pak posoudí někdo jiný.
```

Zadání zkrať, když je úkol malý. Pět částí ale nevynechávej nikdy: cíl, co číst, co vlastní, co nesmí, co ohlásit.

## 5. Vzor zadání pro nezávislého posuzovatele

```text
Jsi zkušený tvůrce dětských her. Tuhle hru vidíš poprvé a nikdo ti neřekne, co je na ní
podle autora dobré. Nečti kód, poznámky ani jiné posudky. Máš jen snímky ve složce <…>:
název každého říká obrazovku, velikost a stav.

KDO JI POUŽÍVÁ: děti 9–11 let na telefonu, večer doma, často na jednu minutu.
CO JE ROZHODNUTÉ A NEŘEŠ: barvy klubu, tři cviky, body.

Odpověz nejvýš 500 slovy:
1. Co je na každé obrazovce vidět jako první. Je to to hlavní?
2. Nejhorší tři místa. U každého snímek, co přesně vadí a nejmenší oprava.
3. Co bys odebral.
4. Co je dobré a nemá se měnit.
5. Závěr: pustit / pustit po drobných opravách / ještě ne.
Nevymýšlej připomínky jen proto, abys seznam naplnil.
```

Bod „co nehlásit“ přidej, když se na hře zrovna pracuje: „Čtyři věci se právě opravují: … Nehlas je.“ Při každém dalším kole použij nového posuzovatele. Starý už záměr zná.

## 6. Vzor zadání pro zkoušejícího

```text
Projdi hru jako nový hráč Kuba 9 a pak jako trenér. Nic neopravuj a neměň soubory.
Vyzkoušej: první PIN, zápis, dvojí klepnutí na Uložit, výpadek sítě při ukládání,
smazání zápisu, telefon 320 px, zpět v prohlížeči.
Každý nález: závažnost (brání ve hře / vadí / drobnost), kroky, snímek, co se mělo stát.
Na konec napiš, co jsi zkoušel a je v pořádku, a co jsi vyzkoušet nemohl.
```

## 7. Kolik pomocníků najednou

- Na počítači s 8 jádry a 13 GB paměti fungovali **nejvýš tři pomocníci, kteří sestavují a zkoušejí**. Při pěti se vše zpomalilo a zkoušky padaly na časový limit, i když hra byla v pořádku (zkušenost z jedné hry).
- Jeden prohlížeč na pomocníka.
- Pomocníci, kteří jen čtou nebo píšou texty, počítač skoro nezatíží. Hlídej u nich spíš limit předplatného.
- Když zkouška spadne, pusť ji nejdřív znovu samotnou, když na počítači nic jiného neběží.

## 8. Co pomocníky zastaví a jak tomu předejít

| Co se stalo | Příčina | Jak předejít |
|---|---|---|
| Pomocník „čeká na build“ dvě a půl hodiny | Smyčka `until ! pgrep -f "next build"` našla sama sebe | Žádné čekací smyčky. Buildy pouštěj po jednom (na Linuxu `flock /cesta/zamek npm run build`; Windows a Mac `flock` nemají) a dlouhým příkazům dej časový limit |
| Přes dvě hodiny ticha | `rm -f` s hvězdičkou vyvolal dotaz na povolení, který nikdo neviděl | V zadání zakaž mazat soubory přes hvězdičku nebo proměnnou. Pomocník soubory přepisuje nebo nechává ležet a na konci napíše, co se má smazat. Dotaz na povolení neobcházej jiným příkazem; sleduj hlavní okno a co má být dovolené, povol předem s člověkem. |
| Pomocník zabil vlastní terminál | `pkill -f vzor` odpovídal i jeho příkazu | Ukončuj podle čísla procesu |
| Build padá na nesmyslné chybě | Dva `next build` nebo `next dev` ve stejné složce | Každý vlastní kopie, build přes zámek |
| Všechno trvá dlouho | Projekt na pomalém disku (na Windows složka `/mnt/c` z WSL) | Pracuj v kopii na rychlém disku, výsledek přenes |
| Všichni pomocníci skončili naráz | Došel limit nejsilnějšího modelu, který zdědili | Pomocníkům nastav model výslovně; na rutinní práci nepoužívej nejdražší |
| Po restartu nikdo neví, co je hotové | Stav byl jen v konverzaci | Průběžný zápisník v pracovní složce |

Když pomocník dvakrát po sobě napíše, že „čeká“, podívej se na čas poslední změny jeho souborů. Když se dvacet minut nic nezměnilo a žádný dlouhý příkaz neběží, zastav ho a předej úkol novému i s tím, co zbylo ve složce.

## 9. Převzetí práce

1. Zprávu pomocníka ber jako tvrzení, které se ověřuje.
2. Otevři snímky sám. Rozpor mezi zprávou a snímkem vyhrává snímek.
3. Než jeho práci převezmeš, porovnej tři verze: výchozí stav, svou a jeho. Zkopírování celé složky smaže práci ostatních.
4. Po sloučení spusť kontroly znovu na celku.
5. Zapiš, co se změnilo a proč.

## 10. Jiný model na druhý názor

Vyplatilo se: návrh ukládání a přihlašování před stavbou, kontrola češtiny všech textů, náměty na názvy a hlášky, kritika animace. Při bezpečnostní kontrole druhý model našel skutečné chyby (souběh u počítání špatných PINů, celkový strop zápisů).

**U vzhledu a animací** se osvědčilo, že jeden silný model vede i staví (u nás Codex s nejdelším přemýšlením), druhý jen hledá chyby a na konci snímky posoudí dva agenti, kteří zadání neznají. Vedoucí model se musí dívat: ať si hru po každé změně sám vyfotí (`qa/pas.py`) a snímek otevře. Bez toho navrhuje naslepo.

- Druhý model o projektu nic neví. Vlož mu všechno, co k otázce potřebuje: kód, souvislosti, co už jsi zkusil.
- Nejdřív z toho ale vyndej jména dětí, zprávy z týmové skupiny, adresy, hesla a klíče.
- Jeho tvrzení ověř. Jednou označil správnou podmínku za obrácenou.
- Shoda dvou modelů není souhlas člověka.
- Před prvním placeným voláním řekni člověku službu a cenu a počkej na ano.

## 11. Když má člověk jen jednoho agenta

1. Pracuj po jedné obrazovce. Rozhodnutí piš do zápisníku.
2. Před stavbou si napiš kritéria hotového (tabulka v `iterace-a-hodnoceni.md`).
3. Po dokončení popros člověka, ať otevře **novou konverzaci** a vloží do ní jen snímky a zadání posuzovatele z bodu 5. Nová konverzace nezná tvůj záměr, takže poslouží jako cizí oko.
4. Když ani to nejde, odlož posouzení, nečti kód a projdi snímky podle kritérií odshora dolů. U každého bodu napiš ano, nebo ne.
5. Trenér je nejlepší posuzovatel. Pošli mu snímek a jednu otázku.

## 12. Kde se pomocníci spouštějí

Ověřeno v dokumentaci 29. 12. 2026.

- **Claude Code:** vlastní pomocníci jsou soubory v `.claude/agents/`. Běží na pozadí. Jejich dotazy na povolení se ukazují v hlavním okně se jménem pomocníka. Bez nastavení dědí model hlavní konverzace; jiný se určí polem `model`. Vlastní kopii projektu dá `isolation: worktree`, ale jen v gitovém repozitáři s aspoň jedním commitem. Čerstvě založená hra repozitář není, tam složku zkopíruj. Zdroj: code.claude.com/docs/en/sub-agents
- **Codex:** pomocníky spouští, když si o ně člověk výslovně řekne („spusť dva agenty, jeden na …“). Když to v zadání nebylo, navrhni to trenérovi jednou větou. Vlastní role jsou soubory `.codex/agents/*.toml`. Oprávnění dědí z hlavní konverzace, proto je nastav předem; při běhu bez obsluhy akce, která potřebuje nové povolení, skončí chybou. Zdroj: learn.chatgpt.com/docs/agent-configuration/subagents
- Počítej s vyšší spotřebou než u jednoho agenta: každý pomocník si čte svůj kontext sám (u Codexu to výslovně uvádí i dokumentace).
