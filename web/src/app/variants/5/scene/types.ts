import type * as THREE from "three";
import type { createSound } from "../../_shared/kit";
import type { Fonts, Mats } from "./build";
export type Hot = {
  o: THREE.Object3D;
  label: string;
  click?: (h: THREE.Intersection) => void;
  drag?: (dx: number, dy: number, dt: number) => void;
  drop?: () => void;
  hover?: (on: boolean, h?: THREE.Intersection) => void;
  /** Live state, read by canvas.probe for tests. */ s?: () => number;
};
export type Ptr = { x: number; y: number; vx: number; vy: number; active: boolean };
export type Ctx = {
  m: Mats;
  f: Fonts;
  snd: ReturnType<typeof createSound>;
  emit: (type: string, v?: unknown) => void;
  reduced: boolean;
};
export type Zone = {
  g: THREE.Group;
  a: number;
  b: number;
  hots: Hot[];
  tick: (dt: number, t: number, p: number, cam: THREE.PerspectiveCamera, ptr: Ptr) => void;
  api?: Record<string, (v?: number) => void>;
};
