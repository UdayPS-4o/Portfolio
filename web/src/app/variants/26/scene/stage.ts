/* One stop of the journey: parts that stand up from the drawing, arrows that stay attached to them, parcels of data
   that travel along the arrows. */
import * as THREE from "three";
import { clamp, damp, lerp, smooth, span } from "../../_shared/kit";
import { Geo, Ink, PAL, createMats, drawn, words, type Fonts, type Mats, type Panel } from "./lib";

export type Look = { board: string; ink: string; label: string; arrow: string };
export type Ctx = {
  fonts: Fonts;
  reduced: boolean;
  /** an upright phone: the scene is small there, so its labels are lettered larger */
  upright: boolean;
  /** the step of ROLE_FLOW / PROJECT_FLOW that is happening now */
  onStep: (i: number) => void;
  /** a short line shown for a moment */
  say: (t: string) => void;
  sfx: (k: "pop" | "tick" | "thud" | "whoosh" | "ok") => void;
};
export const ease = {
  io: smooth,
  out: (t: number) => 1 - (1 - t) ** 3,
  in: (t: number) => t * t * t,
  back: (t: number) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  line: (t: number) => t,
};

type PartOpts = {
  x?: number;
  z?: number;
  ry?: number;
  /** seconds after the drawing is done */ delay?: number;
  /** stand = hinges up from the board, grow = rises straight up */ lay?: "stand" | "grow";
  /** how far arrows stay away from its middle */ r?: number;
  fixed?: boolean;
  onTap?: () => void;
  label?: string;
  /** where the label lies, from the part's middle */ lx?: number;
  lz?: number;
  size?: number;
};
export class Part {
  readonly root = new THREE.Group();
  /** everything that stands up; add moving pieces here */
  readonly body = new THREE.Group();
  label?: Panel;
  k = 0;
  private v = 0;
  private squash = 0;
  private sv = 0;
  hop = 0;
  constructor(readonly o: PartOpts) {
    this.root.position.set(o.x ?? 0, 0.02, o.z ?? 0);
    this.root.rotation.y = o.ry ?? 0;
    this.root.add(this.body);
  }
  get x() {
    return this.root.position.x;
  }
  get z() {
    return this.root.position.z;
  }
  get r() {
    return this.o.r ?? 1.4;
  }
  bump(f = 1) {
    this.sv -= 4.2 * f;
  }
  pose(target: number, dt: number, still: boolean) {
    if (still) {
      this.k = target;
      this.v = 0;
    } else {
      const s = Math.min(dt, 0.034),
        n = Math.max(1, Math.ceil(dt / s));
      for (let i = 0; i < n; i++) {
        this.v += ((target - this.k) * 95 - this.v * 12.5) * s;
        this.k += this.v * s;
        this.sv += (-this.squash * 190 - this.sv * 11) * s;
        this.squash += this.sv * s;
      }
    }
    const k = this.k,
      f = Math.max(0.012, k);
    if (this.o.lay === "grow") this.body.scale.set(1, f, 1);
    else {
      this.body.rotation.x = (-Math.PI / 2) * (1 - Math.min(1.12, k));
      this.body.scale.set(1, 1, clamp(f, 0.012, 1.08));
    }
    const q = clamp(this.squash, -0.3, 0.3) * smooth(k);
    if (this.o.lay !== "grow") this.body.scale.y = 1 + q;
    else this.body.scale.y *= 1 + q;
    this.body.scale.x = 1 - q * 0.55;
    this.root.position.y = 0.02 + this.hop;
  }
}

export class Link {
  readonly ink: Ink;
  shown = 0;
  private stamp = "";
  constructor(
    readonly a: Part,
    readonly b: Part,
    readonly bend: number,
    color: string,
    width: number,
    readonly ra?: number,
    readonly rb?: number,
  ) {
    this.ink = new Ink(26, color, width, true);
  }
  at = (t: number, out: THREE.Vector2) => {
    const { a, b } = this,
      dx = b.x - a.x,
      dz = b.z - a.z,
      l = Math.hypot(dx, dz) || 1,
      sa = Math.min(0.45, (this.ra ?? a.r) / l),
      sb = 1 - Math.min(0.45, (this.rb ?? b.r) / l),
      q = lerp(sa, sb, t),
      e = Math.sin(t * Math.PI) * this.bend;
    out.set(a.x + dx * q - (dz / l) * e, a.z + dz * q + (dx / l) * e);
  };
  refresh() {
    const s = `${this.a.x.toFixed(2)},${this.a.z.toFixed(2)},${this.b.x.toFixed(2)},${this.b.z.toFixed(2)}`;
    if (s === this.stamp) return;
    this.stamp = s;
    this.ink.lay(this.at);
  }
}

type Tween = { t: number; dur: number; f: (k: number) => void; e: (t: number) => number; loop: boolean };
const V2 = new THREE.Vector2();

export class Stage {
  readonly group = new THREE.Group();
  readonly mats: Mats;
  readonly parts: Part[] = [];
  readonly links: Link[] = [];
  private inks: { ink: Ink; from: number }[] = [];
  private flats: { m: Panel; from: number }[] = [];
  private tweens: Tween[] = [];
  private cargo: { m: THREE.Mesh; busy: boolean }[] = [];
  /** 0..1 through the arrival */
  age = 0;
  on = false;
  flat = false;
  held = false;
  private idle = 0;
  /** runs the system once */
  act: () => void = () => {};
  tick?: (dt: number, t: number) => void;
  /** pause between automatic runs, 0 = only on request */
  every = 7;
  constructor(
    readonly ctx: Ctx,
    readonly look: Look,
    x: number,
    z: number,
    yaw = 0,
  ) {
    this.group.position.set(x, 0, z);
    this.group.rotation.y = yaw;
    this.group.updateMatrixWorld();
    this.mats = createMats(look.board, look.ink);
    this.mats.u.uInv.value.copy(this.group.matrixWorld).invert();
    this.group.visible = false;
  }
  geo() {
    return new Geo();
  }
  part(g: Geo | null, o: PartOpts, gloss = false) {
    const p = new Part(o);
    if (g) p.body.add(this.solid(g, gloss));
    this.group.add(p.root);
    this.parts.push(p);
    if (o.label) {
      p.label = this.word(o.label, o.size ?? 0.8, 0, 0, this.look.label);
      p.root.add(p.label);
      const a = o.ry ?? 0,
        lx = o.lx ?? 0,
        lz = o.lz ?? 1.4;
      p.label.position.set(lx * Math.cos(a) - lz * Math.sin(a), 0, lx * Math.sin(a) + lz * Math.cos(a));
      p.label.rotation.set(-Math.PI / 2, -a, 0, "YXZ"); // words face the reader, whichever way the part is turned
    }
    return p;
  }
  solid(g: Geo, gloss = false) {
    return drawn(g.build(), this.mats, gloss);
  }
  /** Words lettered on the board. */
  word(t: string, size: number, x: number, z: number, color = this.look.label, from = 0.35) {
    const m = words(t, size * (this.ctx.upright ? 1.22 : 1), color, this.ctx.fonts, 1.3);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.016, z);
    m.renderOrder = 3;
    this.group.add(m);
    this.flats.push({ m, from });
    return m;
  }
  link(a: Part, b: Part, bend = 0.5, color = this.look.arrow, width = 0.15, ra?: number, rb?: number) {
    const l = new Link(a, b, bend, color, width, ra, rb);
    this.group.add(l.ink.mesh);
    this.links.push(l);
    return l;
  }
  /** A free stroke on the board through (x, z) points. */
  ink(pts: [number, number][], color = this.look.ink, width = 0.14, head = false, from = 0.1) {
    const c = new THREE.CatmullRomCurve3(
        pts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
        false,
        "centripetal",
      ),
      p = new THREE.Vector3(),
      ink = new Ink(Math.max(10, pts.length * 8), color, width, head).lay((t, o) => {
        c.getPoint(clamp(t), p);
        o.set(p.x, p.z);
      });
    this.group.add(ink.mesh);
    this.inks.push({ ink, from });
    return ink;
  }
  tween(dur: number, f: (k: number) => void, delay = 0, e: (t: number) => number = ease.io) {
    if (this.ctx.reduced) {
      dur = Math.min(dur, 0.01);
      delay *= 0.5;
    }
    this.tweens.push({ t: -delay, dur, f, e, loop: false });
  }
  after(delay: number, f: () => void) {
    this.tween(0.001, (k) => k >= 1 && f(), delay);
  }
  /** The first sketch stays on the board: a loose loop where every part was planned. */
  sketch(color: string) {
    for (const p of this.parts) {
      if (p.o.fixed) continue;
      const r = p.r * 0.98,
        n = 13,
        turn = p.x + p.z;
      this.ink(
        Array.from({ length: n }, (_, i): [number, number] => {
          const a = turn + (i / (n - 1)) * Math.PI * 2.16,
            q = r * (1 + 0.05 * Math.sin(i * 2.3 + turn));
          return [p.x + Math.cos(a) * q, p.z + Math.sin(a) * q * 0.72];
        }),
        color,
        0.09,
        false,
        0,
      );
    }
  }
  step(i: number, delay = 0) {
    if (!delay) this.ctx.onStep(i);
    else this.after(delay, () => this.ctx.onStep(i));
  }
  stopTweens() {
    this.tweens.length = 0;
    for (const c of this.cargo) {
      c.busy = false;
      c.m.visible = false;
    }
  }
  /** Sends a small solid along an arrow. */
  send(l: Link, dur: number, delay: number, make?: THREE.Mesh, done?: () => void, y = 0.1) {
    const m = make ?? this.packet();
    this.tween(
      dur,
      (k) => {
        l.at(k, V2);
        m.visible = k > 0 && k < 1;
        m.position.set(V2.x, y + 0.35 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.5, V2.y);
        m.rotation.y = k * 5;
        if (k >= 1) {
          const c = this.cargo.find((q) => q.m === m);
          if (c) c.busy = false;
          l.b.bump();
          this.ctx.sfx("pop");
          done?.();
        }
      },
      delay,
    );
  }
  packet(color = PAL.yellow) {
    let c = this.cargo.find((q) => !q.busy);
    if (!c) {
      const m = this.solid(new Geo().box(0.62, 0.62, 0.62, color, 0, -0.31, 0, 0.1));
      m.visible = false;
      this.group.add(m);
      c = { m, busy: false };
      this.cargo.push(c);
    }
    c.busy = true;
    return c.m;
  }
  run() {
    this.idle = 0;
    this.act();
  }
  update(dt: number, t: number) {
    const { reduced } = this.ctx,
      { u } = this.mats;
    this.age = this.on ? Math.min(6, this.age + dt) : Math.max(0, Math.min(this.age, 1.2) - dt * 2.4);
    if (reduced) this.age = this.on ? 6 : 0;
    const a = this.age;
    this.group.visible = a > 0;
    if (!this.group.visible) {
      if (this.tweens.length) this.stopTweens();
      for (const p of this.parts) p.pose(0, dt, true);
      this.idle = 99;
      return;
    }
    u.uReveal.value = a > 0.75 ? 99 : lerp(-14, 14, ease.io(span(a, 0, 0.62)));
    const solid = !this.flat;
    u.uFill.value = reduced ? +solid : damp(u.uFill.value, solid && a > 0.4 ? 1 : 0, 7, dt);
    for (const p of this.parts) p.pose(solid && a > 0.42 + (p.o.delay ?? 0) ? 1 : 0, dt, reduced);
    for (const l of this.links) {
      l.refresh();
      l.ink.draw(span(a, 0.3, 0.95));
    }
    for (const i of this.inks) i.ink.draw(span(a, i.from, i.from + 0.6));
    for (const p of this.parts) if (p.label) p.label.material.opacity = span(a, 0.35, 0.7);
    for (const f of this.flats) f.m.material.opacity = span(a, f.from, f.from + 0.35);
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const w = this.tweens[i];
      if (!w) continue;
      w.t += dt;
      if (w.t < 0) continue;
      const k = clamp(w.t / w.dur);
      if (k >= 1) this.tweens.splice(this.tweens.indexOf(w), 1);
      w.f(w.e(k));
    }
    this.tick?.(dt, t);
    if (!reduced && this.on && solid && a > 1.5 && !this.held && !this.tweens.length) {
      this.idle += dt;
      if (this.idle > (this.every || 1e9)) this.run();
    }
  }
}
