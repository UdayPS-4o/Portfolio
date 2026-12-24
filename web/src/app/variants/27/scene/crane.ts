/* The crane: the crease pattern of the traditional bird base on one square, folded through its real stages.
   0 flat, 1 collapsed into the square base, 2 both wings lifted, 3 neck, tail and wings formed. */
import * as THREE from "three";
import { clamp, lerp } from "../../_shared/kit";
import { C, ease, foldable, paper, type Paper, type Pt } from "./paper";

const LEVELS = [0, 0.25, 0.75, 1]; // creases along each corner, from the body to the tip
const DIAG = Math.SQRT2,
  P_AT = 1 - Math.tan(Math.PI / 8); // where the narrow folds meet the middle line
const rad = (d: number) => (d * Math.PI) / 180;

type Leg = { q: number[]; p: number[][]; m: number[][] };

/** Fold lines of the bird base in a square from -1 to 1, for printing on a sheet. */
export const CREASES: [number, number, number, number, boolean][] = (() => {
  const out: [number, number, number, number, boolean][] = [
    [-1, -1, 1, 1, true],
    [-1, 1, 1, -1, true],
    [-1, 0, 1, 0, false],
    [0, -1, 0, 1, false],
  ];
  for (const [cx, cy] of [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    out.push(
      [cx, cy, cx * P_AT, 0, false],
      [cx, cy, 0, cy * P_AT, false],
      [cx * P_AT, 0, 0, cy * P_AT, true],
    );
  }
  return out;
})();

export function createCrane(front: Paper, back: Paper = paper(C.white)) {
  const flat: Pt[] = [],
    add = (x: number, y: number) => flat.push([x, y]) - 1;
  const mid = [0, 1, 2, 3].map((j): Pt => [
    Math.round(Math.cos(rad(j * 90))),
    Math.round(Math.sin(rad(j * 90))),
  ]);
  const O = add(0, 0),
    P = mid.map(([x, y]) => add(x * P_AT, y * P_AT)),
    M = mid.map(([x, y]) => add(x, y));
  const tris: [number, number, number][] = [];
  const legs: Leg[] = [0, 1, 2, 3].map((q) => {
    const sides = [q, (q + 1) % 4],
      cx = mid[sides[0]][0] + mid[sides[1]][0],
      cy = mid[sides[0]][1] + mid[sides[1]][1];
    const qk = 1 - DIAG / 2; // the crossing on the diagonal
    const tip = add(cx, cy);
    const line = (a: Pt, first?: number) =>
      LEVELS.map((t, i) =>
        i === 3 ? tip : i === 0 && first !== undefined ? first : add(lerp(a[0], cx, t), lerp(a[1], cy, t)),
      );
    const leg: Leg = {
      q: line([cx * qk, cy * qk]),
      p: sides.map((j) => line([mid[j][0] * P_AT, mid[j][1] * P_AT], P[j])),
      m: sides.map((j) => line(mid[j], M[j])),
    };
    for (let s = 0; s < 2; s++) {
      tris.push([O, leg.p[s][0], leg.q[0]]);
      for (const [a, b] of [
        [leg.q, leg.p[s]],
        [leg.p[s], leg.m[s]],
      ])
        for (let i = 0; i < 3; i++) {
          tris.push([a[i], b[i], b[i + 1]]);
          if (i < 2) tris.push([a[i], b[i + 1], a[i + 1]]);
        }
    }
    return leg;
  });
  const body = foldable(tris, flat, front, back);
  const V = body.points,
    c = new THREE.Vector3(),
    pt = new THREE.Vector3(),
    e = new THREE.Vector3(Math.cos(rad(135)), 0, Math.sin(rad(135))), // towards the neck
    n = new THREE.Vector3(Math.cos(rad(45)), 0, Math.sin(rad(45))); // towards the first wing
  /** Point from its place along the neck line, height, and distance to the side. */
  const at = (v: THREE.Vector3, along: number, y: number, side: number) =>
    v.set(e.x * along + n.x * side, y, e.z * along + n.z * side);
  // paths of the finished limbs: along, height, half width
  const NECK = [
    [0.2, -0.4, 0.2],
    [0.47, -0.33, 0.115],
    [0.86, 0.3, 0.05],
    [1.12, 0.16, 0],
  ];
  const TAIL = [
    [0.2, -0.4, 0.2],
    [0.48, -0.32, 0.11],
    [0.86, 0.14, 0.06],
    [1.1, 0.46, 0],
  ];

  return {
    ...body,
    /** `s` runs 0..3 through the stages, `flap` lifts (+) or lowers (-) the wings. */
    pose(s: number, flap = 0) {
      const a = ease(clamp(s)) * (Math.PI / 2),
        gather = ease(clamp(s * 1.6 - 0.8)),
        petal = ease(clamp(s - 1)),
        form = ease(clamp(s - 2));
      // stage one: corners go down together, the middle lines rise between them. Exact, no stretching.
      const A = Math.cos(a) * Math.SQRT1_2,
        B = Math.sin(a);
      const down = a < 1e-4 ? 0 : Math.atan2(B, A) - Math.acos(clamp(Math.SQRT1_2 / Math.hypot(A, B), -1, 1));
      V[O].set(0, 0, 0);
      for (let j = 0; j < 4; j++) {
        const home = j * 90,
          to = j === 1 || j === 2 ? 135 : j === 0 ? -45 : 315,
          az = rad(lerp(home, lerp(home, to, 0.96), gather));
        V[M[j]].set(Math.cos(az) * Math.cos(down), -Math.sin(down), Math.sin(az) * Math.cos(down));
        V[P[j]].copy(V[M[j]]).multiplyScalar(P_AT);
      }
      const left = [1, 2];
      for (let j = 0; j < 4; j++) {
        const d = left.includes(j) ? 1 : -1,
          side = j === 0 || j === 1 ? 1 : -1;
        if (petal > 0)
          V[M[j]].lerp(at(pt, d * 0.012, -0.414, side * (0.03 + 0.34 * Math.sin(petal * Math.PI))), petal);
        if (form > 0) V[P[j]].lerp(at(pt, d * 0.4, -0.39, side * 0.075), form);
      }
      for (let q = 0; q < 4; q++) {
        const leg = legs[q],
          wing = q % 2 === 0,
          az = rad(45 + q * 90),
          tip = V[leg.q[3]];
        tip.set(Math.cos(az) * Math.cos(a) * DIAG, -Math.sin(a) * DIAG, Math.sin(az) * Math.cos(a) * DIAG);
        if (wing && petal > 0) {
          const lift = petal * Math.PI,
            sgn = q === 0 ? 1 : -1;
          tip.set(n.x * sgn * Math.sin(lift), -0.414 - Math.cos(lift), n.z * sgn * Math.sin(lift));
        }
        const base = V[leg.q[0]];
        c.set(Math.cos(az) * Math.cos(a) * DIAG, -Math.sin(a) * DIAG, Math.sin(az) * Math.cos(a) * DIAG);
        base.copy(c).multiplyScalar(1 - DIAG / 2);
        for (let i = 1; i < 3; i++) {
          V[leg.q[i]].lerpVectors(base, tip, LEVELS[i]);
          for (let s2 = 0; s2 < 2; s2++) {
            V[leg.p[s2][i]].lerpVectors(V[leg.p[s2][0]], tip, LEVELS[i]);
            V[leg.m[s2][i]].lerpVectors(V[leg.m[s2][0]], tip, LEVELS[i]);
          }
        }
      }
      if (form > 0)
        for (let q = 0; q < 4; q++) {
          const leg = legs[q];
          if (q % 2 === 0) {
            const sgn = q === 0 ? 1 : -1,
              r1 = 0.3 + flap * 0.22, // angle from upright near the body, then the wing bends outwards
              r2 = 1.12 - flap * 0.62,
              r3 = 1.3 - flap * 0.8;
            const x1 = Math.sin(r1) * 0.25 + 0.06,
              y1 = -0.4 + Math.cos(r1) * 0.25,
              x2 = x1 + Math.sin(r2) * 0.56,
              y2 = y1 + Math.cos(r2) * 0.56,
              x3 = x2 + Math.sin(r3) * 0.3,
              y3 = y2 + Math.cos(r3) * 0.3;
            const X = [0.06, x1, x2, x3],
              Y = [-0.4, y1, y2, y3];
            V[leg.q[0]].lerp(at(pt, 0, Y[0], sgn * X[0]), form);
            for (let i = 1; i < 4; i++) {
              V[leg.q[i]].lerp(at(pt, 0, Y[i] + (i < 3 ? 0.035 : 0), sgn * X[i]), form);
              if (i === 3) continue;
              for (let s2 = 0; s2 < 2; s2++) {
                const d = left.includes(s2 ? (q + 1) % 4 : q) ? 1 : -1,
                  wide = 0.4 * (1 - LEVELS[i]);
                V[leg.p[s2][i]].lerp(at(pt, d * wide, Y[i], sgn * X[i]), form);
                V[leg.m[s2][i]].lerp(at(pt, d * 0.03, Y[i] - 0.03, sgn * (X[i] + 0.004)), form);
              }
            }
          } else {
            const d = q === 1 ? 1 : -1,
              path = q === 1 ? NECK : TAIL;
            V[leg.q[0]].lerp(at(pt, d * 0.1, -0.42, 0), form);
            for (let i = 1; i < 4; i++) {
              const [x, y, wide] = path[i],
                [bx, by] = path[i - 1],
                l = Math.hypot(x - bx, y - by),
                nx = -(y - by) / l,
                ny = (x - bx) / l;
              V[leg.q[i]].lerp(at(pt, d * (x + nx * wide), y + ny * wide, 0), form);
              if (i === 3) continue;
              for (let s2 = 0; s2 < 2; s2++) {
                const j = s2 ? (q + 1) % 4 : q,
                  side = j === 0 || j === 1 ? 1 : -1;
                V[leg.p[s2][i]].lerp(at(pt, d * (x - nx * wide), y - ny * wide, side * 0.055), form);
                V[leg.m[s2][i]].lerp(
                  at(pt, d * (x + nx * wide * 0.5), y + ny * wide * 0.5, side * 0.016),
                  form,
                );
              }
            }
          }
        }
      const lift = lerp(Math.sin(a) * DIAG, 0.44, form);
      for (const v of V) v.y += lift + 0.012;
      body.commit();
    },
  };
}
