import * as THREE from "three";
import { role } from "../../_shared/content";
import { ROLE_FLOW } from "../../_shared/story";
import {
  BLUE,
  CREAM,
  INK,
  RED,
  TEAL,
  YELLOW,
  blob,
  box,
  canvasTexture,
  clamp,
  facing,
  flow,
  group,
  grow,
  hop,
  light,
  lerp,
  mark,
  mesh,
  own,
  paint,
  picture,
  pop,
  seg,
  sign,
  touchable,
  words,
  extrude,
  damp,
  type Ctx,
  type World,
} from "./kit3d";

const NAMES = ROLE_FLOW.delivo.map((s) => s.name);
/** When each step starts, in seconds. */
const T = [0, 1.3, 3.1, 4.9, 8.4],
  END = 10.4;
const TRUCKS = [
  { name: "Bluedart", color: "#2f6fe0", fg: CREAM },
  { name: "Bombino Exp", color: RED, fg: CREAM },
  { name: "Partner", color: YELLOW, fg: INK },
];

/** Delivo: a port where a shipment goes from an order, over a carrier and compliance, across the sea to a dashboard. */
export function port(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#7cc7ee");
  const sun = light(scene, { sky: "#ffffff", ground: "#8fb8d8", hemi: 1.55, power: 2.6, pos: [-5, 10, 5.5] });
  const sea = mesh(new THREE.PlaneGeometry(90, 90), own("#7cc7ee", { roughness: 0.4 }), 0, -0.5, 0, false);
  sea.rotation.x = -Math.PI / 2;
  scene.add(sea);

  // the quay, with its road
  scene.add(
    box(12.6, 0.9, 4.6, paint("#fff0d2", 0.85), 0, -0.45, 2.1, 0.12),
    box(12.7, 0.16, 4.7, paint("#ff9b6a", 0.8), 0, -0.52, 2.1, 0.08),
  );
  const road = box(9.2, 0.03, 2.6, paint("#54618a", 0.9), 0.9, 0.012, 2.35, 0.01);
  road.castShadow = false;
  scene.add(road);
  for (const z of [1.92, 2.78])
    for (let i = 0; i < 9; i++)
      scene.add(mesh(new THREE.BoxGeometry(0.5, 0.01, 0.06), paint(CREAM), -3.1 + i, 0.034, z, false));
  const bollards = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.12, 0.26, 14), paint(INK), 9),
    o = new THREE.Object3D();
  bollards.castShadow = true;
  for (let i = 0; i < 9; i++) {
    o.position.set(-5.8 + i * 1.45, 0.13, -0.05);
    o.updateMatrix();
    bollards.setMatrixAt(i, o.matrix);
  }
  scene.add(bollards);

  // loads that wait for the next ship
  [
    [3.1, 0.2, BLUE],
    [4.15, 0.2, YELLOW],
    [5.2, 0.2, TEAL],
    [3.65, 0.6, "#ff9b6a"],
    [4.7, 0.6, CREAM],
  ].forEach(([x, y, c]) =>
    scene.add(box(1.0, 0.4, 0.44, paint(c as string), x as number, y as number, 4.02, 0.03)),
  );

  // 1 Order: the office where a shipment enters
  const shop = touchable(group(scene, -4.9, 0, 2.2), () => run.start(0), "Order");
  shop.add(
    box(1.7, 1.7, 1.9, paint(CREAM), 0, 0.85, 0, 0.08),
    box(1.9, 0.22, 2.1, paint(TEAL), 0, 1.8, 0, 0.08),
  );
  shop.add(box(0.06, 1.0, 1.0, paint(INK), 0.86, 0.62, 0.1, 0.03));
  for (let i = 0; i < 5; i++)
    shop.add(box(0.5, 0.07, 0.24, paint(i % 2 ? CREAM : TEAL), 1.05, 1.27, -0.38 + i * 0.24, 0.02));
  shop.add(box(1.1, 0.7, 0.05, paint(INK), 0, 1.0, 0.96, 0.03));
  const slip = words(ctx, "REST API", 0.27, YELLOW);
  slip.position.set(0, 1.0, 0.99);
  shop.add(slip);

  // 2 Carrier: three trucks, one for each partner
  const trucks = TRUCKS.map((k, i) => {
    const z = 1.5 + i * 0.86,
      g = touchable(
        group(scene, -2.6, 0, z),
        () => {
          turn = i;
          run.start(1);
        },
        k.name,
      );
    g.add(
      box(1.5, 0.78, 0.62, paint(k.color, 0.5), 0, 0.62, 0, 0.05),
      box(0.5, 0.6, 0.6, paint(CREAM, 0.4), 1.06, 0.52, 0, 0.1),
      box(0.1, 0.25, 0.5, paint(INK, 0.3), 1.29, 0.62, 0, 0.03),
      box(2.05, 0.12, 0.5, paint(INK), 0.27, 0.2, 0, 0.04),
    );
    for (const x of [-0.45, 0.35, 1.05])
      for (const s of [-1, 1])
        g.add(
          mesh(
            new THREE.CylinderGeometry(0.15, 0.15, 0.1, 18).rotateX(Math.PI / 2),
            paint(INK),
            x,
            0.15,
            s * 0.28,
          ),
        );
    const text = words(ctx, k.name, 0.3, k.fg);
    const fit = Math.min(1, 1.36 / (text.userData.width as number));
    text.scale.setScalar(fit);
    text.position.set(0, 0.64, 0.316);
    const up = words(ctx, k.name, 0.3, k.fg, true);
    up.scale.setScalar(fit);
    up.position.set(0, 1.013, 0);
    g.add(text, up, Object.assign(blob(2.5, 1.1, 0.25), {}));
    return { g, z };
  });

  // 3 Compliance: every load passes under this gate and is stamped
  const gate = touchable(group(scene, 1.9, 0, 2.36), () => run.start(2), "Compliance");
  gate.add(
    box(0.26, 2.1, 0.26, paint(INK), 0, 1.05, -1.45),
    box(0.26, 2.1, 0.26, paint(INK), 0, 1.05, 1.45),
    box(0.6, 0.34, 3.4, paint(YELLOW), 0, 2.1, 0, 0.08),
  );
  const boom = group(gate, 0.1, 0.72, 1.3);
  for (let i = 0; i < 6; i++)
    boom.add(box(0.08, 0.1, 0.44, paint(i % 2 ? CREAM : RED), 0, 0, -0.22 - i * 0.44, 0.02));
  const stamp = group(gate, -0.05, 1.9, 0);
  stamp.add(
    mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.6, 14), paint(INK), 0, 0, 0),
    box(0.5, 0.16, 0.5, paint(RED), 0, -0.34, 0, 0.05),
  );

  // the shipment itself
  const parcel = group(scene);
  parcel.add(
    box(0.5, 0.5, 0.5, paint("#d9924f", 0.8), 0, 0.25, 0, 0.04),
    box(0.13, 0.515, 0.515, paint("#ffe0a0", 0.7), 0, 0.25, 0, 0.02),
  );
  const tick = new THREE.Shape();
  [
    [-0.2, 0.02],
    [-0.07, -0.12],
    [0.22, 0.18],
    [0.16, 0.25],
    [-0.07, 0.02],
    [-0.14, 0.09],
  ].forEach(([x, y], i) => (i ? tick.lineTo(x, y) : tick.moveTo(x, y)));
  const passed = group(parcel, 0, 0.98, 0);
  passed.add(mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.09, 28).rotateX(Math.PI / 2), paint("#25a56a")));
  passed.add(mesh(extrude(tick, 0.03, 0.01), paint("#ffffff"), 0, -0.04, 0.05, false));
  passed.rotation.x = -0.5;

  // 4 Track: a ship on a marked lane across the water
  const ship = touchable(group(scene, 4.6, -0.45, -1.4), () => run.start(3), "Track");
  const hull = new THREE.Shape();
  hull.moveTo(-1.75, -0.5);
  hull.lineTo(1.3, -0.5);
  hull.quadraticCurveTo(1.75, -0.5, 1.75, -0.12);
  hull.lineTo(1.75, 0.12);
  hull.quadraticCurveTo(1.75, 0.5, 1.3, 0.5);
  hull.lineTo(-1.75, 0.5);
  hull.quadraticCurveTo(-2.6, 0.25, -2.75, 0);
  hull.quadraticCurveTo(-2.6, -0.25, -1.75, -0.5);
  ship.add(
    mesh(extrude(hull, 0.42, 0.06).rotateX(-Math.PI / 2), paint("#e2402f", 0.5), 0, 0.06, 0),
    mesh(
      extrude(hull, 0.05, 0.03)
        .rotateX(-Math.PI / 2)
        .scale(0.93, 1, 0.86),
      paint(CREAM),
      0,
      0.53,
      0,
    ),
  );
  ship.add(
    box(0.7, 0.9, 0.78, paint("#ffffff"), 1.25, 1.0, 0, 0.07),
    box(0.72, 0.18, 0.8, paint(INK, 0.3), 1.25, 1.2, 0, 0.03),
    mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.5, 16), paint(YELLOW), 1.4, 1.65, 0),
  );
  [BLUE, YELLOW, TEAL, "#ff9b6a", CREAM, BLUE].forEach((c, i) =>
    ship.add(
      box(
        0.62,
        0.34,
        0.4,
        paint(c),
        0.45 - (i % 3) * 0.68 - (i % 3 === 2 ? 0 : 0),
        0.78 + 0,
        i < 3 ? 0.21 : -0.21,
        0.03,
      ),
    ),
  );
  const buoys = Array.from({ length: 9 }, (_, i) => {
    const b = mesh(
      new THREE.SphereGeometry(0.1, 16, 12),
      own(CREAM, { roughness: 0.4 }),
      2.6 - i * 0.78,
      -0.44,
      -2.62,
    );
    scene.add(b);
    return b;
  });
  const wake = Array.from({ length: 5 }, () => {
    const w = mesh(
      new THREE.TorusGeometry(0.3, 0.025, 6, 28, Math.PI),
      new THREE.MeshBasicMaterial({ color: "#d8f1ff", transparent: true }),
      0,
      -0.48,
      0,
      false,
    );
    w.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    scene.add(w);
    return w;
  });

  // 5 Dashboard: the numbers, on the far pier
  const pier = touchable(group(scene, -4.6, 0, -2.9), () => run.start(4), "Dashboard");
  pier.add(
    box(4.1, 0.7, 2.0, paint("#fff0d2", 0.85), 0, -0.25, 0, 0.1),
    box(4.2, 0.14, 2.1, paint("#ff9b6a"), 0, -0.45, 0, 0.06),
  );
  pier.add(box(3.5, 2.35, 0.16, paint(INK, 0.4), 0, 1.35, -0.35, 0.08));
  pier.rotation.y = 0.26;
  const m = role("delivo").metrics;
  const face = picture(
    3.36,
    2.2,
    canvasTexture(840, 550, (g) => {
      g.fillStyle = "#fffaf0";
      g.beginPath();
      g.roundRect(0, 0, 840, 550, 22);
      g.fill();
      m.forEach((x, i) => {
        g.fillStyle = i ? "#e2402f" : "#2b5fd9";
        g.font = `700 118px ${ctx.font}`;
        g.fillText(x.value, 42 + i * 420, 140);
        g.fillStyle = INK;
        g.font = `600 48px ${ctx.font}`;
        g.fillText(x.label, 46 + i * 420, 204);
      });
      g.fillStyle = "#e9e2d2";
      g.fillRect(40, 500, 760, 5);
    }),
  );
  face.position.set(0, 1.35, -0.265);
  pier.add(face);
  const bars = Array.from({ length: 9 }, (_, i) => {
    const b = mesh(
      new THREE.BoxGeometry(0.26, 1, 0.16).translate(0, 0.5, 0),
      paint([BLUE, TEAL, YELLOW][i % 3]),
      -1.36 + i * 0.34,
      0.45,
      -0.17,
    );
    pier.add(b);
    return b;
  });

  const tags = NAMES.map((n, i) => {
    const s = sign(ctx, n, { h: 0.5, post: [0.35, 0.3, 0.3, 0.5, 0.25][i], bg: INK, fg: CREAM });
    s.rotation.x = -0.4;
    return s;
  });
  tags[0].position.set(0, 1.9, 0.3);
  shop.add(tags[0]);
  tags[1].position.set(-2.9, 0, 4.15);
  scene.add(tags[1]);
  tags[2].position.set(0, 2.25, 0);
  gate.add(tags[2]);
  tags[3].position.set(0.9, 1.6, 0);
  tags[3].position.x = 1.25;
  ship.add(tags[3]);
  tags[4].position.set(0, 2.45, -0.3);
  pier.add(tags[4]);

  facing(tags, 0.42);

  let turn = 0,
    cycle = 0,
    prev = 0,
    grown = 0;
  const run = flow(ctx, 3, T, END);
  const HOME = -2.6,
    STOP_AT = 1.75,
    DOCK = 3.95;
  return {
    scene,
    sun,
    shade: 9,
    poses: [{ at: [-0.1, 0.35, 0.2], yaw: 0.42, pitch: 0.6, box: [15.6, 9.6] }],
    exit: [-4.6, 1.3, -3.2],
    hits: () => [shop, ...trucks.map((t) => t.g), gate, ship, pier],
    act: (_l, k) => {
      if (!k) turn = (turn + 1) % 3;
      run.start(Number(k ?? 0));
    },
    update(dt, t, local) {
      const u = run.tick(dt, Math.abs(local) < 0.4);
      if (u < prev - 3 && prev > END) turn = ++cycle % 3;
      prev = u;
      const tr = trucks[turn],
        drive = seg(u, 1.45, 2.9) * (STOP_AT - HOME) + seg(u, 4.2, 4.85) * (DOCK - STOP_AT),
        back = seg(u, 6.2, 8);
      trucks.forEach((k, i) => {
        k.g.position.x = i === turn ? lerp(HOME + drive, HOME, back) : HOME;
        k.g.position.y = i === turn && u > 1.3 && u < 5 ? Math.abs(Math.sin(t * 22)) * 0.012 : 0;
      });
      const sail = seg(u, 5.5, 8.1),
        home = seg(u, END + 0.6, END + 2.5);
      ship.position.x = 4.6 - sail * 5.6 * (1 - home);
      ship.position.z = -1.35 - Math.sin(clamp(sail * (1 - home)) * Math.PI * 0.5) * 0.35;
      ship.position.y = -0.45 + Math.sin(t * 1.6) * 0.035;
      ship.rotation.z = Math.sin(t * 1.2) * 0.014;
      // where the parcel is: office, truck, ship, dashboard
      const onTruck = [tr.g.position.x - 0.1, 1.02, tr.z],
        onShip = [ship.position.x - 0.95, ship.position.y + 0.98, ship.position.z];
      if (u < 1.3) hop(parcel, [-3.95, 0.4, 2.3], onTruck, seg(u, 0.35, 1.25), 1.5);
      else if (u < 4.85) parcel.position.set(onTruck[0], onTruck[1], onTruck[2]);
      else if (u < 5.5) hop(parcel, onTruck, onShip, seg(u, 4.85, 5.45), 1.4);
      else if (u < 8.2) parcel.position.set(onShip[0], onShip[1], onShip[2]);
      else hop(parcel, onShip, [-4.6, 0.12, -2.4], seg(u, 8.2, 8.9), 1.8);
      parcel.rotation.y = u < 1.3 || (u > 4.85 && u < 5.5) || u > 8.2 ? u * 4 : 0;
      grow(parcel, u < 0 ? 0 : pop(u, 0.05, 0.4) * (1 - seg(u, 9, 9.3)));
      grow(passed, pop(u, 3.95, 0.4) * (1 - seg(u, 8.2, 8.5)));
      const open = seg(u, 4.0, 4.3) * (1 - seg(u, 4.9, 5.3));
      boom.rotation.x = open * 1.35;
      stamp.position.y = 1.9 - seg(u, 3.3, 3.6) * 0.22 + seg(u, 3.68, 3.95) * 0.22;
      stamp.position.z = tr.z - 2.36;
      buoys.forEach((b, i) => {
        const lit = sail * 8.6 > i && u < END + 2 ? 1 : 0;
        (b.material as THREE.MeshStandardMaterial).color.set(lit ? RED : CREAM);
        b.position.y = -0.42 + Math.sin(t * 2 + i) * 0.03;
        b.scale.setScalar(1 + (lit ? 0.45 : 0));
      });
      wake.forEach((w, i) => {
        const f = (t * 0.55 + i / 5) % 1;
        w.position.set(ship.position.x + 1.9 + f * 1.7, -0.485, ship.position.z);
        w.scale.setScalar(0.7 + f * 1.1);
        (w.material as THREE.Material).opacity = (1 - f) * (sail > 0 && sail < 1 ? 0.95 : 0.25);
      });
      grown = damp(grown, u > 8.7 || u < 0 ? 1 : 0.72, 6, dt);
      bars.forEach(
        (b, i) =>
          (b.scale.y =
            (0.24 + i * 0.075 + Math.sin(i * 2.1) * 0.07) * (i > 5 ? grown : 1) +
            (i === 8 ? pop(u, 8.8, 0.7) * 0.16 : 0)),
      );
      mark(tags, u < T[1] ? 0 : u < T[2] ? 1 : u < T[3] ? 2 : u < T[4] ? 3 : 4, dt);
    },
  };
}
