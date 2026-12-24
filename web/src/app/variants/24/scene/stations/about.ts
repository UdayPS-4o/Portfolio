/* About: four open containers stacked like a doll's house. Each room does one of the four things he does. */
import * as THREE from "three";
import { damp } from "../../../_shared/kit";
import { CAPABILITIES } from "../../../_shared/content";
import { C, ease, type Kit, type Part } from "../kit";
import type { Build } from "../types";

const L = 6.4,
  H = 3.7,
  W = 3.2;
type Room = { group: THREE.Group; play: (t: number) => void };

/** Two containers side by side per floor, bright inside, name of the skill on the top rail. */
function shell(kit: Kit, col: string, inner: string, title: string) {
  const g = new THREE.Group();
  g.add(
    kit.container({ L, H, W, col, open: "f", floor: C.ply }),
    kit.model([
      { box: [L - 0.4, H - 0.75, 0.06], at: [0, H / 2 - 0.1, -W / 2 + 0.22], col: inner, r: 0.02 },
      { box: [L, 0.62, 0.2], at: [0, H - 0.31, W / 2 + 0.02], col, r: 0.05 },
    ]),
  );
  const t = kit.letters(title, L - 0.6, 0.54, {
    folds: false,
    col: col === C.yellow ? C.navy : "#ffffff",
    stencil: false,
    pad: 0.96,
  });
  t.position.set(0, H - 0.3, W / 2 + 0.135);
  g.add(t);
  return g;
}

/** A web page and a phone app are put together from the same blocks. */
function product(kit: Kit): Room {
  const g = shell(kit, C.cobalt, "#dbe7ff", CAPABILITIES[0].title);
  g.add(
    kit.model([
      { box: [3.3, 2.1, 0.16], at: [-0.95, 1.5, -0.2], col: C.navy, r: 0.1 },
      { box: [3.06, 1.86, 0.04], at: [-0.95, 1.5, -0.1], col: "#ffffff", r: 0.02 },
      { box: [0.5, 0.3, 0.3], at: [-0.95, 0.35, -0.2], col: C.steel },
      { box: [1.6, 0.1, 0.8], at: [-0.95, 0.22, -0.1], col: C.steel },
      { box: [1.16, 2.2, 0.16], at: [1.9, 1.34, 0.4], rot: [0, -0.2, 0], col: C.navy, r: 0.15 },
      { box: [1.0, 2.0, 0.05], at: [1.905, 1.34, 0.49], rot: [0, -0.2, 0], col: "#ffffff", r: 0.1 },
    ]),
  );
  const blocks: [THREE.Mesh, number, number, number][] = (
    [
      [2.8, 0.26, C.red, -0.95, 2.22, 0],
      [0.9, 1.2, C.yellow, -1.9, 1.36, 0],
      [1.7, 0.52, C.teal, -0.43, 1.7, 0],
      [1.7, 0.5, C.orange, -0.43, 1.01, 0],
      [0.78, 0.24, C.red, 1.9, 2.1, 0.58],
      [0.78, 0.6, C.yellow, 1.9, 1.58, 0.58],
      [0.78, 0.36, C.teal, 1.9, 1.02, 0.58],
    ] as [number, number, string, number, number, number][]
  ).map(([w, h, col, x, y, z]) => {
    const m = kit.model([{ box: [w, h, 0.14], col, r: 0.05 }]);
    if (z) m.rotation.y = -0.2;
    g.add(m);
    return [m, x, y, z];
  });
  return {
    group: g,
    play: (t) =>
      blocks.forEach(([m, x, y, z], i) => {
        const e = ease(t, 0.2 + i * 0.28, 1 + i * 0.28);
        m.position.set(x, y + (1 - e) * 0.3, z + (1 - e) * 2.6);
        m.rotation.z = (1 - e) * (i % 2 ? 0.8 : -0.8);
      }),
  };
}

/** Many sessions, one beat: a field of tiles flips together. */
function automation(kit: Kit): Room {
  const g = shell(kit, C.yellow, "#fff2c9", CAPABILITIES[1].title);
  const geo = kit.bake([
    { box: [0.5, 0.42, 0.08], at: [0, 0, 0.04], col: "#ffffff", r: 0.03 },
    { box: [0.5, 0.1, 0.02], at: [0, 0.16, 0.085], col: C.orange, r: 0.01 },
    // the back of every tile: done
    { box: [0.5, 0.42, 0.06], at: [0, 0, -0.03], col: C.green, r: 0.03 },
    { box: [0.08, 0.16, 0.03], at: [0.1, -0.04, -0.07], rot: [0, 0, 0.75], col: "#ffffff", r: 0.01 },
    { box: [0.08, 0.28, 0.03], at: [-0.04, 0.01, -0.07], rot: [0, 0, -0.65], col: "#ffffff", r: 0.01 },
  ]);
  const n = 9 * 5,
    tiles = kit.instanced(geo, n),
    m = new THREE.Object3D();
  const start = kit.model([
    { box: [1.1, 0.3, 0.9], at: [0, 0.3, 0.9], col: C.navy, r: 0.08 },
    { box: [0.7, 0.16, 0.5], at: [0, 0.5, 0.9], col: C.red, r: 0.07 },
  ]);
  g.add(tiles, start);
  return {
    group: g,
    play: (t) => {
      for (let i = 0; i < n; i++) {
        const cx = (i % 9) - 4,
          cy = Math.floor(i / 9);
        const d = Math.hypot(cx, cy) * 0.09;
        const e = ease(t % 2.6, 0.5 + d, 1 + d);
        m.position.set(cx * 0.6, 0.82 + cy * 0.48, -0.6);
        m.rotation.set(0, e * Math.PI, 0);
        m.updateMatrix();
        tiles.setMatrixAt(i, m.matrix);
      }
      tiles.instanceMatrix.needsUpdate = true;
      start.position.y = -0.1 * (ease(t % 2.6, 0.2, 0.4) - ease(t % 2.6, 0.5, 0.8));
    },
  };
}

/** A sealed box comes apart, layer by layer, until its insides make sense. */
function reverse(kit: Kit): Room {
  const g = shell(kit, C.red, "#ffdcd6", CAPABILITIES[2].title);
  const layers = [
    kit.model([{ box: [1.9, 0.5, 1.7], col: C.navy, r: 0.12 }]),
    kit.model([
      { box: [1.7, 0.12, 1.5], col: C.teal, r: 0.04 },
      { box: [0.5, 0.2, 0.5], at: [-0.4, 0.15, 0.1], col: C.navy },
      { box: [0.6, 0.16, 0.25], at: [0.4, 0.13, 0.4], col: C.yellow },
      { box: [0.6, 0.16, 0.25], at: [0.4, 0.13, -0.2], col: C.yellow },
    ]),
    kit.model([
      { box: [1.7, 0.14, 1.5], col: "#ffffff", r: 0.04 },
      { box: [0.34, 0.34, 0.34], at: [-0.5, 0.22, 0.3], col: C.pink },
      { box: [0.34, 0.34, 0.34], at: [0, 0.22, 0.3], col: C.yellow },
      { box: [0.34, 0.34, 0.34], at: [0.5, 0.22, 0.3], col: C.cobalt },
    ]),
    kit.model([{ box: [1.9, 0.42, 1.7], col: C.navy, r: 0.12 }]),
  ];
  g.add(...layers);
  // the wire: packets pass by and are copied to the bench
  g.add(
    kit.model([
      { box: [5.8, 0.08, 0.08], at: [0, 0.42, 1.2], col: C.steel },
      { box: [0.12, 0.5, 0.12], at: [-2.7, 0.25, 1.2], col: C.steel },
      { box: [0.12, 0.5, 0.12], at: [2.7, 0.25, 1.2], col: C.steel },
    ]),
  );
  const packets = [C.pink, C.yellow, C.cobalt, C.teal].map((col) => {
    const m = kit.model([{ box: [0.36, 0.3, 0.3], col, r: 0.05 }]);
    g.add(m);
    return m;
  });
  return {
    group: g,
    play: (t) => {
      const e = ease(t, 0.3, 1.9);
      layers.forEach((l, i) => {
        l.position.set(0, 0.95 + [0, 0.3, 0.46, 0.7][i] * 0.6 + e * [-0.12, 0.2, 0.68, 1.12][i], -0.2);
        l.rotation.y = 0.5 + t * 0.25;
      });
      packets.forEach((p, i) => p.position.set(((t * 0.9 + i * 1.45) % 5.8) - 2.9, 0.6, 1.2));
    },
  };
}

/** A question goes in, an answer with a chart comes out. */
function agents(kit: Kit): Room {
  const g = shell(kit, C.teal, "#d3f5ee", CAPABILITIES[3].title);
  const bubble = (w: number, h: number, col: string, tail: number): Part[] => [
    { box: [w, h, 0.22], col, r: 0.1 },
    { box: [0.32, 0.32, 0.2], at: [tail, -h / 2, 0], rot: [0, 0, Math.PI / 4], col, r: 0.04 },
  ];
  const ask = kit.model([
    ...bubble(2, 0.9, C.yellow, -0.6),
    ...[-0.45, 0, 0.45].map((x): Part => ({ ball: 0.11, at: [x, 0, 0.14], col: C.navy })),
  ]);
  const answer = kit.model(bubble(3.1, 2, "#ffffff", 0.9));
  const bars = [0.5, 0.9, 0.7, 1.35].map((h, i) => {
    const m = kit.model([
      { box: [0.42, h, 0.2], at: [0, h / 2, 0], col: [C.red, C.cobalt, C.yellow, C.teal][i], r: 0.05 },
    ]);
    m.position.set(-0.95 + i * 0.62, -0.75, 0.2);
    answer.add(m);
    return m;
  });
  g.add(ask, answer);
  return {
    group: g,
    play: (t) => {
      const a = ease(t, 0.1, 0.7),
        b = ease(t, 1, 1.7);
      ask.position.set(-1.8, 2.1 + Math.sin(t * 2) * 0.04, 0.3);
      ask.scale.setScalar(0.2 + a * 0.8);
      answer.position.set(1.05, 1.6, 0);
      answer.scale.setScalar(0.12 + b * 0.88);
      bars.forEach((m, i) => (m.scale.y = 0.04 + ease(t, 1.7 + i * 0.22, 2.3 + i * 0.22) * 0.96));
    },
  };
}

export const buildAbout: Build = ({ kit, replay }) => {
  const group = new THREE.Group();
  const rooms = [product(kit), automation(kit), reverse(kit), agents(kit)];
  const pull = [0, 0, 0, 0],
    clock = [5, 6, 7, 8]; // every room starts out finished
  const DONE = 5,
    AGAIN = 11,
    BACK = 0.8;
  let chosen = 0,
    asked = false;
  rooms.forEach((r, i) => {
    r.group.position.set((i % 2 ? 1 : -1) * (L / 2 + 0.06), i < 2 ? H + 0.04 : 0, 0);
    group.add(r.group);
  });
  const choose = (i: number) => {
    chosen = i;
    clock[i] = 0;
    asked = true;
    replay();
  };
  return {
    group,
    view: {
      at: [0, 3.85, 0],
      az: 0.3,
      el: 0.14,
      w: 14.6,
      h: 9.6,
      phone: { w: 14, h: 8.6, az: 0.16, el: 0.1 },
    },
    steps: [],
    dur: 30,
    rest: 0,
    loops: true,
    labels: [],
    run: (c) => choose(c ?? (chosen + 1) % 4),
    update({ dt, reduced }) {
      rooms.forEach((r, i) => {
        // every room works; the chosen one rolls out and starts over
        const out = asked && i === chosen ? 1 : 0;
        pull[i] = reduced ? out : damp(pull[i], out, 6, dt);
        r.group.position.z = pull[i] * 1.7;
        clock[i] = reduced ? DONE : clock[i] + dt;
        if (clock[i] > AGAIN + BACK) clock[i] = 0;
        // before a room starts over it runs back to its beginning, so nothing jumps
        r.play(clock[i] < AGAIN ? clock[i] : AGAIN * (1 - (clock[i] - AGAIN) / BACK));
      });
    },
    hits: rooms.map((r, i) => ({ mesh: r.group, tap: () => choose(i) })),
  };
};
