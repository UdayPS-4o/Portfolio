import * as THREE from "three";
import { rng, clamp, smooth, span } from "../../_shared/kit";
import { PROJECTS, ROLES } from "../../_shared/content";
import {
  C,
  HUES,
  archArt,
  boardArt,
  cloudArt,
  rangoliArt,
  roadArt,
  stoneArt,
  textBoard,
  type Fonts,
} from "./paint";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { mergeStatic } from "./merge";
import { RIVER, STOPS, heading, pitch, roadX, roadY, sample } from "./road";

const plain = (color: string, map?: THREE.Texture) =>
  new THREE.MeshLambertMaterial({ color, map: map ?? null });
/** Scenery fades out smoothly when the chase camera gets within a few metres, so a gate leg never fills the view. */
const nearFade = (sh: { fragmentShader: string }) => {
  sh.fragmentShader = sh.fragmentShader.replace(
    "#include <map_fragment>",
    "#include <map_fragment>\ndiffuseColor.a *= smoothstep(3.6, 8., vFogDepth); if (diffuseColor.a < .02) discard;",
  );
};
const lam = (color: string, map?: THREE.Texture) => {
  const m = plain(color, map);
  m.transparent = true;
  m.userData.fade = true;
  m.onBeforeCompile = nearFade;
  return m;
};
const HALF = 5.2;
const noise = (x: number, z: number) =>
  Math.sin(x * 0.043 + z * 0.021) * 0.5 +
  Math.sin(x * 0.017 - z * 0.038 + 2) * 0.6 +
  Math.sin(x * 0.09 + z * 0.07) * 0.18;
/** Ground height at lateral offset `o` from the road at distance d. */
export function ground(d: number, o: number) {
  const a = Math.abs(o),
    y = roadY(d),
    away = smooth(span(a, HALF + 1.5, 46));
  let h = y - 0.12 + away * (5 + noise(o, d) * 10);
  const ghat = smooth(span(d, 262, 300)) * (1 - smooth(span(d, 420, 470)));
  h += ghat * (o > 0 ? smooth(span(o, 8, 34)) * 20 : -smooth(span(a, 9, 40)) * 26);
  const riv = smooth(span(d, RIVER.a, RIVER.a + 10)) * (1 - smooth(span(d, RIVER.b - 10, RIVER.b)));
  h = h * (1 - riv) + -9 * riv;
  const flat = smooth(span(d, 640, 670));
  h = h * (1 - flat) + (y - 0.12 + smooth(span(a, 26, 90)) * 8) * flat;
  return h;
}

/** Hands the page back to the browser, so that a long build never blocks a scroll or a tap. */
export const rest = () => new Promise<void>((r) => setTimeout(r));

export async function buildWorld(f: Fonts) {
  const root = new THREE.Group(),
    r = rng(2023),
    hits: THREE.Object3D[] = [],
    m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, "YXZ"),
    sc = new THREE.Vector3(),
    pos = new THREE.Vector3(),
    col = new THREE.Color();
  /* terrain */
  const D0 = -70,
    D1 = 960,
    step = 5,
    rows = Math.floor((D1 - D0) / step) + 1,
    off = [
      -190, -130, -90, -64, -48, -36, -27, -20, -14, -10, -7, -5.3, 0, 5.3, 7, 10, 14, 20, 27, 36, 48, 64, 90,
      130, 190,
    ];
  const P: number[] = [],
    K: number[] = [],
    I: number[] = [],
    pal = ["#6fae3a", "#4f9a3c", "#e6b93a", "#8fbf45", "#c98a3c", "#3f8a45", "#f0cf55"].map(
      (x) => new THREE.Color(x),
    ),
    earth = new THREE.Color("#c98a4c"),
    rock = new THREE.Color("#b5653a"),
    sand = new THREE.Color("#e8c98a");
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < off.length; j++) {
      const d = D0 + i * step,
        o = off[j],
        y = ground(d, o);
      P.push(roadX(d) + o, y, -d);
      col.copy(
        pal[Math.abs(Math.floor(noise(Math.round(o / 16) * 40, Math.round(d / 15) * 33) * 9)) % pal.length],
      );
      if (Math.abs(o) < 11) col.lerp(earth, 0.8);
      if (y - roadY(d) > 13 || y - roadY(d) < -11) col.lerp(rock, 0.7);
      if (d > RIVER.a - 4 && d < RIVER.b + 4) col.lerp(sand, 0.6);
      if (d > 655) col.lerp(earth, 0.6);
      col.offsetHSL(0, 0, (r() - 0.5) * 0.05);
      K.push(col.r, col.g, col.b);
      if (i && j) {
        const a = i * off.length + j;
        I.push(a - off.length - 1, a - off.length, a - 1, a - 1, a - off.length, a);
      }
    }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  tg.setAttribute("color", new THREE.Float32BufferAttribute(K, 3));
  tg.setIndex(I);
  tg.computeVertexNormals();
  const terr = new THREE.Mesh(
    tg,
    new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  );
  terr.receiveShadow = true;
  root.add(terr);
  await rest();
  /* road */
  {
    const p: number[] = [],
      u: number[] = [],
      ix: number[] = [];
    let n = 0;
    for (let d = D0; d <= D1; d += 2.5) {
      const a = heading(d),
        cx = Math.cos(a) * HALF,
        cz = -Math.sin(a) * HALF;
      p.push(roadX(d) - cx, roadY(d) + 0.02, -d - cz, roadX(d) + cx, roadY(d) + 0.02, -d + cz);
      u.push(0, d / 11, 1, d / 11);
      if (n) {
        const k = n * 2;
        ix.push(k - 2, k - 1, k, k, k - 1, k + 1);
      }
      n++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, plain("#fff", roadArt()));
    m.receiveShadow = true;
    root.add(m);
  }
  const at = (d: number, o: number, lift = 0, yawExtra = 0) => {
    const g = new THREE.Group(),
      a = heading(d);
    g.position.set(roadX(d) + Math.cos(a) * o, roadY(d) + lift, -d - Math.sin(a) * o);
    g.rotation.y = a + yawExtra;
    root.add(g);
    return g;
  };
  const M = {
      red: lam(C.red),
      gold: lam(C.gold),
      green: lam(C.green),
      blue: lam(C.blue),
      pink: lam(C.pink),
      cream: lam(C.cream),
      wood: lam("#8a5128"),
      dark: lam("#2b2830"),
      steel: lam("#8f98a0"),
    },
    hue = [M.red, M.green, M.blue, M.pink, M.gold];
  const box = (
    p: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    m: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number,
    sh = true,
  ) => {
    const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.castShadow = sh;
    o.receiveShadow = sh;
    p.add(o);
    return o;
  };
  const far: { o: THREE.Object3D; d: number; r: number }[] = [];
  /** Same as inst, cut into 80 m lengths of road so off-screen and fogged-out lengths are skipped (camera and shadow pass). */
  const chunks = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    n: number,
    fill: (i: number) => void,
    shadow = true,
    range = 340,
  ) => {
    const bins = new Map<number, { m: number[]; c: number[] }>();
    for (let i = 0; i < n; i++) {
      sc.set(1, 1, 1);
      e.set(0, 0, 0);
      col.set("#fff");
      fill(i);
      m4.compose(pos, q.setFromEuler(e), sc);
      const k = Math.floor(-pos.z / 80);
      let b = bins.get(k);
      if (!b) bins.set(k, (b = { m: [], c: [] }));
      b.m.push(...m4.elements);
      b.c.push(col.r, col.g, col.b);
    }
    for (const [k, b] of bins) {
      const o = new THREE.InstancedMesh(g, m, b.m.length / 16);
      o.instanceMatrix.array.set(b.m);
      o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(b.c), 3);
      o.castShadow = shadow;
      if (m.transparent) o.renderOrder = -1;
      o.computeBoundingSphere();
      root.add(o);
      far.push({ o, d: k * 80 + 40, r: range });
    }
  };
  const inst = (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    n: number,
    fill: (i: number) => void,
    shadow = true,
  ) => {
    const o = new THREE.InstancedMesh(g, m, n);
    for (let i = 0; i < n; i++) {
      sc.set(1, 1, 1);
      e.set(0, 0, 0);
      col.set("#fff");
      fill(i);
      o.setMatrixAt(i, m4.compose(pos, q.setFromEuler(e), sc));
      o.setColorAt(i, col);
    }
    o.castShadow = shadow;
    if (m.transparent) o.renderOrder = -1;
    o.frustumCulled = false;
    root.add(o);
    return o;
  };
  const place = (d: number, o: number, up = 0) => {
    const a = heading(d);
    pos.set(roadX(d) + Math.cos(a) * o, ground(d, o) + up, -d - Math.sin(a) * o);
  };
  /* kerb stones, red and white */
  chunks(
    new THREE.BoxGeometry(0.3, 0.3, 2.5),
    plain("#fff"),
    760,
    (i) => {
      const d = -40 + (i >> 1) * 2.55,
        s = i % 2 ? 1 : -1;
      const a = heading(d);
      pos.set(roadX(d) + Math.cos(a) * s * 5.05, roadY(d) + 0.1, -d - Math.sin(a) * s * 5.05);
      e.y = a;
      e.x = pitch(d);
      sc.z = Math.hypot(1, (roadX(d + 1) - roadX(d - 1)) / 2, (roadY(d + 1) - roadY(d - 1)) / 2);
      col.set((i >> 1) % 2 ? C.cream : C.red);
    },
    false,
    260,
  );
  /* where the chase camera flies (wide, laptop and phone framing), so nothing tall is planted in its way */
  const fly: number[] = [];
  for (let p = 0; p <= 1; p += 0.0025) {
    const k = sample(p),
      a = heading(k.d),
      x0 = roadX(k.d) - Math.cos(a) * 1.9,
      z0 = -k.d + Math.sin(a) * 1.9;
    for (const fit of [0.96, 1.18, 1.4])
      fly.push(x0 + Math.sin(k.az + a) * k.dist * fit, z0 + Math.cos(k.az + a) * k.dist * fit);
  }
  const clear = (rad: number) => {
    for (let i = 0; i < fly.length; i += 2)
      if ((fly[i] - pos.x) ** 2 + (fly[i + 1] - pos.z) ** 2 < rad * rad) return false;
    return true;
  };
  await rest();
  /* trees */
  const spots: { d: number; o: number; s: number }[] = [];
  while (spots.length < 340) {
    const d = -30 + r() * 950,
      o = (r() < 0.5 ? -1 : 1) * (11.5 + Math.pow(r(), 1.7) * 75);
    if (d > RIVER.a - 6 && d < RIVER.b + 6) continue;
    const nearBoard =
      (o > 0 && o < 27 && d > 60 && d < 345) ||
      (d > 415 && d < 650 && Math.abs(o) < 22) ||
      (Math.abs(o) < 17 && STOPS.some((x) => Math.abs(x.d - 14 - d) < 10));
    if (nearBoard || (d > 655 && Math.abs(o) < 34)) continue;
    if (STOPS.some((s) => s.id === "about" && Math.abs(d - s.d) < 14 && o < 24 && o > 0)) continue;
    const s = 0.7 + r() * 0.9;
    place(d, o);
    if (!clear(8.4 + 2.8 * s)) continue;
    spots.push({ d, o, s });
  }
  chunks(new THREE.CylinderGeometry(0.16, 0.3, 3, 6), lam("#8a5128"), spots.length, (i) => {
    const s = spots[i];
    place(s.d, s.o, 1.4 * s.s);
    sc.setScalar(s.s);
  });
  const leaf = ["#1f8f3f", "#00843d", "#58ab35", "#e4572e", "#ffb400", "#2f9e5a"],
    blob = new THREE.IcosahedronGeometry(1.7, 1);
  {
    const p = blob.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 1 + 0.14 * Math.sin(p.getX(i) * 4) * Math.cos(p.getY(i) * 5 + p.getZ(i) * 3);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.86, p.getZ(i) * k);
    }
    blob.computeVertexNormals();
  }
  chunks(blob, lam("#fff"), spots.length * 3, (i) => {
    const s = spots[(i / 3) | 0],
      k = i % 3;
    place(s.d, s.o, (3.4 + k * 0.75) * s.s);
    pos.x += [0, 0.9, -0.8][k] * s.s;
    pos.z += [0, 0.5, 0.6][k] * s.s;
    sc.setScalar(s.s * [1.05, 0.78, 0.7][k]);
    e.y = i;
    col
      .set(leaf[(((i / 3) | 0) * 7) % 11 < 9 ? (((i / 3) | 0) * 7) % 3 : 3 + (i % 2)])
      .offsetHSL(0, 0, k * 0.035);
  });
  await rest();
  /* roadside marigolds: a leafy clump with pom-pom heads that bloom under the pointer */
  const tint = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number, i: number) => number[]) => {
    const a = g.attributes.position,
      c: number[] = [];
    for (let i = 0; i < a.count; i++) c.push(...f(a.getX(i), a.getY(i), a.getZ(i), i));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    g.deleteAttribute("uv");
    return g;
  };
  const blades = (n: number, h: number, spread: number, wd: number) => {
    const v: number[] = [],
      c: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        rr = spread * Math.sqrt((i + 0.5) / n),
        hh = h * (0.65 + 0.35 * Math.sin(i * 5.1)),
        x = Math.cos(a) * rr * 0.4,
        z = Math.sin(a) * rr * 0.4;
      v.push(
        x - Math.sin(a) * wd,
        0,
        z + Math.cos(a) * wd,
        x + Math.sin(a) * wd,
        0,
        z - Math.cos(a) * wd,
        Math.cos(a) * rr * 1.5,
        hh,
        Math.sin(a) * rr * 1.5,
      );
      c.push(0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 1, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
    g.setAttribute(
      "normal",
      new THREE.Float32BufferAttribute(
        v.map((_, i) => (i % 3 === 1 ? 1 : 0)),
        3,
      ),
    );
    return g;
  };
  const soft = (side: THREE.Side = THREE.FrontSide) => {
    const m = lam("#fff");
    m.vertexColors = true;
    m.side = side;
    return m;
  };
  const heads = [
    [0, 0.16, 0, 0.21],
    [0.27, 0.03, 0.1, 0.18],
    [-0.21, 0.05, 0.19, 0.17],
    [-0.12, 0.01, -0.25, 0.18],
  ].map(([x, y, z, k]) =>
    tint(new THREE.IcosahedronGeometry(k, 1).translate(x, y, z), (_a, b, _c, i) => {
      const v = clamp(0.72 + ((b - y) / k) * 0.3) * (((i / 3) | 0) % 2 ? 1 : 0.82);
      return [v, v * 0.96, v * 0.9];
    }),
  );
  const FN = 300,
    fl = new Float32Array(FN * 4),
    petalG = mergeGeometries(heads)!;
  const flowers = inst(
    petalG,
    soft(),
    FN,
    (i) => {
      let d = 0,
        o = 0;
      do {
        do d = -8 + r() * 830;
        while (d > RIVER.a - 3 && d < RIVER.b + 3);
        if (i < 70) d = 80 + r() * 26;
        o = (i < 70 ? 1 : r() < 0.5 ? -1 : 1) * (6.1 + r() * 2.8);
        if (i > 69 && i < 75) {
          d = [24, 24.6, 26, 27.5, 23.6][i - 70];
          o = [-6.3, -7.5, -6.4, -7.3, -8.6][i - 70];
          place(d, o, 0.5);
          break;
        }
        place(d, o, 0.5);
      } while (!clear(5.5));
      fl.set([pos.x, pos.y, pos.z, d], i * 4);
      e.y = r() * 6;
      sc.setScalar(0.85 + r() * 0.45);
      col.set(["#ffb400", "#ff8a00", "#ffc62e", "#ff6a00", C.pink][i % 5]);
    },
    false,
  );
  chunks(
    blades(15, 0.62, 0.4, 0.07),
    soft(THREE.DoubleSide),
    FN,
    (i) => {
      pos.set(fl[i * 4], fl[i * 4 + 1] - 0.52, fl[i * 4 + 2]);
      e.y = i;
      sc.setScalar(1.15);
      col.set(i % 2 ? "#2f8f3a" : "#3fa544");
    },
    false,
    170,
  );
  await rest();
  /* grass tufts and painted-white and sandstone boulders */
  const verge = (min: number, wide: number, rad: number) => {
    let d = 0,
      o = 0;
    do {
      do d = -20 + r() * 880;
      while (d > RIVER.a - 3 && d < RIVER.b + 3);
      o = (r() < 0.5 ? -1 : 1) * (min + r() * r() * wide);
      place(d, o);
    } while (!clear(rad));
  };
  chunks(
    blades(11, 0.75, 0.34, 0.06),
    soft(THREE.DoubleSide),
    620,
    () => {
      verge(5.9, 30, 4.5);
      e.y = r() * 6;
      sc.setScalar(0.7 + r() * 0.9);
      col.set(["#4f9a3c", "#7fae3a", "#c9b04a", "#3f8a45"][(r() * 4) | 0]);
    },
    false,
    130,
  );
  chunks(
    new THREE.DodecahedronGeometry(0.42, 0),
    lam("#fff"),
    170,
    () => {
      verge(6.2, 26, 5);
      e.set(r() * 0.5, r() * 6, 0);
      sc.set(0.7 + r() * 1.1, 0.45 + r() * 0.5, 0.7 + r() * 0.8);
      col.set(["#b98f6a", "#a87a58", "#cbb294", "#8f8078"][(r() * 4) | 0]);
    },
    false,
    150,
  );
  /* poles */
  const poles: number[] = [];
  for (let d = -30; d < 640; d += 34) if ((d < RIVER.a - 5 || d > RIVER.b + 5) && d < 425) poles.push(d);
  inst(new THREE.CylinderGeometry(0.1, 0.14, 8, 6), M.wood, poles.length, (i) => {
    place(poles[i], -8.4, 3.8);
  });
  inst(
    new THREE.BoxGeometry(2, 0.12, 0.12),
    M.wood,
    poles.length,
    (i) => {
      place(poles[i], -8.4, 7.3);
      e.y = heading(poles[i]);
    },
    false,
  );
  await rest();
  /* start gate */
  const swingers: { o: THREE.Object3D; d: number; a: number; v: number; id: string }[] = [],
    bells: { o: THREE.Object3D; a: number; v: number }[] = [];
  {
    const g = at(78, 0);
    for (const s of [-1, 1]) {
      box(g, 0.5, 7, 0.5, M.blue, s * 6.2, 3.5, 0);
      for (let i = 0; i < 6; i++)
        box(g, 0.56, 0.4, 0.56, i % 2 ? M.gold : M.cream, s * 6.2, 0.6 + i * 1.1, 0, false);
    }
    const t = lam("#fff", textBoard(f, "इंदौर", true, C.green, C.gold, 1024, 256));
    box(g, 12.9, 3, 0.3, [M.gold, M.gold, M.gold, M.gold, t, t], 0, 8, 0);
  }
  /* milestones and arches */
  const yrs = { delivo: "2023", tradyon: "2025", akin: "Now" } as const,
    bg = { delivo: C.red, tradyon: C.blue, akin: C.green } as const;
  for (const ro of ROLES) {
    await rest();
    const st = STOPS.find((s) => s.id === ro.id)!,
      front = ro.id !== "tradyon",
      g = at(st.d + (front ? 13 : -12), 0);
    const art = lam("#fff", archArt(f, ro.company, `${ro.title}, ${ro.start} to ${ro.end}`, bg[ro.id]));
    box(g, 14, 2.9, 0.4, [M.gold, M.gold, M.gold, M.gold, art, art], 0, 7.6, 0);
    const top = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.28, 8, 26, Math.PI), M.gold);
    top.position.set(0, 9, 0);
    top.scale.y = 0.55;
    g.add(top);
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(3, 24, 0, Math.PI),
      new THREE.MeshLambertMaterial({ color: C.pink, side: THREE.DoubleSide }),
    );
    sun.position.copy(top.position);
    sun.scale.y = 0.55;
    g.add(sun);
    for (let i = 0; i < 7; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), hue[i % 5]);
      b.position.set(-6.6 + i * 2.2, i % 6 === 0 ? 9.3 : 9.15, 0);
      if (Math.abs(b.position.x) > 3.3) g.add(b);
    }
    for (const s of [-1, 1]) {
      box(g, 1.1, 6.4, 1.1, M.cream, s * 6.5, 3.1, 0);
      for (let i = 0; i < 5; i++) box(g, 1.2, 0.42, 1.2, hue[(i + 1) % 5], s * 6.5, 0.5 + i * 1.3, 0, false);
    }
    const mg = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 0), M.gold, 96);
    for (let i = 0; i < 96; i++) {
      const k = (i / 16) | 0,
        t = (i % 16) / 16;
      mg.setMatrixAt(i, m4.makeTranslation(-6 + (k + t) * 2, 6.05 - Math.sin(t * Math.PI) * 0.75, 0.3));
      mg.setColorAt(i, col.set(i % 2 ? "#ff8a00" : "#ffd000"));
    }
    g.add(mg);
    // km stone
    const kg = at(
        st.d + (ro.id === "delivo" ? 6 : ro.id === "akin" ? 4 : -2),
        ro.id === "akin" ? -6.1 : 6,
        0,
        front ? 0 : Math.PI,
      ),
      sh = new THREE.Shape();
    sh.moveTo(-0.6, 0);
    sh.lineTo(-0.6, 1.3);
    sh.absarc(0, 1.3, 0.6, Math.PI, 0, true);
    sh.lineTo(0.6, 0);
    const kG = new THREE.ExtrudeGeometry(sh, {
      depth: 0.35,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 2,
    });
    const u = kG.attributes.uv,
      p = kG.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 1.28 + 0.5, p.getY(i) / 1.92);
    const km = new THREE.Mesh(kG, [lam("#fff", stoneArt(f, ro.company, yrs[ro.id])), M.gold]);
    km.castShadow = true;
    km.scale.setScalar(1.25);
    km.userData.act = "ring" + bells.length;
    hits.push(km);
    kg.add(km);
    bells.push({ o: km, a: 0, v: 0 });
  }
  await rest();
  /* hoardings */
  const bcol = [C.green, C.blue, C.red, C.pink, C.blue];
  for (const [i, pr] of PROJECTS.entries()) {
    await rest();
    const st = STOPS.find((s) => s.id === pr.id)!,
      s = i % 2 ? -1 : 1,
      g = at(st.d + 10.5, s > 0 ? 9 : -10.2, 0, -s * 0.3);
    for (const x of [-3.6, 3.6]) {
      box(g, 0.34, 9.6, 0.34, M.wood, x, 4, -0.3);
      const br = box(g, 0.2, 5, 0.2, M.wood, x, 1.6, -1.5, false);
      br.rotation.x = 0.55;
    }
    box(g, 9.4, 0.26, 0.26, M.wood, 0, 8.6, -0.2);
    const piv = new THREE.Group();
    piv.position.set(0, 8.5, 0.1);
    g.add(piv);
    const art = lam("#fff", boardArt(f, pr.id, pr.short, pr.metric.value, pr.client, bcol[i], i)),
      b = box(piv, 9, 5.4, 0.22, [M.gold, M.gold, M.gold, M.gold, art, M.wood], 0, -3, 0);
    b.userData.act = "board" + swingers.length;
    hits.push(b);
    for (const x of [-3.4, 3.4]) box(piv, 0.08, 0.5, 0.08, M.steel, x, -0.15, 0, false);
    for (let k = -2; k <= 2; k++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 10, 1, true), M.red);
      c.position.set(k * 1.9, 8.9, 0.7);
      g.add(c);
      const l = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 8, 6),
        new THREE.MeshBasicMaterial({ color: "#fff0b0" }),
      );
      l.position.set(k * 1.9, 8.75, 0.72);
      g.add(l);
    }
    swingers.push({ o: piv, d: st.d + 10.5, a: 0, v: 0, id: pr.id });
  }
  await rest();
  /* bridge */
  {
    const g = new THREE.Group();
    root.add(g);
    for (let d = RIVER.a - 2; d < RIVER.b + 2; d += 4)
      for (const s of [-1, 1]) {
        const b = at(d, s * 5.6);
        box(b, 0.24, 4.2, 0.24, M.red, 0, 2, 0);
        const n = box(b, 0.18, 5.3, 0.18, M.red, 0, 2.05, -2, false);
        n.rotation.x = 0.74 * (((d / 4) | 0) % 2 ? 1 : -1);
        box(b, 0.26, 0.26, 4.2, M.gold, 0, 4.1, -2);
        box(b, 0.2, 0.16, 4.2, M.cream, 0, 1, -2, false);
        if (((d - RIVER.a + 2) / 4) % 3 === 0) box(b, 1.4, 16, 1.4, M.cream, -s * 1, -8.4, 0);
      }
    const w = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 62),
      new THREE.ShaderMaterial({
        uniforms: {
          t: { value: 0 },
          a: { value: new THREE.Color("#0a6ec0") },
          b: { value: new THREE.Color("#8fdcf0") },
        },
        vertexShader:
          "varying vec2 v; void main(){ v=(modelMatrix*vec4(position,1.)).xz; gl_Position=projectionMatrix*viewMatrix*vec4(v.x,(modelMatrix*vec4(position,1.)).y,v.y,1.); }",
        fragmentShader:
          "varying vec2 v; uniform float t; uniform vec3 a,b; void main(){ vec2 p=v*vec2(.16,.34); float r=1e3; vec2 c=floor(p); c.x+=0.; float o=mod(c.y,2.)*.5; vec2 q=vec2(fract(p.x+o+sin(t*.4)*.1)-.5,fract(p.y)); float l=length(q-vec2(0.,0.)); float m=smoothstep(.05,.0,abs(l-.45))+smoothstep(.05,.0,abs(l-.25)); gl_FragColor=vec4(mix(a,b,clamp(m,0.,1.)*.8),1.);\n#include <colorspace_fragment>\n }",
      }),
    );
    w.rotation.x = -Math.PI / 2;
    w.position.set(roadX(214), -6.4, -214);
    g.add(w);
    w.name = "water";
  }
  await rest();
  /* town */
  const free = (d: number, o: number) => {
    place(d, o);
    return clear(11.5);
  };
  const hs: { d: number; o: number; w: number; h: number; c: string }[] = [];
  for (let d = 652; d < 900; d += 9.5)
    for (const s of [-1, 1])
      for (let k = 0; k < 2; k++)
        if (Math.abs(d - 792) > 6 || k) {
          if (d > 805 && d < 828 && !k) continue;
          const o = s * (14 + k * 13 + r() * 2);
          if (!free(d, o)) continue;
          hs.push({
            d,
            o,
            w: 7 + r() * 2.4,
            h: 4 + r() * 4 + k * 3,
            c: ["#ff8fbd", "#ffc94a", "#49b0dd", "#7fc65a", "#f2704e", C.cream][(r() * 6) | 0],
          });
        }
  const unit = new THREE.BoxGeometry(1, 1, 1);
  chunks(unit, lam("#fff"), hs.length, (i) => {
    const h = hs[i];
    place(h.d, h.o, h.h / 2 - 0.3);
    sc.set(7, h.h, h.w);
    e.y = heading(h.d);
    col.set(h.c);
  });
  chunks(
    unit,
    lam("#fff"),
    hs.length,
    (i) => {
      const h = hs[i];
      place(h.d, h.o, h.h - 0.1);
      sc.set(7.5, 0.3, h.w + 0.5);
      e.y = heading(h.d);
      col.set(HUES[i % 5]);
    },
    false,
  );
  const win = new THREE.MeshBasicMaterial({ color: "#ffd98a" }),
    wn: number[][] = [];
  hs.forEach((h, i) => {
    for (let y = 1.6; y < h.h - 0.8; y += 2.1) for (const z of [-1, 1]) wn.push([i, y, z]);
  });
  chunks(
    unit,
    win,
    wn.length,
    (i) => {
      const [k, y, z] = wn[i],
        h = hs[k],
        s = Math.sign(h.o);
      place(h.d + z * h.w * 0.25, h.o - s * 3.5, y);
      sc.set(0.12, 1.15, 1);
      e.y = heading(h.d);
      col.set((i * 7) % 5 ? "#ffd98a" : "#6b4a50");
    },
    false,
  );
  /* string lights over the town road */
  const LN = 26 * 22,
    strings = inst(
      new THREE.SphereGeometry(0.13, 6, 5),
      new THREE.MeshBasicMaterial(),
      LN,
      (i) => {
        const k = (i / 26) | 0,
          t = (i % 26) / 25,
          d = 652 + k * 10;
        const a = heading(d),
          o = -10 + t * 20;
        pos.set(
          roadX(d) + Math.cos(a) * o,
          roadY(d) + 8.6 - Math.sin(t * Math.PI) * 1.7,
          -d - Math.sin(a) * o + (t * 6 - 3),
        );
        col.set(HUES[i % 5]);
      },
      false,
    );
  await rest();
  /* market carts with striped awnings along the town street */
  {
    const berry = new THREE.IcosahedronGeometry(0.17, 1),
      tyre = new THREE.TorusGeometry(0.42, 0.06, 6, 14),
      lampM = new THREE.MeshBasicMaterial({ color: "#ffe2a0" }),
      bulbG = new THREE.SphereGeometry(0.1, 8, 6);
    let n = 0;
    for (let d = 662; d < 800; d += 8.5)
      for (const s of [-1, 1]) {
        const dd = d + (s > 0 ? 3 : 0),
          o = s * ((s > 0 ? 9.4 : 10.8) + r() * 1.4);
        place(dd, o);
        if (!clear(s > 0 ? 8.5 : 6.4) || Math.abs(dd - 797) < 7) continue;
        const g = at(dd, o, -0.1, s * 0.12),
          h = hue[n % 5],
          fr = [M.gold, M.red, M.green, M.pink][(n * 3) % 4];
        n++;
        box(g, 1.3, 0.5, 2.5, h, 0, 0.98, 0);
        box(g, 1.42, 0.1, 2.62, M.cream, 0, 1.27, 0, false);
        for (const z of [-0.8, 0.8])
          for (const x of [-0.7, 0.7]) {
            const w = new THREE.Mesh(tyre, M.dark);
            w.position.set(x, 0.46, z);
            w.rotation.y = Math.PI / 2;
            g.add(w);
          }
        for (const z of [-1.15, 1.15])
          for (const x of [-0.58, 0.58]) box(g, 0.07, 1.5, 0.07, M.wood, x, 2, z, false);
        for (let k = 0; k < 6; k++) {
          const m = k % 2 ? M.cream : h;
          const a = box(g, 1.9, 0.07, 0.46, m, 0, 2.76, -1.15 + k * 0.46);
          a.rotation.z = s * 0.16;
          box(g, 0.05, 0.3, 0.46, m, -s * 0.93, 2.46, -1.15 + k * 0.46, false);
        }
        for (let k = 0; k < 14; k++) {
          const b = new THREE.Mesh(berry, k < 7 ? fr : k % 2 ? M.gold : M.green),
            ly = k % 7 > 4 ? 1 : 0;
          b.position.set(
            ((k % 7) % 2) * 0.32 - 0.16,
            1.45 + ly * 0.26,
            (k < 7 ? -0.6 : 0.6) + (((k % 7) % 5) - 2) * 0.2,
          );
          g.add(b);
        }
        const l = new THREE.Mesh(bulbG, lampM);
        l.position.set(-s * 0.5, 2.4, 0);
        g.add(l);
      }
  }
  /* a rangoli and rows of clay lamps lead up to the toll */
  const flameM = new THREE.MeshBasicMaterial({ color: "#ffd66b" });
  {
    const lampAt: [number, number][] = [];
    for (let d = 724; d < 838; d += 1.35)
      for (const s of [-1, 1]) if (Math.abs(d - 808) > 4) lampAt.push([d, s * 5.75]);
    for (let k = 0; k < 14; k++)
      lampAt.push([797 + Math.cos(k * 0.449) * 2.75, -8.9 + Math.sin(k * 0.449) * 2.75]);
    const bowl = new THREE.CylinderGeometry(0.2, 0.1, 0.13, 10),
      flame = new THREE.SphereGeometry(0.085, 7, 6).scale(0.8, 1.9, 0.8);
    chunks(
      bowl,
      lam("#c65a2a"),
      lampAt.length,
      (i) => {
        place(...lampAt[i], 0.1);
        pos.y = Math.max(pos.y, roadY(lampAt[i][0]) - 0.02);
      },
      false,
      130,
    );
    chunks(
      flame,
      flameM,
      lampAt.length,
      (i) => {
        place(...lampAt[i], 0.29);
        pos.y = Math.max(pos.y, roadY(lampAt[i][0]) + 0.17);
      },
      false,
      200,
    );
    const rg = new THREE.Mesh(
      new THREE.CircleGeometry(2.45, 40),
      new THREE.MeshBasicMaterial({
        map: rangoliArt(),
        transparent: true,
        depthWrite: false,
        color: "#e8d6d8",
      }),
    );
    const rh = at(797, -8.9, 0.02);
    rg.rotation.x = -Math.PI / 2;
    rh.add(rg);
  }
  await rest();
  /* toll plaza */
  const tg0 = at(808, 0),
    tm = new THREE.MeshBasicMaterial({
      color: "#fff0d8",
      map: textBoard(f, "Toll plaza", false, C.red, C.gold, 1536, 256),
    }),
    tube = new THREE.MeshBasicMaterial({ color: "#fff3c4" });
  box(tg0, 20, 0.5, 6, M.gold, 0, 6.6, 0);
  for (const z of [-2, 0, 2]) box(tg0, 18, 0.08, 0.16, tube, 0, 6.32, z, false);
  for (let i = 0; i < 25; i++)
    for (const y of [6.72, 9.5]) {
      const b = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 6, 5),
        new THREE.MeshBasicMaterial({ color: i % 2 ? "#fff0b0" : "#ffc24a" }),
      );
      b.position.set(-10 + i / 1.2, y, 3.2);
      tg0.add(b);
    }
  box(tg0, 20.4, 2.6, 0.3, [M.gold, M.gold, M.gold, M.gold, tm, tm], 0, 8.1, 3);
  for (const x of [-9, -5.6, 5.6, 9]) for (const z of [-2.4, 2.4]) box(tg0, 0.4, 6.6, 0.4, M.blue, x, 3.2, z);
  for (const s of [-1, 1]) {
    box(tg0, 2, 3, 2.6, s < 0 ? M.pink : M.green, s * 7.2, 1.5, 0);
    box(tg0, 2.06, 1.1, 2, win, s * 7.2, 2, 0, false);
  }
  const gate = new THREE.Group();
  gate.position.set(-5.3, 1.3, 2.2);
  tg0.add(gate);
  for (let i = 0; i < 10; i++) box(gate, 1.02, 0.24, 0.16, i % 2 ? M.cream : M.red, 0.5 + i * 1.02, 0, 0);
  box(tg0, 0.6, 1.4, 0.6, M.gold, -5.4, 0.7, 2.2);
  await rest();
  /* clouds */
  const cm = new THREE.MeshBasicMaterial({
      map: cloudArt(),
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity: 1,
    }),
    clouds: THREE.Sprite[] = [];
  for (let i = 0; i < 16; i++) {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: cm.map, transparent: true, depthWrite: false, fog: false }),
    );
    const d = 60 + i * 56;
    s.position.set(roadX(d) + (i % 2 ? 1 : -1) * (40 + r() * 70), roadY(d) + 34 + r() * 26, -d - 60);
    s.scale.set(34, 17, 1).multiplyScalar(0.8 + r() * 0.8);
    root.add(s);
    clouds.push(s);
  }
  /* a cow or two */
  for (const [d, o, yw] of [
    [102, 9.5, 2.4],
    [250, -9, 1],
    [598, -8.4, 0.6],
    [688, 8, 2.2],
  ] as const) {
    const g = at(d, o, 0, yw);
    g.position.y = ground(d, o);
    const cw = o > 0 ? M.cream : lam("#c98a5a");
    box(g, 0.8, 0.8, 1.7, cw, 0, 1.15, 0);
    box(g, 0.44, 0.5, 0.62, cw, 0, 1.6, -1.1);
    box(g, 0.3, 0.3, 0.5, M.wood, 0, 1.65, 0.1, false);
    for (const x of [-0.28, 0.28]) {
      for (const z of [-0.65, 0.65]) box(g, 0.18, 0.8, 0.18, cw, x, 0.4, z);
      const h = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.4, 6), M.pink);
      h.position.set(x * 0.7, 2, -1);
      h.rotation.z = -x;
      g.add(h);
    }
    const gl = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 6, 14), M.gold);
    gl.position.set(0, 1.45, -0.72);
    g.add(gl);
  }
  await rest();
  mergeStatic(
    root,
    new Set<THREE.Object3D>([terr, gate, ...swingers.map((x) => x.o), ...bells.map((b) => b.o)]),
    90,
  );
  for (const c of root.children)
    if (c instanceof THREE.Mesh && !(c instanceof THREE.InstancedMesh) && c !== terr) {
      c.geometry.computeBoundingSphere();
      const b = c.geometry.boundingSphere!;
      if (b.radius < 200) far.push({ o: c, d: -b.center.z - c.position.z, r: 300 + b.radius });
    }
  for (const g of [gate, ...swingers.map((x) => x.o)]) mergeStatic(g, new Set(), 0, true);
  return {
    root,
    flowers,
    fl,
    FN,
    swingers,
    bells,
    strings,
    LN,
    gate,
    flameM,
    clouds,
    hits,
    far,
    water: root.getObjectByName("water") as THREE.Mesh,
    win,
  };
}
export const clamp01 = clamp;
