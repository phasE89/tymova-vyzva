# Týmová výzva: hra pro váš tým, kterou postaví AI

Děti doma cvičí, zapisují si do telefonu nožičky, dřepy nebo kliky a společně plní cíl, za který je čeká odměna. Tenhle balík si stáhneš do počítače a tvoje AI, Claude Code nebo Codex, podle něj připraví hru přímo pro váš tým: s vašimi barvami, cviky, termínem a odměnami.

Vzniklo to z opravdové hry, kterou přes zimní pauzu hrály dětské fotbalové týmy.

![Ukázka](tymova-vyzva/ukazky/prehled.jpg)

## Co dostaneš

- **Děti** dostanou odkaz do WhatsAppu a otevřou ho v telefonu. Nic neinstalují a nezadávají e-mail. Najdou se na soupisce, zvolí si PIN a zapisují. Mají figurky, které cviky opravdu dělají, společný cíl, kabinu, žebříček, odznaky, přihrávky spoluhráčům a maskota.
- **Trenér** spravuje hru z telefonu: kdo cvičil, soupiska, oprava zápisu, odměny, stažení do Excelu.
- **Rodiče** mají vlastní vstup, kde všechno vidí a nic nezmění.

Vést ji může i vedoucí oddílu nebo učitelka se třídou, texty se tomu přizpůsobí.

Další podoby pro jiné sporty, barvy a cviky jsou ve složce [ukázky](tymova-vyzva/ukazky/README.md).

## Co k tomu potřebuješ

- **Počítač** s Windows, macOS nebo Linuxem. Z telefonu se hra postavit nedá, jen hrát a spravovat.
- **Claude Code nebo Codex.** Je to program v počítači, který umí pracovat se soubory. Obyčejný chat na webu nestačí. Platí se podle tarifu u Anthropicu nebo OpenAI.
- **[Node.js](https://nodejs.org) 22.18 nebo novější.** Stáhni verzi označenou LTS a nainstaluj ji jako každý jiný program.

Programovat umět nemusíš.

## Jak začít

1. Stáhni si balík (na GitHubu tlačítko **Code → Download ZIP**) a rozbal ho, třeba do Dokumentů.
2. Otevři Claude Code nebo Codex v rozbalené složce (v té, kde leží `tymova-vyzva`) a napiš, co chceš. Například:

   > Přečti si tymova-vyzva/SKILL.md a připrav mi podle něj hru do nové složky vyzva-jaro. Chci výzvu na jaro pro 14 florbalistek, máme oranžovou barvu. Švihadlo, dřepy a plank, tři týdny.

   **Jména dětí do chatu nepiš.** Hra se staví s vymyšleným týmem a soupisku si zadáš sám až v hotové hře.
3. AI se tě zeptá na pár věcí, hru postaví a ukáže ti ji nejdřív jen na tvém počítači. Na internet a k dětem se dostane, až ji schválíš. Předtím si založíš dva účty, Supabase na ukládání zápisů a Vercel na adresu hry; AI tě tím provede po krocích.

**Chceš postup používat častěji?** Zkopíruj složku `tymova-vyzva` tam, kde si ji AI najde sama. V Claude Code je to `~/.claude/skills/tymova-vyzva` a spustíš ji příkazem `/tymova-vyzva`, v Codexu `~/.agents/skills/tymova-vyzva` a `$tymova-vyzva`. Znak `~` je tvoje domovská složka, na Windows třeba `C:\Users\Jana`. Klidně o to zkopírování požádej AI.

**Chceš se nejdřív jen podívat, bez AI?** Nainstaluj Node.js a ve složce `tymova-vyzva/kostra` poklepej na `spustit-ukazku.cmd` (Windows) nebo `spustit-ukazku.command` (Mac). Poprvé si stahuje, co potřebuje, a připravuje se, takže to může trvat i čtyři minuty. Pak otevře hru s vymyšleným týmem v prohlížeči. PINy k vyzkoušení vypíše v okně. Počítač tě před staženým souborem nejspíš varuje, protože nezná autora. Když sis balík stáhl z původní stránky a počítač nehlásí přímo škodlivý program, ve Windows klikni na **Další informace** a **Přesto spustit**, na Macu ho povol v **Nastavení systému → Soukromí a zabezpečení → Přesto otevřít**.

## Kolik to stojí

- **Provoz:** pro jeden tým stačily bezplatné tarify Supabase a Vercelu. Bezplatný Vercel je jen pro nekomerční použití. Podmínky se mění, před spuštěním si je ověř.
- **AI:** podle tvého předplatného.

## Než to dáš dětem

- **Údaje:** hra chce jen křestní jméno nebo přezdívku a číslo dresu. Žádná příjmení, fotky ani kontakty. Vyhledávačům se nenabízí. Kdo zná jen adresu hry, soupisku neuvidí, chce to kód týmu. Odkaz pro děti ale kód obsahuje, pošli ho proto jen do uzavřené týmové skupiny. Za provoz a údaje i tak odpovídáš ty nebo klub.
- **Rodiče:** řekni jim předem, co hra ukládá a jak dlouho poběží. Vzor zprávy je v návodu [Spuštění a provoz](tymova-vyzva/references/spusteni-a-provoz.md); doplň ho podle pravidel klubu.
- **První přihlášení:** udělejte ho nejlíp společně na tréninku. Dres dostane, kdo si k němu první nastaví PIN, takže by si dítě z legrace mohlo vzít cizí. Trenér to umí vrátit.
- **Po skončení:** stáhni si výsledky a údaje dětí ze hry smaž.
- **Znak klubu:** použij ho jen se souhlasem klubu. Jinak hra nakreslí znak ze zkratky.

## Co je vyzkoušené a co ne

**Vyzkoušené (prosinec 2026):**
- Celá hra v prohlížeči od přihlášení po oslavu, na telefonu, malém telefonu i počítači, a 117 automatických testů bodů, sérií, odznaků a ukládání. Spuštění i testy také na Windows.
- Databáze Supabase spuštěná na našem počítači: ukládalo naráz 28 dětí a nic se neztratilo.
- Čtyři hry podle balíku postavila AI, která ho nikdy předtím neviděla, vždy jen z krátkého přání trenéra: třikrát Claude Code, jednou Codex. Trvalo to 30, 37, 42 minut a hodinu 40, poslední běžela poprvé už po pěti minutách. Výsledek šel pokaždé hrát. Co je cestou zdrželo, je opravené.
- Vzhled, animace, kód i tenhle návod posuzovaly další AI, které hru nestavěly a nevěděly, co na ní má být dobré.

**Nevyzkoušené:**
- Hru z téhle šablony ještě žádné děti nehrály. Hrály a hrají tu, ze které vznikla.
- Nasazení na úplně nový účet Supabase a Vercelu. Postup je v návodu, před odesláním odkazu dětem si ho ale projdi sám.
- Skutečný iPhone, Mac a čtečka obrazovky. Proto je v postupu krok, kdy si hru před dětmi zkouší trenér na iPhonu i Androidu.

## Licence

[MIT](LICENSE): balík smíš zdarma použít, upravit i šířit dál, jen v něm nech text licence. Je bez záruky. Písmo Nunito má vlastní licenci, [SIL Open Font License](tymova-vyzva/kostra/public/fonts/OFL-Nunito.txt).
