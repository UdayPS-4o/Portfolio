/* Model-making tools: painted blocks merged into one mesh, little staff, plates with text, screens, cut-out letters. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type Turn = { rx?: number; ry?: number; rz?: number };
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  P = new THREE.Vector3(),
  ONE = new THREE.Vector3(1, 1, 1);

/** Collects painted parts and turns them into a single mesh. For blocks and cylinders `y` is the underside. */
export class Parts {
  private list: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, x: number, y: number, z: number, color: string, turn: Turn = {}) {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    for (const k of Object.keys(geo.attributes))
      if (k !== "position" && k !== "normal") geo.deleteAttribute(k);
    const c = new THREE.Color(color),
      n = geo.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
    geo.applyMatrix4(
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(turn.rx ?? 0, turn.ry ?? 0, turn.rz ?? 0)), ONE),
    );
    this.list.push(geo);
    return this;
  }
  /** a block with softened edges */
  box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    color: string,
    turn?: Turn & { r?: number },
  ) {
    const r = Math.min(turn?.r ?? 0.06, w / 2.2, h / 2.2, d / 2.2);
    return this.add(new RoundedBoxGeometry(w, h, d, 1, r), x, y + h / 2, z, color, turn);
  }
  /** a plain block, for big flat pieces */
  slab(w: number, h: number, d: number, x: number, y: number, z: number, color: string, turn?: Turn) {
    return this.add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, color, turn);
  }
  tube(
    r1: number,
    r2: number,
    h: number,
    x: number,
    y: number,
    z: number,
    color: string,
    turn?: Turn & { seg?: number },
  ) {
    return this.add(new THREE.CylinderGeometry(r2, r1, h, turn?.seg ?? 16), x, y + h / 2, z, color, turn);
  }
  ball(r: number, x: number, y: number, z: number, color: string, squash = 1) {
    const g = new THREE.SphereGeometry(r, 14, 10);
    if (squash !== 1) g.scale(1, squash, 1);
    return this.add(g, x, y, z, color);
  }
  person(x: number, y: number, z: number, look: Look = {}) {
    for (const g of personParts(look)) this.add(g.geo, 0, 0, 0, g.color);
    const n = 9;
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, look.ry ?? 0, 0)), ONE);
    for (const geo of this.list.slice(-n)) geo.applyMatrix4(M);
    return this;
  }
  mesh(mat: THREE.Material, cast = true) {
    const g = mergeGeometries(this.list, false)!;
    this.list.forEach((x) => x.dispose());
    this.list = [];
    const m = new THREE.Mesh(g, mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  }
}

export type Look = {
  shirt?: string;
  skin?: string;
  hair?: string;
  pants?: string;
  ry?: number;
  reach?: number;
};
const SKIN = ["#c98a5e", "#a96b43", "#e2ab80", "#8a5535"],
  HAIR = ["#2b211d", "#43291c", "#1d1c22"];
let nth = 0;
/** Staff, about 2.3 high, facing +z. Always nine pieces. */
function personParts(look: Look) {
  const k = nth++,
    skin = look.skin ?? SKIN[k % 4],
    hair = look.hair ?? HAIR[k % 3],
    shirt = look.shirt ?? "#f4efe4",
    pants = look.pants ?? "#2f3b52",
    reach = look.reach ?? 0.5;
  const put = (geo: THREE.BufferGeometry, x: number, y: number, z: number, color: string, rx = 0, rz = 0) => {
    geo.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, 0, rz)), ONE));
    return { geo, color };
  };
  const arm = () => new THREE.CapsuleGeometry(0.1, 0.5, 3, 8);
  return [
    put(new THREE.CapsuleGeometry(0.14, 0.55, 3, 8), -0.17, 0.42, 0, pants),
    put(new THREE.CapsuleGeometry(0.14, 0.55, 3, 8), 0.17, 0.42, 0, pants),
    put(new RoundedBoxGeometry(0.72, 0.86, 0.44, 2, 0.18), 0, 1.22, 0, shirt),
    put(arm(), -0.44, 1.25, 0.12 * reach * 2, shirt, -reach, -0.12),
    put(arm(), 0.44, 1.25, 0.12 * reach * 2, shirt, -reach, 0.12),
    put(new THREE.CylinderGeometry(0.1, 0.12, 0.2, 10), 0, 1.7, 0, skin),
    put(new THREE.SphereGeometry(0.31, 16, 12), 0, 2.0, 0, skin),
    put(
      new THREE.SphereGeometry(0.34, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
      0,
      2.05,
      -0.05,
      hair,
      -0.35,
    ),
    put(new RoundedBoxGeometry(0.62, 0.12, 0.34, 1, 0.05), 0, 0.06, 0.06, "#2a2422"),
  ];
}

const roundRect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
export { roundRect };

export function createKit(signFont: string, textFont: string) {
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  const gloss = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05 });
  const trash: { dispose(): void }[] = [paint, gloss];
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);

  const texture = (
    w: number,
    h: number,
    draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  ) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!, w, h);
    const t = keep(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  /** A name plate: solid little board with text. `size` is the letter size in world units. Origin at its middle. */
  const plate = (
    text: string,
    o: {
      size?: number;
      bg?: string;
      fg?: string;
      w?: number;
      edge?: string;
      flat?: boolean;
      bare?: boolean;
    } = {},
  ) => {
    const size = o.size ?? 0.42,
      px = 72,
      lines = text.split("\n"),
      font = `700 ${px}px ${signFont}`;
    const probe = document.createElement("canvas").getContext("2d")!;
    probe.font = font;
    const tw = Math.max(...lines.map((l) => probe.measureText(l).width)),
      cw = Math.ceil(o.w ? (o.w / size) * px : tw + px * 0.9),
      ch = Math.ceil(px * (lines.length * 1.06 + (o.bare ? 0.1 : 0.42)));
    const map = texture(cw, ch, (g) => {
      if (!o.bare) {
        g.fillStyle = o.bg ?? "#fffdf6";
        g.fillRect(0, 0, cw, ch);
      }
      g.fillStyle = o.fg ?? "#22302b";
      g.font = font;
      g.textAlign = "center";
      g.textBaseline = "middle";
      lines.forEach((l, i) =>
        g.fillText(l, cw / 2, ch / 2 + (i - (lines.length - 1) / 2) * px * 1.06 + px * 0.04, cw - 16),
      );
    });
    const w = (cw / px) * size,
      h = (ch / px) * size,
      group = new THREE.Group();
    const face = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(w, h)),
      keep(
        new THREE.MeshStandardMaterial({
          map,
          roughness: 0.8,
          transparent: !!o.bare,
          emissive: "#ffffff",
          emissiveMap: map,
          emissiveIntensity: 0.22,
        }),
      ),
    );
    if (!o.bare) {
      const back = new THREE.Mesh(
        keep(new THREE.BoxGeometry(w + 0.1, h + (o.flat ? 0.02 : 0.1), 0.12)),
        keep(new THREE.MeshStandardMaterial({ color: o.edge ?? "#ffffff", roughness: 0.6 })),
      );
      face.position.z = 0.066;
      group.add(back);
    }
    group.add(face);
    group.userData = { w, h, label: !o.flat && !o.w };
    return group;
  };

  /** A surface that can be repainted: dashboards, phones, blackboards. */
  const screen = (
    w: number,
    h: number,
    draw: (g: CanvasRenderingContext2D, W: number, H: number, v: number) => void,
    res = 110,
    glow = 0.55,
  ) => {
    const W = Math.round(w * res),
      H = Math.round(h * res);
    const map = texture(W, H, (g) => draw(g, W, H, 0));
    const mesh = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(w, h)),
      keep(
        new THREE.MeshStandardMaterial({
          map,
          roughness: 0.5,
          emissive: "#ffffff",
          emissiveMap: map,
          emissiveIntensity: glow,
        }),
      ),
    );
    let was = 0;
    const g = (map.image as HTMLCanvasElement).getContext("2d")!;
    return {
      mesh,
      /** repaint for value `v`; does nothing when the picture would be the same */
      set(v: number, force = false) {
        const q = Math.round(v * 40) / 40;
        if (q === was && !force) return;
        was = q;
        g.clearRect(0, 0, W, H);
        draw(g, W, H, q);
        map.needsUpdate = true;
      },
    };
  };

  /** Solid letters in the page's own sign face: the glyph is drawn, its outline traced and extruded with a bevel. */
  const glyphs = new Map<string, { geo: THREE.BufferGeometry; w: number }>();
  const glyph = (ch: string, height: number, depth: number) => {
    const key = `${ch}${height}|${depth}`,
      had = glyphs.get(key);
    if (had) return had;
    const S = 150,
      c = document.createElement("canvas");
    let g = c.getContext("2d", { willReadFrequently: true })!;
    g.font = `800 ${S}px ${signFont}`;
    const adv = g.measureText(ch).width,
      W = Math.ceil(adv) + 24,
      H = Math.ceil(S * 1.35);
    c.width = W;
    c.height = H;
    g = c.getContext("2d", { willReadFrequently: true })!;
    g.font = `800 ${S}px ${signFont}`;
    g.fillText(ch, 12, S);
    const d = g.getImageData(0, 0, W, H).data,
      at = (x: number, y: number) => d[(y * W + x) * 4 + 3] / 255;
    const scale = height / (S * 0.7),
      next = new Map<number, number>(),
      pt = new Map<number, THREE.Vector2>();
    const cross = (x: number, y: number, side: number) => {
      // side 0: top edge of the cell, 1: left edge. Others are the neighbour's.
      const id = (y * W + x) * 2 + side;
      if (!pt.has(id)) {
        const a = at(x, y),
          b = side ? at(x, y + 1) : at(x + 1, y),
          t = (0.5 - a) / (b - a || 1e-6);
        pt.set(id, new THREE.Vector2((x + (side ? 0 : t) - 12) * scale, (S - (y + (side ? t : 0))) * scale));
      }
      return id;
    };
    const table = [
      "",
      "LT",
      "TR",
      "LR",
      "RB",
      "LTRB",
      "TB",
      "LB",
      "BL",
      "BT",
      "TRBL",
      "BR",
      "RL",
      "RT",
      "TL",
      "",
    ];
    for (let y = 0; y < H - 1; y++)
      for (let x = 0; x < W - 1; x++) {
        const code =
          (at(x, y) > 0.5 ? 1 : 0) |
          (at(x + 1, y) > 0.5 ? 2 : 0) |
          (at(x + 1, y + 1) > 0.5 ? 4 : 0) |
          (at(x, y + 1) > 0.5 ? 8 : 0);
        const s = table[code];
        const id = (e: string) =>
          e === "T"
            ? cross(x, y, 0)
            : e === "L"
              ? cross(x, y, 1)
              : e === "B"
                ? cross(x, y + 1, 0)
                : cross(x + 1, y, 1);
        for (let k = 0; k < s.length; k += 2) next.set(id(s[k]), id(s[k + 1]));
      }
    const loops: THREE.Vector2[][] = [];
    while (next.size) {
      const start = next.keys().next().value as number;
      let i: number | undefined = start;
      const loop: THREE.Vector2[] = [];
      while (i !== undefined && next.has(i)) {
        loop.push(pt.get(i)!);
        const n: number = next.get(i)!;
        next.delete(i);
        i = n;
      }
      const slim = thin(loop, scale * 0.28);
      if (slim.length > 5) loops.push(slim);
    }
    const outer = loops.filter((l) => THREE.ShapeUtils.area(l) > 0).map((l) => new THREE.Shape(l));
    for (const hole of loops.filter((l) => THREE.ShapeUtils.area(l) <= 0)) {
      const o = outer.find((s) => inside(hole[0], s.getPoints())) ?? outer[0];
      o?.holes.push(new THREE.Path(hole));
    }
    const b = height * 0.022,
      geo = keep(
        new THREE.ExtrudeGeometry(outer, {
          depth: depth - b * 2,
          bevelEnabled: true,
          bevelSize: b * 0.6,
          bevelThickness: b,
          bevelSegments: 2,
          curveSegments: 1,
        }),
      );
    geo.translate((-adv * scale) / 2, 0, b);
    const made = { geo, w: adv * scale };
    glyphs.set(key, made);
    return made;
  };
  const letters = (text: string, height: number, depth: number, mat: THREE.Material, spread = 1) => {
    const group = new THREE.Group();
    let x = 0;
    const items: THREE.Mesh[] = [];
    for (const ch of text) {
      if (ch === " ") {
        x += height * 0.35;
        continue;
      }
      const { geo, w } = glyph(ch, height, depth),
        m = new THREE.Mesh(geo, mat);
      m.position.x = x + w / 2;
      m.castShadow = m.receiveShadow = true;
      x += w * spread;
      group.add(m);
      items.push(m);
    }
    items.forEach((m) => (m.position.x -= x / 2));
    return { group, items, width: x };
  };

  return {
    paint,
    gloss,
    texture,
    plate,
    screen,
    letters,
    keep,
    signFont,
    textFont,
    solid: (color: string, o: THREE.MeshStandardMaterialParameters = {}) =>
      keep(new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o })),
    dispose: () => trash.forEach((t) => t.dispose()),
  };
}
export type Kit = ReturnType<typeof createKit>;

/** Drops the points of an outline that lie on a straight line (Douglas-Peucker). */
function thin(l: THREE.Vector2[], eps: number): THREE.Vector2[] {
  const half = Math.floor(l.length / 2);
  const run = (a: THREE.Vector2[]): THREE.Vector2[] => {
    if (a.length < 3) return a;
    const p = a[0],
      q = a[a.length - 1],
      dx = q.x - p.x,
      dy = q.y - p.y,
      len = Math.hypot(dx, dy) || 1e-6;
    let far = 0,
      at = 0;
    for (let i = 1; i < a.length - 1; i++) {
      const d = Math.abs((a[i].x - p.x) * dy - (a[i].y - p.y) * dx) / len;
      if (d > far) [far, at] = [d, i];
    }
    return far > eps ? [...run(a.slice(0, at + 1)).slice(0, -1), ...run(a.slice(at))] : [p, q];
  };
  return [...run(l.slice(0, half + 1)).slice(0, -1), ...run([...l.slice(half), l[0]]).slice(0, -1)];
}
function inside(p: THREE.Vector2, poly: THREE.Vector2[]) {
  let on = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++)
    if (
      poly[i].y > p.y !== poly[j].y > p.y &&
      p.x < ((poly[j].x - poly[i].x) * (p.y - poly[i].y)) / (poly[j].y - poly[i].y) + poly[i].x
    )
      on = !on;
  return on;
}
