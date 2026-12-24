import * as THREE from "three";
import { rng, smooth } from "../../../_shared/kit";
import { C, place, type Build } from "../kit";
import { formation, paint } from "../shapes";

const QUEUE = 8000,
  FIFTY = 50;
/** The longest queue you have ever seen, and fifty people in red who do everything at the same moment. */
export const ticketing: Build = (kit, root) => {
  const az = 0.16,
    r = rng(101),
    crowd = formation(QUEUE + FIFTY + 1);
  /* the queue folds back and forth */
  const rows = 9,
    width = 60,
    pitch = 3.7,
    z0 = -5,
    across = 5,
    path = rows * (width + pitch * 0.9);
  const at = (s: number, side: number, out: { x: number; z: number; r: number }) => {
    const leg = width + pitch * 0.9,
      i = Math.min(rows - 1, Math.floor(s / leg)),
      f = s - i * leg,
      dir = i % 2 ? -1 : 1,
      zc = z0 + i * pitch;
    if (f <= width) {
      out.x = dir * (width / 2 - f);
      out.z = zc + side * dir;
      out.r = dir * (Math.PI / 2);
    } else {
      const q = ((f - width) / (pitch * 0.9)) * Math.PI;
      out.x = -dir * (width / 2 + Math.sin(q) * (pitch / 2 + side));
      out.z = zc + pitch / 2 - Math.cos(q) * (pitch / 2 - side * 0);
      out.r = Math.PI;
    }
    return out;
  };
  root.add(kit.flat(kit.rrect(70, rows * pitch + 1.6, 5, 0, -(z0 + ((rows - 1) * pitch) / 2)), "#fff3b0"));
  for (let i = 1; i < rows; i++) {
    const rail = kit.block(width - 2, 0.5, 0.18, C.navy, 0.06);
    rail.position.set(i % 2 ? 2.4 : -2.4, 0.5, z0 + (i - 0.5) * pitch);
    root.add(rail);
  }
  /* the stadium */
  const bowl = new THREE.Group();
  [
    [15.5, 7.2, C.leaf],
    [13, 5, C.white],
    [10.6, 3, C.leaf],
  ].forEach(([rad, h, c]) => {
    const s = kit.disc(rad as number);
    s.holes = [kit.disc((rad as number) - 2.5)];
    bowl.add(kit.slab(s, h as number, c as string, 0.2));
  });
  bowl.add(kit.flat(kit.disc(8.2), "#5fcf8a", 0.1));
  const stage = kit.block(8, 1.6, 5, C.cobalt, 0.2);
  bowl.add(stage);
  bowl.scale.set(1.5, 1, 0.82);
  root.add(place(bowl, -7, 0, -23));
  root.add(place(kit.sign("Seats", { bg: C.leaf, fg: C.white, size: 2.4, post: 1.4 }), -7, 1.6, -23, az));
  root.add(
    place(kit.sign("Queue of 1M+", { bg: C.tomato, fg: C.white, size: 2.4, post: 2.2 }), 23, null, -9.6, az),
  );

  /* the monitor: one lamp for each session */
  let phase = -1;
  const words = ["Ready", "In the queue", "Seats"];
  const tones = ["#cfd6ea", C.butter, "#49d488"];
  const monitor = kit.canvas(760, 480, () => {});
  const drawMonitor = () =>
    monitor.redraw((g) => {
      g.fillStyle = C.navy;
      g.fillRect(0, 0, 760, 480);
      kit.type(g, 54);
      g.fillStyle = C.white;
      g.fillText(`50 sessions: ${words[phase]}`, 380, 62);
      for (let i = 0; i < 50; i++) {
        g.fillStyle = tones[phase];
        g.beginPath();
        g.roundRect(40 + (i % 10) * 69, 122 + Math.floor(i / 10) * 68, 57, 54, 10);
        g.fill();
      }
    });
  phase = 0;
  drawMonitor();
  const screen = kit.panel(21, 13.4, 1, C.navy, monitor.t, 0.4);
  root.add(place(screen, 30, 0, -21, 0.02));

  const s0 = new Float32Array(QUEUE),
    side = new Float32Array(QUEUE),
    tmp = { x: 0, z: 0, r: 0 };
  for (let k = 0; k < QUEUE; k++) {
    s0[k] = (k / QUEUE) * path + r() * 0.2;
    side[k] = ((k % across) - (across - 1) / 2) * 0.56 + (r() - 0.5) * 0.16;
    paint(crowd, k, ["#7f8fe0", "#a9b5f0", C.white, C.sky, "#5b6bc9", "#dfe6ff"][Math.floor(r() * 6)]);
  }
  for (let q = 0; q < FIFTY; q++) paint(crowd, QUEUE + q, C.tomato);
  const boss = QUEUE + FIFTY;
  paint(crowd, boss, C.tomato);
  crowd.s[boss] = 3.4;
  const padX = -12,
    padZ = 32.5;
  root.add(kit.flat(kit.rrect(33, 9.6, 2, padX + 2, -padZ), C.white));
  // fifty places, which stay visible when the sessions have left
  for (let q = 0; q < FIFTY; q++)
    root.add(
      kit.flat(kit.disc(0.62, padX - 6 + (q % 10) * 2.4, 3.2 - Math.floor(q / 10) * 1.75 - padZ), "#ffc9c2"),
    );
  root.add(
    place(
      kit.sign("Controller", { bg: C.tomato, fg: C.white, size: 2.4, post: 0 }),
      padX + 29,
      0,
      padZ + 1,
      az,
    ),
  );
  crowd.x[boss] = padX - 11;
  crowd.z[boss] = padZ + 0.6;
  crowd.r[boss] = Math.PI / 2;
  let from = -2,
    time = 0;
  return {
    crowd,
    cam: { at: [0, 1, 0.4], az, el: 0.88, w: 77, h: 71 },
    rogue: { reach: 42, z: 39 },
    update({ t }) {
      time = t;
      for (let k = 0; k < QUEUE; k++) {
        const s = (((s0[k] - t * 0.9) % path) + path) % path;
        at(s, side[k], tmp);
        if (Math.abs(tmp.z - crowd.z[k]) > 8) crowd.jump[k] = 1;
        crowd.x[k] = tmp.x;
        crowd.z[k] = tmp.z;
        crowd.r[k] = -tmp.r;
        crowd.s[k] = 0.94;
      }
      const a = (t - from) % 13,
        want = a < 2 ? 0 : a < 6.4 ? 1 : 2;
      if (want !== phase) {
        phase = want;
        drawMonitor();
      }
      for (let q = 0; q < FIFTY; q++) {
        const k = QUEUE + q,
          c = q % 10,
          j = Math.floor(q / 10);
        crowd.s[k] = 2.3;
        crowd.y[k] = 0;
        if (phase === 0) {
          crowd.x[k] = padX - 6 + c * 2.4;
          crowd.z[k] = padZ - 3.2 + j * 1.75;
          crowd.r[k] = Math.PI;
        } else if (phase === 1) {
          // everyone takes a gap in the queue, in formation, and steps forward together
          const beat = Math.floor((a - 2) * 1.6) + smooth(((a - 2) * 1.6) % 1);
          crowd.x[k] = -25 + c * 5.4 + beat * 0.5;
          crowd.z[k] = z0 + (2 + j) * pitch - pitch * 0.5;
          crowd.r[k] = Math.PI;
        } else {
          const g = (q / FIFTY) * Math.PI * 2;
          crowd.x[k] = -7 + Math.cos(g) * 11.75 * 1.5;
          crowd.z[k] = -23 + Math.sin(g) * 11.75 * 0.82;
          crowd.y[k] = 5;
          crowd.r[k] = Math.atan2(-Math.cos(g), -Math.sin(g));
        }
        crowd.arm[k] = phase === 2 || (phase === 1 && a % 1.25 < 0.4) ? 1 : 0;
      }
      crowd.arm[boss] = a < 0.8 || (a > 2 && a < 3) ? 1 : 0;
    },
    act() {
      from = time - 2;
      return "Fifty sessions, one start.";
    },
    who: (k) =>
      k === boss
        ? "The controller. One place starts all fifty."
        : k >= QUEUE
          ? `Session ${k - QUEUE + 1} of 50, with its own profile.`
          : "One of the 1M+ in the queue. 8,000 of them are drawn here.",
  };
};
