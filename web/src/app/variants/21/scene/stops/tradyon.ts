import * as THREE from "three";
import { damp, rng } from "../../../_shared/kit";
import { ITEM } from "../crowd";
import { C, place, type Build } from "../kit";
import { formation, paint } from "../shapes";
import { band, route } from "./motion";

const SETS = [
  [4.5, 8, 6, 11, 14],
  [14, 10, 6.5, 8.5, 4],
  [5, 11, 14, 8, 11],
  [3.5, 5, 7.5, 9.5, 6],
];
/** One person asks. The question walks through the workflow to BigQuery, and people come back as a chart. */
export const tradyon: Build = (kit, root) => {
  const az = 0.34,
    bars = 5,
    per = 130,
    table = 240,
    runners = 60,
    N = 1 + bars * per + table + runners,
    r = rng(31);
  const crowd = formation(N);
  root.add(kit.flat(kit.rrect(62, 46, 5, 0, 0), "#2787dc"));
  /* the question */
  const bubble = new THREE.Shape(kit.rrect(17, 11, 2.6).getPoints(12));
  const say = kit.slab(bubble, 1.4, C.white, 0.3);
  say.position.set(-17, 0, 12);
  const tail = new THREE.Shape([
    new THREE.Vector2(-6, -4.6),
    new THREE.Vector2(-7.6, -8.6),
    new THREE.Vector2(-1.6, -5),
  ]);
  const tailM = kit.slab(tail, 1.4, C.white, 0.2);
  tailM.position.copy(say.position);
  root.add(say, tailM);
  const ask = kit.word("Question", 2.7, C.ink);
  ask.position.set(-15.6, 1.46, 9.4);
  root.add(ask);
  const dots = [0, 1, 2].map((i) => {
    const d = kit.slab(kit.disc(0.85), 0.5, C.coral, 0.15);
    d.position.set(-14 + i * 2.6, 1.42, 13.4);
    root.add(d);
    return d;
  });
  /* the workflow and the table */
  const way: [number, number][] = [
    [-10, 15],
    [-3, 17],
    [4, 14.5],
    [13, 13],
    [20, 8],
    [20, 1],
    [14, -4],
  ];
  root.add(kit.flat(band(way, 3), C.butter));
  const walk = route(way);
  root.add(
    place(kit.sign("Dify workflow", { bg: C.coral, fg: C.white, size: 1.9, post: 3 }), 2, null, 19.6, az),
  );
  root.add(kit.flat(kit.rrect(15.5, 12, 1, 21, -6), C.leaf));
  root.add(
    place(kit.sign("BigQuery", { bg: C.leaf, fg: C.white, size: 1.9, post: 5.4 }), 21, null, -0.4, az),
  );
  /* the chart: columns that push people up */
  const colors = [C.butter, C.coral, C.white, C.sky, C.pink],
    cols = colors.map((c, i) => {
      const b = kit.block(6.2, 17, 6.2, c, 0.3);
      b.position.set(-19.5 + i * 7.3, 0, -11);
      root.add(b);
      return b;
    });
  root.add(place(kit.sign("Chart", { bg: C.white, size: 2, post: 1 }), -24.5, null, -5, az));
  const heights = SETS[0].slice();
  paint(crowd, 0, C.coral);
  crowd.x[0] = -21.5;
  crowd.z[0] = 13.4;
  crowd.y[0] = 1.4;
  crowd.s[0] = 3;
  crowd.r[0] = 0.6;
  for (let i = 0; i < bars; i++)
    for (let q = 0; q < per; q++) {
      const k = 1 + i * per + q,
        cx = q % 12,
        cz = Math.floor(q / 12);
      crowd.x[k] = cols[i].position.x + (cx - 5.5) * 0.48 + (r() - 0.5) * 0.12;
      crowd.z[k] = cols[i].position.z + (cz - 5) * 0.52 + (r() - 0.5) * 0.12;
      paint(crowd, k, [C.navy, C.white, C.leaf, C.tomato, C.cobalt][i]);
    }
  const T0 = 1 + bars * per;
  for (let q = 0; q < table; q++) {
    const k = T0 + q;
    crowd.x[k] = 14.4 + (q % 20) * 0.7;
    crowd.z[k] = 1.4 + Math.floor(q / 20) * 0.86;
    paint(crowd, k, C.white);
  }
  const R0 = T0 + table;
  for (let q = 0; q < runners; q++) paint(crowd, R0 + q, q % 2 ? C.white : C.butter);
  let set = 0,
    asked = -20,
    time = 0,
    shown = 0;
  const ASK = 5.4;
  return {
    crowd,
    cam: { at: [-0.5, 3.4, 1], az, el: 0.68, w: 60, h: 45 },
    rogue: { reach: 34, z: 26 },
    update({ t, dt }) {
      time = t;
      const a = t - asked;
      if (a > 8.5) {
        asked = t;
        set = (set + 1) % SETS.length;
        shown = 0;
      }
      if (a > 2.7) shown = 1;
      cols.forEach((b, i) => {
        const want = shown ? SETS[set][i] : 1.2;
        heights[i] = damp(heights[i], want, shown ? 4.2 - i * 0.4 : 6, dt);
        b.position.y = heights[i] - 8.5;
        for (let q = 0; q < per; q++) {
          const k = 1 + i * per + q;
          crowd.y[k] = heights[i];
          crowd.arm[k] = shown && a > 3.4 && a < 4.6 ? 1 : 0;
        }
      });
      dots.forEach(
        (d, i) => (d.position.y = 1.42 + Math.max(0, Math.sin(t * 6 - i * 0.9)) * (a < 2.6 ? 0.9 : 0.1)),
      );
      crowd.arm[0] = a < 1.2 ? 1 : 0;
      const row = Math.floor(((a - 1.2) / 1.5) * 12);
      for (let q = 0; q < table; q++) {
        const on = a > 1.2 && a < 3 && Math.floor(q / 20) === row;
        crowd.arm[T0 + q] = on ? 1 : 0;
        crowd.item[T0 + q] = on || (a > 2.4 && a < 5 && q % 5 === set) ? ITEM.sheet : 0;
      }
      for (let q = 0; q < runners; q++) {
        const k = R0 + q,
          s = ((((q / runners) * walk.length + t * 4.2) % walk.length) + walk.length) % walk.length,
          p = walk.at(s, q % 2 ? 0.6 : -0.6);
        if (Math.abs(p.x - crowd.x[k]) + Math.abs(p.z - crowd.z[k]) > 12) crowd.jump[k] = 1;
        crowd.x[k] = p.x;
        crowd.z[k] = p.z;
        crowd.r[k] = p.r;
        crowd.item[k] = q % 3 ? 0 : ITEM.sheet;
        crowd.s[k] = Math.min(1, s, walk.length - s);
      }
    },
    act() {
      if (time - asked > ASK - 2) {
        asked = time;
        set = (set + 1) % SETS.length;
        shown = 0;
      }
      return "Asked. The answer comes back as a chart.";
    },
    who: (k) =>
      k === 0
        ? "The customer who asked."
        : k < T0
          ? "Part of one bar in the answer."
          : k < R0
            ? "A row of trade data in BigQuery."
            : "A step of the workflow, on its way.",
  };
};
