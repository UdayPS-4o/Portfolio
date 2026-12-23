import * as THREE from "three";
import { role } from "../../../_shared/content";
import { damp, rng } from "../../../_shared/kit";
import { ROLE_FLOW } from "../../../_shared/story";
import { BLUE, GREEN, INK, MAGENTA, ORANGE, RED, TEAL, VIOLET, YELLOW, type Builder } from "../kit";
import { cityClock, ease, pop, story } from "./parts";

/** Delhi, Mumbai, New York, Dubai */
const CLOCKS = ["Asia/Kolkata", "Asia/Kolkata", "America/New_York", "Asia/Dubai"].map(cityClock);

/** Akin: a guest books in the app, gets a ticket and walks into the city's event. */
export const akin: Builder = ({ kit, sfx, step, reduced }) => {
  const g = new THREE.Group(),
    r = role("akin"),
    cities = r.cities ?? [],
    C = [RED, VIOLET, TEAL, ORANGE],
    white = kit.mat("#ffffff", { rough: 0.4 });
  kit.slab(
    g,
    130,
    0.4,
    90,
    kit.terrazzo("#ffe3d8", ["#ff9d86", "#ffffff", "#e2654b", "#ffc9a8"]),
    0,
    -0.4,
    0,
    5,
  ).castShadow = false;
  kit.slab(g, 130, 15, 0.6, kit.tiles("#ff9f8c", 6, 6, false), 0, 0, -9.4, 4);
  // four gates on a curve, one city each
  const gates = cities.map((city, i) => {
    const a = (i - 1.5) * 0.36,
      gate = new THREE.Group();
    kit.place(g, gate, Math.sin(a) * 13.2 + 1.2, 0, 5.4 - Math.cos(a) * 13.2);
    gate.rotation.y = -a;
    const s = new THREE.Shape();
    s.moveTo(-1.95, 0);
    s.lineTo(1.95, 0);
    s.lineTo(1.95, 6.6);
    s.lineTo(-1.95, 6.6);
    s.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-1.35, 0);
    hole.lineTo(-1.35, 3);
    hole.absarc(0, 3, 1.35, Math.PI, 0, true);
    hole.lineTo(1.35, 0);
    hole.closePath();
    s.holes.push(hole);
    kit.mesh(
      gate,
      new THREE.ExtrudeGeometry(s, {
        depth: 1.1,
        bevelEnabled: true,
        bevelSize: 0.06,
        bevelThickness: 0.06,
        bevelSegments: 3,
        curveSegments: 24,
      }),
      kit.mat(C[i], { rough: 0.3 }),
      0,
      0,
      -0.55,
    );
    const glow = new THREE.MeshStandardMaterial({
      color: "#fff0c9",
      emissive: "#ffd873",
      emissiveIntensity: 0.1,
      roughness: 0.8,
    });
    kit.mesh(gate, new THREE.PlaneGeometry(2.7, 4.4), glow, 0, 2.2, -0.62, false);
    const board = kit.sign(
      gate,
      [city, CLOCKS[i]()],
      3.5,
      1.62,
      { bg: "#ffffff", fg: INK, size: 0.66 },
      0,
      5.55,
      0.62,
    );
    // bunting of coloured lamps above the door
    const lamps = kit.many(
      gate,
      new THREE.SphereGeometry(0.1, 12, 10),
      new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: "#ffcf5c", emissiveIntensity: 0.35 }),
      11,
    );
    for (let k = 0; k < 11; k++) {
      const b = (k / 10) * Math.PI;
      lamps.set(k, Math.cos(b) * 1.58, 3 + Math.sin(b) * 1.58, 0.66);
      lamps.color(k, "#fff3cf");
    }
    lamps.done();
    return { gate, glow, board, a };
  });
  // the app: a phone as large as a ticket machine
  const phone = new THREE.Group();
  kit.place(g, phone, -5.7, 0, 3.4);
  phone.rotation.y = 0.42;
  kit.box(phone, 3.3, 6.1, 0.5, INK, 0, 0.05, 0, 0.34);
  let screen = 0,
    city = 0;
  const display = kit.panel(
    phone,
    2.92,
    5.6,
    150,
    (c, W, H) => {
      const F = (w: number, px: number) => (c.font = `${w} ${px}px ${kit.font}, sans-serif`);
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, W, H);
      c.fillStyle = C[city];
      c.fillRect(0, 0, W, 150);
      c.fillStyle = "#fff";
      c.textAlign = "left";
      F(800, 74);
      c.fillText("Akin", 34, 104);
      c.fillStyle = INK;
      F(800, 60);
      c.fillText(ROLE_FLOW.akin[screen].name, 34, 236);
      const block = (x: number, y: number, w: number, h: number, col: string, rad = 22) => {
        c.fillStyle = col;
        c.beginPath();
        c.roundRect(x, y, w, h, rad);
        c.fill();
      };
      if (screen === 0) {
        F(700, 60);
        for (let k = 0; k < 4; k++) {
          block(34 + k * 94, 300, 80, 110, "#eceff4");
          c.fillStyle = INK;
          c.fillText("•", 60 + k * 94, 376);
        }
        block(34, 450, W - 68, 96, C[city]);
        c.fillStyle = "#fff";
        F(800, 44);
        c.fillText("Sign in", 140, 514);
      } else if (screen === 1) {
        block(34, 280, W - 68, 480, "#d9efe4");
        c.strokeStyle = "#fff";
        c.lineWidth = 16;
        for (const y of [380, 540, 680]) {
          c.beginPath();
          c.moveTo(34, y);
          c.lineTo(W - 34, y - 60);
          c.stroke();
        }
        for (const [x, y, k] of [
          [120, 370, 0],
          [280, 440, 1],
          [180, 590, 2],
          [340, 650, 3],
        ]) {
          c.fillStyle = C[k];
          c.beginPath();
          c.arc(x, y, 34, 0, 7);
          c.fill();
          c.fillStyle = "#fff";
          c.beginPath();
          c.arc(x, y, 13, 0, 7);
          c.fill();
        }
      } else if (screen === 2) {
        cities.forEach((n, k) => {
          block(34, 280 + k * 122, W - 68, 104, k === city ? C[k] : "#eceff4");
          c.fillStyle = k === city ? "#fff" : INK;
          F(800, 46);
          c.fillText(n, 62, 348 + k * 122);
        });
      } else {
        block(34, 280, W - 68, 440, C[city], 30);
        block(74, 330, W - 148, 250, "#ffffff", 14);
        c.fillStyle = INK;
        const q = rng(5);
        for (let y = 0; y < 8; y++)
          for (let x = 0; x < 10; x++) if (q() < 0.5) c.fillRect(96 + x * 25, 348 + y * 26, 22, 23);
        c.fillStyle = "#fff";
        F(800, 48);
        c.fillText(cities[city], 74, 664);
        if (screen > 3) {
          block(24, 164, W - 48, 100, INK, 26);
          c.fillStyle = "#fff";
          F(700, 36);
          c.fillText(screen === 4 ? "Your ticket is ready" : "App updated", 56, 226);
        }
      }
    },
    0,
    3.1,
    0.262,
    0.25,
  );
  // the ticket that travels
  const ticket = new THREE.Group();
  g.add(ticket);
  const card = kit.box(ticket, 1.5, 0.8, 0.07, white, 0, -0.4, 0, 0.05);
  const stub = kit.box(ticket, 0.42, 0.82, 0.08, RED, 0.6, -0.41, 0, 0.05);
  kit.sign(ticket, "Ticket", 0.95, 0.42, { bg: "#ffffff", size: 0.27, depth: 0.02 }, -0.2, 0, 0.045);
  card.castShadow = stub.castShadow = true;
  const N = 34,
    people = kit.crowd(g, N, 15),
    rnd = rng(3);
  const inside = Array.from({ length: N }, (_, i) => ({
    c: i % 4,
    dx: (rnd() - 0.5) * 2.6,
    dz: 1.6 + rnd() * 2.6,
    p: rnd() * 6,
  }));
  // confetti for a guest who arrives
  const bits = kit.many(
    g,
    new THREE.PlaneGeometry(0.16, 0.24),
    new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }),
    60,
  );
  for (let i = 0; i < 60; i++) bits.color(i, [RED, YELLOW, TEAL, VIOLET, "#fff", ORANGE][i % 6]);
  const LEN = 6.4;
  let last = -1,
    minute = "";
  const run = story(LEN, 2.2, reduced, () => {
    city = (city + 1) % 4;
    people.tint(0, C[city]);
    (stub.material as THREE.Material) = kit.mat(C[city]);
    last = -1;
  });
  const from = new THREE.Vector3(-3.4, 0, 5.6),
    to = new THREE.Vector3(),
    pos = new THREE.Vector3();
  return {
    group: g,
    sky: "#ffd3c4",
    cam: { at: [0.5, 3.3, -0.6], az: 0.1, el: 0.25, w: 19, h: 10.6 },
    phone: { at: [0.3, 3.4, 0], az: 0.06, w: 18, h: 9.6 },
    sun: { from: [-8, 24, 18], power: 3, ambient: 0.55, color: "#fff0de" },
    act: () => {
      run.play();
      sfx.chime();
    },
    picks: gates
      .map((q, i) => ({
        obj: q.gate as THREE.Object3D,
        tap: () => {
          city = (i + 3) % 4;
          run.play();
          sfx.note(i * 2);
        },
      }))
      .concat([
        {
          obj: phone,
          tap: () => {
            run.play();
            sfx.chime();
          },
        },
      ]),
    update(t, dt) {
      const now = CLOCKS[2]();
      if (now !== minute) {
        minute = now;
        gates.forEach((q, i) => q.board.write([cities[i], CLOCKS[i]()]));
      }
      const s = run.update(dt),
        k = s < 0 ? 0 : Math.min(5, Math.floor((s / LEN) * 6.001));
      if (k !== last) {
        last = k;
        screen = k;
        display.redraw();
        step(k);
        if (k === 3) sfx.tick();
      }
      const gate = gates[city];
      to.set(0, 0, 0.9)
        .applyAxisAngle(THREE.Object3D.DEFAULT_UP, gate.gate.rotation.y)
        .add(gate.gate.position);
      const walk = ease(s, 3.5, 5.6);
      pos.lerpVectors(from, to, walk);
      const face = Math.atan2(to.x - from.x, to.z - from.z);
      people.set(
        0,
        pos.x,
        walk > 0 && walk < 1 ? Math.abs(Math.sin(t * 10)) * 0.13 : 0,
        pos.z,
        walk > 0 ? face : -0.9,
        1.5 * (1 - ease(s, 5.7, 6)),
      );
      const fly = ease(s, 2.7, 3.5);
      ticket.visible = s > 2.6 && s < 5.8;
      ticket.position.set(
        -4.6 + (pos.x + 0.9 - -4.6) * fly,
        2.6 + Math.sin(fly * 3.14) * 1.4,
        4.3 + (pos.z + 0.5 - 4.3) * fly,
      );
      ticket.rotation.set(-0.1, 0.3 + (1 - fly) * 3, Math.sin(t * 3) * 0.08);
      ticket.scale.setScalar(pop(s, 2.6, 3) * 1.25);
      gates.forEach((q, i) => {
        q.glow.emissiveIntensity = damp(q.glow.emissiveIntensity, i === city && s > 1.9 ? 1.1 : 0.12, 5, dt);
      });
      for (let i = 1; i < N; i++) {
        const p = inside[i],
          q = gates[p.c],
          party = p.c === city && s > 5.5 ? 0.35 : 0.05;
        to.set(p.dx, 0, p.dz)
          .applyAxisAngle(THREE.Object3D.DEFAULT_UP, q.gate.rotation.y)
          .add(q.gate.position);
        people.set(
          i,
          to.x,
          Math.abs(Math.sin(t * (party > 0.1 ? 7 : 2) + p.p)) * party,
          to.z,
          p.p + Math.sin(t * 0.5 + p.p) * 0.6,
          1.02,
        );
      }
      people.done();
      const c = s - 5.5;
      for (let i = 0; i < 60; i++) {
        const a = i * 2.4,
          v = 1.2 + (i % 7) * 0.35;
        if (c > 0 && c < 0.9 && !reduced)
          bits.set(
            i,
            gate.gate.position.x + Math.cos(a) * v * c * 2.4,
            4.4 + (4 + (i % 5)) * c - 7 * c * c,
            gate.gate.position.z + 1.6 + Math.sin(a) * v * c * 2,
            1 - c * 0.7,
            1 - c * 0.7,
            1,
            a + t * 6,
            t * 5,
            a,
          );
        else bits.set(i, 0, -5, 0, 0.0001);
      }
      bits.done();
    },
  };
};

const QUESTIONS = [
  "Which exports grew the most?",
  "How do the regions compare?",
  "What changed month by month?",
];
/** Tradyon: a question goes through the workflow and comes back as a chart made of tiles. */
export const tradyon: Builder = ({ kit, sfx, step, reduced }) => {
  const g = new THREE.Group(),
    COLS = 30,
    ROWS = 10,
    S = 0.5;
  kit.slab(
    g,
    130,
    0.4,
    60,
    kit.terrazzo("#dff3ef", ["#10a99b", "#ffffff", "#0b6f66", "#ffc21f", "#9ed8cf"]),
    0,
    -0.4,
    14,
    5,
  ).castShadow = false;
  kit.slab(g, 130, 17, 0.6, kit.tiles("#19b3a4", 8, 8, false), 0, 0, -1.2, 4);
  kit.box(g, 130, 0.5, 0.9, "#ffffff", 0, 0, -0.9, 0.04);
  // the board
  const bw = COLS * S + 1,
    bh = ROWS * S + 2.5;
  kit.box(g, bw, bh, 0.8, INK, 0, 2.35, -0.5, 0.18);
  const top = kit.sign(
    g,
    QUESTIONS[0],
    bw - 0.8,
    1.15,
    { bg: "#ffffff", fg: INK, band: TEAL, size: 0.7, align: "left" },
    0,
    2.35 + bh - 0.92,
    0,
  );
  const cells = kit.many(
    g,
    kit.round(S * 0.92, S * 0.92, 0.12, 0.04),
    new THREE.MeshStandardMaterial({ roughness: 0.25 }),
    COLS * ROWS,
  );
  cells.mesh.castShadow = false;
  for (let i = 0; i < COLS * ROWS; i++) cells.color(i, "#24324f");
  const heights = [
      [3, 5, 4, 7, 6, 9],
      [8, 5, 6, 3, 4, 2],
      [2, 3, 5, 5, 7, 8],
    ],
    tone = [YELLOW, ORANGE, RED, MAGENTA, VIOLET, BLUE];
  const flip = new Float32Array(COLS * ROWS).fill(1),
    shown: string[] = Array(COLS * ROWS).fill("#24324f");
  let q = 0;
  const colorAt = (x: number, y: number, chart: number) => {
    const bar = Math.floor(x / 5),
      inBar = x % 5 > 0 && x % 5 < 4.5;
    return chart >= 0 && inBar && y < heights[chart][bar] ? tone[bar] : "#24324f";
  };
  let chart = 0;
  // the five steps under the board, joined by a light strip
  const names = ROLE_FLOW.tradyon.map((s) => s.name),
    pods = names.map((n, i) => {
      const x = (i - 2) * 3.28,
        pod = kit.sign(g, n, 2.86, 0.92, { bg: "#ffffff", fg: INK, size: 0.42, depth: 0.5 }, x, 1.45, 0.2);
      return { pod, x };
    });
  kit.box(g, 15.4, 0.14, 0.2, YELLOW, 0, 1.38, -0.05, 0.05);
  const pulse = kit.box(g, 0.7, 0.3, 0.62, kit.mat(YELLOW, { glow: 0.9 }), 0, 0.72, 0.5, 0.12);
  // waiting passengers on a bench, one of them asks
  kit.box(g, 8.4, 0.2, 1.1, "#ffc21f", 1.4, 0.62, 5.2, 0.08);
  for (const x of [-2, 1.4, 4.8]) kit.box(g, 0.24, 0.62, 0.9, "#ffffff", x, 0, 5.2, 0.05);
  const people = kit.crowd(g, 7, 22),
    bubble = new THREE.Group();
  kit.place(g, bubble, -4.4, 3.2, 5.4);
  kit.box(bubble, 2.6, 1.25, 0.3, "#ffffff", 0, -0.2, 0, 0.28);
  const tail = kit.box(bubble, 0.5, 0.5, 0.26, "#ffffff", -0.6, -0.42, 0, 0.05);
  tail.rotation.z = 0.78;
  kit.sign(
    bubble,
    "Question",
    2.1,
    0.7,
    { bg: "#ffffff", fg: "#0b6f66", size: 0.5, depth: 0.02 },
    0,
    0.42,
    0.155,
  );
  const LEN = 6;
  let last = -1;
  // the page arrives at a finished answer; the next question comes a little later
  for (let i = 0; i < COLS * ROWS; i++)
    cells.color(i, (shown[i] = colorAt(i % COLS, Math.floor(i / COLS), chart)));
  const run = story(LEN, 3.4, reduced, () => {
    q = (q + 1) % QUESTIONS.length;
    top.write(QUESTIONS[q]);
    chart = -1;
    last = -1;
  });
  run.wait = 4.5;
  return {
    group: g,
    sky: "#8fded4",
    cam: { at: [0, 4.55, 0], az: -0.2, el: 0.06, w: 18, h: 11 },
    phone: { at: [0, 4.9, 0], az: 0, w: 16.4, h: 9.8 },
    sun: { from: [-6, 18, 24], power: 2.9, ambient: 0.5 },
    act: () => {
      run.play();
      sfx.note(2);
    },
    picks: [
      {
        obj: bubble,
        tap: () => {
          run.play();
          sfx.note(2);
        },
      },
      {
        obj: cells.mesh,
        tap: () => {
          run.play();
          sfx.note(4);
        },
      },
    ],
    update(t, dt) {
      const s = run.update(dt),
        k = s < 0 ? 4 : Math.min(4, Math.floor(s / 1.05));
      if (k !== last) {
        last = k;
        step(k);
        pods.forEach((p, i) => p.pod.write(names[i], { bg: i === k ? YELLOW : "#ffffff" }));
        if (k === 3) chart = Math.max(0, q);
        if (k) sfx.tick();
      }
      const px = s < 0 ? 4 : Math.min(4, Math.max(0, s / 1.05 - 0.3));
      const i0 = Math.floor(px),
        f = ease(px - i0, 0.35, 0.95);
      pulse.position.x = pods[i0].x + ((pods[i0 + 1]?.x ?? pods[i0].x) - pods[i0].x) * f;
      bubble.scale.setScalar(s >= 0 ? 0.75 + 0.25 * pop(s, 0, 0.5) : 1);
      bubble.position.y = 3.3 + Math.sin(t * 1.8) * 0.08;
      for (let i = 0; i < COLS * ROWS; i++) {
        const x = i % COLS,
          y = Math.floor(i / COLS);
        // while the workflow runs the tiles ripple; then the bars rise from the left
        const want =
          chart >= 0 && s > 3.15 + x * 0.045 + y * 0.05
            ? colorAt(x, y, chart)
            : s >= LEN || s < 0
                ? shown[i]
                : (Math.floor(s * 7) + x * 3 + y * 5) % 17 === 0 && s < 3
                  ? "#3f5f8c"
                  : "#24324f";
        if (want !== shown[i]) {
          shown[i] = want;
          cells.color(i, want);
          flip[i] = 0;
        }
        flip[i] = Math.min(1, flip[i] + dt * 3.2);
        cells.set(i, (x - COLS / 2 + 0.5) * S, 2.9 + (y + 0.5) * S, 0.02, 1, 1, 1, (1 - flip[i]) * Math.PI);
      }
      cells.done();
      const seats = [-1.6, 0.1, 1.6, 3.2, 4.6];
      for (let i = 0; i < 5; i++)
        people.set(i, seats[i], 0.36, 5.3, Math.PI + Math.sin(t * 0.7 + i * 2) * 0.35, 1.12);
      people.set(5, -4.8, 0, 5.6, 2.6, 1.3);
      people.set(6, 7.4, 0, 4.2, 3.6, 1.25);
      people.done();
    },
  };
};

/** Delivo: parcels run through a freight station to three carriers, and the data comes back to a dashboard. */
export const delivo: Builder = ({ kit, sfx, step, reduced }) => {
  const g = new THREE.Group(),
    white = kit.mat("#ffffff", { rough: 0.4 }),
    C = [ORANGE, GREEN, VIOLET],
    carriers = ["Bluedart", "Bombino Exp", "More partners"];
  kit.slab(
    g,
    140,
    0.4,
    110,
    kit.terrazzo("#d9e6fb", ["#ffffff", "#86a7e6", "#1c4fe0", "#b9c6dc"]),
    0,
    -0.4,
    0,
    6,
  ).castShadow = false;
  kit.slab(g, 140, 9, 0.6, kit.tiles("#8fb1f5"), 0, 0, -11.5, 5);
  kit.box(g, 140, 0.7, 0.7, BLUE, 0, 6.4, -11.5, 0.03);
  for (const [i, c] of C.entries())
    kit.box(
      g,
      4.3,
      0.03,
      9.4,
      kit.mat(c, { rough: 0.5 }),
      3.1 + (i - 0.4) * 4.6 - 1.6,
      0,
      -4.4,
      0.01,
    ).castShadow = false;
  // belt
  const BZ = 2.6;
  kit.box(g, 18.6, 0.7, 2, BLUE, -0.4, 0.1, BZ, 0.1);
  kit.box(g, 18.2, 0.12, 1.6, "#2b3550", -0.4, 0.76, BZ, 0.04);
  const ribs = kit.many(g, kit.round(0.09, 0.05, 1.56, 0.02), kit.mat("#46536f"), 26);
  // order desk
  kit.box(g, 2.6, 2.6, 3, YELLOW, -9.2, 0, BZ, 0.16);
  kit.box(g, 0.2, 1.4, 1.8, "#2b3550", -7.86, 0.86, BZ, 0.08);
  const labels = [
    kit.sign(g, "Order", 2.6, 0.95, { bg: INK, fg: "#fff", size: 0.58 }, -9.2, 3.2, BZ + 0.9),
    kit.sign(g, "Carrier", 2.7, 0.9, { bg: INK, fg: "#fff", size: 0.55 }, -4.3, 4.42, BZ + 1.3),
    kit.sign(g, "Compliance", 3.6, 0.9, { bg: INK, fg: "#fff", size: 0.55 }, 0, 4.42, BZ + 1.3),
  ];
  const arch = (x: number, c: string) => {
    for (const z of [-1.25, 1.25]) kit.box(g, 0.7, 3.7, 0.36, c, x, 0, BZ + z, 0.1);
    kit.box(g, 0.7, 0.5, 2.9, c, x, 3.5, BZ, 0.1);
  };
  arch(-4.3, "#ffffff");
  arch(0, "#ffffff");
  const beam = kit.box(g, 0.08, 2.4, 2.1, kit.mat("#4be08a", { glow: 1, opacity: 0.4 }), 0, 0.95, BZ, 0.01);
  beam.castShadow = false;
  // three freight wagons at their docks
  const wagons = carriers.map((name, i) => {
    const w = new THREE.Group(),
      x = 3.1 + (i - 0.4) * 4.6 - 1.6;
    kit.place(g, w, x, 0, -4.2);
    kit.box(w, 3.9, 0.34, 6, "#2b3550", 0, 0.5, 0, 0.08);
    for (const z of [-2, 2])
      for (const s of [-1, 1]) {
        const wheel = kit.cyl(w, 0.42, 0.3, "#46536f", s * 1.5 + 0.15, 0, z, 22);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.y = 0.42;
      }
    kit.box(w, 3.9, 0.3, 6, kit.mat(C[i], { rough: 0.35 }), 0, 0.82, 0, 0.08);
    kit.box(w, 0.24, 2.5, 6, kit.mat(C[i], { rough: 0.35 }), -1.83, 1.05, 0, 0.06);
    kit.box(w, 0.24, 2.5, 6, kit.mat(C[i], { rough: 0.35 }), 1.83, 1.05, 0, 0.06);
    kit.box(w, 3.9, 2.5, 0.24, kit.mat(C[i], { rough: 0.35 }), 0, 1.05, -2.9, 0.06);
    kit.sign(g, name, 3.7, 0.92, { bg: "#ffffff", fg: INK, band: C[i], size: 0.5 }, x, 4.6, -1.3);
    for (const s of [-1.6, 1.6]) kit.box(g, 0.12, 4.3, 0.12, white, x + s, 0, -1.4, 0.03);
    // roll-off from the belt to the wagon
    const ramp = kit.box(g, 1.7, 0.14, 2.9, "#aab6cc", x, 0.72, 0.4, 0.05);
    ramp.rotation.x = -0.06;
    return { x, w };
  });
  // the dashboard, fed by a line of light
  const dash = new THREE.Group();
  kit.place(g, dash, -5.4, 0, -4.6);
  dash.rotation.y = 0.35;
  for (const x of [-2.4, 2.4]) kit.box(dash, 0.3, 2, 0.3, white, x, 0, -0.2, 0.05);
  kit.box(dash, 6.4, 4.3, 0.4, INK, 0, 1.8, 0, 0.16);
  const counts = [5, 3, 4];
  const wall = kit.panel(
    dash,
    6,
    3.9,
    130,
    (c, W, H) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, W, H);
      c.fillStyle = BLUE;
      c.fillRect(0, 0, W, 104);
      c.fillStyle = "#fff";
      c.textAlign = "left";
      c.textBaseline = "middle";
      c.font = `800 58px ${kit.font}, sans-serif`;
      c.fillText("Dashboard", 30, 58);
      c.fillStyle = INK;
      const m = role("delivo").metrics;
      m.forEach((v, i) => {
        c.font = `800 78px ${kit.font}, sans-serif`;
        c.fillText(v.value, 30 + i * 380, 172);
        c.font = `600 36px ${kit.font}, sans-serif`;
        c.fillText(v.label, 32 + i * 380, 232);
      });
      counts.forEach((n, i) => {
        c.fillStyle = "#e6ebf4";
        c.fillRect(30, 278 + i * 74, W - 60, 48);
        c.fillStyle = C[i];
        c.fillRect(30, 278 + i * 74, ((W - 60) * n) / 14, 48);
      });
    },
    0,
    3.95,
    0.21,
    0.2,
  );
  const link = new THREE.CatmullRomCurve3([
      new THREE.Vector3(9, 5.6, -4),
      new THREE.Vector3(4, 7.4, -4.6),
      new THREE.Vector3(-1, 7.6, -5),
      new THREE.Vector3(-5.4, 6.2, -4.7),
    ]),
    dots = kit.many(g, new THREE.SphereGeometry(0.15, 14, 10), kit.mat(YELLOW, { glow: 0.8 }), 22);
  kit.sign(g, "Track", 2, 0.86, { bg: INK, fg: "#fff", size: 0.54 }, 1.6, 7.2, -4.4);
  // parcels
  const N = 14,
    parcel = kit.many(g, kit.round(1, 0.86, 1, 0.05), kit.mat("#ffffff", { rough: 0.75 }), N),
    tape = kit.many(g, kit.round(1.02, 0.1, 0.24, 0.02), kit.mat("#ffffff", { rough: 0.5 }), N);
  for (let i = 0; i < N; i++) parcel.color(i, ["#d9a066", "#c98d52", "#e2b27c"][i % 3]);
  const age = Array.from({ length: N }, (_, i) => (i < 6 ? 0.6 + i * 1.1 : -1));
  let next = 6,
    gap = 0,
    lastStep = -1,
    follow = -1;
  const send = (mine: boolean) => {
    const i = next++ % N;
    age[i] = 0;
    if (mine) follow = i;
    parcel.color(i, mine ? RED : ["#d9a066", "#c98d52", "#e2b27c"][i % 3]);
  };
  const people = kit.crowd(g, 5, 44);
  const act = () => {
    send(true);
    sfx.thud();
  };
  return {
    group: g,
    sky: "#a9c6fa",
    cam: { at: [0, 2.5, -0.8], az: 0.3, el: 0.42, w: 23, h: 13 },
    phone: { at: [0.2, 2.6, -0.4], w: 25, h: 13 },
    sun: { from: [-12, 24, 14], power: 3, ambient: 0.55 },
    act,
    picks: [
      { obj: labels[0], tap: act },
      ...wagons.map((w) => ({ obj: w.w as THREE.Object3D, tap: act })),
      { obj: parcel.mesh, tap: act },
    ],
    update(t, dt) {
      gap += dt;
      if (gap > 1.1 && !reduced) {
        gap = 0;
        send(false);
      }
      for (let k = 0; k < 26; k++) ribs.set(k, -9.2 + ((k * 0.7 + t * 3) % 18), 0.88, BZ);
      ribs.done();
      for (let i = 0; i < N; i++) {
        if (age[i] < 0) {
          parcel.set(i, 0, -5, 0, 0.001);
          tape.set(i, 0, -5, 0, 0.001);
          continue;
        }
        const before = age[i];
        if (!reduced || i === follow) age[i] += dt; // with reduced motion only the visitor's own parcel moves
        const a = age[i],
          c = i % 3,
          w = wagons[c].x,
          tx = (w + 7.4) / 3,
          along = Math.min(a, tx),
          off = ease(a, tx, tx + 1.3);
        const x = -7.4 + along * 3,
          z = BZ + (-5.4 + (i % 2) * 1.5 - BZ) * off,
          y = 1.32 + Math.sin(off * Math.PI) * 0.5 + off * 0.24,
          gone = 1 - ease(a, tx + 4.2, tx + 4.8),
          s = Math.min(1, a * 4) * gone * 1.05;
        parcel.set(i, x, y, z, s);
        tape.set(i, x, y + 0.42 * s, z, s);
        if (x > -4.3) tape.color(i, C[c]);
        else tape.color(i, "#f3dcb8");
        if (before < tx + 1.3 && a >= tx + 1.3) {
          counts[c] = (counts[c] % 13) + 1;
          wall.redraw();
        }
        if (i === follow) {
          const k = a < 0.9 ? 0 : a < 2.2 ? 1 : a < tx ? 2 : a < tx + 1.3 ? 3 : 4;
          if (k !== lastStep) {
            lastStep = k;
            step(k);
            sfx.tick();
          }
        }
        if (gone <= 0) {
          age[i] = -1;
          if (i === follow) lastStep = -1;
        }
      }
      parcel.done();
      tape.done();
      for (let i = 0; i < 22; i++) {
        const p = link.getPoint((i / 22 + t * 0.12) % 1);
        dots.set(i, p.x, p.y, p.z);
      }
      dots.done();
      const scan = beam.material as THREE.MeshStandardMaterial;
      scan.opacity = 0.28 + Math.sin(t * 6) * 0.12;
      const spots: [number, number, number][] = [
        [-9.4, 5.8, 2.6],
        [-3.6, -0.6, -2.6],
        [5.2, 5.6, 0.6],
        [-6.4, -0.8, 3.1],
        [9.8, 3.2, -1.2],
      ];
      spots.forEach(([x, z, a], i) =>
        people.set(i, x, Math.abs(Math.sin(t * 2 + i)) * 0.04, z, a + Math.sin(t * 0.6 + i) * 0.4, 1.15),
      );
      people.done();
    },
  };
};
