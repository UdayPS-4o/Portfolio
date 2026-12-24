/* Skills: every part of the phone laid out flat, each one named after a skill. */
import * as THREE from "three";
import { SKILLS } from "../../_shared/content";
import { damp } from "../../_shared/kit";
import { C, hump, type Stage, type Workshop } from "../build";

const GROUP_COLOR = ["#ff5a1f", "#2450e0", "#12936a", "#7a55e0", "#c22a58"];
const CW = 3.05,
  CH = 1.16,
  ROWS = 8;
/* A full rectangle: three columns of seven, and two columns shared by Cloud (nine) and Data (four). */
const SPOT: Record<string, (i: number) => [col: number, row: number]> = {
  frontend: (i) => [0, 0.55 + i * (7.45 / 6)],
  backend: (i) => [1, 0.55 + i * (7.45 / 6)],
  ai: (i) => [2, 0.55 + i * (7.45 / 6)],
  cloud: (i) => [3 + (i % 2), 0.55 + Math.floor(i / 2)],
  data: (i) => [3 + (i % 2), 7 + Math.floor(i / 2)],
};
const HEAD: Record<string, [col: number, row: number]> = {
  frontend: [0, -0.35],
  backend: [1, -0.35],
  ai: [2, -0.35],
  cloud: [3.5, -0.35],
  data: [3.5, 6.1],
};
const MAT: Record<string, [col: number, row: number, cols: number, rows: number, color: string]> = {
  frontend: [0, 3.86, 1, 9.3, "#ffd9c9"],
  backend: [1, 3.86, 1, 9.3, "#cfe0ff"],
  ai: [2, 3.86, 1, 9.3, "#ffd3df"],
  cloud: [3.5, 2.26, 2, 6.1, "#ddd2fa"],
  data: [3.5, 7.02, 2, 2.98, "#c5ecd9"],
};
const spot = ([c, r]: [number, number], y: number) =>
  new THREE.Vector3((c - 2) * CW, y, (r - (ROWS - 1) / 2) * CH);

export type SkillsStage = Stage & {
  /** on phones one group fills the picture */ show: (group: number) => void;
  hop: (name: string) => void;
};

/** Five families of parts: glass tiles, chips, memory, shielded cans, coils. */
function part(w: Workshop, kind: number, wide: number, i: number) {
  const g = w.group();
  const color = GROUP_COLOR[kind];
  const H = 0.82;
  if (kind === 0) {
    g.add(w.slab(wide, H, 0.3, 0.2, w.mat(color, 0.32), 0.06));
    if (i % 2) {
      const tail = w.box(0.5, 0.16, 0.06, w.mat(C.yellow, 0.4), 0.02);
      tail.position.set(-wide / 2 + 0.5, H / 2 + 0.05, -0.05);
      g.add(tail);
    }
  } else if (kind === 1) {
    g.add(w.slab(wide - 0.1, H - 0.18, 0.34, 0.07, w.mat("#1d2540", 0.4), 0.04));
    const n = Math.floor(wide / 0.24);
    const legs = w.many(new THREE.BoxGeometry(0.1, H, 0.1), w.metal("#e6ebf2", 0.3), n);
    const m = new THREE.Matrix4();
    for (let k = 0; k < n; k++) legs.setMatrixAt(k, m.makeTranslation((k - (n - 1) / 2) * 0.23, 0, -0.08));
    g.add(legs);
    const dot = w.cylinder(0.06, 0.02, w.mat("#7db8ff", 0.5), 16);
    dot.rotation.x = Math.PI / 2;
    dot.position.set(-wide / 2 + 0.18, 0.18, 0.175);
    g.add(dot);
  } else if (kind === 2) {
    g.add(w.slab(wide, H - 0.06, 0.26, 0.05, w.mat(color, 0.42), 0.03));
    const f = w.box(wide - 0.2, 0.13, 0.28, w.metal(C.gold, 0.25), 0.02);
    f.position.y = -H / 2 + 0.05;
    g.add(f);
  } else if (kind === 3) {
    g.add(w.slab(wide, H, 0.36, 0.14, w.metal("#dfe5ee", 0.36), 0.07));
    const e = w.slab(0.1, H - 0.2, 0.38, 0.04, w.mat(color, 0.4), 0.02);
    e.position.x = -wide / 2 + 0.16;
    g.add(e);
  } else {
    g.add(w.slab(wide, H, 0.24, H / 2 - 0.02, w.mat(color, 0.35), 0.05));
    if (i === 3 || i === 4) return g; // the two long names need the whole part
    const t = w.mesh(new THREE.TorusGeometry(H / 2 - 0.13, 0.03, 8, 30), w.metal("#ffc9a4", 0.25));
    t.position.set(-wide / 2 + H / 2, 0, 0.12);
    g.add(t);
  }
  return g;
}

export function skillsStage(w: Workshop, onPick: (name: string) => void, phone: () => boolean): SkillsStage {
  const g = w.group();
  let active = 0;
  const items = SKILLS.flatMap((s, gi) => s.items.map((name, i) => ({ name, gi, i, count: s.items.length })));
  const mats = SKILLS.map((s) => {
    const [c, r, cols, rows, color] = MAT[s.id];
    const m = w.slab(cols * CW - 0.16, rows * CH - 0.14, 0.12, 0.3, w.mat(color, 0.8), 0.04);
    m.rotation.x = -Math.PI / 2;
    m.position.copy(spot([c, r], 0.06));
    g.add(m);
    return m;
  });
  const parts = items.map((it) => {
    const long = it.name.length > 17;
    const wide = long
      ? 2.75
      : Math.min(2.75, Math.max(1.5, (it.gi === 4 ? 1.15 : 0.75) + it.name.length * 0.18));
    const o = part(w, it.gi, wide, it.i);
    const text = long ? it.name.replace(" reverse", "\nreverse") : it.name;
    const t = w.words(
      text,
      long ? (it.gi === 4 ? 0.28 : 0.25) : 0.36,
      it.gi === 3 || it.gi === 0 ? C.ink : "#fff",
      700,
    );
    t.position.set(it.gi === 4 && !long ? 0.32 : 0.03, 0, 0.21);
    o.add(t);
    const holder = w.group(o);
    o.rotation.x = -Math.PI / 2;
    g.add(holder);
    return {
      ...it,
      holder,
      home: spot(SPOT[SKILLS[it.gi].id](it.i), 0.3),
      near: new THREE.Vector3(((it.i % 3) - 1) * CW, 0.2, (Math.floor(it.i / 3) - 1) * CH * 1.12 + 0.3),
      z: 0,
      v: 0,
      size: 1,
    };
  });
  const heads = SKILLS.map((s) => {
    const h = w.words(s.title, s.title.length > 14 ? 0.37 : 0.44, C.ink, 800);
    h.rotation.x = -Math.PI / 2;
    h.position.copy(spot(HEAD[s.id], 0.14));
    g.add(h);
    return h;
  });
  const kick = (p: (typeof parts)[number], v = 6) => (p.v = v);
  let over: THREE.Object3D | null = null;
  return {
    group: g,
    look: [0, 0, 0.1],
    fit: [15.8, 11.2],
    fitPhone: [9.3, 5.2],
    yaw: 0,
    pitch: 1.28,
    pitchPhone: 1.16,
    beats: [2.6],
    playsOnArrival: true,
    picks: parts.map((p) => p.holder),
    press: (o) => {
      const p = parts.find((q) => q.holder === o);
      if (p) {
        kick(p, 8);
        onPick(p.name);
      }
      return false;
    },
    hover: (o) => {
      if (o && o !== over) {
        const p = parts.find((q) => q.holder === o);
        if (p) kick(p, 3);
      }
      over = o;
    },
    show(n) {
      active = n;
      parts.forEach((p) => p.gi === n && kick(p, 4 + p.i * 0.35));
    },
    hop(name) {
      const p = parts.find((q) => q.name === name);
      if (p) kick(p, 7);
    },
    pose: (s, _t, dt) => {
      const small = phone();
      heads.forEach((h, i) => {
        h.visible = !small || i === active;
        if (small) h.position.set(0, 0.14, -2.0);
        else h.position.copy(spot(HEAD[SKILLS[i].id], 0.14));
        mats[i].visible = !small;
      });
      for (const p of parts) {
        const step = Math.min(dt, 0.03);
        p.v += (-p.z * 90 - p.v * 9) * step;
        p.z += p.v * step;
        const inView = !small || p.gi === active;
        p.size = damp(p.size, inView ? 1 : 0.001, 9, dt);
        const to = small ? p.near : p.home;
        p.holder.visible = p.size > 0.02;
        const wave = small ? 0 : hump(s, 0.05 * p.gi + 0.045 * p.i, 0.05 * p.gi + 0.045 * p.i + 0.3) * 0.7;
        p.holder.position.set(
          damp(p.holder.position.x, to.x, 9, dt),
          0.3 + Math.max(-0.05, p.z) + wave,
          damp(p.holder.position.z, to.z, 9, dt),
        );
        p.holder.rotation.x = -(p.z + wave) * 0.35;
        p.holder.scale.setScalar(p.size);
      }
    },
  };
}
