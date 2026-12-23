import * as THREE from "three";
import { clamp, createDprGovernor, damp, smooth, span } from "../../_shared/kit";
import type { createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { ESCALATOR } from "../stops";
import { createKit, type Builder, type Sfx, type Station } from "./kit";
import { createPassage } from "./passage";
import { BUILDERS } from "./stations";

export type Free = { left: number; top: number; right: number; bottom: number };
type Options = {
  font: string;
  reduced: boolean;
  sound: ReturnType<typeof createSound>;
  /** the part of the window each stop leaves for its scene, in pixels */ free: Free[];
  say: (text: string) => void;
  step: (stop: number, k: number) => void;
  go: (stop: number) => void;
  cursor: (c: string) => void;
};
const pause = () => new Promise((r) => setTimeout(r, 0));
const RIDE = 34; // metres the camera travels along the platform while the doors close or open

export async function createEngine(canvas: HTMLCanvasElement, o: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.72;
  renderer.localClippingEnabled = true; // the trains of Copy Trading end at their tunnel mouths
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#ffffff");
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 320);

  /* a bright hall with long lamps, for the glaze and the glass */
  const env = createReflections(
    renderer,
    (pmrem) => {
      const room = new THREE.Scene(),
        lit = (c: string, k: number) =>
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }),
        put = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
          const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
          b.position.set(x, y, z);
          room.add(b);
        };
      room.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(40, 24, 40),
          new THREE.MeshBasicMaterial({ color: "#a9b6bf", side: THREE.BackSide }),
        ),
      );
      put(40, 0.4, 40, 0, -11.6, 0, lit("#d8d2c6", 0.9));
      for (const z of [-12, -4, 4, 12]) put(34, 0.4, 2.2, 0, 11.4, z, lit("#ffffff", 5));
      put(0.4, 9, 26, -19.4, 1, 0, lit("#e8f4ff", 2.6));
      put(0.4, 6, 16, 19.4, -1, 4, lit("#fff1d6", 1.6));
      return pmrem.fromScene(room, 0.02);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight("#ffffff", 3),
    fill = new THREE.HemisphereLight("#f4f9ff", "#d9cdbd", 0.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target, fill);

  const S = o.sound;
  const sfx: Sfx = {
    chime: () => [659, 523, 784].forEach((f, i) => S.tone(f, { dur: 0.6, gain: 0.18, delay: i * 0.16 })),
    tick: () => S.noise({ dur: 0.03, freq: 2600, q: 3, gain: 0.2 }),
    whoosh: () => S.noise({ dur: 0.7, freq: 300, to: 1700, q: 0.8, gain: 0.16 }),
    thud: () => {
      S.tone(120, { dur: 0.15, gain: 0.3, to: 60 });
      S.noise({ dur: 0.05, freq: 500, gain: 0.18 });
    },
    note: (i) => S.tone(392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][i % 8] / 12), { dur: 0.35, gain: 0.16 }),
    meow: () => {
      S.tone(560, { dur: 0.18, type: "sawtooth", gain: 0.06, to: 900 });
      S.tone(900, { dur: 0.36, type: "sawtooth", gain: 0.07, to: 430, delay: 0.16 });
    },
  };

  const kit = createKit(o.font),
    shared = { name: "", flap: 0 };
  const stations: Station[] = [];
  for (let i = 0; i < BUILDERS.length; i++) {
    const build: Builder = BUILDERS[i];
    const st = build({
      kit,
      sfx,
      reduced: o.reduced,
      say: o.say,
      step: (k) => o.step(i, k),
      go: o.go,
      shared,
    });
    st.group.visible = i === 0;
    scene.add(st.group);
    stations.push(st);
    await pause(); // keep the page responsive while the stations are built
  }
  const passage = createPassage(kit);

  /* ------------------------------------------------------------ pointer --- */
  const ray = new THREE.Raycaster(),
    m2 = new THREE.Vector2(),
    look = { x: 0, y: 0, tx: 0, ty: 0 };
  let near = 0,
    press: { id: number; x: number; y: number } | null = null,
    hoverAt: [number, number] | null = null;
  const find = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect(),
      picks = stations[near].picks;
    m2.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m2, camera);
    const hit = ray.intersectObjects(
      picks.map((p) => p.obj),
      true,
    )[0];
    for (let n: THREE.Object3D | null = hit?.object ?? null; n; n = n.parent) {
      const p = picks.find((k) => k.obj === n);
      if (p) return { p, hit };
    }
    return null;
  };
  const down = (e: PointerEvent) => {
    if (e.isPrimary && !(e.pointerType === "mouse" && e.button))
      press = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const up = (e: PointerEvent) => {
    if (press?.id !== e.pointerId) return;
    const far = Math.hypot(e.clientX - press.x, e.clientY - press.y) > 12;
    press = null;
    if (far) return;
    const h = find(e.clientX, e.clientY);
    if (h) h.p.tap(h.hit);
  };
  const cancel = () => {
    press = null;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    look.tx = (e.clientX / innerWidth) * 2 - 1;
    look.ty = (e.clientY / innerHeight) * 2 - 1;
    hoverAt = [e.clientX, e.clientY];
  };
  canvas.addEventListener("pointerdown", down);
  addEventListener("pointerup", up);
  addEventListener("pointercancel", cancel);
  addEventListener("pointermove", move, { passive: true });

  /* --------------------------------------------------------------- size --- */
  let W = 1,
    H = 1;
  const resize = () => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    // the address bar of a phone changes the height a little; that is no reason to resize the picture
    if (w === W && Math.abs(h - H) < 120 && matchMedia("(pointer: coarse)").matches && H > 1) return;
    W = w;
    H = h;
    camera.aspect = W / H;
    renderer.setSize(W, H, false);
    passage.resize(W, H);
  };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(W, H, false);
    },
    { min: 0.6, max: 1.75 },
  );
  resize();
  addEventListener("resize", resize);

  /* ------------------------------------------------------------- camera --- */
  const at = new THREE.Vector3(),
    side = new THREE.Vector3();
  const frameStation = (i: number, travel: number, rise: number) => {
    const s = stations[i],
      upright = W / H < 0.85,
      c = upright && s.phone ? { ...s.cam, ...s.phone } : s.cam,
      f = o.free[i];
    const az = c.az + (o.reduced ? 0 : look.x * 0.06),
      el = clamp(c.el - (o.reduced ? 0 : look.y * 0.03), 0.01, 1.45),
      tan = Math.tan((camera.fov * Math.PI) / 360);
    const fw = Math.max(0.2, (f.right - f.left) / W),
      fh = Math.max(0.2, (f.bottom - f.top) / H);
    const d = Math.max(c.w / (2 * tan * camera.aspect * fw), c.h / (2 * tan * fh));
    at.set(...c.at);
    side.set(Math.cos(az), 0, -Math.sin(az));
    camera.position.set(
      at.x + Math.sin(az) * Math.cos(el) * d,
      at.y + Math.sin(el) * d,
      at.z + Math.cos(az) * Math.cos(el) * d,
    );
    camera.position.addScaledVector(side, travel);
    at.addScaledVector(side, travel);
    camera.position.y += rise;
    at.y += rise;
    camera.lookAt(at);
    camera.setViewOffset(W, H, W / 2 - (f.left + f.right) / 2, H / 2 - (f.top + f.bottom) / 2, W, H);
    camera.updateProjectionMatrix();
    const l = s.sun ?? {},
      from = l.from ?? [-12, 24, 16],
      reach = Math.min(26, Math.max(c.w, c.h, s.cam.w * 0.8) * 0.72);
    sun.position.set(c.at[0] + from[0], from[1], c.at[2] + from[2]);
    sun.target.position.set(c.at[0], 0, c.at[2]);
    sun.color.set(l.color ?? "#fff6e6");
    sun.intensity = l.power ?? 3;
    fill.intensity = l.ambient ?? 0.5;
    const sc = sun.shadow.camera;
    if (sc.right !== reach) {
      sc.left = sc.bottom = -reach;
      sc.right = sc.top = reach;
      sc.near = 1;
      sc.far = 80;
      sc.updateProjectionMatrix();
    }
    (scene.background as THREE.Color).set(s.sky);
  };

  /** Draws the ride from stop `from` to stop `to`; e runs 0..1 between them. */
  function frame(from: number, to: number, e: number, dt: number, t: number) {
    gov.sample(dt); // first, because a new resolution empties the canvas
    const escalator = from === ESCALATOR && to === ESCALATOR + 1;
    look.x = damp(look.x, look.tx, 4, dt);
    look.y = damp(look.y, look.ty, 4, dt);
    const now = e < 0.5 ? from : to;
    if (now !== near || !stations[now].group.visible)
      stations.forEach((s, k) => {
        s.group.visible = k === now;
      });
    near = now;
    // leaving speeds up along the platform, arriving slows down
    const away = span(e, 0.02, 0.5) ** 2.1,
      home = (1 - span(e, 0.5, 0.98)) ** 2.1,
      travel = escalator ? 0 : e < 0.5 ? away * RIDE : -home * RIDE,
      rise = escalator ? (e < 0.5 ? smooth(span(e, 0, 0.6)) * 13 : -smooth(1 - span(e, 0.45, 1)) * 11) : 0;
    frameStation(now, o.reduced ? 0 : travel, o.reduced ? 0 : rise);
    stations[now].update(o.reduced ? 0 : t, dt);
    if (hoverAt && !press) {
      const el = document.elementFromPoint(...hoverAt);
      o.cursor(el === canvas && find(...hoverAt) ? "pointer" : "");
      hoverAt = null;
    }
    renderer.render(scene, camera);
    if (!o.reduced && passage.set(from, to, e, escalator)) passage.render(renderer);
  }

  // every shader is compiled before the first picture, for all stations
  await warmUp(renderer, scene, camera);
  // then every station is drawn once into a corner two pixels wide, so its pictures and shapes are on the graphics
  // card before the first ride. A slow machine gets less than a second of this and does the rest on the way.
  const since = performance.now();
  renderer.setViewport(0, 0, 2, 2);
  for (const up of [false, true]) {
    // the doors and the floor between stops are a scene of their own, so they are prepared here too
    passage.set(0, 1, 0.5, up);
    passage.render(renderer);
    await pause();
  }
  for (let i = 0; i < stations.length && performance.now() - since < 900; i++) {
    stations.forEach((s, k) => {
      s.group.visible = k === i;
    });
    frameStation(i, 0, 0);
    renderer.setViewport(0, 0, 2, 2);
    renderer.render(scene, camera);
    await pause();
  }
  renderer.setViewport(0, 0, W, H);
  return {
    frame,
    act: (i: number, n?: number) => stations[i].act(n),
    shared,
    /** screen position of a part that can be tapped, for tests */
    spot(i: number, k: number): [number, number] | null {
      const obj = stations[i].picks[k]?.obj;
      if (!obj) return null;
      const c = new THREE.Box3().setFromObject(obj).getCenter(new THREE.Vector3()).project(camera);
      return [(c.x * 0.5 + 0.5) * W, (0.5 - c.y * 0.5) * H];
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("pointermove", move);
      removeEventListener("resize", resize);
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        for (const k of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
          const s = k as THREE.MeshStandardMaterial;
          s.map?.dispose();
          s.roughnessMap?.dispose();
          s.emissiveMap?.dispose();
          s.dispose();
        }
      });
      passage.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
export type Engine = Awaited<ReturnType<typeof createEngine>>;
