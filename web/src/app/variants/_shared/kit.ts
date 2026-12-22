/* Small, dependency-free helpers shared by the variants. SSR-safe. */

/* ---------------------------------------------------------------- maths --- */
export const clamp = (v: number, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x); };
/** Local 0..1 progress of `p` inside the window [a, b]. */
export const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a || 1e-6));
/** Fades in over [a,b], holds, fades out over [c,d]. */
export const plateau = (p: number, a: number, b: number, c: number, d: number) => smooth(span(p, a, b)) * (1 - smooth(span(p, c, d)));
export const remap = (v: number, a: number, b: number, c: number, d: number) => lerp(c, d, clamp((v - a) / (b - a || 1e-6)));
/** Frame-rate independent smoothing. lambda ~4 = floaty, ~12 = tight. */
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt));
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
      const c = document.createElement("canvas"), gl = c.getContext("webgl2") || c.getContext("webgl");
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
/** rAF loop with clamped dt, paused while the tab is hidden. Returns stop(). */
export function startLoop(frame: (dt: number, time: number) => void, maxDt = 0.1): () => void {
  let raf = 0, last = 0, t = 0, on = true;
  const tick = (now: number) => {
    if (!on) return;
    raf = requestAnimationFrame(tick);
    const dt = last ? Math.min((now - last) / 1000, maxDt) : 1 / 60;
    last = now; t += dt;
    frame(dt, t);
  };
  const vis = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden && on) { last = 0; raf = requestAnimationFrame(tick); }
  };
  document.addEventListener("visibilitychange", vis);
  raf = requestAnimationFrame(tick);
  return () => { on = false; cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", vis); };
}

/** Lowers or raises pixel ratio to hold frame rate. Call sample(dt) each frame. */
export function createDprGovernor(apply: (dpr: number) => void, opts: { min?: number; max?: number } = {}) {
  const max = Math.min(typeof window === "undefined" ? 1 : window.devicePixelRatio || 1, opts.max ?? 1.75);
  const min = Math.min(opts.min ?? 0.75, max);
  let dpr = max, acc = 0, n = 0, calm = 0;
  apply(dpr);
  return {
    get dpr() { return dpr; },
    sample(dt: number) {
      acc += dt; n++;
      if (acc < 1.2) return;
      const ms = (acc / n) * 1000; acc = 0; n = 0;
      if (ms > 24 && dpr > min) { dpr = Math.max(min, dpr * 0.82); apply(dpr); calm = 0; }
      else if (ms < 13 && dpr < max && ++calm > 5) { dpr = Math.min(max, dpr * 1.1); apply(dpr); calm = 0; }
    },
  };
}

/* ----------------------------------------------------------------- sound --- */
/** Tiny WebAudio kit. Silent until setOn(true) runs inside a user gesture. */
export function createSound(storageKey: string, volume = 0.5) {
  let ctx: AudioContext | null = null, master: GainNode | null = null, on = false;
  const boot = () => {
    if (ctx) return;
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
  };
  return {
    get on() { return on; },
    get ctx() { return ctx; },
    get out() { return master; },
    /** Was sound on last time? Use it to label the toggle, never to autoplay. */
    remembered() { try { return localStorage.getItem(storageKey) === "1"; } catch { return false; } },
    setOn(v: boolean) {
      on = v; if (v) boot();
      if (ctx && master) { if (v) void ctx.resume(); master.gain.setTargetAtTime(v ? volume : 0, ctx.currentTime, 0.05); }
      try { localStorage.setItem(storageKey, v ? "1" : "0"); } catch { /* private mode */ }
    },
    tone(freq: number, o: { dur?: number; type?: OscillatorType; gain?: number; to?: number; delay?: number; attack?: number } = {}) {
      if (!on || !ctx || !master) return;
      const t = ctx.currentTime + (o.delay ?? 0), d = o.dur ?? 0.15, os = ctx.createOscillator(), g = ctx.createGain();
      os.type = o.type ?? "sine"; os.frequency.setValueAtTime(freq, t);
      if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(1, o.to), t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.gain ?? 0.2, t + (o.attack ?? 0.004));
      g.gain.exponentialRampToValueAtTime(0.0001, t + d); os.connect(g).connect(master); os.start(t); os.stop(t + d + 0.03);
    },
    noise(o: { dur?: number; freq?: number; q?: number; type?: BiquadFilterType; gain?: number; delay?: number; to?: number } = {}) {
      if (!on || !ctx || !master) return;
      const t = ctx.currentTime + (o.delay ?? 0), d = o.dur ?? 0.1;
      const buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * d)), ctx.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = buf; f.type = o.type ?? "bandpass"; f.frequency.setValueAtTime(o.freq ?? 1500, t); f.Q.value = o.q ?? 1;
      if (o.to) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
      g.gain.setValueAtTime(o.gain ?? 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(f).connect(g).connect(master); s.start(t);
    },
    dispose() { on = false; void ctx?.close(); ctx = null; master = null; },
  };
}

/* ------------------------------------------------------------- clipboard --- */
export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall through */ }
  const ta = document.createElement("textarea");
  ta.value = text; ta.style.cssText = "position:fixed;opacity:0"; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch { ok = false; }
  ta.remove(); return ok;
}
