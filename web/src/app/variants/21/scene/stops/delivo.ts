import * as THREE from "three";
import { rng } from "../../../_shared/kit";
import { ITEM } from "../crowd";
import { C, place, type Build } from "../kit";
import { formation, paint } from "../shapes";

const COUNT = 9000,
  LANE = COUNT / 3,
  ACROSS = 30,
  LONG = 50;
/** Nine thousand people, three carrier gates, and a hundred pallets of a thousand parcels each. */
export const delivo: Build = (kit, root) => {
  const az = 0.24,
    r = rng(41),
    crowd = formation(COUNT),
    laneX = [-19.5, 0, 19.5],
    width = 16,
    deep = LANE / ACROSS,
    names = ["Bluedart", "Bombino Exp", "Partners"],
    colors = [C.white, C.butter, C.coral],
    shirts = [
      [C.white, "#dfe6ff", C.sky],
      [C.butter, "#ffe08a", "#ffad1f"],
      [C.coral, C.pink, C.tomato],
    ];
  const dx = new Float32Array(COUNT),
    dz = new Float32Array(COUNT);
  laneX.forEach((x, i) => {
    root.add(kit.flat(kit.rrect(width + 1.4, LONG + 3, 1.2, x, -5), ["#3557ef", "#2f51ea", "#3557ef"][i]));
    const beam = kit.block(width + 3, 4.6, 1.8, colors[i], 0.3);
    beam.position.set(x, 8.2, -7);
    for (const s of [-1, 1]) {
      const p = kit.block(1.5, 8, 1.8, colors[i], 0.25);
      p.position.set(x + s * (width / 2 + 0.7), 4, -7);
      root.add(p);
    }
    const label = kit.word(names[i], kit.portrait ? 3.1 : 2.7, i === 2 ? C.white : C.ink, true);
    label.position.set(x, 8.2, -6.05);
    root.add(beam, label);
    for (let q = 0; q < LANE; q++) {
      const k = q * 3 + i;
      dx[k] = x + ((q % ACROSS) / (ACROSS - 1) - 0.5) * width + (r() - 0.5) * 0.24;
      dz[k] = (Math.floor(q / ACROSS) / deep) * LONG + (r() - 0.5) * 0.2;
      crowd.x[k] = dx[k];
      crowd.r[k] = Math.PI;
      crowd.item[k] = r() < 0.13 ? ITEM.parcel : 0;
      paint(crowd, k, shirts[i][Math.floor(r() * 3)]);
    }
  });
  /* 100 pallets, each printed as 10 x 10 x 10 parcels */
  const face = kit.canvas(320, 320, (g) => {
    for (let a = 0; a < 10; a++)
      for (let b = 0; b < 10; b++) {
        g.fillStyle = ["#d79b5c", "#cf9152", "#e0a869", "#d59757"][(a * 7 + b * 3) % 4];
        g.fillRect(a * 32, b * 32, 32, 32);
        g.fillStyle = "#f0cf9c";
        g.fillRect(a * 32 + 13, b * 32, 6, 32);
        g.strokeStyle = "#8f5c2a";
        g.lineWidth = 2.4;
        g.strokeRect(a * 32 + 1, b * 32 + 1, 30, 30);
      }
  });
  const pallets = new THREE.InstancedMesh(
      kit.keep(new THREE.BoxGeometry(2.4, 2.4, 2.4)),
      kit.keep(new THREE.MeshStandardMaterial({ map: face.t, roughness: 0.8, envMapIntensity: 0.3 })),
      100,
    ),
    m = new THREE.Matrix4();
  for (let i = 0; i < 100; i++) {
    m.makeRotationY((r() - 0.5) * 0.08);
    m.setPosition(((i % 20) - 9.5) * 2.95, 1.25, -23.5 - Math.floor(i / 20) * 3);
    pallets.setMatrixAt(i, m);
  }
  kit.shadowed(pallets);
  pallets.frustumCulled = false;
  root.add(pallets);
  const tally = kit.sign("100 pallets of 1,000 = 100k parcels", {
    size: 1.55,
    post: 3.6,
    bg: C.navy,
    fg: C.white,
  });
  root.add(place(tally, -16, 0.1, -39, az * 0.5));

  /* dashboard */
  let live = -1;
  const rows = ["Bluedart", "Bombino Exp", "Partners"];
  const board = kit.canvas(900, 420, () => {});
  const drawBoard = () =>
    board.redraw((g) => {
      g.fillStyle = C.white;
      g.fillRect(0, 0, 900, 420);
      kit.type(g, 76);
      g.textAlign = "left";
      g.fillStyle = C.ink;
      g.fillText("Dashboard", 44, 66);
      rows.forEach((n, i) => {
        g.fillStyle = i === live ? "#fff0bd" : "#eef2ff";
        g.fillRect(36, 124 + i * 94, 828, 80);
        kit.type(g, 48, 700);
        g.textAlign = "left";
        g.fillStyle = C.ink;
        g.fillText(n, 60, 166 + i * 94);
        g.fillStyle = [C.cobalt, C.butter, C.coral][i];
        g.fillRect(470, 146 + i * 94, i === live ? 370 : 210 + i * 40, 36);
      });
    });
  drawBoard();
  const screen = kit.panel(27, 12.6, 1, C.ink, board.t, 0.5);
  root.add(place(screen, 16.5, 0, -41, 0.1));

  /* one shipment, carried over everybody's heads */
  const big = new THREE.Group(),
    box = kit.block(7, 4.6, 5.6, "#dba063", 0.25),
    tape = kit.block(1.3, 4.66, 5.66, C.cream, 0.1),
    plate = kit.block(6.4, 0.2, 3, C.white, 0.05),
    lid = kit.word("Order", 2.3, C.ink);
  plate.position.set(0, 4.7, 0.5);
  lid.position.set(0, 4.86, 0.5);
  big.add(box, tape, plate, lid);
  root.add(big);
  let from = -9,
    time = 0,
    lane = 0;
  const TRIP = 5;
  const send = () => {
    from = time;
    lane = (lane + 1) % 3;
    live = -1;
    drawBoard();
  };
  return {
    crowd,
    cam: { at: [0, 2, -7.4], az, el: 0.74, w: 70, h: 63 },
    rogue: { reach: 36, z: 34 },
    update({ t }) {
      time = t;
      if (t - from > TRIP + 3.4) send();
      const a = (t - from) / TRIP,
        zBig = 30 - a * 50;
      for (let k = 0; k < COUNT; k++) {
        const s = (((dz[k] - t * 1.7) % LONG) + LONG) % LONG,
          z = s - 19;
        if (Math.abs(z - crowd.z[k]) > 20) crowd.jump[k] = 1;
        crowd.z[k] = z;
        crowd.s[k] = Math.min(1, s * 0.5, (LONG - s) * 0.7);
        crowd.arm[k] =
          crowd.item[k] ||
          (k % 3 === lane && a < 1 && Math.abs(z - zBig) < 5 && Math.abs(dx[k] - laneX[lane]) < 5)
            ? 1
            : 0;
      }
      const e = Math.min(1, Math.max(0, a));
      big.visible = a < 1.12;
      big.position.set(
        laneX[lane] + Math.sin(e * 9) * 0.7,
        1.35 + Math.sin(t * 7) * 0.16,
        Math.max(-19, zBig),
      );
      if (zBig < -2 && zBig > -12) big.position.y = 1.25;
      big.rotation.set(Math.sin(t * 5) * 0.05, Math.sin(e * 7) * 0.12, Math.cos(t * 4.4) * 0.05);
      big.scale.setScalar(Math.max(0.001, Math.min(1, e * 9, (1.12 - a) * 8)));
      if (a > 1 && live !== lane) {
        live = lane;
        drawBoard();
      }
    },
    act() {
      send();
      return `One order, on its way to ${names[lane]}.`;
    },
    who: (k) =>
      `One of 9,000+ users. ${crowd.item[k] ? "Carrying a parcel to" : "Walking to"} ${names[k % 3]}.`,
  };
};
