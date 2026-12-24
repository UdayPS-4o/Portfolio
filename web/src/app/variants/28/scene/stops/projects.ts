/* The five projects. Every run follows PROJECT_FLOW. */
import * as THREE from "three";
import { C, type Paint } from "../look";
import { clamp, damp, ease, hop, pop, type Builder } from "../set";

/** Field Ops: an old desktop program that is never touched, and the new layer that reads and writes its files. */
export const fieldops: Builder = (k) => {
  const { slab, text, box, sign } = k.look;
  k.floor(20, 12, "#a9daff", -1);
  const erp = k.layer("Desktop ERP", [-2.3, 5.5, -3.4], [-15, 0, 0], -2);
  k.put(
    erp,
    slab(11.4, 7.4, {
      color: "#c9ccd8",
      edge: "#9296ab",
      d: 0.55,
      r: 0.06,
      ppu: 80,
      paint: (g, w, h) => {
        box(g, 14, 14, w - 28, 74, 0, "#1f3f8f");
        text(g, "Desktop ERP", 40, 66, 44, "#fff", 700);
        for (let i = 0; i < 3; i++) box(g, w - 80 - i * 62, 26, 50, 50, 0, "#c9ccd8");
        ["File", "Invoices", "Stock", "Reports"].forEach((s, i) =>
          text(g, s, 40 + [0, 110, 290, 420][i], 136, 34, C.ink, 550),
        );
        box(g, 26, 162, w - 52, h - 190, 0, "#ffffff");
        for (let c = 0; c < 4; c++) box(g, 26 + (c * (w - 52)) / 4, 162, (w - 60) / 4, 58, 0, "#dfe1ea");
        ["Party", "Item", "Qty", "Invoice"].forEach((s, c) =>
          text(g, s, 46 + (c * (w - 52)) / 4, 202, 34, C.ink, 700),
        );
        for (let r = 0; r < 6; r++) {
          box(g, 26, 276 + r * 66, w - 52, 3, 0, "#d2d5e0");
          for (let c = 0; c < 4; c++)
            if (r < 5)
              box(g, 46 + (c * (w - 52)) / 4, 242 + r * 66, 90 + ((r * 37 + c * 61) % 90), 16, 3, "#8c90a8");
        }
      },
    }),
  );
  k.put(erp, sign("Unchanged", { size: 50, color: C.white, d: 0.3 }), 4, 4.05, 0.1);
  const row = k.put(
    erp,
    slab(10.6, 0.62, {
      color: C.tomato,
      d: 0.24,
      r: 0.06,
      ppu: 90,
      paint: (g) =>
        ["WhatsApp", "Cartons", "10", "New"].forEach((s, c) => text(g, s, 24 + c * 272, 45, 40, C.ink, 800)),
    }),
    0,
    -2.25,
    0.3,
  );

  const orm = k.layer("DBF ORM", [-0.6, 1.05, 0.2], [0, -8, 0], 0.3);
  k.hit(
    k.put(
      orm,
      slab(5, 1.5, {
        color: C.ink,
        d: 1.3,
        r: 0.26,
        ppu: 100,
        paint: (g, w, h) => text(g, "DBF ORM", w / 2, h / 2 + 24, 68, C.sun, 850, "center"),
      }),
    ),
  );

  const chat = k.layer("WhatsApp", [-6.6, 2.7, 1.7], [-12, 0, 4], 1.5);
  const bubble = k.put(
    chat,
    slab(4.3, 2.5, {
      d: 0.42,
      r: 0.42,
      ppu: 110,
      paint: (g) => {
        text(g, "WhatsApp", 36, 66, 40, "#0f7a45", 800);
        text(g, "Please send", 36, 134, 44, C.ink, 650);
        text(g, "10 cartons", 36, 190, 44, C.ink, 650);
      },
    }),
  );
  k.hit(bubble, () => k.start());
  const agent = k.put(
    chat,
    slab(4.3, 1.1, {
      color: C.blue,
      d: 0.5,
      r: 0.28,
      ppu: 110,
      paint: (g, w, h) => text(g, "Gemini agent", w / 2, h / 2 + 17, 50, C.white, 800, "center"),
    }),
    0,
    -1.95,
    0.3,
  );
  k.hit(agent);

  const line = (g: CanvasRenderingContext2D, n: number, w: number, y0: number) => {
    for (let r = 0; r < n; r++) {
      box(g, 26, y0 + r * 58, w - 52, 46, 10, "#eef0f8");
      box(g, 42, y0 + 14 + r * 58, 60 + ((r * 47) % 70), 16, 8, "#b9b6cc");
    }
  };
  const web = k.layer("Web app", [5, 4.2, -0.8], [13, 2, 0], -0.2);
  k.hit(
    k.put(
      web,
      slab(5.6, 4.6, {
        d: 0.4,
        r: 0.3,
        ppu: 100,
        paint: (g, w) => {
          box(g, 0, 0, w, 74, 0, C.sun);
          text(g, "Web app", 26, 52, 42, C.ink, 850);
          line(g, 5, w, 98);
        },
      }),
    ),
  );
  const webRow = k.put(
    web,
    slab(5.1, 0.6, {
      color: C.tomato,
      d: 0.24,
      r: 0.12,
      ppu: 110,
      paint: (g) => text(g, "New order", 24, 44, 38, C.white, 750),
    }),
    0,
    1.1,
    0.32,
  );
  const phone = k.layer("Mobile app", [7.1, 2.75, 1.7], [15, 0, 3], 1.4);
  k.hit(
    k.put(
      phone,
      slab(2.7, 4.9, {
        d: 0.36,
        r: 0.34,
        ppu: 110,
        paint: (g, w) => {
          box(g, 0, 0, w, 80, 0, C.sky);
          text(g, "Mobile", 26, 56, 40, C.ink, 850);
          line(g, 6, w, 106);
        },
      }),
    ),
  );
  const phoneRow = k.put(
    phone,
    slab(2.3, 0.58, {
      color: C.tomato,
      d: 0.24,
      r: 0.12,
      ppu: 110,
      paint: (g, w) => text(g, "New order", 18, 42, 35, C.white, 750, "left", w - 30),
    }),
    0,
    1.15,
    0.3,
  );

  const parcel = slab(0.75, 0.75, { color: C.tomato, d: 0.75, r: 0.16 });
  k.group.add(parcel);
  const path = new THREE.CatmullRomCurve3(
    [
      [-5.4, 3.6, 2.4],
      [-5.2, 0.9, 2.8],
      [-2.6, 0.9, 1.8],
      [-0.6, 2.4, 0.9],
      [-1.4, 3.4, -2.6],
    ].map((p) => new THREE.Vector3(...(p as [number, number, number]))),
  );
  const out = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.6, 2.4, 0.9),
    new THREE.Vector3(2.4, 3.2, 1),
    new THREE.Vector3(4, 5.2, 0),
  ]);
  k.run.total = 5.4;
  return {
    cam: { at: [0, 4.7, -0.4], az: 0.16, el: 0.1, w: 19, h: 11 },
    tall: { at: [0, 4.7, -0.4], az: 0.12, el: 0.12, w: 19.4, h: 11.2 },
    update(_dt, _t, live) {
      const r = k.run.t;
      if (live) k.step(k.at(r, [0.1, 1, 2, 2.9, 3.9]));
      bubble.scale.setScalar(Math.max(0.001, pop(r, 0, 0.5)));
      const a = ease(r, 0.6, 3),
        b = ease(r, 3.1, 4);
      parcel.visible = (r > 0.6 && a < 1) || (b > 0 && b < 1);
      if (b > 0) out.getPoint(b, parcel.position);
      else path.getPoint(a, parcel.position);
      parcel.rotation.set(0, r * 3, 0);
      agent.position.z = 0.3 + 0.5 * hop(r, 1, 1.7);
      orm.scale.setScalar(1 + 0.1 * hop(r, 2, 2.6));
      row.scale.set(Math.max(0.001, ease(r, 2.9, 3.4)), 1, 1);
      row.position.x = -5.3 * (1 - row.scale.x);
      for (const m of [webRow, phoneRow]) m.scale.setScalar(Math.max(0.001, pop(r, 3.9, 4.5)));
    },
    probe: () => [row.scale.x, webRow.scale.x],
  };
};

/** EHR: a closed program. Its requests are caught behind the screen, go through the wrapper as code and come out as
    plain calls; the last one lands in the calendar. */
export const ehr: Builder = (k) => {
  const { slab, text, box, sign } = k.look;
  k.floor(20, 12, "#4d73e6", -0.6);
  const screen = k.layer("Closed screen", [-5.9, 4.75, 0.5], [-13, 0, 2], 1.2);
  k.hit(
    k.put(
      screen,
      slab(5.2, 8.2, {
        d: 0.45,
        r: 0.3,
        ppu: 100,
        paint: (g, w, h) => {
          box(g, 0, 0, w, 96, 0, C.ink);
          text(g, "Closed EHR", 30, 66, 50, C.white, 850);
          const field = (y: number, s: string) => {
            text(g, s, 30, y, 34, C.mute, 650);
            box(g, 30, y + 16, w - 60, 62, 12, "#e9e6f2");
          };
          field(150, "Patient");
          field(268, "Date");
          // a padlock: the screens are the only way in
          g.strokeStyle = C.ink;
          g.lineWidth = 26;
          g.beginPath();
          g.arc(w / 2, 484, 58, Math.PI, 0);
          g.lineTo(w / 2 + 58, 530);
          g.moveTo(w / 2 - 58, 484);
          g.lineTo(w / 2 - 58, 530);
          g.stroke();
          box(g, w / 2 - 104, 516, 208, 160, 26, C.tomato);
          box(g, w / 2 - 13, 566, 26, 62, 13, C.ink);
          text(g, "Screens only", w / 2, h - 50, 54, C.ink, 850, "center");
        },
      }),
    ),
  );

  const names = ["Sign in", "Session state", "Create patient", "Schedule"],
    rowY = [8.55, 7.25, 5.95, 4.65],
    hex = "0123456789abcdef",
    OUT = 4.4; // how long the caught half of a request is
  const caught = k.layer("Requests", [0, 0, -1.6], [-14, 0, 0], -1.4),
    calls = k.layer("Calls", [0, 0, -1.6], [14, 0, 0], -1);
  const extra = names.map(() => 0),
    turn = names.map(() => 0);
  const raws = names.map((s, i) => {
    let code = "";
    for (let c = 0; c < 6; c++) code += hex[(i * 7 + c * 11 + 3) % 16] + hex[(i * 3 + c * 5 + 9) % 16] + " ";
    const g = new THREE.Group();
    const front = slab(OUT, 1.08, {
      color: C.sky,
      d: 0.26,
      r: 0.16,
      ppu: 110,
      paint: (p, w, h) => text(p, code.trim(), w - 40, h / 2 + 21, 60, "#154a7c", 750, "right", w - 60),
    });
    const back = slab(OUT, 1.08, {
      color: C.sun,
      d: 0.26,
      r: 0.16,
      ppu: 110,
      paint: (p, w, h) => text(p, s, w - 50, h / 2 + 20, 56, C.ink, 800, "right", w - 90),
    });
    front.position.z = 0.14;
    back.position.z = -0.14;
    back.rotation.x = Math.PI;
    g.add(front, back);
    k.put(caught, g, -2.2, rowY[i], 0);
    k.hit(g, () => {
      extra[i] += Math.PI;
      k.play("slide");
    });
    return g;
  });
  const words = names.map((s, i) => {
    const m = slab(4.2, 1.08, {
      color: i > 1 ? C.tomato : C.white,
      d: 0.5,
      r: 0.16,
      ppu: 110,
      paint: (p, w, h) => text(p, s, w / 2 + 20, h / 2 + 20, 54, C.ink, 800, "center", w - 60),
    });
    return k.put(calls, m, 4, rowY[i], 0);
  });

  const wrap = k.layer("API wrapper", [1, 0, -1.6], [0, 15, 0], 0);
  const tower = k.put(
    wrap,
    slab(2.7, 9.5, {
      color: C.sun,
      d: 2.5,
      r: 0.3,
      ppu: 100,
      paint: (g, w, h) => {
        // one arrow for every request that goes through
        rowY.forEach((y) => {
          const at = (9.6 - y) * 100;
          box(g, 46, at - 9, w - 130, 18, 9, C.ink);
          g.fillStyle = C.ink;
          g.beginPath();
          g.moveTo(w - 100, at - 34);
          g.lineTo(w - 42, at);
          g.lineTo(w - 100, at + 34);
          g.closePath();
          g.fill();
        });
        void h;
      },
    }),
    0,
    4.85,
    0,
  );

  k.put(wrap, sign("API wrapper", { size: 66, color: C.white, d: 0.5 }), 0, 10.3, 0.2);

  const plan = k.layer("Calendar", [4.6, 2.35, 2.3], [13, 0, 3], 1.6);
  k.put(
    plan,
    slab(5.8, 4.1, {
      d: 0.4,
      r: 0.28,
      ppu: 110,
      paint: (g, w) => {
        box(g, 0, 0, w, 92, 0, C.tomato);
        text(g, "Appointments", 30, 63, 48, C.ink, 850);
        ["Mon", "Tue", "Wed", "Thu", "Fri"].forEach((d, i) => {
          text(g, d, 30 + i * 105 + 47, 134, 32, C.mute, 700, "center");
          for (let r = 0; r < 3; r++) box(g, 30 + i * 105, 152 + r * 80, 95, 70, 10, "#e6ecfb");
        });
      },
    }),
  );
  const entry = k.put(plan, sign("Booked", { size: 52, color: C.ink, d: 0.4 }), 0, 0, 0);
  const patient = k.layer("Patient", [-0.75, 1.45, 3], [0, -7, 0], 2);
  const record = k.put(
    patient,
    slab(3.2, 2.2, {
      d: 0.4,
      r: 0.26,
      ppu: 110,
      paint: (g, w) => {
        box(g, 26, 34, 92, 92, 46, C.sky);
        box(g, 26, 134, 92, 56, 28, C.sky);
        text(g, "Patient", 142, 84, 46, C.ink, 850);
        text(g, "created", 142, 136, 42, "#0f7a45", 750);
        void w;
      },
    }),
  );
  k.run.total = 6;
  const landing = new THREE.Vector3(0.55, -0.4, 0.4),
    leaving = new THREE.Vector3(-0.5, 2.3, -3.4);
  let fallen = 0;
  return {
    cam: { at: [-0.6, 5.1, 0], az: 0.24, el: 0.09, w: 17, h: 11.6 },
    tall: { at: [-0.6, 5.1, 0], az: 0.2, el: 0.09, w: 16.6, h: 11.8 },
    act: () => extra.fill(0),
    update(dt, t, live) {
      const r = k.run.t;
      if (live) k.step(k.at(r, [0.1, 1.1, 2, 3, 4]));
      raws.forEach((g, i) => {
        // out from behind the screen and into the wrapper
        g.position.x =
          -6 +
          3.8 * ease(r, 0.15 + i * 0.16, 0.9 + i * 0.16) +
          (k.reduced || r < 5.5 ? 0 : 0.1 * Math.sin(t * 1.4 + i * 1.3));
        turn[i] = damp(turn[i], Math.PI * 2 * ease(r, 1.1 + i * 0.16, 1.8 + i * 0.16) + extra[i], 14, dt);
        g.rotation.x = turn[i];
      });
      const outAt = [1.8, 2.2, 3, 4];
      words.forEach((m, i) => {
        m.position.x = 0.3 + 3.9 * ease(r, outAt[i], outAt[i] + 0.55);
        m.visible = r > outAt[i];
      });
      tower.scale.x = tower.scale.z =
        1 + 0.05 * outAt.reduce((sum, a) => sum + hop(r, a - 0.25, a + 0.25), 0);
      record.scale.setScalar(Math.max(0.001, pop(r, 3.4, 3.9)));
      const fall = ease(r, 4.5, 5.1);
      fallen = fall;
      entry.position.lerpVectors(leaving, landing, fall);
      entry.scale.setScalar(Math.max(0.001, ease(r, 4.4, 4.6) * (1 + 0.25 * hop(r, 5, 5.4))));
    },
    probe: () => [...turn, fallen],
  };
};

/** Checkout: a wall of 500 orders. The item comes back in stock and all of them go through at once. */
export const ecommerce: Builder = (k) => {
  const { slab, text, box, sign } = k.look;
  k.floor(20, 11, "#74b1ff", -1);
  const COLS = 25,
    ROWS = 20,
    N = COLS * ROWS,
    dx = 0.62,
    dy = 0.45;
  const wall = k.layer("500 orders", [1, 0.3, -2.4], [0, 0, 0], -1.4);
  k.put(
    wall,
    slab(COLS * dx + 0.7, ROWS * dy + 0.6, { color: C.ink, d: 0.4, r: 0.24 }),
    0,
    (ROWS * dy + 0.6) / 2,
    -0.4,
  );
  const orders = new THREE.InstancedMesh(
    k.look.slabGeo(dx - 0.09, dy - 0.09, 0.3, 0.08),
    new THREE.MeshStandardMaterial({ roughness: 0.5 }),
    N,
  );
  k.look.own.push(orders.material as THREE.Material);
  orders.castShadow = orders.receiveShadow = true;
  orders.frustumCulled = false;
  wall.add(orders);
  k.hit(orders, () => k.start());
  const idle = new THREE.Color("#e8f4ff"),
    paid = new THREE.Color(C.tomato),
    spelled = new THREE.Color(C.sun),
    c = new THREE.Color(),
    m4 = new THREE.Matrix4();

  const shop = k.layer("Product", [-6.4, 2.9, 2.2], [-12, 0, 3], 1.7);
  const drawShop =
    (stock: boolean): Paint =>
    (g, w, h) => {
      box(g, 24, 24, w - 48, 270, 22, stock ? C.sun : "#e8e6f0");
      // a t-shirt
      g.fillStyle = stock ? C.tomato : "#bdb9d0";
      g.beginPath();
      const x = w / 2;
      g.moveTo(x - 40, 66);
      g.quadraticCurveTo(x, 104, x + 40, 66);
      g.lineTo(x + 112, 108);
      g.lineTo(x + 82, 160);
      g.lineTo(x + 58, 146);
      g.lineTo(x + 58, 262);
      g.lineTo(x - 58, 262);
      g.lineTo(x - 58, 146);
      g.lineTo(x - 82, 160);
      g.lineTo(x - 112, 108);
      g.closePath();
      g.fill();
      text(g, stock ? "In stock" : "Sold out", x, 360, 56, stock ? "#0f7a45" : C.mute, 850, "center");
      box(g, 24, h - 110, w - 48, 86, 20, stock ? C.ink : "#dcd9e8");
      text(g, "Checkout", x, h - 52, 44, stock ? C.white : C.mute, 800, "center");
    };
  const card = k.put(shop, slab(3.8, 5.2, { d: 0.45, r: 0.34, ppu: 110, paint: drawShop(false) }));
  k.hit(card, () => k.start());
  const board = k.layer("Order dashboard", [5.4, 1.35, 1.9], [13, 0, 3], 1.5);
  const count =
    (n: number): Paint =>
    (g, w) => {
      text(g, String(n), 34, 118, 124, C.ink, 850);
      text(
        g,
        n >= N ? "orders at once, under 2s each" : "orders placed",
        36,
        178,
        38,
        C.ink,
        650,
        "left",
        w - 60,
      );
    };
  const counter = k.put(board, slab(5.6, 2.2, { color: C.sun, d: 0.5, r: 0.3, ppu: 90, paint: count(0) }));
  k.put(wall, sign("500+ at a time", { size: 58, color: C.white, d: 0.3 }), 4.9, ROWS * dy + 1.15, -0.3);
  let shown = 0,
    stocked = false,
    drawn = -1;
  k.run.total = 4;
  return {
    cam: { at: [1, 4.9, -0.4], az: 0.46, el: 0.05, w: 18.8, h: 11 },
    tall: { at: [0.3, 4.8, -0.4], az: 0.36, el: 0.06, w: 19, h: 11 },
    update(_dt, _t, live) {
      const r = k.run.t;
      if (live) k.step(k.at(r, [0.1, 0.9, 1.2, 2.2, 3]));
      if (stocked !== r > 0.9) {
        stocked = r > 0.9;
        card.redraw(drawShop(stocked));
      }
      if (r !== drawn) {
        drawn = r;
        let n = 0;
        for (let i = 0; i < N; i++) {
          const x = i % COLS,
            y = Math.floor(i / COLS);
          // under two seconds from the first order to the last
          const a = 1.1 + Math.hypot(x * dx + 2, (y - 6) * dy) * 0.095 + ((i * 37) % 17) * 0.012,
            v = ease(r, a, a + 0.22);
          if (v > 0.5) n++;
          m4.makeTranslation(
            (x - (COLS - 1) / 2) * dx,
            0.55 + y * dy,
            0.7 * hop(r, a, a + 0.5) + v * (UNDER_TWO[ROWS - 5 - y]?.[x - 1] === "#" ? 0.3 : 0.1),
          );
          orders.setMatrixAt(i, m4);
          const bright = UNDER_TWO[ROWS - 5 - y]?.[x - 1] === "#";
          orders.setColorAt(i, c.lerpColors(idle, bright ? spelled : paid, v));
        }
        orders.instanceMatrix.needsUpdate = true;
        orders.instanceColor!.needsUpdate = true;
        if (n !== shown) {
          shown = n;
          counter.redraw(count(n));
        }
      }
    },
    probe: () => [shown],
  };
};

/** What the paid orders spell on the wall, one letter per order, top row first. */
const UNDER_TWO = [
  "....## .######.        ",
  "...### ########        ",
  "..###. ##....##        ",
  ".###.. ......## .#####.",
  "###... ......## #######",
  "##.... .....### ##.....",
  "##.... ....###. ######.",
  "###... ...###.. .######",
  ".###.. ..###... .....##",
  "..###. .###.... ##...##",
  "...### ######## #######",
  "....## ######## .#####.",
];

/** Ticketing: fifty browser windows in formation, moving as one behind a single controller. */
export const ticketing: Builder = (k) => {
  const { slab, text, box, print, slabGeo, plain, sign } = k.look;
  k.floor(20, 15, "#d5ecff", -1);
  const COLS = 10,
    ROWS = 5,
    N = 50,
    dx = 1.72,
    dz = 1.9;
  const lay = k.layer("50 sessions", [0, 0, -1.6], [0, 9, 0], 0);
  const w = 1.5,
    h = 1.2;
  const face = print(
    w,
    h,
    (g) => {
      box(g, 0, 0, 150, 26, 0, C.ink);
      [C.tomato, C.sun, C.sky].forEach((c, i) => box(g, 10 + i * 16, 8, 10, 10, 4, c));
      text(g, "Queue", 12, 56, 24, C.ink, 800);
      box(g, 12, 72, 126, 24, 8, "#dedbea");
    },
    C.white,
    110,
  );
  const mat = k.look.matte(face.map);
  k.look.own.push(mat);
  const windows = new THREE.InstancedMesh(slabGeo(w, h, 0.2, 0.1), [mat, plain("#b9b5d2")], N),
    fills = new THREE.InstancedMesh(slabGeo(1.26, 0.24, 0.12, 0.08), plain(C.tomato), N),
    seats = new THREE.InstancedMesh(slabGeo(0.46, 0.46, 0.16, 0.1), plain("#19a463"), N);
  for (const m of [windows, fills, seats]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    lay.add(m);
  }
  k.hit(windows, () => k.start());
  const parent = new THREE.Matrix4(),
    child = new THREE.Matrix4(),
    e = new THREE.Euler(),
    q = new THREE.Quaternion(),
    one = new THREE.Vector3(1, 1, 1),
    v3 = new THREE.Vector3(),
    s3 = new THREE.Vector3();

  const front = k.layer("Controller", [-4.6, 1.2, 5.3], [-13, 0, 2], 1.4);
  k.put(
    front,
    slab(6.2, 2, {
      color: C.ink,
      d: 0.7,
      r: 0.32,
      ppu: 90,
      paint: (g) => text(g, "Controller", 34, 122, 62, C.white, 850),
    }),
  );
  const start = k.put(
    front,
    slab(2.2, 1.2, {
      color: C.tomato,
      d: 0.5,
      r: 0.26,
      ppu: 110,
      paint: (g, W, H) => text(g, "Start", W / 2, H / 2 + 19, 56, C.white, 850, "center"),
    }),
    1.75,
    0,
    0.45,
  );
  k.hit(start, () => k.start());
  const monitor = k.layer("Monitor", [0, 5.5, -7], [0, 13, 0], -2);
  k.put(
    monitor,
    slab(13, 4.6, {
      color: C.blue,
      d: 0.5,
      r: 0.36,
      ppu: 80,
      paint: (g, W) => {
        text(g, "Queue, live", 44, 100, 74, C.white, 850);
        text(g, "1M+ arriving at once", W - 44, 96, 50, "#dbe8ff", 650, "right");
        for (let i = 0; i < N; i++)
          box(g, 44 + (i % 25) * 48.8, 150 + Math.floor(i / 25) * 138, 38, 118, 8, "#1c4ec4");
      },
    }),
  );
  const levels = new THREE.InstancedMesh(slabGeo(0.38, 1.18, 0.14, 0.08), plain(C.sun), N);
  levels.frustumCulled = false;
  monitor.add(levels);
  void sign;
  let tiltX = 0,
    tiltY = 0,
    done = 0;
  k.run.total = 5;
  return {
    cam: { at: [0, 2.9, -0.4], az: -0.26, el: 0.34, w: 18.2, h: 12 },
    tall: { at: [0, 2.9, -0.4], az: -0.2, el: 0.38, w: 17, h: 12.6 },
    update(dt, t, live, p) {
      const r = k.run.t;
      if (live) k.step(k.at(r, [0.1, 0.5, 1.4, 3, 3.6]));
      tiltY = damp(tiltY, live ? p.x * 0.55 : 0, 5, dt);
      tiltX = damp(tiltX, live ? -p.y * 0.3 : 0, 5, dt);
      done = 0;
      for (let i = 0; i < N; i++) {
        const c = i % COLS,
          row = Math.floor(i / COLS),
          rise = hop(r, 0.35, 1.2) * 1.5 + (k.reduced ? 0 : 0.1 * Math.sin(t * 1.6 + 0.0 * c)),
          go = ease(r, 0.3, 1.1) * Math.PI * 2;
        v3.set((c - (COLS - 1) / 2) * dx, 1.15 + rise, (row - 2) * dz);
        q.setFromEuler(e.set(tiltX - 0.12, tiltY + go, 0, "YXZ"));
        parent.compose(v3, q, one);
        windows.setMatrixAt(i, parent);
        const f = clamp(ease(r, 1.3, 3.6 + ((i * 7) % 11) * 0.05));
        if (f >= 1) done++;
        child
          .compose(v3.set(-0.63 * (1 - f), -0.24, 0.13), q.identity(), s3.set(Math.max(0.001, f), 1, 1))
          .premultiply(parent);
        fills.setMatrixAt(i, child);
        const ok = Math.max(0.001, pop(r, 3.7 + row * 0.05, 4.2 + row * 0.05));
        child.compose(v3.set(0.5, 0.32, 0.16), q, s3.setScalar(ok)).premultiply(parent);
        seats.setMatrixAt(i, child);
        child.compose(
          v3.set(
            -6.5 + 0.63 + (i % 25) * 0.488,
            2.3 - 1.5 - 1.18 / 2 - Math.floor(i / 25) * 1.38 - 0.59 * (1 - f),
            0.28,
          ),
          q,
          s3.set(1, Math.max(0.001, f), 1),
        );
        levels.setMatrixAt(i, child);
      }
      for (const m of [windows, fills, seats, levels]) m.instanceMatrix.needsUpdate = true;
    },
    probe: () => [done, tiltY],
  };
};

/** Copy trading: one trade, and its echo on the wallets behind it one block later. */
export const copytrading: Builder = (k) => {
  const { slab, text, box, sign } = k.look;
  k.floor(18, 17, "#5790ff", -1);
  const names = ["Target wallet", "Copier wallet", "Copier wallet", "Copier wallet"],
    share = [1, 0.75, 0.45, 0.6],
    W = 8.4,
    H = 5.2;
  const panels = names.map((s, i) => {
    const lay = k.layer(i ? `Copier wallet ${i}` : s, [0, 0, 0], [i % 2 ? 15 : -15, 0, 0], 0);
    const m = slab(W, H, {
      color: i ? C.white : C.ink,
      d: 0.4,
      r: 0.32,
      ppu: 90,
      paint: (g, w) => {
        text(g, s, 34, 76, 56, i ? C.ink : C.white, 850);
        for (let r = 0; r < 4; r++) box(g, 34, 118 + r * 98, w - 68, 80, 14, i ? "#eef0f8" : "#2f3158");
      },
    });
    k.put(lay, m, 0, H / 2 + 0.25, 0);
    k.hit(m);
    const trade = slab(1, 0.8, { color: C.tomato, d: 0.44, r: 0.16 });
    k.put(lay, trade, 0, H / 2 + 0.25 + H / 2 - 1.58, 0.34);
    const tag = sign(i ? "Copied" : "Swap", { size: 42, color: C.sun, d: 0.3 });
    k.put(lay, tag, 0, H / 2 + 0.25 + H / 2 - 1.58, 0.72);
    if (!i) k.hit(trade, () => k.start());
    return { lay, trade, tag, base: H / 2 };
  });
  const chain = k.layer("Chain", [0, 0.15, 4.6], [0, -5, 0], 0.8);
  const blocks = [0, 1, 2, 3].map((i) => {
    const m = slab(2.3, 1.5, {
      color: i === 2 ? C.sky : i === 3 ? C.sun : C.white,
      d: 1.3,
      r: 0.18,
      ppu: 100,
      paint: (g, w) =>
        text(
          g,
          i === 2 ? "Trade" : i === 3 ? "Next block" : "Block",
          w / 2,
          92,
          46,
          C.ink,
          800,
          "center",
          w - 24,
        ),
    });
    k.put(chain, m, -3.9 + i * 2.9, 0.75, 0);
    if (i) k.put(chain, slab(0.66, 0.24, { color: C.ink, d: 0.24, r: 0.08 }), -3.9 + i * 2.9 - 1.45, 0.75, 0);
    k.hit(m);
    return m;
  });
  k.run.total = 4.6;
  const seen = names.map(() => 0);
  return {
    cam: { at: [0, 4.4, -0.5], az: 0.46, el: 0.18, w: 15.8, h: 13 },
    tall: { at: [0.3, 4.7, -0.5], az: 0.46, el: 0.2, w: 14.6, h: 12.2 },
    arrange() {
      panels.forEach((_, i) => {
        k.layers[i].base.set(0.6, i * 1.5, 1.6 - i * 2.3);
        k.layers[i].spread = -i * 1.2;
      });
    },
    update(_dt, _t, live) {
      const r = k.run.t;
      if (live) k.step(k.at(r, [0.1, 1.2, 1.9, 2.5]));
      panels.forEach((p, i) => {
        const a = i ? 2.5 + i * 0.14 : 0.2,
          v = pop(r, a, a + 0.6),
          w = Math.max(0.001, (W - 0.7) * share[i] * v);
        seen[i] = v;
        p.trade.scale.set(w, Math.max(0.001, Math.min(1, v * 3)), 1);
        p.trade.position.x = -W / 2 + 0.35 + w / 2;
        p.trade.position.z = 0.34 + 0.9 * hop(r, a, a + 0.7);
        p.tag.position.x = -W / 2 + 1.45;
        p.tag.position.z = p.trade.position.z + 0.36;
        p.tag.scale.setScalar(Math.max(0.001, pop(r, a + 0.25, a + 0.7)));
      });
      blocks[2].position.y = 0.75 + 5 * (1 - ease(r, 0.3, 0.9));
      blocks[3].position.y = 0.75 + 6 * (1 - ease(r, 1.9, 2.5));
      blocks[2].scale.setScalar(Math.max(0.001, ease(r, 0.3, 0.5)));
      blocks[3].scale.setScalar(Math.max(0.001, ease(r, 1.9, 2.1)));
    },
    probe: () => seen,
  };
};
