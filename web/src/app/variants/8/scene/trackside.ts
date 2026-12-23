import * as THREE from "three";
import { clamp } from "../../_shared/kit";
import { D, Kit, PALETTE, V } from "./lib";
import type { Sfx } from "./stations";
import type { Track } from "./track";

const back = (t: number) => {
  const x = clamp(t) - 1;
  return 1 + 2.7 * x * x * x + 1.7 * x * x;
};
/** Stretches between two contraptions that get a gate to roll through, and how far along it stands. */
const GATES = [1, 3, 4, 7, 8, 10],
  WHERE = [0.6, 0.36, 0.52, 0.56, 0.36, 0.76];

/**
 * What the marble sets off on its way between two contraptions: pennants that snap up beside the rail and toy-block
 * gates with a swinging paddle. Everything is a function of the distance travelled, so scrolling back undoes it.
 */
export function buildTrackside(track: Track, kit: Kit) {
  const { mats } = kit,
    g = new THREE.Group(),
    p = V(),
    t = V(),
    u = V(),
    side = V(),
    flat = V();
  const flags: {
    s: number;
    at: THREE.Vector3;
    ax: THREE.Vector3;
    yaw: THREE.Quaternion;
    k: number;
    dir: number;
  }[] = [];
  const gates: { s: number; paddle: THREE.Group }[] = [];
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    sc = V(),
    UP = V(0, 1, 0);
  const frameAt = (s: number) => {
    track.point(s, p);
    track.tangent(s, t, 0.4);
    track.upAt(s, u);
    flat.set(t.x, 0, t.z).normalize();
    side.set(-flat.z, 0, flat.x);
    const i = clamp(Math.round(p.x / D), 0, 11);
    return {
      i,
      h: p.y - 0.55 - track.T[i],
      ok:
        track.onRail(s) && u.y > 0.99 && Math.abs(t.y) < 0.5 && Math.abs(Math.abs(p.x / D - i) - 0.5) > 0.03,
    };
  };
  for (let i = 0; i < 11; i++) {
    const s0 = track.b[i],
      s1 = track.a[i + 1],
      n = Math.floor((s1 - s0 - 1.2) / 1.9),
      gate = GATES.includes(i) ? s0 + (s1 - s0) * WHERE[GATES.indexOf(i)] : -99;
    for (let k = 0; k <= n; k++) {
      const s = s0 + 0.6 + k * 1.9,
        f = frameAt(s);
      if (!f.ok || f.h > 2.6 || Math.abs(s - gate) < 1.5 || (i === 2 && k < 3)) continue; // the parcels slide past here
      for (const dir of [-1, 1])
        flags.push({
          s,
          at: V(p.x + side.x * 1.55 * dir, track.T[f.i], p.z + side.z * 1.55 * dir),
          ax: flat.clone(),
          yaw: new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-side.z, side.x)),
          k: dir > 0 ? 0.62 : 1,
          dir,
        });
    }
    if (gate < 0) continue;
    let s = gate,
      f = frameAt(s);
    for (let k = 0; k < 14 && !f.ok; k++) {
      s = gate + (k % 2 ? -1 : 1) * (k + 1) * 0.35;
      f = frameAt(s);
    }
    if (!f.ok) continue;
    const H = f.h + 3.1,
      top = f.h + 1.35,
      sh = new THREE.Shape();
    sh.moveTo(-2.3, 0);
    sh.lineTo(-2.3, H);
    sh.lineTo(2.3, H);
    sh.lineTo(2.3, 0);
    sh.lineTo(1.25, 0);
    sh.lineTo(1.25, top);
    sh.absarc(0, top, 1.25, 0, Math.PI, false);
    sh.lineTo(-1.25, 0);
    sh.closePath();
    const o = new THREE.Group(),
      c = GATES.indexOf(i),
      body = [mats.tomato, mats.cobalt, mats.sun, mats.cobalt, mats.green, mats.tomato][c],
      cap = [mats.sun, mats.tomato, mats.cobalt, mats.sun, mats.tomato, mats.cobalt][c];
    o.position.set(p.x, track.T[f.i], p.z);
    o.rotation.y = Math.atan2(flat.x, flat.z);
    g.add(o);
    const geo = new THREE.ExtrudeGeometry(sh, {
      depth: 1.3,
      bevelEnabled: true,
      bevelSize: 0.07,
      bevelThickness: 0.07,
      bevelSegments: 2,
      curveSegments: 20,
    });
    geo.translate(0, 0, -0.65);
    o.add(kit.mesh(geo, body));
    kit.add(kit.box(5, 0.45, 1.7, mats.birch), o, 0, H + 0.28, 0);
    const roof = new THREE.Shape();
    if (c % 2) {
      roof.absarc(0, 0, 1.5, 0, Math.PI, false);
    } else {
      roof.moveTo(-2.1, 0);
      roof.lineTo(0, 1.6);
      roof.lineTo(2.1, 0);
    }
    roof.closePath();
    const rg = new THREE.ExtrudeGeometry(roof, {
      depth: 1.2,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
      curveSegments: 20,
    });
    rg.translate(0, 0, -0.6);
    kit.add(kit.mesh(rg, cap), o, 0, H + 0.55, 0);
    kit.add(kit.ball(0.36, mats.cream), o, 0, H + (c % 2 ? 2.3 : 2.4), 0);
    const paddle = new THREE.Group();
    kit.add(paddle, o, 0, top + 1.12, 0);
    kit.add(kit.box(0.1, 0.75, 0.1, mats.steel), paddle, 0, -0.38, 0);
    const d = kit.cyl(0.5, 0.5, 0.16, mats.cream);
    d.rotation.x = Math.PI / 2;
    kit.add(d, paddle, 0, -0.95, 0);
    const d2 = kit.cyl(0.25, 0.25, 0.2, cap);
    d2.rotation.x = Math.PI / 2;
    kit.add(d2, paddle, 0, -0.95, 0);
    gates.push({ s, paddle });
  }
  const pole = new THREE.CylinderGeometry(0.075, 0.09, 3.1, 8);
  pole.translate(0, 1.55, 0);
  const tri = new THREE.Shape();
  tri.moveTo(0, 0);
  tri.lineTo(0, 1.15);
  tri.lineTo(1.35, 0.57);
  tri.closePath();
  const pen = new THREE.ShapeGeometry(tri);
  pen.translate(0.05, 1.9, 0);
  const poles = new THREE.InstancedMesh(pole, mats.birch, flags.length),
    pens = new THREE.InstancedMesh(
      pen,
      new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }),
      flags.length,
    ),
    col = new THREE.Color();
  flags.forEach((f, k) => pens.setColorAt(k, col.set(PALETTE[(k >> 1) % 5])));
  for (const x of [poles, pens]) {
    x.castShadow = true;
    x.frustumCulled = false;
    g.add(x);
  }
  let last = NaN,
    upN = 0;
  return {
    g,
    update(s: number, sfx: Sfx) {
      if (s === last) return;
      let n = 0;
      for (const f of flags) if (s > f.s - 5) n++;
      if (n !== upN) {
        upN = n;
        sfx.knock(520 + (n % 7) * 60, 0.07);
      }
      gates.forEach((x, k) => {
        if (s > x.s - 0.5 !== last > x.s - 0.5 && last === last) sfx.note(k);
      });
      last = s;
      flags.forEach((f, k) => {
        // laid flat, pointing away from the rail, until the marble is a few steps away
        const up = back((s - f.s + 7.5) / 5);
        q.setFromAxisAngle(f.ax, (1 - up) * 1.5 * f.dir).multiply(f.yaw);
        m.compose(f.at, q, sc.setScalar(f.k));
        poles.setMatrixAt(k, m);
        pens.setMatrixAt(k, m);
      });
      poles.instanceMatrix.needsUpdate = pens.instanceMatrix.needsUpdate = true;
      for (const x of gates) {
        const d = s - x.s + 0.5;
        x.paddle.rotation.x = d > 0 ? -1.75 * Math.exp(-d * 0.16) * Math.sin(Math.min(d, 60) * 0.85) : 0;
      }
    },
  };
}
