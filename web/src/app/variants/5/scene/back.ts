import * as THREE from "three";
import { clamp, damp, lerp, rng, smooth, span } from "../../_shared/kit";
import { PROJECTS, SKILLS } from "../../_shared/content";
import { C, Kit, motif, paper, put, sign, tex, wall } from "./build";
import { bellhop, lampSet, makeBell } from "./front";
import { BACK, stage, W2 } from "./sets";
import type { Ctx, Hot, Zone } from "./types";
import { DESK_Z, F, KEY_Z, WALL } from "./plan";

const OPEN = 1.3,
  i5 = (i: number) => [0, 1, 0, 1, 2][i];
export const peek = { uPeek: { value: new THREE.Vector2(-999, -999) }, uR: { value: 0 } };
function peekMat() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uPeek = peek.uPeek;
    s.uniforms.uR = peek.uR;
    s.fragmentShader = s.fragmentShader
      .replace(
        "void main() {",
        "uniform vec2 uPeek; uniform float uR;\nvoid main() { vec2 kq = (gl_FragCoord.xy - uPeek) / max(uR, .001); float kh = length(kq - vec2(0., .38)) - .62; float ks = max(abs(kq.x) - mix(.5, .2, clamp((kq.y + 1.2) / 1.5, 0., 1.)), max(kq.y - .3, -1.2 - kq.y)); float kd = min(kh, ks); if (uR > 1. && kd < 0.) discard;",
      )
      .replace(
        "#include <dithering_fragment>",
        "#include <dithering_fragment>\n if (uR > 1. && kd < .11) gl_FragColor.rgb = vec3(.80, .56, .2);",
      );
  };
  return m;
}

/* -------------------------------------------------- the service corridor */
export function corridor(c: Ctx): Zone {
  const g = new THREE.Group(),
    k = new Kit(),
    hots: Hot[] = [];
  g.position.y = F[3];
  const XX = 1.95,
    H = 3.7;
  const looks: [string, string, string, string][] = [
    ["#b9d5dc", "#a3c6cf", C.white, C.burg],
    ["#f5c5d0", "#ecaabb", C.white, C.purple],
    ["#ecc678", "#e0b358", "#fff0cd", C.red],
    ["#cbb9d6", "#b8a2c6", "#f6ecd8", C.must],
    ["#f8e7cf", "#edd3b2", C.pinkDeep, C.blueDeep],
  ];
  const lamps = lampSet(c, g);
  const doors = PROJECTS.map((pr, i) => {
    const z = WALL(i),
      zs = i ? WALL(i - 1) : -40.1,
      len = zs - z,
      zc = (zs + z) / 2,
      [a, b, d, dc] = looks[i],
      pk = (["stripe", "damask", "fan", "star", "hex"] as const)[i];
    for (const s of [1, -1]) {
      g.add(
        put(
          wall(len, H, c.m.lam(paper(pk, a, b, d, len / 1.5, H / 1.5)), 0.5, 1),
          s * XX,
          H / 2,
          zc,
          (-s * Math.PI) / 2,
        ),
      );
      g.add(
        put(
          wall(XX - 0.85, H, c.m.lam(paper(pk, a, b, d, (XX - 0.85) / 1.5, H / 1.5)), 0.35, 0.8),
          (s * (XX + 0.85)) / 2,
          H / 2,
          z,
        ),
      );
      g.add(
        put(
          wall(XX - 0.85, H, c.m.lam(paper(pk, a, b, d, 0.7, 2.4)), 0.35, 0.8),
          (s * (XX + 0.85)) / 2,
          H / 2,
          z - 0.12,
          Math.PI,
        ),
      );
    }
    g.add(
      put(
        wall(1.7, H - 2.75, c.m.lam(paper(pk, a, b, d, 1.7 / 1.5, (H - 2.75) / 1.5)), 0.2, 0.5),
        0,
        2.75 + (H - 2.75) / 2,
        z,
      ),
    );
    g.add(
      put(
        wall(XX * 2, len, c.m.lam(paper(i % 2 ? "hex" : "check", C.cream, b, dc, 3, len / 1.3)), 0.4, 1),
        0,
        0,
        zc,
        0,
        -Math.PI / 2,
      ),
      put(
        wall(XX * 2, len, c.m.lam(paper("star", C.white, "#f0dfcc", C.must, 3, 5)), 0.5, 1),
        0,
        H,
        zc,
        0,
        Math.PI / 2,
      ),
    );
    g.add(
      put(
        wall(
          1.3,
          len,
          c.m.lam(
            tex(
              64,
              64,
              (x) => {
                x.fillStyle = dc;
                x.fillRect(0, 0, 64, 64);
                x.fillStyle = "#ffe6ae";
                x.fillRect(5, 0, 3, 64);
                x.fillRect(56, 0, 3, 64);
                motif(x, 32, 32, 17, "rgba(255,235,190,.5)");
              },
              1,
              len / 1.3,
            ),
          ),
          0.1,
        ),
        0,
        0.012,
        zc,
        0,
        -Math.PI / 2,
      ),
    );
    k.pair(C.cream, 0.08, 0.95, len, XX - 0.04, 0.48, zc)
      .pair(dc, 0.12, 0.06, len, XX - 0.06, 0.97, zc)
      .pair(C.cream, 0.18, 0.2, len, XX - 0.09, H - 0.1, zc)
      .pair(C.cream, XX - 0.95, 0.95, 0.06, (XX + 0.95) / 2, 0.48, z + 0.03)
      .pair(dc, XX - 0.95, 0.06, 0.1, (XX + 0.95) / 2, 0.97, z + 0.05)
      .box(C.cream, XX * 2, 0.2, 0.18, 0, H - 0.1, z + 0.09);
    k.pair(C.white, 0.16, 2.85, 0.3, 0.92, 1.42, z)
      .box(C.white, 2.1, 0.2, 0.32, 0, 2.86, z)
      .box("gold", 2.2, 0.05, 0.36, 0, 2.98, z);
    for (const s of [1, -1]) {
      k.box("gold", 0.05, 0.3, 0.05, s * 1.36, 2.02, z + 0.04)
        .box("gold", 0.03, 0.03, 0.2, s * 1.36, 2.06, z + 0.13)
        .add(new THREE.CylinderGeometry(0.075, 0.15, 0.2, 14, 1), dc, s * 1.36, 2.2, z + 0.22);
      lamps.add(s * 1.36, 2.16, z + 0.3, 1.5, false);
      k.cyl(C.woodL, 0.13, 0.09, 0.26, s * 1.5, 0.13, z + 0.45, 12);
      for (let q = 0; q < 6; q++)
        k.ball(
          q % 2 ? C.green : "#85b592",
          0.13,
          s * 1.5 + Math.cos(q) * 0.08,
          0.36 + q * 0.075,
          z + 0.45 + Math.sin(q) * 0.08,
          7,
        );
    }
    // plaque that flips from blank to the project name
    const pl = new THREE.Group(),
      pq = new Kit();
    pq.box("gold", 1.3, 0.38, 0.04, 0, 0, 0);
    pl.add(pq.bake(c.m));
    pl.add(
      put(
        new THREE.Mesh(
          new THREE.PlaneGeometry(1.22, 0.31),
          new THREE.MeshBasicMaterial({
            map: sign(pr.short, c.f.lime, { w: 512, h: 130, bg: C.cream, fg: C.burg, rule: false, size: 78 }),
          }),
        ),
        0,
        0,
        0.025,
      ),
    );
    const bl = put(
      new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.31), new THREE.MeshBasicMaterial({ color: C.burg })),
      0,
      0,
      -0.025,
      Math.PI,
    );
    pl.add(bl);
    g.add(put(pl, 0, 3.24, z + 0.1));
    // the leaf
    const leaf = new THREE.Group(),
      q = new Kit(),
      D = 0.09;
    q.box(dc, 1.66, 2.72, D, 0.83, 1.36, 0);
    const trim = new THREE.Color(dc).offsetHSL(0, 0, 0.09).getStyle(),
      rec = new THREE.Color(dc).offsetHSL(0, 0, -0.06).getStyle(),
      hx = (s: string) => "#" + new THREE.Color(s).getHexString();
    for (const s of [1, -1])
      for (const [y, h] of [
        [2.02, 1.08],
        [0.68, 0.96],
      ]) {
        q.box(hx(trim), 1.3, h, 0.02, 0.83, y, s * (D / 2 + 0.005))
          .box(hx(rec), 1.18, h - 0.12, 0.02, 0.83, y, s * (D / 2 + 0.012))
          .box(hx(trim), 0.94, h - 0.36, 0.02, 0.83, y, s * (D / 2 + 0.022));
      }
    const pm = peekMat();
    leaf.add(q.bake({ ...c.m, flat: pm }));
    const kb = new Kit();
    kb.box("gold", 0.16, 0.44, 0.03, 1.5, 1.27, D / 2 + 0.03)
      .box(C.ink, 0.03, 0.08, 0.01, 1.5, 1.14, D / 2 + 0.05)
      .cyl(C.ink, 0.026, 0.026, 0.01, 1.5, 1.18, D / 2 + 0.05, 12, Math.PI / 2)
      .box("gold", 1.3, 0.12, 0.02, 0.83, 0.12, D / 2 + 0.01)
      .box("gold", 0.006, 2.6, 0.007, 1.662, 1.36, 0.033)
      .box(
        "gold",
        0.006,
        2.6,
        0.007,
        1.662,
        1.36,
        -0.033,
      ) /* inlay lines on the free edge, which is nearest the eye when the door stands open */
      .box("gold", 0.012, 0.4, 0.06, 1.662, 1.27, 0)
      .box(C.ink, 0.016, 0.09, 0.03, 1.664, 1.2, 0)
      .box("gold", 0.03, 0.07, 0.035, 1.67, 1.34, 0);
    for (const y of [0.3, 2.4]) kb.box("gold", 0.012, 0.16, 0.06, 1.662, y, 0);
    leaf.add(kb.bake(c.m));
    const nk = new Kit(),
      knob = new THREE.Group();
    nk.cyl("gold", 0.03, 0.04, 0.09, 0, 0, 0.045, 12, Math.PI / 2)
      .add(new THREE.SphereGeometry(0.075, 16, 12), "gold", 0, 0, 0.12)
      .box("gold", 0.03, 0.13, 0.03, 0, 0, 0.17);
    knob.add(nk.bake(c.m));
    leaf.add(put(knob, 1.5, 1.38, D / 2 + 0.03));
    g.add(put(leaf, -0.83, 0, z - 0.02));
    // the room behind it
    const set = stage(pr.id, c);
    put(set.back, 0, 0, z);
    set.back.add(set.model, ...set.half);
    g.add(set.back);
    const model = set.model,
      anim = set.anim;
    const s = {
      set,
      leaf,
      knob,
      pl,
      anim,
      model,
      z,
      i,
      a: 0,
      v: 0,
      user: null as number | null,
      kr: 0,
      spin: 0,
      sv: 0,
    };
    const toggle = () => {
      const open = s.user ?? s.a > OPEN / 2;
      s.user = (typeof open === "boolean" ? open : open > 0.5) ? 0 : 1;
      s.kr = 1;
      c.snd.tone(s.user ? 180 : 120, { dur: 0.25, type: "triangle", gain: 0.2 });
      c.snd.noise({ freq: 1400, dur: 0.07, gain: 0.25 });
      c.emit("door", i);
    };
    hots.push({ o: leaf, label: "Turn the knob", s: () => (s.a / OPEN) * 1.78, click: toggle });
    hots.push({
      o: model,
      label: "Spin the model",
      s: () => s.spin + s.sv,
      click: () => {
        s.sv += 8;
        c.snd.tone(760, { dur: 0.12 });
      },
      drag: (dx) => {
        s.sv = dx * 0.9;
      },
    });
    return { ...s, toggle, s };
  });
  // walls of the last stretch
  const z0 = WALL(4),
    z1 = -80,
    len = z0 - z1;
  for (const s of [1, -1])
    g.add(
      put(
        wall(len, H, c.m.lam(paper("stripe", "#f5c5d0", "#ecaabb", C.white, 4, 2.4)), 0.5, 1),
        s * XX,
        H / 2,
        (z0 + z1) / 2,
        (-s * Math.PI) / 2,
      ),
    );
  g.add(
    put(
      wall(XX * 2, len, c.m.lam(paper("check", C.cream, "#e2a7ae", C.burg, 3, 4)), 0.4, 1),
      0,
      0,
      (z0 + z1) / 2,
      0,
      -Math.PI / 2,
    ),
    put(
      wall(XX * 2, len, c.m.lam(paper("star", C.white, "#f0dfcc", C.must, 3, 4)), 0.4, 1),
      0,
      H,
      (z0 + z1) / 2,
      0,
      Math.PI / 2,
    ),
  );
  g.add(k.bake(c.m));
  return {
    g,
    a: 0.5,
    b: 0.855,
    hots,
    api: { door: (i = 0) => doors[i].toggle() },
    tick(dt, t, p, cam) {
      lamps.tick(dt, t, cam.position.z, 9);
      for (const { s } of doors) {
        const st = 0.575 + s.i * 0.05;
        const auto = smooth(span(p, st + 0.001, st + 0.01)),
          want = p > st + 0.031 || p < st - 0.03 ? (p > st ? 1 : 0) : (s.user ?? auto);
        if (p < st - 0.03 || p > st + 0.045) s.user = null;
        s.v += ((want * (p > st + 0.027 ? 1.95 : OPEN) - s.a) * 34 - s.v * 6.5) * dt;
        s.a += s.v * dt;
        if (s.a < 0) {
          s.a = 0;
          if (s.v < -0.6) c.snd.noise({ freq: 220, dur: 0.14, gain: 0.5 });
          s.v *= -0.25;
        }
        s.leaf.rotation.y = -s.a;
        s.kr = damp(s.kr, 0, 5, dt);
        s.knob.rotation.z = -Math.sin(Math.min(1, s.kr) * Math.PI) * 1.2 - s.v * 0.05;
        s.pl.rotation.x = Math.PI * (1 - smooth(span(p, st - 0.012, st + 0.002)));
        s.sv = damp(s.sv, 0, 2, dt);
        s.spin += s.sv * dt;
        if (Math.abs(s.sv) < 0.2) s.spin = damp(s.spin, Math.round(s.spin / 6.28319) * 6.28319, 3, dt);
        if (s.set.turn) s.set.turn(s.spin);
        else s.model.rotation.y = s.spin;
        s.set.back.visible = p > st - 0.036 && p < st + 0.052;
        if (s.set.back.visible) s.anim(dt, t);
        // the backdrop parts as the camera walks on: racks roll, curtains gather, the bar swings back like a bookcase
        const u = smooth(span(p, st + 0.0265, st + 0.036)),
          way = i5(s.i);
        s.set.half.forEach((h, j) => {
          const e = (j ? 1 : -1) * W2;
          if (way === 0) h.position.x = u * e * 1.08;
          else if (way === 1) {
            h.scale.x = 1 - u * 0.86;
            h.position.x = e * (1 - h.scale.x);
          } else {
            const f = u * 1.5;
            h.rotation.y = -Math.sign(e) * f;
            h.position.set(e - e * Math.cos(f), 0, BACK - W2 * Math.sin(f));
          }
        });
      }
    },
  };
}

/* ----------------------------------------------- key wall and front desk */
export function keyRoom(c: Ctx): Zone {
  const g = new THREE.Group(),
    k = new Kit(),
    hots: Hot[] = [],
    R = rng(12),
    X = 6.2,
    H = 5,
    Z0 = -80,
    L = Z0 - KEY_Z,
    zc = (Z0 + KEY_Z) / 2;
  g.position.y = F[3];
  for (const s of [1, -1])
    g.add(
      put(
        wall(L, H, c.m.lam(paper("damask", "#f4c3cd", "#e9a4b5", C.must, 6, 2.5)), 0.5),
        s * X,
        H / 2,
        zc,
        (-s * Math.PI) / 2,
      ),
    );
  g.add(
    put(wall(X * 2, H, c.m.lam(paper("damask", "#f4c3cd", "#e9a4b5", C.must, 6, 2.5)), 0.4), 0, H / 2, KEY_Z),
    put(
      wall(X * 2, L, c.m.lam(paper("check", C.cream, "#e2a7ae", C.burg, 5, 5)), 0.4),
      0,
      0,
      zc,
      0,
      -Math.PI / 2,
    ),
    put(
      wall(X * 2, L, c.m.lam(paper("star", C.white, "#f0dfcc", C.must, 5, 5)), 0.4),
      0,
      H,
      zc,
      0,
      Math.PI / 2,
    ),
  );
  k.box(C.cream, X * 2, 0.9, 0.08, 0, 0.45, KEY_Z + 0.04)
    .box(C.must, X * 2, 0.06, 0.12, 0, 0.92, KEY_Z + 0.06)
    .box(C.cream, X * 2, 0.26, 0.26, 0, H - 0.13, KEY_Z + 0.13)
    .pair(C.cream, 0.08, 0.9, L, X - 0.04, 0.45, zc)
    .pair(C.must, 0.12, 0.06, L, X - 0.06, 0.92, zc);
  const BW = 7.7,
    y0 = 0.72,
    RH = 0.6;
  k.box(C.wood, BW + 0.3, RH * 5 + 0.3, 0.1, 0, y0 + (RH * 5) / 2, KEY_Z + 0.1)
    .box(C.burg, BW, RH * 5, 0.04, 0, y0 + (RH * 5) / 2, KEY_Z + 0.16)
    .box("gold", BW + 0.36, 0.05, 0.16, 0, y0 + RH * 5 + 0.17, KEY_Z + 0.12)
    .box("gold", BW + 0.36, 0.05, 0.16, 0, y0 - 0.17, KEY_Z + 0.12);
  for (let r = 0; r < 5; r++) {
    k.box(r % 2 ? "#82203a" : "#74182a", BW, RH, 0.02, 0, y0 + RH * (r + 0.5), KEY_Z + 0.18);
    if (r)
      k.box(C.woodL, BW, 0.035, 0.1, 0, y0 + RH * r + 0.012, KEY_Z + 0.21).box(
        "gold",
        BW,
        0.012,
        0.11,
        0,
        y0 + RH * r + 0.034,
        KEY_Z + 0.21,
      );
  }
  const kk = new Kit();
  kk.add(new THREE.TorusGeometry(0.055, 0.014, 7, 16), "gold", 0, -0.06, 0)
    .add(new THREE.TorusGeometry(0.036, 0.011, 6, 12), "gold", 0.05, -0.11, 0)
    .add(new THREE.TorusGeometry(0.036, 0.011, 6, 12), "gold", -0.05, -0.11, 0)
    .cyl("gold", 0.014, 0.014, 0.27, 0, -0.26, 0, 8)
    .box("gold", 0.075, 0.03, 0.016, 0.04, -0.36, 0)
    .box("gold", 0.055, 0.025, 0.016, 0.03, -0.31, 0)
    .cyl("gold", 0.024, 0.024, 0.02, 0, -0.16, 0, 10);
  const kg = (kk.bake(c.m).children[0] as THREE.Mesh).geometry;
  const items = SKILLS.flatMap((s, r) => s.items.map((n, i) => ({ n, r, i, len: s.items.length }))),
    tint = [C.pink, C.blue, C.must, C.cream, "#cdb9d8"];
  const inst = new THREE.InstancedMesh(kg, c.m.gold, items.length);
  inst.castShadow = true;
  inst.frustumCulled = false;
  g.add(inst);
  const keys = items.map((it, ix) => {
    const pitch = Math.min(1.06, BW / it.len),
      x = (it.i - (it.len - 1) / 2) * pitch,
      y = y0 + RH * (5 - it.r) - 0.08;
    k.cyl("gold", 0.012, 0.012, 0.12, x, y + 0.02, KEY_Z + 0.22, 6, Math.PI / 2);
    const w = Math.min(0.96, pitch - 0.05),
      o = new THREE.Group();
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, 0.28),
      new THREE.MeshBasicMaterial({
        map: sign(it.n.length > 13 ? it.n.replace(/ (\S+)$/, "\n$1") : it.n, c.f.jos, {
          w: 440,
          h: 140,
          bg: tint[it.r],
          fg: C.ink,
          size: 84,
          rule: false,
        }),
      }),
    );
    m.position.set(0, -0.425, 0.035);
    o.add(m);
    g.add(put(o, x, y, KEY_Z + 0.27));
    const hit = new THREE.Mesh(
      new THREE.PlaneGeometry(pitch, RH),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    g.add(put(hit, x, y - 0.25, KEY_Z + 0.34));
    const s = { o, hit, r: it.r, x, y, a: (R() - 0.5) * 0.1, v: 0, ix, last: 0 };
    const jang = (f: number) => {
      s.v += f;
      const n = performance.now();
      if (n - s.last > 160) {
        s.last = n;
        for (let q = 0; q < 3; q++)
          c.snd.tone(2300 + it.r * 260 + q * 900 + R() * 300, { dur: 0.16, gain: 0.05, delay: q * 0.03 });
      }
    };
    hots.push({
      o: hit,
      label: it.n,
      s: () => s.a,
      hover: (on) => {
        if (on) {
          jang(px * 26 || 2.5);
          c.emit("key", ix);
        } else c.emit("key", -1);
      },
      click: () => jang(7),
    });
    return { ...s, s, jang };
  });
  let px = 0;
  const fwd = [0, 0, 0, 0, 0];
  let row = -2,
    byP = -1,
    held = -1;
  const wantRow = (r: number) => {
    held = r;
  };
  // the odd one out: a door with no number, and a portrait of a door opposite
  const dz = KEY_Z + 0.1,
    small = new THREE.Group(),
    sk = new Kit();
  sk.box(C.purple, 0.78, 1.55, 0.05, -0.39, 0.78, 0)
    .box("#7a5689", 0.56, 0.55, 0.02, -0.39, 1.14, 0.035)
    .box("#7a5689", 0.56, 0.55, 0.02, -0.39, 0.42, 0.035)
    .ball("gold", 0.045, -0.68, 0.78, 0.07, 10);
  small.add(sk.bake(c.m));
  g.add(put(small, 4.94, 0, dz + 0.02));
  k.box(C.white, 0.1, 1.7, 0.16, 5.0, 0.85, dz)
    .box(C.white, 0.1, 1.7, 0.16, 4.1, 0.85, dz)
    .box(C.white, 1.0, 0.1, 0.16, 4.55, 1.66, dz)
    .box("#ffe39b", 0.8, 1.56, 0.02, 4.55, 0.78, dz - 0.02)
    .box("gold", 0.34, 0.12, 0.03, 4.55, 1.82, dz);
  k.box(C.white, 0.1, 1.7, 0.16, -5.0, 0.85, dz)
    .box(C.white, 0.1, 1.7, 0.16, -4.1, 0.85, dz)
    .box(C.white, 1.0, 0.1, 0.16, -4.55, 1.66, dz)
    .box(C.blueDeep, 0.8, 1.56, 0.03, -4.55, 0.78, dz)
    .pair("gold", 0.34, 0.12, 0.03, 4.55, 1.82, dz);
  g.add(
    put(
      new THREE.Mesh(
        new THREE.PlaneGeometry(0.5, 0.5),
        new THREE.MeshBasicMaterial({
          map: sign("Linen", c.f.lime, { w: 256, h: 256, bg: C.cream, fg: C.burg, size: 70 }),
        }),
      ),
      -4.55,
      1.05,
      dz + 0.03,
    ),
  );
  let eo = 0,
    ew = 0;
  const egg = () => {
    if (ew) return;
    ew = 1;
    c.snd.tone(90, { dur: 1.1, type: "sawtooth", gain: 0.06, to: 240 });
    setTimeout(() => c.emit("egg"), c.reduced ? 100 : 850);
    setTimeout(() => {
      ew = 0;
    }, 3500);
  };
  hots.push({ o: small, label: "", s: () => eo, click: egg });
  // front desk
  const D = DESK_Z;
  k.box(C.purple, 5.4, 1.02, 0.95, 0, 0.51, D)
    .box(C.wood, 5.7, 0.09, 1.25, 0, 1.06, D)
    .box("gold", 5.72, 0.03, 1.27, 0, 1, D);
  for (let i = -3; i <= 3; i++)
    k.box("#7a5689", 0.64, 0.66, 0.05, i * 0.75, 0.54, D + 0.48).ring(
      "gold",
      0.16,
      0.018,
      i * 0.75,
      0.54,
      D + 0.51,
    );
  g.add(put(new THREE.Mesh(new THREE.PlaneGeometry(7.6, 2.6), c.m.shade), 0, 0.03, D + 0.3, 0, -Math.PI / 2));
  const lamps = lampSet(c, g);
  const dl = [1, -1].map((s) => {
    const x = s * 1.75;
    k.cyl("gold", 0.03, 0.15, 0.46, x, 1.32, D);
    const sh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.36, 0.36, 20, 1),
      new THREE.MeshLambertMaterial({ color: C.must, emissive: "#c06a20", emissiveIntensity: 0.5 }),
    );
    g.add(put(sh, x, 1.72, D));
    const l = lamps.add(x, 1.56, D + 0.2, 2.4, false);
    hots.push({
      o: sh,
      label: "Switch the lamp",
      s: () => +!l.off,
      click: () => {
        l.off = !l.off;
        (sh.material as THREE.MeshLambertMaterial).emissiveIntensity = l.off ? 0 : 0.5;
        c.snd.tone(900, { dur: 0.04, type: "square", gain: 0.06 });
      },
    });
    return l;
  });
  void dl;
  for (const s of [1, -1]) {
    for (let i = 0; i < 4; i++)
      k.box([C.red, C.must, C.blueDeep, C.cream][i], 0.42 - i * 0.03, 0.07, 0.3, s * 1.1, 1.14 + i * 0.07, D);
    k.lathe(
      C.cream,
      [
        [0.1, 0],
        [0.18, 0.14],
        [0.08, 0.32],
        [0.13, 0.4],
      ],
      s * 2.45,
      1.1,
      D,
    );
    for (let i = 0; i < 9; i++)
      k.ball(
        i % 2 ? C.red : C.pink,
        0.1,
        s * 2.45 + Math.cos(i * 1.3) * 0.16,
        1.58 + (i % 3) * 0.1,
        D + Math.sin(i * 1.3) * 0.12,
        8,
      );
  }
  const men = [1, -1].map((s) => {
    const b = bellhop(c);
    g.add(put(b.g, s * 1.02, 0.12, D - 0.75));
    hots.push({
      o: b.g,
      label: "Say hello",
      click: () => {
        bow = 1;
        c.snd.tone(520, { dur: 0.12 });
      },
    });
    return b;
  });
  let bow = 0;
  const letter = new THREE.Group(),
    lk = new Kit();
  lk.box(C.white, 0.56, 0.36, 0.015, 0, 0, 0)
    .box(C.pink, 0.52, 0.012, 0.018, 0, 0.0, 0.002, 0.55)
    .box(C.pink, 0.52, 0.012, 0.018, 0, 0.0, 0.002, -0.55)
    .cyl(C.red, 0.055, 0.055, 0.02, 0, 0, 0.012, 16, Math.PI / 2);
  letter.add(lk.bake(c.m));
  g.add(put(letter, 0, 1.0, D - 0.1));
  let ly = 0,
    lv = 0,
    lw = 0;
  const bell = makeBell(c, () => {
    bow = 1;
    lw = 3.2;
    c.emit("bell");
  });
  g.add(put(bell.g, 0, 1.11, D + 0.32));
  hots.push(bell.hot);
  hots.push({ o: letter, label: "Read the letter", s: () => ly, click: () => c.emit("bell") });
  const ch = new Kit();
  ch.cyl("gold", 0.02, 0.02, 1, 0, H - 0.5, -83.6);
  for (const [r, y] of [
    [1.1, 1],
    [0.6, 0.65],
  ]) {
    ch.ring("gold", r, 0.03, 0, H - y, -83.6, Math.PI / 2);
    for (let i = 0; i < 12; i++)
      ch.ball(
        "#fff2cc",
        0.05,
        Math.cos((i / 12) * 6.283) * r,
        H - y + 0.14,
        -83.6 + Math.sin((i / 12) * 6.283) * r,
        8,
      );
  }
  g.add(ch.bake(c.m, false));
  g.add(k.bake(c.m));
  const O = new THREE.Object3D();
  return {
    g,
    a: 0.77,
    b: 2,
    hots,
    api: {
      ring: bell.ring,
      egg,
      row: (r = 0) => wantRow(r),
      key: (i = 0) => {
        wantRow(items[i]?.r ?? -1);
        keys[i]?.jang(6);
        c.emit("pan", keys[i]?.x ?? 0);
      },
      sway: (v = 0) =>
        keys.forEach((q, i) => {
          q.s.v += v * (0.7 + (i % 5) * 0.15);
        }),
    },
    tick(dt, t, p, cam, ptr) {
      px = clamp(ptr.vx * 0.02, -0.5, 0.5);
      lamps.tick(dt, t, cam.position.z, 14);
      bell.tick(dt);
      // one row at a time comes forward, first by scroll, then by choice
      const q = p > 0.846 && p < 0.915 ? clamp(Math.floor((p - 0.85) / 0.011), 0, 4) : -1;
      if (q !== byP) {
        byP = q;
        held = -1;
      }
      const now = q < 0 ? -1 : held >= 0 ? held : q;
      if (now !== row) {
        row = now;
        c.emit("row", row);
      }
      const wide = cam.userData.w as number,
        dist = cam.position.z - KEY_Z - 0.3,
        far = Math.min(1.55, wide > 700 ? dist - (8 * (cam.userData.f as number)) / wide : 1.55),
        cy = cam.position.y - F[3];
      for (let r = 0; r < 5; r++) fwd[r] = c.reduced ? +(r === row) : damp(fwd[r], +(r === row), 5, dt);
      keys.forEach(({ s }) => {
        const e = Math.max(0, far) * fwd[s.r],
          Y = lerp(s.y, cy + 0.25 + (s.y - 0.25 - cy) * (1 - e / dist), fwd[s.r]),
          Z = KEY_Z + 0.27 + e;
        s.o.position.set(s.x, Y, Z);
        s.hit.position.set(s.x, Y - 0.25, Z + 0.07);
        s.v += (-s.a * 42 - s.v * 1.3) * dt;
        s.a = clamp(s.a + s.v * dt, -0.8, 0.8);
        const a = s.a + Math.sin(t * 1.1 + s.x) * 0.012;
        s.o.rotation.z = a;
        O.position.set(s.x, Y, Z);
        O.rotation.set(0, a * 1.5, a);
        O.updateMatrix();
        inst.setMatrixAt(s.ix, O.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      eo = damp(eo, ew, 4, dt);
      small.rotation.y = eo * 1.7;
      bow = damp(bow, 0, 2.2, dt);
      men.forEach((b) => {
        b.g.rotation.x = Math.sin(Math.min(1, bow) * Math.PI) * 0.35;
        b.head.rotation.y = damp(b.head.rotation.y, ptr.active ? ptr.x * 0.9 : 0, 5, dt);
      });
      lw -= dt;
      lv += (((lw > 0 ? 0.95 : 0) - ly) * 60 - lv * 7) * dt;
      ly += lv * dt;
      letter.position.y = 0.88 + ly;
      letter.rotation.z = lv * 0.05;
      letter.visible = ly > 0.05;
    },
  };
}
