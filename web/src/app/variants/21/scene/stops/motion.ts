/* Small pieces of choreography that several stops use. */
import * as THREE from "three";
import type { Formation } from "../shapes";

export const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(x * Math.PI));

/** A smooth walkway through the given points; at(s) gives the place and heading s metres along it. */
export function route(points: [number, number][]) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
    false,
    "centripetal",
  );
  const n = 240,
    pts = curve.getSpacedPoints(n),
    length = curve.getLength();
  const out = { x: 0, z: 0, r: 0 };
  return {
    length,
    curve,
    at(s: number, side = 0) {
      const u = (Math.min(Math.max(s / length, 0), 1) * n) as number,
        i = Math.min(n - 1, Math.floor(u)),
        f = u - i,
        a = pts[i],
        b = pts[i + 1],
        dx = b.x - a.x,
        dz = b.z - a.z,
        l = Math.hypot(dx, dz) || 1;
      out.x = a.x + dx * f + (-dz / l) * side;
      out.z = a.z + dz * f + (dx / l) * side;
      out.r = Math.atan2(dx, dz);
      return out;
    },
  };
}
/** The walkway as a painted band. */
export function band(points: [number, number][], width: number) {
  const r = route(points),
    s = new THREE.Shape(),
    right: [number, number][] = [];
  for (let i = 0; i <= 60; i++) {
    const p = r.at((i / 60) * r.length, width / 2);
    if (i) s.lineTo(p.x, -p.z);
    else s.moveTo(p.x, -p.z);
    const q = r.at((i / 60) * r.length, -width / 2);
    right.push([q.x, -q.z]);
  }
  right.reverse().forEach(([x, y]) => s.lineTo(x, y));
  return s;
}
export function put(f: Formation, k: number, x: number, z: number, r: number, y = 0) {
  f.x[k] = x;
  f.z[k] = z;
  f.r[k] = r;
  f.y[k] = y;
}
