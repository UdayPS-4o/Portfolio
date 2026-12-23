import { clamp, lerp, smooth } from "../../_shared/kit";

/* The floor plan: every stop, where the camera rests and how the film frame is cut. */
export type StopId =
  | "facade"
  | "lobby"
  | "lift"
  | "delivo"
  | "tradyon"
  | "akin"
  | "fieldops"
  | "ehr"
  | "ecommerce"
  | "ticketing"
  | "copytrading"
  | "keys"
  | "desk";
export type Stop = { id: StopId; label: string; a: number; b: number; rest: number; matte: string };

const S = (id: StopId, label: string, a: number, b: number, matte: string): Stop => ({
  id,
  label,
  a,
  b,
  rest: a + (b - a) * 0.55,
  matte,
});
export const STOPS: Stop[] = [
  S("facade", "Entrance", 0, 0.045, "#6e1423"),
  S("lobby", "Lobby: about Uday", 0.1, 0.152, "#6e1423"),
  S("lift", "Lift", 0.188, 0.215, "#4a2d59"),
  S("delivo", "2023: Delivo", 0.255, 0.315, "#a9ccd6"),
  S("tradyon", "2025: Tradyon", 0.365, 0.425, "#d9a441"),
  S("akin", "Now: Akin", 0.475, 0.535, "#f2b8c6"),
  S("fieldops", "Field Operations Platform", 0.575, 0.602, "#a9ccd6"),
  S("ehr", "EHR Automation", 0.625, 0.652, "#f2b8c6"),
  S("ecommerce", "E-commerce Automation", 0.675, 0.702, "#d9a441"),
  S("ticketing", "High-Concurrency Ticketing", 0.725, 0.752, "#c3b0d0"),
  S("copytrading", "Real-Time Copy Trading", 0.775, 0.802, "#a9ccd6"),
  S("keys", "Key wall: skills", 0.85, 0.905, "#6e1423"),
  S("desk", "Front desk: contact", 0.94, 1, "#6e1423"),
];
export const stopIndex = (p: number) => {
  let best = 0,
    d = 9;
  STOPS.forEach((s, i) => {
    const q = p < s.a ? s.a - p : p > s.b ? p - s.b : 0;
    if (q < d) {
      d = q;
      best = i;
    }
  });
  return best;
};

export const F = [0, 9, 18, 27]; // storey heights
export const WALL = (k: number) => -46 - 7 * k; // service corridor doors
export const DESK_Z = -86.5,
  KEY_Z = -92;

/* p, z, y, tan of half vertical view, tan of half horizontal view */
type Key = [number, number, number, number, number];
const K: Key[] = [
  [0, 34, 10.3, 0.352, 0.4],
  [0.045, 31, 10.1, 0.372, 0.4],
  [0.072, 6, 2.3, 0.42, 0.34],
  [0.084, 0, 1.7, 0.42, 0.34],
  [0.1, -8.4, 2.15, 0.4, 0.36],
  [0.152, -9.6, 2.15, 0.4, 0.36],
  [0.165, -15.5, 2.05, 0.42, 0.36],
  [0.18, -23.6, 1.7, 0.5, 0.36],
  [0.188, -26.4, 1.62, 0.66, 0.68],
  [0.215, -26.5, 1.62, 0.66, 0.68],
  [0.24, -26.7, F[1] + 1.6, 0.6, 0.42],
  [0.255, -31, F[1] + 1.9, 0.4, 0.36],
  [0.315, -31.8, F[1] + 1.9, 0.4, 0.36],
  [0.33, -26.7, F[1] + 1.6, 0.6, 0.42],
  [0.35, -26.7, F[2] + 1.6, 0.6, 0.42],
  [0.365, -31, F[2] + 1.9, 0.4, 0.36],
  [0.425, -31.8, F[2] + 1.9, 0.4, 0.36],
  [0.44, -26.7, F[2] + 1.6, 0.6, 0.42],
  [0.46, -26.7, F[3] + 1.6, 0.6, 0.42],
  [0.475, -31, F[3] + 1.9, 0.4, 0.36],
  [0.535, -31.8, F[3] + 1.9, 0.4, 0.36],
  ...[0, 1, 2, 3, 4].flatMap((k): Key[] => [
    [0.575 + 0.05 * k, WALL(k) + 3.1, F[3] + 1.92, 0.6, 0.42],
    [0.602 + 0.05 * k, WALL(k) + 2.3, F[3] + 2.02, 0.62, 0.42],
    [0.6115 + 0.05 * k, WALL(k) - 0.7, F[3] + 2.32, 0.56, 0.42],
  ]),
  [0.835, -83, F[3] + 2.1, 0.42, 0.6],
  [0.85, -87.5, F[3] + 2.18, 0.44, 0.45],
  [0.905, -87.8, F[3] + 2.18, 0.44, 0.45],
  [0.94, -82.9, F[3] + 1.95, 0.36, 0.53],
  [1, -82.5, F[3] + 1.95, 0.36, 0.53],
];
export type Cam = { z: number; y: number; tv: number; th: number };
export function camAt(p: number, out: Cam) {
  let i = 0;
  while (i < K.length - 2 && p > K[i + 1][0]) i++;
  const a = K[i],
    b = K[i + 1],
    raw = clamp((p - a[0]) / (b[0] - a[0]));
  const t = Math.abs(b[1] - a[1]) < 1.5 && Math.abs(b[2] - a[2]) < 1 ? raw : lerp(raw, smooth(raw), 0.75);
  out.z = lerp(a[1], b[1], t);
  out.y = lerp(a[2], b[2], t);
  out.tv = lerp(a[3], b[3], t);
  out.th = lerp(a[4], b[4], t);
}

export type Rect = { x: number; y: number; w: number; h: number };
const TOP = 72,
  FOOT = 54;
/* Three layouts. hotel.module.css asks the same questions in its media queries.
   wide: a card on each side of the picture. stack: picture above, card below (upright phones and tablets).
   low: picture on the left, card on the right (a phone on its side). */
export type Mode = "wide" | "stack" | "low";
export const modeOf = (W: number, H: number): Mode =>
  W <= 500 || W <= H || (W < 820 && H >= 560) ? "stack" : H < 560 ? "low" : "wide";
/** In the stack layout: how tall each stop's card is, measured by the page. The picture gets all the rest. */
export const cardHeight: Partial<Record<StopId, number>> = {};
const BARE: StopId[] = ["facade", "lift", "keys"]; // text straight on the matte: it keeps a gap, the cards sit on the frame
function rectOf(id: StopId, W: number, H: number, mode: Mode, o: Rect) {
  const c = (w: number, h: number) => {
    o.w = w;
    o.h = h;
    o.x = (W - w) / 2;
    o.y = TOP;
  };
  if (mode === "stack") {
    const h = H - TOP - FOOT - (cardHeight[id] ?? H * 0.45) + (BARE.includes(id) ? -8 : 10);
    c(id === "lift" ? Math.min((W - 24) * 0.92, h * 0.95) : W - 24, Math.max(H * 0.28, h));
    return;
  }
  if (mode === "low") {
    o.x = 12;
    o.y = 12;
    o.w = W * 0.52 - 20;
    o.h = H - 24;
    return;
  }
  if (id === "facade") c(W * 0.955, H * 0.62);
  else if (id === "lobby") c(W * 0.955, H * 0.44);
  else if (id === "lift") c(W * 0.36, H - TOP - 28);
  else if (id === "keys") c(W * 0.955, H * 0.47);
  else if (id === "desk") c(W * 0.74, H * 0.43);
  else if (id === "delivo" || id === "tradyon" || id === "akin") c(W * 0.45, H - TOP - 28);
  else c(W * 0.4, H - TOP - 28);
}
const ra: Rect = { x: 0, y: 0, w: 0, h: 0 },
  rb: Rect = { x: 0, y: 0, w: 0, h: 0 };
export function frameAt(p: number, W: number, H: number, out: Rect) {
  let i = 0;
  while (i < STOPS.length - 1 && p >= STOPS[i + 1].a) i++;
  const n = Math.min(i + 1, STOPS.length - 1);
  const mode = modeOf(W, H);
  rectOf(STOPS[i].id, W, H, mode, ra);
  rectOf(STOPS[n].id, W, H, mode, rb);
  const t = n === i ? 0 : smooth((p - STOPS[i].b) / (STOPS[n].a - STOPS[i].b));
  out.x = lerp(ra.x, rb.x, t);
  out.y = lerp(ra.y, rb.y, t);
  out.w = lerp(ra.w, rb.w, t);
  out.h = lerp(ra.h, rb.h, t);
  // between stops the mattes pull back so the travel itself fills the screen
  const b = Math.pow(Math.sin(t * Math.PI), 3) * 0.9,
    low = mode === "low",
    fw = mode === "wide" ? W * 0.955 : W - 24,
    fh = low ? H - 24 : H - TOP - (mode === "stack" ? 62 : 28);
  if (low) out.w = lerp(out.w, fw, b);
  else if (i !== 3 && i !== 4 && i !== 2) {
    out.w = lerp(out.w, fw, b);
    out.x = (W - out.w) / 2;
    out.h = lerp(out.h, fh, b);
  }
}
