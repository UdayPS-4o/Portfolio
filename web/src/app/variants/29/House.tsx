"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import {
  copyText,
  createScrollTimeline,
  createSound,
  hasWebGL,
  prefersReducedMotion,
  startLoop,
} from "../_shared/kit";
import { useSnap } from "../_shared/snap";
import { cardBody, moreLabel, sheetBody } from "./Cards";
import Directory from "./Directory";
import type { Engine } from "./scene/engine";
import { LAST, SNAPS, STOPS } from "./stops";
import s from "./house.module.css";

export default function House({ fonts }: { fonts: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    sheetBox = useRef<HTMLDivElement>(null),
    engine = useRef<Engine | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    sound = useRef<ReturnType<typeof createSound> | null>(null),
    opener = useRef<HTMLElement | null>(null);
  const [now, setNow] = useState(0),
    [steps, setSteps] = useState<number[]>(() => STOPS.map(() => 0)),
    [closed, setClosed] = useState(false),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState(-1),
    [loud, setLoud] = useState(false),
    [copied, setCopied] = useState(false),
    [clock, setClock] = useState(""),
    [toast, setToast] = useState(""),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false);

  const go = useCallback((i: number) => {
    setMenu(false);
    setSheet(-1);
    line.current?.goTo(SNAPS[i]);
  }, []);
  const closeSheet = useCallback(() => setSheet(-1), []);

  /* the time in Indore, live */
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", {
      timeZone: PERSON.timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const tick = () => setClock(f.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (menu) {
        setMenu(false);
        root.current?.querySelector<HTMLElement>("nav > button")?.focus({ preventScroll: true });
      }
      if (sheet >= 0) closeSheet();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [sheet, menu, closeSheet]);
  useEffect(() => {
    if (sheet >= 0)
      sheetBox.current?.querySelector<HTMLElement>("[data-shown] button")?.focus({ preventScroll: true });
    else {
      opener.current?.focus({ preventScroll: true }); // back to the button that opened it
      opener.current = null;
    }
  }, [sheet]);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(id);
  }, [copied]);

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false,
      cur = -1;
    const tl = createScrollTimeline({ lambda: 4.6 }),
      snd = createSound("v29-sound", 0.45);
    line.current = tl;
    sound.current = snd;
    const measure = () => {
      const box = (el: HTMLElement | null) => el?.getBoundingClientRect();
      const nav = box(root.current?.querySelector("nav") ?? null);
      engine.current?.frameTo(
        cards.current.map((el) =>
          el ? { right: el.offsetLeft + el.offsetWidth, top: el.offsetTop } : { right: 0, top: 0 },
        ),
        nav && innerWidth >= 1024 && nav.width < 300 ? nav.left : innerWidth,
      );
    };
    const watch = new ResizeObserver(measure);
    cards.current.forEach((el) => el && watch.observe(el));
    const nav = root.current?.querySelector("nav");
    if (nav) watch.observe(nav);
    const stop = startLoop((dt, t) => {
      const at = tl.update(dt) * LAST,
        n = Math.round(at);
      if (n !== cur) {
        cur = n;
        setNow(n);
        setMenu(false);
      }
      engine.current?.frame(at, dt, t);
    });
    void (async () => {
      try {
        const [{ createEngine }] = await Promise.all([import("./scene/engine"), document.fonts.ready]);
        if (dead || !canvas.current || !root.current) return;
        const css = getComputedStyle(root.current),
          signs = css.getPropertyValue("--signs"),
          text = css.getPropertyValue("--text");
        await Promise.all(
          [`700 40px ${signs}`, `800 40px ${signs}`, `600 40px ${text}`].map((f) =>
            document.fonts.load(f).catch(() => null),
          ),
        );
        if (dead) return;
        const made = await createEngine(canvas.current, {
          signs,
          text,
          sound: snd,
          reduced: prefersReducedMotion(),
          onStep: (i, k) => setSteps((a) => (a[i] === k ? a : a.map((v, j) => (j === i ? k : v)))),
          onFront: setClosed,
          say: setToast,
          go: (i) => tl.goTo(SNAPS[i]),
          alive: () => !dead,
        });
        if (dead || !made) return made?.dispose();
        engine.current = made;
        measure();
        made.frame(tl.progress * LAST, 0, 0);
        setReady(true);
      } catch (e) {
        console.warn("The 3D scene could not start", e);
        setFlat(true);
      }
    })();
    return () => {
      dead = true;
      stop();
      watch.disconnect();
      engine.current?.dispose();
      engine.current = null;
      snd.dispose();
    };
  }, []);

  const copy = async () => {
    if (await copyText(PERSON.email)) setCopied(true);
  };
  const toggleSound = () => {
    sound.current?.setOn(!loud);
    setLoud(!loud);
  };

  return (
    <div
      ref={root}
      data-variant="29"
      className={`${s.root} ${fonts}`}
      data-ready={ready || undefined}
      data-flat={flat || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <main className={s.stage} inert={sheet >= 0}>
        {STOPS.map((stop, i) => (
          <section
            key={stop.id}
            ref={(el) => {
              cards.current[i] = el;
            }}
            className={s.card}
            data-kind={stop.steps.length ? "room" : stop.id}
            data-on={now === i || undefined}
            data-above={i > now || undefined}
            inert={!flat && now !== i}
            aria-label={stop.name}
            style={{ ["--tint" as string]: stop.tint }}
          >
            <div className={s.body}>
              {cardBody(i, { go, step: steps[i], copied, copy, clock })}
              {!flat && (
                <p className={s.actions}>
                  <button type="button" className={s.run} onClick={() => engine.current?.play(i)}>
                    {i === 0 && closed ? "Open the front" : stop.run}
                  </button>
                  {moreLabel(i) && (
                    <button
                      type="button"
                      className={s.more}
                      onClick={(e) => {
                        opener.current = e.currentTarget;
                        setSheet(i);
                      }}
                    >
                      {moreLabel(i)}
                    </button>
                  )}
                  {stop.hint && <span className={s.hint}>{stop.hint}</span>}
                </p>
              )}
            </div>
          </section>
        ))}
      </main>
      <Directory now={now} open={menu} setOpen={setMenu} go={go} behind={sheet >= 0} />
      <button type="button" className={s.sound} aria-pressed={loud} onClick={toggleSound}>
        {loud ? "Sound on" : "Sound off"}
      </button>
      <div
        ref={sheetBox}
        className={s.sheets}
        data-open={sheet >= 0 || undefined}
        {...(sheet >= 0 ? { "data-snap-pause": "" } : {})}
        onClick={(e) => e.target === e.currentTarget && closeSheet()}
      >
        {STOPS.map((stop, i) => {
          const body = sheetBody(i);
          return (
            body && (
              <article
                key={stop.id}
                className={s.sheet}
                role="dialog"
                aria-modal="true"
                aria-label={`${stop.name}, in full`}
                data-shown={sheet === i || undefined}
                style={{ ["--tint" as string]: stop.tint }}
              >
                <button type="button" className={s.close} onClick={closeSheet}>
                  Close
                </button>
                <div className={s.scroll}>{body}</div>
              </article>
            )
          );
        })}
      </div>
      <p className={s.toast} role="status" data-show={toast ? "" : undefined}>
        {toast}
      </p>
    </div>
  );
}
