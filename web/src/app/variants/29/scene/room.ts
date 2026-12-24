/* What every room has in common: a tray that slides out of the house, and a small play that can be run again. */
import * as THREE from "three";
import { smooth, span } from "../../_shared/kit";
import { Parts, type Kit } from "./kit";
import { ROOM, SLAB } from "./plan";

export type Room = {
  group: THREE.Group;
  /** length of one run, in seconds */ length: number;
  /** when each step of the work begins, in seconds; the card follows along */ marks: number[];
  /** puts everything where it belongs at second `s` of run number `n` (1, 2, 3 …); `t` is the time for idle motion */
  pose: (s: number, n: number, t: number) => void;
  /** something to pick up and put down: at the nearest spot, run `n` goes on from second `s` */
  grab?: { mesh: THREE.Object3D; lift: number; s: number; spots: { x: number; z: number }[] };
  /** told when the window becomes an upright phone, or stops being one */ narrow?: (yes: boolean) => void;
  /** sounds on the way: second and pitch */ notes?: [number, number][];
};

const WHITE = "#fffaf0";

export type TrayLook = {
  wall: string;
  floor: string;
  core: string;
  side?: "left" | "right" | "both" | "none";
  name: string;
  back?: boolean;
  low?: number;
};
/** Floor with the room's name on its cut edge, back wall and the side wall on the far side. */
export function tray(kit: Kit, look: TrayLook) {
  const group = new THREE.Group(),
    p = new Parts(),
    { w, d, h } = ROOM,
    t = 0.45;
  // the cut edge: white skin, coloured core
  p.slab(w, 0.16, d, 0, -0.16, 0, look.floor)
    .slab(w, SLAB - 0.32, d - 0.1, 0, -SLAB + 0.16, 0, look.core)
    .slab(w, 0.16, d, 0, -SLAB, 0, WHITE);
  const wall = (x: number, z: number, ww: number, dd: number, hh: number) => {
    p.slab(ww, hh, dd, x, 0, z, look.wall);
    p.slab(ww + 0.02, 0.14, dd + 0.02, x, hh, z, WHITE);
  };
  if (look.back !== false) wall(0, -d / 2 + t / 2, w, t, h - 0.2);
  const side = (sx: number, hh: number) => {
    wall((sx * (w - t)) / 2, t / 2 - 0.05, t, d - t - 0.1, hh);
    p.slab(t, hh, 0.12, (sx * (w - t)) / 2, 0, d / 2 - 0.05, WHITE).slab(
      t * 0.45,
      hh - 0.12,
      0.05,
      (sx * (w - t)) / 2,
      0,
      d / 2 + 0.03,
      look.core,
    );
  };
  const s = look.side ?? "both";
  if (s !== "none") {
    side(-1, s === "right" ? (look.low ?? 0.7) : h - 0.2);
    side(1, s === "left" ? (look.low ?? 0.7) : h - 0.2);
  }
  // skirting
  if (look.back !== false) p.slab(w - 0.9, 0.3, 0.1, 0, 0, -d / 2 + t + 0.04, WHITE);
  const name = kit.letters(
    look.name,
    0.58,
    0.14,
    kit.solid(look.core === "#f2b92c" ? "#22302b" : "#ffffff", { roughness: 0.4 }),
    1.03,
  );
  name.group.position.set(-w / 2 + 0.4 + name.width / 2, -SLAB + 0.27, d / 2 - 0.05);
  group.add(name.group);
  return { group, p };
}

/** eased 0..1 between two seconds */
export const ease = (s: number, a: number, b: number) => smooth(span(s, a, b));
/** quick overshoot, for things that pop up */
export const pop = (s: number, a: number, b = a + 0.45) => {
  const x = span(s, a, b);
  return x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
};

export type Way = [number, number, number, number, number?][];
/** Moves `o` along points [second, x, y, z, hop]: it eases from one to the next, jumping `hop` high on the way there. */
export function travel(o: THREE.Object3D, way: Way, s: number) {
  if (s <= way[0][0]) return void o.position.set(way[0][1], way[0][2], way[0][3]);
  for (let i = 1; i < way.length; i++) {
    const a = way[i - 1],
      b = way[i];
    if (s > b[0]) continue;
    const k = ease(s, a[0], b[0]);
    o.position.set(
      a[1] + (b[1] - a[1]) * k,
      a[2] + (b[2] - a[2]) * k + Math.sin(Math.PI * k) * (b[4] ?? 0),
      a[3] + (b[3] - a[3]) * k,
    );
    return;
  }
  const z = way[way.length - 1];
  o.position.set(z[1], z[2], z[3]);
}

export const place = <T extends THREE.Object3D>(
  o: T,
  x: number,
  y: number,
  z: number,
  turn: { rx?: number; ry?: number; rz?: number } = {},
) => {
  o.position.set(x, y, z);
  o.rotation.set(turn.rx ?? 0, turn.ry ?? 0, turn.rz ?? 0);
  return o;
};
/** one person as an object of its own, so that they can walk */
export const person = (kit: Kit, look: Parameters<Parts["person"]>[3]) =>
  new Parts().person(0, 0, 0, look).mesh(kit.paint);
/** a small walking bob while `moving` */
export const bob = (o: THREE.Object3D, y: number, t: number, moving: boolean) => {
  o.position.y = y + (moving ? Math.abs(Math.sin(t * 11)) * 0.12 : 0);
};
