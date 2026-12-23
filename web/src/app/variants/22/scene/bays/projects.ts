import * as THREE from "three";
import { project } from "../../../_shared/content";
import { clamp } from "../../../_shared/kit";
import { Arm, L1, L2, LH, solve, type Joints } from "../arm";
import { C, Parts, bubbleShape, drum, rbox, slab, tick, type XYZ } from "../lib";
import type { MakeBay, Move } from "../types";

/* ============================================================== field ops == */
/** A WhatsApp message is read by the agent and filed in the old ERP's own drawers. The cabinet itself never changes. */
export const fieldOps: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c;
  const cab: XYZ = [3.4, 0, 1.9];
  k.mesh(
    new Parts()
      .add(rbox(4.6, 0.3, 3.2, 0.06), C.ink, [0, 0.15, 0])
      .add(rbox(0.24, 6.6, 3.0, 0.06), "#e8dfc9", [-2.18, 3.55, 0])
      .add(rbox(0.24, 6.6, 3.0, 0.06), "#e8dfc9", [2.18, 3.55, 0])
      .add(rbox(4.6, 0.24, 3.0, 0.06), "#e8dfc9", [0, 6.85, 0])
      .add(rbox(4.4, 6.5, 0.2, 0.04), "#cbbf9f", [0, 3.55, -1.4])
      .add(rbox(4.6, 1.0, 0.3, 0.08), C.ink, [0, 7.42, 1.2])
      .geometry(),
    k.painted,
    cab,
    g,
  );
  k.label("Desktop ERP", 4.3, 0.9, [cab[0], 7.42, cab[2] + 1.36], g, { fg: "#fff", weight: 800, size: 0.74 });
  const files = ["ORDERS.DBF", "STOCK.DBF", "INVOICE.DBF"];
  const drawers = files.map((f, i) => {
    const o = new THREE.Group();
    k.mesh(
      new Parts()
        .add(rbox(4.0, 1.95, 0.22, 0.08), "#f4ecd9", [0, 0, 1.4])
        .add(rbox(3.6, 0.12, 2.6, 0.04), "#b7ab8c", [0, -0.75, 0])
        .add(rbox(0.12, 1.3, 2.6, 0.04), "#b7ab8c", [-1.8, -0.2, 0])
        .add(rbox(0.12, 1.3, 2.6, 0.04), "#b7ab8c", [1.8, -0.2, 0])
        .add(rbox(1.5, 0.16, 0.24, 0.05), C.ink, [0, -0.5, 1.58])
        .add(rbox(3.2, 1.0, 0.1, 0.03), "#ffe08a", [0, 0.1, 0.8])
        .add(rbox(3.2, 1.1, 0.1, 0.03), "#ffffff", [0, 0.1, 0.4])
        .add(rbox(3.2, 0.95, 0.1, 0.03), "#ffe08a", [0, 0.1, 0.0])
        .geometry(),
      k.painted,
      [0, 0, 0],
      o,
    );
    k.label(f, 3.4, 0.72, [0, 0.36, 1.516], o, { weight: 800, size: 0.62, bg: "#fff" });
    o.position.set(cab[0], 5.7 - i * 2.12, cab[2]);
    g.add(o);
    c.pick(o, "d" + i);
    return o;
  });
  // the message and what it turns into
  const msg = new THREE.Group();
  k.mesh(slab(bubbleShape(3.0, 1.6, -1, 0.3), 0.36, 0.07), "#25b864", [0, 0, 0], msg);
  k.label("WhatsApp", 2.7, 0.7, [0, 0.3, 0.19], msg, { weight: 800, size: 0.58 });
  k.label("New order", 2.7, 0.6, [0, -0.33, 0.19], msg, { weight: 600, size: 0.46 });
  const start: XYZ = [-6.2, 1.3, 4.6];
  k.mesh(rbox(3.4, 0.36, 1.6, 0.08), C.white, [start[0], 0.18, start[2]], g);
  g.add(msg);
  c.pick(msg, "msg", true);
  const card = new THREE.Group();
  k.mesh(rbox(1.9, 1.25, 0.14, 0.05), C.white, [0, 0, 0], card);
  k.board(1.9, 1.25, (q) => { k.line(q, "Order", 0.95, 0.4, 0.5, C.ink, { weight: 800 }); q.fillStyle = "#9fb0c0"; q.fillRect(0.25, 0.74, 1.1, 0.1); q.fillRect(0.25, 0.94, 0.8, 0.1); tick(q, 1.55, 0.9, 0.34, C.green); }, [0, 0, 0.075], card);
  card.visible = false;
  g.add(card);
  // the agent: a four-pointed star over a pad
  const star = new THREE.Shape();
  star.moveTo(0, 1.25);
  star.quadraticCurveTo(0.14, 0.14, 1.25, 0);
  star.quadraticCurveTo(0.14, -0.14, 0, -1.25);
  star.quadraticCurveTo(-0.14, -0.14, -1.25, 0);
  star.quadraticCurveTo(-0.14, 0.14, 0, 1.25);
  const agent = k.mesh(slab(star, 0.55, 0.1), C.sun, [-2.4, 2.0, 3.5], g);
  c.pick(agent, "msg2");
  const pad: XYZ = [-2.4, 1.6, 4.9];
  k.mesh(new Parts().add(rbox(2.9, 0.7, 2.4, 0.1), C.sun, [pad[0], 0.35, pad[2]]).geometry(), k.painted, [0, 0, 0], g);
  k.label("Gemini agent", 2.7, 0.6, [pad[0], 0.36, pad[2] + 1.21], g, { weight: 800, size: 0.5 });
  // the new screens
  const web = new THREE.Group();
  k.mesh(new Parts().add(rbox(2.7, 1.9, 0.16, 0.08), C.ink, [0, 1.35, 0], [-0.1, 0, 0]).add(rbox(2.7, 0.14, 1.5, 0.05), C.steel, [0, 0.36, 0.8]).geometry(), k.painted, [0, 0, 0], web);
  let orders = 0;
  const pw = (q: CanvasRenderingContext2D, w: number, h: number) => {
    q.fillStyle = "#fff";
    q.fillRect(0, 0, w, h);
    q.fillStyle = orders ? C.green : C.cobalt;
    q.fillRect(0, 0, w, 0.5);
    k.line(q, w > 2 ? "Web" : "App", w / 2, 0.26, 0.4, "#fff", { weight: 800 });
    for (let i = 0; i < 3; i++) {
      q.fillStyle = i < orders ? "#bfeccf" : "#e3e9ee";
      q.fillRect(0.12, 0.62 + i * 0.36, w - 0.24, 0.28);
      if (i < orders) tick(q, w - 0.36, 0.77 + i * 0.36, 0.2, C.green);
    }
  };
  const ws = k.board(2.5, 1.7, pw, [0, 1.35, 0.09], web);
  ws.mesh.rotation.x = -0.1;
  web.position.set(7.1, 0, 5.0);
  web.rotation.y = -0.25;
  g.add(web);
  const mob = new THREE.Group();
  k.mesh(rbox(1.2, 2.1, 0.16, 0.1), C.ink, [0, 1.05, 0], mob);
  const ms = k.board(1.06, 1.8, pw, [0, 1.05, 0.09], mob);
  mob.position.set(8.9, 0.02, 6.1);
  mob.rotation.y = -0.35;
  g.add(mob);
  const refresh = () => { ws.draw(pw); ms.draw(pw); };
  const reset = () => {
    msg.position.set(...start);
    msg.scale.setScalar(1);
    msg.visible = true;
    card.visible = false;
    drawers.forEach((d) => (d.position.z = cab[2]));
  };
  reset();
  let spin = 0,
    n = 0;
  const send = (from: XYZ, i: number): Move[] => {
    const d = drawers[i],
      out = cab[2] + 1.9;
    msg.visible = true;
    msg.scale.setScalar(1);
    card.visible = false;
    if (orders >= 3) { orders = 0; refresh(); }
    return [
      { p: [from[0], from[1] + 2.4, from[2]], d: 0.8, b: -3.6, f: 0, g: 0 },
      { p: [from[0], from[1] + 0.85, from[2]], d: 0.25, g: 1, on: () => c.hold(msg, [0, -0.85, 0]) },
      { p: [pad[0], 3.6, pad[2]], d: 0.7, b: -1.6, arc: 0.4 },
      { p: [pad[0], pad[1] + 0.9, pad[2]], d: 0.25, g: 0, f: 1, on: () => { c.hold(null); spin = 1; c.sfx("ok"); }, w: 0.1 },
      { p: [pad[0] + 0.9, 4.0, pad[2] + 0.4], d: 0.4, w: 0.45, r: [0.1, 0, 0], on: () => {
          c.tween(0.3, (v) => msg.scale.set(Math.max(0.02, 1 - v), 1, 1), 0, () => { msg.visible = false; msg.scale.setScalar(1); msg.position.set(...start); });
          card.position.set(pad[0], 1.45, pad[2]);
          card.visible = false;
          c.tween(0.35, (v) => { card.visible = true; card.scale.set(Math.max(0.02, v), 1, 1); }, 0.3);
          c.move(d, [d.position.x, d.position.y, out], 0.6);
        } },
      { p: [pad[0], 2.2, pad[2]], d: 0.35, g: 1, on: () => c.hold(card) },
      { p: [cab[0], d.position.y + 2.4, out + 0.6], d: 0.85, b: 1.0, arc: 0.5, f: 2 },
      { p: [cab[0], d.position.y + 1.0, out + 0.45], d: 0.3, g: 0, w: 0.15, on: () => { c.hold(null); c.move(card, [cab[0], d.position.y - 0.05, out + 0.5], 0.15); } },
      { p: [cab[0] - 2.8, d.position.y + 2.0, 4.8], d: 0.5, f: 3, b: 0, on: () => { c.move(d, [d.position.x, d.position.y, cab[2]], 0.4, 0, () => c.thump(0.15)); c.move(card, [cab[0], card.position.y, cab[2] + 0.5], 0.4, 0, () => (card.visible = false)); }, w: 0.5 },
      { p: [cab[0] - 2.6, 5.6, 5.2], d: 0.4, f: 4, r: [-0.2, 0.7, 0], on: () => { orders++; refresh(); c.sfx("ok"); c.pop(web); c.pop(mob, 0.1); }, w: 0.8 },
      { d: 0.1, on: () => { msg.visible = true; c.pop(msg); } },
    ];
  };
  return {
    g,
    view: { at: [0.9, 3.8, 2.8], az: -0.12, el: 0.17, w: 19.4, h: 10 },
    phone: { w: 19.4 },
    rest: [-1.0, 6.0, 4.2],
    base: -1.3,
    loop: 6,
    play: () => send(start, n++ % 3),
    tap: (id) => send(start, id[0] === "d" ? +id.slice(1) : n++ % 3),
    drop: (_id, at) => send([at.x, at.y, at.z], n++ % 3),
    reset,
    tick(_t, dt) {
      spin = Math.max(0, spin - dt * 0.55);
      agent.rotation.y += dt * (0.35 + spin * 14);
    },
  };
};

/* ==================================================================== ehr == */
/** A closed box shows only its requests. The robot reads their shape, cuts a key to match, and the box opens. */
export const ehr: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c,
    CUT = [0.9, 1.9, 1.3, 2.3, 0.7, 1.6],
    box: XYZ = [3.6, 0, 1.7],
    S = 5.2;
  const front = box[2] + 1.7;
  k.mesh(
    new Parts()
      .add(rbox(S, 0.4, 3.4, 0.1), C.ink, [0, 0.2, 0])
      .add(rbox(S, S - 0.2, 0.3, 0.1), C.white, [0, S / 2 + 0.2, 1.55])
      .add(rbox(0.3, S - 0.2, 3.4, 0.1), C.white, [-S / 2 + 0.15, S / 2 + 0.2, 0])
      .add(rbox(0.3, S - 0.2, 3.4, 0.1), C.white, [S / 2 - 0.15, S / 2 + 0.2, 0])
      .add(rbox(S, S - 0.2, 0.3, 0.1), "#dfe7ee", [0, S / 2 + 0.2, -1.55])
      .geometry(),
    k.painted,
    box,
    g,
  );
  k.label("eClinicalWorks", 4.7, 0.8, [box[0], 4.65, front + 0.012], g, { weight: 800, size: 0.68 });
  k.label("Closed. No booking API.", 4.7, 0.5, [box[0], 4.08, front + 0.012], g, { weight: 600, size: 0.38, fg: "#4a5a70" });
  // the lock: six slots of different height
  k.board(4.3, 3.0, (q, w, h) => { q.fillStyle = C.ink; q.beginPath(); q.roundRect(0, 0, w, h, 0.14); q.fill(); CUT.forEach((v, i) => { q.fillStyle = "#4e617e"; q.fillRect(0.32 + i * 0.64, h - 0.3 - v, 0.46, v); }); }, [box[0], 2.1, front + 0.01], g);
  const lid = new THREE.Group();
  k.mesh(rbox(S + 0.24, 0.36, 3.7, 0.12), C.coral, [0, 0.18, 1.8], lid);
  lid.position.set(box[0], S + 0.2, box[2] - 1.8);
  g.add(lid);
  c.pick(lid, "lid");
  // what comes out of it
  const papers = ["Patient created", "Visit booked"].map((t, i) => {
    const o = new THREE.Group();
    k.mesh(rbox(2.3, 2.9, 0.16, 0.06), i ? C.sun : C.mint, [0, 0, 0], o);
    k.board(2.3, 2.9, (q) => {
      q.fillStyle = C.ink;
      if (i) { q.fillRect(0.7, 0.35, 0.9, 0.85); q.fillStyle = C.sun; for (let n = 0; n < 6; n++) q.fillRect(0.8 + (n % 3) * 0.26, 0.62 + Math.floor(n / 3) * 0.27, 0.17, 0.17); }
      else { q.beginPath(); q.arc(1.15, 0.58, 0.25, 0, 7); q.fill(); q.beginPath(); q.roundRect(0.68, 0.9, 0.94, 0.42, 0.2); q.fill(); }
      const [a, b] = t.split(" ");
      k.line(q, a, 1.15, 1.72, 0.56, C.ink, { weight: 800, max: 2 });
      k.line(q, b, 1.15, 2.26, 0.56, C.ink, { weight: 800, max: 2 });
    }, [0, 0, 0.085], o);
    o.position.set(box[0] - 1.2 + i * 2.4, 3.4, box[2] + 0.1 + i * 0.3);
    o.visible = false;
    g.add(o);
    return o;
  });
  // the workbench where the key is cut
  const bench: XYZ = [-3.7, 0, 4.0];
  k.mesh(new Parts().add(rbox(5.2, 1.1, 2.4, 0.1), "#ffffff", [bench[0], 0.55, bench[2]]).add(rbox(4.6, 0.12, 1.4, 0.04), C.pink, [bench[0], 1.15, bench[2]]).geometry(), k.painted, [0, 0, 0], g);
  k.label("API wrapper", 4.4, 0.72, [bench[0], 0.58, bench[2] + 1.21], g, { weight: 800, size: 0.6 });
  const key = new THREE.Group();
  k.mesh(rbox(4.1, 0.4, 0.5, 0.1), C.orange, [0, 0.2, 0], key);
  const teeth = CUT.map((_, i) => k.mesh(rbox(0.46, 1, 0.42, 0.06).translate(0, 0.5, 0), C.cobalt, [-1.6 + i * 0.64, 0.38, 0], key));
  g.add(key);
  c.pick(key, "key", true);
  const cut = (i: number, v: number) => (teeth[i].scale.y = Math.max(0.12, v));
  // the requests, seen on the wire
  k.mesh(rbox(6.0, 0.1, 0.34, 0.04), C.ink, [-0.4, 0.06, 6.2], g);
  k.label("requests", 2.6, 0.7, [-0.4, 0.012, 7.0], g, { fg: "#fff", size: 0.66, weight: 700 }).mesh.rotation.x = -Math.PI / 2;
  const pkts = CUT.map(() => { const m = k.mesh(rbox(0.5, 0.5, 0.5, 0.08), C.sun, [2.4, 0.36, 6.2], g); m.visible = false; return m; });
  const home: XYZ = [bench[0], 1.22, bench[2]];
  let open = 0;
  const reset = () => {
    key.position.set(...home);
    key.rotation.set(0, 0, 0);
    teeth.forEach((_, i) => cut(i, 0));
    lid.rotation.x = 0;
    papers.forEach((p) => (p.visible = false));
    pkts.forEach((p) => (p.visible = false));
    open = 0;
  };
  reset();
  const unlock = () => {
    c.sfx("ok");
    c.thump(0.25);
    c.tween(0.9, (v) => (lid.rotation.x = -1.75 * (1 + 2 * (v - 1) ** 3 + (v - 1) ** 2)), 0.1);
    papers.forEach((p, i) => {
      p.visible = false;
      c.tween(0.8, (v) => { p.visible = true; p.position.y = 3.4 + 3.6 * (1 - (1 - v) ** 3); p.rotation.y = (1 - v) * 2.4; }, 0.45 + i * 0.5, () => c.sfx("ok"));
    });
    open = 1;
  };
  const insert = (from: XYZ): Move[] => {
    return [
      { p: [from[0], from[1] + 2.9, from[2]], d: 0.5, b: -1.8 },
      { p: [from[0], from[1] + 2.75, from[2]], d: 0.2, g: 1, on: () => c.hold(key, [0, -2.75, 0]), f: 2 },
      { p: [box[0] - 0.4, 4.2, front + 2.6], d: 0.9, b: 1.4, arc: 0.6 },
      { p: [box[0], 3.4, front + 0.5], d: 0.5, f: 3, on: () => { c.hold(null); c.move(key, [box[0], 0.52, front + 0.24], 0.25, 0, unlock); }, w: 0.6, g: 0 },
      { p: [box[0] - 4.4, 5.8, 4.8], d: 0.6, f: 4, r: [-0.3, 0.6, 0], b: -1.4, w: 1.6 },
    ];
  };
  const make = (): Move[] => {
    reset();
    c.flow(0);
    pkts.forEach((p, i) => c.tween(1.0, (v) => { p.visible = v < 1; p.position.x = 2.4 - v * 5.2; }, 0.15 + i * 0.22));
    return [
      { p: [-0.6, 3.2, 5.6], d: 0.7, b: -1.2, w: 0.9, r: [0.2, 0, 0], f: 0 },
      ...teeth.map((_, i): Move => ({
        p: [bench[0] - 1.6 + i * 0.64, 2.2 + CUT[i] + 0.25, bench[2] + 0.1],
        d: i ? 0.3 : 0.6,
        w: 0.1,
        b: -1.8,
        g: 1,
        f: 1,
        on: () => { c.tween(0.25, (v) => cut(i, CUT[i] * v)); c.sound.tone(300 + CUT[i] * 160, { dur: 0.12, gain: 0.15, type: "square" }); },
      })),
      ...insert(home),
    ];
  };
  return {
    g,
    view: { at: [0.3, 3.9, 2.4], az: 0.12, el: 0.1, w: 16, h: 10.2 },
    phone: { w: 15.6 },
    rest: [-0.9, 5.8, 4.4],
    base: -1.4,
    loop: 8,
    play: make,
    tap: make,
    drop(_id, at) {
      if (open) return make();
      teeth.forEach((_, i) => cut(i, CUT[i]));
      return insert([at.x, at.y, at.z]);
    },
    reset,
  };
};

/* =============================================================== checkout == */
const NX = 25,
  NY = 20;
/** Five hundred orders on one table. Stock appears, one sweep, all paid. */
export const checkout: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c,
    N = NX * NY,
    SX = 0.62,
    SZ = 0.36;
  const table = new THREE.Group();
  table.position.set(0, 1.5, 5.2);
  table.rotation.x = 0.32;
  g.add(table);
  k.mesh(new Parts().add(rbox(NX * SX + 0.7, 0.4, NY * SZ + 0.7, 0.1), C.ink, [0, -0.26, 0]).geometry(), k.painted, [0, 0, 0], table);
  k.mesh(new Parts().add(rbox(0.5, 2.6, 0.5, 0.08), C.white, [-6.8, 1.1, 2.4]).add(rbox(0.5, 2.6, 0.5, 0.08), C.white, [6.8, 1.1, 2.4]).geometry(), k.painted, [0, 0, 0], g);
  const face = (bg: string, paid: boolean) => {
    const cv = document.createElement("canvas");
    cv.width = 112;
    cv.height = 64;
    const q = cv.getContext("2d")!;
    q.fillStyle = bg;
    q.fillRect(0, 0, 112, 64);
    if (paid) tick(q, 56, 32, 44, "#fff");
    else {
      q.fillStyle = C.coral;
      q.fillRect(12, 14, 30, 36);
      q.fillStyle = "#a9b8c6";
      q.fillRect(52, 18, 46, 9);
      q.fillRect(52, 36, 30, 9);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 });
  };
  const edge = k.mat("#e7edf1"),
    tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(SX - 0.07, 0.1, SZ - 0.06), [edge, edge, face("#ffffff", false), face(C.green, true), edge, edge], N);
  tiles.frustumCulled = false;
  tiles.receiveShadow = true;
  table.add(tiles);
  const turn = new Float32Array(N),
    want = new Uint8Array(N),
    m4 = new THREE.Matrix4(),
    e = new THREE.Euler();
  const put = (i: number) => {
    const col = i % NX,
      row = Math.floor(i / NX);
    m4.makeRotationFromEuler(e.set(turn[i] * Math.PI, 0, 0));
    m4.setPosition((col - (NX - 1) / 2) * SX, 0.02 + Math.sin(turn[i] * Math.PI) * 0.35, (row - (NY - 1) / 2) * SZ);
    tiles.setMatrixAt(i, m4);
  };
  for (let i = 0; i < N; i++) put(i);
  // the sweeping bar
  const bar = new THREE.Group();
  k.mesh(new Parts().add(rbox(0.5, 0.5, NY * SZ + 0.3, 0.1), C.sun, [0, 0.25, 0]).add(rbox(0.7, 0.8, 1.2, 0.1), C.ink, [0, 0.8, -1.2]).geometry(), k.painted, [0, 0, 0], bar);
  bar.rotation.x = 0.32;
  g.add(bar);
  const X0 = -(NX * SX) / 2 - 0.7;
  bar.position.set(X0, 1.62, 5.2);
  // the signs behind
  let stock = false,
    count = 0;
  const signs = (q: CanvasRenderingContext2D) => {
    q.fillStyle = stock ? C.green : C.coral;
    q.fillRect(0, 0, 5.8, 2.2);
    k.line(q, stock ? "In stock" : "Sold out", 2.9, 0.86, 1.15, stock ? "#fff" : C.ink, { weight: 800 });
    k.line(q, stock ? "checkout starts" : "watching", 2.9, 1.72, 0.48, stock ? "#fff" : C.ink, { weight: 600 });
    q.fillStyle = C.white;
    q.fillRect(6.1, 0, 6.6, 2.2);
    k.line(q, `${count} / 500`, 9.4, 0.86, 1.2, C.ink, { weight: 800 });
    k.line(q, `orders, ${project("ecommerce").metric.value} each`, 9.4, 1.72, 0.48, "#41526a", { weight: 600 });
  };
  const sign = k.board(12.7, 2.2, signs, [0, 7.2, -2.6], g, 90);
  k.mesh(new Parts().add(rbox(13.1, 2.6, 0.24, 0.08), C.ink, [0, 7.2, -2.76]).add(rbox(0.3, 6, 0.3, 0.05), C.ink, [-5, 3, -2.9]).add(rbox(0.3, 6, 0.3, 0.05), C.ink, [5, 3, -2.9]).geometry(), k.painted, [0, 0, 0], g);
  c.pick(tiles, "tiles");
  let busy = true;
  const clear = () => {
    want.fill(0);
    stock = false;
    count = 0;
    busy = true;
    sign.draw(signs);
  };
  const HZ = 5.2 - 1.2 * Math.cos(0.32),
    HY = 1.62 + 1.2 * Math.sin(0.32) + 1.35;
  const reset = () => { bar.position.x = X0; };
  return {
    g,
    view: { at: [0, 3.5, 2.6], az: -0.12, el: 0.6, w: 19, h: 14.2 },
    phone: { w: 17 },
    rest: [-5.6, 5.4, 4.2],
    base: -5.4,
    loop: 6,
    play() {
      clear();
      c.flow(0);
      c.move(bar, [X0, 1.62, 5.2], 0.4);
      return [
        { p: [X0, HY + 1.4, HZ], d: 0.7, b: -6.5, f: 0, w: 0.5 },
        { p: [X0, HY, HZ], d: 0.25, g: 1, f: 1, on: () => { c.hold(bar); stock = true; sign.draw(signs); c.sfx("ok"); }, w: 0.3 },
        { p: [-X0, HY, HZ], d: 1.7, b: 6.5, f: 3, g: 0, on: () => { c.hold(null); c.sfx("ok"); }, w: 0.4 },
        { p: [4.4, 6.0, 4.0], d: 0.6, b: 4.4, f: 4, r: [-0.4, -0.3, 0], w: 1.4 },
        { p: [4.2, 6.0, 4.0], d: 0.2, on: () => c.move(bar, [X0, 1.62, 5.2], 0.9, 2.2) },
      ];
    },
    tap() {
      return this.play();
    },
    reset,
    tick(_t, dt) {
      if (!busy && !stock) return;
      if (stock) {
        const edgeAt = bar.position.x;
        let n = 0;
        for (let i = 0; i < N; i++) {
          if (!want[i] && ((i % NX) - (NX - 1) / 2) * SX < edgeAt) want[i] = 1;
          n += want[i];
        }
        if (n > count) {
          count = n;
          sign.draw(signs);
          c.flow(2);
        }
      }
      busy = false;
      for (let i = 0; i < N; i++) {
        if (turn[i] === want[i]) continue;
        busy = true;
        turn[i] = clamp(turn[i] + Math.sign(want[i] - turn[i]) * Math.max(dt, c.reduced ? 1 : 0) * 5);
        put(i);
      }
      if (busy) tiles.instanceMatrix.needsUpdate = true;
    },
  };
};

/* ============================================================== ticketing == */
/** One controller, fifty copies: every small robot repeats what the big one does. */
export const ticketing: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k, arm } = c,
    N = 50,
    S = 0.27,
    part = (p: Parts) => { const m = new THREE.InstancedMesh(p.geometry(), k.painted, N); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; };
  const side: XYZ = [0, 0, Math.PI / 2];
  const base = part(new Parts().add(new THREE.BoxGeometry(4.4, 0.7, 4.4), C.white, [0, 0.35, 0]).add(new THREE.CylinderGeometry(1.05, 1.1, 0.9, 14), C.ink, [0, 1.1, 0])),
    up = part(new Parts().add(new THREE.BoxGeometry(1.1, L1, 1.2), C.sun, [0, L1 / 2, 0]).add(new THREE.CylinderGeometry(0.8, 0.8, 1.6, 12), C.ink, [0, 0, 0], side)),
    fo = part(new Parts().add(new THREE.BoxGeometry(0.9, L2 - 0.3, 0.9), C.sun, [0, L2 / 2, 0]).add(new THREE.CylinderGeometry(0.72, 0.72, 1.5, 12), C.ink, [0, 0, 0], side)),
    hd = part(new Parts().add(new THREE.BoxGeometry(1.5, 1.1, 1.3), C.white, [0, -0.8, 0]).add(new THREE.BoxGeometry(1.1, 0.5, 0.1), C.ink, [0, -0.78, 0.68]).add(new THREE.BoxGeometry(0.3, 0.8, 0.9), C.coral, [-0.5, -1.6, 0]).add(new THREE.BoxGeometry(0.3, 0.8, 0.9), C.coral, [0.5, -1.6, 0]));
  // each holds its own seat ticket
  const ticketGeo = new Parts().add(new THREE.BoxGeometry(2.7, 1.5, 0.24), C.orange).add(new THREE.BoxGeometry(1.5, 0.3, 0.27), "#fff", [0, 0.2, 0]).add(new THREE.BoxGeometry(0.9, 0.22, 0.27), "#fff", [-0.3, -0.3, 0]);
  const tk = part(ticketGeo);
  const pos = Array.from({ length: N }, (_, i) => new THREE.Vector3(((i % 10) - 4.5) * 1.86, Math.floor(i / 10) * 0.0, 4.6 + Math.floor(i / 10) * 1.95));
  const rows = Array.from({ length: 5 }, () => ({ j: { yaw: 0, upper: 0, fore: 0 } as Joints, q: new THREE.Quaternion() }));
  const root = new THREE.Matrix4(),
    m = new THREE.Matrix4(),
    r = new THREE.Matrix4(),
    e = new THREE.Euler(),
    sc = new THREE.Vector3(S, S, S),
    id = new THREE.Quaternion(),
    v = new THREE.Vector3();
  const got = new Uint8Array(N);
  let holding = false;
  // the monitor
  const paint = (q: CanvasRenderingContext2D) => {
    let n = 0;
    got.forEach((x) => (n += x));
    q.fillStyle = "#0f2566";
    q.fillRect(0, 0, 12, 4.3);
    k.line(q, "50 sessions", 0.4, 0.62, 0.72, "#fff", { align: "left", weight: 800 });
    k.line(q, n ? `${n} seats` : "in the queue", 11.6, 0.62, 0.62, n ? "#7df0b2" : C.sun, { align: "right", weight: 700 });
    for (let i = 0; i < N; i++) {
      const x = 0.4 + (i % 10) * 1.13,
        y = 1.2 + Math.floor(i / 10) * 0.58;
      q.fillStyle = got[i] ? "#2fcf85" : "#3c58ad";
      q.fillRect(x, y, 1.03, 0.48);
      if (got[i]) tick(q, x + 0.51, y + 0.24, 0.3, "#0f2566");
    }
  };
  k.mesh(new Parts().add(rbox(12.5, 4.8, 0.3, 0.1), C.white, [0, 0, -0.18]).add(rbox(0.4, 5, 0.3, 0.05), C.white, [-4, -4.4, -0.3]).add(rbox(0.4, 5, 0.3, 0.05), C.white, [4, -4.4, -0.3]).geometry(), k.painted, [0, 7.3, -3.2], g);
  const mon = k.board(12, 4.3, paint, [0, 7.3, -3.2 + 0.0], g, 80);
  mon.mesh.position.z = -3.02;
  // the controller the big arm stands behind
  const big = new THREE.Group();
  k.mesh(ticketGeo.geometry(), k.painted, [0, 0, 0], big);
  big.visible = false;
  g.add(big);
  k.mesh(new Parts().add(rbox(4.6, 2.3, 1.1, 0.1), C.white, [0, 1.15, 2.2]).geometry(), k.painted, [0, 0, 0], g);
  k.label("Controller", 4, 0.8, [0, 1.85, 2.76], g, { weight: 800, size: 0.72 });
  const wrist = new THREE.Vector3(),
    back = new THREE.Vector3();
  const place = () => {
    for (let i = 0; i < N; i++) {
      const w = rows[Math.floor(i / 10)],
        p = pos[i];
      root.compose(p, id, sc);
      base.setMatrixAt(i, root);
      m.copy(root).multiply(r.makeRotationFromEuler(e.set(0, w.j.yaw, 0))).multiply(r.makeTranslation(0, 2.15, 0.3)).multiply(r.makeRotationFromEuler(e.set(w.j.upper, 0, 0)));
      up.setMatrixAt(i, m);
      m.multiply(r.makeTranslation(0, L1, 0)).multiply(r.makeRotationFromEuler(e.set(w.j.fore, 0, 0)));
      fo.setMatrixAt(i, m);
      v.set(0, L2, 0).applyMatrix4(m);
      m.compose(v, w.q, sc);
      hd.setMatrixAt(i, m);
      m.multiply(r.makeTranslation(0, -LH - 0.75, 0));
      if (!holding && !got[i]) m.makeScale(0, 0, 0);
      tk.setMatrixAt(i, m);
    }
    for (const x of [base, up, fo, hd, tk]) x.instanceMatrix.needsUpdate = true;
  };
  solve(new THREE.Vector3(0, 6, 4), rows[0].j, wrist);
  rows.forEach((w) => Object.assign(w.j, rows[0].j));
  place();
  void back;
  const start = (): Move[] => {
    got.fill(0);
    holding = false;
    big.visible = false;
    mon.draw(paint);
    c.flow(0);
    const order = Array.from({ length: N }, (_, i) => (i * 7) % N);
    return [
      { p: [0, 6.6, 3.6], d: 0.6, f: 0, r: [-0.5, 0, 0] },
      { p: [0, 3.0, 4.6], d: 0.6, g: 1, f: 1, on: () => c.sfx("grab"), w: 0.35 },
      { p: [2.6, 5.4, 4.0], d: 0.45, f: 2, r: [-0.2, 0.4, 0] },
      { p: [-2.6, 5.4, 4.0], d: 0.6, r: [-0.2, -0.4, 0] },
      { p: [0, 2.8, 4.8], d: 0.5, f: 3, w: 0.4, on: () => { holding = true; big.visible = true; c.hold(big, [0, -0.75, 0]); order.forEach((n, i) => c.tween(0.01, () => { if (!got[n]) { got[n] = 1; if (i % 3 === 0 || i === N - 1) { mon.draw(paint); c.sound.tone(500 + i * 9, { dur: 0.06, gain: 0.06 }); } } }, 0.3 + i * 0.03)); } },
      { p: [0, 7.4, 3.9], d: 0.6, r: [-0.6, 0, 0], f: 4, w: 1.7 },
      { p: [1.6, 7.0, 3.9], d: 0.35, r: [-0.5, 0.3, 0.3] },
      { p: [-1.6, 7.0, 3.9], d: 0.45, r: [-0.5, -0.3, -0.3] },
      { p: [0, 6.6, 3.9], d: 0.4, r: [-0.5, 0, 0], w: 0.6 },
    ];
  };
  return {
    g,
    view: { at: [0, 3.75, 4.4], az: 0, el: 0.33, w: 20.4, h: 14 },
    phone: { w: 20.4 },
    rest: [0, 6.0, 4.2],
    base: 0,
    loop: 7,
    play: start,
    tap: start,
    reset() {
      big.visible = false;
      holding = false;
    },
    tick(_t, dt) {
      // each row follows the one in front of it, a moment later
      let j = arm.joints,
        q = arm.quat;
      const a = dt ? 1 - Math.exp(-dt * 16) : 1;
      for (const w of rows) {
        w.j.yaw += (j.yaw - w.j.yaw) * a;
        w.j.upper += (j.upper - w.j.upper) * a;
        w.j.fore += (j.fore - w.j.fore) * a;
        w.q.slerp(q, a);
        j = w.j;
        q = w.q;
      }
      place();
    },
  };
};

/* ============================================================ copy trading == */
/** The big robot makes a trade. Three others mirror it one block later, each with its own share. */
export const copyTrading: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c;
  const SC = 0.46;
  const token = (col: string, t: string) => {
    const o = new THREE.Group();
    k.mesh(drum(0.72, 0.5, 0.08, 6), col, [0, 0.25, 0], o);
    const l = k.label(t, 1.0, 0.8, [0, 0.505, 0], o, { weight: 800, size: 0.74 });
    l.mesh.rotation.x = -Math.PI / 2;
    g.add(o);
    return o;
  };
  const stand = (x: number, z: number, w: number, a: string, b: string, name: string) => {
    k.mesh(
      new Parts()
        .add(rbox(w, 0.7, w * 0.5, 0.08), C.white, [x, 0.35, z])
        .add(rbox(w * 0.42, 0.06, w * 0.38, 0.03), a, [x - w * 0.24, 0.72, z])
        .add(rbox(w * 0.42, 0.06, w * 0.38, 0.03), b, [x + w * 0.24, 0.72, z])
        .geometry(),
      k.painted,
      [0, 0, 0],
      g,
    );
    k.label(name, w * 0.94, 0.56, [x, 0.36, z + w * 0.25 + 0.006], g, { weight: 800, size: 0.5 });
  };
  const MX = -5.0,
    MZ = 4.4;
  stand(MX, MZ, 4.6, "#ffd1c7", "#bfeeda", "Target wallet");
  const main = token(C.coral, "A");
  c.pick(main, "main");
  type Copier = { arm: Arm; x: number; z: number; share: number; tokens: THREE.Group[]; label: ReturnType<typeof k.board>; seq: { t: number } };
  const place = [
    [1.2, 0.9],
    [4.9, 1.7],
    [8.6, 2.5],
  ];
  const trims: [string, string][] = [
    [C.cobalt, C.white],
    [C.sun, C.white],
    [C.ink, C.white],
  ];
  const copiers = place.map(([x, z], i): Copier => {
    const a = new Arm(k, trims[i][0], trims[i][1], "", C.orange);
    a.g.scale.setScalar(SC);
    a.g.position.set(x, 1.4, z);
    g.add(a.g);
    k.mesh(rbox(2.6, 1.5, 2.0, 0.1), i === 2 ? C.white : C.white, [x, 0.75, z], g);
    stand(x, z + 2.75, 3.1, "#ffd1c7", "#bfeeda", `Copier ${i + 1}`);
    const l = k.board(1.9, 0.62, () => {}, [x, 1.05, z + 1.012], g);
    const tokens = [0, 1, 2].map(() => { const t = token(C.coral, ""); t.scale.setScalar(0.62); c.pick(t, "share" + i); return t; });
    c.pick(a.g, "share" + i);
    return { arm: a, x, z, share: [2, 1, 3][i], tokens, label: l, seq: { t: -1 } };
  });
  const side = (o: Copier, n: number, right: boolean): XYZ => [o.x + (right ? 0.74 : -0.74), 0.75 + n * 0.33, o.z + 2.75];
  const lay = (o: Copier, right = false) => {
    o.tokens.forEach((t, n) => { t.visible = n < o.share; t.position.set(...side(o, n, right)); paintToken(t, right); });
    o.label.draw((q) => k.line(q, `share ${o.share}x`, 0.95, 0.31, 0.5, C.ink, { weight: 700 }));
  };
  const paintToken = (t: THREE.Group, on: boolean) => ((t.children[0] as THREE.Mesh).material = k.mat(on ? C.mint : C.coral));
  const home: XYZ = [MX - 1.1, 0.75, MZ],
    out: XYZ = [MX + 1.1, 0.75, MZ];
  // the chain: a row of linked blocks on the floor
  const chain = new THREE.Group();
  const blocks = Array.from({ length: 9 }, (_, i) => {
    const m = k.mesh(rbox(1.9, 0.6, 1.2, 0.1), new THREE.MeshStandardMaterial({ color: "#dfe9ff", roughness: 0.45 }), [(i - 4) * 2.35, 0.3, 0], chain);
    if (i) k.mesh(rbox(0.6, 0.16, 0.3, 0.05), C.ink, [(i - 4.5) * 2.35, 0.3, 0], chain);
    return m;
  });
  const cap = k.board(7.6, 0.7, () => {}, [0, 0.02, 1.15], chain);
  cap.mesh.rotation.x = -Math.PI / 2;
  const say = (t: string) => cap.draw((q) => k.line(q, t, 3.8, 0.35, 0.6, "#fff", { weight: 700 }));
  say("blocks on the chain");
  chain.position.set(0, 0, 8.0);
  g.add(chain);
  const light = (i: number, col: string) => (blocks[i].material as THREE.MeshStandardMaterial).color.set(col);
  const dim = () => blocks.forEach((_, i) => light(i, "#dfe9ff"));
  let swapped = false;
  const reset = () => {
    main.position.set(...home);
    paintToken(main, false);
    copiers.forEach((o) => { o.seq.t = -1; lay(o); });
    swapped = false;
    dim();
  };
  reset();
  const HT = 0.85;
  const trade = (): Move[] => {
    reset();
    return [
      { p: [home[0], 3.6, home[2]], d: 0.7, b: MX, g: 0, f: 0 },
      { p: [home[0], home[1] + HT, home[2]], d: 0.3, g: 1, on: () => c.hold(main, [0, -HT, 0]) },
      { p: [MX, 4.0, MZ], d: 0.4, f: 1, on: () => paintToken(main, true) },
      { p: [out[0], out[1] + HT, out[2]], d: 0.4, g: 0, on: () => { c.hold(null); c.move(main, out, 0.1); light(4, C.orange); say("target trade in this block"); c.sfx("ok"); swapped = true; copiers.forEach((o, i) => (o.seq.t = -i * 0.08)); }, w: 0.1 },
      { p: [MX + 0.6, 5.2, 4.6], d: 0.5, r: [-0.3, 0.7, 0], f: 2, w: 0.7 },
      { d: 0.2, r: [-0.3, 0.7, 0], f: 3, w: 1.3 },
    ];
  };
  const tmp = new THREE.Vector3();
  const KEY: [number, XYZ, number][] = [
    // time, place relative to the stand (x side, height, z), grip
    [0, [0, 6, 4.6], 0],
    [0.45, [-1, 0, 0], 0],
    [0.6, [-1, 0, 0], 1],
    [0.95, [0, 2.6, 0], 1],
    [1.3, [1, 0, 0], 1],
    [1.45, [1, 0, 0], 0],
    [2.0, [0, 6, 4.6], 0],
  ];
  const toArm = (o: Copier, key: XYZ, res: THREE.Vector3) => {
    if (key[2] === 4.6) return res.set(0, 5.4, 4.6);
    return res.set((key[0] * 0.74) / SC, (0.75 + o.share * 0.33 + 0.2 + key[1] * 0.5 - 1.4) / SC, 2.75 / SC);
  };
  const tmp2 = new THREE.Vector3();
  return {
    g,
    view: { at: [0.6, 2.7, 3.6], az: -0.4, el: 0.4, w: 19.4, h: 10.4 },
    phone: { w: 18.6 },
    rest: [-4.4, 5.4, 4.6],
    base: MX,
    loop: 6,
    play: trade,
    tap(id) {
      if (id.startsWith("share")) {
        const o = copiers[+id.slice(5)];
        o.share = (o.share % 3) + 1;
        c.sfx("grab");
        c.say(`Copier ${+id.slice(5) + 1} now takes ${o.share}x`);
        lay(o);
        return;
      }
      return trade();
    },
    reset,
    tick(t, dt) {
      copiers.forEach((o, i) => {
        const a = o.arm;
        let s = o.seq.t;
        if (swapped && s < 9) o.seq.t = s += dt;
        if (s < 0 || s >= 2) {
          a.tip.lerp(tmp.set(Math.sin(t * 0.9 + i) * 0.5, 5.2 + Math.sin(t * 1.4 + i) * 0.12, 4.6), dt ? 0.12 : 1);
          a.grip = 0;
          if (s >= 2 && o.tokens[0].position.x < o.x) lay(o, true);
        } else {
          let n = 0;
          while (n < KEY.length - 2 && s > KEY[n + 1][0]) n++;
          const [t0, p0] = KEY[n],
            [t1, p1, g1] = KEY[n + 1],
            u = clamp((s - t0) / (t1 - t0)),
            e = u * u * (3 - 2 * u);
          toArm(o, p0, tmp);
          toArm(o, p1, tmp2);
          a.tip.lerpVectors(tmp, tmp2, e);
          a.grip = g1;
          if (s > 0.6 && s < 1.3) {
            const f = (s - 0.6) / 0.7;
            o.tokens.forEach((q, m) => { q.position.set(o.x + a.tip.x * SC, 1.4 + a.tip.y * SC - 0.2 - (o.share - m) * 0.33, o.z + 2.75); if (f > 0.5) paintToken(q, true); });
          } else if (s >= 1.3 && o.tokens[0].position.x < o.x + 0.8) {
            o.tokens.forEach((q, m) => q.position.set(...side(o, m, true)));
            light(5, C.green);
            say("copies land in the next one");
          }
        }
        a.quat.identity();
        a.pose();
        a.look(0, 0, Math.sin(t * 1.1 + i * 2) > 0.985 ? 0.08 : 1);
      });
    },
  };
};
