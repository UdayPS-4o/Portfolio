import { clamp } from "../_shared/kit";
/* The scroll-to-depth map. Depth n means "resting at stop n"; between stops everything grows tenfold. */
export const EXP = [7, 6, 4, 0, -1, -2, -5, -10, 7];
export const LAST = 8;
const H = 0.95,
  T = 0.6,
  TOTAL = LAST * (H + T) + H * 0.6;
export const HEIGHT_VH = Math.round((TOTAL + 1) * 100);
/** Scroll fraction at the middle of stop i. */
export const HOLD = (i: number) => (i === 0 ? 0 : i === LAST ? 1 : (i * (H + T) + H * 0.42) / TOTAL);
export function depthAt(p: number) {
  const u = clamp(p) * TOTAL,
    i = Math.min(LAST, Math.floor(u / (H + T))),
    r = u - i * (H + T),
    k = clamp(r / H);
  const lo = i === 0 ? 0 : -0.05,
    hi = i === LAST ? 0 : 0.07;
  if (i === LAST) return i + lo * (1 - clamp(r / (H * 0.45)));
  if (r <= H) return i + lo + (hi - lo) * k;
  const t = (r - H) / T,
    e = t * t * (3 - 2 * t) * 0.6 + t * 0.4;
  return i + hi + (1 - 0.05 - hi) * e;
}
/** 0..1 progress through the hold of stop i, for text that steps while you rest there. */
export const holdAt = (p: number, i: number) => clamp((clamp(p) * TOTAL - i * (H + T)) / H);
const U: [number, string][] = [
  [1e3, "km"],
  [1, "m"],
  [1e-2, "cm"],
  [1e-3, "mm"],
  [1e-6, "µm"],
  [1e-9, "nm"],
  [1e-12, "pm"],
];
export function metres(m: number) {
  const [k, n] = U.find(([q]) => m >= q * 0.999) ?? U[6],
    v = m / k;
  return `${v >= 100 ? (Math.round(v / 10) * 10).toLocaleString("en-US") : v >= 10 ? Math.round(v) : v.toFixed(1).replace(/\.0$/, "")} ${n}`;
}
