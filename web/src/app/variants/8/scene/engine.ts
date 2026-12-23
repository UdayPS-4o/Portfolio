import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span } from "../../_shared/kit";
import type { createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { C, D, PALETTE, R, V, createKit, woodTexture } from "./lib";
import { Z, buildRails, createTrack } from "./track";
import { buildTrackside } from "./trackside";
import { builders, type Hit, type Pick, type Sfx, type Station } from "./stations";

export const HOLD = 0.32;
const N = 12;
type Cam = {
  at: [number, number, number];
  az: number;
  el: number;
  d: number;
  w: number;
  h: number;
  /** upright phones: height of its middle, size to fit, room kept free at the top (px) */ p?: {
    y?: number;
    w?: number;
    h?: number;
    top?: number;
  };
};
/** Where the camera rests at each contraption (w/h = the size it must fit). */
const CAMS: Cam[] = [
  { at: [-1.7, 3.5, 1], az: -0.24, el: 0.2, d: 24, w: 18.5, h: 9.5, p: { w: 17.4 } },
  { at: [0, 5.6, 0], az: 0.35, el: 0.72, d: 25, w: 14, h: 11, p: { top: 34 } },
  { at: [1, 3.6, 0], az: -0.5, el: 0.36, d: 25, w: 18, h: 11 },
  { at: [0.4, 4.4, 0], az: 0.42, el: 0.5, d: 25, w: 17, h: 11, p: { y: 5 } },
  { at: [0, 3.5, 0.5], az: -0.3, el: 0.14, d: 23, w: 16, h: 10 },
  { at: [0.8, 5, 0], az: 0.36, el: 0.1, d: 25, w: 16, h: 12 },
  { at: [0, 5.2, 0], az: -0.34, el: 0.08, d: 24, w: 15, h: 12, p: { y: 6.7, h: 14.6 } },
  { at: [0, 3.8, 0.5], az: 0.3, el: 0.62, d: 26, w: 18, h: 11, p: { y: 4.1, w: 18.6, top: 30 } },
  { at: [0, 5.2, -1], az: -0.24, el: 0.12, d: 25, w: 13, h: 13 },
  { at: [0.8, 4.3, 0], az: 0.3, el: 0.22, d: 23, w: 15.6, h: 10 },
  { at: [0, 7.9, 0], az: -0.1, el: 0.04, d: 29, w: 18.8, h: 15 },
  { at: [0.4, 6.8, 0], az: 0.2, el: 0.1, d: 29, w: 16, h: 14, p: { y: 6.7, w: 14.6, h: 13, top: 12 } },
];
/** How the camera follows the marble on each stretch: metres behind (negative = ahead, looking back), above, beside. */
const CHASE: [number, number, number][] = [
  [9.5, 4.2, 6.5],
  [10, 2.6, 5],
  [9.5, 4.2, 6.5],
  [-9.5, 3, 5.5],
  [9.5, 4.2, 6.5],
  [9.5, 4.2, 6.5],
  [9.5, 4.2, 6.5],
  [8.5, 1.9, 4.6],
  [-10, 3.4, 5],
  [9.5, 4.2, 6.5],
  [10.5, 2.4, 5],
];
const TERRACE = [
  "#e2b77c",
  "#a3c2b4",
  "#ecd2a0",
  "#eeb85c",
  "#b3cdc0",
  "#dcb27a",
  "#5f86cf",
  "#e9c890",
  "#e2694f",
  "#a9c6b9",
  "#e8cd9c",
  "#f1bf46",
];

export function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    fonts: [string, string];
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    /** where the signs hang: top edge of each on upright screens (px), and how much of the width they take beside the picture (0..1) */ free: {
      top: number[];
      side: number;
    };
    launch: () => void;
    say: (s: string) => void;
    onCursor: (c: string) => void;
  },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.67;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#d3e6da");
  const fog = new THREE.Fog("#d3e6da", 40, 120);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 260);
  const kit = createKit(o.fonts[0], o.fonts[1]),
    track = createTrack();

  /* a bright toy-shop room for reflections */
  const env = createReflections(
    renderer,
    (pmrem) => {
      const room = new THREE.Scene(),
        bm = (c: string, i = 1) =>
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) });
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(40, 24, 40),
        new THREE.MeshBasicMaterial({ color: "#7f9488", side: THREE.BackSide }),
      );
      room.add(wall);
      const put = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        room.add(b);
      };
      put(40, 0.5, 40, 0, -11, 0, bm("#c89c66"));
      put(16, 0.5, 12, 0, 11.6, 0, bm("#ffffff", 2.6));
      for (const x of [-11, 0, 11]) put(6, 11, 0.5, x, 2, 19.5, bm("#fffaf0", 4));
      put(3, 7, 3, -14, -7, -12, bm(C.tomato, 1.2));
      put(4, 4, 4, 13, -8, -10, bm(C.cobalt, 1.2));
      put(3, 9, 3, 16, -6, 6, bm(C.sun, 1.2));
      return pmrem.fromScene(room, 0.03);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight("#ffedcb", 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
  scene.add(sun, sun.target, new THREE.HemisphereLight("#eef7ff", "#c98f5a", 0.4));

  /* terraces: the room is one giant staircase of painted blocks */
  const grain = woodTexture("#ffffff", "#8f8274", 21);
  grain.repeat.set(0.06, 0.06);
  const world = new THREE.Group();
  scene.add(world);
  TERRACE.forEach((c, i) => {
    const x0 = i ? -D / 2 : -70,
      x1 = i < 11 ? D / 2 : 70,
      g = new THREE.BoxGeometry(x1 - x0, 70, 66);
    const p = g.attributes.position,
      n = g.attributes.normal,
      uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) {
      const ny = Math.abs(n.getY(k)) > 0.5,
        nx = Math.abs(n.getX(k)) > 0.5;
      uv.setXY(k, nx ? p.getZ(k) : p.getX(k), ny ? p.getZ(k) : p.getY(k));
    }
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, map: grain, roughness: 0.72 }));
    m.position.set(i * D + (x0 + x1) / 2, track.T[i] - 35, 13);
    m.receiveShadow = true;
    world.add(m);
    const lip = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 0.02, 0.5, 0.3), kit.mats.birch);
    lip.position.set(i * D + (x0 + x1) / 2, track.T[i] + 0.25, -19.6);
    world.add(lip);
  });
  const wallT = kit.canvas(512, 512, (g) => {
    g.fillStyle = "#cfe0d6";
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#c0d5c9";
    for (let k = 0; k < 4; k++) g.fillRect(k * 128, 0, 64, 512);
    g.fillStyle = "#f3efdc";
    for (let a = 0; a < 8; a++)
      for (let b = 0; b < 8; b++) {
        g.beginPath();
        g.arc(a * 64 + 32, b * 64 + (a % 2) * 32 + 16, 5, 0, 7);
        g.fill();
      }
  });
  wallT.wrapS = wallT.wrapT = THREE.RepeatWrapping;
  wallT.repeat.set(36, 15);
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 220),
    new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.95 }),
  );
  wall.position.set(165, -20, -20);
  wall.receiveShadow = true;
  world.add(wall);

  /* props: windows of light on the wall, bunting, toys on every terrace */
  {
    const r = rng(77),
      m4 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      col = new THREE.Color();
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(3.4, 0);
    sh.lineTo(5.4, 6);
    sh.lineTo(2, 6);
    sh.closePath();
    const lit = new THREE.MeshBasicMaterial({
      color: "#fff6d8",
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      toneMapped: false,
    });
    for (let i = 0; i < 12; i++)
      for (let k = 0; k < 4; k++) {
        const w = new THREE.Mesh(new THREE.ShapeGeometry(sh), lit);
        w.position.set(
          i * D + 2 + (k % 2) * 4 + (k > 1 ? 2.2 : 0),
          track.T[i] + 7 + (k > 1 ? 6.6 : 0),
          -19.9,
        );
        world.add(w);
      }
    const tri = new THREE.Shape();
    tri.moveTo(-0.75, 0);
    tri.lineTo(0.75, 0);
    tri.lineTo(0, -1.7);
    tri.closePath();
    const bn = new THREE.InstancedMesh(
      new THREE.ShapeGeometry(tri),
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }),
      12 * 15,
    );
    let c = 0;
    for (let i = 0; i < 12; i++) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k < 15; k++) {
        const f = k / 14,
          x = i * D - 14 + f * 28,
          y = track.T[i] + 15.5 - Math.sin(f * Math.PI) * 3 - (1 - Math.abs(f * 2 - 1)) * 0.4;
        pts.push(V(x, y, -19.1));
        m4.makeTranslation(x, y, -19.1);
        bn.setMatrixAt(c, m4);
        bn.setColorAt(c++, col.set(PALETTE[k % 5]));
      }
      const s = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.05, 5),
        kit.mats.cream,
      );
      world.add(s);
    }
    bn.frustumCulled = false;
    bn.castShadow = true;
    world.add(bn);
    const mk = (
      g: THREE.BufferGeometry,
      n: number,
      f: (k: number, x: number, z: number, y: number) => void,
    ) => {
      const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.42 }), n);
      im.castShadow = im.receiveShadow = true;
      im.frustumCulled = false;
      for (let k = 0; k < n; k++) {
        const i = k % 12,
          rear = r() < 0.72,
          x = i * D + (r() - 0.5) * 26,
          z = rear ? -9.5 - r() * 7.5 : 12 + r() * 5;
        f(k, x, z, track.T[i]);
        if (!rear) {
          const e5 = m4.elements;
          for (let j = 0; j < 11; j++) e5[j] *= 0.45;
          e5[13] = track.T[i] + (e5[13] - track.T[i]) * 0.45;
        } // keep the space around the seesaws and in front of every sign clear
        if ((i === 9 && Math.abs(x - i * D) < 11) || (!rear && (i === 4 || i === 9))) m4.makeScale(0, 0, 0);
        im.setMatrixAt(k, m4);
        im.setColorAt(k, col.set(PALETTE[Math.floor(r() * 5)]));
      }
      world.add(im);
    };
    mk(new THREE.BoxGeometry(1, 1, 1), 84, (_k, x, z, y) => {
      const s = 1 + r() * 2.2,
        h = z > 0 ? 1.1 : s * (0.7 + r());
      q.setFromEuler(e.set(0, r() * 1.4, 0));
      m4.compose(V(x, y + h / 2, z), q, V(s, h, z > 0 ? 1.1 : s));
    });
    mk(new THREE.SphereGeometry(1, 22, 16), 40, (_k, x, z, y) => {
      const s = 0.45 + r() * 0.75;
      m4.compose(V(x, y + s, z), q.identity(), V(s, s, s));
    });
    mk(new THREE.ConeGeometry(1, 2, 28), 30, (_k, x, z, y) => {
      const s = 0.6 + r() * 1;
      m4.compose(V(x, y + s, z), q.identity(), V(s, s, s));
    });
    mk(new THREE.CylinderGeometry(1, 1, 1, 28), 30, (_k, x, z, y) => {
      const s = 0.7 + r() * 0.9,
        h = 1 + r() * 2.4;
      m4.compose(V(x, y + h / 2, z), q.identity(), V(s, h, s));
    });
  }
  scene.add(buildRails(track, kit.mats.rail, kit.mats.oak, kit.mats.birch));
  const trackside = buildTrackside(track, kit);
  scene.add(trackside.g);

  /* the marble: a tomato and cream swirl, so you can see it roll */
  const swirl = kit.canvas(512, 256, (g) => {
    g.fillStyle = C.tomato;
    g.fillRect(0, 0, 512, 256);
    for (let k = 0; k < 4; k++) {
      g.strokeStyle = k % 2 ? C.sun : C.cream;
      g.lineWidth = k % 2 ? 14 : 34;
      g.beginPath();
      for (let y = 0; y <= 256; y += 8) g.lineTo(k * 128 + 64 + Math.sin(y / 40) * 46, y);
      g.stroke();
    }
  });
  const marble = new THREE.Mesh(
    new THREE.SphereGeometry(R, 40, 28),
    new THREE.MeshPhysicalMaterial({ map: swirl, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
  );
  marble.castShadow = true;
  scene.add(marble);

  /* confetti-coloured balls shared by every celebration */
  const MB = 220,
    bits = Array.from({ length: MB }, () => ({ p: V(), v: V(), life: 0, s: 1 })),
    bm = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.17, 12, 9),
      new THREE.MeshStandardMaterial({ roughness: 0.25 }),
      MB,
    );
  bm.frustumCulled = false;
  bm.castShadow = true;
  {
    const c = new THREE.Color();
    for (let k = 0; k < MB; k++) bm.setColorAt(k, c.set(PALETTE[k % 5]));
  }
  scene.add(bm);
  let bi = 0;
  const burst = (p: THREE.Vector3, n: number, power = 1) => {
    if (o.reduced) return;
    for (let k = 0; k < n; k++) {
      const b = bits[bi++ % MB];
      b.p.copy(p);
      b.v.set((Math.random() - 0.5) * 9, 6 + Math.random() * 9, Math.random() * 6 - 1).multiplyScalar(power);
      b.life = 2.6;
      b.s = 0.6 + Math.random();
    }
    sfx.pop();
  };

  const S = o.sound,
    scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
  const sfx: Sfx = {
    knock: (f = 300, g = 0.22) => {
      S.tone(f, { dur: 0.09, type: "triangle", gain: g, to: f * 0.6 });
      S.noise({ dur: 0.04, freq: f * 4, q: 2, gain: g * 0.5 });
    },
    note: (i) => {
      S.tone(scale[i], { dur: 0.7, gain: 0.26 });
      S.tone(scale[i] * 3.01, { dur: 0.18, gain: 0.07 });
    },
    bell: () =>
      [1, 2.01, 2.76, 5.4].forEach((m, k) => S.tone(392 * m, { dur: 2.4 / (k + 1), gain: 0.22 / (k + 1) })),
    tick: () => S.noise({ dur: 0.025, freq: 3200, q: 4, gain: 0.25 }),
    thud: () => {
      S.tone(130, { dur: 0.16, gain: 0.35, to: 55 });
      S.noise({ dur: 0.06, freq: 420, gain: 0.25 });
    },
    pop: () => S.tone(340, { dur: 0.12, gain: 0.2, to: 920 }),
  };
  const picks: (Pick & { i: number })[] = [];
  const st: Station[] = builders.map((b, i) => {
    const s = b({ kit, sfx, burst, calm: o.reduced, launch: o.launch, say: o.say });
    s.g.position.set(i * D, track.T[i], Z[i]);
    scene.add(s.g);
    s.picks.forEach((p) => picks.push({ ...p, i }));
    return s;
  });

  // tap the marble itself, at a stop or on the way, and it hops off the rail
  let hop = 0,
    hopV = 0,
    twirl = 0;
  picks.push({
    i: -1,
    obj: marble,
    cursor: "pointer",
    down: () => {
      hopV = 11;
      twirl = 9;
      sfx.pop();
      burst(marble.position, 10, 0.6);
    },
  });

  /* ------------------------------------------------------------ pointer --- */
  const ray = new THREE.Raycaster(),
    m2 = new THREE.Vector2(),
    look = { x: 0, y: 0, tx: 0, ty: 0 };
  let near = 0,
    held: Pick | null = null,
    hov: Pick | null = null,
    lx = 0,
    ly = 0,
    moved = 0,
    px = -1,
    py = -1,
    dirty = false;
  const cast = (x: number, y: number): [Pick, Hit] | null => {
    const r = canvas.getBoundingClientRect();
    m2.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m2, camera);
    const c = picks.filter((p) => p.i === near || p.i < 0),
      h = ray.intersectObjects(
        c.map((p) => p.obj),
        true,
      )[0];
    if (!h) return null;
    for (let n: THREE.Object3D | null = h.object; n; n = n.parent) {
      const p = c.find((k) => k.obj === n);
      if (p) return [p, { point: h.point, object: h.object }];
    }
    return null;
  };
  /** Forgiving aim: a near miss on a thin part still counts. */
  const hit = (x: number, y: number, slack = 0) => {
    let h = cast(x, y);
    for (let k = 0; !h && slack && k < 8; k++)
      h = cast(x + Math.cos(k * 0.7854) * slack, y + Math.sin(k * 0.7854) * slack);
    return h;
  };
  /* A finger may be starting a scroll: parts that only react to a tap wait until it lifts without moving. */
  let tap: Hit | null = null,
    sweep = false;
  let pid = -1; // the finger or mouse that holds a part; every other one is ignored
  const down = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && e.button) return;
    if (held) {
      if (!e.isPrimary) return;
      release(true);
    }
    const h = hit(e.clientX, e.clientY, e.pointerType === "touch" ? 16 : 7);
    if (!h) return;
    held = h[0];
    pid = e.pointerId;
    tap = null;
    if (e.pointerType === "touch" && !held.drag) {
      tap = h[1];
      lx = e.clientX;
      ly = e.clientY;
      moved = 0;
      return;
    }
    lx = e.clientX;
    ly = e.clientY;
    moved = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic */
    }
    held.down?.(h[1]);
    o.onCursor("grabbing");
  };
  const move = (e: PointerEvent) => {
    if (held && e.pointerId !== pid) return;
    if (held && e.pointerType === "mouse" && !e.buttons) release(true);
    look.tx = (e.clientX / innerWidth) * 2 - 1;
    look.ty = (e.clientY / innerHeight) * 2 - 1;
    px = e.clientX;
    py = e.clientY;
    dirty = e.pointerType === "mouse";
    if (held) {
      const dx = e.clientX - lx,
        dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (held.hover) {
        sweep = true;
        if (moved > 10) tap = null;
      }
      held.drag?.(dx, dy, 0);
    }
  };
  const release = (cancelled: boolean) => {
    if (!held) return;
    if (tap && !cancelled && moved < 12) held.down?.(tap);
    held.up?.(moved > 6, cancelled);
    held = null;
    tap = null;
    sweep = false;
    o.onCursor("");
  };
  const up = (e: PointerEvent) => {
      if (e.pointerId === pid) release(false);
    },
    cancel = (e: PointerEvent) => {
      if (e.pointerId === pid) release(true);
    };
  canvas.addEventListener("pointerdown", down);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerup", up);
  addEventListener("pointercancel", cancel);

  /* ------------------------------------------------------------- camera --- */
  let W = 1,
    H = 1,
    portrait = false;
  const resize = () => {
    W = canvas.clientWidth || innerWidth;
    H = canvas.clientHeight || innerHeight;
    portrait = W / H < 0.85;
    camera.aspect = W / H;
    renderer.setSize(W, H, false);
  };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      resize();
    },
    { min: 0.6, max: 1.75 },
  );
  addEventListener("resize", resize);
  const pA = V(),
    lA = V(),
    pB = V(),
    lB = V(),
    mp = V(),
    tg = V(),
    up3 = V(),
    ax = V(),
    q4 = new THREE.Quaternion(),
    mm = new THREE.Matrix4(),
    want = V(),
    wantL = V(),
    camP = V(),
    camL = V();
  /** Beside a sign: the part of the width it covers. Wide windows keep one framing, small ones follow the sign. */
  const side = () => (o.free.side < 0.37 ? 0.34 : Math.min(0.6, o.free.side));
  const rest = (i: number, drift: number, P: THREE.Vector3, L: THREE.Vector3) => {
    const c = CAMS[i],
      az = c.az + drift * 0.16 + (o.reduced ? 0 : look.x * 0.07),
      el = clamp(c.el - (o.reduced ? 0 : look.y * 0.035), 0.02, 1.2);
    const tan = Math.tan((camera.fov * Math.PI) / 360),
      fw = portrait ? 0.97 : (1 - side()) * 0.91,
      fh = portrait ? room[i] : 0.84,
      pf = portrait ? c.p : undefined;
    const d = Math.max((pf?.w ?? c.w) / (2 * tan * camera.aspect * fw), (pf?.h ?? c.h) / (2 * tan * fh)) + 2;
    L.set(i * D + c.at[0], track.T[i] + (pf?.y ?? c.at[1]), Z[i] + c.at[2]);
    P.set(
      L.x + Math.sin(az) * Math.cos(el) * d,
      L.y + Math.sin(el) * d,
      L.z + Math.cos(az) * Math.cos(el) * d,
    );
  };
  /* upright screens: every contraption is fitted between the top edge and its own sign, so it follows the real height of both */
  const room = CAMS.map(() => 0.46),
    lift = CAMS.map(() => 0.235);
  let fitted = false;
  const fit = (dt: number) => {
    if (!portrait) {
      fitted = false;
      return;
    }
    for (let k = 0; k < N; k++) {
      const a = CAMS[k].p?.top ?? 16,
        b = Math.max(a + 90, o.free.top[k] - 10),
        r = (b - a) / H,
        l = 0.5 - (a + b) / 2 / H;
      room[k] = fitted ? damp(room[k], r, 9, dt) : r;
      lift[k] = fitted ? damp(lift[k], l, 9, dt) : l;
    }
    fitted = true;
  };
  let last = -1,
    first = true,
    sx = 0,
    hum: { o: OscillatorNode; g: GainNode } | null = null,
    vel = 0;
  const arc = (step: number) => {
    const i = Math.min(N - 1, Math.round(step)),
      l = step - i;
    const a = i ? i - HOLD : 0,
      b = i < N - 1 ? i + HOLD : N - 1;
    if (Math.abs(l) <= HOLD) return lerp(track.a[i], track.b[i], span(step, a, b));
    return l > 0
      ? lerp(track.b[i], track.a[i + 1], span(step, i + HOLD, i + 1 - HOLD))
      : lerp(track.b[i - 1], track.a[i], span(step, i - 1 + HOLD, i - HOLD));
  };

  function frame(raw: number, dt: number, t: number) {
    gov.sample(dt); // first, because a new resolution empties the canvas
    const step = o.reduced ? Math.round(raw) + 0.0 : raw,
      i = Math.min(N - 1, Math.round(step));
    near = i;
    const s = arc(o.reduced ? (i === 0 ? 0 : i === 11 ? 11 : i) : step),
      ds = last < 0 ? 0 : s - last;
    last = s;
    vel = damp(vel, Math.abs(ds) / Math.max(dt, 0.008), 8, dt);
    track.point(s, mp);
    track.tangent(s, tg);
    track.upAt(s, up3);
    marble.position.copy(mp);
    ax.crossVectors(up3, tg).normalize();
    marble.quaternion.premultiply(q4.setFromAxisAngle(ax, ds / R));
    // the marble hands over to fifty small ones inside the ticketing board
    const q7 = span(step, 7 - HOLD, 7 + HOLD);
    marble.scale.setScalar(
      step > 6.5 && step < 7.5
        ? Math.max(0.001, 1 - smooth(span(q7, 0.02, 0.07)) + smooth(span(q7, 0.88, 0.95)))
        : 1,
    );
    trackside.update(s, sfx);
    if (hopV || hop) {
      hopV -= 32 * dt;
      hop += hopV * dt;
      if (hop <= 0) {
        hop = 0;
        hopV = hopV < -5 ? -hopV * 0.38 : 0;
        sfx.knock(260, 0.18);
      }
      marble.position.addScaledVector(up3, hop);
      marble.quaternion.premultiply(q4.setFromAxisAngle(ax, twirl * dt * (hop ? 1 : 0)));
    }
    st.forEach((k, j) => {
      const vis = Math.abs(step - j) < 1.35;
      k.g.visible = vis;
      if (vis)
        k.update(
          span(step, j ? j - HOLD : 0, j < 11 ? j + HOLD : 11),
          dt,
          o.reduced ? 0 : t,
          Math.abs(step - j) < 0.6,
        );
    });
    if ((bm.visible = bits.some((b) => b.life > 0))) {
      for (let k = 0; k < MB; k++) {
        const b = bits[k];
        if (b.life > 0) {
          b.life -= dt;
          b.v.y -= 15 * dt;
          b.p.addScaledVector(b.v, dt);
          const fl = track.T[clamp(Math.round(b.p.x / D), 0, 11)] + 0.17;
          if (b.p.y < fl) {
            b.p.y = fl;
            b.v.y = Math.abs(b.v.y) * 0.5;
            b.v.x *= 0.8;
            b.v.z *= 0.8;
          }
        }
        const z = Math.max(0.0001, Math.min(1, b.life * 1.6) * b.s);
        mm.makeScale(z, z, z).setPosition(b.p);
        bm.setMatrixAt(k, mm);
      }
      bm.instanceMatrix.needsUpdate = true;
    }

    look.x = damp(look.x, look.tx, 4, dt);
    look.y = damp(look.y, look.ty, 4, dt);
    fit(dt);
    const i0 = Math.min(N - 2, Math.floor(step)),
      f = step - i0,
      w = smooth(span(f, HOLD * 0.75, 1 - HOLD * 0.75));
    rest(i0, clamp(f / HOLD, 0, 1), pA, lA);
    rest(i0 + 1, clamp((f - 1) / HOLD, -1, 0), pB, lB);
    want.lerpVectors(pA, pB, w);
    wantL.lerpVectors(lA, lB, w);
    // between contraptions, drop in behind the marble and ride the rail
    const ride = o.reduced ? 0 : Math.pow(Math.sin(Math.PI * span(f, HOLD * 0.8, 1 - HOLD * 0.8)), 1.3) * 0.9;
    if (ride > 0) {
      track.tangent(s, tg, 7); // a phone is tall and narrow: stay higher and more in line with the rail, so it runs up the picture
      const [cb, cu, cs] = CHASE[i0],
        kb = portrait ? 1.35 : 1;
      pA.copy(mp).addScaledVector(tg, -cb * kb);
      pA.y = Math.max(pA.y, mp.y) + (portrait ? cu * 1.2 + 2.2 : cu);
      pA.z += portrait ? cs * 0.85 : cs;
      lA.copy(mp).addScaledVector(tg, cb > 0 ? (portrait ? 3 : 5) : portrait ? -2 : -3.5);
      want.lerp(pA, ride);
      wantL.lerp(lA, ride);
    }
    if (first || o.reduced) {
      camP.copy(want);
      camL.copy(wantL);
      first = false;
    } else {
      const l = 1 - Math.exp(-14 * dt);
      camP.lerp(want, l);
      camL.lerp(wantL, l);
    }
    camera.position.copy(camP);
    camera.lookAt(camL);
    const hand = (k: number) => (k % 2 ? -1 : 1),
      tx = lerp(hand(i0), hand(i0 + 1), w) * (1 - ride * 0.7);
    sx = tx;
    if (portrait)
      camera.setViewOffset(W, H, 0, H * lerp(lift[i0], lift[i0 + 1], w) * (1 - ride * 1.05), W, H);
    else camera.setViewOffset(W, H, -sx * W * side() * 0.5, 0, W, H);
    camera.updateProjectionMatrix();
    const dist = camP.distanceTo(camL);
    fog.near = dist * 1.9;
    fog.far = dist * 6;
    sun.target.position.set(Math.round(camL.x * 2) / 2, camL.y - 2, 0);
    sun.position.set(sun.target.position.x - 13, camL.y + 26, 21);
    if (sweep && held) {
      sweep = false;
      const h = hit(px, py),
        p = h?.[0];
      if (p?.hover && (p !== hov || i === 7)) {
        hov = p;
        p.hover(h![1]);
      }
    }
    if (dirty && !held) {
      dirty = false;
      const h = px >= 0 && document.elementFromPoint(px, py) === canvas ? hit(px, py) : null;
      const p = h?.[0] ?? null;
      if (p?.hover && (p !== hov || p.cursor === "pointer")) {
        if (p !== hov || i === 7) p.hover(h![1]);
      }
      if (p !== hov) {
        hov = p;
        o.onCursor(p?.cursor ?? "");
      }
    }
    if (S.on && S.ctx && S.out) {
      if (!hum) {
        const os = S.ctx.createOscillator(),
          g = S.ctx.createGain();
        os.type = "triangle";
        g.gain.value = 0;
        os.connect(g).connect(S.out);
        os.start();
        hum = { o: os, g };
      }
      hum.o.frequency.setTargetAtTime(70 + Math.min(vel, 60) * 3, S.ctx.currentTime, 0.08);
      hum.g.gain.setTargetAtTime(track.onRail(s) ? Math.min(0.12, vel * 0.006) : 0, S.ctx.currentTime, 0.05);
    }
    renderer.render(scene, camera);
  }
  const hush = () => {
    if (document.hidden && hum && S.ctx) hum.g.gain.setTargetAtTime(0, S.ctx.currentTime, 0.03);
  };
  document.addEventListener("visibilitychange", hush);
  /** Where on screen a visitor can actually touch part k of contraption i (null when something hides it). */
  const box3 = new THREE.Box3();
  const find = (i: number, k: number): [number, number] | null => {
    const want = k < 0 ? marble : st[i].picks[k]?.obj;
    if (!want || i !== near) return null;
    box3.setFromObject(want);
    let x0 = 1e4,
      x1 = -1e4,
      y0 = 1e4,
      y1 = -1e4;
    const c = V();
    for (let j = 0; j < 8; j++) {
      c.set(
        j & 1 ? box3.max.x : box3.min.x,
        j & 2 ? box3.max.y : box3.min.y,
        j & 4 ? box3.max.z : box3.min.z,
      ).project(camera);
      const x = (c.x * 0.5 + 0.5) * W,
        y = (0.5 - c.y * 0.5) * H;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    for (const f of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9])
      for (const e of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9]) {
        const x = x0 + (x1 - x0) * e,
          y = y0 + (y1 - y0) * f;
        if (
          x > 4 &&
          y > 4 &&
          x < W - 4 &&
          y < H - 4 &&
          document.elementFromPoint(x, y) === canvas &&
          hit(x, y)?.[0].obj === want
        )
          return [Math.round(x), Math.round(y)];
      }
    return null;
  };
  Object.assign(canvas, {
    machine: {
      find,
      hop: () => hop,
      probe: (i: number) => [...(st[i].probe?.() ?? [])],
      parts: (i: number) => st[i].picks.length,
    },
  });
  return {
    /** resolves once every shader is compiled */ ready: warmUp(renderer, scene, camera),
    frame,
    poke: (i: number) => {
      const k = st[i];
      if (k.play) k.play();
      else k.picks[0].down?.({ point: k.g.position, object: k.g });
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", hush);
      try {
        hum?.o.stop();
      } catch {
        /* stopped */
      }
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        const l = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        l.forEach((k) => {
          (k as THREE.MeshStandardMaterial).map?.dispose();
          k.dispose();
        });
      });
      env.dispose();
      renderer.dispose();
    },
  };
}
export type Engine = ReturnType<typeof createEngine>;
