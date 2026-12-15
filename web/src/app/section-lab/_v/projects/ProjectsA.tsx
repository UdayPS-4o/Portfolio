"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROJECTS } from "@/lib/projects";
import { prefersReduced } from "@/lib/mythic/motion";

/**
 * ProjectsA — full-viewport pinned showcase.
 * One project per screen. Scrolling scrubs an iris (clip-path circle) reveal of
 * the next project, split-char titles roll out/in, tech chips stagger, and a
 * giant "0X / 04" counter rolls its digit column. Reduced motion → static stack.
 */

const ACCENTS = ["#ccff3d", "#7c5cff", "#ff5c7c", "#ccff3d"];
const IRIS_ORIGINS = ["72% 46%", "28% 60%", "70% 70%", "35% 35%"];
const pad = (n: number) => String(n).padStart(2, "0");

export default function ProjectsA() {
  const root = useRef<HTMLElement>(null);
  const [reduced, setReduced] = useState(false);
  const total = PROJECTS.length;

  useEffect(() => {
    setReduced(prefersReduced());
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const slides = gsap.utils.toArray<HTMLElement>(".lab-proj-a-slide", el);
      const stage = el.querySelector<HTMLElement>(".lab-proj-a-stage");
      const digits = el.querySelector<HTMLElement>(".lab-proj-a-digits");
      const bar = el.querySelector<HTMLElement>(".lab-proj-a-bar-fill");
      if (!stage || slides.length === 0) return;

      const q = (s: HTMLElement, sel: string) => Array.from(s.querySelectorAll<HTMLElement>(sel));

      // initial states
      slides.forEach((s, i) => {
        gsap.set(s, { zIndex: i + 1 });
        if (i === 0) return;
        gsap.set(s, { clipPath: `circle(0% at ${IRIS_ORIGINS[i % IRIS_ORIGINS.length]})` });
        gsap.set(q(s, ".lab-proj-a-img"), { scale: 1.35, rotate: i % 2 ? -4 : 4 });
        gsap.set(q(s, ".lab-proj-a-char"), { yPercent: 115, rotate: 12 });
        gsap.set(q(s, ".lab-proj-a-chip"), { y: 30, autoAlpha: 0 });
        gsap.set(q(s, ".lab-proj-a-fade"), { y: 40, autoAlpha: 0 });
      });

      // intro for the first slide (plays once on enter, not scrubbed)
      const first = slides[0];
      gsap.from(q(first, ".lab-proj-a-char"), {
        yPercent: 115,
        rotate: 12,
        stagger: 0.02,
        duration: 1,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 70%", once: true },
      });
      gsap.from(q(first, ".lab-proj-a-chip, .lab-proj-a-fade"), {
        y: 30,
        autoAlpha: 0,
        stagger: 0.05,
        duration: 0.8,
        ease: "power3.out",
        delay: 0.3,
        scrollTrigger: { trigger: el, start: "top 70%", once: true },
      });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: () => `+=${(slides.length - 1) * window.innerHeight * 1.1}`,
          pin: stage,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          snap:
            slides.length > 1
              ? { snapTo: 1 / (slides.length - 1), duration: { min: 0.2, max: 0.6 }, ease: "power2.inOut" }
              : undefined,
        },
      });

      for (let i = 1; i < slides.length; i++) {
        const prev = slides[i - 1];
        const next = slides[i];
        const at = i - 1;
        const origin = IRIS_ORIGINS[i % IRIS_ORIGINS.length];

        // outgoing
        tl.to(q(prev, ".lab-proj-a-char"), { yPercent: -115, rotate: -8, stagger: 0.008, duration: 0.35, ease: "power2.in" }, at)
          .to(q(prev, ".lab-proj-a-chip, .lab-proj-a-fade"), { y: -30, autoAlpha: 0, stagger: 0.02, duration: 0.3 }, at)
          .to(q(prev, ".lab-proj-a-img"), { scale: 0.85, rotate: i % 2 ? 3 : -3, filter: "blur(6px) brightness(0.4)", duration: 1 }, at)
          // iris reveal
          .to(next, { clipPath: `circle(150% at ${origin})`, duration: 0.9, ease: "power2.inOut" }, at + 0.05)
          .to(q(next, ".lab-proj-a-img"), { scale: 1, rotate: 0, duration: 1, ease: "power2.out" }, at + 0.05)
          // incoming text
          .to(q(next, ".lab-proj-a-char"), { yPercent: 0, rotate: 0, stagger: 0.012, duration: 0.45, ease: "power3.out" }, at + 0.4)
          .to(q(next, ".lab-proj-a-fade"), { y: 0, autoAlpha: 1, stagger: 0.04, duration: 0.35, ease: "power3.out" }, at + 0.5)
          .to(q(next, ".lab-proj-a-chip"), { y: 0, autoAlpha: 1, stagger: 0.04, duration: 0.3, ease: "back.out(2)" }, at + 0.6);

        if (digits) tl.to(digits, { yPercent: (-100 * i) / slides.length, duration: 0.5, ease: "power3.inOut" }, at + 0.3);
      }

      if (bar) tl.fromTo(bar, { scaleX: 1 / slides.length }, { scaleX: 1, duration: Math.max(slides.length - 1, 0.001) }, 0);
    }, el);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      ref={root}
      id="projects-a"
      aria-label="Selected projects"
      className={`lab-proj-a relative bg-bg text-text ${reduced ? "lab-proj-a-static" : ""}`}
    >
      <style>{`
        .lab-proj-a-stage { position: relative; height: 100vh; height: 100svh; overflow: hidden; }
        .lab-proj-a-slide { position: absolute; inset: 0; overflow: hidden; background: #070709; will-change: clip-path; }
        .lab-proj-a-img { position: absolute; inset: -4%; background-size: cover; background-position: center; will-change: transform; }
        .lab-proj-a-shade { position: absolute; inset: 0; background:
            radial-gradient(120% 90% at 85% 40%, transparent 0%, rgba(7,7,9,.55) 55%, rgba(7,7,9,.95) 100%),
            linear-gradient(90deg, rgba(7,7,9,.96) 0%, rgba(7,7,9,.75) 38%, rgba(7,7,9,.15) 75%); }
        .lab-proj-a-grid { position: absolute; inset: 0; opacity: .08; pointer-events: none;
            background-image: linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px);
            background-size: 80px 80px; mask-image: linear-gradient(90deg, #000, transparent 70%); }
        .lab-proj-a-word { display: inline-block; white-space: nowrap; overflow: hidden; vertical-align: top; padding-bottom: .06em; margin-right: .22em; }
        .lab-proj-a-char { display: inline-block; transform-origin: 0% 100%; will-change: transform; }
        .lab-proj-a-desc strong { color: var(--lab-proj-a-accent); font-weight: 500; }
        .lab-proj-a-counter { height: 1em; overflow: hidden; display: inline-block; line-height: 1; }
        .lab-proj-a-digits { display: flex; flex-direction: column; will-change: transform; }
        .lab-proj-a-digits > span { height: 1em; display: block; }
        .lab-proj-a-outline { color: transparent; -webkit-text-stroke: 1px rgba(237,237,240,.28); }
        .lab-proj-a-bar-fill { transform-origin: 0 50%; }
        .lab-proj-a-static .lab-proj-a-stage { height: auto; overflow: visible; }
        .lab-proj-a-static .lab-proj-a-slide { position: relative; inset: auto; min-height: 100vh; clip-path: none !important; }
        .lab-proj-a-static .lab-proj-a-hud { display: none; }
        @media (max-width: 767px) {
          .lab-proj-a-shade { background: linear-gradient(0deg, rgba(7,7,9,.97) 0%, rgba(7,7,9,.85) 50%, rgba(7,7,9,.35) 100%); }
        }
      `}</style>

      <div className="lab-proj-a-stage">
        {PROJECTS.map((p, i) => {
          const accent = ACCENTS[i % ACCENTS.length];
          return (
            <article
              key={p.title}
              className="lab-proj-a-slide"
              style={{ ["--lab-proj-a-accent" as string]: accent } as CSSProperties}
              aria-label={`${pad(i + 1)} — ${p.title}`}
            >
              <div
                className="lab-proj-a-img"
                style={{
                  backgroundImage: p.image
                    ? `url(${p.image})`
                    : `radial-gradient(circle at 70% 40%, ${accent}33, transparent 60%)`,
                }}
                aria-hidden
              />
              <div className="lab-proj-a-shade" aria-hidden />
              <div className="lab-proj-a-grid" aria-hidden />

              <div className="relative z-10 flex h-full min-h-[100svh] flex-col justify-end px-[var(--pad)] pb-[14vh] pt-28 md:justify-center md:pb-0">
                <div className="max-w-[min(68rem,92vw)]">
                  <div className="lab-proj-a-fade mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] uppercase tracking-[0.25em] text-muted">
                    <span style={{ color: accent }}>● {p.role}</span>
                    {p.client && <span>{p.client}</span>}
                    <span>{p.year}</span>
                  </div>

                  <h3
                    className="font-display font-semibold leading-[0.92] tracking-[-0.035em] text-[clamp(2.6rem,8.4vw,8.5rem)]"
                    aria-label={p.title}
                  >
                    {p.title.split(" ").map((word, wi) => (
                      <span key={wi} className="lab-proj-a-word" aria-hidden>
                        {word.split("").map((ch, ci) => (
                          <span key={ci} className="lab-proj-a-char">
                            {ch}
                          </span>
                        ))}
                      </span>
                    ))}
                  </h3>

                  {p.tagline && (
                    <p className="lab-proj-a-fade mt-5 max-w-xl font-display text-[clamp(1.05rem,1.8vw,1.5rem)] text-text/90">
                      {p.tagline}
                    </p>
                  )}

                  <p
                    className="lab-proj-a-fade lab-proj-a-desc mt-4 hidden max-w-2xl text-[15px] leading-relaxed text-muted md:block"
                    dangerouslySetInnerHTML={{ __html: p.desc }}
                  />

                  <div className="lab-proj-a-fade mt-6 inline-flex items-center gap-3 border-l-2 pl-4 font-mono text-[12px] uppercase tracking-[0.18em]" style={{ borderColor: accent }}>
                    <span className="text-faint">Result</span>
                    <span className="text-text">{p.highlight}</span>
                  </div>

                  <ul className="mt-7 flex flex-wrap gap-2">
                    {p.stack.map((s) => (
                      <li
                        key={s}
                        className="lab-proj-a-chip rounded-full border border-line bg-white/[0.03] px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-text/85 backdrop-blur-sm"
                      >
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          );
        })}

        {/* HUD: giant rolling counter + progress */}
        <div className="lab-proj-a-hud pointer-events-none absolute inset-0 z-[50]" aria-hidden>
          <div className="absolute left-[var(--pad)] top-8 font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
            Selected work
          </div>
          <div className="absolute right-[var(--pad)] top-6 flex items-start font-display font-semibold leading-none tracking-[-0.05em] text-[clamp(4rem,14vw,13rem)]">
            <span className="lab-proj-a-counter">
              <span className="lab-proj-a-digits">
                {PROJECTS.map((_, i) => (
                  <span key={i}>{pad(i + 1)}</span>
                ))}
              </span>
            </span>
            <span className="lab-proj-a-outline ml-2 mt-[0.08em] text-[0.38em]">/{pad(total)}</span>
          </div>
          <div className="absolute bottom-8 left-[var(--pad)] right-[var(--pad)] flex items-center gap-4">
            <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-faint">Scroll</span>
            <div className="h-px flex-1 bg-line">
              <div className="lab-proj-a-bar-fill h-px w-full bg-accent" style={{ transform: `scaleX(${1 / Math.max(total, 1)})` }} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
