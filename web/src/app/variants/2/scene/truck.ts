import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeStatic } from "./merge";
import { SKILLS } from "../../_shared/content";
import {
  C,
  HUES,
  crownArt,
  doorArt,
  hubArt,
  plankArt,
  sackArt,
  sideArt,
  stripArt,
  tailArt,
  type Fonts,
} from "./paint";

const std = (color: string, rough = 0.55, metal = 0, map?: THREE.Texture) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, map: map ?? null });

export type Swing = {
  pivot: THREE.Object3D;
  len: number;
  a: number;
  v: number;
  b: number;
  w: number;
  k: number;
};

/** Truck faces -Z, origin on the road under its middle. */
export function buildTruck(f: Fonts) {
  const root = new THREE.Group(),
    body = new THREE.Group();
  root.add(body);
  const M = {
    red: std(C.red),
    gold: std(C.gold),
    green: std(C.green),
    blue: std(C.blue),
    pink: std(C.pink),
    cream: std(C.cream),
    tyre: std("#211f25", 0.9),
    dark: std("#2b2830", 0.8),
    chrome: std("#f3efe6", 0.16, 1),
    brass: std("#e2a93a", 0.24, 1),
    wood: std("#a8642c", 0.8),
    glass: std("#17313d", 0.08, 0.3),
    lamp: new THREE.MeshBasicMaterial({ color: "#fff6d0" }),
    tail: new THREE.MeshBasicMaterial({ color: "#ff2a2a" }),
    canvas: std("#3f7d54", 0.95),
    rubber: std("#1b1a1e", 0.5),
  };
  const hues = [M.red, M.green, M.blue, M.pink, M.gold];
  const add = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D = body,
    shadow = true,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    parent.add(m);
    return m;
  };
  const box = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number,
    p?: THREE.Object3D,
    sh = true,
  ) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p, sh);
  const strip = (bg: string, rep: number) => {
    const t = stripArt(bg);
    t.repeat.set(rep, 1);
    return std("#fff", 0.55, 0, t);
  };
  const hits: THREE.Object3D[] = [];
  const act = (o: THREE.Object3D, name: string) => {
    o.userData.act = name;
    hits.push(o);
    return o;
  };
  const inLamp = new THREE.MeshBasicMaterial({ color: "#ffe9b0" });

  // chassis
  box(1.1, 0.24, 8.2, M.dark, 0, 0.86, 0.2);
  const sBlue = strip(C.blue, 5),
    sRed = strip(C.red, 5),
    sGreen = strip(C.green, 2),
    sPink = strip(C.pink, 2);
  const face = (m: THREE.Material, base: THREE.Material) => [m, m, base, base, m, m];
  box(2.74, 0.36, 5.7, [sBlue, sBlue, M.dark, M.dark, sPink, sPink], 0, 1.06, 1.42);
  // cargo body
  const side = sideArt(f),
    sideMat = std("#fff", 0.5, 0, side),
    Z0 = -1.35,
    Z1 = 4.2,
    L = Z1 - Z0,
    H = 2.75,
    Y = 1.24,
    W = 2.7;
  const inside = std("#fff", 0.75, 0, plankArt(false)),
    back = std("#fff", 0.75, 0, plankArt(true));
  inside.emissive.set("#ffb060");
  inside.emissiveMap = inside.map;
  inside.emissiveIntensity = 0;
  back.emissive.set("#ffb060");
  back.emissiveMap = back.map;
  back.emissiveIntensity = 0;
  box(W, 0.1, L, M.wood, 0, Y + 0.05, (Z0 + Z1) / 2);
  box(0.09, H, L, [sideMat, inside, M.gold, M.gold, M.gold, M.gold], W / 2, Y + H / 2, (Z0 + Z1) / 2);
  box(0.09, H, L, [inside, sideMat, M.gold, M.gold, M.gold, M.gold], -W / 2, Y + H / 2, (Z0 + Z1) / 2);
  box(W, H, 0.09, [M.wood, M.wood, M.wood, M.wood, back, M.wood], 0, Y + H / 2, Z0);
  box(W + 0.1, 0.1, L + 0.05, M.red, 0, Y + H + 0.05, (Z0 + Z1) / 2);
  // tarpaulin load on the roof, roped down
  const tarp = add(
    new RoundedBoxGeometry(W - 0.25, 0.85, L - 0.7, 3, 0.36),
    M.canvas,
    0,
    Y + H + 0.42,
    (Z0 + Z1) / 2,
  );
  {
    const p = tarp.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i),
        x = p.getX(i);
      if (p.getY(i) > 0) p.setY(i, p.getY(i) + Math.sin(z * 2.4) * 0.09 + Math.cos(x * 3 + z) * 0.06);
    }
    tarp.geometry.computeVertexNormals();
  }
  for (let i = 0; i < 5; i++) {
    const r = add(
      new THREE.TorusGeometry(1.24, 0.03, 5, 18, Math.PI),
      M.cream,
      0,
      Y + H + 0.08,
      Z0 + 0.9 + i * 0.95,
      body,
      false,
    );
    r.scale.y = 0.72;
  }
  // turned corner posts and top rails
  const bead = new THREE.SphereGeometry(0.12, 10, 8),
    beads: [number, number, number, number][] = [];
  for (const x of [-1, 1])
    for (const z of [Z0, Z1 + 0.02])
      for (let i = 0; i < 12; i++) beads.push([x * (W / 2 + 0.05), Y + 0.12 + i * 0.235, z, i % 5]);
  for (const x of [-1, 1])
    for (let i = 0; i < 9; i++) beads.push([x * (W / 2 + 0.04), Y + H + 0.18, Z0 + (i / 8) * L, (i + 1) % 5]);
  const im = new THREE.InstancedMesh(bead, std("#fff", 0.4), beads.length),
    m4 = new THREE.Matrix4(),
    col = new THREE.Color();
  beads.forEach((b, i) => {
    im.setMatrixAt(i, m4.makeTranslation(b[0], b[1], b[2]));
    im.setColorAt(i, col.set(HUES[b[3]]));
  });
  im.castShadow = true;
  im.frustumCulled = false;
  body.add(im);
  // rear doors: one painting split over two leaves
  const tailA = tailArt(f, false),
    tailB = tailArt(f, true),
    doorMat = std("#fff", 0.5, 0, tailA),
    doors: THREE.Group[] = [];
  doorMat.emissive.set("#ffe3b8");
  doorMat.emissiveMap = tailA;
  doorMat.emissiveIntensity = 0;
  for (const s of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(s * (W / 2), Y, Z1 + 0.02);
    body.add(piv);
    const g = new THREE.BoxGeometry(W / 2, H, 0.08),
      uv = g.attributes.uv;
    for (let i = 16; i < 20; i++) uv.setX(i, uv.getX(i) * 0.5 + (s < 0 ? 0 : 0.5));
    const leaf = add(g, [M.gold, M.gold, M.gold, M.gold, doorMat, inside], (-s * W) / 4, H / 2, 0, piv);
    act(leaf, "doors");
    for (const y of [0.6, H - 0.6])
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 8), M.chrome, 0, y, 0.05, piv, false);
    add(
      new THREE.TorusGeometry(0.09, 0.022, 6, 14),
      M.chrome,
      -s * (W / 2 - 0.14),
      H * 0.27,
      0.07,
      piv,
      false,
    );
    doors.push(piv);
  }
  for (let i = 0; i < 9; i++)
    add(
      new THREE.SphereGeometry(0.06, 8, 6),
      inLamp,
      -1.15 + i * 0.2875,
      Y + H - 0.16 - Math.sin((i / 8) * Math.PI) * 0.16,
      Z1 - 0.35,
      body,
      false,
    );
  // sacks and crates: one per skill group
  const loads = SKILLS.map((g, i) => {
    const art = std("#fff", 0.85, 0, sackArt(f, g.title, i)),
      crate = i % 2 === 1,
      s = i < 3 ? 0.8 : 0.98,
      grp = new THREE.Group();
    const geo = crate
      ? new THREE.BoxGeometry(s, s, s)
      : new RoundedBoxGeometry(s, s * 1.02, s * 0.86, 4, 0.22);
    if (!crate) {
      const p = geo.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const y = p.getY(k) / s;
        p.setX(k, p.getX(k) * (1.05 - y * 0.16));
      }
      geo.computeVertexNormals();
    }
    const m = add(geo, art, 0, 0, 0, grp);
    act(m, "load" + i);
    if (!crate) {
      const neck = add(new THREE.ConeGeometry(0.2, 0.26, 8, 1, true), M.cream, 0, s * 0.56, 0, grp, false);
      neck.rotation.x = Math.PI;
    }
    const x = i < 3 ? (i - 1) * 0.86 : (i - 3.5) * 1.08,
      y = Y + 0.1 + (i < 3 ? s / 2 : 0.82 + s / 2),
      z = 3.42 - (i < 3 ? 0 : 0.12);
    grp.position.set(x, y, z);
    body.add(grp);
    art.emissive.set("#ffcf90");
    art.emissiveMap = art.map;
    art.emissiveIntensity = 0;
    return { grp, art, x, y, z, k: 0, v: 0, t: 0 };
  });
  for (let i = 0; i < 6; i++)
    add(
      new RoundedBoxGeometry(0.84, 0.86, 0.8, 2, 0.2),
      i % 2 ? M.wood : std("#cfae74", 0.9),
      ((i % 3) - 1) * 0.86,
      Y + 0.55 + Math.floor(i / 3) * 0.86,
      2.3,
      body,
      false,
    );

  // rear bumper, plate, lamps, chains, mudflaps
  box(2.85, 0.34, 0.18, face(sRed, M.dark), 0, 0.86, 4.34);
  for (const s of [-1, 1]) {
    add(
      new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16),
      M.tail,
      s * 1.16,
      0.88,
      4.45,
      body,
      false,
    ).rotation.x = Math.PI / 2;
    const o = add(new THREE.TorusGeometry(0.14, 0.03, 8, 18), M.chrome, s * 1.16, 0.88, 4.47, body, false);
    o.castShadow = false;
  }
  const swings: Swing[] = [];
  const hang = (x: number, y: number, z: number, len: number, k = 1, parent: THREE.Object3D = body) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    parent.add(pivot);
    swings.push({ pivot, len, a: 0, v: 0, b: 0, w: 0, k });
    return pivot;
  };
  const door = doorArt(f),
    flapMat = std("#fff", 0.8, 0, door);
  for (const s of [-1, 1]) {
    const p = hang(s * 0.98, 0.72, 4.1, 0.6, 0.6);
    box(0.62, 0.5, 0.03, [M.rubber, M.rubber, M.rubber, M.rubber, flapMat, M.rubber], 0, -0.26, 0, p);
  }
  const link = new THREE.TorusGeometry(0.045, 0.014, 5, 8),
    tassel = new THREE.ConeGeometry(0.07, 0.24, 8);
  for (let i = 0; i < 9; i++) {
    const p = hang(-1.0 + i * 0.25, 0.68, 4.4, 0.34);
    for (let k = 0; k < 3; k++) {
      const l = add(link, M.chrome, 0, -0.04 - k * 0.07, 0, p, false);
      l.rotation.y = k % 2 ? Math.PI / 2 : 0;
    }
    add(tassel, hues[i % 5], 0, -0.32, 0, p, false);
  }
  // lemon and chillies, front and back
  const chilli = new THREE.ConeGeometry(0.032, 0.24, 7),
    charm = (x: number, y: number, z: number, sc: number) => {
      const p = hang(x, y, z, 0.75);
      p.scale.setScalar(sc);
      add(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 4), M.dark, 0, -0.42, 0, p, false);
      const lem = add(new THREE.SphereGeometry(0.1, 14, 10), std("#ffe23a", 0.35), 0, -0.36, 0, p);
      lem.scale.y = 1.25;
      act(lem, "charm");
      for (let i = 0; i < 7; i++) {
        const c = add(
          chilli,
          i % 3 === 2 ? M.red : std("#3f9a2c", 0.3),
          i % 2 ? 0.07 : -0.07,
          -0.52 - i * 0.055,
          0,
          p,
        );
        c.rotation.z = (i % 2 ? 1 : -1) * 2.35;
        act(c, "charm");
      }
      act(add(new THREE.SphereGeometry(0.07, 10, 8), M.dark, 0, -0.98, 0, p), "charm");
      return p;
    };
  charm(1.62, 2.7, 4.3, 1.35);
  box(0.36, 0.05, 0.05, M.chrome, 1.5, 2.7, 4.3, undefined, false);

  // cab
  const cz = -2.62,
    cab = new THREE.Group();
  body.add(cab);
  add(new RoundedBoxGeometry(2.6, 1.35, 2.2, 3, 0.12), M.red, 0, 1.55, cz, cab);
  add(new RoundedBoxGeometry(2.5, 1.2, 2.0, 3, 0.16), M.gold, 0, 2.72, cz + 0.08, cab);
  const ws = box(2.16, 0.78, 0.05, M.glass, 0, 2.72, cz - 0.94, cab, false);
  ws.rotation.x = 0.03;
  box(0.06, 0.82, 0.08, M.gold, 0, 2.72, cz - 0.95, cab, false);
  for (const s of [-1, 1]) {
    box(0.04, 0.68, 1.1, M.glass, s * 1.26, 2.75, cz - 0.1, cab, false);
    const d = box(
      0.05,
      1.02,
      1.3,
      [std("#fff", 0.5, 0, door), std("#fff", 0.5, 0, door), M.gold, M.gold, M.gold, M.gold],
      s * 1.31,
      1.62,
      cz - 0.12,
      cab,
    );
    d.castShadow = false;
    // mirror
    const arm = add(
      new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6),
      M.chrome,
      s * 1.5,
      2.85,
      cz - 0.85,
      cab,
      false,
    );
    arm.rotation.z = Math.PI / 2;
    box(0.08, 0.5, 0.26, face(sGreen, M.green), s * 1.74, 2.72, cz - 0.85, cab);
    box(0.2, 0.42, 0.02, M.chrome, s * 1.74, 2.72, cz - 0.71, cab, false);
    const t = hang(s * 1.74, 2.46, cz - 0.85, 0.4, 1, cab);
    add(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 4), M.gold, 0, -0.1, 0, t, false);
    add(new THREE.ConeGeometry(0.09, 0.36, 9), M.pink, 0, -0.34, 0, t);
    add(new THREE.SphereGeometry(0.06, 8, 6), M.gold, 0, -0.18, 0, t, false);
    // lamps
    const lampBack = add(
      new THREE.CylinderGeometry(0.25, 0.25, 0.16, 22),
      M.chrome,
      s * 0.88,
      1.42,
      cz - 1.14,
      cab,
    );
    lampBack.rotation.x = Math.PI / 2;
    act(lampBack, "lights");
    const lens = add(
      new THREE.CylinderGeometry(0.2, 0.2, 0.18, 20),
      M.lamp,
      s * 0.88,
      1.42,
      cz - 1.16,
      cab,
      false,
    );
    lens.rotation.x = Math.PI / 2;
    act(lens, "lights");
    add(
      new THREE.CylinderGeometry(0.09, 0.09, 0.1, 12),
      std("#ff8a00", 0.3),
      s * 1.15,
      1.72,
      cz - 1.12,
      cab,
      false,
    ).rotation.x = Math.PI / 2;
  }
  for (let i = 0; i < 7; i++) box(1.24, 0.045, 0.08, M.chrome, 0, 1.2 + i * 0.1, cz - 1.12, cab, false);
  box(1.36, 0.8, 0.05, M.dark, 0, 1.5, cz - 1.09, cab, false);
  box(2.3, 0.2, 0.06, face(sGreen, M.green), 0, 2.14, cz - 1.1, cab, false);
  box(2.8, 0.32, 0.26, face(sRed, M.dark), 0, 0.84, cz - 1.18, cab);
  add(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 10), M.chrome, 0, 1.06, cz - 1.24, cab).rotation.z =
    Math.PI / 2;
  box(2.5, 0.06, 0.5, M.pink, 0, 3.2, cz - 1.16, cab).rotation.x = -0.18;
  // crown
  const sh = new THREE.Shape();
  sh.moveTo(-1.5, 0);
  sh.lineTo(-1.5, 0.75);
  sh.quadraticCurveTo(-1.25, 0.72, -1.15, 1.0);
  sh.quadraticCurveTo(-0.7, 0.95, -0.55, 1.25);
  sh.quadraticCurveTo(-0.2, 1.2, 0, 1.55);
  sh.quadraticCurveTo(0.2, 1.2, 0.55, 1.25);
  sh.quadraticCurveTo(0.7, 0.95, 1.15, 1.0);
  sh.quadraticCurveTo(1.25, 0.72, 1.5, 0.75);
  sh.lineTo(1.5, 0);
  sh.closePath();
  const crG = new THREE.ExtrudeGeometry(sh, {
    depth: 0.1,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.03,
    bevelSegments: 1,
    curveSegments: 8,
  });
  {
    const u = crG.attributes.uv,
      p = crG.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, 0.5 - p.getX(i) / 3.1, p.getY(i) / 1.55);
  }
  const crown = add(crG, [std("#fff", 0.5, 0, crownArt(f)), M.gold], 0, 3.24, cz - 0.95, cab);
  crown.rotation.x = 0.2;
  box(2.6, 0.2, 1.9, face(sPink, M.red), 0, 3.42, cz + 0.12, cab);
  // pinwheels
  const pins: THREE.Group[] = [];
  const blade = new THREE.Shape();
  blade.moveTo(0, 0);
  blade.lineTo(0.34, 0);
  blade.lineTo(0.17, 0.17);
  blade.closePath();
  const bG = new THREE.ShapeGeometry(blade);
  const pinM = [C.red, C.gold, C.green, C.pink].map(
    (x) => new THREE.MeshStandardMaterial({ color: x, side: THREE.DoubleSide, roughness: 0.4 }),
  );
  for (const [x, y, z, back] of [
    [-1.42, 4.35, cz - 1.05, 0],
    [1.42, 4.35, cz - 1.05, 0],
    [-1.35, 4.72, Z1 + 0.1, 1],
    [1.35, 4.72, Z1 + 0.1, 1],
  ] as const) {
    add(new THREE.CylinderGeometry(0.018, 0.018, 0.7, 5), M.cream, x, y - 0.35, z, body, false);
    const g = new THREE.Group();
    g.position.set(x, y, z + (back ? 0.06 : -0.06));
    g.scale.setScalar(1.25);
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(bG, pinM[i]);
      b.rotation.z = (i * Math.PI) / 2;
      g.add(b);
    }
    add(new THREE.SphereGeometry(0.04, 8, 6), M.brass, 0, 0, 0, g, false);
    body.add(g);
    pins.push(g);
  }
  // brass bulb horn on both flanks
  const horns: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(s * 1.5, 2.12, cz - 0.55);
    body.add(g);
    const bell = add(new THREE.CylinderGeometry(0.05, 0.24, 0.6, 18, 1, true), M.brass, 0, 0, -0.42, g);
    (bell.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    bell.rotation.x = -Math.PI / 2;
    const lp = add(new THREE.TorusGeometry(0.13, 0.035, 8, 20), M.brass, 0, 0.02, 0, g);
    lp.rotation.y = Math.PI / 2;
    const bulb = add(new THREE.SphereGeometry(0.2, 16, 12), M.rubber, 0, 0, 0.32, g);
    bulb.scale.z = 1.25;
    for (const o of [bell, lp, bulb]) act(o, "horn");
    g.userData.bulb = bulb;
    horns.push(g);
  }
  charm(0, 1.0, cz - 1.42, 0.8);
  // garland across the front and cargo top
  const mari = new THREE.IcosahedronGeometry(0.075, 1),
    gp: THREE.Vector3[] = [];
  const drape = (x0: number, x1: number, y: number, z0: number, z1: number, sag: number, n: number) => {
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      gp.push(new THREE.Vector3(x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * sag, z0 + (z1 - z0) * t));
    }
  };
  drape(-1.2, 0, 2.2, cz - 1.17, cz - 1.17, 0.3, 14);
  drape(0, 1.2, 2.2, cz - 1.17, cz - 1.17, 0.3, 14);
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++)
      drape(s * 1.44, s * 1.44, Y + H + 0.1, Z0 + (i * L) / 5, Z0 + ((i + 1) * L) / 5, 0.26, 13);
  for (let i = 0; i < 3; i++)
    drape(-1.35 + i * 0.9, -0.45 + i * 0.9, Y + H + 0.06, Z1 + 0.12, Z1 + 0.12, 0.17, 11);
  const gm = new THREE.InstancedMesh(mari, new THREE.MeshLambertMaterial(), gp.length);
  gp.forEach((p, i) => {
    gm.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z));
    gm.setColorAt(i, col.set(i % 5 === 0 ? C.cream : i % 2 ? "#ff9a00" : "#ffc400"));
  });
  gm.frustumCulled = false;
  body.add(gm);
  // chasing bulbs
  const bl: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) bl.push(new THREE.Vector3(-1.4 + (i / 24) * 2.8, Y + H + 0.22, Z1 + 0.16));
  for (const s of [-1, 1])
    for (let i = 0; i <= 30; i++) bl.push(new THREE.Vector3(s * 1.5, Y + H + 0.3, Z1 - (i / 30) * L));
  for (const s of [-1, 1])
    for (let i = 0; i < 16; i++) bl.push(new THREE.Vector3(s * 1.52, Y + 0.1 + (i / 15) * H, Z1 + 0.06));
  const bulbs = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.048, 7, 6),
    new THREE.MeshBasicMaterial(),
    bl.length,
  );
  bl.forEach((p, i) => {
    bulbs.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z));
    bulbs.setColorAt(i, col.set(C.cream));
  });
  bulbs.frustumCulled = false;
  body.add(bulbs);

  // wheels
  const wheels: THREE.Group[] = [],
    tyre = new THREE.CylinderGeometry(0.58, 0.58, 0.34, 26),
    rim = new THREE.TorusGeometry(0.4, 0.05, 6, 22),
    hub = std("#fff", 0.5, 0, hubArt()),
    cone = new THREE.ConeGeometry(0.13, 0.2, 10);
  for (const s of [-1, 1])
    for (const z of [-2.75, 2.0, 3.25]) {
      const g = new THREE.Group();
      g.position.set(s * 1.12, 0.58, z);
      const t = add(tyre, [M.tyre, hub, hub], 0, 0, 0, g);
      t.rotation.z = Math.PI / 2;
      const r = add(rim, M.chrome, s * 0.17, 0, 0, g, false);
      r.rotation.y = Math.PI / 2;
      const c = add(cone, M.brass, s * 0.24, 0, 0, g, false);
      c.rotation.z = (-s * Math.PI) / 2;
      for (let i = 0; i < 8; i++) {
        const n = add(
          new THREE.SphereGeometry(0.03, 6, 5),
          M.chrome,
          s * 0.18,
          Math.cos(i * 0.785) * 0.3,
          Math.sin(i * 0.785) * 0.3,
          g,
          false,
        );
        n.castShadow = false;
      }
      root.add(g);
      wheels.push(g);
    }
  for (const s of [-1, 1]) {
    box(0.4, 0.07, 1.5, M.green, s * 1.18, 1.27, -2.75);
  }

  // headlights
  const spot = new THREE.SpotLight("#ffe9b0", 0, 46, 0.42, 0.6, 1.1);
  spot.position.set(0, 1.5, cz - 1.2);
  spot.target.position.set(0, -0.6, cz - 16);
  body.add(spot, spot.target);
  const beamM = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { k: { value: 0 } },
    vertexShader:
      "varying float v; void main(){ v=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader:
      "varying float v; uniform float k; void main(){ gl_FragColor=vec4(1.,.86,.5, k*v*v*.3); }",
  });
  for (const s of [-1, 1]) {
    const g = new THREE.CylinderGeometry(0.18, 1.7, 11, 20, 1, true);
    g.translate(0, -5.5, 0);
    const b = add(g, beamM, s * 0.88, 1.42, cz - 1.25, body, false);
    b.rotation.x = Math.PI / 2 - 0.04;
    b.rotation.y = 0;
  }

  mergeStatic(
    body,
    new Set<THREE.Object3D>([
      ...doors,
      ...pins,
      ...horns,
      ...swings.map((s) => s.pivot),
      ...loads.map((l) => l.grp),
    ]),
  );
  for (const g of [...wheels, ...pins, ...doors, ...loads.map((l) => l.grp), ...swings.map((s) => s.pivot)])
    mergeStatic(g, new Set(), 0, true);
  for (const g of horns) mergeStatic(g, new Set([g.userData.bulb as THREE.Object3D]), 0, true);

  return {
    inside,
    back,
    root,
    body,
    wheels,
    doors,
    doorMat,
    tailA,
    tailB,
    loads,
    swings,
    pins,
    horns,
    bulbs,
    bulbCount: bl.length,
    spot,
    beamM,
    lamp: M.lamp,
    tail: M.tail,
    hits,
  };
}
