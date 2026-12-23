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
import { EXTRA, MORE, NAMES, PLAY, cards } from "./Cards";
import type { Engine, SwitchKind } from "./engine";
import s from "./keys.module.css";

const LAST = NAMES.length - 1,
  KINDS = ["Linear", "Tactile", "Clicky"];

export default function Keys({ font }: { font: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    secs = useRef<(HTMLElement | null)[]>([]),
    menuBtn = useRef<HTMLButtonElement>(null);
  const engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    openAt = useRef(-1),
    timer = useRef(0),
    copyT = useRef(0),
    typedT = useRef(0);
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sound, setSound] = useState(false),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState(-1),
    [toast, setToast] = useState(""),
    [typed, setTyped] = useState(""),
    [kind, setKind] = useState<SwitchKind>(1),
    [copied, setCopied] = useState(false),
    [plugged, setPlugged] = useState(false);
  const say = useCallback((m: string) => {
    setToast(m);
    if (m === "Plugged in") setPlugged(true);
    if (m === "Unplugged") setPlugged(false);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(""), 1900);
  }, []);
  const go = useCallback((i: number, focus = true) => {
    setMenu(false);
    setSheet(-1);
    openAt.current = -1;
    tl.current?.goTo(i / LAST);
    if (focus) secs.current[i]?.focus({ preventScroll: true });
  }, []);
  const close = useCallback((back = true) => {
    openAt.current = -1;
    setSheet((i) => {
      if (i >= 0 && back)
        secs.current[i]?.querySelector<HTMLElement>("[data-more]")?.focus({ preventScroll: true });
      return -1;
    });
  }, []);

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false,
      cur = 0,
      tall = document.documentElement.scrollHeight;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 6 }),
      sd = createSound("v14-sound", 0.5);
    tl.current = line;
    snd.current = sd;
    const stop = startLoop((dt, t) => {
      const step = line.update(dt) * LAST,
        st = reduced ? Math.round(step) : step;
      secs.current.forEach((el, i) => {
        if (!el) return;
        const d = st - i,
          k = smooth(span(Math.abs(d), 0.2, 0.42));
        el.style.opacity = String(1 - k);
        el.style.setProperty("--y", `${(d < 0 ? 1 : -1) * k * 46}px`);
        el.style.setProperty("--p", `${k * 9}px`);
        el.toggleAttribute("data-on", k < 0.5);
      });
      const n = Math.round(step);
      if (n !== cur) {
        cur = n;
        setNow(n);
      }
      if (openAt.current >= 0 && Math.abs(line.target * LAST - openAt.current) > 0.2) {
        const a = document.activeElement;
        // after a long jump the card is already gone, and giving it the focus would scroll back to it
        close(!!a?.closest("[data-open][data-on]"));
        setMenu(false);
      }
      engine.current?.frame(step, dt, t);
    });
    // Turning the phone or resizing the window changes the length of the page: stay at the same stop.
    const keep = () => {
      const h = document.documentElement.scrollHeight;
      if (Math.abs(h - tall) < 2) return;
      tall = h;
      const p = line.target;
      scrollTo({ top: p * (h - innerHeight), behavior: "instant" });
    };
    addEventListener("resize", keep);
    void (async () => {
      try {
        const { createEngine } = await import("./engine");
        if (dead || !root.current || !canvas.current) return;
        const fam = getComputedStyle(root.current).getPropertyValue("--mplus");
        await document.fonts.load(`800 40px ${fam}`, "UDAY123").catch(() => null);
        await new Promise((r) => setTimeout(r, 0));
        if (dead) return;
        const made = createEngine(canvas.current, {
          font: fam,
          reduced,
          sound: sd,
          say,
          ring: () => say("Enter: write to " + PERSON.email),
          typed: (ch) => {
            setTyped((v) => (v + ch).slice(-14));
            clearTimeout(typedT.current);
            typedT.current = window.setTimeout(() => setTyped(""), 4000);
          },
        });
        await made.ready;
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
      if (e.key === "Escape") {
        close();
        setMenu((m) => {
          if (m) menuBtn.current?.focus({ preventScroll: true });
          return false;
        });
        return;
      }
      if (e.type === "keyup") {
        if (e.key.length === 1 && e.key !== " ") engine.current?.release();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.("input,textarea,select"))
        return;
      if (e.repeat) return;
      // "Press Enter" means it, unless a link or button has the focus and wants the key itself
      const idle = !(e.target as HTMLElement)?.closest?.("a,button,summary");
      if (e.key === "Enter" && idle && cur === LAST) engine.current?.enter();
      if (e.key.length === 1 && e.key !== " ") engine.current?.type(e.key.toUpperCase());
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
      clearTimeout(timer.current);
      clearTimeout(typedT.current);
      clearTimeout(copyT.current);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
    };
  }, [say, close]);

  const copy = (
    <button
      type="button"
      className={s.copy}
      onClick={async () => {
        if (await copyText(PERSON.email)) {
          setCopied(true);
          clearTimeout(copyT.current);
          copyT.current = window.setTimeout(() => setCopied(false), 1800);
        } else say("Copy blocked: select the address");
      }}
    >
      {copied ? "Copied" : "Copy email"}
    </button>
  );
  const swap = () => {
    const k = ((kind + 1) % 3) as SwitchKind;
    setKind(k);
    engine.current?.setKind(k);
    say(`${KINDS[k]} switches`);
  };
  const open = (i: number) => {
    if (sheet === i) return close();
    openAt.current = (tl.current?.target ?? 0) * LAST;
    setSheet(i);
  };

  return (
    <div
      ref={root}
      data-variant="14"
      data-dock-keys="off"
      className={`${s.root} ${font}`}
      data-ready={ready || undefined}
      data-flat={flat || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        {!ready && !flat && (
          <div className={s.boot} aria-hidden="true">
            {[..."UDAY"].map((c) => (
              <b key={c}>{c}</b>
            ))}
          </div>
        )}
        <main>
          {cards(copy, flat ? undefined : (n) => engine.current?.pressSkill(n)).map((c, i) => (
            <section
              key={NAMES[i]}
              ref={(el) => {
                secs.current[i] = el;
              }}
              tabIndex={-1}
              aria-label={NAMES[i]}
              className={s.sec}
              data-i={i}
              data-on={i ? undefined : ""}
              data-open={sheet === i || undefined}
              data-extra={EXTRA[i] || undefined}
              style={{ opacity: i ? 0 : 1 }}
              onFocusCapture={(e) => {
                if (e.target !== e.currentTarget && !e.currentTarget.hasAttribute("data-on") && !flat)
                  go(i, false);
              }}
            >
              <div className={s.card}>
                <div className={s.body}>
                  <div className={s.flow}>
                    <div>{c.head}</div>
                    {c.more && <div className={s.more}>{c.more}</div>}
                  </div>
                </div>
                {!flat && (
                  <div className={s.acts}>
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => {
                        engine.current?.poke(i);
                        if (i === 5 && !sound) say("Turn sound on to hear the horn");
                      }}
                    >
                      {i === LAST && plugged ? "Unplug it" : PLAY[i]}
                    </button>
                    {i === 1 && (
                      <button
                        type="button"
                        className={s.alt}
                        disabled={!ready}
                        onClick={() => engine.current?.turn()}
                      >
                        Turn the knob
                      </button>
                    )}
                    {i === 2 && (
                      <button type="button" className={s.alt} disabled={!ready} onClick={swap}>
                        {KINDS[kind]}: swap
                      </button>
                    )}
                    {MORE[i] && (
                      <button
                        type="button"
                        data-more=""
                        className={`${s.alt} ${s.moreBtn}`}
                        aria-expanded={sheet === i}
                        onClick={() => open(i)}
                      >
                        {sheet === i ? "Close" : MORE[i]}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
          ))}
        </main>
        <header className={s.bar}>
          <nav aria-label="Stops on the keyboard">
            <button
              ref={menuBtn}
              type="button"
              className={s.pill}
              aria-expanded={menu}
              aria-label={`Stops, now at ${NAMES[now]}`}
              onClick={() => {
                close(false);
                openAt.current = (tl.current?.target ?? 0) * LAST;
                setMenu(!menu);
              }}
            >
              <i aria-hidden="true" />
              {NAMES[now]}
            </button>
            {menu && (
              <ol className={s.menu}>
                {NAMES.map((n, i) => (
                  <li key={n}>
                    <button type="button" aria-current={now === i ? "step" : undefined} onClick={() => go(i)}>
                      {n}
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </nav>
          <button
            type="button"
            className={s.pill}
            aria-pressed={sound}
            onClick={() => {
              const v = !sound;
              snd.current?.setOn(v);
              setSound(v);
              if (v) snd.current?.tone(523, { dur: 0.3 });
            }}
          >
            {sound ? "Sound on" : "Sound off"}
          </button>
        </header>
        <div className={s.lcd} data-show={typed || toast ? "" : undefined}>
          <span role="status">{toast}</span>
          {!toast && (
            <span aria-hidden="true">
              {typed}
              <u />
            </span>
          )}
        </div>
        <ol className={s.ticks} aria-hidden="true">
          {NAMES.map((n, i) => (
            <li key={n} data-now={i === now || undefined} data-done={i < now || undefined} />
          ))}
        </ol>
        <p className={s.hint} data-show={now === 0 && ready ? "" : undefined}>
          <span>Scroll to travel. Type on your keyboard, press a key or pull one off.</span>
        </p>
      </div>
    </div>
  );
}
