import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import helvetiker from "three/examples/fonts/helvetiker_bold.typeface.json";
import { rng } from "../../_shared/kit";

export const RED = "#ee3d25",
  YELLOW = "#ffc21f",
  BLUE = "#1c4fe0",
  MAGENTA = "#d81e72",
  GREEN = "#0a9a63",
  TEAL = "#10a99b",
  ORANGE = "#ff7a1c",
  VIOLET = "#6b45e8",
  INK = "#14203a",
  WHITE = "#fbfaf6";
export const COATS = [RED, YELLOW, BLUE, MAGENTA, GREEN, TEAL, ORANGE, VIOLET, WHITE];
const SKIN = ["#f3c7a2", "#c98a5e", "#8a5a3c", "#e2ab80", "#a8704a"];
const HAIR = ["#2b1d18", "#151313", "#5b3420", "#3a2a25", "#7a4a26"];

export type MatOptions = { rough?: number; metal?: number; glow?: number; opacity?: number };
export type SignOptions = {
  bg?: string;
  fg?: string;
  /** height of the letters in world units */ size?: number;
  weight?: number;
  align?: CanvasTextAlign;
  /** a coloured band along the top or left edge */ band?: string;
  radius?: number;
  depth?: number;
  glow?: boolean;
};
export type Sign = THREE.Group & { write: (text: string | string[], o?: SignOptions) => void };

/** Materials, geometry and signage shared by all stations. One instance per engine. */
export function createKit(font: string) {
  const mats = new Map<string, THREE.MeshStandardMaterial>(),
    geos = new Map<string, THREE.BufferGeometry>(),
    texs = new Map<string, THREE.Texture>();

  const mat = (color: string, o: MatOptions = {}) => {
    const key = `${color}|${o.rough ?? 0.5}|${o.metal ?? 0}|${o.glow ?? 0}|${o.opacity ?? 1}`;
    let m = mats.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0 });
      if (o.glow) {
        m.emissive.set(color);
        m.emissiveIntensity = o.glow;
      }
      if (o.opacity !== undefined) {
        m.transparent = true;
        m.opacity = o.opacity;
        m.depthWrite = false;
      }
      mats.set(key, m);
    }
    return m;
  };

  /** Large floors face the sun, so their colour is taken down to look like the one that was asked for. */
  const ground = (color: string) => {
    const c = new THREE.Color(color).multiplyScalar(0.66);
    return mat(`#${c.getHexString()}`, { rough: 0.85 });
  };

  const canvasTexture = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  /** Glazed tiles: slight differences from tile to tile, a light upper edge, pale joints. */
  const tileMap = (cols: number, rows: number, stagger: boolean) => {
    const key = `tile${cols}x${rows}${stagger}`;
    let t = texs.get(key);
    if (!t) {
      const r = rng(cols * 31 + rows);
      t = canvasTexture(512, 512, (g) => {
        g.fillStyle = "#e9e6dd";
        g.fillRect(0, 0, 512, 512);
        const w = 512 / cols,
          h = 512 / rows;
        for (let y = 0; y < rows; y++)
          for (let x = -1; x < cols; x++) {
            const l = 226 + r() * 29,
              px = x * w + (stagger && y % 2 ? w / 2 : 0) + 2,
              py = y * h + 2;
            g.fillStyle = `rgb(${l},${l},${l})`;
            g.beginPath();
            g.roundRect(px, py, w - 4, h - 4, 4);
            g.fill();
            g.fillStyle = "rgba(255,255,255,.55)";
            g.fillRect(px + 4, py + 2, w - 12, 2.5);
            g.fillStyle = "rgba(0,0,0,.06)";
            g.fillRect(px + 4, py + h - 9, w - 12, 3);
          }
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      texs.set(key, t);
    }
    return t;
  };
  const tiles = (color: string, cols = 4, rows = 8, stagger = true) => {
    const key = `t|${color}|${cols}|${rows}|${stagger}`;
    let m = mats.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color,
        map: tileMap(cols, rows, stagger),
        roughness: 0.22,
        envMapIntensity: 0.9,
        emissive: color,
        emissiveIntensity: 0.16,
      });
      mats.set(key, m);
    }
    return m;
  };
  const terrazzo = (base: string, chips: string[]) => {
    const key = `z|${base}|${chips.join()}`;
    let m = mats.get(key);
    if (!m) {
      const r = rng(9);
      const t = canvasTexture(1024, 1024, (g) => {
        g.fillStyle = base;
        g.fillRect(0, 0, 1024, 1024);
        for (let i = 0; i < 1500; i++) {
          g.fillStyle = chips[Math.floor(r() * chips.length)];
          g.globalAlpha = 0.5 + r() * 0.5;
          const x = r() * 1024,
            y = r() * 1024,
            s = 2 + r() * 7;
          g.beginPath();
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * 6.28 + r() * 0.7;
            g.lineTo(x + Math.cos(a) * s * (0.6 + r() * 0.6), y + Math.sin(a) * s * (0.6 + r() * 0.6));
          }
          g.fill();
        }
        g.globalAlpha = 0.13;
        g.fillStyle = "#000";
        g.fillRect(0, 0, 1024, 3);
        g.fillRect(0, 0, 3, 1024);
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.32, color: "#d2d2d2" });
      mats.set(key, m);
    }
    return m;
  };

  const round = (w: number, h: number, d: number, r: number) => {
    const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01),
      key = `r${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${rr.toFixed(3)}`;
    let g = geos.get(key);
    if (!g) geos.set(key, (g = new RoundedBoxGeometry(w, h, d, 3, rr)));
    return g;
  };
  /** A box whose texture keeps its size in metres: `unit` metres for one repeat of the picture. */
  const plain = (w: number, h: number, d: number, unit: number) => {
    const g = new THREE.BoxGeometry(w, h, d),
      p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)) > 0.5,
        ay = Math.abs(n.getY(i)) > 0.5;
      uv.setXY(i, (ax ? p.getZ(i) : p.getX(i)) / unit, (ay ? p.getZ(i) : p.getY(i) + h / 2) / unit);
    }
    geos.set(`p${geos.size}`, g);
    return g;
  };
  const place = <T extends THREE.Object3D>(parent: THREE.Object3D, o: T, x = 0, y = 0, z = 0): T => {
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const mesh = (
    parent: THREE.Object3D,
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    cast = true,
  ) => {
    const o = new THREE.Mesh(g, m);
    o.castShadow = cast;
    o.receiveShadow = true;
    return place(parent, o, x, y, z);
  };
  /** Rounded box. `y` is its underside. */
  const box = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    m: THREE.Material | string,
    x = 0,
    y = 0,
    z = 0,
    r = 0.07,
  ) => mesh(parent, round(w, h, d, r), typeof m === "string" ? mat(m) : m, x, y + h / 2, z);
  /** Flat-edged box for floors and walls with a texture in world size. `y` is its underside. */
  const slab = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    m: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    unit = 4,
  ) => mesh(parent, plain(w, h, d, unit), m, x, y + h / 2, z, h > 0.6 && w < 60);
  const cyl = (
    parent: THREE.Object3D,
    r: number,
    h: number,
    m: THREE.Material | string,
    x = 0,
    y = 0,
    z = 0,
    seg = 28,
    top = r,
  ) => {
    const key = `c${r}|${h}|${seg}|${top}`;
    let g = geos.get(key);
    if (!g) geos.set(key, (g = new THREE.CylinderGeometry(top, r, h, seg)));
    return mesh(parent, g, typeof m === "string" ? mat(m) : m, x, y + h / 2, z);
  };

  const paint = (
    g: CanvasRenderingContext2D,
    W: number,
    H: number,
    px: number,
    text: string | string[],
    o: SignOptions,
  ) => {
    const lines = Array.isArray(text) ? text : [text];
    g.fillStyle = o.bg ?? "#ffffff";
    g.fillRect(0, 0, W, H);
    let left = 0;
    if (o.band) {
      g.fillStyle = o.band;
      g.fillRect(0, 0, (left = Math.min(H * 0.24, 0.32 * px)), H);
    }
    let size = (o.size ?? (H / px / lines.length) * 0.62) * px;
    const room = W - left - Math.max(size * 0.7, W * 0.06);
    const setFont = () => (g.font = `${o.weight ?? 800} ${size}px ${font}, sans-serif`);
    setFont();
    const widest = Math.max(...lines.map((l) => g.measureText(l).width));
    if (widest > room) size *= room / widest;
    setFont();
    g.fillStyle = o.fg ?? INK;
    g.textBaseline = "middle";
    g.textAlign = o.align ?? "center";
    const x =
      o.align === "left" ? left + size * 0.4 : o.align === "right" ? W - size * 0.4 : left + (W - left) / 2;
    const gap = Math.min(size * 1.2, H / lines.length);
    lines.forEach((l, i) => g.fillText(l, x, H / 2 + size * 0.09 + (i - (lines.length - 1) / 2) * gap));
  };
  /** An enamel sign: a slab with real lettering on the front. Centre of the slab at the origin. */
  const sign = (
    parent: THREE.Object3D,
    text: string | string[],
    w: number,
    h: number,
    o: SignOptions = {},
    x = 0,
    y = 0,
    z = 0,
  ): Sign => {
    const group = new THREE.Group() as Sign,
      d = o.depth ?? 0.14;
    const px = Math.min(150, 1500 / w),
      W = Math.round(w * px),
      H = Math.round(h * px);
    let opts = o;
    const t = canvasTexture(W, H, (g) => paint(g, W, H, px, text, opts));
    const face = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 });
    if (o.glow) {
      face.emissive.set("#ffffff");
      face.emissiveMap = t;
      face.emissiveIntensity = 0.55;
    }
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.985, h * 0.965), face);
    front.position.z = d / 2 + 0.004;
    front.receiveShadow = true;
    mesh(group, round(w, h, d, o.radius ?? 0.05), mat(o.band ?? o.bg ?? "#ffffff", { rough: 0.4 }));
    group.add(front);
    group.write = (next, more) => {
      opts = { ...opts, ...more };
      paint((t.image as HTMLCanvasElement).getContext("2d")!, W, H, px, next, opts);
      t.needsUpdate = true;
    };
    return place(parent, group, x, y, z);
  };
  /** A picture on a flat panel. */
  const panel = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    px: number,
    draw: (g: CanvasRenderingContext2D, W: number, H: number) => void,
    x = 0,
    y = 0,
    z = 0,
    glow = 0,
  ) => {
    const W = Math.round(w * px),
      H = Math.round(h * px),
      t = canvasTexture(W, H, (g) => draw(g, W, H));
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 });
    if (glow) {
      m.emissive.set("#ffffff");
      m.emissiveMap = t;
      m.emissiveIntensity = glow;
    }
    const o = Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), { redraw: () => {} });
    o.redraw = () => {
      draw((t.image as HTMLCanvasElement).getContext("2d")!, W, H);
      t.needsUpdate = true;
    };
    o.receiveShadow = true;
    return place(parent, o, x, y, z);
  };

  let face3d: ReturnType<FontLoader["parse"]> | null = null;
  /** Solid letters standing on the ground, centred on x. */
  const letters = (
    parent: THREE.Object3D,
    word: string,
    size: number,
    depth: number,
    front: THREE.Material,
    side: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
  ) => {
    face3d ??= new FontLoader().parse(helvetiker as never);
    const group = new THREE.Group(),
      list: THREE.Mesh[] = [];
    let cx = 0;
    for (const ch of word) {
      if (ch === " ") {
        cx += size * 0.4;
        continue;
      }
      const g = new TextGeometry(ch, {
        font: face3d,
        size,
        height: depth,
        curveSegments: 8,
        bevelEnabled: true,
        bevelThickness: size * 0.035,
        bevelSize: size * 0.022,
        bevelSegments: 3,
      });
      g.computeBoundingBox();
      const b = g.boundingBox!;
      g.translate(-b.min.x, 0, -depth / 2);
      const m = new THREE.Mesh(g, [front, side]);
      m.castShadow = m.receiveShadow = true;
      m.position.x = cx;
      cx += b.max.x - b.min.x + size * 0.1;
      group.add(m);
      list.push(m);
    }
    list.forEach((m) => (m.position.x -= (cx - size * 0.1) / 2));
    place(parent, group, x, y, z);
    return { group, list, width: cx };
  };

  /** A crowd of small passengers, each with a coat, a face and hair. */
  const crowd = (parent: THREE.Object3D, n: number, seed = 1, coats = COATS) => {
    const r = rng(seed);
    const make = (g: THREE.BufferGeometry, m: THREE.Material) => {
      const i = new THREE.InstancedMesh(g, m, n);
      i.castShadow = i.receiveShadow = true;
      i.frustumCulled = false;
      parent.add(i);
      return i;
    };
    const coatG = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.2, 0],
        [0.3, 0.02],
        [0.33, 0.1],
        [0.29, 0.5],
        [0.25, 0.85],
        [0.17, 1.02],
        [0.09, 1.08],
        [0, 1.09],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
      18,
    );
    const soft = new THREE.MeshStandardMaterial({ roughness: 0.7 });
    const coat = make(coatG, soft),
      head = make(new THREE.SphereGeometry(0.215, 18, 14).translate(0, 1.27, 0), soft),
      hair = make(
        new THREE.SphereGeometry(0.235, 18, 10, 0, 6.284, 0, 1.65).rotateX(-0.5).translate(0, 1.3, -0.012),
        soft,
      );
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      coat.setColorAt(i, c.set(coats[Math.floor(r() * coats.length)]));
      head.setColorAt(i, c.set(SKIN[Math.floor(r() * SKIN.length)]));
      hair.setColorAt(i, c.set(HAIR[Math.floor(r() * HAIR.length)]));
    }
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      p = new THREE.Vector3(),
      s = new THREE.Vector3();
    return {
      n,
      set(i: number, x: number, y: number, z: number, turn = 0, scale = 1, lean = 0) {
        m.compose(p.set(x, y, z), q.setFromEuler(e.set(lean, turn, 0)), s.setScalar(Math.max(scale, 1e-4)));
        coat.setMatrixAt(i, m);
        head.setMatrixAt(i, m);
        hair.setMatrixAt(i, m);
      },
      tint(i: number, color: string) {
        coat.setColorAt(i, c.set(color));
        coat.instanceColor!.needsUpdate = true;
      },
      done() {
        coat.instanceMatrix.needsUpdate =
          head.instanceMatrix.needsUpdate =
          hair.instanceMatrix.needsUpdate =
            true;
      },
    };
  };
  /** Many copies of one shape, each with its own colour and place. */
  const many = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, n: number) => {
    const i = new THREE.InstancedMesh(g, m, n);
    i.castShadow = i.receiveShadow = true;
    i.frustumCulled = false;
    const m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      p = new THREE.Vector3(),
      s = new THREE.Vector3(),
      c = new THREE.Color();
    parent.add(i);
    return {
      mesh: i,
      set(k: number, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
        m4.compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), s.set(sx, sy, sz));
        i.setMatrixAt(k, m4);
      },
      color(k: number, v: string) {
        i.setColorAt(k, c.set(v));
        i.instanceColor!.needsUpdate = true;
      },
      done() {
        i.instanceMatrix.needsUpdate = true;
      },
    };
  };
  return {
    font,
    mat,
    ground,
    tiles,
    terrazzo,
    round,
    plain,
    place,
    mesh,
    box,
    slab,
    cyl,
    sign,
    panel,
    letters,
    crowd,
    many,
    canvasTexture,
    glass: () => mat("#cfeaf5", { rough: 0.05, opacity: 0.28 }),
    steel: () => mat("#c9d0d6", { rough: 0.28, metal: 0.85 }),
  };
}
export type Kit = ReturnType<typeof createKit>;

export type Sfx = {
  chime: () => void;
  tick: () => void;
  whoosh: () => void;
  thud: () => void;
  note: (i: number) => void;
  meow: () => void;
};
export type Pick = { obj: THREE.Object3D; tap: (hit: THREE.Intersection) => void };
export type StationContext = {
  kit: Kit;
  sfx: Sfx;
  reduced: boolean;
  say: (text: string) => void;
  /** tells the page which step of the work the scene is showing */ step: (k: number) => void;
  /** jump to another stop */ go: (stop: number) => void;
  /** shared state that the page can write */ shared: { name: string; flap: number };
};
export type Framing = {
  /** point in the middle of the picture */ at: [number, number, number];
  /** turn and height of the camera, radians */ az: number;
  el: number;
  /** size that must fit beside the card */ w: number;
  h: number;
};
export type Station = {
  group: THREE.Group;
  sky: string;
  cam: Framing;
  phone?: Partial<Framing>;
  sun?: { from?: [number, number, number]; color?: string; power?: number; ambient?: number };
  update: (t: number, dt: number) => void;
  act: (n?: number) => void;
  picks: Pick[];
};
export type Builder = (c: StationContext) => Station;
