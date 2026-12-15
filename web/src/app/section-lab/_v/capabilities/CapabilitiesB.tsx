"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SectionHeading from "@/components/mythic/SectionHeading";
import { prefersReduced } from "@/lib/mythic/motion";

/* ------------------------------------------------------------------ */
/* content (mirrors src/components/mythic/Capabilities.tsx)            */
/* ------------------------------------------------------------------ */

type Cap = { id: string; title: string; summary: string; body: string; tags: string[] };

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

/* ------------------------------------------------------------------ */
/* graph model (static, deterministic → SSR-safe)                      */
/* ------------------------------------------------------------------ */

type Kind = "core" | "hub" | "tag";
type GNode = { id: string; kind: Kind; label: string; cap: number; tag: number; hx: number; hy: number; r: number };
type GEdge = { a: number; b: number; kind: "spine" | "ring" | "leaf" };

const VB_W = 1000;
const VB_H = 640;
const CX = 500;
const CY = 320;
const HUB_POS: Array<[number, number]> = [
  [270, 185],
  [730, 170],
  [275, 470],
  [735, 480],
];

const NODES: GNode[] = [];
const EDGES: GEdge[] = [];
const HUB_IDX: number[] = [];

NODES.push({ id: "core", kind: "core", label: "CORE", cap: -1, tag: -1, hx: CX, hy: CY, r: 15 });
CAPS.forEach((c, ci) => {
  const [hx, hy] = HUB_POS[ci];
  const hub = NODES.length;
  HUB_IDX.push(hub);
  NODES.push({ id: `hub-${c.id}`, kind: "hub", label: c.title, cap: ci, tag: -1, hx, hy, r: 24 });
  EDGES.push({ a: 0, b: hub, kind: "spine" });
  const base = Math.atan2(hy - CY, hx - CX);
  c.tags.forEach((t, ti) => {
    const ang = base + (ti - 1.5) * 0.62;
    const d = 138;
    const idx = NODES.length;
    NODES.push({
      id: `tag-${c.id}-${ti}`,
      kind: "tag",
      label: t,
      cap: ci,
      tag: ti,
      hx: Math.round(hx + Math.cos(ang) * d),
      hy: Math.round(hy + Math.sin(ang) * d * 0.82),
      r: 6,
    });
    EDGES.push({ a: hub, b: idx, kind: "leaf" });
  });
});
// ring between hubs: 01 → 02 → 04 → 03 → 01
[
  [0, 1],
  [1, 3],
  [3, 2],
  [2, 0],
].forEach(([a, b]) => EDGES.push({ a: HUB_IDX[a], b: HUB_IDX[b], kind: "ring" }));

const ADJ: number[][] = NODES.map(() => []);
EDGES.forEach((e, ei) => {
  ADJ[e.a].push(ei);
  ADJ[e.b].push(ei);
});

const PACKET_COUNT = 16;

/** is this edge part of the focused capability's cluster? */
function edgeLit(e: GEdge, cap: number | null): boolean {
  if (cap === null) return false;
  const ca = NODES[e.a].cap;
  const cb = NODES[e.b].cap;
  if (e.kind === "ring") return false;
  return ca === cap || cb === cap;
}

function nodeLit(n: GNode, cap: number | null): boolean {
  if (cap === null) return false;
  return n.cap === cap || n.kind === "core";
}

/* ------------------------------------------------------------------ */

type Sim = { x: number; y: number; vx: number; vy: number; s: number; ph: number };
type Packet = { edge: number; t: number; dir: 1 | -1; speed: number };

export default function CapabilitiesB() {
  const rootRef = useRef<HTMLElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const nodeLayerRef = useRef<SVGGElement | null>(null);
  const nodeEls = useRef<Array<SVGGElement | null>>([]);
  const edgeEls = useRef<Array<SVGLineElement | null>>([]);
  const pktEls = useRef<Array<SVGCircleElement | null>>([]);
  const trailEls = useRef<Array<SVGLineElement | null>>([]);
  const panelRef = useRef<HTMLDivElement | null>(null);

  const activeRef = useRef<number | null>(null);
  const reducedRef = useRef(false);
  const paintRef = useRef<(() => void) | null>(null);

  const [active, setActive] = useState<number | null>(null);
  const [panelCap, setPanelCap] = useState(0);
  const [reduced, setReduced] = useState(false);

  const focusCap = active !== null ? NODES[active].cap : null;
  const activeTag = active !== null ? NODES[active].tag : -1;

  const activate = useCallback((i: number | null) => {
    activeRef.current = i;
    setActive(i);
    if (i !== null && NODES[i].cap >= 0) setPanelCap(NODES[i].cap);
    // bring the hovered node to the front of the SVG paint order
    const el = i !== null ? nodeEls.current[i] : null;
    const layer = nodeLayerRef.current;
    if (el && layer && layer.lastElementChild !== el) layer.appendChild(el);
    if (reducedRef.current) paintRef.current?.();
  }, []);

  /* simulation + packets + reveal */
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg) return;

    const isReduced = prefersReduced();
    reducedRef.current = isReduced;
    setReduced(isReduced);

    const sim: Sim[] = NODES.map((n, i) => ({ x: n.hx, y: n.hy, vx: 0, vy: 0, s: 1, ph: i * 1.618 }));
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const packets: Packet[] = Array.from({ length: PACKET_COUNT }, () => ({
      edge: Math.floor(rand() * EDGES.length),
      t: rand(),
      dir: rand() > 0.5 ? 1 : -1,
      speed: 0.35 + rand() * 0.45,
    }));

    const pointer = { x: 0, y: 0, inside: false };

    const targetScale = (i: number) => {
      const a = activeRef.current;
      const cap = a !== null ? NODES[a].cap : null;
      if (a === i) return NODES[i].kind === "tag" ? 1.9 : 1.32;
      if (cap === null) return 1;
      return nodeLit(NODES[i], cap) ? 1.08 : 0.88;
    };

    const writeNodes = () => {
      for (let i = 0; i < NODES.length; i++) {
        const el = nodeEls.current[i];
        const p = sim[i];
        if (el) el.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) scale(${p.s.toFixed(3)})`);
      }
      for (let e = 0; e < EDGES.length; e++) {
        const el = edgeEls.current[e];
        if (!el) continue;
        const a = sim[EDGES[e].a];
        const b = sim[EDGES[e].b];
        el.setAttribute("x1", a.x.toFixed(1));
        el.setAttribute("y1", a.y.toFixed(1));
        el.setAttribute("x2", b.x.toFixed(1));
        el.setAttribute("y2", b.y.toFixed(1));
      }
    };

    const pickNextEdge = (node: number, from: number): number => {
      const opts = ADJ[node].filter((e) => e !== from);
      const list = opts.length ? opts : ADJ[node];
      const a = activeRef.current;
      const cap = a !== null ? NODES[a].cap : null;
      if (cap !== null && rand() < 0.75) {
        const lit = list.filter((e) => edgeLit(EDGES[e], cap));
        if (lit.length) return lit[Math.floor(rand() * lit.length)];
      }
      return list[Math.floor(rand() * list.length)];
    };

    const step = (dt: number, time: number) => {
      const a = activeRef.current;
      const cap = a !== null ? NODES[a].cap : null;
      const R = 170;

      for (let i = 0; i < NODES.length; i++) {
        const n = NODES[i];
        const p = sim[i];
        const amp = n.kind === "tag" ? 11 : n.kind === "hub" ? 6 : 3;
        const tx = n.hx + Math.sin(time * 0.45 + p.ph) * amp;
        const ty = n.hy + Math.cos(time * 0.38 + p.ph * 1.3) * amp * 0.8;
        let ax = (tx - p.x) * 8;
        let ay = (ty - p.y) * 8;

        if (pointer.inside) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const d = Math.hypot(dx, dy) || 1;
          if (i === a) {
            // hovered node leans toward the cursor
            ax += (pointer.x - p.x) * 2.2;
            ay += (pointer.y - p.y) * 2.2;
          } else if (d < R) {
            const push = (1 - d / R) * (1 - d / R) * 420;
            ax += (dx / d) * push;
            ay += (dy / d) * push;
          }
        }
        // soft pairwise separation
        for (let j = i + 1; j < NODES.length; j++) {
          const q = sim[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 3600 && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const f = ((60 - d) / 60) * 160;
            const fx = (dx / d) * f;
            const fy = (dy / d) * f;
            ax += fx;
            ay += fy;
            q.vx -= fx * dt;
            q.vy -= fy * dt;
          }
        }
        p.vx = (p.vx + ax * dt) * (1 - Math.min(1, 6 * dt));
        p.vy = (p.vy + ay * dt) * (1 - Math.min(1, 6 * dt));
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.s += (targetScale(i) - p.s) * Math.min(1, dt * 10);
      }
      writeNodes();

      for (let k = 0; k < packets.length; k++) {
        const pk = packets[k];
        const e = EDGES[pk.edge];
        const lit = edgeLit(e, cap);
        const len = Math.hypot(NODES[e.a].hx - NODES[e.b].hx, NODES[e.a].hy - NODES[e.b].hy) || 1;
        pk.t += ((pk.speed * 160) / len) * dt * (lit ? 2.1 : 1);
        if (pk.t >= 1) {
          const arrived = pk.dir === 1 ? e.b : e.a;
          const next = pickNextEdge(arrived, pk.edge);
          pk.edge = next;
          pk.dir = EDGES[next].a === arrived ? 1 : -1;
          pk.t = 0;
        }
        const ce = EDGES[pk.edge];
        const from = sim[pk.dir === 1 ? ce.a : ce.b];
        const to = sim[pk.dir === 1 ? ce.b : ce.a];
        const u = pk.t;
        const ut = Math.max(0, u - 0.14);
        const x = from.x + (to.x - from.x) * u;
        const y = from.y + (to.y - from.y) * u;
        const c = pktEls.current[k];
        const tr = trailEls.current[k];
        const isLit = edgeLit(ce, cap) ? "1" : "0";
        if (c) {
          c.setAttribute("cx", x.toFixed(1));
          c.setAttribute("cy", y.toFixed(1));
          c.setAttribute("data-lit", isLit);
        }
        if (tr) {
          tr.setAttribute("x1", (from.x + (to.x - from.x) * ut).toFixed(1));
          tr.setAttribute("y1", (from.y + (to.y - from.y) * ut).toFixed(1));
          tr.setAttribute("x2", x.toFixed(1));
          tr.setAttribute("y2", y.toFixed(1));
          tr.setAttribute("data-lit", isLit);
        }
      }
    };

    // reduced motion: static paint on demand only
    paintRef.current = () => {
      for (let i = 0; i < NODES.length; i++) sim[i].s = targetScale(i);
      writeNodes();
    };

    let raf = 0;
    let last = 0;
    let visible = false;
    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      step(dt, now / 1000);
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (raf || isReduced) return;
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    const onMove = (ev: PointerEvent) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.inside = true;
    };
    const onLeave = () => {
      pointer.inside = false;
    };

    let io: IntersectionObserver | null = null;
    if (!isReduced) {
      svg.addEventListener("pointermove", onMove);
      svg.addEventListener("pointerleave", onLeave);
      io = new IntersectionObserver(
        (entries) => {
          visible = entries.some((en) => en.isIntersecting);
          if (visible) start();
          else stop();
        },
        { rootMargin: "120px" }
      );
      io.observe(svg);
    } else {
      paintRef.current();
    }

    const ctx = gsap.context(() => {
      if (isReduced) return;
      const st = { trigger: svg, start: "top 78%", once: true };
      gsap.fromTo(
        ".lab-cap-b-edge",
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 1.4, ease: "power2.inOut", stagger: 0.025, scrollTrigger: st }
      );
      gsap.from(".lab-cap-b-inner", {
        scale: 0,
        opacity: 0,
        transformOrigin: "50% 50%",
        duration: 0.9,
        ease: "back.out(1.7)",
        stagger: { each: 0.035, from: "start" },
        scrollTrigger: st,
      });
      gsap.from(".lab-cap-b-pkts", { opacity: 0, duration: 1, delay: 1.1, scrollTrigger: st });
      gsap.from(".lab-cap-b-panel", { y: 30, opacity: 0, duration: 1, ease: "expo.out", scrollTrigger: st });
    }, root);

    return () => {
      stop();
      io?.disconnect();
      svg.removeEventListener("pointermove", onMove);
      svg.removeEventListener("pointerleave", onLeave);
      paintRef.current = null;
      ctx.revert();
    };
  }, []);

  /* panel content swap */
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || reducedRef.current) return;
    const items = panel.querySelectorAll(".lab-cap-b-swap");
    const tw = gsap.fromTo(
      items,
      { y: 14, opacity: 0, filter: "blur(4px)" },
      { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.55, ease: "expo.out", stagger: 0.05, overwrite: "auto" }
    );
    return () => {
      tw.kill();
    };
  }, [panelCap]);

  const cap = CAPS[panelCap];

  return (
    <section
      ref={rootRef}
      id="capabilities-b"
      aria-label="Capabilities"
      className={`lab-cap-b relative overflow-hidden bg-bg py-[clamp(5rem,12vh,9rem)] pad-x ${
        focusCap !== null ? "lab-cap-b-focused" : ""
      } ${reduced ? "lab-cap-b-reduced" : ""}`}
    >
      <style>{CSS}</style>

      <SectionHeading index="02" title="CAPABILITIES" sub="areas of focus" />

      <p className="mt-6 max-w-[52ch] font-mono text-[.66rem] uppercase tracking-[.18em] text-muted">
        <span className="text-accent">&#9679;</span> live system map — hover a node to trace its links
      </p>

      <div className="mt-[clamp(2rem,5vh,3.5rem)] grid grid-cols-1 gap-[clamp(1.5rem,3vw,3rem)] lg:grid-cols-[minmax(0,1fr)_minmax(18rem,26rem)] lg:items-center">
        {/* ---------------- graph ---------------- */}
        <div className="lab-cap-b-stage relative rounded-[1.25rem] border border-line bg-bg-soft/60">
          <div className="pointer-events-none absolute left-4 top-3 flex gap-4 font-mono text-[.56rem] uppercase tracking-[.2em] text-faint">
            <span>nodes {NODES.length}</span>
            <span>links {EDGES.length}</span>
            <span>packets {reduced ? 0 : PACKET_COUNT}</span>
          </div>
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            className="block h-auto w-full touch-manipulation select-none"
            role="group"
            aria-label="Capabilities system graph"
            onPointerLeave={() => activate(null)}
          >
            <defs>
              <pattern id="lab-cap-b-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M40 0H0V40" fill="none" stroke="rgba(255,255,255,0.035)" strokeWidth="1" />
              </pattern>
              <radialGradient id="lab-cap-b-halo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#ccff3d" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#ccff3d" stopOpacity="0" />
              </radialGradient>
              <filter id="lab-cap-b-glow" x="-200%" y="-200%" width="500%" height="500%">
                <feGaussianBlur stdDeviation="3" result="b" />
                <feMerge>
                  <feMergeNode in="b" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <rect width={VB_W} height={VB_H} fill="url(#lab-cap-b-grid)" />

            {/* edges */}
            <g>
              {EDGES.map((e, ei) => {
                const a = NODES[e.a];
                const b = NODES[e.b];
                return (
                  <line
                    key={ei}
                    ref={(el) => {
                      edgeEls.current[ei] = el;
                    }}
                    className={`lab-cap-b-edge lab-cap-b-edge--${e.kind} ${edgeLit(e, focusCap) ? "is-lit" : ""}`}
                    x1={a.hx}
                    y1={a.hy}
                    x2={b.hx}
                    y2={b.hy}
                    pathLength={1}
                  />
                );
              })}
            </g>

            {/* packets */}
            <g className="lab-cap-b-pkts" aria-hidden="true">
              {Array.from({ length: PACKET_COUNT }, (_, k) => (
                <g key={k}>
                  <line
                    ref={(el) => {
                      trailEls.current[k] = el;
                    }}
                    className="lab-cap-b-trail"
                    x1={CX}
                    y1={CY}
                    x2={CX}
                    y2={CY}
                  />
                  <circle
                    ref={(el) => {
                      pktEls.current[k] = el;
                    }}
                    className="lab-cap-b-pkt"
                    cx={CX}
                    cy={CY}
                    r={2.6}
                    filter="url(#lab-cap-b-glow)"
                  />
                </g>
              ))}
            </g>

            {/* nodes */}
            <g ref={nodeLayerRef}>
              {NODES.map((n, i) => {
                const lit = nodeLit(n, focusCap);
                const isActive = active === i;
                const interactive = n.kind !== "core";
                const label =
                  n.kind === "hub"
                    ? `${CAPS[n.cap].id} ${n.label}: ${CAPS[n.cap].summary}`
                    : n.kind === "tag"
                      ? `${n.label}, part of ${CAPS[n.cap].title}`
                      : undefined;
                return (
                  <g
                    key={n.id}
                    ref={(el) => {
                      nodeEls.current[i] = el;
                    }}
                    transform={`translate(${n.hx} ${n.hy})`}
                    className={`lab-cap-b-node lab-cap-b-node--${n.kind} ${lit ? "is-lit" : ""} ${
                      isActive ? "is-active" : ""
                    }`}
                    {...(interactive
                      ? {
                          role: "button",
                          tabIndex: 0,
                          "aria-label": label,
                          "aria-pressed": isActive,
                          onPointerEnter: () => activate(i),
                          onFocus: () => activate(i),
                          onBlur: () => activate(null),
                          onClick: () => activate(i),
                          onKeyDown: (ev: KeyboardEvent) => {
                            if (ev.key === "Escape") activate(null);
                          },
                        }
                      : { "aria-hidden": true })}
                  >
                    <g className="lab-cap-b-inner">
                      {n.kind === "hub" && (
                        <>
                          <circle r={n.r * 2.6} fill="url(#lab-cap-b-halo)" className="lab-cap-b-halo" />
                          <circle r={n.r + 9} className="lab-cap-b-pulse" />
                        </>
                      )}
                      {n.kind === "core" && <circle r={n.r + 14} className="lab-cap-b-core-ring" />}
                      <circle r={n.kind === "tag" ? 14 : n.r + 6} className="lab-cap-b-hit" />
                      <circle r={n.r} className="lab-cap-b-dot" />
                      {n.kind === "hub" && (
                        <>
                          <text className="lab-cap-b-id" textAnchor="middle" dy="0.35em">
                            {CAPS[n.cap].id}
                          </text>
                          <text className="lab-cap-b-title" textAnchor="middle" y={n.r + 26}>
                            {n.label}
                          </text>
                        </>
                      )}
                      {n.kind === "core" && (
                        <text className="lab-cap-b-core-label" textAnchor="middle" y={n.r + 30}>
                          SYS / 02
                        </text>
                      )}
                      {n.kind === "tag" && (
                        <text className="lab-cap-b-tag" textAnchor="middle" y={20}>
                          {n.label}
                        </text>
                      )}
                    </g>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>

        {/* ---------------- detail panel ---------------- */}
        <aside
          className="lab-cap-b-panel relative rounded-[1.25rem] border border-line bg-surface/70 p-[clamp(1.25rem,2.5vw,2rem)] backdrop-blur"
          aria-live="polite"
        >
          <div ref={panelRef} key={cap.id}>
            <div className="lab-cap-b-swap flex items-center justify-between font-mono text-[.6rem] uppercase tracking-[.2em] text-muted">
              <span>
                node <span className="text-accent">{cap.id}</span> / 04
              </span>
              <span className="flex items-center gap-2">
                <span className={`lab-cap-b-led ${focusCap !== null ? "is-on" : ""}`} />
                {focusCap !== null ? "tracing" : "idle"}
              </span>
            </div>
            <h3 className="lab-cap-b-swap mt-5 font-display text-[clamp(1.6rem,3vw,2.4rem)] font-bold leading-[1.02] tracking-[-.03em] text-text">
              {cap.title}
            </h3>
            <p className="lab-cap-b-swap mt-3 font-mono text-[.62rem] uppercase tracking-[.16em] text-accent/80">
              {cap.summary}
            </p>
            <p className="lab-cap-b-swap mt-5 text-[clamp(.92rem,1.1vw,1.02rem)] leading-relaxed text-muted">{cap.body}</p>
            <ul className="lab-cap-b-swap mt-6 flex flex-wrap gap-2">
              {cap.tags.map((t, ti) => {
                const on = focusCap === panelCap && activeTag === ti;
                return (
                  <li
                    key={t}
                    className={`rounded-full border px-3 py-1 font-mono text-[.6rem] uppercase tracking-[.14em] transition-colors duration-300 ${
                      on ? "border-accent bg-accent/10 text-accent" : "border-line text-muted"
                    }`}
                  >
                    {t}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* quick switcher (also the touch / no-hover path) */}
          <div className="mt-7 grid grid-cols-4 gap-1.5 border-t border-line pt-4">
            {CAPS.map((c, ci) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setPanelCap(ci)}
                onPointerEnter={() => activate(HUB_IDX[ci])}
                onPointerLeave={() => activate(null)}
                className={`rounded-md py-2 font-mono text-[.62rem] tracking-[.16em] transition-colors duration-300 ${
                  ci === panelCap ? "bg-accent text-bg" : "text-muted hover:text-text"
                }`}
                aria-label={c.title}
                aria-pressed={ci === panelCap}
              >
                {c.id}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const CSS = `
.lab-cap-b-edge {
  stroke: rgba(255,255,255,0.12);
  stroke-width: 1;
  stroke-dasharray: 1;
  transition: stroke .35s cubic-bezier(.22,1,.36,1), stroke-width .35s, opacity .35s;
}
.lab-cap-b-edge--spine { stroke: rgba(255,255,255,0.18); stroke-width: 1.4; }
.lab-cap-b-edge--ring { stroke: rgba(124,92,255,0.28); }
.lab-cap-b-focused .lab-cap-b-edge { opacity: .35; }
.lab-cap-b-focused .lab-cap-b-edge.is-lit { opacity: 1; stroke: #ccff3d; stroke-width: 1.6; }

.lab-cap-b-trail { stroke: rgba(204,255,61,.45); stroke-width: 1.6; stroke-linecap: round; }
.lab-cap-b-pkt { fill: #ccff3d; }
.lab-cap-b-trail[data-lit="0"], .lab-cap-b-pkt[data-lit="0"] { opacity: .75; }
.lab-cap-b-focused .lab-cap-b-trail[data-lit="0"], .lab-cap-b-focused .lab-cap-b-pkt[data-lit="0"] { opacity: .18; }
.lab-cap-b-pkt[data-lit="1"] { fill: #f4ffd0; }
.lab-cap-b-trail[data-lit="1"] { stroke: rgba(204,255,61,.9); stroke-width: 2.2; }
.lab-cap-b-reduced .lab-cap-b-pkts { display: none; }

.lab-cap-b-node { cursor: pointer; outline: none; }
.lab-cap-b-node--core { cursor: default; }
.lab-cap-b-hit { fill: transparent; }
.lab-cap-b-dot { transition: fill .3s, stroke .3s, opacity .3s; }
.lab-cap-b-node--hub .lab-cap-b-dot { fill: #0e0e12; stroke: rgba(255,255,255,.35); stroke-width: 1.2; }
.lab-cap-b-node--tag .lab-cap-b-dot { fill: #8a8a93; }
.lab-cap-b-node--core .lab-cap-b-dot { fill: #ccff3d; }
.lab-cap-b-core-ring { fill: none; stroke: rgba(204,255,61,.35); stroke-dasharray: 3 5; }
.lab-cap-b-pulse { fill: none; stroke: rgba(204,255,61,.25); transform-box: fill-box; transform-origin: center;
  animation: lab-cap-b-pulse 3.2s cubic-bezier(.22,1,.36,1) infinite; }
.lab-cap-b-halo { opacity: 0; transition: opacity .4s; }
.lab-cap-b-node.is-lit .lab-cap-b-halo { opacity: .6; }
.lab-cap-b-node.is-active .lab-cap-b-halo { opacity: 1; }
.lab-cap-b-node--hub.is-lit .lab-cap-b-dot,
.lab-cap-b-node--hub.is-active .lab-cap-b-dot { stroke: #ccff3d; stroke-width: 1.6; }
.lab-cap-b-node--tag.is-lit .lab-cap-b-dot { fill: #ccff3d; }
.lab-cap-b-node--tag.is-active .lab-cap-b-dot { fill: #f4ffd0; }
.lab-cap-b-focused .lab-cap-b-node:not(.is-lit) { opacity: .32; }
.lab-cap-b-node { transition: opacity .35s cubic-bezier(.22,1,.36,1); }
.lab-cap-b-node:focus-visible .lab-cap-b-hit { stroke: #ccff3d; stroke-width: 1.5; stroke-dasharray: 2 3; }

.lab-cap-b-id { font-family: var(--font-mono), ui-monospace, monospace; font-size: 12px; fill: #ededf0; letter-spacing: .08em; pointer-events: none; }
.lab-cap-b-title { font-family: var(--font-display), ui-sans-serif, sans-serif; font-weight: 700; font-size: 17px; fill: #ededf0; letter-spacing: -.01em; pointer-events: none; }
.lab-cap-b-tag { font-family: var(--font-mono), ui-monospace, monospace; font-size: 10.5px; fill: #8a8a93; letter-spacing: .1em; text-transform: uppercase; pointer-events: none; transition: fill .3s; }
.lab-cap-b-node.is-lit .lab-cap-b-tag { fill: #ededf0; }
.lab-cap-b-node.is-active .lab-cap-b-tag { fill: #ccff3d; }
.lab-cap-b-core-label { font-family: var(--font-mono), ui-monospace, monospace; font-size: 10px; fill: #54545c; letter-spacing: .24em; }

.lab-cap-b-led { display: inline-block; width: 6px; height: 6px; border-radius: 999px; background: #54545c; transition: background .3s, box-shadow .3s; }
.lab-cap-b-led.is-on { background: #ccff3d; box-shadow: 0 0 10px #ccff3d; }

@keyframes lab-cap-b-pulse {
  0% { transform: scale(.85); opacity: .9; }
  100% { transform: scale(1.7); opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .lab-cap-b-pulse { animation: none; opacity: .4; }
  .lab-cap-b-edge, .lab-cap-b-node, .lab-cap-b-dot, .lab-cap-b-halo, .lab-cap-b-tag { transition: none; }
}
`;
