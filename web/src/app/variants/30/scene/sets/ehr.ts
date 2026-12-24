/* EHR: a sealed blister pack. Requests of the closed web app are read, wrapped into a call, and the call opens the pack. */
import * as THREE from "three";
import { INK } from "../kit";
import { createFlight, createSequence, createStage } from "../stage";
import type { Ctx, StageSet } from "../types";

export function createEhr({ kit, sound, step }: Ctx): StageSet {
  const stage = createStage(kit, {
    floor: "#b9a8ff",
    wall: "#c8baff",
    word: { text: "EHR", ink: "#ad9af8", span: [0.04, 0.44] },
  });
  const { mat, box, mesh, keep, tag, print, words, round } = kit;
  const RED = mat("#ff5a4d", 0.16),
    WHITE = mat("#ffffff", 0.16);

  // the blister: a tilted foil card with eight domes
  const card = new THREE.Group(),
    foil = mat("#aab2ca", 0.3, 0.75),
    bed = mat("#8c74ff", 0.3);
  card.add(box(7, 4.9, 0.16, foil, 0, 0, 0, 0.07));
  const dome = keep(new THREE.CapsuleGeometry(0.56, 0.62, 8, 24));
  dome.rotateZ(Math.PI / 2);
  const clear = keep(
    new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.05,
      transparent: true,
      opacity: 0.28,
      envMapIntensity: 2.6,
      depthWrite: false,
    }),
  );
  const half = keep(new THREE.CapsuleGeometry(0.33, 0.3, 8, 20));
  half.rotateZ(Math.PI / 2);
  const capGeo = keep(new THREE.CylinderGeometry(0.34, 0.34, 0.17, 24, 1, true));
  capGeo.rotateZ(Math.PI / 2);
  const redEnd = keep(new THREE.SphereGeometry(0.34, 20, 14));
  const capsule = () => {
    const g = new THREE.Group();
    const a = mesh(half, WHITE),
      b = mesh(capGeo, RED, 0.075, 0, 0),
      e = mesh(redEnd, RED, 0.16, 0, 0);
    a.castShadow = b.castShadow = e.castShadow = false; // too small and too close together for the shadow map
    g.add(a, b, e);
    return g;
  };
  const cells = Array.from({ length: 8 }, (_, i) => {
    const x = -2.4 + (i % 4) * 1.6,
      y = 1.25 + Math.floor(i / 4) * 1.75;
    const d = new THREE.Mesh(dome, clear);
    d.position.set(x, y, 0.1);
    d.renderOrder = 3;
    const c = capsule();
    c.position.set(x, y, 0.32);
    const tear = print(
      1.5,
      1.1,
      (g, W, H) => {
        g.fillStyle = "#6b7080";
        g.beginPath();
        for (let k = 0; k < 18; k++) {
          const a = (k / 18) * Math.PI * 2,
            r = k % 2 ? 0.4 : 0.27;
          g.lineTo(W / 2 + Math.cos(a) * W * r, H / 2 + Math.sin(a) * H * r);
        }
        g.fill();
      },
      90,
    ).mesh;
    tear.position.set(x, y, 0.13);
    tear.visible = false;
    const seat = box(1.5, 1.16, 0.06, bed, x, y - 0.58, 0.08, 0.03);
    seat.castShadow = false;
    card.add(seat, d, c, tear);
    return { d, c, tear, x, y };
  });
  const head = print(
    6.5,
    0.8,
    (c, W, H) => (
      round(c, 0, 0, W, H, 14, "#6c4dff"),
      words(c, "Patients", W / 2, H * 0.55, H * 0.72, "#ffffff", { align: "center" })
    ),
  ).mesh;
  head.position.set(0, 4.34, 0.1);
  card.add(head);
  card.position.set(2.7, 0.35, -2);
  card.rotation.set(-0.2, -0.24, 0);
  card.scale.setScalar(1.08);
  card.userData.act = () => act();
  stage.add(card, 0.1);

  // the closed app: a screen behind a padlock
  const app = new THREE.Group();
  app.add(box(3.7, 2.9, 0.26, mat("#ffffff", 0.35), 0, 0, 0, 0.16));
  const scr = print(
    3.5,
    2.7,
    (c, W, H) => {
      round(c, 0, 0, W, H, 16, "#e9e4ff");
      round(c, 0, 0, W, 54, 12, "#6c4dff");
      words(c, "Web app", 22, 30, 32, "#fff", { body: true });
      for (let i = 0; i < 3; i++) round(c, 24, 80 + i * 74, W - 48, 50, 10, "#cfc4ff");
    },
    110,
  ).mesh;
  scr.position.set(0, 1.45, 0.14);
  app.add(scr);
  const lock = new THREE.Group();
  const shackle = mesh(
    keep(new THREE.TorusGeometry(0.46, 0.13, 14, 30, Math.PI)),
    mat("#d5d9e6", 0.2, 0.9),
    0,
    1.05,
    0,
  );
  lock.add(box(1.35, 1.1, 0.42, mat("#ffc21f", 0.3, 0.2), 0, 0, 0, 0.14), shackle);
  lock.position.set(0, 0.7, 0.4);
  app.add(lock);
  app.position.set(-5.4, 0, -1.6);
  app.rotation.y = 0.3;
  stage.add(app, 0.25);

  // the wrapper: a pill box that takes scrambled requests and returns calls
  const wrapper = new THREE.Group();
  wrapper.add(
    box(3.1, 1.5, 1.5, mat("#6c4dff", 0.25), 0, 0, 0, 0.28),
    box(2.3, 0.08, 0.5, mat("#2a1a7a", 0.6), 0, 1.47, 0, 0.03),
  );
  const wn = print(
    2.9,
    1.1,
    (c, W, H) =>
      words(c, "API wrapper", W / 2, H * 0.52, H * 0.34, "#fff", { align: "center", max: W * 0.92 }),
    130,
  ).mesh;
  wn.position.set(0, 0.75, 0.76);
  wrapper.add(wn);
  wrapper.position.set(-3.7, 0, 2.3);
  wrapper.userData.act = () => act();
  stage.add(wrapper, 0.4);

  // appointments
  const SLOTS = 5,
    cal = new THREE.Group();
  cal.add(box(7.4, 0.3, 1.75, mat("#ffffff", 0.45), 0, 0, 0, 0.12));
  for (let i = 0; i < SLOTS; i++)
    cal.add(box(1.22, 0.06, 1.2, mat("#e2dbff", 0.6), -2.84 + i * 1.42, 0.28, 0, 0.02));
  cal.position.set(3.1, 0, 2.2);
  stage.add(cal, 0.5);
  const calName = tag("Appointments", { size: 0.44 });
  calName.position.set(3.1, 0, 4.1);
  stage.add(calName, 0.6);

  const chip = (label: string, bg: string, fg: string) => {
    const g = tag(label, { size: 0.5, bg, fg, body: true, deep: 0.2 });
    g.visible = false;
    stage.props.add(g);
    return { g, fly: createFlight(g, 1.6) };
  };
  const raw = ["x7#·9f", "%2a//q", "¿¿:0b"].map((s) => chip(s, INK, "#b9a8ff"));
  const calls = [chip("Create patient", "#ffffff", "#6c4dff"), chip("Schedule", "#ffffff", "#6c4dff")];
  const pills = Array.from({ length: SLOTS }, () => {
    const c = capsule();
    c.visible = false;
    stage.props.add(c);
    return { c, fly: createFlight(c, 2.4) };
  });
  const seq = createSequence();
  let n = 0,
    squash = 0,
    squashV = 0;
  const w = new THREE.Vector3();
  const act = () => {
    if (n >= SLOTS) {
      n = 0;
      pills.forEach((p) => (p.c.visible = false));
      cells.forEach((c) => ((c.c.visible = true), (c.tear.visible = false)));
    }
    const slot = n++,
      cell = cells[slot];
    step(0);
    raw.forEach((r, i) =>
      r.fly.go({ x: -5.2, y: 1 + i * 0.6, z: -1 }, { x: -3.7, y: 1.5, z: 2.2 }, 0.7 + i * 0.22, 1.8, () => {
        r.g.visible = false;
        squashV = 2.2;
        sound.tone(300 + i * 80, { dur: 0.08, type: "square", gain: 0.06 });
      }),
    );
    seq.play([
      [0.7, () => step(1)],
      [
        1.4,
        () => {
          step(2);
          calls[0].fly.go(
            { x: -3.7, y: 1.6, z: 2.3 },
            { x: 2.7 + cell.x * 0.95, y: 1 + cell.y, z: -0.9 },
            0.9,
            1.6,
            () => (calls[0].g.visible = false),
          );
        },
      ],
      [
        2.3,
        () => {
          step(3);
          cell.c.visible = false;
          cell.tear.visible = true;
          card.updateWorldMatrix(true, false);
          w.set(cell.x, cell.y, 0.4).applyMatrix4(card.matrix);
          pills[slot].fly.go(
            w,
            { x: 3.1 - 2.84 + slot * 1.42, y: 0.75, z: 2.2 },
            1,
            2.2,
            () => {
              step(4);
              sound.tone(780, { dur: 0.3 });
            },
            9,
          );
          sound.noise({ dur: 0.06, freq: 2600, gain: 0.35 });
          calls[1].fly.go(
            { x: -3.7, y: 1.6, z: 2.3 },
            { x: 0.6, y: 0.9, z: 3.1 },
            0.9,
            1.2,
            () => (calls[1].g.visible = false),
          );
        },
      ],
      [3.4, () => {}],
    ]);
  };
  return {
    group: stage.group,
    word: stage.word,
    pose: { at: [0.1, 2.5, 0], az: 0.24, el: 0.34, w: 15.6, h: 8.4, phone: { w: 15, h: 9, at: [0, 2.6, 0] } },
    unfold: stage.unfold,
    act,
    update(dt, t) {
      seq.update(dt);
      for (const f of [...raw, ...calls, ...pills]) f.fly.update(dt);
      squashV += (-170 * squash - 10 * squashV) * dt;
      squash += squashV * dt;
      wrapper.scale.set(1 + squash * 0.4, 1 - squash, 1 + squash * 0.4);
      cells.forEach((c, i) => (c.c.rotation.x = Math.sin(t * 1.4 + i) * 0.5));
      lock.rotation.z = Math.sin(t * 1.1) * 0.05;
    },
  };
}
