import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "../../_shared/kit";
import { PROJECTS } from "../../_shared/content";
import { canvas, lights, mesh, std, type Ctx, type World } from "./util";

const LAYOUT: Record<string, [number, number, number, number, string]> = {
  fieldops: [-1.55, 1.05, 1.75, 1.3, "#e8b04b"],
  ehr: [0.75, 1.2, 1.6, 1, "#f3ead7"],
  ecommerce: [1.65, -0.35, 1.25, 1.55, "#d7352b"],
  ticketing: [0.05, -1.62, 1.75, 0.95, "#7fc0a8"],
  copytrading: [-1.85, -0.75, 1.15, 1.7, "#e58a4b"],
};
export function chip(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#12362c");
  scene.fog = new THREE.Fog("#1b4d3e", 14, 28);
  lights(scene, {
    sky: "#f4ffe9",
    ground: "#2c6b56",
    hemi: 1.35,
    sun: "#ffedc4",
    power: 2.5,
    pos: [-5, 6, 7],
    shadow: 7,
  });
  const r = rng(12),
    S = 22;
  const board = canvas(2048, 2048, (g, w) => {
    g.fillStyle = "#1b5644";
    g.fillRect(0, 0, w, w);
    g.lineCap = "round";
    const k = w / S,
      c = w / 2;
    for (let i = 0; i < 240; i++) {
      const a = Math.floor(i / 60),
        u = ((i % 60) - 29.5) * 0.105 * k,
        d0 = 3.45 * k,
        d1 = d0 + (0.8 + ((i * 7) % 9) * 0.16) * k,
        sp = u * 2.2;
      g.save();
      g.translate(c, c);
      g.rotate((a * Math.PI) / 2);
      g.strokeStyle = i % 7 ? "#2f7d62" : "#c79a3b";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(u, d0);
      g.lineTo(u, d0 + 20);
      g.lineTo(sp, d1);
      g.lineTo(sp, w);
      g.stroke();
      if (i % 5 === 0) {
        g.fillStyle = "#c79a3b";
        g.beginPath();
        g.arc(sp, d1, 11, 0, 7);
        g.fill();
        g.fillStyle = "#12362c";
        g.beginPath();
        g.arc(sp, d1, 5, 0, 7);
        g.fill();
      }
      g.restore();
    }
  });
  scene.add(
    mesh(new THREE.PlaneGeometry(S, S), std("#ffffff", { map: board, roughness: 0.6 }), 0, 0, 0, false),
  );
  const gold = std("#d9a94a", {
    metalness: 0.55,
    roughness: 0.32,
    emissive: "#6b4708",
    emissiveIntensity: 0.35,
  });
  scene.add(
    mesh(new RoundedBoxGeometry(6.5, 5.7, 0.24, 4, 0.08), std("#244f45", { roughness: 0.5 }), 0, 0, 0.12),
  );
  scene.add(
    mesh(
      new RoundedBoxGeometry(5.5, 4.7, 0.2, 3, 0.03),
      std("#0f3a30", { roughness: 0.28, metalness: 0.3 }),
      0,
      0,
      0.3,
    ),
  );
  // bond wires and pads
  const wg: THREE.BufferGeometry[] = [],
    ped: THREE.BufferGeometry[] = [];
  for (let side = 0; side < 4; side++) {
    const h = side % 2 === 0,
      L = h ? 2.6 : 2.2,
      a = h ? 2.25 : 2.65,
      n = h ? 24 : 20;
    for (let i = 0; i < n; i++) {
      const u = -L + ((i + 0.5) * 2 * L) / n,
        s = side < 2 ? 1 : -1,
        p = (d: number, z: number, q = 1) =>
          h ? new THREE.Vector3(u * q, s * d, z) : new THREE.Vector3(s * d, u * q, z);
      wg.push(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            p(a, 0.4),
            p(a + 0.18, 0.78),
            p(a + 0.55, 0.62, 1.04),
            p(a + 0.95, 0.05, 1.12),
          ]),
          10,
          0.014,
          5,
        ),
      );
      for (const [d, z, q] of [
        [a, 0.41, 1],
        [a + 0.95, 0.03, 1.12],
      ]) {
        const v = p(d, z, q);
        ped.push(new THREE.BoxGeometry(0.11, 0.11, 0.03).translate(v.x, v.y, v.z));
      }
    }
  }
  scene.add(mesh(mergeGeometries(wg)!, gold), mesh(mergeGeometries(ped)!, gold));
  // fine cell rows filling the die
  const CN = 620,
    cells = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
      std("#ffffff", { roughness: 0.35, metalness: 0.25 }),
      CN,
    ),
    o = new THREE.Object3D(),
    col = new THREE.Color();
  let ci = 0;
  const free = (x: number, y: number) =>
    Math.hypot(x, y) > 0.42 &&
    Object.values(LAYOUT).every(
      ([a, b, w, h]) => Math.abs(x - a) > w / 2 + 0.07 || Math.abs(y - b) > h / 2 + 0.07,
    );
  for (let y = -2.05; y <= 2.06 && ci < CN; y += 0.115)
    for (let x = -2.45; x <= 2.46 && ci < CN; x += 0.17)
      if (free(x, y)) {
        o.position.set(x, y, 0.4);
        o.scale.set(0.09 + r() * 0.06, 0.07, 0.03 + r() * 0.07);
        o.updateMatrix();
        cells.setMatrixAt(ci, o.matrix);
        cells.setColorAt(
          ci++,
          col.set(["#2c7a62", "#3a9072", "#c79a3b", "#1f6350", "#5aa88a"][Math.floor(r() * 5)]),
        );
      }
  cells.count = ci;
  cells.castShadow = cells.receiveShadow = true;
  scene.add(cells);
  // central via: where we go next
  const via = new THREE.Group();
  via.add(
    mesh(new THREE.TorusGeometry(0.25, 0.06, 16, 48), gold, 0, 0, 0.45),
    mesh(
      new THREE.CircleGeometry(0.22, 40),
      new THREE.MeshBasicMaterial({ color: "#ffcf7a" }),
      0,
      0,
      0.42,
      false,
    ),
  );
  scene.add(via);
  // blocks, each with its own miniature on the roof
  type Bk = {
    id: string;
    g: THREE.Group;
    z: number;
    v: number;
    hit: THREE.Mesh;
    mini: THREE.InstancedMesh;
    mats: THREE.MeshStandardMaterial;
    c: THREE.CatmullRomCurve3;
  };
  const blocks: Bk[] = [];
  for (const p of PROJECTS) {
    const [x, y, w, h, c] = LAYOUT[p.id],
      g = new THREE.Group();
    g.position.set(x, y, 0.4);
    scene.add(g);
    const m = std(c, { roughness: 0.45 }),
      hit = mesh(new RoundedBoxGeometry(w, h, 0.34, 4, 0.05), m, 0, 0, 0.17);
    hit.userData.id = p.id;
    g.add(hit);
    const lb = canvas(512, 112, (q) => {
      q.clearRect(0, 0, 512, 112);
      q.fillStyle = p.id === "ecommerce" ? "#fff6e0" : "#12362c";
      q.textAlign = "center";
      q.textBaseline = "middle";
      let s = 84;
      do {
        q.font = `600 ${s}px ${ctx.font}`;
        s -= 4;
      } while (q.measureText(p.short).width > 490);
      q.fillText(p.short, 256, 60);
    });
    const lw = Math.min(w * 0.94, 1.36);
    g.add(
      mesh(
        new THREE.PlaneGeometry(lw, lw * (112 / 512)),
        new THREE.MeshBasicMaterial({
          map: lb,
          transparent: true,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        }),
        0,
        p.id === "ticketing" ? -h / 2 + 0.18 : h / 2 - 0.2,
        0.345,
        false,
      ),
    );
    const n =
        p.id === "ticketing"
          ? 50
          : p.id === "ehr"
            ? 28
            : p.id === "fieldops"
              ? 36
              : p.id === "ecommerce"
                ? 30
                : 24,
      mini = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
        std("#ffffff", { roughness: 0.4 }),
        n,
      );
    mini.castShadow = true;
    g.add(mini);
    for (let i = 0; i < n; i++)
      mini.setColorAt(
        i,
        col.set(
          ["#12362c", "#fff6e0", "#c79a3b"][
            p.id === "ehr"
              ? i % 9 === 4
                ? 2
                : 0
              : p.id === "copytrading"
                ? i % 2
                  ? 1
                  : 0
                : p.id === "ecommerce"
                  ? 1
                  : i % 7 === 3
                    ? 1
                    : 0
          ],
        ),
      );
    const pts = [
        new THREE.Vector3(x, y, 0.5),
        new THREE.Vector3(x * 0.55, y * 0.75, 0.5),
        new THREE.Vector3(0, 0, 0.5),
      ],
      cv = new THREE.CatmullRomCurve3(pts);
    blocks.push({ id: p.id, g, z: 0, v: 0, hit, mini, mats: m, c: cv });
    scene.add(mesh(new THREE.TubeGeometry(cv, 24, 0.022, 6), gold));
  }
  const PN = 60,
    pulses = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.05, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#fff1b8" }),
      PN,
    );
  scene.add(pulses);
  const v = new THREE.Vector3();
  let sel = "fieldops",
    hot = "",
    press = "";
  const hits = blocks.map((b) => b.hit),
    pick = (ray: THREE.Raycaster) => (ray.intersectObjects(hits)[0]?.object.userData.id as string) ?? "";
  const W: World = {
    scene,
    dist: 11.6,
    tilt: 0.66,
    yaw: 0.2,
    update(dt, t) {
      for (const b of blocks) {
        const on = b.id === sel,
          tz = on ? 0.42 : b.id === hot ? 0.16 : 0;
        b.v += (tz - b.z) * 170 * dt;
        b.v *= Math.exp(-8.5 * dt);
        b.z += b.v * dt;
        b.g.position.z = 0.4 + b.z;
        b.mats.emissive.set(LAYOUT[b.id][4]);
        b.mats.emissiveIntensity = on ? 0.32 : 0.04;
        const [, , w, h] = LAYOUT[b.id],
          n = b.mini.count,
          sp = on ? 1 : 0.25;
        for (let i = 0; i < n; i++) {
          let x = 0,
            y = 0,
            sx = 0.1,
            sy = 0.1,
            sz = 0.05;
          const yy = -h / 2 + (b.id === "ticketing" ? 0.36 : 0.12),
            hh = h - 0.5,
            ww = w - 0.24;
          if (b.id === "ticketing") {
            x = -ww / 2 + ((i % 10) + 0.5) * (ww / 10);
            y = yy + (Math.floor(i / 10) + 0.5) * (hh / 5);
            sx = ww / 10 - 0.03;
            sy = hh / 5 - 0.02;
            sz = 0.03 + 0.09 * Math.max(0, Math.sin(t * 3 * sp + i * 0.7));
          } else if (b.id === "fieldops") {
            x = -ww / 2 + ((i % 4) + 0.5) * (ww / 4);
            y = yy + (Math.floor(i / 4) + 0.5) * (hh / 9);
            sx = ww / 4 - 0.05;
            sy = hh / 9 - 0.03;
            sz = 0.03 + (Math.floor(t * 5 * sp) % 36 === i ? 0.14 : 0);
          } else if (b.id === "ehr") {
            x = -ww / 2 + ((i % 7) + 0.5) * (ww / 7);
            y = yy + (Math.floor(i / 7) + 0.5) * (hh / 4);
            sx = ww / 7 - 0.04;
            sy = hh / 4 - 0.03;
            sz = i % 9 === 4 ? 0.1 + 0.05 * Math.sin(t * 4 * sp + i) : 0.03;
          } else if (b.id === "ecommerce") {
            const u = (i / n + t * 0.35 * sp) % 1;
            x = ((i % 3) - 1) * (ww / 3);
            y = yy + u * hh;
            sx = 0.2;
            sy = 0.07;
            sz = 0.06 * Math.sin(u * Math.PI) + 0.01;
          } else {
            const k = i % 2,
              u = (Math.floor(i / 2) + 0.5) / (n / 2);
            x = (k ? 1 : -1) * ww * 0.27;
            y = yy + u * hh;
            sx = ww * 0.36;
            sy = hh / 12 - 0.03;
            sz = 0.03 + 0.12 * Math.max(0, Math.sin(t * 3 * sp - u * 6 - k * 0.6));
          }
          o.position.set(x, y, 0.34);
          o.rotation.set(0, 0, 0);
          o.scale.set(sx, sy, sz);
          o.updateMatrix();
          b.mini.setMatrixAt(i, o.matrix);
        }
        b.mini.instanceMatrix.needsUpdate = true;
      }
      o.rotation.set(0, 0, 0);
      for (let i = 0; i < PN; i++) {
        const b = blocks[i % 5],
          on = b.id === sel,
          u = (t * (on ? 0.7 : 0.25) + i / PN) % 1;
        b.c.getPoint(u, v);
        o.position.copy(v);
        o.scale.setScalar(on ? 1.5 : 0.7);
        o.updateMatrix();
        pulses.setMatrixAt(i, o.matrix);
      }
      pulses.instanceMatrix.needsUpdate = true;
      via.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
    },
    probe: () =>
      blocks.map((b) => ({ id: b.id, p: b.g.position.clone().setZ(b.g.position.z + 0.34), s: b.z })),
    hover(ray) {
      const h = pick(ray);
      if (h && h !== hot) ctx.sfx.tick();
      hot = h;
      return h ? "pointer" : null;
    },
    // chosen on release, so that a swipe over the chip only scrolls
    down(ray) {
      press = pick(ray);
      return !!press;
    },
    up(m) {
      if (press && m < 6) W.select!(press);
      press = "";
    },
    select(id) {
      const b = blocks.find((x) => x.id === id);
      if (!b) return;
      sel = id;
      b.v += 4;
      ctx.sfx.pop();
      ctx.sfx.ping(330 + blocks.indexOf(b) * 70);
      ctx.emit("project", id);
    },
  };
  return W;
}
