/** Shared types + IST time helpers for the /dsa page. All bucketing is Asia/Kolkata (UTC+5:30, no DST). */

export interface DsaProblem {
  id: string; // neetcode slug
  n: string; // name
  lc: number | null; // LeetCode number
  d: "E" | "M" | "H";
  p: string; // pattern
  c150: boolean; // in NeetCode 150
  s: string; // LeetCode slug
}

/** [ts(ms,UTC), problemId, accepted(0|1), language, runtimeMs, statusText] */
export type DsaSub = [number, string, 0 | 1, string, number, string];

export interface DsaData {
  generatedAt: number;
  problems: DsaProblem[];
  submissions: DsaSub[];
  otherSubmissions: number;
  lastSyncAt: number | null;
  stale: boolean;
  syncing: boolean;
}

export const IST_MS = 5.5 * 3600_000;
export const DAY_MS = 86400_000;

/** A Date whose *UTC* getters read as IST wall-clock. */
const shifted = (ts: number) => new Date(ts + IST_MS);

export const istDayKey = (ts: number) => shifted(ts).toISOString().slice(0, 10);
export const istHour = (ts: number) => shifted(ts).getUTCHours();
/** 0 = Monday … 6 = Sunday */
export const istWeekday = (ts: number) => (shifted(ts).getUTCDay() + 6) % 7;

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function fmtClock(ts: number): string {
  const d = shifted(ts);
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  return `${((h + 11) % 12) + 1}:${m} ${h < 12 ? "AM" : "PM"}`;
}

export function fmtDay(key: string): string {
  const [, m, d] = key.split("-").map(Number);
  return `${d} ${MON[m - 1]}`;
}

export function fmtDayLong(key: string): string {
  const dt = new Date(key + "T00:00:00Z");
  return `${WEEKDAYS[(dt.getUTCDay() + 6) % 7]}, ${fmtDay(key)} ${dt.getUTCFullYear()}`;
}

export function fmtStamp(ts: number): string {
  return `${fmtDay(istDayKey(ts))} · ${fmtClock(ts)}`;
}

export function hourLabel(h: number): string {
  return `${((h + 11) % 12) + 1} ${h < 12 ? "AM" : "PM"}`;
}

export function ago(ts: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.round(s / 60)}m ago`;
  if (s < 86400) return `${Math.round(s / 3600)}h ago`;
  return `${Math.round(s / 86400)}d ago`;
}

/** `n` IST day keys ending today, oldest first. */
export function lastDays(n: number, now = Date.now()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(istDayKey(now - i * DAY_MS));
  return out;
}

export function addDays(key: string, n: number): string {
  return new Date(Date.parse(key + "T00:00:00Z") + n * DAY_MS).toISOString().slice(0, 10);
}

/** UTC ms of 00:00 IST on the given IST day key. */
export const istDayStart = (key: string) => Date.parse(key + "T00:00:00Z") - IST_MS;

export function fmtDur(ms: number): string {
  const min = Math.round(ms / 60_000);
  if (min < 60) return `${min}m`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export const lcUrl =(p?: { s?: string }) => (p?.s ? `https://leetcode.com/problems/${p.s}/` : undefined);
