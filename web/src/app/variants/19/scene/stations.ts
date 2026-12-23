import * as THREE from "three";
import { ROLES, SKILLS } from "../../_shared/content";
import { rng } from "../../_shared/kit";
import { Build, carve, facets, mist, paint, type V3 } from "./lib";

/** x, y, z and 1 when the walker steps over a seam: two far edges that only meet on screen. */
export type P = [number, number, number, 1?];
export type Station = {
  g: THREE.Group;
  path: P[];
  /** the part you turn or slide. u = 0 (or a whole number when it turns) is where the path joins */
  part: THREE.Object3D;
  turns: boolean;
  /** where the round handle sits: a point on the object that moves */
  grip: { on: THREE.Object3D; at: V3 };
  move: (u: number, t: number) => void;
  ride?: boolean;
  tick?: (t: number, walk: number) => void;
};
export type Pal = { a: string; b: string; c: string; top: string; bot: string };
export const PAL: Pal[] = [
  { a: "#ee9a8a", b: "#fbe0b8", c: "#4a3a63", top: "#f8c4a9", bot: "#fdebcf" },
  { a: "#a8d5c2", b: "#f7dd9a", c: "#3f6f68", top: "#f3e3b4", bot: "#fdf4dc" },
  { a: "#f7dd9a", b: "#ee9c86", c: "#4a5f8f", top: "#8fbce2", bot: "#dcecf5" },
  { a: "#f4b8a0", b: "#f7dd9a", c: "#6a3f66", top: "#4a3a63", bot: "#d9899a" },
  { a: "#e58a9a", b: "#fbeed3", c: "#6d3a5e", top: "#f3cd7c", bot: "#fdf0cd" },
  { a: "#9a83b8", b: "#f7dd9a", c: "#43325c", top: "#f0b39c", bot: "#fbe3d0" },
  { a: "#fbf2e0", b: "#e58a9a", c: "#2f6a63", top: "#7fbfaa", bot: "#d5eedf" },
  { a: "#f7dd9a", b: "#fbf2dc", c: "#8d3f5c", top: "#e08394", bot: "#f9cdb9" },
  { a: "#a9cbe8", b: "#f4b8a0", c: "#3a2c58", top: "#54427a", bot: "#a68dbd" },
  { a: "#a8d5c2", b: "#e58a9a", c: "#4a3a63", top: "#a9cbe8", bot: "#f6e9dc" },
  { a: "#7b6399", b: "#f4b8a0", c: "#3b2b56", top: "#f4c08d", bot: "#fbe7c4" },
  { a: "#fbe6cf", b: "#e58a9a", c: "#4a3a63", top: "#2c2447", bot: "#9a6a92" },
];
const DARK = "#3b2b56",
  LEAF = "#5fa58f",
  WATER = "#5b9fd2";

/** font: the display face, for carving. text: the plain face, for names that must be read small. */
export type Ctx = { mat: THREE.Material; font: string; text: string };
const group = (...o: THREE.Object3D[]) => {
  const g = new THREE.Group();
  if (o.length) g.add(...o);
  return g;
};
const water = (list: { t: THREE.Texture; v: number }[], w: number, l: number) => {
  const t = paint(64, 128, (g) => {
    g.fillStyle = WATER;
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = "#a9d8f2";
    [
      [8, 10, 30],
      [30, 50, 38],
      [50, 84, 34],
      [18, 92, 20],
    ].forEach(([x, y, h]) => g.fillRect(x, y, 4, h));
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, l / 2.4);
  list.push({ t, v: 0.55 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mist(new THREE.MeshLambertMaterial({ map: t })));
  m.receiveShadow = true;
  return m;
};

/* 0. The gate: three straight beams that close into a triangle from one side only. */
function gate(c: Pal, k: Ctx): Station {
  const b = new Build(),
    s = 1.4,
    n = 9;
  b.box(0, -3, 0, 13, 3, 6, c.a).box(0, -3.6, 0, 14, 0.7, 7, c.b).box(0, 0, 0, 13.2, 0.16, 6.2, "#f9cbb2");
  b.stairs(-4.6, -3, 5.6, [0, 0, -1], 5, 2.2, 0.5, 0.5, c.b);
  b.tree(-5.6, 0.1, 2.2, 1.5, LEAF)
    .tree(-4.8, 0.1, 2.4, 1, LEAF)
    .tree(5.8, 0.1, 2.3, 1.3, LEAF)
    .tree(5.7, 0.1, -2.3, 2.3, LEAF);
  const g = group(b.mesh(k.mat));
  const l = carve("Uday Pratap", k.font, 8.4, 1.9, c.c, "#ffd9c4");
  l.position.set(1.1, -1.5, 3.02);
  g.add(l);
  const r = carve("Singh Parihar", k.font, 5.7, 1.4, "#2c1f44", "#f7b3a0");
  r.rotation.y = Math.PI / 2;
  r.position.set(6.52, -1.5, 0);
  g.add(r);
  const t = new Build(),
    y0 = 0.16,
    A = "#fbd66f",
    x0 = -n / 2;
  t.box(0, y0, 0, n + s, s, s, A);
  t.box(n / 2, y0 + s, 0, s, n - s, s, "#f4b8a0");
  t.box(n / 2, y0 + n, (n - 2 * s) / 2, s, s, n - s, "#e58a9a");
  // the last block has two sides cut away, so the first beam shows through it
  const e = s / 2,
    X = n / 2,
    Y = y0 + n,
    Z = n - 1.5 * s; // block spans z in [Z, Z+s]
  const q = (x: number, y: number, z: number): V3 => [X - e + x * s, Y + y * s, Z + z * s];
  t.add(
    facets([
      [q(0, 1, 0), q(0, 1, 1), q(1, 1, 1), q(1, 1, 0)],
      [q(1, 1, 1), q(1, 0, 0), q(1, 1, 0)],
    ]),
    "#e58a9a",
  );
  const beams = t.mesh(k.mat);
  beams.receiveShadow = false; // three clean tones, so nothing gives away which beam is nearer
  const tri = group(beams);
  g.add(tri);
  const top = y0 + s;
  return {
    g,
    part: tri,
    grip: { on: tri, at: [n / 2, y0 + 5.2, 0.75] },
    turns: true,
    ride: true,
    move: (u) => {
      tri.rotation.y = u * Math.PI * 2;
    },
    path: [
      [n / 2, top + n, 0.4],
      [n / 2, top + n, n - s],
      [x0, top, -s + s, 1],
      [n / 2 - 1.5, top, 0],
    ],
  };
}

/* 1. A garden in the air; the tower slides until its balcony meets the path. */
function garden(c: Pal, k: Ctx): Station {
  const b = new Build(),
    w: { t: THREE.Texture; v: number }[] = [];
  b.box(0, -1.4, 0, 12, 1.4, 12, c.a)
    .box(-3.2, 0, -3.2, 5.6, 1.6, 5.6, c.b)
    .box(-4.2, 1.6, -4.2, 3.6, 1.5, 3.6, c.a);
  b.box(2.8, 0, 3.6, 5.2, 0.35, 3.4, c.b);
  b.stairs(-3.2, 0, 1.4, [0, 0, -1], 4, 2, 0.4, 0.5, c.a);
  b.battlement(-3.2, 1.6, -3.2, 5.6, 5.6, c.b, 0.3);
  [
    [-5, 0, 4.8, 2.6],
    [-4, 0, 5.2, 1.7],
    [5.2, 0, -5, 3],
    [4.2, 0, -5.3, 2],
    [5.3, 0, -3.8, 1.6],
    [-5.3, 1.6, -1, 1.8],
    [-1, 1.6, -5.3, 2.1],
  ].forEach(([x, y, z, h]) => b.tree(x, y, z, h, LEAF));
  [
    [-5.4, 3.1, -3],
    [-3, 3.1, -5.4],
    [-5.1, 0, 2.6],
  ].forEach(([x, y, z]) => {
    b.box(x, y, z, 0.7, 0.4, 0.7, c.c);
    b.ball(x, y + 0.85, z, 0.55, "#e58a9a");
  });
  b.cyl(-4.3, 3.1, -4.3, 1, 2.4, "#f4b8a0");
  b.dome(-4.3, 5.5, -4.3, 1.15, "#e58a9a");
  b.cyl(-4.3, 6.6, -4.3, 0.05, 0.9, c.c);
  b.door(-4.3, 3.1, -3.27, "z", 0.7, 1.5, c.c);
  // path that leaves the lawn and ends in the air
  b.box(3, 0, 0.5, 6, 0.3, 1, "#fff4dd");
  const g = group(b.mesh(k.mat)),
    wa = water(w, 4.6, 2.8);
  wa.rotation.x = -Math.PI / 2;
  wa.position.set(2.8, 0.36, 3.6);
  g.add(wa);
  // balcony tower: the seam lies 5 steps nearer to the eye
  const t = new Build();
  t.box(-0.8, 0, -4.8, 2, 5.4, 2, "#f4b8a0")
    .box(-0.8, 5.4, -4.8, 2.3, 0.3, 2.3, "#fff4dd")
    .battlement(-0.8, 5.7, -4.8, 2.3, 2.3, "#f4b8a0", 0.3);
  t.door(-0.8, 3.4, -3.8, "z", 0.8, 1.5, c.c).door(0.2, 1.4, -4.8, "x", 0.7, 1.3, c.c);
  t.box(1.5, 0, -5, 2.4, 2.7, 1.4, "#e58a9a");
  t.cyl(-0.8, 5.7, -4.8, 0.7, 1.7, "#e58a9a", 0.02, 4);
  const tw = group(t.mesh(k.mat));
  tw.position.set(1, 0, 1.2);
  g.add(tw);
  return {
    g,
    part: tw,
    grip: { on: tw, at: [0.25, 4.3, -4.8] },
    turns: false,
    move: (u) => {
      tw.position.y = u;
    },
    tick: (ti) =>
      w.forEach((a) => {
        a.t.offset.y = ti * 0.12;
      }),
    path: [
      [-3.2, 0, 4.6],
      [-3.2, 0, 1.6],
      [-3.2, 1.6, -0.6],
      [-1.2, 1.6, -0.9],
      [0.1, 0.3, 0.5],
      [5.6, 0.3, 0.5],
    ],
  };
}

/** A small sailing boat that points along x. */
function boat(k: Ctx, hull: string, sail: string) {
  const b = new Build(),
    v = (x: number, y: number) => new THREE.Vector2(x, y),
    cut = (p: THREE.Vector2[], depth: number) =>
      new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth, bevelEnabled: false }).translate(
        0,
        0,
        -depth / 2,
      );
  b.add(cut([v(-0.95, 0.42), v(-0.7, 0), v(0.65, 0), v(1.15, 0.42)], 0.8), hull);
  b.box(0, 0.42, 0, 1.5, 0.05, 0.6, "#fff4dd").cyl(0.1, 0.42, 0, 0.05, 2.3, DARK);
  b.add(cut([v(0.2, 0.7), v(1, 0.7), v(0.2, 2.4)], 0.05), sail);
  b.add(cut([v(-0.8, 0.7), v(0, 0.7), v(0, 2.1)], 0.05), "#fff8ea");
  return group(b.mesh(k.mat));
}
/** Short waves on the two near sides of a square sea. */
function waves(b: Build, seed: number, from: number, to: number, c: string) {
  const r = rng(seed);
  for (let i = 0; i < 26; i++) {
    const a = (r() * 2 - 1) * (to - 0.4),
      e = from + r() * (to - from),
      l = 0.5 + r() * 0.7;
    if (i % 2) b.box(a, 0, e, l, 0.03, 0.09, c);
    else b.box(e, 0, a, 0.09, 0.03, l, c);
  }
}

/* 2. The harbour: the canal climbs back to the top of its own waterfall. */
function harbour(c: Pal, k: Ctx): Station {
  const b = new Build(),
    w: { t: THREE.Texture; v: number }[] = [],
    n = 7,
    s = 1.6,
    X = 3.6,
    Z = 3.6,
    Y = 1,
    h = 0.8;
  b.box(0, -1.2, 0, 13, 1.2, 13, WATER);
  b.box(-1, 0, -1, 9.6, 0.35, 9.6, c.a);
  // low channel: from the foot of the fall back along x, then along z
  b.box(X - n / 2, 0.3, Z, n + s, Y - 0.3 + h, s, c.a);
  b.box(X - n, 0.3, Z - n / 2 - s / 2 + 0.4, s, Y - 0.3 + h, n - s + 0.8, c.a);
  for (const x of [0.4, -2.6]) b.door(x, 0.35, Z + s / 2, "z", 0.8, 1.1, c.c);
  // pillar that carries the head of the fall
  const T = Y + n,
    q = (x: number, y: number, z: number): V3 => [X - s / 2 + x * s, T + y * h, Z - s / 2 + z * s];
  b.box(X, Y + h, Z, s * 0.98, n - h, s * 0.98, "#f4b8a0");
  b.add(
    facets([
      [q(1, 0, 1), q(1, 0, 0), q(1, 1, 0), q(1, 1, 1)],
      [q(0, 1, 0), q(0, 1, 1), q(1, 1, 1), q(1, 1, 0)],
    ]),
    c.a,
  );
  // warehouses and quay life
  b.box(-0.4, 0.35, -3, 3, 3.6, 2.6, c.b);
  const vault = new THREE.Shape();
  vault.absarc(0, 0, 1.45, 0, Math.PI, false);
  b.at(
    new THREE.ExtrudeGeometry(vault, { depth: 3.3, bevelEnabled: false, curveSegments: 18 }).translate(
      0,
      0,
      -1.65,
    ),
    -0.4,
    3.95,
    -3,
    "#d9727a",
    Math.PI / 2,
  );
  b.door(1.25, 3.95, -3, "x", 0.8, 1.05, "#fff0c4");
  b.door(-1, 0.35, -1.7, "z", 0.8, 1.6, c.c)
    .door(0.3, 0.35, -1.7, "z", 0.8, 1.6, c.c)
    .door(1.1, 0.35, -3, "x", 1, 1.8, c.c)
    .door(-0.4, 2.7, -1.7, "z", 0.6, 0.9, "#fff0c4");
  b.box(2.6, 0.35, -4, 1.6, 5.4, 1.6, "#fbeed3")
    .cyl(2.6, 5.75, -4, 1.2, 1.4, "#d9727a", 0.02, 4)
    .door(3.4, 3.6, -4, "x", 0.6, 1.2, c.c)
    .door(2.6, 3.6, -3.2, "z", 0.6, 1.2, c.c);
  [
    [2.4, 0.35, 0.8, "#e58a9a"],
    [2.4, 1.05, 0.8, c.a],
    [1.6, 0.35, 1, "#a8d5c2"],
    [2.6, 0.35, -0.1, "#4a5f8f"],
  ].forEach(([x, y, z, q2]) => b.box(x as number, y as number, z as number, 0.7, 0.7, 0.7, q2 as string));
  // foam round the quay, short waves, a jetty and two buoys
  b.box(-1, 0, -1, 10.1, 0.06, 10.1, "#bfe2f3").box(X, 0, Z, s + 0.9, 0.06, s + 0.9, "#bfe2f3");
  waves(b, 7, 4.9, 6.2, "#a9d8f2");
  b.box(-4.4, 0.3, 5, 1, 0.14, 2.6, "#c98f7a");
  for (const z of [4.4, 6.1]) for (const x of [-4.8, -4]) b.cyl(x, 0, z, 0.1, 0.62, c.c);
  for (const [x, z] of [
    [5.9, 5.9],
    [6, -5.9],
  ])
    b.cyl(x, 0, z, 0.3, 0.3, "#d9727a").cyl(x, 0.3, z, 0.22, 0.6, "#fff4dd", 0.05);
  // a crane at the water's edge
  b.box(3, 0.35, -1.1, 1, 0.5, 1, c.c)
    .box(3, 0.85, -1.1, 0.34, 4.3, 0.34, "#f3c04f")
    .box(3.9, 4.9, -1.1, 4.4, 0.26, 0.34, "#f3c04f")
    .box(2.1, 4.5, -1.1, 0.7, 0.5, 0.6, c.c)
    .box(3, 5.16, -1.1, 0.16, 0.7, 0.16, "#f3c04f");
  const g = group(b.mesh(k.mat)),
    b1 = boat(k, "#d9727a", "#f7dd9a"),
    b2 = boat(k, "#4a3a63", "#f4b8a0"),
    rope = new Build().box(0, -1, 0, 0.06, 1, 0.06, c.c).mesh(k.mat),
    load = group(new Build().box(0, -0.7, 0, 0.9, 0.7, 0.7, "#a8d5c2").mesh(k.mat));
  rope.position.set(5.7, 4.9, -1.1);
  load.position.set(5.7, 0, -1.1);
  b2.rotation.y = Math.PI / 2;
  g.add(b1, b2, load, rope);
  const put = (wd: number, l: number, x: number, y: number, z: number, ry: number) => {
    const m = water(w, wd, l);
    m.geometry.rotateX(-Math.PI / 2);
    m.rotation.y = ry;
    m.position.set(x, y, z);
    g.add(m);
    return m;
  };
  put(s * 0.66, n + 0.2, X - n / 2, Y + h + 0.02, Z, Math.PI / 2);
  put(s * 0.66, n - 0.4, X - n, Y + h + 0.03, Z - n / 2 + 0.2, 0);
  put(s * 0.66, s, X, T + h + 0.02, Z, 0);
  const fall = water(w, s * 0.62, n - 0.1);
  w[w.length - 1].v = 1.4;
  fall.rotation.y = Math.PI / 2;
  fall.position.set(X + s / 2 + 0.02, Y + h + (n - 0.1) / 2, Z);
  g.add(fall);
  const wh = new Build();
  for (let i = 0; i < 8; i++)
    wh.add(
      new THREE.BoxGeometry(0.7, 0.16, 1.25),
      i % 2 ? "#d9727a" : "#fbeed3",
      new THREE.Matrix4()
        .makeRotationX((i * Math.PI) / 4)
        .multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.62)),
    );
  wh.add(new THREE.TorusGeometry(1.2, 0.1, 8, 32).rotateY(Math.PI / 2), c.c);
  wh.add(new THREE.CylinderGeometry(0.2, 0.2, 1.1, 14).rotateZ(Math.PI / 2), c.c);
  const wheel = group(wh.mesh(k.mat));
  wheel.position.set(X + s / 2 + 0.6, 2.1, Z);
  g.add(wheel);
  const y = Y + h + 0.05;
  return {
    g,
    part: wheel,
    grip: { on: wheel, at: [0.6, 0, 0] },
    turns: true,
    move: (u, t) => {
      wheel.rotation.x = u * Math.PI * 2 + t * 0.7;
      // the wheel works the crane: one turn takes the crate up and down again
      const up = 0.5 - 0.5 * Math.cos(u * Math.PI * 2 + t * 0.35);
      load.children[0].position.y = 1.5 + up * 2.5;
      rope.scale.y = 3.4 - up * 2.5;
    },
    tick: (t) => {
      for (const a of w) a.t.offset.y = t * a.v;
      b1.position.set(0.6 + Math.sin(t * 0.17) * 2.2, Math.sin(t * 1.3) * 0.05 - 0.05, 5.6);
      b1.rotation.z = Math.sin(t * 1.1) * 0.05;
      b2.position.set(5.5, Math.sin(t * 1.2 + 2) * 0.05 - 0.05, -2.6 + Math.sin(t * 0.13 + 1) * 1.6);
      b2.rotation.z = Math.sin(t * 1.4) * 0.05;
    },
    path: [
      [X - 0.4, y, Z],
      [X - n, y, Z],
      [X - n, y, Z - n + s],
      [X, y + n, Z, 1],
      [X, y + n, Z],
    ],
  };
}

/* 3. The bell tower: its steps are the bars of a chart. */
function bell(c: Pal, k: Ctx): Station {
  const b = new Build(),
    cols = ["#e58a9a", "#f7dd9a", "#a8d5c2", "#a9cbe8"];
  b.box(0, -1.2, 0, 12, 1.2, 12, c.a).box(0, 0, 0, 11, 0.25, 11, c.b);
  b.box(-1.6, 0.25, -1.6, 4, 7.4, 4, c.a).box(-1.6, 7.65, -1.6, 4.6, 0.4, 4.6, c.b);
  for (const [x, z] of [
    [-3.3, -3.3],
    [0.1, -3.3],
    [-3.3, 0.1],
    [0.1, 0.1],
  ])
    b.box(x, 8.05, z, 0.42, 4.9, 0.42, c.a);
  b.box(-1.6, 12.9, -1.6, 4.4, 0.4, 4.4, c.b)
    .dome(-1.6, 13.3, -1.6, 1.75, "#e58a9a")
    .cyl(-1.6, 15, -1.6, 0.07, 1, "#f7dd9a");
  for (let i = 0; i < 8; i++) b.box(-3.1 + i, 0.25, 1.15 + 0.4, 0.94, 0.45 * (i + 1), 1.5, cols[i % 4]);
  for (let i = 0; i < 7; i++) b.box(4.65 - 0.4, 0.25, 0.4 - i, 1.5, 4.0 + 0.45 * i, 0.94, cols[(i + 1) % 4]);
  b.box(2.2, 6.9, -5.6 + 0.2, 5.4, 0.25, 1, c.b);
  for (const y of [3.6, 5.6]) {
    b.door(-2.4, y, 0.4, "z", 0.6, 1.3, c.c);
    b.door(-0.9, y, 0.4, "z", 0.6, 1.3, "#f7dd9a");
    b.door(0.4, y + 0.4, -2.2, "x", 0.6, 1.3, c.c);
  }
  b.cyl(-4.6, 0.25, 4.6, 0.8, 1, "#a8d5c2").ball(-4.6, 1.7, 4.6, 0.8, LEAF);
  b.cyl(4.8, 0.25, 4.8, 0.5, 0.7, "#a8d5c2").ball(4.8, 1.3, 4.8, 0.55, LEAF);
  const g = group(b.mesh(k.mat)),
    bl = new Build();
  bl.add(
    new THREE.LatheGeometry(
      [
        [0, 0],
        [0.5, -0.05],
        [0.68, -0.5],
        [0.78, -1.1],
        [1.1, -1.5],
        [1.08, -1.62],
        [0, -1.62],
      ]
        .map(([x, y]) => new THREE.Vector2(x, y))
        .reverse(),
      30,
    ),
    "#f3c04f",
  );
  bl.ball(0, -1.75, 0, 0.24, DARK).cyl(0, -0.05, 0, 0.1, 1.9, DARK);
  const be = group(bl.mesh(k.mat));
  be.position.set(-1.6, 11.1, -1.6);
  be.scale.setScalar(1.15);
  g.add(be);
  return {
    g,
    part: be,
    grip: { on: be, at: [0, -1.1, 0] },
    turns: false,
    move: (u) => {
      be.rotation.x = u * 0.5;
    },
    path: [
      [-3.1, 0.7, 1.55],
      [3.9, 3.85, 1.55],
      [4.25, 4.25, 0.4],
      [4.25, 6.95, -5.6 + 0.2],
      [0, 7.15, -5.4],
    ],
  };
}

/* 4. Four doors: go in at one, come out of the next. */
function doors(c: Pal, k: Ctx): Station {
  const b = new Build(),
    tint = ["#a8d5c2", "#f7dd9a", "#a9cbe8", "#f4b8a0"],
    spots: V3[] = [
      [-3.6, 0, 3],
      [3, 0, 1.6],
      [-3.6, 3, -2],
      [2, 5, -3.6],
    ];
  b.box(0, -1.4, 0, 12, 1.4, 12, c.a).box(-3.4, 0, -2.4, 4.4, 3, 5.6, c.b).box(2.2, 0, -4, 6, 5, 3.6, c.a);
  b.battlement(-3.4, 3, -2.4, 4.4, 5.6, c.b, 0.3);
  b.battlement(2.2, 5, -4, 6, 3.6, c.a, 0.3);
  b.arcade(2.2, 0, -2.15, "z", 5.6, 3.4, 0.4, 3, c.b);
  b.door(-2.4, 0, 0.4, "z", 1, 2, c.c).door(-4.3, 0, 0.4, "z", 1, 2, c.c);
  [
    [5.4, 0, 0.6, 2.2],
    [5.2, 0, 1.6, 1.4],
    [-5.2, 0, 5.2, 1.6],
    [4.6, 5, -5.2, 2],
  ].forEach(([x, y, z, h]) => b.tree(x, y, z, h, LEAF));
  // a chequered square, a fountain, and a line of flags from door to door
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 5; j++)
      if ((i + j) % 2 && !(i > 6 && j > 3))
        b.box(-4.9 + i * 1.2, 0, 1.05 + j * 1.1, 1.2, 0.025, 1.1, "#ee9fae");
  b.cyl(-0.6, 0, 4.1, 1, 0.42, c.b, 1, 8)
    .cyl(-0.6, 0.42, 4.1, 0.8, 0.03, WATER, 0.8, 8)
    .cyl(-0.6, 0.4, 4.1, 0.14, 0.75, c.b)
    .cyl(-0.6, 1.1, 4.1, 0.14, 0.14, c.b, 0.46, 12)
    .cyl(-0.6, 1.24, 4.1, 0.38, 0.03, "#a9d8f2", 0.38, 12);
  const flags = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.45, 3.1, 3),
    new THREE.Vector3(-0.3, 2.45, 2.3),
    new THREE.Vector3(1.85, 3.1, 1.6),
  ]);
  b.add(new THREE.TubeGeometry(flags, 20, 0.025, 5), DARK);
  for (let i = 0; i < 9; i++) {
    const p = flags.getPoint((i + 0.7) / 9.4);
    b.add(
      new THREE.CylinderGeometry(0.2, 0.01, 0.46, 3).scale(1, 1, 0.12).rotateY(0.31),
      [...tint, "#d9727a"][i % 5],
      new THREE.Matrix4().makeTranslation(p.x, p.y - 0.25, p.z),
    );
  }
  const g = group(),
    leaves: THREE.Object3D[] = [];
  spots.forEach(([x, y, z], i) => {
    b.box(x - 0.85, y, z, 0.3, 2.5, 0.6, "#fff4dd")
      .box(x + 0.85, y, z, 0.3, 2.5, 0.6, "#fff4dd")
      .box(x, y + 2.5, z, 2.3, 0.75, 0.75, tint[i])
      .box(x, y, z + 0.8, 1.7, 0.1, 1, tint[i]);
    b.box(x, y, z - 0.24, 1.4, 2.5, 0.06, "#6d3a5e");
    const d = new Build();
    d.box(0.7, 0, 0, 1.4, 2.46, 0.12, tint[(i + 1) % 4]);
    d.ball(1.18, 1.2, 0.12, 0.1, DARK);
    const l = group(d.mesh(k.mat));
    l.position.set(x - 0.7, y + 0.02, z + 0.2);
    leaves.push(l);
    g.add(l);
    const n = carve(ROLES.find((r) => r.id === "akin")!.cities![i], k.font, 2.1, 0.6, DARK, "#ffffff");
    n.position.set(x, y + 2.87, z + 0.39);
    g.add(n);
  });
  g.add(b.mesh(k.mat));
  const all = group(...leaves);
  g.add(all);
  const o = [0, 0, 0, 0],
    pt: P[] = [
      [-3.6, 0.1, 4.8],
      [-3.6, 0.1, 3],
      [3, 0.1, 1.6, 1],
      [3, 0.1, 4],
      [3, 0.1, 1.6],
      [-3.6, 3.1, -2, 1],
      [-3.6, 3.1, -0.4],
      [-3.6, 3.1, -2],
      [2, 5.1, -3.6, 1],
      [2, 5.1, -2.6],
    ];
  return {
    g,
    part: all,
    grip: { on: leaves[0], at: [0.8, 1.3, 0.1] },
    turns: true,
    path: pt,
    move: (u) => {
      const f = u - Math.floor(u);
      leaves.forEach((l, i) => {
        o[i] = Math.max(0, Math.sin(Math.min(1, Math.max(0, f * 1.6 - i * 0.2)) * Math.PI));
        l.rotation.y = -0.55 - o[i] * 1.35;
      });
    },
  };
}

const gear = (r: number, n: number, c: string, hub: string) => {
  const b = new Build();
  b.add(new THREE.CylinderGeometry(r, r, 0.4, 36).rotateX(Math.PI / 2), c);
  for (let i = 0; i < n; i++)
    b.add(
      new THREE.BoxGeometry(0.42, 0.46, 0.4),
      c,
      new THREE.Matrix4()
        .makeRotationZ((i / n) * Math.PI * 2)
        .multiply(new THREE.Matrix4().makeTranslation(0, r + 0.12, 0)),
    );
  b.add(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.46, 30).rotateX(Math.PI / 2), hub);
  for (let i = 0; i < 3; i++)
    b.add(
      new THREE.BoxGeometry(r * 1.3, 0.24, 0.52),
      c,
      new THREE.Matrix4().makeRotationZ((i * Math.PI) / 3),
    );
  return b;
};
/* 5. An old engine room feeds a new tower. */
function engineRoom(c: Pal, k: Ctx): Station {
  const b = new Build();
  b.box(0, -1.4, 0, 12.4, 1.4, 11, c.a).box(-2.4, 0, -1.6, 6.4, 3.8, 5, "#7b5f86");
  b.box(-2.4, 3.8, -1.6, 6.8, 0.35, 5.4, c.c);
  for (const x of [-4.6, -3, -1.4]) {
    b.cyl(x, 4.15, -3, 0.42, 2.6, "#d9727a");
    b.cyl(x, 6.75, -3, 0.55, 0.25, c.c);
  }
  b.door(-4.9, 0, 0.9, "z", 1, 2.1, c.c);
  b.box(3.9, 0, -2.6, 2.6, 10, 2.6, "#fbeed3")
    .box(3.9, 10, -2.6, 3, 0.35, 3, c.b)
    .cyl(3.9, 10.35, -2.6, 1.2, 1.7, "#e58a9a", 0.02, 4);
  for (let i = 0; i < 5; i++)
    for (const a of [-0.6, 0.6]) {
      b.door(3.9 + a, 1.6 + i * 1.6, -1.3, "z", 0.55, 1, (i + (a > 0 ? 1 : 0)) % 3 ? "#f3c04f" : c.c);
      b.door(5.2, 1.6 + i * 1.6, -2.6 + a, "x", 0.55, 1, i % 2 ? "#f3c04f" : c.c);
    }
  const pipe = (p: V3[], q: string) => {
    for (let i = 0; i < p.length - 1; i++) {
      const A = new THREE.Vector3(...p[i]),
        B = new THREE.Vector3(...p[i + 1]),
        d = B.clone().sub(A),
        m = new THREE.Matrix4().compose(
          A.clone().add(B).multiplyScalar(0.5),
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
          new THREE.Vector3(1, 1, 1),
        );
      b.add(new THREE.CylinderGeometry(0.22, 0.22, d.length(), 14), q, m);
      b.ball(...p[i + 1], 0.32, c.c);
    }
  };
  pipe(
    [
      [0.8, 2.6, -1.8],
      [1.8, 2.6, -1.8],
      [1.8, 5, -1.8],
      [2.6, 5, -1.8],
    ],
    c.b,
  );
  pipe(
    [
      [0.8, 1.2, -2.8],
      [2.6, 1.2, -2.8],
    ],
    "#e58a9a",
  );
  b.box(0.4, 0, 3.4, 9.6, 0.3, 1.2, "#fff4dd");
  b.tree(-5.2, 0, 4.6, 1.8, LEAF);
  b.tree(5.4, 0, 4.7, 2.3, LEAF);
  b.stairs(5.2, 0.3, 2.8, [0, 0, -1], 6, 1.2, 0.27, 0.45, "#fff4dd", 0);
  const g = group(b.mesh(k.mat)),
    a = group(gear(1.45, 12, "#f3c04f", c.c).mesh(k.mat)),
    d = group(gear(0.95, 8, "#e58a9a", "#fbeed3").mesh(k.mat));
  a.position.set(-2.7, 2, 1.15);
  d.position.set(-0.35, 1.35, 1.15);
  const gears = group(a, d);
  g.add(gears);
  const lift = new Build();
  lift.box(0, 0, 0, 0.9, 0.7, 0.3, "#a8d5c2");
  const li = group(lift.mesh(k.mat));
  g.add(li);
  return {
    g,
    part: gears,
    grip: { on: gears, at: [-2.7, 2, 1.5] },
    turns: true,
    move: (u, t) => {
      a.rotation.z = -u * Math.PI * 2 - t * 0.25;
      d.rotation.z = (u * Math.PI * 2 + t * 0.25) * 1.5 + 0.2;
      li.position.set(3.9, 1 + (0.5 - 0.5 * Math.cos(u * 6.283 + t * 0.5)) * 7.6, -1.1);
    },
    path: [
      [-4, 0.3, 3.4],
      [4.6, 0.3, 3.4],
      [5.2, 0.4, 2.8],
      [5.2, 1.95, 0],
    ],
  };
}

/* 6. A lock whose bridge is the key. */
function lock(c: Pal, k: Ctx): Station {
  const b = new Build(),
    ring = (r1: number, r0: number, h: number) => {
      const s = new THREE.Shape();
      s.absarc(0, 0, r1, 0, Math.PI * 2, false);
      const o = new THREE.Path();
      o.absarc(0, 0, r0, 0, Math.PI * 2, true);
      s.holes.push(o);
      return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 40 }).rotateX(
        -Math.PI / 2,
      );
    };
  b.box(0, -2, 0, 13, 1.2, 13, "#cfe6d8").at(ring(6.3, 4.6, 0.8), 0, -0.8, 0, c.a);
  b.cyl(0, -0.8, 0, 4.6, 0.25, WATER, 4.6, 44).cyl(0, -0.6, 0, 1.3, 0.62, c.a);
  for (const [x, z, r] of [
    [-5.4, 0, "x"],
    [0, -5.4, "z"],
  ] as const) {
    b.box(x, 0, z, r === "x" ? 1.6 : 3, 4.6, r === "x" ? 3 : 1.6, "#f1b6b0");
    b.box(x, 4.6, z, r === "x" ? 2 : 3.4, 0.35, r === "x" ? 3.4 : 2, c.a);
    b.battlement(x, 4.95, z, r === "x" ? 2 : 3.4, r === "x" ? 3.4 : 2, c.a, 0.3);
    b.door(x + (r === "x" ? 0.8 : 0), 0, z + (r === "x" ? 0 : 0.8), r, 1.2, 2.6, c.c);
  }
  // a keyhole tower behind
  b.box(-4.6, 0, -4.6, 3.2, 7.6, 3.2, c.a)
    .dome(-4.6, 7.6, -4.6, 1.6, c.b)
    .cyl(-4.6, 9.1, -4.6, 0.06, 0.9, c.c);
  b.at(new THREE.CircleGeometry(0.55, 28), -4.6, 6.1, -2.98, c.c);
  b.box(-4.6, 4.6, -3, 0.45, 1.3, 0.06, c.c);
  b.at(new THREE.CircleGeometry(0.55, 28), -2.98, 6.1, -4.6, c.c, Math.PI / 2);
  b.box(-3, 4.6, -4.6, 0.06, 1.3, 0.45, c.c);
  b.tree(5.6, -0.8, 5.6, 2.2, LEAF);
  b.tree(-5.8, -0.8, 5.6, 1.8, LEAF);
  b.tree(5.8, -0.8, -5.6, 2.6, LEAF);
  const g = group(b.mesh(k.mat)),
    y = new Build();
  y.box(0.4, 0.02, 0, 9, 0.34, 0.95, "#f3c04f");
  y.at(ring(1.55, 0.75, 0.34), 0, 0.03, 0, "#e9ab3a");
  y.at(ring(1.2, 0.55, 0.34), -3.6, 0.05, 0, "#f3c04f");
  y.box(3.4, 0.02, 0.8, 0.5, 0.34, 0.9, "#f3c04f")
    .box(4.4, 0.02, 0.9, 0.6, 0.34, 1.1, "#f3c04f")
    .box(2.4, 0.02, 0.7, 0.5, 0.34, 0.7, "#f3c04f");
  const key = group(y.mesh(k.mat));
  g.add(key);
  return {
    g,
    part: key,
    grip: { on: key, at: [-3.6, 0.5, 0] },
    turns: true,
    ride: false,
    move: (u) => {
      key.rotation.y = u * Math.PI * 2;
    },
    path: [
      [-5, 0, 0],
      [-4.4, 0.38, 0],
      [4.4, 0.38, 0],
      [5.4, 0, 0],
      [4.2, 0, 3.6],
      [0, 0, 5.4],
    ],
  };
}

/* 7. A sundial, and a sprint round its rim. */
function dial(c: Pal, k: Ctx): Station {
  const b = new Build();
  b.cyl(0, -1.6, 0, 6.6, 1.1, c.c, 6.6, 48)
    .cyl(0, -0.5, 0, 6.2, 0.5, c.a, 6.2, 48)
    .cyl(0, 0, 0, 4.9, 0.3, c.b, 4.9, 48);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2,
      l = i % 2 ? 0.5 : 0.95;
    b.add(
      new THREE.BoxGeometry(l, 0.06, i % 2 ? 0.1 : 0.2),
      c.c,
      new THREE.Matrix4()
        .makeRotationY(a)
        .multiply(new THREE.Matrix4().makeTranslation(4.7 - l / 2, 0.32, 0)),
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.78 + i * 0.118),
      h = 2 + (i % 2) * 0.9 + (i === 4 ? 1.8 : 0);
    const x = Math.cos(a) * 5.55,
      z = Math.sin(a) * 5.55;
    b.box(x, 0, z, 0.8, h, 0.8, i % 2 ? "#e58a9a" : "#f4b8a0");
    b.cyl(x, h, z, 0.6, 0.7, i === 4 ? "#f3c04f" : c.c, 0.02, 4);
  }
  // the running track: lane marks round the rim and a chequered line where the sprint ends
  const mark = (a: number, r: number, w: number, d: number, q: string) =>
    b.add(
      new THREE.BoxGeometry(w, 0.04, d),
      q,
      new THREE.Matrix4().makeRotationY(-a).multiply(new THREE.Matrix4().makeTranslation(r, 0.01, 0)),
    );
  for (let i = 0; i < 34; i++) mark(Math.PI * (-0.3 + i * 0.03), 5.55, 0.07, 0.3, "#fff8ea");
  for (let i = 0; i < 12; i++)
    mark(
      Math.PI * 0.08 + (i % 2) * 0.05,
      4.98 + i * 0.1,
      0.2,
      0.28,
      i % 4 === 0 || i % 4 === 3 ? DARK : "#fff8ea",
    );
  const g = group(b.mesh(k.mat)),
    n = new Build();
  n.add(
    new THREE.ExtrudeGeometry(
      new THREE.Shape([new THREE.Vector2(-2.2, 0), new THREE.Vector2(2.4, 0), new THREE.Vector2(-2.2, 5.2)]),
      { depth: 0.5, bevelEnabled: false },
    ).translate(0, 0.3, -0.25),
    "#e58a9a",
  );
  // a gold ridge along the edge that throws the shadow
  n.add(
    new THREE.BoxGeometry(Math.hypot(4.6, 5.2), 0.2, 0.7)
      .rotateZ(-Math.atan2(5.2, 4.6))
      .translate(0.12, 2.92, 0),
    "#f3c04f",
  );
  n.cyl(0, 0.3, 0, 1, 0.3, "#f3c04f");
  n.ball(-2.2, 5.6, 0, 0.42, "#f3c04f");
  const gn = group(n.mesh(k.mat));
  g.add(gn);
  const path: P[] = Array.from({ length: 27 }, (_, i) => {
    const a = Math.PI * (0.68 - (i / 26) * 1.02);
    return [Math.cos(a) * 5.55, 0, Math.sin(a) * 5.55];
  });
  return {
    g,
    part: gn,
    grip: { on: gn, at: [-2.2, 5.6, 0] },
    turns: true,
    move: (u) => {
      gn.rotation.y = u * Math.PI * 2 + 0.6;
    },
    path,
  };
}

/* 8. Fifty flights, side by side, one landing. */
function fifty(c: Pal, k: Ctx): Station {
  const b = new Build(),
    tint = ["#a9cbe8", "#c7dff0"],
    warm = ["#f4b8a0", "#f7dd9a"];
  b.box(0, -1.4, 0, 12, 1.4, 12.6, c.a);
  for (let r = 0; r < 5; r++) {
    const z0 = 5.2 - r * 2.2,
      y0 = r * 1.5;
    for (let i = 0; i < 10; i++) {
      const x = -4.95 + i * 1.1;
      b.stairs(x, y0, z0, [0, 0, -1], 5, 1.04, 0.3, 0.3, (r === 2 ? warm : tint)[(i + r) % 2], 0);
    }
    b.box(0, 0, z0 - 1.85, 11.04, y0 + 1.5, 0.7, "#fbeed3");
  }
  b.box(0, 0, -5.9, 11.04, 9.4, 0.7, c.a);
  for (let i = 0; i < 10; i++) b.door(-4.95 + i * 1.1, 7.5, -5.55, "z", 0.6, 1.3, i === 4 ? "#f3c04f" : DARK);
  b.battlement(0, 9.4, -5.9, 11.04, 0.7, c.a, 0.3);
  const g = group(b.mesh(k.mat)),
    rn = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.62, 12).translate(0, 0.31, 0), k.mat, 50);
  rn.castShadow = true;
  rn.frustumCulled = false;
  rn.geometry.setAttribute(
    "color",
    new THREE.BufferAttribute(new Float32Array(rn.geometry.attributes.position.count * 3).fill(1), 3),
  );
  const col = new THREE.Color(),
    m = new THREE.Matrix4();
  for (let i = 0; i < 50; i++) rn.setColorAt(i, col.set(["#e58a9a", "#4a3a63", "#f3c04f"][i % 3]));
  g.add(rn);
  // the runners are tiny, so whole flights can be grabbed: unseen slabs over the lower steps
  const slabs = new Build();
  for (let r = 0; r < 5; r++) slabs.box(0, r * 1.5, 4.7 - r * 2.2, 11, 1.4, 1, DARK);
  const grab = slabs.mesh(k.mat);
  grab.visible = false;
  g.add(grab);
  return {
    g,
    part: grab,
    grip: { on: g, at: [0.55, 3.7, 0.65] },
    turns: true,
    move: (u) => {
      const f = u - Math.floor(u);
      for (let i = 0; i < 50; i++) {
        const r = Math.floor(i / 10),
          x = i % 10,
          q = Math.min(1, Math.max(0, f * 1.8 - x * 0.08)),
          e = q < 0.5 ? q * 2 : 2 - q * 2,
          st = Math.floor(e * 5);
        m.makeTranslation(
          -4.95 + x * 1.1,
          r * 1.5 +
            (e > 0 ? 0.3 * Math.min(5, st + 1) : 0.3) +
            Math.abs(Math.sin(e * 15)) * 0.14 * (e > 0 ? 1 : 0),
          5.2 - r * 2.2 - 0.15 - e * 1.3,
        );
        rn.setMatrixAt(i, m);
      }
      rn.instanceMatrix.needsUpdate = true;
    },
    path: [
      [-0.55, 0, 5.9],
      [-0.55, 0.3, 5.05],
      [-0.55, 7.5, -5.1],
    ],
  };
}

/* 9. Two courtyards, each the mirror of the other. */
function mirror(c: Pal, k: Ctx): Station {
  const make = (tw: boolean) => {
    const b = new Build(),
      A = tw ? c.b : c.a,
      B = tw ? "#fbe6cf" : "#fbf2dc",
      D = tw ? "#8d3f5c" : "#2f6a63";
    b.box(3.7, -1.3, -1.6, 5.8, 1.3, 8.4, A).box(3.7, 0, -1.6, 5.2, 0.2, 7.8, B);
    b.box(3.7, 0, -5.2, 5.4, 4.4, 1, A).battlement(3.7, 4.4, -5.2, 5.4, 1, A, 0.3);
    for (const x of [2.2, 3.7, 5.2]) b.door(x, 0.2, -4.7, "z", 0.95, 2.6, D);
    b.cyl(5.9, 0.2, 1.8, 0.4, 0.4, B).tree(5.7, 0.2, 1.8, 2.4, LEAF);
    b.box(3.9, 0.2, -1, 1.9, 0.4, 1.9, A).box(3.9, 0.6, -1, 1.4, 0.05, 1.4, WATER);
    return b.mesh(k.mat);
  };
  const flip = new THREE.Matrix4().set(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
  const mirrorGeo = (m: THREE.Mesh) => {
    m.geometry.applyMatrix4(flip);
    const p = m.geometry;
    for (const n of ["position", "normal", "color"]) {
      const a = p.attributes[n] as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i += 3)
        for (let j = 0; j < 3; j++) {
          const t = a.getComponent(i + 1, j);
          a.setComponent(i + 1, j, a.getComponent(i + 2, j));
          a.setComponent(i + 2, j, t);
        }
    }
    return m;
  };
  const tower = (tw: boolean) => {
    const b = new Build(),
      A = tw ? c.b : c.a;
    b.box(0, -1.2, 0, 1.8, 7.4, 1.8, A)
      .box(0, 6.2, 0, 2.2, 0.3, 2.2, "#fbf2dc")
      .cyl(0, 6.5, 0, 0.95, 1.8, c.c, 0.02, 4)
      .door(0, 4, 0.9, "z", 0.7, 1.4, c.c)
      .door(0.9, 4, 0, "x", 0.7, 1.4, c.c)
      .door(0, 1.4, 0.9, "z", 0.7, 1.4, "#f3c04f")
      .door(0.9, 1.4, 0, "x", 0.7, 1.4, "#f3c04f");
    return group(b.mesh(k.mat));
  };
  const t1 = tower(false),
    t2 = tower(true),
    g = group(make(false), mirrorGeo(make(true))),
    both = group(t1, t2);
  g.add(both);
  t1.position.set(1.6, 0, -4.9);
  t2.position.set(-4.9, 0, 1.6);
  const w = new Build();
  w.box(-1.6, -1.3, -1.6, 4.6, 1.3, 4.6, "#cdbfe0")
    .cyl(-1.6, 0, -1.6, 1.3, 0.5, "#fbf2dc")
    .ball(-1.6, 1.6, -1.6, 0.95, "#f3c04f");
  g.add(w.mesh(k.mat));
  return {
    g,
    part: both,
    grip: { on: t1, at: [0, 5, 0.9] },
    turns: false,
    move: (u) => {
      t1.position.y = u;
      t2.position.y += (u - t2.position.y) * 0.12;
    },
    path: [
      [3.7, 0.2, -4.2],
      [2, 0.2, -2.6],
      [2, 0.2, 1.2],
      [5, 0.2, 1.2],
      [5.6, 0.2, -2.6],
      [5.2, 0.2, -4.2],
    ],
  };
}

/** A wall with a pointed top. */
function windowShape(w: number, h: number, arch: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - arch);
  s.quadraticCurveTo(w / 2, h - arch * 0.3, 0, h);
  s.quadraticCurveTo(-w / 2, h - arch * 0.3, -w / 2, h - arch);
  s.closePath();
  return s;
}
const LEAD = "#3b2b56";
/** Rings of wedge-shaped glass around (x, y), like a rose window. */
function rose(
  q: CanvasRenderingContext2D,
  x: number,
  y: number,
  r0: number,
  r1: number,
  rings: number,
  cols: string[],
) {
  const step = (r1 - r0) / rings;
  q.lineWidth = 4;
  q.strokeStyle = LEAD;
  for (let i = 0; i < rings; i++) {
    const n = 12 + i * 4,
      a = r0 + step * i;
    for (let j = 0; j < n; j++) {
      const t0 = ((j + (i % 2) / 2) / n) * Math.PI * 2,
        t1 = t0 + (Math.PI * 2) / n;
      q.beginPath();
      q.arc(x, y, a, t0, t1);
      q.arc(x, y, a + step, t1, t0, true);
      q.closePath();
      q.fillStyle = cols[(j * 2 + i) % cols.length];
      q.fill();
      q.stroke();
    }
  }
  q.beginPath();
  q.arc(x, y, r0, 0, Math.PI * 2);
  q.fillStyle = "#fff3c9";
  q.fill();
  q.stroke();
}
/** One wall of coloured glass: a rose under the arch, the group title, then a pane for every name. */
function glass(k: Ctx, title: string, items: string[], w: number, h: number, arch: number, hues: string[]) {
  const s = 104,
    W = Math.round(w * s),
    H = Math.round(h * s);
  return paint(W, H, (q) => {
    const side = 22, // the strip of small tiles down each edge
      room = W - side * 2 - 26,
      small = 50;
    q.fillStyle = LEAD;
    q.fillRect(0, 0, W, H);
    rose(q, W / 2, arch * s, 26, W * 0.72, 6, hues);
    // a long name takes two lines rather than a smaller size
    q.font = `800 ${small}px ${k.text}`;
    const rows = items.map((n) => {
      const cut = n.lastIndexOf(" ");
      return q.measureText(n).width > room * 1.12 && cut > 0 ? [n.slice(0, cut), n.slice(cut + 1)] : [n];
    });
    const top = arch * s + 8,
      weight = rows.reduce((a, r) => a + (r.length > 1 ? 1.55 : 1), 1.25),
      unit = (H - top - 8) / weight;
    const line = (t: string, y: number, size: number, font: string) => {
      q.font = font.replace("#", `${size}px`);
      const m = q.measureText(t).width;
      if (m > room) q.font = font.replace("#", `${(size * room) / m}px`);
      q.fillText(t, W / 2, y + size * 0.05);
    };
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.fillStyle = LEAD;
    q.fillRect(0, top - 8, W, unit * 1.25 + 8);
    q.fillStyle = "#fff0cf";
    line(title, top + unit * 0.6, Math.min(unit * 0.84, 74), `# ${k.font}`);
    let y = top + unit * 1.25;
    rows.forEach((r, i) => {
      const rh = unit * (r.length > 1 ? 1.55 : 1);
      q.fillStyle = hues[i % 3];
      q.fillRect(side + 5, y, W - side * 2 - 10, rh - 5);
      q.fillStyle = "rgba(255,255,255,.3)"; // light caught in the upper left of each pane
      q.beginPath();
      q.moveTo(side + 5, y);
      q.lineTo(W * 0.42, y);
      q.lineTo(W * 0.3, y + rh - 5);
      q.lineTo(side + 5, y + rh - 5);
      q.fill();
      const tiles = Math.round(rh / 26);
      for (let j = 0; j < tiles; j++)
        for (const x of [2, W - side]) {
          q.fillStyle = hues[(i * 2 + j + 1) % hues.length];
          q.fillRect(x, y + (j * rh) / tiles, side - 2, rh / tiles - 4);
        }
      q.fillStyle = "#2c1f44";
      const size = Math.min(unit * 0.62, small);
      r.forEach((t, j) =>
        line(t, y + (rh - 5) / 2 + (j - (r.length - 1) / 2) * size * 1.12, size, `800 # ${k.text}`),
      );
      y += rh;
    });
  });
}
/* 10. Five walls of coloured glass, one per group, every name in its own pane. */
function mosaic(c: Pal, k: Ctx): Station {
  const b = new Build();
  b.box(0, -1.3, 0, 12.4, 1.3, 12.4, c.a).box(0, 0, 0, 11.9, 0.2, 11.9, "#fff1da");
  for (let i = 0; i < 11; i++) {
    const a = -5.4 + i * 1.08; // a border of tiles along the two near edges
    b.box(a, 0.2, 5.7, 0.9, 0.03, 0.3, i % 2 ? "#e58a9a" : "#f3c04f");
    b.box(5.7, 0.2, a, 0.3, 0.03, 0.9, i % 2 ? "#a9cbe8" : "#a8d5c2");
  }
  const hues = [
    ["#a8d5c2", "#d3eddd", "#83bfa8", "#f7dd9a", "#5fa58f"],
    ["#f7dd9a", "#fcefc4", "#efc565", "#f4b8a0", "#e59a5c"],
    ["#a9cbe8", "#d4e6f5", "#86b4db", "#f7dd9a", "#5b8fc6"],
    ["#f0a3ae", "#fad3d6", "#e58a9a", "#f7dd9a", "#c96580"],
    ["#c9b5e2", "#e5daf2", "#ad93cf", "#f4b8a0", "#8468ad"],
  ];
  // a room open towards the eye: two walls on each side of the far corner, a low one in front. x, z, width, height, arch, faces x
  const at = [
    [-5.4, 2.95, 5.2, 7.3, 1.5, 1],
    [-5.4, -2.45, 5.2, 8.4, 1.5, 1],
    [2, 2.7, 4.6, 4.7, 1.2, 0],
    [-2.45, -5.4, 5.2, 8.4, 1.5, 0],
    [2.95, -5.4, 5.2, 7.3, 1.5, 0],
  ];
  const g = group(),
    walls: THREE.Group[] = [];
  SKILLS.forEach((sk, i) => {
    const [x, z, w, h, arch, side] = at[i],
      map = glass(k, sk.title, sk.items, w, h, arch, hues[i]),
      frame = new Build(),
      pane = new THREE.ShapeGeometry(windowShape(w, h, arch), 16),
      uv = pane.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) / w + 0.5, uv.getY(j) / h);
    frame.add(
      new THREE.ExtrudeGeometry(windowShape(w + 0.34, h + 0.26, arch), {
        depth: 0.44,
        bevelEnabled: false,
        curveSegments: 16,
      }).translate(0, 0, -0.46),
      i % 2 ? "#d9727a" : c.a,
    );
    // lit from behind, so the glass keeps its colour whichever way the wall faces
    const face = new THREE.Mesh(pane, mist(new THREE.MeshBasicMaterial({ map }))),
      light = new THREE.Mesh(
        new THREE.PlaneGeometry(w, 3.4),
        mist(new THREE.MeshBasicMaterial({ map: spill(hues[i]), transparent: true, depthWrite: false })),
      );
    face.position.set(0, 0.05, 0.01);
    light.geometry.rotateX(-Math.PI / 2);
    light.position.set(0, 0.02 + i * 0.002, 1.72);
    const wg = group(frame.mesh(k.mat), face, light);
    wg.position.set(x, 0.2, z);
    wg.rotation.y = side ? Math.PI / 2 : 0;
    wg.userData.r = wg.rotation.y;
    walls.push(wg);
  });
  const all = group(...walls);
  g.add(all);
  b.tree(5, 0.2, 4.9, 1.5, LEAF).tree(5.1, 0.2, 4, 1, LEAF);
  g.add(b.mesh(k.mat));
  return {
    g,
    part: all,
    grip: { on: walls[3], at: [1.9, 0.9, 0.1] },
    turns: true,
    move: (u) => {
      const f = u - Math.floor(u);
      walls.forEach((w, i) => {
        const q = Math.min(1, Math.max(0, f * 1.8 - i * 0.18));
        w.rotation.y = (w.userData.r as number) + q * q * (3 - 2 * q) * Math.PI * 2;
      });
    },
    path: [
      [-3.6, 0.2, 5],
      [-3.4, 0.2, -3.2],
      [4.8, 0.2, -3.2],
      [4.9, 0.2, 1.4],
    ],
  };
}
/** The coloured light a wall of glass throws on the floor, fading out away from it. */
const spill = (hues: string[]) =>
  paint(256, 168, (q) => {
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 6; x++) {
        q.fillStyle = hues[(x * 2 + y * 3) % hues.length];
        q.fillRect(6 + x * 41, y * 33.6, 38, 31);
      }
    const g = q.createLinearGradient(0, 0, 0, 168);
    g.addColorStop(0, "rgba(0,0,0,.85)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    q.globalCompositeOperation = "destination-in";
    q.fillStyle = g;
    q.fillRect(0, 0, 256, 168);
  });

/** The endless stair: 14 steps up, and the last one meets the first. */
export const LOOP: P[] = [];
/* 11. The summit light on its rock, with the endless stair at its foot. */
function summit(c: Pal, k: Ctx): Station {
  const b = new Build(),
    s = 1.4,
    r = (3 * s) / 14,
    ox = 1.5,
    oz = 1.5,
    y0 = 1.3;
  b.box(0, -1.3, 0, 13, 1.3, 13, "#46549a")
    .box(-0.35, 0, -0.35, 11.5, 0.07, 11.5, "#a9b8e8")
    .box(-0.35, 0, -0.35, 11.1, 0.3, 11.1, "#8f76a8")
    .box(-0.35, 0.3, -0.35, 10.9, 0.12, 10.9, "#d8c0d2");
  waves(b, 23, 5.55, 6.3, "#8fa3dd");
  // the rock and the tower, ring on ring
  const tx = -3.9,
    tz = -3.9,
    ty = 2.2,
    n = 6,
    seg = 1.15;
  b.box(tx, 0.4, tz, 4, 1.8, 4, "#a386b4").box(tx, ty, tz, 3.7, 0.15, 3.7, "#d8c0d2");
  b.box(tx + 2.4, 0.4, tz - 0.6, 1.2, 1, 2, "#8f76a8").box(tx - 0.6, 0.4, tz + 2.4, 2, 1, 1.2, "#8f76a8");
  for (let i = 0; i < n; i++) {
    const at = (q: number) => 1.45 - (q / n) * 0.5;
    b.cyl(tx, ty + 0.1 + i * seg, tz, at(i), seg, i % 2 ? c.b : c.a, at(i + 1), 36);
  }
  const deck = ty + 0.1 + n * seg;
  b.cyl(tx, deck, tz, 1.45, 0.28, c.c).cyl(tx, deck + 1.75, tz, 1.2, 1.2, c.b, 0.02);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785;
    b.cyl(tx + Math.cos(a) * 0.98, deck + 0.28, tz + Math.sin(a) * 0.98, 0.05, 1.5, c.c);
    b.cyl(tx + Math.cos(a) * 1.35, deck + 0.28, tz + Math.sin(a) * 1.35, 0.03, 0.5, c.a);
  }
  b.at(new THREE.TorusGeometry(1.35, 0.04, 6, 36).rotateX(Math.PI / 2), tx, deck + 0.78, tz, c.a);
  const lampY = deck + 1;
  for (const [y, z] of [
    [3.4, 1.42],
    [5.7, 1.26],
    [8, 1.09],
  ])
    b.door(tx, y, tz + z, "z", 0.42, 0.8, "#ffd97a").door(tx + z, y - 1.1, tz, "x", 0.42, 0.8, "#ffd97a");
  b.tree(4.4, 0.4, -4.9, 2.6, "#6d9f97")
    .tree(3.2, 0.4, -5.2, 1.7, "#6d9f97")
    .tree(-5, 0.4, 4.2, 2, "#6d9f97")
    .tree(-4.2, 0.4, 4.7, 1.3, "#6d9f97");
  // endless stair: -x 2, -z 2, +x 5, +z 5
  const dirs: [number, number, number][] = [
    [-1, 0, 2],
    [0, -1, 2],
    [1, 0, 5],
    [0, 1, 5],
  ];
  let x = ox,
    z = oz,
    i = 0;
  const steps: V3[] = [[x, y0, z]];
  for (const [dx, dz, n] of dirs)
    for (let j = 0; j < n; j++) {
      x += dx * s;
      z += dz * s;
      i++;
      steps.push([x, y0 + i * r, z]);
    }
  const tread = "#fff0dc",
    body = "#f0a898",
    lip = 0.2;
  for (let j = 0; j < 13; j++) {
    const [a, y, d] = steps[j];
    b.box(a, y - 1.1, d, s, 1.1 - lip, s, body).box(a, y - lip, d, s, lip, s, tread);
  }
  {
    const [a, y, d] = steps[13],
      e = s / 2;
    const side = (y0: number, y1: number): V3[] => [
      [a + e, y1, d + e],
      [a + e, y0, d + e],
      [a + e, y0, d - e],
      [a + e, y1, d - e],
    ];
    const flat: V3[] = [
      [a - e, y, d - e],
      [a - e, y, d + e],
      [a + e, y, d + e],
      [a + e, y, d - e],
    ];
    b.add(facets([flat, side(y - lip, y)]), tread).add(facets([side(y - 1.1, y - lip)]), body);
  }
  for (const j of [0, 4]) {
    const [a, y, d] = steps[j];
    b.box(a, 0, d, 0.55, y - 1.1, 0.55, "#8f76a8");
  }
  for (const j of [9, 12]) {
    const [a, y, d] = steps[j];
    b.box(a, 0, d, 0.55, y - 1.1, 0.55, "#8f76a8");
  }
  LOOP.length = 0;
  steps.slice(0, 14).forEach((p) => LOOP.push([...p] as P));
  LOOP.push([steps[0][0], steps[0][1], steps[0][2], 1]);
  const g = group(b.mesh(k.mat)),
    lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 20, 14),
      new THREE.MeshBasicMaterial({ color: "#fff0b8" }),
    );
  lamp.position.set(tx, lampY, tz);
  g.add(lamp);
  // the light thins out along the beam; it is brightest right at the lamp
  const fade = paint(4, 128, (q) => {
      const l = q.createLinearGradient(0, 128, 0, 0);
      l.addColorStop(0, "rgba(255,240,184,.62)");
      l.addColorStop(1, "rgba(255,240,184,0)");
      q.fillStyle = l;
      q.fillRect(0, 0, 4, 128);
    }),
    glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: paint(128, 128, (q) => {
          const l = q.createRadialGradient(64, 64, 4, 64, 64, 64);
          l.addColorStop(0, "rgba(255,236,170,.75)");
          l.addColorStop(1, "rgba(255,236,170,0)");
          q.fillStyle = l;
          q.fillRect(0, 0, 128, 128);
        }),
        depthWrite: false,
        depthTest: false,
      }),
    );
  glow.position.copy(lamp.position);
  glow.scale.setScalar(6);
  g.add(glow);
  const cone = (d: number) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(2, 0.35, 13, 28, 1, true).rotateZ(-Math.PI / 2).translate(6.9, 0, 0),
      new THREE.MeshBasicMaterial({
        map: fade,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.rotation.y = d;
    return m;
  };
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 1.6, 3, 12),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  const beam = group(cone(0), cone(Math.PI), hit),
    moored = boat(k, "#d9727a", "#f7dd9a");
  g.add(moored);
  beam.position.set(tx, lampY, tz);
  g.add(beam);
  return {
    g,
    part: hit,
    grip: { on: beam, at: [4.6, 0, 0] },
    turns: true,
    move: (u, t) => {
      beam.rotation.y = u * Math.PI * 2 + t * 0.25 + 0.9;
      moored.position.set(-1.2 + Math.sin(t * 0.12) * 1.6, Math.sin(t * 1.3) * 0.05 - 0.05, 5.95);
      moored.rotation.z = Math.sin(t * 1.1) * 0.05;
    },
    path: LOOP.slice(),
  };
}

export const builders: ((c: Pal, k: Ctx) => Station)[] = [
  gate,
  garden,
  harbour,
  bell,
  doors,
  engineRoom,
  lock,
  dial,
  fifty,
  mirror,
  mosaic,
  summit,
];
