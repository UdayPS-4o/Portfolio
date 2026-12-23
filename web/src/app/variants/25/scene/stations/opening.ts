import * as THREE from "three";
import { CAPABILITIES, PERSON, ROLES } from "../../../_shared/content";
import { clamp, damp } from "../../../_shared/kit";
import { stopOf } from "../../stops";
import { BLUE, INK, RED, YELLOW, type Builder, type Pick } from "../kit";
import { createCat, createTrain } from "../train";
import { ease, rails } from "./parts";

/** Intro: a red train under a glass roof, with passengers and a cat. */
export const intro: Builder = ({ kit, sfx, say, reduced }) => {
  const g = new THREE.Group(),
    white = kit.mat("#ffffff", { rough: 0.4 });
  const floor = kit.terrazzo("#f6f1e7", ["#e7b9a4", "#d8573f", "#c7ccd2", "#e9d9b8", "#8fb7cf"]);
  kit.slab(g, 120, 0.1, 40, kit.mat("#b8b3a8", { rough: 0.9 }), 0, -0.12, 0).castShadow = false;
  rails(kit, g, 120);
  // platform in front, wall behind
  kit.slab(g, 120, 0.8, 30, floor, 0, 0, 16.75, 5);
  kit.box(g, 120, 0.12, 0.5, white, 0, 0.72, 1.98, 0.03);
  const knobs = kit.many(g, new THREE.CylinderGeometry(0.075, 0.095, 0.05, 12), kit.mat(YELLOW), 440);
  kit.box(g, 120, 0.04, 0.95, YELLOW, 0, 0.79, 2.85, 0.01);
  for (let i = 0; i < 440; i++) knobs.set(i, -24 + (i % 110) * 0.32, 0.85, 2.52 + Math.floor(i / 110) * 0.22);
  knobs.done();
  const wall = kit.tiles("#8fd0ee");
  kit.slab(g, 120, 7, 0.5, wall, 0, 0, -4.4, 3);
  kit.box(g, 120, 0.9, 0.62, RED, 0, 5.1, -4.4, 0.02);
  kit.box(g, 120, 0.5, 0.7, white, 0, 6.9, -4.4, 0.04);
  kit.slab(g, 120, 0.8, 2.6, floor, 0, 0, -3, 5);
  // the roof: white ribs swing over the track, glass between them
  const rib = new THREE.Shape();
  rib.moveTo(-4.7, 6.8);
  rib.bezierCurveTo(-4.7, 10.4, -1, 11.4, 7.2, 9.6);
  rib.lineTo(7.2, 9.35);
  rib.bezierCurveTo(-0.6, 10.7, -4.1, 9.7, -4.1, 6.8);
  const ribG = new THREE.ExtrudeGeometry(rib, {
    depth: 0.34,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 2,
    curveSegments: 20,
  });
  ribG.rotateY(-Math.PI / 2);
  for (let i = 0; i < 15; i++) kit.mesh(g, ribG, white, -34 + i * 3.4, 0, 0);
  const pane = new THREE.Shape();
  pane.moveTo(-4.4, 6.8);
  pane.bezierCurveTo(-4.4, 10.1, -0.8, 11.1, 7.2, 9.5);
  const pts = pane.getPoints(24),
    glassG = new THREE.PlaneGeometry(52, 1, 1, pts.length - 1),
    gp = glassG.attributes.position;
  for (let i = 0; i < pts.length; i++)
    for (const k of [0, 1]) gp.setXYZ(i * 2 + k, k ? 16 : -36, pts[i].y, pts[i].x);
  glassG.computeVertexNormals();
  const glass = kit.mat("#a9def2", { rough: 0.06, opacity: 0.3 });
  glass.side = THREE.DoubleSide;
  kit.mesh(g, glassG, glass, 0, 0, 0, false);
  // hanging sign with the true state of things
  for (const x of [-7.2, -1.4]) kit.box(g, 0.08, 3.4, 0.08, kit.steel(), x, 6.6, 4.3, 0.02);
  kit.sign(
    g,
    ["Open to remote", "contract or full-time work"],
    7.4,
    1.7,
    { bg: INK, fg: "#ffffff", size: 0.62, depth: 0.3 },
    -4.3,
    6.1,
    4.3,
  );
  // bench and bin
  kit.box(g, 4.4, 0.16, 0.8, "#e9a24b", -8, 1.32, 7.2, 0.06);
  for (const x of [-9.6, -6.4]) kit.box(g, 0.18, 0.5, 0.7, white, x, 0.82, 7.2, 0.05);

  const train = createTrain(kit, { cars: 3, color: RED, text: PERSON.shortName, doors: true, seed: 11 });
  g.add(train.g);
  const cat = createCat(kit);
  cat.g.rotation.y = 0.75;
  cat.g.scale.setScalar(1.15);
  train.g.add(cat.g);
  cat.g.position.set(-2.9, 0, 0.35);
  const HOME = 4.6;
  let x = reduced ? HOME : -7,
    going: "in" | "stand" | "out" = reduced ? "stand" : "in",
    open = 0,
    wantOpen = 0,
    walk = 0,
    speed = 0,
    found = 0;
  const people = kit.crowd(g, 14, 8);
  const waiting: [number, number, number][] = [
    [-7.1, 7.1, 0.3],
    [-8.6, 7.1, -0.2],
    [2.4, 6.2, -2.4],
    [-1.6, 8.8, 2.9],
    [-13, 5, 2.6],
  ];
  const names = [PERSON.shortName, "Experience", "Projects", "Contact"];
  let dest = 0;
  const toggle = () => {
    if (going !== "stand") return;
    wantOpen = wantOpen ? 0 : 1;
    sfx.chime();
    sfx.whoosh();
  };
  const nextTrain = () => {
    if (going !== "stand") return;
    wantOpen = 0;
    going = "out";
    speed = 0;
    sfx.whoosh();
  };
  return {
    group: g,
    sky: "#cdeefb",
    cam: { at: [-1.7, 3.8, 1.2], az: 0.82, el: 0.17, w: 14, h: 9.6 },
    phone: { at: [0.6, 3.1, 1.2], az: 0.98, w: 9.8, h: 8 },
    sun: { from: [-7, 25, 13], power: 3.2, ambient: 0.62 },
    act: (n) => (n ? nextTrain() : toggle()),
    picks: [
      {
        obj: cat.target,
        tap: () => {
          cat.jump();
          sfx.meow();
          found++;
          say(found > 1 ? "Mind the cat" : "Mind the cat. It rides for free.");
        },
      },
      { obj: train.g, tap: toggle },
    ],
    update(t, dt) {
      if (going === "in") {
        x = damp(x, HOME, 1.7, dt);
        if (HOME - x < 0.02) {
          x = HOME;
          going = "stand";
          wantOpen = 1;
          sfx.chime();
        }
      } else if (going === "out" && open < 0.05) {
        speed += dt * 16;
        x += speed * dt;
        if (x > 60) {
          x = -52;
          train.write(names[++dest % names.length]);
          going = "in";
          walk = 0;
        }
      }
      open = damp(open, wantOpen, 5, dt);
      train.open(open);
      train.g.position.x = x;
      cat.update(t, dt, 0.62 + 3.02 + 0.02);
      walk = clamp(
        walk + (wantOpen && going === "stand" && open > 0.7 ? dt * 0.42 : wantOpen ? 0 : -dt * 0.8),
      );
      for (let i = 0; i < waiting.length; i++) {
        const [px, pz, a] = waiting[i];
        people.set(
          i,
          px,
          0.8 + Math.abs(Math.sin(t * 1.4 + i)) * 0.03,
          pz,
          a + Math.sin(t * 0.6 + i * 2) * 0.25,
          1.15,
        );
      }
      for (let i = 0; i < 9; i++) {
        const door = train.doorAt[i % 3],
          k = ease(
            walk,
            (Math.floor(i / 3) * 0.2 + (i % 3) * 0.05) as number,
            0.55 + Math.floor(i / 3) * 0.2,
          ),
          out = [4.1, 5.4, 3.7][Math.floor(i / 3)] + (i % 3) * 0.7,
          side = [-1.5, 1.2, 0.1][Math.floor(i / 3)] * k * k;
        const inside = going === "stand" ? 1.15 : 1.1;
        people.set(
          5 + i,
          HOME + door + side,
          0.8 + (k > 0 && k < 1 ? Math.abs(Math.sin(t * 9 + i)) * 0.1 : 0),
          0.7 + out * k,
          k < 1 ? side * 0.4 : Math.sin(i * 7) * 1.4,
          open > 0.03 || k > 0.02 ? inside : 0.0001,
        );
      }
      people.done();
    },
  };
};

/** About: a concourse where four signs point to the four things he does. */
export const about: Builder = ({ kit, sfx, step, reduced }) => {
  const g = new THREE.Group(),
    C = ["#ee3d25", "#1c4fe0", "#0a9a63", "#6b45e8"];
  kit.slab(
    g,
    130,
    0.4,
    90,
    kit.terrazzo("#fff3d0", ["#ffc21f", "#f0a51a", "#ffffff", "#d7a24a", "#8d6b33"]),
    0,
    -0.4,
    0,
    5,
  ).castShadow = false;
  // round tiled hall behind
  const hall = new THREE.CylinderGeometry(24, 24, 17, 64, 1, true, Math.PI * 0.5, Math.PI),
    uv = hall.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 25, uv.getY(i) * 5.6);
  const tile = kit.tiles("#ffc21f").clone();
  tile.side = THREE.BackSide;
  kit.mesh(g, hall, tile, 0, 8.5, 2, false);
  kit.mesh(
    g,
    new THREE.CylinderGeometry(23.8, 23.8, 0.7, 64, 1, true, Math.PI * 0.5, Math.PI),
    new THREE.MeshStandardMaterial({ color: "#fff", side: THREE.BackSide }),
    0,
    5.8,
    2,
    false,
  );
  const places: [number, number][] = [
    [-5.6, 3.0],
    [5.6, 3.6],
    [-6.0, -3.8],
    [5.9, -3.4],
  ];
  const vignettes: THREE.Group[] = [],
    arms: THREE.Group[] = [],
    picks: Pick[] = [];
  let chosen = 0,
    bounce = [9, 9, 9, 9],
    idle = 0;
  const choose = (i: number, by: boolean) => {
    chosen = i;
    bounce[i] = 0;
    step(i);
    if (by) {
      idle = -9;
      sfx.note(i * 2);
    }
  };
  // coloured ways on the floor
  places.forEach(([x, z], i) => {
    const len = Math.hypot(x, z),
      way = kit.box(g, len, 0.03, 0.8, kit.mat(C[i], { rough: 0.35 }), x / 2, 0.005 + i * 0.004, z / 2, 0.01);
    way.rotation.y = -Math.atan2(z, x);
    way.castShadow = false;
    kit.cyl(g, 2.35, 0.14, kit.mat(C[i], { rough: 0.35 }), x, 0, z, 56);
    kit.cyl(g, 2.1, 0.05, "#ffffff", x, 0.13, z, 56);
    const v = new THREE.Group();
    kit.place(g, v, x, 0.18, z);
    vignettes.push(v);
    picks.push({ obj: v, tap: () => choose(i, true) });
  });
  // the post and its four arrows
  kit.cyl(g, 1.2, 0.35, INK, 0, 0, 0, 48);
  kit.cyl(g, 0.26, 10.6, kit.mat("#ffffff", { rough: 0.3 }), 0, 0.3, 0, 30);
  kit.cyl(g, 0.42, 0.2, INK, 0, 10.8, 0, 30);
  CAPABILITIES.forEach((c, i) => {
    const arm = new THREE.Group(),
      dir = places[i][0] < 0 ? -1 : 1,
      W = 6.1,
      Hh = 1.34;
    const s = new THREE.Shape();
    s.moveTo(-0.6, -Hh / 2);
    s.lineTo(W - 0.75, -Hh / 2);
    s.lineTo(W, 0);
    s.lineTo(W - 0.75, Hh / 2);
    s.lineTo(-0.6, Hh / 2);
    s.closePath();
    const plate = new THREE.ExtrudeGeometry(s, {
      depth: 0.26,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 3,
    });
    if (dir < 0) plate.rotateY(Math.PI);
    plate.translate(0, 0, dir < 0 ? 0.13 : -0.13);
    kit.mesh(arm, plate, kit.mat(C[i], { rough: 0.32 }));
    kit.panel(
      arm,
      W - 1.25,
      1.1,
      150,
      (c2, w, h) => {
        c2.fillStyle = C[i];
        c2.fillRect(0, 0, w, h);
        c2.fillStyle = "#fff";
        c2.textBaseline = "middle";
        c2.textAlign = "center";
        const lines = c.title.length > 22 ? c.title.replace(" and ", " and|").split("|") : [c.title];
        let px = lines.length > 1 ? 66 : 92;
        c2.font = `800 ${px}px ${kit.font}, sans-serif`;
        const wide = Math.max(...lines.map((l) => c2.measureText(l).width));
        if (wide > w * 0.96) px *= (w * 0.96) / wide;
        c2.font = `800 ${px}px ${kit.font}, sans-serif`;
        lines.forEach((l, k) =>
          c2.fillText(l, w / 2, h / 2 + px * 0.08 + (k - (lines.length - 1) / 2) * px * 1.06),
        );
      },
      dir * (W / 2 - 0.12),
      0,
      0.2,
    );
    kit.place(g, arm, 0, 9.75 - i * 1.68, 0.1);
    arms.push(arm);
    picks.push({ obj: arm, tap: () => choose(i, true) });
  });
  // 1 product: a browser window and a phone made of the same blocks
  {
    const v = vignettes[0];
    kit.box(v, 2.6, 1.9, 0.18, "#ffffff", -0.3, 0.05, -0.3, 0.1);
    kit.box(v, 2.6, 0.34, 0.2, C[0], -0.3, 1.62, -0.29, 0.08);
    kit.box(v, 0.95, 1.05, 0.08, "#ffc21f", -1, 0.35, -0.18, 0.05);
    for (const k of [0, 1, 2]) kit.box(v, 1.05, 0.2, 0.08, "#cfd6df", 0.25, 0.42 + k * 0.36, -0.18, 0.05);
    kit.box(v, 0.95, 1.75, 0.16, INK, 1.1, 0.03, 0.5, 0.12);
    kit.box(v, 0.8, 1.48, 0.06, "#ffffff", 1.1, 0.16, 0.58, 0.06);
    kit.box(v, 0.6, 0.42, 0.05, "#ffc21f", 1.1, 1.0, 0.62, 0.04);
    kit.box(v, 0.6, 0.18, 0.05, C[0], 1.1, 0.34, 0.62, 0.04);
  }
  // 2 automation: a block of identical robots working in step
  const bots = kit.many(vignettes[1], kit.round(0.42, 0.5, 0.36, 0.1), kit.mat(C[1], { rough: 0.35 }), 16),
    heads = kit.many(vignettes[1], kit.round(0.34, 0.26, 0.3, 0.08), kit.mat("#ffffff"), 16),
    eyes = kit.many(vignettes[1], kit.round(0.24, 0.08, 0.05, 0.02), kit.mat(YELLOW, { glow: 0.5 }), 16);
  // 3 reverse engineering: a parcel of data taken apart, layer by layer
  const layers = ["#0a9a63", "#ffffff", "#ffc21f", "#ffffff", "#0a9a63"].map((c, i) =>
    kit.box(vignettes[2], 1.9 - i * 0.12, 0.26, 1.5 - i * 0.1, c, 0, 0.1 + i * 0.4, 0, 0.08),
  );
  // 4 agents: a question becomes bars
  {
    const v = vignettes[3],
      bubble = kit.box(v, 2.1, 1.05, 0.3, C[3], -0.4, 1.35, -0.3, 0.22);
    bubble.castShadow = true;
    kit.box(v, 0.3, 0.45, 0.24, C[3], -1, 1.08, -0.3, 0.06).rotation.z = 0.5;
    for (const k of [0, 1, 2]) kit.box(v, 0.22, 0.22, 0.1, "#ffffff", -0.95 + k * 0.55, 1.77, -0.12, 0.08);
  }
  const bars = [0, 1, 2, 3].map((k) =>
    kit.box(vignettes[3], 0.34, 1, 0.34, [YELLOW, RED, BLUE, "#0a9a63"][k], -0.75 + k * 0.52, 0, 0.7, 0.06),
  );
  const people = kit.crowd(g, 6, 3);
  return {
    group: g,
    sky: "#ffe08a",
    cam: { at: [0, 4.6, 0], az: 0, el: 0.3, w: 17.6, h: 13.4 },
    phone: { at: [0, 5, 0], w: 12.6, h: 12.6 },
    sun: { from: [-10, 24, 18], power: 3, ambient: 0.5 },
    act: (n) => choose(n ?? (chosen + 1) % 4, true),
    picks,
    update(t, dt) {
      idle += dt;
      if (!reduced && idle > 7) {
        idle = 0;
        choose((chosen + 1) % 4, false);
      }
      for (let i = 0; i < 4; i++) {
        bounce[i] += dt;
        const b = Math.exp(-bounce[i] * 3) * Math.sin(bounce[i] * 13);
        arms[i].rotation.y =
          damp(arms[i].rotation.y, i === chosen ? (places[i][0] < 0 ? 0.13 : -0.13) : 0, 6, dt) + b * 0.02;
        arms[i].position.z = damp(arms[i].position.z, i === chosen ? 0.55 : 0.1, 6, dt);
        const s = 1 + (i === chosen ? 0.12 : 0) + b * 0.12;
        vignettes[i].scale.setScalar(s);
      }
      for (let i = 0; i < 16; i++) {
        const x = -1.05 + (i % 4) * 0.7,
          z = -1.05 + Math.floor(i / 4) * 0.7,
          y = Math.max(0, Math.sin(t * 3.4)) * 0.24;
        bots.set(i, x, 0.28 + y, z);
        heads.set(i, x, 0.68 + y * 1.25, z);
        eyes.set(i, x, 0.69 + y * 1.25, z + 0.15);
      }
      bots.done();
      heads.done();
      eyes.done();
      const apart = chosen === 2 ? 0.34 + Math.sin(t * 1.6) * 0.1 : 0.04;
      layers.forEach((l, i) => {
        l.position.y = damp(l.position.y, 0.24 + i * (0.27 + apart), 5, dt);
        l.rotation.y = (i - 2) * apart * 0.35;
      });
      bars.forEach((b, i) => {
        const h = 0.4 + (chosen === 3 ? 0.65 : 0.35) * (1 + Math.sin(t * 1.5 + i * 1.7)) * 0.7;
        b.scale.y = h;
        b.position.y = h / 2;
      });
      for (let i = 0; i < 6; i++) {
        const a = t * 0.1 * (i % 2 ? 1 : -1) + i * 1.05,
          rr = 9.3 + (i % 3) * 0.9;
        people.set(
          i,
          Math.cos(a) * rr,
          Math.abs(Math.sin(t * 7 + i)) * 0.05,
          Math.sin(a) * rr * 0.75 - 1.5,
          -a + (i % 2 ? 0 : Math.PI),
          1.05,
        );
      }
      people.done();
    },
  };
};

/** Experience: three blue trains side by side, one for each company, under the word itself. */
export const experience: Builder = ({ kit, sfx, go }) => {
  const g = new THREE.Group(),
    white = kit.mat("#ffffff", { rough: 0.35 }),
    blue = kit.mat(BLUE, { rough: 0.3 });
  const floor = kit.terrazzo("#e9f0fb", ["#1c4fe0", "#9db8ee", "#ffffff", "#c2cbd8"]);
  kit.slab(g, 130, 0.1, 80, kit.mat("#aeb9cc", { rough: 0.9 }), 0, -0.1, 0).castShadow = false;
  const X = [-5.4, 0, 5.4],
    picks: Pick[] = [];
  const trains = ROLES.map((r, i) => {
    const track = rails(kit, g, 46, X[i], 0, -14);
    track.rotation.y = Math.PI / 2;
    const t = createTrain(kit, { cars: 2, len: 11, color: BLUE, text: r.company, seed: 20 + i });
    t.g.rotation.y = -Math.PI / 2;
    t.g.position.set(X[i], 0, 0);
    g.add(t.g);
    // buffer stop with the dates
    kit.box(g, 2.7, 0.9, 0.5, white, X[i], 0, 5.4, 0.1);
    kit.sign(
      g,
      `${r.start} – ${r.end}`,
      3.6,
      0.86,
      { bg: "#ffffff", fg: INK, band: BLUE, size: 0.42 },
      X[i],
      1.1,
      5.75,
    );
    const target = stopOf(r.id);
    picks.push({
      obj: t.g,
      tap: () => {
        sfx.chime();
        go(target);
      },
    });
    return t;
  });
  for (const x of [-8.1, -2.7, 2.7, 8.1]) {
    kit.slab(g, 2.2, 0.8, 46, floor, x, 0, -14, 4);
    kit.box(g, 2.2, 0.1, 0.3, YELLOW, x, 0.76, 8.8, 0.02);
    for (const z of [2.2, -8]) kit.cyl(g, 0.24, 6, white, x, 0.7, z, 28);
  }
  for (const s of [-1, 1]) kit.slab(g, 50, 0.8, 46, floor, s * 34.2, 0, -14, 4);
  kit.slab(g, 130, 0.3, 20, floor, 0, -0.2, 16, 4).castShadow = false;
  kit.slab(g, 130, 16, 0.6, kit.tiles("#2f66ee"), 0, 0, -26, 4);
  // the beam that carries the word
  kit.box(g, 19.4, 0.9, 1.1, blue, 0, 6.5, 1.95, 0.12);
  kit.box(g, 19.4, 0.14, 1.2, white, 0, 7.36, 1.95, 0.05);
  const word = kit.letters(
    g,
    "Experience",
    2.5,
    0.85,
    white,
    kit.mat("#ffc21f", { rough: 0.35 }),
    0,
    7.62,
    2.3,
  );
  const scale = 18.4 / word.width;
  word.group.scale.setScalar(scale);
  const people = kit.crowd(g, 12, 5);
  let start = -1,
    clock = 0;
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
  return {
    group: g,
    sky: "#3d72f2",
    cam: { at: [0, 5.1, 2], az: -0.3, el: 0.1, w: 20.4, h: 12 },
    phone: { at: [0, 5.2, 2], az: -0.12, w: 19.4, h: 11.4 },
    sun: { from: [-9, 22, 22], power: 3, ambient: 0.55 },
    act: () => {
      start = clock;
      sfx.whoosh();
    },
    picks,
    update(t, dt) {
      clock += dt;
      if (start < 0) start = clock;
      const a = clock - start;
      trains.forEach((tr, i) => {
        const k = 1 - Math.pow(1 - clamp((a - i * 0.45) / 2.2), 3);
        tr.g.position.z = -34 + 38.2 * k;
      });
      word.list.forEach((m, i) => {
        bounce[i] += dt;
        m.position.y = Math.abs(Math.sin(bounce[i] * 9)) * Math.exp(-bounce[i] * 3) * 0.9;
      });
      for (let i = 0; i < 12; i++) {
        const x = [-8.1, -2.7, 2.7, 8.1][i % 4] + (((i * 37) % 10) / 10 - 0.5) * 1.1,
          z = 4.5 - Math.floor(i / 4) * 3.4 - (i % 3);
        people.set(
          i,
          x,
          0.8 + Math.abs(Math.sin(t * 1.5 + i)) * 0.03,
          z,
          Math.sin(t * 0.5 + i) * 0.7 + (i % 2 ? 1.2 : -1.2),
          1.1,
        );
      }
      people.done();
    },
  };
};
