"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PROJECTS } from "@/lib/projects";

/**
 * Projects — variant B: editorial hover list.
 * Huge typographic rows separated by hairlines. A floating preview follows the
 * cursor with lerped inertia, tilts with horizontal velocity and splits into
 * RGB channels + a turbulence warp when moved fast. Rows roll their letters,
 * slide, and reveal tagline + stack on hover; click expands an accordion with
 * the full write-up, outcome and bullets.
 */

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const pad = (n: number) => String(n + 1).padStart(2, "0");

const CHANNELS = [
  { key: "r", values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { key: "g", values: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" },
  { key: "b", values: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" },
] as const;

function RollTitle({ text }: { text: string }) {
  let i = 0;
  return (
    <span className="lab-proj-b-title" aria-label={text}>
      {text.split(" ").map((word, w) => (
        <span key={w} className="lab-proj-b-word" aria-hidden="true">
          {Array.from(word).map((ch) => {
            const idx = i++;
            return (
              <span key={idx} className="lab-proj-b-char" style={{ "--i": idx } as CSSProperties}>
                <span className="lab-proj-b-char-a">{ch}</span>
                <span className="lab-proj-b-char-b">{ch}</span>
              </span>
            );
          })}
          {w < text.split(" ").length - 1 ? <span className="lab-proj-b-space">&nbsp;</span> : null}
        </span>
      ))}
    </span>
  );
}

export default function ProjectsB() {
  const sectionRef = useRef<HTMLElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewInnerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dispRef = useRef<SVGFEDisplacementMapElement>(null);
  const detailRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ctxRef = useRef<gsap.Context | null>(null);
  const reducedRef = useRef(false);
  const fineRef = useRef(false);
  const hoverRef = useRef<number | null>(null);

  const [hover, setHover] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [enhanced, setEnhanced] = useState(false);

  /* ---------- setup: entrance + cursor-follow loop ---------- */
  useEffect(() => {
    const sec = sectionRef.current;
    if (!sec) return;
    gsap.registerPlugin(ScrollTrigger);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    reducedRef.current = reduced;
    fineRef.current = fine;
    setEnhanced(fine && !reduced);

    const ctx = gsap.context(() => {
      if (reduced) return;
      gsap.from(sec.querySelectorAll(".lab-proj-b-head-line > span"), {
        yPercent: 110,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.08,
        scrollTrigger: { trigger: sec, start: "top 78%", once: true },
      });
      sec.querySelectorAll<HTMLElement>(".lab-proj-b-row").forEach((row) => {
        const tl = gsap.timeline({
          scrollTrigger: { trigger: row, start: "top 90%", once: true },
        });
        tl.from(row.querySelector(".lab-proj-b-rule"), {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.2,
          ease: "expo.inOut",
        })
          .from(
            row.querySelectorAll(".lab-proj-b-char-a"),
            { yPercent: 110, duration: 0.9, ease: "expo.out", stagger: 0.012 },
            0.25,
          )
          .from(
            row.querySelectorAll(".lab-proj-b-meta-in"),
            { autoAlpha: 0, y: 12, duration: 0.6, ease: "power3.out", stagger: 0.06 },
            0.45,
          );
      });
    }, sec);
    ctxRef.current = ctx;

    let raf = 0;
    const removers: Array<() => void> = [];

    if (fine && !reduced) {
      const ptr = { x: -9999, y: -9999 };
      const pos = { x: 0, y: 0 };
      const sm = { rot: 0, split: 0, warp: 0 };
      let wasVisible = false;
      let warpOn = false;

      const onMove = (e: PointerEvent) => {
        ptr.x = e.clientX;
        ptr.y = e.clientY;
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      removers.push(() => window.removeEventListener("pointermove", onMove));

      const tick = () => {
        raf = requestAnimationFrame(tick);
        const preview = previewRef.current;
        if (!preview) return;
        const visible = hoverRef.current !== null;
        const r = sec.getBoundingClientRect();
        const tx = ptr.x - r.left;
        const ty = ptr.y - r.top;

        if (visible && !wasVisible) {
          pos.x = tx;
          pos.y = ty;
        }
        wasVisible = visible;

        const px = pos.x;
        const py = pos.y;
        pos.x += (tx - pos.x) * 0.11;
        pos.y += (ty - pos.y) * 0.11;
        const vx = pos.x - px;
        const vy = pos.y - py;
        const speed = Math.hypot(vx, vy);

        sm.rot += (clamp(vx * 0.55, -14, 14) - sm.rot) * 0.1;
        sm.split += (clamp((speed - 2) * 0.7, 0, 16) - sm.split) * 0.2;
        sm.warp += (clamp((speed - 6) * 1.6, 0, 46) - sm.warp) * 0.15;

        preview.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(
          2,
        )}px, 0) translate(-50%, -50%) rotate(${sm.rot.toFixed(2)}deg)`;

        const nx = speed > 0.01 ? vx / speed : 1;
        const ny = speed > 0.01 ? vy / speed : 0;
        const [lr, , lb] = layerRefs.current;
        if (lr) lr.style.transform = `translate3d(${(nx * sm.split).toFixed(2)}px, ${(ny * sm.split).toFixed(2)}px, 0)`;
        if (lb) lb.style.transform = `translate3d(${(-nx * sm.split).toFixed(2)}px, ${(-ny * sm.split).toFixed(2)}px, 0)`;

        const frame = frameRef.current;
        const disp = dispRef.current;
        if (frame && disp) {
          const shouldWarp = sm.warp > 0.6;
          if (shouldWarp !== warpOn) {
            warpOn = shouldWarp;
            frame.style.filter = shouldWarp ? "url(#lab-proj-b-fx-warp)" : "none";
          }
          if (shouldWarp) disp.setAttribute("scale", sm.warp.toFixed(1));
        }
      };
      raf = requestAnimationFrame(tick);
    }

    return () => {
      cancelAnimationFrame(raf);
      removers.forEach((fn) => fn());
      ctx.revert();
      ctxRef.current = null;
    };
  }, []);

  /* ---------- preview show / hide ---------- */
  useEffect(() => {
    hoverRef.current = hover;
    const inner = previewInnerRef.current;
    if (!inner || !enhanced) return;
    gsap.to(inner, {
      scale: hover !== null ? 1 : 0.4,
      autoAlpha: hover !== null ? 1 : 0,
      duration: hover !== null ? 0.55 : 0.35,
      ease: hover !== null ? "expo.out" : "power3.in",
      overwrite: "auto",
    });
  }, [hover, enhanced]);

  /* ---------- accordion ---------- */
  useEffect(() => {
    const ctx = ctxRef.current;
    const run = () => {
      detailRefs.current.forEach((el, i) => {
        if (!el) return;
        const want = open === i;
        if (reducedRef.current) {
          gsap.set(el, { height: want ? "auto" : 0 });
          return;
        }
        gsap.to(el, {
          height: want ? "auto" : 0,
          duration: want ? 0.9 : 0.6,
          ease: want ? "expo.inOut" : "power3.inOut",
          overwrite: true,
          onComplete: () => ScrollTrigger.refresh(),
        });
        if (want) {
          gsap.fromTo(
            el.querySelectorAll(".lab-proj-b-stagger"),
            { y: 28, autoAlpha: 0 },
            { y: 0, autoAlpha: 1, duration: 0.8, ease: "expo.out", stagger: 0.06, delay: 0.25, overwrite: true },
          );
        }
      });
    };
    if (ctx) ctx.add(run);
    else run();
  }, [open]);

  return (
    <section
      ref={sectionRef}
      id="projects"
      className="lab-proj-b relative overflow-hidden bg-bg py-24 text-text md:py-36"
    >
      <style>{CSS}</style>

      {/* SVG filter defs for the RGB split + warp */}
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }} focusable="false">
        <defs>
          {CHANNELS.map((c) => (
            <filter key={c.key} id={`lab-proj-b-fx-${c.key}`} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={c.values} />
            </filter>
          ))}
          <filter id="lab-proj-b-fx-warp" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.008 0.06" numOctaves={1} seed={7} result="n" />
            <feDisplacementMap ref={dispRef} in="SourceGraphic" in2="n" scale={0} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </defs>
      </svg>

      <div className="pad-x mx-auto max-w-[1600px]">
        {/* header */}
        <header className="mb-14 grid gap-8 md:mb-20 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.3em] text-muted">
              <span className="text-accent">●</span>&nbsp; Selected work / {String(PROJECTS.length).padStart(2, "0")} cases
            </p>
            <h2 className="font-display text-[clamp(2.4rem,6vw,5.5rem)] font-semibold leading-[0.95] tracking-[-0.03em]">
              <span className="lab-proj-b-head-line">
                <span>Systems that weren&apos;t</span>
              </span>
              <span className="lab-proj-b-head-line">
                <span className="text-muted">
                  supposed to be <em className="not-italic text-accent">automatable.</em>
                </span>
              </span>
            </h2>
          </div>
          <p className="max-w-xs font-mono text-xs leading-relaxed text-muted">
            Hover a row to preview. Click to open the full case: what was locked, how it was broken open, and what it
            delivered.
          </p>
        </header>

        {/* list */}
        <ul
          className="lab-proj-b-list relative"
          data-hovering={hover !== null ? "true" : "false"}
          onPointerLeave={() => setHover(null)}
        >
          {PROJECTS.map((p, i) => {
            const isOpen = open === i;
            return (
              <li
                key={p.title}
                className="lab-proj-b-row"
                data-active={hover === i ? "true" : "false"}
                data-open={isOpen ? "true" : "false"}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setHover(i);
                }}
              >
                <span className="lab-proj-b-rule" aria-hidden="true" />
                <button
                  type="button"
                  className="lab-proj-b-trigger"
                  aria-expanded={isOpen}
                  aria-controls={`lab-proj-b-detail-${i}`}
                  onClick={() => setOpen((cur) => (cur === i ? null : i))}
                >
                  <span className="lab-proj-b-num font-mono text-xs text-faint">
                    <span className="lab-proj-b-meta-in inline-block">({pad(i)})</span>
                  </span>

                  <span className="lab-proj-b-main">
                    <span className="lab-proj-b-title-wrap font-display">
                      <RollTitle text={p.title} />
                    </span>
                    <span className="lab-proj-b-reveal">
                      <span className="lab-proj-b-reveal-inner">
                        <span className="block pb-1 pt-4 text-sm text-text/80 md:text-base">
                          <span className="text-accent">↳</span> {p.highlight}
                        </span>
                        <span className="flex flex-wrap gap-1.5 pb-2 pt-2">
                          {p.stack.map((s) => (
                            <span
                              key={s}
                              className="rounded-full border border-line px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.15em] text-muted"
                            >
                              {s}
                            </span>
                          ))}
                        </span>
                      </span>
                    </span>
                  </span>

                  <span className="lab-proj-b-side font-mono text-[11px] uppercase tracking-[0.2em] text-muted">
                    <span className="lab-proj-b-meta-in block text-text/80">{p.client}</span>
                    <span className="lab-proj-b-meta-in block">
                      {p.role} · {p.year}
                    </span>
                  </span>

                  <span className="lab-proj-b-plus" aria-hidden="true">
                    <span />
                    <span />
                  </span>
                </button>

                {/* accordion */}
                <div
                  id={`lab-proj-b-detail-${i}`}
                  ref={(el) => {
                    detailRefs.current[i] = el;
                  }}
                  className="lab-proj-b-detail"
                  role="region"
                  aria-label={`${p.title} details`}
                >
                  <div className="grid gap-10 pb-14 pt-4 md:grid-cols-12 md:gap-8 md:pl-[clamp(3rem,7vw,7rem)]">
                    <div className="md:col-span-7">
                      {p.tagline ? (
                        <p className="lab-proj-b-stagger mb-6 font-display text-2xl leading-tight tracking-tight text-text md:text-3xl">
                          {p.tagline}
                        </p>
                      ) : null}
                      <p
                        className="lab-proj-b-stagger lab-proj-b-desc max-w-2xl text-[15px] leading-relaxed text-muted md:text-base"
                        dangerouslySetInnerHTML={{ __html: p.desc }}
                      />
                      {p.bullets?.length ? (
                        <ol className="mt-8 grid gap-3">
                          {p.bullets.map((b, bi) => (
                            <li
                              key={bi}
                              className="lab-proj-b-stagger grid grid-cols-[2.5rem_1fr] border-t border-line pt-3 text-sm leading-relaxed text-text/85"
                            >
                              <span className="font-mono text-[11px] text-accent">{pad(bi)}</span>
                              <span>{b}</span>
                            </li>
                          ))}
                        </ol>
                      ) : null}
                    </div>

                    <div className="md:col-span-5">
                      {p.image ? (
                        <div className="lab-proj-b-stagger mb-6 overflow-hidden rounded-xl border border-line bg-surface">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={p.image} alt={`${p.title} visual`} className="block aspect-[16/10] w-full object-cover" />
                        </div>
                      ) : null}
                      <div className="lab-proj-b-stagger rounded-xl border border-accent/30 bg-accent/[0.06] p-5">
                        <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.25em] text-accent">Outcome</p>
                        <p className="font-display text-xl leading-snug text-text md:text-2xl">{p.highlight}</p>
                      </div>
                      <dl className="lab-proj-b-stagger mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
                        {[
                          ["Client", p.client ?? "—"],
                          ["Year", p.year],
                          ["Stack", `${p.stack.length} tools`],
                        ].map(([k, v]) => (
                          <div key={k} className="bg-bg-soft p-4">
                            <dt className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">{k}</dt>
                            <dd className="text-sm text-text">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
          <li aria-hidden="true" className="lab-proj-b-row lab-proj-b-row-end">
            <span className="lab-proj-b-rule" />
          </li>
        </ul>
      </div>

      {/* floating cursor preview (fine pointers, motion allowed) */}
      {enhanced ? (
        <div ref={previewRef} className="lab-proj-b-preview" aria-hidden="true">
          <div ref={previewInnerRef} className="lab-proj-b-preview-inner">
            <div ref={frameRef} className="lab-proj-b-frame">
              {CHANNELS.map((c, ci) => (
                <div
                  key={c.key}
                  ref={(el) => {
                    layerRefs.current[ci] = el;
                  }}
                  className="lab-proj-b-layer"
                  style={{ filter: `url(#lab-proj-b-fx-${c.key})` }}
                >
                  {PROJECTS.map((p, pi) =>
                    p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={p.title}
                        src={p.image}
                        alt=""
                        className="lab-proj-b-img"
                        data-on={hover === pi ? "true" : "false"}
                        draggable={false}
                      />
                    ) : (
                      <span
                        key={p.title}
                        className="lab-proj-b-img lab-proj-b-img-fallback"
                        data-on={hover === pi ? "true" : "false"}
                      />
                    ),
                  )}
                </div>
              ))}
            </div>
            <div className="lab-proj-b-tag font-mono">
              {hover !== null ? `${pad(hover)} — ${PROJECTS[hover].client ?? PROJECTS[hover].title}` : ""}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

const CSS = `
.lab-proj-b-head-line{display:block;overflow:hidden;padding-bottom:.06em}
.lab-proj-b-head-line>span{display:inline-block}

.lab-proj-b-row{position:relative;list-style:none}
.lab-proj-b-rule{position:absolute;left:0;right:0;top:0;height:1px;background:rgba(255,255,255,.12);overflow:hidden}
.lab-proj-b-rule::after{content:"";position:absolute;inset:0;background:var(--accent,#ccff3d);transform:scaleX(0);transform-origin:right;transition:transform .9s cubic-bezier(.22,1,.36,1)}
.lab-proj-b-row[data-active="true"] .lab-proj-b-rule::after,.lab-proj-b-row[data-open="true"] .lab-proj-b-rule::after{transform:scaleX(1);transform-origin:left}
.lab-proj-b-row-end{height:1px}

.lab-proj-b-list[data-hovering="true"] .lab-proj-b-row:not([data-active="true"]):not([data-open="true"]) .lab-proj-b-trigger{opacity:.32}

.lab-proj-b-trigger{position:relative;display:grid;grid-template-columns:clamp(2.5rem,7vw,7rem) 1fr auto 2.5rem;align-items:start;gap:1rem;width:100%;padding:clamp(1.4rem,3vw,2.4rem) 0;text-align:left;cursor:pointer;background:none;border:0;color:inherit;transition:opacity .5s cubic-bezier(.22,1,.36,1)}
.lab-proj-b-trigger:focus-visible{outline:2px solid var(--accent,#ccff3d);outline-offset:4px}
.lab-proj-b-num{padding-top:.9em}
.lab-proj-b-main{min-width:0;display:block}
.lab-proj-b-title-wrap{display:block;font-size:clamp(2rem,5.4vw,5.75rem);line-height:.95;font-weight:600;letter-spacing:-.035em;transition:transform .8s cubic-bezier(.22,1,.36,1)}
.lab-proj-b-row[data-active="true"] .lab-proj-b-title-wrap,.lab-proj-b-trigger:focus-visible .lab-proj-b-title-wrap{transform:translateX(clamp(.75rem,2vw,2.5rem))}
.lab-proj-b-title{display:inline}
.lab-proj-b-word{display:inline-block;white-space:nowrap}
.lab-proj-b-char{position:relative;display:inline-block;overflow:hidden;vertical-align:top;line-height:1.02;padding-bottom:.04em}
.lab-proj-b-char-a,.lab-proj-b-char-b{display:block;transition:transform .7s cubic-bezier(.22,1,.36,1);transition-delay:calc(var(--i) * 14ms)}
.lab-proj-b-char-b{position:absolute;left:0;top:100%;color:var(--accent,#ccff3d)}
.lab-proj-b-row[data-active="true"] .lab-proj-b-char-a,.lab-proj-b-row[data-active="true"] .lab-proj-b-char-b,
.lab-proj-b-trigger:focus-visible .lab-proj-b-char-a,.lab-proj-b-trigger:focus-visible .lab-proj-b-char-b{transform:translateY(-100%)}
.lab-proj-b-space{display:inline-block}

.lab-proj-b-reveal{display:grid;grid-template-rows:0fr;transition:grid-template-rows .7s cubic-bezier(.22,1,.36,1)}
.lab-proj-b-reveal-inner{overflow:hidden;min-height:0;opacity:0;transform:translateY(10px);transition:opacity .5s ease,transform .7s cubic-bezier(.22,1,.36,1);padding-left:clamp(.75rem,2vw,2.5rem)}
.lab-proj-b-row[data-active="true"] .lab-proj-b-reveal,.lab-proj-b-row[data-open="true"] .lab-proj-b-reveal,.lab-proj-b-trigger:focus-visible .lab-proj-b-reveal{grid-template-rows:1fr}
.lab-proj-b-row[data-active="true"] .lab-proj-b-reveal-inner,.lab-proj-b-row[data-open="true"] .lab-proj-b-reveal-inner,.lab-proj-b-trigger:focus-visible .lab-proj-b-reveal-inner{opacity:1;transform:none;transition-delay:.08s}

.lab-proj-b-side{padding-top:.9em;text-align:right;line-height:1.8;transition:transform .8s cubic-bezier(.22,1,.36,1)}
.lab-proj-b-row[data-active="true"] .lab-proj-b-side{transform:translateX(-.75rem)}

.lab-proj-b-plus{position:relative;justify-self:end;width:1.5rem;height:1.5rem;margin-top:.8em;transition:transform .6s cubic-bezier(.22,1,.36,1)}
.lab-proj-b-plus span{position:absolute;left:0;right:0;top:50%;height:1.5px;background:currentColor;transition:transform .6s cubic-bezier(.22,1,.36,1),background .3s}
.lab-proj-b-plus span:last-child{transform:rotate(90deg)}
.lab-proj-b-row[data-active="true"] .lab-proj-b-plus span{background:var(--accent,#ccff3d)}
.lab-proj-b-row[data-open="true"] .lab-proj-b-plus{transform:rotate(180deg)}
.lab-proj-b-row[data-open="true"] .lab-proj-b-plus span:last-child{transform:rotate(0deg)}

.lab-proj-b-detail{height:0;overflow:hidden}
.lab-proj-b-desc strong{color:#ededf0;font-weight:500}

.lab-proj-b-preview{position:absolute;left:0;top:0;z-index:20;pointer-events:none;will-change:transform}
.lab-proj-b-preview-inner{position:relative;width:clamp(260px,24vw,420px);opacity:0;visibility:hidden;transform:scale(.4)}
.lab-proj-b-frame{position:relative;aspect-ratio:16/10;overflow:hidden;border-radius:14px;background:#000;isolation:isolate;box-shadow:0 30px 80px -20px rgba(0,0,0,.8),0 0 0 1px rgba(255,255,255,.08)}
.lab-proj-b-layer{position:absolute;inset:0;mix-blend-mode:screen;will-change:transform}
.lab-proj-b-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;clip-path:inset(100% 0 0 0);transform:scale(1.18);transition:clip-path .7s cubic-bezier(.77,0,.18,1),transform 1.1s cubic-bezier(.22,1,.36,1)}
.lab-proj-b-img[data-on="true"]{clip-path:inset(0 0 0 0);transform:scale(1)}
.lab-proj-b-img-fallback{display:block;background:linear-gradient(135deg,#7c5cff,#ccff3d)}
.lab-proj-b-tag{position:absolute;left:12px;bottom:-26px;font-size:10px;letter-spacing:.2em;text-transform:uppercase;color:var(--accent,#ccff3d);white-space:nowrap}

@media (max-width:767px){
  .lab-proj-b-trigger{grid-template-columns:2.25rem 1fr 1.75rem;gap:.75rem}
  .lab-proj-b-side{display:none}
}
@media (prefers-reduced-motion:reduce){
  .lab-proj-b *{transition-duration:0s!important;transition-delay:0s!important}
  .lab-proj-b-char-a,.lab-proj-b-char-b{transform:none!important}
  .lab-proj-b-char-b{display:none}
  .lab-proj-b-title-wrap,.lab-proj-b-side{transform:none!important}
}
`;
