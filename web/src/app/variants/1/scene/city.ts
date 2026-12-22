import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "../../_shared/kit";
import { canvas, lights, mesh, std, type Ctx, type World } from "./util";

export function city(ctx: Ctx): World {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#6f5f8c"); scene.fog = new THREE.Fog("#7d6690", 11.5, 23);
  lights(scene, { sky: "#a9b6ee", ground: "#3d4a7d", hemi: 1.5, sun: "#ff9a58", power: 2.5, pos: [-8, 3, 4.2], shadow: 8, soft: 3 });
  const r = rng(77), N = 21, C = 0.86, ext = (N * C) / 2, T = 2048;
  const roadAt = (i: number) => i % 3 === 0;
  const ground = canvas(T, T, (g) => {
    g.fillStyle = "#3b4869"; g.fillRect(0, 0, T, T); const c = T / N;
    for (let i = 0; i <= N; i++) { const w = roadAt(i) ? 34 : 15; g.fillStyle = "#27324a"; g.fillRect(i * c - w / 2, 0, w, T); g.fillRect(0, i * c - w / 2, T, w); }
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i <= N; i++) for (let j = 0; j < N * 2; j++) for (const s of [0, 1]) { const x = s ? i * c : (j + 0.5) * c * 0.5, y = s ? (j + 0.5) * c * 0.5 : i * c, R = roadAt(i) ? 58 : 34, a = g.createRadialGradient(x, y, 0, x, y, R); a.addColorStop(0, "rgba(255,186,84,.62)"); a.addColorStop(1, "rgba(255,150,50,0)"); g.fillStyle = a; g.fillRect(x - R, y - R, R * 2, R * 2); }
    g.globalCompositeOperation = "source-over"; g.strokeStyle = "rgba(255,240,205,.6)"; g.lineWidth = 2; g.setLineDash([12, 12]);
    for (let i = 0; i <= N; i += 3) { g.beginPath(); g.moveTo(i * c, 0); g.lineTo(i * c, T); g.moveTo(0, i * c); g.lineTo(T, i * c); g.stroke(); }
  });
  scene.add(mesh(new THREE.PlaneGeometry(N * C, N * C), std("#ffffff", { map: ground, roughness: 0.9, emissive: "#ffffff", emissiveMap: ground, emissiveIntensity: 0.6 }), 0, 0, 0, false));
  scene.add(mesh(new THREE.PlaneGeometry(90, 90), std("#46476b", { roughness: 1 }), 0, 0, -0.03, false));
  const win = canvas(256, 256, (g) => { g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) { g.fillStyle = r() < 0.5 ? "#8a6a52" : "#7b86a4"; g.fillRect(9 + x * 50, 9 + y * 42, 32, 24); } });
  const glow = canvas(256, 256, (g) => { g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) if (r() < 0.42) { g.fillStyle = r() < 0.75 ? "#ffc465" : "#ffe7b8"; g.fillRect(9 + x * 50, 9 + y * 42, 32, 24); } });
  // box standing on z = 0 with windows upright on each side
  const face = (rz: number) => new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2).translate(0, -0.5, 0.5).rotateZ(rz);
  const sides = mergeGeometries([0, 1, 2, 3].map((k) => face((k * Math.PI) / 2)))!, top = new THREE.PlaneGeometry(1, 1).translate(0, 0, 1);
  const tank = mergeGeometries([new THREE.BoxGeometry(0.26, 0.26, 0.2).translate(0.2, 0.2, 0.1), new THREE.CylinderGeometry(0.09, 0.09, 0.22, 10).rotateX(Math.PI / 2).translate(-0.22, -0.15, 0.13)])!;
  type B = { x: number; y: number; w: number; d: number; h: number; z: number; v: number; rz: number }; const bs: B[] = [], trees: [number, number, number][] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const cx = -ext + (i + 0.5) * C, cy = -ext + (j + 0.5) * C, mid = Math.hypot(cx, cy); if (i === 10 && j === 10) continue;
    if ((i > 13 && i < 17 && j > 10 && j < 14) || r() < 0.06) { for (let k = 0; k < 9; k++) trees.push([cx + (r() - 0.5) * 0.7, cy + (r() - 0.5) * 0.7, 0.6 + r() * 0.7]); continue; }
    const n = r() < 0.35 ? 1 : 2;
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const s = (C - 0.24) / n, h = (0.25 + r() * 0.55 + (r() < 0.1 ? 0.8 : 0)) * (mid < 2 ? 0.7 : 1); bs.push({ x: cx + (a - (n - 1) / 2) * s, y: cy + (b - (n - 1) / 2) * s, w: s * (0.78 + r() * 0.16), d: s * (0.78 + r() * 0.16), h, z: 1, v: 0, rz: 0 }); }
    if (r() < 0.6) trees.push([cx + C * 0.4, cy + (r() - 0.5) * 0.5, 0.4 + r() * 0.3]);
  }
  const cols = ["#c9b9c6", "#b98a86", "#a97f98", "#8d9dc4", "#d8cbd0", "#7f9bab", "#c99a72", "#9a90bb"], col = new THREE.Color();
  const wall = new THREE.InstancedMesh(sides, std("#ffffff", { map: win, emissive: "#ffffff", emissiveMap: glow, emissiveIntensity: 1.05, side: THREE.DoubleSide }), bs.length), roof = new THREE.InstancedMesh(top, std("#ffffff", { roughness: 0.95 }), bs.length), tk = new THREE.InstancedMesh(tank, std("#8c93b8"), bs.length);
  const o = new THREE.Object3D();
  const place = (i: number) => { const b = bs[i]; o.position.set(b.x, b.y, 0); o.rotation.set(0, 0, b.rz); o.scale.set(b.w, b.d, Math.max(0.05, b.h * b.z)); o.updateMatrix(); wall.setMatrixAt(i, o.matrix); roof.setMatrixAt(i, o.matrix); o.position.z = b.h * b.z; o.scale.set(b.w, b.d, 0.5); o.updateMatrix(); tk.setMatrixAt(i, o.matrix); };
  bs.forEach((_, i) => { place(i); col.set(cols[Math.floor(r() * cols.length)]); wall.setColorAt(i, col); roof.setColorAt(i, col.clone().lerp(new THREE.Color(i % 9 === 0 ? "#d9774f" : "#5a6796"), 0.6)); });
  for (const m of [wall, roof, tk]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  const leaf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.15, 1).scale(1, 1, 1.15).translate(0, 0, 0.18), std("#4f7a52", { roughness: 1, flatShading: true }), trees.length); trees.forEach(([x, y, s], i) => { o.position.set(x, y, 0); o.rotation.set(0, 0, i); o.scale.setScalar(s); o.updateMatrix(); leaf.setMatrixAt(i, o.matrix); leaf.setColorAt(i, col.set(["#a8c274", "#86ab66", "#c9c46e"][i % 3])); }); leaf.castShadow = true; scene.add(leaf);
  // the rooftop we fall into
  const home = new THREE.Group(); home.add(mesh(new THREE.BoxGeometry(0.62, 0.62, 0.5), std("#fff1d2"), 0, 0, 0.25)); home.add(mesh(new THREE.PlaneGeometry(0.56, 0.56), std("#ffdf9e", { emissive: "#ffb648", emissiveIntensity: 0.55 }), 0, 0, 0.505, false));
  for (const [x, y, w, d] of [[0, 0.3, 0.62, 0.03], [0, -0.3, 0.62, 0.03], [0.3, 0, 0.03, 0.62], [-0.3, 0, 0.03, 0.62]]) home.add(mesh(new THREE.BoxGeometry(w, d, 0.09), std("#d7352b"), x, y, 0.54)); scene.add(home);
  // traffic
  const CN = 130, cars = new THREE.InstancedMesh(mergeGeometries([new THREE.BoxGeometry(0.13, 0.06, 0.045).translate(0, 0, 0.03), new THREE.BoxGeometry(0.07, 0.052, 0.035).translate(-0.01, 0, 0.065)])!, std("#ffffff"), CN), beams = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.12).translate(0.2, 0, 0.012), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: canvas(64, 32, (g) => { const a = g.createLinearGradient(0, 0, 64, 0); a.addColorStop(0, "rgba(255,236,190,.95)"); a.addColorStop(1, "rgba(255,220,150,0)"); g.fillStyle = a; g.beginPath(); g.moveTo(0, 12); g.lineTo(64, 0); g.lineTo(64, 32); g.lineTo(0, 20); g.fill(); }) }), CN);
  const cs = Array.from({ length: CN }, (_, i) => ({ ax: i % 2, l: -ext + Math.floor(r() * (N / 3 + 1)) * 3 * C, p: (r() - 0.5) * 2 * ext, s: 0.35 + r() * 0.5, d: r() < 0.5 ? 1 : -1 }));
  for (let i = 0; i < CN; i++) cars.setColorAt(i, col.set(["#f4c430", "#fff4dc", "#d7352b", "#3c6e71"][i % 4])); scene.add(cars, beams);
  // kites on strings above the roofs
  const kites = Array.from({ length: 6 }, (_, i) => { const s = new THREE.Shape(); s.moveTo(0, 0.2); s.lineTo(0.16, 0); s.lineTo(0, -0.24); s.lineTo(-0.16, 0); const k = mesh(new THREE.ShapeGeometry(s), std(["#d7352b", "#e8b04b", "#fff4dc", "#3c8f8a", "#e0578a", "#f07c2e"][i], { side: THREE.DoubleSide }), 0, 0, 2); k.userData = { x: -2.6 + r() * 6.4, y: -1.8 + r() * 4.4, z: 1.7 + r() * 0.7, vx: 0, vy: 0, ox: 0, oy: 0 }; scene.add(k); return k; });
  const active = new Set<number>(); let hot = -1, held: THREE.Mesh | null = null; const hp = new THREE.Vector3(), pl = new THREE.Plane();
  const pick = (ray: THREE.Raycaster) => { const h = ray.intersectObject(wall)[0] ?? null, q = ray.intersectObject(roof)[0] ?? null; const b = !h ? q : !q ? h : h.distance < q.distance ? h : q; return b?.instanceId ?? -1; };
  return {
    scene, dist: 11, tilt: 0.78, yaw: -0.35,
    update(dt, t) {
      if (active.size) { active.forEach((i) => { const b = bs[i]; b.v += (1 - b.z) * 190 * dt; b.v *= Math.exp(-6 * dt); b.z += b.v * dt; b.rz = (b.z - 1) * 0.35; if (Math.abs(b.v) < 0.01 && Math.abs(1 - b.z) < 0.003) { b.z = 1; b.rz = 0; active.delete(i); } place(i); }); wall.instanceMatrix.needsUpdate = roof.instanceMatrix.needsUpdate = tk.instanceMatrix.needsUpdate = true; }
      cs.forEach((c, i) => { c.p += c.s * c.d * dt; if (Math.abs(c.p) > ext) c.p = -c.d * ext; const off = -0.05 * c.d; o.scale.setScalar(1); if (c.ax) { o.position.set(c.p, c.l + off, 0.01); o.rotation.set(0, 0, c.d > 0 ? 0 : Math.PI); } else { o.position.set(c.l - off, c.p, 0.01); o.rotation.set(0, 0, (c.d * Math.PI) / 2); } o.updateMatrix(); cars.setMatrixAt(i, o.matrix); beams.setMatrixAt(i, o.matrix); });
      cars.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true;
      kites.forEach((k, i) => { const u = k.userData; if (k !== held) { u.vx += -u.ox * 14 * dt; u.vy += -u.oy * 14 * dt; u.vx *= Math.exp(-1.6 * dt); u.vy *= Math.exp(-1.6 * dt); u.ox += u.vx * dt; u.oy += u.vy * dt; } k.position.set(u.x + u.ox + Math.sin(t * 0.7 + i * 2) * 0.25, u.y + u.oy + Math.cos(t * 0.9 + i) * 0.18, u.z + Math.sin(t + i) * 0.08); k.rotation.set(0.35 + Math.sin(t * 1.4 + i) * 0.25, u.vx * 0.12, Math.sin(t * 1.1 + i) * 0.4 - u.vx * 0.2); });
    },
    hover(ray) { if (ray.intersectObjects(kites).length) return "grab"; const h = pick(ray); if (h !== hot && h >= 0) { bs[h].v += 1.6; active.add(h); } hot = h; return h >= 0 ? "pointer" : null; },
    down(ray) { const k = ray.intersectObjects(kites)[0]; if (k) { held = k.object as THREE.Mesh; pl.set(new THREE.Vector3(0, 0, 1), -held.position.z); ctx.sfx.whoosh(); return true; } const h = pick(ray); if (h < 0) return false; bs.forEach((b, i) => { const d = Math.hypot(b.x - bs[h].x, b.y - bs[h].y); if (d < 1.5) { b.v -= 9 * (1 - d / 1.5); active.add(i); } }); ctx.sfx.thud(); return true; },
    move(ray, dx, dy) { if (!held || !ray.ray.intersectPlane(pl, hp)) return; const u = held.userData; u.ox = hp.x - u.x; u.oy = hp.y - u.y; u.vx = dx * 0.35; u.vy = -dy * 0.35; },
    up() { held = null; },
  };
}
