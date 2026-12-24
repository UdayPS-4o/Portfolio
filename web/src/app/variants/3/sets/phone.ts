/* The phone. It opens the page, comes apart into its layers for About, and is whole again for Contact. */
import * as THREE from "three";
import { CAPABILITIES } from "../../_shared/content";
import { clamp, lerp } from "../../_shared/kit";
import { C, pill, roundedShape, type Stage, type Workshop } from "../build";
import { callScreen, homeScreen } from "../screens";

const W = 3.1,
  H = 6.5,
  R = 0.6;

export const LAYERS = ["glass", "display", "frame", "battery", "board", "coils", "back"] as const;
type Layer = (typeof LAYERS)[number];
/* where each layer sits in the closed phone, front to back */
const CLOSED: Record<Layer, number> = {
  glass: 0.125,
  display: 0.1,
  frame: 0,
  battery: 0.02,
  board: 0.0,
  coils: -0.05,
  back: -0.11,
};

export type Pose = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  /** 0 closed, 1 apart */ open: number;
  /** space between two layers when apart */ gap: number;
};

export function buildPhone(w: Workshop) {
  const layer = Object.fromEntries(LAYERS.map((l) => [l, w.group()])) as Record<Layer, THREE.Group>;
  const root = w.group(...LAYERS.map((l) => layer[l]));

  // glass: a clear sheet with a black printed rim
  const clear = new THREE.MeshPhysicalMaterial({
    color: "#eaf6ff",
    transparent: true,
    opacity: 0.17,
    roughness: 0.03,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.6,
    depthWrite: false,
  });
  const sheet = w.slab(W - 0.08, H - 0.08, 0.035, R - 0.04, clear, 0.012);
  sheet.castShadow = false;
  const rim = roundedShape(W - 0.08, H - 0.08, R - 0.04);
  rim.holes.push(roundedShape(W - 0.22, H - 0.22, R - 0.1, new THREE.Path()));
  const rimMesh = w.cut(rim, 0.012, w.mat("#0b0e17", 0.7), 0.002);
  const shine = w.print(W - 0.3, H - 0.3, R - 0.14, 60, (c, a, b) => {
    c.fillStyle = "rgba(255,255,255,.3)";
    for (const [x, d] of [
      [0.5, 0.2],
      [0.78, 0.07],
    ]) {
      c.beginPath();
      c.moveTo(a * x, 0);
      c.lineTo(a * (x + d), 0);
      c.lineTo(a * (x + d - 0.75), b);
      c.lineTo(a * (x - 0.75), b);
      c.fill();
    }
  });
  (shine.mesh.material as THREE.Material).depthWrite = false;
  shine.mesh.position.z = 0.024;
  layer.glass.add(sheet, rimMesh, shine.mesh);

  // display: the lit picture on a dark carrier
  const picture = w.print(W - 0.26, H - 0.26, R - 0.13, 220, homeScreen(w.sans));
  picture.mesh.position.z = 0.03;
  const carrier = w.slab(W - 0.18, H - 0.18, 0.05, R - 0.1, w.mat("#141a2a", 0.4));
  const tail = w.box(0.8, 0.34, 0.03, w.mat(C.yellow, 0.4), 0.02);
  tail.position.set(0.3, -H / 2 + 0.05, -0.04);
  layer.display.add(carrier, picture.mesh, tail);

  // frame: one ring of coloured metal
  const ringShape = roundedShape(W, H, R);
  ringShape.holes.push(roundedShape(W - 0.2, H - 0.2, R - 0.1, new THREE.Path()));
  const orange = w.metal(C.orange, 0.3);
  const ring = w.cut(ringShape, 0.24, orange, 0.05, 24);
  layer.frame.add(ring);
  const plateShape = roundedShape(W - 0.2, H - 0.2, R - 0.1);
  const window1 = roundedShape(1.55, 3.4, 0.16, new THREE.Path());
  plateShape.holes.push(window1);
  const plate = w.cut(plateShape, 0.03, w.mat("#ff8a5c", 0.5, 0.35), 0.008);
  plate.position.z = 0.03;
  layer.frame.add(plate);
  for (const [y, h] of [
    [1.55, 0.5],
    [0.85, 0.5],
  ]) {
    const b = w.box(0.07, h, 0.1, orange, 0.03);
    b.position.set(-W / 2 - 0.02, y, 0);
    layer.frame.add(b);
  }
  const power = w.box(0.07, 0.9, 0.1, orange, 0.03);
  power.position.set(W / 2 + 0.02, 1.1, 0);
  layer.frame.add(power);
  for (const [x, y] of [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    const gap = w.box(0.06, 0.05, 0.246, w.mat("#ffd9c9", 0.6), 0.005); // antenna breaks
    gap.position.set((x * W) / 2 - x * 0.025, y * 2.45, 0);
    layer.frame.add(gap);
  }

  // battery
  const cell = w.slab(1.72, 3.9, 0.12, 0.16, w.mat(C.cobalt, 0.42), 0.04);
  const wrap = w.print(1.5, 3.6, 0.08, 150, (c, cw, ch) => {
    c.fillStyle = "#ffffff";
    c.font = w.type(54, 800);
    c.fillText("Battery", 14, 70);
    c.globalAlpha = 0.55;
    c.fillRect(14, 96, cw - 28, 4);
    c.globalAlpha = 1;
    pill(c, 14, ch - 120, 150, 96, 14, C.yellow);
    c.fillStyle = C.ink;
    c.font = w.type(60, 800);
    c.fillText("Uday".slice(0, 1) + "P", 40, ch - 50);
  });
  wrap.mesh.position.z = 0.062;
  const tab = w.box(0.5, 0.5, 0.03, w.mat("#dfe7ff", 0.5), 0.02);
  tab.position.set(0, 2.05, 0);
  const cellGroup = w.group(cell, wrap.mesh, tab);
  cellGroup.position.set(0.42, -0.75, 0);
  layer.battery.add(cellGroup);

  // logic board: green, L-shaped, with its chips
  const s = new THREE.Shape();
  s.moveTo(-1.38, 2.9);
  s.lineTo(1.38, 2.9);
  s.lineTo(1.38, 1.0);
  s.lineTo(-0.52, 1.0);
  s.lineTo(-0.52, -2.75);
  s.lineTo(-1.38, -2.75);
  s.closePath();
  layer.board.add(w.cut(s, 0.07, w.mat("#0f9a6c", 0.45), 0.012));
  const chip = (x: number, y: number, cw: number, ch: number, m: THREE.Material, name = "") => {
    const b = w.slab(cw, ch, 0.09, 0.05, m, 0.015);
    b.position.set(x, y, 0.08);
    layer.board.add(b);
    if (name) {
      const t = w.words(name, 0.17, "#fff");
      t.position.set(x, y, 0.13);
      layer.board.add(t);
    }
  };
  chip(-0.55, 1.95, 1.15, 1.15, w.mat(C.black, 0.35), "CPU");
  chip(0.72, 2.3, 0.95, 0.75, w.metal(C.steel, 0.3));
  chip(0.72, 1.42, 0.95, 0.55, w.mat(C.black, 0.35), "Memory");
  chip(-0.95, 0.35, 0.62, 0.8, w.metal(C.gold, 0.3));
  chip(-0.95, -0.75, 0.62, 0.95, w.mat(C.black, 0.35));
  chip(-0.95, -2.0, 0.62, 0.95, w.metal(C.steel, 0.3));
  const pads = w.many(new THREE.BoxGeometry(0.07, 0.12, 0.05), w.metal(C.gold, 0.25), 44);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 44; i++)
    (m4.makeTranslation(
      i < 22 ? -1.25 + (i % 11) * 0.12 : i < 33 ? -1.3 : -0.6,
      i < 11 ? 2.76 : i < 22 ? 1.15 : 0.95 - (i % 11) * 0.34 - 0.2,
      0.05,
    ),
      pads.setMatrixAt(i, m4));
  layer.board.add(pads);

  // charging coil on a white carrier
  const disc = w.mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.03, 56), w.mat("#fff", 0.7));
  disc.rotation.x = Math.PI / 2;
  layer.coils.add(disc);
  const copper = w.metal(C.copper, 0.24);
  for (let i = 0; i < 7; i++) {
    const t = w.mesh(new THREE.TorusGeometry(0.5 + i * 0.1, 0.036, 8, 64), copper);
    t.position.z = -0.03;
    const f = t.clone();
    f.position.z = 0.03;
    layer.coils.add(t, f);
  }
  const strap = w.slab(0.5, 2.0, 0.035, 0.1, w.mat(C.yellow, 0.4), 0.01);
  strap.position.set(0, -1.9, 0);
  const strap2 = w.slab(1.9, 0.34, 0.035, 0.1, w.mat(C.yellow, 0.4), 0.01);
  strap2.position.set(0, -2.75, 0);
  layer.coils.add(strap, strap2);

  // back with the camera plate
  const shell = w.slab(W - 0.03, H - 0.03, 0.07, R - 0.015, w.mat("#ff6a33", 0.32, 0.1), 0.03);
  layer.back.add(shell);
  const plate2 = w.slab(1.35, 1.35, 0.12, 0.36, w.mat("#ff7d4a", 0.25, 0.3), 0.04);
  plate2.position.set(0.72, 2.32, -0.07);
  layer.back.add(plate2);
  const lens: THREE.Mesh[] = [];
  for (const [x, y] of [
    [0.42, 2.6],
    [1.02, 2.6],
    [0.42, 2.02],
  ]) {
    const barrel = w.cylinder(0.25, 0.14, w.metal("#e8edf5", 0.2));
    const eye = w.cylinder(0.2, 0.15, w.mat("#0a1030", 0.05, 0.4));
    const glint = w.cylinder(0.08, 0.155, w.mat("#4a66d8", 0.05, 0.3));
    for (const q of [barrel, eye, glint]) {
      q.rotation.x = Math.PI / 2;
      q.position.set(x, y, -0.15);
      layer.back.add(q);
      lens.push(q);
    }
  }
  const flash = w.cylinder(0.1, 0.14, w.mat("#fff6d8", 0.3));
  flash.rotation.x = Math.PI / 2;
  flash.position.set(1.02, 2.02, -0.14);
  layer.back.add(flash);
  const sign = w.words("Uday", 0.62, "#fff4df", 800);
  sign.rotation.y = Math.PI;
  sign.position.set(0, -0.6, -0.04);
  layer.back.add(sign);
  // hidden between the board and the back
  const inside = w.words("made to\nbe opened", 0.36, "#fff4df", 800);
  inside.position.set(0, -1.4, 0.04);
  layer.back.add(inside);

  const lift = LAYERS.map(() => ({ x: 0, v: 0, to: 0 }));
  /** places all layers. `delay` lets them leave one after the other */
  const arrange = (p: Pose, t: number, dt: number, still: boolean) => {
    root.position.set(p.x, p.y, p.z);
    root.rotation.set(p.rx, p.ry, p.rz);
    (shine.mesh.material as THREE.MeshBasicMaterial).opacity = clamp(p.open);
    LAYERS.forEach((l, i) => {
      const g = layer[l],
        L = lift[i];
      const e = clamp(p.open * 1.35 - Math.abs(i - 3) * 0.06, 0, 1.12);
      L.v += (-(L.x - L.to) * 150 - L.v * 14) * Math.min(dt, 0.03);
      L.x += L.v * Math.min(dt, 0.03);
      const float = still ? 0 : Math.sin(t * 1.1 + i * 0.8) * 0.05 * e;
      g.position.set(L.x * 0.9, float, lerp(CLOSED[l], (i ? 3 - i : 2.72) * p.gap, e));
      g.rotation.y = 0;
      g.visible = e > 0.004 || l === "glass" || l === "display" || l === "frame" || l === "back";
      if (l === "battery") g.scale.z = lerp(0.5, 1, clamp(e));
      if (l === "display") tail.position.y = lerp(-H / 2 + 0.4, -H / 2 + 0.05, clamp(e * 2)); // tucked in when closed
    });
  };
  const all: THREE.Object3D[] = [];
  root.traverse((o) => (o as THREE.Mesh).isMesh && all.push(o));
  let shown = "";
  return {
    root,
    layer,
    lift,
    arrange,
    all,
    lens,
    /** `call` or `home`; the clock is drawn again every minute */
    show(what: "home" | "call") {
      const key = what + new Date().getMinutes();
      if (key === shown) return;
      shown = key;
      picture.draw(what === "call" ? callScreen(w.sans) : homeScreen(w.sans));
    },
  };
}
export type Phone = ReturnType<typeof buildPhone>;

export const PHONE_POSE = {
  intro: { x: 0, y: 4.05, z: 0, rx: 0.1, ry: -0.93, rz: 0.06, open: 0, gap: 1.26 },
  about: { x: 0, y: 4.3, z: 0, rx: -Math.PI / 2, ry: 0, rz: 0.62, open: 1, gap: 1.12 },
  contact: { x: 0, y: 3.95, z: 0, rx: -0.04, ry: 0.34, rz: -0.06, open: 0, gap: 0.92 },
} satisfies Record<string, Pose>;

/** The three stops that belong to the phone have no other objects of their own. */
export function introStage(w: Workshop): Stage {
  return {
    group: w.group(),
    look: [0, 4.0, 0],
    fit: [9.2, 7.7],
    yaw: 0,
    pitch: 0.12,
    beats: [1],
    pose: () => {},
  };
}

export const ABOUT_LAYER: Record<(typeof CAPABILITIES)[number]["id"], Layer> = {
  product: "display",
  automation: "battery",
  llm: "board",
  reverse: "back",
};
export function aboutStage(w: Workshop, phone: Phone): Stage {
  return {
    group: w.group(),
    look: [0, 4.15, 0],
    fit: [8.6, 9.9],
    yaw: 0,
    pitch: 0.36,
    beats: [2.4, 2.4, 2.4, 2.4],
    playsOnArrival: true,
    labels: CAPABILITIES.map((k, i) => ({
      text: k.title,
      on: phone.layer[ABOUT_LAYER[k.id]],
      at: [ABOUT_LAYER[k.id] === "battery" ? 1.2 : 1.4, -2.2, 0],
      step: i,
    })),
    pose: (s) => {
      // the layer that is being talked about slides out of the stack
      const now = Math.floor(s);
      phone.lift.forEach((l) => (l.to = 0));
      const c = CAPABILITIES[now];
      if (c && s % 1 < 0.86) phone.lift[LAYERS.indexOf(ABOUT_LAYER[c.id])].to = 1;
    },
  };
}

export function contactStage(w: Workshop): Stage {
  const group = w.group();
  const waves: THREE.Mesh[] = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const m = new THREE.MeshBasicMaterial({ color: C.yellow, transparent: true });
      const a = new THREE.Mesh(new THREE.TorusGeometry(1.5 + i * 0.62, 0.085, 10, 40, 1.1), m);
      a.rotation.z = (side > 0 ? 0 : Math.PI) - 0.55;
      a.position.set(side * 1.35, 5.2, -0.3);
      waves.push(a);
      group.add(a);
    }
  let t0 = 0;
  return {
    group,
    look: [0, 3.95, 0],
    fit: [8, 7.5],
    fitPhone: [7.4, 7.2],
    yaw: 0,
    pitch: 0.1,
    beats: [1.4],
    pose: (_s, t) => {
      t0 = t % 2.4;
      waves.forEach((a, i) => {
        const o = clamp(Math.sin((t0 - (i % 3) * 0.16) * 3.2));
        (a.material as THREE.MeshBasicMaterial).opacity = t0 < 1.3 ? o : 0;
      });
    },
  };
}
