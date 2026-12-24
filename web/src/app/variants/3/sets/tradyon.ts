/* Tradyon: the logic board's processor. A question comes in, the memory is asked, a chart grows out of the answer. */
import * as THREE from "three";
import { ROLE_FLOW } from "../../_shared/story";
import { C, ease, hump, pill, pop, type Stage, type Workshop } from "../build";

const ROWS = 6,
  COLS = 14,
  STICKS = 4;

export function tradyonStage(w: Workshop): Stage {
  const flow = ROLE_FLOW.tradyon;
  const g = w.group();
  const board = w.box(13.4, 0.3, 8.2, w.mat("#1c9c74", 0.5), 0.14);
  board.position.y = 0.15;
  g.add(board);

  // copper lanes: question to processor, processor to memory, processor to screen
  const copper = w.metal("#ffb469", 0.35);
  const inLane = w.lane(
    [
      [-5.6, 2.1],
      [-3.4, 2.1],
      [-2.0, 1.1],
      [0, 1.1],
    ],
    0.42,
    copper,
    0.32,
  );
  const memLane = w.lane(
    [
      [0, 1.1],
      [0, -0.6],
      [-0.9, -1.6],
      [-0.9, -2.6],
    ],
    0.42,
    copper,
    0.325,
  );
  const outLane = w.lane(
    [
      [0, 1.1],
      [2.2, 1.1],
      [3.4, 0.3],
      [4.6, 0.3],
    ],
    0.42,
    copper,
    0.32,
  );
  g.add(inLane.mesh, memLane.mesh, outLane.mesh);

  // question: a speech bubble
  const bShape = new THREE.Shape();
  bShape.moveTo(-1.2, -0.75);
  bShape.lineTo(-1.0, -1.35);
  bShape.lineTo(-0.35, -0.8);
  bShape.lineTo(1.2, -0.8);
  bShape.quadraticCurveTo(1.6, -0.8, 1.6, -0.4);
  bShape.lineTo(1.6, 0.6);
  bShape.quadraticCurveTo(1.6, 1, 1.2, 1);
  bShape.lineTo(-1.2, 1);
  bShape.quadraticCurveTo(-1.6, 1, -1.6, 0.6);
  bShape.lineTo(-1.6, -0.4);
  bShape.quadraticCurveTo(-1.6, -0.75, -1.2, -0.75);
  const bubble = w.group(w.cut(bShape, 0.34, w.mat(C.cobalt, 0.4), 0.08));
  const ask = w.words("Which goods,\nwhich country?", 0.36, "#fff", 700);
  ask.position.set(0, 0.1, 0.18);
  bubble.add(ask);
  g.add(bubble);

  // processor
  const chip = w.group();
  const die = w.box(3.1, 0.5, 2.7, w.mat(C.black, 0.35), 0.1);
  chip.add(die);
  const legs = w.many(new THREE.BoxGeometry(0.16, 0.14, 0.34), w.metal(C.gold, 0.25), 36);
  const m = new THREE.Matrix4();
  for (let i = 0; i < 36; i++) {
    const u = -1.25 + (i % 9) * 0.312;
    if (i < 18) m.makeTranslation(u * 1.06, -0.12, i < 9 ? 1.48 : -1.48);
    else m.makeRotationY(Math.PI / 2).setPosition(i < 27 ? 1.68 : -1.68, -0.12, u * 0.92);
    legs.setMatrixAt(i, m);
  }
  chip.add(legs);
  const name = w.words("Dify workflow", 0.36, "#fff", 800);
  name.rotation.x = -Math.PI / 2;
  name.position.set(0, 0.256, 0.92);
  chip.add(name);
  const cores = [0, 1, 2].map((i) => {
    const on = new THREE.MeshStandardMaterial({
      color: "#3a4666",
      roughness: 0.4,
      emissive: "#ff5a1f",
      emissiveIntensity: 0,
    });
    const c = w.box(0.82, 0.34, 1.15, on, 0.08);
    c.position.set(-0.96 + i * 0.96, 0.32, -0.3);
    chip.add(c);
    const n = w.words(String(i + 1), 0.6, "#fff", 800);
    n.rotation.x = -Math.PI / 2;
    n.position.set(c.position.x, 0.495, -0.3);
    chip.add(n);
    return c;
  });
  chip.position.set(0, 0.62, 1.1);
  g.add(chip);

  // memory: four sticks full of cells
  const bank = w.group();
  for (let i = 0; i < STICKS; i++) {
    const s = w.box(7.2, 2.3, 0.18, w.mat("#0d5f86", 0.45), 0.05);
    s.position.set(0, 1.25 + i * 0.28, -i * 0.72);
    bank.add(s);
    const f = w.box(6.6, 0.22, 0.2, w.metal(C.gold, 0.25), 0.02);
    f.position.set(0, 0.2 + i * 0.28, -i * 0.72);
    bank.add(f);
  }
  const cells = w.many(
    new THREE.BoxGeometry(0.36, 0.24, 0.12),
    new THREE.MeshStandardMaterial({ roughness: 0.4 }),
    ROWS * COLS,
  );
  bank.add(cells);
  const sign = w.print(2.7, 0.62, 0.16, 120, (c, W, H) => {
    pill(c, 0, 0, W, H, 20, "#fff");
    c.fillStyle = C.ink;
    c.textAlign = "center";
    c.font = w.type(50, 800);
    c.fillText("BigQuery", W / 2, H / 2 + 17);
  });
  sign.mesh.position.set(-2.1, 3.6, -2.0);
  bank.add(sign.mesh);
  bank.position.set(-1.2, 0.3, -2.4);
  g.add(bank);

  // answer: a screen on which the chart really grows
  const screen = w.group();
  const back = w.slab(4.5, 4.4, 0.28, 0.34, w.mat("#1b2335", 0.35), 0.06);
  const panel = w.print(4.2, 4.1, 0.24, 110, () => {});
  panel.mesh.position.z = 0.145;
  screen.add(back, panel.mesh);
  const colors = ["#ff5a1f", "#ffc02e", "#12936a", "#2450e0", "#ff5a7d"];
  const high = [1.0, 1.75, 1.3, 2.35, 1.95];
  const bars = colors.map((c, i) => {
    const b = w.box(0.52, 1, 0.52, w.mat(c, 0.35), 0.05);
    b.position.set(-1.45 + i * 0.72, 0, 0.42);
    screen.add(b);
    return b;
  });
  screen.position.set(4.35, 2.55, -0.6);
  screen.rotation.set(-0.1, -0.32, 0);
  g.add(screen);
  let words = -1;
  const drawPanel = (n: number) => {
    if (n === words) return;
    words = n;
    panel.draw((c, W, H) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, W, H);
      const lines = [0.8, 0.62, 0.72];
      lines.forEach((l, i) => i < n && pill(c, 34, 34 + i * 34, (W - 68) * l, 18, 9, i ? "#c8d2e6" : C.ink));
      c.fillStyle = "#dfe5f0";
      for (let i = 0; i < 4; i++) c.fillRect(34, H - 60 - i * 66, W - 68, 3);
      c.fillStyle = C.ink;
      c.fillRect(34, H - 60, W - 68, 5);
    });
  };
  drawPanel(0);

  // pulses on the lanes
  const beadM = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const beads = Array.from({ length: 7 }, () => {
    const b = w.mesh(new THREE.SphereGeometry(0.19, 16, 12), beadM);
    g.add(b);
    return b;
  });
  const p = new THREE.Vector3(),
    col = new THREE.Color();
  const run = (b: THREE.Mesh, lane: typeof inLane, u: number) => {
    b.visible = u > 0 && u < 1;
    if (!b.visible) return;
    lane.curve.getPointAt(u, p);
    b.position.set(p.x, 0.52, p.z);
  };
  return {
    group: g,
    look: [0, 1.7, -0.1],
    fit: [15.4, 8.8],
    fitPhone: [14, 9.4],
    yaw: -0.26,
    pitch: 0.5,
    beats: [1.4, 1.6, 1.8, 1.3, 1.9],
    labels: [
      { text: flow[0].name, on: bubble, at: [-1.0, 1.0, 0], step: 0 },
      { text: "Processor", on: chip, at: [1.7, 0.45, -0.7], step: 1 },
      { text: "Trade data", on: bank, at: [3.3, 3.3, -2], step: 2 },
      { text: flow[3].name, on: screen, at: [1.5, 2.2, 0], step: 3 },
      { text: flow[4].name, on: screen, at: [1.9, -1.9, 0.3], step: 4 },
    ],
    picks: [bubble, chip, screen],
    press: () => true,
    pose: (s, t) => {
      const b = pop(s, 0, 0.45);
      bubble.scale.setScalar(Math.max(0.001, b));
      bubble.position.set(-4.7, 2.35 + Math.sin(t * 1.5) * 0.06, 2.1);
      bubble.rotation.y = 0.12;
      run(beads[0], inLane, ease(s, 0.5, 1.02));
      cores.forEach((c, i) => {
        const h = hump(s, 1 + i * 0.28, 1.5 + i * 0.28) + hump(s, 2.7, 3.1) * 0.8;
        c.position.y = 0.32 + h * 0.2;
        (c.material as THREE.MeshStandardMaterial).emissiveIntensity =
          h * 0.9 + (s > 1.4 + i * 0.28 ? 0.35 : 0);
        run(beads[1 + i], memLane, ease(s, 1.6 + i * 0.16, 2.1 + i * 0.16));
      });
      const seek = s - 2;
      for (let i = 0; i < ROWS * COLS; i++) {
        const x = i % COLS,
          y = Math.floor(i / COLS);
        const hit = seek > 0 && (x * 7 + y * 5) % 11 === 0;
        const scan = seek > 0 && seek < 1 && Math.abs(x / COLS - ((seek * 2) % 1)) < 0.09;
        const k = hit ? ease(seek, (x / COLS) * 0.5, (x / COLS) * 0.5 + 0.12) : 0;
        m.makeTranslation(-3.05 + x * 0.47, 0.62 + y * 0.3, 0.14 + k * 0.16);
        cells.setMatrixAt(i, m);
        cells.setColorAt(i, col.set(k > 0.4 ? "#ffc02e" : scan ? "#9fe0ff" : "#3d9ac4"));
      }
      cells.instanceMatrix.needsUpdate = true;
      if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
      run(beads[4], memLane, 1 - ease(s, 2.55, 2.95));
      run(beads[5], outLane, ease(s, 2.95, 3.3));
      run(beads[6], outLane, ease(s, 3.5, 3.95));
      drawPanel(s >= 3.8 ? 3 : s >= 3.55 ? 2 : s >= 3.3 ? 1 : 0);
      bars.forEach((q, i) => {
        const h = Math.max(0.03, high[i] * pop(s, 4 + i * 0.12, 4.4 + i * 0.12));
        q.scale.y = h;
        q.position.y = -1.5 + h / 2;
      });
    },
  };
}
