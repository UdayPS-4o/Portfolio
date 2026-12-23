import { clamp, smooth, span } from "../_shared/kit";

/** Order of the flight. Weights are relative scroll lengths. */
export type SceneId =
  | "hero"
  | "about"
  | "akin"
  | "tradyon"
  | "delivo"
  | "fieldops"
  | "ehr"
  | "ecommerce"
  | "ticketing"
  | "copytrading"
  | "skills"
  | "contact";

export const SCENE_IDS: SceneId[] = [
  "hero",
  "about",
  "akin",
  "tradyon",
  "delivo",
  "fieldops",
  "ehr",
  "ecommerce",
  "ticketing",
  "copytrading",
  "skills",
  "contact",
];
const WEIGHT: Record<SceneId, number> = {
  hero: 0.7,
  about: 1,
  akin: 1.35,
  tradyon: 1.35,
  delivo: 1,
  fieldops: 0.95,
  ehr: 1.15,
  ecommerce: 0.95,
  ticketing: 0.95,
  copytrading: 0.95,
  skills: 1.15,
  contact: 0.7,
};
export const PAIRED: Partial<Record<SceneId, true>> = { akin: true, tradyon: true, ehr: true };
export const PAGE_VH = 1400;

const total = SCENE_IDS.reduce((a, id) => a + WEIGHT[id], 0);
let acc = 0;
export const RANGES = SCENE_IDS.map((id) => {
  const a = acc / total;
  acc += WEIGHT[id];
  return [a, acc / total] as const;
});
const HW = 0.019; // half width of a flight between two scenes
const LAST = SCENE_IDS.length - 1;

export type Place = { i: number; t: number; h: number; m: number };
const holdOf = (i: number) => [i === 0 ? 0 : RANGES[i][0] + HW, i === LAST ? 1 : RANGES[i][1] - HW] as const;

/** scene index, flight 0..1 towards the next scene, hold 0..1, second-shape morph 0..1 */
export function locate(p: number, cut = false): Place {
  let i = RANGES.findIndex((r) => p < r[1]);
  if (i < 0) i = LAST;
  let t = 0;
  if (!cut) {
    if (i > 0 && p < RANGES[i][0] + HW) {
      i -= 1;
      t = span(p, RANGES[i][1] - HW, RANGES[i][1] + HW);
    } else if (i < LAST && p > RANGES[i][1] - HW) t = span(p, RANGES[i][1] - HW, RANGES[i][1] + HW);
  }
  const [a, b] = holdOf(i);
  const h = t > 0 ? 1 : clamp((p - a) / (b - a));
  const m = PAIRED[SCENE_IDS[i]] ? (cut ? (h > 0.5 ? 1 : 0) : smooth(span(h, 0.32, 0.74))) : 0;
  return { i, t, h, m };
}

/** Resting scroll fraction for a scene. */
export function restOf(i: number): number {
  if (i <= 0) return 0;
  if (i >= LAST) return 1;
  const [a, b] = holdOf(i);
  return a + (b - a) * (PAIRED[SCENE_IDS[i]] ? 0.24 : SCENE_IDS[i] === "skills" ? 0.3 : 0.45);
}
/** How present a scene's text is, 0..1, and which side of its hold we are on. */
export function presence(p: number, i: number, cut = false): { v: number; dir: number } {
  const [a, b] = holdOf(i);
  if (cut) return { v: p >= RANGES[i][0] && (p < RANGES[i][1] || i === LAST) ? 1 : 0, dir: 0 };
  const e = 0.011;
  const vin = i === 0 ? 1 : smooth(span(p, a - e, a + e * 0.35));
  const vout = i === LAST ? 1 : 1 - smooth(span(p, b - e * 0.35, b + e));
  return { v: Math.min(vin, vout), dir: vin < 1 ? -1 : vout < 1 ? 1 : 0 };
}
