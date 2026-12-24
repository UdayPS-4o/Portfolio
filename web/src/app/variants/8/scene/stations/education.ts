import * as THREE from "three";
import { TIMELINE } from "../../../_shared/story";
import { YEARS } from "../../stops";
import { clamp, span } from "../../../_shared/kit";
import { C, Cycle, Spring, V, back } from "../lib";
import type { Ctx, Pick, Station } from "./types";

const X0 = -9,
  YW = 3.6; // width of one year
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "May 2025" or "2025" as a point on the board. `end` takes the end of that month or year. */
const when = (s: string, end = false) => {
  const [a, b] = s.split(" "),
    m = b ? MONTHS.indexOf(a) : end ? 11 : 0;
  return Number(b ?? a) + (m + (end ? 1 : 0)) / 12;
};
const at = (y: number) => X0 + (y - 2023) * YW;

/** Five years on one board, with the marble running along the top. Every beam is as long as the thing took. */
export function education({ kit, sfx, burst, say, step, calm }: Ctx): Station {
  const { mats, add, box, cyl, mesh } = kit,
    g = new THREE.Group(),
    END = X0 + YW * 5;
  add(box(YW * 5 + 0.9, 7.5, 0.5, mats.birch, 0.14), g, 0, 4.75, -0.5);
  for (const x of [-7.6, 7.6]) add(box(0.9, 1.4, 3, mats.birch, 0.1), g, x, 0.6, -0.4);
  // one coloured field for each year, with the year standing on the floor in front of it
  const FIELD = ["#ffe3a3", "#cfe6d8", "#f8cbb9", "#cfdcf7", "#ffe3a3"],
    solid = [mats.tomato, mats.cobalt, mats.green, mats.tomato, mats.cobalt];
  const years = YEARS.map((y, k) => {
    const x = X0 + (k + 0.5) * YW;
    add(box(YW - 0.1, 7, 0.12, kit.paint(FIELD[k], 0.7), 0.04), g, x, 4.75, -0.2);
    const o = new THREE.Group();
    add(o, g, x, 0, 2.3);
    let w = 0;
    for (const ch of y) {
      const l = kit.letter(ch, 0.98, 0.5, solid[k], mats.birch);
      w += l.w / 2;
      add(l.mesh, o, w, 0, 0);
      w += l.w / 2 + 0.07;
    }
    o.children.forEach((m) => (m.position.x -= (w - 0.07) / 2));
    return { o, s: new Spring(0, 0, 200, 9) };
  });

  /* the beams */
  const now = new Date(),
    today = clamp(now.getFullYear() + now.getMonth() / 12, 2024, 2027.95);
  const rows: Record<string, number> = {
    "IPS Academy": 0,
    Delivo: 1,
    "E-commerce Automation": 2,
    "High-Concurrency Ticketing": 3,
    "Real-Time Copy Trading": 2,
    "EHR Automation": 3,
    Tradyon: 2,
    Akin: 1,
  };
  const short: Record<string, string> = {
    "E-commerce Automation": "Checkout",
    "High-Concurrency Ticketing": "Ticketing",
    "Real-Time Copy Trading": "Copy Trading",
    "EHR Automation": "EHR",
    "IPS Academy": "IPS Academy, B.Tech",
  };
  const beams = TIMELINE.map((it) => {
    const x0 = at(when(it.at)),
      ongoing = it.kind === "work" && !it.to,
      x1 = it.kind === "project" ? x0 + YW : ongoing ? at(today) : at(when(it.to ?? it.at, true)),
      w = Math.max(0.5, x1 - x0 - 0.16),
      row = rows[it.label] ?? 3,
      y = 7.35 - row * 1.72,
      tone = it.kind === "study" ? C.green : it.kind === "work" ? C.cobalt : C.tomato,
      mat = it.kind === "study" ? mats.green : it.kind === "work" ? mats.cobalt : mats.tomato;
    const o = new THREE.Group(),
      name = short[it.label] ?? it.label;
    // its place on the board, always there, so the whole plan can be read before the beams have grown
    const pale = it.kind === "study" ? "#b5d6c6" : it.kind === "work" ? "#b4c5ee" : "#f2b5a7";
    add(box(w, 1.12, 0.1, kit.paint(pale, 0.7), 0.04), g, x0 + 0.08 + w / 2, y, -0.1);
    add(o, g, x0 + 0.08, y, 0.25);
    const wide = box(w, 1.18, 0.8, mat, 0.14);
    add(wide, o, w / 2, 0, 0);
    const need = name.length * 0.42 + 0.5;
    if (it.kind !== "work" || need < w + 0.7) {
      const lw = Math.min(w - 0.2, need + 0.6),
        front = kit.label(name, lw, 0.9, { bg: tone, fg: "#fff8ea", px: 74 });
      (front.material as THREE.MeshStandardMaterial).roughness = mat.roughness; // the same sheen as the beam
      add(front, o, lw / 2 + 0.1, 0, 0.42);
      add(kit.label(name, lw, 0.8, { bg: pale, fg: "#3a3f4a", px: 74 }), g, x0 + 0.18 + lw / 2, y, -0.04);
    } else {
      // too short for its own name: a plate after it
      const t = kit.tag(name, { h: 0.86, w: need });
      add(t.g, o, w + need / 2 + 0.1, -0.43, 0.1);
    }
    return { o, it, s: new Spring(0, 0, 160, 10), year: Math.min(4, Math.floor(when(it.at)) - 2023) };
  });

  /* the cap at the end of the degree */
  const cap = new THREE.Group();
  add(cap, g, END - 1.9, 9.7, 0.9);
  const board = add(box(3.4, 0.2, 3.4, mats.steel, 0.05), cap, 0, 0.6, 0);
  board.rotation.y = Math.PI / 4;
  add(mesh(new THREE.CylinderGeometry(1, 1.15, 0.9, 36), mats.steel), cap, 0, 0.1, 0);
  add(cyl(0.16, 0.16, 0.14, mats.sun, 16), cap, 0, 0.75, 0);
  add(box(0.09, 0.06, 2.2, mats.sun, 0.02), cap, 0, 0.74, 1.1);
  const tassel = new THREE.Group();
  add(tassel, cap, 0, 0.72, 2.2);
  add(cyl(0.05, 0.05, 1, mats.sun, 8), tassel, 0, -0.5, 0);
  add(cyl(0.12, 0.2, 0.6, mats.sun, 12), tassel, 0, -1.2, 0);
  cap.scale.setScalar(0.9);
  const hat = new Spring(0, 0, 60, 4);

  const STEP = 1.25,
    cyc = new Cycle(
      STEP * 5,
      [0, 1, 2, 3, 4].map((k) => k * STEP),
      step,
      calm,
      6,
    );
  const picks: Pick[] = beams.map((b) => ({
    obj: b.o,
    cursor: "pointer",
    hover: () => b.s.kick(3),
    down: () => {
      b.s.kick(8);
      sfx.note(b.year);
      say(`${b.it.label}: ${b.it.at}${b.it.to ? ` to ${b.it.to}` : b.it.kind === "work" ? " to today" : ""}`);
    },
  }));
  years.forEach((y, k) =>
    picks.push({
      obj: y.o,
      cursor: "pointer",
      hover: () => y.s.kick(3),
      down: () => {
        cyc.t = k * STEP + 0.01;
        y.s.kick(9);
        sfx.note(k);
      },
    }),
  );
  picks.push({
    obj: cap,
    cursor: "pointer",
    down: () => {
      hat.kick(13);
      sfx.pop();
      burst(g.localToWorld(V(END - 2, 11, 1)), 22, 0.9);
    },
  });
  let last = -1;
  return {
    g,
    picks,
    play: () => {
      cyc.play();
      sfx.tick();
    },
    probe: () => [cyc.step, cyc.n, hat.x],
    update(_q, dt, t, live) {
      const run = cyc.tick(dt, live);
      if (cyc.step !== last) {
        last = cyc.step;
        if (last >= 0) {
          years[last].s.kick(6);
          sfx.note(last);
        }
        if (last === 4) hat.kick(9);
      }
      years.forEach((y) => {
        const x = y.s.step(dt);
        y.o.position.y = Math.max(0, x) * 0.6;
        y.o.scale.y = 1 + x * 0.05;
      });
      beams.forEach((b, k) => {
        const from = b.year * STEP + (k % 3) * 0.12,
          f = calm ? 1 : back(span(run, from, from + 0.7));
        b.o.scale.set(Math.max(0.01, f), 1, 1);
        b.o.position.z = 0.25 + b.s.step(dt) * 0.14;
        b.o.visible = f > 0.02;
      });
      const h = hat.step(dt);
      cap.position.y = 9.7 + Math.max(0, h) * 0.9;
      cap.rotation.set(0.32 + h * 0.1, -0.3 + h * 0.5, 0);
      tassel.rotation.x = Math.sin(t * 2.2) * 0.12 + hat.v * 0.03;
    },
  };
}
