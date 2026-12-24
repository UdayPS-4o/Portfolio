import * as THREE from "three";
import { damp } from "../../../_shared/kit";
import { BLUE, INK, MAGENTA, ORANGE, RED, VIOLET, YELLOW, type Builder } from "../kit";
import { rails } from "./parts";

/** Metres of one block, painted on the ground. The copiers run exactly one of these behind the target. */
const BLOCK = 6.6;
const GATE = 1.6;
/** The trains appear at one tunnel mouth and leave through the other; LAP is the way from one run to the next. */
const LEFT = -11.6,
  RIGHT = 11.6,
  LAP = 29;
const TOKENS = [ORANGE, "#0fbf8c", "#4aa3ff"];
const TRAINS = [
  { name: "Target wallet", color: YELLOW, wagons: 4, z: 5.4, behind: 0 },
  { name: "Copier 1", color: RED, wagons: 3, z: 1.9, behind: BLOCK },
  { name: "Copier 2", color: BLUE, wagons: 1, z: -1.4, behind: BLOCK },
  { name: "Copier 3", color: VIOLET, wagons: 2, z: -4.7, behind: BLOCK },
];
const ENGINE = 4.5,
  WAGON = 1.95;

/** Copy Trading: the target's train swaps its load at the gate; three copiers do the same one block later. */
export const copytrading: Builder = ({ kit, sfx, step, reduced }) => {
  const g = new THREE.Group(),
    white = kit.mat("#ffffff", { rough: 0.35 });
  kit.slab(g, 180, 0.4, 150, kit.ground("#1fb9a9"), 0, -0.7, 0).castShadow = false;
  // the yard, cut into blocks
  const first = GATE - 2 * BLOCK;
  for (let b = 0; b < 4; b++) {
    const from = Math.max(LEFT - 1, first + b * BLOCK),
      to = Math.min(RIGHT + 1, first + (b + 1) * BLOCK);
    kit.box(
      g,
      to - from - 0.1,
      0.5,
      15.6,
      kit.mat(b % 2 ? "#bdeee6" : "#ffffff", { rough: 0.6 }),
      (from + to) / 2,
      -0.55,
      0.5,
      0.08,
    );
  }
  for (const t of TRAINS) rails(kit, g, RIGHT - LEFT + 1.8, 0, -0.06, t.z, "#d9d4c6");

  // everything that rides is cut off exactly at the tunnel mouths
  const clip = [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), -LEFT),
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), RIGHT),
  ];
  const paint = (color: string, rough = 0.32) =>
    new THREE.MeshStandardMaterial({ color, roughness: rough, clippingPlanes: clip, clipShadows: true });
  const dark = paint("#17223c", 0.1),
    lamp = paint("#fff4cc");
  lamp.emissive.set("#fff4cc");

  // the two tunnel mouths
  for (const x of [LEFT - 0.55, RIGHT + 0.55]) {
    const wall = new THREE.Group();
    kit.place(g, wall, x, 0, 0);
    kit.box(wall, 1.5, 0.7, 15.8, kit.mat("#0b8f82", { rough: 0.5 }), 0, 2.9, 0.4, 0.12);
    for (const z of [-7, -3.05, 0.25, 3.65, 7.6])
      kit.box(wall, 1.5, 3.3, 0.55, kit.mat("#0b8f82", { rough: 0.5 }), 0, -0.3, z, 0.1);
    for (const t of TRAINS)
      kit.mesh(
        wall,
        new THREE.PlaneGeometry(3, 3.1),
        new THREE.MeshBasicMaterial({ color: "#0a2a33", side: THREE.DoubleSide }),
        x < 0 ? -0.5 : 0.5,
        1.45,
        t.z,
        false,
      ).rotation.y = Math.PI / 2;
  }

  // trains: more wagons mean a larger share
  const wagonsTotal = TRAINS.reduce((n, t) => n + t.wagons, 0),
    beds = kit.many(g, kit.round(1.72, 0.5, 1.7, 0.14), paint("#ffffff"), wagonsTotal),
    loads = kit.many(g, kit.round(1.36, 1.05, 1.34, 0.16), paint("#ffffff"), wagonsTotal);
  let count = 0;
  const trains = TRAINS.map((t) => {
    const e = new THREE.Group(),
      body = paint(t.color);
    kit.place(g, e, 0, 0.32, t.z);
    kit.mesh(e, kit.round(ENGINE - 0.3, 1.75, 1.9, 0.36), body, 0, 0.95, 0);
    kit.mesh(e, kit.round(0.7, 0.8, 1.5, 0.2), dark, ENGINE / 2 - 0.46, 1.3, 0);
    kit.mesh(e, kit.round(0.12, 0.2, 1.3, 0.05), lamp, ENGINE / 2 - 0.12, 0.45, 0, false);
    // the name stands on the roof, where the train in front cannot hide it
    kit.sign(
      e,
      t.name,
      ENGINE - 0.2,
      1.12,
      { bg: "#ffffff", fg: INK, band: t.color, size: 0.74 },
      0,
      2.42,
      0.5,
    );
    // the signs get the same cut as the paint
    e.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const m = (mesh.material as THREE.MeshStandardMaterial).clone();
      m.clippingPlanes = clip;
      m.clipShadows = true;
      mesh.material = m;
    });
    const start = count;
    for (let w = 0; w < t.wagons; w++) beds.color(count++, t.color);
    return { ...t, e, start };
  });

  // the swap gate over all four tracks
  const gate = new THREE.Group();
  kit.place(g, gate, GATE, 0, 0);
  for (const z of [-6.6, 7.4]) kit.box(gate, 0.6, 4.1, 0.6, MAGENTA, 0, -0.1, z, 0.12);
  kit.box(gate, 0.7, 0.6, 14.6, MAGENTA, 0, 3.7, 0.4, 0.14);
  kit.sign(gate, "Swap", 3.4, 1.3, { bg: MAGENTA, fg: "#ffffff", size: 1.02, depth: 0.4 }, 0, 4.7, 7.3);
  const flashes = TRAINS.map((t) => {
    const m = new THREE.MeshStandardMaterial({
      color: "#fff",
      emissive: "#ff5ea8",
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
    kit.mesh(gate, kit.round(0.12, 3.5, 2.5, 0.05), m, 0, 1.9, t.z, false).castShadow = false;
    return m;
  });

  // one block, measured between the target and its copiers, on the front edge of the yard
  kit.box(g, BLOCK - 0.3, 0.14, 0.3, INK, GATE - BLOCK / 2, -0.04, 8.02, 0.05);
  for (const x of [GATE - BLOCK + 0.15, GATE - 0.15]) kit.box(g, 0.2, 0.7, 0.34, INK, x, -0.1, 8.02, 0.05);
  kit.sign(
    g,
    "1 block",
    2.6,
    0.9,
    { bg: INK, fg: "#ffffff", size: 0.66, depth: 0.2 },
    GATE - BLOCK / 2,
    0.3,
    8.3,
  );

  // the board shows the swap that was decoded
  const wall = new THREE.Group();
  kit.place(g, wall, -4.4, 0, -8.6);
  kit.box(wall, 10.6, 4.6, 0.44, INK, 0, 2.3, 0, 0.2);
  for (const x of [-4, 4]) kit.box(wall, 0.36, 2.8, 0.36, white, x, -0.4, 0, 0.06);
  let sold = 0,
    copied = false;
  const board = kit.panel(
    wall,
    10.1,
    4.1,
    100,
    (c, W, H) => {
      const text = (t: string, px: number, x: number, y: number, col: string) => {
        c.fillStyle = col;
        c.font = `800 ${px}px ${kit.font}, sans-serif`;
        c.fillText(t, x, y);
      };
      c.fillStyle = "#fff";
      c.fillRect(0, 0, W, H);
      c.textBaseline = "middle";
      c.textAlign = "left";
      text("Decoded swap", 80, 44, 84, INK);
      const chip = (x: number, col: string) => {
        c.fillStyle = INK;
        c.beginPath();
        c.roundRect(x, 24, 136, 116, 24);
        c.fill();
        c.fillStyle = col;
        c.beginPath();
        c.roundRect(x + 9, 33, 118, 98, 17);
        c.fill();
      };
      chip(610, TOKENS[sold]);
      chip(850, TOKENS[(sold + 1) % 3]);
      c.strokeStyle = INK;
      c.lineWidth = 13;
      c.beginPath();
      c.moveTo(762, 82);
      c.lineTo(832, 82);
      c.moveTo(804, 52);
      c.lineTo(834, 82);
      c.lineTo(804, 112);
      c.stroke();
      const row = (y: number, col: string, who: string, when: string, on: boolean) => {
        c.fillStyle = on ? col : "#e4e9f1";
        c.fillRect(0, y, W, 118);
        text(who, 76, 44, y + 64, on && col !== YELLOW ? "#fff" : INK);
        c.textAlign = "right";
        text(when, 76, W - 44, y + 64, on && col !== YELLOW ? "#fff" : INK);
        c.textAlign = "left";
      };
      row(164, YELLOW, "Target", "this block", true);
      row(290, "#0a8a58", "Copiers", copied ? "next block" : "waiting", copied);
    },
    0,
    4.6,
    0.23,
    0.3,
  );

  // the node that watches the target
  const mast = new THREE.Group();
  kit.place(g, mast, 7.4, 0, -8.2);
  kit.box(mast, 3.6, 2, 1.6, white, 0, -0.3, 0, 0.18);
  kit.cyl(mast, 0.2, 3.2, INK, 0, 1.6, 0, 20);
  const eye = kit.mesh(
    mast,
    new THREE.SphereGeometry(0.8, 32, 22),
    kit.mat(YELLOW, { glow: 0.4 }),
    0,
    5.2,
    0,
  );
  kit.sign(mast, "RPC node", 4.6, 1.2, { bg: "#ffffff", size: 0.86 }, 0, 2.7, 0.9);

  // u is the nose of the target's train. The page arrives when it has just swapped and the copiers are next.
  let u = GATE + BLOCK * 0.82,
    speed = 1.6,
    goal = -1,
    last = -1;
  const passes = trains.map((t) => Math.floor((u - t.behind - GATE) / LAP)),
    carried: number[] = Array(wagonsTotal).fill(-1);
  /** where a part of a train is, `back` metres behind the target's nose, and how many swaps it has made */
  const wrap = (x: number) => {
    const from = LEFT - 3;
    return from + ((((x - from) % LAP) + LAP) % LAP);
  };
  const act = () => {
    // run on until the copiers have passed the gate too
    goal = Math.floor((u - GATE + 3) / LAP) * LAP + LAP + GATE + BLOCK + 4.5;
    if (reduced) u = goal;
    sfx.whoosh();
  };
  return {
    group: g,
    sky: "#16b3a3",
    cam: { at: [-0.1, 2.3, 0], az: -0.2, el: 0.5, w: 24.4, h: 15 },
    phone: { at: [-0.1, 2, 0], az: -0.12, el: 0.62, w: 25, h: 17 },
    sun: { from: [-10, 24, 16], power: 3, ambient: 0.6 },
    act,
    picks: [gate, wall, mast, ...trains.map((t) => t.e)].map((obj) => ({ obj, tap: act })),
    update(t, dt) {
      speed = damp(speed, u > goal ? 1.3 : goal - u > BLOCK + 9 ? 17 : 5.4, 4, dt);
      if (!reduced) u += speed * dt;
      eye.scale.setScalar(1 + Math.max(0, Math.sin(t * 4)) * 0.1);
      const since = (((u - GATE) % LAP) + LAP) % LAP;
      const k = since > LAP - 7 ? 0 : since < 2 ? 1 : since < BLOCK ? 2 : since < BLOCK + 9 ? 3 : 0;
      if (k !== last) {
        last = k;
        step(k);
        const lap = Math.floor((u - GATE) / LAP) + (k === 0 ? 1 : 0);
        sold = ((lap % 3) + 3) % 3;
        copied = k === 3;
        board.redraw();
        if (k === 1 || k === 3) sfx.note(k * 2);
      }
      trains.forEach((q, i) => {
        const head = u - q.behind,
          pass = Math.floor((head - GATE) / LAP);
        if (pass !== passes[i]) {
          passes[i] = pass;
          flashes[i].emissiveIntensity = 2.4;
        }
        flashes[i].emissiveIntensity = damp(flashes[i].emissiveIntensity, 0, 3, dt);
        q.e.position.x = wrap(head - ENGINE / 2);
        for (let w = 0; w < q.wagons; w++) {
          const c = q.start + w,
            far = head - ENGINE - WAGON * (w + 0.5),
            x = wrap(far),
            swap = Math.floor((far - GATE) / LAP),
            token = (((swap + 1) % 3) + 3) % 3,
            hop = Math.max(0, 1 - Math.abs(x - GATE) / 1.2);
          beds.set(c, x, 0.72, q.z);
          if (carried[c] !== token) {
            carried[c] = token;
            loads.color(c, TOKENS[token]);
          }
          loads.set(c, x, 1.46 + hop * 0.55, q.z, 1 + hop * 0.12);
        }
      });
      beds.done();
      loads.done();
    },
  };
};
