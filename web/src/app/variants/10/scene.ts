import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { clamp, createDprGovernor, damp, lerp, plateau, rng, smooth, span } from "../_shared/kit";
import { PROJECTS, type ProjectId } from "../_shared/content";
import { createReflections, warmUp } from "../_shared/three";
import { altitude, thrustAt } from "./plan";
import { buildPad, buildRocket, plume, M } from "./rocket";
import { buildBus, buildSatellites, buildStation, type Tile } from "./orbit";
import { billowTexture, noiseTexture, puffTexture, type Fonts } from "./textures";

type V3 = [number, number, number];
type Shot = {
  a: number;
  b: number;
  p0: V3;
  p1: V3;
  t0: V3;
  t1: V3;
  fov: number;
  side: number;
  m: number;
  ground?: number;
  blend?: boolean;
  lev?: boolean;
  ty?: number;
};
/* Every camera. A gap between shots is a cut, like a launch broadcast. m = distance multiplier in portrait. */
const SHOTS: Shot[] = [
  {
    a: -1,
    b: 0.054,
    p0: [-10, 0.6, 36],
    p1: [-7, 6, 25],
    t0: [0.6, 9.3, 0],
    t1: [0, 12.5, 0],
    fov: 36,
    side: -0.9,
    m: 1.3,
  },
  {
    a: 0.054,
    b: 0.124,
    p0: [8.5, 21, 15],
    p1: [4, 15.5, 15],
    t0: [-1.2, 13.6, 0],
    t1: [-1.2, 11.5, 0],
    fov: 36,
    side: -1,
    m: 1.2,
  },
  {
    a: 0.124,
    b: 0.183,
    p0: [-8, 2.6, 13],
    p1: [-5.4, 0.9, 12],
    t0: [0, 3.4, 0],
    t1: [0, 2.6, 0],
    fov: 38,
    side: 1,
    m: 1.2,
  },
  {
    a: 0.183,
    b: 0.214,
    p0: [15, 0.4, 31],
    p1: [19, 2.6, 39],
    t0: [0, 4.6, 0],
    t1: [0, 5.6, 0],
    fov: 44,
    side: 0,
    m: 1.12,
    ground: 1,
  },
  {
    a: 0.214,
    b: 0.245,
    p0: [2.5, 17.5, 2.7],
    p1: [-0.4, 18.5, 3.7],
    t0: [0.7, 3, 0.7],
    t1: [0.2, 3, 0.4],
    fov: 62,
    side: 0,
    m: 1,
  },
  {
    a: 0.245,
    b: 0.347,
    p0: [-12, 0, 35],
    p1: [13, 13, 35],
    t0: [0, 5.4, 0],
    t1: [0, 6.4, 0],
    fov: 44,
    side: -1,
    m: 2.3,
    lev: true,
    ty: -3.1,
  },
  {
    a: 0.347,
    b: 0.397,
    p0: [17, 9.4, 17],
    p1: [12, 12, 17],
    t0: [0, 8.6, 0],
    t1: [0, 8, 0],
    fov: 38,
    side: 0,
    m: 1.25,
  },
  {
    a: 0.397,
    b: 0.485,
    p0: [-7.5, 16.5, 11],
    p1: [-4, 18, 12],
    t0: [0.4, 8.6, 0],
    t1: [0.4, 8.2, 0],
    fov: 44,
    side: 1,
    m: 1.7,
    lev: true,
    ty: -0.6,
  },
  {
    a: 0.485,
    b: 0.6,
    p0: [10, 11.5, 24],
    p1: [-9, 16.5, 22.5],
    t0: [0, 11.4, 0],
    t1: [0, 12.2, 0],
    fov: 38,
    side: -1,
    m: 1.95,
    lev: true,
    ty: -1.2,
  },
  {
    a: 0.6,
    b: 0.768,
    p0: [5, 20.5, 19],
    p1: [0, 17.6, 14],
    t0: [0, 16.2, 0],
    t1: [0, 16.6, 0],
    fov: 38,
    side: -0.725,
    m: 1.62,
  },
  {
    a: 0.768,
    b: 0.89,
    p0: [-2, 18.4, 18],
    p1: [2.5, 17.4, 21],
    t0: [0, 17, 0],
    t1: [0, 17, 0],
    fov: 42,
    side: 1,
    m: 1.42,
    blend: true,
  },
  {
    a: 0.89,
    b: 2,
    p0: [0, 17, 10],
    p1: [0, 17, 10],
    t0: [0, 17, 0],
    t1: [0, 17, 0],
    fov: 40,
    side: -1,
    m: 1,
  },
];
/* Upright screens: the sheet lies below, so each shot is framed to fit a box of world units into the free part above it.
   d = direction from the subject to the camera (start, end), c = height of the box centre, h and w = box size, roll tips the horizon so a long vehicle runs along the diagonal. */
type Frame = {
  id: string;
  d0: V3;
  d1: V3;
  c0: number;
  c1: number;
  h: number;
  w: number;
  roll0?: number;
  roll1?: number;
};
const FRAMES: Record<number, Frame> = {
  0: { id: "pad", d0: [-10, -5, 36], d1: [-7, -2, 25], c0: 9.6, c1: 10, h: 23.5, w: 15 },
  1: { id: "about", d0: [9, 7, 15], d1: [4, 4.4, 16], c0: 9.9, c1: 9.9, h: 24.5, w: 15 },
  2: { id: "poll", d0: [-9, -1.6, 14], d1: [-5.6, -2.4, 14], c0: 9.4, c1: 9.4, h: 25, w: 15 },
  5: {
    id: "delivo",
    d0: [-12, -6, 35],
    d1: [13, 5, 35],
    c0: 6.4,
    c1: 6.8,
    h: 29.5,
    w: 15,
    roll0: 0.4,
    roll1: 0.52,
  },
  7: {
    id: "tradyon",
    d0: [-7.5, 6.5, 11],
    d1: [-4, 8, 12],
    c0: 12.2,
    c1: 12.2,
    h: 17.2,
    w: 10,
    roll0: -0.62,
    roll1: -0.5,
  },
  8: {
    id: "akin",
    d0: [10, 1, 24],
    d1: [-9, 5, 22.5],
    c0: 10.9,
    c1: 10.9,
    h: 17,
    w: 11,
    roll0: 0.55,
    roll1: 0.45,
  },
  9: { id: "projects", d0: [5, 4.3, 19], d1: [0, 1.6, 15], c0: 16.9, c1: 17.2, h: 7.9, w: 8.6 },
  10: { id: "skills", d0: [-2, 1.4, 18], d1: [2.5, 0.4, 21], c0: 16.9, c1: 16.9, h: 9.5, w: 8.8 },
};
const SKY: [number, string, string][] = [
  [0, "#ffe2c4", "#f29a78"],
  [0.1825, "#ffe0c6", "#eb9a80"],
  [0.1835, "#ffc48c", "#3f82b8"],
  [0.2135, "#ffd3a4", "#4389c4"],
  [0.2145, "#fdf0e0", "#6fb1df"],
  [0.25, "#b9ddf3", "#3a8bd0"],
  [0.33, "#86bee9", "#1a5cb4"],
  [0.41, "#5da3e4", "#0d3c96"],
  [0.5, "#1d56ad", "#071f5c"],
  [0.6, "#071533", "#040a1c"],
  [1, "#050c1e", "#03060f"],
];

export type SceneHooks = {
  onSelect(id: ProjectId): void;
  onTile(item: string, group: number): void;
  onCapture(): void;
  onDock(x: number, y: number, ok: number, aimX: number, aimY: number): void;
  onKick(): void;
};
export type Liftoff3D = ReturnType<typeof createScene>;

export function createScene(
  canvas: HTMLCanvasElement,
  fonts: Fonts,
  hooks: SceneHooks,
  opts: { reduced: boolean; touch: boolean },
) {
  const { reduced } = opts;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = opts.touch ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(36, 1, 0.1, 5000);
  const env = createReflections(
    renderer,
    (p) => p.fromScene(new RoomEnvironment(renderer), 0.04),
    () => [scene],
  );
  const mats: THREE.MeshStandardMaterial[] = [];

  /* ---- sky ---- */
  const skyU = { lo: { value: new THREE.Color() }, hi: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(3000, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms: skyU,
      vertexShader:
        "varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader:
        "varying vec3 d; uniform vec3 lo; uniform vec3 hi; void main(){ float h=normalize(d).y; vec3 c=mix(lo,hi,smoothstep(-.04,.62,h)); gl_FragColor=vec4(c,1.); \n#include <colorspace_fragment>\n }",
    }),
  );
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);
  scene.fog = new THREE.Fog("#ffe2c4", 90, 620);

  /* ---- light ---- */
  const hemi = new THREE.HemisphereLight("#ffe9d6", "#b98d6b", 1.1),
    sun = new THREE.DirectionalLight("#fff0dc", 2.6);
  sun.position.set(18, 26, 22);
  sun.target.position.set(0, 8, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 18, bottom: -16, near: 1, far: 80 });
  scene.add(hemi, sun, sun.target);
  const fire = new THREE.PointLight("#ff8a3a", 0, 60, 1.6);
  fire.position.set(0, -2, 3);
  scene.add(fire);

  /* ---- world ---- */
  const pad = buildPad();
  scene.add(pad.group);
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(82, 72),
    new THREE.MeshBasicMaterial({ color: "#fff3dc", fog: false, transparent: true }),
  );
  disc.position.set(112, 118, -420);
  disc.renderOrder = -9;
  disc.material.depthWrite = false;
  scene.add(disc);
  const vehicle = new THREE.Group(),
    rk = buildRocket(fonts);
  vehicle.add(rk.root);
  scene.add(vehicle);

  /* billboards: one instanced mesh per texture */
  const R = rng(10),
    q = new THREE.Quaternion(),
    mtx = new THREE.Matrix4(),
    v = new THREE.Vector3(),
    v2 = new THREE.Vector3(),
    sc = new THREE.Vector3(),
    col = new THREE.Color();
  const quad = new THREE.PlaneGeometry(1, 1);
  const sprites = (tex: THREE.Texture, n: number, color: string) => {
    const m = new THREE.InstancedMesh(
      quad,
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color, fog: false }),
      n,
    );
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const NC = 46,
    clouds = sprites(puffTexture(4, true), NC, "#ffffff");
  const cd = Array.from({ length: NC }, (_, i) => {
    const a = R() * 6.283,
      d = 24 + R() * 120;
    return {
      x: Math.cos(a) * d,
      z: Math.sin(a) * d - 20,
      y: 46 + (i / NC) * 260 + R() * 20,
      s: 30 + R() * 50,
    };
  }).sort((a, b) => a.z - b.z);
  const NS = 130,
    smoke = sprites(billowTexture(), NS, "#ffffff");
  smoke.renderOrder = 2;
  const sd = Array.from({ length: NS }, () => {
    const a = R() * 6.283;
    return { a, d: R(), o: R(), s: 0.6 + R() * 0.9, sp: 0.6 + R() * 0.7 };
  });
  const NT = 34,
    trail = sprites(smoke.material.map!, NT, "#ffffff");
  trail.material.opacity = 0.8;
  const NP = 44,
    puffs = sprites(smoke.material.map!, NP, "#ffffff"); // separation puff
  const pd = Array.from({ length: NP }, () => ({
    a: R() * 6.283,
    s: 0.4 + R(),
    y: R() - 0.5,
    sp: 1 + R() * 3,
  }));
  // ice flakes
  const NI = 150,
    ice = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.2, 0.15, 0.035),
      new THREE.MeshStandardMaterial({ color: "#f4fbff", roughness: 0.25 }),
      NI,
    );
  ice.frustumCulled = false;
  scene.add(ice);
  const id = Array.from({ length: NI }, () => ({
    a: R() * 6.283,
    r: 1.1 + R() * 0.5,
    o: R(),
    sp: 0.5 + R() * 0.8,
    s: 0.4 + R() * 1.3,
  }));
  // vapour cone at max Q
  const cone = plume(1.3, 5.2, 4.6, 1, "#ffffff", "#ffffff");
  cone.position.y = 17.6;
  vehicle.add(cone);
  // stars
  const NSTAR = 1500,
    sp = new Float32Array(NSTAR * 3),
    sk = new Float32Array(NSTAR * 3);
  for (let i = 0; i < NSTAR; i++) {
    const y = R() * 1.5 - 0.5,
      a = R() * 6.283,
      r = Math.sqrt(Math.max(0, 1 - Math.min(1, y * y)));
    sp.set([Math.cos(a) * r * 2600, y * 2600, Math.sin(a) * r * 2600], i * 3);
    const b = 0.35 + Math.pow(R(), 3) * 0.65;
    sk.set([b, b, b * 1.05], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  sg.setAttribute("color", new THREE.BufferAttribute(sk, 3));
  const stars = new THREE.Points(
    sg,
    new THREE.PointsMaterial({
      size: 2.2,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    }),
  );
  stars.renderOrder = -8;
  scene.add(stars);
  // earth
  const ER = 900,
    eU = {
      map: { value: noiseTexture() },
      off: { value: 0 },
      haze: { value: new THREE.Color("#9fd0f6") },
      vis: { value: 0 },
      sun: { value: new THREE.Vector3(0.35, 0.85, 0.4).normalize() },
    };
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(ER, 200, 120),
    new THREE.ShaderMaterial({
      transparent: true,
      uniforms: eU,
      vertexShader:
        "varying vec2 u; varying vec3 n; varying vec3 w; void main(){ u=uv; n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
      fragmentShader:
        "varying vec2 u; varying vec3 n; varying vec3 w; uniform sampler2D map; uniform float off; uniform vec3 haze; uniform float vis; uniform vec3 sun; void main(){ vec3 e=normalize(cameraPosition-w); float f=1.-max(0.,dot(n,e)); vec2 q=n.xz*2.2+vec2(.13,off); vec2 wp=texture2D(map,q*.9).rg-.5; float land=smoothstep(.56,.62,texture2D(map,q*.55+.3).r*.72+texture2D(map,q*3.).g*.28);  float cl=texture2D(map,q*1.5+wp*.3).r*.6+texture2D(map,q*6.+wp).g*.28+texture2D(map,q*19.).r*.14; cl=smoothstep(.5,.7,cl);  vec3 c=mix(vec3(.012,.115,.42),vec3(.03,.26,.68),texture2D(map,q*2.).g); c=mix(c,mix(vec3(.10,.22,.10),vec3(.42,.31,.15),texture2D(map,q*4.).r),land*.8); c=mix(c,vec3(.93,.96,1.),cl*.94); c*=.6+.5*max(0.,dot(n,sun)); c=mix(c,haze,pow(f,5.)*.9); gl_FragColor=vec4(c,vis);\n#include <colorspace_fragment>\n }",
    }),
  );
  const earthG = new THREE.Group();
  earth.rotation.z = 0.5;
  earthG.add(earth);
  scene.add(earthG);
  earthG.renderOrder = -6;
  earth.renderOrder = -6;
  const airU = { vis: eU.vis, c: { value: new THREE.Color("#5cb4ff") } };
  const air = new THREE.Mesh(
    new THREE.SphereGeometry(ER * 1.035, 160, 90),
    new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: airU,
      vertexShader:
        "varying vec3 n; varying vec3 w; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
      fragmentShader:
        "varying vec3 n; varying vec3 w; uniform float vis; uniform vec3 c; void main(){ vec3 e=normalize(cameraPosition-w); float f=max(0.,-dot(n,e)); float a=pow(clamp(f*3.6,0.,1.),2.4); gl_FragColor=vec4(mix(c,vec3(.85,.95,1.),a*.6),a*vis*.95); }",
    }),
  );
  air.renderOrder = -7;
  earthG.add(air);

  /* orbit hardware */
  const bus = buildBus(fonts);
  scene.add(bus.group);
  const station = buildStation(fonts);
  scene.add(station.group);
  const sats = buildSatellites(fonts),
    satList = PROJECTS.map((p, i) => ({
      id: p.id,
      g: sats[p.id],
      rx: 0.2,
      ry: i ? i * 0.9 : -0.35,
      vx: 0,
      vy: 0.3,
      sel: 0,
      hov: 0,
      pull: 0,
    }));
  // one shared orbit: the chosen satellite rides at the front, the rest wait their turn behind it
  const SLOT = (Math.PI * 2) / PROJECTS.length;
  let phase = 0;
  const orbitLine = new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 128 }, (_, i) => {
        const a = (i / 128) * Math.PI * 2;
        return new THREE.Vector3(Math.cos(a), Math.sin(a), -Math.sin(a));
      }),
    ),
    new THREE.LineBasicMaterial({ color: "#f7f7f5", transparent: true, opacity: 0, depthWrite: false }),
  );
  orbitLine.frustumCulled = false;
  scene.add(orbitLine);
  for (const s of satList) {
    scene.add(s.g);
    s.g.traverse((o) => {
      o.userData.sat = s.id;
    });
  }
  // hit helpers so small parts are easy to grab
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  for (const s of satList) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 6), hitMat);
    h.userData.sat = s.id;
    s.g.add(h);
  }
  const s1hit = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 10, 8), hitMat);
  s1hit.position.y = 5;
  rk.stage1.add(s1hit);

  // abort parachute
  const chute = new THREE.Group();
  {
    const c = new THREE.Mesh(new THREE.SphereGeometry(5, 24, 8, 0, Math.PI * 2, 0, 1.25), [
      new THREE.MeshStandardMaterial({
        color: "#fc3d21",
        side: THREE.DoubleSide,
        flatShading: true,
        roughness: 0.9,
      }),
    ]);
    c.geometry.clearGroups();
    c.geometry.addGroup(0, Infinity, 0);
    c.scale.y = 0.7;
    c.position.y = 5;
    chute.add(c);
    const lp: number[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      lp.push(0, 0, 0, Math.cos(a) * 4.74, 6.1, Math.sin(a) * 4.74);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    chute.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#222" })));
  }
  chute.position.y = 19.4;
  chute.visible = false;
  vehicle.add(chute);

  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
      m.envMap = env.texture;
      m.envMapIntensity = 0.42;
      mats.push(m);
    }
  });

  /* ---- state ---- */
  let W = 1,
    H = 1,
    portrait = false,
    short = false,
    throttle = 0.75,
    yaw = 0,
    pitch = 0,
    yv = 0,
    pv = 0,
    time = 0,
    shake = 0,
    hold = 0,
    abort = -1,
    side = -1,
    lastP = 0;
  let sel: ProjectId = PROJECTS[0].id,
    hotGroup = -1,
    hotItem = "",
    hover: Tile | null = null,
    kick = 0,
    kickV = 0,
    armOpen = 0,
    shotI = -1,
    homing = false,
    grab = false,
    go = [0, 0, 0, 0],
    goT = [0, 0, 0, 0];
  let zoomed = 0,
    busRot = 0,
    lastWing = 0,
    pinned = -1;
  let ox = 0.4,
    oy = -1.35,
    dvx = 0,
    dvy = 0,
    captured = false,
    capT = 0,
    aligned = 0;
  const cp = new THREE.Vector3(),
    ct = new THREE.Vector3(),
    bp = new THREE.Vector3(),
    bt = new THREE.Vector3(),
    eul = new THREE.Euler();
  const cA = new THREE.Color(),
    cB = new THREE.Color();
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(W, H, false);
    },
    { min: 0.7, max: 1.75 },
  );

  const resize = () => {
    W = window.innerWidth;
    H = canvas.clientHeight || window.innerHeight;
    portrait = W / H < 0.85;
    short = !portrait && H <= 500;
    renderer.setSize(W, H, false);
  };
  resize();
  if (portrait) {
    ox = 0.2;
    oy = -0.95;
  }

  /* wide screens: width of the free strip beside the sheet */
  const strip = () => (short ? W * 0.54 - 22 : W - (Math.min(480, W * 0.41) + clamp(W * 0.03, 20, 56)) - 152);
  /* pixels the page covers above and below the subject on upright screens, eased when a sheet changes its height */
  const free: Record<string, { t: number; b: number; T: number; B: number }> = {};
  const view = { mid: 0.5, roll: 0 },
    view2 = { mid: 0.5, roll: 0 };
  const camAt = (s: Shot, p: number, P: THREE.Vector3, Tt: THREE.Vector3, alt: number, out = view) => {
    const t = clamp((p - Math.max(0, s.a)) / (Math.min(1, s.b) - Math.max(0, s.a))),
      k = reduced ? 0.5 : smooth(t);
    P.set(lerp(s.p0[0], s.p1[0], k), lerp(s.p0[1], s.p1[1], k), lerp(s.p0[2], s.p1[2], k));
    Tt.set(lerp(s.t0[0], s.t1[0], k), lerp(s.t0[1], s.t1[1], k), lerp(s.t0[2], s.t1[2], k));
    if (s.ground) P.y -= alt * 0.72 * s.ground;
    out.mid = 0.5;
    out.roll = 0;
    const si = SHOTS.indexOf(s),
      F = portrait || (short && si > 0 && si < 9) ? FRAMES[si] : undefined;
    if (F) {
      const z = portrait ? free[F.id] : undefined,
        t0 = z ? z.t : 0,
        b0 = z ? z.b : short ? 0 : H * 0.45,
        room = Math.max(120, H - t0 - b0),
        tan = Math.tan(((portrait ? Math.min(66, s.fov * 1.22) : s.fov) * Math.PI) / 360);
      out.mid = (t0 + room / 2) / H;
      out.roll = lerp(F.roll0 ?? 0, F.roll1 ?? 0, k);
      if (short) out.roll = Math.abs(out.roll) * -0.6; // sideways the throttle sits bottom left, so the flame leans the other way
      const dist = Math.max(
        (F.h * (short && si > 5 ? 1.22 : 1) * H) / (room * 2 * tan),
        F.w / (2 * tan * ((short ? strip() : W) / H)),
      );
      Tt.set(0, lerp(F.c0, F.c1, k) + (short && si > 5 ? 1 : 0), 0);
      P.set(lerp(F.d0[0], F.d1[0], k), lerp(F.d0[1], F.d1[1], k), lerp(F.d0[2], F.d1[2], k))
        .normalize()
        .multiplyScalar(dist)
        .add(Tt);
      return;
    }
    if (portrait) {
      P.sub(Tt).multiplyScalar(s.m);
      Tt.y += s.ty ?? 0;
      P.add(Tt);
    }
  };

  /* 4:3 windows leave a narrow strip: there the subject moves to its exact middle. 0 from 16:10 on, 1 at 4:3 */
  const narrow = () => (short ? 0 : clamp((1.6 - W / H) / 0.2));
  const shift = (sd: number, dock: boolean) => {
    if (short) return -0.23 * W;
    const wide = W * (dock ? -0.145 : 0.2 * sd);
    if (dock || !sd) return wide;
    const sheet = Math.min(480, W * 0.41),
      l = sheet + clamp(W * 0.03, 20, 56) + strip() / 2,
      rr = (W - 166 - sheet) / 2;
    return lerp(wide, W / 2 - lerp(l, rr, clamp((sd + 1) / 2)), narrow());
  };
  const unitsPerPx = () =>
    (2 * Math.max(2, cp.z - station.group.position.z) * Math.tan((cam.fov * Math.PI) / 360)) / H;
  /* ---- pointer ---- */
  const ray = new THREE.Raycaster(),
    nd = new THREE.Vector2();
  let drag: null | { x: number; y: number; moved: number; what: string } = null;
  const pick = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    nd.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(nd, cam);
    if (lastP > 0.62 && lastP < 0.775) {
      const h = ray.intersectObjects(
        satList.map((s) => s.g),
        true,
      )[0];
      if (h) return { sat: h.object.userData.sat as ProjectId };
    }
    if (lastP > 0.775 && lastP < 0.89) {
      const h = ray.intersectObjects(
        bus.wings.map((w) => w.root),
        true,
      )[0];
      if (h && h.object.userData.tile !== undefined) {
        for (const w of bus.wings) for (const t of w.tiles) if (t.mesh === h.object) return { tile: t };
      }
    }
    if (lastP > 0.35 && lastP < 0.485) {
      if (ray.intersectObject(s1hit).length) return { stage: true };
    }
    return {} as { sat?: ProjectId; tile?: Tile; stage?: boolean };
  };
  const down = (e: PointerEvent) => {
    const h = pick(e);
    drag = { x: e.clientX, y: e.clientY, moved: 0, what: lastP > 0.9 ? "dock" : h.sat ? h.sat : "orbit" };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
  };
  const move = (e: PointerEvent) => {
    if (drag) {
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.what === "orbit") {
        yv = dx * 0.0055 * 60;
        pv = dy * 0.003 * 60;
        yaw += dx * 0.0055;
        pitch = clamp(pitch + dy * 0.003, -0.35, 0.5);
      } else if (drag.what === "dock") {
        if (!captured) {
          const u = unitsPerPx();
          ox += dx * u;
          oy -= dy * u;
        }
      } else {
        const s = satList.find((x) => x.id === drag!.what)!;
        s.ry += dx * 0.017;
        s.rx += dy * 0.014;
        s.vy = clamp(dx * 0.9, -9, 9);
        s.vx = clamp(dy * 0.5, -4, 4);
      }
    } else if (e.pointerType === "mouse") {
      const h = pick(e);
      hover = h.tile ?? null;
      for (const s of satList) s.hov = s.id === h.sat ? 1 : 0;
      canvas.style.cursor = h.sat || h.tile || h.stage ? "pointer" : "grab";
    }
  };
  const up = (e: PointerEvent) => {
    if (drag && drag.moved < 8) {
      const h = pick(e);
      if (h.sat) {
        sel = h.sat;
        const s = satList.find((x) => x.id === h.sat)!;
        s.vy += 7;
        hooks.onSelect(h.sat);
      } else if (h.tile) {
        h.tile.flip -= Math.PI * 2;
        hooks.onTile(h.tile.item, h.tile.group);
      } else if (h.stage) {
        kickV += 3.4;
        hooks.onKick();
      }
    }
    drag = null;
    canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  /* ---- frame ---- */
  const setS = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s: number, s2 = s) => {
    mtx.compose(v.set(x, y, z), q, sc.set(s, s2, 1));
    m.setMatrixAt(i, mtx);
  };
  function render(p: number, dt: number) {
    time += dt;
    lastP = p;
    gov.sample(dt);
    const amb = reduced ? 0 : 1;
    const alt = altitude(p),
      th = thrustAt(p),
      climb = clamp((p - 0.2) / 0.1);
    // abort gag: hop, chute, settle
    let hop = 0;
    chute.visible = false;
    if (abort >= 0) {
      abort += dt;
      const a = abort;
      hop = a < 0.8 ? Math.sin((a / 0.8) * 1.57) * 5 : 5 * Math.max(0, 1 - (a - 0.8) / 3.2);
      chute.visible = a > 0.5;
      const o = clamp((a - 0.5) / 0.5);
      const sp2 = 1 - Math.exp(-6 * o) * Math.cos(9 * o);
      const fold = a > 4.1 ? Math.max(0.02, 1 - (a - 4.1) / 0.6) : 1;
      chute.scale.set(sp2 * lerp(1.1, 1, fold), Math.max(0.02, sp2 * fold), sp2 * lerp(1.1, 1, fold));
      chute.rotation.z = Math.sin(time * 2.2) * 0.12;
      if (a > 5) {
        abort = -1;
      }
    }
    const pre = hold * (p < 0.18 ? 1 : 0);
    // sky
    let k = 0;
    while (k < SKY.length - 2 && p > SKY[k + 1][0]) k++;
    const st = span(p, SKY[k][0], SKY[k + 1][0]);
    skyU.lo.value.set(SKY[k][1]).lerp(cA.set(SKY[k + 1][1]), st);
    skyU.hi.value.set(SKY[k][2]).lerp(cB.set(SKY[k + 1][2]), st);
    const fog = scene.fog as THREE.Fog;
    fog.color.copy(skyU.lo.value);
    const space = smooth(span(p, 0.26, 0.5));
    fog.near = lerp(90, 2000, space);
    fog.far = lerp(620, 6000, space);
    hemi.color.set("#ffe9d6").lerp(cA.set("#cfe4ff"), smooth(span(p, 0.2, 0.3)));
    hemi.groundColor.set("#c79a78").lerp(cA.set("#4d8fdc"), smooth(span(p, 0.22, 0.4)));
    hemi.intensity = lerp(1.15, 0.95, space);
    sun.intensity = lerp(2.35, 2.6, space);
    // camera
    for (const i in free) {
      const z = free[i];
      z.t = damp(z.t, z.T, 9, dt);
      z.b = damp(z.b, z.B, 9, dt);
    }
    let si = SHOTS.findIndex((s) => p < s.b);
    if (si < 0) si = SHOTS.length - 1;
    const S = SHOTS[si];
    camAt(S, p, cp, ct, alt);
    let fov = S.fov,
      sd2 = S.side;
    if (S.blend) {
      const w = smooth(span(p, S.a, S.a + 0.028));
      if (w < 1) {
        const pr = SHOTS[si - 1];
        camAt(pr, pr.b, bp, bt, alt, view2);
        view.mid = lerp(view2.mid, view.mid, w);
        view.roll = lerp(view2.roll, view.roll, w);
        cp.lerpVectors(bp, cp, w);
        ct.lerpVectors(bt, ct, w);
        fov = lerp(pr.fov, fov, w);
        sd2 = lerp(pr.side, sd2, w);
      }
    }
    if (short) sd2 = -Math.abs(sd2);
    side = sd2; // sideways phones keep every sheet on the left
    // a cut is the moment to put the camera back; a blend eases it back
    if (si !== shotI) {
      if (!drag) {
        if (S.blend || shotI < 0) {
          yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
          homing = true;
        } else {
          yaw = 0;
          yv = 0;
        }
      }
      shotI = si;
    }
    if (homing) {
      if (drag) homing = false;
      else {
        yaw = damp(yaw, 0, 4, dt);
        yv = 0;
        if (Math.abs(yaw) < 0.002) homing = false;
      }
    }
    // the abort gag needs headroom for the parachute
    if (abort >= 0 && p < 0.06) {
      const w = smooth(Math.min(abort / 0.7, (5 - abort) / 0.9)) * amb;
      cp.sub(ct).multiplyScalar(1 + 0.3 * w);
      ct.y += 5.5 * w;
      cp.add(ct);
    }
    // user orbit with spring back on scroll
    if (!drag) {
      yaw += yv * dt;
      pitch = clamp(pitch + pv * dt, -0.35, 0.5);
      yv = damp(yv, 0, 3, dt);
      pv = damp(pv, 0, 4, dt);
      pitch = damp(pitch, 0, 0.8, dt);
    }
    const docking = p > 0.89;
    if (!docking) {
      v.copy(cp).sub(ct);
      const el = eul.set(0, -yaw, 0);
      v.applyEuler(el);
      v.y += pitch * v.length() * (cp.y - (S.ground ? -alt : 0) < 3 ? Math.max(0, pitch) : 1) * 0.9;
      cp.copy(ct).add(v);
    }
    if (p < 0.18) cp.y = Math.max(cp.y, -0.6);
    const sh =
      (th.s1 * 0.09 * (1 - climb * 0.55) * (0.5 + throttle) +
        th.s2 * 0.018 * throttle +
        plateau(p, 0.182, 0.186, 0.206, 0.214) * 0.1 +
        pre * 0.05 +
        plateau(p, 0.29, 0.3, 0.305, 0.32) * 0.05 +
        (captured && capT < 0.5 ? 0.06 * (1 - capT * 2) : 0)) *
      amb;
    shake = damp(shake, sh, 10, dt);
    cp.x += Math.sin(time * 47) * shake;
    cp.y += Math.sin(time * 61 + 1) * shake;
    cam.position.copy(cp);
    cam.fov = portrait ? Math.min(66, fov * 1.22) : fov;
    cam.aspect = W / H;
    cam.lookAt(ct);
    if (view.roll) cam.rotateZ(view.roll);
    // slide the frame so the subject sits in the free part of the picture
    if (docking && portrait) {
      const z = free.contact;
      view.mid = z ? (H - z.b) / 2 / H : 0.25;
    }
    if (portrait) cam.setViewOffset(W, H, 0, Math.round(H * (0.5 - view.mid)), W, H);
    else
      cam.setViewOffset(
        W,
        H,
        Math.round(!S.side ? 0 : si === 0 && !short ? W * 0.2 * sd2 : shift(sd2, docking)),
        0,
        W,
        H,
      );
    cam.updateProjectionMatrix();
    q.copy(cam.quaternion);
    sky.position.copy(cp);
    stars.position.copy(cp);

    // pad
    const low = p < 0.31;
    pad.group.visible = low;
    pad.group.position.y = -alt;
    disc.visible = p < 0.24;
    {
      const lift = p > 0.183;
      disc.position.set(lift ? -232 : 112, lift ? 66 : 118 - alt * 0.2, -420);
    }
    disc.material.opacity = 1 - span(p, 0.205, 0.235);
    // at liftoff the engines, not the sun, light the scene
    const mood = plateau(p, 0.181, 0.187, 0.212, 0.224),
      flick = 1 + (Math.sin(time * 37) * 0.08 + Math.sin(time * 23.7) * 0.07) * amb;
    hemi.intensity *= 1 - 0.3 * mood;
    sun.intensity *= 1 - 0.45 * mood;
    fire.intensity = Math.max(th.s1 * (1 - climb) * (1 + mood * 0.9), pre * 0.5) * 260 * flick;
    {
      const near2 = Math.max(0, 1 - alt / 26) * Math.max(th.s1, pre * 0.4);
      pad.burn.visible = low && near2 > 0.01;
      (pad.burn.material as THREE.ShaderMaterial).uniforms.k.value = near2 * 0.62 * flick;
    }
    const fl = (m: THREE.Mesh, k2: number) => {
      m.visible = k2 > 0.01;
      (m.material as THREE.ShaderMaterial).uniforms.k.value = k2 * flick;
    };
    fl(rk.g1, Math.max(th.s1 * lerp(0.95, 0.6, climb), pre * 0.6));
    fl(rk.g2, th.s2 * lerp(0.5, 0.9, throttle));
    rk.bell1.emissiveIntensity = Math.max(th.s1 * 1.1, pre * 0.6);
    rk.bell2.emissiveIntensity = damp(rk.bell2.emissiveIntensity, th.s2 * lerp(0.6, 1.2, throttle), 4, dt);
    armOpen = damp(
      armOpen,
      Math.max(
        smooth(span(p, 0.172, 0.186)),
        goT.reduce((a, b) => a + b, 0) >= 4 ? 0.6 : 0,
        abort >= 0 ? 1 : 0,
      ),
      4,
      dt,
    );
    pad.arms.forEach((a, i) => {
      a.rotation.y = lerp(-0.42, 1.25, clamp(armOpen * 1.2 - i * 0.05));
    });
    pad.clamps.forEach((c) => {
      c.children[0].rotation.z = -clamp(span(p, 0.182, 0.189) + (abort >= 0 ? 1 : 0)) * 0.7;
    });
    pad.lamps.forEach((l, i) => {
      go[i] = damp(go[i], goT[i], 8, dt);
      (l.material as THREE.MeshBasicMaterial).color.set("#8c7f74").lerp(cA.set("#fffbe6"), go[i]);
    });

    // vehicle
    vehicle.visible = p < 0.89;
    vehicle.position.y = hop;
    const sway = amb * th.s1 * climb;
    rk.root.rotation.y = -0.27 * (1 - smooth(span(p, 0.05, 0.12)));
    vehicle.rotation.set(
      Math.sin(time * 0.9) * 0.006 * sway,
      0,
      Math.sin(time * 0.7) * 0.008 * sway - smooth(span(p, 0.25, 0.34)) * 0.06,
    );
    const flame = (m: THREE.Mesh, pw: number, len: number, wd: number) => {
      m.visible = pw > 0.01;
      const u = (m.material as THREE.ShaderMaterial).uniforms;
      u.t.value = time * amb;
      u.power.value = pw;
      m.scale.set(wd, len * (m.userData.len ?? 1), wd);
    };
    flame(
      rk.p1,
      Math.max(th.s1, pre * 0.75, abort >= 0 && abort < 0.8 ? 0.8 : 0),
      Math.max(th.s1 * lerp(0.75, 1.25, climb) * lerp(0.5, 1.2, throttle), 0.15 + pre * 0.2),
      1,
    );
    flame(rk.p2, th.s2, lerp(0.45, 1.2, throttle), lerp(0.75, 1.05, throttle));
    {
      const thin = 1 - 0.92 * smooth(span(p, 0.235, 0.34));
      (rk.p1.material as THREE.ShaderMaterial).uniforms.air.value = thin;
      (rk.p2.material as THREE.ShaderMaterial).uniforms.air.value = 0.12;
    }
    const vc = plateau(p, 0.278, 0.292, 0.31, 0.325) * (0.85 + Math.sin(time * 13) * 0.12 * amb);
    flame(cone, vc * 2.1, 1, 1 + Math.sin(time * 9) * 0.03 * amb);
    // separation
    const sep = span(p, 0.352, 0.485);
    kick += kickV * dt;
    kickV = damp(kickV, 0, 0.35, dt);
    rk.stage1.visible = p < 0.49;
    const se = sep * sep;
    rk.stage1.position.set(-sep * 1.6 + se * 5.5, -sep * 5 - se * 14, -se * 34);
    rk.stage1.rotation.set(se * 3.2 + kick * 0.7, 0, sep * 1.1 + se * 2.5 + kick * 0.25);
    if (p > 0.352)
      rk.gridFins.forEach((f2) => {
        f2.rotation.x = Math.sin(time * 2 + f2.rotation.y) * 0.2 * amb;
      });
    const fo = smooth(span(p, 0.598, 0.655));
    rk.halves.forEach((h, i) => {
      const s = i ? -1 : 1;
      h.visible = fo < 1;
      h.position.set(s * fo * 9, 14.7 - fo * fo * 9, fo * 3);
      h.rotation.set(fo * 0.9, 0, -s * fo * 1.7);
    });
    const drop = smooth(span(p, 0.7, 0.79));
    rk.stage2.position.set(0, -smooth(span(p, 0.61, 0.66)) * 2.3 - drop * 26, -drop * 10);
    rk.stage2.rotation.x = drop * 0.9;
    rk.stage2.visible = p < 0.8;

    // clouds
    clouds.visible = p > 0.03 && p < 0.42;
    if (clouds.visible) {
      clouds.material.opacity = 0.95 * (1 - span(p, 0.36, 0.42));
      clouds.material.color.set("#fff1e2").lerp(cA.set("#ffffff"), span(p, 0.2, 0.25));
      for (let i = 0; i < NC; i++) {
        const c = cd[i];
        let y = c.y - alt;
        if (p > 0.24) y = ((((c.y - alt * 0.5) % 150) + 150) % 150) - 95 - smooth(span(p, 0.29, 0.36)) * 60;
        setS(
          clouds,
          i,
          c.x + Math.sin(time * 0.05 + i) * 2 * amb,
          y,
          p > 0.24 ? -14 - Math.abs(c.z) : c.z - 90,
          c.s,
          c.s * 0.42,
        );
      }
      clouds.instanceMatrix.needsUpdate = true;
    }
    // pad smoke
    const sm = Math.max(smooth(span(p, 0.18, 0.2)), pre * 0.55, abort >= 0 ? 0.6 * (1 - abort / 5) : 0);
    smoke.visible = sm > 0.01 && p < 0.262;
    if (smoke.visible) {
      smoke.renderOrder = p > 0.2045 ? 5 : 2;
      const rush = p > 0.18 ? smooth(span(p, 0.2045, 0.2125)) * (1 - smooth(span(p, 0.2145, 0.228))) : 0,
        look = p > 0.214;
      v2.copy(ct).sub(cp).normalize();
      const px = cp.x + v2.x * 9,
        py = cp.y + v2.y * 9,
        pz = cp.z + v2.z * 9,
        rxx = -v2.z,
        rzz = v2.x;
      for (let i = 0; i < NS; i++) {
        const s = sd[i],
          l = (s.o + time * 0.11 * s.sp * amb) % 1,
          e = 1 - Math.pow(1 - l, 1.7),
          r = (2.2 + e * (9 + 27 * s.sp)) * (0.25 + 0.75 * sm);
        const size =
            (3.4 + e * 10.5) *
            (look ? 1.5 : 1) *
            s.s *
            (0.3 + sm * 0.7) *
            smooth(l * 9) *
            smooth((1 - l) * 5),
          cs = Math.cos(s.a),
          sn = Math.sin(s.a);
        let x = cs * r * 1.12,
          z = sn * r * (look ? 0.95 : 0.72) - 2,
          y = -alt - 2.7 + size * 0.3 + l * l * 5 * s.s,
          k2 = size;
        if (!look) {
          if (Math.abs(x) < 8 + size * 0.4 && z > -5) {
            if (i % 3) z = -5 - s.d * 3;
            else {
              k2 *= 0.42;
              y = -alt - 2.6 + k2 * 0.25;
            }
          } else if (z > 7) z = 7 + (z - 7) * 0.4;
        }
        const near3 = smooth(clamp(Math.abs(x) / 16));
        if (!look) y -= (1 - near3) * size * 0.16;
        const hot2 = Math.exp(-r / (look ? 7 : 11)) * sm;
        col
          .set("#ffdcc2")
          .lerp(cA.set("#ffffff"), clamp(l * 1.3 - 0.1) * 0.75)
          .lerp(cA.set("#ff9a45"), clamp(hot2 * 1.7))
          .lerp(cA.set("#ffe6ac"), clamp(hot2 * 2 - 0.75));
        // the front of the cloud rolls over the camera and hides the cut to the onboard view
        if (rush > 0 && i % 4 === 0) {
          const w = (i / NS - 0.5) * 17;
          x = lerp(x, px + rxx * w, rush);
          z = lerp(z, pz + rzz * w, rush);
          y = lerp(y, py + (s.d - 0.5) * 9, rush);
          k2 = lerp(size, 9 * s.s, rush);
        }
        setS(smoke, i, x, y, z, k2, k2 * 0.92);
        smoke.setColorAt(i, col);
      }
      smoke.material.opacity = clamp(sm * 2) * (1 - span(p, 0.245, 0.262));
      smoke.instanceMatrix.needsUpdate = true;
      if (smoke.instanceColor) smoke.instanceColor.needsUpdate = true;
    }
    // trail behind the first stage
    trail.visible = th.s1 > 0.3 && p > 0.214 && p < 0.345;
    if (trail.visible) {
      trail.material.opacity = 0.8 * (1 - span(p, 0.3, 0.345));
      for (let i = 0; i < NT; i++) {
        const l = (i / NT + time * 0.5 * amb) % 1;
        setS(
          trail,
          i,
          Math.sin(i * 7.1) * (0.5 + l * 2.4),
          -13 - l * 62,
          Math.cos(i * 5.3) * (0.5 + l * 2.4),
          2 + l * 11,
        );
        col.set("#ffc79c").lerp(cA.set("#ffffff"), clamp(l * 3));
        trail.setColorAt(i, col);
      }
      trail.instanceMatrix.needsUpdate = true;
      if (trail.instanceColor) trail.instanceColor.needsUpdate = true;
    }
    // separation puff
    const pu = span(p, 0.351, 0.385);
    puffs.visible = pu > 0 && pu < 1;
    if (puffs.visible) {
      const e = 1 - Math.pow(1 - pu, 2.5);
      puffs.material.opacity = 0.75 * (1 - pu);
      for (let i = 0; i < NP; i++) {
        const s = pd[i];
        setS(
          puffs,
          i,
          Math.cos(s.a) * e * s.sp * 2.6,
          10.3 - pu * 3 + s.y * (0.6 + e * 2),
          Math.sin(s.a) * e * s.sp * 2.6,
          (0.6 + e * 3.4) * s.s,
        );
      }
      puffs.instanceMatrix.needsUpdate = true;
    }
    // ice
    const icy = Math.max(pre, plateau(p, 0.182, 0.186, 0.235, 0.25), plateau(p, 0.351, 0.356, 0.39, 0.41));
    ice.visible = icy > 0.02;
    if (ice.visible) {
      const b0 = p > 0.34 ? 10 : 9;
      for (let i = 0; i < NI; i++) {
        const s = id[i],
          l = (s.o + time * 0.55 * s.sp * amb) % 1,
          rr = s.r + l * (p > 0.34 ? 5 : 2.4 * s.sp);
        eul.set(l * 9, s.a + l * 5, 0);
        mtx.compose(
          v.set(Math.cos(s.a) * rr, b0 - l * l * 16 + s.o * 6, Math.sin(s.a) * rr),
          sky.quaternion.setFromEuler(eul),
          sc.setScalar(s.s * icy * (1 - l * 0.4) * (p < 0.3 ? 1.25 : 0.8)),
        );
        ice.setMatrixAt(i, mtx);
      }
      sky.quaternion.identity();
      ice.instanceMatrix.needsUpdate = true;
    }

    // space
    (stars.material as THREE.PointsMaterial).opacity = smooth(span(p, 0.44, 0.62));
    stars.visible = p > 0.44;
    stars.rotation.y = time * 0.002 * amb;
    const ev = smooth(span(p, 0.335, 0.37));
    eU.vis.value = ev;
    earthG.visible = ev > 0;
    const eh = lerp(16, 48, smooth(span(p, 0.35, 0.66)));
    earthG.position.set(cp.x * 0.3, -ER - eh + (docking ? 6 : 0) + (p > 0.6 ? 14 : 0), -160);
    eU.off.value = time * 0.0012 * amb + p * 1.4;
    eU.haze.value.set("#a9d8f8");

    // satellites
    const dep = span(p, 0.618, 0.668),
      stow = smooth(span(p, 0.762, 0.79));
    const si2 = satList.findIndex((x) => x.id === sel);
    {
      const want = si2 * SLOT,
        d = Math.atan2(Math.sin(want - phase), Math.cos(want - phase));
      phase = reduced ? want : phase + d * (1 - Math.exp(-3.4 * dt));
    }
    // fit the orbit into the space between the sheet and the gauge
    const dist = Math.hypot(cp.x, cp.z),
      upp = (2 * dist * Math.tan((cam.fov * Math.PI) / 360)) / H,
      freeW = portrait ? W : strip();
    const orx = Math.max(1.5, freeW * 0.5 * upp - (portrait ? 1.45 : 1.3)),
      ory = portrait ? 1.45 : 1.6,
      orz = portrait ? 4 : 4.6,
      oyc = portrait ? 17.5 : 17.75;
    orbitLine.visible = dep > 0.2 && stow < 1;
    if (orbitLine.visible) {
      orbitLine.position.set(0, oyc, 0);
      orbitLine.scale.set(orx, ory, orz);
      (orbitLine.material as THREE.LineBasicMaterial).opacity = 0.34 * smooth(span(dep, 0.4, 1)) * (1 - stow);
    }
    satList.forEach((s, i) => {
      const o = smooth(clamp(dep * 1.7 - i * 0.16)),
        on = s.id === sel;
      s.g.visible = dep > 0 && stow < 1;
      if (!s.g.visible) return;
      s.sel = damp(s.sel, on ? 1 : 0, 4, dt);
      if (!(drag && drag.what === s.id)) {
        s.vy = damp(s.vy, (on ? 0.2 : 0.14) * amb, 1.4, dt);
        s.vx = damp(s.vx, 0, 2, dt);
        s.ry += s.vy * dt;
        s.rx += s.vx * dt;
        s.rx = damp(s.rx, 0.16, 0.7, dt);
      }
      const held = drag && drag.what === s.id;
      s.pull = damp(s.pull, held ? 1 : 0, held ? 10 : 0.8, dt); // a satellite in the hand comes closer and drifts back slowly
      const an = -Math.PI / 2 + i * SLOT - phase,
        sway = Math.sin(time * 0.35) * 0.06 * amb * (1 - s.sel),
        ca = Math.cos(an + sway),
        sa = Math.sin(an + sway),
        bob = Math.sin(time * 0.6 + i * 2) * 0.09 * amb,
        k3 = o * (1 + stow * 2.4);
      s.g.position.set(
        ca * orx * k3,
        lerp(15.6, oyc + sa * ory + bob, o) + s.sel * (portrait ? 0.25 : 0.55),
        -sa * orz * o,
      );
      s.g.rotation.set(s.rx, s.ry, 0);
      s.g.scale.setScalar(
        (0.25 + 0.75 * o) *
          (1 + s.hov * 0.12 + s.pull * 0.2) *
          lerp(portrait ? 0.82 : 0.86, portrait ? 1.35 : 1.42 * clamp((freeW / H) * 1.18, 0.7, 1), s.sel) *
          (1 - stow),
      );
      const spin = s.g.getObjectByName("spin");
      if (spin) spin.rotation.z += dt * 0.4 * amb;
      const turn = s.g.getObjectByName("turn");
      if (turn) turn.rotation.y -= dt * 0.5 * amb;
    });
    // bus and wings
    bus.group.visible = p > 0.598 && p < 0.895;
    {
      const up2 = smooth(span(p, 0.752, 0.785));
      bus.group.position.set(0, lerp(15.5 - smooth(span(p, 0.61, 0.66)) * 2.3, 16.95, up2), 0);
    }
    const un = smooth(span(p, 0.775, 0.822));
    bus.unfold(un);
    bus.group.rotation.set(
      (1 - smooth(span(p, 0.752, 0.785))) * -1.35 - 0.12 + Math.sin(time * 0.35) * 0.05 * amb,
      Math.sin(time * 0.27) * 0.12 * amb,
      time * 0.012 * amb * (1 - un),
    );
    // the chosen wing (on a phone: any lit wing) swings level and comes close, so its labels can be read
    const zi = portrait ? hotGroup : pinned;
    zoomed = damp(zoomed, zi >= 0 && un > 0.9 ? 1 : 0, reduced ? 60 : 5, dt);
    const base = portrait ? 0.55 : 0.79 * lerp(1, clamp(strip() / H / 0.76, 0.5, 1), narrow());
    let bs = base;
    if (zoomed > 0.002) {
      const w = bus.wings[zi >= 0 ? zi : lastWing],
        a = w.root.rotation.z,
        left = Math.cos(a) < -0.01,
        len = Math.ceil(w.tiles.length / 2) * 1.44,
        room = portrait || short ? (short ? strip() : W) : W - 166 - Math.min(480, W * 0.41),
        wpp = (2 * cp.distanceTo(bus.group.position) * Math.tan((cam.fov * Math.PI) / 360)) / H,
        zs = Math.min(2, (room * wpp * 0.93) / (len + 0.3));
      if (zi >= 0) lastWing = zi;
      const wantR = Math.atan2(Math.sin((left ? Math.PI : 0) - a), Math.cos((left ? Math.PI : 0) - a));
      busRot = damp(busRot, wantR, 6, dt);
      bs = lerp(base, zs, zoomed);
      bus.group.rotation.z = busRot * zoomed;
      bus.group.rotation.x *= 1 - zoomed;
      bus.group.rotation.y *= 1 - zoomed * 0.7;
      bus.group.position.x =
        ((left ? 1 : -1) * (1.05 + len / 2) * bs +
          (portrait || short ? 0 : (room / 2 - W * 0.3) * wpp * (1 - narrow()))) *
        zoomed;
    } else busRot = 0;
    bus.group.scale.setScalar(bs);
    if (un > 0)
      for (const w of bus.wings)
        for (const t of w.tiles) {
          const h = hover === t || t.item === hotItem ? 1 : 0,
            gH = hotGroup === t.group ? 1 : 0;
          t.lift = damp(t.lift, h ? 1.1 : gH * 0.35, 9, dt);
          t.flip = damp(t.flip, 0, 3.5, dt);
          t.hot = damp(t.hot, h ? 1 : gH * 0.75, 9, dt);
          t.mesh.scale.setScalar(1 + t.lift * 0.12);
        }
    bus.wings.forEach((w, i) => {
      w.mat.emissiveIntensity = damp(
        w.mat.emissiveIntensity,
        hotGroup === i ? 0.95 : hotGroup >= 0 ? 0.1 : 0.32,
        6,
        dt,
      );
    });

    // docking
    station.group.visible = p > 0.885;
    if (station.group.visible) {
      const ap = smooth(span(p, 0.89, 0.93));
      if (!captured) {
        ox = clamp(ox + dvx * dt, -3.2, 3.2);
        oy = clamp(oy + dvy * dt, -2.6, 2.6);
        dvx = damp(dvx, 0, 1.6, dt);
        dvy = damp(dvy, 0, 1.6, dt);
        const off = Math.hypot(ox, oy);
        aligned = off < 0.22 && p > 0.92 && !drag && !grab ? aligned + dt : 0;
        if (off < 0.5 && !drag && !grab) {
          ox = damp(ox, 0, 1.6, dt);
          oy = damp(oy, 0, 1.6, dt);
        }
        if (aligned > 0.55) {
          captured = true;
          capT = 0;
          hooks.onCapture();
        }
        v2.copy(station.group.position).project(cam);
        v.set(0, 17, station.group.position.z).project(cam);
        hooks.onDock(
          (v2.x * 0.5 + 0.5) * W,
          (0.5 - v2.y * 0.5) * H,
          clamp(1 - off / 2.4),
          (v.x * 0.5 + 0.5) * W,
          (0.5 - v.y * 0.5) * H,
        );
      } else {
        capT += dt;
        ox = damp(ox, 0, 8, dt);
        oy = damp(oy, 0, 8, dt);
      }
      const near = captured ? 1 - Math.exp(-3 * capT) * Math.cos(8 * capT) : 0,
        wob = captured ? 0 : 0.05 * amb;
      station.group.position.set(
        ox + Math.sin(time * 0.7) * wob,
        17 + oy + Math.cos(time * 0.55) * wob,
        lerp(-46, portrait ? -4.4 : -2.2, ap) + near * (portrait ? 2.2 : 2),
      );
      station.group.scale.setScalar(
        portrait ? 0.8 : Math.min(0.94, ((strip() / H) * lerp(12.2, 10.2, narrow())) / 9.5),
      );
      station.group.rotation.z = lerp(0.5, 0, ap) + ox * 0.02;
      station.hatch.rotation.y = damp(station.hatch.rotation.y, captured && capT > 0.7 ? -2.15 : 0, 3.2, dt);
      station.port.rotation.z = captured ? damp(station.port.rotation.z, Math.PI / 6, 3, dt) : 0;
    }
    renderer.shadowMap.autoUpdate = p < 0.36 || p > 0.6;
    renderer.render(scene, cam);
  }

  return {
    /** resolves once every shader is compiled, hidden parts included */ ready: warmUp(renderer, scene, cam),
    render,
    resize,
    setFree(id: string, top: number, bottom: number) {
      const z = free[id];
      if (z) {
        z.T = top;
        z.B = bottom;
      } else free[id] = { t: top, b: bottom, T: top, B: bottom };
    },
    setThrottle(n: number) {
      throttle = n;
    },
    setHold(n: number) {
      hold = n;
    },
    abort() {
      abort = 0;
    },
    get aborting() {
      return abort >= 0;
    },
    select(id: ProjectId) {
      sel = id;
      const s = satList.find((x) => x.id === id);
      if (s) s.vy += 5;
    },
    setHot(g: number, item = "") {
      hotGroup = g;
      hotItem = item;
    },
    setPin(i: number) {
      pinned = i;
    },
    setGo(i: number, on: boolean) {
      goT[i] = on ? 1 : 0;
    },
    dragPort(dx: number, dy: number, on: boolean) {
      grab = on;
      if (!captured) {
        const u = unitsPerPx();
        ox += dx * u;
        oy -= dy * u;
        dvx = dvy = 0;
      }
    },
    nudge(x: number, y: number) {
      if (!captured) {
        dvx = clamp(dvx + x, -2.4, 2.4);
        dvy = clamp(dvy + y, -2.4, 2.4);
      }
    },
    undock() {
      captured = false;
      aligned = 0;
      ox = -0.5;
      oy = 1.35;
      dvx = dvy = 0;
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      const seen = new Set<THREE.Texture>();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const ms = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
        for (const x of ms) {
          const t = (x as THREE.MeshStandardMaterial).map;
          if (t) seen.add(t);
          x.dispose();
        }
      });
      seen.forEach((t) => t.dispose());
      eU.map.value.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
