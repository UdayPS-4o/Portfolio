import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { PERSON } from "../_shared/content";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span } from "../_shared/kit";
import { createReflections, warmUp } from "../_shared/three";
import { BRASS, DARKSTEEL, RUBBER, STEEL, YEL, buildBag, strangerBag, type Bag, type Item } from "./bags";
import { N, STOPS } from "./manifest";
import { Kit, U, decal, patchReal, realMat, xrayMat, type Mat } from "./xray";

export type Mode = { filter: "all" | "organic" | "metal"; bw: boolean; invert: boolean; zoom: boolean };
export type Picked = { stop: number; id: string } | null;
type Pose = { x: number; y: number; z: number; az: number; el: number; d: number };
/** The part of the screen a card leaves free, in pixels. */
export type Free = { x0: number; y0: number; x1: number; y1: number };
const D = 9,
  HX = 3.5,
  TOP = 1.02;
const hx = (k: number) => (k === 10 ? 5.0 : HX);
const offsetAt = (k: number) => (k === 0 ? D - 0.1 : hx(k) + k * D);
/** What the lens lies on at each stop: the thing in the bag most worth seeing for real. */
const LOOK: Record<string, string> = {
  about: "tools",
  delivo: "tablet",
  tradyon: "globe",
  akin: "bell",
  fieldops: "floppy",
  ehr: "lock",
  ecommerce: "watch",
  ticketing: "tickets",
  copytrading: "coins",
  skills: "backend",
  contact: "phone",
};
const DENSE = new Set(["tools", "lock", "scanner", "chain", "turnstile", "watch"]);

export type Engine = ReturnType<typeof createEngine>;

export function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    font: string;
    reduced: boolean;
    onHover(p: Picked): void;
    onPick(p: Picked): void;
    onLamp(): void;
    label: HTMLElement;
    /** left edge of the open card, in pixels */ edge(): number;
    thud(kind: "roll" | "clink" | "curtain" | "alarm" | "pick"): void;
  },
) {
  // CPU rendering gets a lighter tier: fewer pixels, no shadow pass
  const soft = (() => {
    const g = document.createElement("canvas").getContext("webgl"),
      x = g?.getExtension("WEBGL_debug_renderer_info"),
      n = g && x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : "";
    g?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software|basic render/i.test(n);
  })();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !soft, powerPreference: "high-performance" });
  // three.js forgets the clear colour when the graphics context is lost, and the X-ray world is multiplied onto it
  const paper = () => renderer.setClearColor("#fdfefe", 1);
  paper();
  canvas.addEventListener("webglcontextrestored", paper);
  renderer.shadowMap.enabled = !soft;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.74;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(32, 1, 0.1, 90);
  const env = createReflections(
    renderer,
    (p) => p.fromScene(new RoomEnvironment(), 0.04),
    () => [scene],
  );
  scene.environment = env.texture;
  scene.add(new THREE.HemisphereLight("#eaf4ff", "#9a9184", 0.55));
  const sun = new THREE.DirectionalLight("#fff1d8", 2.5);
  sun.position.set(-7, 11, 7);
  sun.target.position.set(-1.5, 1, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -6, near: 1, far: 30 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const beacon = new THREE.PointLight("#ff7a1a", 0, 9, 1.6);
  beacon.position.set(-0.6, 4.9, 1.3);
  scene.add(beacon);
  const shared = { real: realMat(), xray: xrayMat() },
    shells = { real: realMat(true), xray: xrayMat() };
  shared.real.side = shared.xray.side = THREE.FrontSide; // closed solids: one layer is enough, and far cheaper

  const cvs = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    return c;
  };
  const std = (tex: THREE.Texture | null, p: THREE.MeshStandardMaterialParameters) =>
    patchReal(new THREE.MeshStandardMaterial({ map: tex, ...p }), false);
  const add = (k: Kit, cast = false) => {
    const d = k.duo(shared);
    d.real.castShadow = cast;
    scene.add(d.group);
    return d;
  };

  /* ---- the hall: floor, window wall, columns ---- */
  const R = rng(5);
  const floorT = new THREE.CanvasTexture(
    cvs(512, 512, (g) => {
      g.fillStyle = "#b4b8b8";
      g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) {
        g.fillStyle = ["#8f9596", "#d9dbd8", "#c4b9a5", "#6f777b"][Math.floor(R() * 4)];
        g.globalAlpha = 0.55;
        g.fillRect(R() * 512, R() * 512, 1 + R() * 4, 1 + R() * 3);
      }
      g.globalAlpha = 1;
      g.strokeStyle = "#8b9091";
      g.lineWidth = 3;
      g.strokeRect(0, 0, 512, 512);
    }),
  );
  floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping;
  floorT.repeat.set(16, 9);
  floorT.colorSpace = THREE.SRGBColorSpace;
  floorT.anisotropy = 8;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(56, 32),
    std(floorT, { roughness: 0.3, metalness: 0.05 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(-4, 0, 6);
  floor.receiveShadow = true;
  scene.add(floor);
  const skyT = new THREE.CanvasTexture(
    cvs(2048, 512, (g) => {
      const s = g.createLinearGradient(0, 0, 0, 512);
      s.addColorStop(0, "#5e9cc7");
      s.addColorStop(0.6, "#bcdbe8");
      s.addColorStop(0.8, "#f6e3c0");
      s.addColorStop(0.81, "#8d948f");
      s.addColorStop(1, "#6d7371");
      g.fillStyle = s;
      g.fillRect(0, 0, 2048, 512);
      for (let i = 0; i < 46; i++) {
        const x = R() * 2048,
          y = 60 + R() * 250;
        for (let j = 0; j < 9; j++) {
          g.fillStyle = "rgba(255,255,255,.13)";
          g.beginPath();
          g.ellipse(x + (R() - 0.5) * 170, y + (R() - 0.5) * 26, 30 + R() * 60, 8 + R() * 16, 0, 0, 7);
          g.fill();
        }
      }
      const plane = (x: number, y: number, s: number, tail: string) => {
        g.save();
        g.translate(x, y);
        g.scale(s, s);
        g.fillStyle = "#f4f6f7";
        g.beginPath();
        g.moveTo(-190, 0);
        g.quadraticCurveTo(-215, 14, -188, 26);
        g.lineTo(130, 28);
        g.lineTo(222, 0);
        g.lineTo(150, -4);
        g.lineTo(-150, -8);
        g.closePath();
        g.fill();
        g.fillStyle = tail;
        g.beginPath();
        g.moveTo(140, -2);
        g.lineTo(196, -74);
        g.lineTo(226, -74);
        g.lineTo(212, 2);
        g.fill();
        g.fillStyle = "#aab4bb";
        g.beginPath();
        g.moveTo(-30, 14);
        g.lineTo(70, 56);
        g.lineTo(100, 56);
        g.lineTo(46, 12);
        g.fill();
        g.fillStyle = "#3e4a55";
        for (let i = 0; i < 24; i++) g.fillRect(-140 + i * 11, 2, 5, 7);
        g.fillRect(-196, 4, 16, 6);
        g.fillStyle = "#5b666f";
        g.beginPath();
        g.ellipse(18, 38, 24, 10, 0, 0, 7);
        g.fill();
        g.fillStyle = "#333";
        g.fillRect(-120, 26, 4, 22);
        g.fillRect(40, 26, 4, 24);
        g.restore();
      };
      plane(560, 370, 1.05, "#f08a24");
      plane(1110, 378, 0.9, "#1f5fbf");
      plane(1660, 366, 1.1, "#3fa34d");
    }),
  );
  skyT.colorSpace = THREE.SRGBColorSpace;
  const wallMat = std(skyT, {
    roughness: 1,
    emissive: new THREE.Color("#ffffff"),
    emissiveMap: skyT,
    emissiveIntensity: 0.55,
    envMapIntensity: 0.2,
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(56, 13), wallMat);
  wall.position.set(-4, 5.6, -10);
  scene.add(wall);
  const wall2 = new THREE.Mesh(new THREE.PlaneGeometry(32, 13), wallMat);
  wall2.position.set(-31, 5.6, 6);
  wall2.rotation.y = Math.PI / 2;
  scene.add(wall2);
  const frame: Mat = { c: "#6b757d", x: "m", k: 0.1, r: 0.45, m: 0.6 };
  const hall = new Kit();
  for (let i = 0; i < 19; i++) hall.box(0.16, 12, 0.24, [-32 + i * 3.1, 6, -9.8], frame);
  for (const y of [0.35, 4.2, 8]) hall.box(56, 0.18, 0.22, [-4, y, -9.8], frame);
  for (const x of [-20, -11.5, 13])
    hall
      .cyl(0.42, 0.42, 12, [x, 6, -6.8], { c: "#dfe3e4", x: "g", k: 0.12, r: 0.5 }, undefined, 28)
      .cyl(0.46, 0.46, 0.5, [x, 0.25, -6.8], frame, undefined, 28);
  // rope posts in the foreground, waiting seats behind
  for (let i = 0; i < 5; i++) {
    const x = -16 + i * 2.6;
    hall
      .cyl(0.05, 0.05, 1.05, [x, 0.55, -3.4], STEEL)
      .cyl(0.22, 0.26, 0.06, [x, 0.04, -3.4], DARKSTEEL)
      .cyl(0.075, 0.075, 0.12, [x, 1.08, -3.4], DARKSTEEL);
    if (i < 4)
      hall.tube(
        [
          [x, 1.02, -3.4],
          [x + 1.3, 0.9, -3.4],
          [x + 2.6, 1.02, -3.4],
        ],
        0.035,
        YEL,
      );
  }
  // second conveyor
  hall
    .box(56, 0.1, 1.2, [-4, 0.78, -5.4], { c: "#2a2c2f", x: "o", k: 0.12, r: 0.9 })
    .box(56, 0.22, 0.08, [-4, 0.72, -4.75], { ...STEEL, k: 0.14 });
  for (let i = 0; i < 12; i++) hall.box(0.12, 0.7, 0.9, [-30 + i * 5, 0.35, -5.4], { ...DARKSTEEL, k: 0.16 });
  add(hall);
  const strangers = Array.from({ length: 7 }, (_, i) => {
    const d = strangerBag(i).duo(shared);
    d.group.position.set(0, 0.8, -5.4);
    d.real.castShadow = false;
    scene.add(d.group);
    return d.group;
  });

  /* ---- our conveyor ---- */
  const beltT = new THREE.CanvasTexture(
    cvs(256, 64, (g) => {
      g.fillStyle = "#33363a";
      g.fillRect(0, 0, 256, 64);
      for (let i = 0; i < 900; i++) {
        g.fillStyle = R() > 0.5 ? "#3d4045" : "#282a2d";
        g.fillRect(R() * 256, R() * 64, 2, 1);
      }
      g.fillStyle = "#1c1e20";
      g.fillRect(0, 0, 9, 64);
      g.fillStyle = "#4b4f55";
      g.fillRect(9, 0, 5, 64);
      g.fillStyle = "#ffcc00";
      g.fillRect(120, 0, 18, 3);
      g.fillRect(120, 61, 18, 3);
    }),
  );
  beltT.wrapS = beltT.wrapT = THREE.RepeatWrapping;
  beltT.repeat.set(56, 1);
  beltT.colorSpace = THREE.SRGBColorSpace;
  beltT.anisotropy = 8;
  const beltTop = new THREE.Mesh(new THREE.PlaneGeometry(56, 2.6), std(beltT, { roughness: 0.82 }));
  beltTop.rotation.x = -Math.PI / 2;
  beltTop.position.set(-4, TOP - 0.01, 0);
  beltTop.receiveShadow = true;
  scene.add(beltTop);
  const bk = new Kit();
  bk.box(56, 0.05, 2.6, [-4, TOP - 0.05, 0], { ...RUBBER, x: "o", k: 0.16 }).box(
    56,
    0.03,
    2.6,
    [-4, TOP - 0.46, 0],
    { ...RUBBER, x: "o", k: 0.1 },
  );
  for (const z of [-1.46, 1.46])
    bk.box(56, 0.1, 0.12, [-4, TOP + 0.02, z], { ...STEEL, k: 0.3 }, 0.03).box(
      56,
      0.12,
      0.06,
      [-4, TOP - 0.5, z],
      { ...DARKSTEEL, k: 0.3 },
    );
  for (let i = 0; i < 15; i++) {
    const x = -30 + i * 4 + 1.6;
    for (const z of [-1.2, 1.2])
      bk.box(0.12, 0.6, 0.12, [x, 0.3, z], { ...DARKSTEEL, k: 0.4 }).box(
        0.34,
        0.04,
        0.26,
        [x, 0.02, z],
        DARKSTEEL,
      );
    bk.box(0.07, 0.07, 2.4, [x, 0.2, 0], { ...STEEL, k: 0.35 });
  }
  for (const x of [-10, 4.6, 12])
    bk.box(0.8, 0.44, 0.7, [x, 0.3, 0.35], { c: "#3fa34d", x: "g", k: 0.35, r: 0.5 }, 0.05)
      .cyl(0.16, 0.16, 0.7, [x, 0.3, 0.35], { ...DARKSTEEL, x: "d", k: 0.7 }, [0, 0, Math.PI / 2])
      .tor(0.2, 0.05, [x + 0.46, 0.34, 0.35], BRASS, [0, Math.PI / 2, 0]);
  add(bk);
  const rk = new Kit();
  rk.cyl(0.17, 0.17, 2.7, [0, 0, 0], { ...STEEL, k: 0.1 }, [Math.PI / 2, 0, 0], 14).cyl(
    0.045,
    0.045,
    3.0,
    [0, 0, 0],
    { ...DARKSTEEL, x: "m", k: 0.22 },
    [Math.PI / 2, 0, 0],
    8,
  );
  for (let i = 0; i < 3; i++)
    rk.cyl(
      0.03,
      0.03,
      2.78,
      [Math.cos(i * 2.094) * 0.1, Math.sin(i * 2.094) * 0.1, 0],
      { ...DARKSTEEL, c: "#ffcc00", k: 0.14, m: 0.1 },
      [Math.PI / 2, 0, 0],
      6,
    );
  const rg = rk.geo(),
    RN = 58,
    roll = [new THREE.InstancedMesh(rg, shared.real, RN), new THREE.InstancedMesh(rg, shared.xray, RN)];
  roll[1].renderOrder = 5;
  roll.forEach((m) => {
    m.frustumCulled = false;
    scene.add(m);
  });
  const M = new THREE.Matrix4();

  /* ---- the portal ---- */
  const cream: Mat = { c: "#e9edee", x: "m", k: 0.22, r: 0.4, m: 0.1 },
    H = 3.95;
  const ar = new Kit();
  ar.box(1.7, 1.0, 4.0, [-0.88, H + 0.5, 0], cream, 0.12)
    .box(1.7, H, 0.9, [-0.88, H / 2, -2.05], cream, 0.1)
    .box(0.2, H, 0.24, [-0.13, H / 2, 1.78], { ...STEEL, k: 0.4 }, 0.04)
    .box(1.7, 0.5, 0.5, [-0.88, 0.25, 1.75], cream, 0.08)
    .box(1.5, 0.62, 0.06, [-0.88, H + 0.5, 2.0], DARKSTEEL, 0.04);
  for (let i = 0; i < 9; i++) ar.box(0.05, 0.4, 0.03, [-1.45 + i * 0.09, H + 0.5, 2.04], RUBBER);
  ar.box(0.32, 0.2, 0.03, [-0.36, H + 0.58, 2.04], YEL, 0.02);
  // generator inside the housing: visible with the lens
  ar.cyl(0.3, 0.3, 0.9, [-0.9, H + 0.48, -0.6], { ...BRASS, x: "d", k: 0.8 }, [0, 0, Math.PI / 2]).cyl(
    0.12,
    0.2,
    0.4,
    [-0.9, H + 0.2, 0.6],
    { ...STEEL, x: "d", k: 0.8 },
  );
  for (let i = 0; i < 6; i++)
    ar.tor(0.33, 0.03, [-1.25 + i * 0.14, H + 0.48, -0.6], { c: "#d98032", x: "m", k: 0.8, r: 0.3, m: 0.9 }, [
      0,
      Math.PI / 2,
      0,
    ]);
  for (let i = 0; i < 7; i++)
    ar.box(0.5, 0.3, 0.06, [-0.9, 0.9 + i * 0.42, -2.05], { c: "#1f7a46", x: "g", k: 0.6 });
  // hazard feet
  for (let i = 0; i < 5; i++) ar.box(0.17, 0.42, 0.02, [-1.55 + i * 0.33, 0.25, 2.01], i % 2 ? RUBBER : YEL);
  add(ar, true);
  const glow = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, H - TOP, 0.05),
    new THREE.MeshBasicMaterial({ color: "#ff5c14", toneMapped: false }),
  );
  glow.position.set(-0.005, (H + TOP) / 2, 1.63);
  const glow2 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 3.2), glow.material);
  glow2.position.set(-0.005, H - 0.03, 0);
  const glow3 = glow.clone();
  glow3.position.z = -1.58;
  scene.add(glow, glow2, glow3);
  // beacon lamp
  const lampMat = new THREE.MeshStandardMaterial({
    color: "#f08a24",
    emissive: "#ff6a00",
    emissiveIntensity: 0.35,
    roughness: 0.2,
    transparent: true,
    opacity: 0.92,
  });
  const lamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.18, 6, 18), lampMat);
  lamp.position.set(-0.6, H + 1.22, 1.3);
  const lk = new Kit();
  lk.cyl(0.24, 0.26, 0.12, [-0.6, H + 1.05, 1.3], DARKSTEEL);
  add(lk);
  scene.add(lamp);
  // rubber curtain
  const strips = Array.from({ length: 11 }, (_, i) => {
    const k = new Kit();
    k.box(0.035, 2.72, 0.262, [0, -1.36, 0], {
      c: i % 5 === 2 ? "#3b3e42" : "#26282b",
      x: "m",
      k: 0.4,
      r: 0.75,
    }).box(0.04, 0.06, 0.262, [0, -2.6, 0], { ...YEL, x: "o" });
    const d = k.duo(shared);
    d.group.position.set(-0.45, H - 0.05, -1.36 + i * 0.272);
    scene.add(d.group);
    return { g: d.group, a: 0, v: 0, z: -1.36 + i * 0.272 };
  });

  /* ---- the sign: solid on the left, wires and tubes on the right ---- */
  const makeSign = (portrait: boolean) => {
    const lines = portrait ? ["Uday", "Pratap Singh", "Parihar"] : [PERSON.name],
      sw = portrait ? 4.1 : 9.4,
      sh = portrait ? 2.35 : 1.16,
      sy = H + 1.02 + sh / 2 + (portrait ? 0 : 0.42);
    const sign = new THREE.Group();
    sign.position.set(portrait ? -0.55 : 0.95, sy, 1.9);
    scene.add(sign);
    const sk = new Kit();
    sk.box(sw, sh, 0.34, [0, 0, 0], { ...YEL, k: 0.22 }, 0.06)
      .box(sw + 0.08, 0.07, 0.4, [0, sh / 2, 0], { ...DARKSTEEL, k: 0.35 })
      .box(sw + 0.08, 0.07, 0.4, [0, -sh / 2, 0], { ...DARKSTEEL, k: 0.35 });
    for (const y of [-0.28, 0.28])
      sk.cyl(
        0.05,
        0.05,
        sw * 0.94,
        [0, y * sh, -0.04],
        { c: "#ffffff", x: "g", k: 0.4 },
        [0, 0, Math.PI / 2],
        10,
      );
    for (let i = 0; i < 8; i++)
      sk.box(0.34, 0.16, 0.12, [-sw / 2 + 0.6 + (i * (sw - 1.2)) / 7, 0, -0.06], {
        ...DARKSTEEL,
        x: "d",
        k: 0.35,
      });
    for (const s of [-1, 1]) sk.cyl(0.025, 0.025, 8, [s * sw * 0.4, 4 + sh / 2, 0], { ...STEEL, k: 0.5 });
    const sd = sk.duo(shared);
    sign.add(sd.group);
    const pxw = 2048,
      pxh = Math.round((pxw * sh) / sw);
    const txt = decal(
      cvs(pxw, pxh, (g) => {
        g.fillStyle = "#14171a";
        g.textBaseline = "middle";
        g.textAlign = "center";
        let fs = (pxh / lines.length) * 0.86;
        g.font = `700 ${fs}px ${o.font}`;
        const w = Math.max(...lines.map((l) => g.measureText(l).width));
        fs *= Math.min(1, (pxw * 0.93) / w);
        g.font = `700 ${fs}px ${o.font}`;
        lines.forEach((l, i) => g.fillText(l, pxw / 2, pxh * ((i + 0.55) / lines.length)));
      }),
      sw,
      sh,
      "d",
      1.15,
    );
    txt.position.z = 0.178;
    sign.add(txt);
    return sign;
  };
  const signs = [makeSign(false), makeSign(true)];

  /* ---- bags ---- */
  const bags: (Bag & { yaw: number; vyaw: number; bob: number })[] = [];
  let loaded = 1;
  const makeBag = (i: number) => {
    const b = Object.assign(buildBag(STOPS[i].id, shells, o.font), { yaw: 0, vyaw: 0, bob: 0 });
    b.group.position.y = TOP;
    b.group.visible = false;
    scene.add(b.group);
    bags[i] = b;
  };
  makeBag(1);

  /* ---- state ---- */
  const mode: Mode = { filter: "all", bw: false, invert: false, zoom: false };
  const lens = { x: -999, y: -999, r: 0, on: false };
  let W = 1,
    Hh = 1,
    zoom = 1,
    hover: Item | null = null,
    pinned: Item | null = null,
    stop = 0,
    alarm = 0,
    lampForce = 0,
    prevB = offsetAt(0),
    org = 1,
    met = 1,
    press = 0;
  const ptr = { x: 0, y: 0, in: false, down: false, sx: 0, sy: 0, moved: false, dirty: false, lx: 0 },
    nd = new THREE.Vector2(),
    ray = new THREE.Raycaster(),
    par = { x: 0, y: 0 };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(W, Hh, false);
    },
    { max: soft ? 0.5 : 1.75, min: soft ? 0.36 : 0.75 },
  );
  const resize = () => {
    W = canvas.clientWidth || window.innerWidth;
    Hh = canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(gov.dpr);
    renderer.setSize(W, Hh, false);
  };
  resize();
  // setSize empties the canvas, so a new size waits for the frame that draws it
  let dirty = false;
  const ro = new ResizeObserver(() => {
    dirty = true;
  });
  ro.observe(canvas);

  /* ---- camera ---- */
  // On phones the card covers most of the screen: every stop is framed into the part that stays free, `goal`, and `free` follows it softly.
  let goal: Free[] | null = null,
    free: Free[] | null = null,
    poses: Pose[] = [],
    shX: number[] = [],
    shY: number[] = [];
  const LENS = 0.5735; // height of the picture at distance 1
  const holdPose = (k: number): Pose => {
    const p = W / Hh < 0.85,
      b = (d: number) => d * (p ? 1.72 : 1);
    const T: Pose[] = [
      { x: p ? 0 : 1.45, y: p ? 4.3 : 3.95, z: 0, az: -0.2, el: 0.03, d: p ? 19.6 : 13.6 },
      { x: HX, y: p ? 2.15 : 2.35, z: 0, az: 0.02, el: 0.12, d: b(p ? 8.4 : 7.6) },
      { x: HX, y: 2.1, z: 0, az: -0.42, el: 0.3, d: b(7.9) },
      { x: HX, y: 2.1, z: 0, az: 0.05, el: 0.2, d: b(7.8) },
      { x: HX, y: 2.35, z: 0, az: -0.3, el: 0.04, d: b(7.9) },
      { x: HX, y: 1.95, z: 0, az: 0.34, el: 0.6, d: b(7.8) },
      { x: HX, y: 2.15, z: 0, az: -0.36, el: 0.1, d: b(7.6) },
      { x: HX, y: 2.25, z: 0, az: 0.03, el: 0.3, d: b(7.9) },
      { x: HX, y: 2.0, z: 0, az: -0.5, el: 0.22, d: b(7.8) },
      { x: HX, y: 1.95, z: 0, az: 0.06, el: 0.44, d: b(7.3) },
      { x: p ? 5.0 : 5.3, y: 1.1, z: 0.1, az: p ? 1.25 : -0.5, el: p ? 0.95 : 0.85, d: p ? 18 : 12.7 },
      { x: p ? HX : HX + 0.1, y: p ? 1.3 : 0.95, z: 0, az: p ? -0.3 : -0.34, el: 0.66, d: b(p ? 7.2 : 7.4) },
    ];
    const r = free?.[k],
      P = T[k];
    if (!r) return P;
    const fw = r.x1 - r.x0,
      fh = Math.max(90, r.y1 - r.y0);
    if (k === 0) {
      const u = p ? Math.min(fh / 5.2, W / 5.8) : Math.min(fw / 10.9, fh / 6.9);
      return { ...P, x: p ? 0 : 0.95, y: p ? 4.9 : 3.55, d: Hh / (LENS * u) };
    }
    const g = bags[k];
    if (!g) return P;
    if (k === 10) {
      P.az = -0.62;
      P.el = p ? 0.9 : 0.8;
      P.x = 5;
    }
    const L = 2 * g.half,
      deep = k === 10 ? 2.7 : k === 11 ? 1.9 : 1.6,
      c = Math.cos(P.az),
      n = Math.abs(Math.sin(P.az)),
      tall = g.height + (k < 10 ? 0.12 : 0);
    const u = Math.min(
      (fw * 0.94) / (L * c + deep * n),
      (fh * 0.92) / (tall * Math.cos(P.el) + (L * n + deep * c) * Math.sin(P.el)),
    );
    return { ...P, y: TOP + tall / 2, d: Hh / (LENS * u) + deep * 0.4 };
  };
  const place = () => {
    poses = Array.from({ length: N }, (_, k) => holdPose(k));
    shX = poses.map((_, k) => (free ? 0.5 - (free[k].x0 + free[k].x1) / 2 / W : k ? 0.18 : 0));
    shY = poses.map((_, k) => (free ? 0.5 - (free[k].y0 + free[k].y1) / 2 / Hh : 0));
  };
  const MID: Pose[] = [
    { x: -1.5, y: 2.2, z: 0, az: -0.95, el: 0.2, d: 8 },
    { x: -2, y: 2, z: 0, az: 0.95, el: 0.25, d: 10 },
    { x: -1.4, y: 1.6, z: 0, az: -0.5, el: 1.25, d: 13 },
    { x: -1.5, y: 2.1, z: 0, az: -1.75, el: 0.2, d: 12 },
    { x: -1.5, y: 2.0, z: 0, az: 0.8, el: -0.04, d: 9 },
    { x: -2.6, y: 2, z: 0, az: -0.2, el: 0.5, d: 14 },
    { x: -1.4, y: 1.6, z: 0, az: -1.5, el: 0.75, d: 11 },
    { x: -1.5, y: 2, z: 0, az: 0.7, el: 0.1, d: 7.5 },
    { x: -2, y: 1.8, z: 0, az: 0.1, el: 1.2, d: 13 },
    { x: -3, y: 1.6, z: 0, az: -1.6, el: 0.35, d: 12 },
    { x: -1.6, y: 1.8, z: 0, az: 0.9, el: 0.5, d: 12 },
  ];
  let shiftX = 0,
    shiftY = 0;
  const cur: Pose = { x: 0, y: 0, z: 0, az: 0, el: 0, d: 10 },
    keys = ["x", "y", "z", "az", "el", "d"] as const;
  const solve = (s: number) => {
    const k = Math.min(N - 2, Math.floor(s)),
      f = s - k,
      t = smooth(span(f, 0.2, 0.8)),
      a = poses[k],
      b = poses[k + 1],
      m = MID[k],
      pf = W / Hh < 0.85 ? 1.45 : 1;
    for (const q of keys) {
      const mv = q === "d" ? m.d * pf : m[q];
      cur[q] = lerp(lerp(a[q], mv, t), lerp(mv, b[q], t), t);
    }
    // holding still would be dead scroll: keep circling the bag while it rests
    const near = Math.round(s),
      loc = s - near;
    cur.az +=
      Math.max(-0.25, Math.min(0.25, loc)) *
      (near === 0 ? 0.35 : 1.15) *
      (1 - Math.abs(clamp(Math.abs(loc) * 2) ** 4));
    const tr = smooth(clamp(1 - Math.abs(loc) * 2.1)),
      still = lerp(0.5, 1, tr); // the free part only matters while a card is up
    shiftX = lerp(shX[k], shX[k + 1], t) * still;
    shiftY = lerp(shY[k], shY[k + 1], t) * still;
    return lerp(offsetAt(k), offsetAt(k + 1), smooth(span(f, 0.16, 0.86)));
  };
  /** Exit plane: far away for most of the ride. At the trays it stands between the third and fourth, at the end everything is out of the scanner and solid again. */
  const exitAt = (s: number) =>
    s < 10 ? lerp(34, 5.72, smooth(span(s, 9.3, 9.9))) : lerp(5.72, 0.9, smooth(span(s, 10.15, 10.8)));
  const V = new THREE.Vector3(),
    SP = new THREE.Vector3(),
    B3 = new THREE.Box3();
  const pickAt = (x: number, y: number, reach = [8, 16]): Item | "lamp" | null => {
    // undo the view offset: NDC on the shifted camera is already handled by projectionMatrix
    nd.set((x / W) * 2 - 1, -(y / Hh) * 2 + 1);
    ray.setFromCamera(nd, cam);
    if (ray.intersectObject(lamp, false).length) return "lamp";
    const b = bags[Math.max(1, stop)];
    if (!b || !b.group.visible) return null;
    const list = b.items.map((i) => i.xray),
      hit = ray.intersectObjects(list, false)[0];
    if (hit) return hit.object.userData.item as Item;
    // thin things are hard to hit, and a press on the skin of the bag should never be dead: take the nearest thing
    for (const r of reach)
      for (let a = 0; a < 8; a++) {
        nd.set(((x + Math.cos(a * 0.785) * r) / W) * 2 - 1, -((y + Math.sin(a * 0.785) * r) / Hh) * 2 + 1);
        ray.setFromCamera(nd, cam);
        const h = ray.intersectObjects(list, false)[0];
        if (h) return h.object.userData.item as Item;
      }
    return null;
  };
  const idOf = (it: Item | null): Picked => (it ? { stop: Math.max(1, stop), id: it.id } : null);
  const setHover = (it: Item | null) => {
    if (it === hover) return;
    hover = it;
    canvas.style.cursor = it ? "pointer" : "grab";
    o.onHover(idOf(it));
    if (it && DENSE.has(it.id)) {
      alarm = 1;
      o.thud("alarm");
    }
  };
  const pin = (it: Item | null) => {
    pinned = it;
    if (it) {
      it.vy = 2.6;
      o.thud("pick");
      if (stop === 10) o.thud("clink");
    }
    o.onPick(idOf(it));
  };
  const pos = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ptr.x = e.clientX - r.left;
    ptr.y = e.clientY - r.top;
  };
  const down = (e: PointerEvent) => {
    if (e.button || e.ctrlKey) return;
    pos(e);
    Object.assign(ptr, { down: true, sx: ptr.x, sy: ptr.y, lx: ptr.x, moved: false });
    canvas.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    pos(e);
    ptr.in = true;
    ptr.dirty = true;
    if (ptr.down) {
      if (Math.hypot(ptr.x - ptr.sx, ptr.y - ptr.sy) > 6) {
        ptr.moved = true;
        canvas.style.cursor = "grabbing";
      }
      if (ptr.moved) {
        const b = bags[Math.max(1, stop)];
        if (b) {
          const dx = (ptr.x - ptr.lx) * 0.011;
          b.yaw += dx;
          b.vyaw = dx * 40;
        }
      }
      ptr.lx = ptr.x;
    }
  };
  const tap = (x: number, y: number, touch: boolean) => {
    const h = pickAt(x, y, touch ? [12, 24, 36, 52] : [8, 16, 30, 46, 62]);
    if (h === "lamp") {
      api.flash();
      o.onLamp();
    } else pin(h === pinned ? null : h);
  };
  const up = (e: PointerEvent) => {
    if (!ptr.down) return;
    pos(e);
    ptr.down = false;
    canvas.style.cursor = "grab";
    if (!ptr.moved) tap(ptr.x, ptr.y, e.pointerType === "touch");
  };
  const leave = () => {
    ptr.in = false;
    setHover(null);
  };
  const cancel = () => {
    ptr.down = false;
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("pointerleave", leave);

  place();
  let curtainWas = false,
    first = true,
    dead = false;
  const api = {
    /** builds the other bags one by one while the drawing still covers the canvas, then resolves once every shader is compiled */
    compiled: (async () => {
      while (loaded < N - 1) {
        await new Promise((r) => setTimeout(r));
        if (dead) return;
        makeBag(++loaded);
      }
      return warmUp(renderer, scene, cam);
    })(),
    mode,
    lens,
    /** a press on the lens that does not move it picks what lies under it */ tap,
    hoverAt(x: number, y: number) {
      ptr.x = x;
      ptr.y = y;
      ptr.in = ptr.dirty = true;
    },
    leave,
    flash() {
      lampForce = 2.4;
      alarm = 1;
      o.thud("alarm");
    },
    pick(stopI: number, id: string | null) {
      const b = bags[stopI];
      pin(id && b ? (b.items.find((i) => i.id === id) ?? null) : null);
    },
    peek(stopI: number, id: string | null) {
      const b = bags[stopI];
      setHover(id && b ? (b.items.find((i) => i.id === id) ?? null) : null);
    },
    setMode(m: Partial<Mode>) {
      Object.assign(mode, m);
      press = 1;
    },
    ready: () => loaded >= N - 1,
    /** Tells the camera which part of the screen is free at every stop. null: a wide window, framed by hand. */
    fit(f: Free[] | null) {
      goal = f;
      if (!f || !free || first) free = f && f.map((r) => ({ ...r }));
      place();
    },
    /** Where the lens rests at stop k, in canvas pixels: on the housing at first, to show the tube inside, then on something in the bag. */
    spot(k: number): { x: number; y: number } | null {
      const b = bags[Math.max(1, k)],
        it = b?.items.find((i) => i.id === LOOK[STOPS[k].id]);
      if (k === 0) SP.set(-1.0, free ? (W / Hh < 0.85 ? 4.93 : 5.34) : H + 0.42, 1.9);
      else if (!b || !it) return null;
      else {
        SP.copy(it.xray.geometry.boundingSphere!.center).add(b.group.position);
        if (k === 9) SP.y -= 0.22;
        if (k === 1) {
          SP.x += 0.1;
          SP.y += 0.1;
        }
      }
      SP.project(cam);
      if (k > 0 && k < N - 1 && k < loaded && SP.x > (W / Hh < 0.85 ? 0.8 : 0.34)) return api.spot(k + 1); // this bag has left: look into the one coming through the portal
      return { x: (SP.x * 0.5 + 0.5) * W, y: (-SP.y * 0.5 + 0.5) * Hh + (free && k === 0 ? lens.r + 12 : 0) }; // small screens: right under the sign, never on the name
    },
    frame(dt: number, time: number, progress: number) {
      if (dirty) {
        dirty = false;
        resize();
        place();
      }
      gov.sample(dt);
      if (goal && free) {
        let off = 0;
        const a = o.reduced ? 1 : 1 - Math.exp(-6 * dt);
        for (let i = 0; i < N; i++)
          for (const q of ["x0", "y0", "x1", "y1"] as const) {
            const e = goal[i][q] - free[i][q];
            off = Math.max(off, Math.abs(e));
            free[i][q] += Math.abs(e) < 0.3 ? e : e * a;
          }
        if (off > 0) place();
      }
      const s0 = progress * (N - 1),
        s = o.reduced ? Math.round(s0) : s0,
        ns = Math.round(s);
      if (ns !== stop) {
        stop = ns;
        pin(null);
        setHover(null);
      }
      const exit = exitAt(s);
      U.uExit.value = exit;
      signs[0].visible = s < 1.5 && W / Hh >= 0.85;
      signs[1].visible = s < 1.5 && W / Hh < 0.85;
      const B = solve(s),
        port = W / Hh < 0.85,
        dB = B - prevB;
      prevB = B;
      zoom = damp(zoom, mode.zoom && stop > 0 ? 0.68 : 1, 7, dt);
      // belt, rollers
      beltT.offset.x = -B;
      const ang = -B / 0.17 - (o.reduced ? 0 : time * 0.15);
      for (let i = 0; i < RN; i++) {
        M.makeRotationZ(ang);
        M.setPosition(-31 + i * 0.94, TOP - 0.25, 0);
        roll[0].setMatrixAt(i, M);
        roll[1].setMatrixAt(i, M);
      }
      roll[0].instanceMatrix.needsUpdate = roll[1].instanceMatrix.needsUpdate = true;
      strangers.forEach((g, i) => {
        const L = 46;
        g.position.x = 20 - ((((i * 6.4 + B * 0.5 + (o.reduced ? 0 : time * 0.45)) % L) + L) % L);
      });
      // bags
      const lensOn = lens.r > 0;
      let pushTop = 0,
        pushDir = 1;
      for (let i = 1; i <= loaded; i++) {
        const b = bags[i],
          x = B - i * D;
        b.group.visible = x > -17 && x < 13;
        if (!b.group.visible) continue;
        b.bob = damp(b.bob, clamp(dB * 0.35, -0.05, 0.05), 6, dt);
        b.group.position.x = x;
        b.spin.rotation.z = -b.bob * 0.6;
        if (!(ptr.down && ptr.moved && i === Math.max(1, stop))) {
          b.yaw += b.vyaw * dt * 0.4;
          b.vyaw = damp(b.vyaw, 0, 3.2, dt);
          b.yaw = damp(b.yaw, i === stop ? Math.round(b.yaw / (Math.PI * 2)) * Math.PI * 2 : 0, 0.55, dt);
        }
        b.spin.rotation.y = b.yaw + (i === stop && ptr.in && !ptr.down && !o.reduced ? par.x * 0.08 : 0);
        const showR = x - b.half * 1.2 < 0 || x + b.half * 1.2 > exit || lensOn,
          showX = (x + b.half * 1.2 > 0 && x - b.half * 1.2 < exit) || lensOn;
        b.spin.children.forEach((c) => {
          c.children[0].visible = showR;
          c.children[1].visible = showX;
        });
        for (const it of b.items) {
          const on = it === hover || it === pinned;
          it.lift = damp(it.lift, on ? 1 : 0, 10, dt);
          it.hi(it.lift);
          it.vy += (-it.y * 120 - it.vy * 9) * dt;
          it.y += it.vy * dt;
          it.group.position.y = Math.max(-0.02, it.y) + it.lift * (i === 10 ? 0.16 : 0.03);
          it.group.position.z = it.lift * 0.05;
        }
        if (Math.abs(x + 0.45) < b.half) {
          pushTop = Math.max(pushTop, b.height);
          pushDir = dB < -0.0004 ? -1 : 1;
        }
      }
      // curtain
      for (const c of strips) {
        const hit = pushTop > 0 && (Math.abs(c.z) < 0.62 || pushTop < 1),
          tgt = hit
            ? pushDir * Math.acos(clamp((H - TOP - 0.05 - pushTop) / 2.72, -0.2, 1)) * (pushTop < 1 ? 1.6 : 1)
            : 0;
        c.v += ((tgt - c.a) * 95 - c.v * 7.5) * dt;
        c.a += c.v * dt;
        c.g.rotation.z = c.a + (o.reduced ? 0 : Math.sin(time * 1.3 + c.z * 4) * 0.012);
      }
      if (pushTop > 0 !== curtainWas) {
        curtainWas = pushTop > 0;
        if (!first) o.thud("curtain");
      }
      if (Math.abs(dB) > 0.05) o.thud("roll");
      // lamp
      lampForce = Math.max(0, lampForce - dt);
      alarm = damp(alarm, (hover && DENSE.has(hover.id)) || lampForce > 0 ? 1 : 0, 6, dt);
      const pulse = alarm * (0.55 + 0.45 * Math.sin(time * 11));
      lampMat.emissiveIntensity = 0.35 + pulse * 5;
      beacon.intensity = pulse * 45;
      // modes
      press = damp(press, 0, 8, dt);
      org = damp(org, mode.filter === "metal" ? 0.05 : 1, 9, dt);
      met = damp(met, mode.filter === "organic" ? 0.05 : 1, 9, dt);
      U.uOrg.value = org;
      U.uMet.value = met;
      U.uBW.value = mode.bw ? 1 : 0;
      U.uTime.value = time;
      const pr = renderer.getPixelRatio();
      U.uLens.value.set(lens.x * pr, (Hh - lens.y) * pr, lens.r * pr);
      // camera
      par.x = damp(par.x, ptr.in ? (ptr.x / W) * 2 - 1 : 0, 3, dt);
      par.y = damp(par.y, ptr.in ? (ptr.y / Hh) * 2 - 1 : 0, 3, dt);
      const az = cur.az + (o.reduced ? 0 : par.x * 0.06),
        el = cur.el - (o.reduced ? 0 : par.y * 0.03),
        d = cur.d * zoom,
        asp = W / Hh,
        fit = port || free ? 1 : clamp(1.55 / asp, 1, 1.5);
      cam.position.set(
        cur.x + Math.sin(az) * Math.cos(el) * d * fit,
        Math.max(0.35, cur.y + Math.sin(el) * d * fit),
        cur.z + Math.cos(az) * Math.cos(el) * d * fit,
      );
      cam.lookAt(cur.x, cur.y, cur.z);
      cam.aspect = asp;
      cam.setViewOffset(W, Hh, W * shiftX, Hh * shiftY, W, Hh);
      cam.updateMatrixWorld();
      if (ptr.dirty && ptr.in && !ptr.down) {
        ptr.dirty = false;
        const h = pickAt(ptr.x, ptr.y);
        setHover(h === "lamp" ? null : h);
        if (h === "lamp") canvas.style.cursor = "pointer";
      }
      // leader label follows the object
      const f = hover ?? pinned;
      if (f) {
        B3.setFromObject(f.xray);
        B3.getCenter(V);
        V.y = B3.max.y - 0.04;
        V.project(cam);
        const box = o.label.firstElementChild as HTMLElement | null,
          bw = box?.offsetWidth ?? 0,
          bh = box?.offsetHeight ?? 0,
          x = clamp((V.x * 0.5 + 0.5) * W, 20, W - 20),
          edge = port ? W - 10 : Math.max(bw + 20, o.edge() - 14);
        o.label.style.transform = `translate3d(${x.toFixed(1)}px, ${Math.max((free ? 96 : 112) + bh, (-V.y * 0.5 + 0.5) * Hh).toFixed(1)}px, 0)`;
        o.label.style.setProperty("--sx", `${clamp(x - 34, 10, Math.max(10, edge - bw)) - x}px`);
      }
      renderer.render(scene, cam);
      first = false;
    },
    dispose() {
      dead = true;
      ro.disconnect();
      canvas.removeEventListener("webglcontextrestored", paper);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("pointerleave", leave);
      scene.traverse((q) => {
        const m = q as THREE.Mesh;
        if (!m.isMesh) return;
        m.geometry.dispose();
        (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => {
          const t = (x as THREE.MeshStandardMaterial).map;
          t?.dispose?.();
          x.dispose();
        });
      });
      [floorT, skyT, beltT].forEach((t) => t.dispose());
      env.dispose();
      renderer.dispose();
    },
  };
  return api;
}
