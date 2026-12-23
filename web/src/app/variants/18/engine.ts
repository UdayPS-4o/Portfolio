import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span, type createSound } from "../_shared/kit";
import { createReflections, warmUp } from "../_shared/three";
import { gloss, puff } from "./puff";
import { PROJECTS } from "../_shared/content";
import { C, FLOOR, balloonGeo, buildStops, ring, type Stop, type Toy } from "./toys";

const N = 12,
  SP = 17,
  /* the projects follow the name, the about page and three jobs */
  STOP_IDS = ["", "", "", "", "", ...PROJECTS.map((p) => p.id)];
const SKY = [
    "#ffd9e9",
    "#fff0b8",
    "#ffc9df",
    "#ffe7a6",
    "#c6f1f2",
    "#ffd3e6",
    "#bfeef0",
    "#ffe0b0",
    "#c9f2ee",
    "#fff0b8",
    "#ffd9e9",
    "#bdeef2",
  ],
  LOW = [
    "#8fe3ea",
    "#ffb9d6",
    "#a4e8ec",
    "#ffb0d2",
    "#ffe08a",
    "#a4e8ec",
    "#ffc3dc",
    "#a4e8ec",
    "#ffb9d6",
    "#a4e8ec",
    "#ffe59a",
    "#ffb9d6",
  ],
  MID = ["#ffdf8c", "#ff9fcd"],
  RIM: [string, string][] = [
    [C.aqua, C.white],
    [C.aqua, C.lemon],
    [C.tang, C.lemon],
    [C.pink, C.lemon],
    [C.aqua, C.pink],
    [C.aqua, C.white],
    [C.aqua, C.tang],
    [C.pink, C.tang],
    [C.tang, C.white],
    [C.lemon, C.tang],
    [C.aqua, C.pink],
    [C.pink, C.aqua],
  ];
export type Engine = {
  frame(step: number, dt: number, t: number): void;
  pressure(): number;
  pump(v: boolean): void;
  valve(): void;
  pop(): void;
  nudge(): void;
  /** the button on the card: turn the key, blow the horn and so on */ trick(): void;
  /** makes the balls of one skill group jump */ hop(group: number): void;
  /** for tests: a pixel where toy k of this stop can be touched, and how the toys are doing */ spot(
    k: number,
    valve?: boolean,
  ): [number, number] | null;
  state(): {
    stop: number;
    lift: number;
    toys: { name: string; x: number; y: number; fill: number; fly: number }[];
  };
  dispose(): void;
};

export async function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    fonts: [string, string];
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    say: (s: string) => void;
    dead: () => boolean;
  },
): Promise<Engine | null> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(28, 1, 1, 160),
    fog = new THREE.Fog("#ffd9e9", 34, 90);
  scene.fog = fog;
  const env = createReflections(
    renderer,
    (pm) => {
      const room = new THREE.Scene(),
        bm = (c: string, i = 1, side: THREE.Side = THREE.FrontSide) =>
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side });
      room.add(new THREE.Mesh(new THREE.BoxGeometry(40, 30, 40), bm("#c98fa6", 0.55, THREE.BackSide)));
      const put = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        room.add(b);
      };
      put(40, 1, 40, 0, -14, 0, bm("#5cc6d2", 0.8));
      put(18, 0.5, 12, 0, 14, 4, bm("#ffffff", 3.4));
      put(7, 13, 0.5, -13, 4, 18, bm("#ffffff", 6));
      put(4, 13, 0.5, 13, 5, 18, bm("#fff3d8", 5));
      put(0.5, 5, 22, 19, 3, 0, bm("#ffffff", 2.4));
      put(0.5, 9, 9, -19, 1, -3, bm("#ff9ccb", 2));
      return pm.fromScene(room, 0.015);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight("#fff4dd", 2.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  scene.add(sun, sun.target, new THREE.HemisphereLight("#ffffff", "#ffb0cf", 0.75));

  /* sky */
  const skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: skyU,
      depthTest: false,
      depthWrite: false,
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}",
      fragmentShader:
        "varying vec2 v;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(.0,.85,v.y)),1.);\n#include <colorspace_fragment>\n}",
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.add(sky);

  /* water with light running over it */
  const wt = { value: 0 },
    water = gloss({ color: "#2dbccb", roughness: 0.14 });
  water.onBeforeCompile = (s) => {
    s.uniforms.uT = wt;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW;uniform float uT;")
      .replace(
        "#include <color_fragment>",
        "#include <color_fragment>\nvec2 q=vW.xz*1.25;for(int i=1;i<4;i++){float f=float(i);q+=vec2(sin(q.y*1.3+uT*.7+f),cos(q.x*1.2-uT*.6+f*2.))*.55;}float c=pow(1.-abs(sin(q.x)*sin(q.y+1.)),7.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),c*.6);",
      );
  };
  const pools: THREE.Group[] = [],
    stripes = document.createElement("canvas");
  stripes.width = 512;
  stripes.height = 8;
  {
    const g = stripes.getContext("2d")!;
    for (let i = 0; i < 24; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#ff7fbb";
      g.fillRect((i * 512) / 24, 0, 22, 8);
    }
  }
  const hull = gloss({ map: new THREE.CanvasTexture(stripes) });
  hull.map!.colorSpace = THREE.SRGBColorSpace;
  const hullG = new THREE.SphereGeometry(1, 48, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    disc = new THREE.CircleGeometry(1, 56);
  const CLOCK = STOP_IDS.indexOf("ecommerce"),
    PAIR = STOP_IDS.indexOf("copytrading");
  /* the stopwatch stands on a stack of rings, the last stop is up on a cloud; everything else floats in a pool */
  const podium = () => {
    const g = new THREE.Group(),
      cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const c = cv.getContext("2d")!;
    for (let k = 0; k < 64; k++) {
      c.fillStyle = (k + Math.floor(k / 8)) % 2 ? "#ffffff" : "#ff7fbb";
      c.fillRect((k % 8) * 32, Math.floor(k / 8) * 32, 32, 32);
    }
    const map = new THREE.CanvasTexture(cv);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const top = new THREE.Mesh(disc, gloss({ map }));
    top.rotation.x = -Math.PI / 2;
    top.scale.setScalar(4.1);
    top.position.y = FLOOR;
    top.receiveShadow = true;
    g.add(top);
    for (let k = 0; k < 5; k++) {
      const r = ring(4.1 + k * 0.42, 0.62, k % 2 ? C.lemon : C.tang, k % 2 ? C.pink : C.white, 12);
      r.rotation.x = Math.PI / 2;
      r.rotation.z = k * 0.13;
      r.position.y = FLOOR - 0.3 - k * 1.08;
      g.add(r);
    }
    return g;
  };
  const island = () => {
    const LUMPS = 32,
      im = new THREE.InstancedMesh(
        new THREE.SphereGeometry(1, 30, 20),
        gloss({ color: "#eba9c8", roughness: 0.3, envMapIntensity: 0.7 }),
        LUMPS,
      ),
      p = new THREE.Object3D();
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    for (let k = 0; k < LUMPS; k++) {
      const a = k * 2.39996,
        d = Math.sqrt(k / LUMPS),
        s = 2.05 - d * 0.6 + Math.sin(k * 5.3) * 0.34;
      p.position.set(Math.cos(a) * d * 5.9, FLOOR - s * 0.72 - d * d * 0.7, Math.sin(a) * d * 4.6);
      p.scale.set(s * 1.1, s * 0.86, s);
      p.updateMatrix();
      im.setMatrixAt(k, p.matrix);
    }
    return im;
  };
  for (let i = 0; i < N; i++) {
    if (i === CLOCK || i === N - 1) {
      const g = new THREE.Group();
      g.add(i === CLOCK ? podium() : island());
      g.position.y = i * SP;
      pools.push(g);
      scene.add(g);
      continue;
    }
    const g = new THREE.Group(),
      big = i === 0,
      R = big ? 40 : 6.4,
      w = new THREE.Mesh(disc, water);
    w.scale.setScalar(R);
    w.rotation.x = -Math.PI / 2;
    w.position.y = FLOOR;
    w.receiveShadow = true;
    g.add(w);
    g.userData.wet = true;
    g.position.y = i * SP;
    if (!big) {
      const a = ring(6.5, 0.62, RIM[i][0], RIM[i][1], 14),
        b = ring(6.45, 0.5, RIM[i][1]),
        h = new THREE.Mesh(hullG, hull);
      a.rotation.x = b.rotation.x = Math.PI / 2;
      a.position.y = FLOOR + 0.25;
      b.position.y = FLOOR - 0.6;
      h.scale.set(6.4, 3.4, 6.4);
      h.position.y = FLOOR - 0.8;
      g.add(a, b, h);
    }
    pools.push(g);
    scene.add(g);
  }
  /* pool-party floats around the name */
  const floats: THREE.Object3D[] = [];
  for (const [x, z, R, a, b] of [
    [-9.5, -5, 1.5, C.lemon, C.tang],
    [10, -7, 1.9, C.pink, C.white],
    [-6, -13, 1.6, C.white, C.aqua],
    [6.5, 3.6, 0.95, C.tang, C.white],
    [-7.5, 3, 1.05, C.pink, C.lemon],
    [2, -16, 2, C.tang, C.lemon],
  ] as const) {
    const r = ring(R, R * 0.38, a, b, 6);
    r.rotation.x = Math.PI / 2;
    r.position.set(x, FLOOR + 0.12, z);
    pools[0].add(r);
    floats.push(r);
  }

  /* clouds and stray balloons, all the way up */
  const decor = new THREE.Group();
  scene.add(decor);
  const rnd = rng(4);
  const cloud = puff(
    6,
    3.2,
    "#ffffff",
    (g) => {
      g.fillStyle = "#ffffff";
      for (const [x, y, r] of [
        [-170, 40, 92],
        [-60, -30, 112],
        [80, -10, 122],
        [190, 50, 84],
      ]) {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
      g.beginPath();
      g.roundRect(-255, 30, 520, 104, 52);
      g.fill();
    },
    { fat: 0.8, n: 84, seam: "#ffe9f3", flange: 0.07 },
  );
  /* halfway between two stops hangs something to fly past: a star in a ring, a bunch of balloons, a rainbow */
  const star = puff(
      4.4,
      4.4,
      C.lemon,
      (g) => {
        g.fillStyle = g.strokeStyle = C.lemon;
        g.lineWidth = 60;
        g.beginPath();
        for (let k = 0; k < 10; k++) {
          const a = (k * Math.PI) / 5 - Math.PI / 2,
            r = k % 2 ? 78 : 168;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.closePath();
        g.fill();
        g.stroke();
      },
      { fat: 0.8, n: 64 },
    ),
    passing: THREE.Group[] = [];
  for (let i = 0; i < N - 1; i++) {
    const g = new THREE.Group();
    if (i % 3 === 0) {
      const s = star.g.clone();
      s.scale.setScalar(0.72);
      g.add(s, ring(2.35, 0.42, RIM[i][0], C.white, 9));
    } else if (i % 3 === 1) {
      const bunch = new THREE.InstancedMesh(balloonGeo, gloss({ color: "#ffffff" }), 24),
        p = new THREE.Object3D(),
        c = new THREE.Color(),
        ends: THREE.Vector3[] = [],
        knot = new THREE.Vector3(0, -3.3, 0);
      bunch.frustumCulled = false;
      for (let k = 0; k < 24; k++) {
        const y = 1 - (k / 23) * 1.55,
          r = Math.sqrt(Math.max(0, 1 - y * y));
        p.position.set(Math.cos(k * 2.4) * r * 1.75, y * 1.6 + 0.7, Math.sin(k * 2.4) * r * 1.75);
        p.scale.setScalar(0.62);
        p.rotation.set(0, 0, -p.position.x * 0.22);
        p.updateMatrix();
        bunch.setMatrixAt(k, p.matrix);
        bunch.setColorAt(k, c.set([C.pink, C.tang, C.lemon, C.aqua, C.white][k % 5]));
        ends.push(p.position.clone().setY(p.position.y - 0.8), knot);
      }
      g.add(
        bunch,
        new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(ends),
          new THREE.LineBasicMaterial({ color: "#c4126b" }),
        ),
      );
    } else {
      [C.pink, C.tang, C.lemon, C.aqua].forEach((c, k) => {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(3.1 - k * 0.56, 0.31, 18, 48, Math.PI),
          gloss({ color: c }),
        );
        arc.position.y = -1.3;
        g.add(arc);
      });
      for (const x of [-2.3, 2.3]) {
        const c = cloud.g.clone();
        c.scale.setScalar(0.5);
        c.position.set(x, -1.5, 0.45);
        g.add(c);
      }
    }
    g.position.set(0, (i + 0.5) * SP - 1.3, -1);
    passing.push(g);
    scene.add(g);
  }

  const drift: { o: THREE.Object3D; x: number; s: number }[] = [];
  for (let i = 0; i < 26; i++) {
    const c = cloud.g.clone(),
      side = i % 2 ? 1 : -1,
      z = -9 - rnd() * 14,
      x = side * (5 + rnd() * 9 - z * 0.25);
    c.traverse((m) => {
      m.castShadow = m.receiveShadow = false;
    });
    c.position.set(x, 3 + (i / 25) * (N * SP - 6) + rnd() * 3, z);
    c.scale.setScalar(0.8 + rnd() * 0.9);
    decor.add(c);
    drift.push({ o: c, x, s: rnd() * 9 });
  }
  const NB = 84,
    stray = new THREE.InstancedMesh(balloonGeo, gloss({ color: "#ffffff" }), NB),
    sd = Array.from({ length: NB }, (_, i) => ({
      x: (i % 2 ? 1 : -1) * (5.5 + rnd() * 13),
      y: 2 + (i / NB) * (N * SP),
      z: -4 - rnd() * 20,
      s: 0.35 + rnd() * 0.6,
      p: rnd() * 9,
    })),
    tmp = new THREE.Object3D(),
    col = new THREE.Color();
  stray.frustumCulled = false;
  sd.forEach((_, i) => stray.setColorAt(i, col.set([C.pink, C.tang, C.lemon, C.aqua][i % 4])));
  decor.add(stray);

  /* drops off the water, and scraps of vinyl from a pop */
  const DROPS = 54,
    drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), gloss({ color: "#ffffff" }), DROPS),
    dp = Array.from({ length: DROPS }, () => ({
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      life: 0,
      size: 0,
    }));
  drops.frustumCulled = false;
  drops.setColorAt(0, col.set("#ffffff"));
  let nextDrop = 0,
    wetDrops = true;
  scene.add(drops);
  const burst = (at: THREE.Vector3, n: number, power: number, color: string, up: number) => {
    for (let i = 0; i < n; i++) {
      const d = dp[nextDrop],
        a = Math.random() * 7;
      drops.setColorAt(nextDrop, col.set(i % 3 ? color : "#ffffff"));
      nextDrop = (nextDrop + 1) % DROPS;
      d.p.copy(at);
      d.v.set(Math.cos(a) * power, up + Math.random() * power, Math.sin(a) * power * 0.7);
      d.life = 1.4;
      d.size = 0.06 + Math.random() * 0.09;
    }
    drops.instanceColor!.needsUpdate = true;
    wetDrops = true;
  };
  const dropStep = (dt: number) => {
    if (!wetDrops) return;
    wetDrops = false;
    tmp.rotation.set(0, 0, 0);
    dp.forEach((d, i) => {
      if (d.life > 0) {
        wetDrops = true;
        d.life -= dt;
        d.v.y -= 17 * dt;
        d.p.addScaledVector(d.v, dt);
        if (d.p.y < FLOOR + cur * SP) d.life = 0;
      }
      tmp.position.copy(d.p);
      tmp.scale.setScalar(d.life > 0 ? d.size * Math.min(1, d.life * 3) : 0);
      tmp.updateMatrix();
      drops.setMatrixAt(i, tmp.matrix);
    });
    drops.instanceMatrix.needsUpdate = true;
  };

  const stops: Stop[] = [],
    picks: THREE.Object3D[][] = [];
  /* ---- which stop the visitor is at ---- */
  let cur = 0;
  for (const [i, make] of buildStops(o.fonts).entries()) {
    const s = make();
    s.g.position.y = i * SP;
    stops.push(s);
    picks.push(s.toys.map((t) => t.g));
    scene.add(s.g);
    await new Promise((r) => setTimeout(r, 0));
    if (o.dead()) {
      env.dispose();
      renderer.dispose();
      return null;
    }
  }

  /* ---- camera framing ---- */
  let W = 1,
    H = 1,
    IH = 1,
    dead = false;
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(W, H, false);
    },
    { min: 0.6, max: 1.75 },
  );
  const touch = matchMedia("(pointer: coarse)").matches,
    frames = stops.map(() => ({ d: 20, cx: 0, cy: 0 }));
  const resize = (first = false) => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    if (!first && touch && w === W && Math.abs(h - H) < 120) return;
    W = w;
    H = h;
    IH = innerHeight;
    camera.aspect = W / H;
    renderer.setSize(W, H, false);
    const side = IH <= 520 && W > IH * 1.3, // a phone on its side
      phone = !side && (W <= 860 || W <= H),
      tan = Math.tan((camera.fov * Math.PI) / 360);
    const signs = canvas.parentElement!.querySelectorAll<HTMLElement>("main > section");
    stops.forEach((s, i) => {
      const cw = Math.min(450, W * 0.38),
        r = side
          ? { x: W * 0.46 + 28, w: W * 0.54 - 42, y: 58, h: IH - 170 }
          : phone
            ? {
                x: 8,
                w: W - 16,
                y: 60,
                h: Math.max(130, (signs[i]?.dataset.open ? IH * 0.5 : signs[i]?.offsetTop || IH * 0.45) - 74),
              }
            : i === 0
              ? { x: 90, w: W - 130, y: 30, h: IH - 330 }
              : i % 2
                ? { x: 190 + cw + 16, w: W - cw - 226, y: 34, h: IH - 92 }
                : { x: 116, w: W - cw - 48 - 136, y: 34, h: IH - 92 };
      const sw = phone ? (s.pw ?? s.w) : s.w,
        sh = phone ? (s.ph ?? s.h) : s.h;
      frames[i] = {
        d: Math.max((sh * H) / (r.h * 2 * tan), (sw * H) / (r.w * 2 * tan)) + 1,
        cx: r.x + r.w / 2,
        cy: r.y + r.h / 2,
      };
    });
  };
  resize(true);
  const onR = () => resize();
  addEventListener("resize", onR);

  /* ---- play ---- */
  let pumping = false,
    blows = 0,
    lift = 0,
    liftV = 0,
    lifted = 0, // seconds left in the air
    intro = 0,
    tilt = 0,
    frameNo = 0,
    nextPop = 0,
    hissT = 0,
    shock = 0;
  const ray = new THREE.Raycaster(),
    ptr = new THREE.Vector2(9, 9),
    plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
    hit = new THREE.Vector3(),
    q = new THREE.Vector3(),
    grab = new THREE.Vector3();
  const hits: THREE.Intersection[] = [];
  let held: Toy | null = null,
    heldBy = -1,
    stirred = false,
    hover: Toy | null = null,
    downAt = 0,
    downX = 0,
    downY = 0,
    moved = 0, // how far the finger has been from where it went down
    onValve = false,
    inside = false;
  const pick = () => {
    ray.setFromCamera(ptr, camera);
    hits.length = 0;
    const h = ray.intersectObjects(picks[cur], true, hits)[0];
    if (!h) return null;
    let n: THREE.Object3D | null = h.object,
      v = false;
    while (n && !n.userData.toy) {
      if (n.userData.valve) v = true;
      n = n.parent;
    }
    return n ? { toy: n.userData.toy as Toy, point: h.point, object: h.object, valve: v } : null;
  };
  const at = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
  };
  const popToy = (t: Toy) => {
    if (t.fly > 0) return;
    t.fly = 1.5;
    t.extra = 0;
    t.v.set((Math.random() - 0.5) * 14, 11, 3);
    t.w.set(3, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 22);
    shock = 1;
    q.copy(t.p).setY(t.p.y + cur * SP);
    burst(q, t.pit ? 5 : 12, 5, "#ff8fc5", 3);
    o.sound.noise({ dur: 0.16, freq: 900, type: "lowpass", gain: 0.7 });
    o.sound.tone(190, { to: 45, dur: 0.2, gain: 0.4 });
    o.sound.noise({ dur: 1.1, freq: 2600, to: 500, q: 3, gain: 0.25, delay: 0.1 });
  };
  const leak = (t: Toy) => {
    if (t.fly > 0) return;
    t.leak = 1.5;
    t.extra = 0;
    o.sound.noise({ dur: 1.3, freq: 3400, to: 900, q: 2, gain: 0.25 });
  };
  const squeak = (g = 0.12) =>
    o.sound.tone(520 + Math.random() * 300, { to: 900, dur: 0.09, gain: g, type: "triangle" });
  const down = (e: PointerEvent) => {
    if (held || !e.isPrimary || e.button) return; // one finger or the main button, nothing else
    at(e);
    inside = true;
    const h = pick();
    if (!h) return;
    held = h.toy;
    heldBy = e.pointerId;
    onValve = h.valve;
    downAt = performance.now();
    downX = e.clientX;
    downY = e.clientY;
    moved = 0;
    plane.constant = -h.point.z;
    stops[cur].g.worldToLocal(grab.copy(h.point)).sub(held.p);
    hit.copy(h.point);
    if (e.pointerType !== "touch") canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
    squeak();
    held.fv -= 1.6;
  };
  const move = (e: PointerEvent) => {
    if (held ? e.pointerId !== heldBy : !e.isPrimary) return;
    stirred = true;
    at(e);
    inside = true;
    // not movementX: some phones leave it at zero, and then a quick flick would count as a click
    moved = Math.max(moved, Math.hypot(e.clientX - downX, e.clientY - downY));
  };
  const release = (click: boolean) => {
    const t = held;
    held = null;
    canvas.style.cursor = "";
    if (!t) return;
    if (click && moved < 9 && performance.now() - downAt < 450) {
      if (onValve) {
        leak(t);
        o.say(`${t.name} is letting its air out.`);
      } else {
        t.fv += 5;
        t.v.y += t.fixed ? 0 : 3.4;
        t.w.z += (Math.random() - 0.5) * 3;
        stops[cur].poke?.(t);
        if (t.pit) o.say(t.name);
        if (t.fixed)
          ((t.fv += 2),
            stops[cur].toys.forEach((x) => {
              x.extra = Math.min(1.5, x.extra + 0.14);
            }));
        squeak(0.2);
      }
    } else {
      t.loose = 2.6;
      o.sound.noise({ dur: 0.2, freq: 700, to: 300, gain: 0.12 });
    }
  };
  const away = () => {
      inside = false;
      hover = null;
      ptr.set(9, 9);
    },
    up = (e: PointerEvent) => {
      if (held && e.pointerId !== heldBy) return;
      release(true);
      if (e.pointerType === "touch") away();
    },
    cancel = (e: Event) => {
      if (held && e instanceof PointerEvent && e.pointerId !== heldBy) return;
      release(false);
      away();
    },
    lost = (e: PointerEvent) => {
      if (held) cancel(e);
    },
    leave = () => {
      if (!held) away();
    };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("lostpointercapture", lost);
  addEventListener("blur", cancel);
  canvas.addEventListener("pointerleave", leave);

  const airAt = (d: number) => smooth(1 - span(Math.abs(d), 0.2, 0.46));
  function toyStep(s: Stop, i: number, t: Toy, k: number, base: number, dt: number, time: number) {
    if (pumping && i === cur && !t.fixed && t.fly <= 0) {
      t.extra += dt * 0.42 * (1 + 0.12 * Math.sin(k * 7));
      if (t.extra > 0.62 + k * 0.012) {
        if (s.toys.every((x) => x.fixed || x.fly > 0 || x.extra > 0.45)) blow(s);
        else popToy(t);
      }
    } else if (t.fly <= 0) t.extra = Math.max(0, t.extra - dt * 0.09);
    if (t.leak > 0) t.leak -= dt;
    const want = t.fixed ? 1 : t.fly > 0 || t.leak > 0 ? 0.05 : base * (1 + t.extra),
      lam = t.fly > 0 ? 26 : 60;
    t.fv += ((want - t.fill) * lam - t.fv * (t.leak > 0 ? 16 : 7)) * dt;
    t.fill = clamp(t.fill + t.fv * dt, 0.03, 1.9);
    const mine = held === t;
    if (mine) {
      ray.setFromCamera(ptr, camera);
      if (ray.ray.intersectPlane(plane, hit)) {
        q.copy(hit);
        s.g.worldToLocal(q).sub(grab);
        if (!t.fixed) {
          const z = t.p.z;
          t.v.set((q.x - t.p.x) * 13, (q.y - t.p.y) * 13, 0).clampLength(0, 46);
          t.p.addScaledVector(t.v, dt);
          t.p.z = z;
          t.w.z += (-t.v.x * 0.12 - t.w.z) * 0.2;
        }
      }
    } else if (t.fixed) t.p.copy(t.home);
    else {
      if (t.loose > 0) t.loose -= dt;
      if (t.fly > 0) {
        t.fly -= dt;
        const a = time * 11 + k;
        t.v.x += Math.cos(a) * 95 * dt;
        t.v.y += (Math.sin(a * 0.7) * 60 + 6) * dt;
        t.w.z += Math.sin(a) * 60 * dt;
      }
      const free = t.loose > 0 || t.fly > 0,
        bob = t.pit || o.reduced ? 0 : Math.sin(time * 0.9 + (t.rides ? 0 : k * 1.7) + i) * 0.13;
      if (free) t.v.y -= (t.fly > 0 ? 2 : 13) * dt;
      else {
        const c = t.pit ? 26 : 30,
          dd = t.pit ? 6 : 5;
        t.v.x += ((t.home.x - t.p.x) * c - t.v.x * dd) * dt;
        t.v.y += ((t.home.y + bob - t.p.y) * c - t.v.y * dd) * dt;
        t.v.z += ((t.home.z - t.p.z) * c - t.v.z * dd) * dt;
      }
      t.p.addScaledVector(t.v, dt);
      const lo = FLOOR + t.r * Math.min(1, t.fill);
      if (free && t.p.y < lo) {
        t.p.y = lo;
        if (t.v.y < -1.5) {
          t.fv -= t.v.y * -0.32;
          o.sound.tone(150, { to: 90, dur: 0.12, gain: 0.16 });
          if (pools[i].userData.wet && t.v.y < -3) {
            q.set(t.p.x, i * SP + FLOOR + 0.1, t.p.z);
            burst(q, 9, Math.min(5, -t.v.y * 0.4), "#8cf0fa", 2);
            o.sound.noise({ dur: 0.3, freq: 1800, to: 600, gain: 0.14 });
          }
        }
        t.v.y = Math.abs(t.v.y) * 0.74;
        t.v.x *= 0.96;
      }
      const wall = i ? 5.6 : 7;
      if (free && Math.abs(t.p.x) > wall) {
        t.p.x = Math.sign(t.p.x) * wall;
        t.v.x *= -0.8;
        t.fv -= 1.5;
      }
      if (free && t.p.y > 6) {
        t.p.y = 6;
        t.v.y = -Math.abs(t.v.y) * 0.5;
      }
      t.p.z = clamp(t.p.z, -4, 4);
    }
    const back = t.loose > 0 || mine ? 1.5 : t.fly > 0 ? 0 : 26;
    t.w.x += (-t.rot.x * back - t.w.x * 4) * dt;
    t.w.y += (-t.rot.y * back - t.w.y * 4) * dt;
    t.w.z += (-t.rot.z * back - t.w.z * (back > 9 ? 4 : 1)) * dt;
    t.rot.addScaledVector(t.w, dt);
    const u = t.fill,
      uu = Math.min(1, u);
    t.g.position.copy(t.p);
    t.g.rotation.set(t.lean.x + t.rot.x, t.lean.y + t.rot.y + (t.pit ? 0 : tilt), t.lean.z + t.rot.z);
    if (t.air) {
      t.air.uAir.value = u * (u > 1 ? 1.12 : 1);
      const a = t.fly > 0 || t.loose > 0 ? 0 : 1.32 * Math.pow(1 - uu, 0.8),
        hh = t.h / 2;
      t.inner.rotation.x = -a;
      t.inner.position.set(
        0,
        hh * Math.cos(a) - hh + (FLOOR + 0.12 + hh - t.home.y) * (1 - uu) * (t.fly > 0 ? 0 : 1),
        -hh * Math.sin(a),
      );
      t.inner.scale.setScalar(1 + Math.max(0, u - 1) * 0.16);
      const pk = t.air.uPoke.value,
        on = (hover === t || mine) && inside ? 0.55 : 0;
      pk.z = damp(pk.z, on, 9, dt);
    } else {
      const sq = clamp(u, 0.1, 1.7),
        wd = t.fixed ? 1 : u < 1 ? 1 + (1 - u) * 0.25 : 1 + (u - 1) * 0.55;
      t.inner.scale.set(wd, t.fixed ? 1 : u > 1 ? wd : sq, wd);
      t.inner.position.y = t.fixed ? 0 : -(1 - uu) * (t.p.y - FLOOR - 0.1) * (t.fly > 0 ? 0 : 0.92);
    }
  }
  function blow(s: Stop) {
    s.toys.forEach((t) => {
      if (!t.fixed) popToy(t);
    });
    pumping = false;
    if (s === stops[0]) {
      blows++;
      if (blows >= 3 && lifted <= 0) {
        lifted = 9;
        liftV = 0;
        o.say("Three pops. The whole pool is taking off.");
        [262, 330, 392, 523, 659].forEach((f, i) =>
          o.sound.tone(f, { delay: 0.3 + i * 0.12, dur: 0.6, gain: 0.18 }),
        );
      } else if (lifted <= 0)
        o.say(blows === 1 ? "Pop. It can take two more." : "Pop again. One more and something gives.");
    } else o.say("Too much air. Give it a second to refill.");
  }

  const ca = new THREE.Color(),
    cb = new THREE.Color();
  const api: Engine = {
    frame(step, dt, t) {
      gov.sample(dt);
      frameNo++;
      if (o.reduced) step = Math.round(step);
      intro = Math.min(1, intro + dt / 1.1);
      const still = o.reduced,
        T = still ? 0 : t; // the clock for everything that moves by itself
      wt.value = T;
      tilt = damp(tilt, still || ptr.x > 2 ? 0 : ptr.x * 0.14, 6, dt);
      const n = clamp(Math.round(step), 0, N - 1);
      if (n !== cur) {
        cur = n;
        pumping = false;
        if (held) release(false);
        hover = null;
        o.sound.noise({ dur: 0.5, freq: 500, to: 1500, gain: 0.12 });
      }
      const i0 = clamp(Math.floor(step), 0, N - 2),
        f = smooth(span(step - i0, 0.2, 0.8)),
        A = frames[i0],
        B = frames[i0 + 1],
        y = (i0 + f) * SP,
        mid = Math.sin(f * Math.PI),
        cy = lerp(stops[i0].cy ?? 0, stops[i0 + 1].cy ?? 0, f),
        d = lerp(A.d, B.d, f) + mid * 3,
        side = i0 % 2 ? -1 : 1,
        SA = stops[i0],
        SB = stops[i0 + 1],
        az = lerp(SA.az ?? 0, SB.az ?? 0, f) + Math.sin(T * 0.25) * 0.03 + side * mid * 0.5,
        el = lerp(SA.el ?? 0.17, SB.el ?? 0.17, f) - mid * 0.12;
      if (lifted > 0 && (lifted -= dt) <= 0) blows = 0;
      if (lifted > 0) liftV += (1.5 - liftV) * dt;
      else liftV += (-lift * 3 - liftV * 2.4) * dt;
      lift = Math.max(0, Math.min(2.4, lift + liftV * dt));
      shock *= Math.exp(-7 * dt);
      const sh = o.reduced ? 0 : shock * Math.sin(t * 70) * 0.12;
      camera.position.set(
        Math.sin(az) * Math.cos(el) * d + sh,
        y + cy + Math.sin(el) * d,
        Math.cos(az) * Math.cos(el) * d,
      );
      camera.lookAt(sh, y + cy, 0);
      camera.setViewOffset(W, H, W / 2 - lerp(A.cx, B.cx, f), H / 2 - lerp(A.cy, B.cy, f), W, H);
      camera.updateMatrixWorld();
      skyU.a.value.set(SKY[i0]).lerp(ca.set(SKY[i0 + 1]), f);
      skyU.b.value.set(LOW[i0]).lerp(cb.set(LOW[i0 + 1]), f);
      skyU.a.value.lerp(ca.set(MID[0]), mid * 0.75); // two pastels mixed go grey, so the way up glows instead
      skyU.b.value.lerp(cb.set(MID[1]), mid * 0.75);
      fog.color.copy(skyU.b.value).lerp(skyU.a.value, 0.35);
      fog.near = d + 9;
      fog.far = d + 52;
      sun.position.set(-6, cur * SP + 13, 11);
      sun.target.position.set(0, cur * SP - 1, 0);
      if (inside && !held && !touch && (stirred || frameNo % 8 === 0)) {
        stirred = false;
        const h = pick(),
          was = hover;
        hover = h?.toy ?? null;
        canvas.style.cursor = hover ? "grab" : "";
        if (hover && hover !== was) {
          squeak(0.05);
          if (!hover.air) hover.fv -= 2.2;
        }
        if (h && hover?.air) {
          q.copy(h.point);
          hover.inner.worldToLocal(q);
          const pk = hover.air.uPoke.value;
          pk.x = damp(pk.x, q.x, 14, dt);
          pk.y = damp(pk.y, q.y, 14, dt);
        }
      } else if (!held && !inside) hover = null;
      else if (held?.air) {
        q.copy(grab);
        held.air.uPoke.value.x = q.x;
        held.air.uPoke.value.y = q.y;
      }
      if (pumping) {
        hissT -= dt;
        if (hissT < 0) {
          hissT = 0.24;
          o.sound.noise({ dur: 0.2, freq: 900 + api.pressure() * 900, q: 1.5, gain: 0.16 });
        }
      }
      stops.forEach((s, i) => {
        const near = Math.abs(i - step) < 0.86;
        s.g.visible = pools[i].visible = near;
        if (!near) return;
        const base = airAt(i - step) * (i === 0 ? smooth(intro) : 1);
        const c = Math.min(dt, 0.034),
          subs = Math.min(3, Math.ceil(dt / 0.034));
        for (let z = 0; z < subs; z++) {
          s.toys.forEach((x, k) => toyStep(s, i, x, k, base, subs === 1 ? dt : c, t));
          if (i === cur) {
            const L = s.toys;
            for (let a = 0; a < L.length; a++)
              for (let b = a + 1; b < L.length; b++) {
                const p = L[a],
                  r = L[b];
                if (!p.pit && p.loose <= 0 && r.loose <= 0 && p !== held && r !== held) continue;
                if (p.fly > 0 || r.fly > 0) continue;
                const dx = r.p.x - p.p.x,
                  dy = r.p.y - p.p.y,
                  dz = p.pit ? r.p.z - p.p.z : 0,
                  m = (p.r * Math.min(1.2, p.fill) + r.r * Math.min(1.2, r.fill)) * (p.pit ? 0.96 : 0.82),
                  l = Math.hypot(dx, dy, dz) || 1;
                if (l < m) {
                  const g = ((m - l) / l) * (p.pit ? 9 : 26);
                  p.v.x -= dx * g * 0.2;
                  p.v.y -= dy * g * 0.2;
                  r.v.x += dx * g * 0.2;
                  r.v.y += dy * g * 0.2;
                  if (p.pit) {
                    p.v.z -= dz * g * 0.2;
                    r.v.z += dz * g * 0.2;
                  }
                }
              }
          }
        }
        if (i === PAIR) {
          const a = s.toys[0],
            b = s.toys[1],
            lead = held === b ? b : a,
            fol = lead === a ? b : a;
          if (held === lead || lead.loose > 0 || lead.fly > 0 || lead.leak > 0) {
            const m = 1 - Math.exp(-7 * dt);
            fol.p.x += (fol.home.x + (lead.p.x - lead.home.x) * 0.8 - fol.p.x) * m;
            fol.p.y += (fol.home.y + (lead.p.y - lead.home.y) - fol.p.y) * m;
            fol.v.multiplyScalar(0.8);
            fol.extra = lead.extra;
            if (lead.leak > 0.2 && fol.leak <= 0) fol.leak = lead.leak;
          }
        }
        s.g.position.y = i * SP + (i ? 0 : lift);
        s.tick?.(T, dt, s.toys[0].fill, still);
      });
      if (!o.reduced) {
        floats.forEach((r, i) => {
          r.position.y = FLOOR + 0.12 + Math.sin(t + i) * 0.07 + lift * (0.7 + (i % 3) * 0.3);
          r.rotation.y = Math.sin(t * 0.7 + i) * 0.08;
          r.rotation.z = t * 0.12 + i;
        });
        drift.forEach((c) => {
          c.o.position.x = c.x + Math.sin(t * 0.12 + c.s) * 0.9;
          c.o.visible = Math.abs(c.o.position.y - y) < 16;
        });
      }
      sd.forEach((b, i) => {
        const by = b.y + Math.sin(T * 0.5 + b.p) * 0.5 + lift * (b.y < 20 ? 1.6 : 0);
        tmp.position.set(b.x + Math.sin(T * 0.2 + b.p) * 0.4, by, b.z);
        tmp.scale.setScalar(Math.abs(by - y) < 17 ? b.s : 0);
        tmp.rotation.z = Math.sin(T * 0.6 + b.p) * 0.13;
        tmp.updateMatrix();
        stray.setMatrixAt(i, tmp.matrix);
      });
      stray.instanceMatrix.needsUpdate = true;
      passing.forEach((g, i) => {
        const off = step - i - 0.5;
        g.visible = Math.abs(off) < 0.42;
        g.rotation.y = off * (i % 3 === 2 ? 1.4 : 5) - side * 0.3;
        g.scale.setScalar(0.4 + 0.6 * smooth(1 - span(Math.abs(off), 0.14, 0.4)));
      });
      dropStep(dt);
      renderer.render(scene, camera);
    },
    pressure: () => {
      let m = 0;
      for (const t of stops[cur].toys) if (!t.fixed) m = Math.max(m, t.fill);
      return m;
    },
    pump(v) {
      pumping = v;
    },
    valve() {
      stops[cur].toys.forEach((t) => {
        if (!t.fixed) leak(t);
      });
      o.say("Valve open. It fills up again by itself.");
    },
    pop() {
      const L = stops[cur].toys.filter((t) => !t.fixed);
      const t = L[nextPop++ % L.length];
      popToy(t);
      o.say(`${t.name} popped. It will be back.`);
    },
    nudge() {
      stops[cur].toys.forEach((t) => {
        t.v.y += 6;
        t.fv += 4;
      });
      squeak(0.2);
    },
    trick() {
      const s = stops[cur];
      if (s.trick) s.trick();
      else s.poke?.(s.toys[0]);
      squeak(0.2);
      if (cur === 2) {
        // the ship's horn
        o.sound.tone(116, { dur: 0.9, gain: 0.3, type: "sawtooth" });
        o.sound.tone(146, { dur: 0.9, gain: 0.2, type: "sawtooth" });
      }
    },
    hop(group) {
      stops[cur].toys.forEach((t, k) => {
        if (t.group !== group) return;
        t.v.y += 9 + (k % 4);
        t.fv += 3;
        t.rot.y = Math.PI * 2;
      });
      squeak(0.2);
    },
    spot(k, valve) {
      const t = stops[cur].toys[k],
        b = canvas.getBoundingClientRect(),
        was = ptr.clone();
      let found: [number, number] | null = null;
      // feel around the middle of the toy until a pixel really hits it
      q.copy(t.p).setY(t.p.y + stops[cur].g.position.y);
      if (valve)
        t.g.traverse((x) => {
          if (x.userData.valve) x.getWorldPosition(q);
        });
      q.project(camera);
      for (let n = 0; n < 1600 && !found; n++) {
        const a = n * 2.39996,
          d = Math.sqrt(n) * (valve ? 0.022 : 0.009),
          x = q.x + (Math.cos(a) * d) / camera.aspect,
          y = q.y + Math.sin(a) * d;
        if (Math.abs(x) > 0.98 || Math.abs(y) > 0.98) continue;
        const px = b.left + ((x + 1) / 2) * b.width,
          py = b.top + ((1 - y) / 2) * b.height;
        if (document.elementFromPoint(px, py) !== canvas) continue;
        ptr.set(x, y);
        const h = pick();
        if (h && h.toy === t && h.valve === !!valve) found = [px, py];
      }
      ptr.copy(was);
      return found;
    },
    state: () => ({
      stop: cur,
      lift,
      toys: stops[cur].toys.map((t) => ({ name: t.name, x: t.p.x, y: t.p.y, fill: t.fill, fly: t.fly })),
    }),
    dispose() {
      if (dead) return;
      dead = true;
      removeEventListener("resize", onR);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("lostpointercapture", lost);
      removeEventListener("blur", cancel);
      canvas.removeEventListener("pointerleave", leave);
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        (x as THREE.InstancedMesh).isInstancedMesh && (x as THREE.InstancedMesh).dispose();
        const l = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        l.forEach((y) => {
          (y as THREE.MeshStandardMaterial).map?.dispose();
          y.dispose();
        });
      });
      env.dispose();
      renderer.dispose();
    },
  };
  await warmUp(renderer, scene, camera, 5000);
  if (o.dead()) {
    api.dispose();
    return null;
  }
  return api;
}
