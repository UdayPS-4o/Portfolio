"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type Chip = { value: number; prefix?: string; suffix?: string; label: string };

type Role = {
  hex: string;
  company: string;
  role: string;
  dates: string;
  place: string;
  body: string;
  points: string[];
  chips: Chip[];
  tags: string[];
  tone: string;
};

// Real content from components/mythic/Experience.tsx. Chip figures are derived
// from that content (tenure from dates, platforms/dashboards named in the copy).
const ROLES: Role[] = [
  {
    hex: "0x00",
    company: "Delivo",
    role: "Founding Engineer",
    dates: "Jan 2023 — Feb 2025",
    place: "Mumbai, India",
    body: "Founding engineer behind Delivo's logistics platform for international shipping — owned the stack end to end and turned messy, regulation-heavy operations into software a team could run their whole day on.",
    points: [
      "Designed the platform architecture and core operational workflows from zero.",
      "Built the client and warehouse dashboards that ran daily shipping operations.",
      "Integrated third-party systems and kept everything compliant with international shipping regulations.",
    ],
    chips: [
      { value: 25, suffix: " mo", label: "tenure" },
      { value: 1, prefix: "0→", label: "platform built" },
      { value: 2, label: "ops dashboards" },
    ],
    tags: ["Architecture", "Dashboards", "Integrations", "Logistics"],
    tone: "#ccff3d",
  },
  {
    hex: "0x01",
    company: "Tradyon",
    role: "Software Engineer",
    dates: "May 2025 — Jul 2025",
    place: "Bengaluru, India",
    body: "Shipped end-to-end features for Tradyon's cross-platform AI chatbot — a Next.js web app and a React Native mobile app — improving its UX and reliability on both with a fast iteration cycle.",
    points: [
      "Built agentic workflows in Dify that orchestrated LLM calls against BigQuery-backed global trade data.",
      "Enabled rich responses with text, charts and graphs by wiring workflows into the app's data layer.",
      "Shipped production features and fixes across web and mobile without sacrificing code quality.",
    ],
    chips: [
      { value: 3, suffix: " mo", label: "tenure" },
      { value: 2, label: "platforms · web + mobile" },
      { value: 3, label: "response types" },
    ],
    tags: ["Next.js", "React Native", "Dify", "BigQuery", "LLM"],
    tone: "#7c5cff",
  },
];

const HOLD = 0.4; // timeline time spent resting on the last card

function fmt(c: Chip, v: number) {
  return `${c.prefix ?? ""}${Math.round(v)}${c.suffix ?? ""}`;
}

export default function ExperienceB() {
  const rootRef = useRef<HTMLElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const root = rootRef.current;
    const pin = pinRef.current;
    if (!root || !pin) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) {
      // Static fallback: cards in normal flow, all chips at final values.
      setPinned(false);
      setActive(0);
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    setPinned(true);

    let ctx: gsap.Context | null = null;
    // Wait one frame so the pinned layout class is applied before measuring.
    const raf = requestAnimationFrame(() => {
      ctx = gsap.context((self) => {
        const cards = gsap.utils.toArray<HTMLElement>(".lab-exp-b-card", pin);
        const shades = gsap.utils.toArray<HTMLElement>(".lab-exp-b-shade", pin);
        const n = cards.length;
        if (!n) return;

        const countUp = (idx: number) => {
          const card = cards[idx];
          if (!card) return;
          card.querySelectorAll<HTMLElement>("[data-lab-exp-b-count]").forEach((el, k) => {
            const ci = Number(el.dataset.labExpBCount);
            const chip = ROLES[idx]?.chips[ci];
            if (!chip) return;
            const o = { v: 0 };
            gsap.killTweensOf(el);
            gsap.to(o, {
              v: chip.value,
              duration: 0.9,
              delay: 0.12 + k * 0.08,
              ease: "power3.out",
              onUpdate: () => {
                el.textContent = fmt(chip, o.v);
              },
            });
            gsap.fromTo(
              el.parentElement,
              { y: 8, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.5, delay: k * 0.08, ease: "power3.out", overwrite: true }
            );
          });
        };
        const countUpCtx = (idx: number) => self.add(() => countUp(idx));

        gsap.set(cards, { transformOrigin: "50% 0%", force3D: true });
        gsap.set(cards.slice(1), { yPercent: 118, rotationX: -14, scale: 1 });
        gsap.set(shades, { opacity: 0 });

        let last = -1;
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: pin,
            start: "top top",
            end: () => "+=" + Math.max(1, n - 1) * window.innerHeight * 1.05 + window.innerHeight * 0.35,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (st) => {
              const t = st.progress * (n - 1 + HOLD);
              const idx = Math.max(0, Math.min(n - 1, Math.floor(t + 0.45)));
              if (barRef.current) {
                gsap.set(barRef.current, { scaleY: Math.min(1, t / Math.max(1, n - 1)) });
              }
              if (idx !== last) {
                last = idx;
                setActive(idx);
                countUpCtx(idx);
              }
            },
          },
        });

        for (let i = 1; i < n; i++) {
          const at = i - 1;
          tl.to(cards[i], { yPercent: 0, rotationX: 0, duration: 1, ease: "power2.out" }, at);
          for (let j = 0; j < i; j++) {
            const depth = i - j;
            tl.to(
              cards[j],
              {
                scale: 1 - 0.075 * depth,
                yPercent: -5.5 * depth,
                rotationX: 9 + 3 * depth,
                duration: 1,
              },
              at
            );
            tl.to(shades[j], { opacity: Math.min(0.78, 0.48 * depth), duration: 1 }, at);
          }
        }
        tl.to({}, { duration: HOLD });

        countUpCtx(0);
        last = 0;
      }, root);
    });

    return () => {
      cancelAnimationFrame(raf);
      ctx?.revert();
    };
  }, []);

  return (
    <section
      ref={rootRef}
      data-section-name="03 / EXPERIENCE"
      className={`lab-exp-b relative ${pinned ? "lab-exp-b-is-pinned" : "lab-exp-b-is-static"}`}
    >
      <header className="pad-x pt-[clamp(4rem,12vh,9rem)] pb-[clamp(1.5rem,5vh,3rem)]">
        <div className="flex items-center gap-3 font-mono text-[.68rem] uppercase tracking-[.2em] text-muted">
          <span className="text-accent">03</span>
          <span className="h-px w-10 bg-line" />
          <span>Experience · stack trace</span>
        </div>
        <h2 className="mt-5 max-w-[16ch] font-display text-[clamp(2.2rem,6vw,5rem)] font-bold leading-[.95] tracking-[-.035em] text-text">
          Where I&rsquo;ve shipped<span className="text-accent">.</span>
        </h2>
        <p className="mt-4 max-w-[46ch] text-[clamp(.9rem,1.2vw,1.02rem)] leading-relaxed text-muted">
          Each role lands on top of the last — the earlier work doesn&rsquo;t disappear, it becomes the floor.
        </p>
      </header>

      <div ref={pinRef} className="lab-exp-b-pin pad-x">
        <div className="lab-exp-b-grid">
          {/* Side index */}
          <nav aria-label="Roles" className="lab-exp-b-index">
            <div className="lab-exp-b-rail" aria-hidden="true">
              <span ref={barRef} className="lab-exp-b-rail-fill" />
            </div>
            <ol className="flex flex-col gap-5">
              {ROLES.map((r, i) => (
                <li
                  key={r.company}
                  className={`lab-exp-b-idx ${i === active ? "is-active" : ""} ${i < active ? "is-past" : ""}`}
                  style={{ ["--lab-exp-b-tone" as string]: r.tone } as CSSProperties}
                >
                  <span className="lab-exp-b-idx-dot" aria-hidden="true" />
                  <span className="font-mono text-[.6rem] tracking-[.18em] text-faint">{r.hex}</span>
                  <span className="lab-exp-b-idx-name font-display text-[1.05rem] font-semibold tracking-[-.01em]">
                    {r.company}
                  </span>
                  <span className="font-mono text-[.6rem] uppercase tracking-[.14em] text-faint">
                    {r.dates.split(" — ").map((d) => d.slice(-4)).join("–")}
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-8 hidden font-mono text-[.6rem] uppercase tracking-[.2em] text-faint md:block">
              {String(active + 1).padStart(2, "0")} / {String(ROLES.length).padStart(2, "0")} · scroll
            </div>
          </nav>

          {/* Card stack */}
          <div className="lab-exp-b-stage">
            {ROLES.map((r, i) => (
              <article
                key={r.company}
                className={`lab-exp-b-card ${i === active ? "is-active" : ""}`}
                style={{ zIndex: i + 1, ["--lab-exp-b-tone" as string]: r.tone } as CSSProperties}
                aria-label={`${r.role} at ${r.company}`}
              >
                <div className="lab-exp-b-glow" aria-hidden="true" />
                <div className="lab-exp-b-scan" aria-hidden="true" />

                <div className="relative flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="lab-exp-b-badge font-mono text-[.62rem] tracking-[.18em]">{r.hex}</span>
                    <span className="font-mono text-[.64rem] uppercase tracking-[.18em] text-muted">{r.place}</span>
                  </div>
                  <span className="rounded-sm border border-line px-2.5 py-1 font-mono text-[.64rem] tracking-[.14em] text-muted">
                    {r.dates}
                  </span>
                </div>

                <div className="relative mt-[clamp(1rem,3vh,2rem)] grid gap-[clamp(1rem,3vw,3rem)] md:grid-cols-[1.15fr_1fr]">
                  <div>
                    <h3 className="font-display text-[clamp(2rem,5.4vw,4.6rem)] font-bold leading-[.92] tracking-[-.04em] text-text">
                      {r.company}
                    </h3>
                    <p className="lab-exp-b-role mt-2 font-display text-[clamp(1rem,1.8vw,1.45rem)] font-medium tracking-[-.01em]">
                      {r.role}
                    </p>
                    <p className="lab-exp-b-body mt-4 max-w-[52ch] text-[clamp(.85rem,1.1vw,.98rem)] leading-relaxed text-muted">
                      {r.body}
                    </p>

                    <ul className="mt-5 flex flex-wrap gap-2">
                      {r.chips.map((c, ci) => (
                        <li key={c.label} className="lab-exp-b-chip">
                          <span className="lab-exp-b-chip-val" data-lab-exp-b-count={ci}>
                            {fmt(c, c.value)}
                          </span>
                          <span className="lab-exp-b-chip-lbl">{c.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex flex-col justify-between gap-5">
                    <ul className="flex flex-col gap-3">
                      {r.points.map((p, pi) => (
                        <li
                          key={p}
                          className="lab-exp-b-point flex items-start gap-3 text-[clamp(.84rem,1.08vw,.96rem)] leading-relaxed text-muted"
                          style={{ transitionDelay: `${0.12 + pi * 0.07}s` }}
                        >
                          <span aria-hidden="true" className="lab-exp-b-point-n font-mono text-[.62rem] tracking-[.1em]">
                            {String(pi + 1).padStart(2, "0")}
                          </span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                    <ul className="flex flex-wrap gap-1.5">
                      {r.tags.map((t) => (
                        <li
                          key={t}
                          className="rounded-full border border-line px-3 py-1 font-mono text-[.62rem] tracking-[.08em] text-muted"
                        >
                          {t}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="lab-exp-b-shade" aria-hidden="true" />
              </article>
            ))}
          </div>
        </div>
      </div>

      <div className="h-[clamp(3rem,10vh,7rem)]" aria-hidden="true" />

      <style>{`
        .lab-exp-b { --lab-exp-b-ease: cubic-bezier(.22,1,.36,1); }
        .lab-exp-b-grid { display: grid; gap: 1.5rem; }
        @media (min-width: 768px) { .lab-exp-b-grid { grid-template-columns: 180px 1fr; gap: clamp(2rem, 4vw, 4rem); } }

        /* Index */
        .lab-exp-b-index { position: relative; padding-left: 1.25rem; }
        .lab-exp-b-index ol { list-style: none; margin: 0; padding: 0; }
        .lab-exp-b-rail { position: absolute; left: 3px; top: .35rem; bottom: .35rem; width: 1px; background: rgba(255,255,255,.1); }
        .lab-exp-b-rail-fill { position: absolute; inset: 0; background: var(--accent, #ccff3d); transform-origin: 50% 0; transform: scaleY(0); box-shadow: 0 0 10px rgba(204,255,61,.4); }
        .lab-exp-b-is-static .lab-exp-b-rail-fill { transform: scaleY(1); }
        .lab-exp-b-idx { position: relative; display: grid; gap: .15rem; opacity: .45; transition: opacity .45s var(--lab-exp-b-ease), transform .45s var(--lab-exp-b-ease); }
        .lab-exp-b-idx.is-active { opacity: 1; transform: translateX(4px); }
        .lab-exp-b-idx.is-past { opacity: .65; }
        .lab-exp-b-is-static .lab-exp-b-idx { opacity: 1; transform: none; }
        .lab-exp-b-idx-dot { position: absolute; left: calc(-1.25rem - 1px); top: .2rem; width: 9px; height: 9px; transform: rotate(45deg); background: #17171c; border: 1px solid rgba(255,255,255,.25); transition: all .4s var(--lab-exp-b-ease); }
        .lab-exp-b-idx.is-active .lab-exp-b-idx-dot, .lab-exp-b-idx.is-past .lab-exp-b-idx-dot { background: var(--lab-exp-b-tone); border-color: var(--lab-exp-b-tone); box-shadow: 0 0 14px var(--lab-exp-b-tone); }
        .lab-exp-b-idx-name { color: #ededf0; }
        @media (max-width: 767px) {
          .lab-exp-b-is-pinned .lab-exp-b-index { padding-left: 0; }
          .lab-exp-b-is-pinned .lab-exp-b-index ol { flex-direction: row; gap: 1.25rem; }
          .lab-exp-b-is-pinned .lab-exp-b-rail, .lab-exp-b-is-pinned .lab-exp-b-idx-dot { display: none; }
          .lab-exp-b-is-pinned .lab-exp-b-idx.is-active .lab-exp-b-idx-name { color: var(--lab-exp-b-tone); }
          .lab-exp-b-is-pinned .lab-exp-b-idx.is-active { transform: none; }
        }

        /* Stage + cards */
        .lab-exp-b-stage { position: relative; display: grid; gap: 1.5rem; }
        .lab-exp-b-card {
          position: relative; overflow: hidden;
          border: 1px solid rgba(255,255,255,.1); border-radius: 18px;
          background: linear-gradient(160deg, #15151b 0%, #0e0e12 60%, #0b0b0e 100%);
          padding: clamp(1.25rem, 3vw, 2.75rem);
          box-shadow: 0 40px 80px -30px rgba(0,0,0,.85), inset 0 1px 0 rgba(255,255,255,.05);
          backface-visibility: hidden;
        }
        .lab-exp-b-card::before {
          content: ""; position: absolute; left: 0; right: 0; top: 0; height: 2px;
          background: linear-gradient(90deg, transparent, var(--lab-exp-b-tone), transparent); opacity: .8;
        }
        .lab-exp-b-glow { position: absolute; width: 55%; aspect-ratio: 1; right: -15%; top: -35%; border-radius: 50%; background: radial-gradient(circle, color-mix(in srgb, var(--lab-exp-b-tone) 22%, transparent), transparent 65%); pointer-events: none; }
        .lab-exp-b-scan { position: absolute; inset: 0; pointer-events: none; opacity: 0; background: linear-gradient(180deg, transparent 0%, color-mix(in srgb, var(--lab-exp-b-tone) 9%, transparent) 50%, transparent 100%); background-size: 100% 40%; background-repeat: no-repeat; }
        .lab-exp-b-card.is-active .lab-exp-b-scan { animation: lab-exp-b-scan 1.4s var(--lab-exp-b-ease) 1; }
        @keyframes lab-exp-b-scan { 0% { opacity: 1; background-position: 0 -40%; } 100% { opacity: 0; background-position: 0 140%; } }
        .lab-exp-b-shade { position: absolute; inset: 0; background: #050507; opacity: 0; pointer-events: none; border-radius: inherit; }

        .lab-exp-b-badge { color: #070709; background: var(--lab-exp-b-tone); padding: .3rem .55rem; border-radius: 3px; }
        .lab-exp-b-role { color: var(--lab-exp-b-tone); }

        .lab-exp-b-chip { display: inline-flex; align-items: baseline; gap: .45rem; padding: .4rem .7rem; border-radius: 999px; border: 1px solid color-mix(in srgb, var(--lab-exp-b-tone) 35%, transparent); background: color-mix(in srgb, var(--lab-exp-b-tone) 7%, transparent); }
        .lab-exp-b-chip-val { font-family: var(--font-mono), ui-monospace, monospace; font-size: .82rem; font-weight: 600; color: var(--lab-exp-b-tone); font-variant-numeric: tabular-nums; min-width: 2ch; }
        .lab-exp-b-chip-lbl { font-family: var(--font-mono), ui-monospace, monospace; font-size: .58rem; letter-spacing: .14em; text-transform: uppercase; color: #8a8a93; }

        .lab-exp-b-point-n { color: var(--lab-exp-b-tone); padding-top: .32em; opacity: .85; }
        .lab-exp-b-is-pinned .lab-exp-b-point { opacity: .35; transform: translateX(10px); transition: opacity .6s var(--lab-exp-b-ease), transform .6s var(--lab-exp-b-ease); }
        .lab-exp-b-is-pinned .lab-exp-b-card.is-active .lab-exp-b-point { opacity: 1; transform: none; }

        /* Pinned mode: viewport-height stage, cards stacked absolutely in 3D */
        .lab-exp-b-is-pinned .lab-exp-b-pin { height: 100vh; height: 100svh; display: flex; align-items: center; overflow: hidden; }
        .lab-exp-b-is-pinned .lab-exp-b-grid { width: 100%; align-items: center; }
        .lab-exp-b-is-pinned .lab-exp-b-stage {
          display: block; height: min(78vh, 640px); perspective: 1600px; perspective-origin: 50% -20%;
          transform-style: preserve-3d;
        }
        .lab-exp-b-is-pinned .lab-exp-b-card { position: absolute; inset: 0; will-change: transform; }
        @media (max-width: 767px) {
          .lab-exp-b-is-pinned .lab-exp-b-stage { height: min(74svh, 620px); }
          .lab-exp-b-is-pinned .lab-exp-b-body { display: none; }
          .lab-exp-b-is-pinned .lab-exp-b-grid { gap: 1rem; }
        }
        @media (max-height: 700px) and (min-width: 768px) {
          .lab-exp-b-is-pinned .lab-exp-b-body { display: none; }
        }

        @media (prefers-reduced-motion: reduce) {
          .lab-exp-b-card.is-active .lab-exp-b-scan { animation: none; }
          .lab-exp-b-idx, .lab-exp-b-point { transition: none !important; }
        }
      `}</style>
    </section>
  );
}
