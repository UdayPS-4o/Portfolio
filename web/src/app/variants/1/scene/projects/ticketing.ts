import * as THREE from "three";
import { PROJECT_FLOW } from "../../../_shared/story";
import {
  CREAM,
  INK,
  YELLOW,
  box,
  clamp,
  extrude,
  facing,
  flow,
  group,
  lerp,
  mark,
  mesh,
  own,
  paint,
  pop,
  rng,
  seg,
  sign,
  smooth,
  stage,
  touchable,
  type Ctx,
} from "../kit3d";
import type { Part } from "./part";

const T = [0, 1.4, 3.1, 4.9, 6.2],
  END = 8.2,
  FIFTY = 50;
const NAMES = PROJECT_FLOW.ticketing.map((s) => s.name);
const WAIT = new THREE.Color("#ffffff"),
  WON = new THREE.Color(YELLOW),
  EMPTY = new THREE.Color("#a48df0"),
  MIX = new THREE.Color();

/** Ticketing: one controller sends fifty browser windows over the crowd as one, and each takes a seat. */
export function ticketing(ctx: Ctx, root: THREE.Group, stop: number): Part {
  const r = rng(17),
    o = new THREE.Object3D();
  // the stadium: seats in a horseshoe around the stage
  const bowl = touchable(group(root, 0.9, 0, -2.4), () => run.start(3), "Stadium");
  const spots: THREE.Vector3[] = [],
    turnOf: number[] = [];
  for (let row = 0; row < 6; row++) {
    const R = 3.0 + row * 0.52,
      n = 24 + row * 4,
      step = new THREE.Shape();
    step.absarc(0, 0, R + 0.3, -0.35, Math.PI + 0.35, false);
    step.absarc(0, 0, R - 0.26, Math.PI + 0.35, -0.35, true);
    bowl.add(
      mesh(
        extrude(step, 0.34 + row * 0.4, 0.02, 40).rotateX(-Math.PI / 2),
        paint(row % 2 ? "#4a33a0" : "#5a40b8", 0.7),
      ),
    );
    for (let i = 0; i < n; i++) {
      const a = -0.28 + ((Math.PI + 0.56) * i) / (n - 1);
      spots.push(new THREE.Vector3(Math.cos(a) * R, 0.42 + row * 0.4, -Math.sin(a) * R));
      turnOf.push(-a + Math.PI / 2);
    }
  }
  const seats = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.28, 0.26, 0.24).translate(0, 0.13, 0),
    own("#ffffff", { roughness: 0.5 }),
    spots.length,
  );
  spots.forEach((p, i) => {
    o.position.copy(p);
    o.rotation.set(0, turnOf[i], 0);
    o.updateMatrix();
    seats.setMatrixAt(i, o.matrix);
    seats.setColorAt(i, EMPTY);
  });
  seats.castShadow = true;
  bowl.add(seats);
  bowl.add(
    mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.24, 48), paint("#ff8f5a", 0.6), 0, 0.12, 0),
    box(1.6, 0.9, 0.24, paint(CREAM), 0, 0.68, -0.6, 0.06),
  );
  for (const x of [-0.95, 0.95]) bowl.add(box(0.3, 1.3, 0.3, paint(INK), x, 0.88, -0.6, 0.06));

  // the gate that opens at the on-sale moment
  const gate = touchable(group(root, 0.9, 0, 0.55), () => run.start(3), NAMES[3]);
  const doors = Array.from({ length: 6 }, (_, i) => {
    gate.add(box(0.16, 0.95, 0.3, paint(INK), -3.0 + i * 1.2, 0.47, 0, 0.04));
    const d = box(0.94, 0.6, 0.12, paint("#ff5d4d", 0.45), -2.4 + i * 1.2, 0.42, 0, 0.05);
    if (i < 5) gate.add(d);
    return d;
  });

  // the crowd
  const PEOPLE = ctx.soft ? 420 : 760,
    crowd = new THREE.InstancedMesh(
      new THREE.CapsuleGeometry(0.085, 0.16, 3, 8).translate(0, 0.17, 0),
      own("#ffffff", { roughness: 0.7 }),
      PEOPLE,
    );
  crowd.castShadow = !ctx.soft;
  crowd.frustumCulled = false;
  const folk = Array.from({ length: PEOPLE }, (_, i) => {
    crowd.setColorAt(
      i,
      MIX.set(["#d9ccff", "#ffffff", "#ffb3a1", "#8fd9ff", "#bfa9ff"][Math.floor(r() * 5)]),
    );
    const z = 1.0 + Math.pow(r(), 0.8) * 3.0;
    return { x: 0.9 + (r() - 0.5) * (6.4 + z * 1.1), z, p: r() * 6, far: 3 + r() * 5 };
  });
  root.add(crowd);

  // the controller: one slab, one start
  const ctl = touchable(group(root, -4.9, 0, 2.0), () => run.start(0), NAMES[0]);
  ctl.add(box(1.9, 0.5, 1.6, paint(INK, 0.4), 0, 0.25, 0, 0.14));
  const go = group(ctl, 0, 0.56, 0),
    play = new THREE.Shape();
  go.add(box(1.4, 0.2, 1.1, paint(YELLOW, 0.4), 0, 0, 0, 0.09));
  play.moveTo(-0.2, -0.27);
  play.lineTo(0.3, 0);
  play.lineTo(-0.2, 0.27);
  go.add(mesh(extrude(play, 0.05, 0.02).rotateX(-Math.PI / 2), paint(INK), 0, 0.1, 0));

  // fifty browser windows that move as one
  const wins = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.44, 0.34, 0.05),
      own("#ffffff", { roughness: 0.4 }),
      FIFTY,
    ),
    bars = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.44, 0.08, 0.06).translate(0, 0.135, 0),
      paint(INK),
      FIFTY,
    );
  wins.castShadow = true;
  wins.frustumCulled = bars.frustumCulled = false;
  for (let i = 0; i < FIFTY; i++) wins.setColorAt(i, WAIT);
  root.add(wins, bars);
  const goal = Array.from({ length: FIFTY }, (_, i) => 40 + ((i * 37) % (spots.length - 44)));

  // the monitor: the same fifty, as a board
  const mon = touchable(group(root, -4.3, 0, -1.9), () => run.start(4), NAMES[4]);
  mon.rotation.y = 0.3;
  mon.add(
    box(3.1, 2.0, 0.16, paint(INK, 0.35), 0, 2.0, 0, 0.08),
    box(0.3, 1.1, 0.2, paint(INK), 0, 0.5, -0.05, 0.05),
  );
  const lamps = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.22, 0.24, 0.05),
    own("#ffffff", { roughness: 0.4 }),
    FIFTY,
  );
  for (let i = 0; i < FIFTY; i++) {
    o.position.set(-1.24 + (i % 10) * 0.276, 2.62 - Math.floor(i / 10) * 0.31, 0.1);
    o.rotation.set(0, 0, 0);
    o.updateMatrix();
    lamps.setMatrixAt(i, o.matrix);
    lamps.setColorAt(i, EMPTY);
  }
  mon.add(lamps);

  const tags = NAMES.map((n, i) => {
    const s = sign(ctx, n, { h: 0.46, bg: i === 1 ? YELLOW : CREAM, fg: INK, post: i === 2 ? 0.75 : 0 });
    s.rotation.x = -0.45;
    s.position.set(
      ...(
        [
          [-4.9, 0.06, 3.3],
          [0, 0, 0],
          [0.9, 0.06, 4.5],
          [5.2, 0.06, 0.9],
          [-4.3, 3.1, -1.9],
        ] as [number, number, number][]
      )[i],
    );
    root.add(s);
    return s;
  });
  facing(tags, -0.26);
  const run = flow(ctx, stop, T, END),
    centre = new THREE.Vector3();
  return {
    pose: { at: [0.2, 1.1, 0.35], yaw: -0.26, pitch: 0.56, box: [12.6, 8.4] },
    hits: () => [ctl, gate, bowl, mon],
    act: (k) => run.start(k),
    update(dt, t, here) {
      const u = run.tick(dt, here),
        done = u < -0.02;
      go.position.y = 0.56 - Math.sin(clamp((u - 0.35) / 0.4) * Math.PI) * 0.14;
      const open = seg(u, 4.95, 5.2) * (1 - seg(u, END + 1, END + 1.8));
      doors.forEach((d, i) => (d.rotation.y = open * (i % 2 ? 1.35 : -1.35)));
      const surge = seg(u, 2.9, 4.4) * (1 - seg(u, END + 1, END + 2));
      folk.forEach((f, i) => {
        o.position.set(
          f.x,
          Math.abs(Math.sin(t * 5 + f.p)) * 0.07 * (0.4 + surge),
          f.z + (1 - surge) * f.far * 0.55,
        );
        o.rotation.set(0, f.p, 0);
        o.scale.setScalar(1);
        o.updateMatrix();
        crowd.setMatrixAt(i, o.matrix);
      });
      crowd.instanceMatrix.needsUpdate = true;
      // the formation: out of the controller, over the queue, through the gate
      const a = seg(u, 1.4, 2.7),
        b = seg(u, 3.1, 4.8),
        c = seg(u, 4.95, 6);
      centre.set(
        lerp(lerp(-2.6, 0.9, a), 0.9, b),
        2.55 + c * 1.1 + Math.sin(t * 1.8) * 0.05,
        lerp(lerp(2.6, 2.5, a), 1.6, b) - c * 2.3,
      );
      for (let i = 0; i < FIFTY; i++) {
        const col = i % 10,
          row = Math.floor(i / 10),
          out = clamp((u - 1.25 - i * 0.018) / 0.75),
          e = smooth(out),
          land = clamp((u - 5.7 - ((i * 7) % 50) * 0.022) / 0.8),
          g = smooth(land),
          q = spots[goal[i]];
        const x = lerp(-4.9, centre.x + (col - 4.5) * 0.53, e),
          y = lerp(0.6, centre.y + (2 - row) * 0.42, e) + Math.sin(Math.PI * out) * 0.8,
          z = lerp(2.0, centre.z + (row - 2) * 0.16, e);
        const X = lerp(x, 0.9 + q.x, g),
          Y = lerp(y, q.y + 0.42, g) + Math.sin(Math.PI * land) * 0.7,
          Zz = lerp(z, -2.4 + q.z, g);
        o.position.set(done ? 0.9 + q.x : X, done ? q.y + 0.42 : Y, done ? -2.4 + q.z : Zz);
        o.rotation.set(-0.35 * (1 - g), 0, 0);
        o.scale.setScalar(done ? 1 : Math.max(0.001, pop(u, 1.25 + i * 0.018, 0.4)));
        o.updateMatrix();
        wins.setMatrixAt(i, o.matrix);
        bars.setMatrixAt(i, o.matrix);
        const k = done ? 1 : land >= 1 ? 1 : 0;
        MIX.copy(WAIT).lerp(WON, k);
        wins.setColorAt(i, MIX);
        MIX.copy(EMPTY).lerp(WON, k);
        seats.setColorAt(goal[i], MIX);
        lamps.setColorAt(i, k ? WON : out > 0 ? WAIT : EMPTY);
      }
      for (const m of [wins, bars]) m.instanceMatrix.needsUpdate = true;
      for (const m of [wins, seats, lamps]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
      tags[1].position.set(centre.x, centre.y + 1.22, centre.z);
      const fifty = done ? 0 : pop(u, 2.3, 0.4) * (1 - seg(u, 5.6, 5.9));
      const now = u < T[1] ? 0 : u < T[2] ? 1 : u < T[3] ? 2 : u < T[4] ? 3 : 4;
      mark(tags, now, dt);
      tags[1].scale.setScalar(Math.max(0.001, fifty * (stage.tall ? 2 : 1.2)));
    },
  };
}
