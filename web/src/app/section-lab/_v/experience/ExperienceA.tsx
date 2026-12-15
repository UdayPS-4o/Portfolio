"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SectionHeading from "@/components/mythic/SectionHeading";

type Entry = {
  hex: string;
  from: string;
  to: string;
  role: string;
  company: string;
  meta: string;
  body: string;
  points: string[];
  tags: string[];
};

const ENTRIES: Entry[] = [
  {
    hex: "0x00",
    from: "2023",
    to: "2025",
    role: "Founding Engineer",
    company: "Delivo",
    meta: "Mumbai, India · Jan 2023 — Feb 2025",
    body: "Founding engineer behind Delivo's logistics platform for international shipping — owned the stack end to end and turned messy, regulation-heavy operations into software a team could run their whole day on.",
    points: [
      "Designed the platform architecture and core operational workflows from zero.",
      "Built the client and warehouse dashboards that ran daily shipping operations.",
      "Integrated third-party systems and kept everything compliant with international shipping regulations.",
    ],
    tags: ["Architecture", "Dashboards", "Integrations", "Logistics"],
  },
  {
    hex: "0x01",
    from: "2025",
    to: "2025",
    role: "Software Engineer",
    company: "Tradyon",
    meta: "Bengaluru, India · May 2025 — Jul 2025",
    body: "Shipped end-to-end features for Tradyon's cross-platform AI chatbot — a Next.js web app and a React Native mobile app — improving its UX and reliability on both with a fast iteration cycle.",
    points: [
      "Built agentic workflows in Dify that orchestrated LLM calls against BigQuery-backed global trade data.",
      "Enabled rich responses with text, charts and graphs by wiring workflows into the app's data layer.",
      "Shipped production features and fixes across web and mobile without sacrificing code quality.",
    ],
    tags: ["Next.js", "React Native", "Dify", "BigQuery", "LLM"],
  },
];

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

function Odometer({ value, className = "" }: { value: string; className?: string }) {
  return (
    <span className={`lab-exp-a-odo ${className}`} aria-label={value}>
      {value.split("").map((d, i) => (
        <span key={i} className="lab-exp-a-odo-win" aria-hidden="true">
          <span
            className="lab-exp-a-odo-col"
            data-digit={d}
            style={{ transform: `translateY(${-Number(d) * 10}%)` }}
          >
            {DIGITS.map((n) => (
              <span key={n} className="lab-exp-a-odo-d">
                {n}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

type NodeState = {
  row: HTMLElement;
  len: number;
  on: boolean;
  tl: gsap.core.Timeline | null;
};

export default function ExperienceA() {
  const rootRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const ghostRef = useRef<SVGPathElement>(null);
  const drawRef = useRef<SVGPathElement>(null);
  const tailRef = useRef<SVGPathElement>(null);
  const cometRef = useRef<SVGGElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const root = rootRef.current;
    const track = trackRef.current;
    const svg = svgRef.current;
    const ghost = ghostRef.current;
    const draw = drawRef.current;
    const tail = tailRef.current;
    const comet = cometRef.current;
    if (!root || !track || !svg || !ghost || !draw || !tail || !comet) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rows = Array.from(track.querySelectorAll<HTMLElement>(".lab-exp-a-row"));
    const nodes: NodeState[] = rows.map((row) => ({ row, len: 0, on: false, tl: null }));
    const measurer = document.createElementNS("http://www.w3.org/2000/svg", "path");
    svg.appendChild(measurer);
    measurer.setAttribute("visibility", "hidden");

    let total = 1;
    const progress = { p: 0 };
    const TAIL = 110;

    // Build the winding path through every node centre, in track pixel space.
    const build = () => {
      const tr = track.getBoundingClientRect();
      const w = Math.max(tr.width, 1);
      const h = Math.max(tr.height, 1);
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.setAttribute("width", String(w));
      svg.setAttribute("height", String(h));

      const desktop = w >= 768;
      const amp = desktop ? Math.min(240, w * 0.17) : 16;
      const pts: { x: number; y: number }[] = [];
      let startX = 0;
      nodes.forEach((n, i) => {
        const dot = n.row.querySelector<HTMLElement>(".lab-exp-a-node") ?? n.row;
        const r = dot.getBoundingClientRect();
        const p = { x: r.left + r.width / 2 - tr.left, y: r.top + r.height / 2 - tr.top };
        if (i === 0) startX = p.x;
        pts.push(p);
      });
      const all = [{ x: startX, y: 0 }, ...pts];

      let d = `M ${all[0].x} ${all[0].y}`;
      const segLens: number[] = [];
      for (let i = 1; i < all.length; i++) {
        const a = all[i - 1];
        const b = all[i];
        const dy = b.y - a.y;
        const s = i % 2 === 0 ? 1 : -1;
        const k = desktop ? amp : i % 2 === 0 ? amp : amp * 0.4;
        const seg = `C ${a.x + s * k} ${a.y + dy * 0.28}, ${b.x - s * k * 1.15} ${b.y - dy * 0.42}, ${b.x} ${b.y}`;
        measurer.setAttribute("d", `M ${a.x} ${a.y} ${seg}`);
        segLens.push(measurer.getTotalLength());
        d += ` ${seg}`;
      }
      [ghost, draw, tail].forEach((p) => p.setAttribute("d", d));
      total = Math.max(draw.getTotalLength(), 1);

      let acc = 0;
      nodes.forEach((n, i) => {
        acc += segLens[i] ?? 0;
        n.len = acc;
      });

      draw.style.strokeDasharray = `${total} ${total}`;
      tail.style.strokeDasharray = `${TAIL} ${total + TAIL}`;
    };

    const render = () => {
      const drawn = progress.p * total;
      draw.style.strokeDashoffset = String(total - drawn);
      tail.style.strokeDashoffset = String(-(drawn - TAIL));
      const pt = draw.getPointAtLength(Math.max(0, Math.min(drawn, total)));
      comet.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
      comet.style.opacity = progress.p > 0.001 && progress.p < 0.999 ? "1" : "0";

      for (const n of nodes) {
        if (!n.on && drawn >= n.len - 2) {
          n.on = true;
          n.row.classList.add("is-lit");
          n.tl?.timeScale(1).play();
        } else if (n.on && drawn < n.len - 40) {
          n.on = false;
          n.row.classList.remove("is-lit");
          n.tl?.timeScale(2.2).reverse();
        }
      }
    };

    const ctx = gsap.context(() => {
      build();

      if (reduced) {
        progress.p = 1;
        draw.style.strokeDashoffset = "0";
        tail.style.opacity = "0";
        comet.style.opacity = "0";
        nodes.forEach((n) => {
          n.row.classList.add("is-lit");
        });
        return;
      }

      // Per-node ignition timelines (paused; played when the comet arrives).
      nodes.forEach((n) => {
        const card = n.row.querySelector<HTMLElement>(".lab-exp-a-card");
        const ring = n.row.querySelector<HTMLElement>(".lab-exp-a-ring");
        const items = n.row.querySelectorAll<HTMLElement>(".lab-exp-a-pt");
        const tags = n.row.querySelectorAll<HTMLElement>(".lab-exp-a-tag");
        const heads = n.row.querySelectorAll<HTMLElement>(".lab-exp-a-head");
        const cols = n.row.querySelectorAll<HTMLElement>(".lab-exp-a-odo-col");
        const fromRight = n.row.dataset.side === "right";
        const desktop = window.innerWidth >= 768;
        const dx = desktop ? (fromRight ? 120 : -120) : 40;

        gsap.set(cols, { clearProps: "transform" });
        gsap.set(cols, { yPercent: 0 });
        const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        if (ring) tl.fromTo(ring, { scale: 0.2, opacity: 1 }, { scale: 3.4, opacity: 0, duration: 0.9, ease: "power2.out" }, 0);
        if (card)
          tl.fromTo(
            card,
            { x: dx, opacity: 0, rotateY: fromRight ? -14 : 14, filter: "blur(8px)" },
            { x: 0, opacity: 1, rotateY: 0, filter: "blur(0px)", duration: 1.1 },
            0.05
          );
        if (heads.length) tl.fromTo(heads, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.06 }, 0.2);
        cols.forEach((col, j) => {
          const dgt = Number(col.dataset.digit ?? 0);
          // Fake extra spins: run through the strip, settle on the digit.
          tl.fromTo(
            col,
            { yPercent: 0 },
            { yPercent: -dgt * 10, duration: 0.9 + j * 0.18, ease: "power4.out" },
            0.15 + j * 0.05
          );
        });
        if (items.length)
          tl.fromTo(items, { x: fromRight && desktop ? 24 : -24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, stagger: 0.09 }, 0.45);
        if (tags.length)
          tl.fromTo(tags, { y: 10, opacity: 0, scale: 0.9 }, { y: 0, opacity: 1, scale: 1, duration: 0.5, stagger: 0.05 }, 0.7);
        n.tl = tl;
      });

      gsap.to(progress, {
        p: 1,
        ease: "none",
        onUpdate: render,
        scrollTrigger: {
          trigger: track,
          start: "top 70%",
          end: "bottom 65%",
          scrub: 0.7,
          onRefresh: () => {
            build();
            render();
          },
        },
      });

      render();
    }, root);

    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        build();
        if (reduced) draw.style.strokeDashoffset = "0";
        else render();
      });
    });
    ro.observe(track);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      nodes.forEach((n) => n.tl?.kill());
      ctx.revert();
      measurer.remove();
      nodes.forEach((n) => n.row.classList.remove("is-lit"));
    };
  }, []);

  return (
    <section
      ref={rootRef}
      data-section-name="03 / EXPERIENCE"
      className="lab-exp-a relative pad-x py-[clamp(3rem,8vh,5rem)] md:py-[clamp(5rem,14vh,11rem)]"
    >
      <SectionHeading index="03" label="EXPERIENCE" title="Where I’ve shipped" />

      <div ref={trackRef} className="lab-exp-a-track mt-[clamp(3rem,9vh,6.5rem)]">
        <svg ref={svgRef} aria-hidden="true" className="lab-exp-a-svg" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <filter id="lab-exp-a-glow" x="-200%" y="-200%" width="500%" height="500%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
            <linearGradient id="lab-exp-a-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7c5cff" />
              <stop offset="55%" stopColor="#ccff3d" />
              <stop offset="100%" stopColor="#ccff3d" />
            </linearGradient>
          </defs>
          <path ref={ghostRef} className="lab-exp-a-ghost" fill="none" />
          <path ref={drawRef} className="lab-exp-a-draw" fill="none" stroke="url(#lab-exp-a-grad)" />
          <path ref={tailRef} className="lab-exp-a-tail" fill="none" filter="url(#lab-exp-a-glow)" />
          <g ref={cometRef} className="lab-exp-a-comet">
            <circle r="16" fill="#ccff3d" opacity="0.35" filter="url(#lab-exp-a-glow)" />
            <circle r="5" fill="#f4ffd6" />
            <circle r="9" fill="none" stroke="#ccff3d" strokeOpacity="0.6" />
          </g>
        </svg>

        <ol className="lab-exp-a-list">
          {ENTRIES.map((e, i) => {
            const side = i % 2 === 0 ? "left" : "right";
            return (
              <li key={e.company} className="lab-exp-a-row" data-side={side}>
                <span aria-hidden="true" className="lab-exp-a-node">
                  <span className="lab-exp-a-ring" />
                </span>

                <article className="lab-exp-a-card">
                  <div className="lab-exp-a-head flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="font-mono text-[.65rem] tracking-[.18em] text-faint">{e.hex}</span>
                    <span className="lab-exp-a-years font-display font-bold">
                      <Odometer value={e.from} />
                      {e.to !== e.from && (
                        <>
                          <span className="lab-exp-a-dash" aria-hidden="true">
                            →
                          </span>
                          <Odometer value={e.to} />
                        </>
                      )}
                    </span>
                  </div>
                  <p className="lab-exp-a-head mt-3 font-mono text-[.65rem] uppercase tracking-[.18em] text-muted">
                    {e.meta}
                  </p>
                  <h3 className="lab-exp-a-head mt-4 font-display text-[clamp(1.7rem,3.2vw,2.8rem)] font-bold leading-[1.02] tracking-[-.025em]">
                    {e.role} <span className="lab-exp-a-co">/ {e.company}</span>
                  </h3>
                  <p className="lab-exp-a-head mt-4 text-[clamp(.92rem,1.2vw,1.02rem)] leading-relaxed text-muted">
                    {e.body}
                  </p>
                  <ul className="mt-5 flex flex-col gap-2.5">
                    {e.points.map((p) => (
                      <li
                        key={p}
                        className="lab-exp-a-pt flex items-start gap-3 text-[clamp(.88rem,1.15vw,.98rem)] leading-relaxed text-muted"
                      >
                        <span aria-hidden="true" className="select-none pt-[.18em] font-mono text-[.72rem] text-accent/80">
                          &gt;
                        </span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-6 flex flex-wrap gap-2">
                    {e.tags.map((t) => (
                      <li
                        key={t}
                        className="lab-exp-a-tag rounded-full border border-line px-3 py-1.5 font-mono text-[.66rem] tracking-[.08em] text-muted"
                      >
                        {t}
                      </li>
                    ))}
                  </ul>
                </article>
              </li>
            );
          })}

          <li className="lab-exp-a-row lab-exp-a-eof" data-side="left" aria-hidden="true">
            <span className="lab-exp-a-node">
              <span className="lab-exp-a-ring" />
            </span>
            <span className="lab-exp-a-card font-mono text-[.65rem] uppercase tracking-[.18em] text-faint">
              [EOF] · next node pending
            </span>
          </li>
        </ol>
      </div>

      <style>{`
        .lab-exp-a-track { position: relative; }
        .lab-exp-a-svg { position: absolute; inset: 0; overflow: visible; pointer-events: none; }
        .lab-exp-a-ghost { stroke: rgba(255,255,255,.09); stroke-width: 1.25; stroke-dasharray: 3 7; }
        .lab-exp-a-draw { stroke-width: 2; stroke-linecap: round; }
        .lab-exp-a-tail { stroke: #ccff3d; stroke-width: 6; stroke-linecap: round; opacity: .8; }
        .lab-exp-a-comet { opacity: 0; transition: opacity .3s var(--ease); }

        .lab-exp-a-list {
          position: relative; display: flex; flex-direction: column;
          gap: clamp(4rem, 12vh, 7rem);
          padding: clamp(3rem, 8vh, 5rem) 0 clamp(2rem, 6vh, 4rem);
        }
        .lab-exp-a-row {
          position: relative; display: grid;
          grid-template-columns: 44px minmax(0, 1fr);
          align-items: start;
        }
        .lab-exp-a-node {
          grid-column: 1; grid-row: 1; justify-self: center; margin-top: .6rem;
          position: relative; width: 12px; height: 12px; transform: rotate(45deg);
          background: #17171c; border: 1px solid rgba(255,255,255,.25); z-index: 2;
          transition: background-color .4s var(--ease), border-color .4s var(--ease), box-shadow .4s var(--ease);
        }
        .lab-exp-a-ring {
          position: absolute; inset: -2px; border: 1px solid #ccff3d; opacity: 0; pointer-events: none;
        }
        .lab-exp-a-row.is-lit .lab-exp-a-node {
          background: var(--accent); border-color: var(--accent);
          box-shadow: 0 0 18px rgba(204,255,61,.7), 0 0 42px rgba(204,255,61,.25);
        }
        .lab-exp-a-card {
          grid-column: 2; grid-row: 1; position: relative;
          transform-origin: center; will-change: transform, opacity;
        }
        .lab-exp-a-card:not(.font-mono) {
          padding: clamp(1.25rem, 2.4vw, 2rem);
          border: 1px solid rgba(255,255,255,.08);
          background: linear-gradient(160deg, rgba(19,19,24,.85), rgba(10,10,13,.6));
          border-radius: 4px;
          transition: border-color .5s var(--ease), box-shadow .5s var(--ease);
        }
        .lab-exp-a-row.is-lit .lab-exp-a-card:not(.font-mono) {
          border-color: rgba(204,255,61,.22);
          box-shadow: 0 0 0 1px rgba(204,255,61,.04), 0 30px 80px -40px rgba(204,255,61,.25);
        }
        .lab-exp-a-eof .lab-exp-a-card { padding-top: .45rem; }

        @media (min-width: 768px) {
          .lab-exp-a-list { gap: clamp(7rem, 26vh, 16rem); perspective: 1400px; }
          .lab-exp-a-row { grid-template-columns: minmax(0,1fr) 140px minmax(0,1fr); }
          .lab-exp-a-node { grid-column: 2; }
          .lab-exp-a-row[data-side="left"] .lab-exp-a-card { grid-column: 1; }
          .lab-exp-a-row[data-side="right"] .lab-exp-a-card { grid-column: 3; }
          .lab-exp-a-row[data-side="left"] .lab-exp-a-card:not(.font-mono) { text-align: left; }
          .lab-exp-a-eof .lab-exp-a-card { grid-column: 3 !important; }
        }

        .lab-exp-a-years { display: inline-flex; align-items: center; gap: .55rem; font-size: clamp(1.4rem, 2.4vw, 2rem); line-height: 1; color: #ededf0; }
        .lab-exp-a-row.is-lit .lab-exp-a-years { color: var(--accent); }
        .lab-exp-a-dash { font-size: .6em; color: var(--faint); }
        .lab-exp-a-odo { display: inline-flex; font-variant-numeric: tabular-nums; }
        .lab-exp-a-odo-win { display: inline-block; height: 1em; overflow: hidden; line-height: 1; }
        .lab-exp-a-odo-col { display: flex; flex-direction: column; will-change: transform; }
        .lab-exp-a-odo-d { display: block; height: 1em; line-height: 1; text-align: center; }

        .lab-exp-a-co {
          color: transparent; -webkit-text-stroke: 1px rgba(237,237,240,.45);
          transition: color .4s var(--ease), -webkit-text-stroke-color .4s var(--ease);
        }
        .lab-exp-a-row.is-lit .lab-exp-a-co { color: #ededf0; -webkit-text-stroke-color: rgba(237,237,240,0); }
        .lab-exp-a-card:hover .lab-exp-a-co { color: var(--accent); }
      `}</style>
    </section>
  );
}
