/* The white board: intro, about and the three companies. */
import * as THREE from "three";
import { HEADLINE_METRICS, ROLES } from "../../_shared/content";
import { clamp, lerp, rng, smooth } from "../../_shared/kit";
import {
  PAL,
  TAU,
  drawnMany,
  letterWidth,
  panel,
  poly,
  roundRect,
  stroke,
  words,
  type Geo,
  type Paint,
} from "./lib";
import { Part, Stage, ease } from "./stage";

const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3();
const X_AXIS = new THREE.Vector3(1, 0, 0);
/** Marker words fixed to the front of a solid. */
export function onFace(
  s: Stage,
  p: Part,
  t: string,
  size: number,
  x: number,
  y: number,
  z: number,
  color = PAL.ink,
) {
  const m = words(t, size, color, s.ctx.fonts);
  m.position.set(x, y, z);
  p.body.add(m);
  return m;
}
export function speech(w: number, h: number, tail: number, side = -1) {
  const r = Math.min(w, h) * 0.24,
    s = roundRect(w, h, r, -w / 2, tail),
    p = s.getPoints(8).map((v) => [v.x, v.y] as [number, number]);
  // the tail points down, off centre
  const out: [number, number][] = [];
  let done = false;
  for (const q of p) {
    if (!done && q[1] <= tail + 1e-3 && q[0] >= w / 2 - r - 1e-3) {
      const a = side * w * 0.16;
      out.push([a - w * 0.1, tail], [a + side * w * 0.1, 0], [a + w * 0.1, tail]);
      done = true;
    }
    out.push(q);
  }
  return poly(out);
}

/* ---------------------------------------------------------------- intro --- */
export function intro(s: Stage) {
  s.part(s.geo().text("{", 7.4, 1.2, PAL.blue), { x: -5.5, z: 0.2, ry: 0.12, delay: 0.05, r: 1.6 }, true);
  s.part(s.geo().text("}", 7.4, 1.2, PAL.red), { x: 5.5, z: 0.2, ry: -0.12, delay: 0.3, r: 1.6 }, true);

  const data = s.part(
    s
      .geo()
      .cyl(2.55, 2.55, 0.62, PAL.green, 0, 0)
      .cyl(2.3, 2.3, 0.2, PAL.ink, 0, 0.6)
      .cyl(2.55, 2.55, 0.62, "#2cc47c", 0, 0.78)
      .cyl(2.3, 2.3, 0.1, "#dff9ea", 0, 1.4),
    { lay: "grow", delay: 0.12, r: 3 },
    true,
  );
  onFace(s, data, "Data", 0.72, 0, 1.08, 2.62, PAL.white);

  const g = s.geo().box(5, 1.35, 3.6, PAL.yellow, 0, 0, 0, 0.22);
  for (let i = 0; i < 5; i++)
    g.box(
      0.34,
      0.34,
      0.14,
      [PAL.red, PAL.green, PAL.blue, PAL.white, PAL.green][i],
      0.55 + i * 0.42,
      0.72,
      1.82,
      0.05,
    );
  for (let i = 0; i < 4; i++) g.box(0.12, 0.3, 0.12, PAL.ink, 0.6 + i * 0.5, 0.2, 1.8, 0.03);
  // a cable that carries requests from the data up to the app
  const cable = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.4, 0.6, 0.4),
    new THREE.Vector3(-3.5, 0.5, 0.7),
    new THREE.Vector3(-3.6, 2.1, 0.8),
    new THREE.Vector3(-2.5, 2.6, 0.5),
  ]);
  g.put(new THREE.TubeGeometry(cable, 26, 0.17, 8), PAL.red).cyl(
    0.3,
    0.3,
    0.3,
    PAL.ink,
    -2.5,
    0.6,
    0.4,
    16,
    0,
    Math.PI / 2,
  );
  const api = s.part(g, { lay: "grow", delay: 0.28, r: 3 }, true);
  onFace(s, api, "API", 0.95, -1.35, 0.68, 1.84);

  const win = s.part(
    s
      .geo()
      .box(5.1, 3.5, 0.5, PAL.white, 0, 0, 0, 0.2)
      .box(5.1, 0.66, 0.56, PAL.blue, 0, 2.86, 0, 0.18)
      .box(1.5, 1.3, 0.34, PAL.pink, -1.45, 1.2, 0.22, 0.12)
      .box(2.5, 0.28, 0.3, PAL.ink, 0.85, 2.18, 0.2, 0.08)
      .box(2.1, 0.2, 0.28, PAL.steel, 0.65, 1.8, 0.2, 0.06)
      .box(2.4, 0.2, 0.28, PAL.steel, 0.8, 1.48, 0.2, 0.06)
      .box(1.35, 0.5, 0.5, PAL.green, 0.28, 0.42, 0.26, 0.16)
      .ball(0.13, PAL.white, -2.15, 3.2, 0.26)
      .ball(0.13, PAL.yellow, -1.78, 3.2, 0.26)
      .ball(0.13, PAL.red, -1.41, 3.2, 0.26),
    { delay: 0.5, z: -0.2, r: 3 },
    true,
  );
  onFace(s, win, "App", 0.6, -1.45, 0.72, 0.3);
  const phone = s.part(
    s
      .geo()
      .box(1.3, 2.5, 0.34, PAL.ink, 0, 0, 0, 0.2)
      .box(1.08, 2.1, 0.1, PAL.sky, 0, 0.2, 0.16, 0.1)
      .box(0.8, 0.5, 0.16, PAL.white, 0, 1.5, 0.2, 0.08)
      .box(0.8, 0.32, 0.16, PAL.orange, 0, 0.42, 0.2, 0.08),
    { x: 1.75, z: 1.15, ry: -0.3, delay: 0.66, r: 3 },
    true,
  );
  const lift = { a: 0, b: 0, c: 0 };
  const spark = [PAL.yellow, PAL.white, PAL.orange].map((c) => {
    const m = s.solid(s.geo().box(0.42, 0.42, 0.42, c, 0, -0.21, 0, 0.09), true);
    api.body.add(m);
    return m;
  });
  const v = new THREE.Vector3();
  s.word("idea", 0.9, -9.2, 1.9);
  if (!s.ctx.upright) s.word("it runs", 0.95, 6.7, 1.9);
  s.ink(
    [
      [-8.4, 3],
      [-7.4, 3.45],
      [-6.2, 3.1],
    ],
    PAL.red,
    0.17,
    true,
  );
  if (!s.ctx.upright)
    s.ink(
      [
        [5.4, 3],
        [6.7, 3.45],
        [7.8, 3.15],
      ],
      PAL.green,
      0.17,
      true,
      0.5,
    );
  s.ink(
    [
      [-7.3, 4.1],
      [-3, 4.45],
      [2, 4.2],
      [7.2, 4.5],
    ],
    PAL.blue,
    0.2,
    false,
    0.4,
  );
  s.tick = (_, t) => {
    const f = Math.sin(t * 1.5) * 0.05;
    api.body.position.y = api.k * (1.5 + lift.a + f + 0.05);
    win.body.position.y = win.k * (2.87 + lift.a + lift.b + f * 2 + 0.1);
    phone.body.position.y = phone.k * (2.87 + lift.a + lift.b + lift.c + f * 2 + 0.1);
    spark.forEach((m, i) => {
      const q = (t * 0.4 + i / 3) % 1;
      cable.getPoint(q, v);
      m.position.copy(v);
      m.rotation.set(t * 2, t * 3, 0);
      m.scale.setScalar(Math.min(1, Math.min(q, 1 - q) * 9) * (0.55 + lift.a * 0.5) + 0.001);
    });
  };
  const act = () => {
    s.ctx.sfx("whoosh");
    s.tween(0.42, (k) => ((lift.a = 1.3 * k), (lift.b = 1.1 * k), (lift.c = 0.8 * k)), 0, ease.out);
    s.tween(0.3, (k) => (lift.a = 1.3 * (1 - k)), 0.75, ease.in);
    s.tween(0.3, (k) => (lift.b = 1.1 * (1 - k)), 0.92, ease.in);
    s.tween(0.3, (k) => (lift.c = 0.8 * (1 - k)), 1.05, ease.in);
    [data, api, win, phone].forEach((p, i) =>
      s.after(1.02 + i * 0.12, () => {
        p.bump(1.1);
        s.ctx.sfx("thud");
      }),
    );
  };
  for (const p of [data, api, win, phone]) p.o.onTap = act;
  s.act = act;
  s.every = 6;
}

/* ---------------------------------------------------------------- about --- */
export function about(s: Stage) {
  const years = s.part(
    s
      .geo()
      .text("3", 4.1, 1.1, PAL.red, -1.15)
      .put(new THREE.BoxGeometry(2.3, 0.72, 1.1), PAL.red, 1.75, 2, 0)
      .put(new THREE.BoxGeometry(0.72, 2.3, 1.1), PAL.red, 1.75, 2, 0),
    { z: -0.5, r: 2.9, delay: 0 },
    true,
  );
  s.word("years of shipping", 0.9, 0, 1.5, PAL.red);
  const icon = s.part(
    s
      .geo()
      .box(2.9, 2.9, 0.8, PAL.blue, 0, 0, 0, 0.38)
      .put(new THREE.BoxGeometry(0.26, 0.95, 0.3), PAL.white, -0.72, 1.72, 0.45, 0, 0, -0.75)
      .put(new THREE.BoxGeometry(0.26, 0.95, 0.3), PAL.white, -0.72, 1.16, 0.45, 0, 0, 0.75)
      .put(new THREE.BoxGeometry(0.26, 0.95, 0.3), PAL.white, 0.72, 1.72, 0.45, 0, 0, 0.75)
      .put(new THREE.BoxGeometry(0.26, 0.95, 0.3), PAL.white, 0.72, 1.16, 0.45, 0, 0, -0.75)
      .put(new THREE.BoxGeometry(0.24, 1.6, 0.3), PAL.yellow, 0, 1.45, 0.45, 0, 0, -0.3),
    { x: -5.4, z: -4.4, ry: 0.35, delay: 0.1, r: 2.3, label: "Product", lz: 1.5, lx: -1.1 },
    true,
  );
  const bolt = s.part(
    s.geo().slab(
      poly([
        [0.5, 4.1],
        [-1.25, 1.75],
        [-0.15, 1.75],
        [-0.75, 0],
        [1.3, 2.45],
        [0.2, 2.45],
        [1.15, 4.1],
      ]),
      0.85,
      PAL.yellow,
      0,
      0,
      0,
      0.1,
    ),
    { x: 4.5, z: -4.9, ry: -0.2, delay: 0.2, r: 2.6, label: "Automation", lz: 2.3, lx: 0.3 },
    true,
  );
  const lens = s.part(
    s
      .geo()
      .put(new THREE.TorusGeometry(1.25, 0.26, 12, 36), PAL.ink, 0, 2.95, 0)
      .put(new THREE.CylinderGeometry(1.16, 1.16, 0.12, 32), PAL.sky, 0, 2.95, 0, Math.PI / 2)
      .put(new THREE.CapsuleGeometry(0.32, 1.35, 6, 14), PAL.red, 0, 0.95, 0),
    { x: -4.6, z: 5, ry: 0.35, delay: 0.3, r: 2.2, label: "Reverse engineering", lz: 1.3 },
    true,
  );
  onFace(s, lens, "0x4f", 0.78, 0, 2.95, 0.09);
  const star = new THREE.Shape();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 2,
      b = a + TAU / 8;
    if (!i) star.moveTo(Math.cos(a) * 1.9, Math.sin(a) * 1.9);
    star.quadraticCurveTo(Math.cos(a) * 0.55, Math.sin(a) * 0.55, Math.cos(b) * 0.62, Math.sin(b) * 0.62);
    star.quadraticCurveTo(
      Math.cos(a + TAU / 4) * 0.55,
      Math.sin(a + TAU / 4) * 0.55,
      Math.cos(a + TAU / 4) * 1.9,
      Math.sin(a + TAU / 4) * 1.9,
    );
  }
  const spark = s.part(
    s.geo().slab(star, 0.8, PAL.pink, 0, 1.95, 0, 0.1).slab(star, 0.4, PAL.orange, 0, 0, 0, 0.05),
    { x: 4.5, z: 5.2, ry: -0.2, delay: 0.4, r: 2.2, label: "LLM and agents", lz: 1.3 },
    true,
  );
  const four = [icon, bolt, lens, spark],
    bends = [0.5, -0.5, -0.4, 0.4];
  const links = four.map((p, i) =>
    s.link(
      years,
      p,
      bends[i],
      [PAL.blue, PAL.orange, PAL.ink, PAL.red][i],
      0.18,
      i > 1 ? 3.4 : 2.2,
      i > 1 ? 1.7 : 2.2,
    ),
  );
  // small jobs circling the bolt: the automation never stops
  const loop = [0, 1, 2, 3, 4].map((i) => {
    const m = s.solid(s.geo().box(0.5, 0.5, 0.5, i % 2 ? PAL.green : PAL.orange, 0, -0.25, 0, 0.1));
    bolt.root.add(m);
    return m;
  });
  let next = 0;
  const show = (i: number) => {
    s.stopTweens();
    s.ctx.onStep(i);
    s.send(links[i], 0.7, 0, undefined, () => four[i].bump(1.6));
    s.tween(0.7, (k) => (four[i].hop = Math.sin(k * Math.PI) * 1.1), 0.65);
    next = (i + 1) % 4;
  };
  four.forEach((p, i) => (p.o.onTap = () => show(i)));
  years.o.onTap = () => s.ctx.say(`${HEADLINE_METRICS[0].value} ${HEADLINE_METRICS[0].label}`);
  s.tick = (_, t) =>
    loop.forEach((m, i) => {
      const a = t * 1.3 + (i / 5) * TAU;
      m.position.set(Math.cos(a) * 1.95, 0.5 + Math.sin(a * 2) * 0.12, Math.sin(a) * 1.5);
      m.scale.setScalar(clamp(bolt.k) + 0.001);
      m.rotation.y = a;
    });
  s.act = () => show(next);
  s.every = 3.2;
}

/* ------------------------------------------------------------- chapters --- */
/** The chapter's name as giant lettering, one solid per letter. */
export function lettering(s: Stage, word: string, size: number, depth: number, colors: string[], tall = 1) {
  const gap = size * 0.035,
    wide = [...word].reduce((a, c) => a + letterWidth(c, size) + gap, -gap);
  let x = -wide / 2;
  const list = [...word].map((c, i) => {
    const w = letterWidth(c, size),
      p = s.part(
        s.geo().text(c, size, depth, colors[i % colors.length], 0, 0, 0, tall),
        {
          x: x + w / 2,
          z: Math.sin(i * 2.1) * 0.25,
          ry: Math.sin(i * 1.7) * 0.06,
          delay: i * 0.055,
          r: w / 2,
        },
        true,
      );
    x += w + gap;
    return p;
  });
  const wave = () =>
    list.forEach((p, i) => {
      s.tween(0.5, (k) => (p.hop = Math.sin(k * Math.PI) * size * 0.22), i * 0.06);
      s.after(0.5 + i * 0.06, () => {
        p.bump(1.2);
        s.ctx.sfx("tick");
      });
    });
  for (const p of list)
    p.o.onTap = () => {
      s.tween(0.45, (k) => (p.hop = Math.sin(k * Math.PI) * size * 0.35));
      s.after(0.46, () => p.bump(1.6));
      s.ctx.sfx("pop");
    };
  s.act = wave;
  s.every = 6;
  return { list, wide };
}
export function experience(s: Stage) {
  lettering(s, "EXPERIENCE", 4.6, 1.3, [PAL.red], s.ctx.upright ? 2.3 : 1.35);
  s.ink(
    [
      [-11.4, 1.9],
      [-6, 2.3],
      [0, 1.8],
      [6, 2.35],
      [11.6, 1.75],
    ],
    PAL.ink,
    0.26,
    false,
    0.3,
  );
  s.ink(
    [
      [-9.5, 2.75],
      [-3, 3],
      [4, 2.6],
      [9.8, 2.95],
    ],
    PAL.ink,
    0.16,
    false,
    0.5,
  );
}

/* ----------------------------------------------------------------- akin --- */
export function akin(s: Stage) {
  const { hand } = s.ctx.fonts,
    cities = ROLES.find((r) => r.id === "akin")!.cities!;
  const phone = s.part(
    s
      .geo()
      .box(4.3, 8.4, 0.75, PAL.ink, 0, 0, 0, 0.5)
      .box(0.2, 1.1, 0.3, PAL.steel, 2.2, 5.6, 0, 0.06)
      .box(1.2, 0.2, 0.14, PAL.steel, 0, 7.85, 0.36, 0.08),
    { x: 0.1, z: -1.6, ry: 0.16, r: 2.6, lay: "stand" },
    true,
  );
  let city = 0,
    step = 0,
    code = 0;
  const map: Paint = (c, w, h) => {
    c.fillStyle = "#d5f3e2";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#9fd4ff";
    c.beginPath();
    c.ellipse(w * 0.1, h * 0.55, w * 0.3, h * 0.2, 0.5, 0, TAU);
    c.fill();
    const r = rng(8);
    for (let i = 0; i < 7; i++)
      stroke(
        c,
        [
          [r() * w, 0],
          [r() * w, h * 0.5],
          [r() * w, h],
        ],
        "#ffffff",
        w * 0.045,
        i,
      );
    for (let i = 0; i < 5; i++)
      stroke(
        c,
        [
          [0, (i + r()) * h * 0.2],
          [w, (i + r()) * h * 0.2],
        ],
        "#ffffff",
        w * 0.04,
        i,
      );
  };
  const paint: Paint = (c, w, h) => {
    c.save();
    c.beginPath();
    c.roundRect(0, 0, w, h, w * 0.09);
    c.clip();
    c.textAlign = "center";
    c.fillStyle = "#fff";
    c.fillRect(0, 0, w, h);
    const head = (t: string, bg: string, fg = "#fff") => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h * 0.17);
      c.fillStyle = fg;
      c.font = `400 ${w * 0.15}px ${hand}`;
      c.fillText(t, w / 2, h * 0.115);
    };
    if (step === 0) {
      head("Sign in", PAL.blue);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = i < code ? PAL.blue : "#dfe8fb";
        c.beginPath();
        c.roundRect(w * (0.1 + i * 0.21), h * 0.34, w * 0.17, h * 0.13, w * 0.03);
        c.fill();
        if (i < code) {
          c.fillStyle = "#fff";
          c.beginPath();
          c.arc(w * (0.185 + i * 0.21), h * 0.405, w * 0.03, 0, TAU);
          c.fill();
        }
      }
      c.fillStyle = PAL.green;
      c.beginPath();
      c.roundRect(w * 0.1, h * 0.56, w * 0.8, h * 0.12, w * 0.05);
      c.fill();
      c.fillStyle = "#fff";
      c.fillText("OTP", w / 2, h * 0.645);
    } else if (step === 1) {
      map(c, w, h);
      head("Find members", PAL.green);
      const r = rng(5);
      for (let i = 0; i < 9; i++) {
        const x = w * (0.14 + r() * 0.72),
          y = h * (0.28 + r() * 0.62);
        c.fillStyle = [PAL.red, PAL.blue, PAL.orange][i % 3];
        c.strokeStyle = "#fff";
        c.lineWidth = w * 0.02;
        c.beginPath();
        c.arc(x, y, w * 0.075, 0, TAU);
        c.fill();
        c.stroke();
      }
    } else {
      head(step === 5 ? "Updated" : cities[city], step === 5 ? PAL.green : PAL.red);
      c.fillStyle = PAL.yellow;
      c.fillRect(w * 0.08, h * 0.22, w * 0.84, h * 0.32);
      c.fillStyle = PAL.ink;
      c.font = `400 ${w * 0.13}px ${hand}`;
      c.fillText("Invite-only", w / 2, h * 0.36);
      c.fillText("event", w / 2, h * 0.46);
      c.fillStyle = step > 2 ? PAL.green : PAL.blue;
      c.beginPath();
      c.roundRect(w * 0.08, h * 0.76, w * 0.84, h * 0.13, w * 0.05);
      c.fill();
      c.fillStyle = "#fff";
      c.font = `400 ${w * 0.14}px ${hand}`;
      c.fillText(step > 2 ? "Booked" : "Book", w / 2, h * 0.85);
      stroke(
        c,
        [
          [w * 0.1, h * 0.61],
          [w * 0.85, h * 0.61],
        ],
        PAL.steel,
        w * 0.03,
      );
      stroke(
        c,
        [
          [w * 0.1, h * 0.68],
          [w * 0.62, h * 0.68],
        ],
        PAL.steel,
        w * 0.03,
      );
    }
    c.restore();
  };
  const screen = panel(3.75, 7.2, 80, paint);
  screen.position.set(0, 4.05, 0.39);
  phone.body.add(screen);

  const tk = roundRect(5.2, 2.7, 0.22, -2.6, 0);
  for (const y of [0.62, 1.35, 2.08]) {
    const h = new THREE.Path();
    h.absellipse(1.15, y, 0.11, 0.16, 0, TAU);
    tk.holes.push(h);
  }
  const ticket = s.part(
    s.geo().slab(tk, 0.34, PAL.red, 0, 0, 0, 0.06).box(0.5, 0.22, 0.3, PAL.yellow, 1.85, 2, 0.12, 0.05),
    {
      x: 3.6,
      z: 4.1,
      ry: -0.12,
      delay: 0.25,
      r: 2.2,
      label: "Ticket",
      lz: 1.1,
    },
    true,
  );
  const face = (): Paint => (c, w, h) => {
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.font = `400 ${h * 0.42}px ${hand}`;
    c.fillText(cities[city], w / 2, h * 0.46);
    c.font = `400 ${h * 0.24}px ${hand}`;
    c.fillText("Admit one", w / 2, h * 0.8);
  };
  const tf = panel(3.5, 2.2, 90, face());
  tf.position.set(-0.75, 1.35, 0.19);
  ticket.body.add(tf);

  const bellShape = [
    [0.02, 2.75],
    [0.35, 2.7],
    [0.75, 2.4],
    [0.95, 1.7],
    [1.05, 1.05],
    [1.45, 0.62],
    [1.45, 0.4],
    [0.02, 0.4],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const bell = s.part(null, { x: 5, z: -3.4, delay: 0.4, r: 1.8, label: "Notify", lz: 1.9 }, true);
  const swing = new THREE.Group();
  swing.position.y = 2.75;
  const dome = s.solid(
    s
      .geo()
      .put(new THREE.LatheGeometry(bellShape.reverse(), 28), PAL.yellow, 0, -2.75, 0)
      .ball(0.36, PAL.orange, 0, -2.45, 0)
      .ball(0.24, PAL.orange, 0, 0.12, 0),
    true,
  );
  swing.add(dome);
  bell.body.add(swing);
  const badge = s.solid(s.geo().ball(0.55, PAL.red, 0, 0, 0), true);
  badge.position.set(1, 2.6, 0.7);
  bell.body.add(badge);

  const pins = cities.map((name, i) => {
    const p = s.part(
      s
        .geo()
        .put(
          new THREE.ConeGeometry(0.42, 1.1, 20),
          [PAL.blue, PAL.green, PAL.orange, PAL.pink][i],
          0,
          0.55,
          0,
          Math.PI,
        )
        .ball(0.55, [PAL.blue, PAL.green, PAL.orange, PAL.pink][i], 0, 1.35, 0)
        .ball(0.24, PAL.white, 0, 1.4, 0.4),
      {
        x: [-6.8, -4.1, -7.1, -3.7][i],
        z: [-4.6, -2.2, 0.9, 4.4][i],
        delay: 0.3 + i * 0.07,
        r: 0.9,
        label: name,
        lz: 0.95,
        size: 0.82,
      },
      true,
    );
    p.o.onTap = () => book(i);
    return p;
  });
  const go = pins.map((p, i) => s.link(p, phone, 0.4 - i * 0.25, PAL.blue, 0.13, 1.3, 2.7));
  const out = s.link(phone, ticket, 0.7, PAL.red, 0.17, 2.7, 1.7),
    tell = s.link(ticket, bell, 0.9, PAL.orange, 0.17, 1.6, 2.6);
  const see = (n: number) => {
    step = n;
    screen.repaint(paint);
    s.ctx.onStep(n);
  };
  const book = (i: number) => {
    s.stopTweens();
    city = i;
    code = 0;
    see(0);
    for (let k = 1; k < 5; k++)
      s.after(0.16 * k, () => {
        code = k;
        screen.repaint(paint);
        s.ctx.sfx("tick");
      });
    s.after(0.95, () => {
      see(1);
      phone.bump(0.4);
    });
    s.tween(0.6, (k) => (pins[i].hop = Math.sin(k * Math.PI) * 1.4), 1.3);
    s.send(go[i], 0.7, 1.8, undefined, () => see(2));
    s.send(out, 0.6, 3.2, undefined, () => {
      see(3);
      tf.repaint(face());
    });
    s.tween(
      0.9,
      (k) => {
        ticket.hop = Math.sin(k * Math.PI) * 2;
        ticket.body.rotation.y = k * TAU;
      },
      3.8,
      ease.out,
    );
    s.send(tell, 0.6, 4.9, undefined, () => s.ctx.onStep(4));
    s.tween(
      1.2,
      (k) => {
        swing.rotation.z = Math.sin(k * 22) * 0.5 * (1 - k);
        badge.scale.setScalar(k < 1 ? 1 + Math.sin(k * 12) * 0.4 * (1 - k) : 1);
      },
      5.5,
      ease.line,
    );
    s.after(7, () => see(5));
  };
  s.act = () => book((city + 1) % 4);
  s.every = 4;
}

/* -------------------------------------------------------------- tradyon --- */
export function tradyon(s: Stage) {
  const ask = s.part(
    s
      .geo()
      .slab(speech(3.6, 2.7, 0.9), 0.7, PAL.blue, 0, 0, 0, 0.1)
      .text("?", 2.1, 0.4, PAL.white, 0, 1.25, 0.35),
    {
      x: -6.5,
      z: 4.5,
      ry: 0.25,
      r: 1.9,
      label: "Question",
      lz: 1.2,
    },
    true,
  );
  const step3 = [0, 1, 2].map((i) =>
    s.part(
      s
        .geo()
        .cyl(0.95, 1.05, 0.9, [PAL.orange, PAL.pink, PAL.yellow][i], 0, 0, 0, 6)
        .cyl(0.5, 0.5, 0.2, PAL.white, 0, 0.88, 0, 6),
      { x: -2.3 + i * 2.8, z: 5 + (i === 1 ? 0.3 : 0), lay: "grow", delay: 0.12 + i * 0.1, r: 1.35 },
      true,
    ),
  );
  s.word("Dify workflow", 0.9, 0.2, 7.5, "#b84e00");
  /* BigQuery as a field of columns that rise where the question touches it */
  const table = s.part(s.geo().box(7.6, 1.2, 5.2, "#0e7a4b", 0, 0, 0, 0.18), {
    x: -2.1,
    z: -2.6,
    lay: "grow",
    delay: 0.18,
    r: 3.4,
  });
  onFace(s, table, "BigQuery", 0.98, 0, 0.58, 2.63, PAL.white);
  const NX = 9,
    NZ = 6,
    cols = drawnMany(s.geo().box(0.62, 1, 0.62, PAL.white, 0, 0, 0, 0.06).build(), s.mats, NX * NZ),
    heat = new Float32Array(NX * NZ),
    base = Array.from(
      { length: NX * NZ },
      (
        (r) => () =>
          0.35 + r() * r() * 2.1
      )(rng(26)),
    ),
    tint = [PAL.mint, "#3fce8c", PAL.white, PAL.yellow].map((c) => new THREE.Color(c)),
    mix = new THREE.Color();
  table.body.add(cols.group);
  cols.group.position.y = 1.18;
  const wash = { x: -9, on: 0 };
  /* the answer, with bars that grow out of it */
  const bubble = s.part(
    s
      .geo()
      .slab(speech(6.6, 5.2, 1, 1), 0.7, PAL.white, 0, 0, 0, 0.12)
      .box(5.4, 0.16, 0.5, PAL.ink, 0, 1.75, 0.3, 0.05)
      .box(2.7, 0.26, 0.2, PAL.steel, -1.2, 5.35, 0.3, 0.07)
      .box(1.7, 0.26, 0.2, PAL.grey, -1.7, 4.85, 0.3, 0.07),
    {
      x: 5.3,
      z: -0.3,
      ry: -0.22,
      delay: 0.3,
      r: 2.6,
      label: "Answer",
      lz: 1.3,
    },
    true,
  );
  const sizes = [1.1, 1.7, 1.4, 2.4, 3.1],
    bars = sizes.map((h, i) => {
      const m = s.solid(
        s.geo().box(0.76, h, 0.8, [PAL.blue, PAL.sky, PAL.blue, PAL.orange, PAL.red][i], 0, 0, 0, 0.08),
        true,
      );
      m.position.set(-2.1 + i * 1.05, 1.9, 0.5);
      bubble.body.add(m);
      return m;
    });
  let grow = 1;
  const a = s.link(ask, step3[0], -0.5, PAL.blue, 0.17),
    ab = s.link(step3[0], step3[1], 0.2, PAL.orange, 0.17),
    bc = s.link(step3[1], step3[2], 0.2, PAL.orange, 0.17),
    q = step3.map((p, i) => s.link(p, table, (i - 1) * 0.5, PAL.green, 0.13, 1.4, 3)),
    out = s.link(step3[2], bubble, 0.8, PAL.red, 0.17);
  s.tick = (dt, t) => {
    for (let i = 0; i < NX * NZ; i++) {
      const cx = (i % NX) - (NX - 1) / 2,
        cz = Math.floor(i / NX) - (NZ - 1) / 2,
        near = wash.on * Math.max(0, 1 - Math.abs(cx * 0.8 - wash.x) / 1.3);
      heat[i] = Math.max(near, heat[i] - dt * 1.1);
      const h = (base[i] + heat[i] * 1.5 + Math.sin(t * 1.4 + i) * 0.04) * Math.max(0.02, table.k);
      M.compose(P.set(cx * 0.8, 0, cz * 0.8), Q.identity(), S.set(1, h, 1));
      cols.body.setMatrixAt(i, M);
      cols.body.setColorAt(
        i,
        heat[i] > 0.02
          ? mix.copy(tint[(i * 7) % 3]).lerp(tint[3], Math.min(1, heat[i] * 1.6))
          : tint[(i * 7) % 3],
      );
    }
    cols.body.instanceMatrix.needsUpdate = true;
    if (cols.body.instanceColor) cols.body.instanceColor.needsUpdate = true;
    bars.forEach((m, i) => (m.scale.y = Math.max(0.02, ease.back(clamp(grow * 1.8 - i * 0.2)))));
  };
  const probe = (i: number, at: number) => {
    s.send(q[i], 0.45, at, undefined, () => (wash.on = 1));
    s.tween(
      0.7,
      (k) => {
        wash.x = lerp(-4, 4, i % 2 ? 1 - k : k);
        wash.on = k < 1 ? 1 : 0;
      },
      at + 0.45,
      ease.line,
    );
    s.after(at + 0.5, () => s.ctx.onStep(2));
  };
  s.act = () => {
    s.stopTweens();
    s.ctx.onStep(0);
    ask.bump(1.4);
    s.tween(0.35, (k) => (grow = 1 - k));
    s.send(a, 0.6, 0.3, undefined, () => s.ctx.onStep(1));
    probe(0, 1);
    s.send(ab, 0.4, 2.0, undefined, () => s.ctx.onStep(1));
    probe(1, 2.5);
    s.send(bc, 0.4, 3.5, undefined, () => s.ctx.onStep(1));
    probe(2, 4);
    s.send(out, 0.7, 5.1, undefined, () => s.ctx.onStep(3));
    s.after(6.3, () => {
      s.ctx.onStep(4);
      s.ctx.sfx("ok");
    });
    s.tween(1.1, (k) => (grow = k), 6.2, ease.line);
  };
  ask.o.onTap = s.act;
  table.o.onTap = () =>
    s.tween(0.8, (k) => ((wash.x = lerp(-4, 4, k)), (wash.on = k < 1 ? 1 : 0)), 0, ease.line);
  s.every = 4;
}

/* --------------------------------------------------------------- delivo --- */
function parcel(g: Geo, w: number, x: number, y: number, z: number, c = "#e3a869") {
  return g.box(w, w * 0.82, w, c, x, y, z, 0.07).box(w * 0.24, w * 0.84, w * 1.02, PAL.cream, x, y, z, 0.02);
}
export function delivo(s: Stage) {
  const m = ROLES.find((r) => r.id === "delivo")!.metrics,
    { hand } = s.ctx.fonts;
  const stack = s.part(
    parcel(parcel(parcel(s.geo(), 1.7, -0.9, 0, 0), 1.7, 0.95, 0, 0.1, "#eebc80"), 1.5, 0, 1.4, 0),
    {
      x: -7.1,
      z: -1.5,
      lay: "grow",
      r: 2,
      label: "Order",
      lz: 1.8,
      lx: -0.5,
    },
  );
  const gate = s.part(
    s
      .geo()
      .box(0.9, 4.6, 1.1, PAL.green, 0, 0, -2, 0.12)
      .box(0.9, 4.6, 1.1, PAL.green, 0, 0, 2, 0.12)
      .box(1.3, 1.2, 5.6, PAL.white, 0, 4.2, 0, 0.16),
    { x: 2.1, z: 4.8, delay: 0.2, r: 1.6, fixed: true, label: "Compliance", lz: 3.6, lx: 0 },
    true,
  );
  const lamp = s.solid(s.geo().cyl(0.5, 0.5, 0.35, PAL.red, 0, 0, 0, 24, 0, Math.PI / 2), true);
  lamp.position.set(-0.6, 4.8, 1.2);
  const ok = s.solid(s.geo().cyl(0.5, 0.5, 0.35, PAL.green, 0, 0, 0, 24, 0, Math.PI / 2), true);
  ok.position.set(-0.6, 4.8, 2.35);
  gate.body.add(lamp, ok);

  const truck = s.part(null, {
    x: -2.5,
    z: 4.9,
    delay: 0.1,
    r: 2.2,
    fixed: true,
    label: "Bluedart",
    lz: 2.6,
    lx: 0.2,
  });
  const tg = s
    .geo()
    .box(3.5, 2.5, 2.1, PAL.white, -0.7, 0.55, 0, 0.12)
    .box(3.52, 0.5, 2.12, PAL.blue, -0.7, 1.1, 0, 0.05)
    .box(1.55, 1.95, 2, PAL.red, 1.95, 0.5, 0, 0.3)
    .box(0.5, 0.75, 1.7, PAL.sky, 2.55, 1.45, 0, 0.1)
    .box(5, 0.3, 1.8, PAL.ink, 0.2, 0.38, 0, 0.06)
    .box(0.12, 0.26, 0.4, PAL.yellow, 2.74, 0.75, 0.65, 0.04)
    .box(0.12, 0.26, 0.4, PAL.yellow, 2.74, 0.75, -0.65, 0.04);
  for (const x of [-1.6, 1.7])
    for (const z of [-0.95, 0.95])
      tg.cyl(0.52, 0.52, 0.36, PAL.ink, x, 0.52, z, 22, Math.PI / 2).cyl(
        0.24,
        0.24,
        0.4,
        PAL.grey,
        x,
        0.52,
        z,
        16,
        Math.PI / 2,
      );
  const lorry = s.solid(tg, true);
  truck.body.add(lorry);

  const plane = s.part(null, {
    x: -2.8,
    z: -5.2,
    delay: 0.25,
    r: 2.6,
    label: "Bombino Exp",
    lz: 2.9,
    lx: -0.5,
  });
  const wing = poly([
      [0.75, 0],
      [-0.45, 0],
      [-1.5, 3.3],
      [-0.85, 3.3],
    ]),
    pg = s
      .geo()
      .put(new THREE.CapsuleGeometry(0.72, 4, 8, 20), PAL.white, 0, 0, 0, 0, 0, Math.PI / 2)
      .slab(wing, 0.22, PAL.orange, 0.3, -0.1, 0.4, 0.05, Math.PI / 2)
      .slab(
        poly([
          [0.75, 0],
          [-0.45, 0],
          [-1.5, -3.3],
          [-0.85, -3.3],
        ]),
        0.22,
        PAL.orange,
        0.3,
        -0.1,
        -0.4,
        0.05,
        Math.PI / 2,
      )
      .slab(
        poly([
          [0.5, 0],
          [-0.6, 0],
          [-1, 1.7],
          [-0.4, 1.7],
        ]),
        0.2,
        PAL.red,
        -2,
        0.4,
        0,
        0.05,
      )
      .slab(
        poly([
          [0.4, 0],
          [-0.3, 0],
          [-0.8, 1.2],
          [-0.4, 1.2],
        ]),
        0.16,
        PAL.red,
        -2.1,
        0.25,
        0.2,
        0.04,
        Math.PI / 2,
      )
      .slab(
        poly([
          [0.4, 0],
          [-0.3, 0],
          [-0.8, -1.2],
          [-0.4, -1.2],
        ]),
        0.16,
        PAL.red,
        -2.1,
        0.25,
        -0.2,
        0.04,
        Math.PI / 2,
      )
      .put(new THREE.CapsuleGeometry(0.32, 0.9, 6, 14), PAL.ink, -0.1, -0.5, 1.7, 0, 0, Math.PI / 2)
      .put(new THREE.CapsuleGeometry(0.32, 0.9, 6, 14), PAL.ink, -0.1, -0.5, -1.7, 0, 0, Math.PI / 2);
  for (let i = 0; i < 5; i++) pg.box(0.26, 0.3, 0.1, PAL.blue, 1.2 - i * 0.55, 0.1, 0.68, 0.05);
  pg.box(0.4, 0.34, 0.9, PAL.blue, 2.3, 0.2, 0, 0.1);
  const jet = s.solid(pg, true);
  jet.position.y = 1.5;
  plane.body.add(jet);

  /* dashboard: a screen on an easel, for people who do not read code */
  const dash = s.part(
    s
      .geo()
      .box(6.2, 4.2, 0.45, PAL.ink, 0, 1, 0, 0.2)
      .box(0.24, 1.3, 0.24, PAL.steel, -2, 0, 0, 0.05)
      .box(0.24, 1.3, 0.24, PAL.steel, 2, 0, 0, 0.05),
    { x: 4.6, z: -4.8, ry: -0.2, delay: 0.35, r: 2.8, label: "Dashboard", lz: 1.3, lx: 0.6 },
    true,
  );
  let live = 0;
  const paint: Paint = (c, w, h) => {
    c.fillStyle = "#fff";
    c.beginPath();
    c.roundRect(0, 0, w, h, 16);
    c.fill();
    c.textAlign = "left";
    m.forEach((x, i) => {
      const l = w * (0.05 + i * 0.48);
      c.fillStyle = [PAL.blue, PAL.orange][i];
      c.beginPath();
      c.roundRect(l, h * 0.07, w * 0.43, h * 0.4, 14);
      c.fill();
      c.fillStyle = "#fff";
      c.font = `700 ${h * 0.165}px ${s.ctx.fonts.text}`;
      c.fillText(x.value, l + w * 0.03, h * 0.27);
      c.font = `400 ${h * 0.125}px ${hand}`;
      c.fillText(x.label, l + w * 0.03, h * 0.41);
    });
    for (let i = 0; i < 5; i++) {
      const on = i < live;
      c.fillStyle = on ? PAL.green : PAL.grey;
      c.beginPath();
      c.arc(w * (0.12 + i * 0.19), h * 0.72, h * 0.08, 0, TAU);
      c.fill();
      if (i < 4)
        stroke(
          c,
          [
            [w * (0.17 + i * 0.19), h * 0.72],
            [w * (0.26 + i * 0.19), h * 0.72],
          ],
          i < live - 1 ? PAL.green : PAL.grey,
          7,
          i,
        );
    }
  };
  const screen = panel(5.7, 3.7, 80, paint);
  screen.position.set(0, 3.1, 0.25);
  dash.body.add(screen);
  // road
  s.ink(
    [
      [-7.5, 6.45],
      [-2, 6.6],
      [3, 6.45],
      [9.6, 6.6],
    ],
    PAL.ink,
    0.15,
  );
  s.ink(
    [
      [-7, 3.1],
      [-2, 3],
      [3, 3.1],
      [9.6, 3],
    ],
    PAL.ink,
    0.15,
    false,
    0.2,
  );
  for (let i = 0; i < 6; i++)
    s.ink(
      [
        [-6.6 + i * 2.6, 4.8],
        [-5.4 + i * 2.6, 4.8],
      ],
      PAL.steel,
      0.16,
      false,
      0.4,
    );
  const toTruck = s.link(stack, truck, 0.3, PAL.blue, 0.15, 2, 2.6),
    toPlane = s.link(stack, plane, -0.6, PAL.orange, 0.17, 2.1, 3),
    data = s.link(gate, dash, -0.6, PAL.green, 0.17, 2.6, 3);
  const box = s.solid(parcel(s.geo(), 1.05, 0, -0.4, 0));
  box.visible = false;
  s.group.add(box);
  let fly = true;
  const drive = { x: 0 },
    air = { k: 0 };
  s.tick = (_, t) => {
    lorry.position.x = drive.x;
    truck.label!.position.x = 0.2;
    lorry.position.y = Math.abs(Math.sin(t * 9)) * (drive.x > 0 && drive.x < 11 ? 0.07 : 0);
    const k = air.k,
      u = Math.sin(k * Math.PI);
    jet.position.set(k * 13 - (k > 0.98 ? 0 : 0), 1.5 + Math.sin(t * 1.6) * 0.1 + u * 5.2, -k * 2.5);
    jet.rotation.z = Math.cos(k * Math.PI) * 0.5 * (k > 0 && k < 1 ? 1 : 0);
  };
  const report = (from: number) => {
    s.ctx.onStep(3);
    for (let i = 1; i <= 5; i++)
      s.after(from + i * 0.22, () => {
        live = i;
        screen.repaint(paint);
        s.ctx.sfx("tick");
      });
    s.after(from + 1.3, () => {
      s.ctx.onStep(4);
      dash.bump();
      s.ctx.sfx("ok");
    });
  };
  const ship = (byAir: boolean) => {
    s.stopTweens();
    drive.x = 0;
    air.k = 0;
    live = 0;
    lorry.scale.setScalar(1);
    jet.scale.setScalar(1);
    screen.repaint(paint);
    s.ctx.onStep(0);
    stack.bump(1.4);
    s.send(byAir ? toPlane : toTruck, 0.9, 0.35, box, () => s.ctx.onStep(1));
    s.after(1.9, () => {
      s.ctx.onStep(2);
      s.ctx.sfx("whoosh");
    });
    if (byAir) {
      s.tween(2.4, (k) => (air.k = k), 1.7);
      s.tween(0.4, (k) => jet.scale.setScalar(1 - k + 0.001), 4);
      s.after(4.5, () => (air.k = 0));
      s.tween(0.5, (k) => jet.scale.setScalar(Math.max(0.001, k)), 4.6, ease.back);
    } else {
      s.tween(2.6, (k) => (drive.x = k * 10.5), 1.7);
      s.tween(0.4, (k) => lorry.scale.setScalar(1 - k + 0.001), 4.3);
      s.after(4.8, () => (drive.x = 0));
      s.tween(0.5, (k) => lorry.scale.setScalar(Math.max(0.001, k)), 4.9, ease.back);
    }
    s.tween(1, (k) => gate.root.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.06), 2.6);
    s.send(data, 0.7, 3.2, undefined, () => report(0));
  };
  stack.o.onTap = () => s.act();
  truck.o.onTap = () => ship(false);
  plane.o.onTap = () => ship(true);
  s.act = () => {
    fly = !fly;
    ship(fly);
  };
  s.every = 4;
}
export { M, Q, P, S, X_AXIS, smooth };
