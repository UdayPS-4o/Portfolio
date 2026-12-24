/* The workshop: materials, rounded shapes, printed faces and raised letters that every scene is built from. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import typeface from "three/examples/fonts/helvetiker_bold.typeface.json";
import { clamp, smooth, span } from "../_shared/kit";

export type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export type Printed = { mesh: THREE.Mesh; draw: (d: Draw) => void };

/* colours shared by the parts */
export const C = {
  ink: "#14203b",
  white: "#ffffff",
  cream: "#fff4df",
  orange: "#ff5a1f",
  cobalt: "#2450e0",
  sky: "#7db8ff",
  green: "#12936a",
  lime: "#35c46f",
  mint: "#a9e5cd",
  yellow: "#ffc02e",
  red: "#e8402c",
  pink: "#ff8fab",
  violet: "#7a55e0",
  steel: "#d8dce2",
  gold: "#f2b84a",
  copper: "#e08048",
  black: "#1c2130",
};

/* ---- time helpers: `s` is the running step of a scene, 1.4 = 40 % into the second step ---- */
export const ease = (s: number, a: number, b: number) => smooth(span(s, a, b));
/** Arrives with a small overshoot, like something set down by hand. */
export const pop = (s: number, a: number, b: number) => {
  const x = span(s, a, b) - 1;
  return clamp(1 + 2.4 * x * x * x + 1.4 * x * x, 0, 1.2);
};
/** 0, up to 1 in the middle, 0 again. */
export const hump = (s: number, a: number, b: number) => Math.sin(span(s, a, b) * Math.PI);

export function roundedShape(
  w: number,
  h: number,
  r: number,
  into: THREE.Shape | THREE.Path = new THREE.Shape(),
) {
  const x = -w / 2,
    y = -h / 2;
  into.moveTo(x + r, y);
  into.lineTo(x + w - r, y);
  into.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  into.lineTo(x + w, y + h - r);
  into.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  into.lineTo(x + r, y + h);
  into.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  into.lineTo(x, y + r);
  into.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return into as THREE.Shape;
}

export function createWorkshop(sans: string) {
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const font = new Font(typeface as unknown as ConstructorParameters<typeof Font>[0]);

  const mat = (color: string, roughness = 0.5, metalness = 0) => {
    const key = `${color}|${roughness}|${metalness}`;
    let m = mats.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
      m.envMapIntensity = 0.54 + metalness * 0.66; // metal lives from what it mirrors
      mats.set(key, m);
    }
    return m;
  };
  const metal = (color: string, roughness = 0.26) => mat(color, roughness, 1);
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | string, shadow = true) => {
    const o = new THREE.Mesh(g, typeof m === "string" ? mat(m) : m);
    o.castShadow = o.receiveShadow = shadow;
    return o;
  };
  /** block with rounded edges */
  const box = (w: number, h: number, d: number, m: THREE.Material | string, r = 0.07) =>
    mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.05, h / 2.05, d / 2.05)), m);
  /** any outline as a plate with a bevelled rim, centred on z = 0 */
  const cut = (shape: THREE.Shape, depth: number, m: THREE.Material | string, bevel = 0.03, curve = 12) => {
    const b = Math.min(bevel, depth / 2.2);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: depth - b * 2,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelOffset: -b,
      bevelSegments: 3,
      curveSegments: curve,
    });
    g.translate(0, 0, -(depth - b * 2) / 2);
    return mesh(g, m);
  };
  /** plate with round corners, facing +z */
  const slab = (w: number, h: number, depth: number, r: number, m: THREE.Material | string, bevel = 0.03) =>
    cut(roundedShape(w, h, r), depth, m, bevel);
  const cylinder = (r: number, h: number, m: THREE.Material | string, seg = 40) =>
    mesh(new THREE.CylinderGeometry(r, r, h, seg), m);

  /** A printed or lit face that can be drawn again. Unlit, so its colours stay exactly as drawn. */
  const print = (w: number, h: number, r: number, px: number, draw: Draw, lit = false): Printed => {
    const cv = document.createElement("canvas");
    cv.width = Math.round(w * px);
    cv.height = Math.round(h * px);
    const c = cv.getContext("2d")!;
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const g = new THREE.ShapeGeometry(roundedShape(w, h, r), 10);
    const p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    const m = lit
      ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, transparent: true })
      : new THREE.MeshBasicMaterial({ map: t, transparent: true });
    const paint = (d: Draw) => {
      c.clearRect(0, 0, cv.width, cv.height);
      c.save();
      c.textBaseline = "alphabetic";
      d(c, cv.width, cv.height);
      c.restore();
      t.needsUpdate = true;
    };
    paint(draw);
    return { mesh: new THREE.Mesh(g, m), draw: paint };
  };
  const type = (px: number, weight = 700) => `${weight} ${px}px ${sans}`;
  /** Printed words, `size` world units tall. Lines are split with \n. */
  const words = (
    text: string,
    size: number,
    color: string,
    weight = 700,
    align: "center" | "left" = "center",
  ) => {
    const lines = text.split("\n"),
      px = 64;
    const probe = document.createElement("canvas").getContext("2d")!;
    probe.font = type(px, weight);
    const w = Math.max(...lines.map((l) => probe.measureText(l).width)) + 10,
      h = px * 1.16 * lines.length;
    const k = size / px;
    return print(w * k, h * k, 0.001, 1 / k, (c, W) => {
      c.font = type(px, weight);
      c.fillStyle = color;
      c.textAlign = align;
      lines.forEach((l, i) => c.fillText(l, align === "center" ? W / 2 : 4, px * (0.88 + i * 1.16)));
    }).mesh;
  };
  /** Raised letters, one mesh each, standing on y = 0 and centred on x. */
  const letters = (word: string, size: number, depth: number, m: THREE.Material) => {
    const g = new THREE.Group();
    let x = 0;
    for (const ch of word) {
      if (ch === " ") {
        x += size * 0.3;
        continue;
      }
      const geo = new TextGeometry(ch, {
        font,
        size,
        height: depth,
        curveSegments: 10,
        bevelEnabled: true,
        bevelThickness: size * 0.035,
        bevelSize: size * 0.022,
        bevelSegments: 3,
      });
      geo.computeBoundingBox();
      const b = geo.boundingBox!;
      geo.translate(-(b.min.x + b.max.x) / 2, 0, -depth / 2);
      const o = mesh(geo, m);
      const w = b.max.x - b.min.x;
      o.position.x = x + w / 2;
      x += w + size * 0.13;
      g.add(o);
    }
    g.children.forEach((o) => (o.position.x -= (x - size * 0.13) / 2));
    g.userData.width = x;
    return g;
  };
  const group = (...kids: THREE.Object3D[]) => {
    const g = new THREE.Group();
    if (kids.length) g.add(...kids);
    return g;
  };
  /** many equal parts in one draw call */
  const many = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], n: number) => {
    const o = new THREE.InstancedMesh(g, m, n);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    return o;
  };
  /** small parcel with tape */
  const parcel = (s: number) => {
    const b = box(s, s * 0.78, s, mat("#d9a066", 0.75), 0.04);
    const tape = box(s * 0.2, s * 0.8, s * 1.02, mat("#fff1d6", 0.6), 0.01);
    return group(b, tape);
  };
  /** flat lane on the floor through the given points: a copper trace that carries things */
  const lane = (points: [number, number][], width: number, m: THREE.Material | string, y = 0.03) => {
    const curve = new THREE.CatmullRomCurve3(
      points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
      false,
      "centripetal",
    );
    const n = 90,
      pos: number[] = [],
      idx: number[] = [],
      p = new THREE.Vector3(),
      d = new THREE.Vector3();
    for (let i = 0; i <= n; i++) {
      curve.getPointAt(i / n, p);
      curve.getTangentAt(i / n, d);
      const nx = -d.z * (width / 2),
        nz = d.x * (width / 2);
      pos.push(p.x + nx, 0, p.z + nz, p.x - nx, 0, p.z - nz);
      if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const o = mesh(g, m);
    (o.material as THREE.Material).side = THREE.DoubleSide;
    o.castShadow = false;
    o.position.y = y;
    return { mesh: o, curve };
  };
  return {
    sans,
    type,
    mat,
    metal,
    mesh,
    box,
    cut,
    slab,
    cylinder,
    print,
    words,
    letters,
    group,
    many,
    parcel,
    lane,
  };
}
export type Workshop = ReturnType<typeof createWorkshop>;

/** A name shown beside a part. `step` lights it up while that step runs. */
export type Label = {
  text: string;
  on: THREE.Object3D;
  at?: [number, number, number];
  step?: number;
  wide?: boolean;
};

/** One stop of the journey: its objects, how the camera looks at them, and how they act. */
export type Stage = {
  group: THREE.Group;
  /** centre the camera looks at */ look: [number, number, number];
  /** world size that has to fit the free part of the screen */ fit: [number, number];
  fitPhone?: [number, number];
  yaw: number;
  pitch: number;
  yawPhone?: number;
  pitchPhone?: number;
  /** seconds for each step of the story; it starts on arrival and again on every press */ beats: number[];
  /** `s` running step, `t` seconds, `near` 0..1 how close the camera is */
  pose: (s: number, t: number, dt: number, near: number) => void;
  labels?: Label[];
  /** parts that react to a press; anything else on the canvas turns the scene */
  picks?: THREE.Object3D[];
  /** return true to run the story from the start */ press?: (o: THREE.Object3D) => boolean | void;
  /** called each time the story starts again */ restart?: () => void;
  /** plays its story on arrival; every other stop is met finished, and tells its story a little later or on a press */
  playsOnArrival?: boolean;
  hover?: (o: THREE.Object3D | null) => void;
};

/* ------------------------------------------------------------- drawing --- */
export const pill = (
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
) => {
  c.fillStyle = fill;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
