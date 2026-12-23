/* Line-engraving toolkit. Every card is drawn with the same burin: ribbons whose width
   follows a shading function, printed in ink on bone, with a second plate for the foil. */
import { clamp, rng } from "../_shared/kit";

export const W = 640,
  H = 1100,
  CX = 320;
export const C = {
  bone: "#efe3c8",
  ink: "#1a1a1a",
  ox: "#7a1e1e",
  green: "#24564a",
  ochre: "#d3a650",
  sage: "#a9bda6",
  rose: "#cf8a70",
  dusk: "#38544f",
};
type Ctx = CanvasRenderingContext2D;
type Shade = (x: number, y: number) => number;
export const P = (d: string) => new Path2D(d);
export const circle = (x: number, y: number, r: number) => {
  const p = new Path2D();
  p.arc(x, y, r, 0, 7);
  return p;
};
export const rect = (x: number, y: number, w: number, h: number) => {
  const p = new Path2D();
  p.rect(x, y, w, h);
  return p;
};
export const pts = (a: number[][], close = true) => {
  const p = new Path2D();
  a.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  if (close) p.closePath();
  return p;
};

export class Plate {
  c: Ctx;
  g: Ctx;
  w: number;
  h: number;
  r = rng(7);
  constructor(
    readonly fonts: Fonts,
    ground: string = C.bone,
    w = W,
    h = H,
    scale = 1,
  ) {
    const mk = () => {
      const k = document.createElement("canvas");
      k.width = w * scale;
      k.height = h * scale;
      const x = k.getContext("2d", { willReadFrequently: true })!;
      x.scale(scale, scale);
      x.lineCap = "round";
      x.lineJoin = "round";
      return x;
    };
    this.w = w;
    this.h = h;
    this.c = mk();
    this.g = mk();
    this.c.fillStyle = ground;
    this.c.fillRect(0, 0, w, h);
    this.g.fillStyle = "#000";
    this.g.fillRect(0, 0, w, h);
    this.g.strokeStyle = this.g.fillStyle = "#fff";
  }
  /** Colour plate, printed a hair out of register like real letterpress. */
  tint(p: Path2D, col: string, off = 2.5) {
    this.c.save();
    this.c.translate(off, off * 0.7);
    this.c.fillStyle = col;
    this.c.fill(p);
    this.c.restore();
  }
  knock(p: Path2D, col: string = C.bone) {
    this.c.fillStyle = col;
    this.c.fill(p);
    this.g.fillStyle = "#000";
    this.g.fill(p);
    this.g.fillStyle = "#fff";
  }
  line(p: Path2D, w = 3, col: string = C.ink) {
    this.c.strokeStyle = col;
    this.c.lineWidth = w;
    this.c.stroke(p);
  }
  fill(p: Path2D, col: string = C.ink) {
    this.c.fillStyle = col;
    this.c.fill(p);
  }
  gold(p: Path2D, w = 3) {
    this.g.strokeStyle = "#fff";
    this.g.lineWidth = w;
    this.g.stroke(p);
    this.c.strokeStyle = "#8a6426";
    this.c.lineWidth = w;
    this.c.stroke(p);
  }
  leaf(p: Path2D, ink = 2) {
    this.g.fillStyle = "#fff";
    this.g.fill(p);
    this.c.fillStyle = "#b98a3c";
    this.c.fill(p);
    if (ink) {
      this.g.strokeStyle = "#000";
      this.g.lineWidth = ink;
      this.g.stroke(p);
      this.line(p, ink);
    }
  }
  /** Tapered parallel cuts clipped to a shape. */
  cut(
    p: Path2D,
    o: {
      a?: number;
      gap?: number;
      s?: Shade;
      col?: string;
      wave?: number;
      box?: [number, number, number, number];
      foil?: boolean;
    },
  ) {
    const { a = 0, gap = 7, s = () => 0.5, col = C.ink, wave = 0, box = [0, 0, this.w, this.h] } = o;
    const ctx = o.foil ? this.g : this.c,
      ox = box[0] + box[2] / 2,
      oy = box[1] + box[3] / 2,
      R = Math.hypot(box[2], box[3]) / 2,
      ca = Math.cos(a),
      sa = Math.sin(a),
      st = Math.max(7, R / 40);
    ctx.save();
    ctx.clip(p);
    ctx.fillStyle = o.foil ? "#fff" : col;
    ctx.beginPath();
    for (let v = -R; v <= R; v += gap) {
      const up: number[] = [],
        dn: number[] = [];
      let any = false;
      for (let u = -R; u <= R; u += st) {
        const vv = v + wave * Math.sin(u / 38 + v * 0.013),
          x = ox + u * ca - vv * sa,
          y = oy + u * sa + vv * ca,
          k = clamp(s(x, y)) * gap * 0.46;
        if (k > 0.12) any = true;
        up.push(x + sa * k, y - ca * k);
        dn.push(x - sa * k, y + ca * k);
      }
      if (!any) continue;
      ctx.moveTo(up[0], up[1]);
      for (let i = 2; i < up.length; i += 2) ctx.lineTo(up[i], up[i + 1]);
      for (let i = dn.length - 2; i >= 0; i -= 2) ctx.lineTo(dn[i], dn[i + 1]);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }
  mirror(f: () => void) {
    f();
    for (const x of [this.c, this.g]) {
      x.save();
      x.translate(this.w, 0);
      x.scale(-1, 1);
    }
    f();
    this.c.restore();
    this.g.restore();
  }
  at(x: number, y: number, rot: number, k: number, f: () => void) {
    for (const q of [this.c, this.g]) {
      q.save();
      q.translate(x, y);
      q.rotate(rot);
      q.scale(k, k);
    }
    f();
    this.c.restore();
    this.g.restore();
  }
  rays(x: number, y: number, r0: number, r1: number, n: number, foil = true) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2,
        w = (Math.PI / n) * 0.62,
        L = i % 2 ? r0 + (r1 - r0) * 0.72 : r1,
        q = new Path2D();
      const at = (r: number, d: number) => [x + Math.cos(a + d) * r, y + Math.sin(a + d) * r] as const;
      q.moveTo(...at(r0, -w));
      if (i % 2) {
        q.quadraticCurveTo(...at(r0 + (L - r0) * 0.5, -w * 1.5), ...at(L, 0));
        q.quadraticCurveTo(...at(r0 + (L - r0) * 0.5, w * 0.2), ...at(r0, w));
      } else {
        q.lineTo(...at(L, 0));
        q.lineTo(...at(r0, w));
      }
      q.closePath();
      if (foil) this.leaf(q, 1.5);
      else this.line(q, 1.6);
    }
  }
  /** Long hairline glory, dashes thinning outwards. */
  glory(x: number, y: number, r0: number, r1: number, n: number, clip?: Path2D, foil = false) {
    const ctx = foil ? this.g : this.c;
    ctx.save();
    if (clip) ctx.clip(clip);
    ctx.fillStyle = foil ? "#fff" : C.ink;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        L = r1 * (i % 3 === 0 ? 1 : i % 3 === 1 ? 0.8 : 0.62),
        w = 0.0034 + (i % 3 ? 0 : 0.0018),
        c = Math.cos,
        s = Math.sin;
      ctx.moveTo(x + c(a - w) * r0, y + s(a - w) * r0);
      ctx.lineTo(x + c(a) * L, y + s(a) * L);
      ctx.lineTo(x + c(a + w) * r0, y + s(a + w) * r0);
      ctx.closePath();
    }
    ctx.fill();
    ctx.restore();
  }
  star(x: number, y: number, r: number, n = 8, inner = 0.36, foil = true) {
    const a: number[][] = [];
    for (let i = 0; i < n * 2; i++) {
      const t = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2,
        k = i % 2 ? r * inner : i % 4 ? r * 0.72 : r;
      a.push([x + Math.cos(t) * k, y + Math.sin(t) * k]);
    }
    const p = pts(a);
    if (foil) this.leaf(p, r > 9 ? 1.6 : 0);
    else {
      this.knock(p);
      this.line(p, 1.8);
    }
  }
  ball(x: number, y: number, r: number, col: string, o: { gap?: number; lx?: number; ly?: number } = {}) {
    const p = circle(x, y, r),
      { gap = 6, lx = -0.5, ly = -0.6 } = o;
    this.knock(p);
    this.tint(p, col, 1.5);
    this.cut(p, {
      a: 0.7,
      gap,
      box: [x - r, y - r, 2 * r, 2 * r],
      s: (X, Y) => {
        const nx = (X - x) / r,
          ny = (Y - y) / r,
          nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        return 1 - (nx * lx + ny * ly + nz * 0.62) * 1.05;
      },
    });
    this.line(p, 3);
  }
  cloud(x: number, y: number, k: number, flip = 1) {
    this.at(x, y, 0, k, () => {
      const p = P(
        `M${-110 * flip} 34 C${-150 * flip} 20 ${-128 * flip} -26 ${-88 * flip} -16 C${-84 * flip} -58 ${-26 * flip} -62 ${-14 * flip} -30 C${6 * flip} -62 ${66 * flip} -50 ${62 * flip} -12 C${104 * flip} -24 ${134 * flip} 20 ${96 * flip} 34 Z`,
      );
      this.knock(p);
      this.cut(p, { a: 0, gap: 6, box: [-150, -60, 300, 100], s: (_x, Y) => (Y + 14) / 60 });
      this.line(p, 3.2);
      this.line(
        P(
          `M${-84 * flip} -14 c${20 * flip} -4 ${34 * flip} 10 ${28 * flip} 26 M${-14 * flip} -28 c${20 * flip} 4 ${26 * flip} 20 ${16 * flip} 32 M${62 * flip} -10 c${-14 * flip} 0 ${-24 * flip} 10 ${-20 * flip} 24`,
        ),
        2.4,
      );
    });
  }
  /** Frontal face used by sun, moon and king. */
  face(x: number, y: number, k: number, col: string = C.bone) {
    this.at(x, y, 0, k, () => {
      const one = (f: number) => {
        const eye = P(`M${14 * f} -8 Q${32 * f} -27 ${54 * f} -8 Q${32 * f} 5 ${14 * f} -8Z`);
        this.fill(eye, "#fbf3df");
        this.line(eye, 2.6);
        this.fill(circle(33 * f, -10, 7.5));
        this.fill(circle(31 * f, -13, 2.2), "#fff");
        this.line(P(`M${10 * f} -28 Q${32 * f} -46 ${62 * f} -26`), 4.4);
        this.line(P(`M${16 * f} 2 Q${34 * f} 12 ${54 * f} 0`), 1.6);
        this.line(
          P(
            `M${54 * f} 20 q${-10 * f} 14 ${-24 * f} 12 M${58 * f} 28 q${-12 * f} 14 ${-24 * f} 12 M${58 * f} 37 q${-10 * f} 10 ${-20 * f} 10`,
          ),
          1.5,
        );
      };
      one(1);
      one(-1);
      this.line(P("M-9 -26 Q-6 4 -13 22 Q-14 32 -4 31 Q0 35 4 31 Q14 32 13 22"), 2.6);
      this.line(P("M9 -26 Q7 -8 9 8"), 1.4);
      const lip = P("M-24 50 Q-10 42 0 47 Q10 42 24 50 Q0 66 -24 50Z");
      this.fill(lip, C.ox);
      this.line(lip, 2);
      this.line(P("M-26 50 Q0 55 26 50 M-10 70 Q0 74 10 70"), 1.8);
    });
    void col;
  }
  text(
    s: string,
    x: number,
    y: number,
    size: number,
    o: { font?: string; col?: string; foil?: boolean; space?: number; max?: number } = {},
  ) {
    for (const q of o.foil ? [this.c, this.g] : [this.c]) {
      q.save();
      q.font = `${size}px ${o.font ?? this.fonts.sc}`;
      q.textAlign = "center";
      q.textBaseline = "alphabetic";
      (q as unknown as { letterSpacing: string }).letterSpacing = `${o.space ?? 0}px`;
      if (o.max) {
        const w = q.measureText(s).width;
        if (w > o.max) q.font = `${(size * o.max) / w}px ${o.font ?? this.fonts.sc}`;
      }
      q.fillStyle = q === this.g ? "#fff" : (o.col ?? (o.foil ? "#a87a30" : C.ink));
      q.fillText(s, x, y);
      q.restore();
    }
  }
  /** Shared border: rules, beading, corner suns, numeral and title plates. */
  frame(num: string, title: string, dark = false) {
    const outer = new Path2D();
    outer.rect(0, 0, W, H);
    outer.rect(52, 112, W - 104, 846);
    this.c.fillStyle = dark ? C.dusk : C.bone;
    this.c.fill(outer, "evenodd");
    this.g.fillStyle = "#000";
    this.g.fill(outer, "evenodd");
    this.line(rect(52, 112, W - 104, 846), 4);
    this.gold(rect(42, 102, W - 84, 866), 6);
    this.line(rect(33, 93, W - 66, 884), 1.6);
    this.gold(rect(20, 20, W - 40, H - 40), 5);
    this.line(rect(29, 29, W - 58, H - 58), 1.8);
    for (let y = 118; y < 960; y += 21)
      for (const x of [26 + 5, W - 31]) {
        void x;
        void y;
      }
    const wave = new Path2D();
    for (let i = 0; i < 4; i++) {
      const cx = i % 2 ? W - 62 : 62,
        cy = i < 2 ? 62 : H - 62;
      this.rays(cx, cy, 11, 27, 12);
      this.leaf(circle(cx, cy, 8), 1.5);
    }
    this.line(wave, 1);
    for (const s of [1, -1]) {
      this.gold(P(`M${CX + s * 78} 62 q${s * 26} -16 ${s * 52} 0 q${s * 26} 16 ${s * 52} 0`), 3);
      this.leaf(circle(CX + s * 194, 62, 4), 0);
      this.line(P(`M${CX + s * 78} 72 q${s * 26} -10 ${s * 52} 0 q${s * 26} 10 ${s * 46} 0`), 1.4);
    }
    this.text(num, CX, 79, 50, { space: 2 });
    this.text(title, CX, 1040, 60, { max: 410 });
    for (const s of [1, -1]) this.gold(P(`M${CX + s * 210} 1006 l${s * 8} 14 l${s * -8} 14`), 2.5);
  }
  pack(): { data: Uint8Array<ArrayBuffer>; w: number; h: number } {
    const cw = this.c.canvas.width,
      ch = this.c.canvas.height,
      a = this.c.getImageData(0, 0, cw, ch).data,
      b = this.g.getImageData(0, 0, cw, ch).data,
      out = new Uint8Array(a.length);
    for (let i = 0; i < a.length; i += 4) {
      out[i] = a[i];
      out[i + 1] = a[i + 1];
      out[i + 2] = a[i + 2];
      out[i + 3] = b[i];
    }
    this.c.canvas.width = this.g.canvas.width = 1;
    return { data: out, w: cw, h: ch };
  }
}
export type Fonts = { sc: string; roman: string; italic: string };
