"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SectionHeading from "@/components/mythic/SectionHeading";
import { prefersReduced } from "@/lib/mythic/motion";

/* ------------------------------------------------------------------ */
/* data (mirrors src/components/mythic/Skills.tsx)                     */
/* ------------------------------------------------------------------ */

type Group = { id: string; title: string; context: string; items: string[] };

const GROUPS: Group[] = [
  {
    id: "A",
    title: "RPA, Automation & RE",
    context: "Bot frameworks, traffic interception and protocol reversing behind the automation work.",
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
  {
    id: "B",
    title: "Frontend",
    context: "Dashboards, control panels and client-facing apps.",
    items: ["React", "Next.js", "TypeScript", "Tailwind", "React Native"],
  },
  {
    id: "C",
    title: "Backend & DB",
    context: "Request engines, API wrappers, queues and the data layer under them.",
    items: ["Node.js", "Python", "PHP", "PostgreSQL", "MongoDB"],
  },
  {
    id: "D",
    title: "Cloud & Infra",
    context: "Deploying, scaling and keeping the bots and services running.",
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

/** skill -> project titles from src/lib/projects.ts where the stack lines up */
const SEEN_IN: Record<string, string[]> = {
  "RPA / Bot Frameworks": ["High-Concurrency Ticketing", "E-commerce Automation"],
  "API / Android Reverse Engineering": ["EHR Automation"],
  "SSL Proxying": ["EHR Automation"],
  "Burp Suite": ["EHR Automation"],
  "Node.js": ["EHR Automation"],
  "GCP · Compute · Cloud Run": ["E-commerce Automation"],
};

type Skill = { name: string; group: Group; idx: number };

const SKILLS: Skill[] = GROUPS.flatMap((g) => g.items.map((name) => ({ name, group: g, idx: 0 }))).map(
  (s, i) => ({ ...s, idx: i })
);

const ROW_A = GROUPS.map((g) => g.title);
const ROW_B = ["Reverse Engineering", "Concurrency", "Automation", "Full-Stack", "Infra", "Scraping at scale"];

const TAU = Math.PI * 2;
const wrapAngle = (a: number) => {
  let x = (a + Math.PI) % TAU;
  if (x < 0) x += TAU;
  return x - Math.PI;
};

/* ------------------------------------------------------------------ */

export default function SkillsC() {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const focusRef = useRef<(i: number) => void>(() => {});
  const [active, setActive] = useState<number | null>(null);

  // unit Fibonacci-sphere points, deterministic so SSR == client
  const points = useMemo(() => {
    const n = SKILLS.length;
    const golden = Math.PI * (3 - Math.sqrt(5));
    return SKILLS.map((_, i) => {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const t = golden * i;
      return { x: Math.cos(t) * r, y, z: Math.sin(t) * r };
    });
  }, []);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;

    const reduced = prefersReduced();
    const words = wordRefs.current.filter((w): w is HTMLButtonElement => !!w);
    const rows = rowRefs.current.filter((r): r is HTMLDivElement => !!r);

    const st = {
      yaw: 0,
      pitch: -0.25,
      vYaw: reduced ? 0 : 0.0035,
      vPitch: 0,
      radius: 200,
      tween: false,
      intro: reduced ? 1 : 0,
    };
    let hoverX = 0;
    let hoverY = 0;
    let hovering = false;
    let dragging = false;
    let dragMoved = 0;
    let lastPX = 0;
    let lastPY = 0;
    let raf = 0;
    let visible = false;
    let lastScroll = window.scrollY;
    let scrollBoost = 0;
    const rowX = rows.map(() => 0);
    const rowW = rows.map(() => 1);

    const measure = () => {
      const r = stage.getBoundingClientRect();
      st.radius = Math.max(120, Math.min(r.width, r.height) * 0.4);
      rows.forEach((row, i) => {
        rowW[i] = Math.max(1, row.scrollWidth / 2);
      });
    };
    measure();

    const render = () => {
      const R = st.radius * (0.55 + 0.45 * st.intro);
      const ca = Math.cos(st.yaw);
      const sa = Math.sin(st.yaw);
      const cb = Math.cos(st.pitch);
      const sb = Math.sin(st.pitch);
      for (let i = 0; i < words.length; i++) {
        const p = points[i];
        const x1 = p.x * ca + p.z * sa;
        const z1 = -p.x * sa + p.z * ca;
        const y2 = p.y * cb - z1 * sb;
        const z2 = p.y * sb + z1 * cb; // -1 (back) .. 1 (front)
        const persp = 2.4 / (2.4 - z2 * 0.9);
        const depth = (z2 + 1) / 2;
        const w = words[i];
        w.style.transform = `translate(-50%,-50%) translate3d(${(x1 * R * persp).toFixed(1)}px,${(-y2 * R * persp).toFixed(1)}px,0) scale(${(persp * 0.85).toFixed(3)})`;
        w.style.opacity = ((0.12 + depth * 0.88) * st.intro).toFixed(3);
        w.style.zIndex = String(Math.round(depth * 100));
        w.style.filter = depth < 0.35 ? `blur(${((0.35 - depth) * 4).toFixed(2)}px)` : "";
        w.dataset.front = depth > 0.82 ? "1" : "0";
      }
    };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;

      /* sphere */
      if (!st.tween && !dragging && !reduced) {
        if (hovering) {
          // rotate toward the cursor: angular velocity ∝ offset from center
          st.vYaw += (hoverX * 0.02 - st.vYaw) * 0.06;
          st.vPitch += (-hoverY * 0.014 - st.vPitch) * 0.06;
        } else {
          st.vYaw += (0.0035 - st.vYaw) * 0.02;
          st.vPitch += (0 - st.vPitch) * 0.04;
        }
      }
      if (!st.tween && !dragging) {
        st.yaw += st.vYaw;
        st.pitch += st.vPitch;
        if (reduced) {
          st.vYaw *= 0.9;
          st.vPitch *= 0.9;
        }
      }
      render();

      /* velocity marquee */
      if (!reduced) {
        const sy = window.scrollY;
        const dy = sy - lastScroll;
        lastScroll = sy;
        scrollBoost += (Math.min(60, Math.abs(dy)) * 0.35 - scrollBoost) * 0.12;
        const dir = dy < 0 ? -1 : 1;
        rows.forEach((row, i) => {
          const base = i === 0 ? -0.6 : 0.6;
          rowX[i] += base * (1 + scrollBoost) * (dy === 0 ? 1 : dir);
          const w = rowW[i];
          rowX[i] = ((rowX[i] % w) + w) % w;
          row.style.transform = `translate3d(${(-rowX[i]).toFixed(2)}px,0,0) skewX(${(base > 0 ? -1 : 1) * Math.min(12, scrollBoost * 0.6)}deg)`;
        });
      }
    };

    /* focus: rotate a word to the front */
    focusRef.current = (i: number) => {
      const p = points[i];
      const r = Math.hypot(p.x, p.z);
      const targetYaw = Math.atan2(-p.x, p.z);
      const targetPitch = Math.atan2(p.y, r);
      const yaw = st.yaw + wrapAngle(targetYaw - st.yaw);
      const pitch = st.pitch + wrapAngle(targetPitch - st.pitch);
      st.vYaw = 0;
      st.vPitch = 0;
      if (reduced) {
        st.yaw = yaw;
        st.pitch = pitch;
        render();
        return;
      }
      st.tween = true;
      gsap.to(st, {
        yaw,
        pitch,
        duration: 1.1,
        ease: "expo.inOut",
        overwrite: true,
        onUpdate: render,
        onComplete: () => {
          st.tween = false;
        },
      });
    };

    /* pointer */
    const onMove = (e: PointerEvent) => {
      const r = stage.getBoundingClientRect();
      hoverX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      hoverY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      hovering = true;
      if (dragging) {
        const dx = e.clientX - lastPX;
        const dy = e.clientY - lastPY;
        lastPX = e.clientX;
        lastPY = e.clientY;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        st.yaw += dx * 0.006;
        st.pitch -= dy * 0.006;
        st.vYaw = dx * 0.006;
        st.vPitch = -dy * 0.006;
      }
    };
    const onDown = (e: PointerEvent) => {
      dragging = true;
      dragMoved = 0;
      lastPX = e.clientX;
      lastPY = e.clientY;
      gsap.killTweensOf(st);
      st.tween = false;
      stage.setPointerCapture?.(e.pointerId);
      stage.classList.add("lab-skills-c-grabbing");
    };
    const onUp = (e: PointerEvent) => {
      dragging = false;
      stage.releasePointerCapture?.(e.pointerId);
      stage.classList.remove("lab-skills-c-grabbing");
    };
    const onLeave = () => {
      hovering = false;
    };
    // swallow clicks that were really drags
    const onClickCapture = (e: MouseEvent) => {
      if (dragMoved > 6) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);
    stage.addEventListener("pointerleave", onLeave);
    stage.addEventListener("click", onClickCapture, true);
    window.addEventListener("resize", measure);

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false;
        if (visible) lastScroll = window.scrollY;
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(root);

    render();
    raf = requestAnimationFrame(loop);

    const ctx = gsap.context(() => {
      if (reduced) return;
      gsap.to(st, {
        intro: 1,
        duration: 1.6,
        ease: "expo.out",
        scrollTrigger: { trigger: stage, start: "top 85%", once: true },
      });
      gsap.from(".lab-skills-c-rowwrap", {
        opacity: 0,
        y: 40,
        duration: 1,
        ease: "power3.out",
        stagger: 0.12,
        scrollTrigger: { trigger: ".lab-skills-c-marquees", start: "top 90%", once: true },
      });
    }, root);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onUp);
      stage.removeEventListener("pointerleave", onLeave);
      stage.removeEventListener("click", onClickCapture, true);
      window.removeEventListener("resize", measure);
      gsap.killTweensOf(st);
      ctx.revert();
      focusRef.current = () => {};
    };
  }, [points]);

  // Escape closes the card
  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const pick = (i: number) => {
    setActive(i);
    focusRef.current(i);
  };

  const sel = active !== null ? SKILLS[active] : null;
  const siblings = sel ? sel.group.items.filter((n) => n !== sel.name) : [];
  const seen = sel ? SEEN_IN[sel.name] ?? [] : [];

  const renderRow = (items: string[], k: number, accent: boolean) => (
    <div className="lab-skills-c-rowwrap relative overflow-hidden border-y border-line py-4 md:py-6">
      <div
        ref={(el) => {
          rowRefs.current[k] = el;
        }}
        className="lab-skills-c-track flex w-max items-center whitespace-nowrap will-change-transform"
      >
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center" aria-hidden={dup === 1 ? true : undefined}>
            {[...items, ...items].map((t, i) => (
              <span key={`${dup}-${i}`} className="flex items-center">
                <span
                  className={`px-6 font-display text-[clamp(2rem,6vw,5rem)] font-semibold uppercase leading-none tracking-tight md:px-10 ${
                    accent ? (i % 2 ? "lab-skills-c-outline" : "text-text") : i % 2 ? "text-muted" : "lab-skills-c-outline"
                  }`}
                >
                  {t}
                </span>
                <span className="font-mono text-sm text-accent">{accent ? "✦" : "//"}</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <section
      ref={rootRef}
      data-section-name="05 / SKILLS"
      className="relative overflow-hidden py-[clamp(3rem,8vh,5rem)] md:py-[clamp(5rem,14vh,11rem)]"
    >
      <div className="pad-x">
        <SectionHeading index="05" title="SKILLS" sub="tools & technologies" />
      </div>

      <div className="pad-x mt-[clamp(2rem,6vh,4rem)] grid grid-cols-1 items-center gap-8 lg:grid-cols-[1fr_minmax(280px,360px)]">
        {/* sphere */}
        <div className="relative">
          <div className="pointer-events-none absolute left-0 top-0 z-[2] font-mono text-[.62rem] uppercase tracking-[.22em] text-faint">
            [ drag to spin · click a node ]
          </div>
          <div className="lab-skills-c-halo pointer-events-none absolute inset-0" aria-hidden="true" />
          <div
            ref={stageRef}
            className="lab-skills-c-stage relative mx-auto aspect-square w-full max-w-[640px] touch-none select-none"
            role="group"
            aria-label="Skill sphere"
          >
            <div className="lab-skills-c-ring pointer-events-none absolute inset-[8%] rounded-full" aria-hidden="true" />
            {SKILLS.map((s, i) => (
              <button
                key={s.name}
                type="button"
                ref={(el) => {
                  wordRefs.current[i] = el;
                }}
                onClick={() => pick(i)}
                data-group={s.group.id}
                className={`lab-skills-c-word absolute left-1/2 top-1/2 whitespace-nowrap rounded-full px-3 py-1 font-mono text-[.78rem] md:text-sm ${
                  active === i ? "lab-skills-c-on" : ""
                }`}
                style={{ opacity: 0, transform: "translate(-50%,-50%)" }}
              >
                <span className="mr-1.5 text-[.6rem] text-faint">{s.group.id}</span>
                {s.name}
              </button>
            ))}
          </div>
        </div>

        {/* card */}
        <aside aria-live="polite" className="relative min-h-[260px]">
          {sel ? (
            <div key={sel.name} className="lab-skills-c-card rounded-2xl border border-line bg-surface/80 p-6 backdrop-blur">
              <div className="flex items-center justify-between font-mono text-[.62rem] uppercase tracking-[.22em]">
                <span className="text-accent">
                  [{sel.group.id}] {sel.group.title}
                </span>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  className="text-faint transition-colors hover:text-text"
                  aria-label="Close"
                >
                  esc ✕
                </button>
              </div>
              <h3 className="mt-5 font-display text-[clamp(1.6rem,3vw,2.3rem)] font-semibold leading-[1.05] text-text">
                {sel.name}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted">{sel.group.context}</p>

              {seen.length > 0 && (
                <div className="mt-5">
                  <div className="font-mono text-[.6rem] uppercase tracking-[.22em] text-faint">used in</div>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {seen.map((p) => (
                      <li key={p} className="flex items-center gap-2 text-sm text-text">
                        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-5">
                <div className="font-mono text-[.6rem] uppercase tracking-[.22em] text-faint">paired with</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {siblings.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => pick(SKILLS.findIndex((s) => s.name === n))}
                      className="rounded-full border border-line px-2.5 py-1 font-mono text-[.7rem] text-muted transition-colors hover:border-accent hover:text-accent"
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-line p-6">
              <div className="font-mono text-[.62rem] uppercase tracking-[.22em] text-faint">// node inspector</div>
              <p className="mt-4 font-display text-2xl leading-tight text-text">
                {SKILLS.length} tools across {GROUPS.length} domains.
              </p>
              <p className="mt-3 text-sm text-muted">Pick any node on the sphere to bring it forward and see its context.</p>
              <ul className="mt-6 grid grid-cols-2 gap-2 font-mono text-[.68rem] uppercase tracking-[.14em]">
                {GROUPS.map((g) => (
                  <li key={g.id} className="flex items-center gap-2 text-muted">
                    <span className="lab-skills-c-dot" data-group={g.id} />
                    {g.title}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* velocity marquees */}
      <div className="lab-skills-c-marquees mt-[clamp(3rem,8vh,6rem)] flex flex-col">
        {renderRow(ROW_A, 0, true)}
        {renderRow(ROW_B, 1, false)}
      </div>

      <style>{`
        .lab-skills-c-stage { cursor: grab; }
        .lab-skills-c-stage.lab-skills-c-grabbing { cursor: grabbing; }
        .lab-skills-c-word {
          color: #ededf0;
          border: 1px solid transparent;
          transform-origin: center;
          will-change: transform, opacity;
          transition: color .25s, border-color .25s, background-color .25s, box-shadow .25s;
        }
        .lab-skills-c-word[data-group="A"] { color: #ccff3d; }
        .lab-skills-c-word[data-group="B"] { color: #ededf0; }
        .lab-skills-c-word[data-group="C"] { color: #b3a3ff; }
        .lab-skills-c-word[data-group="D"] { color: #ff8fa5; }
        .lab-skills-c-word:hover, .lab-skills-c-word:focus-visible {
          border-color: rgba(204,255,61,.6);
          background: rgba(7,7,9,.75);
          outline: none;
        }
        .lab-skills-c-word.lab-skills-c-on {
          color: #070709;
          background: #ccff3d;
          border-color: #ccff3d;
          box-shadow: 0 0 32px rgba(204,255,61,.45);
        }
        .lab-skills-c-word.lab-skills-c-on span { color: rgba(7,7,9,.55); }
        .lab-skills-c-ring {
          border: 1px dashed rgba(255,255,255,.07);
          box-shadow: inset 0 0 80px rgba(124,92,255,.08);
        }
        .lab-skills-c-halo {
          background: radial-gradient(closest-side, rgba(204,255,61,.07), transparent 70%);
        }
        .lab-skills-c-dot { width: 8px; height: 8px; border-radius: 999px; display: inline-block; }
        .lab-skills-c-dot[data-group="A"] { background: #ccff3d; }
        .lab-skills-c-dot[data-group="B"] { background: #ededf0; }
        .lab-skills-c-dot[data-group="C"] { background: #b3a3ff; }
        .lab-skills-c-dot[data-group="D"] { background: #ff8fa5; }
        .lab-skills-c-outline {
          color: transparent;
          -webkit-text-stroke: 1px rgba(237,237,240,.35);
        }
        .lab-skills-c-card { animation: lab-skills-c-in .5s cubic-bezier(.22,1,.36,1) both; }
        @keyframes lab-skills-c-in {
          from { opacity: 0; transform: translateY(14px) scale(.97); filter: blur(4px); }
          to { opacity: 1; transform: none; filter: none; }
        }
        @media (prefers-reduced-motion: reduce) {
          .lab-skills-c-card { animation: none; }
          .lab-skills-c-word { transition: none; }
        }
      `}</style>
    </section>
  );
}
