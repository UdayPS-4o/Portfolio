/* The camera's way through all stops, light, and the pointer. The stops themselves are in ./stops. */
import * as THREE from "three";
import { clamp, createDprGovernor, damp, isTouch, lerp, smooth, span } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { STOPS } from "../journey";
import { createLook } from "./look";
import { createSet, type Cam, type Hit, type Scenery, type StageSet, type Tools } from "./set";
import { hero, about } from "./stops/opening";
import { experienceGate, projectsGate } from "./stops/gates";
import { akin, delivo, tradyon } from "./stops/roles";
import { copytrading, ecommerce, ehr, fieldops, ticketing } from "./stops/projects";
import { contact, education, skills } from "./stops/ending";

const BUILD = {
  intro: hero,
  about,
  experience: experienceGate,
  akin,
  tradyon,
  delivo,
  projects: projectsGate,
  fieldops,
  ehr,
  ecommerce,
  ticketing,
  copytrading,
  skills,
  education,
  contact,
};
/** Part of the window that no card covers, in pixels. */
export type Free = { x: number; y: number; w: number; h: number };
const FOV = 30,
  GAP = 62;

/* Experience lies straight ahead. Projects is another street, a quarter turn to the right; then the way turns back. */
const YAW = STOPS.map((s) => (s.chapter === "projects" ? -Math.PI / 2 : 0));
const PLACE = (() => {
  const p = new THREE.Vector3();
  return STOPS.map((s, i) => {
    if (i) {
      const turn = YAW[i] !== YAW[i - 1];
      const a = YAW[i - 1],
        b = YAW[i],
        go = (yaw: number, d: number) => p.add(new THREE.Vector3(-Math.sin(yaw) * d, 0, -Math.cos(yaw) * d));
      if (turn) {
        go(a, 44);
        go(b, 44);
      } else go(a, GAP);
    }
    return p.clone();
  });
})();

export async function createStage(
  canvas: HTMLCanvasElement,
  o: Omit<Tools, "look"> & {
    font: string;
    free: Free[];
    onStep(stop: number, n: number): void;
    cursor(c: string): void;
    tags(list: { name: string; x: number; y: number }[]): void;
  },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 0.4, 260),
    look = createLook(o.font, renderer);
  const grounds = STOPS.map((s) => new THREE.Color(s.ground)),
    back = grounds[0].clone();
  scene.background = back;
  scene.fog = new THREE.Fog(back, 46, 84);

  const env = createReflections(
    renderer,
    (pmrem) => {
      const room = new THREE.Scene(),
        wall = (c: string, i = 1) =>
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(c).multiplyScalar(i),
            side: THREE.DoubleSide,
          });
      room.add(new THREE.Mesh(new THREE.BoxGeometry(30, 20, 30), wall("#d8d4cc", 0.8)));
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), wall("#ffffff", 3));
      lamp.position.set(-6, 8, 8);
      lamp.lookAt(0, 0, 0);
      room.add(lamp);
      return pmrem.fromScene(room, 0.04);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight("#fff6e8", 2);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(isTouch() ? 1024 : 1536);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 70 });
  scene.add(sun, sun.target, new THREE.HemisphereLight("#ffffff", "#e8c9a8", 0.95));
  const shade = new THREE.ShadowMaterial({ color: "#2b1240", opacity: 0.2 }),
    ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), shade);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* the stops, built one after another with a pause between them */
  const sets: StageSet[] = [],
    views: Scenery[] = [];
  for (let i = 0; i < STOPS.length; i++) {
    const set = createSet({ ...o, look }, (n) => o.onStep(i, n));
    views.push(BUILD[STOPS[i].id](set));
    set.group.position.copy(PLACE[i]);
    set.group.rotation.y = YAW[i];
    scene.add(set.group);
    sets.push(set);
    await new Promise((r) => setTimeout(r, 0));
  }

  /* resting places */
  let W = 1,
    H = 1;
  type Rest = { p: THREE.Vector3; t: THREE.Vector3; sx: number; sy: number; d: number };
  const rests: Rest[] = STOPS.map(() => ({
    p: new THREE.Vector3(),
    t: new THREE.Vector3(),
    sx: 0,
    sy: 0,
    d: 1,
  }));
  const m4 = new THREE.Matrix4(),
    up = new THREE.Vector3(0, 1, 0);
  const compose = () => {
    const tall = W / H < 0.85;
    STOPS.forEach((_, i) => {
      const v = views[i],
        c: Cam = (tall && v.tall) || v.cam,
        f = o.free[i],
        r = rests[i];
      v.arrange?.(tall);
      const k = 2 * Math.tan((FOV * Math.PI) / 360);
      r.d = Math.max((c.h * H) / f.h, (c.w * H) / f.w) / k;
      const a = YAW[i] + c.az;
      r.t
        .set(...c.at)
        .applyAxisAngle(up, YAW[i])
        .add(PLACE[i]);
      r.p
        .set(Math.sin(a) * Math.cos(c.el), Math.sin(c.el), Math.cos(a) * Math.cos(c.el))
        .multiplyScalar(r.d)
        .add(r.t);
      r.sx = f.x + f.w / 2 - W / 2;
      r.sy = f.y + f.h / 2 - H / 2;
    });
  };
  const size = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w !== W || h !== H) {
      W = w;
      H = h;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
    }
    compose();
  };
  const gov = createDprGovernor((d) => {
    renderer.setPixelRatio(d);
    renderer.setSize(W, H, false);
  });
  size();

  const ahead = (i: number, out: THREE.Vector3) => out.set(-Math.sin(YAW[i]), 0, -Math.cos(YAW[i]));
  const p1 = new THREE.Vector3(),
    p2 = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    mid = new THREE.Vector3();
  const lean = new THREE.Vector2();
  /** Where on its x axis each stop is crossed, so that the gap opens exactly there. */
  const sideOf = STOPS.map(() => 0);
  const path = (i: number, s: number, out: THREE.Vector3) => {
    const a = rests[i],
      b = rests[i + 1],
      n = 1 - s;
    // through the middle of the scene that is left behind, then straight on into the next one
    p1.copy(a.t).addScaledVector(ahead(i, dir), 10);
    p1.y = Math.max(4, a.t.y);
    p2.copy(b.p).sub(b.t).multiplyScalar(0.7).add(b.p);
    p2.y = Math.max(5, p2.y);
    return out
      .set(0, 0, 0)
      .addScaledVector(a.p, n * n * n)
      .addScaledVector(p1, 3 * n * n * s)
      .addScaledVector(p2, 3 * n * s * s)
      .addScaledVector(b.p, s * s * s);
  };
  const gaps = () => {
    for (let i = 0; i < STOPS.length - 1; i++) sideOf[i] = sets[i].group.worldToLocal(path(i, 0.32, mid)).x;
  };
  const place = (step: number) => {
    const i = clamp(Math.floor(step), 0, STOPS.length - 2),
      u = clamp(step - i),
      a = rests[i],
      b = rests[i + 1],
      s = o.reduced ? Math.round(u) : u;
    path(i, s, camera.position);
    // look at this stop, and soon past it at the next one
    mid.lerpVectors(a.t, b.t, smooth(span(s, 0.02, 0.32)));
    camera.quaternion.setFromRotationMatrix(m4.lookAt(camera.position, mid, up));
    const rest = 1 - Math.sin(Math.PI * s);
    camera.translateX(lean.x * 1.1 * rest);
    camera.translateY(-lean.y * 0.6 * rest);
    camera.quaternion.setFromRotationMatrix(m4.lookAt(camera.position, mid, up));
    mid.lerpVectors(a.t, b.t, smooth(span(s, 0.3, 0.75)));
    camera.setViewOffset(W, H, -lerp(a.sx, b.sx, smooth(s)), -lerp(a.sy, b.sy, smooth(s)), W, H);
    back.lerpColors(grounds[i], grounds[i + 1], smooth(span(s, 0.25, 0.7)));
    // the next stop only comes out of the haze once the visitor sets off
    const fog = scene.fog as THREE.Fog;
    fog.color.copy(back);
    fog.near = lerp(a.d, b.d, s) + 18;
    fog.far = fog.near + 30;
    const yaw = lerp(YAW[i], YAW[i + 1], smooth(span(s, 0.3, 0.75)));
    sun.target.position.set(mid.x, 1, mid.z);
    sun.position.set(-8, 17, 13).applyAxisAngle(up, yaw).add(sun.target.position);
    ground.position.set(mid.x, 0, mid.z);
  };

  /* pointer */
  const ray = new THREE.Raycaster(),
    at = new THREE.Vector2(9, 9),
    seen = new THREE.Vector2(),
    hitP = new THREE.Vector3();
  let now = 0,
    held: Hit | null = null,
    over: Hit | null = null,
    from: { x: number; y: number; moved: boolean } | null = null,
    pull = 0,
    pullTo = 0,
    spread = false,
    moved = false;
  const aim = (e: { clientX: number; clientY: number }) => {
    at.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2);
    seen.copy(at);
  };
  const pick = (): Hit | null => {
    ray.setFromCamera(at, camera);
    const got = ray.intersectObject(sets[now].group, true)[0];
    return (got?.object.userData.hit as Hit) ?? null;
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    aim(e);
    from = { x: e.clientX, y: e.clientY, moved: false };
    held = pick();
    if (held?.drag) {
      canvas.setPointerCapture(e.pointerId);
      held.drag.start();
      canvas.toggleAttribute("data-snap-pause", true);
    }
    if (held) held.v = -5;
  };
  const move = (e: PointerEvent) => {
    aim(e);
    moved = true;
    if (!from) return;
    const dx = e.clientX - from.x;
    if (Math.hypot(dx, e.clientY - from.y) > 7) from.moved = true;
    if (held?.drag) {
      ray.setFromCamera(at, camera);
      if (ray.ray.intersectPlane(held.drag.plane, hitP)) held.drag.move(sets[now].group.worldToLocal(hitP));
    } else if (from.moved) pullTo = clamp(Math.abs(dx) / 260, 0, 1.2);
  };
  const up1 = (e: PointerEvent) => {
    if (held?.drag) held.drag.end();
    if (from && !from.moved && e.type === "pointerup") {
      if (held) {
        held.v = -7;
        o.play("tap");
        held.tap?.();
      }
    }
    from = held = null;
    pullTo = 0;
    canvas.removeAttribute("data-snap-pause");
  };
  const leave = () => {
    at.set(9, 9);
    seen.set(0, 0);
    moved = true;
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up1);
  canvas.addEventListener("pointercancel", up1);
  canvas.addEventListener("pointerleave", leave);

  let arrived = -1,
    wait = 0;
  const frame = (step: number, dt: number, time: number) => {
    now = clamp(Math.round(step), 0, STOPS.length - 1);
    const calm = Math.abs(step - now) < 0.06;
    lean.x = damp(lean.x, o.reduced ? 0 : seen.x, 4, dt);
    lean.y = damp(lean.y, o.reduced ? 0 : seen.y, 4, dt);
    pull = damp(pull, Math.max(pullTo, spread ? 0.8 : 0), 7, dt);
    place(step);
    if (calm && arrived !== now) {
      wait += dt;
      if (wait > 0.25) {
        arrived = now;
        wait = 0;
        sets[now].start(true);
      }
    }
    sets.forEach((set, i) => {
      const e = step - i;
      set.group.visible = Math.abs(e) < 0.985;
      if (!set.group.visible) {
        set.run.live = false;
        set.run.t = 0;
        if (arrived === i) arrived = -1;
        return;
      }
      const open = o.reduced ? 0 : smooth(span(e, 0.03, 0.3)),
        apart = o.reduced ? 0 : smooth(span(-e, 0.02, 0.55)) + (i === now ? pull : 0) + open * 0.5;
      set.group.userData.gone = open;
      set.tick(dt, open, apart, sideOf[i]);
      views[i].update?.(dt, time, i === now && calm, seen);
    });
    if (moved && !from) {
      moved = false;
      const h = calm && at.x < 2 ? pick() : null;
      if (h !== over) {
        if (over) over.over = false;
        over = h;
        if (h) h.over = true;
        o.cursor(h ? h.cursor : "");
      }
    }
    if (spread) o.tags(calm ? tags() : []);
    gov.sample(dt);
    renderer.render(scene, camera);
  };
  const box = new THREE.Box3();
  const tags = () => {
    const taken: number[] = [];
    return sets[now].layers.map((l) => {
      box.setFromObject(l.obj);
      const v = new THREE.Vector3(
        (box.min.x + box.max.x) / 2,
        box.max.y,
        (box.min.z + box.max.z) / 2,
      ).project(camera);
      const x = ((v.x + 1) / 2) * W;
      let y = ((1 - v.y) / 2) * H;
      while (taken.some((q) => Math.abs(q - y) < 34)) y += 35;
      taken.push(y);
      return { name: l.name, x, y };
    });
  };

  scene.updateMatrixWorld(true);
  gaps();
  await warmUp(renderer, scene, camera);
  sets.forEach((s, i) => (s.group.visible = i < 2));

  const api = {
    frame,
    size() {
      size();
      gaps();
    },
    act(i: number) {
      sets[i].start();
      views[i].act?.();
    },
    /** Pulls the layers of every stop apart and names them. */
    inspect(on: boolean) {
      spread = on;
      if (!on) o.tags([]);
    },
    probe: (i: number) => [sets[i].run.t, pull, ...(views[i].probe?.() ?? [])],
    /** A pixel where the k-th pressable thing of a stop can be touched, or null. */
    find(i: number, k: number) {
      const h = sets[i].hits[k];
      if (!h || i !== now) return null;
      box.setFromObject(h.mesh);
      const v = box.getCenter(new THREE.Vector3()).project(camera),
        keep = at.clone();
      at.set(v.x, v.y);
      const ok = pick() === h;
      at.copy(keep);
      return ok ? [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] : null;
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up1);
      canvas.removeEventListener("pointercancel", up1);
      canvas.removeEventListener("pointerleave", leave);
      look.dispose();
      env.dispose();
      ground.geometry.dispose();
      shade.dispose();
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
  (canvas as HTMLCanvasElement & { stage?: typeof api }).stage = api;
  return api;
}
export type Stage = Awaited<ReturnType<typeof createStage>>;
