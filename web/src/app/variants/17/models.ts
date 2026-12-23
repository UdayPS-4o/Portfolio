import { SKILLS } from "../_shared/content";
/* Every model is a list of bricks. One stud = 1 unit; y counts in brick heights. */
export type Col = "r" | "y" | "b" | "g" | "w" | "l" | "d" | "c" | "t";
export type Brick = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  c: Col;
  g?: string;
  flat?: boolean;
};
export type Move = {
  p?: [number, number, number];
  ax?: "x" | "y" | "z";
  a?: number;
  s?: [number, number, number];
  /** each press adds a turn */ spin?: boolean;
  /** turn round the brick's own middle */ self?: boolean;
};
export type Model = {
  bricks: Brick[];
  moves: Record<string, Move>;
  base: [number, number, Col];
  /** camera */ az: number;
  el: number;
  w: number;
  h: number;
  y: number;
};
export const HEX: Record<Col, string> = {
  r: "#d01012",
  y: "#ffcf00",
  b: "#0b5fb0",
  g: "#2a9d4a",
  w: "#f6f7f5",
  l: "#b4bec5",
  d: "#38424a",
  c: "#7cc0e4",
  t: "#d59a68",
};

/* the name in chunky letters, strokes two studs wide */
const GLYPH: Record<string, string[]> = {
  U: ["XX..XX", "XX..XX", "XX..XX", "XX..XX", "XX..XX", "XXXXXX", ".XXXX."],
  D: ["XXXXX.", "XXXXXX", "XX..XX", "XX..XX", "XX..XX", "XXXXXX", "XXXXX."],
  A: [".XXXX.", "XXXXXX", "XX..XX", "XX..XX", "XXXXXX", "XX..XX", "XX..XX"],
  Y: ["XX..XX", "XX..XX", "XX..XX", "XXXXXX", ".XXXX.", "..XX..", "..XX.."],
};
const kit = () => {
  const bricks: Brick[] = [];
  const b = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: Col,
    g?: string,
    flat?: boolean,
  ) => {
    bricks.push({ x, y, z, w, h, d, c, g, flat });
  };
  /** a wall course cut into real bricks with staggered joints */
  const row = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    c: Col,
    off = 0,
    len = 4,
    h = 1,
    g?: string,
  ) => {
    let a = 0,
      first = off % len || len;
    while (a < w - 0.01) {
      const n = Math.min(first, w - a);
      b(x + a, y, z, n, h, d, c, g);
      a += n;
      first = len;
    }
  };
  const wall = (x: number, y: number, z: number, w: number, h: number, d: number, c: Col, len = 4) => {
    for (let k = 0; k < h; k++) row(x, y + k, z, w, d, c, k % 2 ? 2 : 0, len);
  };
  const tree = (x: number, z: number) => {
    b(x, 0, z, 1, 1.5, 1, "t");
    b(x - 1, 1.5, z - 1, 3, 1, 3, "g");
    b(x - 0.5, 2.5, z - 0.5, 2, 1, 2, "g");
    b(x, 3.5, z, 1, 0.6, 1, "g");
  };
  /** a tiny block person; `up` lifts both arms */
  const fig = (x: number, y: number, z: number, c: Col, up = false) => {
    b(x, y, z, 0.9, 0.55, 0.6, "d", undefined, true);
    b(x - 0.05, y + 0.55, z - 0.05, 1, 0.8, 0.7, c, undefined, true);
    b(x + 0.1, y + 1.35, z, 0.7, 0.55, 0.6, "t", undefined, true);
    b(x + 0.05, y + 1.9, z - 0.05, 0.8, 0.22, 0.7, "d", undefined, true);
    for (const a of [-0.32, 0.98])
      b(x + a, y + (up ? 1.05 : 0.6), z + 0.1, 0.26, up ? 0.95 : 0.7, 0.4, c, undefined, true);
  };
  return { bricks, b, row, wall, tree, fig };
};

function name(): Model {
  const { bricks, b, fig, tree } = kit();
  const cols: Col[] = ["r", "y", "b", "g"];
  [..."UDAY"].forEach((ch, i) =>
    GLYPH[ch].forEach((line, r) => {
      for (const run of line.matchAll(/X+/g)) {
        const n = run[0].length,
          x = -13.5 + i * 7 + run.index!,
          // long courses are laid in two bricks, with the joints staggered
          cut = n < 5 ? n : r % 2 ? 2 : n - 2;
        b(x, 6 - r, -2, cut, 1, 2, cols[i]);
        if (cut < n) b(x + cut, 6 - r, -2, n - cut, 1, 2, cols[i]);
      }
    }),
  );
  // the building crew, and a small truck that brings the next bricks; both keep clear of the feet of the U and the D
  fig(-2.9, 7.02, -1.3, "r", true);
  fig(8, 7.02, -1.3, "y", true);
  fig(11.6, 0, 2.2, "b", true);
  b(11, 2.1, 1.5, 2, 1, 2, "r");
  fig(-6.9, 0, 2.4, "g");
  for (const x of [2.2, 6.6]) for (const z of [1.3, 3.9]) b(x, 0, z, 1.2, 0.9, 0.5, "d", undefined, true);
  b(1.5, 0.55, 1.8, 7.4, 0.45, 2.2, "l");
  b(1.5, 1, 1.8, 1.8, 1.7, 2.2, "r");
  b(1.42, 1.7, 2.1, 0.1, 0.8, 1.6, "c", undefined, true);
  b(3.5, 1, 1.8, 1.8, 1, 1, "y");
  b(3.5, 1, 2.9, 1.8, 1, 1, "g");
  b(5.5, 1, 1.8, 3.4, 1, 2.1, "w");
  b(4.2, 2, 2.2, 2, 1, 1.4, "b");
  b(-12, 0, 2.8, 2, 0.34, 2, "y");
  b(-9.4, 0, 3.4, 1, 1, 1, "w");
  b(-5.2, 0, 3, 4, 0.34, 1, "r");
  tree(13, -4);
  return { bricks, moves: {}, base: [30, 11, "w"], az: -0.24, el: 0.2, w: 28.5, h: 12.5, y: 3.7 };
}
function person(): Model {
  const { bricks, b, tree } = kit();
  // chair
  b(-3, 0, -5, 1, 2, 1, "d");
  b(2, 0, -5, 1, 2, 1, "d");
  b(-3, 2, -5, 6, 0.4, 4, "d");
  b(-3, 2.4, -5, 6, 3.4, 1, "r");
  // the block person: wide jumper, square head, side parting
  b(-2, 2.4, -3.6, 4, 1, 2.4, "g");
  b(-2, 3.4, -3.6, 4, 1, 2.4, "y");
  b(-2, 4.4, -3.6, 4, 1, 2.4, "g");
  b(-0.5, 5.4, -3, 1, 0.3, 1, "t");
  b(-1.7, 5.7, -3.9, 3.4, 2.2, 3, "t", undefined, true);
  b(-1.9, 7.9, -4.1, 3.8, 0.7, 3.5, "d");
  b(-1.9, 6.4, -4.2, 3.8, 1.5, 0.6, "d", undefined, true);
  b(-1.9, 7.3, -0.95, 2.2, 0.6, 0.4, "d", undefined, true);
  for (const x of [-1.05, 0.55]) b(x, 6.65, -0.92, 0.5, 0.42, 0.16, "d", undefined, true);
  b(-0.55, 6.02, -0.92, 1.1, 0.17, 0.14, "r", undefined, true);
  b(-0.72, 6.16, -0.92, 0.2, 0.2, 0.14, "r", undefined, true);
  b(0.52, 6.16, -0.92, 0.2, 0.2, 0.14, "r", undefined, true);
  b(-3.1, 4.3, -3.2, 1.1, 1.1, 1.6, "g");
  b(-3.1, 3.6, -2.2, 1.1, 0.7, 2.9, "g", undefined, true);
  b(-3, 3.5, 0.5, 0.9, 0.8, 0.9, "t", undefined, true);
  b(2, 4.2, -3.2, 1.1, 3, 1.4, "g", "a");
  b(2.05, 7.2, -3.1, 1, 0.9, 1.2, "t", "a", true);
  // desk
  for (const x of [-7, 6]) for (const y of [0, 1, 2]) b(x, y, 0, 1, 1, 4, y === 1 ? "l" : "w");
  b(-7.5, 3, -0.5, 7.5, 0.4, 5, "r");
  b(0, 3, -0.5, 7.5, 0.4, 5, "r");
  b(-2, 3.4, 1.6, 4, 0.2, 2, "l", undefined, true);
  b(-2, 3.6, 3.2, 4, 1.9, 0.3, "b", undefined, true);
  b(-0.4, 4.3, 3.45, 0.8, 0.6, 0.15, "y", undefined, true);
  b(-5.5, 3.4, 1.5, 1.2, 0.9, 1.2, "y"); // mug
  b(5, 3.4, 1, 2, 0.35, 2, "d");
  b(5.6, 3.7, 1.6, 0.8, 2.4, 0.8, "l");
  b(4.4, 6, 1, 2.6, 0.9, 2, "y", "b"); // lamp
  b(-6.8, 3.4, 0, 2, 0.35, 3, "b");
  b(-6.8, 3.75, 0, 2, 0.35, 2.6, "g");
  b(-6.8, 4.1, 0, 2, 0.35, 3, "y");
  tree(-7, -4);
  b(6, 0, -5, 2, 1, 2, "b");
  b(6, 1, -5, 2, 1, 2, "w");
  return {
    bricks,
    moves: { a: { p: [2.5, 5.2, -2.6], ax: "z", a: -0.75 }, b: { s: [0, -0.5, 0] } },
    base: [20, 14, "c"],
    az: 0.38,
    el: 0.24,
    w: 19.5,
    h: 13.5,
    y: 3.9,
  };
}
function ship(): Model {
  const { bricks, b, row, fig } = kit();
  for (let k = 0; k < 3; k++) {
    const e = k * 1;
    row(-10, k, -3, 17 + e, 6, k === 0 ? "d" : "r", k % 2 ? 2 : 0, 4);
    b(7 + e, k, -2, 2, 1, 4, k === 0 ? "d" : "r");
    b(9 + e, k, -1, 1 + (k === 2 ? 1 : 0), 1, 2, k === 0 ? "d" : "r");
  }
  row(-10, 3, -3, 19, 6, "w", 1, 4, 0.34);
  b(9, 3, -2, 2, 0.34, 4, "w");
  b(9, 3.34, -1, 2, 1, 2, "w");
  // bridge
  for (let k = 0; k < 4; k++) {
    if (k === 2) {
      b(-10, 3.34 + k, -3, 4, 1, 6, "c");
    } else {
      b(-10, 3.34 + k, -3, 4, 1, 3, "w");
      b(-10, 3.34 + k, 0, 4, 1, 3, "w");
    }
  }
  b(-10.5, 7.34, -3.5, 5, 0.34, 7, "r");
  b(-9.5, 7.68, -1, 2, 2, 2, "y");
  b(-9.5, 9.68, -1, 2, 0.5, 2, "d");
  b(-7, 7.68, 1.5, 0.5, 2.4, 0.5, "l");
  // containers
  const cs: Col[] = ["b", "y", "g", "r", "w", "b", "g", "y", "l"];
  let n = 0;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < (i === 1 ? 3 : 2 + ((i + j) % 2)); k++)
        b(
          -5 + i * 4.4,
          3.34 + k * 1.3,
          -3 + j * 2,
          4.2,
          1.3,
          1.95,
          cs[(n++ * 4 + k) % 9],
          k >= 2 ? "a" : undefined,
        );
  fig(-8.4, 7.68, 1.6, "y", true);
  fig(9.3, 4.34, -0.4, "g", true);
  for (const [x, z] of [
    [-12, 4],
    [10, 4.5],
    [4, 5],
    [-4, 5.2],
    [11, -5],
    [-12, -5],
  ] as const) {
    b(x, 0, z, 3, 0.34, 1, "w");
    b(x + 1, 0.34, z, 1, 0.34, 1, "w");
  }
  return {
    bricks,
    moves: { a: { s: [0, 2.6, 0] } },
    base: [28, 14, "b"],
    az: -0.42,
    el: 0.32,
    w: 25,
    h: 13,
    y: 4.6,
  };
}
function robot(): Model {
  const { bricks, b, wall } = kit();
  for (const x of [-9, -6]) {
    b(x, 0, 0, 2, 0.6, 3, "d");
    b(x, 0.6, 0, 2, 1, 2, "l");
    b(x, 1.6, 0, 2, 1, 2, "l");
  }
  b(-9.5, 2.6, -0.5, 6, 0.4, 3, "d");
  for (const [y, c] of [
    [3, "b"],
    [4, "w"],
    [5, "b"],
  ] as [number, Col][]) {
    b(-9.5, y, -0.5, 3, 1, 3, c);
    b(-6.5, y, -0.5, 3, 1, 3, c);
  }
  b(-7.5, 3.6, 2.45, 2, 1.6, 0.4, "y", undefined, true);
  b(-7, 6, 0, 1, 0.5, 2, "l");
  b(-9, 6.5, -1, 5, 1, 4, "l", "h");
  b(-9, 7.5, -1, 5, 1.2, 4, "l", "h");
  b(-9, 8.7, -1, 5, 0.4, 4, "b", "h");
  b(-8.4, 7.2, 2.9, 1.3, 0.9, 0.3, "y", "h", true);
  b(-6, 7.2, 2.9, 1.3, 0.9, 0.3, "y", "h", true);
  b(-7.6, 6.65, 2.9, 2.2, 0.25, 0.2, "d", "h", true);
  b(-6.8, 9.1, 0.5, 0.6, 1.4, 0.6, "d", "h");
  b(-7, 10.5, 0.3, 1, 0.8, 1, "r", "h");
  b(-11, 3, 0, 1.4, 3, 2, "r");
  b(-11, 2.2, 0.1, 1.4, 0.8, 1.8, "d");
  b(-3.4, 5, 0.2, 3.6, 0.9, 1.6, "r", "b");
  b(0.2, 5.05, 0.4, 1, 0.8, 1.2, "y", "b");
  // the chart
  wall(1.6, 0.4, -4, 11, 9, 1, "w");
  b(1.2, 0, -4.4, 11.8, 0.4, 5.4, "l");
  b(1.2, 9.4, -4.2, 11.8, 0.4, 1.4, "d");
  const cs: Col[] = ["b", "r", "y", "g", "b"];
  [2, 3, 3, 5, 6].forEach((h, i) => {
    for (let k = 0; k < h; k++)
      b(2.4 + i * 2.05, 0.4 + k, -2.6, 1.7, 1, 1.7, cs[i], k === h - 1 ? "a" : undefined);
  });
  return {
    bricks,
    moves: {
      a: { s: [0, 1.7, 0] },
      b: { p: [-3.4, 5.4, 1], ax: "z", a: 0.6 },
      h: { p: [-6.5, 7, 1], ax: "y", a: 0.6 },
    },
    base: [28, 12, "y"],
    az: -0.2,
    el: 0.2,
    w: 25,
    h: 13.5,
    y: 5.2,
  };
}
function town(): Model {
  const { bricks, b, tree, fig } = kit();
  const moves: Record<string, Move> = {};
  const house = (x: number, z: number, c: Col, roof: Col, h: number, i: number) => {
    for (let k = 0; k < h; k++) {
      b(x, k, z, 5, 1, 1, c);
      b(x, k, z + 1, 1, 1, 3, c);
      b(x + 4, k, z + 1, 1, 1, 3, c);
      if (k > 1) {
        if (k % 2 === 0) {
          b(x + 1, k, z + 3, 1, 1, 1, c);
          b(x + 2, k, z + 3.2, 1, 1, 0.6, "c");
          b(x + 3, k, z + 3, 1, 1, 1, c);
        } else b(x + 1, k, z + 3, 3, 1, 1, c);
      } else b(x + 2.6, k, z + 3, 1.4, 1, 1, c);
    }
    b(x + 1, 0, z + 3.55, 1.6, 2, 0.4, "w", `d${i}`, true);
    moves[`d${i}`] = { p: [x + 1, 0, z + 3.7], ax: "y", a: -1.7 };
    if (i % 2) {
      b(x - 0.4, h, z - 0.4, 5.8, 0.5, 4.9, roof);
      b(x + 0.6, h + 0.5, z + 0.6, 3.8, 0.8, 2.9, roof);
      b(x + 1.6, h + 1.3, z + 1.1, 1.8, 0.8, 1.9, roof);
    } else {
      b(x - 0.3, h, z - 0.3, 5.6, 0.5, 4.7, roof);
      b(x + 1, h + 0.5, z + 1, 1, 1.4, 1, "l");
    }
  };
  house(-10.5, -8, "r", "d", 4, 0);
  house(-3, -8, "y", "r", 6, 1);
  house(4.8, -8, "b", "w", 7, 2);
  house(-10.5, 1, "w", "b", 3, 3);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 4; j++)
      b(-3.5 + i * 2, 0, -2.5 + j * 2, 2, 0.2, 2, (i + j) % 2 ? "w" : "l", undefined, true);
  b(-0.5, 0.2, -0.5, 4, 0.8, 4, "l");
  b(0, 1, 0, 3, 0.25, 3, "c");
  b(1, 1.25, 1, 1, 1.6, 1, "w");
  b(0.7, 2.85, 0.7, 1.6, 0.3, 1.6, "c");
  tree(10, 2);
  tree(10, 6);
  tree(-3, 7);
  tree(4, 7);
  for (const [x, z, c] of [
    [-2.5, 3.2, "r"],
    [5, 3.6, "y"],
    [6.6, -1, "g"],
    [-3, -1.5, "b"],
    [5.8, 4.4, "b"],
  ] as [number, number, Col][]) {
    fig(x, 0.2, z, c, c === "b");
  }
  return { bricks, moves, base: [26, 20, "g"], az: 0.5, el: 0.46, w: 25, h: 15, y: 2.6 };
}
function computer(): Model {
  const { bricks, b, row } = kit();
  row(-11, 0, -4, 11, 6, "l", 0, 4);
  b(-11, 1, -4, 11, 0.8, 6, "w");
  b(-4.4, 0.3, 1.9, 3.4, 0.5, 0.3, "d", undefined, true);
  b(-3.9, 0.35, 2, 2.4, 0.3, 1.2, "r", "f", true);
  b(-8, 1.8, -3, 5, 0.4, 4, "d");
  for (let k = 0; k < 6; k++) {
    b(-10.5, 2.2 + k, -3.5, 1, 1, 5, "w");
    b(-1.5, 2.2 + k, -3.5, 1, 1, 5, "w");
    if (k === 0 || k === 5) row(-9.5, 2.2 + k, -3.5, 8, 5, "w", k ? 2 : 0);
  }
  b(-9.5, 3.2, -3.5, 8, 4, 4.4, "b", undefined, true);
  [
    [5, "w"],
    [3, "y"],
    [6, "w"],
    [2, "g"],
  ].forEach(([w, c], i) => b(-9, 6.4 - i * 0.85, 0.8, w as number, 0.42, 0.22, c as Col, undefined, true));
  b(-10.5, 0, 3.4, 9, 0.5, 3, "l");
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 2; j++)
      b(-10 + i, 0.5, 3.7 + j * 1.2, 0.85, 0.35, 0.95, i === 7 && j === 0 ? "r" : "w", undefined, true);
  // cable
  const path: [number, number, number, number][] = [
    [0, -1, 3, 0.7],
    [2.3, -1, 0.7, 4],
    [2.3, 2.3, 3.5, 0.7],
    [5.1, -0.6, 0.7, 3],
  ];
  path.forEach(([x, z, w, d], i) => {
    b(x, 0, z, w, 0.4, d, i % 2 ? "y" : "r", undefined, true);
  });
  // phone
  b(4.5, 0, -3, 7, 0.6, 3, "l");
  b(5, 0.6, -2.4, 6, 8.6, 1.2, "d", undefined, true);
  b(5.4, 1.4, -1.25, 5.2, 7, 0.2, "w", undefined, true);
  b(7.3, 0.85, -1.25, 1.4, 0.35, 0.2, "l", undefined, true);
  b(5.7, 6.9, -1.1, 3.4, 1, 0.5, "l", "a", true);
  b(7, 5.5, -1.1, 3.3, 1, 0.5, "g", "b", true);
  b(5.7, 4.1, -1.1, 2.8, 1, 0.5, "l", "a", true);
  b(6.6, 2.2, -1.1, 3.7, 1.5, 0.5, "g", "b", true);
  return {
    bricks,
    moves: { a: { s: [0, 0, 1.6] }, b: { s: [0, 0, 2.8] }, f: { s: [0, 0, 1.8] } },
    base: [26, 15, "r"],
    az: -0.3,
    el: 0.24,
    w: 24,
    h: 13,
    y: 4,
  };
}
function clinic(): Model {
  const { bricks, b, row, tree, fig } = kit();
  fig(-4.6, 0.2, 3.4, "w", true);
  fig(-6, 0.2, 5.4, "r");
  for (let k = 0; k < 6; k++) {
    const o = k % 2 ? 2 : 0;
    row(-11, k, -6, 13, 1, "w", o);
    b(-11, k, -5, 1, 1, 5, "w");
    b(1, k, -5, 1, 1, 5, "w");
    if (k < 3) {
      row(-11, k, 0, 4.5, 1, k ? "c" : "w", 0);
      row(-2.5, k, 0, 4.5, 1, k ? "c" : "w", 0);
    } else row(-11, k, 0, 13, 1, "w", o);
  }
  b(-6.5, 0, 0.2, 2, 3, 0.4, "b", "l", true);
  b(-4.5, 0, 0.2, 2, 3, 0.4, "b", "r", true);
  row(-11.5, 6, -6.5, 14, 8, "l", 2, 4, 0.5);
  b(-5.4, 6.5, -0.5, 1.8, 4, 1, "r");
  b(-7.4, 7.6, -0.5, 2, 1.7, 1, "r");
  b(-3.6, 7.6, -0.5, 2, 1.7, 1, "r");
  // padlock
  for (let k = 0; k < 4; k++) {
    b(4, k, 1, 3.5, 1, 3, "y");
    b(7.5, k, 1, 3.5, 1, 3, "y");
  }
  b(6.9, 1.6, 3.95, 1.2, 1.1, 0.25, "d", undefined, true);
  b(7.2, 0.7, 3.95, 0.6, 1, 0.25, "d", undefined, true);
  for (let k = 0; k < 3; k++) {
    b(4.8, 4 + k, 2, 1.1, 1, 1.1, "l", "a");
    b(9.1, 4 + k, 2, 1.1, 1, 1.1, "l", "a");
  }
  b(4.8, 7, 2, 5.4, 1, 1.1, "l", "a");
  tree(-10, 4);
  for (let i = 0; i < 4; i++) b(-6.5, 0, 1.4 + i * 1.5, 4, 0.2, 1.4, i % 2 ? "w" : "l", undefined, true);
  b(-1, 0, 4, 2, 1, 1.4, "r");
  b(1, 0, 4, 1, 1, 1.4, "w");
  return {
    bricks,
    moves: {
      a: { p: [9.6, 5, 2.5], ax: "y", a: -1.1, s: [0, 1.6, 0] },
      l: { s: [-1.9, 0, 0.5] },
      r: { s: [1.9, 0, 0.5] },
    },
    base: [26, 16, "l"],
    az: 0.32,
    el: 0.3,
    w: 25,
    h: 14,
    y: 4,
  };
}
function shop(): Model {
  const { bricks, b, row, tree, fig } = kit();
  fig(-1.8, 0, 4.6, "g");
  fig(3.2, 0, 4.4, "r", true);
  for (let k = 0; k < 6; k++) {
    const o = k % 2 ? 2 : 0;
    row(-8, k, -5, 16, 1, "b", o);
    b(-8, k, -4, 1, 1, 5, "b");
    b(7, k, -4, 1, 1, 5, "b");
    if (k === 0) {
      row(-8, k, 1, 10, 1, "b");
      b(6, k, 1, 2, 1, 1, "b");
    } else if (k < 4) {
      b(-8, k, 1, 1, 1, 1, "b");
      b(-7, k, 1.2, 8, 1, 0.5, "c", undefined, true);
      b(1, k, 1, 1, 1, 1, "b");
      b(6, k, 1, 2, 1, 1, "b");
    } else row(-8, k, 1, 16, 1, "b", o);
  }
  b(2, 0, 1.3, 4, 4, 0.4, "w", "s", true);
  for (let k = 0; k < 4; k++) b(2, k + 0.35, 1.6, 4, 0.25, 0.25, "l", "s", true);
  for (let i = 0; i < 8; i++) {
    b(-8 + i * 2, 4.4, 2, 2, 0.45, 2, i % 2 ? "w" : "r");
    b(-8 + i * 2, 3.9, 3.6, 2, 0.55, 1, i % 2 ? "w" : "r");
  }
  row(-8.5, 6, -5.5, 17, 8, "l", 2, 4, 0.4);
  // stopwatch on the roof
  const R = 4.2,
    cy = 11.4;
  for (let r = -4; r <= 4; r++) {
    const half = Math.round(Math.sqrt(R * R - (r * 0.98) ** 2) * 2) / 2;
    if (half < 1) continue;
    const y = cy + r - 0.5;
    b(-half, y, -2, 1, 1, 2, "r");
    b(half - 1, y, -2, 1, 1, 2, "r");
    if (half > 1) b(-half + 1, y, -2, half * 2 - 2, 1, 1.8, Math.abs(r) === 4 ? "r" : "w", undefined, true);
  }
  b(-0.9, cy + 4.5, -1.8, 1.8, 0.9, 1.6, "d");
  b(-0.2, cy - 0.2, -0.15, 0.4, 2.7, 0.35, "d", "h", true);
  b(-0.5, cy - 0.45, -0.1, 1, 0.9, 0.5, "r", undefined, true);
  for (const [x, y] of [
    [-0.2, cy + 2.6],
    [-0.2, cy - 2.9],
    [2.5, cy - 0.15],
    [-2.9, cy - 0.15],
  ])
    b(x, y, -0.2, 0.4, 0.3, 0.25, "d", undefined, true);
  // parcels
  b(-7, 0, 4, 2, 1.4, 2, "t");
  b(-4.6, 0, 4, 2, 1, 2, "t");
  b(-6.6, 1.4, 4.2, 1.6, 1, 1.6, "y");
  b(6, 0, 4.4, 2, 1.2, 2, "t");
  tree(10, 3);
  return {
    bricks,
    moves: { h: { p: [0, cy, 0], ax: "z", a: -Math.PI * 2, spin: true }, s: { s: [0, 3.2, 0.1] } },
    base: [26, 15, "y"],
    az: -0.34,
    el: 0.18,
    w: 24,
    h: 22.5,
    y: 8.1,
  };
}
function stadium(): Model {
  const { bricks, b, row } = kit();
  const cs: Col[] = ["b", "r", "y", "b", "r"];
  for (let k = 0; k < 5; k++) {
    const x = 6 + k * 1.4,
      z = 2.6 + k * 1.3,
      off = -4,
      c = cs[k];
    row(-x + 1, 0, off - z - 1.3, 2 * x - 2, 1.3, c, k, 4, 1 + k * 0.8);
    for (let j = 0; j < 2; j++) {
      b(-x - 1.4, 0, off - z + j * z, 1.4, 1 + k * 0.8, z, c);
      b(x, 0, off - z + j * z, 1.4, 1 + k * 0.8, z, c);
    }
    b(-x, 0, off - z - 0.6, 1, 1 + k * 0.8, 0.7, c);
    b(x - 1, 0, off - z - 0.6, 1, 1 + k * 0.8, 0.7, c);
    if (k < 3) row(-x + 1, 0, off + z, 2 * x - 2, 1.3, c, k, 4, 1 + k * 0.5);
  }
  b(-5, 0, -6, 10, 0.3, 4, "g", undefined, true);
  b(-0.1, 0.3, -6, 0.2, 0.1, 4, "w", undefined, true);
  for (const x of [-13, 12])
    for (const z of [-11.5, 2.4]) {
      b(x, 0, z, 1, 4, 1, "l");
      b(x, 4, z, 1, 4, 1, "l");
      b(x - 0.7, 8, z, 2.4, 1.6, 0.8, "w");
    }
  // fifty turnstiles, two rows of twenty five
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 25; i++) {
      const x = -13.4 + i * 1.09,
        z = 5.4 + j * 3;
      b(x, 0, z, 0.55, 1, 0.8, j ? "w" : "l");
      b(x + 0.33, 0.62, z + 0.3, 0.98, 0.2, 0.22, "r", "t", true);
    }
  return {
    bricks,
    moves: { t: { ax: "y", a: Math.PI, spin: true, self: true } },
    base: [30, 24, "g"],
    az: 0.12,
    el: 0.52,
    w: 29,
    h: 18,
    y: 1.4,
  };
}
function cranes(): Model {
  const { bricks, b, fig } = kit();
  fig(1.2, 0, 2.4, "y", true);
  fig(-3.8, 0, 2.2, "r");
  const crane = (x: number, z: number, c: Col, g: string, dir: number) => {
    b(x - 2, 0, z - 2, 4, 1, 4, "d");
    for (let k = 0; k < 8; k++) {
      b(x - 1, 1 + k, z - 1, 1, 1, 2, k % 2 ? c : "w");
      b(x, 1 + k, z - 1, 1, 1, 2, k % 2 ? "w" : c);
    }
    b(x - 1.4, 9, z - 1.4, 2.8, 1.4, 2.8, c, g);
    b(x - 0.8, 9.3, z + 1.3, 1.6, 0.8, 0.3, "c", g, true);
    for (let k = 0; k < 4; k++)
      b(dir > 0 ? x + 1.4 + k * 2 : x - 3.4 - k * 2, 10, z - 0.5, 2, 0.8, 1, k % 2 ? "w" : c, g);
    b(dir > 0 ? x - 4.4 : x + 1.4, 10, z - 0.5, 3, 0.8, 1, c, g);
    b(dir > 0 ? x - 4.8 : x + 2.8, 8.9, z - 1, 2, 1.1, 2, "d", g);
    b(x - 0.4, 10.4, z - 0.4, 0.8, 2.2, 0.8, c, g);
    const hx = x + dir * 7.6;
    b(hx - 0.12, 6, z - 0.12, 0.24, 4, 0.24, "d", g, true);
    b(hx - 1, 4.9, z - 1, 2, 1.1, 2, dir > 0 ? "r" : "g", g);
  };
  crane(-9, -2, "y", "a", 1);
  crane(9, 2, "b", "b", -1);
  // the link: a run of alternating plates between the two feet
  for (let i = 0; i < 7; i++) b(-7 + i * 2, 0, -0.5 + (i > 3 ? 1 : 0), 2, 0.34, 1, i % 2 ? "r" : "w");
  const blocks: Col[] = ["r", "g", "b", "y"];
  for (let i = 0; i < 5; i++)
    for (let k = 0; k <= i % 3; k++) {
      b(-10 + i * 2.3, k, 5, 2, 1, 2, blocks[(i + k) % 4]);
      b(0.5 + i * 2.3, k, -7, 2, 1, 2, blocks[(i + k) % 4]);
    }
  return {
    bricks,
    moves: { a: { p: [-9, 0, -2], ax: "y", a: -0.8 }, b: { p: [9, 0, 2], ax: "y", a: -0.8 } },
    base: [28, 18, "l"],
    az: -0.22,
    el: 0.3,
    w: 27,
    h: 15.5,
    y: 5.2,
  };
}
export const SKILL_COLS: Col[] = ["r", "y", "b", "g", "w"];
/** The five columns stand in a shallow arc: how far each comes forward. */
export const SKILL_Z = [2.4, 0.7, 0, 0.7, 2.4];
export const skillX = (g: number) => -15 + g * 6.05;
function parts(): Model {
  const { bricks, b } = kit();
  SKILLS.forEach((s, g) =>
    s.items.forEach((_, k) =>
      b(
        skillX(g),
        (s.items.length - 1 - k) * 1.06,
        SKILL_Z[g] - 1,
        5.75,
        1.02,
        2,
        SKILL_COLS[g],
        `s${g}_${k}`,
      ),
    ),
  );
  // on top of each column, a small model of what it is for; it hops when a part below it jumps
  const at = (g: number) => {
    const x = skillX(g) + 2.875,
      y = SKILLS[g].items.length * 1.06,
      z = SKILL_Z[g];
    return (dx: number, dy: number, dz: number, w: number, h: number, d: number, c: Col, flat = true) =>
      b(x + dx - w / 2, y + dy, z + dz - d / 2, w, h, d, c, undefined, flat);
  };
  const web = at(0); // a browser window
  web(0, 0, 0, 2, 0.34, 1.6, "l", false);
  web(0, 0.34, 0, 4.4, 3, 0.6, "w");
  web(0, 2.75, 0.05, 4.4, 0.6, 0.6, "b");
  (["r", "y", "g"] as Col[]).forEach((c, i) => web(-1.8 + i * 0.5, 2.9, 0.38, 0.3, 0.26, 0.12, c));
  web(-0.95, 0.75, 0.34, 1.7, 1.6, 0.1, "y");
  for (const y of [0.8, 1.35, 1.9]) web(1.1, y, 0.34, 1.5, 0.3, 0.1, "l");
  const server = at(1); // a stack of servers
  for (const k of [0, 1, 2]) {
    server(0, k * 0.95, 0, 3.6, 0.85, 1.8, k === 1 ? "l" : "d");
    server(-1.3, k * 0.95 + 0.3, 0.92, 0.35, 0.28, 0.12, "g");
    server(-0.8, k * 0.95 + 0.3, 0.92, 0.35, 0.28, 0.12, k === 2 ? "r" : "y");
    server(0.8, k * 0.95 + 0.32, 0.92, 1.4, 0.22, 0.08, k === 1 ? "d" : "l");
  }
  const drum = at(2); // a storage drum
  for (const k of [0, 1, 2]) {
    drum(0, k, 0, 3.6, 0.82, 1.5, k === 1 ? "w" : "b");
    drum(0, k, 0, 2.8, 0.82, 1.95, k === 1 ? "w" : "b");
    if (k < 2) drum(0, k + 0.82, 0, 3, 0.18, 1.5, "l");
  }
  const cloud = at(3);
  cloud(0, 0.1, 0, 5, 0.9, 1.9, "w", false);
  cloud(-0.5, 1, 0, 3, 0.9, 1.9, "w", false);
  const bot = at(4); // a robot head
  bot(0, 0, 0, 1.2, 0.35, 1.2, "d");
  bot(0, 0.35, 0, 3, 1.9, 1.8, "l");
  for (const x of [-0.7, 0.7]) bot(x, 1.2, 0.95, 0.65, 0.55, 0.16, "b");
  bot(0, 0.65, 0.95, 1.5, 0.2, 0.12, "d");
  bot(0, 2.25, 0, 0.3, 0.7, 0.3, "d");
  bot(0, 2.95, 0, 0.6, 0.5, 0.6, "r");
  return { bricks, moves: {}, base: [32, 10, "d"], az: -0.12, el: 0.13, w: 32, h: 15.5, y: 5.6 };
}
function table(): Model {
  const { bricks, b, fig } = kit();
  const cs: Col[] = ["r", "y", "b", "g", "w"];
  // the tray, one bay for each colour
  b(-8, 0, -8.4, 16, 0.7, 0.5, "w", undefined, true);
  b(-8, 0, -4.2, 16, 0.7, 0.5, "w", undefined, true);
  for (let i = 0; i < 6; i++) b(-8 + i * 3.1, 0, -7.9, 0.5, 0.7, 3.7, "w", undefined, true);
  cs.forEach((c, i) => {
    const x = -7.4 + i * 3.1;
    b(x, 0, -7.8, 2, 1, 1, c);
    b(x + 0.4, 0, -6.6, 2, 1, 2, c);
    b(x + 0.2, 1, -7.3, 2, 1, 2, c);
    if (i % 2) b(x + 0.8, 2, -6.9, 1, 1, 1, c);
    else b(x, 1, -5.2, 1, 1, 1, c);
  });
  fig(8, 0, 5.4, "r", true);
  fig(8, 0, -2.6, "y");
  return { bricks, moves: {}, base: [18, 18, "b"], az: 0.3, el: 0.6, w: 19, h: 13.5, y: 0.9 };
}
function mailbox(): Model {
  const { bricks, b, tree, fig } = kit();
  fig(-4.4, 0, 3.6, "y", true);
  for (let k = 0; k < 4; k++) b(-1, k, -1, 2, 1, 2, k % 2 ? "l" : "w");
  b(-3, 4, -4.5, 6, 0.5, 8, "d");
  for (let k = 0; k < 3; k++) {
    b(-3, 4.5 + k, -4.5, 1, 1, 4, "b");
    b(-3, 4.5 + k, -0.5, 1, 1, 4, "b");
    b(2, 4.5 + k, -4.5, 1, 1, 4, "b");
    b(2, 4.5 + k, -0.5, 1, 1, 4, "b");
    b(-2, 4.5 + k, -4.5, 4, 1, 1, "b");
  }
  b(-3, 7.5, -4.5, 6, 0.7, 4, "b");
  b(-3, 7.5, -0.5, 6, 0.7, 4, "b");
  b(-2, 8.2, -4.5, 4, 0.7, 4, "b");
  b(-2, 8.2, -0.5, 4, 0.7, 4, "b");
  b(-2.6, 4.6, 3.5, 5.2, 3.2, 0.4, "c", "a", true);
  b(-0.6, 7, 3.9, 1.2, 0.4, 0.4, "y", "a", true);
  b(-1.7, 4.7, -1, 3.4, 2.1, 0.5, "w", "c", true);
  b(-0.4, 5.5, -0.45, 0.8, 0.5, 0.15, "r", "c", true);
  b(3, 5.6, 0.6, 0.35, 0.8, 0.8, "l", undefined, true);
  b(3.05, 5.7, 0.8, 0.35, 3, 0.5, "r", "f", true);
  b(3.05, 7.6, -0.9, 0.35, 1.1, 1.7, "r", "f", true);
  tree(-8, -4);
  tree(8, -4);
  for (const [x, z, c] of [
    [-6, 3, "r"],
    [-8, 1, "y"],
    [5, -5, "y"],
    [-4.5, -5, "r"],
  ] as [number, number, Col][]) {
    b(x, 0, z, 0.4, 1, 0.4, "g", undefined, true);
    b(x - 0.4, 1, z - 0.4, 1.2, 0.4, 1.2, c);
  }
  // the parts tray
  b(3.6, 0, 1.6, 6.4, 0.3, 4.8, "l", undefined, true);
  const cs: Col[] = ["r", "y", "b", "g", "w", "r"];
  cs.forEach((c, i) => {
    b(4 + (i % 3) * 2, 0.3, 2 + Math.floor(i / 3) * 2.1, 1.8, 1, 1.8, c);
    if (i % 2) b(4 + (i % 3) * 2, 1.3, 2 + Math.floor(i / 3) * 2.1, 1.8, 1, 0.9, c);
  });
  return {
    bricks,
    moves: {
      a: { p: [0, 4.6, 3.6], ax: "x", a: 1.6 },
      c: { s: [0, 0, 6.2] },
      f: { p: [3.2, 5.9, 1], ax: "x", a: -1.57 },
    },
    base: [22, 14, "g"],
    az: 0.42,
    el: 0.22,
    w: 21,
    h: 14.5,
    y: 3.9,
  };
}
export const MODELS: Model[] = [
  name(),
  person(),
  ship(),
  robot(),
  town(),
  computer(),
  clinic(),
  shop(),
  stadium(),
  cranes(),
  parts(),
  table(),
  mailbox(),
];
export const N = MODELS.length;
