import * as THREE from "three";
import { role } from "../../../_shared/content";
import { C, Parts, bubbleShape, drum, rbox, slab, tick, type XYZ } from "../lib";
import type { MakeBay, Move } from "../types";
import { worldMap } from "./worldmap";

/* =================================================================== akin == */
/** Builds an event: a city goes on the plate, guests arrive, the ticket goes into the phone. */
export const akin: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c,
    cities = role("akin").cities!;
  // the phone, big enough to walk into
  const phone = new THREE.Group();
  k.mesh(
    new Parts()
      .add(rbox(3.5, 6.7, 0.42, 0.2), C.ink, [0, 3.75, 0])
      .add(rbox(3.6, 0.7, 1.8, 0.12), C.cobalt, [0, 0.35, 0.1])
      .geometry(),
    k.painted,
    [0, 0, 0],
    phone,
  );
  const state = { city: 0, step: 0 };
  const PW = 3.16,
    PH = 6.3;
  const paint = (q: CanvasRenderingContext2D) => {
    const { city, step } = state;
    q.fillStyle = "#fffaf0";
    q.beginPath();
    q.roundRect(0, 0, PW, PH, 0.22);
    q.fill();
    k.line(q, "Akin", PW / 2, 0.55, 0.62, C.ink, { weight: 800 });
    if (step === 0) {
      k.line(q, "Sign in", PW / 2, 1.5, 0.44, C.ink);
      for (let i = 0; i < 4; i++) {
        q.fillStyle = "#ffe0d5";
        q.fillRect(0.36 + i * 0.64, 2.0, 0.54, 0.74);
        k.line(q, "•", 0.63 + i * 0.64, 2.33, 0.6, C.orange);
      }
      q.fillStyle = C.orange;
      q.fillRect(0.36, 3.2, PW - 0.72, 0.7);
      k.line(q, "Verify code", PW / 2, 3.55, 0.4, C.ink);
      return;
    }
    // the map of members
    q.fillStyle = "#c9eadb";
    q.fillRect(0.2, 1.0, PW - 0.4, 2.0);
    q.strokeStyle = "#fff";
    q.lineWidth = 0.12;
    q.beginPath();
    q.moveTo(0.2, 2.3);
    q.lineTo(1.5, 1.7);
    q.lineTo(PW - 0.2, 2.2);
    q.moveTo(1.1, 1);
    q.lineTo(1.8, 3);
    q.stroke();
    for (const [x, y, a] of [
      [0.7, 1.5, C.cobalt],
      [1.6, 2.4, C.orange],
      [2.4, 1.6, C.sun],
      [2.3, 2.7, C.coral],
    ] as const) {
      q.fillStyle = a;
      q.beginPath();
      q.arc(x, y, 0.17, 0, 7);
      q.fill();
    }
    if (step >= 2) {
      q.fillStyle = step >= 3 ? C.coral : C.sun;
      q.fillRect(0.2, 3.2, PW - 0.4, 1.35);
      k.line(q, step >= 3 ? "Your ticket" : "Booking", PW / 2, 3.55, 0.38, C.ink, { weight: 600 });
      k.line(q, cities[city], PW / 2, 4.08, 0.62, C.ink, { weight: 800, max: PW - 0.7 });
    }
    if (step >= 4) {
      q.fillStyle = C.green;
      q.fillRect(0.2, 4.75, PW - 0.4, 0.62);
      k.line(q, step >= 5 ? "Updated over the air" : "You are in", PW / 2, 5.06, 0.36, "#fff");
    }
  };
  const screen = k.board(PW, PH, paint, [0, 3.75, 0.216], phone);
  phone.position.set(5.3, 0, 2.2);
  phone.rotation.y = -0.3;
  g.add(phone);
  c.pick(phone, "phone");
  const set = (step: number) => {
    state.step = step;
    screen.draw(paint);
  };
  const atlas = worldMap(k, () => cities[state.city]),
    wall = k.board(12.6, 5.4, atlas, [-4.7, 7.1, -6.4], g, 70);

  // the four cities as small models
  const models: Parts[] = [
    new Parts()
      .add(rbox(0.38, 1.5, 0.5, 0.03), "#e9a15b", [-0.4, 0.75, 0])
      .add(rbox(0.38, 1.5, 0.5, 0.03), "#e9a15b", [0.4, 0.75, 0])
      .add(rbox(1.3, 0.36, 0.6, 0.03), "#d98842", [0, 1.6, 0])
      .add(rbox(0.8, 0.24, 0.45, 0.03), "#e9a15b", [0, 1.88, 0]),
    new Parts()
      .add(rbox(0.14, 2.0, 0.14, 0.03), C.white, [0, 1.0, 0])
      .add(rbox(1.5, 0.14, 0.42, 0.03), C.cobalt, [0, 0.5, 0])
      .add(new THREE.BoxGeometry(0.04, 1.6, 0.04), C.white, [-0.36, 1.2, 0], [0, 0, -0.5])
      .add(new THREE.BoxGeometry(0.04, 1.6, 0.04), C.white, [0.36, 1.2, 0], [0, 0, 0.5])
      .add(new THREE.BoxGeometry(0.04, 1.1, 0.04), C.white, [-0.2, 1.0, 0], [0, 0, -0.42])
      .add(new THREE.BoxGeometry(0.04, 1.1, 0.04), C.white, [0.2, 1.0, 0], [0, 0, 0.42]),
    new Parts()
      .add(rbox(0.95, 0.9, 0.7, 0.03), "#5f8df0", [0, 0.45, 0])
      .add(rbox(0.68, 0.7, 0.52, 0.03), "#7aa3f7", [0, 1.2, 0])
      .add(rbox(0.4, 0.45, 0.32, 0.03), "#5f8df0", [0, 1.7, 0])
      .add(rbox(0.07, 0.6, 0.07, 0.02), C.ink, [0, 2.1, 0]),
    new Parts()
      .add(drum(0.44, 0.6, 0.04, 20), "#46b98c", [0, 0.3, 0])
      .add(drum(0.32, 0.65, 0.04, 20), "#5fd0a3", [0, 0.9, 0])
      .add(drum(0.2, 0.6, 0.04, 16), "#46b98c", [0, 1.5, 0])
      .add(drum(0.08, 0.75, 0.02, 12), "#5fd0a3", [0, 2.1, 0]),
  ];
  const home = (i: number): XYZ => [-7 + i * 1.95, 1.02, 4.7];
  k.mesh(
    new Parts().add(rbox(8.2, 0.9, 1.9, 0.1), C.white, [-4.1, 0.45, 4.7]).geometry(),
    k.painted,
    [0, 0, 0],
    g,
  );
  const tiles = models.map((m, i) => {
    const o = new THREE.Group(),
      b = k.mesh(
        m.add(rbox(1.7, 0.26, 1.35, 0.06), C.ink, [0, -0.02, 0]).geometry(),
        k.painted,
        [0, 0, 0],
        o,
      );
    void b;
    k.label(cities[i], 1.8, 0.56, [home(i)[0], 0.5, 5.66], g, { size: 0.5, weight: 800 });
    o.position.set(...home(i));
    g.add(o);
    c.pick(o, "city" + i);
    return o;
  });
  // the event plate with its guests
  const plate: XYZ = [1.2, 0.72, 3.6];
  k.mesh(
    new Parts()
      .add(rbox(3.7, 0.5, 3.0, 0.1), C.coral, [1.2, 0.25, 3.6])
      .add(rbox(2.0, 0.1, 1.6, 0.04), C.white, [1.2, 0.52, 3.6])
      .geometry(),
    k.painted,
    [0, 0, 0],
    g,
  );
  k.label("Event", 2, 0.44, [1.2, 0.25, 5.11], g, { size: 0.42, weight: 800 });
  const guests = [C.cobalt, C.sun, C.mint, C.white].map((col, i) => {
    const o = new THREE.Group();
    k.mesh(
      new Parts()
        .add(new THREE.CapsuleGeometry(0.24, 0.42, 6, 16), col, [0, 0.45, 0])
        .add(new THREE.SphereGeometry(0.2, 18, 14), "#c98a62", [0, 1.06, 0])
        .geometry(),
      k.painted,
      [0, 0, 0],
      o,
    );
    o.position.set(1.2 + [-1.5, -0.95, 0.95, 1.5][i], 0.5, 3.6 + [0.3, 1.0, 1.0, 0.3][i]);
    o.visible = false;
    g.add(o);
    return o;
  });
  // the ticket
  const shape = new THREE.Shape();
  shape.moveTo(-1.15, -0.6);
  shape.lineTo(1.15, -0.6);
  shape.lineTo(1.15, -0.2);
  shape.absarc(1.15, 0, 0.2, -Math.PI / 2, Math.PI / 2, true);
  shape.lineTo(1.15, 0.6);
  shape.lineTo(-1.15, 0.6);
  shape.lineTo(-1.15, 0.2);
  shape.absarc(-1.15, 0, 0.2, Math.PI / 2, -Math.PI / 2, true);
  shape.closePath();
  const ticket = new THREE.Group(),
    paper = k.mesh(slab(shape, 0.14, 0.03), C.orange, [0, 0, 0], ticket),
    tl = k.label("Ticket", 1.7, 0.9, [0, 0, 0.08], paper, { weight: 800, size: 0.66 });
  void tl;
  ticket.visible = false;
  g.add(ticket);
  const note = new THREE.Group();
  k.mesh(slab(bubbleShape(2.5, 0.95), 0.2), C.green, [0, 0, 0], note);
  k.label("You are in", 2.3, 0.8, [0, 0, 0.11], note, { fg: "#fff", weight: 800, size: 0.6 });
  note.position.set(6.4, 7.9, 3.0);
  note.visible = false;
  g.add(note);

  let last = -1;
  const reset = () => {
    tiles.forEach((o, i) => o.position.set(...home(i)));
    if (last >= 0) tiles[last].position.set(...plate);
  };
  const book = (i: number): Move[] => {
    const h = home(i),
      o = tiles[i],
      old = last >= 0 && last !== i ? last : -1;
    guests.forEach((x) => (x.visible = false));
    ticket.visible = note.visible = false;
    if (old >= 0) c.move(tiles[old], home(old), 0.7, 2.2);
    else if (last === i) c.move(o, h, 0.5, 1.6);
    last = i;
    state.city = i;
    wall.draw(atlas);
    set(0);
    c.flow(0);
    const Hx = 2.15;
    return [
      { p: [h[0], 4.8, h[2]], d: 0.8, b: h[0] * 0.5, f: 1, on: () => set(1), w: 0.2 },
      { p: [h[0], h[1] + Hx, h[2]], d: 0.35, g: 1, on: () => c.hold(o, [0, -Hx, 0]) },
      { p: [plate[0], 5.2, plate[2]], d: 0.8, arc: 0.8, b: 0.4, f: 2, on: () => set(2) },
      {
        p: [plate[0], plate[1] + Hx, plate[2]],
        d: 0.35,
        g: 0,
        on: () => {
          c.hold(null);
          c.move(o, plate, 0.12);
          guests.forEach((x, n) => c.pop(x, 0.1 + n * 0.12));
        },
      },
      {
        p: [plate[0], 5.0, 4.4],
        d: 0.5,
        w: 0.35,
        on: () => {
          ticket.position.set(plate[0], 3.7, 5.0);
          ticket.rotation.set(0, 0, 0);
          c.pop(ticket);
          c.sfx("ok");
        },
      },
      { p: [plate[0], 4.35, 5.0], d: 0.3, g: 1, f: 3, on: () => c.hold(ticket, [0, -0.62, 0]), w: 0.2 },
      { p: [4.6, 4.9, 5.2], d: 0.7, b: 2.4, arc: 0.6 },
      {
        p: [5.0, 4.6, 3.6],
        d: 0.4,
        g: 0,
        on: () => {
          c.hold(null);
          c.tween(
            0.25,
            (v) => {
              ticket.scale.setScalar(1 - v * 0.98);
              ticket.position.z -= 0.02;
            },
            0,
            () => (ticket.visible = false),
          );
          set(3);
        },
      },
      {
        p: [3.0, 6.3, 5.0],
        d: 0.5,
        f: 4,
        r: [-0.4, 0.4, 0],
        on: () => {
          set(4);
          c.pop(note);
          c.sfx("ok");
        },
        w: 1.2,
      },
      { d: 0.2, f: 5, r: [-0.4, 0.4, 0], on: () => set(5), w: 0.8 },
    ];
  };
  let n = 0;
  return {
    g,
    view: { at: [0, 3.9, 2.8], az: 0.24, el: 0.2, w: 16.6, h: 10 },
    phone: { at: [-0.3, 3.9, 2.8], w: 17.6 },
    rest: [1.6, 6.0, 4.2],
    base: 0.8,
    loop: 6,
    play: () => book(n++ % 4),
    tap: (id) => (id.startsWith("city") ? book(+id.slice(4)) : book(n++ % 4)),
    reset,
  };
};

/* ================================================================ tradyon == */
/** A question goes through the workflow, data bricks come out of BigQuery and become a chart in the answer. */
export const tradyon: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c,
    cols = [C.cobalt, C.orange, C.mint, C.coral];
  // the answer: a wall-sized speech bubble
  const answer = new THREE.Group();
  k.mesh(slab(bubbleShape(7.2, 6.0, 1, 0.5), 0.5, 0.1), C.white, [0, 0, 0], answer);
  k.mesh(rbox(6.3, 0.2, 1.3, 0.06), C.ink, [0, -2.25, 0.8], answer);
  const caption = k.board(6.4, 1.0, () => {}, [0, 2.15, 0.27], answer);
  const say = (t: string) =>
    caption.draw((q) => k.line(q, t, 0.1, 0.5, 0.78, C.ink, { align: "left", weight: 800, max: 6 }));
  say("Answer");
  k.board(
    6.2,
    3.6,
    (q) => {
      q.fillStyle = "#dfe6ea";
      for (let y = 0; y < 4; y++) q.fillRect(0, 0.3 + y * 0.95, 6.2, 0.045);
    },
    [0, -0.35, 0.265],
    answer,
    60,
  );
  answer.position.set(4.9, 3.75, 2.2);
  g.add(answer);
  // BigQuery: a long bin with four compartments
  const bin: XYZ = [-4.7, 0, 3.9];
  k.mesh(
    new Parts()
      .add(rbox(7.2, 0.3, 2.2, 0.06), C.cobalt, [0, 0.15, 0])
      .add(rbox(7.2, 1.2, 0.2, 0.06), C.cobalt, [0, 0.6, 1.05])
      .add(rbox(7.2, 1.75, 0.2, 0.06), C.cobalt, [0, 0.88, -1.05])
      .add(rbox(0.2, 1.5, 2.2, 0.06), C.cobalt, [-3.55, 0.75, 0])
      .add(rbox(0.2, 1.5, 2.2, 0.06), C.cobalt, [3.55, 0.75, 0])
      .add(rbox(0.12, 1.2, 2.0, 0.04), "#5b82ee", [-1.78, 0.7, 0])
      .add(rbox(0.12, 1.2, 2.0, 0.04), "#5b82ee", [0, 0.7, 0])
      .add(rbox(0.12, 1.2, 2.0, 0.04), "#5b82ee", [1.78, 0.7, 0])
      .geometry(),
    k.painted,
    bin,
    g,
  );
  k.label("BigQuery", 5, 1.0, [bin[0], 0.6, bin[2] + 1.16], g, { fg: "#fff", weight: 800, size: 0.95 });
  // four piles of trade data; the ones being read jump
  const rows = cols.flatMap((col, i) =>
    [0, 1, 2, 3, 4, 5, 6, 7].map((n) => {
      const top = Math.floor(n / 4),
        o = k.mesh(
          rbox(0.74, 0.46, 0.74, 0.05),
          col,
          [
            bin[0] - 2.66 + i * 1.78 + (n % 2 ? 0.4 : -0.4) * (top ? 0.8 : 1),
            1.1 + top * 0.47,
            bin[2] + (n % 4 > 1 ? 0.42 : -0.42) * (top ? 0.8 : 1),
          ],
          g,
        );
      o.rotation.y = (n * 1.3 + i) % 0.5;
      o.userData.y = o.position.y;
      return o;
    }),
  );
  const beam = k.mesh(rbox(0.16, 0.2, 2.5, 0.05), "#ffffff", [bin[0] - 3.3, 2.35, bin[2]], g);
  beam.visible = false;
  /** One pass over the whole bin, every row it meets hops up. */
  const scan = () => {
    beam.visible = true;
    c.sfx("whoosh");
    c.tween(
      1.1,
      (v) => {
        beam.position.x = bin[0] - 3.3 + v * 6.6;
        for (const o of rows) {
          const near = Math.max(0, 1 - Math.abs(o.position.x - beam.position.x) / 0.9);
          o.position.y = o.userData.y + near * 0.7;
        }
      },
      0,
      () => {
        beam.visible = false;
        for (const o of rows) o.position.y = o.userData.y;
      },
    );
  };
  // the question and the three agent steps
  const q = new THREE.Group();
  k.mesh(slab(bubbleShape(2.9, 1.5, -1, 0.3), 0.4, 0.07), C.sun, [0, 0, 0], q);
  k.label("Question", 2.7, 1.1, [0, 0, 0.21], q, { weight: 800, size: 0.86 });
  g.add(q);
  c.pick(q, "question");
  const flowAt: XYZ = [-5.1, 6.7, 0.9];
  const lamps = [0, 1, 2].map((i) => {
    const m = k.mesh(
      rbox(1.7, 0.95, 0.4, 0.1),
      new THREE.MeshStandardMaterial({ color: "#e9eef2", roughness: 0.4 }),
      [flowAt[0] - 2.35 + i * 2.35, 0, 0],
    );
    return m;
  });
  const flow = new THREE.Group();
  flow.position.set(0, flowAt[1], flowAt[2]);
  lamps.forEach((m) => flow.add(m));
  k.mesh(
    new Parts()
      .add(rbox(5.4, 0.14, 0.14, 0.03), C.ink, [flowAt[0], 0, -0.1])
      .add(rbox(0.16, 6.4, 0.16, 0.03), C.ink, [flowAt[0] - 3.4, -3.4, -0.1])
      .add(rbox(1.1, 0.16, 0.16, 0.03), C.ink, [flowAt[0] - 2.9, 0, -0.1])
      .geometry(),
    k.painted,
    [0, 0, 0],
    flow,
  );
  k.label("Dify workflow", 4.6, 0.7, [flowAt[0], 1.05, 0.05], flow, {
    weight: 800,
    size: 0.56,
    bg: C.ink,
    fg: "#fff",
  });
  ["Split", "Query", "Check"].forEach((t, i) => k.label(t, 1.6, 0.6, [0, 0, 0.206], lamps[i], { size: 0.5 }));
  g.add(flow);
  const light = (n: number) =>
    lamps.forEach((m, i) =>
      (m.material as THREE.MeshStandardMaterial).color.set(i < n ? C.orange : "#e9eef2"),
    );

  // the question, split into one piece for each step
  const pieces = lamps.map(() => {
    const o = k.mesh(rbox(0.5, 0.5, 0.3, 0.08), C.sun, [0, 0, 0], g);
    o.visible = false;
    return o;
  });
  const split = () =>
    pieces.forEach((o, i) => {
      const x = q.position.x,
        y = q.position.y,
        z = q.position.z,
        to = flowAt[0] - 2.35 + i * 2.35;
      c.tween(
        0.55,
        (v) => {
          o.visible = v < 1;
          o.position.set(
            x + (to - x) * v,
            y + (flowAt[1] - y) * v + Math.sin(v * Math.PI) * 0.8,
            z + (1.4 - z) * v,
          );
        },
        0.1 + i * 0.22,
        () => {
          light(i + 1);
          c.sfx("ok");
        },
      );
    });

  const bricks = cols.map((col, i) => {
    const o = new THREE.Group();
    const m = k.mesh(rbox(1.05, 1, 0.9, 0.08), col, [0, 0.5, 0], o);
    void m;
    o.visible = false;
    g.add(o);
    return o;
  });
  const slot = (i: number): XYZ => [answer.position.x - 2.25 + i * 1.5, 1.6, 3.05];
  let round = 0;
  const HEIGHTS = [
    [1.5, 2.3, 1.9, 3.2],
    [3.0, 2.2, 1.6, 1.0],
    [1.2, 3.2, 2.4, 1.8],
  ];
  const ready = () => {
    q.position.set(0.2, 1.05, 6.0);
    q.scale.setScalar(1);
  };
  const full = () => {
    const h = HEIGHTS[(round + 2) % 3];
    bricks.forEach((b, i) => {
      b.visible = true;
      b.position.set(...slot(i));
      b.scale.set(1, h[i], 1);
    });
  };
  ready();
  full();
  const ask = (): Move[] => {
    const h = HEIGHTS[round++ % 3];
    ready();
    light(0);
    say("Thinking");
    bricks.forEach((b) => {
      if (b.visible)
        c.tween(
          0.3,
          (v) => (b.scale.y = Math.max(0.02, b.scale.y * (1 - v))),
          0,
          () => (b.visible = false),
        );
    });
    const out: Move[] = [
      { p: [0.2, 2.9, 5.9], d: 0.8, b: 0, f: 0 },
      { p: [0.2, 1.95, 6.0], d: 0.25, g: 1, on: () => c.hold(q) },
      {
        p: [-1.6, 4.9, 5.0],
        d: 0.8,
        b: 0.6,
        f: 1,
        on: split,
        w: 1.1,
      },
      {
        p: [-0.6, 4.6, 5.2],
        d: 0.4,
        g: 0,
        f: 2,
        w: 0.7,
        on: () => {
          scan();
          c.hold(null);
          c.move(q, [0.2, 1.05, 6.0], 0.6);
        },
      },
    ];
    cols.forEach((_, i) => {
      const from: XYZ = [bin[0] - 2.66 + i * 1.78, 1.9, bin[2]],
        to = slot(i),
        b = bricks[i];
      out.push(
        { p: [from[0], 3.6, from[2]], d: 0.5, b: -2.6 + i * 0.6, f: 2 },
        {
          p: [from[0], from[1], from[2]],
          d: 0.2,
          g: 1,
          on: () => {
            b.visible = true;
            b.scale.set(1, 1, 1);
            b.position.set(from[0], from[1] - 1.1, from[2]);
            c.hold(b);
          },
        },
        { p: [to[0], to[1] + 2.6, to[2] + 0.5], d: 0.65, arc: 1.1, b: 2.2, f: 3 },
        {
          p: [to[0], to[1] + 1.1, to[2] + 0.2],
          d: 0.2,
          g: 0,
          on: () => {
            c.hold(null);
            c.move(b, to, 0.1);
            c.tween(
              0.5,
              (v) => (b.scale.y = 1 + (h[i] - 1) * (1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2)),
              0.1,
            );
          },
        },
      );
    });
    out.push({
      p: [3.4, 7.6, 4.4],
      d: 0.5,
      f: 4,
      r: [-0.4, 0.3, 0],
      on: () => {
        say("Answer");
        c.sfx("ok");
      },
      w: 0.8,
    });
    return out;
  };
  return {
    g,
    view: { at: [-0.1, 4.1, 2.6], az: -0.2, el: 0.12, w: 18.2, h: 10.4 },
    phone: { w: 18.4 },
    rest: [0.8, 6.0, 4.4],
    base: 0.7,
    loop: 7,
    play: ask,
    tap: ask,
    reset() {
      ready();
      full();
      say("Answer");
      light(3);
      beam.visible = false;
      for (const o of rows) o.position.y = o.userData.y;
      pieces.forEach((o) => (o.visible = false));
    },
  };
};

/* ================================================================= delivo == */
/** Parcels come in on a belt, the robot hands each to a carrier, the dashboard counts. */
export const delivo: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c,
    r = role("delivo"),
    names = ["Bluedart", "Bombino Exp", "Partners"],
    cols = [C.cobalt, C.coral, C.mint],
    fg = ["#fff", C.ink, C.ink];
  // the belt
  k.mesh(
    new Parts()
      .add(rbox(6.6, 0.7, 2.1, 0.12), C.ink, [-4.5, 1.25, 4.0])
      .add(rbox(6.6, 0.36, 0.16, 0.05), C.orange, [-4.5, 1.42, 5.12])
      .add(rbox(0.4, 1.0, 1.8, 0.06), C.white, [-2.2, 0.5, 4.0])
      .add(rbox(0.4, 1.0, 1.8, 0.06), C.white, [-5.2, 0.5, 4.0])
      // the gate every order comes through
      .add(rbox(2.5, 3.7, 0.3, 0.08), C.cobalt, [-7.5, 1.85, 5.35])
      .add(rbox(2.5, 3.7, 0.3, 0.08), C.cobalt, [-7.5, 1.85, 2.65])
      .add(rbox(2.5, 0.3, 3.0, 0.08), C.cobalt, [-7.5, 3.75, 4.0])
      .add(rbox(0.3, 3.7, 3.0, 0.08), C.ink, [-8.7, 1.85, 4.0])
      .geometry(),
    k.painted,
    [0, 0, 0],
    g,
  );
  k.label("Orders", 2.2, 0.72, [-3.7, 0.55, 5.06], g, { weight: 800, size: 0.6, bg: C.white });
  k.label("REST", 2.3, 0.95, [-7.5, 2.55, 5.51], g, { fg: "#fff", weight: 800, size: 0.95 });
  k.label("API", 2.3, 0.95, [-7.5, 1.65, 5.51], g, { fg: "#fff", weight: 800, size: 0.95 });
  const SLATS = 12;
  const slats = new THREE.InstancedMesh(rbox(0.32, 0.05, 1.9, 0.02), k.mat("#3b4f6e"), SLATS),
    m4 = new THREE.Matrix4();
  slats.frustumCulled = false;
  slats.receiveShadow = true;
  g.add(slats);
  let run = 0;
  const roll = () => {
    for (let i = 0; i < SLATS; i++)
      slats.setMatrixAt(i, m4.makeTranslation(-7.4 + ((i * 0.5 + run) % 6), 1.62, 4.0));
    slats.instanceMatrix.needsUpdate = true;
  };
  roll();
  // carriers: three open vans seen from the back
  const van = (i: number) => {
    const o = new THREE.Group(),
      col = cols[i];
    k.mesh(
      new Parts()
        .add(rbox(2.5, 0.24, 3.2, 0.06), C.ink, [0, 0.72, 0])
        .add(rbox(0.16, 1.9, 3.2, 0.05), col, [-1.2, 1.75, 0])
        .add(rbox(0.16, 1.9, 3.2, 0.05), col, [1.2, 1.75, 0])
        .add(rbox(2.5, 1.9, 0.16, 0.05), col, [0, 1.75, -1.5])
        .add(rbox(2.3, 1.5, 1.4, 0.2), col, [0, 1.4, -2.3])
        .add(drum(0.44, 0.34, 0.08, 24), C.ink, [-1.1, 0.44, 0.9], [0, 0, Math.PI / 2])
        .add(drum(0.44, 0.34, 0.08, 24), C.ink, [1.1, 0.44, 0.9], [0, 0, Math.PI / 2])
        .add(rbox(2.5, 0.62, 0.14, 0.04), C.white, [0, 0.95, 1.6])
        .geometry(),
      k.painted,
      [0, 0, 0],
      o,
    );
    k.label(names[i], 2.4, 0.56, [0, 0.95, 1.68], o, { weight: 800, size: 0.5 });
    o.position.set(1.7 + i * 2.95, 0, 4.4);
    g.add(o);
    c.pick(o, "van" + i);
    return o;
  };
  const vans = [0, 1, 2].map(van);
  void fg;
  // the dashboard on the wall
  const done = [0, 0, 0];
  let stage = 0;
  const paint = (q: CanvasRenderingContext2D) => {
    q.fillStyle = "#fffef9";
    q.fillRect(0, 0, 9.4, 4.2);
    q.fillStyle = C.ink;
    q.fillRect(0, 0, 9.4, 0.95);
    k.line(q, "Delivo dashboard", 0.35, 0.48, 0.66, "#fff", { align: "left", weight: 800 });
    k.line(q, `Sent here: ${done[0] + done[1] + done[2]}`, 9.05, 0.48, 0.52, C.sun, { align: "right" });
    r.metrics.forEach((m, i) => {
      k.line(q, m.value, 0.35 + i * 2.55, 1.62, 0.86, C.ink, { align: "left", weight: 800 });
      k.line(q, m.label, 0.35 + i * 2.55, 2.2, 0.42, "#41526a", { align: "left", weight: 600 });
    });
    names.forEach((n, i) => {
      k.line(q, n, 5.45, 1.35 + i * 0.5, 0.42, C.ink, { align: "left", weight: 600 });
      for (let b = 0; b < Math.min(done[i], 7); b++) {
        q.fillStyle = cols[i];
        q.fillRect(7.5 + b * 0.26, 1.18 + i * 0.5, 0.2, 0.34);
      }
    });
    ["Order", "Carrier", "Compliance", "Track"].forEach((n, i) => {
      const x = 0.35 + i * 2.22;
      q.fillStyle = i < stage ? C.green : "#dde5ea";
      q.fillRect(x, 2.95, 2.1, 0.82);
      k.line(q, n, x + 1.05, 3.36, 0.42, i < stage ? "#fff" : "#41526a", { weight: 700 });
    });
  };
  k.mesh(rbox(9.8, 4.6, 0.3, 0.1), C.ink, [-3.6, 7.5, -3.4], g);
  const dash = k.board(9.4, 4.2, paint, [-3.6, 7.5, -3.24], g, 90);
  // parcels
  const parcel = () => {
    const o = new THREE.Group();
    k.mesh(
      new Parts()
        .add(rbox(1.4, 1.05, 1.25, 0.05), C.card, [0, 0.52, 0])
        .add(new THREE.BoxGeometry(0.3, 1.07, 1.27), "#f0c48b", [0, 0.525, 0])
        .add(new THREE.BoxGeometry(0.46, 0.34, 0.02), C.white, [0.4, 0.55, 0.636])
        .geometry(),
      k.painted,
      [0, 0, 0],
      o,
    );
    g.add(o);
    return o;
  };
  const line: THREE.Group[] = [0, 1, 2, 3].map(parcel);
  line.forEach((p, i) => c.pick(p, "p" + i, true));
  const slot = (i: number): XYZ => [-2.1 - i * 2.2, 1.64, 4.0];
  const settle = () =>
    line.forEach((p, i) => {
      p.visible = true;
      p.scale.setScalar(1);
      p.position.set(...slot(i));
      p.rotation.set(0, 0, 0);
    });
  settle();
  let speed = 0,
    turn = 0;
  const ship = (p: THREE.Group, v: number, from: XYZ): Move[] => {
    const van = vans[v],
      at: XYZ = [van.position.x, 0.86, 4.7];
    stage = 1;
    dash.draw(paint);
    const sent = () => {
      c.hold(null);
      c.move(p, at, 0.14, 0, () => c.thump(0.12));
      c.tween(0.4, (t) => (van.position.y = -Math.sin(t * Math.PI) * 0.12));
      done[v]++;
      stage = 3;
      dash.draw(paint);
      // the belt brings the next one, the van takes this one along
      const i = line.indexOf(p);
      line.splice(i, 1);
      line.push(p);
      c.tween(0.01, () => (speed = 3), 0.3);
      line.slice(0, 3).forEach((o, n) =>
        c.tween(
          0.75,
          (t) => {
            o.position.set(slot(n + 1)[0] + (slot(n)[0] - slot(n + 1)[0]) * t, 1.64, 4.0);
          },
          0.3,
        ),
      );
      c.tween(
        0.7,
        (t) => p.scale.setScalar(Math.max(0.02, 1 - t)),
        0.9,
        () => {
          p.scale.setScalar(1);
          p.position.set(...slot(3));
          speed = 0;
        },
      );
    };
    return [
      { p: [from[0], from[1] + 2.6, from[2]], d: 0.7, b: from[0] * 0.55, f: 0, g: 0 },
      { p: [from[0], from[1] + 1.2, from[2]], d: 0.25, g: 1, on: () => c.hold(p, [0, -1.2, 0]) },
      {
        p: [at[0], 5.0, at[2]],
        d: 0.9,
        arc: 0.9,
        b: at[0] * 0.6,
        f: 1,
        on: () => {
          stage = 2;
          dash.draw(paint);
        },
      },
      { p: [at[0], at[1] + 1.5, at[2]], d: 0.35, g: 0, f: 2, on: sent, w: 0.35 },
      {
        p: [at[0] - 1, 5.8, 4.6],
        d: 0.5,
        f: 3,
        r: [-0.4, 0, 0],
        on: () => {
          stage = 4;
          dash.draw(paint);
          c.sfx("ok");
        },
        w: 0.5,
      },
      { d: 0.1, r: [-0.4, 0, 0], f: 4, w: 0.7 },
    ];
  };
  return {
    g,
    view: { at: [0.4, 4.4, 1.6], az: 0.04, el: 0.25, w: 20.8, h: 11 },
    phone: { w: 19.4 },
    rest: [2.8, 5.8, 4.4],
    base: 2.8,
    loop: 4.5,
    play: () => ship(line[0], turn++ % 3, slot(0)),
    tap(id) {
      if (id.startsWith("van")) return ship(line[0], +id.slice(3), slot(0));
      const p = line.find((o) => o.userData.pick.id === id)!;
      return ship(p, turn++ % 3, p.position.toArray() as XYZ);
    },
    drop(id, at) {
      const p = line.find((o) => o.userData.pick.id === id)!;
      const near = [0, 1, 2].sort(
        (a, b) => Math.abs(vans[a].position.x - at.x) - Math.abs(vans[b].position.x - at.x),
      )[0];
      return ship(p, at.x > 0 ? near : turn++ % 3, [at.x, at.y, at.z]);
    },
    reset() {
      settle();
      speed = 0;
      vans.forEach((v) => (v.position.y = 0));
      stage = 0;
      dash.draw(paint);
    },
    tick(_t, dt) {
      if (!speed) return;
      run += dt * speed;
      roll();
    },
  };
};
export { tick };
