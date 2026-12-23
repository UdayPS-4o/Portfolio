import * as THREE from "three";
import { clamp, rng, smooth, span } from "../../../_shared/kit";
import { PROJECT_FLOW } from "../../../_shared/story";
import { C, Cycle, Spring, V, back } from "../lib";
import { lightTags, type Ctx, type Pick, type Station } from "./types";

const { PI } = Math,
  N = 50,
  A0 = (13 * PI) / 180,
  A1 = PI - A0,
  R0 = 3.4,
  R1 = 8.9,
  CZ = 6.4;

/** A stadium seen from above. One button in the middle, fifty lanes, fifty marbles that leave in the same instant. */
export function ticketing({ kit, sfx, burst, say, step, calm }: Ctx): Station {
  const { mats, add, box, cyl, mesh } = kit,
    g = new THREE.Group(),
    flow = PROJECT_FLOW.ticketing;
  const tags = flow.map((f, k) => kit.tag(f.name, { h: 0.95, w: [3.1, 3.5, 2.2, 2.2, 2.5][k] }));
  const ang = (k: number) => A1 - ((k + 0.5) / N) * (A1 - A0),
    at = (a: number, r: number, y: number, v = V()) => v.set(Math.cos(a) * r, y, CZ - Math.sin(a) * r);
  const sector = (r0: number, r1: number, y0: number, y1: number, a0: number, a1: number, m: THREE.Material) => {
    const s = new THREE.Shape();
    s.absarc(0, 0, r1, a0, a1, false);
    s.absarc(0, 0, r0, a1, a0, true);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 60 });
    geo.rotateX(-PI / 2);
    const o = mesh(geo, m);
    add(o, g, 0, y0, CZ);
    return o;
  };
  /* the floor of the lanes in five colours, the walls between them, and the stands */
  const HUES = [C.sun, C.tomato, "#fff1d2", C.cobalt, C.sun],
    TOP = 0.55;
  for (let k = 0; k < 5; k++) {
    const a = A0 + ((A1 - A0) * k) / 5;
    sector(R0 - 0.4, R1, 0.1, TOP, a, a + (A1 - A0) / 5, kit.paint(HUES[k], 0.5));
  }
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    Y = V(0, 1, 0),
    pos = V(),
    sc = V(),
    col = new THREE.Color();
  const walls = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.26, 0.045), mats.birch, N + 1);
  for (let k = 0; k <= N; k++) {
    const a = A1 - (k / N) * (A1 - A0);
    m4.compose(at(a, (R0 + R1) / 2, TOP + 0.13, pos), q.setFromAxisAngle(Y, a), sc.set(R1 - R0, 1, 1));
    walls.setMatrixAt(k, m4);
  }
  walls.castShadow = true;
  g.add(walls);
  const stands = [mats.birch, mats.cobalt, mats.birch, mats.tomato];
  for (let k = 0; k < 4; k++) sector(R1 + 0.1 + k * 1.05, R1 + 1.1 + k * 1.05, 0, 0.75 + k * 0.72, A0 - 0.05, A1 + 0.05, stands[k]);
  // fifty seats, one for each session
  const seats = new THREE.InstancedMesh(new THREE.BoxGeometry(0.44, 0.62, 0.44), new THREE.MeshStandardMaterial({ roughness: 0.35 }), N);
  seats.castShadow = true;
  seats.frustumCulled = false;
  g.add(seats);

  /* everybody else: the crowd that arrives in the same second */
  const rand = rng(7),
    FANS = 1000,
    fanG = new THREE.CapsuleGeometry(0.1, 0.2, 3, 8),
    fans = new THREE.InstancedMesh(fanG, new THREE.MeshStandardMaterial({ roughness: 0.6 }), FANS),
    spot = Array.from({ length: FANS }, (_, k) => {
      // most stand in the upper stands, the rest press in at both ends
      const inStand = k < 620,
        tier = k % 3,
        a = inStand ? A0 + rand() * (A1 - A0) : (k % 2 ? 0 : PI) + (rand() - 0.5) * 0.02,
        r = inStand ? R1 + 1.35 + tier * 1.05 + rand() * 0.6 : 0;
      const p = inStand ? at(a, r, 0.75 + (tier + 1) * 0.72 + 0.25) : V((k % 2 ? 1 : -1) * (5.4 + rand() * 5.2), 0.25, CZ - 0.6 + rand() * 2.7);
      return { p, ph: rand() * 6.28 };
    });
  const crowdC = ["#fff1d2", "#ffd98a", "#f7b5a0", "#bcd6fa", "#e9604a", "#3f7a62"];
  spot.forEach((_, k) => fans.setColorAt(k, col.set(crowdC[Math.floor(rand() * 6)])));
  fans.castShadow = true;
  fans.frustumCulled = false;
  g.add(fans);
  const queue = tags[2];
  add(queue.g, g, -8, 0.9, CZ + 0.4);
  const crowdTag = kit.tag("1M+ users", { h: 0.95, w: 3.3 });
  add(crowdTag.g, g, 8, 0.9, CZ + 0.4);

  /* the one button */
  add(cyl(2.6, 2.8, 0.7, mats.birch, 56), g, 0, 0.35, CZ);
  add(cyl(2.2, 2.3, 0.5, mats.steel, 56), g, 0, 0.8, CZ);
  const cap = new THREE.Group();
  add(cap, g, 0, 1, CZ);
  const dome = mesh(
    new THREE.LatheGeometry(
      [
        [1.9, 0],
        [1.85, 0.4],
        [1.55, 0.72],
        [0.9, 0.9],
        [0.001, 0.95],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      56,
    ),
    mats.tomato,
  );
  cap.add(dome);
  const go = kit.letter("50", 1.15, 0.16, mats.cream, mats.cream).mesh;
  go.rotation.x = -PI / 2;
  add(go, cap, 0, 0.93, 0.42);
  add(tags[0].g, g, 0, 0.75, CZ + 2.6);
  tags[1].g.position.set(-4.7, 1, CZ - 2.4);
  tags[1].g.visible = true;
  g.add(tags[1].g);
  tags[3].g.position.set(4.7, 1, CZ - 2.4);
  g.add(tags[3].g);

  /* the monitor behind the stands: one line for each session */
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 320;
  const c = cv.getContext("2d")!,
    tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  add(box(11, 3.7, 0.4, mats.steel, 0.14), g, 0, 5, -8);
  for (const x of [-4.4, 4.4]) add(box(0.5, 4, 0.5, mats.birch, 0.06), g, x, 2, -8.2);
  add(new THREE.Mesh(new THREE.PlaneGeometry(10.6, 3.3), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })), g, 0, 5, -7.78);
  add(tags[4].g, g, 0, 6.8, -7.9);
  let shown = -1;
  const draw = (f: number[], key: number) => {
    if (key === shown) return;
    shown = key;
    c.fillStyle = "#fff8ea";
    c.fillRect(0, 0, 1024, 320);
    const inside = f.filter((x) => x >= 1).length;
    c.fillStyle = "#23262b";
    c.font = `96px ${kit.display}`;
    c.textAlign = "left";
    c.fillText(`${inside} of ${N}`, 36, 100);
    c.font = `800 46px ${kit.text}`;
    c.fillText("sessions through the queue", 380, 92, 610);
    f.forEach((x, k) => {
      const X = 36 + k * 19.1;
      c.fillStyle = "#eddcb8";
      c.fillRect(X, 135, 14, 155);
      c.fillStyle = [C.sun, C.cobalt, C.tomato, C.tomato, C.sun][Math.floor(k / 10)];
      c.fillRect(X, 290 - 155 * clamp(x), 14, 155 * clamp(x));
    });
    tex.needsUpdate = true;
  };

  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 13), new THREE.MeshStandardMaterial({ color: C.tomato, roughness: 0.16 }), N);
  balls.castShadow = true;
  balls.frustumCulled = false;
  g.add(balls);
  const late = Array.from({ length: N }, (_, k) => 0.1 * Math.sin(k * 1.7) + 0.1 + rand() * 0.12),
    prog: number[] = Array(N).fill(0);
  const FIRE = 1.5,
    cyc = new Cycle(7.2, [0, FIRE, FIRE + 0.8, FIRE + 1.9, FIRE + 3], step, calm, 5),
    press = new Spring(0, 0, 260, 14);
  const open = () => {
    cyc.play();
    cyc.t = FIRE - 0.18;
    press.kick(-17);
    sfx.thud();
  };
  const picks: Pick[] = [{ obj: cap, cursor: "pointer", down: open }];
  let fired = false,
    all = false;
  return {
    g,
    picks,
    play: open,
    probe: () => [cyc.n, prog.filter((x) => x >= 1).length],
    update(_q, dt, t, live) {
      const run = cyc.tick(dt, live),
        f = run - FIRE;
      lightTags(tags, live ? cyc.step : -1, dt);
      crowdTag.step(dt);
      if (f > 0 !== fired) {
        fired = f > 0;
        if (fired) {
          press.kick(-9);
          for (let k = 0; k < 8; k++) sfx.knock(260 + k * 60, 0.06);
        }
      }
      cap.position.y = 1 + clamp(press.step(dt), -0.45, 0.2) * 0.9;
      for (let k = 0; k < N; k++) {
        // out of the gate together, a pause in the queue, and then through
        const x = clamp((f - late[k] * 0.3) / 3.2),
          u = x < 0.38 ? 0.5 * Math.sin((x / 0.38) * PI * 0.5) : x < 0.58 ? 0.5 + 0.06 * ((x - 0.38) / 0.2) : 0.56 + 0.44 * smooth((x - 0.58) / 0.42);
        prog[k] = f <= 0 ? 0 : x >= 1 ? 1 : u;
        const a = ang(k),
          r = R0 + (R1 - 0.35 - R0) * u,
          size = 0.026 * r + 0.02;
        at(a, r, TOP + size, pos);
        const inn = smooth(span(f, 3.2 + late[k], 3.6 + late[k]));
        if (inn > 0) {
          at(a, R1 + 0.6, 0.75 + size + Math.sin(inn * PI) * 1.4, sc);
          pos.lerp(sc, inn);
        }
        m4.compose(pos, q.setFromAxisAngle(Y, a), sc.setScalar(size));
        balls.setMatrixAt(k, m4);
        const sit = back(span(f, 3.5 + late[k], 3.9 + late[k]));
        m4.compose(at(a, R1 + 0.62, 0.75 + 0.31 * Math.max(0.1, sit), pos), q, sc.set(1, Math.max(0.1, sit), 1));
        seats.setMatrixAt(k, m4);
        seats.setColorAt(k, col.set(sit > 0.3 ? C.sun : "#fff1d2"));
      }
      balls.instanceMatrix.needsUpdate = seats.instanceMatrix.needsUpdate = true;
      if (seats.instanceColor) seats.instanceColor.needsUpdate = true;
      const loud = f > 0 ? 1 : 0.35;
      spot.forEach((s, k) => {
        const j = Math.max(0, Math.sin(t * (5 + (k % 5) * 0.5) + s.ph)) * 0.22 * loud;
        m4.makeTranslation(s.p.x, s.p.y + (calm ? 0 : j), s.p.z);
        fans.setMatrixAt(k, m4);
      });
      fans.instanceMatrix.needsUpdate = true;
      draw(prog, f <= 0 ? 0 : Math.min(60, Math.floor(f * 12)));
      const done = f > 4;
      if (done !== all) {
        all = done;
        if (done && live) {
          sfx.bell();
          say("All 50 through");
          for (const a of [0.5, 1.1, 1.6, 2.1, 2.7]) burst(g.localToWorld(at(a, R1 + 1, 2.5)), 14, 0.9);
        }
      }
    },
  };
}
