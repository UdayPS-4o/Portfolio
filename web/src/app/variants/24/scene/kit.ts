/* The harbour's workshop: painted models baked into single meshes, corrugated containers, lettering and labels. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { smooth, span } from "../../_shared/kit";

export type V3 = [number, number, number];
/** One piece of a model: a bevelled box, a cylinder, a ball or any geometry, with its paint. */
export type Part = {
  box?: V3;
  /** top radius, bottom radius, height */
  cyl?: V3;
  ball?: number;
  geo?: THREE.BufferGeometry;
  at?: V3;
  rot?: V3;
  col: string;
  /** bevel */
  r?: number;
};
export type ContainerSpec = {
  L: number;
  H?: number;
  W?: number;
  col: string;
  /** sides left out: f(ront) b(ack) l(eft) r(ight) t(op) */
  open?: string;
  floor?: string;
};

export const C = {
  red: "#e5322a",
  cobalt: "#1f4fdb",
  yellow: "#ffc21a",
  teal: "#0fa69c",
  white: "#f8f6f0",
  orange: "#ff7a2b",
  pink: "#f7467c",
  green: "#22a559",
  navy: "#14283c",
  steel: "#8b98a5",
  dark: "#2a3745",
  ply: "#d9a865",
  sky: "#8fd6f7",
};

/** Eased 0..1 between the seconds a and b. */
export const ease = (u: number, a: number, b: number) => smooth(span(u, a, b));
/** The same with a small overshoot at the end, for things that land or spring open. */
export const spring = (u: number, a: number, b: number) => {
  const t = span(u, a, b) - 1;
  return 1 + 2.6 * t * t * t + 1.6 * t * t;
};

export type Kit = ReturnType<typeof createKit>;

export function createKit(fonts: { stencil: string; text: string }, anisotropy: number) {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.02 });
  const steel = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.42,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const tmp = new THREE.Color();

  const mat = (color: string, rough = 0.5) => {
    const key = color + rough;
    let m = mats.get(key);
    if (!m) mats.set(key, (m = new THREE.MeshStandardMaterial({ color, roughness: rough })));
    return m;
  };

  const shape = (p: Part) => {
    if (p.geo) return p.geo;
    if (p.box) {
      const r = Math.min(p.r ?? 0.05, Math.min(...p.box) * 0.45);
      return new RoundedBoxGeometry(...p.box, 1, r);
    }
    if (p.cyl) return new THREE.CylinderGeometry(...p.cyl, 20);
    return new THREE.SphereGeometry(p.ball ?? 0.5, 20, 14);
  };
  /** All parts as one geometry with the paint in its vertices, so a whole model is one draw call. */
  const bake = (parts: Part[]) => {
    const list = parts.map((p) => {
      const src = shape(p);
      const g = src.index ? src.toNonIndexed() : src.clone();
      if (p.rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...p.rot)));
      if (p.at) g.translate(...p.at);
      const n = g.attributes.position.count,
        col = new Float32Array(n * 3);
      tmp.set(p.col);
      for (let i = 0; i < n; i++) tmp.toArray(col, i * 3);
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      for (const name of Object.keys(g.attributes))
        if (!["position", "normal", "uv", "color"].includes(name)) g.deleteAttribute(name);
      return g;
    });
    const out = mergeGeometries(list)!;
    list.forEach((g) => g.dispose());
    return out;
  };
  const model = (parts: Part[], at?: V3, material: THREE.Material = paint) => {
    const m = new THREE.Mesh(bake(parts), material);
    m.castShadow = m.receiveShadow = true;
    if (at) m.position.set(...at);
    return m;
  };

  /** Corrugated sheet, centred, facing +z. Real folds, so sunlight and lettering break over them. */
  const sheet = (w: number, h: number, u0 = 0, u1 = 1) => {
    const n = Math.max(3, Math.round(w / 0.42)),
      pitch = w / n,
      deep = 0.085,
      xs: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + i * pitch;
      xs.push([x, 0], [x + pitch * 0.34, 0], [x + pitch * 0.5, -deep], [x + pitch * 0.84, -deep]);
    }
    xs.push([w / 2, 0]);
    const pos: number[] = [],
      uv: number[] = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const [ax, az] = xs[i],
        [bx, bz] = xs[i + 1],
        ua = u0 + (ax / w + 0.5) * (u1 - u0),
        ub = u0 + (bx / w + 0.5) * (u1 - u0),
        b = -h / 2,
        t = h / 2;
      pos.push(ax, b, az, bx, b, bz, bx, t, bz, ax, b, az, bx, t, bz, ax, t, az);
      uv.push(ua, 0, ub, 0, ub, 1, ua, 0, ub, 1, ua, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };
  const shade = (col: string, k: number) => "#" + tmp.set(col).multiplyScalar(k).getHexString();

  /** A shipping container standing on y = 0, long side along x, doors at +x. */
  const containerParts = ({ L, H = 2.6, W = 2.44, col, open = "", floor = C.ply }: ContainerSpec): Part[] => {
    const parts: Part[] = [],
      e = 0.17,
      dark = shade(col, 0.72),
      iL = L - e,
      iH = H - e * 1.6,
      iW = W - e;
    const has = (s: string) => !open.includes(s);
    if (has("f")) parts.push({ geo: sheet(iL, iH), at: [0, H / 2, W / 2 - 0.05], col });
    if (has("b"))
      parts.push({ geo: sheet(iL, iH), at: [0, H / 2, -W / 2 + 0.05], rot: [0, Math.PI, 0], col });
    if (has("l"))
      parts.push({ geo: sheet(iW, iH), at: [-L / 2 + 0.05, H / 2, 0], rot: [0, -Math.PI / 2, 0], col });
    if (has("t")) parts.push({ geo: sheet(iL, iW), at: [0, H - 0.06, 0], rot: [-Math.PI / 2, 0, 0], col });
    if (has("r")) {
      parts.push({ box: [0.07, iH, iW], at: [L / 2 - 0.06, H / 2, 0], col, r: 0.02 });
      for (const z of [-0.36, -0.12, 0.12, 0.36])
        parts.push({ cyl: [0.035, 0.035, iH * 0.94], at: [L / 2 + 0.03, H / 2, z * W], col: "#d9dee2" });
      for (const z of [-0.24, 0.24])
        parts.push({ box: [0.05, 0.09, W * 0.2], at: [L / 2 + 0.07, H * 0.42, z * W], col: "#d9dee2" });
    }
    parts.push({ box: [iL, 0.12, iW], at: [0, 0.12, 0], col: floor, r: 0.02 });
    for (const y of [e / 2, H - e / 2]) {
      for (const z of [-1, 1])
        parts.push({ box: [L, e, e], at: [0, y, (z * (W - e)) / 2], col: dark, r: 0.03 });
      for (const x of [-1, 1])
        parts.push({ box: [e, e, W], at: [(x * (L - e)) / 2, y, 0], col: dark, r: 0.03 });
    }
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        parts.push({ box: [e, H, e], at: [(x * (L - e)) / 2, H / 2, (z * (W - e)) / 2], col: dark, r: 0.03 });
        for (const y of [0.12, H - 0.12])
          parts.push({
            box: [0.3, 0.24, 0.27],
            at: [x * (L / 2 - 0.13), y, z * (W / 2 - 0.115)],
            col: shade(col, 0.5),
            r: 0.04,
          });
      }
    return parts;
  };
  const container = (spec: ContainerSpec, at?: V3) => model(containerParts(spec), at, steel);

  /* ---------------------------------------------------------- lettering --- */
  const canvas = (
    w: number,
    h: number,
    draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  ) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = anisotropy;
    return Object.assign(t, {
      redraw() {
        g.clearRect(0, 0, w, h);
        draw(g, w, h);
        t.needsUpdate = true;
      },
    });
  };
  const font = (px: number, stencil = false, weight = 700) =>
    `${stencil ? 400 : weight} ${px}px ${stencil ? fonts.stencil : fonts.text}`;
  /** The largest size at which the text fits w x h. */
  const fit = (g: CanvasRenderingContext2D, text: string, w: number, h: number, stencil = true) => {
    g.font = font(100, stencil);
    const px = Math.min(h, (100 * w) / Math.max(1, g.measureText(text).width));
    g.font = font(px, stencil);
    return px;
  };
  /** Stencilled letters for a steel side. `folds` lays them over the corrugation. */
  const letters = (
    text: string,
    w: number,
    h: number,
    o: { col?: string; folds?: boolean; pad?: number; stencil?: boolean; u?: [number, number] } = {},
  ) => {
    const px = Math.min(1024, Math.round(w * 190)),
      map = canvas(px, Math.max(32, Math.round((px * h) / w)), (g, cw, ch) => {
        g.fillStyle = o.col ?? "#ffffff";
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        const rows = text.split("\n"),
          row = ch / rows.length,
          s = Math.min(
            ...rows.map((t) =>
              fit(g, t, cw * (o.pad ?? 0.9), row * (rows.length > 1 ? 1 : 1.12), o.stencil ?? true),
            ),
          );
        g.font = font(s, o.stencil ?? true);
        rows.forEach((t, i) => g.fillText(t, cw / 2, row * (i + 0.5) + s * 0.35));
      });
    const [u0, u1] = o.u ?? [0, 1];
    const m = new THREE.Mesh(
      o.folds === false ? new THREE.PlaneGeometry(w, h) : sheet(w * (u1 - u0), h, u0, u1),
      new THREE.MeshStandardMaterial({
        map,
        transparent: true,
        roughness: 0.5,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    m.receiveShadow = true;
    return m;
  };
  /** A container with a name on the side that faces the camera. */
  const named = (text: string, spec: ContainerSpec, o: Parameters<typeof letters>[3] = {}, at?: V3) => {
    const g = new THREE.Group(),
      H = spec.H ?? 2.6,
      W = spec.W ?? 2.44;
    const t = letters(text, spec.L - 0.4, H - 0.5, o);
    t.position.set(0, H / 2, W / 2 - 0.035);
    g.add(container(spec), t);
    if (at) g.position.set(...at);
    return g;
  };
  /** A flat picture that lights itself a little, for screens and boards. */
  const screen = (
    w: number,
    h: number,
    px: number,
    draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  ) => {
    const map = canvas(px, Math.round((px * h) / w), draw);
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: "#ffffff",
        emissiveIntensity: 0.35,
        roughness: 0.4,
      }),
    );
    return Object.assign(m, { redraw: map.redraw });
  };

  /** A name plate that always faces the camera. The engine keeps it the same size in pixels. */
  const label = (text: string, at: V3) => {
    const draw = (bg: string, fg: string) =>
      canvas(8 + Math.ceil(measure(text)) + 52, 88, (g, w, h) => {
        g.fillStyle = bg;
        g.beginPath();
        g.roundRect(2, 2, w - 4, h - 20, 9);
        g.fill();
        g.beginPath();
        g.moveTo(w / 2 - 13, h - 19);
        g.lineTo(w / 2 + 13, h - 19);
        g.lineTo(w / 2, h - 3);
        g.fill();
        g.fillStyle = fg;
        g.font = font(42, false, 650);
        g.textAlign = "center";
        g.textBaseline = "alphabetic";
        g.fillText(text, w / 2, 50);
      });
    const idle = draw(C.navy, "#ffffff"),
      lit = draw(C.yellow, C.navy);
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: idle, transparent: true, depthTest: false, toneMapped: false }),
    );
    s.center.set(0.5, 0);
    s.position.set(...at);
    s.renderOrder = 20;
    const img = idle.image as HTMLCanvasElement;
    return Object.assign(s, {
      ratio: img.width / img.height,
      light(on: boolean) {
        s.material.map = on ? lit : idle;
      },
      drop: () => {
        idle.dispose();
        lit.dispose();
      },
    });
  };
  const ruler = document.createElement("canvas").getContext("2d")!;
  const measure = (text: string) => {
    ruler.font = font(42, false, 650);
    return ruler.measureText(text).width;
  };

  /** A small wooden person. */
  const personParts = (col: string, at: V3 = [0, 0, 0], skin = "#b9774a"): Part[] => [
    { cyl: [0.13, 0.25, 0.72], at: [at[0], at[1] + 0.36, at[2]], col },
    { ball: 0.15, at: [at[0], at[1] + 0.71, at[2]], col },
    { ball: 0.2, at: [at[0], at[1] + 0.98, at[2]], col: skin },
  ];
  const instanced = (geo: THREE.BufferGeometry, n: number, material: THREE.Material = paint) => {
    const m = new THREE.InstancedMesh(geo, material, n);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  };

  return {
    paint,
    steel,
    mat,
    bake,
    model,
    sheet,
    shade,
    containerParts,
    container,
    named,
    canvas,
    font,
    fit,
    letters,
    screen,
    label,
    personParts,
    instanced,
  };
}
export type Label = ReturnType<Kit["label"]>;
