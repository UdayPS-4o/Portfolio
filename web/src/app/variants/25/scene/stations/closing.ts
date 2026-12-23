import * as THREE from "three";
import { EDUCATION, PERSON, SKILLS } from "../../../_shared/content";
import { clamp, damp } from "../../../_shared/kit";
import { TIMELINE } from "../../../_shared/story";
import {
  BLUE,
  GREEN,
  INK,
  MAGENTA,
  ORANGE,
  RED,
  VIOLET,
  YELLOW,
  type Builder,
  type Pick,
  type Sign,
} from "../kit";
import { createCat, createTrain } from "../train";
import { ease, rails } from "./parts";

const SKILL_COLOR = [BLUE, GREEN, "#e39a00", MAGENTA, VIOLET];

/** Skills: the network map as an object. Five lines, every skill a named stop. */
export const skills: Builder = ({ kit, sfx, step }) => {
  const g = new THREE.Group(),
    C = SKILL_COLOR;
  // the map lies on a large white table, tilted towards the visitor
  const map = new THREE.Group();
  g.add(map);
  map.rotation.x = -0.24;
  const W = 21.6,
    H = 15.4;
  kit.box(map, W + 0.9, H + 0.9, 0.7, INK, 0, -H / 2 - 0.45, -0.95, 0.35);
  kit.box(map, W, H, 0.4, kit.mat("#ffffff", { rough: 0.55 }), 0, -H / 2, -0.7, 0.2);
  kit.slab(g, 160, 0.4, 100, kit.tiles("#8f74ef", 4, 4, false), 0, -9.4, 0, 6).castShadow = false;
  const tick = kit.many(
      map,
      new THREE.CylinderGeometry(0.24, 0.24, 0.3, 26).rotateX(Math.PI / 2),
      kit.mat("#ffffff", { rough: 0.3 }),
      40,
    ),
    ring = kit.many(
      map,
      new THREE.CylinderGeometry(0.34, 0.34, 0.22, 26).rotateX(Math.PI / 2),
      kit.mat(INK, { rough: 0.4 }),
      40,
    );
  const lines: {
      group: THREE.Group;
      car: THREE.Group;
      xAt: (k: number) => number;
      top: number;
      gap: number;
    }[] = [],
    stops: { line: number; x: number; y: number; scale: number; name: string; tag: THREE.Object3D }[] = [],
    picks: Pick[] = [];
  let lit = 0,
    idle = 0;
  const choose = (i: number, by = true) => {
    lit = i;
    step(i);
    if (by) {
      idle = -8;
      sfx.note(i);
    }
  };
  // land and river, as on every city map
  kit.panel(
    map,
    W - 0.3,
    H - 0.3,
    60,
    (c, w, h) => {
      c.fillStyle = "#fbf9f2";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#e6f3dc";
      c.beginPath();
      c.roundRect(w * 0.42, h * 0.56, w * 0.2, h * 0.36, 60);
      c.fill();
      c.strokeStyle = "#c9e8f8";
      c.lineWidth = 92;
      c.lineJoin = "round";
      c.beginPath();
      c.moveTo(-60, h * 0.72);
      c.lineTo(w * 0.24, h * 0.72);
      c.lineTo(w * 0.42, h * 0.42);
      c.lineTo(w * 0.7, h * 0.42);
      c.lineTo(w * 0.86, h * 0.84);
      c.lineTo(w + 80, h * 0.84);
      c.stroke();
    },
    0,
    0,
    -0.49,
  );
  const colW = 4.2;
  SKILLS.forEach((s, li) => {
    const group = new THREE.Group();
    map.add(group);
    const x0 = -W / 2 + 0.72 + li * colW,
      n = s.items.length,
      top = 5.0,
      gap = Math.min(1.46, 11.4 / Math.max(1, n - 1)),
      bend = Math.floor((n - 1) / 2) + 0.5,
      jog = [0.55, 0.55, 0.5, 0.45, 0.45][li];
    /** every line runs down, steps aside at 45 degrees halfway, and runs on */
    const xAt = (k: number) => x0 + jog * clamp(((k - bend) * gap) / jog + 0.5);
    const V = (k: number) => new THREE.Vector3(xAt(k), top - k * gap, 0);
    const path = new THREE.CurvePath<THREE.Vector3>(),
      half = jog / gap / 2;
    path.add(new THREE.LineCurve3(V(-0.75), V(bend - half)));
    path.add(new THREE.LineCurve3(V(bend - half), V(bend + half)));
    path.add(new THREE.LineCurve3(V(bend + half), V(n - 1 + 0.12)));
    const pipe = kit.mesh(
      group,
      new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, 90, 0.2, 14),
      kit.mat(C[li], { rough: 0.25 }),
      0,
      0,
      -0.14,
    );
    pipe.scale.z = 0.8;
    kit.sign(
      group,
      s.title,
      3.9,
      1.05,
      { bg: C[li], fg: "#ffffff", size: s.title.length > 12 ? 0.46 : 0.64, depth: 0.42, radius: 0.12 },
      x0 + 1.55,
      6.55,
      -0.2,
    );
    s.items.forEach((name, k) => {
      const y = top - k * gap,
        x = xAt(k),
        lines2 =
          name.length > 17
            ? [name.slice(0, name.lastIndexOf(" ", 17)), name.slice(name.lastIndexOf(" ", 17) + 1)]
            : [name];
      const t = kit.canvasTexture(352, 116, (c) => {
        c.clearRect(0, 0, 352, 116);
        c.fillStyle = INK;
        c.textAlign = "left";
        c.textBaseline = "middle";
        let px = 54;
        c.font = `800 ${px}px ${kit.font}, sans-serif`;
        const wide = Math.max(...lines2.map((l) => c.measureText(l).width));
        if (wide > 340) px *= 340 / wide;
        c.font = `800 ${px}px ${kit.font}, sans-serif`;
        lines2.forEach((l, i) => c.fillText(l, 4, 58 + px * 0.08 + (i - (lines2.length - 1) / 2) * px));
      });
      const tag = kit.place(
        group,
        new THREE.Mesh(
          new THREE.PlaneGeometry(3.16, 1.04),
          new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }),
        ),
        x + 2.06,
        y,
        0.02,
      );
      stops.push({ line: li, x, y, scale: 1, name, tag });
    });
    // a small train for every line
    const car = new THREE.Group();
    kit.box(car, 0.86, 1.7, 0.62, C[li], 0, -0.85, 0, 0.24);
    kit.box(car, 0.6, 0.34, 0.66, kit.mat("#17223c", { rough: 0.1 }), 0, -0.68, 0.02, 0.1);
    kit.box(car, 0.6, 0.6, 0.66, kit.mat("#17223c", { rough: 0.1 }), 0, 0.06, 0.02, 0.1);
    group.add(car);
    lines.push({ group, car, xAt, top, gap });
    picks.push({ obj: group, tap: () => choose(li) });
  });
  return {
    group: g,
    sky: "#a890f7",
    cam: { at: [0, 0.35, 0], az: -0.07, el: 0.06, w: 23, h: 17.2 },
    phone: { at: [0, 0.35, 0], az: 0, w: 22, h: 17 },
    sun: { from: [-9, 14, 24], power: 2.7, ambient: 0.6 },
    act: (n) => choose(n ?? (lit + 1) % 5),
    picks,
    update(t, dt) {
      idle += dt;
      if (idle > 3) {
        idle = 0;
        choose((lit + 1) % 5, false);
      }
      lines.forEach((l, i) => {
        l.group.position.z = damp(l.group.position.z, i === lit ? 0.75 : 0, 6, dt);
        const k = 0.5 - 0.5 * Math.cos(t * 0.5 + i * 1.3),
          s = stops.filter((q) => q.line === i),
          y = s[0].y + 0.1 + (s[s.length - 1].y - s[0].y) * k;
        l.car.position.set(l.xAt((l.top - y) / l.gap), y, 0.36);
      });
      stops.forEach((s, i) => {
        const z = lines[s.line].group.position.z,
          near = Math.max(0, 1 - Math.abs(lines[s.line].car.position.y - s.y) * 1.2);
        s.scale = damp(s.scale, 1 + near * 0.35, 9, dt);
        tick.set(i, s.x, s.y, z - 0.03, s.scale);
        ring.set(i, s.x, s.y, z - 0.09, s.scale);
        s.tag.position.x = s.x + 2.06 + near * 0.14;
      });
      for (let i = stops.length; i < 40; i++) {
        tick.set(i, 0, 0, -9, 0.001);
        ring.set(i, 0, 0, -9, 0.001);
      }
      tick.done();
      ring.done();
    },
  };
};

/** Education: an open lecture train, one coach for each year. */
export const education: Builder = ({ kit, sfx, step, say }) => {
  const g = new THREE.Group(),
    white = kit.mat("#ffffff", { rough: 0.35 }),
    years = ["2023", "2024", "2025", "2026", "2027"],
    C = [GREEN, "#12a89a", BLUE, ORANGE, RED];
  kit.slab(g, 160, 0.4, 110, kit.ground("#7ccf74"), 0, -0.5, 0).castShadow = false;
  rails(kit, g, 140, 0, 0, 0, "#e9dfc6");
  // the college behind: a long low building with columns and a pediment
  const col = new THREE.Group();
  kit.place(g, col, 0.4, 0, -9);
  kit.slab(col, 21, 5, 4.4, kit.tiles("#fff2d6", 6, 12), 0, 0.4, 0, 4);
  kit.box(col, 22, 0.5, 5.4, white, 0, 0, 0.2, 0.06);
  kit.box(col, 21.8, 0.5, 5, white, 0, 5.4, 0, 0.06);
  for (let i = 0; i < 8; i++) kit.cyl(col, 0.34, 4.8, white, -9.6 + i * 2.74, 0.5, 2.7, 24);
  const ped = new THREE.Shape();
  ped.moveTo(-6.4, 0);
  ped.lineTo(6.4, 0);
  ped.lineTo(0, 2.8);
  ped.closePath();
  kit.mesh(
    col,
    new THREE.ExtrudeGeometry(ped, {
      depth: 1,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 2,
    }),
    white,
    0,
    5.9,
    1.9,
  );
  kit.sign(
    col,
    EDUCATION.school,
    6.6,
    1.25,
    { bg: "#ffffff", fg: "#08794d", size: 0.9, depth: 0.06 },
    0,
    6.72,
    3.06,
  );
  kit.box(g, 140, 0.4, 5.2, kit.mat("#e9dfc6", { rough: 0.8 }), 0, -0.1, -4.4, 0.05);
  // coaches
  const L = 3.6,
    picks: Pick[] = [];
  const coaches = years.map((y, i) => {
    const c = new THREE.Group(),
      m = kit.mat(C[i], { rough: 0.32 });
    kit.place(g, c, (i - 2) * (L + 0.3), 0.42, 0);
    kit.box(c, L, 0.42, 2.7, INK, 0, 0, 0, 0.12);
    for (const x of [-1.3, 1.3])
      for (const z of [-0.85, 0.85]) {
        const w = kit.cyl(c, 0.34, 0.26, "#46536f", x, 0, z, 22);
        w.rotation.x = Math.PI / 2;
        w.position.y = 0;
      }
    kit.box(c, L, 1.62, 0.2, m, 0, 0.4, 1.28, 0.09);
    kit.box(c, L, 2.9, 0.2, m, 0, 0.4, -1.28, 0.09);
    for (const x of [-L / 2 + 0.1, L / 2 - 0.1]) kit.box(c, 0.2, 2.1, 2.6, m, x, 0.4, 0, 0.09);
    kit.sign(c, y, 2.6, 1.15, { bg: "#ffffff", fg: INK, size: 0.92, depth: 0.08 }, 0, 1.22, 1.42);
    // a lecture inside: a board and two desks
    kit.box(c, 2.6, 1.3, 0.08, "#1f5c43", 0, 1.8, -1.14, 0.03);
    kit.box(c, 2.75, 1.42, 0.05, "#e9c48a", 0, 1.74, -1.17, 0.03);
    // what happened that year, shown on boards that rise out of the coach
    const items = TIMELINE.filter((q) => (q.kind === "study" ? i === 4 || i === 0 : q.at.endsWith(y)));
    const board = new THREE.Group();
    c.add(board);
    const rows =
      i === 3
        ? ["Studying"]
        : i === 4
          ? ["Degree ends"]
          : items.map((q) =>
              q.kind === "study"
                ? "B.Tech begins"
                : q.label
                    .replace("E-commerce Automation", "Checkout")
                    .replace("High-Concurrency ", "")
                    .replace("Real-Time ", "")
                    .replace(" Automation", ""),
            );
    const signs: Sign[] = rows.map((r, k) =>
      kit.sign(
        board,
        r,
        3.9,
        0.92,
        { bg: "#ffffff", fg: INK, band: C[i], size: 0.56, depth: 0.12 },
        0,
        0.5 + (rows.length - 1 - k) * 0.98,
        0,
      ),
    );
    for (const x of [-1.4, 1.4])
      kit.box(board, 0.1, rows.length * 0.98 + 1.5, 0.08, white, x, -1.6, -0.06, 0.02);
    picks.push({ obj: c, tap: () => pickYear(i, true) });
    return { c, board, rows: signs.length };
  });
  // locomotive wearing a mortarboard
  const loco = createTrain(kit, { cars: 1, len: 5.6, color: "#08794d", text: "B.Tech", seed: 77 });
  loco.g.position.set(2.5 * (L + 0.3) + 5.7, 0, 0);
  g.add(loco.g);
  const cap = new THREE.Group();
  loco.g.add(cap);
  cap.position.set(-2.9, 3.95, 0);
  kit.cyl(cap, 1.15, 0.75, INK, 0, -0.1, 0, 36, 1.05);
  const top = kit.box(cap, 3.1, 0.18, 3.1, INK, 0, 0.62, 0, 0.05);
  top.rotation.y = 0.78;
  kit.cyl(cap, 0.14, 0.12, YELLOW, 0, 0.8, 0, 20);
  const tassel = new THREE.Group();
  kit.place(cap, tassel, 0, 0.86, 0);
  kit.box(tassel, 0.07, 0.07, 1.95, YELLOW, 0, -0.03, 0.95, 0.02);
  kit.cyl(tassel, 0.13, 1, YELLOW, 0, -1, 1.9, 16, 0.08);
  picks.push({
    obj: loco.g,
    tap: () => ((throwCap = 0), sfx.chime(), say(`${EDUCATION.degree}, ${EDUCATION.years}`)),
  });
  let throwCap = 9,
    year = 0,
    idle = 0;
  const pickYear = (i: number, by: boolean) => {
    year = i;
    step(i);
    if (by) {
      idle = -8;
      sfx.note(i + 1);
    }
  };
  const people = kit.crowd(g, 14, 63);
  return {
    group: g,
    sky: "#bfe9ff",
    cam: { at: [3.6, 4.3, 0], az: 0.54, el: 0.17, w: 24, h: 11.5 },
    phone: { at: [2, 3.6, 0], az: 0.2, w: 25.4, h: 12 },
    sun: { from: [-12, 22, 18], power: 3.2, ambient: 0.62, color: "#fff3dc" },
    act: (n) => pickYear(n ?? (year + 1) % 5, true),
    picks,
    update(t, dt) {
      idle += dt;
      throwCap += dt;
      if (idle > 3.2) {
        idle = 0;
        pickYear((year + 1) % 5, false);
      }
      coaches.forEach((c, i) => {
        c.board.position.y = damp(c.board.position.y, i === year ? 3.25 : 3.25 - c.rows * 0.98 - 1.6, 6, dt);
        c.board.visible = c.board.position.y > 3.25 - c.rows * 0.98 - 1.35;
        c.c.position.y = 0.42 + Math.sin(t * 2.2 + i) * 0.015 + (i === year ? 0.05 : 0);
      });
      const k = clamp(throwCap / 1.5);
      cap.position.y = 3.62 + Math.sin(k * Math.PI) * 3.6;
      cap.rotation.set(0, k * 6.28, 0);
      tassel.rotation.y = 0.6 + Math.sin(t * 1.4) * 0.12;
      for (let i = 0; i < 10; i++) {
        const c = Math.floor(i / 2),
          x = (c - 2) * (L + 0.3) + (i % 2 ? 0.85 : -0.85);
        people.set(i, x, 1.3 + Math.sin(t * 2 + i) * 0.02, -0.1, Math.sin(t * 0.6 + i * 1.7) * 0.7, 1.12);
      }
      for (let i = 10; i < 14; i++)
        people.set(
          i,
          -9 + (i - 10) * 5.4 + Math.sin(t * 0.2 + i) * 1.4,
          0.3 + Math.abs(Math.sin(t * 5 + i)) * 0.05,
          -4.4,
          i % 2 ? 1.5 : -1.5,
          1.2,
        );
      people.done();
    },
  };
};

const indore = () =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: PERSON.timeZone }).format(
    new Date(),
  );
/** Contact: the way out to the street, a red pavilion with the time in Indore and a board that takes your name. */
export const contact: Builder = ({ kit, sfx, say, shared }) => {
  const g = new THREE.Group(),
    white = kit.mat("#ffffff", { rough: 0.35 }),
    red = kit.mat(RED, { rough: 0.3 });
  kit.slab(
    g,
    180,
    0.4,
    130,
    kit.terrazzo("#fff0e2", ["#ffb59a", "#ffffff", "#ee3d25", "#ffd27a"]),
    0,
    -0.4,
    0,
    6,
  ).castShadow = false;
  // street kerb and a skyline of flat blocks, warm in the morning sun
  const skyline = [
    [-22, 9, 5],
    [-15.5, 13, 5.5],
    [-9.4, 8, 5],
    [9.6, 10, 5.4],
    [15.8, 15, 5.6],
    [22.4, 8.6, 6],
  ];
  skyline.forEach(([x, h, w], i) => {
    kit.box(g, w, h, 4, kit.mat(["#ff9f78", "#ffc58a", "#ff8a6b"][i % 3], { rough: 0.8 }), x, 0, -15, 0.12);
    const win = kit.many(
      g,
      kit.round(0.62, 0.9, 0.08, 0.04),
      kit.mat("#fff0c9", { rough: 0.5, glow: 0.25 }),
      24,
    );
    for (let k = 0; k < 24; k++) {
      const y = 1.6 + Math.floor(k / 4) * 1.6;
      win.set(k, x - w / 2 + 0.95 + ((k % 4) * (w - 1.9)) / 3, y, -12.96, y < h - 0.8 ? 1 : 0.001);
    }
    win.done();
  });
  // pavilion: a red folded roof on white columns over the stairs
  const pav = new THREE.Group();
  kit.place(g, pav, 0.6, 0, -2.6);
  const fold = new THREE.Shape();
  fold.moveTo(-6.6, 6.4);
  fold.lineTo(-2.1, 8.4);
  fold.lineTo(2.1, 6.6);
  fold.lineTo(6.6, 8.8);
  fold.lineTo(6.6, 8.35);
  fold.lineTo(2.1, 6.1);
  fold.lineTo(-2.1, 7.9);
  fold.lineTo(-6.6, 5.95);
  fold.closePath();
  kit.mesh(
    pav,
    new THREE.ExtrudeGeometry(fold, {
      depth: 7,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    }),
    red,
    0,
    0,
    -3.5,
  );
  for (const [x, h] of [
    [-6, 6.2],
    [-2.1, 7.9],
    [2.1, 6.1],
    [6, 8.1],
  ])
    for (const z of [-2.8, 2.8]) kit.cyl(pav, 0.2, h, white, x, 0, z, 22);
  // three doors in a tiled wall, each one a real link
  kit.slab(pav, 12.6, 5.6, 0.5, kit.tiles("#fff6ea"), 0, 0, -2.4, 4);
  const doors = (
    [
      ["GitHub", PERSON.github, INK],
      ["LinkedIn", PERSON.linkedin, BLUE],
      ["Résumé", PERSON.resume, GREEN],
    ] as const
  ).map(([label, href, color], i) => {
    const d = new THREE.Group();
    kit.place(pav, d, -3.9 + i * 3.7, 0, -2.1);
    kit.box(d, 2.9, 3.9, 0.24, white, 0, 0, 0, 0.1);
    const leaf = new THREE.Group();
    kit.place(d, leaf, -1.2, 0.05, 0.16);
    kit.box(leaf, 2.4, 3.6, 0.16, kit.mat(color, { rough: 0.3 }), 1.2, 0, 0, 0.08);
    kit.box(leaf, 0.14, 0.8, 0.14, kit.mat("#ffffff", { rough: 0.3 }), 2.1, 0.7, 0.08, 0.05);
    kit.sign(leaf, label, 2.1, 0.8, { bg: "#ffffff", fg: INK, size: 0.5, depth: 0.05 }, 1.2, 2.25, 0.1);
    return { d, leaf, href, open: 0 };
  });
  // signs: contact, time, and the board with the visitor's name
  kit.sign(pav, "Contact", 6.4, 1.7, { bg: "#ffffff", fg: RED, size: 1.25, depth: 0.3 }, -3.1, 5.15, 3);
  const clock = kit.sign(
    pav,
    ["Indore", indore()],
    3.5,
    2.1,
    { bg: INK, fg: "#ffffff", size: 0.82, depth: 0.3 },
    4.1,
    5.5,
    3,
  );
  const board = new THREE.Group();
  kit.place(g, board, 5.4, 0, 2.6);
  board.rotation.y = -0.16;
  for (const x of [-2.5, 2.5]) kit.box(board, 0.24, 3.7, 0.24, white, x, 0, 0, 0.05);
  kit.sign(board, "Next stop", 5.6, 0.95, { bg: RED, fg: "#ffffff", size: 0.62 }, 0, 3.32, 0.1);
  const name = kit.sign(board, "Your name", 5.6, 1.6, { bg: "#ffffff", fg: INK, size: 0.95 }, 0, 2.02, 0.1);
  // letter box in red: the email
  const post = new THREE.Group();
  kit.place(g, post, -5.6, 0, 3);
  kit.box(post, 1.7, 2.9, 1.5, BLUE, 0, 0.25, 0, 0.3);
  kit.box(post, 1.9, 0.3, 1.7, INK, 0, 0, 0, 0.08);
  kit.box(post, 1.1, 0.14, 0.1, INK, 0, 2.3, 0.74, 0.04);
  kit.sign(post, "Email", 1.4, 0.64, { bg: "#ffffff", fg: INK, size: 0.44, depth: 0.05 }, 0, 1.45, 0.77);
  const letters = Array.from({ length: 3 }, () => {
    const l = new THREE.Group();
    g.add(l);
    kit.box(l, 1.2, 0.8, 0.07, white, 0, -0.4, 0, 0.04);
    const flap = new THREE.Shape();
    flap.moveTo(-0.56, 0.36);
    flap.lineTo(0.56, 0.36);
    flap.lineTo(0, -0.1);
    flap.closePath();
    kit.mesh(l, new THREE.ShapeGeometry(flap), kit.mat("#ffd9cf"), 0, 0, 0.042, false);
    kit.box(l, 0.2, 0.2, 0.04, red, 0, -0.16, 0.05, 0.08);
    return l;
  });
  const cat = createCat(kit);
  cat.g.scale.setScalar(1.25);
  cat.g.rotation.y = -0.2;
  board.add(cat.g);
  cat.g.position.set(2, 0, 0);
  const people = kit.crowd(g, 7, 88);
  let sent = 9,
    minute = "",
    written = "";
  const act = () => {
    sent = 0;
    sfx.whoosh();
  };
  return {
    group: g,
    sky: "#ffc9a3",
    cam: { at: [0.3, 3.9, 0], az: -0.2, el: 0.12, w: 17.6, h: 10.6 },
    phone: { at: [0.4, 3.9, 0], az: -0.08, w: 16, h: 10.2 },
    sun: { from: [-15, 17, 15], power: 3.3, ambient: 0.6, color: "#ffe9cc" },
    act,
    picks: [
      { obj: post, tap: act },
      ...doors.map((q) => ({
        obj: q.d as THREE.Object3D,
        tap: () => {
          q.open = 1.6;
          sfx.chime();
          window.open(q.href, "_blank", "noopener");
        },
      })),
      {
        obj: cat.target,
        tap: () => {
          cat.jump();
          sfx.meow();
          say("The cat got off here too.");
        },
      },
    ],
    update(t, dt) {
      sent += dt;
      const now = indore();
      if (now !== minute) clock.write(["Indore", (minute = now)]);
      if (shared.name !== written) {
        written = shared.name;
        name.write(written || "Your name");
        sfx.tick();
      }
      doors.forEach((q, i) => {
        q.open = Math.max(0, q.open - dt);
        const ajar = q.open > 0 ? -1.2 : (t * 0.5 + i) % 3 < 0.9 ? -0.3 : 0;
        q.leaf.rotation.y = damp(q.leaf.rotation.y, ajar, 4, dt);
      });
      cat.update(t, dt, 3.8);
      letters.forEach((l, i) => {
        const k = clamp((sent - i * 0.22) / 1.1),
          e = ease(k, 0, 1);
        l.visible = k < 1 || sent > 8;
        const wait = sent > 8;
        l.position.set(
          wait ? -6.2 + (i - 1) * 0.75 : -2.4 - 3.2 * e,
          wait ? 3.75 + i * 0.32 + Math.sin(t * 1.6 + i) * 0.1 : 5.2 + Math.sin(e * 3.14) * 1.4 - e * 2.7,
          wait ? 3.2 + i * 0.1 : 4.8 - e * 0.9,
        );
        l.rotation.set(0, wait ? Math.sin(t + i) * 0.2 : e * 6.28, wait ? (i - 1) * -0.12 : 0);
        l.scale.setScalar(wait ? 1 : 1 - 0.35 * ease(k, 0.8, 1));
      });
      for (let i = 0; i < 7; i++) {
        const out = (t * 0.06 + i / 7) % 1,
          x = -3.4 + out * 26,
          z = 4.9 + (i % 3) * 1.1;
        if (i < 3)
          people.set(
            i,
            x - 3,
            Math.abs(Math.sin(t * 6 + i)) * 0.07,
            z + 1.2,
            Math.PI / 2,
            1.2 * Math.min(1, out * 9, (1 - out) * 9) + 0.0001,
          );
        else
          people.set(
            i,
            [-1.4, 1, 1.9, 8.8][i - 3],
            0,
            [2.6, 1.4, 1.9, 1][i - 3],
            Math.sin(i * 3) + Math.sin(t * 0.5 + i) * 0.4,
            1.2,
          );
      }
      people.done();
    },
  };
};
