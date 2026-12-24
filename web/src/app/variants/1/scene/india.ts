import * as THREE from "three";
import { PROJECTS } from "../../_shared/content";
import { TIMELINE } from "../../_shared/story";
import { INDIA, INDORE, LAND } from "./geo";
import {
  BLUE,
  CREAM,
  INK,
  RED,
  TEAL,
  YELLOW,
  box,
  canvasTexture,
  clamp,
  damp,
  flow,
  group,
  grow,
  light,
  mesh,
  own,
  paint,
  pop,
  rng,
  sign,
  tube,
  touchable,
  words,
  type Ctx,
  type World,
} from "./kit3d";

const K = 0.24;
/** Degrees to the flat map: x east, z south, Indore in the middle. */
const at = (lon: number, lat: number): [number, number] => [
  (lon - INDORE[0]) * K * 0.93,
  -(lat - INDORE[1]) * K,
];
const KIND = { work: RED, project: BLUE, study: TEAL } as const;
const shortName = (t: (typeof TIMELINE)[number]) => PROJECTS.find((p) => p.id === t.id)?.short ?? t.label;

/** About: India from above, with the years laid over it as a ribbon that ends in Indore. */
export function india(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#ffe0a6");
  const sun = light(scene, { sky: "#fffaf0", ground: "#e8b878", hemi: 1.75, power: 2.3, pos: [-6, 10, 4] });
  const r = rng(5);
  const outline = (p: number[]) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < p.length; i += 2) {
      const [x, z] = at(p[i], p[i + 1]);
      pts.push(new THREE.Vector3(x, -z, 0));
    }
    const s = new THREE.Shape();
    new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.4)
      .getPoints(pts.length * 4)
      .forEach((a, i) => (i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y)));
    return s;
  };
  const slab = (p: number[], depth: number, top: THREE.Material, edge: THREE.Material, bevel = 0.04) => {
    const g = new THREE.ExtrudeGeometry(outline(p), {
      depth,
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: 0.04,
      bevelSegments: 3,
    });
    g.rotateX(-Math.PI / 2);
    const o = mesh(g, [top, edge]);
    scene.add(o);
    return o;
  };

  // the sea is printed paper with depth lines around the coast
  const S = 60,
    sea = canvasTexture(1024, 1024, (g, w) => {
      g.fillStyle = "#ffe0a6";
      g.fillRect(0, 0, w, w);
      const line = (p: number[], width: number, col: string) => {
        g.lineWidth = width;
        g.strokeStyle = col;
        g.lineJoin = "round";
        g.beginPath();
        for (let i = 0; i < p.length; i += 2) {
          const [x, z] = at(p[i], p[i + 1]);
          g.lineTo(w / 2 + (x / S) * w, w / 2 + (z / S) * w);
        }
        g.closePath();
        g.stroke();
      };
      for (const [n, c] of [
        [52, "#ffd994"],
        [34, "#ffd083"],
        [18, "#fdc673"],
      ] as const)
        for (const p of [INDIA, LAND[2], LAND[6]]) line(p, n, c);
    });
  const floor = mesh(
    new THREE.PlaneGeometry(S, S),
    own("#ffffff", { map: sea, roughness: 0.95 }),
    0,
    0,
    0,
    false,
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  slab(LAND[2], 0.03, paint("#f5cf8d", 0.95), paint("#e3b06a", 0.95), 0.02);
  slab(LAND[6], 0.14, paint("#f59a53", 0.9), paint("#c96a33", 0.9));
  const TOP = 0.36;
  slab(INDIA, TOP - 0.08, own("#f47b45", { roughness: 0.85 }), paint("#c4502b", 0.85));

  // a line of folded paper for the Himalaya, and rivers cut into the land
  const crest = new THREE.CatmullRomCurve3(
    [
      [73.6, 35.6],
      [77.5, 33.4],
      [79.8, 30.8],
      [83.5, 29],
      [88, 28.2],
      [92.5, 28.4],
      [96, 28.8],
    ].map(([a, b]) => {
      const [x, z] = at(a, b);
      return new THREE.Vector3(x, 0.1, z);
    }),
  );
  const N = 58,
    peak = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.34, 0.62, 4).translate(0, 0.31, 0),
      own("#fff3df", { flatShading: true, roughness: 0.9 }),
      N,
    ),
    o = new THREE.Object3D();
  peak.castShadow = peak.receiveShadow = true;
  for (let i = 0; i < N; i++) {
    crest.getPoint((i + 0.5) / N, o.position);
    o.position.x += (r() - 0.5) * 0.34;
    o.position.z += (r() - 0.6) * 0.5;
    o.rotation.y = r() * 1.6;
    const s = 0.55 + r() * 0.65;
    o.scale.set(s, s * (0.8 + r() * 0.6), s);
    o.updateMatrix();
    peak.setMatrixAt(i, o.matrix);
  }
  scene.add(peak);
  const river = (p: [number, number][]) =>
    scene.add(
      tube(
        p.map(([a, b]) => {
          const [x, z] = at(a, b);
          return [x, TOP - 0.018, z] as [number, number, number];
        }),
        0.032,
        paint("#ffd9a0", 0.8),
        0.5,
      ),
    );
  river([
    [78.6, 30],
    [79.5, 27.6],
    [82, 25.4],
    [85.2, 25.6],
    [87.8, 24.6],
    [88.2, 22.4],
  ]);
  river([
    [81.6, 22.8],
    [78, 22.6],
    [75, 22.1],
    [72.9, 21.6],
  ]);
  river([
    [74, 19.9],
    [77.5, 19],
    [80.6, 17.6],
    [81.8, 16.6],
  ]);

  // Indore
  const home = touchable(group(scene, 0, TOP, 0), () => run.start(TIMELINE.length - 1), "Indore");
  home.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 10), paint(INK), 0, 0.47, 0));
  home.add(mesh(new THREE.SphereGeometry(0.15, 24, 18), own(RED, { roughness: 0.25 }), 0, 1, 0));
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 0.26, 48),
    new THREE.MeshBasicMaterial({ color: CREAM, transparent: true, depthWrite: false }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  home.add(ring);

  const here = sign(ctx, "Indore", { h: 0.4, bg: INK, fg: CREAM });
  here.position.set(0.72, 0.72, 0);
  here.rotation.x = -0.5;
  home.add(here);

  // the ribbon of years
  const path = new THREE.CatmullRomCurve3(
    [
      [-5.2, 0.5, 4.1],
      [-3.6, 0.55, 3.75],
      [-1.2, 0.95, 3.65],
      [1.4, 0.95, 3.5],
      [3.3, 0.6, 3],
      [4.1, 0.55, 2.3],
      [3.1, 0.75, 1.55],
      [1.1, 0.95, 1.55],
      [-1.2, 0.9, 1.6],
      [-3.0, 0.6, 1.0],
      [-3.35, 0.6, -0.6],
      [-2.2, 0.85, -1.35],
      [-0.4, 1.0, -1.3],
    ].map((p) => new THREE.Vector3(...(p as [number, number, number]))),
    false,
    "catmullrom",
    0.5,
  );
  const L = 260,
    HALF = 0.24,
    pos: number[] = [],
    col: number[] = [],
    idx: number[] = [],
    p = new THREE.Vector3(),
    d = new THREE.Vector3(),
    c = new THREE.Color();
  const SPOT = [0.075, 0.18, 0.285, 0.385, 0.585, 0.68, 0.835, 0.985]; // where each item stands on the ribbon
  const tint = (u: number) => (u < 0.47 ? RED : u < 0.625 ? YELLOW : TEAL);
  for (let i = 0; i <= L; i++) {
    const u = i / L;
    path.getPointAt(u, p);
    path.getTangentAt(u, d);
    c.set(tint(u));
    for (const s of [-1, 1]) {
      pos.push(p.x - d.z * HALF * s, p.y, p.z + d.x * HALF * s);
      col.push(c.r, c.g, c.b);
    }
    if (i < L) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  rg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  rg.setIndex(idx);
  rg.computeVertexNormals();
  scene.add(mesh(rg, own("#ffffff", { vertexColors: true, side: THREE.DoubleSide, roughness: 0.6 })));
  for (const [text, u, fg] of [
    ["2023", 0.02, CREAM],
    ["2024", 0.5, INK],
    ["2025", 0.645, CREAM],
  ] as const) {
    const w = words(ctx, text, 0.4, fg, true);
    path.getPointAt(u + 0.012, p);
    path.getTangentAt(u + 0.012, d);
    w.position.copy(p).y += 0.02;
    w.rotation.z = d.x < 0 ? Math.atan2(-d.z, d.x) + Math.PI : Math.atan2(-d.z, d.x);
    scene.add(w);
  }

  const flags = TIMELINE.map((t, i) => {
    path.getPointAt(SPOT[i], p);
    const g = touchable(group(scene, p.x, p.y, p.z), () => run.start(i), t.label),
      s = sign(ctx, shortName(t), { h: 0.62, sub: t.to ? `${t.at} – ${t.to}` : t.at, post: 0.34, bg: CREAM });
    s.rotation.x = -0.5;
    const cap = box(s.userData.width as number, 0.09, 0.1, paint(KIND[t.kind]), 0, 0.98, 0, 0.03);
    s.add(cap);
    g.add(s);
    return { g, s, k: 0 };
  });

  // a paper plane reads the ribbon
  const plane = group(scene),
    wing = new THREE.BufferGeometry();
  wing.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [
        0, 0, 0.42, -0.3, 0.07, -0.3, -0.03, 0, -0.3, 0, 0, 0.42, 0.03, 0, -0.3, 0.3, 0.07, -0.3, 0, 0, 0.42,
        -0.03, 0, -0.3, 0, -0.15, -0.26, 0, 0, 0.42, 0, -0.15, -0.26, 0.03, 0, -0.3,
      ],
      3,
    ),
  );
  wing.computeVertexNormals();
  plane.add(mesh(wing, own("#ffffff", { side: THREE.DoubleSide, flatShading: true })));

  const run = flow(
    ctx,
    1,
    TIMELINE.map((_, i) => 0.4 + i * 1.05),
    0.4 + TIMELINE.length * 1.05,
    3.5,
  );
  let u0 = 0;
  return {
    scene,
    sun,
    shade: 7.5,
    poses: [{ at: [-0.45, 0.3, 0.75], yaw: 0.04, pitch: 0.92, box: [11.9, 7.9] }],
    tall: [{ box: [11.2, 7.4], at: [-0.45, 0.3, 0.9] }],
    exit: [0, TOP + 0.2, 0],
    hits: () => [...flags.map((f) => f.g), home],
    act: (_l, k) => run.start(Number(k ?? 0)),
    update(dt, t, local, cam) {
      const u = run.tick(dt, Math.abs(local) < 0.4),
        k = clamp((u - 0.4) / 1.05, -0.6, TIMELINE.length - 1),
        i = Math.max(0, Math.floor(k)),
        f = clamp(k - i),
        to = SPOT[i] + ((SPOT[i + 1] ?? SPOT[i]) - SPOT[i]) * f * f * (3 - 2 * f);
      u0 = damp(u0, to, 7, dt);
      path.getPointAt(clamp(u0), p);
      path.getPointAt(clamp(u0 + 0.012), d);
      plane.position.copy(p);
      plane.position.y += 0.42 + Math.sin(t * 3) * 0.04;
      d.y += 0.42;
      if (d.distanceToSquared(plane.position) > 1e-4) plane.lookAt(d);
      flags.forEach((g, n) => {
        // all of them stand; the one the plane has reached jumps up
        const now = Math.round(k) === n && Math.abs(local) < 0.4;
        g.k = damp(g.k, now ? 1 : 0, 9, dt);
        g.s.position.y = g.k * 0.16;
        g.s.scale.setScalar(1 + g.k * 0.16);
        g.s.rotation.y = Math.atan2(cam.position.x - g.g.position.x, cam.position.z - g.g.position.z) * 0.8;
      });
      const w = (t * 0.5) % 1;
      ring.scale.setScalar(1 + w * 2.6);
      (ring.material as THREE.Material).opacity = 1 - w;
      grow(home, pop(local + 1, 0.3, 0.6) || 0.01);
    },
  };
}
