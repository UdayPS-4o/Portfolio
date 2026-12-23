import * as THREE from "three";
import { ROLES, SKILLS, PERSON, role } from "../../_shared/content";
import { clamp, rng, smooth, span } from "../../_shared/kit";
import { BAR, FUNNEL, LOOP_R } from "./track";
import { C, Kit, Spring, V, PALETTE } from "./lib";

export type Hit = { point: THREE.Vector3; object: THREE.Object3D; instance?: number };
export type Pick = {
  obj: THREE.Object3D;
  cursor?: string;
  down?: (h: Hit) => void;
  drag?: (dx: number, dy: number, wx: number) => void;
  up?: (moved: boolean, cancelled?: boolean) => void;
  hover?: (h: Hit | null) => void;
};
export type Ctx = {
  kit: Kit;
  sfx: Sfx;
  burst: (p: THREE.Vector3, n: number, power?: number) => void;
  launch: () => void;
  say: (s: string) => void;
  /** the visitor asked for less motion */ calm: boolean;
};
export type Sfx = {
  knock: (f?: number, g?: number) => void;
  note: (i: number) => void;
  bell: () => void;
  tick: () => void;
  thud: () => void;
  pop: () => void;
};
/** `play` is what the button on the sign does. `probe` reports how far each moving part is from rest. */
export type Station = {
  g: THREE.Group;
  picks: Pick[];
  play?: () => void;
  probe?: () => number[];
  update: (q: number, dt: number, t: number, live: boolean) => void;
};

const back = (t: number) => {
  const x = clamp(t) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
};
const { PI } = Math;

/* ------------------------------------------------ start: blocks + plunger -- */
function start({ kit, sfx, launch }: Ctx): Station {
  const { mats, add, box, cyl, ball, label, spring } = kit,
    g = new THREE.Group(),
    picks: Pick[] = [];
  const blocks: { o: THREE.Object3D; s: Spring; rot: Spring; y: number }[] = [];
  const block = (
    ch: string,
    size: number,
    x: number,
    y: number,
    z: number,
    col: string,
    fg: string,
    tilt: number,
  ) => {
    const o = new THREE.Group();
    add(o, g, x, y + size / 2, z);
    o.rotation.y = tilt;
    o.add(box(size, size, size, kit.paint(C.birch, 0.6), size * 0.07));
    for (const [ry, dz] of [
      [0, 1],
      [PI / 2, 1],
      [-PI / 2, 1],
      [PI, 1],
    ] as const) {
      const f = label(ch, size * 0.86, size * 0.86, { bg: col, fg, px: size * 104 });
      f.position.set(Math.sin(ry) * size * 0.505 * dz, 0, Math.cos(ry) * size * 0.505 * dz);
      f.rotation.y = ry;
      o.add(f);
    }
    const b = { o, s: new Spring(0, 0, 160, 9), rot: new Spring(tilt, tilt, 90, 9), y: y + size / 2 };
    blocks.push(b);
    picks.push({
      obj: o,
      cursor: "pointer",
      down: () => {
        b.s.kick(13);
        b.rot.target += PI / 2;
        sfx.knock(380 + size * -60 + Math.random() * 160);
      },
    });
  };
  add(box(16, 1.1, 5, mats.birch, 0.12), g, 0, 0.55, -1.2);
  add(box(14, 1.2, 3.4, mats.pale, 0.12), g, 0, 1.7, -1.9);
  add(box(12.4, 1.2, 2.9, mats.birch, 0.12), g, 0, 2.9, -2.9);
  const cols: [string, string][] = [
    [C.tomato, C.cream],
    [C.sun, C.steel],
    [C.cobalt, C.cream],
    [C.cream, C.tomato],
  ];
  "UDAY"
    .split("")
    .forEach((ch, k) =>
      block(ch, 2.75, -4.45 + k * 2.98, 3.5, -2.8, cols[k][0], cols[k][1], [0.1, -0.07, 0.06, -0.12][k]),
    );
  const small = (w: string, y: number, z: number, x0: number, sz: number, off: number) =>
    w.split("").forEach((ch, k) => {
      const c = cols[(k + off) % 4];
      if (ch !== " ") block(ch, sz, x0 + k * sz * 1.09, y, z, c[0], c[1], (((k * 37) % 7) - 3) * 0.03);
    });
  small("PRATAP SINGH", 2.3, -0.75, -5.95, 1.0, 1);
  small("PARIHAR", 1.1, 0.7, -3.75, 1.14, 2);
  // plunger
  const px = -6.8;
  const pl = new THREE.Group();
  add(pl, g, px, 1.9, 5);
  const channel = add(box(5.4, 0.35, 1.7, mats.oak), g, -5.4, 1.1, 5);
  channel.receiveShadow = true;
  add(box(5.4, 0.55, 0.22, mats.birch), g, -5.4, 1.4, 5.85);
  add(box(0.4, 1.7, 1.7, mats.cobalt), g, -7.6, 1.9, 5);
  add(box(0.5, 1.1, 0.5, mats.birch), g, -7, 0.5, 5);
  add(box(0.5, 1.1, 0.5, mats.birch), g, -3.6, 0.5, 5);
  const rod = cyl(0.13, 0.13, 4, mats.chrome);
  rod.rotation.z = PI / 2;
  add(rod, pl, -0.4, 0, 0);
  const head = cyl(0.55, 0.55, 0.3, mats.rubber);
  head.rotation.z = PI / 2;
  add(head, pl, 1.7, 0, 0);
  const knob = add(ball(0.72, mats.tomato), pl, -2.7, 0, 0);
  const sp = spring(0.42, 9, 0.065, mats.steel);
  sp.rotation.z = -PI / 2;
  add(sp, g, -7.4, 1.9, 5);
  const pull = new Spring(0, 0, 420, 14);
  let held = false;
  const fire = () => {
    held = false;
    if (pull.x < 1.1) pull.x = 1.4;
    pull.target = 0;
    sfx.thud();
    launch();
  };
  picks.push({
    obj: pl,
    cursor: "grab",
    down: () => {
      held = true;
      sfx.tick();
    },
    drag: (dx) => {
      pull.target = clamp(pull.target - dx * 0.025, 0, 1.6);
    },
    up: (_moved, cancelled) => {
      if (cancelled) {
        held = false;
        pull.target = 0;
      } else fire();
    },
  });
  void knob;
  const grip = add(box(5.6, 1.9, 1.9, mats.birch), pl, -0.8, 0, 0);
  grip.visible = false; // a generous handle for fingers
  // dominoes run beside the first rail
  const dom: THREE.Group[] = [];
  for (let k = 0; k < 17; k++) {
    const h = new THREE.Group();
    add(h, g, -3.6 + k * 0.78, 0, 7.6 + Math.sin(k * 0.45) * 0.5);
    add(
      box(0.2, 1.5, 0.8, [mats.tomato, mats.sun, mats.cobalt, mats.cream, mats.green][k % 5], 0.05),
      h,
      0.1,
      0.75,
      0,
    );
    dom.push(h);
  }
  return {
    g,
    picks,
    play: fire,
    probe: () => [pull.x, ...blocks.map((b) => b.rot.target)],
    update(q, dt) {
      const x = pull.step(dt) + (q < 0.12 && !held ? Math.sin(span(q, 0, 0.1) * PI) * 0.8 : 0);
      pl.position.x = px - x;
      sp.scale.y = Math.max(0.3, 2 - x);
      pl.children[2].scale.setScalar(held ? 1.08 : 1);
      blocks.forEach((b) => {
        b.o.position.y = b.y + Math.max(0, b.s.step(dt));
        b.o.rotation.y = b.rot.step(dt);
      });
      dom.forEach((d, k) => {
        const f = span(q, 0.12 + k * 0.045, 0.2 + k * 0.045);
        d.rotation.z = -(k === 16 ? 1.45 : 1.12) * f * f;
      });
    },
  };
}

/* ---------------------------------------------------------------- funnel -- */
function funnel({ kit, sfx }: Ctx): Station {
  const { mats, add, mesh, cyl, box, ball } = kit,
    g = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k <= 26; k++) {
    const r = 0.8 + (k / 26) * 4.5;
    pts.push(new THREE.Vector2(r, FUNNEL(r)));
  }
  const outer = pts.map((p) => new THREE.Vector2(p.x + 0.08, p.y - 0.18)).reverse();
  const inside = mesh(
    new THREE.LatheGeometry(pts, 72),
    new THREE.MeshStandardMaterial({ color: C.sun, roughness: 0.22, side: THREE.DoubleSide }),
  );
  const outside = mesh(
    new THREE.LatheGeometry(outer, 72),
    new THREE.MeshStandardMaterial({ color: C.tomato, roughness: 0.3, side: THREE.DoubleSide }),
  );
  g.add(inside, outside);
  for (const r of [1.6, 2.6, 3.7]) {
    const l = mesh(new THREE.TorusGeometry(r, 0.035, 6, 90), mats.cream);
    l.rotation.x = PI / 2;
    add(l, g, 0, FUNNEL(r) + 0.02, 0);
  }
  const rim = mesh(new THREE.TorusGeometry(5.32, 0.2, 12, 90), mats.cobalt);
  rim.rotation.x = PI / 2;
  add(rim, g, 0, FUNNEL(5.3), 0);
  add(
    cyl(
      0.86,
      0.86,
      2.6,
      new THREE.MeshStandardMaterial({ color: C.cobalt, roughness: 0.3, side: THREE.DoubleSide }),
    ),
    g,
    0,
    3.3,
    0,
  );
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094 + 0.5,
      leg = add(cyl(0.2, 0.28, 9.1, mats.birch), g, Math.cos(a) * 5.4, 4.3, Math.sin(a) * 5.4);
    leg.rotation.z = Math.cos(a) * 0.05;
    add(ball(0.42, mats.tomato), g, Math.cos(a) * 5.4 - Math.cos(a) * 0.23, 9, Math.sin(a) * 5.4);
  }
  add(box(3, 0.6, 3, mats.birch), g, 0, 0.3, 0);
  const spare: { m: THREE.Mesh; t: number }[] = [];
  for (let k = 0; k < 8; k++) {
    const m = add(ball(0.36, [mats.cobalt, mats.cream, mats.green, mats.tomato][k % 4]), g);
    m.visible = false;
    spare.push({ m, t: 9 });
  }
  let n = 0;
  const drop = () => {
    const s = spare[n++ % 8];
    s.t = 0;
    s.m.visible = true;
    sfx.knock(520);
  };
  return {
    g,
    play: drop,
    probe: () => [spare.filter((s) => s.m.visible).length],
    picks: [
      { obj: inside, cursor: "pointer", down: drop },
      { obj: rim, cursor: "pointer", down: drop },
    ],
    update(_q, dt) {
      spare.forEach((s, k) => {
        if (!s.m.visible) return;
        s.t += dt * 0.28;
        const f = s.t;
        if (f > 1.25) {
          s.m.visible = false;
          return;
        }
        const r = 4.8 - 4 * Math.pow(Math.min(f, 1), 0.9),
          a = k + 22 * Math.pow(Math.min(f, 1), 1.35);
        s.m.position.set(
          Math.cos(a) * r,
          f < 1 ? FUNNEL(r) + 0.36 : FUNNEL(0.8) - (f - 1) * 22,
          Math.sin(a) * r,
        );
      });
    },
  };
}

/* -------------------------------------------------------- Delivo: parcels -- */
function delivo({ kit, sfx, burst }: Ctx): Station {
  const { mats, add, box, cyl, label, canvas } = kit,
    g = new THREE.Group();
  const top = 3.2;
  add(box(15, 0.35, 3.2, mats.rubber, 0.16), g, -1, top - 0.2, -0.4);
  for (const z of [1.35, -2.15]) add(box(15.4, 0.8, 0.22, mats.cobalt), g, -1, top - 0.3, z);
  const rollers: THREE.Mesh[] = [];
  for (let k = 0; k < 16; k++) {
    const r = cyl(0.17, 0.17, 0.14, k % 2 ? mats.sun : mats.chrome, 8);
    r.rotation.x = PI / 2;
    add(r, g, -8.2 + k * 0.96, top - 0.3, 1.52);
    rollers.push(r);
  }
  for (const x of [-7.5, -1, 5.5])
    for (const z of [1, -1.8]) add(box(0.45, top - 0.6, 0.45, mats.birch), g, x, (top - 0.6) / 2, z);
  const face = canvas(256, 256, (c) => {
    c.fillStyle = C.card;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#e9cf9d";
    c.fillRect(104, 0, 48, 256);
    c.fillStyle = C.cream;
    c.fillRect(24, 130, 96, 78);
    c.fillStyle = "#23262b";
    for (let k = 0; k < 15; k++) c.fillRect(32 + k * 5.4, 140, k % 3 ? 2 : 3.6, 38);
    c.fillRect(32, 188, 60, 6);
  });
  const cardM = new THREE.MeshStandardMaterial({ map: face, roughness: 0.85 });
  const stampT = canvas(256, 128, (c) => {
    c.strokeStyle = c.fillStyle = C.tomato;
    c.lineWidth = 10;
    c.strokeRect(10, 10, 236, 108);
    c.font = `62px ${kit.display}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("SORTED", 128, 68);
  });
  const par: { o: THREE.Group; st: THREE.Mesh; s: Spring; h: number }[] = [];
  for (let k = 0; k < 9; k++) {
    const h = [1.5, 1.1, 1.8][k % 3],
      w = [1.5, 1.7, 1.35][k % 3],
      o = new THREE.Group();
    g.add(o);
    add(box(w, h, 1.5, cardM, 0.05), o, 0, h / 2, 0);
    const st = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.58),
      new THREE.MeshStandardMaterial({ map: stampT, transparent: true, roughness: 0.9 }),
    );
    st.rotation.x = -PI / 2;
    st.rotation.z = 0.2;
    add(st, o, 0, h + 0.012, 0);
    const st2 = st.clone();
    st2.rotation.set(0, 0, 0.12);
    add(st2, o, 0, h * 0.62, 0.765);
    st.add(new THREE.Object3D());
    o.userData.s2 = st2;
    par.push({ o, st, s: new Spring(0, 0, 170, 9), h });
  }
  // stamping press
  add(box(0.6, 6.4, 0.6, mats.birch), g, -2, 3.2, -2.9);
  add(box(1, 0.8, 3.6, mats.sun), g, -2, 7.1, -1.4);
  const press = new THREE.Group();
  add(press, g, -2, 0, -0.4);
  add(cyl(0.2, 0.2, 2.6, mats.chrome), press, 0, 1.5, 0);
  add(box(1.5, 0.5, 1.5, mats.tomato), press, 0, 0, 0);
  add(box(1.35, 0.12, 1.35, mats.rubber), press, 0, -0.3, 0);
  // three chutes
  const lane = [mats.tomato, mats.sun, mats.green];
  for (let k = 0; k < 3; k++) {
    const c = new THREE.Group();
    add(c, g, 7.2, top - 0.5, -3.4 + k * 3);
    c.rotation.z = -0.62;
    add(box(5, 0.2, 2.1, lane[k]), c, 2.1, -0.1, 0);
    add(box(5, 0.6, 0.14, mats.cream), c, 2.1, 0.1, 1.05);
    add(box(5, 0.6, 0.14, mats.cream), c, 2.1, 0.1, -1.05);
  }
  add(label(role("delivo").company, 4.6, 1.3, { bg: C.cobalt, fg: C.cream }), g, 2.6, 7.4, -2.9);
  add(box(5, 1.6, 0.3, mats.birch), g, 2.6, 7.4, -3.1);
  for (const x of [0.6, 4.6]) add(cyl(0.1, 0.1, 7, mats.steel), g, x, 3.5, -3.1);
  const slam = new Spring(0, 0, 260, 10);
  let lastK = -99;
  const picks: Pick[] = [
    {
      obj: press,
      cursor: "pointer",
      down: () => {
        slam.kick(-34);
        sfx.thud();
        burst(g.localToWorld(V(-2, top + 1.8, 0)), 8, 0.4);
      },
    },
  ];
  par.forEach((p) =>
    picks.push({
      obj: p.o,
      cursor: "pointer",
      down: () => {
        p.s.kick(12);
        sfx.knock(230);
      },
    }),
  );
  return {
    g,
    picks,
    probe: () => [slam.x, ...par.map((p) => p.s.x)],
    update(q, dt, t) {
      const adv = q * 13 + t * 0.35;
      let near = 9;
      rollers.forEach((r) => (r.rotation.y = -adv * 3));
      par.forEach((p, k) => {
        const L = 9 * 2.5,
          u = (k * 2.5 + adv) % L,
          x = -8.4 + u,
          hop = Math.max(0, p.s.step(dt));
        const done = x > -2;
        near = Math.min(near, Math.abs(x + 2) + (3.4 - 2 * p.h) * 0);
        p.st.visible = done;
        (p.o.userData.s2 as THREE.Mesh).visible = done;
        const f = clamp((x - 6.2) / 5),
          z = -0.4 + ((k % 3) - 1) * 3 * smooth(span(x, 2.2, 6.2)) - (x > 2 ? 0 : 0);
        if (x < 6.4) {
          p.o.position.set(x, top + hop, z);
          p.o.rotation.set(0, ((k % 3) - 1) * -0.25 * Math.sin(span(x, 2.2, 6.2) * PI), 0);
        } else {
          p.o.position.set(6.6 + f * 4.4, top - 0.2 - f * 2.7 + hop, z);
          p.o.rotation.set(0, 0, -0.62 * smooth(f * 6));
        }
        p.o.scale.setScalar(u < 1 ? smooth(u) + 0.01 : u > L - 1 ? smooth(L - u) + 0.01 : 1);
        if (Math.abs(x + 2) < 0.3 && lastK !== k) {
          lastK = k;
          sfx.thud();
        }
      });
      press.position.y = Math.max(top + 1.6, top + 3 + slam.step(dt) - 1.3 * (1 - smooth(near / 0.7)));
    },
  };
}

/* ------------------------------------------------- Tradyon: xylophone chart -- */
function tradyon({ kit, sfx }: Ctx): Station {
  const { mats, add, box, cyl, label } = kit,
    g = new THREE.Group(),
    picks: Pick[] = [];
  const cols = [
    mats.tomato,
    mats.sun,
    mats.green,
    mats.cobalt,
    mats.tomato,
    mats.sun,
    mats.green,
    mats.cobalt,
  ];
  const bars: { o: THREE.Group; s: Spring; len: number }[] = [];
  let last = -1;
  for (let k = 0; k < BAR.n; k++) {
    const o = new THREE.Group();
    add(o, g, BAR.x(k), BAR.top(k), 0);
    // each bar hangs a column whose length is the chart value, growing left to right
    const len = 2.6 + k * 0.85 + (k % 3) * 0.35;
    add(box(1.45, 0.34, len, cols[k], 0.12), o, 0, -0.17, 0);
    for (const z of [-0.36, 0.36]) add(cyl(0.12, 0.12, 0.14, mats.chrome, 12), o, 0, 0.04, z * len * 0.98);
    const b = { o, s: new Spring(0, 0, 420, 13), len };
    bars.push(b);
    const hit = () => strike(k);
    picks.push({
      obj: o,
      cursor: "pointer",
      down: hit,
      hover: (h) => {
        if (h) hit();
      },
    });
    add(box(0.5, BAR.top(k) - 0.34, 0.5, mats.birch), g, BAR.x(k), (BAR.top(k) - 0.34) / 2, 0);
  }
  function strike(k: number) {
    bars[k].s.kick(-13);
    total[k]++;
    sfx.note(k);
  }
  for (const s of [-1, 1]) {
    const rail = add(box(14.4, 0.32, 0.36, mats.birch), g, 0, 3.72, s * 1.15);
    rail.rotation.z = -Math.atan(0.6 / 1.8);
  }
  add(label(role("tradyon").company, 5, 1.4, { bg: C.tomato, fg: C.cream }), g, 3.6, 7.6, -4.4);
  add(box(5.4, 1.75, 0.3, mats.birch), g, 3.6, 7.6, -4.62);
  for (const x of [1.7, 5.5]) add(cyl(0.1, 0.1, 7.6, mats.steel), g, x, 3.8, -4.7);
  // mallets
  for (const [x, z, r] of [
    [-3.5, 6.2, 0.5],
    [-1.5, 6.6, 0.75],
  ] as const) {
    const m = new THREE.Group();
    add(m, g, x, 0.45, z);
    m.rotation.y = r;
    const st = cyl(0.12, 0.12, 5, mats.pale);
    st.rotation.z = PI / 2;
    m.add(st);
    add(kit.ball(0.45, x < -2 ? mats.tomato : mats.cobalt), m, 2.6, 0, 0);
  }
  // the button plays the whole chart, low to high
  let run = -1;
  const total = bars.map(() => 0);
  return {
    g,
    picks,
    play: () => {
      run = 0;
    },
    probe: () => total,
    update(q, dt, _t, live) {
      if (run >= 0) {
        const a = Math.floor(run / 0.13);
        run += dt;
        const b = Math.floor(run / 0.13);
        for (let j = a === 0 && run === dt ? 0 : a + 1; j <= b; j++) if (j < 8) strike(j);
        if (b >= 8) run = -1;
      }
      const k = Math.round((q * 1.12 - 0.02) * 8.4 - 0.6);
      if (live && k !== last && k >= 0 && k < 8) {
        bars[k].s.kick(-8);
        sfx.note(k);
      }
      last = k;
      bars.forEach((b, j) => {
        b.o.position.y = BAR.top(j) + b.s.step(dt) * 0.35;
        b.o.scale.z = 0.35 + 0.65 * back(span(q, j * 0.1 - 0.05, j * 0.1 + 0.14));
      });
    },
  };
}

/* ------------------------------------------------- Akin: doors and tickets -- */
function akin({ kit, sfx, burst }: Ctx): Station {
  const { mats, add, box, ball, label, mesh } = kit,
    g = new THREE.Group(),
    picks: Pick[] = [];
  const r = ROLES.find((x) => x.id === "akin")!,
    cities = r.cities ?? [];
  const cs = [mats.tomato, mats.cobalt, mats.sun, mats.green],
    cc = [C.tomato, C.cobalt, C.sun, "#3f9a78"],
    fg = [C.cream, C.cream, C.steel, C.cream];
  const roof = new THREE.Shape();
  roof.moveTo(-1.75, 0);
  roof.lineTo(0, 1.5);
  roof.lineTo(1.75, 0);
  roof.closePath();
  const doors = cities.map((city, k) => {
    const h = new THREE.Group(),
      H = 4.6 + (k % 2) * 0.9;
    add(h, g, -5.7 + k * 3.8, 0, -0.6 - (k % 2) * 0.5);
    add(box(3.1, 0.5, 2.6, mats.oak), h, 0, 0.25, 0);
    for (const x of [-1.32, 1.32]) add(box(0.46, H, 2.4, mats.birch), h, x, H / 2 + 0.3, 0);
    add(box(3.1, 1.3, 2.4, mats.birch), h, 0, H - 0.1, 0);
    add(box(2.4, H, 0.2, kit.paint("#fff3cf", 0.8)), h, 0, H / 2 + 0.3, -1.05);
    const rf = mesh(new THREE.ExtrudeGeometry(roof, { depth: 2.7, bevelEnabled: false }), cs[k]);
    add(rf, h, 0, H + 0.5, -1.35);
    add(label(city, 2.7, 0.78, { bg: C.cream, fg: C.steel }), h, 0, H - 0.05, 1.215);
    const hinge = new THREE.Group();
    add(hinge, h, -1.08, 0.5, 1.1);
    const dh = H - 1.3;
    add(box(2.14, dh, 0.16, cs[k]), hinge, 1.07, dh / 2, 0);
    add(box(1.4, dh * 0.34, 0.06, mats.cream), hinge, 1.07, dh * 0.7, 0.08);
    add(ball(0.14, mats.brass), hinge, 1.85, dh * 0.42, 0.18);
    const tk = new THREE.Group();
    add(tk, h, 0.1, 0.5, 0);
    const tc = kit.canvas(256, 384, (c) => {
      c.fillStyle = cc[k];
      c.fillRect(0, 0, 256, 384);
      c.fillStyle = C.cream;
      c.fillRect(16, 16, 224, 352);
      c.fillStyle = cc[k];
      c.fillRect(16, 250, 224, 6);
      c.font = `46px ${kit.display}`;
      c.textAlign = "center";
      c.fillText("Invite", 128, 90);
      c.font = `${city.length > 7 ? 38 : 48}px ${kit.display}`;
      c.fillStyle = "#23262b";
      c.fillText(city, 128, 170);
      for (let j = 0; j < 22; j++) c.fillRect(34 + j * 8.7, 280, j % 3 ? 3 : 6, 64);
    });
    const card = mesh(new THREE.BoxGeometry(1.5, 2.25, 0.06), [
      mats.cream,
      mats.cream,
      mats.cream,
      mats.cream,
      new THREE.MeshStandardMaterial({ map: tc, roughness: 0.7 }),
      mats.cream,
    ]);
    add(card, tk, 0, 1.3, 0);
    const s = new Spring(0, 0, 70, 7),
      d = { s, hinge, tk, flip: false, was: 0, fg: fg[k] };
    picks.push({
      obj: h,
      cursor: "pointer",
      down: () => {
        d.flip = !d.flip;
        sfx.knock(d.flip ? 260 : 180);
        if (s.target < 0.5) burst(h.localToWorld(V(0, 3, 2)), 14, 0.7);
      },
    });
    return d;
  });
  let next = 0;
  return {
    g,
    picks,
    play: () => picks[next++ % picks.length].down?.({ point: g.position, object: g }),
    probe: () => doors.map((d) => d.s.x),
    update(q, dt, t) {
      doors.forEach((d, k) => {
        const open = q > 0.1 + k * 0.17 ? 1 : 0;
        d.s.target = d.flip ? 1 - open : open;
        if (open !== d.was) {
          d.was = open;
          sfx.knock(200 + k * 50);
        }
        const x = d.s.step(dt);
        d.hinge.rotation.y = -x * 1.95;
        const o = clamp(x, 0, 1.25);
        d.tk.position.set(0.15, 0.5 + o * 0.15, -0.6 + o * 2.3);
        d.tk.rotation.set(-0.12 * o, Math.sin(t * 1.4 + k) * 0.1 * o, Math.sin(t * 1.1 + k * 2) * 0.03);
      });
    },
  };
}

/* -------------------------------------------- field ops: old cog, new cog -- */
function gears({ kit, sfx }: Ctx): Station {
  const { mats, add, box, cyl, gear, label } = kit,
    g = new THREE.Group();
  const a = gear(18, 3.7, 1, mats.oak, 6, mats.steel),
    b = gear(12, 2.45, 0.8, mats.brass, 5, mats.tomato),
    c = gear(8, 1.62, 0.7, mats.cobalt, 0, mats.chrome);
  add(a, g, -3.1, 5.4, -0.4);
  add(b, g, 3.05, 5.4, -0.4);
  add(c, g, 5.9, 8.4, -0.4);
  for (const [x, y] of [
    [-3.1, 5.4],
    [3.05, 5.4],
    [5.9, 8.4],
  ])
    add(box(0.8, y, 0.5, mats.birch), g, x, y / 2, -1.7);
  add(box(14.4, 0.7, 4, mats.birch), g, 0, 0.35, -1);
  const ring = kit.mesh(new THREE.TorusGeometry(3.05, 0.09, 8, 60), mats.steel);
  add(ring, a, 0, 0, 0.55);
  for (let k = 0; k < 12; k++) {
    const n = cyl(0.11, 0.11, 0.16, mats.steel, 8);
    n.rotation.x = PI / 2;
    const w = (k / 12) * 2 * PI;
    add(n, a, Math.cos(w) * 3.05, Math.sin(w) * 3.05, 0.62);
  }
  // crank handle on the brass gear
  const hd = cyl(0.24, 0.24, 1.3, mats.tomato);
  hd.rotation.x = PI / 2;
  add(hd, b, 1.75, 0, 1);
  add(label("FoxPro, unchanged", 3.9, 0.8, { bg: C.cream, fg: C.steel }), g, -4.6, 0.95, 1.5).rotation.x =
    -0.35;
  add(label("Web, mobile, AI agent", 4.6, 0.85, { bg: C.sun, fg: C.steel }), g, 3, 0.95, 1.5).rotation.x =
    -0.35;
  let off = 0,
    vel = 0,
    held = false,
    tick = 0;
  const turn = (s: number): Pick => ({
    obj: s > 0 ? a : b,
    cursor: "grab",
    down: () => {
      held = true;
      vel = 0;
    },
    drag: (dx, dy) => {
      const d = (dx * 0.006 + dy * 0.003) * s;
      off -= d;
      vel = -d * 40;
    },
    up: (m, cancelled) => {
      held = false;
      if (cancelled) vel = 0;
      else if (!m) vel = -3 * s;
    },
  });
  const pc = { ...turn(-1), obj: c };
  return {
    g,
    picks: [turn(1), turn(-1), pc],
    play: () => {
      vel = -4;
      sfx.thud();
    },
    probe: () => [off],
    update(q, dt) {
      if (!held) {
        off += vel * dt;
        vel *= Math.exp(-1.1 * dt);
      }
      const w = off - q * 3.2;
      a.rotation.z = w;
      b.rotation.z = -w * 1.5 + PI / 12;
      c.rotation.z = w * 2.25 + 0.15;
      const n = Math.floor((w * 18) / 6.283);
      if (n !== tick) {
        tick = n;
        sfx.tick();
      }
    },
  };
}

/* ------------------------------------------------- EHR: pin tumbler lock -- */
function lock({ kit, sfx }: Ctx): Station {
  const { mats, add, box, cyl, spring, mesh } = kit,
    g = new THREE.Group(),
    picks: Pick[] = [];
  add(box(12.6, 5.4, 1.6, mats.brass, 0.35), g, 0, 4.4, -1.2);
  add(box(12.6, 1, 3, mats.brass, 0.3), g, 0, 1.1, 0.1);
  add(box(12.4, 0.5, 1.4, mats.brass, 0.15), g, 0, 7, 0);
  for (const x of [-6.1, 6.1]) add(box(0.5, 3.2, 1.4, mats.brass, 0.12), g, x, 5.6, 0);
  add(box(11.6, 4.8, 0.1, kit.paint("#6d4c17", 0.7)), g, 0, 4.4, -0.38);
  // cylinder shear line
  const line = add(box(11.6, 0.08, 0.1, mats.tomato, 0.02), g, 0, 4.4, 0.62);
  const sh = new THREE.Group();
  add(sh, g, 0, 7.1, -0.7);
  const arc = mesh(new THREE.TorusGeometry(3.1, 0.62, 18, 50, PI), mats.chrome);
  add(arc, sh, 0, 2, 0);
  for (const x of [-3.1, 3.1]) add(cyl(0.62, 0.62, 2.8, mats.chrome), sh, x, 0.7, 0);
  const L = [1.5, 1.05, 1.75, 1.2, 1.55];
  let flash = 0;
  type Pin = { p: THREE.Group; sp: THREE.Mesh; s: Spring; l: number; was: number };
  const pins: Pin[] = L.map((l, k) => {
    const x = -4.4 + k * 2.2,
      p = new THREE.Group();
    add(p, g, x, 0, 0.1);
    for (const s of [-0.62, 0.62]) add(box(0.14, 2.7, 0.9, mats.brass, 0.04), g, x + s, 5.6, 0.1);
    add(cyl(0.45, 0.45, l, mats.tomato), p, 0, l / 2 + 0.28, 0);
    const tip = cyl(0.45, 0.1, 0.3, mats.tomato);
    add(tip, p, 0, 0.14, 0);
    add(cyl(0.45, 0.45, 0.95, mats.cobalt), p, 0, l + 0.8, 0);
    const sp = spring(0.36, 6, 0.055, mats.steel);
    add(sp, g, x, 0, 0.1);
    const s = new Spring(0, 0, 170, 8),
      o: Pin = { p, sp, s, l, was: 0 };
    const grip = add(box(2.1, 4.9, 1.3, mats.birch), p, 0, 1.6, 0);
    grip.visible = false; // the whole slot answers a finger, not just the thin pin
    picks.push({
      obj: p,
      cursor: "ns-resize",
      down: () => {
        s.kick(17);
        pins.forEach((x, j) => {
          if (x !== o) x.s.kick(9 / (1 + Math.abs(j - k)));
        });
        flash = 1;
        sfx.tick();
      },
    });
    return o;
  });
  const shackle = new Spring(0, 0, 130, 8);
  let open = 0;
  picks.push({
    obj: sh,
    cursor: "pointer",
    down: () => {
      shackle.kick(9);
      sfx.thud();
    },
  });
  let next = 0;
  return {
    g,
    picks,
    play: () => {
      picks[next++ % pins.length].down?.({ point: g.position, object: g });
    },
    probe: () => [...pins.map((o) => o.s.x), shackle.x],
    update(q, dt) {
      pins.forEach((o, k) => {
        const at = 0.04 + (k + 1.35) * 0.142,
          set = q > at ? 1 : 0,
          pass = Math.max(0, 1 - Math.abs(q - at) / 0.06);
        const rest = 2.55 + (k % 2) * 0.1,
          goal = 4.4 - 0.28 - o.l; // coloured halves meet at the shear line
        o.s.target = set || pass > 0.4 ? 1 : 0;
        if (set !== o.was) {
          o.was = set;
          sfx.tick();
        }
        const raw = o.s.step(dt),
          x = clamp(raw, -0.1, 1),
          y = Math.min(
            5.15 - o.l,
            rest +
              (Math.max(goal, rest + 0.55) - rest) * x +
              pass * 0.12 +
              Math.max(0, raw - o.s.target) * 1.25,
          );
        o.p.position.y = y;
        const t = y + o.l + 1.28;
        o.sp.position.y = t;
        o.sp.scale.y = Math.max(0.08, 6.8 - t);
      });
      const op = q > 0.86 ? 1 : 0;
      if (op !== open) {
        open = op;
        sfx.thud();
      }
      shackle.target = op;
      const s = shackle.step(dt);
      sh.position.y = 7.1 + s * 1.3;
      sh.rotation.y = s * 0.28;
      flash *= Math.exp(-4 * dt);
      line.scale.set(1, 1 + flash * 2.5, 1);
    },
  };
}

/* ------------------------------------------------- ticketing: 50 lanes ---- */
function lanes({ kit, sfx, burst, say }: Ctx): Station {
  const { mats, add, box } = kit,
    g = new THREE.Group(),
    N = 50,
    W = 15,
    r = rng(9);
  const tilt = new THREE.Group();
  add(tilt, g, 0, 4.3, 0.1);
  tilt.rotation.x = Math.atan2(5.2, 9.7);
  const board = add(box(W + 0.8, 0.4, 11.4, mats.birch), tilt, 0, 0, 0);
  const wall = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.3, 9), mats.pale, N + 1),
    m4 = new THREE.Matrix4();
  for (let k = 0; k <= N; k++) {
    m4.makeTranslation(-W / 2 + (k / N) * W, 0.3, 0.2);
    wall.setMatrixAt(k, m4);
  }
  wall.castShadow = wall.receiveShadow = true;
  tilt.add(wall);
  const LANE = [C.cobalt, C.tomato, C.sun, "#3f9a78", "#5f86cf"],
    pale = new THREE.Color(C.cream),
    strip = new THREE.InstancedMesh(
      new THREE.BoxGeometry(W / N - 0.05, 0.03, 9),
      new THREE.MeshStandardMaterial({ roughness: 0.4 }),
      N,
    ),
    col = new THREE.Color();
  for (let k = 0; k < N; k++) {
    m4.makeTranslation(-W / 2 + ((k + 0.5) / N) * W, 0.21, 0.2);
    strip.setMatrixAt(k, m4);
    strip.setColorAt(
      k,
      col
        .set(LANE[Math.floor(k / 10)])
        .lerp(pale, 0.55)
        .multiplyScalar(0.86),
    );
  }
  strip.receiveShadow = true;
  tilt.add(strip);
  for (const x of [-W / 2 - 0.3, W / 2 + 0.3]) add(box(0.35, 0.9, 11.4, mats.cobalt), tilt, x, 0.25, 0);
  for (const x of [-6.6, 6.6]) {
    add(box(0.6, 6.6, 0.6, mats.birch), g, x, 3.3, -4);
    add(box(0.6, 1.7, 0.6, mats.birch), g, x, 0.85, 4);
  }
  const gate = new THREE.Group();
  add(gate, tilt, 0, 0.9, -4.5);
  add(box(W + 1.4, 0.3, 0.3, mats.tomato), gate, 0, 0, 0);
  const sign = new THREE.Group();
  add(sign, gate, 0, 0.2, -0.1);
  sign.rotation.x = -0.75;
  add(kit.label("Release all 50", 5.6, 1.12, { bg: C.tomato, fg: C.cream }), sign, 0, 0.85, 0.12);
  add(box(6, 1.45, 0.2, mats.tomato), sign, 0, 0.85, 0);
  // every lane is painted behind its marble, and a peg stands up at the bottom when it is through
  const laneG = new THREE.BoxGeometry(W / N - 0.05, 0.05, 1);
  laneG.translate(0, 0, 0.5);
  const fill = new THREE.InstancedMesh(laneG, new THREE.MeshStandardMaterial({ roughness: 0.32 }), N),
    pinG = new THREE.CylinderGeometry(0.11, 0.11, 0.9, 10);
  pinG.translate(0, 0.45, 0);
  const done = new THREE.InstancedMesh(pinG, new THREE.MeshStandardMaterial({ roughness: 0.3 }), N);
  for (let k = 0; k < N; k++) {
    col.set(LANE[Math.floor(k / 10)]);
    fill.setColorAt(k, col);
    done.setColorAt(k, col);
  }
  for (const x of [fill, done]) {
    x.frustumCulled = false;
    x.receiveShadow = true;
    tilt.add(x);
  }
  done.castShadow = true;
  const im = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.27, 18, 12),
    new THREE.MeshStandardMaterial({
      map: kit.canvas(128, 64, (c) => {
        c.fillStyle = C.tomato;
        c.fillRect(0, 0, 128, 64);
        c.fillStyle = C.cream;
        for (const x of [10, 74]) c.fillRect(x, 0, 20, 64);
      }),
      roughness: 0.16,
    }),
    N,
  );
  im.castShadow = true;
  im.frustumCulled = false;
  tilt.add(im);
  const off = Array.from({ length: N }, () => r()),
    hop = new Float32Array(N),
    hv = new Float32Array(N);
  let replay = 9;
  const lift = new Spring(0, 0, 120, 9);
  const go = () => {
    replay = 0;
    lift.kick(16);
    sfx.thud();
    for (let k = 0; k < 12; k++) sfx.tick();
    for (let k = 0; k < N; k++) hv[k] = 5 + Math.sin((k / N) * PI) * 3.5 + r() * 1.5;
  };
  const qx = new THREE.Quaternion(),
    X = V(1, 0, 0),
    pos = V(),
    one = V();
  return {
    g,
    play: go,
    probe: () => [replay, hop.reduce((a, x) => a + (x > 0.01 ? 1 : 0), 0)],
    picks: [
      { obj: gate, cursor: "pointer", down: go },
      {
        obj: board,
        cursor: "pointer",
        hover: (h) => {
          if (!h) return;
          const x = tilt.worldToLocal(h.point.clone()).x,
            k = Math.floor(((x + W / 2) / W) * N);
          for (let j = k - 2; j <= k + 2; j++)
            if (j >= 0 && j < N && hop[j] <= 0.02) hv[j] = 4.2 - Math.abs(j - k) * 0.8;
        },
        down: go,
      },
    ],
    update(q, dt) {
      const was = replay;
      replay += dt * 0.55;
      if (was < 1.25 && replay >= 1.25) {
        sfx.bell();
        say("All 50 through");
        for (const x of [-6, -3, 0, 3, 6]) burst(tilt.localToWorld(V(x, 1, 5)), 18, 1.1);
      }
      gate.position.y = 0.9 + Math.max(0, lift.step(dt)) + (q > 0.16 ? 0.35 : 0);
      const f0 = THREE.MathUtils.lerp(
        Math.min(replay, 1.25),
        span(q, 0.16, 0.78) * 1.25,
        smooth(span(replay, 1.75, 2.35)),
      );
      for (let k = 0; k < N; k++) {
        const f = clamp(f0 - off[k] * 0.25),
          fan = smooth(span(q, 0.04, 0.17)),
          j = smooth(span(q, 0.76, 0.9));
        hv[k] -= 16 * dt;
        hop[k] = Math.max(0, hop[k] + hv[k] * dt);
        if (!hop[k]) hv[k] = 0;
        const lx = -W / 2 + ((k + 0.5) / N) * W,
          x = lx * fan * (1 - j);
        const s = q < 0.03 || q > 0.92 ? 0.001 : 1;
        const run = (f * f * 0.35 + f * 0.65) * 8.6;
        m4.compose(
          pos.set(x, 0.5 + hop[k], -4.15 + run + j * 0.8),
          qx.setFromAxisAngle(X, run / 0.27 + k),
          one.setScalar(s),
        );
        im.setMatrixAt(k, m4);
        m4.makeScale(1, 1, Math.max(0.001, run)).setPosition(lx, 0.215, -4.28);
        fill.setMatrixAt(k, m4);
        m4.makeScale(1, Math.max(0.12, back(span(f, 0.93, 1))), 1).setPosition(lx, 0.2, 5.05);
        done.setMatrixAt(k, m4);
      }
      im.instanceMatrix.needsUpdate =
        fill.instanceMatrix.needsUpdate =
        done.instanceMatrix.needsUpdate =
          true;
    },
  };
}

/* ------------------------------------------------ checkout: loop, 2 seconds -- */
function loop({ kit, sfx }: Ctx): Station {
  const { mats, add, box, cyl, canvas, mesh } = kit,
    g = new THREE.Group();
  const w = new THREE.Group();
  add(w, g, 0, 5.4, -4.2);
  const face = canvas(1024, 1024, (c) => {
    c.fillStyle = C.cream;
    c.fillRect(0, 0, 1024, 1024);
    c.translate(512, 512);
    c.fillStyle = C.sun;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 440, -PI / 2, -PI / 2 + PI * 1.0);
    c.fill();
    c.fillStyle = C.cream;
    c.beginPath();
    c.arc(0, 0, 345, 0, 7);
    c.fill();
    c.fillStyle = "#23262b";
    for (let k = 0; k < 40; k++) {
      c.save();
      c.rotate((k / 40) * 2 * PI);
      c.fillRect(-(k % 10 ? 3 : 8), -478, k % 10 ? 6 : 16, k % 10 ? 34 : 62);
      c.restore();
    }
    c.font = `150px ${kit.display}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    [
      [0, -215, "0"],
      [225, 0, "1"],
      [0, 225, "2"],
      [-225, 0, "3"],
    ].forEach(([x, y, s]) => c.fillText(String(s), +x, +y));
    c.font = `50px ${kit.display}`;
    c.fillText("seconds", 0, 118);
  });
  const rimM = mesh(new THREE.TorusGeometry(5, 0.45, 16, 80), mats.tomato);
  w.add(rimM);
  const bk = cyl(5, 5, 0.9, mats.steel, 64);
  bk.rotation.x = PI / 2;
  add(bk, w, 0, 0, -0.5);
  add(
    mesh(new THREE.CircleGeometry(4.95, 64), new THREE.MeshStandardMaterial({ map: face, roughness: 0.5 })),
    w,
    0,
    0,
    -0.02,
  );
  const hand = new THREE.Group();
  add(hand, w, 0, 0, 0.15);
  add(box(0.22, 5, 0.1, mats.tomato, 0.04), hand, 0, 1.7, 0);
  const hb = cyl(0.45, 0.45, 0.25, mats.steel);
  hb.rotation.x = PI / 2;
  hand.add(hb);
  const crown = new THREE.Group();
  add(crown, w, 0, 5.9, -0.3);
  add(cyl(0.7, 0.7, 0.9, mats.chrome), crown);
  add(cyl(0.35, 0.35, 1, mats.steel), w, 0, 5.4, -0.3);
  add(box(5, 0.9, 2.2, mats.birch), g, 0, 0.45, -4.6);
  // chequered start arch
  for (const x of [-2, 2]) {
    void x;
  }
  const sp = new Spring(0, 0, 90, 8),
    cr = new Spring(0, 0, 400, 14);
  let run = -1;
  const press = () => {
    cr.kick(-14);
    run = 0;
    sfx.tick();
  };
  return {
    g,
    play: press,
    probe: () => [run, hand.rotation.z],
    picks: [{ obj: w, cursor: "pointer", down: press }],
    update(q, dt) {
      let s = span(q, 0.24, 0.7) * 1.9;
      if (run >= 0) {
        run += dt;
        s = Math.min(run, 1.9);
        if (run > 3) run = -1;
        if (Math.floor(run * 5) !== Math.floor((run - dt) * 5)) sfx.tick();
      }
      sp.target = Math.floor(s * 10 + 0.001) / 10;
      hand.rotation.z = -(sp.step(dt) / 4) * 2 * PI;
      crown.position.y = 5.9 + cr.step(dt) * 0.4;
      w.rotation.z = Math.sin(sp.v * 0.2) * 0.01;
      void LOOP_R;
    },
  };
}

/* ------------------------------------------- copy trading: twin seesaws ---- */
function seesaws({ kit, sfx }: Ctx): Station {
  const { mats, add, box, ball, label, mesh } = kit,
    g = new THREE.Group();
  const mk = (x: number, z: number, m: THREE.Material, m2: THREE.Material, txt: string, bg: string) => {
    const s = new THREE.Shape();
    s.moveTo(-1.5, 0);
    s.lineTo(-0.25, 2.4);
    s.lineTo(0.25, 2.4);
    s.lineTo(1.5, 0);
    s.closePath();
    const f = mesh(
      new THREE.ExtrudeGeometry(s, {
        depth: 1.6,
        bevelEnabled: true,
        bevelSize: 0.06,
        bevelThickness: 0.06,
        bevelSegments: 2,
      }),
      m,
    );
    add(f, g, x, 0.4, z - 0.8);
    add(box(5, 0.4, 3, mats.birch), g, x, 0.2, z);
    const p = new THREE.Group();
    add(p, g, x, 3, z);
    add(box(7.4, 0.32, 1.8, mats.pale), p, 0, 0, 0);
    for (const e of [-3.3, 3.3]) add(box(0.7, 0.36, 1.84, m), p, e, 0, 0);
    const wt = add(box(1.4, 1.4, 1.4, m2), p, -2.8, 0.86, 0),
      bl = add(ball(0.75, m2), p, 2.8, 0.9, 0);
    add(label(txt, 2.2, 0.72, { bg, fg: C.cream }), g, x, 1.2, z + 0.92);
    return { p, wt, bl, s: new Spring(0.3, 0.3, 60, 6.5), air: 0, av: 0 };
  };
  const A = mk(-3.6, 1, mats.cobalt, mats.sun, "Target", C.cobalt),
    B = mk(4.1, -2.6, mats.tomato, mats.sun, "Copier", C.tomato);
  let side = 0,
    qSide = 0,
    cue = -1,
    cueS = 0;
  // a rainbow of three painted wires joins the pivots; the signal runs along the top one
  const arch = (h: number) =>
    new THREE.CatmullRomCurve3(
      Array.from({ length: 13 }, (_, k) => {
        const f = k / 12;
        return V(-3.6 + f * 7.7, 3.2 + Math.pow(Math.sin(f * PI), 0.72) * h, 0.6 - f * 3.2);
      }),
    );
  const top = arch(5.4);
  (
    [
      [top, mats.cobalt],
      [arch(4.75), mats.sun],
      [arch(4.1), mats.tomato],
    ] as const
  ).forEach(([c, m]) => g.add(mesh(new THREE.TubeGeometry(c, 60, 0.17, 10), m)));
  for (const [x, z, m] of [
    [-3.6, 0.6, mats.cobalt],
    [4.1, -2.6, mats.tomato],
  ] as const)
    add(ball(0.5, m), g, x, 3.25, z);
  const pulse = add(ball(0.46, mats.cream), g);
  const flip = () => {
    side ^= 1;
    hit(A);
    cue = 0;
  };
  const hit = (s: typeof A) => {
    s.av = 6.5;
    sfx.knock(s === A ? 240 : 320, 0.3);
  };
  return {
    g,
    play: flip,
    probe: () => [A.p.rotation.z, B.p.rotation.z],
    picks: [
      { obj: A.p, cursor: "pointer", down: flip },
      { obj: B.p, cursor: "pointer", down: flip },
    ],
    update(q, dt) {
      const n = Math.floor(q * 4.6);
      if (n !== qSide) {
        qSide = n;
        flip();
      }
      if (cue >= 0) {
        cue += dt;
        if (cue > 0.55) {
          cue = -1;
          cueS = side;
          hit(B);
        }
      }
      A.s.target = side ? -0.3 : 0.3;
      B.s.target = cueS ? 0.3 : -0.3; // mirrored
      for (const o of [A, B]) {
        o.p.rotation.z = o.s.step(dt);
        o.av -= 18 * dt;
        o.air = Math.max(0, o.air + o.av * dt);
        const up = o.s.target > 0;
        o.bl.position.y = 0.9 + (up ? o.air : 0);
        o.wt.position.y = 0.86 + (up ? 0 : o.air);
        o.wt.rotation.z = up ? 0 : o.air * 0.5;
      }
      const f = cue >= 0 ? cue / 0.55 : side === cueS ? 1 : 0;
      top.getPoint(clamp(f), pulse.position);
      pulse.position.y += 0.3;
      pulse.scale.setScalar(cue >= 0 ? 1.25 : 0.8);
    },
  };
}

/* ------------------------------------------------- skills: the peg board --- */
export type Pegs = Station & { drop: (x?: number) => void };
export const SKILL_COLORS = [C.tomato, C.cobalt, "#2f8565", "#c98a00", "#8a4b2a"];
function pegs({ kit, sfx, burst, say }: Ctx): Pegs {
  const { mats, add, box, canvas } = kit,
    g = new THREE.Group(),
    BW = 18,
    BH = 13.4,
    Y0 = 1.2,
    cw = BW / 5,
    PR = 0.24,
    BR = 0.3;
  const pp: { x: number; y: number; c: number; s: number }[] = [];
  SKILLS.forEach((grp, c) => {
    const n = grp.items.length,
      h = (BH - 4.2) / n;
    grp.items.forEach((_, k) =>
      pp.push({ x: (c + 0.5) * cw + (k % 2 ? 0.72 : -0.72), y: BH - 1.35 - (k + 0.5) * h, c, s: 0 }),
    );
  });
  const tex = canvas(2048, Math.round((2048 * BH) / BW), (x) => {
    const u = 2048 / BW,
      H = x.canvas.height;
    x.fillStyle = "#f6e6c8";
    x.fillRect(0, 0, 2048, H);
    const tint = ["#f6cfc3", "#c9d6f3", "#c8e3d6", "#f9e2a6", "#e8cdb8"];
    SKILLS.forEach((grp, c) => {
      x.fillStyle = tint[c];
      x.fillRect(c * cw * u + 5, 0, cw * u - 10, H);
      x.fillStyle = SKILL_COLORS[c];
      x.fillRect(c * cw * u + 5, 0, cw * u - 10, 128);
      x.fillStyle = "#fff";
      x.textAlign = "center";
      x.textBaseline = "middle";
      let px = 58;
      x.font = `${px}px ${kit.display}`;
      const mw = x.measureText(grp.title).width;
      if (mw > cw * u - 40) px *= (cw * u - 40) / mw;
      x.font = `${px}px ${kit.display}`;
      x.fillText(grp.title, (c + 0.5) * cw * u, 68);
    });
    // each skill is printed on its own cream plate under its peg
    let j = 0;
    SKILLS.forEach((grp, c) =>
      grp.items.forEach((it) => {
        const p = pp[j++],
          room = cw * u - 56;
        let px = 58;
        x.font = `700 ${px}px ${kit.text}`;
        const cut = it.lastIndexOf(" "),
          words = it.length > 13 && cut > 0 ? [it.slice(0, cut), it.slice(cut + 1)] : [it];
        if (words.length > 1) px = 50;
        x.font = `700 ${px}px ${kit.text}`;
        let mw = Math.max(...words.map((w) => x.measureText(w).width));
        if (mw > room) {
          px *= room / mw;
          x.font = `700 ${px}px ${kit.text}`;
          mw = room;
        }
        const half = mw / 2 + 18,
          cx = clamp(p.x * u, c * cw * u + half + 12, (c + 1) * cw * u - half - 12),
          top = H - p.y * u + 32,
          h = words.length * px * 1.02 + 18;
        x.fillStyle = "rgba(90,55,15,.28)";
        x.beginPath();
        x.roundRect(cx - half, top + 6, half * 2, h, 14);
        x.fill();
        x.fillStyle = "#fffaf0";
        x.beginPath();
        x.roundRect(cx - half, top, half * 2, h, 14);
        x.fill();
        x.fillStyle = "#23262b";
        words.forEach((w, l) => x.fillText(w, cx, top + 9 + px * (0.55 + l * 1.02)));
      }),
    );
  });
  const board = add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(BW, BH),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
    ),
    g,
    0,
    Y0 + BH / 2,
    0.06,
  );
  board.receiveShadow = true;
  add(box(BW + 0.9, BH + 0.9, 0.5, mats.birch), g, 0, Y0 + BH / 2, -0.25);
  for (const x of [-BW / 2 - 0.2, BW / 2 + 0.2])
    add(box(0.4, BH + 0.9, 1.3, mats.birch), g, x, Y0 + BH / 2, 0.5);
  add(box(BW + 0.8, 0.4, 1.3, mats.birch), g, 0, Y0 - 0.2, 0.5);
  for (let c = 1; c < 5; c++) add(box(0.16, 1.9, 0.9, mats.birch), g, -BW / 2 + c * cw, Y0 + 0.95, 0.5);
  for (const x of [-7, 7]) add(box(0.7, 3, 4, mats.birch), g, x, 0.4, -1.6);
  const pegG = new THREE.CylinderGeometry(PR, PR, 0.95, 18);
  pegG.rotateX(PI / 2);
  const pi = new THREE.InstancedMesh(pegG, new THREE.MeshStandardMaterial({ roughness: 0.3 }), pp.length),
    m4 = new THREE.Matrix4(),
    col = new THREE.Color();
  pp.forEach((p, k) => pi.setColorAt(k, col.set(SKILL_COLORS[p.c])));
  pi.castShadow = true;
  pi.frustumCulled = false;
  g.add(pi);
  const MAX = 48,
    b = Array.from({ length: MAX }, () => ({ x: 0, y: 0, vx: 0, vy: 0, on: false })),
    bi = new THREE.InstancedMesh(
      new THREE.SphereGeometry(BR, 18, 14),
      new THREE.MeshStandardMaterial({ roughness: 0.2 }),
      MAX,
    );
  for (let k = 0; k < MAX; k++)
    bi.setColorAt(k, col.set([C.tomato, C.cobalt, C.sun, C.cream, "#3f9a78"][k % 5]));
  bi.castShadow = true;
  bi.frustumCulled = false;
  g.add(bi);
  let n = 0,
    count = 0,
    acc = 0;
  const drop = (x = 1.5 + Math.random() * (BW - 3)) => {
    const o = b[n++ % MAX];
    o.x = clamp(x, 0.5, BW - 0.5);
    o.y = BH - 0.2;
    o.vx = (Math.random() - 0.5) * 1.4;
    o.vy = 0;
    o.on = true;
    count++;
    sfx.knock(620);
    if (count % 20 === 0) {
      say("Twenty marbles. Everybody up!");
      sfx.bell();
      for (const c of [0, 1, 2, 3, 4])
        burst(g.localToWorld(V(-BW / 2 + (c + 0.5) * cw, Y0 + 1, 1.2)), 36, 1.7);
      b.forEach((q) => {
        if (q.on) {
          q.vy = 14 + Math.random() * 7;
          q.vx = (Math.random() - 0.5) * 9;
        }
      });
    } else if (count % 20 > 14) say(`${20 - (count % 20)} more`);
  };
  const sub = (h: number) => {
    for (const o of b) {
      if (!o.on) continue;
      o.vy -= 15 * h;
      o.x += o.vx * h;
      o.y += o.vy * h;
      if (o.x < BR) {
        o.x = BR;
        o.vx = Math.abs(o.vx) * 0.5;
      }
      if (o.x > BW - BR) {
        o.x = BW - BR;
        o.vx = -Math.abs(o.vx) * 0.5;
      }
      if (o.y < BR) {
        o.y = BR;
        o.vy = Math.abs(o.vy) > 1 ? Math.abs(o.vy) * 0.35 : 0;
        o.vx *= 0.94;
      }
      if (o.y < 1.9 + BR)
        for (let c = 1; c < 5; c++) {
          const dx = o.x - c * cw;
          if (Math.abs(dx) < BR + 0.08) {
            o.x = c * cw + Math.sign(dx || 1) * (BR + 0.08);
            o.vx = Math.sign(dx || 1) * Math.abs(o.vx) * 0.5;
          }
        }
      for (const p of pp) {
        const dx = o.x - p.x,
          dy = o.y - p.y,
          d = Math.hypot(dx, dy),
          m = BR + PR;
        if (d < m && d > 0) {
          const nx = dx / d,
            ny = dy / d;
          o.x = p.x + nx * m;
          o.y = p.y + ny * m;
          const v = o.vx * nx + o.vy * ny;
          if (v < 0) {
            o.vx -= 1.55 * v * nx;
            o.vy -= 1.55 * v * ny;
            o.vx += (Math.random() - 0.5) * 0.5;
            if (v < -1.2) {
              p.s = 1;
              sfx.knock(700 + p.c * 130, 0.1);
            }
          }
        }
      }
    }
    for (let i = 0; i < MAX; i++)
      if (b[i].on)
        for (let j = i + 1; j < MAX; j++)
          if (b[j].on) {
            const o = b[i],
              p = b[j],
              dx = p.x - o.x,
              dy = p.y - o.y,
              d = Math.hypot(dx, dy);
            if (d < BR * 2 && d > 0) {
              const nx = dx / d,
                ny = dy / d,
                e = (BR * 2 - d) / 2;
              o.x -= nx * e;
              o.y -= ny * e;
              p.x += nx * e;
              p.y += ny * e;
              const v = (p.vx - o.vx) * nx + (p.vy - o.vy) * ny;
              if (v < 0) {
                const f = v * 0.65;
                o.vx += f * nx;
                o.vy += f * ny;
                p.vx -= f * nx;
                p.vy -= f * ny;
              }
            }
          }
  };
  return {
    g,
    drop,
    play: () => drop(),
    probe: () => [count, b.filter((o) => o.on).length],
    picks: [
      { obj: board, cursor: "crosshair", down: (h) => drop(g.worldToLocal(h.point.clone()).x + BW / 2) },
    ],
    update(_q, dt, _t, live) {
      if (live) {
        acc = Math.min(acc + dt, 0.1);
        while (acc > 0) {
          sub(1 / 120);
          acc -= 1 / 120;
        }
      }
      b.forEach((o, k) => {
        const s = o.on ? 1 : 0.0001;
        m4.makeScale(s, s, s);
        m4.setPosition(o.x - BW / 2, o.y + Y0, 0.55);
        bi.setMatrixAt(k, m4);
      });
      bi.instanceMatrix.needsUpdate = true;
      pp.forEach((p, k) => {
        p.s *= Math.exp(-7 * dt);
        const s = 1 + p.s * 0.5;
        m4.makeScale(s, s, 1);
        m4.setPosition(p.x - BW / 2, p.y + Y0, 0.5);
        pi.setMatrixAt(k, m4);
      });
      pi.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ------------------------------------------------------ the bell and flag --- */
function bell({ kit, sfx, burst, calm }: Ctx): Station {
  const { mats, add, box, cyl, ball, mesh, canvas } = kit,
    g = new THREE.Group();
  for (const x of [1.6, 6.6]) add(box(0.6, 8, 0.6, mats.birch), g, x, 4, 0.8);
  add(box(6.6, 0.7, 0.9, mats.oak), g, 4.1, 8.1, 0.8);
  add(box(7, 0.6, 4, mats.birch), g, 4.1, 0.3, 0.8);
  const piv = new THREE.Group();
  add(piv, g, 4.1, 7.7, 0.8);
  const prof = [
    [0.01, 0],
    [0.7, -0.05],
    [1, -0.45],
    [1.15, -1.3],
    [1.45, -2.4],
    [2.05, -3.1],
    [2.15, -3.35],
    [2, -3.4],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const bm = mesh(
    new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(40), 48),
    new THREE.MeshStandardMaterial({
      color: "#e0a838",
      metalness: 0.88,
      roughness: 0.2,
      side: THREE.DoubleSide,
    }),
  );
  add(bm, piv, 0, -0.35, 0);
  add(cyl(0.16, 0.16, 0.6, mats.steel), piv, 0, -0.2, 0);
  const cl = new THREE.Group();
  add(cl, piv, 0, -0.6, 0);
  add(cyl(0.08, 0.08, 3, mats.steel), cl, 0, -1.5, 0);
  add(ball(0.5, mats.tomato), cl, 0, -3.2, 0);
  // the marble taps this lever
  const lev = new THREE.Group();
  add(lev, g, 2, 2.1, 3);
  add(box(0.3, 2.4, 0.9, mats.tomato), lev, 0, 0, 0);
  add(box(0.5, 1, 0.5, mats.birch), g, 2, 0.5, 3);
  // flag
  add(cyl(0.14, 0.14, 13, mats.cream), g, -4.6, 6.5, -1.6);
  add(ball(0.4, mats.sun), g, -4.6, 13.2, -1.6);
  add(box(1.8, 0.7, 1.8, mats.oak), g, -4.6, 0.35, -1.6);
  const ft = canvas(1024, 576, (c) => {
    c.fillStyle = C.tomato;
    c.fillRect(0, 0, 1024, 576);
    c.fillStyle = C.sun;
    c.fillRect(0, 500, 1024, 76);
    c.fillStyle = C.cream;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `210px ${kit.display}`;
    c.fillText("Hire Uday", 535, 200, 900);
    c.font = `92px ${kit.display}`;
    c.fillText(PERSON.email, 535, 385, 900);
  });
  const fg = new THREE.PlaneGeometry(7.4, 4.2, 26, 6);
  fg.translate(3.75, 0, 0);
  const base = (fg.attributes.position.array as Float32Array).slice();
  const flag = mesh(fg, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.75, side: THREE.DoubleSide }));
  add(flag, g, -4.5, 2, -1.6);
  const sw = new Spring(0, 0, 26, 0.9),
    clp = new Spring(0, 0, 40, 1.4),
    fl = new Spring(0, 0, 60, 6.5),
    lv = new Spring(0, 0, 90, 9);
  let rung = false;
  const ring = (v: number) => {
    sw.kick(v);
    clp.kick(-v * 1.5);
    sfx.bell();
  };
  let held = false;
  return {
    g,
    play: () => ring(2.6),
    probe: () => [piv.rotation.z, flag.position.y],
    picks: [
      {
        obj: piv,
        cursor: "grab",
        down: () => {
          held = true;
        },
        drag: (dx) => {
          sw.x = clamp(sw.x + dx * 0.006, -0.8, 0.8);
          sw.v = 0;
        },
        up: (m, cancelled) => {
          held = false;
          if (cancelled) return;
          if (m) {
            sfx.bell();
            clp.kick(5);
          } else ring(2.6);
        },
      },
      {
        obj: flag,
        cursor: "pointer",
        down: () => {
          fl.kick(-6);
          sfx.pop();
          burst(g.localToWorld(V(-1, 11, -1)), 30, 1);
        },
      },
    ],
    update(q, dt, t) {
      const hit = q > 0.55;
      if (hit !== rung) {
        rung = hit;
        if (hit) {
          if (!calm) ring(2.4);
          burst(g.localToWorld(V(4, 6, 2)), 60, 1.4);
        }
      }
      lv.target = hit ? -0.35 : 0;
      lev.rotation.z = lv.step(dt);
      piv.rotation.z = held ? sw.x : sw.step(dt);
      cl.rotation.z = clp.step(dt) * 0.4;
      fl.target = hit ? 1 : 0;
      flag.position.y = 2.4 + fl.step(dt) * 8.4;
      const a = fg.attributes.position.array as Float32Array;
      for (let k = 0; k < a.length; k += 3) {
        const x = base[k];
        a[k + 2] = Math.sin(x * 1.1 - t * 3.6 + base[k + 1] * 0.3) * 0.075 * x;
      }
      fg.attributes.position.needsUpdate = true;
    },
  };
}

export const builders = [start, funnel, delivo, tradyon, akin, gears, lock, lanes, loop, seesaws, pegs, bell];
