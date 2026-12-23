import * as THREE from "three";
import { PROJECTS } from "../../../_shared/content";
import { damp } from "../../../_shared/kit";
import { stopOf } from "../../stops";
import { GREEN, INK, MAGENTA, ORANGE, RED, TEAL, VIOLET, YELLOW, type Builder, type Pick } from "../kit";
import { ease, pop, story } from "./parts";

/** Projects: up the escalator into the open air. The word stands on the roof deck, five gates behind it. */
export const projects: Builder = ({ kit, sfx, go }) => {
  const g = new THREE.Group(),
    white = kit.mat("#ffffff", { rough: 0.35 }),
    pink = kit.mat(MAGENTA, { rough: 0.32 }),
    picks: Pick[] = [];
  const deck = kit.terrazzo("#ffe4ef", ["#d81e72", "#ff9cc4", "#ffffff", "#f3b63a"]);
  // the deck floats above a paler street
  kit.slab(g, 160, 0.2, 120, kit.ground("#ffa3c8"), 0, -7.2, 0).castShadow = false;
  kit.slab(g, 26, 1, 15.5, deck, 2.6, -1, -2.8, 5);
  kit.box(g, 26.2, 0.5, 15.7, pink, 2.6, -1.4, -2.8, 0.08);
  for (const x of [-7.4, 2.6, 12.6]) for (const z of [2.6, -8]) kit.cyl(g, 0.55, 6, white, x, -7.1, z, 36);
  const word = kit.letters(g, "Projects", 3, 1.05, pink, kit.mat("#ffffff", { rough: 0.35 }), 0, 0.05, 2.2);
  word.group.scale.setScalar(15.6 / word.width);
  word.group.position.set(3.6, 0.82, 2.2);
  // the letters stand in front of a low wall, so the tail of the j shows
  kit.box(g, 16.2, 0.84, 0.7, white, 3.6, 0, 2.1, 0.06);
  // five gates, each higher than the one before
  const C = [GREEN, TEAL, ORANGE, VIOLET, YELLOW];
  const gates = PROJECTS.map((p, i) => {
    const gate = new THREE.Group(),
      h = 5.7 + i * 0.85,
      dark = C[i] === YELLOW;
    kit.place(g, gate, -5.4 + i * 4.35, 0, -4.4);
    kit.box(gate, 3.7, h, 0.9, kit.mat(C[i], { rough: 0.3 }), 0, 0, 0, 0.14);
    kit.box(gate, 1.9, 2.9, 0.12, kit.mat(dark ? "#d99b00" : INK, { rough: 0.4 }), 0, 0, 0.44, 0.05);
    kit.sign(gate, p.short, 3.62, 1.3, { bg: "#ffffff", fg: INK, size: 0.74 }, 0, h - 0.95, 0.5);
    picks.push({
      obj: gate,
      tap: () => {
        sfx.chime();
        go(stopOf(p.id));
      },
    });
    return gate;
  });
  // escalator up to the deck, its steps really climb
  const esc = new THREE.Group();
  kit.place(g, esc, -10.4, -0.1, 1.6);
  const N = 20,
    steps = kit.many(
      esc,
      kit.round(0.74, 0.4, 2.1, 0.05),
      kit.mat("#77839a", { rough: 0.35, metal: 0.4 }),
      N,
    ),
    lips = kit.many(esc, kit.round(0.1, 0.06, 2.06, 0.02), kit.mat(YELLOW), N);
  const sideShape = new THREE.Shape();
  sideShape.moveTo(-10.6, -7.2);
  sideShape.lineTo(-9, -7.2);
  sideShape.lineTo(0.6, -0.7);
  sideShape.lineTo(1.4, -0.7);
  sideShape.lineTo(1.4, 1.1);
  sideShape.lineTo(0.2, 1.1);
  sideShape.lineTo(-9.4, -5.4);
  sideShape.lineTo(-10.6, -5.4);
  sideShape.closePath();
  const sideG = new THREE.ExtrudeGeometry(sideShape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelSize: 0.05,
    bevelThickness: 0.05,
    bevelSegments: 2,
  });
  for (const z of [-1.45, 1.2]) kit.mesh(esc, sideG, white, 0, 0, z);
  const railCurve = new THREE.CurvePath<THREE.Vector3>();
  const v = (x: number, y: number) => new THREE.Vector3(x, y, 0);
  railCurve.add(new THREE.LineCurve3(v(-10.6, -5.3), v(-9.4, -5.3)));
  railCurve.add(new THREE.LineCurve3(v(-9.4, -5.3), v(0.2, 1.2)));
  railCurve.add(new THREE.LineCurve3(v(0.2, 1.2), v(1.4, 1.2)));
  for (const z of [-1.34, 1.31])
    kit.mesh(
      esc,
      new THREE.TubeGeometry(railCurve as unknown as THREE.Curve<THREE.Vector3>, 40, 0.14, 10),
      pink,
      0,
      0,
      z,
    );
  const people = kit.crowd(g, 9, 31);
  const bounce = word.list.map(() => 9);
  word.list.forEach((m, i) =>
    picks.push({
      obj: m,
      tap: () => {
        bounce[i] = 0;
        sfx.note(i);
      },
    }),
  );
  let wave = 9;
  return {
    group: g,
    sky: "#ffb3d2",
    cam: { at: [1.5, 1.9, -1], az: -0.26, el: 0.16, w: 22.6, h: 14 },
    phone: { at: [2.6, 2.1, -1], az: -0.14, w: 19.6, h: 13 },
    sun: { from: [-14, 22, 18], power: 3.2, ambient: 0.62, color: "#fff3df" },
    act: () => {
      wave = 0;
      sfx.chime();
    },
    picks,
    update(t, dt) {
      wave += dt;
      for (let i = 0; i < N; i++) {
        const k = (i / N + t * 0.045) % 1,
          x = -9.6 + k * 10.6,
          y = -6.6 + Math.min(1, Math.max(0, (k * 10.6 - 0.8) / 9)) * 6.3;
        steps.set(i, x, y, 0);
        lips.set(i, x - 0.32, y + 0.2, 0);
      }
      steps.done();
      lips.done();
      gates.forEach((q, i) => {
        q.position.y = Math.sin(Math.min(1, Math.max(0, wave * 1.6 - i * 0.22)) * Math.PI) * 0.8;
      });
      word.list.forEach((m, i) => {
        bounce[i] += dt;
        m.position.y = Math.abs(Math.sin(bounce[i] * 9)) * Math.exp(-bounce[i] * 3) * 0.9;
      });
      for (let i = 0; i < 4; i++) {
        const k = (i / 4 + t * 0.045) % 1,
          x = -9.6 + k * 10.6,
          y = -6.6 + Math.min(1, Math.max(0, (k * 10.6 - 0.8) / 9)) * 6.3;
        people.set(i, x - 10.4, y + 0.1, 1.6 + (i % 2 ? 0.4 : -0.4), Math.PI / 2, 1.2);
      }
      for (let i = 4; i < 9; i++)
        people.set(
          i,
          -8.5 + ((i * 47) % 23),
          Math.abs(Math.sin(t * 2 + i)) * 0.04,
          -1.2 - (i % 2) * 0.8,
          Math.sin(i) * 2 + Math.sin(t * 0.4 + i) * 0.5,
          1.15,
        );
      people.done();
    },
  };
};

/** Field Ops: the old station stands untouched inside a new one; messages go in, live reports come out. */
export const fieldops: Builder = ({ kit, sfx, step, reduced }) => {
  const g = new THREE.Group(),
    white = kit.mat("#ffffff", { rough: 0.35 });
  kit.slab(
    g,
    140,
    0.4,
    100,
    kit.terrazzo("#e4f4dc", ["#ffffff", "#7cc48b", "#0a9a63", "#f3d06a"]),
    0,
    -0.4,
    0,
    5,
  ).castShadow = false;
  // new hall: slender white portals and a glass roof
  for (let i = 0; i < 5; i++) {
    const x = -10.6 + i * 5.3;
    for (const z of i % 4 ? [-5.4] : [-5.4, 3.4]) kit.box(g, 0.3, 8.8, 0.3, white, x, 0, z, 0.06);
    kit.box(g, 0.3, 0.42, 9.2, white, x, 8.6, -1, 0.06);
  }
  for (const z of [-5.4, 3.4]) kit.box(g, 21.6, 0.34, 0.3, white, 0, 8.62, z, 0.06);
  const roof = kit.box(
    g,
    22,
    0.08,
    9.4,
    kit.mat("#bfe8d4", { rough: 0.05, opacity: 0.32 }),
    0,
    9.02,
    -1,
    0.02,
  );
  roof.castShadow = false;
  kit.slab(g, 140, 12, 0.5, kit.tiles("#5cc48b", 4, 8), 0, 0, -9.5, 4);
  // old station house, brick by brick
  const old = new THREE.Group();
  kit.place(g, old, 1.9, 0, -2.5);
  const brick = kit.tiles("#c8552f", 5, 14),
    cream = kit.mat("#f7e6c2", { rough: 0.7 });
  kit.slab(old, 6.2, 4.4, 4, brick, 0, 0.3, 0, 3);
  kit.box(old, 6.7, 0.4, 4.5, cream, 0, 0, 0, 0.05);
  kit.box(old, 6.6, 0.34, 4.4, cream, 0, 4.6, 0, 0.05);
  const gable = new THREE.Shape();
  gable.moveTo(-3.6, 0);
  gable.lineTo(3.6, 0);
  gable.lineTo(0, 2.2);
  gable.closePath();
  const roofG = new THREE.ExtrudeGeometry(gable, {
    depth: 4.8,
    bevelEnabled: true,
    bevelSize: 0.06,
    bevelThickness: 0.06,
    bevelSegments: 1,
  });
  kit.mesh(old, roofG, kit.mat("#7b3a26", { rough: 0.7 }), 0, 4.92, -2.4);
  kit.box(old, 0.8, 1.6, 0.8, brick, 1.9, 6, -0.6, 0.03);
  const glowMat = new THREE.MeshStandardMaterial({
    color: "#ffe9b0",
    emissive: "#ffc34a",
    emissiveIntensity: 0.15,
    roughness: 0.4,
  });
  for (const x of [-2, 2]) {
    const s = new THREE.Shape();
    s.moveTo(-0.6, 0);
    s.lineTo(0.6, 0);
    s.lineTo(0.6, 1.4);
    s.absarc(0, 1.4, 0.6, 0, Math.PI, false);
    s.closePath();
    kit.mesh(
      old,
      new THREE.ExtrudeGeometry(s, {
        depth: 0.12,
        bevelEnabled: true,
        bevelSize: 0.1,
        bevelThickness: 0.04,
        bevelSegments: 2,
      }),
      cream,
      x,
      1.2,
      1.98,
    );
    kit.mesh(old, new THREE.ShapeGeometry(s), glowMat, x, 1.2, 2.16, false);
    kit.box(old, 0.07, 1.95, 0.06, "#7b3a26", x, 1.2, 2.18, 0.01);
    kit.box(old, 1.2, 0.07, 0.06, "#7b3a26", x, 2.4, 2.18, 0.01);
  }
  kit.box(old, 1.4, 2.5, 0.14, "#2f6b4a", 0, 0.3, 2.02, 0.05);
  kit.box(old, 0.9, 0.8, 0.1, "#dbe9d5", 0, 1.7, 2.08, 0.04);
  const oldSign = kit.sign(
    old,
    ["Desktop ERP", "FoxPro, unchanged"],
    3.9,
    1.12,
    { bg: "#2f6b4a", fg: "#fff6dc", size: 0.46 },
    0,
    4.06,
    2.24,
  );
  // message rail and its machines
  kit.box(g, 4, 0.16, 0.5, YELLOW, -8.6, 3.02, 2.0, 0.05);
  for (const x of [-10.2]) kit.box(g, 0.24, 3, 0.24, white, x, 0, 2.0, 0.05);
  const agent = new THREE.Group();
  kit.place(g, agent, -6, 0, 2.0);
  kit.box(agent, 2.5, 2.5, 1.9, kit.mat("#3a6cf0", { rough: 0.3 }), 0, 1.9, 0, 0.3);
  kit.box(agent, 1.9, 0.86, 0.1, INK, 0, 3.1, 0.94, 0.2);
  const eyes = [-0.42, 0.42].map((x) =>
    kit.box(agent, 0.3, 0.42, 0.08, kit.mat("#7ff0c0", { glow: 0.8 }), x, 3.32, 1, 0.1),
  );
  kit.box(agent, 0.5, 1.95, 0.5, white, 0, 0, 0, 0.08);
  kit.sign(agent, "Gemini agent", 2.7, 0.7, { bg: "#ffffff", size: 0.42 }, 0, 2.35, 1.04);
  kit.sign(g, "WhatsApp", 2.4, 0.76, { bg: "#ffffff", fg: "#08794d", size: 0.46 }, -9, 2.4, 2.3);
  const orm = new THREE.Group();
  kit.place(g, orm, -3, 0, 1.3);
  const drawers = [0, 1, 2].map((i) => {
    kit.box(orm, 1.7, 0.86, 1.6, white, 0, 0.1 + i * 0.92, 0, 0.08);
    return kit.box(orm, 1.4, 0.6, 1.5, [YELLOW, ORANGE, RED][i], 0, 0.22 + i * 0.92, 0.12, 0.07);
  });
  const ormSign = kit.sign(g, "DBF ORM", 2.1, 0.7, { bg: INK, fg: "#fff", size: 0.44 }, -3, 3.5, 1.9);
  // new screens: phone and web
  let invoices = 3;
  const report = (c: CanvasRenderingContext2D, W: number, H: number, title: string) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W, H);
    c.fillStyle = MAGENTA;
    c.fillRect(0, 0, W, H * 0.17);
    c.fillStyle = "#fff";
    c.font = `800 ${H * 0.1}px ${kit.font}, sans-serif`;
    c.textBaseline = "middle";
    c.fillText(title, W * 0.06, H * 0.095);
    const names = ["Invoices", "Stock", "Reports"];
    names.forEach((n, i) => {
      const y = H * (0.25 + i * 0.24);
      c.fillStyle = "#f1ece6";
      c.fillRect(W * 0.06, y, W * 0.88, H * 0.19);
      c.fillStyle = [GREEN, ORANGE, "#3a6cf0"][i];
      c.fillRect(W * 0.06, y, W * 0.88 * Math.min(1, 0.32 + ((invoices * (i + 2)) % 7) * 0.09), H * 0.19);
      c.fillStyle = INK;
      c.font = `800 ${H * 0.088}px ${kit.font}, sans-serif`;
      c.fillText(n, W * 0.1, y + H * 0.103);
    });
  };
  const web = new THREE.Group();
  kit.place(g, web, 8.3, 0, 0);
  web.rotation.y = -0.22;
  kit.box(web, 4.4, 3.3, 0.3, INK, 0, 2.3, 0, 0.14);
  kit.box(web, 0.4, 2.4, 0.3, white, 0, 0, -0.05, 0.06);
  const webScreen = kit.panel(web, 4.1, 3, 130, (c, W, H) => report(c, W, H, "Web"), 0, 3.95, 0.16, 0.25);
  const mob = new THREE.Group();
  kit.place(g, mob, 6.4, 0, 3);
  mob.rotation.y = -0.1;
  kit.box(mob, 1.75, 3.1, 0.28, INK, 0, 0.05, 0, 0.2);
  const mobScreen = kit.panel(
    mob,
    1.5,
    2.75,
    150,
    (c, W, H) => report(c, W, H * 0.8, "App"),
    0,
    1.6,
    0.15,
    0.25,
  );
  // the message
  const msg = new THREE.Group();
  g.add(msg);
  kit.box(msg, 1.5, 1, 0.34, "#25b45f", 0, 0, 0, 0.24);
  const tip = kit.box(msg, 0.36, 0.36, 0.3, "#25b45f", -0.5, -0.12, 0, 0.04);
  tip.rotation.z = 0.78;
  for (const k of [0, 1])
    kit.box(msg, 0.95 - k * 0.3, 0.13, 0.05, white, -0.1 - k * 0.12, 0.58 - k * 0.27, 0.17, 0.04);
  const order = kit.box(g, 0.8, 0.12, 1, YELLOW, 0, 0, 0, 0.04),
    sparks = kit.many(g, kit.round(0.26, 0.26, 0.26, 0.06), kit.mat(MAGENTA, { glow: 0.4 }), 8);
  const LEN = 6.4;
  let last = -1;
  const run = story(LEN, 2.4, reduced, () => (last = -1));
  const people = kit.crowd(g, 4, 71);
  const act = () => {
    run.play();
    sfx.note(1);
  };
  return {
    group: g,
    sky: "#c9efc9",
    cam: { at: [-0.2, 4, -0.6], az: 0.12, el: 0.15, w: 22.2, h: 11.6 },
    phone: { at: [-0.2, 4, -0.6], az: 0.1, w: 23.6, h: 11 },
    sun: { from: [-9, 22, 20], power: 3.1, ambient: 0.55 },
    act,
    picks: [msg, agent, orm, old, web, mob].map((obj) => ({ obj, tap: act })),
    update(t, dt) {
      const s = run.update(dt),
        k = s < 0 ? 0 : s < 1.3 ? 0 : s < 2.5 ? 1 : s < 3.6 ? 2 : s < 4.6 ? 3 : 4;
      if (k !== last) {
        last = k;
        step(k);
        if (k) sfx.tick();
        if (k === 4) {
          invoices++;
          webScreen.redraw();
          mobScreen.redraw();
          sfx.chime();
        }
      }
      const a = Math.max(0, s),
        enter = ease(a, 0.3, 1.5);
      msg.position.set(-10 + 2.9 * enter, 3.25 + pop(a, 0, 0.4) * 0.1, 2.0);
      msg.scale.setScalar(Math.max(0.001, 1.15 * pop(a, 0, 0.4) * (1 - ease(a, 1.35, 1.7))));
      eyes.forEach(
        (e) =>
          (e.scale.y = s > 1.4 && s < 2.5 ? 0.45 + Math.abs(Math.sin(t * 9)) * 0.7 : t % 4 < 0.12 ? 0.1 : 1),
      );
      agent.rotation.z = s > 1.4 && s < 2.5 ? Math.sin(t * 16) * 0.018 : 0;
      const o1 = ease(a, 2.3, 3),
        o2 = ease(a, 3.2, 3.8);
      order.visible = a > 2.3 && a < 3.85;
      order.position.set(
        -6 + 3 * o1 + 4.4 * o2,
        2.9 - 1 * o1 + Math.sin(o1 * 3.14) * 1.2,
        1.8 + 0.6 * o1 - 2.4 * o2,
      );
      order.rotation.set(0.3, o1 * 3, 0);
      drawers.forEach(
        (d, i) => (d.position.z = damp(d.position.z, i === 1 && s > 2.5 && s < 3.6 ? 0.95 : 0.12, 8, dt)),
      );
      glowMat.emissiveIntensity = damp(glowMat.emissiveIntensity, s > 3.5 && s < 6.2 ? 1.25 : 0.18, 5, dt);
      for (let i = 0; i < 8; i++) {
        const f = (a - 4.3 - i * 0.12) / 0.7;
        if (f > 0 && f < 1 && !reduced)
          sparks.set(
            i,
            4 + (i % 2 ? 3.2 : 1.7) * f,
            3 + Math.sin(f * 3.14) * 1.2 + f * (i % 2 ? 1 : -1),
            -0.6 + (i % 2 ? 1 : 3.6) * f,
            1,
            1,
            1,
            t * 4,
            t * 3,
          );
        else sparks.set(i, 0, -5, 0, 0.001);
      }
      sparks.done();
      web.scale.setScalar(1 + 0.05 * Math.exp(-Math.max(0, a - 4.8) * 4) * (a > 4.8 ? 1 : 0));
      mob.scale.setScalar(1 + 0.08 * Math.exp(-Math.max(0, a - 4.7) * 4) * (a > 4.7 ? 1 : 0));
      const spots: [number, number, number][] = [
        [4, 4.4, 1.4],
        [-1, 3.4, 3.6],
        [9.6, 2.6, -2.2],
        [-10.6, 4, 1.6],
      ];
      spots.forEach(([x, z, r], i) => people.set(i, x, 0, z, r + Math.sin(t * 0.6 + i) * 0.4, 1.2));
      people.done();
    },
  };
};

/** EHR: the front door only opens for people clicking through screens, so a new passage was cut beside it. */
export const ehr: Builder = ({ kit, sfx, step, reduced, say }) => {
  const g = new THREE.Group(),
    white = kit.mat("#ffffff", { rough: 0.35 });
  kit.slab(
    g,
    140,
    0.4,
    80,
    kit.terrazzo("#eefaf8", ["#10a99b", "#b9e6df", "#ffffff", "#ff8a7a"]),
    0,
    -0.4,
    10,
    5,
  ).castShadow = false;
  // the wall, with a real hole for the passage
  const wall = new THREE.Shape();
  wall.moveTo(-60, 0);
  wall.lineTo(60, 0);
  wall.lineTo(60, 14);
  wall.lineTo(-60, 14);
  wall.closePath();
  const hole = new THREE.Path();
  const px = 1.2,
    hw = 2.1,
    spring = 4.7;
  hole.moveTo(px - hw, 0);
  hole.lineTo(px - hw, spring);
  hole.absarc(px, spring, hw, Math.PI, 0, true);
  hole.lineTo(px + hw, 0);
  hole.closePath();
  wall.holes.push(hole);
  const wallG = new THREE.ExtrudeGeometry(wall, { depth: 1, bevelEnabled: false, curveSegments: 28 }),
    uv = wallG.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4);
  kit.mesh(g, wallG, kit.tiles("#bfeee6", 5, 10), 0, 0, -1);
  kit.box(g, 100, 0.5, 0.2, TEAL, 0, 8.9, 0.02, 0.02);
  // tunnel through the wall
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI - (i / 20) * Math.PI;
    prof.push(new THREE.Vector2(Math.cos(a) * hw, spring + Math.sin(a) * hw));
  }
  prof.unshift(new THREE.Vector2(-hw, 0));
  prof.push(new THREE.Vector2(hw, 0));
  const lining = new THREE.PlaneGeometry(1, 1, prof.length - 1, 1),
    lp = lining.attributes.position;
  for (let i = 0; i < prof.length; i++)
    for (const k of [0, 1]) lp.setXYZ(k * prof.length + i, prof[i].x, prof[i].y, k ? -14 : 0.02);
  lining.computeVertexNormals();
  const inner = new THREE.MeshStandardMaterial({
    color: YELLOW,
    roughness: 0.4,
    side: THREE.DoubleSide,
    emissive: "#ffb300",
    emissiveIntensity: 0.28,
  });
  kit.mesh(g, lining, inner, px, 0, 0, false);
  kit.mesh(g, new THREE.PlaneGeometry(4.4, 7), kit.mat("#fff7d6", { glow: 0.9 }), px, 3.5, -13.9, false);
  const rim = new THREE.CurvePath<THREE.Vector3>();
  rim.add(
    new THREE.CatmullRomCurve3(
      prof.map((p) => new THREE.Vector3(p.x, p.y, 0)),
      false,
      "catmullrom",
      0.02,
    ),
  );
  kit.mesh(
    g,
    new THREE.TubeGeometry(rim as unknown as THREE.Curve<THREE.Vector3>, 60, 0.2, 10),
    kit.mat(YELLOW, { rough: 0.3 }),
    px,
    0,
    0.06,
  );
  const lamps = kit.many(g, kit.round(1.3, 0.1, 0.4, 0.04), kit.mat("#ffffff", { glow: 1 }), 5);
  for (let i = 0; i < 5; i++) lamps.set(i, px, 6.4, -1.6 - i * 2.4);
  lamps.done();
  kit.sign(g, "API wrapper", 4, 1, { bg: YELLOW, fg: INK, size: 0.66 }, px, 7.6, 0.2);
  // moving walkway out of the passage
  kit.box(g, 2.3, 0.24, 20, "#2b3550", px, 0, -5.4, 0.05);
  for (const s of [-1.28, 1.28]) kit.box(g, 0.2, 0.34, 20, white, px + s, 0, -5.4, 0.05);
  const treads = kit.many(g, kit.round(2.1, 0.05, 0.12, 0.02), kit.mat("#5c6a86"), 26);
  // the sealed front door
  const door = new THREE.Group();
  kit.place(g, door, -4.6, 0, 0);
  door.scale.set(1.02, 1.2, 1);
  kit.box(door, 5.2, 6.2, 0.6, kit.mat("#8a97a8", { rough: 0.35, metal: 0.3 }), 0, 0, 0.1, 0.2);
  for (const s of [-1, 1]) {
    kit.box(door, 2.16, 5.4, 0.3, kit.mat("#c3ccd6", { rough: 0.3, metal: 0.35 }), s * 1.12, 0.1, 0.34, 0.08);
    for (const y of [0.6, 3.6])
      kit.box(door, 1.6, 1.3, 0.1, kit.mat("#a9b4c1", { rough: 0.35, metal: 0.35 }), s * 1.12, y, 0.5, 0.08);
  }
  const bars = [-1, 1].map((s) => {
    const b = kit.box(door, 5.6, 0.62, 0.22, RED, 0, 2.55, 0.68 + (s > 0 ? 0.02 : 0), 0.06);
    b.rotation.z = s * 0.5;
    return b;
  });
  kit.sign(door, ["Web app", "screens only"], 3.1, 1.2, { bg: "#ffffff", fg: INK, size: 0.5 }, 0, 2.9, 0.92);
  // the calendar that fills up
  const cal = new THREE.Group();
  kit.place(g, cal, 6.7, 0, 0.7);
  cal.scale.setScalar(1.08);
  cal.rotation.y = -0.3;
  kit.box(cal, 5.6, 5.4, 0.4, white, 0, 1.3, 0, 0.16);
  for (const s of [-2.2, 2.2]) kit.box(cal, 0.3, 1.4, 0.3, "#8a97a8", s, 0, 0, 0.05);
  kit.sign(cal, "Schedule", 5.3, 0.96, { bg: TEAL, fg: "#ffffff", size: 0.6 }, 0, 6.1, 0.18);
  const slots = kit.many(
      cal,
      kit.round(0.92, 0.74, 0.14, 0.08),
      new THREE.MeshStandardMaterial({ roughness: 0.35 }),
      20,
    ),
    size = new Float32Array(20).fill(1);
  const taken = new Set([1, 5, 8, 14]);
  const colors = [RED, VIOLET, ORANGE, "#3a6cf0"];
  for (let i = 0; i < 20; i++) slots.color(i, taken.has(i) ? colors[i % 4] : "#dcefeb");
  const slotAt = (i: number) => new THREE.Vector3(-2.06 + (i % 5) * 1.03, 5 - Math.floor(i / 5) * 0.9, 0.26);
  // the patient record
  const rec = new THREE.Group();
  g.add(rec);
  kit.box(rec, 1.7, 2.1, 0.14, white, 0, -1.05, 0, 0.1);
  kit.box(rec, 1.7, 0.5, 0.16, RED, 0, 0.56, 0, 0.08);
  kit.box(rec, 0.62, 0.2, 0.08, RED, 0, 0.05, 0.08, 0.03);
  kit.box(rec, 0.2, 0.62, 0.08, RED, 0, -0.16, 0.085, 0.03);
  for (const k of [0, 1]) kit.box(rec, 1.15, 0.13, 0.05, "#b8c5d1", 0, -0.55 - k * 0.27, 0.07, 0.03);
  const LEN = 5.6;
  let last = -1,
    slot = 2;
  const run = story(LEN, 2.4, reduced, () => {
    last = -1;
    if (taken.size > 15) {
      taken.clear();
      for (let i = 0; i < 20; i++) slots.color(i, "#dcefeb");
    }
    do slot = (slot + 7) % 20;
    while (taken.has(slot));
  });
  const people = kit.crowd(g, 5, 91),
    target = new THREE.Vector3();
  let shake = 9;
  const act = () => {
    run.play();
    sfx.whoosh();
  };
  return {
    group: g,
    sky: "#d7f5f0",
    cam: { at: [1, 3.9, 0], az: -0.14, el: 0.11, w: 17.4, h: 10.4 },
    phone: { at: [1.4, 3.7, 0], az: -0.05, w: 17.6, h: 9.4 },
    sun: { from: [-9, 18, 22], power: 3, ambient: 0.55 },
    act,
    picks: [
      { obj: rec, tap: act },
      { obj: cal, tap: act },
      {
        obj: door,
        tap: () => {
          shake = 0;
          sfx.thud();
          say("Locked. The passage beside it is open.");
        },
      },
    ],
    update(t, dt) {
      const s = run.update(dt),
        k = s < 0 ? 0 : Math.min(4, Math.floor(s / 1.05));
      if (k !== last) {
        last = k;
        step(k);
        if (k) sfx.tick();
      }
      shake += dt;
      door.rotation.z = Math.sin(shake * 40) * Math.exp(-shake * 6) * 0.02;
      bars.forEach(
        (b, i) => (b.rotation.z = (i ? 1 : -1) * 0.5 + Math.sin(shake * 34) * Math.exp(-shake * 5) * 0.05),
      );
      for (let i = 0; i < 26; i++) treads.set(i, px, 0.26, -15 + ((i * 0.75 + t * 1.8) % 19.4));
      treads.done();
      const a = Math.max(0, s),
        out = ease(a, 0, 3),
        up = ease(a, 3.3, 4.5),
        p = slotAt(slot);
      cal.localToWorld(target.copy(p));
      cal.updateMatrixWorld();
      rec.visible = s >= 0 && s < 4.62;
      rec.position.set(
        px + (target.x - px) * up,
        1.75 + (target.y - 1.75) * up + Math.sin(up * 3.14) * 1.5,
        -11 + 13.6 * out + (target.z + 0.2 - 2.6) * up,
      );
      rec.rotation.set(0, Math.sin(out * 6.28) * 0.12 + up * -0.3, up * 0.2 * (1 - up));
      rec.scale.setScalar(1.25 - up * 0.8);
      if (s > 4.45 && !taken.has(slot)) {
        taken.add(slot);
        size[slot] = 0.2;
        slots.color(slot, colors[slot % 4]);
        sfx.chime();
      }
      for (let i = 0; i < 20; i++) {
        size[i] = damp(size[i], 1, 7, dt);
        const q = slotAt(i);
        slots.set(i, q.x, q.y - 0.4, q.z, 1.6 - size[i] * 0.6);
      }
      slots.done();
      const wait: [number, number, number][] = [
        [-6.6, 2.6, 3.1],
        [-5.4, 3.5, 2.8],
        [-4.3, 2.8, 3.4],
        [-3.2, 3.8, 2.9],
        [3.9, 3, 2.5],
      ];
      wait.forEach(([x, z, r], i) =>
        people.set(i, x, Math.abs(Math.sin(t * 1.3 + i)) * 0.03, z, r + Math.sin(t * 0.7 + i) * 0.3, 1.25),
      );
      people.done();
    },
  };
};
