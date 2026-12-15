"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type Cap = {
  id: string;
  title: string;
  summary: string;
  body: string;
  tags: string[];
};

/* real copy, mirrored from src/components/mythic/Capabilities.tsx */
const CAPS: Cap[] = [
  {
    id: "01",
    title: "Product Engineering",
    summary: "architecture to the last bug fix — web, mobile, backend",
    body: "End-to-end features across web and mobile with Next.js, React Native and Node — taken from architecture and data modeling all the way to the last bug fix before release.",
    tags: ["Next.js", "React Native", "Node.js", "Data modeling"],
  },
  {
    id: "02",
    title: "Automation & RPA",
    summary: "hundreds of parallel sessions, built for demand spikes",
    body: "High-concurrency systems that generate accounts, monitor live state and act in real time. Built to stay fast and reliable under hundreds of parallel sessions and sudden demand spikes.",
    tags: ["Puppeteer", "Appium", "Concurrency", "Live monitoring"],
  },
  {
    id: "03",
    title: "Reverse Engineering",
    summary: "where the only documentation is the wire",
    body: "API and Android reverse engineering: traffic interception, payload decryption, protocol reconstruction. Integrations built where no public API exists and the only documentation is the wire.",
    tags: ["Burp Suite", "Frida", "SSL proxying", "Protocol recon"],
  },
  {
    id: "04",
    title: "LLM & Agentic Systems",
    summary: "agents wired against real data, returning useful output",
    body: "Agentic workflows that orchestrate LLMs against real data sources and return genuinely useful output — text, charts and structured responses wired into the rest of the product.",
    tags: ["Dify", "LLM orchestration", "Structured output", "Charts"],
  },
];

/* ---------- schematics: every stroked element uses pathLength=1 so it can draw ---------- */

const S = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.2,
  vectorEffect: "non-scaling-stroke" as const,
  pathLength: 1,
  className: "lab-cap-a-draw",
};

function SchematicProduct() {
  // web + mobile clients -> api -> data layer
  return (
    <svg viewBox="0 0 400 300" className="lab-cap-a-svg" aria-hidden="true">
      <rect {...S} x="20" y="30" width="130" height="80" rx="4" />
      <line {...S} x1="20" y1="48" x2="150" y2="48" />
      <circle {...S} cx="30" cy="39" r="3" />
      <circle {...S} cx="40" cy="39" r="3" />
      <rect {...S} x="60" y="60" width="70" height="8" />
      <rect {...S} x="35" y="76" width="95" height="6" />
      <rect {...S} x="285" y="20" width="62" height="105" rx="10" />
      <line {...S} x1="305" y1="30" x2="327" y2="30" />
      <rect {...S} x="295" y="45" width="42" height="50" rx="2" />
      <path {...S} d="M85 110 V150 H200 V175" />
      <path {...S} d="M316 125 V150 H200" />
      <rect {...S} x="140" y="175" width="120" height="44" rx="4" className="lab-cap-a-draw lab-cap-a-hot" />
      <path {...S} d="M200 219 V245" />
      <ellipse {...S} cx="200" cy="252" rx="56" ry="10" />
      <path {...S} d="M144 252 V280 A56 10 0 0 0 256 280 V252" />
      <circle className="lab-cap-a-pulse" cx="200" cy="160" r="3" />
      <text x="200" y="202" className="lab-cap-a-svgtxt" textAnchor="middle">API / NODE</text>
    </svg>
  );
}

function SchematicAutomation() {
  // one orchestrator fanning out to many parallel sessions
  const rows = Array.from({ length: 9 }, (_, i) => 30 + i * 30);
  return (
    <svg viewBox="0 0 400 300" className="lab-cap-a-svg" aria-hidden="true">
      <rect {...S} x="20" y="125" width="70" height="50" rx="4" className="lab-cap-a-draw lab-cap-a-hot" />
      <text x="55" y="154" className="lab-cap-a-svgtxt" textAnchor="middle">ORCH</text>
      {rows.map((y, i) => (
        <g key={y}>
          <path {...S} d={`M90 150 C 160 150, 170 ${y}, 240 ${y}`} />
          <rect {...S} x="240" y={y - 9} width="70" height="18" rx="2" />
          <line {...S} x1="318" y1={y} x2={318 + 20 + ((i * 37) % 55)} y2={y} />
          <circle className="lab-cap-a-pulse lab-cap-a-pulse-fan" style={{ animationDelay: `${i * 0.17}s` }} cx="250" cy={y} r="2.2" />
        </g>
      ))}
    </svg>
  );
}

function SchematicReverse() {
  // client <-> intercept proxy <-> server, with a decoded payload under the wire
  return (
    <svg viewBox="0 0 400 300" className="lab-cap-a-svg" aria-hidden="true">
      <rect {...S} x="15" y="50" width="70" height="60" rx="4" />
      <rect {...S} x="315" y="50" width="70" height="60" rx="4" />
      <path {...S} d="M85 80 H160" />
      <path {...S} d="M240 80 H315" />
      <polygon {...S} points="200,45 240,80 200,115 160,80" className="lab-cap-a-draw lab-cap-a-hot" />
      <circle {...S} cx="200" cy="80" r="10" />
      <path {...S} d="M200 115 V150" />
      <path
        {...S}
        d="M20 190 L45 190 L52 170 L60 210 L68 160 L76 220 L84 190 L120 190 L126 175 L134 205 L142 190 L200 190 L206 165 L214 215 L222 190 L280 190 L286 178 L294 202 L302 190 L380 190"
      />
      <rect {...S} x="60" y="235" width="280" height="44" rx="3" />
      <line {...S} x1="72" y1="250" x2="190" y2="250" />
      <line {...S} x1="72" y1="264" x2="250" y2="264" />
      <line {...S} x1="205" y1="250" x2="325" y2="250" />
      <circle className="lab-cap-a-pulse lab-cap-a-pulse-wire" cx="85" cy="80" r="3" />
      <text x="50" y="84" className="lab-cap-a-svgtxt" textAnchor="middle">APP</text>
      <text x="350" y="84" className="lab-cap-a-svgtxt" textAnchor="middle">API</text>
    </svg>
  );
}

function SchematicLLM() {
  // agent core orbiting tools / data, emitting a chart
  const nodes = [0, 60, 120, 180, 240, 300].map((deg) => {
    const r = (deg * Math.PI) / 180;
    return { x: 140 + Math.cos(r) * 95, y: 150 + Math.sin(r) * 95 };
  });
  return (
    <svg viewBox="0 0 400 300" className="lab-cap-a-svg" aria-hidden="true">
      <circle {...S} cx="140" cy="150" r="95" />
      <circle {...S} cx="140" cy="150" r="30" className="lab-cap-a-draw lab-cap-a-hot" />
      <circle {...S} cx="140" cy="150" r="18" />
      {nodes.map((n, i) => (
        <g key={i}>
          <line {...S} x1="140" y1="150" x2={n.x.toFixed(1)} y2={n.y.toFixed(1)} />
          <rect {...S} x={(n.x - 10).toFixed(1)} y={(n.y - 10).toFixed(1)} width="20" height="20" rx="3" />
        </g>
      ))}
      <path {...S} d="M235 150 H270" />
      <rect {...S} x="270" y="80" width="115" height="140" rx="4" />
      <line {...S} x1="285" y1="200" x2="372" y2="200" />
      <line {...S} x1="295" y1="200" x2="295" y2="160" />
      <line {...S} x1="315" y1="200" x2="315" y2="130" />
      <line {...S} x1="335" y1="200" x2="335" y2="145" />
      <line {...S} x1="355" y1="200" x2="355" y2="105" />
      <path {...S} d="M285 175 L315 140 L335 152 L362 110" />
      <circle className="lab-cap-a-pulse lab-cap-a-pulse-orbit" cx="140" cy="55" r="3" />
    </svg>
  );
}

const SCHEMATICS = [SchematicProduct, SchematicAutomation, SchematicReverse, SchematicLLM];

const CSS = `
.lab-cap-a-root{position:relative;background:#070709;color:#ededf0;overflow:hidden}
.lab-cap-a-head{display:flex;align-items:flex-end;justify-content:space-between;gap:2rem;padding:clamp(4rem,12vh,8rem) var(--pad,1.5rem) clamp(1.5rem,4vh,3rem)}
.lab-cap-a-pin{position:relative}
.lab-cap-a-track{display:flex;flex-direction:column}
.lab-cap-a-panel{position:relative;display:grid;grid-template-columns:1fr;gap:clamp(1.5rem,4vw,4rem);padding:clamp(2.5rem,7vh,5rem) var(--pad,1.5rem);border-top:1px solid rgba(255,255,255,.10);overflow:hidden}
.lab-cap-a-num{position:absolute;right:-.04em;top:50%;transform:translateY(-50%);font-family:var(--font-display),ui-sans-serif,system-ui;font-weight:700;font-size:clamp(12rem,34vw,32rem);line-height:.8;letter-spacing:-.06em;color:transparent;-webkit-text-stroke:1px rgba(237,237,240,.10);pointer-events:none;user-select:none;z-index:0}
.lab-cap-a-grid{position:absolute;inset:-10% -20%;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:56px 56px;mask-image:radial-gradient(ellipse at 60% 50%,#000 20%,transparent 70%);-webkit-mask-image:radial-gradient(ellipse at 60% 50%,#000 20%,transparent 70%);pointer-events:none;z-index:0}
.lab-cap-a-copy{position:relative;z-index:2;max-width:40rem;align-self:center}
.lab-cap-a-art{position:relative;z-index:1;align-self:center;color:rgba(237,237,240,.55)}
.lab-cap-a-svg{width:100%;height:auto;max-height:52vh;display:block;overflow:visible}
.lab-cap-a-svgtxt{font-family:var(--font-mono),ui-monospace,monospace;font-size:9px;letter-spacing:.18em;fill:#8a8a93}
.lab-cap-a-hot{color:#ccff3d}
.lab-cap-a-pulse{fill:#ccff3d;opacity:0}
.lab-cap-a-title{font-family:var(--font-display),ui-sans-serif,system-ui;font-weight:700;font-size:clamp(2.4rem,6vw,5.6rem);line-height:.98;letter-spacing:-.035em;margin:0}
.lab-cap-a-mask{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.12em;margin-bottom:-.12em}
.lab-cap-a-word{display:inline-block;will-change:transform}
.lab-cap-a-tag{border:1px solid rgba(255,255,255,.10);border-radius:999px;padding:.3rem .75rem;font-family:var(--font-mono),ui-monospace,monospace;font-size:.62rem;text-transform:uppercase;letter-spacing:.14em;color:#8a8a93}
.lab-cap-a-bar{position:absolute;left:var(--pad,1.5rem);right:var(--pad,1.5rem);bottom:clamp(1.2rem,4vh,2.5rem);height:1px;background:rgba(255,255,255,.10);z-index:5;display:none}
.lab-cap-a-bar>i{position:absolute;inset:0;background:#ccff3d;transform-origin:0 50%;transform:scaleX(0)}
.lab-cap-a-count{position:absolute;right:var(--pad,1.5rem);bottom:calc(clamp(1.2rem,4vh,2.5rem) + .9rem);font-family:var(--font-mono),ui-monospace,monospace;font-size:.68rem;letter-spacing:.18em;color:#8a8a93;z-index:5;display:none}
@media (min-width:900px){.lab-cap-a-panel{grid-template-columns:minmax(0,1.05fr) minmax(0,1fr)}}

/* enhanced (motion allowed, JS mounted): horizontal pinned track */
.lab-cap-a-on .lab-cap-a-pin{height:100vh;height:100svh;overflow:hidden}
.lab-cap-a-on .lab-cap-a-track{flex-direction:row;height:100%;width:max-content;will-change:transform}
.lab-cap-a-on .lab-cap-a-panel{width:100vw;height:100%;flex:0 0 auto;border-top:0;border-left:1px solid rgba(255,255,255,.10);align-content:center}
.lab-cap-a-on .lab-cap-a-panel:first-child{border-left:0}
.lab-cap-a-on .lab-cap-a-bar,.lab-cap-a-on .lab-cap-a-count{display:block}
.lab-cap-a-on .lab-cap-a-draw{stroke-dasharray:1;stroke-dashoffset:1}
.lab-cap-a-on .lab-cap-a-word{transform:translateY(110%)}
.lab-cap-a-on .lab-cap-a-live .lab-cap-a-pulse{opacity:1}
.lab-cap-a-on .lab-cap-a-live .lab-cap-a-pulse-fan{animation:lab-cap-a-fan 1.6s linear infinite}
.lab-cap-a-on .lab-cap-a-live .lab-cap-a-pulse-wire{animation:lab-cap-a-wire 2.4s cubic-bezier(.65,0,.35,1) infinite}
.lab-cap-a-on .lab-cap-a-live .lab-cap-a-pulse-orbit{transform-origin:140px 150px;animation:lab-cap-a-orbit 6s linear infinite}
.lab-cap-a-on .lab-cap-a-live .lab-cap-a-pulse:not(.lab-cap-a-pulse-fan):not(.lab-cap-a-pulse-wire):not(.lab-cap-a-pulse-orbit){animation:lab-cap-a-blip 1.8s ease-in-out infinite}
@media (min-width:1100px){.lab-cap-a-on .lab-cap-a-panel{width:82vw}}
@keyframes lab-cap-a-fan{0%{transform:translateX(0);opacity:0}15%{opacity:1}100%{transform:translateX(52px);opacity:0}}
@keyframes lab-cap-a-wire{0%{transform:translateX(0)}50%{transform:translateX(230px)}100%{transform:translateX(0)}}
@keyframes lab-cap-a-orbit{to{transform:rotate(360deg)}}
@keyframes lab-cap-a-blip{0%,100%{opacity:.2}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.lab-cap-a-pulse{animation:none!important}}
`;

function MaskedTitle({ text }: { text: string }) {
  const words = text.split(" ");
  return (
    <h3 className="lab-cap-a-title" aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden="true">
          <span className="lab-cap-a-mask">
            <span className="lab-cap-a-word">{w}</span>
          </span>
          {i < words.length - 1 ? " " : null}
        </span>
      ))}
    </h3>
  );
}

export default function CapabilitiesA() {
  const rootRef = useRef<HTMLElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const barRef = useRef<HTMLElement | null>(null);
  const countRef = useRef<HTMLSpanElement | null>(null);
  const [enhanced, setEnhanced] = useState(false);

  /* decide mode after mount (SSR renders the static vertical stack) */
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setEnhanced(!mq.matches);
    apply();
    mq.addEventListener?.("change", apply);
    return () => mq.removeEventListener?.("change", apply);
  }, []);

  useEffect(() => {
    if (!enhanced) return;
    const root = rootRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    if (!root || !pin || !track) return;

    gsap.registerPlugin(ScrollTrigger);
    let raf = 0;

    const ctx = gsap.context(() => {
      const panels = gsap.utils.toArray<HTMLElement>(".lab-cap-a-panel", track);
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);

      const horiz = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: pin,
          start: "top top",
          end: () => "+=" + distance(),
          pin: true,
          scrub: 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (barRef.current) gsap.set(barRef.current, { scaleX: self.progress });
            if (countRef.current) {
              const idx = Math.min(panels.length - 1, Math.round(self.progress * (panels.length - 1)));
              countRef.current.textContent = `${String(idx + 1).padStart(2, "0")} / ${String(panels.length).padStart(2, "0")}`;
            }
          },
        },
      });

      panels.forEach((panel, i) => {
        const words = panel.querySelectorAll<HTMLElement>(".lab-cap-a-word");
        const draws = panel.querySelectorAll<SVGElement>(".lab-cap-a-draw");
        const num = panel.querySelector<HTMLElement>(".lab-cap-a-num");
        const grid = panel.querySelector<HTMLElement>(".lab-cap-a-grid");
        const art = panel.querySelector<HTMLElement>(".lab-cap-a-art");
        const meta = panel.querySelectorAll<HTMLElement>("[data-lab-cap-a-meta]");
        const svgWrap = panel.querySelector<HTMLElement>(".lab-cap-a-svgwrap");
        const first = i === 0;

        // trigger config: first panel is already on-screen when pin starts, so key it off vertical scroll
        const enterTrig = first
          ? { trigger: pin, start: "top 65%", toggleActions: "play none none reverse" }
          : { trigger: panel, containerAnimation: horiz, start: "left 65%", toggleActions: "play none none reverse" };

        // 1. title mask reveal + meta
        gsap.set(words, { yPercent: 110 });
        const tl = gsap.timeline({ scrollTrigger: enterTrig });
        tl.to(words, { yPercent: 0, duration: 1, ease: "expo.out", stagger: 0.07 }).fromTo(
          meta,
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.06 },
          "<0.25"
        );

        // 2. schematic draws itself, scrubbed to scroll
        gsap.set(draws, { strokeDashoffset: 1 });
        gsap.to(draws, {
          strokeDashoffset: 0,
          ease: "none",
          stagger: { each: 0.04, from: "start" },
          scrollTrigger: first
            ? { trigger: pin, start: "top 80%", end: "top top", scrub: 0.6 }
            : { trigger: panel, containerAnimation: horiz, start: "left 90%", end: "left 15%", scrub: 0.6 },
        });

        // live pulses only while panel is in view
        if (svgWrap) {
          ScrollTrigger.create({
            ...(first
              ? { trigger: pin, start: "top 40%", end: () => `+=${distance() * 0.35 + window.innerHeight * 0.6}` }
              : { trigger: panel, containerAnimation: horiz, start: "left 50%", end: "right 30%" }),
            toggleClass: { targets: svgWrap, className: "lab-cap-a-live" },
          });
        }

        // 3. parallax depth: number (far, fast), grid (farthest, slow), art (mid, counter-drift)
        const parTrig = first
          ? { trigger: pin, start: "top top", end: () => `+=${window.innerWidth}`, scrub: true }
          : { trigger: panel, containerAnimation: horiz, start: "left right", end: "right left", scrub: true };
        if (num) gsap.fromTo(num, { xPercent: first ? 0 : 35 }, { xPercent: -35, ease: "none", scrollTrigger: parTrig });
        if (grid) gsap.fromTo(grid, { xPercent: first ? 0 : -6 }, { xPercent: 6, ease: "none", scrollTrigger: { ...parTrig } });
        if (art)
          gsap.fromTo(
            art,
            { x: first ? 0 : 90, rotate: first ? 0 : 2 },
            { x: -90, rotate: -2, ease: "none", scrollTrigger: { ...parTrig } }
          );
      });
    }, root);

    raf = requestAnimationFrame(() => ScrollTrigger.refresh());
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("load", onLoad);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("load", onLoad);
      ctx.revert();
    };
  }, [enhanced]);

  return (
    <section
      ref={rootRef}
      id="capabilities-a"
      data-section-name="02 / CAPABILITIES"
      className={`lab-cap-a-root${enhanced ? " lab-cap-a-on" : ""}`}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="lab-cap-a-head">
        <div>
          <p className="font-mono text-[.68rem] uppercase tracking-[.22em] text-accent">/02 — capabilities</p>
          <h2 className="mt-4 font-display text-[clamp(2.6rem,8vw,7rem)] font-bold leading-[.92] tracking-[-.04em]">
            Areas of focus
          </h2>
        </div>
        <p className="hidden max-w-[22ch] text-right font-mono text-[.62rem] uppercase leading-relaxed tracking-[.18em] text-muted md:block">
          {enhanced ? "scroll to traverse the schematics ->" : "four systems, four schematics"}
        </p>
      </header>

      <div ref={pinRef} className="lab-cap-a-pin">
        <div ref={trackRef} className="lab-cap-a-track">
          {CAPS.map((c, i) => {
            const Art = SCHEMATICS[i];
            return (
              <article key={c.id} className="lab-cap-a-panel">
                <div className="lab-cap-a-grid" aria-hidden="true" />
                <span className="lab-cap-a-num" aria-hidden="true">
                  {c.id}
                </span>

                <div className="lab-cap-a-copy">
                  <p data-lab-cap-a-meta className="mb-5 font-mono text-[.68rem] uppercase tracking-[.2em] text-accent">
                    /{c.id} <span className="text-faint">·</span> <span className="text-muted">{c.summary}</span>
                  </p>
                  <MaskedTitle text={c.title} />
                  <p
                    data-lab-cap-a-meta
                    className="mt-6 max-w-[52ch] text-[clamp(.95rem,1.25vw,1.1rem)] leading-relaxed text-muted"
                  >
                    {c.body}
                  </p>
                  <ul data-lab-cap-a-meta className="mt-6 flex flex-wrap gap-2">
                    {c.tags.map((t) => (
                      <li key={t} className="lab-cap-a-tag">
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lab-cap-a-art">
                  <div className="lab-cap-a-svgwrap">
                    <Art />
                  </div>
                  <p className="mt-3 font-mono text-[.58rem] uppercase tracking-[.2em] text-faint">
                    fig.{c.id} — schematic
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        <span className="lab-cap-a-count" aria-hidden="true" ref={countRef}>
          01 / {String(CAPS.length).padStart(2, "0")}
        </span>
        <span className="lab-cap-a-bar" aria-hidden="true">
          <i ref={barRef} />
        </span>
      </div>
    </section>
  );
}
