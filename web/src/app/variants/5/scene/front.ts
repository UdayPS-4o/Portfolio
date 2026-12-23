import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { damp, lerp, rng, smooth, span } from "../../_shared/kit";
import { PERSON } from "../../_shared/content";
import { C, Kit, motif, paper, put, sign, tex, wall } from "./build";
import type { Ctx, Hot, Zone } from "./types";
import { F } from "./plan";

/* A small lamp that warms up with a flicker once you are close. */
export function lampSet(c: Ctx, g: THREE.Group) {
  const L: { s: THREE.Mesh; z: number; size: number; on: number; seed: number; off?: boolean }[] = [];
  const geo = new THREE.PlaneGeometry(1, 1),
    bulb = new THREE.SphereGeometry(0.085, 10, 8);
  return {
    add(x: number, y: number, z: number, size = 2, withBulb = true) {
      const s = put(new THREE.Mesh(geo, c.m.glow), x, y, z + 0.12);
      s.scale.setScalar(0.001);
      g.add(s);
      if (withBulb) g.add(put(new THREE.Mesh(bulb, c.m.bulb), x, y, z));
      L.push({ s, z, size, on: 0, seed: L.length });
      return L[L.length - 1];
    },
    tick(dt: number, t: number, camZ: number, reach = 17) {
      for (const l of L) {
        const want = !l.off && Math.abs(camZ - l.z) < reach ? 1 : 0;
        l.on = damp(l.on, want, 3, dt);
        const fl =
          l.on < 0.8
            ? 0.6 + 0.4 * Math.sign(Math.sin(t * 34 + l.seed * 5))
            : 1 + 0.03 * Math.sin(t * 5 + l.seed * 2);
        l.s.scale.setScalar(Math.max(0.001, l.size * l.on * fl));
      }
    },
  };
}

export function bellhop(c: Ctx) {
  const k = new Kit(),
    g = new THREE.Group();
  k.pair(C.purple, 0.13, 0.72, 0.16, 0.09, 0.36, 0).pair(C.ink, 0.15, 0.09, 0.27, 0.09, 0.045, 0.05);
  k.lathe(
    C.purple,
    [
      [0.2, 0.68],
      [0.24, 0.72],
      [0.2, 0.95],
      [0.25, 1.24],
      [0.2, 1.35],
      [0.08, 1.4],
    ],
    0,
    0,
    0,
  );
  k.pair(C.purple, 0.09, 0.56, 0.11, 0.29, 1.03, 0, 0.1).pair(C.white, 0.1, 0.1, 0.11, 0.32, 0.72, 0);
  k.pair("gold", 0.16, 0.03, 0.18, 0.25, 1.33, 0);
  for (let i = 0; i < 4; i++)
    for (const s of [1, -1])
      k.ball("gold", 0.018, s * (0.06 + i * 0.008), 0.88 + i * 0.11, 0.21 + i * 0.008, 6);
  k.ring("gold", 0.235, 0.012, 0, 0.74, 0, Math.PI / 2);
  g.add(k.bake(c.m));
  const h = new Kit(),
    head = new THREE.Group();
  h.cyl(C.skin, 0.06, 0.07, 0.1, 0, 0.02, 0)
    .ball(C.skin, 0.145, 0, 0.17, 0, 16)
    .cyl(C.purple, 0.13, 0.135, 0.12, 0, 0.32, 0)
    .ring("gold", 0.135, 0.012, 0, 0.28, 0, Math.PI / 2);
  h.pair(C.ink, 0.022, 0.03, 0.01, 0.05, 0.18, 0.14)
    .box(C.ink, 0.1, 0.016, 0.02, 0, 0.115, 0.14)
    .ball(C.skin, 0.024, 0, 0.155, 0.148, 8)
    .pair(C.skin, 0.03, 0.05, 0.04, 0.145, 0.17, 0);
  head.add(h.bake(c.m));
  head.position.y = 1.38;
  g.add(head);
  return { g, head };
}

/* ------------------------------------------------------------------ facade */
export function facade(c: Ctx, guest: string): Zone {
  const g = new THREE.Group(),
    k = new Kit(),
    hots: Hot[] = [],
    R = rng(4);
  const sky = tex(1024, 512, (x) => {
    const q = x.createLinearGradient(0, 0, 0, 512);
    q.addColorStop(0, "#8fbccb");
    q.addColorStop(0.55, "#cfe0dc");
    q.addColorStop(1, "#fbe3d2");
    x.fillStyle = q;
    x.fillRect(0, 0, 1024, 512);
    const ridge = (base: number, amp: number, col: string, snow: string, n: number) => {
      const half: [number, number][] = [[0, base - amp * 0.35]];
      for (let i = 1; i <= n; i++)
        half.push([(i / n) * 512, base - amp * (i % 2 ? 0.2 + R() * 0.3 : 0.65 + R() * 0.4)]);
      for (const s of [1, -1]) {
        x.fillStyle = col;
        x.beginPath();
        x.moveTo(512, 512);
        half.forEach(([a, b]) => x.lineTo(512 + s * a, b));
        x.lineTo(512 + s * 512, 512);
        x.fill();
        x.fillStyle = snow;
        half.forEach(([a, b], i) => {
          if (i && i % 2 === 0) {
            x.beginPath();
            x.moveTo(512 + s * a, b);
            x.lineTo(512 + s * (a - 26), b + amp * 0.3);
            x.lineTo(512 + s * (a - 8), b + amp * 0.2);
            x.lineTo(512 + s * (a + 6), b + amp * 0.34);
            x.lineTo(512 + s * (a + 24), b + amp * 0.26);
            x.fill();
          }
        });
      }
    };
    ridge(330, 200, "#b4cdd2", "#f7f4ec", 8);
    ridge(390, 150, "#d7b7c4", "#fdf1ea", 10);
    ridge(440, 100, "#7fa79a", "#7fa79a", 14);
  });
  g.add(
    put(
      new THREE.Mesh(new THREE.PlaneGeometry(150, 62), new THREE.MeshBasicMaterial({ map: sky })),
      0,
      16,
      -46,
    ),
  );
  for (const s of [1, -1]) {
    const q = put(
      new THREE.Mesh(new THREE.PlaneGeometry(150, 62), new THREE.MeshBasicMaterial({ map: sky, side: 2 })),
      s * 149.8,
      16,
      -46.02,
    );
    q.scale.x = -1;
    g.add(q);
  }
  // plaza
  const plaza = wall(120, 70, c.m.lam(paper("check", "#f7dcd2", "#efc6c0", "#ffffff", 48, 28)), 0);
  g.add(put(plaza, 0, 0, 15, 0, -Math.PI / 2));
  const run = wall(
    3,
    34,
    c.m.lam(
      tex(64, 64, (x) => {
        x.fillStyle = C.red;
        x.fillRect(0, 0, 64, 64);
        x.fillStyle = C.must;
        x.fillRect(4, 0, 3, 64);
        x.fillRect(57, 0, 3, 64);
      }),
    ),
    0,
  );
  g.add(put(run, 0, 0.02, 17, 0, -Math.PI / 2));
  // body
  const H = 13;
  k.pair(C.pink, 10.4, H, 1.2, 6.8, H / 2, -0.6).box(C.pink, 3.2, H - 3.8, 1.2, 0, 3.8 + (H - 3.8) / 2, -0.6);
  k.pair(C.pinkDeep, 10.4, 1.1, 1.36, 6.8, 0.55, -0.6);
  for (const y of [4.05, 7, 9.95])
    k.box(C.cream, 24.3, 0.22, 1.6, 0, y, -0.6).box(C.pinkDeep, 24.1, 0.1, 1.45, 0, y - 0.16, -0.6);
  k.box(C.cream, 24.8, 0.4, 2, 0, H, -0.6).box(C.must, 25, 0.1, 2.1, 0, H + 0.24, -0.6);
  for (let i = 0; i < 40; i++) k.pair(C.cream, 0.2, 0.26, 0.4, 0.3 + i * 0.31, H - 0.32, 0.2);
  for (const x of [2.45, 6.95, 11.75])
    k.pair(C.cream, 0.42, H - 0.4, 0.28, x, H / 2, 0.08)
      .pair("gold", 0.5, 0.12, 0.34, x, H - 0.5, 0.1)
      .pair(C.pinkDeep, 0.5, 0.9, 0.36, x, 0.45, 0.1);
  // mansard, dormers, towers
  for (let i = 0; i < 7; i++)
    k.box(i % 2 ? C.burg : "#7f1c2f", 24 - i * 0.42, 0.34, 1.8 - i * 0.16, 0, H + 0.45 + i * 0.34, -0.7);
  for (const x of [2.6, 5.6, 8.6])
    k.pair(C.cream, 1.05, 1.5, 0.7, x, H + 1.1, 0.05)
      .pair(C.blueDeep, 0.6, 0.95, 0.06, x, H + 1.05, 0.42)
      .pair(C.burg, 0.85, 0.14, 0.9, x + 0.3, H + 1.98, 0.05, -0.5)
      .pair(C.burg, 0.85, 0.14, 0.9, x - 0.3, H + 1.98, 0.05, 0.5);
  for (const s of [1, -1]) {
    k.cyl(C.pink, 1.35, 1.35, H + 1.6, s * 12.3, (H + 1.6) / 2, -0.2, 20).cyl(
      C.cream,
      1.5,
      1.5,
      0.3,
      s * 12.3,
      H + 1.6,
      -0.2,
      20,
    );
    k.lathe(
      C.burg,
      [
        [1.62, 0],
        [1.3, 0.6],
        [1.15, 1.2],
        [0.5, 2.3],
        [0.12, 3.1],
        [0.03, 4],
      ],
      s * 12.3,
      H + 1.75,
      -0.2,
    ).ball("gold", 0.2, s * 12.3, H + 5.7, -0.2);
    for (const y of [4.05, 7, 9.95]) k.cyl(C.cream, 1.45, 1.45, 0.2, s * 12.3, y, -0.2, 20);
    for (let i = 0; i < 5; i++)
      k.box(C.blueDeep, 0.5, 1.3, 0.08, s * 12.3, 2.3 + i * 2.75, 1.14).box(
        C.cream,
        0.66,
        0.1,
        0.16,
        s * 12.3,
        1.6 + i * 2.75,
        1.16,
      );
  }
  // sign on the roof
  const sw = 18,
    sh = 2.78;
  const letters = (col: string, rim: string) =>
    tex(2048, 316, (x) => {
      x.textAlign = "center";
      x.textBaseline = "middle";
      let s = 250;
      const T = PERSON.shortName;
      do {
        s -= 4;
        x.font = `${s}px ${c.f.lime}`;
      } while (x.measureText(T).width > 1960);
      x.lineJoin = "round";
      x.lineWidth = 11;
      x.strokeStyle = rim;
      x.strokeText(T, 1024, 168);
      x.fillStyle = col;
      x.fillText(T, 1024, 168);
    });
  const back = letters(C.burg, C.burg),
    face = letters("#fff3d8", C.burg);
  for (let i = 0; i < 4; i++)
    g.add(
      put(
        new THREE.Mesh(
          new THREE.PlaneGeometry(sw, sh),
          new THREE.MeshBasicMaterial({ map: i === 3 ? face : back, transparent: true, alphaTest: 0.4 }),
        ),
        0,
        H + 4.3,
        0.1 + i * 0.07,
      ),
    );
  k.box("gold", sw + 0.6, 0.1, 0.1, 0, H + 2.98, 0).box("gold", sw + 0.6, 0.1, 0.1, 0, H + 5.62, 0);
  for (let i = 0; i < 8; i++)
    k.pair("gold", 0.07, 2.9, 0.07, 0.95 + i * 1.12, H + 4, -0.05).pair(
      "gold",
      0.05,
      1.3,
      0.05,
      1.4 + i * 0.85,
      H + 3.9,
      -0.12,
      0.8,
    );
  const lamps = lampSet(c, g);
  for (let i = 0; i < 5; i++) {
    lamps.add(1.75 * (i + 0.5), H + 5.75, 0.1, 1.1);
    lamps.add(-1.75 * (i + 0.5), H + 5.75, 0.1, 1.1);
  }
  // windows
  const fr = mergeGeometries(
    [
      [1.36, 0.14, 0.3, 0, 1.02],
      [1.5, 0.16, 0.42, 0, -1.02],
      [0.12, 2, 0.24, 0.62, 0],
      [0.12, 2, 0.24, -0.62, 0],
      [0.05, 2, 0.12, 0, 0],
      [1.2, 0.05, 0.12, 0, 0.35],
    ].map(([w, h, d, x, y]) => new THREE.BoxGeometry(w, h, d).translate(x, y, 0.05)),
  )!;
  const shut = mergeGeometries(
    [-0.86, 0.86].flatMap((x) => [
      new THREE.BoxGeometry(0.42, 2, 0.08).translate(x, 0, 0.08),
      ...[0, 1, 2, 3, 4, 5].map((i) =>
        new THREE.BoxGeometry(0.32, 0.05, 0.12).translate(x, -0.75 + i * 0.3, 0.1),
      ),
    ]),
  )!;
  const pos: [number, number][] = [];
  for (const y of [2.4, 5.55, 8.5, 11.4])
    for (const x of [3.55, 5.55, 8.35, 10.35]) pos.push([x, y], [-x, y]);
  for (const y of [5.55, 8.5, 11.4]) pos.push([1.2, y], [-1.2, y]);
  const N = pos.length,
    frames = new THREE.InstancedMesh(fr, new THREE.MeshLambertMaterial({ color: C.white }), N),
    shuts = new THREE.InstancedMesh(shut, new THREE.MeshLambertMaterial({ color: "#7fb0bd" }), N);
  const wt = tex(128, 192, (x) => {
    // curtains, lamp and a little life behind the glass
    x.fillStyle = "#fff";
    x.fillRect(0, 0, 128, 192);
    x.fillStyle = "#d9b98a";
    x.fillRect(0, 150, 128, 42);
    x.fillStyle = "#a86a4a";
    x.fillRect(58, 96, 12, 60);
    x.beginPath();
    x.moveTo(40, 100);
    x.lineTo(88, 100);
    x.lineTo(76, 66);
    x.lineTo(52, 66);
    x.fill();
    for (const s of [0, 1]) {
      x.save();
      if (s) {
        x.translate(128, 0);
        x.scale(-1, 1);
      }
      x.fillStyle = "#d98a9a";
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(62, 0);
      x.quadraticCurveTo(54, 90, 14, 120);
      x.lineTo(22, 192);
      x.lineTo(0, 192);
      x.fill();
      x.strokeStyle = "#b8606f";
      for (let i = 1; i < 5; i++) {
        x.beginPath();
        x.moveTo(i * 12, 0);
        x.quadraticCurveTo(i * 10, 80, i * 3, 118);
        x.stroke();
      }
      x.restore();
    }
  });
  const panes = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1.2, 2),
      new THREE.MeshBasicMaterial({ map: wt }),
      N,
    ),
    M = new THREE.Matrix4();
  const lit = pos.map((_, i) => ({ v: 0, want: 0, at: 0.4 + ((i * 7) % N) * 0.09, man: false })),
    col = new THREE.Color(),
    dark = new THREE.Color("#5d8492"),
    warm = new THREE.Color("#ffdc93");
  pos.forEach(([x, y], i) => {
    M.makeTranslation(x, y, 0.02);
    frames.setMatrixAt(i, M);
    shuts.setMatrixAt(i, M);
    M.makeTranslation(x, y, 0.04);
    panes.setMatrixAt(i, M);
    panes.setColorAt(i, dark);
    if (y > 3) {
      k.box(C.burg, 1.3, 0.2, 0.3, x, y - 1.2, 0.3);
      for (let q = 0; q < 5; q++)
        k.ball(q % 2 ? C.white : C.red, 0.11, x - 0.48 + q * 0.24, y - 1.02, 0.32, 6);
    }
  });
  frames.castShadow = true;
  g.add(frames, shuts, panes);
  hots.push({
    o: panes,
    label: "Switch the light",
    s: () => lit.reduce((a, l) => a + l.want, 0),
    click: (h) => {
      const l = lit[h.instanceId ?? 0];
      l.man = true;
      l.want = l.want ? 0 : 1;
      c.snd.tone(l.want ? 660 : 420, { dur: 0.09, type: "triangle", gain: 0.12 });
    },
  });
  // porch
  k.pair(C.cream, 0.5, 3.8, 0.7, 1.85, 1.9, 0.2).box(C.cream, 4.6, 0.4, 0.9, 0, 3.95, 0.2);
  for (let i = 0; i < 9; i++)
    k.add(
      new THREE.CylinderGeometry(1.5, 1.5, 0.42, 14, 1, false, -Math.PI / 2, Math.PI),
      i % 2 ? C.cream : C.burg,
      (i - 4) * 0.42,
      3.35,
      0.7,
      0,
      0,
      Math.PI / 2,
    );
  const greet = sign(guest ? `Welcome, ${guest}` : "Welcome", c.f.lime, {
    w: 768,
    h: 128,
    bg: C.burg,
    fg: "#ffe6ae",
  });
  g.add(
    put(
      new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.7), new THREE.MeshBasicMaterial({ map: greet })),
      0,
      5.02,
      1.1,
    ),
  );
  k.box("gold", 4.4, 0.84, 0.1, 0, 5.02, 1.02);
  // revolving door
  const doors: THREE.Group[] = [];
  let spin = 0,
    spinV = 0;
  for (let i = 0; i < 4; i++) {
    const d = new THREE.Group(),
      q = new Kit();
    q.box(C.wood, 0.08, 3.1, 0.09, 0.05, 1.6, 0)
      .box(C.wood, 0.1, 3.1, 0.09, 1.3, 1.6, 0)
      .box(C.wood, 1.3, 0.12, 0.09, 0.67, 3.1, 0)
      .box(C.wood, 1.3, 0.4, 0.09, 0.67, 0.22, 0)
      .box("gold", 0.6, 0.06, 0.16, 0.7, 1.25, 0);
    d.add(q.bake(c.m));
    d.add(
      put(
        new THREE.Mesh(
          new THREE.PlaneGeometry(1.2, 2.6),
          new THREE.MeshLambertMaterial({
            color: "#d9eef2",
            transparent: true,
            opacity: 0.35,
            side: 2,
            depthWrite: false,
          }),
        ),
        0.67,
        1.72,
        0,
      ),
    );
    doors.push(d);
    g.add(d);
  }
  const drum = put(
    new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 3.1, 12),
      new THREE.MeshBasicMaterial({ visible: false }),
    ),
    0,
    1.6,
    0,
  );
  g.add(drum);
  hots.push({
    o: drum,
    label: "Spin the door",
    s: () => spinV,
    click: () => {
      spinV += 13;
      c.snd.noise({ freq: 500, dur: 0.5, gain: 0.1 });
    },
    drag: (dx) => {
      spinV = dx * 0.6;
    },
  });
  // garden
  for (let i = 0; i < 4; i++)
    for (const s of [1, -1]) {
      const x = s * (4.2 + i * 2.9),
        z = 7.5 + i * 0.3;
      k.cyl(C.must, 0.5, 0.38, 0.7, x, 0.35, z).cyl(C.wood, 0.07, 0.07, 0.5, x, 0.9, z);
      if (i % 2) {
        k.ball(C.green, 0.62, x, 1.5, z, 14)
          .ball("#7eab8b", 0.42, x, 2.35, z, 12)
          .ball("#8cbb99", 0.25, x, 2.95, z, 10);
      } else k.cyl(C.green, 0.02, 0.75, 1.5, x, 1.7, z, 12).cyl("#7eab8b", 0.02, 0.55, 1.2, x, 2.5, z, 12);
    }
  for (const z of [4, 13, 20])
    for (const s of [1, -1]) {
      const x = s * 2.5;
      k.cyl(C.burg, 0.05, 0.09, 3, x, 1.5, z, 10)
        .cyl(C.burg, 0.18, 0.24, 0.3, x, 0.15, z, 10)
        .ring("gold", 0.16, 0.025, x, 3, z)
        .ball("gold", 0.05, x, 3.55, z, 8);
      lamps.add(x, 3.28, z, 2.4);
      g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), c.m.shade), x, 0.03, z, 0, -Math.PI / 2));
    }
  const men = [bellhop(c), bellhop(c)];
  men.forEach((b, i) => {
    put(b.g, (i ? 1 : -1) * 2.75, 0, 1.6);
    b.g.scale.setScalar(1.25);
    g.add(b.g);
    hots.push({
      o: b.g,
      label: "Say hello",
      s: () => bow,
      click: () => {
        bow = 1;
        c.snd.tone(520, { dur: 0.12 });
        c.snd.tone(700, { dur: 0.16, delay: 0.1 });
      },
    });
  });
  let bow = 0;
  g.add(k.bake(c.m));
  // funicular
  const fk = new Kit();
  fk.box(C.red, 1.9, 0.9, 1, 0, 0.1, 0)
    .box(C.cream, 1.7, 0.35, 1.04, 0, 0.3, 0)
    .box(C.must, 2, 0.12, 1.1, 0, 0.62, 0)
    .pair(C.blueDeep, 0.34, 0.3, 1.08, 0.45, 0.3, 0);
  const cars = [fk.bake(c.m), new THREE.Group()];
  cars[1].add(cars[0].clone());
  cars.forEach((q) => {
    q.scale.setScalar(1.1);
    g.add(q);
  });
  const cab = new Kit();
  cab.pair("#8c6a72", 0.05, 14, 0.05, 22, 7.5, -8, -0.9);
  g.add(cab.bake(c.m, false));
  // snow
  const sp = new Float32Array(420 * 3);
  for (let i = 0; i < 420; i++) {
    sp[i * 3] = (R() - 0.5) * 44;
    sp[i * 3 + 1] = R() * 22;
    sp[i * 3 + 2] = 3 + R() * 24;
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  g.add(
    new THREE.Points(
      sg,
      new THREE.PointsMaterial({
        color: "#ffffff",
        size: 0.17,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        map: tex(32, 32, (x) => {
          const q = x.createRadialGradient(16, 16, 2, 16, 16, 15);
          q.addColorStop(0, "rgba(255,255,255,1)");
          q.addColorStop(0.55, "rgba(255,255,255,.9)");
          q.addColorStop(1, "rgba(255,255,255,0)");
          x.fillStyle = q;
          x.fillRect(0, 0, 32, 32);
        }),
      }),
    ),
  );
  return {
    g,
    a: -1,
    b: 0.1,
    hots,
    tick(dt, t, p, cam, ptr) {
      lamps.tick(dt, t, cam.position.z, 60);
      let ch = false;
      lit.forEach((l, i) => {
        if (!l.man && t > l.at && l.want === 0) l.want = (i * 5) % 9 === 4 ? 0.12 : 1;
        const v = damp(l.v, l.want, 9, dt);
        if (Math.abs(v - l.v) > 0.002) {
          l.v = v;
          panes.setColorAt(i, col.copy(dark).lerp(warm, v));
          ch = true;
        }
      });
      if (ch) panes.instanceColor!.needsUpdate = true;
      if (!c.reduced)
        for (let i = 0; i < 420; i++) {
          sp[i * 3 + 1] -= dt * (0.5 + (i % 5) * 0.12);
          sp[i * 3] += Math.sin(t + i) * dt * 0.2;
          if (sp[i * 3 + 1] < 0) sp[i * 3 + 1] = 21;
        }
      sg.attributes.position.needsUpdate = true;
      spinV = damp(spinV, 0, 0.55, dt);
      spin += dt * ((c.reduced ? 0 : 0.25) + spinV);
      const open = smooth(span(p, 0.056, 0.076));
      doors.forEach((d, i) => {
        const s = i < 2 ? 1 : -1,
          end = i % 2 ? -Math.PI / 2 : Math.PI / 2;
        let a = (spin + (i * Math.PI) / 2) % (Math.PI * 2);
        if (a > Math.PI) a -= Math.PI * 2;
        d.position.x = lerp(0, s * 1.5, open);
        d.rotation.y = lerp(a, end, open);
      });
      bow = damp(bow, 0, 2.2, dt);
      men.forEach((b) => {
        b.g.rotation.x = Math.sin(Math.min(1, bow) * Math.PI) * 0.45;
        b.head.rotation.y = damp(b.head.rotation.y, ptr.active ? ptr.x * 0.8 : 0, 5, dt);
        b.head.rotation.x = -ptr.y * 0.25;
      });
      cars.forEach((q, i) => {
        const s = i ? -1 : 1,
          u = 0.5 + 0.5 * Math.sin(t * 0.25 + (i ? Math.PI : 0));
        q.position.set(s * lerp(16.8, 27, u), lerp(3.4, 11.6, u), -7.6);
      });
    },
  };
}

/* ------------------------------------------------------------------- lobby */
export function lobby(c: Ctx): Zone {
  const g = new THREE.Group(),
    k = new Kit(),
    hots: Hot[] = [],
    Z0 = -1.2,
    Z1 = -26,
    L = Z0 - Z1,
    X = 7,
    H = 7.4,
    zc = (Z0 + Z1) / 2;
  const pap = paper("damask", "#f4c3cd", "#eaa9b8", C.must, 9, 3.4);
  for (const s of [1, -1]) g.add(put(wall(L, H, c.m.lam(pap), 0.5), s * X, H / 2, zc, (-s * Math.PI) / 2));
  g.add(
    put(
      wall(14, L, c.m.lam(paper("check", C.cream, "#e2a7ae", C.burg, 5, 9)), 0.4),
      0,
      0,
      zc,
      0,
      -Math.PI / 2,
    ),
  );
  g.add(
    put(
      wall(14, L, c.m.lam(paper("star", "#fbeadb", "#f1cfc4", C.must, 5, 9)), 0.4),
      0,
      H,
      zc,
      0,
      Math.PI / 2,
    ),
  );
  const bp = paper("damask", "#f4c3cd", "#eaa9b8", C.must, 2.2, 3);
  for (const s of [1, -1]) g.add(put(wall(5.6, H, c.m.lam(bp), 0.4), s * 4.2, H / 2, Z1));
  g.add(
    put(
      wall(2.8, H - 3.3, c.m.lam(paper("damask", "#f4c3cd", "#eaa9b8", C.must, 1.1, 1.6)), 0.3),
      0,
      3.3 + (H - 3.3) / 2,
      Z1,
    ),
  );
  const run = tex(
    256,
    256,
    (x) => {
      x.fillStyle = C.red;
      x.fillRect(0, 0, 256, 256);
      x.fillStyle = C.burg;
      x.fillRect(0, 0, 40, 256);
      x.fillRect(216, 0, 40, 256);
      x.fillStyle = C.must;
      for (const q of [36, 214, 6, 246]) x.fillRect(q, 0, 5, 256);
      motif(x, 128, 70, 50, "#c04552");
      motif(x, 128, 198, 50, C.must);
      for (let i = 0; i < 4; i++) {
        x.beginPath();
        x.arc(23, 32 + i * 64, 7, 0, 7);
        x.arc(233, 32 + i * 64, 7, 0, 7);
        x.fill();
      }
    },
    1,
    10,
  );
  g.add(put(wall(2.6, L, c.m.lam(run), 0.12), 0, 0.012, zc, 0, -Math.PI / 2));
  k.pair(C.cream, 0.12, 1.15, L, X - 0.05, 0.58, zc)
    .pair(C.must, 0.2, 0.07, L, X - 0.08, 1.18, zc)
    .pair(C.cream, 0.3, 0.3, L, X - 0.12, H - 0.15, zc)
    .pair("gold", 0.1, 0.05, L, X - 0.25, H - 0.36, zc);
  for (let i = 0; i < 12; i++) k.pair("#f0d9bf", 0.06, 0.7, 1.5, X - 0.13, 0.58, Z0 - 1.3 - i * 2.05);
  k.pair(C.cream, 5.6, 1.15, 0.12, 4.2, 0.58, Z1 + 0.06)
    .pair(C.must, 5.6, 0.07, 0.2, 4.2, 1.18, Z1 + 0.1)
    .box(C.cream, 14, 0.3, 0.3, 0, H - 0.15, Z1 + 0.15);
  // columns and balconies
  for (const z of [-4.5, -11, -17.5, -23.6]) {
    for (const s of [1, -1]) {
      k.lathe(
        "#eec7a8",
        [
          [0.42, 0],
          [0.42, 0.22],
          [0.3, 0.3],
          [0.27, 0.5],
          [0.24, 3.2],
          [0.34, 3.42],
          [0.42, 3.5],
          [0.42, 3.6],
        ],
        s * 5,
        0,
        z,
      )
        .ring("gold", 0.29, 0.035, s * 5, 0.42, z, Math.PI / 2)
        .ring("gold", 0.27, 0.035, s * 5, 3.2, z, Math.PI / 2)
        .lathe(
          "#eec7a8",
          [
            [0.3, 0],
            [0.2, 0.2],
            [0.19, 2.9],
            [0.34, 3.2],
          ],
          s * 5,
          4,
          z,
        );
      g.add(
        put(new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7), c.m.shade), s * 5, 0.02, z, 0, -Math.PI / 2),
      );
    }
  }
  k.pair(C.cream, 2.3, 0.34, L, 5.9, 3.76, zc)
    .pair("gold", 0.06, 0.08, L, 4.74, 3.76, zc)
    .pair(C.burg, 0.1, 0.09, L, 4.85, 4.75, zc);
  for (let i = 0; i < 60; i++) k.pair("gold", 0.03, 0.8, 0.03, 4.85, 4.33, Z0 - 0.3 - i * 0.41);
  // grand stairs, one each side of the lift
  for (let i = 0; i < 14; i++)
    k.pair(i % 2 ? C.cream : "#f1dcc4", 0.3, 0.27 * (i + 1), 1.7, 2.2 + i * 0.28, 0.135 * (i + 1), Z1 + 1.1)
      .pair(C.red, 0.31, 0.02, 1.1, 2.2 + i * 0.28, 0.27 * (i + 1) + 0.012, Z1 + 1.1)
      .pair("gold", 0.03, 0.9, 0.03, 2.2 + i * 0.28, 0.27 * (i + 1) + 0.45, Z1 + 1.98);
  k.pair(C.burg, 5.3, 0.1, 0.1, 4, 2.85, Z1 + 1.98, 0.767);
  for (const s of [1, -1])
    k.ball("gold", 0.16, s * 2.05, 1.42, Z1 + 1.98).cyl(C.cream, 0.1, 0.13, 1.3, s * 2.05, 0.65, Z1 + 1.98);
  // lift surround with arch and pointer
  k.pair(C.burg, 0.3, 3.4, 0.3, 1.4, 1.7, Z1 + 0.12)
    .box(C.burg, 3.2, 0.3, 0.34, 0, 3.4, Z1 + 0.12)
    .ring("gold", 1.15, 0.05, 0, 3.6, Z1 + 0.2, 0, Math.PI);
  const arch = new THREE.Mesh(
    new THREE.CircleGeometry(1.13, 28, 0, Math.PI),
    new THREE.MeshLambertMaterial({ color: C.cream }),
  );
  g.add(put(arch, 0, 3.6, Z1 + 0.16));
  for (let i = 0; i < 7; i++)
    k.box(
      C.burg,
      0.04,
      0.14,
      0.02,
      Math.cos((i * Math.PI) / 6) * 0.96,
      3.6 + Math.sin((i * Math.PI) / 6) * 0.96,
      Z1 + 0.2,
      (i * Math.PI) / 6 - Math.PI / 2,
    );
  const needle = new THREE.Group(),
    nk = new Kit();
  nk.box(C.red, 0.05, 0.8, 0.03, 0, 0.4, 0).ball("gold", 0.09, 0, 0, 0);
  needle.add(nk.bake(c.m));
  g.add(put(needle, 0, 3.62, Z1 + 0.26));
  const nm = sign("The Undocumented Hotel", c.f.lime, { w: 1024, h: 150, bg: C.burg, fg: "#ffe0a0" });
  g.add(
    put(
      new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.8), new THREE.MeshBasicMaterial({ map: nm })),
      0,
      5.7,
      Z1 + 0.12,
    ),
  );
  k.box("gold", 5.56, 0.94, 0.06, 0, 5.7, Z1 + 0.06);
  const dr = [1, -1].map((s) => {
    const q = new Kit();
    q.box("gold", 1.24, 3.2, 0.06, 0, 1.6, 0)
      .box(C.burg, 0.98, 1.2, 0.03, 0, 2.3, 0.04)
      .box(C.burg, 0.98, 1.2, 0.03, 0, 0.85, 0.04)
      .ring("gold", 0.3, 0.03, 0, 2.3, 0.07)
      .ring("gold", 0.3, 0.03, 0, 0.85, 0.07);
    const d = q.bake(c.m);
    g.add(put(d, s * 0.62, 0, Z1 + 0.02));
    return d;
  });
  // desk with bell, lamps, book
  const D = -15;
  k.box(C.burg, 4.4, 1.02, 0.95, 0, 0.51, D)
    .box(C.wood, 4.7, 0.09, 1.2, 0, 1.06, D)
    .box("gold", 4.72, 0.03, 1.22, 0, 1.0, D)
    .box(C.wood, 4.55, 0.16, 1.05, 0, 0.08, D);
  for (let i = -2; i <= 2; i++)
    k.box(C.red, 0.72, 0.66, 0.05, i * 0.86, 0.54, D + 0.48)
      .box("gold", 0.36, 0.03, 0.03, i * 0.86, 0.86, D + 0.5)
      .box("gold", 0.36, 0.03, 0.03, i * 0.86, 0.22, D + 0.5);
  g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.6), c.m.shade), 0, 0.03, D + 0.3, 0, -Math.PI / 2));
  k.pair(C.white, 0.42, 0.03, 0.56, 0.22, 1.14, D + 0.2, 0.09).box(
    C.burg,
    0.96,
    0.02,
    0.62,
    0,
    1.115,
    D + 0.2,
  );
  for (let i = 0; i < 6; i++) k.pair("#b98a8f", 0.3, 0.004, 0.012, 0.22, 1.162, D + 0.02 + i * 0.07, 0.09);
  const lamps = lampSet(c, g);
  for (const s of [1, -1]) {
    k.cyl("gold", 0.03, 0.14, 0.42, s * 1.6, 1.3, D).add(
      new THREE.CylinderGeometry(0.13, 0.32, 0.32, 16, 1),
      C.pinkDeep,
      s * 1.6,
      1.66,
      D,
    );
    lamps.add(s * 1.6, 1.52, D + 0.2, 1.8, false);
    k.lathe(
      C.blueDeep,
      [
        [0.1, 0],
        [0.17, 0.12],
        [0.08, 0.3],
        [0.12, 0.36],
      ],
      s * 1.05,
      1.1,
      D,
    );
    for (let i = 0; i < 7; i++)
      k.ball(
        i % 2 ? C.pink : C.white,
        0.09,
        s * 1.05 + Math.cos(i) * 0.13,
        1.56 + (i % 3) * 0.08,
        D + Math.sin(i) * 0.12,
        8,
      );
  }
  for (const z of [-7.8, -14.2, -20.6])
    for (const s of [1, -1]) {
      k.box("gold", 0.06, 0.4, 0.12, s * (X - 0.06), 2.3, z)
        .box("gold", 0.3, 0.04, 0.04, s * (X - 0.2), 2.3, z)
        .cyl(C.cream, 0.1, 0.16, 0.24, s * (X - 0.35), 2.48, z);
      lamps.add(s * (X - 0.36), 2.5, z, 2.2, false);
    }
  // chandeliers
  const ch = [-10.8, -19].map((z) => {
    const q = new Kit(),
      o = new THREE.Group();
    q.cyl("gold", 0.025, 0.025, 1.6, 0, -0.8, 0, 6)
      .ball("gold", 0.2, 0, -1.6, 0)
      .lathe(
        "gold",
        [
          [0.04, 0],
          [0.18, 0.15],
          [0.05, 0.5],
        ],
        0,
        -2.3,
        0,
      );
    for (const [r, y, n] of [
      [1.25, -1.75, 12],
      [0.75, -1.3, 8],
    ]) {
      q.ring("gold", r, 0.035, 0, y, 0, Math.PI / 2);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        q.cyl(C.white, 0.035, 0.035, 0.2, Math.cos(a) * r, y + 0.12, Math.sin(a) * r, 8)
          .ball("#fff2cc", 0.06, Math.cos(a) * r, y + 0.28, Math.sin(a) * r, 8)
          .ball("#e8f4f4", 0.045, Math.cos(a) * r, y - 0.12, Math.sin(a) * r, 6);
      }
    }
    o.add(q.bake(c.m, false));
    const gl = put(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3), c.m.glow), 0, -1.5, 1.3);
    o.add(gl);
    g.add(put(o, 0, H, z));
    const st = { o, a: 0, v: 0 };
    hots.push({
      o,
      label: "Push the chandelier",
      s: () => st.a,
      click: () => {
        st.v += 1.6;
        for (let i = 0; i < 6; i++) c.snd.tone(1500 + i * 240, { dur: 0.3, gain: 0.05, delay: i * 0.05 });
      },
    });
    return st;
  });
  // staff, trolley, bell
  const men = [1, -1].map((s) => {
    const b = bellhop(c);
    put(b.g, s * 2.35, 0, D - 0.35);
    g.add(b.g);
    hots.push({
      o: b.g,
      label: "Say hello",
      click: () => {
        bow = 1;
        c.snd.tone(520, { dur: 0.12 });
      },
    });
    return b;
  });
  let bow = 0;
  const tk = new Kit(),
    trolley = new THREE.Group();
  tk.box("gold", 1.7, 0.06, 0.8, 0, 0.32, 0)
    .box(C.red, 1.6, 0.05, 0.72, 0, 0.36, 0)
    .pair("gold", 0.05, 1.6, 0.05, 0.8, 1.1, 0)
    .cyl("gold", 0.03, 0.03, 1.6, 0, 1.9, 0, 8, 0, Math.PI / 2)
    .pair(C.ink, 0.22, 0.22, 0.06, 0.6, 0.12, 0.3)
    .box(C.wood, 1.1, 0.45, 0.6, -0.1, 0.62, 0)
    .box("gold", 0.08, 0.46, 0.62, -0.4, 0.62, 0)
    .box(C.blue, 0.85, 0.36, 0.5, 0.05, 1.02, 0)
    .box(C.must, 0.6, 0.28, 0.4, 0, 1.35, 0)
    .cyl(C.pink, 0.24, 0.24, 0.26, 0, 1.62, 0);
  trolley.add(tk.bake(c.m));
  const por = bellhop(c);
  put(por.g, -1.35, 0, 0, Math.PI / 2);
  trolley.add(por.g);
  g.add(put(trolley, -9, 0, -20.6));
  let roll = -1;
  const bell = makeBell(c, () => {
    bow = 1;
    roll = 0;
  });
  g.add(put(bell.g, 0, 1.12, D + 0.72));
  bell.g.scale.setScalar(0.9);
  hots.push(bell.hot);
  g.add(k.bake(c.m));
  return {
    g,
    a: 0.03,
    b: 0.215,
    hots,
    api: { ring: bell.ring },
    tick(dt, t, p, cam, ptr) {
      lamps.tick(dt, t, cam.position.z);
      bell.tick(dt);
      const o = smooth(span(p, 0.165, 0.178));
      dr[0].position.x = 0.62 + o * 1.2;
      dr[1].position.x = -0.62 - o * 1.2;
      needle.rotation.z = lerp(1.35, -1.35, smooth(span(p, 0.09, 0.17))) + Math.sin(t * 3) * 0.015;
      ch.forEach((s, i) => {
        s.v += (-s.a * 9 - s.v * 0.5) * dt;
        s.a += s.v * dt;
        s.o.rotation.z = s.a * 0.25 + Math.sin(t * 0.7 + i) * 0.008;
      });
      if (!c.reduced && roll < 0 && p > 0.095 && p < 0.16) roll = 0;
      if (p < 0.06) roll = -1;
      if (roll >= 0) {
        roll += dt * 1.5;
        trolley.position.x = -9 + (roll % 26);
        trolley.visible = roll % 26 < 18;
      }
      bow = damp(bow, 0, 2.2, dt);
      men.forEach((b) => {
        b.g.rotation.x = Math.sin(Math.min(1, bow) * Math.PI) * 0.4;
        b.head.rotation.y = damp(b.head.rotation.y, ptr.active ? ptr.x * 0.9 : 0, 5, dt);
      });
    },
  };
}
export function makeBell(c: Ctx, onRing: () => void) {
  const g = new THREE.Group(),
    k = new Kit(),
    top = new THREE.Group(),
    b = new Kit();
  k.cyl(C.ink, 0.2, 0.22, 0.05, 0, 0.025, 0, 24).cyl("gold", 0.18, 0.19, 0.03, 0, 0.065, 0, 24);
  g.add(k.bake(c.m));
  b.lathe(
    "gold",
    [
      [0.175, 0],
      [0.17, 0.05],
      [0.14, 0.11],
      [0.08, 0.15],
      [0.001, 0.165],
    ],
    0,
    0.08,
    0,
  );
  top.add(b.bake(c.m));
  g.add(top);
  const q = new Kit();
  q.cyl("gold", 0.02, 0.02, 0.06, 0, 0.26, 0, 10).ball("gold", 0.036, 0, 0.3, 0, 12);
  const knob = q.bake(c.m);
  g.add(knob);
  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 8, 6),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hit.position.y = 0.15;
  g.add(hit);
  let v = 0,
    y = 0,
    kn = 0;
  const ring = () => {
    v = 1.5;
    kn = 1;
    [2093, 4186, 5274, 6270].forEach((f, i) => c.snd.tone(f, { dur: 1.8 - i * 0.35, gain: 0.16 / (i + 1) }));
    c.snd.noise({ freq: 5000, dur: 0.03, gain: 0.2 });
    onRing();
  };
  return {
    g,
    ring,
    hot: { o: hit, label: "Ring the bell", s: () => y, click: ring } as Hot,
    tick(dt: number) {
      v += (-y * 260 - v * 9) * dt;
      y += v * dt;
      kn = damp(kn, 0, 11, dt);
      g.children[1].position.y = Math.max(0, y);
      g.scale.y = g.scale.x * (1 - y * 0.8);
      top.rotation.z = y * 1.6;
      knob.position.y = -kn * 0.05 + Math.max(0, y);
    },
  };
}

/* -------------------------------------------------------------------- lift */
export function lift(c: Ctx): Zone {
  const g = new THREE.Group(),
    car = new THREE.Group(),
    k = new Kit(),
    hots: Hot[] = [],
    zf = -29;
  const quilt = tex(
    256,
    256,
    (x) => {
      x.fillStyle = "#6d4a7e";
      x.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 8; j++) {
          const cx = i * 64 + (j % 2 ? 32 : 0),
            cy = j * 32;
          const q = x.createRadialGradient(cx, cy - 6, 2, cx, cy, 34);
          q.addColorStop(0, "#8a6499");
          q.addColorStop(1, "#4b2f59");
          x.fillStyle = q;
          x.beginPath();
          x.moveTo(cx, cy - 32);
          x.lineTo(cx + 32, cy);
          x.lineTo(cx, cy + 32);
          x.lineTo(cx - 32, cy);
          x.fill();
          x.fillStyle = C.must;
          x.beginPath();
          x.arc(cx, cy + 32, 4, 0, 7);
          x.fill();
        }
    },
    2.2,
    2.4,
  );
  for (const s of [1, -1])
    car.add(put(wall(3.2, 3.2, c.m.lam(quilt), 0.5, 1), s * 1.5, 1.6, -27.4, (-s * Math.PI) / 2));
  car.add(
    put(
      wall(3, 3.2, c.m.lam(paper("hex", C.purple, C.must, C.cream, 3, 3)), 0.3),
      0,
      0.01,
      -27.4,
      0,
      -Math.PI / 2,
    ),
    put(
      wall(3, 3.2, c.m.lam(paper("star", C.cream, C.pink, C.must, 2, 2)), 0.4),
      0,
      3.2,
      -27.4,
      0,
      Math.PI / 2,
    ),
  );
  k.pair(C.wood, 0.36, 3.2, 0.12, 1.33, 1.6, zf)
    .box(C.wood, 3, 0.86, 0.12, 0, 2.86, zf)
    .pair("gold", 0.04, 2.4, 0.16, 1.14, 1.2, zf)
    .box("gold", 2.3, 0.04, 0.16, 0, 2.42, zf)
    .pair(C.wood, 0.14, 0.14, 3.1, 1.42, 0.95, -27.4)
    .pair("gold", 0.05, 0.05, 3, 1.36, 1.05, -27.4);
  for (let i = 0; i < 4; i++) k.pair(C.woodL, 0.22, 0.46, 0.03, 1.32, 0.35 + i * 0.62, zf + 0.07);
  const dial = tex(512, 270, (x) => {
    x.fillStyle = "#fff4dc";
    x.beginPath();
    x.arc(256, 256, 246, Math.PI, 0);
    x.fill();
    x.strokeStyle = C.burg;
    x.lineWidth = 6;
    x.stroke();
    x.lineWidth = 2;
    x.beginPath();
    x.arc(256, 256, 226, Math.PI, 0);
    x.stroke();
    x.fillStyle = C.burg;
    x.textAlign = "center";
    x.textBaseline = "middle";
    [
      ["Lobby", 0.12],
      ["2023", 0.37],
      ["2025", 0.63],
      ["Now", 0.88],
    ].forEach(([s, a]) => {
      const n = Math.PI * (1 + (a as number));
      x.save();
      x.translate(256 + Math.cos(n) * 180, 256 + Math.sin(n) * 180);
      x.rotate(n + Math.PI / 2);
      x.font = `46px ${c.f.lime}`;
      x.fillText(s as string, 0, 0);
      x.restore();
    });
    for (let i = 0; i <= 24; i++) {
      const n = Math.PI * (1 + i / 24);
      x.beginPath();
      x.moveTo(256 + Math.cos(n) * 226, 256 + Math.sin(n) * 226);
      x.lineTo(256 + Math.cos(n) * (i % 2 ? 216 : 208), 256 + Math.sin(n) * (i % 2 ? 216 : 208));
      x.stroke();
    }
  });
  car.add(
    put(
      new THREE.Mesh(
        new THREE.PlaneGeometry(1.36, 0.717),
        new THREE.MeshBasicMaterial({ map: dial, transparent: true }),
      ),
      0,
      2.82,
      zf + 0.09,
    ),
  );
  k.ring("gold", 0.68, 0.035, 0, 2.5, zf + 0.09, 0, Math.PI).box(
    "gold",
    1.42,
    0.05,
    0.08,
    0,
    2.48,
    zf + 0.09,
  );
  const needle = new THREE.Group(),
    nk = new Kit();
  nk.box(C.red, 0.035, 0.4, 0.02, 0, 0.2, 0).ball("gold", 0.06, 0, 0, 0);
  needle.add(nk.bake(c.m, false));
  car.add(put(needle, 0, 2.5, zf + 0.13));
  // folding brass gate
  const gates = [1, -1].map((s) => {
    const q = new Kit();
    for (let i = 0; i <= 6; i++) q.box("gold", 0.028, 2.36, 0.03, s * i * 0.19, 1.2, 0);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        q.box("gold", 0.018, 0.43, 0.014, s * (i * 0.19 + 0.095), 0.22 + j * 0.39, 0.012, 0.45);
        q.box("gold", 0.018, 0.43, 0.014, s * (i * 0.19 + 0.095), 0.22 + j * 0.39, -0.012, -0.45);
      }
    const o = q.bake(c.m, false);
    const gr = new THREE.Group();
    gr.add(o);
    o.position.x = -s * 1.14;
    car.add(put(gr, s * 1.14, 0, zf + 0.02));
    return gr;
  });
  const zed = tex(64, 64, (x) => {
    x.fillStyle = "#fff4e2";
    x.font = `54px ${c.f.lime}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText("z", 32, 32);
  });
  // two levers, because one would be lopsided
  const lev = [1, -1].map((s) => {
    const q = new Kit(),
      base = new THREE.Group(),
      arm = new THREE.Group();
    k.box("gold", 0.24, 0.42, 0.05, s * 1.32, 1.28, zf + 0.1).cyl(
      C.ink,
      0.09,
      0.09,
      0.04,
      s * 1.32,
      1.28,
      zf + 0.13,
      16,
      Math.PI / 2,
    );
    q.box("gold", 0.035, 0.3, 0.035, 0, 0.15, 0.06).ball(C.red, 0.07, 0, 0.32, 0.06, 12);
    arm.add(q.bake(c.m));
    base.add(arm);
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.8, 0.3),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    base.add(hit);
    car.add(put(base, s * 1.32, 1.28, zf + 0.12));
    hots.push({
      o: hit,
      label: "Pull the lever",
      s: () => la,
      click: () => pull(),
      drag: (_dx, dy) => {
        tug = Math.max(0, tug + dy);
        if (tug > 14) {
          tug = 0;
          pull();
        }
      },
      drop: () => {
        tug = 0;
      },
    });
    return arm;
  });
  let la = 0,
    lv = 0,
    last = 0,
    tug = 0;
  const pull = () => {
    const n = performance.now();
    if (n - last < 900) return;
    last = n;
    lv = -16;
    c.snd.tone(140, { dur: 0.2, type: "square", gain: 0.06 });
    c.snd.tone(980, { dur: 0.7, gain: 0.12, delay: 0.25 });
    c.emit("lift");
  };
  car.add(k.bake(c.m));
  const lamps = lampSet(c, car);
  lamps.add(0, 3.1, -28.2, 2.2);
  g.add(car);
  // shaft between storeys
  const brick = (h: number) =>
    tex(
      256,
      256,
      (x) => {
        x.fillStyle = "#c9929a";
        x.fillRect(0, 0, 256, 256);
        for (let j = 0; j < 8; j++)
          for (let i = -1; i < 4; i++) {
            x.fillStyle = ["#dca5ab", "#d3989f", "#e3b0b3"][(i + j * 2 + 4) % 3];
            x.fillRect(i * 64 + (j % 2) * 32 + 2, j * 32 + 2, 60, 28);
          }
      },
      1.6,
      h / 1.7,
    );
  F.forEach((y, i) => {
    const h = 9 - 3.2;
    if (i < 3) g.add(put(wall(3, h, c.m.lam(brick(h)), 0.3), 0, y + 3.2 + h / 2, -29.5));
    const t = sign(["Lobby", "2023", "2025", "Now"][i], c.f.lime, {
      w: 512,
      h: 200,
      bg: C.cream,
      fg: C.burg,
    });
    if (i)
      g.add(
        put(
          new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.66), new THREE.MeshBasicMaterial({ map: t })),
          0,
          y - 1.4,
          -29.45,
        ),
      );
  });
  g.add(put(wall(3, 3.4, c.m.lam(paper("fan", C.blue, C.cream, C.blueDeep, 2, 2.2)), 0.4), 0, 1.6, -29.5));
  const up = sign("Going up", c.f.lime, { w: 512, h: 160, bg: C.burg, fg: "#ffe0a0" });
  g.add(
    put(
      new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.47), new THREE.MeshBasicMaterial({ map: up })),
      0,
      1.62,
      -28.78,
    ),
  );
  // life between the floors: three lit windows the lift rides past
  const nook = (y: number, back: string, build: (q: Kit, o: THREE.Group) => (t: number) => void) => {
    const o = new THREE.Group(),
      q = new Kit();
    q.box(back, 1.9, 1.5, 0.03, 0, 0.75, 0)
      .box("gold", 2.02, 0.06, 0.4, 0, -0.03, 0.17)
      .box("gold", 2.02, 0.06, 0.4, 0, 1.53, 0.17)
      .pair("gold", 0.06, 1.56, 0.4, 0.98, 0.75, 0.17)
      .box(C.woodL, 1.9, 0.03, 0.36, 0, 0.015, 0.18);
    const run = build(q, o);
    o.add(q.bake(c.m));
    const l = put(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), c.m.glow), 0, 1.4, 0.34);
    l.scale.setScalar(0.9);
    o.add(l);
    g.add(put(o, 0, y, -29.44));
    return { o, y, run };
  };
  const nooks = [
    nook(F[0] + 5.0, "#a9ccd6", (q, o) => {
      // the laundry
      q.box(C.white, 0.6, 0.72, 0.28, -0.52, 0.39, 0.17)
        .box(C.must, 0.6, 0.1, 0.285, -0.52, 0.72, 0.17)
        .ring("gold", 0.2, 0.025, -0.52, 0.34, 0.32)
        .box(C.white, 0.6, 0.72, 0.28, 0.6, 0.39, 0.17)
        .box(C.red, 0.6, 0.1, 0.285, 0.6, 0.72, 0.17)
        .ring("gold", 0.2, 0.025, 0.6, 0.34, 0.32)
        .box(C.wood, 0.34, 0.2, 0.24, 0.05, 0.13, 0.2)
        .ball(C.pink, 0.12, 0, 0.26, 0.2, 9)
        .ball(C.cream, 0.1, 0.12, 0.25, 0.2, 9)
        .box(C.ink, 1.84, 0.012, 0.012, 0, 1.36, 0.2);
      const drums = [-0.52, 0.6].map((x, i) => {
        const d = new THREE.Group(),
          z = new Kit();
        z.cyl("#5f95a6", 0.18, 0.18, 0.02, 0, 0, 0, 20, Math.PI / 2)
          .ball(i ? C.pink : C.cream, 0.07, 0.08, 0.03, 0.02, 8)
          .ball(i ? C.must : C.red, 0.06, -0.07, -0.05, 0.02, 8);
        d.add(z.bake(c.m, false));
        o.add(put(d, x, 0.34, 0.33));
        return d;
      });
      const wash = [C.purple, C.red, C.white, C.purple, C.must].map((col, i) => {
        const d = new THREE.Group(),
          z = new Kit();
        if (i % 2) z.box(col, 0.13, 0.26, 0.03, 0, -0.14, 0).box(col, 0.2, 0.09, 0.03, 0.04, -0.29, 0);
        else z.box(col, 0.2, 0.3, 0.03, 0, -0.16, 0).pair(col, 0.09, 0.17, 0.03, 0.13, -0.09, 0, 0.5);
        d.add(z.bake(c.m, false));
        o.add(put(d, -0.72 + i * 0.36, 1.36, 0.22));
        return d;
      });
      return (t) => {
        drums.forEach((d, i) => {
          d.rotation.z = -t * (5 + i * 2);
        });
        wash.forEach((d, i) => {
          d.rotation.z = Math.sin(t * 1.8 + i * 0.9) * 0.16;
        });
      };
    }),
    nook(F[1] + 5.0, "#6d4a7e", (q, o) => {
      // the hotel cat, asleep on the warm pipes
      for (const [y, col] of [
        [0.34, "gold"],
        [0.52, C.red],
      ] as const)
        q.cyl(col, 0.055, 0.055, 1.9, 0, y, 0.16, 12, 0, Math.PI / 2);
      for (const x of [-0.72, 0.74])
        q.cyl("gold", 0.05, 0.05, 1.5, x, 0.75, 0.1, 12)
          .ring("gold", 0.13, 0.022, x, 0.95, 0.2)
          .cyl(C.cream, 0.1, 0.1, 0.03, x, 1.25, 0.2, 16, Math.PI / 2);
      const cat = new THREE.Group(),
        z = new Kit();
      z.ball(C.must, 0.2, 0, 0.17, 0, 14)
        .ball(C.must, 0.17, 0.17, 0.15, 0, 14)
        .ball(C.must, 0.14, -0.25, 0.2, 0.05, 14)
        .add(new THREE.ConeGeometry(0.05, 0.1, 4), C.must, -0.32, 0.34, 0.04)
        .add(new THREE.ConeGeometry(0.05, 0.1, 4), C.must, -0.18, 0.34, 0.04)
        .ball(C.pink, 0.016, -0.27, 0.2, 0.19, 6)
        .box(C.ink, 0.05, 0.012, 0.01, -0.32, 0.235, 0.17)
        .box(C.ink, 0.05, 0.012, 0.01, -0.21, 0.235, 0.18)
        .cyl(C.red, 0.1, 0.1, 0.03, -0.18, 0.12, 0.05, 14, 0, 1.2);
      cat.add(z.bake(c.m, false));
      o.add(put(cat, 0, 0.56, 0.2));
      const tail = new THREE.Group(),
        v = new Kit();
      v.box(C.must, 0.055, 0.42, 0.05, 0, -0.2, 0).ball(C.cream, 0.04, 0, -0.42, 0, 8);
      tail.add(v.bake(c.m, false));
      o.add(put(tail, 0.3, 0.68, 0.3));
      const Z = [0, 1, 2].map(() => {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(0.2, 0.2),
          new THREE.MeshBasicMaterial({ map: zed, transparent: true }),
        );
        o.add(m);
        return m;
      });
      return (t) => {
        cat.scale.set(1 - Math.sin(t * 1.7) * 0.015, 1 + Math.sin(t * 1.7) * 0.05, 1);
        tail.rotation.z = Math.sin(t * 1.3) * 0.5;
        Z.forEach((m, i) => {
          const u = (t * 0.35 + i / 3) % 1;
          m.position.set(-0.3 - u * 0.25 + Math.sin(u * 8) * 0.05, 0.95 + u * 0.5, 0.36);
          m.scale.setScalar(0.4 + u);
          m.material.opacity = Math.sin(u * Math.PI);
        });
      };
    }),
    nook(F[2] + 5.0, "#f2b8c6", (q, o) => {
      // a guest in the bath
      q.box(C.blue, 1.84, 0.62, 0.02, 0, 0.32, 0.02);
      for (let i = 0; i < 9; i++) q.box(C.white, 0.012, 0.62, 0.01, -0.8 + i * 0.2, 0.32, 0.035);
      q.box(C.white, 1.2, 0.36, 0.26, 0, 0.34, 0.22)
        .box("gold", 1.28, 0.05, 0.32, 0, 0.53, 0.22)
        .pair("gold", 0.07, 0.16, 0.2, 0.48, 0.08, 0.22)
        .cyl("gold", 0.025, 0.025, 0.6, 0.72, 0.6, 0.16, 8)
        .box("gold", 0.2, 0.05, 0.05, 0.63, 0.88, 0.2);
      for (let i = 0; i < 11; i++)
        q.ball(C.white, 0.07 + (i % 3) * 0.025, -0.46 + i * 0.09, 0.57 + (i % 2) * 0.035, 0.24, 9);
      const man = new THREE.Group(),
        z = new Kit();
      z.ball(C.skin, 0.15, 0, 0.2, 0, 14)
        .add(new THREE.SphereGeometry(0.16, 14, 8, 0, 6.3, 0, 1.5), C.must, 0, 0.23, 0)
        .pair(C.ink, 0.024, 0.03, 0.01, 0.05, 0.2, 0.146)
        .box(C.ink, 0.13, 0.025, 0.02, 0, 0.135, 0.145)
        .ball(C.skin, 0.028, 0, 0.17, 0.155, 8);
      man.add(z.bake(c.m, false));
      o.add(put(man, -0.24, 0.6, 0.2));
      const duck = new THREE.Group(),
        v = new Kit();
      v.ball("#f3c557", 0.075, 0, 0.05, 0, 10)
        .ball("#f3c557", 0.05, -0.06, 0.13, 0, 10)
        .box(C.red, 0.05, 0.018, 0.04, -0.115, 0.125, 0);
      duck.add(v.bake(c.m, false));
      o.add(duck);
      const pops = [0, 1, 2, 3].map((i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), c.m.glass);
        o.add(m);
        void i;
        return m;
      });
      return (t) => {
        man.position.y = 0.6 + Math.sin(t * 1.4) * 0.02;
        man.rotation.z = Math.sin(t * 2.8) * 0.1;
        duck.position.set(0.28 + Math.sin(t * 0.7) * 0.12, 0.62 + Math.sin(t * 2.6) * 0.02, 0.3);
        duck.rotation.z = Math.sin(t * 2.6 + 1) * 0.16;
        pops.forEach((m, i) => {
          const u = (t * 0.25 + i / 4) % 1;
          m.position.set(-0.4 + i * 0.27 + Math.sin(u * 7 + i) * 0.06, 0.65 + u * 0.8, 0.3);
          m.scale.setScalar(0.5 + u * 0.8);
        });
      };
    }),
  ];
  const windows: [number, number, number, number][] = [
    [0.24, 0.252, 0.316, 0.33],
    [0.35, 0.362, 0.426, 0.44],
    [0.46, 0.472, 0.7, 0.71],
  ];
  return {
    g,
    a: 0.125,
    b: 0.56,
    hots,
    api: { pull },
    tick(dt, t, p, cam) {
      let y = cam.position.y - 1.6;
      if (p < 0.217) y = 0;
      for (let i = 1; i < 4; i++) if (Math.abs(y - F[i]) < 0.5) y = F[i];
      car.position.y = y;
      let o = 0;
      for (const w of windows)
        o = Math.max(o, smooth(span(p, w[0], w[1])) * (1 - smooth(span(p, w[2], w[3]))));
      o = Math.max(o, p < 0.5 ? 0.52 * smooth(span(p, 0.217, 0.224)) : 0);
      /* the gate rides ajar, so the life between the floors can be seen */ gates.forEach(
        (q) => (q.scale.x = 1 - o * 0.9),
      );
      car.visible = p < 0.52;
      for (const n of nooks) {
        n.o.visible = Math.abs(cam.position.y - n.y) < 5.5;
        if (n.o.visible) n.run(t);
      }
      const u = y / 9;
      needle.rotation.z = lerp(1.19, -1.19, u / 3) + Math.sin(t * 9) * 0.012;
      lv += ((0 - la) * 90 - lv * 7) * dt;
      la += lv * dt;
      lev.forEach((a, i) => {
        a.rotation.x = -la * 0.9;
        a.rotation.z = (i ? 1 : -1) * 0.25;
      });
      lamps.tick(dt, t, cam.position.z);
    },
  };
}
