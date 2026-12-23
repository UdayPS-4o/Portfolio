import * as THREE from "three";
import { EDUCATION } from "../../_shared/content";
import {
  CREAM, INK, YELLOW, clamp, damp, group, light, mesh, own, paint, rng, sign, smooth, tube, touchable, type Ctx, type World,
} from "./kit3d";

const S = 0.36; // from one atom to the next

/** Education: a graduation cap built from atoms. Throw it and it comes back together. */
export function cap(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#d8ccf7");
  const sun = light(scene, { sky: "#ffffff", ground: "#b8a6ea", hemi: 1.6, power: 2.5, pos: [-5, 10, 6] });
  const floor = mesh(new THREE.PlaneGeometry(260, 260), own("#d8ccf7", { roughness: 0.85 }), 0, 0, 0, false);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const r = rng(31);
  const atoms: { p: THREE.Vector3; c: string }[] = [];
  // the crown: rings of atoms, closing in towards the top
  for (let y = 0; y < 5; y++) {
    const R = 1.42 - y * 0.03,
      n = Math.round((Math.PI * 2 * R) / S);
    for (let i = 0; i < n; i++) {
      const a = ((i + (y % 2) / 2) / n) * Math.PI * 2;
      atoms.push({ p: new THREE.Vector3(Math.cos(a) * R, 0.75 + y * S * 0.88, Math.sin(a) * R), c: y === 0 ? YELLOW : "#2b3f8f" });
    }
  }
  // the board: a square lattice, two layers thick at the rim
  const N = 13,
    TOP = 0.75 + 5 * S * 0.88 + 0.02;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const edge = i === 0 || j === 0 || i === N - 1 || j === N - 1;
      atoms.push({ p: new THREE.Vector3((i - (N - 1) / 2) * S, TOP, (j - (N - 1) / 2) * S), c: edge ? "#22347c" : "#3551b8" });
    }
  const count = atoms.length,
    balls = new THREE.InstancedMesh(new THREE.SphereGeometry(S * 0.52, ctx.soft ? 12 : 20, ctx.soft ? 9 : 14), own("#ffffff", { roughness: 0.28 }), count),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  balls.castShadow = balls.receiveShadow = true;
  balls.frustumCulled = false;
  atoms.forEach((a, i) => balls.setColorAt(i, c.set(a.c)));
  const hat = touchable(group(scene), () => world.act!(0), "Graduation cap"),
    tilt = group(hat, 0, 0, 0);
  tilt.rotation.y = Math.PI / 4 + 0.12;
  tilt.add(balls);
  const fly = atoms.map((a) => ({
    dir: new THREE.Vector3(a.p.x * 0.75 + (r() - 0.5) * 1.6, 2.2 + r() * 2.2, a.p.z * 0.6 + (r() - 0.5) * 1.6),
    late: r() * 0.35,
  }));
  // button and tassel, a chain that hangs over the corner
  const gold = own(YELLOW, { roughness: 0.25, metalness: 0.2 }),
    LINKS = 17,
    chain = Array.from({ length: LINKS }, (_, i) => {
      const m = mesh(new THREE.SphereGeometry(i > 13 ? 0.2 - (i - 14) * 0.012 : 0.095, 16, 12), gold);
      hat.add(m);
      return { m, p: new THREE.Vector3(), v: new THREE.Vector3() };
    }),
    button = mesh(new THREE.SphereGeometry(0.24, 24, 16).scale(1, 0.6, 1), gold, 0, TOP + S * 0.6, 0);
  hat.add(button);

  // the bench it stands on, with the four study years as four steps
  const [from, to] = EDUCATION.years.split(" – ").map(Number);
  const years = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  years.forEach((y, i) => {
    const s = sign(ctx, String(y), { h: 0.52, bg: i === 0 || i === years.length - 1 ? INK : CREAM, fg: i === 0 || i === years.length - 1 ? CREAM : INK, post: 0.2 });
    s.position.set(-3.4 + i * 1.7, 0, 3.0 - Math.sin((i / (years.length - 1)) * Math.PI) * -0.35);
    s.rotation.x = -0.25;
    scene.add(s);
  });
  scene.add(tube(years.map((_, i) => [-3.4 + i * 1.7, 0.05, 3.0 + Math.sin((i / (years.length - 1)) * Math.PI) * 0.35] as [number, number, number]), 0.05, paint(INK), 0.5));
  const school = sign(ctx, EDUCATION.school, { h: 0.95, sub: EDUCATION.degree, bg: CREAM, post: 0.3 });
  school.position.set(-3.3, 0, 0.6);
  school.rotation.set(-0.12, 0.3, 0);
  scene.add(school);

  let toss = ctx.reduced ? 99 : -1,
    hatY = 0;
  const corner = new THREE.Vector3(),
    want = new THREE.Vector3(),
    q = new THREE.Vector3();
  const world: World = {
    scene,
    sun,
    shade: 7,
    poses: [{ at: [-0.75, 1.8, 0.7], yaw: -0.3, pitch: 0.36, box: [10.4, 7.2] }],
    exit: [0, 2.4, 0],
    hits: () => [hat],
    act() {
      toss = 0;
      ctx.sfx.whoosh();
      ctx.step(13, 0);
    },
    update(dt, t) {
      if (toss >= 0) toss += dt;
      const u = toss < 0 ? 99 : toss,
        idle = Math.sin(t * 1.1) * 0.05;
      hatY = u < 3 ? Math.sin(clamp(u / 2.3) * Math.PI) * 1.2 : damp(hatY, 0, 6, dt);
      hat.position.y = 0.12 + hatY + idle;
      hat.rotation.y = u < 2.6 ? smooth(clamp(u / 2.5)) * Math.PI * 2 : Math.sin(t * 0.5) * 0.16;
      hat.rotation.z = -0.1 + Math.sin(t * 0.8) * 0.02;
      for (let i = 0; i < count; i++) {
        const f = fly[i],
          k = Math.sin(clamp((u - f.late * 0.6) / (2.1 + f.late)) * Math.PI);
        o.position.copy(atoms[i].p).addScaledVector(f.dir, k * k * 0.72);
        o.scale.setScalar(1 + k * 0.2);
        o.updateMatrix();
        balls.setMatrixAt(i, o.matrix);
      }
      balls.instanceMatrix.needsUpdate = true;
      // the tassel: seven links across the board, then ten that swing
      corner.set(((N - 1) / 2) * S + 0.12, TOP + S * 0.62, ((N - 1) / 2) * S + 0.12).applyAxisAngle(o.up, tilt.rotation.y);
      const wind = Math.sin(t * 1.7) * 0.25;
      const substeps = Math.max(1, Math.ceil(dt / 0.012)),
        h = dt / substeps;
      for (let n = 0; n < substeps; n++)
        chain.forEach((l, i) => {
          if (i < 6) {
            l.p.set(0, TOP + S * 0.62, 0).lerp(corner, i / 5);
            return;
          }
          const up = chain[i - 1].p;
          want.set(up.x + wind * 0.02 * (i - 5), up.y - (i > 13 ? 0.23 : 0.19), up.z);
          l.v.addScaledVector(q.copy(want).sub(l.p), 160 * h).multiplyScalar(Math.exp(-9 * h));
          l.p.addScaledVector(l.v, h);
          if (l.p.distanceToSquared(want) > 0.3) l.p.copy(want);
        });
      for (const l of chain) l.m.position.copy(l.p);
    },
  };
  return world;
}
