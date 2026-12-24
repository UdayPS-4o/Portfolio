/* Delivo: a parcel kit folded open into a map. Parcels leave the order desk, pass compliance and reach a carrier. */
import * as THREE from "three";
import { clamp } from "../../../_shared/kit";
import { INK } from "../kit";
import { createSequence, createStage } from "../stage";
import type { Ctx, StageSet } from "../types";

const CARRIERS = ["Bluedart", "Bombino Exp", "Other partners"];
const VAN = ["#2b6bff", "#e8372c", "#ffc21f"];
const ENDS: [number, number][] = [
  [4.6, -3.4],
  [5.4, 0.2],
  [4.6, 3.8],
];
const GATE: [number, number] = [0, 0.2];

type Parcel = { o: THREE.Group; tick: THREE.Mesh; d: number; to: number; on: boolean; mine: boolean };

export function createDelivo({ kit, sound, step }: Ctx): StageSet {
  const paths = ENDS.map(
    ([x, z]) =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-5.2, 0, 2.2),
        new THREE.Vector3(-3.4, 0, 1.2),
        new THREE.Vector3(-1.6, 0, 0.2),
        new THREE.Vector3(GATE[0], 0, GATE[1]),
        new THREE.Vector3(1.6, 0, 0.2 + z * 0.12),
        new THREE.Vector3(3, 0, z * 0.72),
        new THREE.Vector3(x - 0.9, 0, z),
      ]),
  );
  const stage = createStage(kit, {
    floor: "#e0ad72",
    wall: "#ff8a35",
    draw: (c) => {
      const to = (v: THREE.Vector3): [number, number] => [230 + v.x * 10, 90 + v.z * 10];
      // fold lines of the opened box
      c.strokeStyle = "#cc9557";
      c.lineWidth = 0.7;
      c.setLineDash([4, 3]);
      c.strokeRect(140, 38, 180, 104);
      c.setLineDash([]);
      for (const pass of [
        ["#f6e2c4", 15],
        ["#ffffff", 1],
      ] as [string, number][]) {
        c.strokeStyle = pass[0];
        c.lineWidth = pass[1];
        c.lineCap = "round";
        c.lineJoin = "round";
        if (pass[1] < 5) c.setLineDash([4, 4]);
        for (const p of paths) {
          c.beginPath();
          p.getPoints(60).forEach((v, i) => (i ? c.lineTo(...to(v)) : c.moveTo(...to(v))));
          c.stroke();
        }
      }
    },
  });
  const { mat, box, cyl, tag, print, words, round } = kit;
  const kraft = mat("#c58b4c", 0.85);

  // order desk: an open parcel box
  const desk = new THREE.Group();
  desk.add(
    box(2.6, 0.16, 2.2, kraft, 0, 0, 0, 0.03),
    box(2.6, 1.3, 0.14, kraft, 0, 0, -1.05, 0.03),
    box(0.14, 1.3, 2.2, kraft, -1.25, 0, 0, 0.03),
    box(0.14, 0.7, 2.2, kraft, 1.25, 0, 0, 0.03),
  );
  const flap = box(2.6, 0.1, 1.2, mat("#d9a566", 0.85), 0, 1.3, -1.6, 0.03);
  flap.rotation.x = 0.5;
  desk.add(flap);
  desk.position.set(-6, 0, 2.6);
  stage.add(desk, 0);
  const order = tag("Order", { size: 0.6, bg: INK, fg: "#fff" });
  order.position.set(-6, 0, 4.1);
  stage.add(order, 0.1);

  // compliance gate with a stamp
  const gate = new THREE.Group();
  const teal = mat("#0f8f86", 0.4);
  gate.add(
    box(0.4, 2.9, 0.5, teal, 0, 0, -1.25, 0.1),
    box(0.4, 2.9, 0.5, teal, 0, 0, 1.25, 0.1),
    box(0.6, 0.5, 3.2, teal, 0, 2.75, 0, 0.12),
  );
  const stamp = new THREE.Group();
  stamp.add(box(0.8, 0.28, 0.9, "#ffffff", 0, 0, 0, 0.06), box(0.28, 1.1, 0.28, "#ffffff", 0, 0.25, 0, 0.06));
  stamp.position.y = 1.7;
  gate.add(stamp);
  gate.position.set(GATE[0], 0, GATE[1]);
  stage.add(gate, 0.3);
  const rules = tag("Compliance", { size: 0.56, bg: "#0f8f86", fg: "#fff" });
  rules.position.set(0, 3.3, 0.2);
  stage.add(rules, 0.4, 0, 0.2);

  // carriers: three different vehicles
  const vans = ENDS.map(([x, z], i) => {
    const g = new THREE.Group(),
      c = mat(VAN[i], 0.25);
    const wheel = (wx: number, wz: number) => {
      const w = cyl(0.3, 0.3, 0.24, "#22202c", wx, 0, 0, 24);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.3, wz);
      return w;
    };
    if (i === 1) {
      const body = kit.mesh(kit.keep(new THREE.CapsuleGeometry(0.52, 2.2, 8, 20)), c, 0.2, 1.05, 0);
      body.rotation.z = Math.PI / 2;
      const wing = box(0.85, 0.14, 4, mat("#ffffff", 0.3), 0.2, 0.92, 0, 0.06);
      g.add(
        body,
        wing,
        box(0.5, 0.12, 1.5, "#ffffff", -1.35, 1.25, 0, 0.05),
        box(0.6, 0.95, 0.14, c, -1.4, 1.25, 0, 0.06),
        box(0.5, 0.3, 0.8, "#bfe6ff", 1.35, 1.12, 0, 0.12),
        wheel(0.9, 0.2),
        wheel(-0.6, 0.45),
        wheel(-0.6, -0.45),
      );
    } else if (i === 0) {
      g.add(
        box(2.2, 1.55, 1.5, c, -0.3, 0.35, 0, 0.12),
        box(0.95, 1.1, 1.45, c, 1.15, 0.35, 0, 0.2),
        box(0.2, 0.5, 1.2, "#bfe6ff", 1.58, 0.85, 0, 0.06),
        wheel(-0.9, 0.7),
        wheel(-0.9, -0.7),
        wheel(1, 0.7),
        wheel(1, -0.7),
      );
    } else {
      const hull = box(3.2, 0.75, 1.6, c, 0.1, 0.1, 0, 0.3);
      g.add(
        hull,
        box(0.8, 1.1, 1.1, "#ffffff", -0.95, 0.85, 0, 0.08),
        box(0.6, 0.55, 0.6, "#2b6bff", 0.1, 0.85, 0.3, 0.04),
        box(0.6, 0.55, 0.6, "#e8372c", 0.1, 0.85, -0.3, 0.04),
        box(0.6, 0.55, 0.6, "#19c6b0", 0.8, 0.85, 0, 0.04),
      );
    }
    g.position.set(x + 0.9, 0, z);
    g.scale.setScalar(0.92);
    g.userData.act = () => act(i);
    stage.add(g, 0.4 + i * 0.12);
    const name = tag(CARRIERS[i], { size: 0.46 });
    name.position.set(x + 0.9, 2.35, z - 0.2);
    stage.add(name, 0.5 + i * 0.12);
    return { g, x: x + 0.9, v: 0, y: 0, away: 0 };
  });

  // the dashboard: a standing cardboard screen, a bar per carrier and a row per parcel
  const counts = [5, 3, 4];
  const rows: number[] = [1, 0, 2, 0];
  const board = new THREE.Group();
  board.add(
    box(5.4, 3.6, 0.3, mat("#ffffff", 0.4), 0, 0.5, 0, 0.16),
    box(1.6, 0.5, 1.2, kraft, 0, 0, 0, 0.05),
  );
  const dash = print(
    5.1,
    3.3,
    (c, W, H) => {
      round(c, 0, 0, W, H, 18, "#fff");
      words(c, "Dashboard", 26, 48, 50, INK);
      counts.forEach((n, i) => round(c, 34 + i * 92, H - 26 - n * 25, 70, n * 25, 8, VAN[i]));
      rows.forEach((v, i) => {
        round(c, W * 0.5, 96 + i * 78, W * 0.46, 62, 12, "#f4ead9");
        round(c, W * 0.5 + 12, 110 + i * 78, 34, 34, 7, VAN[v]);
        words(c, i ? "Delivered" : "On its way", W * 0.5 + 60, 128 + i * 78, 32, INK, { body: true });
      });
    },
    120,
    false,
  );
  dash.mesh.position.set(0, 2.3, 0.17);
  board.add(dash.mesh);
  board.position.set(-5.2, 0, -4.2);
  board.rotation.y = 0.36;
  board.scale.setScalar(1.12);
  board.userData.act = () => act();
  stage.add(board, 0.6);

  const parcels: Parcel[] = Array.from({ length: 6 }, (_, i) => {
    const o = new THREE.Group();
    o.add(
      box(0.78, 0.66, 0.78, mat("#b87c3e", 0.8), 0, 0, 0, 0.05),
      box(0.18, 0.68, 0.8, mat("#ff7a1f", 0.4), 0, 0, 0, 0.04),
    );
    const tick = box(0.5, 0.05, 0.5, "#19b981", 0, 0.67, 0, 0.02);
    tick.visible = false;
    o.add(tick);
    stage.props.add(o);
    return { o, tick, d: i * 0.2, to: i % 3, on: i < 4, mine: false };
  });
  const v = new THREE.Vector3();
  let next = 0,
    press = 0;
  const seq = createSequence();
  const act = (which?: number) => {
    const p = parcels[4].on ? parcels[5] : parcels[4];
    p.to = which ?? next;
    next = (p.to + 1) % 3;
    p.d = 0;
    p.on = p.mine = true;
    p.tick.visible = false;
    step(0);
    sound.tone(330, { dur: 0.15, type: "triangle" });
  };
  return {
    group: stage.group,
    pose: {
      at: [0.1, 1, 0.3],
      az: 0.38,
      el: 0.72,
      w: 17,
      h: 10.4,
      phone: { w: 16.2, h: 12, at: [0, 1.4, 0] },
    },
    unfold: stage.unfold,
    act,
    update(dt, t) {
      seq.update(dt);
      press = Math.max(0, press - dt * 3);
      stamp.position.y = 1.75 - Math.sin(Math.min(1, press) * Math.PI) * 1;
      for (const p of parcels) {
        p.o.visible = p.on;
        if (!p.on) continue;
        const was = p.d;
        p.d += dt * (p.mine ? 0.27 : 0.12);
        if (was < 0.46 && p.d >= 0.46) {
          press = 1;
          if (p.mine) {
            step(2);
            sound.noise({ dur: 0.1, freq: 500, gain: 0.3 });
          }
        }
        if (p.d > 0.51) p.tick.visible = true;
        if (p.mine && was < 0.15 && p.d >= 0.15) step(1);
        if (p.d >= 1) {
          const van = vans[p.to];
          van.v = 5;
          if (p.mine) {
            step(3);
            van.away = 1.6;
            counts[p.to] = Math.min(8, counts[p.to] + 1);
            rows.pop();
            rows.unshift(p.to);
            dash.repaint();
            seq.play([
              [
                0.7,
                () => {
                  step(4);
                  sound.tone(660, { dur: 0.3 });
                },
              ],
            ]);
            p.on = p.mine = false;
          } else {
            p.d = 0;
            p.tick.visible = false;
            p.to = (p.to + 1) % 3;
          }
          continue;
        }
        paths[p.to].getPointAt(clamp(p.d), v);
        const hop = Math.abs(Math.sin(p.d * 38)) * 0.16;
        p.o.position.set(v.x, 0.08 + hop + (p.d < 0.06 ? 0.9 : 0), v.z);
        const s = Math.min(1, p.d * 14, (1.02 - p.d) * 14);
        p.o.scale.setScalar(Math.max(0.01, s) * (p.mine ? 1.25 : 1));
      }
      vans.forEach((n, i) => {
        n.v += (-130 * n.y - 7 * n.v) * dt;
        n.y += n.v * dt;
        n.away = Math.max(0, n.away - dt);
        n.g.position.y =
          0.06 +
          Math.max(-0.05, n.y * 0.6) +
          (i === 1 ? 0.25 + Math.sin(t * 2) * 0.08 + Math.sin((n.away / 1.6) * Math.PI) * 2 : 0);
        n.g.position.x = n.x + Math.sin((n.away / 1.6) * Math.PI) * 2.6;
      });
    },
  };
}
