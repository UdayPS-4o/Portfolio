import { getDb } from "../db";

export interface SubmissionRow {
  id: string;
  problemId: string;
  problemName: string | null;
  difficulty: string | null;
  language: string | null;
  status: string;
  ts: number;
  runtimeMs: number | null;
  memoryKb: number | null;
  dayUtc: string;
}

export interface SyncRun {
  id: number;
  startedAt: number;
  finishedAt: number | null;
  ok: boolean;
  trigger: string | null;
  datesScanned: number;
  newSubmissions: number;
  errorKind: string | null;
  error: string | null;
}

export const dsaRepository = {
  /** Insert-or-ignore; returns true when the row was new. */
  insertSubmission(s: SubmissionRow): boolean {
    const r = getDb()
      .prepare(
        `INSERT OR IGNORE INTO dsa_submissions
           (id, problem_id, problem_name, difficulty, language, status, ts, runtime_ms, memory_kb, day_utc)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(s.id, s.problemId, s.problemName, s.difficulty, s.language, s.status, s.ts, s.runtimeMs, s.memoryKb, s.dayUtc);
    return r.changes > 0;
  },

  insertMany(rows: SubmissionRow[]): number {
    const db = getDb();
    let added = 0;
    const tx = db.transaction((items: SubmissionRow[]) => {
      for (const r of items) if (this.insertSubmission(r)) added++;
    });
    tx(rows);
    return added;
  },

  all(): SubmissionRow[] {
    return getDb()
      .prepare(
        `SELECT id, problem_id AS problemId, problem_name AS problemName, difficulty, language, status, ts,
                runtime_ms AS runtimeMs, memory_kb AS memoryKb, day_utc AS dayUtc
           FROM dsa_submissions ORDER BY ts ASC`
      )
      .all() as SubmissionRow[];
  },

  stats(): { total: number; firstTs: number | null; lastTs: number | null } {
    const r = getDb()
      .prepare(`SELECT COUNT(*) AS total, MIN(ts) AS firstTs, MAX(ts) AS lastTs FROM dsa_submissions`)
      .get() as { total: number; firstTs: number | null; lastTs: number | null };
    return r;
  },

  /* ── scanned-day bookkeeping ── */
  scannedDays(): Record<string, number> {
    const rows = getDb().prepare(`SELECT day, activity_count AS c FROM dsa_days`).all() as { day: string; c: number }[];
    return Object.fromEntries(rows.map((r) => [r.day, r.c]));
  },
  markDayScanned(day: string, activityCount: number) {
    getDb()
      .prepare(
        `INSERT INTO dsa_days (day, activity_count, scanned_at) VALUES (?, ?, ?)
         ON CONFLICT(day) DO UPDATE SET activity_count = excluded.activity_count, scanned_at = excluded.scanned_at`
      )
      .run(day, activityCount, Date.now());
  },
  clearScannedDays() {
    getDb().prepare(`DELETE FROM dsa_days`).run();
  },

  /* ── kv ── */
  getKv<T>(key: string): T | null {
    const row = getDb().prepare(`SELECT v FROM dsa_kv WHERE k = ?`).get(key) as { v: string } | undefined;
    if (!row) return null;
    try {
      return JSON.parse(row.v) as T;
    } catch {
      return null;
    }
  },
  setKv(key: string, value: unknown) {
    getDb()
      .prepare(
        `INSERT INTO dsa_kv (k, v, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(k) DO UPDATE SET v = excluded.v, updated_at = excluded.updated_at`
      )
      .run(key, JSON.stringify(value), Date.now());
  },
  deleteKv(key: string) {
    getDb().prepare(`DELETE FROM dsa_kv WHERE k = ?`).run(key);
  },

  /* ── runs ── */
  startRun(trigger: string): number {
    const r = getDb()
      .prepare(`INSERT INTO dsa_sync_runs (started_at, trigger) VALUES (?, ?)`)
      .run(Date.now(), trigger);
    return Number(r.lastInsertRowid);
  },
  finishRun(
    id: number,
    f: { ok: boolean; datesScanned: number; newSubmissions: number; errorKind?: string | null; error?: string | null }
  ) {
    getDb()
      .prepare(
        `UPDATE dsa_sync_runs SET finished_at = ?, ok = ?, dates_scanned = ?, new_submissions = ?, error_kind = ?, error = ?
          WHERE id = ?`
      )
      .run(Date.now(), f.ok ? 1 : 0, f.datesScanned, f.newSubmissions, f.errorKind ?? null, f.error ?? null, id);
    // keep the table small
    getDb().prepare(`DELETE FROM dsa_sync_runs WHERE id < ?`).run(id - 500);
  },
  recentRuns(limit = 20): SyncRun[] {
    const rows = getDb()
      .prepare(
        `SELECT id, started_at AS startedAt, finished_at AS finishedAt, ok, trigger,
                dates_scanned AS datesScanned, new_submissions AS newSubmissions,
                error_kind AS errorKind, error
           FROM dsa_sync_runs ORDER BY id DESC LIMIT ?`
      )
      .all(limit) as (Omit<SyncRun, "ok"> & { ok: number })[];
    return rows.map((r) => ({ ...r, ok: !!r.ok }));
  },
};
