import type * as THREE from "three";
import type { createSound } from "../../_shared/kit";
import type { Kit, Label, V3 } from "./kit";

/** What the camera must show at a stop: the middle, the angle and the size to fit into the free part of the window. */
export type View = {
  at: V3;
  az: number;
  el: number;
  w: number;
  h: number;
  phone?: Partial<Omit<View, "phone">>;
};

export type Frame = {
  dt: number;
  time: number;
  /** seconds since the scene was last run */
  u: number;
  /** pointer, -1..1 */
  px: number;
  py: number;
  reduced: boolean;
};
export type Hit = {
  mesh: THREE.Object3D;
  tap?: (hit: THREE.Intersection) => void;
  /** follows the finger in the plane that faces the camera */
  drag?: { start?: () => void; move: (p: THREE.Vector3, v: THREE.Vector3) => void; end: () => void };
  hover?: (on: boolean) => void;
};
export type Station = {
  group: THREE.Group;
  view: View;
  /** second at which each step of the work begins */
  steps: number[];
  /** length of one run; the scene then rests and runs again */
  dur: number;
  rest?: number;
  /** ends the way it begins, so it starts over without running backwards */
  loops?: boolean;
  labels: Label[];
  /** labels that only appear once their step has begun */
  late?: number[];
  /** the card says the same on a phone, where the labels would not fit */
  wideLabels?: boolean;
  update: (f: Frame) => void;
  hits: Hit[];
  /** called when the visitor asks for a run, with the option chosen on the card */
  run?: (choice?: number) => void;
  /** a link on the card is pointed at */
  point?: (item: number) => void;
};
export type Ctx = {
  kit: Kit;
  sound: ReturnType<typeof createSound>;
  phone: boolean;
  reduced: boolean;
  /** start this stop's scene from the beginning */
  replay: () => void;
  go: (id: string) => void;
  say: (text: string) => void;
};
export type Build = (c: Ctx) => Station;
