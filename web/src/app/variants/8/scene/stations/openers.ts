import * as THREE from "three";
import { clamp, span } from "../../../_shared/kit";
import { Spring, V } from "../lib";
import type { Ctx, Pick, Station } from "./types";

/** Sets a word in solid letters on one line of the given width. Each letter gets a joint of its own. */
function word(
  kit: Ctx["kit"],
  text: string,
  width: number,
  depth: number,
  look: (k: number) => [THREE.Material, THREE.Material],
) {
  const made = [...text].map((ch, k) => ({ ...kit.letter(ch, 3, depth, ...look(k)), ch }));
  const gap = 0.26,
    total = made.reduce((a, m) => a + m.w, 0) + gap * (made.length - 1),
    k = width / total;
  let x = -total / 2;
  const list = made.map((m) => {
    const joint = new THREE.Group();
    joint.position.x = (x + m.w / 2) * k;
    x += m.w + gap;
    m.mesh.scale.setScalar(k);
    joint.add(m.mesh);
    return { joint, mesh: m.mesh, w: m.w * k };
  });
  return { list, k, tall: 3 * k };
}

/** EXPERIENCE stands on a long bench. The marble rolls past and the letters get up one after the other. */
export function experience({ kit, sfx, burst, calm }: Ctx): Station {
  const { mats, add, box } = kit,
    g = new THREE.Group(),
    picks: Pick[] = [];
  const cream = kit.paint("#fff6e2", 0.36),
    { list } = word(kit, "EXPERIENCE", 20.4, 1.15, (k) => [k % 3 === 1 ? mats.sun : cream, mats.birch]);
  const BASE = 2.1;
  add(box(22.4, 0.5, 3.6, mats.birch, 0.12), g, 0, BASE - 0.25, 0);
  add(box(21.6, BASE - 0.5, 2.8, mats.cobalt, 0.1), g, 0, (BASE - 0.5) / 2, 0);
  const letters = list.map((l) => {
    add(l.joint, g, l.joint.position.x, BASE, -0.45);
    l.mesh.position.z = 0.45;
    return { ...l, s: new Spring(calm ? 0 : -1.5, 0, 95, 9) };
  });
  letters.forEach((l, k) =>
    picks.push({
      obj: l.joint,
      cursor: "pointer",
      hover: () => l.s.kick(-1.6),
      down: () => knock(k),
    }),
  );
  let wave = -1,
    from = 0;
  const knock = (k = 0) => {
    wave = 0;
    from = k;
    sfx.thud();
  };
  return {
    g,
    picks,
    play: () => {
      knock(0);
      burst(g.localToWorld(V(-10, 4, 2)), 16, 0.8);
    },
    probe: () => letters.map((l) => l.s.x),
    update(q, dt) {
      if (wave >= 0) {
        const a = Math.floor(wave / 0.07);
        wave += dt;
        const b = Math.floor(wave / 0.07);
        for (let j = a + (a || wave > dt ? 1 : 0); j <= b; j++)
          for (const i of j ? [from + j, from - j] : [from])
            if (letters[i]) {
              letters[i].s.kick(-13);
              sfx.knock(260 + i * 34, 0.16);
            }
        if (b > letters.length) wave = -1;
      }
      letters.forEach((l, k) => {
        const f = k / (letters.length - 1),
          up = calm || (q > 0.06 + f * 0.3 && q < 0.68 + f * 0.26);
        if (up !== (l.s.target === 0)) sfx.knock(220 + k * 30, 0.14);
        l.s.target = up ? 0 : -1.5;
        const x = l.s.step(dt);
        l.joint.rotation.x = clamp(x, -1.52, 0.5);
      });
    },
  };
}

/** PROJECTS hangs from a beam in the next room. The marble rolls along the beam and sets the letters swinging. */
export function projects({ kit, sfx, burst, calm }: Ctx): Station {
  const { mats, add, box, cyl } = kit,
    g = new THREE.Group(),
    picks: Pick[] = [];
  const cream = kit.paint("#fff6e2", 0.36),
    { list, tall } = word(kit, "PROJECTS", 19.6, 1.2, (k) => [
      k % 3 === 2 ? mats.tomato : k % 3 === 1 ? mats.sun : cream,
      mats.birch,
    ]);
  const BEAM = 8.1,
    CORD = 1.5;
  add(box(24, 0.7, 1.9, mats.oak, 0.12), g, 0, BEAM, 0);
  for (const x of [-11.4, 11.4]) {
    add(box(0.8, BEAM, 0.8, mats.birch, 0.1), g, x, BEAM / 2, 0);
    add(box(1.8, 0.5, 4.4, mats.birch, 0.1), g, x, 0.25, 0);
  }
  const letters = list.map((l) => {
    add(l.joint, g, l.joint.position.x, BEAM - 0.35, 0);
    l.mesh.position.y = -CORD - tall * 0.93;
    for (const s of [-1, 1])
      add(cyl(0.05, 0.05, CORD + 0.5, mats.steel, 8), l.joint, s * l.w * 0.24, -(CORD + 0.5) / 2, 0);
    return { ...l, x: new Spring(0, 0, 14, 0.75), z: new Spring(0, 0, 22, 1.1) };
  });
  const push = (k: number, v: number) => {
    letters.forEach((l, j) => l.x.kick(v * Math.exp(-Math.abs(j - k) * 0.55) * (j === k ? 1 : 0.8)));
    sfx.note(k % 8);
  };
  letters.forEach((l, k) =>
    picks.push({
      obj: l.joint,
      cursor: "grab",
      down: () => push(k, 2.6),
      drag: (dx, dy) => {
        l.z.kick(dx * 0.03);
        l.x.kick(dy * 0.03);
      },
      hover: () => l.x.kick(0.7),
    }),
  );
  let wave = -1,
    last = -1;
  return {
    g,
    picks,
    play: () => {
      wave = 0;
      burst(g.localToWorld(V(-9, 7, 1)), 16, 0.8);
    },
    probe: () => letters.map((l) => l.x.x),
    update(q, dt, t, live) {
      if (wave >= 0) {
        const a = Math.floor(wave / 0.09);
        wave += dt;
        const b = Math.floor(wave / 0.09);
        for (let j = a + (a || wave > dt ? 1 : 0); j <= b; j++)
          if (letters[j]) {
            letters[j].x.kick(3.4);
            sfx.note(j);
          }
        if (b > 9) wave = -1;
      }
      // the marble overhead nudges the letter it is passing
      const k = Math.floor(span(q, 0.02, 0.98) * 8);
      if (live && !calm && k !== last && letters[k]) {
        letters[k].x.kick(1.5);
        letters[k].z.kick(k > last ? 0.5 : -0.5);
      }
      last = k;
      letters.forEach((l, j) => {
        l.joint.rotation.x =
          clamp(l.x.step(dt), -1.2, 1.2) + (calm ? 0 : Math.sin(t * 1.1 + j * 0.7) * 0.025);
        l.joint.rotation.z = clamp(l.z.step(dt), -0.5, 0.5) * 0.6;
      });
    },
  };
}
