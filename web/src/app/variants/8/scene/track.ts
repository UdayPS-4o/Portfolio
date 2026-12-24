import * as THREE from "three";
import { STOPS, stopIndex } from "../stops";
import { C, D, R, V, type Kit } from "./lib";

type CP = { p: THREE.Vector3; up: THREE.Vector3; rail: boolean };
const LOOP_R = 3.3;
export const N = STOPS.length;

/** One continuous path for the centre of the big marble, through every machine in the order of STOPS. */
export function createTrack() {
  const cps: CP[] = [],
    T: number[] = Array(N).fill(0), // height of each floor
    markA: number[] = [],
    markB: number[] = [],
    markRest: number[] = [];
  let i = 0,
    rail = true;
  const UP = V(0, 1, 0);
  const at = (x: number, h: number, z: number, up?: THREE.Vector3) =>
    cps.push({ p: V(i * D + x, T[i] + h, z), up: up ?? UP, rail });
  /** The next floor lies so low that the marble arrives `h0` above it. */
  const station = (id: string, h0: number, drop = 0.4) => {
    i = stopIndex(id);
    T[i] = i ? cps[cps.length - 1].p.y - drop - h0 : 0;
  };
  const A = () => (markA[i] = cps.length - 1),
    REST = () => (markRest[i] = cps.length - 1),
    B = () => (markB[i] = cps.length - 1);
  const helix = (cx: number, h: number, z: number, r: number, turns: number, drop: number) => {
    for (let k = 0; k <= turns * 12; k++) {
      const a = -Math.PI / 2 + (k / 12) * Math.PI * 2;
      at(
        cx + Math.cos(a) * r,
        h - (drop * k) / (turns * 12),
        z + r + Math.sin(a) * r,
        V(-Math.cos(a) * 0.3, 1, -Math.sin(a) * 0.3),
      );
    }
  };
  const loop = (cx: number, y: number, z: number, wide: number) => {
    for (let k = 0; k <= 24; k++) {
      const a = -Math.PI / 2 + (k / 24) * Math.PI * 2;
      at(
        cx + Math.cos(a) * LOOP_R,
        y + LOOP_R + Math.sin(a) * LOOP_R,
        z - (k / 24) * wide,
        V(-Math.cos(a), -Math.sin(a), 0),
      );
    }
  };
  /** A gentle run along the front of a machine: arrive, rest, leave. */
  const front = (hs: [number, number, number], z: number) => {
    at(-10, hs[0], z - 0.6);
    A();
    at(-5, (hs[0] + hs[1]) / 2, z);
    at(0, hs[1], z + 0.2);
    REST();
    at(5, (hs[1] + hs[2]) / 2, z);
    at(10, hs[2], z - 0.6);
    B();
  };

  station("intro", 1.6, 0);
  at(-7.4, 1.62, 5.2);
  A();
  REST();
  at(-2, 1.55, 5.4);
  at(4, 1.45, 5.4);
  at(9.5, 1.3, 4.6);
  B();
  at(14, 1.1, 2);

  station("about", 11.6);
  at(-12, 11.2, 0.2);
  at(-8.4, 10.7, 0.2);
  A();
  at(0, 10.35, 0.2);
  REST();
  at(7, 10.05, 0.2);
  B();
  helix(12.6, 9.2, 0, 2.6, 2, 7);

  station("experience", 1.7);
  front([1.7, 1.5, 1.3], 4);
  station("akin", 1.7, 0.5);
  front([1.6, 1.3, 1.1], 5.6);
  station("tradyon", 1.8, 0.5);
  at(-10, 2.1, 5.2);
  A();
  at(-5, 1.6, 5.8);
  at(0, 1.1, 6);
  REST();
  at(5, 1.5, 5.8);
  at(10, 1.1, 5);
  B();
  station("delivo", 1.6, 0.5);
  front([1.5, 1.25, 1.1], 7.4);

  station("projects", 10.2, 0.3);
  at(-14, 10, 0);
  at(-10.6, 9.6, 0);
  A();
  at(0, 9.4, 0);
  REST();
  at(10.6, 9.2, 0);
  B();
  helix(16, 8.6, -1, 2.6, 2, 6.6);

  station("fieldops", 1.8, 0.4);
  front([1.7, 1.35, 1.1], 6);
  station("ehr", 1.6, 0.4);
  front([1.45, 1.2, 1.05], 6);
  at(13.4, 0.95, 3);
  loop(17, 0.88, 1.6, 1.9);
  at(20.4, 0.88, -0.2);
  station("ecommerce", 0.8, 0);
  at(-14, 1.5, 2);
  front([1.5, 1.2, 1.05], 5.4);
  station("ticketing", 1.4, 0.4);
  at(-11, 1.4, 6);
  A();
  at(-6, 1.2, 9.6);
  at(0, 1.05, 10.8);
  REST();
  at(6, 1, 9.6);
  at(11, 0.95, 6);
  B();
  station("copytrading", 1.6, 0.4);
  front([1.5, 1.2, 1], 5.4);

  station("skills", 16.4, 0.4);
  at(-9.8, 16, 0.95);
  at(-3.4, 15.4, 0.95);
  A();
  rail = false;
  at(-1.2, 14.8, 0.95);
  for (let k = 0; k < 9; k++) {
    if (k === 4) REST();
    // it stops in the gap left of the MySQL peg, where it hides no label
    at(k === 3 ? 0.3 : k % 2 ? 0.95 : -0.75, k === 3 ? 10.3 : 13.6 - k * 1.35, 0.95);
    at(k === 3 ? -0.95 : 0.1, k === 3 ? 9.35 : 13.1 - k * 1.35, 1.05);
  }
  at(0.6, 1.6, 1.2);
  rail = true;
  at(2.5, 1.35, 2);
  at(9, 1.2, 2.5);
  B();

  station("education", 10.8, 0.5);
  at(-13, 10.9, 0);
  at(-9.2, 10.6, 0);
  A();
  at(0, 10.2, 0);
  REST();
  at(9.2, 9.8, 0);
  B();
  helix(14, 9.1, 0, 2.6, 2, 7);
  station("contact", 1.8, 0.4);
  at(-10, 1.9, 4.6);
  A();
  at(-5, 1.6, 5.2);
  at(-0.6, 1.25, 5.4);
  REST();
  B();

  const curve = new THREE.CatmullRomCurve3(
    cps.map((c) => c.p),
    false,
    "centripetal",
  );
  const n = cps.length,
    M = n * 16,
    P: THREE.Vector3[] = [],
    U: THREE.Vector3[] = [],
    S: number[] = [0],
    on: boolean[] = [];
  for (let k = 0; k <= M; k++) {
    const t = k / M,
      f = t * (n - 1),
      j = Math.min(n - 2, Math.floor(f));
    P.push(curve.getPoint(t));
    U.push(
      cps[j].up
        .clone()
        .lerp(cps[j + 1].up, f - j)
        .normalize(),
    );
    on.push(cps[j].rail && cps[j + 1].rail);
    if (k) S.push(S[k - 1] + P[k].distanceTo(P[k - 1]));
  }
  const len = S[M],
    lenOf = (cp: number) => S[Math.round((cp / (n - 1)) * M)],
    a = markA.map(lenOf),
    b = markB.map(lenOf),
    rest = markRest.map(lenOf);
  const find = (s: number) => {
    let lo = 0,
      hi = M;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (S[m] <= s) lo = m;
      else hi = m;
    }
    return lo;
  };
  const point = (s: number, out: THREE.Vector3) => {
    const x = Math.max(0, Math.min(len, s)),
      k = find(x);
    return out.copy(P[k]).lerp(P[k + 1], (x - S[k]) / (S[k + 1] - S[k] || 1));
  };
  const _b = V();
  const tangent = (s: number, out: THREE.Vector3, w = 0.15) => {
    point(s + w, out);
    return out.sub(point(s - w, _b)).normalize();
  };
  const upAt = (s: number, out: THREE.Vector3) => out.copy(U[find(Math.max(0, Math.min(len, s)))]);
  return {
    T,
    a,
    b,
    rest,
    len,
    point,
    tangent,
    upAt,
    onRail: (s: number) => on[find(Math.max(0, Math.min(len, s)))],
  };
}
export type Track = ReturnType<typeof createTrack>;

const GROOVE = [
  C.tomato,
  C.cobalt,
  C.sun,
  C.cobalt,
  C.tomato,
  C.sun,
  C.tomato,
  C.green,
  C.tomato,
  C.sun,
  C.tomato,
  C.cobalt,
  C.sun,
  C.tomato,
  C.cobalt,
];
/** Machines the marble rolls over the top of: no posts through them. */
const OVER: Record<string, number> = { about: 8.2, projects: 12, skills: 12, education: 9.8 };

/** A wooden channel with a painted groove, on turned posts. One group for each stop, so far ones can be left out. */
export function buildChannel(track: Track, kit: Kit) {
  const groups = Array.from({ length: N }, () => new THREE.Group()),
    root = new THREE.Group();
  root.add(...groups);
  // cross-section: [across, up, across, up] for each flat side of the wood, then the points of the round groove
  const r = R + 0.05,
    E = 0.95,
    TOP = -0.12,
    LOW = -1,
    gx = Math.sqrt(r * r - TOP * TOP);
  const wood: [number, number, number, number][] = [
    [-E, TOP, -E, LOW],
    [-E, LOW, E, LOW],
    [E, LOW, E, TOP],
    [E, TOP, gx, TOP],
    [-gx, TOP, -E, TOP],
  ];
  const a0 = Math.atan2(TOP, gx),
    groove = Array.from({ length: 9 }, (_, k) => a0 - ((Math.PI + 2 * a0) * k) / 8);
  const p = V(),
    t = V(),
    u = V(),
    s = V();
  type Buf = { pos: number[]; nor: number[]; uv: number[]; idx: number[]; ring: number };
  const fresh = (): Buf => ({ pos: [], nor: [], uv: [], idx: [], ring: 0 });
  let W = fresh(),
    G = fresh(),
    cur = -1;
  const put = (b: Buf, x: number, y: number, nx: number, ny: number, tu: number, tv: number) => {
    b.pos.push(p.x + s.x * x + u.x * y, p.y + s.y * x + u.y * y, p.z + s.z * x + u.z * y);
    b.nor.push(s.x * nx + u.x * ny, s.y * nx + u.y * ny, s.z * nx + u.z * ny);
    b.uv.push(tu, tv);
  };
  const flush = (i: number) => {
    for (const [b, m] of [
      [W, kit.mats.birch],
      [G, kit.paint(GROOVE[i % GROOVE.length], 0.35)],
    ] as const) {
      if (!b.idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute("normal", new THREE.Float32BufferAttribute(b.nor, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2));
      g.setIndex(b.idx);
      const o = kit.mesh(g, m);
      groups[i].add(o);
    }
    W = fresh();
    G = fresh();
  };
  const ds = 0.34;
  let open = false,
    lastPost = -99;
  for (let d = 0; d <= track.len; d += ds) {
    track.point(d, p);
    const i = Math.max(0, Math.min(N - 1, Math.round(p.x / D))),
      on = track.onRail(d);
    if (i !== cur) {
      if (cur >= 0) {
        flush(cur);
        if (on && open) {
          // start the next piece one step back, so that there is no gap
          track.point(d - ds, p);
          ring(d - ds, false);
        }
      }
      cur = i;
      track.point(d, p);
    }
    if (!on) {
      open = false;
      continue;
    }
    ring(d, open && W.ring > 0);
    open = true;
    const h = p.y + LOW - track.T[i],
      lx = Math.abs(p.x - i * D),
      over = OVER[STOPS[i].id];
    if (d - lastPost > 6 && u.y > 0.8 && h > 0.15 && !(over && lx < over && h > 5)) {
      lastPost = d;
      kit.add(kit.cyl(0.2, 0.24, h, kit.mats.birch, 14), groups[i], p.x, track.T[i] + h / 2, p.z);
      kit.add(kit.cyl(0.62, 0.7, 0.24, kit.mats.birch, 22), groups[i], p.x, track.T[i] + 0.12, p.z);
    }
  }
  flush(cur);
  function ring(d: number, join: boolean) {
    track.tangent(d, t);
    track.upAt(d, u);
    s.crossVectors(t, u).normalize();
    u.crossVectors(s, t).normalize();
    for (const [x0, y0, x1, y1] of wood) {
      const l = Math.hypot(x1 - x0, y1 - y0),
        b = W.pos.length / 3,
        f = x0 === x1 ? [Math.sign(x0), 0] : [0, y0 === LOW ? -1 : 1];
      put(W, x0, y0, f[0], f[1], d * 0.14, 0);
      put(W, x1, y1, f[0], f[1], d * 0.14, l * 0.14);
      if (join) {
        const o = b - wood.length * 2;
        W.idx.push(o, b, o + 1, o + 1, b, b + 1);
      }
    }
    W.ring++;
    const b0 = G.pos.length / 3;
    groove.forEach((a, k) => {
      put(G, Math.cos(a) * r, Math.sin(a) * r, -Math.cos(a), -Math.sin(a), 0, 0);
      if (join && k) {
        const c = b0 + k,
          o = c - groove.length;
        G.idx.push(o - 1, c - 1, o, o, c - 1, c);
      }
    });
  }
  return { root, groups };
}
