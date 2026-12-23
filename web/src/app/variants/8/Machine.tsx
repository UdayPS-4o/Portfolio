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
import { MORE, PLAY, STOPS, panels } from "./Panels";
import type { Engine } from "./scene/engine";
import s from "./machine.module.css";

const SNAPS = Array.from({ length: 12 }, (_, i) => i / 11);

export default function Machine({ fonts }: { fonts: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    bead = useRef<HTMLSpanElement>(null);
  const signs = useRef<(HTMLElement | null)[]>([]),
    engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [flat, setFlat] = useState(false),
    [ready, setReady] = useState(false),
    [menu, setMenu] = useState(false),
    [toast, setToast] = useState("");
  const toastT = useRef(0);
  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToast(""), 1900);
  }, []);
  const [sheet, setSheet] = useState(-1),
    queued = useRef(-1),
    openAt = useRef(-1),
    aim = useRef({ i: 0, t: -1e9 }),
    roamed = useRef(false);
  const go = useCallback((i: number, focus = true) => {
    aim.current = { i, t: performance.now() };
    roamed.current = false;
    tl.current?.goTo(i / 11);
    setMenu(false);
    if (focus) signs.current[i]?.focus({ preventScroll: true });
  }, []);
  /** On small windows the long text of a sign opens in place: the board grows into a sheet that scrolls inside. */
  const unfold = useCallback((i: number) => {
    openAt.current = i < 0 ? -1 : (tl.current?.target ?? 0) * 11;
    setSheet(i);
    signs.current.forEach((el, k) => {
      const d = el?.querySelector("details"),
        b = el?.querySelector<HTMLElement>("[data-body]");
      if (!b) return;
      if (d) d.open = k === i;
      if (k !== i) b.scrollTop = 0;
      else if (d)
        requestAnimationFrame(() => {
          if (innerWidth / innerHeight > 0.85)
            b.scrollTop = (b.querySelector<HTMLElement>("[data-lead]") ?? d).offsetTop - b.offsetTop - 4;
        });
    });
  }, []);

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 6 }),
      sd = createSound("v8-sound", 0.5);
    tl.current = line;
    snd.current = sd;
    let cur = 0;
    const free = { top: Array<number>(12).fill(0), side: 0 },
      measure = () =>
        signs.current.forEach((el, i) => {
          const b = el?.querySelector<HTMLElement>("[data-board]");
          if (b && !el!.hasAttribute("data-sheet")) free.top[i] = innerHeight - 76 - b.offsetHeight;
          if (!i && el) free.side = (el.offsetLeft + el.offsetWidth) / innerWidth;
        });
    measure();
    addEventListener("resize", measure);
    const layout = (step: number) => {
      signs.current.forEach((el, i) => {
        if (!el) return;
        const d = (reduced ? Math.round(step) : step) - i,
          a = Math.abs(d),
          k = smooth(span(a, 0.33, 0.47)),
          on = k < 0.99;
        // signs hang on rods: they drop in, overshoot and swing with the scroll
        const drop = k * k * (1.9 - 0.9 * k),
          dir = d < 0 ? 1 : -1;
        el.style.setProperty("--y", `${-drop * 118}%`);
        el.style.setProperty("--yb", `${drop * 118}%`);
        el.style.setProperty("--r", `${dir * Math.sin(k * 5) * 5}deg`);
        el.style.opacity = on ? "1" : "0";
        el.style.pointerEvents = k < 0.3 ? "auto" : "none";
        el.toggleAttribute("data-on", k < 0.3);
      });
      if (bead.current) {
        bead.current.style.setProperty("--p", String(clamp(step / 11)));
      }
      const n = Math.round(step);
      if (n !== cur) {
        cur = n;
        setNow(n);
      }
      if (openAt.current >= 0 && Math.abs(line.target * 11 - openAt.current) > 0.22) {
        unfold(-1);
        setMenu(false);
      } // rolling on closes whatever was open
    };
    const stop = startLoop((dt, t) => {
      const step = line.update(dt) * 11;
      layout(step);
      engine.current?.frame(step, dt, t);
    });
    void (async () => {
      try {
        const [{ createEngine }] = await Promise.all([import("./scene/engine"), document.fonts.ready]);
        if (dead || !root.current || !canvas.current) return;
        const cs = getComputedStyle(root.current),
          f: [string, string] = [cs.getPropertyValue("--bagel"), cs.getPropertyValue("--fig")];
        await Promise.all(f.map((x) => document.fonts.load(`700 40px ${x}`).catch(() => null)));
        if (dead) return;
        measure();
        const made = createEngine(canvas.current, {
          fonts: f,
          free,
          reduced,
          sound: sd,
          launch: () =>
            setTimeout(() => {
              if (line.target < 0.05) line.goTo(1 / 11);
            }, 260),
          say,
          onCursor: (c) => {
            if (canvas.current) canvas.current.style.cursor = c;
          },
        });
        await made.ready;
        if (dead) return made.dispose();
        made.frame(line.progress * 11, 0, 0);
        engine.current = made;
        setReady(true);
        if (queued.current >= 0 && queued.current === cur) made.poke(queued.current);
        queued.current = -1;
      } catch (e) {
        console.warn("3D scene unavailable", e);
        setFlat(true);
      }
    })();
    const roam = () => {
      roamed.current = true;
    };
    addEventListener("wheel", roam, { passive: true });
    addEventListener("touchmove", roam, { passive: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        unfold(-1);
        const a = document.activeElement;
        if (a?.closest("nav ol"))
          a.closest("nav")?.querySelector<HTMLElement>("[aria-expanded]")?.focus({ preventScroll: true });
      }
      if ((e.target as HTMLElement)?.closest?.("input,textarea") || e.metaKey || e.ctrlKey || e.altKey)
        return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const from =
          !roamed.current && performance.now() - aim.current.t < 2500
            ? aim.current.i
            : Math.round(line.target * 11);
        go(clamp(from + (e.key === "ArrowRight" ? 1 : -1), 0, 11));
      }
      // whoever scrolled here by hand tabs into the sign they are looking at
      else if (
        e.key === "Tab" &&
        !e.shiftKey &&
        (roamed.current || document.activeElement === document.body) &&
        !signs.current[cur]?.contains(document.activeElement)
      ) {
        roamed.current = false;
        signs.current[cur]?.focus({ preventScroll: true });
      } else if (
        /^(Page|Home|End|ArrowUp|ArrowDown)/.test(e.key) ||
        (e.key === " " && !(e.target as HTMLElement)?.closest?.("button,summary,a"))
      )
        roam();
    };
    addEventListener("keydown", key);
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      removeEventListener("resize", measure);
      removeEventListener("wheel", roam);
      removeEventListener("touchmove", roam);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
      clearTimeout(toastT.current);
    };
  }, [say, go, unfold]);

  const toggleSound = () => {
    const v = !sound;
    snd.current?.setOn(v);
    setSound(v);
    if (v) snd.current?.tone(784, { dur: 0.4, gain: 0.2 });
  };
  const copy = (
    <button
      type="button"
      className={s.copy}
      onClick={async () => {
        if (await copyText(PERSON.email)) {
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }
      }}
    >
      {copied ? "Copied" : "Copy email"}
    </button>
  );
  // a tap before the scene is there still counts: the plunger rolls on, the others wait for it
  const play = (i: number) => {
    if (engine.current) engine.current.poke(i);
    else if (!i) go(1);
    else queued.current = i;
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
        <div className={s.blocks} aria-hidden="true">
          {[...PERSON.first.toUpperCase()].map((c, i) => (
            <b key={i}>{c}</b>
          ))}
        </div>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <main>
          {panels(copy).map((p, i) => (
            <section
              key={STOPS[i]}
              ref={(el) => {
                signs.current[i] = el;
              }}
              className={s.sign}
              tabIndex={-1}
              data-sheet={sheet === i || flat ? "" : undefined}
              data-side={i % 2 ? "right" : "left"}
              data-i={i}
              data-on={i === 0 ? "" : undefined}
              style={{ opacity: i ? 0 : 1 }}
              aria-label={STOPS[i]}
              onFocusCapture={(e) => {
                if (e.target !== e.currentTarget && !e.currentTarget.hasAttribute("data-on") && !flat)
                  go(i, false);
              }}
            >
              <span className={s.rods} aria-hidden="true" />
              <div className={s.board} data-board="">
                <i className={s.screws} aria-hidden="true" />
                <div className={s.body} data-body="">
                  {p}
                </div>
                {!flat && (
                  <div className={s.play}>
                    <button type="button" onClick={() => play(i)}>
                      {PLAY[i].do}
                    </button>
                    {MORE[i] && (
                      <button
                        type="button"
                        className={s.moreBtn}
                        aria-expanded={sheet === i}
                        onClick={() => unfold(sheet === i ? -1 : i)}
                      >
                        {sheet === i ? "Close" : MORE[i]}
                      </button>
                    )}
                    <span>{PLAY[i].hint}</span>
                  </div>
                )}
              </div>
            </section>
          ))}
        </main>
        <nav className={s.rail} aria-label="Stops on the machine" data-open={menu || undefined}>
          <button
            type="button"
            className={s.menuBtn}
            aria-label={`Stops, now at ${STOPS[now]}`}
            aria-expanded={menu}
            onClick={() => {
              unfold(-1);
              if (!menu) openAt.current = (tl.current?.target ?? 0) * 11;
              setMenu(!menu);
            }}
          >
            <i aria-hidden="true" />
            {STOPS[now]}
          </button>
          <ol>
            {STOPS.map((n, i) => (
              <li key={n}>
                <button type="button" aria-current={now === i ? "step" : undefined} onClick={() => go(i)}>
                  <span>{n}</span>
                </button>
              </li>
            ))}
          </ol>
          <span ref={bead} className={s.bead} aria-hidden="true" />
        </nav>
        <button type="button" className={s.sound} aria-pressed={sound} onClick={toggleSound}>
          {sound ? "Sound on" : "Sound off"}
        </button>
        <p className={s.toast} role="status" data-show={toast ? "" : undefined}>
          {toast}
        </p>
      </div>
    </div>
  );
}
