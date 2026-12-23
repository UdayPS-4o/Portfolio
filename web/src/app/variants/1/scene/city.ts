import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "../../_shared/kit";
import { canvas, lights, mesh, std, type Ctx, type World } from "./util";

export function city(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#6f5f8c");
  scene.fog = new THREE.Fog("#7d6690", 11.5, 23);
  lights(scene, {
    sky: "#a9b6ee",
    ground: "#3d4a7d",
    hemi: 1.5,
    sun: "#ff9a58",
    power: 2.5,
    pos: [-8, 3, 4.2],
    shadow: 8,
    soft: 3,
  });
  const r = rng(77),
    N = 21,
    C = 0.86,
    ext = (N * C) / 2,
    T = 2048;
  const roadAt = (i: number) => i % 3 === 0;
  // the river: a line through the grid that buildings keep clear of, with a lake beside it
  const river = (x: number) => -2.35 + Math.sin(x * 0.62 + 0.5) * 0.75 + Math.sin(x * 1.5) * 0.16,
    LAKE: [number, number, number, number] = [3.9, -1.75, 1.25, 0.85];
  const wet = (x: number, y: number, m: number) =>
    Math.abs(y - river(x)) < 0.3 + m ||
    Math.hypot((x - LAKE[0]) / (LAKE[2] + m), (y - LAKE[1]) / (LAKE[3] + m)) < 1;
  const PALACE: [number, number] = [1.72, 1.72],
    square = (x: number, y: number, m = 0) =>
      Math.abs(x - PALACE[0]) < 0.88 + m && Math.abs(y - PALACE[1]) < 0.88 + m;
  const ground = canvas(T, T, (g) => {
    g.fillStyle = "#4b4f74";
    g.fillRect(0, 0, T, T);
    const c = T / N,
      k = T / (N * C),
      at = (x: number, y: number): [number, number] => [T / 2 + x * k, T / 2 - y * k];
    for (let i = 0; i <= N; i++) {
      const w = roadAt(i) ? 30 : 13;
      g.fillStyle = roadAt(i) ? "#3a3550" : "#373b5a";
      g.fillRect(i * c - w / 2, 0, w, T);
      g.fillRect(0, i * c - w / 2, T, w);
    }
    const [px, py] = at(...PALACE);
    g.fillStyle = "#e9c489";
    g.fillRect(px - 0.84 * k, py - 0.84 * k, 1.68 * k, 1.68 * k);
    g.strokeStyle = "#c98f52";
    g.lineWidth = 5;
    for (let i = 1; i < 6; i++)
      g.strokeRect(px - i * 0.14 * k, py - i * 0.14 * k, i * 0.28 * k, i * 0.28 * k);
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i <= N; i++)
      for (let j = 0; j < N * 2; j++)
        for (const s of [0, 1]) {
          const x = s ? i * c : (j + 0.5) * c * 0.5,
            y = s ? (j + 0.5) * c * 0.5 : i * c,
            R = roadAt(i) ? 46 : 22,
            a = g.createRadialGradient(x, y, 0, x, y, R);
          a.addColorStop(0, roadAt(i) ? "rgba(255,186,84,.55)" : "rgba(255,186,84,.3)");
          a.addColorStop(1, "rgba(255,150,50,0)");
          g.fillStyle = a;
          g.fillRect(x - R, y - R, R * 2, R * 2);
        }
    g.globalCompositeOperation = "source-over";
    g.strokeStyle = "rgba(255,240,205,.6)";
    g.lineWidth = 2;
    g.setLineDash([12, 12]);
    for (let i = 0; i <= N; i += 3) {
      g.beginPath();
      g.moveTo(i * c, 0);
      g.lineTo(i * c, T);
      g.moveTo(0, i * c);
      g.lineTo(T, i * c);
      g.stroke();
    }
    // water last, so street lamps do not spill onto it
    g.setLineDash([]);
    const line = () => {
        g.beginPath();
        for (let x = -ext; x <= ext; x += 0.1) g.lineTo(...at(x, river(x)));
      },
      [lx, ly] = at(LAKE[0], LAKE[1]);
    const bank = (w: number, c0: string) => {
      g.strokeStyle = g.fillStyle = c0;
      g.lineWidth = w * k;
      g.lineJoin = "round";
      line();
      g.stroke();
      g.beginPath();
      g.ellipse(lx, ly, (LAKE[2] - 0.26 + w / 2) * k, (LAKE[3] - 0.26 + w / 2) * k, 0, 0, 7);
      g.fill();
    };
    bank(0.66, "#4f6b52");
    bank(0.54, "#8a7f86");
    bank(0.5, "#41548a");
    for (let q = 1; q < 9; q++) bank(0.5 - q * 0.05, "rgba(190,120,140,.09)");
    for (let i = 0; i < 520; i++) {
      const lake = i % 3 === 0,
        a = r() * 6.28,
        q = Math.sqrt(r()) * 0.86,
        x = lake ? LAKE[0] + Math.cos(a) * q * LAKE[2] : (r() - 0.5) * 2 * ext,
        y = lake ? LAKE[1] + Math.sin(a) * q * LAKE[3] : river(x) + (r() - 0.5) * 0.36,
        [gx, gy] = at(x, y);
      g.fillStyle = i % 4 ? "rgba(255,176,120,.5)" : "rgba(255,226,180,.75)";
      g.fillRect(gx, gy, 8 + r() * 26, 2.5);
    }
    for (let i = 0; i <= N; i += 3) {
      const x = -ext + i * C,
        [bx, by] = at(x, river(x));
      g.fillStyle = "#c9b394";
      g.fillRect(bx - 18, by - 0.4 * k, 36, 0.8 * k);
      g.fillStyle = "#6d5c6a";
      g.fillRect(bx - 12, by - 0.4 * k, 24, 0.8 * k);
    }
  });
  scene.add(
    mesh(
      new THREE.PlaneGeometry(N * C, N * C),
      std("#ffffff", {
        map: ground,
        roughness: 0.9,
        emissive: "#ffffff",
        emissiveMap: ground,
        emissiveIntensity: 0.6,
      }),
      0,
      0,
      0,
      false,
    ),
  );
  scene.add(mesh(new THREE.PlaneGeometry(90, 90), std("#46476b", { roughness: 1 }), 0, 0, -0.03, false));
  const lit = Array.from({ length: 12 }, () => r() < 0.4),
    panes = (g: CanvasRenderingContext2D, on: string, off: string) =>
      lit.forEach((l, i) => {
        g.fillStyle = l ? on : off;
        g.fillRect(28 + (i % 3) * 74, 26 + Math.floor(i / 3) * 56, 48, 30);
      });
  const win = canvas(256, 256, (g) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 256, 256);
    panes(g, "#c08a5c", "#c3bfd2");
  });
  const glow = canvas(256, 256, (g) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, 256, 256);
    panes(g, "#ffc465", "#000");
  });
  // box standing on z = 0 with windows upright on each side
  const face = (rz: number) =>
    new THREE.PlaneGeometry(1, 1)
      .rotateX(Math.PI / 2)
      .translate(0, -0.5, 0.5)
      .rotateZ(rz);
  const sides = mergeGeometries([0, 1, 2, 3].map((k) => face((k * Math.PI) / 2)))!,
    top = new THREE.PlaneGeometry(1, 1).translate(0, 0, 1);
  const tank = mergeGeometries([
    new THREE.BoxGeometry(0.26, 0.26, 0.2).translate(0.2, 0.2, 0.1),
    new THREE.CylinderGeometry(0.09, 0.09, 0.22, 10).rotateX(Math.PI / 2).translate(-0.22, -0.15, 0.13),
  ])!;
  type B = { x: number; y: number; w: number; d: number; h: number; z: number; v: number; rz: number };
  const bs: B[] = [],
    trees: [number, number, number][] = [];
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const cx = -ext + (i + 0.5) * C,
        cy = -ext + (j + 0.5) * C,
        mid = Math.hypot(cx, cy);
      if ((i === 10 && j === 10) || square(cx, cy) || wet(cx, cy, 0.16)) continue;
      if ((i > 13 && i < 17 && j > 10 && j < 14) || r() < 0.06) {
        for (let k = 0; k < 9; k++)
          trees.push([cx + (r() - 0.5) * 0.7, cy + (r() - 0.5) * 0.7, 0.6 + r() * 0.7]);
        continue;
      }
      const n = r() < 0.52 ? 1 : 2;
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++) {
          const s = (C - 0.24) / n,
            h =
              (mid < 3.4 ? 0.2 + r() * 0.34 : 0.26 + r() * 0.5) +
              (mid > 2.6 && n === 1 && r() < 0.12 ? 0.9 : 0);
          if (wet(cx + (a - (n - 1) / 2) * s, cy + (b - (n - 1) / 2) * s, 0.12)) continue;
          bs.push({
            x: cx + (a - (n - 1) / 2) * s,
            y: cy + (b - (n - 1) / 2) * s,
            w: s * (0.78 + r() * 0.16),
            d: s * (0.78 + r() * 0.16),
            h,
            z: 1,
            v: 0,
            rz: 0,
          });
        }
      if (r() < 0.6) trees.push([cx + C * 0.4, cy + (r() - 0.5) * 0.5, 0.4 + r() * 0.3]);
    }
  const cols = ["#f0d9c0", "#e2b796", "#d99a86", "#b9b2d6", "#f4e6d4", "#e9c98f"],
    tiles = ["#d9774f", "#e59a62", "#c9654e", "#f0cf9c", "#8f86b8", "#d98a78", "#f3dcb8", "#6f9a96"],
    col = new THREE.Color();
  const wall = new THREE.InstancedMesh(
      sides,
      std("#ffffff", {
        map: win,
        emissive: "#ffffff",
        emissiveMap: glow,
        emissiveIntensity: 1.05,
        side: THREE.DoubleSide,
      }),
      bs.length,
    ),
    roof = new THREE.InstancedMesh(top, std("#ffffff", { roughness: 0.95 }), bs.length),
    tk = new THREE.InstancedMesh(tank, std("#8c93b8"), bs.length);
  const o = new THREE.Object3D();
  const place = (i: number) => {
    const b = bs[i];
    o.position.set(b.x, b.y, 0);
    o.rotation.set(0, 0, b.rz);
    o.scale.set(b.w, b.d, Math.max(0.05, b.h * b.z));
    o.updateMatrix();
    wall.setMatrixAt(i, o.matrix);
    roof.setMatrixAt(i, o.matrix);
    o.position.z = b.h * b.z;
    o.scale.set(b.w, b.d, 0.5);
    o.updateMatrix();
    tk.setMatrixAt(i, o.matrix);
  };
  bs.forEach((_, i) => {
    place(i);
    col.set(cols[Math.floor(r() * cols.length)]);
    wall.setColorAt(i, col);
    roof.setColorAt(i, col.set(tiles[Math.floor(r() * tiles.length)]));
  });
  for (const m of [wall, roof, tk]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
  }
  const leaf = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.15, 1).scale(1, 1, 1.15).translate(0, 0, 0.18),
    std("#4f7a52", { roughness: 1, flatShading: true }),
    trees.length,
  );
  trees.forEach(([x, y, s], i) => {
    o.position.set(x, y, 0);
    o.rotation.set(0, 0, i);
    o.scale.setScalar(s);
    o.updateMatrix();
    leaf.setMatrixAt(i, o.matrix);
    leaf.setColorAt(i, col.set(["#a8c274", "#86ab66", "#c9c46e"][i % 3]));
  });
  leaf.castShadow = true;
  scene.add(leaf);
  // the seven-storey palace gate in the old town square, lit from below
  const pal = new THREE.Group(),
    stone = std("#f6dcae", { roughness: 0.8, emissive: "#c9702c", emissiveIntensity: 0.22 }),
    dark = std("#8a4a34", { roughness: 0.8 }),
    lamp = new THREE.MeshBasicMaterial({ color: "#ffd98a" }),
    pg: THREE.BufferGeometry[] = [],
    dg: THREE.BufferGeometry[] = [],
    lg: THREE.BufferGeometry[] = [];
  const box = (
    to: THREE.BufferGeometry[],
    w: number,
    d: number,
    h: number,
    x: number,
    y: number,
    z: number,
  ) => to.push(new THREE.BoxGeometry(w, d, h).translate(x, y, z + h / 2));
  for (let f = 0; f < 7; f++) {
    const w = 0.66 - f * 0.052,
      z = f * 0.19;
    box(f < 3 ? pg : f % 2 ? dg : pg, w, w * 0.62, 0.165, 0, -0.42, z);
    box(dg, w + 0.07, w * 0.62 + 0.07, 0.028, 0, -0.42, z + 0.163);
    const n = 5 - Math.floor(f / 2);
    for (let i = 0; i < n; i++)
      box(lg, (w / n) * 0.42, 0.012, 0.09, -w / 2 + ((i + 0.5) * w) / n, -0.42 - w * 0.31 - 0.005, z + 0.035);
  }
  for (const s of [-1, 1]) {
    box(pg, 0.24, 0.24, 0.62, s * 0.52, -0.42, 0);
    box(pg, 0.16, 1.05, 0.34, s * 0.56, 0.18, 0);
    dg.push(
      new THREE.SphereGeometry(0.13, 16, 10).translate(s * 0.52, -0.42, 0.66),
      new THREE.ConeGeometry(0.02, 0.14, 6).rotateX(Math.PI / 2).translate(s * 0.52, -0.42, 0.84),
    );
    for (let i = 0; i < 3; i++) box(lg, 0.05, 0.012, 0.1, s * 0.52 + (i - 1) * 0.07, -0.546, 0.3);
  }
  box(pg, 1.28, 0.16, 0.34, 0, 0.66, 0);
  dg.push(
    new THREE.SphereGeometry(0.15, 18, 12).translate(0, -0.42, 1.37),
    new THREE.ConeGeometry(0.022, 0.2, 6).rotateX(Math.PI / 2).translate(0, -0.42, 1.58),
  );
  box(lg, 0.13, 0.014, 0.15, 0, -0.63, 0.01);
  const flat = (a: THREE.BufferGeometry[]) =>
    mergeGeometries(a.map((q) => (q.index ? q.toNonIndexed() : q)))!;
  pal.add(mesh(flat(pg), stone), mesh(flat(dg), dark), mesh(flat(lg), lamp, 0, 0, 0, false));
  pal.position.set(PALACE[0], PALACE[1], 0);
  scene.add(pal);
  // the rooftop we fall into
  const home = new THREE.Group();
  home.add(mesh(new THREE.BoxGeometry(0.62, 0.62, 0.5), std("#fff1d2"), 0, 0, 0.25));
  home.add(
    mesh(
      new THREE.PlaneGeometry(0.56, 0.56),
      std("#ffdf9e", { emissive: "#ffb648", emissiveIntensity: 0.55 }),
      0,
      0,
      0.505,
      false,
    ),
  );
  for (const [x, y, w, d] of [
    [0, 0.3, 0.62, 0.03],
    [0, -0.3, 0.62, 0.03],
    [0.3, 0, 0.03, 0.62],
    [-0.3, 0, 0.03, 0.62],
  ])
    home.add(mesh(new THREE.BoxGeometry(w, d, 0.09), std("#d7352b"), x, y, 0.54));
  scene.add(home);
  // traffic
  const CN = 130,
    cars = new THREE.InstancedMesh(
      mergeGeometries([
        new THREE.BoxGeometry(0.13, 0.06, 0.045).translate(0, 0, 0.03),
        new THREE.BoxGeometry(0.07, 0.052, 0.035).translate(-0.01, 0, 0.065),
      ])!,
      std("#ffffff"),
      CN,
    ),
    beams = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.3, 0.12).translate(0.2, 0, 0.012),
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map: canvas(64, 32, (g) => {
          const a = g.createLinearGradient(0, 0, 64, 0);
          a.addColorStop(0, "rgba(255,236,190,.95)");
          a.addColorStop(1, "rgba(255,220,150,0)");
          g.fillStyle = a;
          g.beginPath();
          g.moveTo(0, 12);
          g.lineTo(64, 0);
          g.lineTo(64, 32);
          g.lineTo(0, 20);
          g.fill();
        }),
      }),
      CN,
    );
  const cs = Array.from({ length: CN }, (_, i) => ({
    ax: i % 2,
    l: -ext + Math.floor(r() * (N / 3 + 1)) * 3 * C,
    p: (r() - 0.5) * 2 * ext,
    s: 0.35 + r() * 0.5,
    d: r() < 0.5 ? 1 : -1,
  }));
  for (let i = 0; i < CN; i++)
    cars.setColorAt(i, col.set(["#f4c430", "#fff4dc", "#d7352b", "#3c6e71"][i % 4]));
  scene.add(cars, beams);
  // kites on strings above the roofs
  const kites = Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.27);
    s.lineTo(0.23, 0.02);
    s.lineTo(0, -0.33);
    s.lineTo(-0.23, 0.02);
    const k = mesh(
      new THREE.ShapeGeometry(s),
      std(["#d7352b", "#e8b04b", "#fff4dc", "#3c8f8a", "#e0578a", "#f07c2e"][i], {
        side: THREE.DoubleSide,
        emissive: "#5a2010",
        emissiveIntensity: 0.35,
      }),
      0,
      0,
      2,
    );
    k.add(
      mesh(
        mergeGeometries([
          new THREE.BoxGeometry(0.012, 0.6, 0.012).translate(0, -0.03, 0.006),
          new THREE.BoxGeometry(0.46, 0.012, 0.012).translate(0, 0.02, 0.006),
          ...[0, 1, 2, 3].map((b) =>
            new THREE.BoxGeometry(0.1, 0.035, 0.006)
              .rotateZ(b % 2 ? 0.5 : -0.5)
              .translate(Math.sin(b * 1.4) * 0.04, -0.42 - b * 0.11, 0),
          ),
        ])!,
        std("#fff4dc"),
        0,
        0,
        0,
        false,
      ),
    );
    k.userData = { x: -2.6 + r() * 6.4, y: -1.8 + r() * 4.4, z: 1.7 + r() * 0.7, vx: 0, vy: 0, ox: 0, oy: 0 };
    scene.add(k);
    return k;
  });
  const lp = new Float32Array(kites.length * 6),
    lgeo = new THREE.BufferGeometry();
  lgeo.setAttribute("position", new THREE.BufferAttribute(lp, 3));
  const lines = new THREE.LineSegments(
    lgeo,
    new THREE.LineBasicMaterial({ color: "#fff4dc", transparent: true, opacity: 0.6 }),
  );
  lines.frustumCulled = false;
  scene.add(lines);
  const active = new Set<number>();
  let palZ = 1,
    palV = 0,
    hot = -1,
    held: THREE.Mesh | null = null;
  const hp = new THREE.Vector3(),
    pl = new THREE.Plane();
  const pick = (ray: THREE.Raycaster) => {
    const h = ray.intersectObject(wall)[0] ?? null,
      q = ray.intersectObject(roof)[0] ?? null;
    const b = !h ? q : !q ? h : h.distance < q.distance ? h : q;
    return b?.instanceId ?? -1;
  };
  return {
    scene,
    dist: 11,
    tilt: 0.78,
    yaw: -0.35,
    update(dt, t) {
      palV += (1 - palZ) * 150 * dt;
      palV *= Math.exp(-4.5 * dt);
      palZ += palV * dt;
      pal.scale.set(2 - palZ, 2 - palZ, palZ);
      if (active.size) {
        active.forEach((i) => {
          const b = bs[i];
          b.v += (1 - b.z) * 190 * dt;
          b.v *= Math.exp(-6 * dt);
          b.z += b.v * dt;
          b.rz = (b.z - 1) * 0.35;
          if (Math.abs(b.v) < 0.01 && Math.abs(1 - b.z) < 0.003) {
            b.z = 1;
            b.rz = 0;
            active.delete(i);
          }
          place(i);
        });
        wall.instanceMatrix.needsUpdate =
          roof.instanceMatrix.needsUpdate =
          tk.instanceMatrix.needsUpdate =
            true;
      }
      cs.forEach((c, i) => {
        c.p += ctx.reduced ? 0 : c.s * c.d * dt;
        if (Math.abs(c.p) > ext) c.p = -c.d * ext;
        const off = -0.05 * c.d;
        o.scale.setScalar(1);
        if (c.ax) {
          o.position.set(c.p, c.l + off, 0.01);
          o.rotation.set(0, 0, c.d > 0 ? 0 : Math.PI);
        } else {
          o.position.set(c.l - off, c.p, 0.01);
          o.rotation.set(0, 0, (c.d * Math.PI) / 2);
        }
        o.updateMatrix();
        cars.setMatrixAt(i, o.matrix);
        beams.setMatrixAt(i, o.matrix);
      });
      cars.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true;
      kites.forEach((k, i) => {
        const u = k.userData;
        if (k !== held) {
          u.vx += -u.ox * 14 * dt;
          u.vy += -u.oy * 14 * dt;
          u.vx *= Math.exp(-1.6 * dt);
          u.vy *= Math.exp(-1.6 * dt);
          u.ox += u.vx * dt;
          u.oy += u.vy * dt;
        }
        k.position.set(
          u.x + u.ox + Math.sin(t * 0.7 + i * 2) * 0.25,
          u.y + u.oy + Math.cos(t * 0.9 + i) * 0.18,
          u.z + Math.sin(t + i) * 0.08,
        );
        k.rotation.set(
          0.35 + Math.sin(t * 1.4 + i) * 0.25,
          u.vx * 0.12,
          Math.sin(t * 1.1 + i) * 0.4 - u.vx * 0.2,
        );
        lp[i * 6] = k.position.x;
        lp[i * 6 + 1] = k.position.y;
        lp[i * 6 + 2] = k.position.z;
        lp[i * 6 + 3] = u.x - 0.7;
        lp[i * 6 + 4] = u.y - 0.9;
        lp[i * 6 + 5] = 0.4;
      });
      lgeo.attributes.position.needsUpdate = true;
    },
    hover(ray) {
      if (ray.intersectObjects(kites, false).length) return "grab";
      const h = pick(ray);
      if (h !== hot && h >= 0) {
        bs[h].v += 1.6;
        active.add(h);
      }
      hot = h;
      return h >= 0 ? "pointer" : null;
    },
    down(ray) {
      const k = ray.intersectObjects(kites, false)[0];
      if (k) {
        held = k.object as THREE.Mesh;
        pl.set(new THREE.Vector3(0, 0, 1), -held.position.z);
        ctx.sfx.whoosh();
        return true;
      }
      if (ray.intersectObject(pal).length) {
        palV = -5;
        for (const u of kites) {
          u.userData.vx += u.userData.x > PALACE[0] ? 3 : -3;
          u.userData.vy += 2.5;
        }
        ctx.sfx.thud();
        ctx.sfx.ping(392);
        return true;
      }
      const h = pick(ray);
      if (h < 0) return false;
      bs.forEach((b, i) => {
        const d = Math.hypot(b.x - bs[h].x, b.y - bs[h].y);
        if (d < 1.5) {
          b.v -= 9 * (1 - d / 1.5);
          active.add(i);
        }
      });
      ctx.sfx.thud();
      return true;
    },
    move(ray, dx, dy) {
      if (!held || !ray.ray.intersectPlane(pl, hp)) return;
      const u = held.userData;
      u.ox = hp.x - u.x;
      u.oy = hp.y - u.y;
      u.vx = dx * 0.35;
      u.vy = -dy * 0.35;
    },
    up() {
      held = null;
    },
    probe: () => [
      { id: "palace", p: pal.localToWorld(new THREE.Vector3(0, -0.62, 0.3)), s: palZ },
      ...kites.map((k, i) => ({
        id: `kite:${i}`,
        p: k.position.clone(),
        s: Math.hypot(k.userData.ox, k.userData.oy),
      })),
      ...bs
        .filter((b, i) => i % 7 === 0 && b.w > 0.3 && Math.hypot(b.x, b.y) < 4)
        .map((b, i) => ({ id: `roof:${i}`, p: new THREE.Vector3(b.x, b.y, b.h * b.z), s: active.size })),
    ],
  };
}
