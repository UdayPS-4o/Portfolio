"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/* ------------------------------------------------------------------ copy --- */
/* Real copy from components/mythic/About.tsx. Highlighted phrases become
   redactions that wipe away when their card reaches the top of the stack. */

function R({ children }: { children: ReactNode }) {
  return <span className="lab-about-b-redact">{children}</span>;
}

type FileCard = { code: string; title: string; note: string; body: ReactNode };

const FILES: FileCard[] = [
  {
    code: "FILE 01",
    title: "Profile",
    note: "//: verified",
    body: (
      <>
        Full-stack developer drawn to the <R>hard, undocumented edges</R> of software. The work splits two ways:
        shipping clean product features people actually use, and building automation that runs at a scale the
        original system <R>was never designed to expect</R>.
      </>
    ),
  },
  {
    code: "FILE 02",
    title: "Service record",
    note: "//: cross-ref 03",
    body: (
      <>
        On record: <R>founding engineer</R> who owned an entire logistics platform end to end, software engineer
        wiring <R>LLM agents</R> into a production chatbot, freelancer <R>reverse-engineering encrypted APIs</R> —
        bypassing industrial queue systems and holding hundreds of concurrent sessions steady without anything
        falling over.
      </>
    ),
  },
  {
    code: "FILE 03",
    title: "Motive",
    note: "//: motive",
    body: (
      <>
        The through-line: a stubborn curiosity about <R>how things actually work</R> under the hood, and the
        patience to turn that understanding into something dependable. Currently scanning for a team that ships fast
        and isn&apos;t afraid of the messy problems.
      </>
    ),
  },
];

const STATS = [
  { value: 7, suffix: "+", label: "products shipped end-to-end" },
  { value: 4, suffix: "+", label: "platforms reverse-engineered" },
  { value: 1, suffix: "M+", label: "users out-queued in one drop" },
  { value: 3, suffix: "+", label: "years in production systems" },
];

const N = FILES.length;
const ACCENT = "#ccff3d";

/* ------------------------------------------------------------- component --- */

export default function AboutB() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const statsRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const goToRef = useRef<(i: number) => void>(() => {});
  const activeRef = useRef(0);

  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const tilt = tiltRef.current;
    const stats = statsRef.current;
    if (!section || !stage || !tilt || !stats) return;

    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isReduced) {
      setReduced(true);
      goToRef.current = (i: number) => {
        activeRef.current = i;
        setActive(i);
      };
      return () => {
        goToRef.current = () => {};
      };
    }

    gsap.registerPlugin(ScrollTrigger);

    const cards = cardRefs.current.filter((c): c is HTMLDivElement => c !== null);
    const tls: Array<gsap.core.Timeline | null> = cards.map(() => null);
    let lastScrollIdx = 0;

    const ctx = gsap.context(() => {
      const stackPos = (k: number) => ({
        xPercent: 0,
        yPercent: 0,
        y: k * 20,
        z: -k * 80,
        rotationZ: k === 0 ? 0 : k % 2 ? -2.6 * k : 2.2 * k,
        rotationY: 0,
        scale: 1 - k * 0.045,
        opacity: k === 0 ? 1 : Math.max(0.35, 1 - k * 0.22),
      });

      const redactsOf = (card: HTMLElement) =>
        Array.from(card.querySelectorAll<HTMLElement>(".lab-about-b-redact"));
      const stampOf = (card: HTMLElement) => card.querySelector<HTMLElement>(".lab-about-b-stamp");
      const faceOf = (card: HTMLElement) => card.querySelector<HTMLElement>(".lab-about-b-face");

      const conceal = (card: HTMLElement) => {
        const r = redactsOf(card);
        const s = stampOf(card);
        gsap.killTweensOf(r);
        gsap.set(r, { backgroundSize: "100% 100%", color: "rgba(0,0,0,0)" });
        if (s) {
          gsap.killTweensOf(s);
          gsap.set(s, { opacity: 0, scale: 2.6, rotation: -4 });
        }
      };

      const reveal = (card: HTMLElement, delay: number) => {
        const r = redactsOf(card);
        const s = stampOf(card);
        const face = faceOf(card);
        gsap.to(r, {
          backgroundSize: "0% 100%",
          color: ACCENT,
          duration: 0.6,
          ease: "power2.inOut",
          stagger: 0.2,
          delay,
        });
        const stampAt = delay + r.length * 0.2 + 0.45;
        if (s) {
          gsap.fromTo(
            s,
            { opacity: 0, scale: 2.6, rotation: -4 },
            { opacity: 1, scale: 1, rotation: -12, duration: 0.32, ease: "power4.in", delay: stampAt }
          );
        }
        if (face) {
          gsap.fromTo(
            face,
            { y: 0 },
            { y: 4, duration: 0.07, yoyo: true, repeat: 1, ease: "power1.out", delay: stampAt + 0.32 }
          );
        }
      };

      const goTo = (next: number, instant = false) => {
        const prev = activeRef.current;
        if (next === prev && !instant) return;
        activeRef.current = next;
        setActive(next);

        cards.forEach((card, i) => {
          const k = (i - next + N) % N;
          const pk = (i - prev + N) % N;
          const pos = stackPos(k);
          tls[i]?.kill();

          if (instant) {
            gsap.set(card, { ...pos, zIndex: N - k });
            conceal(card);
            if (k === 0) reveal(card, 0.5);
            return;
          }

          const tl = gsap.timeline();
          if (pk === 0 && k === N - 1) {
            // deal the top card off to the right, then tuck it at the back
            tl.to(card, {
              xPercent: 118,
              yPercent: -10,
              rotationZ: 16,
              rotationY: -32,
              duration: 0.42,
              ease: "power3.in",
            })
              .set(card, { zIndex: N - k })
              .to(card, { ...pos, duration: 0.6, ease: "power3.out" });
          } else if (pk === N - 1 && k === 0) {
            // pull the back card out and slap it on top
            tl.to(card, {
              xPercent: -118,
              yPercent: -6,
              rotationZ: -14,
              rotationY: 30,
              duration: 0.38,
              ease: "power3.in",
            })
              .set(card, { zIndex: N - k })
              .to(card, { ...pos, duration: 0.6, ease: "power3.out" });
          } else {
            tl.set(card, { zIndex: N - k }, 0.3).to(card, { ...pos, duration: 0.65, ease: "power3.out" }, 0.12);
          }
          tls[i] = tl;

          if (k === 0) {
            conceal(card);
            reveal(card, 0.75);
          } else {
            conceal(card);
          }
        });
      };

      goToRef.current = (i: number) => goTo(((i % N) + N) % N);
      goTo(0, true);

      /* scroll drives the deal on wide screens (sticky track) */
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px)", () => {
        const track = trackRef.current;
        if (!track) return;
        ScrollTrigger.create({
          trigger: track,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => {
            const idx = Math.min(N - 1, Math.floor(self.progress * N));
            if (idx !== lastScrollIdx) {
              lastScrollIdx = idx;
              goTo(idx);
            }
          },
        });
      });

      /* stat counters */
      const counters = Array.from(stats.querySelectorAll<HTMLElement>("[data-lab-about-b-count]"));
      const meters = Array.from(stats.querySelectorAll<HTMLElement>(".lab-about-b-meter-fill"));
      counters.forEach((el) => (el.textContent = "0"));
      gsap.set(meters, { scaleX: 0 });
      ScrollTrigger.create({
        trigger: stats,
        start: "top 88%",
        once: true,
        onEnter: () => {
          counters.forEach((el, i) => {
            const target = Number(el.dataset.labAboutBCount ?? "0");
            const o = { v: 0 };
            gsap.to(o, {
              v: target,
              duration: 1.4,
              delay: i * 0.12,
              ease: "power3.out",
              onUpdate: () => {
                el.textContent = String(Math.round(o.v));
              },
            });
          });
          gsap.to(meters, { scaleX: 1, duration: 1.4, ease: "power3.out", stagger: 0.12 });
        },
      });

      /* header scramble-in */
      gsap.from(section.querySelectorAll(".lab-about-b-hline"), {
        yPercent: 110,
        duration: 0.9,
        ease: "power4.out",
        stagger: 0.08,
        scrollTrigger: { trigger: section, start: "top 80%", once: true },
      });
    }, section);

    /* cursor-following perspective tilt + glare */
    const rx = gsap.quickTo(tilt, "rotationX", { duration: 0.6, ease: "power3.out" });
    const ry = gsap.quickTo(tilt, "rotationY", { duration: 0.6, ease: "power3.out" });
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      rx(-(py - 0.5) * 14);
      ry((px - 0.5) * 18);
      tilt.style.setProperty("--lab-about-b-gx", `${(px * 100).toFixed(1)}%`);
      tilt.style.setProperty("--lab-about-b-gy", `${(py * 100).toFixed(1)}%`);
    };
    const onLeave = () => {
      rx(0);
      ry(0);
    };
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);

    return () => {
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
      tls.forEach((t) => t?.kill());
      ctx.revert();
      gsap.killTweensOf(tilt);
      goToRef.current = () => {};
    };
  }, []);

  const go = (i: number) => goToRef.current(((i % N) + N) % N);

  return (
    <section
      ref={sectionRef}
      data-section-name="01 / ABOUT"
      className={`lab-about-b relative ${reduced ? "lab-about-b-reduced" : ""}`}
    >
      <style>{CSS}</style>

      <div ref={trackRef} className="lab-about-b-track">
        <div className="lab-about-b-sticky pad-x">
          {/* ---------------- header ---------------- */}
          <header className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="overflow-hidden font-mono text-[.62rem] uppercase tracking-[.22em] text-faint">
                <span className="lab-about-b-hline inline-block">01 / About — dossier // clearance: public</span>
              </div>
              <h2 className="mt-3 overflow-hidden font-display text-[clamp(2.2rem,6vw,5rem)] font-bold leading-[.95] tracking-[-.04em] text-text">
                <span className="lab-about-b-hline inline-block">
                  Subject file<span className="text-accent">.</span>
                </span>
              </h2>
            </div>
            <div className="hidden font-mono text-[.62rem] uppercase tracking-[.18em] text-faint md:block">
              <span className="text-muted">{FILES[active].code}</span> / {String(N).padStart(2, "0")} —{" "}
              {reduced ? "tap to browse" : "scroll or click the stack to deal"}
            </div>
          </header>

          <div className="mt-[clamp(1.5rem,4vh,3rem)] grid grid-cols-1 gap-[clamp(2rem,5vw,5rem)] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            {/* ---------------- card stack ---------------- */}
            <div
              ref={stageRef}
              className="lab-about-b-stage"
              role="button"
              tabIndex={0}
              aria-label={`Dossier stack, showing ${FILES[active].code} ${FILES[active].title}. Activate to deal the next card.`}
              onClick={() => go(activeRef.current + 1)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
                  e.preventDefault();
                  go(activeRef.current + 1);
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  go(activeRef.current - 1);
                }
              }}
            >
              <div ref={tiltRef} className="lab-about-b-tilt">
                {FILES.map((f, i) => (
                  <div
                    key={f.code}
                    ref={(el) => {
                      cardRefs.current[i] = el;
                    }}
                    className={`lab-about-b-card ${reduced && i !== active ? "lab-about-b-card-hidden" : ""}`}
                    aria-hidden={!reduced && i !== active}
                  >
                    <div className="lab-about-b-face">
                      <div className="lab-about-b-glare" aria-hidden="true" />
                      <div className="flex items-start justify-between gap-4 border-b border-dashed border-line pb-3 font-mono text-[.6rem] uppercase tracking-[.2em]">
                        <div>
                          <div className="text-accent">{f.code}</div>
                          <div className="mt-1 text-faint">{f.note}</div>
                        </div>
                        <div className="text-right text-faint">
                          <div>subject: UdayPS</div>
                          <div className="mt-1">22.7196&deg;N 75.8577&deg;E</div>
                        </div>
                      </div>
                      <h3 className="mt-4 font-display text-[clamp(1.3rem,2.2vw,1.9rem)] font-bold tracking-[-.02em] text-text">
                        {f.title}
                      </h3>
                      <p className="mt-3 text-[clamp(.98rem,1.25vw,1.14rem)] leading-[1.7] text-text/85">{f.body}</p>
                      <div className="lab-about-b-stamp" aria-label="Verified">
                        <span>Verified</span>
                        <small>{f.code}</small>
                      </div>
                      <div className="lab-about-b-holes" aria-hidden="true">
                        <i />
                        <i />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ---------------- side panel ---------------- */}
            <aside className="flex flex-col justify-between gap-10">
              <div>
                <div className="font-mono text-[.6rem] uppercase tracking-[.2em] text-faint">index</div>
                <ol className="mt-3 border-t border-line">
                  {FILES.map((f, i) => (
                    <li key={f.code}>
                      <button
                        type="button"
                        onClick={() => go(i)}
                        className={`lab-about-b-idx flex w-full items-baseline gap-4 border-b border-line py-3 text-left ${
                          i === active ? "lab-about-b-idx-on" : ""
                        }`}
                        aria-current={i === active}
                      >
                        <span className="font-mono text-[.62rem] tracking-[.18em] text-faint">{f.code}</span>
                        <span className="font-display text-[1.05rem] font-semibold tracking-[-.01em]">{f.title}</span>
                        <span className="ml-auto font-mono text-[.6rem] uppercase tracking-[.18em]">
                          {i === active ? "open" : "sealed"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 flex items-center gap-4 font-mono text-[.6rem] uppercase tracking-[.18em] text-faint">
                  <span>status</span>
                  <span className="text-accent">
                    Operational
                    <span
                      aria-hidden="true"
                      className="ml-2 inline-block h-[6px] w-[6px] animate-blink rounded-full bg-accent align-middle"
                    />
                  </span>
                </div>
              </div>

              <div ref={statsRef} className="grid grid-cols-2 gap-x-6 gap-y-7">
                {STATS.map((s) => (
                  <div key={s.label}>
                    <div className="font-display text-[clamp(2rem,3.4vw,3.1rem)] font-bold leading-none tracking-[-.03em] text-text">
                      <span data-lab-about-b-count={s.value}>{s.value}</span>
                      <span className="text-accent">{s.suffix}</span>
                    </div>
                    <div className="lab-about-b-meter mt-3" aria-hidden="true">
                      <div className="lab-about-b-meter-fill" />
                    </div>
                    <div className="mt-2.5 font-mono text-[.6rem] uppercase tracking-[.18em] text-faint">{s.label}</div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------- css --- */

const CSS = `
.lab-about-b-track { position: relative; }
.lab-about-b-sticky { padding-top: clamp(3rem, 8vh, 6rem); padding-bottom: clamp(3rem, 8vh, 6rem); }
@media (min-width: 768px) {
  .lab-about-b:not(.lab-about-b-reduced) .lab-about-b-track { height: 300vh; }
  .lab-about-b:not(.lab-about-b-reduced) .lab-about-b-sticky {
    position: sticky; top: 0; min-height: 100vh;
    display: flex; flex-direction: column; justify-content: center;
    padding-top: 2rem; padding-bottom: 2rem;
  }
}

.lab-about-b-stage {
  position: relative; height: 560px; perspective: 1400px; cursor: pointer; outline: none;
  -webkit-tap-highlight-color: transparent;
}
@media (min-width: 640px) { .lab-about-b-stage { height: 480px; } }
@media (min-width: 1024px) { .lab-about-b-stage { height: min(62vh, 520px); min-height: 440px; } }
.lab-about-b-stage:focus-visible .lab-about-b-face { box-shadow: 0 0 0 1px #ccff3d, 0 30px 60px -20px rgba(0,0,0,.8); }

.lab-about-b-tilt {
  position: absolute; inset: 0; transform-style: preserve-3d;
  --lab-about-b-gx: 50%; --lab-about-b-gy: 0%;
}
.lab-about-b-card {
  position: absolute; inset: 0 0 40px 0; transform-style: preserve-3d; will-change: transform;
  transform-origin: 50% 100%;
}
.lab-about-b-card:nth-child(1) { z-index: 3; }
.lab-about-b-card:nth-child(2) { z-index: 2; transform: translate3d(0, 20px, -80px) scale(.955) rotate(-2.6deg); opacity: .78; }
.lab-about-b-card:nth-child(3) { z-index: 1; transform: translate3d(0, 40px, -160px) scale(.91) rotate(4.4deg); opacity: .56; }

.lab-about-b-face {
  position: relative; height: 100%; overflow: hidden;
  padding: clamp(1.1rem, 2.4vw, 2rem) clamp(1.1rem, 2.4vw, 2rem) clamp(1.1rem, 2.4vw, 2rem) clamp(2rem, 3.6vw, 3rem);
  border: 1px solid rgba(255,255,255,.12);
  background:
    repeating-linear-gradient(180deg, transparent 0 31px, rgba(255,255,255,.028) 31px 32px),
    linear-gradient(155deg, rgba(30,30,38,.96), rgba(14,14,18,.98) 60%, rgba(19,19,24,.98));
  box-shadow: 0 30px 60px -20px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.06);
  clip-path: polygon(0 0, calc(100% - 22px) 0, 100% 22px, 100% 100%, 0 100%);
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
}
.lab-about-b-face::after {
  content: ""; position: absolute; top: 0; right: 0; width: 22px; height: 22px;
  background: linear-gradient(225deg, transparent 50%, rgba(204,255,61,.35) 50%);
}
.lab-about-b-glare {
  position: absolute; inset: 0; pointer-events: none; mix-blend-mode: screen;
  background: radial-gradient(420px circle at var(--lab-about-b-gx) var(--lab-about-b-gy), rgba(204,255,61,.10), transparent 60%);
}
.lab-about-b-holes { position: absolute; left: clamp(.7rem, 1.4vw, 1.1rem); top: 0; bottom: 0; display: flex; flex-direction: column; justify-content: space-around; }
.lab-about-b-holes i { display: block; width: 9px; height: 9px; border-radius: 50%; background: #070709; box-shadow: inset 0 1px 2px rgba(0,0,0,.9), 0 0 0 1px rgba(255,255,255,.08); }

.lab-about-b-redact {
  color: rgba(0,0,0,0);
  background-image: linear-gradient(#ededf0, #ededf0);
  background-repeat: no-repeat; background-position: 100% 50%; background-size: 100% 100%;
  -webkit-box-decoration-break: clone; box-decoration-break: clone;
  padding: 0 .12em;
}

.lab-about-b-stamp {
  position: absolute; right: clamp(1rem, 3vw, 2.2rem); bottom: clamp(1rem, 3vw, 2rem);
  display: flex; flex-direction: column; align-items: center; gap: 2px;
  padding: .45rem .9rem .35rem; border: 3px double #ccff3d; border-radius: 4px;
  color: #ccff3d; font-family: var(--font-mono), ui-monospace, monospace; text-transform: uppercase;
  transform: rotate(-12deg); opacity: 0; pointer-events: none; mix-blend-mode: screen;
  -webkit-mask-image: repeating-linear-gradient(115deg, #000 0 7px, rgba(0,0,0,.72) 7px 9px);
          mask-image: repeating-linear-gradient(115deg, #000 0 7px, rgba(0,0,0,.72) 7px 9px);
}
.lab-about-b-stamp span { font-size: clamp(1.1rem, 2vw, 1.5rem); font-weight: 700; letter-spacing: .22em; line-height: 1; }
.lab-about-b-stamp small { font-size: .5rem; letter-spacing: .3em; opacity: .8; }

.lab-about-b-idx { color: #8a8a93; transition: color .3s cubic-bezier(.22,1,.36,1), padding .3s cubic-bezier(.22,1,.36,1); }
.lab-about-b-idx:hover { color: #ededf0; padding-left: .4rem; }
.lab-about-b-idx-on { color: #ededf0; padding-left: .4rem; }
.lab-about-b-idx-on span:last-child { color: #ccff3d; }

.lab-about-b-meter { height: 2px; background: rgba(255,255,255,.08); overflow: hidden; }
.lab-about-b-meter-fill { height: 100%; width: 100%; background: #ccff3d; transform-origin: 0 50%; }

/* ---- reduced motion: static, readable, everything revealed ---- */
.lab-about-b-reduced .lab-about-b-stage { height: auto; perspective: none; }
.lab-about-b-reduced .lab-about-b-tilt { position: relative; }
.lab-about-b-reduced .lab-about-b-card { position: relative; inset: auto; transform: none !important; opacity: 1 !important; }
.lab-about-b-reduced .lab-about-b-card-hidden { display: none; }
.lab-about-b-reduced .lab-about-b-face { height: auto; padding-bottom: 5.5rem; }
.lab-about-b-reduced .lab-about-b-redact { background-size: 0 0; color: #ccff3d; }
.lab-about-b-reduced .lab-about-b-stamp { opacity: 1; }
`;
