import * as THREE from "three";
import { clamp } from "../../../_shared/kit";
import { C, Spring, V } from "../lib";
import type { Ctx, Pick, Station } from "./types";

const { PI } = Math;
const SIZE = 3.1,
  X = (k: number) => -3.7 + k * 3.5,
  TOP = (k: number) => 8.5 - k * 1.55;

/** His name in alphabet blocks, four stairs down. Marbles spiral off a tower and hop from letter to letter, for ever. */
export function intro({ kit, sfx, burst }: Ctx): Station {
  const { mats, add, box, cyl, mesh } = kit,
    g = new THREE.Group(),
    picks: Pick[] = [];
  const looks: [string, THREE.Material, string][] = [
    ["U", mats.cream, C.tomato],
    ["D", mats.steel, C.sun],
    ["A", mats.cream, C.cobalt],
    ["Y", mats.tomato, "#fff4dc"],
  ];
  const drums = [mats.sun, mats.cobalt, mats.tomato, mats.green];
  const letters = looks.map(([ch, ink, ground], k) => {
    const o = new THREE.Group(),
      y = TOP(k) - SIZE / 2;
    add(o, g, X(k), y, 0);
    add(box(SIZE, SIZE, SIZE, mats.birch, 0.26), o);
    for (let f = 0; f < 4; f++) {
      const face = new THREE.Group();
      face.rotation.y = (f * PI) / 2;
      o.add(face);
      add(box(SIZE * 0.84, SIZE * 0.84, 0.16, kit.paint(ground, 0.38), 0.08), face, 0, 0, SIZE / 2);
      const l = kit.letter(ch, 2.05, 0.34, ink, ink);
      add(l.mesh, face, 0, -1.02, SIZE / 2 + 0.17);
    }
    // the stair it stands on: painted planks, one fewer for every step down
    const low = y - SIZE / 2,
      n = 4 - k;
    for (let j = 0; j < n; j++) {
      const h = low / n;
      const plank = add(
        box(SIZE - 0.35, h - 0.05, SIZE - 0.35, j % 2 ? mats.birch : drums[(k + j) % 4], 0.1),
        g,
        X(k),
        h * (j + 0.5),
        0,
      );
      plank.rotation.y = ((k * 5 + j * 3) % 5) * 0.02 - 0.04;
    }
    const s = new Spring(0, 0, 190, 9),
      turn = new Spring(0, 0, 80, 8);
    const it = { o, y, s, turn };
    picks.push({
      obj: o,
      cursor: "pointer",
      hover: () => {
        if (Math.abs(s.x) < 0.05) s.kick(-3);
        sfx.knock(300 + k * 70, 0.12);
      },
      down: () => {
        s.kick(9);
        turn.target += PI / 2;
        sfx.knock(380 + k * 60);
      },
    });
    return it;
  });

  /* the tower: a striped column with a spiral slide */
  const TX = -7.7,
    TZ = -1.6,
    HI = 13,
    LO = 9.5,
    RAD = 2.2,
    TURNS = 1.75;
  add(cyl(2.5, 2.7, 0.7, mats.birch, 48), g, TX, 0.35, TZ);
  for (let k = 0; k < 7; k++)
    add(cyl(0.95, 0.95, 1.9, k % 2 ? mats.cream : mats.tomato, 36), g, TX, 0.7 + 0.95 + k * 1.9, TZ);
  add(cyl(1.35, 1.35, 0.4, mats.sun, 36), g, TX, 14.1, TZ);
  const slide = (f: number, out: THREE.Vector3) => {
    const a = PI * 0.12 - (1 - f) * TURNS * 2 * PI;
    return out.set(TX + Math.cos(a) * RAD, HI - (HI - LO) * f, TZ + Math.sin(a) * RAD);
  };
  {
    // the trough of the slide: a band with two raised edges
    const pos: number[] = [],
      idx: number[] = [],
      p = V(),
      q = V(),
      prof = [
        [-0.62, 0.3],
        [-0.62, -0.05],
        [-0.36, -0.36],
        [0, -0.46],
        [0.36, -0.36],
        [0.62, -0.05],
        [0.62, 0.3],
        [0.72, 0.3],
        [0.72, -0.2],
        [0.4, -0.52],
        [0, -0.62],
        [-0.4, -0.52],
        [-0.72, -0.2],
        [-0.72, 0.3],
        [-0.62, 0.3],
      ];
    for (let k = 0; k <= 110; k++) {
      slide(k / 110, p);
      q.set(p.x - TX, 0, p.z - TZ).normalize();
      for (const [a, b] of prof) pos.push(p.x + q.x * a, p.y + b, p.z + q.z * a);
      if (k)
        for (let j = 0; j < prof.length - 1; j++) {
          const c = k * prof.length + j,
            o = c - prof.length;
          idx.push(o, c, o + 1, o + 1, c, c + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    g.add(
      mesh(geo, new THREE.MeshStandardMaterial({ color: C.cobalt, roughness: 0.32, side: THREE.DoubleSide })),
    );
  }
  // a small bridge from the slide to the first letter
  // and the tray at the foot of the stairs, with a dark mouth that leads back to the tower
  add(box(2.6, 0.5, 2.6, mats.cobalt, 0.12), g, X(3) + 3.4, 0.25, 0.2);
  const cup = mesh(
    new THREE.CylinderGeometry(1.05, 0.85, 1.3, 36, 1, true),
    new THREE.MeshStandardMaterial({ color: C.sun, roughness: 0.35, side: THREE.DoubleSide }),
  );
  add(cup, g, X(3) + 3.4, 1.1, 0.2);

  /* the marbles that never stop */
  const M = 8,
    LIFE = 8,
    SLIDE = 3.1,
    HOP = 0.62,
    BR = 0.4;
  const geo = new THREE.SphereGeometry(BR, 28, 20),
    skins = [C.tomato, C.sun, C.cobalt, "#3f9a78"].map(
      (c, k) =>
        new THREE.MeshPhysicalMaterial({
          map: kit.canvas(128, 64, (x) => {
            x.fillStyle = c;
            x.fillRect(0, 0, 128, 64);
            x.fillStyle = k === 1 ? C.tomato : "#fff4dc";
            for (const y of [0, 64]) x.fillRect(y + 8, 0, 18, 64);
          }),
          roughness: 0.14,
          clearcoat: 1,
        }),
    );
  const balls = Array.from({ length: M }, (_, k) => {
    const m = mesh(geo, skins[k % 4]);
    g.add(m);
    return { m, t: (k * LIFE) / M, hit: -1 };
  });
  let clock = 0,
    extra = -1;
  const spare = mesh(geo, skins[0]);
  spare.scale.setScalar(1.5);
  spare.visible = false;
  g.add(spare);
  const p = V(),
    from = V(),
    to = V();
  /** where a marble is, `t` seconds after it left the top; also which letter it has just touched */
  const place = (t: number, out: THREE.Vector3, r: number) => {
    if (t < SLIDE) {
      const f = t / SLIDE;
      slide(f * f * 0.4 + f * 0.6, out);
      return -1;
    }
    const h = (t - SLIDE) / HOP,
      k = Math.min(5, Math.floor(h)),
      f = h - k;
    const spot = (j: number, v: THREE.Vector3) => {
      if (j < 0) return slide(1, v);
      if (j < 4) return v.set(X(j), TOP(j) + r, 0.1);
      return v.set(X(3) + 3.4, 0.9, 0.2);
    };
    if (k >= 5) {
      out.copy(spot(4, to));
      out.y -= Math.min(1, f) * 0.6;
      return 4;
    }
    spot(k - 1, from);
    spot(k, to);
    out.lerpVectors(from, to, f);
    out.y += Math.sin(f * PI) * (k ? 1.7 : 0.5) + (from.y - to.y) * (f - f * f) * 0.9;
    return k - 1;
  };
  const drop = () => {
    extra = 0;
    spare.visible = true;
    sfx.pop();
  };
  return {
    g,
    picks,
    play: drop,
    probe: () => [extra, ...letters.map((l) => l.turn.target)],
    update(_q, dt) {
      clock += dt;
      for (const b of balls) {
        const t = (clock + b.t) % LIFE,
          k = place(t, p, BR);
        b.m.position.copy(p);
        b.m.rotation.z = -t * 5;
        b.m.rotation.x = t * 2;
        b.m.scale.setScalar(
          clamp(t * 3, 0.01, 1) * (t > SLIDE + HOP * 5 ? clamp(1 - (t - SLIDE - HOP * 5) * 2, 0.01, 1) : 1),
        );
        if (k !== b.hit) {
          b.hit = k;
          if (k >= 0 && k < 4) {
            letters[k].s.kick(-3.4);
            sfx.knock(480 - k * 55, 0.05);
          }
        }
      }
      if (extra >= 0) {
        const was = Math.floor((extra - SLIDE) / HOP);
        extra += dt * 1.25;
        const k = place(extra, p, BR * 1.5);
        spare.position.copy(p);
        spare.rotation.z = -extra * 5;
        if (k !== was && k >= 0 && k < 4) {
          letters[k].s.kick(-8);
          letters[k].turn.target += PI / 2;
          sfx.note(k * 2);
        }
        if (extra > SLIDE + HOP * 5) {
          extra = -1;
          spare.visible = false;
          burst(g.localToWorld(V(X(3) + 3.4, 2, 0.2)), 26, 0.9);
        }
      }
      for (const l of letters) {
        const y = l.s.step(dt);
        l.o.position.y = l.y + y * 0.6;
        l.o.scale.set(1 - y * 0.05, 1 + y * 0.09, 1 - y * 0.05);
        l.o.rotation.y = l.turn.step(dt);
      }
    },
  };
}
