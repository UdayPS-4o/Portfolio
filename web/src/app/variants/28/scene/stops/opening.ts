/* Intro: his name in the middle of an app that has come apart into its layers. About: what he does, as four floors. */
import * as THREE from "three";
import { CAPABILITIES, PERSON } from "../../../_shared/content";
import { CHAPTERS } from "../../../_shared/story";
import { C } from "../look";
import { clamp, damp, ease, hop, pop, type Builder } from "../set";

export const hero: Builder = (k) => {
  const { slab, text, box, word, extrude, plain, edgeOf } = k.look;
  k.floor(17, 13, "#ffd45c", -1);

  const back = k.layer("Window", [0, 4.55, -4.8], [-15, 0, 0], -3.4);
  k.put(
    back,
    slab(13.4, 8.6, {
      color: C.ink,
      d: 0.5,
      r: 0.4,
      ppu: 70,
      paint: (g, w, h) => {
        box(g, 0, 0, w, 92, 0, "#2b2d50");
        [C.tomato, C.sun, C.sky].forEach((c, i) => box(g, 40 + i * 44, 32, 28, 28, 8, c));
        box(g, 220, 22, 620, 48, 12, C.ink);
        text(g, PERSON.site, 246, 56, 28, "#ffffff", 600);
        CHAPTERS.forEach((c, i) => {
          if (i === 3) box(g, 28, 150 + i * 84 - 42, 250, 62, 12, C.tomato);
          text(g, c.title, 50, 150 + i * 84, 34, i === 3 ? C.ink : "#dfe0f5", 650);
        });
        for (let r = 0; r < 6; r++) box(g, 330, 140 + r * 118, w - 370, 90, 14, "#2b2d50");
        void h;
      },
    }),
  );

  const map = k.layer("Map", [1.5, 4.95, -2.9], [14, 1, 0], -1.9);
  const mapSlab = k.put(
    map,
    slab(8.6, 5.7, {
      color: C.sky,
      d: 0.4,
      r: 0.35,
      paint: (g, w, h) => {
        g.save();
        g.translate(w / 2, h / 2);
        g.rotate(-0.22);
        g.fillStyle = "#b9e2ff";
        for (let a = -6; a < 6; a++)
          for (let b = -5; b < 5; b++) if ((a * 7 + b * 5) % 4) g.fillRect(a * 118 + 8, b * 96 + 8, 100, 78);
        box(g, -700, -20, 1400, 34, 0, "#ffffff");
        box(g, 80, -600, 30, 1200, 0, "#ffffff");
        g.restore();
      },
    }),
  );
  k.hit(mapSlab);
  const pinShape = new THREE.Shape();
  pinShape.absarc(0, 0.55, 0.42, -0.62, Math.PI + 0.62, false);
  pinShape.lineTo(0, -0.28);
  const hole = new THREE.Path();
  hole.absarc(0, 0.55, 0.16, 0, Math.PI * 2, true);
  pinShape.holes.push(hole);
  const pinGeo = extrude(pinShape, 0.26, 12);
  k.look.own.push(pinGeo);
  const pins = (
    [
      [-1.2, 1.4, C.tomato],
      [0.7, 0.3, C.ink],
      [2.1, 1, C.sun],
      [0.5, 1.9, C.white],
    ] as const
  ).map(([x, y, c]) => {
    const m = new THREE.Mesh(pinGeo, [plain(c), plain(edgeOf(c))]);
    m.castShadow = true;
    k.put(map, m, x, y, 0.55);
    k.hit(m);
    return m;
  });

  const cards = k.layer("Cards", [0, 0, -1.1], [-13, 3, 0], -0.6);
  const list = k.put(
    cards,
    slab(3.5, 4.5, {
      d: 0.32,
      paint: (g, w) => {
        text(g, "Orders", 30, 62, 42, C.ink, 800);
        for (let i = 0; i < 5; i++) {
          box(g, 28, 96 + i * 68, 46, 46, 10, [C.tomato, C.sky, C.sun, C.sky, C.tomato][i]);
          box(g, 92, 104 + i * 68, 130 + ((i * 37) % 60), 13, 6, C.ink);
          box(g, 92, 126 + i * 68, 90 + ((i * 53) % 50), 10, 5, "#c9c6da");
          box(g, w - 62, 110 + i * 68, 34, 20, 10, i % 2 ? "#dedbea" : C.blue);
        }
      },
    }),
    -4.7,
    5.6,
    0,
  );
  k.hit(list);
  const chart = k.put(cards, slab(3.7, 2.8, { color: C.paper, d: 0.32 }), 6.4, 7.75, 0.2);
  k.hit(chart);
  const bars = [0.7, 1.25, 0.95, 1.6, 2.05].map((h, i) => {
    const m = slab(0.44, 1, { color: [C.sky, C.blue, C.sky, C.blue, C.tomato][i], d: 0.34, r: 0.08 });
    m.userData.h = h;
    k.put(cards, m, 5.05 + i * 0.66, 7, 0.5);
    return m;
  });

  const letters = k.layer("Name", [-0.5, 1.55, 0.9], [0, -1, 0], 0.6);
  const name = word("UDAY", 3.1, 0.95, C.tomato, 0.03);
  name.forEach((m, i) => {
    const x = m.position.x;
    k.put(letters, m, x, 0, 0);
    m.userData.side = i < 2 ? -1 : 1;
    k.hit(m);
  });
  const slots = name.map((m) => m.position.x);

  const front = k.layer("Buttons", [0, 0, 2.5], [0, -7, 0], 1.7);
  const button = k.put(
    front,
    slab(4.3, 1.15, {
      color: C.blue,
      d: 0.5,
      r: 0.3,
      paint: (g, w, h) => text(g, "See projects", w / 2, h / 2 + 18, 52, C.white, 750, "center"),
    }),
    1.4,
    0.95,
    0,
  );
  const press = k.hit(button, () => k.go("projects"));
  let clicked = -1;
  const toast = k.put(
    front,
    slab(3.9, 1.2, {
      d: 0.3,
      r: 0.28,
      paint: (g, w, h) => {
        box(g, 20, 20, 80, h - 40, 18, C.tomato);
        g.strokeStyle = "#fff";
        g.lineWidth = 11;
        g.lineCap = g.lineJoin = "round";
        g.beginPath();
        g.moveTo(42, h / 2 + 2);
        g.lineTo(56, h / 2 + 16);
        g.lineTo(80, h / 2 - 14);
        g.stroke();
        text(g, "5 projects inside", 120, h / 2 + 13, 37, C.ink, 750, "left", w - 140);
      },
    }),
    -3.7,
    1.05,
    0.2,
  );
  k.hit(toast);

  /* the giant cursor: it goes where the visitor points */
  const tip = k.layer("Pointer", [0, 0, 3.6], [0, 6, 6], 2.4);
  const arrow = new THREE.Shape();
  arrow.moveTo(0, 0);
  for (const [x, y] of [
    [0, -1.72],
    [0.42, -1.34],
    [0.72, -1.98],
    [1.02, -1.84],
    [0.74, -1.22],
    [1.28, -1.18],
  ])
    arrow.lineTo(x, y);
  const arrowGeo = extrude(arrow, 0.34);
  k.look.own.push(arrowGeo);
  const cursor = new THREE.Mesh(arrowGeo, [plain(C.white), plain(C.ink)]);
  cursor.castShadow = true;
  k.put(tip, cursor, 3, 2, 0);
  const goal = new THREE.Vector2(3, 2);

  return {
    cam: { at: [0.1, 4.5, -0.8], az: -0.52, el: 0.17, w: 17, h: 11 },
    tall: { at: [0, 4.4, -0.8], az: -0.42, el: 0.17, w: 15, h: 10.2 },
    update(dt, t, on, p) {
      const wide = k.reduced ? 0 : 1;
      bars.forEach((b, i) => {
        const h = b.userData.h * (0.86 + 0.14 * wide * Math.sin(t * 1.5 + i * 1.1));
        b.scale.y = h;
        b.position.y = 6.62 + h / 2;
      });
      pins.forEach(
        (m, i) => (m.position.y = [1.4, 0.3, 1, 1.9][i] + wide * 0.13 * Math.abs(Math.sin(t * 1.7 + i))),
      );
      // someone who points leads the cursor; otherwise it wanders between the button and the name
      if (on && (p.x || p.y)) goal.set(clamp(p.x * 9 - 3, -6, 6), clamp(p.y * 5.4 + 4.6, 2.3, 9.4));
      else {
        // on its own it presses the button every few seconds, and the answer pops up
        const c = t % 7;
        if (c < 2.4) goal.set(2.3, 1.5);
        else goal.set(3.6 + Math.sin(t * 0.55) * 2.2, 4 + Math.sin(t * 0.9) * 1.3);
        if (c > 1.7 && clicked < 0 && !k.reduced) {
          clicked = 0;
          press.v = -6;
        }
        if (c > 3) clicked = -1;
      }
      if (clicked >= 0) clicked += dt;
      cursor.position.z = clicked >= 0 ? -0.55 * hop(clicked, 0, 0.35) : 0;
      if (clicked >= 0) toast.scale.setScalar(0.75 + 0.25 * pop(clicked, 0.1, 0.7));
      if (k.reduced) goal.set(3.4, 2.4);
      cursor.position.x = damp(cursor.position.x, goal.x, 6, dt);
      cursor.position.y = damp(cursor.position.y, goal.y, 6, dt);
      cursor.rotation.z = clamp((goal.x - cursor.position.x) * -0.12, -0.4, 0.4);
      name.forEach((m, i) => {
        const near =
          Math.abs(cursor.position.x - (slots[i] - 0.5)) < 1 &&
          cursor.position.y < 5 &&
          cursor.position.y > 1.4;
        m.position.y = damp(m.position.y, near && on ? 0.32 : 0, 8, dt);
        // the letters step aside for the visitor
        const gone = letters.position.y < 1.5 ? (1.55 - letters.position.y) * 9 : 0;
        m.position.x = slots[i] + m.userData.side * gone;
      });
    },
    probe: () => [cursor.position.x, cursor.position.y],
  };
};

export const about: Builder = (k) => {
  const { slab, text, box } = k.look;
  const W = 9.4,
    D = 6.4,
    colors = [C.white, C.tomato, C.ink, C.sky],
    ink = [C.ink, C.ink, C.white, C.ink];
  k.floor(12, 9, "#ffd06e");
  const floors = CAPABILITIES.map((cap, i) => {
    const g = k.layer(cap.title, [0, 1 + (3 - i) * 2.2, 0], [i % 2 ? 15 : -15, 0, 0], 0);
    const plate = slab(W, D, {
      color: colors[i],
      d: 0.95,
      r: 0.4,
      paint: (p, w, h) => {
        if (cap.id === "product") {
          box(p, 40, 40, 250, h - 80, 26, "#efedf6");
          for (let r = 0; r < 5; r++)
            box(p, 70, 80 + r * 90, 150 + ((r * 41) % 50), 26, 13, r ? "#cbc8dc" : C.ink);
        } else if (cap.id === "automation") {
          for (let x = 1; x < 10; x++) box(p, x * 94 - 3, 20, 6, h - 40, 3, "#e63a1d");
        } else if (cap.id === "reverse") {
          const hex = "0123456789abcdef";
          for (let r = 0; r < 9; r++) {
            let s = "";
            for (let c = 0; c < 17; c++) s += hex[(r * 7 + c * 11) % 16] + hex[(r * 13 + c * 5) % 16] + " ";
            text(p, s, 40, 82 + r * 64, 36, "#7f83b8", 600, "left", w - 80);
          }
        } else {
          box(p, 40, 40, w - 80, h - 80, 26, "#b9e2ff");
          for (let r = 1; r < 6; r++) box(p, 70, 40 + r * 92, w - 140, 5, 2, "#8fd0ff");
        }
      },
    });
    plate.rotation.x = -Math.PI / 2;
    k.put(g, plate);
    // the name stands on the front edge, where it can be read
    k.put(
      g,
      slab(W - 0.6, 0.72, {
        color: colors[i],
        d: 0.06,
        r: 0.1,
        ppu: 110,
        paint: (p, _, h) => text(p, cap.title, 12, h / 2 + 18, 52, ink[i], 750),
      }),
      0,
      0,
      D / 2 + 0.02,
    );
    k.hit(plate, () => k.step(i));
    return g;
  });
  const lay = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    color: string,
    x: number,
    z: number,
    d = 0.3,
    y = 0.62,
  ) => {
    const m = slab(w, h, { color, d });
    m.rotation.x = -Math.PI / 2;
    return k.put(parent, m, x, y, z);
  };
  // product: a screen being put together
  const parts = [
    lay(floors[0], 2.6, 1.7, C.sky, 0.1, -1.7),
    lay(floors[0], 2.6, 1.7, C.sun, 3, -1.7),
    lay(floors[0], 5.5, 0.9, C.tomato, 1.55, 2.1, 0.45),
    lay(floors[0], 5.5, 1.3, C.ink, 1.55, 0.35),
  ];
  // automation: a crowd that moves together
  const crowd = new THREE.InstancedMesh(k.look.slabGeo(0.6, 0.6, 0.6, 0.1), k.look.plain(C.white), 54);
  crowd.castShadow = true;
  floors[1].add(crowd);
  const m4 = new THREE.Matrix4();
  // reverse engineering: rows that have been read
  const read = ["Request", "Session"].map((s, i) => {
    const m = k.look.sign(s, { size: 46, color: i ? C.sun : C.sky, d: 0.3 });
    m.rotation.x = -Math.PI / 2;
    return k.put(floors[2], m, -2.4 + i * 4.4, 0.62, -0.6 + i * 1.9);
  });
  // language models: a question that turns into a chart
  const bars = [0.6, 1, 0.8, 1.3].map((h, i) => {
    const m = slab(0.7, 1, { color: [C.white, C.blue, C.white, C.tomato][i], d: 0.7, r: 0.1 });
    m.userData.h = h;
    return k.put(floors[3], m, 0.6 + i * 0.95, 0.5, -0.4);
  });
  lay(floors[3], 2.7, 1.2, C.tomato, -2.6, -0.9);
  lay(floors[3], 2.1, 0.8, C.white, -2.9, 1.1);

  let wide = 0,
    goal = 0;
  k.run.total = 3.4;
  return {
    cam: { at: [0, 4.6, 0], az: 0.5, el: 0.4, w: 13.4, h: 12.6 },
    tall: { at: [0, 4.3, 0], az: 0.5, el: 0.4, w: 12.4, h: 12.4 },
    act: () => {
      goal = goal ? 0 : 1;
      k.play("slide");
    },
    update(dt, t, on) {
      const r = k.run.t;
      wide = damp(wide, goal, 6, dt);
      if (on && r > 0 && r < 3.3) k.step(k.at(r, [0.2, 0.9, 1.6, 2.3]));
      floors.forEach(
        (g, i) =>
          (k.layers[i].base.y =
            1 + (3 - i) * (2.05 + wide * 0.75) + (k.reduced ? 0 : 0.06 * Math.sin(t * 1.2 + i))),
      );
      parts.forEach((m, i) => (m.position.y = 0.62 + 1.1 * (1 - pop(r, i * 0.2, i * 0.2 + 0.6))));
      for (let i = 0; i < 54; i++) {
        const x = i % 9,
          z = Math.floor(i / 9);
        m4.makeTranslation(
          -3.9 + x * 0.97,
          0.78 + (k.reduced ? 0 : 0.34 * Math.max(0, Math.sin(t * 2.6 - x * 0.45))),
          -2.45 + z * 0.97,
        );
        crowd.setMatrixAt(i, m4);
      }
      crowd.instanceMatrix.needsUpdate = true;
      read.forEach(
        (m, i) => (m.position.y = 0.6 + (k.reduced ? 0 : 0.18 * Math.max(0, Math.sin(t * 1.4 + i * 2)))),
      );
      bars.forEach((b, i) => {
        const h = Math.max(0.05, b.userData.h * ease(r, 1.4 + i * 0.15, 2.2 + i * 0.15));
        b.scale.y = h;
        b.position.y = 0.47 + h / 2;
      });
    },
    probe: () => [wide],
  };
};
