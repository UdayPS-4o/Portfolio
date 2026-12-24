/* The two chapter openings. EXPERIENCE stands on three steps of paper, PROJECTS is soldered on a circuit board. */
import * as THREE from "three";
import { PROJECTS, ROLES } from "../../_shared/content";
import { clamp } from "../../_shared/kit";
import { C, hump, pop, type Stage, type Workshop } from "../build";

const ROLE_COLOR = { akin: "#ff8fab", tradyon: "#3fc493", delivo: "#ffc02e" } as const;

export function experienceStage(w: Workshop): Stage {
  const word = w.letters("EXPERIENCE", 1.75, 0.62, w.mat(C.cream, 0.45));
  word.position.set(0, 1.5, -1.4);
  const base = w.box(16.4, 1.5, 1.9, w.mat("#c73f22", 0.55), 0.14);
  base.position.set(0, 0.75, -1.4);
  const plates = ROLES.map((r, i) => {
    const g = w.group();
    const b = w.box(5.0, 0.62, 3.0, w.mat(ROLE_COLOR[r.id], 0.45), 0.16);
    b.position.y = 0.31;
    const face = w.print(4.6, 2.6, 0.12, 130, (c, W, H) => {
      c.fillStyle = C.ink;
      c.font = w.type(118, 800);
      c.fillText(r.company, 14, 122);
      c.font = w.type(47, 700);
      c.fillText(r.title.replace("Software Engineer Intern", "Engineer Intern"), 18, 196);
      c.fillText(`${r.start} – ${r.end}`, 18, H - 60);
      c.fillRect(18, H - 34, W - 36, 8);
    });
    face.mesh.rotation.x = -Math.PI / 2;
    face.mesh.position.y = 0.626;
    g.add(b, face.mesh);
    g.position.set((i - 1) * 5.6, 0, 1.75);
    g.userData.goto = r.id;
    return g;
  });
  let over: THREE.Object3D | null = null;
  return {
    group: w.group(word, base, ...plates),
    look: [0, 1.65, 0.2],
    fit: [17.6, 8.3],
    fitPhone: [17.4, 9],
    yaw: -0.2,
    pitch: 0.62,
    beats: [2.2],
    picks: plates,
    hover: (o) => (over = o),
    pose: (s, _t, dt) => {
      word.children.forEach((l, i) => {
        l.position.y = hump(s, i * 0.055, i * 0.055 + 0.32) * 0.85;
        l.rotation.x = -hump(s, i * 0.055, i * 0.055 + 0.32) * 0.35;
      });
      plates.forEach((p, i) => {
        const to = (over === p ? 0.4 : 0) + hump(s, 0.5 + i * 0.13, 0.8 + i * 0.13) * 0.5;
        p.position.y += (to - p.position.y) * Math.min(1, dt * 12);
      });
    },
  };
}

/** traces of a circuit board, drawn once and shared by the board stops */
export function traces(
  c: CanvasRenderingContext2D,
  W: number,
  H: number,
  color: string,
  seed = 1,
  lines = 46,
) {
  let s = seed * 9301;
  const r = () => ((s = (s * 9301 + 49297) % 233280), s / 233280);
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = 5;
  c.lineJoin = "round";
  for (let i = 0; i < lines; i++) {
    let x = Math.round(r() * 40) * (W / 40),
      y = Math.round(r() * 28) * (H / 28);
    const dir = r() < 0.5 ? 1 : -1;
    c.beginPath();
    c.arc(x, y, 9, 0, 7);
    c.fill();
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      const d = 40 + r() * 170;
      if (k % 2) {
        x += d * 0.5 * dir;
        y += d * 0.5;
      } else if (r() < 0.6) x += d * dir;
      else y += d;
      c.lineTo(x, y);
    }
    c.stroke();
    c.beginPath();
    c.arc(x, y, 9, 0, 7);
    c.fill();
  }
}

export function projectsStage(w: Workshop): Stage {
  const board = w.slab(17.4, 8.6, 0.34, 0.5, w.mat("#12805f", 0.42), 0.06);
  const art = w.print(17, 8.2, 0.4, 96, (c, W, H) => {
    traces(c, W, H, "#23a67d", 3, 60);
  });
  art.mesh.position.z = 0.175;
  const gold = w.metal("#ffc44d", 0.24);
  const word = w.letters("PROJECTS", 2.15, 0.5, gold);
  word.position.set(0, 0.6, 0.42);
  word.scale.setScalar(0.93);
  const upright = w.group(board, art.mesh, word);
  // gold fingers along the lower edge
  const fingers = w.many(new THREE.BoxGeometry(0.34, 0.75, 0.05), gold, 26);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 26; i++) fingers.setMatrixAt(i, m.makeTranslation(-7.8 + i * 0.624, -3.85, 0.18));
  upright.add(fingers);
  const names = PROJECTS.map((p, i) => {
    const g = w.group();
    const lid = w.slab(2.95, 1.75, 0.4, 0.2, w.metal("#e6ebf2", 0.32), 0.07);
    const face = w.print(2.7, 1.5, 0.12, 150, (c, W, H) => {
      c.fillStyle = C.ink;
      c.textAlign = "center";
      const two = p.short.split(" ");
      c.font = w.type(two.length > 1 ? 72 : 78, 800);
      if (two.length > 1) two.forEach((t, k) => c.fillText(t, W / 2, H / 2 - 8 + k * 74));
      else c.fillText(p.short, W / 2, H / 2 + 26);
    });
    face.mesh.position.z = 0.21;
    g.add(lid, face.mesh);
    g.position.set((i - 2) * 3.28, -1.85, 0.3);
    g.userData.goto = p.id;
    return g;
  });
  upright.add(...names);
  upright.position.set(0, 4.35, 0);
  upright.rotation.x = -0.16;
  // sparks that run up to the letters
  const spark = w.many(
    new THREE.SphereGeometry(0.09, 10, 8),
    new THREE.MeshBasicMaterial({ color: "#fff3a8" }),
    10,
  );
  spark.castShadow = false;
  upright.add(spark);
  let over: THREE.Object3D | null = null;
  return {
    group: w.group(upright),
    look: [0, 4.2, 0],
    fit: [18.6, 9.6],
    fitPhone: [18, 10],
    yaw: 0.3,
    pitch: 0.1,
    beats: [2.4],
    picks: names,
    hover: (o) => (over = o),
    pose: (s, t, dt, near) => {
      word.children.forEach((l, i) => {
        // the letters land while the camera arrives, and once more on a press
        const by = Math.min(pop(s, i * 0.06, i * 0.06 + 0.4), pop(near, 0.3 + i * 0.05, 0.6 + i * 0.05));
        l.position.z = (1 - by) * 2.4;
        l.scale.setScalar(clamp(by * 2, 0.001, 1));
      });
      names.forEach((g, i) => {
        const to = 0.3 + (over === g ? 0.35 : 0) + hump(s, 0.5 + i * 0.08, 0.75 + i * 0.08) * 0.4;
        g.position.z += (to - g.position.z) * Math.min(1, dt * 12);
      });
      for (let i = 0; i < 10; i++) {
        const u = (t * 0.45 + i * 0.1) % 1;
        spark.setMatrixAt(i, m.makeTranslation((i % 5) * 3.28 - 6.56, -0.9 + u * 1.3, 0.24));
      }
      spark.instanceMatrix.needsUpdate = true;
    },
  };
}
