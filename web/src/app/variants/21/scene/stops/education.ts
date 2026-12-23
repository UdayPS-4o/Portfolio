import * as THREE from "three";
import { EDUCATION, PROJECTS } from "../../../_shared/content";
import { TIMELINE } from "../../../_shared/story";
import { rng } from "../../../_shared/kit";
import { ITEM } from "../crowd";
import { C, type Build } from "../kit";
import { formation, paint } from "../shapes";

const YEARS = [2023, 2024, 2025, 2026, 2027];
/** Five steps, one for each year of the degree, with everyone in caps. What else he did that year is on the step. */
export const education: Build = (kit, root) => {
  const az = 0.26,
    r = rng(141),
    wide = 50,
    rise = 4.6,
    run = 6,
    per = 84,
    crowd = formation(YEARS.length * per),
    tones = [C.cobalt, C.leaf, C.butter, C.coral, C.navy];
  YEARS.forEach((y, i) => {
    const h = (i + 1) * rise,
      z = 12 - i * run,
      b = kit.block(wide - i * 1.2, h, run, tones[i], 0.2);
    b.position.set(0, h / 2, z);
    root.add(b);
    // what began that year; Akin, which has no end, fills the year after it
    const did = TIMELINE.filter((e) => e.kind !== "study" && e.at.endsWith(String(y))).map(
      (e) => PROJECTS.find((x) => x.id === e.id)?.short ?? e.label,
    );
    const words = y === 2027 ? [EDUCATION.degree] : did.length ? did : ["Akin"];
    const ink = tones[i] === C.butter ? C.ink : C.white,
      year = kit.word(String(y), 3, ink, true),
      line = kit.word(words.join(", "), 1.9, ink, true);
    const yw = (year.geometry as THREE.PlaneGeometry).parameters.width,
      lw = (line.geometry as THREE.PlaneGeometry).parameters.width,
      fy = h - rise / 2 + 0.55,
      left = -(wide - i * 1.2) / 2 + 1;
    year.position.set(left + yw / 2, fy, z + run / 2 + 0.03);
    line.position.set(left + yw + 1 + lw / 2, fy - 0.1, z + run / 2 + 0.03);
    root.add(year, line);
    for (let q = 0; q < per; q++) {
      const k = i * per + q,
        c = q % 28;
      crowd.x[k] = (c - 13.5) * ((wide - 5 - i * 1.2) / 28) + (r() - 0.5) * 0.3;
      crowd.z[k] = z + (Math.floor(q / 28) - 1) * 1.55 - 0.2 + (r() - 0.5) * 0.3;
      crowd.y[k] = h;
      crowd.s[k] = 1.35;
      crowd.item[k] = ITEM.cap;
      paint(crowd, k, q % 7 === 0 ? C.white : [C.ink, C.navy, "#2b2358"][q % 3]);
    }
  });
  /* caps in the air */
  const geo = kit.keep(new THREE.BoxGeometry(0.62, 0.07, 0.62)),
    caps = new THREE.InstancedMesh(geo, kit.mat(C.ink), crowd.n),
    m = new THREE.Matrix4(),
    e = new THREE.Euler(),
    q4 = new THREE.Quaternion(),
    p = new THREE.Vector3(),
    one = new THREE.Vector3(1, 1, 1),
    spin = Float32Array.from({ length: crowd.n }, () => r());
  caps.castShadow = true;
  caps.frustumCulled = false;
  root.add(caps);
  let from = 0,
    time = 0;
  const AIR = 1.9;
  return {
    crowd,
    cam: { at: [0, 10.4, 1], az, el: 0.4, w: 59, h: 42 },
    rogue: { reach: 34, z: 21 },
    update({ t }) {
      time = t;
      if (t - from > 7) from = t;
      const any = t - from < AIR + 0.6;
      caps.visible = any;
      for (let k = 0; k < crowd.n; k++) {
        const a = t - from - spin[k] * 0.4,
          up = a > 0 && a < AIR;
        crowd.item[k] = up ? 0 : ITEM.cap;
        crowd.arm[k] = a > -0.25 && a < AIR + 0.25 ? 1 : 0;
        if (!any) continue;
        const u = a / AIR;
        p.set(
          crowd.x[k] + (up ? Math.sin(spin[k] * 40) * 1.2 * Math.sin(u * Math.PI) : 0),
          up ? crowd.y[k] + 1.6 + 4 * u * (1 - u) * (6 + spin[k] * 6) : -60,
          crowd.z[k],
        );
        e.set(u * 9 * (spin[k] + 0.4), u * 5, u * 7 * spin[k]);
        m.compose(p, q4.setFromEuler(e), one);
        caps.setMatrixAt(k, m);
      }
      caps.instanceMatrix.needsUpdate = true;
    },
    act() {
      if (time - from > AIR + 0.4) from = time;
      return `Caps up. Degree years: ${EDUCATION.years}.`;
    },
    who: (k) => `Class photo, ${YEARS[Math.floor(k / per)]}.`,
  };
};
