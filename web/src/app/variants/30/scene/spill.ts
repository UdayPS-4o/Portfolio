/* The surprise behind the empty slot: the machine gives out everything it has left. */
import * as THREE from "three";
import { INK, type Kit } from "./kit";

const N = 90;
export function createSpill(kit: Kit, from: THREE.Vector3) {
  const mesh = new THREE.InstancedMesh(kit.boxGeo(0.8, 1.05, 0.5, 0.12, 1), kit.mat("#ffffff", 0.3), N);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  mesh.visible = false;
  const cols = ["#ff5a3c", "#ffc21f", "#2fb7e8", "#7b5cff", "#1fb57a", "#ff7ab8", INK].map(
    (c) => new THREE.Color(c),
  );
  const bits = Array.from({ length: N }, (_, i) => {
    mesh.setColorAt(i, cols[i % cols.length]);
    return {
      p: new THREE.Vector3(),
      v: new THREE.Vector3(),
      r: new THREE.Euler(),
      w: new THREE.Vector3(),
      wait: 0,
    };
  });
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    S = new THREE.Vector3();
  let t = -1;
  return {
    mesh,
    go() {
      t = 0;
      mesh.visible = true;
      bits.forEach((b, i) => {
        b.p.copy(from);
        b.v.set((Math.random() - 0.5) * 13, 5 + Math.random() * 9, 7 + Math.random() * 10);
        b.w.set(Math.random() * 9, Math.random() * 9, Math.random() * 9);
        b.r.set(0, 0, 0);
        b.wait = i * 0.025;
      });
    },
    update(dt: number) {
      if (t < 0) return;
      t += dt;
      if (t > 9) {
        t = -1;
        mesh.visible = false;
        return;
      }
      bits.forEach((b, i) => {
        if (t > b.wait) {
          b.v.y -= 28 * dt;
          b.p.addScaledVector(b.v, dt);
          if (b.p.y < 0.4 && b.v.y < 0) {
            b.p.y = 0.4;
            b.v.y *= -0.42;
            b.v.x *= 0.7;
            b.v.z *= 0.7;
            b.w.multiplyScalar(0.6);
          }
          b.r.x += b.w.x * dt;
          b.r.y += b.w.y * dt;
          b.r.z += b.w.z * dt;
        }
        const s = t < b.wait ? 0.001 : Math.max(0.001, Math.min(1, (9 - t) * 2));
        mesh.setMatrixAt(i, M.compose(b.p, Q.setFromEuler(b.r), S.setScalar(s)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
