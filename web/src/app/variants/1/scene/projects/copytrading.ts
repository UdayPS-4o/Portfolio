import * as THREE from "three";
import { project } from "../../../_shared/content";
import { PROJECT_FLOW } from "../../../_shared/story";
import {
  BLUE,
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
  mark,
  mesh,
  paint,
  pop,
  seg,
  sign,
  touchable,
  words,
  type Ctx,
} from "../kit3d";
import type { Part } from "./part";

const T = [0, 1.6, 3.2, 4.8],
  END = 6.6,
  GAP = 2.9;
const NAMES = PROJECT_FLOW.copytrading.map((s) => s.name);
const SHARE = [0.62, 0.9, 1.2]; // each copier wallet has its own share

/** Copy trading: one wallet's swap goes into a block; three wallets have copied it by the block after. */
export function copytrading(ctx: Ctx, root: THREE.Group, stop: number): Part {
  // two chains of blocks that move on together
  const chains = ["Solana", "EVM"].map((name, row) => {
    const color = row ? "#7b4fd6" : "#159a8c",
      dark = row ? "#9a74ee" : "#35bfae",
      line = group(root, 0, 0, row ? -3.3 : -0.75);
    const blocks = Array.from({ length: 7 }, () => {
      const g = group(line);
      g.add(box(1.75, 1.45, 1.75, paint(color, 0.4), 0, 0.75, 0, 0.13));
      const lid = group(g, 0, 1.44, -0.875);
      lid.add(box(1.75, 0.3, 1.75, paint(dark, 0.4), 0, 0.14, 0.875, 0.12));
      // the link to the next block
      const ring = mesh(
        new THREE.TorusGeometry(0.34, 0.11, 12, 28).scale(1.45, 1, 1),
        paint(YELLOW, 0.3, 0.3),
        GAP / 2,
        0.72,
        0,
      );
      g.add(ring);
      const w = words(ctx, "Block", 0.5, "#ffffff");
      w.position.set(0, 0.86, 0.882);
      g.add(w);
      return { g, lid };
    });
    const s = sign(ctx, name, { h: 0.46, bg: color, fg: "#ffffff" });
    s.position.set(-4.35, 1.95, 0.7);
    s.rotation.x = -0.5;
    line.add(s);
    return { blocks, line };
  });

  const wallet = (x: number, z: number, color: string, k: number, step: number, hint: string) => {
    const g = touchable(group(root, x, 0, z), () => run.start(step), hint),
      w = group(g);
    w.scale.setScalar(k);
    w.rotation.x = -0.25;
    w.add(
      box(1.6, 1.1, 0.42, paint(color, 0.6), 0, 0.6, 0, 0.14),
      box(1.6, 0.42, 0.5, paint(color, 0.45), 0, 0.98, 0.0, 0.14),
      box(0.62, 0.36, 0.52, paint(CREAM, 0.6), 0.56, 0.6, 0.02, 0.1),
      mesh(new THREE.SphereGeometry(0.09, 16, 12), paint(INK), 0.46, 0.6, 0.29),
    );
    return { g, w };
  };
  const target = wallet(-4.6, 2.5, "#ff6f3c", 1.1, 0, "Target wallet"),
    copiers = [1.35, 3.15, 5.2].map((x, i) =>
      wallet(x, 2.5, [BLUE, "#d94fa0", RED][i], [0.72, 0.92, 1.12][i], 2, "Copier wallet"),
    );

  /** A swap: one coin for another, with the arrow between them. */
  const swap = () => {
    const g = group(root);
    const coin = (x: number, c: string) => {
      const q = mesh(
        new THREE.CylinderGeometry(0.34, 0.34, 0.13, 32).rotateX(Math.PI / 2),
        paint(c, 0.3),
        x,
        0,
        0,
      );
      q.add(mesh(new THREE.TorusGeometry(0.25, 0.03, 8, 32), paint("#ffffff", 0.4), 0, 0, 0.065));
      g.add(q);
      return q;
    };
    const a = coin(-0.3, YELLOW),
      b = coin(0.3, "#2fc4b2"),
      s = new THREE.Shape();
    [
      [-0.22, -0.05],
      [0.02, -0.05],
      [0.02, -0.16],
      [0.24, 0],
      [0.02, 0.16],
      [0.02, 0.05],
      [-0.22, 0.05],
    ].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    const arrow = mesh(extrude(s, 0.05, 0.015), paint(INK));
    g.add(arrow);
    return { g, a, b, arrow };
  };
  const trade = swap(),
    copies = SHARE.map(swap);

  // the reader, where a swap is taken apart
  const reader = touchable(group(root, -1.55, 0, 2.6), () => run.start(1), NAMES[1]);
  reader.add(
    box(2.3, 0.24, 1.2, paint(INK, 0.4), 0, 0.12, 0, 0.1),
    box(2.0, 0.06, 0.9, paint("#dff3b4", 0.6), 0, 0.25, 0, 0.03),
  );

  const next = sign(ctx, `${project("copytrading").metric.value} block`, {
    h: 0.62,
    bg: YELLOW,
    fg: INK,
    post: 0.35,
  });
  root.add(next);
  const tags = NAMES.map((n, i) => {
    const s = sign(ctx, n, { h: 0.44, bg: INK, fg: CREAM });
    s.rotation.x = -0.5;
    s.position.set(
      ...(
        [
          [-4.2, 0.06, 3.75],
          [-1.55, 0.06, 3.75],
          [3.3, 0.06, 3.85],
          [1.45, 1.95, 0.7],
        ] as [number, number, number][]
      )[i],
    );
    root.add(s);
    return s;
  });
  let turn = 0,
    prev = 0;
  facing([...tags, next], 0.16);
  const run = flow(ctx, stop, T, END, 2.2);
  return {
    pose: { at: [0.35, 1.0, 0.3], yaw: 0.16, pitch: 0.6, box: [13, 8.2] },
    hits: () => [target.g, reader, ...copiers.map((c) => c.g)],
    act: (k) => run.start(k),
    update(dt, t, here) {
      const u = run.tick(dt, here);
      if (u < prev - 2 && prev > END) turn = 1 - turn;
      prev = u;
      const on = chains[turn],
        z = turn ? -3.3 : -0.75,
        shift = seg(u, END + 0.3, END + 1.6) * GAP;
      chains.forEach((c, k) =>
        c.blocks.forEach((b, i) => {
          b.g.position.x = (i - 2.5) * GAP - shift;
          const mine = c === on,
            open = !mine
              ? 0
              : i === 2
                ? seg(u, 0.4, 0.7) * (1 - seg(u, 1.2, 1.5)) + seg(u, 1.7, 2) * (1 - seg(u, 2.5, 2.8))
                : i === 3
                  ? seg(u, 4.7, 5) * (1 - seg(u, 5.8, 6.1))
                  : 0;
          b.lid.rotation.x = -open * 1.25;
          b.g.position.y =
            Math.max(0, Math.sin(t * 1.3 - i * 0.7 + k)) ** 10 * 0.06 +
            (mine && ((i === 2 && u > 1.4 && u < 1.7) || (i === 3 && u > 6.05 && u < 6.35)) ? 0.1 : 0);
        }),
      );
      const N = [-GAP / 2, 1.2, z],
        N1 = [GAP / 2, 1.2, z],
        home = [-4.6, 1.3, 2.4],
        desk = [-1.55, 0.95, 2.6];
      if (u < 1.6) hop(trade.g, home, N, seg(u, 0.35, 1.25), 1.7);
      else hop(trade.g, N, desk, seg(u, 1.8, 2.6), 1.6);
      const apart = seg(u, 2.55, 2.95) * 0.32;
      trade.a.position.x = -0.3 - apart;
      trade.b.position.x = 0.3 + apart;
      trade.arrow.scale.setScalar(Math.max(0.01, 1 + apart * 2.4));
      trade.g.rotation.y = u < 2.6 ? u * 5 * (1 - seg(u, 2.1, 2.6)) : Math.sin(t * 1.5) * 0.1;
      grow(trade.g, pop(u, 0.15, 0.4) * (u > 1.25 && u < 1.75 ? 0.01 : 1) * (1 - seg(u, 3.4, 3.7)));
      copies.forEach((c, i) => {
        const w = copiers[i].g.position,
          at = [w.x - 0.1, 1.45 + SHARE[i] * 0.25, w.z];
        if (u < 4.8) hop(c.g, desk, at, seg(u, 3.25 + i * 0.16, 4 + i * 0.16), 1.1);
        else hop(c.g, at, N1, seg(u, 4.95 + i * 0.2, 5.6 + i * 0.2), 1.5);
        grow(c.g, SHARE[i] * pop(u, 3.2 + i * 0.16, 0.35) * (1 - seg(u, 5.5 + i * 0.2, 5.7 + i * 0.2)));
        c.g.rotation.y = Math.sin(t * 1.7 + i) * 0.2;
        copiers[i].g.position.y = Math.sin(clamp((u - 4 - i * 0.16) / 0.35) * Math.PI) * 0.16;
      });
      next.position.set(GAP / 2, 1.62, z);
      grow(next, pop(u, 6.05, 0.5) * (1 - seg(u, END + 0.15, END + 0.5)));
      const now = u < T[1] ? 0 : u < T[2] ? 1 : u < T[3] ? 2 : 3;
      mark(tags, now, dt);
    },
  };
}
