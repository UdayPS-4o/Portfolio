"use client";

import { useEffect, useRef, useState } from "react";
import SectionHeading from "@/components/mythic/SectionHeading";

/* ------------------------------------------------------------------ data */

type Cat = "A" | "B" | "C" | "D";
type Filter = "ALL" | Cat;

const GROUPS: { id: Cat; title: string; short: string; color: string; items: string[] }[] = [
  {
    id: "A",
    title: "RPA, Automation & RE",
    short: "Automation / RE",
    color: "#ccff3d",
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
    short: "Frontend",
    color: "#7c5cff",
    items: ["React", "Next.js", "TypeScript", "Tailwind", "React Native"],
  },
  {
    id: "C",
    title: "Backend & DB",
    short: "Backend & DB",
    color: "#ff5c7c",
    items: ["Node.js", "Python", "PHP", "PostgreSQL", "MongoDB"],
  },
  {
    id: "D",
    title: "Cloud & Infra",
    short: "Cloud & Infra",
    color: "#5ce1ff",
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

const TOTAL = GROUPS.reduce((n, g) => n + g.items.length, 0);

/* --------------------------------------------------------------- physics */

type Body = {
  label: string;
  cat: Cat;
  color: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  textW: number; // measured label width (unscaled)
  total: number; // full pill width (unscaled)
  r: number; // capsule radius (unscaled)
  hl: number; // half-length of capsule core segment (unscaled)
  invMass: number;
  s: number; // current visual/physical scale
  alpha: number;
  glow: number;
  hover: number;
  spawnAt: number; // ms timestamp; Infinity = not scheduled
  spawned: boolean;
  entered: boolean; // crossed into the box from above (ceiling active)
};

const GRAVITY = 1900; // px/s^2
const STEP = 1 / 120;
const MAX_SUB = 6;
const ITER = 3;
const RESTITUTION = 0.28;
const ATTRACT = 26; // spring accel per px toward center for matching skills
const ATTRACT_DAMP = 5;

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

function collide(a: Body, b: Body, dragged: Body | null) {
  const as = a.s;
  const bs = b.s;
  const ar = a.r * as;
  const br = b.r * bs;
  const ah = a.hl * as;
  const bh = b.hl * bs;
  const rs = ar + br;

  // horizontal capsules: closest points between two horizontal segments
  const dy = b.y - a.y;
  if (dy > rs || dy < -rs) return;
  const aL = a.x - ah;
  const aR = a.x + ah;
  const bL = b.x - bh;
  const bR = b.x + bh;
  let dx = 0;
  if (bL > aR) dx = bL - aR;
  else if (aL > bR) dx = bR - aL;

  const d2 = dx * dx + dy * dy;
  if (d2 >= rs * rs) return;

  let d = Math.sqrt(d2);
  let nx: number;
  let ny: number;
  if (d < 1e-4) {
    nx = b.x >= a.x ? 1 : -1;
    ny = 0;
    d = 0;
  } else {
    nx = dx / d;
    ny = dy / d;
  }

  const ima = a === dragged ? 0 : a.invMass;
  const imb = b === dragged ? 0 : b.invMass;
  const sum = ima + imb;
  if (sum === 0) return;

  // positional correction
  const pen = rs - d;
  const corr = (pen / sum) * 0.75;
  a.x -= nx * corr * ima;
  a.y -= ny * corr * ima;
  b.x += nx * corr * imb;
  b.y += ny * corr * imb;

  // impulse
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const vn = rvx * nx + rvy * ny;
  if (vn < 0) {
    const j = (-(1 + RESTITUTION) * vn) / sum;
    a.vx -= j * nx * ima;
    a.vy -= j * ny * ima;
    b.vx += j * nx * imb;
    b.vy += j * ny * imb;

    // a little tangential friction so stacks settle
    const tx = -ny;
    const ty = nx;
    const vt = rvx * tx + rvy * ty;
    const jt = (-vt / sum) * 0.12;
    a.vx -= jt * tx * ima;
    a.vy -= jt * ty * ima;
    b.vx += jt * tx * imb;
    b.vy += jt * ty * imb;
  }
}

function hitTest(b: Body, px: number, py: number) {
  if (!b.spawned) return false;
  const r = b.r * b.s;
  const h = b.hl * b.s;
  const dx = Math.max(Math.abs(px - b.x) - h, 0);
  const dy = py - b.y;
  return dx * dx + dy * dy <= r * r;
}

/* ------------------------------------------------------------- component */

export default function SkillsA() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fontProbeRef = useRef<HTMLSpanElement>(null);
  const filterRef = useRef<Filter>("ALL");
  const shakeRef = useRef<(() => void) | null>(null);

  const [filter, setFilter] = useState<Filter>("ALL");
  const [reduced, setReduced] = useState(false);
  const [grabbing, setGrabbing] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  useEffect(() => {
    if (reduced) return;
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!section || !stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let fontSize = 14;
    let fontFamily = "ui-monospace, monospace";
    let raf = 0;
    let running = false;
    let started = false; // drop-in has been triggered
    let last = 0;
    let acc = 0;
    let ringA = 0;
    let ringSpin = 0;
    let disposed = false;

    const bodies: Body[] = [];
    for (const g of GROUPS) {
      for (const label of g.items) {
        bodies.push({
          label,
          cat: g.id,
          color: g.color,
          x: 0,
          y: 0,
          vx: 0,
          vy: 0,
          textW: 0,
          total: 0,
          r: 17,
          hl: 0,
          invMass: 1,
          s: 1,
          alpha: 1,
          glow: 0,
          hover: 0,
          spawnAt: Infinity,
          spawned: false,
          entered: false,
        });
      }
    }

    /* ---------- measuring ---------- */
    const font = () => `500 ${fontSize}px ${fontFamily}`;
    const measure = () => {
      if (fontProbeRef.current) {
        const ff = getComputedStyle(fontProbeRef.current).fontFamily;
        if (ff) fontFamily = ff;
      }
      ctx.font = font();
      const r = Math.round(fontSize * 1.22);
      const pad = Math.round(fontSize * 1.0);
      const dot = Math.round(fontSize * 0.45);
      const gap = Math.round(fontSize * 0.6);
      for (const b of bodies) {
        b.textW = ctx.measureText(b.label).width;
        b.r = r;
        b.total = pad * 2 + dot + gap + b.textW;
        b.hl = Math.max(0, b.total / 2 - r);
        const area = 4 * b.hl * r + Math.PI * r * r;
        b.invMass = 1000 / area;
      }
    };

    /* ---------- sizing ---------- */
    const resize = () => {
      const rect = stage.getBoundingClientRect();
      const nw = Math.max(1, Math.round(rect.width));
      const nh = Math.max(1, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(nw * dpr);
      canvas.height = Math.round(nh * dpr);
      canvas.style.width = `${nw}px`;
      canvas.style.height = `${nh}px`;
      const nextFont = nw < 640 ? 12 : 14;
      const fontChanged = nextFont !== fontSize || W === 0;
      W = nw;
      H = nh;
      fontSize = nextFont;
      if (fontChanged) measure();
      for (const b of bodies) {
        if (!b.spawned) continue;
        const ext = (b.hl + b.r) * b.s;
        b.x = ext * 2 > W ? W / 2 : clamp(b.x, ext, W - ext);
        if (b.entered) b.y = clamp(b.y, b.r * b.s, H - b.r * b.s);
      }
      if (!running) draw();
    };

    /* ---------- drop-in ---------- */
    const order = bodies.map((_, i) => i).sort(() => Math.random() - 0.5);
    const scheduleDrop = (now: number) => {
      order.forEach((idx, k) => {
        const b = bodies[idx];
        b.spawned = false;
        b.entered = false;
        b.spawnAt = now + 120 + k * 75;
      });
    };
    const spawn = (b: Body) => {
      const ext = (b.hl + b.r) * b.s;
      b.x = ext * 2 > W ? W / 2 : ext + Math.random() * Math.max(0, W - ext * 2);
      b.y = -b.r - 20 - Math.random() * 160;
      b.vx = (Math.random() - 0.5) * 220;
      b.vy = 200 + Math.random() * 260;
      b.spawned = true;
    };

    /* ---------- pointer / drag ---------- */
    let dragged: Body | null = null;
    let grabDX = 0;
    let grabDY = 0;
    let ptrX = -9999;
    let ptrY = -9999;
    let hovered: Body | null = null;
    let pointerId: number | null = null;

    const local = (e: { clientX: number; clientY: number }) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const pick = (x: number, y: number) => {
      for (let i = bodies.length - 1; i >= 0; i--) {
        if (hitTest(bodies[i], x, y)) return bodies[i];
      }
      return null;
    };

    const onDown = (e: PointerEvent) => {
      const p = local(e);
      const b = pick(p.x, p.y);
      if (!b) return;
      dragged = b;
      grabDX = p.x - b.x;
      grabDY = p.y - b.y;
      ptrX = p.x;
      ptrY = p.y;
      pointerId = e.pointerId;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      // bring to front
      const i = bodies.indexOf(b);
      if (i >= 0) {
        bodies.splice(i, 1);
        bodies.push(b);
      }
      setGrabbing(true);
      e.preventDefault();
    };
    const onMove = (e: PointerEvent) => {
      const p = local(e);
      ptrX = p.x;
      ptrY = p.y;
      if (!dragged) {
        hovered = pick(p.x, p.y);
        canvas.style.cursor = hovered ? "grab" : "default";
      } else {
        canvas.style.cursor = "grabbing";
      }
    };
    const release = (e: PointerEvent) => {
      if (pointerId !== null && e.pointerId !== pointerId) return;
      if (dragged) {
        const sp = Math.hypot(dragged.vx, dragged.vy);
        const max = 2600;
        if (sp > max) {
          dragged.vx = (dragged.vx / sp) * max;
          dragged.vy = (dragged.vy / sp) * max;
        }
      }
      dragged = null;
      pointerId = null;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        /* noop */
      }
      canvas.style.cursor = "default";
      setGrabbing(false);
    };
    const onLeave = () => {
      if (!dragged) {
        hovered = null;
        ptrX = ptrY = -9999;
      }
    };
    // block page scroll on touch only when the gesture starts on a pill
    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const p = local(t);
      if (pick(p.x, p.y)) e.preventDefault();
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("touchstart", onTouchStart, { passive: false });

    shakeRef.current = () => {
      for (const b of bodies) {
        if (!b.spawned || b === dragged) continue;
        b.vy -= 700 + Math.random() * 900;
        b.vx += (Math.random() - 0.5) * 900;
      }
      if (!started) {
        started = true;
        scheduleDrop(performance.now());
      }
    };

    /* ---------- simulation ---------- */
    const step = (dt: number, now: number) => {
      const f = filterRef.current;
      const cx = W / 2;
      const cy = H * 0.44;

      for (const b of bodies) {
        if (!b.spawned) {
          if (now >= b.spawnAt) spawn(b);
          else continue;
        }
        if (b === dragged) {
          const tx = ptrX - grabDX;
          const ty = ptrY - grabDY;
          b.vx = (tx - b.x) * 22;
          b.vy = (ty - b.y) * 22;
        } else {
          const match = f === "ALL" || b.cat === f;
          if (f !== "ALL" && match) {
            b.vx += (cx - b.x) * ATTRACT * dt;
            b.vy += (cy - b.y) * ATTRACT * dt;
            const k = 1 - ATTRACT_DAMP * dt;
            b.vx *= k;
            b.vy *= k;
          } else {
            b.vy += GRAVITY * dt;
            const k = 1 - 0.35 * dt;
            b.vx *= k;
            b.vy *= k;
          }
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      }

      for (let it = 0; it < ITER; it++) {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          if (!a.spawned) continue;
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            if (!b.spawned) continue;
            collide(a, b, dragged);
          }
        }
      }

      // walls
      for (const b of bodies) {
        if (!b.spawned) continue;
        const r = b.r * b.s;
        const ext = b.hl * b.s + r;
        if (ext * 2 > W) {
          b.x = W / 2;
          b.vx = 0;
        } else if (b.x - ext < 0) {
          b.x = ext;
          if (b.vx < 0) b.vx = -b.vx * 0.4;
        } else if (b.x + ext > W) {
          b.x = W - ext;
          if (b.vx > 0) b.vx = -b.vx * 0.4;
        }
        if (b.y + r > H) {
          b.y = H - r;
          if (b.vy > 0) b.vy = -b.vy * 0.3;
          b.vx *= 0.985;
        }
        if (!b.entered && b.y - r >= 0) b.entered = true;
        if (b.entered && b.y - r < 0) {
          b.y = r;
          if (b.vy < 0) b.vy = -b.vy * 0.4;
        }
      }
    };

    /* ---------- render ---------- */
    const capsule = (x: number, y: number, h: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x - h, y - r);
      ctx.lineTo(x + h, y - r);
      ctx.arc(x + h, y, r, -Math.PI / 2, Math.PI / 2);
      ctx.lineTo(x - h, y + r);
      ctx.arc(x - h, y, r, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.closePath();
    };

    const hexA = (hex: string, a: number) => {
      const n = parseInt(hex.slice(1), 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a.toFixed(3)})`;
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      // attractor ring
      if (ringA > 0.01) {
        const cx = W / 2;
        const cy = H * 0.44;
        const col = GROUPS.find((g) => g.id === filterRef.current)?.color ?? "#ccff3d";
        ctx.save();
        ctx.globalAlpha = ringA;
        ctx.strokeStyle = hexA(col, 0.35);
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 7]);
        ctx.lineDashOffset = -ringSpin;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(W, H) * 0.32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W, H) * 0.45);
        grd.addColorStop(0, hexA(col, 0.09));
        grd.addColorStop(1, hexA(col, 0));
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, W, H);
        // crosshair
        ctx.strokeStyle = hexA(col, 0.4);
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy);
        ctx.lineTo(cx + 8, cy);
        ctx.moveTo(cx, cy - 8);
        ctx.lineTo(cx, cy + 8);
        ctx.stroke();
        ctx.restore();
      }

      ctx.font = font();
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const pad = Math.round(fontSize * 1.0);
      const dot = Math.round(fontSize * 0.45);
      const gap = Math.round(fontSize * 0.6);

      for (const b of bodies) {
        if (!b.spawned) continue;
        const s = b.s;
        const r = b.r * s;
        const h = b.hl * s;
        ctx.globalAlpha = b.alpha;

        capsule(b.x, b.y, h, r);
        if (b.glow > 0.01) {
          ctx.shadowColor = hexA(b.color, 0.55 * b.glow);
          ctx.shadowBlur = 26 * b.glow;
        }
        ctx.fillStyle = b.glow > 0.01 ? "#15151b" : "#121217";
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowColor = "transparent";

        const edge = Math.max(b.glow, b.hover);
        ctx.lineWidth = 1;
        ctx.strokeStyle =
          edge > 0.01 ? hexA(b.color, 0.25 + 0.6 * edge) : "rgba(255,255,255,0.12)";
        ctx.stroke();

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.scale(s, s);
        const left = -b.total / 2 + pad;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(left + dot / 2, 0, dot / 2, 0, Math.PI * 2);
        ctx.fill();
        const t = Math.max(b.glow, b.hover * 0.7);
        const c = Math.round(178 + 70 * t);
        ctx.fillStyle = `rgb(${c},${c},${Math.round(c + 6 * (1 - t))})`;
        ctx.fillText(b.label, left + dot + gap, 0.5);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };

    /* ---------- loop ---------- */
    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      const now = performance.now();
      let dt = last ? (t - last) / 1000 : STEP;
      last = t;
      if (dt > 1 / 20) dt = 1 / 20;

      // visual state easing (frame-rate independent)
      const f = filterRef.current;
      const e = 1 - Math.exp(-dt * 9);
      for (const b of bodies) {
        const match = f === "ALL" || b.cat === f;
        const ts = match ? 1 : 0.58;
        const ta = match ? 1 : 0.26;
        const tg = f !== "ALL" && match ? 1 : 0;
        const th = b === hovered || b === dragged ? 1 : 0;
        b.s += (ts - b.s) * e;
        b.alpha += (ta - b.alpha) * e;
        b.glow += (tg - b.glow) * e;
        b.hover += (th - b.hover) * (1 - Math.exp(-dt * 14));
      }
      ringA += ((f === "ALL" ? 0 : 1) - ringA) * e;
      ringSpin += dt * 18;

      acc += dt;
      let n = 0;
      while (acc >= STEP && n < MAX_SUB) {
        step(STEP, now);
        acc -= STEP;
        n++;
      }
      if (n === MAX_SUB) acc = 0;
      draw();
    };

    const start = () => {
      if (running || disposed) return;
      running = true;
      last = 0;
      acc = 0;
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    /* ---------- observers ---------- */
    const ro = new ResizeObserver(() => resize());
    ro.observe(stage);
    resize();

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          if (!started && entry.intersectionRatio >= 0.2) {
            started = true;
            scheduleDrop(performance.now());
          }
          start();
        } else {
          stop();
        }
      },
      { threshold: [0, 0.2, 0.5] }
    );
    io.observe(stage);

    let fontsReady = false;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (disposed || fontsReady) return;
          fontsReady = true;
          measure();
          if (!running) draw();
        })
        .catch(() => {
          /* noop */
        });
    }

    return () => {
      disposed = true;
      stop();
      ro.disconnect();
      io.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("touchstart", onTouchStart);
      shakeRef.current = null;
    };
  }, [reduced]);

  const filters: { id: Filter; label: string; count: number; color: string }[] = [
    { id: "ALL", label: "All", count: TOTAL, color: "#ededf0" },
    ...GROUPS.map((g) => ({ id: g.id as Filter, label: g.short, count: g.items.length, color: g.color })),
  ];

  return (
    <section
      ref={sectionRef}
      data-section-name="05 / SKILLS"
      className="lab-skills-a-root relative pad-x py-[clamp(2rem,6vh,3.5rem)] md:py-[clamp(5rem,14vh,11rem)]"
    >
      <SectionHeading index="05" title="SKILLS" sub="tools & technologies" />

      <span ref={fontProbeRef} aria-hidden="true" className="pointer-events-none absolute font-mono opacity-0">
        probe
      </span>

      <div className="mt-[clamp(2.5rem,6vh,4.5rem)] flex flex-wrap items-center justify-between gap-4">
        <div role="group" aria-label="Filter skills by category" className="flex flex-wrap gap-2">
          {filters.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter((cur) => (cur === f.id && f.id !== "ALL" ? "ALL" : f.id))}
                className={`lab-skills-a-filter group flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-[.7rem] uppercase tracking-[.14em] transition-colors duration-300 ${
                  active ? "border-transparent text-bg" : "border-line text-muted hover:text-text"
                }`}
                style={active ? { background: f.color, boxShadow: `0 0 24px ${f.color}55` } : undefined}
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 rounded-full"
                  style={{ background: active ? "#070709" : f.color }}
                />
                {f.label}
                <span className={active ? "opacity-60" : "text-faint"}>{String(f.count).padStart(2, "0")}</span>
              </button>
            );
          })}
        </div>

        {!reduced && (
          <button
            type="button"
            onClick={() => shakeRef.current?.()}
            className="rounded-full border border-line px-3.5 py-1.5 font-mono text-[.7rem] uppercase tracking-[.14em] text-muted transition-colors hover:border-accent hover:text-accent"
          >
            ↯ Shake
          </button>
        )}
      </div>

      {reduced ? (
        <div className="mt-6 grid gap-6 border-t border-line pt-6 md:grid-cols-2">
          {GROUPS.map((g) => {
            const dim = filter !== "ALL" && filter !== g.id;
            return (
              <div key={g.id} style={{ opacity: dim ? 0.3 : 1 }}>
                <h3 className="mb-3 font-mono text-[.68rem] uppercase tracking-[.22em] text-muted">
                  <span className="mr-2" style={{ color: g.color }}>
                    [{g.id}]
                  </span>
                  {g.title}
                </h3>
                <ul aria-label={g.title} className="flex flex-wrap gap-2.5">
                  {g.items.map((it) => (
                    <li
                      key={it}
                      className="flex items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 font-mono text-[.8rem] text-text/80"
                      style={{
                        borderColor: !dim && filter !== "ALL" ? g.color : "rgba(255,255,255,0.12)",
                      }}
                    >
                      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: g.color }} />
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      ) : (
        <>
          <div
            ref={stageRef}
            className={`lab-skills-a-stage relative mt-6 overflow-hidden rounded-2xl border border-line ${
              grabbing ? "lab-skills-a-grabbing" : ""
            }`}
          >
            <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 block h-full w-full" />
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 font-mono text-[.62rem] uppercase tracking-[.2em] text-faint">
              <span className="lab-skills-a-live inline-block h-1.5 w-1.5 rounded-full bg-accent" />
              sim · {TOTAL} bodies · g = 9.8
            </div>
            <div className="pointer-events-none absolute bottom-4 right-4 font-mono text-[.62rem] uppercase tracking-[.2em] text-faint">
              drag · fling · filter
            </div>
          </div>

          <div className="sr-only">
            {GROUPS.map((g) => (
              <ul key={g.id} aria-label={g.title}>
                {g.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            ))}
          </div>
        </>
      )}

      <style>{`
        .lab-skills-a-stage {
          height: clamp(440px, 72vh, 640px);
          background:
            radial-gradient(120% 80% at 50% 110%, rgba(204,255,61,0.05), transparent 60%),
            linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px) 0 0 / 40px 40px,
            linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px) 0 0 / 40px 40px,
            #0b0b0e;
          touch-action: pan-y;
          user-select: none;
          -webkit-user-select: none;
        }
        .lab-skills-a-stage::after {
          content: "";
          position: absolute;
          left: 0; right: 0; bottom: 0;
          height: 1px;
          background: linear-gradient(90deg, transparent, rgba(204,255,61,0.35), transparent);
          pointer-events: none;
        }
        .lab-skills-a-grabbing canvas { cursor: grabbing; }
        .lab-skills-a-live { animation: lab-skills-a-blink 1.4s steps(1) infinite; }
        @keyframes lab-skills-a-blink { 50% { opacity: 0.2; } }
        .lab-skills-a-filter:focus-visible { outline: 1px solid #ccff3d; outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) {
          .lab-skills-a-live { animation: none; }
        }
      `}</style>
    </section>
  );
}
