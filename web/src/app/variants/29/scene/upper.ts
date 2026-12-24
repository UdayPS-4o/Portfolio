/* The top of the house: the plant room with five lines of skills, the classroom on the roof, and the sign. */
import * as THREE from "three";
import { EDUCATION, PERSON, SKILLS } from "../../_shared/content";
import { TIMELINE } from "../../_shared/story";
import { Parts, roundRect, type Kit } from "./kit";
import { ease, place, pop, tray, type Room } from "./room";

const INK = "#22302b",
  WHITE = "#fffaf0";

/* -------------------------------------------------------------- Skills --- */
export function skillsRoom(kit: Kit): Room {
  const { group, p } = tray(kit, {
    wall: "#d9d4ef",
    floor: "#8f88c4",
    core: "#2f7d5b",
    name: "Skills",
    side: "both",
  });
  const cols = ["#e4502e", "#3b57a6", "#1f7a5c", "#b8405f", "#a86400"],
    xs = [-5.3, -2.65, 0, 2.65, 5.3];
  const lines = SKILLS.map((g, i) => {
    const x = xs[i],
      c = cols[i];
    // a trunk pipe from the ceiling into a tank
    p.tube(0.24, 0.24, 5.5, x - 1.02, 0.9, -1.2, c)
      .box(1.5, 0.12, 0.1, x, 0.5, -0.12, WHITE)
      .tube(0.34, 0.34, 0.24, x - 1.02, 1.1, -1.2, WHITE);
    p.box(2.35, 1.05, 1.5, x, 0, -0.9, c, { r: 0.22 }).box(2.45, 0.18, 1.6, x, 0.12, -0.9, WHITE, {
      r: 0.05,
    });
    group.add(
      place(
        kit.plate(g.title, {
          size: g.title.length > 16 ? 0.3 : g.title.length > 12 ? 0.35 : 0.46,
          w: 2.4,
          bg: c,
          fg: "#ffffff",
          flat: true,
        }),
        x,
        5.95,
        -1,
      ),
    );
    const tags = g.items.map((name, k) => {
      const y = 5.3 - k * 0.5,
        words = name
          .replace("Android reverse engineering", "Android reverse eng.")
          .replace("API reverse engineering", "API reverse eng.");
      p.tube(0.09, 0.09, 0.5, x - 0.75, y - 0.25, -1.2, c, { rz: Math.PI / 2 });
      const tag = kit.plate(words, {
        size: words.length > 17 ? 0.235 : 0.31,
        w: 1.95,
        bg: "#fffdf6",
        edge: c,
        flat: true,
      });
      group.add(place(tag, x + 0.25, y, -1.1));
      return tag;
    });
    const drops = Array.from({ length: 7 }, () => {
      const m = new Parts().ball(0.3, 0, 0, 0, "#fff1b8").mesh(kit.gloss, false);
      group.add(m);
      return m;
    });
    return { x, tags, drops };
  });
  let upright = false;
  const REST = -1.1;
  p.person(-4, 0, 1.7, { shirt: "#e4502e", ry: 2.7, reach: 1.4 }).person(4, 0, 1.9, {
    shirt: "#f2b92c",
    ry: 3.5,
    reach: 1.4,
  });
  p.box(1.1, 0.9, 0.7, 1.2, 0, 1.8, "#e4502e", { r: 0.08 }).box(0.5, 0.12, 0.12, 1.2, 0.95, 1.8, INK);
  group.add(p.mesh(kit.paint));
  return {
    group,
    length: 3,
    marks: [0],
    notes: [
      [0.1, 330],
      [0.4, 392],
      [0.7, 440],
      [1, 494],
    ],
    narrow(yes) {
      upright = yes;
    },
    pose(s, n) {
      const on = (n - 1) % 5,
        before = n > 1 ? (on + 4) % 5 : -1;
      lines.forEach((l, i) => {
        const run = i === on;
        l.drops.forEach((m, k) => {
          const f = (((s * 1.5 + k / 7) % 1) + 1) % 1,
            v = run && s > 0.05 && s < 2.9;
          m.position.set(l.x - 1.02, 5.4 - f * 4.2, -1.2);
          m.scale.setScalar(v ? 1 : 0.01);
        });
        l.tags.forEach((m, k) => {
          // the open line steps out of the wall and grows until it can be read: one column, or two on a phone
          const v = run
              ? pop(s, 0.25 + k * 0.07, 0.8 + k * 0.07)
              : i === before
                ? 1 - ease(s, k * 0.03, 0.4 + k * 0.03)
                : 0,
            big = upright ? 1.95 : 1.42,
            x = upright
              ? l.tags.length - 1 === k && k % 2 === 0
                ? 0
                : k % 2
                  ? 2.15
                  : -2.15
              : Math.max(-4.9, Math.min(4.9, l.x)),
            y = upright ? 5.35 - Math.floor(k / 2) * 1.12 : 5.5 - k * 0.61;
          m.position.set(
            l.x + 0.25 + (x - l.x - 0.25) * v,
            5.3 - k * 0.5 + (y - 5.3 + k * 0.5) * v,
            REST + v * 3.9,
          );
          m.rotation.y =
            run && s < 2
              ? Math.sin(Math.min(1, Math.max(0, (s - 0.25 - k * 0.07) / 0.55)) * Math.PI) * 0.5
              : 0;
          m.scale.setScalar(1 + v * (big - 1));
        });
      });
    },
  };
}

/* ----------------------------------------------------------- Education --- */
/** A classroom under a glass roof. The board draws his years while the class looks on. */
export function educationRoom(kit: Kit): Room {
  const { group, p } = tray(kit, {
    wall: "#f3e3bf",
    floor: "#d9a05f",
    core: "#7c9a4b",
    name: "Education",
    side: "none",
    back: false,
  });
  // timber frame of the glasshouse
  const post = (x: number, z: number, h: number) => p.slab(0.26, h, 0.26, x, 0, z, WHITE);
  for (const x of [-6.8, -3.4, 0, 3.4, 6.8]) post(x, -3.3, 6.2);
  for (const x of [-6.8, 6.8]) post(x, 3.3, 4.4);
  p.slab(13.9, 0.28, 0.3, 0, 6.1, -3.3, WHITE).slab(13.9, 0.28, 0.3, 0, 4.3, 3.3, WHITE);
  const rl = Math.hypot(6.6, 1.8);
  for (const x of [-6.8, 6.8]) p.slab(0.2, 0.2, rl, x, 5.2, 0, WHITE, { rx: Math.atan2(1.8, 6.6) });
  // the board on its frame
  p.box(9.6, 4.5, 0.2, -1.2, 1.1, -2.7, "#b06f36", { r: 0.06 })
    .box(9.4, 0.14, 0.4, -1.2, 1, -2.5, "#b06f36")
    .slab(9.2, 4.1, 0.02, -1.2, 1.3, -2.595, "#24513f");
  // the teacher and three rows of pupils seen from behind
  p.person(4.9, 0, -1.9, { shirt: "#e4502e", ry: -0.9, reach: 1.7 });
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 4; c++) {
      const x = -5 + c * 2.9 + r * 0.5,
        z = 0.2 + r * 1.9;
      p.box(2, 0.12, 0.7, x, 1, z - 0.6, WHITE)
        .slab(0.1, 1, 0.5, x - 0.8, 0, z - 0.6, "#7c9a4b")
        .slab(0.1, 1, 0.5, x + 0.8, 0, z - 0.6, "#7c9a4b");
      p.person(x, -0.25, z + 0.2, {
        shirt: ["#5fa8d3", "#f2b92c", "#a5476a", "#1f6b52", "#f0715a", "#fffaf0", "#3b57a6", "#f2b92c"][
          r * 4 + c
        ],
        ry: Math.PI,
        reach: 1.1,
      });
      p.box(0.5, 0.08, 0.36, x - 0.3, 1.12, z - 0.62, ["#e4502e", "#fffaf0", "#3b57a6"][(r + c) % 3]);
    }
  // books as tall as a person
  let y = 0;
  ["#e4502e", "#f2b92c", "#1f6b52", "#5fa8d3", "#a5476a"].forEach((c, i) => {
    const h = 0.36 + (i % 2) * 0.1;
    p.box(1.7, h, 1.2, 5.6 + (i % 2) * 0.12, y, 1.9, c, { ry: i * 0.22 - 0.3, r: 0.05 });
    y += h;
  });
  group.add(p.mesh(kit.paint));
  group.add(
    place(kit.plate(EDUCATION.school, { size: 0.8, bg: "#7c9a4b", fg: "#fffaf0" }), -1.2, 6.35, -2.6),
  );
  const glass = new THREE.Mesh(
    kit.keep(new THREE.PlaneGeometry(13.6, rl)),
    kit.keep(
      new THREE.MeshStandardMaterial({
        color: "#dff4f2",
        transparent: true,
        opacity: 0.16,
        roughness: 0.1,
        side: THREE.DoubleSide,
      }),
    ),
  );
  group.add(place(glass, 0, 5.35, 0, { rx: -Math.PI / 2 + Math.atan2(1.8, 6.6) }));
  /* chalk: 2023 to 2027, one bar for each thing he did */
  const from = 2023,
    till = 2027.6;
  const when = (x: string) => {
    const m = x.match(/^(\w{3}) (\d{4})$/);
    return m
      ? +m[2] +
          ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].indexOf(m[1]) /
            12
      : +x;
  };
  const bars = TIMELINE.filter((x) => x.kind !== "project").map((x) => ({
    label: x.label,
    a: when(x.at),
    b: x.to ? when(x.to) + (x.kind === "study" ? 0.55 : 0.09) : 2027.3,
    open: !x.to,
    c: x.kind === "study" ? "#ffe08a" : "#ffb39c",
  }));
  const board = kit.screen(
    9.2,
    4.1,
    (g, W, H, v) => {
      g.fillStyle = "#24513f";
      g.fillRect(0, 0, W, H);
      g.fillStyle = "rgba(255,255,255,.04)";
      for (let i = 0; i < 9; i++)
        g.fillRect(W * ((i * 0.37) % 0.8), H * ((i * 0.23) % 0.9), W * 0.3, H * 0.06);
      const X = (q: number) => W * (0.045 + ((q - from) / (till - from)) * 0.92);
      g.strokeStyle = "#e9f2df";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(X(from), H * 0.17);
      g.lineTo(X(from) + (X(till) - X(from)) * Math.min(1, v * 2 + 0.02), H * 0.17);
      g.stroke();
      g.font = `700 ${H * 0.1}px ${kit.signFont}`;
      for (let q = 2023; q <= 2027; q++) {
        if (v * 2 < (q - 2023) / 5) break;
        g.fillStyle = "#e9f2df";
        g.fillRect(X(q) - 2, H * 0.14, 4, H * 0.06);
        g.fillText(String(q), X(q), H * 0.11);
      }
      bars.forEach((b, i) => {
        const k = Math.min(1, Math.max(0, v * 2.4 - 0.7 - i * 0.28));
        if (!k) return;
        const y = H * (0.25 + i * 0.185),
          x0 = X(b.a),
          w = Math.max(6, (X(b.b) - x0) * k);
        g.fillStyle = b.c;
        roundRect(g, x0, y, w, H * 0.14, 8);
        g.fill();
        g.font = `700 ${H * 0.095}px ${kit.signFont}`;
        const tw = g.measureText(b.label).width;
        const fits = w > tw + 20;
        g.fillStyle = fits ? "#1b3b2e" : "#fffdf6";
        if (k > 0.9)
          g.fillText(
            b.label,
            fits ? x0 + 12 : x0 - tw - 14 > 0 && x0 + w + tw > W ? x0 - tw - 12 : x0 + w + 12,
            y + H * 0.105,
          );
      });
    },
    110,
    0.3,
  );
  group.add(place(board.mesh, -1.2, 3.35, -2.55));
  return {
    group,
    length: 4,
    marks: [0],
    notes: [
      [0.2, 660],
      [0.8, 700],
      [1.5, 740],
      [2.2, 780],
      [2.9, 880],
    ],
    pose(s) {
      board.set(ease(s, 0.1, 3.8));
    },
  };
}

/* ------------------------------------------------------------- Contact --- */
/** The roof: the word in lights, his local time, a phone box, and somebody with a paper plane. */
export function contactRoof(kit: Kit): Room & { clock: (time: string) => void } {
  const { group, p } = tray(kit, {
    wall: "#e4502e",
    floor: "#e9cfa9",
    core: "#e4502e",
    name: "Contact",
    side: "none",
    back: false,
  });
  for (let i = 0; i < 9; i++) p.slab(0.08, 0.02, 6.8, -6 + i * 1.5, 0, 0, "#d9b98c");
  // low parapet
  p.slab(13.9, 0.8, 0.24, 0, 0, -3.3, WHITE).slab(0.24, 0.8, 6.8, 6.85, 0, 0, WHITE);
  // scaffold for the sign
  for (const x of [-4.6, -1.5, 1.6, 4.7])
    p.slab(0.22, 5.2, 0.22, x, 0, -2.4, "#20413a").slab(0.16, 5.6, 0.16, x, 0, -3, "#20413a", { rx: 0.16 });
  p.slab(11.6, 0.2, 0.3, 0, 2.6, -2.35, "#20413a").slab(11.6, 0.2, 0.3, 0, 5.1, -2.35, "#20413a");
  for (let i = 0; i < 6; i++)
    p.slab(0.12, 3.4, 0.12, -4.4 + i * 1.8, 2, -2.4, "#20413a", { rz: i % 2 ? 0.8 : -0.8 });
  // phone box
  const bx = 5.2,
    bz = 0.9;
  p.box(1.9, 0.24, 1.9, bx, 0, bz, "#b5341a")
    .box(1.9, 0.6, 1.9, bx, 3.5, bz, RED, { r: 0.12 })
    .box(1.6, 0.24, 1.6, bx, 4.05, bz, RED, { r: 0.1 });
  for (const x of [-0.85, 0.85])
    for (const z of [-0.85, 0.85]) p.box(0.2, 3.4, 0.2, bx + x, 0.2, bz + z, RED);
  for (let k = 0; k < 4; k++)
    p.slab(1.6, 0.07, 0.07, bx, 0.9 + k * 0.7, bz - 0.85, RED).slab(
      0.07,
      0.07,
      1.6,
      bx + 0.85,
      0.9 + k * 0.7,
      bz,
      RED,
    );
  p.box(0.6, 0.9, 0.24, bx, 1.5, bz - 0.65, INK).person(bx, 0.24, bz + 0.05, { shirt: "#fff2cf", ry: 0.2 });
  // the thrower on a crate, two chairs and a table
  p.box(1.4, 0.7, 1.4, -4.9, 0, 1.6, "#c98f55", { r: 0.06 }).person(-4.9, 0.7, 1.6, {
    shirt: "#f2b92c",
    ry: 0.9,
    reach: 2,
  });
  p.box(1.5, 0.14, 1.1, 0.8, 1.05, 1.4, WHITE)
    .slab(0.16, 1.05, 0.16, 0.8, 0, 1.4, WHITE)
    .person(-0.6, 0, 1.4, { shirt: "#5fa8d3", ry: 1.4, reach: 1 });
  // a letterbox beside the crate
  p.box(1, 1.5, 0.8, -2.7, 0, 0.2, "#3b57a6", { r: 0.2 }).slab(0.6, 0.1, 0.06, -2.7, 1.1, 0.6, INK);
  group.add(p.mesh(kit.paint));
  group.add(place(kit.plate(PERSON.phone, { size: 0.42, bg: "#fffaf0", w: 3.2 }), bx - 0.4, 4.95, bz + 0.4));
  // bulbs on a line along the front edge
  const bulbs = new Parts();
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    bulbs.ball(0.13, -6.4 + k * 12.6, 3.4 - Math.sin(Math.PI * k) * 0.9 + k * 1, 3.1, "#ffe08a");
  }
  const glowing = kit.solid("#ffe08a", { emissive: "#ffc34d", emissiveIntensity: 0.9 });
  group.add(bulbs.mesh(glowing, false));
  const lamp = kit.solid("#fff3cf", { emissive: "#ffcf6b", emissiveIntensity: 0.85, roughness: 0.4 });
  const word = kit.letters("CONTACT", 2.2, 0.5, lamp, 1.02);
  word.group.position.set(0.05, 5.4, -2.5);
  group.add(word.group);
  let time = "";
  const board = kit.screen(
    10.2,
    2,
    (g, W, H) => {
      g.fillStyle = "#17352b";
      g.fillRect(0, 0, W, H);
      g.fillStyle = "#ffe9b0";
      g.textBaseline = "middle";
      g.font = `800 ${H * 0.4}px ${kit.signFont}`;
      g.fillText(PERSON.email, W * 0.03, H * 0.3);
      g.font = `700 ${H * 0.25}px ${kit.signFont}`;
      g.fillStyle = "#9fe0c4";
      g.fillText(`${PERSON.location}  ${time}`, W * 0.03, H * 0.74);
    },
    90,
    0.7,
  );
  group.add(place(board.mesh, 0, 3.9, -2.16));
  // the plane
  const shape = new THREE.BufferGeometry();
  const V = [
    0, 0, 1.1, -0.75, 0.22, -0.7, 0, 0, -0.7, 0, 0, 1.1, 0, 0, -0.7, 0.75, 0.22, -0.7, 0, 0, 1.1, 0, -0.34,
    -0.6, 0, 0, -0.7,
  ];
  shape.setAttribute("position", new THREE.Float32BufferAttribute(V, 3));
  shape.computeVertexNormals();
  kit.keep(shape);
  const plane = new THREE.Mesh(
    shape,
    kit.solid("#fffdf6", {
      side: THREE.DoubleSide,
      roughness: 0.8,
      emissive: "#fffdf6",
      emissiveIntensity: 0.2,
    }),
  );
  plane.castShadow = true;
  group.add(plane);
  const loop = new THREE.CatmullRomCurve3(
    [
      [-4.4, 3.1, 2.2],
      [-1, 5, 5],
      [4, 6.4, 5],
      [7.6, 8.6, 1],
      [4, 9.8, -3.5],
      [-3, 8.6, -4.2],
      [-7.6, 6.4, -1],
      [-7, 4, 3.4],
      [-5.6, 3.2, 3],
      [-4.4, 3.1, 2.2],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  loop.getPointAt(0);
  const ahead = new THREE.Vector3();
  return {
    group,
    length: 5.5,
    marks: [0],
    notes: [
      [0.1, 520],
      [0.4, 660],
      [5.2, 390],
    ],
    clock(v) {
      if (v === time) return;
      time = v;
      board.set(0, true);
    },
    pose(s, n, t) {
      const k = Math.min(1, s / 5.5),
        f = k * k * (3 - 2 * k);
      loop.getPointAt(f, plane.position);
      loop.getPointAt(Math.min(1, f + 0.02), ahead);
      if (k > 0.01 && k < 0.985) {
        group.localToWorld(ahead);
        plane.lookAt(ahead);
        plane.rotateZ(Math.sin(k * 9) * 0.5);
      } else {
        plane.rotation.set(-0.3, 0.9, 0);
        plane.position.y += Math.sin(t * 2) * 0.05;
      }
      word.items.forEach((m, i) => {
        const h = Math.max(0, Math.sin(s * 7 - i * 0.7)) * (s < 1.6 && s > 0 ? 0.25 : 0);
        m.position.y = h;
      });
      void n;
    },
  };
}
const RED = "#e4502e";
