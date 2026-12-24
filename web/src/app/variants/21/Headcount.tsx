"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createScrollTimeline, createSound, hasWebGL, prefersReducedMotion, startLoop } from "../_shared/kit";
import { useSnap } from "../_shared/snap";
import { Card, details } from "./Cards";
import Menu from "./Menu";
import { SNAPS, STOPS, sceneRoom } from "./copy";
import type { Engine } from "./scene/engine";
import s from "./headcount.module.css";

const LAST = STOPS.length - 1;
type Note = { text: string; x: number; y: number; id: number };

export default function Headcount({ font }: { font: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<Engine | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    sound = useRef<ReturnType<typeof createSound> | null>(null),
    opener = useRef<HTMLElement | null>(null),
    noteTimer = useRef(0),
    tops = useRef<number[]>([]); // where each card begins, so that the scene can stay above it on a phone
  const [now, setNow] = useState(0),
    [resting, setResting] = useState(true),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [audible, setAudible] = useState(false),
    [sheet, setSheet] = useState(-1),
    [drag, setDrag] = useState(false),
    [heading, setHeading] = useState(-1), // the stop a button is taking the visitor to
    [note, setNote] = useState<Note | null>(null);

  const say = useCallback((text: string, x?: number, y?: number) => {
    const w = innerWidth,
      h = innerHeight,
      i = Math.round((line.current?.progress ?? 0) * LAST),
      r = sceneRoom(i, w, h, tops.current[i]);
    setNote((o) => ({
      text,
      x: Math.min(w - 150, Math.max(150, x ?? r.x + r.w / 2)),
      y: Math.max(130, y ?? r.y + Math.min(r.h, h) - 8),
      id: (o?.id ?? 0) + 1,
    }));
    clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(() => setNote(null), 3000);
  }, []);
  const go = useCallback((i: number) => {
    setSheet(-1);
    line.current?.goTo(SNAPS[i]);
    setHeading(i);
  }, []);
  // a card that has left takes the focus with it, so on arrival the new card receives it
  useEffect(() => {
    if (heading !== now || !resting) return;
    const t = setTimeout(() => {
      setHeading(-1);
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body || getComputedStyle(el).visibility === "hidden" || !el.offsetParent)
        document.getElementById(`v21-${STOPS[now].id}`)?.focus({ preventScroll: true });
    }, 380);
    return () => clearTimeout(t);
  }, [heading, now, resting]);
  // Home and End are long ways too
  useEffect(() => {
    const far = (e: KeyboardEvent) => {
      if (e.key === "Home") setHeading(0);
      if (e.key === "End") setHeading(LAST);
    };
    addEventListener("keydown", far);
    return () => removeEventListener("keydown", far);
  }, []);
  // snapping waits until the page has arrived, unless the visitor takes over
  useEffect(() => {
    if (heading < 0) return;
    const free = (e?: Event) => {
        if (!(e instanceof KeyboardEvent && /^(Home|End)$/.test(e.key))) setHeading(-1);
      },
      t = setTimeout(() => free(), 5000);
    addEventListener("wheel", free, { passive: true });
    addEventListener("touchstart", free, { passive: true });
    addEventListener("keydown", free);
    return () => {
      clearTimeout(t);
      removeEventListener("wheel", free);
      removeEventListener("touchstart", free);
      removeEventListener("keydown", free);
    };
  }, [heading]);
  const act = useCallback((i: number, choice?: number) => engine.current?.act(i, choice), []);

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      line.current = createScrollTimeline();
      return;
    }
    let gone = false,
      shown = 0,
      rest = true;
    const tl = createScrollTimeline({ lambda: 4.6 }),
      snd = createSound("v21-sound", 0.5);
    line.current = tl;
    sound.current = snd;
    const stop = startLoop((dt, t) => {
      const step = tl.update(dt) * LAST,
        n = Math.round(step),
        r = Math.abs(step - n) < 0.3;
      if (n !== shown) {
        shown = n;
        setNow(n);
        setNote(null);
        snd.noise({ dur: 0.35, freq: 500, to: 1400, gain: 0.05 });
      }
      if (r !== rest) setResting((rest = r));
      engine.current?.frame(step, dt, t);
    });
    const measure = () => {
      tops.current = STOPS.map((x, i) => {
        const el = document.getElementById(`v21-${x.id}`)!;
        return el.offsetTop + (i === 0 && innerWidth >= 1024 ? el.offsetHeight : 0);
      });
    };
    const watch = new ResizeObserver(measure);
    STOPS.forEach((x) => watch.observe(document.getElementById(`v21-${x.id}`)!));
    addEventListener("resize", measure);
    void (async () => {
      try {
        const [{ createEngine }] = await Promise.all([import("./scene/engine"), document.fonts.ready]);
        if (gone || !root.current || !canvas.current) return;
        const family = getComputedStyle(root.current).getPropertyValue("--bricolage");
        await Promise.all(
          [600, 700, 800].map((w) => document.fonts.load(`${w} 40px ${family}`).catch(() => null)),
        );
        if (gone) return;
        const made = await createEngine(canvas.current, {
          font: family,
          reduced: prefersReducedMotion(),
          sound: snd,
          room: (i, w, h) => sceneRoom(i, w, h, tops.current[i]),
          note: say,
          cursor: (c) => {
            if (canvas.current) canvas.current.style.cursor = c;
          },
          dragging: setDrag,
        });
        if (gone) return made.dispose();
        made.frame(tl.progress * LAST, 0.016, 0);
        engine.current = made;
        setReady(true);
      } catch (e) {
        console.warn("The crowd could not be drawn", e);
        if (!gone) setFlat(true);
      }
    })();
    return () => {
      gone = true;
      stop();
      watch.disconnect();
      removeEventListener("resize", measure);
      engine.current?.dispose();
      engine.current = null;
      snd.dispose();
      clearTimeout(noteTimer.current);
    };
  }, [say]);

  /* the sheet: Escape closes it, Tab stays inside */
  const close = useCallback(() => {
    setSheet(-1);
    opener.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (sheet < 0) return;
    const box = document.getElementById(`v21-sheet-${STOPS[sheet].id}`);
    box?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab" || !box) return;
      e.preventDefault(); // the close button is the only control in there
      box.querySelector<HTMLElement>("button")?.focus();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [sheet, close]);

  const here = STOPS[now];
  return (
    <div
      ref={root}
      className={`${s.root} ${font}`}
      data-variant="21"
      data-ready={ready || undefined}
      data-flat={flat || undefined}
      data-chapter={here.chapter}
      style={{ "--ground": here.ground, "--ink": here.ink } as React.CSSProperties}
    >
      <div className={s.track} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      {(drag || heading >= 0) && <i data-snap-pause="" hidden />}
      <Menu now={now} go={go} />
      <main>
        {STOPS.map((stop, i) => (
          <section
            key={stop.id}
            id={`v21-${stop.id}`}
            tabIndex={-1}
            className={s.stop}
            data-kind={stop.kind}
            data-id={stop.id}
            data-on={flat || (i === now && resting) ? "" : undefined}
            aria-label={stop.title}
          >
            <Card
              stop={stop}
              go={go}
              act={(choice) => act(i, choice)}
              openSheet={() => {
                opener.current = document.activeElement as HTMLElement | null;
                setSheet(i);
              }}
            />
          </section>
        ))}
      </main>
      {STOPS.map((stop, i) => {
        const text = details(stop);
        return text ? (
          <div
            key={stop.id}
            className={s.veil}
            hidden={sheet !== i && !flat}
            data-snap-pause={sheet === i ? "" : undefined}
            onClick={(e) => e.target === e.currentTarget && close()}
          >
            <div
              id={`v21-sheet-${stop.id}`}
              className={s.sheet}
              role="dialog"
              aria-modal="true"
              aria-label={`More about ${stop.title}`}
            >
              <button type="button" className={s.close} onClick={close}>
                Close
              </button>
              {text}
            </div>
          </div>
        ) : null;
      })}
      <button
        type="button"
        className={s.sound}
        aria-pressed={audible}
        onClick={() => {
          sound.current?.setOn(!audible);
          setAudible(!audible);
          if (!audible) sound.current?.tone(523, { dur: 0.25, to: 784, gain: 0.18 });
        }}
      >
        {audible ? "Sound on" : "Sound off"}
      </button>
      <p
        className={s.note}
        role="status"
        data-show={note ? "" : undefined}
        style={{ left: note?.x ?? 0, top: note?.y ?? 0 }}
      >
        {note?.text}
      </p>
    </div>
  );
}
