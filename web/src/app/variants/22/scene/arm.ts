import * as THREE from "three";
import { C, Parts, drum, link, rbox, type Kit } from "./lib";
import { clamp } from "../../_shared/kit";

export const L1 = 3.7,
  L2 = 3.3,
  /** wrist to fingertip */ LH = 1.95,
  SHOULDER = 2.15,
  REACH = 0.3;

export type Joints = { yaw: number; upper: number; fore: number };
const a = new THREE.Vector3(),
  w = new THREE.Vector3();

/** Finds the joint angles that bring the wrist to `wrist` (arm space). Elbow always up. Returns the point it really reached. */
export function solve(wrist: THREE.Vector3, out: Joints, reached: THREE.Vector3) {
  out.yaw = Math.atan2(wrist.x, wrist.z);
  const r = Math.hypot(wrist.x, wrist.z) - REACH,
    h = wrist.y - SHOULDER,
    d = clamp(Math.hypot(r, h), 1.2, L1 + L2 - 0.02),
    at = Math.atan2(h, r);
  const s = at + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const er = Math.cos(s) * L1,
    eh = Math.sin(s) * L1,
    wr = Math.cos(at) * d,
    wh = Math.sin(at) * d;
  out.upper = Math.PI / 2 - s;
  out.fore = Math.PI / 2 - Math.atan2(wh - eh, wr - er) - out.upper;
  const R = wr + REACH;
  return reached.set(Math.sin(out.yaw) * R, wh + SHOULDER, Math.cos(out.yaw) * R);
}

/** One robot. Set `tip`, `quat` and `grip`, then call pose(). Everything is in the arm's own space. */
export class Arm {
  g = new THREE.Group();
  tip = new THREE.Vector3(0, 3.5, 3.6);
  quat = new THREE.Quaternion();
  grip = 0;
  joints: Joints = { yaw: 0, upper: 0, fore: 0 };
  /** where the fingertips really are */ reached = new THREE.Vector3();
  hand = new THREE.Group();
  eyes: THREE.Mesh[] = [];
  private turn = new THREE.Group();
  private up = new THREE.Group();
  private fo = new THREE.Group();
  private fingers: THREE.Group[] = [];
  private hose: THREE.InstancedMesh;
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private p = [0, 1, 2, 3].map(() => new THREE.Vector3());

  constructor(
    k: Kit,
    color: string = C.orange,
    trim: string = C.white,
    name = "",
    finger: string = C.cobalt,
  ) {
    const mesh = (p: Parts, parent: THREE.Object3D) => {
      const m = new THREE.Mesh(p.geometry(), k.painted);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const side: [number, number, number] = [0, 0, Math.PI / 2];
    // carriage on the rail
    mesh(
      new Parts()
        .add(rbox(3.5, 0.5, 2.7, 0.14), C.ink, [0, 0.6, 0])
        .add(rbox(3.0, 0.26, 2.3, 0.1), trim, [0, 0.93, 0])
        .add(drum(1.08, 0.3, 0.07, 40), C.dark, [0, 1.15, 0]),
      this.g,
    );
    // turntable and shoulder yoke
    mesh(
      new Parts()
        .add(drum(1.0, 0.5, 0.12, 40), color, [0, 1.5, 0])
        .add(rbox(0.42, 1.7, 1.55, 0.2), color, [-0.78, 2.05, 0.18])
        .add(rbox(0.42, 1.7, 1.55, 0.2), color, [0.78, 2.05, 0.18])
        .add(drum(0.62, 2.3, 0.1, 36), C.dark, [0, SHOULDER, REACH], side)
        .add(drum(0.4, 2.42, 0.08, 32), trim, [0, SHOULDER, REACH], side)
        .add(rbox(1.0, 0.95, 0.75, 0.14), C.dark, [0, 1.95, -0.85]),
      this.turn,
    );
    this.g.add(this.turn);
    this.up.position.set(0, SHOULDER, REACH);
    this.turn.add(this.up);
    mesh(
      new Parts()
        .add(link(L1, 0.78, 0.6, 0.92, 0.12), color)
        .add(link(L1 - 1.5, 0.34, 0.27, 1.0, 0.04), trim, [0, 0.75, 0])
        .add(drum(0.66, 1.62, 0.1, 36), C.dark, [0, L1, 0], side)
        .add(drum(0.43, 1.76, 0.07, 32), trim, [0, L1, 0], side),
      this.up,
    );
    this.fo.position.y = L1;
    this.up.add(this.fo);
    mesh(
      new Parts()
        .add(link(1.1, 0.7, 0.55, 1.0, 0.12), color)
        .add(rbox(0.82, 1.7, 0.82, 0.26), color, [0, 1.65, 0])
        .add(drum(0.47, 0.22, 0.05, 32), C.dark, [0, 2.52, 0])
        .add(drum(0.36, 0.7, 0.06, 32), trim, [0, 2.85, 0])
        .add(rbox(0.5, 0.95, 0.3, 0.1), C.dark, [0, 0.95, -0.62]),
      this.fo,
    );
    if (name) {
      for (const s of [-1, 1]) {
        const l = k.label(name, 1.5, 0.46, [s * 0.512, L1 * 0.47, 0], this.up, { fg: C.ink, weight: 800 });
        l.mesh.rotation.set(0, (s * Math.PI) / 2, s * Math.PI * 0.5, "YXZ");
        const f = k.label(name, 1.2, 0.5, [s * 0.416, 1.7, 0], this.fo, { fg: "#fff", weight: 800 });
        f.mesh.rotation.set(0, (s * Math.PI) / 2, s * Math.PI * 0.5, "YXZ");
      }
    }
    // the head: a wrist ball, a white housing with a dark visor, three soft fingers
    mesh(
      new Parts()
        .add(drum(0.4, 0.92, 0.07, 32), color, [0, 0, 0], side)
        .add(drum(0.25, 1.06, 0.05, 28), C.dark, [0, 0, 0], side)
        .add(drum(0.3, 0.5, 0.05, 28), C.dark, [0, -0.22, 0])
        .add(drum(0.4, 0.3, 0.06, 32), color, [0, -0.42, 0])
        .add(rbox(1.34, 0.86, 1.06, 0.26), trim, [0, -0.86, 0])
        .add(rbox(1.42, 0.16, 1.12, 0.07), color, [0, -1.26, 0])
        .add(rbox(1.06, 0.52, 0.16, 0.07), C.ink, [0, -0.84, 0.51])
        .add(drum(0.13, 0.12, 0.03, 20), color, [0.72, -0.84, 0], side)
        .add(drum(0.13, 0.12, 0.03, 20), color, [-0.72, -0.84, 0], side),
      this.hand,
    );
    this.g.add(this.hand);
    const eye = new THREE.MeshBasicMaterial({ color: "#d8fff0", toneMapped: false });
    for (const x of [-0.23, 0.23]) {
      const e = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.1, 4, 14), eye);
      e.scale.z = 0.25;
      e.position.set(x, -0.84, 0.6);
      this.hand.add(e);
      this.eyes.push(e);
    }
    for (let i = 0; i < 3; i++) {
      const pivot = new THREE.Group(),
        ang = (i / 3) * Math.PI * 2 + Math.PI / 2,
        f = new Parts();
      for (let j = 0; j < 4; j++)
        f.add(rbox(0.36 - j * 0.035, 0.17, 0.27 - j * 0.03, 0.06), finger, [
          0,
          -0.07 - j * 0.165,
          0.02 + Math.sin(j * 0.9) * 0.05,
        ]);
      f.add(rbox(0.26, 0.6, 0.08, 0.03), finger, [0, -0.34, -0.06]);
      mesh(f, pivot);
      pivot.position.set(Math.cos(ang) * 0.44, -1.32, Math.sin(ang) * 0.38);
      pivot.rotation.order = "YXZ";
      pivot.rotation.y = Math.PI / 2 - ang;
      this.hand.add(pivot);
      this.fingers.push(pivot);
    }
    // a ribbed hose that hangs from the upper to the lower link
    this.hose = new THREE.InstancedMesh(drum(0.135, 0.1, 0.035, 12), k.mat(C.ink, 0.5), 30);
    this.hose.castShadow = true;
    this.hose.frustumCulled = false;
    this.g.add(this.hose);
  }

  pose() {
    a.set(0, -LH, 0).applyQuaternion(this.quat);
    w.copy(this.tip).sub(a);
    solve(w, this.joints, this.reached);
    this.turn.rotation.y = this.joints.yaw;
    this.up.rotation.x = this.joints.upper;
    this.fo.rotation.x = this.joints.fore;
    this.hand.position.copy(this.reached);
    this.hand.quaternion.copy(this.quat);
    this.reached.add(a);
    for (const f of this.fingers) f.rotation.x = -0.62 + this.grip * 0.62;
    this.drawHose();
  }

  private drawHose() {
    const { yaw, upper, fore } = this.joints,
      [p0, p1, p2, t] = this.p;
    const put = (v: THREE.Vector3, along: number, back: number, onFore: boolean) => {
      const c = Math.cos(upper),
        s = Math.sin(upper);
      let y = SHOULDER,
        z = REACH;
      if (onFore) {
        const c2 = Math.cos(upper + fore),
          s2 = Math.sin(upper + fore);
        y += c * L1 + c2 * along + s2 * back;
        z += s * L1 + s2 * along - c2 * back;
      } else {
        y += c * along + s * back;
        z += s * along - c * back;
      }
      v.set(0.62 * Math.cos(yaw) + z * Math.sin(yaw), y, z * Math.cos(yaw) - 0.62 * Math.sin(yaw));
    };
    put(p0, L1 * 0.32, 0.4, false);
    put(p1, L1 * 1.12, 2.1, false);
    put(p2, 1.0, 0.55, true);
    const n = this.hose.count;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1),
        v = 1 - u;
      a.set(0, 0, 0)
        .addScaledVector(p0, v * v)
        .addScaledVector(p1, 2 * u * v)
        .addScaledVector(p2, u * u);
      t.set(0, 0, 0)
        .addScaledVector(p0, -2 * v)
        .addScaledVector(p1, 2 * (v - u))
        .addScaledVector(p2, 2 * u)
        .normalize();
      this.q.setFromUnitVectors(w.set(0, 1, 0), t);
      this.m4.compose(a, this.q, w.set(1, 1, 1));
      this.hose.setMatrixAt(i, this.m4);
    }
    this.hose.instanceMatrix.needsUpdate = true;
  }

  /** `open` 0..1, look in -1..1 */
  look(x: number, y: number, open: number) {
    this.eyes.forEach((e, i) => {
      e.position.x = (i ? 0.23 : -0.23) + x * 0.13;
      e.position.y = -0.84 + y * 0.07;
      e.scale.y = Math.max(0.08, open);
    });
  }
}
