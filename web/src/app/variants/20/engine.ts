import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span } from "../_shared/kit";
import type { createSound } from "../_shared/kit";
import { createReflections, warmUp } from "../_shared/three";
import { PERSON, PROJECTS, ROLES, SKILLS, role } from "../_shared/content";
import { LAYERS, createBand } from "./audio";
import { buildMachines, buildSpeakerCorner, paintGrille, type Beat, type Kit } from "./details";

export type Rect = { x: number; y: number; w: number; h: number };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const COB = "#1f3fd8",
  CREAM = "#fff1dc",
  ORG = "#ff6a2b",
  NAVY = "#111a4e",
  PEACH = "#ffd3bf",
  PINK = "#ff9fb0",
  SKY = "#7fb2ff",
  AMB = "#ffb22e";
export const GROUP = [ORG, "#ffc247", PINK, SKY, CREAM];
type Cam = { at: [number, number, number]; az: number; el: number; w: number; h: number };
const CX = (i: number) => -4.1 + i * 3.3;
const CAMS: Cam[] = [
  { at: [0, 0, 0], az: -0.28, el: 0.86, w: 47, h: 27.5 },
  { at: [-14, 0, -5.5], az: 0.55, el: 0.72, w: 16, h: 12.5 },
  { at: [-11, 0, 7.6], az: -0.3, el: 0.74, w: 22, h: 11 },
  { at: [4, 0.4, 8], az: 0.34, el: 0.82, w: 11, h: 10.5 },
  { at: [12.5, 0, 8], az: -0.36, el: 0.8, w: 9.5, h: 10.5 },
  /* the five cartridges: same shelf, five different seats */
  { at: [CX(0) + 0.3, 1.3, -1.9], az: 0.42, el: 0.5, w: 7.6, h: 6.4 },
  { at: [CX(1) + 0.2, 1.1, -1.7], az: -0.5, el: 0.8, w: 7.2, h: 6.6 },
  { at: [CX(2) + 0.2, 1.4, -1.9], az: 0.14, el: 0.4, w: 7, h: 6 },
  { at: [CX(3), 0.9, -1.5], az: -0.22, el: 0.96, w: 7, h: 6.6 },
  { at: [CX(4), 1.3, -1.9], az: 0.62, el: 0.42, w: 7.6, h: 6.2 },
  { at: [18.8, 0.4, 5.9], az: -0.4, el: 0.98, w: 9, h: 8.6 },
  { at: [16.5, 0, -6.1], az: -0.12, el: 1.14, w: 12, h: 13.4 },
  { at: [19.3, 0.2, 11.4], az: 0.4, el: 0.66, w: 9, h: 7.6 },
];
const PATTERN = [
  [0, 4, 8, 12, 14],
  [2, 4, 6, 10, 12, 14, 15],
  [0, 3, 6, 8, 11, 14],
  [0, 3, 10],
  [2, 5, 6, 9, 12, 15],
];
const SX = (s: number) => -19.9 + s * 1.17,
  SZ = (r: number) => 3.6 + r * 1.42;
const EGG = "112143";

export function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    fonts: [string, string];
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    region: (i: number) => Rect;
    say: (s: string) => void;
    copy: () => void;
    toggleSound: () => void;
    onKicks: (row: boolean[]) => void;
    onCut: (v: number) => void;
    onTempo: (v: number) => void;
  },
) {
  const [dotF, textF] = o.fonts,
    band = createBand(o.sound),
    touch = matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(PEACH);
  scene.fog = new THREE.Fog(PEACH, 90, 190);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 260),
    box = new THREE.Group();
  scene.add(box);
  const env = createReflections(
    renderer,
    (pm) => {
      const room = new THREE.Scene(),
        add = (w: number, h: number, d: number, x: number, y: number, z: number, c: string, k = 1) => {
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(c).multiplyScalar(k),
              side: THREE.DoubleSide,
            }),
          );
          m.position.set(x, y, z);
          room.add(m);
        };
      add(60, 40, 60, 0, 0, 0, "#c59f92");
      add(24, 0.5, 9, 0, 18, -8, "#ffffff", 5);
      add(7, 0.5, 26, -20, 17, 6, "#ffe2c4", 4);
      add(0.5, 16, 20, 29, 4, 0, "#ffd9c2", 2.4);
      add(30, 8, 0.5, 0, 6, -29, "#ffffff", 2.6);
      return pm.fromScene(room, 0.03);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight("#fff0dc", 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target, new THREE.HemisphereLight("#ffffff", "#ff9d78", 0.45));
  const glow = new THREE.PointLight(ORG, 0, 16, 1.6);
  glow.position.set(-14, 1, -5.5);
  box.add(glow);

  const std = (c: string, rough = 0.5, metal = 0) =>
    new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: metal });
  const M = {
    body: std("#1a36cc", 0.36, 0.3),
    cream: std(CREAM, 0.42),
    org: std(ORG, 0.4),
    navy: std(NAVY, 0.55),
    rubber: std("#1a2050", 0.85),
    steel: std("#e8e2dc", 0.22, 1),
    brass: std("#ffcf8a", 0.24, 1),
  };
  const textures: THREE.Texture[] = [];
  const paint = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    f(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    textures.push(t);
    return { t, g, c };
  };
  const mesh = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    p: THREE.Object3D = box,
  ) => {
    const e = new THREE.Mesh(g, m);
    e.position.set(x, y, z);
    e.castShadow = e.receiveShadow = true;
    p.add(e);
    return e;
  };
  const rb = (w: number, h: number, d: number, r = 0.2) => new RoundedBoxGeometry(w, h, d, 4, r);
  const roundShape = (w: number, h: number, r: number) => {
    const s = new THREE.Shape(),
      x = -w / 2,
      y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    const p = new THREE.Path();
    p.absarc(-14, 5.5, 6.05, 0, Math.PI * 2, true);
    s.holes.push(p);
    return s;
  };
  const pads: THREE.Mesh[] = [],
    knobs: THREE.Object3D[] = [],
    caps: THREE.Object3D[] = [],
    carts: THREE.Group[] = [],
    picks: THREE.Object3D[] = [];
  const tag = (m: THREE.Object3D, kind: string, i = 0) => {
    m.userData = { kind, i };
    picks.push(m);
    return m;
  };
  const skills = SKILLS.flatMap((g, c) =>
    g.items.map((name, r) => ({
      name,
      c,
      x: 12.5 + c * 2.06,
      z: -11.35 + r * 1.36 + (9 - g.items.length) * 0.0,
    })),
  );
  const cells = Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: 16 }, (_, s) => PATTERN[r].includes(s)),
  );

  let steps!: THREE.InstancedMesh,
    cone!: THREE.Group,
    wheel!: THREE.Object3D,
    rec!: THREE.Mesh,
    sockets!: THREE.InstancedMesh,
    parcels!: THREE.InstancedMesh,
    lcd!: ReturnType<typeof paint>,
    scope!: ReturnType<typeof paint>,
    phones!: THREE.Group;
  const padM = [ORG, "#ffc247", PINK, SKY].map((c) => {
      const m = std(c, 0.62);
      m.emissive.set(c);
      m.emissiveIntensity = 0;
      return m;
    }),
    recM = std("#ff3b1f", 0.3);
  recM.emissive.set("#ff3b1f");

  const kit: Kit = { box, M, std, mesh, rb, tag, paint, dot: dotF };
  let corner!: ReturnType<typeof buildSpeakerCorner>, machines!: ReturnType<typeof buildMachines>;
  const pulse: Beat = { dt: 0, pos: 0, moving: true, kick: 0 };

  /* ---- build, in pieces ---- */
  const build = [
    () => {
      // body and printed panel
      const g = new THREE.ExtrudeGeometry(roundShape(44.4, 28.4, 1.6), {
        depth: 3.4,
        bevelEnabled: true,
        bevelSize: 0.5,
        bevelThickness: 0.4,
        bevelSegments: 5,
        curveSegments: 40,
      });
      g.rotateX(-Math.PI / 2);
      mesh(g, M.body, 0, -3.82, 0);
      mesh(new THREE.CylinderGeometry(6.6, 6.6, 0.3, 48), M.navy, -14, -3.7, -5.5);
      for (const x of [-18, 18])
        for (const z of [-11, 11]) mesh(new THREE.CylinderGeometry(1.6, 1.4, 0.9, 28), M.rubber, x, -4.5, z);
      const W = touch ? 3072 : 4096,
        k = W / 44,
        H = Math.round(28 * k);
      const p = paint(W, H, (c) => {
        c.scale(k, k);
        c.translate(22, 14);
        c.fillStyle = COB;
        c.fillRect(-22, -14, 44, 28);
        const r = rng(9);
        c.globalAlpha = 0.05;
        for (let i = 0; i < 1500; i++) {
          c.fillStyle = r() > 0.5 ? "#fff" : "#000";
          c.fillRect(-22, -14 + r() * 28, 44, 0.018);
        }
        c.globalAlpha = 1;
        const plate = (x: number, z: number, w: number, h: number, col: string) => {
          c.fillStyle = "rgba(10,16,70,.45)";
          c.beginPath();
          c.roundRect(x - 0.06, z - 0.02, w + 0.12, h + 0.16, 0.6);
          c.fill();
          c.fillStyle = col;
          c.beginPath();
          c.roundRect(x, z, w, h, 0.55);
          c.fill();
        };
        const txt = (
          t: string,
          x: number,
          z: number,
          s: number,
          col: string,
          al: CanvasTextAlign = "left",
          f = dotF,
          wt = "400",
          mw?: number,
        ) => {
          c.save();
          c.translate(x, z);
          c.scale(0.01, 0.01);
          c.font = `${wt} ${s * 100}px ${f}`;
          c.fillStyle = col;
          c.textAlign = al;
          c.textBaseline = "middle";
          c.fillText(t, 0, 0, mw ? mw * 100 : undefined);
          c.restore();
        };
        plate(-21, 2.2, 19.4, 11.2, CREAM);
        plate(-0.9, 2.2, 9.8, 11.2, ORG);
        plate(9.6, 2.2, 6, 11.2, NAVY);
        plate(16.2, 2.2, 5.2, 6.9, CREAM);
        plate(16.2, 9.7, 5.2, 3.7, NAVY);
        plate(11.4, -13.2, 10.1, 14.4, NAVY);
        plate(-6.4, -6.6, 17, 7.8, "#1731b4");
        plate(-6.4, -13.2, 17, 6, "#0c1238");
        paintGrille(c);
        txt("SOUND", -20.15, -0.36, 0.34, CREAM, "center");
        txt(role("delivo").company, -20.4, 2.68, 0.66, COB, "left", textF, "900");
        txt("16 STEPS", -2.2, 2.68, 0.42, NAVY, "right");
        txt(role("tradyon").company, -0.3, 2.78, 0.76, NAVY, "left", textF, "900");
        txt("VOICE", 8.4, 2.78, 0.42, NAVY, "right");
        txt(role("akin").company, 10.1, 2.78, 0.76, CREAM, "left", textF, "900");
        txt("4 PADS", 15.1, 2.78, 0.42, AMB, "right");
        txt("TEMPO", 12.6, 10.75, 0.4, CREAM, "center");
        role("akin").cities!.forEach((n, i) =>
          txt(n, 11.15 + (i % 2) * 2.75, 6.35 + Math.floor(i / 2) * 3.45, 0.42, CREAM, "center"),
        );
        ["CUT", "RES", "ENV"].forEach((n, i) => txt(n, 1.1 + i * 2.95, 12.75, 0.46, NAVY, "center"));
        LAYERS.forEach((l, i) => {
          txt(l, 17 + i * 0.94, 8.62, 0.32, COB, "center");
          c.fillStyle = "#e3c9ae";
          for (let q = 0; q < 9; q++) c.fillRect(16.72 + i * 0.94, 3.3 + q * 0.56, 0.56, 0.04);
        });
        txt("MIX", 18.8, 2.66, 0.42, COB, "center");
        txt("REC", 18, 13, 0.4, CREAM, "center");
        txt("OUT", 20.3, 13, 0.4, CREAM, "center");
        SKILLS.forEach((g, i) => {
          c.save();
          c.fillStyle = GROUP[i];
          c.beginPath();
          c.roundRect(11.62 + i * 2.06, -12.85, 1.8, 0.66, 0.2);
          c.fill();
          c.restore();
          txt(g.title, 12.52 + i * 2.06, -12.5, 0.42, NAVY, "center", textF, "800", 1.66);
        });
        skills.forEach((s) => {
          c.strokeStyle = GROUP[s.c];
          c.lineWidth = 0.1;
          c.beginPath();
          c.arc(s.x, s.z, 0.43, 0, 7);
          c.stroke();
          txt(s.name, s.x, s.z + 0.68, 0.36, "#fff", "center", textF, "700", 1.96);
        });
        PROJECTS.forEach((q, i) => txt(q.short, CX(i), 0.66, 0.56, CREAM, "center", textF, "800", 3));
        c.strokeStyle = "rgba(255,241,220,.4)";
        c.lineWidth = 0.05;
        c.beginPath();
        c.arc(-14, -5.5, 6.75, 0, 7);
        c.stroke();
      });
      const s = new THREE.ShapeGeometry(roundShape(44, 28, 1.4), 40),
        P = s.attributes.position,
        U = s.attributes.uv;
      for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 44 + 0.5, P.getY(i) / 28 + 0.5);
      s.rotateX(-Math.PI / 2);
      const top = mesh(
        s,
        new THREE.MeshStandardMaterial({ map: p.t, roughness: 0.5, metalness: 0.1, envMapIntensity: 0.55 }),
        0,
        0.02,
        0,
      );
      top.castShadow = false;
    },
    () => {
      // speaker
      cone = new THREE.Group();
      cone.position.set(-14, 0, -5.5);
      box.add(cone);
      const L = (pts: [number, number][], m: THREE.Material, p: THREE.Object3D) =>
        mesh(
          new THREE.LatheGeometry(
            pts.map(([x, y]) => new THREE.Vector2(x, y)),
            72,
          ),
          m,
          0,
          0,
          0,
          p,
        );
      const coneM = std(ORG, 0.6);
      coneM.side = THREE.DoubleSide;
      const nav = M.rubber.clone();
      nav.side = THREE.DoubleSide;
      L(
        [
          [1.5, -2.5],
          [2.6, -1.75],
          [3.8, -1.1],
          [4.8, -0.65],
        ],
        coneM,
        cone,
      );
      for (const r of [2.4, 3.1, 3.8, 4.4]) {
        const t = mesh(
          new THREE.TorusGeometry(r, 0.05, 8, 64),
          M.cream,
          0,
          -2.5 + (r - 1.5) * 0.58 + 0.1,
          0,
          cone,
        );
        t.rotation.x = Math.PI / 2;
        t.castShadow = false;
      }
      const cap = mesh(new THREE.SphereGeometry(1.75, 40, 20, 0, 7, 0, 1.25), M.cream, 0, -2.95, 0, cone);
      tag(cap, "speaker");
      const ring = mesh(new THREE.TorusGeometry(0.95, 0.045, 8, 48), M.org, 0, -1.47, 0, cone);
      ring.rotation.x = Math.PI / 2;
      ring.castShadow = false;
      const sur = new THREE.Group();
      sur.position.copy(cone.position);
      box.add(sur);
      L(
        [
          [4.75, -0.65],
          [5, -0.2],
          [5.4, 0],
          [5.75, -0.2],
          [5.95, -0.55],
        ],
        nav,
        sur,
      );
      L(
        [
          [6.8, 0.02], // from the outside in, so that the faces look up
          [6.62, 0.46],
          [6.15, 0.55],
          [5.9, 0.35],
          [5.9, -0.5],
        ],
        std("#f3e4d2", 0.34, 0.25),
        sur,
      );
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * 6.283 + 0.2;
        mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.14, 6),
          M.navy,
          Math.cos(a) * 6.35,
          0.55,
          Math.sin(a) * 6.35,
          sur,
        );
      }
      tag(cone.children[0], "speaker");
      corner = buildSpeakerCorner(kit);
    },
    () => {
      // sequencer, belt
      steps = new THREE.InstancedMesh(rb(0.98, 0.7, 1.16, 0.16), std("#ffffff", 0.45), 80);
      steps.castShadow = steps.receiveShadow = true;
      steps.frustumCulled = false;
      box.add(steps);
      tag(steps, "step");
      const m4 = new THREE.Matrix4();
      for (let i = 0; i < 80; i++) {
        steps.setMatrixAt(i, m4.makeTranslation(SX(i % 16), 0.25, SZ(Math.floor(i / 16))));
        steps.setColorAt(i, new THREE.Color(CREAM));
      }
      mesh(rb(18.7, 0.3, 1.7, 0.12), M.rubber, -11.3, 0.12, 12.1);
      for (const x of [-20.6, -2]) {
        const q = mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.8, 20), M.steel, x, 0.25, 12.1);
        q.rotation.x = Math.PI / 2;
      }
      parcels = new THREE.InstancedMesh(rb(0.9, 0.8, 0.9, 0.08), std("#ffffff", 0.7), 9);
      parcels.castShadow = true;
      parcels.frustumCulled = false;
      for (let i = 0; i < 9; i++)
        parcels.setColorAt(i, new THREE.Color([ORG, "#ffc247", COB, PINK, SKY][i % 5]));
      box.add(parcels);
    },
    () => {
      // voice module, pads, tempo wheel
      mesh(rb(8.6, 0.9, 5.2, 0.3), M.navy, 4, 0.35, 6.1);
      scope = paint(640, 360, () => {});
      const sc = mesh(
        new THREE.PlaneGeometry(7.8, 4.4),
        new THREE.MeshBasicMaterial({ map: scope.t }),
        4,
        0.82,
        6.1,
      );
      sc.rotation.x = -Math.PI / 2;
      sc.castShadow = false;
      const kn = (r: number, h: number) => {
        const g = new THREE.CylinderGeometry(r * 0.93, r, h, 72),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i),
            z = p.getZ(i),
            a = Math.round((Math.atan2(z, x) / 6.2832) * 72),
            l = Math.hypot(x, z);
          if (l > r * 0.5 && a % 2) {
            p.setX(i, x * 0.94);
            p.setZ(i, z * 0.94);
          }
        }
        g.computeVertexNormals();
        return g;
      };
      for (let i = 0; i < 3; i++) {
        const k = new THREE.Group();
        k.position.set(1.1 + i * 2.95, 0, 10.9);
        box.add(k);
        mesh(new THREE.CylinderGeometry(1.25, 1.3, 0.16, 48), M.navy, 0, 0.08, 0, k);
        tag(mesh(kn(1.02, 1.25), i ? M.cream : M.navy, 0, 0.75, 0, k), "knob", i);
        mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.1, 40), M.steel, 0, 1.4, 0, k);
        mesh(new THREE.BoxGeometry(0.16, 0.08, 0.7), M.org, 0, 1.47, -0.42, k);
        knobs.push(k);
      }
      for (let i = 0; i < 4; i++) {
        const x = 11.15 + (i % 2) * 2.75,
          z = 4.7 + Math.floor(i / 2) * 3.45;
        mesh(rb(2.6, 0.3, 2.7, 0.14), M.steel, x, 0.05, z);
        const p = mesh(rb(2.3, 0.8, 2.4, 0.28), padM[i], x, 0.4, z);
        tag(p, "pad", i);
        pads.push(p);
      }
      wheel = new THREE.Group();
      wheel.position.set(12.6, 0.05, 12.25);
      box.add(wheel);
      const w = mesh(kn(0.95, 4), M.steel, 0, 0, 0, wheel);
      w.rotation.z = Math.PI / 2;
      tag(w, "wheel");
      mesh(new THREE.BoxGeometry(0.35, 0.12, 1.92), M.org, 0, 0, 0, wheel);
    },
    () => {
      // cartridges
      PROJECTS.forEach((q, i) => {
        const col = [ORG, "#ffc247", PINK, SKY, CREAM][i],
          g = new THREE.Group();
        g.position.set(CX(i), 0, -3);
        box.add(g);
        carts.push(g);
        mesh(rb(3.1, 0.5, 1.5, 0.2), M.navy, CX(i), 0.12, -2.85);
        const b = mesh(rb(2.7, 3.7, 0.75, 0.16), std(col, 0.48), 0, 1.6, 0, g);
        tag(b, "cart", i);
        const lab = paint(512, 560, (c) => {
          c.fillStyle = i === 4 ? ORG : CREAM;
          c.beginPath();
          c.roundRect(0, 0, 512, 560, 36);
          c.fill();
          c.fillStyle = COB;
          c.fillRect(0, 380, 512, 14);
          c.fillStyle = NAVY;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.font = `900 230px ${textF}`;
          c.fillText(q.metric.value, 256, 180, 440);
          c.font = `800 92px ${textF}`;
          c.fillText(q.short, 256, 460, 460);
        });
        const pl = mesh(
          new THREE.PlaneGeometry(2.25, 2.45),
          new THREE.MeshStandardMaterial({
            map: lab.t,
            transparent: true,
            roughness: 0.6,
            emissive: "#ffffff",
            emissiveMap: lab.t,
            emissiveIntensity: 0.3,
          }),
          0,
          1.85,
          0.39,
          g,
        );
        pl.castShadow = false;
        for (let k = 0; k < 3; k++)
          mesh(rb(1.7, 0.1, 0.1, 0.04), M.navy, 0, 3.12 + k * 0.17 - 0.02, 0.36, g).castShadow = false;
        g.rotation.x = -0.2;
      });
      machines = buildMachines(
        kit,
        PROJECTS.map((_, i) => CX(i)),
      );
    },
    () => {
      // display, faders, record, jack
      mesh(rb(16.6, 0.6, 5.6, 0.25), M.navy, 2.1, 0.12, -10.2);
      lcd = paint(1344, 432, () => {});
      const d = mesh(
        new THREE.PlaneGeometry(16, 5.14),
        new THREE.MeshBasicMaterial({ map: lcd.t }),
        2.1,
        0.44,
        -10.2,
      );
      d.rotation.x = -Math.PI / 2;
      d.castShadow = false;
      for (let i = 0; i < 5; i++) {
        const x = 17 + i * 0.94;
        mesh(rb(0.16, 0.08, 5, 0.03), M.navy, x, 0.04, 5.7);
        const c = new THREE.Group();
        c.position.set(x, 0, 7.6);
        box.add(c);
        tag(
          mesh(rb(0.72, 0.8, 1.05, 0.14), [M.org, M.body, M.org, M.body, M.org][i], 0, 0.5, 0, c),
          "fader",
          i,
        );
        mesh(new THREE.BoxGeometry(0.72, 0.04, 0.1), M.cream, 0, 0.91, 0, c);
        caps.push(c);
      }
      mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.4, 40), M.steel, 18, 0.15, 11.4);
      rec = mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.7, 40), recM, 18, 0.5, 11.4);
      tag(rec, "rec");
      mesh(new THREE.CylinderGeometry(0.8, 0.85, 0.35, 6), M.brass, 20.3, 0.15, 11.4);
      mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 28), M.steel, 20.3, 0.9, 11.4);
      mesh(new THREE.CylinderGeometry(0.62, 0.56, 1.7, 28), M.org, 20.3, 2.2, 11.4);
      const c = new THREE.CatmullRomCurve3([
        V(20.3, 3, 11.4),
        V(20.5, 4.2, 11.6),
        V(22.6, 4.3, 13),
        V(25.5, 0, 15),
        V(28, -4.5, 13),
        V(31, -4.6, 6),
        V(36, -4.6, 5),
        V(41, -4.6, 14),
        V(70, -4.6, 26),
      ]);
      mesh(new THREE.TubeGeometry(c, 160, 0.3, 12), M.org, 0, 0, 0);
    },
    () => {
      // patch bay
      const g = new THREE.TorusGeometry(0.27, 0.12, 12, 28);
      g.rotateX(Math.PI / 2);
      sockets = new THREE.InstancedMesh(g, M.brass, skills.length);
      const m4 = new THREE.Matrix4();
      skills.forEach((s, i) => sockets.setMatrixAt(i, m4.makeTranslation(s.x, 0.1, s.z)));
      sockets.frustumCulled = false;
      box.add(sockets);
      const hit = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1.9, 0.3, 1.3),
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
        skills.length,
      );
      skills.forEach((s, i) => hit.setMatrixAt(i, m4.makeTranslation(s.x, 0.1, s.z + 0.2)));
      hit.frustumCulled = false;
      box.add(hit);
      tag(hit, "socket");
    },
    () => {
      // the desk
      const d = paint(1024, 1024, (c) => {
        c.fillStyle = PEACH;
        c.fillRect(0, 0, 1024, 1024);
        const g = c.createRadialGradient(512, 512, 90, 512, 512, 330);
        g.addColorStop(0, "rgba(150,50,20,.55)");
        g.addColorStop(0.45, "rgba(190,80,40,.3)");
        g.addColorStop(1, "rgba(255,180,150,0)");
        c.save();
        c.translate(512, 512);
        c.scale(1, 0.72);
        c.translate(-512, -512);
        c.fillStyle = g;
        c.fillRect(0, -200, 1024, 1500);
        c.restore();
      });
      const f = mesh(
        new THREE.PlaneGeometry(130, 130),
        new THREE.MeshBasicMaterial({ map: d.t }),
        0,
        -5,
        0,
        scene,
      );
      f.rotation.x = -Math.PI / 2;
      f.castShadow = f.receiveShadow = false;
      const big = mesh(
        new THREE.PlaneGeometry(600, 600),
        new THREE.MeshBasicMaterial({ color: PEACH }),
        0,
        -5.05,
        0,
        scene,
      );
      big.rotation.x = -Math.PI / 2;
      big.castShadow = big.receiveShadow = false;
      const sh = mesh(
        new THREE.PlaneGeometry(200, 200),
        new THREE.ShadowMaterial({ color: "#8a2f10", opacity: 0.28 }),
        0,
        -4.97,
        0,
        scene,
      );
      sh.rotation.x = -Math.PI / 2;
      sh.castShadow = false;
      phones = new THREE.Group();
      phones.position.set(-30, -4.2, -7);
      phones.rotation.y = 0.5;
      scene.add(phones);
      const arc = mesh(new THREE.TorusGeometry(6, 0.55, 14, 60, Math.PI), M.cream, 0, 0.2, 0, phones);
      arc.rotation.x = -Math.PI / 2;
      for (const x of [-6, 6]) {
        const e = mesh(new THREE.CylinderGeometry(2.6, 2.6, 1.5, 44), M.org, x, 0.9, 1.6, phones);
        e.rotation.z = x > 0 ? 0.5 : -0.5;
        const r = mesh(
          new THREE.TorusGeometry(2, 0.65, 14, 40),
          M.navy,
          x + (x > 0 ? -0.5 : 0.5),
          1.8,
          1.6,
          phones,
        );
        r.rotation.set(Math.PI / 2, x > 0 ? -0.5 : 0.5, 0);
      }
      const lead = new THREE.CatmullRomCurve3([
        V(-26, -4.6, -4.5),
        V(-29.5, -4.7, 3),
        V(-34, -4.7, 2),
        V(-35, -4.7, -7),
        V(-29, -4.7, -15),
        V(-22, -3.4, -11.4),
      ]);
      mesh(new THREE.TubeGeometry(lead, 90, 0.17, 10), M.navy, 0, 0, 0, scene);
      [
        [-31, 6, 0.5, "#ffc247"],
        [30, -11, -0.3, SKY],
        [29, 20, 0.7, PINK],
      ].forEach(([x, z, r, c]) => {
        const b = mesh(rb(4.4, 1.1, 5.6, 0.2), std(c as string, 0.5), x as number, -4.4, z as number, scene);
        b.rotation.y = r as number;
        const l = mesh(rb(3.5, 0.1, 3.4, 0.04), M.cream, 0, 0.56, 0.5, b);
        l.castShadow = false;
      });
    },
  ];

  /* ---- cables ---- */
  const idx = (n: string) =>
    Math.max(
      0,
      skills.findIndex((s) => s.name === n),
    );
  type Cable = {
    a: number;
    b: number;
    end: THREE.Vector3;
    mid: THREE.Vector3;
    vel: THREE.Vector3;
    /** the five points the rope hangs through, from socket to plug */ way: THREE.CatmullRomCurve3;
    m: THREE.Mesh;
    plugs: THREE.Mesh[];
    live: number;
  };
  const cables: Cable[] = [],
    held = { c: -1, p: V() };
  const at = (i: number, y = 0.9) => V(skills[i].x, y, skills[i].z);
  /* A rope is one fixed grid of rings. Moving it rewrites the numbers, so a dragged cable makes no garbage. */
  const RINGS = 34,
    SIDES = 8;
  const rope = () => {
    const g = new THREE.BufferGeometry(),
      size = (RINGS + 1) * SIDES * 3,
      index: number[] = [];
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(size), 3));
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(size), 3));
    for (let i = 0; i < RINGS; i++)
      for (let k = 0; k < SIDES; k++) {
        const a = i * SIDES + k,
          b = i * SIDES + ((k + 1) % SIDES);
        index.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
      }
    g.setIndex(index);
    return g;
  };
  const p0 = V(),
    p1 = V(),
    along = V(),
    side = V(),
    top = V(),
    out = V();
  const shape = (c: Cable) => {
    const [a, rise, mid, fall, end] = c.way.points,
      P = c.m.geometry.attributes.position as THREE.BufferAttribute,
      Nm = c.m.geometry.attributes.normal as THREE.BufferAttribute;
    a.set(skills[c.a].x, 0.9, skills[c.a].z);
    rise.set(a.x, 1.7, a.z + 0.15);
    mid.copy(c.mid);
    end.copy(c.end);
    fall.set(end.x, end.y + 0.8, end.z + 0.15);
    side.set(1, 0, 0);
    for (let i = 0; i <= RINGS; i++) {
      c.way.getPoint(i / RINGS, p0);
      c.way.getPoint(Math.min(1, (i + 0.5) / RINGS), p1);
      along
        .copy(p1)
        .sub(c.way.getPoint(Math.max(0, (i - 0.5) / RINGS), out))
        .normalize();
      side.addScaledVector(along, -side.dot(along)).normalize();
      top.crossVectors(along, side);
      for (let k = 0; k < SIDES; k++) {
        const w = (k / SIDES) * Math.PI * 2;
        out.copy(side).multiplyScalar(Math.cos(w)).addScaledVector(top, Math.sin(w));
        Nm.setXYZ(i * SIDES + k, out.x, out.y, out.z);
        P.setXYZ(i * SIDES + k, p0.x + out.x * 0.13, p0.y + out.y * 0.13, p0.z + out.z * 0.13);
      }
    }
    P.needsUpdate = Nm.needsUpdate = true;
    c.plugs[1].position.set(c.end.x, c.end.y - 0.3, c.end.z);
  };
  const buildCables = () => {
    (
      [
        ["TypeScript", "Node.js"],
        ["React Native (Expo)", "PostgreSQL"],
        ["Dify", "BigQuery"],
        ["Docker", "Python"],
        ["Webhooks", "Cloud Run"],
      ] as const
    ).forEach(([x, y], i) => {
      const mat = std(GROUP[i], 0.45),
        a = idx(x),
        b = idx(y),
        pg = new THREE.CylinderGeometry(0.24, 0.3, 1, 20),
        m = mesh(rope(), mat, 0, 0, 0);
      m.frustumCulled = false;
      const end = at(b);
      const c: Cable = {
        a,
        b,
        end,
        mid: at(a)
          .lerp(end, 0.5)
          .setY(2.3)
          .add(V(0, 0, 1.2)),
        vel: V(),
        way: new THREE.CatmullRomCurve3([V(), V(), V(), V(), V()]),
        m,
        plugs: [mesh(pg, mat, skills[a].x, 0.6, skills[a].z), mesh(pg, mat, 0, 0, 0)],
        live: 1,
      };
      tag(c.plugs[1], "plug", i);
      cables.push(c);
      shape(c);
    });
  };
  build.push(buildCables);

  /* ---- state ---- */
  let stop = 0,
    tempo = 104,
    cut = 0.8,
    seed = 5,
    thumps = 0,
    slow = 0,
    t0 = 0,
    n = 0,
    clockAudio = false,
    dance = 0,
    typed = "",
    recOn = 0,
    lcdT = 0,
    lcdMsg = "",
    scopeT = 0,
    last = 0,
    nextCable = 0,
    disposed = false,
    stepsDirty = true;
  const level = [0.8, 0.8, 0.8, 0.8, 0.8],
    shown = [0, 0, 0, 0, 0],
    hit = [0, 0, 0, 0, 0],
    padHit = [0, 0, 0, 0],
    kv = [0.8, 0.35, 0.6],
    cartUp = [1, 1, 1, 1, 1],
    cartOut = [false, false, false, false, false],
    press = new Float32Array(80),
    popT = V();
  const layerOn = (l: number) => stop > l * 1 + 0.4 || stop === 0; // one more layer at every stop; the hero plays the whole song
  const clock = () => {
    const c = o.sound.ctx,
      a = !!(o.sound.on && c && c.state === "running");
    const now = a ? c!.currentTime : performance.now() / 1000;
    if (a !== clockAudio) {
      clockAudio = a;
      t0 = now - last * dur();
      n = Math.ceil(last);
    }
    return now;
  };
  const dur = () => 60 / tempo / 4;
  const setTempo = (v: number) => {
    const now = clock(),
      pos = (now - t0) / dur();
    tempo = Math.round(clamp(v, 60, 168));
    t0 = now - pos * dur();
    o.onTempo(tempo);
  };
  const setKnob = (i: number, v: number) => {
    if (!i) return setCut(v);
    kv[i] = clamp(v);
    if (i === 1) band.setRes(kv[1]);
    else band.setLength(kv[2]);
  };
  const setCut = (v: number) => {
    cut = kv[0] = clamp(v);
    band.setCut(cut);
    o.onCut(cut);
  };
  const later = (ms: number, f: () => void) =>
    setTimeout(() => {
      if (!disposed) f();
    }, ms);
  const pad = (i: number) => {
    padHit[i] = 1;
    band.pad(i);
    typed = (typed + (i + 1)).slice(-6);
    if (typed === EGG) {
      dance = 9;
      o.say("The box dances");
      cells.forEach((r, k) =>
        r.forEach((_, s) => {
          r[s] = PATTERN[k].includes(s);
        }),
      );
      stepsDirty = true;
      o.onKicks([...cells[0]]);
    }
  };
  const thump = () => {
    thumps++;
    hit[0] = 1.8;
    band.play(0, 0, o.sound.ctx?.currentTime ?? 0, 1);
  };
  const plug = (ci: number, si: number) => {
    const c = cables[ci];
    if (si === c.a || si === c.b || cables.some((q, k) => k !== ci && (q.a === si || q.b === si)))
      return false;
    c.b = si;
    c.live = 1.6;
    c.vel.set(0, 5, 3);
    band.click(620);
    o.say(`${skills[c.a].name} to ${skills[si].name}`);
    return true;
  };
  const doStep = (i: number) => {
    const r = Math.floor(i / 16);
    cells[r][i % 16] = !cells[r][i % 16];
    press[i] = 1;
    stepsDirty = true;
    if (!r) o.onKicks([...cells[0]]);
    if (cells[r][i % 16]) band.play(r, i % 16, o.sound.ctx?.currentTime ?? 0, 0.9);
  };
  const api = {
    pad,
    thump,
    setCut,
    setTempo,
    kickStep: (s: number) => doStep(s),
    shuffle: () => {
      const r = rng(seed++);
      cells.forEach((row, k) =>
        row.forEach((_, s) => {
          row[s] = k === 0 ? s % 4 === 0 || r() < 0.1 : r() < [0, 0.5, 0.4, 0.2, 0.36][k];
          press[k * 16 + s] = r();
        }),
      );
      stepsDirty = true;
      o.onKicks([...cells[0]]);
      band.click();
      o.say("New pattern");
    },
    cart: (i: number) => {
      cartOut[i] = !cartOut[i];
      band.click(cartOut[i] ? 700 : 420);
      if (!cartOut[i]) hit[4] = 1;
      o.say(cartOut[i] ? `${PROJECTS[i].short} ejected` : `${PROJECTS[i].short} slotted in`);
    },
    drop: () => {
      const down = level[0] + level[2] > 0.5;
      for (let i = 0; i < 5; i++) level[i] = down ? (i === 3 ? 0.8 : 0.05) : 0.85;
      o.say(down ? "Only the chords left" : "Everything back in");
      return down;
    },
    patch: () => {
      for (let k = 0; k < 40; k++) {
        const s = Math.floor(Math.random() * skills.length);
        if (plug(nextCable % 5, s)) {
          nextCable++;
          return;
        }
      }
    },
    record: () => {
      recOn = 2.4;
      hit[0] = 1;
      band.click(880);
    },
  };

  /* ---- pointer ---- */
  const ray = new THREE.Raycaster(),
    nd = new THREE.Vector2(),
    plane = new THREE.Plane(V(0, 1, 0), -1.4),
    tmp = V();
  type Part = { kind: string; i: number };
  let drag:
    | (Part & {
        x: number;
        y: number;
        v: number;
        moved: number;
        id: number;
        /** what a tap means */ under: Part;
      })
    | null = null;
  const aim = (e: { clientX: number; clientY: number }) => {
    const r = canvas.getBoundingClientRect();
    nd.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(nd, camera);
    const h = ray.intersectObjects(picks, false);
    const p = h.find((q) => q.object.userData.kind === "plug") ?? h[0];
    if (!p) return null;
    const { kind, i } = p.object.userData as { kind: string; i: number };
    return { kind, i: kind === "machine" ? i : (p.instanceId ?? i) }; // a machine is one part, however many bits it has
  };
  /** Plugs are small and fingers are not: the plug nearest to the finger, if it is close enough. */
  const nearPlug = (e: PointerEvent): Part | null => {
    let best = 24,
      i = -1;
    cables.forEach((c, k) => {
      tmp.copy(c.end).project(camera);
      const l = Math.hypot(((tmp.x + 1) / 2) * W - e.clientX, ((1 - tmp.y) / 2) * H - e.clientY);
      if (l < best) {
        best = l;
        i = k;
      }
    });
    return i < 0 ? null : { kind: "plug", i };
  };
  const down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button) return; // a drag that never got its "up" (an alert, a system gesture) is simply replaced
    held.c = -1;
    const under = aim(e),
      h = (e.pointerType === "touch" && stop === 11 && nearPlug(e)) || under;
    if (!h) return;
    const v = h.kind === "knob" ? kv[h.i] : h.kind === "fader" ? level[h.i] : h.kind === "wheel" ? tempo : 0;
    drag = { ...h, x: e.clientX, y: e.clientY, v, moved: 0, id: e.pointerId, under: under ?? h };
    if (h.kind === "pad") pad(h.i);
    if (h.kind === "plug") {
      held.c = h.i;
      held.p.copy(cables[h.i].end);
    }
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* pointer already gone */
    }
  };
  const move = (e: PointerEvent) => {
    if (!drag) {
      if (e.pointerType === "mouse") {
        const h = aim(e);
        canvas.style.cursor = !h
          ? ""
          : ["knob", "fader", "wheel", "plug"].includes(h.kind)
            ? "grab"
            : "pointer";
      }
      return;
    }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y,
      d = dx - dy;
    drag.moved = Math.max(drag.moved, Math.abs(dx) + Math.abs(dy));
    if (drag.kind === "knob") {
      setKnob(drag.i, drag.v + d / 220);
    }
    if (drag.kind === "fader") level[drag.i] = clamp(drag.v + d / 190);
    if (drag.kind === "wheel") setTempo(drag.v + d / 4);
    if (drag.kind === "plug") {
      aim(e);
      if (ray.ray.intersectPlane(plane, tmp)) held.p.set(clamp(tmp.x, 10, 24), 1.6, clamp(tmp.z, -15, 3));
    }
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    held.c = -1;
    if (e.type === "pointercancel") {
      // the browser took the gesture over, for a page scroll: put things back
      if (d.kind === "knob") setKnob(d.i, d.v);
      if (d.kind === "fader") level[d.i] = d.v;
      if (d.kind === "wheel") setTempo(d.v);
      return;
    }
    const tap = d.moved < 9;
    if (d.kind === "plug" && !tap) {
      let b = -1,
        bd = 1.5;
      skills.forEach((s, i) => {
        const l = Math.hypot(s.x - held.p.x, s.z - held.p.z);
        if (l < bd) {
          bd = l;
          b = i;
        }
      });
      if (b >= 0) plug(d.i, b);
    }
    if (!tap) return;
    d.kind = d.under.kind;
    d.i = d.under.i;
    if (d.kind === "step") doStep(d.i);
    if (d.kind === "speaker") thump();
    if (d.kind === "switch") o.toggleSound();
    if (d.kind === "machine") {
      machines.burst(d.i);
      band.click(520 + d.i * 90);
    }
    if (d.kind === "cart") api.cart(d.i);
    if (d.kind === "rec") {
      api.record();
      o.copy();
    }
    if (d.kind === "socket" && plug(nextCable % 5, d.i)) nextCable++;
  };
  /* Plugs and faders move up and down, so a finger that holds one moves it and not the page. Anywhere else it scrolls. */
  const grip = (e: TouchEvent) => {
    if (e.cancelable && (drag?.kind === "plug" || drag?.kind === "fader")) e.preventDefault();
  };
  canvas.addEventListener("touchstart", grip, { passive: false });
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  /* What the tests use: a pixel where a part can really be touched, and the state behind the panel. */
  Object.assign(canvas, {
    groovebox: {
      find(kind: string, i = 0, step = 14) {
        const r = canvas.getBoundingClientRect(),
          is = (x: number, y: number) => {
            if (document.elementFromPoint(x, y) !== canvas) return false;
            const h = aim({ clientX: x, clientY: y });
            return h?.kind === kind && h.i === i;
          };
        let best: [number, number] | null = null,
          room = -1;
        for (let y = r.top + 8; y < Math.min(r.bottom, innerHeight) - 8; y += step)
          for (let x = 8; x < innerWidth - 8; x += step)
            if (is(x, y)) {
              const n = +is(x + 6, y) + +is(x - 6, y) + +is(x, y + 6) + +is(x, y - 6);
              if (n > room) [room, best] = [n, [x, y]];
              if (n === 4) return best;
            }
        return best;
      },
      state: () => ({
        knobs: [...kv],
        levels: [...level],
        tempo,
        steps: cells.map((q) => q.map(Number).join("")),
        out: [...cartOut],
        plugs: cables.map((q) => q.b),
        wake: machines.energy(),
        dance,
        thumps,
        typed,
      }),
    },
  });

  /* ---- size and camera ---- */
  let W = 1,
    H = 1;
  const views: { d: number; ox: number; oy: number }[] = [];
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(W, H, false);
    },
    { max: touch ? 1.6 : 1.75 },
  );
  const resize = () => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    if (w !== W || Math.abs(h - H) >= 120 || !touch || W === 1) {
      W = w;
      H = h;
      renderer.setSize(W, H, false);
      camera.aspect = W / H;
    }
    const k = 2 * Math.tan((camera.fov * Math.PI) / 360);
    CAMS.forEach((c, i) => {
      const r = o.region(i);
      views[i] = {
        d: Math.max((c.w * H) / (r.w * k), (c.h * H) / (r.h * k)),
        ox: W / 2 - (r.x + r.w / 2),
        oy: H / 2 - (r.y + r.h / 2),
      };
    });
  };
  resize();
  addEventListener("resize", resize);

  /* ---- drawing on the two screens ---- */
  const small = document.createElement("canvas");
  small.width = 112;
  small.height = 36;
  const sg = small.getContext("2d", { willReadFrequently: true })!;
  const MSG: [string, string][] = [
    ["UDAY PRATAP", "SINGH PARIHAR"],
    ["HELLO", PERSON.location],
    ...["delivo", "tradyon", "akin"].map((id) => {
      const r = ROLES.find((x) => x.id === id)!;
      return [
        r.company.toUpperCase(),
        r.id === "tradyon" ? `${r.start} - ${r.end}` : `${r.metrics[0].value} ${r.metrics[0].label}`,
      ] as [string, string];
    }),
    ...PROJECTS.map((p) => [p.short.toUpperCase(), p.client] as [string, string]),
    ["THE MIX", "4 FADERS UP"],
    ["PATCH BAY", `${skills.length} skills`],
    ["REC", PERSON.email],
  ];
  MSG[10][1] = "What I do";
  /** Draws 4000 dots, so it says whether the text runs: a text that stands still is drawn only once. */
  const drawLcd = (t: number) => {
    const m = MSG[stop];
    let runs = false;
    sg.fillStyle = "#000";
    sg.fillRect(0, 0, 112, 36);
    sg.fillStyle = "#fff";
    sg.font = `16px ${dotF}`;
    sg.textBaseline = "top";
    m.forEach((s, i) => {
      const w = sg.measureText(s).width,
        x = w <= 112 ? (112 - w) / 2 : o.reduced ? 0 : 6 - ((t * 22) % (w + 50));
      sg.fillText(s, Math.round(x), 1 + i * 17);
      if (w > 112 && !o.reduced) {
        runs = true;
        sg.fillText(s, Math.round(x + w + 50), 1 + i * 17);
      }
    });
    const px = sg.getImageData(0, 0, 112, 36).data,
      g = lcd.g;
    g.fillStyle = "#170c08";
    g.fillRect(0, 0, 1344, 432);
    g.fillStyle = "#3c2110";
    g.beginPath();
    for (let y = 0; y < 36; y++)
      for (let x = 0; x < 112; x++) if (px[(y * 112 + x) * 4] <= 96) g.rect(x * 12 + 3, y * 12 + 3, 6, 6);
    g.fill();
    g.fillStyle = AMB;
    g.beginPath();
    for (let y = 0; y < 36; y++)
      for (let x = 0; x < 112; x++)
        if (px[(y * 112 + x) * 4] > 96) g.roundRect(x * 12 + 1, y * 12 + 1, 10, 10, 4);
    g.fill();
    lcd.t.needsUpdate = true;
    return runs;
  };
  const bars = Array(16).fill(0.3) as number[];
  const drawScope = (t: number) => {
    const g = scope.g;
    g.fillStyle = "#101644";
    g.fillRect(0, 0, 640, 360);
    g.strokeStyle = "rgba(127,178,255,.22)";
    g.lineWidth = 2;
    for (let y = 60; y < 360; y += 60) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(640, y);
      g.stroke();
    }
    bars.forEach((_, i) => {
      const want =
        0.18 +
        0.55 * Math.abs(Math.sin(i * 0.7 + Math.floor(last / 2) * 0.9)) * (0.4 + cut * 0.7) +
        hit[2] * 0.2;
      bars[i] = lerp(bars[i], want, 0.4);
      const h = bars[i] * 300;
      g.fillStyle = [ORG, "#ffc247", PINK, SKY][i % 4];
      g.beginPath();
      g.roundRect(20 + i * 38, 340 - h, 28, h, 8);
      g.fill();
    });
    g.strokeStyle = CREAM;
    g.lineWidth = 7;
    g.lineJoin = "round";
    g.beginPath();
    for (let x = 0; x <= 640; x += 8)
      g.lineTo(
        x,
        120 +
          Math.sin(x * 0.02 * (1 + kv[2] * 2) + t * 4) * (20 + 45 * cut + hit[2] * 30) +
          Math.sin(x * 0.07 - t * 6) * 26 * kv[1],
      );
    g.stroke();
    scope.t.needsUpdate = true;
  };

  const mm = new THREE.Matrix4(),
    col = new THREE.Color(),
    cOff = new THREE.Color("#ffdcb8"),
    cBeat = new THREE.Color("#ffcf9c"),
    cOn = [ORG, "#ffb22e", COB, "#ff7f9a", "#2f86ff"].map((c) => new THREE.Color(c)),
    white = new THREE.Color("#fffaf0"),
    look = V(),
    dir = V();
  const slotted = (i: number) => 1 - cartUp[i];
  let lastStep = -1,
    tick = false;
  const frame = (step: number, dt: number, time: number) => {
    if (disposed) return;
    gov.sample(dt);
    const s = clamp(o.reduced ? Math.round(step) : step, 0, CAMS.length - 1),
      i0 = Math.min(Math.floor(s), CAMS.length - 2),
      k = smooth(span(s - i0, 0.26, 0.74)),
      a = CAMS[i0],
      b = CAMS[i0 + 1],
      va = views[i0],
      vb = views[i0 + 1];
    stop = Math.round(s);
    /* the clock */
    const now = clock(),
      moving = !o.reduced || o.sound.on;
    if (!moving) t0 = now - (stop % 16) * dur();
    let pos = (now - t0) / dur();
    if (pos < 0 || pos > n + 32) {
      n = Math.ceil(pos);
    }
    while (moving && n <= pos + (clockAudio ? Math.max(0.14, dt * 1.6) / dur() : 0)) {
      for (let l = 0; l < 5; l++)
        if (layerOn(l) && cells[l][((n % 16) + 16) % 16]) {
          if (clockAudio) band.play(l, n, t0 + n * dur(), level[l]);
          hit[l] = Math.max(hit[l], level[l]);
        }
      n++;
    }
    last = pos;
    const cur = ((Math.floor(pos) % 16) + 16) % 16;
    pos = cur;
    for (let l = 0; l < 5; l++) {
      hit[l] = damp(hit[l], 0, 9, dt);
      shown[l] = damp(shown[l], layerOn(l) ? level[l] : 0.02, 6, dt);
      caps[l].position.z = lerp(7.7, 3.7, shown[l]) - hit[l] * 0.1;
    }
    /* steps */
    if (cur !== lastStep || stepsDirty || slow > 0) {
      for (let i = 0; i < 80; i++) {
        const r = Math.floor(i / 16),
          c = i % 16,
          on = cells[r][c],
          h = c === cur && moving;
        col.copy(on ? cOn[r] : c % 4 === 0 ? cBeat : cOff);
        if (!layerOn(r)) col.lerp(cOff, 0.55);
        if (h) col.lerp(white, on ? 0.55 : 0.8);
        steps.setColorAt(i, col);
        press[i] = damp(press[i], 0, 10, dt);
        steps.setMatrixAt(i, mm.makeTranslation(SX(c), 0.25 + (h && on ? 0.22 : 0) - press[i] * 0.3, SZ(r)));
      }
      steps.instanceMatrix.needsUpdate = true;
      steps.instanceColor!.needsUpdate = true;
      lastStep = cur;
      slow = stepsDirty ? 0.5 : slow - dt;
      stepsDirty = false;
    }
    for (let i = 0; i < 9; i++) {
      const f = (i / 9 + (moving ? last / 64 : 0)) % 1;
      parcels.setMatrixAt(
        i,
        mm.makeTranslation(-20.2 + f * 17.8, 0.68 + (i % 3 === 0 ? hit[1] * 0.2 : 0), 12.1),
      );
    }
    parcels.instanceMatrix.needsUpdate = true;
    cone.position.y = damp(cone.position.y, hit[0] * 0.75 - hit[2] * 0.12, 30, dt);
    glow.intensity = hit[0] * 46;
    knobs.forEach((g, i) => {
      g.rotation.y = damp(g.rotation.y, 2.3 - kv[i] * 4.6, 14, dt);
    });
    wheel.rotation.x += moving ? dt * tempo * 0.012 : 0;
    pads.forEach((p, i) => {
      padHit[i] = damp(padHit[i], 0, 7, dt);
      const lit = Math.max(padHit[i], cur >> 2 === i ? hit[3] * 0.75 : 0);
      p.position.y = 0.4 - padHit[i] * 0.3;
      padM[i].emissiveIntensity = lit * 0.85;
    });
    carts.forEach((c, i) => {
      const d = step - (5 + i),
        want = cartOut[i] ? 1 : 1 - smooth(span(d, -0.42, -0.08));
      cartUp[i] = o.reduced ? want : damp(cartUp[i], want, 11, dt);
      c.position.y = cartUp[i] * (0.35 + 1.15 * clamp(step)) + (want < 0.1 ? hit[4] * 0.16 : 0);
      c.rotation.z = cartUp[i] * Math.sin(time * 1.3 + i) * (o.reduced ? 0 : 0.05);
    });
    pulse.dt = dt;
    pulse.pos = last;
    pulse.moving = moving;
    pulse.kick = hit[0];
    if (step < 2.5) corner(pulse, cells[0], o.sound.on);
    machines.update(pulse, tempo, slotted, step < 1 || (step > 3.5 && step < 10.5));
    recOn = Math.max(0, recOn - dt);
    recM.emissiveIntensity = recOn > 0 ? 1.1 : 0.25 + hit[0] * 0.4;
    rec.position.y = 0.5 - (recOn > 2 ? 0.25 : 0);
    if (Math.abs(step - 11) < 1.3 || step < 0.6)
      cables.forEach((c, i) => {
        const grab = held.c === i,
          e = grab ? held.p : popT.set(skills[c.b].x, 0.9, skills[c.b].z);
        if (!grab && c.live <= 0 && c.end.distanceToSquared(e) < 1e-4) return;
        c.live = Math.max(grab ? 0.5 : 0, c.live - dt);
        const f = 1 - Math.exp(-14 * dt);
        c.end.lerp(e, f);
        const l = Math.hypot(c.end.x - skills[c.a].x, c.end.z - skills[c.a].z);
        tmp.set((c.end.x + skills[c.a].x) / 2, 1.5 + l * 0.16, (c.end.z + skills[c.a].z) / 2 + 1 + l * 0.1);
        const q = Math.min(dt, 0.03);
        c.vel.addScaledVector(tmp.sub(c.mid), 90 * q).multiplyScalar(Math.exp(-6 * q));
        c.mid.addScaledVector(c.vel, q);
        shape(c);
      });
    lcdT -= dt;
    if (lcdT < 0 || lcdMsg !== MSG[stop][0]) {
      lcdMsg = MSG[stop][0];
      lcdT = drawLcd(time) ? 0.09 : Infinity;
    }
    scopeT -= dt;
    if (scopeT < 0 && (Math.abs(step - 3) < 1.2 || step < 1)) {
      scopeT = 0.05;
      drawScope(o.reduced ? 1 : time);
    }
    /* dancing */
    dance = Math.max(0, dance - dt);
    const A = o.reduced ? 0 : Math.min(1, dance),
      beat = (last / 4) * Math.PI;
    box.position.y = A * Math.abs(Math.sin(beat)) * 2.6 + (o.reduced ? 0 : hit[0] * 0.05);
    box.rotation.set(A * Math.sin(beat * 2) * 0.05, A * Math.sin(beat) * 0.16, A * Math.sin(beat) * 0.11);
    box.scale.set(1 + A * 0.03 * Math.cos(beat * 2), 1 - A * 0.16 * Math.cos(beat * 2), 1);
    /* camera: rests at each module, skims low over the panel in between */
    const hop = o.reduced ? 0 : Math.sin(k * Math.PI),
      near = i0 === 0 || i0 > 9 ? 0 : 1;
    look.set(lerp(a.at[0], b.at[0], k), lerp(a.at[1], b.at[1], k), lerp(a.at[2], b.at[2], k));
    let el = lerp(a.el, b.el, k) - hop * (near ? 0.24 : 0.1);
    const sway = o.reduced ? 0 : Math.sin(time * 0.35) * 0.025,
      az = lerp(a.az, b.az, k) + sway + hop * (i0 % 2 ? 0.25 : -0.25);
    el = Math.max(0.2, el);
    const pull = A > 0 ? 1 + A * (stop ? 1.4 : 0.1) : 1,
      d = Math.exp(lerp(Math.log(va.d), Math.log(vb.d), k)) * (1 - hop * 0.16 * near) * pull;
    dir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    camera.position.copy(look).addScaledVector(dir, d);
    camera.lookAt(look);
    camera.setViewOffset(W, H, lerp(va.ox, vb.ox, k), lerp(va.oy, vb.oy, k), W, H);
    (scene.fog as THREE.Fog).near = d + 40;
    (scene.fog as THREE.Fog).far = d + 130;
    const ex = clamp(d * 0.42, 9, 36);
    if (Math.abs(sun.shadow.camera.right - ex) > 0.4) {
      Object.assign(sun.shadow.camera, { left: -ex, right: ex, top: ex, bottom: -ex, near: 1, far: 120 });
      sun.shadow.camera.updateProjectionMatrix();
    }
    sun.target.position.copy(look);
    sun.position.copy(look).add(tmp.set(-22, 40, -10));
    renderer.shadowMap.autoUpdate = false;
    if ((tick = !tick) || dt === 0) renderer.shadowMap.needsUpdate = true; // shadows every other frame
    renderer.render(scene, camera);
  };
  const pause = () => new Promise<void>((r) => later(8, r));
  const ready = (async () => {
    for (const b of build) {
      b();
      await pause();
    }
    drawLcd(0);
    drawScope(0);
    t0 = performance.now() / 1000;
    frame(0, 0, 0);
    await warmUp(renderer, scene, camera);
  })();
  return {
    ...api,
    frame,
    ready,
    dispose() {
      disposed = true;
      removeEventListener("resize", resize);
      canvas.removeEventListener("touchstart", grip);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      scene.traverse((q) => {
        const m = q as THREE.Mesh;
        m.geometry?.dispose();
        const x = m.material as THREE.Material | undefined;
        if (x) x.dispose();
        if ((q as THREE.InstancedMesh).isInstancedMesh) (q as THREE.InstancedMesh).dispose();
      });
      textures.forEach((t) => t.dispose());
      env.dispose();
      renderer.dispose();
    },
  };
}
export type Engine = ReturnType<typeof createEngine>;
