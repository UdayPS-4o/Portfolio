/* The two chapter openings. EXPERIENCE is a wall in the yard: ten lettered containers on three named ones.
   PROJECTS is a ship at sea with the word on its hull and the five projects on deck. */
import * as THREE from "three";
import { damp } from "../../../_shared/kit";
import { chapter } from "../../../_shared/story";
import { C, ease, spring, type Part } from "../kit";
import type { Build } from "../types";
import { hull } from "./intro";

export const buildExperience: Build = ({ kit, go }) => {
  const group = new THREE.Group();
  const items = chapter("experience").items,
    cols = [C.pink, C.teal, C.cobalt];
  const L = 8.3,
    push = [0, 0, 0];
  let pointed = -1;
  const base = items.map((it, i) => {
    const g = kit.named(it.label.toUpperCase(), { L, H: 3, W: 5, col: cols[i] }, { pad: 0.72 }, [
      (i - 1) * (L + 0.08),
      0.02,
      0,
    ]);
    group.add(g);
    return g;
  });
  // ten door ends side by side spell the word
  const word = [..."EXPERIENCE"],
    w = 2.5,
    tones = [C.yellow, C.white, C.red, C.yellow, C.cobalt, C.white, C.yellow, C.orange, C.white, C.red];
  const body = new Map<string, THREE.BufferGeometry>();
  const letters = word.map((ch, i) => {
    const col = tones[i];
    if (!body.has(col))
      body.set(
        col,
        kit.bake([
          ...kit.containerParts({ L: w - 0.03, H: 3.9, W: 5, col, open: "f" }),
          { box: [w - 0.3, 3.5, 0.1], at: [0, 1.95, 2.4], col, r: 0.02 },
          { cyl: [0.04, 0.04, 3.4], at: [-w / 2 + 0.24, 1.95, 2.5], col: "#d9dee2" },
          { cyl: [0.04, 0.04, 3.4], at: [w / 2 - 0.24, 1.95, 2.5], col: "#d9dee2" },
        ]),
      );
    const g = new THREE.Group(),
      m = new THREE.Mesh(body.get(col), kit.steel);
    m.castShadow = m.receiveShadow = true;
    const t = kit.letters(ch, w - 0.5, 3.4, {
      folds: false,
      col: col === C.yellow || col === C.white ? C.navy : "#ffffff",
      pad: 0.98,
    });
    t.position.set(0, 1.95, 2.47);
    g.add(m, t);
    g.position.x = (i - 4.5) * w;
    group.add(g);
    return g;
  });
  // painted bay in front, with two people for scale
  group.add(
    kit.model([
      ...[-12.7, -4.2, 4.2, 12.7].map((x): Part => ({
        box: [0.2, 0.02, 7],
        at: [x, 0.012, 6.5],
        col: C.yellow,
        r: 0.005,
      })),
      ...[-8.4, 0, 8.4].flatMap((x): Part[] => [
        { box: [0.36, 0.02, 2.6], at: [x, 0.012, 6.6], col: "#ffffff", r: 0.005 },
        { box: [0.36, 0.02, 1.5], at: [x - 0.42, 0.012, 5.4], rot: [0, -0.75, 0], col: "#ffffff", r: 0.005 },
        { box: [0.36, 0.02, 1.5], at: [x + 0.42, 0.012, 5.4], rot: [0, 0.75, 0], col: "#ffffff", r: 0.005 },
      ]),
      ...kit.personParts(C.orange, [-4.2, 0, 4.3]),
      ...kit.personParts(C.yellow, [-3.4, 0, 4.7], "#8d5a3a"),
    ]),
  );
  return {
    group,
    view: {
      at: [0, 3.2, 1],
      az: 0.2,
      el: 0.12,
      w: 27.4,
      h: 10,
      phone: { az: 0.12, w: 26, h: 12, at: [0, 3.4, 1] },
    },
    steps: [],
    dur: 3.4,
    rest: Infinity,
    labels: [],
    point: (i) => (pointed = i),
    update({ dt, u, reduced }) {
      letters.forEach((g, i) => {
        const t0 = 0.05 + i * 0.13,
          e = reduced ? 1 : ease(u, t0, t0 + 0.55);
        g.position.y =
          3.06 +
          (1 - e) * 9 +
          (reduced
            ? 0
            : Math.max(0, Math.sin((u - t0 - 0.55) * 16)) *
              0.14 *
              Math.exp(-(u - t0 - 0.55) * 7) *
              (u > t0 + 0.55 ? 1 : 0));
        g.rotation.z = (1 - e) * (i % 2 ? 0.1 : -0.1);
      });
      base.forEach((g, i) => {
        push[i] = damp(push[i], pointed === i ? 1 : 0, 9, dt);
        g.position.z = push[i] * 2;
      });
    },
    hits: base.map((mesh, i) => ({
      mesh,
      tap: () => go(items[i].id),
      hover: (on) => (pointed = on ? i : -1),
    })),
  };
};

export const buildProjects: Build = ({ kit, sound, go }) => {
  const group = new THREE.Group(),
    ship = new THREE.Group();
  group.add(ship);
  const items = chapter("projects").items;
  const LEN = 31;
  ship.add(
    kit.model([
      { geo: hull(LEN, 5.2, 8), at: [0, -3.4, 0], col: C.red },
      { geo: hull(LEN + 0.2, 1, 8.12), at: [0, -3.4, 0], col: C.navy },
      { geo: hull(LEN + 0.25, 0.34, 8.3), at: [0, 1.6, 0], col: C.white },
      { box: [LEN - 6, 0.1, 6.6], at: [-2, 1.95, 0], col: "#c9a36b" },
      // bridge
      { box: [3.6, 4.2, 6], at: [-12.6, 3.9, 0], col: C.white, r: 0.2 },
      { box: [3, 2.2, 5], at: [-12.6, 7, 0], col: C.white, r: 0.2 },
      { box: [3.5, 0.3, 7.4], at: [-12.5, 8.2, 0], col: C.red, r: 0.08 },
      { box: [3.06, 0.8, 4.4], at: [-12.56, 7.3, 0], col: "#24506e" },
      { box: [2.4, 0.8, 5.06], at: [-12.5, 7.3, 0], col: "#24506e" },
      ...[-13.6, -12.6, -11.6].flatMap((x): Part[] =>
        [3.2, 4.7].map((y): Part => ({ box: [0.56, 0.56, 6.06], at: [x, y, 0], col: "#24506e" })),
      ),
      { box: [1.6, 2.8, 2], at: [-13.7, 9.6, 0], col: C.yellow, r: 0.2 },
      { box: [1.64, 0.6, 2.04], at: [-13.7, 10.2, 0], col: C.navy, r: 0.1 },
      { cyl: [0.06, 0.09, 3.4], at: [-11.6, 9.9, 0], col: C.navy },
      { cyl: [0.08, 0.12, 4.6], at: [13.6, 4.4, 0], col: C.white },
      // rail along the bow
      ...Array.from({ length: 7 }, (_, i): Part => ({
        box: [0.07, 0.9, 0.07],
        at: [9.4 + i * 0.8, 2.4, 3.6 - i * i * 0.075],
        col: C.white,
        r: 0.02,
      })),
    ]),
  );
  const name = kit.letters("PROJECTS", 21, 3.4, { folds: false, pad: 0.98 });
  name.position.set(-3.4, -0.35, 3.86);
  name.rotation.x = 0.16;
  (name.material as THREE.MeshStandardMaterial).color.setScalar(1.5); // the hull leans away from the sun
  ship.add(name);
  const cols = [C.green, C.white, C.pink, "#4b3fd6", C.yellow];
  const L = 4.35,
    lift = [0, 0, 0, 0, 0];
  let pointed = -1;
  const load = items.map((it, i) => {
    const light = cols[i] === C.white || cols[i] === C.yellow;
    const g = kit.named(
      it.label,
      { L, H: 2.7, W: 3, col: cols[i] },
      { col: light ? C.navy : "#ffffff", pad: 0.94, folds: false },
    );
    g.position.set(-8.4 + i * (L + 0.14), 2, 1.4);
    const back = kit.container({ L, H: 2.7, W: 3, col: cols[(i + 2) % 5] }, [0, 0, -3.1]);
    g.add(back);
    ship.add(g);
    return g;
  });
  const foam = new THREE.Mesh(
    new THREE.PlaneGeometry(LEN + 9, 13),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: kit.canvas(512, 160, (g, w, h) => {
        g.strokeStyle = "rgba(255,255,255,.95)";
        g.lineCap = "round";
        for (let i = 0; i < 46; i++) {
          const x = (i * 53) % w,
            side = i % 2 ? 1 : -1,
            y = h / 2 + side * (h * 0.24 + ((w - x) / w) * h * 0.2 * ((i % 5) / 5));
          g.lineWidth = 3 + (i % 4);
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(Math.min(w - 26, x + 20 + (i % 3) * 14), y - side * 3);
          g.stroke();
        }
      }),
    }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(-1, -2.1, 0);
  group.add(foam);
  const puffs = Array.from({ length: 5 }, () => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), kit.mat("#ffffff", 1));
    ship.add(m);
    return m;
  });
  return {
    group,
    view: { at: [0, 3.4, 0], az: -0.3, el: 0.07, w: 31.4, h: 15.8, phone: { w: 31.5, h: 14, az: -0.2 } },
    steps: [],
    dur: 4,
    rest: Infinity,
    labels: [],
    run: () => {
      sound.tone(98, { dur: 1.1, type: "sawtooth", gain: 0.16 });
      sound.tone(123, { dur: 1.1, type: "sawtooth", gain: 0.12 });
    },
    point: (i) => (pointed = i),
    update({ dt, u, time, reduced }) {
      ship.position.y = Math.sin(time * 0.8) * 0.16;
      ship.rotation.set(Math.sin(time * 0.6) * 0.012, 0, Math.sin(time * 0.8 + 1) * 0.012);
      load.forEach((g, i) => {
        const t0 = 0.1 + i * 0.36,
          e = reduced ? 1 : spring(u, t0, t0 + 0.9);
        lift[i] = damp(lift[i], pointed === i ? 1 : 0, 9, dt);
        g.position.y = 2 + (u < t0 && !reduced ? 13 : (1 - e) * 13) + lift[i] * 1.2;
        g.rotation.z = lift[i] * 0.03;
      });
      puffs.forEach((p, i) => {
        const t = (time * 0.35 + i / 5) % 1;
        p.position.set(-13.8 - t * 5, 11.4 + t * 2, 0);
        p.scale.setScalar(reduced ? 0 : Math.sin(t * Math.PI) * (0.5 + t));
      });
    },
    hits: load.map((mesh, i) => ({
      mesh,
      tap: () => go(items[i].id),
      hover: (on) => (pointed = on ? i : -1),
    })),
  };
};
