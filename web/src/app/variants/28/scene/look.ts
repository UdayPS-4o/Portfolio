/* The material of this world: thick slabs with a printed face, and letters cut from the page's own typeface. */
import * as THREE from "three";

export const C = {
  sun: "#ffc62b",
  white: "#ffffff",
  paper: "#fff6e3",
  tomato: "#ff4a2c",
  ink: "#1b1c33",
  sky: "#8fd0ff",
  blue: "#2f6dff",
  line: "#e5e2ee",
  mute: "#6d6b80",
};
/** The colour of a slab's sides, so every shape reads in three tones. */
const EDGE: Record<string, string> = {
  [C.sun]: "#e59a00",
  [C.white]: "#d3d0e4",
  [C.paper]: "#e3cf9f",
  [C.tomato]: "#bf2a12",
  [C.ink]: "#3d3f66",
  [C.sky]: "#4c9be0",
  [C.blue]: "#1a49bd",
};
export type Pen = CanvasRenderingContext2D;
/** Draws on a slab's face. Positions are hundredths of a world unit from the top left corner. */
export type Paint = (g: Pen, w: number, h: number) => void;
export type SlabOptions = {
  d?: number;
  r?: number;
  color?: string;
  edge?: string;
  paint?: Paint;
  ppu?: number;
};

export function createLook(font: string, renderer: THREE.WebGLRenderer) {
  const geos = new Map<string, THREE.BufferGeometry>(),
    mats = new Map<string, THREE.MeshStandardMaterial>(),
    own: { dispose(): void }[] = [];
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const plain = (color: string, rough = 0.5) => {
    const key = `${color}${rough}`;
    if (!mats.has(key))
      mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, envMapIntensity: 0.6 }));
    return mats.get(key)!;
  };
  /** Printed faces do not shine: ink stays dark and paper stays white from every side. */
  const matte = (map: THREE.Texture) =>
    new THREE.MeshLambertMaterial({ map, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.3 });
  const edgeOf = (color: string) =>
    EDGE[color] ?? `#${new THREE.Color(color).multiplyScalar(0.6).getHexString()}`;

  const outline = (w: number, h: number, r: number) => {
    const s = new THREE.Shape(),
      x = w / 2,
      y = h / 2;
    r = Math.min(r, x - 0.001, y - 0.001);
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x, y - r);
    s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    s.lineTo(-x + r, y);
    s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-x, -y + r);
    s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  };
  /** Extrudes with a soft bevel; the middle of the thickness is at z = 0. */
  const extrude = (shape: THREE.Shape | THREE.Shape[], d: number, curve = 7) => {
    const b = Math.min(0.07, d * 0.3);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth: d - b * 2,
      bevelEnabled: true,
      bevelThickness: b,
      bevelSize: b,
      bevelOffset: -b,
      bevelSegments: 2,
      curveSegments: curve,
    });
    g.translate(0, 0, b - d / 2);
    return g;
  };
  const slabGeo = (w: number, h: number, d: number, r: number) => {
    const key = `${w.toFixed(3)},${h.toFixed(3)},${d},${r}`;
    if (!geos.has(key)) geos.set(key, extrude(outline(w, h, r), d));
    return geos.get(key)!;
  };

  const print = (w: number, h: number, paint: Paint, color: string, ppu = 90) => {
    const c = document.createElement("canvas"),
      k = Math.min(ppu, 1400 / Math.max(w, h));
    c.width = Math.max(2, Math.round(w * k));
    c.height = Math.max(2, Math.round(h * k));
    const g = c.getContext("2d")!;
    const draw = (p: Paint) => {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
      g.setTransform(c.width / (w * 100), 0, 0, c.height / (h * 100), 0, 0);
      g.textBaseline = "alphabetic";
      p(g, w * 100, h * 100);
    };
    draw(paint);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = aniso;
    // an extruded face carries its own x and y as texture coordinates
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.repeat.set(1 / w, 1 / h);
    t.offset.set(0.5, 0.5);
    own.push(t);
    return {
      map: t,
      redraw(p: Paint) {
        draw(p);
        t.needsUpdate = true;
      },
    };
  };

  /** A slab standing upright, facing +z, its centre at the origin. `redraw` prints a new face. */
  const slab = (w: number, h: number, o: SlabOptions = {}) => {
    const color = o.color ?? C.white,
      d = o.d ?? 0.3,
      edge = plain(o.edge ?? edgeOf(color));
    let face: THREE.Material = plain(color),
      redraw = (_: Paint) => {};
    if (o.paint) {
      const p = print(w, h, o.paint, color, o.ppu);
      face = matte(p.map);
      own.push(face);
      redraw = p.redraw;
    }
    const m = new THREE.Mesh(slabGeo(w, h, d, o.r ?? Math.min(0.22, h * 0.22)), [face, edge]);
    m.castShadow = m.receiveShadow = true;
    return Object.assign(m, { redraw });
  };

  /* type */
  const f = (size: number, weight = 700) => `${weight} ${size}px ${font}`;
  const text = (
    g: Pen,
    s: string,
    x: number,
    y: number,
    size: number,
    color: string = C.ink,
    weight = 700,
    align: CanvasTextAlign = "left",
    max?: number,
  ) => {
    g.font = f(size, weight);
    g.fillStyle = color;
    g.textAlign = align;
    if (max) {
      const w = g.measureText(s).width;
      if (w > max) g.font = f((size * max) / w, weight);
    }
    g.fillText(s, x, y);
  };
  const box = (g: Pen, x: number, y: number, w: number, h: number, r: number, color: string) => {
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const ruler = document.createElement("canvas").getContext("2d")!;
  const measure = (s: string, size: number, weight = 700) => {
    ruler.font = f(size, weight);
    return ruler.measureText(s).width;
  };
  /** A slab just wide enough for its words. `size` is the height of the type in hundredths. */
  const sign = (
    s: string,
    o: { size?: number; color?: string; ink?: string; d?: number; pad?: number; w?: number; r?: number } = {},
  ) => {
    const size = o.size ?? 50,
      h = (size * 1.75) / 100,
      w = o.w ?? (measure(s, size, 700) + size * (o.pad ?? 1.25)) / 100;
    const color = o.color ?? C.ink,
      ink = o.ink ?? (color === C.ink || color === C.tomato || color === C.blue ? C.white : C.ink);
    const m = slab(w, h, {
      color,
      d: o.d ?? 0.22,
      r: h * (o.r ?? 0.24),
      ppu: 110,
      paint: (g, W, H) => text(g, s, W / 2, H / 2 + size * 0.35, size, ink, 700, "center", W - size * 0.7),
    });
    return Object.assign(m, { w, h });
  };

  /* letters: trace the glyph from a canvas, then cut it out of a thick board */
  const glyphs = new Map<string, { geo: THREE.BufferGeometry; w: number }>();
  const glyph = (ch: string, depth: number) => {
    const key = ch + depth;
    let got = glyphs.get(key);
    if (!got) {
      const S = 200,
        w = Math.ceil(measure(ch, S, 900));
      const geo = extrude(traceGlyph(ch, f(S, 900), w, S), depth, 4);
      own.push(geo);
      got = { geo, w: w / 100 };
      glyphs.set(key, got);
    }
    return got;
  };
  /** One mesh per letter, laid out in a row, the baseline at y = 0, centred on x. Capitals are `height` tall. */
  const word = (
    s: string,
    height: number,
    depth: number,
    color: string | ((i: number) => string),
    gap = 0.02,
  ) => {
    const k = height / 1.4; // capitals of a 200 px glyph stand 140 px tall
    let x = 0;
    const list = [...s].map((ch, i) => {
      const { geo, w } = glyph(ch, depth / k),
        c = typeof color === "string" ? color : color(i);
      const m = new THREE.Mesh(geo, [plain(c, 0.42), plain(edgeOf(c), 0.5)]);
      m.scale.setScalar(k);
      m.position.x = x + (w * k) / 2;
      x += w * k + gap * height;
      m.castShadow = m.receiveShadow = true;
      return m;
    });
    const width = x - gap * height;
    list.forEach((m) => (m.position.x -= width / 2));
    return Object.assign(list, { width });
  };

  return {
    plain,
    matte,
    edgeOf,
    outline,
    extrude,
    slab,
    slabGeo,
    print,
    text,
    box,
    measure,
    sign,
    word,
    own,
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      own.forEach((o) => o.dispose());
    },
  };
}
export type Look = ReturnType<typeof createLook>;

/** Follows the edge of a glyph drawn on a canvas (marching squares) and returns it as shapes, in hundredths, centred on x. */
function traceGlyph(ch: string, font: string, width: number, size: number) {
  const pad = 6,
    W = width + pad * 2,
    H = Math.ceil(size * 1.3),
    base = size;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = font;
  g.fillText(ch, pad, base);
  const px = g.getImageData(0, 0, W, H).data,
    a = (x: number, y: number) => px[(y * W + x) * 4 + 3] / 255;
  type P = [number, number];
  const next = new Map<number, { to: number; at: P }>();
  // edges are numbered: 2k = from pixel k to the right, 2k+1 = from pixel k down
  const cut = (x0: number, y0: number, x1: number, y1: number): P => {
    const p = a(x0, y0),
      q = a(x1, y1),
      t = (0.5 - p) / (q - p || 1);
    return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  };
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const tl = a(x, y) > 0.5,
        tr = a(x + 1, y) > 0.5,
        br = a(x + 1, y + 1) > 0.5,
        bl = a(x, y + 1) > 0.5;
      const n = +tl + +tr + +br + +bl;
      if (!n || n === 4) continue;
      const k = y * W + x,
        side = [
          { id: 2 * k, at: () => cut(x, y, x + 1, y), from: tl, to: tr },
          { id: 2 * (k + 1) + 1, at: () => cut(x + 1, y, x + 1, y + 1), from: tr, to: br },
          { id: 2 * (k + W), at: () => cut(x + 1, y + 1, x, y + 1), from: br, to: bl },
          { id: 2 * k + 1, at: () => cut(x, y + 1, x, y), from: bl, to: tl },
        ];
      // going round the cell: leave the letter on one side, come back in on the next
      const out = side.filter((s) => s.from && !s.to),
        back = side.filter((s) => !s.from && s.to);
      out.forEach((o, i) => next.set(o.id, { to: back[i].id, at: o.at() }));
    }
  const loops: THREE.Vector2[][] = [];
  while (next.size) {
    let id = next.keys().next().value as number;
    const pts: P[] = [];
    for (let e = next.get(id); e; e = next.get(id)) {
      pts.push(e.at);
      next.delete(id);
      id = e.to;
    }
    if (pts.length > 8) {
      const half = pts.length >> 1; // simplify both halves, so that a closed loop keeps two fixed ends
      const s = [...simplify(pts.slice(0, half + 1), 0.22), ...simplify([...pts.slice(half), pts[0]], 0.22)];
      const clean = s.filter((p, i) => i === 0 || Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) > 0.05);
      if (
        Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) < 0.05
      )
        clean.pop();
      loops.push(clean.map(([x, y]) => new THREE.Vector2((x - pad - width / 2) / 100, (base - y) / 100)));
    }
  }
  const area = loops.map((l) => THREE.ShapeUtils.area(l)),
    big = area.reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0);
  const solid = loops.filter((_, i) => Math.sign(area[i]) === Math.sign(big)).map((l) => new THREE.Shape(l)),
    holes = loops.filter((_, i) => Math.sign(area[i]) !== Math.sign(big));
  if (solid.length) solid[0].holes = holes.map((l) => new THREE.Path(l)); // only one-piece letters have holes here
  return solid;
}
function simplify(p: [number, number][], eps: number): [number, number][] {
  if (p.length < 3) return p;
  const [ax, ay] = p[0],
    [bx, by] = p[p.length - 1],
    len = Math.hypot(bx - ax, by - ay) || 1;
  let far = 0,
    at = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs((bx - ax) * (ay - p[i][1]) - (ax - p[i][0]) * (by - ay)) / len;
    if (d > far) {
      far = d;
      at = i;
    }
  }
  if (far <= eps) return [p[0], p[p.length - 1]];
  return [...simplify(p.slice(0, at + 1), eps).slice(0, -1), ...simplify(p.slice(at), eps)];
}
