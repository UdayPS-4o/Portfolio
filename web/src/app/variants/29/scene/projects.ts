/* The steel block: Field Ops, EHR, Checkout, Ticketing and Copy Trading. */
import * as THREE from "three";
import { rng } from "../../_shared/kit";
import { project } from "../../_shared/content";
import { PROJECT_FLOW } from "../../_shared/story";
import { Parts, roundRect, type Kit } from "./kit";
import { bob, ease, person, place, pop, tray, travel, type Room } from "./room";

const INK = "#22302b",
  WHITE = "#fffaf0";

/* ----------------------------------------------------------- Field Ops --- */
/** Two offices, one wall. The new side sends orders through a hatch; the old side never changes. */
export function fieldOpsRoom(kit: Kit): Room {
  const flow = PROJECT_FLOW.fieldops;
  const { group, p } = tray(kit, {
    wall: "#a8dcc4",
    floor: "#e9f4ea",
    core: "#1f6b52",
    name: "Field Ops",
    side: "both",
  });
  // the old half: brown paper on the wall, lino floor, everything beige
  p.slab(5.9, 6.3, 0.1, -3.6, 0, -2.98, "#b98a5c")
    .slab(5.95, 0.03, 6.5, -3.55, 0, 0.2, "#c99c67")
    .slab(0.1, 6.3, 6.4, -6.5, 0, 0.1, "#a97b4f");
  for (let i = 0; i < 7; i++) p.slab(0.16, 6.2, 0.04, -6.2 + i * 0.9, 0, -2.9, "#a5764a");
  // wall between them with the hatch
  const wall = "#fffaf0";
  p.slab(0.5, 1.6, 6.5, -0.3, 0, 0.2, wall)
    .slab(0.5, 2, 6.5, -0.3, 3.5, 0.2, wall)
    .slab(0.5, 1.9, 2.6, -0.3, 1.6, -1.8, wall)
    .slab(0.5, 1.9, 1.6, -0.3, 1.6, 2.65, wall);
  p.slab(1, 0.14, 2.4, -0.3, 1.55, 0.7, "#e4502e").slab(0.24, 5.4, 0.06, -0.3, 0, 3.48, "#1f6b52");
  // old side: cabinets, the old program on its screen, paper, a clerk who looks up from nothing
  for (let i = 0; i < 3; i++) {
    p.box(1.3, 3.5, 1.2, -5.6 + i * 1.45, 0, -2.2, "#8d9a83", { r: 0.05 });
    for (let k = 0; k < 4; k++)
      p.box(1.1, 0.72, 0.08, -5.6 + i * 1.45, 0.14 + k * 0.84, -1.58, "#a3b098", { r: 0.03 }).slab(
        0.4,
        0.08,
        0.1,
        -5.6 + i * 1.45,
        0.5 + k * 0.84,
        -1.52,
        "#59634f",
      );
  }
  p.box(3.2, 1.35, 1.6, -4.2, 0, 1.5, "#8a5a35", { r: 0.06 })
    .box(0.9, 0.1, 0.6, -4.3, 1.35, 1.3, "#e5d9b8")
    .box(0.24, 0.5, 0.16, -4.3, 1.4, 1.25, "#e5d9b8")
    .box(2.3, 1.6, 0.16, -4.3, 1.8, 1.35, "#e5d9b8", { r: 0.06 });
  for (let k = 0; k < 6; k++)
    p.slab(0.7, 0.08, 0.9, -3 + (k % 2) * 0.05, 1.35 + k * 0.08, 1.5, k % 2 ? "#fff6e0" : "#f0e2c0");
  p.person(-5.9, 0, 1.2, { shirt: "#d9c7a0", hair: "#c9c4bb", ry: 0.9, reach: 0.9 });
  // new side
  p.box(3, 1.3, 1.5, 2, 0, -0.3, WHITE, { r: 0.1 }).box(2.5, 0.7, 2.2, 5.4, 0, 1.5, "#4fb58e", { r: 0.14 });
  group.add(p.mesh(kit.paint));
  group.add(place(kit.plate(flow[3].name, { size: 0.46, bg: "#e5d9b8", w: 2.6 }), -4.2, 0.66, 2.33));
  group.add(
    place(kit.plate(flow[2].name, { size: 0.46, bg: "#e4502e", fg: "#fffaf0" }), 1.0, 3.96, 0.7, { ry: 0 }),
  );
  const oldScreen = kit.screen(
    2.1,
    1.4,
    (g, W, H, v) => {
      g.fillStyle = "#153b7a";
      g.fillRect(0, 0, W, H);
      g.fillStyle = "#e5d9b8";
      g.fillRect(0, 0, W, H * 0.24);
      g.fillStyle = "#153b7a";
      g.font = `700 ${H * 0.19}px ${kit.signFont}`;
      g.fillText("FoxPro files", W * 0.05, H * 0.185);
      const rows = 3 + Math.round(v);
      for (let i = 0; i < rows; i++) {
        const fresh = i === 3;
        g.fillStyle = fresh ? "#ffd36b" : "#6f8fc4";
        g.fillRect(
          W * 0.05,
          H * (0.31 + i * 0.165),
          W * (fresh ? 0.9 : 0.6 + ((i * 37) % 30) / 100),
          H * 0.13,
        );
        if (!fresh) continue;
        g.fillStyle = INK;
        g.font = `700 ${H * 0.13}px ${kit.signFont}`;
        g.fillText("New order", W * 0.08, H * (0.415 + i * 0.165));
      }
    },
    130,
    0.8,
  );
  group.add(place(oldScreen.mesh, -4.3, 2.6, 1.44));
  // the phone with the message
  const wa = kit.screen(1.9, 3.3, (g, W, H, v) => {
    g.fillStyle = "#e8dccb";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#1f7a5c";
    g.fillRect(0, 0, W, H * 0.14);
    g.fillStyle = "#fff";
    g.font = `700 ${H * 0.075}px ${kit.signFont}`;
    g.fillText(flow[0].name, W * 0.08, H * 0.1);
    const bubble = (y: number, h: number, c: string, right: boolean, text: string) => {
      g.fillStyle = c;
      roundRect(g, right ? W * 0.2 : W * 0.06, H * y, W * 0.74, H * h, 14);
      g.fill();
      g.fillStyle = INK;
      g.font = `700 ${H * 0.062}px ${kit.signFont}`;
      g.fillText(text, (right ? W * 0.2 : W * 0.06) + W * 0.06, H * (y + 0.085));
    };
    if (v > 0) {
      bubble(0.2, 0.34, "#d6f5c4", true, "Catalog");
      ["#e4502e", "#f2b92c", "#3b57a6"].forEach((c, i) => {
        g.fillStyle = c;
        g.fillRect(W * (0.27 + i * 0.21), H * 0.34, W * 0.18, H * 0.15);
      });
    }
    if (v >= 1) bubble(0.62, 0.14, "#fff", false, "Order placed");
  });
  const phone = new Parts().box(2.2, 3.7, 0.24, 0, -1.85, 0, INK, { r: 0.14 }).mesh(kit.gloss);
  wa.mesh.position.z = 0.13;
  phone.add(wa.mesh);
  group.add(place(phone, 5.4, 2.55, 1.5, { ry: -0.16 }));
  // the agent: a friendly machine behind its desk
  const agent = new THREE.Group(),
    trunk = new Parts()
      .box(1.2, 1.2, 0.8, 0, 0, 0, "#3b57a6", { r: 0.24 })
      .box(0.24, 0.3, 0.24, 0, 1.15, 0, "#c9d2cd")
      .mesh(kit.gloss),
    head = new Parts()
      .box(1.3, 0.95, 0.9, 0, 0, 0, "#fffaf0", { r: 0.26 })
      .box(1, 0.5, 0.1, 0, 0.22, 0.42, INK, { r: 0.1 })
      .ball(0.1, -0.24, 0.47, 0.48, "#7fe0c0")
      .ball(0.1, 0.24, 0.47, 0.48, "#7fe0c0")
      .tube(0.05, 0.05, 0.3, 0, 0.94, 0, "#c9d2cd")
      .ball(0.12, 0, 1.28, 0, "#e4502e")
      .mesh(kit.gloss);
  head.position.y = 1.4;
  agent.add(trunk, head);
  group.add(place(agent, 2, 1, -1.4));
  group.add(place(kit.plate(flow[1].name, { size: 0.46 }), 2, 0.7, 0.55));
  // web and mobile: the new screens on the wall
  const live = kit.screen(2.5, 1.6, (g, W, H, v) => {
    g.fillStyle = "#fffdf6";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#1f6b52";
    g.fillRect(0, 0, W * 0.2, H);
    const rows = 2 + Math.round(v * 2);
    ["Invoice", "Stock", "Report", "Order"].slice(0, rows).forEach((n, i) => {
      g.fillStyle = i === 3 || (i === rows - 1 && v > 0) ? "#ffd36b" : "#e6efe6";
      g.fillRect(W * 0.25, H * (0.08 + i * 0.22), W * 0.7, H * 0.18);
      g.fillStyle = INK;
      g.font = `700 ${H * 0.13}px ${kit.signFont}`;
      g.fillText(n, W * 0.29, H * (0.215 + i * 0.22));
    });
  });
  const frame = new Parts().box(2.75, 1.85, 0.12, 0, -0.92, 0, INK, { r: 0.08 }).mesh(kit.gloss);
  live.mesh.position.z = 0.08;
  frame.add(live.mesh);
  group.add(place(frame, 4.7, 4.4, -2.8));
  group.add(place(kit.plate(flow[4].name, { size: 0.42, bg: "#1f6b52", fg: "#fffaf0" }), 4.7, 5.75, -2.7));
  // what travels
  const note = kit.plate("Order", { size: 0.46, bg: "#d6f5c4", w: 1.4 });
  group.add(note);
  const drawer = new Parts()
    .box(1.12, 0.74, 1.1, 0, 0, 0, "#c3cfb6", { r: 0.04 })
    .slab(0.8, 0.3, 0.7, 0, 0.6, 0, "#fff6e0")
    .mesh(kit.paint);
  group.add(drawer);
  const spark = new Parts().ball(0.16, 0, 0, 0, "#e4502e").mesh(kit.gloss);
  group.add(spark);
  return {
    group,
    length: 7,
    marks: [0, 1.3, 2.7, 4.2, 5.2],
    notes: [
      [0.3, 784],
      [1.6, 523],
      [3, 440],
      [4.3, 262],
      [5.4, 988],
      [5.6, 1175],
    ],
    pose(s, n, t) {
      wa.set(s > 5.4 ? 1 : s > 0.25 ? 0.5 : 0);
      phone.rotation.z = Math.sin(s * 40) * 0.035 * (s > 0.2 && s < 0.7 ? 1 : 0);
      head.rotation.y =
        (ease(s, 1.2, 1.6) - ease(s, 2.4, 2.9)) * 0.6 -
        (ease(s, 2.4, 2.9) - ease(s, 5, 5.5)) * 0.9 +
        Math.sin(t * 0.8) * 0.06;
      head.position.y = 1.4 + Math.sin(t * 2.2) * 0.03;
      const d = (n - 1) % 3,
        dx = -5.6 + d * 1.45,
        dy = 0.14 + (3 - ((n - 1) % 2)) * 0.84;
      travel(
        note,
        [
          [0.9, 5, 2.8, 1.9],
          [1.8, 2, 2.5, 0.3, 0.8],
          [2.6, 2, 2.5, 0.3],
          [3.4, 0.6, 2.4, 0.7, 0.4],
          [3.9, -1.4, 2.4, 0.7],
          [4.6, dx, dy + 1.1, -0.7, 0.5],
          [4.9, dx, dy + 0.4, -0.9],
        ],
        s,
      );
      note.scale.setScalar(Math.max(0.01, pop(s, 0.9) * (1 - ease(s, 4.7, 5))));
      const o = ease(s, 3.7, 4.2) - ease(s, 5, 5.5);
      drawer.position.set(dx, dy, -2.12 + o * 1);
      oldScreen.set(s > 4.9 ? 1 : 0);
      travel(
        spark,
        [
          [4.9, dx, 4.2, -1.6],
          [5.5, -0.3, 6, -1.6, 0.4],
          [6, 4.7, 5.2, -2.4],
        ],
        s,
      );
      spark.scale.setScalar(s > 4.9 && s < 6 ? 1 : 0.01);
      live.set(ease(s, 5.9, 6.4));
    },
  };
}

/* ----------------------------------------------------------------- EHR --- */
/** The clinic's front counter is shut. Behind it a call goes in through a tube and the calendar fills up. */
export function ehrRoom(kit: Kit): Room {
  const flow = PROJECT_FLOW.ehr;
  const { group, p } = tray(kit, {
    wall: "#8fd0d8",
    floor: "#f2fbf9",
    core: "#e4502e",
    name: "EHR",
    side: "left",
    low: 0.6,
  });
  for (let i = 0; i < 10; i++)
    for (let k = 0; k < 5; k++)
      if ((i + k) % 2) p.slab(1.3, 0.02, 1.3, -5.9 + i * 1.3, 0, -2.4 + k * 1.3, "#cfeae9");
  // the front: counter with a closed shutter, the patients in front of it
  const cx = -3.9;
  p.box(5.6, 1.5, 0.9, cx, 0, 1.2, WHITE, { r: 0.08 }).box(5.6, 0.2, 1.1, cx, 1.45, 1.2, "#e4502e");
  p.box(0.3, 1.9, 0.3, cx - 2.65, 1.6, 1.2, "#e4502e")
    .box(0.3, 1.9, 0.3, cx + 2.65, 1.6, 1.2, "#e4502e")
    .box(5.7, 0.6, 0.6, cx, 3.4, 1.2, "#e4502e");
  for (let k = 0; k < 7; k++)
    p.box(5.1, 0.24, 0.14, cx, 1.68 + k * 0.26, 1.2, k % 2 ? "#dfe7e6" : "#c9d5d4", { r: 0.03 });
  p.person(-5.2, 0, 2.7, { shirt: "#f2b92c", ry: 2.8 });
  const visitor = person(kit, { shirt: "#a5476a" });
  group.add(visitor);
  // the consulting corner: once the appointment is in the calendar, somebody is seen
  p.box(1.3, 0.9, 1.1, -0.7, 0, 1.9, "#3b57a6", { r: 0.1 }).box(1.3, 1.3, 0.24, -0.7, 0.8, 1.4, "#3b57a6", {
    r: 0.1,
  });
  p.person(0.9, 0, 2.6, { shirt: "#ffffff", ry: -1.3, reach: 1.1 });
  // the way of a booking, painted on the floor
  for (let i = 0; i < 5; i++)
    p.slab(0.5, 0.03, 0.24, 2.9 + i * 0.36, 0, 0.1 + i * 0.22, "#f2b92c", { ry: -0.55 });
  for (let i = 0; i < 4; i++) p.slab(0.24, 0.03, 0.5, 5.3, 0, 0.9 - i * 0.75, "#f2b92c");
  // listener with a table of slips: watching what goes over the wire
  p.box(2.6, 1.2, 1.2, -4.9, 0, -1.6, "#fff2cf", { r: 0.08 }).person(-4.9, 0, -2.6, {
    shirt: "#1f6b52",
    reach: 1,
  });
  p.box(2.4, 1.2, 1.2, -1.2, 0, -1.6, "#fff2cf", { r: 0.08 }).person(-1.2, 0, -2.6, {
    shirt: "#3b57a6",
    reach: 1,
  });
  // the wrapper: a glass machine with a tube to the wall
  p.box(2.4, 0.5, 2, 1.8, 0, -1.2, "#3b57a6", { r: 0.1 }).box(2.4, 0.4, 2, 1.8, 2.4, -1.2, "#3b57a6", {
    r: 0.1,
  });
  for (const x of [0.75, 2.85]) for (const z of [-2.05, -0.35]) p.tube(0.09, 0.09, 2, x, 0.45, z, WHITE);
  p.tube(0.34, 0.34, 1.7, 3.7, 1.0, -1.2, "#f2b92c", { rz: Math.PI / 2 });
  // record rack and calendar stand
  p.box(3.2, 0.4, 1.5, 5, 0, 2, "#1f6b52", { r: 0.08 });
  group.add(p.mesh(kit.paint));
  const pl = (text: string, x: number, y: number, z: number, bg = "#fffdf6", fg = INK) =>
    group.add(place(kit.plate(text, { size: 0.44, bg, fg }), x, y, z, { rx: -0.25 }));
  group.add(place(kit.plate(flow[0].name, { size: 0.5, bg: "#1f6b52", fg: "#fffaf0" }), -5, 4.4, -2.95));
  pl(flow[1].name, -1.2, 0.66, -0.92);
  pl(flow[2].name, 1.8, 0.34, 0.02, "#3b57a6", "#fffaf0");
  group.add(place(kit.plate("Closed", { size: 0.62, bg: "#e4502e", fg: "#fffaf0" }), cx, 2.5, 1.36));
  // calendar on the back wall
  const cal = kit.screen(3.7, 3.5, (g, W, H, v) => {
    g.fillStyle = "#fffdf6";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#e4502e";
    g.fillRect(0, 0, W, H * 0.17);
    g.fillStyle = "#fffdf6";
    g.font = `800 ${H * 0.115}px ${kit.signFont}`;
    g.fillText(flow[4].name, W * 0.05, H * 0.125);
    const booked = Math.floor(v + 0.001),
      grow = v - booked;
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 5; x++) {
        const k = (x * 3 + y * 7 + x * y) % 20,
          on = k < booked + 3,
          fresh = k === booked + 3;
        g.fillStyle = on ? "#58b7c4" : "#d3e6e3";
        const X = W * (0.05 + x * 0.183),
          Y = H * (0.22 + y * 0.19);
        roundRect(g, X, Y, W * 0.165, H * 0.16, 7);
        g.fill();
        if (fresh && grow > 0) {
          g.fillStyle = "#f2b92c";
          const w = W * 0.165 * grow;
          roundRect(g, X, Y, w, H * 0.16, 7);
          g.fill();
        }
      }
  });
  const frame = new Parts().box(4, 3.8, 0.14, 0, -1.9, 0, INK, { r: 0.06 }).mesh(kit.gloss);
  cal.mesh.position.z = 0.09;
  frame.add(cal.mesh);
  group.add(place(frame, 4.6, 3.6, -2.85));
  const patient = kit.plate("New patient", { size: 0.46, bg: "#fffdf6", w: 2.7 });
  group.add(patient);
  group.add(
    place(kit.plate(flow[3].name, { size: 0.44, bg: "#1f6b52", fg: "#fffaf0" }), 5, 0.24, 2.82, { rx: -0.2 }),
  );
  const slip = new THREE.Group(),
    raw = kit.plate("#%&?/", { size: 0.44, bg: "#22302b", fg: "#ffd36b", w: 1.9 }),
    read = kit.plate("Book", { size: 0.44, bg: "#ffd36b", w: 1.9 });
  slip.add(raw, read);
  group.add(slip);
  const pill = new Parts().tube(0.26, 0.26, 0.6, 0, -0.3, 0, "#e4502e", { rz: Math.PI / 2 }).mesh(kit.gloss);
  group.add(pill);
  for (let i = 0; i < 3; i++) {
    const m = new Parts().box(2.7, 0.12, 1.1, 0, 0, 0, i % 2 ? "#cfeae9" : "#fffdf6").mesh(kit.paint);
    group.add(place(m, 5, 0.42 + i * 0.14, 2));
  }
  return {
    group,
    length: 6.6,
    marks: [0, 1.4, 2.6, 4, 5.2],
    notes: [
      [0.2, 330],
      [1.7, 440],
      [3, 262],
      [4.1, 659],
      [5.4, 880],
    ],
    pose(s, n, t) {
      travel(
        slip,
        [
          [0, -3.4, 2.4, 0.5],
          [0.8, -4.9, 2.1, -1.4, 0.6],
          [1.4, -4.9, 2.1, -1.4],
          [2, -1.2, 2.1, -1.4, 0.5],
          [2.6, -1.2, 2.1, -1.4],
          [3.2, 1.8, 1.4, -1.2, 0.6],
        ],
        s,
      );
      const turn = ease(s, 2, 2.5);
      slip.rotation.set(-0.3, turn * Math.PI * 2, 0);
      raw.visible = turn < 0.5;
      read.visible = !raw.visible;
      slip.scale.setScalar(Math.max(0.01, pop(s, 0) * (1 - ease(s, 3.2, 3.4))));
      if (s < 1.4 && s > 0.8) slip.position.x += Math.sin(t * 20) * 0.02;
      travel(
        pill,
        [
          [3.3, 1.8, 1.4, -1.2],
          [3.7, 3.7, 1.85, -1.2],
          [4.0, 4.7, 1.85, -1.2],
        ],
        s,
      );
      pill.scale.setScalar(s > 3.3 && s < 4.05 ? 1 : 0.01);
      travel(
        patient,
        [
          [4, 4.6, 1.9, -1],
          [4.7, 5, 1.75, 1.9, 1.2],
        ],
        s,
      );
      patient.rotation.set(-0.35, 0, 0);
      patient.scale.setScalar(Math.max(0.01, pop(s, 4)));
      travel(
        visitor,
        [
          [0, -2.9, 0, 2.7],
          [5.2, -2.9, 0, 2.7],
          [6.2, -0.7, 0, 3.05],
          [6.5, -0.7, 0.5, 2.05, 0.3],
        ],
        s,
      );
      bob(visitor, visitor.position.y, t, s > 5.2 && s < 6.2);
      visitor.rotation.y = s < 5.2 ? 3.4 : s < 6.2 ? 1.5 : 0.7;
      cal.set(Math.min(15, n - 1) + ease(s, 5.2, 6) * 0.975);
    },
  };
}

/* ------------------------------------------------------------ Checkout --- */
/** Stock lands on the shelf and five hundred orders pour down three chutes at once. */
export function checkoutRoom(kit: Kit): Room {
  const flow = PROJECT_FLOW.ecommerce,
    N = 500;
  const { group, p } = tray(kit, {
    wall: "#ffd25e",
    floor: "#fff1c9",
    core: "#3b57a6",
    name: "Checkout",
    side: "right",
    low: 0.6,
  });
  // shelf high on the back wall
  p.box(8.6, 0.24, 1.4, -1.8, 4.35, -2.5, "#3b57a6");
  for (const x of [-6, -1.8, 2.4]) p.box(0.24, 4.4, 0.3, x, 0, -3, "#3b57a6");
  // three chutes
  const chutes = [
    { x: -4.6, c: "#e4502e" },
    { x: -1.8, c: "#1f6b52" },
    { x: 1, c: "#a5476a" },
  ];
  const len = Math.hypot(3.6, 3.2),
    tilt = Math.atan2(3.2, 3.6);
  for (const q of chutes) {
    p.slab(2.3, 0.16, len, q.x, 2.45, -0.15, q.c, { rx: tilt });
    for (const s of [-1.12, 1.12]) p.slab(0.14, 0.6, len, q.x + s, 2.45, -0.05, q.c, { rx: tilt });
    // open crate in front
    p.box(2.6, 0.16, 1.7, q.x, 0, 2.45, q.c)
      .box(2.6, 1.2, 0.14, q.x, 0, 3.25, q.c)
      .box(0.14, 1.2, 1.7, q.x - 1.25, 0, 2.45, q.c)
      .box(0.14, 1.2, 1.7, q.x + 1.25, 0, 2.45, q.c);
  }
  p.person(3, 0, 2.2, { shirt: "#fffaf0", ry: 0.9 })
    .box(0.2, 2.2, 0.2, 5, 0, 1.5, INK)
    .box(1.4, 0.2, 1.4, 5, 0, 1.5, INK);
  group.add(p.mesh(kit.paint));
  group.add(place(kit.plate(flow[0].name, { size: 0.5, bg: "#3b57a6", fg: "#fffaf0" }), -5.3, 5.75, -2.85));
  group.add(place(kit.plate("500+ orders at once", { size: 0.5, bg: "#fffdf6" }), -1.8, 0.62, 3.42));
  // products on the shelf
  const goods = Array.from({ length: 10 }, (_, i) => {
    const c = ["#e4502e", "#fffaf0", "#1f6b52", "#5fa8d3", "#a5476a"][i % 5];
    const m = new Parts()
      .box(0.62, 0.9, 0.5, 0, 0, 0, c, { r: 0.06 })
      .slab(0.05, 0.2, 0.05, -0.14, 0.88, 0, INK)
      .slab(0.05, 0.2, 0.05, 0.14, 0.88, 0, INK)
      .slab(0.33, 0.05, 0.05, 0, 1.05, 0, INK)
      .mesh(kit.paint);
    group.add(m);
    return m;
  });
  // the dashboard on its own stand
  const dash = kit.screen(3.1, 2.5, (g, W, H, v) => {
    g.fillStyle = "#fffdf6";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#3b57a6";
    g.fillRect(0, 0, W, H * 0.21);
    g.fillStyle = "#fffdf6";
    g.font = `700 ${H * 0.14}px ${kit.signFont}`;
    g.fillText(flow[4].name, W * 0.05, H * 0.155);
    g.fillStyle = INK;
    g.font = `800 ${H * 0.3}px ${kit.signFont}`;
    g.fillText(`${Math.round(v * 500)}${v >= 1 ? "+" : ""}`, W * 0.05, H * 0.52);
    g.font = `600 ${H * 0.105}px ${kit.textFont}`;
    g.fillText("at the same time", W * 0.05, H * 0.65);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = i / 40 < v ? "#1f8a63" : "#e3e4d8";
      g.fillRect(W * (0.05 + (i % 20) * 0.045), H * (0.73 + Math.floor(i / 20) * 0.12), W * 0.036, H * 0.09);
    }
  });
  const frame = new Parts().box(3.4, 2.8, 0.18, 0, -1.4, 0, INK, { r: 0.08 }).mesh(kit.gloss);
  dash.mesh.position.z = 0.11;
  frame.add(dash.mesh);
  group.add(place(frame, 5, 3.4, 1.5, { ry: -0.3 }));
  const speed = kit.plate(project("ecommerce").metric.value, {
    size: 1.1,
    bg: "#e4502e",
    fg: "#fffaf0",
    w: 2.6,
  });
  group.add(place(speed, 5, 5.6, 1.2, { ry: -0.3 }));
  // five hundred parcels
  const orders = new THREE.InstancedMesh(
    kit.keep(new THREE.BoxGeometry(0.27, 0.22, 0.27)),
    kit.solid("#ffffff"),
    N,
  );
  orders.castShadow = orders.receiveShadow = true;
  orders.frustumCulled = false;
  const r = rng(29),
    seed = Array.from({ length: N }, (_, i) => ({
      c: i % 3,
      x: (r() - 0.5) * 1.8,
      wait: r() * 1.25,
      spin: r() * 6,
      bx: (r() - 0.5) * 2.1,
      bz: (r() - 0.5) * 1.3,
      lift: r() * 0.3,
    }));
  const tone = new THREE.Color(),
    m4 = new THREE.Matrix4(),
    q4 = new THREE.Quaternion(),
    e = new THREE.Euler(),
    v3 = new THREE.Vector3(),
    one = new THREE.Vector3(1, 1, 1);
  seed.forEach((_, i) => orders.setColorAt(i, tone.set(["#dba663", "#c98f55", "#fff2cf", "#e8b877"][i % 4])));
  group.add(orders);
  let drawn = -1;
  return {
    group,
    length: 5.6,
    marks: [0, 0.9, 1.7, 3.3, 4.2],
    notes: [
      [0.9, 523],
      [1.1, 587],
      [1.7, 220],
      [2, 262],
      [2.4, 330],
      [4.2, 880],
    ],
    pose(s, n) {
      goods.forEach((g, i) => {
        const a = 0.8 + (i % 5) * 0.05;
        travel(
          g,
          [
            [a, -5.6 + i * 0.84, 7.4, -2.4],
            [a + 0.4, -5.6 + i * 0.84, 4.6, -2.4],
          ],
          s,
        );
        const gone = ease(s, 1.7 + i * 0.12, 1.9 + i * 0.12);
        g.scale.setScalar(s < a ? 0.01 : Math.max(0.01, 1 - gone));
        g.rotation.y = n * 0.4 + i;
      });
      dash.set(ease(s, 2.0, 4.6));
      const beat = pop(s, 3.4, 3.9);
      speed.scale.setScalar(s < 1.7 ? 0.8 : 0.8 + beat * 0.25);
      if (drawn === s) return;
      drawn = s;
      for (let i = 0; i < N; i++) {
        const q = seed[i],
          a = s - 1.7 - q.wait,
          c = chutes[q.c].x,
          level = Math.floor(i / 3);
        if (a <= 0) v3.set(0, -50, 0);
        else {
          const k = Math.min(1, a / 1.1);
          if (k < 0.75) {
            const f = (k / 0.75) ** 1.6;
            v3.set(c + q.x, 4.3 - f * 3.0 + Math.abs(Math.sin(f * 9 + q.spin)) * 0.16, -2 + f * 3.6);
          } else {
            const f = (k - 0.75) / 0.25;
            v3.set(
              c + q.x + (q.bx - q.x) * f,
              1.3 + Math.sin(f * Math.PI) * 0.7 + (0.2 + (level / (N / 3)) * 1.25 - 1.3) * f,
              1.6 + (2.45 + q.bz - 1.6) * f,
            );
          }
        }
        const go = a > 0 && a < 1.1 ? a * 7 : 0;
        m4.compose(v3, q4.setFromEuler(e.set(go, q.spin + go * 0.4, 0)), one);
        orders.setMatrixAt(i, m4);
      }
      orders.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ----------------------------------------------------------- Ticketing --- */
/** Fifty identical desks on five steps, all wired to one controller. */
export function ticketingRoom(kit: Kit): Room {
  const flow = PROJECT_FLOW.ticketing;
  const { group, p } = tray(kit, {
    wall: "#3b57a6",
    floor: "#dfe6f5",
    core: "#f2b92c",
    name: "Ticketing",
    side: "both",
    low: 1.2,
  });
  const at = (i: number) => {
    const row = Math.floor(i / 10);
    return new THREE.Vector3(-5.85 + (i % 10) * 1.3, (4 - row) * 0.62, 0.95 - (4 - row) * 0.92);
  };
  for (let r = 0; r < 5; r++) {
    const y = r * 0.62,
      z = 0.95 - r * 0.92;
    p.slab(13, y + 0.02, 0.94, 0, 0, z, r % 2 ? "#5b78c7" : "#4a68b8").slab(
      13,
      0.07,
      0.08,
      0,
      y - 0.02,
      z + 0.46,
      "#f2b92c",
    );
  }
  // the controller's platform
  p.box(3.6, 0.4, 1.7, 0, 0, 2.5, "#f2b92c", { r: 0.08 })
    .box(2.6, 1, 0.6, 0, 0.4, 2.95, "#e4502e", { r: 0.1 })
    .person(0, 0.4, 2.2, { shirt: "#fffaf0", ry: 0, reach: 1 });
  group.add(p.mesh(kit.paint));
  group.add(place(kit.plate(flow[0].name, { size: 0.5 }), 0, 0.95, 3.3));
  // fifty seats
  const N = 50,
    desk = new Parts().box(0.95, 0.42, 0.34, 0, 0, 0.2, "#fffaf0", { r: 0.03 }).mesh(kit.paint).geometry,
    body = new Parts().box(0.4, 0.5, 0.26, 0, 0.1, -0.22, "#ffffff", { r: 0.09 }).mesh(kit.paint).geometry,
    top = new Parts().ball(0.17, 0, 0.78, -0.22, "#ffffff").mesh(kit.paint).geometry;
  kit.keep(desk);
  kit.keep(body);
  kit.keep(top);
  const seats = [desk, body, top].map((g) => {
    const m = new THREE.InstancedMesh(g, kit.paint, N);
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  });
  const glass = new THREE.InstancedMesh(
    kit.keep(new THREE.BoxGeometry(0.72, 0.44, 0.05)),
    kit.keep(
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.4,
        emissive: "#ffffff",
        emissiveIntensity: 0.12,
      }),
    ),
    N,
  );
  group.add(glass);
  const m4 = new THREE.Matrix4(),
    col = new THREE.Color(),
    skins = ["#c98a5e", "#a96b43", "#e2ab80", "#8a5535"];
  const spots = Array.from({ length: N }, (_, i) => at(i));
  spots.forEach((v, i) => {
    seats.forEach((m) => m.setMatrixAt(i, m4.makeTranslation(v.x, v.y, v.z)));
    seats[1].setColorAt(i, col.set("#e4502e"));
    seats[2].setColorAt(i, col.set(skins[i % 4]));
  });
  const WAIT = new THREE.Color("#ffb648"),
    GO = new THREE.Color("#59d39a"),
    OFF = new THREE.Color("#93a6d4");
  // the one monitor: queue and seats for every session
  const map = kit.screen(
    8.4,
    2,
    (g, W, H, v) => {
      g.fillStyle = "#1c2b57";
      g.fillRect(0, 0, W, H);
      g.fillStyle = "#fffdf6";
      g.font = `700 ${H * 0.17}px ${kit.signFont}`;
      g.fillText(flow[4].name, W * 0.025, H * 0.22);
      g.fillStyle = "#c8d5f7";
      g.font = `600 ${H * 0.13}px ${kit.textFont}`;
      g.fillText("1M+ users arrive", W * 0.025, H * 0.48);
      g.fillText("50 sessions", W * 0.025, H * 0.86);
      g.fillStyle = "#38508f";
      roundRect(g, W * 0.025, H * 0.56, W * 0.3, H * 0.11, 8);
      g.fill();
      g.fillStyle = "#ffb648";
      roundRect(g, W * 0.025, H * 0.56, W * 0.3 * Math.max(0.04, Math.min(1, v)), H * 0.11, 8);
      g.fill();
      for (let i = 0; i < 50; i++) {
        const x = i % 17,
          y = Math.floor(i / 17);
        g.fillStyle = i / 50 < v - 0.02 ? "#59d39a" : "#38508f";
        roundRect(g, W * (0.38 + x * 0.0355), H * (0.14 + y * 0.26), W * 0.029, H * 0.2, 6);
        g.fill();
      }
    },
    100,
    0.7,
  );
  const frame = new Parts().box(8.8, 2.35, 0.14, 0, -1.17, 0, "#fffaf0", { r: 0.06 }).mesh(kit.paint);
  map.mesh.position.z = 0.09;
  frame.add(map.mesh);
  group.add(place(frame, 0, 5.05, -2.95));
  let was = -1;
  return {
    group,
    length: 5.4,
    marks: [0, 0.8, 1.9, 2.9, 4],
    notes: [
      [0.1, 262],
      [0.9, 392],
      [1.1, 440],
      [1.3, 494],
      [3, 784],
      [3.2, 988],
    ],
    pose(s, n) {
      map.set(ease(s, 2.2, 4.6));
      if (was === s + n * 100) return;
      was = s + n * 100;
      for (let i = 0; i < N; i++) {
        const v = spots[i],
          far = Math.hypot(v.x, 4 - Math.floor(i / 10)),
          on = s - 0.8 - far * 0.09, // the signal runs outwards from the controller
          sold = s - 2.9 - ((i * 17) % 50) * 0.018,
          hop = sold > 0 && sold < 0.4 ? Math.sin((sold / 0.4) * Math.PI) * 0.3 : 0,
          up = on > 0 && on < 0.3 ? Math.sin((on / 0.3) * Math.PI) * 0.12 : 0;
        glass.setColorAt(i, sold > 0 ? GO : on > 0 ? WAIT : OFF);
        glass.setMatrixAt(i, m4.makeTranslation(v.x, v.y + 0.64 + up, v.z + 0.24));
        for (const k of [1, 2]) seats[k].setMatrixAt(i, m4.makeTranslation(v.x, v.y + hop, v.z));
      }
      glass.instanceMatrix.needsUpdate =
        seats[1].instanceMatrix.needsUpdate =
        seats[2].instanceMatrix.needsUpdate =
          true;
      if (glass.instanceColor) glass.instanceColor.needsUpdate = true;
    },
  };
}

/* -------------------------------------------------------- Copy trading --- */
/** One trader puts coins down. One block later the same trade lands with every copier, each with their own share. */
export function copyTradingRoom(kit: Kit): Room {
  const flow = PROJECT_FLOW.copytrading;
  const { group, p } = tray(kit, {
    wall: "#3f9470",
    floor: "#e6f0d9",
    core: "#a5476a",
    name: "Copy Trading",
    side: "left",
    low: 0.6,
  });
  // the trader's stage
  p.tube(1.9, 1.9, 0.6, -4.6, 0, 0.6, "#f2b92c", { seg: 40 })
    .person(-4.6, 0.6, -0.3, { shirt: "#e4502e", reach: 1.2 })
    .box(1.7, 1.1, 0.8, -4.6, 0.6, 0.95, WHITE, { r: 0.08 });
  // five copiers on two steps
  const spots = [
      [-1.2, 1.7, 0.5],
      [1.1, 1.7, 0.75],
      [3.4, 1.7, 0.35],
      [0, -0.9, 1],
      [2.4, -0.9, 0.6],
    ] as const,
    shirts = ["#5fa8d3", "#fff2cf", "#f0715a", "#a5476a", "#f2b92c"];
  p.slab(6.4, 0.5, 2, 1.2, 0, -1.3, "#c7dcae");
  spots.forEach(([x, z], i) => {
    const y = z < 0 ? 0.5 : 0;
    p.person(x, y, z - 0.75, { shirt: shirts[i], reach: 0.9 }).box(1.7, 0.95, 0.75, x, y, z, WHITE, {
      r: 0.08,
    });
  });
  group.add(p.mesh(kit.paint));
  group.add(place(kit.plate("Target wallet", { size: 0.46, bg: "#f2b92c" }), -4.6, 0.36, 2.5));
  spots.forEach(([x, z], i) => {
    if (i < 3) group.add(place(kit.plate(`Copier ${i + 1}`, { size: 0.36, w: 1.6 }), x, 0.5, z + 0.42));
  });
  // the chain on the wall: a row of blocks that moves on by one
  const blocks = Array.from({ length: 7 }, () => {
    const g = new THREE.Group(),
      m = new Parts()
        .box(1.5, 1.2, 0.8, 0, -0.6, 0, "#fffaf0", { r: 0.1 })
        .slab(0.75, 0.16, 0.2, -1.12, -0.08, 0, "#ffd36b")
        .mesh(kit.paint);
    g.add(m);
    group.add(g);
    return g;
  });
  const lit = ["This block", "Next block"].map((x, i) => {
    const m = new Parts()
      .box(1.56, 1.26, 0.86, 0, -0.63, 0, i ? "#a5476a" : "#e4502e", { r: 0.1 })
      .mesh(kit.paint);
    const g = new THREE.Group();
    g.add(
      m,
      place(kit.plate(x, { size: 0.38, bg: i ? "#a5476a" : "#e4502e", fg: "#fffaf0", w: 1.9 }), 0, 1, 0.1),
    );
    group.add(g);
    return g;
  });
  // coins
  const coinG = kit.keep(new THREE.CylinderGeometry(0.34, 0.34, 0.13, 28)),
    coinM = kit.solid("#ffc53d", { metalness: 0.55, roughness: 0.32 });
  const stack = (n: number) =>
    Array.from({ length: n }, () => {
      const m = new THREE.Mesh(coinG, coinM);
      m.castShadow = true;
      group.add(m);
      return m;
    });
  const main = stack(8),
    copies = spots.map(([, , share]) => stack(Math.round(share * 8)));
  const swap = kit.plate("Swap", { size: 0.5, bg: "#22302b", fg: "#ffd36b", w: 1.6 }),
    clear = kit.plate("Buy", { size: 0.5, bg: "#ffd36b", w: 1.6 });
  group.add(swap, clear);
  const beams = spots.map((_, i) => {
    const m = new Parts().ball(0.17, 0, 0, 0, shirts[i]).mesh(kit.gloss);
    group.add(m);
    return m;
  });
  return {
    group,
    length: 6,
    marks: [0, 1.5, 2.7, 3.5],
    notes: [
      [0.5, 523],
      [0.7, 587],
      [1.7, 440],
      [3.5, 659],
      [3.6, 698],
      [3.7, 784],
      [3.8, 880],
    ],
    pose(s, n) {
      const shift = ease(s, 2.7, 3.4);
      blocks.forEach((g, i) => g.position.set(-6 + i * 2.05 - shift * 2.05, 4.6, -2.5));
      blocks[0].visible = shift < 0.5;
      const x1 = -6 + 2 * 2.05 - shift * 2.05,
        a = pop(s, 0.9),
        b = pop(s, 3.4);
      lit[0].position.set(x1 + 2.05, 4.6, -2.48);
      lit[1].position.set(x1 + 4.1, 4.6, -2.48);
      lit[0].scale.setScalar(Math.max(0.01, a));
      lit[1].scale.setScalar(Math.max(0.01, b));
      const drop = (m: THREE.Object3D, k: number, x: number, y: number, z: number, from: number) => {
        const f = ease(s, from + k * 0.07, from + 0.3 + k * 0.07),
          out = 1 - ease(s, 0, 0.3) * (s < from ? 1 : 0);
        m.position.set(x + Math.sin(k * 5 + n) * 0.03, y + 0.07 + k * 0.135 + (1 - f) * 2.4, z);
        m.scale.setScalar(s < from + k * 0.07 ? 0.01 : Math.max(0.01, f * out));
      };
      main.forEach((m, k) => drop(m, k, -4.6, 1.7, 0.95, 0.3));
      copies.forEach((list, i) =>
        list.forEach((m, k) =>
          drop(m, k, spots[i][0], 0.95 + (spots[i][1] < 0 ? 0.5 : 0), spots[i][1], 3.4 + i * 0.05),
        ),
      );
      travel(
        swap,
        [
          [1.2, -4.6, 2.8, 1.2],
          [1.9, -2.6, 3.7, 0.9, 0.4],
        ],
        s,
      );
      clear.position.copy(swap.position);
      const spin = ease(s, 1.9, 2.5);
      swap.rotation.y = clear.rotation.y = spin * Math.PI * 2;
      swap.visible = spin < 0.5;
      clear.visible = !swap.visible;
      const k = Math.max(0.01, pop(s, 1.2) * (1 - ease(s, 2.9, 3.2)));
      swap.scale.setScalar(k);
      clear.scale.setScalar(k);
      beams.forEach((m, i) => {
        travel(
          m,
          [
            [2.8, -2.6, 3.7, 0.9],
            [3.5, spots[i][0], 1.6 + (spots[i][1] < 0 ? 0.5 : 0), spots[i][1], 0.8],
          ],
          s,
        );
        m.scale.setScalar(s > 2.8 && s < 3.5 ? 1 : 0.01);
      });
    },
  };
}
