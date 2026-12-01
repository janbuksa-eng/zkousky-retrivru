-- Databáze aplikace Zkoušky retrívrů (Cloudflare D1)
CREATE TABLE IF NOT EXISTS dogs (
  id         TEXT PRIMARY KEY,
  owner      TEXT NOT NULL,          -- otisk (hash) klíče vůdce, ne klíč samotný
  data       TEXT NOT NULL,          -- JSON: jméno, plemeno, vůdce, datum narození
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS results (
  id         TEXT PRIMARY KEY,
  owner      TEXT NOT NULL,
  data       TEXT NOT NULL,          -- JSON: druh zkoušky, pes, známky, body, cena…
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS results_owner ON results(owner);
CREATE INDEX IF NOT EXISTS dogs_owner ON dogs(owner);
