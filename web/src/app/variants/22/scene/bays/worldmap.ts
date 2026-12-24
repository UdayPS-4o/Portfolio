import { C, type Draw, type Kit } from "../lib";

/** Rough outlines of the continents in degrees, enough for a map made of squares. */
const LAND: [number, number][][] = [
  [
    [-130, 66],
    [-95, 72],
    [-80, 68],
    [-64, 60],
    [-55, 50],
    [-66, 44],
    [-75, 38],
    [-81, 30],
    [-81, 25],
    [-90, 30],
    [-97, 26],
    [-96, 19],
    [-88, 21],
    [-84, 10],
    [-80, 8],
    [-95, 14],
    [-106, 20],
    [-117, 32],
    [-125, 42],
    [-131, 54],
  ],
  [
    [-55, 82],
    [-20, 80],
    [-22, 70],
    [-42, 60],
    [-55, 70],
  ],
  [
    [-78, 8],
    [-60, 9],
    [-50, 0],
    [-35, -6],
    [-40, -22],
    [-55, -35],
    [-65, -45],
    [-75, -48],
    [-71, -20],
    [-81, -5],
  ],
  [
    [-10, 35],
    [10, 37],
    [32, 31],
    [43, 12],
    [51, 11],
    [40, -5],
    [35, -22],
    [26, -34],
    [18, -34],
    [12, -15],
    [9, 3],
    [-8, 5],
    [-17, 14],
  ],
  [
    [-9, 37],
    [-9, 43],
    [0, 48],
    [5, 53],
    [8, 57],
    [5, 62],
    [20, 70],
    [40, 67],
    [70, 73],
    [105, 77],
    [150, 73],
    [150, 58],
    [140, 54],
    [130, 43],
    [122, 38],
    [121, 30],
    [108, 21],
    [108, 11],
    [103, 2],
    [98, 10],
    [92, 21],
    [80, 15],
    [77, 8],
    [72, 19],
    [66, 25],
    [57, 26],
    [59, 22],
    [45, 12],
    [36, 28],
    [36, 36],
    [27, 37],
    [15, 40],
    [3, 42],
  ],
  [
    [-6, 50],
    [2, 51],
    [-2, 59],
    [-8, 57],
  ],
  [
    [131, 32],
    [141, 36],
    [144, 44],
    [136, 38],
  ],
  [
    [96, 5],
    [106, -7],
    [118, -9],
    [140, -8],
    [140, -2],
    [120, 4],
  ],
  [
    [114, -22],
    [130, -12],
    [142, -11],
    [153, -27],
    [147, -38],
    [135, -33],
    [116, -34],
  ],
];
const PLACES: Record<string, [number, number]> = {
  Delhi: [77.2, 28.6],
  Mumbai: [72.9, 19.1],
  "New York": [-74, 40.7],
  Dubai: [55.3, 25.2],
};
const inside = (x: number, y: number, p: [number, number][]) => {
  let hit = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i],
      [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
const WEST = -132,
  NORTH = 72,
  STEP = 4;

/** The wall behind Akin: a map on which the city of the current event is marked. */
export const worldMap =
  (k: Kit, city: () => string): Draw =>
  (q, w) => {
    const u = w / 286, // units per degree
      spot = ([lon, lat]: [number, number]) => [(lon - WEST) * u, (NORTH - lat) * u] as const;
    q.fillStyle = "#ffbfa8";
    for (let lat = NORTH; lat > -52; lat -= STEP)
      for (let lon = WEST; lon < WEST + 286; lon += STEP)
        if (LAND.some((p) => inside(lon + 2, lat - 2, p))) {
          const [x, y] = spot([lon, lat]);
          q.fillRect(x, y, STEP * u * 0.78, STEP * u * 0.78);
        }
    for (const [name, at] of Object.entries(PLACES)) {
      const on = name === city(),
        [x, y] = spot(at),
        r = on ? 0.26 : 0.12;
      q.fillStyle = on ? C.orange : C.ink;
      q.fillRect(x - r, y - r, r * 2, r * 2);
      if (!on) continue;
      const left = name !== "New York",
        lw = 0.5 + name.length * 0.33;
      q.fillStyle = C.ink;
      q.fillRect(left ? x - 0.45 - lw : x + 0.45, y - 0.42, lw, 0.84);
      k.line(q, name, left ? x - 0.45 - lw / 2 : x + 0.45 + lw / 2, y, 0.64, "#fff", { weight: 800 });
    }
  };
