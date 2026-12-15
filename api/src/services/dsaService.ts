import { config } from "../config";
import { createLogger } from "../utils/logger";
import { dsaRepository, SubmissionRow } from "../repositories/dsaRepository";
import { getCatalog, refreshCatalog } from "./catalogService";
import { classifyCredential, CredentialKind, NeetcodeError, NeetcodeSession, RemoteSubmission } from "./neetcodeClient";

const log = createLogger("dsa");

export type HealthStatus = "unset" | "healthy" | "invalidated" | "error";

interface StoredCredential {
  kind: CredentialKind;
  value: string;
  savedAt: number;
}

interface HealthSnapshot {
  status: HealthStatus;
  checkedAt: number | null;
  lastOkAt: number | null;
  invalidatedAt: number | null;
  error: string | null;
}

const EMPTY_HEALTH: HealthSnapshot = { status: "unset", checkedAt: null, lastOkAt: null, invalidatedAt: null, error: null };

const mask = (v: string) => (v.length <= 14 ? "••••" : `${v.slice(0, 6)}…${v.slice(-4)}`);

const dayOf = (iso: string) => iso.slice(0, 10);

function toRow(s: RemoteSubmission): SubmissionRow | null {
  const ts = Date.parse(s.timestamp);
  if (!s.problemId || !Number.isFinite(ts)) return null;
  const secs = s.time == null ? NaN : Number(s.time);
  return {
    id: `${ts}:${s.problemId}:${s.v2SubmissionIndex ?? 0}`,
    problemId: s.problemId,
    problemName: s.problemName ?? null,
    difficulty: s.difficulty ?? null,
    language: s.language ?? null,
    status: s.status || "Unknown",
    ts,
    runtimeMs: Number.isFinite(secs) ? Math.round(secs * 1000) : null,
    memoryKb: typeof s.memory === "number" ? s.memory : null,
    dayUtc: dayOf(new Date(ts).toISOString()),
  };
}

async function pool<T>(items: T[], n: number, fn: (x: T) => Promise<void>) {
  let i = 0;
  const workers = Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) await fn(items[i++]);
  });
  await Promise.all(workers);
}

export interface SyncResult {
  ok: boolean;
  datesScanned: number;
  newSubmissions: number;
  errorKind?: string;
  error?: string;
  skipped?: string;
}

let running: Promise<SyncResult> | null = null;
let timer: NodeJS.Timeout | null = null;

export const dsaService = {
  /* ───────── credential ───────── */
  saveCredential(raw: string): { kind: CredentialKind; masked: string } {
    const { kind, value } = classifyCredential(raw);
    if (value.length < 20) throw new Error("that doesn't look like a token");
    dsaRepository.setKv("credential", { kind, value, savedAt: Date.now() } satisfies StoredCredential);
    dsaRepository.setKv("health", { ...EMPTY_HEALTH, status: "unset" });
    return { kind, masked: mask(value) };
  },

  clearCredential() {
    dsaRepository.deleteKv("credential");
    dsaRepository.setKv("health", EMPTY_HEALTH);
  },

  credential(): StoredCredential | null {
    return dsaRepository.getKv<StoredCredential>("credential");
  },

  health(): HealthSnapshot {
    return dsaRepository.getKv<HealthSnapshot>("health") ?? EMPTY_HEALTH;
  },

  setHealth(patch: Partial<HealthSnapshot>) {
    dsaRepository.setKv("health", { ...this.health(), ...patch });
  },

  /** Records the outcome of any call to NeetCode in the health snapshot. */
  markOk() {
    const now = Date.now();
    this.setHealth({ status: "healthy", checkedAt: now, lastOkAt: now, invalidatedAt: null, error: null });
  },
  markFailure(e: unknown) {
    const now = Date.now();
    if (e instanceof NeetcodeError && e.kind === "auth") {
      const h = this.health();
      this.setHealth({ status: "invalidated", checkedAt: now, invalidatedAt: h.invalidatedAt ?? now, error: e.message });
    } else {
      // transient (network / 5xx) — don't claim the token is dead
      this.setHealth({ status: this.health().status === "invalidated" ? "invalidated" : "error", checkedAt: now, error: (e as Error).message });
    }
  },

  session(): NeetcodeSession | null {
    const c = this.credential();
    return c ? new NeetcodeSession(c.kind, c.value) : null;
  },

  persistRotation(s: NeetcodeSession) {
    const rotated = s.rotatedRefreshToken();
    const c = this.credential();
    if (rotated && c) dsaRepository.setKv("credential", { ...c, value: rotated });
  },

  /** Cheap live probe: does the stored credential still work? */
  async checkHealth(): Promise<HealthSnapshot> {
    const s = this.session();
    if (!s) {
      this.setHealth({ ...EMPTY_HEALTH });
      return this.health();
    }
    try {
      await s.activityByDate();
      this.persistRotation(s);
      this.markOk();
    } catch (e) {
      this.markFailure(e);
    }
    return this.health();
  },

  /* ───────── sync ───────── */
  sync(trigger: "schedule" | "manual" | "save", opts: { full?: boolean } = {}): Promise<SyncResult> {
    if (running) return running;
    running = this.doSync(trigger, !!opts.full).finally(() => {
      running = null;
    });
    return running;
  },

  isSyncing() {
    return !!running;
  },

  async doSync(trigger: string, full: boolean): Promise<SyncResult> {
    const s = this.session();
    if (!s) return { ok: false, datesScanned: 0, newSubmissions: 0, skipped: "no credential" };

    const runId = dsaRepository.startRun(trigger);
    let datesScanned = 0;
    let added = 0;
    try {
      if (full) dsaRepository.clearScannedDays();
      const heat = await s.activityByDate();
      const scanned = dsaRepository.scannedDays();
      const today = new Date().toISOString().slice(0, 10);
      const yday = new Date(Date.now() - 86400_000).toISOString().slice(0, 10);

      const todo = Object.entries(heat)
        .filter(([day, c]) => day === today || day === yday || scanned[day] !== c)
        .map(([day, c]) => ({ day, c }))
        .sort((a, b) => (a.day < b.day ? 1 : -1)) // newest first so fresh data lands early
        .slice(0, 800);

      let failure: unknown = null;
      await pool(todo, 3, async ({ day, c }) => {
        if (failure) return;
        try {
          const d = await s.dailyActivity(day);
          const rows = d.submissions.map(toRow).filter((r): r is SubmissionRow => !!r);
          added += dsaRepository.insertMany(rows);
          // remember the heat-map count we scanned against; a later change re-triggers this day
          dsaRepository.markDayScanned(day, c);
          datesScanned++;
        } catch (e) {
          failure = failure ?? e;
        }
      });
      if (failure) throw failure;

      this.persistRotation(s);
      this.markOk();
      dsaRepository.finishRun(runId, { ok: true, datesScanned, newSubmissions: added });
      if (added) log.info(`sync(${trigger}): +${added} submissions across ${datesScanned} day(s)`);
      return { ok: true, datesScanned, newSubmissions: added };
    } catch (e) {
      this.markFailure(e);
      const kind = e instanceof NeetcodeError ? e.kind : "api";
      dsaRepository.finishRun(runId, { ok: false, datesScanned, newSubmissions: added, errorKind: kind, error: (e as Error).message });
      log.warn(`sync(${trigger}) failed [${kind}]: ${(e as Error).message}`);
      return { ok: false, datesScanned, newSubmissions: added, errorKind: kind, error: (e as Error).message };
    }
  },

  /* ───────── scheduler ───────── */
  start() {
    if (!config.neetcode.syncEnabled || timer) return;
    const every = config.neetcode.syncIntervalMin * 60_000;
    const tick = () => {
      const c = this.credential();
      // An invalidated credential is not retried until a new one is saved from /admin.
      if (!c || this.health().status === "invalidated") return;
      void this.sync("schedule");
    };
    timer = setInterval(tick, every);
    timer.unref();
    setTimeout(tick, 5_000).unref();
    log.info(`auto-sync every ${config.neetcode.syncIntervalMin} min`);
  },

  stop() {
    if (timer) clearInterval(timer);
    timer = null;
  },

  /* ───────── read models ───────── */
  adminStatus() {
    const c = this.credential();
    const stats = dsaRepository.stats();
    return {
      configured: !!c,
      credentialKind: c?.kind ?? null,
      credentialMasked: c ? mask(c.value) : null,
      credentialSavedAt: c?.savedAt ?? null,
      health: this.health(),
      syncing: this.isSyncing(),
      intervalMin: config.neetcode.syncIntervalMin,
      autoSync: config.neetcode.syncEnabled,
      totalSubmissions: stats.total,
      lastSubmissionAt: stats.lastTs,
      catalogSize: Object.keys(getCatalog().problems).length,
      catalogGeneratedAt: getCatalog().generatedAt,
      runs: dsaRepository.recentRuns(12),
    };
  },

  /** Everything the public /dsa page needs; the browser does the IST bucketing. */
  publicData() {
    const cat = getCatalog().problems;
    const nc250 = Object.values(cat)
      .filter((p) => p.nc250)
      .map((p) => ({ id: p.id, n: p.name, lc: p.lc, d: p.difficulty[0], p: p.pattern, c150: p.nc150, s: p.lcSlug }));
    const inList = new Set(nc250.map((p) => p.id));
    const all = dsaRepository.all();
    const subs = all
      .filter((s) => inList.has(s.problemId))
      .map((s) => [s.ts, s.problemId, s.status === "Accepted" ? 1 : 0, s.language ?? "", s.runtimeMs ?? 0, s.status]);
    const h = this.health();
    return {
      generatedAt: Date.now(),
      problems: nc250,
      submissions: subs,
      otherSubmissions: all.length - subs.length,
      lastSyncAt: h.lastOkAt,
      stale: h.status === "invalidated" || h.status === "error",
      syncing: this.isSyncing(),
    };
  },

  async refreshCatalog() {
    const c = await refreshCatalog();
    return { problems: Object.keys(c.problems).length, generatedAt: c.generatedAt };
  },
};
