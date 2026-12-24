/* The two chapter openings. Experience: the word in front of the three companies. Projects: a folding screen of letters. */
import * as THREE from "three";
import { ROLES } from "../../../_shared/content";
import { C } from "../look";
import { damp, ease, type Builder } from "../set";

export const experienceGate: Builder = (k) => {
  const { slab, text, word } = k.look;
  k.floor(30, 15, "#ffd45c", -2);
  const colors = [C.sky, C.white, C.ink];
  ROLES.forEach((r, i) => {
    const w = 8.4,
      h = 6.9 + i * 1.7;
    const g = k.layer(
      r.company,
      [-8.7 + i * 8.7, h / 2 + 0.15, -2.6 - i * 2.4],
      [i === 0 ? -14 : 14, i === 1 ? 14 : 0, 0],
      -1.6,
    );
    const m = k.put(
      g,
      slab(w, h, {
        color: colors[i],
        d: 0.7,
        r: 0.4,
        ppu: 60,
        paint: (p) => {
          text(p, r.company, 44, 150, 146, i === 2 ? C.white : C.ink, 850);
          text(p, `${r.start} – ${r.end}`, 50, 236, 48, i === 2 ? "#c4c4de" : C.ink, 600);
        },
      }),
    );
    k.hit(m, () => k.go(r.id));
  });
  const front = k.layer("Experience", [0, 0.16, 1.6], [0, 0, 0], 1);
  const letters = word("EXPERIENCE", 3.5, 1.15, C.tomato, 0.035);
  const slots = letters.map((m) => m.position.x);
  letters.forEach((m) => {
    k.put(front, m, m.position.x, 0, 0);
    k.hit(m);
  });
  const lift = letters.map(() => 0);
  return {
    cam: { at: [0.7, 4.6, 0], az: 0.12, el: 0.11, w: 33.5, h: 10.6 },
    tall: { at: [0, 5, 0], az: 0.14, el: 0.12, w: 33, h: 13 },
    update(dt, t, on, p) {
      const gone = Math.abs(k.layers[0].obj.position.x - k.layers[0].base.x) / 14;
      letters.forEach((m, i) => {
        const near = Math.max(0, 1 - Math.abs((p.x || Math.sin(t * 0.7)) * 12 - slots[i]) / 3.4);
        lift[i] = damp(lift[i], on && !k.reduced ? near : 0, 7, dt);
        m.position.set(slots[i] + (i < 5 ? -1 : 1) * gone * 13, lift[i] * 0.7, lift[i] * 0.6);
      });
    },
    probe: () => lift,
  };
};

export const projectsGate: Builder = (k) => {
  const { slab, word } = k.look;
  k.floor(29, 11, "#4a80ff");
  const N = 8,
    w = 3.15,
    h = 7.6,
    inkOn: Record<string, string> = {
      [C.white]: C.tomato,
      [C.ink]: C.sun,
      [C.sun]: C.ink,
      [C.tomato]: C.white,
      [C.sky]: C.ink,
    };
  const colors = [C.white, C.tomato, C.ink, C.sky, C.sun, C.white, C.tomato, C.ink];
  const row = k.layer("Folding screen", [0, h / 2 + 0.2, 0], [0, 0, 0], 0);
  const panels = [..."PROJECTS"].map((ch, i) => {
    const g = new THREE.Group();
    row.add(g);
    g.add(slab(w, h, { color: colors[i], d: 0.42, r: 0.24 }));
    const [m] = word(ch, 3.2, 0.75, inkOn[colors[i]]);
    m.position.set(0, -1.6, 0.55);
    g.add(m);
    k.hit(g, () => {
      kick = i;
      since = 0;
    });
    return g;
  });
  let kick = -1,
    since = 9,
    fold = 0.42;
  const folds = panels.map(() => 0.42);
  return {
    cam: { at: [0, 4, 0], az: -0.12, el: 0.1, w: 24, h: 9.3 },
    tall: { at: [0, 4, 0], az: 0.2, el: 0.12, w: 25, h: 10 },
    update(dt, t, on) {
      since += dt;
      // walking up to the screen folds it open in the middle
      const step = k.group.userData.gone ?? 0;
      fold = damp(fold, on ? 0.4 + (k.reduced ? 0 : 0.05 * Math.sin(t * 1.1)) : 0.4 + step, 8, dt);
      let x = 0;
      panels.forEach((g, i) => {
        const wave =
          kick < 0 ? 0 : 0.55 * Math.exp(-since * 1.6) * Math.sin(since * 7 - Math.abs(i - kick) * 0.9);
        folds[i] = fold + (since > Math.abs(i - kick) * 0.09 ? wave : 0);
        x += Math.cos(folds[i]) * w;
      });
      let at = -x / 2;
      panels.forEach((g, i) => {
        const half = (Math.cos(folds[i]) * w) / 2;
        at += half;
        g.position.set(at, 0, 0);
        g.rotation.y = (i % 2 ? 1 : -1) * folds[i];
        at += half;
      });
      const e = ease(step, 0, 1);
      panels.forEach((g, i) => (g.position.x += (i < N / 2 ? -1 : 1) * e * 13));
    },
    probe: () => folds,
  };
};
