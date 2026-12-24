import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  clamp,
  createDprGovernor,
  createScrollTimeline,
  damp,
  lerp,
  smooth,
  startLoop,
} from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { JOURNEY, LAST, depthAt } from "../journey";
import { atom } from "./atom";
import { board } from "./board";
import { cap } from "./cap";
import { desk } from "./desk";
import { earth } from "./earth";
import { bakeGlobe } from "./globe";
import { india } from "./india";
import { clearPaints, stage, type Ctx, type Pose, type World } from "./kit3d";
import { letters } from "./letters";
import { phone } from "./phone";
import { port } from "./port";
import { ribbon } from "./ribbon";

export type Engine = {
  act(stop: number, step?: number | string): void;
  /** Catch up with the scroll position at once, without travelling. */ snap(): void;
  /** Fall through the last world into the first one. */ dive(done: () => void): void;
  ready: Promise<void>;
  probe(): { x: number; y: number; hint: string }[];
  dispose(): void;
};

/** The worlds of the zoom and the first stop of each. A world with several stops is crossed by one moving camera. */
const WORLDS: { first: number; make: (ctx: Ctx, globe: ReturnType<typeof bakeGlobe>) => World }[] = [
  { first: 0, make: earth },
  { first: 1, make: india },
  { first: 2, make: letters },
  { first: 3, make: port },
  { first: 4, make: desk },
  { first: 5, make: phone },
  { first: 6, make: board },
  { first: 12, make: ribbon },
  { first: 13, make: cap },
  { first: 14, make: atom },
  { first: 15, make: earth }, // behind the atom: the Earth again
];
const worldAt = (stop: number) => {
  let w = 0;
  while (w < WORLDS.length - 1 && WORLDS[w + 1].first <= stop) w++;
  return w;
};
const FOV = 26,
  HALF = Math.tan((FOV * Math.PI) / 360);

function softwareGL() {
  try {
    const g = document.createElement("canvas").getContext("webgl"),
      x = g?.getExtension("WEBGL_debug_renderer_info"),
      n = g && x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : "";
    g?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software/i.test(n);
  } catch {
    return false;
  }
}
const breathe = (ms = 30) => new Promise((r) => setTimeout(r, ms));

export function createEngine(o: {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  ctx: Omit<Ctx, "soft">;
  onFrame(depth: number, progress: number): void;
}): Engine {
  const { canvas } = o,
    soft = softwareGL(),
    ctx: Ctx = { ...o.ctx, soft };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !soft, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = true;
  const worlds: (World | null)[] = WORLDS.map(() => null);
  const env = createReflections(
    renderer,
    (p) => p.fromScene(new RoomEnvironment(renderer), 0.04),
    () => worlds.flatMap((w) => (w ? [w.scene] : [])),
  );
  const globe = bakeGlobe(renderer, soft);
  const get = (i: number): World => {
    let w = worlds[i];
    if (w) return w;
    w = i === WORLDS.length - 1 ? get(0) : WORLDS[i].make(ctx, globe);
    worlds[i] = w;
    w.layout?.(portrait);
    const { sun, shade } = w,
      n = ctx.touch || soft ? 1024 : 2048;
    sun.shadow.mapSize.set(n, n);
    const c = sun.shadow.camera;
    c.left = c.bottom = -shade;
    c.right = c.top = shade;
    c.near = 0.5;
    c.far = 50;
    c.updateProjectionMatrix();
    sun.shadow.autoUpdate = !soft;
    w.scene.environment = env.texture;
    if (i < WORLDS.length - 1)
      w.scene.traverse((m) => {
        for (const mt of ([] as THREE.Material[]).concat((m as THREE.Mesh).material ?? [])) {
          const s = mt as THREE.MeshStandardMaterial;
          if (s.isMeshStandardMaterial)
            s.envMapIntensity = s.metalness > 0.2 ? 1 : s.roughness < 0.4 ? 0.4 : 0.16;
        }
      });
    return w;
  };

  /* ----------------------------------------------------------- framing --- */
  let W = 1,
    H = 1,
    portrait = false;
  type Rect = { x: number; y: number; w: number; h: number };
  const free: Rect[] = [],
    cards = Array.from(o.stage.querySelectorAll<HTMLElement>("[data-card]")),
    bar = o.stage.querySelector<HTMLElement>("[data-bar]")!;
  const view = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: soft ? 0 : 4 });
  let ratio = 1;
  const resize = () => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    view.setSize(Math.round(W * ratio), Math.round(H * ratio));
  };
  const gov = createDprGovernor(
    (d) => {
      ratio = d;
      resize();
    },
    soft ? { max: 0.75, min: 0.5 } : { max: 1.75 },
  );
  /** Which part of the window the text of each stop leaves to the scene. */
  const size = () => {
    const w0 = o.stage.clientWidth,
      h0 = o.stage.clientHeight,
      changed = w0 !== W || h0 !== H;
    W = w0;
    H = h0;
    portrait = matchMedia("(max-aspect-ratio: 85/100), (max-width: 760px) and (min-height: 481px)").matches;
    const top = bar.offsetTop + bar.offsetHeight + (portrait ? 4 : 10);
    free.length = 0;
    cards.forEach((c) => {
      const l = c.offsetLeft,
        r = l + c.offsetWidth,
        t = c.offsetTop,
        side = c.dataset.side;
      if (portrait || side === "b") free.push({ x: 0, y: top, w: W, h: Math.max(120, t - top - 4) });
      else if (side === "l") free.push({ x: r + 14, y: top, w: Math.max(200, W - r - 26), h: H - top - 16 });
      else free.push({ x: 14, y: top, w: Math.max(200, l - 28), h: H - top - 16 });
    });
    free.push(free[0]);
    stage.tall = portrait;
    worlds.forEach((w) => w?.layout?.(portrait));
    if (changed) resize();
  };
  size();
  window.addEventListener("resize", size);
  const watch = new ResizeObserver(size);
  cards.forEach((c) => watch.observe(c));

  /* ------------------------------------------------------------ camera --- */
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.5, 140),
    shift = new THREE.Matrix4(),
    at = new THREE.Vector3(),
    out = new THREE.Vector3(),
    focus = new THREE.Vector3();
  type Shot = { at: THREE.Vector3; yaw: number; pitch: number; dist: number; cx: number; cy: number };
  const shot = (): Shot => ({ at: new THREE.Vector3(), yaw: 0, pitch: 0, dist: 10, cx: 0, cy: 0 });
  const A = shot(),
    B = shot(),
    C = shot();
  const frameStop = (w: World, first: number, stop: number, s: Shot) => {
    const i = clamp(stop - first, 0, w.poses.length - 1),
      p: Pose = portrait ? { ...w.poses[i], ...w.tall?.[i] } : w.poses[i],
      f = free[Math.min(stop, free.length - 1)],
      px = Math.min(f.w / p.box[0], f.h / p.box[1]);
    s.at.set(...p.at);
    s.yaw = p.yaw;
    s.pitch = p.pitch;
    s.dist = H / (2 * HALF * px);
    s.cx = ((f.x + f.w / 2) / W) * 2 - 1;
    s.cy = 1 - ((f.y + f.h / 2) / H) * 2;
  };
  let mx = 0,
    my = 0,
    px = 0,
    py = 0,
    depth = depthAt(0),
    diving = 0;
  /** Point the camera at world k for the current depth. `rel` < 0: still falling towards it; > 0: falling out of it. */
  const aimCamera = (k: number, d: number) => {
    const w = get(k),
      first = WORLDS[k].first,
      last = first + w.poses.length - 1,
      inner = clamp(d, first, last),
      i = Math.min(Math.floor(inner), Math.max(first, last - 1)),
      e = smooth(inner - i);
    frameStop(w, first, i, A);
    frameStop(w, first, Math.min(last, i + 1), B);
    C.at.lerpVectors(A.at, B.at, e);
    C.yaw = lerp(A.yaw, B.yaw, e);
    C.pitch = lerp(A.pitch, B.pitch, e) - Math.sin(Math.PI * e) * 0.12;
    C.dist = lerp(A.dist, B.dist, e) * (1 + Math.sin(Math.PI * e) * 0.32);
    C.cx = lerp(A.cx, B.cx, e);
    C.cy = lerp(A.cy, B.cy, e);
    let roll = 0;
    const rel = d < first ? d - first : d > last ? d - last : 0;
    if (rel < 0) {
      const u = smooth(-rel);
      C.dist *= Math.pow(10, u * 0.62);
      C.yaw -= u * 0.5;
      roll = u * 0.22;
    } else if (rel > 0) {
      const u = smooth(rel);
      if (w.exit) C.at.lerp(out.set(...w.exit), smooth(rel / 0.6));
      C.dist *= Math.pow(10, -u * 0.95);
      C.yaw += u * 0.35;
      roll = -u * 0.2;
    }
    if (!ctx.reduced) {
      C.yaw += mx * 0.07;
      C.pitch += my * 0.045;
    }
    cam.aspect = W / H;
    cam.near = Math.max(0.2, C.dist * 0.06);
    cam.far = C.dist + 90;
    at.set(Math.sin(C.yaw) * Math.cos(C.pitch), Math.sin(C.pitch), Math.cos(C.yaw) * Math.cos(C.pitch));
    cam.position.copy(C.at).addScaledVector(at, C.dist);
    cam.up.set(Math.sin(roll) * Math.cos(C.yaw), Math.cos(roll), -Math.sin(roll) * Math.sin(C.yaw));
    cam.lookAt(C.at);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    shift.set(1, 0, 0, C.cx, 0, 1, 0, C.cy, 0, 0, 1, 0, 0, 0, 0, 1);
    cam.projectionMatrix.premultiply(shift);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    // the light follows the camera across a large world, in whole steps so that shadow edges stay calm
    const g = w.shade / 64;
    w.sun.target.position.set(Math.round(C.at.x / g) * g, 0, Math.round(C.at.z / g) * g);
    w.sun.position.copy(w.sun.target.position).add(w.sun.userData.from as THREE.Vector3);
    w.sun.target.updateMatrixWorld();
    if (soft && turn % 4 === 0) w.sun.shadow.needsUpdate = true;
    return w;
  };

  /* ---------------------------------------------- the next world opens --- */
  const over = new THREE.Scene(),
    flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    lens = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: {
        map: { value: view.texture },
        centre: { value: new THREE.Vector2() },
        aspect: { value: 1 },
        radius: { value: 0 },
      },
      vertexShader: "varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `uniform sampler2D map;uniform vec2 centre;uniform float aspect;uniform float radius;varying vec2 p;
        void main(){vec2 d=(p-centre)*vec2(aspect,1.);float r=length(d);
        float a=1.-smoothstep(radius*.45,radius,r);
        gl_FragColor=vec4(texture2D(map,p*.5+.5).rgb,a);
        #include <colorspace_fragment>
        }`,
    });
  over.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lens));

  /* -------------------------------------------------------------- frame --- */
  const tl = createScrollTimeline({ lambda: 4.6 });
  let time = 0,
    turn = 0,
    built = 0,
    shown = -1,
    afterDive: (() => void) | null = null;
  depth = depthAt(tl.progress);
  const springs = (w: World, local: number, dt: number) => {
    for (const h of w.hits(local)) {
      const q = h.userData as { k: number; v: number; hot?: boolean };
      q.v += ((q.hot ? 1.09 : 1) - q.k) * 260 * dt;
      q.v *= Math.exp(-11 * dt);
      q.k = clamp(q.k + q.v * dt, 0.7, 1.4);
      if (Math.abs(q.k - h.scale.x) > 1e-4) h.scale.setScalar(q.k);
    }
  };
  const frame = (dt: number) => {
    time += dt;
    turn++;
    if (built >= WORLDS.length) gov.sample(dt); // building the other worlds is not a slow graphics chip
    tl.update(dt);
    mx = damp(mx, px, 4, dt);
    my = damp(my, py, 4, dt);
    depth = depthAt(tl.progress);
    if (ctx.reduced) depth = Math.round(depth);
    if (diving) {
      diving = Math.min(1, diving + dt / (ctx.reduced ? 0.2 : 1.7));
      depth = LAST + diving;
      if (diving >= 1) {
        diving = 0;
        depth = 0;
        afterDive?.();
        afterDive = null;
      }
    }
    const near = Math.round(depth);
    if (near !== shown) {
      if (shown >= 0 && ctx.reduced) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      shown = near;
      ctx.sfx.tick();
    }
    o.onFrame(depth, tl.progress); // before drawing, so that a scene that fails never takes the text with it
    const a = worldAt(Math.floor(depth + 1e-6)),
      wa = get(a),
      lastA = WORLDS[a].first + wa.poses.length - 1,
      f = depth - lastA,
      both = f > 0.02 && a < WORLDS.length - 1;
    const whole = both && f > 0.82;
    if (!whole) {
      aimCamera(a, depth);
      wa.update(dt, ctx.reduced ? 2 : time, depth - WORLDS[a].first, cam);
      springs(wa, depth - WORLDS[a].first, dt);
      if (both) {
        focus.set(...(wa.exit ?? wa.poses[wa.poses.length - 1].at)).project(cam);
        lens.uniforms.centre.value.set(clamp(focus.x, -0.9, 0.9), clamp(focus.y, -0.9, 0.9));
      }
      renderer.render(wa.scene, cam);
    }
    if (both) {
      const wb = get(a + 1),
        local = depth >= LAST ? diving - 1 : depth - WORLDS[a + 1].first;
      aimCamera(a + 1, depth);
      wb.update(dt, ctx.reduced ? 2 : time, local, cam);
      if (whole) renderer.render(wb.scene, cam);
      else {
        const asp = W / H;
        lens.uniforms.aspect.value = asp;
        lens.uniforms.radius.value = Math.pow(smooth((f - 0.12) / 0.68), 1.5) * Math.hypot(asp, 1) * 3.4;
        renderer.setRenderTarget(view);
        renderer.render(wb.scene, cam);
        renderer.setRenderTarget(null);
        renderer.autoClear = false;
        renderer.render(over, flat);
        renderer.autoClear = true;
      }
    }
  };

  /* ------------------------------------------------------------ pointer --- */
  const ray = new THREE.Raycaster(),
    nd = new THREE.Vector2(),
    bounds = new THREE.Box3();
  let held: THREE.Object3D | null = null,
    grabbing = false,
    lx = 0,
    ly = 0,
    moved = 0,
    lastHover = 0;
  const resting = () => {
    const s = Math.round(depth);
    return Math.abs(depth - s) < 0.12 && s <= LAST ? s : -1;
  };
  const cast = (e: PointerEvent, stop: number) => {
    const r = canvas.getBoundingClientRect(),
      k = worldAt(stop);
    nd.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const w = aimCamera(k, depth);
    ray.setFromCamera(nd, cam);
    const list = w.hits(stop - WORLDS[k].first).filter((h) => h.visible),
      hit = ray.intersectObjects(list, true)[0];
    let t: THREE.Object3D | null = hit?.object ?? null;
    while (t && !t.userData.tap) t = t.parent;
    // a near miss, between the parts of a thing, still means that thing
    if (!t && !w.grab) t = list.find((h) => ray.ray.intersectsBox(bounds.setFromObject(h))) ?? null;
    return { w, target: t, local: stop - WORLDS[k].first };
  };
  const hover = (w: World, local: number, t: THREE.Object3D | null) => {
    for (const h of w.hits(local)) {
      if (h === t && !h.userData.hot) ctx.sfx.tick();
      h.userData.hot = h === t;
    }
  };
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button || e.ctrlKey) return;
    const s = resting();
    if (s < 0) return;
    const { w, target, local } = cast(e, s);
    lx = e.clientX;
    ly = e.clientY;
    moved = 0;
    held = target;
    if (target) target.userData.v -= 3.2;
    grabbing = !!w.grab?.down(local, ray);
    if (grabbing) {
      if (e.pointerType !== "touch") o.stage.toggleAttribute("data-snap-pause", true);
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* the pointer is already gone */
      }
      if (!target) canvas.style.cursor = "grabbing";
    }
  };
  const move = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    if (e.pointerType !== "touch") {
      px = (e.clientX / W) * 2 - 1;
      py = (e.clientY / H) * 2 - 1;
    }
    if (e.buttons || held || grabbing) {
      const dx = e.clientX - lx,
        dy = e.clientY - ly;
      moved += Math.hypot(dx, dy);
      lx = e.clientX;
      ly = e.clientY;
      if (grabbing) {
        const s = Math.round(depth);
        const { w } = cast(e, Math.min(s, LAST));
        w.grab?.move(ray, dx, dy);
      }
      return;
    }
    if (e.pointerType === "touch" || e.target !== canvas || performance.now() - lastHover < 40) return;
    lastHover = performance.now();
    const s = resting();
    if (s < 0) return;
    const { w, target, local } = cast(e, s);
    hover(w, local, target);
    canvas.style.cursor = target ? "pointer" : w.grab ? "grab" : "default";
  };
  const release = (tap: boolean) => {
    if (grabbing) {
      grabbing = false;
      o.stage.toggleAttribute("data-snap-pause", false);
      get(worldAt(Math.min(LAST, Math.round(depth)))).grab?.up();
      canvas.style.cursor = "grab";
    }
    const t = held;
    held = null;
    if (t && tap && moved < 12) {
      t.userData.v += 4.5;
      ctx.sfx.pop();
      (t.userData.tap as () => void)();
    }
  };
  const up = (e: PointerEvent) => {
    if (e.isPrimary) release(true);
  };
  const cancel = (e: PointerEvent) => {
    if (e.isPrimary) release(false); // the browser took the finger over to scroll
  };
  canvas.addEventListener("pointerdown", down);
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);

  /* -------------------------------------------------------------- start --- */
  let stop = () => {},
    gone = false;
  const snap = () => {
    tl.update(20);
    depth = depthAt(tl.progress);
  };
  const first = worldAt(Math.floor(depth + 1e-6));
  const ready = (async () => {
    for (const i of [first, Math.min(WORLDS.length - 2, first + 1)]) {
      if (gone) return;
      const w = get(i);
      await breathe();
      await warmUp(renderer, w.scene, cam);
    }
    if (gone) return;
    size();
    snap();
    stop = startLoop(frame);
    void (async () => {
      for (built = 0; built < WORLDS.length && !gone; built++) {
        const known = !!worlds[built];
        const w = get(built);
        if (known) continue;
        await breathe(60);
        if (!gone) renderer.compile(w.scene, cam);
        await breathe(160);
      }
    })();
  })();

  return {
    ready,
    snap,
    act(s, step) {
      const k = worldAt(s);
      get(k).act?.(s - WORLDS[k].first, step);
    },
    dive(done) {
      if (diving) return;
      ctx.sfx.whoosh();
      afterDive = done;
      diving = 0.001;
    },
    probe() {
      const s = Math.max(0, resting()),
        k = worldAt(s),
        w = aimCamera(k, depth),
        q = new THREE.Vector3(),
        b = new THREE.Box3();
      return w.hits(s - WORLDS[k].first).map((h) => {
        b.setFromObject(h).getCenter(q).project(cam);
        return { x: (q.x * 0.5 + 0.5) * W, y: (0.5 - q.y * 0.5) * H, hint: String(h.userData.hint) };
      });
    },
    dispose() {
      gone = true;
      stop();
      watch.disconnect();
      window.removeEventListener("resize", size);
      canvas.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      for (const w of worlds)
        w?.scene.traverse((m) => {
          const q = m as THREE.Mesh;
          q.geometry?.dispose();
          for (const mt of ([] as THREE.Material[]).concat(q.material ?? [])) {
            for (const x of Object.values(mt)) if (x instanceof THREE.Texture) x.dispose();
            mt.dispose();
          }
        });
      clearPaints();
      globe.dispose();
      view.dispose();
      lens.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}

/** Ground colour of a stop, for scenes that fill the screen with it. */
export const groundOf = (stop: number) => JOURNEY[stop].ground;
