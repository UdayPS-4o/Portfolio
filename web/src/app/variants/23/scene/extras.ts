/* The few things that are not the line itself: fifty strands, four copies, five hundred orders, and the old program. */
import * as THREE from "three";
import { clamp, damp, lerp, rng, smooth } from "../../_shared/kit";

import { spring, through } from "./pen";
import { priceLine } from "./shapes";
import type { Rope } from "./rope";
import { Tube } from "./tube";

export type Extra = {
  group: THREE.Object3D;
  frame: (o: {
    dt: number;
    t: number;
    run: number;
    n: number;
    drawn: number;
    yaw: number;
    rope: Rope;
  }) => void;
  /** words that belong to the extra, in its own coordinates */ labels?: {
    text: string;
    at: [number, number, number];
  }[];
};

/** Fifty sessions: they leave the controller, wait in the queue each at its own place, and meet again at the monitor. */
export function sessions(material: THREE.Material, line: string, spark: string): Extra {
  const N = 50,
    S = 44,
    tube = new Tube(N, S, 5, material),
    group = new THREE.Group(),
    r = rng(5);
  tube.colour.set(line);
  tube.spark.set(spark);
  group.add(tube.mesh);
  const place = Array.from({ length: N }, () => ({ at: 0.12 + r() * 0.5, speed: 0.02 + r() * 0.05 }));
  let turn = 0;
  return {
    group,
    labels: [
      { text: "50 sessions", at: [0, 4.05, 0] },
      { text: "Queue", at: [1.6, -3.75, 0] },
    ],
    frame: ({ dt, t, run, drawn, yaw }) => {
      group.rotation.y = yaw;
      const open = run < 1 ? smooth(clamp(run / 0.25)) : 0;
      turn += dt * (0.12 + open * 1.6);
      for (let k = 0; k < N; k++) {
        const a = (k / N) * Math.PI * 2,
          q = place[k];
        // waiting: every bead creeps on by itself. On sale: all fifty go through together.
        const wait = (q.at + t * q.speed * 0.25) % 0.9,
          p = run < 1 ? lerp(lerp(wait, 0.06, open), 1.06, smooth(clamp((run - 0.3) / 0.6))) : wait;
        for (let i = 0; i < S; i++) {
          const u = Math.min(i / (S - 1), drawn),
            b = k * S + i,
            x = -4.9 + u * 9.8;
          const swell =
            Math.sin(Math.PI * u) ** 0.7 *
            (3.35 + Math.sin(u * 9 - t * 1.3) * 0.12 + open * Math.sin(u * 14 - run * 40) * 0.25);
          const w = a + turn + (u - 0.5) * 2.6;
          tube.points[b * 3] = x;
          tube.points[b * 3 + 1] = Math.sin(w) * swell;
          tube.points[b * 3 + 2] = Math.cos(w) * swell * 0.62;
          const g = Math.exp(-(((u - p) / 0.022) ** 2));
          tube.tint[b] = g;
          tube.radius[b] = drawn < 0.01 ? 0 : 0.045 + g * 0.1;
        }
      }
      tube.update();
    },
  };
}

/** Four copier wallets repeat the target's curve one after the other, each with its own share. */
export function copies(material: THREE.Material): Extra {
  const S = 150,
    share = [0.24, 0.17, 0.2, 0.12],
    colours = ["#ff6a1f", "#e8336d", "#0b8f6a", "#5a62e0"];
  const curve = through(priceLine(), 20),
    group = new THREE.Group();
  const tubes = share.map((_, k) => {
    const tube = new Tube(1, S, 8, material);
    tube.colour.set(colours[k]);
    tube.spark.set("#ffffff");
    group.add(tube.mesh);
    return tube;
  });
  const late = share.map(() => new Float32Array(S * 3));
  return {
    group,
    labels: share.map((_, k) => ({
      text: `Copier ${k + 1}`,
      at: [-6.1, -1.7 + k * 0.62, 0.7 - k * 1.25] as [number, number, number],
    })),
    frame: ({ dt, t, run, drawn, yaw, rope }) => {
      group.rotation.y = yaw;
      const { drawing: d, off } = rope;
      let from = 0;
      while (d.pos[from * 3] < -5 || Math.abs(d.pos[from * 3 + 2] - 2) > 0.12) if (++from >= d.n - 1) break;
      let to = from;
      while (to < d.n - 1 && d.pos[to * 3] < 5) to++;
      tubes.forEach((tube, k) => {
        const mine = late[k];
        for (let i = 0; i < S; i++) {
          const u = i / (S - 1),
            v = Math.min(u, drawn * 1.2 - 0.05 * k),
            q = Math.max(0, v) * (curve.length - 1),
            c = curve[Math.floor(q)],
            e = curve[Math.min(curve.length - 1, Math.floor(q) + 1)],
            f = q % 1,
            a = i * 3;
          const src = Math.round(from + u * (to - from)) * 3;
          for (let m = 0; m < 3; m++)
            mine[a + m] = damp(mine[a + m], k ? late[k - 1][a + m] : off[src + m], 7, dt);
          tube.points[a] = lerp(c[0], e[0], f) + mine[a];
          tube.points[a + 1] =
            lerp(c[1], e[1], f) -
            0.8 +
            (k + 1) * 0.62 +
            mine[a + 1] * (0.4 + share[k] * 3) +
            tradeBump(u, run - 0.07 * (k + 1)) +
            Math.sin(t * 0.9 + u * 5 - k * 0.5) * 0.05;
          tube.points[a + 2] = 2 - (k + 1) * 1.25 + mine[a + 2];
          const g = run < 1 ? Math.exp(-(((u - (run - 0.07 * (k + 1)) * 1.5) / 0.05) ** 2)) : 0;
          tube.tint[i] = g;
          const end = Math.min(u, 1 - u) * 140; // rounded ends
          tube.radius[i] = drawn < 0.02 ? 0 : share[k] * (1 + g * 0.6) * Math.sqrt(1 - (1 - clamp(end)) ** 2);
        }
        tube.update();
      });
    },
  };
}
/** A trade runs along the curve as a bump. */
export const tradeBump = (u: number, run: number) =>
  run <= 0 || run >= 1 ? 0 : 1.5 * Math.exp(-(((u - run * 1.5) / 0.09) ** 2));

/** Five hundred orders fall into the bag. */
export function orders(): Extra {
  const N = 500,
    size = 0.5,
    r = rng(9),
    palette = ["#ffffff", "#ff8a1f", "#ffd23c", "#8d0f33"];
  const mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(size, size, size),
      new THREE.MeshStandardMaterial({ roughness: 0.4 }),
      N,
    ),
    group = new THREE.Group();
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const home: THREE.Vector3[] = [],
    spin: THREE.Euler[] = [],
    c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const layer = Math.floor(i / 60),
      k = i % 60,
      w = 2.35 + layer * 0.05;
    home.push(
      new THREE.Vector3(
        ((k % 12) / 11 - 0.5) * 2 * w + (r() - 0.5) * 0.12,
        -2.95 + layer * 0.42 + r() * 0.1,
        (Math.floor(k / 12) / 4 - 0.5) * 2.1 + (r() - 0.5) * 0.1,
      ),
    );
    spin.push(new THREE.Euler((r() - 0.5) * 0.5, r() * 1.6, (r() - 0.5) * 0.5));
    mesh.setColorAt(i, c.set(palette[Math.floor(r() * palette.length)]));
  }
  group.add(mesh);
  const o = new THREE.Object3D();
  return {
    group,
    frame: ({ run, n, drawn, yaw }) => {
      group.rotation.y = yaw;
      for (let i = 0; i < N; i++) {
        const h = home[i],
          start = 0.12 + (i / N) * 0.5,
          f = run < 1 && n ? clamp((run - start) / 0.24) : clamp(drawn * 3 - 1.7 - (i / N) * 0.3);
        o.position.set(lerp(h.x * 0.45, h.x, f), h.y + (1 - f * f) * 9, lerp(h.z * 0.3, h.z, f));
        o.rotation.set(spin[i].x + (1 - f) * 5, spin[i].y, spin[i].z + (1 - f) * 4);
        let s = f <= 0 ? 0 : 1;
        if (run < 0.12 && n) {
          // the last batch leaves first
          s = 1 - run / 0.12;
          o.position.copy(h);
        }
        o.scale.setScalar(Math.max(0.0001, s * Math.min(1, f * 8 + (run < 0.12 && n ? 1 : 0))));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** The desktop program: the only thing with hard edges, and the only thing that never moves. */
export function oldProgram(font: string): Extra {
  const W = 5.2,
    H = 4.3,
    c = document.createElement("canvas"),
    px = 1024;
  c.width = px;
  c.height = Math.round((px * H) / W);
  const g = c.getContext("2d")!,
    tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const rows = ["Invoices", "Stock", "Orders", "Transfers", "Reports"];
  let shown = -2;
  const paint = (lit: number) => {
    if (lit === shown) return;
    shown = lit;
    g.fillStyle = "#e9e4d4";
    g.fillRect(0, 0, px, c.height);
    g.fillStyle = "#33403a";
    g.fillRect(0, 0, px, 128);
    g.fillStyle = "#fff";
    g.font = `600 62px ${font}`;
    g.textBaseline = "middle";
    g.fillText("Desktop ERP", 40, 68);
    g.fillRect(px - 96, 40, 48, 48);
    rows.forEach((name, i) => {
      const y = 156 + i * 136;
      g.fillStyle = i === lit ? "#0b7a48" : i % 2 ? "#dcd6c2" : "#f5f1e4";
      g.fillRect(28, y, px - 56, 124);
      g.fillStyle = i === lit ? "#fff" : "#33403a";
      g.font = `500 56px ${font}`;
      g.fillText(name, 60, y + 64);
      g.font = `500 44px ${font}`;
      g.textAlign = "right";
      g.fillText(i === lit ? "saved" : "DBF", px - 64, y + 64);
      g.textAlign = "left";
    });
    tex.needsUpdate = true;
  };
  paint(-1);
  const side = new THREE.MeshStandardMaterial({ color: "#33403a", roughness: 0.8 }),
    face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.8), [side, side, side, side, face, side]),
    group = new THREE.Group();
  box.castShadow = box.receiveShadow = true;
  box.position.set(4.1, 2.1, 0);
  group.add(box);
  return {
    group,
    frame: ({ run, n, drawn, yaw }) => {
      group.rotation.y = yaw;
      const s = spring(clamp((drawn - 0.45) / 0.25));
      group.visible = s > 0.01;
      box.scale.setScalar(Math.max(0.001, s));
      paint(n && run > 0.66 ? 2 : -1);
    },
  };
}
