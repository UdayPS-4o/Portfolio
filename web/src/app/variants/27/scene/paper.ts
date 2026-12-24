/* Paper: colours, sheets with two sides and a real edge, printing on them, hinges, and labels that always read. */
import * as THREE from "three";
import { clamp, rng, span } from "../../_shared/kit";

export const C = {
  ink: "#20264f",
  indigo: "#31459f",
  vermilion: "#e8553d",
  mustard: "#f4b638",
  leaf: "#3f9d68",
  white: "#fffaf0",
  sky: "#8fcbe0",
  pink: "#f3aca2",
  kraft: "#d6ab74",
  mint: "#bfe3c8",
} as const;

export const FONTS = { head: "serif", body: "sans-serif" };

/* ---------------------------------------------------------------- motion --- */
/** 0..1 that shoots a little past the end before it rests, like a crease that springs. */
export const spring = (t: number) => {
  const x = clamp(t) - 1;
  return 1 + 2.3 * x * x * x + 1.3 * x * x;
};
export const ease = (t: number) => {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};
/** Eased part of a longer movement. */
export const part = (t: number, a: number, b: number) => ease(span(t, a, b));
export const popped = (t: number, a: number, b: number) => spring(span(t, a, b));

/* -------------------------------------------------------------- materials --- */
type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
export type Paper = THREE.MeshStandardMaterial;
const plain = new Map<string, Paper>();
let fibre: THREE.CanvasTexture | null = null;

/** Specks and short hairs, so that a flat colour still looks like paper. */
function scatterFibres(g: CanvasRenderingContext2D, w: number, h: number, seed: number, amount: number) {
  const r = rng(seed);
  for (let i = 0; i < amount; i++) {
    const x = r() * w,
      y = r() * h,
      a = r() * Math.PI * 2,
      l = 4 + r() * 11;
    g.strokeStyle = r() > 0.5 ? "rgba(255,255,255,.2)" : "rgba(60,40,30,.10)";
    g.lineWidth = 0.6 + r() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + Math.cos(a) * l,
      y + Math.sin(a) * l,
      x + Math.cos(a + 0.7) * l * 1.7,
      y + Math.sin(a + 0.7) * l * 1.7,
    );
    g.stroke();
  }
}
function toTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function paper(color: string): Paper {
  const have = plain.get(color);
  if (have) return have;
  if (!fibre) {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f7f7f7";
    g.fillRect(0, 0, 512, 512);
    scatterFibres(g, 512, 512, 27, 900);
    fibre = toTexture(c);
    fibre.wrapS = fibre.wrapT = THREE.RepeatWrapping;
  }
  const m = new THREE.MeshStandardMaterial({ color, map: fibre, roughness: 0.94 });
  plain.set(color, m);
  return m;
}
/** A printed side. `draw` works in hundredths of a scene unit, so 100 is one unit of paper. */
export function print(w: number, h: number, color: string, draw: Draw, density = 1.6): Paper {
  const c = document.createElement("canvas");
  c.width = Math.round(w * 100 * density);
  c.height = Math.round(h * 100 * density);
  const g = c.getContext("2d")!;
  g.scale(density, density);
  g.fillStyle = color;
  g.fillRect(0, 0, w * 100, h * 100);
  scatterFibres(g, w * 100, h * 100, Math.round(w * 91 + h * 37), Math.round(w * h * 26));
  draw(g, w * 100, h * 100);
  const m = new THREE.MeshStandardMaterial({ map: toTexture(c), roughness: 0.94 });
  m.userData.fit = true;
  return m;
}
export function write(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  o: { color?: string; align?: CanvasTextAlign; font?: "head" | "body"; weight?: number; max?: number } = {},
) {
  g.fillStyle = o.color ?? C.ink;
  g.textAlign = o.align ?? "left";
  g.textBaseline = "alphabetic";
  const set = (s: number) => {
    g.font = `${o.font === "head" ? 400 : (o.weight ?? 700)} ${s}px ${o.font === "head" ? FONTS.head : FONTS.body}`;
  };
  set(size);
  const wide = g.measureText(text).width;
  if (o.max && wide > o.max) set((size * o.max) / wide);
  g.fillText(text, x, y);
}
/** Overlapping waves, a classic paper pattern. */
export function waves(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  r: number,
  color: string,
  line = 2.4,
) {
  g.strokeStyle = color;
  g.lineWidth = line;
  for (let row = Math.ceil((h * 2) / r) + 2; row >= -1; row--)
    for (let x = row % 2 ? 0 : r; x < w + r * 2; x += r * 2)
      for (const k of [1, 0.68, 0.36]) {
        g.beginPath();
        g.arc(x, (row * r) / 2 + r, r * k, Math.PI * 1.17, Math.PI * 1.83);
        g.stroke();
      }
}

/** Dashed fold lines, given in units from the middle of a square sheet. */
export function creases(g: CanvasRenderingContext2D, w: number, color: string, lines: number[][], width = 3) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.setLineDash([13, 9]);
  g.beginPath();
  for (const [x1, y1, x2, y2] of lines) {
    g.moveTo(w / 2 + x1 * 100, w / 2 + y1 * 100);
    g.lineTo(w / 2 + x2 * 100, w / 2 + y2 * 100);
  }
  g.stroke();
  g.setLineDash([]);
}
/** The steps of a system in a row, like the captions of a folding diagram: only seen while the sheet lies flat. */
export function captionStrip(steps: { name: string }[], size: number, color: string) {
  const c = document.createElement("canvas"),
    density = Math.min(1.6, 1400 / (size * 100)),
    tall = 0.9;
  c.width = size * 100 * density;
  c.height = tall * 100 * density;
  const g = c.getContext("2d")!;
  g.scale(density, density);
  captions(g, size * 100, tall * 100, steps, color, 36);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, tall),
    new THREE.MeshBasicMaterial({ map: toTexture(c), transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, 0.06, size * 0.34);
  return m;
}
function captions(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  steps: { name: string }[],
  color: string,
  size = 27,
) {
  g.font = `700 ${size}px ${FONTS.body}`;
  const all = steps.reduce((a, s) => a + g.measureText(s.name).width, 0);
  size *= Math.min(1, (w * 0.74) / all);
  g.font = `700 ${size}px ${FONTS.body}`;
  const wide = steps.map((s) => g.measureText(s.name).width),
    gap = (w - 70 - wide.reduce((a, b) => a + b, 0)) / Math.max(1, steps.length - 1);
  let x = 35;
  steps.forEach((s, i) => {
    write(g, s.name, x, h - 26, size, { color });
    x += wide[i];
    if (i < steps.length - 1) {
      const y = h - 26 - size * 0.33,
        a = x + gap * 0.24,
        b = x + gap * 0.76;
      g.strokeStyle = color;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(a, y);
      g.lineTo(b, y);
      g.moveTo(b - 9, y - 8);
      g.lineTo(b, y);
      g.lineTo(b - 9, y + 8);
      g.stroke();
    }
    x += gap;
  });
}

/* ----------------------------------------------------------------- shapes --- */
export type Pt = [number, number];
export const rect = (w: number, h: number, x = -w / 2, y = 0): Pt[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
export function roundRect(w: number, h: number, r: number, x = -w / 2, y = 0): Pt[] {
  const out: Pt[] = [];
  const at: [number, number, number][] = [
    [x + w - r, y + r, -Math.PI / 2],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, Math.PI / 2],
    [x + r, y + r, Math.PI],
  ];
  for (const [cx, cy, a0] of at)
    for (let i = 0; i <= 5; i++) {
      const a = a0 + (i / 5) * (Math.PI / 2);
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  return out;
}

/** A stiff piece of paper in the XY plane, printed side towards +z, with its own back and cut edge. */
export function sheet(pts: Pt[], front: Paper, back: Paper = paper(C.white), thick = 0.035): THREE.Mesh {
  const v = pts.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.area(v) < 0) v.reverse();
  const tris = THREE.ShapeUtils.triangulateShape(v, []);
  const xs = v.map((p) => p.x),
    ys = v.map((p) => p.y);
  const x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    w = Math.max(...xs) - x0,
    h = Math.max(...ys) - y0;
  const pos: number[] = [],
    uv: number[] = [],
    g = new THREE.BufferGeometry();
  const put = (p: THREE.Vector2, z: number, m: Paper, flip: boolean) => {
    pos.push(p.x, p.y, z);
    if (m.userData.fit) uv.push(flip ? 1 - (p.x - x0) / w : (p.x - x0) / w, (p.y - y0) / h);
    else uv.push(p.x / 3, p.y / 3);
  };
  const half = thick / 2;
  for (const t of tris) for (const i of t) put(v[i], half, front, false);
  const n1 = pos.length / 3;
  for (const t of tris) for (const i of [t[0], t[2], t[1]]) put(v[i], -half, back, true);
  const n2 = pos.length / 3;
  for (let i = 0; i < v.length; i++) {
    const a = v[i],
      b = v[(i + 1) % v.length];
    for (const [p, z] of [
      [a, half],
      [a, -half],
      [b, half],
      [b, half],
      [a, -half],
      [b, -half],
    ] as const) {
      pos.push(p.x, p.y, z);
      uv.push(0.1, 0.1);
    }
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  g.addGroup(0, n1, 0);
  g.addGroup(n1, n2 - n1, 1);
  g.addGroup(n2, pos.length / 3 - n2, 2);
  const edge = back.userData.fit ? paper(C.white) : back;
  const mesh = new THREE.Mesh(g, [front, back, edge]);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
/** A closed paper body with a side silhouette, `deep` units thick and centred on z. */
export function prism(pts: Pt[], deep: number, face: Paper, rim: Paper): THREE.Mesh {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -deep / 2);
  if (face.userData.fit) {
    g.computeBoundingBox();
    const b = g.boundingBox!,
      p = g.getAttribute("position"),
      u = g.getAttribute("uv");
    for (let i = 0; i < p.count; i++)
      u.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x), (p.getY(i) - b.min.y) / (b.max.y - b.min.y));
  }
  const mesh = new THREE.Mesh(g, [face, rim]);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/* ----------------------------------------------------------------- hinges --- */
export const group = (x = 0, y = 0, z = 0, ...kids: THREE.Object3D[]) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (kids.length) g.add(...kids);
  return g;
};
/** A piece that lies flat on the ground at 0 and stands on its lower edge at 1. */
export const stand = (g: THREE.Object3D, k: number, lean = 0) => {
  g.rotation.x = -(Math.PI / 2) * (1 - k) + lean * k;
  g.visible = k > 0.002;
};

/** A sheet whose corners move: triangles between named points, coloured on one side and plain on the other. */
export function foldable(
  triangles: [number, number, number][],
  flat: Pt[],
  front: Paper,
  back: Paper,
  uvScale = 0,
) {
  const n = triangles.length * 3,
    pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3),
    nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
  pos.setUsage(THREE.DynamicDrawUsage);
  nor.setUsage(THREE.DynamicDrawUsage);
  const uv = new Float32Array(n * 2);
  // seen from above the sheet (y up), the first side faces the viewer
  const tris = triangles.map(([a, b, c]): [number, number, number] => {
    const [ax, az] = flat[a],
      [bx, bz] = flat[b],
      [cx, cz] = flat[c];
    return (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0 ? [a, b, c] : [a, c, b];
  });
  const s = uvScale || 1;
  tris.forEach((t, i) =>
    t.forEach((p, j) => {
      uv[(i * 3 + j) * 2] = uvScale ? flat[p][0] * s : (flat[p][0] + 1) / 2;
      uv[(i * 3 + j) * 2 + 1] = uvScale ? flat[p][1] * s : (flat[p][1] + 1) / 2;
    }),
  );
  const make = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", pos);
    g.setAttribute("normal", nor);
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 6);
    return g;
  };
  const a = make(),
    b = make();
  const flipped = new Uint16Array(n);
  for (let i = 0; i < n; i += 3) flipped.set([i, i + 2, i + 1], i);
  b.setIndex(new THREE.BufferAttribute(flipped, 1));
  const inner = back.clone();
  inner.onBeforeCompile = (sh) => {
    // the plain side shares the points of the coloured one, so its light has to come from the other direction
    sh.vertexShader = sh.vertexShader.replace(
      "#include <beginnormal_vertex>",
      "vec3 objectNormal = -normal;",
    );
  };
  const top = new THREE.Mesh(a, front),
    under = new THREE.Mesh(b, inner);
  top.castShadow = under.castShadow = top.receiveShadow = under.receiveShadow = true;
  const P = Array.from(flat, () => new THREE.Vector3()),
    e1 = new THREE.Vector3(),
    e2 = new THREE.Vector3();
  return {
    points: P,
    front: a,
    back: b,
    inner,
    mesh: group(0, 0, 0, top, under),
    /** Writes the moved points to the graphics card. */
    commit() {
      tris.forEach((t, i) => {
        e1.subVectors(P[t[1]], P[t[0]]);
        e2.subVectors(P[t[2]], P[t[0]]);
        e1.cross(e2).normalize();
        for (let j = 0; j < 3; j++) {
          pos.setXYZ(i * 3 + j, P[t[j]].x, P[t[j]].y, P[t[j]].z);
          nor.setXYZ(i * 3 + j, e1.x, e1.y, e1.z);
        }
      });
      pos.needsUpdate = nor.needsUpdate = true;
    },
  };
}

/* ----------------------------------------------------------------- labels --- */
/** A small paper label that faces the camera and keeps the same size on screen wherever it stands. */
export type Tag = THREE.Mesh & { userData: { k: number; tall: number } };
const tagShape = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
export function tag(text: string, bg: string = C.white, ink: string = C.ink, big = false): Tag {
  const c = document.createElement("canvas"),
    g = c.getContext("2d")!,
    size = big ? 40 : 32,
    pad = 22,
    tall = size * 1.75;
  g.font = `700 ${size}px ${FONTS.body}`;
  const w = Math.ceil(g.measureText(text).width) + pad * 2,
    h = Math.ceil(tall + 16);
  c.width = w;
  c.height = h;
  g.fillStyle = bg;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(w - 14, 0);
  g.lineTo(w, 14);
  g.lineTo(w, tall);
  g.lineTo(w / 2 + 14, tall);
  g.lineTo(w / 2, h);
  g.lineTo(w / 2 - 14, tall);
  g.lineTo(0, tall);
  g.fill();
  g.fillStyle = "rgba(30,30,70,.24)";
  g.beginPath();
  g.moveTo(w - 14, 0);
  g.lineTo(w - 14, 14);
  g.lineTo(w, 14);
  g.fill();
  g.font = `700 ${size}px ${FONTS.body}`;
  g.fillStyle = ink;
  g.textBaseline = "middle";
  g.fillText(text, pad, tall / 2 + 1);
  const t = toTexture(c);
  const m = new THREE.Mesh(
    tagShape,
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false }),
  ) as unknown as Tag;
  m.renderOrder = 20;
  m.userData = { k: 1, tall: h / 2, wide: w / 2, tag: true };
  return m;
}

/* ------------------------------------------------------------ what a stop is --- */
/** How the camera looks at a stop, in degrees. The distance follows from the size of the scene. `mat`: how much of the sheet
    has to be in the picture too, 0 to 1. `y`: a first guess for the height to aim at.
    `phoneMat`: the same as `mat` for narrow windows. `moments`: seconds of the run that have to fit too. */
export type Look = { az: number; el: number; y: number; mat?: number; phoneMat?: number; moments?: number[] };
export type Frame = {
  /** 0 lies flat on its sheet, 1 stands */ fold: number;
  /** seconds since the system was last started */ run: number;
  t: number;
  dt: number;
  still: boolean;
  /** a phone: room for fewer labels */ narrow: boolean;
  /** the part that was pressed last */ pick: string;
  picks: number;
};
export type StopScene = {
  root: THREE.Group;
  back: string;
  mat: { color: string; size: number; ink?: string; turn?: number; draw?: Draw };
  look: Look;
  phone?: Partial<Look>;
  /** when each step of the flow begins, in seconds of the run */ steps?: number[];
  update(f: Frame): void;
};
/** Marks something as pressable. */
export const pressable = <T extends THREE.Object3D>(o: T, name: string): T => {
  o.userData.press = name;
  return o;
};
export function forgetPaper() {
  plain.clear();
  fibre = null;
}
