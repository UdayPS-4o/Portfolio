"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { onBooted, prefersReduced } from "@/lib/mythic/motion";

/* Real copy, lifted from HeroSchematic. */
const NAME_L1 = "UDAY PRATAP";
const NAME_L2 = "SINGH PARIHAR";
const ROLES = ["FULL-STACK", "RPA & AUTOMATION", "REVERSE ENGINEERING"] as const;
const COPY =
  "I build production features and ruthless automation: LLM-powered products, agentic workflows, and tools that thrive where the documentation runs out.";

/** the glyph whose counter becomes the window: the "D" in UDAY */
const KEY_LINE = 0;
const KEY_INDEX = 1;

const SCENES: Array<[number, string]> = [
  [0, "SC.01 — TITLE"],
  [0.12, "SC.02 — PUSH IN"],
  [0.5, "SC.03 — THROUGH THE COUNTER"],
  [0.7, "SC.04 — ROLE"],
];

/** progress → film timecode, 10s @ 24fps over the pin */
const timecode = (p: number) => {
  const f = Math.round(Math.min(Math.max(p, 0), 1) * 240);
  const s = Math.floor(f / 24);
  const fr = f % 24;
  return `00:00:${String(s).padStart(2, "0")}:${String(fr).padStart(2, "0")}`;
};

/**
 * HeroB — cinematic title sequence.
 * Letterbox opens, the name's glyphs fly in (3D flip + blur, random stagger).
 * Scroll is the projector: a ~200vh sticky pin scrubs a push-in where every
 * other glyph scatters off and the camera dives into the counter of the "D"
 * until its bowl becomes the frame — a flash-cut lands inside the counter,
 * revealing role + tagline. Grid backdrop zooms with the camera, live grain
 * canvas, timecode + scene slate + progress rail.
 */
export default function HeroB() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const nameBox = useRef<HTMLDivElement>(null);
  const reveal = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const flash = useRef<HTMLDivElement>(null);
  const barT = useRef<HTMLDivElement>(null);
  const barB = useRef<HTMLDivElement>(null);
  const topMeta = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const pct = useRef<HTMLSpanElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  const scene = useRef<HTMLSpanElement>(null);
  const noise = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const rootEl = root.current;
    const stageEl = stage.current;
    const nb = nameBox.current;
    if (!rootEl || !stageEl || !nb) return;

    gsap.registerPlugin(ScrollTrigger);
    const reduced = prefersReduced();
    const cleanups: Array<() => void> = [];
    let raf = 0;
    let visible = true;

    /* ── grain canvas (static frame under reduced motion) ── */
    const cv = noise.current;
    const c2d = cv?.getContext("2d") ?? null;
    const img = c2d ? c2d.createImageData(160, 160) : null;
    const paintNoise = () => {
      if (!c2d || !img) return;
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = (Math.random() * 255) | 0;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      c2d.putImageData(img, 0, 0);
    };
    paintNoise();
    if (!reduced) {
      let frame = 0;
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (!visible || document.hidden) return;
        if (++frame % 3 === 0) paintNoise();
      };
      raf = requestAnimationFrame(loop);
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
      });
      io.observe(rootEl);
      cleanups.push(() => {
        cancelAnimationFrame(raf);
        io.disconnect();
      });
    }

    if (reduced) {
      return () => cleanups.forEach((fn) => fn());
    }

    const ctx = gsap.context(() => {
      const q = <T extends Element = HTMLElement>(s: string) =>
        Array.from(rootEl.querySelectorAll<T & HTMLElement>(s));
      const outers = q(".lab-hero-b-co");
      const inners = q(".lab-hero-b-ci");
      const keyEl = outers.find((el) => el.dataset.key === "1") ?? outers[0];
      const others = outers.filter((el) => el !== keyEl && el.textContent?.trim());
      const roleChars = q(".lab-hero-b-rc");
      const metaInner = q(".lab-hero-b-mi");

      /* camera geometry — layout offsets only (transforms don't affect them) */
      const geo = () => {
        const ox = keyEl.offsetLeft + keyEl.offsetWidth * 0.56;
        const oy = keyEl.offsetTop + keyEl.offsetHeight * 0.52;
        const counter = Math.max(keyEl.offsetWidth * 0.28, 4);
        const W = stageEl.clientWidth;
        const H = stageEl.clientHeight;
        return {
          origin: `${ox}px ${oy}px`,
          dx: W / 2 - (nb.offsetLeft + ox),
          dy: H / 2 - (nb.offsetTop + oy),
          s: (Math.hypot(W, H) * 1.15) / counter,
        };
      };
      const keyCx = () => keyEl.offsetLeft + keyEl.offsetWidth / 2;

      /* ── intro: letterbox opens, glyphs fly in ── */
      const intro = gsap.timeline({ paused: true });
      intro
        .fromTo(
          [barT.current, barB.current],
          { height: "50vh" },
          { height: "9vh", duration: 1.3, ease: "expo.inOut" }
        )
        .fromTo(
          inners,
          { yPercent: 115, rotateX: -85, opacity: 0, filter: "blur(14px)" },
          {
            yPercent: 0,
            rotateX: 0,
            opacity: 1,
            filter: "blur(0px)",
            duration: 1.15,
            ease: "expo.out",
            stagger: { each: 0.04, from: "random" },
          },
          0.55
        )
        .fromTo(
          metaInner,
          { autoAlpha: 0, y: 14 },
          { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.06 },
          1.1
        )
        .fromTo(
          ".lab-hero-b-rule",
          { scaleX: 0 },
          { scaleX: 1, duration: 1, ease: "expo.inOut", stagger: 0.1 },
          0.9
        );
      cleanups.push(onBooted(() => intro.play()));

      /* ── the scrubbed sequence ── */
      gsap.set(nb, { transformOrigin: () => geo().origin });
      let lastScene = "";
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: rootEl,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.8,
          invalidateOnRefresh: true,
          onRefresh: () => gsap.set(nb, { transformOrigin: geo().origin }),
          onUpdate: (self) => {
            const p = self.progress;
            if (pct.current) pct.current.textContent = String(Math.round(p * 100)).padStart(3, "0");
            if (tc.current) tc.current.textContent = timecode(p);
            let label = SCENES[0][1];
            for (const [at, l] of SCENES) if (p >= at) label = l;
            if (label !== lastScene && scene.current) {
              lastScene = label;
              scene.current.textContent = label;
            }
          },
        },
      });

      tl.to([topMeta.current, hint.current], { autoAlpha: 0, y: -24, duration: 0.1 }, 0)
        /* every glyph but the key scatters away from it */
        .to(
          others,
          {
            x: (_i: number, el: HTMLElement) =>
              (el.offsetLeft + el.offsetWidth / 2 - keyCx()) * 1.8,
            y: (_i: number, el: HTMLElement) => (el.offsetTop - keyEl.offsetTop) * 1.4,
            rotate: (i: number) => (i % 2 ? 1 : -1) * (8 + (i % 5) * 4),
            autoAlpha: 0,
            filter: "blur(10px)",
            duration: 0.3,
            ease: "power2.in",
            stagger: 0.006,
          },
          0.05
        )
        /* push in: the camera dives into the D's counter */
        .to(
          nb,
          {
            x: () => geo().dx,
            y: () => geo().dy,
            scale: () => geo().s,
            duration: 0.5,
            ease: "power3.in",
          },
          0.1
        )
        .to(keyEl, { color: "#ccff3d", duration: 0.18 }, 0.26)
        .to(
          grid.current,
          { scale: 4, rotate: 6, opacity: 0.9, duration: 0.5, ease: "power3.in" },
          0.1
        )
        /* the cut: flash, the backdrop resets, we're inside the counter */
        .to(flash.current, { opacity: 0.55, duration: 0.03 }, 0.57)
        .to(flash.current, { opacity: 0, duration: 0.08 }, 0.6)
        .set(nb, { autoAlpha: 0 }, 0.6)
        .set(grid.current, { scale: 0.7, rotate: 0, opacity: 0.4 }, 0.6)
        .to(grid.current, { scale: 1, opacity: 0.6, duration: 0.35, ease: "power2.out" }, 0.6)
        .fromTo(
          reveal.current,
          { autoAlpha: 0, scale: 1.3 },
          { autoAlpha: 1, scale: 1, duration: 0.22, ease: "power3.out" },
          0.56
        )
        .from(
          roleChars,
          { yPercent: 115, duration: 0.18, ease: "power3.out", stagger: 0.0025 },
          0.62
        )
        .from(".lab-hero-b-copy", { autoAlpha: 0, y: 30, duration: 0.12, ease: "power2.out" }, 0.76)
        .from(
          ".lab-hero-b-cta",
          { autoAlpha: 0, y: 20, duration: 0.1, ease: "power2.out", stagger: 0.03 },
          0.8
        )
        /* letterbox retracts as the credits settle */
        .to(barT.current, { yPercent: -100, duration: 0.12 }, 0.86)
        .to(barB.current, { yPercent: 100, duration: 0.12 }, 0.86)
        .fromTo(rail.current, { scaleY: 0 }, { scaleY: 1, duration: 1 }, 0);

      document.fonts?.ready.then(() => ScrollTrigger.refresh());
    }, rootEl);

    return () => {
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

  const chars = (text: string, line: number) =>
    text.split("").map((ch, i) => (
      <span
        key={`${line}-${i}`}
        className="lab-hero-b-co"
        data-key={line === KEY_LINE && i === KEY_INDEX ? "1" : undefined}
      >
        <span className="lab-hero-b-ci">{ch === " " ? " " : ch}</span>
      </span>
    ));

  return (
    <section ref={root} className="lab-hero-b relative bg-bg text-text" aria-label="Intro">
      <div ref={stage} className="lab-hero-b-stage overflow-hidden">
        {/* ── backdrop: zooming grid, vignette, grain ── */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div ref={grid} className="lab-hero-b-grid absolute -inset-[25%]" />
          <div className="lab-hero-b-vig absolute inset-0" />
          <canvas ref={noise} width={160} height={160} className="lab-hero-b-noise absolute inset-0 h-full w-full" />
        </div>

        {/* ── film furniture ── */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30">
          <div ref={barT} className="lab-hero-b-bar absolute inset-x-0 top-0" />
          <div ref={barB} className="lab-hero-b-bar absolute inset-x-0 bottom-0" />
          {(["left-4 top-[11vh]", "right-4 top-[11vh] rotate-90", "left-4 bottom-[11vh] -rotate-90", "right-4 bottom-[11vh] rotate-180"] as const).map(
            (pos) => (
              <span key={pos} className={`lab-hero-b-corner absolute ${pos}`} />
            )
          )}
          {/* progress rail + readouts */}
          <div className="absolute right-5 top-1/2 flex -translate-y-1/2 flex-col items-center gap-3 md:right-8">
            <span className="font-mono text-[.6rem] tracking-[.2em] text-muted">
              <span ref={pct}>000</span>%
            </span>
            <div className="relative h-[28vh] w-px bg-line">
              <div ref={rail} className="lab-hero-b-rail absolute inset-0 bg-accent" />
            </div>
          </div>
          <div className="absolute bottom-[calc(9vh+14px)] left-5 flex items-center gap-4 font-mono text-[.6rem] uppercase tracking-[.22em] text-muted md:left-8">
            <span className="flex items-center gap-2 text-accent3">
              <span className="lab-hero-b-rec inline-block h-1.5 w-1.5 rounded-full bg-accent3" />
              REC
            </span>
            <span ref={tc} className="tabular-nums text-text">00:00:00:00</span>
            <span ref={scene} className="max-md:hidden">SC.01 — TITLE</span>
          </div>
        </div>

        {/* ── reveal: what the counter opens onto ── */}
        <div
          ref={reveal}
          className="lab-hero-b-reveal z-10 flex flex-col justify-center px-[var(--pad,1.5rem)]"
        >
          <p className="lab-hero-b-mi2 mb-6 font-mono text-[.62rem] uppercase tracking-[.3em] text-accent">
            ROLE / 00 — SIGNAL
          </p>
          <h2 className="font-display text-[clamp(2.2rem,7.2vw,7.5rem)] font-semibold uppercase leading-[.92] tracking-[-.03em]">
            {ROLES.map((r, li) => (
              <span key={r} className="block overflow-hidden pb-[.06em]">
                <span className={li === 1 ? "text-accent" : li === 2 ? "lab-hero-b-stroke" : ""}>
                  {r.split("").map((ch, i) => (
                    <span key={i} className="lab-hero-b-rc inline-block">
                      {ch === " " ? " " : ch}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </h2>
          <p className="lab-hero-b-copy mt-8 max-w-[46ch] text-[clamp(1rem,1.35vw,1.2rem)] leading-relaxed text-muted">
            {COPY}
          </p>
          <div className="mt-9 flex gap-4 max-md:flex-col md:items-center">
            <a
              href="#projects"
              className="lab-hero-b-cta border border-accent bg-accent px-7 py-4 text-center font-mono text-[.66rem] uppercase tracking-[.24em] text-bg transition-colors duration-300 hover:bg-transparent hover:text-accent"
            >
              View case files
            </a>
            <a
              href="#contact"
              className="lab-hero-b-cta border border-line px-7 py-4 text-center font-mono text-[.66rem] uppercase tracking-[.24em] text-muted transition-colors duration-300 hover:border-accent hover:text-accent"
            >
              Transmit
            </a>
          </div>
        </div>

        {/* ── title card ── */}
        <div className="lab-hero-b-title z-20 flex flex-col items-center justify-center px-4">
          <div ref={topMeta} className="mb-[4vh] flex w-full max-w-6xl items-center gap-4 font-mono text-[.6rem] uppercase tracking-[.3em] text-muted">
            <span className="lab-hero-b-mi">A FILM BY UdayPS</span>
            <span className="lab-hero-b-rule h-px flex-1 origin-left bg-line" />
            <span className="lab-hero-b-mi">UDAYPS-2026-001</span>
          </div>
          <h1 aria-label="Uday Pratap Singh Parihar" className="lab-hero-b-name font-display font-bold uppercase">
            <div ref={nameBox} className="lab-hero-b-namebox relative mx-auto w-fit" aria-hidden="true">
              <span className="block whitespace-nowrap">{chars(NAME_L1, 0)}</span>
              <span className="lab-hero-b-stroke block whitespace-nowrap">{chars(NAME_L2, 1)}</span>
            </div>
          </h1>
          <div ref={hint} className="mt-[5vh] flex flex-col items-center gap-3 font-mono text-[.6rem] uppercase tracking-[.3em] text-muted">
            <span className="lab-hero-b-mi">{ROLES.join(" · ")}</span>
            <span className="lab-hero-b-mi flex items-center gap-3">
              <span className="lab-hero-b-rule h-px w-10 origin-right bg-line" />
              Scroll to roll film
              <span className="lab-hero-b-rule h-px w-10 origin-left bg-line" />
            </span>
          </div>
        </div>

        <div ref={flash} aria-hidden="true" className="pointer-events-none absolute inset-0 z-40 bg-text opacity-0" />
      </div>

      <style>{`
        .lab-hero-b-stage { position: relative; height: 100vh; height: 100svh; }
        .lab-hero-b-reveal { position: absolute; inset: 0; }
        .lab-hero-b-title { position: absolute; inset: 0; }
        .lab-hero-b-name { font-size: clamp(3rem, 11.5vw, 14rem); line-height: .86; letter-spacing: -.045em; perspective: 900px; }
        .lab-hero-b-co { display: inline-block; }
        .lab-hero-b-ci { display: inline-block; transform-origin: 50% 100%; }
        .lab-hero-b-stroke { color: transparent; -webkit-text-stroke: 1.5px #ededf0; }
        .lab-hero-b-stroke .lab-hero-b-co[data-key="1"] { color: inherit; }
        .lab-hero-b-grid {
          background-image:
            linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px),
            linear-gradient(rgba(204,255,61,.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(204,255,61,.08) 1px, transparent 1px);
          background-size: 48px 48px, 48px 48px, 240px 240px, 240px 240px;
          background-position: center;
          opacity: .6;
          animation: lab-hero-b-drift 22s linear infinite;
        }
        .lab-hero-b-vig { background: radial-gradient(ellipse at center, transparent 30%, #070709 78%); }
        .lab-hero-b-noise { opacity: .07; mix-blend-mode: screen; image-rendering: pixelated; }
        .lab-hero-b-bar { height: 9vh; background: #000; }
        .lab-hero-b-corner { width: 18px; height: 18px; border-top: 1px solid rgba(255,255,255,.35); border-left: 1px solid rgba(255,255,255,.35); }
        .lab-hero-b-rail { transform-origin: 50% 0%; transform: scaleY(0); }
        .lab-hero-b-rec { animation: lab-hero-b-blink 1.1s steps(1) infinite; }
        @keyframes lab-hero-b-blink { 50% { opacity: 0; } }
        @keyframes lab-hero-b-drift { to { background-position: 48px 240px, 48px 240px, 240px 240px, 240px 240px; } }

        @media (prefers-reduced-motion: no-preference) {
          .lab-hero-b { height: 300vh; }
          .lab-hero-b-stage { position: sticky; top: 0; }
          .lab-hero-b-reveal { opacity: 0; visibility: hidden; }
          .lab-hero-b-ci, .lab-hero-b-mi { opacity: 0; }
          .lab-hero-b-bar { height: 50vh; }
        }

        /* static fallback: title card then role, no pin, no zoom */
        @media (prefers-reduced-motion: reduce) {
          .lab-hero-b-grid, .lab-hero-b-rec { animation: none; }
          .lab-hero-b-stage { height: auto; min-height: 100vh; display: flex; flex-direction: column; padding: 14vh 0; gap: 10vh; }
          .lab-hero-b-title, .lab-hero-b-reveal { position: relative; inset: auto; }
          .lab-hero-b-reveal { order: 2; }
          .lab-hero-b-rail { transform: scaleY(1); }
          .lab-hero-b-bar { height: 6vh; }
        }
      `}</style>
    </section>
  );
}
