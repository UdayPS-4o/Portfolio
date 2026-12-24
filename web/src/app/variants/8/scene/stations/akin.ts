import * as THREE from "three";
import { ROLES } from "../../../_shared/content";
import { smooth, span } from "../../../_shared/kit";
import { C, Cycle, Spring, V, back } from "../lib";
import type { Ctx, Pick, Station } from "./types";

const { PI } = Math;
const SW = 512,
  SH = 960;

/** The app on a phone as tall as a house. Book a night out: the ticket pops out and the door in that city opens. */
export function akin({ kit, sfx, burst, step, calm }: Ctx): Station {
  const { mats, add, box, ball, mesh } = kit,
    g = new THREE.Group(),
    me = ROLES.find((r) => r.id === "akin")!,
    cities = me.cities ?? [],
    total = me.metrics[0];
  const paints = [C.tomato, C.cobalt, "#c98a00", "#2f8565"],
    woods = [mats.tomato, mats.cobalt, mats.sun, mats.green];
  let city = 0;

  /* the phone */
  const phone = new THREE.Group();
  add(phone, g, -4.1, 0.5, 0.4);
  phone.rotation.y = 0.12;
  add(box(6, 10.6, 0.9, mats.steel, 0.42), phone, 0, 5.4, 0);
  add(box(6.12, 10.2, 0.6, mats.sun, 0.3), phone, 0, 5.4, 0);
  add(box(8, 0.5, 3.6, mats.birch, 0.14), g, -4.1, 0.25, 0.4);
  const cv = document.createElement("canvas");
  cv.width = SW;
  cv.height = SH;
  const c = cv.getContext("2d")!,
    tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(5.4, 10.1),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 }),
    ),
    phone,
    0,
    5.4,
    0.46,
  );
  const words = (
    s: string,
    x: number,
    y: number,
    px: number,
    color: string,
    font = kit.text,
    weight = 800,
    align: CanvasTextAlign = "center",
  ) => {
    c.font = `${font === kit.display ? "" : weight + " "}${px}px ${font}`;
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(s, x, y);
  };
  const card = (x: number, y: number, w: number, h: number, fill: string) => {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, w, h, 26);
    c.fill();
  };
  const TITLES = ["Sign in", "Find", "Book", "Ticket", "Notify", "Update"];
  const paint = (k: number) => {
    const tone = paints[city];
    c.fillStyle = "#fff8ea";
    c.fillRect(0, 0, SW, SH);
    card(-30, -40, SW + 60, 200, tone);
    words("Akin", 40, 66, 40, "#fff8ea", kit.text, 700, "left");
    words(TITLES[k], 40, 134, 74, "#fff8ea", kit.display, 400, "left");
    if (k === 0) {
      words("Your code", SW / 2, 300, 46, "#23262b");
      for (let j = 0; j < 4; j++) {
        card(48 + j * 108, 350, 92, 130, "#f3dfb8");
        words("•", 94 + j * 108, 452, 110, tone);
      }
      card(60, 580, SW - 120, 110, tone);
      words("Open", SW / 2, 654, 52, "#fff8ea");
    } else if (k === 1) {
      card(36, 200, SW - 72, 600, "#cfe6d8");
      c.strokeStyle = "#ffffff";
      c.lineWidth = 26;
      for (const [a, b, d, e] of [
        [36, 380, 476, 330],
        [36, 600, 476, 660],
        [170, 200, 210, 800],
        [370, 200, 330, 800],
      ]) {
        c.beginPath();
        c.moveTo(a, b);
        c.lineTo(d, e);
        c.stroke();
      }
      [
        [120, 320],
        [270, 470],
        [410, 300],
        [390, 560],
        [150, 700],
        [300, 720],
      ].forEach(([x, y], j) => {
        c.fillStyle = paints[j % 4];
        c.beginPath();
        c.arc(x, y - 34, 32, 0, 7);
        c.fill();
        c.beginPath();
        c.moveTo(x - 26, y - 18);
        c.lineTo(x, y + 24);
        c.lineTo(x + 26, y - 18);
        c.fill();
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(x, y - 34, 13, 0, 7);
        c.fill();
      });
    } else if (k === 2) {
      cities.forEach((n, j) => {
        card(36, 200 + j * 152, SW - 72, 132, j === city ? tone : "#f3dfb8");
        words(n, 70, 284 + j * 152, 52, j === city ? "#fff8ea" : "#23262b", kit.text, 800, "left");
      });
    } else if (k === 3) {
      card(60, 230, SW - 120, 560, tone);
      words("Ticket", SW / 2, 330, 60, "#fff8ea", kit.display);
      words(cities[city], SW / 2, 430, 58, "#fff8ea");
      card(100, 490, SW - 200, 240, "#fff8ea");
      c.fillStyle = "#23262b";
      for (let j = 0; j < 26; j++) c.fillRect(128 + j * 10, 530, j % 3 ? 4 : 7, 160);
    } else if (k === 4) {
      for (let j = 0; j < 3; j++) {
        card(36, 220 + j * 190, SW - 72, 160, j ? "#f3dfb8" : tone);
        c.fillStyle = j ? tone : "#fff8ea";
        c.beginPath();
        c.arc(108, 300 + j * 190, 36, 0, 7);
        c.fill();
        c.fillRect(172, 272 + j * 190, 220, 18);
        c.fillRect(172, 312 + j * 190, 150, 18);
      }
    } else {
      words("New version", SW / 2, 380, 58, "#23262b");
      card(60, 450, SW - 120, 90, "#f3dfb8");
      card(60, 450, SW - 120, 90, tone);
      words("Over the air", SW / 2, 512, 44, "#fff8ea");
    }
    words(`${total.value} ${total.label}`, SW / 2, 890, 42, "#23262b");
    tex.needsUpdate = true;
  };
  paint(0);
  const jump = new Spring(0, 0, 160, 10);
  // the red mark of a new message
  const dot = add(ball(0.75, mats.tomato), phone, 2.85, 10.2, 0.6);

  /* four doors, one for each city */
  const roof = new THREE.Shape();
  roof.moveTo(-1.35, 0);
  roof.lineTo(0, 1.35);
  roof.lineTo(1.35, 0);
  roof.closePath();
  const houses = cities.map((n, k) => {
    const o = new THREE.Group(),
      H = [4.4, 5.5, 4.8, 6.1][k];
    add(o, g, 1.25 + k * 2.45, 0, [1.5, -0.2, 1.1, -0.6][k]);
    add(box(2.25, H, 2.4, kit.paint("#fff3d9", 0.6), 0.08), o, 0, H / 2, 0);
    add(mesh(new THREE.ExtrudeGeometry(roof, { depth: 2.8, bevelEnabled: false }), woods[k]), o, 0, H, -1.4);
    add(box(1.4, 2.5, 0.1, mats.steel, 0.02), o, 0, 1.3, 1.18);
    const hinge = new THREE.Group();
    add(hinge, o, -0.68, 0.06, 1.26);
    add(box(1.36, 2.45, 0.12, woods[k], 0.05), hinge, 0.68, 1.25, 0);
    add(ball(0.1, mats.brass), hinge, 1.14, 1.2, 0.12);
    const plate = kit.tag(n, { h: 0.74, w: 2.2 });
    add(plate.g, o, 0, 2.85, 1.24);
    if (H > 4.6)
      for (const x of [-0.5, 0.5])
        add(box(0.55, 0.7, 0.08, kit.paint("#ffd569", 0.4), 0.04), o, x, 4.25, 1.2);
    return { o, hinge, plate, s: new Spring(0, 0, 60, 7), hop: new Spring(0, 0, 200, 11) };
  });

  /* the ticket that travels */
  const face = cities.map((n, k) => {
    const t = kit.canvas(384, 192, (x) => {
      x.fillStyle = paints[k];
      x.fillRect(0, 0, 384, 192);
      x.fillStyle = "#fff8ea";
      x.font = `54px ${kit.display}`;
      x.textAlign = "center";
      x.fillText("Ticket", 150, 80, 260);
      x.font = `800 40px ${kit.text}`;
      x.fillText(n, 150, 140, 260);
      x.setLineDash([10, 10]);
      x.strokeStyle = "#fff8ea";
      x.lineWidth = 6;
      x.beginPath();
      x.moveTo(300, 0);
      x.lineTo(300, 192);
      x.stroke();
    });
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  });
  const ticket = mesh(new THREE.BoxGeometry(3.2, 1.6, 0.1), [
    mats.cream,
    mats.cream,
    mats.cream,
    mats.cream,
    face[0],
    face[0],
  ]);
  add(ticket, g, 0, 0, 0);

  const cyc = new Cycle(9.6, [0, 1.5, 3, 4.6, 6.8, 8.2], step, calm, 4);
  let shown = -1;
  const book = (k: number) => {
    city = k;
    ticket.material = [mats.cream, mats.cream, mats.cream, mats.cream, face[k], face[k]];
    shown = -1;
  };
  const picks: Pick[] = houses.map((h, k) => ({
    obj: h.o,
    cursor: "pointer",
    hover: () => h.hop.kick(2.4),
    down: () => {
      book(k);
      cyc.play();
      cyc.t = 3;
      h.hop.kick(5);
      sfx.pop();
    },
  }));
  picks.push({
    obj: phone,
    cursor: "pointer",
    down: () => {
      jump.kick(4);
      sfx.tick();
      const at = [0, 1.5, 3, 4.6, 6.8, 8.2][(Math.max(0, cyc.step) + 1) % 6];
      cyc.t = at + 0.01;
    },
  });
  const a = V(),
    b = V();
  let opened = false;
  return {
    g,
    picks,
    play: () => {
      book((city + 1) % 4);
      cyc.play();
      cyc.t = 3;
    },
    probe: () => [city, cyc.step, ...houses.map((h) => h.s.x)],
    update(_q, dt, t, live) {
      const run = cyc.tick(dt, live),
        k = Math.max(0, cyc.step);
      if (k !== shown) {
        shown = k;
        paint(k);
        jump.kick(1.6);
        sfx.tick();
        if (k === 4)
          houses.forEach((h, j) => {
            h.hop.kick(3 + j * 0.4);
          });
      }
      phone.position.y = 0.5 + jump.step(dt) * 0.22;
      // out of the top of the phone, across, and in at the door
      const rise = back(span(run, 4.6, 5.2)),
        fly = smooth(span(run, 5.4, 6.5)),
        h = houses[city].o.position;
      a.set(-4.1, 9 + rise * 3, 0.2);
      b.set(h.x, 1.6, h.z + 1.6);
      ticket.position.lerpVectors(a, b, fly);
      ticket.position.y += Math.sin(fly * PI) * 1.6;
      ticket.position.z += Math.sin(fly * PI) * 2.4;
      ticket.rotation.set(0, fly * PI * 2, Math.sin(t * 3) * 0.05 * (1 - fly));
      ticket.scale.setScalar(
        Math.max(0.01, (run > 4.55 ? 1 : 0.01) * (1 - 0.45 * fly) * (1 - smooth(span(run, 6.4, 6.75)))),
      );
      const go = run > 5.7;
      if (go !== opened) {
        opened = go;
        if (go) {
          sfx.knock(240);
          burst(houses[city].o.localToWorld(V(0, 3, 2)), 18, 0.7);
        }
      }
      dot.scale.setScalar(Math.max(0.01, back(span(run, 6.8, 7.2)) * (1 + Math.sin(t * 5) * 0.05)));
      houses.forEach((o, j) => {
        o.s.target = go && j === city ? 1 : 0;
        o.hinge.rotation.y = -o.s.step(dt) * 1.9;
        o.o.scale.y = 1 + o.hop.step(dt) * 0.05;
        o.plate.set(live && j === city && run > 3);
        o.plate.step(dt);
      });
    },
  };
}
