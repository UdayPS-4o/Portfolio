import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, damp, rng, smooth, span } from "../../_shared/kit";

export type Ctx = {
  font: string;
  touch: boolean;
  reduced: boolean;
  /** No graphics card: fewer pixels and particles. */ soft: boolean;
  sfx: { tick(): void; pop(): void; thud(): void; whoosh(): void; ping(f?: number): void };
  /** The scene of `stop` has reached step k of its flow. */ step(stop: number, k: number): void;
  goTo(stop: number): void;
  /** A labelled thing in a scene was pressed. */ pick(stop: number, id: string): void;
};

/** Where the camera rests: it looks at `at` from an angle and keeps a box of this size in view beside the card. */
export type Pose = { at: [number, number, number]; yaw: number; pitch: number; box: [number, number] };
export type World = {
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  /** Half the width of the ground that gets shadows. */ shade: number;
  poses: Pose[];
  /** The same poses for a phone held upright, where they need to differ. */ tall?: (
    Partial<Pose> | undefined
  )[];
  /** The point the camera falls into on its way to the next world. */ exit?: [number, number, number];
  /** `local` is the depth counted from this world's first stop. */ update(
    dt: number,
    t: number,
    local: number,
    cam: THREE.Camera,
  ): void;
  /** Rearrange for a phone held upright, or back. */ layout?(tall: boolean): void;
  /** Run the system of a stop, from one of its steps on. */ act?(
    local: number,
    step?: number | string,
  ): void;
  /** Things to press at a stop. */ hits(local: number): THREE.Object3D[];
  grab?: {
    down(local: number, ray: THREE.Raycaster): boolean;
    move(ray: THREE.Raycaster, dx: number, dy: number): void;
    up(): void;
  };
};

/* ------------------------------------------------------------ materials --- */
export const INK = "#1f2a44",
  CREAM = "#fff6e3",
  RED = "#e2402f",
  YELLOW = "#f7b92e",
  TEAL = "#1c8172",
  BLUE = "#2b5fd9";

const paints = new Map<string, THREE.MeshStandardMaterial>();
export const clearPaints = () => {
  paints.forEach((m) => m.dispose());
  paints.clear();
};
/** One shared material per colour. */
export function paint(color: string, roughness = 0.55, metalness = 0) {
  const key = `${color}|${roughness}|${metalness}`;
  let m = paints.get(key);
  if (!m) paints.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness, metalness })));
  return m;
}
export const own = (color: string, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...o });

/* --------------------------------------------------------------- shapes --- */
export const mesh = (
  g: THREE.BufferGeometry,
  m: THREE.Material | THREE.Material[],
  x = 0,
  y = 0,
  z = 0,
  cast = true,
) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = cast;
  o.receiveShadow = true;
  return o;
};
export const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.06) =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), m, x, y, z);
export const group = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
};
export const rounded = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(),
    x = -w / 2,
    y = -h / 2;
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
};
export const extrude = (s: THREE.Shape | THREE.Shape[], depth: number, bevel = 0.03, curveSegments = 10) =>
  new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments,
  });
/** A tube that follows points, for cables, copper and routes. */
export const tube = (points: [number, number, number][], r: number, m: THREE.Material, tension = 0.1) =>
  mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        points.map((p) => new THREE.Vector3(...p)),
        false,
        "catmullrom",
        tension,
      ),
      points.length * 14,
      r,
      8,
    ),
    m,
  );

/* ------------------------------------------------------------- pictures --- */
export const canvasTexture = (
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
/** A picture that can be drawn again. */
export function screen(w: number, h: number) {
  const tex = canvasTexture(w, h, () => {}),
    g = (tex.image as HTMLCanvasElement).getContext("2d")!;
  return {
    tex,
    draw(f: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      f(g, w, h);
      tex.needsUpdate = true;
    },
  };
}
export const picture = (w: number, h: number, tex: THREE.Texture, lit = false) => {
  const m = lit
    ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, transparent: true })
    : new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.receiveShadow = lit;
  return o;
};
/** Words painted flat on a surface; lies facing up when `flat`. */
export function words(ctx: Ctx, text: string, height: number, color: string, flat = false, weight = 700) {
  const px = 96;
  let ratio = 1;
  const tex = canvasTexture(8, 8, () => {}),
    c = tex.image as HTMLCanvasElement,
    g = c.getContext("2d")!;
  const font = `${weight} ${px * 0.74}px ${ctx.font}`;
  g.font = font;
  c.width = Math.ceil(g.measureText(text).width + 12);
  c.height = px;
  ratio = c.width / px;
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = "middle";
  g.fillText(text, 6, px * 0.53);
  const o = picture(height * ratio, height, tex);
  if (flat) o.rotation.x = -Math.PI / 2;
  o.userData.width = height * ratio;
  return o;
}

/** A sign: a solid little board with one or two lines on it. Its foot is at the origin and it faces +Z. */
export function sign(
  ctx: Ctx,
  text: string,
  o: { h?: number; bg?: string; fg?: string; sub?: string; post?: number } = {},
) {
  const h = o.h ?? 0.42,
    bg = o.bg ?? CREAM,
    fg = o.fg ?? INK,
    g = new THREE.Group(),
    px = o.sub ? 150 : 100;
  const c = document.createElement("canvas"),
    q = c.getContext("2d")!,
    big = `700 ${o.sub ? 66 : 64}px ${ctx.font}`,
    small = `600 48px ${ctx.font}`;
  q.font = big;
  let w = q.measureText(text).width;
  if (o.sub) {
    q.font = small;
    w = Math.max(w, q.measureText(o.sub).width);
  }
  c.width = Math.ceil(w + 64);
  c.height = px;
  q.fillStyle = fg;
  q.textBaseline = "middle";
  q.textAlign = "center";
  q.font = big;
  q.fillText(text, c.width / 2, o.sub ? 48 : px * 0.53);
  if (o.sub) {
    q.font = small;
    q.fillText(o.sub, c.width / 2, 110);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const W = (h * c.width) / px,
    y = (o.post ?? 0) + h / 2;
  if (o.post) g.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, o.post, 10), paint(fg), 0, o.post / 2, 0));
  g.add(box(W, h, 0.09, paint(bg, 0.7), 0, y, 0, 0.07));
  const face = picture(W, h, tex);
  face.position.set(0, y, 0.05);
  g.add(face);
  g.userData.width = W;
  g.rotation.order = "YXZ"; // turned to the camera first, then leaned back
  return g;
}

/** Set by the engine: the scene sits in the small upper part of a phone. */
export const stage = { tall: false };
/** The sign of the step that is running stands out. On a phone it is the only one, much bigger. */
export const mark = (signs: THREE.Object3D[], now: number, dt: number) =>
  signs.forEach((s, i) => {
    const on = i === now;
    s.scale.setScalar(damp(s.scale.x, stage.tall ? (on ? 1.8 : 0.001) : on ? 1.22 : 1, 9, dt));
  });

/** Turn signs towards a camera that stands at this angle. */
export const facing = (signs: THREE.Object3D[], yaw: number) => signs.forEach((s) => (s.rotation.y = yaw));

/** Soft contact shadow on the floor under a thing. */
let blobTex: THREE.Texture | null = null;
export function blob(w: number, d: number, strength = 0.3, color = "#1b1030") {
  blobTex ??= canvasTexture(128, 128, (g) => {
    const a = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    a.addColorStop(0, "rgba(255,255,255,1)");
    a.addColorStop(0.45, "rgba(255,255,255,.55)");
    a.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      color,
      map: blobTex,
      transparent: true,
      opacity: strength,
      depthWrite: false,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  return m;
}

/* ---------------------------------------------------------------- light --- */
export function light(
  s: THREE.Scene,
  o: {
    sky?: string;
    ground?: string;
    hemi?: number;
    sun?: string;
    power?: number;
    pos?: [number, number, number];
  } = {},
) {
  s.add(new THREE.HemisphereLight(o.sky ?? "#ffffff", o.ground ?? "#c9b8a0", (o.hemi ?? 1.5) * 0.86));
  const d = new THREE.DirectionalLight(o.sun ?? "#fff1d6", (o.power ?? 2.5) * 0.86);
  d.userData.from = new THREE.Vector3(...(o.pos ?? [-5, 9, 6]));
  d.position.copy(d.userData.from);
  d.castShadow = true;
  d.shadow.bias = -0.0005;
  d.shadow.normalBias = 0.03;
  d.shadow.radius = 4;
  s.add(d, d.target);
  return d;
}

/* --------------------------------------------------------------- motion --- */
/** Eased progress of u through [a, b]. */
export const seg = (u: number, a: number, b: number) => smooth(span(u, a, b));
/** 0 to 1 with a springy overshoot, starting at a. */
export const pop = (u: number, a: number, len = 0.55) => {
  const t = clamp((u - a) / len);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};
/** A hop from a to b, h high. */
export const hop = (o: THREE.Object3D, a: readonly number[], b: readonly number[], t: number, h: number) =>
  o.position.set(
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t + Math.sin(Math.PI * t) * h,
    a[2] + (b[2] - a[2]) * t,
  );
/** three.js cannot invert a matrix of size zero */
export const grow = (o: THREE.Object3D, k: number) => {
  o.visible = k > 0.004;
  o.scale.setScalar(Math.max(k, 0.004));
};

/**
 * The clock of one stop. The steps of a system play one after the other, again and again while the page rests there,
 * and at once when somebody presses the button.
 */
export function flow(ctx: Ctx, stop: number, starts: number[], end: number, pause = 2.6) {
  let u = ctx.reduced ? end : -0.7,
    step = -1,
    awake = false;
  const run = {
    get u() {
      return u;
    },
    start(k = 0) {
      u = ctx.reduced ? (starts[k + 1] ?? end) - 0.01 : (starts[k] ?? 0);
      step = -1;
      ctx.sfx.whoosh();
    },
    /** Call each frame; `here` is true while this stop is the one on screen. */
    tick(dt: number, here: boolean) {
      if (!here) {
        if (awake) {
          awake = false;
          step = -1;
          if (!ctx.reduced) u = -0.7;
        }
        return u;
      }
      awake = true;
      if (!ctx.reduced) u += dt;
      if (u > end + pause) u = -0.35;
      let k = 0;
      while (k < starts.length - 1 && u >= starts[k + 1]) k++;
      if (k !== step) {
        if (step >= 0 && k > step) ctx.sfx.tick();
        step = k;
        ctx.step(stop, k);
      }
      return u;
    },
  };
  return run;
}

/** Makes a thing answer the pointer: it swells under it and squashes when pressed. */
export function touchable<T extends THREE.Object3D>(o: T, tap: () => void, hint = ""): T {
  o.userData.tap = tap;
  o.userData.hint = hint;
  o.userData.k = 1;
  o.userData.v = 0;
  return o;
}
export { clamp, damp, rng, smooth, span };
export { lerp } from "../../_shared/kit";
