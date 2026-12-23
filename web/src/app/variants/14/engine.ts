import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { HEADLINE_METRICS, PERSON, PROJECTS, ROLES, SKILLS } from "../_shared/content";
import { clamp, createDprGovernor, createSound, damp, lerp, rng, smooth, span } from "../_shared/kit";
import { createReflections, warmUp } from "../_shared/three";

const C = {
  lilac: "#cfc6e2",
  cream: "#fbf3e4",
  plum: "#3b2a4a",
  coral: "#ff7f6b",
  mint: "#a9dcc3",
  violet: "#ab98d6",
  sun: "#ffd27d",
};
const HAZE = "#e4daee"; // where the desk meets the backdrop
const COLS = 48,
  ROWS = 27,
  N = COLS * ROWS,
  KEYH = 0.62;
const cx = (c: number) => c - 23.5,
  rz = (r: number) => r - 13;
type Stop = {
  t: [number, number, number];
  az: number;
  el: number;
  w: number;
  h: number;
  lift?: number;
  pull?: number;
  /** what changes on an upright phone, where the scene has a small wide window */
  tall?: Partial<Stop>;
};
const PX = [-18, -13, -8, -3, 2];
/* One camera per project, so five wells in a row never look like the same picture twice. */
const PCAM = [
  [-0.36, 0.76],
  [0.46, 0.62],
  [-0.08, 0.96],
  [0.52, 0.7],
  [-0.52, 0.6],
];
export const STOPS3D: Stop[] = [
  { t: [-16, 0.9, 7], az: -0.12, el: 0.82, w: 10, h: 7.4 },
  { t: [-2, 1, 7.3], az: 0.16, el: 0.52, w: 12.5, h: 5.6, lift: -0.3, pull: -0.3 },
  { t: [10, 2.3, 7.5], az: 0.5, el: 0.3, w: 7.4, h: 6.6, lift: -0.2, pull: -0.4 },
  { t: [17, 2.6, -1], az: -0.32, el: 0.36, w: 11, h: 7.8, lift: 0.4, pull: 0.5 },
  { t: [3.3, 3.2, -1.6], az: 0.3, el: 0.26, w: 12, h: 8.2, lift: -0.2, pull: -0.2 },
  { t: [-11, 2, -1], az: -0.46, el: 0.36, w: 12.5, h: 7, lift: -0.25, pull: -0.2 },
  ...PCAM.map(([az, el], i): Stop => ({
    t: [PX[i], 1.7, -9.1],
    az,
    el,
    w: 6.2,
    h: 6.6,
    lift: -0.4,
    pull: i ? -0.15 : 0.6,
  })),
  { t: [11.5, 0.9, -8], az: 0.08, el: 0.98, w: 16.4, h: 10.4, lift: 0.1, pull: 0.7 },
  {
    t: [26.7, 1.2, -7.4],
    az: 0.24,
    el: 0.46,
    w: 16.4,
    h: 9.8,
    lift: 0.3,
    pull: 1.7,
    tall: { t: [28.6, 0.7, -7], w: 11.5, h: 10.8, pull: 2.7 },
  },
];
export const LAST = STOPS3D.length - 1;

/** A moulded cap: rounded footprint, tapering sides, soft shoulder and a dished top. */
function capGeo(w: number, d: number, h = KEYH, seg = 4) {
  const rings = [
    [0.03, 0, 0.1],
    [0.07, h * 0.45, 0.13],
    [0.12, h - 0.09, 0.2],
    [0.155, h - 0.025, 0.22],
    [0.21, h, 0.2],
    [0.29, h - 0.025, 0.16],
    [0.4, h - 0.05, 0.08],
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
  p.push(0, h - 0.055, 0);
  for (let k = 0; k < per; k++) ix.push(top + k, p.length / 3 - 1, top + ((k + 1) % per));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

type Special = {
  g: THREE.Group;
  x: number;
  z: number;
  w: number;
  d: number;
  kind: "name" | "space" | "metric" | "lid" | "skill" | "enter";
  stop: number;
  n: number;
  char: string;
  press: number;
  vel: number;
  held: boolean;
  y0: number;
};
export type Engine = ReturnType<typeof createEngine>;
export type SwitchKind = 0 | 1 | 2;

export function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    font: string;
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    typed: (ch: string) => void;
    say: (m: string) => void;
    ring: () => void;
  },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(HAZE);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const fog = (scene.fog = new THREE.Fog(HAZE, 20, 60));
  const cam = new THREE.PerspectiveCamera(30, 1, 0.5, 320);
  const refl = createReflections(
    renderer,
    (p) => {
      const r = new RoomEnvironment(renderer);
      const t = p.fromScene(r, 0.04);
      r.dispose();
      return t;
    },
    () => [scene],
  );
  scene.environment = refl.texture;
  const hemi = new THREE.HemisphereLight("#fff6ff", "#957fba", 0.56),
    sun = new THREE.DirectionalLight("#ffeedb", 1.75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -14;
  sc.right = sc.top = 14;
  sc.near = 1;
  sc.far = 60;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(hemi, sun, sun.target);
  const mats: THREE.Material[] = [],
    texs: THREE.Texture[] = [],
    geos: THREE.BufferGeometry[] = [];
  const mat = (color: string, rough = 0.46, extra: THREE.MeshStandardMaterialParameters = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, envMapIntensity: 0.36, ...extra });
    mats.push(m);
    return m;
  };
  const G = <T extends THREE.BufferGeometry>(g: T) => {
    geos.push(g);
    return g;
  };
  const M = {
    cream: mat("#f8eddb"),
    plum: mat(C.plum, 0.5),
    coral: mat(C.coral),
    mint: mat(C.mint),
    violet: mat(C.violet),
    sun: mat(C.sun),
    white: mat("#ffffff"),
    gold: mat("#e8b04e", 0.25, { metalness: 0.85, envMapIntensity: 1.1 }),
    steel: mat("#d9d6e6", 0.22, { metalness: 0.85, envMapIntensity: 1 }),
    desk: mat("#bfb3da", 0.85),
    glass: mat("#8fd9bb", 0.12, {
      transparent: true,
      opacity: 0.38,
      envMapIntensity: 1.2,
      depthWrite: false,
    }),
  };
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0) => {
    const e = new THREE.Mesh(g, m);
    e.position.set(x, y, z);
    e.castShadow = e.receiveShadow = true;
    parent.add(e);
    return e;
  };
  const box = (w: number, h: number, d: number, r = 0.08) =>
    G(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
  const cyl = (r: number, h: number, n = 32, r2 = r) => G(new THREE.CylinderGeometry(r2, r, h, n));

  /* --- text on caps --- */
  const label = (text: string, w: number, d: number, color: string, max = 0.6, lines?: string[]) => {
    const u = Math.min(180, 640 / w),
      cv = document.createElement("canvas");
    cv.width = Math.round(w * u);
    cv.height = Math.round(d * u);
    const c = cv.getContext("2d")!;
    let rows = lines ?? [text],
      size = d * u * max;
    c.font = `800 100px ${o.font}`;
    const wide = (list: string[]) => Math.max(...list.map((r) => c.measureText(r).width)) / 100,
      fits = (list: string[], s: number) => Math.min(s, (cv.width * 0.96) / wide(list));
    if (!lines && text.length > 11 && text.includes(" ")) {
      // two lines, broken at the space that keeps them most alike in length, if that makes the letters larger
      const ws = text.split(" "),
        cut = (n: number) => [ws.slice(0, n).join(" "), ws.slice(n).join(" ")],
        long = (n: number) => Math.max(...cut(n).map((x) => x.length));
      let best = 1;
      for (let n = 2; n < ws.length; n++) if (long(n) < long(best)) best = n;
      const two = ((d * u * 0.9) / 2) * 1.05;
      if (fits(cut(best), two) > fits(rows, size)) {
        rows = cut(best);
        size = two;
      }
    }
    size = fits(rows, size);
    c.font = `800 ${size}px ${o.font}`;
    c.fillStyle = color;
    c.textAlign = "center";
    c.textBaseline = "middle";
    rows.forEach((r, i) =>
      c.fillText(r, cv.width / 2, cv.height / 2 + (i - (rows.length - 1) / 2) * size * 1.02 + size * 0.05),
    );
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    texs.push(t);
    const m = new THREE.MeshBasicMaterial({
      map: t,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    mats.push(m);
    const e = new THREE.Mesh(G(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), m);
    e.renderOrder = 2;
    return e;
  };
  const caps = new Map<string, THREE.BufferGeometry>();
  const cap = (w: number, d: number, h = KEYH) => {
    const k = `${w}|${d}|${h}`;
    if (!caps.has(k)) caps.set(k, G(capGeo(w, d, h, 6)));
    return caps.get(k)!;
  };
  const specials: Special[] = [],
    hits: THREE.Mesh[] = [],
    reserved = new Uint8Array(N);
  const reserve = (x: number, z: number, w: number, d: number) => {
    for (let i = 0; i < N; i++)
      if (Math.abs(cx(i % COLS) - x) < w / 2 && Math.abs(rz((i / COLS) | 0) - z) < d / 2) reserved[i] = 1;
  };
  const key = (
    kind: Special["kind"],
    text: string,
    x: number,
    z: number,
    w: number,
    d: number,
    m: THREE.Material,
    ink: string,
    stop: number,
    n: number,
    h = KEYH,
    hold = true,
    max = 0.6,
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const b = mesh(cap(w, d, h), m, g);
    if (text) {
      const l = label(text, w - 0.6, d - (kind === "skill" ? 0.36 : 0.42), ink, max);
      l.position.y = h - 0.012;
      g.add(l);
    }
    scene.add(g);
    const s: Special = { g, x, z, w, d, kind, stop, n, char: text, press: 0, vel: 0, held: false, y0: 0 };
    b.userData.s = s;
    hits.push(b);
    specials.push(s);
    if (hold) reserve(x, z, w, d);
    return s;
  };

  /* --- a photographer's backdrop: pale at the horizon, deeper lilac above --- */
  const skyG = G(new THREE.SphereGeometry(150, 24, 48)),
    skyC = new Float32Array(skyG.attributes.position.count * 3),
    low = new THREE.Color(HAZE),
    high = new THREE.Color("#a593cf"),
    tint = new THREE.Color();
  for (let i = 0; i < skyC.length / 3; i++) {
    tint.lerpColors(low, high, smooth(span(skyG.attributes.position.getY(i) / 150, 0, 0.42)));
    tint.toArray(skyC, i * 3);
  }
  skyG.setAttribute("color", new THREE.BufferAttribute(skyC, 3));
  const skyM = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  mats.push(skyM);
  const sky = new THREE.Mesh(skyG, skyM);
  sky.frustumCulled = false;
  sky.renderOrder = -1; // painted first, so that it can never cover something farther away than itself
  scene.add(sky);

  /* --- desk, case, plate --- */
  const desk = mesh(G(new THREE.PlaneGeometry(260, 260).rotateX(-Math.PI / 2)), M.desk, scene, 0, -1.35, 0);
  desk.castShadow = false;
  mesh(box(50.4, 1.2, 29.4, 0.55), M.cream, scene, 0, -0.72, 0);
  const plate = mat("#54406a", 0.6, { emissive: C.coral, emissiveIntensity: 0.12 });
  mesh(box(48.5, 0.2, 27.5, 0.08), plate, scene, 0, -0.08, 0).castShadow = false;

  /* --- stations --- */
  [..."UDAY"].forEach((ch, i) =>
    key(
      "name",
      ch,
      -19 + i * 2,
      5.5,
      2,
      2,
      [M.coral, M.cream, M.mint, M.plum][i],
      i === 3 ? C.cream : C.plum,
      0,
      i,
      0.95,
      true,
      0.95,
    ),
  );
  const nameRows: [string, number, number][] = [
      ["PRATAP", 5, 20],
      ["SINGH", 5, 21],
      ["PARIHAR", 4, 22],
    ],
    nameCell = new Map<number, [string, number, number]>();
  nameRows.forEach(([w, c0, r], k) => [...w].forEach((ch, i) => nameCell.set(r * COLS + c0 + i, [ch, k, i])));
  key("space", "", -3, 7.5, 9, 2, M.violet, C.plum, 1, 0, 0.8);
  HEADLINE_METRICS.slice(0, 5).forEach((m, i) =>
    key(
      "metric",
      m.value,
      -6.4 + i * 1.7,
      7.5,
      1.6,
      1.4,
      [M.coral, M.cream, M.mint, M.sun, M.plum][i],
      i === 4 ? C.cream : C.plum,
      1,
      i,
      0.62,
      false,
      0.8,
    ),
  );
  const knob = new THREE.Group();
  knob.position.set(3, 0.1, 7.5);
  scene.add(knob);
  reserve(3, 7.5, 2, 2);
  const kb = mesh(cyl(0.94, 1, 48, 0.84), M.plum, knob, 0, 0.5, 0);
  kb.userData.knob = true;
  hits.push(kb);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    mesh(box(0.07, 0.8, 0.09, 0.03), M.plum, knob, Math.cos(a) * 0.91, 0.45, Math.sin(a) * 0.91);
  }
  mesh(cyl(0.68, 0.05, 40), M.violet, knob, 0, 1.01, 0);
  mesh(box(0.12, 0.08, 0.5, 0.03), M.coral, knob, 0, 1.06, -0.36);

  // the switch, opened up
  const sw = new THREE.Group();
  sw.position.set(10, 0.1, 7.5);
  scene.add(sw);
  reserve(10, 7.5, 5, 5);
  mesh(box(4.6, 0.22, 4.6, 0.1), M.cream, sw, 0, 0.06, 0);
  mesh(box(2.9, 0.9, 2.9, 0.18), M.plum, sw, 0, 0.6, 0);
  mesh(box(3.2, 0.16, 3.2, 0.07), M.plum, sw, 0, 1.08, 0);
  mesh(cyl(0.55, 0.3, 28), M.violet, sw, 0, 1.22, 0);
  for (const x of [-0.7, 0.8]) mesh(box(0.2, 1, 0.07, 0.03), M.gold, sw, x, 1.3, -1.05);
  const leaf = mesh(box(0.9, 0.9, 0.06, 0.02), M.gold, sw, 0.05, 1.55, -0.9);
  const helix = new THREE.CatmullRomCurve3(
    Array.from(
      { length: 85 },
      (_, i) =>
        new THREE.Vector3(
          Math.cos((i / 84) * Math.PI * 14) * 0.42,
          (i / 84) * 1.7,
          Math.sin((i / 84) * Math.PI * 14) * 0.42,
        ),
    ),
  );
  const spring = mesh(G(new THREE.TubeGeometry(helix, 190, 0.052, 8)), M.steel, sw, 0, 1.3, 0);
  const stemM = mat(C.coral, 0.35),
    stem = new THREE.Group();
  sw.add(stem);
  mesh(box(1.25, 0.8, 1.05, 0.14), stemM, stem, 0, 0.3, 0);
  mesh(box(0.7, 0.75, 0.2, 0.05), stemM, stem, 0, 0.95, 0);
  mesh(box(0.2, 0.75, 0.7, 0.05), stemM, stem, 0, 0.95, 0);
  mesh(box(0.28, 0.5, 0.3, 0.06), stemM, stem, 0, 0.1, -0.6);
  const lidTop = new THREE.Group();
  sw.add(lidTop);
  const gm = mesh(box(2.8, 0.85, 2.8, 0.2), M.glass, lidTop, 0, 0, 0);
  gm.castShadow = false;
  for (const [x, z, w, d] of [
    [0, 1.33, 2.8, 0.14],
    [0, -1.33, 2.8, 0.14],
    [1.33, 0, 0.14, 2.8],
    [-1.33, 0, 0.14, 2.8],
  ])
    mesh(box(w, 0.12, d, 0.05), M.mint, lidTop, x, -0.42, z);
  const swCap = mesh(cap(3, 3, 1.5), M.cream, sw);
  const swL = label("Click", 2.2, 1.6, C.plum, 0.5);
  swL.position.y = 1.49;
  swCap.add(swL);
  swCap.userData.sw = true;
  hits.push(swCap);
  gm.userData.sw = true;
  hits.push(gm);

  // three builds made of loose caps
  const col = new THREE.Color(),
    mx = new THREE.Matrix4(),
    R = rng(14),
    vox: {
      at: [number, number, number, string][];
      x: number;
      m: THREE.InstancedMesh;
      r: number;
      kick: number;
    }[] = [];
  const city: [number, number, number, string][] = [],
    chart: typeof city = [],
    ship: typeof city = [];
  const tall: Record<string, [number, string]> = {
    "1,1": [7, C.coral],
    "3,2": [5, C.mint],
    "6,1": [8, C.sun],
    "8,2": [6, C.violet],
  };
  // a rooftop sign with a city's name on each of the four towers
  const signs = (ROLES.find((r) => r.id === "akin")?.cities ?? []).slice(0, 4).map((name) => {
      const g = new THREE.Group();
      mesh(box(2.3, 0.78, 0.2, 0.1), M.plum, g, 0, 0.72, 0);
      for (const x of [-0.3, 0.3]) mesh(box(0.1, 0.5, 0.1, 0.03), M.steel, g, x, 0.2, 0);
      const l = label(name, 2, 0.62, C.cream, 0.82);
      l.rotation.x = Math.PI / 2;
      l.position.set(0, 0.72, 0.106);
      g.add(l);
      scene.add(g);
      return g;
    }),
    roofs: number[] = [];
  for (let x = 0; x < 10; x++)
    for (let z = 0; z < 4; z++) {
      const t = tall[`${x},${z}`],
        h = t ? t[0] : 1 + ((R() * (z < 2 ? 4 : 2.4)) | 0);
      if (!t && R() < 0.14) continue;
      if (t) roofs.push(city.length + h - 1);
      for (let y = 0; y < h; y++)
        city.push([
          x - 4.5,
          y,
          z - 1.5,
          t ? (y % 2 && y < h - 1 ? C.cream : t[1]) : y === h - 1 && R() < 0.4 ? C.violet : C.cream,
        ]);
    }
  [1, 2, 2, 4, 3, 5, 7].forEach((h, i) => {
    for (let y = 0; y < h; y++)
      for (let z = 0; z < 2; z++)
        chart.push([(i - 3) * 1.35, y, z - 0.5, i === 6 ? C.coral : [C.mint, C.violet, C.sun][i % 3]]);
  });
  for (let z = 0; z < 3; z++) {
    for (let x = -3; x <= 3; x++) ship.push([x, 0, z - 1, C.coral]);
    for (let x = -4; x <= (z === 1 ? 5 : 4); x++) ship.push([x, 1, z - 1, C.plum]);
    for (let x = -1; x <= 3; x++)
      for (let y = 2; y < 3 + ((x * 7 + z * 5 + 20) % 3); y++)
        ship.push([x, y, z - 1, [C.mint, C.sun, C.violet, C.cream][(x * 3 + z + y * 2 + 9) % 4]]);
    for (let y = 2; y < 5; y++) ship.push([-3, y, z - 1, C.cream]);
  }
  ship.push([-3, 5, 0, C.coral], [-3, 6, 0, C.coral], [5, 2, 0, C.cream]);
  const cap1 = G(capGeo(1, 1, KEYH, 3)),
    vm = mat("#ffffff");
  const sunk = new Int8Array(N).fill(-1),
    decks: THREE.Mesh[] = [];
  (
    [
      [city, 17],
      [chart, 3.5],
      [ship, -11],
    ] as const
  ).forEach(([at, x], q) => {
    for (let i = 0; i < N; i++)
      if (Math.abs(cx(i % COLS) - x) < 6 && Math.abs(rz((i / COLS) | 0) + 1) < 2.5) sunk[i] = q;
    decks.push(mesh(box(11.8, 0.34, 4.8, 0.16), M.violet, scene, x, 0.12, -1));
    const m = new THREE.InstancedMesh(cap1, vm, at.length);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    at.forEach((v, i) => m.setColorAt(i, col.set(v[3])));
    scene.add(m);
    vox.push({ at: [...at], x, m, r: 0, kick: 99 });
  });

  // the chart is part of a chat answer: a speech bubble behind it, with three dots that never stop typing
  const bubble = new THREE.Group();
  scene.add(bubble);
  const talk = new THREE.Shape();
  talk
    .moveTo(-4.4, 1.7)
    .lineTo(4.5, 1.7)
    .absarc(4.5, 2.6, 0.9, -Math.PI / 2, 0, false);
  talk.lineTo(5.4, 6.2).absarc(4.5, 6.2, 0.9, 0, Math.PI / 2, false);
  talk.lineTo(-4.5, 7.1).absarc(-4.5, 6.2, 0.9, Math.PI / 2, Math.PI, false);
  talk.lineTo(-5.4, 1.7).lineTo(-5.9, 0.5).quadraticCurveTo(-5.2, 0.7, -4.4, 1.7);
  const slab = { depth: 0.2, bevelSize: 0.1, bevelThickness: 0.1, bevelSegments: 4, curveSegments: 14 };
  mesh(G(new THREE.ExtrudeGeometry(talk, slab)), M.plum, bubble, 0, 0, -0.2);
  for (let y = 0; y < 4; y++) mesh(box(9.4, 0.05, 0.05, 0.02), M.violet, bubble, 0, 2.3 + y * 0.95, 0.12);
  const dots = [0, 1, 2].map((i) =>
    mesh(G(new THREE.SphereGeometry(0.21, 20, 14)), M.cream, bubble, -4.4 + i * 0.62, 6.2, 0.22),
  );

  // the ship floats on a sea of mint caps, and its funnel smokes
  const sea = new THREE.InstancedMesh(cap1, vm, 60);
  sea.castShadow = sea.receiveShadow = true;
  sea.frustumCulled = false;
  for (let i = 0; i < 60; i++)
    sea.setColorAt(i, col.set((i * 7) % 11 === 0 ? "#e4f6ec" : i % 3 ? C.mint : "#94cfb3"));
  scene.add(sea);
  const steam = mat("#ffffff", 1, { emissive: C.lilac, emissiveIntensity: 0.45 });
  const puffs = Array.from({ length: 5 }, () => mesh(G(new THREE.IcosahedronGeometry(0.5, 3)), steam, scene));

  // five macro keys, each with a small machine in its well
  type Mech = (dt: number, t: number, sp: number) => void;
  const mechs: Mech[] = [],
    boost = [0, 0, 0, 0, 0],
    opened = [0, 0, 0, 0, 0];
  const gear = (r: number, n: number, m: THREE.Material, p: THREE.Object3D, x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.5, z);
    p.add(g);
    mesh(cyl(r, 0.3, 40), m, g);
    mesh(cyl(r * 0.3, 0.42, 20), M.cream, g);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        t = mesh(box(0.24, 0.28, 0.22, 0.05), m, g, Math.cos(a) * (r + 0.07), 0, Math.sin(a) * (r + 0.07));
      t.rotation.y = -a;
    }
    return g;
  };
  PROJECTS.forEach((p, i) => {
    const w = new THREE.Group();
    w.position.set(PX[i], 0.05, -9);
    scene.add(w);
    reserve(PX[i], -9, 4, 4);
    mesh(box(3.9, 0.14, 3.9, 0.06), M.plum, w, 0, 0.05, 0);
    const wall = [M.mint, M.coral, M.sun, M.violet, M.mint][i];
    for (const [x, z, a, b] of [
      [0, 1.82, 3.9, 0.26],
      [0, -1.82, 3.9, 0.26],
      [1.82, 0, 0.26, 3.9],
      [-1.82, 0, 0.26, 3.9],
    ])
      mesh(box(a, 0.75, b, 0.12), wall, w, x, 0.4, z);
    if (i === 0) {
      const a = gear(0.78, 14, M.coral, w, -0.62, 0.35),
        b = gear(0.5, 9, M.sun, w, 0.72, 0.1),
        c = gear(0.4, 7, M.cream, w, 0.55, -0.98);
      mechs.push((dt, t, s) => {
        a.rotation.y += dt * s;
        b.rotation.y -= dt * s * 1.56;
        c.rotation.y += dt * s * 1.95;
      });
    } else if (i === 1) {
      const L = mesh(box(1, 0.7, 1.5, 0.15), M.cream, w, -1, 0.5, 0),
        Rr = mesh(box(1, 0.7, 1.5, 0.15), M.mint, w, 1, 0.5, 0);
      for (const z of [-0.45, 0, 0.45]) {
        mesh(G(new THREE.CylinderGeometry(0.09, 0.09, 0.6, 14).rotateZ(Math.PI / 2)), M.gold, L, 0.7, 0, z);
      }
      const lm2 = mat("#f1e4c6", 0.4, { emissive: "#ff9a3d", emissiveIntensity: 0 });
      mesh(G(new THREE.SphereGeometry(0.17, 18, 12)), lm2, Rr, 0.1, 0.4, 0);
      mechs.push((_, t, s) => {
        const k = smooth(0.5 + 0.7 * Math.sin(t * 1.2 * s));
        lm2.emissiveIntensity = k > 0.97 ? 1.5 : 0; // lit while the two halves are connected
        L.position.x = lerp(-1.1, -0.62, k);
        Rr.position.x = lerp(1.1, 0.52, k);
      });
    } else if (i === 2) {
      mesh(box(3.3, 0.3, 1.5, 0.14), M.violet, w, 0, 0.32, 0);
      const ps = Array.from({ length: 5 }, (_, k) => {
        const q = mesh(box(0.46, 0.44, 0.6, 0.07), [M.coral, M.cream, M.mint][k % 3], w, 0, 0.7, 0);
        mesh(box(0.1, 0.46, 0.62, 0.02), M.plum, q);
        return q;
      });
      const stamp = mesh(cyl(0.34, 0.34, 28), M.coral, w, 0, 1.4, 0);
      mechs.push((_, t, s) => {
        ps.forEach((q, k) => {
          const u = (t * 0.28 * s + k / 5) % 1;
          q.position.x = lerp(-1.5, 1.5, u);
          q.scale.setScalar(smooth(Math.min(u, 1 - u) * 9));
        });
        const c = (t * 0.28 * s * 5) % 1;
        stamp.position.y = 1.02 + 0.64 * Math.abs(Math.sin(c * Math.PI)) * opened[2]; // stays inside a closed key
      });
    } else if (i === 3) {
      const im = new THREE.InstancedMesh(box(0.26, 0.2, 0.42, 0.05), vm, 50);
      im.castShadow = true;
      w.add(im);
      mechs.push((_, t, s) => {
        for (let k = 0; k < 50; k++) {
          const x = k % 10,
            z = (k / 10) | 0,
            h = Math.pow(Math.max(0, Math.sin(x * 0.55 + z * 0.4 - t * 2.4 * s)), 4);
          im.setMatrixAt(k, mx.makeTranslation((x - 4.5) * 0.33, 0.28 + h * 0.42, (z - 2) * 0.6));
          im.setColorAt(k, col.set(h > 0.35 ? C.coral : C.cream));
        }
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      });
    } else {
      const row = (z: number, m: THREE.Material) =>
        Array.from({ length: 5 }, (_, k) => {
          if (k < 4) mesh(box(0.34, 0.1, 0.12, 0.04), M.steel, w, (k - 1.5) * 0.66, 0.42, z);
          return mesh(box(0.5, 0.42, 0.8, 0.1), m, w, (k - 2) * 0.66, 0.42, z);
        });
      const a = row(-0.7, M.coral),
        b = row(0.7, M.mint);
      mechs.push((_, t, s) => {
        const n = Math.floor(t * 1.6 * s);
        a.forEach((q, k) => {
          q.position.y = 0.42 + (k === n % 5 ? 0.4 * Math.sin(((t * 1.6 * s) % 1) * Math.PI) : 0);
        });
        b.forEach((q, k) => {
          q.position.y = 0.42 + (k === (n + 4) % 5 ? 0.4 * Math.sin(((t * 1.6 * s) % 1) * Math.PI) : 0);
        });
      });
    }
    key(
      "lid",
      p.short,
      PX[i],
      -9,
      3.8,
      3,
      [M.cream, M.mint, M.coral, M.cream, M.plum][i],
      i === 4 ? C.cream : C.plum,
      6 + i,
      i,
      0.8,
      false,
      0.42,
    );
  });
  const SM = [M.coral, M.cream, M.mint, M.violet, M.sun];
  SKILLS.forEach((g, c) =>
    g.items.forEach((it, r) =>
      key("skill", it, 5.5 + c * 3, -12 + r, 3, 1, SM[c], C.plum, 11, c * 10 + r, KEYH, true, 0.62),
    ),
  );
  const enter = key("enter", "", 21, -8.5, 4, 3, M.coral, C.plum, 12, 0, 0.95);
  const el = label("Enter", 3, 1.3, C.plum, 0.72);
  el.position.set(-0.1, 0.94, -0.5);
  enter.g.add(el);
  const ar = new THREE.Group();
  ar.position.set(0, 0.9, 0.55);
  enter.g.add(ar);
  mesh(box(1.5, 0.09, 0.17, 0.04), M.plum, ar);
  mesh(box(0.17, 0.09, 0.62, 0.04), M.plum, ar, 0.68, 0, -0.24);
  for (const s of [1, -1]) {
    const a = mesh(box(0.55, 0.09, 0.17, 0.04), M.plum, ar, -0.55, 0, s * 0.17);
    a.rotation.y = s * -0.75;
  }

  // the computer at the end of the cable: a swivelling screen on a base, with the socket in front
  const pc = new THREE.Group();
  pc.position.set(30.2, -1.35, -10.4);
  scene.add(pc);
  const plugs = (m: THREE.Mesh) => {
    m.userData.plug = true;
    hits.push(m);
    return m;
  };
  plugs(mesh(box(5.6, 1.4, 4.2, 0.35), M.mint, pc, 0, 0.7, 0));
  mesh(box(1.7, 1, 0.16, 0.06), M.plum, pc, 0, 0.7, 2.06);
  for (let i = 0; i < 4; i++) mesh(box(0.09, 0.62, 0.1, 0.03), M.plum, pc, 1.5 + i * 0.26, 0.7, 2.08);
  const lampM = mat("#ffd9a0", 0.4, { emissive: "#ff8a3c", emissiveIntensity: 0 });
  mesh(G(new THREE.SphereGeometry(0.15, 18, 12)), lampM, pc, -1.9, 0.7, 2.08);
  mesh(cyl(1.1, 0.5, 36), M.plum, pc, 0, 1.55, 0);
  const head = new THREE.Group();
  head.position.set(0, 1.75, 0);
  head.rotation.set(-0.1, 0.24, 0);
  pc.add(head);
  plugs(mesh(box(6.6, 5, 2.4, 0.5), M.cream, head, 0, 2.5, 0.4));
  mesh(box(4.8, 3.9, 1.6, 0.5), M.cream, head, 0, 2.4, -1.3);
  mesh(box(5.7, 3.9, 0.2, 0.09), M.plum, head, 0, 2.75, 1.58);
  mesh(box(1.1, 0.16, 0.12, 0.05), M.coral, head, 2.2, 0.42, 1.62);
  for (let i = 0; i < 5; i++) mesh(box(0.12, 0.12, 1.3, 0.04), M.violet, head, -1.2 + i * 0.6, 5, 0.3);
  const cv = document.createElement("canvas");
  cv.width = 800;
  cv.height = 520;
  const sx = cv.getContext("2d")!,
    screenT = new THREE.CanvasTexture(cv);
  screenT.colorSpace = THREE.SRGBColorSpace;
  screenT.anisotropy = 8;
  texs.push(screenT);
  const screenM = new THREE.MeshBasicMaterial({ map: screenT });
  mats.push(screenM);
  const screen = new THREE.Mesh(G(new THREE.PlaneGeometry(5.2, 3.38)), screenM);
  screen.position.set(0, 2.75, 1.69);
  head.add(screen);
  /** Asleep until it is plugged in; then it shows the address and whatever the visitor types. */
  const drawScreen = (on: boolean, line: string) => {
    const ink = on ? C.plum : "#8f7bb0";
    sx.fillStyle = on ? C.mint : "#2b1d38";
    sx.fillRect(0, 0, 800, 520);
    sx.strokeStyle = sx.fillStyle = ink;
    sx.lineWidth = 16;
    sx.lineCap = "round";
    for (const x of [320, 480]) {
      sx.beginPath();
      if (on) sx.ellipse(x, 120, 15, 24, 0, 0, 7);
      else sx.arc(x, 105, 26, 0.35, Math.PI - 0.35);
      if (on) sx.fill();
      else sx.stroke();
    }
    sx.beginPath();
    if (on) sx.arc(400, 140, 52, 0.45, Math.PI - 0.45);
    else sx.arc(400, 180, 12, 0, 7);
    sx.stroke();
    sx.textAlign = "center";
    sx.textBaseline = "middle";
    const write = (text: string, y: number, size: number) => {
      sx.font = `800 ${size}px ${o.font}`;
      sx.font = `800 ${Math.min(size, (size * 720) / sx.measureText(text).width)}px ${o.font}`;
      sx.fillText(text, 400, y);
    };
    if (on) {
      write(PERSON.email, 285, 84);
      sx.fillRect(40, 372, 720, 6);
      write(line ? `${line}_` : "Now type something", 442, 62);
    } else write("Plug me in", 350, 92);
    screenT.needsUpdate = true;
  };
  drawScreen(false, "");

  // cable and plug
  const pts = [
    [24.4, -0.7, -0.6],
    [26.2, -0.85, -0.6],
    [27.1, -0.95, 1.5],
    [29, -0.95, 3],
    [31.4, -0.95, 2.6],
    [31.7, -0.9, 0.7],
    [30.3, -0.68, -0.8],
    [30.2, -0.65, -2.1],
    [30.2, -0.65, -3.4],
  ].map((p) => new THREE.Vector3(...(p as [number, number, number])));
  mesh(G(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 110, 0.34, 14)), M.coral, scene);
  const plug = new THREE.Group(),
    lying = (r: number, h: number, n: number) => cyl(r, h, n).rotateX(Math.PI / 2);
  scene.add(plug);
  plugs(mesh(box(1.7, 1.2, 2.2, 0.3), M.violet, plug));
  mesh(box(1.1, 0.6, 1.2, 0.08), M.steel, plug, 0, 0, -1.5);
  for (const z of [0.2, 0.5, 0.8]) mesh(box(1.78, 0.5, 0.12, 0.05), M.plum, plug, 0, 0, z);
  mesh(lying(0.5, 0.6, 24), M.plum, plug, 0, 0, 1.3);
  mesh(lying(0.335, 2.6, 14), M.coral, plug, 0, 0, 2.4);
  let plugged = false,
    plugK = 0;

  /* --- the field of keys --- */
  const LEG = ["1234567890-=", "QWERTYUIOP[]", "ASDFGHJKL;'#", "ZXCVBNM,./<>"],
    chars = [...new Set(LEG.join(""))];
  const at = document.createElement("canvas");
  at.width = at.height = 1024;
  const ac = at.getContext("2d")!;
  ac.fillStyle = "#fff";
  ac.textAlign = "center";
  ac.textBaseline = "middle";
  ac.font = `800 88px ${o.font}`;
  chars.forEach((ch, i) => ac.fillText(ch, (i % 8) * 128 + 64, ((i / 8) | 0) * 128 + 68));
  const atlas = new THREE.CanvasTexture(at);
  atlas.anisotropy = 8;
  texs.push(atlas);
  const field = new THREE.InstancedMesh(cap1, vm, N);
  field.castShadow = field.receiveShadow = true;
  field.frustumCulled = false;
  const cell = new Float32Array(N * 2),
    glyph: string[] = [];
  const lm = new THREE.MeshBasicMaterial({
    map: atlas,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  mats.push(lm);
  lm.onBeforeCompile = (s) => {
    s.vertexShader =
      "attribute vec2 aCell;\n" +
      s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vMapUv = (uv + aCell) / 8.0;");
  };
  const lg = G(new THREE.PlaneGeometry(0.56, 0.56).rotateX(-Math.PI / 2).translate(0, KEYH - 0.012, 0));
  lg.setAttribute("aCell", new THREE.InstancedBufferAttribute(cell, 2));
  const legends = new THREE.InstancedMesh(lg, lm, N);
  legends.instanceMatrix = field.instanceMatrix;
  legends.frustumCulled = false;
  legends.renderOrder = 2;
  const stems = new THREE.InstancedMesh(
    G(new THREE.BoxGeometry(0.42, 1, 0.42).translate(0, 0.5, 0)),
    M.violet,
    N,
  );
  stems.frustumCulled = false;
  stems.receiveShadow = true;
  const hill = new Float32Array(N),
    press = new Float32Array(N),
    pvel = new Float32Array(N),
    held = new Uint8Array(N),
    yy = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const c = i % COLS,
      r = (i / COLS) | 0,
      nm = nameCell.get(i),
      q = R(),
      patch = Math.sin(c * 0.26 + r * 0.31) + Math.sin(r * 0.47 - c * 0.17 + 1);
    // broad fields of one colour, like a well-chosen keycap set, and only now and then a stray accent
    const color = nm
      ? [C.violet, C.sun, C.cream][nm[1]]
      : q < 0.025
        ? C.coral
        : q < 0.045
          ? C.plum
          : patch > 1.05
            ? C.mint
            : patch < -0.95
              ? C.violet
              : C.cream;
    glyph[i] = nm ? nm[0] : LEG[r % 4][(c + (r >> 2) * 5) % 12];
    const g = chars.indexOf(glyph[i]);
    cell[i * 2] = g % 8;
    cell[i * 2 + 1] = 7 - ((g / 8) | 0);
    field.setColorAt(i, col.set(color));
    legends.setColorAt(i, col.set(color === C.plum ? C.cream : C.plum));
    hill[i] = 0.5 + 0.5 * Math.sin(c * 0.45 + r * 0.2) * Math.cos(r * 0.55 - c * 0.13);
  }
  (field.instanceMatrix.array as Float32Array).fill(0);
  (stems.instanceMatrix.array as Float32Array).fill(0); // cells under the big keys stay empty
  scene.add(field, legends, stems);

  /* --- state --- */
  let kind: SwitchKind = 1,
    wave = -1,
    hue = 0.02,
    hueT = 0.02,
    knobA = 0,
    swP = 0,
    swV = 0,
    swHold = false,
    typedBuf = "",
    line = "",
    calm = o.reduced ? 0 : 1,
    W = 1,
    H = 1,
    free = { x: 0, y: 0, fw: 1, fh: 1 },
    sway = 0,
    lastStep = 0,
    shift = -1,
    stops = STOPS3D;
  const focus = new THREE.Vector3(),
    look = new THREE.Vector3(),
    ray = new THREE.Raycaster(),
    ptr = new THREE.Vector2(),
    hitP = new THREE.Vector3(),
    planeY = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6);
  const grab = { i: -1, x: 0, y: 0, z: 0, v: 0, on: false };
  const click = (down = true, pitch = 1) => {
    const f = [180, 260, 420][kind] * pitch;
    o.sound.noise({
      dur: down ? 0.035 : 0.022,
      freq: [900, 1900, 3600][kind] * pitch,
      q: 1.4,
      gain: down ? 0.5 : 0.22,
    });
    o.sound.tone(f, { dur: 0.05, type: "triangle", gain: down ? 0.22 : 0.08, to: f * 0.6 });
  };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(W, H, false);
    },
    { min: 0.7, max: 1.75 },
  );
  const resize = (force = false) => {
    const w = innerWidth,
      touch = matchMedia("(pointer: coarse)").matches,
      h = canvas.clientHeight || innerHeight;
    if (!force && touch && w === W && Math.abs(h - H) < 120) return;
    W = w;
    H = h;
    renderer.setPixelRatio(gov.dpr);
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    const portrait = W / H < 0.85;
    free = portrait
      ? W < 600
        ? { x: 0, y: 0.19, fw: 0.94, fh: 0.36 }
        : { x: 0, y: 0.13, fw: 0.94, fh: 0.52 } // an upright tablet: the card is short, the scene gets the rest
      : H < 520
        ? { x: -0.23, y: -0.03, fw: 0.5, fh: 0.8 }
        : { x: -0.18, y: -0.01, fw: 0.6, fh: 0.8 };
    stops = STOPS3D.map((s) => (portrait && s.tall ? { ...s, ...s.tall } : s));
    shift = -1;
  };
  const near = (ch: string) => {
    let b = -1,
      bd = 1e9;
    for (let i = 0; i < N; i++)
      if (!reserved[i] && glyph[i] === ch) {
        const d = (cx(i % COLS) - focus.x) ** 2 + (rz((i / COLS) | 0) - focus.z - 1) ** 2;
        if (d < bd) {
          bd = d;
          b = i;
        }
      }
    return b;
  };
  const doWave = () => {
    wave = 0;
    o.sound.tone(262, { dur: 0.7, gain: 0.15 });
    o.sound.tone(330, { dur: 0.7, gain: 0.15, delay: 0.12 });
    o.sound.tone(392, { dur: 0.9, gain: 0.15, delay: 0.24 });
    o.say("Stadium wave!");
  };
  const type = (ch: string) => {
    o.typed(ch);
    line = (line + ch).slice(-14);
    if (plugged) drawScreen(true, line);
    typedBuf = (typedBuf + ch).slice(-4);
    if (typedBuf === "UDAY") {
      typedBuf = "";
      doWave();
    }
  };
  const hit = (s: Special) => {
    // the number caps rest on the space bar: they cannot go down, so they hop
    s.vel = s.kind === "metric" ? 9 : -7;
    click(true, s.kind === "space" || s.kind === "enter" ? 0.6 : 1);
    setTimeout(() => click(false), 90);
    if (s.kind === "lid") boost[s.n] = 2.5;
    if (s.kind === "enter") {
      o.ring();
      wave = 0;
    }
    if (s.kind === "space")
      specials.forEach((m) => {
        if (m.kind === "metric") m.vel = 6 + m.n * 0.6;
      });
    if (s.kind === "name") type(s.char);
    if (s.kind === "skill") o.say(s.char);
  };
  const setPlug = () => {
    plugged = !plugged;
    line = "";
    drawScreen(plugged, line);
    o.sound.noise({ dur: 0.12, freq: 500, gain: 0.5 });
    if (plugged) {
      wave = 0;
      o.say("Plugged in");
    } else o.say("Unplugged");
  };
  const poke = (i: number) => {
    if (i === 0) doWave();
    else if (i === 1) hit(specials.find((s) => s.kind === "space")!);
    else if (i === 2) {
      swV = -9;
      click();
      setTimeout(() => click(false), 140);
    } else if (i <= 5) {
      const v = vox[i - 3];
      v.kick = 0;
      if (i === 5) {
        o.sound.tone(110, { dur: 0.9, type: "sawtooth", gain: 0.12 });
        o.sound.tone(138, { dur: 0.9, type: "sawtooth", gain: 0.1 });
      } else
        for (let k = 0; k < 6; k++)
          o.sound.tone(330 * Math.pow(2, k / 6), { dur: 0.12, delay: k * 0.06, gain: 0.12 });
    } else if (i <= 10) hit(specials.find((s) => s.kind === "lid" && s.n === i - 6)!);
    else if (i === 11) {
      specials.forEach((s) => {
        if (s.kind === "skill")
          setTimeout(
            () => {
              s.vel = -6;
            },
            ((s.n / 10) | 0) * 90 + (s.n % 10) * 45,
          );
      });
      for (let k = 0; k < 9; k++) setTimeout(() => click(true, 0.8 + k * 0.07), k * 60);
    } else setPlug();
  };

  /* --- pointer --- */
  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
  };
  const pick = () => {
    const h = ray.intersectObjects(hits, false)[0];
    if (h)
      return { u: h.object.userData as { s?: Special; knob?: boolean; sw?: boolean; plug?: boolean }, i: -1 };
    if (!ray.ray.intersectPlane(planeY, hitP)) return null;
    const c = Math.round(hitP.x + 23.5),
      r = Math.round(hitP.z + 13);
    return c >= 0 && c < COLS && r >= 0 && r < ROWS && !reserved[r * COLS + c]
      ? { u: {} as { s?: Special; knob?: boolean; sw?: boolean; plug?: boolean }, i: r * COLS + c }
      : null;
  };
  let drag: {
      id: number;
      x: number;
      y: number;
      lx: number;
      got: ReturnType<typeof pick>;
      mode: "" | "knob" | "cap";
    } | null = null,
    hover = -1;
  const down = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) up(e); // its end was lost, for example to a context menu
    if (drag || e.button) return;
    aim(e);
    const got = pick();
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lx: e.clientX,
      got,
      mode: got?.u.knob ? "knob" : "",
    };
    if (!got) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* gone already */
    }
    if (e.pointerType === "touch") return;
    act(got);
    if (got.i >= 0) held[got.i] = 1;
    if (got.u.s) got.u.s.held = true;
    if (got.u.sw) swHold = true;
  };
  const act = (g: NonNullable<ReturnType<typeof pick>>) => {
    if (g.u.s) hit(g.u.s);
    else if (g.u.sw) poke(2);
    else if (g.u.plug) setPlug();
    else if (g.i >= 0) {
      pvel[g.i] = -8;
      click();
      type(glyph[g.i]);
    }
  };
  const move = (e: PointerEvent) => {
    if (!drag) {
      if (e.pointerType === "mouse") {
        aim(e);
        const p = pick();
        canvas.style.cursor = p ? (p.u.knob || p.i >= 0 ? "grab" : "pointer") : "";
        hover = p?.i ?? -1;
      }
      return;
    }
    if (e.pointerId !== drag.id) return;
    if (e.pointerType === "mouse" && !e.buttons) return up(e);
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    // a finger that goes up or down is scrolling the page, not pulling a cap
    const scrolls = e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx);
    if (drag.mode === "knob") {
      turn((e.clientX - drag.lx) * 0.012);
      drag.lx = e.clientX;
      return;
    }
    if (!drag.mode && drag.got && drag.got.i >= 0 && Math.hypot(dx, dy) > 12 && !scrolls) {
      drag.mode = "cap";
      grab.i = drag.got.i;
      grab.on = true;
      grab.x = grab.y = grab.z = 0;
      held[grab.i] = 0;
      o.sound.tone(300, { dur: 0.12, to: 700, gain: 0.2 });
    }
    if (drag.mode === "cap") {
      aim(e);
      planeY.constant = -2.4;
      if (ray.ray.intersectPlane(planeY, hitP)) {
        grab.x = clamp(hitP.x - cx(grab.i % COLS), -14, 14);
        grab.z = clamp(hitP.z - rz((grab.i / COLS) | 0), -10, 10);
      }
      planeY.constant = -0.6;
    }
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (
      e.type === "pointerup" &&
      e.pointerType === "touch" &&
      !drag.mode &&
      drag.got &&
      Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 12
    )
      act(drag.got);
    if (drag.got && drag.got.i >= 0) {
      held[drag.got.i] = 0;
      if (!drag.mode && e.pointerType !== "touch") click(false);
    }
    if (drag.got?.u.s) drag.got.u.s.held = false;
    swHold = false;
    grab.on = false;
    drag = null;
  };
  const turn = (d: number) => {
    const a = Math.round(knobA * 3);
    knobA += d;
    hueT += d * 0.12;
    if (Math.round(knobA * 3) !== a) o.sound.noise({ dur: 0.012, freq: 4200, gain: 0.3 });
  };
  const leave = () => {
    hover = -1;
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);
  canvas.addEventListener("pointerleave", leave);
  const rs = () => resize();
  addEventListener("resize", rs);
  resize(true);

  /** How high the stadium wave lifts whatever stands at x. */
  const wv = (x: number) => {
    if (wave < 0) return 0;
    const q = ((x + 24) / 48) * 2.2 - wave * 1.35 + 0.3;
    return Math.exp(-q * q * 34) * 2.1;
  };
  /** The sea around the ship, and the smoke: slow while it rests, thick after the horn. */
  const sail = (r: number, kick: number, t: number) => {
    sea.visible = r > 0.002;
    const swell = 0.13 * calm + 0.3 * Math.exp(-kick * 1.4);
    for (let i = 0; i < 60 && sea.visible; i++) {
      const x = (i % 12) - 5.5,
        z = ((i / 12) | 0) - 2;
      const y = Math.sin(x * 0.8 + z * 0.9 - t * 1.5) * swell;
      sea.setMatrixAt(i, mx.makeTranslation(-11 + x, lerp(-0.9, 0.16, r) + y, -1 + z));
    }
    sea.instanceMatrix.needsUpdate = sea.visible;
    const blow = Math.exp(-kick * 0.9);
    puffs.forEach((p, i) => {
      const u = (t * 0.22 + i / 5) % 1;
      p.visible = r > 0.9 && (calm > 0 || blow > 0.05);
      p.position.set(-14 - u * 2.2, 5.6 + u * 2.4, -1 + Math.sin(i * 2.1 + u * 3) * 0.3);
      p.scale.setScalar((0.3 + u) * smooth(span(1 - u, 0, 0.35)) * (0.62 + blow));
    });
  };
  const TURNED = [0, 1, 2, 4, 5, 6, 8, 9, 10];

  const frame = (step: number, dt: number, t: number) => {
    gov.sample(dt);
    if (o.reduced) step = Math.round(step);
    const k = Math.min(LAST - 1, Math.max(0, Math.floor(step))),
      f = clamp(step - k),
      u = smooth(span(f, 0.18, 0.82)),
      a = stops[k],
      b = stops[k + 1],
      arch = Math.sin(u * Math.PI);
    look.set(lerp(a.t[0], b.t[0], u), lerp(a.t[1], b.t[1], u), lerp(a.t[2], b.t[2], u));
    if ((b.pull ?? 0) > 1) look.lerp(hitP.set(0, 0, 0), arch * 0.8);
    focus.copy(look);
    const tan = Math.tan((cam.fov * Math.PI) / 360),
      fit = (s: Stop) => Math.max(s.h / 2 / tan / free.fh, s.w / 2 / tan / cam.aspect / free.fw);
    sway = damp(sway, clamp(((step - lastStep) / Math.max(dt, 0.016)) * 0.05, -0.12, 0.12), 4, dt);
    lastStep = step;
    const dist = lerp(fit(a), fit(b), u) * (1 + arch * (b.pull ?? 0)),
      el = clamp(lerp(a.el, b.el, u) + arch * (b.lift ?? 0), 0.16, 1.35),
      az = lerp(a.az, b.az, u) + calm * (Math.sin(t * 0.3) * 0.02 + sway);
    cam.position.set(
      look.x + Math.sin(az) * Math.cos(el) * dist,
      look.y + Math.sin(el) * dist,
      look.z + Math.cos(az) * Math.cos(el) * dist,
    );
    cam.lookAt(look);
    sky.position.copy(cam.position);
    // The subject sits in the part of the window that the text leaves free. The view of the whole board has no text.
    const aside = (b.pull ?? 0) > 1 ? 1 - arch : 1;
    if (aside !== shift) {
      shift = aside;
      cam.setViewOffset(W, H, free.x * W * shift, free.y * H * shift, W, H);
    }
    fog.near = dist + 9;
    fog.far = dist + 60 + arch * 40;
    sun.target.position.copy(focus);
    sun.position.set(focus.x - 9, 22, focus.z + 9);
    hue = damp(hue, hueT, 8, dt);
    plate.emissive.setHSL(((hue % 1) + 1) % 1, 0.9, 0.6);
    plate.emissiveIntensity = 0.22 + (plugged ? 0.35 : 0);
    knob.rotation.y = damp(knob.rotation.y, -knobA, 16, dt);
    if (wave >= 0) {
      wave += dt;
      if (wave > 4.5) wave = -1;
    }
    // field
    const fm = field.instanceMatrix.array as Float32Array,
      sm = stems.instanceMatrix.array as Float32Array,
      a0 = 1 - smooth(span(step, 0.2, 0.7));
    if (grab.i >= 0) {
      if (grab.on) grab.y = damp(grab.y, 2.6, 12, dt);
      else {
        grab.x = damp(grab.x, 0, 14, dt);
        grab.z = damp(grab.z, 0, 14, dt);
        grab.v -= 26 * dt;
        grab.y += grab.v * dt;
        if (grab.y < 0) {
          grab.y = 0;
          if (grab.v < -3) {
            grab.v *= -0.32;
            click();
          } else {
            grab.v = 0;
            if (Math.abs(grab.x) + Math.abs(grab.z) < 0.02) {
              grab.i = -1;
              grab.x = grab.z = 0;
            }
          }
        }
      }
    }
    for (let i = 0; i < N; i++) {
      const j = i * 16;
      if (reserved[i]) {
        fm[j + 15] = sm[j + 15] = 1;
        continue;
      }
      const x = cx(i % COLS),
        z = rz((i / COLS) | 0),
        dx = x - focus.x,
        dz = z - focus.z,
        d = Math.sqrt(dx * dx + dz * dz);
      const back = smooth(span(-dz, 5, 13)) * (1 - arch * 0.5),
        roll =
          calm *
          Math.pow(Math.max(0, Math.sin(d * 0.8 - step * 11 - t * 0.35)), 8) *
          0.24 *
          smooth(span(d, 2, 5));
      let y = 0.14 + hill[i] * (0.12 + back * 1.9) - roll + wv(x),
        tilt = 0;
      const nm = nameCell.get(i);
      if (nm) {
        y += a0 * (1.05 - nm[1] * 0.28 + calm * 0.07 * Math.sin(t * 1.6 + nm[2] * 0.7 + nm[1]));
        tilt = a0 * 0.3;
      }
      if (i === hover && !drag) y += 0.1;
      pvel[i] += ((held[i] ? -0.3 : 0) - press[i]) * 420 * dt;
      pvel[i] *= Math.exp(-22 * dt);
      press[i] = clamp(press[i] + pvel[i] * dt, -0.34, 0.2);
      const gone = sunk[i] < 0 ? 0 : vox[sunk[i]].r;
      yy[i] = calm ? damp(yy[i], y, 12, dt || 1) : y;
      y = Math.max(0.02, yy[i] + press[i]) * (1 - gone) - gone * 1.1;
      let gx = 0,
        gz = 0,
        gy = 0;
      if (i === grab.i) {
        gx = grab.x;
        gz = grab.z;
        gy = grab.y;
        tilt = gy * 0.12;
      }
      const cs = Math.cos(tilt),
        sn = Math.sin(tilt);
      fm[j] = 1;
      fm[j + 5] = cs;
      fm[j + 6] = sn;
      fm[j + 9] = -sn;
      fm[j + 10] = cs;
      fm[j + 12] = x + gx;
      fm[j + 13] = y + gy;
      fm[j + 14] = z + gz;
      fm[j + 15] = 1;
      sm[j] = 1;
      sm[j + 5] = Math.max(0.01, y + 0.2);
      sm[j + 10] = 1;
      sm[j + 12] = x;
      sm[j + 13] = 0;
      sm[j + 14] = z;
      sm[j + 15] = 1;
    }
    field.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true;
    // keys with a job
    for (const s of specials) {
      const act = 1 - smooth(span(Math.abs(step - s.stop), 0.22, 0.72)),
        bob = calm * Math.sin(t * 1.5 + s.n * 0.8) * 0.05;
      let y = 0.1 + wv(s.x),
        z = s.z,
        tilt = 0;
      const rest = s.held && s.kind !== "metric" ? -0.2 : 0;
      s.vel += (rest - s.press) * 300 * dt;
      s.vel *= Math.exp(-(s.kind === "metric" ? 6 : 16) * dt);
      s.press = clamp(s.press + s.vel * dt, s.kind === "metric" ? 0 : -0.5, 1.6);
      if (s.kind === "name") {
        y += act * (1.25 + bob * 1.4);
        tilt = act * 0.34;
      } else if (s.kind === "space") y += act * 0.35;
      else if (s.kind === "metric") {
        y = 0.12 + wv(s.x) + act * 1.02 + (act < 0.05 ? -1.5 : 0);
        tilt = act * 0.62;
        z += 0.1;
        y += Math.max(0, bob) * act;
      } else if (s.kind === "lid") {
        opened[s.n] = act;
        y = 0.72 + wv(s.x) + act * 1.8;
        tilt = act * 0.95;
        z -= act * 2.25;
        y += bob * act;
      } else if (s.kind === "skill")
        y +=
          act *
          (0.45 + 0.4 * (0.5 + 0.5 * Math.sin((s.n % 10) * 0.55 + ((s.n / 10) | 0) * 0.9 + t * 0.7 * calm)));
      else y += act * (0.5 + bob);
      s.g.position.set(s.x, y + s.press * (s.kind === "lid" ? 2 : 1), z);
      s.g.rotation.x = tilt;
      s.g.visible = !(s.kind === "metric" && act < 0.02);
    }
    // switch
    const e = 1 - smooth(span(Math.abs(step - 2), 0.25, 0.8));
    swV += ((swHold ? -1 : 0) - swP) * 190 * dt;
    swV *= Math.exp(-9 * dt);
    swP = clamp(swP + swV * dt, -1, 0.25);
    stem.position.y = 1.35 + e * 0.75 + swP * 0.6;
    spring.scale.y = 0.55 + e * 0.5 + swP * 0.36;
    lidTop.position.y = 1.5 + e * 1.5 + swP * 0.3;
    swCap.position.y = 1.9 + e * 2.05 + swP * 0.85;
    swCap.rotation.x = e * 0.12;
    leaf.rotation.x = -0.12 + swP * 0.22;
    swCap.rotation.y = calm * Math.sin(t * 0.5) * 0.08 * e;
    // builds
    vox.forEach((v, q) => {
      v.kick += dt;
      const want = 1 - smooth(span(Math.abs(step - 3 - q), 0.3, 0.9));
      v.r = smooth(want * 1.8);
      if (q === 0) for (const g of signs) g.visible = want > 0.002;
      if (q === 1) {
        bubble.visible = want > 0.002;
        bubble.position.set(
          v.x,
          lerp(-8, 0, v.r) + Math.sin(v.kick * 9) * Math.exp(-v.kick * 2.4) * 0.3,
          -2.95,
        );
        for (let i = 0; i < 3; i++)
          dots[i].position.y = 6.2 + Math.max(0, Math.sin(t * 5 - i * 0.7)) * 0.24 * calm;
      }
      if (q === 2) sail(v.r, v.kick, t);
      decks[q].position.y = lerp(-0.4, 0.12, v.r);
      v.m.visible = want > 0.002;
      if (!v.m.visible) return;
      const rock =
        q === 2
          ? calm * Math.sin(t * 0.9) * 0.035 + Math.sin(v.kick * 7) * Math.exp(-v.kick * 1.8) * 0.16
          : 0;
      v.at.forEach((p, i) => {
        const r = smooth(clamp(want * 2.3 - (p[1] * 0.12 + (p[0] + 5) * 0.05))),
          kk = v.kick * 9 - (p[0] + 5) * 0.7,
          hop = kk > 0 && kk < Math.PI ? Math.sin(kk) * (q === 2 ? 0 : 0.35 * (p[1] + 1)) : 0,
          yv = 0.28 + p[1] * 0.62 * r + (1 - r) * 0.1 + hop + (q === 2 ? 0.5 : 0);
        mx.makeRotationZ(rock);
        mx.elements[12] = v.x + p[0] * Math.cos(rock) - p[1] * 0.62 * Math.sin(rock);
        mx.elements[13] = yv + p[0] * Math.sin(rock);
        mx.elements[14] = -1 + p[2];
        const sc1 = 0.2 + 0.8 * r;
        for (const n of TURNED) mx.elements[n] *= sc1;
        v.m.setMatrixAt(i, mx);
        const sign = q ? undefined : signs[roofs.indexOf(i)];
        if (!sign) return;
        sign.position.set(mx.elements[12], yv + KEYH * sc1 - 0.06, mx.elements[14]);
        sign.scale.setScalar(Math.max(0.001, r));
        sign.rotation.set(0, -0.22, hop * 0.12);
      });
      v.m.instanceMatrix.needsUpdate = true;
    });
    mechs.forEach((m, i) => {
      boost[i] = damp(boost[i], 0, 0.9, dt);
      phase[i] += dt * (calm + boost[i] * 1.6);
      if (Math.abs(step - 6 - i) < 1.4) m(dt * (calm + boost[i]) * 1.4, phase[i], 1);
    });
    plugK = damp(plugK, plugged ? 1 : 0, 9, dt);
    plug.position.set(30.2, -0.65, lerp(-4.7, -7.2, plugK));
    head.rotation.y = 0.24 + calm * Math.sin(t * 0.6) * 0.05;
    lampM.emissiveIntensity = plugK * 1.6;
    renderer.shadowMap.needsUpdate = (tick++ & 1) === 0;
    renderer.render(scene, cam);
  };
  let tick = 0;
  const phase = [0, 0, 0, 0, 0];
  /* For the tests: where on screen a part can be touched, and how far the moving parts are from rest. */
  const spot = new THREE.Vector3();
  Object.assign(canvas, {
    keys: {
      find(kind: string, n = 0): [number, number] | null {
        if (kind === "cap") {
          // the nth ordinary cap that nothing covers, on the page or in the scene
          for (let i = 0; i < N; i++) {
            const x = cx(i % COLS),
              z = rz((i / COLS) | 0);
            if (reserved[i] || Math.hypot(x - focus.x, z - focus.z) > 9) continue;
            spot.set(x, 0.6, z).project(cam);
            const px = ((spot.x + 1) / 2) * W,
              py = ((1 - spot.y) / 2) * H;
            if (document.elementFromPoint(px, py) !== canvas) continue;
            ray.setFromCamera(ptr.set(spot.x, spot.y), cam);
            if (pick()?.i === i && n-- <= 0) return [px, py];
          }
          return null;
        }
        const s = specials.find((q) => q.kind === kind && q.n === n),
          e = s ? s.g : kind === "knob" ? knob : kind === "switch" ? swCap : kind === "plug" ? plug : null;
        if (!e) return null;
        e.getWorldPosition(spot);
        spot.y += s ? 0.6 : 0.5;
        spot.project(cam);
        return [((spot.x + 1) / 2) * W, ((1 - spot.y) / 2) * H];
      },
      state: () => ({
        press: Object.fromEntries(specials.map((s) => [s.kind + s.n, s.press])),
        kick: vox.map((v) => v.kick),
        boost: [...boost],
        knob: knobA,
        sw: swP,
        plug: plugK,
        wave,
        pulled: grab.i >= 0 ? grab.y : -1,
        line,
      }),
    },
  });
  const ready = warmUp(renderer, scene, cam);
  return {
    ready,
    frame,
    poke,
    turn: () => turn(1.1),
    wave: doWave,
    pressSkill: (name: string) => {
      const s = specials.find((q) => q.kind === "skill" && q.char === name);
      if (s) hit(s);
    },
    enter: () => hit(enter),
    release() {
      held.fill(0);
      click(false);
    },
    type(ch: string) {
      const i = near(ch);
      if (i >= 0) {
        pvel[i] = -8;
        held[i] = 1;
      }
      specials.forEach((s) => {
        if (s.kind === "name" && s.char === ch) s.vel = -7;
      });
      click();
      type(ch);
    },
    setKind(k: SwitchKind) {
      kind = k;
      stemM.color.set([C.coral, C.sun, C.mint][k]);
      swV = -9;
      click();
      setTimeout(() => click(false), 130);
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      canvas.removeEventListener("pointerleave", leave);
      removeEventListener("resize", rs);
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((x) => x.dispose());
      field.dispose();
      legends.dispose();
      stems.dispose();
      sea.dispose();
      vox.forEach((v) => v.m.dispose());
      refl.dispose();
      renderer.dispose();
    },
  };
}
