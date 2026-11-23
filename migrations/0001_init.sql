-- Turunztarot reading quota + feedback + rate limit. Single source of truth for
-- ephemeral per-visitor state; authored content stays in Notion.
CREATE TABLE IF NOT EXISTS readings (
  id          TEXT PRIMARY KEY,
  visitor     TEXT NOT NULL,
  day         TEXT NOT NULL,
  kind        TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'reserved',
  spread      TEXT,
  category    TEXT,
  question    TEXT,
  cards       TEXT,
  payload     TEXT,
  source      TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS readings_quota ON readings (visitor, day, status);

CREATE TABLE IF NOT EXISTS feedback (
  id          TEXT PRIMARY KEY,
  reading_id  TEXT NOT NULL,
  rating      INTEGER NOT NULL,
  comment     TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_reading ON feedback (reading_id);

CREATE TABLE IF NOT EXISTS rate (
  key     TEXT NOT NULL,
  minute  TEXT NOT NULL,
  n       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, minute)
);
