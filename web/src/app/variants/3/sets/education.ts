/* Education: the years as a flat cable. The degree is the long part under everything else, with its cap on. */
import * as THREE from "three";
import { EDUCATION } from "../../_shared/content";
import { TIMELINE } from "../../_shared/story";
import { C, ease, hump, pop, type Stage, type Workshop } from "../build";

const YEARS = [2023, 2024, 2025, 2026, 2027];
const X = (year: number) => (year - 2025) * 4.1;
const MONTH: Record<string, number> = { Jan: 0, Feb: 1, May: 4, Jul: 6, Dec: 11 };
const when = (s: string) => {
  const [a, b] = s.split(" ");
  return b ? +b + MONTH[a] / 12 : +a;
};

export function educationStage(w: Workshop): Stage {
  const g = w.group();
  // the cable
  const cable = w.box(19.6, 0.1, 1.5, w.mat("#ffb52e", 0.4), 0.05);
  cable.position.set(0, 0.06, 0);
  g.add(cable);
  const copper = w.metal("#e07a3c", 0.35);
  for (let i = 0; i < 4; i++) {
    const l = w.box(19.4, 0.03, 0.08, copper, 0.01);
    l.position.set(0, 0.12, -0.5 + i * 0.33);
    g.add(l);
  }
  const years = YEARS.map((y) => {
    const n = w.letters(String(y), 0.86, 0.3, w.mat(C.ink, 0.45));
    n.position.set(X(y), 0.12, 0.05);
    g.add(n);
    return n;
  });

  // work and projects stand behind the cable, each where it began
  const place: Record<string, [number, number]> = {
    Delivo: [-7.6, 0],
    "E-commerce Automation": [-8.2, 1],
    "High-Concurrency Ticketing": [-4.6, 1],
    "Real-Time Copy Trading": [-3.2, 0],
    "EHR Automation": [0.6, 1],
    Tradyon: [1.3, 0],
    Akin: [5.2, 0],
  };
  const items = TIMELINE.filter((t) => t.kind !== "study").map((t) => {
    const work = t.kind === "work";
    const short = t.label
      .replace("E-commerce Automation", "Checkout")
      .replace("High-Concurrency ", "")
      .replace("Real-Time ", "")
      .replace(" Automation", "");
    const color = work ? "#2450e0" : "#e8402c";
    const width = short.length > 9 || t.to ? 3.5 : 3.0;
    const card = w.group();
    const plate = w.slab(width, 1.5, 0.22, 0.2, w.mat(color, 0.38), 0.05);
    const face = w.print(width - 0.16, 1.36, 0.14, 110, (c, W, H) => {
      c.fillStyle = "#fff";
      c.font = w.type(56, 800);
      c.fillText(short, 16, 66);
      c.font = w.type(32, 700);
      c.fillText(t.to ? `${t.at} – ${t.to}` : t.label === "Akin" ? `${t.at} – now` : t.at, 17, H - 28);
    });
    face.mesh.position.z = 0.115;
    const [x, row] = place[t.label];
    const post = w.box(0.12, 1.2, 0.12, w.mat("#fff", 0.5), 0.03);
    card.add(plate, face.mesh);
    const holder = w.group(card, post);
    post.position.y = 0.6;
    card.position.y = 1.7;
    holder.position.set(x, 0, row ? -3.4 : -1.7);
    if (row) {
      card.position.y = 3.2;
      post.scale.y = 2.3;
      post.position.y = 1.35;
    }
    g.add(holder);
    return { holder, at: when(t.at), x };
  });

  // the degree: one long green part from 2023 to 2027
  const len = X(2027) - X(2023);
  const bar = w.box(len, 0.8, 1.7, w.mat("#12936a", 0.4), 0.2);
  bar.position.set(0, 0.42, 2.3);
  const words = w.print(len - 1, 0.7, 0.05, 80, (c, W, H) => {
    c.fillStyle = "#fff";
    c.font = w.type(44, 800);
    c.fillText(`${EDUCATION.school}`, 10, H / 2 + 15);
    c.textAlign = "right";
    c.fillText("2023 – 2027", W - 10, H / 2 + 15);
    c.textAlign = "center";
    c.font = w.type(34, 700);
    c.fillText(EDUCATION.degree, W / 2 - 40, H / 2 + 12);
  });
  words.mesh.position.set(0, 0.42, 3.156);
  g.add(bar, words.mesh);

  // graduation cap, its board a processor
  const cap = w.group();
  const top = w.box(2.7, 0.2, 2.7, w.mat(C.ink, 0.35), 0.06);
  const crown = w.cylinder(0.92, 0.75, w.mat("#22305a", 0.45), 40);
  crown.position.y = -0.42;
  const legs = w.many(new THREE.BoxGeometry(0.13, 0.08, 0.26), w.metal(C.gold, 0.25), 32);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 32; i++) {
    const u = -1.05 + (i % 8) * 0.3;
    if (i < 16) m.makeTranslation(u, 0, i < 8 ? 1.42 : -1.42);
    else m.makeRotationY(Math.PI / 2).setPosition(i < 24 ? 1.42 : -1.42, 0, u);
    legs.setMatrixAt(i, m);
  }
  const knob = w.cylinder(0.14, 0.12, w.metal(C.gold, 0.25), 20);
  knob.position.y = 0.15;
  const cord = w.box(1.45, 0.04, 0.09, w.mat("#ff5a1f", 0.5), 0.02);
  cord.position.set(0.72, 0.13, 0);
  const tassel = w.group();
  const fall = w.box(0.09, 0.8, 0.09, w.mat("#ff5a1f", 0.5), 0.02);
  fall.position.y = -0.4;
  const brush = w.box(0.24, 0.5, 0.24, w.mat("#ff5a1f", 0.5), 0.06);
  brush.position.y = -0.95;
  tassel.add(fall, brush);
  tassel.position.set(1.45, 0.13, 0);
  const turn = w.group(top, crown, legs, knob, cord, tassel);
  turn.rotation.y = Math.PI / 4 - 0.25;
  cap.add(turn);
  cap.position.set(7.8, 3.5, -0.8);
  turn.scale.setScalar(1.25);
  turn.rotation.x = 0.2;
  g.add(cap);

  // the bead that runs through the years
  const bead = w.mesh(new THREE.SphereGeometry(0.24, 20, 16), w.mat("#fff", 0.2));
  g.add(bead);
  return {
    group: g,
    look: [0.45, 1.75, -0.2],
    fit: [21.8, 8.4],
    fitPhone: [21.6, 10],
    yaw: 0.1,
    pitch: 0.36,
    beats: [4.2],
    picks: [cap, bar],
    press: () => true,
    pose: (s, t) => {
      const year = 2022.9 + ease(s, 0, 1) * 4.2;
      bead.position.set(Math.min(X(year), X(2027.1)), 0.36, 0.95);
      years.forEach((n, i) => {
        n.position.y = 0.12 + hump(year, YEARS[i] - 0.25, YEARS[i] + 0.35) * 0.45;
      });
      items.forEach((q) => {
        const k = pop(year, q.at - 0.1, q.at + 0.4);
        q.holder.visible = k > 0.01;
        q.holder.scale.setScalar(Math.max(0.001, k));
      });
      const c = pop(s, 0.05, 0.25);
      cap.scale.setScalar(Math.max(0.001, c));
      cap.position.y = 3.3 + Math.sin(t * 1.3) * 0.12 + hump(s, 0.86, 1) * 1.6;
      turn.rotation.y = Math.PI / 4 - 0.25 + ease(s, 0.84, 1) * Math.PI * 2;
      tassel.rotation.z = Math.sin(t * 2.2) * 0.08;
    },
  };
}
