import * as THREE from "three";
import { FontLoader, type Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import typeface from "three/examples/fonts/helvetiker_bold.typeface.json";
import { CAPABILITIES, EDUCATION, PERSON, SKILLS } from "../../../_shared/content";
import { chapter } from "../../../_shared/story";
import { C, Parts, drum, rbox, slab, type Kit, type XYZ } from "../lib";
import type { Bay, Ctx, MakeBay, Move } from "../types";

let font: Font | null = null;
/** Solid letters, centred on x, standing on y = 0. */
export function letters(t: string, size: number, depth: number) {
  font ??= new FontLoader().parse(typeface as unknown as Parameters<FontLoader["parse"]>[0]);
  const g = new TextGeometry(t, {
    font,
    size,
    height: depth,
    curveSegments: 8,
    bevelEnabled: true,
    bevelSize: size * 0.018,
    bevelThickness: size * 0.03,
    bevelSegments: 2,
  });
  g.computeBoundingBox();
  const b = g.boundingBox!;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -depth / 2);
  return g;
}

/* ================================================================== intro == */
/** What he builds, one word per block. The robot stacks them; the visitor may hand them over. */
const BLOCKS: [string, string, string][] = [
  ["Web", C.cobalt, "#fff"],
  ["Mobile", C.sun, C.ink],
  ["Agents", C.white, C.ink],
  ["APIs", C.coral, C.ink],
];
const SIDE = 1.5;
export const intro: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c;
  k.mesh(
    new Parts()
      .add(rbox(3.4, 0.26, 3, 0.06), "#f3d9a4", [3.4, 0.42, 3.2])
      .add(rbox(0.4, 0.3, 3, 0.05), "#dcb878", [2.2, 0.15, 3.2])
      .add(rbox(0.4, 0.3, 3, 0.05), "#dcb878", [4.6, 0.15, 3.2])
      .geometry(),
    k.painted,
    [0, 0, 0],
    g,
  );
  const cubes = BLOCKS.map(([t, bg, fg], i) => {
    const b = new THREE.Group(),
      m = k.mesh(rbox(SIDE, SIDE, SIDE, 0.12), bg, [0, 0, 0], b);
    for (const r of [0, 1, 3]) {
      const l = k.label(t, 1.4, 0.7, [0, 0, 0], m, { fg, size: 0.5, weight: 800 });
      l.mesh.position.set(
        r === 1 ? SIDE / 2 + 0.005 : r === 3 ? -SIDE / 2 - 0.005 : 0,
        0,
        r ? 0 : SIDE / 2 + 0.005,
      );
      l.mesh.rotation.y = (r * Math.PI) / 2;
    }
    g.add(b);
    c.pick(b, "b" + i, true);
    return b;
  });
  const floor: XYZ[] = [
    [-3.3, 0.76, 3.1],
    [-1.5, 0.76, 3.7],
    [-3.3, 0.76, 4.9],
    [-1.3, 0.76, 5.4],
  ];
  const slot = (n: number): XYZ => [3.4, 0.56 + SIDE / 2 + n * (SIDE + 0.01), 3.2];
  let stack = [0, 1]; // blocks on the pallet, bottom first
  const place = () => {
    cubes.forEach((b, i) => {
      const n = stack.indexOf(i);
      b.position.set(...(n < 0 ? floor[i] : slot(n)));
      b.rotation.y = n < 0 ? [0.3, -0.25, 0.2, -0.3][i] : 0;
    });
  };
  place();
  const carry = (i: number, to: XYZ, at: XYZ): Move[] => {
    const b = cubes[i],
      top = SIDE / 2 + 0.12,
      yaw = b.rotation.y,
      goal = to[0] > 0 ? 0 : [0.3, -0.25, 0.2, -0.3][i];
    return [
      { p: [at[0], at[1] + 2.0, at[2]], d: 0.8, g: 0, b: at[0] * 0.45, r: [-0.1, 0, 0] },
      { p: [at[0], at[1] + top, at[2]], d: 0.35, g: 1, w: 0.2, on: () => c.hold(b, [0, -top, 0]) },
      {
        p: [(at[0] + to[0]) / 2, 7, 4.2],
        d: 0.7,
        b: 0,
        r: [-0.35, 0, 0],
        on: () => c.tween(0.4, (v) => (b.rotation.y = yaw + (goal - yaw) * v)),
      },
      { p: [to[0], to[1] + 1.6, to[2]], d: 0.6, b: to[0] * 0.4 },
      {
        p: [to[0], to[1] + top, to[2]],
        d: 0.35,
        w: 0.1,
        g: 0,
        on: () => {
          c.hold(null);
          c.move(b, to, 0.12);
        },
      },
      { p: [to[0] - 0.4, to[1] + 2.2, to[2]], d: 0.4, r: [-0.6, -0.3, 0] },
    ];
  };
  const put = (i: number, at: XYZ) => {
    const to = slot(stack.length);
    stack.push(i);
    return carry(i, to, at);
  };
  const unstack = () => {
    const i = stack.pop()!;
    return carry(i, floor[i], slot(stack.length));
  };
  let next = 1;
  return {
    g,
    view: { at: [0.35, 3.25, 1.8], az: -0.32, el: 0.14, w: 11, h: 9.4 },
    phone: { at: [0.2, 3.75, 1.8], w: 11.4, h: 10.3 },
    rest: [0.6, 5.0, 4.4],
    base: 0,
    loop: 3.4,
    play() {
      if (stack.length > 2) return unstack(); // full: take the top one back down
      next = (next + 1) % 4;
      while (stack.includes(next)) next = (next + 1) % 4;
      return put(next, floor[next]);
    },
    drop(id, at) {
      const i = +id.slice(1);
      if (stack.includes(i)) {
        if (stack[stack.length - 1] !== i) return;
        stack.pop();
      }
      const room = stack.length > 2 ? unstack() : [];
      return [...room, ...put(i, [at.x, at.y, at.z])];
    },
    tap(id) {
      const i = +id.slice(1);
      if (stack[stack.length - 1] === i) return unstack();
      if (!stack.includes(i)) return [...(stack.length > 2 ? unstack() : []), ...put(i, floor[i])];
    },
    reset() {
      place();
    },
  };
};

/* ================================================================== about == */
/** Four capabilities as four steps of a staircase, each with a block that shows it. */
export const about: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c,
    col = [C.cobalt, C.sun, C.coral, C.white],
    ink = ["#fff", C.ink, C.ink, C.ink],
    short = ["Product", "Automation", "Reverse eng.", "LLM agents"];
  const x = (i: number) => -5.1 + i * 3.4,
    h = (i: number) => 0.7 + i * 0.95;
  const icon: ((q: CanvasRenderingContext2D, f: string) => void)[] = [
    (q, f) => {
      q.lineWidth = 0.12;
      q.strokeStyle = f;
      q.strokeRect(0.35, 0.45, 1.3, 0.95);
      q.fillStyle = f;
      q.fillRect(0.35, 0.45, 1.3, 0.24);
      q.clearRect(1.3, 0.8, 0.62, 0.95);
      q.strokeRect(1.4, 0.88, 0.45, 0.82);
    },
    (q, f) => {
      q.strokeStyle = q.fillStyle = f;
      q.lineWidth = 0.14;
      for (const s of [0, Math.PI]) {
        q.beginPath();
        q.arc(1.05, 1.08, 0.52, s + 0.35, s + Math.PI - 0.2);
        q.stroke();
        q.save();
        q.translate(1.05, 1.08);
        q.rotate(s);
        q.beginPath();
        q.moveTo(-0.78, 0.12);
        q.lineTo(-0.24, 0.12);
        q.lineTo(-0.51, -0.24);
        q.fill();
        q.restore();
      }
    },
    (q, f) => {
      q.strokeStyle = q.fillStyle = f;
      q.lineWidth = 0.13;
      q.strokeRect(0.42, 0.95, 1.26, 0.8);
      q.beginPath();
      q.arc(1.4, 0.92, 0.36, Math.PI, Math.PI * 1.85);
      q.stroke();
      [0.3, 0.45, 0.22, 0.4].forEach((v, i) => q.fillRect(0.64 + i * 0.22, 1.58 - v, 0.12, v));
    },
    (q, f) => {
      q.fillStyle = f;
      q.beginPath();
      q.roundRect(0.35, 0.45, 1.4, 0.95, 0.16);
      q.fill();
      q.beginPath();
      q.moveTo(0.6, 1.35);
      q.lineTo(0.6, 1.78);
      q.lineTo(1.05, 1.35);
      q.fill();
      q.fillStyle = C.orange;
      [0.3, 0.5, 0.68].forEach((v, i) => q.fillRect(0.66 + i * 0.3, 1.26 - v, 0.2, v));
    },
  ];
  const cubes = CAPABILITIES.map((cap, i) => {
    k.mesh(rbox(3.2, h(i), 3, 0.08), i % 2 ? "#fbfbf6" : "#e4f5ec", [x(i), h(i) / 2, 3.2], g);
    k.label(short[i], 2.9, 0.62, [x(i), h(i) - 0.36, 4.71], g, { size: 0.52, weight: 800 });
    const b = new THREE.Group(),
      m = k.mesh(rbox(2.1, 2.1, 2.1, 0.14), col[i], [0, 0, 0], b);
    k.board(2.1, 2.1, (q) => icon[i](q, ink[i]), [0, 0, 1.056], m);
    g.add(b);
    c.pick(b, cap.id);
    return b;
  });
  const home = (i: number): XYZ => [x(i), h(i) + 1.05, 3.1],
    low = (i: number): XYZ => [x(i) * 0.8, 1.05, 6.4];
  const set = () =>
    cubes.forEach((b, i) => {
      b.position.set(...home(i));
      b.rotation.set(0, 0, 0);
    });
  set();
  const show = (i: number): Move[] => {
    const b = cubes[i],
      p = home(i),
      bx = x(i) * 0.75;
    return [
      { p: [p[0], p[1] + 2.2, p[2]], d: 0.6, g: 0, b: bx },
      {
        p: [p[0], p[1] + 1.15, p[2]],
        d: 0.3,
        g: 1,
        on: () => {
          c.hold(b, [0, -1.15, 0]);
          c.flow(i);
        },
      },
      {
        p: [p[0] * 0.8, p[1] + 2.4, 5.4],
        d: 0.55,
        r: [-0.2, 0, 0],
        on: () => c.tween(1, (v) => (b.rotation.y = v * Math.PI * 2)),
        w: 1.6,
      },
      { p: [p[0], p[1] + 1.7, p[2]], d: 0.45 },
      {
        p: [p[0], p[1] + 1.15, p[2]],
        d: 0.25,
        g: 0,
        on: () => {
          c.hold(null);
          c.move(b, p, 0.12);
        },
      },
    ];
  };
  let turn = 0;
  return {
    g,
    view: { at: [0.2, 3.7, 2.8], az: 0.3, el: 0.2, w: 16.8, h: 9.6 },
    phone: { w: 16.4 },
    rest: [-1.5, 6.6, 3.8],
    base: -1.5,
    loop: 4.5,
    play() {
      // knock them down, then build the stairs again, one capability after the other
      if (turn++ % 3) return show((turn * 5) % 4);
      cubes.forEach((b, i) => c.move(b, low(i), 0.6, 1.2));
      return cubes.flatMap((b, i): Move[] => {
        const p = home(i),
          q = low(i);
        return [
          { p: [q[0], 3.4, q[2] - 0.3], d: i ? 0.45 : 0.8, g: 0, b: x(i) * 0.75, r: [-0.2, 0, 0] },
          {
            p: [q[0], 2.2, q[2]],
            d: 0.22,
            g: 1,
            on: () => {
              c.hold(b, [0, -1.15, 0]);
              c.flow(i);
            },
          },
          { p: [p[0], p[1] + 1.7, p[2]], d: 0.55, arc: 0.8 },
          {
            p: [p[0], p[1] + 1.15, p[2]],
            d: 0.2,
            g: 0,
            on: () => {
              c.hold(null);
              c.move(b, p, 0.12);
            },
          },
        ];
      });
    },
    tap: (id) => show(CAPABILITIES.findIndex((q) => q.id === id)),
    reset: set,
  };
};

/* =========================================================== chapter plates == */
export type Plate = {
  g: THREE.Group;
  top: number;
  /** follow the robot: `dx` its place, `on` in its hand, `rest` where it stands otherwise */
  carry(dx: number, on: boolean, rest: number, dt: number): void;
};
export const chapterPlate =
  (id: "experience" | "projects"): MakeBay =>
  (c): Bay & { plate: Plate } => {
    const g = new THREE.Group(),
      { k } = c,
      ch = chapter(id),
      exp = id === "experience",
      body = new THREE.Group(),
      word = ch.title.toUpperCase(),
      geo = letters(word, exp ? 1.95 : 2.2, 0.85),
      wide = geo.boundingBox!.max.x * 2;
    geo.computeBoundingBox();
    const w = geo.boundingBox!.max.x - geo.boundingBox!.min.x,
      top = exp ? 3.2 : 3.5;
    void wide;
    // bright faces, darker sides: the word stays sharp from every angle
    k.mesh(geo, [k.mat(exp ? C.cobalt : C.sun), k.mat(exp ? "#122f86" : "#e8720c")], [0, 0.62, 0], body);
    k.mesh(
      new Parts()
        .add(rbox(w + 1.1, 0.62, 1.7, 0.1), exp ? C.white : C.coral, [0, 0.31, 0])
        .add(rbox(w + 0.2, 0.34, 0.5, 0.1), exp ? C.white : C.coral, [0, top - 0.32, 0])
        .add(rbox(0.34, top - 0.4, 0.5, 0.1), exp ? C.white : C.coral, [
          -w / 2 - 0.3,
          (top - 0.4) / 2 + 0.2,
          0,
        ])
        .add(rbox(0.34, top - 0.4, 0.5, 0.1), exp ? C.white : C.coral, [
          w / 2 + 0.3,
          (top - 0.4) / 2 + 0.2,
          0,
        ])
        .add(rbox(1.0, 0.3, 0.6, 0.08), C.ink, [0, top - 0.06, 0])
        .geometry(),
      k.painted,
      [0, 0, 0],
      body,
    );
    body.position.set(0, 0, 3.1);
    g.add(body);
    c.pick(body, "plate");
    // one crate per item: a click goes there
    const cols = exp ? [C.coral, C.sky, C.white] : [C.sky, C.pink, C.sun, C.white, C.mint],
      n = ch.items.length,
      gap = exp ? 3.7 : 2.95,
      cw = exp ? 3.2 : 2.6;
    const crates = ch.items.map((it, i) => {
      const q = new THREE.Group(),
        m = k.mesh(rbox(cw, 1.1, 1.3, 0.1), cols[i], [0, 0.55, 0], q);
      k.label(it.label, cw - 0.2, 0.9, [0, 0, 0.656], m, { size: exp ? 0.8 : 0.62, weight: 800 });
      q.position.set((i - (n - 1) / 2) * gap, 0, 6.7);
      g.add(q);
      c.pick(q, it.id);
      return q;
    });
    let vy = 0,
      lift = 0,
      byHand = false;
    const plate: Plate = {
      g: body,
      top: top + 0.05,
      carry(dx, on, rest, dt) {
        body.position.x = on ? dx : rest;
        if (byHand) return void (vy = 0);
        if (on) {
          lift += (1.5 - lift) * Math.min(1, dt * 5);
          vy = 0;
        } else if (lift > 0) {
          vy -= 26 * dt;
          lift += vy * dt;
          if (lift <= 0) {
            lift = 0;
            if (vy < -1.4) {
              c.thump(Math.min(1, -vy / 7));
              crates.forEach((q, i) => {
                const y = q.position.y;
                c.tween(
                  0.42,
                  (v) => {
                    q.position.y = y * (1 - v) + Math.sin(v * Math.PI) * 0.55;
                    q.rotation.z = Math.sin(v * Math.PI * 2) * 0.06;
                  },
                  i * 0.035,
                );
              });
            }
            vy = 0;
          }
        }
        body.position.y = lift;
      },
    };
    const go = () => (byHand = false);
    return {
      g,
      plate,
      view: exp
        ? { at: [0, 2.85, 3.2], az: 0.1, el: 0.28, w: 15.6, h: 9.7 }
        : { at: [0, 2.7, 3.2], az: -0.2, el: 0.34, w: 18, h: 10.4 },
      phone: exp ? { at: [0, 3.0, 3.2], az: 0, w: 17.4, h: 9.6 } : { w: 19, h: 9.6 },
      rest: [0, 5.6, 4.3],
      base: 0,
      loop: 0,
      play: () => [
        { p: [0, top + 1.2, 3.1], d: 0.6, g: 0 },
        {
          p: [0, top + 0.05, 3.1],
          d: 0.25,
          g: 1,
          on: () => {
            byHand = true;
            c.hold(body);
          },
        },
        {
          p: [0, top + 3, 3.1],
          d: 0.6,
          w: 0.25,
          r: [0, 0, 0.05],
          g: 0,
          on: () => {
            c.hold(null);
            lift = body.position.y;
            go();
          },
        },
        { p: [0, top + 3.2, 3.6], d: 0.5, w: 0.4, r: [-0.5, 0, 0] },
      ],
      tap(q) {
        if (q === "plate") return this.play();
        c.go(q);
      },
      reset: go,
    };
  };

/* ================================================================= skills == */
/** The tool wall: every skill is a tool on a hook. */
export const skills: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c,
    cols = [C.sun, C.coral, C.mint, C.sky, C.pink],
    CW = 3.0,
    RH = 0.66,
    top = 7.15,
    z = -2.7;
  // the board stands behind the rail; the robot turns round to it
  const W = CW * 5 + 0.6;
  k.mesh(
    new Parts()
      .add(rbox(W, 7.9, 0.3, 0.1), C.cobalt, [0, 4.55, z - 0.45])
      .add(rbox(W + 0.3, 0.3, 0.6, 0.08), C.white, [0, 8.5, z - 0.4])
      .add(rbox(W + 0.3, 0.3, 0.9, 0.08), C.white, [0, 0.55, z - 0.4])
      .add(rbox(0.5, 1, 2, 0.08), C.white, [-W / 2 + 1, 0.4, z - 0.2])
      .add(rbox(0.5, 1, 2, 0.08), C.white, [W / 2 - 1, 0.4, z - 0.2])
      .geometry(),
    k.painted,
    [0, 0, 0],
    g,
  );
  k.board(
    W,
    7.8,
    (q) => {
      q.fillStyle = "rgba(10,30,110,.35)";
      for (let x = 0.3; x < W; x += 0.5) for (let y = 1.25; y < 7.6; y += 0.5) q.fillRect(x, y, 0.07, 0.07);
    },
    [0, 4.55, z - 0.295],
    g,
    60,
  );
  const tools = new Map<string, { o: THREE.Group; home: XYZ }>(),
    names: string[] = [];
  SKILLS.forEach((s, i) => {
    const x = (i - 2) * CW;
    k.label(s.title, CW - 0.2, 0.6, [x, 8.02, z - 0.28], g, { fg: "#fff", size: 0.52, weight: 800 });
    s.items.forEach((name, j) => {
      const o = new THREE.Group(),
        w = CW - 0.28;
      // five kinds of tool: the grip carries the group's colour, the blade the name
      const blade =
        i === 0
          ? rbox(w - 0.55, 0.5, 0.13, 0.06)
          : i === 1
            ? rbox(w - 0.55, 0.46, 0.2, 0.1)
            : i === 2
              ? rbox(w - 0.55, 0.52, 0.16, 0.16)
              : i === 3
                ? rbox(w - 0.55, 0.48, 0.12, 0.02)
                : rbox(w - 0.55, 0.5, 0.18, 0.08);
      const p = new Parts().add(blade, "#fdfdf8", [0.27, 0, 0]);
      p.add(rbox(0.62, 0.36, 0.3, 0.12), cols[i], [-w / 2 + 0.32, 0, 0]);
      if (i === 0) p.add(rbox(0.12, 0.56, 0.2, 0.04), cols[i], [w / 2 - 0.04, 0, 0]);
      if (i === 1) p.add(rbox(0.2, 0.2, 0.34, 0.05), C.ink, [-w / 2 + 0.7, 0, 0]);
      if (i === 2) p.add(drum(0.27, 0.22, 0.05, 20), cols[i], [w / 2 - 0.12, 0, 0], [Math.PI / 2, 0, 0]);
      if (i === 3) p.add(rbox(0.3, 0.3, 0.2, 0.03), cols[i], [w / 2 - 0.08, 0, 0], [0, 0, Math.PI / 4]);
      if (i === 4) p.add(rbox(0.1, 0.56, 0.24, 0.04), C.ink, [-w / 2 + 0.68, 0, 0]);
      const m = k.mesh(p.geometry(), k.painted, [0, 0, 0], o);
      // long names take two lines
      const cutAt = name.length > 16 ? name.lastIndexOf(" ") : 0,
        lw = w - 0.95;
      k.board(
        lw,
        0.46,
        (q) => {
          if (!cutAt) return k.line(q, name, lw / 2, 0.23, 0.36, C.ink, { max: lw * 0.96 });
          k.line(q, name.slice(0, cutAt), lw / 2, 0.12, 0.23, C.ink, { max: lw });
          k.line(q, name.slice(cutAt + 1), lw / 2, 0.34, 0.23, C.ink, { max: lw });
        },
        [0.24, 0, 0.115],
        m,
      );
      const home: XYZ = [x, top - j * RH, z];
      o.position.set(...home);
      g.add(o);
      c.pick(o, "skill:" + name);
      tools.set(name, { o, home });
      names.push(name);
    });
  });
  const reset = () =>
    tools.forEach((t) => {
      t.o.position.set(...t.home);
      t.o.scale.setScalar(1);
      t.o.rotation.set(0, 0, 0);
    });
  const fetch = (name: string): Move[] => {
    const t = tools.get(name);
    if (!t) return [];
    const [x, y] = t.home;
    reset();
    const b = x > 2 ? x - 2.3 : x + 2.3; // beside the tool, so that it can turn past its own foot
    return [
      { p: [x, y + 1.0, z + 1.4], d: 0.75, b, g: 0, r: [0.3, 0, 0] },
      { p: [x, y + 0.2, z + 0.25], d: 0.35, g: 1, r: [0.2, 0, 0], on: () => c.hold(t.o) },
      {
        p: [b + (x > 2 ? 1.2 : -1.2), 5.4, 4.4],
        d: 0.9,
        r: [-0.1, 0, 0],
        w: 1.7,
        on: () => {
          c.tween(0.35, (v) => t.o.scale.setScalar(1 + v * 0.75));
          c.say(name);
          c.sfx("ok");
        },
      },
      {
        p: [x, y + 0.2, z + 0.25],
        d: 0.7,
        g: 0,
        r: [0.2, 0, 0],
        on: () => {
          c.hold(null);
          c.move(t.o, t.home, 0.15);
          c.tween(0.15, (v) => t.o.scale.setScalar(1.75 - 0.75 * v));
        },
      },
      { p: [x, y + 1, z + 1.2], d: 0.4 },
    ];
  };
  let n = 9;
  return {
    g,
    view: { at: [0.9, 4.8, -2], az: 0.05, el: 0.09, w: 17.4, h: 10.2 },
    phone: { at: [0.2, 4.7, -2], w: 16.6, h: 10 },
    rest: [8.6, 5.6, 3.4],
    base: 9.4,
    loop: 5,
    play: () => fetch(names[(n = (n + 11) % names.length)]),
    tap: (id) => fetch(id.replace("skill:", "")),
    reset,
  };
};

/* ============================================================== education == */
export const education: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c;
  const years = ["2023", "2024", "2025", "2026", "2027"],
    col = [C.cobalt, C.white, C.sun, C.mint, C.ink],
    fg = ["#fff", C.ink, C.ink, C.ink, "#fff"];
  let y = 0;
  const books = years.map((t, i) => {
    const h = 0.98 - i * 0.05,
      w = 5.6 - i * 0.45,
      d = 3.5 - i * 0.2,
      b = new THREE.Group();
    k.mesh(
      new Parts()
        .add(rbox(w, 0.13, d, 0.05), col[i], [0, 0.065, 0])
        .add(rbox(w, 0.13, d, 0.05), col[i], [0, h - 0.065, 0])
        .add(rbox(w, h - 0.02, 0.16, 0.06), col[i], [0, h / 2, d / 2 - 0.08])
        .add(new THREE.BoxGeometry(w - 0.3, h - 0.26, d - 0.3), "#fff7e2", [0, h / 2, -0.02])
        .geometry(),
      k.painted,
      [0, 0, 0],
      b,
    );
    k.label(t, 1.6, h - 0.22, [-w / 2 + 1.0, h / 2, d / 2 + 0.006], b, {
      fg: fg[i],
      weight: 800,
      size: h * 0.72,
    });
    const side = i === 0 ? EDUCATION.degree : i === 1 ? EDUCATION.school : i === 2 ? EDUCATION.place : "";
    if (side)
      k.label(side, w - 2.1, h - 0.3, [0.85, h / 2, d / 2 + 0.006], b, {
        fg: fg[i],
        size: h * 0.52,
        weight: 600,
      });
    b.position.set(0, y, 3.2);
    b.rotation.y = [0.05, -0.07, 0.08, -0.05, 0.06][i];
    y += h + 0.01;
    g.add(b);
    return b;
  });
  const top = y;
  const cap = new THREE.Group(),
    hat = new THREE.Group();
  cap.add(hat);
  k.mesh(
    new Parts()
      .add(rbox(2.9, 0.14, 2.9, 0.05), C.orange, [0, 0.72, 0], [0, Math.PI / 4, 0])
      .add(drum(0.92, 0.66, 0.08, 36), "#d94f0b", [0, 0.33, 0])
      .add(drum(0.13, 0.12, 0.03, 16), C.sun, [0, 0.84, 0])
      .geometry(),
    k.painted,
    [0, 0, 0],
    hat,
  );
  const tassel = new THREE.Group();
  k.mesh(
    new Parts().add(new THREE.BoxGeometry(0.06, 0.06, 1.5), C.sun, [0, 0, 0.72]).geometry(),
    k.painted,
    [0, 0.83, 0],
    hat,
  );
  k.mesh(
    new Parts()
      .add(new THREE.BoxGeometry(0.06, 0.7, 0.06), C.sun, [0, -0.35, 0])
      .add(drum(0.13, 0.55, 0.04, 12), C.sun, [0, -0.9, 0])
      .geometry(),
    k.painted,
    [0, 0, 0],
    tassel,
  );
  tassel.position.set(0, 0.83, 1.46);
  hat.add(tassel);
  g.add(cap);
  c.pick(cap, "cap", true);
  const desk: XYZ = [-5.4, 1.5, 3.6],
    on: XYZ = [0, top, 3.1];
  k.mesh(
    new Parts().add(rbox(3, 1.5, 2.6, 0.1), C.white, [-5.4, 0.75, 3.6]).geometry(),
    k.painted,
    [0, 0, 0],
    g,
  );
  k.label(EDUCATION.years, 2.8, 0.9, [-5.4, 0.8, 4.92], g, { weight: 800, size: 0.62 });
  let placed = false,
    swing = 0;
  const set = () => cap.position.set(...(placed ? on : desk));
  set();
  const wobble = () => {
    swing = 1;
    books.forEach((b, i) => {
      const r = b.rotation.y;
      c.tween(
        0.4,
        (v) => {
          b.rotation.y = r;
          b.scale.y = 1 - Math.sin(v * Math.PI) * 0.05;
        },
        i * 0.03,
      );
    });
  };
  const crown = (at: XYZ): Move[] => [
    { p: [at[0], at[1] + 2.2, at[2]], d: 0.6, g: 0, b: at[0] * 0.5 },
    { p: [at[0], at[1] + 0.95, at[2]], d: 0.3, g: 1, on: () => c.hold(cap, [0, -0.95, 0]) },
    { p: [-2, 7.4, 4.6], d: 0.7, r: [-0.35, 0, 0], b: 0, on: () => (swing = 1) },
    { p: [0, top + 1.9, 3.1], d: 0.6 },
    {
      p: [0, top + 0.95, 3.1],
      d: 0.3,
      g: 0,
      w: 0.15,
      on: () => {
        c.hold(null);
        placed = true;
        c.move(cap, on, 0.12, 0, wobble);
        c.sfx("ok");
      },
    },
    { p: [3.4, 6.4, 4], d: 0.6, r: [-0.4, -0.5, 0] },
  ];
  return {
    g,
    view: { at: [-1.4, 3.7, 2.4], az: -0.42, el: 0.24, w: 13.4, h: 10.2 },
    phone: { w: 11.6, h: 9.2 },
    rest: [3.2, 6.2, 4.0],
    base: 2.6,
    loop: 9,
    play() {
      if (placed) {
        // toss it up and catch it on the books again
        const spin = cap.rotation.y;
        return [
          { p: [0, top + 0.95, 3.1], d: 0.6, g: 1, on: () => c.hold(cap, [0, -0.95, 0]) },
          {
            p: [0, top + 1.8, 3.2],
            d: 0.25,
            g: 0,
            w: 1.3,
            on: () => {
              c.hold(null);
              c.move(cap, on, 1.25, 3.4, wobble);
              c.tween(1.25, (v) => {
                cap.rotation.y = spin + v * Math.PI * 4;
              });
              c.sfx("whoosh");
            },
          },
          { p: [3.4, 6.4, 4], d: 0.6, r: [-0.4, -0.5, 0] },
        ];
      }
      return crown(desk);
    },
    tap() {
      return this.play();
    },
    drop(_id, at) {
      return crown([at.x, at.y, at.z]);
    },
    reset() {
      cap.rotation.y = 0;
      set();
    },
    tick(t, dt) {
      swing = Math.max(0, swing - dt * 0.5);
      tassel.rotation.x = Math.sin(t * 7) * 0.6 * swing;
      tassel.rotation.z = Math.cos(t * 5) * 0.4 * swing;
    },
  };
};

/* ================================================================ contact == */
/** The robot writes the visitor's name on a card and drops the letter in the box. */
export const contact: MakeBay = (c): Bay & { write(n: string): void; pen(n: string): Move[] } => {
  const g = new THREE.Group(),
    { k } = c;
  const card = new THREE.Group(),
    CWd = 7.4,
    CH = 4.5;
  k.mesh(rbox(CWd, CH, 0.22, 0.08), C.white, [0, 0, 0], card);
  let name = "";
  const paint = (shown: string) => (q: CanvasRenderingContext2D) => {
    q.fillStyle = C.orange;
    q.fillRect(0.4, 0.42, 1.1, 0.16);
    k.line(q, shown ? `Hello, ${shown}` : "Hello", 0.4, 1.35, 1.15, C.ink, {
      align: "left",
      weight: 800,
      max: CWd - 0.9,
    });
    k.line(q, "Write to Uday:", 0.4, 2.38, 0.5, "#4a5a70", { align: "left", weight: 600 });
    k.line(q, PERSON.email, 0.4, 3.0, 0.78, C.cobalt, { align: "left", weight: 800, max: CWd - 0.9 });
    k.line(q, PERSON.availability, 0.4, 3.76, 0.42, C.ink, { align: "left", weight: 600, max: CWd - 0.9 });
  };
  const face = k.board(CWd, CH, paint(""), [0, 0, 0.116], card);
  card.position.set(-0.6, 3.35, 3.0);
  card.rotation.set(-0.12, 0.08, 0);
  g.add(card);
  c.pick(card, "card");
  k.mesh(
    new Parts()
      .add(rbox(6.4, 0.9, 1.6, 0.1), C.white, [-0.6, 0.5, 2.6])
      .add(rbox(0.3, 1.2, 0.5, 0.08), C.ink, [-3.2, 1.2, 2.5])
      .add(rbox(0.3, 1.2, 0.5, 0.08), C.ink, [2, 1.2, 2.5])
      .geometry(),
    k.painted,
    [0, 0, 0],
    g,
  );
  const pencil = new THREE.Group();
  k.mesh(
    new Parts()
      .add(drum(0.13, 1.5, 0.02, 6), C.coral, [0, 0.95, 0])
      .add(new THREE.ConeGeometry(0.13, 0.35, 6), "#f3d9a4", [0, 0.02, 0], [Math.PI, 0, 0])
      .add(drum(0.13, 0.2, 0.03, 12), C.ink, [0, 1.8, 0])
      .geometry(),
    k.painted,
    [0, 0, 0],
    pencil,
  );
  const cup: XYZ = [4.1, 0.4, 4.2];
  k.mesh(rbox(1.1, 1.1, 1.1, 0.1), C.mint, [cup[0], 0.55, cup[2]], g);
  pencil.position.set(cup[0], cup[1] + 0.6, cup[2]);
  pencil.rotation.set(0, 0, -0.18);
  g.add(pencil);
  const word = letters("HIRE UDAY", 0.95, 0.5);
  k.mesh(word, [k.mat(C.cobalt), k.mat("#122f86")], [-0.6, 0.0, 6.4], g);
  const reset = () => {
    pencil.position.set(cup[0], cup[1] + 0.6, cup[2]);
    pencil.rotation.z = -0.18;
  };
  const pen = (n: string): Move[] => {
    name = n;
    const x0 = -4,
      w = Math.min(6.2, 1.6 + n.length * 0.45),
      out: Move[] = [
        { p: [cup[0], 3.2, cup[2]], d: 0.5, g: 0, b: 2.2 },
        {
          p: [cup[0], 2.5, cup[2]],
          d: 0.25,
          g: 1,
          on: () => {
            c.hold(pencil);
            pencil.rotation.z = 0;
          },
        },
      ];
    const steps = Math.max(1, n.length);
    for (let i = 0; i <= steps; i++) {
      const x = x0 + 2.2 + (w - 1.6) * (i / steps);
      out.push({
        p: [x, 5.9 + (i % 2 ? 0.14 : -0.14), 4.5],
        r: [-0.25, 0, 0.25],
        d: i ? 0.09 : 0.6,
        w: 0.01,
        b: 1.2,
        on: () => {
          face.draw(paint(n.slice(0, i)));
          c.sound.noise({ dur: 0.05, freq: 3200, gain: 0.07 });
        },
      });
    }
    out.push(
      { p: [cup[0], 3.0, cup[2]], d: 0.6, b: 2.2 },
      {
        p: [cup[0], 2.5, cup[2]],
        d: 0.2,
        g: 0,
        on: () => {
          c.hold(null);
          reset();
          c.sfx("ok");
        },
      },
      { p: [3.4, 6.2, 4.4], d: 0.4, r: [-0.6, 0, 0.2] },
    );
    return out;
  };
  return {
    g,
    view: { at: [0, 3.75, 2.6], az: 0.2, el: 0.14, w: 13.6, h: 11.4 },
    phone: { at: [0, 3.9, 2.6], w: 11, h: 11 },
    rest: [3.2, 6.4, 4.0],
    base: 3.2,
    loop: 0,
    play: () => {
      const b = 3.2;
      return [
        { p: [b, 6.4, 3.4], r: [-2.5, 0, 0], d: 0.6, g: 0 },
        {
          p: [b, 6.2, 5.2],
          r: [-2.2, 0, 0],
          d: 0.16,
          w: 0.15,
          on: () => {
            c.sfx("place");
            c.sound.noise({ dur: 0.08, freq: 1500, gain: 0.4 });
            c.say("High five.");
          },
        },
        { p: [b, 6.6, 3.6], r: [-2.4, 0, 0.35], d: 0.25 },
        { p: [b, 6.6, 3.6], r: [-2.4, 0, -0.35], d: 0.22 },
        { p: [b, 6.6, 3.6], r: [-2.4, 0, 0.35], d: 0.22 },
      ];
    },
    tap: () => pen(name || "you"),
    pen,
    write(n) {
      if (!n) face.draw(paint(""));
      if (c.reduced) face.draw(paint(n));
    },
    reset,
  };
};
export type { Ctx, Kit };
