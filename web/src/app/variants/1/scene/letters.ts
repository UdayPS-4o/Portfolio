import * as THREE from "three";
import { TextGeometry } from "three/examples/jsm/geometries/TextGeometry.js";
import { FontLoader } from "three/examples/jsm/loaders/FontLoader.js";
import face from "three/examples/fonts/helvetiker_bold.typeface.json";
import { role } from "../../_shared/content";
import {
  BLUE,
  CREAM,
  INK,
  RED,
  YELLOW,
  box,
  group,
  light,
  mesh,
  own,
  paint,
  sign,
  touchable,
  tube,
  type Ctx,
  type World,
} from "./kit3d";
import { stopOf } from "../journey";

let font: ReturnType<FontLoader["parse"]> | null = null;
/** A word in solid letters that lies on the ground, centred, readable from +Z. */
export function word(text: string, size: number, depth: number, bevel: number, offset = 0) {
  font ??= new FontLoader().parse(face as never);
  const g = new TextGeometry(text, {
    font,
    size,
    height: depth,
    curveSegments: 10,
    bevelEnabled: true,
    bevelThickness: Math.min(bevel, 0.08),
    bevelSize: bevel,
    bevelOffset: offset,
    bevelSegments: 3,
  });
  g.computeBoundingBox();
  const b = g.boundingBox!;
  g.translate(-(b.max.x + b.min.x) / 2, -size / 2, 0);
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Experience: the word as an island, with one landmark on it for each company. */
export function letters(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#27b3bd");
  const sun = light(scene, { sky: "#f4ffff", ground: "#6fc4b8", hemi: 1.55, power: 2.6, pos: [-6, 9, 5] });
  const TEXT = "EXPERIENCE",
    size = 1.9;
  const sea = mesh(new THREE.PlaneGeometry(90, 90), own("#27b3bd", { roughness: 0.5 }), 0, 0, 0, false);
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);
  const layer = (depth: number, spread: number, color: string, y: number, rough = 0.85) => {
    const m = mesh(word(TEXT, size, depth, spread), paint(color, rough), 0, y, 0);
    scene.add(m);
    return m;
  };
  const foam = layer(0.01, 0.52, "#46c6c9", -0.05);
  foam.castShadow = false;
  const shoal = layer(0.01, 0.34, "#7fe0d6", -0.02);
  shoal.castShadow = false;
  layer(0.1, 0.17, "#ffe2a3", 0);
  layer(0.62, 0.05, "#ff7a4d", 0.12, 0.7);

  // landmarks on their own islets in front, oldest company first, joined by one causeway
  const Z = 3.35,
    TOP = 0.22,
    X = [-5.7, 0, 5.7];
  const causeway = tube(
    [
      [-5.7, 0.1, Z],
      [-2.85, 0.1, Z + 0.35],
      [0, 0.1, Z],
      [2.85, 0.1, Z + 0.35],
      [5.7, 0.1, Z],
    ],
    0.09,
    paint(CREAM),
    0.5,
  );
  // on a phone the three stand in a zigzag, twice as big
  const zigzag = tube(
    [
      [-4.3, 0.1, 4.6],
      [0, 0.1, 9.9],
      [4.3, 0.1, 4.6],
    ],
    0.13,
    paint(CREAM),
    0.5,
  );
  scene.add(causeway, zigzag);
  const marks = (["delivo", "tradyon", "akin"] as const).map((id, i) => {
    const spot = group(scene, X[i], 0, Z),
      g = touchable(group(spot, 0, TOP, 0), () => ctx.goTo(stopOf(id)), role(id).company),
      islet = (r: number, y: number, color: string, h = 0.12) => {
        const m = mesh(
          new THREE.CylinderGeometry(r, r + 0.08, h, 56).scale(1.25, 1, 0.8),
          paint(color, 0.9),
          0,
          y,
          0,
        );
        m.castShadow = h > 0.05;
        spot.add(m);
      };
    islet(1.95, -0.04, "#7fe0d6", 0.02);
    islet(1.62, 0.06, "#ffe2a3", 0.3);
    if (id === "delivo") {
      // a crane over stacked containers
      for (const [a, b, y, c] of [
        [-0.5, 0.25, 0, BLUE],
        [0.42, 0.3, 0, YELLOW],
        [-0.45, 0.3, 0.4, CREAM],
      ] as const)
        g.add(box(0.86, 0.38, 0.4, paint(c), a, y + 0.2, b, 0.03));
      g.add(
        box(0.14, 2, 0.14, paint(INK), 0.35, 1, -0.45),
        box(2, 0.13, 0.16, paint(INK), -0.15, 1.95, -0.45),
      );
      g.add(
        box(0.02, 0.8, 0.02, paint(INK), -0.75, 1.5, -0.45, 0.005),
        box(0.5, 0.3, 0.3, paint(RED), -0.75, 1, -0.45, 0.03),
      );
    } else if (id === "tradyon") {
      // a chat bubble with bars in it
      g.add(box(1.7, 1.25, 0.24, paint(CREAM), 0, 1.0, 0, 0.12));
      const tail = mesh(new THREE.ConeGeometry(0.22, 0.45, 4), paint(CREAM), -0.45, 0.26, 0);
      tail.rotation.set(0, Math.PI / 4, Math.PI);
      g.add(tail);
      [0.35, 0.6, 0.45, 0.85].forEach((h, k) =>
        g.add(
          box(
            0.22,
            h,
            0.14,
            paint([RED, YELLOW, BLUE, "#1c8172"][k]),
            -0.5 + k * 0.33,
            0.55 + h / 2,
            0.14,
            0.03,
          ),
        ),
      );
    } else {
      // a phone with a map pin
      const ph = group(g, 0, 0, 0);
      ph.rotation.x = -0.12;
      ph.add(
        box(0.98, 1.85, 0.12, paint(INK, 0.35), 0, 0.98, 0, 0.055),
        box(0.88, 1.74, 0.02, paint("#8fd8ff", 0.4), 0, 0.98, 0.062, 0.01),
      );
      ph.add(
        mesh(new THREE.SphereGeometry(0.2, 20, 16), paint(RED, 0.3), 0, 1.24, 0.22),
        mesh(new THREE.ConeGeometry(0.15, 0.36, 16).rotateX(Math.PI), paint(RED, 0.3), 0, 0.98, 0.2),
      );
    }
    const s = sign(ctx, role(id).company, { h: 0.72, sub: `${role(id).start} – ${role(id).end}` });
    s.position.set(0, 0.02, 1.32);
    s.rotation.x = -0.75;
    g.add(s);
    return { g, i, spot };
  });

  // two ferries go round the word
  const ships = [RED, CREAM].map((c) => {
    const g = group(scene);
    g.add(
      box(0.9, 0.2, 0.34, paint(INK), 0, 0.1, 0, 0.08),
      box(0.46, 0.2, 0.24, paint(c), -0.08, 0.28, 0, 0.04),
      mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.22, 12), paint(YELLOW), -0.14, 0.48, 0),
    );
    return g;
  });
  return {
    scene,
    sun,
    shade: 10.5,
    poses: [{ at: [0, 0.3, 1.65], yaw: 0, pitch: 0.95, box: [17, 7.4] }],
    tall: [{ yaw: 0, pitch: 0.95, at: [0, 0.3, 4.9], box: [17, 13.8] }],
    exit: [-5.7, 0.6, 3.3],
    hits: () => marks.map((m) => m.g),
    layout(tall) {
      for (const { spot, i } of marks) {
        spot.scale.setScalar(tall ? 1.85 : 1);
        spot.position.set(tall ? (i - 1) * 4.3 : X[i], 0, tall ? (i === 1 ? 9.9 : 5) : Z);
      }
      causeway.visible = !tall;
      zigzag.visible = tall;
    },
    update(_dt, t) {
      foam.scale.set(1 + Math.sin(t * 1.1) * 0.004, 1, 1 + Math.sin(t * 1.1) * 0.03);
      shoal.scale.set(1 - Math.sin(t * 1.1) * 0.003, 1, 1 - Math.sin(t * 1.1) * 0.02);
      marks.forEach(
        ({ g, i }) => (g.position.y = TOP + Math.max(0, Math.sin(t * 1.5 - i * 0.9)) ** 8 * 0.16),
      );
      ships.forEach((s, i) => {
        const a = t * 0.12 + i * Math.PI;
        s.position.set(Math.cos(a) * 10.6, 0.02 + Math.sin(t * 1.7 + i) * 0.02, Math.sin(a) * 4.2 + 1.2);
        s.rotation.y = Math.atan2(-Math.cos(a) * 4.2, -Math.sin(a) * 10.6);
      });
    },
  };
}
