/* About: the service side of the machine is open. Four drawers show how he works, one for each thing he does. */
import * as THREE from "three";
import { CAPABILITIES } from "../../../_shared/content";
import { damp, smooth } from "../../../_shared/kit";
import { INK } from "../kit";
import type { Ctx, StageSet } from "../types";

const COLOR = ["#ffd23e", "#19c6b0", "#ff7ab8", "#5b77ff"];
const W = 6.1,
  H = 3.15,
  DEEP = 5;

/** `side` is the x of the machine's left wall; the drawers slide out towards -x. */
export function createAbout({ kit, sound, step }: Ctx, side: number): StageSet {
  const { mat, box, mesh, keep, print, words, round, texture } = kit;
  const group = new THREE.Group();
  group.position.set(side, 0, -3.4);
  group.rotation.y = -Math.PI / 2; // from here on +z points out of the machine
  const well = box(
    W + 0.8,
    4 * (H + 0.18) + 0.8,
    0.12,
    mat("#fff3dc", 0.5, 0, { emissive: "#7a6648" }),
    0,
    1.6,
    0.03,
    0.05,
  );
  group.add(well);

  const drawers = CAPABILITIES.map((c, i) => {
    const g = new THREE.Group(),
      y = 2 + (3 - i) * (H + 0.14);
    const m = mat(COLOR[i], 0.35);
    g.add(
      box(W, 0.16, DEEP, m, 0, 0, -DEEP / 2, 0.04),
      box(W, 1.25, 0.2, m, 0, 0, 0, 0.1),
      box(0.16, 0.8, DEEP, m, -W / 2 + 0.08, 0, -DEEP / 2, 0.04),
      box(0.16, 0.8, DEEP, m, W / 2 - 0.08, 0, -DEEP / 2, 0.04),
    );
    const name = print(
      W - 0.5,
      0.95,
      (p, w, h) =>
        words(p, c.title, w / 2, h * 0.54, h * 0.5, i === 3 ? "#fff" : INK, {
          align: "center",
          max: w * 0.96,
        }),
      130,
    ).mesh;
    name.position.set(0, 0.63, 0.115);
    g.add(name);
    g.position.set(0, y, 0);
    g.userData.act = () => act(i);
    group.add(g);
    return { g, out: 0.5, floor: new THREE.Group() };
  });
  drawers.forEach((d) => {
    d.floor.position.set(0, 0.16, -1.5);
    d.g.add(d.floor);
  });

  // product engineering: a phone and a browser window that show the same screen
  let page = 0;
  const ui = (c: CanvasRenderingContext2D, w: number, h: number) => {
    const col = COLOR[(page + 2) % 4];
    round(c, 0, 0, w, h, 16, "#fff");
    round(c, 0, 0, w, h * 0.16, 12, INK);
    round(c, w * 0.07, h * 0.24, w * 0.86, h * 0.34, 14, col);
    for (let k = 0; k < 2; k++)
      round(c, w * (0.07 + k * 0.45), h * 0.66, w * 0.41, h * 0.25, 12, k === page % 2 ? INK : "#e6e8ef");
  };
  const web = print(2.6, 1.7, ui, 90, false),
    app = print(0.98, 1.72, ui, 110, false);
  const webBox = box(2.8, 1.9, 0.18, mat(INK, 0.3), -0.9, 0, 0, 0.12),
    phone = box(1.12, 1.92, 0.2, mat(INK, 0.3), 1.5, 0, 0.3, 0.16);
  web.mesh.position.set(0, 0, 0.1);
  app.mesh.position.set(0, 0, 0.11);
  webBox.add(web.mesh);
  phone.add(app.mesh);
  drawers[0].floor.add(webBox, phone);

  // automation: a rank of workers that all move in the same beat
  const workers = Array.from({ length: 14 }, (_, i) => {
    const b = box(
      0.52,
      0.9,
      0.52,
      i % 2 ? "#ffffff" : INK,
      -2.2 + (i % 7) * 0.735,
      0,
      i < 7 ? 0.55 : -0.35,
      0.1,
    );
    drawers[1].floor.add(b);
    return b;
  });

  // reverse engineering: scrambled tiles turn over and read as words
  const CODE = ["%7Bx9", "0x4F", "?#~!"],
    PLAIN = ["sign in", "book", "done"];
  const tiles = CODE.map((s, i) => {
    const tile = new THREE.Group(),
      face = (t: string, bg: string, fg: string) =>
        texture(256, 192, (c, w, h) => {
          round(c, 0, 0, w, h, 0, bg);
          words(c, t, w / 2, h * 0.52, 68, fg, { align: "center", max: w * 0.88 });
        }).tex;
    const plain = mat("#ffffff", 0.4),
      m = (t: THREE.Texture) => keep(new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }));
    const b = mesh(keep(new THREE.BoxGeometry(1.6, 1.2, 0.3)), [
      plain,
      plain,
      plain,
      plain,
      m(face(s, INK, "#ff7ab8")),
      m(face(PLAIN[i], "#ffffff", INK)),
    ]);
    tile.add(b);
    tile.position.set(-1.8 + i * 1.8, 0.95, 0.2);
    drawers[2].floor.add(tile, box(0.2, 0.4, 0.2, INK, -1.8 + i * 1.8, 0, 0.2, 0.03));
    return tile;
  });

  // LLM and agentic systems: a question on one side, bars on the other
  const ask = print(
    2.1,
    1.3,
    (c, w, h) => {
      round(c, 0, 0, w, h * 0.8, 34, "#fff");
      c.beginPath();
      c.moveTo(w * 0.16, h * 0.76);
      c.lineTo(w * 0.12, h);
      c.lineTo(w * 0.36, h * 0.76);
      c.fill();
      words(c, "ask", w / 2, h * 0.42, h * 0.42, "#2b4bff", { align: "center" });
    },
    130,
  ).mesh;
  const askBox = new THREE.Group();
  askBox.add(ask);
  askBox.position.set(-1.6, 1.05, 0.2);
  drawers[3].floor.add(askBox);
  const bars = [0.8, 1.5, 1.1, 1.9].map((h, i) => {
    const b = box(
      0.48,
      h,
      0.48,
      ["#ffd23e", "#ffffff", "#ff7a3d", "#19c6b0"][i],
      0.4 + i * 0.62,
      0,
      0.1,
      0.08,
    );
    drawers[3].floor.add(b);
    return { b, h };
  });

  let open = 0,
    amount = 0,
    tick = 0,
    flips = 0;
  const act = (which?: number) => {
    open = which ?? (open + 1) % 4;
    step(open);
    page++;
    web.repaint();
    app.repaint();
    flips++;
    sound.tone(260 + open * 70, { dur: 0.16, type: "triangle" });
  };
  return {
    group,
    pose: {
      at: [side - 2.4, 8.6, -3.2],
      az: -0.98,
      el: 0.3,
      w: 11.6,
      h: 14.4,
      phone: { w: 10.4, h: 14, at: [side - 2, 8.5, -3.2] },
    },
    unfold(k) {
      amount = smooth(k);
      group.visible = k > 0.001;
    },
    act,
    update(dt, t) {
      tick += dt;
      drawers.forEach((d, i) => {
        d.out = damp(d.out, amount * (1.1 + i * 0.95 + (i === open ? 1.5 : 0)), 5, dt);
        d.g.position.z = d.out + 0.1;
      });
      const beat = Math.abs(Math.sin(t * 3.1)) * 0.55;
      workers.forEach((w) => (w.position.y = 0.45 + beat));
      tiles.forEach((tile, i) => {
        const want = (Math.floor((t - i * 0.25) / 2.6) + flips) % 2 ? Math.PI : 0;
        tile.rotation.y = damp(tile.rotation.y, want, 6, dt);
      });
      bars.forEach((b, i) => {
        const k = 0.62 + 0.38 * Math.sin(t * 1.5 + i * 1.1);
        b.b.scale.y = k;
        b.b.position.y = (b.h * k) / 2;
      });
      askBox.rotation.z = Math.sin(t * 1.8) * 0.06;
      if (tick > 2.8) {
        tick = 0;
        page++;
        web.repaint();
        app.repaint();
      }
    },
  };
}
