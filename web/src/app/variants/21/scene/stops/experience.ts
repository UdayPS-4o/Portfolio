import { rng } from "../../../_shared/kit";
import { C, type Build } from "../kit";
import { fillShapes, fromSpots, letters, stamp, type Spot } from "../shapes";

/** The chapter's name, standing on cobalt. Its letters run apart and find their places again. */
export const experience: Build = (kit, root) => {
  const word = letters("EXPERIENCE", 88, kit.portrait ? 3.1 : 1.75),
    spots: Spot[] = [],
    r = rng(9);
  word.forEach((l, i) => {
    for (const p of stamp(l.w + 1, l.h + 1, (g) => fillShapes(g, l.shapes), {
      gap: kit.portrait ? 0.68 : 0.62,
      seed: i,
    }))
      spots.push({ x: p.x + l.x, z: p.z, c: r() < 0.16 ? C.butter : r() < 0.1 ? C.coral : C.white });
  });
  const home = fromSpots(spots),
    crowd = fromSpots(spots),
    away = spots.map(() => ({ a: r() * 6.283, d: 8 + r() * 16 }));
  const deep = word[0].h / 2;
  crowd.s.fill(kit.portrait ? 1.35 : 1.12);
  // three broad steps of paint under the word, one for each company
  [0, 1, 2].forEach((i) =>
    root.add(
      kit.flat(kit.rrect(140, 2.2, 1.1, 0, -deep - 4 - i * 3.6), ["#4c6dff", "#3d5ef6", "#3354ee"][i]),
    ),
  );
  let time = 0,
    open = -9;
  return {
    crowd,
    cam: {
      at: [0, 0, kit.portrait ? 0 : 1.5],
      az: -0.14,
      el: 0.92,
      w: kit.portrait ? 98 : 94,
      h: deep * 2 * 0.8 + 9,
    },
    rogue: { reach: 52, z: deep + 6 },
    update({ t }) {
      time = t;
      const apart = t - open < 1.5;
      for (let k = 0; k < crowd.n; k++) {
        const beat = Math.sin(t * 1.4 - home.x[k] * 0.09) > 0.93;
        crowd.arm[k] = beat && !apart ? 1 : 0;
        crowd.x[k] = home.x[k] + (apart ? Math.cos(away[k].a) * away[k].d : 0);
        crowd.z[k] = home.z[k] + (apart ? Math.sin(away[k].a) * away[k].d * 0.7 : 0);
      }
    },
    act() {
      open = time;
    },
    who: () => "Holding up the word Experience.",
  };
};
