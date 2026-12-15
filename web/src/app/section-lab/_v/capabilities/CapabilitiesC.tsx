"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/* Real copy, mirrored from src/components/mythic/Capabilities.tsx */
type Cap = {
  id: string;
  title: string;
  summary: string;
  body: string;
  tags: string[];
  demo: "code" | "queue" | "wire" | "agent";
  span: string;
};

const CAPS: Cap[] = [
  {
    id: "01",
    title: "Product Engineering",
    summary: "architecture to the last bug fix — web, mobile, backend",
    body: "End-to-end features across web and mobile with Next.js, React Native and Node — taken from architecture and data modeling all the way to the last bug fix before release.",
    tags: ["Next.js", "React Native", "Node.js", "Data modeling"],
    demo: "code",
    span: "lab-cap-c-span-a",
  },
  {
    id: "02",
    title: "Automation & RPA",
    summary: "hundreds of parallel sessions, built for demand spikes",
    body: "High-concurrency systems that generate accounts, monitor live state and act in real time. Built to stay fast and reliable under hundreds of parallel sessions and sudden demand spikes.",
    tags: ["Puppeteer", "Appium", "Concurrency", "Live monitoring"],
    demo: "queue",
    span: "lab-cap-c-span-b",
  },
  {
    id: "03",
    title: "Reverse Engineering",
    summary: "where the only documentation is the wire",
    body: "API and Android reverse engineering: traffic interception, payload decryption, protocol reconstruction. Integrations built where no public API exists and the only documentation is the wire.",
    tags: ["Burp Suite", "Frida", "SSL proxying", "Protocol recon"],
    demo: "wire",
    span: "lab-cap-c-span-c",
  },
  {
    id: "04",
    title: "LLM & Agentic Systems",
    summary: "agents wired against real data, returning useful output",
    body: "Agentic workflows that orchestrate LLMs against real data sources and return genuinely useful output — text, charts and structured responses wired into the rest of the product.",
    tags: ["Dify", "LLM orchestration", "Structured output", "Charts"],
    demo: "agent",
    span: "lab-cap-c-span-d",
  },
];

const CODE = `// app/api/orders/route.ts
export async function POST(req: Request) {
  const input = schema.parse(await req.json());
  const order = await db.order.create({ data: input });
  await queue.push("notify", { id: order.id });
  return Response.json(order, { status: 201 });
}`;

const WIRE_PLAIN = `{"session":"ok","sig":"verified","proto":"v3"}`;
const HEX = "0123456789abcdef";
const AGENT_STEPS = ["plan", "query()", "fetch()", "chart()", "respond"];
const LANES = 4;
const SPARK_N = 28;

const CSS = `
.lab-cap-c-grid{display:grid;grid-template-columns:repeat(1,minmax(0,1fr));gap:clamp(.75rem,1.4vw,1.1rem);perspective:1400px}
@media(min-width:768px){
  .lab-cap-c-grid{grid-template-columns:repeat(6,minmax(0,1fr));grid-auto-rows:minmax(17rem,auto)}
  .lab-cap-c-span-a{grid-column:span 4;grid-row:span 1}
  .lab-cap-c-span-b{grid-column:span 2;grid-row:span 2}
  .lab-cap-c-span-c{grid-column:span 2}
  .lab-cap-c-span-d{grid-column:span 2}
}
.lab-cap-c-card{position:relative;border-radius:18px;background:#0e0e12;isolation:isolate;transform-style:preserve-3d;will-change:transform;--mx:50%;--my:50%;--spot:0}
.lab-cap-c-card::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;
  background:radial-gradient(420px circle at var(--mx) var(--my),rgba(204,255,61,calc(.85*var(--spot))),rgba(124,92,255,calc(.35*var(--spot))) 40%,rgba(255,255,255,.10) 70%);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;pointer-events:none;z-index:2}
.lab-cap-c-card::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;
  background:radial-gradient(520px circle at var(--mx) var(--my),rgba(204,255,61,calc(.07*var(--spot))),transparent 60%);transition:opacity .4s}
.lab-cap-c-inner{position:relative;z-index:1;height:100%;display:flex;flex-direction:column;padding:clamp(1.1rem,2vw,1.6rem);transform:translateZ(24px)}
.lab-cap-c-demo{position:relative;border:1px solid rgba(255,255,255,.08);border-radius:12px;background:#09090c;overflow:hidden;font-family:var(--font-mono),ui-monospace,monospace}
.lab-cap-c-chrome{display:flex;align-items:center;gap:.4rem;padding:.5rem .7rem;border-bottom:1px solid rgba(255,255,255,.06);font-size:.58rem;letter-spacing:.16em;text-transform:uppercase;color:#54545c}
.lab-cap-c-dot{width:7px;height:7px;border-radius:999px;background:#ccff3d;box-shadow:0 0 0 0 rgba(204,255,61,.6);animation:lab-cap-c-ping 1.8s infinite}
.lab-cap-c-code{margin:0;padding:.8rem .9rem;font-size:clamp(.6rem,.85vw,.74rem);line-height:1.7;color:#cfcfd6;white-space:pre;overflow:hidden;min-height:10.5em}
.lab-cap-c-caret{display:inline-block;width:.55em;height:1.05em;vertical-align:-.15em;background:#ccff3d;animation:lab-cap-c-blink 1s steps(1) infinite}
.lab-cap-c-lane{position:relative;height:22px;border-bottom:1px dashed rgba(255,255,255,.06);overflow:hidden}
.lab-cap-c-job{position:absolute;top:7px;left:-12px;width:9px;height:9px;border-radius:3px;background:#7c5cff;animation:lab-cap-c-run linear infinite}
.lab-cap-c-job[data-ok="1"]{background:#ccff3d}
.lab-cap-c-worker{position:absolute;right:8px;top:4px;width:15px;height:15px;border:1px solid rgba(204,255,61,.4);border-radius:4px}
.lab-cap-c-bar{height:3px;border-radius:2px;background:linear-gradient(90deg,#ccff3d,#7c5cff);transform-origin:left;transition:transform .5s cubic-bezier(.22,1,.36,1)}
.lab-cap-c-step{padding:.18rem .5rem;border-radius:999px;border:1px solid rgba(255,255,255,.1);font-size:.58rem;letter-spacing:.08em;color:#54545c;transition:color .3s,border-color .3s,background .3s}
.lab-cap-c-step[data-on="1"]{color:#070709;background:#ccff3d;border-color:#ccff3d}
.lab-cap-c-step[data-done="1"]{color:#ccff3d;border-color:rgba(204,255,61,.35)}
.lab-cap-c-ring{position:absolute;inset:0;margin:auto;width:10px;height:10px;border-radius:999px;border:1px solid #ccff3d;animation:lab-cap-c-ring 2.4s cubic-bezier(.22,1,.36,1) infinite}
@keyframes lab-cap-c-ping{0%{box-shadow:0 0 0 0 rgba(204,255,61,.6)}70%{box-shadow:0 0 0 8px rgba(204,255,61,0)}100%{box-shadow:0 0 0 0 rgba(204,255,61,0)}}
@keyframes lab-cap-c-blink{50%{opacity:0}}
@keyframes lab-cap-c-run{0%{transform:translateX(0)}100%{transform:translateX(calc(var(--lane-w,260px) - 20px))}}
@keyframes lab-cap-c-ring{0%{transform:scale(1);opacity:.9}100%{transform:scale(7);opacity:0}}
.lab-cap-c-paused .lab-cap-c-job,.lab-cap-c-paused .lab-cap-c-ring,.lab-cap-c-paused .lab-cap-c-dot{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){
  .lab-cap-c-job,.lab-cap-c-ring,.lab-cap-c-dot,.lab-cap-c-caret{animation:none!important}
  .lab-cap-c-ring{display:none}
  .lab-cap-c-bar{transition:none}
  .lab-cap-c-inner{transform:none}
}
`;

function rand(a: number, b: number) {
  return a + Math.random() * (b - a);
}

export default function CapabilitiesC() {
  const rootRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const codeRef = useRef<HTMLSpanElement | null>(null);
  const sessRef = useRef<HTMLSpanElement | null>(null);
  const rpsRef = useRef<HTMLSpanElement | null>(null);
  const barRef = useRef<HTMLDivElement | null>(null);
  const laneWrapRef = useRef<HTMLDivElement | null>(null);
  const wireRef = useRef<HTMLSpanElement | null>(null);
  const wireStateRef = useRef<HTMLSpanElement | null>(null);
  const sparkRef = useRef<SVGPolylineElement | null>(null);
  const sparkFillRef = useRef<SVGPolygonElement | null>(null);
  const tokRef = useRef<HTMLSpanElement | null>(null);
  const stepRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    gsap.registerPlugin(ScrollTrigger);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const timers: number[] = [];
    const cleanups: Array<() => void> = [];
    let visible = false;

    const every = (ms: number, fn: () => void) => {
      const id = window.setInterval(() => {
        if (visible) fn();
      }, ms);
      timers.push(id);
    };

    /* ---- static fallbacks (also the initial SSR-equivalent state) ---- */
    const spark: number[] = Array.from({ length: SPARK_N }, (_, i) => 0.45 + Math.sin(i / 3) * 0.2 + rand(-0.06, 0.06));
    const drawSpark = () => {
      const w = 200;
      const h = 56;
      const pts = spark.map((v, i) => `${((i / (SPARK_N - 1)) * w).toFixed(1)},${(h - v * h).toFixed(1)}`).join(" ");
      sparkRef.current?.setAttribute("points", pts);
      sparkFillRef.current?.setAttribute("points", `0,${h} ${pts} ${w},${h}`);
    };
    drawSpark();

    if (reduced) {
      if (codeRef.current) codeRef.current.textContent = CODE;
      if (wireRef.current) wireRef.current.textContent = WIRE_PLAIN;
      if (wireStateRef.current) wireStateRef.current.textContent = "decoded";
      stepRefs.current.forEach((s) => s?.setAttribute("data-done", "1"));
      return;
    }

    /* ---- pause demos when offscreen ---- */
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        root.classList.toggle("lab-cap-c-paused", !visible);
      },
      { threshold: 0.05 }
    );
    io.observe(root);
    cleanups.push(() => io.disconnect());

    /* ---- lane width for queue keyframes ---- */
    const setLaneW = () => {
      const lw = laneWrapRef.current;
      if (lw) lw.style.setProperty("--lane-w", `${lw.clientWidth}px`);
    };
    setLaneW();
    window.addEventListener("resize", setLaneW);
    cleanups.push(() => window.removeEventListener("resize", setLaneW));

    /* ---- 01: code typing itself ---- */
    let ci = 0;
    let hold = 0;
    every(32, () => {
      const el = codeRef.current;
      if (!el) return;
      if (ci <= CODE.length) {
        el.textContent = CODE.slice(0, ci);
        ci += CODE[ci] === " " ? 2 : 1;
      } else if (++hold > 70) {
        ci = 0;
        hold = 0;
      }
    });

    /* ---- 02: concurrency counters (simulated) ---- */
    let sess = 240;
    every(700, () => {
      sess = Math.round(Math.min(480, Math.max(160, sess + rand(-40, 46))));
      if (sessRef.current) sessRef.current.textContent = String(sess);
      if (rpsRef.current) rpsRef.current.textContent = (sess * rand(3.6, 4.4)).toFixed(0);
      if (barRef.current) barRef.current.style.transform = `scaleX(${(sess / 500).toFixed(3)})`;
    });

    /* ---- 03: wire payload decrypt scramble ---- */
    let frame = 0;
    every(55, () => {
      const el = wireRef.current;
      if (!el) return;
      const cycle = 110;
      const t = frame % cycle;
      const resolved = Math.max(0, Math.min(WIRE_PLAIN.length, Math.floor((t - 20) * 0.9)));
      let out = WIRE_PLAIN.slice(0, resolved);
      for (let k = resolved; k < WIRE_PLAIN.length; k++) out += HEX[(Math.random() * 16) | 0];
      el.textContent = out;
      if (wireStateRef.current) {
        wireStateRef.current.textContent = t < 20 ? "intercepted" : resolved < WIRE_PLAIN.length ? "decrypting" : "decoded";
      }
      frame++;
    });

    /* ---- 04: agent pipeline + token sparkline ---- */
    let step = 0;
    every(900, () => {
      stepRefs.current.forEach((s, i) => {
        if (!s) return;
        s.setAttribute("data-on", i === step ? "1" : "0");
        s.setAttribute("data-done", i < step ? "1" : "0");
      });
      step = (step + 1) % (AGENT_STEPS.length + 1);
    });
    every(260, () => {
      const last = spark[spark.length - 1];
      spark.shift();
      spark.push(Math.min(0.95, Math.max(0.08, last + rand(-0.14, 0.14))));
      drawSpark();
      if (tokRef.current) tokRef.current.textContent = String(Math.round(40 + spark[spark.length - 1] * 120));
    });

    /* ---- scroll stagger + hover spotlight / tilt ---- */
    const ctx = gsap.context(() => {
      const cards = cardRefs.current.filter((c): c is HTMLElement => !!c);
      gsap.set(cards, { opacity: 0, y: 60, rotateX: -12, scale: 0.96, transformOrigin: "50% 100%" });
      ScrollTrigger.batch(cards, {
        start: "top 88%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            opacity: 1,
            y: 0,
            rotateX: 0,
            scale: 1,
            duration: 1.1,
            ease: "expo.out",
            stagger: 0.12,
          }),
      });

      if (!canHover) return;
      cards.forEach((card) => {
        const rx = gsap.quickTo(card, "rotateX", { duration: 0.6, ease: "power3.out" });
        const ry = gsap.quickTo(card, "rotateY", { duration: 0.6, ease: "power3.out" });
        const onMove = (e: PointerEvent) => {
          const r = card.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
          card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
          rx((0.5 - py) * 8);
          ry((px - 0.5) * 10);
        };
        const onEnter = () => gsap.to(card, { "--spot": 1, duration: 0.4, ease: "power2.out" });
        const onLeave = () => {
          rx(0);
          ry(0);
          gsap.to(card, { "--spot": 0, duration: 0.6, ease: "power2.out" });
        };
        card.addEventListener("pointermove", onMove);
        card.addEventListener("pointerenter", onEnter);
        card.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
          card.removeEventListener("pointermove", onMove);
          card.removeEventListener("pointerenter", onEnter);
          card.removeEventListener("pointerleave", onLeave);
        });
      });
    }, root);

    return () => {
      timers.forEach((id) => window.clearInterval(id));
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

  const jobs = Array.from({ length: LANES }, (_, lane) =>
    Array.from({ length: 3 }, (_, j) => ({
      key: `${lane}-${j}`,
      dur: 2.2 + ((lane * 7 + j * 3) % 5) * 0.35,
      delay: -(j * 1.1 + lane * 0.45),
      ok: (lane + j) % 2,
    }))
  );

  const renderDemo = (c: Cap) => {
    switch (c.demo) {
      case "code":
        return (
          <div className="lab-cap-c-demo">
            <div className="lab-cap-c-chrome">
              <span className="lab-cap-c-dot" />
              <span>route.ts</span>
              <span className="ml-auto">ts · node</span>
            </div>
            <pre className="lab-cap-c-code" aria-hidden="true">
              <span ref={codeRef} />
              <span className="lab-cap-c-caret" />
            </pre>
          </div>
        );
      case "queue":
        return (
          <div className="lab-cap-c-demo" aria-hidden="true">
            <div className="lab-cap-c-chrome">
              <span className="lab-cap-c-dot" />
              <span>workers</span>
              <span className="ml-auto">simulated</span>
            </div>
            <div ref={laneWrapRef} className="px-0 py-1">
              {jobs.map((lane, li) => (
                <div key={li} className="lab-cap-c-lane">
                  {lane.map((j) => (
                    <span
                      key={j.key}
                      className="lab-cap-c-job"
                      data-ok={j.ok}
                      style={{ animationDuration: `${j.dur}s`, animationDelay: `${j.delay}s` }}
                    />
                  ))}
                  <span className="lab-cap-c-worker" />
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-px border-t border-white/5 bg-white/5">
              <div className="bg-[#09090c] px-3 py-2.5">
                <div className="text-[.55rem] uppercase tracking-[.16em] text-faint">sessions</div>
                <span ref={sessRef} className="font-display text-[1.6rem] font-bold tabular-nums text-text">
                  240
                </span>
              </div>
              <div className="bg-[#09090c] px-3 py-2.5">
                <div className="text-[.55rem] uppercase tracking-[.16em] text-faint">req / s</div>
                <span ref={rpsRef} className="font-display text-[1.6rem] font-bold tabular-nums text-accent">
                  960
                </span>
              </div>
            </div>
            <div className="px-3 pb-3 pt-1">
              <div ref={barRef} className="lab-cap-c-bar" style={{ transform: "scaleX(.48)" }} />
            </div>
          </div>
        );
      case "wire":
        return (
          <div className="lab-cap-c-demo" aria-hidden="true">
            <div className="lab-cap-c-chrome">
              <span className="relative inline-block h-[10px] w-[10px]">
                <span className="lab-cap-c-ring" />
                <span className="absolute inset-[2px] rounded-full bg-accent3" />
              </span>
              <span>POST /v3/handshake</span>
              <span ref={wireStateRef} className="ml-auto text-accent">
                intercepted
              </span>
            </div>
            <div className="px-3 py-3 text-[.66rem] leading-relaxed">
              <div className="text-faint">&gt; 200 · application/octet-stream</div>
              <span ref={wireRef} className="mt-1 block break-all text-text/90">
                {WIRE_PLAIN}
              </span>
            </div>
          </div>
        );
      case "agent":
        return (
          <div className="lab-cap-c-demo" aria-hidden="true">
            <div className="lab-cap-c-chrome">
              <span className="lab-cap-c-dot" />
              <span>agent run</span>
              <span className="ml-auto">
                <span ref={tokRef} className="tabular-nums text-accent">
                  96
                </span>{" "}
                tok/s
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 px-3 pt-3">
              {AGENT_STEPS.map((s, i) => (
                <span
                  key={s}
                  ref={(el) => {
                    stepRefs.current[i] = el;
                  }}
                  className="lab-cap-c-step"
                >
                  {s}
                </span>
              ))}
            </div>
            <svg viewBox="0 0 200 56" preserveAspectRatio="none" className="mt-2 block h-14 w-full">
              <defs>
                <linearGradient id="lab-cap-c-grad" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#ccff3d" stopOpacity=".28" />
                  <stop offset="100%" stopColor="#ccff3d" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon ref={sparkFillRef} fill="url(#lab-cap-c-grad)" points="" />
              <polyline
                ref={sparkRef}
                fill="none"
                stroke="#ccff3d"
                strokeWidth="1.4"
                vectorEffect="non-scaling-stroke"
                points=""
              />
            </svg>
          </div>
        );
    }
  };

  return (
    <section
      ref={rootRef}
      data-section-name="02 / CAPABILITIES"
      className="relative pad-x py-[clamp(3rem,10vh,8rem)]"
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="mb-[clamp(2rem,5vh,3.5rem)] flex flex-wrap items-end justify-between gap-6">
        <div>
          <div className="font-mono text-[.66rem] uppercase tracking-[.2em] text-accent">/02 — capabilities</div>
          <h2 className="mt-3 font-display text-[clamp(2.4rem,6vw,5.5rem)] font-bold leading-[.95] tracking-[-.04em] text-text">
            Areas of focus,
            <br />
            <span className="text-muted">running live.</span>
          </h2>
        </div>
        <div className="flex items-center gap-2 font-mono text-[.6rem] uppercase tracking-[.18em] text-faint">
          <span className="lab-cap-c-dot" /> 4 systems · nominal
        </div>
      </header>

      <div className="lab-cap-c-grid">
        {CAPS.map((c, i) => (
          <article
            key={c.id}
            ref={(el) => {
              cardRefs.current[i] = el;
            }}
            data-cursor="hover"
            className={`lab-cap-c-card ${c.span}`}
          >
            <div className="lab-cap-c-inner">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-mono text-[.66rem] tracking-[.18em] text-accent">/{c.id}</span>
                <span className="font-mono text-[.56rem] uppercase tracking-[.16em] text-faint">{c.summary}</span>
              </div>
              <h3 className="mt-3 font-display text-[clamp(1.5rem,2.6vw,2.3rem)] font-bold leading-[1.02] tracking-[-.03em] text-text">
                {c.title}
              </h3>
              <p className="mt-3 max-w-[56ch] text-[.88rem] leading-relaxed text-muted">{c.body}</p>
              <div className="mt-auto pt-5">{renderDemo(c)}</div>
              <ul className="mt-4 flex flex-wrap gap-1.5">
                {c.tags.map((t) => (
                  <li
                    key={t}
                    className="rounded-full border border-line px-2.5 py-1 font-mono text-[.56rem] uppercase tracking-[.14em] text-muted"
                  >
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
