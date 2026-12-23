import * as THREE from "three";
import { damp, rng } from "../../../_shared/kit";
import { BLUE, GREEN, INK, MAGENTA, ORANGE, RED, TEAL, YELLOW, type Builder } from "../kit";
import { ease, story } from "./parts";

/** Checkout: stock drops and five hundred gates open together. */
export const checkout: Builder = ({ kit, sfx, step, reduced }) => {
  const g = new THREE.Group(),
    COLS = 25,
    ROWS = 20,
    N = COLS * ROWS,
    DX = 0.86,
    DZ = 0.98,
    white = kit.mat("#ffffff", { rough: 0.35 });
  kit.slab(g, 160, 0.4, 130, kit.ground("#ff8a2b"), 0, -0.45, 0).castShadow = false;
  kit.slab(
    g,
    COLS * DX + 1.4,
    0.3,
    ROWS * DZ + 1.4,
    kit.terrazzo("#fff4e3", ["#ff7a1c", "#ffc21f", "#ffffff", "#e0b98c"]),
    0,
    -0.24,
    0,
    5,
  );
  const posts = kit.many(g, kit.round(0.16, 0.5, 0.62, 0.05), kit.mat("#ffffff", { rough: 0.35 }), N),
    caps = kit.many(
      g,
      kit.round(0.17, 0.07, 0.62, 0.03),
      new THREE.MeshStandardMaterial({ roughness: 0.4 }),
      N,
    ),
    flaps = kit.many(
      g,
      kit.round(0.6, 0.34, 0.06, 0.05).clone().translate(0.3, 0, 0),
      kit.mat(RED, { rough: 0.35 }),
      N,
    ),
    boxes = kit.many(g, kit.round(0.46, 0.34, 0.46, 0.05), kit.mat("#ffffff", { rough: 0.6 }), N);
  const at = (i: number) => {
    const c = i % COLS,
      r = Math.floor(i / COLS);
    return { x: (c - COLS / 2 + 0.5) * DX, z: (r - ROWS / 2 + 0.5) * DZ, c, r };
  };
  const goods = [MAGENTA, BLUE, YELLOW, TEAL, "#ffffff"];
  const state = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    const p = at(i);
    posts.set(i, p.x - 0.36, 0.3, p.z);
    caps.set(i, p.x - 0.36, 0.58, p.z);
    caps.color(i, RED);
    boxes.color(i, goods[(i * 7 + (i >> 3)) % 5]);
  }
  posts.done();
  caps.done();
  // the shop shelf at the back: a shutter hides the stock
  const shop = new THREE.Group();
  kit.place(g, shop, 0, 0, -13.4);
  kit.box(shop, 21.6, 6.2, 2.4, "#ffffff", 0, 0, -0.6, 0.14);
  kit.box(shop, 20.2, 3.9, 0.3, INK, 0, 0.3, 0.56, 0.08);
  const shelf = kit.many(shop, kit.round(0.86, 0.86, 0.5, 0.08), kit.mat("#ffffff", { rough: 0.5 }), 54);
  for (let i = 0; i < 54; i++) {
    shelf.color(i, goods[(i * 5 + (i >> 2)) % 5]);
    shelf.set(i, -8.8 + (i % 18) * 1.035, 1 + Math.floor(i / 18) * 1.16, 0.84);
  }
  shelf.done();
  const shutter = new THREE.Group();
  shop.add(shutter);
  for (let i = 0; i < 9; i++)
    kit.box(shutter, 20.1, 0.4, 0.16, i % 2 ? "#ffb06b" : "#ff9a45", 0, 0.32 + i * 0.43, 1.2, 0.05);
  const label = kit.sign(
    shop,
    "Restock monitor: watching",
    13.2,
    1.35,
    { bg: INK, fg: "#ffffff", size: 0.86 },
    0,
    5.2,
    0.74,
  );
  // the dashboard
  const dash = new THREE.Group();
  kit.place(g, dash, 5.4, 0, 11.4);
  dash.rotation.set(-0.42, 0.4, 0, "YXZ");
  dash.scale.setScalar(1.2);
  kit.box(dash, 6.9, 3.8, 0.4, INK, 0, 0.5, 0, 0.18);
  let orders = 0,
    secs = 0;
  const face = kit.panel(
    dash,
    6.5,
    3.4,
    120,
    (c, W, H) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, W, H);
      c.fillStyle = ORANGE;
      c.fillRect(0, 0, W, 104);
      c.fillStyle = INK;
      c.textBaseline = "middle";
      c.font = `800 62px ${kit.font}, sans-serif`;
      c.fillText("Dashboard", 30, 58);
      c.font = `800 128px ${kit.font}, sans-serif`;
      c.fillText(orders >= N ? "500+" : String(orders), 28, 210);
      c.fillText(secs >= 1.8 ? "<2s" : `${secs.toFixed(1)}s`, 460, 210);
      c.font = `700 66px ${kit.font}, sans-serif`;
      c.fillText("checkouts", 30, 322);
      c.fillText("per order", 462, 322);
    },
    0,
    2.4,
    0.21,
    0.25,
  );
  const LEN = 5.2;
  let last = -1,
    shown = -1;
  const run = story(LEN, 2.6, reduced, () => {
    last = -1;
    shown = -1;
    for (let i = 0; i < N; i++) {
      state[i] = 0;
      caps.color(i, RED);
    }
  });
  if (reduced) for (let i = 0; i < N; i++) caps.color(i, GREEN);
  const act = () => {
    run.play();
    sfx.chime();
  };
  return {
    group: g,
    sky: "#ff8a2b",
    cam: { at: [0.4, 0.4, -0.9], az: 0.46, el: 0.64, w: 28, h: 23.5 },
    phone: { at: [0, 0.4, -0.6], w: 24.4, h: 21 },
    sun: { from: [-14, 26, 10], power: 3, ambient: 0.6, color: "#fff2dc" },
    act,
    picks: [
      { obj: shop, tap: act },
      { obj: posts.mesh, tap: act },
      { obj: boxes.mesh, tap: act },
      { obj: dash, tap: act },
    ],
    update(_t, dt) {
      const s = run.update(dt),
        a = Math.max(0, s),
        k = s < 0.9 ? 0 : s < 1.5 ? 1 : s < 2.4 ? 2 : s < 3.5 ? 3 : 4;
      if (k !== last) {
        last = k;
        step(k);
        if (k === 0) label.write("Restock monitor: watching", { bg: INK, fg: "#fff" });
        if (k === 1) {
          label.write("In stock", { bg: GREEN, fg: "#fff" });
          sfx.whoosh();
        }
        if (k === 3) sfx.thud();
      }
      shutter.position.y = damp(shutter.position.y, a > 0.9 && a < 5 ? 3.75 : 0, 9, dt);
      shutter.scale.y = 1 - shutter.position.y * 0.24;
      const go = a - 1.35;
      let done = 0;
      for (let i = 0; i < N; i++) {
        const p = at(i),
          delay = (p.c * 0.31 + p.r * 0.17) % 0.35,
          open = ease(go, delay * 0.4, 0.25 + delay * 0.4) * (1 - ease(a, 4.4, 5)),
          fly = Math.min(1, Math.max(0, (go - 0.15 - delay) / 1.25));
        flaps.set(i, p.x - 0.28, 0.32, p.z, 1, 1, 1, 0, open * 1.45);
        if (fly >= 1) done++;
        const back = ease(a, 4.5, 5.1);
        if (fly > 0 && fly < 1)
          boxes.set(
            i,
            p.x + 0.04,
            0.24 + Math.sin(fly * 3.14) * (1.6 + (i % 5) * 0.32),
            p.z - 0.42 + fly * 0.86,
            1,
            1,
            1,
            fly * 6.28,
            0,
            0,
          );
        else
          boxes.set(
            i,
            p.x + 0.04,
            0.24,
            p.z + (fly >= 1 && back < 1 ? 0.44 : -0.42),
            s < 0 || fly < 1 || back < 1 ? 1 : 0.001,
          );
        if (fly >= 0.5 && !state[i]) {
          state[i] = 1;
          caps.color(i, GREEN);
        }
        if (back >= 1 && state[i] && s < LEN) {
          state[i] = 0;
          caps.color(i, RED);
        }
      }
      flaps.done();
      boxes.done();
      const now = reduced ? N : s < 0 ? 0 : go < 0 ? 0 : done;
      if (now !== shown) {
        shown = now;
        orders = now;
        secs = reduced ? 1.8 : Math.min(1.8, Math.max(0, go));
        face.redraw();
      }
    },
  };
};

/** Ticketing: one booth starts fifty trains; they thread through the crowd to the gate. */
export const ticketing: Builder = ({ kit, sfx, step, reduced }) => {
  const g = new THREE.Group(),
    N = 50,
    GAP = 0.55,
    white = kit.mat("#ffffff", { rough: 0.35 });
  kit.slab(g, 180, 0.4, 150, kit.ground("#8560f5"), 0, -0.5, 0).castShadow = false;
  kit.box(g, N * GAP + 1, 0.3, 21, kit.mat("#c9bdf2", { rough: 0.6 }), 0, -0.26, 1.5, 0.1);
  const lanes = kit.many(
    g,
    kit.round(GAP * 0.8, 0.06, 20.2, 0.03),
    new THREE.MeshStandardMaterial({ roughness: 0.5 }),
    N,
  );
  for (let i = 0; i < N; i++) {
    lanes.set(i, (i - N / 2 + 0.5) * GAP, 0.06, 1.5);
    lanes.color(i, i % 2 ? "#efeafc" : "#9d86ea");
  }
  lanes.done();
  const body = kit.many(
      g,
      kit.round(0.44, 0.58, 2.7, 0.15),
      new THREE.MeshStandardMaterial({ roughness: 0.28 }),
      N,
    ),
    glass = kit.many(g, kit.round(0.455, 0.2, 2.35, 0.04), kit.mat("#1a2440", { rough: 0.1 }), N),
    nose = kit.many(g, kit.round(0.34, 0.24, 0.08, 0.05), kit.mat("#1a2440", { rough: 0.1 }), N),
    lamps = kit.many(g, kit.round(0.3, 0.06, 0.06, 0.02), kit.mat("#fff3c4", { glow: 1 }), N);
  const hues = [YELLOW, "#ffffff", ORANGE, "#ffffff", MAGENTA];
  for (let i = 0; i < N; i++) body.color(i, hues[i % 5]);
  // the crowd between the trains and the gate
  const M = 900,
    r = rng(12),
    crowd = kit.many(
      g,
      new THREE.CapsuleGeometry(0.13, 0.26, 4, 10),
      new THREE.MeshStandardMaterial({ roughness: 0.7 }),
      M,
    ),
    heads = kit.many(
      g,
      new THREE.SphereGeometry(0.115, 10, 8),
      new THREE.MeshStandardMaterial({ roughness: 0.7 }),
      M,
    ),
    spots = Array.from({ length: M }, () => ({
      x: (r() - 0.5) * 29,
      z: -9.6 - Math.pow(r(), 0.7) * 6.2,
      p: r() * 6,
    }));
  spots.forEach((s, i) => {
    crowd.color(i, [RED, YELLOW, TEAL, "#ffffff", BLUE, ORANGE, MAGENTA][i % 7]);
    heads.color(i, ["#f3c7a2", "#c98a5e", "#8a5a3c"][i % 3]);
    void s;
  });
  kit.slab(g, 31, 0.24, 9.6, kit.mat("#4d2dbd", { rough: 0.8 }), 0, -0.2, -13.6, 4);
  // the on-sale gate
  const gate = new THREE.Group();
  kit.place(g, gate, 0, 0, -18.4);
  kit.box(gate, 31, 4.4, 1.4, white, 0, 0, 0, 0.16);
  const doors = Array.from({ length: 10 }, (_, i) =>
    kit.box(gate, 2.3, 3, 0.3, YELLOW, -13.05 + i * 2.9, 0.1, 0.72, 0.1),
  );
  for (let i = 0; i < 10; i++) kit.box(gate, 2.5, 3.1, 0.2, INK, -13.05 + i * 2.9, 0.05, 0.6, 0.06);
  const sale = kit.sign(
    gate,
    "On sale soon",
    13,
    2.5,
    { bg: MAGENTA, fg: "#ffffff", size: 1.6 },
    2,
    4.5,
    0.9,
  );
  // the booth
  const booth = new THREE.Group();
  kit.place(g, booth, -3.4, 0, 15.6);
  kit.box(booth, 4.2, 0.5, 3, white, 0, 0, 0, 0.12);
  kit.box(booth, 4.2, 1.2, 3, YELLOW, 0, 0.5, 0, 0.14);
  kit.box(booth, 4, 1.5, 2.8, kit.mat("#bfe4f7", { rough: 0.05, opacity: 0.35 }), 0, 1.7, 0, 0.06);
  for (const x of [-1.95, 1.95])
    for (const z of [-1.35, 1.35]) kit.box(booth, 0.14, 1.6, 0.14, white, x, 1.65, z, 0.04);
  kit.box(booth, 4.8, 0.36, 3.6, INK, 0, 3.2, 0, 0.14);
  const cSign = kit.sign(booth, "Controller", 4.4, 1.2, { bg: "#ffffff", fg: INK, size: 0.74 }, 0, 4.25, 0.6);
  const op = kit.crowd(booth, 1, 2);
  // one line from the booth fans out to fifty tracks
  const wires = new THREE.Group();
  g.add(wires);
  const fan = kit.many(g, kit.round(1, 0.05, 0.07, 0.02), kit.mat(YELLOW, { glow: 0.4 }), N);
  for (let i = 0; i < N; i++) {
    const x = (i - N / 2 + 0.5) * GAP,
      dx = x + 3.4,
      dz = 12 - 14.4,
      l = Math.hypot(dx, dz);
    fan.set(i, -3.4 + dx / 2, 0.06, 14.4 + dz / 2, l, 1, 1, 0, -Math.atan2(dz, dx));
  }
  fan.done();
  // the monitor: one cell for every session
  const mon = new THREE.Group();
  kit.place(g, mon, 6, 0, 14.6);
  mon.scale.setScalar(0.88);
  mon.rotation.set(-0.3, -0.12, 0, "YXZ");
  kit.box(mon, 9, 5.5, 0.4, INK, 0, 0.3, 0, 0.18);
  kit.sign(mon, "50 sessions", 8.4, 1.1, { bg: INK, fg: "#fff", size: 0.76, depth: 0.03 }, 0, 5.1, 0.2);
  const cells = kit.many(
    mon,
    kit.round(0.7, 0.62, 0.12, 0.07),
    new THREE.MeshStandardMaterial({ roughness: 0.4 }),
    N,
  );
  for (let i = 0; i < N; i++) cells.set(i, -3.78 + (i % 10) * 0.84, 3.95 - Math.floor(i / 10) * 0.76, 0.22);
  cells.done();
  const state = new Int8Array(N).fill(-1),
    pace = Array.from({ length: N }, () => 0.75 + r() * 0.6);
  const LEN = 7;
  let last = -1;
  const run = story(LEN, 1.6, reduced, () => (last = -1));
  const act = () => {
    run.play();
    sfx.chime();
  };
  return {
    group: g,
    sky: "#7a56f0",
    cam: { at: [0.7, 1.2, 1.4], az: -0.3, el: 0.46, w: 30, h: 20.5 },
    phone: { at: [0.4, 1.6, 0.4], az: -0.2, el: 0.6, w: 28.5, h: 25 },
    sun: { from: [-14, 24, 12], power: 3, ambient: 0.6, color: "#fff1f8" },
    act,
    picks: [booth, body.mesh, mon].map((obj) => ({ obj, tap: act })),
    update(t, dt) {
      const s = run.update(dt),
        a = Math.max(0, s),
        k = s < 0.8 ? 0 : s < 1.9 ? 1 : s < 3.4 ? 2 : s < 5.2 ? 3 : 4;
      if (k !== last) {
        last = k;
        step(k);
        if (k === 0) sale.write("On sale soon", { bg: MAGENTA });
        if (k === 2) {
          sale.write("On sale", { bg: GREEN });
          sfx.whoosh();
        }
        if (k === 4) sfx.chime();
      }
      const home = ease(a, 6.2, 7);
      for (let i = 0; i < N; i++) {
        const x = (i - N / 2 + 0.5) * GAP,
          p1 = ease(a, 0.6, 1.8),
          p2 = Math.min(1, Math.max(0, (a - 2) * 0.36 * pace[i])),
          run1 = p1 * 4.6 + p2 * p2 * (3 - 2 * p2) * 11.6,
          z = 9.9 - run1 * (1 - home),
          lift = p1 > 0 && p1 < 1 ? 0.02 : 0;
        body.set(i, x, 0.42 + lift, z);
        glass.set(i, x, 0.53 + lift, z);
        nose.set(i, x, 0.52, z - 1.34);
        lamps.set(i, x, 0.3, z - 1.35);
        const st = s < 0 || a < 0.6 ? 0 : p2 < 0.15 ? 1 : p2 < 1 ? 2 : 3,
          v = home > 0.5 ? 0 : st;
        if (v !== state[i]) {
          state[i] = v;
          cells.color(i, ["#4a5878", "#ffffff", YELLOW, "#3fd68a"][v]);
        }
      }
      body.done();
      glass.done();
      nose.done();
      lamps.done();
      const rush = s > 1.9 && s < 6.2 ? 1 : 0.25;
      for (let i = 0; i < M; i++) {
        const q = spots[i],
          y = 0.28 + Math.abs(Math.sin(t * (2 + rush * 6) + q.p)) * 0.14 * rush,
          z = q.z - ease(a, 1.9, 3.4) * 1.1 * (1 - home);
        crowd.set(i, q.x, y, z);
        heads.set(i, q.x, y + 0.36, z);
      }
      crowd.done();
      heads.done();
      doors.forEach((d) => (d.position.y = damp(d.position.y, s > 1.9 && s < 6.2 ? -1.3 : 1.6, 8, dt)));
      cSign.position.y = 4.25 + (s >= 0 && s < 0.5 ? Math.sin(s * 6.28) * 0.12 : 0);
      op.set(0, 0, 0.5, 0, Math.PI, 1.5);
      op.done();
    },
  };
};
