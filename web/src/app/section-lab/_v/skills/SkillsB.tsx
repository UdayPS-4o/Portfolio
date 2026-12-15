"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SectionHeading from "@/components/mythic/SectionHeading";

/* ------------------------------------------------------------------ */
/* Data: same groups as the live Skills section. No proficiency        */
/* numbers exist, so "signal" is derived purely from listing order     */
/* within each group (first listed = strongest signal, nearest core).  */
/* ------------------------------------------------------------------ */

type Cat = { id: string; title: string; short: string; items: string[] };

const CATS: Cat[] = [
  {
    id: "A",
    title: "RPA, Automation & RE",
    short: "AUTOMATION",
    items: [
      "RPA / Bot Frameworks",
      "API / Android Reverse Engineering",
      "Puppeteer",
      "Appium",
      "SSL Proxying",
      "Burp Suite",
      "Frida",
      "Dify",
    ],
  },
  { id: "B", title: "Frontend", short: "FRONTEND", items: ["React", "Next.js", "TypeScript", "Tailwind", "React Native"] },
  { id: "C", title: "Backend & DB", short: "BACKEND", items: ["Node.js", "Python", "PHP", "PostgreSQL", "MongoDB"] },
  {
    id: "D",
    title: "Cloud & Infra",
    short: "INFRA",
    items: [
      "GCP · Compute · Cloud Run",
      "AWS · ECS · Lambda",
      "Docker",
      "CI / CD Pipelines",
      "Nginx · Reverse Proxy",
      "Linux · VPS Ops",
    ],
  },
];

type Blip = { name: string; cat: number; i: number; n: number };
const BLIPS: Blip[] = CATS.flatMap((c, k) => c.items.map((name, i) => ({ name, cat: k, i, n: c.items.length })));

const R = 220; // radar radius in viewBox units
const VB = 260; // half viewBox
const SWEEP_MS = 4200; // one revolution
const PING_MS = 1000;

const rank = (b: Blip) => (b.n <= 1 ? 0 : b.i / (b.n - 1)); // 0 = first listed
const signal = (b: Blip) => Math.round((1 - rank(b) * 0.55) * 100); // 100 .. 45
const tier = (b: Blip) => (rank(b) < 0.34 ? "PRIMARY" : rank(b) < 0.67 ? "SECONDARY" : "PERIPHERAL");
const radiusOf = (b: Blip) => 0.26 + rank(b) * 0.64; // normalized 0..1
const frac = (v: number) => v - Math.floor(v);

type St = { a: number; r: number; o: number };

function targetsFor(active: number): St[] {
  return BLIPS.map((b) => {
    if (active < 0) {
      const a = b.cat * 90 + 12 + frac(b.i * 0.618034 + 0.17) * 66;
      return { a, r: radiusOf(b), o: 1 };
    }
    if (b.cat === active) {
      const a = (b.i / b.n) * 360 + 18 + frac(b.i * 0.381966) * 14;
      return { a, r: radiusOf(b), o: 1 };
    }
    return { a: b.cat * 90 + 45, r: 0.03, o: 0 };
  });
}

const pt = (deg: number, r: number) => {
  const t = (deg * Math.PI) / 180;
  return { x: Math.sin(t) * r, y: -Math.cos(t) * r };
};

const wedge = (a1: number, a2: number, r: number) => {
  const p1 = pt(a1, r);
  const p2 = pt(a2, r);
  return `M0 0 L${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A${r} ${r} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
};

const TRAIL = Array.from({ length: 16 }, (_, k) => ({
  d: wedge(-(k + 1) * 3, -k * 3, R),
  o: 0.22 * Math.pow(1 - k / 16, 2),
}));

const pad3 = (n: number) => String(Math.round(((n % 360) + 360) % 360)).padStart(3, "0");

type Tip = { i: number; x: number; y: number };

export default function SkillsB() {
  const rootRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const sweepRef = useRef<SVGGElement>(null);
  const spokesRef = useRef<SVGGElement>(null);
  const ringsRef = useRef<SVGGElement>(null);
  const labelsRef = useRef<SVGGElement>(null);
  const bearingRef = useRef<HTMLSpanElement>(null);
  const readoutRef = useRef<HTMLDivElement>(null);
  const blipEls = useRef<(SVGGElement | null)[]>([]);
  const dotEls = useRef<(SVGCircleElement | null)[]>([]);
  const ringEls = useRef<(SVGCircleElement | null)[]>([]);

  const stateRef = useRef<St[]>(BLIPS.map(() => ({ a: 0, r: 0, o: 0 })));
  const hoverRef = useRef<number | null>(null);
  const morphRef = useRef<((active: number) => void) | null>(null);
  const renderRef = useRef<(() => void) | null>(null);
  const activeRef = useRef(-1);
  const reducedRef = useRef(false);

  const [active, setActive] = useState(-1);
  const [tip, setTip] = useState<Tip | null>(null);

  /* ---------------- mount: sweep loop, entrance, morph ---------------- */
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = rootRef.current;
    if (!root) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reducedRef.current = reduced;
    const st = stateRef.current;
    const pingT = BLIPS.map(() => -1e9);
    let sweep = 0;
    let prevSweep = 0;
    let raf = 0;
    let last = 0;
    let visible = false;
    let entered = false;

    const render = (now: number) => {
      for (let i = 0; i < BLIPS.length; i++) {
        const g = blipEls.current[i];
        const dot = dotEls.current[i];
        const ring = ringEls.current[i];
        if (!g || !dot || !ring) continue;
        const s = st[i];
        const p = pt(s.a, s.r * R);
        g.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
        g.style.pointerEvents = s.o > 0.5 ? "auto" : "none";
        const hovered = hoverRef.current === i;
        const dt = now - pingT[i];
        const bright = reduced ? 1 : Math.exp(-dt / 1400);
        dot.setAttribute("opacity", (s.o * (hovered ? 1 : 0.28 + 0.72 * bright)).toFixed(3));
        dot.setAttribute("r", hovered ? "6.5" : (3.6 + 1.4 * bright).toFixed(2));
        if (!reduced && dt < PING_MS) {
          const t = dt / PING_MS;
          ring.setAttribute("r", (4 + 20 * (1 - Math.pow(1 - t, 3))).toFixed(2));
          ring.setAttribute("opacity", (s.o * 0.85 * (1 - t)).toFixed(3));
        } else if (hovered) {
          ring.setAttribute("r", "11");
          ring.setAttribute("opacity", String(s.o * 0.9));
        } else {
          ring.setAttribute("opacity", "0");
        }
      }
    };
    renderRef.current = () => render(performance.now());

    const frame = (now: number) => {
      raf = 0;
      if (!visible) return;
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      prevSweep = sweep;
      sweep = (sweep + (dt / SWEEP_MS) * 360) % 360;
      // detect beam crossing each blip
      for (let i = 0; i < BLIPS.length; i++) {
        if (st[i].o < 0.2) continue;
        const a = ((st[i].a % 360) + 360) % 360;
        const crossed = prevSweep <= sweep ? a > prevSweep && a <= sweep : a > prevSweep || a <= sweep;
        if (crossed) pingT[i] = now;
      }
      sweepRef.current?.setAttribute("transform", `rotate(${sweep.toFixed(2)})`);
      if (bearingRef.current) bearingRef.current.textContent = pad3(sweep);
      render(now);
      raf = requestAnimationFrame(frame);
    };

    const startLoop = () => {
      if (reduced || raf) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };

    const ctx = gsap.context(() => {
      const ringCircles = ringsRef.current ? Array.from(ringsRef.current.querySelectorAll("circle")) : [];

      morphRef.current = (act: number) => {
        const tg = targetsFor(act);
        if (reduced || !entered) {
          tg.forEach((t, i) => Object.assign(st[i], t));
          render(performance.now());
          if (labelsRef.current) labelsRef.current.style.opacity = act < 0 ? "1" : "0";
          return;
        }
        gsap.to(st, {
          a: (i: number) => tg[i].a,
          r: (i: number) => tg[i].r,
          o: (i: number) => tg[i].o,
          duration: 1.1,
          ease: "expo.inOut",
          stagger: { each: 0.018, from: "random" },
          overwrite: "auto",
        });
        if (spokesRef.current) {
          gsap.to(spokesRef.current, { rotation: act < 0 ? 0 : 45, svgOrigin: "0 0", duration: 1.1, ease: "expo.inOut" });
        }
        if (ringCircles.length) {
          gsap.fromTo(
            ringCircles,
            { scale: 0.9, opacity: 0.3 },
            { scale: 1, opacity: 1, svgOrigin: "0 0", duration: 0.9, ease: "back.out(1.6)", stagger: 0.06, overwrite: "auto" }
          );
        }
        if (labelsRef.current) gsap.to(labelsRef.current, { opacity: act < 0 ? 1 : 0, duration: 0.5 });
        // a fresh sweep "acquire" pulse on the focused contacts
        const now = performance.now();
        BLIPS.forEach((b, i) => {
          if (act < 0 || b.cat === act) pingT[i] = now + 500 + Math.random() * 500;
        });
      };

      if (reduced) {
        entered = true;
        morphRef.current(activeRef.current);
        return;
      }

      // entrance: rings scale up, spokes draw, contacts fly out from the core
      gsap.set(ringCircles, { scale: 0, svgOrigin: "0 0", opacity: 0 });
      if (sweepRef.current) gsap.set(sweepRef.current, { opacity: 0 });
      ScrollTrigger.create({
        trigger: svgRef.current,
        start: "top 80%",
        once: true,
        onEnter: () => {
          gsap.to(ringCircles, { scale: 1, opacity: 1, svgOrigin: "0 0", duration: 1.2, ease: "expo.out", stagger: 0.09 });
          if (sweepRef.current) gsap.to(sweepRef.current, { opacity: 1, duration: 0.8, delay: 0.3 });
          entered = true;
          gsap.delayedCall(0.35, () => morphRef.current?.(activeRef.current));
        },
      });
    }, root);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible) startLoop();
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(root);
    if (reduced) render(performance.now());

    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      visible = false;
      morphRef.current = null;
      renderRef.current = null;
      ctx.revert();
    };
  }, []);

  /* ---------------- tab change: morph + readout bars ---------------- */
  useEffect(() => {
    activeRef.current = active;
    morphRef.current?.(active);
    setTip(null);
    hoverRef.current = null;
    const el = readoutRef.current;
    if (!el || reducedRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".lab-skills-b-bar",
        { scaleX: 0 },
        { scaleX: 1, transformOrigin: "0% 50%", duration: 0.9, ease: "expo.out", stagger: 0.05, delay: 0.15 }
      );
      gsap.fromTo(
        ".lab-skills-b-row",
        { opacity: 0, x: 12 },
        { opacity: 1, x: 0, duration: 0.5, ease: "power3.out", stagger: 0.04 }
      );
    }, el);
    return () => ctx.revert();
  }, [active]);

  const showTip = (i: number) => {
    hoverRef.current = i;
    const s = stateRef.current[i];
    const p = pt(s.a, s.r * R);
    setTip({ i, x: ((p.x + VB) / (VB * 2)) * 100, y: ((p.y + VB) / (VB * 2)) * 100 });
    renderRef.current?.();
  };
  const hideTip = () => {
    hoverRef.current = null;
    setTip(null);
    renderRef.current?.();
  };

  const tipBlip = tip ? BLIPS[tip.i] : null;
  const tipState = tip ? stateRef.current[tip.i] : null;
  const rows = active < 0 ? null : BLIPS.filter((b) => b.cat === active);

  return (
    <section
      ref={rootRef}
      data-section-name="05 / SKILLS"
      className="lab-skills-b relative pad-x py-[clamp(3rem,8vh,6rem)] md:py-[clamp(5rem,14vh,10rem)]"
    >
      <SectionHeading index="05" title="SKILLS" sub="contact radar · tools & technologies" />

      {/* tabs */}
      <div role="tablist" aria-label="Skill categories" className="mt-[clamp(2.5rem,6vh,4rem)] flex flex-wrap gap-2">
        {[{ k: -1, id: "*", label: "ALL SECTORS" }, ...CATS.map((c, k) => ({ k, id: c.id, label: c.short }))].map((t) => {
          const on = active === t.k;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={on}
              onClick={() => setActive(t.k)}
              className={`lab-skills-b-tab rounded-full border px-4 py-2 font-mono text-[.7rem] uppercase tracking-[.18em] transition-colors duration-300 ${
                on ? "border-accent text-bg bg-accent" : "border-line text-muted hover:border-accent/60 hover:text-text"
              }`}
            >
              <span className={on ? "opacity-60" : "text-accent"}>[{t.id}]</span> {t.label}
            </button>
          );
        })}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
        {/* radar */}
        <div className="relative mx-auto w-full max-w-[640px]">
          <div className="pointer-events-none absolute left-0 top-0 z-10 font-mono text-[.62rem] uppercase tracking-[.2em] text-faint">
            <div>
              BRG <span ref={bearingRef} className="text-accent">000</span>°
            </div>
            <div>CONTACTS {active < 0 ? BLIPS.length : rows?.length ?? 0}</div>
          </div>
          <div className="pointer-events-none absolute right-0 top-0 z-10 text-right font-mono text-[.62rem] uppercase tracking-[.2em] text-faint">
            <div>MODE {active < 0 ? "WIDE" : "FOCUS"}</div>
            <div>{active < 0 ? "4 SECTORS" : `SECTOR ${CATS[active].id}`}</div>
          </div>

          <svg
            ref={svgRef}
            viewBox={`${-VB} ${-VB} ${VB * 2} ${VB * 2}`}
            className="lab-skills-b-svg block h-auto w-full"
            role="img"
            aria-label="Radar of skills grouped by category"
          >
            <defs>
              <radialGradient id="lab-skills-b-glow" cx="0" cy="0" r={R} gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ccff3d" stopOpacity="0.08" />
                <stop offset="70%" stopColor="#ccff3d" stopOpacity="0.02" />
                <stop offset="100%" stopColor="#ccff3d" stopOpacity="0" />
              </radialGradient>
            </defs>

            <circle r={R} fill="url(#lab-skills-b-glow)" />

            {/* range rings */}
            <g ref={ringsRef} fill="none">
              {[0.25, 0.5, 0.75, 1].map((f, k) => (
                <circle
                  key={f}
                  r={R * f}
                  stroke={k === 3 ? "rgba(204,255,61,.35)" : "rgba(255,255,255,.09)"}
                  strokeWidth={k === 3 ? 1.2 : 1}
                  strokeDasharray={k === 3 ? undefined : "2 5"}
                />
              ))}
            </g>

            {/* tick marks */}
            <g stroke="rgba(255,255,255,.18)">
              {Array.from({ length: 72 }, (_, k) => {
                const a = k * 5;
                const p1 = pt(a, R);
                const p2 = pt(a, R + (k % 6 === 0 ? 9 : 4));
                return <line key={k} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} strokeWidth={k % 6 === 0 ? 1.2 : 0.6} />;
              })}
            </g>

            {/* sector spokes (rotate when focusing) */}
            <g ref={spokesRef} stroke="rgba(255,255,255,.08)">
              {[0, 90, 180, 270].map((a) => {
                const p = pt(a, R);
                return <line key={a} x1={0} y1={0} x2={p.x} y2={p.y} />;
              })}
            </g>

            {/* sector labels */}
            <g ref={labelsRef} className="lab-skills-b-labels">
              {CATS.map((c, k) => {
                const p = pt(k * 90 + 45, R + 24);
                return (
                  <text
                    key={c.id}
                    x={p.x}
                    y={p.y}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="lab-skills-b-label"
                  >
                    {c.id}·{c.short}
                  </text>
                );
              })}
            </g>

            {/* sweep beam */}
            <g ref={sweepRef} transform="rotate(0)">
              {TRAIL.map((w, k) => (
                <path key={k} d={w.d} fill="#ccff3d" opacity={w.o} />
              ))}
              <line x1={0} y1={0} x2={0} y2={-R} stroke="#ccff3d" strokeWidth={1.4} opacity={0.9} />
            </g>

            {/* contacts */}
            <g>
              {BLIPS.map((b, i) => (
                <g
                  key={b.name}
                  ref={(el) => {
                    blipEls.current[i] = el;
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`${b.name}, ${CATS[b.cat].title}, ${tier(b).toLowerCase()} signal`}
                  className="lab-skills-b-blip"
                  onPointerEnter={() => showTip(i)}
                  onPointerLeave={hideTip}
                  onFocus={() => showTip(i)}
                  onBlur={hideTip}
                  onClick={() => setActive(b.cat)}
                >
                  <circle r={14} fill="transparent" />
                  <circle
                    ref={(el) => {
                      ringEls.current[i] = el;
                    }}
                    r={4}
                    fill="none"
                    stroke="#ccff3d"
                    strokeWidth={1}
                    opacity={0}
                  />
                  <circle
                    ref={(el) => {
                      dotEls.current[i] = el;
                    }}
                    r={4}
                    fill={b.i === 0 ? "#ccff3d" : "#ededf0"}
                    opacity={0}
                  />
                </g>
              ))}
            </g>

            <circle r={3} fill="#ccff3d" />
          </svg>

          {/* HUD tooltip */}
          {tip && tipBlip && tipState ? (
            <div
              className="lab-skills-b-tip pointer-events-none absolute z-20"
              style={{
                left: `${tip.x}%`,
                top: `${tip.y}%`,
                transform: `translate(${tip.x > 55 ? "calc(-100% - 18px)" : "18px"}, -50%)`,
              }}
            >
              <div className="font-mono text-[.58rem] uppercase tracking-[.22em] text-accent">
                CONTACT · {CATS[tipBlip.cat].id}-{String(tipBlip.i + 1).padStart(2, "0")}
              </div>
              <div className="mt-1 whitespace-nowrap font-display text-base text-text">{tipBlip.name}</div>
              <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono text-[.6rem] uppercase tracking-[.14em] text-muted">
                <span>SECTOR</span>
                <span className="text-text">{CATS[tipBlip.cat].short}</span>
                <span>SIGNAL</span>
                <span className="text-text">{tier(tipBlip)}</span>
                <span>BRG</span>
                <span className="text-text">{pad3(tipState.a)}°</span>
                <span>RNG</span>
                <span className="text-text">{tipState.r.toFixed(2)}</span>
              </div>
            </div>
          ) : null}
        </div>

        {/* side readout */}
        <aside ref={readoutRef} className="lab-skills-b-panel self-start rounded-xl border border-line p-5 md:p-6">
          <div className="flex items-baseline justify-between border-b border-line pb-3 font-mono text-[.62rem] uppercase tracking-[.2em]">
            <span className="text-accent">{active < 0 ? "SECTOR SUMMARY" : `SECTOR ${CATS[active].id}`}</span>
            <span className="text-faint">
              <span className="lab-skills-b-blink">●</span> LIVE
            </span>
          </div>
          <h3 className="mt-4 font-display text-xl text-text">{active < 0 ? "All tracked contacts" : CATS[active].title}</h3>

          <ul className="mt-5 flex flex-col gap-3.5" key={active}>
            {rows
              ? rows.map((b) => (
                  <li key={b.name} className="lab-skills-b-row">
                    <div className="flex items-baseline justify-between gap-3 font-mono text-[.72rem]">
                      <span className="text-text">{b.name}</span>
                      <span className="shrink-0 text-[.58rem] uppercase tracking-[.16em] text-faint">{tier(b)}</span>
                    </div>
                    <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-white/[.06]">
                      <div className="lab-skills-b-bar h-full rounded-full bg-accent" style={{ width: `${signal(b)}%` }} />
                    </div>
                  </li>
                ))
              : CATS.map((c, k) => (
                  <li key={c.id} className="lab-skills-b-row">
                    <button
                      type="button"
                      onClick={() => setActive(k)}
                      className="group w-full text-left"
                      aria-label={`Focus ${c.title}`}
                    >
                      <div className="flex items-baseline justify-between gap-3 font-mono text-[.72rem]">
                        <span className="text-muted transition-colors group-hover:text-text">
                          <span className="text-accent">[{c.id}]</span> {c.title}
                        </span>
                        <span className="text-faint">{String(c.items.length).padStart(2, "0")}</span>
                      </div>
                      <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-white/[.06]">
                        <div
                          className="lab-skills-b-bar h-full rounded-full bg-accent"
                          style={{ width: `${(c.items.length / 8) * 100}%` }}
                        />
                      </div>
                    </button>
                  </li>
                ))}
          </ul>

          <p className="mt-6 border-t border-line pt-3 font-mono text-[.58rem] uppercase leading-relaxed tracking-[.16em] text-faint">
            {active < 0
              ? "Bars: contacts per sector. Select a sector or a blip to focus."
              : "Signal tier follows listing order. Closer to core = listed first."}
          </p>
        </aside>
      </div>

      <style>{`
        .lab-skills-b-label { font-family: var(--font-mono), ui-monospace, monospace; font-size: 9px; letter-spacing: .2em; fill: #54545c; }
        .lab-skills-b-blip { cursor: pointer; outline: none; }
        .lab-skills-b-blip:focus-visible circle:first-child { stroke: #ccff3d; stroke-width: 1; stroke-dasharray: 2 3; }
        .lab-skills-b-tip {
          background: rgba(7,7,9,.88);
          border: 1px solid rgba(204,255,61,.35);
          padding: .7rem .85rem;
          backdrop-filter: blur(6px);
          clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
          box-shadow: 0 0 24px rgba(204,255,61,.08);
        }
        .lab-skills-b-panel { background: linear-gradient(180deg, rgba(19,19,24,.7), rgba(14,14,18,.4)); }
        .lab-skills-b-blink { color: #ccff3d; animation: lab-skills-b-blink 1.1s steps(1) infinite; }
        @keyframes lab-skills-b-blink { 50% { opacity: 0; } }
        @media (prefers-reduced-motion: reduce) {
          .lab-skills-b-blink { animation: none; }
          .lab-skills-b-tab { transition: none; }
        }
      `}</style>
    </section>
  );
}
