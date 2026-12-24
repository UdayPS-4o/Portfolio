import * as THREE from "three";
import { CITIES, INDORE } from "./geo";
import { air, globeBall, onGlobe, type Globe } from "./globe";
import {
  RED,
  YELLOW,
  box,
  clamp,
  damp,
  group,
  light,
  mesh,
  own,
  paint,
  rng,
  seg,
  sign,
  smooth,
  touchable,
  type Ctx,
  type World,
} from "./kit3d";

const R = 2;
const BASE_X = (INDORE[1] * Math.PI) / 180,
  BASE_Y = (-INDORE[0] * Math.PI) / 180;

/** Intro: the whole Earth. Raised land, clouds that throw shadows, night on the far side, planes between Akin's cities. */
export function earth(ctx: Ctx, maps: Globe): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#1d36a0");
  const sun = light(scene, { sky: "#cfe0ff", ground: "#4a62c8", hemi: 1.0, power: 4.4, pos: [-8, 5.5, 5.2] });
  const r = rng(12);

  // a sky of small paper stars
  const spots: number[] = [];
  for (let i = 0; i < 260; i++) spots.push((r() - 0.5) * 30, (r() - 0.5) * 18, -9 - r() * 3);
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.Float32BufferAttribute(spots, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#dfe8ff", size: 0.055 })));

  const globe = group(scene),
    { ball, aim } = globeBall(maps, R, 0.13, ctx.soft ? 128 : ctx.touch ? 192 : 288);
  globe.add(ball);
  scene.add(air(R, "#8fd0ff"));

  // clouds: small heaps of cotton, drifting a little faster than the ground
  const sky = group(globe),
    heaps = ctx.soft ? 26 : 40,
    puffs = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 14, 10),
      own("#ffffff", { roughness: 0.95 }),
      heaps * 6,
    ),
    o = new THREE.Object3D(),
    n = new THREE.Vector3(),
    side = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    Z = new THREE.Vector3(0, 0, 1);
  puffs.castShadow = true;
  for (let i = 0; i < heaps; i++) {
    const belt = [-48, -34, -8, 6, 38, 52][i % 6] + (r() - 0.5) * 14;
    onGlobeInto(n, r() * 360 - 180, belt);
    q.setFromUnitVectors(Z, n);
    const long = 0.7 + r() * 0.8;
    for (let k = 0; k < 6; k++) {
      // a few big puffs in the middle, small ones around them
      const u = (k - 2.5) * 0.07 * long,
        s = (0.125 - Math.abs(k - 2.5) * 0.026) * (0.75 + r() * 0.5);
      side.set(u, (r() - 0.5) * 0.12, (r() - 0.3) * 0.04).applyQuaternion(q);
      o.position
        .copy(n)
        .multiplyScalar(R + 0.24)
        .add(side);
      o.quaternion.copy(q);
      o.scale.set(s * 1.25, s, s * 0.6);
      o.updateMatrix();
      puffs.setMatrixAt(i * 6 + k, o.matrix);
    }
  }
  sky.add(puffs);

  // the four cities of Akin's events: a pin, a pulse and a name
  const pins = Object.keys(CITIES).map((id, i) => {
    const up = onGlobe(...CITIES[id], 1),
      g = group(globe);
    g.position.copy(up).multiplyScalar(R + 0.03);
    g.quaternion.setFromUnitVectors(Z, up);
    const pin = touchable(group(g), () => world.act!(0, id), id);
    pin.add(
      mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.3, 8).rotateX(Math.PI / 2),
        paint("#fff6e3"),
        0,
        0,
        0.15,
      ),
    );
    pin.add(
      mesh(
        new THREE.SphereGeometry(0.062, 20, 16),
        own(RED, { emissive: "#c02010", emissiveIntensity: 0.55, roughness: 0.3 }),
        0,
        0,
        0.32,
      ),
    );
    const name = sign(ctx, id, { h: 0.2 }),
      holder = group(pin, 0, 0, 0.34);
    name.position.y = id === "Mumbai" ? -0.33 : 0.09;
    name.position.x = id === "Mumbai" ? 0.1 : id === "Dubai" ? -0.3 : 0.2;
    holder.add(name);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.07, 0.09, 40),
      new THREE.MeshBasicMaterial({ color: "#fff1cf", transparent: true, depthWrite: false }),
    );
    ring.position.z = 0.03;
    g.add(ring);
    return { id, up, g, pin, holder, ring, i };
  });

  // flights between those cities
  const routes = [
    ["Mumbai", "Dubai"],
    ["Delhi", "New York"],
    ["Dubai", "New York"],
    ["Mumbai", "Delhi"],
  ].map(([a, b], i) => {
    const u = onGlobe(...CITIES[a], 1),
      v = onGlobe(...CITIES[b], 1),
      pts: THREE.Vector3[] = [],
      far = u.angleTo(v);
    for (let k = 0; k <= 30; k++) {
      const t = k / 30;
      pts.push(
        u
          .clone()
          .lerp(v, t)
          .normalize()
          .multiplyScalar(R + 0.1 + Math.sin(Math.PI * t) * Math.min(0.55, far * 0.4)),
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    globe.add(
      mesh(
        new THREE.TubeGeometry(curve, 48, 0.0085, 6),
        own(YELLOW, { emissive: "#b87400", emissiveIntensity: 0.5 }),
        0,
        0,
        0,
        false,
      ),
    );
    const plane = group(globe);
    plane.add(
      mesh(new THREE.CapsuleGeometry(0.024, 0.12, 4, 10).rotateX(Math.PI / 2), paint("#ffffff", 0.3)),
    );
    plane.add(box(0.2, 0.01, 0.045, paint(RED), 0, 0, 0.005, 0.004));
    plane.add(box(0.08, 0.01, 0.025, paint(RED), 0, 0.012, -0.06, 0.004));
    return { curve, plane, speed: 0.1 / Math.max(0.35, far), t: i * 0.27 };
  });

  const moon = mesh(new THREE.SphereGeometry(0.24, 32, 24), own("#f2ead8", { roughness: 0.95 }));
  scene.add(moon);

  let ry = -0.8, // how far the globe is turned away from India
    rx = 0,
    vy = 0,
    vx = 0,
    held = false,
    goal: [number, number] | null = null;
  const p = new THREE.Vector3(),
    ahead = new THREE.Vector3(),
    inv = new THREE.Quaternion();
  const world: World = {
    scene,
    sun,
    shade: 3,
    poses: [{ at: [0, 0, 0], yaw: 0, pitch: 0, box: [4.75, 4.75] }],
    exit: [0, 0, R],
    hits: () => pins.map((x) => x.pin),
    update(dt, t, local, cam) {
      const lock = smooth((Math.abs(local) - 0.08) / 0.35);
      if (!held) {
        ry += vy * dt;
        rx += vx * dt;
        vy = damp(vy, 0, 1.6, dt);
        vx = damp(vx, 0, 2.4, dt);
        if (goal) {
          ry = damp(ry, goal[0], 3.4, dt);
          rx = damp(rx, goal[1], 3.4, dt);
        } else if (Math.abs(vy) < 0.12)
          ry = damp(ry, ctx.reduced ? 0.1 : 0.12 + Math.sin(t * 0.2) * 0.3, 1.3, dt);
        if (!goal) rx = damp(rx, 0, 0.8, dt);
      }
      if (lock > 0) {
        goal = null;
        ry -= Math.round(ry / (Math.PI * 2)) * Math.PI * 2;
        ry = damp(ry, 0, 12 * lock, dt);
        rx = damp(rx, 0, 12 * lock, dt);
      }
      globe.rotation.set(BASE_X + rx - 0.04, BASE_Y + ry, 0, "XYZ");
      sky.rotation.y = t * 0.012;
      globe.updateMatrixWorld();
      aim(sun.userData.from as THREE.Vector3, cam);
      const a = t * 0.12 + 2.4;
      moon.position.set(Math.cos(a) * 2.75, 1.7 + Math.sin(a) * 0.2, Math.sin(a) * 2.4 - 0.4);
      globe.getWorldQuaternion(inv).invert();
      for (const x of pins) {
        const w = (t * 0.6 + x.i * 0.27) % 1;
        x.ring.scale.setScalar(1 + w * 2.4);
        (x.ring.material as THREE.Material).opacity = 1 - w;
        x.g.getWorldQuaternion(q).invert();
        x.holder.quaternion.copy(q.multiply(cam.quaternion));
        p.copy(x.up).applyQuaternion(globe.quaternion);
        x.holder.scale.setScalar(Math.max(0.001, seg(p.z, 0.25, 0.45)));
      }
      for (const f of routes) {
        if (!ctx.reduced) f.t = (f.t + f.speed * dt) % 2;
        const u = f.t < 1 ? f.t : 2 - f.t;
        f.curve.getPointAt(clamp(u, 0.001, 0.999), p);
        f.curve.getPointAt(clamp(u + (f.t < 1 ? 0.02 : -0.02)), ahead);
        f.plane.position.copy(p);
        f.plane.up.copy(p).normalize();
        ahead.applyMatrix4(globe.matrixWorld);
        f.plane.up.applyQuaternion(globe.quaternion);
        f.plane.lookAt(ahead);
        f.plane.scale.setScalar(1.15 * seg(u, 0, 0.06) * seg(1 - u, 0, 0.06) + 0.001);
      }
    },
    act(_local, id) {
      const c = CITIES[String(id)];
      if (!c) return;
      let y = ((INDORE[0] - c[0]) * Math.PI) / 180;
      y += Math.round((ry - y) / (Math.PI * 2)) * Math.PI * 2;
      goal = [y, ((c[1] - INDORE[1]) * Math.PI) / 180];
      vx = vy = 0;
      const pin = pins.find((x) => x.id === id);
      if (pin) pin.pin.userData.v += 7;
      setTimeout(() => (goal = null), 3800);
    },
    grab: {
      down(_l, ray) {
        held = ray.intersectObject(ball).length > 0;
        if (held) {
          vx = vy = 0;
          goal = null;
        }
        return held;
      },
      move(_r, dx, dy) {
        const k = ctx.touch ? 0.008 : 0.0045;
        ry += dx * k;
        rx = clamp(rx + dy * k, -1, 1);
        vy = clamp(vy * 0.6 + dx * k * 24, -7, 7);
        vx = clamp(vx * 0.6 + dy * k * 24, -4, 4);
      },
      up() {
        held = false;
      },
    },
  };
  return world;
}

function onGlobeInto(v: THREE.Vector3, lon: number, lat: number) {
  v.copy(onGlobe(lon, lat, 1));
}
