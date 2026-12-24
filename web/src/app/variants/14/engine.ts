import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clamp, createDprGovernor, damp, lerp, smooth, span, type createSound } from "../_shared/kit";
import { createReflections, warmUp } from "../_shared/three";
import { LOOKS, createBoard, createLegendAtlas, type BoardFrame, type Influence } from "./scene/boards";
import { createKit } from "./scene/kit3d";
import { BOARDS, SITES, type Pose } from "./scene/sites";
import { Stage, type Hit, type Host, type SceneDef } from "./scene/stage";
import { LAST, STOP_LIST } from "./stops";

export type Engine = Awaited<ReturnType<typeof createEngine>>;
type Room = { low: THREE.Color; high: THREE.Color; desk: THREE.Color };
const room = ([low, high, desk]: string[]): Room => ({
  low: new THREE.Color(low),
  high: new THREE.Color(high),
  desk: new THREE.Color(desk),
});
type Free = { x: number; y: number; fw: number; fh: number };
/** Scenes stand on the tops of the keys, not on the plate below them. */
const FLOOR = 0.85;

export async function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    font: string;
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    typed: (ch: string) => void;
    say: (m: string) => void;
    go: (id: string) => void;
    /** which step of its system the scene is showing; -1 at rest */
    step: (stop: number, step: number) => void;
    picked: (n: number) => void;
    cancelled: () => boolean;
  },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  // without a graphics card everything is drawn by the processor: harder shadows, redrawn less often
  const info = renderer.getContext().getExtension("WEBGL_debug_renderer_info"),
    slow =
      !!info &&
      /swiftshader|llvmpipe|software/i.test(
        String(renderer.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL)),
      );
  renderer.shadowMap.type = slow ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(),
    fog = (scene.fog = new THREE.Fog(LOOKS[0].low, 20, 60)),
    cam = new THREE.PerspectiveCamera(30, 1, 0.5, 340);
  const refl = createReflections(
    renderer,
    (p) => {
      const r = new RoomEnvironment(renderer),
        t = p.fromScene(r, 0.04);
      r.dispose();
      return t;
    },
    () => [scene],
  );
  scene.environment = refl.texture;
  const hemi = new THREE.HemisphereLight("#fff8ff", "#a38fc0", 0.62),
    sun = new THREE.DirectionalLight("#ffeedb", 1.75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -15, bottom: -15, right: 15, top: 15, near: 1, far: 64 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  scene.add(hemi, sun, sun.target);

  const upright = innerWidth / innerHeight < 0.85,
    kit = createKit(o.font, upright && innerWidth < 600);
  /* the room: a backdrop that is pale at the horizon, and a desk */
  const skyLow = new THREE.Color(LOOKS[0].low),
    skyHigh = new THREE.Color(LOOKS[0].high);
  const skyM = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { low: { value: skyLow }, high: { value: skyHigh } },
    vertexShader:
      "varying float h; void main(){ h = position.y / 150.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader:
      "uniform vec3 low; uniform vec3 high; varying float h; void main(){ gl_FragColor = vec4(mix(low, high, smoothstep(0.0, 0.42, h)), 1.0);\n#include <colorspace_fragment>\n}",
  });
  kit.addMaterial(skyM);
  const sky = new THREE.Mesh(
    kit.geo("sky", () => new THREE.SphereGeometry(150, 24, 32)),
    skyM,
  );
  sky.frustumCulled = false;
  sky.renderOrder = -1;
  scene.add(sky);
  const deskM = kit.mat(LOOKS[0].desk, 0.85),
    desk = kit.mesh(
      kit.geo("desk", () => new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2)),
      deskM,
      scene,
      30,
      -1.35,
      -26,
    );
  desk.castShadow = false;

  /* four keyboards, and a scene for every stop; a pause after each piece keeps the page alive while it builds */
  const pause = () => new Promise((r) => setTimeout(r, 0)),
    legend = createLegendAtlas(kit),
    boards: ReturnType<typeof createBoard>[] = [];
  for (let i = 0; i < BOARDS.length; i++) {
    boards.push(createBoard(kit, scene, LOOKS[i], BOARDS[i][0], BOARDS[i][1], 14 + i, legend));
    await pause();
  }
  let wave = -1;
  const click = (pitch = 1) => {
      o.sound.noise({ dur: 0.035, freq: 1900 * pitch, q: 1.4, gain: 0.5 });
      o.sound.tone(260 * pitch, { dur: 0.05, type: "triangle", gain: 0.22, to: 156 * pitch });
    },
    chime = (notes: number[], gap = 0.12) =>
      notes.forEach((n, i) => o.sound.tone(n, { dur: 0.6, gain: 0.13, delay: i * gap })),
    doWave = (msg = "") => {
      wave = 0;
      chime([262, 330, 392]);
      if (msg) o.say(msg);
    };
  let spelled = "";
  const type = (ch: string) => {
    o.typed(ch);
    spelled = (spelled + ch).slice(-4);
    if (spelled === "UDAY") {
      spelled = "";
      doWave("Stadium wave!");
    }
  };
  const host: Host = {
    click,
    chime,
    whoosh: (up = false) =>
      o.sound.noise({ dur: 0.35, freq: up ? 500 : 1400, to: up ? 2400 : 400, gain: 0.3 }),
    say: o.say,
    go: o.go,
    wave: () => doWave(),
    type,
    picked: o.picked,
  };
  const stages: {
    stage: Stage;
    def: SceneDef;
    x: number;
    z: number;
    board: number;
    pose: Pose;
    tall: Pose;
    room: Room;
  }[] = [];
  for (const info of STOP_LIST) {
    const site = SITES[info.id],
      stage = new Stage(kit, host, site.pose.az),
      def = site.make(stage),
      x = BOARDS[site.board][0] + site.at[0],
      z = BOARDS[site.board][1] + site.at[1];
    stage.root.position.set(x, FLOOR, z);
    scene.add(stage.root);
    stages.push({
      stage,
      def,
      x,
      z,
      board: site.board,
      pose: site.pose,
      tall: { ...site.pose, ...site.tall },
      room: room(site.sky ?? [LOOKS[site.board].low, LOOKS[site.board].high, LOOKS[site.board].desk]),
    });
    await pause();
    if (o.cancelled()) break;
  }

  /* --- the window --- */
  let W = 1,
    H = 1,
    portrait = upright;
  const frees: Record<"left" | "right" | "bottom", Free> = {
    left: { x: 0, y: 0, fw: 1, fh: 1 },
    right: { x: 0, y: 0, fw: 1, fh: 1 },
    bottom: { x: 0, y: 0, fw: 1, fh: 1 },
  };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(W, H, false);
    },
    { min: slow ? 0.5 : 0.7, max: 1.75 },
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
    portrait = W / H < 0.85;
    if (portrait) {
      const f = W < 600 ? { x: 0, y: 0.215, fw: 0.97, fh: 0.36 } : { x: 0, y: 0.17, fw: 0.94, fh: 0.5 };
      frees.left = frees.right = frees.bottom = f;
    } else {
      const low = H < 520;
      frees.left = low
        ? { x: -0.24, y: -0.02, fw: 0.5, fh: 0.82 }
        : { x: -0.19, y: -0.035, fw: 0.59, fh: 0.8 };
      frees.right = { ...frees.left, x: -frees.left.x };
      frees.bottom = { x: 0, y: 0.115, fw: 0.92, fh: 0.6 };
    }
  };
  const rs = () => resize();
  addEventListener("resize", rs);
  resize(true);

  /* --- pointer --- */
  const focus = new THREE.Vector3(),
    look = new THREE.Vector3(),
    ray = new THREE.Raycaster(),
    ptr = new THREE.Vector2(),
    lean = new THREE.Vector2(),
    hitP = new THREE.Vector3(),
    planeY = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.7);
  let here = 0, // the stop in front of the camera
    hovered: Hit | null = null;
  type Got = { hit?: Hit; board: number; i: number };
  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, cam);
  };
  const pick = (): Got | null => {
    const s = stages[here];
    const h = ray.intersectObject(s.stage.root, true).find((q) => {
      for (let n: THREE.Object3D | null = q.object; n; n = n.parent) if (!n.visible) return false;
      return true;
    });
    if (h) {
      // a letter painted on a cap counts as the cap: climb until something that can be touched is found
      for (const t of s.stage.hits) {
        if (t.mesh === h.object) return { hit: t, board: s.board, i: -1 };
        let n: THREE.Object3D | null = h.object.parent;
        for (let k = 0; n && k < 2; k++, n = n.parent)
          if (n === t.mesh.parent && n !== s.stage.root) return { hit: t, board: s.board, i: -1 };
      }
      return null;
    }
    if (!ray.ray.intersectPlane(planeY, hitP)) return null;
    const i = boards[s.board].at(hitP.x, hitP.z);
    return i < 0 ? null : { board: s.board, i };
  };
  let pointed = false;
  let drag: { id: number; x: number; y: number; got: Got | null; cap: boolean } | null = null;
  const act = (g: Got) => {
    if (g.hit) return g.hit.press();
    const b = boards[g.board];
    b.hit(g.i);
    click();
    type(b.glyph[g.i]);
  };
  const setHover = (g: Got | null) => {
    if (hovered !== (g?.hit ?? null)) {
      hovered?.hover?.(false);
      hovered = g?.hit ?? null;
      hovered?.hover?.(true);
    }
    boards.forEach((b, i) => b.setHover(g && !g.hit && g.board === i ? g.i : -1));
  };
  const down = (e: PointerEvent) => {
    if (drag?.id === e.pointerId) up(e); // its end was lost, for example to a context menu
    if (drag || e.button) return;
    aim(e);
    const got = pick();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, got, cap: false };
    if (!got) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* gone already */
    }
    if (e.pointerType === "touch") return; // a finger may be about to scroll: wait until it lifts
    act(got);
    if (!got.hit) boards[got.board].hold(got.i, true);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse")
      lean.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    if (!drag) {
      if (e.pointerType === "mouse") {
        aim(e);
        pointed = true; // looked up once per picture, however often the mouse reports
      }
      return;
    }
    if (e.pointerId !== drag.id) return;
    if (e.pointerType === "mouse" && !e.buttons) return up(e);
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y,
      scrolls = e.pointerType === "touch" && Math.abs(dy) > Math.abs(dx);
    const g = drag.got;
    if (!g || g.hit) return;
    const b = boards[g.board];
    if (!drag.cap && Math.hypot(dx, dy) > 12 && !scrolls) {
      drag.cap = true;
      Object.assign(b.grab, { i: g.i, x: 0, y: 0, z: 0, v: 0, on: true });
      b.hold(g.i, false);
      canvas.dataset.snapPause = "";
      o.sound.tone(300, { dur: 0.12, to: 700, gain: 0.2 });
    }
    if (drag.cap) {
      aim(e);
      planeY.constant = -2.6;
      if (ray.ray.intersectPlane(planeY, hitP)) {
        b.grab.x = clamp(hitP.x - b.worldX(g.i), -14, 14);
        b.grab.z = clamp(hitP.z - b.worldZ(g.i), -10, 10);
      }
      planeY.constant = -0.7;
    }
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { got } = drag;
    if (
      e.type === "pointerup" &&
      e.pointerType === "touch" &&
      !drag.cap &&
      got &&
      Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 12
    )
      act(got);
    if (got && !got.hit) {
      boards[got.board].hold(got.i, false);
      boards[got.board].grab.on = false;
    }
    delete canvas.dataset.snapPause;
    drag = null;
  };
  const leave = () => {
    setHover(null);
    lean.set(0, 0);
  };
  const events = {
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: up,
    lostpointercapture: up,
    pointerleave: leave,
  };
  for (const [k, f] of Object.entries(events)) canvas.addEventListener(k, f as EventListener);

  /* --- one picture --- */
  const near: Influence[] = [],
    bf: BoardFrame = { dt: 0, t: 0, step: 0, calm: 1, focus, arch: 0, wave, near },
    calm = o.reduced ? 0 : 1,
    ons = new Float32Array(stages.length),
    eye = { x: 0, y: 0 };
  let ticks = 0,
    told = "";
  const landed = () => click(0.8);
  const frame = (step: number, dt: number, t: number) => {
    gov.sample(dt);
    if (o.reduced) step = Math.round(step);
    here = Math.round(step);
    const k = Math.min(LAST - 1, Math.max(0, Math.floor(step))),
      f = clamp(step - k),
      u = smooth(span(f, 0.06, 0.94)),
      A = stages[k],
      B = stages[k + 1],
      a = portrait ? A.tall : A.pose,
      b = portrait ? B.tall : B.pose,
      arch = Math.sin(u * Math.PI),
      fa = frees[STOP_LIST[k].side],
      fb = frees[STOP_LIST[k + 1].side];
    look.set(
      lerp(A.x + a.t[0], B.x + b.t[0], u),
      FLOOR + lerp(a.t[1], b.t[1], u),
      lerp(A.z + a.t[2], B.z + b.t[2], u),
    );
    focus.set(lerp(A.x, B.x, u), 0, lerp(A.z, B.z, u));
    const tan = Math.tan((cam.fov * Math.PI) / 360),
      fit = (s: Pose, r: Free) => Math.max(s.h / 2 / tan / r.fh, s.w / 2 / tan / cam.aspect / r.fw);
    eye.x = damp(eye.x, lean.x * calm, 3, dt);
    eye.y = damp(eye.y, lean.y * calm, 3, dt);
    const dist = lerp(fit(a, fa), fit(b, fb), u) * (1 + arch * (b.pull ?? 0.04)),
      el = clamp(lerp(a.el, b.el, u) + arch * (b.lift ?? 0) + eye.y * 0.05, 0.14, 1.35),
      az = lerp(a.az, b.az, u) + calm * Math.sin(t * 0.3) * 0.018 + eye.x * 0.09;
    cam.position.set(
      look.x + Math.sin(az) * Math.cos(el) * dist,
      look.y + Math.sin(el) * dist,
      look.z + Math.cos(az) * Math.cos(el) * dist,
    );
    cam.lookAt(look);
    sky.position.copy(cam.position);
    // the subject sits in the part of the window that the card leaves free
    cam.setViewOffset(W, H, lerp(fa.x, fb.x, u) * W, lerp(fa.y, fb.y, u) * H, W, H);
    fog.near = dist + 11;
    fog.far = dist + 34 + arch * 26; // at rest the next keyboard is out of sight
    const ca = A.room,
      cb = B.room;
    skyLow.lerpColors(ca.low, cb.low, u);
    skyHigh.lerpColors(ca.high, cb.high, u);
    deskM.color.lerpColors(ca.desk, cb.desk, u);
    fog.color.copy(skyLow);
    sun.target.position.copy(focus);
    sun.position.set(focus.x - 9, 24, focus.z + 10);
    if (wave >= 0 && (wave += dt) > 4.5) wave = -1;
    near.length = 0;
    stages.forEach((s, i) => {
      const on = 1 - smooth(span(Math.abs(step - i), 0.3, 0.82));
      ons[i] = on;
      s.stage.rise(on);
      if (on <= 0.003) return;
      s.def.frame(dt, t, on, calm);
      near.push({ x: s.x, z: s.z, foot: s.def.foot, on, land: s.def.land, inside: s.def.inside });
    });
    Object.assign(bf, { dt, t, step, calm, arch, wave });
    boards.forEach((b2, i) => {
      b2.root.visible = i === A.board || i === B.board;
      if (b2.root.visible) b2.update(bf, landed);
    });
    const now = stages[here].def.flow?.step ?? -1,
      key = `${here}|${now}`;
    if (key !== told) {
      told = key;
      o.step(here, now);
    }
    if (pointed && !drag) {
      const g = pick();
      canvas.style.cursor = g ? (g.hit ? "pointer" : "grab") : "";
      setHover(g);
    }
    pointed = false;
    renderer.shadowMap.needsUpdate = ticks++ % (slow ? 4 : 2) === 0;
    renderer.render(scene, cam);
  };

  /* For the tests: where on screen a part can be touched, and what the scene is doing. */
  const spot = new THREE.Vector3(),
    screen = () => [((spot.x + 1) / 2) * W, ((1 - spot.y) / 2) * H] as [number, number];
  Object.assign(canvas, {
    keys: {
      cap(n = 0): [number, number] | null {
        const b = boards[stages[here].board];
        for (let i = 0; i < b.glyph.length; i++) {
          if (b.isOpen(i) || Math.hypot(b.worldX(i) - focus.x, b.worldZ(i) - focus.z) > 11) continue;
          spot.set(b.worldX(i), 0.7, b.worldZ(i)).project(cam);
          const [px, py] = screen();
          if (document.elementFromPoint(px, py) !== canvas) continue;
          ray.setFromCamera(ptr.set(spot.x, spot.y), cam);
          if (pick()?.i === i && n-- <= 0) return [px, py];
        }
        return null;
      },
      part(n = 0): [number, number] {
        stages[here].stage.hits[n].mesh.getWorldPosition(spot);
        spot.y += 0.4;
        spot.project(cam);
        return screen();
      },
      seek(u: number) {
        const f = stages[here].def.flow;
        if (f) f.u = u;
      },
      state: () => ({
        here,
        flow: stages[here].def.flow?.u ?? -1,
        wave,
        pulled: Math.max(...boards.map((b) => (b.grab.i >= 0 ? b.grab.y : -1))),
      }),
    },
  });
  // hand the painted labels to the graphics card now, a few at a time, so that no stop stutters when it first appears
  for (let i = 0; i < kit.textures.length && !o.cancelled(); i++) {
    renderer.initTexture(kit.textures[i]);
    if (i % 8 === 7) await pause();
  }
  const ready = warmUp(renderer, scene, cam);
  return {
    ready,
    frame,
    run: (i: number) => stages[i].def.run(),
    pick: (i: number, n: number) => stages[i].def.pick?.(n),
    pressSkill: (name: string) =>
      (stages[STOP_LIST.findIndex((s) => s.id === "skills")].def as { press?: (n: string) => void }).press?.(
        name,
      ),
    release: () => boards.forEach((b) => b.releaseAll()),
    type(ch: string) {
      const b = boards[stages[here].board],
        i = b.nearest(ch, focus);
      if (i >= 0) {
        b.hit(i);
        b.hold(i, true);
      }
      click();
      type(ch);
    },
    dispose() {
      for (const [k, f] of Object.entries(events)) canvas.removeEventListener(k, f as EventListener);
      removeEventListener("resize", rs);
      scene.traverse(
        (n) => (n as THREE.InstancedMesh).isInstancedMesh && (n as THREE.InstancedMesh).dispose(),
      );
      kit.dispose();
      refl.dispose();
      renderer.dispose();
    },
  };
}
