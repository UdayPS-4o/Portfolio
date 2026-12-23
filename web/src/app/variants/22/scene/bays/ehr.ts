import * as THREE from "three";
import { C, Parts, rbox, tick, type XYZ } from "../lib";
import type { MakeBay, Move } from "../types";

/** The shape of the undocumented request, copied tooth by tooth onto the key. */
const PATTERN = [0.9, 1.9, 1.3, 2.3, 0.7, 1.6];
const PITCH = 0.64;
/** What the watched requests turn out to be. */
const MEANINGS = ["Sign-in", "Session", "Patient", "Visit"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const SLOT = { day: 1, row: 1 };

/**
 * A closed box shows only its requests. The robot reads their shape and cuts a key to match. The key opens the box:
 * a patient is added and a visit lands in the calendar, without a screen.
 */
export const ehr: MakeBay = (c) => {
  const g = new THREE.Group(),
    { k } = c,
    box: XYZ = [4.0, 0, 1.7],
    size = 5.2,
    front = box[2] + 1.7;

  /* the closed system */
  k.mesh(
    new Parts()
      .add(rbox(size, 0.4, 3.4, 0.1), C.ink, [0, 0.2, 0])
      .add(rbox(size, size - 0.2, 0.3, 0.1), C.white, [0, size / 2 + 0.2, 1.55])
      .add(rbox(0.3, size - 0.2, 3.4, 0.1), C.white, [-size / 2 + 0.15, size / 2 + 0.2, 0])
      .add(rbox(0.3, size - 0.2, 3.4, 0.1), C.white, [size / 2 - 0.15, size / 2 + 0.2, 0])
      .add(rbox(size, size - 0.2, 0.3, 0.1), "#dfe7ee", [0, size / 2 + 0.2, -1.55])
      .geometry(),
    k.painted,
    box,
    g,
  );
  let open = false;
  const sign = k.board(
    size - 0.3,
    1.55,
    () => {},
    [box[0], 4.42, front + 0.012],
    g,
  );
  const paintSign = () =>
    sign.draw((q, w, h) => {
      q.fillStyle = open ? C.green : C.cobalt;
      q.beginPath();
      q.roundRect(0, 0, w, h, 0.1);
      q.fill();
      k.line(q, "eClinicalWorks", w / 2, 0.56, 0.78, "#fff", { weight: 800 });
      k.line(q, open ? "Open to API calls" : "Closed. No booking API.", w / 2, 1.18, 0.46, "#fff", {
        weight: 600,
      });
    });
  k.board(
    4.3,
    3.0,
    (q, w, h) => {
      q.fillStyle = C.ink;
      q.beginPath();
      q.roundRect(0, 0, w, h, 0.14);
      q.fill();
      PATTERN.forEach((v, i) => {
        q.fillStyle = "#5b7196";
        q.fillRect(0.32 + i * PITCH, h - 0.3 - v, 0.46, v);
      });
    },
    [box[0], 2.05, front + 0.01],
    g,
  );
  const lid = new THREE.Group();
  k.mesh(rbox(size + 0.24, 0.36, 3.7, 0.12), C.coral, [0, 0.18, 1.8], lid);
  lid.position.set(box[0], size + 0.2, box[2] - 1.8);
  g.add(lid);
  c.pick(lid, "lid");

  /* the calendar inside it */
  let booked = false;
  const CW = 4.7,
    CH = 3.5,
    cell = { w: 0.86, h: 0.72 },
    at = (day: number, row: number) => [0.2 + day * 0.87, 1.06 + row * 0.78] as const,
    calendar = new THREE.Group();
  k.mesh(rbox(CW, CH, 0.2, 0.08), C.white, [0, 0, 0], calendar);
  const month = k.board(CW, CH, () => {}, [0, 0, 0.106], calendar);
  const paintCalendar = () =>
    month.draw((q) => {
      q.fillStyle = C.ink;
      q.fillRect(0, 0, CW, 0.62);
      DAYS.forEach((d, i) => k.line(q, d, at(i, 0)[0] + 0.41, 0.32, 0.42, "#fff", { weight: 700 }));
      DAYS.forEach((_, day) => {
        for (let row = 0; row < 3; row++) {
          const [x, y] = at(day, row);
          q.fillStyle = "#e3eaf1";
          q.fillRect(x, y - 0.24, cell.w - 0.06, cell.h);
        }
      });
      if (!booked) return;
      const [x, y] = at(SLOT.day, SLOT.row);
      q.fillStyle = C.green;
      q.fillRect(x - 0.06, y - 0.3, cell.w * 3 + 0.1, cell.h + 0.12);
      tick(q, x + 0.36, y + 0.12, 0.46, "#fff");
      k.line(q, "Visit", x + 1.6, y + 0.12, 0.6, "#fff", { weight: 800 });
    });
  g.add(calendar);

  /* the board of watched requests */
  let decoded = 0,
    seen = 0;
  const watch: XYZ = [-6.3, 6.9, -3.0];
  k.mesh(
    new Parts()
      .add(rbox(6.3, 4.7, 0.3, 0.1), C.ink, [0, 0, -0.18])
      .add(rbox(0.3, 5, 0.3, 0.05), C.ink, [-2.3, -4.4, -0.2])
      .add(rbox(0.3, 5, 0.3, 0.05), C.ink, [2.3, -4.4, -0.2])
      .geometry(),
    k.painted,
    watch,
    g,
  );
  const list = k.board(6, 4.4, () => {}, [watch[0], watch[1], watch[2] - 0.02], g, 90);
  const paintList = () =>
    list.draw((q) => {
      q.fillStyle = "#fffef9";
      q.fillRect(0, 0, 6, 4.4);
      k.line(q, "Requests watched", 0.3, 0.5, 0.62, C.ink, { align: "left", weight: 800 });
      MEANINGS.forEach((name, row) => {
        const y = 0.98 + row * 0.84,
          known = row < decoded;
        q.fillStyle = known ? "#c8f0d9" : "#e8edf2";
        q.fillRect(0.2, y, 5.6, 0.74);
        for (let i = 0; i < 6; i++) {
          if (row >= seen) break;
          const v = (PATTERN[(i * (row + 1) + row) % 6] / 2.3) * 0.5;
          q.fillStyle = known ? C.green : C.sun;
          q.fillRect(0.4 + i * 0.27, y + 0.62 - v, 0.19, v);
        }
        if (row < seen)
          k.line(q, known ? name : "?", 2.4, y + 0.38, 0.54, C.ink, { align: "left", weight: 800 });
        if (known) tick(q, 5.3, y + 0.38, 0.4, C.green);
      });
    });

  /* the workbench where the key is cut */
  const bench: XYZ = [-3.9, 0, 4.0];
  k.mesh(
    new Parts()
      .add(rbox(5.2, 1.1, 2.4, 0.1), "#ffffff", [bench[0], 0.55, bench[2]])
      .add(rbox(4.6, 0.12, 1.4, 0.04), C.pink, [bench[0], 1.15, bench[2]])
      .geometry(),
    k.painted,
    [0, 0, 0],
    g,
  );
  k.label("API wrapper", 4.4, 0.72, [bench[0], 0.58, bench[2] + 1.21], g, { weight: 800, size: 0.66 });
  const key = new THREE.Group();
  k.mesh(rbox(4.1, 0.4, 0.5, 0.1), C.orange, [0, 0.2, 0], key);
  const teeth = PATTERN.map((_, i) =>
    k.mesh(rbox(0.46, 1, 0.42, 0.06).translate(0, 0.5, 0), C.cobalt, [-1.6 + i * PITCH, 0.38, 0], key),
  );
  g.add(key);
  c.pick(key, "key", true);
  const cut = (i: number, v: number) => (teeth[i].scale.y = Math.max(0.12, v));

  /* the requests themselves: one block per part of the pattern, sliding from the box to the bench */
  const wireZ = 6.4;
  k.mesh(rbox(8.6, 0.14, 0.9, 0.05), C.ink, [2.9, 0.07, wireZ], g);
  k.label("Requests", 3.4, 1.0, [-3.2, 0.02, wireZ], g, { fg: "#fff", size: 0.86, weight: 800 }).mesh.rotation.x =
    -Math.PI / 2;
  const parts = PATTERN.map((v) => k.mesh(rbox(0.5, v * 0.6, 0.5, 0.07).translate(0, v * 0.3, 0), C.sun, [0, 0.14, wireZ], g));
  const waiting = (i: number) => 3.1 + i * 0.72,
    read = (i: number) => -0.95 + i * PITCH;

  /* the patient card the wrapper makes */
  const patient = new THREE.Group();
  k.mesh(rbox(1.9, 1.5, 0.16, 0.06), C.mint, [0, 0, 0], patient);
  k.board(
    1.9,
    1.5,
    (q) => {
      q.fillStyle = C.ink;
      q.beginPath();
      q.arc(0.95, 0.36, 0.2, 0, 7);
      q.fill();
      q.beginPath();
      q.roundRect(0.56, 0.6, 0.78, 0.3, 0.14);
      q.fill();
      k.line(q, "Patient", 0.95, 1.18, 0.46, C.ink, { weight: 800 });
    },
    [0, 0, 0.085],
    patient,
  );
  g.add(patient);

  const home: XYZ = [bench[0], 1.22, bench[2]],
    inside = 3.4,
    risen = 7.0;
  const reset = () => {
    key.position.set(...home);
    teeth.forEach((_, i) => cut(i, 0));
    parts.forEach((p, i) => {
      p.position.x = waiting(i);
      p.scale.setScalar(1);
    });
    lid.rotation.x = 0;
    calendar.position.set(box[0], inside, box[2] + 0.2);
    calendar.visible = patient.visible = open = booked = false;
    decoded = seen = 0;
    paintSign();
    paintCalendar();
    paintList();
  };
  reset();

  const unlock = () => {
    open = true;
    paintSign();
    c.sfx("ok");
    c.thump(0.25);
    c.tween(0.9, (v) => (lid.rotation.x = -1.75 * (1 + 2 * (v - 1) ** 3 + (v - 1) ** 2)), 0.1);
    c.tween(
      0.9,
      (v) => {
        calendar.visible = true;
        calendar.position.y = inside + (risen - inside) * (1 - (1 - v) ** 3);
      },
      0.4,
    );
  };
  /** Carry the key over, turn the box into an API, then use it: a patient, then a visit. */
  const insert = (from: XYZ): Move[] => {
    const slot: XYZ = [
      box[0] - CW / 2 + at(SLOT.day, 0)[0] + 1.3,
      risen + CH / 2 - at(0, SLOT.row)[1] - 0.1,
      box[2] + 0.55,
    ];
    return [
      { p: [from[0], from[1] + 2.9, from[2]], d: 0.5, b: -1.8 },
      { p: [from[0], from[1] + 2.75, from[2]], d: 0.2, g: 1, on: () => c.hold(key, [0, -2.75, 0]), f: 2 },
      { p: [box[0] - 0.4, 3.7, front + 1.6], d: 0.9, b: 0.2, arc: 0.4 },
      {
        p: [box[0], 3.4, front + 0.5],
        d: 0.5,
        on: () => {
          c.hold(null);
          c.move(key, [box[0], 0.52, front + 0.24], 0.25, 0, unlock);
        },
        w: 0.5,
        g: 0,
      },
      {
        p: [bench[0], 4.0, bench[2]],
        d: 0.9,
        f: 3,
        b: -1.6,
        arc: 0.8,
        on: () => {
          patient.position.set(bench[0], 1.98, bench[2]);
          c.pop(patient);
          c.sfx("ok");
        },
        w: 0.5,
      },
      { p: [bench[0], 2.75, bench[2]], d: 0.3, g: 1, on: () => c.hold(patient, [0, -0.77, 0]) },
      { p: [0.6, 3.6, 5.0], d: 0.8, b: 0.2, arc: 0.6 },
      {
        // the calendar is out of reach, so the card is tossed into its slot
        p: [2.0, 5.2, 4.6],
        d: 0.35,
        g: 0,
        f: 4,
        on: () => {
          c.hold(null);
          c.move(patient, slot, 0.5, 0.7);
          c.tween(
            0.3,
            (v) => patient.scale.setScalar(Math.max(0.02, 1 - v)),
            0.5,
            () => {
              patient.visible = false;
              booked = true;
              paintCalendar();
              c.thump(0.15);
              c.sfx("ok");
            },
          );
        },
        w: 0.5,
      },
      { p: [-0.6, 5.6, 4.8], d: 0.7, r: [-0.3, 0.6, 0], b: -1.4, w: 1.4 },
    ];
  };
  const make = (): Move[] => {
    reset();
    parts.forEach((p, i) =>
      c.tween(
        0.9,
        (v) => {
          const e = v * v * (3 - 2 * v);
          p.position.x = waiting(i) + (read(i) - waiting(i)) * e;
        },
        0.2 + i * 0.13,
      ),
    );
    MEANINGS.forEach((_, i) =>
      c.tween(
        0.01,
        () => {
          if (seen > i) return;
          seen = i + 1;
          paintList();
        },
        0.4 + i * 0.25,
      ),
    );
    return [
      { p: [-1.6, 3.6, 5.4], d: 0.7, b: -1.2, w: 1.1, r: [0.2, 0, 0], f: 0 },
      ...PATTERN.map((v, i): Move => ({
        p: [bench[0] - 1.6 + i * PITCH, 2.2 + v + 0.25, bench[2] + 0.1],
        d: i ? 0.3 : 0.6,
        w: 0.1,
        b: -1.8,
        g: 1,
        f: 1,
        on: () => {
          c.tween(0.25, (u) => {
            cut(i, v * u);
            parts[i].scale.setScalar(Math.max(0.01, 1 - u)); // read, and turned into a tooth
          });
          c.sound.tone(300 + v * 160, { dur: 0.12, gain: 0.15, type: "square" });
          const known = Math.min(4, Math.floor(((i + 1) * 4) / 6));
          if (known === decoded) return;
          decoded = known;
          paintList();
        },
      })),
      ...insert(home),
    ];
  };
  return {
    g,
    view: { at: [-0.2, 4.3, 2.4], az: 0.1, el: 0.13, w: 17.6, h: 11 },
    phone: { w: 17.2 },
    rest: [-0.9, 5.4, 4.4],
    base: -1.4,
    loop: 8,
    play: make,
    tap: make,
    // a finished key to hold, and the box closed again
    grab() {
      reset();
      seen = decoded = 4;
      paintList();
      PATTERN.forEach((v, i) => {
        cut(i, v);
        parts[i].scale.setScalar(0.01);
      });
    },
    drop: (_id, at) => insert([at.x, at.y, at.z]),
    reset,
  };
};
