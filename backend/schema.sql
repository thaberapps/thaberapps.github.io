-- D1 schema for database "thaberapps-comments"
-- database id: 947b0a98-1648-4135-8a36-74ef5e530e4b
-- Dumped from the live database on 2026-12-18 (source: sqlite_master).
--
-- Apply with:
--   npx wrangler d1 execute thaberapps-comments --remote --file=backend/schema.sql

CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  page TEXT NOT NULL,
  nickname TEXT,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  approved_at TEXT
);

CREATE INDEX idx_comments_page ON comments(page, status, id);
CREATE INDEX idx_comments_status ON comments(status, id);

-- Internal, created by D1/SQLite itself. Not part of the app and not recreated here.
-- CREATE TABLE _cf_KV (key TEXT PRIMARY KEY, value BLOB) WITHOUT ROWID;
-- CREATE TABLE sqlite_sequence (name, seq);
