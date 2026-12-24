/* The harbour: one pier per stop in a long row, one sun, one sea, and the camera that rides the crane between them. */
import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span } from "../../_shared/kit";
import type { createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { LAST, STOPS, type StopId } from "../stops";
import { C, createKit } from "./kit";
import type { Build, Hit, Station, View } from "./types";
import { buildIntro } from "./stations/intro";
import { buildAbout } from "./stations/about";
import { buildExperience, buildProjects } from "./stations/chapters";
import { buildAkin, buildDelivo, buildTradyon } from "./stations/roles";
import { buildCheckout, buildClinic, buildFieldOps } from "./stations/projects";
import { buildCopyTrading, buildTicketing } from "./stations/projects2";
import { buildContact, buildEducation, buildSkills } from "./stations/finale";

const BUILD: Record<StopId, Build> = {
  intro: buildIntro,
  about: buildAbout,
  experience: buildExperience,
  akin: buildAkin,
  tradyon: buildTradyon,
  delivo: buildDelivo,
  projects: buildProjects,
  fieldops: buildFieldOps,
  ehr: buildClinic,
  ecommerce: buildCheckout,
  ticketing: buildTicketing,
  copytrading: buildCopyTrading,
  skills: buildSkills,
  education: buildEducation,
  contact: buildContact,
};
/** sky, sea, deck paint, line paint. No deck means open water. */
const PLACE: Record<StopId, [string, string, string | null, string]> = {
  intro: ["#8fd6f7", "#1784d8", "#b7c3cb", C.yellow],
  about: ["#bfe6f5", "#1784d8", "#ffbf2b", "#ffffff"],
  experience: ["#a9dcf2", "#1a78c4", "#566676", C.yellow],
  akin: ["#ffd9c7", "#1f86cf", "#ff8f76", "#ffffff"],
  tradyon: ["#c4efe4", "#1590b8", "#58c9b4", "#ffffff"],
  delivo: ["#b8def7", "#1a78c4", "#a9b8c6", "#ffffff"],
  projects: ["#ffe3b0", "#1160c9", null, "#ffffff"],
  fieldops: ["#cfe8c3", "#1e8c86", "#d6b977", "#ffffff"],
  ehr: ["#d5f2ee", "#2a9fd0", "#86c9bd", "#ffffff"],
  ecommerce: ["#ffd3de", "#2a86d8", "#ff6f9b", "#ffffff"],
  ticketing: ["#cdd6f7", "#2c5fe0", "#4a4cc0", "#ffffff"],
  copytrading: ["#c8f1f2", "#12a5c4", null, "#ffffff"],
  skills: ["#ffe9c4", "#1f8fd0", "#e3c385", C.orange],
  education: ["#b8e0ee", "#1a78c4", "#33485c", C.yellow],
  contact: ["#ffb27a", "#1c6f9e", "#e9744a", "#ffffff"],
};
const SPACE = 58;
const FOV = 27;

/** The part of the window that cards and menu leave free, in pixels. */
export type Free = { x: number; y: number; w: number; h: number };

export function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    fonts: { stencil: string; text: string };
    reduced: boolean;
    phone: boolean;
    sound: ReturnType<typeof createSound>;
    free: (stop: number) => Free;
    onStep: (stop: number, step: number) => void;
    go: (id: string) => void;
    say: (text: string) => void;
  },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.71;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    sky = new THREE.Color(PLACE.intro[0]),
    fog = new THREE.Fog(sky.getHex(), 95, 250);
  scene.background = sky;
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 320);
  const kit = createKit(o.fonts, Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  /* a bright open sky with a white sun panel, for reflections on the paint */
  const env = createReflections(
    renderer,
    (pmrem) => {
      const room = new THREE.Scene();
      const put = (
        w: number,
        h: number,
        d: number,
        x: number,
        y: number,
        z: number,
        c: string,
        k = 1,
        side?: THREE.Side,
      ) => {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(c).multiplyScalar(k),
            side: side ?? THREE.FrontSide,
          }),
        );
        m.position.set(x, y, z);
        room.add(m);
      };
      put(60, 40, 60, 0, 12, 0, "#bcd9e8", 0.9, THREE.BackSide);
      put(60, 1, 60, 0, -8, 0, "#a79f92", 0.8);
      put(18, 1, 14, -8, 30, 10, "#ffffff", 5);
      put(1, 16, 26, -28, 12, 0, "#ffffff", 1.8);
      return pmrem.fromScene(room, 0.035);
    },
    () => [scene],
  );
  scene.environment = env.texture;

  const sun = new THREE.DirectionalLight("#fff0d6", 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(o.phone ? 1024 : 2048, o.phone ? 1024 : 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 90 });
  scene.add(sun, sun.target, new THREE.HemisphereLight("#dff1ff", "#b99d7c", 0.7));

  /* sea with drifting crests */
  const waves = kit.canvas(512, 512, (g, w, h) => {
    g.fillStyle = "#dfeaf2";
    g.fillRect(0, 0, w, h);
    g.lineCap = "round";
    for (let i = 0; i < 90; i++) {
      const x = (i * 197) % w,
        y = (i * 311) % h,
        l = 14 + ((i * 37) % 34);
      g.strokeStyle = i % 3 ? "#ffffff" : "#c3d6e4";
      g.lineWidth = 2 + (i % 3);
      for (const dx of [0, -w]) {
        g.beginPath();
        g.moveTo(x + dx, y);
        g.quadraticCurveTo(x + dx + l / 2, y - 7, x + dx + l, y);
        g.stroke();
      }
    }
  });
  waves.wrapS = waves.wrapT = THREE.RepeatWrapping;
  waves.repeat.set(130, 32);
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(SPACE * LAST + 600, 340),
    new THREE.MeshStandardMaterial({ map: waves, color: PLACE.intro[1], roughness: 0.32 }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set((SPACE * LAST) / 2, -2.2, -60);
  sea.receiveShadow = true;
  scene.add(sea);
  const seaPaint = sea.material as THREE.MeshStandardMaterial;

  /* the piers */
  const slabs = kit.canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = `rgba(30,40,55,${0.02 + r() * 0.05})`;
      const s = 1 + r() * 4;
      g.fillRect(r() * w, r() * h, s, s);
    }
    for (let i = 0; i < 9; i++) {
      // tyre marks and patches
      g.fillStyle = `rgba(30,40,55,${0.015 + r() * 0.03})`;
      g.fillRect(r() * w, r() * h, 60 + r() * 260, 40 + r() * 160);
    }
    g.strokeStyle = "rgba(30,40,55,.2)";
    g.lineWidth = 3;
    for (const p of [1, w / 2]) {
      g.strokeRect(p, -9, 0, h + 20);
      g.strokeRect(-9, p, w + 20, 0);
    }
  });
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
  const pier = (i: number) => {
    const id = STOPS[i].id,
      [, , deck, line] = PLACE[id];
    if (!deck) return;
    // the first quay ends beside the crane, so that a dropped container meets water
    const x0 = i ? -25 : -60,
      x1 = i ? 25 : 8.6,
      z0 = -19,
      z1 = 34;
    const w = x1 - x0,
      d = z1 - z0,
      cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2;
    const m = kit.model([
      { box: [w, 1.6, d], at: [cx, -0.82, cz], col: kit.shade(deck, 0.8), r: 0.12 },
      { box: [w - 2.6, 0.02, 0.22], at: [cx, 0.012, z0 + 1.3], col: line, r: 0.005 },
      { box: [0.22, 0.02, d - 2.6], at: [x1 - 1.3, 0.012, cz], col: line, r: 0.005 },
      { box: [0.22, 0.02, d - 2.6], at: [x0 + 1.3, 0.012, cz], col: line, r: 0.005 },
      ...[-18, -6, 6, 18].flatMap((x) => [
        {
          cyl: [0.42, 0.34, 0.6] as [number, number, number],
          at: [cx + x, 0.3, z0 + 0.7] as [number, number, number],
          col: C.dark,
        },
      ]),
    ]);
    m.position.x = i * SPACE;
    m.castShadow = false;
    // the painted deck: concrete slabs with joints and a little wear
    const top = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.6, d - 0.6),
      new THREE.MeshStandardMaterial({ map: slabs, color: deck, roughness: 0.8 }),
    );
    const uv = top.geometry.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (uv.getX(k) * w) / 12, (uv.getY(k) * d) / 12);
    top.rotation.x = -Math.PI / 2;
    top.position.set(i * SPACE + cx, 0.002, cz);
    top.receiveShadow = true;
    scene.add(m, top);
  };

  const stations: Station[] = [];
  let current = 0,
    runAt = -1,
    lastStep = -1,
    disposed = false;
  const clock = new Float32Array(STOPS.length);
  /** scenes that are running backwards to their first moment, so that nothing jumps when they start again */
  const rewinding = new Uint8Array(STOPS.length);
  const REWIND = 0.7; // seconds
  const replay = (i: number) => {
    const s = stations[i];
    if (!s) return;
    if (s.loops) clock[i] = 0;
    else {
      clock[i] = Math.min(clock[i], s.dur);
      rewinding[i] = 1;
    }
  };
  /** A scene is met finished; one that repeats starts over a moment later. */
  const arrive = (i: number) => {
    const s = stations[i];
    lastStep = -2;
    rewinding[i] = 0;
    clock[i] = s.loops ? 0 : s.dur + (Number.isFinite(restOf(s)) ? Math.max(0, restOf(s) - 1.6) : 0);
  };
  const restOf = (s: Station) => s.rest ?? 4.5;
  const tick = (i: number, dt: number) => {
    const s = stations[i];
    if (o.reduced) clock[i] = s.dur;
    else if (rewinding[i]) {
      clock[i] = Math.max(0, clock[i] - (dt * s.dur) / REWIND);
      if (!clock[i]) rewinding[i] = 0;
    } else {
      clock[i] += dt;
      if (clock[i] > s.dur + restOf(s)) replay(i);
    }
    // a picture of one moment: <canvas data-hold="4.2"> keeps the scene at that second
    if (canvas.dataset.hold) {
      clock[i] = Number(canvas.dataset.hold);
      rewinding[i] = 0;
    }
  };
  const run = (i: number, choice?: number) => {
    const s = stations[i];
    if (!s) return;
    s.run?.(choice);
    replay(i);
    o.sound.noise({ dur: 0.12, freq: 420, gain: 0.25 });
    o.sound.tone(196, { dur: 0.22, type: "triangle", gain: 0.16, to: 262 });
  };

  /* the container that travels along with the camera and carries the name of the next stop */
  const cargoSpec = { L: 7.4, H: 2.6 };
  const cargo = new THREE.Group();
  const cargoBody = STOPS.map((s, i) => {
    const g = kit.named(
      s.label,
      { ...cargoSpec, col: PLACE[s.id][2] === s.paint ? C.white : s.paint },
      { col: s.on },
    );
    g.visible = i === 1;
    cargo.add(g);
    return g;
  });
  cargo.add(
    kit.model([
      { box: [7.2, 0.22, 0.5], at: [0, 2.95, 0], col: C.yellow },
      ...[-3.2, 3.2].flatMap((x) => [
        {
          box: [0.4, 0.34, 2.5] as [number, number, number],
          at: [x, 2.9, 0] as [number, number, number],
          col: C.yellow,
        },
        {
          cyl: [0.05, 0.05, 22] as [number, number, number],
          at: [x * 0.6, 14, 0] as [number, number, number],
          col: C.dark,
        },
      ]),
    ]),
  );
  cargo.visible = false;
  scene.add(cargo);

  /* camera */
  let W = 1,
    H = 1;
  type Pose = { d: number; ox: number; oy: number };
  const poses: Pose[] = [];
  const views: View[] = []; // for the present shape of the window
  const frameStop = (i: number) => {
    const wide = stations[i].view,
      v = (views[i] = W / H < 0.85 ? { ...wide, ...wide.phone } : wide),
      f = o.free(i),
      half = Math.tan((FOV * Math.PI) / 360);
    const perPx = Math.max(v.w / f.w, v.h / f.h); // metres per pixel at the target
    poses[i] = { d: (perPx * H) / (2 * half), ox: f.x + f.w / 2 - W / 2, oy: f.y + f.h / 2 - H / 2 };
    const px = W < 700 ? 27 : 38;
    for (const l of stations[i].labels) l.scale.set(px * perPx * l.ratio, px * perPx, 1);
  };
  const resize = (w: number, h: number) => {
    W = w;
    H = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    stations.forEach((_, i) => frameStop(i));
  };
  const target = new THREE.Vector3(),
    eye = new THREE.Vector3(),
    ta = new THREE.Vector3(),
    tb = new THREE.Vector3(),
    pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const skyA = new THREE.Color(),
    skyB = new THREE.Color();

  const placeCamera = (step: number) => {
    const i = clamp(Math.floor(step), 0, LAST - 1),
      e = smooth(span(step - i, 0.04, 0.96)),
      a = views[i],
      b = views[i + 1],
      p = poses[i],
      q = poses[i + 1];
    const arc = Math.sin(Math.PI * e);
    target.lerpVectors(
      ta.set(...a.at).setX(a.at[0] + i * SPACE),
      tb.set(...b.at).setX(b.at[0] + (i + 1) * SPACE),
      e,
    );
    const az = lerp(a.az, b.az, e) + pointer.sx * 0.05,
      el = clamp(lerp(a.el, b.el, e) + arc * 0.14 - pointer.sy * 0.025, 0.02, 1.5),
      d = lerp(p.d, q.d, e) + arc * 7;
    target.y += arc * 3.2;
    eye
      .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      .multiplyScalar(d)
      .add(target);
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.setViewOffset(W, H, -lerp(p.ox, q.ox, e), -lerp(p.oy, q.oy, e), W, H);
    fog.near = d + 55;
    fog.far = d + 190;
    // colours of the place
    const m = smooth(span(step - i, 0.25, 0.75)),
      A = PLACE[STOPS[i].id],
      B = PLACE[STOPS[i + 1].id];
    sky.lerpColors(skyA.set(A[0]), skyB.set(B[0]), m);
    fog.color.copy(sky);
    seaPaint.color.lerpColors(skyA.set(A[1]), skyB.set(B[1]), m);
    sun.target.position.copy(target);
    sun.position.set(target.x - 15, target.y + 30, target.z + 25);
    // the travelling container
    const t = step - i;
    cargo.visible = t > 0.07 && t < 0.93 && !o.reduced;
    if (cargo.visible) {
      cargoBody.forEach((c, k) => (c.visible = k === i + (rising ? 1 : 0)));
      cargo.position.set(target.x, target.y + 15 - arc * 16.5, target.z + 3.5);
      cargo.rotation.set(0, az * 0.8 + (0.5 - e) * 0.5, (0.5 - e) * 0.16);
    }
  };
  let rising = true,
    lastAt = 0;

  /* pointer: tap, drag and hover the things of the current stop */
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    plane = new THREE.Plane(),
    normal = new THREE.Vector3(),
    spot = new THREE.Vector3(),
    before = new THREE.Vector3(),
    speed = new THREE.Vector3();
  let held: Hit | null = null,
    over: Hit | null = null,
    downAt: { x: number; y: number; hit: Hit | null; on: THREE.Intersection | null } | null = null;
  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / W) * 2 - 1, 1 - ((e.clientY - r.top) / H) * 2);
    ray.setFromCamera(ndc, camera);
  };
  const find = (e: PointerEvent): [Hit, THREE.Intersection] | null => {
    const s = stations[current];
    if (!s || Math.abs(lastAt - current) > 0.12) return null;
    aim(e);
    let best: [Hit, THREE.Intersection] | null = null;
    for (const h of s.hits) {
      const on = ray.intersectObject(h.mesh, true)[0];
      if (on && (!best || on.distance < best[1].distance)) best = [h, on];
    }
    return best;
  };
  const setOver = (h: Hit | null) => {
    if (h === over) return;
    over?.hover?.(false);
    over = h;
    over?.hover?.(true);
    canvas.style.cursor = h ? (h.drag ? "grab" : "pointer") : "";
  };
  const onDown = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    const f = find(e);
    downAt = { x: e.clientX, y: e.clientY, hit: f?.[0] ?? null, on: f?.[1] ?? null };
    if (f?.[0].drag) {
      held = f[0];
      camera.getWorldDirection(normal);
      plane.setFromNormalAndCoplanarPoint(normal, f[1].point);
      before.copy(f[1].point);
      speed.set(0, 0, 0);
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = "grabbing";
      canvas.dataset.snapPause = ""; // the page must not glide on under the finger
      held.drag!.start?.();
    }
  };
  const local = (v: THREE.Vector3) => ta.copy(v).setX(v.x - current * SPACE);
  const onMove = (e: PointerEvent) => {
    pointer.x = (e.clientX / W) * 2 - 1;
    pointer.y = (e.clientY / H) * 2 - 1;
    if (held) {
      aim(e);
      if (ray.ray.intersectPlane(plane, spot)) {
        speed.subVectors(spot, before);
        before.copy(spot);
        held.drag!.move(local(spot), speed);
      }
    } else if (e.pointerType === "mouse") setOver(find(e)?.[0] ?? null);
  };
  const drop = () => {
    held?.drag!.end();
    held = null;
    delete canvas.dataset.snapPause;
    canvas.style.cursor = "";
  };
  const onUp = (e: PointerEvent) => {
    const d = downAt;
    downAt = null;
    const still = d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9;
    if (held) drop();
    if (still && d.hit?.tap && d.on) d.hit.tap(d.on);
  };
  const onCancel = () => {
    downAt = null;
    drop();
  };
  canvas.addEventListener("pointerdown", onDown);
  addEventListener("pointermove", onMove, { passive: true });
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);

  const gov = createDprGovernor(
    (dpr) => {
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
    },
    { min: 0.75, max: 1.75 },
  );

  const frameData = { dt: 0, time: 0, u: 0, px: 0, py: 0, reduced: o.reduced };
  const frame = (step: number, dt: number, time: number) => {
    if (disposed) return;
    if (Math.abs(step - lastAt) > 1e-4) rising = step > lastAt;
    lastAt = step;
    const now = Math.round(step);
    if (now !== current) {
      if (held) drop();
      setOver(null);
      current = now;
    }
    // a scene starts when the camera arrives
    if (runAt !== now && Math.abs(step - now) < 0.3) {
      runAt = now;
      arrive(now);
    }
    pointer.sx = damp(pointer.sx, o.phone || o.reduced ? 0 : pointer.x, 3, dt);
    pointer.sy = damp(pointer.sy, o.phone || o.reduced ? 0 : pointer.y, 3, dt);
    frameData.dt = dt;
    frameData.time = o.reduced ? 0 : time;
    frameData.px = pointer.sx;
    frameData.py = pointer.sy;
    stations.forEach((s, i) => {
      const near = Math.abs(step - i);
      s.group.visible = near < (i ? 0.97 : 1.6); // the ship at the first quay is still in sight from the second
      if (!s.group.visible) {
        clock[i] = s.loops ? 0 : s.dur;
        rewinding[i] = 0;
        return;
      }
      if (i === now && runAt === now) {
        tick(i, dt);
        let k = -1;
        for (let j = 0; j < s.steps.length; j++) if (clock[i] >= s.steps[j]) k = j;
        if (clock[i] >= s.dur) k = s.steps.length; // everything done
        if (rewinding[i]) k = -1;
        if (k !== lastStep) {
          lastStep = k;
          o.onStep(i, k);
          s.labels.forEach((l, j) => l.light(s.steps.length > 0 && j === k));
          if (k > 0 && k < s.steps.length)
            o.sound.tone(330 + k * 62, { dur: 0.12, gain: 0.12, type: "triangle" });
        }
      }
      const show = 1 - smooth(span(near, 0.04, 0.2));
      s.labels.forEach((l, j) => {
        // a small screen has room for one label: the step that is happening
        const quiet =
          W < 700 && (s.wideLabels || (s.steps.length > 0 && Math.min(lastStep, s.steps.length - 1) !== j));
        l.visible = show > 0.01 && !quiet && (!s.late?.includes(j) || (i === now && lastStep >= j));
        l.material.opacity = show;
      });
      frameData.u = Math.min(clock[i], s.dur);
      s.update(frameData);
    });
    if (!o.reduced) waves.offset.set(time * 0.012, time * 0.02);
    placeCamera(step);
    gov.sample(dt);
    renderer.render(scene, camera);
  };

  const pause = () => new Promise<void>((r) => setTimeout(r, 0));
  const ready = (async () => {
    for (let i = 0; i <= LAST; i++) {
      const s = BUILD[STOPS[i].id]({
        kit,
        sound: o.sound,
        phone: o.phone,
        reduced: o.reduced,
        replay: () => replay(i),
        go: o.go,
        say: o.say,
      });
      s.group.position.x = i * SPACE;
      s.labels.forEach((l) => s.group.add(l));
      scene.add(s.group);
      stations.push(s);
      if (!s.loops) clock[i] = s.dur;
      pier(i);
      await pause();
      if (disposed) return;
    }
    resize(W, H);
    placeCamera(0);
    await warmUp(renderer, scene, camera);
  })();

  return {
    ready,
    frame,
    resize,
    run,
    point: (stop: number, item: number) => stations[stop]?.point?.(item),
    /** where a pressed thing is, for tests and for the reduced version */
    dispose() {
      disposed = true;
      canvas.removeEventListener("pointerdown", onDown);
      removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      for (const s of stations) s.labels.forEach((l) => l.drop());
      const seen = new Set<{ dispose: () => void }>();
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        if (m.geometry) seen.add(m.geometry);
        for (const mt of (Array.isArray(m.material)
          ? m.material
          : m.material
            ? [m.material]
            : []) as THREE.MeshStandardMaterial[]) {
          seen.add(mt);
          if (mt.map) seen.add(mt.map);
        }
      });
      seen.forEach((x) => x.dispose());
      env.dispose();
      renderer.dispose();
    },
  };
}
export type Engine = ReturnType<typeof createEngine>;
