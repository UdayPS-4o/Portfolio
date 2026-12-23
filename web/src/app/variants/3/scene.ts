import * as THREE from "three";
import {
  clamp,
  createDprGovernor,
  createSound,
  damp,
  lerp,
  plateau,
  rng,
  smooth,
  span,
} from "../_shared/kit";
import { createReflections, warmUp } from "../_shared/three";
import { CALLOUTS } from "./callouts";
import { buildParts, SCREW_POS, type Pick } from "./parts";
import { drawScreen, type ScreenMode } from "./screen";
import { LOW, STACK, STOPS, TOTAL, type LayerId } from "./stops";

export type Region = { cx: number; cy: number; fw: number; fh: number };
type Sound = ReturnType<typeof createSound>;
export type SceneOpts = {
  canvas: HTMLCanvasElement;
  sans: string;
  mono: string;
  reduced: boolean;
  sound: Sound;
  regions: () => Region[];
  goTo: (id: string) => void;
  onEgg: () => void;
  onSkill: (name: string) => void;
  onScrews: (left: number) => void;
  callouts: { g: SVGPolylineElement; dot: SVGCircleElement; label: HTMLElement }[];
};

type L = Exclude<LayerId, "tray">;
/* assembled depth, exploded depth, home y, explode window */
const HOME: Record<L, { a: number; b: number; y: number; s: number }> = {
  screws: { a: 0.2, b: 5.4, y: 0, s: 0 },
  glass: { a: 0.2, b: 4.0, y: 0, s: 0.08 },
  display: { a: 0.1, b: 2.7, y: 0, s: 0.16 },
  frame: { a: 0, b: 1.3, y: 0, s: 0.24 },
  battery: { a: 0.0, b: 0.0, y: 0.45, s: 0.3 },
  flex: { a: -0.02, b: -1.2, y: -2.0, s: 0.34 },
  board: { a: -0.14, b: -2.5, y: 0, s: 0.38 },
  back: { a: -0.2, b: -3.9, y: 0, s: 0.42 },
};
const ORDER = Object.keys(HOME) as L[];
const ZC = 0.7; // middle of the exploded stack

const spring = (x = 0) => ({ x, v: 0, to: x, k: 170, c: 14 });
type Sp = ReturnType<typeof spring>;
const step = (s: Sp, dt: number) => {
  const n = dt > 0.03 ? 3 : 1,
    h = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += (-(s.x - s.to) * s.k - s.v * s.c) * h;
    s.x += s.v * h;
  }
};

function studioEnv(p: THREE.PMREMGenerator) {
  const s = new THREE.Scene();
  s.background = new THREE.Color("#8d8b86");
  const box = (w: number, h: number, i: number, x: number, y: number, z: number, c = "#ffffff") => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(14, 10, 5.5, 0, 14, 2);
  box(3, 14, 7, -13, 3, 6);
  box(3, 14, 5, 13, 3, 4);
  box(1.2, 12, 8, 6, 4, 13);
  box(10, 3, 4, -4, 5, -13);
  box(2, 12, 5, -9, 2, -11);
  box(9, 14, 0.04, -13, 0, -4);
  box(8, 14, 0.05, 12, -2, -6);
  box(5, 12, 0.05, -2, 0, 15);
  box(26, 26, 0.55, 0, -12, 0, "#e8dcc4");
  const t = p.fromScene(s, 0.02);
  s.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return t;
}

export function createScene(o: SceneOpts) {
  const { canvas, reduced, sound } = o;
  // CPU rasterisers get a lighter path: no MSAA, fewer shadow passes, lower resolution
  const weak = (() => {
    try {
      const g = document.createElement("canvas").getContext("webgl2");
      const x = g?.getExtension("WEBGL_debug_renderer_info");
      const n = g && x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : "";
      g?.getExtension("WEBGL_lose_context")?.loseContext();
      return /swiftshader|llvmpipe|software/i.test(n);
    } catch {
      return false;
    }
  })();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !weak,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let tick = 0;
  const scene = new THREE.Scene();
  const env = createReflections(renderer, studioEnv, () => [scene]);
  scene.environment = env.texture;
  const FOV = 26,
    T = Math.tan((FOV * Math.PI) / 360);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.4, 120);
  const P = buildParts(o.sans, o.mono);
  const layers: Record<L, THREE.Object3D> = {
    screws: new THREE.Group(),
    glass: P.glass,
    display: P.display,
    frame: P.frame,
    battery: P.battery,
    flex: P.flex,
    board: P.board,
    back: P.back,
  };
  P.screws.forEach((s) => layers.screws.add(s));
  ORDER.forEach((k) => scene.add(layers[k]));
  scene.add(P.bin);

  const key = new THREE.DirectionalLight("#fff6e6", 2.3);
  key.castShadow = true;
  key.shadow.mapSize.set(weak ? 512 : 1024, weak ? 512 : 1024);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 7;
  const hemi = new THREE.HemisphereLight("#ffffff", "#d4d2ca", 0.55);
  const wand = new THREE.PointLight("#fff2d8", 0, 0, 1.6);
  scene.add(key, key.target, hemi, wand);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.ShadowMaterial({ opacity: 0.2 }));
  wall.receiveShadow = true;
  scene.add(wall);
  // soft shadow card that separates the presented part from what waits behind it
  const sc = document.createElement("canvas");
  sc.width = sc.height = 128;
  const sx = sc.getContext("2d")!;
  const sg = sx.createRadialGradient(64, 64, 4, 64, 64, 64);
  sg.addColorStop(0, "rgba(0,0,0,.85)");
  sg.addColorStop(0.5, "rgba(0,0,0,.42)");
  sg.addColorStop(1, "rgba(0,0,0,0)");
  sx.fillStyle = sg;
  sx.fillRect(0, 0, 128, 128);
  const softT = new THREE.CanvasTexture(sc);
  const soft = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: softT, transparent: true, depthWrite: false, opacity: 0 }),
  );
  soft.renderOrder = -1;
  scene.add(soft);
  // the ring, drawn as sound leaving the phone
  const RN = 4;
  const waves = Array.from({ length: RN }, () => {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.012, 6, 96),
      new THREE.MeshBasicMaterial({ color: "#dd9a00", transparent: true, opacity: 0, depthWrite: false }),
    );
    m.visible = false;
    m.renderOrder = -1;
    scene.add(m);
    return m;
  });
  let ringK = 0;
  // dust in the light
  const DN = 110,
    r = rng(3),
    dp = new Float32Array(DN * 3);
  for (let i = 0; i < DN; i++) {
    dp[i * 3] = (r() - 0.5) * 9;
    dp[i * 3 + 1] = (r() - 0.5) * 6;
    dp[i * 3 + 2] = -8 - r() * 8;
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(
    dg,
    new THREE.PointsMaterial({
      map: softT,
      color: "#fffdf4",
      size: 0.05,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }),
  );
  dust.material.map = null;
  scene.add(dust);

  /* ----------------------------------------------------------- state --- */
  let VW = 1,
    VH = 1;
  let regions: Region[] = [],
    regionsTo: Region[] = [];
  const stackQ2 = window.matchMedia(STACK),
    lowQ = window.matchMedia(LOW);
  // the canvas is as tall as the window with the browser bars hidden, so bars that slide away never resize it
  const size = () => {
    const w = canvas.clientWidth || window.innerWidth,
      h = canvas.clientHeight || window.innerHeight;
    if (w === VW && h === VH) {
      regionsTo = o.regions();
      return;
    }
    VW = w;
    VH = h;
    camera.aspect = VW / VH;
    renderer.setSize(VW, VH, false);
    regionsTo = o.regions();
    regions = regionsTo.map((q) => ({ ...q }));
  };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(VW, VH, false);
    },
    { min: weak ? 0.55 : 0.75, max: weak ? 0.85 : 1.75 },
  );
  size();

  let userE: number | null = null,
    userEAt = 0,
    eNow = reduced ? 0 : 0.5,
    eShown = eNow;
  const rot = { x: 0, y: 0, vx: 0, vy: 0 };
  const ptr = { x: 0, y: 0, px: 0, py: 0, in: false, moved: false };
  let page = 0,
    pageTo = 0,
    awake = 1,
    awakeTo = 1,
    mode: ScreenMode = "lock",
    lastDraw = -1,
    drawnKey = "";
  const unscrew = [0, 0, 0, 0];
  const out = [false, false, false, false];
  let egg = false;
  const eggS = spring(0);
  const gp = spring(0);
  const cellS = P.cells.map(() => spring(0));
  const chipS = P.chips.map(() => spring(0));
  const lidS = P.cans.map(() => {
    const s = spring(0);
    s.k = 60;
    s.c = 9;
    return s;
  });
  const lidUser = P.cans.map((): number | null => null);
  const btn = spring(0);
  const plug = { x: spring(0), y: spring(0), z: spring(0), off: false, t: 0 };
  let grab: null | {
    kind: "rot" | "screw" | "swipe" | "plug" | "tap";
    pick?: Pick;
    x: number;
    y: number;
    lx: number;
    ly: number;
    moved: number;
    t: number;
    p0: number;
  } = null;
  let hover: Pick | null = null;
  let hoverMesh: THREE.Object3D | null = null;
  let stopIx = 0,
    near = 0,
    axis = 0;
  const seated: Record<string, boolean> = {};
  let buzz = 0;

  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  const focusOf = () => STOPS[stopIx].focus;
  const allowed = (p: Pick) => {
    const f = focusOf(),
      id = STOPS[stopIx].id;
    if (p.kind === "screw") return id === "phone" || id === "about";
    if (p.kind === "button") return !f;
    if (p.kind === "screen") return f === "display" || id === "ringing";
    if (p.kind === "cell") return f === "battery";
    if (p.kind === "connector") return f === "flex";
    if (p.kind === "can") return f === "board";
    return f === "tray";
  };
  const cast = (x: number, y: number): THREE.Mesh | null => {
    ndc.set((x / VW) * 2 - 1, -(y / VH) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(P.pickables, false).find((q) => allowed(q.object.userData.pick as Pick));
    return h ? (h.object as THREE.Mesh) : null;
  };

  /* ----------------------------------------------------------- input --- */
  const down = (e: PointerEvent) => {
    if (e.button || !e.isPrimary) return;
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    const m = cast(e.clientX, e.clientY),
      p = m?.userData.pick as Pick | undefined;
    const kind = !p
      ? "rot"
      : p.kind === "screw"
        ? "screw"
        : p.kind === "screen" && focusOf() === "display"
          ? "swipe"
          : p.kind === "connector"
            ? "plug"
            : "tap";
    grab = {
      kind,
      pick: p,
      x: e.clientX,
      y: e.clientY,
      lx: e.clientX,
      ly: e.clientY,
      moved: 0,
      t: e.timeStamp,
      p0: page,
    };
    rot.vx = rot.vy = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    if (p?.kind === "cell") {
      cellS[p.i].to = -0.12;
      sound.tone(180, { dur: 0.06, type: "square", gain: 0.05 });
    }
    if (p?.kind === "skill") chipS[p.i].to = -0.08;
    if (p?.kind === "button") {
      btn.to = 1;
      sound.noise({ dur: 0.03, freq: 2600, gain: 0.2 });
    }
    canvas.style.cursor = "grabbing";
  };
  const move = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    ptr.x = e.clientX;
    ptr.y = e.clientY;
    ptr.in = true;
    ptr.moved = true;
    if (!grab) return;
    grab.t = e.timeStamp;
    const dx = e.clientX - grab.lx,
      dy = e.clientY - grab.ly;
    grab.lx = e.clientX;
    grab.ly = e.clientY;
    grab.moved += Math.abs(dx) + Math.abs(dy);
    if (grab.kind === "rot" || (grab.kind === "tap" && grab.moved > 8)) {
      rot.vy = dx * 0.42;
      rot.vx = dy * 0.3;
      rot.y += dx * 0.0072;
      rot.x = clamp(rot.x + dy * 0.005, -1.1, 1.1);
    } else if (grab.kind === "swipe") {
      page = clamp(grab.p0 - (e.clientX - grab.x) / Math.min(260, VW * 0.5), -0.25, 2.25);
      pageTo = page;
    } else if (grab.kind === "plug") {
      plug.x.to = plug.x.x = clamp((e.clientX - grab.x) * 0.008, -1, 1);
      plug.y.to = plug.y.x = clamp(-(e.clientY - grab.y) * 0.008, -0.6, 0.7);
      const d = Math.hypot(plug.x.x, plug.y.x);
      plug.z.to = 0.25 + d * 0.6;
      if (d > 0.3 && !plug.off) {
        plug.off = true;
        sound.noise({ dur: 0.05, freq: 1800, gain: 0.35 });
        sound.tone(320, { dur: 0.08, to: 140, gain: 0.15 });
      }
    }
  };
  const up = (e: PointerEvent) => {
    // a cancelled touch is the page scrolling, never a tap
    if (!e.isPrimary) return;
    canvas.style.cursor = "";
    const g = grab;
    grab = null;
    if (!g) return;
    const p = g.pick,
      gone = e.type === "pointercancel",
      tap = !gone && g.moved < 8;
    if (gone || e.timeStamp - g.t > 80) rot.vx = rot.vy = 0; // held still before letting go: no spin
    if (g.kind === "swipe") {
      pageTo = gone
        ? Math.round(g.p0)
        : tap
          ? (Math.round(page) + 1) % 3
          : clamp(Math.round(page + (g.x - g.lx > 40 ? 0.35 : g.lx - g.x > 40 ? -0.35 : 0)), 0, 2);
      sound.noise({ dur: 0.09, freq: 900, to: 2400, gain: 0.1 });
    }
    if (g.kind === "plug") {
      plug.t = 0.9;
      plug.x.k = plug.y.k = 170;
    }
    if (p?.kind === "cell") {
      cellS[p.i].to = 0;
      cellS[p.i].v = 7;
      sound.tone(240 + p.i * 45, { dur: 0.3, type: "triangle", gain: 0.2 });
    }
    if (p?.kind === "skill") {
      chipS[p.i].to = 0;
      chipS[p.i].v = 9;
      sound.tone(520 + (p.i % 9) * 60, { dur: 0.12, type: "triangle", gain: 0.16 });
      if (tap) o.onSkill(P.chips[p.i].name);
    }
    if (p?.kind === "button") {
      btn.to = 0;
      if (tap) awakeTo = awakeTo ? 0 : 1;
    }
    if (p?.kind === "screen" && STOPS[stopIx].id === "ringing" && tap)
      (document.querySelector("[data-ring-mail]") as HTMLAnchorElement | null)?.click();
    if (p?.kind === "can" && tap) {
      const cur = STOPS[stopIx].id.startsWith("project-")
        ? stopIx - STOPS.findIndex((s) => s.id === "projects") - 1
        : -1;
      if (cur === p.i) {
        lidUser[p.i] = (lidUser[p.i] ?? 1) ? 0 : 1;
        sound.tone(700, { dur: 0.15, to: 300, type: "triangle", gain: 0.14 });
      } else o.goTo(STOPS[STOPS.findIndex((s) => s.id === "projects") + 1 + p.i].id);
    }
  };
  const leave = () => {
    ptr.in = false;
  };
  const ctxm = (e: Event) => e.preventDefault();
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("contextmenu", ctxm);
  window.addEventListener("resize", size);

  /* ----------------------------------------------------- frame scratch --- */
  const camQ = new THREE.Quaternion(),
    stackQ = new THREE.Quaternion(),
    uq = new THREE.Quaternion(),
    q1 = new THREE.Quaternion(),
    q2 = new THREE.Quaternion(),
    eul = new THREE.Euler(),
    hq = new THREE.Quaternion(),
    boardHome = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
  const v = new THREE.Vector3(),
    v2 = new THREE.Vector3(),
    homeP = new THREE.Vector3(),
    pa = new THREE.Vector3(),
    pb = new THREE.Vector3(),
    qa = new THREE.Quaternion(),
    qb = new THREE.Quaternion(),
    fpos = new THREE.Vector3(),
    m4 = new THREE.Matrix4(),
    col = new THREE.Color(),
    c1 = new THREE.Color(),
    Z = new THREE.Vector3(0, 0, 1),
    one = new THREE.Vector3();
  const fitD = (w: number, h: number, g: Region) =>
    Math.max(h / (2 * T * g.fh), w / (2 * T * camera.aspect * g.fw));
  const present = (i: number, outP: THREE.Vector3, outQ: THREE.Quaternion) => {
    const s = STOPS[i],
      d = fitD(s.fit[0], s.fit[1], regions[i]);
    eul.set(s.rot[0], s.rot[1], s.rot[2]);
    outQ.setFromEuler(eul).premultiply(uq);
    v.set(-s.anchor[0], -s.anchor[1], -s.anchor[2]).applyQuaternion(outQ);
    outP.set(0, 0, -d).add(v);
    return d;
  };

  const animateGuts = (i: number, t: number) => {
    const c = P.cans[i],
      w = c.p.w - 0.2,
      h = c.p.h - 0.18;
    const nx = [8, 7, 10, 10, 12][i],
      ny = Math.ceil(c.count / nx);
    const sx2 = w / nx,
      sy2 = h / ny;
    for (let k = 0; k < c.count; k++) {
      const gx = k % nx,
        gy = Math.floor(k / nx);
      let x = -w / 2 + (gx + 0.5) * sx2;
      const y = h / 2 - (gy + 0.5) * sy2;
      let z = 0.05,
        sxx = sx2 * 0.78,
        syy = sy2 * 0.74,
        hot = 0;
      if (i === 0) {
        const row = Math.floor(t * 1.6) % ny;
        hot = gy === row ? 1 : 0;
        z = 0.06 + hot * 0.06;
        sxx = sx2 * (gx === 0 ? 0.5 : 0.88);
      } else if (i === 1) {
        const tgt = (Math.floor(t * 0.9) * 11) % 35;
        hot = k === tgt ? 1 : 0;
        z = 0.05 + hot * 0.16 * Math.sin(((t * 0.9) % 1) * Math.PI);
      } else if (i === 2) {
        x = -w / 2 + (((((gx + 0.5) * sx2 + t * (0.25 + gy * 0.09)) % w) + w) % w);
        hot = x > w * 0.3 ? 1 : 0;
        sxx *= 0.72;
        z = 0.07 + hot * 0.03;
      } else if (i === 3) {
        const f = (t * 14) % 70;
        hot = k < f && k > f - 16 ? 1 : 0;
        z = 0.05 + hot * 0.07;
      } else {
        const b = Math.floor(t * 2.2) % (nx + 3);
        const lead = gy === 0 ? gx : gx + 1;
        hot = lead <= b ? 1 : 0;
        z = 0.06 + (lead === b ? 0.09 : hot * 0.03);
        syy = sy2 * 0.5;
        sxx = sx2 * 0.86;
      }
      c.guts.setMatrixAt(k, m4.compose(v.set(x, y, 0.04 + z / 2), q1.identity(), one.set(sxx, syy, z)));
      c.guts.setColorAt(k, col.set(hot ? (i === 4 && gy ? "#e39a5a" : "#ffb61e") : "#e9e3d2"));
    }
    c.guts.instanceMatrix.needsUpdate = true;
    if (c.guts.instanceColor) c.guts.instanceColor.needsUpdate = true;
  };

  let disposed = false;
  /** a = timeline position in viewport heights */
  function frame(dt: number, t: number, p: number, vel: number) {
    if (disposed) return;
    gov.sample(dt);
    for (let n = 0; n < regions.length; n++) {
      const g = regions[n],
        to = regionsTo[n];
      g.cx = damp(g.cx, to.cx, 7, dt);
      g.cy = damp(g.cy, to.cy, 7, dt);
      g.fw = damp(g.fw, to.fw, 7, dt);
      g.fh = damp(g.fh, to.fh, 7, dt);
    }
    const a = p * TOTAL;
    axis = a;
    let i = 0;
    while (i < STOPS.length - 2 && a >= STOPS[i + 1].at) i++;
    const A = STOPS[i],
      B = STOPS[i + 1],
      k = clamp((a - A.at) / (B.at - A.at));
    const ke = reduced ? (k < 0.5 ? 0 : 1) : smooth(span(k, 0.22, 0.82));
    const was = stopIx;
    stopIx = k < 0.5 ? i : i + 1;
    if (stopIx !== was) awakeTo = 1;
    /* a phone put to sleep wakes at the next stop */ near = Math.abs(k < 0.5 ? k : 1 - k);
    const S = STOPS[stopIx];
    const ra = regions[i],
      rb = regions[i + 1];
    if (!ra || !rb) return;

    // user rotation with inertia, easing home as you travel
    if (!grab) {
      rot.y += rot.vy * dt;
      rot.x = clamp(rot.x + rot.vx * dt, -1.1, 1.1);
      const f = Math.exp(-2.6 * dt);
      rot.vx *= f;
      rot.vy *= f;
      const home = Math.abs(vel) * TOTAL > 0.12 ? 3 : 0.22;
      rot.x = damp(rot.x, 0, home + 0.2, dt);
      rot.y = damp(rot.y, Math.round(rot.y / (Math.PI * 2)) * Math.PI * 2, home, dt);
    }
    const nx = ptr.in && !grab ? ptr.x / VW - 0.5 : 0,
      ny2 = ptr.in && !grab ? ptr.y / VH - 0.5 : 0;
    ptr.px = damp(ptr.px, nx, 4, dt);
    ptr.py = damp(ptr.py, ny2, 4, dt);
    const idle = reduced ? 0 : 1;
    eul.set(
      rot.x + ptr.py * 0.16 + Math.sin(t * 0.7) * 0.012 * idle,
      rot.y + ptr.px * 0.26 + Math.sin(t * 0.5) * 0.02 * idle,
      0,
    );
    uq.setFromEuler(eul);

    // camera
    // between two layers the camera swoops in over the open stack, instead of watching it from far away
    const swoop =
      reduced || (A.focus === "board" && B.focus === "board") || Math.min(A.explode, B.explode) < 0.5
        ? 0
        : Math.sin(ke * Math.PI);
    // on phones the text leaves the lower half empty on the way, so the stack comes down and takes the whole screen
    const trip = reduced || !stackQ2.matches ? 0 : Math.sin(span(k, 0.18, 0.66) * Math.PI);
    const yaw = lerp(A.yaw, B.yaw, ke),
      pitch = lerp(A.pitch, B.pitch, ke) + swoop * 0.4;
    const dA = fitD(A.stack[0], A.stack[1], ra) * (A.focus ? 1.25 : 1),
      dB = fitD(B.stack[0], B.stack[1], rb) * (B.focus ? 1.25 : 1),
      over =
        1 +
        0.62 *
          Math.max(0, eNow - lerp(A.explode, B.explode, ke)) *
          (1 - (A.focus ? 1 - ke : 0)) *
          (1 - (B.focus ? ke : 0)),
      dist = lerp(dA, dB, ke) * over * (1 - swoop * 0.38) * (1 - trip * 0.16);
    eul.set(-pitch, yaw, 0, "YXZ");
    camQ.setFromEuler(eul);
    eul.order = "XYZ";
    camera.quaternion.copy(camQ);
    camera.position.set(0, 0, dist).applyQuaternion(camQ);
    const cx = lerp(ra.cx, rb.cx, ke),
      cy = lerp(lerp(ra.cy, rb.cy, ke), 0.47, trip * 0.85);
    camera.setViewOffset(VW, VH, (0.5 - cx) * VW, (0.5 - cy) * VH, VW, VH);
    camera.updateMatrixWorld();

    // explode amount
    const eS = lerp(A.explode, B.explode, ke);
    if (userE !== null && Math.abs(a - userEAt) > 0.3) userE = null;
    eNow = damp(eNow, userE ?? eS, userE !== null ? 14 : 9, dt);
    if (reduced) eNow = userE ?? eS;
    eShown = eNow;
    q1.copy(camQ).invert();
    stackQ.copy(camQ).multiply(uq).multiply(q1);
    const bob = Math.sin(t * 0.9) * 0.05 * idle;
    const ringing = S.id === "ringing" && near < 0.3 ? 1 : 0;
    buzz += dt;
    const br = buzz % 2.4;
    const shake = ringing && !reduced && br < 0.9 ? Math.sin(t * 92) * 0.012 : 0;
    if (ringing && br < dt * 1.5) {
      sound.tone(880, { dur: 0.35, type: "triangle", gain: 0.12 });
      sound.tone(1175, { dur: 0.35, type: "triangle", gain: 0.12, delay: 0.2 });
      sound.tone(70, { dur: 0.8, type: "sawtooth", gain: 0.05 });
    }

    ringK = damp(ringK, ringing, 3.5, dt);
    for (let n = 0; n < RN; n++) {
      const m = waves[n];
      m.visible = ringK > 0.02;
      if (!m.visible) continue;
      const q = reduced ? (n + 0.6) / RN : (buzz / 2.4 + n / RN) % 1,
        sz = 2.3 + (1 - Math.pow(1 - q, 1.7)) * (stackQ2.matches ? 2.1 : 5.4);
      m.scale.set(sz, sz, 1 + q);
      m.quaternion.copy(camQ);
      m.position.set(0, 0, -1.1).applyQuaternion(camQ);
      (m.material as THREE.MeshBasicMaterial).opacity =
        ringK * Math.min(1, q * 6) * Math.pow(1 - q, 1.4) * 0.95;
    }

    let fw = 0;
    fpos.set(0, 0, 0);
    let fsize = 9;
    for (const id of ORDER) {
      const h = HOME[id],
        g = layers[id];
      const ei = smooth(span(eNow, h.s * 0.7, h.s * 0.7 + 0.7));
      const isSeated = ei < 0.02;
      if (seated[id] !== undefined && seated[id] !== isSeated) {
        if (isSeated) {
          sound.noise({ dur: 0.035, freq: 3200, gain: 0.3, q: 2 });
          sound.tone(210, { dur: 0.05, type: "square", gain: 0.06 });
        } else sound.noise({ dur: 0.06, freq: 700, gain: 0.12 });
      }
      seated[id] = isSeated;
      const zc = ZC * clamp(eNow * 1.4);
      let z = lerp(h.a, h.b, ei) - zc;
      if (id === "glass") z += gp.x * 1.5 * (1 - ei);
      homeP.set(0, h.y, z).applyQuaternion(stackQ);
      homeP.y += bob;
      hq.copy(stackQ);
      if (id === "board") hq.multiply(boardHome);
      if (shake) {
        q2.setFromAxisAngle(Z, shake);
        hq.multiply(q2);
        homeP.x += shake;
      }
      const inA = A.focus === id,
        inB = B.focus === id;
      let w = 0;
      if (inA || inB) {
        if (inA && inB) {
          const da = present(i, pa, qa),
            db = present(i + 1, pb, qb);
          const arc = Math.sin(ke * Math.PI) * 3.2;
          pa.lerp(pb, ke);
          pa.z -= arc;
          qa.slerp(qb, ke);
          w = 1;
          fsize = lerp(Math.max(...A.fit), Math.max(...B.fit), ke);
          void da;
          void db;
        } else {
          const ix = inA ? i : i + 1;
          present(ix, pa, qa);
          w = inA ? 1 - smooth(ke * 1.5) : smooth((ke - 0.3) / 0.7);
          fsize = Math.max(...STOPS[ix].fit);
        }
        pa.applyQuaternion(camQ).add(camera.position);
        qa.premultiply(camQ);
        homeP.lerp(pa, w);
        hq.slerp(qa, w);
        fw = Math.max(fw, w);
        fpos.copy(homeP);
      }
      g.position.copy(homeP);
      g.quaternion.copy(hq);
      if (id !== "board") g.visible = !(a > 6.75 && a < 10.45);
      if ((id === "battery" && g.visible) || id === "board") {
        g.visible = eNow > 0.03 || w > 0;
        g.scale.z = lerp(0.45, 1, Math.max(w, smooth(span(ei, 0.05, 0.6))));
      }
      if (id === "display") P.tail.rotation.x = -(1 - smooth(span(ei, 0.15, 0.9))) * Math.PI;
      if (id === "flex") {
        const s = lerp(0.62, 1, w);
        g.scale.setScalar(s);
        g.visible = eNow > 0.03 || w > 0;
        P.bars.visible = w > 0.4;
        if (a > 6.75 && a < 10.45) g.visible = false;
        P.sock.visible = w > 0.15;
        P.sock.scale.setScalar(clamp(w * 1.2));
        if (w < 0.98) {
          plug.y.to = -(1 - w) * 2.2;
          plug.y.k = 400;
          plug.y.c = 40;
        } else if (!(grab?.kind === "plug") && plug.t <= 0) plug.y.to = 0;
        if (w < 0.98) plug.y.x = plug.y.to;
      }
    }
    // tray slides up from the bench
    {
      const inA = A.focus === "tray",
        w = inA ? 1 - smooth(ke * 1.4) : B.focus === "tray" ? smooth((ke - 0.2) / 0.8) : 0;
      P.bin.visible = w > 0.003;
      if (w > 0.003) {
        const d = present(inA ? i : i + 1, pa, qa);
        pa.y -= (1 - w) * d * 0.62;
        eul.set(-(1 - w) * 0.9, 0, 0);
        qa.multiply(q2.setFromEuler(eul));
        pa.applyQuaternion(camQ).add(camera.position);
        qa.premultiply(camQ);
        P.bin.position.copy(pa);
        P.bin.quaternion.copy(qa);
        if (w > fw) {
          fw = w;
          fpos.copy(pa);
          fsize = 6.9;
        }
      }
    }

    // light rig rides with the camera, like a photographer's
    v.set(-0.5, 0.72, 0.62).applyQuaternion(camQ);
    key.target.position.copy(homeP.set(0, 0, 0).lerp(fpos, fw));
    key.target.updateMatrixWorld();
    key.position.copy(key.target.position).addScaledVector(v, 22);
    const half = lerp(6.8, fsize * 0.72, smooth(fw));
    const cam = key.shadow.camera;
    if (Math.abs(cam.right - half) > 0.05) {
      cam.left = cam.bottom = -half;
      cam.right = cam.top = half;
      cam.near = 1;
      cam.far = 44;
      cam.updateProjectionMatrix();
    }
    v.set(0, 0, -1).applyQuaternion(camQ);
    wall.position.copy(camera.position).addScaledVector(v, dist + lerp(1.9, 5.4, clamp(eNow * 1.3)));
    wall.quaternion.copy(camQ);
    (wall.material as THREE.ShadowMaterial).opacity =
      0.2 * (1 - fw * 0.92) * (1 - smooth(span(eNow, 0.02, 0.22)));
    const pool = smooth(span(eNow, 0.1, 0.5)) * (1 - fw);
    const F = STOPS[A.focus && (!B.focus || ke < 0.5) ? i : i + 1];
    soft.visible = fw > 0.02 || pool > 0.02;
    soft.position
      .copy(fpos)
      .addScaledVector(v, 2.2)
      .add(v2.set(0.5, -0.5, 0).applyQuaternion(camQ));
    soft.quaternion.copy(camQ);
    soft.scale.set(lerp(12, F.fit[0] * 1.9, fw), lerp(4.2, F.fit[1] * 1.6, fw), 1);
    if (pool > 0.02)
      soft.position.addScaledVector(v, 3 * (1 - fw)).add(v2.set(0, -4.1 * (1 - fw), 0).applyQuaternion(camQ));
    (soft.material as THREE.MeshBasicMaterial).opacity = fw * 0.5 + pool * 0.34;
    c1.set(A.paper).lerp(col.set(B.paper), ke);
    hemi.groundColor.copy(c1);
    hemi.color.set("#ffffff").lerp(c1, 0.3);
    dust.position.copy(camera.position);
    dust.quaternion.copy(camQ);
    if (!reduced) {
      for (let n = 0; n < DN; n++) {
        dp[n * 3 + 1] += dt * 0.05;
        dp[n * 3] += Math.sin(t * 0.3 + n) * dt * 0.04;
        if (dp[n * 3 + 1] > 3) dp[n * 3 + 1] = -3;
      }
      dg.attributes.position.needsUpdate = true;
    }

    // hover, and a lamp that follows the pointer so highlights slide over the metal
    if (ptr.moved && !grab && ptr.in) {
      ptr.moved = false;
      const m = cast(ptr.x, ptr.y);
      hover = (m?.userData.pick as Pick) ?? null;
      if (m !== hoverMesh) {
        hoverMesh = m;
        canvas.style.cursor = m ? "pointer" : "grab";
        if (m) {
          sound.tone(1500, { dur: 0.02, gain: 0.03 });
          if (hover?.kind === "skill") chipS[hover.i].v += 2.2;
          if (hover?.kind === "cell") cellS[hover.i].v += 1.6;
        }
      }
    }
    const fd = fw > 0.5 ? fpos.distanceTo(camera.position) : dist;
    v.set((ptr.x / VW - cx) * 2 * T * camera.aspect * fd, -(ptr.y / VH - cy) * 2 * T * fd, -fd + 2.2)
      .applyQuaternion(camQ)
      .add(camera.position);
    wand.position.lerp(v, 1 - Math.exp(-9 * dt));
    wand.intensity = damp(wand.intensity, ptr.in ? 16 : 0, 5, dt);

    /* ---------------------------------------------------------- parts --- */
    const holding = grab?.kind === "screw" && grab.pick?.kind === "screw" ? grab.pick.i : -1;
    let left = 0;
    for (let n = 0; n < 4; n++) {
      if (n === holding && !out[n]) {
        const was = unscrew[n];
        unscrew[n] = Math.min(1, was + dt * 0.95);
        if (Math.floor(was * 14) !== Math.floor(unscrew[n] * 14))
          sound.noise({ dur: 0.02, freq: 2200 + unscrew[n] * 1400, gain: 0.16, q: 4 });
        if (unscrew[n] >= 1) {
          out[n] = true;
          sound.tone(900, { dur: 0.25, to: 1500, type: "triangle", gain: 0.16 });
        }
      } else if (!out[n] || a > 1.8) {
        unscrew[n] = damp(unscrew[n], 0, 5, dt);
        if (unscrew[n] < 0.02) out[n] = false;
      }
      const s = P.screws[n],
        off = unscrew[n] * 0.95 + (out[n] ? 0.35 + Math.sin(t * 1.6 + n) * 0.05 : 0);
      s.position.set(
        SCREW_POS[n][0] * (1 + eNow * 0.0),
        SCREW_POS[n][1],
        off + smooth(span(eNow, 0, 0.6)) * (n % 2 ? 0.35 : 0),
      );
      s.rotation.z = -off * 14 - smooth(eNow) * 24 + n;
      const sc2 = hover?.kind === "screw" && hover.i === n ? 1.14 : 1;
      s.scale.setScalar(damp(s.scale.x, sc2, 14, dt));
      if (!out[n]) left++;
    }
    if (left === 0 && !egg) {
      egg = true;
      o.onEgg();
      gp.to = 1;
      eggS.to = 1;
      sound.tone(523, { dur: 0.2, type: "triangle" });
      sound.tone(659, { dur: 0.2, type: "triangle", delay: 0.12 });
      sound.tone(784, { dur: 0.4, type: "triangle", delay: 0.24 });
    }
    if (egg && a > 1.8) {
      gp.to = 0;
      eggS.to = 0;
      if (eggS.x < 0.02 && left === 4) egg = false;
    }
    o.onScrews(left);
    step(gp, dt);
    step(eggS, dt);
    P.sticker.visible = eggS.x > 0.01;
    P.sticker.scale.setScalar(Math.max(0.001, eggS.x));

    // display
    mode = a > 13 ? "ring" : a > 1.6 ? "akin" : "lock";
    if (grab?.kind !== "swipe") page = damp(page, pageTo, 9, dt);
    awake = damp(awake, awakeTo, 9, dt);
    (P.screen.material as THREE.MeshBasicMaterial).color.setScalar(0.05 + 0.95 * awake);
    const showing = a < 3.6 || a > 12.9;
    const keyS = mode + page.toFixed(2);
    if (showing && (t - lastDraw > (reduced ? 1 : 0.1) || keyS !== drawnKey)) {
      lastDraw = t;
      drawnKey = keyS;
      drawScreen(P.sctx, o.sans, mode, page, reduced ? 4 : t, ringing);
      P.stex.needsUpdate = true;
    }
    step(btn, dt);
    P.sideB.position.x = 1.58 - btn.x * 0.05;

    // battery
    const wb = plateau(a, 3.1, 3.5, 4.1, 4.5);
    for (let n = 0; n < 9; n++) {
      const s = cellS[n];
      step(s, dt);
      const c = P.cells[n];
      c.g.position.z = c.z + Math.max(-0.1, s.x);
      c.g.rotation.x = s.x * 0.7;
      (c.body.material as THREE.MeshStandardMaterial).emissiveIntensity = reduced
        ? wb * 0.15
        : wb * (0.04 + 0.42 * Math.max(0, Math.sin(t * 2.2 - n * 0.55)));
    }

    // speaker flex: a waveform settles into a chart
    if (plug.t > 0) {
      plug.t -= dt;
      if (plug.t <= 0) {
        plug.x.to = plug.y.to = plug.z.to = 0;
        if (plug.off) {
          plug.off = false;
          sound.noise({ dur: 0.04, freq: 3000, gain: 0.35, delay: 0.12 });
        }
      }
    }
    if (P.bars.visible) {
      step(plug.x, dt);
      step(plug.y, dt);
      step(plug.z, dt);
      P.setRibbon(plug.x.x, plug.y.x, plug.z.x);
      const live = plug.off ? 0.08 : 1;
      const mt = reduced ? 1 : smooth(span(Math.sin(t * 0.75), -0.25, 0.45));
      for (let n = 0; n < P.BARS; n++) {
        const u = n / (P.BARS - 1),
          wv =
            (0.12 +
              0.75 *
                Math.abs(Math.sin(n * 0.9 + t * 5) * Math.sin(n * 0.37 - t * 2.3)) *
                Math.sin(u * Math.PI)) *
            live,
          ch = (0.25 + 1.55 * Math.pow(u, 1.3) * (0.78 + 0.22 * Math.sin(n * 2.4))) * (0.25 + 0.75 * live),
          h2 = lerp(wv, ch, mt);
        P.bars.setMatrixAt(
          n,
          m4.compose(
            v.set(-1.32 + n * 0.0875 - 0.12, lerp(0.95, 0.02 + h2 / 2, mt), 0.12),
            q1.identity(),
            one.set(1, h2, 1),
          ),
        );
      }
      P.bars.instanceMatrix.needsUpdate = true;
    }

    // logic board
    if (a > 5.2 && a < 11.3) {
      const pi0 = STOPS.findIndex((s) => s.id === "projects") + 1;
      for (let n = 0; n < 5; n++) {
        const at = STOPS[pi0 + n].at,
          is = Math.abs(a - at) < 0.36;
        if (Math.abs(a - at) > 0.6) lidUser[n] = null;
        const hov = hover?.kind === "can" && hover.i === n;
        const to = is ? (lidUser[n] ?? 1) : hov ? 0.1 : 0;
        const l = lidS[n];
        if (l.to !== to && Math.abs(l.to - to) > 0.5)
          sound.noise({ dur: 0.07, freq: to ? 2600 : 1300, gain: 0.2 });
        l.to = to;
        step(l, dt);
        if (reduced) l.x = to;
        P.cans[n].lid.rotation.x = -Math.max(0, l.x) * 1.95;
        P.cans[n].guts.visible = l.x > 0.03;
        if (l.x > 0.03) animateGuts(n, reduced ? 1.3 : t);
      }
    }

    // tray: chips hop, loose screws roll with the tilt
    if (P.bin.visible) {
      for (let n = 0; n < P.chips.length; n++) {
        const s = chipS[n];
        if (s.x === 0 && s.v === 0 && s.to === 0) continue;
        step(s, dt);
        if (Math.abs(s.x) + Math.abs(s.v) < 0.002 && !s.to) {
          s.x = s.v = 0;
        }
        P.chips[n].g.position.z = 0.02 + Math.max(-0.08, s.x);
        P.chips[n].g.rotation.x = s.x * 0.5;
      }
      const tilt = rot.y * 7 + ptr.px * 5;
      for (const q of P.rollers) {
        q.v += tilt * dt;
        q.v *= Math.exp(-0.7 * dt);
        q.x += q.v * dt;
        if (Math.abs(q.x) > 3.1) {
          q.x = Math.sign(q.x) * 3.1;
          if (Math.abs(q.v) > 0.6) sound.tone(1900, { dur: 0.05, gain: 0.05 });
          q.v *= -0.45;
        }
      }
      for (let n = 0; n < 4; n++)
        for (let m = n + 1; m < 4; m++) {
          const q = P.rollers[n],
            w2 = P.rollers[m],
            d = w2.x - q.x;
          if (Math.abs(d) < 0.32) {
            const push = ((0.32 - Math.abs(d)) / 2) * (d < 0 ? -1 : 1);
            q.x -= push;
            w2.x += push;
            const vv = q.v;
            q.v = w2.v * 0.8;
            w2.v = vv * 0.8;
          }
        }
      for (const q of P.rollers) {
        q.g.position.x = q.x;
        q.s.rotation.y = 0;
        q.s.rotation.set(0, q.x * 6, 0);
      }
    }

    if (tick++ % (weak ? 5 : 2) === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);

    /* ------------------------------------------------------- callouts --- */
    const list = CALLOUTS[S.id] ?? [];
    const show = reduced ? 1 : smooth(1 - span(near, 0.12, 0.24));
    const mob = stackQ2.matches,
      low = lowQ.matches;
    for (let n = 0; n < o.callouts.length; n++) {
      const el = o.callouts[n],
        c = list[n];
      if (
        !c ||
        show < 0.01 ||
        (mob && (c.m === false || (n > 0 && !c.m))) ||
        (low && (n > 0 || S.id === "phone")) ||
        (n > 0 && S.id === "phone" && VH < 690) ||
        (userE !== null && !S.focus && S.id !== "about")
      ) {
        el.label.style.opacity = "0";
        el.g.style.opacity = "0";
        el.dot.style.opacity = "0";
        continue;
      }
      const txt = VW < 1100 && c.tm ? c.tm : c.t;
      const obj =
        c.on === "tray"
          ? P.bin
          : c.on === "screw"
            ? P.screws[c.i ?? 0]
            : c.on === "conn"
              ? P.conn
              : c.on === "land"
                ? P.land
                : layers[c.on as L];
      v.set(c.p[0], c.p[1], c.p[2]).applyMatrix4(obj.matrixWorld).project(camera);
      const x = (v.x * 0.5 + 0.5) * VW,
        y = (-v.y * 0.5 + 0.5) * VH;
      if (el.label.textContent !== txt) el.label.textContent = txt;
      const lw = el.label.offsetWidth || 120;
      const f = mob && !c.m ? 0.55 : 1,
        grow = mob && c.m ? clamp(VW / 390, 1, 2.1) : 1,
        off = (mob && c.m) || c.d,
        G = regions[stopIx],
        lo = mob ? 12 : S.side > 0 ? (G.cx - G.fw / 2) * VW - 30 : 30,
        hi = mob ? VW - 10 : S.side < 0 ? (G.cx + G.fw / 2) * VW + 4 : VW - 84;
      let right = off[0] > 0,
        ex = x + off[0] * f * grow,
        ey = y + off[1] * f * grow;
      // no room before the text column: put the label on the other side of the part
      if (right && ex + lw > hi + 24 && x - Math.abs(off[0]) * f - lw > lo) {
        right = false;
        ex = x - Math.abs(off[0]) * f;
      }
      ex = right ? Math.min(ex, hi - lw) : Math.max(ex, lo + lw);
      ey = clamp(ey, mob ? 74 : 24, VH - (mob ? 110 : 80));
      // squeezed back over its own part: no label is better than one that covers the thing it names
      if ((right ? ex < x + 6 : ex > x - 6) || (x > VW - 170 && y > VH - 60)) {
        el.label.style.opacity = "0";
        el.g.style.opacity = "0";
        el.dot.style.opacity = "0";
        continue;
      }
      const ex0 = ex - (right ? 16 : -16);
      el.g.setAttribute(
        "points",
        `${x.toFixed(1)},${y.toFixed(1)} ${ex0.toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`,
      );
      const len = Math.hypot(ex0 - x, ey - y) + 18;
      el.g.style.strokeDasharray = `${len}`;
      el.g.style.strokeDashoffset = `${len * (1 - show)}`;
      el.g.style.opacity = "1";
      el.dot.style.opacity = "1";
      el.dot.setAttribute("cx", x.toFixed(1));
      el.dot.setAttribute("cy", y.toFixed(1));
      el.label.style.opacity = String(smooth((show - 0.6) / 0.4));
      el.label.style.transform = `translate(${(right ? ex + 5 : ex - lw - 5).toFixed(1)}px, ${(ey - 14).toFixed(1)}px)`;
    }
  }

  /** Screen position of a part and the state behind it, read by the interaction tests. */
  const probe = (kind: string, i = 0) => {
    const ob =
      kind === "screw"
        ? P.screws[i]
        : kind === "cell"
          ? P.cells[i].body
          : kind === "can"
            ? P.cans[i].g
            : kind === "skill"
              ? P.chips[i].g
              : kind === "button"
                ? P.sideB
                : kind === "connector"
                  ? P.conn
                  : kind === "tray"
                    ? P.bin
                    : P.screen;
    v.setFromMatrixPosition(ob.matrixWorld).project(camera);
    const x = (v.x * 0.5 + 0.5) * VW,
      y = (-v.y * 0.5 + 0.5) * VH;
    return {
      x,
      y,
      hit: (cast(x, y)?.userData.pick as Pick | undefined)?.kind ?? null,
      rotY: rot.y,
      page,
      awake,
      unscrew: [...unscrew],
      out: [...out],
      egg,
      cell: cellS.map((q) => q.x),
      lid: lidS.map((q) => q.x),
      chip: chipS.map((q) => q.x),
      rollers: P.rollers.map((q) => q.x),
      plugged: !plug.off,
      explode: eShown,
      stop: STOPS[stopIx].id,
    };
  };
  const pickAt = (x: number, y: number) => {
    const q = cast(x, y)?.userData.pick as Pick | undefined;
    return q ? q.kind + ("i" in q ? q.i : "") : null;
  };
  Object.assign(canvas, { __probe: probe, __pick: pickAt });

  return {
    /** resolves once every shader is compiled */ ready: warmUp(renderer, scene, camera),
    frame,
    resize: size,
    /** text folded or unfolded: glide the camera to the new free area */ refit() {
      regionsTo = o.regions();
    },
    get explode() {
      return eShown;
    },
    setExplode(x: number) {
      userE = clamp(x);
      userEAt = axis;
    },
    skillPop(name: string) {
      const ix = P.chips.findIndex((c) => c.name === name);
      if (ix >= 0) {
        chipS[ix].v = 8;
        sound.tone(520 + (ix % 9) * 60, { dur: 0.1, type: "triangle", gain: 0.12 });
      }
    },
    nudge(dir: number) {
      rot.vy += dir * 3;
    },
    dispose() {
      disposed = true;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("contextmenu", ctxm);
      window.removeEventListener("resize", size);
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose?.();
        const ms = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        ms.forEach((q) => {
          const mm = q as THREE.MeshStandardMaterial;
          mm.map?.dispose();
          mm.emissiveMap?.dispose();
          mm.dispose();
        });
      });
      env.dispose();
      renderer.dispose();
    },
  };
}
export type Scene3 = ReturnType<typeof createScene>;
