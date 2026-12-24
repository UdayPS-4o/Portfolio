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
  grow,
  hop,
  mark,
  mesh,
  paint,
  picture,
  pop,
  rounded,
  screen,
  seg,
  sign,
  touchable,
  tube,
  words,
  type Ctx,
} from "../kit3d";
import type { Part } from "./part";

const T = [0, 1.5, 3.1, 4.7, 6.1],
  END = 8;
const NAMES = PROJECT_FLOW.fieldops.map((s) => s.name);
const FLOOR = 0.2,
  BUBBLE = 1.75;

/** The order on its way: at the message, at the agent, in the adapter, at the open drawer, in the drawer. */
const p1 = [-3.4, 2.1, -0.4],
  p2 = [-1.75, 1.9, 3.1],
  p3 = [0.75, 0.95, 2.15],
  p4 = [1.6, 3.2, 1.15],
  p5 = [1.6, 2.9, -0.1],
  LIVE = [
    [3.2, 1.6, 2.1],
    [4.3, 1.6, 2.1],
    [5.6, 1.5, 2.5],
  ];
/** Where things stand on the island. The old cabinet is the middle of it all, everything else gathers around it. */
const AT = {
  chat: [-3.75, -0.9],
  agent: [-1.75, 2.4],
  orm: [0.75, 2.15],
  erp: [0.65, -1.35],
  live: [4.1, 1.9],
} as const;
const DRAWER = 5; // the one that opens for the order

/** Field Ops: a chat message is read by an agent, slips through an adapter into the old files, and shows up everywhere. */
export function fieldops(ctx: Ctx, root: THREE.Group, stop: number): Part {
  // one island for the whole business, with the way of an order laid into it
  root.add(
    box(11.9, 0.34, 7.5, paint("#ef7f2e", 0.7), 0.3, 0.0, 0.55, 0.16),
    box(11.5, 0.1, 7.1, paint("#ff9d4a", 0.75), 0.3, 0.15, 0.55, 0.05),
  );

  // WhatsApp: a green message
  const chat = touchable(group(root, AT.chat[0], FLOOR, AT.chat[1]), () => run.start(0), NAMES[0]);
  const b = group(chat, 0, BUBBLE, 0);
  b.scale.setScalar(1.4);
  b.add(mesh(extrude(rounded(2.1, 1.5, 0.5), 0.34, 0.07), paint("#27b45f", 0.4), 0, 0, -0.17));
  const tail = mesh(new THREE.ConeGeometry(0.26, 0.6, 4), paint("#27b45f", 0.4), -0.62, -0.85, 0);
  tail.rotation.set(0, Math.PI / 4, Math.PI + 0.35);
  b.add(tail);
  [1.3, 1.05, 0.7].forEach((w, i) =>
    b.add(box(w, 0.17, 0.06, paint(CREAM), -(1.3 - w) / 2, 0.36 - i * 0.36, 0.25, 0.03)),
  );

  // Gemini agent: a four-pointed star that reads
  const star = new THREE.Shape(),
    R = 0.98;
  star.moveTo(0, R);
  star.quadraticCurveTo(0.13, 0.13, R, 0);
  star.quadraticCurveTo(0.13, -0.13, 0, -R);
  star.quadraticCurveTo(-0.13, -0.13, -R, 0);
  star.quadraticCurveTo(-0.13, 0.13, 0, R);
  const agent = touchable(group(root, AT.agent[0], FLOOR, AT.agent[1]), () => run.start(1), NAMES[1]);
  agent.add(mesh(new THREE.CylinderGeometry(0.72, 0.82, 0.26, 40), paint(CREAM), 0, 0.13, 0));
  const gem = group(agent, 0, 1.45, 0);
  gem.add(mesh(extrude(star, 0.26, 0.1, 18), paint("#3f6df0", 0.25), 0, 0, -0.13));
  const small = mesh(extrude(star, 0.2, 0.1, 12), paint(YELLOW, 0.3), 0.75, 0.75, 0);
  small.scale.setScalar(0.3);
  gem.add(small);

  // DBF ORM: an adapter with a slot, between today's web and yesterday's files
  const orm = touchable(group(root, AT.orm[0], FLOOR, AT.orm[1]), () => run.start(2), NAMES[2]);
  orm.add(
    box(0.42, 1.7, 1.7, paint("#7b4fd6", 0.45), -0.42, 0.85, 0, 0.08),
    box(0.42, 1.7, 1.7, paint("#5b36b0", 0.45), 0.42, 0.85, 0, 0.08),
    box(1.26, 0.36, 1.7, paint("#7b4fd6", 0.45), 0, 1.72, 0, 0.1),
  );
  for (let i = 0; i < 3; i++)
    orm.add(box(0.5, 0.16, 0.2, paint(YELLOW, 0.3), 0.85, 0.5 + i * 0.4, 0.3, 0.03));

  // Desktop ERP: a big old cabinet of data files that nobody has to touch
  const erp = touchable(group(root, AT.erp[0], FLOOR, AT.erp[1]), () => run.start(3), NAMES[3]);
  const files = group(erp);
  files.scale.setScalar(1.36);
  files.add(
    box(2.9, 3.3, 1.7, paint("#e8dcc0", 0.75), 0, 1.65, 0, 0.1),
    box(3.05, 0.2, 1.85, paint("#cdbd97", 0.75), 0, 3.3, 0, 0.06),
  );
  const drawers = Array.from({ length: 8 }, (_, i) => {
    const g = group(files, -0.7 + (i % 2) * 1.4, 0.5 + Math.floor(i / 2) * 0.76, 0.8);
    g.add(
      box(1.28, 0.66, 0.24, paint("#f6eeda", 0.7), 0, 0, 0, 0.05),
      box(0.42, 0.08, 0.1, paint(INK), 0, -0.17, 0.15, 0.02),
    );
    const w = words(ctx, ".DBF", 0.26, INK);
    w.position.set(0, 0.13, 0.125);
    g.add(w);
    return g;
  });
  drawers[DRAWER].add(box(1.16, 0.5, 0.95, paint("#cdbd97", 0.8), 0, -0.04, -0.5, 0.03));

  // Web and mobile: the same rows, live
  const live = touchable(group(root, AT.live[0], FLOOR, AT.live[1]), () => run.start(4), NAMES[4]);
  live.rotation.y = -0.06;
  const screens = group(live);
  screens.scale.setScalar(1.24);
  screens.add(box(2.7, 1.8, 0.12, paint(INK, 0.35), -0.2, 1.05, 0, 0.07));
  screens.add(box(0.92, 1.72, 0.12, paint(INK, 0.35), 1.45, 0.98, 0.4, 0.055));
  const web = screen(520, 340),
    app = screen(200, 390);
  const webFace = picture(2.56, 1.66, web.tex),
    appFace = picture(0.83, 1.62, app.tex);
  webFace.position.set(-0.2, 1.05, 0.064);
  appFace.position.set(1.45, 0.98, 0.464);
  screens.add(webFace, appFace);
  let rows = -1;
  const drawRows = (n: number) => {
    if (n === rows) return;
    rows = n;
    const list = (g: CanvasRenderingContext2D, w: number, h: number, top: number, head: string) => {
      g.fillStyle = "#fffdf6";
      g.beginPath();
      g.roundRect(0, 0, w, h, 20);
      g.fill();
      g.fillStyle = INK;
      g.font = `700 ${top * 0.52}px ${ctx.font}`;
      g.textBaseline = "middle";
      g.fillText(head, 18, top * 0.55);
      const rh = (h - top - 14) / 4;
      for (let i = 0; i < 4; i++) {
        const fresh = n && i === 0;
        g.fillStyle = fresh ? "#27b45f" : "#efe7d4";
        g.beginPath();
        g.roundRect(14, top + i * rh, w - 28, rh - 10, 12);
        g.fill();
        g.fillStyle = fresh ? "#fff" : "#b9ad90";
        g.fillRect(28, top + i * rh + rh / 2 - 12, (w - 60) * (0.75 - ((i * 3) % 4) * 0.12), 13);
      }
    };
    web.draw((g, w, h) => list(g, w, h, 72, "Orders"));
    app.draw((g, w, h) => list(g, w, h, 70, "Orders"));
  };
  drawRows(0);

  root.add(
    tube(
      [
        [-3.75, 0.2, -0.9],
        [-3.6, 0.2, 1.2],
        [-1.75, 0.2, 2.4],
        [-0.6, 0.2, 2.3],
        [0.75, 0.2, 2.15],
        [1.0, 0.2, 1.0],
        [2.4, 0.2, 0.8],
        [4.1, 0.2, 1.9],
      ],
      0.1,
      paint(CREAM, 0.5),
      0.4,
    ),
  );

  const order = group(root);
  order.add(
    box(0.86, 0.62, 0.08, paint(CREAM, 0.6), 0, 0, 0, 0.04),
    box(0.5, 0.09, 0.03, paint("#27b45f"), -0.06, 0.14, 0.05, 0.01),
    box(0.62, 0.07, 0.03, paint(INK), 0, -0.02, 0.05, 0.01),
    box(0.38, 0.07, 0.03, paint(INK), -0.12, -0.16, 0.05, 0.01),
  );
  const beams = [0, 1, 2].map(() => {
    const m = mesh(new THREE.SphereGeometry(0.13, 16, 12), paint("#27b45f", 0.3));
    root.add(m);
    return m;
  });

  const tags = NAMES.map((n, i) => {
    const s = sign(ctx, n, { h: 0.46, bg: INK, fg: CREAM });
    s.rotation.x = -0.5;
    s.position.set(
      ...(
        [
          [-4.75, 0.22, 0.75],
          [-1.8, 0.22, 3.75],
          [0.75, 0.22, 3.55],
          [0.65, 4.85, -1.0],
          [4.1, 0.22, 3.25],
        ] as [number, number, number][]
      )[i],
    );
    root.add(s);
    return s;
  });
  facing(tags, 0.22);
  const run = flow(ctx, stop, T, END);
  return {
    pose: { at: [0.3, 1.65, 0.4], yaw: 0.2, pitch: 0.46, box: [12.7, 8.6] },
    hits: () => [chat, agent, orm, erp, live],
    act: (k) => run.start(k),
    update(dt, t, here) {
      const u = run.tick(dt, here);
      b.position.y = BUBBLE + Math.sin(t * 1.8) * 0.05 + Math.sin(clamp(u / 0.6) * Math.PI) * 0.35;
      gem.rotation.y = Math.sin(t * 0.8) * 0.3 + seg(u, 1.6, 2.9) * Math.PI * 2;
      gem.position.y = 1.45 + Math.sin(t * 1.5) * 0.07;
      gem.scale.setScalar(1 + Math.sin(clamp((u - 1.5) / 1.5) * Math.PI) * 0.16);
      if (u < 2.9) hop(order, p1, p2, seg(u, 0.55, 1.5), 1);
      else if (u < 4.1) hop(order, p2, p3, seg(u, 2.9, 3.6), 0.7);
      else if (u < 5.2) hop(order, p3, p4, seg(u, 4.1, 4.95), 0.6);
      else hop(order, p4, p5, seg(u, 5.2, 5.6), 0);
      order.rotation.set(-0.1, 0.2 + seg(u, 1.6, 2.6) * Math.PI * 2, 0);
      grow(order, pop(u, 0.35, 0.4) * (1 - seg(u, 5.5, 5.8)) * 1.35);
      const pull = seg(u, 4.6, 5) * (1 - seg(u, 5.65, 6));
      drawers.forEach((d, i) => (d.position.z = 0.8 + (i === DRAWER ? pull * 0.8 : 0)));
      beams.forEach((m, i) => {
        const f = clamp((u - 6.05 - i * 0.14) / 0.7);
        hop(m, p5, LIVE[i], f, 0.9);
        grow(m, f > 0 && f < 1 ? 1 : 0);
      });
      drawRows(u > 6.75 || u < -0.5 ? 1 : 0);
      live.position.y = Math.sin(clamp((u - 6.75) / 0.4) * Math.PI) * 0.16 + FLOOR;
      const now = u < T[1] ? 0 : u < T[2] ? 1 : u < T[3] ? 2 : u < T[4] ? 3 : 4;
      mark(tags, now, dt);
    },
  };
}
