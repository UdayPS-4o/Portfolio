import * as THREE from "three";
import { D, R, V } from "./lib";

type CP = { p: THREE.Vector3; up: THREE.Vector3; rail: boolean };
export const Z = [0, -3, 2, -3, 2, -2, 2, -2, 1, -2, 0, 0];
export const FUNNEL = (r: number) => 6 + 4.4 * Math.pow(Math.max(0, r - 0.8) / 4.2, 0.55) - 1.5; // surface height at radius r
export const BAR = { n: 8, x: (i: number) => -6.3 + i * 1.8, top: (i: number) => 6.4 - i * 0.6 };
export const LOOP_R = 3.7;

/** One continuous path for the marble centre through the whole machine. */
export function createTrack() {
  const cps: CP[] = [],
    T: number[] = [],
    markA: number[] = [],
    markB: number[] = [];
  let i = 0,
    rail = true;
  const UP = V(0, 1, 0);
  const at = (x: number, h: number, z: number, up?: THREE.Vector3) =>
    cps.push({ p: V(i * D + x, T[i] + h, Z[i] + z), up: up ?? UP, rail });
  const station = (n: number, h0: number, drop: number) => {
    i = n;
    T[n] = n ? cps[cps.length - 1].p.y - drop - h0 : 0;
  };
  const A = () => {
      markA[i] = cps.length - 1;
    },
    B = () => {
      markB[i] = cps.length - 1;
    };
  const helix = (cx: number, h: number, z: number, r: number, turns: number, drop: number) => {
    for (let k = 0; k <= turns * 12; k++) {
      const a = -Math.PI / 2 + (k / 12) * Math.PI * 2;
      at(
        cx + Math.cos(a) * r,
        h - (drop * k) / (turns * 12),
        z + r + Math.sin(a) * r,
        V(-Math.cos(a) * 0.35, 1, -Math.sin(a) * 0.35),
      );
    }
  };
  station(0, 2, 0);
  at(-3.8, 1.9, 5);
  A();
  at(-1, 1.88, 5);
  at(3, 1.8, 5);
  at(8, 1.5, 5);
  B();
  at(13, 1.1, 2);
  station(1, 9.4, 0.5);
  at(-11, 9.5, -4.9);
  at(-6, 9.35, -4.9);
  A();
  rail = false;
  for (let k = 0; k <= 40; k++) {
    const f = k / 40,
      a = -Math.PI / 2 + f * 3.4 * Math.PI * 2,
      r = 4.75 - 3.9 * Math.pow(f, 0.85);
    at(Math.cos(a) * r, FUNNEL(r) + R, Math.sin(a) * r);
  }
  at(0, 4, 0);
  at(0, 2.6, 0);
  rail = true;
  at(0.9, 1.5, 0);
  at(4, 1.3, 0.6);
  at(9, 1.2, 2);
  B();
  station(2, 1.7, 0.4);
  at(-10, 1.7, 4.5);
  A();
  at(-3, 1.6, 4.8);
  at(3, 1.5, 4.5);
  at(9, 1.4, 4);
  B();
  helix(19.2, 0.9, 0, 2.6, 2, 5);
  station(3, 7.6, 0.4);
  at(-8.6, 7.6, 0);
  A();
  rail = false;
  for (let b = 0; b < BAR.n; b++) {
    const y = BAR.top(b) + R,
      x = BAR.x(b);
    at(x, y, 0);
    if (b < BAR.n - 1)
      for (const f of [0.18, 0.5, 0.82]) at(x + 1.8 * f, y - 0.6 * f + 1.35 * 4 * f * (1 - f), 0);
  }
  at(7.4, BAR.top(7) + 1.2, 0);
  rail = true;
  at(8.8, 1.7, 0);
  at(10.5, 1.4, 0);
  B();
  station(4, 1.7, 0.6);
  at(-10, 1.7, 4.2);
  A();
  at(-3, 1.55, 4.6);
  at(3, 1.45, 4.6);
  at(9, 1.3, 4.2);
  B();
  at(13, 0.9, 3);
  station(5, 2, 1);
  at(-10, 2, 5);
  A();
  at(-5, 1.2, 5);
  at(0, 1.9, 5);
  at(5, 1.1, 5);
  at(9.5, 1.4, 4);
  B();
  helix(19.2, 0.8, -1, 2.6, 2, 4);
  station(6, 2.6, 0.4);
  at(-9, 2.6, 0.6);
  A();
  at(-5, 2.5, 0.6);
  at(0, 2.5, 0.6);
  at(5, 2.5, 0.6);
  at(9.5, 2.4, 0.6);
  B();
  at(14, 2, -2);
  station(7, 8.1, 0.6);
  at(-9, 8.3, -6);
  at(-3.5, 8.1, -6);
  A();
  at(-0.8, 7.9, -5.7);
  rail = false;
  at(0, 7.5, -4.8);
  for (let k = 1; k < 7; k++) at(0, 7.5 - k * 0.86, -4.8 + k * 1.6);
  at(0.3, 1.6, 6.3);
  rail = true;
  at(1.8, 1.3, 7.2);
  at(5, 1.2, 7.2);
  at(10, 1.1, 5);
  B();
  station(8, 1.5, 0.3);
  at(-9.5, 1.8, 1.4);
  A();
  at(-5, 1.2, 1.3);
  at(-2, 0.95, 1.1);
  for (let k = 0; k <= 24; k++) {
    const a = -Math.PI / 2 + (k / 24) * Math.PI * 2;
    at(
      Math.cos(a) * LOOP_R,
      0.95 + LOOP_R + Math.sin(a) * LOOP_R,
      0.9 - (k / 24) * 1.8,
      V(-Math.cos(a), -Math.sin(a), 0),
    );
  }
  at(2, 0.95, -1.1);
  at(5, 1.05, -1.2);
  at(10, 0.9, 0);
  B();
  station(9, 1.6, 0.5);
  at(-10, 1.6, 5);
  A();
  at(-3, 1.5, 5.2);
  at(3, 1.4, 5.2);
  at(9, 1.3, 4.6);
  B();
  at(13.5, 1, 2.5);
  station(10, 15.6, 0.5);
  at(-7, 15.6, 0.95);
  at(-3.4, 15.1, 0.95);
  A();
  rail = false;
  at(-1.2, 14.6, 0.95);
  for (let k = 0; k < 9; k++) {
    at(k % 2 ? 0.95 : -0.75, 13.6 - k * 1.35, 0.95);
    at(0.1, 13.1 - k * 1.35, 1.05);
  }
  at(0.6, 1.6, 1.2);
  rail = true;
  at(2.5, 1.35, 2);
  at(9, 1.2, 2.5);
  B();
  station(11, 1.5, 0.5);
  at(-9.5, 1.5, 3);
  A();
  at(-4, 1.35, 3);
  at(0.6, 1.2, 3);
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
    lenOf = (cp: number) => S[Math.round((cp / (n - 1)) * M)];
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
  const a = markA.map(lenOf),
    b = markB.map(lenOf);
  return {
    T,
    a,
    b,
    len,
    point,
    tangent,
    upAt,
    onRail: (s: number) => on[find(Math.max(0, Math.min(len, s)))],
  };
}
export type Track = ReturnType<typeof createTrack>;

/** Two polished steel rails on wooden ties, and turned posts that stand on the terraces. */
export function buildRails(track: Track, steel: THREE.Material, tie: THREE.Material, wood: THREE.Material) {
  const g = new THREE.Group(),
    pos: number[] = [],
    nor: number[] = [],
    idx: number[] = [];
  const p = V(),
    t = V(),
    u = V(),
    s = V(),
    nrm = V(),
    SEG = 8,
    r = 0.07,
    ds = 0.3;
  const ties: THREE.Matrix4[] = [],
    posts: THREE.Matrix4[] = [],
    feet: THREE.Matrix4[] = [];
  const mtx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    mb = new THREE.Matrix4();
  let prev = false,
    k = 0;
  for (let d = 0; d <= track.len; d += ds, k++) {
    if (!track.onRail(d)) {
      prev = false;
      continue;
    }
    track.point(d, p);
    track.tangent(d, t);
    track.upAt(d, u);
    s.crossVectors(t, u).normalize();
    u.crossVectors(s, t).normalize();
    const base = pos.length / 3;
    for (const side of [-1, 1])
      for (let j = 0; j < SEG; j++) {
        const a = (j / SEG) * 6.2832;
        nrm.copy(s).multiplyScalar(Math.cos(a)).addScaledVector(u, Math.sin(a));
        pos.push(
          p.x + s.x * side * 0.36 - u.x * 0.51 + nrm.x * r,
          p.y + s.y * side * 0.36 - u.y * 0.51 + nrm.y * r,
          p.z + s.z * side * 0.36 - u.z * 0.51 + nrm.z * r,
        );
        nor.push(nrm.x, nrm.y, nrm.z);
      }
    if (prev)
      for (let side = 0; side < 2; side++)
        for (let j = 0; j < SEG; j++) {
          const c = base + side * SEG,
            o = c - SEG * 2,
            j2 = (j + 1) % SEG;
          idx.push(o + j, o + j2, c + j, c + j, o + j2, c + j2);
        }
    if (k % 4 === 0) {
      mb.makeBasis(s, u, t);
      q.setFromRotationMatrix(mb);
      ties.push(mtx.compose(p.clone().addScaledVector(u, -0.66), q, V(1, 1, 1)).clone());
    }
    if (k % 20 === 10 && u.y > 0.75) {
      const st = Math.max(0, Math.min(11, Math.round(p.x / D))),
        y0 = track.T[st],
        h = p.y - 0.66 - y0;
      if (h > 0.2 && !(st === 10 && h > 9)) {
        posts.push(new THREE.Matrix4().compose(V(p.x, y0 + h / 2, p.z), new THREE.Quaternion(), V(1, h, 1)));
        feet.push(new THREE.Matrix4().makeTranslation(p.x, y0 + 0.1, p.z));
      }
    }
    prev = true;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  const rails = new THREE.Mesh(geo, steel);
  rails.castShadow = true;
  g.add(rails);
  const inst = (geom: THREE.BufferGeometry, m: THREE.Material, list: THREE.Matrix4[]) => {
    const I = new THREE.InstancedMesh(geom, m, list.length);
    list.forEach((x, j) => I.setMatrixAt(j, x));
    I.castShadow = true;
    I.receiveShadow = true;
    I.frustumCulled = false;
    g.add(I);
  };
  inst(new THREE.BoxGeometry(1.12, 0.15, 0.3), tie, ties);
  inst(new THREE.CylinderGeometry(0.12, 0.15, 1, 12), wood, posts);
  inst(new THREE.CylinderGeometry(0.42, 0.5, 0.2, 20), wood, feet);
  return g;
}
