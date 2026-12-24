import * as THREE from "three";
import { smooth, span } from "../../../_shared/kit";
import { PROJECT_FLOW } from "../../../_shared/story";
import { C, Cycle, Spring, V, back } from "../lib";
import { lightTags, type Ctx, type Pick, type Station } from "./types";

const { PI } = Math;

/** Unknown blocks turn over and make sense. Then a tube goes straight through every screen to the calendar. */
export function ehr({ kit, sfx, burst, step, calm }: Ctx): Station {
  const { mats, add, box, cyl, mesh } = kit,
    g = new THREE.Group(),
    flow = PROJECT_FLOW.ehr;
  const tags = flow.map((f, k) => kit.tag(f.name, { h: 0.95, w: [2.3, 2.5, 2.1, 2.4, 3][k] }));

  /* the requests, as they come off the wire: nobody says what they mean */
  const MEAN = ["patient", "doctor", "date", "time"],
    skins = [C.tomato, "#c98a00", C.cobalt, "#2f8565"];
  add(box(4.6, 1, 2.6, mats.birch, 0.1), g, -7.2, 0.5, 0.6);
  const cubes = MEAN.map((w, k) => {
    const o = new THREE.Group();
    add(o, g, -7.2, 1.85 + k * 1.72, 0.4);
    add(box(3.4, 1.55, 1.55, mats.steel, 0.14), o);
    const a = kit.label(["? 9 f ?", "0 x ? ?", "? ? 7 b", "e 2 ? ?"][k], 3.05, 1.2, {
      bg: "#30353d",
      fg: "#9fb0c4",
      px: 88,
    });
    add(a, o, 0, 0, 0.785);
    const b = kit.label(w, 3.05, 1.2, { bg: skins[k], fg: "#fff8ea", px: 96 });
    b.rotation.x = -PI / 2;
    add(b, o, 0, 0.785, 0); // comes to the front when the block tips forward
    return { o, s: new Spring(0, 0, 90, 9), y: 1.85 + k * 1.72 };
  });
  const frame = new THREE.Group();
  add(frame, g, -7.2, 0, 1.6);
  for (const y of [-1, 1]) add(box(4.3, 0.2, 0.24, mats.sun, 0.05), frame, 0, y, 0);
  for (const x of [-2.1, 2.1]) add(box(0.2, 2.2, 0.24, mats.sun, 0.05), frame, x, 0, 0);
  add(tags[0].g, g, -8.5, 0.3, 2.1);
  add(tags[1].g, g, -5.9, 0.3, 2.1);

  /* the screens somebody would have to click through, one behind the other */
  const TY = 5.2,
    panel = kit.canvas(512, 512, (c) => {
      c.fillStyle = "#fffaf0";
      c.fillRect(0, 0, 512, 512);
      c.fillStyle = "#7f8b9b";
      c.fillRect(0, 0, 512, 70);
      c.fillStyle = "#fffaf0";
      for (let k = 0; k < 3; k++) c.fillRect(26 + k * 44, 24, 26, 22);
      c.fillStyle = "#dfe4ea";
      for (let y = 0; y < 5; y++) {
        c.fillRect(30, 104 + y * 78, 130, 44);
        c.fillRect(186, 104 + y * 78, 296, 44);
      }
      c.fillStyle = "#b9c2cd";
      c.fillRect(330, 440, 150, 48);
    }),
    pm = new THREE.MeshStandardMaterial({ map: panel, roughness: 0.55 });
  const panels = Array.from({ length: 4 }, (_, k) => {
    const o = new THREE.Group();
    add(o, g, -2.6 + k * 1.75, 0, -0.6);
    o.rotation.y = -0.62;
    add(box(4.4, 5.8, 0.28, mats.birch, 0.1), o, 0, 3.6, 0);
    add(new THREE.Mesh(new THREE.PlaneGeometry(4, 5.4), pm), o, 0, 3.6, 0.15);
    add(box(4.7, 0.4, 1, mats.birch, 0.08), o, 0, 0.5, 0);
    return { o, s: new Spring(0, 0, 60, 6) };
  });

  /* the wrapper: one straight tube over all of it */
  const path = new THREE.CatmullRomCurve3([
    V(-5.2, 4.2, 0.6),
    V(-4.4, 5.6, 1.4),
    V(-2.6, 7.4, 1.9),
    V(0.4, 7.9, 2),
    V(3.2, 7.4, 1.7),
    V(4.9, 6.3, 1.2),
  ]);
  const tube = mesh(new THREE.TubeGeometry(path, 70, 0.62, 20), mats.tomato);
  g.add(tube);
  for (const u of [0.02, 0.35, 0.68, 0.98]) {
    const p = path.getPoint(u),
      t = path.getTangent(u),
      r = mesh(new THREE.TorusGeometry(0.68, 0.14, 12, 36), mats.sun);
    r.position.copy(p);
    r.quaternion.setFromUnitVectors(V(0, 0, 1), t);
    g.add(r);
  }
  tags[2].g.position.set(0.3, 8.7, 2);
  g.add(tags[2].g);
  const dash = add(kit.ball(0.8, mats.cream), g);

  /* the patient, then the appointment */
  const who = new THREE.Group();
  g.add(who);
  add(cyl(0.62, 0.72, 1.3, mats.cobalt, 28), who, 0, 0.65, 0);
  add(kit.ball(0.56, kit.paint("#f0c69a", 0.5)), who, 0, 1.75, 0);
  add(tags[3].g, g, 3.4, 0.3, 2.9);

  const cal = new THREE.Group();
  add(cal, g, 7.4, 0.3, -0.5);
  cal.rotation.y = -0.12;
  add(box(6, 6.6, 0.45, mats.birch, 0.14), cal, 0, 3.4, 0);
  add(box(6, 1.1, 0.6, mats.tomato, 0.14), cal, 0, 6.35, 0.05);
  add(tags[4].g, cal, 0, 6, 0.4);
  for (const x of [-1.8, 1.8]) add(box(0.3, 0.9, 0.5, mats.steel, 0.1), cal, x, 7.1, 0.05);
  const COLS = 5,
    ROWS = 5,
    slots = Array.from({ length: COLS * ROWS }, (_, k) => {
      const o = add(
        box(0.98, 0.94, 0.2, kit.paint("#fff8ea", 0.5), 0.07),
        cal,
        -2.24 + (k % COLS) * 1.12,
        5.15 - Math.floor(k / COLS) * 1.04,
        0.3,
      );
      return { o, s: new Spring(0, 0, 200, 10), taken: false };
    });
  const taken = kit.paint(C.cobalt, 0.35),
    free = kit.paint("#fff8ea", 0.5);
  const mark = new THREE.Group();
  mark.add(kit.label("OK", 0.8, 0.62, { bg: C.cobalt, fg: "#fff8ea" }));
  mark.visible = false;
  cal.add(mark);

  let slot = 7;
  const cyc = new Cycle(8.2, [0, 1.5, 3.5, 5.2, 6.4], step, calm, 4.5);
  const book = (k: number) => {
    slots[slot].taken = false;
    slot = k;
    cyc.play();
    cyc.t = 3.5;
    sfx.pop();
  };
  const picks: Pick[] = [
    ...slots.map((s, k) => ({ obj: s.o, cursor: "pointer", hover: () => s.s.kick(3), down: () => book(k) })),
    ...cubes.map((c, k) => ({
      obj: c.o,
      cursor: "pointer",
      down: () => {
        c.s.kick(12);
        sfx.knock(300 + k * 50);
      },
    })),
    ...panels.map((p) => ({
      obj: p.o,
      cursor: "pointer",
      down: () => {
        p.s.kick(5);
        sfx.thud();
      },
    })),
    { obj: tube, cursor: "pointer", down: () => book((slot + 6) % slots.length) },
  ];
  const a = V(),
    b = V();
  let booked = false,
    last = -1;
  return {
    g,
    picks,
    play: () => book((slot + 7) % slots.length),
    probe: () => [slot, cyc.step, booked ? 1 : 0],
    update(_q, dt, t, live) {
      const run = cyc.tick(dt, live);
      if (cyc.step !== last) {
        last = cyc.step;
        if (last >= 0) sfx.knock(260 + last * 60, 0.15);
      }
      lightTags(tags, live ? cyc.step : -1, dt);
      // the frame reads down the stack, and each block it has read turns over
      const scan = span(run, 0.1, 2.9);
      frame.position.y = 6.5 - smooth(scan) * 5.15;
      frame.scale.setScalar(run < 3.2 ? 1 : Math.max(0.01, 1 - smooth(span(run, 3.2, 3.6))));
      cubes.forEach((c, k) => {
        const on = run > 1.2 + (3 - k) * 0.5;
        if (on && !c.s.target) sfx.tick();
        c.s.target = on ? 1 : 0;
        const x = c.s.step(dt);
        c.o.rotation.x = (x * PI) / 2;
        c.o.position.x = -7.2 + Math.sin(t * 9 + k * 2) * (on ? 0 : 0.03);
      });
      panels.forEach((p, k) => (p.o.rotation.x = -0.02 + p.s.step(dt) * 0.05 - (k ? 0 : 0)));
      const go = span(run, 3.6, 5);
      path.getPoint(smooth(go), dash.position);
      dash.scale.setScalar(go > 0 && go < 1 ? 1 : 0.01);
      const born = back(span(run, 5, 5.6)),
        s = slots[slot].o.position;
      a.set(4.5, 0.4, 1.9);
      b.set(s.x, s.y - 0.6, 0.9)
        .applyAxisAngle(V(0, 1, 0), cal.rotation.y)
        .add(cal.position);
      const f = smooth(span(run, 6.3, 7.2));
      who.position.lerpVectors(a, b, f);
      who.position.y += Math.sin(f * PI) * 1.5 + Math.abs(Math.sin(t * 3)) * 0.1 * (1 - f);
      who.scale.setScalar(Math.max(0.01, born * (1 - f * 0.55) * 1.15 * (1 - smooth(span(run, 7.2, 7.45)))));
      const done = run > 7.2;
      if (done !== booked) {
        booked = done;
        if (done) {
          slots[slot].s.kick(8);
          sfx.bell();
          burst(cal.localToWorld(V(s.x, s.y, 1)), 16, 0.6);
        }
      }
      slots.forEach((o, k) => {
        const on = done && k === slot;
        o.o.material = on ? taken : free;
        const x = o.s.step(dt);
        o.o.position.z = 0.3 + (on ? 0.18 : 0) + x * 0.06;
        o.o.scale.setScalar(on ? 1.12 : 1);
      });
      mark.visible = done;
      mark.position.set(s.x, s.y, 0.62);
    },
  };
}
