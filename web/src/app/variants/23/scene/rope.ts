/* One stretch of the line: the drawing of a stop, plus the spring in it when someone plucks or pulls. */
import * as THREE from "three";
import { clamp, smooth } from "../../_shared/kit";
import type { Drawing } from "./pen";
import type { Move, Shape } from "./shapes";
import { Tube } from "./tube";

const FIXED = 1 / 120;

export class Rope {
  readonly tube: Tube;
  readonly cap: THREE.Mesh;
  readonly off: Float32Array;
  private vel: Float32Array;
  private moves = new Map<string, Move>();
  private awake = 0;
  private left = 0;
  private held: { at: number; x: number; y: number; z: number } | null = null;
  readonly dots: THREE.Mesh[] = [];
  private near: number[] = [];

  constructor(
    readonly shape: Shape,
    public drawing: Drawing,
    sides: number,
    material: THREE.Material,
    colour: string,
    spark: string,
    readonly group: THREE.Group,
  ) {
    const n = drawing.n;
    this.tube = new Tube(1, n, sides, material);
    this.tube.colour.set(colour);
    this.tube.spark.set(spark);
    this.off = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    const ball = new THREE.SphereGeometry(1, 24, 16),
      white = new Float32Array(ball.attributes.position.count * 3);
    for (let i = 0; i < white.length; i += 3) this.tube.colour.toArray(white, i);
    ball.setAttribute("color", new THREE.BufferAttribute(white, 3));
    this.cap = new THREE.Mesh(ball, material);
    this.cap.castShadow = true;
    group.add(this.tube.mesh, this.cap);
    this.placeDots(shape.dots ?? []);
  }
  private placeDots(at: NonNullable<Shape["dots"]>) {
    this.dots.forEach((d) => this.group.remove(d));
    this.dots.length = this.near.length = 0;
    for (const [x, y, r] of at) {
      const d = new THREE.Mesh(this.cap.geometry, this.cap.material);
      d.castShadow = true;
      d.userData = { home: [x, y], r, moved: [0, 0] };
      let best = 0,
        gap = 1e9;
      for (let i = 0; i < this.drawing.n; i++) {
        const g = Math.abs(this.drawing.pos[i * 3] - x) + Math.abs(this.drawing.pos[i * 3 + 1] - y);
        if (g < gap) [best, gap] = [i, g];
      }
      this.near.push(best);
      this.dots.push(d);
      this.group.add(d);
    }
  }
  /** Draw something else with the same piece of line. */
  redraw(d: Drawing, dots: Shape["dots"] = []) {
    this.drawing = d;
    this.off.fill(0);
    this.vel.fill(0);
    this.placeDots(dots);
  }
  set = (part: string, m: Move) => void this.moves.set(part, m);

  pluck(at: number, x: number, y: number, z: number, wide = 14) {
    for (let i = Math.max(0, at - wide * 4); i < Math.min(this.drawing.n, at + wide * 4); i++) {
      const f = Math.exp(-(((i - at) / wide) ** 2));
      this.vel[i * 3] += x * f;
      this.vel[i * 3 + 1] += y * f;
      this.vel[i * 3 + 2] += z * f;
    }
    this.awake = 3;
  }
  /** Pulls a whole stretch into waves at once and lets it go, the way a hand runs over strings. */
  strum(from: number, to: number, waves: number, high: number) {
    for (let i = from; i < to; i++) {
      const u = (i - from) / (to - from),
        f = Math.sin(u * Math.PI * 2 * waves) * Math.min(1, u * 8, (1 - u) * 8) * high;
      this.off[i * 3 + 1] += f;
      this.off[i * 3 + 2] += f * 0.8;
    }
    this.awake = 3;
  }
  hold(at: number, x: number, y: number, z: number) {
    this.held = { at, x, y, z };
    this.awake = 3;
  }
  release() {
    this.held = null;
  }
  get holding() {
    return !!this.held;
  }

  private springs(dt: number) {
    if (this.awake <= 0) return;
    const { off, vel, held } = this,
      n = this.drawing.n;
    if (held) {
      const w = (2.6 / this.drawing.length) * n,
        k = 1 - Math.exp(-22 * dt);
      for (let i = 0; i < n; i++) {
        const f = Math.exp(-(((i - held.at) / w) ** 2)),
          a = i * 3;
        off[a] += (held.x * f - off[a]) * k;
        off[a + 1] += (held.y * f - off[a + 1]) * k;
        off[a + 2] += (held.z * f - off[a + 2]) * k;
        vel[a] = vel[a + 1] = vel[a + 2] = 0;
      }
      return;
    }
    this.awake -= dt;
    this.left = Math.min(this.left + dt, 0.05);
    while (this.left >= FIXED) {
      this.left -= FIXED;
      for (let i = 3; i < (n - 1) * 3; i++)
        vel[i] += ((off[i - 3] + off[i + 3] - 2 * off[i]) * 2600 - off[i] * 210 - vel[i] * 2.6) * FIXED;
      for (let i = 3; i < (n - 1) * 3; i++) off[i] += vel[i] * FIXED;
    }
    if (this.awake <= 0) {
      off.fill(0);
      vel.fill(0);
    }
  }

  /** `drawn` 0 to 1, `yaw` turns the sculpture, `pulses` are places (in samples) where a request passes. */
  frame(dt: number, drawn: number, yaw: number, pulses: number[], hover: number) {
    this.springs(dt);
    const { drawing: d, tube, off, shape } = this,
      n = d.n,
      out = tube.points,
      half = shape.w / 2 + 0.6;
    out.set(d.pos);
    for (const part of d.parts) {
      const m = this.moves.get(part.name);
      if (!m) continue;
      const { x = 0, y = 0, z = 0, s = 1, sy = 1, rx = 0, ry = 0, rz = 0, m: mix = 0 } = m;
      const [px, py, pz] = part.pivot,
        cz = Math.cos(rz),
        sz = Math.sin(rz),
        cy = Math.cos(ry),
        sn = Math.sin(ry),
        cx = Math.cos(rx),
        sx = Math.sin(rx);
      for (let i = 0; i < n; i++) {
        const w = part.weight[i];
        if (w < 0.001) continue;
        const a = i * 3;
        if (part.alt && mix) for (let k = 0; k < 3; k++) out[a + k] += part.alt[a + k] * mix;
        const X = (out[a] - px) * s,
          Y = (out[a + 1] - py) * s * sy,
          Z = (out[a + 2] - pz) * s;
        const x1 = X * cz - Y * sz,
          y1 = X * sz + Y * cz;
        const x2 = x1 * cy + Z * sn,
          z2 = -x1 * sn + Z * cy;
        const y3 = y1 * cx - z2 * sx,
          z3 = y1 * sx + z2 * cx;
        out[a] += (px + x2 + x - out[a]) * w;
        out[a + 1] += (py + y3 + y - out[a + 1]) * w;
        out[a + 2] += (pz + z3 + z - out[a + 2]) * w;
      }
    }
    this.dots.forEach((q, k) => {
      const a = this.near[k] * 3; // a ball goes where its piece of line goes
      q.userData.moved = [out[a] - d.pos[a], out[a + 1] - d.pos[a + 1]];
    });
    for (let i = 0; i < n; i++) {
      const a = i * 3;
      this.turn(out, a, yaw, half);
      out[a] += off[a];
      out[a + 1] += off[a + 1];
      out[a + 2] += off[a + 2];
      let f = 0;
      for (const p of pulses) {
        const g = (i - p) / 15;
        if (g > -3 && g < 3) f = Math.max(f, Math.exp(-g * g));
      }
      const g = (i - hover) / 26,
        h = hover >= 0 && g > -3 && g < 3 ? Math.exp(-g * g) * 0.16 : 0;
      tube.tint[i] = f;
      tube.radius[i] = shape.r * (1 + f * 0.34 + h) * (shape.thin ? shape.thin(d.pos[a]) : 1);
    }
    const head = Math.round(clamp(drawn) * (n - 1));
    tube.reveal(head + 1);
    tube.mesh.visible = head > 0;
    tube.update();
    this.cap.visible = head > 0 && head < n - 1;
    this.cap.position.fromArray(out, head * 3);
    this.cap.scale.setScalar(tube.radius[head] * 0.995);
    this.dots.forEach((q, k) => {
      const i = this.near[k],
        {
          home: [x, y],
          moved: [mx, my],
          r,
        } = q.userData as { home: number[]; moved: number[]; r?: number },
        show = smooth(clamp((head - i - 30) / 60)),
        v = [x + mx, y + my + (1 - show) * 2, 0.2];
      this.turn(v, 0, yaw, half);
      q.visible = show > 0.02;
      q.position.set(v[0] + off[i * 3] * 1.4, v[1] + off[i * 3 + 1] * 1.4, v[2]);
      q.scale.setScalar((r ?? shape.r * 1.18) * show);
    });
  }
  private turn(v: Float32Array | number[], a: number, yaw: number, half: number) {
    const x = v[a],
      w = 1 - smooth(clamp((Math.abs(x) - half) / 6)),
      c = Math.cos(yaw * w),
      s = Math.sin(yaw * w),
      z = v[a + 2];
    v[a] = x * c + z * s;
    v[a + 2] = z * c - x * s;
  }
  dispose() {
    this.tube.dispose();
    this.cap.geometry.dispose();
  }
}
