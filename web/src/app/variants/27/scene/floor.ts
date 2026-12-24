/* The studio floor: coloured paper that was folded once and laid out again. Every stop has its own old folds,
   so the ground changes with the subject: a map's creases for Akin, ruled lines for the ledger, rays for the fans. */
import * as THREE from "three";
import { rng } from "../../_shared/kit";

type Draw = (g: CanvasRenderingContext2D, n: number) => void;
/** `tile`: how many scene units one picture covers. */
type Ground = { tile: number; draw: Draw };

const grey = (v: number) => `rgb(${v},${v},${v})`;
const shape = (g: CanvasRenderingContext2D, v: number, ...p: number[]) => {
  g.fillStyle = grey(v);
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.fill();
};
/** Hill and valley side by side: a light and a dark strip that meet in a soft fold. */
const pleats =
  (count: number, across: boolean, depth: number): Draw =>
  (g, n) => {
    const w = n / count;
    for (let i = 0; i < count; i++) {
      const s = across
        ? g.createLinearGradient(0, i * w, 0, (i + 1) * w)
        : g.createLinearGradient(i * w, 0, (i + 1) * w, 0);
      s.addColorStop(0, grey(254));
      s.addColorStop(0.5, grey(251));
      s.addColorStop(0.5, grey(251 - depth));
      s.addColorStop(1, grey(253 - depth));
      g.fillStyle = s;
      if (across) g.fillRect(0, i * w, n, w + 1);
      else g.fillRect(i * w, 0, w + 1, n);
    }
  };
const facets: Draw = (g, n) => {
  const r = rng(8),
    s = n / 8;
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++)
      for (let half = 0; half < 2; half++) {
        const a = x * s,
          b = y * s,
          v = 243 + Math.round(r() * 12);
        if ((x + y) % 2) shape(g, v, a, b, a + s, b + s, a + half * s, b + (1 - half) * s);
        else shape(g, v, a + s, b, a, b + s, a + half * s, b + half * s);
      }
};
const squares: Draw = (g, n) => {
  // the blintz fold: every square turned by an eighth inside the last
  for (let i = 0; i < 5; i++) {
    const r = (n / 2) * Math.SQRT1_2 ** i,
      c = n / 2;
    if (i % 2)
      shape(
        g,
        246,
        c,
        c - r * Math.SQRT2,
        c + r * Math.SQRT2,
        c,
        c,
        c + r * Math.SQRT2,
        c - r * Math.SQRT2,
        c,
      );
    else shape(g, 253, c - r, c - r, c + r, c - r, c + r, c + r, c - r, c + r);
  }
};
const checks =
  (count: number, depth: number): Draw =>
  (g, n) => {
    const s = n / count;
    for (let y = 0; y < count; y++)
      for (let x = 0; x < count; x++)
        shape(
          g,
          (x + y) % 2 ? 254 : 254 - depth,
          x * s,
          y * s,
          (x + 1) * s + 1,
          y * s,
          (x + 1) * s + 1,
          (y + 1) * s + 1,
          x * s,
          (y + 1) * s + 1,
        );
  };
const zigzag: Draw = (g, n) => {
  // the map fold that opens in one pull
  const c = 4,
    w = n / c,
    k = w * 0.4;
  for (let y = -1; y <= c; y++)
    for (let x = 0; x < c; x++) {
      const up = x % 2 ? 0 : k,
        down = x % 2 ? k : 0;
      shape(
        g,
        254 - ((x % 2) * 5 + ((y + 4) % 2) * 6),
        x * w,
        y * w + up,
        (x + 1) * w + 1,
        y * w + down,
        (x + 1) * w + 1,
        (y + 1) * w + down + 1,
        x * w,
        (y + 1) * w + up + 1,
      );
    }
};
const diamonds: Draw = (g, n) => {
  const c = 4,
    s = n / c;
  for (let y = 0; y < c; y++)
    for (let x = 0; x < c; x++) {
      const a = x * s,
        b = y * s;
      shape(g, 246, a + s / 2, b, a + s, b + s / 2, a + s / 2, b + s / 2);
      shape(g, 250, a + s, b + s / 2, a + s / 2, b + s, a + s / 2, b + s / 2);
      shape(g, 244, a + s / 2, b + s, a, b + s / 2, a + s / 2, b + s / 2);
    }
};
const rays: Draw = (g, n) => {
  const c = n / 2;
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2,
      b = ((i + 1.02) / 40) * Math.PI * 2;
    shape(
      g,
      i % 2 ? 254 : 245,
      c,
      c,
      c + Math.cos(a) * n,
      c + Math.sin(a) * n,
      c + Math.cos(b) * n,
      c + Math.sin(b) * n,
    );
  }
};
const slant: Draw = (g, n) => {
  for (let i = -2; i < 4; i++)
    shape(g, 246, (i * n) / 2, 0, ((i + 0.5) * n) / 2, 0, ((i + 2.5) * n) / 2, n, ((i + 2) * n) / 2, n);
};
const pennants: Draw = (g, n) => {
  const c = 4,
    s = n / c;
  for (let y = 0; y < c; y++)
    for (let x = 0; x < c; x++) shape(g, 247, x * s, y * s, (x + 1) * s, y * s, (x + 0.5) * s, (y + 1) * s);
};

/** In the order of the stops. */
const GROUNDS: Ground[] = [
  { tile: 32, draw: facets }, // intro
  { tile: 22, draw: squares }, // about
  { tile: 24, draw: pleats(8, false, 11) }, // experience: an accordion
  { tile: 26, draw: checks(4, 7) }, // akin: a map, unfolded
  { tile: 26, draw: pleats(4, true, 7) }, // tradyon
  { tile: 20, draw: slant }, // delivo
  { tile: 22, draw: pleats(4, true, 16) }, // projects: wide steps
  { tile: 20, draw: pleats(10, true, 8) }, // field ops: ruled like the ledger
  { tile: 24, draw: zigzag }, // ehr
  { tile: 18, draw: checks(9, 7) }, // checkout: shopping paper
  { tile: 18, draw: pennants }, // ticketing: all in one direction
  { tile: 18, draw: diamonds }, // copy trading
  { tile: 160, draw: rays }, // skills
  { tile: 28, draw: pleats(12, false, 7) }, // education: the pleats of the strip
  { tile: 46, draw: slant }, // contact
];

export function createFloor() {
  const pictures: (THREE.CanvasTexture | undefined)[] = [];
  const picture = (i: number) => {
    const have = pictures[i];
    if (have) return have;
    const { tile, draw } = GROUNDS[i],
      c = document.createElement("canvas");
    c.width = c.height = tile > 100 ? 1024 : 512;
    const g = c.getContext("2d")!;
    g.fillStyle = grey(254);
    g.fillRect(0, 0, c.width, c.width);
    draw(g, c.width);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.setScalar(160 / tile);
    t.offset.setScalar(0.5 - 80 / tile); // the middle of a tile lies under the middle of the scene
    t.anisotropy = 8;
    return (pictures[i] = t);
  };
  const plane = new THREE.PlaneGeometry(160, 160);
  const layer = (order: number, y: number) => {
    const m = new THREE.Mesh(
      plane,
      new THREE.MeshBasicMaterial({
        map: picture(order),
        toneMapped: false,
        depthWrite: false,
        transparent: order > 0,
      }),
    );
    m.renderOrder = order - 5;
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    return m;
  };
  const below = layer(0, -0.06),
    above = layer(1, -0.055);
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.ShadowMaterial({ opacity: 0.24, color: "#1b1c3c" }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = -0.045;
  shade.receiveShadow = true;
  return {
    meshes: [below, above, shade],
    picture,
    /** The ground of stop `a`, with the one of stop `b` laid over it by `mix`. */
    show(a: number, b: number, mix: number, colour: THREE.Color) {
      below.material.map = picture(a);
      above.material.map = picture(b);
      above.material.opacity = mix;
      above.visible = mix > 0.004;
      below.material.color.copy(colour);
      above.material.color.copy(colour);
    },
    dispose() {
      for (const t of pictures) t?.dispose();
      plane.dispose();
    },
  };
}
