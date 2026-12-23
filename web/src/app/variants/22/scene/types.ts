import type * as THREE from "three";
import type { Kit, XYZ } from "./lib";
import type { Arm } from "./arm";
import type { createSound } from "../../_shared/kit";

/** One move of the robot. Positions are in the bay's own space. */
export type Move = {
  /** where the fingertips go; left out = stay */ p?: XYZ;
  /** seconds */ d?: number;
  /** height of the arc in between */ arc?: number;
  /** grip once there: 0 open, 1 closed */ g?: number;
  /** tilt of the hand: forward/back, left/right, roll */ r?: XYZ;
  /** where the carriage stands */ b?: number;
  /** wait after arriving */ w?: number;
  /** runs on arrival */ on?: () => void;
  /** step of the system this shows */ f?: number;
};

export type View = { at: XYZ; az: number; el: number; w: number; h: number };
export type Bay = {
  g: THREE.Group;
  view: View;
  phone?: Partial<View>;
  /** idle place of the hand and of the carriage */ rest: XYZ;
  base: number;
  /** seconds of calm before it works again by itself; 0 = never */ loop: number;
  play(): Move[];
  tap?(id: string): Move[] | void;
  /** the visitor takes hold of an object: put everything where that makes sense */ grab?(id: string): void;
  /** a dragged object was let go */ drop?(id: string, at: THREE.Vector3): Move[] | void;
  reset?(): void;
  tick?(t: number, dt: number): void;
};

export type Ctx = {
  k: Kit;
  arm: Arm;
  reduced: boolean;
  sound: ReturnType<typeof createSound>;
  /** hang an object on the hand, or let go with null */ hold(o: THREE.Object3D | null, off?: XYZ): void;
  move(o: THREE.Object3D, to: XYZ, dur?: number, arc?: number, done?: () => void): void;
  tween(dur: number, fn: (v: number) => void, delay?: number, done?: () => void): void;
  pop(o: THREE.Object3D, delay?: number, size?: number): void;
  pick(o: THREE.Object3D, id: string, drag?: boolean): void;
  flow(i: number): void;
  say(s: string): void;
  thump(power: number): void;
  go(id: string): void;
  /** clicks and knocks */ sfx(kind: "grab" | "place" | "ok" | "whoosh"): void;
};
export type MakeBay = (c: Ctx) => Bay;
