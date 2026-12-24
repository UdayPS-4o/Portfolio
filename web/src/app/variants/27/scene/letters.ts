/* Words made of folded paper ribbon: every stroke is a strip, and each corner shows the fold. */
import * as THREE from "three";
import { clamp } from "../../_shared/kit";
import { C, group, paper, sheet, spring, type Pt } from "./paper";

type Stroke = [number, number, number, number];
const GLYPHS: Record<string, { w: number; s: Stroke[] }> = {
  E: {
    w: 0.62,
    s: [
      [0.62, 1, 0, 1],
      [0, 1, 0, 0],
      [0, 0, 0.62, 0],
      [0.1, 0.5, 0.52, 0.5],
    ],
  },
  X: {
    w: 0.74,
    s: [
      [0, 1, 0.74, 0],
      [0.74, 1, 0, 0],
    ],
  },
  P: {
    w: 0.62,
    s: [
      [0, 0, 0, 1],
      [0, 1, 0.62, 1],
      [0.62, 1, 0.62, 0.46],
      [0.62, 0.46, 0.1, 0.46],
    ],
  },
  R: {
    w: 0.62,
    s: [
      [0, 0, 0, 1],
      [0, 1, 0.62, 1],
      [0.62, 1, 0.62, 0.46],
      [0.62, 0.46, 0.1, 0.46],
      [0.24, 0.42, 0.62, 0],
    ],
  },
  I: { w: 0, s: [[0, 0, 0, 1]] },
  N: {
    w: 0.68,
    s: [
      [0, 0, 0, 1],
      [0, 1, 0.68, 0],
      [0.68, 0, 0.68, 1],
    ],
  },
  C: {
    w: 0.62,
    s: [
      [0.62, 1, 0, 1],
      [0, 1, 0, 0],
      [0, 0, 0.62, 0],
    ],
  },
  O: {
    w: 0.66,
    s: [
      [0, 0, 0, 1],
      [0, 1, 0.66, 1],
      [0.66, 1, 0.66, 0],
      [0.66, 0, 0, 0],
    ],
  },
  J: {
    w: 0.58,
    s: [
      [0.58, 1, 0.58, 0],
      [0.58, 0, 0, 0],
      [0, 0, 0, 0.36],
    ],
  },
  T: {
    w: 0.7,
    s: [
      [0, 1, 0.7, 1],
      [0.35, 1, 0.35, 0],
    ],
  },
  S: {
    w: 0.6,
    s: [
      [0.6, 1, 0, 1],
      [0, 1, 0, 0.5],
      [0, 0.5, 0.6, 0.5],
      [0.6, 0.5, 0.6, 0],
      [0.6, 0, 0, 0],
    ],
  },
};

/** `tall`: height of a letter against its width, `STRIP`: width of the ribbon. */
export function createWord(
  word: string,
  looks: { face: string; turn: string; fold: string }[],
  tall: number,
  STRIP = 0.235,
) {
  const root = new THREE.Group();
  const letters: { g: THREE.Group; strips: THREE.Object3D[]; corners: THREE.Object3D[] }[] = [];
  let x = 0;
  [...word].forEach((ch, n) => {
    const { w } = GLYPHS[ch],
      s = GLYPHS[ch].s.map(([x1, y1, x2, y2]): Stroke => [x1, y1 * tall, x2, y2 * tall]),
      look = looks[n % looks.length],
      g = group(x, STRIP / 2, 0);
    const strips: THREE.Object3D[] = [],
      corners: THREE.Object3D[] = [];
    s.forEach(([x1, y1, x2, y2], i) => {
      const len = Math.hypot(x2 - x1, y2 - y1),
        a = Math.atan2(y2 - y1, x2 - x1),
        h = STRIP / 2;
      const m = sheet(
        [
          [-h, -h],
          [len + h, -h],
          [len + h, h],
          [-h, h],
        ],
        paper(i % 2 ? look.turn : look.face),
        paper(look.fold),
        0.1,
      );
      m.position.set(x1, y1, (i % 2) * 0.075 + i * 0.004);
      m.rotation.z = a;
      g.add(m);
      strips.push(m);
      const next = s[i + 1];
      if (next && next[0] === x2 && next[1] === y2 && ch !== "X") {
        // the turned-over corner: half the square where two strips meet
        const b = Math.atan2(next[3] - next[1], next[2] - next[0]),
          ox = Math.cos(a) - Math.cos(b),
          oy = Math.sin(a) - Math.sin(b);
        const k = h * 0.99,
          tri: Pt[] =
            Math.abs(ox) > 0.9 && Math.abs(oy) > 0.9
              ? [
                  [Math.sign(ox) * k, Math.sign(oy) * k],
                  [-Math.sign(ox) * k, Math.sign(oy) * k],
                  [Math.sign(ox) * k, -Math.sign(oy) * k],
                ]
              : [];
        if (tri.length) {
          const c = sheet(tri, paper(look.fold), paper(look.fold), 0.02);
          c.position.set(x2, y2, 0.15 + i * 0.004);
          g.add(c);
          corners.push(c);
        }
      }
    });
    root.add(g);
    letters.push({ g, strips, corners });
    x += w + STRIP + 0.15;
  });
  const width = x - 0.15 - STRIP;
  for (const l of letters) l.g.position.x -= width / 2;
  return {
    root,
    letters,
    width: width + STRIP,
    /** Lying ribbons unroll stroke by stroke, then the letters stand up one after the other. */
    pose(k: number, hop: (i: number) => number = () => 0) {
      letters.forEach((l, i) => {
        const q = clamp(k * 1.7 - (i / letters.length) * 0.7);
        l.g.rotation.x = -(Math.PI / 2) * (1 - spring((q - 0.45) / 0.55));
        l.g.position.y = STRIP / 2 + hop(i);
        l.strips.forEach((s, j) => {
          s.scale.x = clamp((q / 0.6) * l.strips.length - j, 0.001, 1);
          s.visible = s.scale.x > 0.002;
        });
        for (const c of l.corners) c.visible = q > 0.55;
      });
    },
  };
}
export const WORD_COLOURS = {
  experience: [{ face: C.vermilion, turn: "#d9452e", fold: "#a62d1c" }],
  projects: [
    { face: C.mustard, turn: "#e5a224", fold: "#b97a10" },
    { face: C.vermilion, turn: "#d9452e", fold: "#a62d1c" },
    { face: C.white, turn: "#efe5d0", fold: "#cdbf9f" },
    { face: "#57bd85", turn: "#46a873", fold: "#2a7a4e" },
  ],
};
