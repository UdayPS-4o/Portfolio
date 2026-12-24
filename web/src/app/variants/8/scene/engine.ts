import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, smooth, span } from "../../_shared/kit";
import type { createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { STOPS } from "../stops";
import { C, D, PALETTE, R, V, createKit } from "./lib";
import { buildDominoes, buildRooms } from "./rooms";
import { N, buildChannel, createTrack } from "./track";
import { builders, type Hit, type Pick, type Sfx, type Station } from "./stations";

/** How far around a stop the marble rolls slowly, in stops. */
const HOLD = 0.32;
type Pose = {
  /** what the camera looks at */ at: [number, number, number];
  /** its direction, sideways and up */ az: number;
  el: number;
  /** the size that must fit beside the card */ w: number;
  h: number;
};
/** Where the camera rests at each stop. `tall` is what changes on upright phones. */
const POSES: Record<string, Pose & { tall?: Partial<Pose> }> = {
  intro: {
    at: [0.5, 6.7, 0.5],
    az: 0.3,
    el: 0.16,
    w: 21.6,
    h: 15.4,
    tall: { at: [0.2, 6.6, 0.5], w: 20, h: 14.6 },
  },
  about: { at: [0, 5.6, 0], az: 0.24, el: 0.1, w: 16.6, h: 13.4 },
  experience: {
    at: [0, 3.35, 0.4],
    az: -0.16,
    el: 0.2,
    w: 22.8,
    h: 7.6,
    tall: { at: [-0.7, 3.35, 0.4], az: -0.56, el: 0.32, w: 20.4 },
  },
  akin: { at: [1.2, 5.9, 0], az: 0.3, el: 0.12, w: 17.6, h: 12.6 },
  tradyon: { at: [0.3, 5.7, 0], az: -0.24, el: 0.24, w: 20.2, h: 12.6 },
  delivo: { at: [-0.3, 4.2, -0.6], az: 0.26, el: 0.46, w: 21.4, h: 15 },
  projects: { at: [0, 5.5, 0], az: 0.2, el: 0.03, w: 22.6, h: 10.6, tall: { az: 0.5, el: 0.12, w: 18.6 } },
  fieldops: { at: [0.1, 5.6, 0], az: -0.3, el: 0.22, w: 20.2, h: 12.4 },
  ehr: { at: [0.3, 4.5, 0], az: 0.2, el: 0.2, w: 21.4, h: 12 },
  ecommerce: { at: [0.3, 5.5, 0], az: -0.16, el: 0.14, w: 19.8, h: 13.4 },
  ticketing: { at: [0, 3.5, 0], az: 0.12, el: 0.45, w: 22.8, h: 17.4 },
  copytrading: { at: [0.3, 6.6, 0], az: -0.26, el: 0.17, w: 21.4, h: 14.4 },
  skills: { at: [0, 7.9, 0], az: 0.1, el: 0.04, w: 19.2, h: 14.8 },
  education: { at: [0, 5.7, 0], az: -0.18, el: 0.12, w: 19.8, h: 12.8 },
  contact: { at: [-0.5, 5.2, 0], az: 0.2, el: 0.14, w: 18.6, h: 11.6 },
};
/** The free part of the window at each stop, in pixels: left, top, right, bottom. */
export type Frame = [number, number, number, number];

/** Builds the whole machine in pieces, with a breath in between, so the page never stands still. */
export async function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    fonts: [string, string];
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    /** where there is room for the machines */ frames: Frame[];
    visit: (id: string) => void;
    step: (stop: number, k: number) => void;
    say: (s: string) => void;
    onCursor: (c: string) => void;
    /** false once the page has gone */ alive: () => boolean;
  },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.62;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#e9dcc0");
  const fog = new THREE.Fog("#e9dcc0", 60, 200);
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
  const sun = new THREE.DirectionalLight("#fff3e0", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 80 });
  scene.add(sun, sun.target, new THREE.HemisphereLight("#eef7ff", "#c98f5a", 0.4));

  const pause = () => new Promise<void>((r) => setTimeout(r));
  const rooms = buildRooms(track, kit);
  await pause();
  const channel = buildChannel(track, kit),
    dominoes = buildDominoes(track, kit);
  await pause();
  scene.add(rooms.root, channel.root, dominoes.root);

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
  const st: Station[] = [];
  for (const [i, build] of builders.entries()) {
    const m = build({
      kit,
      sfx,
      burst,
      calm: o.reduced,
      visit: o.visit,
      say: o.say,
      step: (k) => o.step(i, k),
    });
    m.g.position.set(i * D, track.T[i], 0);
    scene.add(m.g);
    m.picks.forEach((p) => picks.push({ ...p, i }));
    st.push(m);
    await pause();
    if (!o.alive()) {
      env.dispose();
      renderer.dispose();
      return null;
    }
  }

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
      held.drag?.(dx, dy);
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
  const finger = matchMedia("(pointer: coarse)").matches;
  let ratio = 0;
  const resize = () => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight,
      r = renderer.getPixelRatio();
    // a toolbar that folds away is no reason to draw everything anew
    if (r === ratio && w === W && (h === H || (finger && Math.abs(h - H) < 120))) return;
    W = w;
    H = h;
    ratio = r;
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
  const frame4: Frame[] = o.frames.map((f) => [...f]);
  const rest = (i: number, drift: number, P: THREE.Vector3, L: THREE.Vector3) => {
    const base = POSES[STOPS[i].id],
      c = portrait && base.tall ? { ...base, ...base.tall } : base,
      f = frame4[i],
      az = c.az + drift * 0.1 + (o.reduced ? 0 : look.x * 0.06),
      el = clamp(c.el - (o.reduced ? 0 : look.y * 0.03), 0.02, 1.2);
    const tan = Math.tan((camera.fov * Math.PI) / 360),
      px = Math.max(c.w / Math.max(60, f[2] - f[0]), c.h / Math.max(60, f[3] - f[1])), // metres for each pixel
      d = (px * H) / (2 * tan) + 1.5;
    L.set(i * D + c.at[0], track.T[i] + c.at[1], c.at[2]);
    P.set(
      L.x + Math.sin(az) * Math.cos(el) * d,
      L.y + Math.sin(el) * d,
      L.z + Math.cos(az) * Math.cos(el) * d,
    );
  };
  /* the machines glide along when a card grows or shrinks */
  const fit = (dt: number) => {
    for (let k = 0; k < N; k++)
      for (let j = 0; j < 4; j++)
        frame4[k][j] = first ? o.frames[k][j] : damp(frame4[k][j], o.frames[k][j], 9, dt);
  };
  let last = -1,
    first = true,
    hum: { o: OscillatorNode; g: GainNode } | null = null,
    vel = 0;
  /** how far the marble has rolled when the page stands at `step` */
  const arc = (step: number) => {
    const i = clamp(Math.round(step), 0, N - 1),
      l = step - i;
    if (Math.abs(l) <= HOLD)
      return l < 0
        ? lerp(track.a[i], track.rest[i], 1 + l / HOLD)
        : lerp(track.rest[i], track.b[i], l / HOLD);
    return l > 0
      ? lerp(track.b[i], track.a[i + 1], span(step, i + HOLD, i + 1 - HOLD))
      : lerp(track.b[i - 1], track.a[i], span(step, i - 1 + HOLD, i - HOLD));
  };

  function frame(raw: number, dt: number, t: number) {
    gov.sample(dt); // first, because a new resolution empties the canvas
    const step = o.reduced ? Math.round(raw) + 0.0 : raw,
      i = Math.min(N - 1, Math.round(step));
    near = i;
    const s = arc(step),
      ds = last < 0 ? 0 : s - last;
    last = s;
    vel = damp(vel, Math.abs(ds) / Math.max(dt, 0.008), 8, dt);
    track.point(s, mp);
    track.tangent(s, tg);
    track.upAt(s, up3);
    marble.position.copy(mp);
    ax.crossVectors(up3, tg).normalize();
    marble.quaternion.premultiply(q4.setFromAxisAngle(ax, ds / R));
    dominoes.update(s, () => sfx.knock(420 + Math.random() * 160, 0.08));
    rooms.show(step);
    channel.groups.forEach((g, k) => (g.visible = Math.abs(step - k) < 1.7));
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
      const vis = Math.abs(step - j) < 1.2;
      k.g.visible = vis;
      if (vis) k.update(span(step, j - HOLD, j + HOLD), dt, o.reduced ? 0 : t, Math.abs(step - j) < 0.3);
    });
    if ((bm.visible = bits.some((b) => b.life > 0))) {
      for (let k = 0; k < MB; k++) {
        const b = bits[k];
        if (b.life > 0) {
          b.life -= dt;
          b.v.y -= 15 * dt;
          b.p.addScaledVector(b.v, dt);
          const fl = track.T[clamp(Math.round(b.p.x / D), 0, N - 1)] + 0.17;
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
    // on the way, lean in and stay with the marble
    const ride = o.reduced ? 0 : smooth(span(f, 0.12, 0.42)) * (1 - smooth(span(f, 0.58, 0.88))) * 0.62;
    if (ride > 0) {
      pA.copy(want)
        .sub(wantL)
        .multiplyScalar(1 - ride * 0.42);
      lA.copy(mp);
      lA.y += 1.2;
      wantL.lerp(lA, ride);
      want.copy(wantL).add(pA);
      want.y += ride * 2.4;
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
    const A = frame4[i0],
      B = frame4[i0 + 1],
      cx = lerp(lerp((A[0] + A[2]) / 2, (B[0] + B[2]) / 2, w), W / 2, ride),
      cy = lerp(lerp((A[1] + A[3]) / 2, (B[1] + B[3]) / 2, w), H / 2, ride);
    camera.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H);
    camera.updateProjectionMatrix();
    const dist = camP.distanceTo(camL);
    fog.near = dist * 1.9;
    fog.far = dist * 6;
    sun.target.position.set(Math.round(camL.x * 2) / 2, camL.y - 2, 0);
    sun.position.set(sun.target.position.x - 12, camL.y + 26, 25);
    if (sweep && held) {
      sweep = false;
      const h = hit(px, py),
        p = h?.[0];
      if (p?.hover && (p !== hov || STOPS[i].id === "ecommerce")) {
        hov = p;
        p.hover(h![1]);
      }
    }
    if (dirty && !held) {
      dirty = false;
      const h = px >= 0 && document.elementFromPoint(px, py) === canvas ? hit(px, py) : null;
      const p = h?.[0] ?? null;
      if (p?.hover && (p !== hov || p.cursor === "pointer")) {
        if (p !== hov || STOPS[i].id === "ecommerce") p.hover(h![1]);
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
    poke: (i: number) => st[i].play(),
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
export type Engine = NonNullable<Awaited<ReturnType<typeof createEngine>>>;
