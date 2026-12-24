/* Building material for the stops: painted ground, bevelled blocks, words and signs. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Formation } from "./shapes";

export const C = {
  coral: "#ff6a48",
  tomato: "#e8392b",
  cobalt: "#2348e6",
  navy: "#141c4d",
  butter: "#ffc736",
  leaf: "#17a05a",
  lime: "#beff28",
  white: "#ffffff",
  cream: "#fff6e4",
  pink: "#ffb7c9",
  sky: "#8fd0ff",
  ink: "#17162b",
} as const;
export const PEOPLE = [
  "#ffffff",
  "#ffc736",
  "#ff6a48",
  "#2348e6",
  "#17a05a",
  "#ffb7c9",
  "#8fd0ff",
  "#17162b",
];

export type Cam = {
  /** what it looks at */ at: [number, number, number];
  /** turned to the side */ az: number;
  /** height angle */ el: number;
  /** size of the view that has to fit */ w: number;
  h: number;
};
export type Tick = { t: number; dt: number };
export type Stop = {
  crowd: Formation;
  cam: Cam;
  /** path of the one who walks the other way */ rogue?: { reach: number; z: number };
  update?: (k: Tick) => void;
  /** What the button does. Returns a line for the visitor. */
  act?: (choice?: number) => string | void;
  /** What one person in the crowd stands for. */
  who: (index: number) => string;
  /** Tapping that person does something of its own. */
  tap?: (index: number) => void;
};
export type Build = (kit: Kit, root: THREE.Group) => Stop;
export type Kit = ReturnType<typeof createKit>;

export function createKit(font: string, portrait: boolean, sound: { pop: (f: number) => void }) {
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T): T => {
    trash.push(x);
    return x;
  };
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (color: string, rough = 0.55) => {
    const key = color + rough;
    let m = mats.get(key);
    if (!m)
      mats.set(
        key,
        (m = keep(
          new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, envMapIntensity: 0.35 }),
        )),
      );
    return m;
  };
  const shadowed = <T extends THREE.Mesh>(m: T, cast = true) => {
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  };

  const block = (w: number, h: number, d: number, color: string, bevel = 0.18) => {
    const m = shadowed(
      new THREE.Mesh(
        keep(new RoundedBoxGeometry(w, h, d, 3, Math.min(bevel, w / 2.1, h / 2.1, d / 2.1))),
        mat(color),
      ),
    );
    m.position.y = h / 2;
    return m;
  };
  /** A flat outline pulled up into a solid that lies on the ground. */
  const slab = (
    shapes: THREE.Shape | THREE.Shape[],
    height: number,
    color: string,
    bevel = 0.16,
    side = color,
  ) => {
    const g = keep(
      new THREE.ExtrudeGeometry(shapes, {
        depth: height - bevel * 2,
        bevelEnabled: bevel > 0,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelOffset: -bevel,
        bevelSegments: 3,
        curveSegments: 14,
      }),
    );
    g.rotateX(-Math.PI / 2).translate(0, bevel, 0);
    const m: THREE.Mesh = new THREE.Mesh(g, [mat(color), mat(side)]);
    return shadowed(m);
  };
  /** Paint on the ground. */
  let layer = 0;
  const flat = (shape: THREE.Shape | THREE.Shape[], color: string, y = 0) => {
    const g = keep(new THREE.ShapeGeometry(shape, 24));
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, keep(new THREE.MeshLambertMaterial({ color })));
    m.position.y = y || 0.008 + (layer++ % 12) * 0.0018;
    m.receiveShadow = true;
    return m;
  };
  const rrect = (w: number, h: number, r: number, x = 0, y = 0) => {
    const s = new THREE.Shape(),
      a = x - w / 2,
      b = y - h / 2;
    s.moveTo(a + r, b);
    s.lineTo(a + w - r, b);
    s.absarc(a + w - r, b + r, r, -Math.PI / 2, 0, false);
    s.lineTo(a + w, b + h - r);
    s.absarc(a + w - r, b + h - r, r, 0, Math.PI / 2, false);
    s.lineTo(a + r, b + h);
    s.absarc(a + r, b + h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(a, b + r);
    s.absarc(a + r, b + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };
  const disc = (r: number, x = 0, y = 0) => {
    const s = new THREE.Shape();
    s.absarc(x, y, r, 0, Math.PI * 2, false);
    return s;
  };

  /** A picture that can be painted again. */
  const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d")!;
    draw(g);
    const t = keep(new THREE.CanvasTexture(cv));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return {
      t,
      redraw(d = draw) {
        g.clearRect(0, 0, w, h);
        d(g);
        t.needsUpdate = true;
      },
    };
  };
  const type = (g: CanvasRenderingContext2D, px: number, weight = 800) => {
    g.font = `${weight} ${px}px ${font}`;
    g.textBaseline = "middle";
    g.textAlign = "center";
  };
  const measure = document.createElement("canvas").getContext("2d")!;
  const widthOf = (text: string, px: number, weight = 800) => {
    measure.font = `${weight} ${px}px ${font}`;
    return measure.measureText(text).width;
  };
  /** A word, `size` metres tall, painted on the ground (or standing up). */
  const word = (text: string, size: number, color: string, standing = false) => {
    const w = widthOf(text, 96) + 16,
      c = canvas(Math.ceil(w), 120, (g) => {
        type(g, 96);
        g.fillStyle = color;
        g.fillText(text, w / 2, 62);
      }),
      k = size / 96;
    const g = keep(new THREE.PlaneGeometry(w * k, 120 * k));
    if (!standing) g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(
      g,
      keep(
        new THREE.MeshBasicMaterial({ map: c.t, transparent: true, depthWrite: false, toneMapped: false }),
      ),
    );
    m.position.y = 0.05;
    m.renderOrder = 1;
    return m;
  };
  /** A sign on a post: the names of the parts. */
  const signSize = portrait ? 1.42 : 1;
  const sign = (text: string, o: { bg?: string; fg?: string; size?: number; post?: number } = {}) => {
    const size = (o.size ?? 1.9) * signSize,
      px = 88,
      w = widthOf(text, px) + 70,
      h = 140,
      k = size / px,
      post = o.post ?? 2.4,
      root = new THREE.Group();
    const face = canvas(Math.ceil(w), h, (g) => {
      g.fillStyle = o.bg ?? C.white;
      g.fillRect(0, 0, w, h);
      type(g, px);
      g.fillStyle = o.fg ?? C.ink;
      g.fillText(text, w / 2, h / 2 + 4);
    });
    const board = block(w * k, h * k, 0.32, o.bg ?? C.white, 0.14);
    board.position.y = post + (h * k) / 2;
    const front = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(w * k - 0.3, h * k - 0.3)),
      keep(new THREE.MeshBasicMaterial({ map: face.t, toneMapped: false })),
    );
    front.position.set(0, board.position.y, 0.175);
    root.add(board, front);
    if (post > 0) {
      const p = block(0.26, post + 0.3, 0.26, o.bg === C.white || !o.bg ? C.ink : o.bg, 0.08);
      root.add(p);
    }
    root.userData.w = w * k;
    return root;
  };
  /** An upright panel with a painted front, for screens. */
  const panel = (w: number, h: number, depth: number, frame: string, tex: THREE.Texture, inset = 0.5) => {
    const g = new THREE.Group(),
      b = block(w, h, depth, frame, 0.35);
    const f = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(w - inset * 2, h - inset * 2)),
      keep(new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: true })),
    );
    f.position.set(0, h / 2, depth / 2 + 0.02);
    g.add(b, f);
    return g;
  };

  return {
    C,
    font,
    portrait,
    signSize,
    sound,
    keep,
    mat,
    block,
    slab,
    flat,
    rrect,
    disc,
    canvas,
    type,
    word,
    sign,
    panel,
    shadowed,
    dispose: () => trash.forEach((x) => x.dispose()),
  };
}
export const place = <T extends THREE.Object3D>(o: T, x: number, y: number | null, z: number, ry = 0): T => {
  o.position.set(x, y ?? o.position.y, z);
  o.rotation.y = ry;
  return o;
};
