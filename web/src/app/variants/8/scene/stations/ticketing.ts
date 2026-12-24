import * as THREE from "three";
import { clamp, rng, smooth, span } from "../../../_shared/kit";
import { PROJECT_FLOW } from "../../../_shared/story";
import { C, Cycle, Spring, V, back } from "../lib";
import { lightTags, type Ctx, type Pick, type Station } from "./types";

const { PI } = Math,
  COLS = 10,
  ROWS = 5,
  N = COLS * ROWS,
  /* one browser window */ WW = 1.68,
  WH = 1.24,
  STEP_X = 1.94,
  STEP_Y = 0.95,
  STEP_Z = 2.1,
  FRONT_Z = 2.2,
  /* the controller */ CZ = 6.3,
  CAP_Y = 1.05;

/**
 * Fifty browser windows stand on five steps, like seats around a show. One block starts them all: every window gets a
 * marble in the same instant, waits in the same queue, and holds up its ticket together with the other forty-nine.
 */
export function ticketing({ kit, sfx, burst, say, step, calm }: Ctx): Station {
  const { mats, add, box, canvas } = kit,
    g = new THREE.Group(),
    flow = PROJECT_FLOW.ticketing;
  const tags = flow.map((f, k) =>
    kit.tag(f.name, { h: 1, w: [3.3, 3.7, 2.3, 2.3, 2.6][k], post: k === 2 ? 1.5 : 0 }),
  );
  const HUES = [C.sun, C.tomato, C.cobalt, "#2f8565", C.sun];

  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    tilt = new THREE.Quaternion(),
    pos = V(),
    sc = V(1, 1, 1),
    AXIS_X = V(1, 0, 0),
    col = new THREE.Color();
  const many = (geo: THREE.BufferGeometry, m: THREE.Material, n = N) => {
    const o = new THREE.InstancedMesh(geo, m, n);
    o.castShadow = o.receiveShadow = true;
    o.frustumCulled = false;
    g.add(o);
    return o;
  };

  /* five steps */
  for (let r = 0; r < ROWS; r++) {
    const h = 0.5 + r * STEP_Y;
    add(box(COLS * STEP_X + 0.7, h, STEP_Z, mats.birch, 0.08), g, 0, h / 2, FRONT_Z - r * STEP_Z);
  }

  /* fifty windows, one for each session */
  const home = Array.from({ length: N }, (_, k) => {
    const c = k % COLS,
      r = Math.floor(k / COLS);
    return V((c - (COLS - 1) / 2) * STEP_X, 0.5 + r * STEP_Y + WH / 2, FRONT_Z + 0.35 - r * STEP_Z);
  });
  const page = canvas(256, 192, (x) => {
    x.fillStyle = "#fffaf0";
    x.fillRect(0, 0, 256, 192);
    x.fillStyle = "#e6d6b6";
    x.fillRect(18, 62, 150, 18);
    x.fillRect(18, 92, 104, 14);
    x.fillStyle = "#eddfc3";
    x.fillRect(18, 128, 220, 38);
  });
  const frames = many(new THREE.BoxGeometry(WW, WH, 0.2), mats.steel),
    faces = many(
      new THREE.PlaneGeometry(WW - 0.14, WH - 0.14),
      new THREE.MeshStandardMaterial({ map: page, roughness: 0.5 }),
    ),
    bars = many(
      new THREE.BoxGeometry(WW - 0.14, 0.24, 0.05),
      new THREE.MeshStandardMaterial({ roughness: 0.4 }),
    ),
    dots = many(new THREE.BoxGeometry(0.09, 0.09, 0.02), mats.cream, N * 3),
    fills = many(new THREE.BoxGeometry(1, 0.25, 0.05), new THREE.MeshStandardMaterial({ roughness: 0.35 }));
  faces.castShadow = bars.castShadow = dots.castShadow = fills.castShadow = false;
  home.forEach((h, k) => {
    const hue = HUES[Math.floor(k / COLS)];
    frames.setMatrixAt(k, m4.makeTranslation(h.x, h.y, h.z));
    faces.setMatrixAt(k, m4.makeTranslation(h.x, h.y, h.z + 0.105));
    bars.setMatrixAt(k, m4.makeTranslation(h.x, h.y + WH / 2 - 0.19, h.z + 0.12));
    bars.setColorAt(k, col.set(hue));
    fills.setColorAt(k, col.set(hue));
    for (let d = 0; d < 3; d++)
      dots.setMatrixAt(
        k * 3 + d,
        m4.makeTranslation(h.x - WW / 2 + 0.2 + d * 0.16, h.y + WH / 2 - 0.19, h.z + 0.15),
      );
  });

  /* what every session is after */
  const stub = canvas(256, 128, (x) => {
      x.fillStyle = C.sun;
      x.fillRect(0, 0, 256, 128);
      x.fillStyle = "#23262b";
      x.font = `800 50px ${kit.text}`;
      x.textAlign = "center";
      x.fillText("Ticket", 104, 81);
      for (let k = 0; k < 7; k++) x.fillRect(200, 8 + k * 17, 5, 10);
    }),
    tickets = many(
      new THREE.BoxGeometry(1.36, 0.68, 0.07),
      new THREE.MeshStandardMaterial({ map: stub, roughness: 0.45 }),
    ),
    balls = many(
      new THREE.SphereGeometry(0.22, 16, 12),
      new THREE.MeshStandardMaterial({ color: C.tomato, roughness: 0.16 }),
    );

  /* everybody else: the crowd that arrives in the same second, in rows on both sides of the controller */
  const rand = rng(7),
    spots: { x: number; z: number; ph: number }[] = [];
  for (const side of [-1, 1])
    for (let row = 0; row < 11; row++)
      for (let c = 0; c < 18; c++) {
        const x = 3.3 + c * 0.4,
          z = 3.9 + row * 0.44;
        if (z > 9.4 - (x - 3.2) * 0.62) continue; // the big marble's track passes here
        spots.push({
          x: side * (x + (rand() - 0.5) * 0.12),
          z: z + (rand() - 0.5) * 0.14,
          ph: rand() * 6.28,
        });
      }
  const crowd = ["#fff1d2", "#ffd98a", "#f7b5a0", "#bcd6fa", "#e9604a", "#ffffff"],
    fans = many(
      new THREE.CapsuleGeometry(0.13, 0.28, 3, 8),
      new THREE.MeshStandardMaterial({ roughness: 0.6 }),
      spots.length,
    );
  spots.forEach((_, k) => fans.setColorAt(k, col.set(crowd[Math.floor(rand() * crowd.length)])));
  add(tags[2].g, g, -6.2, 0, 5.4);
  const crowdTag = kit.tag("1M+ users", { h: 1, w: 3.4, post: 1.5 });
  add(crowdTag.g, g, 6.2, 0, 5.4);

  /* the controller: one block to press */
  add(box(5.6, 0.7, 3.6, mats.birch, 0.2), g, 0, 0.35, CZ);
  add(box(5, 0.5, 3, mats.steel, 0.16), g, 0, 0.75, CZ);
  const cap = new THREE.Group();
  add(cap, g, 0, CAP_Y, CZ);
  add(box(4.5, 0.95, 2.5, mats.tomato, 0.26), cap, 0, 0.45, 0);
  const word = new THREE.Group();
  let wide = 0;
  for (const ch of "OPEN") {
    const l = kit.letter(ch, 1.05, 0.12, mats.cream, mats.cream);
    add(l.mesh, word, wide + l.w / 2, 0, 0);
    wide += l.w + 0.08;
  }
  word.children.forEach((l) => (l.position.x -= (wide - 0.08) / 2));
  word.rotation.x = -PI / 2;
  add(word, cap, 0, 0.96, 0.5);
  add(tags[0].g, g, 0, 0.55, CZ + 1.95);
  add(tags[1].g, g, -8, 6, -7);
  add(tags[3].g, g, 8.4, 6, -7);

  /* the monitor behind the steps: one line for each session */
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 260;
  const c = cv.getContext("2d")!,
    tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const MY = 7.35,
    MZ = -8;
  add(box(11.6, 3.2, 0.4, mats.steel, 0.14), g, 0, MY, MZ);
  for (const x of [-4.4, 4.4]) add(box(0.5, 6.2, 0.5, mats.birch, 0.06), g, x, 3.1, MZ - 0.2);
  add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(11.2, 2.84),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }),
    ),
    g,
    0,
    MY,
    MZ + 0.22,
  );
  add(tags[4].g, g, 0, MY + 1.35, MZ + 0.1);
  let shown = -1;
  const draw = (f: number[], key: number) => {
    if (key === shown) return;
    shown = key;
    c.fillStyle = "#fff8ea";
    c.fillRect(0, 0, 1024, 260);
    const inside = f.filter((x) => x >= 1).length;
    c.fillStyle = "#23262b";
    c.font = `92px ${kit.display}`;
    c.textAlign = "left";
    const count = `${inside} of ${N}`;
    c.fillText(count, 36, 112);
    const from = 36 + c.measureText(count).width + 26;
    c.font = `800 48px ${kit.text}`;
    c.fillText("sessions through the queue", from, 104, 990 - from);
    f.forEach((x, k) => {
      const X = 36 + k * 19.1;
      c.fillStyle = "#eddcb8";
      c.fillRect(X, 142, 14, 96);
      c.fillStyle = HUES[Math.floor(k / COLS)];
      c.fillRect(X, 238 - 96 * clamp(x), 14, 96 * clamp(x));
    });
    tex.needsUpdate = true;
  };

  const late = Array.from({ length: N }, () => rand() * 0.1),
    prog: number[] = Array(N).fill(0);
  /* seconds after the button: the marbles land, wait in the queue, go through */
  const FIRE = 1.5,
    LAND = 0.85,
    GO = 2.4,
    THROUGH = 3.5,
    cyc = new Cycle(7.2, [0, FIRE, FIRE + LAND, FIRE + GO, FIRE + THROUGH], step, calm, 5),
    press = new Spring(0, 0, 260, 14);
  const open = () => {
    cyc.play();
    cyc.t = FIRE - 0.18;
    press.kick(-17);
    sfx.thud();
  };
  const picks: Pick[] = [{ obj: cap, cursor: "pointer", down: open }];
  let fired = false,
    all = false;
  return {
    g,
    picks,
    play: open,
    probe: () => [cyc.n, prog.filter((x) => x >= 1).length],
    update(_q, dt, t, live) {
      const run = cyc.tick(dt, live),
        f = run - FIRE;
      lightTags(tags, live ? cyc.step : -1, dt);
      crowdTag.step(dt);
      if (f > 0 !== fired) {
        fired = f > 0;
        if (fired) {
          press.kick(-9);
          for (let k = 0; k < 8; k++) sfx.knock(260 + k * 60, 0.06);
        }
      }
      cap.position.y = CAP_Y + clamp(press.step(dt), -0.45, 0.2) * 0.9;

      for (let k = 0; k < N; k++) {
        const h = home[k],
          l = late[k],
          fly = span(f, l * 0.6, LAND),
          queued = 0.5 * smooth(span(f, LAND, LAND + 0.8)) + 0.07 * span(f, LAND + 0.8, GO),
          x = queued + (1 - 0.57) * smooth(span(f, GO + l, THROUGH - 0.1 + l));
        prog[k] = f <= 0 ? 0 : x >= 0.999 ? 1 : x;
        // the marble leaves the controller, lands on its window and rolls along the top as the session moves on
        const done = smooth(span(f, THROUGH + l, THROUGH + 0.25 + l)),
          lx = h.x - WW / 2 + 0.2 + (WW - 0.4) * prog[k],
          ly = h.y + WH / 2 + 0.2,
          e = 1 - (1 - fly) * (1 - fly);
        pos.set(lx * e, CAP_Y + 0.8 + (ly - CAP_Y - 0.8) * e + Math.sin(fly * PI) * 4.2, CZ + (h.z - CZ) * e);
        m4.compose(pos, q, sc.setScalar(fly <= 0 ? 0.001 : Math.max(0.001, 1 - done)));
        balls.setMatrixAt(k, m4);
        // the bar on the page fills
        const w = Math.max(0.001, prog[k] * 1.32);
        m4.compose(pos.set(h.x - 0.66 + w / 2, h.y - 0.34, h.z + 0.13), q, sc.set(w, 1, 1));
        fills.setMatrixAt(k, m4);
        // and the ticket comes up, all fifty at once
        const up = Math.max(0.001, back(span(f, THROUGH + l, THROUGH + 0.45 + l)));
        tilt.setFromAxisAngle(AXIS_X, -0.2);
        m4.compose(pos.set(h.x, h.y + WH / 2 - 0.3 + up * 0.62, h.z - 0.02), tilt, sc.setScalar(up));
        tickets.setMatrixAt(k, m4);
      }
      balls.instanceMatrix.needsUpdate =
        fills.instanceMatrix.needsUpdate =
        tickets.instanceMatrix.needsUpdate =
          true;

      const loud = f > LAND ? 1 : 0.35;
      spots.forEach((s, k) => {
        const jump = calm ? 0 : Math.max(0, Math.sin(t * (5 + (k % 5) * 0.5) + s.ph)) * 0.24 * loud;
        fans.setMatrixAt(k, m4.makeTranslation(s.x, 0.28 + jump, s.z));
      });
      fans.instanceMatrix.needsUpdate = true;

      draw(prog, f <= 0 ? 0 : Math.min(60, Math.floor(f * 12)));
      const through = f > THROUGH + 0.3;
      if (through !== all) {
        all = through;
        if (through && live) {
          sfx.bell();
          say("All 50 through");
          for (let k = 0; k < 5; k++) burst(g.localToWorld(V((k - 2) * 4.2, 6.5, -4)), 14, 0.9);
        }
      }
    },
  };
}
