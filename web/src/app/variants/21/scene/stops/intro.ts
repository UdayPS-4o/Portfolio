import { rng } from "../../../_shared/kit";
import { C, PEOPLE, type Build } from "../kit";
import { fillShapes, fromSpots, letters, stamp, type Spot } from "../shapes";
import { bump } from "./motion";

/** U, D, A, Y as four podiums, packed with people who send a wave along the name. */
export const intro: Build = (kit, root) => {
  const tall = kit.portrait ? 2.5 : 1.45,
    word = letters("UDAY", 50, tall),
    tops = [3.2, 5, 4, 6.2],
    sides = [C.white, C.cobalt, C.butter, C.leaf],
    shirts = [
      [C.cobalt, "#3f66ff", C.navy],
      [C.butter, "#ffd96b", C.white],
      [C.tomato, C.coral, C.ink],
      [C.white, C.pink, "#fff0a8"],
    ];
  const spots: Spot[] = [],
    r = rng(5);
  word.forEach((l, i) => {
    const m = kit.slab(l.shapes, tops[i], sides[i], 0.28);
    m.position.x = l.x;
    root.add(m);
    for (const p of stamp(l.w + 1, l.h + 1, (g) => fillShapes(g, l.shapes), { gap: 0.8, seed: i + 3 }))
      spots.push({ x: p.x + l.x, z: p.z, y: tops[i], c: shirts[i][Math.floor(r() * 3)] });
  });
  const onLetters = spots.length,
    deep = word[0].h / 2,
    walkers = 230,
    walk: { x: number; z: number; v: number }[] = [];
  for (let k = 0; k < walkers; k++) {
    const front = k % 3 > 0,
      w = {
        x: r() * 76 - 38,
        z: front ? deep + 2 + r() * 4.5 : -deep - 1.6 - r() * 2,
        v: 1.4 + r() * 1.3,
      };
    walk.push(w);
    spots.push({ x: w.x, z: w.z, c: PEOPLE[Math.floor(r() * PEOPLE.length)] });
  }
  const crowd = fromSpots(spots);
  let boost = -9,
    time = 0;
  return {
    crowd,
    cam: { at: [0, 2.4, 0.6], az: 0.12, el: 0.82, w: kit.portrait ? 60 : 56, h: deep * 2 * 0.73 + 8 },
    rogue: { reach: 34, z: deep + 7.6 },
    update({ t }) {
      time = t;
      const period = t - boost < 6 ? 1.7 : 4.6,
        head = (((t - Math.max(boost, 0)) % period) / period) * 74 - 32;
      for (let k = 0; k < onLetters; k++) {
        const w = bump((head - crowd.x[k] + crowd.z[k] * 0.2) / 7);
        crowd.arm[k] = w > 0.15 ? 1 : 0;
        const l = crowd.x[k];
        const base =
          l < word[0].x + word[0].w / 2 + 0.6
            ? 0
            : l < word[1].x + word[1].w / 2 + 0.6
              ? 1
              : l < word[2].x + word[2].w / 2 - 0.4
                ? 2
                : 3;
        crowd.y[k] = tops[base] + w * 0.75;
      }
      walk.forEach((w, i) => {
        const k = onLetters + i,
          x = ((((w.x + t * w.v + 38) % 76) + 76) % 76) - 38;
        if (x < crowd.x[k] - 20) crowd.jump[k] = 1;
        crowd.x[k] = x;
        crowd.r[k] = Math.PI / 2;
      });
    },
    act() {
      boost = time;
    },
    who: (k) => (k < onLetters ? "Standing in for one letter of Uday." : "On the way to Projects."),
  };
};
