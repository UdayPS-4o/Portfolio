import * as THREE from "three";
import { project } from "../../../_shared/content";
import { PROJECT_FLOW } from "../../../_shared/story";
import {
  CREAM,
  INK,
  RED,
  TEAL,
  YELLOW,
  box,
  canvasTexture,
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
  picture,
  pop,
  rng,
  rounded,
  seg,
  sign,
  smooth,
  touchable,
  words,
  type Ctx,
} from "../kit3d";
import type { Part } from "./part";

const T = [0, 1.7, 3, 5.2, 7],
  END = 8.6,
  COUNT = 500; // one box for each request that goes out at the same time
const NAMES = PROJECT_FLOW.ecommerce.map((s) => s.name);

/** Where the parts stand, x and z: shoulder to shoulder, so that they read as one shop. */
const SHOP = [-2.85, -1.2],
  GATE = [1.05, 1.0],
  PALLET = [3.75, 0.85],
  BOARD = 4.35;

/** Checkout: the shelf fills, and five hundred orders leave through one gate and stack up as a block. */
export function checkout(ctx: Ctx, root: THREE.Group, stop: number): Part {
  // the shop with its shelf
  const shop = touchable(group(root, SHOP[0], 0, SHOP[1]), () => run.start(0), NAMES[0]),
    front = group(shop);
  front.scale.setScalar(1.42);
  front.add(
    box(3.9, 3.0, 0.3, paint(CREAM, 0.7), 0, 1.5, -0.7, 0.08),
    box(0.3, 3.0, 1.6, paint(CREAM, 0.7), -1.85, 1.5, 0, 0.08),
    box(0.3, 3.0, 1.6, paint(CREAM, 0.7), 1.85, 1.5, 0, 0.08),
    box(3.6, 0.16, 1.4, paint("#ffd9c4"), 0, 1.05, 0, 0.04),
    box(3.9, 0.3, 1.7, paint("#ffd9c4"), 0, 0.15, 0, 0.05),
  );
  for (let i = 0; i < 9; i++) {
    const s = mesh(
      extrude(rounded(0.46, 1.25, 0.2), 0.05, 0.02),
      paint(i % 2 ? CREAM : RED, 0.6),
      -1.84 + i * 0.46,
      2.62,
      1.0,
    );
    s.rotation.x = -0.72;
    front.add(s);
  }
  front.add(box(4.2, 0.2, 0.5, paint(RED), 0, 3.0, 0.45, 0.06));
  // the thing everybody waits for: a pair of sneakers and two boxes
  const goods = group(front, 0, 1.13, 0.15);
  const shoe = (x: number, z: number) => {
    const s = new THREE.Shape();
    s.moveTo(-0.62, 0);
    s.lineTo(0.62, 0);
    s.quadraticCurveTo(0.74, 0.2, 0.52, 0.3);
    s.quadraticCurveTo(0.12, 0.36, -0.06, 0.62);
    s.lineTo(-0.56, 0.62);
    s.quadraticCurveTo(-0.7, 0.3, -0.62, 0);
    const g = group(goods, x, 0.1, z);
    g.add(
      mesh(extrude(s, 0.26, 0.06), paint("#3f6df0", 0.45), 0, 0, -0.13),
      box(1.42, 0.14, 0.44, paint("#ffffff"), 0, -0.03, 0, 0.06),
      box(0.42, 0.09, 0.43, paint(YELLOW), 0.02, 0.24, 0, 0.03),
    );
  };
  shoe(-0.62, 0.25);
  shoe(0.85, 0.05);
  const price = group(front, 1.3, 1.9, 0.75);
  price.add(mesh(extrude(rounded(0.95, 0.5, 0.12), 0.05, 0.02), paint(YELLOW)));
  const drop = words(ctx, "In stock", 0.25, INK);
  drop.position.z = 0.08;
  price.add(drop);

  // the gate
  const gate = touchable(group(root, GATE[0], 0, GATE[1]), () => run.start(2), NAMES[2]);
  gate.rotation.y = 0.3;
  gate.add(
    box(0.5, 2.7, 0.5, paint(TEAL, 0.45), 0, 1.35, -1.6, 0.12),
    box(0.5, 2.7, 0.5, paint(TEAL, 0.45), 0, 1.35, 1.6, 0.12),
    box(0.6, 0.7, 3.9, paint("#14665a", 0.45), 0, 2.75, 0, 0.14),
  );

  // the orders
  const boxes = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.33, 0.33, 0.33),
      own("#ffffff", { roughness: 0.6 }),
      COUNT,
    ),
    o = new THREE.Object3D(),
    c = new THREE.Color(),
    r = rng(3);
  boxes.castShadow = boxes.receiveShadow = true;
  boxes.frustumCulled = false;
  root.add(boxes);
  const S = 0.345,
    rows = Array.from({ length: COUNT }, (_, i) => {
      // block of 10 x 5 x 10, filled layer by layer
      const lay = Math.floor(i / 50),
        x = i % 10,
        z = Math.floor(i / 10) % 5;
      c.set(["#ffe3b0", "#fff6e3", "#f7b92e", "#ffcf7a", "#3f6df0"][Math.floor(r() * 4.25)]);
      boxes.setColorAt(i, c);
      return {
        go: 3 + (i / COUNT) * 1.35 + r() * 0.12,
        y: 0.5 + r() * 1.5,
        z: GATE[1] + (r() - 0.5) * 2.1,
        x0: SHOP[0] + (r() - 0.5) * 4.2,
        z0: 1.0 + r() * 1.9,
        to: [PALLET[0] - 4.5 * S + x * S, 0.32 + lay * S, PALLET[1] - 2 * S + z * S] as const,
        spin: r() * 6,
      };
    });
  const pallet = touchable(group(root, PALLET[0], 0, PALLET[1]), () => run.start(3), NAMES[3]);
  pallet.add(box(3.8, 0.14, 2.1, paint(INK), 0, 0.07, 0, 0.04));

  // the dashboard
  const dash = touchable(group(root, 1.75, 0, -2.75), () => run.start(4), NAMES[4]);
  dash.rotation.y = -0.1;
  const m = project("ecommerce").metric;
  dash.add(
    box(3.9, 2.5, 0.16, paint(INK, 0.35), 0, BOARD, 0, 0.08),
    box(0.3, 3.2, 0.2, paint(INK), 0, 1.6, -0.1, 0.05),
  );
  const face = picture(
    3.72,
    2.32,
    canvasTexture(744, 464, (g) => {
      g.fillStyle = "#fffaf0";
      g.beginPath();
      g.roundRect(0, 0, 744, 464, 20);
      g.fill();
      g.fillStyle = "#e2402f";
      g.font = `700 210px ${ctx.font}`;
      g.fillText(m.value, 40, 220);
      const w = g.measureText(m.value).width + 24;
      g.fillStyle = INK;
      g.font = `600 58px ${ctx.font}`;
      g.fillText("per order", 48 + w, 150);
      g.font = `600 52px ${ctx.font}`;
      g.fillText("at 500+ concurrency", 44, 306);
    }),
  );
  face.position.set(0, BOARD, 0.085);
  dash.add(face);
  const meter = box(1, 0.3, 0.06, paint(TEAL, 0.4), 0, BOARD - 0.82, 0.1, 0.03);
  dash.add(box(3.3, 0.3, 0.03, paint("#eadfc8"), 0, BOARD - 0.82, 0.09, 0.012), meter);

  const tags = NAMES.map((n, i) => {
    const s = sign(ctx, n, { h: 0.46, bg: INK, fg: CREAM });
    s.rotation.x = -0.45;
    s.position.set(
      ...(
        [
          [-4.1, 0.06, 0.85],
          [-1.6, 0.06, 0.85],
          [GATE[0], 3.15, GATE[1]],
          [PALLET[0], 0.06, 2.75],
          [3.0, BOARD + 1.3, -2.7],
        ] as [number, number, number][]
      )[i],
    );
    root.add(s);
    return s;
  });
  facing(tags, -0.3);
  const run = flow(ctx, stop, T, END);
  return {
    pose: { at: [0.0, 2.05, 0], yaw: -0.24, pitch: 0.38, box: [13.0, 8.4] },
    hits: () => [shop, gate, pallet, dash],
    act: (k) => run.start(k),
    update(dt, t, here) {
      const u = run.tick(dt, here),
        full = u < -0.02 ? 1 : 0;
      goods.scale.setScalar(Math.max(0.01, full || pop(u, 0.55, 0.6)));
      price.scale.setScalar(Math.max(0.01, full || pop(u, 1.0, 0.5)));
      price.rotation.z = Math.sin(t * 2.2) * 0.07;
      for (let i = 0; i < COUNT; i++) {
        const q = rows[i],
          sent = clamp((u - 1.35 - (1 - i / COUNT) * 0.5) / 0.22), // the last block leaves, top layer first
          rise = clamp((u - 2.15 - (i % 40) * 0.01) / 0.45),
          f = clamp((u - q.go) / 1.75),
          e = smooth(f);
        if (full || f >= 1 || sent < 1) {
          o.position.set(q.to[0], q.to[1], q.to[2]);
          o.rotation.set(0, 0, 0);
          o.scale.setScalar(f >= 1 || full ? 1 : Math.max(0.001, 1 - sent));
        } else if (f > 0) {
          // through the gate in the middle, then down onto the pallet
          const k = clamp(e * 2),
            j = clamp(e * 2 - 1);
          o.position.set(
            j > 0 ? lerp(GATE[0], q.to[0], j) : lerp(q.x0, GATE[0], k),
            j > 0 ? lerp(q.y, q.to[1], j) + Math.sin(Math.PI * j) * 1.2 : lerp(0.35, q.y, k),
            j > 0 ? lerp(q.z, q.to[2], j) : lerp(q.z0, q.z, k),
          );
          o.rotation.set(q.spin * (1 - j), q.spin * (1 - j), 0);
          o.scale.setScalar(1);
        } else {
          o.position.set(q.x0, 0.2 + Math.abs(Math.sin(t * 9 + q.spin)) * 0.12 * rise, q.z0);
          o.rotation.set(0, q.spin, 0);
          o.scale.setScalar(Math.max(0.001, smooth(rise)));
        }
        o.updateMatrix();
        boxes.setMatrixAt(i, o.matrix);
      }
      boxes.instanceMatrix.needsUpdate = true;
      const done = full || seg(u, 4.7, 6.6);
      meter.scale.x = Math.max(0.02, done * 3.26);
      meter.position.x = -1.63 + done * 1.63;
      const now = u < T[1] ? 0 : u < T[2] ? 1 : u < T[3] ? 2 : u < T[4] ? 3 : 4;
      mark(tags, now, dt);
    },
  };
}
