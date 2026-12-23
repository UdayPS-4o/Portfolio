/* What the line draws at each stop, and how its parts move while the system runs. */
import { clamp, lerp } from "../../_shared/kit";
import { SKILLS } from "../../_shared/content";
import { LEAD_Y, Pen, SPACING, ease, leadIn, leadOut, spring, through, type Drawing, type P } from "./pen";
import { word } from "./letters";

export type Move = { x?: number; y?: number; z?: number; s?: number; sy?: number; rx?: number; ry?: number; rz?: number; m?: number };
/** A loose ball: the point on an i, the hole of a map pin. */
export type Dot = [x: number, y: number, r?: number];
export type Beat = {
  /** 0 to 1 through a run, 1 at rest */ run: number;
  /** runs so far */ n: number;
  t: number;
  set: (part: string, move: Move) => void;
};
export type Shape = {
  draw: (pen: Pen) => void;
  /** thickness of the line, samples along it, rounding of corners */ r: number;
  samples?: number;
  soft?: number;
  dots?: Dot[];
  move?: (b: Beat) => void;
  /** seconds one run takes */ takes: number;
  /** the size the picture needs, and its middle */ w: number;
  h: number;
  y: number;
  /** how far the sculpture stands turned, and the camera's height */ yaw: number;
  tilt: number;
  /** words fill the width above the text instead of standing beside it */ wide?: boolean;
  /** where the line itself gets thinner, by x */ thin?: (x: number) => number;
};

/** One bump that comes and goes while f passes from a to b. */
const bump = (f: number, a: number, b: number) => (f <= a || f >= b ? 0 : Math.sin(((f - a) / (b - a)) * Math.PI));
const step = (f: number, a: number, b: number) => clamp((f - a) / (b - a));

const wordShape = (text: string, size: number, y: number, h: number, yaw: number, tilt: number, r: number): Shape => {
  const w = word(text, size), up = ([a, b, c]: P): P => [a, b + y, c];
  return {
    r, soft: 0.1 * size, samples: 1500, takes: 2.4, wide: true, yaw, tilt, w: w.width + 1.4, h, y: 0,
    dots: w.dots.map(([a, b]): Dot => [a, b + y]),
    draw: (pen) => {
      const first = up(w.path[0]);
      if (first[1] > 0) pen.line([-SPACING / 2, LEAD_Y]);
      else leadIn(pen);
      // capitals are entered from above, so the way in does not look like one more letter
      if (first[1] > 0) pen.curve([-17, LEAD_Y + 1], [Math.min(first[0] - 4, -13), first[1] - 1.6], first);
      else pen.curve([Math.min(first[0] - 2.4, -7), LEAD_Y], first);
      pen.line(...w.path.map(up));
      const end = up(w.path[w.path.length - 1]);
      pen.curve([end[0] + 0.9, end[1] + 0.35], [end[0] + 2.2, end[1] - 0.6], [end[0] + 4, LEAD_Y]);
      leadOut(pen);
    },
  };
};

/* a knot that nobody documented, and the same line once it is understood */
const TANGLE = through(
  [[-0.9, -1.2], [-1.6, 0.2], [0.9, 1.7], [0.6, -0.1], [-1.9, 1.3], [-0.3, 2.5], [1.2, 0.8], [-0.9, 0.1], [-1.3, 2.1], [0.7, 2.2], [-0.1, 0.4], [-1.9, 0.6], [0.2, 1.5], [1.1, 1.9], [-0.6, 1.1], [-1.2, -0.3], [-1.5, -1.5]], 12);
const CLOVER: P[] = [[-0.9, -1.2, 0], [-0.7, -0.4, 0], ...Array.from({ length: 121 }, (_, k): P => {
  const a = Math.PI / 4 + (k / 120) * Math.PI * 2, r = 1.95 * Math.cos(2 * a); // four even petals
  return [-0.4 + Math.cos(a) * r, 1.15 + Math.sin(a) * r, (k / 120) * 0.9 - 0.3];
}), [-1.1, -0.2, -0.2], [-1.5, -1.5, 0]];

const ENVELOPE: P[] = [[-4, -2.6, 0.5], [-4, 2.6, 0.5], [0, -0.5, 0.9], [4, 2.6, 0.5], [-4, 2.6, 0.1], [-4, -2.6, 0.1], [-1.1, 0.05, 0.3], [-4, -2.6, 0.5], [4, -2.6, 0.5], [1.1, 0.05, 0.3], [4, -2.6, 0.1], [4, 2.6, 0.1], [4, -2.6, -0.2]];
const PLANE: P[] = [[-4.4, -0.2, 1.8], [4.6, 3.0, 0], [-2.9, -0.6, 0.5], [-2.2, -2.6, 0], [4.6, 3.0, 0], [-4.4, 1.6, -2], [-2.9, -0.6, -0.5], [4.6, 3.0, 0], [-2.9, -0.6, 0.5], [-4.4, -0.2, 1.8], [-2.9, -0.6, 0], [-2.2, -2.6, 0], [4, -2.6, -0.2]];

const PRICE: P[] = [[-5, -1.6], [-4.2, -0.5], [-3.5, -1.2], [-2.5, 0.9], [-1.7, 0], [-0.8, 0.5], [0.2, -0.9], [1.2, 1.2], [2, 0.5], [3, 2.4], [3.8, 1.5], [5, 2.9]];
export const priceLine = (): P[] => PRICE;

export const SHAPES: Shape[] = [
  /* Intro */
  { ...wordShape("Uday", 2.75, -1.2, 9.9, -0.16, 0.06, 0.42) },

  /* About: a head with a knot in it */
  {
    r: 0.25, takes: 2.2, w: 8, h: 8.6, y: -0.2, yaw: -0.3, tilt: 0.05, samples: 1300, soft: 0.22,
    draw: (pen) => {
      leadIn(pen);
      pen.curve([-3, LEAD_Y], [-1.2, -3.7], [-0.7, -2.4], [-0.9, -1.2]);
      pen.part("knot", [-0.4, 1, 0], CLOVER).line(...TANGLE.map(([a, b], i): P => [-0.5 + (a + 0.5) * 1.25, 0.9 + (b - 0.9) * 1.2, Math.sin(i * 0.11) * 0.9]));
      pen.part("");
      pen.curve([-2.4, -1.9], [-3.3, -0.7], [-3.7, 1.0], [-3, 2.9], [-1.1, 4.1], [1.2, 3.9], [2.3, 2.7], [2.45, 1.5], [2.3, 1.0], [3.15, -0.15], [2.4, -0.5], [2.7, -0.95], [2.3, -1.2], [2.6, -1.55], [2.2, -1.85], [2.35, -2.5], [1.7, -2.95], [0.8, -2.75], [0.7, -3.4], [1.6, LEAD_Y], [4, LEAD_Y]);
      leadOut(pen);
    },
    move: ({ run, n, t, set }) => {
      const m = n % 2 ? spring(run) : n ? 1 - ease(run * 1.6) : 0;
      set("knot", { m, rz: Math.sin(t * 0.7) * 0.06 * (1 - m), s: 1 + bump(run, 0, 0.4) * 0.14 });
    },
  },

  /* Experience */
  { ...wordShape("Experience", 1.72, -1.9, 8, 0.14, 0.08, 0.215) },

  /* Akin: pin, bell and ticket come out of a phone */
  {
    r: 0.21, takes: 4.2, w: 12, h: 8.8, y: 0.05, dots: [[-2.7, 0.75, 0.5]], yaw: 0.34, tilt: 0.1, samples: 1500, soft: 0.2,
    draw: (pen) => {
      leadIn(pen);
      pen.curve([-6.6, LEAD_Y], [-4.9, -3.7], [-4.2, -3.5]).label("Sign in", -1.7, 0.7);
      pen.box(-4.8, -3.4, -0.6, 3.9, 0.6, -0.55, -0.45).box(-4.8, -3.4, -0.6, 3.9, 0.6, 0.5);
      pen.line([-3.2, -3.4, 0.5]).curve([-2.7, -2.8, 0.6], [-2.7, -1.9, 0.7]);
      pen.part("pin", [-2.7, -1.6, 0]).curve([-3.5, -0.2, 0.7], [-3.95, 0.8, 0.7], [-3.6, 1.75, 0.7], [-2.7, 2.15, 0.7], [-1.8, 1.75, 0.7], [-1.45, 0.8, 0.7], [-1.9, -0.2, 0.7], [-2.62, -1.7, 0.75]).label("Find", 0, 4.6);
      pen.part("").curve([-2, -2.35, 1], [-0.4, -2, 1], [0.6, -0.6, 0.6], [1, 0.9, 0.3]);
      pen.part("bell", [3.2, 4, 0]).curve([1.8, 1.55], [2.35, 2.1], [2.4, 3], [2.75, 3.7], [3.3, 3.9], [3.85, 3.7], [4.2, 3], [4.25, 2.1], [4.8, 1.6]).label("Notify", 0.9, 1.5).line([3.7, 1.5], [3.65, 1.2], [3.3, 1.05], [2.95, 1.2], [2.9, 1.5], [2, 1.5]).curve([1.4, 1.1]);
      pen.part("ticket", [3.2, -1.1, 0]);
      pen.line([1.1, 0.4], [1.1, -0.65], [1.5, -0.8], [1.6, -1.1], [1.5, -1.4], [1.1, -1.55], [1.1, -2.6]).line([5.2, -2.6], [5.2, -1.55], [4.8, -1.4], [4.7, -1.1], [4.8, -0.8], [5.2, -0.65], [5.2, 0.4], [1.1, 0.4]).label("Ticket", 2, -1.5);
      pen.line([2.15, 0.35, 0.1], [2.15, -2.55, 0.1]);
      pen.part("").curve([2.6, -3.5], [4.6, LEAD_Y], [7, LEAD_Y]);
      leadOut(pen);
    },
    move: ({ run, t, set }) => {
      set("pin", { y: bump(run, 0.18, 0.42) * 0.9 + Math.sin(t * 1.6) * 0.06, s: 1 + bump(run, 0.18, 0.42) * 0.12 });
      const out = run < 0.4 ? 1 - ease(run / 0.12) : spring(step(run, 0.4, 0.8));
      set("ticket", { x: lerp(-5.6, 0, out), s: lerp(0.35, 1, out), rz: lerp(-0.5, 0, out) + Math.sin(t * 1.1) * 0.03 });
      set("bell", { rz: Math.sin(run * 60) * 0.4 * bump(run, 0.72, 1) + Math.sin(t * 1.3) * 0.03 });
    },
  },

  /* Tradyon: question, workflow, database, chart */
  {
    r: 0.21, takes: 4, w: 14, h: 9.4, y: 0.1, dots: [[-5.25, 2.2, 0.36], [-4.15, 2.2, 0.36], [-3.05, 2.2, 0.36]], yaw: -0.26, tilt: 0.2, samples: 1600, soft: 0.17,
    draw: (pen) => {
      leadIn(pen);
      pen.curve([-8, LEAD_Y], [-7, -3.6], [-6.7, -2.2], [-6.5, -1]);
      pen.part("ask", [-4.1, 2, 0]).line([-5.4, 0.4], [-6.3, 0.4], [-6.3, 4], [-2, 4], [-2, 0.4], [-4.5, 0.4], [-6.4, -0.95, 0.3], [-4.6, 0.4, -0.4], [-2.6, 0.35, -0.4]).label("Question", -1.5, 4.4);
      pen.part("").line([-2.6, 0.2, 0.2], [-2.6, -0.6, 0.2], [-1.9, -0.6, 0.2], [-1.9, 0.3, 0.2], [-1.2, 0.3, 0.2]).label("Dify workflow", -1.7, -1.9);
      pen.part("data", [0.6, -0.7, 0]);
      const coil: P[] = [];
      for (let k = 0; k <= 190; k++) {
        const a = Math.PI + (k / 190) * Math.PI * 11, u = k / 190;
        coil.push([0.65 + Math.cos(a) * 1.3, 1.5 - u * 4.1, Math.sin(a) * -1.2]);
      }
      pen.line(...coil).label("BigQuery", -1.2, -1.1);
      pen.part("").line([2.5, -2.9]);
      const heights = [1.5, 2.9, 2.1, 5.2];
      heights.forEach((h, i) => {
        const x = 2.7 + i * 0.95;
        pen.part(`bar${i}`, [x, -2.9, 0]).line([x, -2.9], [x, -2.9 + h], [x + 0.62, -2.9 + h], [x + 0.62, -2.9]);
        if (i === 3) pen.label("Chart", -0.9, 5.8);
        pen.part("");
      });
      pen.line([6.6, -2.9]).curve([7.4, -3.3], [8.4, LEAD_Y], [10, LEAD_Y]);
      leadOut(pen);
    },
    move: ({ run, n, t, set }) => {
      set("ask", { s: 1 + bump(run, 0, 0.2) * 0.14, y: Math.sin(t * 1.2) * 0.05 });
      set("data", { ry: run < 1 ? ease(step(run, 0.25, 0.65)) * Math.PI * 2 : 0, sy: 1 - bump(run, 0.28, 0.62) * 0.22 });
      for (let i = 0; i < 4; i++) {
        const goal = n ? 0.55 + (((n * 7 + i * 5) % 11) / 11) * 0.6 : 1;
        set(`bar${i}`, { sy: run < 0.6 && n ? lerp(1, 0.08, ease(run * 5)) : lerp(0.08, goal, spring(step(run, 0.6 + i * 0.07, 0.85 + i * 0.05))) });
      }
    },
  },

  /* Delivo: a parcel drops onto a truck */
  {
    r: 0.23, takes: 3.8, w: 12, h: 8.4, y: -0.3, yaw: 0.42, tilt: 0.16, samples: 1700, soft: 0.18,
    draw: (pen) => {
      const F = 1.1, B = -1.1;
      leadIn(pen);
      pen.curve([-7, LEAD_Y], [-5.8, -3.4], [-5, -2.3, B]);
      pen.part("truck", [0, -3, 0]);
      pen.line([-4.9, -2, B], [-4.9, 2.7, B], [1, 2.7, B], [1, -2, B], [-4.9, -2, B], [-4.9, -2, F], [-4.9, 2.7, F], [1, 2.7, F], [1, -2, F], [-3.7, -2, F]);
      pen.arc(-3, -2.7, 0.85, 0.85, 0.35, -0.9, F + 0.15, F + 0.35).line([-1.6, -2, F], [2.4, -2, F]);
      pen.arc(3.2, -2.7, 0.85, 0.85, 0.35, -0.9, F + 0.15, F + 0.35).line([4.6, -2, F], [5.1, -2, F], [5.1, -0.4, F], [3.8, 0, F], [3.1, 1.5, F], [1.3, 1.5, F]).label("Carrier", 2.2, 0.9);
      pen.line([1.3, 1.5, B], [3.1, 1.5, B], [3.8, 0, B], [5.1, -0.4, B], [5.1, -2, B], [1.2, -2, B]);
      pen.part("").curve([0.2, -2.05, -0.6], [-0.6, -1.7, -0.7]);
      const a = -3.3, b = -0.7, c = -1.6, d = 0.65, f = 0.85, k = -0.85;
      pen.part("parcel", [-2, -0.6, 0]).line([b, c, k], [a, c, k], [a, d, k], [b, d, k], [b, c, k], [b, c, f], [a, c, f], [a, c, k], [a, c, f], [a, d, f], [a, d, k], [a, d, f], [b, d, f]).label("Order", -1.3, 0.75).line([b, d, k], [b, d, f], [b, c, f], [b, c, k]);
      pen.part("").curve([1, -2.4, -1.2], [3, -3.6, -1], [6.6, LEAD_Y, -0.2]).label("Track", 0.2, -0.75).line([8, LEAD_Y]);
      leadOut(pen);
    },
    move: ({ run, t, set }) => {
      const go = bump(run, 0.42, 1), lean = Math.sin(run * 40) * 0.05 * bump(run, 0.4, 0.95);
      set("truck", { x: go * 1.5, y: Math.abs(Math.sin(run * 30)) * 0.16 * bump(run, 0.4, 0.95) - bump(run, 0.26, 0.4) * 0.25, rz: -lean });
      const f = run < 1 ? step(run, 0.02, 0.3) : 1;
      set("parcel", { y: (1 - f * f) * 6.4 + Math.sin(t * 1.4) * 0.03 - bump(run, 0.26, 0.4) * 0.25, x: go * 1.5, sy: 1 - bump(run, 0.28, 0.42) * 0.25, rz: (1 - f) * 0.7 });
    },
  },

  /* Projects */
  { ...wordShape("Projects", 2.05, -1.6, 9.4, -0.3, 0.24, 0.265) },

  /* Field Ops: message, agent, plug. The old program is a separate, rigid block. */
  {
    r: 0.22, takes: 4.4, w: 15.4, h: 9.2, y: 0, yaw: -0.2, tilt: 0.12, samples: 1500, soft: 0.16,
    draw: (pen) => {
      leadIn(pen);
      pen.curve([-7.2, LEAD_Y], [-6.3, -3], [-6.1, -0.6]);
      pen.part("chat", [-5.2, 1.9, 0]).curve([-7, 0.2], [-6.9, 0.4]).line([-6.3, 0.65]).arc(-5.2, 1.9, 1.7, 1.7, 0.625, 1.58).label("WhatsApp", 0.4, 3.9);
      pen.curve([-5.5, 0.9, 0.2], [-6.0, 1.7, 0.2], [-5.95, 2.7, 0.2], [-5.4, 2.75, 0.2], [-5.4, 2.1, 0.2], [-4.9, 1.45, 0.2], [-4.3, 1.4, 0.2], [-4.2, 0.9, 0.2], [-4.2, 0.2, 0.1]);
      pen.part("").curve([-3.7, -0.7], [-2.8, -1], [-1.9, -0.6]);
      const cx = -1.5, cy = 1.7, R = 1.65, star: P[] = [];
      for (let k = 0; k <= 80; k++) {
        const a = -Math.PI / 2 - (k / 80) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        star.push([cx + Math.sign(c) * Math.abs(c) ** 2.7 * R, cy + Math.sign(s) * Math.abs(s) ** 2.7 * R]);
      }
      pen.part("agent", [cx, cy, 0]).line(...star).label("Gemini agent", 0, 4.4);
      pen.part("").curve([-1.3, -1.0, 0.1], [-0.5, -1.0, 0.1], [0.1, 0, 0.1], [0.4, 1.2, 0.1]);
      pen.part("plug", [1.5, 1.4, 0]).line([0.7, 1.4], [0.7, 2.3], [1.6, 2.3], [1.6, 1.85], [2.7, 1.85], [1.6, 1.85], [1.6, 0.95], [2.7, 0.95], [1.6, 0.95], [1.6, 0.5], [0.75, 0.5], [0.75, 1.2]).label("DBF ORM", 0.7, 1.9);
      pen.part("").curve([0.9, 0, -0.7], [1.2, -1.4, -0.8], [2.4, -2.6, -0.4], [4.2, -3.2, 0.4], [5.1, -3.1, 0.7]);
      pen.part("phone", [5.6, -3.2, 0]).box(4.7, -3.4, 6.5, -0.2, 0.35, 0.8).label("Web and mobile", -2.9, 1.3);
      pen.part("").curve([6, -3.8, 0.4], [7.4, LEAD_Y], [9.6, LEAD_Y]);
      leadOut(pen);
    },
    move: ({ run, t, set }) => {
      set("chat", { s: 1 + bump(run, 0, 0.2) * 0.18, rz: Math.sin(t * 1.1) * 0.04 });
      set("agent", { ry: run < 1 ? ease(step(run, 0.18, 0.5)) * Math.PI * 2 : t * 0, s: 1 + bump(run, 0.18, 0.5) * 0.25 + Math.sin(t * 2) * 0.015 });
      set("plug", { x: -bump(run, 0.3, 0.62) * 1.1 + Math.max(0, bump(run, 0.6, 0.7)) * 0.12 });
      set("phone", { y: bump(run, 0.8, 1) * 0.6, rz: Math.sin(run * 50) * 0.1 * bump(run, 0.8, 1) });
    },
  },

  /* EHR: a padlock with a medical cross, then a booked calendar page */
  {
    r: 0.25, takes: 3.8, w: 12.6, h: 9, y: 0.15, yaw: 0.3, tilt: 0.02, samples: 1600, soft: 0.17,
    draw: (pen) => {
      leadIn(pen);
      pen.curve([-7, LEAD_Y], [-6, -3.9], [-4.9, -3.3, -0.6]);
      pen.box(-5.4, -3.2, -0.8, 0.9, 0.5, -0.6).box(-5.4, -3.2, -0.8, 0.9, 0.5, 0.6);
      pen.curve([-4.9, -2.6, 0], [-4.75, 0.2, 0]);
      pen.part("shackle", [-4.6, 1, 0]).line([-4.7, 1, 0], [-4.7, 2.3, 0]).arc(-3.1, 2.3, 1.6, 1.7, 0.5, 0, 0).line([-1.5, 1.2, 0]).label("Closed screens", -1.6, 3.4);
      pen.part("").curve([-1.55, 0.3, 0.2], [-1.9, -0.5, 0.6]);
      const q = 0.45, l = 1.35, X = -3.1, Y = -1.15;
      pen.part("cross", [X, Y, 0.7]).line(...([[l, q], [q, q], [q, l], [-q, l], [-q, q], [-l, q], [-l, -q], [-q, -q], [-q, -l], [q, -l], [q, -q], [l, -q], [l, q * 0.6]] as P[]).map(([a, b]): P => [X + a, Y + b, 0.75])).label("API wrapper", 0, -2.8);
      pen.part("").curve([-1.2, -0.9, 0.9], [-0.1, -0.7, 0.6], [0.6, -1.6, 0.3], [1.1, -2.6, 0]);
      pen.part("page", [3.4, 0, 0]).line([1.1, -2.9], [1.1, 2.7], [2.1, 2.7], [2.1, 3.3, 0.2], [2.1, 2.2, 0.3], [2.1, 2.7], [4.7, 2.7], [4.7, 3.3, 0.2], [4.7, 2.2, 0.3], [4.7, 2.7], [5.7, 2.7], [5.7, 1.5], [1.2, 1.5, 0.1], [5.7, 1.5], [5.7, -2.9], [1.3, -2.9]).label("Appointment", 2.1, -0.7);
      pen.line([1.1, -2.7, 0.35], [1.1, -0.35, 0.4], [2.1, -0.45, 0.5]);
      pen.part("tick", [3, -1.6, 0]).line([3, -1.9, 0.55], [4.7, 0.75, 0.55]);
      pen.part("").curve([5.3, 0.85, 0.5], [5.72, 0.2, 0.45]).line([5.72, -2.7, 0.4]).curve([6.3, -3.8, 0.1], [8.6, LEAD_Y]);
      leadOut(pen);
    },
    move: ({ run, n, t, set }) => {
      const open = n ? (run < 1 ? spring(step(run, 0.3, 0.6)) : 1) : 0;
      set("shackle", { y: open * 0.75, ry: open * -0.75 });
      set("cross", { rz: run < 1 ? ease(step(run, 0.1, 0.45)) * Math.PI : 0, s: 1 + bump(run, 0.1, 0.45) * 0.15 });
      set("page", { rz: Math.sin(t * 0.9) * 0.02, y: bump(run, 0.55, 0.8) * 0.4 });
      set("tick", { s: n ? spring(step(run, 0.66, 1)) || 0.02 : 1, y: bump(run, 0.55, 0.8) * 0.4 });
    },
  },

  /* Checkout: a bag that fills with five hundred orders */
  {
    r: 0.27, takes: 3.2, w: 9.4, h: 9.4, y: 0.4, yaw: -0.46, tilt: 0.2, samples: 1500, soft: 0.3,
    draw: (pen) => {
      const F = 1.5, B = -1.5;
      leadIn(pen);
      pen.curve([-6, LEAD_Y], [-4, -4, B], [-2.6, -3.4, B]);
      pen.part("bag", [0, -3.4, 0]);
      pen.line([-2.7, -3.4, B], [-3.1, 1.9, B], [-1.4, 1.9, B]).curve([-1.3, 3.6, B], [0, 4.6, B], [1.3, 3.6, B], [1.4, 1.9, B]).line([3.1, 1.9, B], [2.7, -3.4, B], [-2.5, -3.4, B], [-2.7, -3.4, F], [-3.1, 1.9, F], [-3.1, 1.9, B], [-3.1, 1.9, F], [-1.4, 1.9, F]).label("Trigger", -3.1, 0.7).curve([-1.3, 3.6, F], [0, 4.6, F], [1.3, 3.6, F], [1.4, 1.9, F]).line([3.1, 1.9, F], [3.1, 1.9, B], [3.1, 1.9, F], [2.7, -3.4, F], [-2.4, -3.4, F]).label("Checkout", 2.4, 2.2);
      pen.part("").curve([0, -3.6, F], [2, -3.8, 1], [4.4, LEAD_Y]).label("Dashboard", 1.3, 0.85).line([7, LEAD_Y]);
      leadOut(pen);
    },
    move: ({ run, t, set }) => set("bag", { sy: 1 - bump(run, 0.1, 0.8) * 0.05 * (1 + Math.sin(run * 90)), s: 1 + bump(run, 0.7, 1) * 0.08, rz: Math.sin(t) * 0.012 }),
  },

  /* Ticketing: the strands themselves are drawn by the engine */
  {
    r: 0.3, takes: 4, w: 14.6, h: 8.6, y: 0, yaw: 0.2, tilt: 0.1, samples: 1100, soft: 0.4,
    thin: (x) => 0.12 + 0.88 * ease((Math.abs(x) - 4.4) / 0.7),
    draw: (pen) => {
      leadIn(pen);
      pen.curve([-8, LEAD_Y], [-7.2, -3], [-7.1, -1.2], [-6.6, 0.4], [-5.9, 1.1], [-5.2, 0.5], [-5.6, -0.5], [-6.5, -0.4], [-6.5, 0.4], [-5.6, 0.2], [-4.9, 0]).label("Controller", -1, 1.9);
      pen.line([4.9, 0]).label("Monitor", 1.2, 1.5);
      pen.curve([6.2, 0.2], [6.9, -1], [7.3, -2.8], [8.6, LEAD_Y]);
      leadOut(pen);
    },
  },

  /* Copy Trading: the target's curve; the copies follow it */
  {
    r: 0.3, takes: 3.4, w: 14.6, h: 9.4, y: 0.4, yaw: -0.3, tilt: 0.34, samples: 1100, soft: 0.5,
    draw: (pen) => {
      leadIn(pen);
      pen.curve([-7.6, LEAD_Y, 0.6], [-6.4, -3.2, 1.6], [-5, -2.4, 2]).label("Target wallet", 2.4, -1.3);
      pen.line(...PRICE.map(([a, b]): P => [a, b - 0.8, 2]));
      pen.curve([6.4, 1.2, 1.6], [7, -1.5, 0.8], [8.4, LEAD_Y, 0.2], [9.6, LEAD_Y]);
      leadOut(pen);
    },
  },

  /* Skills: five shelves for five groups */
  {
    r: 0.2, takes: 2.6, w: 21.2, h: 9.8, y: 0, yaw: 0, tilt: 0, wide: true, samples: 1500, soft: 0.5,
    draw: (pen) => {
      const X = 9.7, ys = [3.3, 1.55, -0.2, -1.95, -3.7];
      leadIn(pen);
      pen.curve([-11.5, -3.9], [-11.8, 0], [-11.1, 2.9], [-X, ys[0]]);
      ys.forEach((y, i) => {
        const a = i % 2 ? X : -X;
        pen.line([a, y], [-a, y]).label(SKILLS[i].title, a, 0);
        if (i < 4) pen.arc(-a, y - 0.875, 0.875, 0.875, 0.25, i % 2 ? 0.75 : -0.25);
      });
      pen.curve([X + 1.2, -3.8], [X + 2.6, LEAD_Y]);
      leadOut(pen);
    },
  },

  /* Education: a mortarboard */
  {
    r: 0.27, takes: 2.6, w: 11.4, h: 8.6, y: -0.7, yaw: 0.35, tilt: 0.52, samples: 1300, soft: 0.17,
    draw: (pen) => {
      leadIn(pen);
      pen.curve([-6, LEAD_Y], [-3.6, -3.9], [-2.3, -2.9]);
      pen.part("cap", [0, -0.6, 0]);
      const ring: P[] = [];
      for (let k = 0; k <= 130; k++) {
        const a = Math.PI + (k / 130) * Math.PI * 7;
        ring.push([Math.cos(a) * 2.35, -2.6 + (k / 130) * 2.1, Math.sin(a) * -2.1]);
      }
      pen.line(...ring).line([4.7, 0.6, 0], [0, 0.6, -4.2], [-4.7, 0.6, 0], [0, 0.6, 4.2], [4.7, 0.6, 0], [0.4, 0.95, 0]);
      pen.arc(0, 1, 0.45, 0.01, 0, 1, 0, 0).line([0.3, 1.15, 0.5], [3.9, 1.05, 1.7]);
      pen.part("tassel", [4.2, 0.9, 1.8]).curve([4.35, 0.7, 1.85], [4.4, -0.6, 1.9], [4.1, -1.4, 1.9], [3.95, -2.9, 1.9], [4.3, -3, 1.9], [4.4, -1.5, 2], [4.6, -3, 2], [4.95, -2.9, 1.9], [4.75, -1.6, 1.6]);
      pen.part("").curve([5.4, -2.6, 0.6], [6.4, -4, 0], [8.4, LEAD_Y]);
      leadOut(pen);
    },
    move: ({ run, t, set }) => {
      const up = run < 1 ? Math.sin(ease(run) * Math.PI) : 0;
      set("cap", { y: up * 2.4, rz: run < 1 ? -ease(run) * Math.PI * 2 : 0 });
      set("tassel", { rz: Math.sin(t * 2.2) * 0.12 + up * Math.sin(run * 24) * 0.8, y: up * 2.2 });
    },
  },

  /* Contact: an envelope that folds into a paper plane */
  {
    r: 0.3, takes: 3.6, w: 10.4, h: 8, y: -0.2, yaw: -0.32, tilt: 0.08, samples: 1300, soft: 0.3,
    draw: (pen) => {
      leadIn(pen);
      pen.curve([-7, LEAD_Y], [-5.6, -3.8], [-4.2, -2.9]);
      pen.part("letter", [0, 0, 0], PLANE).line(...ENVELOPE);
      pen.part("").curve([4.6, -3.7], [6.4, LEAD_Y], [8, LEAD_Y]);
      leadOut(pen);
    },
    move: ({ run, t, set }) => {
      const m = run < 1 ? ease(step(run, 0, 0.3)) * (1 - ease(step(run, 0.78, 1))) : 0, f = ease(step(run, 0.25, 0.85)), fly = Math.sin(f * Math.PI);
      set("letter", { m, y: fly * 1.6 + Math.sin(t * 1.2) * 0.08, x: Math.sin(f * Math.PI * 2) * 1.3 - fly * 0.4, s: 1 - m * 0.14, rz: -Math.sin(f * Math.PI * 2) * 0.5 + Math.sin(t * 0.9) * 0.02, ry: m * 0.4 });
    },
  },
];

export const build = (s: Shape): Drawing => {
  const pen = new Pen();
  s.draw(pen);
  return pen.finish(Math.round((s.samples ?? 1200) * 0.74), s.soft ?? 0.3, s.r * 2.15);
};
