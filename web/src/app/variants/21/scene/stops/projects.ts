import * as THREE from "three";
import { C, type Build } from "../kit";
import { fillShapes, fromSpots, letters, stamp, type Spot } from "../shapes";

/** The chapter's name as eight solid letters, carried in overhead. Press and they are tossed like a blanket. */
export const projects: Build = (kit, root) => {
  const word = letters("PROJECTS", 74, kit.portrait ? 2.5 : 1.7),
    colors = [C.cobalt, C.tomato, C.white, C.leaf, C.ink, C.coral, C.cobalt, C.white],
    spots: Spot[] = [],
    owner: number[] = [];
  const blocks = word.map((l, i) => {
    const g = new THREE.Group(),
      m = kit.slab(l.shapes, 1.7, colors[i], 0.32);
    g.add(m);
    g.position.set(l.x, 1.36, 0);
    root.add(g);
    stamp(
      l.w + 5,
      l.h + 5,
      (c) => {
        fillShapes(c, l.shapes);
        c.lineWidth = 2.1;
        c.stroke();
      },
      { gap: 1.02, seed: 60 + i },
    ).forEach((p) => {
      spots.push({
        x: p.x + l.x,
        z: p.z,
        c: [C.white, C.cream, C.pink, C.coral, C.sky][Math.floor(Math.abs(p.x * 7.7)) % 5],
      });
      owner.push(i);
    });
    return g;
  });
  const crowd = fromSpots(spots),
    home = Float32Array.from(crowd.x),
    deep = word[0].h / 2;
  crowd.arm.fill(1);
  let tossed = -9,
    time = 0;
  return {
    crowd,
    cam: { at: [0, 1.5, 0.6], az: 0.2, el: 0.78, w: kit.portrait ? 91 : 82, h: deep * 2 * 0.72 + 11 },
    rogue: { reach: 46, z: deep + 6 },
    update({ t }) {
      time = t;
      const drift = Math.sin(t * 0.55) * 2.2;
      blocks.forEach((b, i) => {
        const a = t - tossed - i * 0.11,
          up = a > 0 && a < 1.25 ? 4 * (a / 1.25) * (1 - a / 1.25) : 0,
          land = a > 1.25 && a < 1.7 ? -Math.sin(((a - 1.25) / 0.45) * Math.PI) * 0.3 : 0;
        b.position.x = word[i].x + drift + Math.sin(t * 0.8 + i) * 0.2;
        b.position.y = 1.36 + Math.abs(Math.sin(t * 3.4 + i * 0.7)) * 0.16 + up * 7.5 + land;
        b.rotation.set(
          up ? (a / 1.25) * -Math.PI * 2 : Math.sin(t * 1.7 + i) * 0.035,
          0,
          Math.sin(t * 2.1 + i * 2) * 0.03,
        );
      });
      for (let k = 0; k < crowd.n; k++) crowd.x[k] = home[k] + drift + Math.sin(t * 0.8 + owner[k]) * 0.2;
    },
    act() {
      if (time - tossed > 2.2) tossed = time;
    },
    who: (k) => `Carrying the letter ${"PROJECTS"[owner[k]]}.`,
  };
};
