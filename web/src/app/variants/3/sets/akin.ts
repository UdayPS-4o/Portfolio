/* Akin: the display. The app runs on it, and what the app does rises out of the glass. */
import * as THREE from "three";
import { ROLES } from "../../_shared/content";
import { ROLE_FLOW } from "../../_shared/story";
import { C, ease, hump, pill, pop, type Stage, type Workshop } from "../build";

const CITY_COLOR = ["#ff5a1f", "#2450e0", "#12936a", "#7a55e0"];

function drawMap(
  c: CanvasRenderingContext2D,
  W: number,
  H: number,
  font: (px: number, wt?: number) => string,
) {
  c.fillStyle = "#eaf1e4";
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#a8d8f5";
  c.beginPath();
  c.moveTo(W * 0.62, 0);
  c.bezierCurveTo(W * 0.5, H * 0.2, W * 0.95, H * 0.34, W * 0.8, H * 0.55);
  c.bezierCurveTo(W * 0.7, H * 0.72, W * 0.95, H * 0.8, W, H * 0.86);
  c.lineTo(W, 0);
  c.fill();
  pill(c, W * 0.08, H * 0.3, W * 0.3, H * 0.13, 20, "#bfe3a8");
  pill(c, W * 0.4, H * 0.66, W * 0.26, H * 0.12, 20, "#bfe3a8");
  c.strokeStyle = "#ffffff";
  c.lineCap = "round";
  for (const [a, b, d, e, l] of [
    [0, 0.24, 1, 0.16, 26],
    [0, 0.5, 1, 0.42, 34],
    [0, 0.8, 1, 0.66, 26],
    [0.2, 0, 0.3, 1, 26],
    [0.5, 0.1, 0.62, 1, 34],
    [0.82, 0.2, 0.72, 1, 18],
    [0, 0.64, 0.6, 0.36, 18],
  ]) {
    c.lineWidth = l;
    c.beginPath();
    c.moveTo(W * a, H * b);
    c.lineTo(W * d, H * e);
    c.stroke();
  }
  // app bar on top, tabs below
  pill(c, 26, 26, W - 52, 104, 36, C.ink);
  c.fillStyle = "#fff";
  c.font = font(54, 800);
  c.fillText("Akin", 62, 97);
  pill(c, W - 150, 44, 92, 68, 28, "#ff5a7d");
  pill(c, 26, H - 136, W - 52, 110, 40, "#ffffff");
  ["Map", "Events", "Tickets"].forEach((t, i) => {
    c.font = font(38, 700);
    c.textAlign = "center";
    if (!i) pill(c, 44, H - 120, (W - 88) / 3, 78, 30, "#ffd5de");
    c.fillStyle = C.ink;
    c.fillText(t, 44 + ((W - 88) / 3) * (i + 0.5), H - 68);
  });
}

export function akinStage(w: Workshop): Stage {
  const cities = ROLES.find((r) => r.id === "akin")!.cities!;
  const flow = ROLE_FLOW.akin;
  const W = 4.4,
    H = 7.4;
  // the display lies on the table, its flat cable behind it
  const display = w.group();
  const body = w.slab(W, H, 0.3, 0.62, w.mat("#1b2335", 0.35), 0.07);
  const map = w.print(W - 0.3, H - 0.3, 0.5, 150, (c, a, b) => drawMap(c, a, b, w.type));
  map.mesh.position.z = 0.16;
  const cable = w.box(1.3, 1.5, 0.05, w.mat(C.yellow, 0.4), 0.02);
  cable.position.set(0.7, H / 2 + 0.6, -0.1);
  display.add(body, map.mesh, cable);
  display.rotation.x = -Math.PI / 2;
  display.position.y = 0.2;

  const on = w.group(); // things that stand on the display, y up
  on.position.y = 0.36;

  // sign in: four digits of a one-time code
  const digits = [0, 1, 2, 3].map((i) => {
    const b = w.box(0.72, 0.3, 0.86, "#ffffff", 0.1);
    const dot = w.words("•", 0.9, C.ink, 800);
    dot.rotation.x = -Math.PI / 2;
    dot.position.set(0, 0.155, 0.0);
    const g = w.group(b, dot);
    g.position.set(-1.29 + i * 0.86, 0, 1.75);
    on.add(g);
    return g;
  });
  // find: members on the map
  const spots: [number, number, string][] = [
    [-1.45, -1.9, "#ff5a7d"],
    [-0.4, -1.1, "#2450e0"],
    [1.1, -2.05, "#ff5a1f"],
    [-1.5, 0.1, "#12936a"],
    [0.35, 0.35, "#ff5a7d"],
    [1.45, -0.55, "#7a55e0"],
  ];
  const pins = spots.map(([x, z, color]) => {
    const head = w.mesh(new THREE.SphereGeometry(0.3, 24, 18), w.mat(color, 0.3));
    head.position.y = 0.82;
    const tip = w.mesh(new THREE.ConeGeometry(0.235, 0.66, 24), w.mat(color, 0.3));
    tip.rotation.x = Math.PI;
    tip.position.y = 0.36;
    const face = w.mesh(new THREE.SphereGeometry(0.14, 16, 12), w.mat("#fff", 0.4));
    face.position.set(0, 0.88, 0.2);
    const g = w.group(head, tip, face);
    g.position.set(x, 0, z);
    on.add(g);
    return g;
  });
  // book: one card for each city
  const cards = cities.map((name, i) => {
    const b = w.slab(1.75, 2.1, 0.12, 0.2, w.mat(CITY_COLOR[i], 0.4), 0.03);
    const f = w.print(1.6, 1.95, 0.14, 130, (c, a, h) => {
      c.fillStyle = CITY_COLOR[i];
      c.fillRect(0, 0, a, h);
      c.fillStyle = "rgba(255,255,255,.28)";
      const roofs = [
        [0.5, 0.7, 0.36, 0.62, 0.45],
        [0.3, 0.62, 0.8, 0.5, 0.36],
        [0.55, 0.9, 0.7, 1, 0.6],
        [0.35, 0.5, 1.05, 0.45, 0.3],
      ][i];
      roofs.forEach((r, k) => c.fillRect(12 + k * 38, h * 0.68 - r * 92, 32, r * 92));
      c.fillStyle = "#fff";
      c.fillRect(12, h * 0.68, a - 24, 5);
      c.font = w.type(name.length > 7 ? 33 : 42, 800);
      c.fillText(name, 14, h - 24);
    });
    f.mesh.position.z = 0.066;
    const g = w.group(b, f.mesh);
    g.position.set(-2.9 + i * 1.95, 1.06, -4.7);
    return g;
  });
  // ticket: slides up out of the glass
  const tShape = new THREE.Shape();
  tShape.moveTo(-1.7, -0.95);
  tShape.lineTo(1.7, -0.95);
  tShape.lineTo(1.7, 0.95);
  tShape.lineTo(-1.7, 0.95);
  for (const y of [-0.95, 0.95]) {
    const p = new THREE.Path();
    p.absarc(0.75, y * 0.86, 0.13, 0, 7, false);
    tShape.holes.push(p);
  }
  const ticketBody = w.cut(tShape, 0.1, w.mat("#fff4df", 0.5), 0.02);
  const ticketFace = w.print(3.3, 1.8, 0.05, 140, () => {});
  ticketFace.mesh.position.z = 0.056;
  const ticket = w.group(ticketBody, ticketFace.mesh);
  on.add(ticket);
  const drawTicket = (city: number) =>
    ticketFace.draw((c, a, h) => {
      c.fillStyle = CITY_COLOR[city];
      c.fillRect(0, 0, a * 0.7, 58);
      c.fillStyle = "#fff";
      c.font = w.type(36, 800);
      c.fillText("Akin ticket", 18, 42);
      c.fillStyle = C.ink;
      c.font = w.type(66, 800);
      c.fillText(cities[city], 18, 142);
      c.font = w.type(30, 700);
      c.fillText("Invite-only event", 18, 196);
      let n = 7;
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 5; x++) {
          n = (n * 73 + 41) % 101;
          if (n % 2 || (x + y) % 5 === 0) c.fillRect(a * 0.77 + x * 18, 52 + y * 20, 16, 18);
        }
    });
  // notify: banners slide out beside the phone
  const banners = ["Ticket ready", "See you there"].map((text, i) => {
    const b = w.slab(3.1, 0.82, 0.16, 0.26, w.mat("#ffffff", 0.45), 0.04);
    const f = w.print(2.95, 0.7, 0.2, 130, (c, a, h) => {
      pill(c, 10, 12, h - 24, h - 24, 18, "#ff5a7d");
      c.fillStyle = "#fff";
      c.beginPath();
      c.arc(h / 2 - 2, h / 2, 13, 0, 7);
      c.fill();
      c.fillStyle = C.ink;
      c.font = w.type(38, 700);
      c.fillText(text, h + 10, h / 2 + 13);
    });
    f.mesh.position.z = 0.085;
    const g = w.group(b, f.mesh);
    g.position.set(3.3, 1.7 + i * 1.05, 0.6 - i * 0.5);
    return g;
  });
  // update: a bright line passes under the glass
  const sweep = w.box(W - 0.35, 0.06, 0.26, new THREE.MeshBasicMaterial({ color: "#35c46f" }), 0.02);
  sweep.castShadow = false;
  on.add(sweep);

  const booked = new THREE.Object3D(); // sits on the card that was picked, for its label
  let city = 0;
  drawTicket(0);
  return {
    group: w.group(display, on, booked, ...cards, ...banners),
    look: [0.35, 1.3, -0.75],
    fit: [10.2, 10.1],
    fitPhone: [10, 10.6],
    yaw: 0.42,
    pitch: 0.78,
    beats: [1.3, 1.5, 1.5, 1.6, 1.5, 1.5],
    labels: [
      { text: flow[0].name, on: digits[3], at: [0.3, 0.3, 0.3], step: 0 },
      { text: `${flow[1].name} members`, on: pins[0], at: [0, 1.2, 0], step: 1 },
      { text: flow[2].name, on: booked, at: [0, 1.2, 0], step: 2 },
      { text: flow[3].name, on: ticket, at: [-1.3, 0.95, 0], step: 3 },
      { text: flow[4].name, on: banners[1], at: [1.2, 0.45, 0], step: 4 },
      { text: flow[5].name, on: sweep, at: [2, 0, 0], step: 5 },
    ],
    picks: [...cards, ticket],
    press: (o) => {
      const i = cards.indexOf(o as (typeof cards)[number]);
      city = i >= 0 ? (i + 3) % 4 : city; // restart moves one on
      return true;
    },
    restart: () => {
      city = (city + 1) % 4;
      drawTicket(city);
    },
    pose: (s, t) => {
      digits.forEach((g, i) => {
        const a = i * 0.16;
        const k = pop(s, a, a + 0.3) * (1 - ease(s, 1.0, 1.3));
        g.scale.setScalar(Math.max(0.001, k));
        g.position.y = 0.14 * k;
        g.visible = k > 0.01;
      });
      pins.forEach((g, i) => {
        const k = pop(s, 1 + i * 0.1, 1.35 + i * 0.1);
        g.visible = k > 0.01;
        g.scale.setScalar(Math.max(0.001, k));
        g.position.y = Math.max(0, Math.sin(t * 2 + i * 1.7)) * 0.1 * k;
        if (i === 4) g.visible = g.visible && s < 3.05;
      });
      cards.forEach((g, i) => {
        const on1 = i === city ? pop(s, 2, 2.45) : 0;
        g.position.y = 1.06 + on1 * 1.0;
        g.rotation.x = -0.12 + on1 * 0.02;
        g.scale.setScalar(1 + on1 * 0.16);
        if (i === city) booked.position.copy(g.position);
      });
      const up = pop(s, 3, 3.6);
      ticket.visible = up > 0.01;
      ticket.position.set(0.1, -0.9 + up * 2.0, 0.9);
      ticket.rotation.set(-0.42, 0.2, 0);
      ticket.scale.setScalar(0.4 + up * 0.75);
      banners.forEach((g, i) => {
        const k = pop(s, 4 + i * 0.25, 4.45 + i * 0.25);
        g.visible = k > 0.01;
        g.scale.setScalar(Math.max(0.001, k));
        g.position.x = 1.6 + k * 1.8;
        g.rotation.set(-0.4, 0.4, 0);
      });
      const u = ease(s, 5, 5.85);
      sweep.visible = s > 5 && s < 5.98;
      sweep.position.set(0, 0.02, 3.4 - u * 6.8);
    },
  };
}
