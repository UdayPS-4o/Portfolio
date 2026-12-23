import * as THREE from "three";
import { SKILLS } from "../../../_shared/content";
import { clamp } from "../../../_shared/kit";
import { C, V } from "../lib";
import type { Ctx, Station } from "./types";

const { PI } = Math;
const SKILL_COLORS = [C.tomato, C.cobalt, "#2f8565", "#c98a00", "#8a4b2a"];
/** Every skill has a peg. Marbles fall through all of them; the twentieth sets the whole board jumping. */
export function skills({ kit, sfx, burst, say, calm }: Ctx): Station {
  const { mats, add, box, canvas } = kit,
    g = new THREE.Group(),
    BW = 18,
    BH = 13.4,
    Y0 = 1.2,
    cw = BW / 5,
    PR = 0.24,
    BR = 0.3;
  const pp: { x: number; y: number; c: number; s: number }[] = [];
  SKILLS.forEach((grp, c) => {
    const n = grp.items.length,
      h = (BH - 4.2) / n;
    grp.items.forEach((_, k) =>
      pp.push({ x: (c + 0.5) * cw + (k % 2 ? 0.72 : -0.72), y: BH - 1.35 - (k + 0.5) * h, c, s: 0 }),
    );
  });
  const tex = canvas(2048, Math.round((2048 * BH) / BW), (x) => {
    const u = 2048 / BW,
      H = x.canvas.height;
    x.fillStyle = "#f6e6c8";
    x.fillRect(0, 0, 2048, H);
    const tint = ["#f6cfc3", "#c9d6f3", "#c8e3d6", "#f9e2a6", "#e8cdb8"];
    SKILLS.forEach((grp, c) => {
      x.fillStyle = tint[c];
      x.fillRect(c * cw * u + 5, 0, cw * u - 10, H);
      x.fillStyle = SKILL_COLORS[c];
      x.fillRect(c * cw * u + 5, 0, cw * u - 10, 128);
      x.fillStyle = "#fff";
      x.textAlign = "center";
      x.textBaseline = "middle";
      let px = 58;
      x.font = `${px}px ${kit.display}`;
      const mw = x.measureText(grp.title).width;
      if (mw > cw * u - 40) px *= (cw * u - 40) / mw;
      x.font = `${px}px ${kit.display}`;
      x.fillText(grp.title, (c + 0.5) * cw * u, 68);
    });
    // each skill is printed on its own cream plate under its peg
    let j = 0;
    SKILLS.forEach((grp, c) =>
      grp.items.forEach((it) => {
        const p = pp[j++],
          room = cw * u - 56;
        let px = 58;
        x.font = `700 ${px}px ${kit.text}`;
        const cut = it.lastIndexOf(" "),
          words = it.length > 13 && cut > 0 ? [it.slice(0, cut), it.slice(cut + 1)] : [it];
        if (words.length > 1) px = 50;
        x.font = `700 ${px}px ${kit.text}`;
        let mw = Math.max(...words.map((w) => x.measureText(w).width));
        if (mw > room) {
          px *= room / mw;
          x.font = `700 ${px}px ${kit.text}`;
          mw = room;
        }
        const half = mw / 2 + 18,
          cx = clamp(p.x * u, c * cw * u + half + 12, (c + 1) * cw * u - half - 12),
          top = H - p.y * u + 32,
          h = words.length * px * 1.02 + 18;
        x.fillStyle = "rgba(90,55,15,.28)";
        x.beginPath();
        x.roundRect(cx - half, top + 6, half * 2, h, 14);
        x.fill();
        x.fillStyle = "#fffaf0";
        x.beginPath();
        x.roundRect(cx - half, top, half * 2, h, 14);
        x.fill();
        x.fillStyle = "#23262b";
        words.forEach((w, l) => x.fillText(w, cx, top + 9 + px * (0.55 + l * 1.02)));
      }),
    );
  });
  const board = add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(BW, BH),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }),
    ),
    g,
    0,
    Y0 + BH / 2,
    0.06,
  );
  board.receiveShadow = true;
  add(box(BW + 0.9, BH + 0.9, 0.5, mats.birch), g, 0, Y0 + BH / 2, -0.25);
  for (const x of [-BW / 2 - 0.2, BW / 2 + 0.2])
    add(box(0.4, BH + 0.9, 1.3, mats.birch), g, x, Y0 + BH / 2, 0.5);
  add(box(BW + 0.8, 0.4, 1.3, mats.birch), g, 0, Y0 - 0.2, 0.5);
  for (let c = 1; c < 5; c++) add(box(0.16, 1.9, 0.9, mats.birch), g, -BW / 2 + c * cw, Y0 + 0.95, 0.5);
  for (const x of [-7, 7]) add(box(0.7, 3, 4, mats.birch), g, x, 0.4, -1.6);
  const pegG = new THREE.CylinderGeometry(PR, PR, 0.95, 18);
  pegG.rotateX(PI / 2);
  const pi = new THREE.InstancedMesh(pegG, new THREE.MeshStandardMaterial({ roughness: 0.3 }), pp.length),
    m4 = new THREE.Matrix4(),
    col = new THREE.Color();
  pp.forEach((p, k) => pi.setColorAt(k, col.set(SKILL_COLORS[p.c])));
  pi.castShadow = true;
  pi.frustumCulled = false;
  g.add(pi);
  const MAX = 48,
    b = Array.from({ length: MAX }, () => ({ x: 0, y: 0, vx: 0, vy: 0, on: false })),
    bi = new THREE.InstancedMesh(
      new THREE.SphereGeometry(BR, 18, 14),
      new THREE.MeshStandardMaterial({ roughness: 0.2 }),
      MAX,
    );
  for (let k = 0; k < MAX; k++)
    bi.setColorAt(k, col.set([C.tomato, C.cobalt, C.sun, C.cream, "#3f9a78"][k % 5]));
  bi.castShadow = true;
  bi.frustumCulled = false;
  g.add(bi);
  let n = 0,
    count = 0,
    idle = 0,
    hands = false,
    acc = 0;
  const drop = (x = 1.5 + Math.random() * (BW - 3), auto = false) => {
    if (!auto && !hands) {
      hands = true;
      count = 0;
    }
    const o = b[n++ % MAX];
    o.x = clamp(x, 0.5, BW - 0.5);
    o.y = BH - 0.2;
    o.vx = (Math.random() - 0.5) * 1.4;
    o.vy = 0;
    o.on = true;
    count++;
    sfx.knock(620);
    if (count % 20 === 0) {
      say("Twenty marbles. Everybody up!");
      sfx.bell();
      for (const c of [0, 1, 2, 3, 4])
        burst(g.localToWorld(V(-BW / 2 + (c + 0.5) * cw, Y0 + 1, 1.2)), 36, 1.7);
      b.forEach((q) => {
        if (q.on) {
          q.vy = 14 + Math.random() * 7;
          q.vx = (Math.random() - 0.5) * 9;
        }
      });
    } else if (count % 20 > 14) say(`${20 - (count % 20)} more`);
  };
  const sub = (h: number) => {
    for (const o of b) {
      if (!o.on) continue;
      o.vy -= 15 * h;
      o.x += o.vx * h;
      o.y += o.vy * h;
      if (o.x < BR) {
        o.x = BR;
        o.vx = Math.abs(o.vx) * 0.5;
      }
      if (o.x > BW - BR) {
        o.x = BW - BR;
        o.vx = -Math.abs(o.vx) * 0.5;
      }
      if (o.y < BR) {
        o.y = BR;
        o.vy = Math.abs(o.vy) > 1 ? Math.abs(o.vy) * 0.35 : 0;
        o.vx *= 0.94;
      }
      if (o.y < 1.9 + BR)
        for (let c = 1; c < 5; c++) {
          const dx = o.x - c * cw;
          if (Math.abs(dx) < BR + 0.08) {
            o.x = c * cw + Math.sign(dx || 1) * (BR + 0.08);
            o.vx = Math.sign(dx || 1) * Math.abs(o.vx) * 0.5;
          }
        }
      for (const p of pp) {
        const dx = o.x - p.x,
          dy = o.y - p.y,
          d = Math.hypot(dx, dy),
          m = BR + PR;
        if (d < m && d > 0) {
          const nx = dx / d,
            ny = dy / d;
          o.x = p.x + nx * m;
          o.y = p.y + ny * m;
          const v = o.vx * nx + o.vy * ny;
          if (v < 0) {
            o.vx -= 1.55 * v * nx;
            o.vy -= 1.55 * v * ny;
            o.vx += (Math.random() - 0.5) * 0.5;
            if (v < -1.2) {
              p.s = 1;
              sfx.knock(700 + p.c * 130, 0.1);
            }
          }
        }
      }
    }
    for (let i = 0; i < MAX; i++)
      if (b[i].on)
        for (let j = i + 1; j < MAX; j++)
          if (b[j].on) {
            const o = b[i],
              p = b[j],
              dx = p.x - o.x,
              dy = p.y - o.y,
              d = Math.hypot(dx, dy);
            if (d < BR * 2 && d > 0) {
              const nx = dx / d,
                ny = dy / d,
                e = (BR * 2 - d) / 2;
              o.x -= nx * e;
              o.y -= ny * e;
              p.x += nx * e;
              p.y += ny * e;
              const v = (p.vx - o.vx) * nx + (p.vy - o.vy) * ny;
              if (v < 0) {
                const f = v * 0.65;
                o.vx += f * nx;
                o.vy += f * ny;
                p.vx -= f * nx;
                p.vy -= f * ny;
              }
            }
          }
  };
  return {
    g,
    play: () => {
      for (let k = 0; k < 3; k++) drop();
    },
    probe: () => [count, b.filter((o) => o.on).length],
    picks: [
      { obj: board, cursor: "crosshair", down: (h) => drop(g.worldToLocal(h.point.clone()).x + BW / 2) },
    ],
    update(_q, dt, _t, live) {
      if (live) {
        // a slow trickle until the visitor takes over
        idle += dt;
        if (!calm && idle > 1.1 && count < 12 && !hands) {
          idle = 0;
          drop(undefined, true);
        }
        acc = Math.min(acc + dt, 0.1);
        while (acc > 0) {
          sub(1 / 120);
          acc -= 1 / 120;
        }
      }
      b.forEach((o, k) => {
        const s = o.on ? 1 : 0.0001;
        m4.makeScale(s, s, s);
        m4.setPosition(o.x - BW / 2, o.y + Y0, 0.55);
        bi.setMatrixAt(k, m4);
      });
      bi.instanceMatrix.needsUpdate = true;
      pp.forEach((p, k) => {
        p.s *= Math.exp(-7 * dt);
        const s = 1 + p.s * 0.5;
        m4.makeScale(s, s, 1);
        m4.setPosition(p.x - BW / 2, p.y + Y0, 0.5);
        pi.setMatrixAt(k, m4);
      });
      pi.instanceMatrix.needsUpdate = true;
    },
  };
}
