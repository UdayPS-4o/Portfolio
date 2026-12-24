/* Copy Trading: a twin pack. The yellow side trades; one block later the violet side does the same, each in its own share. */
import * as THREE from "three";
import { damp } from "../../../_shared/kit";
import { createFlight, createSequence, createStage, type Spot } from "../stage";
import type { Ctx, StageSet } from "../types";

const Y = "#ffcf1f",
  V = "#7b4dff",
  BEAT = 1.5;

export function createCopyTrading({ kit, sound, step }: Ctx): StageSet {
  const stage = createStage(kit, {
    floor: "#ffe272",
    split: "#a98bff",
    wall: "#ffe88c",
    wallSplit: "#b79dff",
  });
  const { mat, box, mesh, keep, tag, print } = kit;

  // wallets: folded leather blocks that open like a mouth
  const wallet = (s: number, color: string, clasp: string) => {
    const g = new THREE.Group(),
      m = mat(color, 0.35),
      inner = mat("#ffffff", 0.6);
    g.add(box(3, 2, 0.4, m, 0, 0, -0.32, 0.18), box(2.8, 1.75, 0.3, inner, 0, 0.1, 0, 0.1));
    const lid = new THREE.Group();
    const seam = print(2.8, 1.55, (c, W, H) => {
      c.strokeStyle = "rgba(255,255,255,.75)";
      c.lineWidth = 6;
      c.setLineDash([16, 11]);
      c.beginPath();
      c.roundRect(12, 12, W - 24, H - 24, 26);
      c.stroke();
    }).mesh;
    seam.position.set(0, 0.875, 0.176);
    lid.add(seam, box(3, 1.75, 0.34, m, 0, 0, 0, 0.16), box(0.85, 0.6, 0.2, clasp, 1.18, 0.62, 0.2, 0.1));
    lid.position.set(0, 0.02, 0.24);
    g.add(lid);
    g.scale.setScalar(s);
    return { g, lid, open: 0, want: 0, s };
  };
  const target = wallet(1.9, Y, V);
  target.g.position.set(-4.7, 0, -1.4);
  target.g.userData.act = () => act();
  stage.add(target.g, 0);
  const tName = tag("Target wallet", { size: 0.58 });
  tName.position.set(-4.7, 4.5, -1.6);
  stage.add(tName, 0.2);
  const SHARE = [1.42, 1, 0.7],
    AT: [number, number][] = [
      [2.9, -2.4],
      [6.3, -1.2],
      [8.1, 1.2],
    ];
  const copiers = SHARE.map((s, i) => {
    const w = wallet(s, V, Y);
    w.g.position.set(AT[i][0], 0, AT[i][1]);
    w.g.userData.act = () => act();
    stage.add(w.g, 0.3 + i * 0.12);
    return w;
  });
  const cName = tag("Copier wallets", { size: 0.58 });
  cName.position.set(5, 3.6, -2.4);
  stage.add(cName, 0.5);

  // tokens: thick coins, a pile for every wallet
  const coinGeo = keep(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 40));
  const PILE = 7;
  const pile = (x: number, z: number, s: number, color: string) => {
    const list = Array.from({ length: PILE }, (_, i) => {
      const c = mesh(
        coinGeo,
        mat(color, 0.25, 0.35),
        x + Math.sin(i * 2.3) * 0.05 * s,
        0.1 * s + i * 0.21 * s,
        z,
      );
      c.scale.setScalar(s);
      c.visible = i < 2;
      stage.add(c, 0.6);
      return { c, fly: createFlight(c, 2.6) };
    });
    return { list, n: 2, x, z, s };
  };
  const tp = pile(-1.7, 1.3, 1.45, "#19c6b0"),
    cps = SHARE.map((s, i) =>
      pile(AT[i][0] + (i === 2 ? 0.2 : 0.2), AT[i][1] + 1.35 + s * 0.4, s * 0.95, "#19c6b0"),
    );
  cps.forEach((p, i) => {
    p.x = [2.1, 5.1, 7.2][i];
    p.z = [0.9, 1.5, 2.9][i];
    p.list.forEach((k, j) => k.c.position.set(p.x, 0.1 * p.s + j * 0.21 * p.s, p.z));
  });
  const add = (p: typeof tp, from: Spot) => {
    if (p.n >= PILE) {
      p.n = 1;
      p.list.forEach((k, i) => (k.c.visible = i < 1));
    }
    const k = p.list[p.n],
      y = 0.1 * p.s + p.n * 0.21 * p.s;
    p.n++;
    k.fly.go(from, { x: p.x, y, z: p.z }, 0.7, 2.2, undefined, 6.28);
  };

  // the chain: blocks pass along the front, one lands every beat
  const BLOCKS = 7,
    GAP = 2.05;
  const chain = Array.from({ length: BLOCKS }, () => {
    const g = new THREE.Group();
    const b = box(1.55, 1.0, 1.3, mat("#ffffff", 0.35), 0, 0, 0, 0.14);
    const mark = box(0.7, 0.12, 0.7, mat(Y, 0.3), 0, 0.98, 0, 0.06),
      mark2 = box(0.7, 0.12, 0.7, mat(V, 0.3), 0, 0.98, 0, 0.06);
    const link = box(0.7, 0.22, 0.22, mat("#1b1a2e", 0.35), GAP / 2, 0.4, 0, 0.06);
    mark.visible = mark2.visible = false;
    g.add(b, mark, mark2, link);
    stage.props.add(g);
    return { g, mark, mark2, id: 0 };
  });
  const t1 = tag("Trade", { size: 0.46, bg: Y }),
    t2 = tag("Next block", { size: 0.46, bg: V, fg: "#fff" });
  for (const x of [t1, t2]) {
    x.scale.setScalar(0.001);
    stage.props.add(x);
  }
  const chainName = tag("Blocks on the chain", { size: 0.46 });
  chainName.position.set(-1.2, 0, 7.4);
  stage.add(chainName, 0.7);
  let head = 0,
    beat = 0,
    tradeAt = -99,
    grow = 1,
    pending = false;
  const seq = createSequence();
  const act = () => {
    pending = true;
    step(0);
    target.want = 1;
  };
  const land = () => {
    head++;
    if (pending) {
      pending = false;
      tradeAt = head;
      step(1);
      sound.tone(440, { dur: 0.18 });
      add(tp, { x: -4.7, y: 4, z: 0 });
      seq.play([
        [
          0.7,
          () => {
            step(2);
            copiers.forEach((c) => (c.want = 1));
            target.want = 0;
          },
        ],
        [
          BEAT,
          () => {
            step(3);
            SHARE.forEach((s, i) => add(cps[i], { x: AT[i][0], y: 2.2 * s, z: AT[i][1] + 0.4 }));
            sound.tone(660, { dur: 0.3 });
          },
        ],
        [BEAT + 0.8, () => copiers.forEach((c) => (c.want = 0))],
      ]);
    }
  };
  return {
    group: stage.group,
    pose: {
      at: [0.8, 1.5, 0.8],
      az: 0.02,
      el: 0.36,
      w: 18.4,
      h: 9.8,
      phone: { w: 20.4, h: 11, at: [0.7, 1.4, 1.2] },
    },
    unfold(k) {
      stage.unfold(k);
      grow = Math.max(0.001, Math.min(1, (k - 0.5) * 2.4));
    },
    act,
    update(dt, t) {
      seq.update(dt);
      beat += dt;
      if (beat >= BEAT) {
        beat -= BEAT;
        land();
      }
      const f = Math.min(1, beat / 0.45),
        slide = 1 - (1 - f) ** 3;
      chain.forEach((c, i) => {
        const id = Math.floor((head - i) / 1),
          slot = i; // slot 0 is the newest block, on the right
        c.g.position.set(
          5.2 - (slot + slide - 1) * GAP - 0.2,
          0.06 + (slot === 0 ? (1 - slide) * 2.6 : 0),
          5,
        );
        c.g.scale.setScalar(grow * (slot === BLOCKS - 1 ? 1 - slide : 1) + 0.001);
        c.mark.visible = id === tradeAt;
        c.mark2.visible = id === tradeAt + 1;
      });
      const age = head - tradeAt;
      const show = (g: THREE.Object3D, on: boolean, slot: number) => {
        g.scale.setScalar(damp(g.scale.x, on ? 1 : 0.001, 12, dt));
        g.visible = g.scale.x > 0.02;
        g.position.set(5.0 - (slot + slide - 1) * GAP, 1.35, 5.1);
      };
      show(t1, age >= 0 && age < 6, age);
      show(t2, age >= 1 && age < 5, age - 1 - 0.35);
      for (const p of [tp, ...cps]) for (const k of p.list) k.fly.update(dt);
      for (const w of [target, ...copiers]) {
        w.open = damp(w.open, w.want, 8, dt);
        w.lid.rotation.x = w.open * 0.75;
      }
      target.g.rotation.y = 0.16 + Math.sin(t * 0.9) * 0.03;
    },
  };
}
