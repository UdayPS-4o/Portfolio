"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PERSON, SKILLS } from "../_shared/content";
import {
  clamp,
  copyText,
  createScrollTimeline,
  createSound,
  hasWebGL,
  isTouch,
  prefersReducedMotion,
  rng,
  smooth,
  span,
  startLoop,
} from "../_shared/kit";
import { AboutSheet, ContactSheet, PROJECTS, ProjectSheet, ROLES, RoleSheet } from "./Sheets";
import type { Flight, WireRow } from "./scene/flight";
import { locate, PAGE_VH, presence, restOf, SCENE_IDS, type SceneId } from "./timeline";
import s from "./v4.module.css";

const NAV: { id: SceneId; label: string; covers: SceneId[] }[] = [
  { id: "hero", label: "Uday", covers: ["hero"] },
  { id: "about", label: "About", covers: ["about"] },
  { id: "akin", label: "Akin", covers: ["akin"] },
  { id: "tradyon", label: "Tradyon", covers: ["tradyon"] },
  { id: "delivo", label: "Delivo", covers: ["delivo"] },
  { id: "fieldops", label: "Projects", covers: ["fieldops", "ehr", "ecommerce", "ticketing", "copytrading"] },
  { id: "skills", label: "Skills", covers: ["skills"] },
  { id: "contact", label: "Contact", covers: ["contact"] },
];
const BIRD = "M4 21c5-1 8-4 10-8 1-5 5-8 10-7 3 0 5 2 5 5l5 2-5 1c-1 6-5 10-11 10l-3 0-9 5-5 0 7-6-5-1z";
const PINS = [
  [110, 330],
  [292, 420],
  [476, 300],
  [658, 390],
];
const SK = SCENE_IDS.indexOf("skills");
const LIT: Partial<Record<SceneId, true>> = {
  ehr: true,
  ecommerce: true,
  ticketing: true,
  copytrading: true,
};

export default function Murmuration({ fonts, family }: { fonts: string; family: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    grip = useRef<HTMLDivElement>(null),
    perches = useRef<HTMLDivElement>(null),
    bank = useRef<HTMLDivElement>(null),
    ruler = useRef<HTMLDivElement>(null),
    title = useRef<HTMLHeadingElement>(null);
  const flight = useRef<Flight | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [active, setActive] = useState<SceneId>("hero"),
    [flipped, setFlipped] = useState<string | null>(null),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [ready, setReady] = useState(false);
  const flipRef = useRef<string | null>(null);
  flipRef.current = flipped;

  // a hidden page cannot take the focus, so it is handed over when the flight arrives
  const goal = useRef<{ id: SceneId; from: Element | null; until: number } | null>(null);
  const go = useCallback((id: SceneId) => {
    const i = SCENE_IDS.indexOf(id),
      p = restOf(i),
      here = line.current?.progress ?? 0;
    // long hops cut to just before the stop and fly the last stretch
    if (Math.abs(p - here) > 0.2 && !prefersReducedMotion())
      line.current?.goTo(p + (p > here ? -0.075 : 0.075), "auto");
    requestAnimationFrame(() => line.current?.goTo(p));
    goal.current = { id, from: document.activeElement, until: performance.now() + 4000 };
  }, []);
  /** The word itself. From the first screen the flock scatters and writes it again. */
  const spell = useCallback(() => {
    const f = flight.current;
    if (!f) return;
    f.burst();
    f.borrow("uday", 5);
    snd.current?.noise({ dur: 1.2, freq: 500, to: 1400, gain: 0.2, q: 0.5 });
  }, []);
  // turning a page keeps the keyboard on it
  const turned = useRef<string | null>(null);
  useEffect(() => {
    const id = flipped ?? turned.current;
    turned.current = flipped;
    if (!id) return;
    const at = document.activeElement;
    const sec = root.current?.querySelector<HTMLElement>(`[data-scene="${id}"]`);
    if (!sec || (at && at !== document.body && !sec.contains(at))) return;
    const face = sec.querySelector<HTMLElement>(`[data-face="${flipped ? "back" : "front"}"]`);
    if (!face) return;
    const t = window.setInterval(() => {
      if (face.style.visibility === "hidden") return;
      window.clearInterval(t);
      face.querySelector<HTMLElement>("[data-turn]")?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearInterval(t);
  }, [flipped]);
  const flip = useCallback((id: string) => {
    setFlipped((f) => (f === id ? null : id));
    snd.current?.noise({ dur: 0.22, freq: 2400, to: 700, gain: 0.12, q: 0.7 });
  }, []);

  useEffect(() => {
    const el = root.current!,
      cv = canvas.current!,
      reduced = prefersReducedMotion();
    const tl = createScrollTimeline({ lambda: 6 });
    line.current = tl;
    const audio = createSound("v4-sound", 0.5);
    snd.current = audio;
    let dead = false,
      now: SceneId = "hero",
      lastRush = 0;
    const sheets = [...el.querySelectorAll<HTMLElement>("[data-scene]")].map((e) => ({
      el: e,
      i: SCENE_IDS.indexOf(e.dataset.scene as SceneId),
      id: e.dataset.scene!,
      swing: e.querySelector<HTMLElement>("[data-swing]"),
      flip: e.querySelector<HTMLElement>("[data-flip]"),
      front: e.querySelector<HTMLElement>('[data-face="front"]'),
      back: e.querySelector<HTMLElement>('[data-face="back"]'),
      side: -1,
      a: 0,
      av: 0,
      f: 0,
      fv: 0,
      v: -1,
      drag: 0,
      held: false,
    }));
    const cities = [...el.querySelectorAll<HTMLElement>("[data-city]")],
      tags = [...el.querySelectorAll<HTMLElement>("[data-skill]")],
      heads = [...el.querySelectorAll<HTMLElement>("[data-group]")];

    /* The page is laid out for the height that is left when a phone shows its address bar. When the bar slides
       away the painting simply goes on further down: nothing is measured again and nothing jumps. */
    const touch = isTouch(),
      size = { w: 0, h: 0, c: 0 };
    const measure = () => {
      const w = window.innerWidth,
        ih = window.innerHeight,
        was = { ...size };
      if (!touch) {
        size.w = w;
        size.h = size.c = ih;
      } else {
        const small = ruler.current?.offsetHeight || ih,
          large = (ruler.current?.firstElementChild as HTMLElement | null)?.offsetHeight || ih;
        if (w !== size.w || ih < size.h - 1 || ih > size.h + 130) {
          size.h = Math.min(small, ih);
          size.c = 0;
        }
        size.w = w;
        size.c = Math.max(size.c, large, ih);
      }
      if (was.w === size.w && was.h === size.h && was.c === size.c) return false;
      el.style.setProperty("--H", `${size.h}px`);
      el.style.setProperty("--stage", `${size.c}px`);
      el.toggleAttribute("data-tall", size.h >= 740);
      return true;
    };

    let hit = 76,
      below = 40,
      pan = 0,
      floorY = 0,
      panNow = -1; // a perch button never reaches up into the row above
    const headAt = heads.map(() => ({ x: 0, y: 0 })),
      tagAt = tags.map(() => 1),
      tagTf: string[] = [];
    const layWires = () => {
      const f = flight.current;
      if (!f) return;
      const W = size.w,
        H = size.h,
        upright = W / H < 0.8,
        low = !upright && H <= 480,
        small = upright || low,
        tablet = upright && W >= 600,
        runOn = small || W < 1180;
      const pad = tablet ? 44 : small ? 14 : runOn ? 48 : W * 0.075,
        gap = small ? 6 : 14,
        rows: WireRow[] = [];
      type Item = { el: HTMLElement; id: number; w: number };
      const lines: Item[][] = [];
      let n = 0,
        row: Item[] = [],
        used = -gap;
      SKILLS.forEach((g, gi) => {
        // wide screens: one wire per group. Phones: groups run on, each introduced by its dark tag
        const hw = heads[gi].offsetWidth,
          next = tags[n].offsetWidth;
        if (row.length && (!runOn || used + gap * 2 + hw + next > W - pad * 2)) {
          lines.push(row);
          row = [];
          used = -gap;
        }
        row.push({ el: heads[gi], id: -1 - gi, w: hw });
        used += gap + hw;
        g.items.forEach(() => {
          const t = tags[n],
            w = t.offsetWidth;
          if (used + gap + w > W - pad * 2 && row.length) {
            lines.push(row);
            row = [];
            used = -gap;
          }
          row.push({ el: t, id: n, w });
          used += gap + w;
          n++;
        });
      });
      lines.push(row);
      // when the wires need more room than the screen has, scrolling on tips the view down along the poles
      const top = tablet ? 250 : upright ? 158 : low ? 98 : H < 660 ? 178 : 206,
        last = H - (small ? 88 : 116),
        fit = (last - top) / Math.max(1, lines.length - 1);
      const step = clamp(fit, upright ? 58 : low ? 52 : 70, tablet ? 150 : small ? 74 : 118);
      pan = Math.max(0, top + step * (lines.length - 1) - last);
      floorY = last + 26;
      panNow = -1;
      lines.forEach((row, r) => {
        const sum = row.reduce((a, b) => a + b.w, 0),
          g = Math.min(small ? 26 : 46, (W - pad * 2 - sum) / Math.max(1, row.length - 1));
        let x = small ? pad : pad + (W - pad * 2 - sum - g * (row.length - 1)) * (r % 2 ? 0.7 : 0.3);
        const y = top + r * step,
          out: WireRow = { y, birds: [] };
        row.forEach((it) => {
          const c = x + it.w / 2;
          if (it.id >= 0) out.birds.push({ id: it.id, x: c });
          else headAt[-1 - it.id] = { x, y: y + 9 };
          x += it.w + g;
        });
        rows.push(out);
      });
      hit = Math.max(44, Math.min(small ? 64 : 76, step));
      perches.current?.style.setProperty("--hit", `${hit}px`);
      below = small ? 28 : 40;
      f.setWires(rows, Math.min(tablet ? 70 : small ? 44 : 55, (step - 28) * 1.3), pan ? floorY : Infinity);
    };
    /** names that have gone up past the title or down past the edge fade away */
    const clear = (y: number) => (pan ? clamp((y - 84) / 18) * clamp((floorY - y) / 14) : 1);
    const more = (b: HTMLElement) =>
      b.toggleAttribute("data-more", b.scrollHeight - b.clientHeight - b.scrollTop > 6);
    const bodies = [...el.querySelectorAll<HTMLElement>("[data-body]")],
      onMore = (e: Event) => more(e.currentTarget as HTMLElement);
    bodies.forEach((b) => b.addEventListener("scroll", onMore, { passive: true }));
    const relayout = () => {
      const { w: W, h: H, c: C } = size,
        tops: Partial<Record<SceneId, number>> = {},
        portrait = W / H < 0.8;
      if (portrait)
        sheets.forEach((q) => {
          if (q.front) tops[SCENE_IDS[q.i]] = H - 58 - q.front.offsetHeight;
          else if (q.id === "hero") tops.hero = H - q.el.offsetHeight - 34;
        });
      const one = sheets.find((q) => q.id === "about")!.el;
      flight.current?.resize(W, H, C, portrait ? 0 : one.offsetLeft + one.offsetWidth, tops);
      layWires();
      bodies.forEach(more);
    };
    const resize = () => {
      const at = tl.target,
        h = size.h,
        w = size.w;
      if (!measure()) return;
      if (h !== size.h || w !== size.w) tl.goTo(at, "auto");
      /* a turned phone stays at its stop */ relayout();
    };
    measure();
    bodies.forEach(more);
    el.toggleAttribute("data-start", true);

    void (async () => {
      if (!hasWebGL()) {
        el.dataset.flat = "1";
        return;
      }
      try {
        await Promise.race([
          Promise.allSettled([document.fonts.load(`700 80px ${family}`), document.fonts.ready]),
          new Promise((r) => setTimeout(r, 2500)),
        ]);
        const { createFlight } = await import("./scene/flight");
        if (dead) return;
        const made = createFlight(cv, grip.current!, family, {
          onRush: (p) => audio.noise({ dur: 0.9, freq: 900, to: 260, gain: 0.22 * p, q: 0.5 }),
          onPluck: (r, p) => {
            const f = [392, 349, 294, 262, 220, 196, 175, 165, 147, 131, 123, 110][r] ?? 110;
            audio.tone(f, { type: "triangle", dur: 0.9, gain: 0.1 + 0.12 * p });
            audio.tone(f * 2.01, { dur: 0.4, gain: 0.05 * p });
          },
          onGather: (on) => {
            el.dataset.gather = on ? "1" : "";
            if (on) audio.noise({ dur: 0.7, freq: 300, to: 1200, gain: 0.12, q: 0.8 });
          },
          onSun: () => undefined,
        });
        await made.ready;
        if (dead) return made.dispose();
        flight.current = made;
        el.dataset.ready = "1";
        measure();
        relayout();
        setReady(true);
      } catch (err) {
        console.warn("Flock could not start; showing the still sky.", err);
        flight.current = null;
        el.dataset.flat = "1";
      }
    })();
    window.addEventListener("resize", resize);

    /* pages swing when dragged */
    const offs = sheets.map((q) => {
      const h = q.swing;
      if (!h) return () => undefined;
      let x0 = 0;
      const dn = (e: PointerEvent) => {
        if (e.button > 0 || e.ctrlKey || (e.target as HTMLElement).closest("a,button")) return;
        q.held = true;
        x0 = e.clientX;
        h.style.cursor = "grabbing";
      };
      const mv = (e: PointerEvent) => {
        if (q.held) q.drag = clamp((e.clientX - x0) / 9, -26, 26);
      };
      const upq = () => {
        q.held = false;
        q.drag = 0;
        h.style.cursor = "";
      };
      h.addEventListener("pointerdown", dn);
      window.addEventListener("pointermove", mv, { passive: true });
      window.addEventListener("pointerup", upq);
      window.addEventListener("pointercancel", upq);
      return () => {
        h.removeEventListener("pointerdown", dn);
        window.removeEventListener("pointermove", mv);
        window.removeEventListener("pointerup", upq);
        window.removeEventListener("pointercancel", upq);
      };
    });

    let typed = "",
      aim = 0,
      aimAt = -1e9;
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") setFlipped(null);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        // quick presses count on from the stop already asked for
        const from = !e.repeat && performance.now() - aimAt < 1200 ? aim : SCENE_IDS.indexOf(now);
        aim = clamp(from + (e.key === "ArrowRight" ? 1 : -1), 0, SCENE_IDS.length - 1);
        aimAt = performance.now();
        go(SCENE_IDS[aim]);
      }
      typed = (typed + e.key.toLowerCase()).slice(-4);
      if (typed === "uday") {
        typed = "";
        spell();
      }
    };
    window.addEventListener("keydown", key);

    const stop = startLoop((dt0, time) => {
      const dt = Math.min(dt0, 0.045);
      const p = tl.update(dt0),
        pl = locate(p, reduced);
      const slid = pl.i !== SK ? 0 : pl.t > 0 ? pan : pan * smooth(span(pl.h, 0.34, 0.6));
      flight.current?.frame(dt0, pl, slid);
      const cur = SCENE_IDS[pl.t > 0.5 ? Math.min(pl.i + 1, SCENE_IDS.length - 1) : pl.i];
      if (cur !== now) {
        now = cur;
        setActive(cur);
        el.toggleAttribute("data-start", cur === "hero");
        setFlipped(null);
        el.dataset.lit = LIT[cur] ? "1" : "";
        if (Math.abs(tl.velocity) > 0.01 && time - lastRush > 0.5) {
          lastRush = time;
          audio.noise({ dur: 1.5, freq: 420, to: 1500, gain: 0.2, q: 0.6 });
        }
      }
      for (const q of sheets) {
        const { v, dir } = presence(p, q.i, reduced);
        const show = v > 0.004;
        if (v !== q.v) {
          q.v = v;
          q.el.style.visibility = show ? "visible" : "hidden";
          q.el.style.opacity = String(v);
          q.el.toggleAttribute("data-off", v <= 0.8);
          if (q.id === "hero" && bank.current) bank.current.style.transform = `translateY(${(1 - v) * 105}%)`;
        }
        const g = goal.current;
        if (g && g.id === q.id && v > 0.5) {
          goal.current = null;
          const at = document.activeElement;
          if (performance.now() < g.until && (at === g.from || at === document.body))
            q.el.focus({ preventScroll: true });
        }
        if (!show || !q.swing) continue;
        const wind = reduced || Math.abs(tl.velocity) < 0.002 ? 0 : clamp(tl.velocity * -22, -4, 4);
        const aim = q.held ? -q.drag : wind;
        q.av += ((aim - q.a) * 46 - q.av * (q.held ? 11 : 3.4)) * dt;
        q.a += q.av * dt;
        if (!q.held && (reduced || (aim === 0 && Math.abs(q.a) < 0.02 && Math.abs(q.av) < 0.06)))
          q.a = q.av = 0;
        const turned = flipRef.current === q.id ? 180 : 0;
        if (reduced) q.f = turned;
        else {
          q.fv += ((turned - q.f) * 70 - q.fv * 11) * dt;
          q.f += q.fv * dt;
          if (Math.abs(q.f - turned) < 0.05 && Math.abs(q.fv) < 0.4) {
            q.f = turned;
            q.fv = 0;
          }
        }
        const lift = reduced ? 0 : (1 - v) * (dir < 0 ? -78 : 62);
        q.swing.style.transform = `perspective(1400px) translateY(${(1 - v) * (dir < 0 ? -30 : -60)}px) rotateX(${lift.toFixed(2)}deg) rotateZ(${q.a.toFixed(3)}deg)`;
        if (q.flip) q.flip.style.transform = `rotateY(${q.f.toFixed(2)}deg)`;
        // only the side facing you can be seen, focused or pressed
        const side = q.f > 90 ? 1 : 0;
        if (side !== q.side && q.front && q.back) {
          q.side = side;
          q.front.style.visibility = side ? "hidden" : "";
          q.back.style.visibility = side ? "" : "hidden";
        }
      }
      const f = flight.current;
      if (!f) return;
      if (now === "akin") {
        const on = pl.i === 2 && pl.m > 0.985 && pl.t === 0;
        cities.forEach((c, k) => {
          const q = f.point("akin", (PINS[k][0] - 384) / 16, (240 - PINS[k][1]) / 16 - 1.6);
          c.style.opacity = on ? "1" : "0";
          c.style.transform = `translate(-50%,0) translate(${q.x}px,${q.y}px)`;
        });
      } else if (cities[0]?.style.opacity !== "0") cities.forEach((c) => (c.style.opacity = "0"));
      if (cur === "skills") {
        tags.forEach((t, k) => {
          const q = f.perch(k);
          if (!q) return;
          const tf = `translate(-50%,0) translate(${q.x.toFixed(1)}px,${(q.y + below - hit).toFixed(1)}px)`;
          if (tf !== tagTf[k]) t.style.transform = tagTf[k] = tf;
          const c = clear(q.y + 9);
          if (c !== tagAt[k]) {
            tagAt[k] = c;
            t.style.opacity = String(c);
            t.style.visibility = c < 0.05 ? "hidden" : "";
          }
        });
        if (slid !== panNow) {
          panNow = slid;
          heads.forEach((e, k) => {
            const y = headAt[k].y - slid;
            e.style.transform = `translate(${headAt[k].x}px, ${y}px)`;
            e.style.opacity = String(clear(y));
          });
          if (title.current) {
            title.current.style.transform = `translateY(${-slid}px)`;
            title.current.style.opacity = String(clamp(1 - slid / 22));
          }
        }
      }
    });
    // soft wind while sound is on
    const gust = window.setInterval(() => {
      if (audio.on && !document.hidden)
        audio.noise({ dur: 3.6, freq: 240 + Math.random() * 200, to: 180, gain: 0.05, q: 0.4 });
    }, 2600);
    return () => {
      dead = true;
      stop();
      window.clearInterval(gust);
      offs.forEach((x) => x());
      bodies.forEach((b) => b.removeEventListener("scroll", onMore));
      window.removeEventListener("resize", resize);
      window.removeEventListener("keydown", key);
      flight.current?.dispose();
      flight.current = null;
      audio.dispose();
    };
  }, [family, go, spell]);

  const reeds = useMemo(() => {
    const r = rng(21);
    return Array.from({ length: 64 }, (_, i) => {
      const x = i * 23 + r() * 20,
        h = 40 + r() * 110 * (0.5 + 0.5 * Math.sin(i * 0.9)),
        b = (r() - 0.35) * 40;
      return `M${x.toFixed(0)} 200Q${(x + b * 0.2).toFixed(0)} ${(200 - h * 0.6).toFixed(0)} ${(x + b).toFixed(0)} ${(200 - h).toFixed(0)}Q${(x + b * 0.3 + 4).toFixed(0)} ${(200 - h * 0.5).toFixed(0)} ${(x + 7).toFixed(0)} 200Z`;
    }).join("");
  }, []);
  const toggle = () => {
    const v = !sound;
    setSound(v);
    snd.current?.setOn(v);
    if (v) snd.current?.noise({ dur: 1.4, freq: 500, to: 1300, gain: 0.2, q: 0.5 });
  };
  const copy = async () => {
    if (await copyText(PERSON.email)) {
      setCopied(true);
      flight.current?.borrow("envelope", 3.2);
      snd.current?.tone(660, { dur: 0.3, gain: 0.12, to: 990 });
      window.setTimeout(() => setCopied(false), 3400);
    }
  };
  const sheet = { flipped, onFlip: flip };
  const nextOf = (i: number) => (i < PROJECTS.length - 1 ? PROJECTS[i + 1].short : "Skills");
  let sk = -1;

  return (
    <div ref={root} className={`${fonts} ${s.root}`} data-variant="4" data-ready={ready || undefined}>
      <style>{`html,body{background:#e9a48c!important}html ::selection{background:#e08a78;color:#17142a}`}</style>
      <noscript>
        <style>{`.${s.stage}{position:static!important;height:auto!important}.${s.sheet}{position:static!important;visibility:visible!important;opacity:1!important}.${s.track}{height:auto!important}`}</style>
      </noscript>
      <main className={s.track} style={{ height: `calc(var(--H) * ${PAGE_VH / 100})` }}>
        <div className={s.stage}>
          <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
          <div ref={ruler} className={s.ruler} aria-hidden="true">
            <i />
          </div>
          <div ref={grip} className={s.sun} aria-hidden="true" />
          <nav className={s.wire} aria-label="Sections">
            <svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">
              <path d="M0 2Q50 22 100 2" />
            </svg>
            {NAV.map((n, i) => {
              const u = (i + 0.5) / NAV.length,
                on = n.covers.includes(active);
              return (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => (on ? spell() : go(n.id))}
                  aria-current={on ? "true" : undefined}
                  style={{ left: `${u * 100}%`, "--sag": 4 * u * (1 - u) } as React.CSSProperties}
                >
                  <svg viewBox="0 0 38 32" aria-hidden="true" data-face={i < 4 ? "r" : "l"}>
                    <path d={BIRD} />
                  </svg>
                  <span>{n.label}</span>
                </button>
              );
            })}
          </nav>

          <div ref={bank} className={s.bank} aria-hidden="true">
            <svg viewBox="0 0 1440 200" preserveAspectRatio="none">
              <path d={reeds} />
            </svg>
          </div>
          <section className={s.hero} data-scene="hero" tabIndex={-1} aria-label="Introduction">
            <div>
              <h1
                onClick={() => {
                  flight.current?.borrow("murmur", 1.6);
                  snd.current?.noise({ dur: 0.9, freq: 500, to: 1300, gain: 0.2, q: 0.5 });
                }}
              >
                {PERSON.name}
              </h1>
              <p className={s.role}>{PERSON.headline}</p>
            </div>
            <div className={s.intro}>
              <p>{PERSON.summary}</p>
              <p className={s.cue}>
                Scroll to fly with the flock. Your <span className={s.mouse}>pointer</span>
                <span className={s.finger}>finger</span> is a falcon: press and hold to gather the birds, let
                go to scatter them.
              </p>
            </div>
          </section>

          <AboutSheet {...sheet} />
          <RoleSheet role={ROLES[0]} side="right" {...sheet} />
          <RoleSheet role={ROLES[1]} side="left" {...sheet} />
          <RoleSheet role={ROLES[2]} side="right" {...sheet} />
          {PROJECTS.map((p, i) => (
            <ProjectSheet
              key={p.id}
              project={p}
              side={i % 2 ? "right" : "left"}
              next={nextOf(i)}
              onNext={() => go(i < PROJECTS.length - 1 ? PROJECTS[i + 1].id : "skills")}
              {...sheet}
            />
          ))}
          <div className={s.cities} aria-hidden="true">
            {ROLES[0].cities?.map((c) => (
              <span key={c} data-city="">
                {c}
              </span>
            ))}
          </div>

          <section className={s.skills} data-scene="skills" tabIndex={-1} aria-label="Skills">
            <h2 ref={title}>
              Skills <small>Run your pointer across a wire, or tap a bird.</small>
            </h2>
            <div ref={perches} className={s.perches}>
              {SKILLS.map((g) => (
                <div key={g.id} className={s.group}>
                  <h3 data-group="">
                    {g.title}
                    <span className={s.sr}>: {g.items.join(", ")}</span>
                  </h3>
                  <ul>
                    {g.items.map((it) => {
                      const id = ++sk;
                      return (
                        <li key={it} data-skill="">
                          <button
                            type="button"
                            onClick={() => {
                              flight.current?.flyOff(id);
                              snd.current?.tone(1800 + id * 40, { dur: 0.12, to: 2600, gain: 0.07 });
                              snd.current?.noise({ dur: 0.35, freq: 1400, to: 500, gain: 0.14 });
                            }}
                          >
                            <span>{it}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
          <ContactSheet {...sheet} copied={copied} onCopy={copy} />
          <button type="button" className={s.sound} aria-pressed={sound} onClick={toggle}>
            {sound ? "Sound on" : "Sound off"}
          </button>
        </div>
      </main>
    </div>
  );
}
