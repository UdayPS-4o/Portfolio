import * as THREE from "three";
import { PROJECT_FLOW } from "../../../_shared/story";
import {
  CREAM,
  INK,
  RED,
  YELLOW,
  box,
  clamp,
  extrude,
  facing,
  flow,
  group,
  grow,
  hop,
  lerp,
  mark,
  mesh,
  own,
  paint,
  pop,
  rounded,
  seg,
  sign,
  touchable,
  words,
  type Ctx,
} from "../kit3d";
import type { Part } from "./part";

const T = [0, 1.7, 3.3, 4.8, 6.3],
  END = 8;
const NAMES = PROJECT_FLOW.ehr.map((s) => s.name);
const BITS = ["#e2402f", "#f7b92e", "#2b9c8a", "#3f6df0", "#8b5cd6", "#ff8f5a"];

const WRAP = 0.95, // x of the place where the call is wrapped
  MAKE = 2.35; // and where the patient is made

/** EHR: scrambled requests leave a clinic, are put in order, wrapped as an API call, and book a day in the calendar. */
export function ehr(ctx: Ctx, root: THREE.Group, stop: number): Part {
  // the clinic whose software only has screens
  const clinic = touchable(group(root, -4.25, 0, -0.9), () => run.start(0), NAMES[0]),
    house = group(clinic);
  house.scale.setScalar(1.28);
  house.add(
    box(2.7, 2.5, 2.1, paint("#ffffff", 0.6), 0, 1.25, 0, 0.1),
    box(2.9, 0.2, 2.3, paint("#2b9c8a"), 0, 2.55, 0, 0.07),
  );
  house.add(
    box(0.34, 1.05, 0.16, paint(RED, 0.4), 0, 3.25, 0.3, 0.05),
    box(1.05, 0.34, 0.16, paint(RED, 0.4), 0, 3.25, 0.3, 0.05),
  );
  for (let i = 0; i < 6; i++)
    house.add(
      box(
        0.56,
        0.5,
        0.05,
        paint("#9fd4e6", 0.3),
        -0.8 + (i % 3) * 0.8,
        1.85 - Math.floor(i / 3) * 0.72,
        1.06,
        0.03,
      ),
    );
  house.add(box(0.7, 0.72, 0.08, paint(INK), 0, 0.36, 1.06, 0.03));

  // the closed route: a pile of form windows, switched off
  const forms = group(root, -4.5, 0, 2.95);
  for (let i = 0; i < 4; i++) {
    const f = group(forms, i * 0.42, 0, -i * 0.12);
    f.add(
      box(1.35, 1.0, 0.07, paint("#8fb6bd", 0.8), 0, 0.52, 0, 0.05),
      box(1.2, 0.14, 0.02, paint("#6f979f"), 0, 0.88, 0.045, 0.01),
      box(1.0, 0.1, 0.02, paint("#b9d5d9"), 0, 0.6, 0.045, 0.01),
      box(1.0, 0.1, 0.02, paint("#b9d5d9"), 0, 0.4, 0.045, 0.01),
    );
  }
  const zero = sign(ctx, "0 UI steps", { h: 0.42, bg: RED, fg: "#ffffff" });
  zero.position.set(0.55, 0.06, 0.75);
  zero.rotation.x = -0.5;
  forms.add(zero);

  // Decode: a comb that sorts what comes through
  const comb = touchable(group(root, -1.3, 0, 0.35), () => run.start(1), NAMES[1]);
  comb.add(
    box(0.3, 2.0, 0.34, paint("#3f6df0", 0.4), 0, 1, -1.15, 0.08),
    box(0.3, 2.0, 0.34, paint("#3f6df0", 0.4), 0, 1, 1.15, 0.08),
    box(0.34, 0.36, 2.64, paint("#3f6df0", 0.4), 0, 2.05, 0, 0.1),
  );
  for (let i = 0; i < 6; i++)
    comb.add(box(0.14, 0.62, 0.07, paint(YELLOW, 0.4), 0, 1.66, -0.75 + i * 0.3, 0.02));

  const bits = Array.from({ length: 12 }, (_, i) => {
    const m = box(0.34, 0.34, 0.34, paint(BITS[i % 6], 0.35), 0, 0, 0, 0.07);
    root.add(m);
    return m;
  });
  // Wrap: a clear case with a key
  const caps = group(root);
  const shell = mesh(
    extrude(rounded(2.5, 0.95, 0.4), 0.7, 0.05),
    own("#4aa8e8", { transparent: true, opacity: 0.42, roughness: 0.1, depthWrite: false }),
    0,
    0,
    -0.35,
  );
  shell.castShadow = false;
  caps.add(
    shell,
    box(0.36, 1.12, 0.92, paint(INK), -0.95, 0, 0, 0.06),
    box(0.36, 1.12, 0.92, paint(INK), 0.95, 0, 0, 0.06),
  );
  const api = words(ctx, "API", 0.42, INK, true);
  api.position.set(0, 0.62, 0);
  const front = words(ctx, "API", 0.62, "#ffffff");
  front.position.set(0, 0, 0.44);
  caps.add(api, front);
  root.add(
    box(2.9, 0.1, 1.35, paint("#ffffff", 0.7), WRAP, 0.05, 0.35, 0.05),
    box(2.1, 0.1, 1.0, paint("#ffffff", 0.7), MAKE, 0.05, 2.7, 0.05),
  );

  // Create: the patient, as a card
  const card = touchable(group(root, MAKE, 0, 2.7), () => run.start(3), NAMES[3]);
  const patient = group(card, 0, 0.92, 0);
  patient.rotation.x = -0.3;
  patient.add(
    box(1.85, 1.45, 0.12, paint("#ffffff", 0.5), 0, 0, 0, 0.08),
    box(1.85, 0.2, 0.14, paint("#3f6df0", 0.5), 0, 0.66, 0.01, 0.06),
  );
  // what the call fills in on the empty card
  const blank = paint("#dbe9ec", 0.8);
  patient.add(
    mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 28).rotateX(Math.PI / 2), blank, -0.45, 0, 0.07, false),
  );
  for (const y of [0.18, -0.06, -0.28]) patient.add(box(0.66, 0.1, 0.02, blank, 0.36, y, 0.065, 0.008));
  const filled = group(patient, 0, -0.08, 0);
  filled.add(
    mesh(new THREE.SphereGeometry(0.2, 22, 16), paint("#ff8f5a", 0.4), -0.45, 0.2, 0.14),
    mesh(new THREE.SphereGeometry(0.33, 22, 12, 0, 6.3, 0, 1.5), paint("#2b9c8a", 0.4), -0.45, -0.38, 0.12),
    box(0.66, 0.11, 0.03, paint(INK), 0.36, 0.26, 0.07, 0.01),
    box(0.5, 0.09, 0.03, paint("#9ab4bb"), 0.28, 0.02, 0.07, 0.01),
    box(0.58, 0.09, 0.03, paint("#9ab4bb"), 0.32, -0.2, 0.07, 0.01),
  );

  // Schedule: the calendar, the biggest thing here
  const cal = touchable(group(root, 4.05, 0, -0.5), () => run.start(4), NAMES[4]);
  cal.rotation.y = -0.18;
  const leaf = group(cal, 0, 2.42, 0);
  leaf.scale.setScalar(1.18);
  leaf.rotation.x = -0.12;
  leaf.add(
    box(4.1, 3.9, 0.3, paint("#ffffff", 0.55), 0, 0, 0, 0.14),
    box(4.1, 0.85, 0.36, paint(RED, 0.45), 0, 1.55, 0.02, 0.14),
  );
  for (const x of [-1.2, 1.2]) leaf.add(box(0.2, 0.62, 0.2, paint(INK), x, 2.0, 0.08, 0.08));
  const head = words(ctx, "Appointments", 0.52, "#ffffff");
  head.position.set(0, 1.5, 0.21);
  leaf.add(head);
  const days = Array.from({ length: 20 }, (_, i) => {
    const d = box(
      0.62,
      0.52,
      0.1,
      paint(i % 7 === 2 || i === 15 ? "#bfe3da" : "#e9f3f4", 0.6),
      -1.5 + (i % 5) * 0.75,
      0.72 - Math.floor(i / 5) * 0.65,
      0.19,
      0.06,
    );
    leaf.add(d);
    return d;
  });
  const slot = group(leaf, 0, -0.58, 0.3);
  slot.add(box(0.74, 0.62, 0.22, paint("#2b9c8a", 0.35), 0, 0, 0, 0.08));
  const tick = new THREE.Shape();
  [
    [-0.2, 0.02],
    [-0.07, -0.12],
    [0.22, 0.18],
    [0.16, 0.25],
    [-0.07, 0.02],
    [-0.14, 0.09],
  ].forEach(([x, y], i) => (i ? tick.lineTo(x, y) : tick.moveTo(x, y)));
  slot.add(mesh(extrude(tick, 0.04, 0.012), paint("#ffffff"), 0, -0.05, 0.11));

  const tags = NAMES.map((n, i) => {
    const s = sign(ctx, n, { h: 0.44, bg: INK, fg: CREAM });
    s.rotation.x = -0.5;
    s.position.set(
      ...(
        [
          [-4.25, 0.06, 1.15],
          [-1.3, 0.06, 2.0],
          [0.55, 0.06, 1.35],
          [MAKE, 0.06, 3.65],
          [5.0, 0.06, 1.3],
        ] as [number, number, number][]
      )[i],
    );
    root.add(s);
    return s;
  });
  facing(tags, -0.2);
  const run = flow(ctx, stop, T, END),
    order = [4, 0, 9, 2, 11, 6, 1, 8, 3, 10, 5, 7];
  return {
    pose: { at: [0.1, 1.55, 0.7], yaw: -0.2, pitch: 0.46, box: [12.9, 8.0] },
    hits: () => [clinic, comb, card, cal],
    act: (k) => run.start(k),
    update(dt, t, here) {
      const u = run.tick(dt, here);
      bits.forEach((b, i) => {
        // in a tumble before the comb, in two tidy rows behind it
        const a = 0.25 + order[i] * 0.09,
          f = clamp((u - a) / 1.5),
          g = seg(u, 1.75 + i * 0.05, 2.75 + i * 0.05),
          wild = 1 - g;
        const x0 = lerp(-3.0, -1.8, f),
          y0 = 0.75 + Math.sin(i * 2.4 + t * 2.3) * 0.42,
          z0 = 0.35 + Math.cos(i * 1.7 + t * 1.9) * 0.62,
          col = i % 6,
          row = i < 6 ? 0 : 1;
        b.position.set(
          lerp(x0, WRAP - 0.98 + col * 0.39, g),
          lerp(y0, 0.62 + row * 0.38, g),
          lerp(z0, 0.35, g),
        );
        b.rotation.set(wild * (t * 2 + i), wild * (t * 1.6 + i * 2), 0);
        const fly = seg(u, 4.65, 5.1);
        b.position.y += fly * 0.3;
        grow(b, pop(u, a, 0.35) * (1 - seg(u, 4.75, 5.05)));
      });
      hop(caps, [WRAP, 2.3 + Math.sin(t * 1.7) * 0.07, 0.35], [WRAP, 0.82, 0.35], seg(u, 3.35, 3.95), 0);
      if (u > 5) hop(caps, [WRAP, 0.82, 0.35], [3.7, 2.4, 0.6], seg(u, 6.3, 6.95), 0.8);
      if (u > 7.4 || u < -0.3) caps.position.set(WRAP, 2.3, 0.35);
      grow(caps, u > 7 ? pop(u, 7.6, 0.5) : 1 - seg(u, 6.75, 7));
      const shown = u < 0 ? 1 : pop(u, 4.95, 0.6);
      grow(filled, Math.max(0.02, shown));
      patient.scale.setScalar(1.12 + Math.sin(clamp((u - 4.9) / 0.5) * Math.PI) * 0.12);
      patient.position.y = 1.0 + Math.sin(t * 1.6) * 0.03;
      const booked = u < 0 ? 1 : pop(u, 6.95, 0.55);
      grow(slot, booked);
      days.forEach(
        (d, i) =>
          (d.position.z =
            0.19 +
            Math.sin(
              clamp((u - 7 - Math.hypot((i % 5) - 2, Math.floor(i / 5) - 2) * 0.09) / 0.35) * Math.PI,
            ) *
              0.12),
      );
      const now = u < T[1] ? 0 : u < T[2] ? 1 : u < T[3] ? 2 : u < T[4] ? 3 : 4;
      mark(tags, now, dt);
    },
  };
}
