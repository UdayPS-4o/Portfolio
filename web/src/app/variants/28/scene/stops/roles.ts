/* The three jobs, each acting out what its system does. Every run follows ROLE_FLOW. */
import * as THREE from "three";
import { ROLE_FLOW } from "../../../_shared/story";
import { C, type Paint } from "../look";
import { clamp, damp, ease, hop, pop, type Builder } from "../set";

/** Akin: the app, screen by screen, as a street. */
export const akin: Builder = (k) => {
  const { slab, text, box, sign } = k.look;
  k.floor(20, 12, "#ffdc7a", -1.5);
  const W = 2.9,
    H = 5.8;
  const head = (g: CanvasRenderingContext2D, s: string) => text(g, s, 24, 62, 38, C.ink, 850);
  const faces: Paint[] = [
    (g, w) => {
      head(g, "Welcome");
      text(g, "Enter your code", 24, 104, 24, C.mute, 550);
      for (let i = 0; i < 4; i++) box(g, 24 + i * 63, 140, 54, 74, 12, "#eae7f3");
      box(g, 24, 420, w - 48, 58, 14, C.sky);
      text(g, "Use OAuth", w / 2, 458, 26, C.ink, 700, "center");
    },
    (g, w, h) => {
      box(g, 0, 0, w, h, 0, "#bfe4ff");
      g.save();
      g.translate(w / 2, h / 2);
      g.rotate(0.3);
      for (let a = -4; a < 4; a++)
        for (let b = -5; b < 5; b++)
          box(g, a * 86 + 6, b * 78 + 6, 72, 64, 8, (a + b * 2) % 3 ? "#d9f0ff" : "#a4d7fb");
      box(g, -300, -14, 600, 22, 0, "#fff");
      box(g, 60, -400, 20, 800, 0, "#fff");
      g.restore();
      box(g, 18, 22, w - 36, 54, 14, "#fff");
      text(g, "Members near you", w / 2, 57, 25, C.ink, 700, "center");
    },
    (g, w) => {
      box(g, 0, 0, w, 250, 0, C.sun);
      box(g, 30, 116, 100, 134, 0, "#e59a00");
      box(g, 146, 66, 108, 184, 0, C.tomato);
      for (let i = 0; i < 8; i++) box(g, 162 + (i % 2) * 42, 84 + (i >> 1) * 40, 28, 24, 4, "#fff");
      text(g, "Invite only", 24, 298, 34, C.ink, 850);
      text(g, "Mumbai", 24, 336, 27, C.mute, 600);
    },
    (g, w) => {
      head(g, "Your ticket");
      text(g, "Show it at the door", 24, 104, 24, C.mute, 550, "left", w - 48);
      box(g, 24, 134, w - 48, 400, 18, "#efedf6");
    },
    (g, w, h) => {
      box(g, 0, 0, w, h, 0, "#3a5fd6");
      text(g, "Today", w / 2, 128, 60, "#fff", 800, "center");
      for (let i = 0; i < 8; i++)
        box(
          g,
          24 + (i % 4) * 63,
          h - 160 + (i >> 2) * 66,
          52,
          52,
          14,
          ["#ff4a2c", "#ffc62b", "#8fd0ff", "#ffffff"][(i * 3) % 4],
        );
    },
    (g, w) => {
      head(g, "Update");
      text(g, "Over the air", 24, 104, 26, C.mute, 550);
      box(g, 24, 300, w - 48, 30, 15, "#e6e3f0");
      text(g, "No store visit", w / 2, 380, 26, C.ink, 650, "center", w - 48);
    },
  ];
  const flow = ROLE_FLOW.akin;
  const lays = flow.map((s, i) => k.layer(s.name, [0, 0, 0], [i % 2 ? 15 : -15, 0, 0], 0));
  const screens = lays.map((g, i) => {
    const holder = new THREE.Group();
    g.add(holder);
    const m = slab(W, H, { d: 0.42, r: 0.3, paint: faces[i], ppu: 110 });
    k.put(holder, m, 0, H / 2 + 0.2, 0);
    const label = sign(flow[i].name, { size: 56, color: C.ink, d: 0.3 });
    k.put(holder, label, 0, H + 0.85, 0.1);
    const lit = sign(flow[i].name, { size: 56, color: C.tomato, d: 0.34 });
    k.put(holder, lit, 0, H + 0.85, 0.12);
    k.hit(m, () => (k.run.t = i * 1.15 + 0.15));
    return { holder, m, label, lit };
  });
  const on = (i: number, m: THREE.Object3D, x: number, y: number, z = 0.36) =>
    k.put(screens[i].holder, m, x, y + H / 2 + 0.2, z);
  const code = [0, 1, 2, 3].map((i) =>
    on(
      0,
      slab(0.52, 0.72, {
        color: C.tomato,
        d: 0.2,
        r: 0.12,
        ppu: 120,
        paint: (g, w, h) => text(g, "•", w / 2, h / 2 + 20, 60, C.white, 800, "center"),
      }),
      -W / 2 + 0.51 + i * 0.63,
      1.13,
    ),
  );
  const pins = [
    [-0.75, 0.9, C.tomato],
    [0.6, 1.3, C.ink],
    [0.15, -0.3, C.sun],
    [-0.6, -1.5, C.ink],
    [0.85, -1.1, C.tomato],
  ].map(([x, y, c]) => {
    const m = slab(0.52, 0.52, { color: c as string, d: 0.5, r: 0.25 });
    on(1, m, x as number, y as number);
    return m;
  });
  const button = on(
    2,
    slab(2.3, 0.78, {
      color: C.tomato,
      d: 0.34,
      r: 0.18,
      ppu: 120,
      paint: (g, w, h) => text(g, "Book", w / 2, h / 2 + 14, 40, C.white, 800, "center"),
    }),
    0,
    -1.75,
  );
  const ticketFace: Paint = (g, w, h) => {
    text(g, "Admit one", w / 2, 60, 38, C.white, 850, "center");
    box(g, 26, 92, w - 52, w - 52, 12, "#fff");
    const n = 9,
      s = (w - 84) / n;
    for (let a = 0; a < n; a++)
      for (let b = 0; b < n; b++)
        if ((a * 5 + b * 3 + a * b) % 3 === 0 || (a < 3 && b < 3) || (a > 5 && b < 3) || (a < 3 && b > 5))
          box(g, 42 + a * s, 108 + b * s, s - 2, s - 2, 3, C.ink);
    text(g, "Mumbai", w / 2, h - 26, 32, C.white, 700, "center");
  };
  const ticket = on(
    3,
    slab(2.2, 3.4, { color: C.tomato, d: 0.24, r: 0.22, ppu: 120, paint: ticketFace }),
    0,
    -0.6,
  );
  const push = on(
    4,
    slab(3.3, 1.15, {
      d: 0.3,
      r: 0.26,
      ppu: 120,
      paint: (g, w, h) => {
        box(g, 18, 22, 70, h - 44, 18, C.tomato);
        text(g, "Akin", 104, 48, 29, C.ink, 850);
        text(g, "Doors are open", 104, 84, 27, C.ink, 600, "left", w - 120);
      },
    }),
    0,
    1.0,
  );
  const bar = on(5, slab(2.4, 0.3, { color: C.tomato, d: 0.26, r: 0.14 }), 0, -0.25, 0.3);
  k.run.total = 7.2;
  const near = flow.map(() => 0);
  let front = 0;
  return {
    cam: { at: [0, 4.3, 0], az: 0.13, el: 0.1, w: 15, h: 9.9 },
    tall: { at: [0, 4.3, 0], az: 0.1, el: 0.1, w: 16.2, h: 9.8 },
    update(dt, _t, live) {
      const r = k.run.t,
        step = clamp(Math.floor((r - 0.1) / 1.15), 0, 5);
      if (live) k.step(r >= 7.1 ? -1 : step);
      // a deck of screens: the one in use is in front, the others wait at its sides, further back
      const goal = r >= 7.1 ? 3 : step;
      front = k.reduced ? goal : damp(front, goal, 6, dt);
      screens.forEach(({ holder, label, lit }, i) => {
        const o = i - front,
          far = Math.abs(o),
          out = Math.min(1, far),
          beyond = Math.max(0, far - 1);
        near[i] = far;
        k.layers[i].base.set(
          Math.sign(o) * (out * 2.85 + beyond * 2.05) + (front - 2.5) * 1.95,
          0,
          2.2 - out * 2.2 - beyond * 0.9,
        );
        holder.rotation.y = -Math.sign(o) * out * 0.16;
        // every other label a storey higher, so that they never cover each other
        label.position.y = lit.position.y = H + 0.85 + (1 - Math.abs(1 - (beyond % 2))) * 0.95;
        lit.visible = i === Math.round(front);
        label.visible = !lit.visible;
      });
      const at = (i: number, a: number, b: number) => [0.1 + i * 1.15 + a, 0.1 + i * 1.15 + b] as const;
      code.forEach((m, i) => m.scale.setScalar(Math.max(0.001, pop(r, ...at(0, i * 0.18, i * 0.18 + 0.3)))));
      pins.forEach((m, i) => (m.position.z = 0.36 + 3 * (1 - ease(r, ...at(1, i * 0.12, i * 0.12 + 0.35)))));
      pins.forEach((m, i) => m.scale.setScalar(Math.max(0.001, ease(r, ...at(1, i * 0.12, i * 0.12 + 0.2)))));
      button.position.z = 0.36 - 0.24 * hop(r, ...at(2, 0.3, 0.7));
      ticket.position.z = 0.36 + 0.9 * hop(r, ...at(3, 0, 1));
      ticket.scale.setScalar(Math.max(0.001, pop(r, ...at(3, 0, 0.6))));
      push.position.y = 1 + H / 2 + 0.2 + 2.2 * (1 - pop(r, ...at(4, 0, 0.6)));
      push.scale.setScalar(Math.max(0.001, ease(r, ...at(4, 0, 0.3))));
      const w = Math.max(0.12, ease(r, ...at(5, 0, 0.9)));
      bar.scale.x = w;
      bar.position.x = -1.2 * (1 - w);
    },
    probe: () => near,
  };
};

/** Tradyon: a question in a chat goes through a workflow and a warehouse, and comes back as a chart as tall as a house. */
export const tradyon: Builder = (k) => {
  const { slab, text, box, sign } = k.look;
  k.floor(19, 12, "#ffa386", -1);
  const chat = k.layer("Chat", [-5.7, 4.9, 0.4], [-13, 0, 0], 0.8);
  k.put(
    chat,
    slab(5.6, 9.3, {
      d: 0.5,
      r: 0.36,
      paint: (g, w, h) => {
        box(g, 0, 0, w, 104, 0, C.ink);
        box(g, 28, 30, 46, 46, 14, C.sky);
        text(g, "Trade chatbot", 92, 66, 38, C.white, 800);
        box(g, 28, h - 100, w - 56, 66, 18, "#efedf6");
        text(g, "Ask about trade", 52, h - 57, 29, C.mute, 550);
      },
    }),
  );
  const say = (lines: string[], color: string, ink: string, w: number) =>
    slab(w, 0.62 * lines.length + 0.62, {
      color,
      d: 0.42,
      r: 0.32,
      ppu: 120,
      paint: (g) => lines.forEach((l, i) => text(g, l, 34, 68 + i * 58, 44, ink, 700)),
    });
  const ask = k.put(chat, say(["How is global", "trade moving?"], C.tomato, C.white, 3.9), 0.65, 2.55, 0.42);
  const reply = k.put(
    chat,
    say(["Here is what the", "data says, with", "a chart."], C.sky, C.ink, 4.2),
    -0.45,
    -0.1,
    0.42,
  );
  k.hit(ask, () => k.start());
  k.hit(reply);

  const flow = k.layer("Dify workflow", [2.9, 9.1, -1.6], [14, 5, 0], -0.5);
  const nodes = ["Split", "Look up", "Check"].map((s, i) => {
    const m = slab(2.6, 1.25, {
      color: C.ink,
      d: 0.42,
      r: 0.24,
      ppu: 110,
      paint: (g, w, h) => text(g, s, w / 2, h / 2 + 17, 48, C.white, 750, "center"),
    });
    k.put(flow, m, -3.6 + i * 3.2, -0.2, 0);
    if (i) k.put(flow, slab(0.7, 0.16, { color: C.ink, d: 0.16 }), -3.6 + i * 3.2 - 1.6, -0.2, 0);
    k.hit(m);
    return m;
  });
  k.put(flow, sign("Dify workflow", { size: 52, color: C.white, d: 0.3 }), -2.95, 1.1, 0);

  const data = k.layer("BigQuery", [2.9, 4.1, -3], [15, 0, 0], -1.4);
  k.put(
    data,
    slab(9.6, 7.2, {
      color: C.paper,
      d: 0.5,
      r: 0.3,
      paint: (g, w) => {
        text(g, "BigQuery", 40, 88, 62, C.ink, 850);
        for (let r = 0; r < 7; r++)
          for (let c = 0; c < 6; c++) box(g, 40 + c * 149, 128 + r * 80, 134, 62, 9, "#f0e2bd");
        void w;
      },
    }),
  );
  const rows = Array.from({ length: 7 }, (_, r) => {
    const m = slab(8.8, 0.62, { color: C.sun, d: 0.2, r: 0.1 });
    k.put(data, m, 0, 3.6 - 1.59 - r * 0.8, 0.2);
    return m;
  });
  const chart = k.layer("Chart", [3, 0.16, 0.9], [0, -9, 0], 1.2);
  const heights = [2.6, 3.9, 3.1, 5.2, 7],
    bars = heights.map((h, i) => {
      const m = slab(1.35, 1, { color: [C.white, C.sky, C.white, C.sky, C.tomato][i], d: 1.35, r: 0.14 });
      k.put(chart, m, -3.8 + i * 1.8, 0, 0);
      k.hit(m, () => k.play("land", i));
      return m;
    });
  k.put(chart, sign("Chart", { size: 56, d: 0.3 }), -3.5, 0.5, 1.6);
  /* what travels through the system */
  const parcel = slab(0.7, 0.7, { color: C.tomato, d: 0.7, r: 0.16 });
  k.group.add(parcel);
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.6, 7.4, 1.6),
    new THREE.Vector3(-0.9, 9.4, -0.6),
    new THREE.Vector3(2.5, 9.2, -0.6),
    new THREE.Vector3(5.7, 9, -0.6),
    new THREE.Vector3(6, 5.6, -1.6),
    new THREE.Vector3(1.4, 4, -1.4),
    new THREE.Vector3(-5.8, 4.8, 1.6),
  ]);
  k.run.total = 6;
  return {
    cam: { at: [-0.2, 5.1, 0], az: 0.27, el: 0.07, w: 17, h: 11.6 },
    tall: { at: [-0.2, 5.1, 0], az: 0.2, el: 0.07, w: 16, h: 11.4 },
    update(_dt, _t, live) {
      const r = k.run.t;
      if (live) k.step(k.at(r, [0.1, 0.9, 2.2, 3.4, 4.2]));
      ask.scale.setScalar(Math.max(0.001, pop(r, 0, 0.5)));
      const go = ease(r, 0.6, 3.5);
      parcel.visible = r > 0.5 && r < 3.5;
      path.getPoint(go, parcel.position);
      parcel.rotation.set(go * 5, go * 7, 0);
      nodes.forEach((m, i) => (m.position.y = -0.2 + 0.4 * hop(r, 1 + i * 0.32, 1.5 + i * 0.32)));
      rows.forEach((m, i) => {
        const v = hop(r, 2.1 + i * 0.12, 2.9 + i * 0.12);
        m.position.z = 0.2 + v * 0.7;
        m.visible = v > 0.02 || (i % 3 === 1 && r > 2.4);
      });
      reply.scale.setScalar(Math.max(0.001, pop(r, 3.4, 4)));
      bars.forEach((m, i) => {
        const h = Math.max(0.05, heights[i] * pop(r, 4 + i * 0.16, 4.9 + i * 0.16));
        m.scale.y = h;
        m.position.y = h / 2;
      });
    },
    probe: () => bars.map((b) => b.scale.y),
  };
};

/** Delivo: a dashboard you could walk on. Its rows are parcels that move from order to delivery. */
export const delivo: Builder = (k) => {
  const { slab, text, box, sign } = k.look;
  const flow = ROLE_FLOW.delivo,
    col = 3.5,
    lane = 2.35,
    LANES = 3,
    tint = [C.tomato, C.blue, C.sun],
    X = (c: number) => (c - 2) * col,
    Z = (r: number) => (r - 1) * lane + 1.8;
  const board = k.layer("Operations board", [0, 0.35, 0.8], [0, -5, 0], 0);
  const top = slab(col * 5 + 0.5, lane * LANES + 2.1, {
    d: 0.6,
    r: 0.35,
    ppu: 80,
    paint: (g, w, h) => {
      flow.forEach((_, i) =>
        box(g, 31 + i * col * 100, 20, col * 100 - 12, h - 40, 18, i % 2 ? "#f3f1f9" : "#d9efff"),
      );
      void w;
      // every carrier has its own lane and colour
      ["Bluedart", "Bombino Exp", "Partners"].forEach((s, r) => {
        const y = h / 2 + 100 + (r - 1) * lane * 100;
        box(g, 25 + col * 100 + 8, y - 84, col * 100 - 16, 168, 24, tint[r]);
        box(g, 25 + col * 200 + 8, y - 11, col * 200 - 16, 22, 11, tint[r]);
        text(g, s, 25 + col * 150, y + 20, 58, r === 1 ? C.white : C.ink, 850, "center", col * 100 - 44);
      });
    },
  });
  top.rotation.x = -Math.PI / 2;
  k.put(board, top);
  // the column titles stand up, so that they can be read from the front
  const titles = flow.map((s, i) => {
    const m = sign(s.name, { size: 66, color: i === 4 ? C.tomato : C.ink, d: 0.34, w: col - 0.2 });
    k.put(board, m, X(i), 0.95, -3.9);
    k.hit(m);
    return m;
  });
  const wall = k.layer("Dashboard", [0, 4.5, -5], [0, 12, 0], -1.8);
  k.put(
    wall,
    slab(15, 5.4, {
      color: C.sky,
      d: 0.5,
      r: 0.36,
      ppu: 80,
      paint: (g, w, h) => {
        text(g, "Client and warehouse dashboard", 40, 92, 62, C.ink, 850);
        for (let r = 0; r < LANES; r++) box(g, 40, 134 + r * 126, w - 80, 106, 18, "#ffffff");
        void h;
      },
    }),
  );
  const lines = tint.map((c, r) => {
    const m = slab(10.6, 0.5, { color: c, d: 0.24, r: 0.14 });
    k.put(wall, m, 0, 2.7 - 1.87 - r * 1.26, 0.3);
    return m;
  });
  const done = tint.map((_, r) => {
    const m = sign("Delivered", { size: 42, d: 0.3 });
    k.put(wall, m, 5.7, 2.7 - 1.87 - r * 1.26, 0.45);
    return m;
  });
  const goods = k.layer("Parcels", [0, 0.65, 0], [0, 9, 0], 0);
  const parcels = tint.map((c, r) => {
    const g = new THREE.Group();
    const size = [1.45, 1.75, 1.3][r];
    g.add(slab(size, size * 0.86, { color: "#e3a45f", edge: "#d08c45", d: size, r: 0.06 }));
    const tape = slab(size * 0.24, size * 0.88, { color: "#f4d3a0", d: size + 0.03, r: 0.04 });
    const label = slab(size * 0.52, size * 0.34, {
      d: 0.05,
      r: 0.04,
      ppu: 140,
      paint: (p, w, h) => {
        for (let i = 0; i < 9; i++) box(p, 8 + (i * (w - 16)) / 9, 8, i % 3 ? 3 : 5, h - 16, 0, C.ink);
      },
    });
    label.position.set(size * 0.2, -size * 0.14, size / 2 + 0.03);
    const flag = slab(size * 0.8, size * 0.8, { color: c, d: 0.12, r: 0.1 });
    flag.rotation.x = -Math.PI / 2;
    flag.position.y = size * 0.46;
    const ok = sign("OK", { size: 40, color: C.ink, d: 0.12 });
    ok.position.set(-size * 0.2, size * 0.2, size / 2 + 0.07);
    g.add(tape, label, flag, ok);
    goods.add(g);
    const state = { g, flag, ok, size, x: X(0), z: Z(r), to: null as THREE.Vector3 | null, held: false };
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.4);
    k.hit(g, undefined, {
      plane,
      start: () => {
        state.held = true;
        k.play("slide");
      },
      move: (p) => (state.to = new THREE.Vector3(clamp(p.x, X(0), X(4)), 0, clamp(p.z, Z(0), Z(2)))),
      end: () => {
        state.held = false;
        if (state.to)
          state.to.set(
            X(Math.round(state.to.x / col + 2)),
            0,
            Z(clamp(Math.round((state.to.z - 1.8) / lane + 1), 0, 2)),
          );
        k.play("land", r);
      },
    });
    return state;
  });
  k.run.total = 7;
  return {
    cam: { at: [-0.4, 2.9, -0.6], az: 0.17, el: 0.52, w: 20, h: 13.4 },
    tall: { at: [0, 2.2, -0.6], az: 0.2, el: 0.6, w: 20.5, h: 13.4 },
    act: () => parcels.forEach((p) => (p.to = null)),
    update(dt, _t, live) {
      const r = k.run.t;
      if (live) k.step(k.at(r, [0.1, 1.3, 2.4, 3.5, 4.6]));
      const step = k.at(r, [0.1, 1.3, 2.4, 3.5, 4.6]);
      titles.forEach(
        (m, i) => (m.position.y = damp(m.position.y, live && r < 6.9 && i === step ? 1.4 : 0.95, 9, dt)),
      );
      parcels.forEach((p, i) => {
        const s = r - i * 0.45;
        // four moves, one column each
        let c = 0;
        for (let n = 0; n < 4; n++) c += ease(s, 0.7 + n * 1.1, 1.3 + n * 1.1);
        const fly = p.to ? 0 : c % 1;
        const x = p.to ? p.to.x : X(c),
          z = p.to ? p.to.z : Z(i);
        p.x = damp(p.x, x, 16, dt);
        p.z = damp(p.z, z, 16, dt);
        const at = p.x / col + 2;
        p.g.position.set(
          p.x,
          damp(p.g.position.y, p.size * 0.43 + (p.held ? 0.9 : Math.sin(fly * Math.PI) * 0.5), 18, dt),
          p.z,
        );
        p.flag.visible = at > 0.6;
        p.ok.visible = at > 1.7;
        const w = clamp((at + 0.35) / 4.35);
        lines[i].scale.x = w;
        lines[i].position.x = -1.9 - 5.3 * (1 - w);
        done[i].visible = at > 3.8;
      });
    },
    probe: () => parcels.flatMap((p) => [p.x, p.z]),
  };
};
