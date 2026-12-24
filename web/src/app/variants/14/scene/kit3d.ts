import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const C = {
  lilac: "#cfc6e2",
  cream: "#fbf0dc",
  plum: "#3b2a4a",
  coral: "#ff7359",
  mint: "#9fdcc0",
  violet: "#a48fd8",
  sun: "#ffc95e",
  white: "#fffaf2",
  leaf: "#3fae7d",
};
export const KEYH = 0.62;

/** A moulded cap: rounded footprint, tapering sides, soft shoulder and a dished top. */
export function capGeo(w: number, d: number, h = KEYH, seg = 4) {
  const s = Math.min(1, Math.min(w, d)); // small caps get a proportionally smaller rim
  const rings = [
    [0.03 * s, 0, 0.1 * s],
    [0.07 * s, h * 0.45, 0.13 * s],
    [0.12 * s, h - 0.09 * s, 0.2 * s],
    [0.155 * s, h - 0.025 * s, 0.22 * s],
    [0.21 * s, h, 0.2 * s],
    [0.29 * s, h - 0.025 * s, 0.16 * s],
    [0.4 * s, h - 0.05 * s, 0.08 * s],
  ];
  const p: number[] = [],
    ix: number[] = [],
    per = (seg + 1) * 4;
  for (const [inset, y, r] of rings)
    for (let q = 0; q < 4; q++)
      for (let k = 0; k <= seg; k++) {
        const a = ((q + k / seg) * Math.PI) / 2,
          sx = q === 0 || q === 3 ? 1 : -1,
          sz = q < 2 ? 1 : -1;
        p.push(sx * (w / 2 - inset - r) + Math.cos(a) * r, y, sz * (d / 2 - inset - r) + Math.sin(a) * r);
      }
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < per; k++) {
      const a = i * per + k,
        b = i * per + ((k + 1) % per);
      ix.push(a, a + per, b, b, a + per, b + per);
    }
  const top = (rings.length - 1) * per;
  p.push(0, h - 0.055 * s, 0);
  for (let k = 0; k < per; k++) ix.push(top + k, p.length / 3 - 1, top + ((k + 1) % per));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

export type Kit = ReturnType<typeof createKit>;
export type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;

/** Materials, shapes and lettering that every scene builds with. Owns them all, so dispose() frees everything. */
export function createKit(font: string, portrait: boolean) {
  const mats: THREE.Material[] = [],
    texs: THREE.Texture[] = [],
    geos = new Map<string, THREE.BufferGeometry>();
  const mat = (color: string, rough = 0.46, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, envMapIntensity: 0.36, ...extra });
    mats.push(m);
    return m;
  };
  const M = {
    cream: mat(C.cream),
    white: mat(C.white),
    plum: mat(C.plum, 0.5),
    coral: mat(C.coral),
    mint: mat(C.mint),
    violet: mat(C.violet),
    sun: mat(C.sun),
    deep: mat("#5b4482", 0.5),
    leaf: mat(C.leaf, 0.5),
    box: mat("#e9a765", 0.7),
    tape: mat("#fbe0b0", 0.6),
    gold: mat("#e8b04e", 0.25, { metalness: 0.85, envMapIntensity: 1.1 }),
    steel: mat("#d9d6e6", 0.22, { metalness: 0.85, envMapIntensity: 1 }),
    glass: mat("#8fd9bb", 0.12, { transparent: true, opacity: 0.4, envMapIntensity: 1.2, depthWrite: false }),
  };
  /** One geometry per key, however often it is asked for. */
  const geo = <T extends THREE.BufferGeometry>(key: string, make: () => T): T => {
    if (!geos.has(key)) geos.set(key, make());
    return geos.get(key) as T;
  };
  const box = (w: number, h: number, d: number, r = 0.08) =>
    geo(
      `b${w}|${h}|${d}|${r}`,
      () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)),
    );
  const cyl = (r: number, h: number, n = 32, r2 = r) =>
    geo(`c${r}|${h}|${n}|${r2}`, () => new THREE.CylinderGeometry(r2, r, h, n));
  const ball = (r: number) => geo(`s${r}`, () => new THREE.SphereGeometry(r, 24, 16));
  const cap = (w: number, d: number, h = KEYH) => geo(`k${w}|${d}|${h}`, () => capGeo(w, d, h, 6));
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const e = new THREE.Mesh(g, m);
    e.position.set(x, y, z);
    e.castShadow = e.receiveShadow = true;
    parent.add(e);
    return e;
  };
  const group = (parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };

  /** A flat picture painted on a canvas, facing the viewer. Call redraw to paint it again. */
  const picture = (w: number, h: number, paint: Paint, dense = 150, see = true) => {
    const cv = document.createElement("canvas"),
      u = Math.min(dense, 1000 / w);
    cv.width = Math.round(w * u);
    cv.height = Math.round(h * u);
    const c = cv.getContext("2d")!,
      t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    texs.push(t);
    const draw = (p: Paint) => {
      c.clearRect(0, 0, cv.width, cv.height);
      c.save();
      c.scale(u, u); // paint in scene units
      p(c, w, h);
      c.restore();
      t.needsUpdate = true;
    };
    draw(paint);
    const m = new THREE.MeshBasicMaterial({
      map: t,
      transparent: see,
      depthWrite: !see,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    mats.push(m);
    const e = new THREE.Mesh(
      geo(`p${w}|${h}`, () => new THREE.PlaneGeometry(w, h)),
      m,
    );
    e.renderOrder = 2;
    return Object.assign(e, { redraw: draw });
  };
  const write = (
    c: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    size: number,
    color: string,
    o: { max?: number; align?: CanvasTextAlign; weight?: number } = {},
  ) => {
    // canvases are painted in scene units, and fonts below one pixel are not reliable: draw large and scale down
    c.save();
    c.translate(x, y);
    c.scale(0.01, 0.01);
    c.font = `${o.weight ?? 800} 100px ${font}`;
    const wide = c.measureText(text).width / 100;
    const s = Math.min(size, (o.max ?? 1e9) / wide);
    c.scale(s, s);
    c.fillStyle = color;
    c.textAlign = o.align ?? "center";
    c.textBaseline = "middle";
    c.fillText(text, 0, 5);
    c.restore();
    return s;
  };
  /** Text that fills a rectangle, on one line or on the given lines. */
  const lettering = (text: string | string[], w: number, h: number, color: string, fill = 0.7) => {
    const rows = Array.isArray(text) ? text : [text];
    return picture(w, h, (c) => {
      const each = h / rows.length;
      let size = each * fill;
      for (const r of rows) {
        c.save();
        c.font = `800 100px ${font}`;
        size = Math.min(size, (w * 0.96) / (c.measureText(r).width / 100));
        c.restore();
      }
      rows.forEach((r, i) =>
        write(c, r, w / 2, h / 2 + (i - (rows.length - 1) / 2) * size * 1.08, size, color),
      );
    });
  };
  /** A key cap with a legend on top. */
  const key = (
    text: string | string[],
    w: number,
    d: number,
    m: THREE.Material,
    ink: string,
    parent: THREE.Object3D,
    at: [number, number, number],
    h = KEYH,
    fill = 0.7,
  ) => {
    const g = group(parent, ...at),
      body = mesh(cap(w, d, h), m, g);
    if (text.length) {
      const l = lettering(text, w - 0.4 * Math.min(1, w), d - 0.4 * Math.min(1, d), ink, fill);
      l.rotation.x = -Math.PI / 2;
      l.position.y = h - 0.012;
      g.add(l);
    }
    return Object.assign(g, { body });
  };
  /** A little name plate standing in the scene. Its lower edge is at the group's origin. */
  const sign = (
    text: string,
    parent: THREE.Object3D,
    at: [number, number, number],
    o: { size?: number; bg?: THREE.Material; ink?: string; yaw?: number; pitch?: number; post?: number } = {},
  ) => {
    const size = (o.size ?? 0.46) * (portrait ? 1.35 : 1),
      ctx = (texs[0] as THREE.CanvasTexture | undefined)?.image?.getContext?.("2d") as
        CanvasRenderingContext2D | undefined;
    let wide = text.length * 0.6;
    if (ctx) {
      ctx.save();
      ctx.font = `800 100px ${font}`;
      wide = ctx.measureText(text).width / 100;
      ctx.restore();
    }
    const w = wide * size + size * 0.9,
      h = size * 1.55,
      g = group(parent, ...at),
      post = o.post ?? 0;
    if (post) mesh(box(0.1, post, 0.1, 0.03), M.steel, g, 0, post / 2, 0);
    const p = group(g, 0, post, 0);
    p.rotation.set(o.pitch ?? 0, o.yaw ?? 0, 0, "YXZ");
    mesh(box(w, h, 0.18, 0.1), o.bg ?? M.plum, p, 0, h / 2, 0);
    const l = picture(w, h, (c) => write(c, text, w / 2, h / 2, size, o.ink ?? C.cream), 170);
    l.position.set(0, h / 2, 0.1);
    p.add(l);
    return Object.assign(g, { plate: p });
  };
  /** A flat board with a rounded shape. */
  const slab = (key: string, draw: (s: THREE.Shape) => void, depth = 0.2, bevel = 0.08) =>
    geo(`x${key}`, () => {
      const s = new THREE.Shape();
      draw(s);
      return new THREE.ExtrudeGeometry(s, {
        depth,
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelSegments: 4,
        curveSegments: 14,
      });
    });
  /** A speech bubble whose tail points down to the left (tail -1) or right (1). */
  const bubble = (w: number, h: number, tail: number, depth = 0.24) =>
    slab(
      `bub${w}|${h}|${tail}`,
      (s) => {
        const r = Math.min(0.45, h * 0.32),
          x = w / 2,
          e = Math.PI / 2;
        s.moveTo(-x + r, 0);
        if (tail < 0)
          s.lineTo(-x * 0.62, 0)
            .lineTo(-x * 0.78, -0.42)
            .lineTo(-x * 0.3, 0);
        else
          s.lineTo(x * 0.3, 0)
            .lineTo(x * 0.78, -0.42)
            .lineTo(x * 0.62, 0);
        s.lineTo(x - r, 0).absarc(x - r, r, r, -e, 0, false);
        s.lineTo(x, h - r).absarc(x - r, h - r, r, 0, e, false);
        s.lineTo(-x + r, h).absarc(-x + r, h - r, r, e, 2 * e, false);
        s.lineTo(-x, r).absarc(-x + r, r, r, 2 * e, 3 * e, false);
      },
      depth,
      0.07,
    );
  return {
    M,
    mat,
    geo,
    box,
    cyl,
    ball,
    cap,
    mesh,
    group,
    picture,
    write,
    lettering,
    key,
    sign,
    slab,
    bubble,
    portrait,
    font,
    textures: texs as readonly THREE.Texture[],
    addTexture: (t: THREE.Texture) => void texs.push(t),
    addMaterial: (m: THREE.Material) => void mats.push(m),
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
export const rr = (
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
  c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  c.fill();
};
