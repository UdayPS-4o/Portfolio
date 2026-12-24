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
import type { Engine, Frame } from "./scene/engine";
import { createCards } from "./cards";
import { HUES, LAST, RESTS, STOPS } from "./journey";
import Menu from "./Menu";
import s from "./impossible.module.css";

/** The card sits below the floor instead of beside it. Same words as in the style sheet. */
const UPRIGHT = "(max-width: 860px) and (max-aspect-ratio: 1/1)";
const clock = () =>
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: PERSON.timeZone }).format(
    new Date(),
  );

export default function Impossible({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]);
  const engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sound, setSound] = useState(false),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState(-1),
    [copied, setCopied] = useState(false),
    [toast, setToast] = useState(""),
    [running, setRunning] = useState(-1), // the step of the floor's system that is under way
    [time, setTime] = useState(""),
    [rounds, setRounds] = useState(-1);
  const toastT = useRef(0),
    copyT = useRef(0),
    openAt = useRef(-1),
    menuBtn = useRef<HTMLButtonElement>(null),
    aimed = useRef(-1), // the stop a button is taking the page to
    kept = useRef(-1), // its card holds the focus, so it must not be hidden before the camera is there
    nowRef = useRef(0);
  useSnap(RESTS);
  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToast(""), 2600);
  }, []);
  const go = useCallback((i: number, focus = true) => {
    const c = clamp(i, 0, LAST);
    setSheet(-1);
    setMenu(false);
    openAt.current = -1;
    aimed.current = kept.current = c;
    // a slow phone must not mistake a pause between two frames for the end of the journey
    if (root.current) root.current.dataset.snapPause = "";
    tl.current?.goTo(c / LAST);
    const el = cards.current[c];
    if (el) el.style.visibility = "visible";
    if (focus) el?.focus({ preventScroll: true });
  }, []);
  const unfold = useCallback((i: number) => {
    openAt.current = i < 0 ? -1 : (tl.current?.target ?? 0) * LAST;
    setMenu(false);
    setSheet(i);
  }, []);

  useEffect(() => {
    const tell = () => setTime(clock());
    tell();
    const every = setInterval(tell, 5000);
    return () => clearInterval(every);
  }, []);

  useEffect(() => {
    let dead = false;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 4.6 }),
      sd = createSound("v19-sound", 0.5);
    tl.current = line;
    snd.current = sd;
    let cur = 0;
    if (!hasWebGL()) {
      setFlat(true);
      return () => sd.dispose();
    }
    /* The free part of the window for every floor: beside the card, above the strip of a chapter opening, or above
       the card on a phone held upright. Measured only when the window changes, so no frame has to ask the page. */
    const stage = root.current!.querySelector<HTMLElement>(`.${s.stage}`)!,
      frames: Frame[] = STOPS.map(() => ({ left: 0, right: 1, top: 0, bottom: 1 }));
    let height = innerHeight;
    const measure = () => {
      const w = innerWidth,
        h = (height = stage.clientHeight),
        upright = matchMedia(UPRIGHT).matches,
        menu = w >= 1024 && h > 560 ? 176 : 20; // the words at the right
      frames.forEach((f, i) => {
        const card = cards.current[i]!,
          { chapter, item } = STOPS[i],
          opening = !item && (chapter === "experience" || chapter === "projects"),
          right = card.offsetLeft + card.offsetWidth;
        f.top = upright ? 74 : 64;
        f.bottom = h * 0.955;
        f.left = 34;
        f.right = w - menu - 14;
        if (upright) {
          f.top = opening || !i ? 74 : chapter === "projects" ? 116 : chapter === "contact" ? 78 : 100; // room for the name tags
          f.left = chapter === "experience" && opening ? -4 : 12;
          f.right = w - f.left;
          f.bottom = clamp(card.offsetTop - 16, h * 0.36, h * 0.6);
        } else if (opening) {
          f.bottom = card.offsetTop - 58; // the button stands on the strip
          if (chapter === "projects") {
            // the boats carry name tags above and below
            f.top = 80;
            f.bottom -= 32;
          }
          f.right -= 24;
        } else if (chapter === "projects") f.right = card.offsetLeft - 26;
        else f.left = Math.min(right + (i ? 34 : 6), w * 0.52);
      });
    };
    // a new window size keeps the visitor on the same floor; a phone's folding toolbar is not a new size
    let ww = innerWidth,
      wh = innerHeight;
    const resized = () => {
      const bars = innerWidth === ww && Math.abs(innerHeight - wh) <= 120;
      if (bars && matchMedia("(pointer: coarse)").matches) return;
      line.goTo(line.target, "instant");
      ww = innerWidth;
      wh = innerHeight;
      setSheet(-1);
      openAt.current = -1;
      requestAnimationFrame(measure);
    };
    measure();
    addEventListener("resize", resized);
    /** The journey of a button is over, or the visitor has taken over: stops hold the page again. */
    const arrived = (byVisitor?: Event) => {
      aimed.current = -1;
      if (byVisitor) kept.current = -1;
      if (!root.current || root.current.dataset.snapPause === undefined) return;
      delete root.current.dataset.snapPause;
      dispatchEvent(new Event("scroll"));
    };
    const TAKES_OVER = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
    for (const e of TAKES_OVER) addEventListener(e, arrived, { passive: true });
    const layout = (step: number) => {
      const v = reduced ? Math.round(step) : step;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = v - i,
          k = smooth(span(Math.abs(d), 0.3, 0.45));
        el.style.opacity = String(1 - k);
        el.style.transform = `translate3d(${-k * 30}px, ${(d < 0 ? 1 : -1) * k * 46}px, 0)`;
        el.style.visibility = k > 0.99 && kept.current !== i ? "hidden" : "visible";
        el.style.pointerEvents = k < 0.4 ? "auto" : "none";
      });
      if (Math.abs(v - kept.current) < 0.2) kept.current = -1;
      if (aimed.current >= 0 && Math.abs(line.target * LAST - aimed.current) < 0.01) arrived();
      const n = clamp(Math.round(step), 0, LAST);
      if (n !== cur) {
        cur = n;
        nowRef.current = n;
        setNow(n);
        setRunning(-1);
      }
      if (openAt.current >= 0 && Math.abs(line.target * LAST - openAt.current) > 0.2) {
        openAt.current = -1;
        setSheet(-1);
        setMenu(false);
      }
    };
    const stop = startLoop((dt, t) => {
      const step = line.update(dt) * LAST;
      layout(step);
      engine.current?.frame(step, dt, t);
    });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.activeElement?.closest("nav ol") && menuBtn.current?.offsetWidth)
          menuBtn.current.focus({ preventScroll: true });
        setMenu(false);
        setSheet(-1);
        openAt.current = -1;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(Math.round(line.target * LAST) + (e.key === "ArrowRight" ? 1 : -1));
      }
    };
    addEventListener("keydown", key);
    void (async () => {
      try {
        const { createEngine } = await import("./scene/engine");
        if (dead || !root.current || !canvas.current) return;
        const css = getComputedStyle(root.current),
          font = css.getPropertyValue("--forum"),
          text = css.getPropertyValue("--mulish");
        await Promise.all([
          document.fonts.load(`40px ${font}`),
          document.fonts.load(`800 40px ${text}`),
        ]).catch(() => null);
        if (dead) return;
        measure(); // the cards have their final height now that the fonts are here
        const e = await createEngine(canvas.current, {
          font,
          text,
          reduced,
          sound: sd,
          box: (i) => frames[i],
          height: () => height,
          say,
          onRound: setRounds,
          onStep: (_, step) => setRunning(step),
        });
        if (dead) return e.dispose();
        await e.ready;
        if (dead) return e.dispose();
        e.frame(line.progress * LAST, 0, 0);
        engine.current = e;
        setReady(true);
      } catch (err) {
        console.warn("3D scene unavailable", err);
        if (dead) return;
        // without the scene the cards become a plain page: stop placing them and let go of what the loop set
        stop();
        removeEventListener("keydown", key);
        removeEventListener("resize", resized);
        for (const el of cards.current)
          if (el) Object.assign(el.style, { opacity: "1", transform: "", visibility: "", pointerEvents: "" });
        setFlat(true);
      }
    })();
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      removeEventListener("resize", resized);
      for (const e of TAKES_OVER) removeEventListener(e, arrived);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
      clearTimeout(toastT.current);
      clearTimeout(copyT.current);
    };
  }, [go, say]);

  const copy = async () => {
    if (!(await copyText(PERSON.email))) return;
    engine.current?.poke(LAST); // a letter flies up past the light
    setCopied(true);
    clearTimeout(copyT.current);
    copyT.current = window.setTimeout(() => setCopied(false), 1800);
  };
  const list = createCards({
    go,
    ready,
    copied,
    onCopy: copy,
    onSpin: () => engine.current?.spin(),
    rounds,
    time,
  });

  return (
    <div
      ref={root}
      data-variant="19"
      className={`${s.root} ${fonts}`}
      data-flat={flat || undefined}
      data-ready={ready || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" onPointerDown={() => setMenu(false)} />
      <div className={s.stage}>
        <main onPointerDown={() => setMenu(false)}>
          {list.map((c, i) => {
            const { chapter, item, label } = STOPS[i],
              opening = !item && (chapter === "experience" || chapter === "projects"),
              step = now === i && running >= 0 ? c.steps[running] : undefined;
            return (
              <section
                key={label}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                className={s.card}
                tabIndex={-1}
                aria-label={label}
                data-hero={i === 0 ? "" : undefined}
                data-opening={opening ? "" : undefined}
                data-roomy={chapter === "about" || chapter === "education" ? "" : undefined}
                data-contact={chapter === "contact" ? "" : undefined}
                data-side={chapter === "projects" && item ? "right" : undefined}
                data-open={sheet === i ? "" : undefined}
                data-snap-pause={sheet === i ? "" : undefined}
                style={{ opacity: i && !flat ? 0 : 1, ["--hue" as string]: HUES[i] }}
                onFocusCapture={(e) => {
                  if (e.target !== e.currentTarget && nowRef.current !== i && !flat) go(i, false);
                }}
              >
                <div className={s.scroll}>
                  <div className={s.head}>{c.head}</div>
                  {c.main && <div className={s.main}>{c.main}</div>}
                  {c.more && <div className={s.more}>{c.more}</div>}
                </div>
                {!flat && c.act && (
                  <div className={s.acts}>
                    <button
                      type="button"
                      className={s.act}
                      disabled={!ready}
                      onClick={() => {
                        if (i === LAST) engine.current?.stroll();
                        else engine.current?.poke(i);
                      }}
                    >
                      {c.act}
                    </button>
                    {(c.more || c.main) && (
                      <button
                        type="button"
                        className={`${s.read} ${c.more ? "" : s.folded}`}
                        aria-expanded={sheet === i}
                        onClick={() => unfold(sheet === i ? -1 : i)}
                      >
                        {sheet === i ? "Close" : "Read more"}
                      </button>
                    )}
                    {!opening && (
                      <p className={s.hint} data-live={step ? "" : undefined}>
                        {step ? (
                          <>
                            <b>{step.name}</b> {step.does}
                          </>
                        ) : (
                          c.hint
                        )}
                      </p>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </main>
        <Menu
          now={now}
          open={menu}
          button={menuBtn}
          onGo={go}
          onToggle={() => {
            setSheet(-1);
            openAt.current = menu ? -1 : (tl.current?.target ?? 0) * LAST;
            setMenu(!menu);
          }}
        />
        <a className={s.cv} href={PERSON.resume} target="_blank" rel="noreferrer">
          Résumé
        </a>
        <button
          type="button"
          className={s.sound}
          aria-pressed={sound}
          onClick={() => {
            const v = !sound;
            snd.current?.setOn(v);
            setSound(v);
            if (v) snd.current?.tone(659, { dur: 0.6, gain: 0.2 });
          }}
        >
          {sound ? "Sound on" : "Sound off"}
        </button>
        <p className={s.toast} role="status" data-show={toast ? "" : undefined}>
          {toast}
        </p>
      </div>
    </div>
  );
}
