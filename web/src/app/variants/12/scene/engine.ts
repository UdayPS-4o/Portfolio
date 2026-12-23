import * as THREE from "three";
import { project, role } from "../../_shared/content";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span, type createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { PINS, TREES } from "../pins";
import { createProps } from "./props";
import { FALL_F, FALL_V, LAND_F, LAND_V, SKY_F, SKY_V } from "./shaders";
import { DX, DZ, HX, HZ, LX, LZ, NX, NZ, PEAKS, SITES, buildLand } from "./terrain";

export type Tool = "raise" | "lower" | "flag" | "boulder";
type Cam = {
  x: number;
  y: number;
  z: number;
  az: number;
  el: number;
  w: number;
  h: number;
  pw?: number;
  ph?: number;
  pel?: number;
  px?: number;
};
const CAMS: Cam[] = [
  { x: 17, y: 0, z: 1, az: -0.36, el: 0.53, w: 155, h: 78, pw: 158, ph: 84, pel: 0.86, px: 1 },
  { x: -54, y: 1.8, z: 25, az: 0.4, el: 0.3, w: 14, h: 9 },
  { x: -38.5, y: 6, z: -15, az: 0.22, el: 0.3, w: 31, h: 20 },
  { x: -18.5, y: 4.1, z: 18, az: -0.2, el: 0.25, w: 18, h: 11.5 },
  { x: -3.5, y: 5, z: -14, az: 0.16, el: 0.36, w: 30, h: 19, ph: 17 },
  { x: 10, y: 3.9, z: 25, az: -0.46, el: 0.26, w: 13, h: 9 },
  { x: 21, y: 4.6, z: 1, az: 0.2, el: 0.24, w: 15, h: 9 },
  { x: 34.2, y: 2.9, z: -25.4, az: -0.3, el: 0.3, w: 17, h: 11, px: 33 },
  { x: 54.4, y: 5.4, z: -29, az: 0.16, el: 0.17, w: 17, h: 12.4, pel: 0.34 },
  { x: 54, y: 5.6, z: 5, az: -0.5, el: 0.25, w: 25, h: 15 },
  { x: 32, y: 2.6, z: 31.5, az: 0.12, el: 0.62, w: 25, h: 17, pw: 24, ph: 17 },
  { x: 62.6, y: 15.4, z: 30.4, az: 0.72, el: 0.29, w: 8.8, h: 6.8 },
];
const wait = () => new Promise<void>((r) => setTimeout(r, 0));
const FOV = 32;

export async function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    fonts: [string, string];
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    say: (m: string) => void;
    pins: (HTMLElement | null)[];
    dial: HTMLElement | null;
    alive: () => boolean;
  },
) {
  const land = buildLand();
  for (let j = 0; j < NZ; j += 34) {
    land.rows(j, Math.min(NZ, j + 34));
    await wait();
    if (!o.alive()) return null;
  }
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 1500),
    snd = o.sound;
  const env = createReflections(
    renderer,
    (p) => {
      const s = new THREE.Scene();
      s.add(
        new THREE.Mesh(
          new THREE.SphereGeometry(20, 16, 12),
          new THREE.ShaderMaterial({
            vertexShader: SKY_V,
            fragmentShader: SKY_F,
            side: THREE.BackSide,
            uniforms: { uSun: { value: new THREE.Vector3(-0.6, 0.4, -0.6) } },
          }),
        ),
      );
      return p.fromScene(s, 0.02);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const sunLight = new THREE.DirectionalLight("#fff0d0", 2.6);
  scene.add(sunLight, new THREE.HemisphereLight("#dfeaf4", "#c9b48e", 0.7));

  /* --- heights the CPU knows --- */
  const push = new Float32Array(DX * DZ);
  let rise = 0;
  const bump = new THREE.Vector4(-34, -17, 0.75, 420);
  const sample = (a: Float32Array, nx: number, nz: number, x: number, z: number) => {
    const u = clamp((x / HX) * 0.5 + 0.5) * (nx - 1),
      v = clamp((z / HZ) * 0.5 + 0.5) * (nz - 1),
      i = Math.min(nx - 2, u | 0),
      j = Math.min(nz - 2, v | 0),
      f = u - i,
      g = v - j,
      k = j * nx + i;
    return (a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + nx] * (1 - f) + a[k + nx + 1] * f) * g;
  };
  const riseAt = (x: number, z: number) =>
    rise + (1 - rise) * bump.z * Math.exp(-((x - bump.x) ** 2 + (z - bump.y) ** 2) / bump.w);
  const H = (x: number, z: number) =>
    Math.max(0, sample(land.base, NX, NZ, x, z) + sample(push, DX, DZ, x, z)) * riseAt(x, z);

  /* --- props --- */
  const P = createProps(o.fonts[0]),
    stand: { g: THREE.Object3D; x: number; z: number; dy: number; s: number }[] = [];
  const occ: [number, number, number, number][] = [];
  const place = <T extends THREE.Object3D>(
    g: T,
    x: number,
    z: number,
    s = 1,
    dy = 0,
    shade?: [number, number],
  ) => {
    scene.add(g);
    g.scale.setScalar(s);
    stand.push({ g, x, z, dy, s });
    if (shade) occ.push([x, z, shade[0], shade[1]]);
    return g;
  };
  const camp = P.camp();
  place(camp.g, -54, 25, 1.2);
  occ.push([-56, 25.2, 1.1, 1.8], [-52.2, 24.2, 1.1, 1.8], [-53.9, 22.6, 1.1, 1.8]);
  // one beacon on each Tradyon hill: light the first and the second answers
  const beacons = [2, 3].map((p) => {
    const b = P.beacon();
    place(b.g, PEAKS[p][0], PEAKS[p][1], 1.15, -0.15, [0.7, 2.8]);
    return b;
  });
  const hut = P.hut();
  place(hut.g, 10, 25, 1.15, 0, [2.3, 3.6]);
  hut.g.rotation.y = -0.2;
  const gate = P.gate();
  place(gate.g, 21, 1.6, 1, -0.1);
  occ.push([18.7, 1.6, 0.8, 4], [23.3, 1.6, 0.8, 4]);
  const watch = P.watch();
  place(watch.g, 36, -22.5, 1.1, 0, [1.9, 5]);
  watch.g.rotation.y = -0.3;
  place(P.rocks(), 31, -27.3, 1);
  const book = P.book();
  place(book.g, 62.6, 30.6, 0.85, 0, [1.4, 2.3]);
  book.g.rotation.y = 0.62;
  const topFlag = P.flag("#cf301c");
  place(topFlag.g, 63.6, 28.2, 1.7, -0.3);
  const cities = [0, 1, 2, 3].map((i) => {
    const f = P.flag(["#cf301c", "#3f7f98", "#d9a441", "#4d6e3e"][i]);
    place(f.g, -9 + i * 4.1, -9.5 + (i % 2) * 2.2);
    return f;
  });
  const twinFlags = [4, 4].map((_, i) => {
    const f = P.flag(i ? "#3f7f98" : "#cf301c");
    place(f.g, i ? 59.5 : 48.5, 4, 1.1, -0.1);
    return f;
  });
  const serp = P.serpent();
  scene.add(serp.g);
  serp.g.position.set(-63, -9, -43.5);
  serp.g.rotation.y = 0.35;
  const balloon = P.balloon();
  scene.add(balloon);
  const bal = {
    p: new THREE.Vector3(-20, 20, 14),
    v: new THREE.Vector3(),
    home: new THREE.Vector3(),
    held: false,
  };
  await wait();
  const fallU = { uTime: { value: 0 }, uHold: { value: 0 } },
    strip = new THREE.PlaneGeometry(0.1, 1, 1, 24);
  strip.translate(0, 0.5, 0);
  const fg = new THREE.InstancedBufferGeometry();
  fg.index = strip.index;
  fg.attributes.position = strip.attributes.position;
  fg.setAttribute(
    "aI",
    new THREE.InstancedBufferAttribute(
      Float32Array.from({ length: 50 }, (_, i) => (i + 0.5) / 50),
      1,
    ),
  );
  fg.instanceCount = 50;
  const falls = new THREE.Mesh(
    fg,
    new THREE.ShaderMaterial({
      vertexShader: FALL_V,
      fragmentShader: FALL_F,
      uniforms: fallU,
      side: THREE.DoubleSide,
      transparent: true,
    }),
  );
  falls.frustumCulled = false;
  falls.position.set(54, 0, -31.2);
  scene.add(falls);
  const sluice = P.sluice();
  place(sluice.g, 54, -31, 1);
  // spray where the strands land
  const spray = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.42, 1),
    new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, depthWrite: false }),
    34,
  );
  spray.frustumCulled = false;
  scene.add(spray);
  /* the names printed on the map; trees keep off them */
  type Word = [
    text: string,
    x: number,
    z: number,
    size: number,
    c?: string,
    sp?: number,
    it?: boolean,
    rot?: number,
  ];
  const brown = "#87481d",
    WORDS: Word[] = [
      [role("delivo").company, -39, -4, 3, undefined, 1.6],
      [role("tradyon").company, -19.5, 25.4, 1.9, undefined, 0.8],
      [role("akin").company, -2, -4.8, 3, undefined, 2],
      [project("fieldops").short, 7.2, 30.2, 2, brown, 0.1, true],
      [project("ehr").short, 20, 5.7, 2, brown, 0.3, true],
      [project("ecommerce").short, 33, -17.9, 2, brown, 0.1, true],
      [project("ticketing").short, 54, -17.5, 2.2, brown, 0.2, true],
      [project("copytrading").short, 54, 14, 2.4, brown, 0.2, true],
      ["Skills", 32, 43.6, 3, "#3c5c31", 1.6, true],
      ["About", -54, 31, 1.8, brown, 0.2, true],
      ["Contact", 62, 43.6, 2.4, brown, 0.2, true],
      ["here be undocumented", -57.5, -39.2, 2.3, "#1f5a78", 0.12, true, -0.06],
      ["endpoints", -57.5, -36.1, 2.3, "#1f5a78", 0.12, true, -0.06],
    ];
  const onWord = (x: number, z: number) =>
    WORDS.some(
      ([t, a, b, s, , sp = 0]) =>
        Math.abs(x - a) < (t.length * (s * 0.55 + sp)) / 2 + 0.8 && z > b - s * 0.6 && z < b + s * 0.6 + 2.2,
    );
  /* forest */
  const kinds = P.treeKinds(),
    r = rng(77),
    trees: { k: number; i: number; x: number; z: number; s: number; ry: number; skill: number }[] = [],
    count = [0, 0, 0, 0, 0];
  TREES.forEach((t, n) =>
    trees.push({ k: t.g, i: count[t.g]++, x: t.x, z: t.z, s: t.s, ry: r() * 6, skill: n }),
  );
  for (let n = 0; n < 4200 && trees.length < 620; n++) {
    const x = (r() * 2 - 1) * (LX - 4),
      z = (r() * 2 - 1) * (LZ - 4);
    if (
      sample(land.wood, NX, NZ, x, z) < 0.55 ||
      onWord(x, z) ||
      Math.hypot((x - 32) / 1.15, z - 31.5) < 11.5 ||
      SITES.some(([a, b], q) => q && q !== 10 && Math.hypot(x - a, z - b) < 5.5)
    )
      continue;
    const k = (Math.floor((x + 90) / 23) + Math.floor((z + 60) / 21)) % 5;
    trees.push({ k, i: count[k]++, x, z, s: 0.36 + r() * 0.3, ry: r() * 6, skill: -1 });
  }
  const forest = kinds.list.map((g, k) => {
    const m = new THREE.InstancedMesh(g, kinds.mat, count[k]);
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  trees.forEach((t) => occ.push([t.x, t.z, 0.85 * t.s, 2.7 * t.s]));
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    S = new THREE.Vector3(),
    V = new THREE.Vector3(),
    W = new THREE.Vector3();
  let shakeG = -1,
    shakeT = 9;
  const layTrees = () => {
    for (const t of trees) {
      const sk = t.skill >= 0 && t.k === shakeG ? Math.exp(-shakeT * 2.2) : 0;
      E.set(Math.sin(shakeT * 17 + t.x) * 0.22 * sk, t.ry, Math.cos(shakeT * 14 + t.z) * 0.22 * sk);
      Q.setFromEuler(E);
      const ri = clamp(riseAt(t.x, t.z) * 1.15 - 0.12),
        s = t.s * (ri + 0.001);
      M.compose(V.set(t.x, H(t.x, t.z) - 0.06, t.z), Q, S.set(s, s * (1 + sk * 0.25), s));
      forest[t.k].setMatrixAt(t.i, M);
    }
    forest.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });
  };
  await wait();

  /* --- textures: heights, pushes, print --- */
  const half = THREE.DataUtils.toHalfFloat,
    occA = new Float32Array(NX * NZ);
  for (const [x, z, rad, h] of occ) {
    const ci = ((x / HX) * 0.5 + 0.5) * (NX - 1),
      cj = ((z / HZ) * 0.5 + 0.5) * (NZ - 1),
      n = Math.ceil(rad / 0.3) + 1;
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++) {
        const a = Math.round(ci) + i,
          b = Math.round(cj) + j;
        if (a < 0 || b < 0 || a >= NX || b >= NZ) continue;
        const d = Math.hypot(a - ci, b - cj) * 0.3125;
        if (d < rad * 1.3) {
          const k = b * NX + a;
          occA[k] = Math.max(occA[k], h * clamp(1.3 - d / rad));
        }
      }
  }
  const data = new Uint16Array(NX * NZ * 4);
  for (let k = 0; k < NX * NZ; k++) {
    data[k * 4] = half(land.base[k]);
    data[k * 4 + 1] = half(occA[k]);
    data[k * 4 + 2] = half(land.wood[k]);
    data[k * 4 + 3] = half(land.foam[k]);
  }
  const tex = (d: Uint16Array<ArrayBuffer>, w: number, h: number, f: THREE.PixelFormat) => {
    const t = new THREE.DataTexture(d, w, h, f, THREE.HalfFloatType);
    t.minFilter = t.magFilter = THREE.LinearFilter;
    t.needsUpdate = true;
    return t;
  };
  const landT = tex(data, NX, NZ, THREE.RGBAFormat),
    pushD = new Uint16Array(DX * DZ),
    pushT = tex(pushD, DX, DZ, THREE.RedFormat);
  pushT.unpackAlignment = 2;
  await wait();
  const route = new THREE.CatmullRomCurve3(
    SITES.slice(1).map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "catmullrom",
    0.6,
  );
  const small = Math.min(innerWidth, innerHeight) < 500,
    IW = small ? 2048 : 3584,
    IH = Math.round((IW * HZ) / HX),
    inkC = document.createElement("canvas");
  inkC.width = IW;
  inkC.height = IH;
  {
    const g = inkC.getContext("2d")!,
      u = IW / (HX * 2);
    g.scale(u, u);
    g.translate(HX, HZ);
    g.fillStyle = "#fbf7ea";
    g.beginPath();
    g.rect(-HX, -HZ, HX * 2, HZ * 2);
    g.rect(LX, -LZ, -LX * 2, LZ * 2);
    g.fill("evenodd");
    g.strokeStyle = "#2f3329";
    g.lineWidth = 0.13;
    g.strokeRect(-LX, -LZ, LX * 2, LZ * 2);
    g.lineWidth = 0.4;
    g.strokeRect(-LX - 0.9, -LZ - 0.9, LX * 2 + 1.8, LZ * 2 + 1.8);
    g.fillStyle = "#2f3329";
    for (let i = 0; i < 15; i += 2) {
      g.fillRect(-LX + i * 10, -LZ - 0.9, 10, 0.5);
      g.fillRect(-LX + i * 10, LZ + 0.4, 10, 0.5);
    }
    g.strokeStyle = "rgba(60,80,100,.26)";
    g.lineWidth = 0.07;
    for (let x = -70; x <= 70; x += 10) {
      g.beginPath();
      g.moveTo(x, -LZ);
      g.lineTo(x, LZ);
      g.stroke();
    }
    for (let z = -40; z <= 40; z += 10) {
      g.beginPath();
      g.moveTo(-LX, z);
      g.lineTo(LX, z);
      g.stroke();
    }
    g.font = `500 1.7px ${o.fonts[1]}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#5b5a4a";
    for (let i = 0; i < 15; i++) {
      const c = String.fromCharCode(65 + i);
      g.fillText(c, -70 + i * 10, -LZ - 2.6);
      g.fillText(c, -70 + i * 10, LZ + 2.6);
    }
    for (let i = 0; i < 9; i++) {
      g.fillText(String(i + 1), -LX - 2.6, -40 + i * 10);
      g.fillText(String(i + 1), LX + 2.6, -40 + i * 10);
    }
    const pts = route.getPoints(260),
      draw = (c: string, w: number, dash: number[]) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.setLineDash(dash);
        g.lineJoin = g.lineCap = "round";
        g.beginPath();
        pts.forEach((p, i) => (i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z)));
        g.stroke();
        g.setLineDash([]);
      };
    draw("rgba(255,253,244,.8)", 0.62, []);
    draw("#d2321f", 0.32, [1.2, 0.75]);
    SITES.slice(1).forEach(([x, z]) => {
      g.beginPath();
      g.arc(x, z, 0.75, 0, 7);
      g.fillStyle = "#fffdf4";
      g.fill();
      g.lineWidth = 0.3;
      g.strokeStyle = "#d2321f";
      g.stroke();
    });
    const word = (
      t: string,
      x: number,
      z: number,
      size: number,
      c = "#2f3329",
      sp = 0,
      it = false,
      rot = 0,
    ) => {
      g.save();
      g.translate(x, z);
      g.rotate(rot);
      g.font = `${it ? "italic 500" : "700"} ${size}px ${o.fonts[0]}`;
      const cs = [...t],
        ws = cs.map((q) => g.measureText(q).width + sp),
        all = ws.reduce((a, b) => a + b, 0);
      let at = -all / 2;
      g.lineJoin = "round";
      g.textAlign = "left";
      for (const pass of [0, 1]) {
        at = -all / 2;
        cs.forEach((q, i) => {
          if (!pass) {
            g.strokeStyle = "rgba(253,250,240,.8)";
            g.lineWidth = size * 0.16;
            g.strokeText(q, at, 0);
          } else {
            g.fillStyle = c;
            g.fillText(q, at, 0);
          }
          at += ws[i];
        });
      }
      g.restore();
      g.textAlign = "center";
    };
    WORDS.forEach((q) => word(...q));
  }
  const inkT = new THREE.CanvasTexture(inkC);
  inkT.colorSpace = THREE.SRGBColorSpace;
  inkT.anisotropy = renderer.capabilities.getMaxAnisotropy();
  await wait();
  if (!o.alive()) {
    renderer.dispose();
    return null;
  }

  const sun = new THREE.Vector3(),
    U = {
      uLand: { value: landT },
      uPush: { value: pushT },
      uInk: { value: inkT },
      uRise: { value: 0 },
      uBump: { value: bump },
      uSun: { value: sun },
      uHaze: { value: new THREE.Color("#f1dcb9") },
      uTime: { value: 0 },
      uFar: { value: 200 },
      uBrush: { value: new THREE.Vector4(0, 0, 3.4, 0) },
    };
  const geo = new THREE.PlaneGeometry(HX * 2, HZ * 2, small ? 280 : 350, small ? 186 : 232);
  geo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(
    geo,
    new THREE.ShaderMaterial({ vertexShader: LAND_V, fragmentShader: LAND_F, uniforms: U }),
  );
  ground.frustumCulled = false;
  scene.add(ground);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(500, 32, 20),
    new THREE.ShaderMaterial({
      vertexShader: SKY_V,
      fragmentShader: SKY_F,
      uniforms: { uSun: { value: sun } },
      side: THREE.BackSide,
      depthWrite: false,
    }),
  );
  sky.frustumCulled = false;
  scene.add(sky);
  // the table under the paper, with the soft shadow of the sheet
  const tc = document.createElement("canvas");
  tc.width = 1024;
  tc.height = 1024;
  {
    const g = tc.getContext("2d")!;
    const gr = g.createRadialGradient(512, 512, 80, 512, 512, 505);
    gr.addColorStop(0, "#d8b98d");
    gr.addColorStop(0.55, "#dfc49b");
    gr.addColorStop(1, "rgba(242,220,184,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, 1024);
    g.shadowColor = "rgba(84,54,20,.75)";
    g.shadowBlur = 34;
    g.shadowOffsetX = 12;
    g.shadowOffsetY = 14;
    g.fillStyle = "#8a6a42";
    g.fillRect(512 - 279, 512 - 184, 558, 368);
  }
  const tt = new THREE.CanvasTexture(tc);
  tt.colorSpace = THREE.SRGBColorSpace;
  const table = new THREE.Mesh(
    new THREE.CircleGeometry(146, 48),
    new THREE.MeshBasicMaterial({ map: tt, transparent: true }),
  );
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.7;
  scene.add(table);
  /* boulders and flags wait below the table until they are needed */
  const rocks = Array.from({ length: 8 }, () => {
    const g = P.boulder();
    g.position.y = -50;
    scene.add(g);
    return { g, v: new THREE.Vector3(), life: 0 };
  });
  let nextRock = 0;
  const flags = Array.from({ length: 10 }, (_, i) => {
    const f = P.flag(["#cf301c", "#3f7f98", "#d9a441"][i % 3]);
    f.g.position.y = -50;
    scene.add(f.g);
    return { ...f, x: 0, z: 0, t: -1 };
  });
  let nextFlag = 0;

  /* --- state --- */
  let w = 1,
    h = 1,
    step = 0,
    tool: Tool = "raise",
    grove = 0,
    sunA = 258,
    sunS = 258,
    yaw = 0,
    yawV = 0,
    yawHeld = false,
    eggT = 99,
    pushing = false,
    pushLive = false,
    hold = 0,
    holdT = 0,
    fire = 1,
    beaconT = 99,
    door = 0,
    doorT = 0,
    arm = 0,
    armT = 0,
    watchT = 99,
    page = 0,
    pageT = 0,
    cityT = 99,
    dirty = true, // the trees must be laid again
    pushDirty = true, // the pushed heights must go to the graphics card again
    lastRise = -1,
    pokeT = 99,
    booted = false;
  const twin = { y: 0, v: 0, on: false, late: 0 }, // late: the second peak, a beat behind the first
    ptr = { x: 0, y: 0, in: false, at: new THREE.Vector3(), hit: false };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(w, h, false);
    },
    { max: 1.6, min: 0.7 },
  );
  const size = () => {
    const nw = canvas.clientWidth || innerWidth,
      nh = canvas.clientHeight || innerHeight;
    if (nw === w && Math.abs(nh - h) < 120 && matchMedia("(pointer: coarse)").matches) return;
    w = nw;
    h = nh;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  };
  size();
  addEventListener("resize", size);
  const brushAt = (x: number, z: number, amt: number, rad = 3.4) => {
    const ci = ((x / HX) * 0.5 + 0.5) * (DX - 1),
      cj = ((z / HZ) * 0.5 + 0.5) * (DZ - 1),
      n = Math.ceil((rad * 2) / 0.62);
    for (let j = -n; j <= n; j++)
      for (let i = -n; i <= n; i++) {
        const a = Math.round(ci) + i,
          b = Math.round(cj) + j;
        if (a < 3 || b < 3 || a > DX - 4 || b > DZ - 4) continue;
        const d = Math.hypot(a - ci, b - cj) * 0.63;
        push[b * DX + a] = clamp(push[b * DX + a] + amt * Math.exp((-d * d) / (rad * rad * 0.5)), -9, 9);
      }
    pushLive = pushDirty = dirty = true;
  };
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  const cast = (cx: number, cy: number) => {
    ray.setFromCamera(ndc.set((cx / w) * 2 - 1, 1 - (cy / h) * 2), camera);
    const q = ray.ray.origin,
      d = ray.ray.direction;
    if (d.y >= -0.005) return false;
    let t = Math.max(0, (17 - q.y) / d.y);
    const end = -q.y / d.y,
      st = Math.max(0.15, (end - t) / 110);
    for (; t < end + st; t += st) {
      const x = q.x + d.x * t,
        y = q.y + d.y * t,
        z = q.z + d.z * t;
      if (y <= H(x, z) + 0.01) {
        ptr.at.set(x, y, z);
        return Math.abs(x) < LX && Math.abs(z) < LZ;
      }
    }
    return false;
  };
  const spot: [number, number, number] = [0, 0, 0]; // read it at once: every call writes into the same three numbers
  const scr = (v: THREE.Vector3) => {
    V.copy(v).project(camera);
    spot[0] = (V.x * 0.5 + 0.5) * w;
    spot[1] = (0.5 - V.y * 0.5) * h;
    spot[2] = V.z;
    return spot;
  };
  const plant = (x: number, z: number) => {
    const f = flags[nextFlag++ % 10];
    f.x = x;
    f.z = z;
    f.t = 0;
    snd.tone(300, { to: 120, dur: 0.12, type: "triangle" });
  };
  const drop = (x: number, z: number, vx = 0, vz = 0) => {
    const b = rocks[nextRock++ % 8];
    b.g.position.set(x, H(x, z) + 3.4, z);
    b.v.set(vx, 0, vz);
    b.life = 14;
  };
  const HOT: Record<number, [number, number, number]> = {
    1: [-54, 1.5, 26],
    3: [-14, 7, 17],
    5: [10, 4, 25],
    6: [21, 4, 1.6],
    7: [36, 4.4, -22.5],
    8: [54, 5, -30],
    9: [54, 4, 4],
    11: [62.6, 16, 30.6],
  };

  function poke(i: number) {
    pokeT = 0;
    snd.tone(180, { to: 90, dur: 0.12, gain: 0.15 });
    if (i === 1) {
      fire = fire > 0.5 ? 0 : 1.6;
      o.say(fire ? "The fire is lit" : "The fire is out");
      snd.noise({ dur: 0.7, freq: 700, gain: 0.12 });
    }
    if (i === 2) {
      drop(PEAKS[0][0] - 0.6, PEAKS[0][1] + 1.6, -1.5, 5);
      drop(PEAKS[1][0] + 0.4, PEAKS[1][1] + 1, 1.5, 4);
      o.say("Two boulders on their way");
      snd.noise({ dur: 1.4, freq: 90, to: 220, gain: 0.3 });
    }
    if (i === 3) {
      beaconT = 0;
      o.say("The second beacon answers");
      [523, 659, 784].forEach((f, k) => snd.tone(f, { delay: k * 0.12, dur: 0.5 }));
    }
    if (i === 4) {
      cityT = 0;
      [0, 1, 2, 3].forEach((k) => snd.tone(330 + k * 80, { delay: k * 0.16, dur: 0.2, type: "triangle" }));
    }
    if (i === 5) {
      doorT = doorT ? 0 : 1;
      [0, 0.14].forEach((d) => snd.noise({ delay: d, dur: 0.06, freq: 300, gain: 0.4 }));
    }
    if (i === 6) {
      armT = armT ? 0 : 1;
      snd.noise({ dur: 0.5, freq: 400, to: 900, gain: 0.12 });
    }
    if (i === 7) {
      watchT = 0;
      for (let k = 0; k < 8; k++) snd.tone(1800, { delay: k * 0.24, dur: 0.02, gain: 0.12, type: "square" });
      snd.tone(1320, { delay: 1.9, dur: 0.6 });
    }
    if (i === 8) {
      holdT = holdT ? 0 : 1;
      o.say(holdT ? "All 50 strands held" : "All 50 strands released");
      snd.noise({ dur: 1.2, freq: 900, to: holdT ? 200 : 2400, gain: 0.15 });
    }
    if (i === 9) {
      twin.on = !twin.on;
      o.say(twin.on ? "One goes up, the other follows" : "Both settle back");
      snd.tone(392, { dur: 0.3 });
      snd.tone(392, { dur: 0.3, delay: 0.22 });
    }
    if (i === 10) shake((grove + 1) % 5, false);
    if (i === 11) {
      pageT = pageT > 0.5 ? 0 : 1;
      snd.noise({ dur: 0.35, freq: 2500, to: 900, gain: 0.12 });
    }
  }
  function shake(g: number, own = true) {
    shakeG = own ? g : grove;
    shakeT = 0;
    snd.noise({ dur: 0.6, freq: 3200, gain: 0.08, q: 0.6 });
  }
  function serpent() {
    eggT = 0;
    [98, 92, 110, 82].forEach((f, k) =>
      snd.tone(f, { delay: k * 0.3, dur: 0.6, type: "sawtooth", gain: 0.12 }),
    );
    o.say("Something undocumented surfaces");
  }

  /* --- pointer --- */
  let last = { x: 0, y: 0, t: 0 },
    downAt = { x: 0, y: 0, t: 0 },
    pid = -1;
  const onMove = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.in = true;
    if (bal.held && e.pointerId === pid) {
      const dt = Math.max(0.008, (e.timeStamp - last.t) / 1000),
        dist = camera.position.distanceTo(bal.p),
        k = (2 * dist * Math.tan((FOV * Math.PI) / 360)) / h,
        dx = (e.clientX - last.x) * k,
        dy = -(e.clientY - last.y) * k;
      W.set(1, 0, 0)
        .applyQuaternion(camera.quaternion)
        .multiplyScalar(dx)
        .add(V.set(0, 1, 0).applyQuaternion(camera.quaternion).multiplyScalar(dy));
      bal.p.add(W);
      bal.v.lerp(W.divideScalar(dt), 0.5).clampLength(0, 60);
    }
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp };
  };
  const near = (e: PointerEvent) => {
    const [bx, by, bz] = scr(bal.p);
    return (
      bz < 1 &&
      Math.hypot(e.clientX - bx, e.clientY - by) < Math.max(44, (h * 2.4) / camera.position.distanceTo(bal.p))
    );
  };
  const onDown = (e: PointerEvent) => {
    if (e.button || !e.isPrimary) return; // no second finger, no right click
    onMove(e);
    downAt = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    pid = e.pointerId;
    if (near(e)) {
      bal.held = true;
      canvas.setPointerCapture(pid);
      return;
    }
    if (e.pointerType === "mouse" && (tool === "raise" || tool === "lower") && !hot(e)) {
      pushing = cast(e.clientX, e.clientY);
      if (pushing) canvas.setPointerCapture(pid);
    }
  };
  const hot = (e: PointerEvent) => {
    const i = Math.round(step),
      q = HOT[i];
    if (!q) return false;
    const [x, y] = scr(W.set(q[0], q[1], q[2]));
    return Math.hypot(e.clientX - x, e.clientY - y) < (w < 820 ? 52 : 80);
  };
  const onUp = (e: PointerEvent) => {
    if (pid !== e.pointerId) return;
    pid = -1;
    const tap = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 9;
    if (bal.held) {
      bal.held = false;
      if (tap) {
        bal.v.y += 9;
        snd.noise({ dur: 0.6, freq: 500, gain: 0.15 });
      }
      return;
    }
    const was = pushing;
    pushing = false;
    if (!tap) return;
    if (!was && hot(e)) return poke(Math.round(step));
    if (!cast(e.clientX, e.clientY)) return;
    const { x, z } = ptr.at;
    if (step < 0.4 && x < -46 && z < -28) return serpent();
    if (tool === "flag") plant(x, z);
    else if (tool === "boulder") drop(x, z);
    else {
      brushAt(x, z, tool === "raise" ? 1.7 : -1.7);
      snd.tone(tool === "raise" ? 140 : 220, { to: tool === "raise" ? 260 : 90, dur: 0.25 });
    }
  };
  const cancel = () => {
      bal.held = pushing = false;
      pid = -1;
    },
    leave = () => {
      ptr.in = false;
    };
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("pointerleave", leave);
  const rose = o.dial?.querySelector<SVGElement>("[data-rose]");

  /* --- camera --- */
  const track = new THREE.CatmullRomCurve3(
      CAMS.map((c) => new THREE.Vector3(c.x, c.y, c.z)),
      false,
      "catmullrom",
      0.5,
    ),
    at = new THREE.Vector3(),
    eye = new THREE.Vector3();
  const EGG: Cam = { x: -60, y: 2, z: -36, az: 0, el: 0.34, w: 26, h: 15 };
  /** How far back the camera stands to fit a view into the free part of the screen. */
  const dist = (c: Cam, phone: boolean, fw: number, fh: number) => {
    const T = Math.tan((FOV * Math.PI) / 360) * 2;
    return Math.max(
      (phone && c.ph ? c.ph : c.h) / (T * fh),
      (phone && c.pw ? c.pw : c.w) / (T * camera.aspect * fw),
    );
  };
  /** A phone held sideways has its card at the side, like a desktop. */
  const low = () => h < 500 && w > h,
    upright = () => w / h < 1 || (w < 820 && !low());
  const setCam = (st: number) => {
    const phone = upright(),
      i = Math.min(10, Math.floor(st)),
      f = smooth(span(st - i, 0.17, 0.83)),
      a = CAMS[i],
      b = CAMS[i + 1],
      mid = Math.sin(Math.PI * f),
      local = st - Math.round(st);
    const fw = phone ? 0.94 : 1 - clamp((Math.min(416, w * 0.36) + Math.min(72, w * 0.04) + 24) / w, 0, 0.5),
      tablet = phone && w >= 600 && h >= 860,
      fh = phone ? (tablet ? 0.4 : 0.36) : 0.74;
    const eg = o.reduced
      ? eggT < 5.6
        ? 1
        : 0
      : smooth(span(eggT, 0, 1.4)) * (1 - smooth(span(eggT, 5.6, 7)));
    track.getPoint((i + f) / 11, at);
    if (phone) at.x += ((a.px ?? a.x) - a.x) * (1 - f) + ((b.px ?? b.x) - b.x) * f;
    at.lerp(V.set(EGG.x, EGG.y, EGG.z), eg);
    let d = lerp(dist(a, phone, fw, fh), dist(b, phone, fw, fh), f) * (1 - mid * (i ? 0.06 : 0));
    d = lerp(d, dist(EGG, phone, fw, fh), eg);
    const el = lerp(
        lerp((phone && a.pel) || a.el, (phone && b.pel) || b.el, f) + mid * (i ? 0.07 : -0.1),
        0.34,
        eg,
      ),
      az =
        lerp(a.az, b.az, f) +
        (o.reduced ? 0 : local * 0.55 * (1 - mid * 0.6) * (i || st > 0.5 ? 1 : 0.3)) +
        yaw +
        (ptr.in && !phone && !o.reduced ? (ptr.x / w - 0.5) * -0.05 : 0);
    eye.set(
      at.x + Math.sin(az) * Math.cos(el) * d,
      at.y + Math.sin(el) * d,
      at.z + Math.cos(az) * Math.cos(el) * d,
    );
    eye.y = Math.max(eye.y, H(eye.x, eye.z) + 2.4);
    camera.position.copy(eye);
    camera.lookAt(at);
    camera.updateMatrixWorld();
    const side = (k: number) => (k % 2 ? 1 : -1),
      sx = phone ? 0 : (lerp(side(i), side(i + 1), f) * (1 - fw) * w) / 2,
      sy = phone ? h * 0.5 - innerHeight * (tablet ? 0.3 : 0.265) : -h * 0.005; // where the subject sits beside its card
    camera.setViewOffset(w, h, sx, sy, w, h);
    U.uFar.value = Math.max(38, d);
    return d;
  };

  const placed: number[] = [];
  const updatePins = () => {
    placed.length = 0;
    const sel = Math.round(step),
      on = Math.abs(step - sel) < 0.3 && rise > 0.6 && eggT > 6;
    PINS.forEach((p, i) => {
      const el = o.pins[i];
      if (!el) return;
      const show =
        on &&
        p.stop === sel &&
        (p.group === undefined || p.group === grove) &&
        (p.kind !== "city" || cityT > 0.3);
      if (!show) {
        if (el.style.opacity !== "0") el.style.opacity = "0";
        return;
      }
      const [px, py] = scr(W.set(p.x, H(p.x, p.z) + p.up, p.z)),
        hw = el.offsetWidth / 2 + 6,
        hh = el.offsetHeight + 4,
        x = clamp(px, hw, w - hw);
      let y = Math.max(
        py - 14,
        hh +
          (low()
            ? Math.abs(x - w / 2) < hw + 40
              ? 74
              : 0
            : x + hw > w - (w < 820 ? 102 : 160)
              ? 100
              : w < 820
                ? 62
                : x - hw < 312
                  ? 74
                  : 0),
      ); // clear of the compass and the tools
      for (let n = 0; n < 8; n++) {
        let hit = false;
        for (let k = 0; k < placed.length; k += 4)
          if (
            Math.abs(x - placed[k]) < hw + placed[k + 2] - 6 &&
            Math.abs(y - placed[k + 1]) < Math.max(hh, placed[k + 3])
          ) {
            y = placed[k + 1] + (w < 820 ? hh : -placed[k + 3]);
            hit = true;
          }
        if (!hit) break;
      }
      placed.push(x, y, hw, hh); // labels never cover each other
      el.style.opacity = "1";
      el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    });
  };

  const cloths = [topFlag, ...cities, ...twinFlags, ...flags];
  function frame(st: number, dt: number, time: number) {
    const t = o.reduced ? 0 : time; // nothing moves by itself under reduced motion
    step = st;
    gov.sample(dt);
    U.uTime.value = fallU.uTime.value = t;
    pokeT += dt;
    shakeT += dt;
    eggT += dt;
    cityT += dt;
    beaconT += dt;
    watchT += dt;
    if (st > 0.5 && eggT < 5.6) eggT = 5.6;
    rise = o.reduced ? (st > 0.5 ? 1 : 0.42) : 0.42 + 0.58 * smooth(span(st, 0.2, 0.86));
    U.uRise.value = rise;
    // at the start, the land under the pointer lifts out of the paper; without a pointer the lift wanders along the route
    if (st < 0.9) {
      const p = ptr.in && w > 820 && cast(ptr.x, ptr.y) ? ptr.at : null,
        a = t * 0.16;
      const tx = p ? p.x : -4 + Math.cos(a) * 26,
        tz = p ? p.z : -8 + Math.sin(a * 1.3) * 12;
      const k = booted ? 1.7 : 1e3;
      if (!booted) {
        bump.x = 0;
        bump.y = -16;
      } else {
        bump.x = damp(bump.x, tx, o.reduced ? 0 : k, dt);
        bump.y = damp(bump.y, tz, o.reduced ? 0 : k, dt);
      }
      bump.w = 640;
      bump.z = 1.5;
      dirty = true;
    }
    booted = true;
    if (yawHeld) yawV = 0;
    else {
      yawV += (-yaw * 14 - yawV * 3.2) * dt;
      yaw += yawV * dt;
    }
    if (rose) rose.setAttribute("transform", `rotate(${((yaw * 180) / Math.PI).toFixed(1)})`);
    sunS = o.reduced ? sunA : sunS + (((sunA - sunS + 540) % 360) - 180) * (1 - Math.exp(-7 * dt));
    const sa = (sunS * Math.PI) / 180;
    sun.set(Math.sin(sa) * 0.86, 0.5, -Math.cos(sa) * 0.86).normalize();
    sunLight.position.copy(sun).multiplyScalar(50);
    // push the land
    U.uBrush.value.w = 0;
    if (ptr.in && !bal.held && w > 820 && (tool === "raise" || tool === "lower") && cast(ptr.x, ptr.y)) {
      U.uBrush.value.set(ptr.at.x, ptr.at.z, 2.6, 0.75);
      if (pushing) {
        brushAt(ptr.at.x, ptr.at.z, (tool === "raise" ? 6 : -6) * dt);
        if (Math.random() < 0.1) snd.noise({ dur: 0.2, freq: 160, gain: 0.2 });
      }
    }
    if (pushLive && !pushing) {
      let any = 0;
      const k = Math.exp(-dt / 9);
      for (let i = 0; i < push.length; i++)
        if (push[i]) {
          push[i] *= k;
          if (Math.abs(push[i]) < 0.01) push[i] = 0;
          else any = 1;
        }
      pushLive = !!any;
      pushDirty = dirty = true;
    }
    const ty = twin.on ? 3.4 : 0;
    if (Math.abs(ty - twin.y) + Math.abs(twin.v) > 0.003) {
      const b = twin.y;
      twin.v += ((ty - twin.y) * 60 - twin.v * 5) * dt;
      twin.y += twin.v * dt;
      brushAt(48.5, 4, twin.y - b, 4.2);
    }
    if (Math.abs(twin.y - twin.late) > 0.003) {
      const b = twin.late;
      twin.late = damp(b, twin.y, 3.4, dt);
      brushAt(59.5, 4, twin.late - b, 4.2);
    }
    if (twin.on) pushLive = false;
    if (pushDirty) {
      pushDirty = false;
      for (let i = 0; i < push.length; i++) pushD[i] = push[i] ? half(push[i]) : 0;
      pushT.needsUpdate = true;
    }
    if (dirty || rise !== lastRise || shakeT < 2.5) {
      layTrees();
      lastRise = rise;
      dirty = false;
    }
    for (const s of stand) {
      s.g.position.set(s.x, H(s.x, s.z) + s.dy, s.z);
      // anything the camera is about to fly through shrinks out of its way
      const ri =
        clamp(riseAt(s.x, s.z) * 1.2 - 0.2) * smooth(span(camera.position.distanceTo(s.g.position), 5, 11));
      s.g.scale.setScalar(Math.max(0.001, s.s * ri));
    }
    // props
    const fl = 0.85 + Math.sin(t * 13) * 0.1 + Math.sin(t * 21) * 0.08;
    camp.fire.scale.setScalar(Math.max(0.001, damp(camp.fire.scale.x, fire * fl, 6, dt)));
    beacons.forEach((b, n) => {
      const bt = beaconT - n * 0.9,
        lit = bt > 0 && bt < 6;
      b.fire.scale.setScalar(damp(b.fire.scale.x, (lit ? 1.7 : 0.7) * fl, 5, dt));
      b.rings.forEach((m, k) => {
        const q = (((bt * 0.6 - k * 0.33) % 1) + 1) % 1;
        m.scale.setScalar(0.5 + q * 5);
        (m.material as THREE.MeshBasicMaterial).opacity = lit && bt * 0.6 > k * 0.33 ? (1 - q) * 0.9 : 0;
      });
    });
    door = damp(door, doorT, 5, dt);
    hut.door.rotation.y = -door * 1.9;
    hut.smoke.forEach((m, k) => {
      const q = (t * 0.16 + k / 4) % 1;
      m.position.set(1.2 + q * 1.6, 4.5 + q * 2.8, -0.5);
      m.scale.setScalar(Math.max(0.01, Math.sin(q * Math.PI) * (0.6 + q)));
    });
    arm = damp(arm, armT, 4, dt);
    gate.arm.rotation.z = arm * 1.3;
    watch.hand.rotation.z = -(clamp(watchT, 0, 1.9) / 10) * Math.PI * 2 * (watchT < 90 ? 1 : 0);
    watch.top.position.y = 2.45 - 0.2 * Math.max(0, 1 - watchT * 5);
    hold = damp(hold, holdT, 1.8, dt);
    fallU.uHold.value = hold;
    falls.scale.y = Math.max(0.001, rise);
    sluice.g.position.y = 8.55 * rise;
    // the wheel lets the boards down one after the other, and each one stops its strand
    sluice.wheel.rotation.z = -hold * 7;
    for (let i = 0; i < 50; i++) {
      const a = (i + 0.5) / 50,
        shut = clamp((hold * 1.8 - a * 0.8) * 5);
      M.makeTranslation(a * 8.4 - 4.2, 1.35 - shut * 1, 0.24);
      sluice.boards.setMatrixAt(i, M);
    }
    sluice.boards.instanceMatrix.needsUpdate = true;
    const wet = clamp(1.6 - hold * 1.7) * smooth(span(rise, 0.5, 1)) * +(Math.abs(st - 8) < 3.2);
    for (let i = 0; i < 34; i++) {
      const q = (t * (0.5 + (i % 5) * 0.09) + i * 0.618) % 1,
        s = wet * Math.sin(Math.PI * q) * (0.7 + (i % 4) * 0.28) + 1e-4;
      M.makeScale(s, s * 0.8, s);
      M.setPosition(
        54 + (((i * 0.381) % 1) - 0.5) * 9.4,
        0.1 + q * 1.5,
        -28.9 + ((i * 0.77) % 1) * 1.1 + q * 0.7,
      );
      spray.setMatrixAt(i, M);
    }
    spray.instanceMatrix.needsUpdate = true;
    page = damp(page, pageT, 5, dt);
    book.leaf.rotation.z = page * (Math.PI - 0.06) + 0.03;
    for (const f of cloths) f.cloth.rotation.y = Math.sin(t * 2.4 + f.g.position.x) * 0.3;
    cities.forEach((f, k) => {
      const q = span(cityT, k * 0.16, k * 0.16 + 0.5);
      f.g.position.y += (1 - smooth(q)) * 7 - Math.sin(q * Math.PI * 3) * 0.3 * (1 - q);
      if (cityT < k * 0.16) f.g.scale.setScalar(0.001);
    });
    for (const f of flags)
      if (f.t >= 0) {
        f.t += dt;
        const q = clamp(f.t * 3),
          y = (1 - q * q) * 6;
        f.g.position.set(f.x, H(f.x, f.z) + y - 0.15, f.z);
        f.g.rotation.z = Math.sin(f.t * 22) * 0.3 * Math.exp(-f.t * 4);
      }
    for (const b of rocks)
      if (b.life > 0) {
        b.life -= dt;
        const p = b.g.position,
          e = 0.4,
          g0 = H(p.x, p.z);
        b.v.y -= 22 * dt;
        if (p.y - 1 <= g0) {
          const nx = H(p.x - e, p.z) - H(p.x + e, p.z),
            nz = H(p.x, p.z - e) - H(p.x, p.z + e);
          if (b.v.y < -5) {
            snd.noise({ dur: 0.15, freq: 180, gain: clamp(-b.v.y / 30, 0.05, 0.4) });
            b.v.y *= -0.38;
          } else b.v.y = Math.max(b.v.y, 0);
          b.v.x += nx * 11 * dt;
          b.v.z += nz * 11 * dt;
          const fr = Math.exp(-0.55 * dt);
          b.v.x *= fr;
          b.v.z *= fr;
          p.y = Math.max(p.y, g0 + 1);
        }
        p.addScaledVector(b.v, dt);
        W.set(b.v.z, 0, -b.v.x);
        const sp = W.length();
        if (sp > 0.05) b.g.rotateOnWorldAxis(W.divideScalar(sp), (sp * dt) / 1.15);
        if (Math.abs(p.x) > LX || Math.abs(p.z) > LZ || b.life <= 0) {
          b.life = 0;
          p.y = -50;
        }
      }
    serp.g.position.y = lerp(-9, 0, smooth(span(eggT, 0.7, 1.9)) * (1 - smooth(span(eggT, 5.4, 6.6))));
    serp.humps.forEach((m, k) => {
      m.position.y = Math.sin(t * 2.4 - k * 1.1) * 0.7 - 0.3;
    });
    serp.head.rotation.z = Math.sin(t * 1.7) * 0.08;
    serp.jaw.rotation.z = 0.18 + Math.max(0, Math.sin(t * 5)) * 0.35;
    const d = setCam(st);
    // the balloon keeps to a corner of the view, on a soft spring, so a flick sends it off and it drifts home
    const ph = upright(),
      stop = Math.round(st),
      bd = d * 0.72;
    // a free corner of the screen, away from the card, the compass and the peak labels
    const bx = ph ? (stop > 1 && stop < 5 ? 0.09 : 0.9) : stop % 2 ? 0.07 : stop ? 0.93 : 0.9,
      by = ph ? (stop > 1 && stop < 5 ? 0.29 : 0.24) * (innerHeight / h) : stop % 2 ? 0.42 : 0.29;
    W.set(bx * 2 - 1, 1 - by * 2, 0.5)
      .unproject(camera)
      .sub(camera.position);
    W.multiplyScalar(bd / Math.max(1e-3, W.dot(V.set(0, 0, -1).applyQuaternion(camera.quaternion))));
    bal.home.copy(W.add(camera.position));
    bal.home.y += Math.sin(t * 0.8) * 0.25;
    const bs = (bd / 62) * (ph ? 0.62 : 1);
    if (!balloon.userData.on || (o.reduced && !bal.held)) {
      balloon.userData.on = true;
      bal.p.copy(bal.home);
    }
    if (!bal.held) {
      bal.v.addScaledVector(W.copy(bal.home).sub(bal.p), 3 * dt).multiplyScalar(Math.exp(-1.9 * dt));
      bal.p.addScaledVector(bal.v, dt);
    }
    balloon.position.copy(bal.p);
    balloon.scale.setScalar(bs * 1.15);
    balloon.rotation.set(
      clamp((bal.v.z * -0.02) / bs, -0.5, 0.5),
      t * 0.15,
      clamp((bal.v.x * 0.02) / bs, -0.5, 0.5),
    );
    canvas.style.cursor = bal.held
      ? "grabbing"
      : tool === "raise" || tool === "lower"
        ? "crosshair"
        : "pointer";
    updatePins();
    renderer.render(scene, camera);
  }
  /* For the tests: where a point of the map is on screen, and how far the moving parts have gone. */
  Object.assign(canvas, {
    atlas: {
      spot: (x: number, z: number, up = 0) => [...scr(W.set(x, H(x, z) + up, z))].slice(0, 2),
      hot: () => (HOT[Math.round(step)] ? [...scr(W.set(...HOT[Math.round(step)]))].slice(0, 2) : null),
      balloon: () => [...scr(bal.p)].slice(0, 2),
      height: (x: number, z: number) => H(x, z),
      state: () => ({
        step,
        fire: camp.fire.scale.x,
        beacon: beacons.map((b) => b.fire.scale.x),
        door,
        arm,
        watch: watch.hand.rotation.z,
        hold,
        twin: [twin.y, twin.late],
        shake: shakeT,
        page,
        city: cityT,
        flags: flags.filter((f) => f.t >= 0).length,
        rocks: rocks.filter((b) => b.life > 0).map((b) => b.g.position.toArray()),
        serpent: serp.g.position.y,
        yaw,
        sun: [sun.x, sun.z],
      }),
    },
  });
  setCam(0);
  await warmUp(renderer, scene, camera);
  return {
    frame,
    poke,
    shake,
    serpent,
    setTool(t: Tool) {
      tool = t;
    },
    setGrove(g: number) {
      grove = g;
    },
    setSun(a: number) {
      sunA = a;
    },
    compass(deg: number, held: boolean) {
      yawHeld = held;
      yaw += (deg * Math.PI) / 180;
    },
    dispose() {
      removeEventListener("resize", size);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("pointerleave", leave);
      scene.traverse((q) => {
        const m = q as THREE.Mesh;
        m.geometry?.dispose();
        if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose());
      });
      [landT, pushT, inkT, tt].forEach((x) => x.dispose());
      P.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
export type Engine = NonNullable<Awaited<ReturnType<typeof createEngine>>>;
