-- Greybreak R005.3, Cloudflare D1 (SQLite). Safe to run more than once.
-- All times are UTC. *_at and *_expires are milliseconds since 1970. day is YYYY-MM-DD.
-- Nothing here is derived from an IP address or a nickname.

-- Private feedback. ip and browser_id are filled only with the matching consent and are cleared on expiry.
CREATE TABLE IF NOT EXISTS feedback (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_hash       TEXT    NOT NULL UNIQUE,            -- SHA-256 of the deletion code only the sender has
  created_at         INTEGER NOT NULL,
  day                TEXT    NOT NULL,
  version            TEXT    NOT NULL,
  lang               TEXT    NOT NULL CHECK (lang IN ('en', 'zh')),
  nickname           TEXT    CHECK (nickname IS NULL OR length(nickname) <= 40),
  rate_overall       INTEGER CHECK (rate_overall  IS NULL OR rate_overall  BETWEEN 1 AND 5),
  rate_visuals       INTEGER CHECK (rate_visuals  IS NULL OR rate_visuals  BETWEEN 1 AND 5),
  rate_audio         INTEGER CHECK (rate_audio    IS NULL OR rate_audio    BETWEEN 1 AND 5),
  rate_controls      INTEGER CHECK (rate_controls IS NULL OR rate_controls BETWEEN 1 AND 5),
  difficulty         TEXT    CHECK (difficulty IS NULL OR difficulty IN ('too_easy', 'just_right', 'too_hard')),
  category           TEXT    NOT NULL DEFAULT 'none',
  details            TEXT    CHECK (details     IS NULL OR length(details)     <= 2000),
  suggestions        TEXT    CHECK (suggestions IS NULL OR length(suggestions) <= 2000),
  actual_platform    TEXT    NOT NULL DEFAULT 'skipped' CHECK (actual_platform  IN ('windows', 'macos', 'linux', 'other', 'unknown', 'skipped')),
  desired_platform   TEXT    NOT NULL DEFAULT 'skipped' CHECK (desired_platform IN ('windows', 'macos', 'linux', 'web_only', 'unknown', 'skipped')),
  price              TEXT    CHECK (price IS NULL OR price IN ('free_only', '2.99', '4.99', '9.99', '14.99_plus', 'undecided')), -- NULL: skipped
  d_browser          TEXT,                               -- d_*: device details, only with that consent
  d_os               TEXT,
  d_resolution       TEXT,
  d_quality          TEXT,
  d_fps              TEXT,
  d_input            TEXT,
  browser_id         TEXT,                               -- random, at most 30 days
  browser_id_expires INTEGER,
  superseded_at      INTEGER,                            -- when the same consenting browser sent a newer answer
  ip                 TEXT,                               -- at most 7 days
  ip_expires         INTEGER
);
CREATE INDEX IF NOT EXISTS feedback_day     ON feedback (day);
CREATE INDEX IF NOT EXISTS feedback_browser ON feedback (browser_id)         WHERE browser_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS feedback_id_exp  ON feedback (browser_id_expires) WHERE browser_id_expires IS NOT NULL;
CREATE INDEX IF NOT EXISTS feedback_ip_exp  ON feedback (ip_expires)         WHERE ip_expires IS NOT NULL;

-- One row per random browser ID that agreed to play statistics. After 30 days the ID is cleared and only the counts stay.
CREATE TABLE IF NOT EXISTS browsers (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  browser_id     TEXT    UNIQUE,
  expires        INTEGER,
  first_day      TEXT    NOT NULL,                       -- UTC day of the first session start seen by the server
  first_version  TEXT    NOT NULL,
  first_platform TEXT    NOT NULL,
  first_play_at  INTEGER,                                -- first time a mission, defence or the range was entered
  d1             INTEGER NOT NULL DEFAULT 0,             -- a session started exactly 1 UTC day after first_day
  d7             INTEGER NOT NULL DEFAULT 0              -- the same for 7 days
);
CREATE INDEX IF NOT EXISTS browsers_first ON browsers (first_day);
CREATE INDEX IF NOT EXISTS browsers_exp   ON browsers (expires) WHERE expires IS NOT NULL;

-- One row per session. session_id and browser are cleared together with the browser ID.
CREATE TABLE IF NOT EXISTS sessions (
  id           INTEGER PRIMARY KEY,
  session_id   TEXT    UNIQUE,
  browser      INTEGER REFERENCES browsers (id),
  is_first     INTEGER NOT NULL DEFAULT 0,
  day          TEXT    NOT NULL,
  started_at   INTEGER NOT NULL,
  last_at      INTEGER NOT NULL,
  seq          INTEGER NOT NULL DEFAULT 0,
  version      TEXT    NOT NULL,
  platform     TEXT    NOT NULL CHECK (platform IN ('windows', 'macos', 'linux', 'other', 'unknown')),
  active_s     INTEGER NOT NULL DEFAULT 0,               -- play only: no pause, menu, map screen or hidden tab
  exit_stage   TEXT    NOT NULL DEFAULT 'title',
  exit_reason  TEXT    CHECK (exit_reason IS NULL OR exit_reason IN ('normal_end', 'voluntary_exit', 'unknown_interrupt')),
  d_browser    TEXT,
  d_os         TEXT,
  d_resolution TEXT,
  d_quality    TEXT,
  d_fps        TEXT,
  d_input      TEXT
);
CREATE INDEX IF NOT EXISTS sessions_day     ON sessions (day);
CREATE INDEX IF NOT EXISTS sessions_browser ON sessions (browser) WHERE browser IS NOT NULL;

-- Starts and play time per place within a session.
CREATE TABLE IF NOT EXISTS plays (
  session  INTEGER NOT NULL REFERENCES sessions (id),
  map      TEXT    NOT NULL,
  mode     TEXT    NOT NULL CHECK (mode IN ('campaign', 'defence', 'practice')),
  starts   INTEGER NOT NULL DEFAULT 0,
  active_s INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (session, map)
) WITHOUT ROWID;

-- Daily tally that keeps the service inside the free allowance.
CREATE TABLE IF NOT EXISTS usage_daily (
  day          TEXT    PRIMARY KEY,
  requests     INTEGER NOT NULL DEFAULT 0,
  rows_read    INTEGER NOT NULL DEFAULT 0,
  rows_written INTEGER NOT NULL DEFAULT 0,
  degraded     INTEGER NOT NULL DEFAULT 0                -- 1: something was turned away that day
) WITHOUT ROWID;
