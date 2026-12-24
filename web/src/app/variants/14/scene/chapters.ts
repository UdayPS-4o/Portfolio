/* The two chapter openings: a whole word of huge caps, and one key for every item that follows. */
import type * as THREE from "three";
import { clamp, damp, smooth, span } from "../../_shared/kit";
import { chapter } from "../../_shared/story";
import { C } from "./kit3d";
import { Spring, type SceneDef, type Stage } from "./stage";

/** On a phone the keys are larger, and five of them stand in two rows. */
const BIG = { w: 6.7, d: 2.6, perRow: 3 };
function itemKeys(s: Stage, id: "experience" | "projects", wide: number, z: number, mats: THREE.Material[]) {
  const { items } = chapter(id),
    { w, d, perRow } = s.kit.portrait ? BIG : { w: wide, d: 1.7, perRow: items.length };
  return items.map((it, i) => {
    const row = Math.floor(i / perRow),
      inRow = Math.min(perRow, items.length - row * perRow),
      x = ((i % perRow) - (inRow - 1) / 2) * (w + 0.35),
      p = s.part(x, 0, z + (s.kit.portrait ? 0.5 : 0) + row * (d + 0.25), 11 + i),
      k = s.kit.key(it.label, w, d, mats[i % mats.length], C.plum, p, [0, 0, 0], 0.8, 0.78),
      spr = new Spring(240, 11);
    let want = 0;
    s.touch(
      k.body,
      () => {
        spr.hit(-9);
        s.host.click(0.9);
        setTimeout(() => s.host.go(it.id), 160);
      },
      (on) => (want = on ? 0.4 : 0),
    );
    return (dt: number) => void (k.position.y = clamp(spr.tick(dt, want), -0.45, 0.8));
  });
}

/** EXPERIENCE: ten tall caps that rise like a wall and are typed from left to right. */
export function experienceWord(s: Stage): SceneDef {
  const { M, mesh, cap, lettering } = s.kit,
    W = 2.06,
    letters = [..."EXPERIENCE"].map((ch, i) => {
      const p = s.part((i - 4.5) * W, 0.1, -0.6, i),
        g = s.kit.group(p),
        body = mesh(cap(W - 0.04, 3, 1.5), i % 2 ? M.plum : M.coral, g),
        l = lettering(ch, 1.6, 2.1, i % 2 ? C.cream : C.plum, 1.1);
      l.rotation.x = -Math.PI / 2;
      l.position.y = 1.49;
      l.scale.set(0.98, 1.22, 1);
      g.add(l);
      const spr = new Spring(200, 10);
      let want = 0;
      s.touch(
        body,
        () => {
          spr.hit(-11);
          s.host.click(0.7 + i * 0.03);
          s.host.type(ch);
        },
        (on) => (want = on ? -0.3 : 0),
      );
      return (dt: number, t: number, calm: number) => {
        const y = clamp(spr.tick(dt, want), -0.8, 0.8);
        g.position.y = 0.9 + y + calm * Math.sin(t * 1.4 - i * 0.55) * 0.16;
        g.rotation.x = 0.42;
      };
    }),
    keys = itemKeys(s, "experience", 4.6, 3.3, [M.sun, M.cream, M.mint]);
  return {
    foot: [21.4, 9.4],
    inside: (dx, dz) =>
      (Math.abs(dx) < 10.5 && dz > -2.4 && dz < 1.3) ||
      (s.kit.portrait
        ? Math.abs(dx) < 10.6 && dz > 1 && dz < 5.3
        : Math.abs(dx) < 7.4 && Math.abs(dz - 3.3) < 1),
    land: (dx, dz) => (dz < -4.6 ? clamp((-dz - 4) * 0.22, 0, 1.6) : 0),
    run: () => s.host.wave(),
    frame(dt, t, _, calm) {
      letters.forEach((f) => f(dt, t, calm));
      keys.forEach((f) => f(dt));
    },
  };
}

/** PROJECTS: eight caps standing upright on a stair, turning to face the visitor as they arrive. */
export function projectsWord(s: Stage): SceneDef {
  const { M, mesh, cap, lettering, box } = s.kit,
    W = 2.5,
    mats = [M.mint, M.cream, M.sun, M.coral],
    letters = [..."PROJECTS"].map((ch, i) => {
      const x = (i - 3.5) * W,
        high = 0.35 + 0.32 * Math.min(i, 7 - i),
        p = s.part(x, 0, -1.1, i);
      mesh(box(W - 0.1, high, 2, 0.12), M.violet, p, 0, high / 2, 0);
      const g = s.kit.group(p, 0, high + 1.32, 0),
        body = mesh(cap(W - 0.12, 2.6, 1.15), mats[i % 4], g);
      body.rotation.x = Math.PI / 2;
      body.position.z = -0.55;
      const l = lettering(ch, 1.8, 1.9, C.plum, 1.12);
      l.position.z = 0.6;
      l.scale.set(1.02, 1.06, 1);
      g.add(l);
      const spr = new Spring(90, 5);
      let turn = -1.4;
      s.touch(body, () => {
        spr.hit(7);
        s.host.click(0.8 + i * 0.05);
        s.host.type(ch);
      });
      return (dt: number, t: number, on: number, calm: number) => {
        turn = damp(turn, on > 0.75 ? 0 : -1.4 * smooth(span(1 - on, 0.2, 1)), 5 - i * 0.35, dt);
        g.rotation.y = turn + spr.tick(dt) + calm * Math.sin(t * 0.8 + i * 0.5) * 0.07;
        g.rotation.x = -0.12;
      };
    }),
    keys = itemKeys(s, "projects", 3.75, 2.4, [M.sun, M.mint, M.coral, M.cream, M.violet]);
  return {
    foot: [21.4, 8],
    inside: s.kit.portrait ? (dx, dz) => Math.abs(dx) < 10.7 && dz > -4 && dz < 7.2 : undefined,
    land: (dx, dz) => (dz < -4 ? 1.2 + Math.sin(dx * 0.5) * 0.7 : 0),
    run: () => s.host.wave(),
    frame(dt, t, on, calm) {
      letters.forEach((f) => f(dt, t, on, calm));
      keys.forEach((f) => f(dt));
    },
  };
}
