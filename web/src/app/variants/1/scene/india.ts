import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { damp, rng } from "../../_shared/kit";
import { INDIA, INDORE, LAND } from "./geo";
import { canvas, lights, mesh, onPlane, softNoise, std, type Ctx, type World } from "./util";

const K = 0.255,
  P = (lon: number, lat: number): [number, number] => [(lon - INDORE[0]) * K * 0.93, (lat - INDORE[1]) * K];
export function india(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#8fc0bd");
  scene.fog = new THREE.Fog("#a9cfc6", 15, 30);
  lights(scene, {
    sky: "#fff6e2",
    ground: "#c98f4a",
    hemi: 1.7,
    sun: "#fff0cf",
    power: 2.6,
    pos: [-6, 5, 8],
    shadow: 7,
  });
  const noise = softNoise(21),
    r = rng(5);
  const shape = (p: number[]) => {
    const v: THREE.Vector2[] = [];
    for (let i = 0; i < p.length; i += 2) v.push(new THREE.Vector2(...P(p[i], p[i + 1])));
    const s = new THREE.Shape();
    const c = new THREE.CatmullRomCurve3(
      v.map((a) => new THREE.Vector3(a.x, a.y, 0)),
      true,
      "catmullrom",
      0.35,
    ).getPoints(v.length * 3);
    c.forEach((a, i) => (i ? s.lineTo(a.x, a.y) : s.moveTo(a.x, a.y)));
    return s;
  };
  const S = 26,
    sea = canvas(768, 768, (g, w) => {
      const im = g.createImageData(w, w);
      for (let y = 0; y < w; y++)
        for (let x = 0; x < w; x++) {
          const n = noise(x / 68, y / 68, 4),
            b = (n * 13) % 1 < 0.08 ? 14 : 0,
            i = (y * w + x) * 4;
          im.data[i] = 118 + n * 40 + b;
          im.data[i + 1] = 178 + n * 30 + b;
          im.data[i + 2] = 180 + n * 22 + b;
          im.data[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
      g.strokeStyle = "rgba(255,255,255,.2)";
      g.lineWidth = 1;
      for (let i = 0; i <= 12; i++) {
        g.beginPath();
        g.moveTo(i * 64, 0);
        g.lineTo(i * 64, w);
        g.moveTo(0, i * 64);
        g.lineTo(w, i * 64);
        g.stroke();
      }
    });
  scene.add(
    mesh(new THREE.PlaneGeometry(S, S), std("#ffffff", { map: sea, roughness: 0.45 }), 0, 0, 0, false),
  );
  const earthy = (a: number[], b: number[], bands: number) =>
    canvas(768, 768, (g, w) => {
      const im = g.createImageData(w, w);
      for (let y = 0; y < w; y++)
        for (let x = 0; x < w; x++) {
          const n = noise(x / 45, y / 45, 4),
            q = Math.floor(n * bands) / bands,
            e = (n * bands) % 1 < 0.09 ? -20 : 0,
            i = (y * w + x) * 4;
          for (let k = 0; k < 3; k++) im.data[i + k] = a[k] + (b[k] - a[k]) * q * 1.15 + e + n * 10;
          im.data[i + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    });
  const uv = (g: THREE.BufferGeometry, k = 11) => {
    const p = g.attributes.position,
      u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / k + 0.5, p.getY(i) / k + 0.5);
    return g;
  };
  const asia = uv(new THREE.ExtrudeGeometry(shape(LAND[2]), { depth: 0.08, bevelEnabled: false }), 14);
  scene.add(
    mesh(
      asia,
      std("#ffffff", { map: earthy([214, 196, 150], [184, 164, 116], 7), roughness: 0.95 }),
      0,
      0,
      0,
    ),
  );
  const lanka = uv(new THREE.ExtrudeGeometry(shape(LAND[6]), { depth: 0.12, bevelEnabled: false }));
  scene.add(mesh(lanka, std("#cdb679", { roughness: 0.95 })));
  const TOP = 0.34,
    ig = uv(
      new THREE.ExtrudeGeometry(shape(INDIA), {
        depth: TOP - 0.05,
        bevelEnabled: true,
        bevelSize: 0.03,
        bevelThickness: 0.05,
        bevelSegments: 3,
      }),
    );
  const tex = earthy([236, 178, 84], [188, 104, 44], 9);
  scene.add(mesh(ig, [std("#ffffff", { map: tex, roughness: 0.9 }), std("#a2592a", { roughness: 0.9 })]));

  // mountains along the northern arc
  const cone = new THREE.ConeGeometry(0.21, 0.4, 6).rotateX(Math.PI / 2).translate(0, 0, 0.2),
    cap = new THREE.ConeGeometry(0.09, 0.17, 6).rotateX(Math.PI / 2).translate(0, 0, 0.318);
  const M = 130,
    rock = new THREE.InstancedMesh(cone, std("#a5774e", { roughness: 1, flatShading: true }), M),
    snow = new THREE.InstancedMesh(cap, std("#fffdf6", { roughness: 0.8, flatShading: true }), M);
  const arc = new THREE.CatmullRomCurve3(
    [
      [73.5, 36.2],
      [77.5, 34],
      [79.5, 31],
      [83, 29],
      [87, 28],
      [91, 28.3],
      [96, 29],
    ].map(([a, b]) => new THREE.Vector3(...P(a, b), 0)),
  );
  const o = new THREE.Object3D();
  for (let i = 0; i < M; i++) {
    const p = arc.getPoint(i / M),
      s = 0.5 + r() * 1.05;
    o.position.set(p.x + (r() - 0.5) * 0.5, p.y + (r() - 0.35) * 0.8, 0.1);
    o.rotation.set(0, 0, r() * 6);
    o.scale.set(s, s, s * (0.8 + r() * 0.7));
    o.updateMatrix();
    rock.setMatrixAt(i, o.matrix);
    snow.setMatrixAt(i, o.matrix);
  }
  rock.castShadow = rock.receiveShadow = true;
  scene.add(rock, snow);

  // hubs, lanes and parcels
  const pts = [
    [72.9, 19.1],
    [77.2, 28.6],
    [77.6, 13],
    [88.3, 22.6],
    [80.2, 13.1],
    [78.5, 17.4],
    [72.6, 23],
    [85.1, 25.6],
    [55.3, 25.2],
    [103.8, 1.4],
    [91.7, 26.1],
    [76.3, 10],
  ].map(([a, b]) => new THREE.Vector3(...P(a, b), TOP));
  pts[8].z = pts[9].z = 0.1;
  const heads: THREE.Mesh[] = [],
    amp = pts.map(() => 0),
    vel = pts.map(() => 0);
  pts.forEach((p, i) => {
    const g = mesh(
      new RoundedBoxGeometry(0.24, 0.24, 0.16, 3, 0.03),
      std(i === 0 ? "#d7352b" : "#fff4dc"),
      p.x,
      p.y,
      p.z + 0.08,
    );
    g.userData.i = i;
    const roof = mesh(
      new THREE.BoxGeometry(0.28, 0.1, 0.03),
      std(i === 0 ? "#8f1f18" : "#27324a"),
      0,
      0,
      0.09,
    );
    g.add(roof);
    heads.push(g);
    scene.add(g);
  });
  const lanes: { c: THREE.QuadraticBezierCurve3; a: number; b: number }[] = [];
  for (const [a, b] of [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 5],
    [1, 3],
    [1, 7],
    [2, 4],
    [2, 5],
    [6, 1],
    [0, 8],
    [4, 9],
    [3, 10],
    [0, 11],
    [6, 0],
    [5, 3],
    [8, 1],
  ]) {
    const m = pts[a].clone().add(pts[b]).multiplyScalar(0.5);
    m.z += 0.5 + pts[a].distanceTo(pts[b]) * 0.42;
    const c = new THREE.QuadraticBezierCurve3(pts[a], m, pts[b]);
    lanes.push({ c, a, b });
    scene.add(mesh(new THREE.TubeGeometry(c, 36, 0.013, 5), std("#d7352b", { roughness: 0.5 })));
  }
  const PN = 150,
    parcels = new THREE.InstancedMesh(new RoundedBoxGeometry(0.11, 0.11, 0.08, 1, 0.012), std("#ffffff"), PN);
  parcels.castShadow = true;
  const st = Array.from({ length: PN }, (_, i) => ({
      l: i % lanes.length,
      t: r(),
      s: 0.1 + r() * 0.12,
      on: i < 90,
    })),
    col = new THREE.Color();
  for (let i = 0; i < PN; i++)
    parcels.setColorAt(i, col.set(["#c98d4e", "#fff0cf", "#e8b04b", "#d7352b"][i % 4]));
  scene.add(parcels);
  // a few boats
  const boats: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(0.3, 0.09, 0.07), std("#27324a"), 0, 0, 0.05));
    for (let k = 0; k < 4; k++)
      g.add(
        mesh(
          new THREE.BoxGeometry(0.055, 0.07, 0.06),
          std(["#d7352b", "#e8b04b", "#fff4dc"][(i + k) % 3]),
          -0.08 + k * 0.06,
          0,
          0.11,
        ),
      );
    boats.push(g);
    scene.add(g);
  }
  const v = new THREE.Vector3(),
    w = new THREE.Vector3();
  let hot = -1;
  const pick = (ray: THREE.Raycaster) => {
    if (!onPlane(ray, TOP + 0.08, w)) return -1;
    let b = -1,
      d = ctx.touch ? 0.5 : 0.32;
    pts.forEach((p, i) => {
      const q = Math.hypot(p.x - w.x, p.y - w.y);
      if (q < d) {
        d = q;
        b = i;
      }
    });
    return b;
  };
  return {
    scene,
    dist: 11.5,
    tilt: 0.62,
    yaw: 0.12,
    update(dt, t) {
      for (let i = 0; i < PN; i++) {
        const s = st[i];
        if (s.on && !(ctx.reduced && i < 90)) s.t += s.s * dt;
        if (s.t > 1) {
          s.t = 0;
          vel[lanes[s.l].b] += 1.4;
          if (i >= 90) s.on = false;
        }
        lanes[s.l].c.getPoint(s.t, v);
        o.position.copy(v);
        o.rotation.set(t + i, t * 0.7 + i, 0);
        o.scale.setScalar(s.on ? Math.min(1, s.t * 10, (1 - s.t) * 10) : 0);
        o.updateMatrix();
        parcels.setMatrixAt(i, o.matrix);
      }
      parcels.instanceMatrix.needsUpdate = true;
      heads.forEach((h, i) => {
        vel[i] += ((hot === i ? 0.5 : 0) - amp[i]) * 220 * dt;
        vel[i] *= Math.exp(-8 * dt);
        amp[i] += vel[i] * dt;
        h.scale.set(1 + amp[i] * 0.4, 1 + amp[i] * 0.4, Math.max(0.4, 1 + amp[i]));
      });
      boats.forEach((b, i) => {
        const a = t * 0.05 + i * 0.9,
          e = i % 2 ? 1 : -1;
        b.position.set(
          e > 0 ? 3.2 + Math.sin(a) * 1 + i * 0.12 : -3 - i * 0.3 + Math.sin(a) * 0.7,
          -2.2 + Math.cos(a) * 1.3 - i * 0.1,
          0.01 + Math.sin(t * 1.3 + i) * 0.012,
        );
        b.rotation.z = Math.atan2(-Math.sin(a) * 1.3, Math.cos(a));
      });
    },
    hover(ray) {
      const h = pick(ray);
      if (h !== hot && h >= 0) ctx.sfx.tick();
      hot = h;
      return h >= 0 ? "pointer" : null;
    },
    probe: () =>
      pts.map((p, i) => ({
        id: `depot:${i}`,
        p: p.clone().setZ(p.z + 0.08),
        s: st.filter((a) => a.on).length,
      })),
    down(ray) {
      const h = pick(ray);
      if (h < 0) return false;
      vel[h] -= 9;
      ctx.sfx.thud();
      let n = 0;
      const out = lanes.map((l, i) => (l.a === h || l.b === h ? i : -1)).filter((i) => i >= 0);
      for (let i = 90; i < PN && n < 18; i++)
        if (!st[i].on) {
          st[i].on = true;
          st[i].l = out[n % out.length];
          st[i].t = 0.001;
          st[i].s = 0.25 + damp(0, 1, n * 0.03, 1) * 0.5;
          n++;
        }
      return true;
    },
  };
}
