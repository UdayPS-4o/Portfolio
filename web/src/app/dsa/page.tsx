"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { API_BASE } from "@/lib/api";
import {
  DAY_MS,
  DsaData,
  DsaProblem,
  DsaSub,
  WEEKDAYS,
  addDays,
  ago,
  fmtClock,
  fmtDay,
  fmtDayLong,
  fmtStamp,
  hourLabel,
  istDayKey,
  istHour,
  istWeekday,
  lastDays,
} from "@/lib/dsa";

const LIME = "#ccff3d";
const PINK = "#ff5c7c";
const VIOLET = "#7c5cff";
const DIFF_COLOR: Record<string, string> = { E: "#4ade80", M: "#fbbf24", H: PINK };
const DIFF_NAME: Record<string, string> = { E: "Easy", M: "Medium", H: "Hard" };

/* ───────────────────────── derived model ───────────────────────── */

interface Model {
  subs: DsaSub[]; // newest first
  byId: Map<string, DsaProblem>;
  firstSolve: Map<string, number>; // problemId → ts of first accepted
  perDay: Map<string, { attempts: number; accepted: number; solved: Set<string> }>;
  streak: { current: number; best: number };
}

function buildModel(d: DsaData): Model {
  const byId = new Map(d.problems.map((p) => [p.id, p]));
  const subs = [...d.submissions].sort((a, b) => b[0] - a[0]);
  const firstSolve = new Map<string, number>();
  const perDay: Model["perDay"] = new Map();
  for (let i = subs.length - 1; i >= 0; i--) {
    const [ts, id, ok] = subs[i];
    if (ok && !firstSolve.has(id)) firstSolve.set(id, ts);
    const k = istDayKey(ts);
    let row = perDay.get(k);
    if (!row) perDay.set(k, (row = { attempts: 0, accepted: 0, solved: new Set() }));
    row.attempts++;
    if (ok) {
      row.accepted++;
      row.solved.add(id);
    }
  }
  // streaks over IST days with at least one submission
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
  return { subs, byId, firstSolve, perDay, streak: { current, best } };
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
  return { attempts, accepted, solved: solved.size, firsts };
}

/* ───────────────────────── page ───────────────────────── */

export default function DsaPage() {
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

  // Track NeetCode 150 first; once all 150 have an accepted solution, switch to the full 250.
  const scoped = useMemo(() => {
    if (!data) return null;
    const accepted = new Set(data.submissions.filter((s) => s[2] === 1).map((s) => s[1]));
    const core = data.problems.filter((p) => p.c150);
    const done150 = core.length > 0 && core.every((p) => accepted.has(p.id));
    const list = done150 ? data.problems : core;
    const ids = new Set(list.map((p) => p.id));
    const subs = data.submissions.filter((s) => ids.has(s[1]));
    const label = done150 ? "NeetCode 250" : "NeetCode 150";
    return { data: { ...data, problems: list, submissions: subs, otherSubmissions: data.otherSubmissions + data.submissions.length - subs.length } as DsaData, label };
  }, [data]);
  const model = useMemo(() => (scoped ? buildModel(scoped.data) : null), [scoped]);

  return (
    <main className="mx-auto max-w-[1180px] px-5 pb-24 pt-8 font-body sm:px-8">
      <Header data={data} now={now} />
      {!data && !err && <Skeleton />}
      {err && !data && (
        <div className="mt-10 rounded-xl border border-white/[0.06] bg-surface p-6 text-sm text-muted">
          Couldn’t reach the API ({err}).
        </div>
      )}
      {scoped && model && <Dashboard data={scoped.data} label={scoped.label} m={model} now={now} />}
    </main>
  );
}

function Header({ data, now }: { data: DsaData | null; now: number }) {
  const synced = data?.lastSyncAt ?? null;
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <Link href="/" className="font-mono text-[11px] uppercase tracking-[0.2em] text-faint hover:text-accent">
          ← uday ps
        </Link>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl">
          DSA <span className="text-accent">log</span>
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Every NeetCode submission (150 first, then 250), auto-synced and bucketed by{" "}
          <span className="font-mono text-text">IST (UTC+5:30)</span>. Numbers are LeetCode problem numbers.
        </p>
      </div>
      <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-surface px-3.5 py-1.5 font-mono text-[11px] text-muted">
        <span
          className={`h-1.5 w-1.5 rounded-full ${data?.stale ? "bg-accent3" : "bg-accent animate-pulse2"}`}
        />
        {data
          ? data.stale
            ? `sync paused · last ${synced ? ago(synced, now) : "never"}`
            : synced
            ? `synced ${ago(synced, now)}`
            : "waiting for first sync"
          : "loading…"}
        <span className="text-faint">·</span>
        <ClockIST now={now} />
      </div>
    </header>
  );
}

function ClockIST({ now }: { now: number }) {
  return <span suppressHydrationWarning>{fmtClock(now)} IST</span>;
}

function Skeleton() {
  return (
    <div className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface" />
      ))}
    </div>
  );
}

/* ───────────────────────── dashboard ───────────────────────── */

function Dashboard({ data, label, m, now }: { data: DsaData; label: string; m: Model; now: number }) {
  if (!data.submissions.length) {
    return (
      <div className="mt-10 rounded-2xl border border-white/[0.06] bg-surface p-10 text-center">
        <div className="font-display text-xl">No submissions yet</div>
        <p className="mt-2 text-sm text-muted">
          {data.lastSyncAt ? "Nothing in the NeetCode list so far." : "The first sync hasn’t run yet — check back in a few minutes."}
        </p>
      </div>
    );
  }
  const todayKey = istDayKey(now);
  const today = m.perDay.get(todayKey);
  const wins = [
    { label: "Last 24 hours", ...windowStats(m, DAY_MS, now) },
    { label: "Last 7 days", ...windowStats(m, 7 * DAY_MS, now) },
    { label: "Last 30 days", ...windowStats(m, 30 * DAY_MS, now) },
    { label: "All time", ...windowStats(m, 1e13, now) },
  ];

  return (
    <div className="mt-8 space-y-4">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {wins.map((w) => (
          <StatCard key={w.label} {...w} />
        ))}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <MiniStat label="Today (IST)" value={today?.solved.size ?? 0} unit="solved" sub={`${today?.attempts ?? 0} submissions`} />
        <MiniStat label="Current streak" value={m.streak.current} unit={m.streak.current === 1 ? "day" : "days"} sub="IST days with a submission" />
        <MiniStat label="Best streak" value={m.streak.best} unit="days" sub={`${m.perDay.size} active days total`} />
      </section>

      <Last24h m={m} now={now} />
      <PerDay m={m} now={now} />
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Calendar m={m} now={now} />
        <HourOfDay m={m} />
      </div>
      <PunchCard m={m} />
      <Progress data={data} m={m} label={label} />
      <Recent data={data} m={m} />
      <footer className="pt-4 text-center font-mono text-[11px] text-faint">
        {data.submissions.length} submissions · {m.firstSolve.size}/{data.problems.length} problems solved
        {data.otherSubmissions > 0 && ` · ${data.otherSubmissions} outside {label} not shown`}
      </footer>
    </div>
  );
}

/* ───────────────────────── building blocks ───────────────────────── */

function Card({ title, aside, children, className = "" }: { title: string; aside?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-white/[0.06] bg-surface p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex min-h-[20px] flex-wrap items-center justify-between gap-2">
        <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{title}</h2>
        <div className="font-mono text-[11px] text-muted">{aside}</div>
      </div>
      {children}
    </section>
  );
}

function StatCard({ label, solved, attempts, accepted, firsts }: { label: string; solved: number; attempts: number; accepted: number; firsts: number }) {
  const rate = attempts ? Math.round((accepted / attempts) * 100) : 0;
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-surface p-5">
      <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{label}</div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-display text-4xl font-semibold tabular-nums text-text">{solved}</span>
        <span className="text-xs text-muted">problems solved</span>
      </div>
      <div className="mt-3 space-y-0.5 font-mono text-[11px] text-faint">
        <div>
          {attempts} submissions · <span className="text-muted">{rate}% accepted</span>
        </div>
        <div>
          <span style={{ color: LIME }}>{firsts}</span> first-time solves
        </div>
      </div>
    </div>
  );
}

function MiniStat({ label, value, unit, sub }: { label: string; value: number; unit: string; sub: string }) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-surface px-5 py-4">
      <div>
        <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">{label}</div>
        <div className="mt-1 font-mono text-[11px] text-faint">{sub}</div>
      </div>
      <div className="text-right">
        <span className="font-display text-3xl font-semibold tabular-nums">{value}</span>
        <span className="ml-1.5 text-xs text-muted">{unit}</span>
      </div>
    </div>
  );
}

function Legend({ items }: { items: { c: string; t: string }[] }) {
  return (
    <div className="flex flex-wrap gap-3 font-mono text-[11px] text-muted">
      {items.map((i) => (
        <span key={i.t} className="flex items-center gap-1.5">
          <i className="inline-block h-2 w-2 rounded-sm" style={{ background: i.c }} />
          {i.t}
        </span>
      ))}
    </div>
  );
}

/* ───────────────────────── last 24h strip ───────────────────────── */

function Last24h({ m, now }: { m: Model; now: number }) {
  const from = now - DAY_MS;
  const items = m.subs.filter((s) => s[0] >= from);
  const [hover, setHover] = useState<DsaSub | null>(null);
  // hour ticks aligned to IST wall-clock hours
  const ticks: { x: number; label: string }[] = [];
  const firstTick = Math.ceil((from + 19800000) / 3600_000) * 3600_000 - 19800000;
  for (let t = firstTick; t <= now; t += 3600_000) {
    const h = istHour(t);
    ticks.push({ x: ((t - from) / DAY_MS) * 100, label: h % 3 === 0 ? hourLabel(h) : "" });
  }
  return (
    <Card
      title="Last 24 hours · IST"
      aside={
        hover ? (
          <span>
            <span className="text-text">{fmtClock(hover[0])}</span> · LC {m.byId.get(hover[1])?.lc ?? "?"} {m.byId.get(hover[1])?.n} ·{" "}
            <span style={{ color: hover[2] ? LIME : PINK }}>{hover[5]}</span>
          </span>
        ) : (
          `${items.length} submission${items.length === 1 ? "" : "s"}`
        )
      }
    >
      <div className="relative h-16">
        <div className="absolute inset-x-0 top-1/2 h-px bg-white/[0.08]" />
        {ticks.map((t, i) => (
          <div key={i} className="absolute top-0 h-full" style={{ left: `${t.x}%` }}>
            <div className="absolute left-0 top-[calc(50%-4px)] h-2 w-px bg-white/10" />
            {t.label && <div className="absolute left-0 top-[calc(50%+14px)] -translate-x-1/2 font-mono text-[10px] text-faint">{t.label}</div>}
          </div>
        ))}
        {items.map((s, i) => (
          <button
            key={i}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(null)}
            onFocus={() => setHover(s)}
            onBlur={() => setHover(null)}
            aria-label={`${fmtStamp(s[0])} ${s[5]}`}
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-bg transition-transform hover:scale-150"
            style={{ left: `${((s[0] - from) / DAY_MS) * 100}%`, background: s[2] ? LIME : PINK, opacity: s[2] ? 1 : 0.75 }}
          />
        ))}
        {!items.length && <div className="absolute inset-0 grid place-items-center text-xs text-faint">nothing in the last 24 hours</div>}
      </div>
      <div className="mt-6 flex justify-between font-mono text-[10px] text-faint">
        <span>24h ago</span>
        <Legend items={[{ c: LIME, t: "accepted" }, { c: PINK, t: "failed" }]} />
        <span>now</span>
      </div>
    </Card>
  );
}

/* ───────────────────────── per-day bars ───────────────────────── */

function PerDay({ m, now }: { m: Model; now: number }) {
  const [range, setRange] = useState(30);
  const [hover, setHover] = useState<string | null>(null);
  const days = useMemo(() => lastDays(range, now), [range, now]);
  const rows = days.map((k) => {
    const r = m.perDay.get(k);
    return { k, attempts: r?.attempts ?? 0, solved: r?.solved.size ?? 0, accepted: r?.accepted ?? 0 };
  });
  const max = Math.max(4, ...rows.map((r) => r.attempts));
  const H = 150;
  const W = 800;
  const gap = range > 45 ? 1.5 : 4;
  const bw = (W - gap * (rows.length - 1)) / rows.length;
  const total = rows.reduce((a, r) => a + r.solved, 0);
  const active = rows.filter((r) => r.attempts).length;
  const hr = hover ? rows.find((r) => r.k === hover) : null;

  return (
    <Card
      title="Problems per day · IST"
      aside={
        hr ? (
          <span>
            <span className="text-text">{fmtDayLong(hr.k)}</span> · <span style={{ color: LIME }}>{hr.solved} solved</span> · {hr.attempts} submissions
          </span>
        ) : (
          `${total} solved · ${active}/${range} active days · avg ${(total / range).toFixed(1)}/day`
        )
      }
    >
      <div className="mb-3 flex items-center justify-between">
        <Legend items={[{ c: LIME, t: "problems solved" }, { c: "rgba(255,255,255,0.14)", t: "all submissions" }]} />
        <div className="flex gap-1">
          {[14, 30, 90].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-md px-2.5 py-1 font-mono text-[11px] transition-colors ${
                range === r ? "bg-accent text-black" : "text-muted hover:text-text"
              }`}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H + 22}`} className="w-full" role="img" aria-label="Problems solved per IST day">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={0} x2={W} y1={H - H * f} y2={H - H * f} stroke="rgba(255,255,255,0.05)" />
            <text x={W} y={H - H * f - 3} textAnchor="end" fontSize="9" fill="#54545c" fontFamily="var(--font-mono)">
              {Math.round(max * f)}
            </text>
          </g>
        ))}
        {rows.map((r, i) => {
          const x = i * (bw + gap);
          const hAll = (r.attempts / max) * H;
          const hSolved = (r.solved / max) * H;
          const isToday = i === rows.length - 1;
          return (
            <g key={r.k} onMouseEnter={() => setHover(r.k)} onMouseLeave={() => setHover(null)}>
              <rect x={x} y={0} width={bw + gap} height={H} fill="transparent" />
              <rect x={x} y={H - Math.max(hAll, r.attempts ? 2 : 0)} width={bw} height={Math.max(hAll, r.attempts ? 2 : 0)} rx={Math.min(3, bw / 2)} fill="rgba(255,255,255,0.14)" />
              {r.solved > 0 && <rect x={x} y={H - hSolved} width={bw} height={hSolved} rx={Math.min(3, bw / 2)} fill={LIME} opacity={hover && hover !== r.k ? 0.55 : 1} />}
              {!r.attempts && <rect x={x} y={H - 1.5} width={bw} height={1.5} fill="rgba(255,255,255,0.08)" />}
              {(range <= 30 ? i % (range === 14 ? 1 : 3) === 0 : i % 10 === 0 || isToday) && (
                <text x={x + bw / 2} y={H + 15} textAnchor="middle" fontSize="9" fill={isToday ? LIME : "#54545c"} fontFamily="var(--font-mono)">
                  {isToday ? "today" : fmtDay(r.k)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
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
  const WEEKS = 26;
  const today = istDayKey(now);
  const todayDow = (new Date(today + "T00:00:00Z").getUTCDay() + 6) % 7; // Mon=0
  const start = addDays(today, -(todayDow + (WEEKS - 1) * 7));
  const cell = 14;
  const gap = 3;
  const left = 26;
  const top = 18;
  const cols: { k: string; col: number; row: number }[] = [];
  for (let w = 0; w < WEEKS; w++)
    for (let d = 0; d < 7; d++) {
      const k = addDays(start, w * 7 + d);
      if (k <= today) cols.push({ k, col: w, row: d });
    }
  const months: { col: number; label: string }[] = [];
  let lastM = "";
  for (let w = 0; w < WEEKS; w++) {
    const k = addDays(start, w * 7);
    const mon = k.slice(5, 7);
    if (mon !== lastM) {
      months.push({ col: w, label: fmtDay(k).split(" ")[1] });
      lastM = mon;
    }
  }
  const W = left + WEEKS * (cell + gap);
  const H = top + 7 * (cell + gap);
  const hr = hover ? m.perDay.get(hover) : null;
  return (
    <Card
      title="Activity · last 26 weeks"
      aside={
        hover ? (
          <span>
            <span className="text-text">{fmtDayLong(hover)}</span> · <span style={{ color: LIME }}>{hr?.solved.size ?? 0} solved</span> · {hr?.attempts ?? 0} submissions
          </span>
        ) : (
          "IST days"
        )
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[520px] w-full" role="img" aria-label="Daily activity heat-map in IST">
          {months.map((mo) => (
            <text key={mo.col} x={left + mo.col * (cell + gap)} y={10} fontSize="9" fill="#54545c" fontFamily="var(--font-mono)">
              {mo.label}
            </text>
          ))}
          {["Mon", "Wed", "Fri"].map((l, i) => (
            <text key={l} x={0} y={top + i * 2 * (cell + gap) + cell - 3} fontSize="9" fill="#54545c" fontFamily="var(--font-mono)">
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
                stroke={k === today ? LIME : "transparent"}
                strokeOpacity={0.9}
                onMouseEnter={() => setHover(k)}
                onMouseLeave={() => setHover(null)}
              />
            );
          })}
        </svg>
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
  const hours = Array.from({ length: 24 }, () => ({ all: 0, ok: 0 }));
  for (const [ts, , ok] of m.subs) {
    const h = istHour(ts);
    hours[h].all++;
    if (ok) hours[h].ok++;
  }
  const max = Math.max(1, ...hours.map((h) => h.all));
  const peak = hours.reduce((bi, h, i) => (h.all > hours[bi].all ? i : bi), 0);
  const W = 480;
  const H = 130;
  const bw = W / 24;
  return (
    <Card
      title="Time of day · IST"
      aside={
        hover != null ? (
          <span>
            <span className="text-text">{hourLabel(hover)}–{hourLabel((hover + 1) % 24)}</span> · {hours[hover].all} submissions · <span style={{ color: LIME }}>{hours[hover].ok} ✓</span>
          </span>
        ) : (
          <span>
            peak <span className="text-text">{hourLabel(peak)}–{hourLabel((peak + 1) % 24)}</span>
          </span>
        )
      }
    >
      <svg viewBox={`0 0 ${W} ${H + 18}`} className="w-full" role="img" aria-label="Submissions by IST hour of day">
        {hours.map((h, i) => {
          const ha = (h.all / max) * H;
          const ho = (h.ok / max) * H;
          const night = i < 6 || i >= 22;
          return (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={i * bw} y={0} width={bw} height={H} fill="transparent" />
              <rect x={i * bw + 1.5} y={H - ha} width={bw - 3} height={ha} rx={2} fill={night ? VIOLET : "#ffffff"} fillOpacity={night ? 0.35 : 0.14} />
              <rect x={i * bw + 1.5} y={H - ho} width={bw - 3} height={ho} rx={2} fill={night ? VIOLET : LIME} opacity={hover != null && hover !== i ? 0.5 : 1} />
              {i % 3 === 0 && (
                <text x={i * bw + bw / 2} y={H + 13} textAnchor="middle" fontSize="9" fill="#54545c" fontFamily="var(--font-mono)">
                  {hourLabel(i)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <div className="mt-2 font-mono text-[10px] text-faint">
        <Legend items={[{ c: LIME, t: "day" }, { c: VIOLET, t: "night (10p–6a)" }]} />
      </div>
    </Card>
  );
}

/* ───────────────────────── weekday × hour punch-card ───────────────────────── */

function PunchCard({ m }: { m: Model }) {
  const [hover, setHover] = useState<[number, number] | null>(null);
  const grid = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
  for (const [ts] of m.subs) grid[istWeekday(ts)][istHour(ts)]++;
  const max = Math.max(1, ...grid.flat());
  const cw = 28;
  const ch = 22;
  const left = 34;
  const top = 6;
  const W = left + 24 * cw;
  const H = top + 7 * ch + 16;
  const wd = grid.map((r) => r.reduce((a, b) => a + b, 0));
  const busiest = wd.indexOf(Math.max(...wd));
  return (
    <Card
      title="When I grind · weekday × hour (IST)"
      aside={
        hover ? (
          <span>
            <span className="text-text">{WEEKDAYS[hover[0]]} {hourLabel(hover[1])}</span> · {grid[hover[0]][hover[1]]} submissions
          </span>
        ) : (
          <span>
            busiest day <span className="text-text">{WEEKDAYS[busiest]}</span>
          </span>
        )
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="min-w-[640px] w-full" role="img" aria-label="Submissions by weekday and IST hour">
          {WEEKDAYS.map((d, r) => (
            <text key={d} x={0} y={top + r * ch + ch / 2 + 3} fontSize="10" fill="#8a8a93" fontFamily="var(--font-mono)">
              {d}
            </text>
          ))}
          {Array.from({ length: 24 }).map((_, h) =>
            h % 3 === 0 ? (
              <text key={h} x={left + h * cw + cw / 2} y={top + 7 * ch + 12} textAnchor="middle" fontSize="9" fill="#54545c" fontFamily="var(--font-mono)">
                {hourLabel(h)}
              </text>
            ) : null
          )}
          {grid.map((row, r) =>
            row.map((n, h) => {
              const t = n / max;
              const rad = n ? 3 + Math.sqrt(t) * (Math.min(cw, ch) / 2 - 4) : 1.6;
              return (
                <g key={`${r}-${h}`} onMouseEnter={() => setHover([r, h])} onMouseLeave={() => setHover(null)}>
                  <rect x={left + h * cw} y={top + r * ch} width={cw} height={ch} fill="transparent" />
                  <circle cx={left + h * cw + cw / 2} cy={top + r * ch + ch / 2} r={rad} fill={n ? LIME : "#ffffff"} fillOpacity={n ? 0.25 + 0.75 * Math.sqrt(t) : 0.08} />
                </g>
              );
            })
          )}
        </svg>
      </div>
    </Card>
  );
}

/* ───────────────────────── progress through the 250 ───────────────────────── */

function Progress({ data, m, label }: { data: DsaData; m: Model; label: string }) {
  const total = data.problems.length;
  const solved = data.problems.filter((p) => m.firstSolve.has(p.id)).length;
  const attemptedOnly = new Set(m.subs.map((s) => s[1]));
  const tried = data.problems.filter((p) => attemptedOnly.has(p.id) && !m.firstSolve.has(p.id)).length;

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

  const R = 54;
  const C = 2 * Math.PI * R;
  return (
    <Card title={`${label} progress`} aside={`${tried} attempted, not yet solved`}>
      <div className="grid gap-8 md:grid-cols-[220px_1fr]">
        <div className="flex flex-col items-center gap-5">
          <div className="relative">
            <svg width="150" height="150" viewBox="0 0 140 140" className="-rotate-90">
              <circle cx="70" cy="70" r={R} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="10" />
              <circle cx="70" cy="70" r={R} fill="none" stroke={LIME} strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(solved / total) * C} ${C}`} />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <div className="font-display text-3xl font-semibold tabular-nums">{solved}</div>
                <div className="font-mono text-[10px] text-muted">of {total}</div>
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
                <Bar frac={r.solved / r.total} color={DIFF_COLOR[r.d]} />
              </div>
            ))}
          </div>
        </div>
        <div className="grid content-start gap-x-8 gap-y-3 sm:grid-cols-2">
          {pat.map(([name, r]) => (
            <div key={name}>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-text/90">{name}</span>
                <span className="font-mono text-[11px] text-muted">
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

function Bar({ frac, color }: { frac: number; color: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(frac * 100, frac > 0 ? 3 : 0)}%`, background: color }} />
    </div>
  );
}

/* ───────────────────────── recent submissions ───────────────────────── */

function Recent({ data, m }: { data: DsaData; m: Model }) {
  const [filter, setFilter] = useState<"all" | "ok" | "fail">("all");
  const [limit, setLimit] = useState(25);
  const rows = m.subs.filter((s) => (filter === "all" ? true : filter === "ok" ? s[2] === 1 : s[2] === 0));
  const shown = rows.slice(0, limit);
  // group by IST day for readability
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
        <div className="flex gap-1">
          {(
            [
              ["all", "all"],
              ["ok", "accepted"],
              ["fail", "failed"],
            ] as const
          ).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`rounded-md px-2.5 py-1 transition-colors ${filter === k ? "bg-accent text-black" : "text-muted hover:text-text"}`}>
              {l}
            </button>
          ))}
        </div>
      }
    >
      <div className="space-y-5">
        {groups.map((g) => (
          <div key={g.day}>
            <div className="mb-1 flex items-center gap-3 font-mono text-[11px] text-faint">
              <span>{fmtDayLong(g.day)}</span>
              <span className="h-px flex-1 bg-white/[0.06]" />
              <span>
                {m.perDay.get(g.day)?.solved.size ?? 0} solved · {m.perDay.get(g.day)?.attempts ?? 0} subs
              </span>
            </div>
            <ul>
              {g.items.map((s, i) => {
                const p = m.byId.get(s[1]);
                const first = s[2] === 1 && m.firstSolve.get(s[1]) === s[0];
                return (
                  <li key={i} className="grid grid-cols-[68px_52px_1fr_auto] items-center gap-3 border-b border-white/[0.04] py-2 text-sm last:border-0 sm:grid-cols-[76px_56px_1fr_auto_80px]">
                    <span className="font-mono text-xs text-muted tabular-nums">{fmtClock(s[0])}</span>
                    <span className="font-mono text-xs text-accent2 tabular-nums">{p?.lc ?? "—"}</span>
                    <span className="min-w-0 truncate">
                      {p?.n ?? s[1]}
                      {first && <span className="ml-2 rounded bg-accent/15 px-1.5 py-0.5 font-mono text-[10px] text-accent">first solve</span>}
                    </span>
                    <span className="hidden font-mono text-[11px] sm:block" style={{ color: DIFF_COLOR[p?.d ?? "M"] }}>
                      {DIFF_NAME[p?.d ?? "M"]}
                    </span>
                    <span className="text-right font-mono text-[11px]" style={{ color: s[2] ? LIME : PINK }}>
                      {s[2] ? "Accepted" : shortStatus(s[5])}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {rows.length > limit && (
        <button onClick={() => setLimit((l) => l + 50)} className="mt-5 w-full rounded-lg border border-white/[0.08] py-2 font-mono text-xs text-muted transition-colors hover:border-accent/40 hover:text-accent">
          show more ({rows.length - limit} left)
        </button>
      )}
    </Card>
  );
}

function shortStatus(s: string): string {
  return s
    .replace("Wrong Answer", "Wrong ans.")
    .replace("Time Limit Exceeded", "TLE")
    .replace("Memory Limit Exceeded", "MLE")
    .replace("Output Limit Exceeded", "OLE")
    .replace("Runtime Error", "Runtime err.")
    .replace("Compile Error", "Compile err.");
}
