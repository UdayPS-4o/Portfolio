/* Camera, light, input and the order of the stops. Each stop's own machinery lives in work, projects and closing. */
import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, smooth, type createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { BOARDS, JOURNEY, LAST, freeRect, layoutFor } from "../stops";
import { PLACES, createBoards } from "./board";
import { contact, education, skills, type SkillsStage } from "./closing";
import type { Fonts } from "./lib";
import { createPen } from "./pen";
import { checkout, copytrading, ehr, fieldops, projects, ticketing } from "./projects";
import { Part, Stage, type Ctx } from "./stage";
import { about, akin, delivo, experience, intro, tradyon } from "./work";

type Cam = {
  at: [number, number, number];
  az: number;
  el: number;
  w: number;
  h: number;
  up?: { w?: number; h?: number; at?: [number, number, number]; el?: number };
};
/** Where the camera rests: what it looks at, from which side, and how wide and high the picture must be. */
const CAMS: Cam[] = [
  { at: [1.1, 3.1, 0.6], az: -0.2, el: 0.3, w: 23.6, h: 9.9, up: { w: 15, h: 10, at: [0.1, 3, 0.6] } },
  { at: [0, 1.3, 0.9], az: 0.24, el: 0.66, w: 14.6, h: 13.6 },
  { at: [0, 2.5, 0.7], az: -0.17, el: 0.34, w: 28, h: 9, up: { w: 28, at: [0, 3.6, 0.7] } },
  { at: [-0.5, 2.5, 0.3], az: 0.2, el: 0.5, w: 15.6, h: 13.6 },
  { at: [0, 1.6, 0.6], az: -0.2, el: 0.6, w: 16.8, h: 14.2 },
  { at: [-0.3, 1.6, 0.6], az: 0.2, el: 0.54, w: 16.8, h: 13.6 },
  { at: [0, 1.8, 0.8], az: 0.26, el: 0.66, w: 26, h: 9, up: { w: 26, at: [0, 2.6, 0.8] } },
  { at: [-0.1, 2.1, 0.8], az: -0.14, el: 0.54, w: 17.4, h: 16.2 },
  { at: [-0.2, 1.7, 0.9], az: 0.2, el: 0.54, w: 17, h: 14.2 },
  { at: [0, 1.6, 0], az: -0.16, el: 0.62, w: 17.2, h: 16.6, up: { w: 18.8, at: [0.35, 1.6, 0] } },
  { at: [0, 1.4, 0], az: 0.16, el: 0.58, w: 18, h: 17 },
  { at: [0.1, 1.2, 1.4], az: -0.16, el: 0.58, w: 17, h: 15.4 },
  { at: [-1.1, 0, 0.1], az: 0, el: 1.12, w: 29.8, h: 14, up: { w: 15, h: 11.6, at: [0, 0, 0], el: 1.25 } },
  { at: [0.5, 1.7, 0.4], az: -0.12, el: 0.62, w: 17.4, h: 16, up: { w: 17, h: 17.6, el: 0.54 } },
  { at: [0, 3.4, 0.2], az: -0.2, el: 0.42, w: 14.4, h: 13 },
];
const BUILD: ((s: Stage, upright: boolean) => SkillsStage | void)[] = [
  intro,
  about,
  experience,
  akin,
  tradyon,
  delivo,
  projects,
  fieldops,
  ehr,
  checkout,
  ticketing,
  copytrading,
  skills,
  education,
  contact,
];
const FOV = 26;
const pause = () => new Promise<void>((r) => setTimeout(r, 0));

export type Engine = Awaited<ReturnType<typeof createEngine>>;

export async function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    fonts: Fonts;
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    onStep: (stop: number, step: number) => void;
    say: (t: string) => void;
    onInk: (count: number, solid: boolean) => void;
    onDrag: (on: boolean) => void;
    visibleHeight: () => number;
    /** upright phones: where the card of a stop begins, in pixels from the top */ cardTop: (
      stop: number,
    ) => number;
  },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#c9d5e3");
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 420);

  const env = createReflections(
    renderer,
    (pmrem) => {
      const room = new THREE.Scene(),
        glow = (c: string, i: number) =>
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) });
      room.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(40, 24, 40),
          new THREE.MeshBasicMaterial({ color: "#a9b9cc", side: THREE.BackSide }),
        ),
      );
      const put = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        room.add(b);
      };
      put(40, 0.5, 40, 0, -11, 0, glow("#eef3f8", 1));
      for (const z of [-9, 3, 15]) put(26, 0.4, 4, 0, 11.4, z, glow("#ffffff", 4.5));
      for (const x of [-12, 0, 12]) put(7, 12, 0.4, x, 1, 19.4, glow("#fffdf6", 2.6));
      return pmrem.fromScene(room, 0.03);
    },
    () => [scene],
  );
  scene.environment = env.texture;

  const sun = new THREE.DirectionalLight("#fff6e6", 1.95);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
  scene.add(sun, sun.target, new THREE.HemisphereLight("#ffffff", "#aebdd4", 1.2));

  const metal = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.25,
    envMapIntensity: 0.8,
  });
  scene.add(createBoards(metal));
  const shade = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.ShadowMaterial({ color: "#132448", opacity: 0.24, depthWrite: false }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.006;
  shade.receiveShadow = true;
  shade.renderOrder = 1;
  scene.add(shade);

  const sfx: Ctx["sfx"] = (k) => {
    const { sound } = o;
    if (k === "pop") sound.tone(420, { to: 760, dur: 0.12, type: "triangle", gain: 0.2 });
    else if (k === "tick") sound.noise({ dur: 0.05, freq: 3200, q: 2, gain: 0.16 });
    else if (k === "thud") {
      sound.tone(130, { to: 58, dur: 0.2, gain: 0.4 });
      sound.noise({ dur: 0.07, freq: 420, gain: 0.14 });
    } else if (k === "whoosh") sound.noise({ dur: 0.34, freq: 500, to: 2600, q: 0.8, gain: 0.14 });
    else
      [660, 880, 1320].forEach((f, i) =>
        sound.tone(f, { delay: i * 0.07, dur: 0.22, type: "triangle", gain: 0.13 }),
      );
  };

  /* size: height-only changes under 120 px on touch are the browser's own bars */
  let W = 1,
    H = 1,
    seen = 1,
    dpr = 1;
  const measure = (force = false) => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!force && w === W && Math.abs(h - H) < (matchMedia("(pointer: coarse)").matches ? 120 : 1)) return;
    W = w;
    H = h;
    seen = Math.min(h, o.visibleHeight() || h);
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
  };
  const gov = createDprGovernor(
    (d) => {
      dpr = d;
      renderer.setPixelRatio(d);
      if (W > 1) renderer.setSize(W, H, false);
    },
    { min: 0.7, max: 1.75 },
  );
  measure(true);
  const upright = layoutFor(W, seen) === "up";

  const stages: (Stage | undefined)[] = [];
  let notes: SkillsStage | undefined,
    dead = false;
  const build = (i: number) => {
    const b = BOARDS[JOURNEY[i].board],
      ctx: Ctx = {
        fonts: o.fonts,
        reduced: o.reduced,
        upright,
        onStep: (n) => o.onStep(i, n),
        say: o.say,
        sfx: (k) => stages[i]?.on && sfx(k),
      },
      s = new Stage(
        ctx,
        { board: b.color, ink: b.ink, label: b.label, arrow: b.label },
        PLACES[i][0],
        PLACES[i][1],
      );
    const made = BUILD[i](s, upright);
    if (made) notes = made;
    if (JOURNEY[i].kind === "card")
      s.sketch({ white: "#a9bddd", blue: "#7fa6f7", green: "#5cba8b", red: "#ff9a90" }[JOURNEY[i].board]);
    s.group.traverse((x) => {
      const m = x as THREE.Mesh;
      if (m.isMesh && m.material === s.mats.line) m.raycast = () => {};
    });
    scene.add(s.group);
    stages[i] = s;
  };
  const pen = createPen(scene, sfx);

  /* ---- camera ---- */
  type Pose = { x: number; y: number; z: number; az: number; el: number; d: number; ox: number; oy: number };
  const poses: Pose[] = [];
  const compose = () => {
    const l = layoutFor(W, seen);
    CAMS.forEach((c, i) => {
      const u = l === "up" ? c.up : undefined,
        f = freeRect(JOURNEY[i].kind, W, seen, l === "up" ? o.cardTop(i) : 0),
        at = u?.at ?? c.at,
        low = l === "up" && !u ? 0.1 : 0, // a flatter view fills the wide, low picture of a phone
        d =
          (H / (2 * Math.tan((FOV * Math.PI) / 360))) *
          Math.max((u?.w ?? c.w) / f.w, ((u?.h ?? c.h) * (1 - low * 1.5)) / f.h);
      poses[i] = {
        x: PLACES[i][0] + at[0],
        y: at[1],
        z: PLACES[i][1] + at[2],
        az: c.az,
        el: (u?.el ?? c.el) - low,
        d,
        ox: W / 2 - (f.x + f.w / 2),
        oy: H / 2 - (f.y + f.h / 2),
      };
    });
  };
  compose();
  const cur: Pose = { ...poses[0] },
    look = new THREE.Vector3(),
    sway = { x: 0, y: 0 };
  const place = (step: number, dt: number) => {
    const i = Math.min(LAST - 1, Math.floor(step)),
      f = smooth(clamp(step - i)),
      a = poses[i],
      b = poses[i + 1],
      far = JOURNEY[i].board !== JOURNEY[i + 1].board ? 1 : 0.35,
      arc = Math.sin(f * Math.PI);
    for (const k of ["x", "y", "z", "az", "el", "d", "ox", "oy"] as const) cur[k] = lerp(a[k], b[k], f);
    const d = cur.d * (1 + arc * 0.22 * far),
      el = cur.el + arc * (far > 0.5 ? 0.3 : -0.05),
      az = cur.az + arc * (i % 2 ? 0.25 : -0.25);
    sway.x = damp(sway.x, o.reduced ? 0 : ptr.nx * 0.045, 4, dt);
    sway.y = damp(sway.y, o.reduced ? 0 : ptr.ny * 0.03, 4, dt);
    look.set(cur.x, cur.y, cur.z);
    const e = el - sway.y,
      q = az + sway.x;
    camera.position.set(
      cur.x + Math.sin(q) * Math.cos(e) * d,
      cur.y + Math.sin(e) * d,
      cur.z + Math.cos(q) * Math.cos(e) * d,
    );
    camera.lookAt(look);
    camera.near = Math.max(1, d * 0.2);
    camera.far = d + 260;
    camera.aspect = W / H;
    camera.setViewOffset(W, H, cur.ox, cur.oy, W, H);
    camera.updateMatrixWorld();
    const sx = Math.round(cur.x * 2) / 2,
      sz = Math.round(cur.z * 2) / 2;
    sun.target.position.set(sx, 0, sz);
    sun.position.set(sx - 13, 26, sz + 13);
    sun.target.updateMatrixWorld();
    shade.position.x = sx;
    shade.position.z = sz;
  };

  /* ---- pointer ---- */
  const ptr = { nx: 0, ny: 0, in: false },
    ray = new THREE.Raycaster(),
    ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    hit = new THREE.Vector3(),
    ndc = new THREE.Vector2();
  let now = 0,
    grab: { p: Part; s: Stage; dx: number; dz: number; moved: boolean } | null = null,
    down: { x: number; y: number; id: number } | null = null,
    hover: Part | null = null,
    lastPick = 0;
  const aim = (e: { clientX: number; clientY: number }) => {
    const r = canvas.getBoundingClientRect();
    ptr.nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ptr.ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    ndc.set(ptr.nx, ptr.ny);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(ground, hit);
  };
  const pick = () => {
    const s = stages[now];
    if (!s?.on) return null;
    let best: Part | null = null,
      d = 1e9;
    for (const p of s.parts) {
      const h = ray.intersectObject(p.body, true)[0];
      if (h && h.distance < d) ((d = h.distance), (best = p));
    }
    return best;
  };
  const cursor = (p: Part | null) => {
    canvas.style.cursor = p ? (p.o.fixed ? "pointer" : "grab") : "crosshair";
  };
  const onDown = (e: PointerEvent) => {
    if (e.button || down) return;
    aim(e);
    down = { x: e.clientX, y: e.clientY, id: e.pointerId };
    ptr.in = true;
    const p = pick(),
      s = stages[now];
    if (p && s)
      grab = {
        p,
        s,
        dx: s.group.position.x + p.x - hit.x,
        dz: s.group.position.z + p.z - hit.z,
        moved: false,
      };
    else pen.begin(hit.x, hit.z);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already gone */
    }
    o.onDrag(true);
  };
  const onMove = (e: PointerEvent) => {
    if (!aim(e)) return;
    ptr.in = true;
    if (!down) {
      if (e.pointerType === "mouse" && performance.now() - lastPick > 60) {
        lastPick = performance.now();
        const p = pick();
        if (p !== hover) {
          hover = p;
          if (p && !o.reduced) p.bump(0.28);
        }
        cursor(p);
      }
      return;
    }
    if (e.pointerId !== down.id) return;
    if (grab) {
      const { s } = grab;
      if (!grab.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) {
        grab.moved = true;
        s.held = !grab.p.o.fixed;
        if (s.held) sfx("pop");
      }
      if (grab.moved && !grab.p.o.fixed) {
        canvas.style.cursor = "grabbing";
        grab.p.root.position.x = clamp(hit.x + grab.dx - s.group.position.x, -14, 14);
        grab.p.root.position.z = clamp(hit.z + grab.dz - s.group.position.z, -9, 9);
        grab.p.hop = damp(grab.p.hop, 0.5, 10, 0.03);
      }
    } else {
      // every point the hand made, not only one per frame: loops stay round
      for (const q of e.getCoalescedEvents?.() ?? []) if (aim(q)) pen.move(hit.x, hit.z);
      if (aim(e)) pen.move(hit.x, hit.z);
    }
  };
  const finish = (cancel: boolean) => {
    if (grab) {
      const { s } = grab;
      if (!grab.moved && !cancel) {
        if (grab.p.o.onTap) {
          s.stopTweens();
          for (const p of s.parts) p.hop = 0;
          grab.p.o.onTap();
        }
        grab.p.bump(1.3);
        sfx("pop");
      } else if (!grab.p.o.fixed && grab.moved) {
        grab.p.hop = 0;
        grab.p.bump(1.4);
        if (notes && s === stages[now] && JOURNEY[now].id === "skills") notes.drop(grab.p);
        else sfx("thud");
      }
      s.held = false;
    } else if (pen.drawing) {
      if (cancel) pen.cancel();
      const solid = !cancel && pen.end();
      o.onInk(pen.count, solid);
    }
    grab = null;
    down = null;
    o.onDrag(false);
  };
  const onUp = (e: PointerEvent) => down?.id === e.pointerId && finish(false);
  const onCancel = (e: PointerEvent) => down?.id === e.pointerId && finish(true);
  const onLeave = () => {
    if (!down) ptr.in = false;
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);
  canvas.addEventListener("pointerleave", onLeave);
  const onSize = () => {
    measure();
    compose();
  };
  addEventListener("resize", onSize);

  /* ---- build: the first picture at once, the rest in small pieces ---- */
  build(0);
  await pause();
  const first = Math.round(
    clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * LAST,
  );
  if (first) build(first);
  await pause();
  const rest = (async () => {
    for (let i = 1; i <= LAST; i++) {
      if (dead) return;
      if (!stages[i]) build(i);
      await new Promise((r) => setTimeout(r, 30));
    }
    // prepare the shaders of the later stops, so that arriving there does not stutter
    const hidden = stages.filter((s) => s && !s.group.visible).map((s) => s!.group);
    for (const g of hidden) g.visible = true;
    const warm = warmUp(renderer, scene, camera, 5000);
    for (const g of hidden) g.visible = false;
    await warm;
  })();
  for (const s of stages) if (s) s.group.visible = true;
  await warmUp(renderer, scene, camera, 5000);

  const penAt = new THREE.Vector3();
  /* for the interaction tests: where a part can be touched, and what state it is in */
  const spot = new THREE.Vector3(),
    boxed = new THREE.Box3();
  (canvas as HTMLCanvasElement & { board?: unknown }).board = {
    find(stop: number, part: number) {
      const p = stages[stop]?.parts[part];
      if (!p) return null;
      boxed.setFromObject(p.body).getCenter(spot).project(camera);
      return [((spot.x + 1) / 2) * W, ((1 - spot.y) / 2) * H];
    },
    ground(x: number, z: number) {
      spot.set(x + PLACES[now][0], 0, z + PLACES[now][1]).project(camera);
      return [((spot.x + 1) / 2) * W, ((1 - spot.y) / 2) * H];
    },
    advance(stop: number, seconds: number) {
      for (let k = 0; k < seconds; k += 0.05) stages[stop]?.update(0.05, k);
    },
    state(stop: number) {
      const s = stages[stop];
      return {
        on: !!s?.on,
        age: s?.age ?? 0,
        ink: pen.count,
        parts: s?.parts.map((p) => [p.x, p.z, p.hop, p.k]) ?? [],
      };
    },
  };
  return {
    rest,
    frame(step: number, target: number, dt: number, t: number) {
      gov.sample(dt);
      now = Math.round(clamp(step, 0, LAST));
      place(clamp(step, 0, LAST), dt);
      for (let i = 0; i <= LAST; i++) {
        const s = stages[i];
        if (!s) continue;
        s.on = Math.abs(target - i) < 0.5 && Math.abs(step - i) < 0.62;
        s.update(dt, o.reduced ? 0 : t); // ambient motion runs on t: with reduced motion it stands still
      }
      /* the big marker: at home on the first stop, elsewhere only while drawing */
      const drawing = pen.drawing,
        home = now === 0 && Math.abs(step) < 0.4;
      if (drawing || (home && ptr.in)) penAt.copy(hit);
      else {
        const q = o.reduced ? 0 : t * 0.55;
        if (upright) penAt.set(4 + Math.sin(q) * 0.5, 0, 5.2 + Math.sin(q * 2) * 0.3);
        else penAt.set(8.5 + Math.sin(q * 2.3) * 0.3, 0, 3.2 + Math.sin(q * 3.7) * 0.25);
      }
      pen.update(
        dt,
        penAt.x,
        penAt.z,
        drawing || home,
        drawing || (home && !ptr.in),
        home ? (upright ? 0.48 : 0.76) : 0.62,
      );
      renderer.render(scene, camera);
    },
    run: (i: number) => {
      const s = stages[i];
      if (!s) return;
      s.stopTweens();
      for (const p of s.parts) p.hop = 0;
      s.run();
    },
    /** Lays the machine flat again: the state before it was built. */
    flat: (i: number, on: boolean) => {
      const s = stages[i];
      if (!s || s.flat === on) return;
      s.flat = on;
      s.stopTweens();
      for (const p of s.parts) p.hop = 0;
      sfx(on ? "whoosh" : "thud");
    },
    hue: pen.setHue,
    wipe() {
      pen.wipe();
      o.onInk(0, false);
    },
    /** Fits the pictures to the cards again, once the cards have their final height. */
    refit: compose,
    notesSorted: () => notes?.sorted() ?? true,
    dispose() {
      dead = true;
      removeEventListener("resize", onSize);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("pointerleave", onLeave);
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        for (const a of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
          (a as THREE.MeshBasicMaterial).map?.dispose();
          a.dispose();
        }
      });
      pen.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
