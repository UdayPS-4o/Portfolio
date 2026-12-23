/* The land: one height function, sampled into a grid that the shader, the camera and the boulders all share. */
import { createNoise2D } from "simplex-noise";
import { clamp, rng, smooth } from "../../_shared/kit";

export const HX = 80,
  HZ = 53; // half size of the paper, margin included
export const LX = 75,
  LZ = 48; // half size of the printed map
export const NX = 512,
  NZ = 340,
  DX = 256,
  DZ = 170;
/** Where the route rests: base camp, three massifs, five landmarks, forest, summit. */
export const SITES: [number, number][] = [
  [0, 0],
  [-54, 25],
  [-38, -13],
  [-19, 22],
  [-4, -15],
  [10, 25],
  [21, 1],
  [30, -27],
  [54, -24],
  [54, 7],
  [32, 31],
  [62, 33],
];
/** The height of a named peak is the size of its number, on a log scale. */
export const byNumber = (n: number) => 2.4 + 2.15 * Math.log10(n);
type Peak = [x: number, z: number, h: number, r: number];
export const PEAKS: Peak[] = [
  [-34, -17, byNumber(100000), 14],
  [-45, -13, byNumber(9000), 11],
  [-14, 17, 5.2, 9],
  [-24, 18, byNumber(2) + 0.6, 7],
  [-3, -20, byNumber(6000), 13],
  [-13, -12, byNumber(4), 7],
  [7, -12, byNumber(2), 6],
  [15.2, 0, 6.4, 7],
  [27.2, 0, 6.4, 7],
  [48.5, 4, 8.6, 8],
  [59.5, 4, 8.6, 8],
  [63, 30, 14.4, 15],
  [-58, 2, 4.5, 12],
  [22, 13, 3.4, 9],
  [40, -8, 5, 11],
  [72, -6, 6, 12],
  [-66, 40, 4, 11],
  [-36, 42, 4.6, 12],
  [18, 44, 4, 10],
  [6, 4, 3, 9],
  [-24, -40, 5, 12],
  [14, -42, 4, 9],
  [72, 14, 5, 9],
];
const FLAT: [number, number, number, number][] = [
  [-54, 25, 6, 1.1],
  [10, 25, 5.5, 2],
  [21, 1, 2.6, 2.6],
  [36, -22, 4, 1.2],
  [32, 31, 13, 1.3],
  [62.6, 30.4, 1.7, 13.4],
];
const RIVER: [number, number][] = [
  [54, -27],
  [50, -21],
  [42, -26],
  [35, -28.5],
  [28, -26],
  [20, -31],
  [12, -35],
  [2, -34],
  [-10, -37],
  [-26, -31],
  [-46, -36],
  [-66, -40],
];

export function buildLand() {
  const r = rng(1207),
    n1 = createNoise2D(r),
    n2 = createNoise2D(r),
    n3 = createNoise2D(r);
  const base = new Float32Array(NX * NZ),
    wood = new Float32Array(NX * NZ),
    foam = new Float32Array(NX * NZ);
  const riverD = (x: number, z: number) => {
    let m = 1e9;
    for (let i = 1; i < RIVER.length; i++) {
      const [ax, az] = RIVER[i - 1],
        [bx, bz] = RIVER[i],
        t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
      m = Math.min(m, Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)));
    }
    return m;
  };
  const at = (x: number, z: number) => {
    let h = 1.3 + n1(x * 0.028, z * 0.028) * 0.8 + n2(x * 0.09, z * 0.09) * 0.3;
    const rid =
      (1 - Math.abs(n2(x * 0.075, z * 0.075))) * 0.65 + (1 - Math.abs(n3(x * 0.17, z * 0.17))) * 0.35;
    let top = 0;
    for (const [px, pz, ph, pr] of PEAKS) {
      const d = Math.hypot(x - px, z - pz) / pr;
      if (d >= 1.25) continue;
      const k = Math.max(0, 1 - d / 1.25),
        body = ph * Math.pow(k, 1.55) * (1 + (rid - 0.72) * 1.15 * smooth(d * 2.6));
      top = Math.max(top, body) + Math.min(top, body) * 0.16;
    }
    h = Math.max(h, top) + Math.min(h, top) * 0.12;
    // the ledge the water falls from
    const cliff =
      9.4 * smooth((-30.4 - z + n2(x * 0.3, 4) * 0.35) / 1.5) * smooth((x - 42) / 5) * smooth((70 - x) / 6);
    h = Math.max(h, cliff + rid * 0.5 * Math.min(1, cliff));
    for (const [fx, fz, fr, fh] of FLAT) {
      const k = 1 - smooth((Math.hypot(x - fx, z - fz) - fr * 0.6) / (fr * 0.7));
      h += (fh + n2(x * 0.12, z * 0.12) * 0.12 - h) * k;
    }
    const rd = riverD(x, z) + n2(x * 0.16, z * 0.16) * 0.7,
      wide = z < -30.3 && x > 42 ? 0 : 2.1;
    if (wide) h += (-0.9 - h) * (1 - smooth((rd - wide * 0.6) / 3.4));
    const sea = Math.hypot((x + 72) / 26, (z + 46) / 21) + n1(x * 0.07, z * 0.07) * 0.1;
    h += (-2.6 - h) * (1 - smooth((sea - 0.62) / 0.42));
    const lake = Math.hypot((x + 32) / 8, (z - 33) / 4.4) + n1(x * 0.1, z * 0.1) * 0.15;
    h += (-1.3 - h) * (1 - smooth((lake - 0.55) / 0.5));
    return h;
  };
  const rows = (a: number, b: number) => {
    for (let j = a; j < b; j++)
      for (let i = 0; i < NX; i++) {
        const x = -HX + (i / (NX - 1)) * 2 * HX,
          z = -HZ + (j / (NZ - 1)) * 2 * HZ,
          k = j * NX + i,
          edge = Math.min(LX - Math.abs(x), LZ - Math.abs(z)),
          h = at(x, z);
        base[k] = edge < 0 ? 0.03 : 0.03 + (h - 0.03) * smooth(edge / 3.5);
        const f = Math.max(
          smooth((n3(x * 0.045 + 9, z * 0.045) - 0.1) * 3),
          1 - smooth((Math.hypot(x - 32, z - 31) - 11) / 5),
        );
        wood[k] = f * smooth((h - 0.25) * 3) * (1 - smooth((h - 3.8) / 1.6));
        foam[k] = Math.max(
          1 - smooth((Math.hypot(x - 32, z + 27.5) - 5) / 5),
          1 - smooth((Math.hypot(x - 54, z + 28) - 2.5) / 4),
        );
      }
  };
  return { base, wood, foam, rows };
}
export type Land = ReturnType<typeof buildLand>;
