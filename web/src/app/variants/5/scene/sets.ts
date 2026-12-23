import * as THREE from "three";
import { clamp, damp, lerp, smooth } from "../../_shared/kit";
import type { ProjectId } from "../../_shared/content";
import { C, Kit, motif, put, sign, tex } from "./build";
import { bellhop } from "./front";
import type { Ctx } from "./types";

/* The five rooms behind the project doors, at life size. The doorway is z = 0 and the room runs away from the
   visitor (negative z) for three metres, up to a pair of backdrops that part when the camera walks on. */
export const W2 = 1.95,
  BACK = -2.95,
  TALL = 3.5;
export type Set = {
  model: THREE.Group;
  anim: (dt: number, t: number) => void;
  back: THREE.Group;
  half: [THREE.Group, THREE.Group];
  /** What a spin does when it is not just turning the model. */ turn?: (a: number) => void;
};
/** Colour and strength of the lamp in the room, of the daylight around it, and where the lamp hangs. */
export const MOOD: Record<
  ProjectId,
  { lamp: string; power: number; hemi: number; tint: string; sun: number }
> = {
  fieldops: { lamp: "#ffd9a0", power: 9, hemi: 1.75, tint: "#fff1df", sun: 1.3 },
  ehr: { lamp: "#f2fbff", power: 5.2, hemi: 2.05, tint: "#f3fbff", sun: 1.2 },
  ecommerce: { lamp: "#ffb45e", power: 17, hemi: 1.5, tint: "#ffe2bd", sun: 1.35 },
  ticketing: { lamp: "#ffcf85", power: 17, hemi: 0.95, tint: "#d9c6f2", sun: 0.62 },
  copytrading: { lamp: "#ff9d6e", power: 16, hemi: 0.85, tint: "#e3c2f0", sun: 0.62 },
};
const lamb = () => new THREE.MeshLambertMaterial();
const O = new THREE.Object3D();
const folds = (a: string, b: string, trim: string) =>
  tex(512, 512, (g) => {
    for (let i = 0; i < 8; i++) {
      const q = g.createLinearGradient(i * 64, 0, i * 64 + 64, 0);
      q.addColorStop(0, b);
      q.addColorStop(0.45, a);
      q.addColorStop(1, b);
      g.fillStyle = q;
      g.fillRect(i * 64, 0, 64, 512);
    }
    g.fillStyle = trim;
    g.fillRect(0, 470, 512, 14);
    g.fillRect(0, 494, 512, 5);
  });

export function stage(id: ProjectId, c: Ctx): Set {
  const model = new THREE.Group(),
    back = new THREE.Group(),
    half: [THREE.Group, THREE.Group] = [new THREE.Group(), new THREE.Group()];
  const k = new Kit(); // fixed furniture
  const wings = (f: (q: Kit, s: 1 | -1, i: number) => void) =>
    ([-1, 1] as const).forEach((s, i) => {
      const q = new Kit();
      f(q, s, i);
      half[i].add(q.bake(c.m));
      half[i].position.z = BACK;
    });
  const pic = (map: THREE.Texture, w: number, h: number) =>
    new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map }));
  const done = (anim: Set["anim"], turn?: Set["turn"]): Set => {
    back.add(k.bake(c.m));
    return { model, anim, back, half, turn };
  };

  if (id === "fieldops") {
    /* A distributor's back office: the old terminal on its desk, wired to a phone, with the van loading in front. */
    wings((q, s) => {
      // warehouse racking on rails
      const x = s * 0.98;
      q.box("#7b5a44", 1.95, TALL, 0.04, x, TALL / 2, -0.32);
      for (const u of [-0.94, 0, 0.94]) q.box(C.wood, 0.06, TALL, 0.42, x + u, TALL / 2, -0.1);
      for (let r = 0; r < 6; r++) {
        q.box(C.woodL, 1.92, 0.05, 0.42, x, 0.12 + r * 0.6, -0.1);
        for (let i = 0; i < 6; i++) {
          const n = (i * 5 + r * 3 + (s > 0 ? 2 : 0)) % 7;
          if (n === 6) continue;
          const h = 0.24 + (n % 3) * 0.08;
          q.box(
            [C.must, C.cream, C.red, C.blue, C.pink, "#c99a62"][n],
            0.25,
            h,
            0.3,
            x - 0.78 + i * 0.31,
            0.145 + r * 0.6 + h / 2,
            -0.06,
          ).box(C.burg, 0.04, h + 0.004, 0.304, x - 0.78 + i * 0.31, 0.145 + r * 0.6 + h / 2, -0.06);
        }
      }
    });
    k.box(C.wood, 2.5, 0.08, 0.95, 0, 0.74, -1.45)
      .box("#7a3f28", 2.36, 0.68, 0.06, 0, 0.36, -1.02)
      .box("gold", 2.52, 0.025, 0.97, 0, 0.695, -1.45);
    for (const x of [-0.8, 0, 0.8])
      k.box(C.woodL, 0.62, 0.42, 0.03, x, 0.37, -0.985).box("gold", 0.16, 0.03, 0.03, x, 0.46, -0.96);
    for (const x of [-0.78, 0.78])
      k.cyl("gold", 0.012, 0.012, 1.1, x, 3.0, -1.5, 6)
        .add(new THREE.CylinderGeometry(0.07, 0.32, 0.22, 20, 1), C.green, x, 2.42, -1.5)
        .ball("#fff2cc", 0.09, x, 2.32, -1.5);
    for (const [x, col] of [
      [-1.05, C.blueDeep],
      [1.05, C.burg],
    ] as const)
      for (let i = 0; i < 4; i++)
        k.box(i % 2 ? C.cream : col, 0.3, 0.055, 0.4, x + (i % 2) * 0.02, 0.81 + i * 0.056, -1.62);
    // terminal
    const q = new Kit();
    q.box("#e9dcc0", 1.02, 0.8, 0.62, 0, 0.66, -0.12)
      .box("#cdbb98", 0.9, 0.68, 0.06, 0, 0.68, 0.2)
      .box("#d8c7a4", 0.78, 0.13, 0.7, 0, 0.19, -0.1)
      .box("#e9dcc0", 1.16, 0.13, 0.74, 0, 0.065, -0.08)
      .box("#8d7f63", 0.3, 0.02, 0.02, 0.32, 0.075, 0.295)
      .box("#cdbb98", 1, 0.05, 0.28, 0, 0.03, 0.45);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 12; i++)
        q.box((i + r) % 7 ? "#f6ecd6" : C.red, 0.062, 0.03, 0.06, -0.42 + i * 0.076, 0.065, 0.37 + r * 0.078);
    model.add(q.bake(c.m));
    let line = -1;
    const scr = document.createElement("canvas");
    scr.width = 256;
    scr.height = 180;
    const sg = scr.getContext("2d")!,
      st = new THREE.CanvasTexture(scr);
    st.colorSpace = THREE.SRGBColorSpace;
    const rows = ["STOCK.DBF", "ORDERS.DBF", "INVOICE.DBF", "PARTY.DBF"];
    const draw = (n: number) => {
      sg.fillStyle = "#17382f";
      sg.fillRect(0, 0, 256, 180);
      sg.fillStyle = "#2b5a4b";
      sg.fillRect(0, 0, 256, 30);
      sg.fillStyle = "#c9f5cf";
      sg.font = "bold 20px monospace";
      sg.fillText("FOXPRO", 12, 22);
      rows.forEach((r, i) => {
        if (i === n) {
          sg.fillStyle = "#c9f5cf";
          sg.fillRect(6, 42 + i * 32, 244, 29);
          sg.fillStyle = "#17382f";
        } else sg.fillStyle = "#8ddc9f";
        sg.fillText(r, 14, 64 + i * 32);
      });
      st.needsUpdate = true;
    };
    draw(0);
    const face = put(
      new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.54), new THREE.MeshBasicMaterial({ map: st })),
      0,
      0.68,
      0.235,
    );
    model.add(face);
    put(model, -0.28, 0.78, -1.45);
    // phone in a stand, and the cable between them
    const p = new Kit(),
      phone = new THREE.Group();
    p.box(C.ink, 0.42, 0.78, 0.05, 0, 0.42, 0)
      .box("#e4f3dc", 0.37, 0.68, 0.01, 0, 0.42, 0.03)
      .box("#3f8a63", 0.37, 0.09, 0.012, 0, 0.715, 0.032);
    phone.add(p.bake(c.m));
    put(phone, 0.72, 0.78, -1.2, -0.14);
    back.add(phone);
    k.box("gold", 0.5, 0.05, 0.22, 0.72, 0.8, -1.2);
    const chat = [0, 1, 2].map((i) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.1, 0.012),
        new THREE.MeshLambertMaterial({ color: i % 2 ? "#fffaf2" : "#9fd3a4" }),
      );
      phone.add(put(b, i % 2 ? -0.045 : 0.045, 0.58 - i * 0.15, 0.04));
      return b;
    });
    const wire = new THREE.CatmullRomCurve3(
      [
        [0.12, 0.83, -1.1],
        [0.3, 0.8, -0.98],
        [0.45, 0.82, -1.02],
        [0.6, 0.83, -1.12],
      ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    );
    k.add(new THREE.TubeGeometry(wire, 24, 0.014, 6), C.red);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), c.m.bulb);
    back.add(bead);
    // the van
    const v = new Kit(),
      van = new THREE.Group();
    v.box(C.red, 0.86, 0.6, 0.5, -0.1, 0.46, 0)
      .box(C.cream, 0.87, 0.12, 0.51, -0.1, 0.4, 0)
      .box(C.red, 0.3, 0.38, 0.5, 0.46, 0.35, 0)
      .box(C.blue, 0.2, 0.2, 0.51, 0.44, 0.5, 0)
      .box("gold", 0.05, 0.06, 0.52, 0.62, 0.22, 0)
      .box(C.must, 0.34, 0.2, 0.3, -0.22, 0.86, 0)
      .box(C.burg, 0.05, 0.204, 0.304, -0.22, 0.86, 0);
    for (const x of [-0.32, 0.4])
      for (const s of [1, -1])
        v.cyl(C.ink, 0.13, 0.13, 0.08, x, 0.14, s * 0.24, 16, Math.PI / 2).cyl(
          "gold",
          0.05,
          0.05,
          0.09,
          x,
          0.14,
          s * 0.24,
          10,
          Math.PI / 2,
        );
    van.add(v.bake(c.m));
    back.add(van);
    return done((_d, t) => {
      const u = (t * 0.16) % 2,
        go = u < 1;
      van.position.set(lerp(-1.25, 1.2, smooth(go ? u : 2 - u)), Math.abs(Math.sin(t * 9)) * 0.012, -0.66);
      van.rotation.y = go ? 0 : Math.PI;
      const n = Math.floor(t * 0.9) % 4;
      if (n !== line) {
        line = n;
        draw(n);
      }
      const f = (t * 0.9) % 1;
      wire.getPointAt(clamp(f * 1.4), bead.position);
      bead.visible = f < 0.72;
      const m = (t * 0.45) % 1;
      chat.forEach((b, i) =>
        b.scale.setScalar(Math.max(0.001, smooth(clamp((m - i * 0.2) * 9)) * (m > 0.95 ? (1 - m) * 20 : 1))),
      );
      phone.rotation.z = f > 0.7 && f < 0.95 ? Math.sin(t * 60) * 0.025 : 0;
    });
  }

  if (id === "ehr") {
    /* A doctor's room: couch, skeleton, scales, and a wall planner that fills itself in. */
    const cloth = folds("#cfe6ea", "#93bcc7", "#fffaf2");
    wings((q, s) => {
      q.box("gold", 1.95, 0.05, 0.05, s * 0.98, 3.18, 0.02);
      for (let i = 0; i < 9; i++) q.ring("gold", 0.045, 0.01, s * (0.1 + i * 0.22), 3.15, 0.02);
    });
    half.forEach((h, i) => {
      const s = i ? 1 : -1;
      h.add(
        put(
          new THREE.Mesh(
            new THREE.PlaneGeometry(1.95, 3.0),
            new THREE.MeshLambertMaterial({ map: cloth, side: THREE.DoubleSide }),
          ),
          s * 0.975,
          1.6,
          0,
        ),
      );
    });
    // couch, down the left wall
    k.box(C.white, 0.72, 0.14, 1.9, -1.22, 0.72, -1.55)
      .box(C.blueDeep, 0.7, 0.1, 1.86, -1.22, 0.83, -1.55)
      .box(C.white, 0.74, 0.03, 0.9, -1.22, 0.89, -1.15)
      .box(C.white, 0.56, 0.14, 0.36, -1.22, 0.94, -2.26)
      .box(C.red, 0.2, 0.012, 0.06, -1.22, 0.91, -0.95)
      .box(C.red, 0.06, 0.012, 0.2, -1.22, 0.91, -0.95);
    for (const z of [-0.7, -2.4])
      for (const x of [-1.5, -0.94]) k.cyl("gold", 0.025, 0.025, 0.66, x, 0.33, z, 8);
    k.box("gold", 0.6, 0.03, 0.03, -1.22, 0.25, -0.7);
    // skeleton in a bellhop's cap
    const b = new Kit(),
      bones = new THREE.Group(),
      w = "#fff6e2";
    b.cyl("gold", 0.02, 0.02, 2.05, 0, 1.02, -0.12, 8)
      .cyl("gold", 0.2, 0.24, 0.05, 0, 0.03, -0.05, 16)
      .cyl(w, 0.025, 0.03, 0.62, 0, 1.24, 0, 8)
      .ball(w, 0.14, 0, 1.76, 0.02, 14)
      .box(w, 0.15, 0.09, 0.14, 0, 1.63, 0.05)
      .pair(C.ink, 0.045, 0.05, 0.02, 0.05, 1.77, 0.145)
      .box(C.ink, 0.1, 0.012, 0.02, 0, 1.63, 0.12)
      .cyl(C.purple, 0.12, 0.125, 0.11, 0, 1.92, 0)
      .ring("gold", 0.125, 0.012, 0, 1.88, 0, Math.PI / 2);
    for (let i = 0; i < 5; i++)
      b.add(
        new THREE.TorusGeometry(0.17 - Math.abs(i - 1.5) * 0.018, 0.016, 6, 20),
        w,
        0,
        1.46 - i * 0.075,
        0.01,
        Math.PI / 2 + 0.2,
      );
    b.box(w, 0.4, 0.035, 0.05, 0, 1.52, 0)
      .ring(w, 0.12, 0.035, 0, 0.94, 0, Math.PI / 2 - 0.3)
      .pair(w, 0.035, 0.42, 0.035, 0.1, 0.7, 0)
      .pair(w, 0.03, 0.4, 0.03, 0.1, 0.27, 0.01)
      .pair(w, 0.06, 0.03, 0.15, 0.1, 0.06, 0.05);
    bones.add(b.bake(c.m));
    put(bones, 1.02, 0, -1.75, -0.3);
    back.add(bones);
    const arm = [-1, 1].map((s) => {
      const a = new THREE.Group(),
        z = new Kit();
      z.box(w, 0.03, 0.32, 0.03, 0, -0.16, 0)
        .box(w, 0.026, 0.3, 0.026, 0, -0.48, 0.01)
        .ball(w, 0.045, 0, -0.66, 0.01, 8);
      a.add(z.bake(c.m));
      put(a, s * 0.22, 1.5, 0.01);
      bones.add(a);
      return a;
    });
    // planner on wheels, the thing the project actually fills in
    const q = new Kit();
    q.box("gold", 1.66, 1.42, 0.04, 0, 1.28, 0)
      .box("#efe3d0", 1.58, 1.34, 0.06, 0, 1.28, 0)
      .box(C.red, 1.58, 0.24, 0.07, 0, 1.83, 0)
      .pair("gold", 0.05, 0.62, 0.05, 0.74, 0.32, 0)
      .pair("gold", 0.05, 0.05, 0.55, 0.74, 0.1, 0);
    for (const x of [0.74, -0.74]) for (const z of [0.24, -0.24]) q.ball(C.ink, 0.055, x, 0.055, z, 8);
    model.add(q.bake(c.m));
    model.add(
      put(
        new THREE.Mesh(
          new THREE.PlaneGeometry(1.5, 0.21),
          new THREE.MeshBasicMaterial({
            map: sign("Appointments", c.f.lime, {
              w: 720,
              h: 100,
              bg: C.red,
              fg: "#fff4e2",
              size: 74,
              rule: false,
            }),
          }),
        ),
        0,
        1.83,
        0.04,
      ),
    );
    put(model, -0.2, 0, -1.85, 0);
    const n = 28,
      cells = new THREE.InstancedMesh(new THREE.BoxGeometry(0.185, 0.215, 0.03), lamb(), n),
      A = new THREE.Color("#d3c6b4"),
      B = new THREE.Color(C.red),
      done2 = new THREE.Color("#8fc3a0");
    for (let i = 0; i < n; i++) cells.setColorAt(i, A);
    model.add(cells);
    const pop = new Float32Array(n);
    let last = -1;
    return done((dt, t) => {
      const m = Math.floor(t * 3.2) % 42;
      if (m !== last) {
        last = m;
        for (let i = 0; i < n; i++) {
          const r = (i * 11) % n,
            on = r < m && m < 38;
          if (r === m - 1) pop[i] = 1;
          cells.setColorAt(i, on ? (r % 4 === 1 ? done2 : B) : A);
        }
        cells.instanceColor!.needsUpdate = true;
      }
      for (let i = 0; i < n; i++) {
        pop[i] = damp(pop[i], 0, 5, dt);
        O.position.set(-0.645 + (i % 7) * 0.215, 1.55 - Math.floor(i / 7) * 0.255, 0.045 + pop[i] * 0.1);
        O.rotation.set(0, 0, pop[i] * 0.4);
        O.scale.setScalar(1 + pop[i] * 0.25);
        O.updateMatrix();
        cells.setMatrixAt(i, O.matrix);
      }
      O.scale.setScalar(1);
      O.rotation.set(0, 0, 0);
      cells.instanceMatrix.needsUpdate = true;
      const wave = Math.max(0, Math.sin(t * 0.7));
      arm[1].rotation.z = 0.12 + wave * 2.35 + Math.sin(t * 9) * 0.2 * wave;
      arm[0].rotation.z = -0.1 - Math.sin(t * 1.3) * 0.04;
      bones.rotation.z = Math.sin(t * 1.3) * 0.015;
    });
  }

  if (id === "ecommerce") {
    /* A toy shop the second the sale opens. */
    const toys = (q: Kit, x: number, y: number, z: number, n: number) => {
      const a = [C.red, C.blueDeep, C.must, C.purple, C.green][n % 5],
        b = [C.cream, C.pink, C.blue][n % 3];
      if (n % 6 === 0) {
        q.ball("#b9774a", 0.13, x, y + 0.13, z, 10)
          .ball("#b9774a", 0.1, x, y + 0.33, z + 0.01, 10)
          .ball("#e2b48a", 0.045, x, y + 0.31, z + 0.09, 8)
          .ball("#b9774a", 0.04, x + 0.075, y + 0.41, z, 6)
          .ball("#b9774a", 0.04, x - 0.075, y + 0.41, z, 6)
          .box(C.red, 0.12, 0.035, 0.05, x, y + 0.235, z + 0.09);
      } else if (n % 6 === 1)
        q.box(a, 0.17, 0.17, 0.17, x - 0.09, y + 0.085, z)
          .box(b, 0.17, 0.17, 0.17, x + 0.1, y + 0.085, z)
          .box(C.must, 0.17, 0.17, 0.17, x, y + 0.257, z, 0.12);
      else if (n % 6 === 2)
        q.cyl(C.white, 0.075, 0.09, 0.28, x, y + 0.19, z, 12)
          .add(new THREE.ConeGeometry(0.08, 0.16, 12), C.red, x, y + 0.41, z)
          .box(a, 0.28, 0.1, 0.03, x, y + 0.08, z)
          .ball(C.blue, 0.035, x, y + 0.24, z + 0.075, 8);
      else if (n % 6 === 3)
        q.ball(a, 0.16, x, y + 0.16, z, 14).ring(C.cream, 0.161, 0.014, x, y + 0.16, z, Math.PI / 2);
      else if (n % 6 === 4)
        q.box(a, 0.34, 0.13, 0.17, x, y + 0.13, z)
          .box(b, 0.15, 0.11, 0.16, x - 0.05, y + 0.25, z)
          .cyl(C.ink, 0.055, 0.055, 0.19, x - 0.1, y + 0.055, z, 10, Math.PI / 2)
          .cyl(C.ink, 0.055, 0.055, 0.19, x + 0.1, y + 0.055, z, 10, Math.PI / 2);
      else
        q.cyl(a, 0.13, 0.13, 0.2, x, y + 0.1, z, 16)
          .cyl(b, 0.137, 0.137, 0.03, x, y + 0.19, z, 16)
          .cyl(b, 0.137, 0.137, 0.03, x, y + 0.02, z, 16)
          .box(C.woodL, 0.02, 0.26, 0.02, x + 0.04, y + 0.27, z, 0.5);
    };
    wings((q, s) => {
      const x = s * 0.98;
      q.box("#fbe3c0", 1.95, TALL, 0.04, x, TALL / 2, -0.3);
      for (const u of [-0.95, 0.95]) q.box(C.red, 0.07, TALL, 0.4, x + u, TALL / 2, -0.1);
      for (let r = 0; r < 5; r++) {
        q.box(C.red, 1.92, 0.05, 0.4, x, 0.5 + r * 0.56, -0.1).box(
          "gold",
          1.92,
          0.02,
          0.02,
          x,
          0.5 + r * 0.56,
          0.105,
        );
        for (let i = 0; i < 4; i++)
          toys(q, x - 0.69 + i * 0.46, 0.525 + r * 0.56, -0.08, i * 4 + r * 7 + (s > 0 ? 3 : 0));
      }
    });
    for (const s of [1, -1]) {
      k.box(C.wood, 0.5, 0.8, 1.5, s * 1.65, 0.4, -1.5).box(C.cream, 0.54, 0.05, 1.54, s * 1.65, 0.82, -1.5);
      toys(k, s * 1.6, 0.845, -1.0, s > 0 ? 0 : 2);
      toys(k, s * 1.62, 0.845, -1.55, s > 0 ? 3 : 1);
      toys(k, s * 1.62, 0.845, -2.1, 4 + s);
    }
    for (let i = 0; i < 13; i++)
      k.add(
        new THREE.ConeGeometry(0.11, 0.2, 3),
        [C.red, C.cream, C.blueDeep][i % 3],
        -1.8 + i * 0.3,
        2.86 - Math.sin((i / 12) * Math.PI) * 0.16,
        -1.1,
        Math.PI,
        0,
        0,
      );
    // conveyor
    k.box(C.ink, 3.6, 0.08, 0.5, 0, 0.62, -0.95)
      .box("gold", 3.6, 0.06, 0.05, 0, 0.66, -0.69)
      .box("gold", 3.6, 0.06, 0.05, 0, 0.66, -1.21)
      .box(C.burg, 3.6, 0.36, 0.42, 0, 0.4, -0.95);
    for (let i = 0; i < 10; i++)
      k.cyl("gold", 0.1, 0.1, 0.02, -1.6 + i * 0.355, 0.42, -0.73, 16, Math.PI / 2);
    // the till that does the work, two arms stamping parcels as they pass
    const q = new Kit();
    q.box(C.red, 0.92, 0.5, 0.5, 0, 0.25, 0)
      .box(C.burg, 1, 0.07, 0.58, 0, 0.03, 0)
      .box("gold", 0.8, 0.05, 0.52, 0, 0.52, 0)
      .box(C.red, 0.76, 0.42, 0.34, 0, 0.74, -0.06)
      .box("gold", 0.86, 0.06, 0.4, 0, 0.97, -0.06)
      .box(C.white, 0.62, 0.28, 0.02, 0, 0.75, 0.12);
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 6; i++)
        q.cyl(
          i === 5 ? C.must : C.cream,
          0.042,
          0.042,
          0.05,
          -0.3 + i * 0.12,
          0.4 - r * 0.125,
          0.265,
          12,
          Math.PI / 2,
        );
    model.add(q.bake(c.m));
    model.add(
      put(
        new THREE.Mesh(
          new THREE.PlaneGeometry(0.56, 0.23),
          new THREE.MeshBasicMaterial({
            map: sign("Sale", c.f.lime, { w: 320, h: 130, bg: "#ffe9a9", fg: C.red, size: 104, rule: false }),
          }),
        ),
        0,
        0.75,
        0.135,
      ),
    );
    k.box(C.cream, 1.4, 0.8, 0.6, 0, 0.4, -1.75).box("gold", 1.46, 0.04, 0.66, 0, 0.8, -1.75);
    put(model, 0, 0.82, -1.72);
    const crank = new THREE.Group(),
      z = new Kit();
    z.cyl("gold", 0.025, 0.025, 0.34, 0, 0.17, 0, 8).ball(C.burg, 0.06, 0, 0.36, 0, 10);
    crank.add(z.bake(c.m));
    model.add(put(crank, 0.52, 0.42, 0));
    const n = 8,
      bx = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), lamb(), n),
      rb = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.306, 0.306), lamb(), n);
    for (let i = 0; i < n; i++) {
      bx.setColorAt(i, new THREE.Color([C.must, C.cream, C.blue, C.pink][i % 4]));
      rb.setColorAt(i, new THREE.Color([C.burg, C.red, C.purple, C.burg][i % 4]));
    }
    bx.frustumCulled = rb.frustumCulled = false;
    bx.castShadow = true;
    back.add(bx, rb);
    return done((_d, t) => {
      for (let i = 0; i < n; i++) {
        const u = (t * 0.3 + i / n) % 1,
          x = lerp(-1.75, 1.75, u),
          h = Math.max(0, 0.2 - u) * 5,
          hop = Math.max(0, 1 - Math.abs(x) / 0.2);
        O.position.set(x, 0.82 + h * h * 1.4 + hop * 0.14, -0.95);
        O.rotation.set(0, 0, h > 0 ? h * 0.5 : hop * 0.12);
        O.updateMatrix();
        bx.setMatrixAt(i, O.matrix);
        rb.setMatrixAt(i, O.matrix);
      }
      O.rotation.set(0, 0, 0);
      bx.instanceMatrix.needsUpdate = rb.instanceMatrix.needsUpdate = true;
      crank.rotation.x = Math.sin(t * 0.3 * n * Math.PI * 2) * 0.55 - 0.2;
    });
  }

  if (id === "ticketing") {
    /* A small theatre seen from its stage: fifty numbered seats, one conductor. */
    const velvet = folds("#b83246", "#6a1022", "#d9a441");
    wings(() => {});
    half.forEach((h, i) => h.add(put(pic(velvet, 1.95, 3.2), (i ? 1 : -1) * 0.975, 1.78, 0)));
    k.box("gold", 3.9, 0.07, 0.1, 0, 3.36, BACK + 0.05);
    for (let i = 0; i < 13; i++)
      k.add(
        new THREE.CylinderGeometry(0.15, 0.15, 0.1, 14, 1, false, 0, Math.PI),
        i % 2 ? C.red : C.must,
        -1.8 + i * 0.3,
        3.3,
        BACK + 0.14,
        Math.PI / 2,
      );
    const seats: [number, number, number][] = [];
    for (let r = 0; r < 5; r++) {
      const y = 0.12 + r * 0.2,
        z = -0.98 - r * 0.42;
      k.box(r % 2 ? "#4b2c58" : C.purple, 3.88, y, 0.44, 0, y / 2, z).box(
        "gold",
        3.88,
        0.018,
        0.02,
        0,
        y - 0.01,
        z + 0.225,
      );
      for (let i = 0; i < 10; i++) seats.push([(i - 4.5) * 0.345, y, z]);
    }
    const q = new Kit();
    q.box("#fff", 0.27, 0.36, 0.06, 0, 0.4, -0.1)
      .cyl("#fff", 0.135, 0.135, 0.06, 0, 0.58, -0.1, 16, Math.PI / 2)
      .box("#fff", 0.25, 0.07, 0.24, 0, 0.23, 0.04)
      .pair("#c98f35", 0.03, 0.05, 0.24, 0.15, 0.33, 0.03)
      .pair("#6e1423", 0.03, 0.22, 0.05, 0.12, 0.1, 0.02);
    const seatG = (q.bake(c.m).children[0] as THREE.Mesh).geometry;
    const inst = new THREE.InstancedMesh(seatG, c.m.flat, 50),
      off = new THREE.Color("#8d3350"),
      on = new THREE.Color("#ffd15c"),
      mix = new THREE.Color();
    inst.frustumCulled = false;
    inst.castShadow = true;
    for (let i = 0; i < 50; i++) inst.setColorAt(i, off);
    model.add(inst);
    // the numbers share one drawing
    const atlas = tex(1024, 512, (g) => {
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let i = 0; i < 50; i++) {
        const x = (i % 10) * 102.4 + 51,
          y = Math.floor(i / 10) * 102.4 + 51;
        g.fillStyle = "#fff4e2";
        g.beginPath();
        g.arc(x, y, 46, 0, 7);
        g.fill();
        g.fillStyle = C.burg;
        g.font = `58px ${c.f.lime}`;
        g.fillText(String(i + 1), x, y + 5);
      }
    });
    {
      // one geometry, fifty badges: positions are rewritten with the seats
      const map = atlas,
        pos = new Float32Array(600),
        uvs = new Float32Array(400),
        idx: number[] = [];
      for (let i = 0; i < 50; i++) {
        for (let j = 0; j < 4; j++) {
          uvs[i * 8 + j * 2] = ((i % 10) + (j % 2)) / 10;
          uvs[i * 8 + j * 2 + 1] = 1 - (Math.floor(i / 10) + (j < 2 ? 0 : 1)) * 0.2;
        }
        const b = i * 4;
        idx.push(b, b + 2, b + 1, b + 2, b + 3, b + 1);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
      g.setIndex(idx);
      const badges = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({ map, transparent: true, side: THREE.DoubleSide }),
      );
      badges.frustumCulled = false;
      model.add(badges);
      // the conductor
      k.box(C.wood, 0.5, 0.07, 0.3, 0, 0.86, -0.5)
        .box("#7a3f28", 0.42, 0.84, 0.24, 0, 0.42, -0.5)
        .box("gold", 0.26, 0.26, 0.02, 0, 0.52, -0.37);
      const lever = new THREE.Group(),
        lk = new Kit();
      lk.cyl("gold", 0.02, 0.02, 0.34, 0, 0.17, 0, 8).ball(C.red, 0.065, 0, 0.36, 0, 12);
      lever.add(lk.bake(c.m));
      put(lever, 0, 0.88, -0.5);
      back.add(lever);
      let spin = 0;
      const lit = new Float32Array(50),
        v = new THREE.Vector3();
      return done(
        (dt, t) => {
          const beat = (t * 0.5) % 1,
            wave = beat * 15;
          lever.rotation.z = Math.sin(clamp(beat * 6) * Math.PI) * 0.7;
          for (let i = 0; i < 50; i++) {
            const [x, y, z] = seats[i],
              r = Math.floor(i / 10),
              w = Math.abs((i % 10) - 4.5) + r * 1.4,
              near = Math.max(0, 1 - Math.abs(wave - w - 1) / 1.3);
            lit[i] = Math.max(damp(lit[i], 0.12, 1.1, dt), near);
            O.position.set(x, y + near * 0.09, z);
            O.rotation.set(
              -near * 0.12,
              clamp(spin * 1.3 - w * 0.12 * Math.sign(spin), -99, 99) * (Math.abs(spin) > 0.02 ? 1 : 0),
              0,
            );
            O.updateMatrix();
            inst.setMatrixAt(i, O.matrix);
            inst.setColorAt(i, mix.lerpColors(off, on, lit[i]));
            for (let j = 0; j < 4; j++) {
              v.set(j % 2 ? 0.1 : -0.1, 0.49 + (j < 2 ? 0.1 : -0.1), -0.062).applyMatrix4(O.matrix);
              v.toArray(pos, (i * 4 + j) * 3);
            }
          }
          O.rotation.set(0, 0, 0);
          inst.instanceMatrix.needsUpdate =
            inst.instanceColor!.needsUpdate =
            g.attributes.position.needsUpdate =
              true;
        },
        (a) => {
          spin = a;
        },
      );
    }
  }

  /* Copy trading: a mirrored bar. What the left side does, the right side repeats one beat later. */
  wings((q, s) => {
    const x = s * 0.98;
    q.box("#4a1a2c", 1.95, TALL, 0.04, x, TALL / 2, -0.24)
      .box(C.blue, 1.62, 1.1, 0.02, x, 2.35, -0.2)
      .box("gold", 1.7, 0.05, 0.05, x, 2.92, -0.18)
      .box("gold", 1.7, 0.05, 0.05, x, 1.8, -0.18);
    for (const u of [-0.95, 0.95]) q.box(C.wood, 0.09, TALL, 0.3, x + u, TALL / 2, -0.1);
    for (let r = 0; r < 3; r++) {
      const y = 1.24 + r * 0.56;
      q.box(C.woodL, 1.9, 0.04, 0.28, x, y, -0.08);
      for (let i = 0; i < 7; i++) {
        const u = x + s * (-0.72 + i * 0.24),
          h = 0.2 + ((i * 3 + r) % 3) * 0.05,
          col = [C.red, C.green, C.must, C.blueDeep, C.pink, C.purple, C.cream][(i + r * 2) % 7];
        q.cyl(col, 0.052, 0.056, h, u, y + 0.02 + h / 2, -0.06, 10)
          .cyl(col, 0.018, 0.04, 0.1, u, y + 0.07 + h, -0.06, 10)
          .cyl("gold", 0.022, 0.022, 0.03, u, y + 0.13 + h, -0.06, 8);
      }
    }
  });
  k.box(C.blueDeep, 3.0, 0.98, 0.5, 0, 0.49, -1.35)
    .box(C.wood, 3.2, 0.08, 0.72, 0, 1.0, -1.3)
    .box("gold", 3.22, 0.025, 0.74, 0, 0.95, -1.3)
    .box("gold", 3.0, 0.04, 0.04, 0, 0.2, -0.98);
  for (let i = -3; i <= 3; i++)
    k.box("#7fb0bf", 0.36, 0.56, 0.03, i * 0.43, 0.55, -1.09).ring(
      "gold",
      0.11,
      0.014,
      i * 0.43,
      0.55,
      -1.07,
    );
  for (const s of [1, -1])
    k.cyl("gold", 0.01, 0.01, 0.8, s * 0.62, 3.2, -1.3, 6)
      .add(new THREE.SphereGeometry(0.17, 18, 12, 0, 6.3, 0, 1.6), C.red, s * 0.62, 2.72, -1.3)
      .ball("#ffe7b0", 0.085, s * 0.62, 2.7, -1.3)
      .cyl(C.wood, 0.17, 0.17, 0.06, s * 0.95, 0.66, -0.5, 18)
      .cyl("gold", 0.025, 0.025, 0.62, s * 0.95, 0.32, -0.5, 8)
      .cyl("gold", 0.16, 0.18, 0.03, s * 0.95, 0.02, -0.5, 18);
  k.box("gold", 0.02, 0.62, 0.02, 0, 1.33, -1.02); // the line where one side ends and its copy begins
  const men = [-1, 1].map((s) => {
    const b = bellhop(c);
    put(b.g, s * 0.82, 0.1, -2.05);
    back.add(b.g);
    const a = new THREE.Group(),
      q = new Kit();
    q.box(C.purple, 0.1, 0.4, 0.11, 0, 0.2, 0)
      .box(C.white, 0.11, 0.1, 0.11, 0, 0.42, 0)
      .cyl("#ffd15c", 0.075, 0.03, 0.12, 0, 0.62, 0.02, 14)
      .cyl(C.white, 0.012, 0.012, 0.12, 0, 0.52, 0.02, 8);
    a.add(q.bake(c.m));
    put(a, -s * 0.3, 1.18, 0.08);
    b.g.add(a);
    return { b, a };
  });
  // coins: a big one on each side, and a row that hops
  const rim = new THREE.CylinderGeometry(0.26, 0.26, 0.05, 36),
    disc = new THREE.CircleGeometry(0.215, 32),
    fm = new THREE.MeshLambertMaterial({
      map: tex(256, 256, (g) => {
        g.fillStyle = "#f3c557";
        g.fillRect(0, 0, 256, 256);
        motif(g, 128, 134, 84, "#9a5f1c");
      }),
    });
  const coin = [-1, 1].map((s) => {
    const g = new THREE.Group(),
      r = new THREE.Mesh(rim, c.m.gold);
    r.rotation.x = Math.PI / 2;
    r.castShadow = true;
    g.add(
      r,
      put(new THREE.Mesh(disc, fm), 0, 0, 0.027),
      put(new THREE.Mesh(disc, fm), 0, 0, -0.027, Math.PI),
    );
    put(g, s * 0.36, 1.33, -1.08);
    model.add(g);
    return g;
  });
  const small = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.105, 0.105, 0.045, 22), c.m.gold, 40);
  small.castShadow = true;
  small.frustumCulled = false;
  model.add(small);
  let sp = 0;
  return done(
    (dt, t) => {
      const T = t * 0.8;
      [0, 1].forEach((i) => {
        const s = i ? 1 : -1,
          u = T - i * 0.5,
          f = u % 1,
          up = Math.sin(clamp(f * 2) * Math.PI);
        coin[i].position.y = 1.31 + up * 0.34;
        coin[i].rotation.y = -s * (smooth(clamp(f * 2)) * Math.PI * 2 + sp * (i ? -1 : 1));
        men[i].a.rotation.z = s * (0.22 + up * 0.3);
        men[i].a.position.y = 1.18 + up * 0.12;
        men[i].b.head.rotation.z = s * up * 0.12;
      });
      for (let i = 0; i < 40; i++) {
        const r = i < 20 ? 0 : 1,
          s = r ? 1 : -1,
          q = i % 20,
          col = q < 4 ? 0 : q < 9 ? 1 : q < 15 ? 2 : 3,
          n = q - [0, 4, 9, 15][col],
          u = T - r * 0.5,
          beat = Math.floor(u) % 4 === col,
          f = beat ? Math.max(0, Math.sin(clamp((u % 1) * 1.8 - n * 0.06) * Math.PI)) : 0;
        O.position.set(s * (0.76 + col * 0.25), 1.065 + n * (0.047 + f * 0.05) + f * 0.05, -1.08);
        O.rotation.set(0, 0, 0);
        O.updateMatrix();
        small.setMatrixAt(i, O.matrix);
      }
      small.instanceMatrix.needsUpdate = true;
      void dt;
    },
    (a) => {
      sp = a;
    },
  );
}
