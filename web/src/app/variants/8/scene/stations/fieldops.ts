import * as THREE from "three";
import { clamp, smooth, span } from "../../../_shared/kit";
import { PROJECT_FLOW } from "../../../_shared/story";
import { C, Cycle, Spring, V, back } from "../lib";
import { lightTags, type Ctx, type Pick, type Station } from "./types";

const { PI } = Math;
type Screen = { tex: THREE.CanvasTexture; draw: (rows: number, fresh: boolean) => void };

/** The old filing cabinet stays as it is. A small robot files the order, and three screens show the same new line. */
export function fieldops({ kit, sfx, burst, step, calm }: Ctx): Station {
  const { mats, add, box, cyl, ball, mesh } = kit,
    g = new THREE.Group(),
    flow = PROJECT_FLOW.fieldops;
  const tags = flow.map((f, k) => kit.tag(f.name, { h: 0.95, w: [3, 3.7, 2.9, 3.6, 4.2][k] }));

  /* a screen with a list of orders on it */
  const screen = (w: number, h: number, head: string, title: string): Screen => {
    const cv = document.createElement("canvas");
    cv.width = Math.round(w * 110);
    cv.height = Math.round(h * 110);
    const c = cv.getContext("2d")!,
      tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return {
      tex,
      draw(rows, fresh) {
        const W = cv.width,
          H = cv.height,
          bar = 54,
          rh = 40;
        c.fillStyle = "#fffaf0";
        c.fillRect(0, 0, W, H);
        c.fillStyle = head;
        c.fillRect(0, 0, W, bar);
        c.fillStyle = "#fffaf0";
        c.font = `800 32px ${kit.text}`;
        c.fillText(title, 16, 38, W - 30);
        for (let k = 0; k < rows && bar + 12 + (k + 1) * rh < H; k++) {
          const top = k === 0 && fresh;
          c.fillStyle = top ? "#ffd34d" : k % 2 ? "#f3e6c9" : "#fffaf0";
          c.fillRect(0, bar + 8 + k * rh, W, rh);
          c.fillStyle = top ? "#23262b" : "#a8977a";
          if (top) {
            c.font = `800 27px ${kit.text}`;
            c.fillText("New order", 16, bar + 37 + k * rh);
          } else c.fillRect(16, bar + 22 + k * rh, W * (0.34 + ((k * 7) % 5) * 0.05), 12);
          c.fillRect(W - 66, bar + 22 + k * rh, 48, 12);
        }
        tex.needsUpdate = true;
      },
    };
  };
  const show = (s: Screen, w: number, h: number) =>
    new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: s.tex, roughness: 0.45 }),
    );

  /* the cabinet with the original files */
  const cab = new THREE.Group();
  add(cab, g, 0.9, 0, -1.2);
  add(box(5, 6, 3.6, mats.oak, 0.12), cab, 0, 3, 0);
  add(box(5.4, 0.4, 4, mats.birch, 0.1), cab, 0, 6.2, 0);
  const drawers = ["Orders", "Stock", "Invoices"].map((n, k) => {
    const o = new THREE.Group();
    add(o, cab, 0, 4.95 - k * 1.85, 1.8);
    add(box(4.5, 1.6, 0.3, mats.birch, 0.1), o);
    add(box(4.1, 0.14, 3, mats.pale, 0.03), o, 0, -0.6, -1.5);
    for (const x of [-2, 2]) add(box(0.14, 1.1, 3, mats.pale, 0.03), o, x, -0.1, -1.5);
    for (let j = 0; j < 9; j++)
      add(
        box(3.7, 0.95, 0.07, [mats.cream, mats.sun, mats.cream][j % 3], 0.02),
        o,
        0,
        -0.05 + (j % 2) * 0.08,
        -0.35 - j * 0.28,
      );
    add(kit.label(n, 2.4, 0.66, { bg: "#fffaf0", font: `800 1px ${kit.text}`, px: 58 }), o, 0, 0.22, 0.16);
    add(box(1.5, 0.2, 0.26, mats.steel, 0.08), o, 0, -0.42, 0.26);
    return { o, s: new Spring(0, 0, 120, 12) };
  });
  add(tags[2].g, g, 1.9, 0.1, 2.2);

  /* the desktop program on top of it */
  const desk = new THREE.Group();
  add(desk, cab, 0, 6.4, 0);
  add(cyl(0.9, 1, 0.2, mats.cream, 32), desk, 0, 0.1, 0);
  add(box(0.5, 0.9, 0.3, mats.cream, 0.05), desk, 0, 0.6, -0.1);
  add(box(4.9, 3.2, 0.35, mats.cream, 0.14), desk, 0, 2.5, 0);
  const s1 = screen(4.5, 2.8, "#5b6472", "FoxPro ERP");
  add(show(s1, 4.5, 2.8), desk, 0, 2.5, 0.19);
  add(tags[3].g, desk, 0, 4.2, 0);

  /* web and mobile */
  const side = new THREE.Group();
  add(side, g, 7.1, 0, 0.6);
  add(box(5, 2.2, 2.9, mats.cobalt, 0.14), side, 0, 1.1, 0);
  add(box(5.3, 0.35, 3.2, mats.birch, 0.1), side, 0, 2.35, 0);
  add(box(3.2, 0.16, 1.6, mats.chrome, 0.06), side, -0.75, 2.62, 0.55);
  const lap = box(3.2, 2.3, 0.18, mats.steel, 0.07);
  add(lap, side, -0.75, 3.75, -0.35);
  const s2 = screen(2.95, 2.05, C.tomato, "Web");
  add(show(s2, 2.95, 2.05), lap, 0, 0, 0.1);
  const tel = box(1.35, 2.6, 0.22, mats.steel, 0.12);
  add(tel, side, 1.65, 3.85, 0.4);
  const s3 = screen(1.15, 2.35, C.green, "App");
  add(show(s3, 1.15, 2.35), tel, 0, 0, 0.12);
  add(tags[4].g, side, 0, 0.9, 1.55);

  /* the wire that joins them */
  const wire = new THREE.CatmullRomCurve3([
    V(3.4, 4.8, -0.6),
    V(4.3, 5.6, -0.6),
    V(5.2, 6.9, 0),
    V(6.3, 6.4, 0.3),
    V(6.35, 5, 0.2),
  ]);
  g.add(mesh(new THREE.TubeGeometry(wire, 40, 0.13, 10), mats.sun));
  const pulses = [0, 1, 2].map(() => add(ball(0.28, mats.tomato), g));

  /* the robot */
  const bot = new THREE.Group();
  add(bot, g, -3.8, 0, 0.9);
  add(box(2.5, 0.5, 2, mats.steel, 0.2), bot, 0, 0.3, 0);
  add(box(2.1, 2, 1.7, mats.cobalt, 0.3), bot, 0, 1.6, 0);
  const head = new THREE.Group();
  add(head, bot, 0, 2.75, 0);
  add(box(2.7, 1.9, 1.9, mats.cream, 0.45), head, 0, 1, 0);
  add(box(2.1, 1.05, 0.12, mats.steel, 0.3), head, 0, 1.05, 0.93);
  const eyes = [-0.48, 0.48].map((x) => add(ball(0.24, kit.paint("#ffd34d", 0.2)), head, x, 1.05, 0.98));
  add(cyl(0.06, 0.06, 0.7, mats.steel, 8), head, 0, 2.2, 0);
  add(ball(0.24, mats.tomato), head, 0, 2.6, 0);
  const arm = new THREE.Group();
  add(arm, bot, 1.1, 2.2, 0.5);
  add(box(1.5, 0.4, 0.4, mats.cream, 0.18), arm, 0.6, 0, 0);
  add(tags[1].g, g, -3.8, 0.05, 2.3);

  /* the message and the slide it comes down */
  const msg = new THREE.Group();
  g.add(msg);
  {
    const s = new THREE.Shape();
    s.moveTo(0.5, 0);
    s.lineTo(3, 0);
    s.quadraticCurveTo(3.5, 0, 3.5, 0.5);
    s.lineTo(3.5, 1.6);
    s.quadraticCurveTo(3.5, 2.1, 3, 2.1);
    s.lineTo(0.5, 2.1);
    s.quadraticCurveTo(0, 2.1, 0, 1.6);
    s.lineTo(0, 0.6);
    s.lineTo(-0.6, 0);
    s.closePath();
    const b = mesh(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.4,
        bevelEnabled: true,
        bevelSize: 0.06,
        bevelThickness: 0.06,
        bevelSegments: 2,
      }),
      kit.paint("#38b26a", 0.35),
    );
    add(b, msg, -1.6, -1, -0.2);
    add(box(2.5, 0.26, 0.1, mats.cream, 0.05), msg, 0.15, 0.45, 0.3);
    add(box(1.9, 0.26, 0.1, mats.cream, 0.05), msg, -0.15, -0.1, 0.3);
    add(box(2.2, 0.26, 0.1, mats.cream, 0.05), msg, 0, -0.62, 0.3);
  }
  add(box(3.4, 0.35, 3, mats.birch, 0.1), g, -8, 0.2, 0.6);
  add(box(0.5, 6.4, 0.5, mats.birch, 0.06), g, -8.2, 3.3, -0.6);
  add(tags[0].g, g, -8, 0.4, 1.6);
  const order = box(1.5, 1, 0.12, mats.sun, 0.05);
  g.add(order);

  const cyc = new Cycle(8, [0, 1.5, 3.1, 4.9, 6], step, calm, 4.5);
  const play = () => {
    cyc.play();
    sfx.pop();
  };
  const picks: Pick[] = [
    { obj: msg, cursor: "pointer", down: play },
    {
      obj: bot,
      cursor: "pointer",
      hover: () => blink.kick(6),
      down: () => {
        blink.kick(14);
        nod.kick(5);
        sfx.pop();
      },
    },
    ...drawers.map((d, k) => ({
      obj: d.o,
      cursor: "pointer",
      down: () => {
        d.s.target = d.s.target ? 0 : 1;
        manual[k] = d.s.target ? 2.5 : 0;
        sfx.knock(200 + k * 40);
      },
    })),
  ];
  const blink = new Spring(0, 0, 160, 9),
    nod = new Spring(0, 0, 90, 7),
    manual = [0, 0, 0];
  let state = -1,
    last = -1;
  const p = V();
  return {
    g,
    picks,
    play,
    probe: () => [cyc.step, state, ...drawers.map((d) => d.s.x)],
    update(_q, dt, t, live) {
      const run = cyc.tick(dt, live);
      if (cyc.step !== last) {
        last = cyc.step;
        if (last > 0) sfx.knock(260 + last * 60);
        if (last === 1) nod.kick(4);
        if (last === 4) burst(g.localToWorld(V(7, 5.6, 1)), 14, 0.6);
      }
      lightTags(tags, live ? cyc.step : -1, dt);
      const now = run > 6.6 ? 2 : run > 5 ? 1 : 0;
      if (now !== state) {
        state = now;
        s1.draw(now ? 6 : 5, now > 0);
        s2.draw(now > 1 ? 5 : 4, now > 1);
        s3.draw(now > 1 ? 5 : 4, now > 1);
        if (now) sfx.tick();
      }
      // the bubble drops in and leans over to the robot
      const f = back(span(run, 0, 0.9)),
        gone = smooth(span(run, 1.3, 1.9));
      msg.position.set(-8 + gone * 2.2, 5.6 + (1 - f) * 7 - gone * 0.4, 0.4);
      msg.rotation.z = Math.sin(t * 1.8) * 0.03 - gone * 0.25;
      msg.scale.setScalar(Math.max(0.01, 1 - gone * 0.99));
      // the robot turns it into one tidy card and files it
      head.rotation.y = -0.55 + smooth(span(run, 1.9, 2.9)) * 1.15 - smooth(span(run, 5.4, 6.2)) * 0.6;
      head.rotation.z = nod.step(dt) * 0.12;
      const wink = Math.sin(t * 0.9) > 0.985 ? 0.1 : 1,
        bl = 1 + blink.step(dt) * 0.12;
      eyes.forEach((e) => e.scale.set(bl, bl * wink, 1));
      const lift = smooth(span(run, 2, 2.6)),
        file = smooth(span(run, 3.2, 4.1)),
        sink = smooth(span(run, 4.1, 4.5));
      arm.rotation.z = -0.5 + lift * 0.9 - sink * 0.4;
      p.set(-2.2, 3.4 + lift * 0.4, 1.7);
      order.position.copy(p).lerp(V(0.9, 6.4, 2.2), file);
      order.position.y += Math.sin(file * PI) * 1.2 - sink * 1.4;
      order.rotation.set(0, 0, (1 - file) * 0.15);
      order.scale.setScalar(Math.max(0.01, lift * (1 - smooth(span(run, 4.4, 4.6)))));
      drawers.forEach((d, k) => {
        if (manual[k] > 0) {
          manual[k] -= dt;
          if (manual[k] <= 0) d.s.target = 0;
        } else if (!k) d.s.target = run > 3 && run < 4.7 ? 1 : 0;
        d.o.position.z = 1.8 + clamp(d.s.step(dt), 0, 1.15) * 1.7;
      });
      pulses.forEach((o, k) => {
        const u = span(run, 5.9 + k * 0.16, 6.7 + k * 0.16);
        wire.getPoint(u, o.position);
        o.scale.setScalar(u > 0 && u < 1 ? 1 : 0.01);
      });
    },
  };
}
