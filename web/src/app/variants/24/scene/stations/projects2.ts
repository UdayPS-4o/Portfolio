/* Projects 4 and 5: fifty gates that move as one, and four boats that repeat the first. */
import * as THREE from "three";
import { clamp, lerp, rng } from "../../../_shared/kit";
import { PROJECT_FLOW } from "../../../_shared/story";
import { C, ease, spring, type Part } from "../kit";
import type { Build } from "../types";
import { hull } from "./intro";

/* ------------------------------------------------------------- Ticketing --- */
export const buildTicketing: Build = ({ kit, replay }) => {
  const group = new THREE.Group();
  const cols = 10,
    rows = 5,
    n = cols * rows,
    gap = 1.36,
    rise = 0.95,
    run = 1.9;
  const at = (i: number): [number, number, number] => [
    ((i % cols) - 4.5) * gap,
    Math.floor(i / cols) * rise + 0.5,
    2.2 - Math.floor(i / cols) * run,
  ];
  // five terraces, ten gates on each
  group.add(
    kit.model(
      Array.from({ length: rows }, (_, k): Part[] => [
        {
          box: [cols * gap + 0.7, 0.5 + k * rise, run],
          at: [0, (0.5 + k * rise) / 2, 2.2 - k * run],
          col: k % 2 ? "#ffffff" : "#ece9ff",
          r: 0.05,
        },
        {
          box: [cols * gap + 0.72, 0.12, 0.1],
          at: [0, 0.45 + k * rise, 2.2 - k * run + run / 2],
          col: C.yellow,
          r: 0.03,
        },
      ]).flat(),
    ),
  );
  const posts = kit.instanced(
    kit.bake([
      { box: [0.22, 0.9, 0.56], at: [-0.54, 0.45, 0.42], col: C.navy, r: 0.05 },
      { box: [0.23, 0.1, 0.5], at: [-0.54, 0.92, 0.42], col: "#ffffff", r: 0.03 },
    ]),
    n,
  );
  const arms = kit.instanced(
    kit.bake([{ box: [0.94, 0.12, 0.1], at: [0.47, 0, 0], col: "#ffffff", r: 0.03 }]),
    n,
  );
  const people = kit.instanced(kit.bake(kit.personParts("#ffffff", [0, 0, 0], "#ffffff")), n);
  group.add(posts, arms, people);
  // the crowd: everybody else who arrived in the same second
  const crowd = 420,
    mass = kit.instanced(kit.bake(kit.personParts("#ffffff", [0, 0, 0], "#ffffff")), crowd);
  mass.castShadow = false;
  const r = rng(50),
    c = new THREE.Color(),
    o = new THREE.Object3D(),
    greys = ["#7f86e6", "#9aa2f0", "#6a70d8", "#b4bbf7"];
  const spots = Array.from({ length: crowd }, (_, i) => {
    mass.setColorAt(i, c.set(greys[Math.floor(r() * 4)]));
    return [
      ((i % 30) - 14.5) * 0.74 + (r() - 0.5) * 0.4,
      5.1 + Math.floor(i / 30) * 0.72 + r() * 0.3,
      r(),
    ] as const;
  });
  group.add(mass);
  // one controller, wired to every row
  const desk = kit.model([
    { box: [2.5, 1.5, 1.6], at: [0, 0.75, 0], col: C.navy, r: 0.14 },
    { box: [2.2, 0.12, 1.3], at: [0, 1.52, 0], col: "#ffffff", r: 0.04 },
  ]);
  desk.position.set(-9.2, 0, 1.6);
  const button = kit.model([{ box: [1.4, 0.4, 0.8], col: C.orange, r: 0.12 }]);
  button.position.set(0, 1.72, 0);
  desk.add(button);
  group.add(desk);
  group.add(
    kit.model(
      Array.from({ length: rows }, (_, k): Part[] => [
        { box: [1.5, 0.1, 0.1], at: [-7.6, 0.55 + k * rise, 2.2 - k * run], col: C.orange, r: 0.03 },
        ...(k
          ? []
          : [
              {
                box: [0.1, rows * rise, 0.1] as [number, number, number],
                at: [-8.3, rows * rise * 0.5, 0.6] as [number, number, number],
                col: C.orange,
                r: 0.03,
              },
            ]),
        {
          box: [0.1, 0.1, 1.2 + k * run],
          at: [-8.3, 0.55 + k * rise, 1.8 - (k * run) / 2],
          col: C.orange,
          r: 0.03,
        },
      ]).flat(),
    ),
  );
  // the monitor: fifty cells, one per session
  const view = { k: 0 };
  const monitor = kit.screen(10.6, 3.5, 1000, (g, w, h) => {
    g.fillStyle = C.navy;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.textAlign = "left";
    g.font = kit.font(132, false, 800);
    g.fillText("50", 34, 150);
    g.font = kit.font(46, false, 650);
    g.fillText("sessions", 38, 214);
    g.fillStyle = "#ffffff";
    g.font = kit.font(36, false, 600);
    g.fillText(view.k >= 1 ? "Seat found" : view.k > 0 ? "In the queue" : "Waiting", 38, 288);
    for (let i = 0; i < 50; i++) {
      const x = 270 + (i % 10) * 71,
        y = 26 + Math.floor(i / 10) * 57;
      g.fillStyle = "#33485e";
      g.fillRect(x, y, 60, 46);
      g.fillStyle = view.k >= 1 ? "#2fd08a" : C.orange;
      g.fillRect(x, y + 46 * (1 - view.k), 60, 46 * view.k);
    }
  });
  monitor.position.set(0, 9.2, -8);
  group.add(
    monitor,
    kit.model([
      { box: [11.1, 4, 0.4], at: [0, 9.2, -8.25], col: C.navy, r: 0.12 },
      { box: [0.5, 7.4, 0.5], at: [-4.4, 3.7, -8.4], col: C.navy },
      { box: [0.5, 7.4, 0.5], at: [4.4, 3.7, -8.4], col: C.navy },
    ]),
  );
  const f = PROJECT_FLOW.ticketing;
  const labels = [
    kit.label(f[0].name, [-9.2, 2.2, 1.6]),
    kit.label(f[1].name, [4.6, 4.6, -1]),
    kit.label(f[2].name, [3.4, 1.4, 7.2]),
    kit.label(f[3].name, [-4.4, 3.1, 0.6]),
    kit.label(f[4].name, [0, 11.3, -8]),
  ];
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at(i);
    o.position.set(x, y, z);
    o.updateMatrix();
    posts.setMatrixAt(i, o.matrix);
    people.setColorAt(i, c.set(C.orange));
  }
  const wait = new THREE.Color(C.orange),
    seated = new THREE.Color("#2fd08a");
  let drawn = -1;
  return {
    group,
    view: {
      at: [-0.8, 4.7, 0],
      az: -0.32,
      el: 0.36,
      w: 20.5,
      h: 15.4,
      phone: { w: 19, h: 18.4, at: [-0.8, 5.7, 0] },
    },
    steps: [0.2, 1.1, 2.1, 3.5, 4.7],
    dur: 6.6,
    labels,
    update({ u, time }) {
      button.position.y = 1.72 - 0.2 * (ease(u, 0.3, 0.45) - ease(u, 0.6, 0.9));
      const hop = spring(u, 1.1, 1.5),
        lift = ease(u, 3.6, 3.95),
        walk = ease(u, 3.95, 4.8),
        surge = ease(u, 2, 3.2);
      for (let i = 0; i < n; i++) {
        const [x, y, z] = at(i);
        o.position.set(x - 0.43, y + 0.72, z + 0.42);
        o.rotation.set(0, 0, lift * 1.45);
        o.updateMatrix();
        arms.setMatrixAt(i, o.matrix);
        const jump = Math.sin(clamp((u - 1.1) / 0.5) * Math.PI) * 0.6 * hop + Math.sin(walk * Math.PI) * 0.3;
        o.position.set(x, y + jump, z + 0.7 - walk * 1.15);
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(1.05);
        o.updateMatrix();
        o.scale.setScalar(1);
        people.setMatrixAt(i, o.matrix);
        people.setColorAt(i, walk > 0.4 ? seated : wait);
      }
      spots.forEach(([x, z, k], i) => {
        o.position.set(
          x * (1 - surge * 0.12),
          Math.abs(Math.sin(time * 5 + k * 9)) * (0.1 + surge * 0.2),
          z - surge * (0.9 + k * 0.8),
        );
        o.updateMatrix();
        mass.setMatrixAt(i, o.matrix);
      });
      for (const m of [arms, people, mass]) m.instanceMatrix.needsUpdate = true;
      people.instanceColor!.needsUpdate = true;
      const k = u < 1.1 ? 0 : clamp((u - 1.1) / 3.5) * 0.9 + (u > 4.7 ? 0.1 : 0);
      if (Math.abs(k - drawn) > 0.03) {
        view.k = drawn = k > 0.98 ? 1 : k;
        monitor.redraw();
      }
    },
    hits: [
      { mesh: desk, tap: () => replay() },
      { mesh: people, tap: () => replay() },
    ],
  };
};

/* ---------------------------------------------------------- Copy trading --- */
export const buildCopyTrading: Build = ({ kit, replay }) => {
  const group = new THREE.Group();
  const LANE = 2.75,
    lanes = 5,
    zOf = (i: number) => 5.2 - i * LANE;
  // water painted in blocks, each lane between floats
  const strip = [-9, -3, 3, 9].map((x, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, lanes * LANE + 0.4),
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        transparent: true,
        opacity: i % 2 ? 0.1 : 0.24,
        depthWrite: false,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, -2.12, zOf(2));
    group.add(m);
    return m;
  });
  const floats: Part[] = [];
  for (let l = 0; l <= lanes; l++)
    for (let k = 0; k < 25; k++)
      floats.push({
        cyl: [0.13, 0.13, 0.5],
        at: [-12 + k, -2.08, zOf(0) + LANE / 2 - l * LANE],
        rot: [0, 0, Math.PI / 2],
        col: k % 6 === 0 ? C.navy : k % 2 ? "#ffffff" : C.red,
      });
  group.add(kit.model(floats));
  const COPIERS = [C.cobalt, C.orange, C.green, C.pink];
  const boat = (col: string, load: number, lead: boolean) => {
    const g = new THREE.Group();
    g.add(
      kit.model([
        { geo: hull(4.6, 1, 1.7), at: [0, -0.35, 0], col },
        { geo: hull(4.7, 0.2, 1.8), at: [0, 0.6, 0], col: "#ffffff" },
        { box: [1.1, 1.1, 1.1], at: [-1.4, 1.2, 0], col: "#ffffff", r: 0.12 },
        { box: [0.12, 0.44, 0.9], at: [-0.86, 1.36, 0], col: "#24506e" },
        { box: [0.8, 0.44, 1.12], at: [-1.36, 1.36, 0], col: "#24506e" },
        { box: [1.3, 0.14, 1.3], at: [-1.4, 1.8, 0], col, r: 0.05 },
        ...(lead
          ? ([
              { cyl: [0.05, 0.05, 1.9], at: [-1.4, 2.7, 0], col: C.navy },
              { box: [1.1, 0.7, 0.06], at: [-1.98, 3.2, 0], col: C.red, r: 0.02 },
            ] as Part[])
          : []),
      ]),
    );
    const give = kit.model([{ box: [1.5, 0.8, 1.05], at: [0, 0.4, 0], col: C.yellow, r: 0.05 }]);
    const get = kit.model([{ box: [1.5, 0.8, 1.05], at: [0, 0.4, 0], col: "#8a3ffc", r: 0.05 }]);
    for (const m of [give, get]) {
      m.position.set(0.35, 0.78, 0);
      m.scale.set(1, load, 1);
      g.add(m);
    }
    group.add(g);
    return { g, give, get, load };
  };
  const fleet = [
    boat(C.red, 1.6, true),
    ...[1.25, 0.65, 1, 0.42].map((share, i) => boat(COPIERS[i], share, false)),
  ];
  // the pool where one token becomes another: a gate over every lane
  const gate = kit.model([
    ...Array.from({ length: lanes + 1 }, (_, i): Part => ({
      cyl: [0.11, 0.11, 5],
      at: [0, 0.2, zOf(0) + LANE / 2 - i * LANE],
      col: "#ffffff",
    })),
    { box: [0.7, 0.6, lanes * LANE + 0.5], at: [0, 2.8, zOf(2)], col: "#ffffff", r: 0.1 },
    ...Array.from({ length: lanes }, (_, i): Part[] => [
      { box: [0.72, 0.42, 0.7], at: [0, 2.8, zOf(i) + 0.45], col: C.yellow, r: 0.04 },
      { box: [0.72, 0.42, 0.7], at: [0, 2.8, zOf(i) - 0.45], col: "#8a3ffc", r: 0.04 },
    ]).flat(),
  ]);
  group.add(gate);
  // what the swap meant, read from the lead boat
  const decoded = kit.model([
    { box: [4, 1.5, 0.3], col: "#ffffff", r: 0.15 },
    { box: [0.5, 0.5, 0.26], at: [0, -0.75, 0], rot: [0, 0, Math.PI / 4], col: "#ffffff", r: 0.04 },
    { box: [0.8, 0.8, 0.2], at: [-1.2, 0, 0.12], col: C.yellow, r: 0.05 },
    { box: [0.9, 0.16, 0.1], at: [-0.08, 0, 0.16], col: C.navy, r: 0.02 },
    { box: [0.4, 0.16, 0.1], at: [0.26, 0.12, 0.16], rot: [0, 0, -0.75], col: C.navy, r: 0.02 },
    { box: [0.4, 0.16, 0.1], at: [0.26, -0.12, 0.16], rot: [0, 0, 0.75], col: C.navy, r: 0.02 },
    { box: [0.8, 0.8, 0.2], at: [1.2, 0, 0.12], col: "#8a3ffc", r: 0.05 },
  ]);
  group.add(decoded);
  const f = PROJECT_FLOW.copytrading;
  const labels = [
    kit.label("Target wallet", [0, 0, 0]),
    kit.label(f[1].name, [0, 0, 0]),
    kit.label("Share per wallet", [0, 0, 0]),
    kit.label("Next block", [0, 0, 0]),
  ];
  // two blocks of the chain: the target's swap in the first, all four copies in the next
  const chain = { lead: false, copies: false };
  const blocks = kit.screen(8.4, 3.7, 900, (g, w, h) => {
    g.fillStyle = C.navy;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.fillRect(w / 2 - 30, h / 2 + 14, 60, 14);
    const tile = (x: number, y: number, s: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.roundRect(x, y, s, s, 10);
      g.fill();
    };
    ["Block n", "Block n + 1"].forEach((title, k) => {
      const x = k ? w / 2 + 30 : 26;

      g.fillStyle = "#ffffff";
      g.beginPath();
      g.roundRect(x, 26, w / 2 - 56, h - 52, 14);
      g.fill();
      g.fillStyle = C.navy;
      g.textAlign = "center";
      g.font = kit.font(54, false, 750);
      g.fillText(title, x + (w / 2 - 56) / 2, 88);
      const cols = k ? COPIERS : [C.red],
        s = k ? 78 : 150,
        done = k ? chain.copies : chain.lead,
        left = x + (w / 2 - 56 - cols.length * s - (cols.length - 1) * 12) / 2;
      cols.forEach((c, i) => tile(left + i * (s + 12), 130 + (150 - s) / 2, s, done ? c : "#dbe2e8"));
      g.fillStyle = C.navy;
      g.font = kit.font(42, false, 650);
      g.fillText(done ? (k ? "4 copies" : "1 swap") : "Open", x + (w / 2 - 56) / 2, 338);
    });
  });
  const stand = kit.model([
    { box: [8.9, 4.2, 0.36], at: [0, 0, -0.22], col: C.navy, r: 0.12 },
    ...[-3, 3].map((x): Part => ({ box: [0.4, 5, 0.4], at: [x, -3.4, -0.5], col: C.navy })),
    { box: [9.4, 0.7, 2.2], at: [0, -4.1, -0.4], col: C.yellow, r: 0.2 },
  ]);
  stand.add(blocks);
  stand.position.set(5.2, 2.4, -9.8);
  stand.rotation.y = -0.42;
  group.add(stand);
  const START = -4.9,
    END = 2.3;
  /** Way along the lane: in from the left, through the gate, a turn, and out. */
  const sail = (t: number) => (t < 3.4 ? lerp(START, END, ease(t, 0, 3.4)) : END);
  const weave = (t: number) => Math.sin(ease(t, 0.5, 3) * Math.PI * 2) * 0.46;
  return {
    group,
    view: {
      at: [0.9, 0.9, -1.4],
      az: -0.42,
      el: 0.4,
      w: 17.4,
      h: 14.2,
      phone: { w: 17, h: 15.6, at: [0.9, 1.5, -1.4] },
    },
    steps: [0.2, 1.8, 3.3, 4.5],
    dur: 7.8,
    labels,
    update({ u, time }) {
      fleet.forEach(({ g, give, get, load }, i) => {
        // every copier does what the first did, one block later
        const t = i ? u - 2.4 : u,
          x = sail(Math.max(0, t)) - (i ? 0 : -1.3),
          turn = weave(t + 0.12) - weave(t - 0.12);
        g.position.set(x, -2 + Math.sin(time * 1.7 + i * 1.4) * 0.09, zOf(i) + weave(t));
        g.rotation.set(Math.sin(time * 1.3 + i) * 0.03, -turn * 1.3, Math.sin(time * 1.7 + i) * 0.02);
        const swap = ease(x, -0.6, 0.6);
        give.visible = swap < 0.5;
        get.visible = !give.visible;
        const pop = 1 + Math.sin(swap * Math.PI) * 0.5;
        give.scale.set(pop, load * pop, pop);
        get.scale.copy(give.scale);
      });
      strip.forEach((m, i) => {
        const lit = (i === 2 && u > 1.6 && u < 4) || (i === 2 && u > 4.4);
        (m.material as THREE.MeshBasicMaterial).opacity = lit ? 0.42 : i % 2 ? 0.1 : 0.24;
      });
      const lead = fleet[0].g.position;
      const d = spring(u, 1.7, 2.2) * (u > 1.7 ? 1 : 0);
      decoded.scale.setScalar(Math.max(0.001, d));
      decoded.position.set(lead.x - 0.4, 4.4 + Math.sin(time * 2) * 0.06, lead.z);
      decoded.rotation.y = -0.4;
      decoded.visible = d > 0.01;
      labels[0].position.set(lead.x + 0.4, u > 1.6 ? 4.3 : 1.5, lead.z);
      labels[1].position.set(lead.x - 0.4, 5.3, lead.z);
      labels[0].visible = labels[0].visible && u < 1.7;
      labels[1].visible = labels[1].visible && u >= 1.7;
      const passed = lead.x > 0.6,
        copied = fleet[1].g.position.x > 0.6;
      if (passed !== chain.lead || copied !== chain.copies) {
        chain.lead = passed;
        chain.copies = copied;
        blocks.redraw();
      }
      labels[2].position.set(fleet[3].g.position.x + 0.3, 1.1, zOf(3));
      labels[3].position.set(6.9, 4.7, -9.2);
    },
    hits: [
      { mesh: fleet[0].g, tap: () => replay() },
      { mesh: gate, tap: () => replay() },
    ],
  };
};
