/* The green block: About on the street, then Delivo, Tradyon and Akin. */
import * as THREE from "three";
import { HEADLINE_METRICS, role } from "../../_shared/content";
import { ROLE_FLOW } from "../../_shared/story";
import { Parts, roundRect, type Kit } from "./kit";
import { bob, ease, person, place, pop, tray, travel, type Room } from "./room";

const INK = "#22302b",
  WHITE = "#fffaf0";

/** breaks a sentence into lines of at most `max` letters */
const inLines = (text: string, max: number) =>
  text
    .split(" ")
    .reduce<string[]>(
      (a, w) =>
        a.length && `${a[a.length - 1]} ${w}`.length <= max
          ? [...a.slice(0, -1), `${a[a.length - 1]} ${w}`]
          : [...a, w],
      [],
    )
    .join("\n");

/* --------------------------------------------------------------- About --- */
/** Four desks, one per thing he does. The desk in use slides forward and shows its trade. */
export function aboutRoom(kit: Kit): Room {
  const { group, p } = tray(kit, {
    wall: "#f4c044",
    floor: "#f7e6c6",
    core: "#d8734f",
    name: "About",
    side: "both",
  });
  for (let i = 0; i < 7; i++)
    for (let k = 0; k < 3; k++)
      if ((i + k) % 2) p.slab(1.86, 0.02, 2.1, -5.58 + i * 1.86, 0, -2.1 + k * 2.1, "#e79a63");
  // his numbers, framed on the wall behind the desks
  [0, 1, 6, 5].forEach((k, i) => {
    const m = HEADLINE_METRICS[k],
      x = -5.1 + i * 3.4;
    p.box(3, 2.35, 0.14, x, 3.85, -3, WHITE, { r: 0.04 });
    group.add(place(kit.plate(m.value, { size: 0.95, bare: true, flat: true }), x, 5.62, -2.9));
    group.add(place(kit.plate(inLines(m.label, 17), { size: 0.33, bare: true, flat: true }), x, 4.58, -2.9));
  });
  group.add(p.mesh(kit.paint));
  const names = [
      "Product\nengineering",
      "Automation\nand RPA",
      "Reverse\nengineering",
      "LLM and\nagentic systems",
    ],
    cols = ["#e4502e", "#2f7d5b", "#3b57a6", "#a5476a"];
  const desks = names.map((name, i) => {
    const g = new THREE.Group(),
      d = new Parts();
    d.box(2.9, 1.7, 1.5, 0, 0, 0, cols[i], { r: 0.1 }).box(3.1, 0.18, 1.7, 0, 1.66, 0, WHITE);
    d.box(1.6, 0.8, 0.9, 0, 0, -1.4, WHITE).person(0, 0.8, -1.4, {
      shirt: ["#fff2cf", "#f2b92c", "#f0715a", "#8fc7d6"][i],
      reach: 0.9,
    });
    g.add(d.mesh(kit.paint));
    g.add(place(kit.plate(name, { size: 0.44, w: 2.6 }), 0, 0.86, 0.82));
    group.add(place(g, -5.1 + i * 3.4, 0, -0.9));
    return g;
  });
  /* product: a laptop and a phone with the same page */
  const page = (g: CanvasRenderingContext2D, W: number, H: number, v: number) => {
    g.fillStyle = "#fffdf6";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#e4502e";
    g.fillRect(0, 0, W, H * 0.2);
    ["#f2b92c", "#1f6b52", "#8fc7d6"].forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(
        W * 0.08,
        H * (0.28 + i * 0.24),
        W * 0.84 * Math.min(1, Math.max(0.12, v * 3 - i * 0.6)),
        H * 0.17,
      );
    });
  };
  const lap = kit.screen(1.5, 0.95, page),
    phone = kit.screen(0.52, 0.95, page);
  const lapBody = new Parts()
    .box(1.66, 1.1, 0.1, 0, -0.55, 0, INK)
    .box(1.66, 0.08, 1, 0, -0.62, 0.5, "#c9d2cd")
    .mesh(kit.gloss);
  lap.mesh.position.z = 0.06;
  lapBody.add(lap.mesh);
  desks[0].add(place(lapBody, -0.45, 2.45, -0.25));
  const phoneBody = new Parts().box(0.66, 1.15, 0.12, 0, -0.57, 0, INK, { r: 0.1 }).mesh(kit.gloss);
  phone.mesh.position.z = 0.07;
  phoneBody.add(phone.mesh);
  desks[0].add(place(phoneBody, 0.95, 2.45, 0.2));
  /* automation: one lever, nine boxes stamped in the same moment */
  const boxes = Array.from({ length: 9 }, (_, i) => {
    const b = new Parts()
      .box(0.42, 0.42, 0.42, 0, 0, 0, "#f2b92c", { r: 0.05 })
      .slab(0.44, 0.1, 0.1, 0, 0.36, 0, "#fffaf0")
      .mesh(kit.paint);
    desks[1].add(place(b, -0.9 + (i % 3) * 0.9, 1.84, -0.45 + Math.floor(i / 3) * 0.45));
    return b;
  });
  const press = new Parts()
    .box(2.7, 0.24, 1.4, 0, 0, 0, "#22302b")
    .box(0.24, 1.4, 0.24, 0, 0.2, -0.3, "#c9d2cd")
    .mesh(kit.gloss);
  desks[1].add(press);
  /* reverse engineering: a sealed box, its lid lifts and the layers float apart */
  const layers = [
    new Parts().box(1.6, 0.2, 1.1, 0, 0, 0, "#22302b"),
    new Parts()
      .box(1.5, 0.1, 1, 0, 0, 0, "#3fae7d")
      .box(0.4, 0.12, 0.4, -0.3, 0.1, 0, "#22302b")
      .box(0.22, 0.12, 0.5, 0.4, 0.1, 0, "#f2b92c"),
    new Parts()
      .box(1.5, 0.16, 1, 0, 0, 0, "#f0715a")
      .box(1.1, 0.05, 0.12, 0, 0.16, 0.2, WHITE)
      .box(0.8, 0.05, 0.12, -0.15, 0.16, -0.1, WHITE),
    new Parts().box(1.6, 0.26, 1.1, 0, 0, 0, "#c9d2cd", { r: 0.1 }),
  ].map((x) => {
    const m = x.mesh(kit.gloss);
    desks[2].add(m);
    return m;
  });
  /* language models: a question goes in, a chart comes out */
  const bubble = kit.plate("?", { size: 1.1, bg: "#fffdf6", w: 1.3 }),
    bars = [0.6, 1.1, 1.6].map((h, i) => {
      const m = new Parts().box(0.4, h, 0.4, 0, 0, 0, ["#8fc7d6", "#f2b92c", "#f0715a"][i]).mesh(kit.paint);
      desks[3].add(place(m, 0.2 + i * 0.5, 1.84, 0));
      return m;
    });
  desks[3].add(place(bubble, -0.75, 2.65, 0));
  return {
    group,
    length: 2.6,
    marks: [0],
    pose(s, n, t) {
      const on = (n - 1 + 4) % 4;
      desks.forEach((d, i) => {
        const v = i === on ? pop(s, 0, 0.7) : i === (on + 3) % 4 ? 1 - ease(s, 0, 0.5) : 0;
        d.position.z = -0.9 + v * 2;
      });
      const run = (i: number) => (i === on ? s : i < on || n > 4 ? 9 : 0);
      lap.set(on === 0 ? ease(s, 0.5, 2.2) : 1);
      phone.set(on === 0 ? ease(s, 0.9, 2.5) : 1);
      const a = run(1),
        hit = on === 1 ? Math.abs(Math.sin(Math.min(1, Math.max(0, (a - 0.5) / 1.5)) * Math.PI * 3)) : 0;
      press.position.set(0, 3.25 - hit * 0.92, 0);
      boxes.forEach((b) => b.scale.setY(1 - hit * 0.25));
      const open = on === 2 ? ease(s, 0.5, 1.6) : 0.12;
      layers.forEach((l, i) => l.position.set(0, 1.84 + i * (0.17 + open * 0.42), i === 3 ? -open * 0.2 : 0));
      layers[3].rotation.x = -open * 0.35;
      bubble.position.y = 2.65 + Math.sin(t * 2) * 0.05;
      bars.forEach((b, i) =>
        b.scale.setY(on === 3 ? Math.max(0.05, pop(s, 0.8 + i * 0.3, 1.5 + i * 0.3)) : 0.35),
      );
    },
    notes: [
      [0.1, 392],
      [0.6, 523],
    ],
  };
}

/* -------------------------------------------------------------- Delivo --- */
/** A loading hall: the parcel gets its carrier, passes the compliance arch, leaves by lorry and shows up on the wall. */
export function delivoRoom(kit: Kit): Room {
  const flow = ROLE_FLOW.delivo;
  const { group, p } = tray(kit, {
    wall: "#8cc4e4",
    floor: "#dbe6e8",
    core: "#e4502e",
    name: "Delivo",
    side: "left",
  });
  p.slab(12.9, 0.02, 0.2, 0, 0, 3.05, "#f2b92c").slab(12.9, 0.02, 0.2, 0, 0, 0.05, "#f2b92c");
  // the belt
  p.box(11.6, 0.8, 1.7, -0.7, 0, 1.55, "#2b3d49", { r: 0.08 }).slab(
    11.3,
    0.06,
    1.35,
    -0.7,
    0.8,
    1.55,
    "#50636e",
  );
  for (let i = 0; i < 15; i++) p.slab(0.1, 0.03, 1.35, -6 + i * 0.78, 0.86, 1.55, "#7c909a");
  // order desk
  p.box(1.5, 1.5, 1.2, -5.7, 0, -0.6, "#e4502e", { r: 0.08 }).person(-5.7, 0, -1.6, {
    shirt: "#fff2cf",
    reach: 0.9,
  });
  p.box(0.9, 0.7, 0.1, -5.7, 1.62, -0.5, INK);
  // three carrier bays at the back
  const bays = [
      { x: -3.2, c: "#3b57a6", name: "Bluedart" },
      { x: -0.65, c: "#e4502e", name: "Bombino Exp" },
      { x: 1.9, c: "#2f7d5b", name: "Partners" },
    ],
    crew = bays.map((b) => {
      p.box(2.3, 4.1, 0.3, b.x, 0, -2.9, b.c, { r: 0.06 }).box(1.8, 3.1, 0.12, b.x, 0.1, -2.72, "#23323d", {
        r: 0.04,
      });
      for (let k = 0; k < 5; k++) p.slab(1.8, 0.06, 0.06, b.x, 1.9 + k * 0.27, -2.64, "#4b6170");
      p.box(0.7, 0.6, 0.7, b.x - 0.5, 0.1, -2.3, "#d7a266").box(
        0.5,
        0.45,
        0.5,
        b.x + 0.35,
        0.1,
        -2.25,
        "#c98f55",
      );
      const m = person(kit, { shirt: b.c, reach: 0.8 });
      group.add(place(m, b.x, 0, -1.4));
      const board = place(
        kit.plate(b.name, { size: 0.42, bg: b.c, fg: "#fffaf0", w: 2.3 }),
        b.x,
        4.45,
        -2.65,
      );
      group.add(board);
      return m;
    });
  // compliance arch over the belt
  p.box(0.35, 3.3, 0.35, 3.1, 0, 0.45, "#f2b92c")
    .box(0.35, 3.3, 0.35, 3.1, 0, 2.65, "#f2b92c")
    .box(0.5, 0.7, 2.7, 3.1, 3.1, 1.55, "#f2b92c", { r: 0.1 });
  // the lorry, open at the back
  p.box(0.2, 2.9, 2.9, 6.6, 0.7, 1.55, "#e4502e")
    .slab(1.7, 0.2, 2.9, 5.8, 0.55, 1.55, "#e4502e")
    .slab(1.7, 0.16, 2.9, 5.8, 3.5, 1.55, WHITE)
    .slab(1.7, 2.9, 0.14, 5.8, 0.7, 0.15, WHITE)
    .slab(1.7, 1, 0.14, 5.8, 0.7, 2.95, WHITE);
  for (const z of [0.55, 2.55]) p.tube(0.5, 0.5, 0.4, 5.7, 0.3, z, "#22302b", { rx: Math.PI / 2 });
  p.person(4.3, 0, -1.3, { shirt: "#f2b92c", ry: 2.9 }).person(5.6, 0, -1.6, { shirt: "#fff2cf", ry: 3.3 });
  group.add(p.mesh(kit.paint));
  const stamp = new Parts()
    .box(1.2, 0.24, 1, 0, 0, 0, "#2f7d5b")
    .tube(0.16, 0.16, 1.4, 0, 0.2, 0, "#c9d2cd")
    .mesh(kit.gloss);
  group.add(stamp);
  group.add(place(kit.plate(flow[2].name, { size: 0.42 }), 3.1, 3.46, 3.0));
  group.add(place(kit.plate(flow[0].name, { size: 0.42 }), -5.7, 0.85, 0.06));
  // dashboard on the wall
  const [users, shipments] = role("delivo").metrics;
  const dash = kit.screen(3.4, 3, (g, W, H, v) => {
    g.fillStyle = "#fffdf6";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#23323d";
    g.fillRect(0, 0, W, H * 0.2);
    g.fillStyle = "#fffdf6";
    g.font = `700 ${H * 0.13}px ${kit.signFont}`;
    g.fillText(flow[4].name, W * 0.05, H * 0.15);
    g.fillStyle = "#23323d";
    g.font = `800 ${H * 0.17}px ${kit.signFont}`;
    g.fillText(shipments.value, W * 0.05, H * 0.4);
    g.fillText(users.value, W * 0.54, H * 0.4);
    g.font = `600 ${H * 0.085}px ${kit.textFont}`;
    g.fillText(shipments.label, W * 0.05, H * 0.5);
    g.fillText(users.label, W * 0.54, H * 0.5);
    ["#3b57a6", "#e4502e", "#2f7d5b"].forEach((c, i) => {
      const y = H * (0.62 + i * 0.13);
      g.fillStyle = "#e4ebe6";
      roundRect(g, W * 0.05, y, W * 0.9, H * 0.07, 6);
      g.fill();
      g.fillStyle = c;
      const len = i === 1 ? 0.15 + v * 0.85 : [0.7, 0, 0.45][i] + v * 0.2;
      roundRect(g, W * 0.05, y, W * 0.9 * Math.min(1, len), H * 0.07, 6);
      g.fill();
    });
  });
  const frame = new Parts().box(3.7, 3.3, 0.16, 0, -1.65, 0, "#23323d").mesh(kit.gloss);
  dash.mesh.position.z = 0.1;
  frame.add(dash.mesh);
  group.add(place(frame, 5, 4.1, -2.85));
  // the parcel
  const parcel = new THREE.Group(),
    carton = new Parts()
      .box(1.15, 0.95, 1.05, 0, 0, 0, "#dba663", { r: 0.05 })
      .slab(1.17, 0.02, 0.2, 0, 0.94, 0, "#f3dcb0")
      .mesh(kit.paint),
    tapes = bays.map((b) => new Parts().slab(1.19, 0.34, 1.09, 0, 0.32, 0, b.c).mesh(kit.paint)),
    ok = place(kit.plate("OK", { size: 0.5, bg: "#2f7d5b", fg: "#fffaf0", w: 0.8 }), 0, 1, 0, {
      rx: -Math.PI / 2,
    });
  parcel.add(carton, ...tapes, ok);
  group.add(parcel);
  const waiting = [0, 1].map((i) => {
    const m = new Parts().box(0.9, 0.7, 0.9, 0, 0, 0, i ? "#c98f55" : "#dba663").mesh(kit.paint);
    group.add(m);
    return m;
  });
  return {
    group,
    length: 7,
    grab: { mesh: parcel, lift: 2.4, s: 1.9, spots: bays.map((b) => ({ x: b.x, z: 0 })) },
    marks: [0, 1.3, 3, 4.5, 5.6],
    notes: [
      [0.2, 392],
      [2.1, 494],
      [3.6, 330],
      [4.6, 587],
      [5.8, 784],
    ],
    pose(s, n, t) {
      const b = bays[(n - 1) % 3],
        k = (n - 1) % 3;
      travel(
        parcel,
        [
          [0, -5.7, 1.7, -0.2],
          [0.9, -5.2, 0.86, 1.55, 1],
          [1.9, b.x, 0.86, 1.55],
          [2.6, b.x, 0.86, 1.55],
          [3.4, 3.1, 0.86, 1.55],
          [3.9, 3.1, 0.86, 1.55],
          [4.9, 5.8, 0.86, 1.55],
        ],
        s,
      );
      // once it is on its way, the next parcel already waits on the order desk, ready to be picked up
      const next = s > 6.4;
      if (next) parcel.position.set(-5.7, 1.7, -0.2);
      parcel.scale.setScalar(Math.max(0.01, next ? pop(s, 6.4, 6.9) : pop(s, 0, 0.4)));
      tapes.forEach((m, i) => (m.visible = i === k && s > 2.2 && !next));
      crew.forEach((m, i) => {
        const go = i === k ? ease(s, 1.4, 2.0) - ease(s, 2.6, 3.3) : 0;
        m.position.set(bays[i].x, 0, -1.4 + go * 1.7);
        bob(m, 0, t, go > 0.03 && go < 0.97);
      });
      const down = ease(s, 3.4, 3.62) - ease(s, 3.75, 4.0);
      stamp.position.set(3.1, 3 - down * 1.15, 1.55);
      ok.visible = s > 3.62 && !next;
      dash.set(ease(s, 4.7, 6.4));
      waiting.forEach((m, i) => m.position.set(5.9, 0.76 + i * 0.72, 0.9));
    },
  };
}

/* ------------------------------------------------------------- Tradyon --- */
/** A question passes three desks. Its slips fetch figures from the drawers, and the answer grows into a chart. */
export function tradyonRoom(kit: Kit): Room {
  const flow = ROLE_FLOW.tradyon;
  const { group, p } = tray(kit, {
    wall: "#8f3d5d",
    floor: "#f3d9c6",
    core: "#f2b92c",
    name: "Tradyon",
    side: "right",
  });
  p.slab(9.6, 0.03, 2.7, -1.2, 0, 1.4, "#c9617f").slab(9.2, 0.035, 2.3, -1.2, 0, 1.4, "#e2909f");
  // customer with a phone
  p.person(-6, 0, 1.6, { shirt: "#8fc7d6", ry: 1.1, reach: 1.3 });
  // desk one: the workflow table with three trays
  p.box(3, 1.3, 1.6, -2.6, 0, 1.4, "#fff2cf", { r: 0.1 }).person(-2.6, 0, 0.1, {
    shirt: "#f2b92c",
    reach: 1,
  });
  for (let i = 0; i < 3; i++) p.box(0.8, 0.12, 1.1, -3.5 + i * 0.9, 1.3, 1.4, "#f0715a");
  // the great drawer cabinet
  const cx = 0.5,
    cz = -2.55;
  p.box(5.6, 5.1, 1, cx, 0, cz, "#5b2740", { r: 0.08 }).slab(5.9, 0.24, 1.2, cx, 5.1, cz, "#f2b92c");
  for (let a = 0; a < 6; a++)
    for (let b = 0; b < 5; b++)
      p.box(
        0.8,
        0.8,
        0.12,
        cx - 2.2 + a * 0.88,
        0.3 + b * 0.92,
        cz + 0.5,
        (a + b) % 2 ? "#e9a13b" : "#f2b92c",
        { r: 0.05 },
      ).slab(0.3, 0.08, 0.1, cx - 2.2 + a * 0.88, 0.64 + b * 0.92, cz + 0.6, "#5b2740");
  // answer desk
  p.box(2.2, 1.3, 1.6, 1.4, 0, 1.4, "#fff2cf", { r: 0.1 }).person(1.4, 0, 0.1, {
    shirt: "#8fc7d6",
    reach: 1,
  });
  // chart plinth
  p.box(3.2, 0.5, 2.6, 5, 0, 0.9, WHITE, { r: 0.08 });
  group.add(p.mesh(kit.paint));
  group.add(place(kit.plate(flow[1].name, { size: 0.42 }), -2.6, 0.7, 2.3));
  group.add(
    place(
      kit.plate(flow[2].name, { size: 0.56, bg: "#5b2740", fg: "#ffe2a6", edge: "#f2b92c" }),
      cx,
      5.85,
      -2.4,
    ),
  );
  group.add(place(kit.plate(flow[3].name, { size: 0.42 }), 1.4, 0.7, 2.3));
  group.add(place(kit.plate(flow[4].name, { size: 0.42 }), 5, 0.27, 2.3));
  const drawers = [
    [1, 3],
    [3, 2],
    [4, 4],
    [2, 1],
    [0, 2],
    [5, 3],
  ].map(([a, b]) => {
    const m = new Parts()
      .box(0.82, 0.82, 0.9, 0, 0, 0, "#ffd36b", { r: 0.05 })
      .slab(0.6, 0.3, 0.6, 0, 0.62, 0, "#fffdf6")
      .mesh(kit.paint);
    m.position.set(cx - 2.2 + a * 0.88, 0.29 + b * 0.92, cz + 0.15);
    group.add(m);
    return m;
  });
  const bubble = kit.plate(flow[0].name, { size: 0.5, bg: "#fffdf6" });
  const tail = new Parts().slab(0.36, 0.36, 0.1, 0, 0, 0, "#fffdf6", { rz: Math.PI / 4 }).mesh(kit.paint);
  tail.position.set(-0.6, -0.55, 0);
  bubble.add(tail);
  group.add(bubble);
  const slips = [0, 1, 2].map((i) => {
    const m = new Parts()
      .box(0.72, 0.1, 0.95, 0, 0, 0, ["#8fc7d6", "#f0715a", "#6fbf8f"][i], { r: 0.04 })
      .slab(0.5, 0.02, 0.1, 0, 0.1, -0.2, "#fffdf6")
      .slab(0.4, 0.02, 0.1, -0.05, 0.1, 0.1, "#fffdf6")
      .mesh(kit.paint);
    group.add(m);
    return m;
  });
  const cols = ["#8fc7d6", "#f2b92c", "#f0715a", "#6fbf8f"],
    bars = cols.map((c, i) => {
      const m = new Parts().box(0.66, 1, 1.7, 0, 0, 0, c, { r: 0.05 }).mesh(kit.gloss);
      group.add(place(m, 3.95 + i * 0.7, 0.5, 0.8));
      return m;
    });
  const shapes = [
    [1.4, 2.4, 3.3, 4.4],
    [3.8, 2.2, 4.3, 1.6],
    [2, 4.4, 3.4, 2.6],
  ];
  return {
    group,
    length: 6.4,
    marks: [0, 1.1, 2.3, 4.2, 5],
    notes: [
      [0.1, 440],
      [1.3, 523],
      [2.6, 587],
      [2.9, 659],
      [3.2, 698],
      [5, 880],
    ],
    pose(s, n, t) {
      travel(
        bubble,
        [
          [0, -5.6, 3.4, 1.7],
          [0.6, -5.6, 3.4, 1.7],
          [1.4, -2.6, 2.2, 1.4, 1.2],
        ],
        s,
      );
      const gone = ease(s, 1.4, 1.7),
        k = Math.max(0.01, pop(s, 0, 0.45) * (1 - gone));
      bubble.scale.setScalar(k);
      if (s < 0.6) bubble.position.y += Math.sin(t * 2.4) * 0.06;
      slips.forEach((m, i) => {
        const o = (n - 1) * 3 + i,
          d = drawers[o % 6].position;
        travel(
          m,
          [
            [1.5, -3.5 + i * 0.9, 1.45, 1.4],
            [2.1 + i * 0.25, -3.5 + i * 0.9, 1.45, 1.4],
            [2.8 + i * 0.25, d.x, d.y + 0.8, -0.9, 0.8],
            [3.4 + i * 0.25, d.x, d.y + 0.8, -0.9],
            [4.3 + i * 0.12, 1.4, 1.36 + i * 0.12, 1.4, 0.7],
          ],
          s,
        );
        m.scale.setScalar(Math.max(0.01, pop(s, 1.45 + i * 0.12)));
      });
      drawers.forEach((m, i) => {
        const j = i - (((n - 1) * 3) % 6),
          o =
            j >= 0 && j < 3
              ? ease(s, 2.4 + j * 0.25, 2.8 + j * 0.25) - ease(s, 3.5 + j * 0.25, 3.9 + j * 0.25)
              : 0;
        m.position.z = cz + 0.15 + o * 1;
      });
      // the answer before this one stands there until the new question comes in
      const shape = shapes[(n - 1) % 3],
        last = shapes[(n + 1) % 3];
      bars.forEach((m, i) =>
        m.scale.setY(
          Math.max(
            0.06,
            last[i] * (1 - ease(s, 1.5 + i * 0.1, 2.2 + i * 0.1)) +
              shape[i] * pop(s, 4.8 + i * 0.16, 5.6 + i * 0.16),
          ),
        ),
      );
    },
  };
}

/* ---------------------------------------------------------------- Akin --- */
/** The venue seen from above: guests sign in, look at the map, walk to one of four city corners with a ticket. */
export function akinRoom(kit: Kit): Room {
  const flow = ROLE_FLOW.akin,
    cities = role("akin").cities!;
  const { group, p } = tray(kit, {
    wall: "#f28a72",
    floor: "#fbe3cf",
    core: "#1f6b52",
    name: "Akin",
    side: "both",
    low: 1.2,
  });
  const corner = [
    { x: -4.9, z: -1.9, c: "#f2b92c" },
    { x: -1.75, z: -1.9, c: "#5fa8d3" },
    { x: 1.75, z: -1.9, c: "#a5476a" },
    { x: 4.9, z: -1.9, c: "#2f9c8a" },
  ];
  corner.forEach((q, i) => {
    p.box(3, 0.24, 2.5, q.x, 0, q.z + 0.1, q.c, { r: 0.08 });
    group.add(
      place(
        kit.plate(cities[i], { size: 0.52, bg: q.c, fg: i === 0 ? INK : "#fffaf0", w: 2.9 }),
        q.x,
        0.36,
        q.z + 1.4,
        { rx: -0.6 },
      ),
    );
    const x = q.x,
      z = -2.75;
    if (i === 0) {
      // a gate with one broad arch
      p.box(0.7, 2.6, 0.6, x - 0.75, 0.24, z, "#d98b57")
        .box(0.7, 2.6, 0.6, x + 0.75, 0.24, z, "#d98b57")
        .box(2.3, 0.7, 0.7, x, 2.7, z, "#d98b57")
        .box(1.5, 0.3, 0.6, x, 3.4, z, "#c67644");
    } else if (i === 1) {
      // a cable bridge over the sea
      p.box(2.7, 0.2, 0.7, x, 1, z, WHITE).box(0.24, 3.3, 0.24, x, 0.24, z, WHITE);
      for (let k = 1; k < 5; k++)
        for (const sx of [-1, 1])
          p.slab(
            0.06,
            Math.hypot(k * 0.3, 0.55 * k),
            0.06,
            x + sx * k * 0.15,
            3.3 - 0.55 * k + 0.0,
            z,
            WHITE,
            { rz: sx * 0.5 },
          );
    } else if (i === 2) {
      // stepped towers
      p.box(0.8, 2.5, 0.7, x - 0.9, 0.24, z, "#f7d9df")
        .box(0.9, 3.3, 0.8, x, 0.24, z, "#fffaf0")
        .box(0.55, 0.7, 0.5, x, 3.5, z, "#fffaf0")
        .box(0.1, 0.8, 0.1, x, 4.2, z, "#fffaf0")
        .box(0.7, 2, 0.6, x + 0.9, 0.24, z, "#f7d9df");
      for (let k = 0; k < 6; k++) p.slab(0.6, 0.12, 0.05, x, 0.6 + k * 0.46, z + 0.41, "#a5476a");
    } else {
      // one very tall needle
      p.tube(0.62, 0.42, 1.4, x, 0.24, z, WHITE, { seg: 6 })
        .tube(0.42, 0.26, 1.4, x, 1.64, z, "#d9f2ec", { seg: 6 })
        .tube(0.24, 0.04, 2, x, 3.04, z, WHITE, { seg: 6 });
      p.box(0.6, 1.5, 0.6, x - 0.95, 0.24, z, "#d9f2ec").box(0.5, 1.1, 0.6, x + 0.95, 0.24, z, "#d9f2ec");
    }
  });
  // guests who are already there
  const guests: [number, number, number, string][] = [
    [-5.6, -1.4, 0.5, "#fffaf0"],
    [-4.3, -1.3, -0.5, "#3b57a6"],
    [-2.4, -1.4, 0.7, "#f0715a"],
    [-1.1, -1.3, -0.6, "#fff2cf"],
    [1.1, -1.4, 0.6, "#f2b92c"],
    [2.4, -1.3, -0.4, "#fffaf0"],
    [4.3, -1.4, 0.6, "#a5476a"],
    [5.6, -1.3, -0.6, "#fff2cf"],
  ];
  guests.forEach(([x, z, r, c]) => p.person(x, 0.24, z, { shirt: c, ry: r * 2 }));
  // the door with its list
  p.box(0.3, 3, 0.3, -6.1, 0, 2.6, "#1f6b52")
    .box(0.3, 3, 0.3, -6.1, 0, 0.9, "#1f6b52")
    .box(0.34, 0.6, 2, -6.1, 2.9, 1.75, "#1f6b52");
  p.box(0.9, 1.3, 0.7, -4.2, 0, 2.6, "#1f6b52", { r: 0.08 }).person(-4.2, 0, 1.75, {
    shirt: "#22302b",
    ry: 0,
  });
  group.add(p.mesh(kit.paint));
  group.add(place(kit.plate(flow[0].name, { size: 0.42, bg: "#1f6b52", fg: "#fffaf0" }), -4.2, 0.75, 3.02));
  // the phone lies in the middle of the floor, as big as a table
  const phone = new THREE.Group(),
    body = new Parts().box(5.4, 0.36, 2.7, 0, 0, 0, INK, { r: 0.16 }).mesh(kit.gloss);
  const app = kit.screen(
    5,
    2.36,
    (g, W, H, v) => {
      const city = Math.round(v) % 4,
        stage = v - Math.floor(v + 0.001);
      g.fillStyle = "#cfe8dd";
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "#fffdf6";
      g.lineWidth = 12;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.moveTo(W * (0.05 + i * 0.13), 0);
        g.lineTo(W * (0.12 + i * 0.12), H);
        g.moveTo(0, H * (0.1 + i * 0.22));
        g.lineTo(W * 0.62, H * (0.05 + i * 0.23));
        g.stroke();
      }
      [
        [0.12, 0.3],
        [0.26, 0.66],
        [0.4, 0.28],
        [0.52, 0.7],
      ].forEach(([x, y], i) => {
        g.fillStyle = corner[i].c;
        g.beginPath();
        g.arc(W * x, H * y, H * (i === city && stage > 0.1 ? 0.14 : 0.08), 0, 7);
        g.fill();
      });
      g.fillStyle = "#fffdf6";
      g.fillRect(W * 0.62, 0, W * 0.38, H);
      g.fillStyle = INK;
      g.font = `800 ${H * 0.17}px ${kit.signFont}`;
      g.fillText(stage > 0.3 ? "Booked" : stage > 0.1 ? "Book" : "Find", W * 0.66, H * 0.26);
      g.font = `700 ${H * 0.13}px ${kit.signFont}`;
      g.fillStyle = corner[city].c === "#f2b92c" ? "#8a5a00" : corner[city].c;
      g.fillText(cities[city], W * 0.66, H * 0.46);
      g.fillStyle = stage > 0.3 ? "#2f7d5b" : "#e4502e";
      roundRect(g, W * 0.66, H * 0.62, W * 0.28, H * 0.2, 10);
      g.fill();
    },
    100,
    0.4,
  );
  phone.add(body, place(app.mesh, 0, 0.37, 0, { rx: -Math.PI / 2 }));
  group.add(place(phone, 0.6, 0, 1.75));
  const guest = person(kit, { shirt: "#e4502e", hair: "#2b211d" });
  group.add(guest);
  const ticket = kit.plate(flow[3].name, { size: 0.5, bg: "#ffd36b", w: 2 }),
    ping = kit.plate(flow[4].name, { size: 0.42, bg: "#fffdf6" });
  group.add(ticket, ping);
  return {
    group,
    length: 7,
    grab: { mesh: guest, lift: 0.9, s: 4.75, spots: corner.map((q) => ({ x: q.x, z: q.z })) },
    marks: [0, 1.2, 2.4, 3.3, 4.8, 6],
    notes: [
      [0.9, 523],
      [2.5, 587],
      [3.3, 784],
      [4.9, 988],
      [5.1, 1175],
    ],
    pose(s, n, t) {
      const k = (n - 1) % 4,
        q = corner[k];
      travel(
        guest,
        [
          [0, -6.6, 0, 1.75],
          [0.9, -5.1, 0, 1.75],
          [1.2, -5.1, 0, 1.75],
          [2.1, -2.7, 0, 0.75],
          [3.5, -2.7, 0, 0.75],
          [4.8, q.x, 0.24, -0.9],
        ],
        s,
      );
      bob(guest, guest.position.y, t, (s < 0.9 && s > 0) || (s > 1.2 && s < 2.1) || (s > 3.5 && s < 4.8));
      guest.rotation.y = s < 2 ? 1.4 : s < 3.4 ? 0.9 : s < 4.8 ? (q.x < -2.7 ? -2.2 : 1.9) : 0;
      app.set(k + (s < 2.4 ? 0 : s < 3.1 ? 0.2 : 0.4));
      const on = pop(s, 3.1);
      ticket.scale.setScalar(Math.max(0.01, on));
      travel(
        ticket,
        [
          [3.1, 0.8, 0.6, 1.7],
          [3.7, 0.8, 2.4, 1.7],
          [4.0, guest.position.x, 3.4, guest.position.z, 0.5],
        ],
        s,
      );
      if (s > 4) ticket.position.set(guest.position.x, 3.1 + Math.sin(t * 2.2) * 0.07, guest.position.z);
      ticket.rotation.set(-0.45, s < 4 ? ease(s, 3.1, 4) * Math.PI * 2 : 0, 0);
      const b = pop(s, 4.9);
      ping.scale.setScalar(Math.max(0.01, b));
      ping.position.set(3.4, 1.1 + b * 0.4, 1.6);
      ping.rotation.set(-0.5, 0, Math.sin(Math.max(0, 5.6 - s) * 26) * 0.08 * (s > 4.9 && s < 5.6 ? 1 : 0));
    },
  };
}
