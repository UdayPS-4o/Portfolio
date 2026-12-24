import * as THREE from "three";
import { clamp, damp, rng, smooth, span } from "../../_shared/kit";
import { C, KEYH, capGeo, type Kit } from "./kit3d";

export const COLS = 48,
  ROWS = 27,
  N = COLS * ROWS;
const cellX = (i: number) => (i % COLS) - (COLS - 1) / 2,
  cellZ = (i: number) => ((i / COLS) | 0) - (ROWS - 1) / 2;
const LEGENDS = ["1234567890-=", "QWERTYUIOP[]", "ASDFGHJKL;'#", "ZXCVBNM,./<>"],
  CHARS = [...new Set(LEGENDS.join(""))];

/** A colourway: the caps, the plate between them and the room around the keyboard. */
export type Look = {
  base: string;
  /** broad fields of a second and third colour */ fields: [string, string];
  accents: [string, string];
  ink: string;
  accentInk: string;
  plate: string;
  body: string;
  low: string;
  high: string;
  desk: string;
};
export const LOOKS: Look[] = [
  // where it starts: lilac and cream
  {
    base: C.cream,
    fields: [C.mint, C.violet],
    accents: [C.coral, C.plum],
    ink: C.plum,
    accentInk: C.cream,
    plate: "#6a5190",
    body: C.cream,
    low: "#e6dcf1",
    high: "#a690d3",
    desk: "#c3b6de",
  },
  // Experience: a warm board, coral and apricot
  {
    base: "#ffe9cf",
    fields: ["#ff9a7c", "#ffc97a"],
    accents: [C.plum, "#fffaf2"],
    ink: "#6b2b2b",
    accentInk: C.cream,
    plate: "#b8402f",
    body: "#ff7359",
    low: "#ffdcbc",
    high: "#ff9d78",
    desk: "#ffb78c",
  },
  // Projects: a dark board in a mint room
  {
    base: "#4a3560",
    fields: ["#5f478a", "#3b2a4a"],
    accents: [C.mint, C.coral],
    ink: "#e6dcf5",
    accentInk: C.plum,
    plate: "#8df0c4",
    body: "#2f213c",
    low: "#cdeedd",
    high: "#6fc7a1",
    desk: "#93d6b8",
  },
  // Skills, Education, Contact: butter and white
  {
    base: "#fffaf0",
    fields: ["#ffd98a", "#cfc2ec"],
    accents: [C.coral, C.plum],
    ink: C.plum,
    accentInk: C.cream,
    plate: "#e39a2d",
    body: "#ffc95e",
    low: "#fff0c9",
    high: "#ffc55c",
    desk: "#ffd88b",
  },
];

/** The sheet of legends that all four keyboards share. */
export function createLegendAtlas(kit: Kit) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#fff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `800 88px ${kit.font}`;
  CHARS.forEach((ch, i) => c.fillText(ch, (i % 8) * 128 + 64, ((i / 8) | 0) * 128 + 68));
  const t = new THREE.CanvasTexture(cv);
  t.anisotropy = 8;
  kit.addTexture(t);
  const m = new THREE.MeshBasicMaterial({
    map: t,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      "attribute vec2 aCell;\n" +
      s.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vMapUv = (uv + aCell) / 8.0;");
  };
  kit.addMaterial(m);
  return m;
}

/** What a scene does to the keys around it. */
export type Influence = {
  x: number;
  z: number;
  foot: [number, number];
  on: number;
  inside?: (dx: number, dz: number) => boolean;
  land?: (dx: number, dz: number, t: number) => number;
};
export type BoardFrame = {
  dt: number;
  t: number;
  step: number;
  calm: number;
  focus: THREE.Vector3;
  arch: number;
  wave: number;
  near: Influence[];
};
export type Board = ReturnType<typeof createBoard>;

export function createBoard(
  kit: Kit,
  scene: THREE.Scene,
  look: Look,
  x0: number,
  z0: number,
  seed: number,
  legend: THREE.Material,
) {
  const root = kit.group(scene, x0, 0, z0),
    white = kit.mat("#ffffff"),
    pillar = kit.mat("#ffffff", 0.7);
  kit.mesh(kit.box(50.4, 1.2, 29.4, 0.55), kit.mat(look.body), root, 0, -0.72, 0);
  kit.mesh(kit.box(48.5, 0.2, 27.5, 0.08), kit.mat(look.plate, 0.6), root, 0, -0.08, 0).castShadow = false;
  const field = new THREE.InstancedMesh(
      kit.geo("cap1", () => capGeo(1, 1, KEYH, kit.portrait ? 2 : 3)),
      white,
      N,
    ),
    stems = new THREE.InstancedMesh(
      kit.geo("stem", () => new THREE.BoxGeometry(0.82, 1, 0.82).translate(0, 0.5, 0)),
      pillar,
      N,
    );
  const plane = new THREE.PlaneGeometry(0.56, 0.56).rotateX(-Math.PI / 2).translate(0, KEYH - 0.012, 0),
    cells = new Float32Array(N * 2);
  plane.setAttribute("aCell", new THREE.InstancedBufferAttribute(cells, 2));
  kit.geo(`legend${seed}`, () => plane);
  const legends = new THREE.InstancedMesh(plane, legend, N);
  legends.instanceMatrix = field.instanceMatrix;
  legends.renderOrder = 2;
  field.castShadow = field.receiveShadow = stems.receiveShadow = true;
  for (const m of [field, stems, legends]) m.frustumCulled = false;
  const glyph: string[] = [],
    hill = new Float32Array(N),
    press = new Float32Array(N),
    speed = new Float32Array(N),
    held = new Uint8Array(N),
    high = new Float32Array(N),
    open = new Float32Array(N),
    col = new THREE.Color(),
    R = rng(seed);
  for (let i = 0; i < N; i++) {
    const c = i % COLS,
      r = (i / COLS) | 0,
      q = R(),
      patch = Math.sin(c * 0.26 + r * 0.31 + seed) + Math.sin(r * 0.47 - c * 0.17 + 1);
    // broad fields of one colour, like a well-chosen keycap set, and only now and then a stray accent
    const accent = q < 0.022 ? 0 : q < 0.04 ? 1 : -1,
      color =
        accent >= 0
          ? look.accents[accent as 0 | 1]
          : patch > 1.05
            ? look.fields[0]
            : patch < -0.95
              ? look.fields[1]
              : look.base;
    glyph[i] = LEGENDS[r % 4][(c + (r >> 2) * 5) % 12];
    const g = CHARS.indexOf(glyph[i]);
    cells[i * 2] = g % 8;
    cells[i * 2 + 1] = 7 - ((g / 8) | 0);
    field.setColorAt(i, col.set(color));
    stems.setColorAt(i, col.multiplyScalar(0.8));
    legends.setColorAt(
      i,
      col.set(accent === 1 && look.base !== "#4a3560" ? look.accentInk : accent >= 0 ? C.plum : look.ink),
    );
    hill[i] = 0.5 + 0.5 * Math.sin(c * 0.45 + r * 0.2) * Math.cos(r * 0.55 - c * 0.13);
  }
  if (look.accents[0] === C.plum)
    for (let i = 0; i < N; i++) {
      field.getColorAt(i, col);
      if (col.getHexString() === "3b2a4a") legends.setColorAt(i, col.set(C.cream));
    }
  (field.instanceMatrix.array as Float32Array).fill(0);
  (stems.instanceMatrix.array as Float32Array).fill(0);
  root.add(field, legends, stems);

  // the wave dresses every key it passes; this is what they wear otherwise
  const plain = (field.instanceColor!.array as Float32Array).slice(),
    band = new THREE.Color();
  let dressed = false;
  const dress = (wave: number) => {
    const c = field.instanceColor!.array as Float32Array;
    if (wave < 0) c.set(plain);
    else
      for (let i = 0; i < N; i++) {
        const q = ((cellX(i) + 24) / 48) * 2.2 - wave * 1.35 + 0.3,
          e = Math.exp(-q * q * 14);
        band.setHSL((0.98 + ((i / COLS) | 0) * 0.036) % 1, 0.95, 0.64);
        for (let k = 0; k < 3; k++)
          c[i * 3 + k] = plain[i * 3 + k] * (1 - e) + (k ? (k > 1 ? band.b : band.g) : band.r) * e;
      }
    field.instanceColor!.needsUpdate = true;
    dressed = wave >= 0;
  };

  /** The one cap that is being pulled off. */
  const grab = { i: -1, x: 0, y: 0, z: 0, v: 0, on: false };
  let hover = -1;

  const update = (f: BoardFrame, landed: () => void) => {
    const { dt, t, step, calm, focus, arch, wave, near } = f;
    if (grab.i >= 0) {
      if (grab.on) grab.y = damp(grab.y, 2.6, 12, dt);
      else {
        grab.x = damp(grab.x, 0, 14, dt);
        grab.z = damp(grab.z, 0, 14, dt);
        grab.v -= 26 * dt;
        grab.y += grab.v * dt;
        if (grab.y < 0) {
          grab.y = 0;
          if (grab.v < -3) {
            grab.v *= -0.32;
            landed();
          } else {
            grab.v = 0;
            if (Math.abs(grab.x) + Math.abs(grab.z) < 0.02) {
              grab.i = -1;
              grab.x = grab.z = 0;
            }
          }
        }
      }
    }
    if (wave >= 0 || dressed) dress(wave);
    const fm = field.instanceMatrix.array as Float32Array,
      sm = stems.instanceMatrix.array as Float32Array;
    for (let i = 0; i < N; i++) {
      const j = i * 16,
        x = cellX(i),
        z = cellZ(i),
        dx = x + x0 - focus.x,
        dz = z + z0 - focus.z,
        d = Math.sqrt(dx * dx + dz * dz);
      const far = smooth(span(-dz, 6, 14)) * (1 - arch * 0.5),
        roll =
          calm *
          Math.pow(Math.max(0, Math.sin(d * 0.8 - step * 11 - t * 0.35)), 8) *
          0.24 *
          smooth(span(d, 2, 5));
      let y = 0.12 + hill[i] * (0.12 + far * 1.3) - roll,
        gone = 0;
      if (wave >= 0) {
        const q = ((x + 24) / 48) * 2.2 - wave * 1.35 + 0.3;
        y += Math.exp(-q * q * 34) * 2.1;
      }
      for (const n of near) {
        if (n.on <= 0) continue;
        const a = x + x0 - n.x,
          b = z + z0 - n.z;
        if (n.inside ? n.inside(a, b) : Math.abs(a) < n.foot[0] / 2 && Math.abs(b) < n.foot[1] / 2)
          gone = Math.max(gone, n.on);
        else if (n.land) y += n.land(a, b, t) * n.on;
      }
      gone = smooth(gone * 1.6);
      open[i] = gone;
      if (i === hover && grab.i < 0) y += 0.1;
      speed[i] += ((held[i] ? -0.3 : 0) - press[i]) * 420 * dt;
      speed[i] *= Math.exp(-22 * dt);
      press[i] = clamp(press[i] + speed[i] * dt, -0.34, 0.2);
      high[i] = calm ? damp(high[i], y, 12, dt || 1) : y;
      y = Math.max(0.02, high[i] + press[i]) * (1 - gone) - gone * 1.3;
      const g = i === grab.i,
        tilt = g ? grab.y * 0.12 : 0,
        cs = Math.cos(tilt),
        sn = Math.sin(tilt);
      fm[j] = 1;
      fm[j + 5] = cs;
      fm[j + 6] = sn;
      fm[j + 9] = -sn;
      fm[j + 10] = cs;
      fm[j + 12] = x + (g ? grab.x : 0);
      fm[j + 13] = y + (g ? grab.y : 0);
      fm[j + 14] = z + (g ? grab.z : 0);
      fm[j + 15] = 1;
      sm[j] = 1;
      sm[j + 5] = Math.max(0.01, y + 0.12);
      sm[j + 10] = 1;
      sm[j + 12] = x;
      sm[j + 14] = z;
      sm[j + 15] = 1;
    }
    field.instanceMatrix.needsUpdate = stems.instanceMatrix.needsUpdate = true;
  };
  return {
    root,
    look,
    grab,
    glyph,
    update,
    setHover: (i: number) => void (hover = i),
    /** the key under a point of the world, or -1 */
    at(x: number, z: number) {
      const c = Math.round(x - x0 + (COLS - 1) / 2),
        r = Math.round(z - z0 + (ROWS - 1) / 2),
        i = r * COLS + c;
      return c >= 0 && c < COLS && r >= 0 && r < ROWS && open[i] < 0.5 ? i : -1;
    },
    worldX: (i: number) => cellX(i) + x0,
    worldZ: (i: number) => cellZ(i) + z0,
    isOpen: (i: number) => open[i] > 0.02,
    /** the closest free key with this letter */
    nearest(ch: string, p: THREE.Vector3) {
      let best = -1,
        bd = 1e9;
      for (let i = 0; i < N; i++)
        if (open[i] < 0.02 && glyph[i] === ch) {
          const d = (cellX(i) + x0 - p.x) ** 2 + (cellZ(i) + z0 - p.z - 3) ** 2;
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
      return best;
    },
    hit(i: number) {
      speed[i] = -8;
    },
    hold(i: number, on: boolean) {
      held[i] = on ? 1 : 0;
    },
    releaseAll: () => void held.fill(0),
    dispose() {
      field.dispose();
      legends.dispose();
      stems.dispose();
    },
  };
}
