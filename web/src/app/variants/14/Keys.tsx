"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import {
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
import { RUN, cards } from "./Cards";
import Menu from "./Menu";
import type { Engine } from "./engine";
import { LAST, STOPS, STOP_LIST, matchTyped, stopIndex } from "./stops";
import s from "./keys.module.css";

export default function Keys({ font }: { font: string }) {
  useSnap(STOPS);
  const root = useRef<HTMLDivElement>(null),
    track = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    secs = useRef<(HTMLElement | null)[]>([]),
    engine = useRef<Engine | null>(null),
    timeline = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    timers = useRef<Record<string, number>>({}),
    buffer = useRef("");
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sound, setSound] = useState(false),
    [sheet, setSheet] = useState(-1),
    [toast, setToast] = useState(""),
    [typed, setTyped] = useState({ text: "", rest: "" }),
    [flow, setFlow] = useState({ stop: 0, step: -1 }),
    [picked, setPicked] = useState(0),
    [copied, setCopied] = useState(false);

  const later = useCallback((name: string, ms: number, f: () => void) => {
    clearTimeout(timers.current[name]);
    timers.current[name] = window.setTimeout(f, ms);
  }, []);
  const say = useCallback(
    (m: string) => {
      setToast(m);
      later("toast", 2000, () => setToast(""));
    },
    [later],
  );
  const go = useCallback(
    (id: string, focus = true) => {
      const i = stopIndex(id);
      setSheet(-1);
      if (timeline.current) {
        // on a slow machine the flight can pause for a moment; the snap points must not take that for an arrival
        const mark = track.current;
        if (mark && Math.abs(timeline.current.target * LAST - i) > 0.02) {
          mark.dataset.snapPause = String(i);
          later("flight", 3000, () => delete mark.dataset.snapPause);
        }
        timeline.current.goTo(i / LAST);
      } else secs.current[i]?.scrollIntoView();
      if (focus) secs.current[i]?.focus({ preventScroll: true });
    },
    [later],
  );
  const closeSheet = useCallback(() => {
    setSheet((i) => {
      if (i >= 0) secs.current[i]?.querySelector<HTMLElement>("[data-more]")?.focus({ preventScroll: true });
      return -1;
    });
  }, []);
  /** Every typed letter, from the real keyboard or from a cap: a word that names a section flies there. */
  const onType = useCallback(
    (ch: string) => {
      buffer.current = (buffer.current + ch).slice(-16);
      const m = matchTyped(buffer.current),
        got = m ? m.word.length - remainder(buffer.current, m.word) : 0;
      if (m?.done) {
        buffer.current = "";
        setTyped({ text: m.word, rest: "" });
        later("fly", 220, () => go(STOP_LIST[m.stop].id, false));
      } else
        setTyped(
          m
            ? { text: m.word.slice(0, got), rest: m.word.slice(got) }
            : { text: buffer.current.slice(-8), rest: "" },
        );
      later("typed", 3600, () => {
        buffer.current = "";
        setTyped({ text: "", rest: "" });
      });
    },
    [go, later],
  );

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false,
      cur = 0,
      tall = document.documentElement.scrollHeight;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 4.8 }),
      sd = createSound("v14-sound", 0.5),
      wait = timers.current;
    timeline.current = line;
    snd.current = sd;
    const stop = startLoop((dt, t) => {
      const step = line.update(dt) * LAST,
        st = reduced ? Math.round(step) : step;
      secs.current.forEach((el, i) => {
        if (!el) return;
        const d = st - i,
          k = smooth(span(Math.abs(d), 0.16, 0.4));
        el.style.opacity = String(1 - k);
        el.style.setProperty("--y", `${(d < 0 ? 1 : -1) * k * 46}px`);
        el.style.setProperty("--p", `${k * 9}px`);
        el.toggleAttribute("data-on", k < 0.5);
      });
      const goal = track.current?.dataset.snapPause;
      if (goal && Math.abs(line.target * LAST - Number(goal)) < 0.004)
        delete track.current!.dataset.snapPause;
      const n = Math.round(step);
      if (n !== cur) setNow((cur = n));
      engine.current?.frame(step, dt, t);
    });
    // Turning the phone or resizing the window changes the length of the page: stay at the same stop.
    const keep = () => {
      const h = document.documentElement.scrollHeight;
      if (Math.abs(h - tall) < 2) return;
      tall = h;
      scrollTo({ top: line.target * (h - innerHeight), behavior: "instant" });
    };
    addEventListener("resize", keep);
    // the visitor takes over: a jump in progress ends there
    const takeOver = () => void delete track.current?.dataset.snapPause;
    addEventListener("wheel", takeOver, { passive: true });
    addEventListener("touchmove", takeOver, { passive: true });
    void (async () => {
      try {
        const { createEngine } = await import("./engine");
        if (dead || !root.current || !canvas.current) return;
        const fam = getComputedStyle(root.current).getPropertyValue("--mplus");
        await Promise.all(
          [800, 900].map((w) => document.fonts.load(`${w} 40px ${fam}`, "UDAY123").catch(() => null)),
        );
        if (dead) return;
        const made = await createEngine(canvas.current, {
          font: fam,
          reduced,
          sound: sd,
          say,
          typed: onType,
          go,
          step: (i, k) => setFlow({ stop: i, step: k }),
          picked: setPicked,
          cancelled: () => dead,
        });
        if (!dead) await made.ready;
        if (dead) return made.dispose();
        made.frame(line.progress * LAST, 0, 0);
        engine.current = made;
        setReady(true);
      } catch (e) {
        console.warn("3D scene unavailable", e);
        setFlat(true);
      }
    })();
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null,
        letter = e.key.length === 1 && e.key !== " ";
      if (e.type === "keyup") {
        if (letter) engine.current?.release();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || el?.closest?.("input,textarea,select")) return;
      if (document.querySelector("[data-snap-pause] [role=dialog]")) return; // reading a sheet
      if (e.key === "Enter" && cur === LAST && !el?.closest?.("a,button")) engine.current?.run(LAST);
      if (letter) engine.current?.type(e.key.toUpperCase());
    };
    const blur = () => engine.current?.release();
    addEventListener("keydown", key);
    addEventListener("keyup", key);
    addEventListener("blur", blur);
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      removeEventListener("keyup", key);
      removeEventListener("blur", blur);
      removeEventListener("resize", keep);
      removeEventListener("wheel", takeOver);
      removeEventListener("touchmove", takeOver);
      Object.values(wait).forEach(clearTimeout);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
    };
  }, [say, go, onType]);

  useEffect(() => setSheet(-1), [now]); // the page moved on, for example by the scrollbar

  const copy = (
    <button
      type="button"
      className={s.copy}
      onClick={async () => {
        if (await copyText(PERSON.email)) {
          setCopied(true);
          later("copy", 1800, () => setCopied(false));
        } else say("Copy blocked: select the address");
      }}
    >
      {copied ? "Copied" : "Copy email"}
    </button>
  );
  const all = cards({
    go,
    copy,
    step: (id) => (flow.stop === stopIndex(id) ? flow.step : -1),
    picked,
    press: flat ? undefined : (n) => engine.current?.pressSkill(n),
    pick: flat ? undefined : (n) => engine.current?.pick(stopIndex("whatido"), n),
  });

  return (
    <div
      ref={root}
      data-variant="14"
      data-dock-keys="off"
      className={`${s.root} ${font}`}
      data-chapter={STOP_LIST[now].chapter}
      data-ready={ready || undefined}
      data-flat={flat || undefined}
    >
      <div ref={track} className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        {!ready && !flat && now === 0 && (
          <div className={s.boot} aria-hidden="true">
            {[..."UDAY"].map((c) => (
              <b key={c}>{c}</b>
            ))}
          </div>
        )}
        <Menu
          now={now}
          go={go}
          sound={sound}
          onSound={() => {
            snd.current?.setOn(!sound);
            setSound(!sound);
            if (!sound) snd.current?.tone(523, { dur: 0.3 });
          }}
        />
        <main>
          {STOP_LIST.map((stop, i) => {
            const c = all[stop.id];
            return (
              <section
                key={stop.id}
                ref={(el) => {
                  secs.current[i] = el;
                }}
                tabIndex={-1}
                aria-label={stop.label}
                className={s.sec}
                data-id={stop.id}
                data-side={stop.side}
                data-on={i ? undefined : ""}
                style={{ opacity: i ? 0 : 1 }}
                onFocusCapture={(e) => {
                  if (e.target !== e.currentTarget && !e.currentTarget.hasAttribute("data-on") && !flat)
                    go(stop.id, false);
                }}
              >
                <div className={s.card}>
                  <div className={s.body}>{c.head}</div>
                  {!flat && (RUN[stop.id] || c.more) && (
                    <div className={s.acts}>
                      {RUN[stop.id] && (
                        <button type="button" disabled={!ready} onClick={() => engine.current?.run(i)}>
                          {RUN[stop.id]}
                        </button>
                      )}
                      {c.more && (
                        <button
                          type="button"
                          data-more=""
                          className={`${s.alt} ${c.moreOnPhone ? s.small : ""}`}
                          aria-haspopup="dialog"
                          onClick={() => setSheet(i)}
                        >
                          {c.moreLabel}
                        </button>
                      )}
                    </div>
                  )}
                  {flat && c.more && !c.moreOnPhone && <div className={s.body}>{c.more}</div>}
                </div>
              </section>
            );
          })}
        </main>
        {!flat &&
          STOP_LIST.map((stop, i) => {
            const { more } = all[stop.id];
            return (
              more && (
                <Sheet key={stop.id} open={sheet === i} label={`More about ${stop.label}`} close={closeSheet}>
                  {more}
                </Sheet>
              )
            );
          })}
        <div className={s.strip} data-show={typed.text || toast ? "" : undefined}>
          <span role="status">{toast}</span>
          {!toast && (
            <span aria-hidden="true">
              {typed.text}
              <i>{typed.rest}</i>
            </span>
          )}
        </div>
        <p className={s.hint} data-show={now === 0 && ready ? "" : undefined}>
          <span>
            Type <b>projects</b>, <b>akin</b> or <b>contact</b> to fly there, or just scroll.
          </span>
        </p>
      </div>
    </div>
  );
}

/** How many letters of `word` are still missing after what has been typed. */
function remainder(typed: string, word: string) {
  for (let n = Math.min(word.length, typed.length); n > 0; n--)
    if (typed.endsWith(word.slice(0, n))) return word.length - n;
  return word.length;
}

/** The long version of a card. Closes with its button, with Escape, or by pressing beside it. */
function Sheet({
  open,
  label,
  close,
  children,
}: {
  open: boolean;
  label: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    box.current?.querySelector("button")?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab") return;
      const all = box.current!.querySelectorAll<HTMLElement>("button, a");
      const at = document.activeElement;
      if (e.shiftKey ? at === all[0] : at === all[all.length - 1]) {
        e.preventDefault();
        all[e.shiftKey ? all.length - 1 : 0].focus();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open, close]);
  return (
    <div
      className={s.sheet}
      hidden={!open}
      data-snap-pause={open ? "" : undefined}
      onPointerDown={(e) => e.target === e.currentTarget && close()}
    >
      <div ref={box} role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" onClick={close}>
          Close
        </button>
        <div className={s.body}>{children}</div>
      </div>
    </div>
  );
}
