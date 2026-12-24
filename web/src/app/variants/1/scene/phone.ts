import * as THREE from "three";
import { role } from "../../_shared/content";
import {
  BLUE,
  CREAM,
  INK,
  RED,
  TEAL,
  YELLOW,
  blob,
  box,
  clamp,
  damp,
  extrude,
  flow,
  group,
  grow,
  light,
  mesh,
  own,
  paint,
  picture,
  pop,
  rounded,
  screen,
  seg,
  sign,
  touchable,
  words,
  type Ctx,
  type World,
} from "./kit3d";

const STEP = 2.1,
  T = [0, 1, 2, 3, 4, 5].map((i) => i * STEP),
  END = STEP * 6;
const CITIES = role("akin").cities ?? [];
const PEOPLE = ["#ff8f5a", YELLOW, "#5ad1b2", "#8fb8ff", "#ff9ec0", "#c8a6ff"];

/** Akin: the phone itself. Whatever the app does at a step rises out of its screen. */
export function phone(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#f4523f");
  const sun = light(scene, { sky: "#fff3ec", ground: "#d8402e", hemi: 1.55, power: 2.7, pos: [-5, 9, 4] });
  const floor = mesh(new THREE.PlaneGeometry(80, 80), own("#f4523f", { roughness: 0.75 }), 0, 0, 0, false);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const W = 3.1,
    H = 6.5,
    body = group(scene, 0, 0.62, 0);
  body.rotation.set(-Math.PI / 2 + 0.16, 0, -0.32);
  // slim frame, thin rim, camera behind: today's phone, lying on two invisible fingers of shadow
  body.add(
    mesh(
      extrude(rounded(W, H, 0.52), 0.13, 0.055, 24),
      own("#c9cfdb", { metalness: 0.85, roughness: 0.28 }),
      0,
      0,
      -0.13,
    ),
  );
  body.add(
    mesh(extrude(rounded(W + 0.02, H + 0.02, 0.52), 0.02, 0.03, 24), paint("#0f1424", 0.22), 0, 0, 0.03),
  );
  body.add(
    box(
      0.05,
      0.75,
      0.09,
      own("#aab2c2", { metalness: 0.85, roughness: 0.3 }),
      W / 2 + 0.06,
      1.1,
      -0.06,
      0.02,
    ),
  );
  const shade = blob(5.6, 9.4, 0.5, "#5a0f08");
  shade.position.set(0.25, 0.012, 0.35);
  shade.rotation.z = -0.32;
  scene.add(shade);
  const SW = 640,
    SH = 1378,
    view = screen(SW, SH),
    glass = touchable(group(body, 0, 0, 0.086), () => run.start((now + 1) % 6), "Phone screen");
  glass.add(picture(W - 0.14, H - 0.14, view.tex));

  let city = 0,
    now = 0;
  const draw = (k: number) =>
    view.draw((g, w, h) => {
      const font = (n: number, wt = 700) => (g.font = `${wt} ${n}px ${ctx.font}`),
        card = (x: number, y: number, ww: number, hh: number, c: string, r = 34) => {
          g.fillStyle = c;
          g.beginPath();
          g.roundRect(x, y, ww, hh, r);
          g.fill();
        };
      g.beginPath();
      g.roundRect(0, 0, w, h, 98);
      g.clip();
      g.fillStyle = ["#fff6e3", "#cdebd6", "#fff6e3", "#ffe3a8", "#dfe6ff", "#fff6e3"][k];
      g.fillRect(0, 0, w, h);
      card(w / 2 - 78, 26, 156, 44, "#0f1424", 22);
      g.fillStyle = INK;
      g.textBaseline = "middle";
      font(78);
      g.fillText(["Sign in", "Members", "Events", "Your ticket", "Alerts", "Update"][k], 52, 168);
      if (k === 0) {
        font(40, 500);
        g.fillText("Enter the code we sent you", 52, 246);
        card(52, 900, w - 104, 132, "#e2402f", 40);
        g.fillStyle = "#fff";
        font(50, 600);
        g.fillText("Open Akin", 200, 968);
      } else if (k === 1) {
        g.strokeStyle = "#ffffff";
        g.lineCap = "round";
        for (const [lw, p] of [
          [44, [-20, 420, 300, 520, 660, 380]],
          [44, [160, 240, 240, 700, 180, 1400]],
          [30, [460, 240, 430, 760, 560, 1400]],
          [30, [-20, 980, 320, 900, 660, 1040]],
        ] as [number, number[]][]) {
          g.lineWidth = lw;
          g.beginPath();
          g.moveTo(p[0], p[1]);
          g.quadraticCurveTo(p[2], p[3], p[4], p[5]);
          g.stroke();
        }
        card(300, 590, 116, 190, "#8fd2a5", 30);
        card(20, 1110, 130, 150, "#8fd2a5", 30);
      } else if (k === 2) {
        CITIES.forEach((c, i) => {
          card(44, 270 + i * 244, w - 88, 216, [BLUE, TEAL, "#8b5cd6", "#ff8f3a"][i], 40);
          g.fillStyle = "#fff";
          font(62);
          g.fillText(c, 84, 270 + i * 244 + 84);
          font(38, 500);
          g.fillText("Invite only", 84, 270 + i * 244 + 150);
        });
      } else if (k === 3) {
        font(44, 500);
        g.fillText(`Event in ${CITIES[city]}`, 52, 252);
        card(52, 1120, w - 104, 132, INK, 40);
        g.fillStyle = "#fff";
        font(48, 600);
        g.fillText("Show at the door", 142, 1188);
      } else if (k === 4)
        for (let i = 0; i < 5; i++) {
          card(44, 290 + i * 196, w - 88, 166, "#ffffff", 36);
          g.fillStyle = PEOPLE[i];
          g.beginPath();
          g.arc(128, 373 + i * 196, 48, 0, 7);
          g.fill();
          card(206, 332 + i * 196, 290 - i * 22, 26, "#c4ccdf", 13);
          card(206, 384 + i * 196, 200 + i * 18, 26, "#dfe4f0", 13);
        }
      else {
        font(44, 500);
        g.fillText("Over the air", 52, 252);
        card(52, 1120, w - 104, 132, TEAL, 40);
        g.fillStyle = "#fff";
        font(48, 600);
        g.fillText("Up to date", 206, 1188);
      }
    });
  draw(0);

  const LIFT = 0.12;
  const layer = () => group(body, 0, 0, LIFT);
  // Sign in: six keys of the one-time code, then a tick
  const code = layer(),
    keys = Array.from({ length: 6 }, (_, i) => {
      const g = group(code, -1.0 + (i % 3) * 1.0, 0.85 - Math.floor(i / 3) * 1.12, 0);
      g.add(box(0.84, 0.94, 0.34, paint(i % 2 ? YELLOW : "#ffffff", 0.4), 0, 0, 0.17, 0.12));
      const d = mesh(new THREE.SphereGeometry(0.15, 20, 14), paint(INK, 0.3), 0, 0, 0.34);
      d.scale.z = 0.5;
      g.add(d);
      return g;
    });
  // Find: members as pins on the map
  const map = layer(),
    pins = [
      [-0.95, 1.5],
      [0.7, 1.75],
      [-0.2, 0.55],
      [0.95, -0.2],
      [-0.85, -0.85],
      [0.45, -1.7],
    ].map(([x, y], i) => {
      const g = group(map, x, y, 0);
      g.add(
        mesh(new THREE.ConeGeometry(0.2, 0.62, 18).rotateX(-Math.PI / 2), paint(PEOPLE[i], 0.35), 0, 0, 0.31),
      );
      g.add(mesh(new THREE.SphereGeometry(0.34, 26, 20), paint(PEOPLE[i], 0.35), 0, 0, 0.82));
      g.add(
        mesh(new THREE.SphereGeometry(0.17, 20, 14).scale(1, 1, 0.45), paint("#ffffff", 0.4), 0, 0, 1.12),
      );
      return g;
    });
  // Book: the four cities as tiles you can take
  const book = layer(),
    tiles = CITIES.map((c, i) => {
      const g = touchable(
        group(book, 0, 1.55 - i * 1.13, 0),
        () => {
          city = i;
          run.start(3);
        },
        c,
      );
      const col = [BLUE, TEAL, "#8b5cd6", "#ff8f3a"][i];
      g.add(box(2.66, 0.96, 0.26, paint(col, 0.45), 0, 0, 0.13, 0.1));
      const w = words(ctx, c, 0.56, "#ffffff");
      w.position.set(-1.12 + (w.userData.width as number) / 2, 0, 0.27);
      g.add(w);
      // a small skyline in the tile
      [0.3, 0.55, 0.4, 0.7].forEach((h, k) =>
        g.add(box(0.13, 0.5, h, paint(k % 2 ? CREAM : YELLOW, 0.5), 0.62 + k * 0.18, 0, 0.26 + h / 2, 0.025)),
      );
      return g;
    });
  // Ticket: leaves the phone at the top
  const pass = layer();
  pass.add(mesh(extrude(rounded(2.5, 3.4, 0.2), 0.1, 0.03), paint(CREAM, 0.6)));
  const tface = screen(500, 680),
    drawTicket = () =>
      tface.draw((g) => {
        g.fillStyle = [BLUE, TEAL, "#8b5cd6", "#ff8f3a"][city];
        g.beginPath();
        g.roundRect(0, 0, 500, 400, [38, 38, 0, 0]);
        g.fill();
        g.fillStyle = "#fff";
        g.textBaseline = "middle";
        g.font = `600 44px ${ctx.font}`;
        g.fillText("Akin event", 40, 74);
        g.font = `700 88px ${ctx.font}`;
        g.fillText(CITIES[city], 38, 190);
        g.font = `500 44px ${ctx.font}`;
        g.fillText("Admit one", 40, 320);
        g.strokeStyle = "#1f2a44";
        g.setLineDash([14, 12]);
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(36, 412);
        g.lineTo(464, 412);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = INK;
        let x = 44;
        for (let i = 0; x < 440; i++) {
          const w = 5 + ((i * 7) % 4) * 5;
          g.fillRect(x, 470, w, 150);
          x += w + 7 + ((i * 5) % 3) * 4;
        }
      });
  drawTicket();
  const tpic = picture(2.5, 3.4, tface.tex);
  tpic.position.z = 0.135;
  pass.add(tpic);
  // Notify: cards that stack above the glass
  const alerts = layer(),
    notes = ["New event", "Ticket ready", "See you there"].map((text, i) => {
      const g = group(alerts, 0, 1.2 - i * 1.25, 0);
      g.add(
        box(2.75, 0.98, 0.18, paint("#ffffff", 0.5), 0, 0, 0.09, 0.09),
        box(0.6, 0.6, 0.1, paint([RED, YELLOW, TEAL][i], 0.4), -0.94, 0, 0.2, 0.05),
      );
      const w = words(ctx, text, 0.42, INK);
      w.position.set(-0.52 + (w.userData.width as number) / 2, 0, 0.19);
      g.add(w);
      return g;
    });
  // Update: a new version drops into place, block by block
  const update = layer(),
    blocks = Array.from({ length: 12 }, (_, i) => {
      const g = group(update, -0.93 + (i % 3) * 0.93, 1.35 - Math.floor(i / 3) * 0.93, 0);
      g.add(
        box(
          0.86,
          0.86,
          0.3,
          paint([TEAL, "#37b39c", "#8be0c8"][(i + Math.floor(i / 3)) % 3], 0.4),
          0,
          0,
          0.15,
          0.09,
        ),
      );
      return g;
    });

  // two app stores: the shelves this app stands on
  const stores = role("akin").metrics[2],
    note = sign(ctx, `${stores.value} ${stores.label}`, { h: 0.6, bg: CREAM });
  note.position.set(3.0, 0.02, 2.75);
  note.rotation.x = -0.6;
  const reg = sign(ctx, role("akin").metrics[0].value, {
    h: 1.0,
    sub: role("akin").metrics[0].label,
    bg: YELLOW,
  });
  reg.position.set(-3.35, 0.02, -1.2);
  reg.rotation.set(-0.6, 0.1, 0);
  note.rotation.y = 0.22;
  reg.rotation.y = 0.22;
  scene.add(note, reg);

  const run = flow(ctx, 5, T, END, 1.2);
  const layers = [code, map, book, pass, alerts, update];
  let drawn = 0;
  return {
    scene,
    sun,
    shade: 7,
    poses: [{ at: [0, 0.7, 0.1], yaw: 0.22, pitch: 0.94, box: [8.8, 7.6] }],
    tall: [{ box: [7.6, 7.1] }],
    exit: [0, 0.8, 0.4],
    hits: () => (now === 2 ? tiles : [glass]),
    act: (_l, k) => run.start(Number(k ?? 0)),
    update(dt, t, local) {
      const u = run.tick(dt, Math.abs(local) < 0.4);
      now = clamp(Math.floor(u / STEP), 0, 5);
      if (now !== drawn) {
        draw((drawn = now));
        if (now === 2 && !ctx.reduced) city = (city + 1) % CITIES.length;
        if (now === 3) {
          draw(3);
          drawTicket();
        }
      }
      const e = u - now * STEP,
        out = now === 5 ? 1 : 1 - seg(e, STEP - 0.28, STEP);
      keys.forEach((k, i) => {
        grow(k, pop(e, 0.1 + i * 0.13, 0.35) * out);
        k.position.z = -seg(e, 1.2, 1.35) * 0.12 + seg(e, 1.35, 1.5) * 0.12;
      });
      pins.forEach((p, i) => {
        grow(p, pop(e, 0.08 + i * 0.12, 0.5) * out);
        p.position.z = Math.abs(Math.sin(t * 2.2 + i * 1.3)) * 0.12;
      });
      tiles.forEach((p, i) => {
        p.position.z =
          pop(e, 0.05 + i * 0.1, 0.45) * out * (0.12 + (i === city ? seg(e, 1.1, 1.4) * 0.75 : 0));
        p.visible = e > 0.05 + i * 0.1;
      });
      const rise = pop(e, 0.1, 0.8) * out;
      pass.position.set(0, -0.35 + rise * 0.55, LIFT + rise * 1.0);
      pass.rotation.set(rise * 0.28, Math.sin(t * 1.4) * 0.12, 0);
      grow(pass, 0.4 + rise * 0.62);
      notes.forEach((n, i) => {
        const k = pop(e, 0.1 + i * 0.36, 0.45) * out;
        n.position.set(
          (1 - k) * 0.8,
          1.2 - i * 1.25,
          k * (0.35 + (2 - i) * 0.1) + Math.sin(t * 2 + i) * 0.03,
        );
        grow(n, k);
      });
      blocks.forEach((b, i) => {
        const k = seg(e, 0.1 + i * 0.085, 0.45 + i * 0.085);
        b.position.z = (1 - k) * 2.6;
        grow(b, seg(k, 0, 0.35));
      });
      layers.forEach((l, i) => (l.visible = i === now));
      body.position.y = 0.62 + Math.sin(t * 1.1) * 0.045 + (now === 5 ? pop(e, 1.35, 0.5) * 0.08 : 0);
      body.rotation.z = damp(body.rotation.z, -0.32 + Math.sin(t * 0.5) * 0.02, 3, dt);
    },
  };
}
