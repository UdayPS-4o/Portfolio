/* What every stop is made of: named layers that part when you fly through, things that can be pressed or dragged,
   and one run that acts out the work. */
import * as THREE from "three";
import { clamp, damp, smooth, span } from "../../_shared/kit";
import type { Look } from "./look";

export type Vec = [number, number, number];
/** Where the camera rests: it looks at `at` from the angle az/el and keeps a box of w by h in view. */
export type Cam = { at: Vec; az: number; el: number; w: number; h: number };
export type Layer = {
  name: string;
  obj: THREE.Group;
  base: THREE.Vector3;
  away: THREE.Vector3;
  spread: number;
};
export type Hit = {
  mesh: THREE.Object3D;
  /** pushed back when pressed, raised under the pointer */ push: THREE.Group;
  z: number;
  v: number;
  over: boolean;
  tap?: () => void;
  drag?: { start(): void; move(p: THREE.Vector3): void; end(): void; plane: THREE.Plane };
  cursor: string;
};
export type Tools = {
  look: Look;
  reduced: boolean;
  /** plays a short sound, if the visitor turned it on */ play(
    kind: "tap" | "slide" | "land" | "done",
    n?: number,
  ): void;
  go(id: string): void;
  open(url: string): void;
  copy(): void;
};
export type Scenery = {
  cam: Cam;
  tall?: Cam;
  /** another layout for upright screens */ arrange?(tall: boolean): void;
  update?(dt: number, time: number, on: boolean, pointer: THREE.Vector2): void;
  /** numbers that show the state, for tests */ probe?(): number[];
  act?(): void;
};

export const pop = (t: number, a: number, b: number) => {
  const x = span(t, a, b);
  return x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2;
};
export const ease = (t: number, a: number, b: number) => smooth(span(t, a, b));
/** Up and down again once between a and b. */
export const hop = (t: number, a: number, b: number) => Math.sin(Math.PI * span(t, a, b));

export function createSet(tools: Tools, onStep: (n: number) => void) {
  const group = new THREE.Group(),
    layers: Layer[] = [],
    hits: Hit[] = [];
  let step = -2;
  const set = {
    ...tools,
    group,
    layers,
    hits,
    run: { t: 0, total: 0, live: false },
    /** One named sheet of the stack. `away` is where it goes to let the visitor through. */
    layer(name: string, at: Vec, away: Vec, spread = at[2] * 0.6) {
      const obj = new THREE.Group();
      obj.position.set(...at);
      group.add(obj);
      layers.push({ name, obj, base: obj.position.clone(), away: new THREE.Vector3(...away), spread });
      return obj;
    },
    /** Puts `child` into `parent` at a place, and hands it back. */
    put<T extends THREE.Object3D>(parent: THREE.Object3D, child: T, x = 0, y = 0, z = 0): T {
      child.position.set(x, y, z);
      parent.add(child);
      return child;
    },
    /** Makes an object pressable. Call it after the object has its place. */
    hit(mesh: THREE.Object3D, tap?: () => void, drag?: Hit["drag"]): Hit {
      const push = new THREE.Group();
      mesh.parent!.add(push);
      push.add(mesh);
      const h: Hit = { mesh, push, z: 0, v: 0, over: false, tap, drag, cursor: drag ? "grab" : "pointer" };
      mesh.traverse((o) => (o.userData.hit = h));
      hits.push(h);
      return h;
    },
    /** The step of the system that is being shown; the card marks the same word. */
    step(n: number) {
      if (n === step) return;
      step = n;
      onStep(n);
    },
    /** Acts the work out from the beginning. On arrival, someone who asked for less motion gets the finished picture. */
    start(arriving = false) {
      set.run.t = arriving && tools.reduced ? set.run.total : 0;
      set.run.live = true;
    },
    /** A low plate the whole stop stands on. */
    floor(w: number, d: number, color: string, z = 0) {
      const m = tools.look.slab(w, d, { color, d: 0.16, r: 0.5, edge: tools.look.edgeOf(color) });
      m.rotation.x = -Math.PI / 2;
      m.position.set(0, 0.08, z);
      m.castShadow = false;
      group.add(m);
      return m;
    },
    /** Which of the times has passed last. */
    at(t: number, times: number[]) {
      let n = -1;
      times.forEach((x, i) => {
        if (t >= x) n = i;
      });
      return n;
    },
    tick(dt: number, open: number, apart: number, side: number) {
      if (set.run.live) set.run.t = Math.min(set.run.total, set.run.t + dt);
      for (const l of layers) {
        l.obj.position.copy(l.base).addScaledVector(l.away, open * 0.78);
        if (l.away.x) l.obj.position.x += side * open;
        l.obj.position.z += l.spread * apart;
      }
      for (const h of hits) {
        const f = 260 * ((h.over ? 0.16 : 0) - h.z) - 17 * h.v;
        h.v += f * Math.min(dt, 0.03);
        h.z += h.v * Math.min(dt, 0.03);
        h.push.position.z = clamp(h.z, -0.7, 0.6);
      }
    },
  };
  return set;
}
export type StageSet = ReturnType<typeof createSet>;
export type Builder = (k: StageSet) => Scenery;
export { clamp, damp, smooth, span };
