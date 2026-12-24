import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, rng } from "../../_shared/kit";
import { extrudeGlyph } from "./glyph";

export const C = {
  birch: "#dcb98a",
  mint: "#dde8df",
  tomato: "#e5432d",
  cobalt: "#2456c7",
  sun: "#f5b700",
  cream: "#fbf3e2",
  steel: "#23262b",
  brass: "#d9a53c",
  card: "#c79a63",
  green: "#3f9a78",
};
export const PALETTE = [C.tomato, C.cobalt, C.sun, C.cream, "#3f9a78"];
export const D = 40; // distance between stations
export const R = 0.62; // main marble radius
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function woodTexture(base: string, dark: string, seed = 1, planks = 0) {
  const r = rng(seed),
    c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = dark;
  for (let i = 0; i < 150; i++) {
    const y = r() * 512,
      a = 3 + r() * 9,
      f = 1 + Math.floor(r() * 2),
      ph = r() * 6.28;
    g.globalAlpha = 0.04 + r() * 0.13;
    g.lineWidth = 0.6 + r() * 2.2;
    g.beginPath();
    for (let x = 0; x <= 512; x += 16) {
      const yy = y + Math.sin((x / 512) * 6.283 * f + ph) * a;
      if (x) g.lineTo(x, yy);
      else g.moveTo(x, yy);
    }
    g.stroke();
  }
  for (let k = 0; k < 2; k++) {
    const x = 80 + r() * 350,
      y = 80 + r() * 350;
    for (let j = 1; j < 7; j++) {
      g.globalAlpha = 0.13;
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(x, y, j * 9, j * 3.6, 0, 0, 7);
      g.stroke();
    }
  }
  if (planks) {
    g.globalAlpha = 0.4;
    g.fillStyle = dark;
    for (let i = 0; i < planks; i++) g.fillRect(0, (i * 512) / planks, 512, 2.5);
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Everything a contraption needs to be built: materials, helpers, painted lettering. */
export function createKit(display: string, text: string) {
  const birchT = woodTexture("#dcb98a", "#8a5a2a", 3),
    paleT = woodTexture("#ecd2a8", "#a87840", 8),
    oakT = woodTexture("#b07a45", "#5a3214", 5);
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const paint = (color: string, rough = 0.42, metal = 0) => {
    const k = color + rough + metal;
    let m = cache.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
      cache.set(k, m);
    }
    return m;
  };
  const mats = {
    birch: new THREE.MeshStandardMaterial({ map: birchT, roughness: 0.62 }),
    rail: new THREE.MeshStandardMaterial({ color: "#a9b4bb", roughness: 0.3, metalness: 0.42 }),
    pale: new THREE.MeshStandardMaterial({ map: paleT, roughness: 0.6 }),
    oak: new THREE.MeshStandardMaterial({ map: oakT, roughness: 0.7 }),
    steel: paint(C.steel, 0.32, 0.65),
    brass: paint(C.brass, 0.24, 0.85),
    chrome: paint("#cfd4d6", 0.18, 0.9),
    tomato: paint(C.tomato, 0.3),
    cobalt: paint(C.cobalt, 0.3),
    sun: paint(C.sun, 0.34),
    cream: paint(C.cream, 0.5),
    green: paint("#3f9a78", 0.36),
    card: paint(C.card, 0.85),
    rubber: paint("#34373c", 0.85),
  };
  const add = <T extends THREE.Object3D>(o: T, parent: THREE.Object3D, x = 0, y = 0, z = 0): T => {
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material | THREE.Material[], r = 0.08) =>
    mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m);
  const cyl = (r1: number, r2: number, h: number, m: THREE.Material, seg = 28) =>
    mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
  const ball = (r: number, m: THREE.Material) => mesh(new THREE.SphereGeometry(r, 28, 20), m);
  /** A painted canvas as texture. */
  const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const label = (
    str: string,
    w: number,
    h: number,
    o: { bg?: string; fg?: string; px?: number; font?: string } = {},
  ) => {
    const t = canvas(Math.round(w * 128), Math.round(h * 128), (g) => {
      const W = g.canvas.width,
        H = g.canvas.height;
      g.fillStyle = o.bg ?? C.cream;
      g.fillRect(0, 0, W, H);
      g.fillStyle = o.fg ?? "#23262b";
      g.textAlign = "center";
      g.textBaseline = "middle";
      let px = o.px ?? H * 0.7;
      const face = o.font ?? `1px ${display}`,
        font = () => (g.font = face.replace("1px", `${px}px`));
      font();
      const mw = g.measureText(str).width;
      if (mw > W * 0.88) {
        px *= (W * 0.88) / mw;
        font();
      }
      g.fillText(str, W / 2, H * 0.53);
    });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: t, roughness: 0.55 }),
    );
    m.receiveShadow = true;
    return m;
  };
  const shapes = new Map<string, { geo: THREE.BufferGeometry; w: number }>();
  /** A solid letter in the display face, standing on its baseline, `size` high, centred on x. */
  const letter = (ch: string, size: number, depth: number, front: THREE.Material, side: THREE.Material) => {
    const key = `${ch}|${size}|${depth}`;
    let it = shapes.get(key);
    if (!it) {
      it = extrudeGlyph(ch, display, size, depth);
      shapes.set(key, it);
    }
    return { mesh: mesh(it.geo, [front, side]), w: it.w };
  };
  /** A name plate for a part of a machine. It pops and turns yellow while its step is running. */
  const tag = (
    str: string,
    o: { w?: number; h?: number; post?: number; bg?: string; fg?: string } = {},
  ): Tag => {
    const h = o.h ?? 0.95,
      w = o.w ?? Math.max(1.6, str.length * h * 0.44 + h * 0.9),
      g = new THREE.Group(),
      plate = new THREE.Group();
    g.add(plate);
    plate.position.y = o.post ?? 0;
    add(box(w, h, 0.22, mats.birch, 0.1), plate, 0, h / 2, 0);
    const face = label(str, w - 0.16, h - 0.16, {
      bg: o.bg ?? "#fffaf0",
      fg: o.fg,
      font: `800 1px ${text}`,
      px: h * 78,
    });
    add(face, plate, 0, h / 2, 0.115);
    if (o.post) add(cyl(0.08, 0.08, o.post, mats.birch, 10), g, 0, o.post / 2, -0.02);
    const s = new Spring(1, 1, 210, 11),
      m = face.material as THREE.MeshStandardMaterial,
      off = new THREE.Color("#ffffff"),
      on = new THREE.Color("#ffc21f");
    let lit = false;
    return {
      g,
      set(v) {
        if (v !== lit) {
          lit = v;
          s.target = v ? 1.16 : 1;
          m.color.copy(v ? on : off);
        }
      },
      step(dt) {
        plate.scale.setScalar(s.step(dt));
      },
    };
  };
  return { mats, paint, add, mesh, box, cyl, ball, canvas, label, letter, tag, display, text };
}
export type Tag = { g: THREE.Group; set: (on: boolean) => void; step: (dt: number) => void };
export type Kit = ReturnType<typeof createKit>;

/** Damped spring value: physical feel for everything pressable. */
export class Spring {
  v = 0;
  constructor(
    public x = 0,
    public target = 0,
    public k = 220,
    public c = 12,
  ) {}
  step(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.012)),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.v += (-this.k * (this.x - this.target) - this.c * this.v) * h;
      this.x += this.v * h;
    }
    return this.x;
  }
  kick(v: number) {
    this.v += v;
  }
}

/** Fast start, small overshoot. */
export const back = (t: number) => {
  const x = clamp(t) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
};

/**
 * The clock of a machine. A run starts when the visitor arrives or presses the button, rests on its result, and then
 * starts over. `starts` lists the second at which each step begins; the number of the running step is passed on.
 */
export class Cycle {
  t = 0;
  /** runs so far: lets every run come out a little different */ n = 0;
  private was = -1;
  private seen = false;
  constructor(
    readonly len: number,
    private starts: number[],
    private onStep: (k: number) => void,
    private calm: boolean,
    private hold = 4,
  ) {}
  play() {
    this.t = 0;
    this.n++;
    this.was = -1;
  }
  tick(dt: number, live: boolean) {
    if (!live) {
      this.seen = false;
      this.was = -1;
      return this.t;
    }
    if (!this.seen) {
      this.seen = true;
      this.t = this.calm ? this.len : 0;
    } else this.t += dt;
    if (this.t > this.len + this.hold) {
      if (this.calm) this.t = this.len;
      else this.play();
    }
    let k = 0;
    while (k + 1 < this.starts.length && this.t >= this.starts[k + 1]) k++;
    if (k !== this.was) {
      this.was = k;
      this.onStep(k);
    }
    return Math.min(this.t, this.len);
  }
  get step() {
    return this.was;
  }
}
