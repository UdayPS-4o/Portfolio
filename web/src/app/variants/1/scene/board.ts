import * as THREE from "three";
import { chapter } from "../../_shared/story";
import { JOURNEY, stopOf } from "../journey";
import {
  CREAM,
  INK,
  RED,
  YELLOW,
  box,
  canvasTexture,
  damp,
  extrude,
  group,
  lerp,
  light,
  mesh,
  own,
  paint,
  rng,
  rounded,
  sign,
  touchable,
  tube,
  type Ctx,
  type World,
} from "./kit3d";
import { word } from "./letters";
import { checkout } from "./projects/checkout";
import { copytrading } from "./projects/copytrading";
import { ehr } from "./projects/ehr";
import { fieldops } from "./projects/fieldops";
import type { Part } from "./projects/part";
import { ticketing } from "./projects/ticketing";

const STEP = 84; // from one district to the next
const MAKERS = [fieldops, ehr, checkout, ticketing, copytrading];

/** Printed copper under the lacquer: lines that run in lanes and turn at 45 degrees. */
function lacquer(base: string, line: string, seed: number, size = 1024) {
  return canvasTexture(size, size, (g, w) => {
    const r = rng(seed);
    g.fillStyle = base;
    g.fillRect(0, 0, w, w);
    g.lineCap = g.lineJoin = "round";
    g.strokeStyle = g.fillStyle = line;
    const G = w / 32;
    for (let i = 0; i < 26; i++) {
      let x = Math.floor(r() * 32),
        y = Math.floor(r() * 32);
      const lanes = 1 + Math.floor(r() * 4),
        turn = [
          [Math.floor(r() * 7) + 3, 0],
          [2, r() < 0.5 ? 2 : -2],
          [Math.floor(r() * 6) + 2, 0],
        ],
        up = r() < 0.5;
      const pts = [[x, y]];
      for (const [a, b] of turn) {
        x += up ? b : a;
        y += up ? a : b;
        pts.push([x, y]);
      }
      for (let k = 0; k < lanes; k++) {
        const ox = up ? k * 0.62 : 0,
          oy = up ? 0 : k * 0.62;
        for (const [sx, sy] of [
          [0, 0],
          [-32, 0],
          [0, -32],
        ]) {
          g.lineWidth = w / 190;
          g.beginPath();
          pts.forEach(([a, b]) => g.lineTo((a + ox + sx) * G, (b + oy + sy) * G));
          g.stroke();
          for (const [a, b] of [pts[0], pts[3]]) {
            g.beginPath();
            g.arc((a + ox + sx) * G, (b + oy + sy) * G, w / 120, 0, 7);
            g.fill();
          }
        }
      }
    }
  });
}
const TRACE = ["#fbcb62", "#d3f0f2", "#ffa595", "#7d61dc", "#b6e37f"];

/** Where the five parts of the chapter opening stand: in a row beside a wide card, in two rows and bigger on a phone. */
type Spot = {
  x: number;
  z: number;
  k: number;
  /** where its copper line starts, at the word */ from: number;
};
const ROW: Spot[] = [0, 1, 2, 3, 4].map((i) => ({
    x: -5.6 + i * 2.8,
    z: 3,
    k: 1,
    from: (-5.6 + i * 2.8) * 0.93,
  })),
  TWO_ROWS: Spot[] = [
    { x: -5.05, z: 4.7, k: 1.95, from: -5.05 },
    { x: 0, z: 4.7, k: 1.95, from: 0 },
    { x: 5.05, z: 4.7, k: 1.95, from: 5.05 },
    { x: -2.52, z: 10.1, k: 1.95, from: -2.52 },
    { x: 2.52, z: 10.1, k: 1.95, from: 2.52 },
  ];

/** Projects: a circuit board seen as a city. The word is its copper, and each project is a district of its own. */
export function board(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0f5b48");
  const sun = light(scene, { sky: "#ffffff", ground: "#b9b0a0", hemi: 1.5, power: 2.6, pos: [-5, 10, 5.5] });
  const green = lacquer("#0f5b48", "#17705a", 4);
  green.wrapS = green.wrapT = THREE.RepeatWrapping;
  green.repeat.set(26, 10);
  const base = mesh(
    new THREE.PlaneGeometry(520, 200),
    own("#ffffff", { map: green, roughness: 0.6 }),
    -232,
    0,
    0,
    false,
  );
  base.rotation.x = -Math.PI / 2;
  const under = mesh(new THREE.PlaneGeometry(520, 200), paint("#0f5b48", 0.7), 270, -0.4, 0, false);
  under.rotation.x = -Math.PI / 2;
  scene.add(base, under);

  // the chapter: PROJECTS in copper, wired to five parts
  const copper = own("#ffb35c", { metalness: 0.75, roughness: 0.3 });
  scene.add(
    mesh(word("PROJECTS", 2.2, 0.5, 0.05), copper, 0, 0.1, -1.0),
    mesh(word("PROJECTS", 2.2, 0.02, 0.2), paint("#0a4637"), 0, 0.01, -1.0),
  );
  const items = chapter("projects").items;
  const chips = items.map((it, i) => {
    const spot = group(scene),
      g = touchable(group(spot), () => ctx.goTo(stopOf(it.id)), it.label),
      ground = JOURNEY[stopOf(it.id)].ground;
    // legs all round, then the part itself in the colour of its district
    for (let k = 0; k < 5; k++)
      for (const s of [-1, 1]) g.add(box(0.14, 0.1, 0.34, copper, -0.72 + k * 0.36, 0.09, s * 0.98, 0.03));
    g.add(box(2.0, 0.42, 1.75, paint(ground, 0.45), 0, 0.3, 0, 0.12));
    const top = group(g, 0, 0.52, -0.05);
    if (it.id === "fieldops") {
      const b = mesh(extrude(rounded(1.0, 0.72, 0.26), 0.2, 0.05), paint("#27b45f", 0.4), 0, 0.5, 0);
      b.rotation.x = -0.5;
      top.add(b);
    } else if (it.id === "ehr")
      top.add(
        box(0.3, 0.3, 1.0, paint(RED), 0, 0.15, 0, 0.06),
        box(1.0, 0.3, 0.3, paint(RED), 0, 0.15, 0, 0.06),
      );
    else if (it.id === "ecommerce") {
      top.add(box(0.95, 0.8, 0.6, paint(CREAM), 0, 0.4, 0, 0.06));
      const h = mesh(new THREE.TorusGeometry(0.22, 0.05, 10, 24, Math.PI), paint(INK), 0, 0.8, 0);
      top.add(h);
    } else if (it.id === "ticketing") {
      const s = group(top, 0, 0.42, 0);
      s.rotation.set(-0.7, 0, 0.12);
      s.add(
        box(1.3, 0.7, 0.1, paint(YELLOW), 0, 0, 0, 0.05),
        box(0.04, 0.6, 0.12, paint(INK), 0.3, 0, 0, 0.01),
      );
    } else
      for (const s of [-1, 1]) {
        const q = mesh(
          new THREE.TorusGeometry(0.28, 0.1, 12, 28).scale(1.35, 1, 1),
          paint(s < 0 ? "#127f74" : "#7b4fd6", 0.35),
          s * 0.27,
          0.36,
          0,
        );
        q.rotation.x = s < 0 ? -1.2 : -0.35;
        top.add(q);
      }
    const s = sign(ctx, it.label, { h: 0.5 });
    s.position.set(0, 0.02, 1.62);
    s.rotation.x = -0.75;
    g.add(s);
    return { g, top, spot };
  });
  let spots = ROW;
  const lines = [ROW, TWO_ROWS].map((set) => {
    const g = group(scene);
    for (const { x, z, k, from } of set)
      g.add(
        tube(
          [
            [x, 0.05, z - k],
            [x, 0.05, 1.35],
            [from, 0.05, 0.75],
            [from, 0.05, 0.2],
          ],
          0.075 * Math.sqrt(k),
          copper,
          0.05,
        ),
      );
    return g;
  });
  const pulses = chips.map(() => {
    const m = mesh(
      new THREE.SphereGeometry(0.13, 16, 12),
      own("#fff3c9", { emissive: "#ffd36b", emissiveIntensity: 0.9 }),
    );
    scene.add(m);
    return m;
  });

  // the districts
  const districts = MAKERS.map((make, i) => {
    const g = group(scene, STEP * (i + 1), 0, 0),
      stop = 7 + i,
      ground = JOURNEY[stop].ground,
      tex = lacquer(ground, TRACE[i], 20 + i),
      wide = i ? 82 : 99, // the first one reaches back towards the word
      plate = box(wide, 0.5, 150, paint(ground, 0.8), i ? 0 : -8.5, -0.26, -52, 0.2),
      print = mesh(
        new THREE.PlaneGeometry(wide - 0.6, 149.4),
        own("#ffffff", { map: tex, roughness: 0.8 }),
        i ? 0 : -8.5,
        0,
        -52,
        false,
      );
    print.rotation.x = -Math.PI / 2;
    print.position.y = 0.015;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3.7, 6.7);
    plate.castShadow = false;
    g.add(plate, print);
    const inner = group(g),
      part: Part = make(ctx, inner, stop);
    return { g, part, stop };
  });
  // the copper that joins them
  for (const z of [-0.4, 0, 0.4])
    scene.add(
      ...[1, 2, 3, 4].map((i) =>
        tube(
          [
            [STEP * i + 39, 0.05, z],
            [STEP * i + 45, 0.05, z],
          ],
          0.1,
          copper,
        ),
      ),
    );

  const at = (local: number) => Math.round(local);
  return {
    scene,
    sun,
    shade: 11,
    poses: [
      { at: [0, 0.5, 1.0], yaw: 0, pitch: 0.92, box: [16, 7.4] },
      ...districts.map(({ part }, i) => ({
        ...part.pose,
        at: [part.pose.at[0] + STEP * (i + 1), part.pose.at[1], part.pose.at[2]] as [number, number, number],
      })),
    ],
    exit: [STEP * 5 + 1.45, 1.2, -0.75],
    tall: [{ at: [0, 0.4, 5.6], box: [17.6, 13.6] }],
    layout(tall) {
      spots = tall ? TWO_ROWS : ROW;
      lines.forEach((l, i) => (l.visible = tall === !!i));
      chips.forEach((c, i) => {
        c.spot.position.set(spots[i].x, 0, spots[i].z);
        c.spot.scale.setScalar(spots[i].k);
      });
    },
    hits: (local) =>
      at(local) === 0 ? chips.map((c) => c.g) : (districts[at(local) - 1]?.part.hits() ?? []),
    act: (local, k) => districts[at(local) - 1]?.part.act(Number(k ?? 0)),
    update(dt, t, local) {
      const near = local < 0.95;
      if (near) {
        chips.forEach((c, i) => {
          c.top.position.y = damp(c.top.position.y, 0.56 + Math.sin(t * 1.6 + i * 0.8) * 0.07, 8, dt);
          c.top.rotation.y = Math.sin(t * 0.9 + i) * 0.16;
        });
        pulses.forEach((m, i) => {
          const f = (t * 0.55 + i * 0.19) % 1,
            { x, z, k, from } = spots[i];
          m.position.set(lerp(from, x, Math.min(1, f * 2)), 0.08, lerp(0.4, z - k, f));
        });
      }
      districts.forEach(({ g, part }, i) => {
        const d = Math.abs(local - (i + 1));
        g.visible = d < 1.02;
        if (g.visible) part.update(dt, t, d < 0.4);
      });
    },
  };
}
