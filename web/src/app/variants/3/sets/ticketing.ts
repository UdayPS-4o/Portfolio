/* Ticketing: fifty browser windows sit in the stands, and one controller moves them all. */
import * as THREE from "three";
import { clamp, rng } from "../../_shared/kit";
import { PROJECT_FLOW } from "../../_shared/story";
import { C, ease, hump, pill, pop, type Stage, type Workshop } from "../build";
import { boardModule } from "./module";

const TIERS = 5,
  PER = 10,
  N = TIERS * PER,
  CROWD = 620;

export function ticketingStage(w: Workshop): Stage {
  const flow = PROJECT_FLOW.ticketing;
  const mod = boardModule(w, {
    width: 7.0,
    depth: 4.2,
    name: "",
    trace: "#8465cf",
    floor: "#40278a",
    lid: "split",
    seed: 31,
  });
  const g = mod.group;
  mod.group.children.forEach((o) => (o.position.z += 0));

  // stands: five curved steps
  const steps = ["#f3eefe", "#e4dafb", "#d5c7f7", "#c6b4f3", "#b7a1ee"];
  for (let i = 0; i < TIERS; i++) {
    const r0 = 5.0 + i * 1.12,
      r1 = 10.8;
    const s = new THREE.Shape();
    s.absarc(0, 0, r1, Math.PI * 0.17, Math.PI * 0.83, false);
    s.absarc(0, 0, r0, Math.PI * 0.83, Math.PI * 0.17, true);
    const st = w.cut(s, 0.62, w.mat(steps[i], 0.55), 0.05, 40);
    st.rotation.x = -Math.PI / 2;
    st.position.set(0, 0.31 + i * 0.6, 3.2);
    g.add(st);
  }

  // fifty windows
  const win = w.print(1, 1, 0.01, 128, (c, W, H) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, W, H);
    c.fillStyle = "#ff7a2f";
    c.fillRect(0, 0, W, 34);
    c.fillStyle = "#fff";
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(16 + i * 18, 17, 6, 0, 7);
      c.fill();
    }
    c.fillStyle = "#dcd3f5";
    c.fillRect(14, 50, W - 28, 16);
    c.fillRect(14, 74, W - 60, 12);
  });
  const face = new THREE.MeshBasicMaterial({ map: (win.mesh.material as THREE.MeshBasicMaterial).map });
  const edge = w.mat("#fff", 0.4);
  const windows = w.many(new THREE.BoxGeometry(1.02, 0.86, 0.12), [edge, edge, edge, edge, face, edge], N);
  const bars = w.many(new THREE.BoxGeometry(1, 0.13, 0.06), new THREE.MeshBasicMaterial(), N);
  bars.castShadow = false;
  g.add(windows, bars);
  const seats = Array.from({ length: N }, (_, i) => {
    const tier = Math.floor(i / PER),
      u = (i % PER) / (PER - 1);
    const r = 5.5 + tier * 1.12,
      a = Math.PI * (0.215 + u * 0.57);
    return { x: Math.cos(a) * r, y: 0.62 + tier * 0.6 + 0.46, z: 3.2 - Math.sin(a) * r, a, tier };
  });

  // controller in the middle
  const ctl = w.group();
  const block = w.box(4.6, 1.3, 2.2, w.mat("#ffc02e", 0.4), 0.22);
  block.position.y = 0.75;
  const name = w.words("Controller", 0.72, C.ink, 800);
  name.position.set(0, 0.75, 1.115);
  const key = w.box(2.9, 0.42, 1.1, w.mat("#e8402c", 0.35), 0.16);
  key.position.set(0, 1.5, 0);
  const start = w.words("Start all", 0.44, "#fff", 800);
  start.rotation.x = -Math.PI / 2;
  start.position.set(0, 0.215, 0.02);
  key.add(start);
  ctl.add(block, name, key);
  g.add(ctl);

  // signals from the controller to every window
  const sig = w.many(
    new THREE.SphereGeometry(0.13, 12, 8),
    new THREE.MeshBasicMaterial({ color: "#fff3a8" }),
    N,
  );
  sig.castShadow = false;
  g.add(sig);

  // the crowd in the queue
  const person = new THREE.CapsuleGeometry(0.12, 0.2, 4, 10);
  const crowd = w.many(person, new THREE.MeshStandardMaterial({ roughness: 0.6 }), CROWD);
  g.add(crowd);
  const r = rng(12),
    tint = ["#ff8fab", "#ffc02e", "#7db8ff", "#ffffff", "#35c46f", "#ff7a2f"].map((c) => new THREE.Color(c));
  const people = Array.from({ length: CROWD }, (_, i) => {
    const side = i % 2 ? 1 : -1;
    crowd.setColorAt(i, tint[Math.floor(r() * tint.length)]);
    return { side, u: r(), w: (r() - 0.5) * 2, p: r() * 6 };
  });

  // monitor on top of the stands
  const mon = w.group();
  mon.add(w.slab(7.4, 2.5, 0.28, 0.26, w.mat("#1b2335", 0.35), 0.06));
  const panel = w.print(7.15, 2.25, 0.16, 90, () => {});
  panel.mesh.position.z = 0.145;
  mon.add(panel.mesh);
  mon.position.set(0, 5.6, -7.2);
  mon.rotation.x = 0.06;
  g.add(mon);
  let seen = -1;
  const drawMon = (n: number) => {
    if (n === seen) return;
    seen = n;
    panel.draw((c, W, H) => {
      c.fillStyle = "#fff";
      c.fillRect(0, 0, W, H);
      c.fillStyle = C.ink;
      c.font = w.type(44, 800);
      c.fillText("Live monitor", 26, 60);
      c.textAlign = "right";
      c.fillText(n >= 50 ? "Seats open" : "In the queue", W - 26, 60);
      for (let i = 0; i < 50; i++)
        pill(c, 26 + (i % 25) * 23.9, 86 + Math.floor(i / 25) * 52, 19, 40, 6, i < n ? "#12936a" : "#d8cff3");
    });
  };
  drawMon(0);

  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    Y = new THREE.Vector3(0, 1, 0),
    v = new THREE.Vector3(),
    sc = new THREE.Vector3(1, 1, 1),
    col = new THREE.Color();
  return {
    group: g,
    look: [0, 2.6, -1.4],
    fit: [19.4, 11.4],
    fitPhone: [19, 12.4],
    yaw: 0,
    pitch: 0.42,
    beats: [1.2, 1.5, 1.6, 1.3, 1.6],
    labels: [
      { text: flow[1].name, on: g, at: [-8.7, 3.2, -1.2], step: 1 },
      { text: "1M+ in the queue", on: g, at: [6.4, 0.5, 4.6], step: 2 },
      { text: "Same second", on: ctl, at: [2.3, 1.9, 0], step: 3 },
    ],
    picks: [ctl, windows, mon],
    press: () => true,
    pose: (s, t, dt, near) => {
      mod.lid(near, dt);
      key.position.y = 1.5 - hump(s, 0.3, 0.75) * 0.26;
      const beat = hump(s, 3.02, 3.4); // everybody at the same moment
      let ready = 0;
      seats.forEach((p, i) => {
        const up = pop(s, 1 + (i % PER) * 0.045 + p.tier * 0.05, 1.4 + (i % PER) * 0.045 + p.tier * 0.05);
        const wait = clamp((s - 2) * (0.6 + ((i * 37) % 17) / 40));
        const full = s >= 3.2 ? 1 : wait * 0.9;
        q.setFromAxisAngle(Y, Math.PI / 2 - p.a);
        v.set(p.x, p.y - (1 - Math.min(1, up)) * 0.75 + beat * 0.7, p.z);
        sc.setScalar(0.35 + 0.65 * up);
        windows.setMatrixAt(i, m.compose(v, q, sc));
        v.set(0, -0.24, 0.1).applyQuaternion(q);
        v.x += p.x;
        v.y += p.y - (1 - Math.min(1, up)) * 0.75 + beat * 0.7;
        v.z += p.z;
        sc.set(Math.max(0.02, 0.8 * full * up), 1, 1);
        bars.setMatrixAt(i, m.compose(v, q, sc));
        const done = s > 3.35 + (i % 9) * 0.03;
        if (done) ready++;
        bars.setColorAt(i, col.set(done ? "#12936a" : "#7a55e0"));
        const k = clamp((s - 0.55 - (i % PER) * 0.02) / 0.5);
        v.set(p.x * k, 1.7 + (p.y - 1.4) * k + Math.sin(k * Math.PI) * 1.6, p.z * k);
        sc.setScalar(k > 0 && k < 1 ? 1 : 0.001);
        sig.setMatrixAt(i, m.compose(v, q, sc));
      });
      sc.setScalar(1);
      const rush = ease(s, 2, 2.35);
      people.forEach((p, i) => {
        // a stream from both front corners towards the controller
        const u = (p.u + t * (0.012 + rush * 0.03)) % 1;
        const spread = 0.5 + (1 - u) * 2.3;
        const x = p.side * (2.7 + (1 - u) * 5.2) + p.w * spread * 0.35,
          z = 3.0 + (1 - u) * 2.4 + p.w * spread * 0.62;
        v.set(x, 0.24 + Math.abs(Math.sin(t * 7 + p.p)) * 0.1, z);
        const edgeFade = Math.min(1, u * 9, (1 - u) * 9);
        sc.setScalar(Math.max(0.001, edgeFade * (0.55 + 0.45 * rush)));
        crowd.setMatrixAt(i, m.compose(v, q.identity(), sc));
      });
      for (const o of [windows, bars, sig, crowd]) o.instanceMatrix.needsUpdate = true;
      if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
      drawMon(ready);
    },
  };
}
