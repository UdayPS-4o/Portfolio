import * as THREE from "three";
import { CAPABILITIES } from "../../../_shared/content";
import { smooth, span } from "../../../_shared/kit";
import { C, Cycle, Spring, V, back } from "../lib";
import { lightTags, type Ctx, type Pick, type Station } from "./types";

const { PI } = Math;

/** Four boxes of one cabinet, one for each kind of work he does. The open one plays its scene. */
export function about({ kit, sfx, step, calm }: Ctx): Station {
  const { mats, add, box, mesh, canvas } = kit,
    g = new THREE.Group(),
    W = 6.7,
    H = 4.55,
    DEEP = 3;
  const cells = CAPABILITIES.map((c, k) => {
    const o = new THREE.Group(),
      x = k % 2 ? W / 2 : -W / 2,
      y = k < 2 ? H * 1.5 + 0.35 : H * 0.5 + 0.35;
    add(o, g, x, y, 0);
    const back = [C.cobalt, C.sun, C.tomato, "#3f9a78"][k];
    add(box(W - 0.3, H - 0.3, 0.2, kit.paint(back, 0.7), 0.04), o, 0, 0, -DEEP / 2 + 0.2);
    const stage = new THREE.Group();
    add(stage, o, 0, -H / 2 + 0.2, 0);
    const tag = kit.tag(c.title, { h: 0.86, w: 5.5 });
    add(tag.g, o, 0, -H / 2 - 0.1, DEEP / 2 + 0.12);
    return { o, stage, tag, s: new Spring(0, 0, 90, 11) };
  });
  for (const y of [0.17, H + 0.35, H * 2 + 0.53])
    add(box(W * 2 + 0.5, 0.35, DEEP + 0.2, mats.birch, 0.06), g, 0, y, 0);
  for (const x of [-W - 0.08, 0, W + 0.08])
    add(box(0.35, H * 2 + 0.5, DEEP + 0.1, mats.birch, 0.06), g, x, H + 0.35, 0);

  /* product: a phone and a laptop that show the same page */
  const page = canvas(256, 160, (c) => {
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, 256, 160);
    c.fillStyle = C.tomato;
    c.fillRect(0, 0, 256, 34);
  });
  const lap = new THREE.Group();
  add(lap, cells[0].stage, -0.9, 0.2, -0.1);
  add(box(3.3, 2.2, 0.16, mats.steel, 0.07), lap, 0, 1.35, 0);
  add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(3.05, 1.95),
      new THREE.MeshStandardMaterial({ map: page, roughness: 0.5 }),
    ),
    lap,
    0,
    1.35,
    0.09,
  );
  add(box(3.5, 0.16, 1, mats.chrome, 0.07), lap, 0, 0.2, 0.4);
  const tel = new THREE.Group();
  add(tel, cells[0].stage, 1.95, 0.2, 0.5);
  add(box(1.35, 2.6, 0.2, mats.steel, 0.1), tel, 0, 1.4, 0);
  add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 2.36),
      new THREE.MeshStandardMaterial({ map: page, roughness: 0.5 }),
    ),
    tel,
    0,
    1.4,
    0.11,
  );
  const tiles = Array.from({ length: 6 }, (_, k) => {
    const on = k > 2,
      c = [mats.sun, mats.cobalt, mats.green][k % 3];
    const t = box(on ? 0.9 : 0.8, on ? 0.38 : 0.85, 0.14, c, 0.05);
    add(t, on ? tel : lap, on ? 0 : -0.98 + (k % 3) * 0.98, on ? 1.95 - (k % 3) * 0.52 : 1.05, 0.14);
    return t;
  });

  /* automation: a web page with six buttons, and six pointers that click as one */
  add(box(5.4, 3.3, 0.16, mats.cream, 0.08), cells[1].stage, 0, 2.05, -0.3);
  add(box(5.4, 0.55, 0.2, mats.cobalt, 0.08), cells[1].stage, 0, 3.45, -0.26);
  const arrow = new THREE.Shape(
      [
        [0, 0],
        [0, -1],
        [0.24, -0.78],
        [0.4, -1.14],
        [0.58, -1.06],
        [0.42, -0.71],
        [0.74, -0.68],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
    ),
    arrowG = new THREE.ExtrudeGeometry(arrow, {
      depth: 0.14,
      bevelSize: 0.03,
      bevelThickness: 0.03,
      bevelSegments: 2,
    });
  const presses = Array.from({ length: 6 }, (_, k) => {
    const x = -1.7 + (k % 3) * 1.7,
      y = 2.55 - Math.floor(k / 3) * 1.15;
    const b = add(box(1.35, 0.7, 0.3, k % 2 ? mats.green : mats.tomato, 0.1), cells[1].stage, x, y, -0.1),
      m = add(mesh(arrowG, mats.steel), cells[1].stage, x + 0.2, y - 0.02, 0.3);
    m.scale.setScalar(0.74);
    return { m, b };
  });

  /* reverse engineering: a sealed cube whose walls slide off */
  const core = new THREE.Group();
  add(core, cells[2].stage, 0, 1.9, 0.1);
  const bits = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.4, 0.4, 0.4),
      new THREE.MeshStandardMaterial({ roughness: 0.35 }),
      27,
    ),
    m4 = new THREE.Matrix4(),
    col = new THREE.Color();
  for (let k = 0; k < 27; k++) {
    m4.makeTranslation(
      ((k % 3) - 1) * 0.45,
      ((Math.floor(k / 3) % 3) - 1) * 0.45,
      (Math.floor(k / 9) - 1) * 0.45,
    );
    bits.setMatrixAt(k, m4);
    bits.setColorAt(k, col.set([C.sun, C.cream, C.cobalt, C.green][(k * 7) % 4]));
  }
  bits.castShadow = true;
  core.add(bits);
  const shell = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ].map(([x, y, z]) => {
    const s = box(x ? 0.16 : 1.7, y ? 0.16 : 1.7, z ? 0.16 : 1.7, mats.steel, 0.05);
    core.add(s);
    if (z) add(kit.label("?", 1, 1, { bg: C.steel, fg: C.cream }), s, 0, 0, 0.09);
    return { s, d: V(x, y, z) };
  });
  add(box(1.5, 0.75, 1.5, mats.birch, 0.08), cells[2].stage, 0, 0.55, 0.1);

  /* LLM work: a question in, a chart out */
  const bub = new THREE.Shape();
  bub.absarc(-0.75, 0.55, 0.4, PI / 2, PI, false);
  bub.absarc(-0.75, -0.35, 0.4, PI, PI * 1.5, false);
  bub.lineTo(-0.4, -0.75);
  bub.lineTo(-0.75, -1.25);
  bub.lineTo(0.05, -0.75);
  bub.absarc(0.75, -0.35, 0.4, PI * 1.5, PI * 2, false);
  bub.absarc(0.75, 0.55, 0.4, 0, PI / 2, false);
  const ask = mesh(
    new THREE.ExtrudeGeometry(bub, { depth: 0.3, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 }),
    mats.cream,
  );
  add(ask, cells[3].stage, -1.75, 2.35, -0.1);
  const dots = [0, 1, 2].map((k) => add(kit.ball(0.15, mats.tomato), ask, -0.55 + k * 0.55, 0.1, 0.42));
  const bars = [1.1, 1.9, 1.5, 2.7].map((h, k) => {
    const b = add(
      box(0.55, 1, 0.55, [mats.sun, mats.tomato, mats.cobalt, mats.cream][k], 0.05),
      cells[3].stage,
      0.35 + k * 0.72,
      0,
      0.1,
    );
    return { b, h };
  });
  add(box(3.2, 0.22, 1.1, mats.birch, 0.05), cells[3].stage, 1.4, 0.28, 0.1);

  const LEN = 2.6,
    cyc = new Cycle(LEN * 4 - 0.01, [0, LEN, LEN * 2, LEN * 3], step, calm, 0.3);
  let forced = -1;
  const open = (k: number) => {
    cyc.t = k * LEN + 0.01;
    forced = k;
    cells[k].s.kick(4);
    sfx.knock(260 + k * 60);
  };
  const picks: Pick[] = cells.map((c, k) => ({ obj: c.o, cursor: "pointer", down: () => open(k) }));
  return {
    g,
    picks,
    play: () => open((Math.max(0, cyc.step) + 1) % 4),
    probe: () => [cyc.step, forced],
    update(_q, dt, t, live) {
      const run = cyc.tick(dt, live),
        k = Math.min(3, Math.floor(run / LEN)),
        f = run / LEN - k;
      cells.forEach((c, j) => {
        c.s.target = j === k ? 1 : 0;
        const x = c.s.step(dt);
        c.stage.position.z = x * 0.35;
        c.stage.scale.setScalar(1 + x * 0.09);
      });
      lightTags(
        cells.map((c) => c.tag),
        live ? k : -1,
        dt,
      );
      const on = (j: number) => (j === k ? f : 1);
      tiles.forEach((o, j) =>
        o.scale.setScalar(
          Math.max(
            0.01,
            back(
              span(
                on(0),
                0.06 + (j % 3) * 0.12 + (j > 2 ? 0.3 : 0),
                0.3 + (j % 3) * 0.12 + (j > 2 ? 0.3 : 0),
              ),
            ),
          ),
        ),
      );
      presses.forEach((o) => {
        const beat = k === 1 ? Math.pow(Math.max(0, Math.sin(t * 6)), 4) : 0;
        o.m.position.z = 0.5 - beat * 0.42;
        o.b.scale.z = 1 - beat * 0.5;
      });
      const wide = k === 2 ? smooth(span(f, 0.12, 0.4)) * (1 - smooth(span(f, 0.85, 1))) : 0;
      shell.forEach((o) => o.s.position.copy(o.d).multiplyScalar(0.86 + wide * (o.d.z ? 0.9 : 1.05)));
      shell[3].s.position.y = -wide * 0.9;
      shell[3].s.rotation.x = wide * 0.9;
      core.rotation.y = 0.5 + (k === 2 ? wide * 0.7 : 0);
      dots.forEach((o, j) => o.scale.setScalar(k === 3 ? 0.8 + 0.5 * Math.max(0, Math.sin(t * 7 - j)) : 1));
      bars.forEach((o, j) => {
        const h = Math.max(0.05, o.h * back(span(on(3), 0.3 + j * 0.1, 0.55 + j * 0.1)));
        o.b.scale.y = h;
        o.b.position.y = 0.38 + h / 2;
      });
    },
  };
}
