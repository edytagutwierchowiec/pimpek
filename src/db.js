const { DatabaseSync } = require('node:sqlite');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS shelters (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  timezone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY,
  shelter_id INTEGER NOT NULL REFERENCES shelters(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS login_tokens (
  hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS kennels (
  id INTEGER PRIMARY KEY,
  shelter_id INTEGER NOT NULL REFERENCES shelters(id) ON DELETE CASCADE,
  number TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE (shelter_id, number)
);
CREATE TABLE IF NOT EXISTS dogs (
  id INTEGER PRIMARY KEY,
  shelter_id INTEGER NOT NULL REFERENCES shelters(id) ON DELETE CASCADE,
  kennel_id INTEGER NOT NULL REFERENCES kennels(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  info TEXT NOT NULL DEFAULT '',
  photo TEXT,
  no_walk INTEGER NOT NULL DEFAULT 0,
  no_walk_reason TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS walks (
  id INTEGER PRIMARY KEY,
  dog_id INTEGER NOT NULL REFERENCES dogs(id) ON DELETE CASCADE,
  device TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS walks_dog_time ON walks (dog_id, created_at);
`;

function openDb(file = ':memory:') {
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON;');
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  // Migracja z wersji 1.0: adres lub strona schroniska (do oceny zgłoszenia przy akceptacji).
  if (!db.prepare('PRAGMA table_info(shelters)').all().some((c) => c.name === 'place')) {
    db.exec("ALTER TABLE shelters ADD COLUMN place TEXT NOT NULL DEFAULT ''");
  }
  return db;
}

module.exports = { openDb };
