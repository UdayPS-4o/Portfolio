import type * as THREE from "three";
import type { createSound } from "../../_shared/kit";
import type { Kit } from "./kit";
import type { WallWord } from "./stage";

/** Where the camera rests: the point it looks at, its direction, and the box that must fit into the free space. */
export type Pose = {
  at: [number, number, number];
  az: number;
  el: number;
  w: number;
  h: number;
  /** upright phones */ phone?: {
    at?: [number, number, number];
    w?: number;
    h?: number;
    az?: number;
    el?: number;
  };
};
export type Sound = ReturnType<typeof createSound>;
export type Ctx = { kit: Kit; sound: Sound; step: (n: number) => void };
/** One working miniature. `act` runs the system once, `step` tells the card which line of "How it works" is running. */
export type StageSet = {
  group: THREE.Group;
  pose: Pose;
  /** 0 = still folded in the pack, 1 = open */ unfold: (k: number) => void;
  update: (dt: number, t: number) => void;
  act: (which?: number) => void;
  word?: WallWord;
};
