import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Distance between two bays along the rail. */
export const D = 30;
export const C = {
  ink: "#12233a",
  dark: "#24344d",
  orange: "#ff6417",
  cobalt: "#1f4fd8",
  sun: "#ffc21f",
  white: "#fbfbf6",
  mint: "#7ad3ae",
  coral: "#ff7a68",
  sky: "#9fcdfb",
  steel: "#c3ced8",
  green: "#17a05f",
  card: "#d9a066",
  pink: "#f7b7cb",
};
export type XYZ = [number, number, number];

/** Collects painted pieces and bakes them into one mesh. */
export class Parts {
  private list: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, color: string, at: XYZ = [0, 0, 0], rot: XYZ = [0, 0, 0]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const n of Object.keys(g.attributes)) if (n !== "position" && n !== "normal") g.deleteAttribute(n);
    g.applyMatrix4(
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).setPosition(at[0], at[1], at[2]),
    );
    const c = new THREE.Color(color),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(a, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    this.list.push(g);
    return this;
  }
  geometry() {
    return mergeGeometries(this.list, false)!;
  }
}

export const rbox = (w: number, h: number, d: number, r = 0.08) =>
  new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));

/** A cylinder with broken edges, standing on y. */
export function drum(r: number, h: number, bevel = 0.06, seg = 32) {
  const y = h / 2,
    p = [
      [0, -y],
      [r - bevel, -y],
      [r, -y + bevel],
      [r, y - bevel],
      [r - bevel, y],
      [0, y],
    ].map(([a, b]) => new THREE.Vector2(a, b));
  return new THREE.LatheGeometry(p, seg).toNonIndexed().computeVertexNormalsFlat();
}
declare module "three" {
  interface BufferGeometry {
    computeVertexNormalsFlat(): this;
  }
}
/** Hard edges along the profile, smooth around the axis. */
THREE.BufferGeometry.prototype.computeVertexNormalsFlat = function () {
  const p = this.attributes.position,
    n = this.attributes.normal;
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    f = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    f.crossVectors(b.clone().sub(a), c.clone().sub(a));
    if (f.lengthSq() < 1e-14) continue;
    f.normalize();
    const slope = Math.hypot(f.x, f.z);
    [a, b, c].forEach((v, k) => {
      const r = Math.hypot(v.x, v.z);
      if (r < 1e-4 || slope < 0.01) n.setXYZ(i + k, f.x, f.y, f.z);
      else n.setXYZ(i + k, (v.x / r) * slope, f.y, (v.z / r) * slope);
    });
  }
  return this;
};

/** The outline around two circles, thick and bevelled: the casting of a robot link. Runs along +y. */
export function link(len: number, r0: number, r1: number, depth: number, bevel = 0.09) {
  const s = new THREE.Shape(),
    k = Math.asin((r0 - r1) / len);
  s.absarc(0, len, r1, k, Math.PI - k, false);
  s.absarc(0, 0, r0, Math.PI - k, Math.PI * 2 + k, false);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: 20,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

/** Any flat outline as a bevelled slab centred on z. */
export function slab(shape: THREE.Shape, depth: number, bevel = 0.05) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, depth - bevel * 2),
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  return g;
}
export function bubbleShape(w: number, h: number, tail: -1 | 1 = -1, r = 0.28) {
  const s = new THREE.Shape(),
    x = w / 2,
    y = h / 2;
  s.moveTo(-x + r, y);
  s.lineTo(x - r, y);
  s.quadraticCurveTo(x, y, x, y - r);
  s.lineTo(x, -y + r);
  s.quadraticCurveTo(x, -y, x - r, -y);
  if (tail > 0) {
    s.lineTo(x - r - 0.1, -y - 0.45);
    s.lineTo(x - r - 0.7, -y);
  } else {
    s.lineTo(-x + r + 0.7, -y);
    s.lineTo(-x + r + 0.1, -y - 0.45);
  }
  s.lineTo(-x + r, -y);
  s.quadraticCurveTo(-x, -y, -x, -y + r);
  s.lineTo(-x, y - r);
  s.quadraticCurveTo(-x, y, -x + r, y);
  return s;
}

export type Draw = (g: CanvasRenderingContext2D, w: number, h: number) => void;
export type Board = { mesh: THREE.Mesh; draw: (f: Draw) => void };

export type Kit = ReturnType<typeof createKit>;
export function createKit(fonts: { label: string; text: string }, anisotropy: number) {
  const mats = new Map<string, THREE.MeshStandardMaterial>(),
    trash: { dispose(): void }[] = [];
  const mat = (color: string, rough = 0.42) => {
    const k = color + rough;
    let m = mats.get(k);
    if (!m) mats.set(k, (m = new THREE.MeshStandardMaterial({ color, roughness: rough })));
    return m;
  };
  const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38 });
  const mesh = (
    geo: THREE.BufferGeometry,
    m: THREE.Material | THREE.Material[] | string,
    at: XYZ = [0, 0, 0],
    parent?: THREE.Object3D,
  ) => {
    const o = new THREE.Mesh(geo, typeof m === "string" ? mat(m) : m);
    o.position.set(...at);
    o.castShadow = o.receiveShadow = true;
    parent?.add(o);
    return o;
  };
  /** A flat picture drawn on a canvas; `ppu` pixels per unit. */
  const board = (
    w: number,
    h: number,
    draw: Draw,
    at: XYZ = [0, 0, 0],
    parent?: THREE.Object3D,
    ppu = 120,
  ): Board => {
    const cv = document.createElement("canvas");
    cv.width = Math.round(w * ppu);
    cv.height = Math.round(h * ppu);
    const g = cv.getContext("2d")!,
      tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = anisotropy;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false });
    trash.push(tex, m);
    const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    o.position.set(...at);
    parent?.add(o);
    const paint = (f: Draw) => {
      g.clearRect(0, 0, cv.width, cv.height);
      g.save();
      g.scale(ppu, ppu); // draw in scene units
      f(g, w, h);
      g.restore();
      tex.needsUpdate = true;
    };
    paint(draw);
    return { mesh: o, draw: paint };
  };
  const font = (size: number, weight = 700) => `${weight} ${size}px ${fonts.label}`;
  /** One line of lettering that shrinks to fit. Canvas text below 1px is unreliable, so it is drawn at 100x. */
  const line = (
    g: CanvasRenderingContext2D,
    t: string,
    x: number,
    y: number,
    size: number,
    color: string,
    o: { align?: CanvasTextAlign; weight?: number; max?: number } = {},
  ) => {
    g.save();
    g.scale(0.01, 0.01);
    g.font = font(size * 100, o.weight);
    g.fillStyle = color;
    g.textAlign = o.align ?? "center";
    g.textBaseline = "middle";
    const w = g.measureText(t).width / 100;
    if (o.max && w > o.max) g.font = font((size * 100 * o.max) / w, o.weight);
    g.fillText(t, x * 100, y * 100 + size * 4);
    g.restore();
  };
  const label = (
    t: string,
    w: number,
    h: number,
    at: XYZ,
    parent: THREE.Object3D,
    o: { fg?: string; bg?: string; size?: number; weight?: number } = {},
  ) =>
    board(
      w,
      h,
      (g) => {
        if (o.bg) {
          g.fillStyle = o.bg;
          g.beginPath();
          g.roundRect(0, 0, w, h, 0.06);
          g.fill();
        }
        line(g, t, w / 2, h / 2, o.size ?? h * 0.72, o.fg ?? C.ink, { max: w * 0.92, weight: o.weight });
      },
      at,
      parent,
    );
  return {
    mat,
    painted,
    mesh,
    board,
    line,
    label,
    dispose() {
      mats.forEach((m) => m.dispose());
      painted.dispose();
      trash.forEach((t) => t.dispose());
    },
  };
}

export const tick = (g: CanvasRenderingContext2D, x: number, y: number, s: number, color: string) => {
  g.strokeStyle = color;
  g.lineWidth = s * 0.24;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  g.moveTo(x - s * 0.45, y);
  g.lineTo(x - s * 0.1, y + s * 0.35);
  g.lineTo(x + s * 0.5, y - s * 0.38);
  g.stroke();
};
