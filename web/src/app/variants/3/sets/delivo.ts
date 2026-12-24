/* Delivo: the antenna side of the phone, used as a road. Parcels go out through carriers and report back. */
import * as THREE from "three";
import { ROLES } from "../../_shared/content";
import { ROLE_FLOW } from "../../_shared/story";
import { C, ease, hump, pill, pop, type Stage, type Workshop } from "../build";

const CARRIERS = [
  { name: "Bluedart", color: "#2450e0" },
  { name: "Bombino Exp", color: "#e8402c" },
];

function van(w: Workshop, color: string, name: string) {
  const g = w.group();
  const body = w.box(2.5, 0.34, 1.3, w.mat("#26304a", 0.5), 0.08);
  body.position.y = 0.42;
  const cab = w.box(0.95, 1.15, 1.26, w.mat(color, 0.35), 0.2);
  cab.position.set(0.86, 1.05, 0);
  const glass = w.box(0.1, 0.46, 1.0, w.mat("#bfe4ff", 0.1), 0.05);
  glass.position.set(1.32, 1.24, 0);
  const side = w.box(0.42, 0.42, 1.29, w.mat("#bfe4ff", 0.1), 0.05);
  side.position.set(0.95, 1.24, 0);
  const rail = w.box(1.6, 0.3, 1.3, w.mat(color, 0.35), 0.06);
  rail.position.set(-0.42, 0.66, 0);
  const text = w.words(name, name.length > 8 ? 0.22 : 0.28, "#fff", 800);
  text.position.set(-0.42, 0.66, 0.66);
  g.add(body, cab, glass, side, rail, text);
  for (const x of [-0.8, 0.8])
    for (const z of [-0.6, 0.6]) {
      const wheel = w.cylinder(0.3, 0.22, w.mat("#141a28", 0.7), 24);
      const hub = w.cylinder(0.13, 0.24, w.mat("#fff", 0.4), 16);
      wheel.rotation.x = hub.rotation.x = Math.PI / 2;
      wheel.position.set(x, 0.3, z);
      hub.position.set(x, 0.3, z);
      g.add(wheel, hub);
    }
  return g;
}

export function delivoStage(w: Workshop): Stage {
  const flow = ROLE_FLOW.delivo;
  const metrics = ROLES.find((r) => r.id === "delivo")!.metrics;
  const g = w.group();
  // the antenna: one wide bent strip of copper on a white carrier film
  const film = w.lane(
    [
      [-7, 2.7],
      [-3.4, 2.7],
      [-1.2, 1.3],
      [-1.2, -0.7],
      [0.8, -2.2],
      [3.2, -1.2],
      [4.0, 1.4],
      [6.2, 2.5],
    ],
    2.5,
    w.mat("#fff6e2", 0.6),
    0.02,
  );
  const road = w.lane(
    [
      [-7, 2.7],
      [-3.4, 2.7],
      [-1.2, 1.3],
      [-1.2, -0.7],
      [0.8, -2.2],
      [3.2, -1.2],
      [4.0, 1.4],
      [6.2, 2.5],
    ],
    1.75,
    w.metal("#e88a50", 0.38),
    0.05,
  );
  g.add(film.mesh, road.mesh);
  const path = road.curve;

  // order: the connector the API request comes in through
  const port = w.group();
  const shell = w.box(1.9, 2.5, 2.5, w.mat(C.ink, 0.4), 0.2);
  shell.position.y = 1.25;
  const mouth = w.box(0.12, 1.5, 1.7, w.mat("#0a1020", 0.7), 0.05);
  mouth.position.set(0.92, 1.05, 0);
  const api = w.words("REST API", 0.42, "#fff", 800);
  api.position.set(-0.02, 1.9, 1.26);
  const pins = w.many(new THREE.BoxGeometry(0.14, 0.6, 0.06), w.metal(C.gold, 0.25), 6);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 6; i++) pins.setMatrixAt(i, m.makeTranslation(-0.65 + i * 0.26, 0.95, 1.27));
  port.add(shell, mouth, api, pins);
  port.position.set(-6.9, 0, 2.7);
  g.add(port);

  // carriers
  const vans = CARRIERS.map((c) => {
    const v = van(w, c.color, c.name);
    g.add(v);
    return v;
  });
  const box = w.parcel(0.92);
  g.add(box);

  // compliance: an arch that checks what passes
  const arch = w.group();
  const green = w.mat("#12936a", 0.4);
  for (const z of [-1.35, 1.35]) {
    const post = w.box(0.5, 2.7, 0.42, green, 0.1);
    post.position.set(0, 1.35, z);
    arch.add(post);
  }
  const beam = w.box(0.62, 0.7, 3.1, green, 0.12);
  beam.position.y = 2.95;
  arch.add(beam);
  const check = w.print(0.62, 0.62, 0.31, 120, (c, a) => {
    pill(c, 0, 0, a, a, a / 2, "#fff");
    c.strokeStyle = "#12936a";
    c.lineWidth = 11;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(a * 0.28, a * 0.52);
    c.lineTo(a * 0.44, a * 0.68);
    c.lineTo(a * 0.74, a * 0.34);
    c.stroke();
  });
  check.mesh.position.set(0, 3.75, 0);
  arch.add(check.mesh);
  const at = path.getPointAt(0.52);
  const dir = path.getTangentAt(0.52);
  arch.position.set(at.x, 0, at.z);
  arch.rotation.y = -Math.atan2(dir.z, dir.x);
  g.add(arch);

  // the door the parcel is meant for
  const house = w.group();
  const walls = w.box(2.0, 1.9, 2.2, w.mat("#fff6e2", 0.6), 0.1);
  walls.position.y = 0.95;
  const gable = new THREE.Shape();
  gable.moveTo(-1.35, 0);
  gable.lineTo(1.35, 0);
  gable.lineTo(0, 1.15);
  gable.closePath();
  const roof = w.cut(gable, 2.4, w.mat("#ff5a7d", 0.5), 0.05);
  roof.rotation.y = Math.PI / 2;
  roof.position.y = 1.86;
  const door = w.box(0.1, 1.2, 0.8, w.mat("#2450e0", 0.45), 0.04);
  door.position.set(-1.0, 0.6, 0);
  house.add(walls, roof, door);
  house.position.set(7.6, 0, 2.9);
  house.rotation.y = -0.2;
  g.add(house);

  // track: flags that go up behind the van
  const flags = [0.24, 0.4, 0.66, 0.8].map((u) => {
    const f = w.group();
    const pole = w.cylinder(0.05, 1.3, w.mat("#fff", 0.5), 12);
    pole.position.y = 0.65;
    const cloth = w.box(0.7, 0.44, 0.06, w.mat("#ff5a7d", 0.5), 0.03);
    cloth.position.set(0.36, 1.1, 0);
    f.add(pole, cloth);
    const q = path.getPointAt(u),
      d = path.getTangentAt(u);
    f.position.set(q.x + d.z * 1.5, 0, q.z - d.x * 1.5);
    f.userData.u = u;
    g.add(f);
    return f;
  });

  // dashboard: a big plain table for people who do not read code
  const dash = w.group();
  const back = w.slab(5.6, 3.9, 0.3, 0.3, w.mat("#1b2335", 0.35), 0.06);
  back.position.y = 2.35;
  const foot = w.box(2.6, 0.25, 1.3, w.mat("#1b2335", 0.35), 0.1);
  foot.position.y = 0.13;
  const panel = w.print(5.3, 3.6, 0.2, 110, () => {});
  panel.mesh.position.set(0, 2.35, 0.155);
  dash.add(back, foot, panel.mesh);
  dash.position.set(4.9, 0, -3.9);
  dash.rotation.y = -0.14;
  g.add(dash);
  let which = 0,
    key = "";
  const drawDash = (step: number) => {
    const k = `${which}${step}`;
    if (k === key) return;
    key = k;
    panel.draw((c, W, H) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, W, H);
      c.fillStyle = C.ink;
      c.font = w.type(38, 800);
      c.fillText("Shipments", 28, 56);
      metrics.forEach((q, i) => {
        c.textAlign = "right";
        c.font = w.type(38, 800);
        c.fillText(q.value, W - 28 - (1 - i) * 190, 50);
        c.font = w.type(21, 600);
        c.fillText(q.label, W - 28 - (1 - i) * 190, 78);
      });
      c.textAlign = "left";
      const state = ["Ordered", "With carrier", "Cleared", "On the way", "Delivered"];
      const rows = [
        { n: CARRIERS[which].name, s: step, hot: true },
        { n: CARRIERS[1 - which].name, s: 4, hot: false },
        { n: CARRIERS[which].name, s: 4, hot: false },
      ];
      rows.forEach((r, i) => {
        const y = 104 + i * 94;
        pill(c, 22, y, W - 44, 80, 18, r.hot ? "#fff0c2" : "#eef2f9");
        pill(c, 40, y + 22, 36, 36, 8, "#d9a066");
        c.fillStyle = C.ink;
        c.font = w.type(30, 700);
        c.fillText(r.n, 94, y + 50);
        for (let k2 = 0; k2 < 5; k2++) {
          c.fillStyle = k2 <= r.s ? "#12936a" : "#c5cede";
          c.beginPath();
          c.arc(306 + k2 * 24, y + 40, 8, 0, 7);
          c.fill();
        }
        c.fillStyle = C.ink;
        c.textAlign = "right";
        c.font = w.type(23, 700);
        c.fillText(state[Math.max(0, r.s)] ?? state[4], W - 36, y + 48);
        c.textAlign = "left";
      });
    });
  };
  drawDash(0);

  const place = (o: THREE.Object3D, u: number, y = 0.06) => {
    const q = path.getPointAt(Math.min(0.999, Math.max(0.001, u))),
      d = path.getTangentAt(Math.min(0.999, Math.max(0.001, u)));
    o.position.set(q.x, y, q.z);
    o.rotation.y = -Math.atan2(d.z, d.x);
  };
  const off = new THREE.Vector3();
  return {
    group: g,
    look: [0.45, 1.5, -0.3],
    fit: [18.4, 9.6],
    fitPhone: [18.6, 10.4],
    yaw: 0.2,
    pitch: 0.62,
    beats: [1.5, 1.5, 1.3, 1.8, 1.5],
    labels: [
      { text: flow[0].name, on: port, at: [0, 2.5, 0], step: 0 },
      { text: flow[1].name, on: vans[0], at: [0.8, 1.7, 0], step: 1 },
      { text: flow[2].name, on: arch, at: [0, 3.3, -1.4], step: 2 },
      { text: flow[3].name, on: flags[3], at: [0.3, 1.4, 0], step: 3 },
      { text: flow[4].name, on: dash, at: [2.2, 4.3, 0], step: 4 },
    ],
    picks: [port, ...vans, dash],
    press: () => true,
    restart: () => {
      which = 1 - which;
    },
    pose: (s, t) => {
      const go = 0.17 + ease(s, 1.05, 2) * 0.2 + ease(s, 2, 2.95) * 0.27 + ease(s, 3, 3.95) * 0.3;
      vans.forEach((v, i) => {
        if (i === which) {
          place(v, go, 0.06 + (s > 1 && s < 4 ? Math.abs(Math.sin(t * 16)) * 0.025 : 0));
        } else {
          v.position.set(-2.9, 0, -2.7); // the other carrier waits its turn
          v.rotation.y = 0.35;
        }
      });
      const v = vans[which];
      const load = ease(s, 0.35, 0.95);
      off
        .set(-0.42, 0.82 + 0.36, 0)
        .applyEuler(v.rotation)
        .add(v.position);
      box.position.set(
        THREE.MathUtils.lerp(-6.3, off.x, load),
        THREE.MathUtils.lerp(1.0, off.y, load) + hump(s, 0.35, 0.95) * 1.3,
        THREE.MathUtils.lerp(2.7, off.z, load),
      );
      box.rotation.y = v.rotation.y * load;
      box.visible = s > 0.1;
      const c = pop(s, 2.45, 2.75);
      check.mesh.scale.setScalar(Math.max(0.001, c * 1.35));
      check.mesh.rotation.y = -arch.rotation.y + 0.2;
      flags.forEach((f) => {
        const k = pop(go, f.userData.u + 0.02, f.userData.u + 0.09) * (s > 1 ? 1 : 0);
        f.scale.setScalar(Math.max(0.001, k));
        f.rotation.y = 0.2 + Math.sin(t * 3 + f.userData.u * 9) * 0.12;
      });
      drawDash(Math.min(4, Math.floor(s)));
    },
  };
}
