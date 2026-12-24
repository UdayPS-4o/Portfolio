"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { PERSON } from "../_shared/content";
import {
  clamp,
  copyText,
  createScrollTimeline,
  createSound,
  hasWebGL,
  prefersReducedMotion,
  smooth,
  span,
  startLoop,
} from "../_shared/kit";
import { useSnap } from "../_shared/snap";
import { ACTIONS, cardOf, type CardTools } from "./Cards";
import { LineMap } from "./LineMap";
import { LAST, LINE, SNAPS, STOPS } from "./stops";
import type { Engine, Free } from "./scene/engine";
import s from "./metro.module.css";

/** A ride from one stop to another. Scrolling makes one between neighbours; the menu can cross the whole map. */
type Ride = { from: number; to: number; e: number };
const EXPRESS_MS = 1350;
const localTime = () =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: PERSON.timeZone }).format(
    new Date(),
  );

export default function Metro({ font }: { font: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    marker = useRef<HTMLSpanElement>(null),
    sections = useRef<(HTMLElement | null)[]>([]);
  const engine = useRef<Engine | null>(null),
    sound = useRef<ReturnType<typeof createSound> | null>(null),
    jump = useRef<(i: number) => void>(() => {}),
    queued = useRef(false),
    nowRef = useRef(0),
    toastTimer = useRef(0),
    copiedTimer = useRef(0);
  const [now, setNow] = useState(0),
    [step, setStep] = useState(0),
    [open, setOpen] = useState(-1),
    [menu, setMenu] = useState(false),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [noise, setNoise] = useState(false),
    [toast, setToast] = useState(""),
    [copied, setCopied] = useState(false),
    [time, setTime] = useState(localTime),
    [visitor, setVisitor] = useState("");

  const say = useCallback((text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 4000);
  }, []);
  /** The list folds away; the keyboard goes back to the button that opened it. */
  const closeMenu = useCallback(() => {
    const nav = root.current?.querySelector("nav"),
      button = nav?.querySelector<HTMLElement>("[aria-expanded]");
    if (nav?.contains(document.activeElement) && button?.offsetParent) button.focus({ preventScroll: true });
    setMenu(false);
  }, []);
  const go = useCallback(
    (i: number) => {
      closeMenu();
      setOpen(-1);
      jump.current(i);
    },
    [closeMenu],
  );
  const act = useCallback((n?: number) => {
    if (engine.current) engine.current.act(nowRef.current, n);
    else queued.current = true;
  }, []);

  useEffect(() => {
    const id = setInterval(() => setTime(localTime()), 5000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (engine.current) engine.current.shared.name = visitor.trim();
  }, [visitor, ready]);

  useEffect(() => {
    let dead = false;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 5 }),
      sd = createSound("v25-sound", 0.5);
    sound.current = sd;
    const free: Free[] = STOPS.map(() => ({ left: 0, top: 0, right: innerWidth, bottom: innerHeight }));
    const measure = () => {
      const phone = innerWidth < 900 && innerWidth / innerHeight < 0.95;
      sections.current.forEach((el, i) => {
        const card = el?.firstElementChild as HTMLElement | null;
        if (!card || card.hasAttribute("data-open")) return;
        if (phone)
          Object.assign(free[i], {
            left: 6,
            right: innerWidth - 6,
            top: 56,
            bottom: Math.max(180, card.offsetTop - 6),
          });
        else
          Object.assign(free[i], {
            left: card.offsetLeft + card.offsetWidth + 18,
            right: innerWidth - 18,
            top: innerWidth < 1024 ? 64 : 92,
            bottom: innerHeight - 58, // above the buttons in the lower right corner
          });
      });
    };
    measure();
    const watch = new ResizeObserver(() => {
      measure();
      drawn = ""; // the words of the map may have moved, so its little train is placed again
    });
    root.current?.querySelectorAll("nav > ol > li").forEach((li) => watch.observe(li));
    sections.current.forEach((el) => el?.firstElementChild && watch.observe(el.firstElementChild));
    addEventListener("resize", measure);
    void document.fonts.ready.then(measure);

    /* cards travel with the platform: out to the left, in from below */
    let current = 0;
    const wrote: string[] = [];
    let words: HTMLElement[] = [],
      drawn = "",
      settledAt = 0;
    const layout = (r: Ride) => {
      // at rest nothing moves; the map keeps folding its items in and out for a moment after a new chapter
      const key = `${r.from}|${r.to}|${r.e.toFixed(4)}|${innerWidth}`,
        time = performance.now();
      if (key !== drawn) {
        drawn = key;
        settledAt = time;
      } else if (time - settledAt > 900) return;
      sections.current.forEach((el, i) => {
        if (!el) return;
        const leaving = i === r.from,
          arriving = i === r.to && r.to !== r.from;
        let k = 1;
        if (leaving) k = smooth(span(r.e, 0.03, 0.27));
        if (arriving) k = 1 - smooth(span(r.e, 0.7, 0.93));
        const state = `${leaving}|${k.toFixed(4)}`;
        if (wrote[i] === state) return;
        wrote[i] = state;
        el.style.setProperty("--x", leaving && !reduced ? `${-k * 118}%` : "0%");
        el.style.setProperty("--y", arriving && !reduced ? `${k * 112}%` : "0%");
        el.style.visibility = k > 0.995 ? "hidden" : "visible";
        el.style.opacity = reduced ? String(k < 0.5 ? 1 : 0) : "1";
        el.toggleAttribute("data-on", k < 0.4);
      });
      const n = r.e < 0.5 ? r.from : r.to;
      if (n !== current) {
        current = nowRef.current = n;
        setNow(n);
        setStep(0);
      }
      if (!words.length) words = [...(root.current?.querySelectorAll<HTMLElement>("[data-word]") ?? [])];
      if (marker.current && words.length && innerWidth > 1023) {
        const x = (w: HTMLElement) => w.offsetLeft + w.offsetWidth / 2,
          a = x(words[r.from]);
        marker.current.style.transform = `translateX(${a + (x(words[r.to]) - a) * smooth(r.e)}px)`;
      }
    };

    let express: { from: number; to: number; t0: number } | null = null;
    const start = (to: number) => {
      const from = nowRef.current;
      if (to === from && !express) {
        window.scrollTo({
          top: SNAPS[to] * (document.documentElement.scrollHeight - innerHeight),
          behavior: "instant",
        });
        return;
      }
      express = { from, to, t0: performance.now() };
      window.scrollTo({
        top: SNAPS[to] * (document.documentElement.scrollHeight - innerHeight),
        behavior: "instant",
      });
      line.progress = line.target = SNAPS[to];
    };
    jump.current = start;
    const stop = startLoop((dt, t) => {
      const before = line.progress;
      let ride: Ride;
      const p = line.update(dt) * LAST;
      // a long way in one go (End, Home, the scrollbar) becomes one express ride
      if (!express && Math.abs(line.target * LAST - p) > 1.7) {
        line.progress = before;
        express = {
          from: Math.round(before * LAST),
          to: Math.round(line.target * LAST),
          t0: performance.now(),
        };
      }
      if (express) {
        const e = reduced ? 1 : clamp((performance.now() - express.t0) / EXPRESS_MS);
        ride = { from: express.from, to: express.to, e: e < 0.5 ? 2 * e * e : 1 - 2 * (1 - e) ** 2 };
        line.progress = line.target;
        if (e >= 1) express = null;
      } else {
        const q = reduced ? Math.round(p) : p,
          i = Math.min(LAST - 1, Math.floor(q));
        ride = { from: i, to: i + 1, e: q - i };
      }
      layout(ride);
      engine.current?.frame(ride.from, ride.to, ride.e, dt, t);
    });

    void (async () => {
      if (!hasWebGL()) return setFlat(true);
      try {
        const { createEngine } = await import("./scene/engine");
        if (dead || !root.current || !canvas.current) return;
        const family = getComputedStyle(root.current).getPropertyValue("--overpass");
        await Promise.all(
          [700, 800].map((w) => document.fonts.load(`${w} 40px ${family}`).catch(() => null)),
        );
        if (dead) return;
        measure();
        const made = await createEngine(canvas.current, {
          font: family,
          reduced,
          sound: sd,
          free,
          say,
          step: (i, k) => {
            if (i === nowRef.current) setStep(k);
          },
          go: (i) => jump.current(i),
          cursor: (c) => {
            if (canvas.current) canvas.current.style.cursor = c;
          },
        });
        if (dead) return made.dispose();
        engine.current = made;
        Object.assign(canvas.current, { metro: made });
        setReady(true);
        if (queued.current) made.act(nowRef.current);
      } catch (e) {
        console.warn("3D scene unavailable", e);
        setFlat(true);
      }
    })();

    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu();
        setOpen(-1);
      }
      if ((e.target as HTMLElement)?.closest?.("input") || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.key === "Home" || e.key === "End") && !(e.target as HTMLElement)?.closest?.("[role=dialog]")) {
        e.preventDefault();
        start(e.key === "End" ? LAST : 0);
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const base = express ? express.to : nowRef.current;
        setOpen(-1);
        start(clamp(base + (e.key === "ArrowRight" ? 1 : -1), 0, LAST));
      }
    };
    addEventListener("keydown", key);
    return () => {
      dead = true;
      stop();
      watch.disconnect();
      removeEventListener("resize", measure);
      removeEventListener("keydown", key);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
      clearTimeout(toastTimer.current);
      clearTimeout(copiedTimer.current);
    };
  }, [say, closeMenu]);

  // moving on closes an open sheet
  useEffect(() => setOpen(-1), [now]);

  const tools: CardTools = {
    step,
    pick: (n) => {
      setStep(n);
      act(n);
    },
    go,
    copied,
    copy: async () => {
      if (!(await copyText(PERSON.email))) return;
      setCopied(true);
      sound.current?.tone(784, { dur: 0.3, gain: 0.2 });
      clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 3000);
    },
    time,
    visitor,
    setVisitor,
  };
  const toggleNoise = () => {
    sound.current?.setOn(!noise);
    if (!noise) sound.current?.tone(659, { dur: 0.4, gain: 0.2 });
    setNoise(!noise);
  };
  const colors = (i: number) =>
    ({ "--line": LINE[STOPS[i].chapter].color, "--on-line": LINE[STOPS[i].chapter].ink }) as CSSProperties;

  return (
    <div
      ref={root}
      data-variant="25"
      data-ready={ready || flat || undefined}
      data-flat={flat || undefined}
      className={`${s.root} ${font}`}
      style={{ ...colors(now), "--stops": STOPS.length } as CSSProperties}
    >
      <div className={s.track} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <LineMap
        now={now}
        open={menu}
        setOpen={setMenu}
        go={go}
        marker={marker}
        noise={noise}
        toggleNoise={toggleNoise}
      />
      <main>
        {STOPS.map((stop, i) => {
          const card = cardOf(stop, { ...tools, step: i === now ? step : 0 }),
            Title = i ? "h2" : "h1";
          return (
            <section
              key={stop.id}
              ref={(el) => {
                sections.current[i] = el;
              }}
              className={s.section}
              style={{ ...colors(i), visibility: i ? "hidden" : "visible" }}
              aria-label={stop.title}
            >
              <article
                className={s.card}
                data-kind={
                  i === 0 ? "intro" : stop.opening ? "opening" : stop.id === "contact" ? "contact" : undefined
                }
                data-open={open === i || undefined}
                data-snap-pause={open === i ? "" : undefined}
              >
                <header>
                  {card.place && <p className={s.place}>{card.place}</p>}
                  <Title>{card.title}</Title>
                  {card.sub && <p className={s.sub}>{card.sub}</p>}
                </header>
                <div className={s.body}>
                  {open === i ? null : card.body}
                  {card.more && (
                    <div className={s.more} hidden={open !== i}>
                      {card.more}
                    </div>
                  )}
                </div>
                {(ACTIONS[stop.id] || card.more) && (
                  <footer>
                    {ACTIONS[stop.id] && open !== i && !flat && (
                      <button type="button" className={s.act} onClick={() => act()}>
                        {ACTIONS[stop.id]}
                      </button>
                    )}
                    {card.more && (
                      <button
                        type="button"
                        className={s.read}
                        aria-expanded={open === i}
                        onClick={() => setOpen(open === i ? -1 : i)}
                      >
                        {open === i ? "Close" : "Read more"}
                      </button>
                    )}
                  </footer>
                )}
              </article>
            </section>
          );
        })}
      </main>
      <p className={s.toast} role="status" data-show={toast ? "" : undefined}>
        {toast}
      </p>
    </div>
  );
}
