"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Inter_Tight } from "next/font/google";

/* Variable font (wght 100–900) — the kinetic axis the whole hero plays on. */
const kinetic = Inter_Tight({ subsets: ["latin"], display: "swap" });

const NAME_LINES = [["UDAY", "PRATAP"], ["SINGH", "PARIHAR"]] as const;
const ROLES = ["FULL-STACK", "RPA & AUTOMATION", "REVERSE ENGINEERING"] as const;
const ROLES_STATIC = "FULL-STACK · RPA & AUTOMATION · REVERSE ENGINEERING";
const COPY =
  "I build production features and ruthless automation: LLM-powered products, agentic workflows, and tools that thrive where the documentation runs out.";

const BOOT: ReadonlyArray<readonly [string, string]> = [
  ["sys", "udayps.kernel v2.0 — booting"],
  ["ok", "mount /dev/portfolio"],
  ["ok", "load module full-stack"],
  ["ok", "load module rpa+automation"],
  ["ok", "load module reverse-engineering"],
  ["..", "spawn agentic workflows"],
  ["ok", "llm-powered products online"],
  ["warn", "docs not found — proceeding anyway"],
  ["ok", "ready. move the cursor; the name is listening"],
];

/** the hidden layer under the spotlight: the hero's own physics, as source */
const CODE = `// lab-hero-c :: glyph field
for (const g of glyphs) {
  const d = Math.hypot(px - g.cx, py - g.cy);
  const f = Math.max(0, 1 - d / R);
  const e = f * f * (3 - 2 * f);      // smoothstep
  g.w  += (220 + e * 680 - g.w) * 0.16; // wght 220 → 900
  g.tx += (dx * e * 0.22 - g.tx) * 0.14; // magnet
  g.el.style.fontVariationSettings = \`"wght" \${g.w|0}\`;
}
spot.r += (180 + speed * 0.6 - spot.r) * 0.1;
role.scramble(ROLES[i++ % 3], { glyphs: "!<>-_/[]{}=+*^?#01" });
term.type(BOOT[n], { cps: 55 });   // never blocks the main thread
io.observe(section) // pause offscreen, resume on enter
`;

const SCRAMBLE = "!<>-_\\/[]{}=+*^?#01";
const LOG_CLASS: Record<string, string> = {
  sys: "text-muted",
  ok: "text-accent",
  "..": "text-accent2",
  warn: "text-accent3",
  evt: "text-faint",
};

type Glyph = {
  slot: HTMLSpanElement;
  inner: HTMLSpanElement;
  ch: string;
  line: number;
  cx: number;
  cy: number;
  w: number;
  tx: number;
  ty: number;
  e: number;
  kick: number;
};

export default function HeroC() {
  const root = useRef<HTMLElement>(null);
  const nameEl = useRef<HTMLHeadingElement>(null);
  const roleEl = useRef<HTMLSpanElement>(null);
  const termEl = useRef<HTMLDivElement>(null);
  const readXY = useRef<HTMLSpanElement>(null);
  const readW = useRef<HTMLSpanElement>(null);
  const clockEl = useRef<HTMLSpanElement>(null);
  const ringEl = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sec = root.current;
    const name = nameEl.current;
    const term = termEl.current;
    if (!sec || !name || !term) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const timers: number[] = [];
    const cleanups: Array<() => void> = [];
    let disposed = false;
    let raf = 0;

    /* ── live IST clock ── */
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const clock = () => {
      if (clockEl.current) clockEl.current.textContent = `${fmt.format(new Date())} IST`;
    };
    clock();
    const clockId = window.setInterval(clock, 1000);
    cleanups.push(() => window.clearInterval(clockId));

    /* ── terminal helpers (imperative DOM, cleared on mount + unmount) ── */
    term.innerHTML = "";
    const addLine = (tag: string, text: string) => {
      const row = document.createElement("div");
      row.className = "lab-hero-c-row";
      const t = document.createElement("span");
      t.className = `${LOG_CLASS[tag] ?? "text-muted"} lab-hero-c-tag`;
      t.textContent = `[${tag.padEnd(4, " ")}]`;
      const body = document.createElement("span");
      body.className = "text-text/80";
      row.append(t, body);
      term.appendChild(row);
      while (term.children.length > 11) term.firstElementChild?.remove();
      return body;
    };
    cleanups.push(() => {
      term.innerHTML = "";
    });

    /* ── reduced motion: everything printed, static weights, no loops ── */
    if (reduced) {
      BOOT.forEach(([tag, text]) => {
        addLine(tag, text).textContent = text;
      });
      if (roleEl.current) roleEl.current.textContent = ROLES_STATIC;
      return () => {
        disposed = true;
        cleanups.forEach((fn) => fn());
      };
    }

    /* ── glyphs ── */
    const glyphs: Glyph[] = Array.from(
      name.querySelectorAll<HTMLSpanElement>(".lab-hero-c-slot")
    ).map((slot) => ({
      slot,
      inner: slot.firstElementChild as HTMLSpanElement,
      ch: slot.dataset.ch ?? "",
      line: Number(slot.dataset.line ?? 0),
      cx: 0,
      cy: 0,
      w: 220,
      tx: 0,
      ty: 0,
      e: 0,
      kick: 0,
    }));

    /* Fix each slot's width at a mid weight so weight swells never reflow
       neighbours — centres stay stable, the type overflows its slot instead. */
    const measure = () => {
      if (disposed) return;
      glyphs.forEach((g) => {
        g.slot.style.width = "";
        g.slot.style.fontVariationSettings = `"wght" 520`;
      });
      const widths = glyphs.map((g) => g.slot.getBoundingClientRect().width);
      glyphs.forEach((g, i) => {
        g.slot.style.width = `${widths[i]}px`;
        g.slot.style.fontVariationSettings = `"wght" ${g.w | 0}`;
      });
      const sr = sec.getBoundingClientRect();
      glyphs.forEach((g) => {
        const r = g.slot.getBoundingClientRect();
        g.cx = r.left + r.width / 2 - sr.left - g.tx;
        g.cy = r.top + r.height / 2 - sr.top - g.ty;
      });
    };
    measure();
    document.fonts?.ready.then(() => measure());
    let roRaf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(roRaf);
      roRaf = requestAnimationFrame(measure);
    });
    ro.observe(sec);
    cleanups.push(() => {
      ro.disconnect();
      cancelAnimationFrame(roRaf);
    });

    const ctx = gsap.context(() => {
      gsap.fromTo(
        glyphs.map((g) => g.inner),
        { yPercent: 115, rotate: 8, autoAlpha: 0 },
        {
          yPercent: 0,
          rotate: 0,
          autoAlpha: 1,
          duration: 1.1,
          ease: "expo.out",
          stagger: { each: 0.035, from: "start" },
          delay: 0.15,
        }
      );
      gsap.from(".lab-hero-c-rise", {
        y: 24,
        autoAlpha: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.08,
        delay: 0.6,
      });
    }, sec);

    /* ── text scramble (rAF, cancelable) ── */
    let scrRaf = 0;
    const scrambleTo = (el: HTMLElement, to: string, dur = 900) => {
      cancelAnimationFrame(scrRaf);
      const from = el.textContent ?? "";
      const len = Math.max(from.length, to.length);
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / dur);
        let out = "";
        for (let i = 0; i < len; i++) {
          const lock = (i / len) * 0.7 + 0.3;
          if (p >= lock) out += to[i] ?? "";
          else if (p > lock - 0.45) out += SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];
          else out += from[i] ?? "";
        }
        el.textContent = out;
        if (p < 1) scrRaf = requestAnimationFrame(step);
      };
      scrRaf = requestAnimationFrame(step);
    };
    cleanups.push(() => cancelAnimationFrame(scrRaf));

    let roleIdx = 0;
    const roleTick = () => {
      if (disposed || !roleEl.current) return;
      scrambleTo(roleEl.current, ROLES[roleIdx % ROLES.length]);
      roleIdx++;
    };
    timers.push(window.setTimeout(roleTick, 700));
    const roleId = window.setInterval(roleTick, 3200);
    cleanups.push(() => window.clearInterval(roleId));

    /* ── boot log typer ── */
    let bootDone = false;
    const typeLine = (n: number) => {
      if (disposed) return;
      if (n >= BOOT.length) {
        bootDone = true;
        return;
      }
      const [tag, text] = BOOT[n];
      const body = addLine(tag, "");
      body.classList.add("lab-hero-c-caret");
      let i = 0;
      const type = () => {
        if (disposed) return;
        i = Math.min(text.length, i + 1 + ((Math.random() * 2) | 0));
        body.textContent = text.slice(0, i);
        if (i < text.length) timers.push(window.setTimeout(type, 14 + Math.random() * 26));
        else {
          body.classList.remove("lab-hero-c-caret");
          timers.push(window.setTimeout(() => typeLine(n + 1), tag === ".." ? 520 : 150));
        }
      };
      type();
    };
    timers.push(window.setTimeout(() => typeLine(0), 450));
    cleanups.push(() => timers.forEach((t) => window.clearTimeout(t)));

    const logEvt = (text: string) => {
      if (!bootDone || disposed) return;
      addLine("evt", text).textContent = text;
    };

    /* ── pointer ── */
    const ptr = { x: -9999, y: -9999, last: 0, seen: false };
    const onMove = (e: PointerEvent) => {
      const sr = sec.getBoundingClientRect();
      ptr.x = e.clientX - sr.left;
      ptr.y = e.clientY - sr.top;
      ptr.last = performance.now();
      ptr.seen = true;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    cleanups.push(() => window.removeEventListener("pointermove", onMove));

    /* click a glyph: weight punch + log */
    const onClick = (e: MouseEvent) => {
      const slot = (e.target as Element | null)?.closest?.<HTMLSpanElement>(".lab-hero-c-slot");
      if (!slot) return;
      const g = glyphs.find((x) => x.slot === slot);
      if (!g) return;
      g.kick = 1;
      logEvt(`glyph "${g.ch}" punched · wght ${g.w | 0} → 900`);
    };
    name.addEventListener("click", onClick);
    cleanups.push(() => name.removeEventListener("click", onClick));

    /* ── frame loop (paused offscreen / hidden tab) ── */
    const cur = { x: 0, y: 0, r: 180, vx: 0, vy: 0 };
    let inView = true;
    let lastNear = "";
    let lastNearAt = 0;
    const frame = (now: number) => {
      raf = 0;
      if (disposed || !inView || document.hidden) return;
      const W = sec.clientWidth;
      const H = sec.clientHeight;
      const live = fine && ptr.seen && now - ptr.last < 2600 && ptr.y > -40 && ptr.y < H + 40;
      let px: number;
      let py: number;
      if (live) {
        px = ptr.x;
        py = ptr.y;
      } else {
        /* autopilot: a Lissajous drift over the name block */
        const nr = name.getBoundingClientRect();
        const sr = sec.getBoundingClientRect();
        const t = now / 1000;
        px = nr.left - sr.left + nr.width * (0.5 + 0.46 * Math.sin(t * 0.55));
        py = nr.top - sr.top + nr.height * (0.5 + 0.42 * Math.sin(t * 0.9 + 1.2));
      }
      const ox = cur.x;
      const oy = cur.y;
      cur.x += (px - cur.x) * 0.16;
      cur.y += (py - cur.y) * 0.16;
      const speed = Math.hypot(cur.x - ox, cur.y - oy);
      cur.r += (170 + Math.min(speed * 5, 160) - cur.r) * 0.1;
      sec.style.setProperty("--lab-hero-c-x", `${cur.x.toFixed(1)}px`);
      sec.style.setProperty("--lab-hero-c-y", `${cur.y.toFixed(1)}px`);
      sec.style.setProperty("--lab-hero-c-r", `${cur.r.toFixed(1)}px`);
      if (ringEl.current)
        ringEl.current.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) translate(-50%, -50%)`;

      const R = Math.max(150, W * 0.15);
      let sum = 0;
      let best: Glyph | null = null;
      for (const g of glyphs) {
        const dx = cur.x - g.cx;
        const dy = cur.y - g.cy;
        const d = Math.hypot(dx, dy);
        const f = Math.max(0, 1 - d / R);
        const e = f * f * (3 - 2 * f);
        g.kick *= 0.92;
        const target = 220 + e * 680 + g.kick * (900 - 220);
        g.w += (Math.min(900, target) - g.w) * 0.16;
        g.tx += (dx * e * 0.22 - g.tx) * 0.14;
        g.ty += (dy * e * 0.22 - g.ty) * 0.14;
        g.e += (e - g.e) * 0.2;
        const s = 1 + g.e * 0.05 + g.kick * 0.18;
        g.slot.style.fontVariationSettings = `"wght" ${g.w | 0}`;
        g.slot.style.transform = `translate3d(${g.tx.toFixed(2)}px, ${g.ty.toFixed(2)}px, 0) scale(${s.toFixed(3)})`;
        if (g.line === 1) {
          g.slot.style.color = `rgba(204,255,61,${Math.min(1, g.e * 1.4 + g.kick).toFixed(3)})`;
        } else {
          const k = Math.min(1, g.e * 0.9 + g.kick);
          const r = Math.round(237 + (204 - 237) * k);
          const gg = Math.round(237 + (255 - 237) * k);
          const b = Math.round(240 + (61 - 240) * k);
          g.slot.style.color = `rgb(${r},${gg},${b})`;
        }
        sum += g.w;
        if (!best || g.e > best.e) best = g;
      }
      if (readXY.current)
        readXY.current.textContent = `X ${String(Math.round(cur.x)).padStart(4, "0")} · Y ${String(Math.round(cur.y)).padStart(4, "0")}`;
      if (readW.current)
        readW.current.textContent = `ŵ ${Math.round(sum / Math.max(1, glyphs.length))}`;
      if (live && best && best.e > 0.7 && best.ch !== lastNear && now - lastNearAt > 900) {
        lastNear = best.ch;
        lastNearAt = now;
        logEvt(`focus glyph "${best.ch}" · wght ${best.w | 0} · Δ${Math.round((1 - best.e) * R)}px`);
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf && inView && !document.hidden && !disposed) raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      start();
    });
    io.observe(sec);
    const onVis = () => start();
    document.addEventListener("visibilitychange", onVis);
    cleanups.push(() => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      cancelAnimationFrame(raf);
    });
    start();

    return () => {
      disposed = true;
      cleanups.forEach((fn) => fn());
      ctx.revert();
      glyphs.forEach((g) => {
        g.slot.style.cssText = "";
      });
    };
  }, []);

  return (
    <section
      ref={root}
      aria-label="Introduction"
      className="lab-hero-c relative isolate flex min-h-screen flex-col overflow-hidden bg-bg px-[var(--pad,1.5rem)] pb-10 pt-24 text-text"
    >
      <style>{`
        .lab-hero-c { --lab-hero-c-x: 60%; --lab-hero-c-y: 35%; --lab-hero-c-r: 180px; }
        .lab-hero-c-grid {
          background-image:
            linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px);
          background-size: 64px 64px;
          mask-image: radial-gradient(ellipse at 50% 40%, #000 30%, transparent 80%);
          -webkit-mask-image: radial-gradient(ellipse at 50% 40%, #000 30%, transparent 80%);
        }
        .lab-hero-c-hidden {
          background-image:
            linear-gradient(rgba(204,255,61,.22) 1px, transparent 1px),
            linear-gradient(90deg, rgba(204,255,61,.22) 1px, transparent 1px),
            linear-gradient(rgba(204,255,61,.08) 1px, transparent 1px),
            linear-gradient(90deg, rgba(204,255,61,.08) 1px, transparent 1px);
          background-size: 64px 64px, 64px 64px, 16px 16px, 16px 16px;
          mask-image: radial-gradient(circle var(--lab-hero-c-r) at var(--lab-hero-c-x) var(--lab-hero-c-y), #000 0%, rgba(0,0,0,.6) 45%, transparent 100%);
          -webkit-mask-image: radial-gradient(circle var(--lab-hero-c-r) at var(--lab-hero-c-x) var(--lab-hero-c-y), #000 0%, rgba(0,0,0,.6) 45%, transparent 100%);
        }
        .lab-hero-c-code { white-space: pre; color: rgba(204,255,61,.55); }
        .lab-hero-c-glow {
          background: radial-gradient(circle calc(var(--lab-hero-c-r) * 2.2) at var(--lab-hero-c-x) var(--lab-hero-c-y), rgba(124,92,255,.14), transparent 70%);
        }
        .lab-hero-c-ring {
          width: 14px; height: 14px; border: 1px solid rgba(204,255,61,.8); border-radius: 999px;
          box-shadow: 0 0 0 6px rgba(204,255,61,.06);
        }
        .lab-hero-c-slot {
          display: inline-block; text-align: center; will-change: transform, font-variation-settings;
          transform-origin: 50% 60%; cursor: default; font-variation-settings: "wght" 220;
        }
        .lab-hero-c-l2 .lab-hero-c-slot { color: transparent; -webkit-text-stroke: 1.5px rgba(237,237,240,.75); }
        .lab-hero-c-inner { display: inline-block; }
        .lab-hero-c-row { display: flex; gap: .75ch; white-space: pre-wrap; line-height: 1.75; }
        .lab-hero-c-tag { flex: none; }
        .lab-hero-c-caret::after { content: "▌"; color: #ccff3d; animation: lab-hero-c-blink 1s steps(1) infinite; margin-left: 1px; }
        .lab-hero-c-cursor { animation: lab-hero-c-blink 1s steps(1) infinite; }
        @keyframes lab-hero-c-blink { 50% { opacity: 0; } }
        @media (prefers-reduced-motion: reduce) {
          .lab-hero-c-slot { font-variation-settings: "wght" 700 !important; }
          .lab-hero-c-l2 .lab-hero-c-slot { color: transparent !important; }
          .lab-hero-c-ring, .lab-hero-c-hidden { display: none; }
          .lab-hero-c-caret::after, .lab-hero-c-cursor { animation: none; }
        }
      `}</style>

      {/* base grid, violet lamp, hidden code/grid layer revealed by the spotlight */}
      <div aria-hidden="true" className="lab-hero-c-grid pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="lab-hero-c-glow pointer-events-none absolute inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="lab-hero-c-hidden pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div className="lab-hero-c-code absolute inset-0 p-8 font-mono text-[11px] leading-[1.9]">
          {Array.from({ length: 6 }, () => CODE).join("\n")}
        </div>
      </div>
      <div
        ref={ringEl}
        aria-hidden="true"
        className="lab-hero-c-ring pointer-events-none absolute left-0 top-0 z-20 max-md:hidden"
      />

      {/* top rail */}
      <div className="lab-hero-c-rise flex items-center justify-between font-mono text-[.62rem] uppercase tracking-[.24em] text-faint">
        <span>
          <span className="text-accent">00</span> / Signal — kinetic
        </span>
        <span className="flex items-center gap-4">
          <span ref={readXY} className="tabular-nums max-md:hidden">
            X 0000 · Y 0000
          </span>
          <span ref={readW} className="tabular-nums text-muted max-md:hidden">
            ŵ 220
          </span>
          <span ref={clockEl} className="tabular-nums">
            --:--:-- IST
          </span>
        </span>
      </div>

      {/* the name */}
      <h1
        ref={nameEl}
        aria-label="Uday Pratap Singh Parihar"
        className="relative mt-[8vh] select-none leading-[.86] tracking-[-.035em] text-[clamp(2.6rem,10.4vw,11.5rem)]"
        style={{ fontFamily: kinetic.style.fontFamily }}
      >
        {NAME_LINES.map((words, li) => (
          <span
            key={li}
            aria-hidden="true"
            className={`flex flex-wrap gap-x-[.22em] ${li === 1 ? "lab-hero-c-l2 md:pl-[8vw]" : ""}`}
          >
            {words.map((w) => (
              <span key={w} className="inline-flex whitespace-nowrap">
                {w.split("").map((ch, ci) => (
                  <span
                    key={`${w}-${ci}`}
                    className="lab-hero-c-slot"
                    data-ch={ch}
                    data-line={li}
                  >
                    <span className="lab-hero-c-inner">{ch}</span>
                  </span>
                ))}
              </span>
            ))}
          </span>
        ))}
      </h1>

      {/* lower deck: role scramble + copy + CTAs | boot terminal */}
      <div className="mt-auto grid gap-10 pt-12 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-7">
          <p className="lab-hero-c-rise font-mono text-[.72rem] uppercase tracking-[.2em] text-muted md:text-[.8rem]">
            <span className="text-faint">&gt; role:</span>{" "}
            <span ref={roleEl} className="text-accent">
              {ROLES[0]}
            </span>
            <span aria-hidden="true" className="lab-hero-c-cursor ml-1 text-accent">
              _
            </span>
          </p>
          <p className="lab-hero-c-rise mt-5 max-w-[46ch] text-[.95rem] leading-[1.65] text-muted md:text-[1.02rem]">
            {COPY}
          </p>
          <div className="lab-hero-c-rise mt-8 flex gap-4 max-md:flex-col md:items-center">
            <a
              href="#projects"
              className="group relative inline-flex items-center justify-center overflow-hidden border border-accent px-7 py-4 font-mono text-[.66rem] uppercase tracking-[.24em] text-text"
            >
              <span
                aria-hidden="true"
                className="absolute inset-0 origin-left scale-x-0 bg-accent transition-transform duration-500 ease-ease group-hover:scale-x-100"
              />
              <span className="relative z-10 transition-colors duration-300 group-hover:text-bg">
                View case files
              </span>
            </a>
            <a
              href="#contact"
              className="inline-flex items-center justify-center border border-line px-7 py-4 font-mono text-[.66rem] uppercase tracking-[.24em] text-muted transition-colors duration-300 hover:border-accent hover:text-accent"
            >
              Transmit
            </a>
          </div>
        </div>

        <div className="lab-hero-c-rise lg:col-span-5">
          <div className="border border-line bg-bg-soft/80 backdrop-blur-sm">
            <div className="flex items-center justify-between border-b border-line px-4 py-2 font-mono text-[.58rem] uppercase tracking-[.22em] text-faint">
              <span className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                boot.log
              </span>
              <span>tty0 · udayps</span>
            </div>
            <div
              ref={termEl}
              role="log"
              aria-live="off"
              className="h-[15.5rem] overflow-hidden px-4 py-3 font-mono text-[.68rem] md:text-[.72rem]"
            />
          </div>
          <p className="mt-2 font-mono text-[.56rem] uppercase tracking-[.22em] text-faint max-md:hidden">
            hover the name · click a glyph to punch its weight
          </p>
        </div>
      </div>
    </section>
  );
}
