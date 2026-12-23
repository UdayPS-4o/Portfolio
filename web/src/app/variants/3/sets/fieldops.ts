/* Field Ops: a chat message becomes a record in the old ERP's own files, and every screen follows. */
import * as THREE from "three";
import { PROJECT_FLOW } from "../../_shared/story";
import { C, ease, hump, pill, pop, type Stage, type Workshop } from "../build";
import { boardModule } from "./module";

export function fieldopsStage(w: Workshop): Stage {
  const flow = PROJECT_FLOW.fieldops;
  const mod = boardModule(w, {
    width: 14.4,
    depth: 8.2,
    name: "Field Ops",
    trace: "#2f9c7c",
    floor: "#0a4c3b",
    lid: "hinge",
    seed: 5,
  });
  const g = mod.group;

  // WhatsApp message
  const phone = w.group();
  const pb = w.slab(2.5, 4.4, 0.24, 0.42, w.mat("#1b2335", 0.35), 0.06);
  const chat = w.print(2.3, 4.2, 0.34, 130, () => {});
  chat.mesh.position.z = 0.125;
  phone.add(pb, chat.mesh);
  phone.position.set(-5.3, 2.35, 0.9);
  phone.rotation.set(-0.16, 0.34, 0);
  g.add(phone);
  let chatStep = -1;
  const drawChat = (n: number) => {
    if (n === chatStep) return;
    chatStep = n;
    chat.draw((c, W, H) => {
      c.fillStyle = "#efe7dc";
      c.fillRect(0, 0, W, H);
      c.fillStyle = "#12806a";
      c.fillRect(0, 0, W, 92);
      c.fillStyle = "#fff";
      c.font = w.type(34, 800);
      c.fillText("WhatsApp", 24, 62);
      if (n > 0) {
        pill(c, 44, 122, W - 62, 196, 20, "#d5f7c4");
        ["#ff5a1f", "#2450e0", "#ffc02e"].forEach((f, i) => pill(c, 62 + i * 58, 140, 50, 74, 10, f));
        c.fillStyle = C.ink;
        c.font = w.type(29, 700);
        c.fillText("From catalog:", 62, 254);
        c.fillText("3 items", 62, 292);
      }
      if (n > 1) {
        pill(c, 18, 342, W - 62, 110, 20, "#ffffff");
        c.fillStyle = C.ink;
        c.font = w.type(29, 700);
        c.fillText("Order", 36, 388);
        c.fillStyle = "#12806a";
        c.fillText("confirmed", 36, 426);
      }
    });
  };
  drawChat(0);

  // Gemini agent: a four-pointed star that turns the message into a record
  const star = new THREE.Shape();
  star.moveTo(0, 1.05);
  for (const [cx, cy, x, y] of [
    [0.16, 0.16, 1.05, 0],
    [0.16, -0.16, 0, -1.05],
    [-0.16, -0.16, -1.05, 0],
    [-0.16, 0.16, 0, 1.05],
  ])
    star.quadraticCurveTo(cx, cy, x, y);
  const agent = w.cut(star, 0.4, w.mat("#7db8ff", 0.25, 0.1), 0.1, 20);
  g.add(agent);

  // the drawer with the original data files
  const drawer = w.group();
  const beige = w.mat("#e9ddc2", 0.6);
  const tray = [
    w.box(4.4, 0.16, 3.6, beige, 0.05),
    w.box(4.4, 1.5, 0.18, beige, 0.06),
    w.box(4.4, 0.9, 0.18, beige, 0.06),
    w.box(0.18, 1.2, 3.6, beige, 0.06),
    w.box(0.18, 1.2, 3.6, beige, 0.06),
  ];
  tray[0].position.y = 0.1;
  tray[1].position.set(0, 0.8, 1.8);
  tray[2].position.set(0, 0.5, -1.8);
  tray[3].position.set(-2.2, 0.65, 0);
  tray[4].position.set(2.2, 0.65, 0);
  drawer.add(...tray);
  const tag = w.print(2.7, 0.78, 0.12, 120, (c, W, H) => {
    pill(c, 0, 0, W, H, 14, "#fff");
    c.fillStyle = C.ink;
    c.textAlign = "center";
    c.font = w.type(46, 800);
    c.fillText("FoxPro files", W / 2, H / 2 + 16);
  });
  tag.mesh.position.set(0, 0.85, 1.9);
  drawer.add(tag.mesh);
  const tabs = ["#ff5a1f", "#2450e0", "#12936a", "#ffc02e"];
  const files = Array.from({ length: 11 }, (_, i) => {
    const f = w.group();
    const sheet = w.box(3.8, 1.7, 0.07, w.mat("#fffaf0", 0.7), 0.03);
    const ear = w.box(0.8, 0.34, 0.08, w.mat(tabs[i % 4], 0.5), 0.03);
    ear.position.set(-1.4 + (i % 4) * 0.93, 0.95, 0);
    f.add(sheet, ear);
    f.position.set(0, 1.1, -1.45 + i * 0.29);
    f.rotation.x = -0.22;
    drawer.add(f);
    return f;
  });
  drawer.position.set(0.1, 0, 1.0);
  g.add(drawer);
  const record = w.group();
  const rb = w.box(3.3, 1.55, 0.1, w.mat("#35c46f", 0.45), 0.04);
  const rt = w.words("New order", 0.56, "#fff", 800);
  rt.position.z = 0.06;
  record.add(rb, rt);
  g.add(record);

  // desktop ERP: a flat monitor with the old software on it
  const erp = w.group();
  const mb = w.slab(4.6, 3.1, 0.26, 0.2, w.mat("#dfe4ec", 0.4), 0.06);
  mb.position.y = 2.35;
  const neck = w.box(0.7, 1.0, 0.3, w.mat("#c3cad6", 0.4), 0.06);
  neck.position.set(0, 0.5, -0.1);
  const base = w.box(2, 0.14, 1.1, w.mat("#c3cad6", 0.4), 0.05);
  base.position.y = 0.09;
  const ms = w.print(4.3, 2.8, 0.1, 100, () => {});
  ms.mesh.position.set(0, 2.35, 0.14);
  erp.add(mb, neck, base, ms.mesh);
  erp.position.set(1.0, 0, -2.7);
  g.add(erp);
  let erpKey = -1;
  const drawErp = (n: number) => {
    if (n === erpKey) return;
    erpKey = n;
    ms.draw((c, W, H) => {
      c.fillStyle = "#1d3fa8";
      c.fillRect(0, 0, W, H);
      c.fillStyle = "#d8dde8";
      c.fillRect(0, 0, W, 34);
      c.fillStyle = C.ink;
      c.font = w.type(24, 800);
      c.fillText("Desktop ERP", 14, 26);
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i === 5 && n ? "#35c46f" : i % 2 ? "#2a50c4" : "#254ab8";
        c.fillRect(14, 48 + i * 37, W - 28, 32);
        if (i === 5 && !n) continue;
        c.fillStyle = "#fff";
        for (const [x, l] of [
          [26, 60],
          [130, 130 - (i % 3) * 22],
          [310, 80],
        ])
          c.fillRect(x, 59 + i * 37, l, 9);
      }
    });
  };
  drawErp(0);

  // web and mobile
  const web = w.group();
  const wb = w.slab(3.7, 2.7, 0.2, 0.22, w.mat("#1b2335", 0.35), 0.05);
  const wp = w.print(3.5, 2.5, 0.14, 100, () => {});
  wp.mesh.position.z = 0.105;
  web.add(wb, wp.mesh);
  web.position.set(5.1, 1.75, -1.3);
  web.rotation.set(-0.16, -0.3, 0);
  const mob = w.group();
  const ob = w.slab(1.5, 2.8, 0.2, 0.26, w.mat("#ff5a1f", 0.35), 0.05);
  const op = w.print(1.34, 2.64, 0.2, 100, () => {});
  op.mesh.position.z = 0.105;
  mob.add(ob, op.mesh);
  mob.position.set(4.3, 1.55, 2.0);
  mob.rotation.set(-0.2, -0.24, 0);
  g.add(web, mob);
  let liveKey = -1;
  const drawLive = (n: number) => {
    if (n === liveKey) return;
    liveKey = n;
    const rows = (c: CanvasRenderingContext2D, W: number, H: number, title: string, px: number) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, W, H);
      c.fillStyle = C.ink;
      c.font = w.type(px, 800);
      c.fillText(title, 12, px + 10);
      const y0 = px + 26,
        step = px + 14;
      for (let i = 0; y0 + i * step < H - 16; i++) {
        const hot = i === 0 && n > 0;
        pill(c, 10, y0 + i * step, W - 20, step - 8, 8, hot ? "#35c46f" : "#e6ecf6");
        c.fillStyle = hot ? "#fff" : "#9aa8c4";
        c.fillRect(22, y0 + i * step + step / 2 - 8, (W - 60) * (0.75 - (i % 3) * 0.14), 8);
      }
    };
    wp.draw((c, W, H) => rows(c, W, H, "Invoices", 34));
    op.draw((c, W, H) => rows(c, W, H, "Stock", 30));
  };
  drawLive(0);

  const A = new THREE.Vector3(-4.4, 3.4, 1.6),
    B = new THREE.Vector3(-2.7, 3.7, 1.0),
    D = new THREE.Vector3(0.1, 1.55, 2.0);
  return {
    group: g,
    look: [0, 1.75, 0],
    fit: [16, 9.4],
    fitPhone: [15.6, 11],
    yaw: 0.14,
    pitch: 0.46,
    beats: [1.3, 1.5, 1.6, 1.2, 1.7],
    labels: [
      { text: flow[0].name, on: phone, at: [-0.9, 2.2, 0], step: 0 },
      { text: flow[1].name, on: agent, at: [0, 1.0, 0], step: 1 },
      { text: flow[2].name, on: drawer, at: [-2.0, 1.6, 1.8], step: 2 },
      { text: flow[3].name, on: erp, at: [0.6, 3.9, 0], step: 3 },
      { text: flow[4].name, on: web, at: [0.8, 1.35, 0], step: 4 },
    ],
    picks: [...mod.lids, phone, drawer],
    press: (o) => {
      if (mod.lids.includes(o as THREE.Group)) {
        mod.user.closed = !mod.user.closed;
        return !mod.user.closed;
      }
      return true;
    },
    restart: () => {
      mod.user.closed = false;
    },
    pose: (s, t, dt, near) => {
      mod.lid(near, dt);
      drawChat(s > 2.7 ? 2 : s > 0.25 ? 1 : 0);
      phone.scale.setScalar(1 + hump(s, 0.2, 0.55) * 0.07);
      agent.position.copy(B);
      agent.position.y += Math.sin(t * 1.6) * 0.08;
      agent.rotation.y = t * 0.7 + ease(s, 1, 2) * Math.PI * 2;
      agent.scale.setScalar(0.9 + hump(s, 1, 1.9) * 0.4);
      const k = ease(s, 1, 1.5),
        q = ease(s, 2, 2.75);
      record.visible = s > 1.02;
      record.position.lerpVectors(A, B, k).lerp(D, q);
      record.position.y += hump(s, 2, 2.75) * 1.5;
      record.position.z += 0.7 * k * (1 - q);
      record.scale.setScalar(0.3 + k * 0.35 + q * 0.4);
      record.rotation.set(-0.22 * q, 0, hump(s, 2, 2.75) * 0.25);
      files.forEach((f, i) => {
        f.position.y = 1.1 + hump(s, 2.35 + i * 0.02, 2.75 + i * 0.02) * 0.22;
        f.rotation.x = -0.22 - (i > 9 ? 0 : 0) + hump(s, 2.5, 2.9) * 0.08;
      });
      drawErp(s > 3.25 ? 1 : 0);
      drawLive(s > 4.2 ? 1 : 0);
      const jump = hump(s, 4.15, 4.6) * 0.35;
      web.position.y = 1.75 + jump;
      mob.position.y = 1.55 + hump(s, 4.3, 4.75) * 0.35;
    },
  };
}
