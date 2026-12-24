/* Building blocks of the board: marker-outlined solids, ribbons of ink, painted labels. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { rng } from "../../_shared/kit";
import gochi from "./gochi.json";

export const PAL = {
  ink: "#17233f",
  blue: "#2467f0",
  red: "#ea3b32",
  green: "#14a561",
  yellow: "#ffc835",
  orange: "#ff8427",
  pink: "#ff9dbb",
  sky: "#a9d6ff",
  mint: "#a5ebc6",
  white: "#ffffff",
  cream: "#fff1cf",
  grey: "#cdd7e6",
  steel: "#8fa0bb",
};
export const TAU = Math.PI * 2;
const font = new Font(gochi as unknown as ConstructorParameters<typeof Font>[0]);

/* ------------------------------------------------------------ geometry --- */
/** Gives every vertex its colour and the direction in which the marker outline grows (shared corners stay closed). */
function dress(g: THREE.BufferGeometry, color: string) {
  const f = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(f.attributes)) if (k !== "position" && k !== "normal") f.deleteAttribute(k);
  const p = f.attributes.position,
    n = f.attributes.normal,
    c = new THREE.Color(color),
    col = new Float32Array(p.count * 3),
    hull = new Float32Array(p.count * 3),
    sums = new Map<string, THREE.Vector3>(),
    seen = new Set<string>(),
    key = (i: number) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i),
      nk = `${k}|${n.getX(i).toFixed(1)},${n.getY(i).toFixed(1)},${n.getZ(i).toFixed(1)}`;
    if (seen.has(nk)) continue;
    seen.add(nk);
    const v = sums.get(k) ?? new THREE.Vector3();
    sums.set(k, v.add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i))));
  }
  for (const v of sums.values()) v.normalize();
  for (let i = 0; i < p.count; i++) {
    c.toArray(col, i * 3);
    sums.get(key(i))!.toArray(hull, i * 3);
  }
  f.setAttribute("color", new THREE.BufferAttribute(col, 3));
  f.setAttribute("aHull", new THREE.BufferAttribute(hull, 3));
  return f;
}

/** Collects coloured shapes and melts them into one mesh. */
export class Geo {
  private list: THREE.BufferGeometry[] = [];
  put(g: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (rx || ry || rz)
      g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
    g.translate(x, y, z);
    this.list.push(dress(g, color));
    return this;
  }
  /** A bevelled box, placed by the middle of its bottom face. */
  box(w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0, r = 0.08, ry = 0, rz = 0) {
    const rad = Math.min(r, w / 2.05, h / 2.05, d / 2.05);
    return this.put(new RoundedBoxGeometry(w, h, d, 2, rad), c, x, y + h / 2, z, 0, ry, rz);
  }
  cyl(rt: number, rb: number, h: number, c: string, x = 0, y = 0, z = 0, seg = 28, rx = 0, rz = 0) {
    return this.put(
      new THREE.CylinderGeometry(rt, rb, h, seg),
      c,
      x,
      y + (rx || rz ? 0 : h / 2),
      z,
      rx,
      0,
      rz,
    );
  }
  ball(r: number, c: string, x = 0, y = 0, z = 0) {
    return this.put(new THREE.SphereGeometry(r, 18, 12), c, x, y, z);
  }
  /** A flat outline with thickness, facing the viewer. */
  slab(s: THREE.Shape, d: number, c: string, x = 0, y = 0, z = 0, bevel = 0.05, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.ExtrudeGeometry(s, {
      depth: Math.max(0.01, d - bevel * 2),
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.translate(0, 0, -d / 2 + bevel);
    return this.put(g, c, x, y, z, rx, ry, rz);
  }
  /** Marker lettering as a solid, centred on x. */
  text(t: string, size: number, d: number, c: string, x = 0, y = 0, z = 0, tall = 1) {
    const g = new TextGeometry(t, {
      font,
      size,
      height: d,
      curveSegments: 3,
      bevelEnabled: true,
      bevelSize: size * 0.018,
      bevelThickness: size * 0.018,
      bevelSegments: 1,
    } as ConstructorParameters<typeof TextGeometry>[1]);
    g.computeBoundingBox();
    const b = g.boundingBox!;
    g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -d / 2);
    if (tall !== 1) g.scale(1, tall, 1);
    return this.put(g, c, x, y, z);
  }
  build() {
    const g = this.list.length > 1 ? mergeGeometries(this.list)! : this.list[0];
    this.list = [];
    return g;
  }
}
export function letterWidth(ch: string, size: number) {
  const g = (gochi.glyphs as Record<string, { ha: number }>)[ch];
  return ((g?.ha ?? 500) / 1000) * size;
}
export function roundRect(w: number, h: number, r: number, x = -w / 2, y = -h / 2) {
  const s = new THREE.Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
export function poly(pts: [number, number][]) {
  return new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
}

/* ----------------------------------------------------------- materials --- */
export type Mats = {
  solid: THREE.MeshStandardMaterial;
  gloss: THREE.MeshStandardMaterial;
  line: THREE.MeshBasicMaterial;
  u: {
    uFill: { value: number };
    uReveal: { value: number };
    uBoard: { value: THREE.Color };
    uInv: { value: THREE.Matrix4 };
    uW: { value: number };
  };
  dispose(): void;
};
const REVEAL_V = `
  vec4 rp = vec4(transformed, 1.0);
  #ifdef USE_INSTANCING
    rp = instanceMatrix * rp;
  #endif
  vRev = (uInv * modelMatrix * rp).x;`;
/** Solids start as an outline on the board (uFill 0, uReveal sweeping across) and take on colour as they stand up. */
export function createMats(board: string, ink: string): Mats {
  const u: Mats["u"] = {
    uFill: { value: 0 },
    uReveal: { value: -99 },
    uBoard: { value: new THREE.Color(board) },
    uInv: { value: new THREE.Matrix4() },
    uW: { value: 0.055 },
  };
  const patch = (m: THREE.Material, hull: boolean) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader =
        `varying float vRev; uniform mat4 uInv; uniform float uW; attribute vec3 aHull;\n` +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          ${hull ? "transformed += aHull * uW * (1.0 + 0.35 * sin(position.x * 2.3 + position.y * 3.1 + position.z * 1.7));" : ""}
          ${REVEAL_V}`,
        );
      s.fragmentShader =
        `varying float vRev; uniform float uReveal; uniform float uFill; uniform vec3 uBoard;\n` +
        s.fragmentShader.replace(
          "#include <color_fragment>",
          `if (vRev > uReveal) discard;
          #include <color_fragment>
          ${hull ? "" : "diffuseColor.rgb = mix(uBoard, diffuseColor.rgb, uFill);"}`,
        );
    };
    m.customProgramCacheKey = () => (hull ? "wb-line" : "wb-solid");
    return m;
  };
  const solid = patch(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0,
      envMapIntensity: 0.35,
    }),
    false,
  ) as THREE.MeshStandardMaterial;
  const gloss = patch(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.16,
      metalness: 0,
      envMapIntensity: 0.9,
    }),
    false,
  ) as THREE.MeshStandardMaterial;
  const line = patch(
    new THREE.MeshBasicMaterial({ color: ink, side: THREE.BackSide }),
    true,
  ) as THREE.MeshBasicMaterial;
  return {
    solid,
    gloss,
    line,
    u,
    dispose() {
      solid.dispose();
      gloss.dispose();
      line.dispose();
    },
  };
}

/** A solid together with its marker outline. */
export function drawn(g: THREE.BufferGeometry, m: Mats, gloss = false) {
  const body = new THREE.Mesh(g, gloss ? m.gloss : m.solid);
  body.castShadow = true;
  body.receiveShadow = true;
  body.add(new THREE.Mesh(g, m.line));
  return body;
}
export function drawnMany(g: THREE.BufferGeometry, m: Mats, count: number) {
  const body = new THREE.InstancedMesh(g, m.solid, count),
    line = new THREE.InstancedMesh(g, m.line, count);
  line.instanceMatrix = body.instanceMatrix;
  body.frustumCulled = line.frustumCulled = false;
  body.castShadow = true;
  body.receiveShadow = true;
  const group = new THREE.Group();
  group.add(body, line);
  return { group, body, line };
}

/* ----------------------------------------------------------------- ink --- */
/** A ribbon of marker ink lying on the board. `draw(0..1)` lets it appear along its length. */
export class Ink {
  readonly mesh: THREE.Mesh;
  private pos: THREE.BufferAttribute;
  private total: number;
  constructor(
    private n: number,
    color: string,
    private width = 0.15,
    private head = false,
  ) {
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array((n + 1) * 6 + (head ? 24 : 0)), 3);
    const idx: number[] = [];
    for (let i = 0; i < n; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    if (head) for (const o of [(n + 1) * 2, (n + 1) * 2 + 4]) idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    g.setAttribute("position", this.pos);
    g.setIndex(idx);
    this.total = idx.length;
    this.mesh = new THREE.Mesh(
      g,
      new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    this.mesh.frustumCulled = false;
  }
  /** Lays the ribbon along points (x, z), at height y. */
  lay(at: (t: number, out: THREE.Vector2) => void, y = 0.014) {
    const a = INK_A,
      b = INK_B,
      { pos, n, width } = this;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      at(t, a);
      at(Math.min(1, t + 0.004), b);
      if (t >= 0.996) {
        at(t - 0.004, b);
        b.set(2 * a.x - b.x, 2 * a.y - b.y);
      }
      const dx = b.x - a.x,
        dy = b.y - a.y,
        l = Math.hypot(dx, dy) || 1,
        w = (width / 2) * (0.86 + 0.2 * Math.sin(t * 17 + n) + (t < 0.03 ? 0.35 : 0));
      pos.setXYZ(i * 2, a.x - (dy / l) * w, y, a.y + (dx / l) * w);
      pos.setXYZ(i * 2 + 1, a.x + (dy / l) * w, y, a.y - (dx / l) * w);
      if (i === n && this.head) {
        const dir = Math.atan2(dy, dx),
          len = width * 3.6;
        [2.55, -2.55].forEach((s, k) => {
          const q = dir + s,
            ex = a.x + Math.cos(q) * len,
            ez = a.y + Math.sin(q) * len,
            nx = (-Math.sin(q) * width) / 2,
            nz = (Math.cos(q) * width) / 2,
            o = (n + 1) * 2 + k * 4;
          pos.setXYZ(o, a.x + nx, y, a.y + nz);
          pos.setXYZ(o + 1, a.x - nx, y, a.y - nz);
          pos.setXYZ(o + 2, ex + nx, y, ez + nz);
          pos.setXYZ(o + 3, ex - nx, y, ez - nz);
        });
      }
    }
    pos.needsUpdate = true;
    return this;
  }
  draw(k: number) {
    const n = k >= 1 ? this.total : Math.floor(k * this.n) * 6;
    this.mesh.geometry.setDrawRange(0, Math.max(0, n));
    this.mesh.visible = n > 0;
  }
}
const INK_A = new THREE.Vector2(),
  INK_B = new THREE.Vector2();

/* ------------------------------------------------------------- painting --- */
export type Fonts = { hand: string; text: string };
export type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export type Panel = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> & { repaint(p: Paint): void };
/** A picture painted on a canvas and hung in the scene. Sizes are in scene units; drawing is in pixels. */
export function panel(w: number, h: number, ppu: number, paint: Paint): Panel {
  const cv = document.createElement("canvas");
  cv.width = Math.round(w * ppu);
  cv.height = Math.round(h * ppu);
  const c = cv.getContext("2d")!;
  paint(c, cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  ) as unknown as Panel;
  m.repaint = (p) => {
    c.clearRect(0, 0, cv.width, cv.height);
    p(c, cv.width, cv.height);
    tex.needsUpdate = true;
  };
  return m;
}
/** Writes hand lettering, but every number in the text font: the marker's digits look too much like letters. */
export function lettered(
  c: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  px: number,
  f: Fonts,
  align: "left" | "center" = "center",
) {
  const runs = text.split(/([<+]?\d[\d,.]*[k+%]*)/).filter(Boolean),
    set = (t: string) => (c.font = /\d/.test(t) ? `700 ${px * 0.86}px ${f.text}` : `400 ${px}px ${f.hand}`),
    wide = runs.map((t) => (set(t), c.measureText(t).width)),
    total = wide.reduce((a, b) => a + b, 0);
  let at = align === "center" ? x - total / 2 : x;
  c.textAlign = "left";
  runs.forEach((t, i) => {
    set(t);
    c.fillText(t, at, y);
    at += wide[i];
  });
  return total;
}
/** Hand-lettered words. `size` is the height of the letters' line in scene units. */
export function words(text: string, size: number, color: string, f: Fonts, stretch = 1): Panel {
  const lines = text.split("\n"),
    px = 96,
    probe = document.createElement("canvas").getContext("2d")!;
  const w = Math.max(...lines.map((l) => lettered(probe, l, 0, 0, px, f, "left"))) + px * 0.3,
    h = px * 0.98 * lines.length + px * 0.2,
    k = size / px;
  const m = panel(w * k, h * k, 1 / k, (c, W) => {
    c.fillStyle = color;
    c.textBaseline = "middle";
    lines.forEach((l, i) => lettered(c, l, W / 2, px * (0.58 + i * 0.98), px, f));
  });
  m.scale.y = stretch;
  return m;
}
/** A wobbly marker stroke through points, for painted screens. */
export function stroke(
  c: CanvasRenderingContext2D,
  pts: [number, number][],
  color: string,
  w: number,
  seed = 1,
) {
  const r = rng(seed);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = "round";
  c.beginPath();
  pts.forEach(([x, y], i) => {
    const j = () => (r() - 0.5) * w * 0.5;
    if (i) c.lineTo(x + j(), y + j());
    else c.moveTo(x, y);
  });
  c.stroke();
}
