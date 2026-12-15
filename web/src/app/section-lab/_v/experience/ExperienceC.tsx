"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/* ------------------------------------------------------------------ */
/*  Data: real roles from components/mythic/Experience.tsx, re-cast   */
/*  as a git history (newest on top, like `git log --graph`).         */
/* ------------------------------------------------------------------ */

const C_MAIN = "#ccff3d";
const C_DELIVO = "#7c5cff";
const C_TRADYON = "#ff5c7c";

type DiffKind = "+" | "-" | " " | "@" | "#";
type DiffLine = { k: DiffKind; text: string };

type Anchor = "top" | "node" | "curve";
type Seg = { lane: number; from: Anchor; to: "node" | "bottom"; color: string };
type Curve = { from: number; to: number; color: string };

type Commit = {
  hash: string;
  lane: number;
  kind: "commit" | "merge" | "root";
  color: string;
  refs?: string[];
  subject: string;
  date: string;
  file: string;
  segs: Seg[];
  curve?: Curve;
  diff: DiffLine[];
};

const through = (lane: number, color: string): Seg => ({ lane, from: "top", to: "bottom", color });

const COMMITS: Commit[] = [
  {
    hash: "7f3a9c2",
    lane: 0,
    kind: "merge",
    color: C_TRADYON,
    refs: ["HEAD -> main"],
    subject: "Merge branch 'tradyon' — Software Engineer @ Tradyon",
    date: "Jul 2025",
    file: "roles/tradyon.md",
    segs: [
      { lane: 0, from: "node", to: "bottom", color: C_MAIN },
      { lane: 1, from: "curve", to: "bottom", color: C_TRADYON },
    ],
    curve: { from: 0, to: 1, color: C_TRADYON },
    diff: [
      { k: "@", text: "@@ Software Engineer · Tradyon · Bengaluru, India · May 2025 — Jul 2025 @@" },
      { k: "#", text: "# Cross-platform AI chatbot: Next.js web app + React Native mobile app." },
      { k: "+", text: "Built agentic workflows in Dify that orchestrated LLM calls against BigQuery-backed global trade data." },
      { k: "+", text: "Enabled rich responses with text, charts and graphs by wiring workflows into the app's data layer." },
      { k: "+", text: "Shipped production features and fixes across web and mobile without sacrificing code quality." },
      { k: "-", text: "UX and reliability gaps across web + mobile" },
      { k: " ", text: "stack: Next.js · React Native · Dify · BigQuery · LLM" },
    ],
  },
  {
    hash: "c41e08b",
    lane: 1,
    kind: "commit",
    color: C_TRADYON,
    subject: "feat(ai): agentic Dify workflows over BigQuery trade data",
    date: "Jun 2025",
    file: "workflows/dify.agent.yml",
    segs: [through(0, C_MAIN), through(1, C_TRADYON)],
    diff: [
      { k: "@", text: "@@ orchestration layer @@" },
      { k: "+", text: "agentic workflows in Dify orchestrating LLM calls" },
      { k: "+", text: "grounded against BigQuery-backed global trade data" },
      { k: " ", text: "tags: Dify · BigQuery · LLM" },
    ],
  },
  {
    hash: "9b20d7e",
    lane: 1,
    kind: "commit",
    color: C_TRADYON,
    subject: "feat(chat): rich responses — text, charts, graphs",
    date: "Jun 2025",
    file: "app/chat/response.tsx",
    segs: [through(0, C_MAIN), through(1, C_TRADYON)],
    diff: [
      { k: "@", text: "@@ data layer -> UI @@" },
      { k: "+", text: "wired workflows into the app's data layer" },
      { k: "+", text: "responses render as text, charts and graphs" },
      { k: "-", text: "text-only answers" },
    ],
  },
  {
    hash: "e5d6f11",
    lane: 1,
    kind: "commit",
    color: C_TRADYON,
    refs: ["tradyon"],
    subject: "feat: end-to-end features for Next.js web + React Native mobile",
    date: "May 2025",
    file: "apps/{web,mobile}",
    segs: [through(0, C_MAIN), { lane: 1, from: "top", to: "node", color: C_TRADYON }],
    curve: { from: 1, to: 0, color: C_TRADYON },
    diff: [
      { k: "@", text: "@@ checkout -b tradyon · Bengaluru @@" },
      { k: "+", text: "shipped end-to-end features on web (Next.js) and mobile (React Native)" },
      { k: "+", text: "improved UX and reliability on both platforms" },
      { k: "-", text: "slow iteration loop — replaced with a fast ship cycle" },
    ],
  },
  {
    hash: "2ad9b40",
    lane: 0,
    kind: "merge",
    color: C_DELIVO,
    subject: "Merge branch 'delivo' — Founding Engineer @ Delivo",
    date: "Feb 2025",
    file: "roles/delivo.md",
    segs: [through(0, C_MAIN), { lane: 1, from: "curve", to: "bottom", color: C_DELIVO }],
    curve: { from: 0, to: 1, color: C_DELIVO },
    diff: [
      { k: "@", text: "@@ Founding Engineer · Delivo · Mumbai, India · Jan 2023 — Feb 2025 @@" },
      { k: "#", text: "# Logistics platform for international shipping. Owned the stack end to end." },
      { k: "+", text: "Designed the platform architecture and core operational workflows from zero." },
      { k: "+", text: "Built the client and warehouse dashboards that ran daily shipping operations." },
      { k: "+", text: "Integrated third-party systems and kept everything compliant with international shipping regulations." },
      { k: "-", text: "messy, regulation-heavy operations run by hand" },
      { k: " ", text: "tags: Architecture · Dashboards · Integrations · Logistics" },
    ],
  },
  {
    hash: "51c7ea3",
    lane: 1,
    kind: "commit",
    color: C_DELIVO,
    subject: "feat(integrations): third-party systems + intl shipping compliance",
    date: "2024",
    file: "services/integrations/*",
    segs: [through(0, C_MAIN), through(1, C_DELIVO)],
    diff: [
      { k: "@", text: "@@ external systems @@" },
      { k: "+", text: "integrated third-party systems into the platform" },
      { k: "+", text: "compliance with international shipping regulations baked in" },
      { k: "-", text: "regulation handled as an afterthought" },
    ],
  },
  {
    hash: "a83f2d9",
    lane: 1,
    kind: "commit",
    color: C_DELIVO,
    subject: "feat(ops): client + warehouse dashboards",
    date: "2023",
    file: "apps/dashboards/*",
    segs: [through(0, C_MAIN), through(1, C_DELIVO)],
    diff: [
      { k: "@", text: "@@ daily operations @@" },
      { k: "+", text: "client dashboard" },
      { k: "+", text: "warehouse dashboard" },
      { k: "+", text: "software a team could run their whole day on" },
    ],
  },
  {
    hash: "0e19b6c",
    lane: 1,
    kind: "commit",
    color: C_DELIVO,
    refs: ["delivo"],
    subject: "feat(core): platform architecture + operational workflows from zero",
    date: "Jan 2023",
    file: "ARCHITECTURE.md",
    segs: [through(0, C_MAIN), { lane: 1, from: "top", to: "node", color: C_DELIVO }],
    curve: { from: 1, to: 0, color: C_DELIVO },
    diff: [
      { k: "@", text: "@@ checkout -b delivo · Mumbai @@" },
      { k: "+", text: "platform architecture, designed from zero" },
      { k: "+", text: "core operational workflows" },
      { k: "-", text: "blank repo" },
    ],
  },
  {
    hash: "0000001",
    lane: 0,
    kind: "root",
    color: C_MAIN,
    subject: "Initial commit",
    date: "",
    file: "README.md",
    segs: [{ lane: 0, from: "top", to: "node", color: C_MAIN }],
    diff: [
      { k: "@", text: "@@ -0,0 +1 @@" },
      { k: "+", text: "git init career" },
    ],
  },
];

/* geometry of the graph gutter */
const LANE_X = [18, 46];
const GUTTER_W = 66;
const NODE_Y = 27;
const CURVE_H = 30;

function stat(diff: DiffLine[]) {
  let add = 0;
  let del = 0;
  for (const l of diff) {
    if (l.k === "+") add++;
    else if (l.k === "-") del++;
  }
  return { add, del };
}

/* ------------------------------------------------------------------ */
/*  Typewriter diff                                                   */
/* ------------------------------------------------------------------ */

function DiffBody({ lines, instant, file }: { lines: DiffLine[]; instant: boolean; file: string }) {
  const total = useMemo(() => lines.reduce((n, l) => n + l.text.length + 1, 0), [lines]);
  const [n, setN] = useState(instant ? total : 0);

  useEffect(() => {
    if (instant) {
      setN(total);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const cps = 260;
    const tick = (t: number) => {
      const v = Math.min(total, Math.floor(((t - start) / 1000) * cps));
      setN(v);
      if (v < total) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [instant, total]);

  let offset = 0;
  const done = n >= total;

  return (
    <div className="lab-exp-c-diff" aria-live="polite">
      <div className="lab-exp-c-diffhead">
        <span>diff --git a/{file} b/{file}</span>
      </div>
      <div aria-hidden="true">
        {lines.map((l, i) => {
          const start = offset;
          offset += l.text.length + 1;
          if (start > n) return null;
          const shown = l.text.slice(0, Math.max(0, n - start));
          const typing = !done && n >= start && n < start + l.text.length + 1;
          const prefix = l.k === "@" || l.k === "#" ? "" : l.k === " " ? " " : l.k;
          return (
            <div key={i} className={`lab-exp-c-dl lab-exp-c-dl-${kindClass(l.k)}`}>
              <span className="lab-exp-c-dlno">{i + 1}</span>
              <span className="lab-exp-c-dlpre">{prefix}</span>
              <span className="lab-exp-c-dltext">
                {shown}
                {typing && <span className="lab-exp-c-caret" />}
              </span>
            </div>
          );
        })}
      </div>
      {/* full text for screen readers, no typewriter */}
      <ul className="lab-exp-c-sr">
        {lines.map((l, i) => (
          <li key={i}>
            {l.k === "+" ? "Added: " : l.k === "-" ? "Removed: " : ""}
            {l.text}
          </li>
        ))}
      </ul>
    </div>
  );
}

function kindClass(k: DiffKind) {
  switch (k) {
    case "+":
      return "add";
    case "-":
      return "del";
    case "@":
      return "hunk";
    case "#":
      return "cmt";
    default:
      return "ctx";
  }
}

/* ------------------------------------------------------------------ */
/*  Graph gutter for one row                                          */
/* ------------------------------------------------------------------ */

function Gutter({ c }: { c: Commit }) {
  const nodeX = LANE_X[c.lane];
  return (
    <div className="lab-exp-c-gutter" aria-hidden="true" style={{ width: GUTTER_W }}>
      {c.segs.map((s, i) => {
        const top = s.from === "top" ? 0 : s.from === "node" ? NODE_Y : NODE_Y + CURVE_H;
        const style: React.CSSProperties = {
          left: LANE_X[s.lane] - 1,
          top,
          bottom: s.to === "bottom" ? 0 : undefined,
          height: s.to === "node" ? NODE_Y - top : undefined,
          background: s.color,
          boxShadow: `0 0 8px ${s.color}55`,
        };
        return <span key={i} className="lab-exp-c-seg" style={style} />;
      })}
      {c.curve && (
        <svg
          className="lab-exp-c-curve"
          width={GUTTER_W}
          height={CURVE_H}
          style={{ top: NODE_Y }}
          viewBox={`0 0 ${GUTTER_W} ${CURVE_H}`}
        >
          <path
            d={`M ${LANE_X[c.curve.from]} 0 C ${LANE_X[c.curve.from]} ${CURVE_H * 0.62}, ${LANE_X[c.curve.to]} ${
              CURVE_H * 0.38
            }, ${LANE_X[c.curve.to]} ${CURVE_H}`}
            pathLength={1}
            stroke={c.curve.color}
            strokeWidth={2}
            fill="none"
            style={{ filter: `drop-shadow(0 0 4px ${c.curve.color}88)` }}
          />
        </svg>
      )}
      <span
        className={`lab-exp-c-node lab-exp-c-node-${c.kind}`}
        style={{ left: nodeX, top: NODE_Y, ["--lab-exp-c-col" as string]: c.color } as React.CSSProperties}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Section                                                           */
/* ------------------------------------------------------------------ */

export default function ExperienceC() {
  const rootRef = useRef<HTMLElement>(null);
  const rowRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hoverRef = useRef(false);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  activeRef.current = active;
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const [reduced, setReduced] = useState(false);

  const toggle = useCallback((i: number) => {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }, []);

  /* reduced-motion preference */
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* scroll-triggered draw-in of the commit graph */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const rows = gsap.utils.toArray<HTMLElement>(".lab-exp-c-row", root);
      const tl = gsap.timeline({
        defaults: { ease: "power2.out" },
        scrollTrigger: { trigger: root.querySelector(".lab-exp-c-log"), start: "top 75%", once: true },
      });

      tl.from(root.querySelector(".lab-exp-c-cmd"), { clipPath: "inset(0 100% 0 0)", duration: 0.7, ease: "steps(28)" }, 0);

      rows.forEach((row, i) => {
        const at = 0.35 + i * 0.16;
        const segs = row.querySelectorAll(".lab-exp-c-seg");
        const path = row.querySelector(".lab-exp-c-curve path");
        const node = row.querySelector(".lab-exp-c-node");
        const body = row.querySelectorAll(".lab-exp-c-anim");
        if (segs.length) tl.from(segs, { scaleY: 0, transformOrigin: "50% 0%", duration: 0.32, ease: "none" }, at);
        if (path) tl.fromTo(path, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.3 }, at + 0.06);
        if (node) tl.from(node, { scale: 0, duration: 0.4, ease: "back.out(3)" }, at);
        if (body.length) tl.from(body, { autoAlpha: 0, x: -14, duration: 0.45, stagger: 0.04 }, at + 0.04);
      });

      tl.from(root.querySelector(".lab-exp-c-foot"), { autoAlpha: 0, y: 8, duration: 0.4 }, ">-0.1");
    }, root);

    return () => ctx.revert();
  }, []);

  /* keyboard navigation — only while the section is hovered or has focus */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const onEnter = () => (hoverRef.current = true);
    const onLeave = () => (hoverRef.current = false);
    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointerleave", onLeave);

    const onKey = (e: KeyboardEvent) => {
      const focused = root.contains(document.activeElement);
      if (!focused && !hoverRef.current) return;
      const tag = (document.activeElement as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const move = (dir: number) => {
        e.preventDefault();
        const next = Math.max(0, Math.min(COMMITS.length - 1, activeRef.current + dir));
        activeRef.current = next;
        setActive(next);
        if (focused) rowRefs.current[next]?.focus();
      };

      switch (e.key) {
        case "ArrowDown":
        case "j":
          move(1);
          break;
        case "ArrowUp":
        case "k":
          move(-1);
          break;
        case "Enter":
        case " ":
          if (focused) return; // native button handles it
          e.preventDefault();
          toggle(activeRef.current);
          break;
        case "Escape":
          setOpen(new Set());
          break;
        default:
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointerleave", onLeave);
    };
  }, [toggle]);

  const totals = useMemo(
    () => COMMITS.reduce((a, c) => { const s = stat(c.diff); return { add: a.add + s.add, del: a.del + s.del }; }, { add: 0, del: 0 }),
    []
  );

  return (
    <section
      ref={rootRef}
      aria-label="Experience — commit history"
      className="lab-exp-c relative pad-x py-[clamp(3rem,10vh,8rem)]"
    >
      <header className="mb-8 flex flex-col gap-3 md:mb-12">
        <span className="font-mono text-[.68rem] uppercase tracking-[.22em] text-faint">03 / Experience</span>
        <h2 className="font-display text-[clamp(2.1rem,5vw,4rem)] font-bold leading-[1] tracking-[-.03em]">
          Where I’ve shipped<span style={{ color: C_MAIN }}>.</span>
        </h2>
        <p className="max-w-[52ch] text-[clamp(.92rem,1.2vw,1.02rem)] leading-relaxed text-muted">
          Read it like any repo: each role is a branch, each merge is a role shipped. Click a commit to see the diff.
        </p>
      </header>

      <div className="lab-exp-c-term">
        <div className="lab-exp-c-bar">
          <span className="lab-exp-c-dot" style={{ background: C_TRADYON }} />
          <span className="lab-exp-c-dot" style={{ background: "#f5c542" }} />
          <span className="lab-exp-c-dot" style={{ background: C_MAIN }} />
          <span className="ml-3 truncate font-mono text-[.66rem] tracking-[.12em] text-faint">~/udayps/career — zsh</span>
        </div>

        <div className="lab-exp-c-cmd font-mono text-[.78rem] md:text-[.84rem]">
          <span style={{ color: C_MAIN }}>❯</span> git log --graph --decorate --all <span className="text-faint">career</span>
        </div>

        <ol className="lab-exp-c-log" role="list">
          {COMMITS.map((c, i) => {
            const isOpen = open.has(i);
            const isActive = active === i;
            const s = stat(c.diff);
            return (
              <li key={c.hash} className={`lab-exp-c-row${isActive ? " is-active" : ""}${isOpen ? " is-open" : ""}`} style={{ ["--lab-exp-c-col" as string]: c.color } as React.CSSProperties}>
                <Gutter c={c} />
                <div className="lab-exp-c-main">
                  <button
                    ref={(el) => {
                      rowRefs.current[i] = el;
                    }}
                    type="button"
                    className="lab-exp-c-head"
                    aria-expanded={isOpen}
                    onClick={() => {
                      setActive(i);
                      toggle(i);
                    }}
                    onFocus={() => setActive(i)}
                    onMouseEnter={() => setActive(i)}
                    data-cursor="hover"
                  >
                    <span className="lab-exp-c-hash lab-exp-c-anim">{c.hash}</span>
                    {c.refs?.map((r) => (
                      <span key={r} className="lab-exp-c-ref lab-exp-c-anim">
                        ({r})
                      </span>
                    ))}
                    <span className="lab-exp-c-subj lab-exp-c-anim">{c.subject}</span>
                    <span className="lab-exp-c-meta lab-exp-c-anim">
                      {c.date && <span className="text-faint">{c.date}</span>}
                      <span className="lab-exp-c-add">+{s.add}</span>
                      {s.del > 0 && <span className="lab-exp-c-del">−{s.del}</span>}
                      <span className="lab-exp-c-chev" aria-hidden="true">
                        {isOpen ? "▾" : "▸"}
                      </span>
                    </span>
                  </button>
                  {isOpen && <DiffBody lines={c.diff} instant={reduced} file={c.file} />}
                </div>
              </li>
            );
          })}
        </ol>

        <div className="lab-exp-c-foot font-mono text-[.66rem] tracking-[.1em] text-faint">
          <span>
            {COMMITS.length} commits · 2 branches merged · <span className="lab-exp-c-add">+{totals.add}</span>{" "}
            <span className="lab-exp-c-del">−{totals.del}</span> · 0 conflicts
          </span>
          <span className="hidden md:inline">
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate · <kbd>⏎</kbd> diff · <kbd>esc</kbd> close
          </span>
        </div>
      </div>

      <style>{`
        .lab-exp-c-term {
          position: relative;
          border: 1px solid rgba(255,255,255,.09);
          background: linear-gradient(180deg, rgba(23,23,28,.85), rgba(12,12,15,.92));
          border-radius: 10px;
          overflow: hidden;
          box-shadow: 0 30px 80px -40px rgba(0,0,0,.8), inset 0 1px 0 rgba(255,255,255,.04);
        }
        .lab-exp-c-term::after {
          content: ""; position: absolute; inset: 0; pointer-events: none;
          background: repeating-linear-gradient(180deg, rgba(255,255,255,.018) 0 1px, transparent 1px 3px);
        }
        .lab-exp-c-bar { display: flex; align-items: center; gap: 7px; padding: 11px 14px; border-bottom: 1px solid rgba(255,255,255,.06); }
        .lab-exp-c-dot { width: 9px; height: 9px; border-radius: 50%; opacity: .75; }
        .lab-exp-c-cmd { padding: 16px 18px 10px; color: #ededf0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .lab-exp-c-log { list-style: none; margin: 0; padding: 4px 8px 8px 4px; }

        .lab-exp-c-row { position: relative; display: flex; min-height: 54px; border-radius: 6px; transition: background-color .25s ease; }
        .lab-exp-c-row.is-active { background: linear-gradient(90deg, color-mix(in srgb, var(--lab-exp-c-col) 9%, transparent), transparent 70%); }
        .lab-exp-c-row.is-active::before {
          content: ""; position: absolute; left: ${GUTTER_W}px; top: 12px; height: 30px; width: 2px; border-radius: 2px;
          background: var(--lab-exp-c-col); box-shadow: 0 0 12px var(--lab-exp-c-col);
        }

        .lab-exp-c-gutter { position: relative; flex: none; align-self: stretch; }
        .lab-exp-c-seg { position: absolute; width: 2px; border-radius: 1px; opacity: .85; }
        .lab-exp-c-curve { position: absolute; left: 0; overflow: visible; }
        .lab-exp-c-node {
          position: absolute; width: 11px; height: 11px; border-radius: 50%;
          transform: translate(-50%, -50%);
          background: #0d0d10; border: 2px solid var(--lab-exp-c-col);
          transition: box-shadow .3s ease, background-color .3s ease, transform .3s cubic-bezier(.22,1,.36,1);
          z-index: 1;
        }
        .lab-exp-c-node-merge { width: 15px; height: 15px; background: var(--lab-exp-c-col); border-color: #ccff3d; }
        .lab-exp-c-node-root { border-radius: 2px; border-color: #ccff3d; }
        .lab-exp-c-row.is-active .lab-exp-c-node,
        .lab-exp-c-row:hover .lab-exp-c-node {
          background: var(--lab-exp-c-col);
          box-shadow: 0 0 0 4px color-mix(in srgb, var(--lab-exp-c-col) 22%, transparent), 0 0 18px var(--lab-exp-c-col);
          transform: translate(-50%, -50%) scale(1.15);
        }

        .lab-exp-c-main { flex: 1; min-width: 0; padding: 0 6px 0 12px; }
        .lab-exp-c-head {
          display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; width: 100%;
          text-align: left; padding: 17px 4px 14px; background: none; border: 0; color: inherit; cursor: pointer;
          font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: .8rem;
          outline: none;
        }
        .lab-exp-c-head:focus-visible { box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--lab-exp-c-col) 60%, transparent); border-radius: 4px; }
        .lab-exp-c-hash { color: #f5c542; letter-spacing: .04em; }
        .lab-exp-c-ref { color: #5ce1ff; font-weight: 600; }
        .lab-exp-c-subj { color: rgba(237,237,240,.78); flex: 1 1 22ch; min-width: 0; transition: color .25s ease, text-shadow .25s ease; }
        .lab-exp-c-row.is-active .lab-exp-c-subj { color: #ededf0; text-shadow: 0 0 18px color-mix(in srgb, var(--lab-exp-c-col) 45%, transparent); }
        .lab-exp-c-row:has(.lab-exp-c-node-merge) .lab-exp-c-subj { font-weight: 600; }
        .lab-exp-c-meta { display: inline-flex; gap: 10px; margin-left: auto; font-size: .7rem; white-space: nowrap; }
        .lab-exp-c-add { color: #4ade80; }
        .lab-exp-c-del { color: #ff5c7c; }
        .lab-exp-c-chev { color: var(--lab-exp-c-col); width: 1ch; }

        .lab-exp-c-diff {
          margin: 0 0 16px; border: 1px solid rgba(255,255,255,.07); border-left: 2px solid var(--lab-exp-c-col);
          border-radius: 4px; background: rgba(0,0,0,.35); overflow: hidden;
          font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); font-size: .76rem; line-height: 1.65;
          animation: lab-exp-c-in .35s cubic-bezier(.22,1,.36,1) both;
        }
        @keyframes lab-exp-c-in { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
        .lab-exp-c-diffhead { padding: 7px 12px; color: rgba(237,237,240,.45); border-bottom: 1px solid rgba(255,255,255,.06); font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .lab-exp-c-dl { display: grid; grid-template-columns: 2.4em 1.4em 1fr; padding: 1px 12px 1px 0; }
        .lab-exp-c-dlno { color: rgba(237,237,240,.22); text-align: right; padding-right: .8em; user-select: none; }
        .lab-exp-c-dlpre { user-select: none; }
        .lab-exp-c-dltext { white-space: pre-wrap; word-break: break-word; }
        .lab-exp-c-dl-add { background: rgba(74,222,128,.07); color: #b7f5cc; }
        .lab-exp-c-dl-add .lab-exp-c-dlpre { color: #4ade80; }
        .lab-exp-c-dl-del { background: rgba(255,92,124,.08); color: #ffb3c2; }
        .lab-exp-c-dl-del .lab-exp-c-dlpre { color: #ff5c7c; }
        .lab-exp-c-dl-del .lab-exp-c-dltext { text-decoration: line-through; text-decoration-color: rgba(255,92,124,.5); }
        .lab-exp-c-dl-hunk { color: #5ce1ff; background: rgba(92,225,255,.05); }
        .lab-exp-c-dl-cmt { color: rgba(237,237,240,.5); font-style: italic; }
        .lab-exp-c-dl-ctx { color: rgba(237,237,240,.62); }
        .lab-exp-c-caret { display: inline-block; width: .55em; height: 1.05em; margin-left: 1px; vertical-align: -.18em; background: var(--lab-exp-c-col); animation: lab-exp-c-blink 1s steps(1) infinite; }
        @keyframes lab-exp-c-blink { 50% { opacity: 0; } }
        .lab-exp-c-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

        .lab-exp-c-foot { display: flex; justify-content: space-between; gap: 12px; padding: 12px 18px 14px; border-top: 1px solid rgba(255,255,255,.06); }
        .lab-exp-c-foot kbd { display: inline-block; min-width: 1.6em; padding: 0 .35em; margin-right: 3px; text-align: center; border: 1px solid rgba(255,255,255,.14); border-radius: 3px; font-family: inherit; }

        @media (max-width: 640px) {
          .lab-exp-c-head { font-size: .74rem; }
          .lab-exp-c-meta { margin-left: 0; }
          .lab-exp-c-dl { grid-template-columns: 1.4em 1.2em 1fr; }
          .lab-exp-c-dlno { visibility: hidden; }
        }
        @media (prefers-reduced-motion: reduce) {
          .lab-exp-c-diff { animation: none; }
          .lab-exp-c-caret { animation: none; }
          .lab-exp-c-node { transition: none; }
        }
      `}</style>
    </section>
  );
}
