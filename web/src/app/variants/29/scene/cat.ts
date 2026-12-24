/* The cat that lives in the wall between two floors. Once found, it turns up in every room. */
import * as THREE from "three";
import { Parts, type Kit } from "./kit";
import { BAND_PROJECTS, ROOM } from "./plan";

export function createCat(kit: Kit) {
  const group = new THREE.Group(),
    FUR = "#2b2a30",
    body = new Parts()
      .ball(0.5, 0, 0.5, 0, FUR, 1.15)
      .ball(0.36, 0, 1.2, 0.12, FUR)
      .tube(0.13, 0.01, 0.28, -0.2, 1.42, 0.1, FUR, { seg: 6 })
      .tube(0.13, 0.01, 0.28, 0.2, 1.42, 0.1, FUR, { seg: 6 })
      .ball(0.07, -0.13, 1.25, 0.44, "#ffd36b")
      .ball(0.07, 0.13, 1.25, 0.44, "#ffd36b")
      .ball(0.12, -0.18, 0.1, 0.42, "#fffaf0")
      .ball(0.12, 0.18, 0.1, 0.42, "#fffaf0")
      .mesh(kit.paint);
  const tail = new Parts()
    .tube(0.09, 0.07, 0.9, 0, 0, 0, FUR)
    .ball(0.1, 0, 0.92, 0, "#fffaf0")
    .mesh(kit.paint);
  tail.position.set(0.4, 0.15, -0.2);
  const hole = new THREE.Mesh(
    kit.keep(new THREE.CircleGeometry(1.15, 32)),
    kit.solid("#4a1c10", { roughness: 1 }),
  );
  hole.position.set(14.4, BAND_PROJECTS.y + 1.7, 1.01);
  group.add(body, tail);
  const cat = new THREE.Group();
  cat.add(group);
  cat.add(hole);
  let tame = false,
    jump = 0,
    last = -1;
  return {
    group: cat,
    /** true the first time */
    found() {
      jump = 1;
      if (tame) return false;
      return (tame = true);
    },
    frame(stop: number, t: number, dt: number, room?: THREE.Object3D) {
      jump = Math.max(0, jump - dt * 1.6);
      const hop = Math.sin(Math.PI * jump) * 1.1;
      if (tame && room) {
        if (stop !== last) jump = 1;
        group.position.set(
          room.position.x + ROOM.w / 2 - 0.75,
          room.position.y + hop,
          room.position.z + ROOM.d / 2 - 0.6,
        );
      } else group.position.set(14.4, BAND_PROJECTS.y + 0.75 + hop, 1.3);
      last = stop;
      tail.rotation.z = -0.5 + Math.sin(t * 1.7) * 0.3;
      group.rotation.y = -0.3 + Math.sin(t * 0.6) * 0.25;
    },
  };
}
