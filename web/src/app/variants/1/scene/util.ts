import * as THREE from "three";
import { rng } from "../../_shared/kit";

export type Ctx = {
  font: string;
  touch: boolean;
  reduced: boolean;
  sfx: { tick(): void; pop(): void; thud(): void; whoosh(): void; ping(f?: number): void };
  emit(type: "project" | "city" | "skill" | "link" | "phone", value: string): void;
};
/** One scale of the journey. Built lying in the XY plane with +Z towards the viewer; its centre is where the next world sits. */
export type World = {
  scene: THREE.Scene;
  dist: number;
  tilt: number; // radians, camera leaning back at rest
  yaw: number;
  update(dt: number, t: number, rel: number): void;
  hover?(ray: THREE.Raycaster): string | null;
  down?(ray: THREE.Raycaster): boolean;
  move?(ray: THREE.Raycaster, dx: number, dy: number): void;
  up?(moved: number): void;
  select?(id: string): void;
  /** Named things you can grab, in world space, with a number that changes when they react. The interaction tests aim with it. */
  probe?(): { id: string; p: THREE.Vector3; s: number }[];
  /** The card is below or beside this world and the whole picture is free, or (false) a desktop where the card covers the left. */
  layout?(free: boolean): void;
  tags?: { id: string; pos: THREE.Vector3; show: boolean }[];
};
export const canvas = (
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
export const std = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0, ...o });
export const mesh = (
  g: THREE.BufferGeometry,
  m: THREE.Material | THREE.Material[],
  x = 0,
  y = 0,
  z = 0,
  shadow = true,
) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.castShadow = shadow;
  o.receiveShadow = true;
  return o;
};
export const lights = (
  s: THREE.Scene,
  o: {
    sky: string;
    ground: string;
    hemi: number;
    sun: string;
    power: number;
    pos: [number, number, number];
    shadow?: number;
    soft?: number;
  },
) => {
  const h = new THREE.HemisphereLight(o.sky, o.ground, o.hemi);
  h.position.set(0, 0, 1);
  s.add(h);
  const d = new THREE.DirectionalLight(o.sun, o.power);
  d.position.set(...o.pos);
  s.add(d);
  if (o.shadow) {
    d.castShadow = true;
    d.shadow.mapSize.set(1024, 1024);
    const c = d.shadow.camera;
    c.left = c.bottom = -o.shadow;
    c.right = c.top = o.shadow;
    c.near = 0.5;
    c.far = 40;
    d.shadow.bias = -0.0006;
    d.shadow.normalBias = 0.02;
    d.shadow.radius = o.soft ?? 5;
  }
  return d;
};
export function softNoise(seed: number) {
  const r = rng(seed),
    N = 64,
    g = Array.from({ length: N * N }, () => r());
  const at = (x: number, y: number) => g[(((y % N) + N) % N) * N + (((x % N) + N) % N)];
  const n = (x: number, y: number) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      fx = x - xi,
      fy = y - yi,
      u = fx * fx * (3 - 2 * fx),
      v = fy * fy * (3 - 2 * fy);
    return (
      (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) +
      (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v
    );
  };
  return (x: number, y: number, o = 4) => {
    let a = 0.5,
      s = 0;
    for (let i = 0; i < o; i++) {
      s += a * n(x, y);
      x = x * 2 + 11;
      y = y * 2 + 7;
      a /= 2;
    }
    return s;
  };
}
const _p = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
/** Where the pointer ray meets the plane z = h. */
export const onPlane = (ray: THREE.Raycaster, h: number, out: THREE.Vector3) => {
  _p.constant = -h;
  return ray.ray.intersectPlane(_p, out);
};
export const env = (c: THREE.Texture | null, s: THREE.Scene) => {
  s.environment = c;
};
