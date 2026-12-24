"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  copyText,
  createScrollTimeline,
  createSound,
  hasWebGL,
  prefersReducedMotion,
  startLoop,
} from "../_shared/kit";
import { useSnap } from "../_shared/snap";
import { PERSON } from "../_shared/content";
import { PhoneBar, SideMenu } from "./Menu";
import { StopView, type Desk } from "./Cards";
import { BOARDS, JOURNEY, LAST, STOPS } from "./stops";
import type { Engine } from "./scene/engine";
import s from "./whiteboard.module.css";

const INKS = [
  { name: "Blue", color: "#2467f0" },
  { name: "Red", color: "#ea3b32" },
  { name: "Green", color: "#14a561" },
  { name: "Yellow", color: "#ffc835" },
];

export default function Whiteboard({ fonts }: { fonts: string }) {
  useSnap(STOPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    probe = useRef<HTMLDivElement>(null),
    engine = useRef<Engine | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    sound = useRef<ReturnType<typeof createSound> | null>(null),
    timer = useRef(0);
  const [now, setNow] = useState(0),
    [settled, setSettled] = useState(true),
    [ready, setReady] = useState(false),
    [step, setStep] = useState<{ stop: number; i: number }>({ stop: 0, i: 0 }),
    [flat, setFlat] = useState(-1),
    [sheet, setSheet] = useState(-1),
    [menu, setMenu] = useState(false),
    [drag, setDrag] = useState(false),
    [ink, setInk] = useState(0),
    [hue, setHue] = useState(0),
    [loud, setLoud] = useState(false),
    [mixed, setMixed] = useState(false),
    [toast, setToast] = useState(""),
    [travel, setTravel] = useState(false);
  /** the scroll fraction a menu link is on its way to */
  const goal = useRef({ at: -1, until: 0 });

  const say = useCallback((t: string) => {
    setToast(t);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 2600);
  }, []);
  const go = useCallback((i: number) => {
    setMenu(false);
    setSheet(-1);
    goal.current = { at: STOPS[i], until: performance.now() + 3500 };
    setTravel(true); // the snap waits until the page has arrived
    line.current?.goTo(STOPS[i]);
  }, []);

  useEffect(() => {
    const tl = createScrollTimeline({ lambda: 4.6 }),
      snd = createSound("v26-sound", 0.5);
    line.current = tl;
    sound.current = snd;
    let at = Math.round(tl.target * LAST),
      calm = true,
      dead = false;
    setNow(at);
    const stop = startLoop((dt, t) => {
      const p = tl.update(dt) * LAST,
        target = tl.target * LAST,
        n = Math.round(target);
      engine.current?.frame(p, target, dt, t);
      const g = goal.current;
      if (g.at >= 0 && (Math.abs(tl.target - g.at) < 0.0006 || performance.now() > g.until)) {
        g.at = -1;
        setTravel(false);
      }
      if (n !== at) {
        engine.current?.flat(at, false);
        at = n;
        setNow(n);
        setFlat(-1);
        setSheet(-1);
        setMenu(false);
      }
      const c = Math.abs(target - n) < 0.34;
      if (c !== calm) setSettled((calm = c));
    }, 0.25);
    if (!hasWebGL())
      return () => {
        dead = true;
        stop();
      };
    void (async () => {
      try {
        const { createEngine } = await import("./scene/engine");
        const el = root.current;
        if (dead || !el || !canvas.current) return;
        const css = getComputedStyle(el),
          f = { hand: css.getPropertyValue("--hand").trim(), text: css.getPropertyValue("--text").trim() };
        await Promise.all([
          document.fonts.load(`400 60px ${f.hand}`),
          document.fonts.load(`700 60px ${f.text}`),
        ]).catch(() => null);
        if (dead) return;
        const made = await createEngine(canvas.current, {
          fonts: f,
          reduced: prefersReducedMotion(),
          sound: snd,
          onStep: (stopAt, i) => setStep({ stop: stopAt, i }),
          say,
          onInk: (n, solid) => {
            setInk(n);
            if (solid) say("A closed line stands up. That is how this board works.");
          },
          onDrag: setDrag,
          visibleHeight: () => probe.current?.offsetHeight ?? innerHeight,
          cardTop: (i) => {
            const box = el
              .querySelectorAll<HTMLElement>("main > section")
              [i]?.querySelector<HTMLElement>("[data-panel]");
            return box?.offsetTop ?? 0;
          },
        });
        if (dead) return made.dispose();
        engine.current = made;
        setReady(true);
      } catch (e) {
        console.warn("The 3D board could not start", e);
      }
    })();
    return () => {
      dead = true;
      stop();
      clearTimeout(timer.current);
      engine.current?.dispose();
      engine.current = null;
      snd.dispose();
    };
  }, [say]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key === "Home" || e.key === "End") && !e.defaultPrevented) {
        // a long way for the browser's own smooth scroll: the snap waits until it has arrived
        goal.current = { at: e.key === "Home" ? 0 : 1, until: performance.now() + 3500 };
        setTravel(true);
      }
      if (e.key !== "Escape") return;
      setSheet(-1);
      setMenu(false);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);

  /* the snap looks for its stop on scrolling only: give it a sign when a pause is over */
  const paused = sheet >= 0 || menu || drag || travel;
  useEffect(() => {
    if (!paused) dispatchEvent(new Event("scroll"));
  }, [paused]);

  useEffect(() => {
    if (ready) engine.current?.refit();
  }, [ready]);

  const board = BOARDS[JOURNEY[now].board];
  const desk: Desk = {
    go,
    flat: flat === now,
    setFlat: (on) => {
      setFlat(on ? now : -1);
      engine.current?.flat(now, on);
    },
    run: () => {
      setFlat(-1);
      engine.current?.flat(now, false);
      engine.current?.run(now);
      if (JOURNEY[now].id === "skills") setMixed(!(engine.current?.notesSorted() ?? true));
    },
    mixed,
    openSheet: (on) => setSheet(on ? now : -1),
    copy: async () => {
      const ok = await copyText(PERSON.email);
      say(ok ? "Email address copied" : PERSON.email);
      engine.current?.run(LAST);
    },
  };

  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      data-variant="26"
      data-ready={ready ? "" : undefined}
      data-board={JOURNEY[now].board}
      style={{ "--board": board.color, "--label": board.label } as React.CSSProperties}
    >
      <div ref={probe} className={s.probe} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <SideMenu now={now} go={go} />
      <PhoneBar
        now={now}
        go={go}
        open={menu}
        setOpen={setMenu}
        loud={loud}
        setLoud={(v) => {
          sound.current?.setOn(v);
          setLoud(v);
        }}
      />
      <main className={s.stage}>
        {JOURNEY.map((stop, i) => (
          <StopView
            key={stop.id}
            stop={stop}
            on={i === now && settled}
            step={step.stop === i ? step.i : -1}
            sheet={sheet === i}
            desk={desk}
          />
        ))}
      </main>
      <div className={s.tools} data-ink={ink ? "" : undefined}>
        <span className={s.toolsWord}>Draw on the board</span>
        <div className={s.pens} role="group" aria-label="Marker colour">
          {INKS.map((c, i) => (
            <button
              key={c.name}
              type="button"
              aria-label={`${c.name} marker`}
              aria-pressed={hue === i}
              style={{ "--c": c.color } as React.CSSProperties}
              onClick={() => {
                setHue(i);
                engine.current?.hue(i);
              }}
            />
          ))}
        </div>
        <button type="button" className={s.wipe} disabled={!ink} onClick={() => engine.current?.wipe()}>
          Wipe
        </button>
        <button
          type="button"
          className={s.sound}
          aria-pressed={loud}
          onClick={() => {
            sound.current?.setOn(!loud);
            setLoud(!loud);
          }}
        >
          Sound {loud ? "on" : "off"}
        </button>
      </div>
      <p className={s.toast} role="status" data-on={toast ? "" : undefined}>
        {toast}
      </p>
      {paused && <i data-snap-pause hidden />}
      <div className={s.length} style={{ height: `${LAST * 104 + 100}vh` }} aria-hidden="true" />
    </div>
  );
}
