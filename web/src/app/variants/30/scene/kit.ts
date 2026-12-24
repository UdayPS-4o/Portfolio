/* Building blocks for the scene: materials, rounded shapes, printed labels and solid letters. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp } from "../../_shared/kit";

export type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;
export type LabelOptions = {
  bg?: string;
  fg?: string;
  /** letter height in world units */ size?: number;
  pad?: number;
  /** thickness of the tag */ deep?: number;
  body?: boolean;
  edge?: string;
};

export const INK = "#1b1a2e";
export const easeOutBack = (t: number) => {
  const x = clamp(t) - 1;
  return 1 + 2.2 * x * x * x + 1.2 * x * x;
};
/** 0 → 1 → 0, for hops and arcs. */
export const arc = (t: number) => 4 * clamp(t) * (1 - clamp(t));

export function createKit(fonts: { display: string; text: string }) {
  const mats = new Map<string, THREE.MeshStandardMaterial>(),
    boxes = new Map<string, THREE.BufferGeometry>();
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T): T => (trash.push(x), x);

  const mat = (color: string, rough = 0.5, metal = 0, more: THREE.MeshStandardMaterialParameters = {}) => {
    const key = `${color}|${rough}|${metal}|${JSON.stringify(more)}`;
    let m = mats.get(key);
    if (!m) {
      m = keep(new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...more }));
      mats.set(key, m);
    }
    return m;
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  /** `fine` = steps in every rounded edge; small or repeated blocks need fewer. */
  const boxGeo = (w: number, h: number, d: number, r = 0.12, fine = Math.max(w, h, d) < 1.3 ? 2 : 3) => {
    const key = [w, h, d, r, fine].map((v) => v.toFixed(3)).join();
    let g = boxes.get(key);
    if (!g) {
      g = keep(
        r > 0
          ? new RoundedBoxGeometry(w, h, d, fine, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
          : new THREE.BoxGeometry(w, h, d),
      );
      boxes.set(key, g);
    }
    return g;
  };
  /** A bevelled block standing on y. */
  const box = (
    w: number,
    h: number,
    d: number,
    color: string | THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    r = 0.12,
  ) => mesh(boxGeo(w, h, d, r), typeof color === "string" ? mat(color) : color, x, y + h / 2, z);
  const cyl = (
    r1: number,
    r2: number,
    h: number,
    color: string | THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    seg = 40,
  ) =>
    mesh(
      keep(new THREE.CylinderGeometry(r1, r2, h, seg)),
      typeof color === "string" ? mat(color) : color,
      x,
      y + h / 2,
      z,
    );

  const texture = (w: number, h: number, draw: Paint) => {
    const c = document.createElement("canvas");
    c.width = Math.round(w);
    c.height = Math.round(h);
    const g = c.getContext("2d")!;
    draw(g, c.width, c.height);
    const t = keep(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return {
      tex: t,
      repaint: (d: Paint = draw) => (
        g.clearRect(0, 0, c.width, c.height),
        d(g, c.width, c.height),
        (t.needsUpdate = true)
      ),
    };
  };
  /** A printed face: a flat picture of w × h world units. */
  const print = (w: number, h: number, draw: Paint, res = 96, lit = true) => {
    const t = texture(w * res, h * res, draw);
    const m = keep(
      lit
        ? new THREE.MeshStandardMaterial({ map: t.tex, roughness: 0.55, transparent: true })
        : new THREE.MeshBasicMaterial({ map: t.tex, transparent: true, toneMapped: false }),
    );
    const o = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), m);
    o.receiveShadow = lit;
    return { mesh: o, repaint: t.repaint, mat: m };
  };
  const measure = document.createElement("canvas").getContext("2d")!;
  const display = (px: number) => `${px}px ${fonts.display}`;
  const text = (px: number, weight = 900) => `${weight} ${px}px ${fonts.text}`;

  /** A solid tag with words on its front, turned to the camera by the engine. Origin at its foot. */
  const tag = (words: string, o: LabelOptions = {}) => {
    const size = o.size ?? 0.52,
      pad = o.pad ?? size * 0.62,
      deep = o.deep ?? 0.16;
    const font = o.body ? text : display;
    measure.font = font(100);
    const lines = words.split("\n"),
      w = (Math.max(...lines.map((l) => measure.measureText(l).width)) / 100) * size + pad * 2,
      h = size * (1.24 * lines.length) + pad * 0.95;
    const g = new THREE.Group(),
      bg = o.bg ?? "#ffffff";
    g.add(box(w, h, deep, bg, 0, 0, 0, Math.min(0.14, h / 3)));
    const face = print(
      w,
      h,
      (c, W, H) => {
        const px = (size / h) * H;
        c.font = font(px);
        c.fillStyle = o.fg ?? INK;
        c.textAlign = "center";
        c.textBaseline = "middle";
        lines.forEach((l, i) =>
          c.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * px * 1.24 + px * 0.03),
        );
      },
      130,
    );
    face.mesh.position.set(0, h / 2, deep / 2 + 0.012);
    g.add(face.mesh);
    g.userData.face = true;
    g.userData.size = { w, h };
    return g;
  };
  const words = (
    c: CanvasRenderingContext2D,
    s: string,
    x: number,
    y: number,
    px: number,
    color: string,
    o: { align?: CanvasTextAlign; body?: boolean; max?: number } = {},
  ) => {
    c.font = o.body ? text(px) : display(px);
    c.fillStyle = color;
    c.textAlign = o.align ?? "left";
    c.textBaseline = "middle";
    c.fillText(s, x, y, o.max);
  };
  const round = (
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
  ) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };

  /** Solid bevelled letters in the pack typeface, traced from the rendered glyphs. Centred on x, standing on y = 0. */
  const letters = (word: string, height: number, depth: number, m: THREE.Material | THREE.Material[]) => {
    const px = 150,
      c = document.createElement("canvas"),
      g = c.getContext("2d", { willReadFrequently: true })!;
    g.font = display(px);
    const W = (c.width = Math.ceil(g.measureText(word).width) + 16),
      H = (c.height = Math.ceil(px * 1.3));
    g.font = display(px);
    g.textBaseline = "alphabetic";
    g.fillText(word, 8, px * 1.05);
    const a = g.getImageData(0, 0, W, H).data,
      at = (x: number, y: number) => a[(y * W + x) * 4 + 3];
    const next = new Map<number, { x: number; y: number; to: number }>();
    const T = 128,
      top = (x: number, y: number) => 2 * (y * W + x),
      left = (x: number, y: number) => 2 * (y * W + x) + 1;
    // which cell edges the outline crosses, always with the ink on the right hand side
    const table = [
      "",
      "WS",
      "SE",
      "WE",
      "EN",
      "ENWS",
      "SN",
      "WN",
      "NW",
      "NS",
      "NWSE",
      "NE",
      "EW",
      "ES",
      "SW",
      "",
    ];
    for (let y = 0; y < H - 1; y++)
      for (let x = 0; x < W - 1; x++) {
        const A = at(x, y),
          B = at(x + 1, y),
          C = at(x + 1, y + 1),
          D = at(x, y + 1);
        const k = (A >= T ? 8 : 0) | (B >= T ? 4 : 0) | (C >= T ? 2 : 0) | (D >= T ? 1 : 0);
        if (!k || k === 15) continue;
        const f = (p: number, q: number) => (T - p) / (q - p);
        const key = (e: string) =>
          e === "N" ? top(x, y) : e === "S" ? top(x, y + 1) : e === "W" ? left(x, y) : left(x + 1, y);
        const pos = (e: string) =>
          e === "N"
            ? [x + f(A, B), y]
            : e === "S"
              ? [x + f(D, C), y + 1]
              : e === "W"
                ? [x, y + f(A, D)]
                : [x + 1, y + f(B, C)];
        const s = table[k];
        for (let i = 0; i < s.length; i += 2) {
          const [px0, py0] = pos(s[i]);
          next.set(key(s[i]), { x: px0, y: py0, to: key(s[i + 1]) });
        }
      }
    const loops: THREE.Vector2[][] = [];
    while (next.size) {
      let k = next.keys().next().value as number;
      const raw: THREE.Vector2[] = [];
      for (let n = next.get(k); n; n = next.get(k)) {
        raw.push(new THREE.Vector2(n.x, H - n.y));
        next.delete(k);
        k = n.to;
      }
      if (raw.length > 8) loops.push(simplify(raw, 0.32));
    }
    const area = (l: THREE.Vector2[]) => THREE.ShapeUtils.area(l);
    const big = loops.reduce((b, l) => (Math.abs(area(l)) > Math.abs(area(b)) ? l : b), loops[0] ?? []);
    const sign = Math.sign(area(big));
    const outers = loops.filter((l) => Math.sign(area(l)) === sign),
      holes = loops.filter((l) => Math.sign(area(l)) !== sign);
    const shapes = outers.map((o) => {
      const s = new THREE.Shape(o);
      s.holes = holes.filter((h) => inside(h[0], o)).map((h) => new THREE.Path(h));
      return s;
    });
    const cap = px * 0.75,
      scale = height / cap;
    const geo = keep(
      new THREE.ExtrudeGeometry(shapes, {
        depth: depth / scale,
        bevelEnabled: true,
        bevelThickness: 3,
        bevelSize: 1.6,
        bevelOffset: -1.4,
        bevelSegments: 2,
        curveSegments: 1,
      }),
    );
    geo.computeBoundingBox();
    const b = geo.boundingBox!,
      wide = (b.max.x - b.min.x) * scale; // measured now: moving the shape moves the box too
    geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, 0);
    geo.scale(scale, scale, scale);
    const o = mesh(geo, m);
    o.userData.width = wide;
    return o;
  };

  return {
    mat,
    mesh,
    box,
    boxGeo,
    cyl,
    texture,
    print,
    tag,
    words,
    round,
    letters,
    keep,
    display,
    text,
    dispose() {
      for (const t of trash) t.dispose();
      trash.length = 0;
    },
  };
}
export type Kit = ReturnType<typeof createKit>;

function inside(p: THREE.Vector2, l: THREE.Vector2[]) {
  let hit = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++)
    if (
      l[i].y > p.y !== l[j].y > p.y &&
      p.x < ((l[j].x - l[i].x) * (p.y - l[i].y)) / (l[j].y - l[i].y) + l[i].x
    )
      hit = !hit;
  return hit;
}
/** Ramer-Douglas-Peucker on a closed loop. */
function simplify(p: THREE.Vector2[], eps: number): THREE.Vector2[] {
  const run = (a: number, b: number, out: THREE.Vector2[]) => {
    const A = p[a],
      B = p[b % p.length],
      dx = B.x - A.x,
      dy = B.y - A.y,
      len = Math.hypot(dx, dy) || 1e-6;
    let far = 0,
      at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs((p[i].x - A.x) * dy - (p[i].y - A.y) * dx) / len;
      if (d > far) {
        far = d;
        at = i;
      }
    }
    if (far > eps) {
      run(a, at, out);
      run(at, b, out);
    } else out.push(A);
  };
  const out: THREE.Vector2[] = [],
    mid = p.length >> 1;
  run(0, mid, out);
  run(mid, p.length, out);
  return out;
}
