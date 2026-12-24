import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clamp, createDprGovernor, lerp, smooth, type createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { STOPS } from "../copy";
import { createCrowd, ROGUE, SUN } from "./crowd";
import { createKit, type Stop } from "./kit";
import { STOP_BUILDERS } from "./stops";

export type Engine = Awaited<ReturnType<typeof createEngine>>;
export type Rect = { x: number; y: number; w: number; h: number };
type Options = {
  font: string;
  reduced: boolean;
  sound: ReturnType<typeof createSound>;
  /** The part of the window the scene may use at a stop. */ room: (i: number, w: number, h: number) => Rect;
  note: (text: string, x?: number, y?: number) => void;
  cursor: (c: string) => void;
  dragging: (on: boolean) => void;
};

const APART = 104, // metres between two stops
  FOV = 24;
const pause = () => new Promise((r) => setTimeout(r, 0));

export async function createEngine(canvas: HTMLCanvasElement, o: Options) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    stencil: true,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const soft = /swiftshader|llvmpipe|software/i.test(
    (() => {
      const gl = renderer.getContext(),
        ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    })(),
  );
  const touch = matchMedia("(pointer: coarse)").matches;

  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 4, 900);
  const env = createReflections(
    renderer,
    (pmrem) => pmrem.fromScene(new RoomEnvironment(), 0.04),
    () => [scene],
  );
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight("#fff3dc", 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.08;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 1, far: 190 });
  scene.add(sun, sun.target, new THREE.HemisphereLight("#ffffff", "#d6cdf0", 1.45));

  /* the ground: one plane whose colour is swept over by the next chapter's */
  const wipe = {
    uA: { value: new THREE.Color() },
    uB: { value: new THREE.Color() },
    uC: { value: new THREE.Vector3() },
  };
  const groundMat = new THREE.MeshLambertMaterial({ color: "#ffffff" });
  groundMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, wipe);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vG;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvG=(modelMatrix*vec4(position,1.)).xz;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vG; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC;",
      )
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nfloat gd=distance(vG,uC.xy); diffuseColor.rgb=mix(uB,uA,smoothstep(uC.z-.25,uC.z+.25,gd));",
      );
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  /* the stops, one after the other, so that the page never freezes for long */
  let W = innerWidth,
    H = innerHeight;
  const portrait = W < 1024 && H > W * 0.9;
  const pops = {
    pop: (f: number) => o.sound.tone(f, { dur: 0.16, type: "triangle", gain: 0.12, to: f * 1.4 }),
  };
  const kit = createKit(o.font, portrait, pops);
  const origins = STOP_BUILDERS.map((_, i) => new THREE.Vector3(i * APART, 0, Math.sin(i * 1.7) * 34));
  const stops: Stop[] = [],
    roots: THREE.Group[] = [];
  for (let i = 0; i < STOP_BUILDERS.length; i++) {
    const g = new THREE.Group();
    g.position.copy(origins[i]);
    stops.push(STOP_BUILDERS[i](kit, g));
    roots.push(g);
    scene.add(g);
    await pause();
  }
  const colors = STOPS.map((s) => new THREE.Color(s.ground));
  const crowd = createCrowd({ fine: !soft && !touch, origins, forms: stops.map((s) => s.crowd) });
  scene.add(...crowd.group);

  /* size: phones change their height while the address bar moves, which must not redraw everything */
  let dpr = 1;
  const applySize = () => {
    renderer.setPixelRatio(dpr);
    renderer.setSize(canvas.clientWidth || W, canvas.clientHeight || H, false);
  };
  const gov = createDprGovernor(
    (d) => {
      dpr = d;
      applySize();
    },
    { min: 0.8, max: touch ? 2 : 1.75 },
  );
  let seenW = innerWidth,
    seenH = innerHeight;
  const onResize = () => {
    if (touch && innerWidth === seenW && Math.abs(innerHeight - seenH) < 120) return;
    seenW = innerWidth;
    seenH = innerHeight;
    applySize();
  };
  addEventListener("resize", onResize);

  /* camera */
  type Pose = { at: THREE.Vector3; az: number; el: number; d: number; ox: number; oy: number };
  const makePose = (): Pose => ({ at: new THREE.Vector3(), az: 0, el: 0, d: 0, ox: 0, oy: 0 });
  const poseA = makePose(),
    poseB = makePose();
  const poseOf = (i: number, out: Pose): Pose => {
    const c = stops[i].cam,
      r = o.room(i, W, seenH),
      half = Math.tan((FOV * Math.PI) / 360);
    const d = Math.max((c.h / 2 / half) * (H / r.h), (c.w / 2 / half) * (H / r.w));
    out.at.fromArray(c.at).add(origins[i]);
    out.az = c.az;
    out.el = c.el;
    out.d = d;
    out.ox = r.x + r.w / 2;
    out.oy = r.y + r.h / 2;
    return out;
  };
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const back = new THREE.Color(),
    lookAt = new THREE.Vector3();

  let step = 0,
    booted = false;
  /* With reduced motion the scenes stand still in their best moment, and only run for a while after a button. */
  const still = { at: -1, t: 0, until: 0 };
  function hold(at: number, dt: number) {
    if (at !== still.at) {
      still.at = at;
      still.until = 0;
      for (let n = 0; n < 82; n++) stops[at].update?.({ t: (still.t += 0.05), dt: 0.05 });
      crowd.settle();
    }
    if (still.until <= 0) return 0;
    still.until -= dt;
    return dt;
  }
  function frame(nextStep: number, realDt: number, realT: number) {
    let dt = realDt,
      t = realT;
    step = o.reduced ? Math.round(nextStep) : nextStep;
    if (o.reduced) {
      dt = hold(step, realDt);
      t = still.t += dt;
    }
    gov.sample(realDt);
    W = canvas.clientWidth || innerWidth;
    H = canvas.clientHeight || innerHeight;
    const last = stops.length - 1,
      i = Math.min(last, Math.floor(step + 1e-4)),
      j = Math.min(last, i + 1),
      f = clamp(step - i),
      e = smooth((f - 0.04) / 0.92),
      hop = Math.sin(e * Math.PI);
    roots.forEach((g, k) => (g.visible = Math.abs(step - k) < 0.93));
    for (const k of i === j ? [i] : [i, j]) if (Math.abs(step - k) < 0.93) stops[k].update?.({ t, dt });
    const A = poseOf(i, poseA),
      B = poseOf(j, poseB);
    const k = 1 - Math.exp(-5 * dt);
    tilt.x += (tilt.tx - tilt.x) * k;
    tilt.y += (tilt.ty - tilt.y) * k;
    const at = lookAt.lerpVectors(A.at, B.at, e),
      el = lerp(A.el, B.el, e) * (1 - hop * 0.42) + tilt.y * 0.035,
      az = lerp(A.az, B.az, e) + hop * (i % 2 ? -0.42 : 0.42) - tilt.x * 0.05,
      d = lerp(A.d, B.d, e) * (1 - hop * 0.44),
      safe = Math.max(el, 0.27);
    camera.position.set(
      at.x + Math.sin(az) * Math.cos(safe) * d,
      at.y + Math.sin(safe) * d,
      at.z + Math.cos(az) * Math.cos(safe) * d,
    );
    camera.lookAt(at);
    camera.near = Math.max(2, d * 0.12);
    camera.far = d * 5;
    camera.aspect = W / H;
    camera.setViewOffset(W, H, W / 2 - lerp(A.ox, B.ox, e), H / 2 - lerp(A.oy, B.oy, e), W, H);
    camera.updateMatrixWorld();

    ground.position.set(at.x, 0, at.z); // it travels along, so it never ends
    wipe.uA.value.copy(colors[i]);
    wipe.uB.value.copy(colors[j]);
    const o1 = origins[j];
    const sweep = smooth((f - 0.1) / 0.75);
    wipe.uC.value.set(o1.x, o1.z, i === j ? 0 : sweep * 170 + sweep ** 6 * 900 - 0.6); // past the horizon in the end
    back.copy(colors[i]).lerp(colors[j], e);
    scene.background = back;

    const near = origins[Math.round(step)] ?? origins[0];
    const aim = Math.abs(f - 0.5) < 0.5 ? at : near;
    sun.target.position.set(aim.x, 0, aim.z);
    sun.position.set(aim.x - SUN.x * 62, 62, aim.z - SUN.z * 62);
    const ro = stops[Math.round(step)].rogue ?? { reach: 30, z: 15 };
    Object.assign(crowd.path, ro);
    crowd.pointer.on = hover.on && !hover.down && Math.abs(step - Math.round(step)) < 0.08;
    if (hover.on) aimPointer();
    crowd.height = (H * dpr) / (2 * d * Math.tan((FOV * Math.PI) / 360));
    crowd.update(dt, step, t);
    renderer.render(scene, camera);
    booted = true;
  }

  /* pointer: part the crowd, draw a line with it, tap to call */
  const hover = { on: false, down: false, drew: false, x: 0, y: 0, sx: 0, sy: 0 },
    ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    hit = new THREE.Vector3();
  const aimPointer = () => {
    ndc.set((hover.x / W) * 2 - 1, 1 - (hover.y / H) * 2);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(plane, hit)) return false;
    crowd.pointer.x = hit.x;
    crowd.pointer.z = hit.z;
    crowd.pointer.r = Math.max(1.6, camera.position.distanceTo(hit) * 0.022);
    return true;
  };
  const where = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    hover.x = e.clientX - b.left;
    hover.y = e.clientY - b.top;
  };
  const move = (e: PointerEvent) => {
    where(e);
    if (!o.reduced) {
      tilt.tx = (hover.x / W) * 2 - 1;
      tilt.ty = (hover.y / H) * 2 - 1;
    }
    if (e.pointerType !== "touch") hover.on = e.target === canvas;
    if (!hover.down || !booted) return;
    const far = Math.hypot(hover.x - hover.sx, hover.y - hover.sy);
    if (!hover.drew && far > 10) {
      hover.drew = true;
      o.dragging(true);
      o.cursor("crosshair");
    }
    if (!hover.drew || !aimPointer()) return;
    // over a podium or a block, the line runs along its top
    const top = ray.intersectObject(roots[Math.round(step)], true)[0]?.point ?? hit;
    crowd.drawTo(top.x, top.z, Math.max(0, top.y));
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    where(e);
    Object.assign(hover, { down: true, drew: false, sx: hover.x, sy: hover.y });
    if (e.pointerType !== "touch") canvas.setPointerCapture(e.pointerId);
  };
  const end = () => {
    if (hover.drew) {
      crowd.release();
      o.dragging(false);
      o.cursor("");
    }
    hover.down = hover.drew = false;
  };
  const up = (e: PointerEvent) => {
    const tap = hover.down && !hover.drew;
    end();
    if (!tap || !booted) return;
    where(e);
    if (!aimPointer()) return;
    const who = crowd.pick((hover.x / W) * 2 - 1, 1 - (hover.y / H) * 2, camera, W, H, touch ? 34 : 24);
    if (who === ROGUE) {
      crowd.jumpRogue();
      crowd.cheerFrom(crowd.pos[0], crowd.pos[2]);
      [523, 659, 784, 1047].forEach((n, k) => o.sound.tone(n, { delay: k * 0.09, dur: 0.3, gain: 0.16 }));
      o.note("Caught! The one who always walks the other way.", hover.x, hover.y);
      return;
    }
    const stop = stops[Math.round(step)];
    still.until = 4;
    o.sound.tone(480, { to: 760, dur: 0.18, gain: 0.14 });
    if (who > 0) o.note(stop.who(who - 1), hover.x, hover.y);
    if (who > 0 && stop.tap) stop.tap(who - 1);
    else crowd.callTo(hit.x, hit.z);
  };
  const leave = () => {
    hover.on = false;
    tilt.tx = tilt.ty = 0;
  };
  canvas.addEventListener("pointerdown", down);
  addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", end);
  document.documentElement.addEventListener("pointerleave", leave);

  crowd.update(0.016, 0, 0);
  await warmUp(renderer, scene, camera, soft ? 2500 : 6000);
  roots.forEach((g, k) => (g.visible = k === 0));

  return {
    frame,
    act(i: number, choice?: number) {
      const s = stops[i],
        c = origins[i];
      still.until = 6;
      const text = s.act?.(choice);
      if (!s.act) crowd.cheerFrom(c.x, c.z);
      o.sound.tone(392, { to: 588, dur: 0.2, gain: 0.16 });
      if (text) o.note(text);
    },
    dispose() {
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", end);
      crowd.dispose();
      kit.dispose();
      ground.geometry.dispose();
      groundMat.dispose();
      env.dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
