import * as THREE from "three";
import { clamp, rng } from "../../_shared/kit";
import { canvas, lights, mesh, std, type Ctx, type World } from "./util";

export const LINKS = ["Email", "Phone", "GitHub", "LinkedIn", "Resume"] as const;
export function atom(ctx: Ctx): World {
  const scene = new THREE.Scene(); scene.background = canvas(512, 512, (g) => { const a = g.createRadialGradient(256, 256, 20, 256, 256, 380); a.addColorStop(0, "#f2f9fa"); a.addColorStop(0.5, "#cfe2ea"); a.addColorStop(1, "#a9cbd9"); g.fillStyle = a; g.fillRect(0, 0, 512, 512); });
  lights(scene, { sky: "#ffffff", ground: "#8fb8cc", hemi: 1.8, sun: "#ffffff", power: 2.6, pos: [-5, 7, 8] });
  const r = rng(8), o = new THREE.Object3D();
  const root = new THREE.Group(); scene.add(root);
  // nucleus: 63 nucleons for copper-63, in ink and red
  const N = 63, nuc = new THREE.InstancedMesh(new THREE.SphereGeometry(0.215, 28, 20), std("#ffffff", { roughness: 0.32 }), N), col = new THREE.Color(), dirs: THREE.Vector3[] = [], disp = new Float32Array(N), dv = new Float32Array(N);
  for (let i = 0; i < N; i++) { const y = 1 - ((i + 0.5) / N) * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), R = i % 4 === 0 ? 0.34 : 0.62; dirs.push(new THREE.Vector3(Math.cos(a) * q * R, y * R, Math.sin(a) * q * R)); nuc.setColorAt(i, col.set(i % 2 ? "#1f2a44" : "#d7352b")); } root.add(nuc);
  // probability haze
  const P = 2600, pos = new Float32Array(P * 3); for (let i = 0; i < P; i++) { const rr = 1.2 + Math.abs((r() + r() + r()) / 1.5 - 1) * 3 + (i % 3) * 0.55, u = r() * 2 - 1, a = r() * 6.283, q = Math.sqrt(1 - u * u); pos.set([Math.cos(a) * q * rr, u * rr, Math.sin(a) * q * rr], i * 3); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3)); const haze = new THREE.Points(pg, new THREE.PointsMaterial({ color: "#3d6f8e", size: 0.032, transparent: true, opacity: 0.5, depthWrite: false })); root.add(haze);
  const cols = ["#d7352b", "#e8a02b", "#1f2a44", "#2f7f86", "#1f6d5a"], tags: NonNullable<World["tags"]> = [];
  const es = LINKS.map((id, i) => {
    const R = 1.55 + i * 0.34, plane = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.05 + Math.sin(i * 1.7) * 0.5, i * 0.62 - 1.1, i * 1.25)); const ring = mesh(new THREE.TorusGeometry(R, 0.013, 8, 140), std(cols[i], { roughness: 0.4 }), 0, 0, 0, false); ring.quaternion.copy(plane); root.add(ring);
    const g = mesh(new THREE.SphereGeometry(0.17, 32, 24), std(cols[i], { roughness: 0.18 }), 0, 0, 0, false), hit = new THREE.Mesh(new THREE.SphereGeometry(ctx.touch ? 0.42 : 0.3, 8, 8), new THREE.MeshBasicMaterial({ visible: false })); hit.userData.i = i; g.add(hit); scene.add(g); tags.push({ id, pos: g.position, show: false });
    const TN = 16, trail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 8), new THREE.MeshBasicMaterial({ color: cols[i], transparent: true, opacity: 0.35 }), TN); root.add(trail);
    return { g, hit, R, plane, a: i * 1.3, s: 0.42 - i * 0.045, k: 1, kv: 0, trail, TN, v: new THREE.Vector3(), p: new THREE.Vector3() };
  });
  let held = -1, hot = -1, sx = 0, sy = 0, vx = 0, vy = 0, spin = false; const w = new THREE.Vector3(), t0 = new THREE.Vector3(), pl = new THREE.Plane(), n = new THREE.Vector3(), orb = (e: (typeof es)[0], a: number, out: THREE.Vector3) => out.set(Math.cos(a) * e.R, Math.sin(a) * e.R, 0).applyQuaternion(e.plane);
  const hits = es.map((e) => e.hit); let ready = false;
  return {
    scene, dist: 11, tilt: 0.2, yaw: 0.1, tags,
    update(dt, t, rel) {
      if (!spin) { vx *= Math.exp(-1.4 * dt); vy *= Math.exp(-1.4 * dt); sx += vx * dt; sy += (vy + 0.06) * dt; } root.rotation.set(sx, sy, 0); root.updateMatrixWorld();
      for (let i = 0; i < N; i++) { dv[i] += -disp[i] * 120 * dt; dv[i] *= Math.exp(-4 * dt); disp[i] += dv[i] * dt; o.position.copy(dirs[i]).multiplyScalar(1 + disp[i] + Math.sin(t * 5 + i * 1.7) * 0.018); o.scale.setScalar(1); o.updateMatrix(); nuc.setMatrixAt(i, o.matrix); } nuc.instanceMatrix.needsUpdate = true; haze.rotation.y = t * 0.05;
      es.forEach((e, i) => {
        if (i !== held) { e.a += e.s * dt * (hot === i ? 0.12 : 1); orb(e, e.a, t0).applyMatrix4(root.matrixWorld); if (!ready) e.p.copy(t0); w.copy(t0).sub(e.p).multiplyScalar(70 * dt); e.v.add(w).multiplyScalar(Math.exp(-7 * dt)); e.p.addScaledVector(e.v, dt); if (e.v.lengthSq() < 0.6 && e.p.distanceToSquared(t0) < 0.03) e.p.lerp(t0, Math.min(1, dt * 12)); }
        e.kv += ((hot === i || held === i ? 1.5 : 1) - e.k) * 220 * dt; e.kv *= Math.exp(-9 * dt); e.k += e.kv * dt; e.g.position.copy(e.p); e.g.scale.setScalar(clamp(e.k, 0.4, 2)); tags[i].show = Math.abs(rel) < 0.14;
        for (let k = 0; k < e.TN; k++) { orb(e, e.a - (k + 1) * 0.05, o.position); o.scale.setScalar(1 - k / e.TN); o.updateMatrix(); e.trail.setMatrixAt(k, o.matrix); } e.trail.instanceMatrix.needsUpdate = true;
      }); ready = true;
    },
    hover(ray) { const h = ray.intersectObjects(hits)[0]?.object.userData.i as number | undefined; if (h !== undefined && h !== hot) ctx.sfx.ping(420 + h * 60); hot = h ?? -1; return h !== undefined ? "grab" : "grab"; },
    down(ray) { const h = ray.intersectObjects(hits)[0]; if (h) { held = h.object.userData.i; hot = held; n.copy(ray.ray.direction).negate(); pl.setFromNormalAndCoplanarPoint(n, es[held].p); return true; } if (ray.intersectObject(nuc).length) { for (let i = 0; i < N; i++) dv[i] += 5 + r() * 6; ctx.sfx.thud(); return true; } spin = true; vx = vy = 0; return true; },
    move(ray, dx, dy) { if (held >= 0) { if (ray.ray.intersectPlane(pl, w)) { es[held].p.copy(w); es[held].v.set(dx * 0.35, -dy * 0.35, 0); } } else if (spin) { sy += dx * 0.005; sx += dy * 0.005; vy = dx * 0.2; vx = dy * 0.2; } },
    up(m) { if (held >= 0) { if (m < 6) ctx.emit("link", LINKS[held]); else ctx.sfx.whoosh(); } held = -1; spin = false; },
  };
}
