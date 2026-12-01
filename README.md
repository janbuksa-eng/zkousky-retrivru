# Zkoušky retrívrů

Webová aplikace pro evidenci psů a výsledků klubových zkoušek retrívrů (ČMKJ). Běží na Cloudflare Pages, data ukládá do databáze Cloudflare D1.

- `public/index.html` – aplikace
- `functions/api/[[path]].js` – API pro psy a výsledky
- `schema.sql` – tabulky databáze
- `wrangler.toml` – nastavení Cloudflare

Návod k nasazení a k propojení s GitHubem je v [NAVOD.md](NAVOD.md).
