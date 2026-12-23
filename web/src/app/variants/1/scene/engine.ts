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
import { atom } from "./atom";
import { chip } from "./chip";
import { city } from "./city";
import { desk } from "./desk";
import { earth } from "./earth";
import { india } from "./india";
import { phone } from "./phone";
import { wire } from "./wire";
import { EXP, HOLD, LAST, depthAt } from "../journey";
import type { Ctx, World } from "./util";

export type Frame = { depth: number; stop: number; progress: number; metres: number };
export type Engine = {
  goTo(stop: number): void;
  select(stop: number, id: string): void;
  /** catch up with the scroll position at once, without travelling */ snap(): void;
  /** the first two worlds are compiled and moving */ ready: Promise<void>;
  probe(stop: number): { id: string; x: number; y: number; s: number }[];
  dispose(): void;
};
/** Where the reticle rests at each stop, in screen halves from the centre: [desktop x, y], phones centre it in the space the card leaves. */
const OFF: [number, number][] = [
  [0.4, 0],
  [-0.32, 0.02],
  [0.32, 0],
  [-0.3, 0],
  [0.4, 0],
  [-0.32, 0],
  [0.32, 0],
  [-0.32, 0.02],
  [0.4, 0],
];

/** How much of each world has to be seen whole, in world units [wide, high], when the card decides how much room there is. */
const NEED: [number, number][] = [
  [5.2, 5.2],
  [6.2, 6.6],
  [6.6, 4.8],
  [6.8, 4.9],
  [4.6, 6.3],
  [6, 5.3],
  [6.2, 4],
  [6.9, 6.1],
  [5.5, 5.6],
];
/** The same questions the stylesheet asks: cards below the scene, or beside it in a very low window. */
const TOWER = "(max-aspect-ratio: 85/100), (max-width: 760px) and (min-height: 481px)",
  LOW = "(max-height: 480px)";

/** No GPU: drop antialiasing, live shadows and resolution so the page still moves. */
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

export function createEngine(o: {
  canvas: HTMLCanvasElement;
  stage: HTMLElement;
  frames: HTMLElement[];
  tagEls: Record<string, HTMLElement>;
  ctx: Ctx;
  onFrame(f: Frame): void;
}): Engine {
  const { canvas, ctx } = o,
    soft = softwareGL(),
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !soft, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = true;
  const makers = [earth, india, city, desk, phone, chip, wire, atom],
    worlds: (World | null)[] = makers.map(() => null),
    suns: (THREE.DirectionalLight | null)[] = makers.map(() => null);
  const env = createReflections(
    renderer,
    (p) => p.fromScene(new RoomEnvironment(renderer), 0.04),
    () => worlds.flatMap((w) => (w ? [w.scene] : [])),
  );
  const get = (i: number): World => {
    const k = i % 8;
    let w = worlds[k];
    if (!w) {
      w = worlds[k] = makers[k](ctx);
      w.layout?.(fitted[0].k > 0);
      if (k > 0) {
        w.scene.traverse((m) => {
          const mt = (m as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
          if (
            mt &&
            !Array.isArray(mt) &&
            mt.isMeshStandardMaterial &&
            (mt.metalness > 0.2 || mt.roughness < 0.25)
          ) {
            mt.envMap = env.texture;
            mt.envMapIntensity = mt.metalness > 0.2 ? 0.7 : 0.25;
          }
          const l = m as THREE.DirectionalLight;
          if (l.isDirectionalLight && l.castShadow) {
            l.shadow.autoUpdate = false;
            l.shadow.needsUpdate = true;
            suns[k] = l;
          }
        });
      }
    }
    return w;
  };
  const cam = new THREE.PerspectiveCamera(32, 1, 0.5, 90),
    A = new THREE.Matrix4();
  cam.up.set(0, 1, 0);
  let W = 1,
    H = 1,
    portrait = false,
    base = 1;
  const fitted: { x: number; y: number; k: number; x0: number; x1: number; y0: number; y1: number }[] = [],
    cards = Array.from(o.stage.querySelectorAll<HTMLElement>("[data-card]"));
  const tl = createScrollTimeline({ lambda: 6 }),
    gov = createDprGovernor(
      (d) => {
        renderer.setPixelRatio(d);
        renderer.setSize(W, H, false);
      },
      soft ? { max: 0.8, min: 0.55 } : { max: 1.75 },
    );
  const size = () => {
    const w0 = o.stage.clientWidth,
      h0 = o.stage.clientHeight;
    if (w0 === W && h0 === H && fitted.length === 9) return;
    const same = w0 === W && h0 === H;
    W = w0;
    H = h0;
    portrait = matchMedia(TOWER).matches;
    const low = !portrait && matchMedia(LOW).matches;
    base = clamp(W / H / 1.6, 0.72, 1.02);
    fitted.length = 0;
    if (portrait || low)
      cards.forEach((c, i) => {
        const floor = low ? (o.stage.querySelector("nav") as HTMLElement).offsetHeight : H; // above a phone's toolbar
        const open = c.hasAttribute("data-open");
        if (open) c.removeAttribute("data-open");
        const left = c.dataset.side === "l",
          x0 = low ? (left ? c.offsetLeft + c.offsetWidth + 4 : 70) : 6,
          x1 = low && !left ? c.offsetLeft - 4 : W - 6,
          y0 = low ? 6 : 58,
          y1 = low ? floor - (left ? 60 : 6) : c.offsetTop - 6;
        if (open) c.setAttribute("data-open", "");
        fitted.push({
          x: (x0 + x1) / W - 1,
          y: 1 - (y0 + y1) / H,
          k: Math.min((x1 - x0) / NEED[i][0], (y1 - y0) / NEED[i][1]) * (6.31 / H),
          x0,
          x1,
          y0,
          y1,
        });
      });
    else cards.forEach(() => fitted.push({ x: 0, y: 0, k: 0, x0: 72, x1: W, y0: 0, y1: H }));
    worlds.forEach((w) => w?.layout?.(portrait || low));
    if (!same) renderer.setSize(W, H, false);
  };
  size();
  window.addEventListener("resize", size);
  let depth = depthAt(tl.progress),
    shown = Math.round(depth),
    px = 0,
    py = 0,
    mx = 0,
    my = 0,
    warm = 0,
    time = 0,
    tick2 = 0;
  const seen = new Set<number>();
  const fit = (i: number) => fitted[i].k > 0,
    ox = (i: number) => (fit(i) ? fitted[i].x : OFF[i][0]),
    oy = (i: number) => (fit(i) ? fitted[i].y : OFF[i][1]);
  /** Screen transform of layer i at the current depth: scale and centre in clip space. */
  const layer = (i: number) => {
    const b = Math.min(LAST, Math.max(0, Math.floor(depth))),
      rel = depth - b,
      s = Math.pow(10, depth - i),
      e = 1 - smooth(rel / 0.75),
      cx = ox(b) * e,
      cy = oy(b) * e;
    if (i <= b) return { s, cx, cy };
    const n = b + 1 <= LAST ? b + 1 : b;
    const s1 = Math.pow(10, depth - n) * smooth((rel - 0.05) / 0.5);
    return { s, cx: cx + ox(n) * s1, cy: cy + oy(n) * s1 };
  };
  const setCam = (i: number, L: { s: number; cx: number; cy: number }) => {
    const w = get(i),
      rel = depth - i,
      a = Math.abs(rel),
      k = 1 - smooth(a / 0.8),
      tilt = w.tilt * k + (ctx.reduced ? 0 : py * 0.07 * k),
      yaw = w.yaw * k + (ctx.reduced ? 0 : px * 0.1 * k) + rel * 0.12;
    cam.aspect = W / H;
    cam.position.set(
      Math.sin(yaw) * Math.cos(tilt) * w.dist,
      -Math.sin(tilt) * w.dist,
      Math.cos(yaw) * Math.cos(tilt) * w.dist,
    );
    const roll = ctx.reduced ? 0 : rel * 0.42 * smooth(a / 0.6);
    cam.up.set(Math.sin(roll), Math.cos(roll), 0);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    cam.updateProjectionMatrix();
    const S = L.s * (fit(i) ? fitted[i].k : base);
    A.set(S, 0, 0, L.cx, 0, S, 0, L.cy, 0, 0, 1, 0, 0, 0, 0, 1);
    cam.projectionMatrix.premultiply(A);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    return w;
  };
  const v = new THREE.Vector3(),
    tagIds = Object.keys(o.tagEls),
    tagW: Record<string, number> = {},
    tagD: Record<string, number> = {},
    laid: number[][] = [],
    win = { x0: 0, y0: 0, x1: 0, y1: 0 };
  /** Labels never sit on the window to the next world: right of the pin, else left of it, else just above or below the window. */
  const putTag = (id: string, x: number, y: number) => {
    const el = o.tagEls[id],
      w = (tagW[id] ||= (el.firstElementChild as HTMLElement).offsetWidth),
      area = fitted[shown],
      left = area.x0,
      right = area.x1,
      hit = (a: number, c: number) =>
        c > win.x0 - 14 && a < win.x1 + 14 && y + 18 > win.y0 - 14 && y - 18 < win.y1 + 14;
    let side = "",
      X = x,
      Y = y;
    if (hit(x + 12, x + 14 + w) || x + 22 + w > right) {
      side = "flip";
      if (hit(x - 16 - w, x - 14) || x - 20 - w < left) {
        side = "mid";
        Y = y < (win.y0 + win.y1) / 2 ? win.y0 - 34 : win.y1 + 34;
        X = clamp(x, left + w / 2, right - 8 - w / 2);
      }
    }
    if (portrait) Y = clamp(Y, area.y0 + 32, area.y1 - 20);
    // two labels never share a spot: the later one steps aside, softly
    const l0 = side === "flip" ? X - 16 - w : side === "mid" ? X - w / 2 : X + 14;
    let off = 0;
    for (let k = 0; k < 2; k++)
      for (const q of laid) {
        const gap = Y + off - q[1];
        if (l0 < q[0] + q[2] + 4 && l0 + w > q[0] - 4 && Math.abs(gap) < 34)
          off += (gap < 0 ? -34 : 34) - gap;
      }
    laid.push([l0, Y + off, w]);
    tagD[id] = (tagD[id] ?? off) + (off - (tagD[id] ?? off)) * 0.16;
    Y += tagD[id];
    if (el.dataset.place !== side) el.dataset.place = side;
    el.style.transform = `translate(${X}px,${Y}px)`;
  };
  const frame = (dt: number) => {
    time += dt;
    if (warm >= 8) gov.sample(dt); // building the other worlds is not a slow graphics chip
    tl.update(dt);
    mx = damp(mx, px, 5, dt);
    my = damp(my, py, 5, dt);
    let d = depthAt(tl.progress);
    if (ctx.reduced) {
      d = Math.round(d);
      if (d !== shown) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
    }
    depth = d;
    const b = Math.min(LAST, Math.floor(depth + 1e-6)),
      near = Math.round(depth);
    if (near !== shown) {
      shown = near;
      ctx.sfx.tick();
      if (near % 8 === 0 && near) ctx.sfx.ping(660);
    }
    // before anything is drawn, so that a scene that fails never takes the text with it
    const e0 = EXP[Math.min(LAST, b)],
      e1 = EXP[Math.min(LAST, b + 1)];
    o.onFrame({ depth, stop: near, progress: tl.progress, metres: Math.pow(10, lerp(e0, e1, depth - b)) });
    const spx = px,
      spy = py;
    px = mx;
    py = my;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, W, H);
    tick2++;
    let fi = 0,
      hid = false;
    const R = Math.max(W, H) * 0.5 * 1.12,
      halfOf = (i: number, s: number) =>
        R *
        s *
        (fit(i) ? 0.76 + 0.24 * smooth((depth - i + 1) / 0.5) : 1) *
        (1 + 0.6 * smooth((depth - i + 0.35) / 0.35));
    win.x0 = win.x1 = win.y0 = win.y1 = -999;
    if (b < LAST) {
      const L = layer(b + 1),
        q = halfOf(b + 1, L.s),
        X = L.cx * W * 0.5,
        Y = L.cy * H * 0.5;
      win.x0 = W / 2 + X - q;
      win.x1 = W / 2 + X + q;
      win.y0 = H / 2 - Y - q;
      win.y1 = H / 2 - Y + q;
      hid = q - Math.abs(X) > W / 2 + 14 && q - Math.abs(Y) > H / 2 + 14;
      if (near !== b) win.x0 = win.x1 = win.y0 = win.y1 = -999;
    }
    for (let i = b; i <= Math.min(LAST, b + 2); i++) {
      const L = layer(i),
        rel = depth - i,
        grow = i === b + 1 ? 1 : i === b + 2 ? smooth((depth - b - 0.55) / 0.45) : 1,
        half = halfOf(i, L.s) * grow;
      if (i > b) {
        const X = (L.cx * 0.5 + 0.5) * W,
          Y = (L.cy * 0.5 + 0.5) * H,
          f = o.frames[i % 2];
        if (half < 5) {
          f.style.opacity = "0";
          fi |= 1 << (i % 2);
          continue;
        }
        const x0 = Math.max(0, Math.round(X - half)),
          y0 = Math.max(0, Math.round(Y - half)),
          x1 = Math.min(W, Math.round(X + half)),
          y1 = Math.min(H, Math.round(Y + half));
        if (x1 <= x0 || y1 <= y0) continue;
        renderer.setScissorTest(true);
        renderer.setScissor(x0, y0, x1 - x0, y1 - y0);
        f.style.opacity = "1";
        f.style.width = f.style.height = `${half * 2}px`;
        f.style.transform = `translate(${X - half}px,${H - Y - half}px)`;
        fi |= 1 << (i % 2);
      }
      const w = get(i);
      if (i === near || !soft || tick2 % 6 === i % 6 || !seen.has(i)) {
        seen.add(i);
        w.update(dt, ctx.reduced ? 2 : time, rel);
      }
      setCam(i, L);
      // once the next frame covers the screen there is nothing left of this one to draw
      if (i === b && hid) continue;
      const sun = suns[i % 8];
      if (sun && i === near && !soft && tick2 % 2 === 0) sun.shadow.needsUpdate = true;
      renderer.render(w.scene, cam);
      if (i === near && Math.abs(rel) < 0.3)
        for (const id of ((laid.length = 0), tagIds)) {
          const t = w.tags?.find((q) => q.id === id),
            el = o.tagEls[id];
          if (t && t.show) {
            v.copy(t.pos).project(cam);
            putTag(id, (v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H);
            el.style.opacity = "1";
            el.style.visibility = "visible";
          } else {
            el.style.opacity = "0";
            el.style.visibility = "hidden";
          }
        }
    }
    renderer.setScissorTest(false);
    for (let k = 0; k < 2; k++) if (!(fi & (1 << k))) o.frames[k].style.opacity = "0";
    px = spx;
    py = spy;
  };
  // pointer
  const ray = new THREE.Raycaster(),
    nd = new THREE.Vector2();
  let down = false,
    lx = 0,
    ly = 0,
    sx = 0,
    sy = 0,
    moved = 0,
    hv = 0;
  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    nd.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const i = Math.round(depth);
    if (Math.abs(depth - i) > 0.2) return null;
    const a = px,
      b = py;
    px = mx;
    py = my;
    setCam(i, layer(i));
    px = a;
    py = b;
    ray.setFromCamera(nd, cam);
    return get(i);
  };
  const pd = (e: PointerEvent) => {
    if (!e.isPrimary || e.button || e.ctrlKey) return;
    const w = aim(e);
    if (!w?.down) return;
    lx = sx = e.clientX;
    ly = sy = e.clientY;
    moved = 0;
    if (w.down(ray)) {
      down = true;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* gone */
      }
      canvas.style.cursor = "grabbing";
    }
  };
  const pmv = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    px = (e.clientX / W) * 2 - 1;
    py = (e.clientY / H) * 2 - 1;
    if (down) {
      const w = aim(e),
        dx = e.clientX - lx,
        dy = e.clientY - ly;
      moved = Math.max(
        moved,
        Math.hypot(e.clientX - sx, e.clientY - sy) * (e.pointerType === "touch" ? 0.5 : 1),
      );
      lx = e.clientX;
      ly = e.clientY;
      w?.move?.(ray, dx, dy);
      return;
    }
    if (e.pointerType === "touch" || e.target !== canvas || performance.now() - hv < 40) return;
    hv = performance.now();
    canvas.style.cursor = aim(e)?.hover?.(ray) ?? "default";
  };
  const pu = (e: PointerEvent) => {
    if (!down || !e.isPrimary) return;
    down = false;
    canvas.style.cursor = "grab";
    worlds.forEach((w) => w?.up?.(moved));
  };
  const pc = (e: PointerEvent) => {
    if (e.isPrimary) moved = 1e9;
    pu(e);
  }; // the browser took the finger over to scroll: never a tap
  canvas.addEventListener("pointerdown", pd);
  window.addEventListener("pointermove", pmv, { passive: true });
  window.addEventListener("pointerup", pu);
  window.addEventListener("pointercancel", pc);
  // the world on screen and the next one are compiled before anything moves, the rest while the visitor looks around
  let stop = () => {},
    idle = 0,
    gone = false;
  const first = Math.min(LAST, Math.floor(depth + 1e-6));
  const snap = () => {
    tl.update(10);
    shown = Math.round(depthAt(tl.progress));
  };
  const ready = Promise.all(
    [first, Math.min(LAST, first + 1)].map((i) => warmUp(renderer, get(i).scene, cam)),
  ).then(() => {
    if (gone) return;
    snap();
    stop = startLoop(frame);
    idle = window.setInterval(() => {
      while (warm < 8 && worlds[warm]) warm++;
      if (warm >= 8) return clearInterval(idle);
      const i = warm++;
      renderer.compile(get(i).scene, cam);
    }, 350);
  });
  return {
    ready,
    snap,
    goTo: (s) => tl.goTo(HOLD(s)),
    select: (s, id) => get(s).select?.(id),
    probe: (s) => {
      const w = setCam(s, layer(s));
      return (w.probe?.() ?? []).map((q) => {
        v.copy(q.p).project(cam);
        return { id: q.id, x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H, s: q.s };
      });
    },
    dispose() {
      gone = true;
      stop();
      clearInterval(idle);
      window.removeEventListener("resize", size);
      canvas.removeEventListener("pointerdown", pd);
      window.removeEventListener("pointermove", pmv);
      window.removeEventListener("pointerup", pu);
      window.removeEventListener("pointercancel", pc);
      for (const w of worlds)
        w?.scene.traverse((m) => {
          const q = m as THREE.Mesh;
          q.geometry?.dispose();
          for (const mt of ([] as THREE.Material[]).concat(q.material ?? [])) {
            for (const x of Object.values(mt)) if (x instanceof THREE.Texture) x.dispose();
            mt.dispose();
          }
        });
      env.dispose();
      renderer.dispose();
    },
  };
}
