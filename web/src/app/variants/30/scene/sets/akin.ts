/* Akin: a party pack. Four cities stand around a phone; a booking flies out of a city and lands in the app as a ticket. */
import * as THREE from "three";
import { INK } from "../kit";
import { createFlight, createSequence, createStage } from "../stage";
import type { Ctx, StageSet } from "../types";

const CITIES = ["Delhi", "Mumbai", "New York", "Dubai"];
const COLORS = ["#ffd23e", "#19c6b0", "#2b4bff", "#ff7a3d"];

export function createAkin({ kit, sound, step }: Ctx): StageSet {
  const stage = createStage(kit, {
    floor: "#ff5ba6",
    wall: "#ff7ab8",
    word: { text: "AKIN", ink: "#ff9fcd", span: [0.27, 0.73] },
  });
  const { mat, box, cyl, mesh, keep, tag, print, words, round } = kit;
  const cream = mat("#fff3dc", 0.6),
    sand = mat("#ffd9a0", 0.6);

  const arched = (
    w: number,
    h: number,
    aw: number,
    ah: number,
    depth: number,
    extra: [number, number, number][] = [],
  ) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h);
    s.lineTo(-w / 2, h);
    s.closePath();
    for (const [x, hw, hh] of [[0, aw, ah] as [number, number, number], ...extra]) {
      const p = new THREE.Path();
      p.moveTo(x - hw / 2, 0.01);
      p.lineTo(x + hw / 2, 0.01);
      p.lineTo(x + hw / 2, hh - hw / 2);
      p.absarc(x, hh - hw / 2, hw / 2, 0, Math.PI, false);
      p.closePath();
      s.holes.push(p);
    }
    const g = keep(
      new THREE.ExtrudeGeometry(s, {
        depth,
        bevelEnabled: true,
        bevelSize: 0.04,
        bevelThickness: 0.04,
        bevelSegments: 2,
        curveSegments: 18,
      }),
    );
    g.translate(0, 0, -depth / 2);
    return g;
  };
  const landmark = [
    () => {
      const g = new THREE.Group(); // India Gate
      g.add(
        mesh(arched(2.1, 2.7, 0.95, 2.1, 0.9), sand),
        box(2.4, 0.22, 1.2, cream, 0, 2.72, 0, 0.05),
        box(1.9, 0.3, 0.95, sand, 0, 2.94, 0, 0.05),
        box(1.4, 0.24, 0.75, cream, 0, 3.24, 0, 0.05),
        cyl(0.36, 0.48, 0.2, sand, 0, 3.48, 0),
      );
      return g;
    },
    () => {
      const g = new THREE.Group(); // Gateway of India
      g.add(
        mesh(
          arched(3, 2.1, 0.95, 1.75, 0.95, [
            [-1.05, 0.5, 1.15],
            [1.05, 0.5, 1.15],
          ]),
          sand,
        ),
        box(3.2, 0.2, 1.15, cream, 0, 2.12, 0, 0.05),
        box(1.7, 0.4, 0.95, sand, 0, 2.3, 0, 0.05),
      );
      for (const x of [-0.8, 0.8])
        for (const z of [-0.38, 0.38]) {
          const dome = mesh(keep(new THREE.SphereGeometry(0.2, 18, 12)), cream, x, 3.22, z);
          dome.scale.y = 1.25;
          g.add(cyl(0.15, 0.17, 0.5, sand, x, 2.65, z, 16), dome);
        }
      return g;
    },
    () => {
      const g = new THREE.Group(); // Empire State
      const win = kit.texture(64, 128, (c, W, H) => {
        c.fillStyle = "#e9efff";
        c.fillRect(0, 0, W, H);
        c.fillStyle = "#5f7dff";
        for (let y = 0; y < 10; y++) for (let x = 0; x < 5; x++) c.fillRect(6 + x * 12, 5 + y * 12.4, 6, 8);
      });
      const m = keep(new THREE.MeshStandardMaterial({ map: win.tex, roughness: 0.4 }));
      g.add(
        box(1.7, 1.1, 1.4, m, 0, 0, 0, 0),
        box(1.25, 2.2, 1.05, m, 0, 1.1, 0, 0),
        box(0.85, 1, 0.75, m, 0, 3.3, 0, 0),
        box(0.45, 0.4, 0.4, cream, 0, 4.3, 0, 0.04),
        cyl(0.02, 0.09, 1, "#c4ccd6", 0, 4.7, 0, 10),
      );
      return g;
    },
    () => {
      const g = new THREE.Group(); // Burj Khalifa
      const steel = mat("#dff3ff", 0.18, 0.55);
      const R = [0.6, 0.5, 0.4, 0.3, 0.2],
        H = [1.1, 1.1, 1.05, 0.95, 0.8];
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3 + 0.5;
        let y = 0;
        R.forEach((r, i) => {
          g.add(
            cyl(
              r * 0.72,
              r * 0.74,
              H[i] * (1 + k * 0.09),
              steel,
              Math.cos(a) * r * 0.62,
              y,
              Math.sin(a) * r * 0.62,
              16,
            ),
          );
          y += H[i] * 0.98;
        });
      }
      g.add(cyl(0.02, 0.12, 1.5, steel, 0, 4.7, 0, 10));
      return g;
    },
  ];
  const spots: [number, number][] = [
    [-6.6, 1.7],
    [-4.7, -3],
    [4.7, -3],
    [6.6, 1.7],
  ];
  const cities = spots.map(([x, z], i) => {
    const g = new THREE.Group(),
      pad = box(3.3, 0.3, 2.7, COLORS[i], 0, 0, 0, 0.14),
      lm = landmark[i]();
    lm.position.y = 0.3;
    lm.position.z = -0.25;
    const name = tag(CITIES[i], { size: 0.56, bg: "#fff" });
    name.position.set([0, 0.75, -0.75, 0][i], 0.3, 1.12);
    g.add(pad, lm, name);
    g.position.set(x, 0, z);
    g.scale.setScalar(1.12);
    g.userData.act = () => act(i);
    stage.add(g, 0.2 + i * 0.2);
    return { g, lm, v: 0, y: 0 };
  });

  // the phone and its app
  type Screen = "map" | "book" | "ticket" | "update";
  let screen: Screen = "map",
    city = 0,
    note = 0;
  const phone = new THREE.Group();
  phone.position.set(0, 0, 1.4);
  phone.scale.setScalar(0.94);
  phone.rotation.x = -0.1;
  phone.add(box(3.5, 6.7, 0.42, mat("#17172b", 0.22, 0.4), 0, 0, 0, 0.34));
  const pins = [
    [0.2, 0.3],
    [0.32, 0.62],
    [0.72, 0.36],
    [0.8, 0.68],
    [0.5, 0.48],
  ];
  const paint = (c: CanvasRenderingContext2D, W: number, H: number) => {
    round(c, 0, 0, W, H, 44, "#fff8ef");
    c.save();
    c.beginPath();
    c.roundRect(0, 0, W, H, 44);
    c.clip();
    words(c, "Akin", 34, 62, 50, "#ff3f93");
    if (screen === "map" || screen === "update") {
      round(c, 24, 112, W - 48, H - 250, 26, "#cdeee4");
      c.strokeStyle = "#fff";
      c.lineWidth = 14;
      c.beginPath();
      c.moveTo(30, 260);
      c.lineTo(W - 30, 200);
      c.moveTo(130, 116);
      c.lineTo(190, H - 150);
      c.moveTo(24, H * 0.6);
      c.lineTo(W - 24, H * 0.7);
      c.stroke();
      pins.forEach(([x, y], i) => {
        c.fillStyle = COLORS[i % 4];
        c.beginPath();
        c.arc(x * W, 100 + y * (H - 250), 27, 0, 7);
        c.fill();
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(x * W, 92 + y * (H - 250), 9, 0, 7);
        c.arc(x * W, 114 + y * (H - 250), 14, Math.PI, 0);
        c.fill();
      });
      round(c, 24, H - 118, W - 48, 90, 24, INK);
      words(c, screen === "map" ? "Find members" : "Updated", W / 2, H - 71, 38, "#fff", { align: "center" });
    } else if (screen === "book") {
      round(c, 24, 112, W - 48, H * 0.4, 26, COLORS[city]);
      words(c, CITIES[city], W / 2, 112 + H * 0.17, 58, city === 2 ? "#fff" : INK, {
        align: "center",
        max: W - 80,
      });
      words(c, "Invite only", W / 2, 112 + H * 0.28, 34, city === 2 ? "#fff" : INK, {
        align: "center",
        body: true,
      });
      round(c, 24, H - 158, W - 48, 118, 28, "#ff3f93");
      words(c, "Book", W / 2, H - 98, 52, "#fff", { align: "center" });
    } else {
      round(c, 24, 112, W - 48, H - 200, 26, COLORS[city]);
      words(c, "Ticket", W / 2, 182, 56, city === 2 ? "#fff" : INK, { align: "center" });
      words(c, CITIES[city], W / 2, 250, 40, city === 2 ? "#fff" : INK, { align: "center", body: true });
      round(c, W * 0.2, 300, W * 0.6, W * 0.6, 14, "#fff");
      c.fillStyle = INK;
      const q = (W * 0.52) / 11;
      for (let y = 0; y < 11; y++)
        for (let x = 0; x < 11; x++)
          if (
            (x * 7 + y * 13 + x * y * 3 + city) % 5 < 2 ||
            (x < 3 && y < 3) ||
            (x > 7 && y < 3) ||
            (x < 3 && y > 7)
          )
            c.fillRect(W * 0.24 + x * q, 300 + W * 0.04 + y * q, q + 0.5, q + 0.5);
      c.fillStyle = "#fff8ef";
      c.beginPath();
      c.arc(24, H * 0.76, 22, 0, 7);
      c.arc(W - 24, H * 0.76, 22, 0, 7);
      c.fill();
    }
    c.restore();
  };
  const face = print(3.16, 6.36, paint, 130, false);
  face.mesh.position.set(0, 3.35, 0.225);
  phone.add(face.mesh);
  phone.userData.act = () => act();
  stage.add(phone, 0);
  const show = (s: Screen) => ((screen = s), face.repaint());

  // the flying ticket and the push notification
  const tickets = CITIES.map((n, i) => {
    const g = new THREE.Group();
    g.add(box(2, 1, 0.08, COLORS[i], 0, -0.5, 0, 0.04));
    const f = print(1.9, 0.9, (c, W, H) =>
      words(c, n, W / 2, H * 0.54, H * 0.4, i === 2 ? "#fff" : INK, { align: "center", max: W * 0.86 }),
    ).mesh;
    f.position.z = 0.05;
    g.add(f);
    g.visible = false;
    stage.props.add(g);
    return { g, fly: createFlight(g, 3.4) };
  });
  const push = tag("Ticket ready", { size: 0.62, bg: "#fff", body: true, deep: 0.24 });
  push.scale.setScalar(0.001);
  push.position.set(0, 7.1, 1.1);
  stage.props.add(push);

  const seq = createSequence();
  let next = 0;
  const act = (which?: number) => {
    city = which ?? next;
    next = (city + 1) % 4;
    note = 0;
    const c = cities[city],
      tk = tickets[city];
    show("map");
    step(0);
    seq.play([
      [0.35, () => step(1)],
      [
        0.8,
        () => {
          show("book");
          step(2);
          c.v = 8;
          sound.tone(520, { dur: 0.2 });
        },
      ],
      [
        1.3,
        () =>
          tk.fly.go(
            { x: c.g.position.x, y: 3.6, z: c.g.position.z },
            { x: 0, y: 3.4, z: 2.2 },
            0.9,
            3.4,
            undefined,
            2.4,
          ),
      ],
      [
        2.25,
        () => {
          tk.g.visible = false;
          show("ticket");
          step(3);
          sound.tone(784, { dur: 0.3 });
        },
      ],
      [
        2.9,
        () => {
          note = 1;
          step(4);
          sound.tone(988, { dur: 0.2 });
        },
      ],
      [
        5.4,
        () => {
          note = 0;
          show("update");
          step(5);
        },
      ],
    ]);
  };
  return {
    group: stage.group,
    word: stage.word,
    pose: { at: [0, 3.5, 0], az: 0.04, el: 0.27, w: 18, h: 9.6, phone: { w: 16.4, h: 9, at: [0, 3.6, 0] } },
    unfold: stage.unfold,
    act,
    update(dt, t) {
      seq.update(dt);
      for (const k of tickets) k.fly.update(dt);
      cities.forEach((c, i) => {
        c.v += (-120 * c.y - 7 * c.v) * dt;
        c.y += c.v * dt;
        c.lm.scale.set(1 - c.y * 0.25, 1 + c.y * 0.5, 1 - c.y * 0.25);
        c.lm.rotation.y = Math.sin(t * 0.7 + i * 1.6) * 0.09;
      });
      push.scale.setScalar(THREE.MathUtils.damp(push.scale.x, note ? 1 : 0.001, 11, dt));
      push.visible = push.scale.x > 0.02;
      phone.rotation.z = Math.sin(t * 0.9) * 0.012;
    },
  } as StageSet;
}
