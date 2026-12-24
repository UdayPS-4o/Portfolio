/* Skills, Education and Contact: fans, a cap over the years, and the paper plane. */
import * as THREE from "three";
import { clamp, lerp, smooth } from "../../_shared/kit";
import { PERSON, SKILLS } from "../../_shared/content";
import { TIMELINE } from "../../_shared/story";
import {
  C,
  ease,
  foldable,
  group,
  paper,
  part,
  popped,
  pressable,
  print,
  rect,
  sheet,
  spring,
  stand,
  tag,
  waves,
  write,
  type StopScene,
} from "./paper";

const HALF = Math.PI / 2;

/* ----------------------------------------------------------------- skills --- */
export function skills(): StopScene {
  const root = new THREE.Group(),
    R0 = 0.62,
    R1 = 3.15;
  const looks = [
    [C.vermilion, "#d2452f", C.white],
    [C.indigo, "#283a89", C.white],
    [C.mustard, "#e3a325", C.ink],
    [C.leaf, "#338557", C.white],
    [C.white, "#efe4cd", C.ink],
  ];
  const fans = SKILLS.map((group_, i) => {
    const n = group_.items.length,
      step = 2.55 / Math.max(n, 6),
      half = step / 2,
      g = new THREE.Group(),
      body = new THREE.Group();
    const blades = group_.items.map((name, j) => {
      const w1 = Math.tan(half) * R1,
        w0 = Math.tan(half) * R0;
      const face = print(
        w1 * 2,
        R1 - R0,
        looks[i][j % 2],
        (c, w, h) => {
          c.save();
          const left = j < (n - 1) / 2; // both halves read from left to right
          if (left) {
            c.translate(w / 2, 0);
            c.rotate(HALF);
          } else {
            c.translate(w / 2, h);
            c.rotate(-HALF);
          }
          const words = name.split(" "),
            two = name.length > 13 && words.length > 1,
            cut = two ? Math.ceil(words.length / 2) : words.length,
            lines = [words.slice(0, cut).join(" "), words.slice(cut).join(" ")].filter(Boolean);
          const room = h * (n > 7 ? 0.6 : 0.66),
            size = Math.min(31, w * (two ? 0.26 : 0.36));
          lines.forEach((l, k) =>
            write(c, l, left ? 20 : h - 20, (two ? (k ? 1.0 : -0.12) : 0.35) * size, size, {
              color: looks[i][2],
              align: left ? "left" : "right",
              max: room,
            }),
          );
          c.restore();
          c.fillStyle = i === 4 ? C.vermilion : "rgba(255,250,240,.85)";
          c.fillRect(0, 0, w, 9);
        },
        2,
      );
      const m = sheet(
        [
          [-w0, R0],
          [w0, R0],
          [w1, R1],
          [-w1, R1],
        ],
        face,
        paper(looks[i][1]),
        0.03,
      );
      const rib = sheet(rect(0.09, R0 + 0.3, -0.045, -0.12), paper("#a9783f"), paper("#a9783f"), 0.05);
      const b = group(0, 0, j * 0.012, m, rib);
      b.rotation.order = "ZYX";
      body.add(b);
      return b;
    });
    g.add(body);
    pressable(g, `fan-${i}`);
    const label = tag(group_.title, looks[i][0], looks[i][2], true);
    root.add(g, label);
    return { g, body, blades, step, label, open: 0, slot: 0 };
  });
  // one fan in front, the other four in a row behind it
  const SLOTS = [
    [0, 0.3, 1.1, 0.95],
    [-3.1, 1.75, -0.9, 0.46],
    [-1.15, 2.6, -1.1, 0.46],
    [1.15, 2.6, -1.1, 0.46],
    [3.1, 1.75, -0.9, 0.46],
  ];
  let front = 0,
    seen = 0;
  const at = fans.map((_, i) => SLOTS[i].slice());
  return {
    root,
    back: "#f7d3da",
    mat: {
      color: "#fffaf0",
      size: 8.6,
      draw: (g, w, h) => {
        g.strokeStyle = "rgba(232,85,61,.4)";
        g.lineWidth = 3;
        for (let i = -9; i <= 9; i++) {
          g.beginPath();
          g.moveTo(w / 2, h * 0.68);
          g.lineTo(w / 2 + Math.sin(i * 0.15) * w, h * 0.68 - Math.cos(i * 0.15) * w);
          g.stroke();
        }
      },
    },
    look: { az: 0, el: 30, y: 1.75 },
    update({ fold, run, t, dt, still, pick, picks }) {
      if (picks !== seen) {
        seen = picks;
        const m = /fan-(\d)/.exec(pick);
        front = m && +m[1] !== front ? +m[1] : (front + 1) % 5;
      }
      let back = 1;
      fans.forEach((f, i) => {
        const main = i === front,
          slot = SLOTS[main ? 0 : back++],
          s = still ? 1 : 1 - Math.exp(-dt * 6);
        for (let k = 0; k < 4; k++) at[i][k] = lerp(at[i][k], slot[k], s);
        const [x, y, z, size] = at[i];
        f.g.position.set(x, y * fold + 0.04, z);
        f.g.scale.setScalar(size);
        stand(f.body, popped(fold, i * 0.05, 0.5 + i * 0.05), -0.2);
        // the chosen fan closes and opens again
        const again = main ? 0.06 + 0.94 * popped(run, 0.12, 0.95) : 1;
        const open = popped(fold, 0.35 + i * 0.07, 0.75 + i * 0.06) * again;
        const n = f.blades.length;
        f.blades.forEach((b, j) => {
          b.rotation.z =
            -(j - (n - 1) / 2) * f.step * open + (still ? 0 : Math.sin(t * 1.1 + j * 0.5 + i) * 0.006);
          b.rotation.y = (j % 2 ? 0.16 : -0.16) * open;
        });
        f.label.position.set(x, main ? 0.02 : y + 1.5, z + (main ? 0.6 : -0.3));
        f.label.userData.k = part(fold, 0.75, 1) * (main ? 1 : 0.86);
      });
    },
  };
}

/* -------------------------------------------------------------- education --- */
export function education(): StopScene {
  const root = new THREE.Group(),
    n = TIMELINE.length,
    W = 1.02,
    H = 1.62;
  const strip = new THREE.Group();
  root.add(strip);
  const leaves = TIMELINE.map((x, i) => {
    const mine = x.kind === "study",
      bg = mine ? C.vermilion : i % 2 ? "#fbf1da" : C.white,
      ink = mine ? C.white : C.ink;
    const face = print(
      W,
      H,
      bg,
      (g, w) => {
        const year = /\d{4}/.exec(x.at)![0];
        write(g, year, 10, 38, 34, { color: ink, font: "head" });
        const words = x.label.replace("High-", "High- ").split(" "),
          lines: string[] = [];
        for (const word of words) {
          const last = lines[lines.length - 1];
          if (last && (last + " " + word).length < 11) lines[lines.length - 1] = `${last} ${word}`;
          else lines.push(word);
        }
        lines.forEach((l, k) => write(g, l, 10, 66 + k * 18, 16.5, { color: ink, max: w - 18 }));
        const what: string[] = [];
        for (const word of x.what.replace(/ · | \+ /g, " ").split(" ")) {
          const last = what[what.length - 1];
          if (last && `${last} ${word}`.length < 12) what[what.length - 1] = `${last} ${word}`;
          else what.push(word);
        }
        what.forEach((l, k) =>
          write(g, l, 10, 160 - (what.length - k) * 16 + 8, 15, { color: ink, weight: 500, max: w - 18 }),
        );
      },
      2.4,
    );
    const m = sheet(rect(W, H, 0, 0), face, paper(mine ? C.vermilion : "#f0e4c8"), 0.03),
      g = group(0, 0, 0, m);
    strip.add(g);
    return g;
  });
  // the cap: a soft crown folded from a strip, a square board on top, and the tassel
  const cap = new THREE.Group(),
    ink = paper(C.indigo),
    dark = paper("#22327a");
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.98, 0.72, 8, 1, false), [dark, dark, dark]);
  crown.position.y = 0.36;
  crown.rotation.y = Math.PI / 8;
  crown.castShadow = true;
  const board = sheet(
    rect(2.7, 2.7, -1.35, -1.35),
    print(2.7, 2.7, C.indigo, (g, w, h) => {
      g.strokeStyle = "rgba(255,250,240,.32)";
      g.lineWidth = 3;
      g.setLineDash([12, 8]);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(w, h);
      g.moveTo(w, 0);
      g.lineTo(0, h);
      g.stroke();
    }),
    dark,
    0.09,
  );
  board.rotation.x = -HALF;
  board.position.y = 0.76;
  const cord = sheet(rect(0.07, 1.4, -0.035, 0), paper(C.mustard), paper(C.mustard), 0.03);
  cord.rotation.set(-HALF, 0, -HALF * 0.5);
  cord.position.y = 0.83;
  const tassel = group(0.99, 0.82, 0.99);
  tassel.add(
    sheet(
      [
        [-0.04, 0],
        [0.04, 0],
        [0.05, -0.35],
        [0.17, -0.95],
        [-0.17, -0.95],
        [-0.05, -0.35],
      ],
      paper(C.mustard),
      paper("#d0921a"),
      0.05,
    ),
  );
  tassel.rotation.y = Math.PI / 4;
  const button = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.07, 8), paper(C.mustard));
  button.position.y = 0.84;
  cap.add(crown, board, cord, tassel, button);
  cap.rotation.order = "YXZ";
  const capBox = group(0, 0, -1.55, cap);
  root.add(pressable(capBox, "cap"));
  const label = tag("B.Tech, Computer Science", C.vermilion, C.white, true);
  root.add(label);
  return {
    root,
    back: "#d3e6a2",
    mat: {
      color: C.leaf,
      size: 8.8,
      draw: (g, w, h) => {
        g.globalAlpha = 0.28;
        waves(g, w, h, 70, C.white, 4);
        g.globalAlpha = 1;
      },
    },
    look: { az: 9, el: 27, y: 1.45 },
    update({ fold, run, t, still, narrow }) {
      const open = popped(fold, 0.15, 0.85),
        a = lerp(1.5, 0.36, open);
      const w = Math.cos(a) * W;
      strip.position.set((-n / 2) * w, 0.05, 1.55);
      stand(strip, popped(fold, 0, 0.45), -0.06);
      leaves.forEach((l, i) => {
        l.position.set(i * w, 0, i % 2 ? Math.sin(a) * W : 0);
        l.rotation.y = i % 2 ? a : -a;
      });
      // hats off
      const u = clamp(run / 1.5),
        up = Math.sin(u * Math.PI);
      cap.scale.y = Math.max(0.02, popped(fold, 0.3, 0.8));
      cap.position.y = 0.05 + up * 2.5 + (still ? 0 : Math.sin(t * 1.3) * 0.02) + 0.55 * fold;
      cap.rotation.set(0.24 + ease(u) * Math.PI * 2, 0.5 + ease(u) * Math.PI, 0);
      tassel.rotation.z =
        Math.sin(t * 2.1) * (still ? 0 : 0.05) + Math.sin(run * 9) * 0.5 * Math.exp(-run * 1.1);
      label.position.set(-0.2, 1.98, 1.55);
      label.position.x = strip.position.x + (narrow ? 2.7 : 1.5) * w; // on a phone the label is wider than the strip's edge allows
      label.userData.k = part(fold, 0.75, 1);
    },
  };
}

/* ---------------------------------------------------------------- contact --- */
export type Contact = StopScene & { flying(): boolean };
export function contact(): Contact {
  const root = new THREE.Group();
  const art = print(4, 4, C.vermilion, (g, w, h) => {
    g.fillStyle = C.white;
    g.fillRect(0, h * 0.78, w, h * 0.07);
    g.fillStyle = C.mustard;
    g.fillRect(0, h * 0.88, w, h * 0.05);
  });
  // nose, keel tail, right keel top, right tip, left keel top, left tip
  const NOSE = -2.3,
    TAIL = 1.55,
    K = 0.55,
    WING = 1.75;
  const flat: [number, number][] = [
    [0, NOSE],
    [0, TAIL],
    [K, TAIL],
    [K + WING, TAIL],
    [-K, TAIL],
    [-K - WING, TAIL],
  ];
  const plane = foldable(
    [
      [0, 1, 2],
      [0, 2, 3],
      [0, 1, 4],
      [0, 4, 5],
    ],
    flat,
    art,
    paper(C.mustard),
    0.24,
  );
  const turn = group(0, 0, 0, plane.mesh),
    fly = group(0, 0, 0, turn);
  pressable(plane.mesh, "plane");
  root.add(fly);
  const label = tag("Throw it", C.ink, C.white, true);
  root.add(label);
  let going = -1;
  const V = new THREE.Vector3(),
    A = new THREE.Vector3(),
    F = new THREE.Vector3();
  // out, round the back in a loop, and home
  const route = new THREE.CatmullRomCurve3(
    [
      [0, 1.35, 0.3],
      [-1.5, 1.7, -1.6],
      [-2.7, 2.3, -3.3],
      [0.2, 2.8, -4],
      [2.7, 2.6, -2.7],
      [3.1, 2.1, 0.5],
      [1.4, 1.6, 2.2],
      [0, 1.35, 0.3],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  return {
    root,
    flying: () => going >= 0,
    back: "#7cc7e6",
    mat: {
      color: C.white,
      size: 6.4,
      draw: (g, w, h) => {
        write(g, PERSON.email, w / 2, h - 44, 66, { align: "center", font: "head", max: w - 70 });
        g.strokeStyle = "rgba(49,69,159,.5)";
        g.lineWidth = 3;
        g.setLineDash([12, 8]);
        g.beginPath();
        g.moveTo(w / 2, 40);
        g.lineTo(w / 2, h - 130);
        for (const d of [-1, 1]) {
          g.moveTo(w / 2, 40);
          g.lineTo(w / 2 + d * w * 0.4, h - 130);
        }
        g.stroke();
        g.setLineDash([]);
      },
    },
    look: { az: 20, el: 36, y: 0.85, mat: 0.86 },
    update({ fold, run, t, still, narrow }) {
      const k = popped(fold, 0.2, 0.95),
        a = 1.28 * k,
        flap = still ? 0 : Math.sin(t * 2.4) * 0.03,
        b = 0.16 * k + flap * k;
      const P = plane.points;
      P[0].set(0, 0, NOSE);
      P[1].set(0, 0, TAIL);
      for (const [i, s] of [
        [2, 1],
        [4, -1],
      ] as const) {
        P[i].set(Math.cos(a) * K * s, Math.sin(a) * K, TAIL);
        P[i + 1].set(P[i].x + Math.cos(b) * WING * s, P[i].y + Math.sin(b) * WING, TAIL);
      }
      plane.commit();
      const up = part(fold, 0.7, 1),
        u = clamp(run / 3.6);
      going = u < 1 && fold > 0.9 && run > 0.01 && !still ? u : -1;
      if (going >= 0) {
        const s = ease(Math.min(1, u * 1.02));
        route.getPoint(s, V);
        route.getPoint(Math.min(1, s + 0.012), A);
        fly.position.copy(V);
        F.subVectors(A, V);
        const heading = F.lengthSq() > 1e-8 ? Math.atan2(-F.x, -F.z) : 0,
          mix = Math.min(1, u * 9, (1 - u) * 9);
        let h = heading;
        if (u > 0.5) h += h < 0 ? Math.PI * 2 : 0;
        fly.rotation.set(0, lerp(u > 0.5 ? Math.PI * 2 : 0, h, smooth(mix)), 0);
        turn.rotation.set(
          lerp(0.13, clamp(F.y * 4, -0.6, 0.6), smooth(mix)),
          0,
          Math.sin(u * Math.PI * 2) * 0.55 * mix,
        );
      } else {
        fly.rotation.set(0, 0, 0);
        fly.position.set(0, 0.04 + up * 1.3 + (still ? 0 : Math.sin(t * 1.5) * 0.08 * up), 0.3 * up);
        turn.rotation.set(0.13 * up, 0, still ? 0 : Math.sin(t * 1.1) * 0.05 * up);
      }
      label.position.set(0, narrow ? 2.7 : 2.1, -2.1);
      label.userData.k = going >= 0 ? 0 : part(fold, 0.85, 1);
      void spring;
    },
  };
}
