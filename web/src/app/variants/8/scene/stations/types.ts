import type * as THREE from "three";
import type { Kit, Tag } from "../lib";

export type Hit = { point: THREE.Vector3; object: THREE.Object3D };
export type Pick = {
  obj: THREE.Object3D;
  cursor?: string;
  down?: (h: Hit) => void;
  drag?: (dx: number, dy: number) => void;
  up?: (moved: boolean, cancelled?: boolean) => void;
  hover?: (h: Hit) => void;
};
export type Sfx = {
  knock: (f?: number, g?: number) => void;
  note: (i: number) => void;
  bell: () => void;
  tick: () => void;
  thud: () => void;
  pop: () => void;
};
export type Ctx = {
  kit: Kit;
  sfx: Sfx;
  /** a handful of coloured beads, thrown from a point in the world */ burst: (
    p: THREE.Vector3,
    n: number,
    power?: number,
  ) => void;
  /** tells the card which step of the work is running */ step: (k: number) => void;
  /** scrolls to the stop with this id */ visit: (id: string) => void;
  /** a short line at the top of the page */ say: (s: string) => void;
  /** the visitor asked for less motion */ calm: boolean;
};
/** `play` is what the button on the card does. `probe` reports the state of the moving parts to the tests. */
export type Station = {
  g: THREE.Group;
  picks: Pick[];
  play: () => void;
  probe?: () => number[];
  /** q: how far the big marble has come through this stop, 0..1. Rests at 0.5. */
  update: (q: number, dt: number, t: number, live: boolean) => void;
};
export const lightTags = (tags: (Tag | null)[], step: number, dt: number) =>
  tags.forEach((x, k) => {
    x?.set(k === step);
    x?.step(dt);
  });
