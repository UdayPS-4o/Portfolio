"use client";

import { useEffect, useLayoutEffect, useRef, type FocusEvent, type MouseEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/* ------------------------------------------------------------------ types --- */

type Mode = "idle" | "edges" | "scale" | "build" | "agents" | "cipher" | "curious";

type Segment = { text: string; mode?: Exclude<Mode, "idle"> };

type FieldParams = {
  r: number;
  g: number;
  b: number;
  scale: number; // noise frequency
  speed: number; // px / frame
  turb: number; // angle multiplier
  quant: number; // 0 = smooth, else angle step (radians)
  orbit: number; // 0..1 pull into a tangential orbit around centre
  attract: number; // 0 = cursor repels, 1 = cursor attracts
  alpha: number;
};

/* ------------------------------------------------------------------- copy --- */
// Real copy from src/components/mythic/About.tsx, split into hoverable phrases.

const PARAGRAPHS: Array<{ note: string; segments: Segment[] }> = [
  {
    note: "//: verified",
    segments: [
      { text: "Full-stack developer drawn to the " },
      { text: "hard, undocumented edges", mode: "edges" },
      {
        text: " of software. The work splits two ways: shipping clean product features people actually use, and building automation that runs at a scale the original system ",
      },
      { text: "was never designed to expect", mode: "scale" },
      { text: "." },
    ],
  },
  {
    note: "//: cross-ref 03",
    segments: [
      { text: "On record: " },
      { text: "founding engineer", mode: "build" },
      { text: " who owned an entire logistics platform end to end, software engineer wiring " },
      { text: "LLM agents", mode: "agents" },
      { text: " into a production chatbot, freelancer " },
      { text: "reverse-engineering encrypted APIs", mode: "cipher" },
      {
        text: " — bypassing industrial queue systems and holding hundreds of concurrent sessions steady without anything falling over.",
      },
    ],
  },
  {
    note: "//: motive",
    segments: [
      { text: "The through-line: a stubborn curiosity about " },
      { text: "how things actually work", mode: "curious" },
      {
        text: " under the hood, and the patience to turn that understanding into something dependable. Currently scanning for a team that ships fast and isn’t afraid of the messy problems.",
      },
    ],
  },
];

const STATS = [
  { value: 7, suffix: "+", label: "products shipped end-to-end" },
  { value: 4, suffix: "+", label: "platforms reverse-engineered" },
  { value: 1, suffix: "M+", label: "users out-queued in one drop" },
  { value: 3, suffix: "+", label: "years in production systems" },
];

const MODE_LABEL: Record<Mode, string> = {
  idle: "ambient / laminar drift",
  edges: "turbulence / undocumented edges",
  scale: "throughput / beyond design load",
  build: "structure / owned end to end",
  agents: "orbit / agent loop",
  cipher: "lattice / decrypted channel",
  curious: "attractor / under the hood",
};

const PARAMS: Record<Mode, FieldParams> = {
  idle: { r: 204, g: 255, b: 61, scale: 0.0024, speed: 1.1, turb: 2, quant: 0, orbit: 0, attract: 0, alpha: 0.32 },
  edges: { r: 255, g: 92, b: 124, scale: 0.0068, speed: 1.6, turb: 5, quant: 0, orbit: 0, attract: 0, alpha: 0.38 },
  scale: { r: 124, g: 92, b: 255, scale: 0.0011, speed: 3.2, turb: 1.2, quant: 0, orbit: 0, attract: 0, alpha: 0.34 },
  build: { r: 204, g: 255, b: 61, scale: 0.0032, speed: 1.4, turb: 2, quant: Math.PI / 4, orbit: 0, attract: 0, alpha: 0.4 },
  agents: { r: 237, g: 237, b: 240, scale: 0.002, speed: 1.6, turb: 1.5, quant: 0, orbit: 0.82, attract: 0, alpha: 0.3 },
  cipher: { r: 255, g: 92, b: 124, scale: 0.0045, speed: 1.8, turb: 3, quant: Math.PI / 2, orbit: 0, attract: 0, alpha: 0.42 },
  curious: { r: 204, g: 255, b: 61, scale: 0.0026, speed: 1.5, turb: 2, quant: 0, orbit: 0, attract: 1, alpha: 0.38 },
};

/* ------------------------------------------------------------------ noise --- */

const TAU = Math.PI * 2;

function hash(i: number, j: number): number {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function vnoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy);
  const b = hash(ix + 1, iy);
  const c = hash(ix, iy + 1);
  const d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  return vnoise(x, y) * 0.65 + vnoise(x * 2.03 + 17.1, y * 2.03 - 9.4) * 0.35;
}

/* ------------------------------------------------------------------ utils --- */

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function renderWords(text: string, keyBase: string) {
  return text.split(/(\s+)/).map((tok, i) => {
    if (tok === "") return null;
    if (/^\s+$/.test(tok)) return tok;
    return (
      <span key={`${keyBase}-${i}`} className="lab-about-c-w">
        <span className="lab-about-c-wi">{tok}</span>
      </span>
    );
  });
}

/* -------------------------------------------------------------- component --- */

export default function AboutC() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeLabelRef = useRef<HTMLSpanElement | null>(null);
  const phaseRef = useRef<HTMLSpanElement | null>(null);
  const modeRef = useRef<Mode>("idle");
  const scrollRef = useRef(0);

  const setMode = (m: Mode) => {
    modeRef.current = m;
    const sec = sectionRef.current;
    if (sec) sec.dataset.mode = m;
    if (modeLabelRef.current) modeLabelRef.current.textContent = MODE_LABEL[m];
  };

  const enterPhrase = (e: MouseEvent<HTMLElement> | FocusEvent<HTMLElement>) => {
    const m = e.currentTarget.dataset.mode as Mode | undefined;
    if (m) setMode(m);
  };
  const leavePhrase = () => setMode("idle");

  /* ------------------------------------------- flow-field signal portrait --- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    let w = 0;
    let h = 0;
    let raf = 0;
    let running = false;
    let inView = false;
    let t = 0;

    const cur: FieldParams = { ...PARAMS.idle };
    const pointer = { x: 0, y: 0, active: false, sx: 0, sy: 0 };

    let count = 0;
    let px = new Float32Array(0);
    let py = new Float32Array(0);
    let age = new Float32Array(0);
    let life = new Float32Array(0);

    const respawn = (i: number) => {
      px[i] = Math.random() * w;
      py[i] = Math.random() * h;
      age[i] = 0;
      life[i] = 60 + Math.random() * 180;
    };

    const fillBg = (a: number) => {
      ctx.fillStyle = `rgba(14,14,18,${a})`;
      ctx.fillRect(0, 0, w, h);
    };

    const stepField = (p: FieldParams, sp: number) => {
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.32;
      const angOff = sp * TAU * 0.6;
      const scl = p.scale * (1 + sp * 0.8);
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const x = px[i];
        const y = py[i];
        let a = fbm(x * scl + t * 0.0012, y * scl - t * 0.0009 + sp * 2.5) * TAU * p.turb + angOff;
        if (p.quant > 0) a = Math.round(a / p.quant) * p.quant;
        let vx = Math.cos(a);
        let vy = Math.sin(a);

        if (p.orbit > 0.01) {
          const dx = x - cx;
          const dy = y - cy;
          const d = Math.hypot(dx, dy) || 1;
          const ring = (d - Math.min(w, h) * 0.3) / d; // pull toward a ring
          const tx = -dy / d - dx * ring * 0.02;
          const ty = dx / d - dy * ring * 0.02;
          vx = vx * (1 - p.orbit) + tx * p.orbit;
          vy = vy * (1 - p.orbit) + ty * p.orbit;
        }

        if (pointer.active) {
          const dx = x - pointer.sx;
          const dy = y - pointer.sy;
          const d = Math.hypot(dx, dy) || 1;
          if (d < R) {
            const f = 1 - d / R;
            const push = (1 - 2 * p.attract) * 1.6;
            vx += (-dy / d) * f * 1.4 + (dx / d) * f * push;
            vy += (dx / d) * f * 1.4 + (dy / d) * f * push;
          }
        }

        const nx = x + vx * p.speed;
        const ny = y + vy * p.speed;
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        px[i] = nx;
        py[i] = ny;
        age[i] += 1;
        if (nx < -4 || ny < -4 || nx > w + 4 || ny > h + 4 || age[i] > life[i]) respawn(i);
      }
      ctx.strokeStyle = `rgba(${p.r | 0},${p.g | 0},${p.b | 0},${p.alpha.toFixed(3)})`;
      ctx.stroke();
    };

    const drawStatic = () => {
      fillBg(1);
      ctx.lineWidth = 0.7;
      const p = { ...PARAMS.idle, alpha: 0.08 };
      for (let k = 0; k < 140; k++) {
        t += 1;
        stepField(p, 0.15);
      }
    };

    const build = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      w = Math.round(rect.width);
      h = Math.round(rect.height);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      count = Math.max(400, Math.min(1400, Math.round((w * h) / 260)));
      px = new Float32Array(count);
      py = new Float32Array(count);
      age = new Float32Array(count);
      life = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        respawn(i);
        age[i] = Math.random() * life[i];
      }
      if (reduced) drawStatic();
      else fillBg(1);
    };

    const frame = () => {
      raf = requestAnimationFrame(frame);
      t += 1;
      const target = PARAMS[modeRef.current];
      const k = 0.06;
      (Object.keys(cur) as Array<keyof FieldParams>).forEach((key) => {
        if (key === "quant") cur.quant = target.quant; // quantization snaps
        else cur[key] += (target[key] - cur[key]) * k;
      });
      pointer.sx += (pointer.x - pointer.sx) * 0.2;
      pointer.sy += (pointer.y - pointer.sy) * 0.2;
      fillBg(0.075);
      ctx.lineWidth = 0.9;
      stepField(cur, scrollRef.current);
      if (phaseRef.current && t % 6 === 0) {
        phaseRef.current.textContent = `φ ${(scrollRef.current * 360).toFixed(0).padStart(3, "0")}°`;
      }
    };

    const start = () => {
      if (!running && !reduced) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };
    const stop = () => {
      if (running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };
    const sync = () => (inView && !document.hidden ? start() : stop());

    build();

    const ro = new ResizeObserver(() => build());
    ro.observe(canvas);
    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? false;
        sync();
      },
      { rootMargin: "100px 0px" }
    );
    io.observe(canvas);
    const onVis = () => sync();
    document.addEventListener("visibilitychange", onVis);

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      if (!pointer.active) {
        pointer.sx = pointer.x;
        pointer.sy = pointer.y;
      }
      pointer.active = true;
    };
    const onLeave = () => {
      pointer.active = false;
    };
    if (!reduced) {
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerleave", onLeave);
    }

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  /* ------------------------------------------- copy reveal + counters --- */
  useIsoLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (prefersReducedMotion()) return; // static: text visible, counters at final values

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // scroll progress reshapes the field
      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          scrollRef.current = self.progress;
        },
      });

      // line-by-line mask slides: group words by rendered line (offsetTop)
      const paras = gsap.utils.toArray<HTMLElement>(".lab-about-c-p", section);
      paras.forEach((p) => {
        const inners = Array.from(p.querySelectorAll<HTMLElement>(".lab-about-c-wi"));
        gsap.set(inners, { yPercent: 115, rotate: 4 });
        const note = p.parentElement?.querySelector<HTMLElement>(".lab-about-c-note");
        if (note) gsap.set(note, { autoAlpha: 0, y: 12 });

        ScrollTrigger.create({
          trigger: p,
          start: "top 82%",
          once: true,
          onEnter: () => {
            const lines: HTMLElement[][] = [];
            let lastTop = Number.NaN;
            inners.forEach((el) => {
              const top = (el.parentElement as HTMLElement).offsetTop;
              if (Number.isNaN(lastTop) || Math.abs(top - lastTop) > 4) {
                lines.push([]);
                lastTop = top;
              }
              lines[lines.length - 1].push(el);
            });
            const tl = gsap.timeline();
            lines.forEach((line, li) => {
              tl.to(line, { yPercent: 0, rotate: 0, duration: 1, ease: "expo.out", stagger: 0.012 }, li * 0.085);
            });
            if (note) tl.to(note, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out" }, 0.2);
          },
        });
      });

      // counters
      const counters = gsap.utils.toArray<HTMLElement>(".lab-about-c-stat", section);
      counters.forEach((el, i) => {
        const num = el.querySelector<HTMLElement>(".lab-about-c-num");
        const bar = el.querySelector<HTMLElement>(".lab-about-c-bar");
        const target = Number(el.dataset.value ?? "0");
        if (!num) return;
        num.textContent = "0";
        if (bar) gsap.set(bar, { scaleX: 0 });
        gsap.set(el, { autoAlpha: 0, y: 24 });
        const obj = { v: 0 };
        ScrollTrigger.create({
          trigger: el,
          start: "top 90%",
          once: true,
          onEnter: () => {
            const tl = gsap.timeline({ delay: i * 0.1 });
            tl.to(el, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out" }, 0);
            tl.to(
              obj,
              {
                v: target,
                duration: 1.6,
                ease: "power4.out",
                onUpdate: () => {
                  // scramble low digits while settling
                  const v = obj.v;
                  num.textContent = v < target - 0.05 ? String(Math.floor(v + Math.random() * 0.999)) : String(target);
                },
                onComplete: () => {
                  num.textContent = String(target);
                },
              },
              0.1
            );
            if (bar) tl.to(bar, { scaleX: 1, duration: 1.4, ease: "expo.out" }, 0.15);
          },
        });
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      data-mode="idle"
      data-section-name="01 / ABOUT"
      className="lab-about-c relative pad-x py-[clamp(3rem,10vh,8rem)]"
      aria-labelledby="lab-about-c-title"
    >
      <style>{`
        .lab-about-c-w{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.12em;margin-bottom:-.12em}
        .lab-about-c-wi{display:inline-block;transform-origin:0 100%;will-change:transform}
        .lab-about-c-hl{position:relative;cursor:crosshair;color:var(--accent);outline:none;transition:color .4s var(--ease),opacity .4s var(--ease)}
        .lab-about-c-hl::after{content:"";position:absolute;left:0;right:0;bottom:.02em;height:1px;background:currentColor;opacity:.45;transform-origin:left;transform:scaleX(.25);transition:transform .5s var(--ease),opacity .5s var(--ease)}
        .lab-about-c-hl:hover::after,.lab-about-c-hl:focus-visible::after{transform:scaleX(1);opacity:.9}
        .lab-about-c-hl[data-mode="edges"],.lab-about-c-hl[data-mode="cipher"]{--hl:var(--accent-3)}
        .lab-about-c-hl[data-mode="scale"]{--hl:var(--accent-2)}
        .lab-about-c-hl[data-mode="agents"]{--hl:#ededf0}
        .lab-about-c-hl:hover,.lab-about-c-hl:focus-visible{color:var(--hl,var(--accent))}
        .lab-about-c:not([data-mode="idle"]) .lab-about-c-p{color:rgba(237,237,240,.38);transition:color .5s var(--ease)}
        .lab-about-c-p{transition:color .5s var(--ease)}
        .lab-about-c:not([data-mode="idle"]) .lab-about-c-hl:not(:hover):not(:focus-visible){opacity:.5}
        .lab-about-c-bar{transform-origin:left}
        .lab-about-c-dot{animation:lab-about-c-blink 1.1s steps(1) infinite}
        @keyframes lab-about-c-blink{50%{opacity:0}}
        @media (prefers-reduced-motion: reduce){.lab-about-c-dot{animation:none}.lab-about-c-hl,.lab-about-c-hl::after,.lab-about-c-p{transition:none}}
      `}</style>

      {/* heading */}
      <div className="flex items-end justify-between gap-6 border-b border-line pb-5">
        <div>
          <div className="font-mono text-[.62rem] uppercase tracking-[.22em] text-faint">01 / background &amp; focus</div>
          <h2
            id="lab-about-c-title"
            className="mt-3 font-display text-[clamp(2.4rem,6vw,5.5rem)] font-bold leading-[.9] tracking-[-.04em] text-text"
          >
            ABOUT<span className="text-accent">.</span>
          </h2>
        </div>
        <div className="hidden text-right font-mono text-[.6rem] uppercase tracking-[.18em] text-faint md:block">
          hover a lit phrase
          <br />
          to retune the signal
        </div>
      </div>

      <div className="mt-[clamp(2.5rem,6vh,4.5rem)] grid grid-cols-1 gap-[clamp(2.5rem,5vw,5rem)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        {/* -------- left: signal portrait -------- */}
        <div className="lg:sticky lg:top-[12vh] lg:self-start">
          <figure className="relative">
            <div className="relative">
              <canvas
                ref={canvasRef}
                role="img"
                aria-label="Generative flow-field signal portrait that reacts to the cursor, scroll position and highlighted phrases"
                className="block aspect-[4/5] w-full touch-pan-y border border-line bg-bg-soft"
              />
              <span aria-hidden="true" className="pointer-events-none absolute -left-px -top-px h-3 w-3 border-l border-t border-accent/60" />
              <span aria-hidden="true" className="pointer-events-none absolute -right-px -top-px h-3 w-3 border-r border-t border-accent/60" />
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -left-px h-3 w-3 border-b border-l border-accent/60" />
              <span aria-hidden="true" className="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b border-r border-accent/60" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-3 font-mono text-[.58rem] uppercase tracking-[.18em] text-muted"
              >
                <span>sig.portrait / UPS</span>
                <span ref={phaseRef}>&phi; 000&deg;</span>
              </div>
            </div>
            <figcaption className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 font-mono text-[.62rem] uppercase tracking-[.16em]">
              <span className="text-faint">subject</span>
              <span className="text-muted">UdayPS</span>
              <span className="text-faint">location</span>
              <span className="text-muted">22.7196&deg;N 75.8577&deg;E</span>
              <span className="text-faint">field</span>
              <span ref={modeLabelRef} className="text-accent" aria-live="polite">
                {MODE_LABEL.idle}
              </span>
              <span className="text-faint">status</span>
              <span className="text-accent">
                Operational
                <span aria-hidden="true" className="lab-about-c-dot ml-2 inline-block h-[6px] w-[6px] rounded-full bg-accent align-middle" />
              </span>
            </figcaption>
          </figure>
        </div>

        {/* -------- right: record -------- */}
        <div>
          <div className="space-y-[1.8rem]">
            {PARAGRAPHS.map((para, pi) => (
              <div key={para.note} className="relative lg:pr-12">
                <p className="lab-about-c-p max-w-[58ch] text-[clamp(1.05rem,1.55vw,1.4rem)] leading-[1.65] text-text/90">
                  {para.segments.map((seg, si) =>
                    seg.mode ? (
                      <span
                        key={si}
                        className="lab-about-c-hl"
                        data-mode={seg.mode}
                        tabIndex={0}
                        onMouseEnter={enterPhrase}
                        onMouseLeave={leavePhrase}
                        onFocus={enterPhrase}
                        onBlur={leavePhrase}
                      >
                        {renderWords(seg.text, `${pi}-${si}`)}
                      </span>
                    ) : (
                      <span key={si}>{renderWords(seg.text, `${pi}-${si}`)}</span>
                    )
                  )}
                </p>
                <span
                  aria-hidden="true"
                  className="lab-about-c-note absolute right-0 top-0 hidden font-mono text-[.6rem] tracking-[.18em] text-faint [writing-mode:vertical-rl] lg:block"
                >
                  {para.note}
                </span>
              </div>
            ))}
          </div>

          {/* -------- counters -------- */}
          <div className="mt-[clamp(3rem,7vh,5rem)] grid grid-cols-2 gap-x-6 gap-y-8 xl:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="lab-about-c-stat relative pt-4" data-value={s.value}>
                <div className="absolute inset-x-0 top-0 h-px bg-line" />
                <div className="lab-about-c-bar absolute left-0 top-0 h-px w-full bg-accent" />
                <div className="font-display text-[clamp(2.2rem,3.6vw,3.4rem)] font-bold leading-none tracking-[-.03em] text-text tabular-nums">
                  <span className="lab-about-c-num">{s.value}</span>
                  <span className="text-accent">{s.suffix}</span>
                </div>
                <div className="mt-2.5 font-mono text-[.6rem] uppercase tracking-[.18em] text-faint">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
