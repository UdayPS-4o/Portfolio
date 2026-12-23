import * as THREE from "three";
import { rng } from "../_shared/kit";
import { SKILLS } from "../_shared/content";
import { Kit, decal, type Duo, type Mat } from "./xray";

const PI = Math.PI;
const mt = (c: string, x: Mat["x"], k: number, r = 0.6, m = 0): Mat => ({ c, x, k, r, m });
export const STEEL = mt("#c9ced3", "m", 0.8, 0.28, 0.9),
  DARKSTEEL = mt("#5b636b", "m", 0.9, 0.4, 0.8),
  BRASS = mt("#d9a441", "m", 1.1, 0.25, 0.95);
export const RUBBER = mt("#2a2c2f", "g", 0.5, 0.85),
  YEL = mt("#ffcc00", "o", 0.45, 0.45),
  PAPER = mt("#f7f4ea", "o", 0.28, 0.9),
  BATT = mt("#22262b", "d", 0.62, 0.5);
const PCB = mt("#1f7a46", "g", 0.7, 0.5),
  SCREEN = mt("#101822", "g", 0.45, 0.12),
  GOLD = mt("#e8b93c", "m", 0.9, 0.25, 1),
  GLASS = mt("#bfe0ea", "g", 0.35, 0.08),
  WHITE = mt("#f4f5f3", "o", 0.35, 0.4);
const cloth = (c: string, k = 0.2) => mt(c, "o", k, 0.92),
  plas = (c: string, k = 0.35) => mt(c, "g", k, 0.35),
  card = (c = "#c79a63", k = 0.24) => mt(c, "o", k, 0.95);

export type Item = Duo & { id: string; home: THREE.Vector3; lift: number; vy: number; y: number };
export type Bag = {
  group: THREE.Group;
  spin: THREE.Group;
  items: Item[];
  half: number;
  height: number;
  extra?: (t: number) => void;
};

function phone(k: Kit, p: [number, number, number], s = 1, rot: [number, number, number] = [0, 0, 0]) {
  const g = new Kit();
  g.box(0.5 * s, 1 * s, 0.07 * s, [0, 0, 0], plas("#1b1d22", 0.35), 0.06 * s)
    .box(0.45 * s, 0.92 * s, 0.01, [0, 0, 0.037 * s], SCREEN, 0.01)
    .box(0.22 * s, 0.5 * s, 0.04 * s, [-0.09 * s, -0.12 * s, 0], BATT, 0.02)
    .box(0.13 * s, 0.6 * s, 0.02, [0.13 * s, -0.05 * s, 0], PCB)
    .box(0.09 * s, 0.09 * s, 0.03, [0.13 * s, 0.05 * s, 0], DARKSTEEL)
    .box(0.09 * s, 0.13 * s, 0.03, [0.13 * s, -0.12 * s, 0], DARKSTEEL)
    .tor(0.055 * s, 0.018 * s, [-0.13 * s, 0.36 * s, -0.045 * s], STEEL)
    .tor(0.055 * s, 0.018 * s, [0.0 * s, 0.36 * s, -0.045 * s], STEEL);
  g.parts.forEach((q) => {
    q.rotateX(rot[0]);
    q.rotateY(rot[1]);
    q.rotateZ(rot[2]);
    q.translate(...p);
    k.parts.push(q);
  });
}
function padlock(k: Kit, p: [number, number, number], s = 1) {
  k.box(0.6 * s, 0.5 * s, 0.24 * s, p, BRASS, 0.06 * s)
    .tor(0.2 * s, 0.05 * s, [p[0], p[1] + 0.38 * s, p[2]], STEEL, [0, 0, 0], PI)
    .cyl(0.05 * s, 0.05 * s, 0.16 * s, [p[0] - 0.2 * s, p[1] + 0.3 * s, p[2]], STEEL)
    .cyl(0.05 * s, 0.05 * s, 0.16 * s, [p[0] + 0.2 * s, p[1] + 0.3 * s, p[2]], STEEL)
    .cyl(0.07 * s, 0.07 * s, 0.28 * s, [p[0], p[1] + 0.03 * s, p[2]], DARKSTEEL, [PI / 2, 0, 0])
    .box(0.04 * s, 0.16 * s, 0.28 * s, [p[0], p[1] - 0.08 * s, p[2]], DARKSTEEL);
}
function key(k: Kit, p: [number, number, number], s = 1, rz = 0) {
  const g = new Kit();
  g.tor(0.15 * s, 0.04 * s, [0, 0, 0], BRASS).box(0.6 * s, 0.07 * s, 0.05 * s, [0.42 * s, 0, 0], BRASS);
  for (let i = 0; i < 4; i++)
    g.box(0.06 * s, (0.08 + (i % 2) * 0.05) * s, 0.05 * s, [(0.45 + i * 0.09) * s, -0.06 * s, 0], BRASS);
  g.parts.forEach((q) => {
    q.rotateZ(rz);
    q.translate(...p);
    k.parts.push(q);
  });
}
const ticketShape = (w: number, h: number, n = 0.06) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2);
  s.lineTo(w / 2, -h / 2);
  s.lineTo(w / 2, -n);
  s.absarc(w / 2, 0, n, -PI / 2, PI / 2, true);
  s.lineTo(w / 2, h / 2);
  s.lineTo(-w / 2, h / 2);
  s.lineTo(-w / 2, n);
  s.absarc(-w / 2, 0, n, PI / 2, -PI / 2, true);
  s.closePath();
  return s;
};

type Def = {
  half: number;
  height: number;
  shell: (k: Kit) => void;
  items: Record<string, (k: Kit) => void>;
  dy?: number;
};
const D: Record<string, Def> = {
  about: {
    half: 1.3,
    height: 2.7,
    shell(k) {
      const c = cloth("#3f5a4a", 0.17),
        c2 = cloth("#34493d", 0.14);
      k.box(2.15, 2.45, 0.95, [0, 1.25, 0], c, 0.32)
        .box(1.7, 1.1, 0.34, [0, 0.72, 0.58], c2, 0.15)
        .box(1.7, 0.5, 0.2, [0, 1.62, 0.5], c2, 0.1);
      k.tor(0.26, 0.05, [0, 2.45, -0.1], cloth("#22302a", 0.4), [0, 0, 0], PI);
      k.tube(
        [
          [-0.95, 2.1, 0.2],
          [-0.6, 2.42, 0.42],
          [0, 2.52, 0.46],
          [0.6, 2.42, 0.42],
          [0.95, 2.1, 0.2],
        ],
        0.025,
        STEEL,
      );
      k.tube(
        [
          [-0.8, 1.05, 0.74],
          [0, 1.12, 0.78],
          [0.8, 1.05, 0.74],
        ],
        0.022,
        STEEL,
      );
      for (const s of [-1, 1]) {
        k.tube(
          [
            [s * 0.55, 2.4, -0.4],
            [s * 0.72, 2.0, -0.78],
            [s * 0.75, 1.1, -0.82],
            [s * 0.7, 0.25, -0.45],
          ],
          0.075,
          cloth("#22302a", 0.25),
        );
        k.box(0.24, 0.16, 0.05, [s * 0.75, 0.9, -0.88], STEEL, 0.03);
        k.cyl(0.18, 0.18, 0.7, [s * 1.1, 0.7, 0], c2, undefined, 16);
      }
      k.box(0.12, 0.3, 0.05, [0.8, 1.0, 0.8], YEL, 0.02).box(
        0.42,
        0.22,
        0.02,
        [0, 1.62, 0.61],
        cloth("#ffcc00", 0.3),
      );
    },
    items: {
      laptop(k) {
        k.box(1.5, 1.08, 0.07, [0.08, 1.45, -0.2], mt("#aeb4ba", "m", 0.32, 0.3, 0.8), 0.05).box(
          1.38,
          0.9,
          0.02,
          [0.08, 1.48, -0.26],
          SCREEN,
        );
        for (let i = 0; i < 3; i++) k.box(0.4, 0.34, 0.04, [-0.38 + i * 0.45, 1.16, -0.2], BATT, 0.02);
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 11; c++)
            k.box(0.085, 0.07, 0.03, [-0.48 + c * 0.112, 1.5 + r * 0.095, -0.15], mt("#2a2c2f", "g", 0.35));
        k.box(0.5, 0.2, 0.03, [0.42, 1.88, -0.22], PCB)
          .tor(0.1, 0.02, [-0.4, 1.88, -0.2], STEEL)
          .cyl(0.03, 0.03, 1.2, [0.08, 2.0, -0.2], STEEL, [0, 0, PI / 2]);
      },
      phone(k) {
        phone(k, [0.5, 0.72, 0.58], 0.8, [0, 0, -0.35]);
      },
      tools(k) {
        const col = ["#ffcc00", "#e2532f", "#1f5fbf"];
        for (let i = 0; i < 3; i++) {
          const x = -0.62 + i * 0.24,
            y = 0.72 + i * 0.04;
          k.cyl(0.075, 0.06, 0.38, [x, y - 0.18, 0.6], mt(col[i], "o", 0.7, 0.4), undefined, 6)
            .cyl(0.026, 0.026, 0.56, [x, y + 0.27, 0.6], mt("#c9ced3", "d", 0.8, 0.25, 1), undefined, 10)
            .box(i ? 0.07 : 0.03, 0.08, 0.02, [x, y + 0.57, 0.6], mt("#c9ced3", "d", 0.8, 0.25, 1));
        }
      },
      notebook(k) {
        k.box(0.8, 1.05, 0.12, [-0.35, 0.78, 0.12], cloth("#b5442e", 0.5), 0.02).box(
          0.74,
          1.0,
          0.09,
          [-0.33, 0.78, 0.12],
          PAPER,
        );
        for (let i = 0; i < 12; i++)
          k.tor(0.05, 0.012, [-0.75, 0.34 + i * 0.08, 0.12], STEEL, [PI / 2, 0, 0]);
      },
      flask(k) {
        k.cyl(0.21, 0.21, 0.95, [0.72, 0.68, 0.05], mt("#d64f2a", "m", 0.42, 0.3, 0.6), undefined, 28, true)
          .cyl(0.16, 0.16, 0.82, [0.72, 0.66, 0.05], mt("#c9ced3", "m", 0.4, 0.3, 0.9), undefined, 28, true)
          .cyl(0.155, 0.155, 0.52, [0.72, 0.52, 0.05], mt("#b06a2a", "o", 0.95))
          .cyl(0.13, 0.17, 0.2, [0.72, 1.25, 0.05], plas("#22262b", 0.7), undefined, 20)
          .cyl(0.21, 0.21, 0.03, [0.72, 0.2, 0.05], STEEL);
      },
    },
  },
  delivo: {
    half: 1.5,
    height: 2.3,
    shell(k) {
      const w = card("#b98a55", 0.17),
        w2 = card("#a87843", 0.2);
      for (let i = 0; i < 5; i++)
        for (const z of [-0.72, 0.72]) k.box(2.8, 0.36, 0.05, [0, 0.27 + i * 0.41, z], w, 0.012);
      for (let i = 0; i < 5; i++)
        for (const x of [-1.4, 1.4]) k.box(0.05, 0.36, 1.4, [x, 0.27 + i * 0.41, 0], w, 0.012);
      for (const x of [-1.32, 0, 1.32])
        for (const z of [-0.78, 0.78]) k.box(0.16, 2.06, 0.06, [x, 1.07, z], w2, 0.012);
      k.box(2.86, 0.07, 1.5, [0, 0.04, 0], w2);
      for (const x of [-1.4, 1.4])
        for (const y of [0.12, 2.02])
          for (const z of [-0.75, 0.75])
            k.box(0.26, 0.24, 0.24, [x * 0.97, y, z], mt("#5b636b", "m", 0.4, 0.4, 0.8), 0.02);
      for (let i = 0; i < 5; i++)
        for (const x of [-1.32, 0, 1.32])
          k.cyl(
            0.025,
            0.025,
            0.14,
            [x, 0.27 + i * 0.41, 0.78],
            mt("#8a9097", "d", 0.8, 0.3, 1),
            [PI / 2, 0, 0],
            8,
          );
    },
    items: {
      parcels(k) {
        const B: [number, number, number, number, number, number][] = [
          [-0.85, 0.42, 0.1, 0.8, 0.62, 0.8],
          [-0.05, 0.34, -0.2, 0.68, 0.46, 0.7],
          [0.85, 0.5, -0.1, 0.86, 0.78, 0.8],
          [-0.95, 1.02, 0, 0.62, 0.5, 0.7],
          [0.9, 1.18, 0, 0.62, 0.5, 0.6],
          [-0.9, 1.55, 0.05, 0.5, 0.42, 0.5],
        ];
        B.forEach(([x, y, z, w, h, d], i) => {
          k.box(w, h, d, [x, y, z], card(i % 2 ? "#d8b27c" : "#c79a63", 0.26), 0.015).box(
            w * 1.002,
            h * 1.004,
            0.1,
            [x, y, z],
            mt("#e9dcc0", "o", 0.2),
          );
          if (i === 0)
            k.cyl(0.17, 0.15, 0.36, [x, y, z], mt("#eee", "g", 0.6), undefined, 24, true).tor(
              0.1,
              0.025,
              [x + 0.21, y, z],
              mt("#eee", "g", 0.7),
            );
          if (i === 1) k.sph(0.17, [x, y, z], mt("#e2532f", "o", 0.8)).tor(0.17, 0.012, [x, y, z], DARKSTEEL);
          if (i === 2) {
            k.cyl(0.24, 0.24, 0.12, [x, y, z], mt("#555", "m", 0.7), [PI / 2, 0, 0]);
            for (let a = 0; a < 6; a++)
              k.box(
                0.1,
                0.12,
                0.12,
                [x + Math.cos((a * PI) / 3) * 0.27, y + Math.sin((a * PI) / 3) * 0.27, z],
                mt("#555", "m", 0.7),
                0,
                [0, 0, (a * PI) / 3],
              );
          }
          if (i === 3)
            k.box(0.4, 0.14, 0.26, [x, y - 0.12, z], mt("#444", "g", 0.7), 0.06).box(
              0.18,
              0.2,
              0.26,
              [x - 0.1, y, z],
              mt("#444", "g", 0.5),
              0.06,
            );
          if (i === 4) {
            k.cyl(0.05, 0.05, 0.24, [x, y - 0.04, z], STEEL).sph(0.13, [x, y + 0.09, z], GLASS);
          }
          if (i === 5)
            k.box(0.3, 0.22, 0.3, [x, y, z], mt("#333", "m", 0.5), 0.03).cyl(
              0.08,
              0.08,
              0.34,
              [x, y, z],
              GLASS,
              [PI / 2, 0, 0],
            );
        });
      },
      scanner(k) {
        k.box(0.62, 0.26, 0.24, [0.1, 1.72, 0.25], plas("#ffcc00", 0.4), 0.08)
          .box(0.2, 0.62, 0.18, [0.22, 1.36, 0.25], plas("#2a2c2f", 0.45), 0.07, [0, 0, -0.22])
          .box(0.06, 0.2, 0.2, [-0.22, 1.72, 0.25], mt("#a11", "d", 0.6))
          .box(0.12, 0.4, 0.12, [0.23, 1.36, 0.25], BATT, 0.03, [0, 0, -0.22])
          .tor(0.09, 0.015, [0.04, 1.52, 0.25], DARKSTEEL)
          .box(0.36, 0.05, 0.16, [0.12, 1.72, 0.25], PCB);
        k.tube(
          [
            [0.3, 1.06, 0.25],
            [0.32, 0.9, 0.3],
            [0.1, 0.84, 0.36],
            [-0.1, 0.92, 0.36],
            [-0.25, 0.8, 0.36],
          ],
          0.022,
          RUBBER,
        );
      },
      tablet(k) {
        k.box(1.0, 0.72, 0.06, [0.02, 0.98, 0.58], mt("#33383e", "m", 0.25, 0.4, 0.5), 0.04).box(
          0.9,
          0.62,
          0.01,
          [0.02, 0.98, 0.615],
          SCREEN,
        );
        [0.18, 0.3, 0.24, 0.42, 0.36, 0.5].forEach((h, i) =>
          k.box(0.09, h, 0.02, [-0.32 + i * 0.135, 0.72 + h / 2, 0.625], mt("#ffcc00", "m", 0.7)),
        );
        k.box(0.5, 0.3, 0.03, [0.02, 0.98, 0.56], BATT, 0.01);
      },
      lock(k) {
        padlock(k, [-0.42, 1.36, 0.42], 0.62);
      },
    },
  },
  tradyon: {
    half: 1.55,
    height: 2.4,
    shell(k) {
      const l = cloth("#6e2b22", 0.16);
      k.box(2.9, 1.98, 1.34, [0, 1.02, 0], l, 0.14)
        .box(2.94, 0.07, 1.38, [0, 1.36, 0], cloth("#55201a", 0.35))
        .tor(0.36, 0.06, [0, 2.0, 0], cloth("#3d1712", 0.5), [0, 0, 0], PI, [1, 0.75, 1]);
      for (const s of [-1, 1]) {
        k.box(0.3, 0.34, 0.07, [s * 0.9, 1.3, 0.685], BRASS, 0.03)
          .box(0.12, 0.16, 0.05, [s * 0.9, 1.16, 0.725], DARKSTEEL, 0.02)
          .box(0.14, 0.12, 0.2, [s * 0.36, 2.02, 0], BRASS, 0.03);
        for (const y of [0.12, 1.92])
          for (const z of [-0.64, 0.64]) k.box(0.26, 0.2, 0.12, [s * 1.33, y, z], BRASS, 0.05);
      }
    },
    items: {
      globe(k) {
        const c: [number, number, number] = [-0.68, 1.06, 0];
        k.sph(0.56, c, mt("#4f9ac0", "g", 0.17, 0.35));
        for (let i = 0; i < 4; i++) k.tor(0.565, 0.011, c, mt("#fff", "m", 0.5), [0, (i * PI) / 4, 0]);
        for (const y of [-0.32, 0, 0.32])
          k.tor(Math.sqrt(0.565 ** 2 - y * y), 0.011, [c[0], c[1] + y, 0], mt("#fff", "m", 0.5), [
            PI / 2,
            0,
            0,
          ]);
        [
          [0.3, 0.2, 0.42],
          [-0.25, 0.25, 0.42],
          [0.1, -0.28, 0.46],
          [-0.4, -0.05, 0.36],
          [0.42, -0.1, -0.33],
        ].forEach(([x, y, z], i) =>
          k.sph(
            0.17 + (i % 3) * 0.03,
            [c[0] + x * 0.9, c[1] + y, z * 0.9],
            mt("#4e8b4a", "o", 0.7, 0.9),
            [1.1, 0.75, 0.5],
          ),
        );
        k.tor(0.66, 0.035, c, BRASS, [0, 0, -PI / 2 - 0.4], PI * 1.1)
          .cyl(0.05, 0.05, 0.2, [-0.68, 0.36, 0], BRASS)
          .cyl(0.3, 0.34, 0.08, [-0.68, 0.24, 0], BRASS);
      },
      bars(k) {
        k.box(1.15, 0.05, 0.55, [0.72, 0.26, 0], DARKSTEEL, 0.02);
        [0.3, 0.52, 0.42, 0.78, 1.05].forEach((h, i) =>
          k.box(
            0.17,
            h,
            0.36,
            [0.28 + i * 0.22, 0.28 + h / 2, 0],
            mt(
              ["#1f5fbf", "#3fa34d", "#f08a24", "#1f5fbf", "#ffcc00"][i],
              (["m", "g", "o", "m", "d"] as const)[i],
              0.75,
              0.35,
            ),
            0.015,
          ),
        );
        k.tube(
          [
            [0.25, 0.75, 0.24],
            [0.5, 1.0, 0.24],
            [0.72, 0.92, 0.24],
            [0.94, 1.28, 0.24],
            [1.18, 1.52, 0.24],
          ],
          0.022,
          STEEL,
        );
      },
      bubble(k) {
        k.box(0.78, 0.42, 0.14, [0.3, 1.66, 0.12], plas("#f4f5f3", 0.55), 0.13).add(
          new THREE.ConeGeometry(0.1, 0.22, 4),
          [0.08, 1.4, 0.12],
          plas("#f4f5f3", 0.55),
          [PI, 0, 0],
        );
        for (let i = 0; i < 3; i++) k.sph(0.055, [0.1 + i * 0.2, 1.66, 0.16], mt("#1f5fbf", "d", 0.9));
      },
    },
  },
  akin: {
    half: 1.45,
    height: 2.7,
    shell(k) {
      const c = plas("#e0644a", 0.13);
      c.x = "o";
      c.k = 0.17;
      k.box(2.5, 2.2, 1.0, [0, 1.28, 0], c, 0.26);
      for (let i = 0; i < 7; i++)
        for (const z of [-0.5, 0.5]) k.box(0.09, 1.9, 0.06, [-0.93 + i * 0.31, 1.28, z], c, 0.03);
      k.box(2.54, 2.24, 0.05, [0, 1.28, 0], mt("#a83f2b", "g", 0.12), 0.24);
      for (const x of [-0.95, 0.95])
        for (const z of [-0.36, 0.36]) {
          k.cyl(0.13, 0.13, 0.09, [x, 0.13, z], RUBBER, [0, 0, PI / 2]).cyl(
            0.05,
            0.05,
            0.12,
            [x, 0.13, z],
            STEEL,
            [0, 0, PI / 2],
          );
        }
      for (const x of [-0.32, 0.32]) k.cyl(0.03, 0.03, 0.42, [x, 2.55, -0.2], STEEL);
      k.box(0.78, 0.09, 0.12, [0, 2.76, -0.2], RUBBER, 0.04).box(
        0.2,
        0.36,
        0.08,
        [1.24, 1.28, 0],
        STEEL,
        0.03,
      );
    },
    items: {
      bands(k) {
        (["#ffcc00", "#1f5fbf", "#3fa34d", "#f4f5f3"] as const).forEach((c, i) => {
          const x = -0.78 + (i % 2) * 0.42,
            y = 0.62 + Math.floor(i / 2) * 0.42 + (i % 2) * 0.12;
          k.cyl(0.25, 0.25, 0.13, [x, y, 0.1], mt(c, "g", 0.75, 0.5), [1.15, 0, 0.3 - i * 0.2], 32, true).box(
            0.12,
            0.13,
            0.07,
            [x, y - 0.11, 0.32],
            mt("#ddd", "d", 0.6, 0.3, 0.8),
            0.02,
          );
        });
      },
      tickets(k) {
        for (let i = 0; i < 6; i++) {
          const a = -0.45 + i * 0.18;
          k.ext(
            ticketShape(1.0, 0.42),
            0.02,
            [0.45 + Math.sin(-a) * 0.35, 1.72 + i * 0.012, -0.28 + i * 0.045],
            mt(i % 2 ? "#ffcc00" : "#f7f4ea", "o", 0.6, 0.8),
            [0, 0, a],
          );
        }
        for (let i = 0; i < 9; i++)
          k.box(
            0.02 + (i % 3) * 0.012,
            0.2,
            0.01,
            [0.2 + i * 0.06, 1.8, 0.02],
            mt("#111", "d", 0.6),
            0,
            [0, 0, 0.45],
          );
      },
      pin(k) {
        k.sph(0.36, [0.55, 1.12, 0.1], mt("#e2532f", "m", 0.38, 0.3, 0.2))
          .add(
            new THREE.ConeGeometry(0.335, 0.66, 28, 1, true),
            [0.55, 0.68, 0.1],
            mt("#e2532f", "m", 0.38, 0.3, 0.2),
            [PI, 0, 0],
          )
          .sph(0.15, [0.55, 1.12, 0.1], mt("#fff", "d", 0.75, 0.3))
          .tor(0.3, 0.03, [0.55, 0.3, 0.1], STEEL, [PI / 2, 0, 0]);
      },
      bell(k) {
        const pts = [
          [0.0, 0.42],
          [0.1, 0.41],
          [0.17, 0.34],
          [0.2, 0.2],
          [0.24, 0.08],
          [0.34, 0],
        ].map(([x, y]) => new THREE.Vector2(x, y));
        k.add(new THREE.LatheGeometry(pts, 28), [-0.55, 1.62, 0.1], BRASS)
          .sph(0.08, [-0.55, 1.58, 0.1], mt("#5b636b", "d", 0.9))
          .tor(0.06, 0.02, [-0.55, 2.08, 0.1], BRASS);
      },
    },
  },
  fieldops: {
    half: 1.4,
    height: 1.9,
    shell(k) {
      k.box(2.6, 1.75, 1.3, [0, 0.9, 0], card("#c79a63", 0.2), 0.02)
        .box(2.62, 0.02, 0.24, [0, 1.785, 0], mt("#e7d3a8", "o", 0.3, 0.4))
        .box(0.02, 0.5, 0.24, [1.31, 1.55, 0], mt("#e7d3a8", "o", 0.3, 0.4))
        .box(0.02, 0.5, 0.24, [-1.31, 1.55, 0], mt("#e7d3a8", "o", 0.3, 0.4));
      k.box(0.7, 0.45, 0.01, [0.75, 1.2, 0.655], PAPER).box(
        0.5,
        0.06,
        0.012,
        [0.75, 1.3, 0.657],
        mt("#222", "o", 0.3),
      );
      for (let i = 0; i < 12; i++)
        k.box(0.018 + (i % 3) * 0.01, 0.16, 0.012, [0.52 + i * 0.042, 1.12, 0.657], mt("#222", "o", 0.3));
      for (const s of [-1, 1])
        k.ext(
          new THREE.Shape([
            new THREE.Vector2(-0.09, 0),
            new THREE.Vector2(0.09, 0),
            new THREE.Vector2(0, 0.17),
          ]),
          0.01,
          [-0.95 + s * 0.13, 1.2, 0.655],
          mt("#222", "o", 0.4),
        );
    },
    items: {
      floppy(k) {
        k.box(1.1, 1.12, 0.08, [-0.62, 0.92, 0.1], plas("#26313f", 0.42), 0.03)
          .box(0.62, 0.4, 0.1, [-0.58, 1.28, 0.1], STEEL, 0.01)
          .box(0.13, 0.28, 0.11, [-0.44, 1.28, 0.1], mt("#26313f", "d", 0.7))
          .box(0.84, 0.52, 0.09, [-0.62, 0.66, 0.1], PAPER, 0.01)
          .cyl(0.4, 0.4, 0.015, [-0.62, 0.88, 0.1], mt("#5a3a20", "o", 0.6), [PI / 2, 0, 0], 40)
          .cyl(0.13, 0.13, 0.05, [-0.62, 0.88, 0.1], DARKSTEEL, [PI / 2, 0, 0]);
      },
      phone(k) {
        phone(k, [0.72, 0.95, 0.12], 1.22, [0, 0, -0.06]);
        k.tube(
          [
            [-0.1, 0.8, 0.1],
            [0.05, 0.6, 0.2],
            [0.1, 0.32, 0.25],
            [0.35, 0.18, 0.2],
            [0.6, 0.22, 0.12],
            [0.72, 0.36, 0.12],
          ],
          0.035,
          mt("#ffcc00", "m", 0.75, 0.5),
        )
          .box(0.16, 0.2, 0.1, [-0.1, 0.86, 0.1], DARKSTEEL, 0.02)
          .box(0.14, 0.16, 0.07, [0.72, 0.32, 0.12], DARKSTEEL, 0.02);
      },
      invoice(k) {
        k.cyl(0.2, 0.2, 0.7, [0.1, 1.42, -0.3], PAPER, [0, 0, PI / 2])
          .cyl(0.14, 0.14, 0.7, [0.1, 1.42, -0.3], PAPER, [0, 0, PI / 2])
          .cyl(0.06, 0.06, 0.74, [0.1, 1.42, -0.3], card("#c79a63", 0.6), [0, 0, PI / 2])
          .box(0.68, 0.9, 0.015, [0.1, 1.0, -0.12], PAPER);
        for (let i = 0; i < 6; i++)
          k.box(0.3 + (i % 3) * 0.1, 0.03, 0.02, [0.0, 1.3 - i * 0.12, -0.11], mt("#333", "m", 0.45));
      },
    },
  },
  ehr: {
    half: 1.5,
    height: 2.3,
    shell(k) {
      const l = cloth("#3a2a22", 0.17),
        s = new THREE.Shape();
      s.moveTo(-1.35, 0.1);
      s.lineTo(1.35, 0.1);
      s.quadraticCurveTo(1.42, 1.1, 1.0, 1.75);
      s.lineTo(-1.0, 1.75);
      s.quadraticCurveTo(-1.42, 1.1, -1.35, 0.1);
      k.ext(s, 1.0, [0, 0, 0], l, undefined, 0.07)
        .box(2.1, 0.12, 0.3, [0, 1.84, 0], BRASS, 0.04)
        .box(0.26, 0.24, 0.1, [0, 1.72, 0.56], BRASS, 0.03);
      k.tor(0.34, 0.055, [0, 1.92, 0.14], cloth("#241913", 0.5), [0, 0, 0], PI).tor(
        0.34,
        0.055,
        [0, 1.92, -0.14],
        cloth("#241913", 0.5),
        [0, 0, 0],
        PI,
      );
      k.box(0.16, 0.52, 0.02, [-0.75, 1.0, 0.58], mt("#fff", "o", 0.3)).box(
        0.52,
        0.16,
        0.021,
        [-0.75, 1.0, 0.58],
        mt("#fff", "o", 0.3),
      );
      for (const x of [-1.25, 1.25]) for (const z of [-0.4, 0.4]) k.cyl(0.07, 0.07, 0.1, [x, 0.05, z], BRASS);
    },
    items: {
      lock(k) {
        padlock(k, [0.62, 0.62, 0.12], 1.15);
      },
      steth(k) {
        k.tube(
          [
            [-0.98, 1.45, 0.1],
            [-1.0, 1.1, 0.12],
            [-0.72, 0.82, 0.14],
            [-0.45, 1.1, 0.12],
            [-0.44, 1.45, 0.1],
          ],
          0.028,
          STEEL,
        )
          .tube(
            [
              [-0.72, 0.82, 0.14],
              [-0.74, 0.5, 0.2],
              [-0.4, 0.26, 0.22],
              [-0.05, 0.42, 0.2],
              [0.0, 0.8, 0.14],
              [-0.04, 1.12, 0.1],
            ],
            0.042,
            mt("#1f5fbf", "g", 0.8, 0.5),
          )
          .cyl(0.18, 0.18, 0.08, [-0.05, 1.25, 0.1], mt("#c9ced3", "d", 0.7, 0.25, 1), [PI / 2, 0, 0])
          .tor(0.18, 0.03, [-0.05, 1.25, 0.14], STEEL)
          .sph(0.055, [-0.98, 1.48, 0.1], RUBBER)
          .sph(0.055, [-0.44, 1.48, 0.1], RUBBER);
      },
      key(k) {
        key(k, [0.32, 1.42, -0.15], 0.85, -0.18);
      },
    },
  },
  ecommerce: {
    half: 1.2,
    height: 2.6,
    shell(k) {
      const p = cloth("#f3efe6", 0.13),
        p2 = cloth("#ffcc00", 0.3);
      for (const z of [-0.5, 0.5])
        k.box(2.1, 2.1, 0.03, [0, 1.07, z], p).box(2.104, 0.3, 0.034, [0, 0.42, z], p2);
      for (const x of [-1.05, 1.05])
        k.box(0.03, 2.1, 1, [x, 1.07, 0], p).box(0.034, 0.3, 1.004, [x, 0.42, 0], p2);
      k.box(2.1, 0.03, 1, [0, 0.02, 0], p);
      for (const z of [-0.5, 0.5])
        k.tube(
          [
            [-0.42, 2.0, z],
            [-0.38, 2.45, z * 0.9],
            [0, 2.66, z * 0.8],
            [0.38, 2.45, z * 0.9],
            [0.42, 2.0, z],
          ],
          0.032,
          cloth("#d64f2a", 0.55),
        )
          .tor(0.05, 0.015, [-0.42, 2.0, z * 1.03], BRASS)
          .tor(0.05, 0.015, [0.42, 2.0, z * 1.03], BRASS);
    },
    items: {
      boxes(k) {
        const r = rng(12),
          cs = ["#c79a63", "#1f5fbf", "#e2532f", "#3fa34d", "#f4f5f3"];
        for (let y = 0; y < 3; y++)
          for (let x = 0; x < 5; x++)
            for (let z = 0; z < 2; z++) {
              const h = 0.26 + r() * 0.05,
                px = -0.74 + x * 0.37,
                py = 0.2 + y * 0.33,
                pz = -0.2 + z * 0.4;
              k.box(0.32, h, 0.32, [px, py, pz], mt(cs[Math.floor(r() * 5)], "o", 0.32, 0.8), 0.012, [
                0,
                (r() - 0.5) * 0.2,
                0,
              ]);
              const q = Math.floor(r() * 4),
                im: Mat = mt("#888", (["m", "g", "d", "o"] as const)[q], 0.75);
              if (q === 0) k.tor(0.08, 0.025, [px, py, pz], im);
              else if (q === 1) k.sph(0.08, [px, py, pz], im);
              else if (q === 2) k.cyl(0.05, 0.05, 0.16, [px, py, pz], im);
              else k.box(0.13, 0.13, 0.13, [px, py, pz], im);
            }
      },
      watch(k) {
        const c: [number, number, number] = [-0.42, 1.52, 0.05];
        k.cyl(0.37, 0.37, 0.13, c, mt("#c9ced3", "m", 0.45, 0.25, 0.9), [PI / 2, 0, 0], 36)
          .tor(0.37, 0.045, c, BRASS)
          .cyl(0.31, 0.31, 0.14, c, PAPER, [PI / 2, 0, 0], 36)
          .cyl(0.05, 0.05, 0.14, [c[0], 2.0, 0.05], BRASS)
          .cyl(0.09, 0.09, 0.07, [c[0], 2.08, 0.05], BRASS);
        for (let i = 0; i < 12; i++)
          k.box(
            0.022,
            i % 3 ? 0.05 : 0.09,
            0.02,
            [c[0] + Math.sin((i * PI) / 6) * 0.26, c[1] + Math.cos((i * PI) / 6) * 0.26, 0.13],
            mt("#111", "d", 0.8),
            0,
            [0, 0, (-i * PI) / 6],
          );
        k.box(0.03, 0.24, 0.02, [c[0] + 0.05, c[1] + 0.1, 0.14], mt("#d22", "d", 0.9), 0, [0, 0, -0.45]).tor(
          0.12,
          0.025,
          [c[0] + 0.06, c[1] - 0.05, 0.02],
          DARKSTEEL,
        );
      },
      tag(k) {
        const s = new THREE.Shape();
        s.moveTo(-0.3, -0.36);
        s.lineTo(0.3, -0.36);
        s.lineTo(0.3, 0.24);
        s.lineTo(0.14, 0.4);
        s.lineTo(-0.14, 0.4);
        s.lineTo(-0.3, 0.24);
        s.closePath();
        const h = new THREE.Path();
        h.absarc(0, 0.26, 0.06, 0, PI * 2, true);
        s.holes.push(h);
        k.ext(s, 0.05, [0.5, 1.5, 0.12], mt("#ffcc00", "o", 0.75, 0.7), [0, 0, -0.2])
          .box(0.36, 0.06, 0.06, [0.47, 1.42, 0.12], mt("#222", "d", 0.7), 0, [0, 0, -0.2])
          .box(0.24, 0.06, 0.06, [0.42, 1.3, 0.12], mt("#222", "d", 0.7), 0, [0, 0, -0.2])
          .tube(
            [
              [0.55, 1.76, 0.12],
              [0.6, 1.95, 0.14],
              [0.4, 2.08, 0.1],
              [0.3, 1.9, 0.08],
            ],
            0.014,
            cloth("#d64f2a", 0.8),
          );
      },
    },
  },
  ticketing: {
    half: 1.55,
    height: 2.1,
    shell(k) {
      const a = mt("#8f979f", "m", 0.11, 0.35, 0.7),
        e = mt("#dfe3e6", "m", 0.35, 0.25, 0.95);
      k.box(2.9, 1.9, 1.1, [0, 1.0, 0], a, 0.03);
      for (const y of [0.06, 1.94])
        for (const z of [-0.55, 0.55]) k.box(2.96, 0.09, 0.09, [0, y, z], e, 0.02);
      for (const x of [-1.45, 1.45]) {
        for (const z of [-0.55, 0.55]) k.box(0.09, 1.92, 0.09, [x, 1.0, z], e, 0.02);
        for (const y of [0.06, 1.94]) {
          k.box(0.09, 0.09, 1.12, [x, y, 0], e, 0.02);
          for (const z of [-0.55, 0.55]) k.sph(0.11, [x, y, z], STEEL);
        }
      }
      for (const x of [-0.85, 0.85])
        k.box(0.3, 0.34, 0.05, [x, 1.38, 0.57], e, 0.02).cyl(0.07, 0.07, 0.05, [x, 1.38, 0.6], DARKSTEEL, [
          PI / 2,
          0,
          0,
        ]);
      k.box(2.94, 0.04, 1.14, [0, 1.38, 0], e).box(0.6, 0.09, 0.09, [0, 2.0, 0.2], RUBBER, 0.04);
    },
    items: {
      tickets(k) {
        for (let r = 0; r < 5; r++)
          for (let i = 0; i < 10; i++)
            k.ext(
              ticketShape(0.62, 0.27, 0.04),
              0.012,
              [-0.98 + (r % 2) * 0.1, 0.36 + r * 0.32, -0.36 + i * 0.075],
              mt(["#ffcc00", "#f7f4ea", "#e2532f"][r % 3], "o", 0.26, 0.8),
              [0, 0.12, (i % 2) * 0.05],
            );
      },
      turnstile(k) {
        k.cyl(0.14, 0.18, 1.2, [0.1, 0.75, 0], STEEL)
          .box(0.44, 0.34, 0.5, [0.1, 1.36, 0], mt("#c9ced3", "m", 0.5, 0.3, 0.9), 0.06)
          .cyl(0.34, 0.38, 0.08, [0.1, 0.18, 0], DARKSTEEL)
          .sph(0.1, [0.1, 1.36, 0.3], DARKSTEEL)
          .tor(0.12, 0.03, [0.1, 1.36, 0], BRASS);
        for (let i = 0; i < 3; i++) {
          const a = -PI / 2 + (i * PI * 2) / 3;
          k.tube(
            [
              [0.1, 1.36, 0.32],
              [0.1 + Math.cos(a) * 0.28, 1.36 + Math.sin(a) * 0.28, 0.38],
              [0.1 + Math.cos(a) * 0.6, 1.36 + Math.sin(a) * 0.42, 0.42],
            ],
            0.045,
            mt("#c9ced3", "d", 0.55, 0.25, 1),
          );
        }
      },
      monitor(k) {
        k.box(0.86, 0.6, 0.08, [0.93, 0.95, -0.1], plas("#26292d", 0.4), 0.03)
          .box(0.78, 0.52, 0.02, [0.93, 0.95, -0.05], SCREEN)
          .box(0.08, 0.3, 0.05, [0.93, 0.55, -0.1], STEEL)
          .box(0.44, 0.04, 0.28, [0.93, 0.38, -0.1], STEEL, 0.015);
        for (let y = 0; y < 5; y++)
          for (let x = 0; x < 10; x++)
            k.box(
              0.05,
              0.065,
              0.02,
              [0.61 + x * 0.071, 0.76 + y * 0.095, -0.03],
              mt(x * 3 + y * 7 > 30 ? "#ffcc00" : "#3fa34d", "m", 0.6, 0.4),
            );
      },
    },
  },
  copytrading: {
    half: 1.45,
    height: 1.9,
    shell(k) {
      k.box(2.7, 1.7, 0.62, [0, 0.9, 0], mt("#26406b", "o", 0.2, 0.4, 0.1), 0.2)
        .box(2.74, 0.06, 0.66, [0, 1.5, 0], cloth("#1a2c4c", 0.35))
        .box(0.5, 0.5, 0.12, [1.18, 0.95, 0.3], mt("#1a2c4c", "o", 0.4, 0.4), 0.08)
        .cyl(0.1, 0.1, 0.08, [1.12, 0.95, 0.38], BRASS, [PI / 2, 0, 0]);
      for (let i = 0; i < 20; i++)
        k.box(0.07, 0.015, 0.01, [-1.1 + i * 0.115, 0.2, 0.315], mt("#e8d9a8", "o", 0.3));
    },
    items: {
      coins(k) {
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 2; j++) {
            const p: [number, number, number] = [-0.9 + i * 0.52, 1.18 - j * 0.52, j ? 0.12 : -0.05],
              g = j ? GOLD : STEEL;
            k.cyl(0.21, 0.21, 0.06, p, g, [PI / 2, 0, 0], 36).tor(0.2, 0.025, [p[0], p[1], p[2] + 0.03], g);
            const s = 3 + i;
            k.cyl(0.1, 0.1, 0.09, p, mt("#fff", "d", 0.6, 0.3, 0.8), [PI / 2, 0, 0], s);
          }
        for (let i = 0; i < 3; i++)
          k.tube(
            [
              [-0.9 + i * 0.52, 0.97, -0.04],
              [-0.78 + i * 0.52, 0.92, 0.08],
              [-0.9 + i * 0.52, 0.87, 0.12],
            ],
            0.015,
            mt("#c00", "m", 0.9),
          );
      },
      chain(k) {
        for (let i = 0; i < 11; i++)
          k.tor(
            0.085,
            0.024,
            [-1.05 + i * 0.125, 0.34 + Math.sin(i * 0.6) * 0.03, 0],
            STEEL,
            [i % 2 ? PI / 2 : 0.2, 0, 0],
            PI * 2,
            [1.25, 0.8, 1],
          );
      },
      cube(k) {
        const p: [number, number, number] = [0.76, 1.0, 0];
        k.box(0.5, 0.5, 0.36, p, GLASS, 0.03, [0, 0.5, 0]).box(
          0.24,
          0.24,
          0.2,
          p,
          mt("#ffcc00", "d", 0.8, 0.4),
          0.02,
          [0, 0.5, 0],
        );
        for (const x of [-1, 1])
          for (const y of [-1, 1])
            k.cyl(0.02, 0.02, 0.4, [p[0] + x * 0.22, p[1] + y * 0.22, 0], STEEL, [PI / 2, 0, 0]);
        k.tube(
          [
            [0.28, 0.36, 0],
            [0.5, 0.42, 0],
            [0.7, 0.55, 0],
            [0.76, 0.75, 0],
          ],
          0.02,
          STEEL,
        );
      },
    },
  },
};

const tray = (k: Kit, x: number, w: number, d: number, col = "#9aa1a8") => {
  const g = mt(col, "g", 0.13, 0.55);
  k.box(w, 0.05, d, [x, 0.04, 0], g, 0.02)
    .box(w, 0.32, 0.05, [x, 0.18, d / 2], g, 0.02)
    .box(w, 0.32, 0.05, [x, 0.18, -d / 2], g, 0.02)
    .box(0.05, 0.32, d, [x - w / 2, 0.18, 0], g, 0.02)
    .box(0.05, 0.32, d, [x + w / 2, 0.18, 0], g, 0.02)
    .box(w + 0.1, 0.035, 0.1, [x, 0.34, d / 2 + 0.03], g, 0.01)
    .box(w + 0.1, 0.035, 0.1, [x, 0.34, -d / 2 - 0.03], g, 0.01);
};
/** One loose object per skill, a different family per tray. */
const LOOSE: Record<string, (k: Kit, i: number, p: [number, number, number], r: number) => void> = {
  frontend(k, i, p, r) {
    if (i % 3 === 0) phone(k, [p[0], p[1] + 0.05, p[2]], 0.5, [-PI / 2, 0, 0]);
    else if (i % 3 === 1)
      k.box(0.42, 0.04, 0.3, p, mt("#c9ced3", "m", 0.45, 0.3, 0.8), 0.02, [0, r, 0])
        .box(0.36, 0.02, 0.22, [p[0], p[1] + 0.03, p[2]], SCREEN, 0, [0, r, 0])
        .box(0.2, 0.03, 0.14, p, BATT, 0, [0, r, 0]);
    else
      k.box(0.26, 0.14, 0.38, p, mt("#f4f5f3", "g", 0.5), 0.07, [0, r, 0])
        .box(0.03, 0.03, 0.12, [p[0], p[1] + 0.08, p[2] + 0.08], DARKSTEEL)
        .box(0.16, 0.03, 0.2, p, PCB);
  },
  backend(k, i, p, r) {
    if (i % 2) {
      k.cyl(0.16, 0.16, 0.08, p, STEEL, undefined, 24).cyl(0.06, 0.06, 0.1, p, mt("#333", "d", 0.8));
      for (let a = 0; a < 8; a++)
        k.box(
          0.07,
          0.08,
          0.07,
          [p[0] + Math.cos((a * PI) / 4) * 0.18, p[1], p[2] + Math.sin((a * PI) / 4) * 0.18],
          STEEL,
          0,
          [0, (-a * PI) / 4, 0],
        );
    } else
      k.box(0.42, 0.13, 0.32, p, mt("#33383e", "m", 0.4, 0.4, 0.6), 0.02, [0, r, 0])
        .box(0.3, 0.1, 0.1, p, PCB, 0, [0, r, 0])
        .box(0.08, 0.02, 0.33, [p[0] - 0.1, p[1] + 0.04, p[2]], YEL, 0, [0, r, 0]);
  },
  data(k, i, p) {
    for (let j = 0; j < 3; j++)
      k.cyl(
        0.24,
        0.24,
        0.1,
        [p[0], p[1] + j * 0.13, p[2]],
        mt(
          ["#1f5fbf", "#e2532f", "#3fa34d", "#ffcc00"][i % 4],
          (["m", "o", "g", "d"] as const)[i % 4],
          0.6,
          0.35,
        ),
        undefined,
        28,
      );
  },
  cloud(k, i, p, r) {
    const c = ["#e2532f", "#1f5fbf", "#ffcc00", "#3fa34d"][i % 4];
    k.box(0.44, 0.2, 0.2, [p[0], p[1] + 0.04, p[2]], mt(c, "m", 0.35, 0.5, 0.3), 0.01, [0, r * 0.4, 0]);
    for (let j = 0; j < 6; j++)
      k.box(0.02, 0.18, 0.215, [p[0] - 0.17 + j * 0.068, p[1] + 0.04, p[2]], mt(c, "m", 0.4, 0.5, 0.3), 0, [
        0,
        r * 0.4,
        0,
      ]);
    k.sph(0.06, [p[0], p[1] + 0.04, p[2]], mt("#888", (["o", "g", "d"] as const)[i % 3], 0.9));
  },
  ai(k, i, p, r) {
    if (i % 3 === 2) key(k, [p[0] - 0.2, p[1] + 0.02, p[2]], 0.5, 0);
    else {
      k.box(0.3, 0.05, 0.3, p, mt("#22262b", "g", 0.7, 0.4), 0.01).box(
        0.13,
        0.06,
        0.13,
        p,
        mt("#e8b93c", "d", 0.8, 0.3, 0.9),
      );
      for (let j = 0; j < 5; j++)
        k.box(0.4, 0.02, 0.025, [p[0], p[1], p[2] - 0.11 + j * 0.055], GOLD).box(
          0.025,
          0.02,
          0.4,
          [p[0] - 0.11 + j * 0.055, p[1], p[2]],
          GOLD,
        );
    }
  },
};

export function buildBag(
  id: string,
  shared: { real: THREE.Material; xray: THREE.Material },
  font: string,
): Bag {
  const group = new THREE.Group(),
    spin = new THREE.Group();
  group.add(spin);
  const items: Item[] = [];
  const put = (iid: string, k: Kit) => {
    const d = k.duo();
    const it: Item = Object.assign(d, { id: iid, home: d.group.position.clone(), lift: 0, vy: 0, y: 0 });
    d.xray.userData.item = it;
    d.real.userData.item = it;
    items.push(it);
    spin.add(d.group);
  };
  const shell = new Kit();
  if (id === "skills") {
    const r = rng(77);
    SKILLS.forEach((g, gi) => {
      const x = -2.9 + gi * 1.45,
        k = new Kit();
      tray(k, x, 1.3, 2.35);
      k.box(1.16, 0.02, 0.34, [x, 0.3, 1.36], PAPER, 0.01, [0.55, 0, 0]);
      g.items.forEach((_, i) => {
        const n = g.items.length,
          col = i % 2,
          rows = Math.ceil(n / 2),
          row = Math.floor(i / 2);
        LOOSE[g.id](
          k,
          i,
          [
            x - 0.3 + col * 0.6 + (r() - 0.5) * 0.08,
            0.14,
            (row - (rows - 1) / 2) * (2.0 / rows) + (r() - 0.5) * 0.05,
          ],
          (r() - 0.5) * 0.9,
        );
      });
      put(g.id, k);
      // a printed card on the front rim names the tray
      const cv = document.createElement("canvas");
      cv.width = 512;
      cv.height = 150;
      const c = cv.getContext("2d")!;
      c.fillStyle = "#14171a";
      c.textAlign = "center";
      c.textBaseline = "middle";
      let fs = 104;
      c.font = `700 ${fs}px ${font}`;
      fs *= Math.min(1, 476 / c.measureText(g.title).width);
      c.font = `700 ${fs}px ${font}`;
      c.fillText(g.title, 256, 80);
      const card6 = decal(cv, 1.12, 0.328, "d", 1.2);
      card6.position.set(x, 0.3 + 0.012, 1.36 + 0.008);
      card6.rotation.x = 0.55 - PI / 2;
      items[items.length - 1].group.add(card6);
    });
    return { group, spin, items, half: 3.7, height: 0.8 };
  }
  if (id === "contact") {
    tray(shell, 0, 3.0, 1.9);
    const a = new Kit();
    phone(a, [-0.9, 0.16, 0.1], 1.15, [-PI / 2 + 0.05, 0, 0.0]);
    put("phone", a);
    const b = new Kit();
    b.box(0.75, 0.09, 1.05, [0.05, 0.13, 0], cloth("#1d2f52", 0.55), 0.02, [0, 0.25, 0])
      .box(0.7, 0.06, 1.0, [0.05, 0.13, 0], PAPER, 0, [0, 0.25, 0])
      .tor(0.16, 0.02, [0.05, 0.185, -0.05], GOLD, [PI / 2, 0, 0])
      .box(0.4, 0.02, 0.05, [0.0, 0.185, 0.25], GOLD, 0, [0, 0.25, 0])
      .box(0.14, 0.03, 0.12, [0.12, 0.14, 0.3], mt("#e8b93c", "d", 0.9));
    put("passport", b);
    const c = new Kit();
    c.tor(0.2, 0.02, [0.95, 0.14, -0.35], STEEL, [PI / 2, 0, 0]);
    const kk = new Kit();
    key(kk, [0, 0, 0], 0.75, 0);
    kk.parts.forEach((q, i) => {
      const q2 = q.clone();
      q.rotateX(-PI / 2);
      q.rotateY(-1.2);
      q.translate(0.85, 0.12, -0.1);
      q2.rotateX(-PI / 2);
      q2.rotateY(-1.9);
      q2.translate(1.0, 0.16, -0.12);
      c.parts.push(q, q2);
      void i;
    });
    for (let i = 0; i < 5; i++)
      c.cyl(
        0.11,
        0.11,
        0.03,
        [0.7 + (i % 3) * 0.24, 0.1 + i * 0.012, 0.62 + (i % 2) * 0.12],
        i % 2 ? GOLD : STEEL,
      );
    put("keys", c);
    const s = shell.duo(shared);
    spin.add(s.group);
    return { group, spin, items, half: 1.6, height: 0.7 };
  }
  const def = D[id];
  for (const [iid, fn] of Object.entries(def.items)) {
    const k = new Kit();
    fn(k);
    put(iid, k);
    const r = items[items.length - 1].real;
    r.receiveShadow = false;
    (r.material as THREE.MeshStandardMaterial).envMapIntensity = 1.7;
  } // seen only through the lens, which saws the skin open
  def.shell(shell);
  const s = shell.duo(shared);
  spin.add(s.group);
  return { group, spin, items, half: def.half, height: def.height };
}

/** Anonymous suitcases for the conveyor in the background. */
export function strangerBag(i: number): Kit {
  const k = new Kit(),
    cs = ["#7a8791", "#a65a3a", "#4a6a78", "#c2a14a", "#59616a"],
    c = cloth(cs[i % 5], 0.16),
    h = 1.3 + (i % 3) * 0.3,
    w = 1.5 + (i % 2) * 0.6;
  k.box(w, h, 0.7, [0, h / 2 + 0.05, 0], c, 0.14).tor(0.22, 0.04, [0, h + 0.05, 0], RUBBER, [0, 0, 0], PI);
  for (let j = 0; j < 3; j++) k.box(0.05, h * 0.9, 0.74, [-w * 0.3 + j * w * 0.3, h / 2 + 0.05, 0], c);
  if (i % 3 === 0)
    k.box(0.7, 0.5, 0.08, [-0.2, 0.5, 0], mt("#888", "m", 0.4), 0.02).cyl(
      0.13,
      0.13,
      0.6,
      [0.5, 0.55, 0],
      mt("#888", "g", 0.5),
    );
  if (i % 3 === 1)
    k.box(0.3, 0.12, 0.8, [0.2, 0.3, 0], mt("#888", "o", 0.7), 0.05).tor(
      0.2,
      0.05,
      [-0.4, 0.8, 0],
      mt("#888", "m", 0.5),
    );
  if (i % 3 === 2)
    k.cyl(0.06, 0.06, 0.9, [0.3, 0.7, 0], mt("#888", "m", 0.6), [0, 0, 0.4]).sph(
      0.28,
      [-0.35, 0.5, 0],
      mt("#888", "o", 0.7),
    );
  return k;
}
