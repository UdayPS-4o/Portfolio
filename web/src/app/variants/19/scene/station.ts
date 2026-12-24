import * as THREE from "three";
import type { Build, V3 } from "./lib";
import { mist, paint } from "./lib";

/** x, y, z and 1 when the walker steps over a seam: two far edges that only meet on screen. */
export type P = [number, number, number, 1?];
/** A name in the scene. `step`: lights up while that step runs. `only`: hidden the rest of the time. `below`: hangs under its thing. */
export type Label = {
  text: string;
  at: V3;
  step?: number;
  only?: boolean;
  on?: THREE.Object3D;
  below?: boolean;
};

/** One floor of the world. Its part of the system runs once per call, from k = 0 to k = 1, and rests at 1. */
export type Station = {
  g: THREE.Group;
  /** where the cloaked walker goes while the page scrolls past */
  path: P[];
  /** seconds one run takes, and the moment (0 to 1) at which each step begins */
  dur: number;
  marks: number[];
  play: (k: number, t: number, run: number) => void;
  /** drag this to move the run along by hand; the handle sits at `grip` */
  part?: THREE.Object3D;
  grip?: { on: THREE.Object3D; at: V3 };
  labels: Label[];
  /** the eye: turned around the floor, and how high it stands (radians). Left out: the true isometric view */
  az?: number;
  el?: number;
  /** a tap on something of its own. True when it was used */
  tap?: (hit: THREE.Object3D) => boolean;
};
export type Pal = { a: string; b: string; c: string; top: string; bot: string };
/** font: the display face, for carving. text: the plain face, for names that must be read small. */
export type Ctx = { mat: THREE.Material; sea: THREE.Material; font: string; text: string };

export const INK = "#3b2b56",
  CREAM = "#fff4dd",
  GOLD = "#f3bd45",
  ROSE = "#e0637a",
  CORAL = "#f08a6c",
  WATER = "#4fa3d8";

export const group = (...o: THREE.Object3D[]) => {
  const g = new THREE.Group();
  if (o.length) g.add(...o);
  return g;
};
/** Turned so that a face along +z looks straight at the eye. */
export const toEye = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number) => {
  o.position.set(x, y, z);
  o.rotation.y = Math.PI / 4;
  return o;
};
/** A strip of running water, flat on the x/y plane. */
export const water = (list: { t: THREE.Texture; v: number }[], w: number, l: number, v = 0.55) => {
  const t = paint(64, 128, (g) => {
    g.fillStyle = WATER;
    g.fillRect(0, 0, 64, 128);
    g.fillStyle = "#b5e2f6";
    for (const [x, y, h] of [
      [8, 10, 30],
      [30, 50, 38],
      [50, 84, 34],
      [18, 92, 20],
    ])
      g.fillRect(x, y, 4, h);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, l / 2.4);
  list.push({ t, v });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), mist(new THREE.MeshLambertMaterial({ map: t })));
  m.receiveShadow = true;
  return m;
};
/** Short waves scattered over a ring of sea. */
export const waves = (b: Build, r: () => number, from: number, to: number, y: number, c: string, n = 40) => {
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2,
      d = from + r() * (to - from);
    b.box(Math.cos(a) * d, y, Math.sin(a) * d, 0.5 + r() * 0.8, 0.03, 0.09, c);
  }
};
