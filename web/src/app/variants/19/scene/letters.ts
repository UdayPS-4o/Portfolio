/* The two chapter openings: EXPERIENCE stands on a viaduct in the sun, PROJECTS lies in the sea, seen from above. */
import * as THREE from "three";
import { Font } from "three/examples/jsm/loaders/FontLoader.js";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import typeface from "three/examples/fonts/optimer_bold.typeface.json";
import { chapter } from "../../_shared/story";
import { rng } from "../../_shared/kit";
import { Build, Crowd, hop, seg } from "./lib";
import {
  CORAL,
  CREAM,
  GOLD,
  INK,
  ROSE,
  group,
  waves,
  type Ctx,
  type P,
  type Pal,
  type Station,
} from "./station";

const font = new Font(typeface as unknown as ConstructorParameters<typeof Font>[0]);
type Letter = { geo: THREE.BufferGeometry; x: number; w: number };
/** Solid letters in a row, centred on x, standing on y = 0. */
function word(text: string, size: number, depth: number, gap: number, bevel = 0.05) {
  let x = 0;
  const out: Letter[] = [...text].map((ch) => {
    const geo = new TextGeometry(ch, {
      font,
      size,
      height: depth,
      curveSegments: 10,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 1,
    });
    geo.computeBoundingBox();
    const bb = geo.boundingBox!,
      w = bb.max.x - bb.min.x;
    geo.translate(-(bb.min.x + bb.max.x) / 2, bevel, -depth / 2);
    const l = { geo, x: x + w / 2, w };
    x += w + gap;
    return l;
  });
  for (const l of out) l.x -= (x - gap) / 2;
  return { letters: out, width: x - gap };
}
/** Letters that hop when they are tapped, one by one or as a wave. */
function hopping(meshes: THREE.Object3D[], base: number[], high: number) {
  const since = meshes.map(() => 9);
  return {
    tap(hit: THREE.Object3D) {
      const i = meshes.indexOf(hit);
      if (i >= 0) since[i] = 0;
      return i >= 0;
    },
    move(k: number, dt: number) {
      meshes.forEach((m, i) => {
        since[i] += dt;
        const a = since[i],
          one = a < 1.4 ? Math.abs(Math.sin(a * 5)) * Math.exp(-a * 2.6) : 0,
          all = hop(k, (i / meshes.length) * 0.62, (i / meshes.length) * 0.62 + 0.36);
        m.position.y = base[i] + (one * 1.3 + all) * high;
      });
    },
  };
}

/* 2. EXPERIENCE. The word climbs over a viaduct with three gates, one for each company. */
export function experienceWord(c: Pal, k: Ctx): Station {
  const { letters, width } = word("EXPERIENCE", 2.9, 0.95, 0.24),
    half = width / 2 + 1,
    gates = chapter("experience").items,
    tint = [ROSE, GOLD, "#4f9f98"],
    b = new Build();
  const deck = (x: number) => 3.6 + ((x + half) / (half * 2)) * 1.5; // the road rises to the right
  b.box(0, -1.1, 0.4, half * 2 + 2.4, 1.1, 6.6, c.a).box(0, -1.35, 0.4, half * 2 + 2.8, 0.4, 7, CREAM);
  const bay = (half * 2) / 9;
  for (let i = 0; i < 9; i++) {
    const x = -half + bay * (i + 0.5),
      gate = [1, 4, 7].indexOf(i),
      top = deck(x);
    b.arcade(x, 0, 0, "z", bay, top, 3, 1, i % 2 ? "#fbe0b8" : "#f9d3a2", gate >= 0 ? 0.74 : 0.6, 0.84);
    b.box(x, top, 0, bay + 0.02, 0.24, 3.3, CREAM);
    b.box(x, 0.02, -1.42, bay * 0.8, top * 0.8, 0.08, gate >= 0 ? tint[gate] : "#d9705f");
    if (gate >= 0) {
      // the open gates: coloured frame, steps, a carpet to the edge
      b.box(x - bay * 0.43, 0, 1.6, 0.2, top * 0.72, 0.3, tint[gate]).box(
        x + bay * 0.43,
        0,
        1.6,
        0.2,
        top * 0.72,
        0.3,
        tint[gate],
      );
      b.box(x, top * 0.72, 1.6, bay * 1.02, 0.34, 0.34, tint[gate]);
      b.box(x, 0, 2.5, bay * 0.66, 0.06, 2.2, tint[gate]);
      b.stairs(x, 0, 2.3, [0, 0, -1], 3, bay * 0.7, 0.12, 0.3, CREAM);
    } else b.box(x, 0, 1.85, bay * 0.5, 0.5, 0.5, CREAM).ball(x, 0.75, 1.85, 0.42, "#6fa98c");
  }
  const g = group(b.mesh(k.mat)),
    base: number[] = [];
  const meshes = letters.map((l, i) => {
    const m = new Build().add(l.geo, i % 2 ? "#fffaf0" : "#fff1d8").mesh(k.mat);
    const y = deck(l.x) + 0.24;
    m.position.set(l.x, y, -0.35);
    base.push(y);
    g.add(m);
    return m;
  });
  // three people on their way to the gates
  const crowd = new Crowd(
    new Build().cyl(0, 0, 0, 0.24, 0.62, "#ffffff", 0.09, 14).ball(0, 0.74, 0, 0.17, "#fff6ea"),
    k.mat,
    9,
  );
  for (let i = 0; i < 9; i++) crowd.color(i, tint[Math.floor(i / 3)]);
  g.add(crowd.mesh);
  const jump = hopping(meshes, base, 0.9);
  let last = 0;
  return {
    g,
    az: 0.62,
    el: 0.36,
    dur: 2.6,
    marks: [],
    labels: gates.map((q, i) => ({
      text: q.label,
      at: [-half + bay * (1.5 + i * 3), deck(-half + bay * (1.5 + i * 3)) * 0.72 - 0.5, 1.9],
    })),
    path: [
      [-half + 0.4, deck(-half) + 0.24, 1],
      [half - 0.4, deck(half) + 0.24, 1],
    ],
    tap: jump.tap,
    play: (p, t) => {
      jump.move(p, Math.min(0.1, Math.max(0, t - last)));
      last = t;
      for (let i = 0; i < 9; i++) {
        const q = (t * 0.09 + (i % 3) / 3 + i * 0.04) % 1;
        crowd.set(
          i,
          -half + bay * (1.5 + Math.floor(i / 3) * 3) + ((i % 3) - 1) * 0.3,
          0.1 + Math.abs(Math.sin(t * 7 + i)) * 0.06,
          3.4 - q * 4.4,
          seg(q, 0, 0.1),
          Math.PI,
        );
      }
    },
  };
}

/* 6. PROJECTS. Eight islands in deep water, seen from high above; stepping stones lead across. */
export function projectsWord(c: Pal, k: Ctx): Station {
  const { letters, width } = word("PROJECTS", 3.6, 1.5, 0.42, 0.06),
    names = chapter("projects").items,
    tint = [GOLD, CREAM, CORAL, "#ffe08a", "#8fd6c0", CREAM, GOLD, CORAL],
    r = rng(6),
    b = new Build();
  waves(b, r, 3.6, 17, -1.08, c.b, 90);
  const g = group(),
    base: number[] = [];
  const meshes = letters.map((l, i) => {
    const foam = word("PROJECTS"[i], 3.6, 0.06, 0, 0.2).letters[0].geo;
    foam.rotateX(-Math.PI / 2).translate(l.x, -1.08, 1.8);
    b.add(foam, "#d8f3ee");
    const geo = l.geo;
    geo.rotateX(-Math.PI / 2).translate(0, 0.75, 1.8);
    const m = new Build().add(geo, "#2c5f78").tops(tint[i]).mesh(k.mat);
    m.position.x = l.x;
    base.push(-1.1);
    g.add(m);
    return m;
  });
  // five little boats, one for each project, sail round the word
  const hull = new THREE.Shape([
    new THREE.Vector2(-0.9, 0.4),
    new THREE.Vector2(-0.6, 0),
    new THREE.Vector2(0.6, 0),
    new THREE.Vector2(1, 0.4),
  ]);
  const fleet = names.map((_, i) => {
    const s = new Build();
    s.add(
      new THREE.ExtrudeGeometry(hull, { depth: 0.7, bevelEnabled: false }).translate(0, 0, -0.35),
      "#fffaf0",
    );
    s.box(0, 0.4, 0, 0.07, 1.7, 0.07, INK);
    s.add(
      new THREE.ExtrudeGeometry(
        new THREE.Shape([
          new THREE.Vector2(0.08, 0.6),
          new THREE.Vector2(0.95, 0.6),
          new THREE.Vector2(0.08, 2.05),
        ]),
        {
          depth: 0.05,
          bevelEnabled: false,
        },
      ),
      [GOLD, ROSE, CORAL, "#8fd6c0", "#ffe08a"][i],
    );
    const m = group(s.mesh(k.mat));
    m.scale.setScalar(1.25);
    g.add(m);
    return m;
  });
  g.add(b.mesh(k.mat));
  const jump = hopping(meshes, base, 0.7),
    path: P[] = letters.map((l, i) => [l.x, 0.52, i % 2 ? 0.9 : -0.9]);
  let last = 0;
  return {
    g,
    az: 0.7,
    el: 1.02,
    dur: 2.8,
    marks: [],
    labels: names.map((q, i) =>
      i % 2
        ? { text: q.label, at: [0, 2.7, 0], on: fleet[i] }
        : { text: q.label, at: [0, -0.1, 0.5], on: fleet[i], below: true },
    ),
    path: [[-width / 2 - 0.4, -0.7, 0], ...path],
    tap: jump.tap,
    play: (p, t) => {
      jump.move(p, Math.min(0.1, Math.max(0, t - last)));
      last = t;
      fleet.forEach((m, i) => {
        const x =
            -width / 2 +
            (i + 0.5) * (width / 5) -
            [0.7, 0, 0.6, 0, 2.6][i] +
            Math.sin(t * 0.22 + i * 1.3) * 0.5, // the last one leaves room for the button
          front = i % 2 === 0;
        m.position.set(
          x,
          Math.sin(t * 1.4 + i) * 0.05 - 1.08 + hop(p, i * 0.12, i * 0.12 + 0.3) * 0.5,
          front ? 4.3 : -3.8,
        );
        m.rotation.set(Math.sin(t * 1.1 + i) * 0.06, Math.cos(t * 0.22 + i * 1.3) > 0 ? 0 : Math.PI, 0);
      });
    },
  };
}
