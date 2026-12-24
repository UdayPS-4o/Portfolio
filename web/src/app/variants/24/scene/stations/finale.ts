/* Skills as sorted cargo, Education as a yard measured in years, Contact as the last container on the hook. */
import * as THREE from "three";
import { clamp, damp, lerp, rng } from "../../../_shared/kit";
import { SKILLS } from "../../../_shared/content";
import { TIMELINE } from "../../../_shared/story";
import { C, ease, spring, type Part } from "../kit";
import type { Build } from "../types";

/* ---------------------------------------------------------------- Skills --- */
export const buildSkills: Build = ({ kit, sound, say }) => {
  const group = new THREE.Group();
  const tone: [string, string][] = [
    [C.red, "#ffffff"],
    [C.cobalt, "#ffffff"],
    [C.yellow, C.navy],
    [C.teal, "#ffffff"],
    [C.pink, "#ffffff"],
  ];
  const w = 2.62,
    h = 0.98,
    d = 1.7,
    gap = 2.92;
  type Crate = {
    g: THREE.Group;
    col: number;
    row: number;
    home: THREE.Vector3;
    mix: THREE.Vector3;
    to: THREE.Vector3;
    held: boolean;
    pad: number;
  };
  const crates: Crate[] = [];
  const r = rng(12);
  const spots: THREE.Vector3[] = [];
  SKILLS.forEach((s, c) =>
    s.items.forEach((_, k) => spots.push(new THREE.Vector3((c - 2) * gap, 0.32 + k * (h + 0.02), 0))),
  );
  const mixed = [...spots].sort(() => r() - 0.5);
  let n = 0;
  SKILLS.forEach((s, c) => {
    const [col, ink] = tone[c];
    const body = kit.bake([
      { box: [w, h, d], at: [0, h / 2, 0], col, r: 0.05 },
      { box: [w + 0.05, 0.12, d + 0.05], at: [0, 0.08, 0], col: kit.shade(col, 0.72), r: 0.03 },
      { box: [w + 0.05, 0.12, d + 0.05], at: [0, h - 0.08, 0], col: kit.shade(col, 0.72), r: 0.03 },
      { box: [0.13, h, d + 0.05], at: [-w / 2 + 0.05, h / 2, 0], col: kit.shade(col, 0.72), r: 0.03 },
      { box: [0.13, h, d + 0.05], at: [w / 2 - 0.05, h / 2, 0], col: kit.shade(col, 0.72), r: 0.03 },
    ]);
    s.items.forEach((item, k) => {
      const g = new THREE.Group(),
        m = new THREE.Mesh(body, kit.paint),
        t = kit.letters(
          item.length > 15 ? item.replace(/^(\S+(?: reverse)?) /, "$1\n") : item,
          w - 0.34,
          h - 0.3,
          { folds: false, stencil: false, col: ink, pad: 0.98 },
        );
      m.castShadow = m.receiveShadow = true;
      t.position.set(0, h / 2, d / 2 + 0.03);
      g.add(m, t);
      group.add(g);
      crates.push({
        g,
        col: c,
        row: k,
        home: spots[n].clone(),
        mix: mixed[n].clone(),
        to: new THREE.Vector3(),
        held: false,
        pad: -1,
      });
      n++;
    });
  });
  // a pallet for each group and one in front for the visitor
  const pallet = (x: number, z: number, pw: number, pd: number, col: string): Part[] => [
    ...[-0.4, -0.13, 0.13, 0.4].map((f): Part => ({
      box: [pw, 0.1, pd * 0.2],
      at: [x, 0.26, z + f * pd],
      col,
      r: 0.02,
    })),
    ...[-0.44, 0, 0.44].map((f): Part => ({
      box: [0.16, 0.2, pd],
      at: [x + f * pw, 0.1, z],
      col: "#a9743f",
      r: 0.02,
    })),
  ];
  group.add(kit.model(SKILLS.flatMap((_, c) => pallet((c - 2) * gap, 0, w + 0.1, d + 0.2, C.ply))));
  const PAD = new THREE.Vector3(0, 0.32, 4.3);
  group.add(
    kit.model([
      ...pallet(PAD.x, PAD.z, w + 0.5, d + 0.4, C.orange),
      { box: [4.6, 0.02, 0.14], at: [PAD.x, 0.012, PAD.z - 1.5], col: C.orange, r: 0.005 },
      { box: [4.6, 0.02, 0.14], at: [PAD.x, 0.012, PAD.z + 1.5], col: C.orange, r: 0.005 },
    ]),
  );
  const heads = SKILLS.map((s, c) => {
    const l = kit.label(s.title, [(c - 2) * gap, 0.5 + s.items.length * (h + 0.02), 0.6]);
    return l;
  });
  // the reward for three of one colour
  const bits = kit.instanced(kit.bake([{ box: [0.26, 0.26, 0.05], col: "#ffffff", r: 0.01 }]), 90),
    paint = new THREE.Color(),
    o = new THREE.Object3D(),
    fly = Array.from({ length: 90 }, (_, i) => {
      bits.setColorAt(i, paint.set(tone[i % 5][0]));
      return [(r() - 0.5) * 9, 6 + r() * 7, (r() - 0.5) * 5 + 1, r() * 6];
    });
  bits.castShadow = false;
  bits.visible = false;
  group.add(bits);
  let party = 99,
    letGo = 0, // seconds until a full pallet is sent back
    sorted = false;
  const onPad = () => crates.filter((c) => c.pad >= 0).sort((a, b) => a.pad - b.pad);
  const settle = () => onPad().forEach((c, i) => (c.pad = i));
  const drop = (c: Crate) => {
    c.held = false;
    const p = c.g.position;
    if (Math.abs(p.x - PAD.x) < 2.6 && p.z > 0 && onPad().length < 3) {
      c.pad = onPad().length;
      sound.noise({ dur: 0.12, freq: 260, gain: 0.4 });
      const pile = onPad();
      if (pile.length === 3) {
        if (pile.every((x) => x.col === pile[0].col)) {
          party = 0;
          say(`Three of a kind: ${SKILLS[pile[0].col].title}`);
          [196, 247, 294].forEach((f, i) =>
            sound.tone(f, { dur: 1.2, type: "sawtooth", gain: 0.1, delay: i * 0.05 }),
          );
        } else say("Three colours. Try three of the same.");
        letGo = 3.4;
      }
    }
    settle();
  };
  return {
    group,
    view: { at: [0, 4.5, 0.6], az: 0.16, el: 0.14, w: 16, h: 10.8, phone: { w: 15.2, h: 11, az: 0.08 } },
    steps: [],
    dur: 4,
    rest: Infinity,
    labels: heads,
    wideLabels: true,
    run: () => {
      crates.forEach((c) => (c.pad = -1));
      letGo = 0;
      sorted = false;
    },
    update({ u, dt, reduced }) {
      if (!sorted && u > 3.9) sorted = true;
      if (letGo > 0 && (letGo -= dt) <= 0) for (const c of crates) c.pad = -1;
      crates.forEach((c, i) => {
        const t0 = 0.7 + i * 0.05,
          t = reduced ? 1 : ease(u, t0, t0 + 0.8);
        if (c.held) return;
        if (c.pad >= 0) c.to.set(PAD.x, PAD.y + c.pad * (h + 0.02), PAD.z);
        else {
          c.to.lerpVectors(c.mix, c.home, t);
          c.to.z += Math.sin(t * Math.PI) * (2 + (i % 4) * 0.7);
          // a gap closes when its crate is on the pallet
          if (sorted)
            for (const x of crates)
              if (x.col === c.col && x.row < c.row && (x.pad >= 0 || x.held)) c.to.y -= h + 0.02;
        }
        const k = sorted ? 9 : 40;
        c.g.position.set(
          damp(c.g.position.x, c.to.x, k, dt),
          damp(c.g.position.y, c.to.y, k, dt),
          damp(c.g.position.z, c.to.z, k, dt),
        );
        c.g.rotation.z = damp(c.g.rotation.z, 0, 8, dt);
      });
      heads.forEach((l) => (l.visible = l.visible && (u > 3 || reduced)));
      party += dt;
      bits.visible = party < 2.6 && !reduced;
      if (bits.visible) {
        fly.forEach(([x, y, z, s], i) => {
          o.position.set(
            PAD.x + x * party * 0.6,
            3 + y * party - 6.4 * party * party,
            PAD.z + z * party * 0.6,
          );
          o.rotation.set(party * 5 + s, party * 4 + s, 0);
          o.updateMatrix();
          bits.setMatrixAt(i, o.matrix);
        });
        bits.instanceMatrix.needsUpdate = true;
      }
    },
    hits: crates.map((c) => ({
      mesh: c.g,
      drag: {
        start: () => {
          c.held = true;
          c.pad = -1;
          settle();
        },
        move: (p, v) => {
          c.g.position.set(p.x, Math.max(0.35, p.y - h / 2), clamp(4.4 - p.y * 0.12, 2.6, 4.4));
          c.g.rotation.z = clamp(-v.x * 0.5, -0.4, 0.4);
        },
        end: () => drop(c),
      },
    })),
  };
};

/* ------------------------------------------------------------- Education --- */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "May 2025" as 2025.33 */
const yearOf = (t: string) => {
  const [a, b] = t.split(" ");
  return b ? Number(b) + MONTHS.indexOf(a) / 12 : Number(a);
};
export const buildEducation: Build = ({ kit, go }) => {
  const group = new THREE.Group();
  const Y0 = 2023,
    Y1 = 2028,
    S = 3.5,
    X = (y: number) => (y - (Y0 + Y1) / 2) * S;
  const marks: Part[] = [];
  for (let y = Y0; y <= Y1; y++)
    marks.push({ box: [0.14, 0.02, 10.4], at: [X(y), 0.012, 0], col: "#ffffff", r: 0.005 });
  group.add(kit.model(marks));
  for (let y = Y0; y < Y1; y++) {
    const t = kit.letters(String(y), 3, 1.5, { folds: false, stencil: false, col: C.yellow });
    t.rotation.x = -Math.PI / 2;
    t.position.set(X(y + 0.5), 0.03, 4.25);
    group.add(t);
  }
  const today = new Date(),
    now = Math.min(Y1, today.getFullYear() + today.getMonth() / 12);
  const paint: Record<string, [string, string]> = {
    delivo: [C.cobalt, "#fff"],
    tradyon: [C.teal, "#fff"],
    akin: [C.pink, "#fff"],
    ecommerce: [C.orange, C.navy],
    ticketing: ["#6b5cf0", "#fff"],
    copytrading: ["#22b8dd", C.navy],
    ehr: [C.green, "#fff"],
  };
  const short: Record<string, string> = {
    ecommerce: "Checkout",
    ticketing: "Ticketing",
    copytrading: "Copy Trading",
    ehr: "EHR",
  };
  const stacked: Record<string, number> = {};
  const boxes = TIMELINE.map((t) => {
    const study = t.kind === "study",
      a = yearOf(t.at),
      dated = t.at.includes(" ");
    // a bare year fills most of its bay; a study year runs to the end of the last one
    const end = study ? Number(t.to) + 1 : t.to ? yearOf(t.to) + 1 / 12 : t.id === "akin" ? now : a + 0.92;
    const L = Math.max(0.95, (end - a) * S - (dated ? 0 : 0.1)),
      W = study ? 2.5 : 1.75,
      H = study ? 1.7 : 1.3;
    const row = study ? 1.75 : t.kind === "work" ? -0.8 : -3.1;
    const key = t.kind === "project" ? t.at : "";
    const level = key ? (stacked[key] = (stacked[key] ?? -1) + 1) : 0;
    const [col, ink] = study ? [C.white, C.navy] : paint[t.id!];
    const g = new THREE.Group();
    g.add(kit.container({ L, W, H, col }));
    const name = study ? "IPS ACADEMY" : (short[t.id!] ?? t.label);
    if (L > 1.6) {
      const top = kit.letters(name, study ? L * 0.7 : L - 0.5, W - 0.6, {
        col: ink,
        pad: 0.96,
        folds: false,
      });
      top.rotation.x = -Math.PI / 2;
      top.position.y = H + 0.005;
      if (study) top.position.x = -L * 0.12; // the cap sits on the other end
      g.add(top);
    }
    const x = X(a) + L / 2 + (dated ? 0 : 0.05),
      z = row - level * 1.85;
    g.position.set(x, 0, z);
    group.add(g);
    return { g, x, z, id: t.id, study, start: a, H };
  });
  // the mortarboard on the degree
  const cap = kit.model([
    { box: [2.6, 0.16, 2.6], rot: [0, Math.PI / 4, 0], at: [0, 0.7, 0], col: C.navy, r: 0.04 },
    { cyl: [0.8, 0.86, 0.6], at: [0, 0.35, 0], col: C.navy },
    { ball: 0.12, at: [0, 0.82, 0], col: C.yellow },
    { box: [0.08, 0.04, 1.3], at: [0.42, 0.8, 0.46], rot: [0, 0.75, 0], col: C.yellow, r: 0.01 },
    { box: [0.09, 0.9, 0.09], at: [0.9, 0.4, 0.94], col: C.yellow, r: 0.02 },
    { cyl: [0.06, 0.17, 0.34], at: [0.9, -0.1, 0.94], col: C.yellow },
  ]);
  group.add(cap);
  const line = kit.model([
    { box: [0.12, 0.2, 10.6], at: [0, 0.12, 0], col: C.red, r: 0.03 },
    { box: [0.16, 2.6, 0.16], at: [0, 1.3, 5.2], col: C.red, r: 0.04 },
  ]);
  group.add(line);
  const tr = boxes.find((b) => b.id === "tradyon")!;
  const labels = [kit.label("Tradyon", [tr.x, 1.5, tr.z]), kit.label("Now", [X(now), 2.7, 5.2])];
  const lift = boxes.map(() => 0);
  let pointed = -1;
  return {
    group,
    view: { at: [0, 0.4, -0.4], az: 0, el: 0.93, w: 18.6, h: 12.4, phone: { w: 18.4, h: 11 } },
    steps: [],
    dur: 5.4,
    rest: Infinity,
    labels,
    update({ u, dt, time, reduced }) {
      const y = reduced ? now : lerp(Y0 - 0.2, now, ease(u, 0.3, 4.6));
      line.position.x = X(y);
      boxes.forEach((b, i) => {
        lift[i] = damp(lift[i], pointed === i ? 1 : 0, 9, dt);
        const t = reduced ? 1 : clamp((y - b.start) * 2.6 + (b.start <= Y0 ? 0.35 : 0));
        b.g.position.y = (1 - t * t) * 13 + lift[i] * 0.9 + (t > 0.99 ? 0 : 0);
        b.g.visible = t > 0.001;
      });
      const c = reduced ? 1 : spring(u, 1.2, 1.9) * (u > 1.2 ? 1 : 0);
      cap.scale.setScalar(Math.max(0.001, c * 1.05));
      cap.position.set(X(2027.62), 1.72 + Math.sin(time * 1.6) * 0.06 + lift[1] * 0.9, 1.75);
      cap.rotation.y = Math.sin(time * 0.8) * 0.25 - 0.3;
    },
    hits: boxes.map((b, i) => ({
      mesh: b.g,
      tap: () => b.id && go(b.id),
      hover: (on) => (pointed = on ? i : -1),
    })),
  };
};

/* --------------------------------------------------------------- Contact --- */
export const buildContact: Build = ({ kit, sound, replay }) => {
  const group = new THREE.Group();
  const L = 11,
    H = 4.3,
    W = 3.8;
  const hung = new THREE.Group(),
    box = new THREE.Group();
  hung.position.y = 17;
  hung.add(box);
  box.position.y = -11.6;
  group.add(hung);
  box.add(
    kit.container({ L, H, W, col: C.teal, open: "f", floor: C.ply }),
    kit.model([
      // spreader and slings
      { box: [L, 0.34, 0.7], at: [0, H + 0.72, 0], col: C.yellow, r: 0.06 },
      { box: [2.6, 0.7, 2], at: [0, H + 1.1, 0], col: C.yellow, r: 0.1 },
      ...[-1, 1].flatMap((x): Part[] => [
        { box: [0.6, 0.44, W], at: [(x * (L - 0.6)) / 2, H + 0.4, 0], col: C.yellow, r: 0.06 },
        { cyl: [0.07, 0.07, 13], at: [x * 0.9, H + 7.8, 0.4], col: C.dark },
        { cyl: [0.07, 0.07, 13], at: [x * 0.9, H + 7.8, -0.4], col: C.dark },
      ]),
    ]),
  );
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(L - 0.4, H - 0.5),
    new THREE.MeshStandardMaterial({ color: "#fff1cf", emissive: "#ffe2a0", emissiveIntensity: 0.55 }),
  );
  wall.position.set(0, H / 2, -W / 2 + 0.26);
  box.add(wall);
  const hello = kit.letters("Open to work", L - 2.4, 1.5, { folds: false, col: C.teal });
  hello.position.set(0, 2.75, -W / 2 + 0.32);
  box.add(hello);
  const mail = kit.letters("Remote contract or full-time", L - 2.4, 0.7, {
    folds: false,
    stencil: false,
    col: C.navy,
  });
  mail.position.set(0, 1.55, -W / 2 + 0.32);
  box.add(mail);
  // the long side is a pair of doors with the word across them
  const half = (L - 0.3) / 2;
  const doors = [0, 1].map((k) => {
    const g = new THREE.Group(),
      s = k ? 1 : -1,
      inner = new THREE.Group();
    inner.position.x = (-s * half) / 2;
    const steelSide = new THREE.Mesh(
      kit.bake([
        { geo: kit.sheet(half - 0.1, H - 0.44), col: C.teal },
        { box: [half - 0.02, 0.16, 0.14], at: [0, H / 2 - 0.28, -0.02], col: kit.shade(C.teal, 0.72) },
        { box: [half - 0.02, 0.16, 0.14], at: [0, -H / 2 + 0.28, -0.02], col: kit.shade(C.teal, 0.72) },
      ]),
      kit.steel,
    );
    steelSide.castShadow = steelSide.receiveShadow = true;
    const t = kit.letters("CONTACT", (half - 0.1) * 2, H - 0.9, { pad: 0.88, u: k ? [0.5, 1] : [0, 0.5] });
    t.position.z = 0.02;
    inner.add(steelSide, t);
    g.add(inner);
    g.position.set((s * (L - 0.3)) / 2, H / 2, W / 2 - 0.04);
    box.add(g);
    return g;
  });
  const stamp = kit.letters("EMAIL COPIED", 6.4, 1.3, { folds: false, col: C.yellow });
  stamp.position.set(0, 0.62, W / 2 + 0.16);
  stamp.rotation.z = 0.05;
  stamp.visible = false;
  box.add(stamp);
  // letters fly out when the doors open
  const letter = kit.bake([
    { box: [1, 0.66, 0.05], col: "#ffffff", r: 0.02 },
    { box: [0.62, 0.05, 0.07], at: [-0.22, 0.12, 0], rot: [0, 0, -0.55], col: C.red, r: 0.01 },
    { box: [0.62, 0.05, 0.07], at: [0.22, 0.12, 0], rot: [0, 0, 0.55], col: C.red, r: 0.01 },
  ]);
  const N = 26,
    post = kit.instanced(letter, N),
    o = new THREE.Object3D(),
    r = rng(3),
    way = Array.from({ length: N }, () => [r() * 2 - 1, r(), r(), r() * 0.9]);
  group.add(post);
  // the evening harbour behind: a big low sun and a row of resting cranes
  const sunset = new THREE.Mesh(
    new THREE.CircleGeometry(17, 64),
    new THREE.MeshBasicMaterial({ color: "#ffe9a6", fog: false, toneMapped: false }),
  );
  sunset.position.set(-19, 15, -84);
  group.add(sunset);
  const cranes: Part[] = [];
  [-34, -14, 12, 30].forEach((x, i) => {
    const up = i % 2 ? 0.9 : 0.12,
      col = ["#e08a63", "#d67d60", "#e08a63", "#d67d60"][i];
    cranes.push(
      { box: [0.8, 14, 0.8], at: [x - 3, 5, -58], col },
      { box: [0.8, 14, 0.8], at: [x + 3, 5, -58], col },
      { box: [7, 0.9, 1], at: [x, 11.6, -58], col },
      { box: [0.7, 6, 0.7], at: [x + 2.6, 14.6, -58], col },
      {
        box: [15, 0.8, 0.8],
        at: [x + 3 + Math.cos(up) * 7, 12 + Math.sin(up) * 7, -58],
        rot: [0, 0, up],
        col,
      },
    );
  });
  cranes.push({ box: [150, 2.4, 12], at: [0, -1.2, -58], col: "#cf6f56" });
  const quiet = kit.model(cranes);
  quiet.position.x = -14;
  quiet.castShadow = false;
  group.add(quiet);
  let angle = 0,
    speed = 0,
    turn = 0,
    turnV = 0,
    held = false,
    copied = 99,
    open = false,
    since = 9;
  return {
    group,
    view: {
      at: [0, 6.6, 0],
      az: 0.3,
      el: -0.03,
      w: 14.6,
      h: 11.4,
      phone: { w: 12.8, h: 9.2, at: [0, 7.4, 0] },
    },
    steps: [],
    dur: 3,
    rest: Infinity,
    labels: [],
    run: () => {
      open = !open;
      since = 0;
      sound.noise({ dur: 0.5, freq: 300, to: 900, gain: 0.3 });
    },
    // 1: the email was copied, stamp the container
    point: (k) => {
      if (k !== 1) return;
      copied = 0;
      sound.noise({ dur: 0.1, freq: 200, gain: 0.7 });
    },
    update({ dt, time, reduced }) {
      since += dt;
      if (!held) {
        speed += (-angle * 5.5 - speed * 0.55) * dt;
        angle += speed * dt;
        turnV += (-turn * 2.4 - turnV * 0.8) * dt;
        turn += turnV * dt;
      }
      hung.rotation.z = angle + (reduced ? 0 : Math.sin(time * 0.8) * 0.018);
      box.rotation.y = turn + (reduced ? 0 : Math.sin(time * 0.5) * 0.05);
      doors.forEach((g, k) => {
        const to = open ? (k ? 1 : -1) * 2.0 : 0;
        g.rotation.y = reduced ? to : damp(g.rotation.y, to, 4.5, dt);
      });
      copied += dt;
      stamp.visible = copied < 3.8;
      stamp.scale.setScalar(copied < 0.18 ? 2.4 - (copied / 0.18) * 1.4 : 1);
      for (let i = 0; i < N; i++) {
        const [a, b, c, late] = way[i],
          t = open && !reduced ? clamp((since - 0.35 - late) / 2.6) : 0;
        o.position.set(
          a * 4 * (1 + t * 1.6),
          6.9 + b * 1.6 + Math.sin(t * Math.PI) * (2 + c * 3) - t * 2,
          lerp(-0.6, 16, t * t * 0.8 + t * 0.2),
        );
        o.rotation.set(t * 5 * c, t * 4 * a, t * 6 * (b - 0.5));
        o.scale.setScalar(t > 0 && t < 1 ? 1 : 0);
        o.updateMatrix();
        post.setMatrixAt(i, o.matrix);
      }
      post.instanceMatrix.needsUpdate = true;
    },
    hits: [
      {
        mesh: box,
        tap: () => {
          open = !open;
          since = 0;
          replay();
        },
        drag: {
          start: () => {
            held = true;
          },
          move: (_, v) => {
            angle = clamp(angle + v.x * 0.05, -0.42, 0.42);
            turn = clamp(turn + v.x * 0.07, -0.8, 0.8);
            speed = clamp(v.x * 0.9, -1.6, 1.6);
          },
          end: () => {
            held = false;
          },
        },
      },
    ],
  };
};
