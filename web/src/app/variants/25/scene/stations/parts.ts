import * as THREE from "three";
import type { Kit } from "../kit";

/** Two rails on sleepers along x, centred on z = 0 of the returned group. */
export function rails(
  kit: Kit,
  parent: THREE.Object3D,
  length: number,
  x = 0,
  y = 0,
  z = 0,
  bed = "#c9c4b8",
) {
  const g = new THREE.Group();
  kit.place(parent, g, x, y, z);
  kit.box(g, length, 0.12, 2.9, kit.mat(bed, { rough: 0.9 }), 0, -0.02, 0, 0.02).castShadow = false;
  const n = Math.round(length / 0.9),
    s = kit.many(g, kit.round(0.3, 0.14, 2.3, 0.04), kit.mat("#8f8a80", { rough: 0.8 }), n);
  for (let i = 0; i < n; i++) s.set(i, -length / 2 + (i + 0.5) * (length / n), 0.14, 0);
  s.done();
  for (const dz of [-0.72, 0.72]) kit.box(g, length, 0.16, 0.13, kit.steel(), 0, 0.2, dz, 0.03);
  return g;
}

/** The time in a city as digits. The formatter is made once, because making one is slow. */
export function cityClock(zone: string) {
  const format = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone });
  return () => format.format(new Date());
}

/** Eased 0..1 inside a time window. */
export const ease = (t: number, from: number, to: number) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return x * x * (3 - 2 * x);
};
/** Overshoots a little, for things that pop up. */
export const pop = (t: number, from: number, to: number) => {
  const x = Math.min(1, Math.max(0, (t - from) / (to - from))) - 1;
  return x * x * (2.7 * x + 1.7) + 1;
};

/** Runs a scene's story: `play` starts it, it replays by itself after `rest` seconds of quiet. */
export function story(length: number, rest: number, reduced: boolean, onStart?: () => void) {
  const s = {
    /** seconds into the story, or -1 before the first run */ t: reduced ? length : -1,
    wait: 1.1,
    play() {
      s.t = 0;
      onStart?.();
    },
    update(dt: number) {
      if (s.t >= 0 && s.t < length) {
        s.t = Math.min(length, s.t + dt);
        if (s.t >= length) s.wait = rest;
      } else if (!reduced) {
        s.wait -= dt;
        if (s.wait <= 0) s.play();
      }
      return s.t;
    },
  };
  return s;
}
