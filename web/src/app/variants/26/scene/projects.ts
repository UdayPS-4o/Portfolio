/* The blue glass board: five systems, each running the way it really works. */
import * as THREE from "three";
import { clamp, lerp, rng, smooth, span } from "../../_shared/kit";
import { PAL, drawnMany, panel, poly, stroke, type Paint } from "./lib";
import { Stage, ease } from "./stage";
import { lettering, onFace, speech } from "./work";

const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3();

export function projects(s: Stage) {
  lettering(s, "PROJECTS", 5.4, 1.5, [PAL.yellow], s.ctx.upright ? 1.7 : 1.15);
  // a construction drawing under the letters
  s.ink(
    [
      [-11, 1.8],
      [0, 1.8],
      [11, 1.8],
    ],
    PAL.white,
    0.1,
    false,
    0.1,
  );
  s.ink(
    [
      [-11, 1.3],
      [-11, 2.3],
    ],
    PAL.white,
    0.1,
    false,
    0.1,
  );
  s.ink(
    [
      [11, 1.3],
      [11, 2.3],
    ],
    PAL.white,
    0.1,
    false,
    0.5,
  );
  for (let i = 0; i < 5; i++)
    s.ink(
      [
        [-8.8 + i * 4.4, 1.8],
        [-8.8 + i * 4.4, 3.2],
      ],
      PAL.sky,
      0.13,
      true,
      0.35,
    );
}

/* ------------------------------------------------------------ field ops --- */
export function fieldops(s: Stage) {
  const { hand } = s.ctx.fonts;
  const msg = s.part(
    s
      .geo()
      .slab(speech(4, 3.4, 0.9), 0.6, "#25c365", 0, 0, 0, 0.1)
      .box(0.95, 1.2, 0.5, PAL.red, -1.05, 1.75, 0.35, 0.08)
      .cyl(0.42, 0.42, 1.3, PAL.yellow, 0.1, 1.7, 0.45, 18)
      .cyl(0.2, 0.2, 0.3, PAL.white, 0.1, 3, 0.45, 14)
      .box(0.9, 0.9, 0.5, PAL.sky, 1.2, 1.75, 0.35, 0.08),
    { x: -6.2, z: 4.4, ry: 0.22, r: 2, label: "WhatsApp", lz: 1.2 },
    true,
  );
  const agent = s.part(
    s
      .geo()
      .box(2.5, 2.1, 1.8, PAL.white, 0, 0.5, 0, 0.5)
      .box(1.9, 1.05, 0.2, PAL.ink, 0, 1, 0.86, 0.3)
      .box(1.3, 0.55, 1.1, PAL.orange, 0, 0, 0, 0.14)
      .cyl(0.08, 0.08, 0.6, PAL.steel, 0, 2.55, 0, 10)
      .ball(0.26, PAL.orange, 0, 3.25, 0),
    { x: -1.5, z: 6, ry: 0.12, delay: 0.12, r: 1.8, label: "Gemini agent", lz: 1.6 },
    true,
  );
  const eyes = [-0.4, 0.4].map((x) => {
    const e = s.solid(s.geo().box(0.28, 0.46, 0.12, PAL.mint, 0, -0.23, 0, 0.1));
    e.position.set(x, 1.52, 0.98);
    agent.body.add(e);
    return e;
  });
  /* the original data files: a cabinet that is read and written in place */
  const cab = s.part(
    s
      .geo()
      .box(3.5, 6.6, 0.3, PAL.steel, 0, 0, -1.35, 0.08)
      .box(0.25, 6.6, 2.9, PAL.steel, -1.65, 0, 0, 0.08)
      .box(0.25, 6.6, 2.9, PAL.steel, 1.65, 0, 0, 0.08)
      .box(3.5, 0.25, 2.9, PAL.grey, 0, 6.4, 0, 0.08)
      .box(3.5, 0.2, 2.9, PAL.steel, 0, 0, 0, 0.05)
      .box(3.3, 1.1, 0.4, PAL.ink, 0, 6.65, 0.8, 0.14),
    { x: -2.7, z: -3.4, ry: 0.12, delay: 0.2, r: 2.7 },
    true,
  );
  onFace(s, cab, "DBF files", 0.86, 0, 7.21, 1.02, PAL.white);
  const drawers = ["Orders", "Stock", "Invoices"].map((n, i) => {
    const g = s
      .geo()
      .box(3, 1.85, 0.3, PAL.yellow, 0, 0, 1.35, 0.1)
      .box(2.8, 0.15, 2.4, PAL.cream, 0, 0.1, 0, 0.03)
      .box(0.12, 1.2, 2.4, PAL.cream, -1.36, 0.1, 0, 0.03)
      .box(0.12, 1.2, 2.4, PAL.cream, 1.36, 0.1, 0, 0.03)
      .box(1, 0.24, 0.24, PAL.ink, 0, 0.35, 1.55, 0.08);
    for (let k = 0; k < 6; k++)
      g.box(2.4, 1.3 + (k % 2) * 0.15, 0.08, k % 3 ? PAL.white : PAL.pink, 0, 0.2, -0.9 + k * 0.34, 0.02);
    const d = s.solid(g, true);
    d.position.y = 4.45 - i * 2.08;
    const w = onFace(s, cab, n, 0.72, 0, 1.2, 1.52);
    d.add(w);
    cab.body.add(d);
    return d;
  });
  /* the old desktop software, untouched */
  const pc = s.part(
    s
      .geo()
      .box(4.3, 3.3, 0.7, "#e9dfc6", 0, 0.9, 0, 0.16)
      .box(1.2, 0.6, 0.6, "#cbbf9f", 0, 0.3, 0, 0.05)
      .box(2.2, 0.3, 1.5, "#e9dfc6", 0, 0, 0.1, 0.08)
      .box(1.5, 3.9, 2.4, "#e9dfc6", 3.2, 0, -0.3, 0.12)
      .box(1.1, 0.3, 0.2, "#cbbf9f", 3.2, 3.1, 0.88, 0.04)
      .box(1.1, 0.3, 0.2, "#cbbf9f", 3.2, 2.6, 0.88, 0.04)
      .box(0.3, 0.3, 0.2, PAL.green, 3.2, 1.7, 0.88, 0.08),
    { x: 3, z: 6, ry: -0.16, delay: 0.3, r: 2.9, label: "Desktop ERP", lz: 1.9, lx: 1 },
    true,
  );
  let rows = 3;
  const dos =
    (web: boolean): Paint =>
    (c, w, h) => {
      c.fillStyle = web ? "#fff" : "#0f3fa8";
      c.fillRect(0, 0, w, h);
      c.fillStyle = web ? PAL.green : "#ffe14d";
      c.fillRect(0, 0, w, h * 0.2);
      c.fillStyle = web ? "#fff" : "#0f3fa8";
      c.font = `400 ${h * 0.17}px ${hand}`;
      c.textAlign = "left";
      c.fillText(web ? "Orders" : "FoxPro", w * 0.06, h * 0.155);
      for (let i = 0; i < rows; i++) {
        c.fillStyle = i === rows - 1 && rows > 3 ? PAL.orange : web ? "#bcd0ec" : "#e8f0ff";
        c.fillRect(w * 0.06, h * (0.28 + i * 0.165), w * 0.5, h * 0.09);
        c.fillRect(w * 0.64, h * (0.28 + i * 0.165), w * 0.28, h * 0.09);
      }
    };
  const crt = panel(3.8, 2.75, 64, dos(false));
  crt.position.set(0, 2.55, 0.37);
  pc.body.add(crt);
  const web = s.part(
    s
      .geo()
      .box(4.6, 3.1, 0.35, PAL.white, 0, 0.3, 0, 0.16)
      .box(5.2, 0.3, 1.7, PAL.grey, 0, 0, 0.6, 0.1)
      .box(1.5, 2.9, 0.34, PAL.ink, 3.4, 0, 0.9, 0.2),
    { x: 3.5, z: -6, ry: -0.18, delay: 0.4, r: 3, label: "Web and mobile", lz: 2.5, lx: 0.6 },
    true,
  );
  const site = panel(4.15, 2.65, 64, dos(true)),
    app = panel(1.24, 2.5, 80, dos(true));
  site.position.set(0, 1.85, 0.19);
  app.position.set(3.4, 1.46, 1.08);
  web.body.add(site, app);
  const l0 = s.link(msg, agent, -0.5, "#7df0ab", 0.18),
    l1 = s.link(agent, cab, 0.4, PAL.orange, 0.18),
    l2 = s.link(cab, pc, 0.5, PAL.yellow, 0.18),
    l3 = s.link(cab, web, -0.5, PAL.pink, 0.18);
  const pull = { k: 0 };
  s.tick = (_, t) => {
    drawers[0].position.z = pull.k * 2.1;
    const b = Math.sin(t * 0.9) > 0.985 ? 0.1 : 1;
    for (const e of eyes) e.scale.y = b;
  };
  const show = (n: number) => {
    rows = n;
    crt.repaint(dos(false));
    site.repaint(dos(true));
    app.repaint(dos(true));
  };
  s.act = () => {
    s.stopTweens();
    show(3);
    s.ctx.onStep(0);
    msg.bump(1.6);
    s.send(l0, 0.7, 0.4, undefined, () => {
      s.ctx.onStep(1);
      s.tween(0.7, (k) => (agent.hop = Math.sin(k * Math.PI) * 0.7));
    });
    s.tween(0.5, (k) => (pull.k = k), 1.7, ease.out);
    s.send(l1, 0.7, 1.9, undefined, () => s.ctx.onStep(2));
    s.tween(0.45, (k) => (pull.k = 1 - k), 3.3, ease.in);
    s.after(3.75, () => {
      cab.bump(1.2);
      s.ctx.sfx("thud");
    });
    s.send(l2, 0.7, 4, undefined, () => {
      s.ctx.onStep(3);
      show(4);
    });
    s.send(l3, 0.7, 4, undefined);
    s.after(5.6, () => {
      s.ctx.onStep(4);
      s.ctx.sfx("ok");
      web.bump(1);
    });
  };
  msg.o.onTap = s.act;
  cab.o.onTap = () => {
    s.tween(0.4, (k) => (pull.k = k), 0, ease.back);
    s.tween(0.4, (k) => (pull.k = 1 - k), 0.8);
  };
  s.every = 4;
}

/* ------------------------------------------------------------------ ehr --- */
export function ehr(s: Stage) {
  const { hand } = s.ctx.fonts;
  /* the closed app: screen after screen after screen */
  const g = s.geo();
  for (let i = 0; i < 4; i++)
    g.box(3.7, 3, 0.26, i % 2 ? PAL.sky : PAL.white, i * 0.42, i * 0.5, -i * 0.75, 0.12).box(
      3.7,
      0.5,
      0.3,
      PAL.steel,
      i * 0.42,
      2.5 + i * 0.5,
      -i * 0.75,
      0.1,
    );
  for (let i = 0; i < 3; i++) g.box(2.7, 0.3, 0.14, PAL.grey, -0.2, 0.4 + i * 0.65, 0.12, 0.06);
  const ui = s.part(g, { x: -5.7, z: -3.2, ry: 0.28, r: 2.6, label: "Screens only", lz: 1.4, lx: 0.2 }, true);
  /* unreadable request, tile by tile turned into words */
  const raw = ["%7B", "x9f", "=&", "q/0", "~3a"],
    clear = ["{", "patient", "slot", "time", "}"];
  const tiles = raw.map((r, i) => {
    const p = s.part(
      s.geo().box(1.75, 1.75, 1.75, i % 2 ? PAL.orange : PAL.yellow, 0, -0.875, 0, 0.18),
      {
        x: -5.3 + i * 2,
        z: 5.2,
        lay: "grow",
        delay: 0.1 + i * 0.06,
        r: 1.1,
      },
      true,
    );
    const cube = p.body.children[0];
    cube.position.y = 0.95;
    const word = (t: string, size: number) =>
      panel(1.6, 1.6, 90, (c, w, h) => {
        c.fillStyle = PAL.ink;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.font = `400 ${size}px ${hand}`;
        c.fillText(t, w / 2, h / 2);
      });
    const a = word(r, 74),
      b = word(clear[i], clear[i].length > 5 ? 46 : clear[i].length > 1 ? 66 : 110),
      a2 = word(r, 74),
      b2 = word(clear[i], clear[i].length > 5 ? 46 : clear[i].length > 1 ? 66 : 110);
    a.position.z = a2.position.y = 0.885;
    a2.rotation.x = -Math.PI / 2;
    // after half a turn the readable side faces front and up
    b.position.z = -0.885;
    b.rotation.x = Math.PI;
    b2.position.y = -0.885;
    b2.rotation.x = Math.PI / 2;
    cube.add(a, a2, b, b2);
    return { p, cube };
  });
  s.word("Decode", 0.95, -1.3, 7.3, PAL.yellow);
  /* the wrapper: a padlock that opens for a signed-in call */
  const lock = s.part(
    s
      .geo()
      .box(3.5, 2.9, 1.5, PAL.red, 0, 0, 0, 0.35)
      .cyl(0.42, 0.42, 0.2, PAL.ink, 0, 1.6, 0.8, 20, Math.PI / 2)
      .box(0.3, 0.9, 0.16, PAL.ink, 0, 0.7, 0.75, 0.06),
    { x: -0.7, z: -1.5, ry: 0.1, delay: 0.25, r: 2.2, label: "API wrapper", lz: 1.7 },
    true,
  );
  const bow = new THREE.CatmullRomCurve3(
      [
        [-1, 0],
        [-1, 1.2],
        [-0.72, 1.95],
        [0, 2.25],
        [0.72, 1.95],
        [1, 1.2],
        [1, 0.9],
      ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
    ),
    shackle = s.solid(s.geo().put(new THREE.TubeGeometry(bow, 40, 0.28, 10), PAL.grey), true);
  shackle.position.y = 2.6;
  lock.body.add(shackle);
  /* the calendar */
  const cal = s.part(
    s
      .geo()
      .box(6.4, 6.6, 0.6, PAL.white, 0, 0, 0, 0.2)
      .box(6.4, 1.4, 0.7, PAL.green, 0, 5.25, 0, 0.2)
      .cyl(0.18, 0.18, 0.9, PAL.ink, -1.8, 6.2, 0, 14)
      .cyl(0.18, 0.18, 0.9, PAL.ink, 1.8, 6.2, 0, 14),
    { x: 4.7, z: -2.8, ry: -0.2, delay: 0.35, r: 2.8, label: "Appointments", lz: 1.7, lx: 0.3 },
    true,
  );
  onFace(s, cal, "Schedule", 1.05, 0, 5.95, 0.37, PAL.white);
  const cells = drawnMany(s.geo().box(1, 0.86, 0.3, PAL.white, 0, -0.43, 0, 0.07).build(), s.mats, 20),
    fill = new Float32Array(20),
    free = new THREE.Color("#dbe6f7"),
    taken = new THREE.Color(PAL.sky),
    booked = new THREE.Color(PAL.orange);
  cal.body.add(cells.group);
  const busy = [1, 4, 5, 8, 11, 12, 18];
  let mine: number[] = [];
  const tick = panel(1, 0.86, 90, (c, w, h) =>
    stroke(
      c,
      [
        [w * 0.22, h * 0.52],
        [w * 0.43, h * 0.76],
        [w * 0.8, h * 0.24],
      ],
      "#fff",
      13,
    ),
  );
  tick.visible = false;
  cal.body.add(tick);
  const slot = (i: number) => P.set(-2.36 + (i % 5) * 1.18, 4.55 - Math.floor(i / 5) * 1.12, 0.36);
  const a = s.link(ui, tiles[1].p, 0.5, PAL.sky, 0.17, 3.2, 1.9),
    b = s.link(tiles[3].p, lock, 0.6, PAL.yellow, 0.18, 1.7, 2.7),
    c = s.link(lock, cal, 0.7, PAL.orange, 0.18, 2.4, 2.9);
  const turn = { k: 0 },
    open = { k: 0 };
  s.tick = (_, t) => {
    tiles.forEach(({ p, cube }, i) => {
      const k = ease.io(span(turn.k, i * 0.12, i * 0.12 + 0.5));
      cube.rotation.x = k * Math.PI;
      p.hop = Math.sin(k * Math.PI) * 0.8;
      cube.position.y = 0.95 + Math.sin(t * 2 + i) * 0.03;
    });
    shackle.position.y = 2.6 + open.k * 0.75;
    shackle.rotation.y = open.k * 0.9;
    for (let i = 0; i < 20; i++) {
      const me = mine.includes(i);
      slot(i);
      P.z += fill[i] * 0.42;
      M.compose(P, Q.identity(), S.set(1, 1, 1));
      cells.body.setMatrixAt(i, M);
      cells.body.setColorAt(i, me ? booked : busy.includes(i) ? taken : free);
    }
    cells.body.instanceMatrix.needsUpdate = true;
    if (cells.body.instanceColor) cells.body.instanceColor.needsUpdate = true;
    if (tick.visible) {
      slot(mine[mine.length - 1]);
      tick.position.set(P.x, P.y, P.z + 0.17 + fill[mine[mine.length - 1]] * 0.42);
    }
  };
  const order = [7, 13, 2, 16, 9];
  let n = 0;
  s.act = () => {
    s.stopTweens();
    s.ctx.onStep(0);
    ui.bump(1.2);
    turn.k = open.k = 0;
    s.send(a, 0.7, 0.3, undefined, () => s.ctx.onStep(1));
    s.tween(1.5, (k) => (turn.k = k), 1.2, ease.line);
    s.send(b, 0.7, 2.9, undefined, () => {
      s.ctx.onStep(2);
      s.ctx.sfx("ok");
    });
    s.tween(0.5, (k) => (open.k = k), 3.6, ease.back);
    s.after(4.3, () => s.ctx.onStep(3));
    s.send(c, 0.7, 4.3, undefined, () => {
      if (mine.length >= 5) mine = [];
      const i = order[n++ % 5];
      mine.push(i);
      tick.visible = true;
      s.ctx.onStep(4);
      s.ctx.sfx("ok");
      s.tween(0.7, (k) => (fill[i] = k), 0, ease.back);
      for (let j = 0; j < 20; j++) if (j !== i) fill[j] *= 0.35;
    });
    s.tween(0.4, (k) => (open.k = 1 - k), 6.4);
  };
  lock.o.onTap = () => {
    s.tween(0.4, (k) => (open.k = k), 0, ease.back);
    s.tween(0.4, (k) => (open.k = 1 - k), 1);
  };
  for (const { p } of tiles) p.o.onTap = () => s.tween(1.3, (k) => (turn.k = k), 0, ease.line);
  s.every = 4;
}

/* ------------------------------------------------------------- checkout --- */
export function checkout(s: Stage) {
  const g = s
    .geo()
    .box(7.2, 0.5, 3.2, PAL.steel, 0, 0, 0, 0.1)
    .box(0.6, 5.6, 3, PAL.white, -3.2, 0.4, 0, 0.1)
    .box(0.6, 5.6, 3, PAL.white, 3.2, 0.4, 0, 0.1)
    .box(6.2, 5.4, 0.4, PAL.cream, 0, 0.4, -1.2, 0.06)
    .box(5.9, 0.22, 1.7, PAL.orange, 0, 2.4, -0.4, 0.05)
    .box(7.2, 1.1, 3, PAL.white, 0, 5.4, 0, 0.12);
  for (let i = 0; i < 9; i++)
    g.box(0.8, 0.24, 2, i % 2 ? PAL.white : PAL.red, -3.2 + i * 0.8, 5.35, 2.2, 0.06, 0, 0);
  const shop = s.part(g, { x: -4.2, z: -4.2, ry: 0.22, r: 3.6 }, true);
  onFace(s, shop, "Restock", 1, 0, 6, 1.54);
  const boxes = s.geo();
  for (let i = 0; i < 5; i++)
    boxes
      .box(
        0.95,
        0.75,
        1,
        [PAL.blue, PAL.pink, PAL.green, PAL.yellow, PAL.blue][i],
        -2.2 + i * 1.1,
        2.62,
        -0.3,
        0.08,
      )
      .box(
        0.95,
        0.9,
        1,
        [PAL.yellow, PAL.green, PAL.red, PAL.blue, PAL.pink][i],
        -2.2 + i * 1.1,
        0.5,
        -0.2,
        0.08,
      );
  const stock = s.solid(boxes, true);
  shop.body.add(stock);
  const sg = s.geo();
  for (let i = 0; i < 9; i++) sg.box(5.9, 0.5, 0.16, i % 2 ? "#b9c8e0" : PAL.grey, 0, i * 0.53, 0, 0.05);
  const shutter = s.solid(sg);
  shutter.position.set(0, 0.5, 1.15);
  shop.body.add(shutter);
  /* a cart drawn in thick wire */
  const w = s.geo(),
    bar = (a: number[], b: number[], r = 0.11, c = PAL.white) => {
      const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
        l = v.length(),
        e = new THREE.Euler().setFromQuaternion(
          new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()),
        );
      w.put(
        new THREE.CapsuleGeometry(r, l, 3, 8),
        c,
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        (a[2] + b[2]) / 2,
        e.x,
        e.y,
        e.z,
      );
    };
  for (const z of [-1, 1]) {
    bar([-1.7, 1.2, z * 0.8], [1.5, 1.2, z * 0.8]);
    bar([-2, 3, z], [2, 3, z], 0.14, PAL.red);
    for (let i = 0; i < 5; i++) bar([-1.7 + i * 0.8, 1.2, z * 0.8], [-2 + i, 3, z]);
    bar([-1.7, 0.6, z * 0.8], [1.4, 0.6, z * 0.8]);
    bar([-1.7, 1.2, z * 0.8], [-1.7, 0.6, z * 0.8]);
    bar([-2, 3, z], [-2.9, 3.7, z], 0.14, PAL.red);
    for (const x of [-1.4, 1.1]) w.cyl(0.34, 0.34, 0.26, PAL.ink, x, 0.34, z * 0.8, 18, Math.PI / 2);
  }
  bar([-2.9, 3.7, -1], [-2.9, 3.7, 1], 0.17, PAL.red);
  for (const [x, y] of [
    [-1.7, 1.2],
    [1.5, 1.2],
  ])
    bar([x, y, -0.8], [x, y, 0.8]);
  for (const x of [-2, 2]) bar([x, 3, -1], [x, 3, 1], 0.14, PAL.red);
  const cart = s.part(w, { x: -4.4, z: 4.2, ry: 0.4, delay: 0.2, r: 2.4, label: "Checkout", lz: 2.3 }, true);
  /* the orders dashboard, as the longest receipt in the shop */
  const edge: [number, number][] = [];
  for (let i = 0; i <= 12; i++) edge.push([-2.7 + i * 0.45, i % 2 ? 0 : 0.32]);
  for (let i = 12; i >= 0; i--) edge.push([-2.7 + i * 0.45, i % 2 ? 6.6 : 6.28]);
  const bill = s.part(
    s.geo().slab(poly(edge), 0.34, PAL.white, 0, 0, 0, 0.05),
    { x: 4.4, z: -6.4, ry: -0.12, delay: 0.35, r: 2.8, label: "Dashboard", lz: 1.3 },
    true,
  );
  let sold = 0;
  const print: Paint = (c, w, h) => {
    const { hand, text } = s.ctx.fonts;
    c.textAlign = "left";
    c.fillStyle = PAL.ink;
    c.font = `400 ${h * 0.15}px ${hand}`;
    c.fillText("Orders", w * 0.04, h * 0.15);
    c.font = `700 ${h * 0.32}px ${text}`;
    c.fillStyle = sold ? "#0c8a4e" : PAL.steel;
    c.fillText(String(sold), w * 0.03, h * 0.47);
    stroke(
      c,
      [
        [w * 0.04, h * 0.56],
        [w * 0.5, h * 0.555],
        [w * 0.96, h * 0.56],
      ],
      PAL.steel,
      h * 0.012,
    );
    c.fillStyle = PAL.ink;
    c.font = `400 ${h * 0.13}px ${hand}`;
    c.fillText("Each one", w * 0.04, h * 0.72);
    c.fillStyle = PAL.red;
    c.font = `700 ${h * 0.21}px ${text}`;
    c.fillText("<2s", w * 0.04, h * 0.94);
    for (let i = 0; i < 22; i++) {
      c.fillStyle = PAL.ink;
      c.fillRect(w * (0.52 + i * 0.021), h * 0.76, w * (i % 3 ? 0.006 : 0.013), h * 0.18);
    }
  };
  const paper = panel(4.7, 5.4, 80, print);
  paper.position.set(0, 3.3, 0.19);
  bill.body.add(paper);
  const count = (n: number) => {
    if (n === sold) return;
    sold = n;
    paper.repaint(print);
  };
  /* 500 orders, all at once */
  const N = 500,
    CX = 20,
    GX = 3.9,
    trays = drawnMany(
      s
        .geo()
        .put(new THREE.BoxGeometry(0.34, 0.12, 0.34), PAL.white, 0, 0.06, 0)
        .build(),
      s.mats,
      N,
    ),
    goods = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.3, 0.3, 0.3),
      new THREE.MeshStandardMaterial({ roughness: 0.5 }),
      N,
    );
  goods.castShadow = true;
  goods.frustumCulled = false;
  s.group.add(trays.group, goods);
  trays.line.visible = false;
  trays.group.position.set(GX, 0.02, 1.4);
  s.word("500 at once", 1.05, 3.9, 7.7, PAL.yellow, 0.4);
  const r = rng(3),
    way = Array.from({ length: N }, () => ({
      d: r() * 0.35,
      h: 3 + r() * 3.5,
      x: (r() - 0.5) * 5,
      y: 1 + r() * 3,
      s: (r() - 0.5) * 3,
    })),
    wait = new THREE.Color("#a9c8ff"),
    done = new THREE.Color(PAL.green),
    hues = [PAL.red, PAL.yellow, PAL.pink, PAL.white, PAL.orange].map((c) => new THREE.Color(c));
  for (let i = 0; i < N; i++) goods.setColorAt(i, hues[i % 5]);
  const drop = { k: 0, lift: 0 };
  const from = new THREE.Vector3();
  s.tick = (_, t) => {
    shutter.scale.y = Math.max(0.06, 1 - drop.lift);
    shutter.position.y = 0.5 + drop.lift * 4.5;
    stock.scale.y = 1;
    const base = clamp((s.age - 0.6) * 1.6);
    for (let i = 0; i < N; i++) {
      const q = way[i],
        gx = GX + ((i % CX) - (CX - 1) / 2) * 0.43,
        gz = 1.4 + (Math.floor(i / CX) - 12) * 0.42,
        k = clamp((drop.k - q.d) / 0.62),
        land = drop.k >= 1 ? 1 : k;
      M.compose(
        P.set(gx - GX, 0, gz - 1.4),
        Q.identity(),
        S.setScalar(Math.max(0.001, clamp(base * 2 - i / N))),
      );
      trays.body.setMatrixAt(i, M);
      trays.body.setColorAt(i, land >= 1 && drop.k > 0 ? done : wait);
      from.set(-3.8 + q.x * 0.7, q.y, -3 + q.x * 0.1);
      const e = ease.io(k);
      P.set(
        lerp(from.x, gx, e),
        lerp(from.y, 0.32, e) + Math.sin(e * Math.PI) * q.h,
        lerp(from.z, gz, e) + Math.sin(e * Math.PI) * q.s,
      );
      Q.setFromEuler(E.set(e * 7, e * 5, 0));
      M.compose(P, e >= 1 ? Q.identity() : Q, S.setScalar(k > 0 && drop.k > 0 ? 1 : 0.001));
      goods.setMatrixAt(i, M);
    }
    trays.body.instanceMatrix.needsUpdate = goods.instanceMatrix.needsUpdate = true;
    if (trays.body.instanceColor) trays.body.instanceColor.needsUpdate = true;
    cart.body.position.x = Math.sin(t * 1.2) * 0.06;
  };
  s.act = () => {
    s.stopTweens();
    drop.k = drop.lift = 0;
    s.ctx.onStep(0);
    shop.bump(0.8);
    s.tween(0.45, (k) => (drop.lift = k), 0.8, ease.out);
    s.after(0.8, () => {
      s.ctx.onStep(1);
      s.ctx.sfx("whoosh");
    });
    s.after(1.4, () => {
      s.ctx.onStep(2);
      cart.bump(1.5);
    });
    count(0);
    s.tween(
      1.9,
      (k) => ((drop.k = k), count(Math.round((N / 10) * clamp((k - 0.4) / 0.6)) * 10)),
      1.2,
      ease.line,
    ); // under two seconds, like the real thing
    s.after(3.1, () => {
      s.ctx.onStep(3);
      s.ctx.sfx("ok");
    });
    s.after(4.2, () => {
      s.ctx.onStep(4);
      bill.bump(1.2);
    });
    s.tween(0.5, (k) => (drop.lift = 1 - k), 6);
  };
  shop.o.onTap = cart.o.onTap = () => s.act();
  s.every = 3;
}

/* ------------------------------------------------------------ ticketing --- */
export function ticketing(s: Stage) {
  const NX = 10,
    NZ = 5,
    N = NX * NZ;
  const ctl = s.part(
    s
      .geo()
      .box(4.6, 1, 3, PAL.yellow, 0, 0, 0, 0.25)
      .box(1.5, 0.22, 0.9, PAL.ink, -1.2, 0.95, 0.6, 0.06)
      .box(1.5, 0.22, 0.9, PAL.ink, -1.2, 0.95, -0.6, 0.06),
    { x: -5.4, z: 6, ry: 0.2, lay: "grow", r: 2.6, label: "Controller", lz: 2.5 },
    true,
  );
  const key = s.solid(s.geo().box(1.7, 0.6, 2, PAL.red, 0, 0, 0, 0.2), true);
  key.position.set(1.05, 0.95, 0);
  ctl.body.add(key);
  onFace(s, ctl, "Start", 0.72, 1.05, 1.57, 0, PAL.white).rotation.x = -Math.PI / 2;
  /* fifty browser windows */
  const wg = s
    .geo()
    .box(1.32, 1.12, 0.22, PAL.white, 0, 0, 0, 0.09)
    .box(1.32, 0.27, 0.26, "#8aa0c4", 0, 0.88, 0, 0.08)
    .box(0.17, 0.17, 0.3, PAL.orange, -0.5, 0.93, 0, 0.07)
    .box(0.42, 0.42, 0.28, "#b9c9e4", -0.34, 0.26, 0, 0.05)
    .box(0.5, 0.11, 0.28, "#b9c9e4", 0.28, 0.52, 0, 0.03)
    .box(0.5, 0.14, 0.28, "#8aa0c4", 0.28, 0.26, 0, 0.03)
    .build();
  const wins = drawnMany(wg, s.mats, N),
    hop = new Float32Array(N),
    seat = new Float32Array(N),
    hold = s.part(null, { x: 0.4, z: -0.2, ry: 0, r: 5, fixed: true, lay: "stand", delay: 0.15 });
  hold.root.add(wins.group);
  const cQueue = new THREE.Color("#ffffff"),
    cRun = new THREE.Color(PAL.yellow),
    cSeat = new THREE.Color("#5fe39a"),
    mix = new THREE.Color();
  s.word("50 Firefox sessions", 0.95, 3.2, 5, PAL.white, 0.4);
  /* the monitor that watches them all */
  const mon = s.part(
    s
      .geo()
      .box(9, 4.4, 0.5, PAL.ink, 0, 1.1, 0, 0.22)
      .box(0.8, 1.4, 0.4, PAL.steel, 0, 0, 0, 0.08)
      .box(3, 0.3, 1.5, PAL.steel, 0, 0, 0.1, 0.1),
    { x: 3.2, z: -7.6, ry: -0.06, delay: 0.35, r: 4, fixed: true },
    true,
  );
  let seats = 0,
    queue = 0;
  const paint: Paint = (c, w, h) => {
    c.fillStyle = "#f4f8ff";
    c.beginPath();
    c.roundRect(0, 0, w, h, 14);
    c.fill();
    c.fillStyle = PAL.ink;
    c.textAlign = "left";
    c.font = `400 ${h * 0.17}px ${s.ctx.fonts.hand}`;
    c.fillText("Queue", w * 0.03, h * 0.2);
    c.fillText("Seats", w * 0.03, h * 0.47);
    c.fillStyle = PAL.grey;
    c.beginPath();
    c.roundRect(w * 0.24, h * 0.07, w * 0.72, h * 0.15, 8);
    c.fill();
    c.fillStyle = PAL.blue;
    c.beginPath();
    c.roundRect(w * 0.24, h * 0.07, w * 0.72 * Math.max(0.02, queue), h * 0.15, 8);
    c.fill();
    for (let i = 0; i < N; i++) {
      c.fillStyle = i < seats ? PAL.green : PAL.grey;
      c.beginPath();
      c.roundRect(
        w * (0.24 + (i % 10) * 0.0725),
        h * (0.33 + Math.floor(i / 10) * 0.125),
        w * 0.062,
        h * 0.1,
        6,
      );
      c.fill();
    }
    c.fillStyle = PAL.green;
    c.font = `700 ${h * 0.22}px ${s.ctx.fonts.text}`;
    c.fillText(String(seats), w * 0.045, h * 0.74);
  };
  const screen = panel(8.5, 3.9, 64, paint);
  screen.position.set(0, 3.3, 0.27);
  mon.body.add(screen);
  /* everybody else, arriving in the same second */
  const CROWD = 640,
    r = rng(50),
    pawn = s
      .geo()
      .put(new THREE.CapsuleGeometry(0.17, 0.26, 2, 7), PAL.white, 0, 0.3, 0)
      .put(new THREE.SphereGeometry(0.17, 9, 7), "#ffd9b0", 0, 0.8, 0)
      .build(),
    crowd = new THREE.InstancedMesh(pawn, s.mats.solid, CROWD),
    folk = Array.from({ length: CROWD }, (_, i) => ({
      x: -9.4 + (i % 20) * 0.45 + r() * 0.42,
      z: -11 + Math.floor(i / 20) * 0.2 + r() * 0.3,
      s: r(),
      g: r(),
    }));
  crowd.frustumCulled = false;
  crowd.castShadow = true;
  const dress = [PAL.sky, PAL.pink, PAL.orange, PAL.mint, PAL.white].map((c) => new THREE.Color(c));
  folk.forEach((f, i) => crowd.setColorAt(i, dress[Math.floor(f.g * 5)]));
  s.group.add(crowd);
  s.part(
    s.geo().text("1M+", 3, 0.9, PAL.sky, 0, 1.4, 0).box(6.6, 1.4, 1.5, "#ffffff", 0, 0, 0, 0.2),
    { x: -6.6, z: -12.4, ry: 0.08, delay: 0.3, r: 3 },
    true,
  );
  const st = { go: 0, press: 0, rush: 0 };
  s.tick = (dt, t) => {
    key.position.y = 0.95 - st.press * 0.35;
    const front = clamp((s.age - 0.5) * 1.3);
    for (let i = 0; i < N; i++) {
      const x = i % NX,
        z = Math.floor(i / NX),
        k = smooth(clamp(front * (s.flat ? 0 : 1) * 1.7 - (x + z) * 0.05)),
        w =
          st.go > 0 && st.go < 1 ? Math.sin(clamp(st.go * 2.2 - (x * 0.05 + (NZ - z) * 0.09)) * Math.PI) : 0;
      hop[i] = w;
      P.set((x - 4.5) * 1.52, hop[i] * 1.1, (z - 2) * 1.85);
      Q.setFromEuler(E.set((-Math.PI / 2) * (1 - k) - w * 0.2, 0, 0));
      M.compose(P, Q, S.set(1, 1, Math.max(0.03, k)));
      wins.body.setMatrixAt(i, M);
      mix
        .copy(cQueue)
        .lerp(cRun, clamp(w * 1.4))
        .lerp(cSeat, seat[i]);
      wins.body.setColorAt(i, mix);
    }
    wins.body.instanceMatrix.needsUpdate = true;
    if (wins.body.instanceColor) wins.body.instanceColor.needsUpdate = true;
    for (let i = 0; i < CROWD; i++) {
      const f = folk[i],
        u = st.rush * (0.6 + f.g * 0.8);
      P.set(
        f.x + u * 0.8,
        Math.abs(Math.sin(t * (3 + f.s * 3) + f.s * 40)) * (0.05 + st.rush * 0.3),
        f.z + u * 1.1,
      );
      M.compose(P, Q.identity(), S.setScalar(0.001 + clamp(front * 2 - f.g) * 1.15));
      crowd.setMatrixAt(i, M);
    }
    crowd.instanceMatrix.needsUpdate = true;
  };
  s.act = () => {
    s.stopTweens();
    seats = 0;
    queue = 0;
    seat.fill(0);
    screen.repaint(paint);
    s.ctx.onStep(0);
    s.tween(0.18, (k) => (st.press = k));
    s.tween(0.25, (k) => (st.press = 1 - k), 0.3);
    s.after(0.2, () => s.ctx.sfx("thud"));
    s.tween(1.7, (k) => (st.go = k), 0.4, ease.line);
    s.after(0.5, () => {
      s.ctx.onStep(1);
      s.ctx.sfx("whoosh");
    });
    s.tween(0.6, (k) => (st.rush = k), 1.5);
    s.after(2, () => s.ctx.onStep(2));
    for (let i = 1; i <= 10; i++)
      s.after(2 + i * 0.16, () => {
        queue = i / 10;
        screen.repaint(paint);
      });
    s.after(3.9, () => {
      s.ctx.onStep(3);
      st.go = 0;
    });
    s.tween(1.6, (k) => (st.go = k), 4, ease.line);
    for (let i = 0; i < 10; i++)
      s.after(4.3 + i * 0.13, () => {
        for (let j = 0; j < 5; j++) s.tween(0.3, (k) => (seat[i + j * NX] = k));
        seats = (i + 1) * 5;
        screen.repaint(paint);
        s.ctx.sfx("tick");
      });
    s.after(5.8, () => {
      s.ctx.onStep(4);
      mon.bump(0.8);
      s.ctx.sfx("ok");
    });
    s.tween(0.8, (k) => (st.rush = 1 - k), 6);
  };
  ctl.o.onTap = s.act;
  s.every = 4;
}

/* --------------------------------------------------------- copy trading --- */
export function copytrading(s: Stage) {
  const chain = s.part(null, { x: 0.9, z: -5.2, lay: "grow", r: 2.4, fixed: true });
  const NB = 7,
    GAP = 4.6,
    blocks = Array.from({ length: NB }, (_, i) => {
      const g = s
        .geo()
        .box(3, 3, 3, [PAL.sky, PAL.white, PAL.mint][i % 3], 0, 0, 0, 0.32)
        .box(2.1, 0.2, 0.2, PAL.ink, 0, 2.2, 1.46, 0.06)
        .box(1.5, 0.2, 0.2, PAL.ink, -0.3, 1.75, 1.46, 0.06);
      for (const d of [-0.32, 0.32])
        g.put(
          new THREE.TorusGeometry(0.52, 0.17, 10, 22),
          PAL.steel,
          2.3 + d,
          1.5,
          0,
          d > 0 ? Math.PI / 2 : 0,
        );
      const m = s.solid(g, true);
      chain.body.add(m);
      return m;
    });
  const wallet = (w: number, c: string, flap: string) =>
    s
      .geo()
      .box(w, w * 0.72, w * 0.34, c, 0, 0, 0, w * 0.09)
      .box(w * 1.02, w * 0.3, w * 0.38, flap, 0, w * 0.46, 0, w * 0.08)
      .box(w * 0.36, w * 0.24, w * 0.44, PAL.yellow, w * 0.36, w * 0.24, 0, w * 0.06)
      .box(w * 0.62, w * 0.3, w * 0.05, PAL.green, -w * 0.08, w * 0.62, -w * 0.05, 0.03);
  const target = s.part(
    wallet(4, PAL.red, "#b81f2b"),
    { x: -5, z: 5.8, ry: 0.25, r: 2.6, label: "Target wallet", lz: 1.7, delay: 0.2 },
    true,
  );
  const decode = s.part(
    s
      .geo()
      .box(2.5, 0.5, 2, PAL.ink, 0, 0, 0, 0.12)
      .box(0.5, 2.7, 2, PAL.orange, -1.1, 0.3, 0, 0.14)
      .box(0.5, 2.7, 2, PAL.orange, 1.1, 0.3, 0, 0.14)
      .box(2.7, 0.6, 2, PAL.orange, 0, 2.7, 0, 0.16),
    { x: -0.4, z: 6, ry: 0.1, delay: 0.3, r: 1.9, label: "Decode", lz: 1.8 },
    true,
  );
  const sizes = [2.9, 2.2, 1.6],
    copies = sizes.map((w, i) =>
      s.part(
        wallet(w, [PAL.blue, PAL.green, PAL.pink][i], ["#1746ad", "#0d7a45", "#e0698d"][i]),
        {
          x: [4.9, 5.7, 2.7][i],
          z: [2.9, 6, 8.6][i],
          ry: -0.2,
          delay: 0.35 + i * 0.08,
          r: w * 0.72,
          label: i === 1 ? "Copiers" : undefined,
          lz: 1.5,
          lx: -0.3,
        },
        true,
      ),
    );
  const coin = (r: number) =>
    s.solid(
      s
        .geo()
        .cyl(r, r, 0.24, PAL.yellow, 0, -0.12, 0, 26, Math.PI / 2)
        .cyl(r * 0.62, r * 0.62, 0.32, PAL.orange, 0, 0, 0, 22, Math.PI / 2),
      true,
    );
  const big = coin(0.8),
    small = sizes.map((w) => coin(w * 0.23));
  for (const m of [big, ...small]) {
    m.visible = false;
    s.group.add(m);
  }
  s.word("this block", 1.05, -1.2, -2.3, PAL.white);
  s.word("next, +1", 1.05, 3.5, -2.3, PAL.yellow);
  const l0 = s.link(target, decode, 0.3, PAL.orange, 0.18, 2.6, 1.9),
    fan = copies.map((p, i) =>
      s.link(decode, p, [0.7, 0.3, -0.5][i], [PAL.sky, PAL.mint, PAL.pink][i], 0.14, 1.8, 1.7),
    );
  const shift = { k: 0 },
    from = new THREE.Vector3(),
    lit = { a: 0, b: 0 };
  s.tick = (_, t) => {
    blocks.forEach((b, i) => {
      const x = (((i + NB - shift.k) % NB) - 2.5) * GAP;
      b.position.x = x;
      const edge = clamp((x + 9.6) / 2) * clamp((20 - x) / 3),
        me = Math.abs(x + 2.3) < 1.2 ? lit.a : Math.abs(x - 2.3) < 1.2 ? lit.b : 0;
      b.scale.setScalar(Math.max(0.001, edge) * (1 + me * 0.12));
      b.position.y = Math.sin(t * 1.3 + i) * 0.04 + me * 0.35;
    });
  };
  const toss = (
    m: THREE.Mesh,
    a: () => void,
    x: number,
    z: number,
    h: number,
    dur: number,
    at: number,
    done?: () => void,
  ) => {
    s.after(at, () => {
      a();
      from.copy(P);
      const f = from.clone();
      s.tween(dur, (k) => {
        m.visible = k < 1;
        m.position.set(lerp(f.x, x, k), lerp(f.y, 2.9, k) + Math.sin(k * Math.PI) * h, lerp(f.z, z, k));
        m.rotation.y = k * 9;
        if (k >= 1) done?.();
      });
    });
  };
  s.act = () => {
    s.stopTweens();
    for (const m of [big, ...small]) m.visible = false;
    lit.a = lit.b = 0;
    s.ctx.onStep(0);
    target.bump(1.6);
    toss(
      big,
      () => P.set(target.x, 2.6, target.z),
      -1.4,
      -5.2,
      3.2,
      0.9,
      0.35,
      () => {
        s.ctx.sfx("thud");
        s.tween(0.5, (k) => (lit.a = Math.sin(k * Math.PI)));
      },
    );
    s.send(l0, 0.8, 0.6, undefined, () => s.ctx.onStep(1));
    fan.forEach((l, i) => s.send(l, 0.6, 1.9 + i * 0.1, undefined, () => i === 0 && s.ctx.onStep(2)));
    copies.forEach((p, i) =>
      toss(
        small[i],
        () => P.set(p.x, sizes[i] * 0.9, p.z),
        3.2,
        -5.2,
        3.4,
        0.8,
        3 + i * 0.12,
        () => {
          s.ctx.sfx("pop");
          if (i === 2) {
            s.ctx.onStep(3);
            s.ctx.sfx("ok");
            s.tween(0.7, (k) => (lit.b = Math.sin(k * Math.PI)));
          }
        },
      ),
    );
    const k0 = Math.round(shift.k);
    s.tween(1, (k) => (shift.k = (k0 + k) % NB), 5.4);
  };
  target.o.onTap = s.act;
  s.every = 3.5;
}
