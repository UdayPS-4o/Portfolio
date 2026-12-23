import * as THREE from "three";
import { clamp, damp, rng, smooth } from "../../_shared/kit";
import { CITIES, INDIA, LAND } from "./geo";
import { canvas, softNoise, std, type Ctx, type World } from "./util";

const R = 2.35;
const ll = (lon: number, lat: number, r = R) => {
  const a = (lon * Math.PI) / 180,
    b = (lat * Math.PI) / 180;
  return new THREE.Vector3(Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r);
};
export function earth(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0b1030");
  const noise = softNoise(4),
    W = 2048,
    H = 1024;
  const map = canvas(W, H, (g) => {
    const sea = g.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, "#8fc3d6");
    sea.addColorStop(0.25, "#2f7fb0");
    sea.addColorStop(0.5, "#1d66a6");
    sea.addColorStop(0.8, "#2a73a4");
    sea.addColorStop(1, "#cfe6ee");
    g.fillStyle = sea;
    g.fillRect(0, 0, W, H);
    const path = (p: number[]) => {
      const X = (i: number) => ((p[i] + 180) / 360) * W,
        Y = (i: number) => ((90 - p[i + 1]) / 180) * H;
      g.beginPath();
      const n = p.length;
      g.moveTo((X(n - 2) + X(0)) / 2, (Y(n - 2) + Y(0)) / 2);
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n;
        g.quadraticCurveTo(X(i), Y(i), (X(i) + X(j)) / 2, (Y(i) + Y(j)) / 2);
      }
      g.closePath();
    };
    g.lineJoin = "round";
    for (const [w, c] of [
      [26, "rgba(120,205,215,.16)"],
      [14, "rgba(140,220,220,.25)"],
      [6, "rgba(190,235,225,.45)"],
    ] as const) {
      g.lineWidth = w;
      g.strokeStyle = c;
      for (const p of LAND) {
        path(p);
        g.stroke();
      }
    }
    g.save();
    g.beginPath();
    for (const p of LAND) {
      path(p);
      g.fillStyle = "#fe01fe";
      g.fill();
    }
    g.restore();
    const im = g.getImageData(0, 0, W, H),
      d = im.data;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4,
          lat = 90 - (y / H) * 180,
          lon = (x / W) * 360 - 180,
          n = noise(x / 34, y / 34, 5);
        if (d[i] > 200 && d[i + 1] < 90) {
          const al = Math.abs(lat);
          const dry =
            clamp(1 - Math.abs(al - 23) / 13) * (lon > -20 && lon < 75 ? 1 : 0.45) + (n - 0.5) * 1.3;
          const ice = smooth((al - 60 + (n - 0.5) * 26) / 12),
            hi = clamp((noise(x / 14 + 40, y / 14, 4) - 0.55) * 3);
          const him =
            lon > 68 && lon < 104
              ? clamp((n - 0.3) * 3.2) *
                smooth(
                  (1 - Math.abs(lat - (28.2 + Math.pow(Math.max(0, 90 - lon) / 18, 1.5) * 7.4)) / 4.2) * 1.5,
                ) *
                smooth((lon - 69) / 5) *
                smooth((103 - lon) / 7)
              : 0;
          let r = 88,
            gg = 138,
            b = 74;
          const t = clamp(dry);
          r += (226 - r) * t;
          gg += (180 - gg) * t;
          b += (104 - b) * t;
          r -= hi * 34;
          gg -= hi * 30;
          b -= hi * 22;
          const w = clamp(Math.max(ice, him));
          r += (244 - r) * w;
          gg += (247 - gg) * w;
          b += (246 - b) * w;
          d[i] = r + n * 14;
          d[i + 1] = gg + n * 14;
          d[i + 2] = b + n * 8;
        } else {
          const k = (n - 0.5) * 26;
          d[i] += k;
          d[i + 1] += k;
          d[i + 2] += k;
        }
      }
    g.putImageData(im, 0, 0);
    path(INDIA);
    g.fillStyle = "rgba(255,186,84,.34)";
    g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = "rgba(255,244,214,.85)";
    g.stroke();
  });
  const clouds = canvas(1024, 512, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const m = Math.min(x, w - x) / 60,
          u = x / 46,
          v = y / 26,
          n = noise(u + noise(v, u, 3) * 3, v, 5),
          i = (y * w + x) * 4;
        im.data[i] = im.data[i + 1] = im.data[i + 2] = 255;
        im.data[i + 3] = clamp((n - 0.53) * 5) * 225 * clamp(m);
      }
    g.putImageData(im, 0, 0);
  });
  // backdrop: deep blue with a warm limb, and stars
  const sky = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshBasicMaterial({
      depthWrite: false,
      map: canvas(512, 512, (g) => {
        g.fillStyle = "#0b1030";
        g.fillRect(0, 0, 512, 512);
        const a = g.createRadialGradient(290, 250, 10, 290, 250, 230);
        a.addColorStop(0, "#3f6fc4");
        a.addColorStop(0.35, "#213c86");
        a.addColorStop(1, "rgba(11,16,48,0)");
        g.fillStyle = a;
        g.fillRect(0, 0, 512, 512);
      }),
    }),
  );
  sky.position.z = -9;
  sky.renderOrder = -2;
  scene.add(sky);
  const r = rng(9),
    sp: number[] = [];
  for (let i = 0; i < 700; i++) sp.push((r() - 0.5) * 34, (r() - 0.5) * 30, -8 + r() * 2);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  scene.add(
    new THREE.Points(
      sg,
      new THREE.PointsMaterial({ color: "#e9eefc", size: 0.045, transparent: true, opacity: 0.85 }),
    ),
  );

  const globe = new THREE.Group();
  scene.add(globe);
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(R, 96, 64),
    new THREE.MeshStandardMaterial({ map, roughness: 0.72 }),
  );
  ball.rotation.y = -Math.PI / 2;
  globe.add(ball);
  const cl = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.014, 72, 48),
    new THREE.MeshStandardMaterial({ map: clouds, transparent: true, roughness: 1, depthWrite: false }),
  );
  globe.add(cl);
  const air = (side: THREE.Side, s: number, pow: number, k: number, c: string) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(R * s, 64, 48),
      new THREE.ShaderMaterial({
        side,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { c: { value: new THREE.Color(c) } },
        vertexShader:
          "varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
        fragmentShader:
          side === THREE.BackSide
            ? `uniform vec3 c;varying vec3 n;varying vec3 v;void main(){float f=pow(clamp(-dot(n,v),0.,1.)*1.9,${pow.toFixed(1)});float l=.35+.65*clamp(dot(-n,vec3(-.5,.5,.4))*-1.+.5,0.,1.);gl_FragColor=vec4(c,f*l*${k.toFixed(2)});}`
            : `uniform vec3 c;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-clamp(dot(n,v),0.,1.),${pow.toFixed(1)});gl_FragColor=vec4(c,f*${k.toFixed(2)});}`,
      }),
    );
    scene.add(m);
  };
  air(THREE.BackSide, 1.16, 2.6, 0.75, "#6fb4ff");
  air(THREE.FrontSide, 1.017, 2.4, 0.85, "#a8d8ff");
  scene.add(new THREE.AmbientLight("#7f9ad8", 0.95));
  const sun = new THREE.DirectionalLight("#fff3dc", 3.1);
  sun.position.set(-5, 4, 6);
  scene.add(sun);

  // moon, satellite
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 32, 24),
    std("#ded8cc", {
      roughness: 1,
      map: canvas(256, 128, (g, w, h) => {
        g.fillStyle = "#e6e1d6";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 60; i++) {
          g.fillStyle = `rgba(120,115,110,${0.1 + r() * 0.22})`;
          g.beginPath();
          g.arc(r() * w, r() * h, 2 + r() * 11, 0, 7);
          g.fill();
        }
      }),
    }),
  );
  scene.add(moon);
  const sat = new THREE.Group();
  sat.add(
    new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.07, 0.1),
      std("#d9a94a", { metalness: 0.5, roughness: 0.4 }),
    ),
  );
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.008), std("#3d63c9", { roughness: 0.3 }));
    p.position.x = s * 0.13;
    sat.add(p);
  }
  scene.add(sat);

  // city pins
  const tags: NonNullable<World["tags"]> = [],
    pins: {
      g: THREE.Group;
      ring: THREE.Mesh;
      id: string;
      hit: THREE.Mesh;
      k: number;
      v: number;
      n: THREE.Vector3;
    }[] = [];
  const Z = new THREE.Vector3(0, 0, 1);
  for (const id of Object.keys(CITIES)) {
    const n = ll(...CITIES[id], 1),
      g = new THREE.Group();
    g.position.copy(n).multiplyScalar(R);
    g.quaternion.setFromUnitVectors(Z, n);
    const st = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8).rotateX(Math.PI / 2).translate(0, 0, 0.1),
      std("#fff6df"),
    );
    g.add(st);
    const hd = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 20, 16).translate(0, 0, 0.22),
      std("#e8452f", { emissive: "#a8200f", emissiveIntensity: 0.5, roughness: 0.35 }),
    );
    g.add(hd);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.075, 0.09, 40).translate(0, 0, 0.02),
      new THREE.MeshBasicMaterial({
        color: "#fff1cf",
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    g.add(ring);
    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 8, 8).translate(0, 0, 0.15),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.userData.id = id;
    g.add(hit);
    globe.add(g);
    pins.push({ g, ring, id, hit, k: 1, v: 0, n });
    tags.push({ id, pos: new THREE.Vector3(), show: false });
  }
  const BASE_Y = (-75.86 * Math.PI) / 180,
    BASE_X = (22.72 * Math.PI) / 180;
  let ry = -1.35,
    rx = 0.1,
    vy = 0,
    vx = 0,
    drag = false,
    hot = "",
    goY: number | null = null,
    goX = 0,
    first = true;
  const q = new THREE.Vector3(),
    camDir = new THREE.Vector3(0, 0, 1);
  const hits = pins.map((p) => p.hit);
  const pick = (ray: THREE.Raycaster) => {
    const a = ray.intersectObjects(hits)[0];
    const b = ray.intersectObject(ball)[0];
    return a && (!b || a.distance < b.distance + 0.15) ? (a.object.userData.id as string) : null;
  };
  const world: World = {
    scene,
    dist: 11,
    tilt: 0,
    yaw: 0,
    tags,
    update(dt, t, rel) {
      if (first) {
        first = false;
        if (ctx.reduced || rel < -0.5) ry = -0.12;
      }
      const lock = smooth((Math.abs(rel) - 0.1) / 0.32);
      if (!drag) {
        ry += vy * dt;
        rx += vx * dt;
        vy = damp(vy, 0, 1.7, dt);
        vx = damp(vx, 0, 2.4, dt);
        if (goY !== null) {
          ry = damp(ry, goY, 4, dt);
          rx = damp(rx, goX, 4, dt);
          if (Math.abs(ry - goY) < 0.01) goY = null;
        } else if (Math.abs(vy) < 0.08) {
          ry = damp(ry, -0.12 + Math.sin(t * 0.22) * 0.13, 1.1, dt);
        }
        rx = damp(rx, goY !== null ? goX : clamp(rx, -0.6, 0.6), 3, dt);
      }
      if (lock > 0) {
        ry = damp(ry, Math.round(ry / (Math.PI * 2)) * Math.PI * 2, 14 * lock, dt);
        rx = damp(rx, 0, 14 * lock, dt);
        if (lock > 0.95) {
          ry -= Math.round(ry / (Math.PI * 2)) * Math.PI * 2;
          goY = null;
        }
      }
      globe.rotation.set(BASE_X + rx, BASE_Y + ry, 0, "XYZ");
      cl.rotation.y = t * 0.008 + 0.6;
      (cl.material as THREE.Material).opacity = 1 - lock * 0.75;
      moon.position.set(-3.5 * Math.cos(t * 0.05 + 2.3), 1.9, -2.2 * Math.sin(t * 0.05 + 2.3) + 0.4);
      moon.rotation.y = t * 0.1;
      const a = t * 0.35;
      sat.position.set(Math.cos(a) * 2.95, Math.sin(a) * 0.9 + 0.3, Math.sin(a) * 2.95);
      sat.rotation.set(0.5, -a, 0.3);
      globe.updateMatrixWorld();
      pins.forEach((p, i) => {
        const target = hot === p.id ? 1.7 : 1;
        p.v += (target - p.k) * 180 * dt;
        p.v *= Math.exp(-9 * dt);
        p.k += p.v * dt;
        p.g.scale.setScalar(clamp(p.k, 0.3, 3));
        const w = (t * 0.7 + i * 0.27) % 1;
        p.ring.scale.setScalar(1 + w * 2.6);
        (p.ring.material as THREE.MeshBasicMaterial).opacity = (1 - w) * 0.9;
        q.copy(p.n).applyQuaternion(globe.quaternion);
        tags[i].show = q.dot(camDir) > 0.3 && Math.abs(rel) < 0.14;
        tags[i].pos.set(0, 0, 0.3).applyMatrix4(p.g.matrixWorld);
      });
    },
    hover(ray) {
      const h = pick(ray);
      if (h && h !== hot) ctx.sfx.tick();
      hot = h ?? "";
      return h ? "pointer" : ray.intersectObject(ball).length ? "grab" : null;
    },
    down(ray) {
      const h = pick(ray);
      if (h) {
        world.select!(h);
        return true;
      }
      if (!ray.intersectObject(ball).length) return false;
      drag = true;
      vx = vy = 0;
      goY = null;
      return true;
    },
    move(_r, dx, dy) {
      if (!drag) return;
      const k = ctx.touch ? 0.0085 : 0.0042;
      ry += dx * k;
      rx = clamp(rx + dy * k, -1, 1);
      vy = vy * 0.6 + dx * k * 60 * 0.4;
      vx = vx * 0.6 + dy * k * 60 * 0.4;
    },
    up() {
      drag = false;
      vy = clamp(vy, -9, 9);
      vx = clamp(vx, -4, 4);
    },
    probe: () => [
      { id: "globe", p: new THREE.Vector3(0.7, -1.5, 1.2), s: ry },
      ...tags
        .filter((a) => a.show)
        .map((a) => ({ id: `pin:${a.id}`, p: a.pos.clone(), s: hot === a.id ? 1 : 0 })),
    ],
    select(id) {
      const [lon, lat] = CITIES[id];
      const y = ((75.86 - lon) * Math.PI) / 180;
      goY = y + Math.round((ry - y) / (Math.PI * 2)) * Math.PI * 2;
      goX = ((lat - 22.72) * Math.PI) / 180;
      vy = vx = 0;
      hot = id;
      const p = pins.find((x) => x.id === id);
      if (p) p.v += 9;
      ctx.sfx.pop();
      ctx.emit("city", id);
    },
  };
  return world;
}
