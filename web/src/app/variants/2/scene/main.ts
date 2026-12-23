import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clamp, createDprGovernor, damp, lerp, smooth, span, type createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { buildTruck } from "./truck";
import { buildWorld, ground, rest } from "./world";
import { C, HUES, canvas, sign, type Fonts } from "./paint";
import { STOPS, cur, heading, pitch, roadX, roadY, sample } from "./road";

type Snd = ReturnType<typeof createSound>;
export type SceneState = { doors: boolean; lights: boolean; dancing: boolean };
export type SceneApi = {
  frame(dt: number, t: number, p: number, vel: number): void;
  horn(): void;
  lights(): void;
  doors(): void;
  pick(i: number): void;
  dispose(): void;
};

const hex = (s: string) => new THREE.Color(s);
type Phase = {
  p: number;
  top: THREE.Color;
  mid: THREE.Color;
  low: THREE.Color;
  sun: THREE.Color;
  hill: THREE.Color;
  key: THREE.Color;
  ki: number;
  amb: number;
  el: number;
  night: number;
};
const ph = (
  p: number,
  top: string,
  mid: string,
  low: string,
  sun: string,
  hill: string,
  key: string,
  ki: number,
  amb: number,
  el: number,
  night: number,
): Phase => ({
  p,
  top: hex(top),
  mid: hex(mid),
  low: hex(low),
  sun: hex(sun),
  hill: hex(hill),
  key: hex(key),
  ki,
  amb,
  el,
  night,
});
const PHASES: Phase[] = [
  ph(0, "#3fb4e6", "#ffd873", "#ffe9b0", "#ff5a2a", "#4aa58a", "#ffe3b0", 2.7, 1.75, 0.2, 0),
  ph(0.2, "#1f9be0", "#8fd8f2", "#e6f6e2", "#fff2c0", "#4c9f8e", "#fff4dc", 3, 1.85, 0.42, 0),
  ph(0.4, "#0f8ddb", "#7fd3f5", "#e9f7ea", "#fff7d0", "#56a08a", "#fffaf0", 3.1, 1.9, 0.52, 0),
  ph(0.48, "#1f9fdc", "#a6e0e4", "#fff0b4", "#ffe07a", "#6fa05c", "#fff0cc", 3, 1.85, 0.4, 0),
  ph(0.55, "#2f9bd6", "#ffd28a", "#ffe0a0", "#ff8a1f", "#b0705a", "#ffd9a0", 2.9, 1.75, 0.28, 0),
  ph(0.68, "#ff7f8f", "#ff9a5a", "#ffc46a", "#d7001f", "#a8406a", "#ffb27a", 2.6, 1.6, 0.13, 0.15),
  ph(0.78, "#5c3a7a", "#ff4f7a", "#ff9a55", "#ffb400", "#6a2f5c", "#ff9a7a", 1.9, 1.35, 0.06, 0.55),
  ph(0.88, "#07224f", "#0d4a86", "#e0567f", "#fff4dc", "#10305c", "#a9c4ff", 1.25, 1.1, 0.5, 1),
  ph(1, "#051a40", "#0a3a70", "#c9486f", "#fff4dc", "#0c2850", "#b5ccff", 1.2, 1.1, 0.5, 1),
];

export async function createScene(
  cv: HTMLCanvasElement,
  f: Fonts,
  snd: Snd,
  o: {
    reduced: boolean;
    free: { on: boolean; at: [number, number][] };
    onState(s: SceneState): void;
    onPick(i: number): void;
  },
): Promise<SceneApi> {
  const renderer = new THREE.WebGLRenderer({
    canvas: cv,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(40, 1, 0.8, 900);
  scene.fog = new THREE.Fog("#ffe9b0", 60, 330);
  const env = createReflections(
    renderer,
    (p) => p.fromScene(new RoomEnvironment(renderer), 0.04),
    () => [scene],
  );
  scene.environment = env.texture;
  await rest();
  const W = await buildWorld(f);
  await rest();
  const T = buildTruck(f);
  await rest();
  scene.add(W.root, T.root);
  T.root.traverse((x) => {
    const m = (x as THREE.Mesh).material;
    for (const k of Array.isArray(m) ? m : m ? [m] : [])
      if (k instanceof THREE.MeshStandardMaterial) k.envMapIntensity = k.metalness > 0.5 ? 1.1 : 0.28;
  });
  const hemi = new THREE.HemisphereLight("#fff", "#d8a060", 1.7),
    key = new THREE.DirectionalLight("#fff", 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.05;
  {
    const s = key.shadow.camera;
    s.left = -17;
    s.right = 17;
    s.top = 17;
    s.bottom = -17;
    s.near = 1;
    s.far = 90;
  }
  scene.add(hemi, key, key.target);

  /* painted sky */
  const U = {
    top: { value: hex("#fff") },
    mid: { value: hex("#fff") },
    low: { value: hex("#fff") },
    sunC: { value: hex("#fff") },
    hill: { value: hex("#fff") },
    sun: { value: new THREE.Vector3(0, 0.2, -1) },
    night: { value: 0 },
    t: { value: 0 },
  };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(800, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms: U,
      vertexShader:
        "varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `
    varying vec3 v; uniform vec3 top,mid,low,sunC,hill,sun; uniform float night,t;
    float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    void main(){ vec3 d=normalize(v); float e=d.y; vec3 c=mix(low,mid,smoothstep(.0,.2,e)); c=mix(c,top,smoothstep(.16,.62,e));
      vec3 s=normalize(sun), rt=normalize(cross(s,vec3(0.,1.,0.))), up=cross(rt,s); vec2 q=vec2(dot(d,rt),dot(d,up)); float fr=step(0.,dot(d,s)), l=length(q), a=atan(q.y,q.x);
      float ray=smoothstep(-.12,.12,sin(a*18.+t*.12)); c=mix(c,mix(c,sunC,.55),ray*fr*(1.-smoothstep(.12,.95,l))*(1.-night)*.75);
      float R=mix(.105,.05,night); float pet=R*1.36+.012*sin(a*16.); c=mix(c,mix(vec3(1.,.95,.84),c,night),fr*(1.-smoothstep(pet,pet+.003,l))); c=mix(c,sunC,fr*(1.-smoothstep(R,R+.003,l)));
      c=mix(c,mix(sunC,vec3(1.,.72,.1),.8),fr*(1.-night)*(1.-smoothstep(.003,.006,abs(l-R*.72))));
      vec2 g=vec2(atan(d.x,d.z)*46.,asin(e)*46.); vec2 id=floor(g); float st=h1(id); vec2 o=fract(g)-.5-(vec2(h1(id+3.),h1(id+7.))-.5)*.6; float tw=.6+.4*sin(t*2.+st*60.); float star=step(.9,st)*smoothstep(.12,.02,min(length(o),abs(o.x*o.y)*18.+length(o)*.5))*tw; c+=star*night*vec3(1.,.9,.7)*smoothstep(.04,.2,e);
      float az=atan(d.x,-d.z); float m1=.055+.035*abs(sin(az*7.))+.02*sin(az*19.); float m2=.02+.03*abs(sin(az*11.+1.)); c=mix(c,mix(hill,low,.45),1.-smoothstep(m1,m1+.002,e)); c=mix(c,hill,1.-smoothstep(m2,m2+.002,e)); c=mix(c,low,1.-smoothstep(-.02,.012,e));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);

  /* birds */
  const BN = 34,
    bird = new Float32Array(BN * 7),
    part = (g: THREE.BufferGeometry, k: number) => {
      const n = g.toNonIndexed(),
        c = new Float32Array(n.attributes.position.count * 3).fill(k);
      n.setAttribute("color", new THREE.BufferAttribute(c, 3));
      return n;
    };
  const birdG = mergeGeometries([
    part(new THREE.SphereGeometry(0.13, 9, 7).scale(1, 0.95, 1.55), 0.92),
    part(new THREE.SphereGeometry(0.09, 8, 6).translate(0, 0.13, -0.18), 1),
    part(new THREE.ConeGeometry(0.035, 0.12, 5).rotateX(-Math.PI / 2).translate(0, 0.12, -0.3), 0.12),
    part(new THREE.BoxGeometry(0.1, 0.02, 0.26).rotateX(0.22).translate(0, 0, 0.27), 0.6),
    part(new THREE.BoxGeometry(0.02, 0.1, 0.02).translate(0.04, -0.15, 0), 0.15),
    part(new THREE.BoxGeometry(0.02, 0.1, 0.02).translate(-0.04, -0.15, 0), 0.15),
  ])!;
  const bBody = new THREE.InstancedMesh(birdG, new THREE.MeshLambertMaterial({ vertexColors: true }), BN);
  const wg = new THREE.BufferGeometry();
  wg.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [0, 0, -0.16, 0, 0, 0.16, 0.62, 0, 0.1, 0, 0, -0.16, -0.62, 0, 0.1, 0, 0, 0.16],
      3,
    ),
  );
  wg.computeVertexNormals();
  const bWing = new THREE.InstancedMesh(
    wg,
    new THREE.MeshLambertMaterial({ color: "#fff", side: THREE.DoubleSide }),
    BN,
  );
  bBody.frustumCulled = bWing.frustumCulled = false;
  scene.add(bBody, bWing);
  for (let i = 0; i < BN; i++) {
    const c = new THREE.Color(["#37a93c", "#fff8ea", "#2f9e35", "#aab6c8"][(i >> 1) % 4]);
    bBody.setColorAt(i, c);
    bWing.setColorAt(i, c.multiplyScalar((i >> 1) % 2 ? 0.86 : 0.7));
  }
  let birdHome = -999;
  const settle = (d: number) => {
    birdHome = d;
    for (let i = 0; i < BN; i++) {
      const s = i % 2 ? 1 : -1,
        dd = d + 1 + ((i * 7.3) % 20),
        of = s * (5.9 + ((i * 3.7) % 4)),
        a = heading(dd);
      bird.set(
        [roadX(dd) + Math.cos(a) * of, ground(dd, of) + 0.34, -dd - Math.sin(a) * of, 0, 0, 0, 0],
        i * 7,
      );
    }
  };
  /* dust */
  const DN = 70,
    dp = new Float32Array(DN * 3),
    dl = new Float32Array(DN),
    dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  dg.setAttribute("life", new THREE.BufferAttribute(dl, 1));
  const dm = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { c: { value: hex("#f0cfa0") }, s: { value: 400 } },
    vertexShader:
      "attribute float life; varying float l; uniform float s; void main(){ l=life; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=(1.9-life*1.3)*s/-m.z; }",
    fragmentShader:
      "varying float l; uniform vec3 c; void main(){ float r=length(gl_PointCoord-.5); if(r>.5||l<=0.) discard; gl_FragColor=vec4(c,(1.-smoothstep(.25,.5,r))*l*.5);\n#include <colorspace_fragment>\n }",
  });
  const dust = new THREE.Points(dg, dm);
  dust.frustumCulled = false;
  scene.add(dust);
  let di = 0;
  /* honk bubble */
  const pop = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: canvas(768, 320, (g, w, h) => {
        sign(g, "पों पों पों!", w / 2, h / 2, 190, f.yatra, {
          fill: C.gold,
          line: C.red,
          drop: C.ink,
          max: 680,
        });
      }),
      transparent: true,
      depthTest: false,
      fog: false,
    }),
  );
  pop.visible = false;
  scene.add(pop);

  /* state */
  const st: SceneState = { doors: false, lights: false, dancing: false };
  let doorK = 0,
    doorV = 0,
    orbAz = 0,
    orbH = 0,
    tAz = 0,
    tH = 0,
    drag = 0,
    lastTouch = -9,
    lx0 = 0,
    ly0 = 0,
    moved = 0,
    prevD = 24,
    speed = 0,
    roll = 0,
    bob = 0,
    bobV = 0,
    hornT = -9,
    danceT = -1e6,
    streak = 0,
    tm = 0,
    w = 1,
    h = 1,
    lightK = 0,
    autoDoors = false,
    beep = 0,
    manualLights = false,
    acts = 0;
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(9, 9),
    tmp = new THREE.Vector3(),
    look = new THREE.Vector3(),
    m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    eu = new THREE.Euler(),
    sc = new THREE.Vector3(),
    col = new THREE.Color(),
    hits = [...T.hits, ...W.hits],
    bloom = new Float32Array(W.FN),
    bv = new Float32Array(W.FN),
    base: THREE.Matrix4[] = [];
  for (let i = 0; i < W.FN; i++) {
    const m = new THREE.Matrix4();
    W.flowers.getMatrixAt(i, m);
    base.push(m);
  }
  const HUE_C = HUES.map((x) => new THREE.Color(x));
  let lastChase = -1,
    lastNight = -1,
    wasDance = false,
    lit = false,
    ra = 0,
    rb = 0;
  let shadowN = 0;
  renderer.shadowMap.autoUpdate = false;
  const emit = () => o.onState({ ...st });

  const horn = () => {
    streak = tm - hornT < 1.6 ? streak + 1 : 1;
    cv.dataset.honks = String(streak);
    hornT = tm;
    bobV += 1.6;
    pop.visible = true;
    const seq = [
      [392, 0, 0.16],
      [523, 0.17, 0.12],
      [659, 0.3, 0.12],
      [784, 0.43, 0.2],
      [659, 0.65, 0.1],
      [784, 0.76, 0.42],
    ];
    for (const [fr, d, l] of seq) {
      snd.tone(fr, { type: "sawtooth", gain: 0.11, dur: l, delay: d, attack: 0.02 });
      snd.tone(fr * 1.26, { type: "square", gain: 0.05, dur: l, delay: d, attack: 0.02 });
      snd.tone(fr / 2, { type: "sawtooth", gain: 0.06, dur: l, delay: d });
    }
    for (let i = 0; i < BN; i++)
      if (!bird[i * 7 + 6]) {
        const s = i % 2 ? 1 : -1;
        bird[i * 7 + 3] = s * (3 + (i % 5));
        bird[i * 7 + 4] = 4 + (i % 7) * 0.7;
        bird[i * 7 + 5] = -3 - (i % 4) * 1.6;
        bird[i * 7 + 6] = 0.01;
      }
    if (streak >= 7) {
      streak = 0;
      danceT = performance.now();
      st.dancing = true;
      cv.dataset.dance = "1";
      emit();
      for (let i = 0; i < 16; i++) {
        snd.tone([392, 523, 440, 587][i % 4], {
          type: "square",
          gain: 0.07,
          dur: 0.16,
          delay: 0.9 + i * 0.28,
        });
        snd.noise({ freq: i % 2 ? 2400 : 160, gain: 0.3, dur: 0.12, delay: 0.9 + i * 0.28 });
      }
    }
  };
  const lights = () => {
    st.lights = !st.lights;
    manualLights = true;
    snd.tone(st.lights ? 900 : 600, { type: "square", dur: 0.03, gain: 0.12 });
    emit();
  };
  const doors = () => {
    st.doors = !st.doors;
    snd.noise({ freq: 300, to: 90, dur: 0.35, gain: 0.35 });
    snd.tone(140, { to: 70, type: "sawtooth", dur: 0.25, gain: 0.08 });
    emit();
  };
  const pick = (i: number) => {
    T.loads.forEach((l, k) => {
      l.t = k === i ? 1 : 0;
    });
    if (i >= 0) {
      snd.noise({ freq: 220, dur: 0.12, gain: 0.3 });
      if (!st.doors) {
        st.doors = true;
        emit();
      }
    }
  };
  const act = (a: string) => {
    cv.dataset.act = `${a} ${++acts}`;
    if (a === "horn") horn();
    else if (a === "lights") lights();
    else if (a === "doors") doors();
    else if (a.startsWith("load")) {
      const i = +a.slice(4),
        on = T.loads[i].t === 1;
      pick(on ? -1 : i);
      o.onPick(on ? -1 : i);
    } else if (a.startsWith("ring")) {
      W.bells[+a.slice(4)].v += 9;
      for (const [fr, g] of [
        [880, 0.25],
        [1320, 0.14],
        [2217, 0.08],
      ])
        snd.tone(fr, { dur: 1.3, gain: g });
    } else if (a.startsWith("board")) {
      W.swingers[+a.slice(5)].v += 2.2;
      snd.noise({ freq: 700, dur: 0.18, gain: 0.25 });
    } else if (a === "charm")
      for (const s of T.swings) {
        s.v += 5;
        s.w += 3;
      }
  };

  /* pointer */
  const setNdc = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  };
  const hit = () => {
    ray.setFromCamera(ndc, cam);
    const x = ray.intersectObjects(hits, false)[0];
    return x && x.distance < 45 ? (x.object.userData.act as string) : "";
  };
  /** Screen point where a clickable part of the scene can be hit right now (used by the interaction tests). */
  const locate = (name: string) => {
    const r = cv.getBoundingClientRect(),
      keep = ndc.clone();
    let best: number[] | null = null,
      bd = 1e9;
    const pts: number[][] = [];
    for (const g of [30, 11])
      if (!pts.length)
        for (let y = 12; y < r.height; y += g)
          for (let x = 8; x < r.width; x += g) {
            if (document.elementFromPoint(x, y) !== cv) continue;
            ndc.set((x / r.width) * 2 - 1, 1 - (y / r.height) * 2);
            if (hit().startsWith(name)) pts.push([x, y]);
          }
    ndc.copy(keep);
    if (!pts.length) return null;
    const mx = pts.reduce((a, b) => a + b[0], 0) / pts.length,
      my = pts.reduce((a, b) => a + b[1], 0) / pts.length;
    for (const q of pts) {
      const e = Math.hypot(q[0] - mx, q[1] - my);
      if (e < bd) {
        bd = e;
        best = q;
      }
    }
    return best;
  };
  const bloomSpot = () => {
    const r = cv.getBoundingClientRect();
    let best: number[] | null = null,
      bd = 1e9;
    for (let i = 0; i < W.FN; i++) {
      tmp.set(W.fl[i * 4], W.fl[i * 4 + 1], W.fl[i * 4 + 2]);
      const far = tmp.distanceTo(cam.position);
      if (far > 40 || far < 6) continue;
      tmp.project(cam);
      const x = ((tmp.x + 1) / 2) * r.width,
        y = ((1 - tmp.y) / 2) * r.height;
      if (tmp.z < 1 && far < bd && document.elementFromPoint(x, y) === cv) {
        bd = far;
        best = [x, y];
      }
    }
    return best;
  };
  /** Live amounts of the small physical reactions (used by the interaction tests). */
  const motion = () => ({
    hoarding: Math.max(...W.swingers.map((s) => Math.abs(s.a))),
    tassel: Math.max(...T.swings.map((s) => Math.abs(s.a) + Math.abs(s.b))),
    wheel: roll,
    pin: T.pins[0].rotation.z,
    dust: dl.reduce((a, b) => a + (b > 0 ? 1 : 0), 0),
    bob: Math.abs(bob),
    beep,
  });
  Object.assign(cv, { locate, bloomSpot, motion });
  const down = (e: PointerEvent) => {
    if (e.button || e.ctrlKey) return;
    drag = 1;
    moved = 0;
    lx0 = e.clientX;
    ly0 = e.clientY;
    setNdc(e);
    try {
      cv.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    cv.style.cursor = "grabbing";
  };
  const move = (e: PointerEvent) => {
    setNdc(e);
    if (drag) {
      const dx = e.clientX - lx0,
        dy = e.clientY - ly0;
      lx0 = e.clientX;
      ly0 = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      tAz -= dx * 0.0075;
      if (e.pointerType === "mouse") tH = clamp(tH + dy * 0.02, -2.4, 7);
      lastTouch = tm;
      for (const s of T.swings) s.w += dx * 0.012 * s.k;
    } else if (e.pointerType === "mouse") cv.style.cursor = hit() ? "pointer" : "grab";
  };
  const up = () => {
    if (drag && moved < 7) {
      const a = hit();
      if (a) act(a);
    }
    drag = 0;
    cv.style.cursor = "grab";
  };
  const cancel = () => {
    drag = 0;
  };
  cv.addEventListener("pointerdown", down);
  cv.addEventListener("pointermove", move);
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", cancel);

  const gov = createDprGovernor((d) => renderer.setPixelRatio(d), { max: 1.75, min: 0.55 });
  const size = () => {
    const w1 = window.innerWidth,
      h1 = cv.clientHeight || window.innerHeight;
    if (w1 === w && h1 === h) return;
    w = w1;
    h = h1;
    /* a phone hiding its bars changes neither */ renderer.setSize(w, h, false);
    cam.aspect = w / h;
    dm.uniforms.s.value = h * 0.9;
  };
  size();
  window.addEventListener("resize", size);
  settle(26);

  const phase = (p: number) => {
    let i = 0;
    while (i < PHASES.length - 2 && p > PHASES[i + 1].p) i++;
    const a = PHASES[i],
      b = PHASES[i + 1],
      k = smooth(span(p, a.p, b.p));
    U.top.value.lerpColors(a.top, b.top, k);
    U.mid.value.lerpColors(a.mid, b.mid, k);
    U.low.value.lerpColors(a.low, b.low, k);
    U.sunC.value.lerpColors(a.sun, b.sun, k);
    U.hill.value.lerpColors(a.hill, b.hill, k);
    key.color.lerpColors(a.key, b.key, k);
    key.intensity = lerp(a.ki, b.ki, k);
    hemi.intensity = lerp(a.amb, b.amb, k);
    (scene.fog as THREE.Fog).color.copy(U.low.value);
    U.night.value = lerp(a.night, b.night, k);
    U.sun.value.set(lerp(0.34, -0.3, p), lerp(a.el, b.el, k), -1).normalize();
    return U.night.value;
  };

  const frame = (dt: number, _t: number, pin: number, vel: number) => {
    tm += dt;
    const amb = o.reduced ? 0 : tm;
    if (!o.reduced) gov.sample(dt);
    const portrait = o.free.on,
      night = phase(pin),
      was = cur.near;
    sample(pin, portrait);
    if (o.reduced && was !== cur.near) tAz = tH = orbAz = orbH = 0;
    /* truck on the road */
    const d = cur.d,
      rawV = dt > 0 ? (d - prevD) / dt : 0,
      dd = d - prevD;
    prevD = d;
    const v = o.reduced ? 0 : clamp(rawV, -60, 60),
      acc = clamp((v - speed) / Math.max(dt, 0.008), -160, 160);
    speed = damp(speed, v, 10, dt);
    roll += dd / 0.58;
    const lane = -1.9,
      a = heading(d),
      px = roadX(d) + Math.cos(a) * lane,
      pz = -d - Math.sin(a) * lane,
      py = roadY(d);
    T.root.position.set(px, py + 0.02, pz);
    T.root.rotation.set(pitch(d), a, 0, "YXZ");
    for (const g of T.wheels) g.rotation.x = -roll;
    const jolt = o.reduced
      ? 0
      : (Math.sin(d * 1.9) * 0.5 + Math.sin(d * 4.7) * 0.5) * Math.min(1, Math.abs(speed) / 25);
    bobV += (-bob * 130 - bobV * 9 + jolt * 14) * dt;
    bob += bobV * dt;
    bob = clamp(bob, -0.2, 0.2);
    const dk = (performance.now() - danceT) / 1000,
      dance = dk < 6.5 ? smooth(span(dk, 0, 0.4)) * (1 - smooth(span(dk, 5.9, 6.5))) : 0;
    if (st.dancing && dk >= 6.5) {
      st.dancing = false;
      cv.dataset.dance = "0";
      emit();
    }
    const sway2 = o.reduced ? dance * 0.12 : dance;
    const idle = o.reduced ? 0 : Math.sin(tm * 31) * 0.0022;
    T.body.position.y = bob * 0.55 + idle + sway2 * Math.abs(Math.sin(dk * 11.2)) * 0.42;
    T.body.rotation.x = clamp(-acc * 0.0004, -0.03, 0.03) + bob * 0.09;
    T.body.rotation.z = jolt * 0.012 + sway2 * Math.sin(dk * 11.2) * 0.13;
    T.root.rotation.y += sway2 * Math.sin(dk * 5.6) * 0.42;
    for (const s of T.swings) {
      const n = 2,
        sd = Math.min(dt, 0.05) / n;
      for (let k = 0; k < n; k++) {
        s.v +=
          (-(9.8 / s.len) * Math.sin(s.a) - s.v * 1.7 + clamp(acc, -60, 60) * 0.12 * s.k + jolt * 5) * sd;
        s.w += (-(9.8 / s.len) * Math.sin(s.b) - s.w * 1.7 + jolt * 3 + dance * Math.sin(dk * 11) * 40) * sd;
        s.a = clamp(s.a + s.v * sd, -1.1, 1.1);
        s.b = clamp(s.b + s.w * sd, -1.1, 1.1);
      }
      s.pivot.rotation.set(s.a, 0, s.b);
    }
    for (let i = 0; i < 4; i++)
      T.pins[i].rotation.z +=
        (i < 2 ? -1 : 1) * dt * (o.reduced ? 0 : 1.2 + Math.abs(speed) * 0.7 + dance * 14);
    const sq = Math.max(0, 1 - (tm - hornT) * 3);
    for (const g of T.horns) {
      const b = g.userData.bulb as THREE.Mesh;
      b.scale.set(1 - sq * 0.35, 1 - sq * 0.35, 1.25 + sq * 0.2);
      g.scale.setScalar(1 + Math.sin((tm - hornT) * 40) * 0.07 * sq);
    }
    /* doors, loads, lamps */
    const want = pin > 0.838 && pin < 0.9;
    if (want !== autoDoors) {
      autoDoors = want;
      if (st.doors !== want) doors();
      if (!want) {
        pick(-1);
        o.onPick(-1);
      }
    }
    T.doorMat.emissiveMap = T.doorMat.map = pin > 0.905 ? T.tailB : T.tailA;
    T.doorMat.emissiveIntensity = night * 0.42;
    W.flameM.color.setRGB(1, 0.72 + Math.sin(amb * 9) * 0.05 + Math.sin(amb * 23) * 0.03, 0.3);
    doorV += ((st.doors ? 1 : 0) - doorK) * 42 * dt - doorV * 6.5 * dt;
    doorK = o.reduced ? (st.doors ? 1 : 0) : clamp(doorK + doorV * dt, 0, 1.12);
    T.doors[0].rotation.y = -doorK * 2.35;
    T.doors[1].rotation.y = doorK * 2.35;
    T.inside.emissiveIntensity = T.back.emissiveIntensity = doorK * (0.12 + night * 0.5);
    for (const l of T.loads) {
      l.art.emissiveIntensity = doorK * night * 0.45;
      l.grp.visible = doorK > 0.004;
    }
    for (const l of T.loads) {
      l.v += ((l.t - l.k) * 90 - l.v * 9) * dt;
      l.k = o.reduced ? l.t : l.k + l.v * dt;
      l.grp.position.set(l.x, l.y + l.k * 0.18, l.z + l.k * 1.05);
      l.grp.rotation.set(-l.k * 0.1, Math.sin(l.k * 3) * 0.12, 0);
      l.grp.scale.setScalar(1 + l.k * 0.1);
    }
    const auto = night > 0.4;
    if (!manualLights && st.lights !== auto) {
      st.lights = auto;
      emit();
    }
    lightK = damp(lightK, st.lights ? 1 : 0, 14, dt);
    T.spot.intensity = lightK * 260;
    T.beamM.uniforms.k.value = lightK * (0.35 + night * 0.65);
    T.lamp.color.setRGB(lerp(0.7, 1, lightK), lerp(0.66, 0.95, lightK), lerp(0.55, 0.72, lightK));
    T.tail.color.setRGB(speed < 0.4 ? 1 : 0.55, 0.05, 0.04);
    const chase = Math.floor(amb * 7),
      relight = chase !== lastChase || dance > 0 || wasDance || Math.abs(night - lastNight) > 0.002;
    if (relight) {
      lastChase = chase;
      lastNight = night;
      wasDance = dance > 0;
    }
    if (relight) {
      for (let i = 0; i < T.bulbCount; i++) {
        const on = (i + chase) % 3 === 0 || dance > 0;
        col.copy(HUE_C[(i + (dance ? chase : 0)) % 5]).lerp(U.sunC.value, 0.1);
        if (!on) col.multiplyScalar(0.35 + (1 - night) * 0.35);
        else col.multiplyScalar(1.15);
        T.bulbs.setColorAt(i, col);
      }
      T.bulbs.instanceColor!.needsUpdate = true;
    }
    if (pin > 0.76 && (relight || !lit)) {
      lit = true;
      for (let i = 0; i < W.LN; i++) {
        const on = (((i + chase) / 2) | 0) % 3;
        col.copy(HUE_C[i % 5]);
        if (!on) col.multiplyScalar(0.3);
        else col.lerp(U.sunC.value, 0.25);
        W.strings.setColorAt(i, col);
      }
      W.strings.instanceColor!.needsUpdate = true;
    }
    W.gate.rotation.z = smooth(span(pin, 0.955, 0.985)) * 1.32;
    (W.water.material as THREE.ShaderMaterial).uniforms.t.value = amb;
    U.t.value = amb;
    for (const c of W.clouds)
      (c.material as THREE.SpriteMaterial).color
        .copy(U.sunC.value)
        .lerp(col.set("#fff"), 0.8)
        .multiplyScalar(1 - night * 0.72);
    for (const s of W.swingers) {
      const near = Math.max(0, 1 - Math.abs(d - s.d) / 12);
      s.v += (-s.a * 16 - s.v * 1.1 + near * clamp(speed, -30, 30) * 0.16) * dt;
      s.a = clamp(s.a + s.v * dt, -0.6, 0.6);
      s.o.rotation.x = s.a;
    }
    for (const b of W.bells) {
      b.v += (-b.a * 260 - b.v * 4) * dt;
      b.a = clamp(b.a + b.v * dt, -0.5, 0.5);
      b.o.rotation.z = b.a;
    }
    /* birds */
    if (d > birdHome + 34 || d < birdHome - 30 || (bird[6] > 5 && tm - hornT > 5)) settle(d + 6);
    for (let i = 0; i < BN; i++) {
      const k = i * 7,
        on = bird[k + 6];
      if (on) {
        bird[k + 6] += dt;
        bird[k] += bird[k + 3] * dt;
        bird[k + 1] += bird[k + 4] * dt;
        bird[k + 2] += bird[k + 5] * dt;
      }
      const hop = on ? 0 : Math.max(0, Math.sin(amb * 5 + i * 2)) * 0.07 * (o.reduced ? 0 : 1);
      tmp.set(bird[k], bird[k + 1] + hop, bird[k + 2]);
      q.setFromEuler(eu.set(on ? 0.3 : 0, on ? Math.atan2(-bird[k + 3], -bird[k + 5]) : i, 0));
      bBody.setMatrixAt(i, m4.compose(tmp, q, sc.setScalar(1.7)));
      bWing.setMatrixAt(
        i,
        m4.compose(
          tmp,
          q,
          sc.set(1.7 * (on ? 0.35 + 0.65 * Math.abs(Math.sin(tm * 17 + i)) : 0.24), 1.7, 1.7),
        ),
      );
    }
    bBody.instanceMatrix.needsUpdate = bWing.instanceMatrix.needsUpdate = true;
    /* dust */
    if (!o.reduced && Math.abs(speed) > 5)
      for (let k = 0; k < 2; k++) {
        di = (di + 1) % DN;
        const s = k ? 1 : -1;
        tmp.set(s * 1.15, 0.25, speed > 0 ? 3.9 : -3.4).applyMatrix4(T.root.matrixWorld);
        dp[di * 3] = tmp.x;
        dp[di * 3 + 1] = tmp.y;
        dp[di * 3 + 2] = tmp.z;
        dl[di] = 1;
      }
    for (let i = 0; i < DN; i++)
      if (dl[i] > 0) {
        dl[i] -= dt * 1.1;
        dp[i * 3 + 1] += dt * 0.9;
      }
    dg.attributes.position.needsUpdate = dg.attributes.life.needsUpdate = true;
    dm.uniforms.c.value.copy(U.low.value).multiplyScalar(0.95);
    if (vel < -0.004 && tm - beep > 0.55) {
      beep = tm;
      snd.tone(1040, { type: "square", dur: 0.22, gain: 0.07 });
    }
    /* flowers under the pointer */
    ray.setFromCamera(ndc, cam);
    let dirty = false,
      top = 0;
    for (let i = 0; i < W.FN; i++) {
      if (Math.abs(W.fl[i * 4 + 3] - d) > 42) continue;
      tmp.set(W.fl[i * 4], W.fl[i * 4 + 1], W.fl[i * 4 + 2]);
      const on = ray.ray.distanceSqToPoint(tmp) < 0.8 ? 1 : 0;
      if (!on && Math.abs(bloom[i]) < 0.002 && Math.abs(bv[i]) < 0.01) continue;
      bv[i] += ((on - bloom[i]) * 110 - bv[i] * 8) * dt;
      bloom[i] += bv[i] * dt;
      top = Math.max(top, bloom[i]);
      m4.copy(base[i]).scale(sc.setScalar(1 + Math.max(-0.3, bloom[i]) * 0.95));
      W.flowers.setMatrixAt(i, m4);
      dirty = true;
    }
    if (dirty) {
      W.flowers.instanceMatrix.needsUpdate = true;
      cv.dataset.bloom = top.toFixed(2);
    }
    /* chase camera */
    if (!drag && (cur.travel > 0.08 || tm - lastTouch > 4)) {
      tAz = damp(tAz, 0, 2.4, dt);
      tH = damp(tH, 0, 2.4, dt);
    }
    orbAz = damp(orbAz, tAz, 9, dt);
    orbH = damp(orbH, tH, 9, dt);
    /* upright: frame the shot in the part of the screen above the board, as if that were the whole picture; use more of the screen while driving */
    const [fa, fb] = o.free.at[cur.near],
      snap = o.reduced || !rb;
    ra = snap ? fa : damp(ra, fa, 5, dt);
    rb = snap ? fb : damp(rb, fb, 5, dt);
    const open = cur.travel,
      roomH = Math.max(120, lerp(rb - ra, h * 0.6, open)),
      midY = lerp((ra + rb) / 2, h * 0.4, open),
      fov = portrait ? 2 * Math.atan((Math.tan(Math.PI / 9) * h) / roomH) * 57.29578 : 40;
    if (Math.abs(fov - cam.fov) > 0.01) cam.fov = fov;
    const fit = portrait ? clamp(1.28 / (w / roomH), 0.72, 1.5) : clamp(1.5 / (w / h), 0.96, 1.3),
      az = cur.az + orbAz + a,
      dist = (cur.dist - (portrait ? cur.travel * 3.2 : 0)) * fit;
    look.set(cur.lx, cur.ly, cur.lz).applyEuler(eu.set(0, a, 0));
    look.x += px;
    look.y += py;
    look.z += pz;
    const sway = o.reduced ? 0 : Math.sin(tm * 0.5) * 0.12;
    cam.position.set(
      px + Math.sin(az) * dist + sway,
      py + cur.h + orbH + jolt * 0.04,
      pz + Math.cos(az) * dist,
    );
    const cd = -cam.position.z,
      off = cam.position.x - roadX(cd),
      gy = ground(cd, off) + 1.1;
    if (cam.position.y < gy) cam.position.y = gy;
    cam.lookAt(look);
    if (portrait) cam.setViewOffset(w, h, 0, h / 2 - midY, w, h);
    else
      cam.setViewOffset(
        w,
        h,
        -cur.side * w * (w < 1100 ? lerp(0.15, 0.2, span(pin, 0.03, 0.08)) : 0.165),
        h < 500 ? 24 : 0,
        w,
        h,
      );
    sky.position.copy(cam.position);
    for (const c of W.far) c.o.visible = Math.abs(c.d + cam.position.z) < c.r;
    tmp.set(lerp(-9, 8, smooth(span(pin, 0.18, 0.3))), 17, 13);
    if (cur.near === 3) tmp.z = -13;
    key.target.position.set(px, py, pz);
    key.position.copy(key.target.position).add(tmp);
    const pk = tm - hornT;
    if (pk < 1.5) {
      const s =
        (1 + Math.exp(-pk * 6) * Math.sin(pk * 26) * 0.5) *
        smooth(span(pk, 0, 0.08)) *
        (1 - smooth(span(pk, 1.1, 1.5)));
      pop.position.set(px, py + (portrait ? 3.1 : 4.35) + pk * 0.35, pz);
      pop.scale.set(3.9 * s, 1.63 * s, 1);
    } else pop.visible = false;
    if (Math.abs(dd) > 0.0005 || dance > 0 || doorK > 0.01 || shadowN++ % 12 === 0)
      renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, cam);
  };
  await warmUp(renderer, scene, cam);
  return {
    frame,
    horn,
    lights,
    doors,
    pick,
    dispose() {
      window.removeEventListener("resize", size);
      cv.removeEventListener("pointerdown", down);
      cv.removeEventListener("pointermove", move);
      cv.removeEventListener("pointerup", up);
      cv.removeEventListener("pointercancel", cancel);
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        const l = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        for (const k of l) {
          (k as THREE.MeshStandardMaterial).map?.dispose();
          k.dispose();
        }
        if (x instanceof THREE.InstancedMesh) x.dispose();
      });
      T.tailA.dispose();
      T.tailB.dispose();
      env.dispose();
      key.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
export const stopCount = STOPS.length;
