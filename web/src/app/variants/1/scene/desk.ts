import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, rng } from "../../_shared/kit";
import { drawChat, phoneTexture } from "./screen";
import { canvas, lights, mesh, onPlane, softNoise, std, type Ctx, type World } from "./util";

export function wood(seed: number) {
  const n = softNoise(seed);
  return canvas(1024, 1024, (g, w) => {
    const im = g.createImageData(w, w);
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const pl = Math.floor(y / 171),
          a = n(x / 260 + pl * 9, y / 22 + n(x / 200, y / 90 + pl * 5, 3) * 5, 4),
          b = n(x / 60, y / 2.2, 2),
          e = y % 171 < 2 ? 0.45 : 1,
          k = (0.55 + a * 0.62 + (b - 0.4) * 0.22 + (pl % 3) * 0.05) * e,
          i = (y * w + x) * 4;
        im.data[i] = 172 * k;
        im.data[i + 1] = 108 * k;
        im.data[i + 2] = 66 * k;
        im.data[i + 3] = 255;
      }
    g.putImageData(im, 0, 0);
  });
}
export const check = () =>
  canvas(256, 256, (g) => {
    g.fillStyle = "#fbf1de";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(215,53,43,.62)";
    for (let i = 0; i < 4; i++) {
      g.fillRect(i * 64, 0, 32, 256);
      g.fillRect(0, i * 64, 256, 32);
    }
    g.fillStyle = "rgba(255,255,255,.1)";
    for (let i = 0; i < 128; i++) {
      g.fillRect(i * 2, 0, 1, 256);
      g.fillRect(0, i * 2, 256, 1);
    }
  });

export function desk(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#8a5533");
  lights(scene, {
    sky: "#ffffff",
    ground: "#e0b68a",
    hemi: 1.55,
    sun: "#fff1d6",
    power: 2.9,
    pos: [-6, 6, 8],
    shadow: 7.5,
    soft: 6,
  });
  const wt = wood(3);
  wt.wrapS = wt.wrapT = THREE.MirroredRepeatWrapping;
  wt.repeat.set(2.2, 2.2);
  scene.add(
    mesh(new THREE.PlaneGeometry(30, 30), std("#ffffff", { map: wt, roughness: 0.55 }), 0, 0, 0, false),
  );
  const ck = check();
  ck.wrapS = ck.wrapT = THREE.RepeatWrapping;
  ck.repeat.set(5, 4);
  const cloth = mesh(
    new RoundedBoxGeometry(6.4, 5, 0.05, 2, 0.02),
    std("#ffffff", { map: ck, roughness: 1 }),
    2.6,
    -2.7,
    0.02,
  );
  cloth.rotation.z = 0.12;
  scene.add(cloth);
  type Item = {
    g: THREE.Group;
    vx: number;
    vy: number;
    w: number;
    r: number;
    kind: string;
    lift: number;
    m: number;
  };
  const items: Item[] = [];
  const put = (kind: string, x: number, y: number, rz: number, r: number, m = 1) => {
    const g = new THREE.Group();
    g.position.set(x, y, 0.045);
    g.rotation.z = rz;
    g.userData.i = items.length;
    scene.add(g);
    items.push({ g, vx: 0, vy: 0, w: 0, r, kind, lift: 0, m });
    return g;
  };

  // phone at the centre: the next world lives inside it
  const ph = put("phone", 0, 0, 0, 0.7);
  ph.add(
    mesh(
      new RoundedBoxGeometry(0.98, 1.96, 0.13, 5, 0.1),
      std("#1f2536", { roughness: 0.35, metalness: 0.3 }),
      0,
      0,
      0.07,
    ),
  );
  const pt = phoneTexture(ctx.font);
  ph.add(
    mesh(new THREE.PlaneGeometry(0.88, 1.76), new THREE.MeshBasicMaterial({ map: pt }), 0, 0, 0.142, false),
  );
  // laptop
  const lap = new THREE.Group();
  lap.position.set(-2.55, 1.35, 0.04);
  lap.rotation.z = 0.1;
  scene.add(lap);
  const alu = std("#cfd2d1", { metalness: 0.35, roughness: 0.42 });
  lap.add(mesh(new RoundedBoxGeometry(3.5, 2.2, 0.12, 4, 0.05), alu, 0, 0, 0.07));
  lap.add(
    mesh(
      new RoundedBoxGeometry(1.1, 0.62, 0.02, 2, 0.01),
      std("#bcc0bf", { roughness: 0.35 }),
      0,
      -0.7,
      0.125,
      false,
    ),
  );
  const keys = new THREE.InstancedMesh(
      new RoundedBoxGeometry(0.19, 0.17, 0.05, 2, 0.02),
      std("#2b2f38", { roughness: 0.6 }),
      70,
    ),
    o = new THREE.Object3D();
  for (let i = 0; i < 70; i++) {
    o.position.set(-1.46 + (i % 14) * 0.2246, 0.88 - Math.floor(i / 14) * 0.215, 0.145);
    o.updateMatrix();
    keys.setMatrixAt(i, o.matrix);
  }
  keys.castShadow = true;
  lap.add(keys);
  const sc = document.createElement("canvas");
  sc.width = 1000;
  sc.height = 620;
  const sg = sc.getContext("2d")!,
    st = new THREE.CanvasTexture(sc);
  st.colorSpace = THREE.SRGBColorSpace;
  st.anisotropy = 8;
  const lid = new THREE.Group();
  lid.position.set(0, 1.08, 0.12);
  lid.rotation.x = 0.62;
  lap.add(lid);
  lid.add(
    mesh(new RoundedBoxGeometry(3.5, 2.25, 0.07, 4, 0.03), std("#2b2f38", { roughness: 0.5 }), 0, 1.12, 0),
  );
  const scr = mesh(
    new THREE.PlaneGeometry(3.32, 2.06),
    new THREE.MeshBasicMaterial({ map: st }),
    0,
    1.13,
    0.037,
    false,
  );
  lid.add(scr);
  // mug
  const mug = put("mug", 1.95, 1.7, 0.5, 0.62, 1.4),
    pts = [
      [0, 0],
      [0.4, 0],
      [0.46, 0.05],
      [0.48, 0.85],
      [0.45, 0.88],
      [0.42, 0.85],
      [0.41, 0.1],
      [0, 0.08],
    ].map(([a, b]) => new THREE.Vector2(a, b));
  const cream = std("#f7efe0", { roughness: 0.28 });
  cream.side = THREE.DoubleSide;
  mug.add(mesh(new THREE.LatheGeometry(pts, 48).rotateX(Math.PI / 2), cream));
  mug.add(mesh(new THREE.TorusGeometry(0.27, 0.065, 12, 28).rotateX(Math.PI / 2), cream, 0.52, 0, 0.45));
  mug.add(
    mesh(
      new THREE.CylinderGeometry(0.485, 0.482, 0.13, 48, 1, true).rotateX(Math.PI / 2),
      std("#d7352b", { roughness: 0.3, side: THREE.DoubleSide }),
      0,
      0,
      0.62,
    ),
  );
  const cof = mesh(
    new THREE.CircleGeometry(0.41, 40),
    std("#ffffff", {
      roughness: 0.15,
      map: canvas(256, 256, (g) => {
        const a = g.createRadialGradient(118, 118, 10, 128, 128, 128);
        a.addColorStop(0, "#a8653a");
        a.addColorStop(0.75, "#7e4322");
        a.addColorStop(1, "#54290f");
        g.fillStyle = a;
        g.fillRect(0, 0, 256, 256);
        g.strokeStyle = "rgba(240,205,160,.5)";
        g.lineWidth = 6;
        g.beginPath();
        for (let i = 0; i < 90; i++) {
          const q = i * 0.16;
          g.lineTo(128 + Math.cos(q) * i * 1.1, 128 + Math.sin(q) * i * 1.1);
        }
        g.stroke();
      }),
    }),
    0,
    0,
    0.72,
    false,
  );
  mug.add(cof);
  // pen
  const pen = put("pen", 1.55, -0.75, 1.15, 0.5, 0.4),
    red = std("#d7352b", { roughness: 0.3 }),
    gold = std("#d9a94a", { metalness: 0.6, roughness: 0.3 }),
    roll = new THREE.Group();
  roll.position.z = 0.08;
  pen.add(roll);
  roll.add(
    mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.5, 6), red),
    mesh(new THREE.ConeGeometry(0.075, 0.24, 6), std("#e7c08a"), 0, 0.87, 0),
    mesh(new THREE.ConeGeometry(0.028, 0.08, 6), std("#1f2536"), 0, 0.95, 0),
    mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 12), gold, 0, -0.8, 0),
    mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.13, 12), std("#e58b8b"), 0, -0.93, 0),
  );
  // notebook
  const nb = put("notebook", 1.95, -2.35, -0.22, 0.95, 1.2);
  nb.add(
    mesh(new RoundedBoxGeometry(1.7, 2.2, 0.2, 3, 0.04), std("#23413b", { roughness: 0.8 }), 0, 0, 0.1),
    mesh(new THREE.BoxGeometry(1.62, 2.12, 0.14), std("#fbf4e6"), 0.05, 0, 0.1),
  );
  nb.add(mesh(new THREE.BoxGeometry(0.06, 2.21, 0.215), std("#e8b04b"), 0.6, 0, 0.1));
  nb.add(
    mesh(
      new THREE.PlaneGeometry(1, 0.5),
      std("#ffffff", {
        map: canvas(256, 128, (g) => {
          g.fillStyle = "#fbf4e6";
          g.fillRect(0, 0, 256, 128);
          g.strokeStyle = "#d7352b";
          g.lineWidth = 6;
          g.strokeRect(9, 9, 238, 110);
          g.fillStyle = "#23413b";
          g.textAlign = "center";
          g.font = `600 46px ${ctx.font}`;
          g.fillText("Notes", 128, 80);
        }),
      }),
      -0.15,
      0.45,
      0.203,
      false,
    ),
  );
  // marbles, sugar, plant
  const mc = ["#2f7f86", "#e8a02b", "#d7352b", "#f3ead7"];
  mc.forEach((c, i) => {
    const g = put("ball", -0.9 - (i % 2) * 0.42, -1.35 - Math.floor(i / 2) * 0.4, 0, 0.16, 0.3);
    g.add(mesh(new THREE.SphereGeometry(0.16, 28, 20), std(c, { roughness: 0.12 }), 0, 0, 0.16));
  });
  const pot = put("plant", -2.5, -2.2, 0, 0.6, 2);
  pot.scale.setScalar(0.74);
  pot.add(
    mesh(
      new THREE.LatheGeometry(
        [
          [0, 0],
          [0.5, 0],
          [0.68, 0.8],
          [0.74, 0.8],
          [0.72, 0.95],
          [0.6, 0.95],
          [0.55, 0.7],
          [0, 0.7],
        ].map(([a, b]) => new THREE.Vector2(a, b)),
        36,
      ).rotateX(Math.PI / 2),
      std("#c8693f", { roughness: 0.9, side: THREE.DoubleSide }),
    ),
  );
  const r = rng(3),
    leaves: THREE.Mesh[] = [];
  const ls = new THREE.Shape();
  ls.moveTo(0, 0);
  ls.bezierCurveTo(0.34, 0.3, 0.32, 1.05, 0, 1.6);
  ls.bezierCurveTo(-0.32, 1.05, -0.34, 0.3, 0, 0);
  const lg = new THREE.ShapeGeometry(ls, 10),
    lp = lg.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setZ(i, -Math.pow(lp.getY(i), 2) * 0.3 + Math.abs(lp.getX(i)) * 0.35);
  lg.computeVertexNormals();
  for (let i = 0; i < 15; i++) {
    const l = mesh(
      lg,
      std(["#3f7a4d", "#5c9a56", "#2f6242"][i % 3], { side: THREE.DoubleSide, roughness: 0.6 }),
      0,
      0,
      0.8 + (i % 3) * 0.12,
    );
    l.rotation.set(0.35 + (i % 3) * 0.2, 0, i * 2.4 + r());
    l.scale.setScalar(0.75 + r() * 0.5);
    leaves.push(l);
    pot.add(l);
  }
  // steam
  const steam = Array.from({ length: 3 }, (_, i) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.7, 0.7),
      new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        map: canvas(64, 64, (g) => {
          const a = g.createRadialGradient(32, 32, 2, 32, 32, 32);
          a.addColorStop(0, "rgba(255,255,255,.55)");
          a.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = a;
          g.fillRect(0, 0, 64, 64);
        }),
      }),
    );
    mug.add(m);
    m.userData.i = i;
    return m;
  });
  let kind = 0,
    ct = 0,
    last = -1,
    held: Item | null = null;
  const w = new THREE.Vector3(),
    grab = new THREE.Vector3(),
    tgt = new THREE.Vector3(),
    roots = items.map((i) => i.g);
  const pick = (ray: THREE.Raycaster) => {
    const h = ray
      .intersectObjects([...roots, scr], true)
      .find(
        (a) =>
          (a.object as THREE.Mesh).geometry.type !== "PlaneGeometry" ||
          a.object === scr ||
          a.object.parent === ph,
      );
    if (!h) return null;
    if (h.object === scr) return "screen" as const;
    let q: THREE.Object3D | null = h.object;
    while (q && q.userData.i === undefined) q = q.parent;
    return q ? items[q.userData.i] : null;
  };
  return {
    scene,
    dist: 11.6,
    tilt: 0.6,
    yaw: -0.1,
    update(dt, t, rel) {
      if (!ctx.reduced) ct += dt * 0.16;
      if (ct > 1) {
        ct = 0;
        kind = (kind + 1) % 3;
      }
      const step = Math.floor(ct * 60) + kind * 100;
      if (step !== last && (ct < 0.68 || last < 0)) {
        last = step;
        drawChat(sg, 1000, 620, ctx.font, ctx.reduced ? 0.7 : ct, kind);
        st.needsUpdate = true;
      }
      const home = Math.abs(rel) > 0.13;
      for (const a of items) {
        const p = a.g.position;
        a.lift += ((a === held ? 0.22 : 0) - a.lift) * Math.min(1, dt * 14);
        if (a === held) {
          a.vx = (tgt.x - p.x) * 16;
          a.vy = (tgt.y - p.y) * 16;
        } else {
          const f = a.kind === "ball" ? 0.8 : 3.6;
          a.vx *= Math.exp(-f * dt);
          a.vy *= Math.exp(-f * dt);
        }
        if (a.kind === "phone" && home && a !== held) {
          p.x *= Math.exp(-9 * dt);
          p.y *= Math.exp(-9 * dt);
          a.g.rotation.z *= Math.exp(-9 * dt);
          a.vx = a.vy = 0;
          a.w = 0;
        }
        a.w *= Math.exp(-3 * dt);
        p.x += a.vx * dt;
        p.y += a.vy * dt;
        a.g.rotation.z += a.w * dt;
        p.z = 0.045 + a.lift;
        if (Math.abs(p.x) > 5) {
          p.x = clamp(p.x, -5, 5);
          a.vx *= -0.5;
        }
        if (Math.abs(p.y) > 3.4) {
          p.y = clamp(p.y, -3.4, 3.4);
          a.vy *= -0.5;
        }
        if (a.kind === "pen") {
          const c = Math.cos(a.g.rotation.z),
            s = Math.sin(a.g.rotation.z);
          roll.rotation.y += ((a.vx * c + a.vy * s) * dt) / 0.075;
        }
        if (a.kind === "ball") {
          a.g.children[0].rotation.x -= (a.vy * dt) / 0.16;
          a.g.children[0].rotation.y += (a.vx * dt) / 0.16;
        }
      }
      for (let i = 0; i < items.length; i++)
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i],
            b = items[j],
            dx = b.g.position.x - a.g.position.x,
            dy = b.g.position.y - a.g.position.y,
            d = Math.hypot(dx, dy) || 1,
            k = (a.r + b.r) * 0.86;
          if (d < k && a.lift < 0.12 && b.lift < 0.12) {
            const n = (k - d) / 2,
              nx = dx / d,
              ny = dy / d,
              rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            a.g.position.x -= nx * n;
            a.g.position.y -= ny * n;
            b.g.position.x += nx * n;
            b.g.position.y += ny * n;
            if (rv < 0) {
              const q = (-1.6 * rv) / (1 / a.m + 1 / b.m);
              a.vx -= (q / a.m) * nx;
              a.vy -= (q / a.m) * ny;
              b.vx += (q / b.m) * nx;
              b.vy += (q / b.m) * ny;
              if (rv < -0.8) ctx.sfx.tick();
              a.w += nx * ny;
              b.w -= nx * ny;
            }
          }
        }
      cof.rotation.z = t * 0.12;
      leaves.forEach((l, i) => {
        l.rotation.y = Math.sin(t * 0.8 + i) * 0.05;
      });
      steam.forEach((s, i) => {
        const u = (t * 0.22 + i / 3) % 1;
        s.position.set(Math.sin(t + i * 2) * 0.1, 0.05, 0.9 + u * 1.3);
        s.scale.setScalar(0.6 + u);
        (s.material as THREE.MeshBasicMaterial).opacity = Math.sin(u * Math.PI) * 0.6;
      });
    },
    probe: () => [
      ...items.map((a, i) => ({
        id: `${a.kind}:${i}`,
        p: a.g.position.clone().setZ(a.kind === "mug" ? 0.72 : 0.15),
        s: a.g.position.x + a.g.position.y,
      })),
      { id: "laptop", p: scr.localToWorld(new THREE.Vector3(0.5, -0.6, 0)), s: kind },
    ],
    hover(ray) {
      const h = pick(ray);
      return h === "screen" ? "pointer" : h ? "grab" : null;
    },
    down(ray) {
      const h = pick(ray);
      if (!h) return false;
      if (h === "screen") {
        kind = (kind + 1) % 3;
        ct = 0;
        ctx.sfx.pop();
        return true;
      }
      held = h;
      onPlane(ray, 0.2, w);
      grab.copy(h.g.position).sub(w);
      tgt.copy(h.g.position);
      ctx.sfx.pop();
      return true;
    },
    move(ray, dx) {
      if (!held || !onPlane(ray, 0.2, w)) return;
      tgt.copy(w).add(grab);
      held.w += dx * -0.012;
    },
    up() {
      if (held) ctx.sfx.thud();
      held = null;
    },
  };
}
