/* The three jobs. Each floor acts out ROLE_FLOW from _shared/story.ts, step by step. */
import * as THREE from "three";
import { ROLES, role } from "../../_shared/content";
import { ROLE_FLOW } from "../../_shared/story";
import {
  Build,
  Crowd,
  board,
  carve,
  face,
  hop,
  mist,
  paint,
  pawn,
  pop,
  roundRect,
  seg,
  type V3,
} from "./lib";
import { CORAL, CREAM, GOLD, INK, ROSE, group, toEye, type Ctx, type Pal, type Station } from "./station";

/* 3. Akin: the island is the phone itself. Four cities stand on its map, and a ticket comes out for the guest. */
export function akin(c: Pal, k: Ctx): Station {
  const cities = role("akin").cities!,
    W = 9.4,
    D = 14,
    b = new Build(),
    g = group();
  b.slab(roundRect(W, D, 1.5), 0, -1, 0, 1, INK).slab(
    roundRect(W + 0.24, D + 0.24, 1.6),
    0,
    -0.72,
    0,
    0.36,
    "#8d6aa8",
  );
  b.box(W / 2 + 0.14, -0.62, -2.4, 0.14, 0.3, 1.5, GOLD).box(W / 2 + 0.14, -0.62, -0.2, 0.14, 0.3, 1, GOLD);
  const map = paint(860, 1320, (q) => {
    q.beginPath();
    q.roundRect(0, 0, 860, 1320, 110);
    q.clip();
    q.fillStyle = "#fdf1dc";
    q.fillRect(0, 0, 860, 1320);
    // parks, a river and streets, as on the app's map
    q.fillStyle = "#cfe5c8";
    q.fillRect(0, 170, 250, 210);
    q.fillRect(590, 640, 270, 230);
    q.strokeStyle = "#9fd0e6";
    q.lineWidth = 74;
    q.beginPath();
    q.moveTo(-40, 900);
    q.bezierCurveTo(260, 760, 380, 700, 440, 480);
    q.bezierCurveTo(480, 340, 640, 330, 900, 250);
    q.stroke();
    q.strokeStyle = "#ffffff";
    q.lineWidth = 24;
    for (const y of [210, 420, 640, 860]) {
      q.beginPath();
      q.moveTo(0, y);
      q.lineTo(860, y + 24);
      q.stroke();
    }
    for (const x of [120, 330, 540, 740]) {
      q.beginPath();
      q.moveTo(x, 150);
      q.lineTo(x + 18, 960);
      q.stroke();
    }
    q.fillStyle = ROSE;
    q.fillRect(0, 0, 860, 150);
    q.fillStyle = "#fffaf0";
    q.font = `84px ${k.font}`;
    q.textBaseline = "middle";
    q.fillText("Akin", 90, 88);
    // the bottom sheet, where the ticket comes out
    q.fillStyle = "#fffaf0";
    q.beginPath();
    q.roundRect(0, 950, 860, 400, 60);
    q.fill();
    q.fillStyle = "#ecd9d6";
    q.fillRect(370, 975, 120, 12);
    q.fillStyle = INK;
    q.fillRect(130, 1240, 600, 10);
  });
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(W - 0.7, D - 0.7),
    mist(new THREE.MeshLambertMaterial({ map, transparent: true })),
  );
  screen.rotation.x = -Math.PI / 2;
  screen.position.y = 0.012;
  screen.receiveShadow = true;
  g.add(screen);

  const spots: [number, number][] = [
      [-2.5, 0.2], // Delhi
      [2.4, 0.5], // Mumbai
      [2.4, -4.1], // New York
      [-2.5, -4.1], // Dubai
    ],
    hue = [CORAL, "#e9b44c", "#5b8fc6", "#4f9f98"];
  // Delhi: a fort with domes
  let [x, z] = spots[0];
  b.box(x, 0, z, 3, 2.1, 1.7, hue[0]).box(x, 2.1, z, 3.2, 0.2, 1.9, CREAM);
  for (const d of [-1.25, 1.25])
    b.cyl(x + d, 0, z + 0.7, 0.42, 2.7, "#e27a5e", 0.36)
      .cyl(x + d, 2.7, z + 0.7, 0.5, 0.14, CREAM)
      .dome(x + d, 2.84, z + 0.7, 0.4, CREAM);
  b.cyl(x, 2.3, z, 0.62, 0.4, CREAM).dome(x, 2.7, z, 0.72, CREAM).cyl(x, 3.35, z, 0.04, 0.5, GOLD);
  // Mumbai: a gateway by the water with four small towers
  [x, z] = spots[1];
  b.arcade(x, 0, z, "z", 3, 2.7, 1.5, 1, hue[1], 0.42, 0.72).box(x, 2.7, z, 3.2, 0.22, 1.7, CREAM);
  for (const d of [-1.2, -0.45, 0.45, 1.2])
    b.box(x + d, 2.92, z + 0.45, 0.34, 0.8, 0.34, hue[1]).dome(x + d, 3.72, z + 0.45, 0.26, CREAM);
  // New York: a stepped skyscraper
  [x, z] = spots[2];
  b.box(x, 0, z, 2.7, 2.6, 2, hue[2])
    .box(x, 2.6, z, 2, 2.6, 1.5, "#6d9fd2")
    .box(x, 5.2, z, 1.3, 1.7, 1, hue[2])
    .box(x, 6.9, z, 0.7, 0.9, 0.6, "#6d9fd2")
    .cyl(x, 7.8, z, 0.08, 1.5, CREAM, 0.01);
  for (let i = 0; i < 4; i++)
    for (const d of [-0.6, 0, 0.6]) b.box(x + d, 3 + i * 0.52, z + 0.76, 0.22, 0.3, 0.03, "#ffe39a");
  // Dubai: a tall needle in setbacks
  [x, z] = spots[3];
  b.box(x, 0, z, 2.6, 1.9, 1.9, hue[3]);
  for (let i = 0; i < 6; i++)
    b.cyl(x, 1.9 + i * 1.05, z, 0.82 - i * 0.12, 1.05, i % 2 ? "#6fbdb4" : hue[3], 0.78 - i * 0.12, 6);
  b.cyl(x, 8.2, z, 0.07, 1.6, CREAM, 0.01);
  // each has a doorway that opens
  const doors = spots.map(([dx, dz], i) => {
    const front = dz + [0.85, 0.2, 1, 0.95][i];
    b.box(dx, 0, front + 0.02, 1.15, 1.72, 0.04, "#6d2f4e");
    if (i !== 1)
      b.box(dx - 0.62, 0, front + 0.08, 0.16, 1.8, 0.2, CREAM)
        .box(dx + 0.62, 0, front + 0.08, 0.16, 1.8, 0.2, CREAM)
        .box(dx, 1.72, front + 0.08, 1.4, 0.2, 0.22, CREAM);
    const l = group(
      new Build().box(0.54, 0, 0, 1.06, 1.68, 0.09, "#fff1d8").ball(0.92, 0.85, 0.08, 0.07, INK).mesh(k.mat),
    );
    l.position.set(dx - 0.54, 0.02, front + 0.1);
    g.add(l);
    return l;
  });
  g.add(b.mesh(k.mat));
  const pin = (q: string) =>
    new Build()
      .cyl(0, 0, 0, 0.02, 0.75, q, 0.34, 20)
      .ball(0, 0.95, 0, 0.42, q)
      .ball(0.15, 1.04, 0.24, 0.2, "#fffaf0")
      .mesh(k.mat);
  const pins = spots.map((_, i) => pin(hue[i]));
  g.add(...pins);
  const guests = new Crowd(pawn(1.05), k.mat, 24);
  for (let i = 0; i < 24; i++) guests.color(i, [ROSE, "#7d5aa6", GOLD, "#4f9f98", "#5b8fc6"][i % 5]);
  g.add(guests.mesh);
  // the ticket
  const ticket = group(
    new Build()
      .soft(0, 0, 0, 4.6, 0.22, 2.1, GOLD, 0.05)
      .box(0.95, 0.225, 0, 0.06, 0.01, 1.9, INK)
      .mesh(k.mat),
  );
  const paper = face(4.2, 1.8, (q, w, h) => {
    q.fillStyle = "#fffaf0";
    q.fillRect(0, 0, w, h);
    q.fillStyle = INK;
    q.font = `${h * 0.42}px ${k.font}`;
    q.fillText("Ticket", w * 0.05, h * 0.46);
    q.font = `800 ${h * 0.17}px ${k.text}`;
    q.fillText("Invite only", w * 0.05, h * 0.78);
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 7; j++)
        if ((i * 5 + j * 3 + i * j) % 3)
          q.fillRect(w * 0.74 + i * h * 0.075, h * 0.24 + j * h * 0.075, h * 0.07, h * 0.07);
  });
  paper.rotation.x = -Math.PI / 2;
  paper.position.y = 0.235;
  ticket.add(paper);
  g.add(ticket);
  const bells = [0, 1, 2].map((i) => {
    const m = new Build()
      .soft(0, 0, 0, 1.5, 0.2, 0.72, [ROSE, "#7d5aa6", "#4f9f98"][i], 0.09)
      .box(-0.45, 0.2, 0, 0.3, 0.03, 0.3, "#fffaf0")
      .box(0.22, 0.2, -0.12, 0.7, 0.03, 0.1, "#fffaf0")
      .box(0.12, 0.2, 0.12, 0.5, 0.03, 0.1, "#fffaf0")
      .mesh(k.mat);
    g.add(m);
    return m;
  });
  const sweep = new Build().box(0, 0, 0, W - 0.7, 0.05, 0.5, GOLD).mesh(k.mat);
  sweep.castShadow = false;
  g.add(sweep);
  const M = [0, 0.16, 0.33, 0.52, 0.72, 0.87];
  return {
    g,
    dur: 8,
    marks: M,
    part: ticket,
    grip: { on: ticket, at: [0, 0.3, 1.05] },
    labels: [
      ...cities.map((q, i) => ({ text: q, at: [spots[i][0], [3.9, 4.1, 9.4, 9.9][i], spots[i][1]] as V3 })),
      { text: "Sign in", at: [-3.2, 1.2, 5.6], step: 0, only: true },
      { text: "Book", at: [0, 0, 0], step: 2, only: true, on: pins[0] },
      { text: "Notify", at: [0, 0.6, 0], step: 4, only: true, on: bells[0] },
      { text: "Update", at: [0, 0.3, 0], step: 5, only: true, on: sweep },
    ],
    path: [
      [4.1, 0.02, 6],
      [0.2, 0.02, 2.6],
      [0.2, 0.02, -2.4],
    ],
    play: (p, t, run) => {
      const go = run % 4, // every booking goes to the next city
        [gx, gz] = spots[go];
      doors.forEach(
        (l, i) =>
          (l.rotation.y = -(i === go ? seg(p, M[2], M[2] + 0.08) * (1 - seg(p, 0.9, 1) * 0.4) : 0.15) * 1.9),
      );
      pins.forEach((m, i) => {
        const [px, pz] = spots[i],
          drop = pop(p, M[1] + i * 0.03, M[1] + i * 0.03 + 0.08),
          pick = i === go ? hop(p, M[2], M[3]) : 0;
        m.position.set(px, 0.02 + (1 - drop) * 6 + Math.abs(Math.sin(t * 2 + i)) * 0.08 + pick * 0.7, pz + 2);
        m.scale.setScalar(
          (p < M[1] ? 1e-3 : Math.max(0.01, seg(p, M[1] + i * 0.03, M[1] + i * 0.03 + 0.03))) *
            (1 + pick * 0.3),
        );
      });
      // six guests walk from the sign-in corner to the door; the rest stand about in the other cities
      for (let i = 0; i < 24; i++) {
        const city = i % 4,
          j = Math.floor(i / 4),
          [hx, hz] = spots[city],
          ox = -1.3 + (j % 3) * 1.25 + (city % 2) * 0.1,
          oz = 1.75 + Math.floor(j / 3) * 0.75;
        if (city === go) {
          const a = M[2] + j * 0.015,
            m = seg(p, a, a + 0.24),
            inn = seg(p, a + 0.24, a + 0.32),
            sx = -3.4 + (j % 3) * 0.8,
            sz = 4.4 + Math.floor(j / 3) * 0.8;
          guests.set(
            i,
            sx + (gx - sx) * m,
            0.02 + Math.abs(Math.sin(m * 22)) * 0.16,
            sz + (gz + 1.9 - sz) * m - inn * 1.2,
            seg(p, j * 0.02, 0.06 + j * 0.02) * (1 - inn * 0.999) + seg(p, 0.94, 1) * inn,
          );
        } else guests.set(i, hx + ox, 0.02 + Math.max(0, Math.sin(t * 2.2 + i * 1.7)) * 0.07, hz + oz, 1);
      }
      const out = pop(p, M[3], M[3] + 0.14),
        fly = seg(p, M[3], M[3] + 0.16);
      ticket.position.set(
        gx * (1 - fly) + 0.9 * fly,
        0.1 + hop(p, M[3], M[3] + 0.16) * 3.4 + Math.sin(t * 1.4) * 0.04 + 0.1,
        (gz + 1.4) * (1 - fly) + 5 * fly,
      );
      ticket.scale.setScalar(p < M[3] ? 1e-3 : 0.3 + 0.7 * Math.max(0, out));
      bells.forEach((m, i) => {
        const a = M[4] + i * 0.035;
        m.position.set(4.2, 0.4 + pop(p, a, a + 0.08) * 0.4 + (1 - seg(p, a, a + 0.08)) * 2, 3 - i * 0.95);
        m.scale.setScalar(p < a ? 1e-3 : seg(p, a, a + 0.05) + 1e-3);
      });
      const s = seg(p, M[5], 0.99);
      sweep.position.set(0, 0.05, D / 2 - 0.5 - s * (D - 1));
      sweep.visible = p > M[5] && p < 0.99;
    },
  };
}

/* 4. Tradyon: a question goes through three gates into the data; the answer grows into a stair that is a chart. */
export function tradyon(c: Pal, k: Ctx): Station {
  const b = new Build(),
    g = group(),
    names = ROLE_FLOW.tradyon.map((s) => s.name);
  b.box(0, -1.3, 0, 13, 1.3, 12.4, c.a)
    .box(0, -1.55, 0, 13.4, 0.4, 12.8, c.b)
    .box(0, 0, 0, 12.5, 0.12, 11.9, "#fff1d6");
  // the path of the question
  b.box(-0.4, 0.12, 4.4, 11, 0.06, 1.5, "#f6cf86").box(-2.4, 0.12, 1.2, 0.9, 0.06, 5.4, "#f6cf86");
  // BigQuery: a wall of drawers
  b.box(-3, 0.12, -3.6, 6, 6.3, 3.4, "#4d5fa8").box(-3, 6.42, -3.6, 6.3, 0.3, 3.7, CREAM);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++)
      b.box(
        -5.28 + i * 1.14,
        0.45 + j * 1.18,
        -1.88,
        1.02,
        1.04,
        0.1,
        (i + j) % 2 ? "#6f86cf" : "#8ba0de",
      ).box(-5.28 + i * 1.14, 0.9 + j * 1.18, -1.8, 0.34, 0.1, 0.1, CREAM);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 5; j++)
      b.box(0.03, 0.45 + j * 1.18, -4.7 + i * 1.1, 0.1, 1.04, 0.98, (i + j) % 2 ? "#5a6fbb" : "#6f86cf");
  // Dify: three small gates in a row
  for (let i = 0; i < 3; i++) {
    const x = -3.9 + i * 1.5;
    b.box(x - 0.5, 0.12, 2.1, 0.22, 1.5, 0.5, ROSE)
      .box(x + 0.5, 0.12, 2.1, 0.22, 1.5, 0.5, ROSE)
      .box(x, 1.6, 2.1, 1.24, 0.3, 0.6, "#c94f69");
  }
  b.box(2.9, 0.12, -1.2, 6.2, 0.16, 3.2, CREAM);
  g.add(b.mesh(k.mat));
  const bubble = (
    w: number,
    h: number,
    col: string,
    draw: (q: CanvasRenderingContext2D, w: number, h: number) => void,
  ) => {
    const o = group(),
      s = new Build(),
      shape = roundRect(w, h, 0.36);
    s.add(
      new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false, curveSegments: 8 }).translate(
        0,
        h / 2 + 0.45,
        -0.15,
      ),
      col,
    );
    s.add(
      new THREE.ExtrudeGeometry(
        new THREE.Shape([
          new THREE.Vector2(-w * 0.3, 0.6),
          new THREE.Vector2(-w * 0.3, 0),
          new THREE.Vector2(-w * 0.05, 0.6),
        ]),
        {
          depth: 0.3,
          bevelEnabled: false,
        },
      ).translate(0, 0, -0.15),
      col,
    );
    const f = face(w * 0.94, h * 0.92, (q, fw, fh) => {
      q.fillStyle = col;
      q.beginPath();
      q.roundRect(0, 0, fw, fh, 30);
      q.fill();
      q.translate(fw * 0.07, fh * 0.1);
      draw(q, fw * 0.86, fh * 0.8);
    });
    f.position.set(0, h / 2 + 0.45, 0.165);
    o.add(s.mesh(k.mat), f);
    g.add(o);
    return o;
  };
  const ask = bubble(2.2, 1.75, "#fffaf0", (q, w, h) => {
    q.fillStyle = INK;
    q.font = `800 ${h * 1.02}px ${k.text}`;
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.fillText("?", w / 2, h * 0.55);
  });
  const reply = bubble(3.3, 1.9, "#4f9f98", (q, w, h) => {
    q.fillStyle = "#fffaf0";
    [0.94, 0.8, 0.9, 0.5].forEach((l, i) => q.fillRect(w * 0.03, h * (0.1 + i * 0.24), w * l, h * 0.11));
  });
  const bits = [0, 1, 2].map((i) => {
    const m = new Build().soft(0, -0.3, 0, 0.6, 0.6, 0.6, [ROSE, GOLD, "#4f9f98"][i], 0.09).mesh(k.mat);
    g.add(m);
    return m;
  });
  const drawers = [0, 1, 2].map((i) => {
    const m = new Build()
      .box(0, 0, 0, 1.02, 1.04, 1.5, GOLD)
      .box(0, 0.45, 0.78, 0.34, 0.1, 0.1, INK)
      .mesh(k.mat);
    m.position.set(-5.28 + i * 2 * 1.14, 0.45 + [2, 3, 1][i] * 1.18, 0);
    g.add(m);
    return m;
  });
  const H = [1.1, 1.9, 2.7, 3.5, 4.3, 5.1],
    cols = [ROSE, CORAL, GOLD, "#8fc9b4", "#4f9f98", "#4d5fa8"],
    bars = H.map((h, i) => {
      const m = new Build()
        .box(0, 0, 0, 0.94, h, 2.4, cols[i])
        .box(0, h, 0, 0.94, 0.1, 2.5, CREAM)
        .mesh(k.mat);
      m.position.set(0.45 + i * 0.97, 0.28, -1.2);
      g.add(m);
      return m;
    });
  const M = [0, 0.18, 0.4, 0.62, 0.78];
  return {
    g,
    dur: 8,
    marks: M,
    part: ask,
    grip: { on: ask, at: [0, 0.2, 0.3] },
    labels: [
      { text: names[0], at: [0, 2.7, 0], on: ask, step: 0 },
      { text: names[1], at: [-0.7, 2, 2.1], step: 1 },
      { text: names[2], at: [-3, 6.8, -3.4], step: 2 },
      { text: names[3], at: [0, 2.8, 0], on: reply, step: 3 },
      { text: names[4], at: [4.4, 5.6, -1.2], step: 4 },
    ],
    path: [
      [-0.2, 0.18, 5.4],
      [-0.6, 0.18, 1.4],
      [0.45, 1.48, -0.6],
      [5.3, 5.5, -0.6],
    ],
    play: (p, t) => {
      const go = seg(p, 0.02, 0.16);
      toEye(ask, -5.2 + go * 1.4, 0.2 + Math.sin(t * 1.5) * 0.05, 4.4);
      ask.scale.setScalar(p < 1 ? pop(p, 0, 0.06) * 0.999 + 0.001 : 1);
      bits.forEach((m, i) => {
        const gx = -3.9 + i * 1.5,
          dx = -5.28 + i * 2.28,
          dy = 1 + [2, 3, 1][i] * 1.18,
          a = seg(p, M[1], M[1] + 0.1),
          f = seg(p, M[2] - 0.04, M[2] + 0.06),
          r = seg(p, M[3] - 0.08, M[3] + 0.04);
        // out of the question, through the gates, into the drawers, and back to the answer
        let x = -3.8 + (gx + 3.8) * a,
          y = 1 + a * 0,
          z = 4.4 - a * 2.3;
        x += (dx - x) * f;
        y += (dy - y) * f;
        z += (-0.9 - z) * f;
        x += (2.4 - x) * r;
        y += (1.4 - y) * r + Math.sin(r * Math.PI) * 2;
        z += (4.4 - z) * r;
        m.position.set(x, y, z);
        m.rotation.y = p * 9 + i;
        m.scale.setScalar(p < M[1] || p > M[3] + 0.04 ? 1e-3 : 1);
        drawers[i].position.z = -2.55 + (seg(p, M[2] - 0.06, M[2]) - seg(p, 0.96, 1) * 0.35) * 1.25;
      });
      toEye(reply, 2.9, 0.2 + Math.sin(t * 1.5 + 1) * 0.05, 4.4);
      reply.scale.setScalar(Math.max(1e-3, p < M[3] ? 1e-3 : pop(p, M[3], M[3] + 0.09)));
      bars.forEach(
        (m, i) =>
          (m.scale.y = Math.max(0.03, p < M[4] ? 0.03 : pop(p, M[4] + i * 0.02, M[4] + i * 0.02 + 0.1))),
      );
    },
  };
}

/* 5. Delivo: a parcel passes two carrier gates, flies across the gap, clears compliance and shows on the wall. */
export function delivo(c: Pal, k: Ctx): Station {
  const b = new Build(),
    g = group(),
    names = ROLE_FLOW.delivo.map((s) => s.name),
    numbers = ROLES.find((r) => r.id === "delivo")!.metrics;
  // the far island floats higher, so the way there is a flight
  const UP = new THREE.Vector3(-3.7, 5, -1.1),
    far = group(),
    b2 = new Build();
  far.position.copy(UP);
  g.add(far);
  const isle = (b: Build, x: number, z: number, w: number, d: number) => {
    b.box(x, -1.1, z, w, 1.1, d, c.a)
      .box(x, -1.35, z, w + 0.4, 0.4, d + 0.4, CREAM)
      .box(x, 0, z, w - 0.4, 0.12, d - 0.4, "#fdeee0");
    for (let i = 1; i < 4; i++)
      b.box(x, -1.35 - i * 0.9, z, w - i * 1.3, 0.9, d - i * 1.3, i % 2 ? c.b : c.a);
  };
  isle(b, -3.3, 4, 8.4, 5.4);
  isle(b2, 3.7, -3.4, 7.6, 7.6);
  // the order counter: a little office with a hatch and a striped awning
  b.box(-6.1, 0.12, 2.4, 2.2, 2.5, 1.8, "#d9727a")
    .box(-6.1, 2.62, 2.4, 2.5, 0.25, 2.1, INK)
    .box(-6.1, 0.9, 3.32, 1.4, 1, 0.06, INK);
  for (let i = 0; i < 6; i++) b.box(-6.95 + i * 0.34, 2, 3.55, 0.34, 0.12, 0.6, i % 2 ? "#fffaf0" : ROSE);
  // the road of rollers
  b.box(-3.2, 0.12, 5, 8, 0.45, 1.7, "#5b7fa8");
  for (let i = 0; i < 20; i++) b.box(-7 + i * 0.4, 0.57, 5, 0.26, 0.06, 1.5, "#d9e6f2");
  // two carrier gates over it
  const gate = (x: number, q: string, name: string) => {
    b.box(x, 0.12, 3.95, 0.7, 2.7, 0.35, q)
      .box(x, 0.12, 6.05, 0.7, 2.7, 0.35, q)
      .box(x, 2.6, 5, 0.9, 0.85, 2.6, q)
      .box(x, 3.45, 5, 1.05, 0.14, 2.8, CREAM);
    const s = carve(name, k.text, 2.55, 0.8, "#fffaf0", "rgba(0,0,0,.25)", 800);
    s.rotation.y = Math.PI / 2;
    s.position.set(x + 0.47, 3.02, 5);
    g.add(s);
  };
  gate(-4.2, "#3f6fb5", "Bluedart");
  gate(-1.9, "#d9562f", "Bombino Exp");
  // the compliance desk: its arm reaches over the end of the road and stamps every parcel
  b.box(0.1, 0.12, 3.5, 0.75, 3.6, 0.5, "#6a4fa0")
    .box(0.1, 3.45, 4.2, 0.75, 0.45, 1.9, "#6a4fa0")
    .box(0.1, 3.9, 4.2, 0.9, 0.12, 2.05, CREAM);
  // cartons waiting by the counter
  const carton = () =>
    new Build()
      .soft(0, 0, 0, 0.95, 0.8, 0.95, "#d9a066", 0.05)
      .box(0, 0.8, 0, 0.2, 0.015, 0.95, "#f7e3bd")
      .box(0, 0.35, 0.48, 0.2, 0.46, 0.015, "#f7e3bd")
      .box(0.48, 0.2, 0.12, 0.015, 0.34, 0.42, "#fffaf0");
  // the landing strip, a pallet and the wall of numbers on the far side
  b2.box(2.2, 0.12, -1.2, 3.4, 0.05, 1.8, "#5b7fa8");
  for (let i = 0; i < 4; i++) b2.box(1 + i * 0.8, 0.17, -1.2, 0.44, 0.02, 0.12, "#fffaf0");
  // a pallet with everything that has arrived
  b2.box(4.6, 0.12, -1.2, 3, 0.18, 2.8, "#b98a5a");
  far.add(b2.mesh(k.mat));
  g.add(b.mesh(k.mat));
  const wall = board(k.mat, 7, 5.4, 0.5, INK, (q, w, h) => {
    q.fillStyle = "#fffaf0";
    q.fillRect(0, 0, w, h);
    q.fillStyle = INK;
    q.textBaseline = "middle";
    numbers.forEach((m, i) => {
      q.font = `800 ${h * 0.175}px ${k.text}`;
      q.fillText(m.value, w * (0.05 + i * 0.5), h * 0.15);
      q.font = `800 ${h * 0.1}px ${k.text}`;
      q.fillText(m.label, w * (0.05 + i * 0.5), h * 0.33);
    });
    q.fillStyle = "#f0e4d6";
    for (let i = 0; i < 3; i++) q.fillRect(w * 0.05, h * (0.48 + i * 0.165), w * 0.9, h * 0.1);
  });
  wall.position.set(3.7, 0.12, -6.4);
  far.add(wall);
  // three shipment lines on the wall that fill as the parcel moves
  const line = [ROSE, GOLD, "#4f9f98"].map((q, i) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(6.08, 0.5, 0.08).translate(3.04, 0, 0),
      mist(new THREE.MeshBasicMaterial({ color: q })),
    );
    m.position.set(3.7 - 3.04, 0.12 + 5.28 - 5.16 * (0.53 + i * 0.165), -6.1);
    far.add(m);
    return m;
  });
  const stack: V3[] = [
    [-4.7, 0.12, 2.4],
    [-3.6, 0.12, 2.4],
    [-4.2, 0.92, 2.4],
    [-2.4, 0.12, 2.5],
  ];
  for (const [x, y, z] of stack) {
    const m = carton().mesh(k.mat);
    m.position.set(x, y, z);
    m.rotation.y = x;
    g.add(m);
  }
  const arrived = [
    [3.8, 0.3, -1.9],
    [5, 0.3, -1.9],
    [4.4, 1.1, -1.9],
  ];
  for (const [x, y, z] of arrived) {
    const m = carton().mesh(k.mat);
    m.position.set(x, y, z);
    far.add(m);
  }
  const parcel = group(carton().mesh(k.mat)),
    queue = [0, 1].map(() => group(carton().mesh(k.mat)));
  parcel.scale.setScalar(1.25);
  // the cargo plane
  const pb = new Build(),
    col = "#fffaf0";
  pb.add(new THREE.CapsuleGeometry(0.62, 2.6, 6, 18).rotateZ(Math.PI / 2), col);
  pb.add(new THREE.BoxGeometry(1, 0.12, 5), ROSE, new THREE.Matrix4().makeTranslation(0.1, 0.32, 0));
  pb.add(new THREE.BoxGeometry(0.6, 0.1, 2), ROSE, new THREE.Matrix4().makeTranslation(-1.6, 0.2, 0));
  pb.add(new THREE.BoxGeometry(0.7, 1.1, 0.12), GOLD, new THREE.Matrix4().makeTranslation(-1.7, 0.85, 0));
  for (const z of [-1.5, 1.5])
    pb.add(
      new THREE.CapsuleGeometry(0.24, 0.7, 4, 12).rotateZ(Math.PI / 2),
      INK,
      new THREE.Matrix4().makeTranslation(0.4, 0.05, z),
    );
  for (let i = 0; i < 4; i++)
    pb.add(
      new THREE.BoxGeometry(0.22, 0.24, 0.04),
      "#5b8fc6",
      new THREE.Matrix4().makeTranslation(-0.7 + i * 0.5, 0.16, 0.62),
    );
  pb.add(
    new THREE.BoxGeometry(0.5, 0.26, 0.9),
    "#5b8fc6",
    new THREE.Matrix4().makeTranslation(1.45, 0.24, 0),
  );
  const plane = group(pb.mesh(k.mat));
  const stamp = new Build().soft(0, 0, 0, 0.9, 0.5, 0.9, GOLD).box(0, 0.5, 0, 0.3, 0.7, 0.3, INK).mesh(k.mat);
  const tick = face(1, 1, (q, w) => {
    q.fillStyle = "#2f8a6e";
    q.beginPath();
    q.roundRect(0, 0, w, w, 18);
    q.fill();
    q.strokeStyle = "#fffaf0";
    q.lineWidth = w * 0.14;
    q.beginPath();
    q.moveTo(w * 0.24, w * 0.52);
    q.lineTo(w * 0.44, w * 0.72);
    q.lineTo(w * 0.78, w * 0.3);
    q.stroke();
  });
  tick.rotation.x = -Math.PI / 2;
  tick.position.y = 0.83;
  tick.scale.setScalar(0.8);
  parcel.add(tick);
  g.add(parcel, ...queue, plane);
  g.add(stamp);
  const M = [0, 0.14, 0.32, 0.48, 0.74];
  const A = new THREE.Vector3(1.9, 1.35, 4.6),
    B = new THREE.Vector3(3.2, 1.0, -1.2).add(UP);
  // the way across: a line of dots that the plane leaves lit behind it
  const DOTS = 13,
    dots = new Crowd(new Build().ball(0, 0, 0, 0.13, "#ffffff"), k.mat, DOTS),
    over = (q: number, out: THREE.Vector3) => {
      out.lerpVectors(A, B, q);
      out.y += Math.sin(q * Math.PI) * 3.2;
      return out;
    },
    spot = new THREE.Vector3(),
    lit = Array<boolean>(DOTS).fill(false);
  dots.mesh.castShadow = false;
  g.add(dots.mesh);
  return {
    g,
    dur: 9,
    marks: M,
    part: parcel,
    grip: { on: parcel, at: [0, 0.4, 0.5] },
    labels: [
      { text: names[0], at: [-6.1, 3, 2.4], step: 0 },
      { text: names[1], at: [-4.2, 3.7, 5], step: 1 },
      { text: names[2], at: [0.1, 4.1, 3], step: 2 },
      { text: names[3], at: [0, 1.7, 0], on: plane, step: 3 },
      { text: names[4], at: [0.9, 5.7, -6.4], on: far, step: 4 },
    ],
    path: [
      [-7, 0.12, 6.5],
      [-0.2, 0.12, 3.1],
      [1.2 + UP.x, 0.12 + UP.y, -3.2 + UP.z, 1],
      [6.4 + UP.x, 0.12 + UP.y, -4.4 + UP.z],
    ],
    play: (p, t) => {
      const road = seg(p, 0.02, 0.31),
        load = seg(p, 0.42, 0.48),
        fly = seg(p, 0.49, 0.67),
        off = seg(p, 0.67, 0.73),
        out = seg(p, 0.94, 1);
      // the plane waits at the end of the road, crosses the gap in an arc and comes back at the end
      plane.position.lerpVectors(A, B, fly * (1 - out));
      plane.position.y += Math.sin(Math.min(fly, 1 - out) * Math.PI) * 3.2 + Math.sin(t * 1.6) * 0.07;
      plane.rotation.set(Math.sin(fly * Math.PI) * 0.25 * (1 - out), fly * 1.15 * (1 - out), 0);
      for (let i = 0; i < DOTS; i++) {
        const q = (i + 1) / (DOTS + 1);
        over(q, spot);
        dots.set(i, spot.x, spot.y, spot.z, p >= 1 || fly > q ? 1.25 : 0.7);
        if ((p >= 1 || fly > q) !== lit[i]) dots.color(i, (lit[i] = !lit[i]) ? ROSE : "#ffffff");
      }
      const px = -6.6 + road * 6.7 + load * 1.6;
      parcel.position.set(px, 0.63 + load * 1.2, 5 - load * 0.4);
      if (p > 0.48) parcel.position.set(plane.position.x - 0.2, plane.position.y + 0.55, plane.position.z);
      if (p > 0.67)
        parcel.position
          .set(3 + off * 1.4, 1.5 * (1 - off) + 0.3 * off + Math.sin(off * Math.PI), -1.2 + off * 0.5)
          .add(UP);
      parcel.scale.setScalar(p < 0.02 ? 0.01 + seg(p, 0, 0.02) * 1.2 : 1.2);
      tick.visible = p > 0.37;
      queue.forEach((m, i) => {
        const q = (t * 0.06 + i * 0.5) % 1;
        m.position.set(-6.8 + q * 5.6, 0.63, 5);
        m.scale.setScalar(Math.min(seg(q, 0, 0.06), 1 - seg(q, 0.94, 1)) + 1e-3);
        m.visible = p >= 1 || p < 0.0001;
      });
      const press = hop(p, 0.33, 0.41);
      stamp.position.set(0.1, 2.5 - press * 0.72, 5);
      line.forEach(
        (m, i) =>
          (m.scale.x = Math.max(
            0.02,
            [0.92, 0.7, 0.8][i] *
              (i === 1
                ? 0.35 + 0.65 * seg(p, 0.5, 0.9)
                : seg(p, M[4] + i * 0.03 - 0.02, M[4] + 0.12 + i * 0.03) * (p < M[4] - 0.02 ? 0 : 1) +
                  (p < M[4] - 0.02 ? 0.3 : 0)),
          )),
      );
    },
  };
}
