/* Tradyon: a carton of trade data. A question goes in, three workflow steps pass it on, the carton pours an answer chart. */
import * as THREE from "three";
import { damp, rng, smooth, span } from "../../../_shared/kit";
import { arc } from "../kit";
import { createFlight, createSequence, createStage } from "../stage";
import type { Ctx, StageSet } from "../types";

const COLS = 6,
  MAX = 10,
  SIZE = 0.82,
  TALL = 0.5;
const TINT = ["#ffd23e", "#ff7a3d", "#ffffff", "#2b4bff", "#ff5ba6", "#12333a"];

export function createTradyon({ kit, sound, step }: Ctx): StageSet {
  const stage = createStage(kit, {
    floor: "#19b981",
    wall: "#2cc48f",
    word: { text: "TRADYON", ink: "#56d8ab", span: [0.44, 0.97] },
  });
  const { mat, box, mesh, keep, tag, print, words, round } = kit;

  // the answer: a chat bubble lying on the floor, the chart stands on it
  const bubble = (w: number, d: number, tail: number) => {
    const s = new THREE.Shape(),
      r = 0.7,
      a = w / 2,
      b = d / 2;
    s.moveTo(-a + r, -b);
    s.lineTo(a - r, -b);
    s.quadraticCurveTo(a, -b, a, -b + r);
    s.lineTo(a, b - r);
    s.quadraticCurveTo(a, b, a - r, b);
    s.lineTo(-a + r, b);
    s.quadraticCurveTo(-a, b, -a, b - r);
    s.lineTo(-a, -b + 1.6);
    s.lineTo(-a - tail, -b + 0.2);
    s.lineTo(-a + r, -b);
    return keep(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.36,
        bevelEnabled: true,
        bevelSize: 0.06,
        bevelThickness: 0.06,
        bevelSegments: 3,
      }),
    );
  };
  const plate = mesh(bubble(7.6, 4, 1.1), mat("#ffffff", 0.45), 3.1, 0.06, 0.6);
  plate.rotation.x = -Math.PI / 2;
  stage.add(plate, 0.2);
  const answer = tag("Answer, with a chart", { size: 0.44, bg: "#12333a", fg: "#fff" });
  answer.position.set(2.5, 0, 3.5);
  stage.add(answer, 0.5);

  // the carton, tilted to pour
  const carton = new THREE.Group();
  const body = new THREE.Group();
  const green = mat("#fff6e2", 0.45);
  body.add(box(2.7, 3.6, 2.5, green, 0, 0, 0, 0.08));
  const roof = keep(
    new THREE.ExtrudeGeometry(
      new THREE.Shape([
        new THREE.Vector2(-1.25, 0),
        new THREE.Vector2(1.25, 0),
        new THREE.Vector2(0.05, 1.15),
        new THREE.Vector2(-0.05, 1.15),
      ]),
      { depth: 2.7, bevelEnabled: false },
    ),
  );
  roof.translate(0, 0, -1.35);
  roof.rotateY(Math.PI / 2);
  body.add(mesh(roof, mat("#ff7a3d", 0.4), 0, 3.6, 0), box(2.7, 0.5, 0.14, "#ffd23e", 0, 4.68, 0, 0.04));
  const art = print(2.6, 3.4, (c, W, H) => {
    words(c, "BigQuery", W / 2, H * 0.17, W * 0.17, "#12333a", { align: "center" });
    words(c, "trade data", W / 2, H * 0.29, W * 0.115, "#12333a", { align: "center", body: true });
    [0.3, 0.52, 0.4, 0.6, 0.46].forEach((k, i) =>
      round(c, W * (0.11 + i * 0.16), H * (0.94 - k * 0.9), W * 0.12, H * k * 0.9, 10, TINT[i === 2 ? 5 : i]),
    );
  }).mesh;
  art.position.set(0, 1.8, 1.265);
  body.add(art);
  body.position.y = -1.8;
  carton.add(body);
  carton.position.set(-3.6, 5, -1.7);
  carton.userData.act = () => act();
  stage.add(carton, 0.05);
  const stand = box(2.2, 2.1, 2, mat("#0c7f57", 0.5), -4.6, 0, -1.7, 0.2);
  stage.add(stand, 0);

  // the question and the steps it passes
  const question = new THREE.Group();
  const qb = tag("A question about\nglobal trade", {
    size: 0.5,
    bg: "#2b4bff",
    fg: "#fff",
    body: true,
    deep: 0.3,
  });
  question.add(qb);
  question.position.set(-5.5, 2.0, 1.4);
  stage.add(question, 0.4);
  question.userData.act = () => act();
  const steps = [0, 1, 2].map((i) => {
    const b = box(0.95, 0.95, 0.95, "#ffd23e", -5.9 + i * 1.25, 0, 2.3, 0.16);
    stage.add(b, 0.5 + i * 0.12);
    return { b, v: 0, y: 0 };
  });
  const dify = tag("Dify workflow", { size: 0.44, bg: "#fff" });
  dify.position.set(-4.65, 0, 3.4);
  stage.add(dify, 0.7);
  const query = mesh(keep(new THREE.SphereGeometry(0.3, 24, 16)), mat("#2b4bff", 0.2));
  query.visible = false;
  stage.props.add(query);
  const fly = createFlight(query, 1.6);

  // the bars are stacks of slabs that fall out of the carton
  const slabs = new THREE.InstancedMesh(
    kit.boxGeo(SIZE, TALL * 0.94, SIZE, 0.09, 1),
    mat("#ffffff", 0.35),
    COLS * MAX,
  );
  slabs.castShadow = slabs.receiveShadow = true;
  slabs.frustumCulled = false;
  const tint = new THREE.Color();
  for (let i = 0; i < COLS * MAX; i++) slabs.setColorAt(i, tint.set(TINT[Math.floor(i / MAX)]));
  stage.props.add(slabs);
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    E = new THREE.Euler(),
    P = new THREE.Vector3(),
    S = new THREE.Vector3();
  let heights = [4, 7, 5, 9, 6, 8],
    old = heights.slice(),
    pour = 9,
    tilt = 0.5,
    want = 0.5;
  const r = rng(5);
  const act = () => {
    old = heights;
    heights = heights.map(() => 3 + Math.floor(r() * 7.9));
    step(0);
    fly.go({ x: -5.5, y: 2.6, z: 1.8 }, { x: steps[0].b.position.x, y: 1.2, z: 2.3 }, 0.55, 1.4);
    const hop = (i: number) => () => {
      steps[i].v = 7;
      step(1);
      sound.tone(440 + i * 110, { dur: 0.14 });
      const to = steps[i + 1]?.b.position;
      fly.go(
        { x: steps[i].b.position.x, y: 1.2, z: 2.3 },
        to ? { x: to.x, y: 1.2, z: 2.3 } : { x: -3.6, y: 6, z: -1.2 },
        0.42,
        to ? 0.8 : 1.6,
      );
    };
    seq.play([
      [0.55, hop(0)],
      [0.98, hop(1)],
      [1.4, hop(2)],
      [
        1.85,
        () => {
          query.visible = false;
          want = 1.62;
          step(2);
          pour = 0;
          sound.noise({ dur: 1.2, freq: 1200, gain: 0.12 });
        },
      ],
      [3.1, () => step(3)],
      [
        3.9,
        () => {
          want = 0.5;
          step(4);
          sound.tone(660, { dur: 0.4 });
        },
      ],
    ]);
  };
  const seq = createSequence();
  return {
    group: stage.group,
    word: stage.word,
    pose: {
      at: [-0.2, 3.1, 0.4],
      az: -0.2,
      el: 0.17,
      w: 15.6,
      h: 8.6,
      phone: { w: 14.8, h: 8.6, at: [-0.1, 3.3, 0] },
    },
    unfold: stage.unfold,
    act,
    update(dt, t) {
      seq.update(dt);
      fly.update(dt);
      pour += dt;
      tilt = damp(tilt, want, 5, dt);
      carton.rotation.z = -tilt + (want > 1 ? Math.sin(t * 22) * 0.03 : Math.sin(t * 1.3) * 0.02);
      for (const s of steps) {
        s.v += (-140 * s.y - 9 * s.v) * dt;
        s.y += s.v * dt;
        s.b.position.y = 0.475 + Math.max(-0.1, s.y);
        s.b.rotation.y = s.y * 1.2;
      }
      question.rotation.z = Math.sin(t * 1.6) * 0.025;
      for (let i = 0; i < COLS * MAX; i++) {
        const c = Math.floor(i / MAX),
          k = i % MAX,
          x = 0.25 + c * 1.14,
          y = 0.5 + TALL * (k + 0.5);
        const fresh = pour < 4,
          go = 0.15 + k * 0.13 + c * 0.05,
          f = fresh ? span(pour, go, go + 0.55) : 1;
        const gone = fresh ? 1 - span(pour, 0, 0.12) : 0;
        if (f <= 0 && k < old[c] && gone > 0) S.setScalar(gone);
        else S.setScalar(k < heights[c] && f > 0 ? Math.min(1, f * 4) : 0.0001);
        if (f > 0 && f < 1) {
          P.set(-1.7 + (x + 1.7) * f, 5.2 + (y - 5.2) * f * f + arc(f) * 0.6, -1.5 + 2.1 * smooth(f));
          Q.setFromEuler(E.set((1 - f) * 5, c, (1 - f) * 4));
        } else {
          P.set(x, y, 0.6);
          Q.identity();
        }
        slabs.setMatrixAt(i, M.compose(P, Q, S));
      }
      slabs.instanceMatrix.needsUpdate = true;
    },
  };
}
