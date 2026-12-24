import * as THREE from "three";
import { rng, smooth, span } from "../../../_shared/kit";
import { ROLE_FLOW } from "../../../_shared/story";
import { C, Cycle, Spring, V } from "../lib";
import { lightTags, type Ctx, type Pick, type Station } from "./types";

const { PI } = Math;
/** A speech bubble as a solid board: lower left corner at 0,0, the tail on the given side. */
function bubble(w: number, h: number, depth: number, tail: "left" | "right") {
  const s = new THREE.Shape(),
    r = 0.9;
  s.moveTo(r, 0);
  if (tail === "right") {
    s.lineTo(w - 2.6, 0);
    s.lineTo(w - 1.1, -1.3);
    s.lineTo(w - 1.2, 0);
  } else {
    s.lineTo(1.2, 0);
    s.lineTo(1.1, -1.3);
    s.lineTo(2.6, 0);
  }
  s.lineTo(w - r, 0);
  s.quadraticCurveTo(w, 0, w, r);
  s.lineTo(w, h - r);
  s.quadraticCurveTo(w, h, w - r, h);
  s.lineTo(r, h);
  s.quadraticCurveTo(0, h, 0, h - r);
  s.lineTo(0, r);
  s.quadraticCurveTo(0, 0, r, 0);
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    bevelSegments: 2,
    curveSegments: 10,
  });
  return g;
}

/** A question goes in on the left, splits into steps, asks the data, and comes out as a chart inside the answer. */
export function tradyon({ kit, sfx, burst, step, calm }: Ctx): Station {
  const { mats, add, box, ball, mesh } = kit,
    g = new THREE.Group(),
    flow = ROLE_FLOW.tradyon;
  const tags = flow.map((f, k) => kit.tag(f.name, { h: 0.95, w: [3.1, 4.4, 3.2, 2.8, 2.4][k] }));

  /* question */
  const ask = new THREE.Group();
  add(ask, g, -9.2, 7.5, 0);
  ask.add(mesh(bubble(4, 3.4, 0.7, "right"), mats.cobalt));
  add(kit.letter("?", 2.3, 0.5, mats.cream, mats.cream).mesh, ask, 2, 0.6, 0.95);
  add(box(0.5, 7.2, 0.5, mats.birch, 0.06), g, -7.2, 3.6, -0.6);
  add(tags[0].g, g, -7.2, 10.5, 0.75);

  /* workflow: one path becomes three */
  add(box(5.6, 5.2, 0.4, mats.pale, 0.12), g, -4.6, 2.9, -0.5);
  const start = V(-6.7, 5.4, 0.15),
    ends = [V(-2.2, 4.5, 0.15), V(-2.2, 3, 0.15), V(-2.2, 1.5, 0.15)];
  const paths = ends.map(
    (e, k) =>
      new THREE.CatmullRomCurve3([
        start,
        V(-5.9, 4.4 - k * 0.55, 0.15),
        V(-4.8, 4.35 - k * 1.4, 0.15),
        V(-3.6, e.y + 0.08, 0.15),
        e,
      ]),
  );
  paths.forEach((p, k) =>
    g.add(mesh(new THREE.TubeGeometry(p, 50, 0.24, 12), [mats.tomato, mats.sun, mats.green][k])),
  );
  add(tags[1].g, g, -4.7, 0.1, 0.9);
  const nodes = paths.map((p, k) => {
    const n = add(box(0.9, 0.9, 0.7, [mats.tomato, mats.sun, mats.green][k], 0.14), g);
    p.getPoint(0.55, n.position);
    return { n, s: new Spring(0, 0, 220, 10) };
  });

  /* BigQuery: a block of data, every cube a row */
  const store = new THREE.Group();
  add(store, g, 0.2, 0.55, -0.2);
  add(box(4.4, 0.5, 4, mats.birch, 0.1), store, 0, -0.3, 0);
  const NX = 5,
    NY = 7,
    NZ = 3,
    cubes = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.66, 0.66, 0.66),
      new THREE.MeshStandardMaterial({ roughness: 0.4 }),
      NX * NY * NZ,
    ),
    col = new THREE.Color(),
    m4 = new THREE.Matrix4(),
    r = rng(4),
    shade = Array.from({ length: NX * NY * NZ }, () => 0.86 + r() * 0.24);
  cubes.castShadow = cubes.receiveShadow = true;
  store.add(cubes);
  add(tags[2].g, g, 0.2, 0.1, 2.4);

  /* the answer and its chart */
  const say = new THREE.Group();
  add(say, g, 3.1, 1.9, -0.9);
  say.add(mesh(bubble(6.9, 7.6, 0.5, "left"), kit.paint("#fff8ea", 0.5)));
  add(tags[3].g, say, 3.45, 7.1, 0.7);
  add(box(6, 0.24, 1.2, mats.birch, 0.06), say, 3.45, 0.75, 0.95);
  // the reply itself: two lines of text above the chart
  const lines = [5.2, 3.6].map((w, k) => {
    const o = add(
      box(w, 0.26, 0.1, kit.paint("#d8c49c", 0.7), 0.04),
      say,
      0.85 + w / 2,
      6.55 - k * 0.5,
      0.62,
    );
    return { o, w };
  });
  const bars = Array.from({ length: 6 }, (_, k) => {
    const o = add(
      box(0.72, 1, 0.72, [mats.cobalt, mats.sun, mats.tomato, mats.green, mats.cobalt, mats.tomato][k], 0.07),
      say,
      0.95 + k,
      1,
      0.95,
    );
    return { o, h: new Spring(0.05, 0.05, 90, 10) };
  });
  add(tags[4].g, say, 3.45, -0.5, 1.3);
  const SETS = [
    [1.5, 2.2, 1.9, 3.2, 3.8, 4.5],
    [4.4, 3.5, 3.9, 2.4, 2.9, 1.8],
    [2, 4, 2.7, 4.5, 2.2, 3.4],
    [2.8, 1.8, 3.3, 4.1, 4.6, 3],
  ];

  /* what travels: the question, then three steps, then three finds */
  const q0 = add(ball(0.42, mats.cobalt), g),
    trio = [mats.tomato, mats.sun, mats.green].map((m) => add(ball(0.33, m), g));
  const cyc = new Cycle(8.4, [0, 1.3, 3.1, 5, 5.9], step, calm, 4.5);
  const picks: Pick[] = [];
  const play = () => {
    cyc.play();
    sfx.pop();
  };
  picks.push({ obj: ask, cursor: "pointer", down: play });
  bars.forEach((b, k) =>
    picks.push({
      obj: b.o,
      cursor: "pointer",
      hover: () => {
        b.h.kick(9);
        sfx.note(k);
      },
      down: () => {
        b.h.kick(16);
        sfx.note(k);
      },
    }),
  );
  picks.push({
    obj: cubes,
    cursor: "pointer",
    down: () => {
      cyc.t = 3.1;
      sfx.tick();
    },
  });
  const p = V(),
    out = V();
  const NEW = 1.9; // the last answer stays on the board until the new question is being worked on
  let last = -1,
    grown = false;
  return {
    g,
    picks,
    play,
    probe: () => [cyc.n, ...bars.map((b) => b.h.x)],
    update(_q, dt, t, live) {
      const run = cyc.tick(dt, live);
      if (cyc.step !== last) {
        last = cyc.step;
        if (last >= 0) sfx.knock(300 + last * 70, 0.15);
        if (last === 1) nodes.forEach((n) => n.s.kick(5));
      }
      lightTags(tags, live ? cyc.step : -1, dt);
      ask.rotation.z =
        Math.sin(t * 2) * 0.02 + Math.sin(Math.min(run, 1) * 14) * 0.06 * (1 - Math.min(run, 1));
      // out of the bubble, down to the board
      const f = span(run, 0.35, 1.3);
      q0.position.set(-7 + f * 0.3, 7.2 - f * f * 1.6, 0.9 - f * 0.4);
      q0.scale.setScalar(run < 0.3 || run > 1.35 ? 0.01 : 1);
      trio.forEach((o, k) => {
        const a = smooth(span(run, 1.35 + k * 0.12, 2.9 + k * 0.12)),
          b = smooth(span(run, 3 + k * 0.12, 3.5 + k * 0.12)),
          c = smooth(span(run, 4.7 + k * 0.12, 5.6 + k * 0.12));
        paths[k].getPoint(a, p);
        p.z += 0.3;
        out.set(-0.6, 4.3 - k * 1.45, 0.6);
        p.lerp(out, b);
        if (c > 0) {
          out.set(2.7 + c * 3.2, 4.3 - k * 1.45 + Math.sin(c * PI) * 1.4 - c * (1.5 - k * 0.6), 1.6);
          p.lerp(out, c);
        }
        o.position.copy(p);
        const inside = run > 3.45 + k * 0.12 && run < 4.7 + k * 0.12;
        o.scale.setScalar(run < 1.35 || inside || run > 5.6 + k * 0.12 ? 0.01 : 1);
        nodes[k].n.scale.setScalar(1 + nodes[k].s.step(dt) * 0.12);
      });
      // the rows it reads light up and slide out
      const look = smooth(span(run, 3.2, 3.8)) * (1 - smooth(span(run, 4.7, 5.3)));
      for (let k = 0; k < NX * NY * NZ; k++) {
        const x = k % NX,
          y = Math.floor(k / NX) % NY,
          z = Math.floor(k / (NX * NY)),
          row = [6, 4, 1].indexOf(y),
          hit = z === NZ - 1 && row >= 0,
          e = hit ? look * (0.55 + 0.25 * Math.sin(t * 5 + x)) : 0;
        m4.makeTranslation((x - 2) * 0.76, 0.35 + y * 0.76, (z - 1) * 0.76 + e);
        cubes.setMatrixAt(k, m4);
        col
          .set(hit && look > 0.3 ? [C.tomato, C.sun, C.green][row] : "#3d6fe0")
          .multiplyScalar(hit && look > 0.3 ? 1 : shade[k]);
        cubes.setColorAt(k, col);
      }
      cubes.instanceMatrix.needsUpdate = true;
      if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
      const kept = run < NEW,
        set = SETS[(cyc.n + (kept ? SETS.length - 1 : 0)) % SETS.length],
        on = run > 5.8;
      if (on !== grown) {
        grown = on;
        if (on) burst(say.localToWorld(V(3.4, 6, 1.5)), 14, 0.6);
      }
      bars.forEach((b, k) => {
        const up = kept || run > 5.8 + k * 0.16;
        if (up && !kept && b.h.target < 0.1) sfx.note(k);
        b.h.target = up ? set[k] : 0.05;
        const h = Math.max(0.05, b.h.step(dt));
        b.o.scale.y = h;
        b.o.position.y = 0.87 + h / 2;
      });
      lines.forEach(({ o, w }, k) => {
        const x = Math.max(0.001, kept ? 1 : smooth(span(run, 5 + k * 0.3, 5.5 + k * 0.3)));
        o.scale.x = x;
        o.position.x = 0.85 + (w * x) / 2;
      });
    },
  };
}
