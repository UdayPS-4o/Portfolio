import * as THREE from "three";
import { role } from "../../../_shared/content";
import { clamp, smooth, span } from "../../../_shared/kit";
import { ROLE_FLOW } from "../../../_shared/story";
import { C, Cycle, Spring, V, back } from "../lib";
import { lightTags, type Ctx, type Pick, type Station } from "./types";

const { PI } = Math;
const UP = V(0, 1, 0);
const CARRIERS = ["Bluedart", "Bombino Exp", "Partners"];

/** A parcel comes in, rides the belt, gets a carrier, passes compliance, and every metre of the way shows on the board. */
export function delivo({ kit, sfx, burst, step, calm }: Ctx): Station {
  const { mats, add, box, cyl, ball, mesh } = kit,
    g = new THREE.Group(),
    flow = ROLE_FLOW.delivo,
    total = role("delivo").metrics[1];
  const tags = flow.map((f, k) => kit.tag(f.name, { h: 0.95, w: [2.2, 2.6, 3.7, 2.1, 3.5][k] }));

  /* the way in and the belt */
  const BY = 2.5;
  add(box(3, 5, 3.2, mats.cobalt, 0.16), g, -8.6, 2.5, 1.6);
  add(box(3.5, 0.45, 3.7, mats.birch, 0.1), g, -8.6, 5.2, 1.6);
  add(box(0.2, 1.9, 2, mats.steel, 0.04), g, -7.12, BY + 1, 1.6);
  add(tags[0].g, g, -8.5, 3.4, 3.35);
  add(box(5.4, 0.4, 2.2, mats.rubber, 0.18), g, -4.6, BY - 0.2, 1.6);
  for (const z of [0.4, 2.8]) add(box(5.6, 0.7, 0.2, mats.sun, 0.06), g, -4.6, BY - 0.25, z);
  for (const x of [-6.6, -2.6])
    for (const z of [0.6, 2.6]) add(box(0.4, BY - 0.5, 0.4, mats.birch, 0.05), g, x, (BY - 0.5) / 2, z);
  const face = kit.canvas(256, 256, (c) => {
    c.fillStyle = "#cf9f63";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#f2dcae";
    c.fillRect(104, 0, 48, 256);
    c.fillStyle = "#fff8ea";
    c.fillRect(20, 134, 96, 84);
    c.fillStyle = "#23262b";
    for (let k = 0; k < 14; k++) c.fillRect(28 + k * 5.8, 144, k % 3 ? 2 : 4, 40);
    c.fillRect(28, 194, 60, 7);
  });
  const card = new THREE.MeshStandardMaterial({ map: face, roughness: 0.85 }),
    parcel = box(1.35, 1.2, 1.35, card, 0.06);
  g.add(parcel);
  const queue = [0, 1].map((k) =>
    add(box(1.1, 0.95 + k * 0.2, 1.1, card, 0.06), g, -6.2 + k * 1.6, BY + 0.5, 1.6),
  );

  /* three carriers */
  const paints = [mats.cobalt, mats.tomato, mats.green],
    inks = [C.cobalt, C.tomato, "#2f8565"];
  const trucks = CARRIERS.map((name, k) => {
    const o = new THREE.Group();
    g.add(o);
    add(box(3.9, 0.3, 1.9, mats.steel, 0.06), o, 0, 0.75, 0);
    add(box(1.15, 1.65, 1.85, paints[k], 0.22), o, 1.45, 1.6, 0);
    add(box(0.1, 0.7, 1.45, kit.paint("#bfe0f5", 0.15), 0.03), o, 2.02, 1.95, 0);
    // an open box: floor, back and two sides, so the parcel can be seen
    add(box(2.6, 1.05, 0.14, paints[k], 0.05), o, -0.55, 1.4, 0.9);
    add(box(2.6, 1.05, 0.14, paints[k], 0.05), o, -0.55, 1.4, -0.9);
    add(box(0.14, 1.05, 1.9, paints[k], 0.05), o, -1.85, 1.4, 0);
    for (const s of [1, -1]) {
      const l = kit.label(name, 2.4, 0.72, {
        bg: inks[k],
        fg: "#fff8ea",
        font: `800 1px ${kit.text}`,
        px: 66,
      });
      l.rotation.y = s > 0 ? 0 : PI;
      add(l, o, -0.55, 1.42, s * 0.98);
    }
    const wheels = [-1.2, 1.25].flatMap((x) =>
      [-0.9, 0.9].map((z) => {
        const w = cyl(0.48, 0.48, 0.34, mats.rubber, 24);
        w.rotation.x = PI / 2;
        add(w, o, x, 0.48, z);
        const hub = cyl(0.22, 0.22, 0.36, mats.sun, 16);
        hub.rotation.x = PI / 2;
        add(hub, o, x, 0.48, z);
        return w;
      }),
    );
    return { o, wheels };
  });

  /* the road: out through compliance, round the back, past the board */
  const road = new THREE.CatmullRomCurve3(
    [
      V(-0.4, 0, 1.6),
      V(4, 0, 1.6),
      V(7.6, 0, 1.2),
      V(9.3, 0, -1.4),
      V(7.2, 0, -3.9),
      V(3, 0, -4.4),
      V(-3, 0, -4.4),
      V(-8, 0, -4.4),
      V(-13, 0, -4.4),
    ],
    false,
    "catmullrom",
    0.5,
  );
  {
    const pos: number[] = [],
      idx: number[] = [],
      p = V(),
      t = V();
    for (let k = 0; k <= 90; k++) {
      road.getPointAt(k / 90, p);
      road.getTangentAt(k / 90, t);
      for (const s of [-1.35, 1.35]) pos.push(p.x - t.z * s, 0.03, p.z + t.x * s);
      if (k) idx.push(k * 2 - 2, k * 2 - 1, k * 2, k * 2, k * 2 - 1, k * 2 + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const r = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: "#4b5563", roughness: 0.9, side: THREE.DoubleSide }),
    );
    r.receiveShadow = true;
    g.add(r);
    const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.03, 0.14), mats.cream, 24),
      m = new THREE.Matrix4(),
      q = new THREE.Quaternion();
    for (let k = 0; k < 24; k++) {
      road.getPointAt((k + 0.5) / 24, p);
      road.getTangentAt((k + 0.5) / 24, t);
      q.setFromAxisAngle(V(0, 1, 0), Math.atan2(-t.z, t.x));
      dash.setMatrixAt(k, m.compose(p.setY(0.05), q, V(1, 1, 1)));
    }
    g.add(dash);
  }

  /* compliance: a gate with a barrier */
  for (const z of [-0.2, 3.4]) add(box(0.6, 4.6, 0.6, mats.tomato, 0.08), g, 4.1, 2.3, z);
  add(box(0.9, 0.9, 4.6, mats.cream, 0.1), g, 4.1, 4.9, 1.6);
  tags[2].g.rotation.y = 0;
  add(tags[2].g, g, 4.1, 5.35, 2.4);
  const bar = new THREE.Group();
  add(bar, g, 4.1, 1.7, 3.1);
  for (let k = 0; k < 5; k++)
    add(box(0.16, 0.24, 0.66, k % 2 ? mats.cream : mats.tomato, 0.03), bar, 0, 0, -0.35 - k * 0.6);

  /* pins that come up as the lorry passes */
  const pins = [0.42, 0.53, 0.64, 0.75].map((u, k) => {
    const o = new THREE.Group(),
      p = road.getPointAt(u);
    add(o, g, p.x + (k ? 0 : 1.7), 0, p.z + (k ? 1.9 : 0.6));
    const cone = mesh(new THREE.ConeGeometry(0.42, 1.2, 24), mats.tomato);
    cone.rotation.x = PI;
    add(cone, o, 0, 0.62, 0);
    add(ball(0.52, mats.tomato), o, 0, 1.4, 0);
    add(ball(0.24, mats.cream), o, 0, 1.45, 0.36);
    return { o, u, s: new Spring(0, 0, 160, 9) };
  });
  add(tags[3].g, g, 6.5, 0.06, -1.7);

  /* the dashboard */
  const cv = document.createElement("canvas");
  cv.width = 960;
  cv.height = 480;
  const c = cv.getContext("2d")!,
    tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  let sent = 0,
    drawn = "";
  const draw = (at: number, who: number) => {
    const key = `${at}|${who}`;
    if (key === drawn) return;
    drawn = key;
    c.fillStyle = "#fff8ea";
    c.fillRect(0, 0, 960, 480);
    c.fillStyle = "#23262b";
    c.textAlign = "left";
    c.font = `108px ${kit.display}`;
    c.fillText(total.value, 44, 128);
    c.font = `800 64px ${kit.text}`;
    c.fillText(total.label, 410, 122);
    [0, 1, 2, 3, 4].forEach((k) => {
      const on = k <= at;
      c.fillStyle = on ? inks[who] : "#ead9b7";
      c.beginPath();
      c.roundRect(44 + k * 176, 190, 160, 60, 14);
      c.fill();
    });
    c.fillStyle = inks[who];
    c.font = `92px ${kit.display}`;
    c.fillText(
      ["On the belt", CARRIERS[who], "Compliance", "On the way", "Delivered"][Math.max(0, at)],
      44,
      378,
    );
    tex.needsUpdate = true;
  };
  draw(-1, 0);
  add(box(10.4, 5.4, 0.4, mats.birch, 0.12), g, -1.6, 8, -7.3);
  add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(9.8, 4.9),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
    ),
    g,
    -1.6,
    8,
    -7.08,
  );
  for (const x of [-5.8, 2.6]) add(box(0.5, 6, 0.5, mats.birch, 0.06), g, x, 3, -7.4);
  add(tags[4].g, g, -1.6, 10.4, -6.95);

  let who = 0;
  const cyc = new Cycle(9.4, [0, 2.1, 3.7, 5, 7.6], step, calm, 2.6);
  const play = (k = (who + 1) % 3) => {
    who = (k + 2) % 3; // the run itself moves on to the next carrier
    sent++;
    cyc.play();
    sfx.pop();
  };
  const picks: Pick[] = trucks.map((o, k) => ({
    obj: o.o,
    cursor: "pointer",
    down: () => play(k),
    hover: () => sfx.tick(),
  }));
  picks.push({ obj: parcel, cursor: "pointer", down: () => play() });
  const p = V(),
    t3 = V();
  let runs = 0,
    last = -1;
  return {
    g,
    picks,
    play: () => play(),
    probe: () => [who, sent, cyc.step],
    update(_q, dt, _t, live) {
      const run = cyc.tick(dt, live);
      if (cyc.n !== runs) {
        who = (who + 1) % 3;
        runs = cyc.n;
      }
      if (cyc.step !== last) {
        last = cyc.step;
        if (last === 1) sfx.thud();
        else if (last > 1) sfx.knock(260 + last * 60);
        if (last === 4) burst(g.localToWorld(V(-1.6, 9, -6)), 18, 0.7);
      }
      lightTags(tags, live ? cyc.step : -1, dt);
      const drive = smooth(span(run, 2.7, 9.2)) * 0.88;
      trucks.forEach((k, j) => {
        const mine = j === who,
          u = mine ? drive : 0;
        if (mine) {
          road.getPointAt(clamp(u + 0.0), p);
          road.getTangentAt(clamp(u), t3);
          k.o.position.set(p.x, 0, p.z);
          k.o.rotation.y = Math.atan2(-t3.z, t3.x);
          k.o.position.y = run > 2 && run < 2.6 ? -Math.sin(span(run, 2, 2.6) * PI) * 0.1 : 0;
          k.wheels.forEach((w) => (w.rotation.y = -u * 60));
        } else {
          // the others wait at the kerb in front
          const q = (j - who + 3) % 3;
          k.o.position.set(q === 1 ? 0.2 : 5.2, 0, 4.9);
          k.o.rotation.y = 0;
        }
      });
      const me = trucks[who].o;
      const belt = smooth(span(run, 0.1, 1.6)),
        fall = span(run, 1.65, 2.1);
      if (run < 2.1) {
        parcel.position.set(
          -8 + belt * 5.4 + fall * 1.65,
          BY + 0.62 - fall * fall * 1.05 + Math.sin(fall * PI) * 0.7,
          1.6,
        );
        parcel.rotation.set(0, 0, 0);
        parcel.scale.setScalar(1);
      } else {
        parcel.position.set(-0.55, 1.5, 0).applyAxisAngle(UP, me.rotation.y).add(me.position);
        parcel.rotation.y = me.rotation.y;
      }
      queue.forEach((o, k) => {
        o.position.x = -6.4 + ((k * 1.7 + run * 0.5) % 3.4) * 0.6;
        o.visible = run > 2.4;
        o.scale.setScalar(back(span(run, 2.4 + k * 0.3, 2.9 + k * 0.3)));
      });
      const up = smooth(span(run, 3.4, 3.9)) * (1 - smooth(span(run, 5, 5.5)));
      bar.rotation.x = up * 1.25;
      pins.forEach((o) => {
        const on = drive > o.u - 0.03;
        if (on && o.s.target === 0) sfx.tick();
        o.s.target = on ? 1 : 0;
        o.o.scale.setScalar(Math.max(0.01, o.s.step(dt)));
      });
      draw(run < 1.6 ? 0 : run < 3.9 ? 1 : run < 5 ? 2 : run < 8 ? 3 : 4, who);
    },
  };
}
