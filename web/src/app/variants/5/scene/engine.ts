import * as THREE from "three";
import {
  createDprGovernor,
  createScrollTimeline,
  createSound,
  damp,
  isTouch,
  prefersReducedMotion,
  smooth,
  span,
  startLoop,
} from "../../_shared/kit";
import { warmUp } from "../../_shared/three";
import { C, makeMats } from "./build";
import { facade, lift, lobby } from "./front";
import { exchange, mail, party } from "./rooms";
import { corridor, keyRoom, peek } from "./back";
import { camAt, F, frameAt, modeOf, STOPS, WALL, stopIndex, type Cam, type Rect } from "./plan";
import { MOOD } from "./sets";
import { PROJECTS } from "../../_shared/content";
import type { Ctx, Hot, Ptr, Zone } from "./types";

export type Hotel = ReturnType<typeof createHotel>;
export function createHotel(
  canvas: HTMLCanvasElement,
  o: {
    lime: string;
    jos: string;
    guest: string;
    onFrame: (p: number, r: Rect, vel: number) => void;
    onEvent: (type: string, v?: unknown) => void;
    onHint: (label: string, x: number, y: number) => void;
  },
) {
  const reduced = prefersReducedMotion(),
    touch = isTouch();
  const gl = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap;
  gl.setClearColor(C.burg, 0);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(C.burg);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.08, 130),
    snd = createSound("v5-sound", 0.45),
    m = makeMats();
  const hemi = new THREE.HemisphereLight("#fff6ea", "#e9b7b5", 2.15),
    sun = new THREE.DirectionalLight("#fff0d2", 1.55);
  scene.add(hemi, sun, sun.target);
  const lamp = new THREE.PointLight("#ffd9a0", 0, 9, 1.6);
  scene.add(lamp);
  const moods = PROJECTS.map((q) => {
      const o = MOOD[q.id];
      return {
        lamp: new THREE.Color(o.lamp),
        tint: new THREE.Color(o.tint),
        power: o.power,
        hemi: o.hemi,
        sun: o.sun,
      };
    }),
    day = new THREE.Color("#fff6ea"),
    tint = new THREE.Color();
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 5;
  const ctx: Ctx = {
    m,
    f: { lime: o.lime, jos: o.jos },
    snd,
    reduced,
    emit: (t, v) => {
      if (t === "pan") goal = v as number;
      else o.onEvent(t, v);
    },
  };
  let pan = 0,
    goal = 0,
    room = 0,
    perPx = 0,
    pressed = false; // sideways tracking shot along the key wall when the frame is too narrow for it
  const makers = [
    () => facade(ctx, o.guest),
    () => lobby(ctx),
    () => lift(ctx),
    () => mail(ctx),
    () => exchange(ctx),
    () => party(ctx),
    () => corridor(ctx),
    () => keyRoom(ctx),
  ];
  const zones: (Zone | null)[] = makers.map(() => null);
  let building = 0,
    warm = false;
  const add = (i: number) => {
    if (zones[i]) return zones[i]!;
    const z = makers[i]();
    zones[i] = z;
    z.hots.forEach((h) =>
      h.o.traverse((q) => {
        q.userData.hot = h;
      }),
    );
    scene.add(z.g);
    if (warm) gl.compile(z.g, cam, scene);
    return z;
  };
  const RANGE = [
    [-1, 0.1],
    [0.03, 0.215],
    [0.125, 0.56],
    [0.2, 0.35],
    [0.31, 0.46],
    [0.41, 0.575],
    [0.53, 0.855],
    [0.8, 2],
  ];
  const tl = createScrollTimeline({ lambda: 6 });
  let shown = reduced ? STOPS[stopIndex(tl.progress)].rest : tl.progress;
  /* W and H: the canvas, which keeps the height of the screen without browser bars. SH: the part that shows. */ let W = 1,
    H = 1,
    SH = 1,
    dpr = 1;
  const gov = createDprGovernor(
    (d) => {
      dpr = d;
      gl.setPixelRatio(d);
      gl.setSize(W, H, false);
    },
    { min: 0.7, max: 1.75 },
  );
  const size = () => {
    SH = canvas.parentElement!.clientHeight || innerHeight;
    const w = canvas.clientWidth || innerWidth,
      h = Math.max(SH, canvas.clientHeight);
    if (w === W && h === H) return;
    W = w;
    H = h;
    gl.setPixelRatio(dpr);
    gl.setSize(W, H, false);
  };
  size();
  addEventListener("resize", size);
  /* pointer */
  const ptr: Ptr = { x: 0, y: 0, vx: 0, vy: 0, active: false },
    ray = new THREE.Raycaster(),
    nd = new THREE.Vector2();
  let mx = 0,
    my = 0,
    over: Hot | null = null,
    dragging: Hot | null = null,
    moved = 0,
    downHit: THREE.Intersection | null = null,
    stale = true,
    lastT = 0;
  const pick = () => {
    if (mx < rect.x || mx > rect.x + rect.w || my < rect.y || my > rect.y + rect.h) return null;
    nd.set((mx / W) * 2 - 1, -(my / H) * 2 + 1);
    ray.setFromCamera(nd, cam);
    const objs = zones.filter((z): z is Zone => !!z && z.g.visible).flatMap((z) => z.hots.map((h) => h.o));
    for (const h of ray.intersectObjects(objs, true)) {
      if (h.distance > 45) break;
      let q: THREE.Object3D | null = h.object,
        vis = true;
      while (q) {
        if (!q.visible) vis = false;
        q = q.parent;
      }
      if (!vis || h.object === undefined) continue;
      return { hot: h.object.userData.hot as Hot, h };
    }
    return null;
  };
  const setOver = (n: ReturnType<typeof pick>) => {
    const h = n?.hot ?? null;
    if (h !== over) {
      over?.hover?.(false);
      over = h;
      h?.hover?.(true, n!.h);
      canvas.style.cursor = h ? "pointer" : "";
    }
    o.onHint(!touch && h ? h.label : "", mx, my);
  };
  const pos = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect(),
      nx = e.clientX - r.left,
      ny = e.clientY - r.top,
      now = performance.now(),
      dt = Math.max(0.001, (now - lastT) / 1000);
    lastT = now;
    const dx = nx - mx,
      dy = ny - my;
    ptr.vx = dx;
    ptr.vy = dy;
    mx = nx;
    my = ny;
    ptr.x = (mx / W) * 2 - 1;
    ptr.y = -(my / H) * 2 + 1;
    return { dx, dy, dt };
  };
  const mv = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    if (pressed && !e.buttons) cancel();
    const { dx, dy, dt } = pos(e);
    ptr.active = true;
    stale = true;
    if (pressed && room > 0 && Math.abs(shown - 0.877) < 0.035) {
      moved += Math.abs(dx);
      goal = Math.max(-room, Math.min(room, goal - dx * perPx));
      zones[7]?.api?.sway?.(dx * 0.05);
    } else if (dragging) {
      moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 5) dragging.drag?.(dx, dy, dt);
    }
  };
  const dn = (e: PointerEvent) => {
    if (!e.isPrimary || e.button) return;
    pos(e);
    pressed = true;
    const n = pick();
    downHit = n?.h ?? null;
    dragging = n?.hot ?? null;
    moved = 0;
    if (dragging?.drag) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* synthetic pointer */
      }
      canvas.style.cursor = "grabbing";
    }
    setOver(n);
  };
  const up = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    if (dragging) {
      if (moved <= 6 && downHit) dragging.click?.(downHit);
      dragging.drop?.();
    }
    dragging = null;
    pressed = false;
    if (touch) {
      setOver(null);
      ptr.active = false;
    }
  };
  const cancel = () => {
      dragging?.drop?.();
      dragging = null;
      pressed = false;
      setOver(null);
      ptr.active = false;
    },
    out = () => {
      ptr.active = false;
      mx = my = -9;
      stale = true;
    };
  canvas.addEventListener("pointermove", mv);
  canvas.addEventListener("pointerdown", dn);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("pointerleave", out);
  /* frame */
  const cs: Cam = { z: 34, y: 8, tv: 0.3, th: 0.3 },
    rect: Rect = { x: 0, y: 0, w: 1, h: 1 };
  let lean = 0,
    leanY = 0,
    warp = 0,
    pk = 0,
    tick = 0;
  const frame = (dt: number, t: number) => {
    if (reduced) t = 22;
    /* everything the clock drives stands still in a finished pose */ if (building >= makers.length)
      gov.sample(dt);
    let p = tl.update(dt);
    if (reduced) {
      p = STOPS[stopIndex(p)].rest;
    }
    shown = p;
    frameAt(p, W, SH, rect);
    const stack = modeOf(W, SH) === "stack";
    /* short, broad pictures need a little more floor and ceiling */ camAt(p, cs);
    lean = damp(lean, ptr.active && !reduced ? ptr.x * 0.12 : 0, 3, dt);
    leanY = damp(leanY, ptr.active && !reduced ? ptr.y * 0.05 : 0, 3, dt);
    const f = Math.min(rect.h / 2 / (stack ? cs.tv * 1.08 : cs.tv), rect.w / 2 / cs.th);
    perPx = (cs.z + 91.7) / f;
    room = p > 0.83 && p < 0.92 ? Math.max(0, 5.75 - (rect.w / 2) * perPx) : 0;
    goal = Math.max(-room, Math.min(room, goal));
    pan = reduced ? goal : damp(pan, goal, 9, dt);
    cam.position.set((cs.z > 1 ? lean * 5 : lean) + pan, cs.y + leanY, cs.z);
    cam.fov = (Math.atan(H / 2 / f) * 360) / Math.PI;
    cam.aspect = W / H;
    cam.setViewOffset(W, H, W / 2 - (rect.x + rect.w / 2), H / 2 - (rect.y + rect.h / 2), W, H);
    const outside = cs.z > 0.5,
      s = outside ? 16 : 6.2,
      sc = sun.shadow.camera;
    if (sc.right !== s) {
      sc.left = -s;
      sc.right = s;
      sc.top = s;
      sc.bottom = -s;
      sc.near = 0.5;
      sc.far = 60;
      sc.updateProjectionMatrix();
    }
    const tz = outside ? 1 : cs.z - 6.5,
      by = outside ? 5 : cs.y;
    sun.position.set(0, by + (outside ? 20 : 6.5), tz + (outside ? 22 : 9));
    sun.target.position.set(0, by - 1, tz);
    warp = damp(warp, 0, 0.14, dt);
    // every room behind a project door has its own hour of the day
    const di = Math.max(0, Math.min(4, Math.floor((p - 0.57) / 0.05))),
      st = 0.575 + di * 0.05,
      w =
        p < 0.56 || p > 0.84
          ? 0
          : smooth(span(p, st - 0.004, st + 0.011)) * (1 - smooth(span(p, st + 0.031, st + 0.043))),
      mo = moods[di];
    tint.copy(day).lerp(mo.tint, w);
    hemi.color.setRGB(tint.r * (1 - warp * 0.45), tint.g * (1 - warp * 0.5), tint.b * (1 - warp * 0.1));
    hemi.intensity = 2.15 + (mo.hemi - 2.15) * w;
    sun.intensity = 1.55 + (mo.sun - 1.55) * w;
    lamp.color.copy(mo.lamp);
    lamp.intensity = mo.power * 0.85 * w;
    lamp.position.set(0, F[3] + 2.6, WALL(di) - 0.95);
    cam.userData.w = rect.w;
    cam.userData.f = f;
    zones.forEach((z, i) => {
      const on = p >= RANGE[i][0] && p <= RANGE[i][1];
      if (on) {
        const q = z ?? add(i);
        q.g.visible = true;
        q.tick(dt, t, p, cam, ptr);
      } else if (z) z.g.visible = false;
    });
    if (building < makers.length && ++tick % 3 === 0) {
      if (!zones[building]) add(building).g.visible = false;
      /* or it would hang above the roof for one frame */ building++;
    }
    if (stale && !dragging) {
      stale = false;
      setOver(mx < 0 ? null : pick());
    }
    if (Math.abs(tl.velocity) > 0.002) stale = true;
    pk = damp(pk, over?.label === "Turn the knob" && ptr.active ? 74 * dpr : 0, 8, dt);
    peek.uR.value = pk;
    peek.uPeek.value.set(mx * dpr, (H - my) * dpr);
    ptr.vx *= 0.8;
    const y = H - rect.y - rect.h,
      px = 1 / dpr,
      x0 = Math.ceil(rect.x * dpr + 1.5) * px + 0.001,
      y0 = Math.ceil(y * dpr + 1.5) * px + 0.001;
    /* inside the frame line, so a scaled-up canvas never bleeds past it */ gl.setClearColor(C.burg, 0);
    gl.setScissorTest(false);
    gl.clear();
    gl.setScissorTest(true);
    gl.setScissor(
      x0,
      y0,
      Math.floor((rect.x + rect.w) * dpr - 1.5) * px - x0 + 0.002,
      Math.floor((y + rect.h) * dpr - 1.5) * px - y0 + 0.002,
    );
    gl.render(scene, cam);
    o.onFrame(p, rect, tl.velocity);
  };
  // rooms on screen now are built and compiled before anything moves, the others a few frames apart
  let stop = () => {},
    gone = false;
  RANGE.forEach((r, i) => {
    if (shown >= r[0] && shown <= r[1]) add(i);
  });
  const ready = warmUp(gl, scene, cam).then(() => {
    if (!gone) {
      warm = true;
      stop = startLoop(frame);
    }
  });
  /* tests aim with this: where each thing is on screen right now, and what state it is in */
  const bb = new THREE.Box3(),
    bv = new THREE.Vector3();
  (canvas as HTMLCanvasElement & { probe?: unknown }).probe = (label: string) =>
    zones.flatMap((z, zone) =>
      !z?.g.visible
        ? []
        : z.hots
            .filter((h) => h.label.startsWith(label))
            .map((h) => {
              bb.setFromObject(h.o).getCenter(bv).project(cam);
              const x = ((bv.x + 1) / 2) * W,
                y = ((1 - bv.y) / 2) * H;
              return {
                zone,
                label: h.label,
                x,
                y,
                s: h.s?.() ?? 0,
                seen:
                  bv.z < 1 &&
                  x > rect.x + 6 &&
                  x < rect.x + rect.w - 6 &&
                  y > rect.y + 6 &&
                  y < rect.y + rect.h - 6,
              };
            }),
    );
  return {
    ready,
    snd,
    tl,
    get p() {
      return shown;
    },
    act: (zone: number, name: string, v?: number) => add(zone).api?.[name]?.(v),
    night: () => {
      warp = 1;
    },
    dispose() {
      gone = true;
      stop();
      removeEventListener("resize", size);
      canvas.removeEventListener("pointermove", mv);
      canvas.removeEventListener("pointerdown", dn);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("pointerleave", out);
      scene.traverse((q) => {
        const k = q as THREE.Mesh;
        k.geometry?.dispose();
        const a = k.material ? (Array.isArray(k.material) ? k.material : [k.material]) : [];
        a.forEach((x) => {
          const y = x as THREE.MeshLambertMaterial;
          y.map?.dispose();
          x.dispose();
        });
      });
      m.gold.matcap?.dispose();
      sun.shadow.map?.dispose();
      snd.dispose();
      gl.dispose();
    },
  };
}
