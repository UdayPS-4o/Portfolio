/* EHR: the closed web app sends scrambled requests. The wrapper reads them, and a visit lands in the calendar. */
import * as THREE from "three";
import { PROJECT_FLOW } from "../../_shared/story";
import { C, ease, hump, pill, pop, type Stage, type Workshop } from "../build";
import { boardModule } from "./module";

const DAYS = 5,
  ROWS = 4;

export function ehrStage(w: Workshop): Stage {
  const flow = PROJECT_FLOW.ehr;
  const mod = boardModule(w, {
    width: 14.2,
    depth: 6.4,
    name: "EHR",
    trace: "#4d80dd",
    floor: "#173f8c",
    lid: "slide",
    seed: 11,
  });
  const g = mod.group;

  // the web app: a window full of fields
  const app = w.group();
  const ab = w.slab(3.5, 4.3, 0.24, 0.26, w.mat("#eef2f9", 0.4), 0.06);
  const ap = w.print(3.3, 4.1, 0.18, 110, (c, W, H) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#c3cfe4";
    c.fillRect(0, 0, W, 58);
    c.fillStyle = C.ink;
    c.font = w.type(31, 800);
    c.fillText("Web app", 18, 41);
    for (let i = 0; i < 5; i++) {
      pill(c, 18, 78 + i * 60, 90, 14, 7, "#9aa8c4");
      pill(c, 18, 98 + i * 60, W - 36, 30, 8, "#e6ecf6");
    }
    pill(c, 18, H - 62, 150, 44, 12, "#9aa8c4");
    c.fillStyle = "#fff";
    c.font = w.type(25, 800);
    c.fillText("Next page", 32, H - 31);
  });
  ap.mesh.position.z = 0.125;
  app.add(ab, ap.mesh);
  app.position.set(-5.0, 2.35, 0);
  app.rotation.set(-0.08, 0.36, 0);
  g.add(app);

  // requests: envelopes with unreadable content that turn into plain facts
  const plain = ["Patient", "Date", "Time"];
  const reqs = plain.map((name, i) => {
    const b = w.box(1.55, 0.86, 0.34, w.mat("#ffffff", 0.45), 0.1);
    const scr = w.print(1.4, 0.72, 0.06, 110, (c, W, H) => {
      c.fillStyle = "#1c2130";
      c.fillRect(0, 0, W, H);
      const bits = ["%7B&x=9f", "a0=;~Q3", "#e1%22.."][i];
      c.fillStyle = "#ffb02e";
      c.font = `500 27px ui-monospace, Menlo, monospace`;
      c.fillText(bits, 10, 34);
      c.fillText(bits.split("").reverse().join(""), 10, 64);
    });
    scr.mesh.position.z = 0.175;
    const ok = w.print(1.4, 0.72, 0.06, 110, (c, W, H) => {
      c.fillStyle = ["#ff8fab", "#ffc02e", "#a9e5cd"][i];
      c.fillRect(0, 0, W, H);
      c.fillStyle = C.ink;
      c.textAlign = "center";
      c.font = w.type(36, 800);
      c.fillText(name, W / 2, H / 2 + 13);
    });
    ok.mesh.position.z = -0.175;
    ok.mesh.rotation.y = Math.PI;
    const r = w.group(b, scr.mesh, ok.mesh);
    g.add(r);
    return r;
  });

  // the wrapper: a solid block between the two
  const wrap = w.group();
  const body = w.box(2.5, 2.5, 1.7, w.mat("#ff5a1f", 0.35), 0.24);
  const brace = w.letters("{ }", 1.0, 0.2, w.mat("#fff", 0.4));
  brace.position.set(0, -0.72, 0.92);
  const cap = w.words("API", 0.6, "#fff", 800);
  cap.position.set(0, 0.86, 0.86);
  wrap.add(body, brace, cap);
  for (const x of [-1.42, 1.42]) {
    const port = w.box(0.4, 1.1, 1.0, w.metal(C.gold, 0.25), 0.08);
    port.position.x = x;
    wrap.add(port);
  }
  wrap.position.set(-0.9, 1.5, 0);
  g.add(wrap);

  // calendar with raised days
  const cal = w.group();
  const back = w.slab(5.4, 5.0, 0.3, 0.32, w.mat("#ffffff", 0.45), 0.06);
  const head = w.slab(5.4, 1.0, 0.36, 0.3, w.mat("#e8402c", 0.4), 0.06);
  head.position.y = 2.05;
  const title = w.words("Appointments", 0.52, "#fff", 800);
  title.position.set(0, 2.05, 0.2);
  cal.add(back, head, title);
  const cells = Array.from({ length: DAYS * ROWS }, (_, i) => {
    const b = w.box(0.84, 0.72, 0.2, w.mat("#dbe5f6", 0.5), 0.09);
    b.position.set(-1.96 + (i % DAYS) * 0.98, 1.08 - Math.floor(i / DAYS) * 0.86, 0.2);
    cal.add(b);
    return b;
  });
  const visit = w.group();
  visit.add(w.box(0.98, 0.84, 0.36, w.mat("#12936a", 0.35), 0.1));
  const tick = w.print(0.7, 0.7, 0.01, 90, (c, a) => {
    c.strokeStyle = "#fff";
    c.lineWidth = 11;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    c.moveTo(a * 0.2, a * 0.52);
    c.lineTo(a * 0.42, a * 0.74);
    c.lineTo(a * 0.82, a * 0.28);
    c.stroke();
  });
  tick.mesh.position.z = 0.185;
  visit.add(tick.mesh);
  cal.add(visit);
  const card = w.group();
  card.add(w.box(2.3, 0.95, 0.22, w.mat("#ff8fab", 0.45), 0.1));
  const cw = w.words("New patient", 0.36, C.ink, 800);
  cw.position.z = 0.12;
  card.add(cw);
  cal.add(card);
  cal.position.set(4.1, 2.75, -0.5);
  cal.rotation.set(-0.08, -0.34, 0);
  g.add(cal);

  let slot = 7;
  const a = new THREE.Vector3(),
    b = new THREE.Vector3();
  return {
    group: g,
    look: [-0.2, 2.3, 0],
    fit: [15.4, 8],
    fitPhone: [16.4, 9.4],
    yaw: -0.1,
    pitch: 0.24,
    beats: [1.5, 1.6, 1.4, 1.4, 1.5],
    labels: [
      { text: flow[0].name, on: app, at: [-0.6, 2.1, 0], step: 0 },
      { text: flow[1].name, on: reqs[1], at: [0, 0.55, 0], step: 1 },
      { text: flow[2].name, on: wrap, at: [0.6, 1.3, 0.4], step: 2 },
      { text: flow[3].name, on: card, at: [0.2, 0.5, 0], step: 3 },
      { text: flow[4].name, on: visit, at: [0.7, 0.75, 0.2], step: 4 },
    ],
    picks: [...mod.lids, wrap, cal],
    press: (o) => {
      if (mod.lids.includes(o as THREE.Group)) {
        mod.user.closed = !mod.user.closed;
        return !mod.user.closed;
      }
      return true;
    },
    restart: () => {
      mod.user.closed = false;
      slot = (slot + 6) % (DAYS * ROWS);
    },
    pose: (s, t, dt, near) => {
      mod.lid(near, dt);
      reqs.forEach((r, i) => {
        const out = ease(s, 0.15 + i * 0.2, 0.75 + i * 0.2),
          read = ease(s, 1.05 + i * 0.2, 1.5 + i * 0.2),
          into = ease(s, 1.95 + i * 0.12, 2.4 + i * 0.12);
        a.set(-4.4, 2.6, 0.5);
        b.set(-2.8 + i * 1.75, 4.35 - (i % 2) * 0.12, 1.0);
        r.position.lerpVectors(a, b, out);
        r.position.y += Math.sin(t * 1.7 + i) * 0.05 * out;
        b.copy(wrap.position);
        r.position.lerp(b, into);
        r.rotation.y = read * Math.PI;
        r.scale.setScalar(Math.max(0.001, out * (1 - into * 0.8)));
        r.visible = out > 0.01 && into < 0.99;
      });
      const press = hump(s, 2.15, 2.8);
      wrap.scale.set(1 + press * 0.1, 1 - press * 0.08, 1 + press * 0.1);
      const c = ease(s, 3, 3.5);
      card.visible = s > 3.02;
      card.position.set(-4.6 + c * 2.9, -0.8 + c * 3.85 + hump(s, 3, 3.5) * 0.8, 0.9 - c * 0.45);
      card.scale.setScalar(0.4 + c * 0.6);
      cells.forEach((q, i) => (q.position.z = 0.2 + hump(s, 4 + i * 0.012, 4.35 + i * 0.012) * 0.2));
      const v = ease(s, 4.1, 4.65);
      const home = cells[slot].position;
      visit.visible = s > 4.1;
      visit.position.set(
        THREE.MathUtils.lerp(-4.2, home.x, v),
        THREE.MathUtils.lerp(-0.6, home.y, v) + hump(s, 4.1, 4.65) * 1.1,
        0.32 + hump(s, 4.1, 4.65) * 1.2,
      );
      const k = pop(s, 4.1, 4.4);
      visit.scale.setScalar(Math.max(0.001, k));
    },
  };
}
