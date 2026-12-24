/* Education and the years: a staircase of cartons, one a year, with the work of that year on it and the degree at the top. */
import * as THREE from "three";
import { EDUCATION } from "../../../_shared/content";
import { TIMELINE } from "../../../_shared/story";
import { INK } from "../kit";
import type { PackId, Packs } from "../packs";
import type { Ctx, StageSet } from "../types";

export const YEARS = ["2023", "2024", "2025", "2026", "2027"];
const TINT = ["#ffd23e", "#ff7ab8", "#19c6b0", "#ff7a3d", "#ffffff"];
const X = [-7.2, -3.7, 0, 3.7, 7.2],
  W = [3.4, 3.2, 3.8, 3.2, 3.4];

export function createEducation({ kit, sound, step }: Ctx, x0: number, packs: Packs): StageSet {
  const { mat, box, cyl, tag, print, words } = kit;
  const group = new THREE.Group();
  group.position.set(x0, 0, 0);
  const steps = YEARS.map((y, i) => {
    const g = new THREE.Group(),
      h = 1.7 + i * 1.25;
    g.add(box(W[i], h, 3.6, mat(TINT[i], 0.5), 0, 0, 0, 0.12));
    const num = print(
      W[i] - 0.3,
      1.3,
      (c, w, ph) => words(c, y, w / 2, ph * 0.54, ph * 0.78, INK, { align: "center", max: w * 0.96 }),
      110,
    ).mesh;
    num.position.set(0, h - 0.85, 1.815);
    g.add(num);
    const work = TIMELINE.filter((t) => t.kind !== "study" && t.at.includes(y));
    const items = work.map((t, k) => {
      const p = packs.make(t.id as PackId),
        s = work.length > 1 ? 0.52 : 0.72;
      p.scale.setScalar(s);
      p.position.set(
        (k - (work.length - 1) / 2) * (work.length > 2 ? 1.18 : 1.6),
        h,
        work.length > 2 && k === 1 ? -0.5 : 0.2,
      );
      g.add(p);
      return { p, v: 0, y: 0, home: h };
    });
    g.position.set(X[i], 0, 0);
    g.userData.act = () => act(i);
    group.add(g);
    return { g, h, items, v: 0, y: 0 };
  });
  // the degree on the last step: a mortarboard on a rolled certificate
  const cap = new THREE.Group(),
    navy = mat("#1d2a5c", 0.55);
  const board = box(2.7, 0.14, 2.7, navy, 0, 0.85, 0, 0.05);
  board.rotation.y = Math.PI / 4;
  cap.add(cyl(0.95, 0.8, 0.85, navy, 0, 0, 0, 40), board, cyl(0.14, 0.14, 0.1, "#ffd23e", 0, 0.98, 0, 20));
  const cord = box(0.07, 0.07, 1.7, "#ffd23e", 0.6, 0.98, 0.6, 0.03);
  cord.rotation.y = Math.PI / 4;
  const tassel = new THREE.Group();
  tassel.add(
    cyl(0.05, 0.05, 0.6, "#ffd23e", 0, -0.6, 0, 10),
    cyl(0.09, 0.17, 0.55, "#ffd23e", 0, -1.1, 0, 14),
  );
  tassel.position.set(1.2, 1, 1.2);
  cap.add(cord, tassel);
  cap.position.set(0, steps[4].h, 0);
  cap.rotation.x = 0.1;
  steps[4].g.add(cap);
  const degree = tag(EDUCATION.degree.replace(/,? /g, "\n"), { size: 0.4, bg: "#1d2a5c", fg: "#fff" });
  degree.position.set(0, steps[4].h - 3.35, 1.9);
  steps[4].g.add(degree);
  const school = tag(EDUCATION.school, { size: 0.36 });
  school.position.set(0, steps[4].h - 4.6, 1.95);
  steps[4].g.add(school);
  const word = kit.letters("EDUCATION", 1.25, 0.5, mat("#ffd23e", 0.4));
  word.position.set(-0.6, 9.4, -7.4);
  group.add(word);

  let cur = -1,
    capV = 0,
    capY = 0;
  const act = (which?: number) => {
    cur = which ?? (cur + 1) % YEARS.length;
    step(cur);
    steps[cur].v = 5;
    steps[cur].items.forEach((p, i) => (p.v = 6 + i));
    if (cur === 4) capV = 11;
    sound.tone(330 * Math.pow(1.122, cur * 2), { dur: 0.25 });
  };
  return {
    group,
    pose: {
      at: [x0 + 0.1, 5.4, 0],
      az: -0.24,
      el: 0.16,
      w: 18.8,
      h: 12.4,
      phone: { w: 18.6, h: 12.6, at: [x0 - 0.2, 5.4, 0] },
    },
    unfold() {},
    act,
    update(dt, t) {
      steps.forEach((s) => {
        s.v += (-120 * s.y - 7 * s.v) * dt;
        s.y += s.v * dt;
        s.g.scale.y = 1 + s.y * 0.35;
        s.items.forEach((p) => {
          p.v -= 30 * dt;
          p.y += p.v * dt;
          if (p.y < 0) {
            p.y = 0;
            p.v = p.v < -3 ? -p.v * 0.35 : 0;
          }
          p.p.position.y = p.home + p.y;
        });
      });
      capV -= 26 * dt;
      capY += capV * dt;
      if (capY < 0) {
        capY = 0;
        capV = capV < -4 ? -capV * 0.35 : 0;
      }
      cap.position.y = steps[4].h + capY;
      cap.rotation.y = t * 0.25 + capY * 1.2;
      tassel.rotation.x = Math.sin(t * 2.2) * 0.15 + capV * 0.02;
    },
  };
}
