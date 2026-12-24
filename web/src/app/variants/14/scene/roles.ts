/* Experience: each scene runs the steps of ROLE_FLOW in order. */
import * as THREE from "three";
import { role } from "../../_shared/content";
import { clamp, damp, lerp, smooth, span } from "../../_shared/kit";
import { C, rr } from "./kit3d";
import { Flow, Spring, back, type SceneDef, type Stage } from "./stage";

/** A map pin whose point is at the origin. */
const pin = (s: Stage, parent: THREE.Object3D, m: THREE.Material, size = 1) => {
  const { mesh, cyl, ball, group, M } = s.kit,
    g = group(parent);
  mesh(ball(0.36), m, g, 0, 0.95, 0);
  mesh(cyl(0.02, 0.8, 20, 0.29), m, g, 0, 0.42, 0);
  mesh(ball(0.14), M.white, g, 0, 0.98, 0.27);
  g.scale.setScalar(size);
  return g;
};

/** Akin: a phone among four cities. Signing in, finding people, booking an evening, and the ticket that comes out. */
export function akin(s: Stage): SceneDef {
  const { M, mesh, box, cyl, group, sign, picture, write, cap, bubble } = s.kit,
    cities = role("akin").cities!,
    flow = new Flow(6, 1.15);
  const spots: [number, number, THREE.Material][] = [
    [-5.2, 1.7, M.coral],
    [-4, -2.4, M.mint],
    [3.3, -2.6, M.sun],
    [5.1, 1.5, M.violet],
  ];
  // the ground is a map, with roads and parks
  const ground0 = s.deck(15, 8.6, M.white, 0.8, 0.5),
    map = picture(
      14.2,
      7.8,
      (c, W, H) => {
        rr(c, 0, 0, W, H, 0.4, "#ffe2b0");
        for (const [x, y, w, h] of [
          [5.1, 0.3, 2.6, 1.7],
          [0.3, 5.9, 3.2, 1.6],
          [9.6, 5.7, 1.5, 1.8],
        ])
          rr(c, x, y, w, h, 0.4, C.mint);
        c.strokeStyle = C.white;
        c.lineWidth = 0.42;
        c.beginPath();
        for (const y of [2.5, 5.5])
          (c.moveTo(0, y), c.bezierCurveTo(W * 0.3, y + 0.9, W * 0.6, y - 0.9, W, y + 0.3));
        for (const x of [4.6, 8.9]) (c.moveTo(x, 0), c.lineTo(x - 0.5, H));
        c.stroke();
      },
      70,
    );
  map.rotation.x = -Math.PI / 2;
  map.position.y = 0.79;
  ground0.add(map);
  const blocks = spots.map(([x, z, m], i) => {
    const p = s.part(x, 0, z, i + 2),
      g = group(p);
    const ground = mesh(cap(3.3, 3.3, 0.7), m, g);
    const up = (w: number, h: number, d: number, X = 0, Z = 0, mt: THREE.Material = M.white, y = 0.64) =>
      mesh(box(w, h, d, 0.06), mt, g, X, y + h / 2, Z);
    if (i === 0) {
      // Delhi: a great arch
      up(0.62, 2, 0.8, -0.72);
      up(0.62, 2, 0.8, 0.72);
      up(2.2, 0.55, 0.9, 0, 0, M.white, 2.6);
      up(1.5, 0.28, 0.7, 0, 0, M.sun, 3.14);
      up(0.5, 0.35, 0.5, 0, 0, M.plum);
    } else if (i === 1) {
      // Mumbai: the bridge over the sea
      up(3, 0.16, 0.5, 0, 0.2, M.white, 1.15);
      for (const X of [-1.1, 1.1]) up(0.22, 0.6, 0.4, X, 0.2, M.white);
      for (const q of [-1, 1]) {
        const leg = up(0.18, 3, 0.2, q * 0.24, 0.2, M.plum);
        leg.rotation.z = q * 0.17;
      }
      for (let k = 1; k <= 4; k++)
        for (const q of [-1, 1]) {
          const x1 = q * k * 0.33,
            h = 0.55 + k * 0.42,
            w = mesh(cyl(0.022, Math.hypot(x1, h), 6), M.plum, g, x1 / 2, 1.3 + h / 2, 0.2);
          w.rotation.z = Math.atan2(x1, h);
        }
    } else if (i === 2) {
      // New York: a stepped tower and its neighbours
      up(1.15, 1.6, 1.15, 0.1, 0);
      up(0.85, 1.1, 0.85, 0.1, 0, M.white, 2.2);
      up(0.55, 0.7, 0.55, 0.1, 0, M.white, 3.25);
      up(0.08, 0.8, 0.08, 0.1, 0, M.coral, 3.9);
      up(0.6, 1.3, 0.8, -0.95, 0.2, M.plum);
      up(0.6, 0.9, 0.7, 1.05, 0.3, M.coral);
    } else {
      // Dubai: a needle
      for (let k = 0; k < 6; k++)
        mesh(cyl(0.62 - k * 0.1, 0.72, 20, 0.6 - k * 0.1), k % 2 ? M.plum : M.white, g, 0, 1 + k * 0.7, 0);
      mesh(cyl(0.05, 1, 10, 0.01), M.coral, g, 0, 5, 0);
      up(0.6, 1, 0.7, 1.02, 0.2, M.coral);
      up(0.5, 0.7, 0.6, -1, 0.3, M.sun);
    }
    sign(cities[i], g, [0, 0.62, 1.32], { yaw: s.yaw, pitch: -0.3, size: 0.5, bg: M.plum });
    const spr = new Spring(170, 8);
    const mark = pin(s, p, M.coral, 1.25);
    s.touch(ground, () => {
      s.host.click(0.8 + i * 0.1);
      book(i);
    });
    return { g, spr, mark, high: [3.6, 3.8, 5, 5.7][i] };
  });
  // the app
  const body = s.part(0.05, 0.1, 1.5, 1),
    hand = group(body);
  hand.rotation.set(-0.2, s.yaw * 0.7, 0, "YXZ");
  const shell = mesh(box(2.75, 5.2, 0.34, 0.32), M.plum, hand, 0, 2.7, 0);
  mesh(box(2.86, 5.3, 0.2, 0.3), M.coral, hand, 0, 2.7, -0.06);
  const face = picture(2.45, 4.9, () => {}, 170);
  face.position.set(0, 2.7, 0.18);
  hand.add(face);
  let city = 1,
    shown = -9;
  const people: [number, number][] = [
    [0.55, 1.5],
    [1.7, 1.75],
    [1.05, 2.5],
    [1.9, 2.95],
    [0.6, 3.2],
  ];
  const draw = (k: number) =>
    face.redraw((c, W, H) => {
      const mid = W / 2;
      rr(c, 0, 0, W, H, 0.24, C.white);
      rr(c, 0, 0, W, 0.72, 0.24, C.coral);
      write(c, "Akin", mid, 0.4, 0.42, C.plum, { weight: 900 });
      if (k === 0) {
        write(c, "Sign in", mid, 1.4, 0.4, C.plum);
        for (let i = 0; i < 4; i++) {
          rr(c, 0.22 + i * 0.52, 1.95, 0.44, 0.6, 0.1, C.lilac);
          write(c, "*", 0.44 + i * 0.52, 2.36, 0.5, C.plum);
        }
        rr(c, 0.3, 3, W - 0.6, 0.62, 0.2, C.mint);
        write(c, "Continue", mid, 3.32, 0.32, C.plum);
      } else if (k === 1) {
        rr(c, 0.14, 0.9, W - 0.28, H - 1.05, 0.18, "#cfeadd");
        c.strokeStyle = C.white;
        c.lineWidth = 0.13;
        c.beginPath();
        for (const y of [1.6, 2.6, 3.7]) (c.moveTo(0.14, y), c.lineTo(W - 0.14, y + 0.35));
        for (const x of [0.8, 1.6]) (c.moveTo(x, 0.9), c.lineTo(x + 0.3, H - 0.15));
        c.stroke();
        people.forEach(([x, y], i) => {
          c.fillStyle = [C.coral, C.violet, C.sun][i % 3];
          c.beginPath();
          c.arc(x, y, 0.24, 0, 7);
          c.fill();
          c.fillStyle = C.white;
          c.beginPath();
          c.arc(x, y - 0.06, 0.08, 0, 7);
          c.arc(x, y + 0.14, 0.12, Math.PI, 0);
          c.fill();
        });
        rr(c, 0.3, 4.1, W - 0.6, 0.5, 0.16, C.plum);
        write(c, "Members", mid, 4.36, 0.3, C.cream);
      } else if (k === 2) {
        rr(c, 0.2, 0.95, W - 0.4, 1.5, 0.16, C.sun);
        write(c, cities[city], mid, 1.5, 0.46, C.plum, { max: W - 0.7 });
        write(c, "Invite only", mid, 2.05, 0.26, C.plum);
        for (const [y, w] of [
          [2.8, 1.8],
          [3.1, 1.4],
        ])
          rr(c, 0.25, y, w, 0.14, 0.07, C.lilac);
        rr(c, 0.25, 3.75, W - 0.5, 0.68, 0.2, C.coral);
        write(c, "Book", mid, 4.1, 0.38, C.plum);
      } else {
        rr(c, 0.2, 1, W - 0.4, 2.5, 0.16, C.mint);
        write(c, "Ticket", mid, 1.4, 0.38, C.plum);
        write(c, cities[city], mid, 1.85, 0.32, C.plum, { max: W - 0.7 });
        for (let y = 0; y < 4; y++)
          for (let x = 0; x < 4; x++)
            if ((x * 5 + y * 3 + x * y) % 3 !== 1)
              rr(c, 0.78 + x * 0.23, 2.3 + y * 0.23, 0.2, 0.2, 0.03, C.plum);
        rr(c, 0.2, 3.75, W - 0.4, 0.78, 0.18, k >= 5 ? C.violet : C.lilac);
        write(c, k >= 5 ? "Updated" : "See you there", mid, 4.15, 0.28, C.plum, { max: W - 0.6 });
      }
    });
  const ticket = group(s.root);
  mesh(box(1.9, 1, 0.12, 0.1), M.mint, ticket);
  const tl = picture(1.7, 0.85, (c, W, H) => {
    write(c, "Ticket", W * 0.4, H / 2, 0.42, C.plum);
    c.fillStyle = C.plum;
    for (let y = 0; y < 5; y++) c.fillRect(W * 0.8, 0.08 + y * 0.16, 0.04, 0.09);
  });
  tl.position.z = 0.075;
  ticket.add(tl);
  const note = group(s.root);
  mesh(bubble(2.5, 0.9, -1, 0.14), M.sun, note);
  const nl = picture(2.3, 0.8, (c, W, H) => write(c, "Notify", W / 2, H / 2, 0.44, C.plum));
  nl.position.set(0, 0.45, 0.23);
  note.add(nl);
  const book = (i: number) => {
    city = i;
    shown = -9;
    flow.start();
    s.host.whoosh();
  };
  s.touch(shell, () => book((city + 1) % 4));
  const to = new THREE.Vector3(),
    from = new THREE.Vector3();
  return {
    foot: [15.6, 9.4],
    // four blocks of taller keys, one behind each city
    land: (dx, dz) =>
      dz < -4.2 && Math.abs(Math.abs(dx) - 5) < 3
        ? 0.9 + ((Math.round(dx * 1.7) + Math.round(dz)) & 1) * 0.5
        : 0,
    flow,
    run: () => book((city + 1) % 4),
    pick: book,
    frame(dt, t, on, calm) {
      const k = flow.step < 0 ? 5 : flow.step;
      if (k !== shown) {
        shown = k;
        draw(k);
        if (flow.running && k === 3) s.host.chime([523, 784], 0.1);
        if (flow.running && k === 2) blocks[city].spr.hit(8);
      }
      hand.position.y = calm * Math.sin(t * 1.1) * 0.06;
      hand.rotation.z = calm * Math.sin(t * 0.7) * 0.015;
      blocks.forEach((b, i) => {
        const y = Math.max(-0.3, b.spr.tick(dt));
        b.g.position.y = y;
        const mine =
          i === city ? flow.at(1.4 + i * 0.05, 0.6) : flow.at(1 + i * 0.15, 0.5) * (1 - flow.at(2, 0.5));
        b.mark.scale.setScalar(Math.max(0.001, mine * 1.25));
        b.mark.position.y = b.high + y + (1 - mine) * 1.5 + calm * Math.abs(Math.sin(t * 2.4 + i)) * 0.16;
      });
      // the ticket rises from the phone and lands on the city
      const out = flow.at(3, 0.7),
        fly = flow.at(3.7, 1);
      from.set(0.05, 4.4 + out * 1.7, 1.6);
      to.set(spots[city][0], blocks[city].high + 1.75, spots[city][1] + 0.4);
      ticket.position.lerpVectors(from, to, fly);
      ticket.position.y += Math.sin(fly * Math.PI) * 1.2;
      ticket.rotation.set(-0.1, s.yaw + fly * Math.PI * 2, 0.12 * Math.sin(t * 1.3) * calm);
      ticket.visible = out > 0.02 && on > 0.9;
      const n = back(clamp((flow.u - 4) / 0.35)) * (flow.u >= 4 ? 1 : 0);
      note.visible = n > 0.01 && on > 0.9;
      note.scale.setScalar(Math.max(0.001, n));
      note.position.set(1.3, 5.75, 1.9);
      note.rotation.y = s.yaw;
    },
  };
}

/** Tradyon: a question goes through three workflow steps, looks at the trade data, and comes back as a chart. */
export function tradyon(s: Stage): SceneDef {
  const { M, mesh, box, cyl, ball, group, sign, bubble, picture, write } = s.kit,
    flow = new Flow(5, 1.05);
  s.deck(14.4, 6.6, M.mint, 0.8, 0.5);
  // the question
  const ask = s.part(-5.3, 0.9, 0.4, 1),
    asked = group(ask);
  asked.rotation.y = s.yaw;
  const askBody = mesh(bubble(3, 1.9, -1), M.coral, asked);
  const askText = picture(2.7, 1.7, (c, W, H) => write(c, "Question?", W / 2, H / 2, 0.52, C.plum));
  askText.position.set(0, 0.95, 0.34);
  asked.add(askText);
  s.touch(askBody, () => run());
  // the workflow
  const steps = [0, 1, 2].map((i) => {
    const p = s.part(-2.6 + i * 1.45, 0, 2.05, 2 + i * 0.4);
    if (i) mesh(box(0.5, 0.12, 0.2, 0.05), M.plum, p, -0.72, 0.32, 0);
    const c = mesh(s.kit.cap(1.2, 1.2, 0.7), M.violet, p);
    const lamp = mesh(ball(0.2), M.white, p, 0, 0.75, 0);
    return { c, lamp, spr: new Spring(260, 12) };
  });
  sign("Dify workflow", s.part(-1.2, 0.02, 3.05, 3), [0, 0, 0], { yaw: s.yaw, pitch: -0.35, size: 0.42 });
  // the data
  const store = s.part(-1.2, 0, -1.2, 4),
    discs = [0, 1, 2].map((i) => {
      const d = group(store, 0, 0.42 + i * 0.78, 0);
      mesh(cyl(1.25, 0.62, 44), i === 1 ? M.white : M.sun, d);
      mesh(cyl(1.28, 0.1, 44), M.plum, d, 0, -0.34, 0);
      return d;
    });
  sign("BigQuery", store, [0, 2.45, 0.3], { yaw: s.yaw, size: 0.46 });
  // the answer: a wall of a bubble with bars of real caps in front of it
  const wall = s.part(3.75, 0.5, -1.3, 5),
    answer = group(wall);
  mesh(bubble(6.3, 5, 1, 0.3), M.plum, answer, 0, 0, -0.2);
  for (let i = 1; i < 4; i++) mesh(box(5.4, 0.045, 0.05, 0.02), M.violet, answer, 0, 0.5 + i * 1.05, 0.2);
  const said = sign("Answer", answer, [-1.7, 4.1, 0.3], { size: 0.44, bg: M.coral, ink: C.plum });
  const COUNT = 6,
    MAX = 6,
    CH = 0.56,
    capsAt = new THREE.InstancedMesh(s.kit.cap(0.78, 0.78, 0.6), s.kit.mat("#ffffff"), COUNT * MAX),
    col = new THREE.Color(),
    m4 = new THREE.Matrix4();
  capsAt.castShadow = capsAt.receiveShadow = true;
  capsAt.frustumCulled = false;
  const tints = [C.mint, C.violet, C.sun, C.mint, C.violet, C.coral];
  for (let i = 0; i < COUNT * MAX; i++) capsAt.setColorAt(i, col.set(tints[(i / MAX) | 0]));
  answer.add(capsAt);
  const charts = [
    [1, 2, 3, 3, 4, 6],
    [4, 3, 5, 2, 3, 5],
    [2, 5, 3, 6, 4, 3],
  ];
  let chart = 0;
  const high = new Float32Array(COUNT);
  // what travels: one small coral cap
  const spark = mesh(s.kit.cap(0.62, 0.62, 0.42), M.coral, s.root);
  const path = [
    [-5.3, 1.1, 1.2],
    [-2.6, 1, 2.05],
    [-1.15, 1, 2.05],
    [0.3, 1, 2.05],
    [-1.2, 2.75, -1.2],
    [1.7, 2.4, -0.4],
  ].map((p) => new THREE.Vector3(...(p as [number, number, number])));
  const when = [0, 0.9, 1.3, 1.7, 2.4, 3.4];
  let last = -1;
  const run = () => {
    chart = (chart + 1) % charts.length;
    last = -1;
    flow.start();
    s.host.chime([392, 494], 0.08);
  };
  return {
    foot: [15, 7.4],
    // a bar chart of keys along the horizon
    land: (dx, dz) =>
      dz < -3.6
        ? [0.3, 1.5, 0.8, 2.3, 1.2, 3, 2][((Math.floor((dx + 60) / 2) % 7) + 7) % 7] *
          smooth(span(-dz, 3.6, 5.6)) *
          0.8
        : 0,
    flow,
    run,
    frame(dt, t, on, calm) {
      const u = flow.u;
      asked.scale.setScalar(1 + 0.12 * Math.sin(clamp(u * 2) * Math.PI));
      asked.position.y = calm * Math.sin(t * 1.2) * 0.06;
      let i = 0;
      while (i < when.length - 2 && u > when[i + 1]) i++;
      const f = smooth(span(u, when[i], when[i + 1]));
      spark.position.lerpVectors(path[i], path[i + 1], f);
      spark.position.y += Math.sin(f * Math.PI) * 0.9;
      spark.rotation.set(0, f * Math.PI, 0);
      spark.visible = flow.running && u > 0.25 && u < 3.4 && on > 0.9;
      if (flow.running && i !== last) {
        last = i;
        if (i > 0 && i < 4) {
          steps[i - 1].spr.hit(-6);
          s.host.click(0.9 + i * 0.15);
        }
      }
      steps.forEach((x, k) => {
        x.c.position.y = clamp(x.spr.tick(dt), -0.4, 0.3);
        const lit = u > 0.9 + k * 0.4;
        x.lamp.material = lit ? M.coral : M.white;
        x.lamp.position.y = x.c.position.y + 0.76;
      });
      const look = clamp((u - 2.2) / 0.9);
      discs.forEach((d, k) => {
        d.position.y = 0.42 + k * 0.78 + Math.sin(clamp(look * 1.6 - k * 0.25) * Math.PI) * 0.3;
        d.position.x = Math.sin(clamp(look * 1.6 - k * 0.25) * Math.PI) * 0.25 * (k % 2 ? -1 : 1);
      });
      said.scale.setScalar(Math.max(0.001, flow.at(3, 0.5)));
      for (let b = 0; b < COUNT; b++) {
        const old = charts[(chart + 2) % 3][b],
          want =
            flow.running && u < 3.6
              ? old * (1 - flow.at(0, 0.6))
              : charts[chart][b] * back(clamp((u - 3.6 - b * 0.12) / 0.5));
        high[b] = calm ? damp(high[b], want, 14, dt || 1) : want;
        for (let k = 0; k < MAX; k++) {
          const r = clamp(high[b] - k);
          m4.makeScale(r > 0.02 ? 1 : 0, Math.max(0.001, r), r > 0.02 ? 1 : 0);
          m4.setPosition((b - 2.5) * 0.9, 0.12 + k * CH, 1.05);
          capsAt.setMatrixAt(b * MAX + k, m4);
        }
      }
      capsAt.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Delivo: a parcel comes in as an order, gets a carrier, passes compliance, and shows up on the dashboard. */
export function delivo(s: Stage): SceneDef {
  const { M, mesh, box, cyl, group, sign, picture, write, key } = s.kit,
    flow = new Flow(5, 1.15),
    d = role("delivo");
  s.deck(15.4, 9, M.sun, 0.8, 0.5);
  // the belt
  const belt = s.part(-1.7, 0, 0.7, 1);
  mesh(box(9, 0.5, 1.9, 0.22), M.plum, belt, 0, 0.27, 0);
  const slats = Array.from({ length: 16 }, () => mesh(box(0.36, 0.1, 1.6, 0.04), M.deep, belt, 0, 0.53, 0));
  const parcel = (p: THREE.Object3D, w = 1, h = 0.85, m: THREE.Material = M.box) => {
    const g = group(p);
    mesh(box(w, h, w * 0.95, 0.06), m, g, 0, h / 2, 0);
    mesh(box(w * 0.22, h + 0.02, w * 0.96, 0.02), M.tape, g, 0, h / 2, 0);
    return g;
  };
  const start = s.part(-6.4, 0, 0.7, 2),
    order = key("Order", 2.3, 2, M.coral, C.plum, start, [0, 0, 0], 0.85, 0.7),
    push = new Spring(260, 12);
  s.touch(order.body, () => run());
  // compliance: a gate that stamps what passes
  const gate = s.part(0.3, 0, 0.7, 4);
  for (const z of [-1.3, 1.3]) mesh(box(0.5, 2.7, 0.4, 0.12), M.white, gate, 0, 1.35, z);
  mesh(box(0.75, 0.6, 3.1, 0.16), M.coral, gate, 0, 2.75, 0);
  const stamp = mesh(box(0.6, 0.7, 0.8, 0.1), M.mint, gate, 0, 2.2, 0);
  sign("Compliance", gate, [0, 3.05, 0.6], { yaw: s.yaw, size: 0.46 });
  // two carriers wait at the end
  const names = ["Bluedart", "Bombino Exp"];
  const vans = names.map((n, i) => {
    const p = s.part(5.1, 0.02, i ? 2.9 : -1.9, 5 + i),
      v = group(p);
    const cargo = mesh(box(3.1, 1.75, 1.7, 0.2), i ? M.mint : M.violet, v, -0.35, 1.35, 0);
    mesh(box(1.15, 1.25, 1.6, 0.26), M.white, v, 1.62, 1.08, 0);
    mesh(box(0.5, 0.55, 1.35, 0.08), M.plum, v, 1.98, 1.32, 0);
    mesh(box(4.2, 0.2, 1.5, 0.08), M.plum, v, 0.1, 0.5, 0);
    for (const x of [-1.2, 1.5])
      for (const z of [-0.72, 0.72]) {
        const w = mesh(cyl(0.4, 0.3, 24), M.plum, v, x, 0.4, z);
        w.rotation.x = Math.PI / 2;
        const hub = mesh(cyl(0.17, 0.32, 16), M.cream, v, x, 0.4, z);
        hub.rotation.x = Math.PI / 2;
      }
    const face = picture(2.8, 0.9, (c, W, H) => write(c, n, W / 2, H / 2, 0.62, C.plum, { max: W * 0.95 }));
    face.position.set(-0.35, 1.4, 0.87);
    v.add(face);
    const mark = pin(s, v, M.coral, 1.1);
    mark.position.set(0, 2.3, 0);
    s.touch(cargo, () => {
      van = i;
      send();
    });
    return { v, mark, spr: new Spring(180, 8) };
  });
  // the dashboard for the operations staff
  const board = s.part(-4.6, 0, -2.8, 3);
  for (const x of [-2, 2]) mesh(box(0.2, 1.9, 0.2, 0.05), M.steel, board, x, 0.9, 0);
  mesh(box(6, 3.3, 0.26, 0.2), M.plum, board, 0, 3, 0);
  const dash = picture(5.6, 2.95, () => {}, 170);
  dash.position.set(0, 3, 0.15);
  board.add(dash);
  board.rotation.y = s.yaw * 0.6;
  let van = 0,
    shown = -9;
  const row = ["Order", "Carrier", "Compliance", "Track"];
  const draw = (k: number) =>
    dash.redraw((c, W, H) => {
      rr(c, 0, 0, W, H, 0.12, C.white);
      write(c, "Dashboard", 0.2, 0.32, 0.36, C.plum, { align: "left" });
      d.metrics.forEach((m, i) => {
        rr(c, 0.2 + i * 2.65, 0.62, 2.5, 0.98, 0.1, i ? C.mint : C.sun);
        write(c, m.value, 0.36 + i * 2.65, 0.92, 0.54, C.plum, { align: "left", weight: 900 });
        write(c, m.label, 0.36 + i * 2.65, 1.35, 0.34, C.plum, { align: "left" });
      });
      row.forEach((r, i) => {
        const done = k > i || k < 0,
          x = 0.2 + (i % 2) * 2.65,
          y = 1.7 + ((i / 2) | 0) * 0.6;
        rr(c, x, y, 2.5, 0.52, 0.1, done ? C.coral : C.lilac);
        write(c, r, x + 1.25, y + 0.27, 0.36, C.plum, { max: 2.3 });
      });
    });
  draw(-1);
  const box1 = parcel(s.root, 1.15, 0.95),
    seal = mesh(box(0.55, 0.08, 0.55, 0.03), M.mint, box1, 0, 0.98, 0);
  // parcels stacked like a second skyline
  const pile = s.part(1.1, 0.02, -3.1, 6);
  for (const [x, y, z, w] of [
    [-0.9, 0, 0, 1.3],
    [0.5, 0, 0.1, 1.2],
    [1.8, 0, 0, 1.25],
    [-0.4, 1.1, 0, 1.15],
    [1, 1.05, 0, 1.1],
    [0.3, 2.08, 0, 1.05],
  ])
    parcel(pile, w, w * 0.85, y > 1.5 ? M.coral : M.box).position.set(x, y, z);
  const send = () => {
    shown = -9;
    flow.start();
    push.hit(-10);
    s.host.click(0.7);
  };
  const run = () => {
    van = 1 - van;
    send();
  };
  let last = -1;
  return {
    foot: [16.2, 9.8],
    // stacked parcels all around: square blocks of keys at different heights
    land: (dx, dz) =>
      dz < -4 ? 0.5 + 0.75 * ((Math.floor((dx + 60) / 3) * 5 + Math.floor((dz + 60) / 3) * 3) % 4) * 0.7 : 0,
    flow,
    run,
    frame(dt, t, on, calm) {
      const u = flow.u,
        k = flow.step;
      if (k !== shown) {
        shown = k;
        draw(k);
      }
      order.position.y = clamp(push.tick(dt), -0.5, 0.3);
      slats.forEach(
        (b, i) =>
          (b.position.x =
            (((i / 16) * 9 + (flow.running && u < 3 ? t * 2.2 : t * 0.5 * calm)) % 9) - 4.5 + 0.18),
      );
      slats.forEach((b) => (b.visible = Math.abs(b.position.x) < 4.25));
      const v = vans[van],
        ride = smooth(span(u, 0.7, 1.9)),
        pass = smooth(span(u, 1.9, 2.9)),
        load = smooth(span(u, 2.9, 3.5)),
        drive = flow.running ? smooth(span(u, 3.5, 4.6)) : 0;
      const drop = clamp(u / 0.6);
      box1.position.set(
        lerp(-5.1, -2.6, ride) + pass * 5 + load * 1.3,
        0.56 + (1 - drop * drop) * 1.7 + Math.sin(load * Math.PI) * 1.6 + load * 0.5,
        lerp(0.7, van ? 2.9 : -1.9, load),
      );
      box1.rotation.y = load * 1.2;
      box1.scale.setScalar(1 - load * 0.35);
      box1.visible = flow.running && load < 0.99 && on > 0.9;
      seal.visible = u > 2.4;
      stamp.position.y = 2.2 - Math.sin(clamp((u - 2.15) / 0.5) * Math.PI) * 0.75;
      if (flow.running && k !== last) {
        last = k;
        if (k === 1) vans[van].spr.hit(5);
        if (k === 2) s.host.click(0.6);
        if (k === 3) s.host.whoosh();
        if (k === 4) s.host.chime([523, 659, 784], 0.08);
      }
      vans.forEach((x, i) => {
        const y = x.spr.tick(dt);
        x.v.position.y =
          Math.max(0, y) + (x === v && drive > 0 && drive < 1 ? Math.abs(Math.sin(t * 20)) * 0.04 : 0);
        x.v.position.x =
          x === v ? (drive < 0.6 ? smooth(drive / 0.6) * 9 : lerp(-0.1, 0, smooth((drive - 0.6) / 0.4))) : 0;
        x.v.visible = !(x === v && drive > 0.52 && drive < 0.62);
        x.mark.scale.setScalar(Math.max(0.001, i === van ? 1.1 * flow.at(0.9, 0.4) : 0));
        x.mark.position.y = 2.3 + calm * Math.abs(Math.sin(t * 2.4)) * 0.15;
      });
    },
  };
}
