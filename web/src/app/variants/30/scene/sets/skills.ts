/* Skills: the snack shelf. Five flavours, one shelf each, every single skill is a small pack with its name on it. */
import * as THREE from "three";
import { SKILLS } from "../../../_shared/content";
import { damp } from "../../../_shared/kit";
import { INK } from "../kit";
import { pouchGeometry } from "../packs";
import type { Ctx, StageSet } from "../types";

export const FLAVOURS = ["#ff5a3c", "#ffc21f", "#2fb7e8", "#7b5cff", "#1fb57a"];
const W = 17.6,
  ROW = 2.62;

function wrapWords(s: string, max: number) {
  const parts = s.replace(" / ", "/ ").split(" "),
    lines: string[] = [];
  for (const p of parts) {
    const last = lines[lines.length - 1];
    if (last && (last + " " + p).length <= max) lines[lines.length - 1] = `${last} ${p}`;
    else lines.push(p);
  }
  return lines;
}

export function createSkills({ kit, sound, step }: Ctx, x0: number): StageSet {
  const { mat, box, cyl, mesh, keep, print, words, round } = kit;
  const group = new THREE.Group();
  group.position.set(x0, 0, 0);
  const wood = mat("#fff7e8", 0.5),
    H = SKILLS.length * ROW;
  group.add(
    box(0.5, H + 1.1, 3, wood, -W / 2 - 0.25, 0, -1.2, 0.14),
    box(0.5, H + 1.1, 3, wood, W / 2 + 0.25, 0, -1.2, 0.14),
    box(W, H + 0.6, 0.2, mat("#ffd9c2", 0.8), 0, 0.3, -2.6, 0),
  );
  const title = kit.letters("SKILLS", 1.4, 0.7, mat("#ff5a3c", 0.35));
  title.position.set(0, H + 1.08, -0.6);
  group.add(title, box(W + 1, 0.4, 3, wood, 0, H + 0.68, -1.2, 0.14));

  const shapes = [
    { geo: keep(pouchGeometry(2, 1.95, 0.8)), z: 0.47, y: 0.95 },
    { geo: keep(kit.boxGeo(1.9, 1.85, 0.8, 0.05).clone().translate(0, 0.925, 0)), z: 0.405, y: 0.95 },
    { geo: keep(new THREE.CylinderGeometry(0.9, 0.9, 1.7, 44).translate(0, 0.9, 0)), z: 0.91, y: 0.9 },
    {
      geo: keep(
        new THREE.LatheGeometry(
          [
            [0, 0],
            [0.7, 0],
            [0.8, 0.08],
            [0.8, 1.35],
            [0.6, 1.62],
            [0.3, 1.75],
            [0.3, 1.86],
            [0, 1.86],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
          36,
        ),
      ),
      z: 0.81,
      y: 0.74,
    },
    { geo: keep(kit.boxGeo(2.1, 1.75, 0.36, 0.17).clone().translate(0, 0.9, 0)), z: 0.19, y: 0.92 },
  ];
  const rows = SKILLS.map((s, r) => {
    const y = 0.72 + (SKILLS.length - 1 - r) * ROW,
      color = FLAVOURS[r];
    group.add(
      box(W, 0.2, 2.6, wood, 0, y - 0.2, -1.2, 0.05),
      box(W, 0.52, 0.14, mat(color, 0.35), 0, y - 0.52, 0.16, 0.06),
    );
    const sign = print(
      6,
      0.5,
      (c, w, h) => words(c, s.title, 6, h * 0.55, h * 0.84, r === 1 ? INK : "#fff"),
      120,
    ).mesh;
    sign.position.set(-W / 2 + 3.25, y - 0.26, 0.245);
    group.add(sign);
    const n = s.items.length,
      pitch = Math.min(2.35, (W - 0.7) / n);
    const packs = s.items.map((item, i) => {
      const g = new THREE.Group(),
        sh = shapes[r];
      const body =
        r === 2 ? mat(color, 0.2, 0.35) : r === 3 ? mat(color, 0.12) : mat(color, r === 0 ? 0.3 : 0.45);
      g.add(mesh(sh.geo, body));
      if (r === 2) g.add(cyl(0.84, 0.88, 0.08, mat("#e2e6ee", 0.25, 0.8), 0, 1.75));
      if (r === 3) g.add(cyl(0.34, 0.34, 0.26, "#ffffff", 0, 1.84, 0, 24));
      const lines = wrapWords(item, r === 4 ? 12 : 9),
        long = Math.max(...lines.map((l) => l.length));
      const lh = 0.42,
        w = [1.86, 1.84, 1.78, 1.74, 2.05][r],
        h = Math.max(0.8, lines.length * lh + 0.24);
      const lab = print(
        w,
        h,
        (c, cw, ch) => {
          round(c, 0, 0, cw, ch, 16, "#ffffff");
          const px = Math.min((ch / lines.length) * 0.74, (cw * 1.72) / long, ch * 0.6);
          lines.forEach((l, k) =>
            words(c, l, cw / 2, ch / 2 + (k - (lines.length - 1) / 2) * px * 1.14 + 2, px, INK, {
              align: "center",
              max: cw * 0.93,
              body: true,
            }),
          );
        },
        130,
      ).mesh;
      lab.position.set(0, sh.y, sh.z + 0.035);
      g.add(lab);
      g.position.set((i - (n - 1) / 2) * pitch, y, -0.55);
      g.userData.act = () => {
        act(r);
        hops[r][i].v = 9;
      };
      group.add(g);
      return { g, v: 0, y: 0, home: y };
    });
    return { packs, z: 0 };
  });
  const hops = rows.map((r) => r.packs);
  let cur = 0;
  const act = (which?: number) => {
    cur = which ?? (cur + 1) % rows.length;
    step(cur);
    rows[cur].packs.forEach((p, i) => (p.v = 5 + Math.sin(i * 1.3)));
    sound.tone(392 + cur * 80, { dur: 0.2 });
  };
  return {
    group,
    pose: {
      at: [x0, 7.9, 0],
      az: 0.1,
      el: 0.02,
      w: 19.4,
      h: 17,
      phone: { w: 18.8, h: 16.8, at: [x0, 8, 0] },
    },
    unfold() {},
    act,
    update(dt, t) {
      rows.forEach((r, k) => {
        r.z = damp(r.z, k === cur ? 0.55 : 0, 7, dt);
        r.packs.forEach((p, i) => {
          p.v -= 34 * dt;
          p.y += p.v * dt;
          if (p.y < 0) {
            p.y = 0;
            p.v = p.v < -3 ? -p.v * 0.35 : 0;
          }
          p.g.position.y = p.home + p.y;
          p.g.position.z = -0.75 + r.z;
          p.g.rotation.y = k === cur ? Math.sin(t * 1.6 + i * 0.6) * 0.16 : 0;
        });
      });
    },
  };
}
