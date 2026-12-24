/* Experience: the chapter word, then Akin, Tradyon and Delivo acting out what was built. */
import * as THREE from "three";
import { clamp, lerp, smooth } from "../../_shared/kit";
import { createWord, WORD_COLOURS } from "./letters";
import {
  C,
  ease,
  creases,
  group,
  paper,
  part,
  popped,
  pressable,
  prism,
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

/* ---------------------------------------------------------------- chapter --- */
export function experience(): StopScene {
  const root = new THREE.Group(),
    word = createWord("EXPERIENCE", WORD_COLOURS.experience, 1.95);
  word.root.position.set(0, 0.03, -0.5);
  word.root.scale.set(1, 1.05, 1.2);
  root.add(pressable(word.root, "word"));
  // three small folded name cards at the front, one for each company
  const cards = (
    [
      ["Akin", C.indigo, "#fff3dc", "akin"],
      ["Tradyon", C.leaf, "#fff3dc", "tradyon"],
      ["Delivo", C.white, C.ink, "delivo"],
    ] as const
  ).map(([name, col, ink, id], i) => {
    const g = group(-2.75 + i * 2.75, 0.02, 1.75);
    const front = sheet(
        rect(2.3, 1),
        print(2.3, 1, col, (c, w) =>
          write(c, name, w / 2, 69, 58, { color: ink, align: "center", font: "head", max: 200 }),
        ),
        paper(col),
      ),
      back = sheet(rect(2.3, 1), paper(col), paper(C.white));
    const a = group(0, 0, 0.42, front),
      b = group(0, 0, -0.42, back);
    g.add(a, b);
    root.add(pressable(g, `go-${id}`));
    return { a, b };
  });
  return {
    root,
    back: C.mustard,
    mat: {
      color: C.white,
      size: 9.2,
      draw: (g, w) =>
        creases(g, w, "rgba(232,85,61,.55)", [
          [-4.6, -1.7, 4.6, -1.7],
          [-4.6, 0.55, 4.6, 0.55],
          [-4.6, 2.95, 4.6, 2.95],
          [-1.4, 0.55, -1.4, 4.6],
          [1.4, 0.55, 1.4, 4.6],
          [-4.6, -4.6, 0, -1.7],
          [4.6, -4.6, 0, -1.7],
          [0, -4.6, 0, -1.7],
        ]),
    },
    look: { az: -13, el: 27, y: 0.5 },
    update({ fold, run, t, still }) {
      word.pose(fold, (i) => {
        const u = clamp((run - i * 0.07) / 0.55);
        return Math.sin(u * Math.PI) * 0.65 + (still ? 0 : Math.max(0, Math.sin(t * 1.3 - i * 0.55)) * 0.03);
      });
      cards.forEach((c, i) => {
        const k = popped(fold, 0.45 + i * 0.12, 0.76 + i * 0.12);
        c.a.rotation.x = lerp(HALF, -0.4, k);
        c.b.rotation.x = lerp(-HALF, 0.4, k);
      });
    },
  };
}

/* ------------------------------------------------------------------- akin --- */
const CITIES = [
  { name: "Delhi", ground: C.vermilion, land: "#c63f29" },
  { name: "Mumbai", ground: C.leaf, land: "#2f7f52" },
  { name: "New York", ground: C.indigo, land: "#24357f" },
  { name: "Dubai", ground: C.mustard, land: "#d99817" },
] as const;

/** One cut-out landmark for each city, in up to three layers. */
function landmark(city: string): THREE.Group {
  const g = new THREE.Group(),
    w = paper(C.white),
    cream = paper("#f3e7cc"),
    b = paper("#e6d6b4");
  const layer = (pts: Pt[], z: number, m = w) => {
    const s = sheet(pts, m, b, 0.05);
    s.position.z = z;
    g.add(s);
  };
  if (city === "Delhi") {
    // India Gate: one tall arch under a stepped top
    layer(
      [
        [-0.5, 0],
        [-0.2, 0],
        [-0.2, 0.62],
        [-0.12, 0.78],
        [0, 0.84],
        [0.12, 0.78],
        [0.2, 0.62],
        [0.2, 0],
        [0.5, 0],
        [0.5, 1.02],
        [0.58, 1.02],
        [0.58, 1.14],
        [0.4, 1.14],
        [0.4, 1.28],
        [0.24, 1.28],
        [0.24, 1.38],
        [-0.24, 1.38],
        [-0.24, 1.28],
        [-0.4, 1.28],
        [-0.4, 1.14],
        [-0.58, 1.14],
        [-0.58, 1.02],
        [-0.5, 1.02],
      ],
      0.1,
    );
    layer(rect(0.92, 1), -0.08, cream);
  } else if (city === "Mumbai") {
    // the sea link: two pylons and their cables
    for (const x of [-0.3, 0.3])
      layer(
        [
          [x - 0.12, 0],
          [x - 0.05, 0],
          [x, 0.9],
          [x + 0.05, 0],
          [x + 0.12, 0],
          [x + 0.03, 1.35],
          [x - 0.03, 1.35],
        ],
        0.06,
      );
    for (const x of [-0.3, 0.3])
      for (const d of [-1, 1])
        for (let i = 1; i < 5; i++)
          layer(
            [
              [x, 1.26 - i * 0.14],
              [x + d * i * 0.085, 0.3],
              [x + d * i * 0.085 + 0.018, 0.3],
              [x + 0.018, 1.28 - i * 0.14],
            ],
            -0.02,
            cream,
          );
    layer(rect(1.36, 0.1, -0.68, 0.24), 0.1, cream);
  } else if (city === "New York") {
    layer(
      [
        [-0.44, 0],
        [0.44, 0],
        [0.44, 0.55],
        [0.32, 0.55],
        [0.32, 1.0],
        [0.2, 1.0],
        [0.2, 1.22],
        [0.09, 1.3],
        [0.03, 1.66],
        [-0.03, 1.66],
        [-0.09, 1.3],
        [-0.2, 1.22],
        [-0.2, 1.0],
        [-0.32, 1.0],
        [-0.32, 0.55],
        [-0.44, 0.55],
      ],
      0.08,
    );
    layer(
      [
        [-0.62, 0],
        [-0.28, 0],
        [-0.28, 0.8],
        [-0.62, 0.72],
      ],
      -0.08,
      cream,
    );
    layer(
      [
        [0.3, 0],
        [0.66, 0],
        [0.66, 0.92],
        [0.3, 0.84],
      ],
      -0.08,
      cream,
    );
  } else {
    layer(
      [
        [-0.3, 0],
        [0.3, 0],
        [0.3, 0.4],
        [0.2, 0.46],
        [0.2, 0.8],
        [0.11, 0.88],
        [0.11, 1.2],
        [0.045, 1.3],
        [0, 1.9],
        [-0.045, 1.3],
        [-0.05, 1.05],
        [-0.13, 0.98],
        [-0.13, 0.62],
        [-0.23, 0.55],
        [-0.23, 0.2],
        [-0.3, 0.14],
      ],
      0.08,
    );
    layer(
      [
        [0.3, 0],
        [0.62, 0],
        [0.62, 0.3],
        [0.5, 0.6],
        [0.36, 0.72],
        [0.3, 0.74],
      ],
      -0.08,
      cream,
    );
  }
  return g;
}

export function akin(): StopScene {
  const root = new THREE.Group(),
    W = 1.62,
    D = 2.5;
  const folds = CITIES.map((c, i) => {
    const ground = print(W, D, c.ground, (g, w, h) => {
      // streets
      g.strokeStyle = "rgba(255,250,240,.72)";
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(0, h * (0.34 + (i % 2) * 0.16));
      g.lineTo(w, h * (0.5 - (i % 2) * 0.16));
      g.moveTo(w * 0.3, 0);
      g.lineTo(w * 0.42, h);
      g.stroke();
      g.lineWidth = 4;
      g.beginPath();
      for (const y of [0.16, 0.68, 0.84]) {
        g.moveTo(0, h * y);
        g.lineTo(w, h * (y + (i % 2 ? 0.05 : -0.05)));
      }
      g.moveTo(w * 0.78, 0);
      g.lineTo(w * 0.7, h);
      g.stroke();
      g.fillStyle = c.land;
      g.fillRect(w * 0.5, h * 0.72, w * 0.16, h * 0.09);
      g.fillRect(w * 0.08, h * 0.72, w * 0.2, h * 0.08);
    });
    const leaf = sheet(
      [
        [0, -D / 2],
        [W, -D / 2],
        [W, D / 2],
        [0, D / 2],
      ],
      ground,
      paper(C.white),
      0.04,
    );
    leaf.rotation.x = -HALF;
    const hinge = group(0, 0, 0, leaf),
      art = landmark(c.name),
      spot = group(0, 0, 0, art);
    const label = tag(c.name, C.white, C.ink, true);
    (label.material as THREE.Material).depthTest = true; // the ticket passes in front of them
    root.add(hinge, spot, label);
    pressable(hinge, `city-${i}`);
    pressable(spot, `city-${i}`);
    return { hinge, spot, art, label };
  });
  const tickets = CITIES.map((c) => {
    const paint = print(2.5, 1.2, C.white, (g, w, h) => {
      g.fillStyle = c.ground;
      g.fillRect(0, 0, 70, h);
      write(g, "Ticket", 90, 48, 34, { font: "head" });
      write(g, c.name, 90, 98, 42, { color: c.land, max: 130 });
      g.strokeStyle = C.ink;
      g.setLineDash([5, 6]);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(w - 46, 8);
      g.lineTo(w - 46, h - 8);
      g.stroke();
      g.setLineDash([]);
      g.save();
      g.translate(38, h / 2);
      g.rotate(-HALF);
      write(g, "Akin", 0, 12, 36, {
        color: c.name === "Dubai" ? C.ink : C.white,
        align: "center",
        font: "head",
      });
      g.restore();
      g.fillStyle = C.ink;
      for (let y = 12, i = 0; y < h - 10; y += 7, i++) if ((i * 5) % 7 < 4) g.fillRect(w - 36, y, 25, 4);
    });
    const n = 0.13;
    const pts: Pt[] = [
      [-1.25, 0],
      [1.25, 0],
      [1.25, 0.6 - n],
      [1.25 - n, 0.6],
      [1.25, 0.6 + n],
      [1.25, 1.2],
      [-1.25, 1.2],
      [-1.25, 0.6 + n],
      [-1.25 + n, 0.6],
      [-1.25, 0.6 - n],
    ];
    const g = group(0, 0, 0, sheet(pts, paint, paper(c.ground), 0.04));
    g.visible = false;
    root.add(pressable(g, "ticket"));
    return g;
  });
  const told = tag("Ticket in the app", C.leaf, C.white);
  root.add(told);
  let city = 0,
    seen = 0;
  const mids = CITIES.map(() => new THREE.Vector3());
  return {
    root,
    back: "#bfe1ee",
    mat: {
      color: C.white,
      size: 7,
      draw: (g, w) => {
        creases(g, w, "rgba(49,69,159,.42)", [
          [-3.5, -1.75, 3.5, -1.75],
          [-3.5, 0.75, 3.5, 0.75],
          [-1.62, -3.5, -1.62, 2.9],
          [0, -3.5, 0, 2.9],
          [1.62, -3.5, 1.62, 2.9],
        ]);
      },
    },
    look: { az: 14, el: 36, y: 0.75 },
    steps: [0, 0.3, 0.7, 1.3, 2.1, 2.6],
    update({ fold, run, t, still, pick, picks }) {
      if (picks !== seen) {
        seen = picks;
        const m = /city-(\d)/.exec(pick);
        city = m ? +m[1] : (city + 1) % 4;
      }
      // the map opens: four leaves in a zigzag, hill and valley
      const a = 0.36 * popped(fold, 0, 0.7),
        w = Math.cos(a) * W;
      folds.forEach((f, i) => {
        const up = i % 2 === 0;
        f.hinge.position.set((i - 2) * w, (up ? 0 : Math.sin(a) * W) + 0.03, -0.5);
        f.hinge.rotation.z = up ? a : -a;
        const hop = i === city ? Math.sin(clamp((run - 0.35) / 0.45) * Math.PI) * 0.3 : 0;
        mids[i].set((i - 1.5) * w, Math.sin(a) * W * 0.5 + 0.05, -0.95);
        f.spot.position.copy(mids[i]);
        f.spot.position.y += hop;
        stand(f.art, popped(fold, 0.42 + i * 0.1, 0.72 + i * 0.09));
        f.label.position.set(mids[i].x, mids[i].y + 0.02, 0.2);
        f.label.userData.k = part(fold, 0.7, 1) * (i === city ? 1.08 : 0.9);
      });
      // the ticket folds up out of the city and lands in front
      const go = part(run, 0.75, 1.9);
      tickets.forEach((k, i) => {
        k.visible = i === city && fold > 0.55 && run > 0.7;
        if (!k.visible) return;
        const from = mids[i];
        k.position.set(
          lerp(from.x, 0.75, go),
          lerp(from.y, 0.06, go) + Math.sin(go * Math.PI) * 2.1,
          lerp(from.z, 2.15, go),
        );
        k.scale.setScalar(lerp(0.1, 1.08, spring((run - 0.7) / 0.8)) * smooth((fold - 0.55) / 0.35));
        k.rotation.set(
          -0.35 + (1 - go) * -0.8,
          (1 - go) * Math.PI * 2 + 0.2 + (still ? 0 : Math.sin(t * 0.9) * 0.05),
          0,
        );
      });
      told.position.set(1.9, 1.3, 2.1);
      told.userData.k = popped(run, 2.1, 2.5) * part(fold, 0.8, 1);
    },
  };
}

/* ---------------------------------------------------------------- tradyon --- */
/** A square tube with pleats all the way up: pulled out it is a bar, let go it is a flat stack. */
function bellows(w: number, color: string, shade: string, pleats: number): THREE.Mesh {
  const pos: number[] = [],
    half = w / 2,
    inn = half * 0.78;
  const ring = (r: number, y: number) => [
    [-r, y, r],
    [r, y, r],
    [r, y, -r],
    [-r, y, -r],
  ];
  const quad = (a: number[], b: number[], c: number[], d: number[]) =>
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const groups: number[] = [];
  for (let i = 0; i < pleats * 2; i++) {
    const lo = ring(i % 2 ? inn : half, i / (pleats * 2)),
      hi = ring(i % 2 ? half : inn, (i + 1) / (pleats * 2));
    groups.push(pos.length / 3);
    for (let s = 0; s < 4; s++) quad(lo[s], lo[(s + 1) % 4], hi[(s + 1) % 4], hi[s]);
  }
  const g = new THREE.BufferGeometry(),
    top = ring(half, 1);
  const cap = pos.length / 3;
  quad(top[0], top[1], top[2], top[3]);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute(
    "uv",
    new THREE.Float32BufferAttribute(
      pos.flatMap((_, i) => (i % 3 === 2 ? [] : [pos[i] * 0.6])),
      2,
    ),
  );
  g.computeVertexNormals();
  groups.forEach((s, i) => g.addGroup(s, 24, i % 2));
  g.addGroup(cap, 6, 0);
  const m = new THREE.Mesh(g, [paper(color), paper(shade)]);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function tradyon(): StopScene {
  const root = new THREE.Group();
  // the chat bubble is a folded card: the front leaf comes down and becomes the floor of the chart
  const outline: Pt[] = roundRect(5, 2.7, 0.32, -2.5, 0);
  outline.push([-2.5, 1.15], [-3.05, 0.42], [-2.5, 0.62]); // the tail of the bubble
  const inside = print(5.55, 2.7, "#fff7ea", (g, w, h) => {
    write(g, "A question about global trade", 84, 33, 22, { color: "#2f7f52" });
    g.strokeStyle = "rgba(32,38,79,.22)";
    g.lineWidth = 2.5;
    for (let i = 1; i < 6; i++) {
      g.beginPath();
      g.moveTo(90, (h * i) / 6);
      g.lineTo(w - 36, (h * i) / 6);
      g.stroke();
    }
  });
  const back = sheet(outline, inside, paper(C.leaf), 0.05),
    backLeaf = group(0, 0.04, -0.7, back);
  const cover = print(5.55, 2.7, C.leaf, (g, w) => {
    write(g, "A question about", w / 2 + 27, 112, 56, { color: C.white, align: "center", font: "head" });
    write(g, "global trade", w / 2 + 27, 186, 56, { color: C.white, align: "center", font: "head" });
  });
  const front = sheet(outline, cover, paper("#fff7ea"), 0.05),
    frontLeaf = group(0, 0.06, -0.62, front);
  root.add(pressable(backLeaf, "ask"), pressable(frontLeaf, "ask"));
  const heights = [0.9, 1.45, 1.15, 1.9, 2.35],
    looks = [
      [C.vermilion, "#c23e29"],
      [C.mustard, "#d0921a"],
      [C.indigo, "#22327a"],
      [C.pink, "#d98376"],
      [C.vermilion, "#c23e29"],
    ];
  const bars = heights.map((h, i) => {
    const b = bellows(0.62, looks[i][0], looks[i][1], 5 + i);
    b.position.set(-1.84 + i * 0.92, 0.1, 0.25);
    root.add(pressable(b, "ask"));
    return b;
  });
  // the workflow: a question slip travels Dify, BigQuery, answer
  const stops = [
    { name: "Dify workflow", x: -2.55 },
    { name: "BigQuery", x: 0 },
    { name: "Answer", x: 2.55 },
  ].map((s, i) => {
    const h = 0.95,
      g = group(s.x, 0.04, 2.95);
    const icon = print(1.5, h, [C.vermilion, C.indigo, C.mustard][i], (c, w, hh) => {
      c.strokeStyle = c.fillStyle = i === 2 ? C.ink : C.white;
      c.lineWidth = 4;
      if (i === 0) {
        for (const [x, y] of [
          [32, 48],
          [75, 24],
          [75, 72],
          [118, 48],
        ])
          c.fillRect(x - 14, y - 10, 28, 20);
        c.beginPath();
        c.moveTo(32, 48);
        c.lineTo(75, 24);
        c.lineTo(118, 48);
        c.lineTo(75, 72);
        c.closePath();
        c.stroke();
      } else if (i === 1)
        for (let r = 0; r < 4; r++)
          for (let q = 0; q < 5; q++) c.strokeRect(20 + q * 22, 14 + r * 17, 22, 17);
      else for (let r = 0; r < 3; r++) c.fillRect(22, 24 + r * 20, r === 2 ? 58 : w - 44, 8);
      void hh;
    });
    const a = group(0, 0, 0.26, sheet(rect(1.5, h), icon, paper(C.white))),
      b = group(0, 0, -0.26, sheet(rect(1.5, h), paper(C.white), paper(C.white)));
    g.add(a, b);
    const label = tag(s.name);
    root.add(g, label);
    return { g, a, b, label, x: s.x };
  });
  const slip = group(
    0,
    0,
    0,
    sheet(roundRect(0.62, 0.42, 0.08, -0.31, 0), paper(C.white), paper(C.leaf), 0.05),
  );
  root.add(slip);
  return {
    root,
    back: "#f7c6bb",
    mat: {
      color: "#fff3e2",
      size: 8,
      draw: (g, w, h) => {
        g.strokeStyle = C.vermilion;
        g.lineWidth = 5;
        g.setLineDash([16, 10]);
        g.beginPath();
        g.moveTo(w * 0.12, h * 0.87);
        g.lineTo(w * 0.88, h * 0.87);
        g.stroke();
        g.setLineDash([]);
      },
    },
    look: { az: -17, el: 27, y: 1.2 },
    steps: [0, 0.8, 1.6, 2.3, 2.8],
    update({ fold, run, t, still }) {
      const open = part(run, 2.4, 3.1);
      stand(backLeaf, popped(fold, 0.05, 0.6), -0.12);
      frontLeaf.visible = fold > 0.002;
      frontLeaf.rotation.x = lerp(-HALF, lerp(-0.08, HALF, open), popped(fold, 0.05, 0.6));
      bars.forEach((b, i) => {
        const up = spring((run - 2.75 - i * 0.12) / 0.7) * part(fold, 0.5, 1);
        b.visible = open > 0.5 && fold > 0.2;
        b.scale.y = Math.max(0.03, heights[i] * up * (1 + (still ? 0 : Math.sin(t * 1.4 + i) * 0.012)));
      });
      stops.forEach((s, i) => {
        const k = popped(fold, 0.4 + i * 0.12, 0.7 + i * 0.12),
          hit = Math.sin(clamp((run - 0.75 - i * 0.75) / 0.4) * Math.PI);
        s.a.rotation.x = lerp(HALF, -0.27, k);
        s.b.rotation.x = lerp(-HALF, 0.27, k);
        s.g.position.y = 0.04 + hit * 0.25;
        s.label.position.set(s.x, 1 + hit * 0.25, 2.95);
        s.label.userData.k = part(fold, 0.75, 1);
      });
      // three hops, then into the bubble
      const hop = clamp(run / 0.75, 0, 3.4),
        n = Math.floor(hop),
        f = ease(hop - n),
        xs = [-3.6, -2.55, 0, 2.55, 1.6];
      slip.visible = run < 2.55 && fold > 0.7;
      slip.position.set(
        lerp(xs[n], xs[Math.min(4, n + 1)], f),
        1.1 + Math.sin(f * Math.PI) * 0.7,
        lerp(2.95, 1, n === 3 ? f : 0),
      );
      slip.rotation.y = f * Math.PI;
    },
  };
}

/* ----------------------------------------------------------------- delivo --- */
export function delivo(): StopScene {
  const root = new THREE.Group();
  const kraft = paper(C.kraft),
    inner = paper("#e9cda3"),
    A = 1.55,
    H = 1.15;
  const box = new THREE.Group();
  const face = (w: number, h: number, stamp = false) =>
    sheet(
      rect(w, h),
      stamp
        ? print(w, h, C.kraft, (g) => {
            g.fillStyle = C.white;
            g.fillRect(22, 26, 92, 62);
            write(g, "Delivo", 32, 52, 24, { font: "head" });
            g.fillStyle = C.ink;
            for (let i = 0; i < 16; i++) if ((i * 5) % 7 < 4) g.fillRect(32 + i * 4.6, 60, 3, 20);
          })
        : kraft,
      inner,
      0.04,
    );
  const floor = sheet(rect(A, A, -A / 2, -A / 2), kraft, inner, 0.04);
  floor.rotation.x = -HALF;
  box.add(floor);
  const walls = [0, 1, 2, 3].map((i) => {
    const turn = group(0, 0, 0),
      hinge = group(0, 0, A / 2),
      w = face(A, H, i === 0),
      lid = group(0, H, 0, sheet(rect(A, A / 2 - 0.015), kraft, inner, 0.04));
    turn.rotation.y = i * HALF;
    hinge.add(w, lid);
    turn.add(hinge);
    box.add(turn);
    return { hinge, lid };
  });
  const tape = sheet(rect(0.3, A + 0.02, -0.15, -A / 2), paper(C.vermilion), paper(C.vermilion), 0.03);
  tape.rotation.x = -HALF;
  tape.position.y = H + 0.045;
  box.add(tape);
  root.add(pressable(box, "ship"));

  // two carriers with an open bed
  const vans = (
    [
      ["Bluedart", C.indigo, C.white, 1.85],
      ["Bombino Exp", C.vermilion, C.white, -2.1],
    ] as const
  ).map(([name, col, ink, z]) => {
    const g = new THREE.Group(),
      body = new THREE.Group(),
      c = paper(col),
      w = paper(C.white);
    const side = (zz: number) => {
      const label =
        zz > 0 &&
        print(2, 0.5, col, (x, ww) =>
          write(x, name, ww / 2, 31, 30, { color: ink, align: "center", max: 180 }),
        );
      const s = sheet(rect(2, 0.5, -1.35, 0), label || c, c, 0.04);
      s.position.set(0, 0.24, zz);
      return s;
    };
    const bed = prism(rect(2, 0.1, -1.35, 0.24), 1.2, c, c),
      tail = sheet(rect(1.2, 0.5), c, c, 0.04);
    tail.position.set(-1.35, 0.24, 0);
    tail.rotation.y = HALF;
    const cab = prism(
      [
        [0.68, 0.24],
        [1.6, 0.24],
        [1.6, 0.78],
        [1.32, 1.36],
        [0.68, 1.36],
      ],
      1.2,
      c,
      c,
    );
    const glass = sheet(
      [
        [0, 0],
        [0.62, 0],
        [0.42, 0.42],
        [0, 0.42],
      ],
      w,
      w,
      0.02,
    );
    glass.position.set(0.82, 0.82, 0.615);
    body.add(side(0.6), side(-0.6), bed, tail, cab, glass);
    const wheels = [-0.95, 1.05].flatMap((x) =>
      [-0.6, 0.6].map((zz) => {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.09, 8), [
          paper(C.ink),
          paper("#e9e0cc"),
          paper("#e9e0cc"),
        ]);
        d.rotation.x = HALF;
        d.position.set(x, 0.25, zz * 1.08);
        d.castShadow = true;
        return d;
      }),
    );
    g.add(body, ...wheels);
    g.position.z = z;
    root.add(pressable(g, name === "Bluedart" ? "van-0" : "van-1"));
    return { g, wheels, z };
  });
  // the board that people without technical help read
  const rows = ["Packed", "Handed over", "On the way"];
  const board = group(2.75, 0.03, -0.1);
  board.add(
    sheet(
      rect(2.5, 2.1),
      print(2.5, 2.1, C.white, (g, w) => {
        g.fillStyle = C.ink;
        g.fillRect(0, 0, w, 48);
        write(g, "Shipments", 18, 35, 30, { color: C.white, font: "head" });
        rows.forEach((r, i) => write(g, r, 62, 92 + i * 46, 27));
        g.strokeStyle = C.ink;
        g.lineWidth = 3;
        rows.forEach((_, i) => g.strokeRect(18, 68 + i * 46, 30, 30));
      }),
      paper(C.ink),
      0.06,
    ),
  );
  const ticks = rows.map((_, i) => {
    const m = sheet(
      [
        [0, 0.1],
        [0.1, 0],
        [0.32, 0.27],
        [0.24, 0.33],
        [0.1, 0.15],
        [0.05, 0.17],
      ],
      paper(C.leaf),
      paper(C.leaf),
      0.04,
    );
    m.position.set(-1.05, 2.1 - 0.98 - i * 0.46, 0.07);
    board.add(m);
    return m;
  });
  const boardTurn = group(0, 0, 0, board);
  root.add(boardTurn);
  board.rotation.order = "YXZ";
  board.rotation.y = -0.5;
  const labels = {
    order: tag("Order"),
    comply: tag("Compliance: cleared", C.leaf, C.white),
    carrier: tag("Carrier"),
    dash: tag("Dashboard"),
  };
  root.add(...Object.values(labels));
  let pickVan = 0,
    seen = 0;
  const HOME = new THREE.Vector3(-1.5, 0.05, 0);
  return {
    root,
    back: "#fbe3a1",
    mat: {
      color: C.vermilion,
      size: 7.8,
      draw: (g, w, h) => {
        g.fillStyle = "rgba(255,250,240,.9)";
        for (const y of [0.235, 0.735])
          for (let x = 0.06; x < 0.96; x += 0.085) g.fillRect(w * x, h * y, w * 0.045, 9);
        g.strokeStyle = "rgba(255,250,240,.75)";
        g.lineWidth = 3;
        g.setLineDash([12, 8]);
        const s = 155,
          x0 = w / 2 - 150 - s / 2,
          y0 = h / 2 - s / 2;
        g.strokeRect(x0, y0 - 115, s, s + 230);
        g.strokeRect(x0 - 115, y0, s + 230, s);
        g.setLineDash([]);
      },
    },
    look: { az: 24, el: 33, y: 0.75, moments: [1.2, 2.2] },
    steps: [0, 1.6, 1.15, 2.5, 3.3],
    update({ fold, run, t, still, pick, picks }) {
      if (picks !== seen) {
        seen = picks;
        const m = /van-(\d)/.exec(pick);
        pickVan = m ? +m[1] : (pickVan + 1) % 2;
      }
      const van = vans[pickVan];
      // sheet, box, tape
      const again = run < 0.25 ? 1 - run / 0.25 : 0;
      const k = Math.min(1, fold * 1.15) * Math.max(again, 1);
      walls.forEach((w, i) => {
        const up = popped(Math.min(k, run / 0.95 + 0.0001), (i % 2) * 0.08, 0.45 + (i % 2) * 0.1),
          shut = popped(Math.min(k, run / 0.95 + 0.0001), 0.5 + (i % 2 ? 0 : 0.18), 0.8 + (i % 2 ? 0 : 0.2));
        w.hinge.rotation.x = lerp(HALF, 0, up);
        w.lid.rotation.x = -HALF * shut;
        w.lid.position.y = H - (i % 2 ? 0.02 : 0);
      });
      tape.visible = run > 0.95 && fold > 0.85;
      tape.scale.y = part(run, 0.95, 1.2) || 0.001;
      // hop onto the bed, then out for delivery
      const hop = part(run, 1.6, 2.15),
        drive = part(run, 2.3, 3.4);
      vans.forEach((v, i) => {
        const mine = i === pickVan,
          x = mine ? lerp(-1.5, 0.9, drive) : -1.5 + (i ? 2.6 : 2.4) * 0,
          up = popped(fold, 0.35 + i * 0.12, 0.75 + i * 0.12);
        v.g.position.x = x + (mine && !still && run < 3.4 && run > 2.2 ? Math.sin(t * 40) * 0.008 : 0);
        v.g.scale.set(1, Math.max(0.004, up), 1);
        v.g.visible = up > 0.01;
        for (const w of v.wheels) w.rotation.y = -(x + 1.5) / 0.25;
      });
      const vx = lerp(-1.5, 0.9, drive) - 0.36;
      box.position.set(
        lerp(HOME.x, vx, hop),
        lerp(HOME.y, 0.36, hop) + Math.sin(hop * Math.PI) * 1.5,
        lerp(HOME.z, van.z, hop),
      );
      box.scale.setScalar(lerp(1, 0.68, hop));
      box.rotation.y = hop * Math.PI * (pickVan ? -1 : 1) * 2;
      stand(board, popped(fold, 0.4, 0.85), -0.06);
      ticks.forEach((m, i) => m.scale.setScalar(Math.max(0.001, spring((run - [1.2, 2.2, 3.2][i]) / 0.4))));
      const on = part(fold, 0.75, 1);
      labels.order.position.set(box.position.x, box.position.y + H * box.scale.x + 0.15, box.position.z);
      labels.order.userData.k = on * (run < 1.15 || run > 1.7 ? 1 : 0);
      labels.comply.position.set(HOME.x, 1.5, 0);
      labels.comply.userData.k = on * popped(run, 1.1, 1.3) * (1 - part(run, 2.6, 2.8));
      labels.carrier.position.set(vans[1 - pickVan].g.position.x + 1.1, 1.42, vans[1 - pickVan].z);
      labels.carrier.userData.k = on;
      labels.dash.position.set(2.75, 2.5, -0.1);
      labels.dash.userData.k = on;
    },
  };
}
