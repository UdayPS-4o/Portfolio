import * as THREE from "three";
import { rng } from "../../../_shared/kit";
import { ITEM } from "../crowd";
import { C, place, type Build } from "../kit";
import { formation, paint } from "../shapes";
import { band, route } from "./motion";

/** An old block that nobody changes, and a line of people who carry its data out to a phone. */
export const fieldOps: Build = (kit, root) => {
  const az = -0.3,
    r = rng(71),
    line = 300,
    crew = 60,
    crowd = formation(line + crew + 1);
  root.add(kit.flat(kit.rrect(66, 40, 6, 0, -1), "#ffbf80"));
  /* the ERP: a filing block with the original data files */
  const erp = new THREE.Group();
  erp.add(kit.block(25, 20.5, 11, "#b9b2a4", 0.35));
  const drawers = kit.canvas(1000, 680, (g) => {
    g.fillStyle = "#a9a294";
    g.fillRect(0, 0, 1000, 680);
    const names = ["STOCK", "ORDERS", "PARTY", "INVOICE", "ITEMS", "LEDGER"];
    for (let i = 0; i < 6; i++) {
      const x = 24 + (i % 3) * 322,
        y = 200 + Math.floor(i / 3) * 236;
      g.fillStyle = "#cbc5b8";
      g.fillRect(x, y, 306, 218);
      g.fillStyle = "#fffdf3";
      g.fillRect(x + 28, y + 26, 250, 84);
      kit.type(g, 50);
      g.fillStyle = C.ink;
      g.fillText(names[i], x + 153, y + 70);
      g.fillStyle = "#7c766a";
      g.fillRect(x + 93, y + 148, 120, 22);
    }
    kit.type(g, 92);
    g.fillStyle = C.ink;
    g.fillText("Desktop ERP", 500, 74);
    kit.type(g, 50, 600);
    g.fillText("FoxPro files, unchanged", 500, 154);
  });
  const front = new THREE.Mesh(
    kit.keep(new THREE.PlaneGeometry(24, 16.3)),
    kit.keep(new THREE.MeshLambertMaterial({ map: drawers.t })),
  );
  front.position.set(0, 12, 5.53);
  erp.add(front);
  root.add(place(erp, 0, 0, -13));
  /* the ORM is the only way in and out: a gate in front of the files */
  const gate = kit.block(20, 3.6, 3, C.ink, 0.3),
    gateName = kit.word("DBF ORM", 2.5, C.white, true);
  gateName.position.set(0, 1.8, -4.96);
  root.add(place(gate, 0, null, -6.5), gateName);

  /* WhatsApp message */
  const chat = kit.canvas(640, 470, (g) => {
    g.fillStyle = "#d9fbd0";
    g.fillRect(0, 0, 640, 470);
    kit.type(g, 74);
    g.textAlign = "left";
    g.fillStyle = "#0b5c31";
    g.fillText("WhatsApp", 40, 66);
    [C.coral, C.cobalt, C.butter].forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath();
      g.roundRect(40 + i * 190, 130, 170, 170, 20);
      g.fill();
    });
    g.fillStyle = "#0b5c31";
    g.fillRect(40, 336, 520, 26);
    g.fillRect(40, 388, 340, 26);
  });
  const bubble = kit.panel(16, 12, 1.4, C.leaf, chat.t, 0.7);
  root.add(place(bubble, -23, 0.6, 3, 0.02));
  const tail = kit.block(3, 3, 1.3, C.leaf, 0.2);
  tail.rotation.z = Math.PI / 4;
  tail.position.set(-28, 1.2, 3);
  root.add(tail);

  /* the phone that fills up */
  let rows = 0,
    drawn = -1;
  const labels = ["Invoice", "Stock", "Report", "Order", "Invoice", "Transfer"];
  const app = kit.canvas(420, 800, () => {});
  const drawApp = () =>
    app.redraw((g) => {
      g.fillStyle = C.white;
      g.fillRect(0, 0, 420, 800);
      g.fillStyle = C.cobalt;
      g.fillRect(0, 0, 420, 128);
      kit.type(g, 58);
      g.fillStyle = C.white;
      g.fillText("Live", 210, 70);
      for (let i = 0; i < 6; i++) {
        const y = 150 + i * 106;
        g.fillStyle = i < rows ? "#e3f7ea" : "#eceef6";
        g.beginPath();
        g.roundRect(22, y, 376, 90, 16);
        g.fill();
        if (i >= rows) continue;
        kit.type(g, 46, 700);
        g.textAlign = "left";
        g.fillStyle = C.ink;
        g.fillText(labels[i], 48, y + 47);
        g.fillStyle = C.leaf;
        g.beginPath();
        g.arc(356, y + 45, 17, 0, 7);
        g.fill();
      }
    });
  drawApp();
  const phone = kit.panel(11, 20.5, 1.3, C.ink, app.t, 0.6);
  root.add(place(phone, 23.5, 0, 0, -0.16));
  root.add(
    place(
      kit.sign("Web and mobile", { bg: C.cobalt, fg: C.white, size: 1.7, post: 0 }),
      kit.portrait ? 20 : 22.5,
      20.9,
      0,
      -0.16,
    ),
  );

  /* the walkway */
  const inWay: [number, number][] = [
      [-22, 7],
      [-17, 11],
      [-9, 11],
      [-6, 5],
      [-5.5, -6],
    ],
    outWay: [number, number][] = [
      [5.5, -6],
      [6, 5],
      [10, 10],
      [17, 9],
      [21.5, 2.5],
    ];
  root.add(kit.flat(band(inWay, 4), C.leaf), kit.flat(band(outWay, 4), C.cobalt));
  const a = route(inWay),
    b = route(outWay);
  root.add(
    place(kit.sign("Gemini agent", { bg: C.tomato, fg: C.white, size: 1.7, post: 0 }), -13, 0, 16.4, az),
  );
  for (let k = 0; k < line; k++) paint(crowd, k, k % 2 ? C.white : C.pink);
  // the agent, larger than the others, reads every message that passes
  const agent = line;
  paint(crowd, agent, C.tomato);
  crowd.s[agent] = 5;
  crowd.x[agent] = -12.5;
  crowd.z[agent] = 7;
  crowd.r[agent] = 0.2;
  for (let k = 0; k < crew; k++) {
    const q = agent + 1 + k;
    crowd.x[q] = -11 + (k % 30) * 0.76 + r() * 0.2;
    crowd.z[q] = -13 + (k < 30 ? -2 : 2) + (r() - 0.5) * 2;
    crowd.y[q] = 20.5;
    paint(crowd, q, ["#8b8577", "#d9d2c0", "#6f6a5f"][k % 3]);
  }
  let burst = -9,
    time = 0;
  return {
    crowd,
    cam: { at: [0, 7.6, -1], az, el: 0.42, w: 64, h: 43 },
    rogue: { reach: 36, z: 19.5 },
    update({ t }) {
      time = t;
      const age = t - burst,
        fast = age < 5.5;
      for (let k = 0; k < line; k++) {
        const going = k < line / 2,
          w = going ? a : b,
          q = going ? k : k - line / 2,
          s = ((((q / (line / 2)) * w.length + t * 2.4) % w.length) + w.length) % w.length,
          p = w.at(s, (q % 3) - 1);
        if (Math.abs(p.x - crowd.x[k]) + Math.abs(p.z - crowd.z[k]) > 9) crowd.jump[k] = 1;
        crowd.x[k] = p.x;
        crowd.z[k] = p.z;
        crowd.r[k] = p.r;
        crowd.s[k] = Math.min(1, s * 0.8, (w.length - s) * 0.8);
        const green = fast && Math.abs(s + (going ? 0 : a.length) - age * 11) < 5;
        crowd.item[k] = green
          ? ITEM.order
          : going
            ? q % 3 === 1
              ? ITEM.sheet
              : 0
            : q % 3 !== 1
              ? ITEM.sheet
              : 0;
        crowd.arm[k] = crowd.item[k] ? 1 : 0;
      }
      crowd.arm[agent] = age > 0.4 && age < 2 ? 1 : 0;
      const scale = age < 0.5 && age > 0 ? 1 + Math.sin((age / 0.5) * Math.PI) * 0.12 : 1;
      bubble.scale.setScalar(scale);
      rows = fast && age < 4.4 ? Math.min(5, 3 + Math.floor(age / 3)) : 1 + (Math.floor(t / 0.9) % 6);
      if (age > 4.4 && age < 7) rows = 6;
      if (rows !== drawn) {
        drawn = rows;
        drawApp();
      }
    },
    act() {
      burst = time;
      return "A catalog message comes in. Follow the yellow order.";
    },
    who: (k) =>
      k === agent
        ? "The Gemini agent, reading each message."
        : k > agent
          ? "The desktop software. Nothing changes up here."
          : k < line / 2
            ? "A WhatsApp message on its way to the data files."
            : "An update on its way to web and mobile.",
  };
};
