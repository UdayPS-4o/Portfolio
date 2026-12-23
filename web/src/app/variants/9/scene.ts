import * as THREE from "three";
import { HEADLINE_METRICS, project, role, SKILLS, type Metric } from "../_shared/content";
import {
  clamp,
  createDprGovernor,
  damp,
  lerp,
  prefersReducedMotion,
  rng,
  smooth,
  span,
  type createSound,
} from "../_shared/kit";
import { warmUp } from "../_shared/three";
import { backPlate, blankPlate, majorPlate, numberPlate, suitPlate } from "./art";
import { cardMaterial, CH, CW, plateTexture, shared } from "./cardMaterial";
import {
  CHAPTERS,
  chapterAt,
  FIRST,
  LAST,
  MINOR,
  mirrored,
  restAt,
  SPREAD,
  STARTS,
  TOTAL,
  WORLD,
} from "./chapters";
import type { Fonts, Plate } from "./engrave";
import { buildRoom } from "./table";

type Opts = {
  host: HTMLElement;
  root: HTMLElement;
  sound: ReturnType<typeof createSound>;
  goTo: (i: number) => void;
  hint: (s: string | null) => void;
  suit: (i: number) => void;
  three: () => void;
  ready: () => void;
};
export type TableScene = {
  frame: (dt: number, time: number, p: number) => void;
  flip: () => void;
  shuffle: () => void;
  lift: (i: number) => void;
  pickSuit: (i: number) => void;
  drawThree: (on: boolean) => void;
  /** Where the sheet of a stop begins, as a fraction of the stage height. */ free: (
    key: string,
    top: number,
  ) => void;
  dispose: () => void;
};

const STEP = (Math.PI * 2) / 9,
  N = 54,
  PI2 = Math.PI * 2;
const METRIC: Record<number, Metric> = {
  1: HEADLINE_METRICS[0],
  2: role("delivo").metrics[1],
  3: role("tradyon").metrics[1],
  4: role("akin").metrics[0],
  5: project("fieldops").metric,
  6: project("ehr").metric,
  7: project("ecommerce").metric,
  8: project("ticketing").metric,
  9: project("copytrading").metric,
};

class Pose {
  p = new THREE.Vector3();
  q = new THREE.Quaternion();
  s = 1;
  copy(o: Pose) {
    this.p.copy(o.p);
    this.q.copy(o.q);
    this.s = o.s;
    return this;
  }
  mix(a: Pose, b: Pose, t: number) {
    this.p.lerpVectors(a.p, b.p, t);
    this.q.slerpQuaternions(a.q, b.q, t);
    this.s = lerp(a.s, b.s, t);
    return this;
  }
}

export async function createTable(o: Opts): Promise<TableScene> {
  const { host, sound } = o,
    reduced = prefersReducedMotion();
  await document.fonts.ready;
  const cs = getComputedStyle(o.root),
    fam = (v: string, d: string) => (cs.getPropertyValue(v).trim() || d) + ", Georgia, serif";
  const fonts: Fonts = {
    sc: fam("--fell-sc", "serif"),
    roman: fam("--fell", "serif"),
    italic: fam("--fell-pica", "serif"),
  };
  await Promise.all(
    [fonts.sc, fonts.roman]
      .map((f) => document.fonts.load(`40px ${f}`))
      .concat(document.fonts.load(`italic 40px ${fonts.italic}`)),
  ).catch(() => 0);

  // no GPU: drop multisampling and pixels so the page stays usable
  const probe = document.createElement("canvas").getContext("webgl2"),
    dbg = probe?.getExtension("WEBGL_debug_renderer_info"),
    soft =
      !!probe &&
      !!dbg &&
      /swiftshader|llvmpipe|software/i.test(String(probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL)));
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  const renderer = new THREE.WebGLRenderer({ antialias: !soft, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  scene.background = new THREE.Color("#16261f");
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()),
    texs: THREE.Texture[] = [];
  const T = (p: Plate) => {
    const t = plateTexture(p.pack(), aniso);
    texs.push(t);
    return t;
  };
  const backT = T(backPlate(fonts));
  const room = buildRoom(scene, renderer, fonts);

  const hemi = new THREE.HemisphereLight("#ffe6bf", "#1e3a30", 0.85);
  scene.add(hemi);
  const key = new THREE.SpotLight("#ffd49a", 260, 30, 0.72, 0.7, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 20;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  scene.add(key, key.target);
  const glow = new THREE.PointLight("#ff9d45", 22, 14, 1.7);
  glow.position.y = 2.7;
  scene.add(glow);

  // flat pools of candlelight on the cloth
  const poolM = room.candles.map((c) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.6),
      new THREE.MeshBasicMaterial({
        map: room.haloT,
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        opacity: 0.7,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(c.group.position.x, 0.012, c.group.position.z);
    scene.add(m);
    return m;
  });

  // dust in the candlelight
  const R = rng(5),
    dn = 150,
    dp = new Float32Array(dn * 3);
  for (let i = 0; i < dn; i++) {
    const a = R() * PI2,
      r = 1 + R() * 7;
    dp.set([Math.sin(a) * r, 0.3 + R() * 6, Math.cos(a) * r], i * 3);
  }
  const dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(
    dg,
    new THREE.PointsMaterial({
      map: room.haloT,
      color: "#ffd89a",
      size: 0.13,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.9,
    }),
  );
  scene.add(dust);

  const geo = new THREE.PlaneGeometry(CW, CH, 14, 22),
    low = new THREE.PlaneGeometry(CW, CH, 2, 5);
  const heap = new THREE.InstancedMesh(low, cardMaterial(backT, backT), N);
  heap.castShadow = true;
  heap.frustumCulled = false;
  heap.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(heap);
  const mk = (f: THREE.Texture) => {
    const m = new THREE.Mesh(geo, cardMaterial(f, backT));
    m.castShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  type Card = {
    m: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
    slot: number;
    lift: number;
    fx: number;
    num: THREE.Texture | null;
    pose: Pose;
  };
  const card = (slot: number): Card => ({ m: mk(backT), slot, lift: 0, fx: 0, num: null, pose: new Pose() });
  const majors: Card[] = CHAPTERS.map((c, i) =>
    (i >= FIRST && i <= LAST) || i === WORLD ? card(4 + i * 3.6) : (null as unknown as Card),
  );
  const suits = SKILLS.map((_, i) => card(10.5 + i * 7)),
    blank = card(30.5);

  /* ---- art is cut one plate per idle slice so the first frame is never blocked ---- */
  let dead = false,
    P0 = 0,
    cutting = true;
  host.dataset.soft = String(soft);
  const breathe = () => new Promise<void>((r) => setTimeout(r, soft ? 90 : 24));
  void (async () => {
    // nearest card to the reader first, then outwards
    const jobs: { at: number; run: () => void }[] = [];
    majors.forEach((c, i) => {
      if (c)
        jobs.push({
          at: i,
          run: () => {
            c.m.material.uniforms.uFront.value = T(
              majorPlate(CHAPTERS[i].id, CHAPTERS[i].num, CHAPTERS[i].card, fonts),
            );
          },
        });
    });
    suits.forEach((c, i) =>
      jobs.push({
        at: MINOR + i * 0.01,
        run: () => {
          c.m.material.uniforms.uFront.value = T(
            suitPlate(SKILLS[i].id, SKILLS[i].title, SKILLS[i].items, fonts),
          );
        },
      }),
    );
    for (let i = FIRST; i <= LAST; i++)
      jobs.push({
        at: i + 0.4,
        run: () => {
          majors[i].num = T(numberPlate(METRIC[i].value, METRIC[i].label, fonts));
        },
      });
    jobs.push({
      at: 14,
      run: () => {
        blank.m.material.uniforms.uFront.value = T(blankPlate(fonts));
      },
    });
    try {
      while (jobs.length) {
        await breathe();
        if (dead) return;
        const x = chapterAt(P0);
        jobs.sort((m, n) => Math.abs(m.at - x) - Math.abs(n.at - x));
        jobs.shift()!.run();
      }
    } finally {
      cutting = false;
    } // drawing the plates makes frames late: that says nothing about the picture size
  })();

  /* ---- layout ---- */
  const top: Record<string, number> = {},
    room4 = CHAPTERS.map(() => 0.5); // free height above each sheet: wanted, and eased
  let vw = 1,
    vh = 1,
    portrait = false,
    begun = false,
    tick = 0;
  const resize = () => {
    vw = host.clientWidth || 1;
    vh = host.clientHeight || 1;
    portrait = vw / vh < 0.85;
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    tick = 0;
  };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      tick = 0;
    },
    soft ? { min: 0.55, max: 0.8 } : { min: 0.8, max: 1.75 },
  );
  resize();
  const ro = new ResizeObserver(() => {
    if (host.clientWidth === vw && host.clientHeight === vh) return;
    resize();
    if (begun) {
      const v = camera.view;
      if (v?.enabled)
        camera.setViewOffset(vw, vh, (v.offsetX / v.fullWidth) * vw, (v.offsetY / v.fullHeight) * vh, vw, vh);
      renderer.render(scene, camera);
    }
  });
  ro.observe(host);

  /* ---- interaction state ---- */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  let rx = 0,
    ry = 0,
    spin = 0,
    spinV = 0,
    spinX = 0,
    spinXV = 0,
    goal = 0,
    bend = 0,
    drag: null | { x: number; y: number; t: number; moved: number; what: "card" | "fan" | "deck" | "none" } =
      null;
  let fan = 0.05,
    fanV = 0,
    fanGoal = 0.17,
    active = 0,
    hover = -1,
    peek = -1,
    three = 0,
    threeOn = false,
    shufT = 1,
    lidA = -2.1,
    lidGoal = -2.1,
    boxHits = 0,
    cur = 0,
    whirl = 0,
    whirlV = 0;
  let from = Array.from({ length: N }, (_, i) => i),
    to = from.slice();
  const ray = new THREE.Raycaster(),
    nd = new THREE.Vector2();
  const cast = (e: PointerEvent, list: THREE.Object3D[]) => {
    const b = renderer.domElement.getBoundingClientRect();
    nd.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(nd, camera);
    return ray.intersectObjects(list, false)[0]?.object ?? null;
  };
  const flick = (g = 0.35) => {
    sound.noise({ freq: 3400, to: 900, dur: 0.09, gain: g });
    sound.noise({ freq: 700, dur: 0.05, gain: g * 0.6, delay: 0.05 });
  };
  const did = (s: string) => {
    host.dataset.did = s;
  }; // last thing the hand did, for tests
  const held = () => (cur === WORLD || (cur >= FIRST && cur <= LAST) ? majors[cur] : null);
  const targets: THREE.Object3D[] = [...room.candles.map((c) => c.hit), ...room.coins, room.shell];
  const what = (e: PointerEvent) => {
    const h = held(),
      first = h ? cast(e, [h.m]) : null;
    if (first) return { kind: "card" as const, i: cur };
    if (cur === MINOR) {
      const s = cast(
        e,
        suits.map((c) => c.m),
      );
      if (s) return { kind: "fan" as const, i: suits.findIndex((c) => c.m === s) };
    }
    if (cur >= SPREAD) {
      const s = cast(
        e,
        majors.filter((c, i) => c && i <= LAST).map((c) => c.m),
      );
      if (s) return { kind: "laid" as const, i: majors.findIndex((c) => c && c.m === s) };
    }
    const t = cast(e, targets);
    if (!t) return null;
    return t.userData.box
      ? { kind: "box" as const, i: 0 }
      : t.userData.candle !== undefined
        ? { kind: "candle" as const, i: t.userData.candle as number }
        : { kind: "coin" as const, i: t.userData.coin as number };
  };
  let lastHint = "";
  const say = (s: string) => {
    if (s !== lastHint) {
      lastHint = s;
      o.hint(s || null);
    }
  };
  let lastCheck = 0;
  const move = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    ptr.tx = (e.clientX / innerWidth) * 2 - 1;
    ptr.ty = (e.clientY / innerHeight) * 2 - 1;
    if (drag) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y,
        dt = Math.max(8, e.timeStamp - drag.t) / 1000;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.t = e.timeStamp;
      if (drag.what === "card") {
        spin += dx * 0.011;
        spinV = clamp((dx * 0.011) / dt, -26, 26);
        if (e.pointerType === "mouse") {
          spinX = clamp(spinX + dy * 0.006, -0.9, 0.9);
        }
      }
      if (drag.what === "fan") {
        fanGoal = clamp(fanGoal + dx * 0.0012, 0.04, 0.4);
        did("fan");
      }
      if (drag.what === "deck") {
        const d = dx * 0.005;
        whirl += d;
        whirlV = clamp(d / dt, -9, 9);
        did("whirl");
        if (Math.abs(d) > 0.03) flick(0.1);
      }
      return;
    }
    if (e.pointerType !== "mouse" || e.target !== renderer.domElement || e.timeStamp - lastCheck < 60) return;
    lastCheck = e.timeStamp;
    const w = what(e);
    renderer.domElement.style.cursor = !w
      ? cur < SPREAD
        ? "grab"
        : ""
      : w.kind === "card" || w.kind === "fan"
        ? "grab"
        : "pointer";
    hover = w?.kind === "laid" ? w.i : -1;
    const pk = w?.kind === "fan" ? w.i : -1;
    if (pk !== peek) {
      peek = pk;
      if (pk >= 0) flick(0.12);
    }
    say(
      !w
        ? ""
        : w.kind === "laid"
          ? `${CHAPTERS[w.i].card}: ${CHAPTERS[w.i].about}`
          : w.kind === "fan"
            ? w.i === active
              ? "Click for the next suit"
              : `Bring ${SKILLS[w.i].title} to the front`
            : w.kind === "candle"
              ? room.candles[w.i].want
                ? "Snuff the candle"
                : "Light the candle"
              : w.kind === "coin"
                ? "Toss the coin"
                : w.kind === "box"
                  ? "Shuffle the deck"
                  : "",
    );
  };
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button || e.ctrlKey) return;
    const w = what(e);
    drag = {
      x: e.clientX,
      y: e.clientY,
      t: e.timeStamp,
      moved: 0,
      what: w?.kind === "card" ? "card" : w?.kind === "fan" ? "fan" : cur < SPREAD ? "deck" : "none",
    };
    if (drag.what !== "none") renderer.domElement.setPointerCapture(e.pointerId);
  };
  const flip = () => {
    goal += Math.PI;
    spinV += 7;
    flick(0.5);
    did("flip");
  };
  const shuffle = () => {
    from = to.slice();
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [to[i], to[j]] = [to[j], to[i]];
    }
    shufT = 0;
    lidGoal = -2.9;
    did("shuffle");
    for (let i = 0; i < 14; i++)
      sound.noise({ freq: 2200 + Math.random() * 1800, dur: 0.05, gain: 0.3, delay: i * 0.045 });
  };
  const up = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    const d = drag;
    drag = null;
    if (!d) return;
    if (d.what === "card") {
      if (d.moved < 7) flip();
      else {
        goal = Math.round((spin + spinV * 0.32) / Math.PI) * Math.PI;
        did("spin");
        if (Math.abs(spinV) > 5) flick(0.5);
      }
      return;
    }
    if (d.moved > 9) return;
    const w = what(e);
    if (!w) return;
    if (w.kind === "fan") {
      active = w.i === active ? (active + 1) % suits.length : w.i;
      o.suit(active);
      fanV += 1.6;
      flick();
      did(`suit ${active}`);
    }
    if (w.kind === "laid") o.goTo(w.i);
    if (w.kind === "candle") {
      const c = room.candles[w.i];
      c.want = c.want ? 0 : 1;
      did(c.want ? "light" : "snuff");
      if (c.want) sound.noise({ freq: 5200, dur: 0.25, gain: 0.2 });
      else sound.noise({ freq: 900, to: 300, dur: 0.3, gain: 0.3 });
      say("");
    }
    if (w.kind === "coin") {
      const u = room.coins[w.i].userData;
      did("coin");
      u.v = 5.2;
      u.spin = 17 + Math.random() * 9;
      for (const [f, t] of [
        [2100, 0],
        [3150, 0.01],
        [2100, 1.05],
        [2600, 1.2],
      ])
        sound.tone(f, { dur: 0.35, gain: 0.08, delay: t });
    }
    if (w.kind === "box") {
      shuffle();
      lidGoal = -2.9;
      if (++boxHits === 3) {
        boxHits = 0;
        threeOn = true;
        o.three();
      }
    }
  };
  const cancel = () => {
    if (drag?.what === "card") goal = Math.round(spin / Math.PI) * Math.PI;
    drag = null;
  };
  const tilt = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null) return;
    const a = screen.orientation?.angle ?? 0,
      [x, y] = a === 90 ? [e.beta, -e.gamma] : a === 270 ? [-e.beta, e.gamma] : [e.gamma, e.beta];
    ptr.tx = clamp(x / 28, -1, 1);
    ptr.ty = clamp((y - 45) / 28, -1, 1);
  };
  const cv = renderer.domElement;
  cv.style.touchAction = "pan-y";
  addEventListener("pointermove", move, { passive: true });
  cv.addEventListener("pointerdown", down);
  addEventListener("pointerup", up);
  addEventListener("pointercancel", cancel);
  if (!reduced) addEventListener("deviceorientation", tilt);
  cv.addEventListener("pointerout", () => {
    hover = peek = -1;
    say("");
  });

  /* ---- poses ---- */
  const A = new Pose(),
    B = new Pose(),
    Cc = new Pose(),
    M = new THREE.Matrix4(),
    v1 = new THREE.Vector3(),
    v2 = new THREE.Vector3(),
    v3 = new THREE.Vector3(),
    q1 = new THREE.Quaternion(),
    e1 = new THREE.Euler(),
    sc = new THREE.Vector3(),
    UPY = new THREE.Vector3(0, 1, 0),
    RX = new THREE.Vector3(1, 0, 0);
  let wide = 0,
    gather = 0,
    clock = 0,
    sway = 0;
  const camXZ = new THREE.Vector3();
  /** Where card j hangs in the unspooled deck. */
  const slot = (j: number, out: Pose) => {
    // a single clean spiral out of the box: one readable ribbon, kept clear of the name
    const t1 = j * 0.36 + 0.5 + clock * 0.16 + sway * 9 + whirl,
      r1 = 0.62 + j * 0.026,
      y1 = 1.98 + j * 0.052 + Math.sin(clock * 0.7 + j) * 0.03;
    const t2 = j * ((PI2 * 2.35) / N) + sway * 5 + clock * 0.02 + whirl * 0.35,
      cxx = camXZ.x * 0.42,
      czz = camXZ.z * 0.42,
      r2 = 6.1,
      y2 = 0.9 + j * 0.105 + Math.sin(clock * 0.5 + j * 0.8) * 0.06;
    const x1 = Math.sin(t1) * r1,
      z1 = Math.cos(t1) * r1,
      x2 = cxx + Math.sin(t2) * r2,
      z2 = czz + Math.cos(t2) * r2;
    // radius opens before the centre slides, so the ribbon sweeps past the reader
    const a = lerp(t1, t2, wide),
      rr = lerp(r1, r2, wide);
    const px = lerp(x1, x2, wide) * 0.4 + (Math.sin(a) * rr + cxx * wide) * 0.6,
      pz = lerp(z1, z2, wide) * 0.4 + (Math.cos(a) * rr + czz * wide) * 0.6;
    out.p.set(px, lerp(y1, y2, wide), pz);
    const yaw = Math.atan2(px - cxx * wide, pz - czz * wide);
    e1.set(
      0.1 + Math.sin(j * 2.1) * 0.1,
      yaw,
      Math.sin(j * 1.3 + clock * 0.4) * 0.09 - 0.2 * (1 - wide),
      "YXZ",
    );
    out.q.setFromEuler(e1);
    out.s = lerp(0.3 + j * 0.0052, 1, wide);
    if (gather > 0) {
      const g = smooth(clamp(gather * 1.7 - (j / N) * 0.7));
      const h = Math.sin(g * Math.PI) * 1.8;
      out.p.lerp(v3.set(0, lerp(1.1, 1.06, g), (j / N - 0.5) * 0.4), g);
      out.p.y += h;
      q1.identity();
      out.q.slerp(q1, g);
      out.s = lerp(out.s, 0.98, g);
    }
    return out;
  };
  /** Between two readings the ring performs: a different figure for each pair, home again before the next card lands. */
  const figure = (j: number, kind: number, T: number, out: Pose) => {
    const k = Math.sin(T * Math.PI),
      u = j / N;
    if (kind === 0) {
      // dominoes: a somersault runs round the ring
      const t = smooth(clamp(T * 2.1 - u * 1.1));
      out.p.y += Math.sin(t * Math.PI) * 0.55;
      out.q.multiply(q1.setFromAxisAngle(RX, t * PI2));
    } else if (kind === 1) {
      // a wave lifts the ribbon like cloth
      const w = Math.sin(j * 0.46 - T * 11) * k;
      out.p.y += w * 0.95;
      out.q.multiply(q1.setFromAxisAngle(RX, w * 0.5));
    } else if (kind === 2) {
      // a bridge: every third card is sprung over the box from hand to hand
      if (j % 3) return;
      const s = (u + T * 0.8) % 1,
        e = smooth(k * 1.5),
        a = (s - 0.5) * 2.5;
      v3.set(Math.sin(a) * 3.1, 0.9 + Math.cos(a) * 2.5, 0.9).applyAxisAngle(
        UPY,
        Math.atan2(camera.position.x, camera.position.z),
      );
      out.p.lerp(v3, e);
      e1.set(0, Math.atan2(camera.position.x, camera.position.z), -a, "YXZ");
      out.q.slerp(q1.setFromEuler(e1), e);
      out.q.multiply(q1.setFromAxisAngle(UPY, e * T * PI2 * 2 * (1 - smooth(span(T, 0.8, 1)))));
      out.s *= 1 - e * 0.42;
    } else {
      // a whirl: the ring draws in and turns once around the table
      const cx = camXZ.x * 0.42,
        cz = camXZ.z * 0.42,
        a = smooth(T) * PI2,
        c = 1 - k * 0.3;
      v3.set((out.p.x - cx) * c, out.p.y + k * 0.35 * Math.sin(j * 1.7), (out.p.z - cz) * c).applyAxisAngle(
        UPY,
        a,
      );
      out.p.set(v3.x + cx, v3.y, v3.z + cz);
      out.q.premultiply(q1.setFromAxisAngle(UPY, a));
      out.s *= lerp(1, smooth(span(out.p.distanceTo(camera.position), 0.9, 3.4)), smooth(k * 3));
    }
  };
  /** A dealt card comes past the reader's shoulder on its own side, never through their eyes. */
  const shoulder = (out: Pose, a: number, side: number) => {
    v1.setFromMatrixColumn(camera.matrixWorld, 0);
    v2.setFromMatrixColumn(camera.matrixWorld, 2).negate();
    v3.subVectors(out.p, camera.position);
    const deep = v3.dot(v2),
      off = v3.dot(v1) * side,
      need =
        (0.95 + Math.max(0, deep) * (portrait ? 0.25 : 0.62)) *
        (1 - smooth(span(deep, 1.4, 3.7))) *
        smooth(a * 5);
    if (off < need) out.p.addScaledVector(v1, (need - off) * side * smooth(span(deep, -3, -0.6)));
  };
  const local = (x: number, y: number, z: number, out: Pose) => {
    out.p.set(x, y, z).applyQuaternion(camera.quaternion).add(camera.position);
    out.q.copy(camera.quaternion);
    return out;
  };
  const visH = (d: number) => 2 * d * Math.tan((camera.fov * Math.PI) / 360);
  const DROP = 0.125; // on phones the table sits lower while reading, so the box stays behind the sheet
  const read = (out: Pose, live: boolean, side = 1, F = 0.5) => {
    const d = 4.3,
      h = visH(d),
      w = h * camera.aspect;
    if (portrait) {
      local(0, h * (0.5 - F * 0.5 + DROP), -d, out);
      out.s = Math.min((h * F * 0.9) / CH, w * 0.62);
    } else if (vh <= 500) {
      const V = clamp((top.ui ?? 1) - 60 / vh, 0.4, 0.9);
      local(-w * 0.268 * side, h * (0.5 - V * 0.5), -d, out);
      out.s = Math.min((h * V * 0.92) / CH, w * 0.335);
    } // a phone held sideways: between the top and the row of buttons, bars or not
    else {
      local(-w * 0.268 * side, h * 0.035, -d, out);
      out.s = Math.min((h * 0.78) / CH, w * 0.335);
    }
    if (live) twist(out, side);
    return out;
  };
  const twist = (out: Pose, side = 1) => {
    e1.set(rx + spinX, ry + spin + (portrait ? 0 : 0.1 * side), 0, "XYZ");
    out.q.multiply(q1.setFromEuler(e1));
  };
  const lay = (i: number, out: Pose) => {
    const a = i * STEP,
      s = Math.sin(a),
      c = Math.cos(a),
      up = majors[i].lift;
    out.p.set(s * 3.12, 0.03 + up * 0.55, c * 3.12);
    M.makeBasis(v1.set(c, 0, -s), v2.set(-s, 0, -c), UPY);
    out.q.setFromRotationMatrix(M);
    out.q.multiply(q1.setFromAxisAngle(RX, up * 0.35));
    out.s = 1.16;
    return out;
  };
  const put = (c: Card, p: Pose) => {
    c.m.position.copy(p.p);
    c.m.quaternion.copy(p.q);
    c.m.scale.setScalar(p.s);
  };

  let started = false;
  const frame = (dt: number, time: number, pIn: number) => {
    if (dead) return;
    let p = pIn;
    if (reduced) p = restAt(chapterAt(pIn));
    P0 = p;
    const x = p * TOTAL;
    for (let i = 0; i < CHAPTERS.length; i++) {
      const f = top[i === FIRST && x > STARTS[1] + 0.78 ? "magician2" : CHAPTERS[i].id];
      if (f !== undefined) room4[i] = begun && !reduced ? damp(room4[i], f, 9, dt) : f;
    }
    const F0 = clamp(room4[0], 0.24, 0.7),
      FS = clamp(room4[SPREAD], 0.2, 0.75),
      FW = clamp(room4[WORLD], 0.2, 0.75),
      across = 0.689 * (vw / vh),
      side = !portrait && vh <= 500;
    /* a phone held sideways */ const c = chapterAt(p);
    if (c !== cur) {
      cur = c;
      spin = spinV = spinX = goal = 0;
      hover = peek = -1;
      lastHint = "";
      if (started) flick(0.4);
    }
    clock = reduced ? 3 : time;

    /* camera */
    let ci = 0;
    for (let i = 0; i < CHAPTERS.length - 1; i++)
      ci += smooth(span(x, STARTS[i + 1] - 0.34, STARTS[i + 1] + 0.1));
    const over = smooth(span(x, STARTS[SPREAD] - 0.36, STARTS[SPREAD] + 0.16)),
      fin = smooth(span(x, STARTS[WORLD] - 0.3, STARTS[WORLD] + 0.2)),
      open = smooth(span(x, 0.1, STARTS[1] + 0.05));
    ptr.x = damp(ptr.x, ptr.tx, 5, dt);
    ptr.y = damp(ptr.y, ptr.ty, 5, dt);
    const drift = (x - STARTS[cur]) * 0.13,
      az =
        Math.min(ci, 11) * STEP +
        drift * (1 - over) +
        (reduced ? 0 : ptr.x * 0.035) +
        fin * 0.35 -
        0.0 * STEP;
    const el =
        lerp(lerp(0.17, 0.25, open), 1.562 - fin * (portrait ? 0.5 : 0.78), over) +
        ptr.y * 0.02 * (1 - over + fin),
      far = portrait
        ? lerp(Math.max(8.7 / across, 8.7 / (0.689 * FS)), Math.max(8.3 / across, 7.4 / (0.689 * FW)), fin)
        : side
          ? Math.max(lerp(8.7, 8.2, fin) / (across * 0.44), lerp(8.7, 7.4, fin) / (0.689 * 0.84))
          : lerp(Math.max(13.7, 8.8 / (across * 0.61)), Math.max(12.9, 8.3 / (across * 0.53)), fin),
      dist = lerp(lerp(portrait ? clamp(5.5 / (0.689 * F0), 9.5, 23) : 7.3, 7.9, open), far, over);
    const ty = lerp(lerp(portrait ? 2.28 : 1.98, 1.8, open), fin * (portrait ? 0 : 0.6), over);
    camera.position.set(
      Math.sin(az) * Math.cos(el) * dist,
      ty + Math.sin(el) * dist,
      Math.cos(az) * Math.cos(el) * dist,
    );
    camera.lookAt(0, ty, 0);
    const ox = portrait ? 0 : lerp(-0.215 * (1 - open), side ? 0.28 : 0.215, over),
      oy = portrait
        ? lerp(lerp(0.5 - F0 * 0.5, -DROP, open), 0.5 - lerp(FS, FW, fin) * 0.5, over)
        : side
          ? over * 0.07
          : 0;
    camera.setViewOffset(vw, vh, ox * vw, oy * vh, vw, vh);
    camera.updateMatrixWorld();
    camXZ.set(camera.position.x, 0, camera.position.z);
    if (over > 0) camXZ.multiplyScalar(1).add(v1.set(Math.sin(az), 0, Math.cos(az)).multiplyScalar(over * 5));

    /* light */
    let lit = 0;
    room.candles.forEach((k, i) => {
      k.lit = damp(k.lit, k.want, k.want ? 7 : 14, dt);
      const f = reduced
        ? 1
        : 1 +
          Math.sin(clock * 11 + k.seed) * 0.06 +
          Math.sin(clock * 23.7 + k.seed * 3) * 0.05 +
          Math.sin(clock * 3.1 + k.seed) * 0.05;
      lit += k.lit * f;
      k.flame.scale.set(0.34 * k.lit * (2 - f), 0.62 * k.lit * f, 1);
      k.flame.material.rotation = Math.sin(clock * 2.3 + k.seed) * 0.05;
      k.halo.material.opacity = k.lit * f * 0.9;
      poolM[i].material.opacity = k.lit * f * 0.75;
    });
    lit /= room.candles.length;
    shared.uFlick.value = 0.35 + lit * 0.65;
    shared.uTime.value = clock;
    glow.intensity = 6 + lit * 20;
    hemi.intensity = 0.55 + lit * 0.4;
    renderer.toneMappingExposure = 0.75 + lit * 0.33;
    key.position
      .set(Math.sin(az - 0.75) * 4.6, 8.6, Math.cos(az - 0.75) * 4.6)
      .lerp(v1.set(2.5, 11, 1), over * 0.6);
    key.target.position.set(0, 0, 0);
    shared.uKey.value.copy(key.position);
    shared.uFill.value.copy(camera.position).addScaledVector(UPY, 1.5);

    /* springs */
    const sub = Math.min(dt, 0.05);
    rx = damp(rx, ptr.y * 0.26, 9, dt);
    ry = damp(ry, ptr.x * 0.34, 9, dt);
    if (!(drag && drag.what === "card")) {
      spinV += (goal - spin) * 60 * sub;
      spinV *= Math.exp(-7.5 * sub);
      spin += spinV * sub;
      spinXV += -spinX * 90 * sub;
      spinXV *= Math.exp(-8 * sub);
      spinX += spinXV * sub;
      if (reduced) {
        spin = goal;
        spinX = 0;
      }
    } else spinV *= Math.exp(-10 * sub);
    bend = damp(bend, clamp(spinV * 0.045, -0.5, 0.5), 10, dt);
    if (drag?.what !== "deck") {
      whirl += whirlV * sub;
      whirlV *= Math.exp(-1.6 * sub);
    } else whirlV *= Math.exp(-6 * sub);
    fanV += (fanGoal - fan) * 70 * sub;
    fanV *= Math.exp(-9 * sub);
    fan += fanV * sub;
    shufT = Math.min(1, shufT + dt / 1.25);
    three = damp(three, threeOn ? 1 : 0, 4.5, dt);
    lidA = damp(lidA, lidGoal, 8, dt);
    lidGoal = damp(lidGoal, -2.1, 1.4, dt);
    room.lid.rotation.x = lidA * (1 - smooth(gather * 2 - 1));
    if (!threeOn && three < 0.001) three = 0;
    wide = smooth(span(x, 0.12, STARTS[1] + 0.12));
    gather = span(x, STARTS[SPREAD] - 0.5, STARTS[SPREAD] + 0.25);
    sway = x * 0.12;

    /* the loose deck */
    let fig = -1,
      figT = 0;
    if (!reduced)
      for (let i = 2; i <= MINOR; i++) {
        const T = span(x, STARTS[i] - 0.4, STARTS[i] + 0.16);
        if (T > 0 && T < 1) {
          fig = (i - 2) % 4;
          figT = T;
        }
      }
    for (let i = 0; i < N; i++) {
      const t = smooth(clamp(shufT * 1.5 - (i / N) * 0.5)),
        j = lerp(from[i], to[i], t);
      slot(j, A);
      if (fig >= 0) figure(j, fig, figT, A);
      if (wide > 0 && wide < 1) A.s *= smooth(span(A.p.distanceTo(camera.position), 0.8, 2.8));
      if (t > 0 && t < 1) {
        const k = Math.sin(t * Math.PI);
        A.p.x *= 1 + k * 0.35 * (1 - wide * 0.7);
        A.p.z *= 1 + k * 0.35 * (1 - wide * 0.7);
        A.p.y += k * 0.7;
        A.q.multiply(q1.setFromAxisAngle(UPY, t * PI2));
      }
      sc.setScalar(A.s);
      M.compose(A.p, A.q, sc);
      heap.setMatrixAt(i, M);
    }
    heap.instanceMatrix.needsUpdate = true;

    /* the majors: ribbon -> hand -> table */
    for (let i = FIRST; i <= WORLD; i++) {
      const k = majors[i];
      if (!k) continue;
      const s0 = STARTS[i],
        end = s0 + CHAPTERS[i].w,
        u = k.m.material.uniforms,
        isW = i === WORLD;
      const a = smooth(span(x, s0 - 0.36, s0 + 0.03)),
        b = isW ? 0 : smooth(span(x, end - 0.27, end + 0.05)),
        mine = cur === i;
      k.lift = damp(k.lift, hover === i && cur >= SPREAD ? 1 : 0, 9, dt);
      if (a <= 0) k.pose.copy(slot(k.slot, A));
      else if (b >= 1) lay(i, k.pose);
      else {
        if (isW) {
          B.p.set(Math.sin(az) * 1.5, portrait ? 2.5 : 2.15, Math.cos(az) * 1.5);
          B.q.copy(camera.quaternion);
          B.s = portrait ? 1.62 : 1.85;
          if (mine) twist(B);
        } else read(B, mine, mirrored(i) ? -1 : 1, room4[i]);
        if (b > 0) {
          lay(i, Cc);
          k.pose.mix(B, Cc, b);
          k.pose.p.addScaledVector(UPY, Math.sin(b * Math.PI) * 0.7);
          k.pose.q.multiply(q1.setFromAxisAngle(RX, Math.sin(b * Math.PI) * 0.5 - (b < 1 ? b * PI2 : 0)));
        } else {
          slot(k.slot, A);
          k.pose.mix(A, B, a);
          if (!isW) {
            const z = Math.sin(a * Math.PI);
            k.pose.p.addScaledVector(UPY, z * 0.5);
            if (a < 1) shoulder(k.pose, a, mirrored(i) ? 1 : -1);
          }
          k.pose.q.multiply(q1.setFromAxisAngle(UPY, (1 - a) * PI2 * 1.5));
        }
      }
      const turn = Math.sin(a * Math.PI) + Math.sin(b * Math.PI);
      u.uBend.value = 0.1 + turn * 0.55 + (mine ? bend : 0) - (b >= 1 ? 0.07 : 0);
      u.uLift.value.set(0.3 + k.lift * 0.6, b >= 1 ? 0.3 + k.lift * 0.6 : -0.12);
      u.uGlow.value = k.lift;
      u.uBack.value = !isW && a > 0.97 && b < 0.5 && k.num ? k.num : backT;
      if (three > 0 && (i === 2 || i === 4)) {
        deal(i === 2 ? -1 : 0, B);
        k.pose.mix(A.copy(k.pose), B, smooth(three));
      } else if (three > 0 && mine) k.pose.s *= 1 - smooth(three) * 0.999; // the held card steps aside
      put(k, k.pose);
    }
    if (three > 0.001) {
      slot(0, A);
      deal(1, B);
      blank.pose.mix(A, B, smooth(three));
      blank.pose.q.multiply(q1.setFromAxisAngle(UPY, (1 - smooth(three)) * PI2));
      put(blank, blank.pose);
      blank.m.visible = true;
    } else blank.m.visible = false;

    /* five suits, fanned */
    const sa = STARTS[MINOR],
      se = sa + CHAPTERS[MINOR].w;
    suits.forEach((k, i) => {
      const a = smooth(span(x, sa - 0.42 + i * 0.05, sa + i * 0.05)),
        b = smooth(span(x, se - 0.46 + i * 0.04, se - 0.12 + i * 0.04));
      slot(k.slot, A);
      if (a <= 0 || b >= 1) {
        k.pose.copy(A);
      } else {
        const d = 4.5,
          h = visH(d),
          w = h * camera.aspect,
          size = portrait
            ? Math.min((h * room4[MINOR] * 0.63) / CH, w * 0.35)
            : Math.min((h * 0.44) / CH, w * 0.182),
          front = i === active;
        k.lift = damp(k.lift, front ? 1 : 0, 9, dt);
        k.fx = damp(k.fx, front ? 0 : ((i < active ? i : i - 1) - 1.5) * 1.42, 9, dt);
        const nudge = i === peek && !front ? 1 : 0,
          an = -k.fx * fan * 1.15,
          L = size * CH * 1.25,
          cx = portrait ? 0 : -w * 0.268,
          cy = portrait ? h * (0.5 - room4[MINOR] * 0.56 + DROP) : h * 0.075;
        local(
          cx - Math.sin(an) * L,
          cy + (Math.cos(an) - 1) * L - k.lift * size * (portrait ? 0 : 0.1) + nudge * size * 0.1,
          -d + i * 0.05 + k.lift * 0.45,
          B,
        );
        B.s = size * (0.94 + k.lift * 0.2);
        e1.set(rx * 0.7, ry * 0.7 + 0.06, an, "XYZ");
        B.q.multiply(q1.setFromEuler(e1));
        if (b > 0) {
          k.pose.mix(B, A, b);
          k.pose.q.multiply(q1.setFromAxisAngle(UPY, b * PI2));
        } else {
          k.pose.mix(A, B, a);
          k.pose.q.multiply(q1.setFromAxisAngle(UPY, (1 - a) * PI2));
        }
      }
      k.m.material.uniforms.uBend.value = 0.12 + Math.sin(a * Math.PI) * 0.5 + fanV * 0.12;
      k.m.material.uniforms.uLift.value.set(0.1, i === peek ? 0.3 : 0.1);
      k.m.material.uniforms.uGlow.value = i === peek && i !== active ? 0.7 : 0;
      if (three > 0) k.pose.s *= 1 - smooth(three) * 0.999;
      put(k, k.pose);
    });

    for (const m of room.coins) {
      const u = m.userData;
      if (u.v !== 0 || m.position.y > 0.025) {
        u.v -= 9.8 * sub;
        m.position.y += u.v * sub;
        u.turn += u.spin * sub;
        if (m.position.y <= 0.024) {
          m.position.y = 0.024;
          if (Math.abs(u.v) > 1) {
            u.v = -u.v * 0.3;
            u.spin *= 0.5;
          } else {
            u.v = 0;
            u.turn = Math.round(u.turn / Math.PI) * Math.PI;
          }
        }
        m.rotation.x = u.turn;
      }
    }
    dust.rotation.y = clock * 0.012;
    dust.position.y = Math.sin(clock * 0.2) * 0.2;
    if (!cutting) gov.sample(dt);
    tick++;
    if (!soft || tick % 3 === 1) {
      renderer.shadowMap.needsUpdate = tick % (soft ? 12 : 2) === 1;
      renderer.render(scene, camera);
    }
    if (!started) {
      started = begun = true;
      o.ready();
    }
  };
  const deal = (n: number, out: Pose) => {
    const d = 5,
      h = visH(d),
      w = h * camera.aspect,
      k = Math.min((h * 0.5) / CH, w * 0.27);
    const ox = ((camera.view?.offsetX ?? 0) / vw) * w,
      oy = ((camera.view?.offsetY ?? 0) / vh) * h;
    local(n * k * 1.16 + ox, h * 0.1 - oy, -d + (n === 0 ? 0.12 : 0), out);
    e1.set(rx, ry - n * 0.12, -n * 0.05);
    out.q.multiply(q1.setFromEuler(e1));
    out.s = k;
  };

  await warmUp(renderer, scene, camera);
  return {
    frame,
    free: (key, f) => {
      top[key] = f;
    },
    flip,
    shuffle,
    lift: (i) => {
      hover = i;
    },
    pickSuit: (i) => {
      active = i;
    },
    drawThree: (on) => {
      if (on && !threeOn) for (let i = 0; i < 3; i++) setTimeout(() => flick(0.5), i * 160);
      threeOn = on;
    },
    dispose() {
      dead = true;
      ro.disconnect();
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      removeEventListener("deviceorientation", tilt);
      scene.traverse((n) => {
        const m = n as THREE.Mesh;
        m.geometry?.dispose();
        const mt = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mt) ? mt : mt ? [mt] : []).forEach((q) => {
          (q as THREE.MeshStandardMaterial).map?.dispose();
          q.dispose();
        });
      });
      texs.forEach((t) => t.dispose());
      room.env.dispose();
      renderer.dispose();
      cv.remove();
      void P0;
    },
  };
}
