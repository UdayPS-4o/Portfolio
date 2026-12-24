/* Checkout: stock appears, and five hundred orders turn over in one wave. */
import * as THREE from "three";
import { PROJECT_FLOW } from "../../_shared/story";
import { C, ease, hump, pill, pop, type Stage, type Workshop } from "../build";
import { boardModule } from "./module";

const NX = 25,
  NZ = 20;

export function checkoutStage(w: Workshop): Stage {
  const flow = PROJECT_FLOW.ecommerce;
  const mod = boardModule(w, {
    width: 13.6,
    depth: 10.6,
    name: "Checkout",
    trace: "#f07a68",
    floor: "#9c2418",
    lid: "fly",
    seed: 23,
  });
  const g = mod.group;

  // five hundred order slips
  const tiles = w.many(
    new THREE.BoxGeometry(0.38, 0.1, 0.2),
    new THREE.MeshStandardMaterial({ roughness: 0.45 }),
    NX * NZ,
  );
  g.add(tiles);
  const at = (i: number) => {
    const x = i % NX,
      z = Math.floor(i / NX);
    return [(x - (NX - 1) / 2) * 0.5, z * 0.35 - 1.95] as const;
  };

  // the product on its stand, with the shop's sign
  const stand = w.group();
  const plinth = w.cylinder(1.5, 0.8, w.mat("#ffffff", 0.45), 56);
  plinth.position.y = 0.4;
  const bag = w.group();
  const bShape = new THREE.Shape();
  bShape.moveTo(-0.95, 0);
  bShape.lineTo(0.95, 0);
  bShape.lineTo(1.1, 2.0);
  bShape.lineTo(-1.1, 2.0);
  bShape.closePath();
  const sack = w.cut(bShape, 1.0, w.mat("#ffc02e", 0.5), 0.08);
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.36);
  heart.bezierCurveTo(-0.7, 0.1, -0.35, 0.62, 0, 0.28);
  heart.bezierCurveTo(0.35, 0.62, 0.7, 0.1, 0, -0.36);
  const mark = w.cut(heart, 0.1, w.mat("#ff5a7d", 0.4), 0.02);
  mark.position.set(0, 1.0, 0.53);
  bag.add(sack, mark);
  for (const z of [-0.36, 0.36]) {
    const h = w.mesh(new THREE.TorusGeometry(0.46, 0.06, 10, 30, Math.PI), w.mat(C.ink, 0.5));
    h.position.set(0, 1.95, z);
    bag.add(h);
  }
  bag.position.y = 0.8;
  stand.add(plinth, bag);
  stand.position.set(-3.7, 0, -3.6);
  g.add(stand);

  const sign = w.group();
  const front = (text: string, bg: string, back = false) => {
    const f = w.print(3.3, 1.05, 0.2, 120, (c, W, H) => {
      pill(c, 0, 0, W, H, 24, bg);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.font = w.type(70, 800);
      c.fillText(text, W / 2, H / 2 + 24);
    });
    f.mesh.position.z = back ? -0.1 : 0.1;
    if (back) f.mesh.rotation.x = Math.PI;
    return f.mesh;
  };
  sign.add(
    w.slab(3.45, 1.2, 0.18, 0.24, w.mat("#fff", 0.4), 0.04),
    front("Sold out", "#14203b"),
    front("In stock", "#12936a", true),
  );
  sign.position.set(-3.7, 4.75, -3.6);
  g.add(sign);

  // dashboard: how many, how fast
  const dash = w.group();
  dash.add(w.slab(5.6, 3.5, 0.28, 0.3, w.mat("#1b2335", 0.35), 0.06));
  const panel = w.print(5.35, 3.25, 0.2, 100, () => {});
  panel.mesh.position.z = 0.145;
  dash.add(panel.mesh);
  dash.position.set(2.9, 2.35, -4.0);
  dash.rotation.set(-0.1, -0.14, 0);
  g.add(dash);
  let key = "";
  const drawDash = (done: number, over: boolean) => {
    const k = `${Math.round(done * 25)}${over}`;
    if (k === key) return;
    key = k;
    panel.draw((c, W, H) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, W, H);
      c.fillStyle = C.ink;
      c.font = w.type(40, 800);
      c.fillText("Orders", 28, 60);
      c.font = w.type(120, 800);
      c.fillText(done > 0.98 ? "500+" : String(Math.round(done * 500)), 24, 182);
      c.fillStyle = over ? "#12936a" : "#b9c4d8";
      c.textAlign = "right";
      c.font = w.type(82, 800);
      c.fillText("<2s", W - 28, 176);
      c.font = w.type(28, 700);
      c.fillText("per order", W - 28, 60);
      pill(c, 28, H - 92, W - 56, 52, 26, "#e6ecf6");
      if (done > 0.03) pill(c, 28, H - 92, (W - 56) * done, 52, 26, "#12936a");
    });
  };
  drawDash(0, false);

  // the watcher: a small camera-like eye that never leaves the shelf
  const eye = w.group();
  const ball = w.mesh(new THREE.SphereGeometry(0.62, 30, 22), w.mat("#fff", 0.25));
  const iris = w.mesh(new THREE.SphereGeometry(0.36, 24, 18), w.mat("#2450e0", 0.2));
  iris.position.z = 0.36;
  const pupil = w.mesh(new THREE.SphereGeometry(0.19, 20, 14), w.mat("#0a1030", 0.1));
  pupil.position.z = 0.58;
  eye.add(ball, iris, pupil);
  eye.position.set(-6.0, 3.6, -2.2);
  g.add(eye);

  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    X = new THREE.Vector3(1, 0, 0),
    v = new THREE.Vector3(),
    one = new THREE.Vector3(1, 1, 1),
    col = new THREE.Color(),
    white = new THREE.Color("#fff1ea"),
    gold = new THREE.Color("#ffc02e"),
    green = new THREE.Color("#2fc277"),
    target = new THREE.Vector3();
  return {
    group: g,
    look: [-0.3, 1.75, -0.5],
    fit: [16.2, 13.9],
    fitPhone: [14.8, 14.2],
    yaw: 0.3,
    pitch: 0.7,
    beats: [1.4, 1.1, 1.8, 1.3, 1.6],
    labels: [
      { text: flow[0].name, on: eye, at: [0, 0.6, 0], step: 0 },
      { text: flow[1].name, on: stand, at: [1.9, 1.5, 0], step: 1 },
      { text: "500+ at a time", on: g, at: [-5.9, 0.2, 2.6], step: 2 },
      { text: "Ordered", on: g, at: [5.6, 0.2, 2.9], step: 3 },
      { text: flow[4].name, on: dash, at: [2.2, 1.75, 0], step: 4 },
    ],
    picks: [stand, sign, eye, tiles],
    press: () => true,
    pose: (s, t, dt, near) => {
      mod.lid(near, dt);
      const look = Math.sin(t * 1.3) * 0.25;
      target.set(0.75 + look * (1 - ease(s, 0.8, 1.1)), -0.12, -0.42);
      eye.rotation.set(0.25, 1.75 + look, 0);
      eye.position.y = 3.6 + Math.sin(t * 1.6) * 0.08;
      eye.scale.setScalar(1 + hump(s, 0.95, 1.35) * 0.25);
      const stock = ease(s, 1.05, 1.45);
      sign.rotation.x = stock * Math.PI;
      const b = pop(s, 1.05, 1.5);
      bag.visible = b > 0.01;
      bag.scale.setScalar(Math.max(0.001, b));
      bag.rotation.y = 0.3 + (1 - b) * 3;
      let done = 0;
      for (let i = 0; i < NX * NZ; i++) {
        const [x, z] = at(i);
        const d = Math.hypot(x + 3.7, z + 3.6) / 11.5; // distance from the product
        const fire = 2 + d * 0.8,
          turn = ease(s, fire, fire + 0.32),
          hop = hump(s, fire, fire + 0.32);
        if (turn > 0.5) done++;
        const idle = Math.sin(t * 1.4 + d * 9) * 0.02;
        v.set(x, 0.14 + hop * 0.85 + idle, z);
        tiles.setMatrixAt(i, m.compose(v, q.setFromAxisAngle(X, -turn * Math.PI), one));
        col.copy(white);
        if (turn > 0.5) col.copy(green);
        else if (hop > 0.05) col.lerp(gold, Math.min(1, hop * 1.6));
        tiles.setColorAt(i, col);
      }
      tiles.instanceMatrix.needsUpdate = true;
      if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
      drawDash(done / (NX * NZ), s > 3.3);
      dash.position.y = 2.35 + hump(s, 4.05, 4.5) * 0.35;
    },
  };
}
