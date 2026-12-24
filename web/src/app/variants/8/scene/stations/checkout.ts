import * as THREE from "three";
import { project } from "../../../_shared/content";
import { clamp, rng, smooth, span } from "../../../_shared/kit";
import { PROJECT_FLOW } from "../../../_shared/story";
import { C, Cycle, Spring, V, back } from "../lib";
import { lightTags, type Ctx, type Pick, type Station } from "./types";

const COLS = 28,
  ROWS = 18,
  N = COLS * ROWS, // 504 gates
  PITCH = 0.42;

/** One marble behind each of 504 gates. The shelf fills, every gate opens at once, and the tray holds the orders. */
export function checkout({ kit, sfx, burst, step, calm }: Ctx): Station {
  const { mats, add, box } = kit,
    g = new THREE.Group(),
    flow = PROJECT_FLOW.ecommerce,
    metric = project("ecommerce").metric;
  const tags = flow.map((f, k) => kit.tag(f.name, { h: 0.9, w: [2.6, 2.4, 2.9, 2.1, 3.2][k] }));
  const W = COLS * PITCH,
    H = ROWS * PITCH,
    X0 = -2.4,
    Y0 = 3.5;

  /* the wall of gates */
  add(box(W + 1, H + 1, 0.6, mats.birch, 0.14), g, X0, Y0 + H / 2, -0.6);
  add(box(W + 0.1, H + 0.1, 0.1, kit.paint("#1e4aa6", 0.6), 0.03), g, X0, Y0 + H / 2, -0.28);
  for (const x of [X0 - W / 2 - 0.2, X0 + W / 2 + 0.2])
    add(box(0.5, Y0 + 0.4, 0.6, mats.birch, 0.06), g, x, Y0 / 2, -0.6);
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    X = V(1, 0, 0),
    one = V(1, 1, 1),
    pos = V();
  const flapG = new THREE.BoxGeometry(PITCH * 0.86, 0.05, 0.36);
  flapG.translate(0, 0, 0.18);
  const flaps = new THREE.InstancedMesh(flapG, mats.sun, N);
  flaps.castShadow = true;
  flaps.frustumCulled = false;
  g.add(flaps);
  const beads = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.16, 12, 9),
      new THREE.MeshStandardMaterial({ roughness: 0.22 }),
      N,
    ),
    col = new THREE.Color();
  beads.castShadow = true;
  beads.frustumCulled = false;
  g.add(beads);
  const r = rng(31),
    lot = Array.from({ length: N }, (_, k) => {
      const c = k % COLS,
        w = Math.floor(k / COLS);
      beads.setColorAt(k, col.set([C.tomato, C.cream, C.tomato, C.sun][Math.floor(r() * 4)]));
      return {
        x: X0 + (c - (COLS - 1) / 2) * PITCH,
        y: Y0 + (w + 0.5) * PITCH,
        late: r() * 0.22,
        dx: r() - 0.5,
        spin: r(),
      };
    });
  // where each one comes to rest: the tray fills from the bottom, column by column
  const TC = 38,
    TD = 4,
    rest = lot.map((_, k) => {
      const j = k,
        layer = Math.floor(j / (TC * TD)),
        in1 = j % (TC * TD),
        d = Math.floor(in1 / TC),
        c = in1 % TC;
      return V(
        X0 + (c - (TC - 1) / 2) * 0.325 + (layer % 2) * 0.14,
        0.75 + layer * 0.27,
        0.75 + d * 0.33 + (layer % 2) * 0.1,
      );
    });

  /* the tray */
  add(box(W + 1.6, 0.3, 2.4, mats.birch, 0.08), g, X0, 0.4, 1.1);
  add(box(W + 1.6, 1.15, 0.26, mats.cobalt, 0.08), g, X0, 0.85, 2.3);
  for (const x of [-1, 1])
    add(box(0.26, 1.15, 2.4, mats.cobalt, 0.08), g, X0 + x * (W / 2 + 0.72), 0.85, 1.1);
  add(tags[3].g, g, X0 - 3.4, 0.85, 2.55);
  add(tags[2].g, g, X0 + 3.4, 0.85, 2.55);

  /* the shelf that somebody has been watching */
  const SX = 7;
  add(box(4.6, 0.35, 2.6, mats.birch, 0.08), g, SX, 5.6, 0.2);
  add(box(4.6, 0.35, 2.6, mats.birch, 0.08), g, SX, 9.6, 0.2);
  for (const x of [-2.2, 2.2]) add(box(0.3, 9.6, 2.4, mats.birch, 0.06), g, SX + x, 4.8, 0.2);
  add(box(4.4, 4, 0.16, kit.paint("#fff8ea", 0.7), 0.04), g, SX, 7.6, -0.95);
  const goods = [-1.05, 0.95].map((x, k) => {
    const o = new THREE.Group();
    add(o, g, SX + x, 5.78, 0.4);
    add(box(1.75, 1.05, 1.5, k ? mats.cobalt : mats.tomato, 0.06), o, 0, 0.53, 0);
    add(box(1.85, 0.3, 1.6, mats.cream, 0.05), o, 0, 1.15, 0);
    return o;
  });
  const flip = new THREE.Group();
  add(flip, g, SX, 8.75, 1.1);
  const out = kit.label("Sold out", 3.7, 1, { bg: "#5b6472", fg: "#fff8ea" }),
    inn = kit.label("In stock", 3.7, 1, { bg: "#2f8565", fg: "#fff8ea" });
  add(box(3.9, 1.2, 0.14, mats.cream, 0.05), flip);
  add(out, flip, 0, 0, 0.08);
  inn.rotation.x = PI2();
  add(inn, flip, 0, 0, -0.08);
  function PI2() {
    return Math.PI;
  }
  add(tags[0].g, g, SX, 9.8, 0.9);
  tags[1].g.position.set(SX, 4.65, 1.7);
  g.add(tags[1].g);

  /* the number, in plain figures */
  const cv = document.createElement("canvas");
  cv.width = 560;
  cv.height = 400;
  const c = cv.getContext("2d")!,
    tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  let drawn = -1;
  const draw = (n: number) => {
    if (n === drawn) return;
    drawn = n;
    c.fillStyle = "#fff8ea";
    c.fillRect(0, 0, 560, 400);
    c.textAlign = "center";
    c.fillStyle = C.tomato;
    c.font = `900 180px ${kit.text}`;
    c.fillText(n >= 500 ? "500+" : String(n), 280, 190);
    c.fillStyle = "#23262b";
    c.font = `800 60px ${kit.text}`;
    c.fillText("orders at once", 280, 275, 520);
    c.fillText(`${metric.value} each`, 280, 352, 520);
    tex.needsUpdate = true;
  };
  draw(0);
  add(box(4.7, 3.4, 0.3, mats.steel, 0.12), g, SX, 2.45, 1.75);
  add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(4.35, 3.05),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
    ),
    g,
    SX,
    2.45,
    1.92,
  );
  tags[4].g.position.set(SX, 0.3, 2.5);
  g.add(tags[4].g);

  const FIRE = 2.6,
    cyc = new Cycle(6.2, [0, 1.6, FIRE, FIRE + 0.9, FIRE + 1.9], step, calm, 5),
    turn = new Spring(0, 0, 90, 8);
  const go = () => {
    cyc.play();
    cyc.t = 1.2;
    sfx.tick();
  };
  const poke = new Float32Array(N);
  const wall = add(
    new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ visible: false })),
    g,
    X0,
    Y0 + H / 2,
    0.35,
  );
  const shelf = add(
    new THREE.Mesh(new THREE.BoxGeometry(4.6, 4.4, 2.6), new THREE.MeshBasicMaterial({ visible: false })),
    g,
    SX,
    7.6,
    0.3,
  );
  const picks: Pick[] = [
    { obj: shelf, cursor: "pointer", down: go },
    {
      obj: wall,
      cursor: "pointer",
      hover: (h) => {
        const p = g.worldToLocal(h.point.clone());
        lot.forEach((o, k) => {
          if (Math.hypot(o.x - p.x, o.y - p.y) < 0.9) poke[k] = 1;
        });
      },
      down: go,
    },
  ];
  let fired = false,
    landed = false;
  return {
    g,
    picks,
    play: go,
    probe: () => [cyc.n, drawn, fired ? 1 : 0],
    update(_q, dt, t, live) {
      const run = cyc.tick(dt, live),
        f = run - FIRE;
      lightTags(tags, live ? cyc.step : -1, dt);
      const stock = run > 1.6;
      if (stock !== turn.target > 0) {
        turn.target = stock ? 1 : 0;
        if (stock) sfx.knock(420);
      }
      flip.rotation.x = -turn.step(dt) * Math.PI;
      goods.forEach((o, k) => {
        const x = back(span(run, 1.25 + k * 0.12, 1.75 + k * 0.12)) * (1 - smooth(span(f, 0.15, 0.5)));
        o.scale.setScalar(Math.max(0.01, x));
        o.position.y = 5.78 + (1 - clamp(x)) * 1.6;
      });
      if (f > 0 !== fired) {
        fired = f > 0;
        if (fired) {
          sfx.thud();
          for (let k = 0; k < 6; k++) sfx.knock(300 + k * 90, 0.08);
        }
      }
      let down = 0;
      for (let k = 0; k < N; k++) {
        const o = lot[k],
          e = rest[k];
        poke[k] *= Math.exp(-5 * dt);
        // the next lot rolls in from the back while the tray empties
        const a = f - o.late,
          fallH = o.y - e.y,
          T = Math.sqrt(fallH / 9.2) + 0.12;
        const open = clamp(a * 9);
        m4.compose(
          pos.set(o.x, o.y - PITCH / 2 + 0.03, -0.22),
          q.setFromAxisAngle(X, open * 1.35 + poke[k] * 0.35),
          one,
        );
        flaps.setMatrixAt(k, m4);
        if (a <= 0) {
          const wave =
            live && run < 1.5
              ? Math.max(0, 1 - Math.abs(((run / 1.5) * (COLS + 8) - 4 - (k % COLS)) / 2))
              : 0;
          pos.set(o.x, o.y + poke[k] * 0.06, 0 + wave * 0.16 + poke[k] * 0.12);
        } else {
          const u = clamp(a / T);
          if (u >= 1) down++;
          const bounce = u >= 1 ? Math.max(0, Math.sin(clamp((a - T) * 4) * Math.PI)) * 0.3 * o.spin : 0;
          pos.set(
            o.x + (e.x - o.x) * u + o.dx * 0.25 * Math.sin(u * Math.PI),
            o.y - fallH * u * u + bounce,
            0.1 + (e.z - 0.1) * Math.sqrt(u),
          );
        }
        m4.compose(pos, q.identity(), one);
        beads.setMatrixAt(k, m4);
      }
      flaps.instanceMatrix.needsUpdate = beads.instanceMatrix.needsUpdate = true;
      draw(down >= 500 ? 500 : Math.floor(down / 12) * 12);
      const all = down >= N;
      if (all !== landed) {
        landed = all;
        if (all) {
          sfx.bell();
          burst(g.localToWorld(V(SX, 4.6, 2.5)), 24, 0.8);
        }
      }
    },
  };
}
