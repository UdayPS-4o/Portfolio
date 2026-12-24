/* Ticketing: fifty browser windows stand like a stadium around one controller. One press moves all of them. */
import * as THREE from "three";
import { clamp, rng, smooth, span } from "../../../_shared/kit";
import { INK } from "../kit";
import { createSequence, createStage } from "../stage";
import type { Ctx, StageSet } from "../types";

const ROWS = 5,
  PER = 10,
  N = ROWS * PER,
  CROWD = 620;

export function createTicketing({ kit, sound, step }: Ctx): StageSet {
  const stage = createStage(kit, { floor: "#2f50ff", wall: "#4564ff" });
  const { mat, box, tag, print, words, keep } = kit;
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    P = new THREE.Vector3(),
    S = new THREE.Vector3(1, 1, 1),
    L = new THREE.Matrix4(),
    c = new THREE.Color();

  // stands: five steps in a half circle
  for (let r = 0; r < ROWS; r++) {
    const R = 4.1 + r * 1.35,
      s = new THREE.Shape();
    s.absarc(0, 0, R + 0.72, Math.PI * 0.03, Math.PI * 0.97, false);
    s.absarc(0, 0, R - 0.62, Math.PI * 0.97, Math.PI * 0.03, true);
    const g = keep(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.25 + r * 0.72,
        bevelEnabled: true,
        bevelSize: 0.05,
        bevelThickness: 0.05,
        bevelSegments: 2,
        curveSegments: 40,
      }),
    );
    g.rotateX(-Math.PI / 2);
    const o = kit.mesh(g, mat(r % 2 ? "#ffffff" : "#ffd23e", 0.5), 0, 0, 1.4);
    stage.add(o, r * 0.12, 0, 1.4);
  }
  // windows, their pages and progress bars, all instanced
  const frame = new THREE.InstancedMesh(kit.boxGeo(0.92, 0.86, 0.12, 0.07, 1), mat("#ffffff", 0.35), N),
    bar = new THREE.InstancedMesh(kit.boxGeo(0.92, 0.16, 0.13, 0.05, 1), mat("#ff4b3e", 0.4), N),
    page = new THREE.InstancedMesh(kit.boxGeo(0.78, 0.5, 0.05, 0.03, 1), mat("#ffffff", 0.45), N),
    fill = new THREE.InstancedMesh(kit.boxGeo(1, 0.13, 0.05, 0.02, 1), mat(INK, 0.4), N);
  for (const i of [frame, bar, page, fill]) {
    i.castShadow = i === frame;
    i.frustumCulled = false;
    stage.props.add(i);
    i.userData.act = () => act();
  }
  const seats = Array.from({ length: N }, (_, i) => {
    const r = Math.floor(i / PER),
      a = Math.PI * (0.1 + (0.8 * (i % PER)) / (PER - 1)),
      R = 4.1 + r * 1.35;
    return { x: Math.cos(a) * R * 1.0, z: 1.4 - Math.sin(a) * R, y: 0.36 + r * 0.72, yaw: Math.PI / 2 - a };
  });
  const yaws = seats.map((s) => Math.atan2(-s.x, 3.6 - s.z));

  // the controller: a block with one flat square key
  const desk = new THREE.Group();
  desk.add(box(3.1, 0.8, 1.9, mat(INK, 0.3), 0, 0, 0, 0.2));
  const key = box(2.5, 0.42, 1.3, mat("#ff4b3e", 0.3), 0, 0.72, 0, 0.14);
  desk.add(key);
  const kt = print(2.4, 1.2, (g, W, H) =>
    words(g, "OPEN", W / 2, H * 0.52, H * 0.46, "#fff", { align: "center" }),
  ).mesh;
  kt.rotation.x = -Math.PI / 2;
  kt.position.set(0, 0.22, 0);
  key.add(kt);
  desk.position.set(0, 0, 2.6);
  desk.rotation.x = 0.0;
  desk.userData.act = () => act();
  stage.add(desk, 0.5);
  const name = tag("One controller", { size: 0.5 });
  name.position.set(0, 0, 4.1);
  stage.add(name, 0.6);
  const fifty = tag("50 sessions", { size: 0.62, bg: "#ff4b3e", fg: "#fff" });
  fifty.position.set(0, 4.3, -8.0);
  stage.add(fifty, 0.8, 0, -8);
  const users = tag("1M+ users in the queue", { size: 0.5, bg: INK, fg: "#fff" });
  users.position.set(2.4, 0, 6.8);
  stage.add(users, 0.7);

  // the crowd in the queue: runs along both sides towards the stands
  const body = keep(new THREE.CapsuleGeometry(0.13, 0.24, 2, 7));
  const crowd = new THREE.InstancedMesh(body, mat("#ffffff", 0.6), CROWD);
  crowd.frustumCulled = false;
  crowd.castShadow = true;
  stage.props.add(crowd);
  const rnd = rng(50),
    hue = ["#ffd23e", "#ffffff", "#ff8fb8", "#7fe3ff", "#ff7a3d"];
  const people = Array.from({ length: CROWD }, (_, i) => {
    crowd.setColorAt(i, c.set(hue[Math.floor(rnd() * 5)]));
    return {
      lane: (rnd() + rnd()) * 1.5 - 1.5,
      d: rnd(),
      sp: 0.7 + rnd() * 0.6,
      side: i % 2 ? 1 : -1,
      ph: rnd() * 6,
    };
  });

  let run = -1,
    press = 0,
    hop = 0,
    rush = 0,
    grow = 1;
  const wait = new THREE.Color("#c9d3ff"),
    go = new THREE.Color("#ffd23e"),
    won = new THREE.Color("#22c877");
  const seq = createSequence();
  const act = () => {
    run = 0;
    press = 1;
    step(0);
    sound.tone(240, { dur: 0.12, type: "triangle" });
    seq.play([
      [
        0.35,
        () => {
          step(1);
          hop = 1;
          sound.tone(520, { dur: 0.2 });
        },
      ],
      [
        0.8,
        () => {
          step(2);
          rush = 1;
          sound.noise({ dur: 1.6, freq: 700, gain: 0.12 });
        },
      ],
      [1.7, () => step(3)],
      [
        3.0,
        () => {
          step(4);
          hop = 1;
          sound.tone(784, { dur: 0.4 });
        },
      ],
    ]);
  };
  return {
    group: stage.group,
    pose: {
      at: [0, 1.4, -0.4],
      az: 0,
      el: 0.5,
      w: 22.6,
      h: 11.8,
      phone: { w: 18.6, h: 13.4, at: [0, 1.7, -0.4] },
    },
    unfold(k) {
      stage.unfold(k);
      const s = smooth(span(k, 0.5, 0.95));
      for (const i of [frame, bar, page, fill, crowd]) i.visible = s > 0.02;
      grow = s;
    },
    act,
    update(dt, t) {
      seq.update(dt);
      if (run >= 0) run += dt;
      press = Math.max(0, press - dt * 2.4);
      hop = Math.max(0, hop - dt * 2.2);
      rush = Math.max(0, rush - dt * 0.35);
      key.position.y = 0.93 - Math.sin(press * Math.PI) * 0.26;
      const jump = Math.sin(hop * Math.PI) * 0.5,
        p = run < 0 ? 0.12 : clamp(0.02 + smooth(span(run, 0.8, 3)) * 0.98);
      seats.forEach((s, i) => {
        P.set(s.x, s.y + 0.44 * grow + jump, s.z);
        Q.setFromEuler(E.set(-0.12 - jump * 0.25, yaws[i], 0, "YXZ"));
        M.compose(P, Q, S.setScalar(Math.max(0.001, grow)));
        frame.setMatrixAt(i, M);
        bar.setMatrixAt(i, L.makeTranslation(0, 0.35, 0.005).premultiply(M));
        page.setMatrixAt(i, L.makeTranslation(0, -0.06, 0.06).premultiply(M));
        page.setColorAt(i, p > 0.98 ? won : run >= 0 && run > 0.35 ? go : wait);
        L.makeScale(0.66 * p, 1, 1)
          .setPosition(-0.33 + 0.33 * p, -0.16, 0.08)
          .premultiply(M);
        fill.setMatrixAt(i, L);
      });
      for (const i of [frame, bar, page, fill]) i.instanceMatrix.needsUpdate = true;
      if (page.instanceColor) page.instanceColor.needsUpdate = true;
      const speed = 0.035 + rush * 0.22;
      people.forEach((h, i) => {
        h.d += dt * speed * h.sp;
        if (h.d > 1) h.d -= 1;
        const z = 9 - h.d * 15,
          x = h.side * (7.2 + (1 - h.d) * 1.6 + h.lane * (1.1 - h.d * 0.35));
        P.set(x, 0.32 + Math.abs(Math.sin(t * (4 + rush * 8) + h.ph)) * 0.14, z);
        Q.identity();
        crowd.setMatrixAt(
          i,
          M.compose(P, Q, S.setScalar(grow * 1.15 * Math.min(1, h.d * 12, (1 - h.d) * 12) + 0.001)),
        );
      });
      crowd.instanceMatrix.needsUpdate = true;
    },
  };
}
