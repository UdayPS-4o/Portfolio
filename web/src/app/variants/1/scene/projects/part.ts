import type * as THREE from "three";
import type { Pose } from "../kit3d";

/** One district of the circuit board: a project that acts out its own system. */
export type Part = {
  pose: Pose;
  hits(): THREE.Object3D[];
  act(step: number): void;
  update(dt: number, t: number, here: boolean): void;
};
