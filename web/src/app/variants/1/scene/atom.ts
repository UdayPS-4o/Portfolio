import * as THREE from "three";
import { PERSON } from "../../_shared/content";
import { INDORE } from "./geo";
import { air, globeBall, onGlobe, type Globe } from "./globe";
import {
  BLUE,
  CREAM,
  INK,
  RED,
  TEAL,
  YELLOW,
  box,
  damp,
  extrude,
  group,
  light,
  mesh,
  own,
  paint,
  sign,
  touchable,
  words,
  type Ctx,
  type World,
} from "./kit3d";

const R = 1.55;
export const indoreTime = () =>
  new Intl.DateTimeFormat("en-GB", { timeZone: PERSON.timeZone, hour: "2-digit", minute: "2-digit" }).format(
    new Date(),
  );

/** Contact: the last atom. Its electrons are the ways to reach Uday, its nucleus is the Earth, with the light on in Indore. */
export function atom(ctx: Ctx, maps: Globe): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#ffb45e");
  const sun = light(scene, { sky: "#fff6ea", ground: "#ff9a4a", hemi: 1.6, power: 2.6, pos: [-5, 8, 7] });
  const wall = mesh(new THREE.CircleGeometry(4.3, 80), own("#ffc67f", { roughness: 1 }), 0, 0, -5.4, false),
    wall2 = mesh(new THREE.CircleGeometry(6.4, 80), own("#ffbd6d", { roughness: 1 }), 0, 0, -5.6, false);
  wall.receiveShadow = wall2.receiveShadow = false;
  scene.add(wall, wall2);

  const core = touchable(group(scene), () => ctx.pick(14, "nucleus"), "Nucleus"),
    spin = group(core),
    { ball, aim } = globeBall(maps, R, 0.09, ctx.soft ? 96 : 176, 1);
  spin.add(ball);
  spin.rotation.set((INDORE[1] * Math.PI) / 180 - 0.12, (-INDORE[0] * Math.PI) / 180, 0);
  core.add(air(R, "#7fb4ff", 0.75));
  // the light that is on
  const spot = onGlobe(INDORE[0], INDORE[1], R + 0.05),
    lamp = group(spin, spot.x, spot.y, spot.z);
  lamp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), spot.clone().normalize());
  lamp.add(
    mesh(
      new THREE.SphereGeometry(0.075, 18, 14),
      own("#ffe9a8", { emissive: "#ffc23d", emissiveIntensity: 1.2 }),
      0,
      0,
      0.05,
    ),
  );
  const rings = [0, 1].map(() => {
    const q = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.145, 40),
      new THREE.MeshBasicMaterial({ color: "#ffe08a", transparent: true, depthWrite: false }),
    );
    q.position.z = 0.05;
    lamp.add(q);
    return q;
  });
  let clock = "",
    plate: THREE.Object3D | null = null;
  const tell = () => {
    const now = indoreTime();
    if (now === clock) return;
    clock = now;
    if (plate) {
      core.remove(plate);
      plate.traverse((m) => {
        const q = m as THREE.Mesh;
        q.geometry?.dispose();
        const face = q.material as THREE.MeshBasicMaterial | undefined;
        if (!face?.map) return; // plain colours are shared with other things
        face.map.dispose();
        face.dispose();
      });
    }
    plate = sign(ctx, `Indore ${now}`, { h: 0.42, bg: CREAM });
    plate.position.set(0, 0.5, R + 0.42);
    core.add(plate);
  };
  tell();

  // orbits and electrons
  const links = [
    { id: "email", name: "Email", color: RED, r: 3.2, tilt: [1.1, 0, 0.52], at: 0.05 },
    { id: "github", name: "GitHub", color: INK, r: 3.2, tilt: [1.1, 0, 0.52], at: Math.PI + 0.1 },
    { id: "phone", name: "Phone", color: TEAL, r: 3.15, tilt: [1.1, 0, -0.52], at: Math.PI },
    { id: "linkedin", name: "LinkedIn", color: BLUE, r: 3.15, tilt: [1.1, 0, -0.52], at: 0 },
    { id: "resume", name: "Résumé", color: YELLOW, r: 2.95, tilt: [0, 1.15, 0], at: Math.PI / 2 },
  ].map((l, i, all) => {
    const e = new THREE.Euler(...(l.tilt as [number, number, number]));
    if (i === 0 || all[i - 1].r !== l.r) {
      const q = mesh(new THREE.TorusGeometry(l.r, 0.032, 10, 120), paint("#ffffff", 0.4), 0, 0, 0, false);
      q.rotation.copy(e);
      scene.add(q);
    }
    const g = touchable(group(scene), () => ctx.pick(14, l.id), l.name);
    g.add(mesh(new THREE.SphereGeometry(0.42, 32, 24), paint(l.color, 0.25)));
    const s = sign(ctx, l.name, { h: 0.44, bg: CREAM });
    s.position.set(0, -0.98, 0.1);
    g.add(s);
    // what each one is, on its face
    const face = group(g, 0, 0, 0.4),
      white = paint(l.id === "resume" ? INK : "#ffffff");
    if (l.id === "email") {
      face.add(box(0.4, 0.27, 0.05, white, 0, 0, 0.02, 0.03));
      const v = new THREE.Shape();
      v.moveTo(-0.18, 0.12);
      v.lineTo(0, -0.03);
      v.lineTo(0.18, 0.12);
      v.lineTo(0.18, 0.08);
      v.lineTo(0, -0.08);
      v.lineTo(-0.18, 0.08);
      face.add(mesh(extrude(v, 0.02, 0), paint(RED), 0, 0, 0.045, false));
    } else {
      const w = words(
        ctx,
        { github: "</>", phone: "+91", linkedin: "in", resume: "PDF" }[l.id as "github"],
        0.32,
        l.id === "resume" ? INK : "#ffffff",
      );
      w.position.z = 0.05;
      face.add(w);
    }
    return { ...l, g, e, swing: i * 1.3 };
  });

  const to = new THREE.Quaternion();
  let wait = 0;
  return {
    scene,
    sun,
    shade: 5,
    poses: [{ at: [0, 0.35, 0], yaw: 0, pitch: 0.06, box: [7.5, 6.9] }],
    exit: [0, 0, R * 0.6],
    hits: () => [...links.map((l) => l.g), core],
    act(_l, id) {
      const l = links.find((x) => x.id === id);
      if (l) l.g.userData.v += 6;
    },
    update(dt, t, _local, cam) {
      aim(sun.userData.from as THREE.Vector3, cam);
      if ((wait += dt) > 2) {
        wait = 0;
        tell();
      }
      spin.rotation.y = (-INDORE[0] * Math.PI) / 180 + Math.sin(t * 0.35) * 0.16;
      for (const l of links) {
        if (!l.g.userData.hot && !ctx.reduced) l.swing += dt * 0.55; // an electron waits while you point at it
        const a = l.at + Math.sin(l.swing) * 0.24; // it swings to and fro, so that no name ever covers another
        l.g.position.set(Math.cos(a) * l.r, Math.sin(a) * l.r, 0).applyEuler(l.e);
        to.copy(cam.quaternion);
        l.g.quaternion.slerp(to, 1);
      }
      rings.forEach((q, i) => {
        const w = (t * 0.55 + i * 0.5) % 1;
        q.scale.setScalar(1 + w * 3);
        (q.material as THREE.Material).opacity = 1 - w;
      });
      if (plate) plate.position.y = damp(plate.position.y, 0.5 + Math.sin(t * 1.3) * 0.03, 8, dt);
    },
  };
}
