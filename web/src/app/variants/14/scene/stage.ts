import * as THREE from "three";
import { clamp, smooth } from "../../_shared/kit";
import type { Kit } from "./kit3d";

/** Runs a system once, step by step. `u` counts from 0 to the number of steps and then rests at the end. */
export class Flow {
  u: number;
  private armed = true;
  private idle = 0;
  constructor(
    readonly steps: number,
    readonly seconds = 1,
    /** seconds of rest before it runs again by itself */ readonly pause = 14,
  ) {
    this.u = steps;
  }
  start() {
    this.u = 0;
    this.idle = 0;
  }
  /** Runs by itself once the scene has arrived, and again after a pause. `calm` is 0 for reduced motion. */
  tick(dt: number, on: number, calm: number) {
    if (on < 0.3) this.armed = true;
    else if (on > 0.96 && this.armed) {
      this.armed = false;
      if (calm) this.start();
    }
    if (this.u < this.steps) this.u = Math.min(this.steps, this.u + dt / this.seconds);
    else if (calm && on > 0.9 && (this.idle += dt) > this.pause) this.start();
  }
  /** Eased progress of step `k`, which may take longer than one step. */
  at(k: number, length = 1) {
    return smooth((this.u - k) / length);
  }
  get step() {
    return this.u >= this.steps ? -1 : Math.floor(this.u);
  }
  get running() {
    return this.u < this.steps;
  }
}

/** A quick push that springs back to zero: caps, vans, anything that gets hit. */
export class Spring {
  x = 0;
  v = 0;
  constructor(
    readonly k = 260,
    readonly c = 13,
  ) {}
  hit(v: number) {
    this.v += v;
  }
  tick(dt: number, rest = 0) {
    const n = dt > 0.034 ? 3 : 1; // a slow frame must not make it explode
    for (let i = 0; i < n; i++) {
      this.v += (rest - this.x) * this.k * (dt / n);
      this.v *= Math.exp((-this.c * dt) / n);
      this.x += (this.v * dt) / n;
    }
    return this.x;
  }
}

export const back = (t: number) => {
  const x = clamp(t) - 1;
  return 1 + 2.1 * x * x * x + 1.1 * x * x; // overshoots a little before it settles
};

export type Hit = { mesh: THREE.Object3D; press: () => void; hover?: (on: boolean) => void };
export type SceneDef = {
  /** the hole in the keyboard: a rectangle, or any shape inside it */
  foot: [number, number];
  inside?: (dx: number, dz: number) => boolean;
  /** how high the keys around it stand, and when they go down together */
  land?: (dx: number, dz: number, t: number) => number;
  frame: (dt: number, t: number, on: number, calm: number) => void;
  run: () => void;
  /** a second, numbered action, for example one of the four things he does */
  pick?: (n: number) => void;
  flow?: Flow;
};
export type Host = {
  click: (pitch?: number) => void;
  chime: (notes: number[], gap?: number) => void;
  whoosh: (up?: boolean) => void;
  say: (m: string) => void;
  go: (id: string) => void;
  wave: () => void;
  type: (ch: string) => void;
  picked: (n: number) => void;
};

/** The place where a scene is built. Its parts come up out of the keyboard one after another. */
export class Stage {
  readonly root = new THREE.Group();
  readonly hits: Hit[] = [];
  private parts: { g: THREE.Group; y: number; order: number }[] = [];
  private most = 1;
  constructor(
    readonly kit: Kit,
    readonly host: Host,
    /** the camera's direction here, so that signs can face it */ readonly yaw: number,
  ) {}
  part(x: number, y: number, z: number, order = 0) {
    const g = this.kit.group(this.root, x, y, z);
    this.parts.push({ g, y, order });
    this.most = Math.max(this.most, order);
    return g;
  }
  /** The floor of the scene, level with the tops of the keys around it. */
  deck(w: number, d: number, m: THREE.Material, h = 0.8, r = 0.3) {
    const g = this.part(0, -0.75, 0, 0);
    this.kit.mesh(this.kit.box(w, h, d, r), m, g, 0, h / 2 - 0.02, 0);
    return g;
  }
  touch(mesh: THREE.Object3D, press: () => void, hover?: (on: boolean) => void) {
    this.hits.push({ mesh, press, hover });
  }
  rise(on: number) {
    this.root.visible = on > 0.003;
    if (!this.root.visible) return;
    for (const p of this.parts) {
      const k = clamp(on * 1.7 - (p.order / this.most) * 0.7);
      p.g.visible = k > 0;
      p.g.position.y = p.y - (1 - back(k)) * 8;
    }
  }
}
