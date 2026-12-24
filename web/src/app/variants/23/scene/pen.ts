/* The pen: a path is written with straight and curved strokes, then turned into evenly spaced samples. */
import { clamp, smooth } from "../../_shared/kit";

export type P = [number, number, number?];
/** Where the line crosses from one stop to the next. */
export const LEAD_Y = -4.2;
export const SPACING = 56;

/** Points on a smooth curve through `p` (centripetal, so loops stay round and never overshoot). */
export function through(p: P[], per = 14): P[] {
  if (p.length < 2) return p;
  const at = (i: number): [number, number, number] => {
    const q = p[clamp(i, 0, p.length - 1)];
    return [q[0], q[1], q[2] ?? 0];
  };
  const out: P[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const b = at(i),
      c = at(i + 1);
    const a = i
      ? at(i - 1)
      : ([2 * b[0] - c[0], 2 * b[1] - c[1], 2 * b[2] - c[2]] as [number, number, number]);
    const d =
      i < p.length - 2
        ? at(i + 2)
        : ([2 * c[0] - b[0], 2 * c[1] - b[1], 2 * c[2] - b[2]] as [number, number, number]);
    const gap = (m: number[], n: number[]) =>
      Math.max(1e-3, Math.hypot(m[0] - n[0], m[1] - n[1], m[2] - n[2]) ** 0.5);
    const t1 = gap(a, b),
      t2 = t1 + gap(b, c),
      t3 = t2 + gap(c, d);
    for (let k = 0; k < per; k++) {
      const t = t1 + ((t2 - t1) * k) / per,
        q: number[] = [];
      for (let m = 0; m < 3; m++) {
        const A1 = ((t1 - t) * a[m] + t * b[m]) / t1,
          A2 = ((t2 - t) * b[m] + (t - t1) * c[m]) / (t2 - t1),
          A3 = ((t3 - t) * c[m] + (t - t2) * d[m]) / (t3 - t2);
        const B1 = ((t2 - t) * A1 + t * A2) / t2,
          B2 = ((t3 - t) * A2 + (t - t1) * A3) / (t3 - t1);
        q.push(((t2 - t) * B1 + (t - t1) * B2) / (t2 - t1));
      }
      out.push(q as P);
    }
  }
  out.push(at(p.length - 1));
  return out;
}

export type Label = { at: number; text: string; dx: number; dy: number };
export type Part = {
  name: string;
  weight: Float32Array;
  pivot: [number, number, number];
  from: number;
  to: number;
  alt?: Float32Array;
};
export type Drawing = { n: number; pos: Float32Array; parts: Part[]; labels: Label[]; length: number };

export class Pen {
  private p: P[] = [];
  private tag: number[] = [];
  private names: { name: string; pivot: [number, number, number]; alt?: P[] }[] = [
    { name: "", pivot: [0, 0, 0] },
  ];
  private cur = 0;
  private marks: { i: number; text: string; dx: number; dy: number }[] = [];

  /** Straight strokes to each point. Corners are rounded at the end. */
  line(...pts: P[]) {
    for (const q of pts) {
      this.p.push([q[0], q[1], q[2] ?? 0]);
      this.tag.push(this.cur);
    }
    return this;
  }
  /** A smooth stroke through the points, starting where the pen is. */
  curve(...pts: P[]) {
    const last = this.p[this.p.length - 1];
    return this.line(...through(last ? [last, ...pts] : pts).slice(last ? 1 : 0));
  }
  /** Part of an ellipse, angles in turns. `dz` moves the pen towards the viewer on the way. */
  arc(cx: number, cy: number, rx: number, ry: number, from: number, to: number, z0 = 0, z1 = z0) {
    const n = Math.max(6, Math.ceil(Math.abs(to - from) * 40)),
      out: P[] = [];
    for (let k = 0; k <= n; k++) {
      const a = (from + ((to - from) * k) / n) * Math.PI * 2;
      out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z0 + ((z1 - z0) * k) / n]);
    }
    return this.line(...out);
  }
  /** Rounded box drawn clockwise from the bottom left corner, back to it. */
  box(x0: number, y0: number, x1: number, y1: number, r: number, z = 0, z1 = z) {
    const e: P[] = [[x0 + r, y0]];
    const corner = (cx: number, cy: number, a: number) => {
      for (let k = 0; k <= 8; k++) {
        const t = (a - k / 32) * Math.PI * 2;
        e.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
      }
    };
    corner(x0 + r, y0 + r, 0.75);
    corner(x0 + r, y1 - r, 0.5);
    corner(x1 - r, y1 - r, 0.25);
    corner(x1 - r, y0 + r, 0);
    e.push([x0 + r, y0]);
    return this.line(...e.map((q, i): P => [q[0], q[1], z + ((z1 - z) * i) / (e.length - 1)]));
  }
  /** From here on the strokes belong to a part that can move by itself. An empty name ends it. */
  part(name: string, pivot: [number, number, number] = [0, 0, 0], alt?: P[]) {
    const k = this.names.findIndex((n) => n.name === name);
    if (k >= 0) this.cur = k;
    else {
      this.names.push({ name, pivot, alt });
      this.cur = this.names.length - 1;
    }
    return this;
  }
  /** Name the spot the pen is at. dx and dy move the word away from the line, in units of the drawing. */
  label(text: string, dx = 0, dy = 0) {
    this.marks.push({ i: this.p.length - 1, text, dx, dy });
    return this;
  }
  /** Samples at even distances. `soft` is the length over which corners are rounded, `apart` keeps crossings apart in depth. */
  finish(n: number, soft: number, apart: number): Drawing {
    const { p, tag } = this,
      len = [0];
    for (let i = 1; i < p.length; i++)
      len.push(
        len[i - 1] +
          Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], (p[i][2] ?? 0) - (p[i - 1][2] ?? 0)),
      );
    const total = len[len.length - 1];
    let pos = new Float32Array(n * 3);
    const own = new Uint8Array(n);
    for (let i = 0, k = 0; i < n; i++) {
      const s = (i / (n - 1)) * total;
      while (k < p.length - 2 && len[k + 1] < s) k++;
      const f = clamp((s - len[k]) / Math.max(1e-6, len[k + 1] - len[k]));
      for (let m = 0; m < 3; m++) pos[i * 3 + m] = (p[k][m] ?? 0) + ((p[k + 1][m] ?? 0) - (p[k][m] ?? 0)) * f;
      own[i] = tag[f > 0.5 ? k + 1 : k];
    }
    pos = blur(pos, 3, Math.round((soft / total) * n));
    if (apart) separate(pos, n, total / n, apart);
    const parts: Part[] = [];
    this.names.forEach((q, k) => {
      if (!k) return;
      let w: Float32Array = new Float32Array(n),
        from = n,
        to = 0;
      for (let i = 0; i < n; i++)
        if (own[i] === k) {
          w[i] = 1;
          from = Math.min(from, i);
          to = i;
        }
      w = blur(w, 1, Math.round((0.5 / total) * n)) as Float32Array;
      const part: Part = { name: q.name, weight: w, pivot: q.pivot, from, to };
      if (q.alt) {
        const other = new Pen();
        other.line(...q.alt);
        const d = other.finish(to - from + 1, soft, apart);
        part.alt = new Float32Array(n * 3);
        for (let i = from; i <= to; i++)
          for (let m = 0; m < 3; m++) part.alt[i * 3 + m] = d.pos[(i - from) * 3 + m] - pos[i * 3 + m];
        part.alt = blur(part.alt, 3, 4) as Float32Array;
      }
      parts.push(part);
    });
    const labels = this.marks.map((m) => ({
      at: Math.round((len[m.i] / total) * (n - 1)),
      text: m.text,
      dx: m.dx,
      dy: m.dy,
    }));
    return { n, pos, parts, labels, length: total };
  }
}

/** Two passes of a running average: rounds corners the way a bent tube would. */
function blur(a: Float32Array, size: number, w: number): Float32Array<ArrayBuffer> {
  let src = new Float32Array(a);
  const n = a.length / size;
  for (let pass = 0; pass < 2 && w > 0; pass++) {
    const out = new Float32Array(a.length);
    for (let i = 0; i < n; i++) {
      const r = Math.min(w, i, n - 1 - i);
      for (let m = 0; m < size; m++) {
        let s = 0;
        for (let k = -r; k <= r; k++) s += src[(i + k) * size + m];
        out[i * size + m] = s / (2 * r + 1);
      }
    }
    src = out;
  }
  return src;
}

/** Where the line crosses itself, the later stroke moves to the front, so nothing cuts through anything. */
function separate(pos: Float32Array, n: number, step: number, gap: number) {
  const m = Math.min(n, 420),
    at = (k: number) => Math.round((k / (m - 1)) * (n - 1)),
    near = Math.ceil((gap * 2.4) / ((step * n) / m));
  const z = new Float32Array(m),
    pairs: number[] = [];
  for (let a = 0; a < m; a++) {
    z[a] = pos[at(a) * 3 + 2];
    for (let b = a + near; b < m; b++)
      if (Math.hypot(pos[at(a) * 3] - pos[at(b) * 3], pos[at(a) * 3 + 1] - pos[at(b) * 3 + 1]) < gap * 0.9)
        pairs.push(a, b);
  }
  if (!pairs.length) return;
  const base = z.slice();
  for (let it = 0; it < 40; it++) {
    for (let k = 0; k < pairs.length; k += 2) {
      const a = pairs[k],
        b = pairs[k + 1],
        d = z[b] - z[a],
        front = base[b] >= base[a] - 0.05 ? 1 : -1;
      if (d * front < gap) {
        const push = (gap - d * front) * 0.25 * front;
        z[a] -= push;
        z[b] += push;
      }
    }
    for (let k = 1; k < m - 1; k++) z[k] = z[k] * 0.5 + (z[k - 1] + z[k + 1]) * 0.25;
  }
  for (let i = 0; i < n; i++) {
    const f = (i / (n - 1)) * (m - 1),
      k = Math.min(m - 2, Math.floor(f));
    pos[i * 3 + 2] = z[k] + (z[k + 1] - z[k]) * (f - k);
  }
}

/** The way in and out: along the bottom, with a loop where one colour ends and the next begins. */
export function leadIn(pen: Pen) {
  pen
    .line([-SPACING / 2, LEAD_Y])
    .curve(
      [-25.2, LEAD_Y],
      [-23, LEAD_Y + 0.7],
      [-22, LEAD_Y + 2.6, 0.3],
      [-23.4, LEAD_Y + 3.6, 0.6],
      [-24.8, LEAD_Y + 2.5, 0.9],
      [-23.2, LEAD_Y + 0.5, 1],
      [-19.8, LEAD_Y, 0.6],
      [-10, LEAD_Y],
    );
}
export function leadOut(pen: Pen) {
  pen.line([SPACING / 2, LEAD_Y]);
}
export const ease = (t: number) => smooth(clamp(t));
/** 0 to 1 with a springy overshoot at the end. */
export const spring = (t: number) =>
  t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(11 * t) * (1 - t);
