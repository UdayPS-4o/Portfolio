/* Checkout: a multipack of five hundred. Stock appears, and every box leaves at the same moment for its place on the board. */
import * as THREE from "three";
import { rng, smooth, span } from "../../../_shared/kit";
import { INK } from "../kit";
import { createSequence, createStage } from "../stage";
import type { Ctx, StageSet } from "../types";

const N = 500,
  CX = 25,
  CY = 20,
  U = 0.44,
  CELL = 0.33;

export function createCheckout({ kit, sound, step }: Ctx): StageSet {
  const stage = createStage(kit, { floor: "#16bfd0", wall: "#2fcbdb" });
  const { mat, box, keep, tag, print, words, round } = kit;

  // the pallet with the multipack, and the monitor that watches it
  const pallet = new THREE.Group();
  pallet.add(box(5.2, 0.32, 3, mat("#ffd23e", 0.5), 0, 0, 0, 0.1));
  pallet.position.set(-4.4, 0, 0.4);
  pallet.userData.act = () => act();
  stage.add(pallet, 0);
  const watch = new THREE.Group();
  watch.add(
    box(0.3, 6.9, 0.3, mat("#ffffff", 0.35), 0, 0, 0, 0.08),
    box(2.9, 0.3, 0.3, mat("#ffffff", 0.35), 1.3, 6.7, 0, 0.08),
    box(1.3, 0.75, 1, mat(INK, 0.3), 2.5, 6.05, 0, 0.18),
  );
  const ray = new THREE.Mesh(
    keep(new THREE.ConeGeometry(2.6, 5, 4, 1, true)),
    keep(
      new THREE.MeshBasicMaterial({
        color: "#fff7c9",
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  );
  ray.position.set(2.5, 3.6, 0);
  ray.rotation.y = Math.PI / 4;
  watch.add(ray);
  watch.position.set(-7, 0, 0.4);
  stage.add(watch, 0.4);
  const mon = tag("Monitor", { size: 0.56 });
  mon.position.set(-4.4, 7.05, 0.4);
  stage.add(mon, 0.5, -7);
  const flag = tag("In stock", { size: 0.62, bg: "#ff4b3e", fg: "#fff" });
  flag.position.set(-4.4, 0, 2.6);
  stage.add(flag, 0.6);
  const flagOff = tag("Sold out", { size: 0.62, bg: "#d6dae4", fg: INK });
  flagOff.position.set(-4.4, 0, 2.6);
  flagOff.visible = false;
  stage.add(flagOff, 0.6);

  // the order board
  const board = new THREE.Group();
  board.add(box(CX * CELL + 0.6, CY * CELL + 1.7, 0.3, mat("#ffffff", 0.45), 0, 0, 0, 0.2));
  const grid = print(
    CX * CELL + 0.1,
    CY * CELL + 0.1,
    (c, W, H) => {
      const s = W / (CX + 0.3);
      for (let y = 0; y < CY; y++)
        for (let x = 0; x < CX; x++)
          round(c, s * (0.22 + x), s * (0.22 + y), s * 0.86, s * 0.86, 4, "#dbe6ec");
    },
    70,
  ).mesh;
  grid.position.set(0, CY * CELL * 0.5 + 0.3, 0.16);
  board.add(grid);
  let done = 0;
  const top = print(
    CX * CELL,
    0.95,
    (c, W, H) => {
      words(c, "Orders", 14, H * 0.54, H * 0.62, INK);
      round(c, W * 0.52, H * 0.08, W * 0.47, H * 0.84, 14, done ? "#19b981" : INK);
      words(
        c,
        done === 2 ? "Under 2 s each" : done ? "500+ at once" : "Waiting",
        W * 0.755,
        H * 0.54,
        H * 0.46,
        "#fff",
        { align: "center", max: W * 0.43 },
      );
    },
    110,
  );
  top.mesh.position.set(0, CY * CELL + 0.95, 0.17);
  board.add(top.mesh);
  board.position.set(3.3, 0.05, -1.4);
  board.rotation.x = -0.12;
  stage.add(board, 0.2);

  // five hundred boxes
  const inst = new THREE.InstancedMesh(kit.boxGeo(1, 1, 1, 0.09, 1), mat("#ffffff", 0.32), N);
  inst.castShadow = true;
  inst.frustumCulled = false;
  stage.props.add(inst);
  const r = rng(30),
    cols = ["#ff7a3d", "#ffffff", "#ff4b3e", "#ffd23e"].map((c) => new THREE.Color(c)),
    won = new THREE.Color("#19b981"),
    c = new THREE.Color();
  const a: THREE.Vector3[] = [],
    b: THREE.Vector3[] = [],
    wait: number[] = [],
    lift: number[] = [],
    base: THREE.Color[] = [];
  board.updateMatrix();
  for (let i = 0; i < N; i++) {
    const x = i % 10,
      y = Math.floor(i / 50),
      z = Math.floor(i / 10) % 5;
    a.push(new THREE.Vector3(-4.4 + (x - 4.5) * U, 0.38 + (y + 0.5) * U, 0.4 + (z - 2) * U));
    const bx = i % CX,
      by = Math.floor(i / CX);
    b.push(
      new THREE.Vector3((bx - (CX - 1) / 2) * CELL, 0.3 + (by + 0.5) * CELL, 0.26).applyMatrix4(board.matrix),
    );
    wait.push(r() * 0.35);
    lift.push(1 + r() * 3.4);
    base.push(cols[(x + y * 3 + z) % 4]);
    inst.setColorAt(i, base[i]);
  }
  let run = 0,
    dir = 0;
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    P = new THREE.Vector3(),
    S = new THREE.Vector3();
  const place = () => {
    for (let i = 0; i < N; i++) {
      const f = smooth(span(run, wait[i], wait[i] + 1.15));
      P.lerpVectors(a[i], b[i], f);
      const up = 4 * f * (1 - f);
      P.y += up * lift[i];
      P.z += up * 1.6;
      const s = U * 0.96 + (CELL * 0.84 - U * 0.96) * f;
      S.set(s, s, s + (0.16 - s) * f);
      Q.setFromEuler(E.set(up * 5, up * 4, 0));
      inst.setMatrixAt(i, M.compose(P, Q, S));
      inst.setColorAt(i, f > 0.96 ? won : c.copy(base[i]));
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  };
  place();
  const seq = createSequence();
  const act = () => {
    const full = run > 0.1;
    if (full) {
      dir = -3;
      done = 0;
      top.repaint();
    }
    flag.visible = true;
    flagOff.visible = false;
    step(0);
    const w = full ? 0.75 : 0.25;
    seq.play([
      [
        w,
        () => {
          step(1);
          sound.tone(880, { dur: 0.1 });
        },
      ],
      [
        w + 0.35,
        () => {
          dir = 1;
          done = 1;
          top.repaint();
          step(2);
          sound.noise({ dur: 0.9, freq: 1800, gain: 0.2 });
        },
      ],
      [w + 1.2, () => step(3)],
      [
        w + 1.95,
        () => {
          done = 2;
          top.repaint();
          step(4);
          flag.visible = false;
          flagOff.visible = true;
          sound.tone(660, { dur: 0.35 });
        },
      ],
    ]);
  };
  return {
    group: stage.group,
    pose: {
      at: [-0.1, 3.7, 0],
      az: -0.3,
      el: 0.26,
      w: 16.2,
      h: 9.4,
      phone: { w: 15.6, h: 9.4, at: [0, 3.9, 0] },
    },
    unfold: stage.unfold,
    act,
    update(dt, t) {
      seq.update(dt);
      const was = run;
      run = Math.min(1.55, Math.max(0, run + dir * dt));
      if (run !== was) place();
      (ray.material as THREE.MeshBasicMaterial).opacity = 0.17 + Math.sin(t * 3) * 0.07;
      flag.rotation.z = Math.sin(t * 5) * 0.03;
    },
  };
}
