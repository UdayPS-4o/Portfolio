/* Small, dependency-free helpers shared by the variants. SSR-safe. */

/* ---------------------------------------------------------------- maths --- */
export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
/** Local 0..1 progress of `p` inside the window [a, b]. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a || 1e-6));
/** Fades in over [a,b], holds, fades out over [c,d]. */
export const plateau = (p: number, a: number, b: number, c: number, d: number) =>
  smooth(span(p, a, b)) * (1 - smooth(span(p, c, d)));
export const remap = (v: number, a: number, b: number, c: number, d: number) =>
  lerp(c, d, clamp((v - a) / (b - a || 1e-6)));
/** Frame-rate independent smoothing. lambda ~4 = floaty, ~12 = tight. */
export const damp = (a: number, b: number, lambda: number, dt: number) =>
  lerp(a, b, 1 - Math.exp(-lambda * dt));
/** Seeded PRNG (mulberry32) so layouts are identical on server, client and reload. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------------------------------------------------- environment --- */
const mq = (q: string) => typeof window !== "undefined" && window.matchMedia(q).matches;
export const prefersReducedMotion = () => mq("(prefers-reduced-motion: reduce)");
export const isTouch = () => mq("(hover: none), (pointer: coarse)");
let webgl: boolean | undefined;
export function hasWebGL(): boolean {
  if (typeof document === "undefined") return false;
  if (webgl === undefined) {
    try {
      const c = document.createElement("canvas"),
        gl = c.getContext("webgl2") || c.getContext("webgl");
      webgl = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext(); // browsers allow only a few at once: give this one back
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

/* ------------------------------------------------------- scroll timeline --- */
/** Native document scroll as a smoothed 0..1 timeline. Call update(dt) once per frame. */
export function createScrollTimeline(opts: { lambda?: number } = {}) {
  const lambda = opts.lambda ?? 7;
  const reduced = prefersReducedMotion();
  const read = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? clamp(window.scrollY / max) : 0;
  };
  const s = {
    /** raw scroll fraction */ target: read(),
    /** smoothed fraction: drive the scene with this */ progress: read(),
    /** progress units per second, signed */ velocity: 0,
    update(dt: number) {
      s.target = read();
      const prev = s.progress;
      s.progress = reduced ? s.target : damp(s.progress, s.target, lambda, dt);
      if (Math.abs(s.target - s.progress) < 1e-5) s.progress = s.target;
      s.velocity = dt > 0 ? (s.progress - prev) / dt : 0;
      return s.progress;
    },
    /** Scroll the document so that the timeline lands on `p`. */
    goTo(p: number, behavior: ScrollBehavior = reduced ? "auto" : "smooth") {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo({ top: clamp(p) * max, behavior });
    },
  };
  return s;
}

/* ------------------------------------------------------------ frame loop --- */
/* Set by the quality control below when it wants to know how fast the browser would go with nothing to draw. */
let probe: { ticks: number; best: number; done: (ms: number) => void } | null = null;

/** rAF loop with clamped dt, paused while the tab is hidden. Returns stop(). */
export function startLoop(frame: (dt: number, time: number) => void, maxDt = 0.1): () => void {
  let raf = 0,
    last = 0,
    t = 0,
    on = true;
  const tick = (now: number) => {
    if (!on) return;
    raf = requestAnimationFrame(tick);
    const gap = last ? now - last : 0;
    last = now;
    if (probe) {
      // leave out three frames; the first gap still holds the work of the frame before
      if (probe.ticks++ && gap) probe.best = Math.min(probe.best, gap);
      if (probe.ticks < 4) return;
      const { best, done } = probe;
      probe = null;
      done(best);
    }
    const dt = gap ? Math.min(gap / 1000, maxDt) : 1 / 60;
    t += dt;
    frame(dt, t);
  };
  const vis = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && on) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  };
  document.addEventListener("visibilitychange", vis);
  raf = requestAnimationFrame(tick);
  return () => {
    on = false;
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", vis);
  };
}

/**
 * Holds the frame rate by drawing fewer pixels when frames get slow, and more again when there is room. Call sample(dt)
 * in every frame BEFORE you draw, because a new size empties the canvas.
 *
 * Fewer pixels do not always help. An iPhone in Low Power Mode calls every page 30 times a second, whatever it draws.
 * So at a steady 30 the loop leaves out three frames to see what the browser does by itself, and then 30 counts as fine.
 */
export function createDprGovernor(apply: (dpr: number) => void, opts: { min?: number; max?: number } = {}) {
  const max = Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, opts.max ?? 1.75);
  const min = Math.min(opts.min ?? 0.75, max);
  let dpr = max,
    time = 0,
    frames = 0,
    late = 0,
    asked = 0;
  let capped = false; // the browser itself holds 30 frames a second
  let calm = 0,
    wait = 6,
    raised = false,
    trial = false; // wait: calm looks before a step up, longer after each one that failed
  let steps = 0,
    first = 0,
    from = max,
    stuck = false; // stuck: slow at every size, so pixels are not the reason
  const set = (d: number) => {
    if (d !== dpr) apply((dpr = d));
  };
  const judge = (ms: number, often: boolean) => {
    const good = capped ? 36 : 18,
      slow = capped ? 40 : 24;
    const tooMuch = trial && ms >= good;
    trial = false;
    if (!tooMuch && (ms <= slow || !often)) {
      stuck = false;
      steps = 0;
      if (ms < good && dpr < max && ++calm >= wait) {
        calm = 0;
        trial = raised = true;
        set(Math.min(max, dpr / 0.82));
      }
      return;
    }
    calm = 0;
    if (stuck) {
      if (ms < first * 1.4) return;
      stuck = false;
      steps = 0;
    }
    if (dpr <= min) {
      if (steps && ms < 40 && ms > first * 0.9) {
        stuck = true;
        set(from);
      }
      return;
    }
    if (raised) {
      raised = false;
      wait = Math.min(wait * 2, 100);
    }
    if (!steps++) {
      first = ms;
      from = dpr;
    }
    set(Math.max(min, dpr * 0.82));
  };
  apply(dpr);
  return {
    get dpr() {
      return dpr;
    },
    sample(dt: number) {
      time += dt;
      frames++;
      if (dt > (capped ? 0.038 : 0.022)) late++;
      if (time < 1.2) return;
      const ms = (time / frames) * 1000,
        often = late > frames / 4;
      time = 0;
      frames = 0;
      late = 0;
      if (ms < 27) capped = false;
      if (!capped && !stuck && ms > 28 && ms < 40 && asked < 6) {
        asked++;
        probe = {
          ticks: 0,
          best: 1000,
          done: (gap) => {
            capped = gap > 28;
            judge(ms, often);
          },
        };
        return;
      }
      judge(ms, often);
    },
  };
}

/* ------------------------------------------------------ canvas drawing --- */
/* Safari 15 and Firefox before 112 cannot draw rounded rectangles on a canvas, and the scenes paint many. */
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, radii = 0) {
    const list = (Array.isArray(radii) ? radii : [radii]).map((r) =>
      typeof r === "number" ? r : ((r as DOMPointInit).x ?? 0),
    );
    const [a, b = a, c = a, d = b] = list; // clockwise from the top left corner, shortened the way CSS does it
    const fit = Math.min(1, w / Math.max(a + b, c + d, 1e-6), h / Math.max(a + d, b + c, 1e-6));
    this.moveTo(x + a * fit, y);
    this.arcTo(x + w, y, x + w, y + h, b * fit);
    this.arcTo(x + w, y + h, x, y + h, c * fit);
    this.arcTo(x, y + h, x, y, d * fit);
    this.arcTo(x, y, x + w, y, a * fit);
    this.closePath();
  };
}

/* ----------------------------------------------------------------- sound --- */
/** Tiny WebAudio kit. Silent until setOn(true) runs inside a user gesture, and while the tab is hidden. */
export function createSound(storageKey: string, volume = 0.5) {
  let ctx: AudioContext | null = null,
    master: GainNode | null = null,
    on = false;
  const visible = () => {
    if (!ctx) return;
    if (document.hidden)
      void ctx.suspend().catch(() => {}); // the frame loop stops too, so nothing would turn a hum down
    else if (on) void ctx.resume().catch(() => {});
  };
  // An iPhone interrupts the sound during a call. Notes asked for meanwhile would pile up and all play at once later.
  const ready = () => {
    if (!on || !ctx || !master || document.hidden) return false;
    if ((ctx.state as string) !== "interrupted") return true;
    void ctx.resume().catch(() => {});
    return false;
  };
  const boot = () => {
    if (ctx) return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    document.addEventListener("visibilitychange", visible);
  };
  return {
    get on() {
      return on;
    },
    get ctx() {
      return ctx;
    },
    get out() {
      return master;
    },
    /** Was sound on last time? Use it to label the toggle, never to autoplay. */
    remembered() {
      try {
        return localStorage.getItem(storageKey) === "1";
      } catch {
        return false;
      }
    },
    setOn(v: boolean) {
      on = v;
      if (v) boot();
      if (ctx && master) {
        if (v) void ctx.resume().catch(() => {});
        master.gain.setTargetAtTime(v ? volume : 0, ctx.currentTime, 0.05);
      }
      try {
        localStorage.setItem(storageKey, v ? "1" : "0");
      } catch {
        /* private mode */
      }
    },
    tone(
      freq: number,
      o: {
        dur?: number;
        type?: OscillatorType;
        gain?: number;
        to?: number;
        delay?: number;
        attack?: number;
      } = {},
    ) {
      if (!ready() || !ctx || !master) return;
      const t = ctx.currentTime + (o.delay ?? 0),
        d = o.dur ?? 0.15,
        os = ctx.createOscillator(),
        g = ctx.createGain();
      os.type = o.type ?? "sine";
      os.frequency.setValueAtTime(freq, t);
      if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t + d);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(o.gain ?? 0.2, t + (o.attack ?? 0.004));
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      os.connect(g).connect(master);
      os.start(t);
      os.stop(t + d + 0.03);
    },
    noise(
      o: {
        dur?: number;
        freq?: number;
        q?: number;
        type?: BiquadFilterType;
        gain?: number;
        delay?: number;
        to?: number;
      } = {},
    ) {
      if (!ready() || !ctx || !master) return;
      const t = ctx.currentTime + (o.delay ?? 0),
        d = o.dur ?? 0.1;
      const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * d)), ctx.sampleRate),
        ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(),
        f = ctx.createBiquadFilter(),
        g = ctx.createGain();
      s.buffer = buf;
      f.type = o.type ?? "bandpass";
      f.frequency.setValueAtTime(o.freq ?? 1500, t);
      f.Q.value = o.q ?? 1;
      if (o.to) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
      g.gain.setValueAtTime(o.gain ?? 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f).connect(g).connect(master);
      s.start(t);
    },
    dispose() {
      document.removeEventListener("visibilitychange", visible);
      on = false;
      void ctx?.close();
      ctx = null;
      master = null;
    },
  };
}

/* ------------------------------------------------------------- clipboard --- */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    /* fall through */
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.cssText = "position:fixed;opacity:0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}
