import * as THREE from "three";
import { CAPABILITIES } from "../../../_shared/content";
import { C, type Build } from "../kit";
import { formation, paint, stamp, type Spot } from "../shapes";

const COUNT = 3000;
/** The four capabilities, each with the part of the giant it belongs to and that part's colour. */
const PARTS = [
  { name: "The body", color: C.coral, plate: [17.5, -1], reach: [8, -1] },
  { name: "The arms", color: C.leaf, plate: [-33.5, 1], reach: [-17, -12] },
  { name: "The legs", color: C.sky, plate: [17.5, 14], reach: [7, 14] },
  { name: "The head", color: C.butter, plate: [13, -17], reach: [5, -17] },
] as const;
/** One very large person made of 3,000 small ones. Each capability turns the crowd into its picture. */
export const about: Build = (kit, root) => {
  const round = (
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    c: string,
  ) => {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  const skin = "#d99a6c",
    armCount = 330;
  const body = stamp(
      34,
      50,
      (g) => {
        round(g, -8.4, 2, 7.8, 21, 2, C.sky);
        round(g, 0.6, 2, 7.8, 21, 2, C.sky);
        round(g, -9.6, 20.6, 9, 4, 1.8, C.white);
        round(g, 0.6, 20.6, 9, 4, 1.8, C.white);
        // the arm at his side, in the colour of the sleeves
        g.save();
        g.translate(9, -8.4);
        g.rotate(-0.2);
        round(g, -2.4, -1.6, 5, 16, 2.5, C.leaf);
        dot(g, 0.1, 15, 2.4, skin);
        g.restore();
        round(g, -9.4, -10.6, 18.8, 17.4, 4.6, C.coral);
        round(g, -5, 0.4, 10, 4.2, 1.4, C.tomato);
        round(g, -2.2, -13, 4.4, 4, 1, skin);
        dot(g, 0, -17.4, 6.2, skin);
        // a cap, two eyes and a smile
        g.fillStyle = C.butter;
        g.beginPath();
        g.arc(0, -18.6, 6.7, Math.PI, Math.PI * 2);
        g.fill();
        round(g, -6.5, -18.4, 1.7, 4.2, 0.6, C.ink);
        round(g, 4.8, -18.4, 1.7, 4.2, 0.6, C.ink);
        round(g, -8, -20, 16, 2.1, 0.9, C.ink);
        dot(g, -2.3, -15.9, 0.75, C.ink);
        dot(g, 2.3, -15.9, 0.75, C.ink);
        g.strokeStyle = C.tomato;
        g.lineWidth = 0.9;
        g.beginPath();
        g.arc(0, -14.6, 2.3, 0.35, Math.PI - 0.35);
        g.stroke();
      },
      { count: COUNT - armCount, seed: 2 },
    ),
    arm = stamp(
      8,
      40,
      (g) => {
        round(g, -2.5, -15, 5, 16, 2.5, C.leaf);
        dot(g, 0, -17, 3, skin);
      },
      { count: armCount, seed: 3 },
    );
  const pictures: Spot[][] = [
    stamp(
      46,
      44,
      (g) => {
        round(g, -21, -17, 32, 24, 2, C.cobalt);
        round(g, -19, -13, 28, 18, 1, C.butter);
        round(g, -16, -10, 12, 5, 1, C.coral);
        round(g, -16, -3, 21, 2, 1, C.cobalt);
        round(g, -16, 1, 15, 2, 1, C.cobalt);
        g.clearRect(5, -8, 18, 30);
        round(g, 6.5, -7, 14, 27, 3, C.coral);
        round(g, 8.5, -3, 10, 18, 1, C.cream);
        round(g, 10, 5, 7, 3, 1, C.leaf);
      },
      { count: COUNT, seed: 4 },
    ),
    stamp(
      44,
      44,
      (g) => {
        g.fillStyle = C.leaf;
        for (let i = 0; i < 8; i++) {
          g.save();
          g.rotate((i / 8) * Math.PI * 2);
          g.fillRect(-3.4, -20.5, 6.8, 9);
          g.restore();
        }
        dot(g, 0, 0, 15, C.leaf);
        g.globalCompositeOperation = "destination-out";
        dot(g, 0, 0, 9, "#000");
        g.globalCompositeOperation = "source-over";
        g.fillStyle = C.coral;
        g.beginPath();
        g.moveTo(-3.4, -5);
        g.lineTo(5.2, 0);
        g.lineTo(-3.4, 5);
        g.fill();
      },
      { count: COUNT, seed: 5 },
    ),
    stamp(
      46,
      46,
      (g) => {
        g.lineCap = "round";
        g.strokeStyle = C.coral;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(9, 9);
        g.lineTo(18.5, 18.5);
        g.stroke();
        g.strokeStyle = C.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(-4, -4, 15, 0, 7);
        g.stroke();
        const rows = ["110100", "001011", "101101", "010010"];
        rows.forEach((row, j) =>
          [...row].forEach((b, i) => {
            if (b === "1") round(g, -14 + i * 3.5, -11 + j * 4, 2.8, 2.6, 0.4, j === 2 ? C.leaf : C.cobalt);
          }),
        );
      },
      { count: COUNT, seed: 6 },
    ),
    stamp(
      48,
      44,
      (g) => {
        round(g, -21, -18, 42, 28, 6, C.cobalt);
        g.beginPath();
        g.moveTo(-14, 8);
        g.lineTo(-14, 19);
        g.lineTo(-2, 8);
        g.fill();
        [6, 11, 8, 16].forEach((h, i) =>
          round(g, -13 + i * 7, 6 - h, 5, h, 0.8, [C.butter, C.coral, C.white, C.butter][i]),
        );
      },
      { count: COUNT, seed: 7 },
    ),
  ];
  const crowd = formation(COUNT);
  let shown = -1,
    held = false, // chosen in the card: it stays until the next choice
    since = 0,
    time = 0;
  const wear = (list: Spot[], from = 0) => list.forEach((p, i) => paint(crowd, from + i, p.c!));
  const greet = () => {
    wear(body);
    wear(arm, body.length);
  };
  greet();
  root.add(kit.flat(kit.rrect(74, 54, 9, 1, 0), "#ffe9b8"));
  /* what I do: a plate for each part of him, with a painted line to it */
  const labels = new THREE.Group(),
    size = kit.portrait ? 3 : 2.5;
  CAPABILITIES.forEach((c, i) => {
    const part = PARTS[i],
      lines = c.title.split(/ (?=engineering|RPA|agentic)/),
      words = lines.map((l) => kit.word(l, size, C.ink)),
      w = Math.max(...words.map((m) => (m.geometry as THREE.PlaneGeometry).parameters.width)) + 1.6,
      h = lines.length * size * 1.12 + 1.6,
      [px, z] = part.plate,
      x = kit.portrait && px < 0 ? px - 3 : px,
      cx = x + w / 2,
      [tx, tz] = part.reach,
      bandage = kit.flat(kit.rrect(Math.hypot(tx - cx, tz - z), 1, 0.4), part.color, 0.034);
    bandage.position.set((cx + tx) / 2, 0.034, (z + tz) / 2);
    bandage.rotation.y = -Math.atan2(tz - z, tx - cx);
    labels.add(bandage, kit.flat(kit.rrect(w, h, 1, cx, -z), part.color, 0.04));
    words.forEach((m, j) => {
      const own = (m.geometry as THREE.PlaneGeometry).parameters.width;
      m.position.set(x + 0.8 + own / 2, 0.06, z + (j - (lines.length - 1) / 2) * size * 1.12 + 0.1);
      labels.add(m);
    });
  });
  const title = kit.word("What I do", kit.portrait ? 4.4 : 3.8, C.ink);
  title.position.set(-23, 0.06, 20);
  labels.add(title);
  root.add(labels);
  const names = CAPABILITIES.map((c) => {
    const m = kit.word(c.title, kit.portrait ? 4.4 : 3, C.ink);
    m.position.set(0, 0.06, kit.portrait ? 27 : 25.6);
    m.visible = false;
    root.add(m);
    return m;
  });
  /** Which part of him somebody belongs to. */
  const partOf = (k: number) => {
    const p = body[k];
    if (!p) return 1;
    if (p.z < -11) return 3;
    if (p.x > 9.6) return 1;
    return p.z < 5.5 ? 0 : 2;
  };
  const show = (choice: number) => {
    shown = choice;
    since = time;
    wear(pictures[choice]);
  };
  return {
    crowd,
    cam: { at: [1, 0, 0], az: -0.07, el: 1.06, w: kit.portrait ? 78 : 70, h: 50 },
    rogue: { reach: 32, z: 30 },
    update({ t }) {
      time = t;
      if (shown >= 0 && !held && t - since > 7) {
        shown = -1;
        greet();
      }
      names.forEach((m, i) => (m.visible = i === shown));
      labels.visible = shown < 0;
      if (shown < 0) {
        body.forEach((p, k) => {
          crowd.x[k] = p.x;
          crowd.z[k] = p.z;
        });
        const a = -0.72 + Math.sin(t * 4.4) * 0.34,
          c = Math.cos(a),
          s = Math.sin(a);
        arm.forEach((p, i) => {
          const k = body.length + i;
          crowd.x[k] = -10.4 + p.x * c - p.z * s;
          crowd.z[k] = -7.6 + p.x * s + p.z * c;
        });
      } else {
        const a = shown === 1 ? (t - since) * 0.35 : 0,
          c = Math.cos(a),
          s = Math.sin(a);
        pictures[shown].forEach((p, k) => {
          const turning = shown === 1 && Math.hypot(p.x, p.z) > 8.5;
          crowd.x[k] = turning ? p.x * c - p.z * s : p.x;
          crowd.z[k] = turning ? p.x * s + p.z * c : p.z;
        });
      }
    },
    act(choice = -1) {
      held = choice >= 0;
      if (held) return show(choice);
      shown = -1;
      greet();
    },
    tap(k) {
      if (shown < 0) show(partOf(k));
    },
    who: (k) => {
      const i = shown < 0 ? partOf(k) : shown;
      return shown < 0
        ? `${PARTS[i].name}: ${CAPABILITIES[i].title.toLowerCase().replace("rpa", "RPA").replace("llm", "LLM")}.`
        : `Part of: ${CAPABILITIES[i].title}.`;
    },
  };
};
