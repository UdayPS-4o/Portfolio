"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { CAPABILITIES, PERSON } from "../_shared/content";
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
import { Back, Corner } from "./Back";
import { Card, More, type Acts } from "./Cards";
import { PhoneBar, Tabs } from "./Menu";
import { keepFocus } from "./focus";
import { createJump } from "./jump";
import { LAST, SNAPS, STOPS, indexOf, type StopId } from "./journey";
import type { Free, Stage } from "./scene/stage";
import s from "./site.module.css";

const NOTES = [392, 440, 523, 587, 659, 784];

export default function Site({ font }: { font: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    stage = useRef<Stage | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    sound = useRef<ReturnType<typeof createSound> | null>(null),
    jump = useRef<ReturnType<typeof createJump> | null>(null),
    asked = useRef<StopId | null>(null),
    noScene = useRef(false),
    walk = useRef(0);
  const [now, setNow] = useState(0),
    [step, setStep] = useState<Record<number, number>>({}),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState<StopId | null>(null),
    [noise, setNoise] = useState(false),
    [names, setNames] = useState(false),
    [tags, setTags] = useState<{ name: string; x: number; y: number }[]>([]),
    [copied, setCopied] = useState(false),
    [clock, setClock] = useState(""),
    [turned, setTurned] = useState(false);

  const go = useCallback((id: string) => {
    const i = indexOf(id);
    setMenu(false);
    setSheet(null);
    setTurned(false);
    if (i >= 0) jump.current?.to(SNAPS[i]);
  }, []);
  const copy = useCallback(async () => {
    if (!(await copyText(PERSON.email))) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  }, []);
  const act = useCallback((id: StopId) => {
    if (stage.current) return stage.current.act(indexOf(id));
    asked.current = id;
    if (!noScene.current) return;
    // without the 3D scene the steps on the card walk through the work
    const i = indexOf(id),
      count = STOPS[i].steps.length || CAPABILITIES.length;
    clearInterval(walk.current);
    let n = 0;
    const next = () => {
      setStep((v) => ({ ...v, [i]: n < count ? n : -1 }));
      if (n++ >= count) clearInterval(walk.current);
    };
    walk.current = window.setInterval(next, 900);
    next();
  }, []);
  useEffect(() => () => clearInterval(walk.current), []);
  const flip = useCallback(() => {
    setNoise((v) => {
      sound.current?.setOn(!v);
      return !v;
    });
  }, []);
  const live = useRef({ go, copy });
  live.current = { go, copy };

  useEffect(() => {
    const show = () =>
      setClock(
        new Intl.DateTimeFormat("en-GB", {
          timeZone: PERSON.timeZone,
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date()),
      );
    show();
    const t = setInterval(show, 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let dead = false;
    const withoutScene = () => {
      noScene.current = true;
      setFlat(true);
    };
    const reduced = prefersReducedMotion(),
      tl = createScrollTimeline({ lambda: 4.6 }),
      snd = createSound("v28-sound", 0.4);
    line.current = tl;
    const jumper = createJump(root.current!);
    jump.current = jumper;
    sound.current = snd;
    const free: Free[] = STOPS.map(() => ({ x: 0, y: 0, w: 1, h: 1 }));
    /** Which part of the window each card leaves to the picture. */
    const measure = () => {
      const W = innerWidth,
        H = root.current?.querySelector<HTMLElement>("[data-window]")?.offsetHeight ?? innerHeight,
        tall = W / H < 0.85;
      STOPS.forEach((st, i) => {
        const el = cards.current[i];
        if (!el) return;
        const f = free[i],
          tab = tall && el.querySelector("[data-place]") ? 30 : 0,
          top = W < 1024 ? 60 : st.side === "below" ? 60 : st.id === "skills" ? 66 : 24; // the tall trays stay clear of the buttons above
        if (tall || st.side === "below")
          Object.assign(f, {
            x: tall ? 10 : 50,
            y: top,
            w: W - (tall ? 20 : 100),
            h: Math.max(120, el.offsetTop - top - 14 - tab),
          });
        else {
          const x = st.side === "left" ? el.offsetLeft + el.offsetWidth + 26 : 26;
          Object.assign(f, {
            x,
            y: top,
            w: (st.side === "left" ? W - 26 : el.offsetLeft - 26) - x,
            h: H - top - (W < 1024 ? 24 : 76),
          });
        }
      });
      stage.current?.size();
    };
    let height = innerHeight,
      width = innerWidth;
    const resize = () => {
      // a phone's toolbar folding away is not a new layout
      if (
        matchMedia("(pointer: coarse)").matches &&
        innerWidth === width &&
        Math.abs(innerHeight - height) < 120
      )
        return;
      width = innerWidth;
      height = innerHeight;
      measure();
    };
    measure();
    addEventListener("resize", resize);

    let cur = -1;
    const layout = (at: number) => {
      const x = reduced ? Math.round(at) : at;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const e = x - i,
          far = Math.abs(e),
          // the front slab flies past the visitor; the next one comes up from the depth
          k = smooth(span(far, 0.05, e > 0 ? 0.36 : 0.4)),
          on = far < 0.2;
        el.style.setProperty("--fly", String(e > 0 ? k : 0));
        el.style.setProperty("--zoom", String(e > 0 ? 1 + k * 0.45 : 1 - k * 0.5));
        el.style.setProperty("--fade", String(e > 0 ? 1 : 1 - smooth(span(far, 0.2, 0.36))));
        el.toggleAttribute("data-on", on);
        el.style.visibility = far > 0.42 ? "hidden" : "visible";
      });
      const n = clamp(Math.round(at), 0, LAST);
      if (n !== cur) {
        if (cur >= 0) setSheet(null);
        cur = n;
        setNow(n);
      }
    };
    const stop = startLoop((dt, time) => {
      const at = tl.update(dt) * LAST;
      layout(at);
      stage.current?.frame(at, dt, time);
    }, 0.3);
    if (!hasWebGL()) withoutScene();
    else
      void (async () => {
        try {
          const family = getComputedStyle(root.current!).getPropertyValue("--onest").trim() || "sans-serif";
          const face = (weight: number) => document.fonts.load(`${weight} 40px ${family}`).catch(() => null); // the local fallback in the list may fail
          const [{ createStage }] = await Promise.all([import("./scene/stage"), face(700), face(900)]);
          if (dead || !canvas.current) return;
          measure();
          const made = await createStage(canvas.current, {
            font: family,
            free,
            reduced,
            play(kind, n = 0) {
              if (kind === "tap") snd.tone(240, { to: 150, dur: 0.09, gain: 0.25, type: "triangle" });
              else if (kind === "slide") snd.noise({ dur: 0.12, freq: 900, to: 300, gain: 0.12 });
              else if (kind === "land") snd.tone(NOTES[n % 6], { dur: 0.16, gain: 0.14 });
              else snd.tone(784, { dur: 0.35, gain: 0.18 });
            },
            go: (id) => live.current.go(id),
            open: (url) => window.open(url, "_blank", "noopener"),
            copy: () => void live.current.copy(),
            onStep: (i, n) => setStep((v) => ({ ...v, [i]: n })),
            cursor: (c) => {
              if (canvas.current) canvas.current.style.cursor = c;
            },
            tags: setTags,
          });
          if (dead) return made.dispose();
          stage.current = made;
          measure();
          setReady(true);
          if (asked.current) made.act(indexOf(asked.current));
        } catch (e) {
          console.warn("3D scene unavailable", e);
          withoutScene();
        }
      })();
    return () => {
      dead = true;
      stop();
      removeEventListener("resize", resize);
      snd.dispose();
      jumper.dispose();
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  useEffect(() => stage.current?.inspect(names), [names, ready]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const plain = !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;
      if ((e.key === "Home" || e.key === "End") && plain && !document.querySelector("[role=dialog]")) {
        e.preventDefault();
        jump.current?.to(e.key === "End" ? 1 : 0);
      }
      if (e.key !== "Escape") return;
      setMenu(false);
      setSheet(null);
      setTurned(false);
      setNames(false);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const panel = useRef<HTMLDivElement>(null),
    opener = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (sheet) panel.current?.focus({ preventScroll: true });
    else opener.current?.focus({ preventScroll: true });
    if (!sheet) opener.current = null;
  }, [sheet]);
  // the menu and the back of the site hand the keyboard back to where they were opened
  const wasOpen = useRef(false);
  useEffect(() => {
    const open = menu || turned;
    if (wasOpen.current && !open) {
      const where = root.current?.querySelector<HTMLElement>("[data-where]"),
        corner = root.current?.querySelector<HTMLElement>("[data-corner]");
      (where?.offsetParent || where?.offsetHeight ? where : corner)?.focus({ preventScroll: true });
    }
    wasOpen.current = open;
  }, [menu, turned]);

  const acts = (i: number): Acts => ({
    go,
    act,
    copy: () => void copy(),
    copied,
    clock,
    step: step[i] ?? -1,
    more: (id) => {
      opener.current = document.activeElement as HTMLElement;
      setSheet(id);
    },
  });

  return (
    <div
      ref={root}
      className={`${s.root} ${font}`}
      data-variant="28"
      data-ready={ready || undefined}
      data-turned={turned || undefined}
      style={{ ["--ground" as string]: STOPS[now].ground }}
    >
      <div className={s.track} style={{ height: `${STOPS.length * 100}vh` }} aria-hidden="true" />
      <div className={s.front}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" data-flat={flat || undefined} />
        <div data-window="" className={s.window} aria-hidden="true" />
        <main>
          {STOPS.map((st, i) => (
            <section
              key={st.id}
              ref={(el) => void (cards.current[i] = el)}
              className={s.card}
              data-i={i}
              data-id={st.id}
              data-side={st.side}
              data-chapter={st.chapter}
              data-on={i === 0 || undefined}
              aria-label={st.title}
              onFocus={() => {
                if (Math.abs((line.current?.target ?? 0) * LAST - i) > 0.4) go(st.id);
              }}
              style={{ zIndex: STOPS.length - i, ...(i ? { visibility: "hidden" } : {}) }}
            >
              <Card stop={st} a={acts(i)} />
              {/* the longer text is part of the page for search engines, before anyone opens its sheet */}
              <div hidden>
                <More stop={st} />
              </div>
            </section>
          ))}
        </main>
        {names &&
          tags.map((t) => (
            <span
              key={t.name}
              className={s.tag}
              style={{ transform: `translate(${t.x}px, ${t.y}px) translate(-50%, -100%)` }}
            >
              {t.name}
            </span>
          ))}
        <div className={s.tools}>
          <a href={PERSON.resume} target="_blank" rel="noreferrer">
            Résumé
          </a>
          <button type="button" aria-pressed={names} onClick={() => setNames(!names)}>
            {names ? "Close the layers" : "Name the layers"}
          </button>
          <button type="button" aria-pressed={noise} onClick={flip}>
            {noise ? "Sound on" : "Sound off"}
          </button>
        </div>
        <Tabs now={now} go={go} />
        <PhoneBar
          now={now}
          open={menu}
          setOpen={setMenu}
          go={go}
          sound={noise}
          flip={flip}
          back={() => {
            setMenu(false);
            setTurned(true);
          }}
        />
        {sheet && (
          <div
            className={s.veil}
            data-snap-pause=""
            onClick={(e) => e.target === e.currentTarget && setSheet(null)}
          >
            <div
              ref={panel}
              className={s.sheet}
              role="dialog"
              aria-modal="true"
              aria-label={STOPS[indexOf(sheet)].title}
              tabIndex={-1}
              onKeyDown={keepFocus}
            >
              <button type="button" className={s.close} onClick={() => setSheet(null)}>
                Close
              </button>
              <More stop={STOPS[indexOf(sheet)]} />
            </div>
          </div>
        )}
      </div>
      <Corner onTurn={() => setTurned(true)} />
      {turned && <Back now={now} go={go} close={() => setTurned(false)} />}
    </div>
  );
}
