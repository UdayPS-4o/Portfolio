/* The stage of a miniature: the wrapper of the pack, folded open into a floor and a printed back wall. */
import * as THREE from "three";
import { smooth, span } from "../../_shared/kit";
import { easeOutBack, type Kit } from "./kit";

export type StageOptions = {
  floor: string;
  wall: string;
  /** the name printed over the whole wall */ word: string;
  ink: string;
  /** height of its middle above the floor */ wordY?: number;
  /** draws on the floor, seen from above: x right, y towards the visitor. 10 px = 1 unit, middle at 230,90 */ draw?: (
    c: CanvasRenderingContext2D,
  ) => void;
  /** floor is split down the middle */ split?: string;
  wallSplit?: string;
};
/** A point in the scene. */
export type Spot = { x: number; y: number; z: number };
export const FLOOR = { w: 46, front: 18, back: 9 };

export function createStage(kit: Kit, o: StageOptions) {
  const group = new THREE.Group(),
    flat = new THREE.Group(),
    props = new THREE.Group();
  group.add(flat, props);
  const deep = FLOOR.front + FLOOR.back;
  const S = 40;
  const tex = kit.texture(FLOOR.w * S, deep * S, (c, W, H) => {
    c.fillStyle = o.floor;
    c.fillRect(0, 0, W, H);
    if (o.split) {
      c.fillStyle = o.split;
      c.fillRect(W / 2, 0, W / 2, H);
    }
    if (o.draw) {
      c.save();
      c.scale(S / 10, S / 10);
      o.draw(c);
      c.restore();
    }
  });
  const floor = new THREE.Mesh(kit.keep(new THREE.PlaneGeometry(FLOOR.w, deep)), kit.keep(new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.75 })));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.06, (FLOOR.front - FLOOR.back) / 2);
  floor.receiveShadow = true;
  flat.add(floor);
  // the wall is hinged at the back edge of the floor
  const hinge = new THREE.Group();
  hinge.position.set(0, 0.06, -FLOOR.back);
  const wallH = 17,
    wt = kit.texture(1840, 680, (c, W, H) => {
      c.fillStyle = o.wall;
      c.fillRect(0, 0, W, H);
      if (o.wallSplit) {
        c.fillStyle = o.wallSplit;
        c.fillRect(W / 2, 0, W / 2, H);
      }
      c.fillStyle = o.ink;
      c.font = kit.display(100);
      const px = Math.min(270, (100 * W * 0.4) / c.measureText(o.word).width);
      kit.words(c, o.word, W / 2, H - (o.wordY ?? 7.6) * 40, px, o.ink, { align: "center" });
    });
  const wall = new THREE.Mesh(kit.keep(new THREE.PlaneGeometry(FLOOR.w, wallH)), kit.keep(new THREE.MeshStandardMaterial({ map: wt.tex, roughness: 0.8, side: THREE.DoubleSide })));
  wall.position.y = wallH / 2;
  wall.receiveShadow = true;
  hinge.add(wall);
  flat.add(hinge);

  const pops: { at: number; o: THREE.Object3D }[] = [];
  return {
    group,
    props,
    /** Adds an object that pops up out of the opened pack; `delay` 0..1 orders the arrivals. Keeps its coordinates. */
    add<T extends THREE.Object3D>(obj: T, delay = 0, x = obj.position.x, z = obj.position.z): T {
      const holder = new THREE.Group(),
        inner = new THREE.Group();
      holder.position.set(x, 0.06, z);
      inner.position.set(-x, 0, -z);
      inner.add(obj);
      holder.add(inner);
      props.add(holder);
      pops.push({ at: delay, o: holder });
      return obj;
    },
    /** 0 = folded away, 1 = open */
    unfold(k: number) {
      group.visible = k > 0.001;
      if (!group.visible) return;
      const f = smooth(span(k, 0, 0.45));
      flat.scale.set(0.04 + 0.96 * f, 1, 0.04 + 0.96 * f);
      hinge.rotation.x = -(1 - smooth(span(k, 0.2, 0.62))) * (Math.PI / 2 - 0.02);
      for (const p of pops) p.o.scale.setScalar(Math.max(0.001, easeOutBack(span(k, 0.3 + p.at * 0.3, 0.7 + p.at * 0.3))));
    },
  };
}
export type Stage = ReturnType<typeof createStage>;

/** Runs a list of timed steps; `play` starts it over. */
export function createSequence() {
  let t = -1,
    fired = 0,
    list: [number, () => void][] = [];
  return {
    get time() {
      return t;
    },
    play(steps: [number, () => void][]) {
      list = steps;
      t = 0;
      fired = 0;
    },
    update(dt: number) {
      if (t < 0) return;
      t += dt;
      while (fired < list.length && t >= list[fired][0]) list[fired++][1]();
      if (fired >= list.length) t = -1;
    },
  };
}
/** Something that flies from a to b in an arc. */
export function createFlight(o: THREE.Object3D, height = 3) {
  const a = new THREE.Vector3(),
    b = new THREE.Vector3();
  let t = 2,
    dur = 1,
    h = height,
    done: (() => void) | undefined,
    spin = 0;
  return {
    get flying() {
      return t < 1;
    },
    go(from: Spot, to: Spot, seconds = 0.8, up = height, then?: () => void, turn = 0) {
      a.set(from.x, from.y, from.z);
      b.set(to.x, to.y, to.z);
      t = 0;
      dur = seconds;
      h = up;
      done = then;
      spin = turn;
      o.visible = true;
      o.position.copy(a);
    },
    update(dt: number) {
      if (t >= 1) return;
      t = Math.min(1, t + dt / dur);
      const e = t * t * (3 - 2 * t);
      o.position.lerpVectors(a, b, e);
      o.position.y += 4 * e * (1 - e) * h;
      if (spin) o.rotation.z = spin * (1 - e);
      if (t >= 1) done?.();
    },
  };
}
