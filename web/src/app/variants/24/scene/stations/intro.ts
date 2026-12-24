/* Intro: a ship-to-shore crane stacks his name. UDAY hangs from the spreader and can be dragged, dropped or dunked. */
import * as THREE from "three";
import { clamp, damp } from "../../../_shared/kit";
import { C, ease, type Kit, type Part } from "../kit";
import type { Build } from "../types";

const BEAM = 14.4; // height of the boom
const TOP = 7.95; // where UDAY rests on the stack
const HOME = -2.4; // the stack, along the boom

function craneParts(): Part[] {
  const p: Part[] = [],
    R = C.red,
    W = C.white,
    D = "#2a3745";
  const leg = (x: number, z: number) => {
    p.push({ box: [0.62, BEAM, 0.62], at: [x, BEAM / 2 + 0.6, z], col: R, r: 0.08 });
    p.push({ box: [0.66, 1.5, 0.66], at: [x, 2.7, z], col: W, r: 0.06 });
    p.push({ box: [0.9, 0.5, 2], at: [x, 0.66, z], col: D, r: 0.1 });
    for (const dz of [-0.62, 0, 0.62])
      p.push({ cyl: [0.27, 0.27, 0.34], at: [x, 0.27, z + dz], rot: [0, 0, Math.PI / 2], col: "#101a24" });
  };
  for (const x of [-7, 4.4]) {
    for (const z of [-4, 3.2]) leg(x, z);
    p.push({ box: [0.6, 0.7, 7.6], at: [x, 5, -0.4], col: R, r: 0.08 });
    p.push({ box: [0.6, 0.8, 7.8], at: [x, BEAM + 0.7, -0.4], col: R, r: 0.08 });
  }
  for (const z of [-4]) {
    p.push({ box: [11.4, 0.5, 0.5], at: [-1.3, 5, z], col: R, r: 0.06 });
    for (const s of [-1, 1])
      p.push({
        box: [0.26, 10.4, 0.26],
        at: [-1.3 + s * 2.7, 9.8, z],
        rot: [0, 0, s * 0.56],
        col: R,
        r: 0.05,
      });
  }
  // twin boom girders with their lattice, reaching out over the water
  for (const z of [-1.5, 0.9]) {
    p.push({ box: [24, 0.34, 0.34], at: [2.2, BEAM, z], col: R, r: 0.05 });
    p.push({ box: [24, 0.24, 0.24], at: [2.2, BEAM + 1.35, z], col: R, r: 0.05 });
    for (let i = 0; i < 16; i++)
      p.push({
        box: [0.13, 1.95, 0.13],
        at: [-9.1 + i * 1.5, BEAM + 0.68, z],
        rot: [0, 0, i % 2 ? 0.8 : -0.8],
        col: R,
        r: 0.03,
      });
  }
  for (let i = 0; i < 9; i++)
    p.push({ box: [0.16, 0.16, 2.4], at: [-9.4 + i * 2.9, BEAM + 1.35, -0.3], col: W, r: 0.03 });
  // the mast and its stays
  for (const z of [-1.5, 0.9])
    p.push({
      box: [0.42, 5.4, 0.42],
      at: [4.4, BEAM + 3.4, z],
      rot: [z > 0 ? -0.2 : 0.2, 0, 0],
      col: R,
      r: 0.05,
    });
  p.push({ box: [0.9, 0.5, 1.7], at: [4.4, BEAM + 6, -0.3], col: W, r: 0.08 });
  const stay = (x: number) => {
    const dx = x - 4.4,
      dy = 1.4 - 6;
    for (const z of [-0.9, 0.3])
      p.push({
        cyl: [0.06, 0.06, Math.hypot(dx, dy)],
        at: [4.4 + dx / 2, BEAM + 3.7, z],
        rot: [0, 0, Math.atan2(dy, dx) + Math.PI / 2],
        col: D,
      });
  };
  [13.6, 8.8, -4, -9].forEach(stay);
  // engine house
  p.push({ box: [4.2, 2, 3], at: [-6.4, BEAM + 2.5, -0.3], col: W, r: 0.12 });
  p.push({ box: [4.4, 0.22, 3.2], at: [-6.4, BEAM + 3.55, -0.3], col: R, r: 0.06 });
  for (const x of [-7.6, -6.4, -5.2])
    p.push({ box: [0.8, 0.7, 0.05], at: [x, BEAM + 2.6, 1.22], col: "#5fb4dc", r: 0.02 });
  // stairs up one leg
  for (let i = 0; i < 6; i++)
    p.push({
      box: [1.7, 0.1, 0.7],
      at: [-7.9, 1.8 + i * 2.05, 3.2],
      rot: [0, 0, i % 2 ? 0.6 : -0.6],
      col: C.yellow,
      r: 0.03,
    });
  return p;
}

/** Hull seen from the side: a long body with a raked bow. */
export function hull(length: number, height: number, width: number) {
  const s = new THREE.Shape();
  const l = length / 2,
    w = width / 2;
  s.moveTo(-l, -w * 0.86);
  s.lineTo(l * 0.62, -w);
  s.quadraticCurveTo(l * 0.92, -w * 0.7, l, 0);
  s.quadraticCurveTo(l * 0.92, w * 0.7, l * 0.62, w);
  s.lineTo(-l, w * 0.86);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: height, steps: 1, bevelEnabled: false, curveSegments: 10 });
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const up = p.getY(i) / height,
      x = p.getX(i);
    if (x > l * 0.5) p.setX(i, x + (up - 0.3) * height * 0.55 * ((x - l * 0.5) / (l * 0.5)));
    p.setZ(i, p.getZ(i) * (0.82 + 0.18 * up));
  }
  g.computeVertexNormals();
  return g;
}

function mooredShip(kit: Kit) {
  const g = new THREE.Group(),
    cols = [C.yellow, C.teal, C.white, C.cobalt, C.orange, C.red, C.green];
  const parts: Part[] = [
    { geo: hull(46, 5, 9), at: [0, -2.6, 0], col: C.cobalt },
    { geo: hull(46.2, 1.1, 9.1), at: [0, -2.9, 0], col: C.red },
    { box: [44, 0.3, 8], at: [-2, 2.3, 0], col: C.white },
    { box: [4, 9, 7], at: [-18, 6.6, 0], col: C.white, r: 0.2 },
    { box: [4.6, 1, 8.6], at: [-18, 10.4, 0], col: C.white, r: 0.1 },
    { box: [0.1, 0.7, 7], at: [-15.6, 10.4, 0], col: "#24506e" },
    { box: [2.2, 3.4, 2.4], at: [-21, 7.4, 0], col: C.orange, r: 0.2 },
  ];
  g.add(kit.model(parts));
  const box = kit.bake(kit.containerParts({ L: 5.8, H: 2.5, col: "#ffffff" }));
  const n = 5 * 4,
    m = kit.instanced(box, n, kit.steel),
    q = new THREE.Matrix4(),
    c = new THREE.Color();
  let k = 0;
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 4; j++) {
      const high = [3, 4, 2, 4, 3][i];
      q.makeTranslation(-11 + i * 6.1, j < high ? 2.45 + j * 2.5 : -30, 2.7);
      m.setMatrixAt(k, q);
      m.setColorAt(k++, c.set(cols[(i * 3 + j * 2) % 7]));
    }
  g.add(m);
  return g;
}

export const buildIntro: Build = ({ kit, sound, say, replay }) => {
  const group = new THREE.Group();
  group.add(kit.model(craneParts()));
  // rails and lane marks
  group.add(
    kit.model([
      { box: [0.2, 0.06, 44], at: [-7, 0.03, 0], col: "#7d8a95" },
      { box: [0.2, 0.06, 44], at: [4.4, 0.03, 0], col: "#7d8a95" },
      { box: [8.6, 0.02, 0.16], at: [-2.4, 0.012, 2.2], col: C.yellow, r: 0.005 },
      { box: [8.6, 0.02, 0.16], at: [-2.4, 0.012, -2.2], col: C.yellow, r: 0.005 },
      ...Array.from({ length: 9 }, (_, i): Part => ({
        box: [1.6, 0.02, 0.18],
        at: [-20 + i * 3.2, 0.012, -7.4],
        col: "#ffffff",
        r: 0.005,
      })),
    ]),
  );
  // the name, bottom to top
  const spec = { L: 7, H: 2.6 };
  group.add(
    kit.named("PARIHAR", { ...spec, col: C.cobalt }, {}, [HOME + 0.2, 0.02, 0]),
    kit.named("SINGH", { ...spec, col: C.yellow }, { col: C.navy }, [HOME - 0.16, 2.66, 0.06]),
    kit.named("PRATAP", { ...spec, col: C.teal }, {}, [HOME + 0.08, 5.3, -0.02]),
  );
  const uday = kit.named("UDAY", { ...spec, col: C.red }, { pad: 0.8 });
  group.add(uday);

  const trolley = kit.model([
    { box: [2.4, 0.4, 3], at: [0, BEAM - 0.3, -0.3], col: C.yellow, r: 0.06 },
    { box: [1.5, 1.5, 1.4], at: [1.5, BEAM - 1.4, -2.3], col: C.white, r: 0.12 },
    { box: [1.52, 0.7, 1.1], at: [1.53, BEAM - 1.35, -2.28], col: "#3d9fd0", r: 0.05 },
  ]);
  const spreader = kit.model([
    { box: [6.6, 0.26, 0.5], at: [0, 0.5, 0], col: C.yellow },
    { box: [1.9, 0.5, 1.5], at: [0, 0.75, 0], col: C.yellow, r: 0.08 },
    { box: [0.44, 0.34, 2.44], at: [-3.2, 0.38, 0], col: C.yellow },
    { box: [0.44, 0.34, 2.44], at: [3.2, 0.38, 0], col: C.yellow },
  ]);
  const ropeGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 6).translate(0, 0.5, 0);
  const ropes = [-0.7, 0.7].flatMap((x) =>
    [-0.5, 0.5].map((z) => {
      const m = new THREE.Mesh(ropeGeo, kit.mat(C.dark));
      m.position.set(x, 0, z);
      group.add(m);
      return m;
    }),
  );
  group.add(trolley, spreader);

  const ship = mooredShip(kit);
  ship.position.set(25, 0, -27);
  group.add(ship);

  // a truck works the quay in front
  const truck = kit.model([
    { box: [1.5, 1.9, 2], at: [3.6, 1.45, 0], col: C.orange, r: 0.16 },
    { box: [0.08, 0.8, 1.6], at: [4.34, 1.8, 0], col: "#24506e" },
    { box: [7.6, 0.3, 1.9], at: [0.4, 0.68, 0], col: C.dark },
    ...[-2.6, -1.6, 1.9, 3.7].flatMap((x) =>
      [-0.85, 0.85].map((z): Part => ({
        cyl: [0.44, 0.44, 0.34],
        at: [x, 0.44, z],
        rot: [Math.PI / 2, 0, 0],
        col: "#101a24",
      })),
    ),
  ]);
  truck.add(kit.container({ L: 5.8, H: 2.3, W: 2.1, col: C.green }, [-0.5, 0.84, 0]));
  group.add(truck);

  const rings = Array.from({ length: 3 }, () => {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 40),
      new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(12, -2.05, 0);
    group.add(m);
    return m;
  });

  let mode: "auto" | "held" | "fall" | "sunk" = "auto",
    x = HOME,
    y = TOP + 3,
    fallTo = 0,
    fall = 0,
    since = 0,
    swing = 0,
    hook = TOP + 3,
    aimX = HOME,
    aimY = TOP + 3,
    back = 0; // seconds since the crane began to bring the container home
  return {
    group,
    view: { at: [0.8, 8.9, 0], az: -0.36, el: 0.12, w: 20.6, h: 19.4, phone: { w: 20.5, h: 19.8 } },
    steps: [],
    dur: 11,
    rest: 0,
    loops: true,
    labels: [],
    run: () => {
      mode = "auto";
    },
    update({ dt, time, u, px, reduced }) {
      since += dt;
      const was = x;
      let grip = true;
      if (reduced) {
        x = HOME;
        y = TOP;
        hook = TOP + 2.6;
      } else if (mode === "auto") {
        // up, a short walk along the boom, then down onto the name
        const lift = ease(u, 0.1, 1.9) * (1 - ease(u, 4.4, 6.6));
        aimX = HOME + (ease(u, 1.4, 3) - ease(u, 3.2, 4.7)) * 3.2 + (lift > 0.6 ? px * 0.8 : 0);
        aimY = TOP + lift * 3.4;
        x = damp(x, aimX, 5, dt);
        y = damp(y, aimY, 7, dt);
        const free = ease(u, 7, 8) * (1 - ease(u, 9.9, 10.9));
        grip = free < 0.01;
        hook = grip ? y : y + free * 2.4;
      } else if (mode === "held") {
        x = damp(x, aimX, 12, dt);
        y = damp(y, aimY, 12, dt);
        hook = y;
      } else {
        fall += dt * 24;
        x = damp(x, aimX, 14, dt);
        y = Math.max(fallTo, y - fall * dt);
        grip = false;
        if (mode === "fall" && y === fallTo) {
          const wet = fallTo < 0;
          mode = "sunk";
          since = 0;
          if (wet) {
            say("Splash. The crane fishes it out.");
            sound.noise({ dur: 0.9, freq: 700, to: 180, gain: 0.5 });
            rings.forEach((r, i) => (r.userData.t = -i * 0.22));
          } else {
            sound.noise({ dur: 0.25, freq: 160, gain: 0.6 });
            sound.tone(82, { dur: 0.4, type: "triangle", gain: 0.3 });
          }
        }
        hook = damp(hook, mode === "sunk" && since > 0.7 ? y : Math.max(hook, y + 1), 3.5, dt);
        if (mode === "sunk" && since > 2) {
          mode = "held";
          aimX = HOME;
          aimY = TOP + 3.4;
          back = 0.01;
        }
      }
      if (mode === "held" && back) {
        back += dt;
        aimX = back > 0.9 ? HOME : x;
        aimY = back > 2.2 ? TOP : TOP + 3.4;
        if (back > 3.6) {
          back = 0;
          mode = "auto";
          replay();
        }
      }
      swing = damp(swing, clamp((was - x) * 2.2, -0.22, 0.22), 4, dt);
      const bobbing = mode === "sunk" && fallTo < 0 ? Math.sin(time * 2.4) * 0.12 : 0;
      uday.position.set(x + swing * 2, y + bobbing, 0);
      uday.rotation.set(0, grip && !reduced ? Math.sin(time * 0.9) * 0.02 : 0, -swing + bobbing * 0.4);
      trolley.position.x = x;
      spreader.position.set(x + swing * 2, hook + 2.6, 0);
      spreader.rotation.z = -swing;
      ropes.forEach((r, i) => {
        r.position.x = x + (i < 2 ? -0.7 : 0.7);
        r.position.y = hook + 3.5;
        r.scale.y = Math.max(0.1, BEAM - hook - 3.8);
      });
      ship.position.y = Math.sin(time * 0.7) * 0.12;
      truck.position.set(reduced ? 6 : ((time * 3.2 + 34) % 62) - 44, 0, -9.4);
      truck.visible = truck.position.x < 4.4;
      for (const r of rings) {
        r.userData.t = (r.userData.t ?? 9) + dt;
        const t = clamp(r.userData.t / 1.4);
        r.scale.setScalar(1.5 + t * 5);
        (r.material as THREE.MeshBasicMaterial).opacity = r.userData.t > 0 ? (1 - t) * 0.9 : 0;
        r.position.x = uday.position.x;
      }
    },
    hits: [
      {
        mesh: uday,
        drag: {
          start: () => {
            mode = "held";
            back = 0;
            aimX = x;
            aimY = y;
          },
          move: (p: THREE.Vector3) => {
            aimX = clamp(p.x, -5, 13.4);
            aimY = clamp(p.y - 1.3, aimX > 1 && aimX < 9 ? 3 : aimX < 1 && aimX > -9 ? TOP : 0.4, BEAM - 4.4);
          },
          end: () => {
            if (mode !== "held") return;
            mode = "fall";
            fall = 0;
            // where the finger let go, even if the crane still lags
            fallTo = aimX > 7 ? -2.9 : aimX < 4.4 ? TOP : 0.05;
            if (fallTo < 0) aimX = Math.max(aimX, 11.8); // clear of the quay
          },
        },
      },
    ],
  };
};
