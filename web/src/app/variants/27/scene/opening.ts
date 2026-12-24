/* Intro and About: the crane, and the four-way catcher that names what he does. */
import * as THREE from "three";
import { lerp, smooth } from "../../_shared/kit";
import { CAPABILITIES } from "../../_shared/content";
import { CREASES, createCrane } from "./crane";
import {
  C,
  ease,
  foldable,
  group,
  paper,
  part,
  popped,
  pressable,
  print,
  tag,
  waves,
  write,
  type Paper,
  type StopScene,
} from "./paper";

export function drawCreases(g: CanvasRenderingContext2D, w: number, h: number, color: string, inset = 0.12) {
  const r = (w / 2) * (1 - inset),
    cx = w / 2,
    cy = h / 2;
  g.strokeStyle = color;
  for (const [x1, y1, x2, y2, hill] of CREASES) {
    g.lineWidth = hill ? 3.4 : 2.4;
    g.setLineDash(hill ? [18, 7, 3, 7] : [11, 8]);
    g.beginPath();
    g.moveTo(cx + x1 * r, cy + y1 * r);
    g.lineTo(cx + x2 * r, cy + y2 * r);
    g.stroke();
  }
  g.setLineDash([]);
  g.lineWidth = 3;
  g.strokeRect(cx - r, cy - r, r * 2, r * 2);
}

export type Intro = StopScene & {
  /** 0 a flat square, 1 a finished crane; set while the visitor folds it by hand */ hand: {
    on: boolean;
    k: number;
  };
  flyOff(): void;
  readonly folded: number;
};
export function intro(): Intro {
  const root = new THREE.Group();
  const face = print(8, 8, C.white, (g, w, h) => {
    waves(g, w, h, 46, C.indigo, 5.5);
    // the four corners become beak, tail and wing tips
    for (const [x, y, c] of [
      [0, h, C.vermilion],
      [w, 0, C.vermilion],
      [w, h, C.mustard],
      [0, 0, C.mustard],
    ] as const) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (x ? -190 : 190), y);
      g.lineTo(x, y + (y ? -190 : 190));
      g.fill();
    }
  });
  const crane = createCrane(face, paper(C.mustard));
  const bird = group(0, 0, 0, crane.mesh);
  crane.mesh.scale.setScalar(2.4);
  crane.mesh.rotation.y = 0.35;
  pressable(crane.mesh, "crane");
  root.add(bird);
  const hand = { on: false, k: 1 };
  let shown = 0,
    away = -1;
  return {
    root,
    hand,
    get folded() {
      return shown;
    },
    flyOff() {
      if (away < 0) away = 0;
    },
    back: C.vermilion,
    mat: {
      color: C.indigo,
      size: 4.3,
      turn: 45,
      draw: (g, w, h) => drawCreases(g, w, h, "rgba(255,250,240,.62)"),
    },
    look: { az: 16, el: 24, y: 1.45, mat: 0.5, phoneMat: 0.98 },
    update({ fold, run, t, dt, still }) {
      let k = fold;
      if (hand.on) k = Math.min(k, hand.k);
      else if (run < 4.2) k = Math.min(k, lerp(1, 0.02, part(run, 0, 1.1)) + part(run, 1.35, 4.1));
      if (hand.on || still) shown = k;
      else shown += (k - shown) * Math.min(1, dt * 14);
      const calm = still ? 0 : ease(shown * 4 - 3);
      if (away >= 0) {
        away += dt / 3.4;
        if (away >= 1) away = -1;
      }
      const out = away < 0 ? 0 : away;
      crane.pose(shown * 3, calm * (Math.sin(t * 1.9) * 0.5 + (out ? Math.sin(t * 15) * 1.1 : 0)));
      const up = part(shown, 0.86, 1);
      // flies off along its beak, a new sheet drops in from above
      const gone = out < 0.6 ? smooth(out / 0.6) : 0,
        back = out >= 0.6 ? 1 - smooth((out - 0.6) / 0.4) : 0;
      bird.position.set(
        -gone * 6.5,
        up * 0.42 + calm * Math.sin(t * 1.9 - 1) * 0.07 + gone * 6 + back * 7,
        gone * -4,
      );
      bird.rotation.set(0, -gone * 0.5 + calm * Math.sin(t * 0.55) * 0.12, gone * -0.35);
    },
  };
}

/* ------------------------------------------------------------------ about --- */
export function about(): StopScene {
  const root = new THREE.Group(),
    toy = new THREE.Group();
  root.add(toy);
  const colours = [C.vermilion, C.indigo, C.mustard, C.leaf],
    inks = ["#fff3dc", "#fff3dc", C.ink, "#fff3dc"];
  const patterns: ((g: CanvasRenderingContext2D, w: number, h: number, c: string) => void)[] = [
    // product: screens
    (g, w, h, c) => {
      g.strokeStyle = c;
      g.lineWidth = 5;
      for (let y = 10; y < h; y += 74) for (let x = 14; x < w; x += 54) g.strokeRect(x, y, 32, 54);
    },
    // automation: arrows, many in parallel
    (g, w, h, c) => {
      g.strokeStyle = c;
      g.lineWidth = 6;
      for (let y = 14; y < h; y += 40)
        for (let x = (y % 80) - 40; x < w; x += 62) {
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + 34, y);
          g.moveTo(x + 22, y - 11);
          g.lineTo(x + 34, y);
          g.lineTo(x + 22, y + 11);
          g.stroke();
        }
    },
    // reverse engineering: bytes
    (g, w, h, c) => {
      for (let y = 30, i = 0; y < h + 20; y += 40)
        for (let x = 12; x < w; x += 40, i++) write(g, (i * 7) % 3 ? "0" : "1", x, y, 36, { color: c });
    },
    // language models: speech
    (g, w, h, c) => {
      g.fillStyle = c;
      for (let y = 8; y < h; y += 62)
        for (let x = (y % 124) - 30; x < w; x += 78) {
          g.fillRect(x, y, 50, 30);
          g.beginPath();
          g.moveTo(x + 10, y + 29);
          g.lineTo(x + 10, y + 46);
          g.lineTo(x + 28, y + 29);
          g.fill();
        }
    },
  ];
  // one petal: 0 inner middle, 1 outer base, 2 tip, 3 left valley, 4 right valley (inner), 5, 6 the same outside
  const petals = colours.map((col, i) => {
    const face: Paper = print(3, 3, col, (g, w, h) =>
      patterns[i](g, w, h, i === 2 ? "rgba(32,38,79,.55)" : "rgba(255,250,240,.6)"),
    );
    const inside = foldable(
      [
        [0, 2, 1],
        [0, 3, 2],
      ],
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ],
      face,
      paper(C.white),
    );
    const outside = foldable(
      [
        [0, 1, 2],
        [0, 2, 3],
      ],
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ],
      paper(col),
      paper(col),
    );
    const g = group(0, 0, 0, inside.mesh, outside.mesh);
    pressable(g, `cap-${i}`);
    const label = tag(CAPABILITIES[i].title, col, inks[i], true);
    toy.add(g, label);
    return { inside, outside, label, open: 0 };
  });
  const put = (v: THREE.Vector3, az: number, r: number, y: number) =>
    v.set(Math.cos(az) * r, y, Math.sin(az) * r);
  let chosen = 0;
  return {
    root,
    back: "#bfe3c8",
    mat: {
      color: C.white,
      size: 4.7,
      draw: (g, w, h) => {
        g.strokeStyle = "rgba(63,157,104,.75)";
        g.lineWidth = 3;
        g.setLineDash([12, 8]);
        for (const [a, b, c2, d] of [
          [0, 0, 1, 1],
          [0, 1, 1, 0],
          [0.5, 0, 1, 0.5],
          [1, 0.5, 0.5, 1],
          [0.5, 1, 0, 0.5],
          [0, 0.5, 0.5, 0],
        ]) {
          g.beginPath();
          g.moveTo(a * w, b * h);
          g.lineTo(c2 * w, d * h);
          g.stroke();
        }
        g.setLineDash([]);
      },
    },
    look: { az: -24, el: 46, y: 1, mat: 0.3 },
    phone: { el: 38, phoneMat: 0 },
    update({ fold, run, t, dt, still, pick, narrow }) {
      const m = /cap-(\d)/.exec(pick);
      if (m) chosen = +m[1];
      // the snap of the game: north and south meet, then east and west
      const play = run < 1.7 ? Math.cos(run * 11) * (1 - smooth(run / 1.7)) : 0,
        rest = still ? 0 : Math.sin(t * 0.8) * 0.12;
      petals.forEach((p, i) => {
        const az = Math.PI / 4 + (i * Math.PI) / 2 - Math.PI / 2,
          k = popped(fold, i * 0.08, 0.62 + i * 0.12),
          pinch = (i % 2 ? 1 : -1) * (play * 0.9 + rest);
        p.open += ((i === chosen ? 1 : 0) - p.open) * (still ? 1 : Math.min(1, dt * 7));
        const r = lerp(2.3, 1.5 + pinch * 0.42 + p.open * 0.16, k),
          h = (1.45 - pinch * 0.22 + p.open * 0.28) * k,
          vr = lerp(1.62, 1, k),
          vh = 0.72 * k + 0.004;
        const q = Math.PI / 4;
        const a = p.inside.points,
          b = p.outside.points;
        put(a[0], 0, 0, 0.42 * k + 0.02);
        put(a[1], az - q, vr, vh + 0.02);
        put(a[2], az, r, h + 0.03);
        put(a[3], az + q, vr, vh + 0.02);
        put(b[0], 0, 0, 0.012);
        put(b[1], az - q, vr, vh);
        put(b[2], az, r, h);
        put(b[3], az + q, vr, vh);
        p.inside.commit();
        p.outside.commit();
        put(p.label.position, az, r * 1.02, h + 0.1);
        p.label.userData.k = part(fold, 0.7, 1) * (narrow ? p.open * 1.15 : 0.86 + p.open * 0.22);
      });
    },
  };
}
