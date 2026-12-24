/* Turns drawings into places to stand: anything that can be painted on a 2D canvas becomes a crowd formation. */
import * as THREE from "three";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import helvetiker from "three/examples/fonts/helvetiker_bold.typeface.json";
import { rng } from "../../_shared/kit";

const font = new Font(helvetiker as unknown as ConstructorParameters<typeof Font>[0]);

/** A formation: where everybody stands, relative to the middle of the stop. x to the right, z towards the camera. */
export type Formation = {
  n: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  /** heading */ r: Float32Array;
  /** size, 0 hides */ s: Float32Array;
  /** 0 arms down, 1 arms up */ arm: Float32Array;
  /** what they carry, see ITEM in crowd.ts */ item: Uint8Array;
  /** shirt colour */ c: Uint8Array;
  /** set to 1 to move someone without walking */ jump: Uint8Array;
};
export type Spot = { x: number; z: number; y?: number; c?: string | [number, number, number]; r?: number };

export function formation(n: number): Formation {
  return {
    n,
    x: new Float32Array(n),
    y: new Float32Array(n),
    z: new Float32Array(n),
    r: new Float32Array(n),
    s: new Float32Array(n).fill(1),
    arm: new Float32Array(n),
    item: new Uint8Array(n),
    c: new Uint8Array(n * 3).fill(255),
    jump: new Uint8Array(n),
  };
}
const tint = new THREE.Color();
export function rgb(hex: string): [number, number, number] {
  tint.set(hex).convertLinearToSRGB();
  return [tint.r * 255, tint.g * 255, tint.b * 255];
}
export function paint(f: Formation, k: number, c: string | [number, number, number]) {
  const [r, g, b] = typeof c === "string" ? rgb(c) : c;
  f.c[k * 3] = r;
  f.c[k * 3 + 1] = g;
  f.c[k * 3 + 2] = b;
}
export function fromSpots(spots: Spot[]): Formation {
  const f = formation(spots.length);
  spots.forEach((p, k) => {
    f.x[k] = p.x;
    f.z[k] = p.z;
    f.y[k] = p.y ?? 0;
    f.r[k] = p.r ?? 0;
    paint(f, k, p.c ?? "#ffffff");
  });
  return f;
}

type Draw = (g: CanvasRenderingContext2D) => void;
/**
 * Paint a picture w by h metres (origin in the middle) and get people standing on every painted spot, wearing its
 * colour. Give the head count, or the gap between two people.
 */
export function stamp(
  w: number,
  h: number,
  draw: Draw,
  o: { count?: number; gap?: number; seed?: number },
): Spot[] {
  const k = Math.min(12, 900 / Math.max(w, h)),
    cw = Math.ceil(w * k),
    ch = Math.ceil(h * k),
    cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = ch;
  const g = cv.getContext("2d", { willReadFrequently: true })!;
  g.scale(k, k);
  g.translate(w / 2, h / 2);
  draw(g);
  const d = g.getImageData(0, 0, cw, ch).data;
  let ink = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 128) ink++;
  const r = rng(o.seed ?? 7);
  const grid = (gap: number) => {
    const out: Spot[] = [],
      row = gap * 0.866;
    for (let j = 0, z = -h / 2 + row / 2; z < h / 2; z += row, j++)
      for (let x = -w / 2 + (j % 2 ? gap / 2 : 0); x < w / 2; x += gap) {
        const i = (Math.floor((z + h / 2) * k) * cw + Math.floor((x + w / 2) * k)) * 4;
        if (d[i + 3] > 128) out.push({ x, z, c: [d[i], d[i + 1], d[i + 2]] });
      }
    return out;
  };
  let gap = o.gap ?? Math.sqrt(ink / (k * k) / (o.count! * 0.866)),
    out = grid(gap);
  if (o.count) {
    for (let i = 0; i < 9 && out.length < o.count; i++) out = grid((gap *= 0.985));
    while (out.length > o.count) out.splice(Math.floor(r() * out.length), 1);
  }
  for (const p of out) {
    p.x += (r() - 0.5) * gap * 0.22;
    p.z += (r() - 0.5) * gap * 0.22;
  }
  return shuffle(out, r);
}
/** Mixed up, but still roughly from left to right, so that streams between formations do not tangle. */
function shuffle(list: Spot[], r: () => number) {
  return list
    .map((p) => ({ p, o: p.x + (r() - 0.5) * 26 }))
    .sort((a, b) => a.o - b.o)
    .map((q) => q.p);
}

/** Letters as outlines, centred, `w` metres wide. `tall` stretches them away from the camera. */
export function letters(text: string, w: number, tall = 1) {
  const all = [...text].map((ch) => font.generateShapes(ch, 10));
  const size = all.map((sh) => {
    const b = new THREE.Box2();
    sh.forEach((q) => q.getPoints(10).forEach((p) => b.expandByPoint(p)));
    return b;
  });
  const space = 1.1,
    total = size.reduce((a, b) => a + b.max.x - b.min.x, 0) + space * (text.length - 1),
    k = w / total;
  let x = -total / 2;
  return all.map((sh, i) => {
    const b = size[i],
      wide = (b.max.x - b.min.x) * k,
      deep = 10.2 * k * tall,
      cx = (x + (b.max.x - b.min.x) / 2) * k;
    x += b.max.x - b.min.x + space;
    const map = (p: THREE.Vector2) =>
      new THREE.Vector2((p.x - (b.min.x + b.max.x) / 2) * k, (p.y - 5.05) * k * tall);
    const shapes = sh.map((q) => {
      const s = new THREE.Shape(q.getPoints(10).map(map));
      s.holes = q.holes.map((hole) => new THREE.Path(hole.getPoints(10).map(map)));
      return s;
    });
    return { char: text[i], shapes, x: cx, w: wide, h: deep };
  });
}
export type Letter = ReturnType<typeof letters>[number];
/** Fills a letter on a formation canvas (world up is canvas up). */
export function fillShapes(g: CanvasRenderingContext2D, shapes: THREE.Shape[], x = 0, z = 0) {
  g.beginPath();
  for (const s of shapes)
    for (const path of [s.getPoints(), ...s.holes.map((h) => h.getPoints())]) {
      path.forEach((p, i) => (i ? g.lineTo(x + p.x, z - p.y) : g.moveTo(x + p.x, z - p.y)));
      g.closePath();
    }
  g.fill("evenodd");
}
