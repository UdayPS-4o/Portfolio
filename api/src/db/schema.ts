import type Database from "better-sqlite3";

/** Idempotent schema creation. Runs on every boot. */
export function migrate(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS visits (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_id          TEXT    NOT NULL,
      ip                  TEXT,
      city                TEXT,
      country             TEXT,
      device              TEXT,
      os                  TEXT,
      browser             TEXT,
      url                 TEXT,
      referrer            TEXT,
      user_agent          TEXT,
      language            TEXT,
      languages           TEXT,
      platform            TEXT,
      vendor              TEXT,
      gpu                 TEXT,
      screen_w            INTEGER,
      screen_h            INTEGER,
      color_depth         INTEGER,
      orientation         TEXT,
      timezone            TEXT,
      hardware_concurrency TEXT,
      device_memory       TEXT,
      touch_points        INTEGER,
      cookies_enabled     INTEGER,
      fingerprint         TEXT,
      created_at          INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_visits_visitor ON visits(visitor_id);
    CREATE INDEX IF NOT EXISTS idx_visits_created ON visits(created_at);

    CREATE TABLE IF NOT EXISTS chat_messages (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      visitor_id  TEXT NOT NULL,
      name        TEXT NOT NULL,
      text        TEXT NOT NULL,
      device      TEXT,
      city        TEXT,
      created_at  INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_chat_created ON chat_messages(created_at);

    -- identity graph: links a browser fingerprint to an IP and a visitorId.
    -- a returning visitor on the same IP (even from another device) collapses
    -- onto the same network cluster, which powers cross-device "that's you" hints.
    CREATE TABLE IF NOT EXISTS identities (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      fingerprint TEXT NOT NULL,
      ip          TEXT NOT NULL,
      visitor_id  TEXT NOT NULL,
      device      TEXT,
      name        TEXT,
      first_seen  INTEGER NOT NULL,
      last_seen   INTEGER NOT NULL,
      hits        INTEGER NOT NULL DEFAULT 1,
      UNIQUE(fingerprint, ip, visitor_id)
    );

    CREATE INDEX IF NOT EXISTS idx_identities_ip ON identities(ip);
    CREATE INDEX IF NOT EXISTS idx_identities_fp ON identities(fingerprint);

    -- DSA tracker: every NeetCode submission we've scraped. Timestamps are UTC ms;
    -- IST (UTC+5:30) is applied at display time so nothing here depends on a timezone.
    CREATE TABLE IF NOT EXISTS dsa_submissions (
      id           TEXT PRIMARY KEY,
      problem_id   TEXT NOT NULL,
      problem_name TEXT,
      difficulty   TEXT,
      language     TEXT,
      status       TEXT NOT NULL,
      ts           INTEGER NOT NULL,
      runtime_ms   REAL,
      memory_kb    INTEGER,
      day_utc      TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_dsa_sub_ts ON dsa_submissions(ts);
    CREATE INDEX IF NOT EXISTS idx_dsa_sub_day ON dsa_submissions(day_utc);
    CREATE INDEX IF NOT EXISTS idx_dsa_sub_problem ON dsa_submissions(problem_id);

    -- which UTC days we've scanned, and the activity count NeetCode reported at that time
    CREATE TABLE IF NOT EXISTS dsa_days (
      day            TEXT PRIMARY KEY,
      activity_count INTEGER NOT NULL,
      scanned_at     INTEGER NOT NULL
    );

    -- small key/value store: credential, health snapshot
    CREATE TABLE IF NOT EXISTS dsa_kv (
      k          TEXT PRIMARY KEY,
      v          TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dsa_sync_runs (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      started_at      INTEGER NOT NULL,
      finished_at     INTEGER,
      ok              INTEGER NOT NULL DEFAULT 0,
      trigger         TEXT,
      dates_scanned   INTEGER NOT NULL DEFAULT 0,
      new_submissions INTEGER NOT NULL DEFAULT 0,
      error_kind      TEXT,
      error           TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_dsa_runs_started ON dsa_sync_runs(started_at);

    -- per-person share links for /dsa, and every view of the page
    CREATE TABLE IF NOT EXISTS dsa_links (
      code       TEXT PRIMARY KEY,
      name       TEXT NOT NULL,
      note       TEXT,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS dsa_views (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      code    TEXT,
      ts      INTEGER NOT NULL,
      visitor TEXT,
      ip      TEXT,
      city    TEXT,
      country TEXT,
      ua      TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_dsa_views_code ON dsa_views(code, ts);

    -- one short link per job application (/k7m4 -> main page). A hit is the server seeing a
    -- request (mail scanners do that too); an open is the main page visible in a real browser.
    CREATE TABLE IF NOT EXISTS job_links (
      code        TEXT PRIMARY KEY,
      ref         TEXT UNIQUE,
      company     TEXT NOT NULL,
      role        TEXT,
      created_at  INTEGER NOT NULL,
      notified_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS job_link_hits (
      id   INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL,
      ts   INTEGER NOT NULL,
      ip   TEXT,
      ua   TEXT,
      bot  INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_job_hits_code ON job_link_hits(code, ts);
    CREATE TABLE IF NOT EXISTS job_link_opens (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      code    TEXT NOT NULL,
      ts      INTEGER NOT NULL,
      visitor TEXT,
      ip      TEXT,
      city    TEXT,
      country TEXT,
      ua      TEXT,
      bot     INTEGER NOT NULL DEFAULT 0,
      own     INTEGER NOT NULL DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_job_opens_code ON job_link_opens(code, ts);
    CREATE INDEX IF NOT EXISTS idx_job_opens_visitor ON job_link_opens(visitor);

    -- browsers the site owner marked as "this is me"; their opens are not counted
    CREATE TABLE IF NOT EXISTS owner_devices (
      visitor_id TEXT PRIMARY KEY,
      label      TEXT,
      created_at INTEGER NOT NULL
    );

    -- admin devices that receive web-push notifications
    CREATE TABLE IF NOT EXISTS push_subscriptions (
      endpoint   TEXT PRIMARY KEY,
      sub        TEXT NOT NULL,
      label      TEXT,
      created_at INTEGER NOT NULL,
      last_ok_at INTEGER,
      last_error TEXT
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      username TEXT PRIMARY KEY,
      password TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );
  `);

  // additive migration for DBs created before the `name` column existed
  try {
    db.exec(`ALTER TABLE identities ADD COLUMN name TEXT`);
  } catch {
    /* column already present */
  }
}
