/* The five projects. All stand in the sea; each acts out its PROJECT_FLOW from _shared/story.ts. */
import * as THREE from "three";
import { project } from "../../_shared/content";
import { PROJECT_FLOW } from "../../_shared/story";
import { rng } from "../../_shared/kit";
import { Build, Crowd, board, face, hop, pawn, pop, seg } from "./lib";
import {
  CORAL,
  CREAM,
  GOLD,
  INK,
  ROSE,
  group,
  toEye,
  waves,
  type Ctx,
  type Pal,
  type Station,
} from "./station";

type Draw = (q: CanvasRenderingContext2D, w: number, h: number) => void;
const fill = (q: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) => {
  q.fillStyle = c;
  q.fillRect(x, y, w, h);
};
/** A quay that rises out of the water, with foam round its foot. */
const quay = (b: Build, w: number, d: number, c: string, top: string) =>
  b
    .box(0, -1.05, 0, w + 0.7, 0.06, d + 0.7, "#e2f6f2")
    .box(0, -1.4, 0, w, 1.4, d, c)
    .box(0, 0, 0, w + 0.24, 0.16, d + 0.24, top);

/* 7. Field Ops: the old hall stays exactly as it is. One bridge joins it to the new tower. */
export function fieldOps(c: Pal, k: Ctx): Station {
  const b = new Build(),
    names = PROJECT_FLOW.fieldops.map((s) => s.name),
    old = "#cbb596",
    dark = "#8d7458";
  quay(b, 13.6, 12.4, c.a, c.b);
  waves(b, rng(7), 9.6, 12.4, -1.03, "#8fd0cb", 34);
  // the old hall: worn stone, six columns, filing drawers between them, a heavy pediment
  const hx = -2.8,
    hz = -3;
  b.box(hx, 0.16, hz + 0.3, 8, 0.3, 6, "#b9a282").box(hx, 0.46, hz + 0.1, 7.6, 0.3, 5.5, "#c4ad8c");
  b.box(hx, 0.76, hz - 0.3, 7, 3.4, 4.2, dark).box(hx, 4.16, hz, 7.7, 0.6, 5.3, old);
  for (let i = 0; i < 6; i++)
    b.cyl(hx - 3.25 + i * 1.3, 0.76, hz + 2.3, 0.27, 3.4, "#ded0b4", 0.22, 14).box(
      hx - 3.25 + i * 1.3,
      3.95,
      hz + 2.3,
      0.62,
      0.22,
      0.62,
      "#ded0b4",
    );
  const gable = new THREE.Shape([
    new THREE.Vector2(-4, 0),
    new THREE.Vector2(4, 0),
    new THREE.Vector2(0, 1.9),
  ]);
  b.at(
    new THREE.ExtrudeGeometry(gable, { depth: 5.5, bevelEnabled: false }).translate(0, 0, -2.75),
    hx,
    4.76,
    hz,
    "#b0694f",
  );
  const inner = new THREE.Shape([
    new THREE.Vector2(-3.2, 0.2),
    new THREE.Vector2(3.2, 0.2),
    new THREE.Vector2(0, 1.65),
  ]);
  b.at(new THREE.ShapeGeometry(inner), hx, 4.76, hz + 2.77, "#e0d2b6");
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++)
      b.box(hx - 2.6 + i * 1.3, 0.92 + j * 1.06, hz + 1.84, 1, 0.94, 0.08, "#a98f6d").box(
        hx - 2.6 + i * 1.3,
        1.36 + j * 1.06,
        hz + 1.92,
        0.34,
        0.09,
        0.08,
        "#e9dcc0",
      );
  // the new tower
  const tx = 4.9,
    tz = -3;
  b.box(tx, 0.16, tz, 2.9, 10.6, 2.9, "#fffaf0").box(tx, 10.76, tz, 3.2, 0.3, 3.2, CORAL);
  for (let i = 0; i < 4; i++) b.box(tx, 11.06, tz, 0.09, 1.3, 0.09, INK);
  // what the company moves: crates on pallets and a delivery van
  const crate = ["#e9b26a", CORAL, "#f3cf7a", "#4f9f98"];
  for (let i = 0; i < 9; i++)
    b.soft(
      3.1 + (i % 3) * 0.86,
      0.34 + Math.floor(i / 6) * 0.8,
      1.4 + (Math.floor(i / 3) % 2) * 0.86,
      0.8,
      0.78,
      0.8,
      crate[(i * 3) % 4],
      0.05,
    );
  b.box(3.96, 0.16, 1.83, 2.9, 0.16, 2, dark);
  b.soft(4.2, 0.5, 4.6, 2.9, 1.7, 1.5, "#fffaf0", 0.08)
    .soft(2.3, 0.5, 4.6, 1.1, 1.15, 1.45, CORAL, 0.1)
    .box(1.98, 1.05, 5.33, 0.5, 0.42, 0.04, INK)
    .box(4.2, 1.1, 5.36, 1.9, 0.5, 0.03, "#4f9f98");
  for (const x of [2.4, 5])
    b.at(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 20).rotateX(Math.PI / 2), x, 0.5, 5.32, INK);
  // the agent's pavilion
  b.cyl(0.6, 0.16, 4, 1.5, 0.3, "#fffaf0", 1.5, 32).cyl(0.6, 0.46, 4, 1.2, 0.24, "#8f7fd0", 1.2, 32);
  b.box(-3.4, 0.16, 4, 5, 0.04, 0.9, "#f4e6c8");
  const g = group(b.mesh(k.mat));
  const web = face(2.5, 3.2, (q, w, h) => {
      fill(q, "#dfeef2", 0, 0, w, h);
      fill(q, CORAL, 0, 0, w, h * 0.12);
      for (let i = 0; i < 4; i++)
        fill(q, INK, w * 0.08, h * (0.2 + i * 0.08), w * [0.7, 0.5, 0.62, 0.4][i], h * 0.035);
      [0.5, 0.75, 0.6, 0.95].forEach((v, i) =>
        fill(
          q,
          ["#4f9f98", GOLD, ROSE, CORAL][i],
          w * (0.1 + i * 0.21),
          h * (0.94 - v * 0.36),
          w * 0.16,
          h * v * 0.36,
        ),
      );
    }),
    app = face(1.7, 3.2, (q, w, h) => {
      q.fillStyle = INK;
      q.beginPath();
      q.roundRect(0, 0, w, h, 26);
      q.fill();
      fill(q, "#fffaf0", w * 0.07, h * 0.05, w * 0.86, h * 0.9);
      fill(q, "#4f9f98", w * 0.07, h * 0.05, w * 0.86, h * 0.16);
      for (let i = 0; i < 4; i++)
        fill(q, i % 2 ? "#e6efe9" : "#f8e3b4", w * 0.14, h * (0.27 + i * 0.165), w * 0.72, h * 0.13);
    });
  web.position.set(tx, 8.4, tz + 1.47);
  app.position.set(tx + 1.47, 8.4, tz);
  app.rotation.y = Math.PI / 2;
  g.add(web, app);
  // new rows light up on both screens
  const news = [web, app].map((m, i) => {
    const o = new THREE.Mesh(
      new THREE.PlaneGeometry(i ? 1.4 : 2.1, 0.42),
      new THREE.MeshBasicMaterial({ color: "#2f8a6e" }),
    );
    o.position.set(0, i ? 0.72 : -0.02, 0.02);
    m.add(o);
    return o;
  });
  const bridge = group(
    new Build()
      .box(0, 0, 0, 3.3, 0.4, 1.5, CORAL)
      .box(0, 0.4, 0.66, 3.3, 0.4, 0.16, "#fffaf0")
      .box(0, 0.4, -0.66, 3.3, 0.4, 0.16, "#fffaf0")
      .mesh(k.mat),
  );
  g.add(bridge);
  const msg = board(k.mat, 2.3, 1.7, 0.3, "#2fae6b", (q, w, h) => {
    fill(q, "#ddf5e2", 0, 0, w, h);
    for (let i = 0; i < 3; i++)
      fill(q, "#2fae6b", w * 0.08, h * (0.16 + i * 0.26), w * [0.8, 0.6, 0.7][i], h * 0.13);
  });
  // the agent: a four-pointed star
  const star = new THREE.Shape();
  star.moveTo(0, 1);
  for (const [x, y] of [
    [1, 0],
    [0, -1],
    [-1, 0],
    [0, 1],
  ])
    star.quadraticCurveTo(0, 0, x, y);
  const agent = group(
    new Build()
      .add(
        new THREE.ExtrudeGeometry(star, {
          depth: 0.22,
          bevelEnabled: true,
          bevelSize: 0.05,
          bevelThickness: 0.05,
          bevelSegments: 1,
        }).scale(0.95, 0.95, 1),
        "#6d5bd0",
      )
      .mesh(k.mat),
  );
  const slip = new Build()
    .soft(0, 0, 0, 0.8, 0.12, 1.05, "#fffaf0", 0.04)
    .box(0, 0.12, -0.25, 0.5, 0.02, 0.1, INK)
    .box(0, 0.12, 0, 0.5, 0.02, 0.1, INK)
    .box(0, 0.12, 0.25, 0.3, 0.02, 0.1, ROSE)
    .mesh(k.mat);
  const drawer = new Build()
    .box(0, 0, 0, 1, 0.94, 1.3, "#a98f6d")
    .box(0, 0.44, 0.68, 0.34, 0.09, 0.08, "#e9dcc0")
    .box(0, 0.94, 0, 0.8, 0.02, 1.1, "#fffaf0")
    .mesh(k.mat);
  g.add(msg, agent, slip, drawer);
  const M = [0, 0.18, 0.42, 0.62, 0.78],
    by = 2.2;
  return {
    g,
    dur: 8,
    marks: M,
    part: bridge,
    grip: { on: bridge, at: [0, 0.6, 0.8] },
    labels: [
      { text: names[0], at: [0, 1.9, 0], on: msg, step: 0 },
      { text: names[1], at: [0.9, 3.4, 3.7], step: 1 },
      { text: names[2], at: [0, 1.1, 0], on: bridge, step: 2 },
      { text: names[3], at: [hx, 6.8, hz], step: 3 },
      { text: names[4], at: [tx, 12.3, tz], step: 4 },
    ],
    path: [
      [-5.6, 0.2, 5.2],
      [-1.2, 0.2, 5.2],
      [-0.8, 0.2, 1.4],
      [1.8, 0.2, 1.2],
    ],
    play: (p, t) => {
      toEye(msg, -5.6 + seg(p, 0.03, 0.17) * 1.9, 0.5 + Math.sin(t * 1.5) * 0.06 + hop(p, 0, 0.05) * 0.6, 4);
      agent.position.set(0.6, 2.2 + Math.sin(t * 1.3) * 0.1, 4);
      agent.rotation.y = Math.PI / 4 + seg(p, M[1], M[2]) * Math.PI * 4;
      agent.scale.setScalar(1 + hop(p, M[1], M[2]) * 0.25);
      // the bridge slides out of the tower and touches the hall
      const join = seg(p, 0.3, 0.44);
      bridge.position.set(2.2 + (1 - join) * 2.3, by, -1.9);
      const a = seg(p, 0.42, 0.5),
        d = seg(p, 0.5, 0.58),
        inn = seg(p, 0.6, 0.66);
      slip.position.set(
        0.6 + a * 1.4 - d * 2.2 - inn * 0,
        2 + a * 1 + hop(p, 0.42, 0.5) * 1.4 - inn * 0.6 - d * 0.1,
        4 - a * 5.7 + d * 0.9,
      );
      slip.scale.setScalar(p < 0.4 || inn >= 1 ? 1e-3 : 1);
      drawer.position.set(hx + 2.6, 0.92 + 1.06, hz + 1.3 + (seg(p, 0.5, 0.57) - seg(p, 0.67, 0.74)) * 1.15);
      news.forEach(
        (m, i) =>
          (m.scale.x = Math.max(0.01, p < M[4] ? 0.01 : pop(p, M[4] + i * 0.05, M[4] + i * 0.05 + 0.1))),
      );
    },
  };
}

/* 8. EHR: a sealed gate. Its pattern is watched, worked out in blocks, turned into a key, and the gate opens. */
export function ehr(c: Pal, k: Ctx): Station {
  const b = new Build(),
    names = PROJECT_FLOW.ehr.map((s) => s.name),
    bits = [1, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0, 0, 0, 1, 1, 0];
  quay(b, 13, 12.6, c.a, c.b);
  waves(b, rng(8), 9.4, 12.4, -1.03, "#a9cdf0", 34);
  const wz = -3.6;
  // the wall, with a medical cross over the gate
  for (const s of [-1, 1])
    b.box(s * 4.25, 0.16, wz, 3.9, 6.4, 2.4, "#fffaf0").box(s * 4.25, 6.56, wz, 4.1, 0.3, 2.7, "#c4daf0");
  b.box(0, 5, wz, 4.8, 3.4, 2.4, "#fffaf0").box(0, 8.4, wz, 5, 0.3, 2.7, "#c4daf0");
  b.box(0, 6.1, wz + 1.22, 0.62, 1.9, 0.16, ROSE).box(0, 6.74, wz + 1.22, 1.9, 0.62, 0.16, ROSE);
  for (const s of [-1, 1])
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 3; j++)
        b.box(
          s * (3.5 + i * 1.5),
          1.1 + j * 1.8,
          wz + 1.22,
          0.8,
          1.1,
          0.06,
          (i + j) % 3 ? "#7ba7d9" : "#ffe39a",
        );
  b.box(0, 0.16, wz + 0.6, 4.7, 4.9, 0.4, "#ffe7a8");
  b.box(0, 0.16, 2.9, 4.7, 0.28, 4.7, "#8fb7e4");
  const g = group(b.mesh(k.mat));
  // the gate: two leaves with a pattern of raised squares
  const leaf = (s: number) => {
    const l = new Build().box(0, 0, 0, 2.36, 4.84, 0.5, "#2f5597");
    for (let i = 0; i < 16; i++) {
      const col = i % 4;
      if (col < 2 !== s < 0) continue;
      l.box(
        -1.77 + col * 1.18 - s * 1.18,
        0.35 + Math.floor(i / 4) * 1.08,
        0.25,
        0.94,
        0.92,
        bits[i] ? 0.34 : 0.05,
        bits[i] ? GOLD : "#4a72b8",
      );
    }
    const m = group(l.mesh(k.mat));
    g.add(m);
    return m;
  };
  const L = leaf(-1),
    R = leaf(1);
  // sixteen blocks on the floor that find the same pattern, then stand up as a key
  const key = group(),
    blocks = bits.map((v, i) => {
      const m = new Build().soft(0, 0, 0, 1, 1, 1, v ? GOLD : "#e9f1fa", 0.06).mesh(k.mat);
      m.position.set(-1.77 + (i % 4) * 1.18, 0, 1.77 - Math.floor(i / 4) * 1.18);
      key.add(m);
      return m;
    }),
    frame = new Build().box(0, -0.2, 0, 4.9, 0.2, 4.9, "#e58a3a").mesh(k.mat);
  key.add(frame);
  g.add(key);
  // requests that fly from the gate to the floor
  const req = new Crowd(new Build().soft(0, 0, 0, 0.5, 0.16, 0.5, "#ffffff", 0.05), k.mat, 16);
  bits.forEach((v, i) => req.color(i, v ? GOLD : "#a9cdf0"));
  g.add(req.mesh);
  const patient = board(k.mat, 2.7, 1.9, 0.24, "#2f5597", (q, w, h) => {
      fill(q, "#fffaf0", 0, 0, w, h);
      q.fillStyle = "#7ba7d9";
      q.beginPath();
      q.arc(w * 0.2, h * 0.36, h * 0.17, 0, 7);
      q.fill();
      q.beginPath();
      q.arc(w * 0.2, h * 0.86, h * 0.3, Math.PI, 0);
      q.fill();
      q.fillStyle = INK;
      q.font = `800 ${h * 0.19}px ${k.text}`;
      q.fillText("Patient", w * 0.42, h * 0.3);
      for (let i = 0; i < 3; i++)
        fill(q, "#c4daf0", w * 0.42, h * (0.42 + i * 0.17), w * [0.5, 0.36, 0.44][i], h * 0.09);
    }),
    cal = board(k.mat, 2.7, 2.5, 0.24, ROSE, (q, w, h) => {
      fill(q, "#fffaf0", 0, 0, w, h);
      fill(q, ROSE, 0, 0, w, h * 0.2);
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++)
          fill(q, "#f3dfe2", w * (0.05 + i * 0.185), h * (0.26 + j * 0.18), w * 0.155, h * 0.145);
    }),
    day = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.36),
      new THREE.MeshBasicMaterial({ color: "#2f8a6e" }),
    );
  day.position.set(0.23, 1.13, 0.15);
  cal.add(day);
  g.add(patient, cal);
  const M = [0, 0.22, 0.42, 0.68, 0.82];
  return {
    g,
    dur: 9,
    marks: M,
    part: key,
    grip: { on: key, at: [0, 0.9, 1.9] },
    labels: [
      { text: names[0], at: [0, 5.2, wz + 1.3], step: 0, only: true },
      { text: names[1], at: [-2.2, 1.5, 4.4], step: 1, only: true },
      { text: names[2], at: [0, 1.6, 0], on: key, step: 2, only: true },
      { text: names[3], at: [0, 2.1, 0], on: patient, step: 3 },
      { text: names[4], at: [0, 2.7, 0], on: cal, step: 4 },
      { text: "eClinicalWorks", at: [0, 8.8, wz] },
    ],
    path: [
      [-5.6, 0.16, 5.6],
      [3.6, 0.16, 5.6],
      [4.6, 0.16, 1],
      [3, 0.16, -1.2],
    ],
    play: (p, t) => {
      const open = seg(p, 0.6, 0.7),
        stand = seg(p, 0.42, 0.5),
        slide = seg(p, 0.5, 0.6),
        back = seg(p, 0.64, 0.74);
      L.position.set(-1.18 - open * 1.75, 0.18, wz + 1.5);
      R.position.set(1.18 + open * 1.75, 0.18, wz + 1.5);
      for (let i = 0; i < 16; i++) {
        const a = 0.02 + i * 0.012,
          f = seg(p, a, a + 0.09),
          x = -1.77 + (i % 4) * 1.18,
          y = 0.8 + Math.floor(i / 4) * 1.08,
          z = 4.67 - Math.floor(i / 4) * 1.18;
        req.set(
          i,
          x,
          y + (1.3 - y) * f + Math.sin(f * Math.PI) * 1.6,
          wz + 1 + (z - wz - 1) * f,
          p > a && f < 1 ? 1 : 0,
        );
        const up = pop(p, a + 0.09, a + 0.17);
        blocks[i].scale.y = 0.12 + (bits[i] ? 0.62 : 0.1) * (p < a + 0.09 ? 0 : up);
      }
      // the pattern lies on the floor, stands up, fits the gate, and lies down again once it has opened
      const s = stand * (1 - back),
        q = slide * (1 - back);
      key.position.set(0, 0.64 + s * 2.1 + Math.sin(back * Math.PI) * 0.6, 2.9 - q * 4.6);
      key.rotation.x = (s * Math.PI) / 2;
      const a = pop(p, M[3], M[3] + 0.1),
        d = pop(p, M[4], M[4] + 0.1);
      toEye(
        patient,
        -4.6 * (p < M[3] ? 0 : Math.min(1, a)),
        0.2 + Math.sin(t * 1.4) * 0.04,
        -1.2 + (p < M[3] ? -2 : 2.6 * a),
      );
      patient.scale.setScalar(p < M[3] ? 1e-3 : Math.max(0.05, a));
      toEye(cal, 4.4, 0.2 + Math.sin(t * 1.4 + 1) * 0.04, 0.4);
      cal.scale.setScalar(p < M[4] ? 1e-3 : Math.max(0.05, d));
      day.visible = p > 0.93;
    },
  };
}

/* 9. Checkout: a shop on a stepped hill. The shelf fills, and every stair is used at once. */
export function checkout(c: Pal, k: Ctx): Station {
  const b = new Build(),
    names = PROJECT_FLOW.ecommerce.map((s) => s.name),
    lanes = 11,
    n = 9,
    rise = 0.52,
    half = (i: number) => 6.3 - i * 0.42; // half the width of step i
  quay(b, 14, 14, c.a, c.b);
  waves(b, rng(9), 10.2, 12.6, -1.03, "#f6b48f", 34);
  for (let i = 0; i < n; i++) {
    const h = half(i),
      y = 0.16 + i * rise;
    b.box(-0.3, y, -0.3, h * 2, rise, h * 2, i % 2 ? "#fbe3c0" : "#fff2d9");
    // coloured lanes run down the two near sides
    for (let l = 0; l < lanes; l++) {
      if (l % 2) continue;
      const at = -0.3 + (l - (lanes - 1) / 2) * 0.62;
      b.box(at, y + 0.005, -0.3 + h - 0.21, 0.58, rise, 0.43, "#f7a582").box(
        -0.3 + h - 0.21,
        y + 0.005,
        at,
        0.43,
        rise,
        0.58,
        "#7cc4b8",
      );
    }
  }
  const top = 0.16 + n * rise;
  // the shop: striped awning, open shelf, a sign
  b.box(-0.9, top, -0.9, 4.2, 3, 4.2, "#fffaf0").box(-0.9, top + 3, -0.9, 4.6, 0.3, 4.6, INK);
  for (let i = 0; i < 8; i++) {
    const q = i % 2 ? "#fffaf0" : ROSE,
      a = -2.74 + i * 0.525;
    b.box(a, top + 2.2, 1.5, 0.525, 0.16, 1, q).box(1.5, top + 2.2, a, 1, 0.16, 0.525, q);
    b.box(a, top + 1.95, 1.95, 0.525, 0.3, 0.08, q).box(1.95, top + 1.95, a, 0.08, 0.3, 0.525, q);
  }
  b.box(-0.9, top + 0.55, 1.22, 3.5, 1.35, 0.05, INK).box(1.22, top + 0.55, -0.9, 0.05, 1.35, 3.5, INK);
  b.box(-0.9, top + 0.45, 1.4, 3.7, 0.12, 0.5, "#c98a5a").box(
    1.4,
    top + 0.45,
    -0.9,
    0.5,
    0.12,
    3.7,
    "#c98a5a",
  );
  const g = group(b.mesh(k.mat));
  const sign =
    (on: boolean): Draw =>
    (q, w, h) => {
      fill(q, on ? "#2f8a6e" : "#fffaf0", 0, 0, w, h);
      q.fillStyle = on ? "#fffaf0" : INK;
      q.font = `800 ${h * 0.5}px ${k.text}`;
      q.textAlign = "center";
      q.textBaseline = "middle";
      q.fillText(on ? "In stock" : "Sold out", w / 2, h * 0.54);
    };
  const shut = toEye(board(k.mat, 3.6, 1.15, 0.24, INK, sign(false)), -0.4, top + 3.4, -0.4),
    openSign = toEye(board(k.mat, 3.6, 1.15, 0.24, INK, sign(true)), -0.4, top + 3.4, -0.4);
  g.add(shut, openSign);
  const goods = new Crowd(new Build().soft(0, 0, 0, 0.5, 0.52, 0.42, "#ffffff", 0.05), k.mat, 12);
  for (let i = 0; i < 12; i++) goods.color(i, [ROSE, GOLD, "#4f9f98"][i % 3]);
  g.add(goods.mesh);
  // shopping bags, a full row on every lane
  const N = lanes * 2 * 5,
    bag = new Build().soft(0, 0, 0, 0.44, 0.46, 0.34, "#ffffff", 0.05);
  bag.add(new THREE.TorusGeometry(0.1, 0.025, 5, 10, Math.PI).translate(0, 0.46, 0), "#fff0dc");
  const bags = new Crowd(bag, k.mat, N);
  for (let i = 0; i < N; i++) bags.color(i, [ROSE, "#4d5fa8", GOLD, "#2f8a6e", "#8d5fa0"][(i * 7) % 5]);
  g.add(bags.mesh);
  const m = project("ecommerce").metric;
  const dash = toEye(
    board(k.mat, 5.6, 2.3, 0.3, INK, (q, w, h) => {
      fill(q, "#fffaf0", 0, 0, w, h);
      q.fillStyle = INK;
      q.textBaseline = "middle";
      q.font = `800 ${h * 0.46}px ${k.text}`;
      q.fillText(m.value, w * 0.04, h * 0.38);
      q.font = `800 ${h * 0.15}px ${k.text}`;
      q.fillText("per order", w * 0.05, h * 0.82);
      for (let i = 0; i < 40; i++)
        fill(
          q,
          "#eadfce",
          w * (0.42 + (i % 10) * 0.057),
          h * (0.1 + Math.floor(i / 10) * 0.21),
          w * 0.046,
          h * 0.16,
        );
    }),
    6.1,
    0.16,
    6.1,
  );
  const cells = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.25, 0.33),
      new THREE.MeshBasicMaterial({ color: "#2f8a6e" }),
      40,
    ),
    cm = new THREE.Matrix4();
  cells.frustumCulled = false;
  dash.add(cells);
  g.add(dash);
  const M = [0, 0.2, 0.32, 0.6, 0.78];
  return {
    g,
    dur: 7,
    marks: M,
    part: bags.mesh,
    grip: { on: g, at: [1.6, top - 1.2, 3.2] },
    labels: [
      { text: names[0], at: [-0.4, top + 4.7, -0.4], step: 0 },
      { text: names[1], at: [-0.9, top + 1.2, 1.6], step: 1, only: true },
      { text: names[2], at: [-0.6, 3.6, 4], step: 2 },
      { text: names[3], at: [5.4, 0.9, -0.6], step: 3 },
      { text: names[4], at: [0, 2.4, 0], on: dash, step: 4 },
    ],
    path: [
      [-6.4, 0.16, 6.6],
      [2.4, 0.16, 6.6],
    ],
    play: (p, t) => {
      const stock = p >= M[1];
      shut.visible = !stock;
      openSign.visible = stock;
      openSign.scale.setScalar(stock ? 0.8 + 0.2 * pop(p, M[1], M[1] + 0.07) : 1);
      for (let i = 0; i < 12; i++) {
        const s = i < 6,
          a = (i % 6) * 0.58 - 2.35,
          in_ = p < M[1] ? 0 : pop(p, M[1] + (i % 6) * 0.008, M[1] + (i % 6) * 0.008 + 0.06);
        goods.set(i, s ? a : 1.4, top + 0.57 + (1 - in_) * 0.6, s ? 1.4 : a, in_, s ? 0 : Math.PI / 2);
      }
      // every lane runs at the same moment
      for (let i = 0; i < N; i++) {
        const l = i % lanes,
          side = Math.floor(i / lanes) % 2,
          row = Math.floor(i / (lanes * 2)),
          a = M[2] + row * 0.055 + ((l * 5) % 7) * 0.004,
          f = Math.min(1, Math.max(0, (p - a) / 0.26)),
          s = f * n, // steps come down
          step = Math.min(n, Math.floor(s) + 1),
          y =
            f >= 1
              ? 0.16
              : 0.16 +
                (n - step + 1) * rise -
                (s - Math.floor(s) > 0.55 ? (s - Math.floor(s) - 0.55) * 2.2 * rise : 0),
          out = 6.3 - 0.42 * n + 0.2 + f * (0.42 * n) + (f >= 1 ? 0.12 : 0),
          at = -0.3 + (l - (lanes - 1) / 2) * 0.62,
          up = Math.abs(Math.sin(s * Math.PI)) * 0.2 * (f < 1 ? 1 : 0);
        // the rest pose keeps one bag on every second step, so the stairs stay busy to look at
        const rest = p >= 1,
          rs = rest ? (t * 0.55 + row * 1.8 + ((l * 5) % 7) * 0.31) % n : 0;
        const o2 = rest ? 6.3 - 0.42 * n + 0.2 + (rs / n) * 0.42 * n : out,
          y2 = rest ? 0.16 + (n - Math.floor(rs)) * rise + Math.abs(Math.sin(rs * Math.PI)) * 0.2 : y + up;
        const vis = rest ? 1 : p < a ? 0 : 1 - seg(p, a + 0.3, a + 0.36);
        bags.set(i, side ? -0.3 + o2 : at, y2, side ? at : -0.3 + o2, vis, side ? Math.PI / 2 : 0);
      }
      for (let i = 0; i < 40; i++) {
        const on = p > M[3] + (i % 10) * 0.012 + Math.floor(i / 10) * 0.05 ? 1 : 1e-3;
        cm.makeScale(on, on, 1).setPosition(
          -2.68 + 5.36 * (0.42 + (i % 10) * 0.057 + 0.023),
          1.15 + 1.03 - 2.06 * (0.1 + Math.floor(i / 10) * 0.21 + 0.08),
          0.175,
        );
        cells.setMatrixAt(i, cm);
      }
      cells.instanceMatrix.needsUpdate = true;
    },
  };
}

/* 10. Ticketing: one gate sends fifty people into the arena in the same second. */
export function ticketing(c: Pal, k: Ctx): Station {
  const b = new Build(),
    names = PROJECT_FLOW.ticketing.map((s) => s.name),
    mid = Math.PI * 1.25, // away from the eye
    arc = 1.72;
  b.cyl(0, -1.05, 0, 8.4, 0.06, "#ffe1da", 8.4, 60)
    .cyl(0, -1.4, 0, 8, 1.4, c.a, 8, 60)
    .cyl(0, 0, 0, 8.15, 0.16, c.b, 8.15, 60);
  waves(b, rng(10), 9.4, 12.6, -1.03, "#e9a0b4", 34);
  const ringShape = (r0: number, r1: number, a: number) => {
    const s = new THREE.Shape(); // drawn in x and -z, because slabs are laid down flat
    s.absarc(0, 0, r1, -mid - a, -mid + a, false);
    s.absarc(0, 0, r0, -mid + a, -mid - a, true);
    s.closePath();
    return s;
  };
  const tiers = 5,
    r0 = 3.5;
  for (let i = 0; i < tiers; i++)
    b.slab(ringShape(r0 + i * 0.85, 7.9, arc), 0, 0.16 + i * 0.78, 0, 0.78, i % 2 ? "#f6b7a6" : "#ffd9c2");
  b.slab(ringShape(7.55, 7.95, arc + 0.03), 0, 0.16, 0, 4.9, "#a63f63");
  for (let i = 0; i < 13; i++) {
    const a = mid - arc + (i / 12) * arc * 2;
    b.at(new THREE.BoxGeometry(0.3, 5.5, 0.3), Math.cos(a) * 7.75, 2.9, Math.sin(a) * 7.75, "#7d2f58", -a).at(
      new THREE.ConeGeometry(0.3, 0.8, 4),
      Math.cos(a) * 7.75,
      6.05,
      Math.sin(a) * 7.75,
      GOLD,
    );
  }
  // the stage, round, with a lit edge
  b.cyl(-0.7, 0.16, -0.7, 1.9, 0.5, "#4a2a58", 1.9, 40).cyl(-0.7, 0.66, -0.7, 1.75, 0.06, GOLD, 1.75, 40);
  const stage: [number, number][] = [
    [-1.3, -0.4],
    [-0.4, -1.3],
    [-0.75, -0.75],
  ];
  stage.forEach(([x, z], i) =>
    b.cyl(x, 0.72, z, 0.2, 0.7, [ROSE, "#4f9f98", INK][i], 0.09, 12).ball(x, 1.55, z, 0.17, "#ffe9d2"),
  );
  const g = group(b.mesh(k.mat));
  const gate = new Build();
  gate
    .box(-1.35, 0, 0, 0.45, 2.1, 0.8, INK)
    .box(1.35, 0, 0, 0.45, 2.1, 0.8, INK)
    .box(0, 2.1, 0, 3.5, 0.62, 0.9, GOLD)
    .box(0, 2.72, 0, 3.8, 0.16, 1.1, INK);
  const door = toEye(group(gate.mesh(k.mat)), 5.4, 0.16, 5.4);
  door.scale.setScalar(0.84);
  g.add(door);
  const screen = toEye(
    board(k.mat, 5, 2.7, 0.3, INK, (q, w, h) => {
      fill(q, "#fffaf0", 0, 0, w, h);
      q.fillStyle = INK;
      q.textAlign = "center";
      q.textBaseline = "middle";
      q.font = `800 ${h * 0.5}px ${k.text}`;
      q.fillText("50", w * 0.22, h * 0.42);
      q.font = `800 ${h * 0.14}px ${k.text}`;
      q.fillText("sessions", w * 0.22, h * 0.83);
    }),
    -4.6,
    5.6,
    -4.6,
  );
  const legs = new Build()
    .box(-1.8, -4, 0, 0.24, 4.2, 0.24, INK)
    .box(1.8, -4, 0, 0.24, 4.2, 0.24, INK)
    .mesh(k.mat);
  screen.add(legs);
  g.add(screen);
  const dots = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.21, 0.33),
      new THREE.MeshBasicMaterial({ color: "#ffffff" }),
      50,
    ),
    dm = new THREE.Matrix4(),
    off = new THREE.Color("#ecdccc"),
    gold = new THREE.Color("#2f8a6e");
  dots.frustumCulled = false;
  for (let i = 0; i < 50; i++) {
    dm.makeTranslation(-0.32 + (i % 10) * 0.273, 2.22 - Math.floor(i / 10) * 0.44, 0.175);
    dots.setMatrixAt(i, dm);
    dots.setColorAt(i, off);
  }
  screen.add(dots);
  // the fifty, and the seats they take
  const fifty = new Crowd(pawn(1.05), k.mat, 50),
    seat = Array.from({ length: 50 }, (_, i) => {
      const row = Math.floor(i / 10),
        a = mid + ((i % 10) / 9 - 0.5) * (arc * 2 - 0.45),
        r = r0 + 0.42 + row * 0.85;
      return { a, r, y: 0.16 + (row + 1) * 0.78, row };
    });
  for (let i = 0; i < 50; i++) fifty.color(i, [ROSE, GOLD, "#4f9f98", "#fffaf0", "#5b7fc0"][i % 5]);
  g.add(fifty.mesh);
  // everybody else waits outside: rows and rows of them
  const Q = 330,
    queue = new Crowd(
      new Build().cyl(0, 0, 0, 0.13, 0.36, "#ffffff", 0.05, 7).ball(0, 0.44, 0, 0.1, "#fff6ea"),
      k.mat,
      Q,
    ),
    r = rng(50),
    home = Array.from({ length: Q }, (_, i) => {
      const s = i % 2 ? 1 : -1,
        a = Math.PI / 4 + s * (0.68 + r() * 0.72),
        d = 5 + r() * 2.8;
      return [Math.cos(a) * d, Math.sin(a) * d, r() * 6] as const;
    });
  for (let i = 0; i < Q; i++) queue.color(i, ["#8d4a78", "#a85d84", "#6d3a68", "#c98098"][i % 4]);
  g.add(queue.mesh);
  const M = [0, 0.16, 0.3, 0.5, 0.74];
  return {
    g,
    dur: 8,
    marks: M,
    part: fifty.mesh,
    grip: { on: g, at: [3.6, 0.8, 3.6] },
    labels: [
      { text: names[0], at: [5.4, 2.7, 5.4], step: 0 },
      { text: names[1], at: [0.9, 1.1, 0.9], step: 1, only: true },
      { text: names[2], at: [0.4, 0.8, 7], step: 2 },
      { text: names[3], at: [-0.7, 2.2, -0.7], step: 3, only: true },
      { text: names[4], at: [0, 2.8, 0], on: screen, step: 4 },
    ],
    path: [
      [5.8, 0.16, 5.8],
      [2.4, 0.16, 2.4],
    ],
    play: (p, t) => {
      for (let i = 0; i < 50; i++) {
        const s = seat[i],
          line = i % 10,
          row = s.row;
        // out of the gate as a block of five by ten, on in step, then up to the seats all at once
        const f = seg(p, 0.03 + (4 - row) * 0.012, 0.24 + (4 - row) * 0.012),
          u = seg(p, 0.5, 0.72);
        const bx = (line - 4.5) * 0.6,
          bz = 2 + row * 0.72, // the block, seen from the eye: across and towards
          e = Math.SQRT1_2,
          gx = 5.4,
          tx2 = (bz + bx) * e,
          tz2 = (bz - bx) * e;
        let x = gx + (tx2 - gx) * f,
          z = gx + (tz2 - gx) * f,
          y = 0.16;
        const sx = Math.cos(s.a) * s.r,
          sz = Math.sin(s.a) * s.r;
        x += (sx - x) * u;
        z += (sz - z) * u;
        y += (s.y - y) * u + Math.sin(u * Math.PI) * 1.6;
        const step =
          f < 1 && p > 0.03
            ? Math.abs(Math.sin(p * 90)) * 0.15
            : u >= 1
              ? Math.max(0, Math.sin(t * 3 - line * 0.7)) * 0.22
              : Math.abs(Math.sin(t * 3)) * 0.05;
        fifty.set(
          i,
          x,
          y + step,
          z,
          seg(p, 0.02 + (4 - row) * 0.012, 0.05 + (4 - row) * 0.012) + (p === 0 ? 1e-3 : 0),
        );
        dots.setColorAt(i, p > M[4] + i * 0.003 ? gold : off);
      }
      dots.instanceColor!.needsUpdate = true;
      const push = hop(p, M[2], M[3]);
      for (let i = 0; i < Q; i++) {
        const [x, z, h] = home[i],
          j = Math.max(0, Math.sin(t * (2 + push * 5) + h)) * (0.06 + push * 0.16);
        queue.set(i, x, 0.16 + j, z);
      }
    },
  };
}

/* 11. Copy trading: four chains of blocks side by side. The target swaps on one block, every copier on the next, each with its own share. */
export function copyTrading(c: Pal, k: Ctx): Station {
  const b = new Build(),
    names = PROJECT_FLOW.copytrading.map((s) => s.name),
    N = 8,
    lanes = [
      { y: 5.2, z: -4.6, q: "#f3bd45", cap: "#ffe39a" },
      { y: 3.1, z: -1.5, q: "#5fb79a", cap: "#c9ecd9" },
      { y: 1.9, z: 1.5, q: "#3f9c86", cap: "#bfe6d6" },
      { y: 0.7, z: 4.5, q: "#2f7f78", cap: "#b2dcd2" },
    ],
    X = (i: number) => -5.6 + i * 1.6;
  waves(b, rng(11), 3, 12.4, -1.03, "#8fd3b8", 64);
  // chains of blocks on slim piers; links between the blocks
  lanes.forEach((l, j) => {
    for (let i = 0; i < N; i++) {
      b.soft(X(i), l.y - 1.2, l.z, 1.3, 1.2, 1.5, l.q, 0.08).soft(
        X(i),
        l.y,
        l.z,
        1.1,
        0.08,
        1.3,
        l.cap,
        0.03,
      );
      if (i < N - 1) b.box(X(i) + 0.8, l.y - 0.75, l.z, 0.5, 0.26, 0.5, INK);
    }
    for (const i of [1, 4, 6])
      b.box(X(i), -1.4, l.z, 0.5, l.y + 0.2, 0.5, j ? "#24655f" : "#c98f2c").box(
        X(i),
        -1.05,
        l.z,
        1,
        0.06,
        1,
        "#d8f3e6",
      );
  });
  // the lens that reads each trade, over the middle of the leader's lane
  b.box(X(3) + 0.8, 5.2 - 0.3, -5.75, 0.3, 3.1, 0.3, INK)
    .box(X(3) + 0.8, 5.2 - 0.3, -3.45, 0.3, 3.1, 0.3, INK)
    .box(X(3) + 0.8, 7.7, -4.6, 0.46, 0.5, 2.6, CORAL);
  const g = group(b.mesh(k.mat));
  const wallet = (q: string, lid: string) =>
    new Build()
      .cyl(0, 0, 0, 0.42, 1.05, q, 0.15, 18)
      .ball(0, 1.18, 0, 0.27, lid)
      .box(0, 0.42, 0.34, 0.5, 0.36, 0.2, GOLD);
  const who = [
    wallet("#c8452f", "#fff1dc"),
    wallet(INK, "#ffe9d2"),
    wallet("#6a4a9c", "#ffe9d2"),
    wallet("#2f5597", "#ffe9d2"),
  ].map((w) => {
    const m = group(w.mesh(k.mat));
    g.add(m);
    return m;
  });
  // a swap: the token beside each figure turns from one colour to the other. Every copier has its own size.
  const size = [1, 0.85, 0.6, 0.42],
    tokens = lanes.map(() => {
      const row = [0, 1].map((s) => {
        const m = group(
          new Build()
            .add(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 28).rotateX(Math.PI / 2), "#fffaf0")
            .add(new THREE.CylinderGeometry(0.48, 0.48, 0.26, 28).rotateX(Math.PI / 2), s ? GOLD : ROSE)
            .mesh(k.mat),
        );
        g.add(m);
        return m;
      });
      return row;
    });
  // a trail of lit caps behind each figure
  const lit = new Crowd(new Build().soft(0, 0, 0, 1.12, 0.12, 1.32, "#ffffff", 0.03), k.mat, N * 4);
  lanes.forEach((_, j) => {
    for (let i = 0; i < N; i++) lit.color(j * N + i, j ? "#fffaf0" : CORAL);
  });
  g.add(lit.mesh);
  // the trade stays behind as a coin on its block: the target's on block 4, the copies one block later
  const DEAL = 4,
    coins = lanes.map((l, j) => {
      const m = group(
        new Build()
          .add(new THREE.CylinderGeometry(0.95, 0.95, 0.24, 32).rotateX(Math.PI / 2), "#fffaf0")
          .add(new THREE.CylinderGeometry(0.76, 0.76, 0.32, 32).rotateX(Math.PI / 2), GOLD)
          .mesh(k.mat),
      );
      toEye(m, X(DEAL + (j ? 1 : 0)) - 0.3, l.y + 0.1 + size[j] * 0.95, l.z - 0.3);
      g.add(m);
      return m;
    });
  // what was decoded runs from the target's coin to every copier
  const DOTS = 7,
    trail = new Crowd(new Build().ball(0, 0, 0, 0.13, "#ffffff"), k.mat, DOTS * 3);
  trail.mesh.castShadow = false;
  for (let i = 0; i < DOTS * 3; i++) trail.color(i, GOLD);
  g.add(trail.mesh);
  const M = [0, 0.4, 0.49, 0.57];
  return {
    g,
    dur: 9,
    marks: M,
    part: who[0],
    grip: { on: who[0], at: [0, 0.6, 0.4] },
    labels: [
      { text: "Target wallet", at: [0, 3.1, 0], on: who[0], step: 0 },
      { text: names[1], at: [X(3) + 0.8, 8.3, -4.6], step: 1 },
      { text: names[2], at: [X(5), 5.2, -1.5], step: 2, only: true },
      { text: "Next block", at: [X(5), 5.2, -1.5], step: 3 },
      { text: "Copier wallets", at: [0, 2.7, 0], on: who[2] },
    ],
    path: [
      [-6.4, 0.85, 4.9],
      [5.6, 0.85, 4.9],
    ],
    play: (p, t) => {
      const beat = p * (N + 0.6); // one block per beat, the same for everybody
      lanes.forEach((l, j) => {
        const b0 = Math.min(N - 1, Math.max(0, beat - 0.3 - j * 0.05)),
          i = Math.floor(b0),
          f = Math.min(1, (b0 - i) / 0.45),
          e = f * f * (3 - 2 * f),
          x = X(i) + (i < N - 1 ? e * 1.6 : 0),
          idle = p >= 1 ? Math.max(0, Math.sin(t * 2 - (j ? 0.9 : 0))) * 0.25 : 0;
        who[j].position.set(x, l.y + 0.1 + (i < N - 1 ? Math.sin(f * Math.PI) * 0.8 : 0) + idle, l.z);
        who[j].rotation.y = Math.PI / 2 - Math.PI / 4;
        const when = DEAL - 0.4 + (j ? 1 : 0), // the target swaps behind the lens, the copiers one block on
          swap = b0 >= when ? Math.min(1, (b0 - when) / 0.5) : 0,
          ry = Math.PI / 4;
        tokens[j].forEach((m, s) => {
          const a = s ? swap : 1 - swap;
          m.position.set(x, l.y + 2.2 + idle, l.z);
          m.rotation.y = ry + swap * Math.PI;
          m.scale.setScalar(Math.max(1e-3, size[j] * a * (j ? 1 : 1)));
          m.visible = s ? swap > 0.5 : swap <= 0.5;
          if (m.visible) m.scale.setScalar(size[j] * (0.55 + 0.45 * Math.abs(swap * 2 - 1)) * 1.1);
        });
        coins[j].scale.setScalar(size[j] * (swap > 0 ? Math.max(0.01, pop(swap, 0.2, 1)) : 1e-3));
        if (j) {
          const from = coins[0].position,
            to = coins[j].position,
            sent = seg(p, M[2] - 0.02, M[3] + 0.02);
          for (let q = 0; q < DOTS; q++) {
            const a = (q + 1) / (DOTS + 1);
            trail.set(
              (j - 1) * DOTS + q,
              from.x + (to.x - from.x) * a,
              from.y + (to.y - from.y) * a + Math.sin(a * Math.PI) * 0.9,
              from.z + (to.z - from.z) * a,
              sent > a ? 1 : 0,
            );
          }
        }
        for (let q = 0; q < N; q++)
          lit.set(j * N + q, X(q), l.y - 0.01, l.z, q <= i + (e > 0.9 ? 1 : 0) - (p === 0 ? 1 : 0) ? 1 : 0);
      });
    },
  };
}
