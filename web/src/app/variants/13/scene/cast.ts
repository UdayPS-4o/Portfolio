/* The cast: one little toon scene per panel. Origin = middle of the panel, floor at y = -2.6, everything stands around z = -7. */
import * as THREE from "three";
import { C, type Ink, type V3 } from "./ink";

export const FLOOR = -2.6;
export type Pick = { obj: THREE.Object3D; kind: "main" | "star" | "throw" | "pouch"; id: number };
export type Room = {
  group: THREE.Group;
  main: THREE.Group;
  picks: Pick[];
  word: string;
  colors: [string, string, string];
  tick?: (t: number, dt: number, hit: number) => void;
  ko?: THREE.Object3D;
  eyes?: THREE.Object3D;
  ring?: THREE.Object3D;
  pouches?: { lid: THREE.Object3D; toy: THREE.Object3D; up: number; v: number }[];
};
type Build = (k: Ink, room: Room, font: string) => void;

const text = (k: Ink, font: string, s: string, w = 256, h = 128, fg: string = C.ink, bg = "") =>
  k.picture(w, h, (c) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
    }
    c.textAlign = "center";
    c.textBaseline = "middle";
    let px = h * 0.82;
    c.font = `${px}px ${font}`;
    px *= Math.min(1, (w * 0.9) / c.measureText(s).width);
    c.font = `${px}px ${font}`;
    c.fillStyle = fg;
    c.fillText(s, w / 2, h * 0.54);
  });

const grin = (k: Ink) =>
  k.picture(176, 96, (c) => {
    c.lineWidth = 11;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = C.ink;
    c.fillStyle = C.white;
    c.beginPath();
    c.moveTo(18, 22);
    c.quadraticCurveTo(90, 46, 158, 14);
    c.quadraticCurveTo(140, 84, 84, 82);
    c.quadraticCurveTo(38, 78, 18, 22);
    c.fill();
    c.stroke();
  });

/** Our hero. Faces +z, feet at y = 0, 3.6 tall. */
function hero(
  k: Ink,
  parent: THREE.Object3D,
  font: string,
  p: V3,
  sc: number,
  pose: "fly" | "stand" | "bump" | "point" | "wave",
) {
  const g = k.group(parent, p, sc),
    body = k.group(g, [0, 1.35, 0]);
  g.scale.x *= 0.82;
  const leg = (x: number, tilt: number, knee: number) => {
    const l = k.group(body, [x, -0.12, 0], 1, [knee, 0, tilt]);
    k.add(l, "cap", C.cyan, [0, -0.45, 0], [0.36, 0.42, 0.36]);
    k.add(l, "cap", C.mag, [0, -0.95, 0], [0.4, 0.28, 0.4]);
    k.add(l, "ball", C.mag, [0, -1.2, 0.12], [0.42, 0.26, 0.62]);
    return l;
  };
  leg(-0.26, -0.14, 0);
  leg(0.26, 0.14, pose === "fly" ? -0.9 : 0);
  k.add(body, "ball", C.mag, [0, -0.08, 0], [0.86, 0.5, 0.62]);
  k.add(body, "cyl", C.yel, [0, 0.12, 0], [0.82, 0.16, 0.62]);
  k.add(body, "box", C.white, [0, 0.12, 0.32], [0.26, 0.22, 0.1]);
  k.add(body, "chest", C.cyan, [0, 0.62, 0], [1.02, 0.95, 0.74]);
  k.add(body, "ball", C.cyan, [0, 1.03, 0], [1.25, 0.5, 0.8]);
  k.add(body, "cyl", C.yel, [0, 0.72, 0.36], [0.62, 0.06, 0.62], [Math.PI / 2 - 0.14, 0, 0]);
  k.decal(body, text(k, font, "U", 128, 128, C.mag), 0.5, 0.5, [0, 0.72, 0.41], [-0.14, 0, 0]);
  const arm = (side: number, rz: number, rx: number, elbow: number) => {
    const a = k.group(body, [side * 0.62, 1.05, 0], 1, [rx, 0, rz]);
    k.add(a, "ball", C.cyan, [0, 0, 0], 0.46);
    k.add(a, "cap", C.cyan, [0, -0.36, 0], [0.32, 0.32, 0.32]);
    const f = k.group(a, [0, -0.66, 0], 1, [elbow, 0, 0]);
    k.add(f, "cap", C.mag, [0, -0.24, 0], [0.34, 0.26, 0.34]);
    k.add(f, "ball", C.mag, [0, -0.58, 0], 0.46);
    return a;
  };
  const L = arm(
      -1,
      pose === "fly" ? -0.75 : pose === "point" ? -0.6 : -0.75,
      0,
      pose === "fly" ? -0.2 : -1.1,
    ),
    R =
      pose === "fly"
        ? arm(1, 2.85, 0, 0)
        : pose === "bump"
          ? arm(1, 1.75, -0.2, -0.2)
          : pose === "point"
            ? arm(1, 1.9, -0.3, 0)
            : pose === "wave"
              ? arm(1, 2.55, 0, -0.25)
              : arm(1, 0.7, 0, -1.1);
  const head = k.group(body, [0, 1.66, 0.02], 1.14);
  k.add(body, "cyl", C.skin, [0, 1.28, 0], [0.34, 0.3, 0.34]);
  k.add(head, "ball", C.skin, [0, 0, 0], [0.86, 0.98, 0.86]);
  k.add(head, "ball", C.ink, [0, 0.2, -0.08], [0.95, 0.86, 0.9]);
  k.add(head, "ball", C.ink, [0.12, 0.5, 0.22], [0.72, 0.34, 0.5], [0, 0, -0.25]);
  k.add(head, "ball", C.skin, [0, -0.06, 0.1], [0.8, 0.8, 0.78], [0, 0, 0], { line: 0 });
  k.add(head, "ball", C.mag, [0, 0.06, 0.16], [0.86, 0.32, 0.74], [0, 0, 0], { line: 0.6 });
  for (const x of [-0.19, 0.19])
    k.add(head, "ball", C.white, [x, 0.06, 0.485], [0.25, 0.14, 0.07], [0, x * 1.6, x * 1.8], { line: 0 });
  k.add(head, "ball", C.skin, [0, -0.08, 0.52], [0.14, 0.18, 0.16], [0, 0, 0], { line: 0.4 });
  k.decal(head, grin(k), 0.44, 0.24, [0.02, -0.26, 0.475], [0.42, 0, 0.06]);
  // in flight the cape streams out to one side
  const cape =
    pose === "fly"
      ? k.add(body, "cloth", C.yel, [-0.62, 0.12, -0.5], [3.1, 2.5, 1], [0.1, 0, -0.42], { wave: 0.17 })
      : k.add(body, "cloth", C.yel, [0, 0.16, -0.42], [2.2, 2.3, 1], [0.06, 0, 0], { wave: 0.13 });
  return { g, body, head, L, R, cape };
}

/** A villain's face: angry eyes that go X when hit. */
function face(
  k: Ink,
  room: Room,
  parent: THREE.Object3D,
  p: V3,
  s: number,
  mouth: "teeth" | "zip" | "o" = "teeth",
) {
  const f = k.group(parent, p, s),
    eyes = k.group(f),
    ko = k.group(f);
  ko.visible = false;
  for (const x of [-0.5, 0.5]) {
    k.add(eyes, "ball", C.white, [x, 0.2, 0], [0.74, 0.62, 0.3]);
    k.add(eyes, "ball", C.ink, [x * 0.86, 0.14, 0.13], [0.24, 0.28, 0.14], [0, 0, 0], { line: 0 });
    k.add(eyes, "box", C.ink, [x, 0.52, 0.12], [0.86, 0.2, 0.26], [0, 0, x > 0 ? 0.42 : -0.42], { line: 0 });
    for (const a of [0.78, -0.78]) k.add(ko, "box", C.white, [x, 0.22, 0.08], [0.72, 0.17, 0.16], [0, 0, a]);
  }
  const m = k.group(f, [0, -0.56, 0]);
  k.add(m, "box", C.ink, [0, 0, 0], [1.5, mouth === "o" ? 0.7 : 0.5, 0.14]);
  if (mouth === "teeth")
    for (let i = 0; i < 6; i++)
      k.add(
        m,
        "cone",
        C.white,
        [-0.54 + i * 0.216, i % 2 ? -0.1 : 0.1, 0.09],
        [0.2, 0.26, 0.1],
        [i % 2 ? 0 : Math.PI, 0, 0],
        { line: 0.4 },
      );
  if (mouth === "zip")
    for (let i = 0; i < 5; i++)
      k.add(m, "box", C.white, [-0.56 + i * 0.28, 0, 0.09], [0.22, 0.36, 0.06], [0, 0, 0], { line: 0.4 });
  room.eyes = eyes;
  room.ko = ko;
  return f;
}
const fists = (k: Ink, parent: THREE.Object3D, color: string, w: number, y: number, z = 0.3) =>
  [-1, 1].map((d) => {
    const a = k.group(parent, [d * w, y, z]);
    k.add(a, "cap", color, [d * -0.02, -0.16, -0.05], [0.34, 0.5, 0.34], [0, 0, d * -1.1]);
    k.add(a, "ball", C.white, [d * 0.5, 0.18, 0.15], [0.72, 0.66, 0.68]);
    for (let i = 0; i < 3; i++)
      k.add(a, "ball", C.white, [d * 0.5 + (i - 1) * 0.2, 0.2, 0.46], [0.22, 0.34, 0.22], [0, 0, 0], {
        line: 0.6,
      });
    return a;
  });
const star = (k: Ink, room: Room, id: number, p: V3) => {
  const g = k.group(room.group, p);
  k.add(g, "star", C.yel, [0, 0, 0], 0.62);
  const hit = new THREE.Mesh(
    k.G.ball,
    k.keep(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })),
  );
  hit.scale.setScalar(1.1);
  g.add(hit);
  room.picks.push({ obj: g, kind: "star", id });
};
const balloon = (k: Ink, room: Room, font: string, word: string, p: V3) => {
  const g = k.group(room.group, p),
    t = k.picture(512, 360, (c) => {
      c.lineWidth = 14;
      c.strokeStyle = C.ink;
      c.fillStyle = C.white;
      c.lineJoin = "round";
      c.beginPath();
      c.ellipse(256, 150, 236, 134, 0, 0.75 * Math.PI, 2.62 * Math.PI);
      c.lineTo(110, 344);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = C.ink;
      c.textAlign = "center";
      c.textBaseline = "middle";
      let px = 120;
      c.font = `${px}px ${font}`;
      px *= Math.min(1, 360 / c.measureText(word).width);
      c.font = `${px}px ${font}`;
      c.fillText(word, 256, 156);
    });
  k.decal(g, t, 1.9, 1.34, [0, 0, 0]);
  room.picks.push({ obj: g, kind: "throw", id: 0 });
};
const parcel = (k: Ink, g: THREE.Object3D, p: V3, s: V3, color: string, r = 0) => {
  const b = k.group(g, p, 1, [0, r, 0]);
  k.add(b, "box", color, [0, 0, 0], s);
  k.add(b, "box", C.yel, [0, 0, 0], [s[0] * 0.22, s[1] * 1.03, s[2] * 1.03], [0, 0, 0], { line: 0.4 });
};

export const CAST: { colors: Room["colors"]; word: string; build: Build }[] = [
  {
    colors: [C.cyan, C.sky, C.mag],
    word: "HOORAY!",
    build(k, r, font) {
      // cover: the rooftop. A far row of towers, a near row with lit windows, and our hero up on the ledge
      for (let i = 0; i < 12; i++) {
        const h = 2.7 + ((i * 53) % 17) / 8;
        k.add(r.group, "box", C.sky, [-8 + i * 1.46, FLOOR + h / 2, -10.5], [1.2, h, 0.4], [0, 0, 0], {
          line: 0.6,
        });
      }
      for (let i = 0; i < 9; i++) {
        const h = 1.5 + ((i * 37) % 23) / 9,
          x = -7 + i * 1.75,
          top = FLOOR + h;
        k.add(r.group, "box", i % 3 ? C.blue : C.mag, [x, FLOOR + h / 2, -9.7], [1.45, h, 0.8]);
        const lit = k.picture(144, 256, (c) => {
          for (let q = 0; q < 24; q++) {
            c.fillStyle = (q * 7 + i * 5) % 11 < 5 ? C.yel : C.ink;
            c.globalAlpha = c.fillStyle === C.yel ? 1 : 0.55;
            c.fillRect(8 + (q % 4) * 35, 6 + Math.floor(q / 4) * 42, 23, 28);
          }
        });
        k.decal(r.group, lit, 1.1, 1.96, [x, top - 1.16, -9.27]);
        k.add(r.group, "box", C.ink, [x, top, -9.7], [1.6, 0.14, 0.95], [0, 0, 0], { line: 0 });
        if (i % 3 === 1) {
          // water tank
          k.add(r.group, "cyl", C.red, [x, top + 0.42, -9.7], [0.7, 0.5, 0.7]);
          k.add(r.group, "cone", C.yel, [x, top + 0.8, -9.7], [0.84, 0.32, 0.84]);
        }
        if (i % 3 === 2) k.add(r.group, "cyl", C.ink, [x + 0.3, top + 0.5, -9.7], [0.06, 1, 0.06]);
      }
      const bricks = k.picture(512, 88, (c) => {
        c.strokeStyle = C.ink;
        c.lineWidth = 5;
        for (let y = 0; y < 3; y++)
          for (let x = 0; x < 9; x++) c.strokeRect(x * 64 - (y % 2 ? 32 : 0), 2 + y * 28, 64, 28);
      });
      k.add(r.main, "box", C.paper, [0, 0.28, 0], [3.4, 0.56, 2.2]);
      k.decal(r.main, bricks, 3.24, 0.5, [0, 0.27, 1.115]);
      k.add(r.main, "box", C.red, [0, 0.62, 0], [3.7, 0.22, 2.5]);
      // rooftop clutter
      const vent = k.group(r.main, [1.35, 0.73, -0.5]);
      k.add(vent, "cyl", C.white, [0, 0.3, 0], [0.4, 0.6, 0.4]);
      const cap = k.add(vent, "gear", C.cyan, [0, 0.66, 0], 0.62, [Math.PI / 2, 0, 0]);
      k.add(r.main, "box", C.blue, [-1.35, 0.94, -0.55], [0.7, 0.42, 0.7], [0, 0.4, 0]);
      const h = hero(k, r.main, font, [0, 0.74, 0.1], 1.08, "fly");
      r.tick = (t, _d, hit) => {
        h.head.rotation.y = Math.sin(t * 0.8) * 0.2;
        cap.rotation.z = t * 2.2 + hit * 4;
        h.L.rotation.z = -0.75 + Math.sin(t * 1.7) * 0.04;
        h.R.rotation.z = 2.85 + Math.sin(t * 2.1) * 0.05;
      };
    },
  },
  {
    colors: [C.yel, "#fff0a0", C.cyan],
    word: "AHA!",
    build(k, r, font) {
      // origin: our hero looks into the machine
      const m = k.group(r.main, [0.6, 0, 0]);
      k.add(m, "box", C.red, [0, 0.95, 0], [3.4, 0.24, 1.8]);
      for (const x of [-1.4, 1.4]) k.add(m, "box", C.ink, [x, 0.42, 0], [0.24, 0.84, 1.3]);
      k.add(m, "box", C.paper, [0.1, 2.35, -0.1], [2.5, 2.1, 1.3]);
      k.add(m, "box", C.ink, [0.1, 2.42, 0.54], [2.1, 1.6, 0.12]);
      k.add(m, "box", C.paper, [0.1, 1.2, -0.1], [1.2, 0.3, 1]);
      // the side panel leans against the desk, its screws next to it
      k.add(m, "box", C.paper, [0.55, 0.52, 1.1], [1.3, 1, 0.12], [-0.22, -0.1, 0.04]);
      for (const x of [-0.3, 0, 0.3])
        k.add(m, "box", C.ink, [0.55 + x, 0.54, 1.18], [0.1, 0.5, 0.05], [-0.22, -0.1, 0.04], { line: 0 });
      for (const [x, z] of [
        [-0.45, 1.3],
        [-0.75, 1.05],
        [-0.3, 1.65],
      ])
        k.add(m, "gear", C.yel, [x, 0.06, z], 0.24, [Math.PI / 2, 0, 0], { line: 0.6 });
      const gears = [
        [0.62, 2.8, 0.85, C.cyan],
        [0.2, 2.1, 0.95, C.mag],
        [0.92, 1.98, 0.62, C.yel],
        [-0.6, 1.9, 0.6, C.green],
      ].map(([x, y, s, c], i) => {
        const g = k.add(m, "gear", c as string, [x as number, y as number, 0.7 + i * 0.04], s as number);
        k.add(g, "cyl", C.ink, [0, 0, 0.1], [0.24, 0.1, 0.24], [Math.PI / 2, 0, 0], { line: 0 });
        return g;
      });
      k.add(m, "box", C.white, [0.1, 1.13, 0.68], [1.7, 0.12, 0.4]);
      for (let i = 0; i < 6; i++)
        k.add(m, "box", i === 4 ? C.mag : C.ink, [-0.54 + i * 0.26, 1.2, 0.7], [0.18, 0.06, 0.2], [0, 0, 0], {
          line: 0,
        });
      const h = hero(k, r.main, font, [-1.85, 0, 0.9], 0.94, "point");
      // the magnifier sits in his fist, along the arm
      const lens = k.group(h.R, [0, -2.1, 0.2]);
      k.add(lens, "cap", C.red, [0, 0.66, 0], [0.2, 0.24, 0.2]);
      k.add(
        lens,
        k.keep(new THREE.TorusGeometry(0.5, 0.075, 10, 32)) as THREE.BufferGeometry,
        C.red,
        [0, 0, 0],
        [1.1, 1.3, 1.1],
      );
      k.add(lens, "cyl", C.sky, [0, 0, 0], [1.02, 0.06, 1.2], [Math.PI / 2, 0, 0], { line: 0 });
      const big = k.add(lens, "gear", C.mag, [0, 0, 0.04], [0.68, 0.8, 0.68]);
      r.tick = (t, _d, hit) => {
        gears.forEach((g, i) => (g.rotation.z = (i % 2 ? -1 : 1) * (t * 0.7 + hit * 3)));
        h.R.rotation.z = 1.92 + Math.sin(t * 0.9) * 0.1;
        h.head.rotation.y = 0.35 + Math.sin(t * 0.9) * 0.12;
        big.rotation.z = -t;
      };
      balloon(k, r, font, "HOW?", [-0.75, 1.95, -6.4]);
      star(k, r, 0, [-2.9, 1.7, -8.6]);
    },
  },
  {
    colors: [C.mag, C.pink, C.yel],
    word: "TEAM UP!",
    build(k, r, font) {
      // Akin: the phone
      const p = k.group(r.main, [0.75, 2.05, -0.2], 1, [0, -0.22, 0.05]);
      k.add(p, "box", C.ink, [0, 0, 0], [2.1, 3.9, 0.34]);
      k.add(p, "box", C.sky, [0, 0, 0.16], [1.84, 3.5, 0.1], [0, 0, 0], { line: 0 });
      k.add(p, "box", C.white, [0, 1.2, 0.26], [1.5, 0.75, 0.1]);
      k.decal(p, text(k, font, "AKIN", 256, 128, C.mag), 1.3, 0.66, [0, 1.2, 0.34]);
      const pins = [C.mag, C.yel, C.cyan, C.red].map((c, i) => {
        const g = k.group(p, [i % 2 ? 0.44 : -0.44, i > 1 ? -1.05 : 0.15, 0.4]);
        k.add(g, "ball", c, [0, 0.24, 0], [0.5, 0.5, 0.34]);
        k.add(g, "cone", c, [0, -0.1, 0], [0.34, 0.44, 0.24], [Math.PI, 0, 0]);
        k.add(g, "ball", C.white, [0, 0.25, 0.14], 0.2, [0, 0, 0], { line: 0.5 });
        return g;
      });
      hero(k, r.main, font, [-1.45, 0, 0.5], 0.8, "bump");
      const tk = [0, 1, 2].map((i) => {
        const g = k.group(r.group, [2.7 - i * 0.5, 1.6 + i * 0.5, -7 - i * 0.6]);
        k.add(g, "box", i % 2 ? C.cyan : C.yel, [0, 0, 0], [1.05, 0.55, 0.06]);
        k.decal(g, text(k, font, "ADMIT", 256, 96), 0.8, 0.3, [0, 0, 0.05]);
        return g;
      });
      r.tick = (t, _d, hit) => {
        pins.forEach(
          (g, i) =>
            (g.position.y = (i > 1 ? -1.05 : 0.15) + Math.abs(Math.sin(t * 2 + i * 0.8)) * 0.16 + hit * 0.2),
        );
        tk.forEach((g, i) => {
          g.rotation.z = Math.sin(t + i) * 0.3;
          g.rotation.y = Math.sin(t * 0.7 + i) * 0.5;
          g.position.y = 1.7 + i * 0.5 + Math.sin(t * 1.2 + i * 2) * 0.18;
        });
      };
    },
  },
  {
    colors: [C.sky, C.cyan, C.yel],
    word: "BEEP!",
    build(k, r, font) {
      // Tradyon: the chat robot
      const b = k.group(r.main, [0.6, 0, 0]);
      k.add(b, "box", C.yel, [0, 1.35, 0], [1.9, 1.5, 1.3]);
      k.add(b, "box", C.white, [0, 1.4, 0.64], [1.4, 0.95, 0.1]);
      const bars = [0.35, 0.6, 0.45, 0.78].map((_h, i) =>
        k.add(
          b,
          "box",
          [C.cyan, C.mag, C.red, C.cyan][i],
          [-0.48 + i * 0.32, 1.2, 0.74],
          [0.22, 0.5, 0.1],
          [0, 0, 0],
          { line: 0.6 },
        ),
      );
      const h = k.group(b, [0, 2.85, 0]);
      k.add(h, "box", C.mag, [0, 0, 0], [2.1, 1.3, 1.3]);
      k.add(h, "box", C.ink, [0, 0, 0.6], [1.7, 0.85, 0.16]);
      for (const x of [-0.42, 0.42])
        k.add(h, "ball", C.yel, [x, 0.06, 0.7], [0.4, 0.44, 0.14], [0, 0, 0], { line: 0 });
      k.add(h, "cap", C.yel, [0, -0.26, 0.7], [0.07, 0.3, 0.07], [0, 0, Math.PI / 2], { line: 0 });
      k.add(h, "cyl", C.ink, [0, 0.85, 0], [0.1, 0.5, 0.1]);
      const bulb = k.add(h, "ball", C.red, [0, 1.15, 0], 0.36);
      k.add(b, "cyl", C.ink, [0, 2.15, 0], [0.5, 0.25, 0.5]);
      for (const x of [-0.5, 0.5]) {
        k.add(b, "cap", C.ink, [x, 0.4, 0], [0.34, 0.3, 0.34]);
        k.add(b, "ball", C.mag, [x, 0.12, 0.15], [0.7, 0.36, 0.95]);
      }
      fists(k, b, C.yel, 1, 1.5);
      hero(k, r.main, font, [-1.55, 0, 0.5], 0.72, "point");
      r.tick = (t, _d, hit) => {
        bars.forEach((q, i) => {
          const v = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.9 + i * 1.3)) + hit * 0.2;
          q.scale.y = v;
          q.position.y = 0.98 + v / 2;
        });
        h.rotation.z = Math.sin(t * 1.3) * 0.06;
        h.rotation.y = Math.sin(t * 0.7) * 0.18;
        bulb.scale.setScalar(0.34 + Math.max(0, Math.sin(t * 5)) * 0.08);
      };
    },
  },
  {
    colors: [C.red, "#ff8a5c", C.sky],
    word: "SHIPPED!",
    build(k, r, font) {
      // Delivo: globe and parcels
      const gl = k.group(r.main, [0.6, 2.45, -0.2]);
      k.add(gl, "ball", C.cyan, [0, 0, 0], 2.7);
      const land: V3[] = [
        [0.4, 0.5, 1.1],
        [-0.9, 0.2, 0.9],
        [1.15, -0.4, 0.5],
        [-0.2, -0.7, 1.05],
        [-0.6, 0.9, -0.8],
        [0.7, 0, -1.2],
        [-1.2, -0.3, -0.4],
      ];
      land.forEach((p, i) => {
        const v = new THREE.Vector3(...p).setLength(1.36);
        k.add(
          gl,
          "ball",
          C.green,
          [v.x, v.y, v.z],
          [0.95 - (i % 3) * 0.2, 0.75, 0.5],
          [-Math.asin(v.y / 1.4), Math.atan2(v.x, v.z), 0],
          { line: 0.6 },
        );
      });
      const orbit = k.group(r.main, [0.6, 2.45, -0.2], 1, [0.35, 0, -0.25]);
      [C.yel, C.mag, C.paper].forEach((c, i) => {
        const a = (i / 3) * 6.28;
        const g = k.group(orbit, [Math.cos(a) * 1.95, 0, Math.sin(a) * 1.95]);
        parcel(k, g, [0, 0, 0], [0.55, 0.45, 0.5], c === C.yel ? C.paper : c);
      });
      parcel(k, r.main, [0.6, 0.45, 0], [1.6, 0.9, 1.5], C.grey, 0.2);
      parcel(k, r.main, [1.9, 0.3, 0.6], [0.7, 0.6, 0.7], C.mag, -0.3);
      hero(k, r.main, font, [-1.45, 0, 0.6], 0.76, "stand");
      r.tick = (t, _d, hit) => {
        gl.rotation.y = t * 0.35 + hit * 2;
        orbit.rotation.y = -t * 0.6;
        orbit.children.forEach((c) => (c.rotation.y = t));
      };
      star(k, r, 1, [3.2, 2.8, -8.8]);
    },
  },
  {
    colors: ["#5a3fa0", C.mag, C.cyan],
    word: "KRAK!",
    build(k, r) {
      // The Untouchable Mainframe
      const m = r.main;
      k.add(m, "box", C.grey, [0, 2, 0], [2.9, 3.9, 1.6]);
      k.add(m, "box", C.blue, [0, 3.55, 0.1], [3.15, 0.75, 1.75]);
      const reels = [-0.72, 0.72].map((x) => {
        const g = k.group(m, [x, 3.55, 1.02]);
        k.add(g, "cyl", C.yel, [0, 0, 0], [0.66, 0.12, 0.66], [Math.PI / 2, 0, 0]);
        k.add(g, "cyl", C.red, [0, 0, 0.05], [0.16, 0.12, 0.16], [Math.PI / 2, 0, 0], { line: 0.5 });
        for (let i = 0; i < 3; i++)
          k.add(
            g,
            "ball",
            C.ink,
            [Math.cos(i * 2.09) * 0.17, Math.sin(i * 2.09) * 0.17, 0.07],
            0.13,
            [0, 0, 0],
            { line: 0 },
          );
        return g;
      });
      face(k, r, m, [0, 2.25, 0.86], 1.12);
      for (let i = 0; i < 10; i++)
        k.add(
          m,
          "box",
          [C.red, C.yel, C.green][i % 3],
          [-1.05 + (i % 5) * 0.52, 0.85 - Math.floor(i / 5) * 0.4, 0.82],
          [0.3, 0.2, 0.12],
          [0, 0, 0],
          { line: 0.6 },
        );
      for (let i = 0; i < 9; i++)
        k.add(
          m,
          "tor",
          C.yel,
          [-1.6 + i * 0.4, 1.32 - Math.sin((i / 8) * Math.PI) * 0.22, 1.02],
          [0.5, 0.36, 0.5],
          [i % 2 ? 1.2 : 0, 0, 0],
          { line: 0.7 },
        );
      const a = fists(k, m, C.grey, 1.55, 2.1);
      r.tick = (t) => {
        reels.forEach((g) => (g.rotation.z = -t * 2));
        a.forEach((g, i) => (g.position.y = 2.1 + Math.sin(t * 3 + i * 3) * 0.16));
      };
      star(k, r, 2, [-3.1, 2.6, -8.8]);
    },
  },
  {
    colors: [C.green, "#8fe0a0", C.white],
    word: "CLICK!",
    build(k, r) {
      // The Locked Clinic
      const m = r.main;
      k.add(m, "box", C.white, [0, 1.75, -0.2], [3.3, 3.4, 1.6]);
      k.add(m, "box", C.red, [0, 3.5, -0.2], [3.6, 0.3, 1.9]);
      k.add(m, "box", C.red, [0, 4.1, 0], [0.34, 1, 0.3]);
      k.add(m, "box", C.red, [0, 4.1, 0.02], [1, 0.34, 0.32]);
      for (const x of [-1.25, 1.25])
        for (const y of [2.8, 0.75]) {
          k.add(m, "box", C.cyan, [x, y, 0.62], [0.5, 0.62, 0.1]);
          for (const q of [-0.12, 0.12])
            k.add(m, "cyl", C.ink, [x + q, y, 0.72], [0.06, 0.62, 0.06], [0, 0, 0], { line: 0 });
        }
      const lock = k.group(m, [0, 1.35, 0.95]);
      const sh = k.add(lock, "tor", C.grey, [0, 0.95, 0], [1.5, 1.7, 1.5]);
      k.add(lock, "box", C.yel, [0, 0, 0], [2.05, 1.75, 0.7]);
      face(k, r, lock, [0, 0.12, 0.4], 0.92, "zip");
      const a = fists(k, m, C.white, 1.7, 1.7);
      r.tick = (t, _d, hit) => {
        lock.rotation.z = Math.sin(t * 1.6) * 0.05;
        sh.position.y = 0.95 + hit * 0.4;
        a.forEach((g, i) => (g.position.y = 1.7 + Math.sin(t * 2.6 + i * 3) * 0.14));
      };
    },
  },
  {
    colors: [C.yel, C.red, C.mag],
    word: "ZAP!",
    build(k, r) {
      // The Flash Crowd
      const m = r.main;
      k.add(m, "bolt", C.yel, [0, 2.6, 0], [2.4, 2, 1.8]);
      face(k, r, m, [0.05, 2.75, 0.42], 1.05);
      const crowd: THREE.Group[] = [];
      const col = [C.cyan, C.mag, C.white, C.blue, C.red];
      for (let i = 0; i < 13; i++) {
        const row = i < 6 ? 0 : 1,
          g = k.group(m, [row ? -2.1 + (i - 6) * 0.7 : -1.75 + i * 0.7, 0, row ? 1.05 : 0.35]);
        k.add(g, "cap", col[i % 5], [0, 0.32, 0], [0.42, 0.3, 0.4]);
        k.add(g, "ball", i % 2 ? C.skin : "#8a5a38", [0, 0.86, 0], 0.4);
        k.add(g, "box", C.paper, [0.22, 0.28, 0.24], [0.26, 0.3, 0.14], [0, 0, 0], { line: 0.7 });
        crowd.push(g);
      }
      r.tick = (t, _d, hit) =>
        crowd.forEach((g, i) => {
          g.position.y = Math.abs(Math.sin(t * 4 + i * 1.7)) * (0.18 + hit * 0.7);
        });
    },
  },
  {
    colors: [C.cyan, C.blue, C.yel],
    word: "WHAM!",
    build(k, r, font) {
      // The Endless Queue
      const m = r.main,
        seg: THREE.Object3D[] = [],
        N = 15;
      for (let i = N; i > 0; i--) {
        const a = i / N;
        const g = k.group(m, [
          Math.sin(i * 0.72) * (0.5 + a * 1.55),
          0.42 + Math.max(0, 2.6 - i * 0.75),
          -i * 0.2 + 0.6,
        ]);
        k.add(g, "ball", i % 2 ? C.mag : C.yel, [0, 0, 0], 1.15 - a * 0.4);
        if (i > 3 && i % 2) {
          k.add(g, "cap", C.white, [0, 0.62, 0], [0.26, 0.2, 0.26]);
          k.add(g, "ball", C.skin, [0, 0.98, 0], 0.3);
        }
        seg.push(g);
      }
      const h = k.group(m, [0, 3.2, 0.9]);
      k.add(h, "ball", C.mag, [0, 0, 0], [2.3, 1.7, 1.6]);
      face(k, r, h, [0, 0.12, 0.72], 1);
      const tk = k.group(h, [0.75, -0.75, 1], 1, [0, 0, -0.3]);
      k.add(tk, "box", C.yel, [0, 0, 0], [1.1, 0.5, 0.06]);
      k.decal(tk, text(k, font, "1,000,001", 256, 96), 0.95, 0.36, [0, 0, 0.05]);
      r.tick = (t) => {
        seg.forEach(
          (g, i) => (g.position.x = Math.sin((N - i) * 0.72 + t * 0.9) * (0.5 + ((N - i) / N) * 1.55)),
        );
        h.position.x = Math.sin(t * 0.9) * 0.3;
        h.rotation.z = Math.sin(t * 1.1) * 0.1;
      };
      star(k, r, 3, [3.1, 2.7, -8.8]);
    },
  },
  {
    colors: [C.pink, C.mag, C.ink],
    word: "BLOCKED!",
    build(k, r) {
      // The Second Block
      const m = r.main;
      k.add(m, "box", C.sky, [-1.5, 1, -1.8], [1.9, 1.9, 1.9], [0, 0.5, 0]);
      const cu = k.group(m, [0.15, 1.9, 0]);
      k.add(cu, "box", C.cyan, [0, 0, 0], [2.9, 2.9, 2.4]);
      for (const x of [-1.2, 1.2]) for (const y of [-1.2, 1.2]) k.add(cu, "ball", C.yel, [x, y, 1.2], 0.32);
      face(k, r, cu, [0, 0.12, 1.24], 1.2);
      const links = [0, 1, 2].map((i) =>
        k.add(
          m,
          "tor",
          C.yel,
          [-1 + i * -0.45, 2.1 - i * 0.4, -0.6 - i * 0.4],
          [0.9, 0.7, 0.9],
          [i % 2 ? 1.4 : 0, 0.8, 0],
        ),
      );
      const w = k.group(m, [1.35, 3.85, 0.5]);
      k.add(w, "cyl", C.white, [0, 0, 0], [1.05, 0.24, 1.05], [Math.PI / 2, 0, 0]);
      k.add(w, "tor", C.red, [0, 0, 0.1], 1.05);
      k.add(w, "box", C.red, [0, 0.68, 0], [0.24, 0.26, 0.2]);
      const hand = k.group(w, [0, 0, 0.18]);
      k.add(hand, "box", C.ink, [0, 0.18, 0], [0.09, 0.42, 0.05], [0, 0, 0], { line: 0 });
      const a = fists(k, cu, C.cyan, 1.5, -0.2, 0.7);
      r.tick = (t) => {
        hand.rotation.z = -Math.floor(t * 4) * 0.52;
        links.forEach((l, i) => (l.rotation.z = Math.sin(t + i) * 0.2));
        a.forEach((g, i) => (g.position.y = -0.2 + Math.sin(t * 3 + i * 3) * 0.16));
      };
    },
  },
  {
    colors: ["#fff0a0", C.yel, C.cyan],
    word: "GADGET!",
    build(k, r, font) {
      // the belt
      const m = r.main;
      r.pouches = [];
      const cols = [C.cyan, C.mag, C.red, C.cyan, C.mag];
      // a carousel: our hero in the middle, the belt around him; the open pouch swings to the front
      const ring = k.group(m, [0, 1.3, -1.6]);
      r.ring = ring;
      const strap = k.keep(
        new THREE.LatheGeometry(
          [
            [1.92, -0.28],
            [2.08, -0.28],
            [2.08, 0.28],
            [1.92, 0.28],
            [1.92, -0.28],
          ].map(([x, y]) => new THREE.Vector2(x, y)),
          48,
        ),
      );
      k.add(ring, strap, C.ink, [0, 0, 0], 1, [0, 0, 0], { line: 0 });
      hero(k, m, font, [0, 0.52, -1.6], 0.94, "stand");
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * 0.5,
          g = k.group(ring, [Math.sin(a) * 2.16, -0.12, Math.cos(a) * 2.16], 1, [0, a, 0]);
        const toy = k.group(g, [0, 0.2, 0]),
          lid = k.group(g, [0, 0.52, -0.2]);
        k.add(g, "box", cols[i], [0, 0, 0.1], [0.84, 1.1, 0.62]);
        k.add(lid, "box", cols[i], [0, 0.02, 0.34], [0.92, 0.3, 0.8]);
        k.add(lid, "ball", C.yel, [0, -0.06, 0.76], 0.22);
        if (i === 0) {
          k.add(toy, "box", C.white, [0, 0, 0], [1, 0.8, 0.14]);
          k.add(toy, "box", C.ink, [0, 0.3, 0.06], [0.94, 0.16, 0.1], [0, 0, 0], { line: 0 });
          k.add(toy, "box", C.mag, [-0.2, -0.08, 0.08], [0.36, 0.36, 0.08], [0, 0, 0], { line: 0.5 });
          k.add(toy, "box", C.cyan, [0.24, -0.08, 0.08], [0.32, 0.36, 0.08], [0, 0, 0], { line: 0.5 });
        }
        if (i === 1) k.add(toy, "gear", C.yel, [0, 0, 0], 1);
        if (i === 2)
          for (let j = 0; j < 3; j++)
            k.add(toy, "cyl", j % 2 ? C.white : C.cyan, [0, -0.28 + j * 0.28, 0], [0.8, 0.25, 0.8]);
        if (i === 3)
          for (const [x, y, q] of [
            [-0.3, -0.05, 0.55],
            [0.05, 0.12, 0.75],
            [0.36, -0.06, 0.5],
          ])
            k.add(toy, "ball", C.white, [x, y, 0], [q, q, 0.5]);
        if (i === 4) {
          k.add(toy, "box", C.yel, [0, 0, 0], [0.86, 0.7, 0.5]);
          for (const x of [-0.18, 0.18])
            k.add(toy, "ball", C.ink, [x, 0.05, 0.26], 0.17, [0, 0, 0], { line: 0 });
          k.add(toy, "ball", C.red, [0, 0.52, 0], 0.22);
        }
        r.pouches.push({ lid, toy, up: i ? 0 : 1, v: 0 });
        r.picks.push({ obj: g, kind: "pouch", id: i });
      }
      const st = k.group(m, [0, 0.3, -1.4]);
      k.add(st, "cyl", C.white, [0, 0, 0], [5.3, 0.5, 4.7]);
      k.add(st, "cyl", C.red, [0, 0.24, 0], [5.5, 0.14, 4.9]);
      k.decal(m, text(k, font, "GADGETS", 512, 96, C.ink), 2.4, 0.4, [0, 0.27, 0.98]);
      star(k, r, 4, [3.2, 2.8, -8.8]);
    },
  },
  {
    colors: [C.cyan, C.sky, C.green],
    word: "MAIL!",
    build(k, r, font) {
      // letters page
      const m = r.main;
      k.add(m, "cyl", C.white, [0.75, 0.7, 0], [0.42, 1.4, 0.42]);
      k.add(m, "cyl", C.red, [0.75, 0.1, 0], [1.1, 0.2, 1.1]);
      const b = k.group(m, [0.75, 2.05, 0]);
      const pal = hero(k, m, font, [-1.3, 0, 0.5], 0.82, "wave");
      k.add(b, "box", C.mag, [0, -0.2, 0], [2, 1.1, 2.3]);
      k.add(b, "cyl", C.mag, [0, 0.32, 0], [2, 2.3, 2], [Math.PI / 2, 0, 0]);
      k.add(b, "cyl", C.ink, [0, 0.3, 1.12], [1.7, 0.1, 1.7], [Math.PI / 2, 0, 0], { line: 0 });
      k.add(b, "box", C.ink, [0, -0.2, 1.12], [1.7, 0.95, 0.1], [0, 0, 0], { line: 0 });
      const lid = k.group(b, [0, -0.7, 1.2], 1, [0.5, 0, 0]);
      k.add(lid, "box", C.yel, [0, 0.55, 0], [1.9, 1.1, 0.12]);
      k.add(lid, "cyl", C.yel, [0, 1.05, 0], [1.9, 0.12, 1.9], [Math.PI / 2, 0, 0]);
      k.add(lid, "box", C.ink, [0, 1.2, 0.1], [0.9, 0.14, 0.06], [0, 0, 0], { line: 0 });
      k.decal(lid, text(k, font, "LETTERS", 256, 96), 1.4, 0.5, [0, 0.72, 0.1]);
      const flag = k.group(b, [1.06, 0.2, 0.2]);
      k.add(flag, "box", C.yel, [0.06, 0.5, 0], [0.1, 1.2, 0.14]);
      k.add(flag, "box", C.yel, [0.06, 0.95, -0.3], [0.1, 0.42, 0.62]);
      const env = [0, 1, 2, 3].map((i) => {
        const g = k.group(r.group);
        k.add(g, "box", C.white, [0, 0, 0], [1.05, 0.7, 0.07]);
        k.add(g, "box", C.cyan, [-0.22, 0.12, 0.04], [0.6, 0.07, 0.04], [0, 0, -0.6], { line: 0 });
        k.add(g, "box", C.cyan, [0.22, 0.12, 0.04], [0.6, 0.07, 0.04], [0, 0, 0.6], { line: 0 });
        k.add(g, "ball", C.red, [0, -0.05, 0.05], [0.2, 0.2, 0.06], [0, 0, 0], { line: 0.5 });
        return g;
      });
      r.tick = (t, _d, hit) => {
        lid.rotation.x = 0.12 + hit * 1.5;
        pal.R.rotation.z = 2.55 + Math.sin(t * 5) * 0.22 + hit * 0.2;
        pal.head.rotation.y = 0.2 + Math.sin(t * 0.9) * 0.15;
        flag.rotation.x = Math.sin(t * 2) * 0.08 - hit * 0.6;
        env.forEach((g, i) => {
          const a = t * 0.45 + i * 1.57;
          g.position.set(
            0.5 + Math.cos(a) * 2,
            1.75 + Math.sin(t * 1.3 + i) * 0.3 + hit * 0.8,
            -7.4 + Math.sin(a) * 1.2,
          );
          g.rotation.set(0.1, Math.sin(a) * 0.6, Math.sin(t + i) * 0.3);
        });
      };
      balloon(k, r, font, "HELLO!", [-1.5, 1.65, -6]);
    },
  },
];
