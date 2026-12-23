import * as THREE from "three";
import {
  clamp,
  createDprGovernor,
  damp,
  isTouch,
  lerp,
  prefersReducedMotion,
  rng,
  smooth,
  span,
} from "../../_shared/kit";
import { warmUp } from "../../_shared/three";
import { SCENE_IDS, type Place, type SceneId } from "../timeline";
import * as G from "./glsl";
import {
  birdGeometry,
  noiseTexture,
  palaceGeometry,
  SCENES,
  shrineGeometry,
  starlingGeometry,
  treeGeometry,
  type Look,
} from "./world";
import { buildForms, formIndex, type Form } from "./shapes";

const TW = 512,
  FOV = 42;
export type WireRow = { y: number; birds: { id: number; x: number }[] };
export type FlightHooks = {
  onRush(power: number): void;
  onPluck(row: number, power: number): void;
  onGather(on: boolean): void;
  onSun(): void;
};

THREE.ColorManagement.enabled = false;

export function createFlight(canvas: HTMLCanvasElement, grip: HTMLElement, font: string, hooks: FlightHooks) {
  const reduced = prefersReducedMotion(),
    touch = isTouch();
  // no GPU? fewer, slightly larger birds and no multisampling keep it moving
  const probe = document.createElement("canvas").getContext("webgl2"),
    dbg = probe?.getExtension("WEBGL_debug_renderer_info");
  const soft =
    !!probe &&
    !!dbg &&
    /swiftshader|llvmpipe|software/i.test(String(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL)));
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !soft, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.autoClear = true;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.3, 1400);
  const trash: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => {
    trash.push(x);
    return x;
  };

  /* ---- shared uniforms ---- */
  const v3 = () => ({ value: new THREE.Vector3() }),
    col = (h: string) => ({ value: new THREE.Color(h) }),
    num = (v = 0) => ({ value: v });
  const S = {
    uTop: col("#000"),
    uMid: col("#000"),
    uHor: col("#000"),
    uGlow: col("#000"),
    uSunDir: v3(),
    uNight: num(),
    uCloud: col("#000"),
    uSunCol: col("#000"),
    uLand: col("#000"),
    uWall: col("#000"),
    uLamps: num(),
    uTime: num(),
    uCam: v3(),
    uNoise: { value: keep(noiseTexture()) },
    uField: num(),
    uLake: { value: [new THREE.Vector4(), new THREE.Vector4()] },
    uShade: { value: new THREE.Vector4() },
  };
  const mat = (
    vs: string,
    fs: string,
    u: Record<string, THREE.IUniform> = {},
    o: THREE.ShaderMaterialParameters = {},
  ) =>
    keep(new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...S, ...u }, ...o }));

  const sky = new THREE.Mesh(
    keep(new THREE.SphereGeometry(1, 32, 24)),
    mat(G.skyVert, G.skyFrag, {}, { side: THREE.BackSide, depthWrite: false }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = 10;
  scene.add(sky);
  const groundGeo = keep(new THREE.CircleGeometry(1100, 48));
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, mat(G.groundVert, G.groundFrag));
  ground.frustumCulled = false;
  ground.renderOrder = 1;
  scene.add(ground);

  /* ---- city, trees, landmarks ---- */
  const R = rng(4);
  const cityBox = { value: new THREE.Vector3(620, 620, 0) },
    noWrap = { value: new THREE.Vector3(1e5, 1e5, 0) };
  function field(
    base: THREE.BufferGeometry,
    n: number,
    fill: (i: number, p: Float32Array, d: Float32Array) => void,
    kind: number,
    wrap: { value: THREE.Vector3 },
    mirror: boolean,
  ) {
    const g = keep(new THREE.InstancedBufferGeometry());
    g.setAttribute("position", base.getAttribute("position"));
    g.setAttribute("normal", base.getAttribute("normal"));
    if (base.index) g.setIndex(base.index);
    const p = new Float32Array(n * 4),
      d = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) fill(i, p, d);
    g.setAttribute("iPos", new THREE.InstancedBufferAttribute(p, 4));
    g.setAttribute("iDim", new THREE.InstancedBufferAttribute(d, 4));
    g.instanceCount = n;
    const make = (m: number) => {
      const mesh = new THREE.Mesh(
        g,
        mat(
          G.cityVert,
          G.cityFrag,
          { uCityBox: wrap, uMirror: num(m), uKind: num(kind) },
          { depthTest: !m, depthWrite: !m, side: m ? THREE.BackSide : THREE.FrontSide },
        ),
      );
      mesh.frustumCulled = false;
      mesh.renderOrder = m ? 2 : 4;
      scene.add(mesh);
      return mesh;
    };
    make(0);
    return mirror ? make(1) : null;
  }
  const mirrors: THREE.Object3D[] = [];
  const unit = keep(new THREE.BoxGeometry(1, 1, 1));
  unit.translate(0, 0.5, 0);
  const nB = touch ? 700 : 1050;
  const tanks: number[][] = [];
  const m1 = field(
    unit,
    nB,
    (i, p, d) => {
      const x = R() * 620,
        z = R() * 620,
        w = 6 + R() * 9,
        dd = 6 + R() * 9,
        tall = R();
      const h = 3 + R() * 6 + (tall > 0.93 ? 10 + R() * 8 : tall > 0.7 ? 5 : 0),
        yaw = ((R() * 4) | 0) * 0.4 - 0.6;
      p.set([x, z, yaw, R()], i * 4);
      d.set([w, h, dd, 0], i * 4);
      if (R() > 0.35) tanks.push([x + (R() - 0.5) * 3, z + (R() - 0.5) * 3, yaw, h]);
    },
    0,
    cityBox,
    true,
  );
  if (m1) mirrors.push(m1);
  field(
    unit,
    tanks.length,
    (i, p, d) => {
      const t = tanks[i];
      p.set([t[0], t[1], t[2], R()], i * 4);
      d.set([1.4 + R() * 1.6, 1.2 + R() * 1.4, 1.4 + R(), t[3]], i * 4);
    },
    1,
    cityBox,
    false,
  );
  const m2 = field(
    keep(treeGeometry()),
    touch ? 300 : 460,
    (i, p, d) => {
      const s = 2 + R() * 3.4;
      p.set([R() * 620, R() * 620, R() * 6, R()], i * 4);
      d.set([s, s * (0.8 + R() * 0.7), s * (0.8 + R() * 0.4), 0], i * 4);
    },
    2,
    cityBox,
    true,
  );
  if (m2) mirrors.push(m2);
  field(
    keep(shrineGeometry()),
    26,
    (i, p, d) => {
      const s = 7 + R() * 9;
      p.set([R() * 620, R() * 620, R(), R()], i * 4);
      d.set([s, s * 1.15, s, 0], i * 4);
    },
    1,
    cityBox,
    false,
  );

  /* ---- where everything is ---- */
  const N = SCENE_IDS.length,
    defs = SCENE_IDS.map((id) => SCENES[id]);
  const H: THREE.Vector3[] = defs.map(() => new THREE.Vector3()),
    P: THREE.Vector3[] = defs.map(() => new THREE.Vector3());
  const dist = new Float32Array(N),
    sx = new Float32Array(N),
    sy = new Float32Array(N),
    scl = new Float32Array(N).fill(1);
  let curve = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3()]);
  const PITCH = 0.17,
    tanF = Math.tan((FOV * Math.PI) / 360);
  // Ht is the height the page is laid out for, Cv the height of the canvas: phones paint a little further, under their address bar
  let W = 1,
    Ht = 1,
    Cv = 1,
    sheetW = 0,
    portrait = false,
    low = false;
  const roost = new THREE.Vector3();
  const dirOf = (yaw: number, o = new THREE.Vector3()) => o.set(Math.sin(yaw), 0, -Math.cos(yaw));
  const iS = SCENE_IDS.indexOf("skills"),
    iD = SCENE_IDS.indexOf("delivo"),
    iC = SCENE_IDS.indexOf("contact");

  // palace on the far shore of the first lake
  const palaceAt = new THREE.Vector4(0, 0, 0, 0.3);
  const pal = field(
    keep(palaceGeometry()),
    1,
    (_i, p, d) => {
      p.set([0, 0, 0, 0.3], 0);
      d.set([1.15, 1.15, 1.15, 0], 0);
    },
    1,
    noWrap,
    true,
  );
  if (pal) mirrors.push(pal);
  const palAttr = (pal as THREE.Mesh).geometry.getAttribute("iPos") as THREE.InstancedBufferAttribute;

  let floors: Partial<Record<SceneId, number>> = {}; // where each page starts, on phones
  function layout() {
    const f = Ht / 2 / tanF;
    let at = new THREE.Vector3(0, 0, 0);
    defs.forEach((s, i) => {
      const id = SCENE_IDS[i];
      let halfPx: number,
        cx = 0,
        cy = 0.06;
      if (portrait) {
        halfPx = W * 0.47;
        cy = id === "hero" ? 0.36 : 0.47;
        const floor = floors[id];
        if (floor) {
          const roof = 84,
            room = Math.max(120, floor - roof);
          if (id !== "hero") halfPx = Math.min(halfPx, room * 0.82);
          cy = 1 - (roof + floor - 14) / Ht;
        } // centred in the sky left above the page
      } else if (s.side === 0) {
        halfPx = id === "hero" ? Math.min(W * 0.33, Ht * 0.6) : W * 0.42;
        cy = id === "hero" ? (low ? 0.36 : 0.44) : 0;
      } else {
        halfPx = Math.min((W - sheetW) / 2 - 14, Ht * 0.6);
        cx = (-s.side * sheetW) / W;
        if (Ht < 760 && !low) cy = -0.05;
      }
      const d = clamp((f * 24.5) / halfPx, 40, 260);
      dist[i] = d;
      sx[i] = cx;
      scl[i] = s.scale ?? 1;
      const dir = dirOf(s.yaw);
      if (i > 0) {
        const mid = dirOf((defs[i - 1].yaw + s.yaw) / 2);
        at = P[i - 1].clone().addScaledVector(mid, 58);
      }
      H[i].set(at.x, s.camY, at.z);
      P[i].copy(H[i]).addScaledVector(dir, d);
      // formation height comes from tilt; the rest is a lens shift so nothing is skewed
      const lift = id === "hero" ? (portrait ? -0.25 : 0) : 0.13;
      P[i].y = s.camY + d * (Math.tan(PITCH) + lift * tanF * 2 * 0.5);
      const ndc = (Math.atan2(P[i].y - s.camY, d) - PITCH) / Math.atan(tanF);
      sy[i] = cy - ndc;
      if (id === "skills") {
        sx[i] = 0;
        sy[i] = 0;
      }
    });
    // the loose flock waits high above the wires, clear of every name
    {
      const yaw = defs[iS].yaw,
        dir = dirOf(yaw),
        wide = portrait ? W * 0.5 : low ? W * 0.36 : W * 0.36,
        D = (99 * f) / wide,
        tx = portrait ? 0.34 : 0.3,
        ty = 1 - (2 * (portrait ? 108 : low ? 60 : 128)) / Ht;
      const sideways = tx * tanF * (W / Ht),
        up = Math.sin(PITCH) + Math.cos(PITCH) * ty * tanF,
        ahead = Math.cos(PITCH) - Math.sin(PITCH) * ty * tanF;
      roost.set(
        H[iS].x + D * (dir.x * ahead + Math.cos(yaw) * sideways),
        H[iS].y + D * up,
        H[iS].z + D * (dir.z * ahead + Math.sin(yaw) * sideways),
      );
    }
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) pts.push(H[i], P[i]);
    curve = new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
    const d0 = dist[0];
    S.uLake.value[0].set(10, -d0 - 30, 190, d0 + 34);
    const dv = dirOf(defs[iD].yaw),
      c = P[iD];
    S.uLake.value[1].set(c.x + dv.x * 30, c.z + dv.z * 30, 260, dist[iD] + 110);
    palaceAt.set(portrait ? -6 : -48, -d0 * 2 - 78, 0.12, 0.3);
    palAttr.setXYZW(0, palaceAt.x, palaceAt.y, palaceAt.z, palaceAt.w);
    palAttr.needsUpdate = true;
  }

  /* ---- the flock ---- */
  const COUNT = 8192,
    live = soft ? 3800 : touch ? 5200 : 8192;
  const forms = buildForms(COUNT, TW, font);
  const posTex = keep(
    new THREE.DataTexture(forms.data, TW, forms.data.length / 4 / TW, THREE.RGBAFormat, THREE.FloatType),
  );
  posTex.minFilter = posTex.magFilter = THREE.NearestFilter;
  posTex.needsUpdate = true;
  const birds = keep(birdGeometry());
  const ids = new Float32Array(live),
    seeds = new Float32Array(live * 4),
    rs = rng(9);
  for (let i = 0; i < live; i++) {
    ids[i] = i;
    for (let k = 0; k < 4; k++) seeds[i * 4 + k] = rs();
  }
  birds.setAttribute("aId", new THREE.InstancedBufferAttribute(ids, 1));
  birds.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seeds, 4));
  birds.instanceCount = live;
  const rays = [new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1)];
  const B = {
    uPos: { value: posTex },
    uRows: num(forms.rows),
    uT: num(),
    uTv: num(),
    uBulge: num(1),
    uFA: num(),
    uFB: num(),
    uFO: num(),
    uO: num(),
    uBall: num(),
    uSpin: num(),
    uTilt: num(),
    uSway: num(),
    uSize: num(soft ? 1.0 : touch ? 0.86 : 0.74),
    uCalm: num(reduced ? 0 : 1),
    uCA: v3(),
    uCB: v3(),
    uCO: v3(),
    uBallPos: v3(),
    uRA: { value: new THREE.Vector2(1, 0) },
    uRB: { value: new THREE.Vector2(1, 0) },
    uRO: { value: new THREE.Vector2(1, 0) },
    uLoose: { value: new THREE.Vector2() },
    uScA: num(1),
    uScB: num(1),
    uTurnA: num(),
    uTurnB: num(),
    uRayO: v3(),
    uRayD: { value: rays },
    uFear: { value: [0, 0, 0] },
    uInk: col("#17142a"),
    uPale: col("#fbeeda"),
    uAccent: col("#a83a3c"),
    uTone: num(),
  };
  const flock = new THREE.Mesh(
    birds,
    mat(
      (soft ? "#define SOFT\n" : "") + G.birdVert(TW),
      G.birdFrag,
      { ...B, uMirror: num(0) },
      { side: THREE.DoubleSide },
    ),
  );
  flock.frustumCulled = false;
  flock.renderOrder = 5;
  scene.add(flock);
  const ghost = new THREE.Mesh(
    birds,
    mat(
      (soft ? "#define SOFT\n" : "") + G.birdVert(TW),
      G.birdFrag,
      { ...B, uMirror: num(1) },
      { side: THREE.DoubleSide, depthTest: false, depthWrite: false },
    ),
  );
  ghost.frustumCulled = false;
  ghost.renderOrder = 3;
  scene.add(ghost);
  mirrors.push(ghost);

  /* ---- close-up birds ---- */
  const star = keep(starlingGeometry());
  const flockOf = (n: number, u: Record<string, THREE.IUniform>) => {
    const g = keep(new THREE.InstancedBufferGeometry());
    for (const k of ["position", "normal", "aFlap"]) g.setAttribute(k, star.getAttribute(k));
    const p = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4),
      q = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    p.setUsage(THREE.DynamicDrawUsage);
    q.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("iPos", p);
    g.setAttribute("iPose", q);
    g.instanceCount = n;
    const mesh = new THREE.Mesh(g, mat(G.propVert, G.propFrag, u, { side: THREE.DoubleSide }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    scene.add(mesh);
    return { mesh, p, q };
  };
  const falcon = flockOf(1, { uBody: col("#7a3f35"), uSheen: col("#e8a070"), uSpeck: num(0) });
  const perched = flockOf(48, { uBody: col("#1c1830"), uSheen: col("#5f7f8d"), uSpeck: num(1) });
  perched.mesh.visible = false;

  /* ---- telegraph wires ---- */
  const wireRoot = new THREE.Group();
  wireRoot.visible = false;
  scene.add(wireRoot);
  const wireMat = mat(G.wireVert, G.wireFrag, { uBody: col("#1d1830") }, { side: THREE.DoubleSide });
  type Wire = { y: number; geo: THREE.BufferGeometry; amp: number; t: number; at: number; f: number };
  let wires: Wire[] = [];
  let sitters: { id: number; x: number; row: number; fly: number; hop: number; hv: number; seed: number }[] =
    [];
  let wireGeos: THREE.BufferGeometry[] = [];
  const WD = 30,
    SEG = 72;
  let halfW = 1,
    halfH = 1,
    lastRows: WireRow[] = [];
  let floorPx = Infinity;
  const sag = (u: number) => -(1 - u * u) * halfH * 0.018;
  const wireY = (w: Wire, u: number) =>
    w.y +
    sag(u) +
    w.amp *
      Math.sin((u * 0.5 + 0.5) * Math.PI) *
      Math.cos(w.t * w.f) *
      Math.exp(-w.t * 1.9) *
      (1 + 0.35 * Math.sin(u * 9 + w.at));
  let birdPx = 50,
    panU = 0;
  function setWires(rows: WireRow[], px = birdPx, floor = floorPx) {
    lastRows = rows;
    birdPx = px;
    floorPx = floor;
    panU = 0;
    wireGeos.forEach((g) => g.dispose());
    wireGeos = [];
    wireRoot.clear();
    wires = [];
    sitters = [];
    if (!rows.length) return;
    halfH = WD * tanF;
    halfW = halfH * (W / Ht);
    wireRoot.position.copy(H[iS]);
    wireRoot.rotation.set(PITCH, -defs[iS].yaw, 0, "YXZ");
    wireRoot.updateMatrixWorld();
    const poleX = portrait ? halfW * 0.985 : halfW * 0.965,
      th = portrait ? 0.045 : 0.05;
    const mk = (g: THREE.BufferGeometry) => {
      wireGeos.push(g);
      wireRoot.add(Object.assign(new THREE.Mesh(g, wireMat), { frustumCulled: false, renderOrder: 5 }));
    };
    rows.forEach((r, ri) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((SEG + 1) * 6), 3));
      const idx: number[] = [];
      for (let i = 0; i < SEG; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      g.setIndex(idx);
      mk(g);
      wires.push({ y: (1 - (2 * r.y) / Ht) * halfH, geo: g, amp: 0, t: 9, at: 0, f: 26 - ri * 2.2 });
      r.birds.forEach((b) =>
        sitters.push({
          id: b.id,
          x: ((2 * b.x) / W - 1) * halfW,
          row: ri,
          fly: -1,
          hop: 0,
          hv: 0,
          seed: (b.id * 0.618) % 1,
        }),
      );
    });
    const top = wires[0].y + 1.3;
    for (const s of [-1, 1]) {
      const pole = new THREE.CylinderGeometry(0.2, 0.3, top + 40, 7);
      pole.translate(s * poleX, (top - 40) / 2, -WD);
      mk(pole);
      wires.forEach((w) => {
        const arm = new THREE.BoxGeometry(portrait ? 0.7 : 1.9, 0.15, 0.2);
        arm.translate(s * poleX, w.y - 0.16, -WD + 0.05);
        mk(arm);
        const ins = new THREE.CylinderGeometry(0.1, 0.14, 0.32, 6);
        ins.translate(s * (poleX - (portrait ? 0.25 : 0.72)), w.y + 0.04, -WD + 0.05);
        mk(ins);
      });
    }
    wires.forEach((w) => drawWire(w, th));
  }
  function drawWire(w: Wire, th = 0.05) {
    const a = w.geo.getAttribute("position") as THREE.BufferAttribute,
      arr = a.array as Float32Array;
    for (let i = 0; i <= SEG; i++) {
      const u = (i / SEG) * 2 - 1,
        x = u * halfW * 1.02,
        y = wireY(w, u),
        o = i * 6;
      arr[o] = x;
      arr[o + 1] = y - th;
      arr[o + 2] = -WD;
      arr[o + 3] = x;
      arr[o + 4] = y + th * 0.4;
      arr[o + 5] = -WD;
    }
    a.needsUpdate = true;
  }
  function pluck(row: number, power: number) {
    const w = wires[row];
    if (!w) return;
    w.amp = clamp(power, 0.15, 1) * 0.95;
    w.t = 0;
    w.at = Math.random() * 6;
    sitters.forEach((b) => {
      if (b.row === row && b.fly < 0) b.hv = 5 + 5 * power * (0.6 + b.seed * 0.6);
    });
    hooks.onPluck(row, power);
  }
  function flyOff(id: number) {
    const b = sitters.find((q) => q.id === id);
    if (!b || b.fly >= 0) return;
    b.fly = 0;
    const w = wires[b.row];
    if (w) {
      w.amp = 0.45;
      w.t = 0;
    }
    // the take-off shakes the wire: neighbours hop, the nearest most
    sitters.forEach((q) => {
      if (q !== b && q.row === b.row && q.fly < 0) q.hv = 8 / (1 + Math.abs(q.x - b.x) * 0.35);
    });
  }

  /* ---- pointer ---- */
  const ptr = {
    x: 0,
    y: 0,
    lx: 0,
    ly: 0,
    act: 0,
    seen: false,
    down: false,
    mode: "" as "" | "wait" | "gather" | "turn" | "sun",
    t: 0,
    sx: 0,
    sy: 0,
    vx: 0,
    vy: 0,
  };
  const sm = [0, 1, 2].map(() => new THREE.Vector2());
  let turn = 0,
    ball = 0,
    ballV = 0,
    spin = 0,
    spinV = 0,
    tilt = 0,
    tiltV = 0;
  const sunOff = new THREE.Vector2(),
    sunAt = { az: 0, alt: 0, sx: -9, sy: -9 };
  let sunHover = false;
  let over: { form: Form; t: number; dur: number } | null = null,
    o = 0;
  let cur: Place = { i: 0, t: 0, h: 0, m: 0 };
  const rect = () => canvas.getBoundingClientRect();
  const toNdc = (e: PointerEvent) => {
    const r = rect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / Ht) * 2] as const;
  };
  const move = (e: PointerEvent) => {
    const [x, y] = toNdc(e);
    if (!ptr.seen) {
      ptr.seen = true;
      sm.forEach((s) => s.set(x, y));
      ptr.x = x;
      ptr.y = y;
    }
    const dx = x - ptr.x,
      dy = y - ptr.y;
    ptr.vx = dx;
    ptr.vy = dy;
    if (wireRoot.visible && cur.i === iS && !cur.t && ptr.mode !== "sun" && ptr.mode !== "gather") {
      const a = ptr.y * halfH - panU,
        b = y * halfH - panU,
        lo = Math.min(a, b),
        hi = Math.max(a, b);
      const u = clamp(x, -1, 1);
      wires.forEach((w, i) => {
        const wy = wireY(w, u);
        if (wy > lo && wy < hi && w.t > 0.16) pluck(i, clamp(Math.abs(b - a) / 2.6, 0.2, 1));
      });
      // a finger sliding along a wire strums it: vertical swipes belong to the page
      if (e.pointerType === "touch" && Math.abs(dx) > Math.abs(dy) && wires.length) {
        let k = 0;
        wires.forEach((w, i) => {
          if (Math.abs(w.y - b) < Math.abs(wires[k].y - b)) k = i;
        });
        if (Math.abs(wires[k].y - b) < 1.6 && wires[k].t > 0.35) pluck(k, 0.6);
      }
    }
    ptr.x = x;
    ptr.y = y;
    if (e.target === canvas || e.pointerType !== "touch")
      ptr.act = Math.min(1, ptr.act + Math.hypot(dx, dy) * 7);
    if (ptr.mode === "sun") {
      sunOff.x += dx * tanF * (W / Ht);
      sunOff.y += dy * tanF;
      hooks.onSun();
    } else if (ptr.mode === "wait" && Math.hypot(e.clientX - ptr.sx, (e.clientY - ptr.sy) * 0.4) > 12)
      ptr.mode = "turn";
    if (ptr.mode === "turn") {
      spinV += dx * 7;
      tiltV += -dy * 2.4;
    }
    const near = Math.hypot((x - sunAt.sx) * (W / Ht), y - sunAt.sy) < 0.2;
    if (e.target === canvas && near !== sunHover) {
      sunHover = near;
      canvas.style.cursor = near ? "grab" : "";
    }
  };
  const down = (e: PointerEvent) => {
    if (e.button > 0 || e.ctrlKey) return;
    const [x, y] = toNdc(e);
    ptr.x = x;
    ptr.y = y;
    if (!ptr.seen || e.pointerType === "touch") {
      ptr.seen = true;
      sm.forEach((s) => s.set(x, y));
    }
    ptr.down = true;
    ptr.t = 0;
    ptr.sx = e.clientX;
    ptr.sy = e.clientY;
    ptr.mode =
      e.currentTarget === grip || Math.hypot((x - sunAt.sx) * (W / Ht), y - sunAt.sy) < 0.2 ? "sun" : "wait";
    canvas.style.cursor = "grabbing";
    if (wireRoot.visible && cur.i === iS && !cur.t && ptr.mode === "wait")
      wires.forEach((w, q) => {
        if (Math.abs(wireY(w, clamp(x, -1, 1)) - y * halfH + panU) < (e.pointerType === "touch" ? 0.8 : 0.35))
          pluck(q, 0.8);
      });
    if (ptr.mode === "sun")
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* synthetic pointer */
      }
  };
  const up = () => {
    if (ptr.mode === "gather") {
      ballV = -9;
      hooks.onGather(false);
      hooks.onRush(1);
    }
    ptr.down = false;
    ptr.mode = "";
    canvas.style.cursor = "";
  };
  const menu = (e: Event) => {
    if (touch) e.preventDefault();
  };
  canvas.addEventListener("contextmenu", menu);
  window.addEventListener("pointermove", move, { passive: true });
  canvas.addEventListener("pointerdown", down);
  grip.addEventListener("pointerdown", down);
  grip.addEventListener("contextmenu", menu);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  window.addEventListener("blur", up);

  /* ---- frame ---- */
  const looks = defs.map((d) => d.look),
    ca = new THREE.Color(),
    cb = new THREE.Color(),
    tmp = new THREE.Vector3(),
    tmp2 = new THREE.Vector3(),
    eul = new THREE.Euler(0, 0, 0, "YXZ");
  const mixC = (u: { value: THREE.Color }, k: keyof Look, a: Look, b: Look, t: number) => {
    u.value.copy(ca.set(a[k] as string)).lerp(cb.set(b[k] as string), t);
  };
  let slow = 0,
    lastT = 0,
    lastI = 0,
    yawS = 0,
    roll = 0,
    time = 0,
    fx = 0,
    fy = 0,
    fyaw = 0,
    fopen = 1,
    lookKey = "";
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      if (W > 1) renderer.setSize(W, Cv, false);
    },
    soft ? { min: 0.5, max: 0.75 } : { min: 0.6, max: 1.75 },
  );

  function frame(dt: number, place: Place, panPx = 0) {
    if (!reduced) time += dt;
    S.uTime.value = time;
    cur = place;
    gov.sample(dt);
    dt = Math.min(dt, 0.045);
    const { i, t, h, m } = place,
      j = Math.min(N - 1, i + 1),
      A = defs[i],
      Z = defs[j];
    const e = smooth(t),
      k = t > 0 ? smooth(span(t, 0.1, 0.9)) : 0;
    /* camera: spline through the middle of the flock, slow orbit while resting */
    const orbA = i === iS || reduced ? 0 : (h - 0.5) * 0.2 - 0.04 * Math.sin(time * 0.17);
    const orbB = j === iS || reduced ? 0 : -0.1 - 0.04 * Math.sin(time * 0.17);
    if (t > 0) {
      curve.getPoint(Math.min(1, (i * 2 + 2 * lerp(t, e, 0.6)) / (N * 2 - 1)), cam.position);
    } else cam.position.copy(H[i]);
    const orb = lerp(orbA, orbB, k);
    if (t < 0.5) {
      tmp.copy(H[i]).sub(P[i]);
      const c = Math.cos(orbA) - 1,
        s = Math.sin(orbA),
        w = 1 - smooth(t * 2);
      cam.position.x += (tmp.x * c + tmp.z * s) * w;
      cam.position.z += (tmp.z * c - tmp.x * s) * w;
    } else {
      tmp.copy(H[j]).sub(P[j]);
      const c = Math.cos(orbB) - 1,
        s = Math.sin(orbB),
        w = smooth(t * 2 - 1);
      cam.position.x += (tmp.x * c + tmp.z * s) * w;
      cam.position.z += (tmp.z * c - tmp.x * s) * w;
    }
    const px = reduced || touch ? 0 : sm[1].x,
      py = reduced || touch ? 0 : sm[1].y,
      still = i === iS || (j === iS && t > 0) ? 0.25 : 1;
    const yaw = lerp(A.yaw, Z.yaw, k) - orb;
    roll = damp(roll, clamp((yaw - yawS) / Math.max(dt, 0.01), -1.4, 1.4) * 0.12 * (t > 0 ? 1 : 0), 4, dt);
    yawS = yaw;
    cam.position.x += Math.cos(yaw) * px * 2.4 * still;
    cam.position.z += Math.sin(yaw) * px * 2.4 * still;
    cam.position.y += (py * 1.2 + Math.sin(time * 0.5) * 0.25) * still;
    eul.set(PITCH - py * 0.012 * still + Math.sin(t * Math.PI) * 0.03, -yaw + px * 0.018 * still, -roll);
    cam.quaternion.setFromEuler(eul);
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = -lerp(sx[i], sx[j], k);
    cam.projectionMatrix.elements[9] = -lerp(sy[i], sy[j], k);
    const kv = Ht / Cv;
    if (kv < 1) {
      cam.projectionMatrix.elements[5] *= kv;
      cam.projectionMatrix.elements[9] = cam.projectionMatrix.elements[9] * kv - (1 - kv);
    }
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
    S.uCam.value.copy(cam.position);

    /* light */
    const lk = `${i}|${j}|${k.toFixed(3)}`,
      a = looks[i],
      b = looks[j];
    if (lk !== lookKey) {
      lookKey = lk;
      mixC(S.uTop, "top", a, b, k);
      mixC(S.uMid, "mid", a, b, k);
      mixC(S.uHor, "hor", a, b, k);
      mixC(S.uGlow, "glow", a, b, k);
      mixC(S.uCloud, "cloud", a, b, k);
      mixC(S.uSunCol, "sun", a, b, k);
      mixC(S.uLand, "land", a, b, k);
      mixC(S.uWall, "wall", a, b, k);
      mixC(B.uAccent, "accent", a, b, k);
      S.uNight.value = lerp(a.night, b.night, k);
      S.uLamps.value = lerp(a.lamps, b.lamps, k);
      B.uTone.value = smooth(span(lerp(a.tone, b.tone, k), 0.3, 0.7));
      S.uField.value = lerp(A.field ?? 0, Z.field ?? 0, smooth(span(t, 0.25, 0.75)));
    }
    slow = dt >= 0.03 ? slow + 1 : Math.max(0, slow - 0.25);
    if (!soft && t > 0 && slow > 90 && birds.instanceCount > 4600) {
      birds.instanceCount = 4600;
      B.uSize.value = 0.92;
    }
    if (t > 0) {
      sunOff.x = damp(sunOff.x, 0, 2, dt);
      sunOff.y = damp(sunOff.y, 0, 2, dt);
    }
    sunAt.az =
      lerp(A.yaw + A.sun[0] * (portrait ? 0.45 : 1), Z.yaw + Z.sun[0] * (portrait ? 0.45 : 1), k) + sunOff.x;
    sunAt.alt = clamp(lerp(A.sun[1], Z.sun[1], k) + sunOff.y, -0.12, 1.1) - Math.sin(k * Math.PI) * 0.0;
    S.uSunDir.value.set(
      Math.sin(sunAt.az) * Math.cos(sunAt.alt),
      Math.sin(sunAt.alt),
      -Math.cos(sunAt.az) * Math.cos(sunAt.alt),
    );
    if (sunOff.y !== 0) {
      // dragging the sun changes the hour
      lookKey = "";
      const dusk = clamp(-sunOff.y * 2.6),
        noon = clamp(sunOff.y * 1.4);
      S.uTop.value.lerp(ca.set("#2b2a4c"), dusk * 0.6).lerp(cb.set("#b9c4dc"), noon * 0.5);
      S.uMid.value.lerp(ca.set("#7f5c8a"), dusk * 0.55).lerp(cb.set("#f6d8c4"), noon * 0.5);
      S.uHor.value.lerp(ca.set("#e08a78"), dusk * 0.6);
      S.uLand.value.lerp(ca.set("#2b2a4c"), dusk * 0.6);
      S.uLamps.value = Math.max(S.uLamps.value, dusk);
    }
    tmp.copy(cam.position).addScaledVector(S.uSunDir.value, 100).project(cam);
    sunAt.sx = tmp.z < 1 ? tmp.x : -9;
    sunAt.sy = 1 - (1 - tmp.y) / kv;

    /* formation */
    const pair = A.forms.length > 1;
    const fA = A.forms[0],
      fA2 = A.forms[A.forms.length - 1];
    const set = (c: THREE.Vector3, r: THREE.Vector2, q: number) => {
      c.copy(q === iS ? roost : P[q]);
      r.set(Math.cos(defs[q].yaw), -Math.sin(defs[q].yaw));
    };
    const queue = SCENE_IDS[i] === "ticketing";
    let T: number;
    if (t > 0) {
      B.uFA.value = formIndex(queue ? fA : fA2);
      B.uFB.value = formIndex(Z.forms[0]);
      set(B.uCA.value, B.uRA.value, i);
      set(B.uCB.value, B.uRB.value, j);
      T = span(t, 0.02, 0.98);
      B.uBulge.value = 1;
      B.uLoose.value.set(A.loose, Z.loose);
      B.uScA.value = scl[i];
      B.uScB.value = scl[j];
    } else {
      B.uFA.value = formIndex(fA);
      B.uFB.value = formIndex(pair && !queue ? fA2 : fA);
      set(B.uCA.value, B.uRA.value, i);
      set(B.uCB.value, B.uRB.value, i);
      T = pair && !queue ? m : 1;
      B.uBulge.value = queue && !over ? 0 : 0.28;
      B.uLoose.value.set(A.loose, A.loose);
      B.uScA.value = B.uScB.value = scl[i];
    }
    B.uTv.value = i === lastI ? clamp((T - lastT) / Math.max(dt, 0.008), -3, 3) : 0;
    lastT = T;
    lastI = i;
    B.uT.value = T;
    const nm = SCENE_IDS[i];
    B.uSway.value = reduced
      ? 0
      : nm === "delivo" && !t
        ? Math.sin(time * 0.9) * 0.035
        : nm === "ecommerce" && !t
          ? Math.sin(time * 9) * 0.006
          : 0;
    /* a borrowed shape: the easter egg, the envelope, the moving queue */
    if (over) {
      over.t += dt;
      const g = over.t < over.dur ? 1 : 0;
      o = damp(o, g, reduced ? 60 : 2.6, dt);
      if (!g && o < 0.01) {
        over = null;
        o = 0;
      }
      if (over) B.uFO.value = formIndex(over.form);
      B.uO.value = o;
    } else if (queue && t === 0 && !reduced) {
      B.uFO.value = formIndex("queue2");
      const q = (time * 0.42) % 1;
      B.uO.value = smooth(span(q, 0.05, 0.75));
      if (q > 0.97) B.uO.value = 1;
    } else B.uO.value = 0;
    const near = t > 0.5 ? j : i;
    set(B.uCO.value, B.uRO.value, near);

    /* hands */
    grip.style.transform =
      sunAt.sx > -8
        ? `translate(${((sunAt.sx * 0.5 + 0.5) * W).toFixed(1)}px,${((0.5 - sunAt.sy * 0.5) * Ht).toFixed(1)}px)`
        : "translate(-999px,0)";
    if (
      ptr.mode === "sun" &&
      ptr.t > 0.45 &&
      Math.hypot(ptr.x * W - (ptr.sx * 2 - W), ptr.y * Ht - (Ht - ptr.sy * 2)) < 12
    ) {
      ptr.mode = "gather";
      hooks.onGather(true);
    } // a still hold gathers, even over the sun
    if (ptr.down) {
      ptr.t += dt;
      if (ptr.mode === "wait" && ptr.t > 0.24) {
        ptr.mode = "gather";
        hooks.onGather(true);
      }
    }
    const want = ptr.mode === "gather" ? 1 : 0;
    ballV += ((want - ball) * (want ? 34 : 30) - ballV * (want ? 9 : 5.2)) * dt;
    ball = clamp(ball + ballV * dt, -0.55, 1.05);
    if (!want && Math.abs(ball) < 0.004 && Math.abs(ballV) < 0.02) ball = ballV = 0;
    B.uBall.value = ball;
    spinV += (-spin * 5 - spinV * 2.2) * dt * (ptr.mode === "turn" ? 0.3 : 1);
    spin += spinV * dt;
    // between the two shapes of one stop the flock wheels round like a door: the first shape closes to a line, the second opens out of it
    turn = t > 0 || !pair || queue ? 0 : (m - 1) * Math.PI;
    const wheel = turn !== 0;
    B.uTurnA.value = wheel ? m * Math.PI : 0;
    B.uTurnB.value = turn;
    B.uSpin.value = spin;
    if (wheel) {
      B.uBulge.value = 0.12 + 0.3 * Math.sin(m * Math.PI);
      B.uT.value = span(m, 0.18, 0.82);
    }
    tiltV += (-tilt * 7 - tiltV * 2.6) * dt;
    tilt = clamp(tilt + tiltV * dt, -0.7, 0.7);
    B.uTilt.value = tilt;
    ptr.act = damp(ptr.act, 0, ptr.down && ptr.mode !== "sun" ? 0.4 : 1.1, dt);
    const lam = [15, 6.5, 3.2];
    B.uRayO.value.copy(cam.position);
    for (let q = 0; q < 3; q++) {
      sm[q].x = damp(sm[q].x, ptr.x, lam[q], dt);
      sm[q].y = damp(sm[q].y, ptr.y, lam[q], dt);
      rays[q]
        .set(sm[q].x, 1 - (1 - sm[q].y) * kv, 0.5)
        .unproject(cam)
        .sub(cam.position)
        .normalize();
      B.uFear.value[q] = ptr.act * (1 - q * 0.26) * (1 - clamp(ball));
    }
    B.uBallPos.value.copy(cam.position).addScaledVector(rays[0], dist[near] * 0.86);

    /* the falcon itself */
    const showF = ptr.seen && (!touch || ptr.down);
    fopen = damp(fopen, showF ? 1 : 0, 6, dt);
    falcon.mesh.visible = fopen > 0.02 && !(ptr.mode === "gather");
    if (falcon.mesh.visible) {
      const vx = ptr.x - sm[0].x,
        vy = ptr.y - sm[0].y;
      fx = damp(fx, vx * 6, 8, dt);
      fy = damp(fy, vy * 5, 8, dt);
      const dF = 26;
      tmp.copy(cam.position).addScaledVector(rays[0], dF);
      const wantYaw = -yaw + (fx > 0.02 ? 1.15 : fx < -0.02 ? -1.15 : fyaw);
      if (Math.abs(fx) > 0.02) fyaw = fx > 0 ? 1.15 : -1.15;
      falcon.p.setXYZW(0, tmp.x, tmp.y - 0.4, tmp.z, 1.5 * fopen);
      falcon.q.setXYZW(
        0,
        damp(falcon.q.getX(0), wantYaw, 6, dt),
        clamp(-fy, -0.7, 0.7) - 0.25,
        1,
        0.13 + 0.0 * vx,
      );
      falcon.p.needsUpdate = falcon.q.needsUpdate = true;
    }
    /* wires */
    const wv = (i === iS || (j === iS && t > 0.35)) && wires.length > 0;
    wireRoot.visible = perched.mesh.visible = wv;
    if (wv) {
      panU = (panPx * 2 * halfH) / Ht;
      wireRoot.position
        .copy(H[iS])
        .add(
          tmp
            .set(
              -Math.sin(defs[iS].yaw) * Math.sin(PITCH),
              Math.cos(PITCH),
              Math.cos(defs[iS].yaw) * Math.sin(PITCH),
            )
            .multiplyScalar(panU),
        );
      wireRoot.updateMatrixWorld();
      const arrive = i === iS ? 1 : span(t, 0.72, 0.99);
      wires.forEach((w) => {
        w.t += dt;
        if (w.t < 3 || !w.geo.userData.drawn) {
          drawWire(w, portrait ? 0.045 : 0.05);
          w.geo.userData.drawn = true;
        }
      });
      const size = (birdPx * 2 * halfH) / Ht;
      const base = -defs[iS].yaw;
      let n = 0;
      tmp2.set(0, 0, 0);
      for (const s of sitters) {
        const land = smooth(clamp(arrive * 1.7 - s.seed * 0.7));
        s.hv -= 26 * dt;
        s.hop += s.hv * dt;
        if (s.hop < 0) {
          s.hop = 0;
          s.hv = s.hv < -4 ? -s.hv * 0.25 : 0;
        }
        if (!reduced && s.hop === 0 && Math.sin(time * 0.7 + s.seed * 60) > 0.9995) s.hv = 3;
        let fly = 1 - land;
        if (s.fly >= 0) {
          s.fly += dt;
          const f = s.fly;
          fly = f < 1.3 ? smooth(f / 1.3) : 1 - smooth(span(f, 2.6, 4));
          if (f > 4) s.fly = -1;
        }
        const u = s.x / halfW,
          side = s.seed > 0.5 ? 1 : -1;
        tmp
          .set(
            s.x + fly * side * (9 + s.seed * 10),
            wireY(wires[s.row], u) + 0.02 + s.hop * 0.5 + Math.sin(fly * 1.57) * (8 + s.seed * 7),
            -WD + fly * 9,
          )
          .applyMatrix4(wireRoot.matrixWorld);
        const dx = ptr.seen ? (sm[1].x - u) * 3.2 : side,
          shuffle = reduced ? 0 : Math.sin(time * (0.6 + s.seed) + s.seed * 40) * 0.16;
        const yw = base + (fly > 0.02 ? side * 1.2 : clamp(dx, -1.2, 1.2) + shuffle);
        const up = (0.5 - (wireY(wires[s.row], u) + panU) / halfH / 2) * Ht,
          seen = (panU ? clamp((up - 84) / 16) : 1) * clamp((floorPx - 9 - up) / 14);
        const op = clamp(fly * 9 + (s.hop > 0.12 ? 0.8 : 0));
        perched.p.setXYZW(n, tmp.x, tmp.y, tmp.z, size * seen);
        perched.q.setXYZW(n, yw, fly > 0.02 ? -0.2 : Math.sin(time * 1.3 + s.seed * 30) * 0.05, op, s.seed);
        n++;
      }
      perched.mesh.geometry && ((perched.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n);
      perched.p.needsUpdate = perched.q.needsUpdate = true;
    }
    const wet = i === 0 || j === iD || i === iD;
    mirrors.forEach((x) => (x.visible = wet));
    S.uShade.value.set(B.uCB.value.x, B.uCB.value.z + 6, i === iS ? 0 : 1, 0);
    renderer.render(scene, cam);
  }

  function resize(w: number, h: number, canvasH = h, sheet = 0, tops: Partial<Record<SceneId, number>> = {}) {
    floors = tops;
    W = w;
    Ht = h;
    Cv = canvasH;
    sheetW = sheet;
    low = h <= 480 && w / h >= 0.8;
    portrait = w / h < 0.8;
    cam.aspect = w / h;
    renderer.setPixelRatio(gov.dpr);
    renderer.setSize(w, canvasH, false);
    lookKey = "";
    layout();
    if (lastRows.length) setWires(lastRows);
  }
  const out = { x: 0, y: 0, on: false };
  // what the hands have done so far, for tests: canvas.probe()
  Object.assign(canvas, {
    probe: () => ({
      scene: SCENE_IDS[cur.i],
      t: cur.t,
      m: cur.m,
      borrowed: over?.form ?? "",
      mix: o,
      ball,
      mode: ptr.mode,
      spin,
      tilt,
      fear: ptr.act,
      falcon: falcon.mesh.visible,
      night: S.uLamps.value,
      sun: { x: (sunAt.sx * 0.5 + 0.5) * W, y: (0.5 - sunAt.sy * 0.5) * Ht, dx: sunOff.x, dy: sunOff.y },
      wires: wires.map((w) => ({
        y: (0.5 - (wireY(w, 0) + panU) / halfH / 2) * Ht,
        shake: w.t < 3 ? w.amp * Math.exp(-w.t * 1.9) : 0,
      })),
      birds: sitters.map((b, n) => ({
        id: b.id,
        row: b.row,
        fly: b.fly,
        hop: b.hop,
        yaw: perched.q.getX(n),
      })),
    }),
  });
  const proj = (v: THREE.Vector3) => {
    v.project(cam);
    out.x = (v.x * 0.5 + 0.5) * W;
    out.y = (0.5 - v.y * 0.5) * Cv;
    out.on = v.z < 1;
    return out;
  };
  return {
    /** resolves once every shader is compiled */ ready: warmUp(renderer, scene, cam),
    frame,
    resize,
    setWires,
    pluck,
    flyOff,
    /** screen position of a skill's perch */
    perch(n: number) {
      const s = sitters.find((q) => q.id === n);
      if (!s) return null;
      return proj(tmp.set(s.x, wireY(wires[s.row], s.x / halfW), -WD).applyMatrix4(wireRoot.matrixWorld));
    },
    /** screen position of a point in the current formation's own space */
    point(id: SceneId, x: number, y: number) {
      const q = SCENE_IDS.indexOf(id),
        a = defs[q].yaw;
      const cs = Math.cos(spin + turn),
        sn = Math.sin(spin + turn);
      const lx = cs * x,
        lz = -sn * x;
      return proj(
        tmp.set(
          P[q].x + Math.cos(a) * lx - Math.sin(a) * lz,
          P[q].y + y,
          P[q].z + Math.sin(a) * lx + Math.cos(a) * lz,
        ),
      );
    },
    borrow(form: Form, seconds: number) {
      over = { form, t: 0, dur: seconds };
    },
    spin(v: number) {
      spinV += v;
    },
    /** scatter without gathering first */
    burst(v = 9) {
      ballV = -v;
    },
    get contact() {
      return iC;
    },
    dispose() {
      canvas.removeEventListener("contextmenu", menu);
      window.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", down);
      grip.removeEventListener("pointerdown", down);
      grip.removeEventListener("contextmenu", menu);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("blur", up);
      wireGeos.forEach((g) => g.dispose());
      trash.forEach((x) => x.dispose());
      renderer.dispose();
    },
  };
}
export type Flight = ReturnType<typeof createFlight>;
