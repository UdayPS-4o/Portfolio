import * as THREE from "three";
import { damp, lerp, rng, smooth, span } from "../../_shared/kit";
import { C, Kit, paper, put, sign, tex, wall, type Paper } from "./build";
import { bellhop, lampSet } from "./front";
import type { Ctx, Hot, Zone } from "./types";
import { F } from "./plan";

const Z0 = -29.6,
  BACK = -40,
  X = 3.2,
  H = 5.2,
  ZC = (Z0 + BACK) / 2,
  L = Z0 - BACK;

/** Shared architecture: papered walls, wainscot, coffered cornice, carpet and paired lamps. */
function shell(
  c: Ctx,
  o: {
    y: number;
    paper: Paper;
    a: string;
    b: string;
    c: string;
    dado: string;
    trim: string;
    floor: [Paper, string, string, string];
    door?: boolean;
  },
) {
  const g = new THREE.Group(),
    k = new Kit();
  g.position.y = o.y;
  for (const s of [1, -1])
    g.add(
      put(
        wall(L, H, c.m.lam(paper(o.paper, o.a, o.b, o.c, 5, 2.6)), 0.5),
        s * X,
        H / 2,
        ZC,
        (-s * Math.PI) / 2,
      ),
    );
  if (o.door) {
    for (const s of [1, -1])
      g.add(
        put(wall(2.3, H, c.m.lam(paper(o.paper, o.a, o.b, o.c, 1.15, 2.6)), 0.4, 1), s * 2.05, H / 2, BACK),
      );
    g.add(
      put(
        wall(1.8, H - 2.9, c.m.lam(paper(o.paper, o.a, o.b, o.c, 0.9, 1.15)), 0.3, 0.8),
        0,
        2.9 + (H - 2.9) / 2,
        BACK,
      ),
    );
  } else g.add(put(wall(X * 2, H, c.m.lam(paper(o.paper, o.a, o.b, o.c, 3.2, 2.6)), 0.45), 0, H / 2, BACK));
  g.add(
    put(wall(X * 2, L, c.m.lam(paper(...o.floor, 4, 6)), 0.45), 0, 0, ZC, 0, -Math.PI / 2),
    put(
      wall(X * 2, L, c.m.lam(paper("star", C.white, "#f3e0cf", C.must, 3, 5)), 0.5),
      0,
      H,
      ZC,
      0,
      Math.PI / 2,
    ),
  );
  k.pair(o.dado, 0.1, 1.05, L, X - 0.05, 0.53, ZC)
    .pair(o.trim, 0.16, 0.07, L, X - 0.07, 1.08, ZC)
    .pair(C.cream, 0.26, 0.26, L, X - 0.12, H - 0.13, ZC)
    .pair("gold", 0.05, 0.05, L, X - 0.16, H - 0.34, ZC)
    .box(C.cream, X * 2, 0.26, 0.26, 0, H - 0.13, BACK + 0.13)
    .box("gold", X * 2, 0.05, 0.05, 0, H - 0.34, BACK + 0.16);
  for (let i = 0; i < 7; i++) k.pair(o.trim, 0.04, 0.6, 1.0, X - 0.11, 0.53, Z0 - 0.9 - i * 1.42);
  const lamps = lampSet(c, g);
  for (const z of [-32.6, -35.6, -38.4])
    for (const s of [1, -1]) {
      k.box("gold", 0.06, 0.34, 0.1, s * (X - 0.05), 2.5, z)
        .box("gold", 0.24, 0.03, 0.03, s * (X - 0.16), 2.5, z)
        .add(new THREE.CylinderGeometry(0.09, 0.17, 0.22, 14, 1), o.dado, s * (X - 0.28), 2.68, z);
      lamps.add(s * (X - 0.3), 2.66, z, 1.9, false);
    }
  return { g, k, lamps };
}

/* --------------------------------------------- 2023, Delivo: the mail room */
export function mail(c: Ctx): Zone {
  const { g, k, lamps } = shell(c, {
      y: F[1],
      paper: "stripe",
      a: "#bcd8df",
      b: "#a5cad5",
      c: C.white,
      dado: C.cream,
      trim: C.must,
      floor: ["check", C.cream, "#8fb6c2", C.blueDeep],
    }),
    hots: Hot[] = [],
    R = rng(9);
  // pigeonholes
  const cols = 12,
    rows = 6,
    cw = 0.44,
    ch = 0.36,
    w = cols * cw,
    y0 = 1.35;
  k.box(C.woodL, w + 0.3, rows * ch + 0.3, 0.1, 0, y0 + (rows * ch) / 2, BACK + 0.06);
  for (let i = 0; i <= cols; i++)
    k.box(C.wood, 0.04, rows * ch, 0.42, -w / 2 + i * cw, y0 + (rows * ch) / 2, BACK + 0.28);
  for (let j = 0; j <= rows; j++) k.box(C.wood, w + 0.04, 0.04, 0.44, 0, y0 + j * ch, BACK + 0.28);
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = -w / 2 + (i + 0.5) * cw,
        y = y0 + j * ch;
      k.box("gold", 0.14, 0.05, 0.02, x, y + 0.005, BACK + 0.51);
      const n = Math.floor(R() * 4);
      for (let q = 0; q < n; q++)
        k.box(
          [C.white, C.pink, C.must, C.cream, C.blue][Math.floor(R() * 5)],
          0.03,
          0.2 + R() * 0.08,
          0.3,
          x - 0.12 + q * 0.07,
          y + 0.15,
          BACK + 0.3,
          (R() - 0.5) * 0.3,
        );
    }
  k.box(C.burg, w + 0.5, 0.2, 0.55, 0, y0 + rows * ch + 0.18, BACK + 0.3).box(
    C.wood,
    w + 0.4,
    1.3,
    0.5,
    0,
    0.65,
    BACK + 0.28,
  );
  for (let i = 0; i < 6; i++)
    k.box(C.woodL, 0.8, 0.95, 0.04, -2.2 + i * 0.88, 0.62, BACK + 0.55).ball(
      "gold",
      0.045,
      -2.2 + i * 0.88,
      0.8,
      BACK + 0.6,
      8,
    );
  const t = sign("Mail room", c.f.lime, { w: 512, h: 120, bg: C.burg, fg: "#ffe0a0" });
  g.add(
    put(
      new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.56), new THREE.MeshBasicMaterial({ map: t })),
      0,
      4.08,
      -37.94,
    ),
  );
  k.box("gold", 2.52, 0.68, 0.06, 0, 4.08, -38).pair("gold", 0.03, 0.9, 0.03, 1, 4.8, -38);
  // brass rails with sliding parcels
  const rails = [
    { y: 0.98, z: -35.6 },
    { y: 1.72, z: -37.6 },
    { y: 3.12, z: -38.4 },
  ];
  for (const r of rails) {
    for (const d of [-0.16, 0.16]) k.cyl("gold", 0.028, 0.028, 6.4, 0, r.y, r.z + d, 8, 0, Math.PI / 2);
    for (const x of [2.7, 0.9]) {
      if (r.y < 3) k.pair("gold", 0.05, r.y, 0.05, x, r.y / 2, r.z);
      else k.pair("gold", 0.04, 1.5, 0.04, x, r.y + 0.75, r.z);
      k.pair("gold", 0.07, 0.05, 0.42, x, r.y - 0.04, r.z);
    }
  }
  const parcels: {
    o: THREE.Group;
    x: number;
    v: number;
    r: number;
    w: number;
    held: boolean;
    hop: number;
    hv: number;
  }[] = [];
  const pc = [C.must, C.pink, C.cream, C.red, C.blue, C.woodL];
  rails.forEach((r, ri) => {
    for (let i = 0; i < 5; i++) {
      const q = new Kit(),
        pw = 0.42 + R() * 0.3,
        h = 0.26 + R() * 0.26,
        d = 0.42,
        col = pc[(i * 2 + ri * 3) % 6];
      q.box(col, pw, h, d, 0, h / 2, 0)
        .box(C.burg, 0.05, h + 0.012, d + 0.012, 0, h / 2, 0)
        .box(C.burg, pw + 0.012, 0.05, d + 0.012, 0, h / 2, 0)
        .box(C.white, pw * 0.34, h * 0.32, 0.01, pw * 0.27, h * 0.74, d / 2 + 0.004)
        .add(new THREE.TorusGeometry(0.07, 0.02, 6, 12), C.burg, 0.07, h + 0.05, 0)
        .add(new THREE.TorusGeometry(0.07, 0.02, 6, 12), C.burg, -0.07, h + 0.05, 0);
      const o = new THREE.Group();
      o.add(q.bake(c.m));
      o.position.set(0, r.y + 0.03, r.z);
      g.add(o);
      const P = { o, x: -2.4 + i * 1.2, v: ri % 2 ? -0.35 : 0.35, r: ri, w: pw, held: false, hop: 0, hv: 0 };
      parcels.push(P);
      hots.push({
        o,
        label: "Throw the parcel",
        s: () => P.x + P.hop,
        click: () => {
          P.hv = 2.6;
          P.v += (P.v < 0 ? -1 : 1) * 2.2;
          c.snd.noise({ freq: 700, dur: 0.12, gain: 0.2 });
        },
        drag: (dx, _dy, dt) => {
          P.held = true;
          const m = dx * 0.0085;
          P.x += m;
          P.v = damp(P.v, m / Math.max(dt, 0.008), 14, 0.03);
        },
        drop: () => {
          P.held = false;
          c.snd.noise({ freq: 2600, dur: 0.3, gain: 0.07, to: 900 });
        },
      });
    }
  });
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++)
      k.box(pc[(i + 1) % 6], 0.7 - i * 0.1, 0.4, 0.6, s * (2.55 + (i % 2) * 0.05), 0.2 + i * 0.4, -34).box(
        C.burg,
        0.05,
        0.41,
        0.61,
        s * (2.55 + (i % 2) * 0.05),
        0.2 + i * 0.4,
        -34,
      );
    g.add(
      put(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), c.m.shade), s * 2.5, 0.02, -34, 0, -Math.PI / 2),
    );
  }
  const b = bellhop(c);
  g.add(put(b.g, 0, 0, -38.3));
  g.add(k.bake(c.m));
  return {
    g,
    a: 0.2,
    b: 0.35,
    hots,
    api: {
      play: () => {
        parcels.forEach((q, i) => {
          q.v = (i % 2 ? 1 : -1) * 3;
          q.hv = 1.5 + (i % 3);
        });
        c.snd.noise({ freq: 900, dur: 0.4, gain: 0.2 });
      },
    },
    tick(dt, t, p, cam, ptr) {
      lamps.tick(dt, t, cam.position.z);
      b.head.rotation.y = ptr.x * 0.7;
      for (const q of parcels) {
        if (!q.held) {
          q.v = damp(q.v, (q.r % 2 ? -1 : 1) * (c.reduced ? 0 : 0.35), 0.7, dt);
          q.x += q.v * dt;
        }
        const lim = 2.95;
        if (q.x > lim) {
          q.x = lim;
          if (q.v > 0) q.v *= -0.8;
        }
        if (q.x < -lim) {
          q.x = -lim;
          if (q.v < 0) q.v *= -0.8;
        }
        q.hv -= 11 * dt;
        q.hop += q.hv * dt;
        if (q.hop < 0) {
          q.hop = 0;
          q.hv = q.hv < -1 ? -q.hv * 0.35 : 0;
        }
      }
      for (let i = 0; i < parcels.length; i++)
        for (let j = i + 1; j < parcels.length; j++) {
          const a = parcels[i],
            d = parcels[j];
          if (a.r !== d.r || a.hop > 0.3 || d.hop > 0.3) continue;
          const m = (a.w + d.w) / 2 + 0.03,
            dx = d.x - a.x;
          if (Math.abs(dx) < m) {
            const s = dx >= 0 ? 1 : -1,
              pen = (m - Math.abs(dx)) / 2;
            if (!a.held) a.x -= s * pen;
            if (!d.held) d.x += s * pen;
            const v = a.v;
            a.v = d.v;
            d.v = v;
          }
        }
      for (const q of parcels) {
        q.o.position.x = q.x;
        q.o.position.y = rails[q.r].y + 0.03 + q.hop;
        q.o.rotation.z = -q.v * 0.035 + q.hop * 0.3;
      }
    },
  };
}

/* ------------------------------- 2025, Tradyon: telephone exchange, trade map */
const LAND: [number, number][][] = [
  [
    [-165, 62],
    [-140, 70],
    [-95, 72],
    [-80, 62],
    [-60, 52],
    [-68, 45],
    [-80, 32],
    [-82, 25],
    [-97, 27],
    [-95, 18],
    [-84, 10],
    [-105, 20],
    [-117, 33],
    [-124, 46],
    [-140, 59],
  ],
  [
    [-80, 8],
    [-62, 10],
    [-36, -7],
    [-42, -23],
    [-58, -38],
    [-70, -54],
    [-73, -40],
    [-70, -18],
    [-81, -5],
  ],
  [
    [-50, 60],
    [-20, 70],
    [-25, 82],
    [-60, 78],
  ],
  [
    [-9, 37],
    [-9, 44],
    [2, 50],
    [8, 56],
    [18, 70],
    [40, 67],
    [70, 72],
    [105, 77],
    [140, 72],
    [178, 67],
    [160, 58],
    [142, 52],
    [130, 42],
    [121, 38],
    [121, 28],
    [108, 20],
    [104, 9],
    [98, 16],
    [90, 22],
    [80, 10],
    [73, 20],
    [60, 25],
    [56, 18],
    [44, 13],
    [35, 30],
    [36, 37],
    [24, 37],
    [14, 42],
    [4, 43],
  ],
  [
    [-17, 14],
    [-6, 35],
    [11, 36],
    [32, 31],
    [43, 12],
    [51, 11],
    [40, -14],
    [32, -29],
    [19, -34],
    [12, -16],
    [9, 4],
    [-8, 5],
  ],
  [
    [114, -22],
    [130, -12],
    [142, -11],
    [153, -27],
    [146, -39],
    [131, -32],
    [115, -34],
  ],
  [
    [131, 32],
    [141, 36],
    [144, 44],
    [138, 38],
  ],
  [
    [-6, 50],
    [1, 52],
    [-4, 58],
  ],
  [
    [96, 4],
    [106, -6],
    [118, -8],
    [118, 5],
    [106, 0],
  ],
];
export function exchange(c: Ctx): Zone {
  const { g, k, lamps } = shell(c, {
      y: F[2],
      paper: "hex",
      a: "#ecc26c",
      b: "#dfae52",
      c: "#f6dca0",
      dado: C.burg,
      trim: "#8a2a3a",
      floor: ["fan", C.red, C.burg, C.must],
    }),
    hots: Hot[] = [];
  // wall map
  const MW = 5,
    MH = 2.5,
    MY = 3.2,
    cv = (lon: number, lat: number) => [(lon + 180) / 360, (84 - lat) / 145] as const;
  const map = tex(1024, 512, (x) => {
    x.fillStyle = "#bfdde3";
    x.fillRect(0, 0, 1024, 512);
    x.strokeStyle = "#9cc6d0";
    x.lineWidth = 1.5;
    for (let i = 0; i < 19; i++) {
      x.beginPath();
      x.moveTo(i * 57, 0);
      x.lineTo(i * 57, 512);
      x.moveTo(0, i * 57);
      x.lineTo(1024, i * 57);
      x.stroke();
    }
    for (const l of LAND) {
      x.beginPath();
      l.forEach(([a, b]) => {
        const [u, v] = cv(a, b);
        x.lineTo(u * 1024, v * 512);
      });
      x.closePath();
      x.lineJoin = "round";
      x.fillStyle = "#fbeccb";
      x.strokeStyle = "#c98b52";
      x.lineWidth = 9;
      x.stroke();
      x.fill();
      x.lineWidth = 2;
      x.strokeStyle = C.burg;
      x.stroke();
    }
    x.strokeStyle = C.burg;
    x.lineWidth = 5;
    x.strokeRect(8, 8, 1008, 496);
  });
  g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), c.m.lam(map)), 0, MY, BACK + 0.14));
  k.box("gold", MW + 0.22, MH + 0.22, 0.1, 0, MY, BACK + 0.07);
  const city: [number, number][] = [
    [73, 19],
    [4, 52],
    [-74, 41],
    [121, 31],
    [-46, -24],
    [55, 25],
    [140, 36],
    [18, -34],
  ];
  const P3 = city.map(([a, b]) => {
    const [u, v] = cv(a, b);
    return new THREE.Vector3((u - 0.5) * MW, MY + (0.5 - v) * MH, BACK + 0.18);
  });
  P3.forEach((v, i) => k.ball(i ? C.red : "gold", 0.05, v.x, v.y, v.z, 8));
  const routes = P3.slice(1).map((v) => {
    const a = P3[0],
      mid = a.clone().add(v).multiplyScalar(0.5);
    mid.z += 0.45;
    mid.y += 0.4;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, v),
      m = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 24, 0.017, 6),
        new THREE.MeshBasicMaterial({ color: C.red }),
      );
    m.geometry.setDrawRange(0, 0);
    g.add(m);
    const sk = new Kit();
    sk.box(C.burg, 0.16, 0.05, 0.06, 0, 0, 0)
      .box(C.white, 0.02, 0.13, 0.02, 0, 0.08, 0)
      .box(C.white, 0.08, 0.08, 0.01, 0.04, 0.09, 0);
    const ship = sk.bake(c.m);
    g.add(ship);
    return { curve, m, ship, v: 0 };
  });
  // switchboard: seven lines, each with a jack, a lamp and a cord
  const SZ = -37.6,
    SY = 1.02;
  k.box(C.wood, 4.6, 1.05, 0.8, 0, 0.52, SZ)
    .box(C.woodL, 4.8, 0.08, 1.05, 0, 1.08, SZ + 0.1)
    .box(C.wood, 4.6, 0.86, 0.3, 0, SY + 0.5, SZ - 0.22)
    .box("gold", 4.66, 0.05, 0.34, 0, SY + 0.95, SZ - 0.22);
  for (let i = 0; i < 28; i++)
    for (let j = 0; j < 2; j++)
      k.add(
        new THREE.TorusGeometry(0.032, 0.012, 5, 10),
        "gold",
        -2.1 + i * 0.1555,
        SY + 0.66 + j * 0.13,
        SZ - 0.06,
      );
  for (let i = 0; i < 6; i++) k.box(C.burg, 0.62, 0.72, 0.03, -1.9 + i * 0.76, 0.52, SZ + 0.41);
  const lines = routes.map((_, i) => {
    const x = (i - 3) * 0.6,
      lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 10, 8),
        new THREE.MeshBasicMaterial({ color: "#7a3030" }),
      );
    g.add(put(lamp, x, SY + 0.5, SZ - 0.05));
    const pk = new Kit(),
      plug = new THREE.Group();
    pk.cyl(C.red, 0.035, 0.045, 0.2, 0, 0, 0.1, 10, Math.PI / 2).cyl(
      "gold",
      0.018,
      0.018,
      0.12,
      0,
      0,
      -0.04,
      8,
      Math.PI / 2,
    );
    plug.add(pk.bake(c.m));
    g.add(plug);
    const cord = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: C.red }));
    g.add(cord);
    k.cyl(C.ink, 0.05, 0.05, 0.03, x, 1.13, SZ + 0.42, 12).add(
      new THREE.TorusGeometry(0.05, 0.018, 6, 14),
      "gold",
      x,
      SY + 0.34,
      SZ - 0.055,
    );
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 1, 0.7),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    g.add(put(hit, x, SY + 0.45, SZ + 0.2));
    const s = { on: i === 1 || i === 4, v: 0, x, lamp, plug, cord, last: -1 };
    hots.push({
      o: hit,
      label: "Connect the line",
      s: () => +s.on,
      click: () => {
        s.on = !s.on;
        c.snd.noise({ freq: 1800, dur: 0.05, gain: 0.3 });
        if (s.on) {
          c.snd.tone(350, { dur: 0.5, gain: 0.08, delay: 0.1 });
          c.snd.tone(440, { dur: 0.5, gain: 0.08, delay: 0.1 });
        }
      },
    });
    return s;
  });
  const men = [1, -1].map((s) => {
    const b = bellhop(c);
    g.add(put(b.g, s * 2.72, 0, -36.9));
    k.ring(C.ink, 0.16, 0.02, s * 2.72, 1.56, -36.9, 0, Math.PI);
    return b;
  });
  // rotary telephones
  for (const s of [1, -1]) {
    const x = s * 1.5,
      z = SZ + 0.36;
    k.box(C.ink, 0.34, 0.14, 0.26, x, 1.19, z)
      .cyl(C.cream, 0.1, 0.1, 0.02, x, 1.27, z + 0.05, 16, 0.5)
      .box(C.ink, 0.44, 0.06, 0.08, x, 1.36, z - 0.05)
      .ball(C.ink, 0.07, x + 0.2, 1.33, z - 0.05, 8)
      .ball(C.ink, 0.07, x - 0.2, 1.33, z - 0.05, 8);
  }
  g.add(k.bake(c.m));
  const red = new THREE.Color("#7a3030"),
    hot = new THREE.Color("#ffe27a");
  return {
    g,
    a: 0.31,
    b: 0.46,
    hots,
    api: {
      play: () => {
        lines.forEach((s, i) =>
          setTimeout(() => {
            s.on = true;
            c.snd.tone(350 + i * 60, { dur: 0.2, gain: 0.1 });
          }, i * 130),
        );
      },
    },
    tick(dt, t, p, cam, ptr) {
      lamps.tick(dt, t, cam.position.z);
      men.forEach((b) => (b.head.rotation.y = ptr.x * 0.7));
      lines.forEach((s, i) => {
        s.v = damp(s.v, s.on ? 1 : 0, 7, dt);
        if (Math.abs(s.v - s.last) > 0.004) {
          s.last = s.v;
          const y = lerp(1.2, SY + 0.34, s.v),
            z = lerp(SZ + 0.36, SZ - 0.02, s.v);
          s.plug.position.set(s.x, y + Math.sin(s.v * Math.PI) * 0.12, z);
          s.plug.rotation.x = lerp(-Math.PI / 2, 0, s.v);
          s.cord.geometry.dispose();
          s.cord.geometry = new THREE.TubeGeometry(
            new THREE.QuadraticBezierCurve3(
              new THREE.Vector3(s.x, 1.13, SZ + 0.42),
              new THREE.Vector3(s.x + s.v * 0.12, 1.12, SZ + 0.55),
              new THREE.Vector3(s.x, y, z + 0.18),
            ),
            12,
            0.014,
            5,
          );
          (s.lamp.material as THREE.MeshBasicMaterial).color.copy(red).lerp(hot, s.v);
        }
        const r = routes[i];
        r.v = damp(r.v, s.on ? 1 : 0, 2.2, dt);
        r.m.geometry.setDrawRange(0, Math.floor(r.v * 24) * 36);
        r.ship.visible = r.v > 0.9;
        r.curve.getPoint((t * 0.12 + i * 0.2) % 1, r.ship.position);
        r.ship.position.y += 0.05 + Math.sin(t * 4 + i) * 0.01;
      });
    },
  };
}

/* ------------------------------------ now, Akin: a party you were invited to */
export function party(c: Ctx): Zone {
  const { g, k, lamps } = shell(c, {
      y: F[3],
      paper: "damask",
      a: "#f6c6d2",
      b: "#eea6b9",
      c: C.must,
      dado: "#e58fa5",
      trim: C.white,
      floor: ["fan", C.purple, "#7a5689", C.must],
      door: true,
    }),
    hots: Hot[] = [],
    R = rng(3);
  const zones = [
    ["Delhi", "Asia/Kolkata"],
    ["Mumbai", "Asia/Kolkata"],
    ["New York", "America/New_York"],
    ["Dubai", "Asia/Dubai"],
  ];
  const clocks = zones.map(([n, tz], i) => {
    const x = (i - 1.5) * 1.42,
      y = 3.95,
      o = new THREE.Group(),
      q = new Kit();
    q.ring("gold", 0.5, 0.055, 0, 0, 0.02).cyl(C.burg, 0.52, 0.52, 0.05, 0, 0, -0.02, 28, Math.PI / 2);
    o.add(q.bake(c.m));
    const f = tex(256, 256, (z) => {
      z.fillStyle = "#fff7e6";
      z.fillRect(0, 0, 256, 256);
      z.fillStyle = C.burg;
      z.textAlign = "center";
      z.textBaseline = "middle";
      z.font = `34px ${c.f.lime}`;
      for (let h = 1; h <= 12; h++)
        z.fillText(String(h), 128 + Math.sin((h * Math.PI) / 6) * 98, 130 - Math.cos((h * Math.PI) / 6) * 98);
    });
    o.add(
      put(
        new THREE.Mesh(new THREE.CircleGeometry(0.48, 28), new THREE.MeshBasicMaterial({ map: f })),
        0,
        0,
        0.03,
      ),
    );
    const hand = (l: number, w: number, col: string, z: number) => {
      const h = new THREE.Group(),
        b = new Kit();
      b.box(col, w, l, 0.015, 0, l / 2 - 0.05, 0).ball("gold", 0.035, 0, 0, 0, 8);
      h.add(b.bake(c.m, false));
      h.position.z = z;
      o.add(h);
      return h;
    };
    const hh = hand(0.27, 0.045, C.burg, 0.05),
      mm = hand(0.4, 0.03, C.burg, 0.065),
      sec = hand(0.42, 0.012, C.red, 0.08);
    const lab = sign(n, c.f.lime, { w: 300, h: 90, bg: C.burg, fg: "#ffe0a0" });
    o.add(
      put(
        new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3), new THREE.MeshBasicMaterial({ map: lab })),
        0,
        -0.72,
        0.04,
      ),
    );
    g.add(put(o, x, y, BACK + 0.1));
    const s = { hh, mm, sec, tz, off: 0, v: 0, m: 0 };
    hots.push({
      o,
      label: `Spin ${n}`,
      s: () => s.off + s.v,
      click: () => {
        s.v += 14;
        c.snd.tone(880, { dur: 0.1 });
        c.snd.noise({ freq: 3000, dur: 0.3, gain: 0.05 });
      },
    });
    return s;
  });
  const read = () =>
    clocks.forEach((s) => {
      const pr = new Intl.DateTimeFormat("en-GB", {
        timeZone: s.tz,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      }).formatToParts(new Date());
      s.m =
        (+pr.find((q) => q.type === "hour")!.value % 24) * 60 + +pr.find((q) => q.type === "minute")!.value;
    });
  read();
  let clk = 0;
  // service door at the back
  const dr = [1, -1].map((s) => {
    const d = new THREE.Group(),
      q = new Kit();
    q.box(C.white, 0.88, 2.85, 0.07, -s * 0.44, 1.43, 0)
      .box(C.pink, 0.62, 1.1, 0.03, -s * 0.44, 2.05, 0.04)
      .box(C.pink, 0.62, 0.95, 0.03, -s * 0.44, 0.75, 0.04)
      .ball("gold", 0.06, -s * 0.78, 1.38, 0.1);
    d.add(q.bake(c.m));
    g.add(put(d, s * 0.9, 0, BACK - 0.02));
    return d;
  });
  k.pair(C.white, 0.16, 3, 0.2, 0.98, 1.5, BACK + 0.08).box(C.white, 2.2, 0.2, 0.24, 0, 3, BACK + 0.08);
  // bunting
  const cols = [C.must, C.white, C.red, C.blue, C.purple];
  for (let r = 0; r < 4; r++)
    for (const s of [1, -1])
      for (let i = 0; i < 9; i++) {
        const u = i / 9,
          x = s * (u * 3.05 + 0.16),
          y = 4.92 - Math.sin(u * Math.PI) * 0.55,
          z = -33.6 - r * 1.75;
        k.add(new THREE.ConeGeometry(0.15, 0.28, 3), cols[(i + r) % 5], x, y - 0.12, z, Math.PI, 0, 0).box(
          C.burg,
          0.36,
          0.014,
          0.014,
          x,
          y + 0.02,
          z,
          -s * Math.cos(u * Math.PI) * 0.5,
        );
      }
  // table: glasses and cake, one each side
  for (const s of [1, -1]) {
    const x = s * 2.05,
      z = -36.6;
    k.cyl(C.white, 0.78, 0.86, 0.86, x, 0.43, z, 24).cyl(C.pinkDeep, 0.8, 0.8, 0.05, x, 0.88, z, 24);
    g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), c.m.shade), x, 0.02, z, 0, -Math.PI / 2));
    for (let i = 0; i < 3; i++)
      k.cyl(
        [C.pink, C.white, C.blue][i],
        0.42 - i * 0.12,
        0.42 - i * 0.12,
        0.24,
        x,
        1.03 + i * 0.24,
        z,
        24,
      ).ring(C.red, 0.42 - i * 0.12, 0.022, x, 1.14 + i * 0.24, z, Math.PI / 2);
    k.ball(C.red, 0.07, x, 1.7, z, 10);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 6.28;
      k.lathe(
        "#fdf0c4",
        [
          [0.06, 0],
          [0.008, 0.02],
          [0.008, 0.12],
          [0.075, 0.18],
          [0.08, 0.21],
        ],
        x + Math.cos(a) * 0.63,
        0.9,
        z + Math.sin(a) * 0.63,
      );
    }
  }
  const men = [1, -1].map((s) => {
    const b = bellhop(c);
    g.add(put(b.g, s * 1.42, 0, -39.2));
    return b;
  });
  // balloons
  const bc = [C.red, C.must, C.white, C.purple, C.blueDeep],
    geo = new THREE.LatheGeometry(
      [
        [0.001, -0.34],
        [0.04, -0.3],
        [0.17, -0.17],
        [0.25, 0.04],
        [0.2, 0.2],
        [0.09, 0.285],
        [0.001, 0.3],
      ].map(([a, b]) => new THREE.Vector2(a, b)),
      18,
    ),
    strg = new THREE.CylinderGeometry(0.005, 0.005, 1, 4).translate(0, -0.82, 0),
    stm = new THREE.MeshBasicMaterial({ color: C.white });
  const bal = Array.from({ length: 14 }, (_, i) => {
    const s = i % 2 ? 1 : -1,
      home = new THREE.Vector3(s * (1.2 + R() * 1.5), 1.5 + R() * 0.6, -36.2 - R() * 2),
      o = new THREE.Group();
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: bc[Math.floor(i / 2) % 5], roughness: 0.25 }),
    );
    m.castShadow = true;
    o.add(m, new THREE.Mesh(strg, stm));
    g.add(o);
    o.position.copy(home);
    const b = { o, home, v: new THREE.Vector3(), sc: 1, pop: 0, i };
    hots.push({
      o: m,
      label: "Pop",
      s: () => b.sc,
      click: () => {
        if (b.pop > 0) return;
        b.pop = 2.6;
        b.sc = 0;
        c.snd.noise({ freq: 900, dur: 0.09, gain: 0.6, q: 0.4 });
        burst(o.position);
      },
      hover: (on) => {
        if (on) {
          b.v.x += (Math.random() - 0.5) * 1.6 + s * 0.8;
          b.v.y += 1;
          b.v.z -= 0.8;
        }
      },
    });
    return b;
  });
  const cn = 120,
    conf = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.06, 0.1),
      new THREE.MeshBasicMaterial({ side: 2 }),
      cn,
    ),
    cp = Array.from({ length: cn }, () => ({
      p: new THREE.Vector3(0, -9, 0),
      v: new THREE.Vector3(),
      r: Math.random() * 6,
    }));
  for (let i = 0; i < cn; i++) conf.setColorAt(i, new THREE.Color(bc[i % 5]));
  conf.frustumCulled = false;
  g.add(conf);
  let ci = 0;
  const dm = new THREE.Object3D();
  const burst = (o: THREE.Vector3) => {
    for (let i = 0; i < 40; i++) {
      const q = cp[ci++ % cn];
      q.p.copy(o);
      q.v.set((Math.random() - 0.5) * 5, Math.random() * 4.5, (Math.random() - 0.5) * 4);
    }
  };
  // curtains on the threshold
  const cur = tex(256, 256, (x) => {
    for (let i = 0; i < 8; i++) {
      const q = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0);
      q.addColorStop(0, "#7a1626");
      q.addColorStop(0.45, "#c23a4c");
      q.addColorStop(1, "#6e1423");
      x.fillStyle = q;
      x.fillRect(i * 32, 0, 32, 256);
    }
    x.fillStyle = C.must;
    x.fillRect(0, 236, 256, 12);
  });
  const cs = [1, -1].map((s) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 3.4, 16, 1),
      new THREE.MeshLambertMaterial({ map: cur, side: 2 }),
    );
    const a = m.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin((i % 17) * 1.6) * 0.07);
    m.geometry.computeVertexNormals();
    g.add(put(m, s * 0.8, 1.65, -30));
    return m;
  });
  g.add(k.bake(c.m));
  return {
    g,
    a: 0.41,
    b: 0.575,
    hots,
    api: {
      play: () => {
        bal.forEach((b) => b.v.set((Math.random() - 0.5) * 3, 2.5, 0));
        burst(new THREE.Vector3(-1.4, 1.8, -35.5));
        burst(new THREE.Vector3(1.4, 1.8, -35.5));
        c.snd.noise({ freq: 900, dur: 0.09, gain: 0.6 });
      },
    },
    tick(dt, t, p, cam, ptr) {
      lamps.tick(dt, t, cam.position.z);
      if ((clk += dt) > 10) {
        clk = 0;
        read();
      }
      clocks.forEach((s) => {
        s.v = damp(s.v, 0, 1.4, dt);
        s.off += s.v * dt;
        if (Math.abs(s.v) < 0.3) s.off = damp(s.off, Math.round(s.off / 6.28319) * 6.28319, 4, dt);
        s.mm.rotation.z = -(s.m / 60) * Math.PI * 2 - s.off;
        s.hh.rotation.z = -(s.m / 720) * Math.PI * 2 - s.off / 12;
        s.sec.rotation.z = (-Math.floor(Date.now() / 1000) % 60) * (Math.PI / 30);
      });
      const o = smooth(span(p, 0.538, 0.552));
      dr[0].rotation.y = o * 1.75;
      dr[1].rotation.y = -o * 1.75;
      const q = smooth(span(p, 0.461, 0.471));
      cs.forEach((m, i) => {
        m.scale.x = lerp(1, 0.28, q);
        m.position.x = (i ? -1 : 1) * lerp(0.8, 1.72, q);
      });
      men.forEach((b) => (b.head.rotation.y = ptr.x * 0.7));
      for (const b of bal) {
        b.pop -= dt;
        b.sc = b.pop > 0 ? 0 : damp(b.sc, 1, 5, dt);
        b.o.scale.setScalar(Math.max(0.001, b.sc));
        b.v.x += (b.home.x - b.o.position.x) * 2.2 * dt;
        b.v.y += (b.home.y + Math.sin(t * 0.8 + b.i) * 0.12 - b.o.position.y) * 2.2 * dt;
        b.v.z += (b.home.z - b.o.position.z) * 2.2 * dt;
        b.v.multiplyScalar(Math.exp(-1.3 * dt));
        b.o.position.addScaledVector(b.v, dt);
        b.o.rotation.z = -b.v.x * 0.35 + Math.sin(t + b.i) * 0.04;
      }
      for (let i = 0; i < cn; i++) {
        const q2 = cp[i];
        if (q2.p.y > -1) {
          q2.v.y -= 5 * dt;
          q2.v.multiplyScalar(Math.exp(-1.6 * dt));
          q2.p.addScaledVector(q2.v, dt);
          if (q2.p.y < 0.03) q2.p.y = -9;
        }
        dm.position.copy(q2.p);
        dm.rotation.set(t * 5 + q2.r, t * 3 + q2.r, 0);
        dm.updateMatrix();
        conf.setMatrixAt(i, dm.matrix);
      }
      conf.instanceMatrix.needsUpdate = true;
    },
  };
}
