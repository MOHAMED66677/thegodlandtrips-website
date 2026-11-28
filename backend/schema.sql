-- Marrakech Odyssey backend: booking requests and reviews.
-- Apply with:  npx wrangler d1 execute marrakech-odyssey --remote --file=schema.sql

CREATE TABLE IF NOT EXISTS requests (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  kind        TEXT    NOT NULL,              -- 'quote' (home form) or 'booking' (activity page)
  channel     TEXT    NOT NULL,              -- 'whatsapp' (visitor also opened WhatsApp) or 'site' (sent only here)
  subject     TEXT,                          -- activity id or service
  subject_name TEXT,                         -- readable name of the activity / service
  name        TEXT,
  contact     TEXT,                          -- phone, WhatsApp or e-mail
  trip_date   TEXT,
  adults      INTEGER,
  children    INTEGER,
  details     TEXT,                          -- full message as the visitor saw it
  lang        TEXT,
  status      TEXT    NOT NULL DEFAULT 'new', -- new / confirmed / done / cancelled
  note        TEXT,                          -- private note for the team
  ip_hash     TEXT
);
CREATE INDEX IF NOT EXISTS requests_created ON requests (created_at);
CREATE INDEX IF NOT EXISTS requests_ip ON requests (ip_hash, created_at);

CREATE TABLE IF NOT EXISTS reviews (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at  TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  subject     TEXT    NOT NULL,              -- activity id, or 'agency' for the home page
  subject_name TEXT,
  stars       INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  text        TEXT,
  who         TEXT,                          -- first name and country, as the traveller wrote it
  lang        TEXT,
  status      TEXT    NOT NULL DEFAULT 'pending', -- pending / approved / rejected
  ip_hash     TEXT
);
CREATE INDEX IF NOT EXISTS reviews_public ON reviews (status, subject, created_at);
CREATE INDEX IF NOT EXISTS reviews_ip ON reviews (ip_hash, created_at);
