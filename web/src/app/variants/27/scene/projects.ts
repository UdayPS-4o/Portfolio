/* Projects: the chapter word, then five systems, each folded into the thing it does. */
import * as THREE from "three";
import { clamp, lerp, rng, smooth } from "../../_shared/kit";
import { createCrane } from "./crane";
import { createWord, WORD_COLOURS } from "./letters";
import {
  C, ease, creases, group, paper, part, popped, pressable, prism, print, rect, roundRect, sheet, spring, stand, tag, waves, write,
  type Pt, type StopScene,
} from "./paper";

const HALF = Math.PI / 2;

/* ---------------------------------------------------------------- chapter --- */
export function projects(): StopScene {
  const root = new THREE.Group(),
    word = createWord("PROJECTS", WORD_COLOURS.projects);
  word.root.scale.set(1.35, 1.95, 1.5);
  word.root.position.set(0, 0.03, 0.2);
  root.add(pressable(word.root, "word"));
  // the bigger sheet is folded into steps, the word stands on the middle one
  const steps = [0, 1, 2].map((i) => {
    const m = prism([[-5.7, 0], [5.7, 0], [5.7, 0.34], [-5.7, 0.34]], 1.5, paper(["#4a64c9", "#3f58b8", "#354ca6"][i]), paper(["#5a75dc", "#4a64c9", "#3f58b8"][i]));
    root.add(m);
    return m;
  });
  return {
    root,
    back: "#223185",
    mat: { color: "#3f58b8", size: 13, ink: C.white, draw: (g, w, h) => {
      g.globalAlpha = 0.2;
      waves(g, w, h, 90, C.white, 5);
      g.globalAlpha = 1;
    } },
    look: { az: 15, el: 16, y: 1.15 },
    update({ fold, run, t, still }) {
      steps.forEach((m, i) => {
        const k = popped(fold, i * 0.1, 0.45 + i * 0.1);
        m.position.set(0, 0.02, 1.95 - i * 1.5);
        m.scale.y = Math.max(0.004, k * (1 + i * 1.15));
      });
      word.root.position.y = steps[1].scale.y * 0.34 + 0.02;
      word.root.position.z = 0.35;
      word.pose(clamp(fold * 1.25 - 0.25), (i) => {
        const u = clamp((run - i * 0.09) / 0.6);
        return Math.sin(u * Math.PI) * 0.8 + (still ? 0 : Math.max(0, Math.sin(t * 1.2 - i * 0.7)) * 0.03);
      });
    },
  };
}

/* -------------------------------------------------------------- field ops --- */
export function fieldops(): StopScene {
  const root = new THREE.Group();
  const OLD = "#ecd9ab",
    LINE = "#a5854a";
  // the old ledger: it lies there from the first moment to the last and is never folded
  const page = (left: boolean) =>
    print(2.3, 3.1, OLD, (g, w, h) => {
      write(g, left ? "ORDERS.DBF" : "STOCK.DBF", 20, 40, 27, { color: "#5b431a" });
      g.strokeStyle = LINE;
      g.lineWidth = 2;
      for (let y = 58; y < h - 10; y += 28) {
        g.beginPath();
        g.moveTo(14, y);
        g.lineTo(w - 14, y);
        g.stroke();
      }
      g.strokeStyle = "#c26a4c";
      for (const x of [58, 160]) {
        g.beginPath();
        g.moveTo(x, 58);
        g.lineTo(x, h - 12);
        g.stroke();
      }
      const r = rng(left ? 5 : 9);
      g.fillStyle = "rgba(91,67,26,.75)";
      for (let y = 66; y < (left ? 200 : 280); y += 28) {
        g.fillRect(22, y, 26, 10);
        g.fillRect(68, y, 30 + r() * 52, 10);
        g.fillRect(170, y, 20 + r() * 22, 10);
      }
    });
  const block = prism([[-2.35, 0], [2.35, 0], [2.35, 0.3], [0.1, 0.34], [0, 0.27], [-0.1, 0.34], [-2.35, 0.3]], 3.1, paper("#c9ab68"), paper("#f2e5c2"));
  const cover = sheet(rect(5, 3.4, -2.5, -1.7), paper("#7c3f2c"), paper("#7c3f2c"), 0.08);
  cover.rotation.x = -HALF;
  const ledger = group(-0.55, 0.05, 0.35, block, cover);
  for (const left of [true, false]) {
    const p = sheet(rect(2.24, 3.06, -1.12, -1.53), page(left), paper(OLD), 0.02);
    p.rotation.set(-HALF, (left ? -1 : 1) * 0.017, 0, "XYZ");
    p.position.set(left ? -1.22 : 1.22, 0.335, 0);
    ledger.add(p);
  }
  root.add(ledger);
  const row = sheet(rect(2, 0.2, -1, -0.1), print(2, 0.2, C.leaf, (g) => write(g, "New order", 14, 15.5, 15, { color: C.white })), paper(C.leaf), 0.03);
  row.rotation.x = -HALF;
  ledger.add(row);
  // the phone grows out of the right page in two folds
  const screen = (top: boolean) =>
    print(1.5, 1.35, C.white, (g, w, h) => {
      g.fillStyle = C.ink;
      if (top) {
        g.fillRect(0, 0, w, 40);
        write(g, "Orders", 14, 29, 25, { color: C.white, font: "head" });
        g.fillStyle = "#d8efe0";
        g.fillRect(10, 52, w - 20, 34);
        write(g, "New order", 18, 75, 20, { color: "#1f6b43" });
        g.fillStyle = "#e9e4d6";
        g.fillRect(10, 94, w - 20, 34);
        write(g, "Invoice", 18, 117, 20);
      } else {
        g.fillStyle = "#e9e4d6";
        g.fillRect(10, 2, w - 20, 34);
        write(g, "Stock transfer", 18, 25, 18, { max: 114 });
        g.fillStyle = "#e9e4d6";
        g.fillRect(10, 44, w - 20, 34);
        write(g, "Reports", 18, 67, 20);
        g.fillStyle = C.vermilion;
        g.fillRect(10, 90, w - 20, 32);
        write(g, "New invoice", w / 2, 112, 18, { color: C.white, align: "center" });
      }
      g.strokeStyle = C.ink;
      g.lineWidth = 9;
      g.beginPath();
      if (top) {
        g.moveTo(0, h);
        g.lineTo(0, 0);
        g.lineTo(w, 0);
        g.lineTo(w, h);
      } else {
        g.moveTo(0, 0);
        g.lineTo(0, h);
        g.lineTo(w, h);
        g.lineTo(w, 0);
      }
      g.stroke();
    });
  const upper = group(0, 1.35, 0, sheet(rect(1.5, 1.35), screen(true), paper(C.ink), 0.06)),
    phone = group(1.25, 0.36, 0.1, sheet(rect(1.5, 1.35), screen(false), paper(C.ink), 0.06), upper);
  const phoneTurn = group(0, 0, 0, phone);
  ledger.add(pressable(phoneTurn, "order"));
  // the old desktop screen behind it, untouched
  const desk = group(-1.55, 0.05, -2.25);
  const crt = sheet(
    rect(2.1, 1.45),
    print(2.1, 1.45, "#cfc7b2", (g, w, h) => {
      g.fillStyle = "#1d3f7a";
      g.fillRect(12, 12, w - 24, h - 24);
      write(g, "Desktop ERP", 24, 44, 25, { color: "#f4ecc9" });
      g.strokeStyle = "#f4ecc9";
      g.lineWidth = 2;
      for (let y = 58; y < h - 20; y += 17) {
        g.beginPath();
        g.moveTo(24, y);
        g.lineTo(w - 24, y);
        g.stroke();
      }
    }),
    paper("#cfc7b2"),
    0.1,
  );
  const easel = sheet(rect(1.2, 1.2), paper("#b8ae95"), paper("#b8ae95"), 0.05);
  desk.add(crt, group(0, 1.2, -0.05, easel));
  desk.rotation.y = 0.25;
  root.add(desk);
  // the message, and the four-pointed star that reads it
  const bubble = group(0, 0, 0);
  const msg = sheet(
    [...roundRect(1.9, 0.95, 0.16, -0.95, 0.24).slice(0, 23), [-0.9, 0], [-0.5, 0.25]],
    print(1.9, 1.19, "#2fae64", (g, w) => {
      write(g, "Catalog message", w / 2, 46, 23, { color: C.white, align: "center" });
      g.fillStyle = "rgba(255,255,255,.55)";
      g.fillRect(22, 60, w - 44, 7);
      g.fillRect(22, 74, w - 80, 7);
    }),
    paper("#24904f"),
    0.05,
  );
  bubble.add(msg);
  root.add(pressable(bubble, "order"));
  const star = new THREE.Group();
  const blue = [paper("#4f7df0"), paper("#8fb0ff")];
  const pos = [[0, 1], [0.24, 0.24], [1, 0], [0.24, -0.24], [0, -1], [-0.24, -0.24], [-1, 0], [-0.24, 0.24]] as Pt[];
  for (const z of [1, -1])
    for (let half = 0; half < 2; half++) {
      const v: number[] = [];
      pos.forEach((p, i) => {
        if (i % 2 !== half) return;
        const q = pos[(i + 1) % 8],
          tri = [[0, 0, 0.22 * z], [q[0], q[1], 0], [p[0], p[1], 0]];
        for (const c of z > 0 ? [tri[0], tri[1], tri[2]] : [tri[0], tri[2], tri[1]]) v.push(...c);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(v.flatMap((_, i) => (i % 3 === 2 ? [] : [v[i]])), 2));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, blue[half]);
      m.castShadow = true;
      star.add(m);
    }
  root.add(pressable(star, "order"));
  const labels = {
    wa: tag("WhatsApp", "#2fae64", C.white),
    ai: tag("Gemini agent", "#3c66d4", C.white),
    dbf: tag("Original DBF files", OLD),
    web: tag("Web and mobile app"),
    old: tag("Unchanged", "#cfc7b2"),
  };
  root.add(...Object.values(labels));
  return {
    root,
    back: "#4fae79",
    mat: { color: "#fdf3dc", size: 7.8, draw: (g, w) => {
      creases(g, w, "rgba(63,157,104,.6)", [[-3.9, -1.4, 3.9, -1.4], [-3.9, 2.2, 3.9, 2.2], [-0.55, -3.9, -0.55, 3.4], [-3.9, -3.9, -0.55, -1.4], [3.9, -3.9, -0.55, -1.4]]);
    } },
    look: { az: -20, el: 34, y: 1.15 },
    steps: [0, 0.8, 1.7, 2.2, 2.6],
    update({ fold, run, t, still }) {
      const on = part(fold, 0.7, 1);
      ledger.scale.y = Math.max(0.03, part(fold, 0, 0.3));
      const k = popped(fold, 0.3, 0.75);
      phone.rotation.set(-HALF * (1 - k) - 0.1 * k, 0, 0);
      phoneTurn.rotation.y = 0;
      upper.rotation.x = lerp(Math.PI * 0.985, 0.001, popped(fold, 0.55, 1));
      stand(crt, popped(fold, 0.2, 0.6), -0.1);
      easel.rotation.x = 0;
      easel.parent!.visible = false;
      // message in, read by the star, row written, phone hops
      const inn = part(run, 0, 0.75),
        away = part(run, 1.25, 1.75);
      bubble.position.set(lerp(-6, -3.6, inn), 0.75 + (still ? 0 : Math.sin(t * 1.3) * 0.05) + (1 - inn) * 1.5, lerp(2.6, 1.55, inn));
      bubble.rotation.set(-0.12, 0.25, (1 - inn) * -0.7);
      bubble.scale.setScalar(Math.max(0.001, on * 1.02));
      const read = Math.sin(clamp((run - 0.75) / 0.95) * Math.PI);
      star.position.set(-3.5, 2.55 + read * 0.25 + (still ? 0 : Math.sin(t * 1.7) * 0.04), 0.9);
      star.scale.setScalar(Math.max(0.001, 0.78 * popped(fold, 0.6, 0.95) * (1 + read * 0.35)));
      star.rotation.set(0, -0.3 + (still ? 0 : Math.sin(t * 0.9) * 0.45) + part(run, 0.75, 1.7) * Math.PI * 4, 0);
      row.position.set(-1.22, lerp(2.2, 0.36, away), lerp(-0.4, 0.72, away));
      row.scale.setScalar(Math.max(0.001, away));
      phone.position.y = 0.36 + Math.sin(clamp((run - 2.2) / 0.45) * Math.PI) * 0.28;
      labels.wa.position.set(bubble.position.x, bubble.position.y + 1.24, bubble.position.z);
      labels.wa.userData.k = on;
      labels.ai.position.set(-3.5, 3.42, 0.9);
      labels.ai.userData.k = on;
      labels.dbf.position.set(-1.75, 0.45, 2);
      labels.dbf.userData.k = on;
      labels.web.position.set(0.7, 3.2, -0.2);
      labels.web.userData.k = on;
      labels.old.position.set(-1.6, 1.62, -2.25);
      labels.old.userData.k = on * 0.9;
    },
  };
}

/* -------------------------------------------------------------------- ehr --- */
/** An envelope: a middle panel and four pointed flaps that fold in, in order. */
function envelope(w: number, h: number, out: string, side: string, inn: string, seal?: string) {
  const g = new THREE.Group(),
    o = paper(out),
    n = paper(inn);
  const mid = sheet(rect(w, h, -w / 2, -h / 2), n, o, 0.03);
  g.add(mid);
  const flap = (len: number, reach: number, x: number, y: number, turn: number, color = o) => {
    const hinge = group(x, y, 0.02),
      f = group(0, 0, 0, sheet([[-len / 2, 0], [len / 2, 0], [0.1, reach], [-0.1, reach]], n, color, 0.03));
    hinge.rotation.z = turn;
    hinge.add(f);
    g.add(hinge);
    return f;
  };
  const flaps = [flap(h, w * 0.53, -w / 2, 0, HALF, paper(side)), flap(h, w * 0.53, w / 2, 0, -HALF, paper(side)), flap(w, h * 0.62, 0, -h / 2, Math.PI), flap(w, h * 0.64, 0, h / 2, 0)];
  if (seal) {
    const s = sheet(Array.from({ length: 12 }, (_, i): Pt => [Math.cos((i / 12) * Math.PI * 2) * (i % 2 ? 0.24 : 0.29), Math.sin((i / 12) * Math.PI * 2) * (i % 2 ? 0.24 : 0.29)]), paper(seal), paper(seal), 0.04);
    s.position.set(0, h * 0.62, -0.04);
    flaps[3].add(s);
  }
  return {
    g,
    /** each value: 0 open and flat, 1 folded shut */
    pose: (k: number[]) => flaps.forEach((f, i) => {
      f.rotation.x = Math.PI * 0.985 * k[i];
      f.position.z = i * 0.022 * k[i];
    }),
  };
}
function envelopeCreases(g: CanvasRenderingContext2D, w: number, h: number, ew: number, eh: number, color: string) {
  g.strokeStyle = color;
  g.lineWidth = 4;
  const cx = w / 2,
    cy = h / 2,
    a = ew * 50,
    b = eh * 50;
  g.setLineDash([14, 8]);
  g.strokeRect(cx - a, cy - b, a * 2, b * 2);
  g.setLineDash([]);
  g.beginPath();
  g.moveTo(cx - a, cy - b);
  g.lineTo(cx, cy - b * 2.28);
  g.lineTo(cx + a, cy - b);
  g.lineTo(cx + a * 2.06, cy);
  g.lineTo(cx + a, cy + b);
  g.lineTo(cx, cy + b * 2.24);
  g.lineTo(cx - a, cy + b);
  g.lineTo(cx - a * 2.06, cy);
  g.closePath();
  g.stroke();
}
export function ehr(): StopScene {
  const root = new THREE.Group(),
    W = 2.5,
    H = 1.7;
  const sealed = envelope(W, H, C.white, "#e6dcc6", "#cfe0f2", C.vermilion),
    a = group(-2.35, 0.05, 0.1, sealed.g);
  root.add(pressable(a, "book"));
  const copy = envelope(W, H, C.mustard, "#dd9f22", "#fff1cc"),
    b = group(1.75, 0.05, 0.45, copy.g);
  root.add(pressable(b, "book"));
  // tracing paper takes the pattern from one to the other
  const traceMat = print(4.6, 3.9, "#f4fbff", (g, w, h) => {
    envelopeCreases(g, w, h, W * 0.86, H * 0.86, C.vermilion);
    ["Watch", "Decode", "Wrap"].forEach((s, i) => write(g, s, [26, w - 26, w / 2][i], [40, 40, h - 14][i], 30, { color: "#b93b27", align: (["left", "right", "center"] as const)[i] }));
  });
  traceMat.transparent = true;
  traceMat.opacity = 0.74;
  traceMat.depthWrite = false;
  const trace = sheet(rect(4.6, 3.9, -2.3, -1.95), traceMat, traceMat, 0.01);
  trace.renderOrder = 4;
  trace.castShadow = false;
  root.add(trace);
  // what comes out of the copy: a patient and a booked day
  const patient = group(0, 0, 0, sheet(
    rect(1.7, 1.15),
    print(1.7, 1.15, C.white, (g, w) => {
      g.fillStyle = C.leaf;
      g.fillRect(0, 0, w, 34);
      write(g, "Patient", 12, 26, 24, { color: C.white, font: "head" });
      g.fillStyle = "#cfe0f2";
      g.fillRect(14, 46, 44, 54);
      g.fillStyle = C.indigo;
      g.beginPath();
      g.arc(36, 64, 11, 0, 7);
      g.fill();
      g.beginPath();
      g.arc(36, 100, 20, Math.PI, 0);
      g.fill();
      g.fillStyle = "#c9c2b1";
      for (const [y, l] of [[50, 84], [66, 66], [82, 76]]) g.fillRect(70, y, l, 9);
    }),
    paper(C.leaf),
    0.05,
  ));
  const day = group(0, 0, 0, sheet(
    rect(1.75, 1.7),
    print(1.75, 1.7, C.white, (g, w) => {
      g.fillStyle = C.vermilion;
      g.fillRect(0, 0, w, 40);
      write(g, "Appointment", 12, 29, 25, { color: C.white, font: "head", max: 150 });
      g.strokeStyle = "#b9b29f";
      g.lineWidth = 2;
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) g.strokeRect(13 + c * 30, 50 + r * 28, 30, 28);
      g.fillStyle = C.leaf;
      g.fillRect(13 + 3 * 30, 50 + 2 * 28, 30, 28);
      g.strokeStyle = C.white;
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(109, 121);
      g.lineTo(116, 128);
      g.lineTo(128, 113);
      g.stroke();
    }),
    paper(C.vermilion),
    0.05,
  ));
  root.add(patient, day);
  const labels = {
    closed: tag("Closed web app"),
    api: tag("API wrapper", C.mustard),
    p: tag("Patient created", C.leaf, C.white),
    d: tag("Appointment booked", C.leaf, C.white),
  };
  root.add(...Object.values(labels));
  return {
    root,
    back: "#2f8f9b",
    mat: { color: "#d8ecec", size: 8.6, draw: (g, w, h) => {
      // the same pattern twice: the one that was studied, and the copy
      for (const [x, y] of [[-2.35, 0.1], [1.75, 0.45]]) {
        g.save();
        g.translate(x * 100, y * 100);
        envelopeCreases(g, w, h, 2.5, 1.7, "rgba(47,143,155,.8)");
        g.restore();
      }
    } },
    look: { az: 8, el: 47, y: 0.8 },
    steps: [0, 0.7, 1.7, 2.6, 3.2],
    update({ fold, run, t, still }) {
      const on = part(fold, 0.7, 1);
      // the original only leans up; it stays shut
      const lean = popped(fold, 0.1, 0.7);
      a.rotation.set(-HALF + 0.42 * lean, 0, 0.16);
      a.position.y = 0.05 + 0.34 * lean;
      sealed.pose([0, 1, 2, 3].map((i) => part(fold, 0.1 + i * 0.12, 0.45 + i * 0.14)));
      // tracing paper: over the envelope, then across, then gone into the copy
      const over = part(run, 0, 0.6),
        cross = part(run, 1.1, 1.75),
        gone = part(run, 1.75, 2.05);
      trace.visible = run < 2.05 && fold > 0.6;
      trace.position.set(lerp(-2.35, 1.75, cross), lerp(3.2, 0.95, over) + Math.sin(cross * Math.PI) * 1.4 - gone * 0.75, lerp(0.1, 0.45, cross));
      trace.rotation.set(-HALF + 0.42 * (1 - cross), 0, 0.16 * (1 - cross));
      trace.scale.setScalar(on * lerp(0.6, 0.98, over));
      // the copy folds along the same lines, but its top stays open
      const from = run < 1.75 ? 0 : 1;
      copy.pose([0, 1, 2, 3].map((i) => (i === 3 ? 0 : from * part(run, 1.85 + i * 0.2, 2.35 + i * 0.2)) * part(fold, 0.4, 0.9)));
      const rise = part(run, 1.8, 2.3) * on;
      b.rotation.set(-HALF + 0.95 * rise, 0, -0.05);
      b.position.y = 0.05 + 0.72 * rise;
      b.visible = fold > 0.02;
      const u = spring((run - 2.55) / 0.6) * on,
        v = spring((run - 3.1) / 0.6) * on;
      patient.visible = u > 0.01;
      day.visible = v > 0.01;
      const sway = still ? 0 : Math.sin(t * 1.2) * 0.03;
      patient.position.set(1.15, lerp(0.5, 1.55, u), -0.5);
      patient.rotation.set(-0.32, 0.12, 0.16 + sway);
      day.position.set(2.75, lerp(0.4, 1.45, v), -0.9);
      day.rotation.set(-0.32, -0.12, -0.12 - sway);
      labels.closed.position.set(-2.35, 1.3, -0.55);
      labels.closed.userData.k = on;
      labels.api.position.set(1.75, 0.5, 1.45);
      labels.api.userData.k = on;
      labels.p.position.set(0.75, 2.75, -0.8);
      labels.p.userData.k = u;
      labels.d.position.set(2.7, 3.2, -1.1);
      labels.d.userData.k = v;
    },
  };
}

/* --------------------------------------------------------------- checkout --- */
export function checkout(): StopScene {
  const root = new THREE.Group(),
    COLS = 25,
    ROWS = 20,
    N = COLS * ROWS;
  // one receipt: a tall slip folded once in the middle, white in front, green behind
  const shape: number[] = [],
    uv: number[] = [],
    w = 0.15,
    h = 0.2,
    z = 0.05;
  const quad = (a: number[], b: number[], c: number[], d: number[], u0: number) => {
    shape.push(...a, ...b, ...c, ...a, ...c, ...d);
    const m = u0 + 0.5;
    uv.push(u0, 0, m, 0, m, 1, u0, 0, m, 1, u0, 1);
  };
  // the front uses the left half of the picture (waiting), the back the right half (ordered)
  const low = [[-w, -h, z], [w, -h, z]],
    top = [[-w, 0, 0], [w, 0, 0]],
    far = [[-w, h, z], [w, h, z]];
  const part2 = (u0: number, flip: boolean) => {
    const q = (a: number[], b: number[], c: number[], d: number[], v0: number, v1: number) => {
      const s = uv.length;
      if (flip) quad(b, a, d, c, u0);
      else quad(a, b, c, d, u0);
      for (let i = s + 1; i < uv.length; i += 2) uv[i] = uv[i] ? v1 : v0;
    };
    q(low[0], low[1], top[1], top[0], 0, 0.5);
    q(top[0], top[1], far[1], far[0], 0.5, 1);
  };
  part2(0, false);
  part2(0.5, true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(shape, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const face = print(1.2, 0.8, C.white, (g, W, H) => {
    g.fillStyle = "#b9b09c";
    for (let y = 10; y < H - 12; y += 12) g.fillRect(8, y, 24 + ((y * 7) % 20), 5);
    g.fillStyle = C.leaf;
    g.fillRect(W / 2, 0, W / 2, H);
    g.strokeStyle = C.white;
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(W * 0.61, H * 0.5);
    g.lineTo(W * 0.71, H * 0.68);
    g.lineTo(W * 0.89, H * 0.3);
    g.stroke();
  }, 2);
  const many = new THREE.InstancedMesh(geo, face, N);
  many.castShadow = many.receiveShadow = true;
  many.frustumCulled = false;
  root.add(pressable(many, "sale"));
  const item = group(0, 0, 0);
  const tee = sheet(
    [[-0.42, 0], [0.42, 0], [0.42, 0.78], [0.62, 0.66], [0.82, 0.96], [0.36, 1.3], [0.16, 1.3], [0.08, 1.2], [-0.08, 1.2], [-0.16, 1.3], [-0.36, 1.3], [-0.82, 0.96], [-0.62, 0.66], [-0.42, 0.78]],
    print(1.64, 1.3, C.indigo, (g, W, H) => {
      g.fillStyle = C.mustard;
      g.fillRect(40, H - 62, W - 80, 13);
      g.fillStyle = C.white;
      g.fillRect(40, H - 44, W - 80, 13);
    }),
    paper("#24357f"),
    0.06,
  );
  item.add(tee);
  item.scale.setScalar(2.1);
  item.position.set(-0.05, 0.04, -3.25);
  root.add(pressable(item, "sale"));
  const labels = {
    stock: tag("Back in stock", C.vermilion, C.white, true),
    many: tag("500+ checkouts at once"),
    fast: tag("Under 2 s per order", C.leaf, C.white, true),
  };
  root.add(...Object.values(labels));
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    p = new THREE.Vector3(),
    one = new THREE.Vector3(1, 1, 1);
  return {
    root,
    back: "#f58f78",
    mat: { color: "#ffe9d6", size: 9.6 },
    look: { az: -31, el: 32, y: 0.5 },
    steps: [0, 0.35, 0.6, 1.4, 2.2],
    update({ fold, run, t, still }) {
      const on = part(fold, 0.75, 1);
      const lie = 1 - ease(fold);
      for (let i = 0; i < N; i++) {
        const c = i % COLS,
          r = Math.floor(i / COLS);
        const d = Math.hypot((c - 12) * 0.9, r + 1) / 24; // the wave starts at the item
        const u = clamp((run - 0.4 - d * 1.15) / 0.5),
          f = ease(u);
        const air = Math.sin(u * Math.PI) * 0.62,
          drift = still ? 0 : Math.max(0, Math.sin(t * 1.3 - d * 6)) * 0.03;
        p.set((c - 12) * 0.35, 0.05 + (air + drift + 0.1) * (1 - lie), (r - 8) * 0.36);
        e.set(-HALF + (0.62 + f * Math.PI) * (1 - lie), 0, 0);
        q.setFromEuler(e);
        m.compose(p, q, one);
        many.setMatrixAt(i, m);
      }
      many.instanceMatrix.needsUpdate = true;
      stand(tee, popped(fold, 0.3, 0.8), -0.08);
      item.position.y = 0.04 + Math.sin(clamp(run / 0.45) * Math.PI) * 0.6;
      item.rotation.y = part(run, 0, 0.5) * Math.PI * 2 + 0.2;
      labels.stock.position.set(0, 2.85 + item.position.y, -3.25);
      labels.stock.userData.k = on;
      labels.many.position.set(-3.1, 0.8, 1.4);
      labels.many.userData.k = on * 0.95;
      labels.fast.position.set(2.2, 0.9, 1.9);
      labels.fast.userData.k = on * popped(run, 1.7, 2.1);
    },
  };
}

/* -------------------------------------------------------------- ticketing --- */
export function ticketing(): StopScene {
  const root = new THREE.Group(),
    N = 50;
  const crane = createCrane(paper(C.white), paper("#ffd9cf"));
  const tint = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.94 });
  const top = new THREE.InstancedMesh(crane.front, tint, N),
    under = new THREE.InstancedMesh(crane.back, crane.inner, N);
  const col = new THREE.Color(),
    family = [C.vermilion, C.mustard, C.white, C.leaf, C.pink];
  for (let i = 0; i < N; i++) top.setColorAt(i, col.set(family[(i * 3 + Math.floor(i / 10)) % 5]));
  for (const m of [top, under]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    root.add(pressable(m, "start"));
  }
  // one controller at the front, one monitor at the back
  const pad = group(0, 0.03, 3.5);
  const key = prism(roundRect(2.6, 0.95, 0.12, -1.3, 0), 0.34, print(2.6, 0.95, C.vermilion, (g, w, h) => {
    write(g, "Controller", w / 2 + 14, 62, 44, { color: C.white, align: "center", font: "head", max: 200 });
    g.fillStyle = C.white;
    g.beginPath();
    g.moveTo(20, h / 2 - 18);
    g.lineTo(46, h / 2);
    g.lineTo(20, h / 2 + 18);
    g.fill();
  }), paper("#b93b27"));
  pad.add(key);
  root.add(pressable(pad, "start"));
  const monitor = group(0, 0.03, -3.3),
    bw = 5.6,
    bh = 2.9;
  monitor.add(sheet(rect(bw, bh), print(bw, bh, C.white, (g, w) => {
    g.fillStyle = C.ink;
    g.fillRect(0, 0, w, 46);
    write(g, "Monitor: queue and seats, all 50 sessions", w / 2, 33, 27, { color: C.white, align: "center", max: w - 40 });
    g.fillStyle = C.ink;
    g.fillRect(w / 2 - 110, 60, 220, 24);
    write(g, "Stage", w / 2, 79, 20, { color: C.white, align: "center" });
  }), paper(C.ink), 0.08));
  // it stands on two legs, above the flock
  monitor.children[0].position.y = 1.15;
  for (const x of [-2, 2]) {
    const leg = sheet(rect(0.24, 1.3), paper(C.ink), paper(C.ink), 0.08);
    leg.position.x = x;
    monitor.add(leg);
  }
  const seatShape = sheet(rect(0.3, 0.26, -0.15, -0.13), paper("#c9d3ea"), paper("#c9d3ea"), 0.03).geometry;
  const seats = new THREE.InstancedMesh(seatShape, new THREE.MeshStandardMaterial({ roughness: 0.94 }), N);
  seats.frustumCulled = false;
  monitor.add(seats);
  root.add(monitor);
  const labels = { a: tag("50 Firefox sessions, one move", C.white, C.ink, true) };
  root.add(labels.a);
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    p = new THREE.Vector3(),
    s = new THREE.Vector3(),
    free = new THREE.Color("#c9d3ea"),
    got = new THREE.Color(C.leaf);
  let shown = -1;
  return {
    root,
    back: "#6d92e4",
    mat: { color: "#dfe8fb", size: 9.4, draw: (g, w, h) => {
      // the crowd in the queue
      const r = rng(50);
      g.fillStyle = "rgba(49,69,159,.34)";
      for (let i = 0; i < 3600; i++) g.fillRect(r() * w, r() * h, 5, 5);
    } },
    look: { az: 0, el: 29, y: 1.35 },
    steps: [0, 0.35, 1.2, 1.9, 2.6],
    update({ fold, run, t, still }) {
      const press = Math.sin(clamp(run / 0.35) * Math.PI);
      pad.scale.set(1, Math.max(0.01, popped(fold, 0.1, 0.6)) * (1 - press * 0.45), 1);
      stand(monitor, popped(fold, 0.15, 0.65), -0.1);
      // everything in one move: flat squares, crane, up
      const k = Math.min(part(fold, 0.35, 1), run < 0.3 ? 1 - part(run, 0, 0.3) * 0.98 : 0.02 + part(run, 0.35, 1.75) * 0.98);
      const fly = part(run, 1.55, 2.4) * part(fold, 0.8, 1),
        beat = still ? 0 : Math.sin(t * 4.6);
      crane.pose(k * 3, fly * beat * 0.75);
      const seatsIn = clamp((run - 2) / 1.2);
      for (let i = 0; i < N; i++) {
        const c = i % 10,
          r = Math.floor(i / 10),
          x = (c - 4.5) * 0.86,
          zz = (r - 2) * 0.98 + 0.35;
        // in the air they close up into one wide arrow
        const bank = Math.abs(c - 4.5);
        p.set(lerp(x, x * 0.98, fly), 0.05 + fly * (1.15 + (4 - r) * 0.2 - bank * 0.05 + beat * -0.05), lerp(zz, zz * 0.86 + bank * 0.14 - 0.3, fly));
        e.set(0, 2.36 - HALF + 0.12, 0);
        q.setFromEuler(e);
        s.setScalar(lerp(0.34, 0.47, part(k, 0.3, 1)) * Math.min(1, fold * 5));
        m.compose(p, q, s);
        top.setMatrixAt(i, m);
        under.setMatrixAt(i, m);
        const row = Math.floor(i / 10),
          a = (c - 4.5) * 0.5;
        p.set(a, 1.47 + row * 0.33 + Math.abs(c - 4.5) ** 2 * 0.012, 0.06);
        e.set(0, 0, 0);
        q.setFromEuler(e);
        s.setScalar(1);
        m.compose(p, q, s);
        seats.setMatrixAt(i, m);
      }
      const n = Math.floor(seatsIn * N);
      if (n !== shown) {
        shown = n;
        for (let i = 0; i < N; i++) seats.setColorAt(i, (i * 17) % N < n ? got : free);
        seats.instanceColor!.needsUpdate = true;
      }
      top.instanceMatrix.needsUpdate = under.instanceMatrix.needsUpdate = seats.instanceMatrix.needsUpdate = true;
      labels.a.position.set(-2.1, 0.55 + fly * 0.2, 2.6);
      labels.a.userData.k = part(fold, 0.8, 1);
    },
  };
}

/* ----------------------------------------------------------- copy trading --- */
/** A wallet of three panels: base, front that folds down, and a note that slides out of the pocket. */
function wallet(color: string, shade: string, size: number) {
  const g = new THREE.Group(),
    w = 1.7,
    h = 1.05,
    body = new THREE.Group();
  const back = sheet(rect(w, h), paper(shade), paper(color), 0.05),
    pocket = sheet([[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.8], [w * 0.2, h * 0.8], [0, h * 0.68], [-w * 0.2, h * 0.8], [-w / 2, h * 0.8]], paper(color), paper(shade), 0.05);
  pocket.position.z = 0.16;
  const flap = group(0, h, 0, sheet([[-w / 2, 0], [w / 2, 0], [w / 2 - 0.1, h * 0.55], [-w / 2 + 0.1, h * 0.55]], paper(shade), paper(color), 0.05));
  const note = group(0, 0, 0.08, sheet(rect(1.4, 0.85), print(1.4, 0.85, "#eaf6e6", (c, W, H) => {
    c.strokeStyle = C.leaf;
    c.lineWidth = 4;
    c.strokeRect(7, 7, W - 14, H - 14);
    write(c, "Swap", W / 2, 47, 34, { color: "#1f6b43", align: "center", font: "head" });
  }), paper("#cfe8cf"), 0.03));
  body.add(back, pocket, flap, note);
  body.scale.setScalar(size);
  g.add(body);
  return {
    g,
    body,
    pose(open: number, out: number) {
      flap.rotation.x = lerp(Math.PI * 0.97, 0.25, open);
      flap.position.z = lerp(0.2, 0, open);
      note.position.y = lerp(0.02, 0.62, out);
    },
  };
}
export function copytrading(): StopScene {
  const root = new THREE.Group();
  const target = wallet(C.vermilion, "#b93b27", 1.42);
  target.g.position.set(-2.75, 0.05, 0.75);
  root.add(pressable(target.g, "trade"));
  // each copier has its own share, so each has its own size
  const copiers = [
    [0.7, 2.25, C.indigo, "#22327a", 0.92],
    [2.75, 1.65, C.leaf, "#2a7a4e", 1.12],
    [0.95, -0.7, C.leaf, "#2a7a4e", 0.72],
    [2.95, -1.05, C.indigo, "#22327a", 1.0],
  ].map(([x, z, c, s, size]) => {
    const w = wallet(c as string, s as string, size as number);
    w.g.position.set(x as number, 0.05, z as number);
    root.add(pressable(w.g, "trade"));
    return w;
  });
  // the chain of blocks runs along the back
  const blocks = [0, 1, 2, 3, 4].map((i) => {
    const g = group(0, 0.05, -2.75),
      cube = prism(rect(1.05, 0.86), 0.86, paper(C.white), paper("#efe4cb"));
    const mark = sheet(rect(0.78, 0.3, -0.39, 0.28), paper("#d9cdb0"), paper("#d9cdb0"), 0.02),
      done = sheet(rect(0.78, 0.3, -0.39, 0.28), paper(i === 2 ? C.vermilion : C.leaf), paper(C.leaf), 0.03);
    mark.position.z = done.position.z = 0.445;
    g.add(cube, mark, done);
    root.add(g);
    return { g, done };
  });
  const labels = {
    target: tag("Target wallet", C.vermilion, C.white),
    copies: tag("Copier wallets", C.white),
    now: tag("Trade lands", C.vermilion, C.white),
    next: tag("Mirrored, +1 block", C.leaf, C.white),
  };
  root.add(...Object.values(labels));
  // the decoded trade travels as small slips
  const slips = copiers.map((c) => {
    const s = group(0, 0, 0, sheet(roundRect(0.6, 0.36, 0.06, -0.3, 0), paper("#eaf6e6"), paper(C.leaf), 0.04));
    root.add(s);
    void c;
    return s;
  });
  return {
    root,
    back: "#f2ad33",
    mat: { color: "#fff6e0", size: 8.8, draw: (g, w, h) => {
      g.strokeStyle = C.leaf;
      g.lineWidth = 6;
      g.setLineDash([18, 12]);
      for (const [x, z] of [[0.7, 2.25], [2.75, 1.65], [0.95, -0.7], [2.95, -1.05]]) {
        g.beginPath();
        g.moveTo(w / 2 - 275, h / 2 + 75);
        g.quadraticCurveTo(w / 2 - 60, h / 2 + z * 100, w / 2 + x * 100, h / 2 + z * 100);
        g.stroke();
      }
      g.setLineDash([]);
    } },
    look: { az: 19, el: 36, y: 0.7 },
    steps: [0, 0.9, 1.5, 2.1],
    update({ fold, run, t, still }) {
      const on = part(fold, 0.7, 1);
      stand(target.body, popped(fold, 0.05, 0.55), -0.14);
      target.g.rotation.y = 0.3;
      target.pose(part(run, 0.15, 0.6), spring((run - 0.45) / 0.5));
      target.g.position.y = 0.05 + (still ? 0 : Math.max(0, Math.sin(t * 1.5)) * 0.03);
      // each fold repeats on every copy, one step later
      copiers.forEach((c, i) => {
        stand(c.body, popped(fold, 0.2 + i * 0.12, 0.62 + i * 0.12), -0.14);
        const lag = 1.7 + i * 0.05;
        c.pose(part(run, lag, lag + 0.4), spring((run - lag - 0.3) / 0.5));
        c.g.rotation.y = 0.1;
        const s = slips[i],
          f = part(run, 1.0 + i * 0.06, 1.75 + i * 0.06);
        s.visible = f > 0 && f < 1;
        s.position.set(lerp(-2.75, c.g.position.x, f), 1.3 + Math.sin(f * Math.PI) * 1.2, lerp(0.75, c.g.position.z, f));
        s.rotation.y = f * Math.PI * 2;
      });
      // the chain moves one block to the left
      const shift = part(run, 1.1, 1.7);
      blocks.forEach((b, i) => {
        const x = (i - 1.5 - shift) * 1.4;
        b.g.position.x = x;
        b.g.scale.setScalar(Math.max(0.001, popped(fold, 0.2 + i * 0.08, 0.6 + i * 0.08) * smooth((x + 3.6) / 0.5)));
        b.done.visible = i < 2 || (i === 2 && run > 0.55) || (i === 3 && run > 2.2);
      });
      labels.target.position.set(-2.75, 2.5, 0.75);
      labels.target.userData.k = on;
      labels.copies.position.set(2.75, 0.3, 2.6);
      labels.copies.userData.k = on * 0.92;
      labels.now.position.set((0.5 - shift) * 1.4, 1, -2.75);
      labels.now.userData.k = on * popped(run, 0.55, 0.9);
      labels.next.position.set((1.5 - shift) * 1.4 + 0.55, 1.02, -2.75);
      labels.next.position.y += 0.42;
      labels.next.userData.k = on * popped(run, 2.2, 2.6);
    },
  };
}
