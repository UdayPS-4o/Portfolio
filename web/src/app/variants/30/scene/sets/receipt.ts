/* Contact: the machine prints a receipt with every way to reach me and the time in Indore right now.
   Beside it stand a letter, a phone and the résumé: pressing one opens it. */
import * as THREE from "three";
import { PERSON, PROJECTS, ROLES } from "../../../_shared/content";
import { damp, smooth } from "../../../_shared/kit";
import { INK } from "../kit";
import type { Machine } from "../machine";
import type { Ctx, StageSet } from "../types";

const W = 2.75,
  LEN = 6.9,
  SEG = 60;

/** What a pressed object opens. */
export type LinkKind = "email" | "phone" | "resume";

export function indoreTime(seconds = true) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: PERSON.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    ...(seconds ? { second: "2-digit" } : {}),
  }).format(new Date());
}

export function createReceipt(
  { kit, sound, step }: Ctx,
  machine: Machine,
  open: (kind: LinkKind) => void,
): StageSet {
  const { words, texture, keep, mat, box, mesh, print, tag, round } = kit;
  const group = new THREE.Group();
  const PXW = 640,
    PXH = Math.round((PXW * LEN) / W);
  const paint = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = "#f7f2e6";
    c.fillRect(0, 0, w, h);
    const mid = w / 2,
      dash = (y: number) => {
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.setLineDash([14, 10]);
        c.beginPath();
        c.moveTo(36, y);
        c.lineTo(w - 36, y);
        c.stroke();
        c.setLineDash([]);
      };
    let y = 90;
    words(c, "CONTACT", mid, y, 104, "#e2301f", { align: "center", max: w - 80 });
    y += 100;
    words(c, "Uday Pratap Singh Parihar", mid, y, 44, INK, { align: "center", body: true, max: w - 70 });
    y += 58;
    dash(y);
    y += 62;
    for (const [k, v] of [
      ["Email", PERSON.email],
      ["Phone", PERSON.phone],
      ["GitHub", PERSON.githubLabel.split("/")[1]],
      ["LinkedIn", "in/uday-ps"],
    ]) {
      words(c, k, 40, y, 40, "#6b5f55", { body: true });
      words(c, v, w - 40, y, 54, INK, { align: "right", body: true, max: w - 230 });
      y += 88;
    }
    dash(y - 14);
    y += 68;
    words(c, "Indore", 40, y, 54, INK, { body: true });
    words(c, indoreTime(false), w - 40, y, 128, INK, { align: "right", body: true });
    y += 88;
    dash(y);
    y += 62;
    [...ROLES.map((r) => r.company), ...PROJECTS.map((p) => p.short)].forEach((name, i, all) => {
      words(c, name, i % 2 ? w / 2 + 14 : 40, y, 46, INK, { body: true, max: w / 2 - 50 });
      if (i % 2 || i === all.length - 1) y += 64;
    });
    dash(y);
    y += 70;
    words(c, "Open to remote", mid, y, 60, "#e2301f", { align: "center" });
    words(c, "contract or full-time", mid, y + 74, 50, INK, { align: "center", body: true });
  };
  const tex = texture(PXW, PXH, paint);
  const geo = keep(new THREE.PlaneGeometry(W, LEN, 1, SEG));
  const paper = new THREE.Mesh(
    geo,
    keep(new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.7, side: THREE.DoubleSide })),
  );
  paper.castShadow = paper.receiveShadow = true;
  paper.frustumCulled = false;
  paper.position.set(machine.px, 0, 0);
  paper.userData.act = () => act();
  group.add(paper);

  // the letter, the phone and the résumé, leaning back a little so their faces read from above
  const lean = (name: string, kind: LinkKind, x: number, z: number, turn: number) => {
    const g = new THREE.Group(),
      body = new THREE.Group(),
      label = tag(name, { size: 0.35, bg: INK, fg: "#fff" });
    body.rotation.set(-0.38, turn, 0);
    label.position.set(0, 0, 0.62);
    g.add(body, label);
    g.position.set(machine.px + x, 0, z);
    g.userData.act = () => {
      hops.set(g, 5.5);
      sound.tone(620, { dur: 0.15 });
      open(kind);
    };
    group.add(g);
    return { g, body, y: 0 };
  };
  const hops = new Map<THREE.Object3D, number>();
  const letter = lean("Email", "email", -2.95, 3.6, 0.06),
    phone = lean("Phone", "phone", -7.4, 3.6, 0.16),
    cv = lean("Résumé", "resume", -5.25, 4.1, 0.1);
  const flap = new THREE.Shape([
    new THREE.Vector2(-1.18, 0),
    new THREE.Vector2(0, -0.98),
    new THREE.Vector2(1.18, 0),
  ]);
  letter.body.add(
    box(2.5, 1.65, 0.2, mat("#fff6e2", 0.55), 0, 0, 0, 0.07),
    mesh(
      keep(
        new THREE.ExtrudeGeometry(flap, {
          depth: 0.05,
          bevelEnabled: true,
          bevelSize: 0.05,
          bevelThickness: 0.03,
          bevelSegments: 2,
        }),
      ),
      mat("#ffd23e", 0.45),
      0,
      1.55,
      0.12,
    ),
    box(0.46, 0.46, 0.12, mat("#e8301f", 0.3), 0, 0.42, 0.18, 0.1),
  );
  const callFace = print(
    1.12,
    2.1,
    (c, w, h) => {
      round(c, 0, 0, w, h, 16, "#19b981");
      round(c, w * 0.12, h * 0.68, w * 0.76, h * 0.2, 14, "#ffffff");
      words(c, "Call", w / 2, h * 0.785, h * 0.12, INK, { align: "center" });
      words(c, "Uday", w / 2, h * 0.24, h * 0.13, "#ffffff", { align: "center" });
      words(c, "Indore", w / 2, h * 0.38, h * 0.09, "#ffffff", { align: "center", body: true });
    },
    130,
    false,
  ).mesh;
  callFace.position.set(0, 1.2, 0.125);
  phone.body.add(box(1.32, 2.4, 0.22, mat(INK, 0.25, 0.3), 0, 0, 0, 0.14), callFace);
  const cvFace = print(
    1.7,
    2.2,
    (c, w, h) => {
      c.fillStyle = "#2b4bff";
      c.fillRect(0, 0, w, h * 0.2);
      words(c, "Résumé", w / 2, h * 0.105, h * 0.1, "#ffffff", { align: "center" });
      [0.8, 0.62, 0.74, 0.5, 0.8, 0.66, 0.4].forEach((k, i) =>
        round(c, w * 0.1, h * (0.28 + i * 0.095), w * k, h * 0.04, 4, i % 3 ? "#cdd2e2" : INK),
      );
    },
    130,
  ).mesh;
  cvFace.position.set(0, 1.15, 0.09);
  const under = box(1.8, 2.3, 0.05, mat("#dfe4f4", 0.6), 0.1, -0.02, -0.06, 0.02);
  under.rotation.z = -0.06;
  cv.body.add(box(1.8, 2.3, 0.14, mat("#ffffff", 0.6), 0, 0, 0, 0.03), under, cvFace);

  let out = 0,
    want = 1,
    taken = 0,
    clock = "",
    wave = 0;
  const p = geo.attributes.position;
  const y0 = machine.slotY + 0.16;
  /** The way of the paper: out of the slot, forward and down, then flat on a slope towards the visitor. */
  const at = (s: number, v: { y: number; z: number }) => {
    const bend = 0.9;
    if (s < bend) {
      const a = (s / bend) * 1.12;
      v.z = 0.15 + Math.sin(a) * 0.95;
      v.y = y0 - (1 - Math.cos(a)) * 0.95;
      return;
    }
    const k = s - bend,
      sy = y0 - (1 - Math.cos(1.12)) * 0.95,
      sz = 0.15 + Math.sin(1.12) * 0.95;
    const run = (sy - 0.12) / Math.sin(0.72);
    if (k < run) {
      v.y = sy - k * Math.sin(0.72);
      v.z = sz + k * Math.cos(0.72);
      return;
    }
    v.y = 0.12 + Math.sin((k - run) * 1.6) * 0.05;
    v.z = sz + run * Math.cos(0.72) + (k - run);
  };
  const v = { y: 0, z: 0 };
  const lay = (t: number) => {
    const len = LEN * out;
    for (let i = 0; i <= SEG; i++) {
      // the foot of the print leaves the slot first and travels furthest; the rest still waits inside
      const s = Math.max(0.02, (i / SEG) * LEN - LEN + len);
      at(s, v);
      for (let k = 0; k < 2; k++) {
        const n = i * 2 + k;
        p.setY(n, v.y + taken * (3 + i * 0.05) + Math.sin(i * 0.3 + t * 2) * 0.03 * Math.min(1, wave));
        p.setZ(n, v.z + taken * 5);
      }
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  const act = () => {
    if (taken > 0) return;
    taken = 0.001;
    step(1);
    sound.noise({ dur: 0.25, freq: 3000, gain: 0.3 });
  };
  lay(0);
  return {
    group,
    pose: {
      at: [machine.px - 3, 1.95, 3.2],
      az: 0.14,
      el: 0.5,
      w: 11.4,
      h: 7.9,
      phone: { w: 10.8, h: 7.6, at: [machine.px - 3.1, 2, 3.2] },
    },
    unfold(k) {
      want = k > 0.4 ? 1 : 0;
      group.visible = k > 0.01 || out > 0.02;
    },
    act,
    update(dt, t) {
      for (const o of [letter, phone, cv]) {
        const v = (hops.get(o.g) ?? 0) - 26 * dt;
        o.y = Math.max(0, o.y + v * dt);
        hops.set(o.g, o.y > 0 ? v : 0);
        o.g.position.y = o.y;
      }
      wave = 0.5 + 0.5 * Math.sin(t);
      if (taken > 0) {
        taken += dt * 1.1;
        paper.rotation.z = smooth(taken) * 0.3;
        if (taken > 1) {
          taken = 0;
          out = 0;
          paper.rotation.z = 0;
          step(0);
        }
      }
      out = out < want ? Math.min(want, out + dt * 1.3) : damp(out, want, 5, dt);
      const now = indoreTime(false);
      if (now !== clock) {
        clock = now;
        tex.repaint();
      }
      lay(t);
    },
  };
}
