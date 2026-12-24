import * as THREE from "three";
import { ROLE_FLOW } from "../../_shared/story";
import {
  BLUE,
  CREAM,
  INK,
  RED,
  TEAL,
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
  light,
  mark,
  mesh,
  own,
  paint,
  picture,
  pop,
  rng,
  rounded,
  screen,
  seg,
  sign,
  smooth,
  touchable,
  tube,
  words,
  type Ctx,
  type World,
} from "./kit3d";

const T = [0, 1.7, 3.6, 5.2, 7],
  END = 8.8;
const NAMES = ROLE_FLOW.tradyon.map((s) => s.name);
/** Example questions. The chart shapes are only drawings: no figures are claimed. */
const ASK = [
  { q: "Where does our tea go?", bars: [6, 4, 3, 5, 2] },
  { q: "Which routes grew?", bars: [2, 3, 4, 5, 6] },
  { q: "Compare spice exports", bars: [3, 6, 2, 5, 4] },
];
const COLORS = [RED, YELLOW, BLUE, TEAL, "#8b5cd6"];

/** Tradyon: on a desk, a question leaves the chat, runs through a workflow into trade data and comes back as a chart. */
export function desk(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#ffb199");
  const sun = light(scene, { sky: "#fff6ef", ground: "#e79a86", hemi: 1.65, power: 2.5, pos: [-5, 9, 6.5] });
  const top = mesh(new THREE.PlaneGeometry(80, 80), own("#ffb199", { roughness: 0.8 }), 0, 0, 0, false);
  top.rotation.x = -Math.PI / 2;
  scene.add(top);
  scene.add(box(11.4, 0.08, 6.6, paint("#ffe9d6", 0.9), 0.1, 0.04, 0.5, 0.04));

  // the chat on its screen
  const shot = screen(900, 640),
    mon = touchable(group(scene, -2.9, 0, -1.45), () => run.start(0), "Chat");
  mon.rotation.y = 0.2;
  mon.add(
    box(4.7, 3.35, 0.16, paint(INK, 0.3), 0, 2.25, 0, 0.07),
    box(0.7, 0.6, 0.12, paint("#dfe4ee", 0.3), 0, 0.4, -0.1),
    box(1.9, 0.09, 1.1, paint("#dfe4ee", 0.3), 0, 0.12, 0, 0.04),
  );
  const glass = picture(4.5, 3.16, shot.tex);
  glass.position.set(0, 2.25, 0.086);
  mon.add(glass);
  let turn = 0;
  const drawChat = (stage: number) =>
    shot.draw((g, w, h) => {
      g.fillStyle = "#f4f6fb";
      g.beginPath();
      g.roundRect(0, 0, w, h, 18);
      g.fill();
      g.fillStyle = "#1c8172";
      g.beginPath();
      g.roundRect(0, 0, w, 92, [18, 18, 0, 0]);
      g.fill();
      g.fillStyle = "#fff";
      g.font = `700 46px ${ctx.font}`;
      g.textBaseline = "middle";
      g.fillText("Trade chat", 36, 49);
      const text = ASK[turn].q;
      g.font = `600 46px ${ctx.font}`;
      const tw = g.measureText(text).width + 60;
      g.fillStyle = "#2b5fd9";
      g.beginPath();
      g.roundRect(w - tw - 32, 122, tw, 86, 30);
      g.fill();
      g.fillStyle = "#fff";
      g.fillText(text, w - tw - 2, 167);
      g.fillStyle = "#fff";
      g.strokeStyle = "#d5dcea";
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(32, 238, stage > 1 ? 720 : 230, stage > 1 ? 370 : 86, 30);
      g.fill();
      g.stroke();
      if (stage < 2) {
        g.fillStyle = "#8b96ad";
        for (let i = 0; i < 3; i++) {
          g.beginPath();
          g.arc(98 + i * 48, 281, 12, 0, 7);
          g.fill();
        }
      } else
        ASK[turn].bars.forEach((n, i) => {
          g.fillStyle = COLORS[i];
          const hh = n * (stage > 2 ? 46 : 14);
          g.beginPath();
          g.roundRect(86 + i * 128, 572 - hh, 86, hh, 10);
          g.fill();
        });
    });
  drawChat(0);

  // the question becomes an object
  const bubble = group(scene),
    shape = rounded(1.5, 0.95, 0.3);
  bubble.add(mesh(extrude(shape, 0.2, 0.05), paint("#2b5fd9", 0.4), 0, 0, -0.1));
  const tail = mesh(new THREE.ConeGeometry(0.2, 0.4, 4), paint("#2b5fd9", 0.4), 0.4, -0.58, 0);
  tail.rotation.set(0, Math.PI / 4, Math.PI);
  const query = words(ctx, "?", 0.95, "#ffffff");
  query.position.set(0, 0, 0.17);
  bubble.add(tail, query);

  // Dify workflow: three blocks, wired one after the other
  const nodes = [
    [0.55, -1.35],
    [2.35, -1.85],
    [4.15, -1.35],
  ].map(([x, z], i) => {
    const g = touchable(group(scene, x, 0.08, z), () => run.start(1), "Dify workflow"),
      m = own(["#ffffff", "#ffffff", "#ffffff"][i], { roughness: 0.4 });
    g.add(
      box(1.25, 0.62, 1.1, m, 0, 0.31, 0, 0.16),
      box(0.78, 0.1, 0.62, paint([YELLOW, "#8b5cd6", TEAL][i]), 0, 0.65, 0, 0.05),
    );
    return { g, m, x, z };
  });
  scene.add(
    tube(
      [
        [-0.6, 0.3, -1.2],
        [0.55, 0.3, -1.35],
        [1.45, 0.3, -1.75],
        [2.35, 0.3, -1.85],
        [3.3, 0.3, -1.75],
        [4.15, 0.3, -1.35],
        [4.6, 0.3, -0.3],
        [4.2, 0.3, 0.8],
      ],
      0.055,
      paint(INK),
      0.5,
    ),
  );
  const seeds = [0, 1, 2].map((i) => {
    const s = box(0.34, 0.34, 0.34, paint([YELLOW, "#8b5cd6", TEAL][i], 0.35), 0, 0, 0, 0.09);
    scene.add(s);
    return s;
  });

  // BigQuery: an open tray of trade data
  const tray = touchable(group(scene, 3.75, 0.08, 1.6), () => run.start(2), "BigQuery");
  tray.add(
    box(2.9, 0.34, 2.3, paint("#3d7bf0", 0.45), 0, 0.17, 0, 0.12),
    box(2.62, 0.06, 2.02, paint("#234fae"), 0, 0.335, 0, 0.03),
  );
  // the answer lands on its own plate
  const plate = touchable(group(scene, -0.9, 0.08, 2.0), () => run.start(3), "Chart");
  plate.add(box(4.1, 0.16, 1.7, paint("#ffffff", 0.5), 0, 0.08, 0, 0.07));
  for (let i = 0; i < 5; i++)
    plate.add(box(0.46, 0.03, 0.46, paint("#ffd6c8", 0.7), -1.5 + i * 0.75, 0.165, 0, 0.012)); // one pale square for each bar to come
  const N = 20,
    S = 0.36,
    cubes = new THREE.InstancedMesh(
      new THREE.BoxGeometry(S, S, S),
      own("#ffffff", { roughness: 0.45 }),
      N * 2,
    ),
    o = new THREE.Object3D(),
    c = new THREE.Color(),
    r = rng(8);
  cubes.castShadow = cubes.receiveShadow = true;
  cubes.frustumCulled = false;
  scene.add(cubes);
  const grey = ["#ffffff", "#cfe0ff", "#9dbdff"];
  const seats: { from: [number, number, number]; to: [number, number, number]; bar: number; at: number }[] =
    [];
  const seat = () => {
    seats.length = 0;
    ASK[turn].bars.forEach((n, b) => {
      for (let k = 0; k < n; k++) {
        const i = seats.length;
        seats.push({
          from: [3.75 - 1.02 + (i % 5) * 0.51, 0.08 + 0.36 + S / 2, 1.6 - 0.72 + Math.floor(i / 5) * 0.48],
          to: [-0.9 - 1.5 + b * 0.75, 0.24 + S / 2 + k * (S + 0.012), 2.0],
          bar: b,
          at: k * 0.12 + b * 0.06 + r() * 0.05,
        });
      }
    });
  };
  seat();
  // the rest of the data stays in the tray
  for (let i = 0; i < N; i++) {
    o.position.set(3.75 - 1.02 + (i % 5) * 0.51, 0.08 + 0.12 + S / 2, 1.6 - 0.72 + Math.floor(i / 5) * 0.48);
    o.updateMatrix();
    cubes.setMatrixAt(N + i, o.matrix);
    cubes.setColorAt(N + i, c.set(grey[(i * 7) % 3]));
  }

  const tags = NAMES.map((n, i) => {
    const s = sign(ctx, n, { h: 0.46, bg: i === 1 || i === 2 ? INK : RED, fg: CREAM });
    s.rotation.x = -0.5;
    scene.add(s);
    return s;
  });
  tags[0].position.set(-4.0, 0.1, 0.55);
  tags[1].position.set(2.35, 0.1, -0.75);
  tags[2].position.set(3.75, 0.1, 3.0);
  tags[3].visible = false;
  tags[4].position.set(-0.9, 0.1, 3.15);

  facing(tags, -0.18);

  // the phone we fall into next
  const ph = group(scene, -4.6, 0.08, 2.1);
  ph.rotation.y = 0.35;
  ph.add(
    box(0.95, 0.1, 1.9, paint(INK, 0.3), 0, 0.05, 0, 0.05),
    box(0.86, 0.02, 1.8, own("#ff5a45", { emissive: "#ff5a45", emissiveIntensity: 0.35 }), 0, 0.103, 0, 0.01),
  );

  const run = flow(ctx, 4, T, END);
  let stage = 0;
  const next = () => {
    turn = (turn + 1) % ASK.length;
    seat();
    stage = -1;
  };
  let prev = 0;
  return {
    scene,
    sun,
    shade: 8,
    poses: [{ at: [0.25, 0.95, 0.35], yaw: -0.18, pitch: 0.62, box: [12.7, 7.9] }],
    exit: [-4.6, 0.2, 2.1],
    hits: () => [mon, ...nodes.map((n) => n.g), tray, plate],
    act: (_l, k) => {
      if (!k) next();
      run.start(Number(k ?? 0));
    },
    update(dt, t, local) {
      const u = run.tick(dt, Math.abs(local) < 0.4);
      if (prev > END && u < 1) next();
      prev = u;
      const st = u < 5.2 ? 0 : u < 7.1 ? 2 : 3;
      if (st !== stage) drawChat((stage = st));
      // out of the screen, towards the workflow
      hop(bubble, [-1.9, 2.4, -0.9], [0.35, 1.5, -1.3], seg(u, 0.5, 1.6), 0.7);
      bubble.rotation.y = 0.2 + Math.sin(u * 3) * 0.12;
      grow(bubble, pop(u, 0.1, 0.45) * (1 - seg(u, 1.6, 1.85)));
      nodes.forEach((n, i) => {
        const hit = clamp(1 - Math.abs(u - (2.1 + i * 0.5)) / 0.3);
        n.g.position.y = 0.08 - smooth(hit) * 0.14;
        n.m.color.set(u > 2.1 + i * 0.5 && u < END + 1.8 ? ["#ffe7a8", "#e4d6ff", "#bfeee2"][i] : "#ffffff");
      });
      seeds.forEach((s, i) => {
        const a = 1.7 + i * 0.12,
          leg = clamp((u - a) / 0.5, 0, 3 - 1e-6),
          k = Math.floor(leg),
          f = smooth(leg - k),
          pts = [
            [0.4, 1.4, -1.3],
            ...nodes.slice(0, i + 1).map((n) => [n.x, 0.95, n.z]),
            [3.4 + i * 0.35, 0.8, 1.5],
          ];
        const A = pts[Math.min(k, pts.length - 1)],
          B = pts[Math.min(k + 1, pts.length - 1)];
        hop(s, A, B, f, A === B ? 0 : 0.6);
        s.rotation.set(u * 2, u * 3, 0);
        grow(s, pop(u, a, 0.3) * (1 - seg(u, 3.5, 3.8)));
      });
      for (let i = 0; i < N; i++) {
        const q = seats[i],
          lift = seg(u, 3.65 + (i % 5) * 0.08, 4.4 + (i % 5) * 0.08),
          fly = seg(u, 5.2 + q.at, 6 + q.at),
          back = u < 0 ? 0 : 1;
        o.position.set(
          lerp(q.from[0], q.to[0], fly),
          lerp(q.from[1] - 0.1 + lift * 1.0 + Math.sin(t * 2 + i) * 0.04 * lift * (1 - fly), q.to[1], fly) +
            Math.sin(Math.PI * fly) * 1.3,
          lerp(q.from[2], q.to[2], fly),
        );
        o.rotation.set(0, fly * Math.PI * 2 * (i % 2 ? 1 : -1), 0);
        o.scale.setScalar(back ? 1 : 0.001);
        o.updateMatrix();
        cubes.setMatrixAt(i, o.matrix);
        cubes.setColorAt(
          i,
          c.set(grey[(i * 5) % 3]).lerp(tint.set(COLORS[q.bar]), Math.max(fly, lift * 0.35)),
        );
      }
      cubes.instanceMatrix.needsUpdate = true;
      if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
      const now = u < T[1] ? 0 : u < T[2] ? 1 : u < T[3] ? 2 : 4;
      mark(tags, now, dt);
    },
  };
}
const tint = new THREE.Color();
