/* Projects 1 to 3: the old office with a new hatch, the sealed clinic, the wall of lockers. */
import * as THREE from "three";
import { damp, lerp, rng } from "../../../_shared/kit";
import { PROJECT_FLOW } from "../../../_shared/story";
import { C, ease, spring, type Part, type V3 } from "../kit";
import type { Build } from "../types";

/* ------------------------------------------------------------- Field Ops --- */
export const buildFieldOps: Build = ({ kit, replay }) => {
  const group = new THREE.Group();
  const L = 9.4,
    H = 4.9,
    W = 5,
    wood = "#a86a3b",
    pale = "#d8ab6f";
  group.add(
    kit.container({ L, H, W, col: "#7d8f5a", open: "flr", floor: "#8a5a36" }),
    kit.model([
      // panelled walls, a picture rail, shelves of files: untouched for years
      { box: [L - 0.4, H - 0.4, 0.08], at: [0, H / 2, -W / 2 + 0.24], col: "#efe0b4" },
      { box: [L - 0.4, 1.3, 0.12], at: [0, 0.82, -W / 2 + 0.3], col: wood },
      ...Array.from({ length: 10 }, (_, i): Part => ({
        box: [0.05, 1.2, 0.05],
        at: [-4.3 + i * 0.96, 0.82, -W / 2 + 0.38],
        col: "#8a5129",
        r: 0.01,
      })),
      { box: [3.2, 0.12, 0.6], at: [2.9, 3.05, -2], col: wood },
      ...Array.from({ length: 11 }, (_, i): Part => ({
        box: [0.22, 0.62 + (i % 3) * 0.06, 0.42],
        at: [1.55 + i * 0.265, 3.44, -2],
        rot: [0, 0, i === 7 ? 0.14 : 0],
        col: ["#7a3b32", "#3f5c4a", "#c9a24b", "#54627a"][i % 4],
        r: 0.03,
      })),
      // desk, chair, and the desktop software on its monitor
      { box: [3.3, 0.16, 1.5], at: [2.2, 1.35, -0.7], col: wood, r: 0.05 },
      { box: [0.9, 1.15, 1.3], at: [3.3, 0.76, -0.7], col: "#94582f" },
      { box: [0.14, 1.2, 1.3], at: [0.7, 0.75, -0.7], col: "#94582f" },
      { box: [2.05, 1.4, 0.14], at: [2, 2.3, -0.95], col: "#4c5560", r: 0.06 },
      { box: [0.24, 0.3, 0.2], at: [2, 1.55, -0.95], col: "#4c5560" },
      { box: [0.8, 0.06, 0.5], at: [2, 1.45, -0.9], col: "#4c5560" },
      { box: [1.3, 0.07, 0.42], at: [2, 1.46, -0.3], col: "#e8e2d2", r: 0.03 },
      { box: [0.9, 0.12, 0.9], at: [2, 0.86, 0.9], col: "#3f5c4a", r: 0.05 },
      { box: [0.9, 1, 0.12], at: [2, 1.5, 1.32], col: "#3f5c4a", r: 0.05 },
      { cyl: [0.06, 0.06, 0.7], at: [2, 0.5, 0.9], col: C.dark },
      // a window onto the yard
      { box: [2, 1.4, 0.1], at: [-0.1, 2.75, -2.2], col: wood },
      { box: [1.74, 1.14, 0.06], at: [-0.1, 2.75, -2.14], col: "#a5dcef" },
      { box: [0.07, 1.2, 0.1], at: [-0.1, 2.75, -2.12], col: wood },
      // filing cabinet: the original data files
      { box: [2.1, 2.9, 1.3], at: [-2.5, 1.65, -1.4], col: "#69766a", r: 0.05 },
      // the ends, cut open for the new hatches
      ...[-1, 1].flatMap((s): Part[] => [
        { box: [0.14, H - 0.4, 1.5], at: [s * (L / 2 - 0.1), H / 2, -1.62], col: "#7d8f5a" },
        { box: [0.14, H - 0.4, 0.9], at: [s * (L / 2 - 0.1), H / 2, 1.95], col: "#7d8f5a" },
        { box: [0.14, 0.9, 2.4], at: [s * (L / 2 - 0.1), 0.6, 0.3], col: "#7d8f5a" },
        { box: [0.14, 0.9, 2.4], at: [s * (L / 2 - 0.1), H - 0.6, 0.3], col: "#7d8f5a" },
        // bright new frame
        { box: [0.5, 0.26, 2.9], at: [s * (L / 2 - 0.05), 1.02, 0.3], col: "#17c964", r: 0.08 },
        { box: [0.5, 0.26, 2.9], at: [s * (L / 2 - 0.05), 3.36, 0.3], col: "#17c964", r: 0.08 },
        { box: [0.5, 2.5, 0.26], at: [s * (L / 2 - 0.05), 2.2, -1.04], col: "#17c964", r: 0.08 },
        { box: [0.5, 2.5, 0.26], at: [s * (L / 2 - 0.05), 2.2, 1.64], col: "#17c964", r: 0.08 },
      ]),
    ]),
  );
  const erp = kit.screen(1.86, 1.2, 420, (g, w, h) => {
    g.fillStyle = "#1c3f8f";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#e9edf5";
    g.fillRect(0, 0, w, 44);
    g.fillStyle = "#1c3f8f";
    g.font = kit.font(30, false, 700);
    g.fillText("FoxPro ERP", 14, 33);
    g.fillStyle = "#ffe07a";
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 4; k++) g.fillRect(16 + k * 100, 68 + i * 33, [70, 52, 80, 40][(i + k) % 4], 13);
  });
  erp.position.set(2, 2.3, -0.87);
  group.add(erp);
  const drawers = [0, 1, 2].map((i) => {
    const d = kit.model([
      { box: [1.9, 0.82, 1.1], at: [0, 0, 0], col: "#86947f", r: 0.05 },
      { box: [0.7, 0.1, 0.12], at: [0, 0.16, 0.6], col: "#e4dfcc", r: 0.03 },
    ]);
    const t = kit.letters([".DBF", ".DBF", ".DBF"][i], 0.9, 0.34, {
      folds: false,
      stencil: false,
      col: "#26352b",
    });
    t.position.set(0, -0.14, 0.56);
    d.add(t);
    d.position.set(-2.5, 0.75 + i * 0.92, -1.22);
    group.add(d);
    return d;
  });
  // the new line from the hatch up to the roof, where web and mobile stand
  group.add(
    kit.model([
      { box: [0.24, 0.24, 1.1], at: [L / 2 + 0.3, 2.6, 0.3], col: "#17c964" },
      { box: [0.24, H - 2, 0.24], at: [L / 2 + 0.3, H / 2 + 1.3, 0.3], col: "#17c964" },
      { box: [2.4, 0.24, 0.24], at: [L / 2 - 0.8, H + 0.22, 0.3], col: "#17c964" },
    ]),
  );
  // outside left: the customer's phone. On the roof: web and mobile
  const phone = kit.model([
    { box: [1.7, 3.2, 0.24], col: C.navy, r: 0.16 },
    { box: [1.5, 2.9, 0.02], at: [0, 0, 0.13], col: "#d9f7df", r: 0.01 },
  ]);
  const chat = kit.screen(1.5, 2.9, 300, (g, w, h) => {
    g.fillStyle = "#d9f7df";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#128c4b";
    g.fillRect(0, 0, w, 92);
    g.fillStyle = "#ffffff";
    g.font = kit.font(42, false, 700);
    g.fillText("WhatsApp", 22, 62);
    const bubble = (x: number, y: number, a: number, b: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.roundRect(x, y, a, b, 16);
      g.fill();
    };
    bubble(60, 124, 220, 74, "#8fe3a2");
    g.fillStyle = C.navy;
    g.font = kit.font(38, false, 650);
    g.fillText("Catalog", 84, 173);
    bubble(18, 224, 232, 296, "#ffffff");
    ["#ff8a3c", "#1f4fdb", "#ffc21a", "#0fa69c"].forEach((col, i) =>
      bubble(36 + (i % 2) * 102, 242 + Math.floor(i / 2) * 102, 92, 92, col),
    );
    bubble(36, 456, 150, 18, "#c4ced6");
    bubble(36, 486, 104, 18, "#dbe2e8");
  });
  chat.position.z = 0.145;
  phone.add(chat);
  phone.position.set(-5.5, 1.95, 3.7);
  phone.rotation.y = 0.24;
  const laptop = kit.model([
    { box: [3, 2, 0.14], at: [0, 1.75, 0], col: C.navy, r: 0.08 },
    { box: [2.8, 1.8, 0.03], at: [0, 1.75, 0.08], col: "#ffffff", r: 0.01 },
    { box: [3.1, 0.14, 1.6], at: [0, 0.7, 0.7], col: C.steel, r: 0.05 },
    { box: [2.6, 0.05, 0.8], at: [0, 0.79, 0.6], col: C.navy, r: 0.02 },
    { box: [2.4, 0.6, 1.2], at: [0, 0.3, 0.5], col: "#17c964", r: 0.06 },
    { box: [0.9, 1.7, 0.16], at: [1.9, 1, 1.4], rot: [0, -0.3, 0], col: C.navy, r: 0.1 },
    { box: [0.78, 1.5, 0.02], at: [1.925, 1, 1.485], rot: [0, -0.3, 0], col: "#ffffff", r: 0.01 },
  ]);
  laptop.position.set(1.4, H, 0.3);
  laptop.rotation.y = -0.1;
  laptop.scale.setScalar(1.3);
  // what both of them show, live from the old files
  const page = (g: CanvasRenderingContext2D, w: number, h: number, small: boolean) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#12813f";
    g.fillRect(0, 0, w, small ? h * 0.13 : h * 0.16);
    ["Invoices", "Stock", "Reports"].forEach((t, i) => {
      const y = h * (small ? 0.2 : 0.24) + i * h * (small ? 0.25 : 0.24),
        bw = small ? w * 0.86 : w * 0.4;
      g.fillStyle = ["#d8f5e1", "#fff0c4", "#dbe5ff"][i];
      g.fillRect(small ? w * 0.07 : w * 0.05, y, bw, h * 0.2);
      g.fillStyle = C.navy;
      g.font = kit.font(small ? w * 0.17 : h * 0.105, false, 700);
      g.fillText(t, small ? w * 0.12 : w * 0.08, y + h * (small ? 0.125 : 0.135));
    });
  };
  const web = kit.screen(2.8, 1.8, 560, (g, w, h) => page(g, w, h, false));
  web.position.set(0, 1.75, 0.1);
  const app = kit.screen(0.78, 1.5, 220, (g, w, h) => page(g, w, h, true));
  app.position.set(1.93, 1, 1.5);
  app.rotation.y = -0.3;
  laptop.add(web, app);
  const live = [0.6, 1, 0.8, 1.3].map((h, i) => {
    const m = kit.model([
      { box: [0.24, h, 0.08], at: [0, h / 2, 0], col: [C.red, C.cobalt, C.yellow, "#17c964"][i], r: 0.03 },
    ]);
    m.position.set(0.1 + i * 0.32, 0.92, 0.15);
    laptop.add(m);
    return m;
  });
  group.add(phone, laptop);
  const message = kit.model([
    { box: [1.05, 0.72, 0.4], col: "#23c55e", r: 0.14 },
    { box: [0.3, 0.3, 0.3], at: [-0.3, -0.34, 0], rot: [0, 0, 0.78], col: "#23c55e", r: 0.03 },
    ...[-0.2, 0, 0.2].map((y): Part => ({
      box: [0.6, 0.09, 0.04],
      at: [0, y * 0.9, 0.21],
      col: "#ffffff",
      r: 0.02,
    })),
  ]);
  const order = kit.model([
    { box: [0.8, 1, 0.08], col: "#ffffff", r: 0.03 },
    ...[0.3, 0.1, -0.1].map((y): Part => ({ box: [0.55, 0.08, 0.1], at: [0, y, 0], col: C.navy, r: 0.02 })),
    { box: [0.3, 0.2, 0.1], at: [0.12, -0.32, 0], col: "#17c964", r: 0.02 },
  ]);
  // the agent: a small helper with a four-pointed star
  const star = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2,
      r = i % 2 ? 0.13 : 0.4;
    if (i) star.lineTo(Math.sin(a) * r, Math.cos(a) * r);
    else star.moveTo(0, r);
  }
  const agent = kit.model([
    { box: [1.1, 0.95, 0.8], col: "#ffffff", r: 0.24 },
    {
      geo: new THREE.ExtrudeGeometry(star, { depth: 0.08, bevelEnabled: false }),
      at: [0, 0, 0.4],
      col: C.cobalt,
    },
    { cyl: [0.3, 0.14, 0.24], at: [0, -0.58, 0], col: C.cobalt },
    { box: [0.18, 0.5, 0.2], at: [-0.64, -0.1, 0.1], col: C.cobalt, r: 0.07 },
    { box: [0.18, 0.5, 0.2], at: [0.64, -0.1, 0.1], col: C.cobalt, r: 0.07 },
  ]);
  group.add(message, order, agent);
  const f = PROJECT_FLOW.fieldops;
  const labels = [
    kit.label(f[0].name, [-5.5, 3.7, 3.7]),
    kit.label(f[1].name, [-1.6, 3.6, 1.4]),
    kit.label(f[2].name, [-2.5, 0.2, 0.6]),
    kit.label(f[3].name, [2, 3.15, -0.8]),
    kit.label(f[4].name, [1.4, H + 3.7, 0.3]),
  ];
  return {
    group,
    view: { at: [-0.5, 4.2, 1], az: -0.2, el: 0.13, w: 12.8, h: 10.6, phone: { w: 13, h: 10.4, az: -0.12 } },
    steps: [0.3, 1.9, 3.3, 5, 6.1],
    dur: 7.8,
    labels,
    update({ u, time, dt }) {
      const a = ease(u, 0.4, 1.8);
      message.visible = u > 0.3 && u < 2.5;
      message.position.set(
        lerp(-5.4, -1.2, a) - Math.sin(a * Math.PI) * 0.9,
        2.3 + Math.sin(a * Math.PI) * 0.4,
        lerp(4.2, 1.1, a),
      );
      message.scale.setScalar(Math.max(0.01, spring(u, 0.3, 0.8) * (1 - ease(u, 2, 2.5))));
      const w = ease(u, 2.9, 3.7);
      agent.position.set(lerp(-0.4, -1.1, w), 2.1 + Math.sin(time * 2) * 0.08, lerp(1.1, 0.7, w));
      agent.rotation.set(
        0,
        u > 1.9 && u < 2.9 ? Math.sin((u - 1.9) * 6.28) * 0.35 : -w * 0.5 * (1 - ease(u, 4.4, 5)),
        0,
      );
      labels[1].position.y = agent.position.y + 0.75;
      const p = ease(u, 3.1, 4),
        down = ease(u, 4, 4.5);
      order.visible = u > 2.5 && u < 4.7;
      order.scale.setScalar(spring(u, 2.5, 2.9));
      order.position.set(lerp(-1.2, -2.5, p), lerp(2.1, 2.9, p) - down * 1.1, lerp(1.7, -0.3, p));
      const open = ease(u, 3, 3.4) * (1 - ease(u, 4.6, 5));
      drawers.forEach((d, i) => (d.position.z = -1.22 + (i === 1 ? open * 0.95 : 0)));
      (erp.material as THREE.MeshStandardMaterial).emissiveIntensity =
        0.3 + (u > 5 && u < 6 ? Math.abs(Math.sin(u * 9)) * 0.45 : 0);
      live.forEach((m, i) => {
        const t = 0.25 + ease(u, 6.1 + i * 0.16, 6.7 + i * 0.16) * 0.75;
        m.scale.y = damp(m.scale.y, t, 14, dt);
      });
    },
    hits: [
      { mesh: phone, tap: () => replay() },
      { mesh: laptop, tap: () => replay() },
      { mesh: agent, tap: () => replay() },
    ],
  };
};

/* ------------------------------------------------------------------- EHR --- */
export const buildClinic: Build = ({ kit, replay }) => {
  const group = new THREE.Group();
  const w = 6.4,
    h = 6.6,
    d = 5.4,
    white = "#fbfdfc",
    mint = "#7fd6c4";
  // the sealed unit, end on
  group.add(
    kit.model([
      { box: [0.3, h, d], at: [-w / 2, h / 2, 0], col: white },
      { box: [0.3, h, d], at: [w / 2, h / 2, 0], col: white },
      { box: [w + 0.3, 0.34, d], at: [0, h, 0], col: white },
      { box: [w, 0.3, d], at: [0, 0.15, 0], col: mint },
      { box: [w, h, 0.2], at: [0, h / 2, -d / 2], col: "#d8f3ec" },
      ...[-1, 1].flatMap((x) =>
        [0.2, h].map((y): Part => ({
          box: [0.56, 0.5, 0.5],
          at: [x * (w / 2), y, d / 2 - 0.1],
          col: mint,
          r: 0.07,
        })),
      ),
      { box: [w + 0.4, 0.8, 0.3], at: [0, h + 0.55, d / 2 - 0.2], col: C.red, r: 0.06 },
    ]),
  );
  const sign = kit.letters("CLINIC", 4.4, 0.72, { folds: false });
  sign.position.set(0, h + 0.55, d / 2 - 0.04);
  group.add(sign);
  // two doors that have never opened by themselves
  const doors = [-1, 1].map((s) => {
    const g = new THREE.Group();
    const m = kit.model([
      { box: [w / 2 - 0.18, h - 0.6, 0.2], at: [(-s * (w / 2 - 0.18)) / 2, 0, 0], col: white, r: 0.05 },
      { box: [0.6, 1.9, 0.08], at: [-s * (w / 2 - 0.18) * 0.5 + 0, 0.7, 0.13], col: C.red, r: 0.03 },
      { box: [1.9, 0.6, 0.08], at: [-s * (w / 2 - 0.18) * 0.5 + 0, 0.7, 0.13], col: C.red, r: 0.03 },
      { box: [0.14, 1.2, 0.16], at: [-s * (w / 2 - 0.5), -0.8, 0.18], col: C.steel, r: 0.05 },
    ]);
    g.add(m);
    g.position.set((s * (w - 0.36)) / 2, h / 2 + 0.05, d / 2 + 0.24);
    group.add(g);
    return g;
  });
  // inside: a patient, a bed and a week of appointments
  group.add(
    kit.model([
      { box: [2.6, 0.3, 1.5], at: [1.35, 1.1, 0], col: "#ffffff", r: 0.12 },
      { box: [2.7, 0.18, 1.6], at: [1.35, 0.9, 0], col: mint, r: 0.05 },
      { box: [0.6, 0.26, 1.1], at: [2.25, 1.36, 0], col: "#bfe8df", r: 0.1 },
      ...[0.3, 2.4].flatMap((x) =>
        [-0.6, 0.6].map((z): Part => ({ box: [0.12, 0.7, 0.12], at: [x, 0.6, z], col: C.steel })),
      ),
      { box: [5.5, 3.7, 0.12], at: [0, 4.2, -2.5], col: C.navy, r: 0.05 },
    ]),
  );
  // the room lights itself, so that it reads as bright behind the doors
  const lamp = new THREE.Mesh(
    new THREE.PlaneGeometry(w - 0.3, h - 0.3),
    new THREE.MeshStandardMaterial({ color: "#d8f7ef", emissive: "#bff0e4", emissiveIntensity: 0.55 }),
  );
  lamp.position.set(0, h / 2, -2.58);
  const calendar = kit.screen(5.3, 3.5, 900, (g, cw, ch) => {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, cw, ch);
    g.fillStyle = C.navy;
    g.fillRect(0, 0, cw, 96);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = kit.font(62, false, 700);
    g.fillText("Appointments", cw / 2, 70);
    ["Mon", "Tue", "Wed", "Thu", "Fri"].forEach((day, c) => {
      const x = 20 + c * 174;
      g.fillStyle = C.navy;
      g.font = kit.font(44, false, 650);
      g.fillText(day, x + 82, 152);
      for (let k = 0; k < 3; k++) {
        g.fillStyle = (k * 5 + c) % 4 === 1 ? "#8fdcc8" : "#e3ebee";
        g.beginPath();
        g.roundRect(x, 176 + k * 138, 164, 124, 12);
        g.fill();
      }
    });
  });
  (calendar.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6;
  calendar.position.set(0, 4.2, -2.42);
  group.add(lamp, calendar);
  const booked = kit.model([
    { box: [0.98, 0.74, 0.2], col: C.green, r: 0.06 },
    { box: [0.12, 0.3, 0.05], at: [0.06, 0.02, 0.12], rot: [0, 0, -0.6], col: "#fff", r: 0.01 },
    { box: [0.12, 0.18, 0.05], at: [-0.12, -0.05, 0.12], rot: [0, 0, 0.7], col: "#fff", r: 0.01 },
  ]);
  group.add(booked);
  const patient = kit.model(kit.personParts(C.orange));
  patient.scale.setScalar(1.75);
  group.add(patient);
  // the web app on the left; what it sends, in shapes nobody explained
  const code: [string, string][] = [
    [C.pink, "ball"],
    [C.yellow, "box"],
    [C.cobalt, "cyl"],
    [C.orange, "bar"],
  ];
  const shapeOf = ([col, k]: [string, string], z = 0): Part[] =>
    k === "ball"
      ? [{ ball: 0.36, at: [0, 0, z], col }]
      : k === "box"
        ? [{ box: [0.6, 0.6, 0.6], at: [0, 0, z], col, r: 0.08 }]
        : k === "cyl"
          ? [{ cyl: [0.34, 0.34, 0.6], at: [0, 0, z], rot: [Math.PI / 2, 0, 0], col }]
          : [{ box: [0.34, 0.76, 0.5], at: [0, 0, z], rot: [0, 0, 0.7], col, r: 0.08 }];
  const app = kit.model([
    { box: [3, 4.3, 0.24], at: [0, 2.9, 0], col: C.navy, r: 0.12 },
    { box: [2.76, 4, 0.04], at: [0, 2.9, 0.13], col: "#ffffff", r: 0.02 },
    { box: [2.76, 0.6, 0.05], at: [0, 4.6, 0.135], col: "#c5d2dc", r: 0.02 },
    { box: [0.4, 0.8, 0.4], at: [0, 0.4, 0], col: C.navy },
    { box: [1.8, 0.16, 1.2], at: [0, 0.1, 0], col: C.navy },
  ]);
  app.position.set(-4.9, 0, 3.9);
  app.rotation.y = 0.26;
  const appText = kit.letters("Web app", 1.7, 0.42, { folds: false, stencil: false, col: C.navy });
  appText.position.set(0, 4.6, 0.17);
  app.add(appText);
  const wrapper = kit.model([
    { box: [2.9, 4.6, 0.7], at: [0, 2.7, 0], col: C.teal, r: 0.12 },
    ...code.map((_, i): Part => ({
      box: [0.86, 0.86, 0.06],
      at: [i % 2 ? 0.62 : -0.62, 3 - Math.floor(i / 2) * 1.16, 0.34],
      col: "#075b56",
      r: 0.05,
    })),
    { box: [1.8, 0.4, 1.4], at: [0, 0.2, 0], col: "#075b56" },
  ]);
  wrapper.position.set(4.9, 0, 3.9);
  wrapper.rotation.y = -0.26;
  const wrapText = kit.letters("API", 2.2, 0.86, { folds: false });
  wrapText.position.set(0, 4.3, 0.37);
  wrapper.add(wrapText);
  group.add(app, wrapper);
  const originals = code.map((c, i) => {
    const m = kit.model(shapeOf(c));
    m.position.set(i % 2 ? 0.62 : -0.62, 3.6 - Math.floor(i / 2) * 1.2, 0.3);
    app.add(m);
    return m;
  });
  const copies = code.map((c) => {
    const m = kit.model(shapeOf(c));
    group.add(m);
    return m;
  });
  const from = originals.map((m) => m.position.clone().applyEuler(app.rotation).add(app.position)),
    to = code.map((_, i) =>
      new THREE.Vector3(i % 2 ? 0.62 : -0.62, 3 - Math.floor(i / 2) * 1.16, 0.55)
        .applyEuler(wrapper.rotation)
        .add(wrapper.position),
    );
  const f = PROJECT_FLOW.ehr;
  const labels = [
    kit.label(f[0].name, [-4.9, 5.2, 3.9]),
    kit.label(f[1].name, [0, 5.3, 6]),
    kit.label(f[2].name, [4.9, 5.2, 3.9]),
    kit.label(f[3].name, [-1.4, 2.7, 1.4]),
    kit.label(f[4].name, [1.02, 3.5, -2]),
  ];
  return {
    group,
    late: [1, 3, 4],
    view: { at: [0, 3.5, 1.5], az: 0.12, el: 0.13, w: 14, h: 9.4, phone: { w: 14.8, h: 8.8 } },
    steps: [0.3, 1.4, 3.2, 4.4, 5.9],
    dur: 7.6,
    labels,
    update({ u, time, dt }) {
      originals.forEach((m, i) => {
        const beat = Math.max(0, Math.sin(time * 3 - i * 0.9));
        m.scale.setScalar(
          1 +
            beat * 0.14 +
            ease(u, 0.3 + i * 0.22, 0.5 + i * 0.22) * (1 - ease(u, 0.6 + i * 0.22, 1 + i * 0.22)) * 0.35,
        );
      });
      copies.forEach((m, i) => {
        const t = ease(u, 1.4 + i * 0.36, 2.5 + i * 0.36);
        m.visible = t > 0.001;
        m.position.lerpVectors(from[i], to[i], t);
        m.position.y += Math.sin(t * Math.PI) * 1.4;
        m.position.z += Math.sin(t * Math.PI) * 2.6;
        m.rotation.y = t * Math.PI * 2 + wrapper.rotation.y;
      });
      wrapper.position.y = Math.sin(ease(u, 3.5, 4) * Math.PI) * 0.35;
      const open = ease(u, 3.9, 4.7);
      doors.forEach(
        (g, i) => (g.position.x = damp(g.position.x, (i ? 1 : -1) * ((w - 0.36) / 2 + open * 2.7), 10, dt)),
      );
      patient.scale.setScalar(Math.max(0.01, spring(u, 4.6, 5.2) * 1.75 * (u > 4.6 ? 1 : 0)));
      patient.position.set(-1.4, 0.3, 0.9);
      labels[1].visible = labels[1].visible && u < 3.6;
      const b = ease(u, 5.9, 6.7);
      booked.visible = u > 5.9;
      booked.position.set(
        lerp(-1.4, 1.02, b),
        lerp(2.6, 2.94, b) + Math.sin(b * Math.PI) * 0.9,
        lerp(1.4, -2.3, b),
      );
      booked.scale.setScalar(1.7 - b * 0.7);
      booked.rotation.y = (1 - b) * 3;
    },
    hits: [...doors, app, wrapper].map((mesh) => ({ mesh, tap: () => replay() })),
  };
};

/* -------------------------------------------------------------- Checkout --- */
/** Letters drawn with doors: 4 by 7 cells each, two centred lines. Counted from the bottom left, like the doors. */
const GLYPHS: Record<string, string[]> = {
  S: ["1111", "1000", "1000", "1111", "0001", "0001", "1111"],
  O: ["1111", "1001", "1001", "1001", "1001", "1001", "1111"],
  L: ["1000", "1000", "1000", "1000", "1000", "1000", "1111"],
  D: ["1110", "1001", "1001", "1001", "1001", "1001", "1110"],
  U: ["1001", "1001", "1001", "1001", "1001", "1001", "1111"],
  T: ["111", "010", "010", "010", "010", "010", "010"],
  I: ["111", "010", "010", "010", "010", "010", "111"],
  N: ["1001", "1101", "1101", "1011", "1011", "1001", "1001"],
  C: ["1111", "1000", "1000", "1000", "1000", "1000", "1111"],
  K: ["1001", "1001", "1010", "1100", "1010", "1001", "1001"],
};
function pixels(lines: string[], cols: number, rows: number, shift = 0) {
  const on = Array<boolean>(cols * rows).fill(false);
  lines.forEach((line, l) => {
    const wide = [...line].reduce((sum, ch) => sum + GLYPHS[ch][0].length + 1, -1);
    let x = Math.floor((cols - wide) / 2) + shift;
    for (const ch of line) {
      GLYPHS[ch].forEach((bits, k) => {
        const y = rows - 3 - l * 9 - k;
        [...bits].forEach((b, i) => (on[y * cols + x + i] = b === "1"));
      });
      x += GLYPHS[ch][0].length + 1;
    }
  });
  return on;
}
export const buildCheckout: Build = ({ kit, replay }) => {
  const group = new THREE.Group();
  const cols = 25,
    rows = 20,
    n = cols * rows,
    s = 0.56,
    W = cols * s,
    H = rows * s;
  const wall = new THREE.Group();
  wall.position.set(0, 0.5, -1.4);
  group.add(wall);
  // frame
  wall.add(
    kit.model([
      { box: [W + 0.9, 0.5, 1.7], at: [0, -0.25, -0.4], col: C.navy },
      { box: [W + 0.9, 0.5, 1.7], at: [0, H + 0.25, -0.4], col: C.yellow },
      { box: [0.45, H + 1, 1.7], at: [-W / 2 - 0.22, H / 2, -0.4], col: C.yellow },
      { box: [0.45, H + 1, 1.7], at: [W / 2 + 0.22, H / 2, -0.4], col: C.yellow },
      { box: [W, H, 0.1], at: [0, H / 2, -1], col: "#8f1247" },
      ...Array.from({ length: cols - 1 }, (_, i): Part => ({
        box: [0.05, H, 0.9],
        at: [(i + 1) * s - W / 2, H / 2, -0.5],
        col: C.yellow,
        r: 0.01,
      })),
      ...Array.from({ length: rows - 1 }, (_, i): Part => ({
        box: [W, 0.05, 0.9],
        at: [0, (i + 1) * s, -0.5],
        col: C.yellow,
        r: 0.01,
      })),
    ]),
  );
  const door = kit.instanced(
    kit.bake([
      { box: [s - 0.07, s - 0.07, 0.06], at: [(s - 0.07) / 2, 0, 0], col: "#ffffff", r: 0.02 },
      { box: [0.06, 0.16, 0.05], at: [s - 0.17, 0, 0.05], col: C.navy, r: 0.01 },
    ]),
    n,
  );
  const goods = kit.instanced(
    kit.bake([
      { box: [0.36, 0.34, 0.36], col: "#ffffff", r: 0.04 },
      { box: [0.09, 0.35, 0.37], col: C.navy, r: 0.01 },
    ]),
    n,
  );
  wall.add(door, goods);
  const o = new THREE.Object3D(),
    c = new THREE.Color(),
    r = rng(5),
    tones = ["#ff8a3c", "#28c2b4", "#ffd43c", "#ffffff", "#6aa5ff"];
  // the doors spell what the shop says: sold out until the restock, in stock once they spring open
  const before = pixels(["SOLD", "OUT"], cols, rows),
    after = pixels(["IN", "STOCK"], cols, rows, 1); // an open door stands one place to the left
  const shut = Array.from(
      { length: n },
      (_, i) => new THREE.Color(before[i] ? "#e01f63" : r() < 0.5 ? "#ffffff" : "#ffe6ee"),
    ),
    sprung = Array.from({ length: n }, (_, i) =>
      new THREE.Color(after[i] ? "#ffffff" : "#16a85e").multiplyScalar(1.5),
    ); // open doors face away from the sun
  const seed = Array.from({ length: n }, (_, i) => {
    door.setColorAt(i, shut[i]);
    goods.setColorAt(i, c.set(tones[Math.floor(r() * 5)]));
    return { a: r(), b: r(), d: r() };
  });
  // the watcher: a light frame that checks shelf after shelf
  const watch = kit.model([
    { box: [W + 1.6, 0.12, 0.12], at: [0, 0.34, 0], col: C.cobalt },
    { box: [W + 1.6, 0.12, 0.12], at: [0, -0.34, 0], col: C.cobalt },
    { box: [0.3, 1.1, 0.7], at: [-W / 2 - 0.75, 0, -0.2], col: C.cobalt, r: 0.06 },
    { box: [0.3, 1.1, 0.7], at: [W / 2 + 0.75, 0, -0.2], col: C.cobalt, r: 0.06 },
  ]);
  wall.add(watch);
  // the order board on top
  const state = { k: 0 };
  const board = kit.screen(9.4, 2, 940, (g, w, h) => {
    g.fillStyle = C.navy;
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffffff";
    g.textAlign = "left";
    g.font = kit.font(136, false, 800);
    const full = state.k >= 1;
    g.fillText(full ? "500+" : String(Math.round(state.k * 500)), 34, 146);
    g.font = kit.font(52, false, 650);
    g.fillText(full ? "orders, under 2 s each" : "orders", 392, 130);
    g.fillStyle = "#4a6076";
    g.fillRect(0, h - 22, w, 22);
    g.fillStyle = C.yellow;
    g.fillRect(0, h - 22, w * state.k, 22);
  });
  board.position.set(0, H + 1.72, -0.2);
  wall.add(board, kit.model([{ box: [9.8, 2.4, 0.4], at: [0, H + 1.7, -0.45], col: C.navy, r: 0.1 }]));
  // shoppers' bags at the foot, where the parcels land
  const f = PROJECT_FLOW.ecommerce;
  const labels = [
    kit.label(f[0].name, [-6, 5, 0]),
    kit.label(f[1].name, [-6.4, 12.3, 0]),
    kit.label(f[2].name, [-7.2, 2.6, 1.4]),
    kit.label(f[3].name, [0.6, 1, 6.4]),
    kit.label(f[4].name, [0, H + 3.4, -1.4]),
  ];
  let drawn = -1;
  return {
    group,
    late: [1, 2, 3],
    view: { at: [0.2, 7, 0], az: 0.62, el: 0.05, w: 15.4, h: 17.4, phone: { w: 16, h: 15.6, az: 0.5 } },
    steps: [0, 1.7, 2, 3, 4],
    dur: 5.6,
    rest: 5,
    labels,
    update({ u, reduced }) {
      const y = reduced ? H * 0.5 : u < 1.7 ? H * (0.5 + 0.44 * Math.cos(u * 3.4)) : H * 0.5;
      watch.position.set(0, y, 0.14);
      labels[0].position.y = y + 0.9;
      const back = 0; // the doors stay open until the next restock
      for (let i = 0; i < n; i++) {
        const cx = i % cols,
          cy = Math.floor(i / cols),
          x = (cx + 0.5) * s - W / 2,
          yy = (cy + 0.5) * s,
          far = Math.hypot(x, yy - H / 2) / 9,
          k = seed[i],
          t0 = 1.75 + far * 0.3;
        const open = u < t0 ? 0 : spring(u, t0, t0 + 0.35);
        door.setColorAt(i, open > 0.4 ? sprung[i] : shut[i]);
        o.position.set(x - (s - 0.07) / 2, yy, 0);
        o.rotation.set(0, -open * 2.05 + back, 0);
        o.scale.setScalar(1);
        o.updateMatrix();
        door.setMatrixAt(i, o.matrix);
        // each parcel leaps out and lands on the quay
        const t1 = t0 + 0.12 + k.a * 0.25,
          t = Math.max(0, Math.min(1, (u - t1) / (0.8 + k.d * 0.35))),
          lx = x + (k.b - 0.5) * 5,
          lz = 2.2 + k.a * 7.4,
          ly = 0.17 - 0.5 + Math.floor(k.d * 2.4) * 0.36;
        o.position.set(
          lerp(x, lx, t),
          t < 1 ? lerp(yy, ly, t * t) + Math.sin(t * Math.PI) * 1.1 : ly,
          lerp(-0.4, lz, t),
        );
        o.rotation.set(t * 6.28 * (k.a > 0.5 ? 1 : -1), t * 3 + k.b * t * 3, 0);
        if (t >= 1) o.rotation.x = 0;
        o.scale.setScalar(u < t1 && u < 1.7 ? 0.9 : 1.15);
        o.updateMatrix();
        goods.setMatrixAt(i, o.matrix);
      }
      door.instanceColor!.needsUpdate = true;
      door.instanceMatrix.needsUpdate = goods.instanceMatrix.needsUpdate = true;
      const done = u < 2 ? 0 : Math.min(1, (u - 2) / 1.8);
      if (Math.abs(done - drawn) > 0.03 || (done !== drawn && (done === 0 || done === 1))) {
        state.k = drawn = done;
        board.redraw();
      }
    },
    hits: [{ mesh: wall, tap: () => replay() }],
  };
};
export type { V3 };
