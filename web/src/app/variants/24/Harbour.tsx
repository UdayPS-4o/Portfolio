"use client";
/* The page: a tall empty track for the native scroll, a fixed stage with the 3D harbour, the cards and the menu. */
import { useCallback, useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import {
  clamp,
  copyText,
  createScrollTimeline,
  createSound,
  hasWebGL,
  isTouch,
  prefersReducedMotion,
  startLoop,
} from "../_shared/kit";
import { useSnap } from "../_shared/snap";
import { CARDS, PlaceLine } from "./Cards";
import Menu from "./Menu";
import { LAST, SNAPS, STOPS, indexOf } from "./stops";
import type { Engine } from "./scene/engine";
import s from "./harbour.module.css";

const clockText = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: PERSON.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date());

export default function Harbour({ fonts }: { fonts: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    engine = useRef<Engine | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    sounds = useRef<ReturnType<typeof createSound> | null>(null),
    sheetRef = useRef(-1),
    follow = useRef(-1), // the card that takes over the keyboard focus from a link on another card
    sayTimer = useRef(0),
    copyTimer = useRef(0);
  const [now, setNow] = useState(0),
    [step, setStep] = useState({ stop: 0, at: -1 }),
    [picked, setPicked] = useState<Record<number, number>>({}),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState(-1),
    [sound, setSound] = useState(false),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [copied, setCopied] = useState(false),
    [note, setNote] = useState(""),
    [time, setTime] = useState("");

  const say = useCallback((text: string) => {
    setNote(text);
    clearTimeout(sayTimer.current);
    sayTimer.current = window.setTimeout(() => setNote(""), 2600);
  }, []);
  const openSheet = useCallback((i: number) => {
    const was = sheetRef.current;
    sheetRef.current = i;
    setSheet(i);
    requestAnimationFrame(() => {
      const el = cards.current[i >= 0 ? i : was];
      el?.querySelector<HTMLElement>(i >= 0 ? "[data-close]" : "[data-more]")?.focus({ preventScroll: true });
    });
  }, []);
  const go = useCallback((id: string) => {
    const i = indexOf(id);
    sheetRef.current = -1;
    follow.current = document.activeElement?.closest("[data-stop]") ? i : -1;
    setSheet(-1);
    setMenu(false);
    // the page arrives at once and the camera flies after it; from far away it joins on the last leg
    scrollTo({
      top: (i / LAST) * (document.documentElement.scrollHeight - innerHeight),
      behavior: "instant",
    });
    const tl = line.current;
    if (tl && Math.abs(tl.progress * LAST - i) > 1.6)
      tl.progress = (i - Math.sign(i - tl.progress * LAST) * 0.92) / LAST;
  }, []);
  const run = useCallback((i: number, choice?: number) => {
    if (choice !== undefined) setPicked((p) => ({ ...p, [i]: choice }));
    engine.current?.run(i, choice);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTime(clockText()), 1000);
    setTime(clockText());
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const reduced = prefersReducedMotion(),
      tl = createScrollTimeline({ lambda: 5 }),
      sd = createSound("v24-sound", 0.5);
    line.current = tl;
    sounds.current = sd;
    let dead = false,
      cur = -1,
      W = innerWidth,
      H = innerHeight,
      latest = 0;
    const free = (i: number) => {
      const el = cards.current[i],
        r = {
          l: el?.offsetLeft ?? 0,
          t: el?.offsetTop ?? 0,
          w: el?.offsetWidth ?? 0,
          h: el?.offsetHeight ?? 0,
        };
      const id = STOPS[i].id,
        wide = W >= 1024;
      if (W / H < 0.85) return { x: 6, y: 54, w: W - 12, h: Math.max(150, r.t - 60) };
      const left = wide ? 176 : 16,
        top = wide ? 20 : 60;
      if (id === "experience" || id === "projects")
        return { x: left + 10, y: top + 10, w: W - left - 40, h: Math.max(160, r.t - top - 26) };
      if (id === "intro") return { x: r.l + r.w - 30, y: top, w: W - r.l - r.w + 10, h: H - top - 40 };
      return { x: left, y: top, w: Math.max(200, r.l - left - 20), h: H - top - 30 };
    };
    /** the stage is as tall as the largest viewport, so that a phone's address bar never uncovers its edge */
    const stageHeight = () => canvas.current?.clientHeight || innerHeight;
    const loop = startLoop((dt, t) => {
      const p = tl.update(dt) * LAST,
        at = reduced ? Math.round(p) : p,
        n = clamp(Math.round(p), 0, LAST);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = at - i;
        el.toggleAttribute("data-on", Math.abs(d) < 0.3);
        el.dataset.from = d < 0 ? "ahead" : "behind";
      });
      if (follow.current === n && Math.abs(at - n) < 0.3) {
        follow.current = -1;
        cards.current[n]?.focus({ preventScroll: true });
      }
      if (n !== cur) {
        cur = n;
        setNow(n);
        setStep({ stop: n, at: -1 });
      }
      if (sheetRef.current >= 0 && Math.abs(tl.target * LAST - sheetRef.current) > 0.35) {
        sheetRef.current = -1;
        setSheet(-1);
      }
      latest = at;
      engine.current?.frame(at, dt, t);
    });
    const resize = () => {
      // phones resize the window whenever the address bar moves: ignore those
      if (isTouch() && innerWidth === W && Math.abs(innerHeight - H) < 120) return;
      W = innerWidth;
      H = innerHeight;
      engine.current?.resize(W, stageHeight());
    };
    addEventListener("resize", resize);
    if (!hasWebGL()) setFlat(true);
    else
      void (async () => {
        try {
          const { createEngine } = await import("./scene/engine");
          if (dead || !root.current || !canvas.current) return;
          const css = getComputedStyle(root.current),
            f = { stencil: css.getPropertyValue("--stencil"), text: css.getPropertyValue("--saira") };
          await Promise.all([
            document.fonts.load(`400 60px ${f.stencil}`),
            document.fonts.load(`700 60px ${f.text}`),
            document.fonts.load(`600 60px ${f.text}`),
          ]).catch(() => null);
          if (dead) return;
          const made = createEngine(canvas.current, {
            fonts: f,
            reduced,
            phone: isTouch(),
            sound: sd,
            free,
            onStep: (stop, i) => setStep({ stop, at: i }),
            go,
            say,
          });
          made.resize(W, stageHeight());
          await made.ready;
          if (dead) return made.dispose();
          made.resize(W, stageHeight());
          made.frame(latest, 0.016, 0);
          engine.current = made;
          setReady(true);
        } catch (e) {
          console.warn("3D scene unavailable", e);
          if (!dead) setFlat(true);
        }
      })();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && sheetRef.current >= 0) openSheet(-1);
    };
    addEventListener("keydown", key);
    return () => {
      dead = true;
      loop();
      removeEventListener("resize", resize);
      removeEventListener("keydown", key);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
      clearTimeout(sayTimer.current);
      clearTimeout(copyTimer.current);
    };
  }, [go, say, openSheet]);

  const toggleSound = () => {
    sounds.current?.setOn(!sound);
    setSound(!sound);
    if (!sound) sounds.current?.tone(147, { dur: 0.7, type: "sawtooth", gain: 0.12 });
  };
  const copy = async () => {
    if (!(await copyText(PERSON.email))) return;
    setCopied(true);
    engine.current?.point(LAST, 1);
    clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 8000);
  };

  return (
    <div
      ref={root}
      data-variant="24"
      data-ready={ready || undefined}
      data-flat={flat || undefined}
      className={`${s.root} ${fonts}`}
    >
      <div className={s.track} style={{ height: `calc(${LAST * 110}vh + 100vh)` }} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <Menu now={now} open={menu} setOpen={setMenu} go={go} sound={sound} toggleSound={toggleSound} />
      <main className={s.stage}>
        {STOPS.map((stop, i) => {
          const card = CARDS[stop.id];
          return (
            <section
              key={stop.id}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={s.card}
              tabIndex={-1}
              data-stop={stop.id}
              data-kind={
                stop.id === "intro"
                  ? "intro"
                  : stop.id === "experience" || stop.id === "projects"
                    ? "chapter"
                    : "card"
              }
              data-on={i === 0 ? "" : undefined}
              aria-label={stop.label}
              style={{ "--paint": stop.paint, "--on": stop.on } as React.CSSProperties}
            >
              {stop.place && <PlaceLine stop={stop} />}
              <div className={s.body}>
                {card.body({
                  go,
                  run: (c) => run(i, c),
                  point: (k) => engine.current?.point(i, k),
                  step: step.stop === i ? step.at : -1,
                  picked: picked[i] ?? -1,
                  copied,
                  copy,
                  time,
                })}
              </div>
              <div className={s.play}>
                <button type="button" className={s.button} data-run="" onClick={() => run(i)}>
                  {stop.action}
                </button>
                {card.more && (
                  <button
                    type="button"
                    className={s.button}
                    data-quiet=""
                    data-more=""
                    onClick={() => openSheet(i)}
                  >
                    Read more
                  </button>
                )}
                <span className={s.hint}>{stop.hint}</span>
              </div>
              {card.more && (
                <div
                  className={s.sheet}
                  role="dialog"
                  aria-modal={sheet === i}
                  aria-label={`${stop.label}, full text`}
                  data-open={sheet === i || undefined}
                  data-snap-pause={sheet === i ? "" : undefined}
                >
                  <header>
                    <p>{stop.label}</p>
                    <button type="button" data-close="" onClick={() => openSheet(-1)}>
                      Close
                    </button>
                  </header>
                  <div className={s.sheetBody}>{card.more}</div>
                </div>
              )}
            </section>
          );
        })}
      </main>
      <p className={s.note} role="status" data-on={note ? "" : undefined}>
        {note}
      </p>
    </div>
  );
}
