import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SceneId } from "../timeline";
import type { Form } from "./shapes";

export type Look = {
  top: string;
  mid: string;
  hor: string;
  glow: string;
  cloud: string;
  sun: string;
  land: string;
  wall: string;
  night: number;
  lamps: number;
  tone: number;
  accent: string;
};
const golden: Look = {
  top: "#8d7aa3",
  mid: "#eba78f",
  hor: "#fbd3a4",
  glow: "#fff0c9",
  cloud: "#fbd9bd",
  sun: "#fff3d2",
  land: "#6b4a63",
  wall: "#8a5c70",
  night: 0,
  lamps: 0.12,
  tone: 0,
  accent: "#a83a3c",
};
const L = (o: Partial<Look>, b: Look = golden): Look => ({ ...b, ...o });
const after = L({
  top: "#544a80",
  mid: "#c07b90",
  hor: "#f2a98d",
  glow: "#ffd9a6",
  cloud: "#eea39a",
  sun: "#ffe0a8",
  land: "#4f3b62",
  wall: "#6e4b70",
  lamps: 0.45,
  accent: "#8f2438",
});
const moon = L({
  top: "#2a2a52",
  mid: "#4b477c",
  hor: "#8f719c",
  glow: "#d9cfe6",
  cloud: "#6a6197",
  sun: "#fbf3e2",
  land: "#2b2a4c",
  wall: "#3d3863",
  night: 1,
  lamps: 1,
  tone: 1,
  accent: "#f0967f",
});

export type SceneDef = {
  forms: Form[];
  yaw: number;
  camY: number;
  look: Look;
  sun: [number, number]; // azimuth from the view axis, altitude
  loose: number;
  side: -1 | 0 | 1;
  field?: number;
  scale?: number;
};
/** side = where the paper hangs. The flock takes the other half of the sky. */
export const SCENES: Record<SceneId, SceneDef> = {
  hero: { forms: ["uday"], yaw: 0, camY: 9, look: golden, sun: [0.3, 0.15], loose: 0, side: 0 },
  about: {
    forms: ["murmur"],
    yaw: 0.42,
    camY: 34,
    look: L({ top: "#806b9b", mid: "#e4988a", hor: "#f8c59c" }),
    sun: [0.18, 0.1],
    loose: 1.5,
    side: -1,
    scale: 1.05,
  },
  akin: {
    forms: ["pin", "pins"],
    yaw: -0.25,
    camY: 30,
    look: L({ top: "#705c90", mid: "#de8f86", hor: "#f6bb94", lamps: 0.25 }),
    sun: [-0.42, 0.12],
    loose: 0,
    side: 1,
  },
  tradyon: {
    forms: ["bubble", "bars"],
    yaw: 0.36,
    camY: 38,
    look: after,
    sun: [0.36, 0.06],
    loose: 0,
    side: -1,
  },
  delivo: {
    forms: ["ship"],
    yaw: 0.02,
    camY: 13,
    look: L({ top: "#4b4478", mid: "#b0708d", hor: "#ef9f86" }, after),
    sun: [-0.3, 0.045],
    loose: 0,
    side: 1,
  },
  fieldops: {
    forms: ["shop"],
    yaw: -0.5,
    camY: 32,
    look: L({ top: "#4a4376", mid: "#a96e90", hor: "#e8998a", lamps: 0.7 }, after),
    sun: [0.5, 0.02],
    loose: 0,
    side: -1,
  },
  ehr: {
    forms: ["pulse", "key"],
    yaw: -0.05,
    camY: 40,
    look: L({ top: "#302f5a", mid: "#584d84", hor: "#b0778f", night: 0.5, lamps: 0.9 }, moon),
    sun: [-0.12, 0.42],
    loose: 0,
    side: 1,
  },
  ecommerce: { forms: ["cart"], yaw: 0.4, camY: 30, look: moon, sun: [0.12, 0.44], loose: 0, side: -1 },
  ticketing: {
    forms: ["queue", "queue2"],
    yaw: -0.1,
    camY: 44,
    look: L({ top: "#262650", mid: "#444276", hor: "#836a98" }, moon),
    sun: [-0.62, 0.4],
    loose: 0,
    side: 1,
  },
  copytrading: {
    forms: ["candles"],
    yaw: -0.46,
    camY: 36,
    look: L({ top: "#2c2d57", mid: "#4f4c84", hor: "#967ba6" }, moon),
    sun: [0.34, 0.45],
    loose: 0,
    side: -1,
  },
  skills: {
    forms: ["roost"],
    yaw: 0.05,
    camY: 12,
    look: L({
      top: "#8583ad",
      mid: "#d5a5b4",
      hor: "#f9cbac",
      glow: "#ffe3bd",
      cloud: "#eebcb9",
      sun: "#fff0cf",
      land: "#5a4a6a",
      wall: "#77607c",
      lamps: 0.3,
    }),
    sun: [0.36, 0.05],
    loose: 1.4,
    side: 0,
    field: 1,
  },
  contact: {
    forms: ["plane"],
    yaw: 0.3,
    camY: 34,
    look: L({
      top: "#a3b4d2",
      mid: "#f3cbb8",
      hor: "#ffe4bb",
      glow: "#fff6dc",
      cloud: "#fff0e0",
      sun: "#fffbe8",
      land: "#8a7288",
      wall: "#b08c94",
      lamps: 0,
    }),
    sun: [0.22, 0.13],
    loose: 0,
    side: -1,
  },
};

/** Tileable painted noise: r and g smooth, b streaky. Wraps in both directions. */
export function noiseTexture(size = 256): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4);
  const lattice = (seed: number, n: number) => {
    const a = new Float32Array(n * n);
    let s = seed;
    for (let i = 0; i < a.length; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      a[i] = s / 4294967296;
    }
    return a;
  };
  const layer = (seed: number, base: number, oct: number, sy = 1) => {
    const out = new Float32Array(size * size);
    let amp = 0.5;
    for (let o = 0; o < oct; o++, amp *= 0.52) {
      const n = base << o,
        g = lattice(seed + o * 101, n);
      for (let y = 0; y < size; y++)
        for (let x = 0; x < size; x++) {
          const fx = (x / size) * n,
            fy = ((y / size) * n * sy) % n,
            ix = fx | 0,
            iy = fy | 0;
          let u = fx - ix,
            v = fy - iy;
          u = u * u * (3 - 2 * u);
          v = v * v * (3 - 2 * v);
          const a = g[(iy % n) * n + (ix % n)],
            b = g[(iy % n) * n + ((ix + 1) % n)],
            c = g[((iy + 1) % n) * n + (ix % n)],
            d = g[((iy + 1) % n) * n + ((ix + 1) % n)];
          out[y * size + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
        }
    }
    return out;
  };
  const A = layer(11, 4, 5),
    B = layer(57, 5, 4),
    S = layer(93, 4, 5, 2);
  for (let i = 0; i < size * size; i++) {
    const f = (v: number) => Math.max(0, Math.min(255, (((v - 0.5) * 1.55 + 0.5) * 255) | 0));
    data[i * 4] = f(A[i]);
    data[i * 4 + 1] = f(B[i]);
    data[i * 4 + 2] = f(S[i]);
    data[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** One low-poly starling, wingspan 1, nose towards +z. */
export function birdGeometry(): THREE.InstancedBufferGeometry {
  const P: number[] = [],
    W: number[] = [];
  const v = (x: number, y: number, z: number, w = 0) => {
    P.push(x, y, z);
    W.push(w);
    return P.length / 3 - 1;
  };
  const nose = v(0, 0, 0.4),
    tl = v(-0.07, 0, -0.46),
    tr = v(0.07, 0, -0.46),
    l = v(-0.09, 0, 0.06),
    r = v(0.09, 0, 0.06),
    top = v(0, 0.08, 0.08);
  const idx = [nose, l, top, nose, top, r, top, l, tl, top, tl, tr, top, tr, r];
  for (const s of [-1, 1]) {
    const a = v(0.05 * s, 0.01, 0.2, 0.02 * s),
      b = v(0.05 * s, 0.01, -0.12, 0.02 * s),
      c = v(0.29 * s, 0.01, 0.26, 0.42 * s),
      d = v(0.27 * s, 0.01, -0.04, 0.42 * s),
      e = v(0.62 * s, 0.01, -0.1, 1 * s);
    idx.push(a, c, b, b, c, d, c, e, d);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("aWing", new THREE.Float32BufferAttribute(W, 1));
  g.setIndex(idx);
  return g;
}

/** Close-up bird: perched when open = 0, flying when open = 1. Feet at the origin. */
export function starlingGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g0: THREE.BufferGeometry, flap = 0) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.deleteAttribute("uv");
    g.computeVertexNormals();
    const n = g.getAttribute("position").count,
      a = new Float32Array(n),
      p = g.getAttribute("position");
    if (flap)
      for (let i = 0; i < n; i++) a[i] = Math.max(0.02, Math.abs(p.getX(i)) - 0.1) * Math.sign(p.getX(i));
    g.setAttribute("aFlap", new THREE.BufferAttribute(a, 1));
    parts.push(g);
  };
  const body = new THREE.SphereGeometry(1, 12, 9);
  body.scale(0.17, 0.18, 0.33);
  body.rotateX(-0.5);
  body.translate(0, 0.33, 0);
  add(body);
  const head = new THREE.SphereGeometry(0.125, 10, 8);
  head.translate(0, 0.55, 0.25);
  add(head);
  const beak = new THREE.ConeGeometry(0.034, 0.22, 5);
  beak.rotateX(Math.PI / 2 - 0.1);
  beak.translate(0, 0.545, 0.46);
  add(beak);
  const tail = new THREE.BoxGeometry(0.13, 0.03, 0.34);
  tail.rotateX(-0.62);
  tail.translate(0, 0.13, -0.38);
  add(tail);
  for (const s of [-1, 1]) {
    const w = new THREE.SphereGeometry(1, 8, 6);
    w.scale(0.05, 0.11, 0.3);
    w.rotateX(-0.55);
    w.translate(0.15 * s, 0.33, -0.06);
    add(w);
    const leg = new THREE.CylinderGeometry(0.014, 0.014, 0.2, 4);
    leg.translate(0.06 * s, 0.09, 0.02);
    add(leg);
    const sh = new THREE.Shape();
    sh.moveTo(0.08, 0.18);
    sh.quadraticCurveTo(0.4, 0.34, 0.62, 0.2);
    sh.quadraticCurveTo(0.95, 0.06, 1.16, -0.2);
    sh.quadraticCurveTo(0.7, -0.14, 0.5, -0.2);
    sh.quadraticCurveTo(0.3, -0.24, 0.08, -0.16);
    const wing = new THREE.ShapeGeometry(sh, 4);
    wing.rotateX(Math.PI / 2);
    if (s < 0) wing.scale(-1, 1, 1);
    wing.translate(0, 0.38, 0.02);
    add(wing, 1);
  }
  return mergeGeometries(parts)!;
}

const box = (w: number, h: number, d: number, x: number, y: number, z = 0) => {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.translate(x, y + h / 2, z);
  return g;
};
const dome = (r: number, x: number, y: number, z = 0, k = 1.15) => {
  const g = new THREE.SphereGeometry(r, 12, 6, 0, 6.2832, 0, Math.PI / 2).toNonIndexed();
  g.scale(1, k, 1);
  g.translate(x, y, z);
  const f = new THREE.ConeGeometry(r * 0.09, r * 0.9, 5).toNonIndexed();
  f.translate(x, y + r * k + r * 0.35, z);
  return mergeGeometries([g, f])!;
};
/** A seven-tier palace gateway in the manner of old Indore. */
export function palaceGeometry(): THREE.BufferGeometry {
  const p: THREE.BufferGeometry[] = [];
  let y = 0;
  [
    [17, 5.2],
    [16, 4.2],
    [14.6, 3.8],
    [13, 3.4],
    [10.6, 3],
    [8, 2.6],
    [5, 2.2],
  ].forEach(([w, h]) => {
    p.push(box(w, h - 0.35, 9 * (w / 17) + 1, 0, y));
    p.push(box(w + 1.1, 0.35, 10 * (w / 17) + 1.4, 0, y + h - 0.35));
    y += h;
  });
  p.push(dome(1.9, 0, y));
  for (const s of [-1, 1]) {
    p.push(box(20, 7.5, 9, s * 19, 0));
    p.push(box(20.8, 0.5, 9.6, s * 19, 7.5));
    p.push(box(5, 12, 6, s * 30, 0));
    p.push(dome(2.7, s * 30, 12));
    p.push(box(3, 3, 3, s * 10, 11));
    p.push(dome(1.7, s * 10, 14));
    for (let i = 0; i < 6; i++) p.push(box(1, 1.1, 1, s * (12 + i * 2.6), 8));
    p.push(box(2.6, 22, 2.6, s * 41, 0));
    p.push(dome(1.9, s * 41, 22, 0, 1.3));
  }
  return mergeGeometries(p)!;
}
export function shrineGeometry(): THREE.BufferGeometry {
  const p = [box(1, 0.55, 1, 0, 0), dome(0.42, 0, 0.55, 0, 1.1)];
  for (const a of [-1, 1]) for (const b of [-1, 1]) p.push(dome(0.13, a * 0.42, 0.55, b * 0.42));
  return mergeGeometries(p)!;
}

/** Two leafy lobes on a trunk; the outline is feathered in the shader. */
export function treeGeometry(): THREE.BufferGeometry {
  const lobe = (r: number, x: number, y: number, z: number) => {
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.deleteAttribute("uv");
    g.translate(x, y, z);
    return g;
  };
  const trunk = new THREE.CylinderGeometry(0.06, 0.12, 0.8, 5, 1, true).toNonIndexed();
  trunk.deleteAttribute("uv");
  trunk.translate(0, 0.4, 0);
  return mergeGeometries([lobe(0.78, -0.22, 1.25, 0.1), lobe(0.62, 0.46, 1.0, -0.12), trunk])!;
}
