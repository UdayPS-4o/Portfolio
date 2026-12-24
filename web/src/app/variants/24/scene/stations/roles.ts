/* Experience: Akin's event lounge, Tradyon's data hold, Delivo's yard. */
import * as THREE from "three";
import { damp, lerp, rng } from "../../../_shared/kit";
import { ROLE_FLOW } from "../../../_shared/story";
import { role } from "../../../_shared/content";
import { C, ease, spring, type Kit, type Part, type V3 } from "../kit";
import type { Build } from "../types";

/* ------------------------------------------------------------------ Akin --- */
const PHONES = 6;
/** Second at which each phone has its turn, and at which the last one ends. */
const TURN = [0.5, 1.6, 2.7, 3.8, 5.6, 7.2, 8.1];
/** One screen of the app per step. */
function appScreen(kit: Kit, step: number) {
  return kit.screen(1.62, 3.1, 260, (g, w, h) => {
    const round = (x: number, y: number, a: number, b: number, r: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(x, y, a, b, r);
      g.fill();
    };
    const say = (
      t: string,
      x: number,
      y: number,
      px: number,
      c: string,
      align: CanvasTextAlign = "center",
    ) => {
      g.fillStyle = c;
      g.font = kit.font(px, false, 700);
      g.textAlign = align;
      g.fillText(t, x, y);
    };
    const bg = ["#ffe3dc", "#cfeadd", "#fff1cf", "#ffd9e3", "#dfe4ff", "#d3f0ec"][step];
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (step === 0) {
      say("Akin", w / 2, 130, 58, C.navy);
      for (let i = 0; i < 4; i++) {
        round(28 + i * 53, 190, 46, 62, 10, "#ffffff");
        g.fillStyle = C.pink;
        g.beginPath();
        g.arc(51 + i * 53, 221, 9, 0, 7);
        g.fill();
      }
      round(28, 300, w - 56, 62, 14, C.pink);
      say("Sign in", w / 2, 341, 32, "#fff");
    } else if (step === 1) {
      g.strokeStyle = "#ffffff";
      g.lineWidth = 22;
      for (const [a, b, c, d] of [
        [0, 130, w, 210],
        [0, 390, w, 300],
        [70, 0, 110, h],
        [200, 0, 170, h],
      ]) {
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(c, d);
        g.stroke();
      }
      for (const [x, y, c] of [
        [70, 110, C.pink],
        [180, 180, C.cobalt],
        [110, 290, C.orange],
        [205, 380, C.teal],
      ] as [number, number, string][]) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, 26, 0, 7);
        g.fill();
        g.beginPath();
        g.moveTo(x - 20, y + 16);
        g.lineTo(x, y + 52);
        g.lineTo(x + 20, y + 16);
        g.fill();
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(x, y, 11, 0, 7);
        g.fill();
      }
    } else if (step === 2) {
      round(22, 50, w - 44, 150, 16, C.orange);
      say("Event", 40, 246, 34, C.navy, "left");
      round(40, 268, 150, 14, 7, "#d8c294");
      round(40, 296, 110, 14, 7, "#d8c294");
      round(28, 360, w - 56, 64, 14, C.navy);
      say("Book", w / 2, 402, 34, "#fff");
    } else if (step === 3) {
      round(30, 90, w - 60, 310, 18, "#ffffff");
      round(30, 90, w - 60, 84, 18, C.pink);
      say("Ticket", w / 2, 146, 38, "#fff");
      const r = rng(8);
      g.fillStyle = C.navy;
      for (let a = 0; a < 9; a++)
        for (let b = 0; b < 9; b++)
          if (r() < 0.5 || (a < 3 && b < 3)) g.fillRect(67 + a * 14, 216 + b * 14, 13, 13);
    } else if (step === 4) {
      for (let i = 0; i < 3; i++) {
        round(18, 90 + i * 104, w - 36, 86, 16, "#ffffff");
        round(32, 108 + i * 104, 50, 50, 14, [C.pink, C.orange, C.teal][i]);
        round(98, 114 + i * 104, 110, 14, 7, C.navy);
        round(98, 140 + i * 104, 80, 12, 6, "#a7b3c0");
      }
    } else {
      g.strokeStyle = C.teal;
      g.lineWidth = 22;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(w / 2, 110);
      g.lineTo(w / 2, 250);
      g.moveTo(w / 2 - 52, 200);
      g.lineTo(w / 2, 256);
      g.lineTo(w / 2 + 52, 200);
      g.stroke();
      round(40, 316, w - 80, 26, 13, "#ffffff");
      round(40, 316, w - 80, 26, 13, C.teal);
      say("Up to date", w / 2, 396, 32, C.navy);
    }
  });
}
/** A cut-out skyline for each city. */
const SKYLINE: Part[][] = [
  // Delhi: India Gate
  [
    { box: [0.55, 1.4, 0.3], at: [-0.62, 0.7, 0], col: "#f2c48b" },
    { box: [0.55, 1.4, 0.3], at: [0.62, 0.7, 0], col: "#f2c48b" },
    { box: [1.9, 0.42, 0.34], at: [0, 1.5, 0], col: "#f2c48b" },
    { box: [1.4, 0.22, 0.3], at: [0, 1.8, 0], col: "#e0a968" },
  ],
  // Mumbai: the Gateway with its four turrets
  [
    { box: [0.62, 1.2, 0.34], at: [-0.72, 0.6, 0], col: "#ffd58a" },
    { box: [0.62, 1.2, 0.34], at: [0.72, 0.6, 0], col: "#ffd58a" },
    { box: [2.1, 0.3, 0.36], at: [0, 1.33, 0], col: "#ffd58a" },
    { ball: 0.36, at: [0, 1.5, 0], col: "#eab65a" },
    ...[-0.94, -0.46, 0.46, 0.94].map((x): Part => ({
      cyl: [0.03, 0.11, 0.62],
      at: [x, 1.76, 0],
      col: "#eab65a",
    })),
  ],
  // New York: stepped towers
  [
    { box: [0.52, 1.5, 0.3], at: [-0.86, 0.75, 0], col: "#7aa2ff" },
    { box: [0.7, 1.4, 0.34], at: [0, 0.7, 0], col: "#ffffff" },
    { box: [0.46, 0.5, 0.3], at: [0, 1.6, 0], col: "#ffffff" },
    { cyl: [0.02, 0.09, 0.42], at: [0, 2, 0], col: "#ffffff" },
    { box: [0.56, 1.1, 0.3], at: [0.82, 0.55, 0], col: "#a9c2ff" },
  ],
  // Dubai: the tall needle
  [
    { box: [0.6, 0.9, 0.3], at: [-0.1, 0.45, 0], col: "#8fe0d4" },
    { box: [0.4, 0.8, 0.3], at: [0, 1.1, 0], col: "#8fe0d4" },
    { box: [0.24, 0.5, 0.26], at: [0.04, 1.6, 0], col: "#8fe0d4" },
    { cyl: [0.01, 0.06, 0.4], at: [0.04, 2, 0], col: "#ffffff" },
    { box: [0.5, 0.7, 0.3], at: [0.8, 0.35, 0], col: "#c9f5ee" },
    { box: [0.4, 1, 0.3], at: [-0.86, 0.5, 0], col: "#c9f5ee" },
  ],
];

export const buildAkin: Build = ({ kit, sound, replay }) => {
  const group = new THREE.Group();
  const cities = role("akin").cities!,
    L = 13.2,
    H = 3.4,
    W = 4.4,
    bay = (L - 0.5) / 4;
  const inner = ["#c6283f", "#e0691b", "#2c4fc9", "#0c857c"];
  group.add(
    kit.container({ L, H, W, col: C.pink, open: "f", floor: "#ffd9a6" }),
    kit.model([
      ...inner.map((col, i): Part => ({
        box: [bay - 0.06, H - 0.5, 0.08],
        at: [(i - 1.5) * bay, H / 2, -W / 2 + 0.3],
        col,
        r: 0.02,
      })),
      ...[-1, 0, 1].map((k): Part => ({
        box: [0.14, H - 0.4, W - 0.5],
        at: [k * bay, H / 2, -0.1],
        col: "#ffffff",
        r: 0.03,
      })),
      { box: [L, 0.66, 0.26], at: [0, H - 0.36, W / 2], col: C.white, r: 0.05 },
      // the folded-down side is the terrace
      { box: [L - 0.2, 0.14, 2.6], at: [0, 0.08, W / 2 + 1.3], col: C.pink },
      ...inner.map((col, i): Part => ({
        box: [1.2, 0.03, 2.3],
        at: [(i - 1.5) * bay, 0.17, W / 2 + 1.3],
        col,
        r: 0.01,
      })),
    ]),
  );
  const signs = cities.map((c, i) => {
    const t = kit.letters(c, bay - 0.4, 0.6, { folds: false, col: inner[i], stencil: false, pad: 0.94 });
    t.position.set((i - 1.5) * bay, H - 0.35, W / 2 + 0.145);
    group.add(t);
    const s = kit.model(SKYLINE[i], [(i - 1.5) * bay, 0.2, -1.35]);
    s.scale.set(1.12, 1.2, 1);
    group.add(s);
    return s;
  });
  // members at the party
  const guests = cities.flatMap((_, i) =>
    [0, 1, 2, 3].map((k) => {
      const m = kit.model(
        kit.personParts(
          [C.yellow, C.white, C.teal, C.orange][(i + k) % 4],
          [0, 0, 0],
          ["#b9774a", "#8d5a3a", "#d9a37c"][(i + k * 2) % 3],
        ),
      );
      m.position.set((i - 1.5) * bay + (k - 1.5) * 0.66, 0.2, 0.25 + (k % 2) * 0.72);
      group.add(m);
      return m;
    }),
  );
  // the phone wall on the roof
  const wall = new THREE.Group();
  wall.position.set(0, H, -0.2);
  group.add(wall);
  const phones = Array.from({ length: PHONES }, (_, i) => {
    const g = new THREE.Group();
    g.add(
      kit.model([
        { box: [1.86, 3.36, 0.24], col: C.navy, r: 0.17 },
        { box: [0.5, 0.07, 0.02], at: [0, 1.52, 0.128], col: "#ffffff", r: 0.01 },
      ]),
    );
    const s = appScreen(kit, i);
    s.position.z = 0.127;
    g.add(s);
    g.position.set((i - 2.5) * 2.16, 1.85, 0);
    wall.add(g);
    return { g, s };
  });
  wall.add(kit.model([{ box: [L - 0.3, 0.24, 1.1], at: [0, 0.12, 0], col: C.white, r: 0.06 }]));
  const ticket = kit.model([
    { box: [1.1, 0.62, 0.08], col: C.yellow, r: 0.04 },
    { box: [0.2, 0.4, 0.1], at: [0.33, 0, 0], col: C.navy, r: 0.02 },
  ]);
  const walker = kit.model(kit.personParts(C.white));
  walker.scale.setScalar(1.25);
  group.add(ticket, walker);
  const labels = ROLE_FLOW.akin.map((s, i) => kit.label(s.name, [(i - 2.5) * 2.16, H + 3.75, 0]));
  let city = 1;
  const book = (i: number) => {
    city = i;
    replay();
  };
  return {
    group,
    view: {
      at: [0, 4.3, 0.6],
      az: -0.27,
      el: 0.13,
      w: 14.6,
      h: 11,
      phone: { w: 13.6, h: 9.4, az: -0.12, at: [0, 4, 0.6] },
    },
    steps: TURN.slice(0, PHONES),
    dur: 8.4,
    labels,
    run: (c) => (city = c ?? (city + 1) % 4),
    update({ u, time, dt, reduced }) {
      const x = (city - 1.5) * bay;
      phones.forEach((p, i) => {
        const on = ease(u, TURN[i] - 0.1, TURN[i] + 0.25),
          off = ease(u, TURN[i + 1], TURN[i + 1] + 0.3);
        const lit = on * (1 - off);
        p.g.position.z = lit * 0.9;
        p.g.position.y = 1.85 + lit * 0.16;
        p.g.rotation.z = i === 4 && lit > 0 && !reduced ? Math.sin(u * 34) * 0.035 * lit : 0;
        (p.s.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.22 + lit * 0.38;
      });
      // the ticket leaves the phone and joins the guest at the city's door
      const t = ease(u, 3.9, 5.1),
        px = 0.5 * 2.16;
      ticket.visible = u > 3.85;
      ticket.position.set(
        lerp(px, x + 0.62, t),
        lerp(H + 2, 1.35, t) + Math.sin(t * Math.PI) * 1,
        lerp(1.2, 4.2, t),
      );
      ticket.rotation.set(0, t * Math.PI * 2, 0);
      const inside = ease(u, 5.2, 6.4);
      walker.position.set(
        lerp(-9, x, ease(u, 0.4, 4.6)),
        0.16 + Math.abs(Math.sin(u * 9)) * 0.12 * (u < 4.6 ? 1 : 1 - inside),
        lerp(4.3, 1.9, inside),
      );
      ticket.position.z -= inside * 2.3;
      const party = ease(u, 6, 6.6);
      guests.forEach((g, i) => {
        const here = Math.floor(i / 4) === city;
        g.position.y = 0.2 + (here ? party : 0.12) * Math.abs(Math.sin(time * 6 + i * 1.3)) * 0.42;
      });
      signs.forEach((s, i) => {
        const k = damp(s.scale.y, i === city && u > 5.4 ? 1.42 : 1.12, 8, dt);
        s.scale.set(k, k, 1);
      });
    },
    hits: cities.map((_, i) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(bay, H, W + 2.6), new THREE.MeshBasicMaterial());
      mesh.position.set((i - 1.5) * bay, H / 2, 1);
      mesh.material.visible = false;
      group.add(mesh);
      return {
        mesh,
        tap: () => {
          sound.tone(520 + i * 60, { dur: 0.14, gain: 0.15 });
          book(i);
        },
      };
    }),
  };
};

/* --------------------------------------------------------------- Tradyon --- */
export const buildTradyon: Build = ({ kit, replay }) => {
  const group = new THREE.Group();
  const nx = 18,
    nz = 9,
    n = nx * nz,
    s = 0.62,
    X = (i: number) => ((i % nx) - (nx - 1) / 2) * s,
    Zc = (i: number) => (Math.floor(i / nx) - (nz - 1) / 2) * s + 1.6;
  group.add(
    kit.container({ L: 12.6, H: 1.6, W: 7, col: C.cobalt, open: "t", floor: "#dbe7ff" }, [0, 0, 1.6]),
    kit.model([{ box: [12, 0.1, 6.4], at: [0, 0.4, 1.6], col: "#0f3a91", r: 0.02 }]),
  );
  // the answer: a chat reply standing behind the hold
  const reply = kit.model([
    { box: [9.6, 5.2, 0.34], at: [0, 0, 0], col: "#ffffff", r: 0.17 },
    { box: [0.9, 0.9, 0.3], at: [-3.4, -2.6, 0], rot: [0, 0, Math.PI / 4], col: "#ffffff", r: 0.05 },
    { box: [5.4, 0.26, 0.04], at: [-1.5, 2.02, 0.18], col: "#b9c6d2", r: 0.02 },
    { box: [3.6, 0.26, 0.04], at: [-2.4, 1.6, 0.18], col: "#d5dde4", r: 0.02 },
    { box: [8.4, 0.08, 0.5], at: [0, -1.98, 0.3], col: C.navy, r: 0.03 },
  ]);
  reply.position.set(0.6, 4.4, -4);
  const ask = kit.model([
    { box: [4.2, 1.5, 0.34], col: C.yellow, r: 0.17 },
    { box: [0.6, 0.6, 0.3], at: [1.3, -0.75, 0], rot: [0, 0, Math.PI / 4], col: C.yellow, r: 0.04 },
  ]);
  const askText = kit.letters("How is trade moving?", 3.8, 0.9, {
    folds: false,
    stencil: false,
    col: C.navy,
    pad: 0.96,
  });
  askText.position.z = 0.18;
  ask.add(askText);
  const packet = kit.model([{ box: [0.7, 0.44, 0.3], col: C.yellow, r: 0.08 }]);
  group.add(reply, ask, packet);
  // the workflow: three readers on one bridge
  const bridge = kit.model([
    { box: [0.5, 0.36, 7.6], at: [0, 2.5, 1.6], col: C.yellow, r: 0.08 },
    { box: [0.36, 2.5, 0.36], at: [0, 1.3, 5.3], col: C.yellow, r: 0.06 },
    { box: [0.36, 2.5, 0.36], at: [0, 1.3, -2.1], col: C.yellow, r: 0.06 },
    ...[-0.5, 1.6, 3.7].flatMap((z): Part[] => [
      { box: [0.9, 0.56, 1.1], at: [0, 2.2, z], col: C.navy, r: 0.1 },
      { box: [0.62, 0.1, 0.8], at: [0, 1.9, z], col: "#ff5a3c", r: 0.03 },
    ]),
  ]);
  group.add(bridge);
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 1.5, 6),
    new THREE.MeshBasicMaterial({ color: "#ffd84d", transparent: true, opacity: 0.34, depthWrite: false }),
  );
  beam.position.set(0, 1.2, 1.6);
  bridge.add(beam);
  const cube = kit.bake([{ box: [0.52, 0.52, 0.52], col: "#ffffff", r: 0.06 }]);
  const cubes = kit.instanced(
    cube,
    n,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }),
  );
  cubes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
  group.add(cubes);
  // which cubes become the chart: six bars
  const r = rng(24),
    bars = [3, 5, 4, 7, 6, 8].map((h) => Math.min(h, 7)),
    barCol = [C.red, C.orange, C.yellow, C.green, C.teal, C.cobalt].map((c) => new THREE.Color(c));
  const free = Array.from({ length: n }, (_, i) => i).sort(() => r() - 0.5);
  const goal: ({ to: V3; bar: number; k: number } | null)[] = Array(n).fill(null);
  bars.forEach((h, b) => {
    for (let k = 0; k < h; k++)
      goal[free.pop()!] = { to: [0.6 + (b - 2.5) * 1.3, 4.4 - 1.66 + k * 0.54, -3.5], bar: b, k };
  });
  const tone = Array.from({ length: n }, () =>
      new THREE.Color().setHSL(0.55 + r() * 0.05, 0.75, 0.62 + r() * 0.24),
    ),
    found = new THREE.Color(C.yellow),
    col = new THREE.Color(),
    o = new THREE.Object3D(),
    wave = Array.from({ length: n }, () => r());
  const labels = [
    kit.label("Question", [-5, 5.05, 2.6]),
    kit.label("Dify workflow", [0, 2.9, 3.4]),
    kit.label("BigQuery", [1.2, 1.7, 5]),
    kit.label("Answer", [-2.2, 7.1, -4]),
    kit.label("Chart", [4.2, 7.1, -4]),
  ];
  return {
    group,
    view: { at: [-0.5, 2.9, 0], az: 0.24, el: 0.42, w: 15.2, h: 12.4, phone: { w: 13.4, h: 12.8, az: 0.14 } },
    late: [0, 1, 3, 4],
    steps: [0.3, 1.5, 2.6, 4.4, 5.2],
    dur: 7.8,
    labels,
    update({ u, time, reduced }) {
      const a = spring(u, 0.2, 0.9),
        fly = ease(u, 1, 1.7);
      // the question stays in view, like the first line of a chat; a copy of it goes to the workflow
      ask.position.set(-5, 4.1, 2.6);
      ask.scale.setScalar(u < 0.2 ? 0.001 : a);
      packet.visible = u > 1 && u < 1.8;
      packet.position.set(
        lerp(-4.6, -5.4, fly),
        lerp(4, 2.8, fly) + Math.sin(fly * Math.PI) * 0.5,
        lerp(3, 1.6, fly),
      );
      packet.rotation.y = fly * 3;
      const go = ease(u, 1.5, 2.2),
        scan = ease(u, 2.2, 4.2),
        bx = lerp(-5.5, lerp(-5.6, 5.2, scan), go);
      bridge.position.x = bx;
      labels[1].position.set(bx, 3, lerp(-2, 3.4, scan));
      beam.visible = u > 2.1 && u < 4.3;
      const open = ease(u, 4, 4.7);
      reply.scale.set(0.55 + open * 0.45, 0.55 + open * 0.45, 1);
      reply.position.y = 2.2 + open * 2.2;
      for (let i = 0; i < n; i++) {
        const x = X(i),
          z = Zc(i),
          g = goal[i],
          near = Math.exp(-((x - bx) ** 2) * 3) * (u > 2 && u < 4.4 ? 1 : 0);
        let y = 0.74 + (reduced ? 0 : Math.sin(time * 1.4 + x + z) * 0.03) + near * 0.24 + wave[i] * 0.12;
        col.copy(tone[i]);
        o.rotation.set(0, 0, 0);
        if (g) {
          const hit = ease(u, 2.2 + ((x + 5.6) / 11.5) * 2, 2.5 + ((x + 5.6) / 11.5) * 2),
            t0 = 4.7 + g.bar * 0.17 + g.k * 0.12,
            f = ease(u, t0, t0 + 0.9);
          y += hit * 0.7;
          col.lerp(found, hit);
          col.lerp(barCol[g.bar], f);
          o.position.set(
            lerp(x, g.to[0], f),
            lerp(y, g.to[1], f) + Math.sin(f * Math.PI) * 2,
            lerp(z, g.to[2], f),
          );
          o.rotation.y = f * Math.PI;
        } else o.position.set(x, y, z);
        o.updateMatrix();
        cubes.setMatrixAt(i, o.matrix);
        cubes.setColorAt(i, col);
      }
      cubes.instanceMatrix.needsUpdate = true;
      cubes.instanceColor!.needsUpdate = true;
    },
    hits: [{ mesh: group, tap: () => replay() }],
  };
};

/* ---------------------------------------------------------------- Delivo --- */
const LANES = [
  { name: "Bluedart", col: C.cobalt, z: -3.6 },
  { name: "Bombino Exp", col: C.red, z: 0 },
  { name: "Partner", col: C.yellow, z: 3.6 },
];
function boxTruck(kit: Kit, name: string, col: string) {
  const g = new THREE.Group();
  g.add(
    kit.model([
      { box: [3.3, 2, 1.86], at: [-0.7, 1.62, 0], col: C.white, r: 0.07 },
      { box: [3.32, 0.3, 1.9], at: [-0.7, 0.76, 0], col, r: 0.04 },
      { box: [1.3, 1.5, 1.8], at: [1.72, 1.26, 0], col, r: 0.18 },
      { box: [0.5, 0.66, 1.5], at: [2.2, 1.62, 0], rot: [0, 0, 0.12], col: "#24506e", r: 0.06 },
      { box: [0.7, 0.5, 1.83], at: [1.9, 1.58, 0], col: "#24506e", r: 0.05 },
      { box: [4.9, 0.24, 1.5], at: [0, 0.5, 0], col: C.dark },
      ...[-0.6, 0.6].map((z): Part => ({
        box: [0.06, 0.18, 0.32],
        at: [2.37, 0.86, z],
        col: "#fff6cf",
        r: 0.02,
      })),
      ...[-1.5, 1.6].flatMap((x) =>
        [-0.82, 0.82].map((z): Part => ({
          cyl: [0.4, 0.4, 0.3],
          at: [x, 0.4, z],
          rot: [Math.PI / 2, 0, 0],
          col: "#101a24",
        })),
      ),
    ]),
  );
  const t = kit.letters(name, 3, 0.9, { folds: false, stencil: false, col: col === C.yellow ? C.navy : col });
  t.position.set(-0.7, 1.75, 0.945);
  g.add(t);
  const top = kit.letters(name, 3, 1.1, {
    folds: false,
    stencil: false,
    col: col === C.yellow ? C.navy : col,
  });
  top.rotation.x = -Math.PI / 2;
  top.position.set(-0.7, 2.64, 0);
  g.add(top);
  return g;
}
export const buildDelivo: Build = ({ kit, replay }) => {
  const group = new THREE.Group();
  const road: Part[] = [
    { box: [18, 0.04, 11.6], at: [0, 0.02, 0], col: "#5b6b7b", r: 0.01 },
    ...[-1.8, 1.8].flatMap((z) =>
      Array.from({ length: 9 }, (_, i): Part => ({
        box: [1.1, 0.02, 0.14],
        at: [-8 + i * 2, 0.05, z],
        col: "#ffffff",
        r: 0.005,
      })),
    ),
  ];
  group.add(kit.model(road));
  // orders arrive on a belt from the API hatch
  group.add(
    kit.model([
      ...kit.containerParts({ L: 2.6, H: 3, W: 2.8, col: C.teal, open: "r" }).map((p) => ({ ...p })),
      { box: [0.1, 1.9, 1.9], at: [0.4, 1.4, 0], col: C.navy },
    ]),
  );
  group.children[1].position.set(-8.2, 0, 0);
  const api = kit.letters("REST API", 2.2, 0.8, { folds: false });
  api.position.set(-8.2, 2.1, 1.44);
  group.add(api);
  const belt = kit.model([
    { box: [0.9, 0.34, 9.2], at: [-6.2, 0.4, 0], col: C.dark, r: 0.08 },
    { box: [0.7, 0.04, 9], at: [-6.2, 0.59, 0], col: C.orange, r: 0.02 },
  ]);
  group.add(belt);
  const trucks = LANES.map((l) => {
    const t = boxTruck(kit, l.name, l.col);
    t.position.set(-2.4, 0.04, l.z);
    group.add(t);
    return t;
  });
  // customs: one gate over all lanes, a barrier for each
  group.add(
    kit.model([
      ...[-5.5, -1.8, 1.8, 5.5].map((z): Part => ({
        box: [0.5, 3.7, 0.5],
        at: [3, 1.85, z],
        col: C.green,
        r: 0.06,
      })),
      { box: [1.1, 0.9, 11.7], at: [3, 3.9, 0], col: C.green, r: 0.1 },
    ]),
  );
  const customs = kit.letters("COMPLIANCE", 8, 0.86, { folds: false });
  customs.rotation.y = -Math.PI / 2;
  customs.position.set(2.43, 3.9, 0);
  group.add(customs);
  const customsTop = kit.letters("COMPLIANCE", 9, 0.8, { folds: false });
  customsTop.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
  customsTop.position.set(3, 4.36, 0);
  group.add(customsTop);
  const barriers = LANES.map((l) => {
    const b = new THREE.Group();
    b.add(
      kit.model(
        Array.from({ length: 6 }, (_, i): Part => ({
          box: [0.14, 0.2, 0.46],
          at: [0, 0, 0.3 + i * 0.46],
          col: i % 2 ? "#ffffff" : C.red,
          r: 0.02,
        })),
      ),
    );
    b.position.set(2.7, 1.3, l.z - 1.5);
    group.add(b);
    return b;
  });
  // the tracking board
  const state = { p: 0, lane: 1 };
  const board = kit.screen(7.4, 3.8, 900, (g, w, h) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = C.navy;
    g.fillRect(0, 0, w, 92);
    g.fillStyle = "#ffffff";
    g.font = kit.font(54, false, 700);
    g.textAlign = "left";
    g.fillText("Dashboard", 34, 65);
    LANES.forEach((l, i) => {
      const y = 160 + i * 104,
        here = i === state.lane,
        p = here ? state.p : 0;
      g.fillStyle = C.navy;
      g.font = kit.font(38, false, 650);
      g.fillText(l.name, 34, y + 14);
      g.fillStyle = "#dfe5ea";
      g.beginPath();
      g.roundRect(290, y - 14, 560, 28, 6);
      g.fill();
      g.fillStyle = l.col;
      g.beginPath();
      g.roundRect(290, y - 14, 40 + 520 * p, 28, 6);
      g.fill();
      if (here) {
        g.fillStyle = C.navy;
        g.fillRect(290 + 500 * p, y - 28, 52, 52);
        g.fillStyle = C.orange;
        g.fillRect(296 + 500 * p, y - 22, 40, 40);
      }
    });
  });
  board.position.set(2.8, 5.9, -7);
  board.rotation.y = -0.06;
  group.add(
    board,
    kit.model([
      { box: [7.8, 4.2, 0.3], at: [2.8, 5.9, -7.2], rot: [0, -0.06, 0], col: C.navy, r: 0.1 },
      { box: [0.36, 4.4, 0.36], at: [0.3, 2, -7.3], col: C.navy },
      { box: [0.36, 4.4, 0.36], at: [5.3, 2, -7.3], col: C.navy },
    ]),
  );
  const parcel = kit.model([
    { box: [0.86, 0.72, 0.86], col: "#d99a55", r: 0.05 },
    { box: [0.2, 0.74, 0.88], col: C.white, r: 0.01 },
  ]);
  const spare = [-2.6, 2.4, 3.7].map((z) => {
    const m = kit.model([{ box: [0.7, 0.6, 0.7], at: [-6.2, 0.9, z], col: "#d99a55", r: 0.05 }]);
    group.add(m);
    return m;
  });
  group.add(parcel);
  const labels = [
    kit.label("Order", [-7.6, 3.2, 0]),
    kit.label("Carrier", [-2.4, 3, 0]),
    kit.label("Compliance", [3, 4.6, 5.2]),
    kit.label("Track", [6.6, 3, 0]),
    kit.label("Dashboard", [2.8, 8.1, -7]),
  ];
  let lane = 1,
    drawn = -1;
  const send = (i: number) => {
    lane = i;
    drawn = -1;
    replay();
  };
  return {
    group,
    view: {
      at: [0.7, 2.2, -0.6],
      az: 0.5,
      el: 0.56,
      w: 18,
      h: 14.4,
      phone: { w: 18, h: 15.4, at: [0.7, 2.6, -0.6] },
    },
    late: [3],
    steps: [0.3, 2, 3.6, 4.8, 6.4],
    dur: 7.6,
    labels,
    run: (c) => {
      lane = c ?? (lane + 1) % 3;
      drawn = -1;
    },
    update({ u, dt, time }) {
      const z = LANES[lane].z;
      // hatch, belt, into the truck
      const a = ease(u, 0.3, 0.9),
        b = ease(u, 0.9, 1.7),
        c = ease(u, 1.8, 2.5);
      parcel.visible = u < 2.5;
      parcel.position.set(
        lerp(-8, -6.2, a) + c * 1.6,
        0.98 + Math.sin(a * Math.PI) * 0.6 + c * 0.4 + Math.sin(c * Math.PI) * 0.7,
        b * z,
      );
      const go = ease(u, 2.7, 3.9),
        on = ease(u, 4.5, 6.4);
      trucks.forEach((t, i) => {
        const me = i === lane,
          x = me ? -2.4 + go * 2.6 + on * 6.6 : -2.4;
        t.position.x = x;
        t.position.y =
          0.04 + (me && (go < 1 || (on > 0 && on < 1)) && u > 2.7 ? Math.abs(Math.sin(time * 18)) * 0.03 : 0);
        t.rotation.z = me ? (c > 0 && c < 1 ? -0.03 * Math.sin(c * Math.PI) : 0) : 0;
      });
      barriers.forEach((br, i) => {
        const open = i === lane ? ease(u, 4, 4.6) * (1 - ease(u, 7, 7.5)) : 0;
        br.rotation.x = damp(br.rotation.x, -open * 1.35, 12, dt);
      });
      spare.forEach((s, i) => (s.visible = i !== lane));
      labels[0].position.x = parcel.visible ? parcel.position.x : -7.6;
      labels[0].position.z = parcel.visible ? parcel.position.z : 0;
      labels[0].position.y = parcel.visible ? 1.7 : 3.2;
      labels[1].position.set(-2.4, 3, z);
      labels[3].position.set(Math.max(4.6, trucks[lane].position.x), 3, z);
      const p = go * 0.45 + on * 0.55;
      if (Math.abs(p - drawn) > 0.012) {
        drawn = state.p = p;
        state.lane = lane;
        board.redraw();
      }
    },
    hits: trucks.map((mesh, i) => ({ mesh, tap: () => send(i) })),
  };
};
