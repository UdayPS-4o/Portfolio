import * as THREE from "three";
import { rng, smooth } from "../../../_shared/kit";
import { ITEM } from "../crowd";
import { C, place, type Build } from "../kit";
import { formation, paint } from "../shapes";
import { route } from "./motion";

const DAYS = 6,
  ROWS = 4,
  CELL = 5.4;
/** A closed gate with everybody waiting at it, and one clean line that goes straight through to the calendar. */
export const ehr: Build = (kit, root) => {
  const az = 0.3,
    r = rng(81),
    waiting = 330,
    queue = 36,
    booked = DAYS * ROWS,
    crowd = formation(waiting + queue + booked);
  /* the wall */
  const wall = (x: number, w: number) => {
    const m = kit.block(w, 7.4, 2.6, "#0f6fae", 0.3);
    m.position.set(x, 3.7, 0);
    root.add(m);
  };
  root.add(kit.flat(kit.rrect(84, 40, 6, 0, 21), C.butter)); // the ground behind the wall
  wall(-30.4, 19);
  wall(5.4, 15.6);
  wall(31.6, 18.6);
  const top = kit.block(28, 2, 3, "#0f6fae", 0.3);
  top.position.set(-10, 9, 0);
  root.add(top);
  for (const x of [-21.6, -1.7]) {
    const p = kit.block(2.6, 11, 3.6, "#0b5588", 0.3);
    p.position.set(x, 5.5, 0);
    root.add(p);
  }
  for (let i = 0; i < 11; i++) {
    const bar = kit.block(0.7, 8, 0.7, C.ink, 0.12);
    bar.position.set(-19.6 + i * 1.59, 4, 0);
    root.add(bar);
  }
  for (const y of [2, 6]) {
    const bar = kit.block(18, 0.7, 0.9, C.ink, 0.12);
    bar.position.set(-11.6, y, 0);
    root.add(bar);
  }
  root.add(
    place(kit.sign("Screens only", { bg: C.tomato, fg: C.white, size: 2.1, post: 0 }), -11.6, 9.4, 1.7, 0),
  );
  /* the API line */
  root.add(kit.flat(kit.rrect(5, 44, 0.6, 17.7, 2), C.leaf));
  const arch = kit.block(9.4, 2.4, 3.4, C.leaf, 0.3);
  arch.position.set(17.7, 8.6, 0);
  root.add(arch);
  for (const s of [-1, 1]) {
    const p = kit.block(1.6, 8, 3.4, C.leaf, 0.25);
    p.position.set(17.7 + s * 3.9, 4, 0);
    root.add(p);
  }
  root.add(place(kit.sign("API", { bg: C.leaf, fg: C.white, size: 2.6, post: 0 }), 17.7, 9.5, 0, 0));
  /* the calendar beyond the wall */
  const cells: { mat: THREE.MeshStandardMaterial; mesh: THREE.Mesh; x: number; z: number }[] = [],
    x0 = -8,
    z0 = -8;
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < DAYS; i++) {
      const mesh = kit.slab(kit.rrect(CELL - 0.5, CELL - 0.5, 0.7), 0.7, C.white, 0.12),
        mat = kit.keep(
          new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.6, envMapIntensity: 0.35 }),
        );
      mesh.material = mat;
      const x = x0 + (i - (DAYS - 1) / 2) * CELL,
        z = z0 - j * CELL * 0.95;
      mesh.position.set(x, 0, z);
      root.add(mesh);
      cells.push({ mat, mesh, x, z });
      const day = kit.word(String(j * DAYS + i + 1), 1.7, "#8d96b8");
      day.position.set(-1.35, 0.73, -1.3);
      mesh.add(day);
    }
  root.add(
    place(
      kit.sign("Appointments", { bg: C.white, size: 2.4, post: 2 }),
      x0,
      null,
      z0 - ROWS * CELL * 0.95 + 0.6,
      az,
    ),
  );
  const lane = cells.map((c) =>
    route([
      [17.7, 18],
      [17.7, 4],
      [17.7, -5],
      [15, c.z],
      [c.x + 3, c.z],
      [c.x, c.z],
    ]),
  );
  const spot: [number, number][] = [];
  for (let k = 0; k < waiting; k++) {
    // a half circle of people pressed against the gate
    const a = r() * Math.PI,
      d = 2.4 + Math.sqrt(r()) * 14;
    spot.push([-11.6 + Math.cos(a) * d * 1.05, 1.6 + Math.sin(a) * d]);
    paint(crowd, k, [C.tomato, C.coral, C.white, "#7a2a4a"][k % 4]);
    crowd.r[k] = Math.atan2(-11.6 - spot[k][0], -spot[k][1]);
  }
  for (let k = 0; k < queue + booked; k++) paint(crowd, waiting + k, k % 3 ? C.leaf : C.lime);
  const on = new THREE.Color("#7fe0a4"),
    off = new THREE.Color(C.white);
  let epoch = 0,
    time = 0,
    speed = 1,
    clock = 6;
  const EVERY = 0.55,
    TRIP = 2.6;
  return {
    crowd,
    cam: { at: [-1.5, 1.6, -2.6], az, el: 0.7, w: 56, h: 46 },
    rogue: { reach: 36, z: 22 },
    update({ t, dt }) {
      time = t;
      if (time - epoch > 6) speed = 1;
      clock += dt * speed;
      const whole = booked * EVERY + TRIP + 3.5;
      if (clock > whole) clock = 0;
      for (let k = 0; k < waiting; k++) {
        const push = Math.max(0, Math.sin(t * 1.9 + spot[k][0] * 0.3)) * 0.3;
        crowd.x[k] = spot[k][0] + Math.sin(t * 0.7 + k) * 0.35;
        crowd.z[k] = spot[k][1] - push + 0.8;
        crowd.arm[k] = (k * 7 + Math.floor(t * 0.8)) % 23 === 0 ? 1 : 0;
      }
      for (let q = 0; q < queue; q++) {
        const k = waiting + q,
          s = (q * 0.9 + 30 - ((t * 1.6) % 0.9)) as number;
        crowd.x[k] = 17.7 + (q % 2 ? 0.8 : -0.8);
        crowd.z[k] = 5 + (s - 30) * 0.62;
        crowd.r[k] = Math.PI;
      }
      for (let q = 0; q < booked; q++) {
        const k = waiting + queue + q,
          a = clock - q * EVERY,
          u = smooth(a / TRIP),
          p = lane[q].at(u * lane[q].length);
        crowd.jump[k] = a < 0 ? 1 : 0;
        crowd.x[k] = p.x;
        crowd.z[k] = p.z;
        crowd.y[k] = u > 0.94 ? 0.7 : 0;
        crowd.r[k] = u > 0.97 ? 0.3 : p.r;
        crowd.s[k] = a < 0 ? 0 : 1.75;
        crowd.item[k] = u < 0.97 ? ITEM.sheet : 0;
        crowd.arm[k] = u < 0.97 || a < TRIP + 0.8 ? 1 : 0;
        const c = cells[q],
          lit = a > TRIP * 0.86 ? 1 : 0;
        c.mat.color.lerpColors(off, on, lit);
        c.mesh.position.y = lit && a < TRIP + 0.35 ? -0.3 : 0;
      }
    },
    act() {
      speed = 4;
      epoch = time;
      if (clock > booked * EVERY) clock = 0;
      return "Booked by calls. The gate stays closed.";
    },
    who: (k) =>
      k < waiting
        ? "Waiting to click through the screens."
        : k < waiting + queue
          ? "A request in the right format, signed in."
          : "One appointment, booked with 0 UI steps.",
  };
};
