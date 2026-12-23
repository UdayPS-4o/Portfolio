import { clamp, lerp, smooth, span } from "../../_shared/kit";

/** The highway heads along -Z. `d` is distance driven; x and y are functions of d. */
export const roadX = (d: number) => 24 * Math.sin(d * 0.011) + 7 * Math.sin(d * 0.027 + 1);
export const roadY = (d: number) =>
  2 + 1.1 * Math.sin(d * 0.021) + 21 * smooth(span(d, 262, 345)) - 15 * smooth(span(d, 402, 500));
export const heading = (d: number) => Math.atan2(-(roadX(d + 1) - roadX(d - 1)) / 2, 1);
export const pitch = (d: number) => Math.atan2((roadY(d + 2) - roadY(d - 2)) / 4, 1);

export const RIVER = { a: 192, b: 236 };

export type Cam = {
  az: number;
  dist: number;
  h: number;
  lx: number;
  ly: number;
  lz: number;
  /** +1: subject sits right of centre (panel left). -1: the reverse. */ side: number;
};
export type Stop = {
  id: string;
  label: string;
  p: number;
  d: number;
  cam: Cam;
  hold: number;
  group: string;
  /** framing for the upright layout, where it differs */ up?: Partial<Cam>;
};

const c = (az: number, dist: number, h: number, lx: number, ly: number, lz: number, side: number): Cam => ({
  az,
  dist,
  h,
  lx,
  ly,
  lz,
  side,
});

export const STOPS: Stop[] = [
  {
    id: "start",
    label: "Start",
    group: "start",
    p: 0,
    d: 24,
    hold: 0.026,
    cam: c(-0.36, 12.2, 2.7, 0.5, 2.75, 0, 1),
    up: { dist: 13.6, ly: 2.5 },
  },
  {
    id: "about",
    label: "About",
    group: "about",
    p: 0.105,
    d: 92,
    hold: 0.02,
    cam: c(1.36, 14.6, 2.7, 0, 2.6, 0.3, -1.5),
  },
  {
    id: "delivo",
    label: "Delivo",
    group: "delivo",
    p: 0.2,
    d: 166,
    hold: 0.021,
    cam: c(0.15, 17.5, 6.6, 2.9, 3.1, -6, 1),
  },
  {
    id: "tradyon",
    label: "Tradyon",
    group: "tradyon",
    p: 0.295,
    d: 266,
    hold: 0.021,
    cam: c(2.84, 18.8, 2.6, 1.6, 4.4, 1.5, -1),
  },
  {
    id: "akin",
    label: "Akin",
    group: "akin",
    p: 0.39,
    d: 362,
    hold: 0.021,
    cam: c(-0.5, 16.5, 4.2, 0, 3.6, -6, 1),
  },
  {
    id: "fieldops",
    label: "Projects",
    group: "projects",
    p: 0.475,
    d: 440,
    hold: 0.017,
    cam: c(-0.12, 20, 4.4, 4.9, 4.1, -7, 1),
    up: { dist: 17, lx: 4.4, ly: 3.5 },
  },
  {
    id: "ehr",
    label: "EHR",
    group: "projects",
    p: 0.545,
    d: 484,
    hold: 0.017,
    cam: c(0.04, 18.5, 1.9, -3.9, 4.8, -7, -1),
    up: { dist: 16.5, lx: -4.1, ly: 4 },
  },
  {
    id: "ecommerce",
    label: "Checkout",
    group: "projects",
    p: 0.615,
    d: 528,
    hold: 0.017,
    cam: c(-0.12, 20, 10.5, 5.6, 3.6, -7, 1),
    up: { dist: 19, ly: 3 },
  },
  {
    id: "ticketing",
    label: "Ticketing",
    group: "projects",
    p: 0.685,
    d: 572,
    hold: 0.017,
    cam: c(0.2, 18.5, 5.4, -4.5, 4.2, -7, -1),
    up: { dist: 17.5, lx: -4.2, ly: 3.7, az: 0.1 },
  },
  {
    id: "copytrading",
    label: "Copy trading",
    group: "projects",
    p: 0.755,
    d: 616,
    hold: 0.017,
    cam: c(-0.2, 19.5, 2.1, 5.2, 4.7, -7, 1),
    up: { dist: 17, lx: 4.8, ly: 3.8 },
  },
  {
    id: "skills",
    label: "Skills",
    group: "skills",
    p: 0.865,
    d: 700,
    hold: 0.03,
    cam: c(0.2, 9.2, 3.1, 0, 2.45, 2, -1),
    up: { dist: 8.9, lx: 0.3, ly: 2.5 },
  },
  {
    id: "contact",
    label: "Contact",
    group: "contact",
    p: 1,
    d: 792,
    hold: 0.045,
    cam: c(-0.3, 14.5, 3.9, 0, 3.5, -3, 1),
    up: { dist: 17, h: 5.3, ly: 3.7 },
  },
];

const UP: Cam[] = STOPS.map((s) => ({ ...s.cam, ...s.up }));
const CREEP = 1.3;
export const cur: Cam & { d: number; near: number; travel: number } = {
  ...STOPS[0].cam,
  d: 24,
  near: 0,
  travel: 0,
};

/** Writes the truck distance and camera pose for scroll fraction p into `cur`. */
export function sample(p: number, upright = false) {
  let i = 0;
  while (i < STOPS.length - 1 && p > STOPS[i + 1].p - STOPS[i + 1].hold) i++;
  const a = STOPS[i],
    b = STOPS[Math.min(i + 1, STOPS.length - 1)];
  const outA = a.p + a.hold;
  if (p <= outA || a === b) {
    const cam = upright ? UP[i] : a.cam;
    cur.az = cam.az;
    cur.dist = cam.dist;
    cur.h = cam.h;
    cur.lx = cam.lx;
    cur.ly = cam.ly;
    cur.lz = cam.lz;
    cur.side = cam.side;
    cur.d = a.d + clamp((p - a.p) / a.hold, -1, 1) * CREEP;
    cur.near = i;
    cur.travel = 0;
    return cur;
  }
  const t = clamp((p - outA) / (b.p - b.hold - outA)),
    e = smooth(t),
    bump = Math.sin(Math.PI * t);
  const far = Math.min(1, (b.d - a.d) / 70);
  cur.d = lerp(a.d + CREEP, b.d - CREEP, lerp(t, e, 0.8));
  const k = smooth(e),
    A = upright ? UP[i] : a.cam,
    B = upright ? UP[i + 1] : b.cam;
  cur.az = lerp(A.az, B.az, k);
  cur.dist = lerp(A.dist, B.dist, k) + bump * 7 * far;
  cur.h = lerp(A.h, B.h, k) + bump * 3.6 * far;
  cur.lx = lerp(A.lx, B.lx, k);
  cur.ly = lerp(A.ly, B.ly, k);
  cur.lz = lerp(A.lz, B.lz, k) - bump * 3 * far;
  cur.side = lerp(A.side, B.side, k);
  cur.near = t < 0.5 ? i : i + 1;
  cur.travel = bump;
  return cur;
}

/** 0..1 visibility of stop i's board at p. */
export function boardAt(i: number, p: number) {
  const s = STOPS[i],
    dist = Math.abs(p - s.p) - s.hold;
  if ((i === 0 && p < s.p) || (i === STOPS.length - 1 && p > s.p)) return 1;
  return 1 - smooth(span(dist, 0, 0.0115));
}
