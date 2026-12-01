# Zkoušky retrívrů na Cloudflare: návod k nasazení

Aplikace poběží zdarma na Cloudflare Pages a psy a výsledky bude ukládat do databáze Cloudflare D1.
Výsledek bude adresa typu **https://zkousky-retrivru.pages.dev**, kterou pošleš ostatním vůdcům.

## Co je ve složce

| Soubor | K čemu je |
|---|---|
| `public/index.html` | Samotná aplikace (to, co vidí vůdci v telefonu). |
| `functions/api/[[path]].js` | Malý server (API), který ukládá a čte psy a výsledky v databázi. |
| `schema.sql` | Popis tabulek v databázi. Spouští se jednou při založení. |
| `wrangler.toml` | Nastavení projektu pro Cloudflare. Doplníš do něj jedno číslo (database_id). |
| `package.json` | Připravené příkazy (`npm run deploy` atd.). |
| `.gitignore` | Říká Gitu, které soubory na GitHub nepatří (nainstalované balíčky, zálohy dat). |

## Jednorázová příprava (asi 20 minut)

Budeš potřebovat účet na Cloudflare (zdarma, https://dash.cloudflare.com/sign-up) a počítač s Windows.

1. **Nainstaluj Node.js.** Stáhni verzi „LTS“ z https://nodejs.org a nainstaluj s výchozími volbami.
2. **Rozbal projekt.** Rozbal `zkousky-retrivru-cloudflare.zip` třeba do `Plocha\Zkousky_retriveru\cloudflare`.
3. **Otevři příkazový řádek v té složce.** Otevři složku v Průzkumníku, klikni do adresního řádku nahoře, napiš `cmd` a stiskni Enter. Všechny další příkazy píšeš do tohoto černého okna a potvrzuješ Enterem.
4. **Nainstaluj nástroj Wrangler:**
   ```
   npm install
   ```
5. **Přihlas se ke Cloudflare.** Otevře se prohlížeč, přihlas se a potvrď „Allow“:
   ```
   npx wrangler login
   ```
6. **Založ databázi:**
   ```
   npx wrangler d1 create zkousky-retrivru-db
   ```
   Příkaz vypíše řádek `database_id = "…"`. Otevři `wrangler.toml` v Poznámkovém bloku a nahraď `VLOZTE-SEM-DATABASE-ID` tímto číslem (uvozovky nech). Ulož.
7. **Vytvoř v databázi tabulky:**
   ```
   npm run db:init
   ```
   Na dotaz odpověz `y`.
8. **Založ projekt na Cloudflare Pages:**
   ```
   npx wrangler pages project create zkousky-retrivru --production-branch main
   ```
9. **Nahraj aplikaci:**
   ```
   npm run deploy
   ```
   Na konci se vypíše adresa, např. `https://zkousky-retrivru.pages.dev`. Otevři ji v telefonu a vyzkoušej.

## Doporučeno: kód klubu

Bez kódu může psy a výsledky přidávat kdokoliv, kdo zná adresu. S kódem se aplikace při prvním otevření zeptá na kód klubu a telefon si ho zapamatuje.

1. V příkazovém řádku zadej (vymysli si vlastní kód):
   ```
   npx wrangler pages secret put CLUB_CODE --project-name zkousky-retrivru
   ```
   Wrangler se zeptá na hodnotu, napiš kód a Enter.
2. Znovu nahraj aplikaci: `npm run deploy`.
3. Kód pošli vůdcům spolu s adresou.

Totéž jde udělat i na webu: Cloudflare → Workers & Pages → zkousky-retrivru → Settings → Variables and Secrets → Add → název `CLUB_CODE`, typ Secret.

## Jak aplikace pozná, co je čí

Každý telefon si při prvním otevření vytvoří náhodný **klíč vůdce**. Kdo psa nebo výsledek uložil, jen ten ho může upravit nebo smazat. Ostatní vše vidí, ale nemohou to měnit.
Klíč najdeš v záložce **Psi** dole („Můj klíč vůdce“). Když přejdeš na nový telefon, zkopíruj klíč a na novém telefonu ho vlož do pole „Vložit klíč z jiného zařízení“.
Pozor: když si v prohlížeči smažeš data stránky a klíč nemáš zapsaný, svoje staré záznamy už upravit nepůjde (zůstanou ale vidět).

## Úpravy a aktualizace přes GitHub (doporučeno)

Kód aplikace je v repozitáři na GitHubu. Když Cloudflare Pages propojíš s tímto repozitářem, každá změna nahraná na GitHub (do větve `main`) se sama nasadí do minuty nebo dvou. Příkaz `npm run deploy` pak už není potřeba.

### Jednorázové propojení

1. **Doplň `database_id` do `wrangler.toml` na GitHubu.** Cloudflare při nasazení z GitHubu čte nastavení databáze z tohoto souboru. Na GitHubu otevři `wrangler.toml`, klikni na tužku (Edit), nahraď `VLOZTE-SEM-DATABASE-ID` číslem z kroku 6 a dej „Commit changes“. Toto číslo není tajné, může být v repozitáři.
2. **Založ propojený projekt.** Cloudflare → Workers & Pages → Create → záložka **Pages** → **Import an existing Git repository** (Connect to Git). Přihlas GitHub, povol přístup k repozitáři `zkousky-retrivru` a vyber ho.
3. **Nastavení sestavení (Build settings):**
   - Production branch: `main`
   - Framework preset: `None`
   - Build command: nech prázdné
   - Build output directory: `public`
4. Klikni **Save and Deploy**. Složku `functions` (API) Cloudflare najde sám a databázi napojí podle `wrangler.toml`.
5. **Kód klubu** (pokud ho používáš): v novém projektu Settings → Variables and Secrets → Add → `CLUB_CODE`, typ Secret. Pak v záložce Deployments dej u posledního nasazení „Retry deployment“, aby se kód projevil.

Pozor: projekt, který už byl nahraný příkazem `npm run deploy` (tzv. Direct Upload), nejde na GitHub přepnout dodatečně. Pokud už takový projekt `zkousky-retrivru` máš, buď ho smaž (Settings → úplně dole Delete project) a založ ho znovu podle kroku 2, nebo nový projekt pojmenuj jinak (adresa se pak změní). **Databáze se tím nesmaže**, psi i výsledky zůstanou.

### Jak pak dělat změny

- Upravíš soubor (třeba `public/index.html`) přímo na GitHubu přes tužku, nebo ho nahraješ přes „Add file → Upload files“, a dáš „Commit changes“.
- Cloudflare to během chvilky nasadí. Průběh vidíš v Cloudflare → projekt → Deployments.
- Změny v jiné větvi než `main` se nasadí jen na zkušební adresu (náhled), ostrá aplikace se nezmění.
- Data v databázi zůstávají, nasazení je nemaže.

### Bez GitHubu (původní způsob)

Když se změní `public/index.html`, stačí v příkazovém řádku ve složce projektu znovu spustit `npm run deploy`. Tento způsob funguje jen u projektu, který není propojený s GitHubem.

## Záloha dat

```
npx wrangler d1 export zkousky-retrivru-db --remote --output=zaloha.sql
```
Vznikne soubor `zaloha.sql` se všemi psy a výsledky.

## Vyzkoušení na vlastním počítači (nepovinné)

```
npm run db:init:local
npm run dev
```
Aplikace pak běží na http://localhost:8788 s místní zkušební databází.

## Cena

Pro klub stačí bezplatný tarif. Cloudflare Pages je zdarma a D1 má zdarma zhruba 5 GB místa a miliony čtení denně. Aktuální limity jsou na https://developers.cloudflare.com/d1/platform/pricing/.

## Poznámky

- Data z verze na claude.ai se automaticky nepřenesou. Psy je potřeba v nové aplikaci přidat znovu.
- Aplikace načítá nová data každých 20 sekund a při návratu do aplikace. Úplně živé to není, ale na zkoušky to stačí.
- Písma se načítají z Google Fonts. Bez internetu se použije písmo telefonu.
