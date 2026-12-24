"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import {
  clamp,
  copyText,
  createScrollTimeline,
  createSound,
  hasWebGL,
  prefersReducedMotion,
  startLoop,
} from "../_shared/kit";
import { useSnap } from "../_shared/snap";
import { Card, More, hasMore } from "./Cards";
import Menu from "./Menu";
import { FRACTIONS, LAST, STOPS, indexOf } from "./stops";
import type { Free, Stage } from "./scene/stage";
import s from "./fold.module.css";

const JUMP_SECONDS = 1.6;

export default function Fold({ fonts }: { fonts: string }) {
  useSnap(FRACTIONS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    closeButton = useRef<HTMLButtonElement>(null),
    opener = useRef<HTMLElement | null>(null);
  const stage = useRef<Stage | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    sound = useRef<ReturnType<typeof createSound> | null>(null),
    jump = useRef<{ a: number; b: number; t: number } | null>(null);
  const [now, setNow] = useState(0),
    [shown, setShown] = useState(0), // the card on screen, -1 while the sheet turns over
    [steps, setSteps] = useState<number[]>(() => STOPS.map(() => 99)),
    [picked, setPicked] = useState<string[]>(() => STOPS.map(() => "")),
    [menu, setMenu] = useState(false),
    [more, setMore] = useState(-1),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [loud, setLoud] = useState(false),
    [copied, setCopied] = useState(false);

  const go = useCallback((to: number) => {
    setMenu(false);
    opener.current = null;
    setMore(-1);
    const l = line.current;
    if (!l) return cards.current[to]?.scrollIntoView();
    const from = Math.round(l.target * LAST);
    if (Math.abs(to - from) > 1) {
      // fold straight into it, without leafing through everything in between
      if (!prefersReducedMotion()) jump.current = { a: from, b: to, t: 0 };
      l.goTo(to / LAST, "instant");
      l.progress = to / LAST;
    } else l.goTo(to / LAST);
    cards.current[to]?.focus({ preventScroll: true });
  }, []);
  const act = useCallback((i: number, name = "") => {
    stage.current?.act(i, name);
    if (name) setPicked((p) => p.map((x, k) => (k === i ? name : x)));
  }, []);
  const latest = useRef({ go });
  latest.current = { go };

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false,
      card = 0,
      near = 0;
    const l = createScrollTimeline({ lambda: 4.6 }),
      snd = createSound("v27-sound", 0.5);
    line.current = l;
    sound.current = snd;
    near = Math.round(l.target * LAST);
    setNow(near);
    /* the part of the window each scene may use: next to the card, or above it on a phone */
    const free: Free[] = STOPS.map(() => ({ x0: 0, y0: 0, x1: innerWidth, y1: innerHeight }));
    const measure = () => {
      const w = innerWidth,
        h = innerHeight,
        phone = w < 760,
        upright = !phone && w <= 1100 && w / h <= 0.9;
      cards.current.forEach((c, i) => {
        if (!c) return;
        free[i] = phone
          ? { x0: 0, x1: w, y0: 54, y1: c.offsetTop - 6 }
          : upright
            ? { x0: 16, x1: w - 16, y0: 120, y1: c.offsetTop - (i ? 16 : 130) } // the crane's sheet is wider than the crane
            : { x0: c.offsetLeft + c.offsetWidth + 12, x1: w - 24, y0: 84, y1: h - 30 };
      });
    };
    measure();
    addEventListener("resize", measure);
    void document.fonts.ready.then(measure);
    const rustle = (kind: string) => {
      if (kind === "turn") snd.noise({ dur: 0.42, freq: 900, to: 2600, q: 0.7, gain: 0.16 });
      else if (kind === "fly") snd.noise({ dur: 0.9, freq: 700, to: 300, q: 0.5, gain: 0.14 });
      else
        for (let i = 0; i < 3; i++)
          snd.noise({ dur: 0.06, freq: 2400 + i * 500, q: 1.4, gain: 0.2, delay: i * 0.09 });
    };
    const stop = startLoop((dt, t) => {
      const p = l.update(dt) * LAST,
        aim = l.target * LAST,
        j = jump.current;
      const n = Math.round(aim);
      if (n !== near) setNow((near = n));
      let visible = Math.abs(aim - n) < 0.3 && Math.abs(p - n) < 0.62 ? n : -1;
      if (j) {
        j.t += dt / JUMP_SECONDS;
        if (j.t < 0.5) visible = -1;
      }
      if (visible !== card) {
        setShown((card = visible));
        if (visible < 0) {
          setMore(-1);
          setMenu(false);
        }
      }
      stage.current?.frame(p, dt, t, j && j.t < 1 ? { a: j.a, b: j.b, f: j.t } : null);
      if (j && j.t >= 1) jump.current = null;
    });
    void (async () => {
      try {
        const [{ createStage }] = await Promise.all([import("./scene/stage"), document.fonts.ready]);
        if (dead || !root.current || !canvas.current) return;
        const css = getComputedStyle(root.current),
          head = css.getPropertyValue("--antique").trim(),
          body = css.getPropertyValue("--gothic").trim();
        await Promise.all(
          [`400 40px ${head}`, `700 40px ${body}`, `500 40px ${body}`].map((f) =>
            document.fonts.load(f).catch(() => null),
          ),
        );
        if (dead) return;
        measure();
        const made = await createStage(canvas.current, {
          fonts: { head, body },
          still: prefersReducedMotion(),
          free: (i) => free[clamp(i, 0, LAST)],
          onStep: (i, step) => setSteps((q) => (q[i] === step ? q : q.map((x, k) => (k === i ? step : x)))),
          onPress: (name, i) => {
            if (name.startsWith("go-")) latest.current.go(indexOf(name.slice(3)));
            else setPicked((q) => q.map((x, k) => (k === i ? name : x)));
          },
          onRustle: rustle,
        });
        await made.prepare(near);
        if (dead) return made.dispose();
        stage.current = made;
        made.frame(l.progress * LAST, 0, 0);
        setReady(true);
      } catch (e) {
        console.warn("3D scene unavailable", e);
        setFlat(true);
      }
    })();
    return () => {
      dead = true;
      stop();
      removeEventListener("resize", measure);
      stage.current?.dispose();
      stage.current = null;
      line.current = null;
      snd.dispose();
    };
  }, []);

  const openMore = (i: number) => {
    opener.current = document.activeElement as HTMLElement;
    setMore(i);
  };
  const closeMore = useCallback(() => setMore(-1), []);
  useEffect(() => {
    if (more >= 0) closeButton.current?.focus({ preventScroll: true });
    else {
      // back to the button that opened it; by now it can take the focus again
      opener.current?.focus({ preventScroll: true });
      opener.current = null;
    }
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (more >= 0) closeMore();
      setMenu(false);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [more, closeMore]);

  const copy = async () => {
    if (!(await copyText(PERSON.email))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  const toggleSound = () => {
    sound.current?.setOn(!loud);
    setLoud(!loud);
    if (!loud) sound.current?.noise({ dur: 0.3, freq: 1200, to: 2800, gain: 0.2 });
  };

  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      data-variant="27"
      data-ready={ready || undefined}
      data-flat={flat || undefined}
      data-snap-pause={flat || undefined}
      style={{ "--back": STOPS[now].back } as React.CSSProperties}
    >
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <Menu now={now} open={menu} setOpen={setMenu} go={go} covered={more >= 0} />
      <div className={s.corner} inert={more >= 0}>
        <a href={PERSON.resume} target="_blank" rel="noreferrer">
          Résumé
        </a>
        <button type="button" onClick={toggleSound} aria-pressed={loud}>
          {loud ? "Sound on" : "Sound off"}
        </button>
      </div>
      <main className={s.stage}>
        {STOPS.map((stop, i) => (
          <article
            key={stop.id}
            ref={(el) => {
              cards.current[i] = el;
            }}
            tabIndex={-1}
            aria-label={stop.label}
            className={s.card}
            data-kind={
              stop.id === "intro" ? "hello" : stop.id === stop.chapter && stop.place === "" ? stop.id : "work"
            }
            data-on={shown === i || undefined}
            inert={!flat && (shown !== i || more >= 0)}
          >
            <Card
              stop={stop}
              step={steps[i]}
              picked={picked[i]}
              act={(name) => act(i, name)}
              more={() => openMore(i)}
              go={go}
              copy={copy}
              copied={copied}
            />
          </article>
        ))}
      </main>
      {more >= 0 && (
        <button
          type="button"
          className={s.veil}
          aria-label="Close"
          tabIndex={-1}
          onClick={closeMore}
          data-snap-pause=""
        />
      )}
      {STOPS.map((stop, i) =>
        hasMore(stop.id) ? (
          <section
            key={stop.id}
            className={s.sheet}
            role="dialog"
            aria-modal={more === i || undefined}
            aria-label={`More about ${stop.label}`}
            data-open={more === i || undefined}
            inert={!flat && more !== i}
          >
            <div className={s.long}>
              <button
                ref={more === i ? closeButton : undefined}
                type="button"
                className={s.close}
                onClick={closeMore}
              >
                Close
              </button>
              <More id={stop.id} />
            </div>
          </section>
        ) : null,
      )}
      <div className={s.track} aria-hidden="true" />
    </div>
  );
}
