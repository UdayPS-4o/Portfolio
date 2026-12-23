import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { rng } from "../../_shared/kit";
import { SKILLS } from "../../_shared/content";
import { canvas, lights, std, type Ctx, type World } from "./util";

export const GROUP_COLORS: Record<string, [string, string]> = {
  frontend: ["#d7352b", "#ffffff"],
  backend: ["#27324a", "#fff6e0"],
  data: ["#1f6d5a", "#ffffff"],
  cloud: ["#fff6e0", "#27324a"],
  ai: ["#f2b632", "#27324a"],
};
export function wire(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#ffe3b0");
  scene.fog = new THREE.Fog("#ffe3b0", 9, 44);
  lights(scene, {
    sky: "#fff4dc",
    ground: "#b4532a",
    hemi: 1.5,
    sun: "#fff0c8",
    power: 1.6,
    pos: [-3, 6, 8],
  });
  const end = new THREE.PointLight("#fff2c4", 260, 40, 1.7);
  end.position.set(0, 0, -14);
  scene.add(end);
  const r = rng(31),
    o = new THREE.Object3D(),
    col = new THREE.Color(),
    RAD = 3.7,
    LEN = 46;
  // copper lattice: rings of atoms, staggered like a real crystal face
  const per = 26,
    rings = 46,
    wall = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.47, 14, 9),
      std("#ffffff", { metalness: 0.42, roughness: 0.34 }),
      per * rings,
    );
  wall.frustumCulled = false;
  for (let i = 0; i < rings; i++)
    for (let j = 0; j < per; j++) {
      const a = ((j + (i % 2) * 0.5) / per) * Math.PI * 2,
        R = RAD + (r() - 0.5) * 0.3;
      o.position.set(Math.cos(a) * R, Math.sin(a) * R, 9.5 - i * 0.82);
      o.scale.setScalar(0.94 + r() * 0.14);
      o.updateMatrix();
      const k = i * per + j;
      wall.setMatrixAt(k, o.matrix);
      wall.setColorAt(k, col.set(["#d97a3f", "#e58a4b", "#c9652f", "#eda05e"][Math.floor(r() * 4)]));
    }
  scene.add(wall);
  const shell = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.2, 80, 40, 1, true).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#a8481f", side: THREE.BackSide }),
  );
  scene.add(shell);
  const sunTex = canvas(256, 256, (g) => {
      const a = g.createRadialGradient(128, 128, 4, 128, 128, 128);
      a.addColorStop(0, "#ffffff");
      a.addColorStop(0.35, "rgba(255,244,205,.95)");
      a.addColorStop(1, "rgba(255,220,150,0)");
      g.fillStyle = a;
      g.fillRect(0, 0, 256, 256);
    }),
    sunM = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 22),
      new THREE.MeshBasicMaterial({ map: sunTex, transparent: true, fog: false, depthWrite: false }),
    );
  sunM.position.z = -34;
  scene.add(sunM);
  // free electrons streaking by
  const EN = 170,
    el = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.035, 8, 6).scale(1, 1, 9),
      new THREE.MeshBasicMaterial({ color: "#fffbe8" }),
      EN,
    );
  el.frustumCulled = false;
  const es = Array.from({ length: EN }, () => ({
    a: r() * 6.28,
    d: 2.75 + r() * 0.65,
    z: r() * LEN,
    s: 6 + r() * 10,
  }));
  scene.add(el);
  type Pk = {
    g: THREE.Group;
    group: string;
    a: number;
    d: number;
    z: number;
    vx: number;
    vy: number;
    ox: number;
    oy: number;
    sx: number;
    sy: number;
    spin: number;
  };
  const packs: Pk[] = [],
    hits: THREE.Mesh[] = [];
  const all = SKILLS.flatMap((s) => s.items.map((t) => ({ g: s.id, t }))),
    order = all.map((_, i) => all[(i * 13) % all.length]);
  order.forEach(({ g: gid, t }, i) => {
    const [bg, fg] = GROUP_COLORS[gid],
      tw = Math.min(3, 0.9 + t.length * 0.105),
      h = 0.52,
      tx = canvas(Math.round(tw * 220), Math.round(h * 220), (q, w, hh) => {
        q.fillStyle = bg;
        q.fillRect(0, 0, w, hh);
        q.fillStyle = fg;
        q.textAlign = "center";
        q.textBaseline = "middle";
        let s = 62;
        do {
          q.font = `600 ${s}px ${ctx.font}`;
          s -= 2;
        } while (q.measureText(t).width > w - 40);
        q.fillText(t, w / 2, hh / 2 + 4);
      });
    const g = new THREE.Group(),
      b = new THREE.Mesh(
        new RoundedBoxGeometry(tw + 0.1, h + 0.1, 0.34, 2, 0.08),
        std(bg, { roughness: 0.4 }),
      ),
      f = new THREE.Mesh(new THREE.PlaneGeometry(tw, h), new THREE.MeshBasicMaterial({ map: tx, fog: true }));
    f.position.z = 0.172;
    g.add(b, f);
    b.userData.i = i;
    hits.push(b);
    scene.add(g);
    packs.push({
      g,
      group: gid,
      a: 0,
      d: 2,
      z: (i / order.length) * 32,
      vx: 0,
      vy: 0,
      ox: 0,
      oy: 0,
      sx: 0,
      sy: 0,
      spin: 0,
    });
  });
  // names stream past where they can be read whole: right of the card on a wide window, on both sides of the next world otherwise
  let far = 36,
    size = 1;
  const layout = (free: boolean) => {
    far = free ? 32.4 : 33.4;
    size = free ? 0.84 : 1;
    packs.forEach((p, i) => {
      const u = free ? [0, 1, -1][(i >> 1) % 3] + (i % 2) * 0.3 - 0.15 : [0, 0.5, -1, 1, -0.5][i % 5] * 1.02;
      p.a = free ? (i % 2 ? Math.PI : 0) + u * 0.78 : u * 1.16 + 0.02;
      p.d = free ? 1.75 + (i % 3) * 0.12 : 1.95 + (i % 3) * 0.2;
    });
  };
  layout(false);
  let sel = "",
    held: Pk | null = null,
    hot = -1;
  const w = new THREE.Vector3(),
    pl = new THREE.Plane(),
    n = new THREE.Vector3(0, 0, 1);
  const pick = (ray: THREE.Raycaster) =>
    ray.intersectObjects(hits)[0]?.object.userData.i as number | undefined;
  return {
    scene,
    dist: 11,
    tilt: 0.05,
    yaw: 0.07,
    layout,
    update(dt, t, rel) {
      es.forEach((e, i) => {
        e.z += ctx.reduced ? 0 : e.s * dt;
        if (e.z > LEN) e.z -= LEN;
        o.position.set(Math.cos(e.a) * e.d, Math.sin(e.a) * e.d, e.z - 35);
        o.scale.setScalar(1);
        o.updateMatrix();
        el.setMatrixAt(i, o.matrix);
      });
      el.instanceMatrix.needsUpdate = true;
      const slow = Math.abs(rel) < 0.12 ? 0.75 : 1.5;
      packs.forEach((p, i) => {
        if (p !== held) {
          p.z += ctx.reduced ? 0 : dt * slow * (i === hot ? 0.25 : 1);
          p.vx += -p.ox * 5 * dt;
          p.vy += -p.oy * 5 * dt;
          p.vx *= Math.exp(-1.1 * dt);
          p.vy *= Math.exp(-1.1 * dt);
          p.ox += p.vx * dt;
          p.oy += p.vy * dt;
          const rr = Math.hypot(Math.cos(p.a) * p.d + p.ox, Math.sin(p.a) * p.d + p.oy);
          if (rr > 2.9) {
            p.vx *= -0.6;
            p.vy *= -0.6;
            p.ox *= 0.97;
            p.oy *= 0.97;
            ctx.sfx.tick();
          }
        }
        if (p.z > far) {
          p.z -= far;
          p.ox = p.oy = p.vx = p.vy = 0;
        }
        const hi = sel && sel === p.group;
        p.spin *= Math.exp(-1.6 * dt);
        p.g.position.set(Math.cos(p.a) * p.d + p.ox, Math.sin(p.a) * p.d + p.oy, p.z - 31);
        p.g.rotation.set(
          Math.sin(t + i) * 0.08 + p.vy * 0.12 + p.sx,
          Math.cos(t * 0.8 + i) * 0.12 - p.vx * 0.12 + p.sy,
          Math.sin(t * 0.6 + i * 2) * 0.07,
        );
        p.sy += p.spin * dt;
        if (Math.abs(p.spin) < 1) p.sy += (Math.round(p.sy / 6.283) * 6.283 - p.sy) * Math.min(1, dt * 4);
        const s =
          size * (sel ? (hi ? 1.18 : 0.72) : 1) * Math.min(1, p.z / 3) * Math.min(1, (far - p.z) * 0.8);
        p.g.scale.setScalar(Math.max(0.001, s));
      });
      wall.position.z = ((t * 0.9) % 1.64) - 0.8;
    },
    probe: () =>
      packs.map((p) => ({ id: p.group, p: p.g.position.clone(), s: p.g.scale.x > 0.5 ? p.spin : NaN })),
    hover(ray) {
      const h = pick(ray);
      if (h !== undefined && h !== hot) ctx.sfx.tick();
      hot = h ?? -1;
      return h !== undefined ? "grab" : null;
    },
    down(ray) {
      const h = pick(ray);
      if (h === undefined) return false;
      held = packs[h];
      pl.set(n, -held.g.position.z);
      ctx.sfx.pop();
      return true;
    },
    move(ray, dx, dy) {
      if (!held || !ray.ray.intersectPlane(pl, w)) return;
      held.ox = w.x - Math.cos(held.a) * held.d;
      held.oy = w.y - Math.sin(held.a) * held.d;
      held.vx = held.vx * 0.4 + dx * 0.25;
      held.vy = held.vy * 0.4 - dy * 0.25;
    },
    up() {
      if (held) {
        held.spin = (held.vx >= 0 ? 1 : -1) * Math.min(16, 5 + Math.hypot(held.vx, held.vy) * 2);
        ctx.sfx.whoosh();
      }
      held = null;
    },
    select(id) {
      sel = sel === id ? "" : id;
      ctx.sfx.pop();
      ctx.emit("skill", sel);
    },
  };
}
