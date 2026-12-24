/* Field Ops: an old tin that nobody opens. A new collar feeds orders in and lets live data out to phone and web. */
import * as THREE from "three";
import { INK } from "../kit";
import { createFlight, createSequence, createStage } from "../stage";
import type { Ctx, StageSet } from "../types";

export function createFieldOps({ kit, sound, step }: Ctx): StageSet {
  const stage = createStage(kit, {
    floor: "#f2d9a2",
    wall: "#f7e3b6",
    word: { text: "FIELD OPS", ink: "#e9c67f", span: [0.3, 0.97] },
  });
  const { mat, box, cyl, mesh, keep, tag, print, words, round } = kit;

  // the tin: the desktop ERP, closed and unchanged
  const tin = new THREE.Group(),
    metal = mat("#cdc6b3", 0.24, 0.85);
  const label = kit.texture(2048, 620, (c, W, H) => {
    c.fillStyle = "#1c3d6e";
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#c2402c";
    c.fillRect(0, 0, W, 44);
    c.fillRect(0, H - 44, W, 44);
    c.fillStyle = "#f4e7c5";
    c.fillRect(0, 54, W, 8);
    c.fillRect(0, H - 62, W, 8);
    for (const k of [0.25, 0.75]) {
      words(c, "Desktop ERP", W * k, H * 0.36, 90, "#f4e7c5", { align: "center" });
      words(c, "FoxPro, unchanged", W * k, H * 0.6, 66, "#ffd06b", { align: "center", body: true });
    }
  });
  const wrap = mesh(
    keep(new THREE.CylinderGeometry(2.05, 2.05, 3.5, 72, 1, true)),
    keep(new THREE.MeshStandardMaterial({ map: label.tex, roughness: 0.32, metalness: 0.15 })),
    0,
    2.55,
    0,
  );
  wrap.rotation.y = Math.PI * 1.5;
  tin.add(
    wrap,
    cyl(2.12, 2.12, 0.2, metal, 0, 0.72, 0, 72),
    cyl(2.16, 2.16, 0.55, metal, 0, 4.25, 0, 72),
    cyl(1.95, 2.05, 0.12, metal, 0, 4.8, 0, 72),
    cyl(1.6, 1.6, 0.06, mat("#bdb5a0", 0.3, 0.85), 0, 4.92, 0, 72),
  );
  tin.position.set(0, 0, -0.6);
  tin.userData.act = () => act();
  stage.add(tin, 0);

  // the collar: the custom DBF ORM under it, one port in, one spout out
  const green = mat("#12a06b", 0.2);
  const collar = new THREE.Group();
  collar.add(cyl(2.5, 2.6, 0.85, green, 0, 0, 0, 72));
  const portIn = cyl(0.62, 0.42, 1.2, green, -2.75, 1.0, 0.5, 36),
    portOut = new THREE.Mesh(
      keep(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3(
            [
              [2.3, 0.45, 0.3],
              [3.0, 0.5, 0.6],
              [3.4, 0.35, 1.0],
              [3.9, 0.12, 1.3],
            ].map((p) => new THREE.Vector3(...(p as [number, number, number]))),
          ),
          30,
          0.3,
          18,
        ),
      ),
      green,
    );
  portOut.castShadow = true;
  collar.add(portIn, box(1.1, 0.8, 0.9, green, -2.7, 0.2, 0.5, 0.2), portOut);
  const hole = cyl(0.5, 0.5, 0.04, "#0a5a3c", -2.75, 2.19, 0.5, 36);
  collar.add(hole);
  collar.position.z = -0.6;
  stage.add(collar, 0.15);
  const orm = tag("DBF ORM", { size: 0.58, bg: "#12a06b", fg: "#fff" });
  orm.position.set(0, 0, 2.3);
  stage.add(orm, 0.35);

  // a WhatsApp message and the agent that reads it
  const wa = new THREE.Group();
  const bubble = tag("Catalog order", { size: 0.52, bg: "#25c45e", fg: "#fff", body: true, deep: 0.34 });
  wa.add(bubble);
  const tail = mesh(keep(new THREE.ConeGeometry(0.34, 0.7, 3)), mat("#25c45e"), -1.2, 0.05, 0);
  tail.rotation.set(0, 0, 2.5);
  wa.add(tail);
  const waName = tag("WhatsApp", { size: 0.44 });
  waName.position.set(0, 0.92, -0.06);
  wa.add(waName);
  wa.position.set(-5.9, 3.7, -0.5);
  wa.userData.act = () => act();
  stage.add(wa, 0.4);
  const agent = new THREE.Group();
  agent.add(box(2.1, 2.4, 1.5, mat("#3b6cff", 0.25), 0, 0, 0, 0.3));
  const star = new THREE.Shape();
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2,
      r = 0.2 + 0.52 * Math.pow(Math.abs(Math.cos(a * 2)), 5);
    if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else star.moveTo(r, 0);
  }
  const spark = mesh(
    keep(
      new THREE.ExtrudeGeometry(star, {
        depth: 0.16,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 2,
      }),
    ),
    mat("#ffffff", 0.3),
    0,
    1.5,
    0.76,
  );
  agent.add(spark);
  agent.position.set(-5.9, 0, 0.7);
  agent.userData.act = () => act();
  stage.add(agent, 0.3);
  const agentName = tag("Gemini agent", { size: 0.46 });
  agentName.position.set(-5.9, 0, 2.1);
  stage.add(agentName, 0.45);

  const order = new THREE.Group();
  order.add(box(1.3, 1.6, 0.07, "#ffffff", 0, -0.8, 0, 0.03));
  const paper = print(1.2, 1.5, (c, W, H) => {
    words(c, "Order", W / 2, H * 0.16, W * 0.23, INK, { align: "center" });
    for (let i = 0; i < 4; i++)
      round(
        c,
        W * 0.12,
        H * (0.32 + i * 0.15),
        W * (i % 2 ? 0.5 : 0.74),
        H * 0.075,
        5,
        i === 3 ? "#25c45e" : "#cfd3dd",
      );
  }).mesh;
  paper.position.z = 0.045;
  order.add(paper);
  order.visible = false;
  stage.props.add(order);
  const fly = createFlight(order, 1.6);

  // web and mobile
  const list = [3, 1, 2];
  const NAMES = ["Invoice", "Stock transfer", "Report", "New order"],
    DOT = ["#3b6cff", "#ff7a3d", "#8a5cff", "#25c45e"];
  const ui = (rows: number, big: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
    round(c, 0, 0, W, H, 20, "#ffffff");
    c.fillStyle = "#1c3d6e";
    c.beginPath();
    c.roundRect(0, 0, W, big * 1.7, [20, 20, 0, 0]);
    c.fill();
    words(c, "Live", big * 0.6, big * 0.9, big * 0.9, "#fff");
    list.slice(0, rows).forEach((n, i) => {
      const y = big * (2.1 + i * 1.95);
      round(c, big * 0.4, y, W - big * 0.8, big * 1.65, 12, n === 3 ? "#d8f7e3" : "#f0f2f7");
      round(c, big * 0.7, y + big * 0.45, big * 0.75, big * 0.75, 8, DOT[n]);
      words(c, NAMES[n], big * 1.8, y + big * 0.86, big * 0.72, INK, { body: true, max: W - big * 2.6 });
    });
  };
  const laptop = new THREE.Group();
  laptop.add(
    box(4.1, 0.2, 2.6, mat("#e6e8ef", 0.3, 0.3), 0, 0, 1.1, 0.09),
    box(3.4, 0.03, 1.2, mat("#c3c8d6"), 0, 0.2, 0.9, 0.01),
  );
  const lid = new THREE.Group();
  lid.add(box(4.1, 2.9, 0.16, mat("#26283a", 0.3), 0, 0, 0, 0.1));
  const web = print(3.86, 2.66, ui(3, 44), 120, false);
  web.mesh.position.set(0, 1.45, 0.1);
  lid.add(web.mesh);
  lid.rotation.x = -0.22;
  lid.position.set(0, 0.15, -0.2);
  laptop.add(lid);
  laptop.position.set(5.6, 0, -1.7);
  laptop.rotation.y = -0.22;
  laptop.scale.setScalar(1.1);
  stage.add(laptop, 0.55);
  const phone = new THREE.Group();
  phone.add(box(1.75, 3.2, 0.24, mat("#26283a", 0.3), 0, 0, 0, 0.2));
  const mob = print(1.56, 2.98, ui(3, 34), 150, false);
  mob.mesh.position.set(0, 1.6, 0.135);
  phone.add(mob.mesh);
  phone.position.set(5.4, 0.05, 2);
  phone.rotation.set(-0.16, -0.2, 0);
  stage.add(phone, 0.65);
  const live = tag("Web and mobile", { size: 0.46 });
  live.position.set(5, 0, 3.9);
  stage.add(live, 0.75);

  const pulses = Array.from({ length: 5 }, () => {
    const p = mesh(keep(new THREE.SphereGeometry(0.17, 16, 12)), mat("#25c45e", 0.2));
    p.visible = false;
    stage.props.add(p);
    return { p, fly: createFlight(p, 1.4) };
  });
  const seq = createSequence();
  let drop = 0,
    waY = 3.7,
    spin = 0,
    squash = 0,
    squashV = 0,
    fresh = 0;
  const act = () => {
    drop = 1;
    step(0);
    sound.tone(700, { dur: 0.12 });
    seq.play([
      [
        0.55,
        () => {
          step(1);
          spin = 1;
          sound.tone(880, { dur: 0.25 });
        },
      ],
      [1.15, () => fly.go({ x: -5.9, y: 3, z: 0.8 }, { x: -2.75, y: 3.4, z: -0.1 }, 0.7, 1.8)],
      [
        1.9,
        () => {
          step(2);
          fly.go({ x: -2.75, y: 3.4, z: -0.1 }, { x: -2.75, y: 0.9, z: -0.1 }, 0.5, 0);
        },
      ],
      [
        2.4,
        () => {
          order.visible = false;
          squashV = 2.4;
          drop = 0;
          step(3);
          sound.tone(180, { dur: 0.2, type: "triangle" });
        },
      ],
      [
        2.9,
        () =>
          pulses.forEach((p, i) =>
            p.fly.go(
              { x: 3.9 + i * 0.04, y: 0.2, z: 0.7 },
              i % 2 ? { x: 5.4, y: 2, z: 2 } : { x: 5.6, y: 2, z: -1.2 },
              0.5 + i * 0.12,
              1.4,
              () => (p.p.visible = false),
            ),
          ),
      ],
      [
        3.4,
        () => {
          list.unshift(3 === list[0] ? fresh++ % 3 : 3);
          list.length = 3;
          web.repaint();
          mob.repaint();
          step(4);
          sound.tone(990, { dur: 0.3 });
        },
      ],
    ]);
  };
  return {
    group: stage.group,
    word: stage.word,
    pose: {
      at: [0.2, 2.8, 0],
      az: -0.06,
      el: 0.15,
      w: 17.8,
      h: 8.6,
      phone: { w: 17.6, h: 8.4, at: [0.5, 2.7, 0] },
    },
    unfold: stage.unfold,
    act,
    update(dt, t) {
      seq.update(dt);
      fly.update(dt);
      for (const p of pulses) p.fly.update(dt);
      waY = THREE.MathUtils.damp(waY, drop ? 2.4 : 3.7, drop ? 9 : 3, dt);
      wa.position.y = waY + (drop ? 0 : Math.sin(t * 2) * 0.12);
      spin = Math.max(0, spin - dt * 0.9);
      spark.rotation.z = t * 0.5 + (1 - (1 - spin) ** 3) * 6;
      squashV += (-160 * squash - 9 * squashV) * dt;
      squash += squashV * dt;
      collar.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
    },
  };
}
