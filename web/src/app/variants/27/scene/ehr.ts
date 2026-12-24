/* EHR: a web app that stays shut. Its requests are watched, their format is worked out line by line, and a wrapper
   folded along the same lines creates the patient and books the day. */
import * as THREE from "three";
import { clamp, lerp } from "../../_shared/kit";
import {
  C,
  ease,
  group,
  paper,
  part,
  popped,
  pressable,
  print,
  rect,
  roundRect,
  sheet,
  spring,
  stand,
  tag,
  write,
  type Pt,
  type StopScene,
} from "./paper";

const HALF = Math.PI / 2;

/** An envelope: a middle panel and four pointed flaps that fold in, in order. */
function envelope(w: number, h: number, out: string, side: string, inn: string, seal?: string) {
  const g = new THREE.Group(),
    o = paper(out),
    n = paper(inn);
  g.add(sheet(rect(w, h, -w / 2, -h / 2), n, o, 0.03));
  const flap = (len: number, reach: number, x: number, y: number, turn: number, color = o) => {
    const hinge = group(x, y, 0.02),
      f = group(
        0,
        0,
        0,
        sheet(
          [
            [-len / 2, 0],
            [len / 2, 0],
            [0.1, reach],
            [-0.1, reach],
          ],
          n,
          color,
          0.03,
        ),
      );
    hinge.rotation.z = turn;
    hinge.add(f);
    g.add(hinge);
    return f;
  };
  const flaps = [
    flap(h, w * 0.49, -w / 2, 0, HALF, paper(side)),
    flap(h, w * 0.49, w / 2, 0, -HALF, paper(side)),
    flap(w, h * 0.62, 0, -h / 2, Math.PI),
    flap(w, h * 0.64, 0, h / 2, 0),
  ];
  if (seal) {
    const edge = Array.from({ length: 12 }, (_, i): Pt => [
      Math.cos((i / 12) * Math.PI * 2) * (i % 2 ? 0.3 : 0.36),
      Math.sin((i / 12) * Math.PI * 2) * (i % 2 ? 0.3 : 0.36),
    ]);
    const s = sheet(edge, paper(seal), paper(seal), 0.05);
    s.position.set(0, h * 0.62, -0.05);
    flaps[3].add(s);
  }
  return {
    g,
    /** each value: 0 open and flat, 1 folded shut */
    pose: (k: number[]) =>
      flaps.forEach((f, i) => {
        f.rotation.x = Math.PI * 0.985 * k[i];
        f.position.z = (i < 2 ? 0 : 0.03 * i) * k[i];
      }),
  };
}

/** The folds of an envelope of the size `w` by `h`: the panel first, then the four flaps. */
function patternOf(w: number, h: number): [number, number, number, number][] {
  const a = w / 2,
    b = h / 2,
    side = a + w * 0.49,
    low = -b - h * 0.62,
    high = b + h * 0.64;
  return [
    [-a, -b, a, -b],
    [a, -b, a, b],
    [a, b, -a, b],
    [-a, b, -a, -b],
    [-a, b, 0, high],
    [0, high, a, b],
    [a, b, side, 0],
    [side, 0, a, -b],
    [a, -b, 0, low],
    [0, low, -a, -b],
    [-a, -b, -side, 0],
    [-side, 0, -a, b],
  ];
}
function pattern(w: number, h: number, thick: number) {
  const g = new THREE.Group();
  const lines = patternOf(w, h).map(([x1, y1, x2, y2], i) => {
    const l = Math.hypot(x2 - x1, y2 - y1),
      m = sheet(
        rect(l + thick * 0.7, thick, -thick * 0.35, -thick / 2),
        paper(i < 4 ? C.indigo : C.vermilion),
        paper(C.vermilion),
        0.02,
      );
    m.position.set(x1, y1, 0.04);
    m.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    m.castShadow = false;
    g.add(m);
    return m;
  });
  return {
    g,
    /** Draws the lines one after the other. */
    draw: (k: number) =>
      lines.forEach((m, i) => {
        const u = clamp(k * lines.length - i);
        m.scale.x = Math.max(0.001, u);
        m.visible = u > 0;
      }),
  };
}

/** The closed app: a browser window with the sealed envelope where its content would be. */
function closedApp() {
  const W = 3.3,
    H = 2.75;
  const frame = sheet(
    rect(W, H),
    print(W, H, "#dceaf6", (g, w, h) => {
      g.fillStyle = C.ink;
      g.fillRect(0, 0, w, 44);
      [C.vermilion, C.mustard, C.leaf].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(16 + i * 26, 14, 16, 16);
      });
      g.fillStyle = C.white;
      g.fillRect(104, 11, w - 120, 22);
      g.fillStyle = "#b5cbe0";
      g.fillRect(16, 58, 50, 10);
      g.fillRect(w - 66, 58, 50, 10);
      g.strokeStyle = C.ink;
      g.lineWidth = 7;
      g.strokeRect(0, 0, w, h);
    }),
    paper(C.ink),
    0.1,
  );
  const letter = envelope(2.45, 1.65, C.white, "#e9dfc9", C.white, C.vermilion);
  letter.pose([1, 1, 1, 1]);
  letter.g.position.set(0, 1.12, 0.12);
  return group(0, 0, 0, frame, letter.g);
}

const COLS = 5,
  CELL = 0.4;
/** The clinic's month, with one free day that gets booked. */
function calendar() {
  const w = 2.3,
    h = 2.15;
  const page = sheet(
    rect(w, h),
    print(w, h, C.white, (g, W) => {
      g.fillStyle = C.vermilion;
      g.fillRect(0, 0, W, 42);
      write(g, "Appointment", W / 2, 31, 29, { color: C.white, font: "head", align: "center", max: W - 30 });
      g.strokeStyle = "#a9a28f";
      g.lineWidth = 2.5;
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < COLS; c++) g.strokeRect(15 + c * 40, 50 + r * 40, 40, 40);
    }),
    paper(C.vermilion),
    0.06,
  );
  const slot = sheet(
    rect(0.46, 0.46, -0.23, -0.23),
    print(
      0.46,
      0.46,
      C.leaf,
      (g) => {
        g.strokeStyle = C.white;
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(10, 24);
        g.lineTo(19, 33);
        g.lineTo(36, 13);
        g.stroke();
      },
      3,
    ),
    paper(C.leaf),
    0.05,
  );
  const home = new THREE.Vector3(-w / 2 + 0.15 + CELL * 3.5, h - 0.5 - CELL * 2.5, 0.07);
  return { g: group(0, 0, 0, page, slot), slot, home };
}

export function ehr(): StopScene {
  const root = new THREE.Group(),
    W = 2.05,
    H = 1.45;
  const app = group(-3.05, 0.03, 0.35, closedApp());
  app.rotation.y = 0.3;
  root.add(pressable(app, "book"));

  // in the middle, a drawing board where the format is worked out
  const board = group(-0.05, 0.03, -1.65),
    boardFace = group(
      0,
      0.35,
      0,
      sheet(
        rect(2.75, 2.75),
        print(2.75, 2.75, C.white, (g, w) => {
          g.strokeStyle = "rgba(49,69,159,.16)";
          g.lineWidth = 1.6;
          g.beginPath();
          for (let i = 18; i < w; i += 20) {
            g.moveTo(i, 0);
            g.lineTo(i, w);
            g.moveTo(0, i);
            g.lineTo(w, i);
          }
          g.stroke();
        }),
        paper(C.mustard),
        0.07,
      ),
    );
  for (const x of [-1, 1])
    boardFace.add(group(x, -0.38, -0.04, sheet(rect(0.2, 0.9), paper("#a9783f"), paper("#a9783f"), 0.08)));
  const drawn = pattern(1.24, 0.92, 0.055);
  drawn.g.position.set(0, 1.37, 0.03);
  boardFace.add(drawn.g);
  board.add(boardFace);
  root.add(pressable(board, "book"));

  // the same lines travel to the mustard sheet, which folds along them
  const copied = pattern(W, H, 0.07);
  copied.draw(1);
  root.add(copied.g);
  const copy = envelope(W, H, C.mustard, "#dd9f22", "#ffdf8d"),
    wrapper = group(2.35, 0.05, 1.15, copy.g);
  root.add(pressable(wrapper, "book"));

  // the requests the app sends, one slip each
  const requests = [0, 1, 2, 3].map((i) => {
    const s = group(
      0,
      0,
      0,
      sheet(
        roundRect(0.72, 0.44, 0.06, -0.36, -0.22),
        print(
          0.72,
          0.44,
          [C.mustard, C.white][i % 2],
          (g, w) => {
            g.fillStyle = C.ink;
            g.fillRect(9, 11, w - 30, 6);
            g.fillRect(9, 24, w - 18, 6);
          },
          2,
        ),
        paper(C.vermilion),
        0.04,
      ),
    );
    root.add(s);
    return s;
  });

  const patient = group(
    0,
    0,
    0,
    sheet(
      rect(1.65, 1.2),
      print(1.65, 1.2, C.white, (g, w) => {
        g.fillStyle = C.leaf;
        g.fillRect(0, 0, w, 38);
        write(g, "Patient", 12, 29, 27, { color: C.white, font: "head" });
        g.fillStyle = "#cfe0f2";
        g.fillRect(12, 50, 46, 58);
        g.fillStyle = C.indigo;
        g.beginPath();
        g.arc(35, 70, 11, 0, 7);
        g.fill();
        g.beginPath();
        g.arc(35, 107, 20, Math.PI, 0);
        g.fill();
        g.fillStyle = "#c9c2b1";
        for (const [y, l] of [
          [54, 82],
          [71, 64],
          [88, 74],
        ])
          g.fillRect(70, y, l, 10);
      }),
      paper(C.leaf),
      0.05,
    ),
  );
  const month = calendar();
  root.add(pressable(patient, "book"), pressable(month.g, "book"));

  const labels = {
    closed: tag("Closed web app"),
    format: tag("Request format", C.vermilion, C.white),
    api: tag("API wrapper", C.mustard),
    booked: tag("Booked by a call", C.leaf, C.white),
  };
  root.add(...Object.values(labels));

  return {
    root,
    back: "#43b5ae",
    mat: {
      color: "#17535f",
      size: 9.6,
      draw: (g, w, h) => {
        // the opened wrapper's folds, printed where it lies
        g.save();
        g.translate(w / 2 + 235, h / 2 + 115);
        g.strokeStyle = "rgba(255,250,240,.6)";
        g.lineWidth = 3.4;
        g.setLineDash([14, 8]);
        g.beginPath();
        for (const [x1, y1, x2, y2] of patternOf(W, H)) {
          g.moveTo(x1 * 100, -y1 * 100);
          g.lineTo(x2 * 100, -y2 * 100);
        }
        g.stroke();
        g.restore();
        // the way the requests take
        g.strokeStyle = "rgba(244,182,56,.85)";
        g.lineWidth = 5;
        g.setLineDash([16, 11]);
        g.beginPath();
        g.moveTo(w / 2 - 300, h / 2 + 190);
        g.quadraticCurveTo(w / 2 - 90, h / 2 + 150, w / 2 - 10, h / 2 - 90);
        g.stroke();
        g.setLineDash([]);
      },
    },
    look: { az: -5, el: 27, y: 1.5, mat: 0.5 },
    phone: { el: 20, phoneMat: 0 },
    steps: [0, 0.7, 1.75, 2.6, 3.25],
    update({ fold, run, t, still, narrow }) {
      const on = part(fold, 0.7, 1);
      stand(app.children[0], popped(fold, 0.05, 0.6), -0.12);
      stand(boardFace, popped(fold, 0.2, 0.75), -0.16);
      // it only ever answers with requests; the seal never opens
      requests.forEach((s, i) => {
        const f = part(run, 0.05 + i * 0.22, 0.6 + i * 0.22);
        s.visible = f > 0 && f < 1 && fold > 0.8;
        s.position.set(
          lerp(-2.6, -0.05, f),
          lerp(1.4, 1.75, f) + Math.sin(f * Math.PI) * 1.15,
          lerp(0.9, -1.4, f),
        );
        s.rotation.set(-0.2, 0, Math.sin(f * Math.PI) * -0.5);
        s.scale.setScalar(1 - f * 0.45);
      });
      drawn.draw(clamp((run - 0.55) / 1.1) * on);
      // the pattern comes off the board and lands on the open sheet
      const go = part(run, 1.6, 2.1);
      copied.g.visible = run > 1.6 && run < 2.12 && fold > 0.8;
      copied.g.position.set(
        lerp(-0.05, 2.35, go),
        lerp(1.72, 0.12, go) + Math.sin(go * Math.PI) * 1.2,
        lerp(-1.5, 1.15, go),
      );
      copied.g.rotation.x = lerp(-0.16, -HALF, go);
      copied.g.scale.setScalar(lerp(0.62, 1, go));
      const shut = [0, 1, 2].map((i) => part(run, 2.08 + i * 0.13, 2.45 + i * 0.13) * part(fold, 0.4, 0.9));
      copy.pose([...shut, 0]);
      const rise = part(run, 2.25, 2.65) * on;
      wrapper.rotation.set(-HALF + 1.2 * rise, 0, 0);
      wrapper.position.y = 0.05 + 0.68 * rise;
      wrapper.visible = fold > 0.02;
      // out of the wrapper: first the patient, then the month, then the day
      const u = spring((run - 2.6) / 0.55) * on,
        v = spring((run - 2.9) / 0.6) * on,
        d = ease(clamp((run - 3.25) / 0.45)),
        sway = still ? 0 : Math.sin(t * 1.2) * 0.02;
      patient.visible = u > 0.01;
      month.g.visible = v > 0.01;
      patient.position.set(lerp(2.3, 1.6, u), lerp(0.4, 1.35, u), 0.55);
      patient.rotation.set(-0.16, 0.1, 0.1 + sway);
      month.g.position.set(lerp(2.4, 3.3, v), lerp(0.3, 1.25, v), -0.25);
      month.g.rotation.set(-0.16, -0.14, -0.05 - sway);
      month.g.scale.setScalar(lerp(0.4, 1, v));
      month.slot.visible = d > 0.01;
      month.slot.position.copy(month.home);
      month.slot.position.z += (1 - d) * 1.1;
      month.slot.position.y += (1 - d) * 0.6;
      month.slot.rotation.z = (1 - d) * -2.2;
      labels.closed.position.set(-3.05, 2.95, 0.1);
      labels.closed.userData.k = on;
      labels.format.position.set(-0.05, 3.2, -2);
      labels.format.userData.k = on * popped(run, 0.7, 1);
      labels.api.position.set(2.35, 0.62, 1.75);
      labels.api.userData.k = on;
      labels.booked.position.set(3.35, 3.45, -0.5);
      labels.booked.userData.k = on * popped(run, 3.45, 3.8) * (narrow ? 0.95 : 1);
    },
  };
}
