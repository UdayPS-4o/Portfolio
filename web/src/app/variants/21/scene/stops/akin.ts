import * as THREE from "three";
import { role } from "../../../_shared/content";
import { ITEM } from "../crowd";
import { C, place, type Build } from "../kit";
import { formation, paint } from "../shapes";

const COUNT = 6000,
  EACH = COUNT / 4,
  GUESTS = 12,
  LOOP = 5.2;
/** Six thousand registrations inside a phone as big as a square: four cities, and tickets going up in one of them. */
export const akin: Build = (kit, root) => {
  const W = 46,
    H = 64,
    top = 1.5,
    az = -0.2,
    cities = role("akin").cities!;
  root.add(kit.slab(kit.rrect(W + 3.4, H + 3.4, 8), top, C.ink, 0.45));
  const add = (o: THREE.Mesh, y: number) => {
    o.position.y = y;
    root.add(o);
  };
  add(kit.flat(kit.rrect(W, H, 6.4), "#eaf0ff"), top + 0.02);
  add(kit.flat(kit.rrect(12, 2.2, 1.1, 0, H / 2 - 2.4), C.ink), top + 0.04);
  const fields = ["#ffd9cf", "#fff0bd", "#cdeedd", "#cfd9ff"],
    shirts = [
      [C.coral, C.tomato, "#ff9a7d"],
      ["#f5a800", C.butter, "#ffdf80"],
      [C.leaf, "#0f7f46", "#59c98d"],
      [C.cobalt, "#5b7cff", C.navy],
    ];
  const centre = [
      [-11, -11.6],
      [11, -11.6],
      [-11, 12.6],
      [11, 12.6],
    ],
    CW = 20.6,
    CH = 22.8,
    table = 3;
  const crowd = formation(COUNT),
    dist = new Float32Array(COUNT);
  centre.forEach(([cx, cz], i) => {
    add(kit.flat(kit.rrect(CW, CH, 2.6, cx, -cz), fields[i]), top + 0.04);
    // an invite-only event: a set table with twelve guests, and everyone else in rings around it
    const top0 = kit.slab(kit.disc(table), 1.1, C.white, 0.2);
    root.add(place(top0, cx, top, cz));
    const people = Array.from({ length: GUESTS }, (_, q) => {
      const a = (q / GUESTS) * Math.PI * 2;
      return { x: Math.cos(a) * (table + 1.3), z: Math.sin(a) * (table + 1.3), ring: -1 };
    }).concat(rings(EACH - GUESTS, CW - 0.9, CH - 0.9, table + 3.2));
    people.forEach((p, q) => {
      const k = q * 4 + i;
      crowd.s[k] = p.ring < 0 ? 2.5 : 1;
      crowd.x[k] = cx + p.x;
      crowd.z[k] = cz + p.z;
      crowd.y[k] = top;
      crowd.r[k] = Math.atan2(-p.x, -p.z);
      dist[k] = Math.hypot(p.x, p.z);
      paint(crowd, k, p.ring < 0 ? (q % 2 ? C.ink : C.white) : shirts[i][p.ring % 3]);
    });
    root.add(place(kit.sign(cities[i], { size: 2.5, post: 3.4, bg: C.ink, fg: C.white }), cx, top, cz, az));
  });
  const tabs = ["Find", "Book", "Ticket"].map((t, i) => {
    const m = kit.word(t, 2.5, C.navy);
    m.position.set((i - 1) * 14, top + 0.09, H / 2 - 4);
    root.add(m);
    return m;
  });
  const title = kit.word("Events", 3, C.navy);
  title.position.set(0, top + 0.09, -H / 2 + 6);
  root.add(title);

  /* the push notification */
  let city = 0,
    from = 0,
    time = 0,
    painted = -1;
  const art = kit.canvas(720, 220, () => {});
  const drawNote = () =>
    art.redraw((g) => {
      g.fillStyle = C.butter;
      g.fillRect(0, 0, 720, 220);
      g.fillStyle = C.ink;
      g.beginPath();
      g.roundRect(28, 40, 130, 140, 18);
      g.fill();
      kit.type(g, 66);
      g.fillStyle = C.butter;
      g.fillText("1×", 93, 114);
      g.textAlign = "left";
      g.fillStyle = C.ink;
      kit.type(g, 74);
      g.textAlign = "left";
      g.fillText("Your ticket", 196, 80);
      kit.type(g, 52, 600);
      g.textAlign = "left";
      g.fillText(`${cities[city]}, invite only`, 196, 154);
    });
  const note = kit.panel(27, 8.4, 0.9, C.butter, art.t, 0.3);
  note.rotation.set(-0.5, az, 0);
  root.add(note);
  const start = (i: number) => {
    city = i;
    from = time;
  };
  return {
    crowd,
    cam: { at: [0, 1, 1.5], az, el: 0.95, w: 62, h: 69 },
    rogue: { reach: 36, z: H / 2 + 5 },
    update({ t }) {
      time = t;
      if (t - from > LOOP) start((city + 1) % 4);
      if (painted !== city) {
        painted = city;
        drawNote();
      }
      const a = t - from,
        reach = Math.max(0, a - 0.5) * 7,
        gone = Math.max(0, a - 3.9) * 14;
      for (let k = 0; k < COUNT; k++) {
        const up = (k & 3) === city && dist[k] < reach && dist[k] > gone;
        crowd.arm[k] = up ? 1 : 0;
        crowd.item[k] = up && k % 3 ? ITEM.ticket : 0;
        crowd.y[k] = top + (up ? Math.abs(Math.sin(t * 5 + k)) * 0.16 : 0);
      }
      const inn = Math.min(1, Math.max(0, (a - 1.1) * 2.6)) * Math.min(1, Math.max(0, (LOOP - a) * 4)),
        s = inn * (1 + Math.sin(Math.min(1, inn) * Math.PI) * 0.12);
      note.scale.setScalar(Math.max(0.001, s));
      note.visible = s > 0.01;
      note.position.set(0, top + 2 + s * 1.5, -H / 2 + 3);
      tabs.forEach((m, i) => m.scale.setScalar(Math.min(2, Math.floor(a / 0.9)) === i ? 1.25 : 1));
    },
    act() {
      start((city + 1) % 4);
      return `Booked: an event in ${cities[city]}. Tickets up.`;
    },
    who: (k) => `One of 6,000+ registrations. This one is in ${cities[k & 3]}.`,
  };
};

/** Rings around a table, cut off at the edge of the card. They get closer to each other until everyone fits. */
function rings(count: number, w: number, h: number, from: number) {
  let out: { x: number; z: number; ring: number }[] = [];
  for (let gap = 0.6; out.length < count; gap *= 0.98) {
    out = [];
    for (let ring = 0, d = from; d < Math.hypot(w, h) / 2; d += gap * 1.7, ring++) {
      const n = Math.floor((Math.PI * 2 * d) / (gap * 0.8));
      for (let q = 0; q < n; q++) {
        const a = (q / n) * Math.PI * 2,
          x = Math.cos(a) * d,
          z = Math.sin(a) * d;
        if (Math.abs(x) < w / 2 && Math.abs(z) < h / 2) out.push({ x, z, ring });
      }
    }
  }
  return out.slice(0, count);
}
