"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/* ------------------------------------------------------------------ copy --- */
/* Real copy from components/mythic/About.tsx. `k` marks a key phrase that gets
   an accent sweep + a margin annotation (index into the paragraph's notes). */

type Seg = { t: string; k?: number };
type Para = { tag: string; segs: Seg[]; notes: string[] };

const PARAS: Para[] = [
  {
    tag: "//: verified",
    segs: [
      { t: "Full-stack developer drawn to the" },
      { t: "hard, undocumented edges", k: 0 },
      {
        t: "of software. The work splits two ways: shipping clean product features people actually use, and building automation that runs at a scale the original system",
      },
      { t: "was never designed to expect.", k: 1 },
    ],
    notes: ["focus / the edges", "scale / beyond spec"],
  },
  {
    tag: "//: cross-ref 03",
    segs: [
      { t: "On record:" },
      { t: "founding engineer", k: 0 },
      { t: "who owned an entire logistics platform end to end, software engineer wiring" },
      { t: "LLM agents", k: 1 },
      { t: "into a production chatbot, freelancer" },
      { t: "reverse-engineering encrypted APIs", k: 2 },
      {
        t: "— bypassing industrial queue systems and holding hundreds of concurrent sessions steady without anything falling over.",
      },
    ],
    notes: ["role / logistics, end to end", "role / production chatbot", "role / freelance"],
  },
  {
    tag: "//: motive",
    segs: [
      { t: "The through-line: a stubborn curiosity about" },
      { t: "how things actually work", k: 0 },
      {
        t: "under the hood, and the patience to turn that understanding into something dependable. Currently scanning for a team that ships fast and isn't afraid of the messy problems.",
      },
    ],
    notes: ["motive / under the hood"],
  },
];

const STATS = [
  { value: "7+", label: "products shipped end-to-end" },
  { value: "4+", label: "platforms reverse-engineered" },
  { value: "1M+", label: "users out-queued in one drop" },
  { value: "3+", label: "years in production systems" },
];

const ACCENT = "#ccff3d";
const TEXT = "#ededf0";

/* ------------------------------------------------------------- styles --- */

const CSS = `
.lab-about-a-key {
  color: ${ACCENT};
  background-image: linear-gradient(${ACCENT}, ${ACCENT});
  background-repeat: no-repeat;
  background-position: 0 92%;
  background-size: 100% 0.09em;
  box-decoration-break: slice;
  -webkit-box-decoration-break: slice;
}
.lab-about-a-w { will-change: opacity; }
.lab-about-a-motion .lab-about-a-stage { position: relative; height: 100%; }
.lab-about-a-motion .lab-about-a-para {
  position: absolute; inset: 0; display: flex; align-items: center;
  visibility: hidden; opacity: 0;
}
.lab-about-a-note-tick { transform-origin: left center; }
.lab-about-a-fill { transform-origin: top center; }
`;

/* ------------------------------------------------------------- render --- */

function ParaText({ para }: { para: Para }) {
  return (
    <>
      {para.segs.map((seg, si) => {
        const words = seg.t.split(/\s+/).filter(Boolean);
        const inner = words.map((w, wi) => (
          <Fragment key={wi}>
            <span className="lab-about-a-w">{w}</span>
            {wi < words.length - 1 ? " " : null}
          </Fragment>
        ));
        return (
          <Fragment key={si}>
            {seg.k !== undefined ? (
              <span className="lab-about-a-key" data-ki={seg.k}>
                {inner}
              </span>
            ) : (
              inner
            )}
            {si < para.segs.length - 1 ? " " : null}
          </Fragment>
        );
      })}
    </>
  );
}

export default function AboutA() {
  const rootRef = useRef<HTMLElement | null>(null);
  // "static" is the SSR / no-JS / reduced-motion layout; "motion" enables the pinned scrub.
  const [mode, setMode] = useState<"static" | "motion">("static");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setMode(mq.matches ? "static" : "motion");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    if (mode !== "motion") return;
    const root = rootRef.current;
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const track = root.querySelector<HTMLElement>(".lab-about-a-track");
      const fill = root.querySelector<HTMLElement>(".lab-about-a-fill");
      const paras = gsap.utils.toArray<HTMLElement>(".lab-about-a-para", root);
      const ticks = gsap.utils.toArray<HTMLElement>(".lab-about-a-tick", root);
      const stats = gsap.utils.toArray<HTMLElement>(".lab-about-a-stat", root);
      const counter = root.querySelector<HTMLElement>(".lab-about-a-counter");
      if (!track || !fill) return;

      const STEP = 0.09; // timeline seconds between words
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: track,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.7,
          onUpdate: (self) => {
            if (!counter) return;
            const idx = Math.min(paras.length - 1, Math.floor(self.progress * paras.length * 0.999));
            counter.textContent = String(idx + 1).padStart(2, "0");
          },
        },
      });

      gsap.set(stats, { autoAlpha: 0, y: 24 });
      gsap.set(ticks, { backgroundColor: "rgba(255,255,255,0.14)", scaleX: 0.5, transformOrigin: "left center" });

      let t = 0;
      paras.forEach((p, i) => {
        const words = Array.from(p.querySelectorAll<HTMLElement>(".lab-about-a-w"));
        const keys = Array.from(p.querySelectorAll<HTMLElement>(".lab-about-a-key"));
        const tag = p.querySelector<HTMLElement>(".lab-about-a-tag");

        gsap.set(words, { opacity: 0.13 });
        keys.forEach((k) => {
          gsap.set(k, { backgroundSize: "0% 0.09em" });
          gsap.set(k.querySelectorAll(".lab-about-a-w"), { color: TEXT });
        });
        gsap.set(p.querySelectorAll(".lab-about-a-note"), { autoAlpha: 0, x: -18 });
        gsap.set(p.querySelectorAll(".lab-about-a-note-tick"), { scaleX: 0 });

        // enter
        if (i === 0) {
          gsap.set(p, { autoAlpha: 1, y: 0 });
        } else {
          tl.fromTo(p, { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" }, t);
          t += 0.45;
        }
        if (ticks[i]) tl.to(ticks[i], { backgroundColor: ACCENT, scaleX: 1, duration: 0.3, ease: "power2.out" }, t);
        if (tag) tl.fromTo(tag, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.3 }, t);

        // word-by-word light up
        words.forEach((w, wi) => {
          tl.to(w, { opacity: 1, duration: 0.28 }, t + wi * STEP);
        });

        // key phrase sweeps + margin annotations
        keys.forEach((k) => {
          const kw = Array.from(k.querySelectorAll<HTMLElement>(".lab-about-a-w"));
          const first = words.indexOf(kw[0]);
          const start = t + Math.max(0, first) * STEP;
          const len = kw.length * STEP + 0.25;
          tl.to(kw, { color: ACCENT, duration: 0.2, stagger: STEP }, start);
          tl.to(k, { backgroundSize: "100% 0.09em", duration: len, ease: "power1.inOut" }, start);
          const ki = k.dataset.ki;
          const note = p.querySelector<HTMLElement>(`.lab-about-a-note[data-ni="${ki}"]`);
          const tick = note?.querySelector<HTMLElement>(".lab-about-a-note-tick");
          if (note) {
            tl.to(note, { autoAlpha: 1, x: 0, duration: 0.3, ease: "back.out(2)" }, start + len * 0.6);
          }
          if (tick) tl.to(tick, { scaleX: 1, duration: 0.25, ease: "power2.out" }, start + len * 0.6);
        });

        t += words.length * STEP + 0.7; // read + hold

        // exit (last paragraph stays)
        if (i < paras.length - 1) {
          tl.to(p, { autoAlpha: 0, y: -70, duration: 0.55, ease: "power2.in" }, t);
          t += 0.4;
        }
      });

      // verified figures land after the final paragraph
      tl.to(stats, { autoAlpha: 1, y: 0, duration: 0.4, stagger: 0.1, ease: "power2.out" }, t);
      t += 0.4 + stats.length * 0.1 + 0.5;
      tl.to({}, { duration: Math.max(0, t - tl.duration()) });

      // progress rail spans the whole read
      tl.fromTo(fill, { scaleY: 0 }, { scaleY: 1, duration: tl.duration() }, 0);
    }, root);

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 60);
    return () => {
      window.clearTimeout(refresh);
      ctx.revert();
    };
  }, [mode]);

  const motion = mode === "motion";

  return (
    <section
      ref={rootRef}
      id="about-lab-a"
      data-section-name="01 / ABOUT"
      aria-label="About"
      className={`relative bg-bg text-text ${motion ? "lab-about-a-motion" : ""}`}
    >
      <style>{CSS}</style>

      <div className="lab-about-a-track relative" style={{ height: motion ? "460vh" : "auto" }}>
        <div
          className={`${motion ? "sticky top-0 h-screen overflow-hidden" : ""} pad-x flex flex-col py-[clamp(3rem,8vh,6rem)]`}
        >
          {/* header line */}
          <div className="flex items-baseline justify-between font-mono text-[.62rem] uppercase tracking-[.2em] text-faint">
            <span>
              <span className="text-accent">01</span> / about — background &amp; focus
            </span>
            <span aria-hidden="true">
              record <span className="lab-about-a-counter text-text">01</span> / {String(PARAS.length).padStart(2, "0")}
            </span>
          </div>

          <div className="relative mt-[clamp(1.5rem,4vh,3rem)] flex min-h-0 flex-1 gap-[clamp(1rem,3vw,3rem)]">
            {/* progress rail */}
            <div aria-hidden="true" className="relative hidden w-6 shrink-0 md:block">
              <div className="absolute bottom-0 left-[3px] top-0 w-px bg-line" />
              <div
                className="lab-about-a-fill absolute bottom-0 left-[3px] top-0 w-px bg-accent shadow-[0_0_10px_rgba(204,255,61,.6)]"
                style={{ transform: motion ? "scaleY(0)" : "scaleY(1)" }}
              />
              <div className="absolute inset-y-0 left-0 flex flex-col justify-between py-1">
                {PARAS.map((p, i) => (
                  <span key={p.tag} className="flex items-center gap-2">
                    <span className="lab-about-a-tick block h-px w-[7px] bg-accent" />
                    <span className="font-mono text-[.55rem] tracking-[.14em] text-faint">0{i + 1}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* stage */}
            <div className={`lab-about-a-stage min-w-0 flex-1 ${motion ? "" : "space-y-[clamp(3rem,8vh,6rem)]"}`}>
              {PARAS.map((p, i) => (
                <div key={p.tag} className="lab-about-a-para" data-pi={i}>
                  <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_14rem] lg:gap-10">
                    <div className="min-w-0">
                      <span className="lab-about-a-tag mb-5 block font-mono text-[.62rem] uppercase tracking-[.2em] text-faint">
                        {p.tag}
                      </span>
                      <p className="max-w-[24ch] font-display text-[clamp(1.55rem,3.5vw,3.8rem)] font-semibold leading-[1.13] tracking-[-.025em] text-text sm:max-w-[30ch]">
                        <ParaText para={p} />
                      </p>
                    </div>

                    {/* margin annotations */}
                    <ul className="flex flex-wrap gap-x-6 gap-y-3 self-center lg:flex-col lg:gap-5" aria-hidden="true">
                      {p.notes.map((n, ni) => (
                        <li
                          key={n}
                          data-ni={ni}
                          className="lab-about-a-note flex items-center gap-3 font-mono text-[.62rem] uppercase tracking-[.16em] text-muted"
                        >
                          <span className="lab-about-a-note-tick block h-px w-6 bg-accent" />
                          <span>
                            <span className="text-accent">[{String(ni + 1).padStart(2, "0")}]</span> {n}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* verified figures */}
          <div className="mt-[clamp(1.5rem,4vh,3rem)] grid grid-cols-2 gap-x-6 gap-y-5 md:grid-cols-4">
            {STATS.map((s) => (
              <div key={s.label} className="lab-about-a-stat border-t border-line pt-3">
                <div className="font-display text-[clamp(1.5rem,2.6vw,2.4rem)] font-bold leading-none tracking-[-.03em] text-accent">
                  {s.value}
                </div>
                <div className="mt-2 font-mono text-[.58rem] uppercase tracking-[.18em] text-faint">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
