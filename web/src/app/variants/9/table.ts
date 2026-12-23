/* The room: velvet cloth with an embroidered wheel, drapes, candles, brass, the deck box. */
import * as THREE from "three";
import { rng } from "../_shared/kit";
import { createReflections } from "../_shared/three";
import { P, circle, rect, Plate, type Fonts } from "./engrave";
import { cardMaterial, CH, CW } from "./cardMaterial";

const canvas = (w: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};
function clothTexture() {
  const S = 2048,
    [c, x] = canvas(S, S),
    r = rng(3),
    m = S / 2,
    u = S / 22; // 22 world units across
  x.fillStyle = "#2c5145";
  x.fillRect(0, 0, S, S);
  for (let i = 0; i < 9000; i++) {
    x.strokeStyle = r() > 0.5 ? "rgba(120,170,140,.05)" : "rgba(4,18,14,.09)";
    x.lineWidth = 1 + r() * 2;
    const a = r() * S,
      b = r() * S;
    x.beginPath();
    x.moveTo(a, b);
    x.lineTo(a + r() * 26 - 6, b + r() * 26 - 6);
    x.stroke();
  }
  x.translate(m, m);
  x.lineCap = "round";
  const th = (w: number, col = "#c79a4c") => {
    x.strokeStyle = "rgba(6,16,12,.5)";
    x.lineWidth = w + 4;
    x.stroke();
    x.strokeStyle = col;
    x.lineWidth = w;
    x.stroke();
  };
  const ring = (R: number, w: number, col?: string) => {
    x.beginPath();
    x.arc(0, 0, R * u, 0, 7);
    th(w, col);
  };
  ring(1.62, 4);
  ring(1.74, 2);
  ring(4.42, 5);
  ring(4.56, 2);
  ring(5.12, 2);
  ring(5.26, 6);
  ring(7.4, 3);
  ring(7.55, 7, "#7a2a22");
  ring(7.7, 3);
  for (let i = 0; i < 108; i++) {
    const a = (i / 108) * Math.PI * 2,
      L = i % 12 ? (i % 3 ? 0.13 : 0.24) : 0.5;
    x.beginPath();
    x.moveTo(Math.cos(a) * 4.62 * u, Math.sin(a) * 4.62 * u);
    x.lineTo(Math.cos(a) * (4.62 + L) * u, Math.sin(a) * (4.62 + L) * u);
    th(3);
  }
  for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * Math.PI * 2;
    for (const [R, k] of [
      [3.1, 0.2],
      [6.3, 0.44],
    ] as const) {
      x.beginPath();
      for (let j = 0; j <= 16; j++) {
        const q = (j / 16) * Math.PI * 2 + a,
          z = (j % 2 ? k * 0.34 : j % 4 ? k * 0.7 : k) * u;
        x[j ? "lineTo" : "moveTo"](
          Math.cos(a) * R * u + Math.cos(q) * z,
          Math.sin(a) * R * u + Math.sin(q) * z,
        );
      }
      x.fillStyle = "#c79a4c";
      x.fill();
    }
    const b = (i / 9) * Math.PI * 2;
    for (const s of [1, -1]) {
      x.beginPath();
      const e = (R: number, d: number) => [Math.cos(b + d * s) * R * u, Math.sin(b + d * s) * R * u] as const;
      x.moveTo(...e(5.5, 0));
      x.bezierCurveTo(...e(6, 0.3), ...e(6.9, 0.28), ...e(6.7, 0.1));
      x.bezierCurveTo(...e(6.5, 0), ...e(6.2, 0.12), ...e(6.45, 0.15));
      th(3.5);
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2,
      b = ((i + 7) / 18) * Math.PI * 2;
    x.beginPath();
    x.moveTo(Math.cos(a) * 1.6 * u, Math.sin(a) * 1.6 * u);
    x.lineTo(Math.cos(b) * 1.6 * u, Math.sin(b) * 1.6 * u);
    th(1.6);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function glowTexture(stops: [number, string][], sx = 1) {
  const [c, x] = canvas(128, 128);
  x.translate(64, 64);
  x.scale(sx, 1);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 64);
  stops.forEach(([a, b]) => g.addColorStop(a, b));
  x.fillStyle = g;
  x.fillRect(-200, -64, 400, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export type Candle = {
  group: THREE.Group;
  flame: THREE.Sprite;
  halo: THREE.Sprite;
  hit: THREE.Mesh;
  lit: number;
  want: number;
  seed: number;
};

export function buildRoom(scene: THREE.Scene, renderer: THREE.WebGLRenderer, fonts: Fonts) {
  // reflections for the brass: a dark room with a few warm windows
  const walls = new THREE.Scene();
  walls.background = new THREE.Color("#1a2520");
  const lamp = (x: number, y: number, z: number, s: number, col: string, k: number) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(s, 8, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) }),
    );
    m.position.set(x, y, z);
    walls.add(m);
  };
  lamp(5, 6, 3, 2, "#ffcf8a", 9);
  lamp(-6, 3, 2, 1.4, "#ffb060", 7);
  lamp(0, 3, -7, 1.2, "#ffd9a0", 6);
  lamp(3, -4, 5, 2.4, "#3f7a66", 2);
  lamp(-2, 8, -3, 1.5, "#e78a6a", 3);
  const env = createReflections(
    renderer,
    (p) => p.fromScene(walls, 0.03),
    () => [scene],
  );
  scene.environment = env.texture;

  const cloth = new THREE.Mesh(
    new THREE.CircleGeometry(11, 72),
    new THREE.MeshLambertMaterial({ map: clothTexture() }),
  );
  cloth.rotation.x = -Math.PI / 2;
  cloth.receiveShadow = true;
  scene.add(cloth);
  const under = new THREE.Mesh(
    new THREE.CircleGeometry(16, 48),
    new THREE.MeshLambertMaterial({ color: "#2a4d42" }),
  );
  under.rotation.x = -Math.PI / 2;
  under.position.y = -0.03;
  scene.add(under);

  // drapes: pleats with their shading baked into vertex colour
  const seg = 420,
    rows = 14,
    g = new THREE.CylinderGeometry(14, 14, 15, seg, rows, true),
    pos = g.attributes.position,
    col = new Float32Array(pos.count * 3),
    base = new THREE.Color(),
    hi = new THREE.Color("#5f8a6c"),
    lo = new THREE.Color("#0f211b"),
    warm = new THREE.Color("#b98f4e");
  for (let i = 0; i < pos.count; i++) {
    const X = pos.getX(i),
      Y = pos.getY(i),
      Z = pos.getZ(i),
      a = Math.atan2(Z, X),
      f = Math.sin(a * 46 + Math.sin(a * 7) * 2.2 + Y * 0.05),
      f2 = Math.sin(a * 19 + 1.3),
      R = 14 + f * 0.42 + f2 * 0.3;
    pos.setX(i, Math.cos(a) * R);
    pos.setZ(i, Math.sin(a) * R);
    const v = THREE.MathUtils.clamp(0.42 - f * 0.4 + f2 * 0.1, 0, 1),
      h = Y + 7.5;
    base
      .copy(lo)
      .lerp(hi, v * v * 0.9)
      .lerp(warm, Math.max(0, v - 0.45) * Math.exp(-((h - 3.6) ** 2) / 14) * 0.75)
      .multiplyScalar(0.35 + 0.75 * Math.exp(-((h - 3.2) ** 2) / 26))
      .multiplyScalar(0.12 + 0.88 * THREE.MathUtils.smoothstep(h, 0.7, 3.4));
    col.set([base.r, base.g, base.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const drape = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
  drape.position.y = 6.7;
  scene.add(drape);
  // gold braid where the drapes meet the table
  const brass = new THREE.MeshStandardMaterial({ color: "#d9a04a", metalness: 1, roughness: 0.28 });
  const wax = new THREE.MeshStandardMaterial({
    color: "#f3e3bd",
    roughness: 0.6,
    emissive: "#c06a20",
    emissiveIntensity: 0.28,
  });

  const L = (a: number[][]) => a.map(([x, y]) => new THREE.Vector2(x, y));
  const stickG = new THREE.LatheGeometry(
    L([
      [0, 0],
      [0.42, 0],
      [0.45, 0.05],
      [0.4, 0.1],
      [0.17, 0.15],
      [0.09, 0.24],
      [0.15, 0.31],
      [0.08, 0.38],
      [0.075, 0.62],
      [0.14, 0.68],
      [0.09, 0.75],
      [0.2, 0.84],
      [0.24, 0.92],
      [0.2, 0.93],
      [0, 0.9],
    ]),
    28,
  );
  const flameT = glowTexture(
      [
        [0, "rgba(255,250,225,1)"],
        [0.35, "rgba(255,214,120,.95)"],
        [0.7, "rgba(255,130,40,.45)"],
        [1, "rgba(255,90,20,0)"],
      ],
      0.42,
    ),
    haloT = glowTexture([
      [0, "rgba(255,190,100,.5)"],
      [0.3, "rgba(255,160,70,.17)"],
      [1, "rgba(255,140,50,0)"],
    ]);
  const candles: Candle[] = [],
    R = rng(11);
  const hitM = new THREE.MeshBasicMaterial({ visible: false });
  const wick = new THREE.MeshBasicMaterial({ color: "#2a1a10" });
  for (let i = 0; i < 9; i++) {
    // the seventh stands a little nearer so it never burns behind the name on the first screen
    const a = i === 6 ? 4.92 : ((i + 0.5) / 9) * Math.PI * 2,
      group = new THREE.Group(),
      r0 = 6.1 + (i % 3) * 0.4,
      tall = 0.7 + R() * 0.8,
      k = 0.9 + R() * 0.25;
    group.position.set(Math.sin(a) * r0, 0, Math.cos(a) * r0);
    group.scale.setScalar(k);
    const s = new THREE.Mesh(stickG, brass);
    s.castShadow = true;
    group.add(s);
    const prof = [
      [0, 0],
      [0.13, 0],
      [0.135, tall * 0.5],
      [0.125, tall - 0.03],
      [0.14, tall],
      [0.1, tall + 0.015],
      [0.05, tall - 0.03],
      [0, tall - 0.03],
    ];
    const w = new THREE.Mesh(new THREE.LatheGeometry(L(prof), 18), wax);
    w.position.y = 0.88;
    w.castShadow = true;
    group.add(w);
    for (let d = 0; d < 4; d++) {
      const q = R() * 6.3,
        h = 0.15 + R() * 0.32,
        dr = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, h, 3, 6), wax);
      dr.position.set(Math.cos(q) * 0.13, 0.88 + tall - h / 2 - 0.02, Math.sin(q) * 0.13);
      group.add(dr);
    }
    const wk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1), wick);
    wk.position.y = 0.9 + tall;
    group.add(wk);
    const flame = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: flameT,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    flame.center.set(0.5, 0.2);
    flame.position.y = 0.94 + tall;
    group.add(flame);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: haloT, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    halo.position.y = 1.05 + tall;
    halo.scale.setScalar(3.4);
    group.add(halo);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.2 + tall), hitM);
    hit.position.y = 1 + tall / 2;
    hit.userData.candle = i;
    group.add(hit);
    scene.add(group);
    candles.push({ group, flame, halo, hit, lit: 1, want: 1, seed: R() * 50 });
  }
  // brass coins scattered by the box; press one to toss it
  const coinP = new Plate(fonts, "#e2b35c", 256, 256);
  const cc = circle(128, 128, 116);
  coinP.line(cc, 8, "#7a5320");
  coinP.rays(128, 128, 48, 104, 16, false);
  coinP.line(circle(128, 128, 46), 5, "#7a5320");
  const coinT = new THREE.CanvasTexture(coinP.c.canvas);
  coinT.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.MeshStandardMaterial({ map: coinT, metalness: 0.75, roughness: 0.35 }),
    coins: THREE.Mesh[] = [];
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.045, 32), [brass, face, face]);
    const a = [2.1, 2.5, 0.75, 4.2, 5.4][i],
      r0 = [1.25, 1.5, 1.42, 1.2, 1.35][i];
    c.position.set(Math.sin(a) * r0, 0.024, Math.cos(a) * r0);
    c.rotation.y = i;
    c.castShadow = true;
    c.userData = { coin: i, v: 0, spin: 0, turn: 0 };
    scene.add(c);
    coins.push(c);
  }

  // the tuck box, his name in foil
  const bw = 1.24,
    bh = 1.92,
    bd = 0.5,
    bp = new Plate(fonts, "#24493d", 640, 990);
  bp.cut(rect(0, 0, 640, 990), { a: 0.8, gap: 10, col: "#142c25", s: () => 0.4 });
  bp.gold(rect(22, 22, 596, 946), 7);
  bp.gold(rect(40, 40, 560, 910), 2.5);
  bp.rays(320, 270, 92, 196, 32);
  bp.fill(circle(320, 270, 90), "#efe3c8");
  bp.gold(circle(320, 270, 92), 6);
  const eye = P("M242 270 Q320 200 398 270 Q320 338 242 270Z");
  bp.line(eye, 5);
  bp.leaf(circle(320, 268, 30), 3);
  bp.fill(circle(320, 268, 13));
  bp.text("Uday", 320, 640, 190, { foil: true, max: 480, col: "#e6bf6c" });
  bp.text("Pratap Singh", 320, 730, 84, { foil: true, max: 480, col: "#e6bf6c" });
  bp.text("Parihar", 320, 822, 96, { foil: true, max: 480, col: "#e6bf6c" });
  bp.gold(P("M150 880 Q320 850 490 880"), 4);
  for (const x of [84, 556]) for (const y of [84, 906]) bp.star(x, y, 28);
  const box = new THREE.Group(),
    side = new THREE.MeshStandardMaterial({ color: "#173a30", roughness: 0.8 });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), side);
  shell.position.y = bh / 2;
  shell.castShadow = true;
  box.add(shell);
  const pk = bp.pack(),
    tex = new THREE.DataTexture(pk.data, pk.w, pk.h, THREE.RGBAFormat);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const fm = cardMaterial(tex, tex);
  fm.uniforms.uBend.value = 0;
  for (const s of [1, -1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), fm);
    f.scale.set(bw * 0.985, (bh * 0.985) / CH, 1);
    f.position.set(0, bh / 2, s * (bd / 2 + 0.004));
    if (s < 0) f.rotation.y = Math.PI;
    box.add(f);
  }
  // its spine: the camera circles the table, so the narrow sides are seen too
  const sp = new Plate(fonts, "#24493d", 256, 990);
  sp.cut(rect(0, 0, 256, 990), { a: 0.8, gap: 10, col: "#142c25", s: () => 0.4 });
  sp.gold(rect(20, 22, 216, 946), 7);
  sp.gold(rect(36, 40, 184, 910), 2.5);
  sp.rays(128, 495, 60, 92, 24);
  sp.fill(circle(128, 495, 58), "#efe3c8");
  sp.gold(circle(128, 495, 60), 5);
  sp.leaf(P("M146 452 A46 46 0 1 0 146 538 A34 34 0 1 1 146 452Z"), 3);
  for (const [y, q] of [
    [120, 24],
    [225, 34],
    [325, 24],
    [665, 24],
    [765, 34],
    [870, 24],
  ])
    sp.star(128, y, q);
  sp.gold(P("M128 372 V396 M128 594 V618"), 4);
  const sk = sp.pack(),
    spT = new THREE.DataTexture(sk.data, sk.w, sk.h, THREE.RGBAFormat);
  spT.generateMipmaps = true;
  spT.minFilter = THREE.LinearMipmapLinearFilter;
  spT.magFilter = THREE.LinearFilter;
  spT.needsUpdate = true;
  const sm = cardMaterial(spT, spT);
  sm.uniforms.uBend.value = 0;
  for (const s of [1, -1]) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), sm);
    f.scale.set(bd * 0.97, (bh * 0.985) / CH, 1);
    f.position.set(s * (bw / 2 + 0.004), bh / 2, 0);
    f.rotation.y = (s * Math.PI) / 2;
    box.add(f);
  }
  const stack = new THREE.Mesh(
    new THREE.BoxGeometry(bw * 0.9, 0.05, bd * 0.86),
    new THREE.MeshStandardMaterial({ color: "#8d7c5a", roughness: 1 }),
  );
  stack.position.y = bh + 0.02;
  box.add(stack);
  const lid = new THREE.Group();
  lid.position.set(0, bh, -bd / 2);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.02, bd), side);
  flap.position.z = bd / 2;
  const tuck = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.92, 0.26, 0.018), side);
  tuck.position.set(0, -0.12, bd);
  lid.add(flap, tuck);
  lid.rotation.x = -2.1;
  box.add(lid);
  shell.userData.box = true;
  scene.add(box);
  return { candles, coins, box, shell, lid, env, cloth, haloT };
}
