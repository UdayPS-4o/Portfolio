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
  smooth,
  span,
  startLoop,
} from "../_shared/kit";
import { useSnap } from "../_shared/snap";
import { Clock } from "./Clock";
import { Menu } from "./Menu";
import { Card, Sheet, hasSheet, sheetTitle, type Slots } from "./Panels";
import type { Engine, Frame } from "./scene/engine";
import { LAST, SNAPS, STOPS, stopIndex } from "./stops";
import s from "./machine.module.css";

const upright = () => innerWidth / innerHeight < 0.85;

export default function Machine({ fonts }: { fonts: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    engine = useRef<Engine | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    sound = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0),
    [step, setStep] = useState({ stop: -1, k: 0 }),
    [soundOn, setSoundOn] = useState(false),
    [copied, setCopied] = useState(false),
    [flat, setFlat] = useState(false),
    [ready, setReady] = useState(false),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState(-1),
    [toast, setToast] = useState("");
  const toastTimer = useRef(0),
    waiting = useRef(-1), // a button pressed before the scene was there
    openedAt = useRef(-1), // scroll position, in stops, at which a sheet or the menu was opened
    opener = useRef<HTMLElement | null>(null),
    sheetNow = useRef(-1);

  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 2200);
  }, []);
  const closeAll = useCallback(() => {
    setMenu(false);
    // the open list is about to go: hand the focus back to the button that opened it
    if (document.activeElement?.closest("#all-sections"))
      root.current
        ?.querySelector<HTMLElement>('[aria-controls="all-sections"]')
        ?.focus({ preventScroll: true });
    if (sheetNow.current >= 0) opener.current?.focus({ preventScroll: true });
    setSheet(-1);
    sheetNow.current = -1;
    openedAt.current = -1;
  }, []);
  /** Rolls to a stop on its own clock: the browser's own smooth scrolling pauses on a slow machine, and the snap would end it there. */
  const travel = useRef(0);
  const halt = useCallback(() => {
    cancelAnimationFrame(travel.current);
    travel.current = 0;
    root.current?.removeAttribute("data-snap-pause");
  }, []);
  const go = useCallback(
    (i: number) => {
      closeAll();
      halt();
      cards.current[i]?.focus({ preventScroll: true });
      if (!line.current || prefersReducedMotion()) return line.current?.goTo(i / LAST, "instant");
      const max = document.documentElement.scrollHeight - innerHeight,
        from = scrollY,
        way = (i / LAST) * max - from,
        ms = clamp(500 + (Math.abs(way) / innerHeight) * 260, 600, 1900);
      let t0 = 0;
      root.current?.setAttribute("data-snap-pause", "");
      const roll = (t: number) => {
        t0 ||= t;
        const k = clamp((t - t0) / ms);
        if (k >= 1) halt();
        else travel.current = requestAnimationFrame(roll);
        scrollTo({ top: from + way * smooth(k), behavior: "instant" });
      };
      travel.current = requestAnimationFrame(roll);
    },
    [closeAll, halt],
  );
  const visit = useCallback((id: string) => go(stopIndex(id)), [go]);
  const openSheet = useCallback((i: number, from: HTMLElement | null) => {
    setMenu(false);
    opener.current = from;
    openedAt.current = (line.current?.target ?? 0) * LAST;
    sheetNow.current = i;
    setSheet(i);
    requestAnimationFrame(() =>
      document
        .getElementById(`sheet-${STOPS[i].id}`)
        ?.querySelector("button")
        ?.focus({ preventScroll: true }),
    );
  }, []);

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false,
      cur = 0;
    const reduced = prefersReducedMotion(),
      tl = createScrollTimeline({ lambda: 4.6 }),
      snd = createSound("v8-sound", 0.5);
    line.current = tl;
    sound.current = snd;
    const wanted = stopIndex(location.hash.slice(1));
    if (wanted > 0) tl.goTo(wanted / LAST, "instant");

    /* the room each card leaves for its machine */
    const frames: Frame[] = STOPS.map(() => [0, 0, innerWidth, innerHeight]);
    const measure = () => {
      const W = innerWidth,
        H = canvas.current?.clientHeight || innerHeight,
        tall = upright(),
        head = tall || W < 1024 ? 64 : 82;
      cards.current.forEach((el, i) => {
        const b = el?.querySelector<HTMLElement>("[data-board]");
        if (!el || !b) return;
        const kind = STOPS[i].kind,
          under = kind === "chapter" || tall,
          deep =
            kind === "role" || kind === "project" || kind === "chapter"
              ? head + (tall || W < 1024 ? 0 : 34)
              : head;
        if (under)
          frames[i] = [
            tall ? 6 : 30,
            deep,
            W - (tall ? 6 : 30),
            el.offsetTop + el.offsetHeight - b.offsetHeight - 14,
          ];
        else if (el.dataset.side === "left")
          frames[i] = [el.offsetLeft + el.offsetWidth + 18, deep, W - 18, H - 26];
        else frames[i] = [18, deep, el.offsetLeft - 18, H - 26];
      });
    };
    measure();
    const seen = new ResizeObserver(measure);
    cards.current.forEach((el) => el && seen.observe(el.querySelector("[data-board]")!));
    addEventListener("resize", measure);

    const layout = (at: number) => {
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = (reduced ? Math.round(at) : at) - i,
          k = smooth(span(Math.abs(d), 0.14, 0.4));
        el.style.setProperty("--k", String(Math.round(k * 1000) / 1000));
        el.style.setProperty("--dir", d < 0 ? "1" : "-1");
        el.style.visibility = k > 0.99 ? "hidden" : "visible";
        el.toggleAttribute("data-on", k < 0.35);
      });
      const n = clamp(Math.round(at), 0, LAST);
      if (n !== cur) {
        cur = n;
        setNow(n);
      }
      // rolling on closes whatever was open
      if (openedAt.current >= 0 && Math.abs(tl.target * LAST - openedAt.current) > 0.3) closeAll();
    };
    const stop = startLoop((dt, t) => {
      const at = tl.update(dt) * LAST;
      layout(at);
      engine.current?.frame(at, dt, t);
    });

    void (async () => {
      try {
        const [{ createEngine }] = await Promise.all([import("./scene/engine"), document.fonts.ready]);
        if (dead || !root.current || !canvas.current) return;
        const css = getComputedStyle(root.current),
          faces: [string, string] = [css.getPropertyValue("--bagel"), css.getPropertyValue("--fig")];
        await Promise.all(
          [`400 40px ${faces[0]}`, `800 40px ${faces[1]}`, `700 40px ${faces[1]}`].map((x) =>
            document.fonts.load(x).catch(() => null),
          ),
        );
        if (dead) return;
        measure();
        const made = await createEngine(canvas.current, {
          fonts: faces,
          frames,
          reduced,
          sound: snd,
          visit,
          say,
          step: (stopAt, k) => setStep({ stop: stopAt, k }),
          onCursor: (c) => {
            if (canvas.current) canvas.current.style.cursor = c;
          },
          alive: () => !dead,
        });
        if (!made) return;
        await made.ready;
        if (dead) return made.dispose();
        made.frame(tl.progress * LAST, 0, 0);
        engine.current = made;
        setReady(true);
        if (waiting.current === cur) made.poke(cur);
        waiting.current = -1;
      } catch (e) {
        console.warn("3D scene unavailable", e);
        if (!dead) setFlat(true);
      }
    })();

    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
      if ((e.target as HTMLElement)?.closest?.("input,textarea") || e.metaKey || e.ctrlKey || e.altKey)
        return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(clamp(Math.round(tl.target * LAST) + (e.key === "ArrowRight" ? 1 : -1), 0, LAST));
      }
    };
    addEventListener("keydown", key);
    addEventListener("wheel", halt, { passive: true });
    addEventListener("touchstart", halt, { passive: true });
    return () => {
      dead = true;
      halt();
      stop();
      removeEventListener("wheel", halt);
      removeEventListener("touchstart", halt);
      seen.disconnect();
      removeEventListener("keydown", key);
      removeEventListener("resize", measure);
      engine.current?.dispose();
      engine.current = null;
      snd.dispose();
      clearTimeout(toastTimer.current);
    };
  }, [say, go, halt, visit, closeAll]);

  const play = (i: number) => {
    if (engine.current) engine.current.poke(i);
    else waiting.current = i;
  };
  const toggleSound = () => {
    const v = !soundOn;
    sound.current?.setOn(v);
    setSoundOn(v);
    if (v) sound.current?.tone(784, { dur: 0.4, gain: 0.2 });
  };
  const slots: Slots = {
    go: visit,
    clock: <Clock />,
    copy: (
      <button
        type="button"
        className={s.copy}
        onClick={async () => {
          if (await copyText(PERSON.email)) {
            setCopied(true);
            setTimeout(() => setCopied(false), 2400);
          }
        }}
      >
        {copied ? "Copied" : "Copy email"}
      </button>
    ),
  };

  return (
    <div
      ref={root}
      data-variant="8"
      className={`${s.root} ${fonts}`}
      data-flat={flat || undefined}
      data-ready={ready || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <Menu
          now={now}
          open={menu}
          go={go}
          onOpen={(v) => {
            openedAt.current = v ? (line.current?.target ?? 0) * LAST : -1;
            setMenu(v);
          }}
        />
        <main>
          {STOPS.map((stop, i) => (
            <section
              key={stop.id}
              id={`stop-${stop.id}`}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={s.spot}
              tabIndex={-1}
              data-kind={stop.kind}
              data-side={i % 2 ? "right" : "left"}
              data-on={i === 0 ? "" : undefined}
              style={i ? { visibility: "hidden" } : undefined}
              aria-label={stop.place === stop.label ? stop.label : `${stop.place}: ${stop.label}`}
            >
              <div className={s.board} data-board="">
                <Card stop={stop} slots={slots} />
                {stop.steps.length > 0 && !flat && (
                  <div className={s.live}>
                    {stop.kind !== "about" && (
                      <ol className={s.chips} aria-label="Steps">
                        {stop.steps.map((x, k) => (
                          <li key={x.name} data-lit={(step.stop === i && step.k === k) || undefined}>
                            {x.name}
                          </li>
                        ))}
                      </ol>
                    )}
                    <p>
                      {(() => {
                        const x = stop.steps[step.stop === i ? step.k : 0];
                        return (
                          <>
                            <b>{x.name}.</b> {x.does}
                          </>
                        );
                      })()}
                    </p>
                  </div>
                )}
                <div className={s.actions}>
                  {stop.kind === "intro" && (
                    <>
                      <a
                        className={s.main}
                        href="#projects"
                        onClick={(e) => {
                          e.preventDefault();
                          visit("projects");
                        }}
                      >
                        See projects
                      </a>
                      <a
                        className={s.second}
                        href="#contact"
                        onClick={(e) => {
                          e.preventDefault();
                          visit("contact");
                        }}
                      >
                        Contact
                      </a>
                    </>
                  )}
                  {stop.kind === "contact" && (
                    <a className={s.main} href={PERSON.resume} target="_blank" rel="noreferrer">
                      Résumé (PDF)
                    </a>
                  )}
                  {!flat && (
                    <button
                      type="button"
                      className={stop.kind === "intro" || stop.kind === "contact" ? s.quiet : s.main}
                      onClick={() => play(i)}
                    >
                      {stop.action}
                    </button>
                  )}
                  {hasSheet[i] && !flat && (
                    <button
                      type="button"
                      className={s.second}
                      aria-haspopup="dialog"
                      onClick={(e) => openSheet(i, e.currentTarget)}
                    >
                      Read more
                    </button>
                  )}
                </div>
              </div>
            </section>
          ))}
        </main>
        {STOPS.map(
          (stop, i) =>
            hasSheet[i] && (
              <div
                key={stop.id}
                id={`sheet-${stop.id}`}
                className={s.sheet}
                role="dialog"
                aria-label={`${sheetTitle(stop)}, in full`}
                data-open={sheet === i || undefined}
                data-snap-pause={sheet === i ? "" : undefined}
                inert={sheet !== i && !flat}
              >
                <div className={s.sheetHead}>
                  <p>
                    {stop.place !== stop.label && <span>{stop.place}</span>}
                    <b>{sheetTitle(stop)}</b>
                  </p>
                  <button type="button" className={s.second} onClick={closeAll}>
                    Close
                  </button>
                </div>
                <div className={s.sheetBody}>
                  <Sheet stop={stop} />
                </div>
              </div>
            ),
        )}
        <button type="button" className={s.sound} aria-pressed={soundOn} onClick={toggleSound}>
          {soundOn ? "Sound on" : "Sound off"}
        </button>
        <p className={s.toast} role="status" data-show={toast ? "" : undefined}>
          {toast}
        </p>
      </div>
    </div>
  );
}
