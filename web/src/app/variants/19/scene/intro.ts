/* The first two floors: the waterfall that feeds itself, and the tower with a room for each thing Uday does. */
import * as THREE from "three";
import { CAPABILITIES } from "../../_shared/content";
import { Build, Crowd, board, carve, facets, hop, pawn, pop, seg, type V3 } from "./lib";
import {
  CORAL,
  CREAM,
  GOLD,
  INK,
  ROSE,
  group,
  toEye,
  water,
  type Ctx,
  type Pal,
  type Station,
} from "./station";

const TEAL = "#3f9c97",
  SAND = "#fbe3bf",
  SHADE = "#f3a58d";

/** A paper boat that points along -x. */
const paperBoat = (k: Ctx, sail: string) => {
  const b = new Build(),
    v = (x: number, y: number) => new THREE.Vector2(x, y),
    cut = (p: THREE.Vector2[], d: number) =>
      new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth: d, bevelEnabled: false }).translate(
        0,
        0,
        -d / 2,
      );
  b.add(cut([v(-0.62, 0.3), v(-0.42, 0), v(0.42, 0), v(0.62, 0.3)], 0.5), "#fffaf0");
  b.add(cut([v(-0.34, 0.3), v(0.34, 0.3), v(0, 0.95)], 0.1), sail);
  return b.mesh(k.mat);
};

/* 0. Three straight channels that close into a triangle from one side only: the water runs level, and falls. */
export function waterfall(c: Pal, k: Ctx): Station {
  const b = new Build(),
    w: { t: THREE.Texture; v: number }[] = [],
    n = 10,
    s = 1.9,
    X = 4.95,
    Z = 4.95,
    Y = 2.9,
    h = 0.75,
    T = Y + n;
  // the island: a carved plinth, a paved court, steps down to the front
  b.box(0, -2.4, 0, 14, 2.4, 14, c.a)
    .box(0, -2.75, 0, 14.6, 0.5, 14.6, c.b)
    .box(0, 0, 0, 14.3, 0.22, 14.3, "#ffd9c0");
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 10; j++)
      if ((i + j) % 2) b.box(-6.3 + i * 1.4, 0.22, -6.3 + j * 1.4, 1.36, 0.03, 1.36, "#f9c4aa");
  // the two level channels stand on open arches
  const wall = (x: number, z: number, along: "x" | "z", len: number, arches: number) =>
    b.arcade(x, 0.22, z, along === "x" ? "z" : "x", len, Y - 0.22, s * 0.92, arches, SAND, 0.62, 0.8);
  wall(X - n / 2, Z, "x", n + s, 6);
  wall(X - n, Z - n / 2, "z", n - s + 0.8, 5);
  b.box(X - n / 2, Y, Z, n + s, h, s, CORAL).box(X - n / 2, Y - 0.16, Z, n + s + 0.1, 0.16, s + 0.14, GOLD);
  b.box(X - n, Y, Z - n / 2 - s / 2 + 0.4, s, h, n - s + 0.8, CORAL);
  b.box(X - n, Y - 0.16, Z - n / 2, s + 0.14, 0.16, n - s + 0.6, GOLD);
  // the tower that carries the head of the fall
  b.box(X, Y + h, Z, s * 0.98, n - h, s * 0.98, SHADE);
  for (let i = 0; i < 5; i++) {
    const y = Y + h + 0.5 + i * 1.72;
    b.door(X, y, Z + s * 0.49, "z", 0.62, 1.15, i % 2 ? "#ffe39a" : INK).box(
      X,
      y - 0.12,
      Z + s * 0.49 + 0.08,
      0.9,
      0.1,
      0.2,
      SAND,
    );
  }
  // its head has two sides cut away, so the end of the channel shows through and seems to join
  const q = (x: number, y: number, z: number): V3 => [X - s / 2 + x * s, T + y * h, Z - s / 2 + z * s];
  b.add(
    facets([
      [q(1, 0, 1), q(1, 0, 0), q(1, 1, 0), q(1, 1, 1)],
      [q(0, 1, 0), q(0, 1, 1), q(1, 1, 1), q(1, 1, 0)],
    ]),
    CORAL,
  );
  // a domed gatehouse over the corner of the channel
  const cx = X - n,
    y1 = Y + h;
  for (const [x, z] of [
    [-0.8, -0.8],
    [0.8, -0.8],
    [-0.8, 0.8],
    [0.8, 0.8],
  ])
    b.box(cx + x, y1, Z + z, 0.32, 2.1, 0.32, CREAM);
  b.box(cx, y1 + 2.1, Z, 2.2, 0.3, 2.2, CREAM)
    .cyl(cx, y1 + 2.4, Z, 1, 0.35, SAND)
    .dome(cx, y1 + 2.75, Z, 1.02, TEAL)
    .cyl(cx, y1 + 3.7, Z, 0.05, 0.7, GOLD)
    .ball(cx, y1 + 4.4, Z, 0.13, GOLD);
  // the palace behind: three blocks, a round tower and a stair up from the court
  b.box(2.9, 0.22, -4.1, 6, 4.4, 4.6, SAND).box(2.9, 4.62, -4.1, 6.3, 0.26, 4.9, CREAM);
  b.battlement(2.9, 4.88, -4.1, 6.2, 4.8, CREAM, 0.3);
  b.box(4.4, 4.88, -4.8, 2.8, 2.9, 2.8, SHADE).box(4.4, 7.78, -4.8, 3.1, 0.24, 3.1, CREAM);
  b.dome(4.4, 8.02, -4.8, 1.35, GOLD).cyl(4.4, 9.3, -4.8, 0.05, 0.8, INK);
  b.cyl(0.9, 4.88, -4.9, 0.95, 3.8, ROSE, 0.9)
    .cyl(0.9, 8.68, -4.9, 1.15, 0.24, CREAM)
    .cyl(0.9, 8.92, -4.9, 1.05, 1.7, TEAL, 0.03, 32);
  for (let i = 0; i < 4; i++) {
    b.door(0.7 + i * 1.45, 2.5, -1.8, "z", 0.66, 1.25, i === 2 ? "#ffe39a" : INK);
    b.door(5.9, 2.5, -5.6 + i * 1.05, "x", 0.6, 1.25, i === 1 ? "#ffe39a" : INK);
  }
  b.door(4.4, 5.6, -3.4, "z", 0.8, 1.5, INK).door(5.8, 5.6, -4.8, "x", 0.8, 1.5, "#ffe39a");
  b.door(0.9, 6.3, -3.99, "z", 0.5, 1.1, "#ffe39a");
  b.arcade(2.9, 0.22, -1.6, "z", 6, 1.9, 0.5, 4, CREAM, 0.68, 0.84);
  b.stairs(6.2, 0.22, 2.2, [0, 0, -1], 9, 1.3, 0.3, 0.42, CREAM, 0.22);
  // awnings on the palace
  for (let i = 0; i < 3; i++) b.box(1.35 + i * 1.45, 3.9, -1.62, 0.95, 0.1, 0.42, i % 2 ? GOLD : ROSE);
  const g = group(b.mesh(k.mat));
  const front = carve("Uday Pratap", k.font, 8.6, 1.9, c.c, "#ffd9c4");
  front.position.set(0, -1.15, 7.02);
  const side = carve("Singh Parihar", k.font, 8.8, 1.9, "#2c1f44", "#f7b3a0");
  side.rotation.y = Math.PI / 2;
  side.position.set(7.02, -1.15, 0);
  g.add(front, side);
  const put = (m: THREE.Mesh, x: number, y: number, z: number, ry: number) => {
    m.geometry.rotateX(-Math.PI / 2);
    m.rotation.y = ry;
    m.position.set(x, y, z);
    g.add(m);
  };
  put(water(w, s * 0.66, n + 0.2), X - n / 2, Y + h + 0.02, Z, Math.PI / 2);
  put(water(w, s * 0.66, n - 0.4), X - n, Y + h + 0.03, Z - n / 2 + 0.2, 0);
  put(water(w, s * 0.66, s), X, T + h + 0.02, Z, 0);
  const fall = water(w, s * 0.62, n - 0.1, 1.5);
  fall.rotation.y = Math.PI / 2;
  fall.position.set(X + s / 2 + 0.02, Y + h + (n - 0.1) / 2, Z);
  g.add(fall);
  // foam where the water lands, and boats that ride the loop for ever
  const foam = new Crowd(new Build().ball(0, 0, 0, 0.26, "#ffffff"), k.mat, 14);
  g.add(foam.mesh);
  // people crossing the court under the arches
  const folk = new Crowd(pawn(0.95), k.mat, 9);
  for (let i = 0; i < 9; i++) folk.color(i, [ROSE, TEAL, GOLD, "#7d5aa6", "#fffaf0"][i % 5]);
  g.add(folk.mesh);
  const boats = [ROSE, GOLD, TEAL, CORAL, "#8f76c0", ROSE, GOLD].map((q) => paperBoat(k, q));
  g.add(...boats);
  const L = [n + s / 2, n, s / 2, n], // back along x, along z, over the edge, down
    total = L.reduce((a, d) => a + d);
  return {
    g,
    dur: 1.6,
    marks: [],
    labels: [],
    path: [
      [X - 0.2, y1, Z + s * 0.42],
      [X - n - 0.7, y1, Z + s * 0.42],
      [X - n - 0.7, y1, Z - n + s],
    ],
    play: (kk, t) => {
      for (const a of w) a.t.offset.y = t * a.v;
      for (let i = 0; i < 14; i++) {
        const p = (t * 0.8 + i * 0.37) % 1;
        foam.set(
          i,
          X + s / 2 - 0.1 + ((i * 7) % 5) * 0.09,
          y1 + 0.05 + Math.sin(p * Math.PI) * 0.4,
          Z - 0.6 + (i % 7) * 0.2,
          0.5 + Math.sin(p * Math.PI) * 0.7,
        );
      }
      for (let i = 0; i < 9; i++) {
        const go = (t * (0.35 + (i % 3) * 0.08) + i * 2.3) % 20, // to and fro between the stair and the front
          a = go < 10 ? go : 20 - go,
          x = -2.6 + (i % 5) * 1.5 + Math.sin(i) * 0.4;
        folk.set(
          i,
          i % 2 ? x : -3 + a * 0.85,
          0.25 + Math.abs(Math.sin(t * 6 + i)) * 0.07,
          i % 2 ? -0.9 + a * 0.42 : 0.4 + (i % 4) * 0.8,
        );
      }
      boats.forEach((o, i) => {
        let d = (t * 1.15 + hop(kk, 0, 1) * 3 + (i * total) / boats.length) % total;
        const bob = Math.sin(t * 2 + i) * 0.03;
        o.rotation.set(0, 0, 0);
        if (d < L[0]) o.position.set(X + s / 2 - d, y1 + bob, Z);
        else if ((d -= L[0]) < L[1]) {
          // the last stretch is drawn nearer to the eye, at the same place on screen: the seam of the trick
          const near = d > L[1] - s ? n : 0;
          o.position.set(X - n + near, y1 + bob + near, Z - d + near);
          o.rotation.y = -Math.PI / 2;
        } else if ((d -= L[1]) < L[2]) {
          o.position.set(X + d, T + h + bob, Z);
          o.rotation.y = Math.PI;
        } else {
          d -= L[2];
          o.position.set(X + s / 2 + 0.12, T + h - d, Z);
          o.rotation.set(0, Math.PI, -Math.PI / 2);
        }
      });
    },
  };
}

/* 1. A tower with four rooms that slide out like drawers, one for each thing he does. */
export function rooms(c: Pal, k: Ctx): Station {
  const b = new Build(),
    tx = -1.8,
    tz = -1.8;
  b.cyl(0, -1.2, 0, 7.2, 1.2, c.a, 7.2, 56).cyl(0, 0, 0, 6.8, 0.2, c.b, 6.8, 56);
  // a ring of paving, each stone against the next
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2,
      s = new THREE.Shape();
    s.absarc(0, 0, 6.5, a, a + 0.1572, false).absarc(0, 0, 5.2, a + 0.1572, a, true);
    b.slab(s, 0, 0.2, 0, 0.04, i % 2 ? "#fff3cf" : "#f3b79a");
  }
  b.box(tx, 0.2, tz, 4.6, 10.4, 4.6, "#f6b79b").box(tx, 10.6, tz, 5, 0.35, 5, CREAM);
  b.battlement(tx, 10.95, tz, 4.9, 4.9, CREAM, 0.34);
  b.cyl(tx, 10.95, tz, 1.5, 1.5, ROSE).cyl(tx, 12.45, tz, 1.75, 0.22, CREAM).dome(tx, 12.67, tz, 1.5, TEAL);
  b.cyl(tx, 14.1, tz, 0.06, 1, GOLD).ball(tx, 15.1, tz, 0.16, GOLD);
  for (let i = 0; i < 5; i++) b.box(tx, 0.2 + i * 2.55, tz, 4.75, 0.14, 4.75, CREAM);
  // every room has its own dark doorway; small windows between them
  for (let i = 0; i < 4; i++) {
    const y = 1.35 + i * 2.35;
    if (i % 2)
      b.door(tx + 2.3, y, tz, "x", 2.7, 2, INK)
        .door(tx - 1.3, y + 0.3, tz + 2.3, "z", 0.55, 1.1, "#ffe9a8")
        .door(tx + 1.3, y + 0.3, tz + 2.3, "z", 0.55, 1.1, INK);
    else
      b.door(tx, y, tz + 2.3, "z", 2.7, 2, INK)
        .door(tx + 2.3, y + 0.3, tz - 1.3, "x", 0.55, 1.1, INK)
        .door(tx + 2.3, y + 0.3, tz + 1.3, "x", 0.55, 1.1, "#ffe9a8");
  }
  const g = group(b.mesh(k.mat));
  const cols = ["#8fc9b4", "#f7cf6b", "#e8899a", "#8fbce2"],
    trays = CAPABILITIES.map((_, i) => {
      const side = i % 2, // 0 slides along +z, 1 along +x
        t = new Build();
      t.box(0, 0, 0, 3.7, 0.4, 4.6, cols[i]).box(0, 0.4, 0, 3.4, 0.05, 4.4, "#fff8e6");
      t.box(-1.75, 0.4, 0, 0.2, 0.4, 4.6, cols[i]).box(1.75, 0.4, 0, 0.2, 0.4, 4.6, cols[i]);
      t.box(0, 0.4, 2.2, 3.7, 0.4, 0.2, cols[i]);
      const o = group(t.mesh(k.mat));
      o.rotation.y = side ? Math.PI / 2 : 0;
      g.add(o);
      return o;
    });
  // Product: a browser window and a phone
  const site = board(k.mat, 2.1, 1.5, 0.18, INK, (q, W, H) => {
    q.fillStyle = "#fffaf0";
    q.fillRect(0, 0, W, H);
    q.fillStyle = ROSE;
    q.fillRect(0, 0, W, H * 0.2);
    q.fillStyle = "#8fc9b4";
    q.fillRect(W * 0.08, H * 0.32, W * 0.38, H * 0.56);
    q.fillStyle = INK;
    for (let i = 0; i < 4; i++)
      q.fillRect(W * 0.55, H * (0.34 + i * 0.14), W * (i % 2 ? 0.26 : 0.36), H * 0.06);
  });
  site.position.set(-0.4, 0.45, -0.3);
  const phone = board(k.mat, 0.85, 1.5, 0.16, INK, (q, W, H) => {
    q.fillStyle = GOLD;
    q.fillRect(0, 0, W, H);
    q.fillStyle = "#fffaf0";
    for (let i = 0; i < 3; i++) q.fillRect(W * 0.14, H * (0.12 + i * 0.26), W * 0.72, H * 0.2);
  });
  phone.position.set(1, 0.45, 0.9);
  trays[0].add(site, phone);
  // Automation: a grid of machines that move as one
  const pistons = new Crowd(new Build().soft(0, 0, 0, 0.52, 0.6, 0.52, "#ffffff", 0.06), k.mat, 15);
  for (let i = 0; i < 15; i++) pistons.color(i, i % 2 ? CORAL : "#5b7fc0");
  trays[1].add(pistons.mesh);
  // Reverse engineering: a sealed box lifted apart, layer by layer
  const layers = [
    new Build().soft(0, 0, 0, 2.2, 0.5, 2.2, INK),
    new Build()
      .soft(0, 0, 0, 1.9, 0.18, 1.9, TEAL, 0.04)
      .box(-0.45, 0.18, -0.3, 0.6, 0.16, 0.6, GOLD)
      .box(0.45, 0.18, 0.35, 0.5, 0.16, 0.7, CREAM)
      .box(0.5, 0.18, -0.5, 0.4, 0.16, 0.4, ROSE),
    new Build().soft(0, 0, 0, 2.2, 0.36, 2.2, "#6a5290"),
  ].map((x) => x.mesh(k.mat));
  trays[2].add(...layers);
  // Language models: a question goes in, a chart comes out
  const ask = board(k.mat, 1.15, 1.05, 0.2, INK, (q, W, H) => {
    q.fillStyle = "#fffaf0";
    q.fillRect(0, 0, W, H);
    q.fillStyle = INK;
    q.font = `800 ${H * 0.85}px ${k.text}`;
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.fillText("?", W / 2, H * 0.55);
  });
  ask.position.set(-0.9, 0.45, 0.9);
  ask.rotation.y = -Math.PI / 4;
  const bars = [0.6, 1, 0.8, 1.5].map((q, i) => {
    const m = new Build().box(0, 0, 0, 0.42, q, 0.42, [ROSE, GOLD, TEAL, CORAL][i]).mesh(k.mat);
    m.position.set(-0.3 + i * 0.5, 0.45, -0.7);
    return m;
  });
  trays[3].add(ask, ...bars);
  const at = CAPABILITIES.map((_, i) => 0.14 + i * 0.215);
  return {
    g,
    dur: 9,
    marks: at,
    part: trays[0],
    grip: { on: trays[0], at: [0, 0.6, 2.3] },
    labels: ["Product", "Automation", "Reverse engineering", "LLM systems"].map((text, i) => ({
      text,
      at: [0, i === 2 ? 3.6 : 2.5, 0.4],
      on: trays[i],
      step: i,
    })),
    path: [
      [4.6, 0.2, 4.2],
      [2.6, 0.2, 5.4],
      [-0.6, 0.2, 6],
    ],
    play: (p, t) => {
      trays.forEach((o, i) => {
        const y = 0.9 + i * 2.35,
          out = p < 0.12 ? 1 - seg(p, 0, 0.12) : pop(p, at[i], at[i] + 0.12),
          d = -0.6 + out * 5.1;
        o.position.set(tx + (i % 2 ? d : 0), y, tz + (i % 2 ? 0 : d));
      });
      phone.position.y = 0.45 + Math.max(0, Math.sin(t * 1.6)) * 0.14;
      for (let i = 0; i < 15; i++)
        pistons.set(
          i,
          -1.1 + (i % 3) * 1.1,
          0.45 + Math.max(0, Math.sin(t * 4)) * 0.35,
          -1.5 + Math.floor(i / 3) * 0.78,
        );
      const lift = 0.55 + 0.45 * Math.sin(t * 0.9);
      layers[0].position.set(0, 0.45, 0);
      layers[1].position.set(0, 1 + lift * 0.45, 0);
      layers[2].position.set(0, 1.25 + lift * 1.1, 0);
      bars.forEach((m, i) => (m.scale.y = 0.65 + 0.35 * Math.sin(t * 1.3 + i * 1.1)));
    },
  };
}
