"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { API_BASE } from "@/lib/api";
import { usePresence } from "@/lib/mythic/presence";
import {
  DAY_MS,
  DsaData,
  DsaProblem,
  DsaSub,
  addDays,
  ago,
  fmtClock,
  fmtDay,
  fmtDayLong,
  fmtDur,
  fmtStamp,
  hourLabel,
  istDayKey,
  istDayStart,
  istHour,
  lastDays,
  lcUrl,
} from "@/lib/dsa";

const LIME = "#ccff3d";
const PINK = "#ff5c7c";
const VIOLET = "#7c5cff";
const AMBER = "#fbbf24";
const ORANGE = "#fb923c";
/** Linear blend of two #rrggbb colours; t=0 gives a, t=1 gives b. */
function mixHex(a: string, b: string, t: number) {
  const k = Math.max(0, Math.min(1, t));
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * k).toString(16).padStart(2, "0")).join("")}`;
}
const FAINT = "#54545c";
const MUTED = "#8a8a93";
const DIFF_COLOR: Record<string, string> = { E: "#4ade80", M: AMBER, H: PINK };
const DIFF_NAME: Record<string, string> = { E: "Easy", M: "Medium", H: "Hard" };
const MONO = "var(--font-mono), ui-monospace, monospace";
/** A gap longer than this between submissions is a break; shorter gaps are time spent on the next question. */
const SESSION_GAP = 90 * 60_000;
/** Estimated solve times are your measured medians, kept within this range. */
const EST_MIN = 20 * 60_000;
const EST_MAX = 45 * 60_000;
/** Most time one question can take; a longer gap before a question means you took a break. */
const MAX_Q: Diff = { E: 30 * 60_000, M: 60 * 60_000, H: Infinity };
/** Used until there are enough measured solves of a difficulty. */
const EST_DEFAULT: Diff = { E: 20 * 60_000, M: 30 * 60_000, H: 45 * 60_000 };

function median(xs: number[]): number {
  if (!xs.length) return 0;
  const a = [...xs].sort((x, y) => x - y);
  return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2;
}

type Diff = { E: number; M: number; H: number };

/* ───────────────────────── derived model ───────────────────────── */

interface Session {
  firstId: string;
  firstTs: number;
  start: number;
  end: number;
  subs: number;
  solved: Set<string>;
}

interface Model {
  subs: DsaSub[]; // newest first
  byId: Map<string, DsaProblem>;
  firstSolve: Map<string, number>; // problemId → ts of first accepted
  triesToSolve: Map<string, number>; // problemId → submissions up to and including first accept
  solveTime: Map<string, number>; // problemId → approx ms spent before its first accept
  measured: Set<string>; // solveTime came from real gaps (not the first question of a session)
  est: Diff; // estimated ms per question by difficulty, from measured solves, clamped 20–45 min
  perDay: Map<string, { attempts: number; accepted: number; solved: Set<string> }>;
  sessions: Session[]; // oldest first
  streak: { current: number; best: number };
}

function buildModel(d: DsaData): Model {
  const byId = new Map(d.problems.map((p) => [p.id, p]));
  const subs = [...d.submissions].sort((a, b) => b[0] - a[0]);
  const firstSolve = new Map<string, number>();
  const tries = new Map<string, number>();
  const triesToSolve = new Map<string, number>();
  const perDay: Model["perDay"] = new Map();
  const sessions: Session[] = [];
  const solveTime = new Map<string, number>();
  const measured = new Set<string>();
  const pending: { id: string; ac: number; sessFirst: number }[] = [];
  // A question's clock starts when the previous question's last submission lands. The first
  // question of a session has no start, so it gets an estimate from your stats (below).
  let qStart: number | null = null;
  let sessFirst = 0;
  let runFirst = 0; // first submission of the current question run
  let prevId = "";
  let prevTs = -Infinity;
  for (let i = subs.length - 1; i >= 0; i--) {
    const [ts, id, ok] = subs[i];
    const cap = MAX_Q[byId.get(id)?.d ?? "M"];
    // a long gap is a break — always over 90 min, or over the question's cap (30 min Easy, 60 min Medium)
    const newSession = ts - prevTs > SESSION_GAP || (id !== prevId && ts - prevTs > cap);
    if (newSession) {
      qStart = null;
      sessFirst = ts;
      runFirst = ts;
    } else if (id !== prevId) {
      qStart = prevTs;
      runFirst = ts;
    }
    prevId = id;
    prevTs = ts;
    if (ok && !firstSolve.has(id)) {
      // time = thinking before the first submission (capped) + the whole span of attempts,
      // since failed submissions mean you were still working on it
      if (qStart == null) pending.push({ id, ac: ts, sessFirst: runFirst });
      else {
        solveTime.set(id, Math.min(cap, runFirst - qStart) + (ts - runFirst));
        measured.add(id);
      }
    }
    if (!firstSolve.has(id)) {
      const n = (tries.get(id) ?? 0) + 1;
      tries.set(id, n);
      if (ok) {
        firstSolve.set(id, ts);
        triesToSolve.set(id, n);
      }
    }
    const k = istDayKey(ts);
    let row = perDay.get(k);
    if (!row) perDay.set(k, (row = { attempts: 0, accepted: 0, solved: new Set() }));
    row.attempts++;
    if (ok) {
      row.accepted++;
      row.solved.add(id);
    }
    const last = sessions[sessions.length - 1];
    if (last && !newSession) {
      last.end = ts;
      last.subs++;
      if (ok) last.solved.add(id);
    } else {
      sessions.push({ firstId: id, firstTs: ts, start: ts, end: ts, subs: 1, solved: new Set(ok ? [id] : []) });
    }
  }
  // per-difficulty estimate = your median measured time, kept within 20–45 min
  const est = { ...EST_DEFAULT };
  for (const k of ["E", "M", "H"] as const) {
    const xs = [...measured].filter((id) => byId.get(id)?.d === k).map((id) => solveTime.get(id)!);
    if (xs.length >= 3) est[k] = Math.min(EST_MAX, Math.max(EST_MIN, median(xs)));
    est[k] = Math.min(est[k], MAX_Q[k]);
  }
  const estOf = (id: string) => est[byId.get(id)?.d ?? "M"];
  for (const p of pending) solveTime.set(p.id, estOf(p.id) + (p.ac - p.sessFirst));
  for (const s of sessions) s.start = s.firstTs - estOf(s.firstId);

  const days = [...perDay.keys()].sort();
  let best = 0;
  let run = 0;
  let prev = "";
  for (const k of days) {
    run = prev && addDays(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  const today = istDayKey(Date.now());
  let current = 0;
  let cursor = perDay.has(today) ? today : addDays(today, -1);
  while (perDay.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }
  return { subs, byId, firstSolve, triesToSolve, solveTime, measured, est, perDay, sessions, streak: { current, best } };
}

function diffCounts(m: Model, ids: Iterable<string>): Diff {
  const c = { E: 0, M: 0, H: 0 };
  for (const id of ids) {
    const d = m.byId.get(id)?.d;
    if (d) c[d]++;
  }
  return c;
}

function windowStats(m: Model, ms: number, now: number) {
  const from = now - ms;
  let attempts = 0;
  let accepted = 0;
  const solved = new Set<string>();
  for (const [ts, id, ok] of m.subs) {
    if (ts < from) break;
    attempts++;
    if (ok) {
      accepted++;
      solved.add(id);
    }
  }
  let firsts = 0;
  for (const ts of m.firstSolve.values()) if (ts >= from) firsts++;
  return { attempts, accepted, solved: solved.size, firsts, diff: diffCounts(m, solved) };
}

/** Width of an element, tracked live — lets SVG charts draw in real pixels so text stays readable on phones. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver((entries) => setW(Math.floor(entries[0].contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/* ───────────────────────── page ───────────────────────── */

export default function DsaView({ refCode }: { refCode?: string }) {
  // same live connection as the home page: records the visit, links the identity graph, shows as Live in /admin
  usePresence();
  const [data, setData] = useState<DsaData | null>(null);
  const [err, setErr] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch(`${API_BASE}/api/dsa/data`, { cache: "no-store" });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = (await r.json()) as DsaData;
        if (alive) {
          setData(j);
          setErr("");
        }
      } catch (e) {
        if (alive) setErr((e as Error).message);
      }
    };
    load();
    const a = setInterval(load, 60_000);
    const b = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      alive = false;
      clearInterval(a);
      clearInterval(b);
    };
  }, []);

  // Report one view per tab. A share link (?r=code) is remembered on this device, so later
  // visits without the code are still attributed. The site owner (signed in to /admin) isn't counted.
  useEffect(() => {
    try {
      if (localStorage.getItem("admin_token")) return;
      const fromUrl = refCode || new URLSearchParams(location.search).get("r");
      if (fromUrl) localStorage.setItem("dsa_ref", fromUrl);
      const code = fromUrl || localStorage.getItem("dsa_ref") || undefined;
      const seenKey = `dsa_viewed:${code ?? ""}`;
      if (sessionStorage.getItem(seenKey)) return;
      let visitor = localStorage.getItem("dsa_vid");
      if (!visitor) {
        visitor = Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem("dsa_vid", visitor);
      }
      sessionStorage.setItem(seenKey, "1");
      fetch(`${API_BASE}/api/dsa/view`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, visitor }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* storage blocked — skip */
    }
  }, [refCode]);

  // Track the 150 list first; once all 150 have an accepted solution, switch to the full 250.
  const scoped = useMemo(() => {
    if (!data) return null;
    const accepted = new Set(data.submissions.filter((s) => s[2] === 1).map((s) => s[1]));
    const core = data.problems.filter((p) => p.c150);
    const done150 = core.length > 0 && core.every((p) => accepted.has(p.id));
    const list = done150 ? data.problems : core;
    const ids = new Set(list.map((p) => p.id));
    const subs = data.submissions.filter((s) => ids.has(s[1]));
    return {
      ...data,
      problems: list,
      submissions: subs,
      otherSubmissions: data.otherSubmissions + data.submissions.length - subs.length,
    } as DsaData;
  }, [data]);
  const model = useMemo(() => (scoped ? buildModel(scoped) : null), [scoped]);

  return (
    <main className="mx-auto max-w-[1180px] px-4 pb-24 pt-6 font-body sm:px-8 sm:pt-8">
      <Header data={data} m={model} now={now} />
      {!data && !err && <Skeleton />}
      {err && !data && (
        <div className="mt-10 rounded-xl border border-white/[0.06] bg-surface p-6 text-sm text-muted">
          Couldn’t reach the API ({err}).
        </div>
      )}
      {scoped && model && <Dashboard data={scoped} m={model} now={now} />}
    </main>
  );
}

function Header({ data, m, now }: { data: DsaData | null; m: Model | null; now: number }) {
  const synced = data?.lastSyncAt ?? null;
  const lastSub = m?.subs[0]?.[0] ?? null;
  const live = m && m.sessions.length ? m.sessions[m.sessions.length - 1] : null;
  const inSession = live && now - live.end < SESSION_GAP;
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <Link href="/" className="font-mono text-[11px] uppercase tracking-[0.2em] text-faint hover:text-accent">
          ← uday ps
        </Link>
        <h1 className="mt-2 font-display text-[44px] font-semibold leading-none tracking-tight sm:mt-3 sm:text-6xl">
          DSA <span className="text-accent">log</span>
        </h1>
      </div>
      <div className="flex flex-wrap gap-2 sm:flex-col sm:items-end">
        {lastSub != null && (
          <div className="flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1.5 font-mono text-[11px] text-accent">
            {inSession && (
              <>
                <span className="h-1.5 w-1.5 animate-pulse2 rounded-full bg-accent" />
                session {fmtDur(now - live!.start)}
                <span className="text-accent/60">·</span>
              </>
            )}
            last submission {ago(lastSub, now)}
            <span className="hidden text-accent/60 sm:inline">·</span>
            <span className="hidden sm:inline" suppressHydrationWarning>
              {fmtClock(lastSub)}
            </span>
          </div>
        )}
        <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-surface px-3 py-1.5 font-mono text-[11px] text-muted">
          <span className={`h-1.5 w-1.5 rounded-full ${data?.stale ? "bg-accent3" : "bg-accent"}`} />
          {data
            ? data.stale
              ? `sync paused · ${synced ? ago(synced, now) : "never"}`
              : synced
              ? `synced ${ago(synced, now)}`
              : "waiting for first sync"
            : "loading…"}
          <span className="text-faint">·</span>
          <span suppressHydrationWarning>{fmtClock(now)} IST</span>
        </div>
      </div>
    </header>
  );
}

function Skeleton() {
  return (
    <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className={`animate-pulse rounded-2xl bg-surface ${i < 4 ? "h-32" : "col-span-2 h-48 lg:col-span-4"}`} />
      ))}
    </div>
  );
}

/* ───────────────────────── dashboard ───────────────────────── */

function Dashboard({ data, m, now }: { data: DsaData; m: Model; now: number }) {
  if (!data.submissions.length) {
    return (
      <div className="mt-10 rounded-2xl border border-white/[0.06] bg-surface p-10 text-center">
        <div className="font-display text-xl">No submissions yet</div>
        <p className="mt-2 text-sm text-muted">
          {data.lastSyncAt ? "Nothing logged yet." : "The first sync hasn’t run yet — check back in a few minutes."}
        </p>
      </div>
    );
  }
  const today = m.perDay.get(istDayKey(now));
  const wins = [
    { label: "Last 24h", ...windowStats(m, DAY_MS, now) },
    { label: "Last 7 days", ...windowStats(m, 7 * DAY_MS, now) },
    { label: "Last 30 days", ...windowStats(m, 30 * DAY_MS, now) },
    { label: "All time", ...windowStats(m, 1e13, now) },
  ];

  return (
    <div className="mt-6 space-y-3 sm:mt-8 sm:space-y-4">
      <section className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {wins.map((w, i) => (
          <StatCard key={w.label} {...w} highlight={i === 0} />
        ))}
      </section>

      <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <MiniStat label="Today" value={today?.solved.size ?? 0} unit="solved" sub={`${today?.attempts ?? 0} subs`} />
        <MiniStat label="Streak" value={m.streak.current} unit={m.streak.current === 1 ? "day" : "days"} sub="current" />
        <MiniStat label="Best" value={m.streak.best} unit="days" sub={`${m.perDay.size} active days`} />
      </section>

      <Challenge m={m} now={now} />
      <Last24h m={m} now={now} />
      <Sessions m={m} now={now} />
      <PerDay m={m} now={now} />
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-2">
        <Cumulative m={m} now={now} />
        <Attempts m={m} />
      </div>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Calendar m={m} now={now} />
        <HourOfDay m={m} />
      </div>
      <Progress data={data} m={m} />
      <Remaining data={data} m={m} now={now} />
      <Recent m={m} />
      <footer className="pt-4 text-center font-mono text-[11px] text-faint">
        {data.submissions.length} submissions · {m.firstSolve.size}/{data.problems.length} problems solved
      </footer>
    </div>
  );
}

/* ───────────────────────── building blocks ───────────────────────── */

function Card({ title, aside, children, className = "" }: { title: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-white/[0.06] bg-surface p-4 sm:p-6 ${className}`}>
      <div className="mb-4 flex min-h-[20px] flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{title}</h2>
        <div className="min-w-0 font-mono text-[11px] text-muted">{aside}</div>
      </div>
      {children}
    </section>
  );
}

function DiffRow({ c, className = "mt-3" }: { c: Diff; className?: string }) {
  return (
    <div className={`flex flex-wrap gap-1 font-mono text-[10px] sm:gap-1.5 sm:text-[11px] ${className}`}>
      {(["E", "M", "H"] as const).map((k) => (
        <span key={k} className="rounded-md px-1.5 py-0.5 sm:px-2" style={{ color: DIFF_COLOR[k], background: `${DIFF_COLOR[k]}1a` }}>
          <span className="sm:hidden">{k}</span>
          <span className="hidden sm:inline">{DIFF_NAME[k]}</span> {c[k]}
        </span>
      ))}
    </div>
  );
}

function StatCard({ label, solved, attempts, accepted, firsts, diff, highlight }: { label: string; solved: number; attempts: number; accepted: number; firsts: number; diff: Diff; highlight?: boolean }) {
  const rate = attempts ? Math.round((accepted / attempts) * 100) : 0;
  return (
    <div className={`relative overflow-hidden rounded-2xl border bg-surface p-4 sm:p-5 ${highlight ? "border-accent/25" : "border-white/[0.06]"}`}>
      {highlight && <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-accent/10 blur-2xl" />}
      <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted sm:text-[11px]">{label}</div>
      <div className="mt-2 flex items-baseline gap-1.5 sm:mt-3 sm:gap-2">
        <span className="font-display text-[34px] font-semibold leading-none tabular-nums sm:text-4xl" style={{ color: highlight ? LIME : undefined }}>
          {solved}
        </span>
        <span className="text-[11px] text-muted sm:text-xs">solved</span>
      </div>
      <DiffRow c={diff} />
      <div className="mt-3 space-y-0.5 font-mono text-[10px] text-faint sm:text-[11px]">
        <div>
          {attempts} subs · <span className="text-muted">{rate}% AC</span>
        </div>
        <div>
          <span style={{ color: LIME }}>{firsts}</span> first-time
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, unit, sub }: { label: string; value: number; unit: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-surface px-3.5 py-3 sm:flex sm:items-center sm:justify-between sm:px-5 sm:py-4">
      <div>
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted sm:text-[11px]">{label}</div>
        <div className="mt-0.5 hidden font-mono text-[11px] text-faint sm:block">{sub}</div>
      </div>
      <div className="mt-1 sm:mt-0 sm:text-right">
        <span className="font-display text-2xl font-semibold tabular-nums sm:text-3xl">{value}</span>
        <span className="ml-1 text-[11px] text-muted sm:ml-1.5 sm:text-xs">{unit}</span>
      </div>
    </div>
  );
}

function Legend({ items }: { items: { c: string; t: string; dash?: boolean }[] }) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-muted">
      {items.map((i) => (
        <span key={i.t} className="flex items-center gap-1.5">
          {i.dash ? (
            <i className="inline-block w-3 border-t border-dashed" style={{ borderColor: i.c }} />
          ) : (
            <i className="inline-block h-2 w-2 rounded-sm" style={{ background: i.c }} />
          )}
          {i.t}
        </span>
      ))}
    </div>
  );
}

function BigNum({ value, label, color, size = "lg" }: { value: React.ReactNode; label: string; color?: string; size?: "xl" | "lg" }) {
  return (
    <div>
      <div
        className={`font-display font-semibold leading-none tabular-nums ${size === "xl" ? "text-5xl sm:text-6xl" : "text-3xl sm:text-4xl"}`}
        style={{ color }}
      >
        {value}
      </div>
      <div className="mt-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted sm:text-[11px]">{label}</div>
    </div>
  );
}

function Bar({ frac, color, h = "h-1.5" }: { frac: number; color: string; h?: string }) {
  return (
    <div className={`${h} overflow-hidden rounded-full bg-white/[0.07]`}>
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(frac * 100, frac > 0 ? 3 : 0)}%`, background: color }} />
    </div>
  );
}

function Seg({ options, value, onChange }: { options: { v: number | string; l: string }[]; value: number | string; onChange: (v: never) => void }) {
  return (
    <div className="flex gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
      {options.map((o) => (
        <button
          key={o.v}
          onClick={() => onChange(o.v as never)}
          className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${value === o.v ? "bg-accent text-black" : "text-muted hover:text-text"}`}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}

/* ───────────────────────── Dec 15–31 challenge ───────────────────────── */

const CH_START = "2026-12-15";
const CH_END = "2026-12-31";
const CH_FIRST_DAY = 20; // day 1 target
const CH_DAILY = 11; // every later day
const CH_TOTAL = 200; // overall goal, Easy excluded

function Challenge({ m, now }: { m: Model; now: number }) {
  const today = istDayKey(now);
  const days: string[] = [];
  for (let k = CH_START; k <= CH_END; k = addDays(k, 1)) days.push(k);

  // Easy excluded; a question counts on the IST day of its first-ever accepted solve, if inside the challenge.
  const done = new Map<string, number>();
  for (const [id, ts] of m.firstSolve) {
    const p = m.byId.get(id);
    if (!p || p.d === "E") continue;
    const k = istDayKey(ts);
    if (k >= CH_START && k <= CH_END) done.set(k, (done.get(k) ?? 0) + 1);
  }
  // 20 + 11/day leaves 4 short of 200 over 17 days, so the final day carries the remainder.
  const target = (i: number) => (i === 0 ? CH_FIRST_DAY : i === days.length - 1 ? CH_TOTAL - CH_FIRST_DAY - CH_DAILY * (days.length - 2) : CH_DAILY);

  let cumDone = 0;
  let cumTarget = 0;
  let runT = 0;
  let runD = 0;
  const rows = days.map((k, i) => {
    const d = done.get(k) ?? 0;
    const t = target(i);
    const past = k <= today;
    runT += t;
    if (past) {
      runD += d;
      cumDone += d;
      cumTarget += t;
    }
    return { k, i, d, t, past, isToday: k === today, cumT: runT, cumD: past ? runD : null };
  });
  const total = [...done.values()].reduce((a, b) => a + b, 0);
  const diff = cumDone - cumTarget;
  const remainingDays = days.filter((k) => k > today).length + (today >= CH_START && today <= CH_END ? 1 : 0);
  const needPerDay = remainingDays > 0 ? Math.max(0, CH_TOTAL - total) / remainingDays : 0;
  const started = today >= CH_START;
  const ahead = diff >= 0;
  const tone = ahead ? LIME : AMBER;
  const todayRow = rows.find((r) => r.isToday);

  return (
    <Card
      title={`Challenge · ${fmtDay(CH_START)} – ${fmtDay(CH_END)} · Med + Hard`}
      aside={started ? <span style={{ color: ahead ? LIME : PINK }}>{ahead ? `+${diff} ahead of pace` : `${diff} behind pace`}</span> : "starts soon"}
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_1.15fr] lg:gap-8">
        <div>
          <div className="flex items-end justify-between gap-4">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-6xl font-semibold leading-none tabular-nums" style={{ color: LIME }}>
                {total}
              </span>
              <span className="font-mono text-sm text-muted">/ {CH_TOTAL}</span>
            </div>
            {todayRow && (
              <div className="text-right">
                <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">today</div>
                <div className="font-display text-2xl font-semibold tabular-nums">
                  <span style={{ color: todayRow.d >= todayRow.t ? LIME : AMBER }}>{todayRow.d}</span>
                  <span className="text-base text-muted"> / {todayRow.t}</span>
                </div>
              </div>
            )}
          </div>

          <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-white/[0.07]">
            <div className="absolute inset-y-0 left-0 rounded-full bg-white/25" style={{ width: `${Math.min(100, (cumTarget / CH_TOTAL) * 100)}%` }} />
            <div className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700" style={{ width: `${Math.min(100, (total / CH_TOTAL) * 100)}%`, background: tone }} />
            <div className="absolute inset-y-0 w-0.5 bg-white" style={{ left: `calc(${Math.min(100, (cumTarget / CH_TOTAL) * 100)}% - 1px)` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px]">
            <span style={{ color: tone }}>■ actual {total}</span>
            <span className="text-text/80">▮ expected {cumTarget}</span>
            <span className="text-muted">goal {CH_TOTAL}</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Pill k="pace" v={ahead ? `+${diff}` : String(diff)} c={ahead ? LIME : PINK} />
            <Pill k="need / day" v={total >= CH_TOTAL ? "done 🎯" : needPerDay.toFixed(1)} />
            <Pill k="days left" v={String(remainingDays)} />
          </div>
        </div>
        <BurnUp rows={rows} />
      </div>

      <div className="mt-5 grid grid-cols-4 gap-1.5 sm:grid-cols-6 sm:gap-2 md:grid-cols-9">
        {rows.map((r) => {
          const delta = r.d - r.t;
          // full = lime, partial = orange shading toward lime as more get done, none = pink (amber today)
          const color = !r.past ? FAINT : delta >= 0 ? LIME : r.d > 0 ? mixHex(ORANGE, LIME, r.d / r.t) : r.isToday ? AMBER : PINK;
          return (
            <div
              key={r.k}
              className="rounded-xl border bg-white/[0.02] p-2 sm:p-2.5"
              style={{ borderColor: r.isToday ? LIME : "rgba(255,255,255,0.06)", opacity: r.past ? 1 : 0.45 }}
            >
              <div className="flex items-center justify-between font-mono text-[10px] text-muted">
                <span>{fmtDay(r.k)}</span>
                {r.isToday && <span className="hidden sm:inline" style={{ color: LIME }}>today</span>}
              </div>
              <div className="mt-1 flex items-baseline gap-0.5 sm:mt-1.5 sm:gap-1">
                <span className="font-display text-xl font-semibold tabular-nums sm:text-2xl" style={{ color: r.past ? color : undefined }}>
                  {r.past ? r.d : "–"}
                </span>
                <span className="font-mono text-[10px] text-muted sm:text-[11px]">/{r.t}</span>
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.07] sm:mt-2">
                <div className="h-full rounded-full" style={{ width: `${Math.min(100, (r.d / r.t) * 100)}%`, background: color }} />
              </div>
              <div className="mt-1 font-mono text-[10px] sm:mt-1.5" style={{ color }}>
                {!r.past ? (
                  <span className="hidden sm:inline">upcoming</span>
                ) : delta === 0 ? (
                  "✓ on target"
                ) : delta > 0 ? (
                  `+${delta}`
                ) : (
                  <>
                    {delta}
                    <span className="hidden sm:inline"> {r.isToday ? "to go" : "under"}</span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function Pill({ k, v, c }: { k: string; v: string; c?: string }) {
  return (
    <div className="rounded-xl bg-white/[0.04] px-3 py-2">
      <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{k}</div>
      <div className="mt-0.5 font-display text-lg font-semibold tabular-nums" style={{ color: c }}>
        {v}
      </div>
    </div>
  );
}

/** Cumulative actual vs. expected over the challenge window. */
function BurnUp({ rows }: { rows: { k: string; cumT: number; cumD: number | null; isToday: boolean }[] }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const H = 190;
  const pl = 30;
  const pr = 8;
  const pt = 10;
  const pb = 22;
  const iw = Math.max(10, w - pl - pr);
  const ih = H - pt - pb;
  const max = Math.max(CH_TOTAL, ...rows.map((r) => r.cumD ?? 0));
  const x = (i: number) => pl + (rows.length > 1 ? (i / (rows.length - 1)) * iw : 0);
  const y = (v: number) => pt + ih - (v / max) * ih;
  const exp = rows.map((r, i) => `${x(i)},${y(r.cumT)}`).join(" ");
  const actRows = rows.map((r, i) => ({ i, v: r.cumD })).filter((r): r is { i: number; v: number } => r.v != null);
  const act = actRows.map((r) => `${x(r.i)},${y(r.v)}`).join(" ");
  const area = actRows.length ? `${x(actRows[0].i)},${y(0)} ${act} ${x(actRows[actRows.length - 1].i)},${y(0)}` : "";
  const step = w < 420 ? 4 : 2;
  const hr = hover != null ? rows[hover] : null;
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <Legend items={[{ c: LIME, t: "actual" }, { c: "#ffffff", t: "expected", dash: true }]} />
        <span className="font-mono text-[11px] text-muted">
          {hr ? (
            <>
              <span className="text-text">{fmtDay(hr.k)}</span> · {hr.cumD ?? "–"} / {hr.cumT}
            </>
          ) : (
            "cumulative"
          )}
        </span>
      </div>
      <div ref={ref} className="w-full">
        {w > 0 && (
          <svg width={w} height={H} className="block" onMouseLeave={() => setHover(null)}>
            <defs>
              <linearGradient id="burnFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={LIME} stopOpacity="0.28" />
                <stop offset="100%" stopColor={LIME} stopOpacity="0" />
              </linearGradient>
            </defs>
            {[0, 50, 100, 150, 200].filter((v) => v <= max).map((v) => (
              <g key={v}>
                <line x1={pl} x2={pl + iw} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.06)" />
                <text x={pl - 6} y={y(v) + 3} textAnchor="end" fontSize="10" fill={FAINT} fontFamily={MONO}>
                  {v}
                </text>
              </g>
            ))}
            <polyline points={exp} fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.5" strokeDasharray="4 4" />
            {area && <polygon points={area} fill="url(#burnFill)" />}
            {act && <polyline points={act} fill="none" stroke={LIME} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
            {actRows.map((r) => (
              <circle key={r.i} cx={x(r.i)} cy={y(r.v)} r={rows[r.i].isToday ? 4.5 : 2.5} fill={LIME} stroke={rows[r.i].isToday ? "#131318" : "none"} strokeWidth="2" />
            ))}
            {hover != null && <line x1={x(hover)} x2={x(hover)} y1={pt} y2={pt + ih} stroke="rgba(255,255,255,0.2)" />}
            {rows.map((r, i) => (
              <g key={r.k}>
                {(i % step === 0 || i === rows.length - 1) && (
                  <text x={x(i)} y={H - 6} textAnchor={i === 0 ? "start" : i === rows.length - 1 ? "end" : "middle"} fontSize="10" fill={r.isToday ? LIME : FAINT} fontFamily={MONO}>
                    {fmtDay(r.k).split(" ")[0]}
                  </text>
                )}
                <rect
                  x={x(i) - iw / (rows.length - 1) / 2}
                  y={0}
                  width={iw / (rows.length - 1)}
                  height={H}
                  fill="transparent"
                  onMouseEnter={() => setHover(i)}
                  onClick={() => setHover(i)}
                />
              </g>
            ))}
          </svg>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────── last 24h strip ───────────────────────── */

function Last24h({ m, now }: { m: Model; now: number }) {
  const from = now - DAY_MS;
  const items = m.subs.filter((s) => s[0] >= from);
  const [hover, setHover] = useState<DsaSub | null>(null);
  const [ref, w] = useWidth<HTMLDivElement>();
  const solvedMap = new Map<string, number>();
  for (const s of items) if (s[2] && !solvedMap.has(s[1])) solvedMap.set(s[1], s[0]); // subs are newest-first
  const solved = [...solvedMap.entries()].sort((a, b) => b[1] - a[1]);
  const failed = items.filter((s) => !s[2]).length;
  const labelEvery = w && w < 560 ? 6 : 3;
  const ticks: { x: number; label: string }[] = [];
  const firstTick = Math.ceil((from + 19800000) / 3600_000) * 3600_000 - 19800000;
  for (let t = firstTick; t <= now; t += 3600_000) {
    const h = istHour(t);
    ticks.push({ x: ((t - from) / DAY_MS) * 100, label: h % labelEvery === 0 ? hourLabel(h) : "" });
  }
  // nudge dots that would overlap onto stacked lanes so every submission stays visible
  const lanes: number[] = [];
  const placed = [...items]
    .reverse()
    .map((s) => {
      const px = ((s[0] - from) / DAY_MS) * (w || 1);
      let lane = 0;
      while (lanes[lane] != null && px - lanes[lane] < 13) lane++;
      lanes[lane] = px;
      return { s, lane: Math.min(lane, 3) };
    });
  const laneOff = (l: number) => (l === 0 ? 0 : l % 2 ? -Math.ceil(l / 2) * 11 : Math.ceil(l / 2) * 11);
  const diff = diffCounts(m, solvedMap.keys());

  return (
    <Card
      title="Last 24 hours · IST"
      aside={
        hover ? (
          <span>
            <span className="text-text">{fmtClock(hover[0])}</span> · {m.byId.get(hover[1])?.lc ?? "?"}. {m.byId.get(hover[1])?.n} ·{" "}
            <span style={{ color: hover[2] ? LIME : PINK }}>{hover[5]}</span>
          </span>
        ) : null
      }
    >
      <div className="mb-5 flex flex-wrap items-end gap-x-8 gap-y-4 sm:gap-x-10">
        <BigNum value={solved.length} label="questions done" color={LIME} size="xl" />
        <BigNum value={items.length} label="submissions" />
        <BigNum value={failed} label="failed" color={failed ? PINK : undefined} />
        <DiffRow c={diff} className="mb-1" />
      </div>

      <div ref={ref} className="relative h-20">
        <div className="absolute inset-x-0 top-1/2 h-px bg-white/[0.1]" />
        {ticks.map((t, i) => (
          <div key={i} className="absolute top-0 h-full" style={{ left: `${t.x}%` }}>
            <div className="absolute left-0 top-[calc(50%-4px)] h-2 w-px bg-white/15" />
            {t.label && (
              <div className="absolute left-0 top-[calc(50%+20px)] -translate-x-1/2 whitespace-nowrap font-mono text-[10px] text-muted">{t.label}</div>
            )}
          </div>
        ))}
        {placed.map(({ s, lane }, i) => (
          <button
            key={i}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(null)}
            onClick={() => setHover(s)}
            onFocus={() => setHover(s)}
            onBlur={() => setHover(null)}
            aria-label={`${fmtStamp(s[0])} ${s[5]}`}
            className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface transition-transform hover:z-10 hover:scale-150"
            style={{ left: `${((s[0] - from) / DAY_MS) * 100}%`, top: `calc(50% + ${laneOff(lane)}px)`, background: s[2] ? LIME : PINK }}
          />
        ))}
        {!items.length && <div className="absolute inset-0 grid place-items-center text-xs text-faint">nothing in the last 24 hours</div>}
      </div>
      <div className="mt-3 flex items-center justify-between font-mono text-[11px] text-muted">
        <span>24h ago</span>
        <Legend items={[{ c: LIME, t: "accepted" }, { c: PINK, t: "failed" }]} />
        <span>now</span>
      </div>

      {solved.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-4 sm:gap-2">
          {solved.map(([id, ts]) => {
            const p = m.byId.get(id);
            return (
              <a
                key={id}
                href={lcUrl(p)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex max-w-full items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs transition-colors hover:border-accent/40 hover:bg-white/[0.06]"
                title={`${p?.n} · ${fmtStamp(ts)} IST`}
              >
                <i className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: DIFF_COLOR[p?.d ?? "M"] }} />
                <span className="font-mono text-accent2">{p?.lc ?? "—"}</span>
                <span className="min-w-0 truncate text-text/90 sm:max-w-[180px]">{p?.n ?? id}</span>
                <span className="shrink-0 font-mono text-[10px] text-muted">{fmtClock(ts)}</span>
                {(m.firstSolve.get(id) ?? 0) >= from && m.solveTime.has(id) && (
                  <span className="shrink-0 font-mono text-[10px] text-accent">~{fmtDur(m.solveTime.get(id)!)}</span>
                )}
              </a>
            );
          })}
        </div>
      )}
    </Card>
  );
}

/* ───────────────────────── sessions: when I actually sat down ───────────────────────── */

function Sessions({ m, now }: { m: Model; now: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<Session | null>(null);
  // how far back the chart reaches: whole days of history since the first session (at least a week)
  const todayStart = istDayStart(lastDays(1, now)[0]);
  const maxDays = m.sessions.length ? Math.max(7, Math.ceil((todayStart - m.sessions[0].start) / DAY_MS) + 1) : 7;
  const [days, setDays] = useState(7);
  const DAYS = Math.min(days, maxDays);
  const keys = lastDays(DAYS, now).reverse(); // today first
  // index (0 = today) of every day in history that has any session time
  const activeIdx = useMemo(() => {
    const all = lastDays(maxDays, now).reverse();
    const out: number[] = [];
    all.forEach((k, i) => {
      const ds = istDayStart(k);
      if (m.sessions.some((s) => s.end >= ds && s.start < ds + DAY_MS)) out.push(i);
    });
    return out;
  }, [m.sessions, maxDays, now]);
  const shownActive = activeIdx.filter((i) => i < DAYS).length;
  const moreActive = activeIdx.length - shownActive;
  // "show earlier" reaches back to cover the next 7 days that actually have sessions
  const showEarlier = () => {
    const target = activeIdx[Math.min(activeIdx.length - 1, shownActive + 6)];
    setDays(Math.min(maxDays, Math.max(DAYS + 1, (target ?? maxDays - 1) + 1)));
  };
  const from = istDayStart(keys[keys.length - 1]);
  const recent = m.sessions.filter((s) => s.end >= from);
  const dur = (s: Session) => s.end - s.start;
  const totalTime = recent.reduce((a, s) => a + dur(s), 0);
  const longest = recent.reduce<Session | null>((b, s) => (!b || dur(s) > dur(b) ? s : b), null);
  // per-question estimates for first solves in the window
  const qTimes = [...m.solveTime.entries()]
    .filter(([id]) => m.measured.has(id) && (m.firstSolve.get(id) ?? 0) >= from)
    .map(([id, t]) => ({ id, t, d: m.byId.get(id)?.d ?? "M" }));
  const medQ = median(qTimes.map((q) => q.t));
  const byD = (["E", "M", "H"] as const).map((d) => {
    const xs = qTimes.filter((q) => q.d === d).map((q) => q.t);
    return { d, n: xs.length, med: median(xs) };
  });
  const sortedQ = [...qTimes].sort((a, b) => a.t - b.t);
  const fastest = sortedQ.slice(0, 3);
  const slowest = sortedQ.slice(-3).reverse();
  const live = m.sessions[m.sessions.length - 1];
  const inSession = live && now - live.end < SESSION_GAP;

  const labelW = 46;
  const rightW = 48;
  const tw = Math.max(10, w - labelW - rightW);
  const marks = w < 480 ? [0, 6, 12, 18] : [0, 3, 6, 9, 12, 15, 18, 21];
  const rowH = 26;
  const gapH = 22;
  // runs of 3+ empty days (never today) fold into one thin "time off" row
  type Row = { kind: "day"; k: string; r: number } | { kind: "gap"; newer: string; older: string; n: number };
  const isActive = (i: number) => activeIdx.includes(i);
  const rows: Row[] = [];
  for (let i = 0; i < keys.length; ) {
    if (i > 0 && !isActive(i)) {
      let j = i;
      while (j < keys.length && !isActive(j)) j++;
      if (j - i >= 3) {
        rows.push({ kind: "gap", newer: keys[i], older: keys[j - 1], n: j - i });
        i = j;
        continue;
      }
    }
    rows.push({ kind: "day", k: keys[i], r: i });
    i++;
  }
  const rowYs: number[] = [];
  let chartH = 18;
  for (const row of rows) {
    rowYs.push(chartH);
    chartH += row.kind === "day" ? rowH : gapH;
  }
  const offLabel = (n: number) => (n >= 60 ? `${Math.round(n / 30)} months off` : n >= 14 ? `${Math.round(n / 7)} weeks off` : `${n} days off`);

  return (
    <Card
      title={DAYS >= maxDays ? `Sessions · all ${DAYS} days · IST` : `Sessions · last ${DAYS} days · IST`}
      aside={
        hover ? (
          <span>
            <span className="text-text">
              {fmtClock(hover.start)} – {fmtClock(hover.end)}
            </span>{" "}
            · ~{fmtDur(dur(hover))} · <span style={{ color: LIME }}>{hover.solved.size} solved</span> · {hover.subs} subs
          </span>
        ) : inSession ? (
          <span style={{ color: LIME }}>● live session · {fmtDur(now - live.start)}</span>
        ) : (
          "includes start-of-session time"
        )
      }
    >
      <div className="mb-3 flex justify-end">
        <Seg
          options={[
            { v: 7, l: "7d" },
            { v: 14, l: "14d" },
            { v: 30, l: "30d" },
            { v: Infinity, l: "all" },
          ].filter((o) => o.v === Infinity || o.v === 7 || o.v < maxDays)}
          value={days >= maxDays ? Infinity : days}
          onChange={(v: number) => setDays(v)}
        />
      </div>
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Pill k="grind time (approx)" v={`~${fmtDur(totalTime)}`} c={LIME} />
        <Pill k="sessions" v={String(recent.length)} />
        <Pill k="per question (approx)" v={medQ ? `~${fmtDur(medQ)}` : "—"} c={LIME} />
        <Pill k="longest session" v={longest ? fmtDur(dur(longest)) : "—"} />
      </div>
      <div ref={ref} className="w-full">
        {w > 0 && (
          <svg width={w} height={chartH} className="block">
            {marks.map((h) => (
              <g key={h}>
                <line x1={labelW + (h / 24) * tw} x2={labelW + (h / 24) * tw} y1={14} y2={chartH} stroke="rgba(255,255,255,0.06)" />
                <text x={labelW + (h / 24) * tw} y={10} textAnchor={h === 0 ? "start" : "middle"} fontSize="10" fill={FAINT} fontFamily={MONO}>
                  {hourLabel(h)}
                </text>
              </g>
            ))}
            {rows.map((row, ri) => {
              const y = rowYs[ri];
              if (row.kind === "gap")
                return (
                  <g key={`gap-${row.newer}`}>
                    <rect x={0} y={y} width={w} height={gapH} fill="#131318" />
                    <line x1={labelW} x2={w - rightW} y1={y + gapH / 2} y2={y + gapH / 2} stroke="rgba(255,255,255,0.08)" strokeDasharray="2 4" />
                    <text x={labelW + tw / 2} y={y + gapH / 2 + 3} textAnchor="middle" fontSize="10" fill={FAINT} fontFamily={MONO} style={{ paintOrder: "stroke" }} stroke="#131318" strokeWidth={8}>
                      {offLabel(row.n)} · {fmtDay(row.older)} – {fmtDay(row.newer)}
                    </text>
                  </g>
                );
              const { k, r } = row;
              const ds = istDayStart(k);
              const de = ds + DAY_MS;
              const segs = recent.filter((s) => s.end >= ds && s.start < de);
              const dayTime = segs.reduce((a, s) => a + Math.min(s.end, de) - Math.max(s.start, ds), 0);
              return (
                <g key={k}>
                  <text x={0} y={y + rowH / 2 + 3} fontSize="10" fill={r === 0 ? LIME : MUTED} fontFamily={MONO}>
                    {r === 0 ? "today" : fmtDay(k)}
                  </text>
                  <rect x={labelW} y={y + 5} width={tw} height={rowH - 10} rx={4} fill="rgba(255,255,255,0.03)" />
                  {segs.map((s, i) => {
                    const a = Math.max(s.start, ds);
                    const b = Math.min(s.end, de);
                    const x0 = labelW + ((a - ds) / DAY_MS) * tw;
                    const bw = Math.max(4, ((b - a) / DAY_MS) * tw);
                    const intensity = Math.min(1, s.solved.size / 6);
                    return (
                      <rect
                        key={i}
                        x={x0}
                        y={y + 5}
                        width={bw}
                        height={rowH - 10}
                        rx={4}
                        fill={s.solved.size ? LIME : PINK}
                        fillOpacity={s.solved.size ? 0.35 + 0.65 * intensity : 0.5}
                        stroke={hover === s ? "#fff" : "none"}
                        onMouseEnter={() => setHover(s)}
                        onMouseLeave={() => setHover(null)}
                        onClick={() => setHover(s)}
                        className="cursor-pointer"
                      />
                    );
                  })}
                  {r === 0 && (
                    <line x1={labelW + ((now - ds) / DAY_MS) * tw} x2={labelW + ((now - ds) / DAY_MS) * tw} y1={y + 2} y2={y + rowH - 2} stroke={LIME} strokeWidth="1.5" strokeDasharray="2 2" />
                  )}
                  <text x={w} y={y + rowH / 2 + 3} textAnchor="end" fontSize="10" fill={segs.length ? MUTED : FAINT} fontFamily={MONO}>
                    {dayTime >= 60_000 ? `~${fmtDur(dayTime)}` : segs.length ? "<1m" : "—"}
                  </text>
                </g>
              );
            })}
          </svg>
        )}
        {moreActive > 0 && (
          <button
            onClick={showEarlier}
            className="mt-2 w-full rounded-lg border border-dashed border-white/10 py-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted transition-colors hover:border-accent/50 hover:text-accent"
          >
            ↓ show {Math.min(7, moreActive)} earlier active days · {moreActive} more in history
          </button>
        )}
      </div>
      {qTimes.length > 0 && (
        <div className="mt-5 grid gap-4 border-t border-white/[0.06] pt-4 md:grid-cols-3">
          <div>
            <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">approx time by difficulty (median)</div>
            <div className="space-y-1.5">
              {byD.map((r) => (
                <div key={r.d} className="flex items-center justify-between font-mono text-xs">
                  <span style={{ color: DIFF_COLOR[r.d] }}>{DIFF_NAME[r.d]}</span>
                  <span className="text-text/90">
                    {r.n ? `~${fmtDur(r.med)}` : "—"} <span className="text-faint">· {r.n} q</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
          <QList title="fastest" items={fastest} m={m} color={LIME} />
          <QList title="slowest" items={slowest} m={m} color={AMBER} />
        </div>
      )}
      <div className="mt-4 font-mono text-[10px] text-faint">
        All times are approximate · a gap over 90 min, or over 30 min before an Easy / 60 min before a Medium, counts as a break · thinking time before a first submission is capped at 30 min (Easy) / 60 min (Medium), and time between failed attempts is added on top · the first question of a session has no start time, so it gets your estimate for its difficulty (E ~{fmtDur(m.est.E)} · M ~{fmtDur(m.est.M)} · H ~{fmtDur(m.est.H)}) · a question’s time runs from the previous question’s last submission to its first accept
      </div>
    </Card>
  );
}

function QList({ title, items, m, color }: { title: string; items: { id: string; t: number }[]; m: Model; color: string }) {
  return (
    <div>
      <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{title} (approx)</div>
      <div className="space-y-1.5">
        {items.map((q) => {
          const p = m.byId.get(q.id);
          return (
            <a key={q.id} href={lcUrl(p)} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs hover:text-accent">
              <span className="w-9 shrink-0 font-mono text-accent2">{p?.lc ?? "—"}</span>
              <span className="min-w-0 flex-1 truncate text-text/90">{p?.n ?? q.id}</span>
              <span className="shrink-0 font-mono" style={{ color }}>
                ~{fmtDur(q.t)}
              </span>
            </a>
          );
        })}
      </div>
    </div>
  );
}

/* ───────────────────────── per-day bars ───────────────────────── */

function PerDay({ m, now }: { m: Model; now: number }) {
  const [range, setRange] = useState(30);
  const [hover, setHover] = useState<number | null>(null);
  const [ref, w] = useWidth<HTMLDivElement>();
  const days = useMemo(() => lastDays(range, now), [range, now]);
  const rows = days.map((k) => {
    const r = m.perDay.get(k);
    return { k, attempts: r?.attempts ?? 0, solved: r?.solved.size ?? 0 };
  });
  // 7-day rolling average of problems solved
  const avg = rows.map((_, i) => {
    const win = rows.slice(Math.max(0, i - 6), i + 1);
    return win.reduce((a, r) => a + r.solved, 0) / win.length;
  });
  const max = Math.max(4, ...rows.map((r) => r.attempts));
  const H = w < 500 ? 150 : 190;
  const pl = 24;
  const pb = 20;
  const ih = H - pb - 6;
  const iw = Math.max(10, w - pl);
  const gap = rows.length > 45 ? 1 : w < 500 ? 2 : 4;
  const bw = Math.max(1, (iw - gap * (rows.length - 1)) / rows.length);
  const total = rows.reduce((a, r) => a + r.solved, 0);
  const active = rows.filter((r) => r.attempts).length;
  const hr = hover != null ? rows[hover] : null;
  const y = (v: number) => 6 + ih - (v / max) * ih;
  const labelEvery = Math.max(1, Math.ceil(58 / (bw + gap)));
  const line = avg.map((v, i) => `${pl + i * (bw + gap) + bw / 2},${y(v)}`).join(" ");
  const best = rows.reduce((b, r, i) => (r.solved > rows[b].solved ? i : b), 0);

  return (
    <Card
      title="Problems per day · IST"
      aside={
        hr ? (
          <span>
            <span className="text-text">{fmtDayLong(hr.k)}</span> · <span style={{ color: LIME }}>{hr.solved} solved</span> · {hr.attempts} subs
          </span>
        ) : (
          `${total} solved · ${active}/${range} active · ${(total / range).toFixed(1)}/day`
        )
      }
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Legend items={[{ c: LIME, t: "solved" }, { c: "rgba(255,255,255,0.2)", t: "submissions" }, { c: VIOLET, t: "7-day avg" }]} />
        <Seg options={[{ v: 14, l: "14d" }, { v: 30, l: "30d" }, { v: 90, l: "90d" }]} value={range} onChange={(v: number) => setRange(v)} />
      </div>
      <div ref={ref} className="w-full">
        {w > 0 && (
          <svg width={w} height={H} className="block" onMouseLeave={() => setHover(null)}>
            {[0.5, 1].map((f) => (
              <g key={f}>
                <line x1={pl} x2={w} y1={y(max * f)} y2={y(max * f)} stroke="rgba(255,255,255,0.05)" />
                <text x={pl - 5} y={y(max * f) + 3} textAnchor="end" fontSize="10" fill={FAINT} fontFamily={MONO}>
                  {Math.round(max * f)}
                </text>
              </g>
            ))}
            {rows.map((r, i) => {
              const x = pl + i * (bw + gap);
              const hAll = Math.max((r.attempts / max) * ih, r.attempts ? 2 : 0);
              const hSolved = (r.solved / max) * ih;
              const isToday = i === rows.length - 1;
              const dim = hover != null && hover !== i;
              return (
                <g key={r.k}>
                  <rect x={x} y={6 + ih - hAll} width={bw} height={hAll} rx={Math.min(3, bw / 2)} fill="rgba(255,255,255,0.13)" />
                  {r.solved > 0 && <rect x={x} y={6 + ih - hSolved} width={bw} height={hSolved} rx={Math.min(3, bw / 2)} fill={LIME} opacity={dim ? 0.45 : 1} />}
                  {!r.attempts && <rect x={x} y={6 + ih - 1.5} width={bw} height={1.5} fill="rgba(255,255,255,0.08)" />}
                  {range <= 30 && i === best && r.solved > 0 && bw >= 14 && (
                    <text x={x + bw / 2} y={6 + ih - hSolved - 4} textAnchor="middle" fontSize="10" fill={LIME} fontFamily={MONO}>
                      {r.solved}
                    </text>
                  )}
                  {((rows.length - 1 - i) % labelEvery === 0) && (
                    <text x={x + bw / 2} y={H - 5} textAnchor={isToday ? "end" : "middle"} fontSize="10" fill={isToday ? LIME : FAINT} fontFamily={MONO}>
                      {isToday ? "today" : fmtDay(r.k)}
                    </text>
                  )}
                  <rect x={x - gap / 2} y={0} width={bw + gap} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
                </g>
              );
            })}
            <polyline points={line} fill="none" stroke={VIOLET} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" pointerEvents="none" />
          </svg>
        )}
      </div>
    </Card>
  );
}

/* ───────────────────────── cumulative solved, stacked by difficulty ───────────────────────── */

function Cumulative({ m, now }: { m: Model; now: number }) {
  const [ref, w] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const firsts = [...m.firstSolve.entries()].map(([id, ts]) => ({ ts, d: m.byId.get(id)?.d ?? "M" })).sort((a, b) => a.ts - b.ts);
  const today = istDayKey(now);
  const start = firsts.length ? addDays(istDayKey(firsts[0].ts), -1) : addDays(today, -30);
  const keys: string[] = [];
  for (let k = start; k <= today; k = addDays(k, 1)) keys.push(k);
  const cum: Diff[] = [];
  let j = 0;
  const run = { E: 0, M: 0, H: 0 };
  for (const k of keys) {
    while (j < firsts.length && istDayKey(firsts[j].ts) <= k) run[firsts[j++].d]++;
    cum.push({ ...run });
  }
  const H = 200;
  const pl = 28;
  const pt = 8;
  const pb = 20;
  const iw = Math.max(10, w - pl - 4);
  const ih = H - pt - pb;
  const tot = (c: Diff) => c.E + c.M + c.H;
  const max = Math.max(5, tot(cum[cum.length - 1] ?? run));
  const x = (i: number) => pl + (keys.length > 1 ? (i / (keys.length - 1)) * iw : 0);
  const y = (v: number) => pt + ih - (v / max) * ih;
  const layer = (lo: (c: Diff) => number, hi: (c: Diff) => number) =>
    cum.map((c, i) => `${x(i)},${y(hi(c))}`).join(" ") + " " + [...cum].map((c, i) => [c, i] as const).reverse().map(([c, i]) => `${x(i)},${y(lo(c))}`).join(" ");
  const hc = hover != null ? cum[hover] : null;
  const ticks = Math.max(2, Math.min(5, Math.floor(w / 110)));
  const last7 = tot(cum[cum.length - 1] ?? run) - tot(cum[Math.max(0, cum.length - 8)] ?? run);

  return (
    <Card
      title="Solved over time"
      aside={
        hc ? (
          <span>
            <span className="text-text">{fmtDay(keys[hover!])}</span> · {tot(hc)} total ·{" "}
            <span style={{ color: DIFF_COLOR.E }}>{hc.E}</span>/<span style={{ color: DIFF_COLOR.M }}>{hc.M}</span>/<span style={{ color: DIFF_COLOR.H }}>{hc.H}</span>
          </span>
        ) : (
          <span>
            <span style={{ color: LIME }}>+{last7}</span> this week
          </span>
        )
      }
    >
      <div className="mb-2">
        <Legend items={[{ c: DIFF_COLOR.E, t: "Easy" }, { c: DIFF_COLOR.M, t: "Medium" }, { c: DIFF_COLOR.H, t: "Hard" }]} />
      </div>
      <div ref={ref} className="w-full">
        {w > 0 && (
          <svg width={w} height={H} className="block" onMouseLeave={() => setHover(null)}>
            {[0.5, 1].map((f) => (
              <g key={f}>
                <line x1={pl} x2={pl + iw} y1={y(max * f)} y2={y(max * f)} stroke="rgba(255,255,255,0.05)" />
                <text x={pl - 5} y={y(max * f) + 3} textAnchor="end" fontSize="10" fill={FAINT} fontFamily={MONO}>
                  {Math.round(max * f)}
                </text>
              </g>
            ))}
            <polygon points={layer(() => 0, (c) => c.E)} fill={DIFF_COLOR.E} fillOpacity="0.55" />
            <polygon points={layer((c) => c.E, (c) => c.E + c.M)} fill={DIFF_COLOR.M} fillOpacity="0.55" />
            <polygon points={layer((c) => c.E + c.M, tot)} fill={DIFF_COLOR.H} fillOpacity="0.6" />
            <polyline points={cum.map((c, i) => `${x(i)},${y(tot(c))}`).join(" ")} fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.5" />
            {hover != null && (
              <>
                <line x1={x(hover)} x2={x(hover)} y1={pt} y2={pt + ih} stroke="rgba(255,255,255,0.3)" />
                <circle cx={x(hover)} cy={y(tot(cum[hover]))} r={3.5} fill="#fff" />
              </>
            )}
            {Array.from({ length: ticks }).map((_, t) => {
              const i = Math.round((t / (ticks - 1)) * (keys.length - 1));
              return (
                <text key={t} x={x(i)} y={H - 5} textAnchor={t === 0 ? "start" : t === ticks - 1 ? "end" : "middle"} fontSize="10" fill={FAINT} fontFamily={MONO}>
                  {fmtDay(keys[i])}
                </text>
              );
            })}
            {keys.map((k, i) => (
              <rect key={k} x={x(i) - iw / Math.max(1, keys.length - 1) / 2} y={0} width={iw / Math.max(1, keys.length - 1)} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
            ))}
          </svg>
        )}
      </div>
    </Card>
  );
}

/* ───────────────────────── attempts & verdicts ───────────────────────── */

const VERDICT_COLOR: Record<string, string> = {
  Accepted: LIME,
  "Wrong Answer": PINK,
  "Time Limit Exceeded": AMBER,
  "Runtime Error": VIOLET,
  "Memory Limit Exceeded": "#38bdf8",
  "Output Limit Exceeded": "#f472b6",
  "Compile Error": "#a3a3a3",
};

function Attempts({ m }: { m: Model }) {
  const buckets = [0, 0, 0, 0, 0]; // 1,2,3,4,5+
  for (const n of m.triesToSolve.values()) buckets[Math.min(5, n) - 1]++;
  const solved = m.triesToSolve.size;
  const firstTry = solved ? Math.round((buckets[0] / solved) * 100) : 0;
  const avgTries = solved ? [...m.triesToSolve.values()].reduce((a, b) => a + b, 0) / solved : 0;
  const bmax = Math.max(1, ...buckets);

  const verdicts = new Map<string, number>();
  for (const s of m.subs) verdicts.set(s[5], (verdicts.get(s[5]) ?? 0) + 1);
  const vlist = [...verdicts.entries()].sort((a, b) => b[1] - a[1]);
  const vtotal = m.subs.length;

  const byDiff = (["E", "M", "H"] as const).map((d) => {
    let att = 0;
    let ok = 0;
    for (const s of m.subs) {
      if (m.byId.get(s[1])?.d !== d) continue;
      att++;
      if (s[2]) ok++;
    }
    return { d, att, ok };
  });

  return (
    <Card title="Attempts & verdicts" aside={`avg ${avgTries.toFixed(1)} tries to solve`}>
      <div className="flex items-end gap-6">
        <BigNum value={`${firstTry}%`} label="first-try solves" color={LIME} />
        <div className="flex h-24 flex-1 items-end gap-1.5 sm:gap-2">
          {buckets.map((n, i) => (
            <div key={i} className="flex flex-1 flex-col items-center gap-1">
              <span className="font-mono text-[10px] text-muted tabular-nums">{n}</span>
              <div
                className="w-full rounded-t-md"
                style={{ height: `${Math.max(3, (n / bmax) * 60)}px`, background: i === 0 ? LIME : `rgba(124,92,255,${0.9 - i * 0.13})` }}
              />
              <span className="font-mono text-[10px] text-faint">{i === 4 ? "5+" : i + 1}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 text-right font-mono text-[10px] text-faint">tries before first accept</div>

      <div className="mt-5 flex h-2.5 overflow-hidden rounded-full">
        {vlist.map(([v, n]) => (
          <div key={v} style={{ width: `${(n / vtotal) * 100}%`, background: VERDICT_COLOR[v] ?? MUTED }} title={`${v}: ${n}`} />
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1 font-mono text-[11px] sm:grid-cols-2">
        {vlist.map(([v, n]) => (
          <div key={v} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-1.5 truncate text-muted">
              <i className="h-2 w-2 shrink-0 rounded-sm" style={{ background: VERDICT_COLOR[v] ?? MUTED }} />
              {v}
            </span>
            <span className="tabular-nums text-text/80">{n}</span>
          </div>
        ))}
      </div>

      <div className="mt-5 space-y-2 border-t border-white/[0.06] pt-4">
        {byDiff.map((r) => (
          <div key={r.d} className="grid grid-cols-[64px_1fr_72px] items-center gap-3 font-mono text-[11px]">
            <span style={{ color: DIFF_COLOR[r.d] }}>{DIFF_NAME[r.d]}</span>
            <Bar frac={r.att ? r.ok / r.att : 0} color={DIFF_COLOR[r.d]} h="h-2" />
            <span className="text-right text-muted">
              {r.att ? Math.round((r.ok / r.att) * 100) : 0}% <span className="text-faint">AC</span>
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ───────────────────────── calendar heat-map ───────────────────────── */

function level(n: number): number {
  return n === 0 ? 0 : n <= 1 ? 1 : n <= 3 ? 2 : n <= 6 ? 3 : 4;
}
const LEVEL_ALPHA = [0.05, 0.22, 0.42, 0.68, 1];

function Calendar({ m, now }: { m: Model; now: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const [ref, w] = useWidth<HTMLDivElement>();
  const gap = 3;
  const left = 28;
  const top = 16;
  // fit as many weeks (up to 26) as the width allows with cells of at least 11px
  const maxWeeks = 26;
  const fit = Math.floor((w - left + gap) / (11 + gap));
  const WEEKS = Math.max(8, Math.min(maxWeeks, fit || maxWeeks));
  const cell = Math.min(18, Math.floor((w - left + gap) / WEEKS - gap) || 14);
  const today = istDayKey(now);
  const todayDow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7; // Mon=0
  const start = addDays(today, -(todayDow + (WEEKS - 1) * 7));
  const cols: { k: string; col: number; row: number }[] = [];
  for (let wk = 0; wk < WEEKS; wk++)
    for (let d = 0; d < 7; d++) {
      const k = addDays(start, wk * 7 + d);
      if (k <= today) cols.push({ k, col: wk, row: d });
    }
  const months: { col: number; label: string }[] = [];
  let lastM = "";
  for (let wk = 0; wk < WEEKS; wk++) {
    const k = addDays(start, wk * 7);
    const mon = k.slice(5, 7);
    if (mon !== lastM) {
      if (wk < WEEKS - 1) months.push({ col: wk, label: fmtDay(k).split(" ")[1] });
      lastM = mon;
    }
  }
  const H = top + 7 * (cell + gap);
  const hr = hover ? m.perDay.get(hover) : null;
  return (
    <Card
      title={`Activity · ${WEEKS} weeks`}
      aside={
        hover ? (
          <span>
            <span className="text-text">{fmtDay(hover)}</span> · <span style={{ color: LIME }}>{hr?.solved.size ?? 0} solved</span> · {hr?.attempts ?? 0} subs
          </span>
        ) : (
          "IST days"
        )
      }
    >
      <div ref={ref} className="w-full">
        {w > 0 && (
          <svg width={w} height={H} className="block" role="img" aria-label="Daily activity heat-map in IST" onMouseLeave={() => setHover(null)}>
            {months.map((mo) => (
              <text key={mo.col} x={left + mo.col * (cell + gap)} y={10} fontSize="10" fill={FAINT} fontFamily={MONO}>
                {mo.label}
              </text>
            ))}
            {["Mon", "Wed", "Fri"].map((l, i) => (
              <text key={l} x={0} y={top + i * 2 * (cell + gap) + cell - 3} fontSize="10" fill={FAINT} fontFamily={MONO}>
                {l}
              </text>
            ))}
            {cols.map(({ k, col, row }) => {
              const n = m.perDay.get(k)?.solved.size ?? 0;
              return (
                <rect
                  key={k}
                  x={left + col * (cell + gap)}
                  y={top + row * (cell + gap)}
                  width={cell}
                  height={cell}
                  rx={3}
                  fill={n ? LIME : "#ffffff"}
                  fillOpacity={LEVEL_ALPHA[level(n)]}
                  stroke={k === today ? LIME : hover === k ? "#fff" : "transparent"}
                  onMouseEnter={() => setHover(k)}
                  onClick={() => setHover(k)}
                />
              );
            })}
          </svg>
        )}
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 font-mono text-[10px] text-faint">
        less
        {LEVEL_ALPHA.map((a, i) => (
          <i key={i} className="inline-block h-2.5 w-2.5 rounded-[3px]" style={{ background: i ? LIME : "#fff", opacity: a }} />
        ))}
        more
      </div>
    </Card>
  );
}

/* ───────────────────────── hour of day ───────────────────────── */

function HourOfDay({ m }: { m: Model }) {
  const [hover, setHover] = useState<number | null>(null);
  const [ref, w] = useWidth<HTMLDivElement>();
  const hours = Array.from({ length: 24 }, () => ({ all: 0, ok: 0 }));
  for (const [ts, , ok] of m.subs) {
    const h = istHour(ts);
    hours[h].all++;
    if (ok) hours[h].ok++;
  }
  const max = Math.max(1, ...hours.map((h) => h.all));
  const peak = hours.reduce((bi, h, i) => (h.all > hours[bi].all ? i : bi), 0);
  const night = hours.reduce((a, h, i) => a + (i < 6 || i >= 22 ? h.all : 0), 0);
  const H = 150;
  const bw = w / 24;
  const every = w < 420 ? 6 : 3;
  return (
    <Card
      title="Time of day · IST"
      aside={
        hover != null ? (
          <span>
            <span className="text-text">
              {hourLabel(hover)}–{hourLabel((hover + 1) % 24)}
            </span>{" "}
            · {hours[hover].all} subs · <span style={{ color: LIME }}>{hours[hover].ok} ✓</span>
          </span>
        ) : (
          <span>
            peak <span className="text-text">{hourLabel(peak)}</span> · {m.subs.length ? Math.round((night / m.subs.length) * 100) : 0}% at night
          </span>
        )
      }
    >
      <div ref={ref} className="w-full">
        {w > 0 && (
          <svg width={w} height={H + 18} className="block" onMouseLeave={() => setHover(null)}>
            {hours.map((h, i) => {
              const ha = (h.all / max) * H;
              const ho = (h.ok / max) * H;
              const isNight = i < 6 || i >= 22;
              return (
                <g key={i}>
                  <rect x={i * bw + 1} y={H - ha} width={bw - 2} height={ha} rx={2} fill={isNight ? VIOLET : "#ffffff"} fillOpacity={isNight ? 0.3 : 0.13} />
                  <rect x={i * bw + 1} y={H - ho} width={bw - 2} height={ho} rx={2} fill={isNight ? VIOLET : LIME} opacity={hover != null && hover !== i ? 0.45 : 1} />
                  {i % every === 0 && (
                    <text x={i * bw + 1} y={H + 13} fontSize="10" fill={FAINT} fontFamily={MONO}>
                      {hourLabel(i)}
                    </text>
                  )}
                  <rect x={i * bw} y={0} width={bw} height={H} fill="transparent" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)} />
                </g>
              );
            })}
          </svg>
        )}
      </div>
      <div className="mt-2">
        <Legend items={[{ c: LIME, t: "day" }, { c: VIOLET, t: "night (10 PM–6 AM)" }]} />
      </div>
    </Card>
  );
}

/* ───────────────────────── progress through the list ───────────────────────── */

const SHORT_PATTERN: Record<string, string> = {
  "Arrays & Hashing": "Arrays",
  "Two Pointers": "2 Pointers",
  "Sliding Window": "Window",
  "Binary Search": "B-Search",
  "Linked List": "Lists",
  "Heap / Priority Queue": "Heap",
  Backtracking: "Backtrack",
  "Advanced Graphs": "Adv Graph",
  "1-D Dynamic Programming": "1D DP",
  "2-D Dynamic Programming": "2D DP",
  "Math & Geometry": "Math",
  "Bit Manipulation": "Bits",
};

function Progress({ data, m }: { data: DsaData; m: Model }) {
  const total = data.problems.length;
  const solved = data.problems.filter((p) => m.firstSolve.has(p.id)).length;
  const attempted = new Set(m.subs.map((s) => s[1]));
  const tried = data.problems.filter((p) => attempted.has(p.id) && !m.firstSolve.has(p.id)).length;

  const byDiff = (["E", "M", "H"] as const).map((d) => {
    const ps = data.problems.filter((p) => p.d === d);
    return { d, total: ps.length, solved: ps.filter((p) => m.firstSolve.has(p.id)).length };
  });
  const patterns = new Map<string, { total: number; solved: number }>();
  for (const p of data.problems) {
    const r = patterns.get(p.p) ?? { total: 0, solved: 0 };
    r.total++;
    if (m.firstSolve.has(p.id)) r.solved++;
    patterns.set(p.p, r);
  }
  const pat = [...patterns.entries()];

  // ring: three concentric arcs, one per difficulty, plus the overall number in the middle
  const rings = byDiff.map((r, i) => ({ ...r, R: 62 - i * 14 }));
  return (
    <Card title={`Progress · ${total} problems`} aside={`${tried} attempted, not yet solved`}>
      <div className="grid gap-8 lg:grid-cols-[220px_340px_1fr]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <svg width="160" height="160" viewBox="0 0 150 150" className="-rotate-90">
              {rings.map((r) => {
                const C = 2 * Math.PI * r.R;
                return (
                  <g key={r.d}>
                    <circle cx="75" cy="75" r={r.R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="9" />
                    <circle cx="75" cy="75" r={r.R} fill="none" stroke={DIFF_COLOR[r.d]} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(r.solved / Math.max(1, r.total)) * C} ${C}`} />
                  </g>
                );
              })}
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <div className="font-display text-2xl font-semibold tabular-nums">{solved}</div>
                <div className="font-mono text-[10px] text-muted">/ {total}</div>
              </div>
            </div>
          </div>
          <div className="w-full space-y-2">
            {byDiff.map((r) => (
              <div key={r.d}>
                <div className="mb-1 flex justify-between font-mono text-[11px]">
                  <span style={{ color: DIFF_COLOR[r.d] }}>{DIFF_NAME[r.d]}</span>
                  <span className="text-muted">
                    {r.solved}/{r.total}
                  </span>
                </div>
                <Bar frac={r.solved / Math.max(1, r.total)} color={DIFF_COLOR[r.d]} />
              </div>
            ))}
          </div>
        </div>
        <Radar pat={pat} />
        <div className="grid grid-cols-2 content-start gap-x-4 gap-y-3 sm:gap-x-8 lg:grid-cols-1 xl:grid-cols-2">
          {pat.map(([name, r]) => (
            <div key={name}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="truncate text-text/90">
                  <span className="sm:hidden">{SHORT_PATTERN[name] ?? name}</span>
                  <span className="hidden sm:inline">{name}</span>
                </span>
                <span className="shrink-0 font-mono text-[11px] text-muted">
                  {r.solved}/{r.total}
                </span>
              </div>
              <Bar frac={r.solved / r.total} color={r.solved === r.total ? LIME : VIOLET} />
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

/** Topic coverage radar: each spoke is a pattern, radius = share of it solved. */
function Radar({ pat }: { pat: [string, { total: number; solved: number }][] }) {
  const S = 300;
  const c = S / 2;
  const R = 102;
  const n = pat.length;
  const pt = (i: number, f: number) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    return [c + Math.cos(a) * R * f, c + Math.sin(a) * R * f] as const;
  };
  const poly = pat.map(([, r], i) => pt(i, r.total ? r.solved / r.total : 0).join(",")).join(" ");
  return (
    <div className="mx-auto w-full max-w-[360px]">
      <svg viewBox={`-44 -4 ${S + 88} ${S + 8}`} className="block w-full" role="img" aria-label="Topic coverage radar">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon key={f} points={pat.map((_, i) => pt(i, f).join(",")).join(" ")} fill="none" stroke="rgba(255,255,255,0.07)" />
        ))}
        {pat.map((_, i) => {
          const [x, y] = pt(i, 1);
          return <line key={i} x1={c} y1={c} x2={x} y2={y} stroke="rgba(255,255,255,0.05)" />;
        })}
        <polygon points={poly} fill={LIME} fillOpacity="0.18" stroke={LIME} strokeWidth="1.5" strokeLinejoin="round" />
        {pat.map(([name, r], i) => {
          const [x, y] = pt(i, r.total ? r.solved / r.total : 0);
          const [lx, ly] = pt(i, 1.2);
          const anchor = Math.abs(lx - c) < 8 ? "middle" : lx > c ? "start" : "end";
          return (
            <g key={name}>
              <circle cx={x} cy={y} r={2.5} fill={LIME} />
              <text x={lx} y={ly + 4} textAnchor={anchor} fontSize="12" fill={r.solved === r.total ? LIME : MUTED} fontFamily={MONO}>
                {SHORT_PATTERN[name] ?? name}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ───────────────────────── what's left, and how long it should take ───────────────────────── */

function Remaining({ data, m, now }: { data: DsaData; m: Model; now: number }) {
  const [open, setOpen] = useState(false);
  const left = data.problems.filter((p) => !m.firstSolve.has(p.id));
  const attempted = new Set(m.subs.map((s) => s[1]));
  const byD = (["E", "M", "H"] as const).map((d) => {
    const n = left.filter((p) => p.d === d).length;
    return { d, n, t: n * m.est[d] };
  });
  const total = byD.reduce((a, r) => a + r.t, 0);
  // pace = approx grind time per day over the last 7 days
  const from = now - 7 * DAY_MS;
  const week = m.sessions.reduce((a, s) => a + Math.max(0, Math.min(s.end, now) - Math.max(s.start, from)), 0);
  const perDay = week / 7;
  const daysNeeded = perDay > 0 ? Math.ceil(total / perDay) : null;
  const finish = daysNeeded != null ? addDays(istDayKey(now), daysNeeded) : null;
  const groups = new Map<string, DsaProblem[]>();
  for (const p of left) groups.set(p.p, [...(groups.get(p.p) ?? []), p]);

  if (!left.length) {
    return (
      <Card title="Remaining">
        <div className="font-display text-2xl" style={{ color: LIME }}>
          All {data.problems.length} done 🎯
        </div>
      </Card>
    );
  }
  return (
    <Card title={`Remaining · ${left.length} of ${data.problems.length}`} aside="estimates are approx">
      <div className="grid gap-5 lg:grid-cols-[auto_1fr] lg:items-center lg:gap-10">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
          <BigNum value={left.length} label="questions left" color={LIME} size="xl" />
          <BigNum value={`~${fmtDur(total)}`} label="approx solve time" />
          {finish && <BigNum value={`~${daysNeeded}d`} label={`at ~${fmtDur(perDay)}/day → ${fmtDay(finish)}`} />}
        </div>
        <div className="space-y-2">
          {byD.map((r) => (
            <div key={r.d} className="grid grid-cols-[64px_1fr_auto] items-center gap-3 font-mono text-[11px]">
              <span style={{ color: DIFF_COLOR[r.d] }}>{DIFF_NAME[r.d]}</span>
              <Bar frac={total ? r.t / total : 0} color={DIFF_COLOR[r.d]} h="h-2" />
              <span className="text-right text-muted">
                {r.n} × ~{fmtDur(m.est[r.d])} = <span className="text-text">~{fmtDur(r.t)}</span>
              </span>
            </div>
          ))}
          <div className="pt-1 font-mono text-[10px] text-faint">
            Per-question estimate = your median measured solve time for that difficulty, kept within 20–45 min
          </div>
        </div>
      </div>

      <button
        onClick={() => setOpen((v) => !v)}
        className="mt-5 w-full rounded-lg border border-white/[0.08] py-2.5 font-mono text-xs text-muted transition-colors hover:border-accent/40 hover:text-accent"
      >
        {open ? "hide list" : `show all ${left.length} remaining`}
      </button>
      {open && (
        <div className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {[...groups.entries()].map(([pattern, ps]) => (
            <div key={pattern}>
              <div className="mb-1.5 flex justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                <span>{pattern}</span>
                <span>~{fmtDur(ps.reduce((a, p) => a + m.est[p.d], 0))}</span>
              </div>
              <div className="space-y-1">
                {ps.map((p) => (
                  <a key={p.id} href={lcUrl(p)} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs hover:text-accent">
                    <i className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: DIFF_COLOR[p.d] }} />
                    <span className="w-9 shrink-0 font-mono text-accent2">{p.lc ?? "—"}</span>
                    <span className="min-w-0 flex-1 truncate text-text/90">{p.n}</span>
                    {attempted.has(p.id) && <span className="shrink-0 font-mono text-[10px] text-accent3">tried</span>}
                    <span className="shrink-0 font-mono text-[10px] text-muted">~{fmtDur(m.est[p.d])}</span>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ───────────────────────── recent submissions ───────────────────────── */

function Recent({ m }: { m: Model }) {
  const [filter, setFilter] = useState<"all" | "ok" | "fail">("all");
  const [limit, setLimit] = useState(25);
  const rows = m.subs.filter((s) => (filter === "all" ? true : filter === "ok" ? s[2] === 1 : s[2] === 0));
  const shown = rows.slice(0, limit);
  const groups: { day: string; items: DsaSub[] }[] = [];
  for (const s of shown) {
    const k = istDayKey(s[0]);
    const g = groups[groups.length - 1];
    if (g && g.day === k) g.items.push(s);
    else groups.push({ day: k, items: [s] });
  }
  return (
    <Card
      title="Submission log · IST"
      aside={
        <Seg
          options={[
            { v: "all", l: "all" },
            { v: "ok", l: "accepted" },
            { v: "fail", l: "failed" },
          ]}
          value={filter}
          onChange={(v: "all" | "ok" | "fail") => setFilter(v)}
        />
      }
    >
      <div className="space-y-5">
        {groups.map((g) => (
          <div key={g.day}>
            <div className="mb-1 flex items-center gap-3 font-mono text-[11px] text-faint">
              <span className="text-muted">{fmtDayLong(g.day)}</span>
              <span className="h-px flex-1 bg-white/[0.06]" />
              <span>
                <span style={{ color: LIME }}>{m.perDay.get(g.day)?.solved.size ?? 0}</span> solved · {m.perDay.get(g.day)?.attempts ?? 0} subs
              </span>
            </div>
            <ul>
              {g.items.map((s, i) => {
                const p = m.byId.get(s[1]);
                const first = s[2] === 1 && m.firstSolve.get(s[1]) === s[0];
                return (
                  <li
                    key={i}
                    className="grid grid-cols-[62px_38px_1fr_auto] items-center gap-2 border-b border-white/[0.04] py-2.5 text-sm last:border-0 sm:grid-cols-[76px_52px_1fr_auto_88px] sm:gap-3 sm:py-2"
                  >
                    <span className="font-mono text-[11px] text-muted tabular-nums sm:text-xs">{fmtClock(s[0])}</span>
                    <span className="font-mono text-[11px] text-accent2 tabular-nums sm:text-xs">{p?.lc ?? "—"}</span>
                    <span className="flex min-w-0 items-center gap-2">
                      <i className="h-1.5 w-1.5 shrink-0 rounded-full sm:hidden" style={{ background: DIFF_COLOR[p?.d ?? "M"] }} />
                      <a href={lcUrl(p)} target="_blank" rel="noreferrer" className="truncate underline-offset-4 hover:text-accent hover:underline">
                        {p?.n ?? s[1]}
                      </a>
                      {first && <span className="hidden shrink-0 rounded bg-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-accent sm:inline">first solve</span>}
                    </span>
                    <span className="hidden font-mono text-[11px] sm:block" style={{ color: DIFF_COLOR[p?.d ?? "M"] }}>
                      {DIFF_NAME[p?.d ?? "M"]}
                    </span>
                    <span className="text-right font-mono text-[11px]" style={{ color: s[2] ? LIME : PINK }}>
                      {s[2] ? (first ? `★ ${m.solveTime.has(s[1]) ? "~" + fmtDur(m.solveTime.get(s[1])!) : "AC"}` : "AC") : shortStatus(s[5])}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {rows.length > limit && (
        <button
          onClick={() => setLimit((l) => l + 50)}
          className="mt-5 w-full rounded-lg border border-white/[0.08] py-2.5 font-mono text-xs text-muted transition-colors hover:border-accent/40 hover:text-accent"
        >
          show more ({rows.length - limit} left)
        </button>
      )}
    </Card>
  );
}

function shortStatus(s: string): string {
  return s
    .replace("Wrong Answer", "WA")
    .replace("Time Limit Exceeded", "TLE")
    .replace("Memory Limit Exceeded", "MLE")
    .replace("Output Limit Exceeded", "OLE")
    .replace("Runtime Error", "RE")
    .replace("Compile Error", "CE");
}
