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
import { CHAPTERS } from "../_shared/story";
import { sections } from "./sections";
import { LAST, SNAPS, STOPS, indexOf } from "./stops";
import type { Engine, Rect } from "./scene/engine";
import s from "./robot.module.css";

const time = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: PERSON.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date());

export default function Robot({ fonts }: { fonts: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    nav = useRef<HTMLElement>(null),
    marker = useRef<HTMLSpanElement>(null),
    menuButton = useRef<HTMLButtonElement>(null);
  const engine = useRef<Engine | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    opener = useRef<HTMLElement | null>(null),
    sheetAt = useRef(0),
    toastTimer = useRef(0);
  const [now, setNow] = useState(0),
    [step, setStep] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState<string | null>(null),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [toast, setToast] = useState(""),
    [clock, setClock] = useState("--:--:--"),
    [name, setName] = useState("");

  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(""), 1900);
  }, []);
  const go = useCallback((id: string) => {
    const i = indexOf(id);
    if (i < 0) return;
    setMenu(false);
    setSheet(null);
    const el = cards.current[i];
    if (line.current) line.current.goTo(SNAPS[i]);
    else el?.scrollIntoView();
    el?.focus({ preventScroll: true });
  }, []);
  const closeSheet = useCallback(() => {
    setSheet(null);
  }, []);
  const open = (id: string, from: HTMLElement) => {
    opener.current = from;
    sheetAt.current = line.current?.target ?? 0;
    setSheet(id);
  };

  useEffect(() => {
    setClock(time());
    const t = setInterval(() => setClock(time()), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (sheet) document.getElementById("v22-close-" + sheet)?.focus({ preventScroll: true });
    else {
      // back to the button that opened it, unless the visitor has scrolled on
      if (opener.current?.closest("[data-on]")) opener.current.focus({ preventScroll: true });
      opener.current = null;
    }
  }, [sheet]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (menu) menuButton.current?.focus();
      setMenu(false);
      if (sheet) closeSheet();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [sheet, menu, closeSheet]);
  // without 3D the page is a plain document: the menu follows the section in view
  useEffect(() => {
    if (!flat) return;
    const seen = new IntersectionObserver(
      (list) => {
        for (const e of list) if (e.isIntersecting) setNow(cards.current.indexOf(e.target as HTMLElement));
      },
      { rootMargin: "-30% 0px -65%" },
    );
    cards.current.forEach((el) => el && seen.observe(el));
    return () => seen.disconnect();
  }, [flat]);
  // the orange block slides along the menu to the current word
  useEffect(() => {
    const put = () => {
      const el = nav.current?.querySelector<HTMLElement>('[data-bar] [aria-current="true"]'),
        m = marker.current;
      if (!el || !m) return;
      m.style.width = el.offsetWidth + "px";
      m.style.transform = `translateX(${el.offsetLeft}px)`;
    };
    put();
    document.fonts.ready.then(put);
    addEventListener("resize", put);
    return () => removeEventListener("resize", put);
  }, [now]);

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false,
      cur = 0;
    const reduced = prefersReducedMotion(),
      tl = createScrollTimeline({ lambda: 4.6 }),
      sd = createSound("v22-sound", 0.5),
      free: Rect[] = [];
    line.current = tl;
    snd.current = sd;
    /** What each card leaves free for the scene. */
    const measure = () => {
      const W = innerWidth,
        H = root.current?.querySelector("main")?.clientHeight || innerHeight,
        wide = W >= 900 || W > H * 1.2;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const x = el.offsetLeft,
          y = el.offsetTop,
          w = el.offsetWidth,
          band = w > W * 0.9;
        if (!wide || band) free[i] = { x0: 0, y0: wide ? 96 : 50, x1: W, y1: y };
        else if (x < 20) free[i] = { x0: i ? w : w * 0.92, y0: i > 1 && i < 12 ? 96 : 58, x1: W, y1: H };
        else free[i] = { x0: 0, y0: 96, x1: x, y1: H };
      });
    };
    measure();
    document.fonts.ready.then(measure);
    addEventListener("resize", measure);
    const hash = indexOf(location.hash.slice(1));
    if (hash > 0) tl.goTo(SNAPS[hash], "auto");
    const show = (p: number) => {
      const n = Math.round(p);
      if (n === cur) return;
      cur = n;
      setNow(n);
      setStep(0);
    };
    const stop = startLoop((dt, t) => {
      const p = tl.update(dt) * LAST;
      show(p);
      if (Math.abs(tl.target - sheetAt.current) > 0.03) setSheet((v) => (v ? null : v));
      engine.current?.frame(p, dt, t);
    }, 0.25); // on a slow machine the robot skips ahead rather than work in slow motion
    void (async () => {
      try {
        const [{ createEngine }] = await Promise.all([import("./scene/engine"), document.fonts.ready]);
        if (dead || !root.current || !canvas.current) return;
        const cs = getComputedStyle(root.current),
          f = { label: cs.getPropertyValue("--label"), text: cs.getPropertyValue("--text") };
        await Promise.all(
          [600, 700, 800].map((w) => document.fonts.load(`${w} 40px ${f.label}`).catch(() => null)),
        );
        if (dead) return;
        measure();
        const made = await createEngine(canvas.current, {
          fonts: f,
          reduced,
          sound: sd,
          free,
          say,
          go,
          alive: () => !dead,
          onFlow: (i, n) => {
            if (i === cur) setStep(n);
          },
        });
        if (dead) return made.dispose();
        engine.current = made;
        made.frame(tl.progress * LAST, 0, 0);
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
      engine.current?.dispose();
      engine.current = null;
      line.current = null;
      sd.dispose();
      clearTimeout(toastTimer.current);
    };
  }, [say, go]);

  const all = sections({
    step,
    go,
    tap: (id) => {
      if (sheet) closeSheet();
      engine.current?.tap(id);
    },
    clock,
    name,
    setName,
    write: () => {
      engine.current?.write(name.trim() || "you");
      (document.activeElement as HTMLElement | null)?.blur();
    },
    copy: (
      <button
        type="button"
        onClick={async () => {
          if (!(await copyText(PERSON.email))) return;
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        }}
      >
        {copied ? "Copied" : "Copy email"}
      </button>
    ),
  });
  const here = STOPS[now],
    group = CHAPTERS.find((c) => c.id === here.chapter)!,
    where = here.id === here.chapter ? group.title : `${group.title} · ${here.label}`;

  const soundButton = (
    <button
      type="button"
      className={s.sound}
      aria-pressed={sound}
      onClick={() => {
        snd.current?.setOn(!sound);
        setSound(!sound);
        if (!sound) snd.current?.tone(660, { dur: 0.25, gain: 0.2 });
      }}
    >
      {sound ? "Sound on" : "Sound off"}
    </button>
  );

  return (
    <div
      ref={root}
      data-variant="22"
      data-ready={ready || undefined}
      data-flat={flat || undefined}
      data-snap-pause={flat ? "" : undefined}
      data-hall={here.chapter}
      className={`${s.root} ${fonts}`}
    >
      <div className={s.track} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      {!ready && !flat && (
        <p className={s.loading} aria-hidden="true">
          The robot is on its way
        </p>
      )}
      <nav ref={nav} className={s.nav} aria-label="Sections" inert={!!sheet}>
        <div className={s.bar} data-bar="">
          <button
            ref={menuButton}
            type="button"
            className={s.where}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <span>{where}</span>
            <b>{menu ? "Close" : "Menu"}</b>
          </button>
          <span ref={marker} className={s.marker} aria-hidden="true" />
          <ul className={s.words}>
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <a
                  href={`#${c.id}`}
                  aria-current={c.id === here.chapter ? "true" : undefined}
                  onClick={(e) => (e.preventDefault(), go(c.id))}
                >
                  {c.title}
                </a>
              </li>
            ))}
          </ul>
          {soundButton}
          <a className={s.resume} href={PERSON.resume}>
            Résumé
          </a>
        </div>
        {group.items.length > 0 && (
          <ul className={s.items} key={group.id}>
            {group.items.map((it) => (
              <li key={it.id}>
                <a
                  href={`#${it.id}`}
                  aria-current={it.id === here.id ? "true" : undefined}
                  onClick={(e) => (e.preventDefault(), go(it.id))}
                >
                  {it.label}
                </a>
              </li>
            ))}
          </ul>
        )}
        <div className={s.full} data-open={menu || undefined} inert={!menu}>
          <ul>
            {STOPS.map((x) => (
              <li key={x.id} data-sub={x.id !== x.chapter || undefined}>
                <a
                  href={`#${x.id}`}
                  aria-current={x.id === here.id ? "true" : undefined}
                  onClick={(e) => (e.preventDefault(), go(x.id))}
                >
                  {x.label}
                </a>
              </li>
            ))}
          </ul>
          <a className={s.resume} href={PERSON.resume}>
            Résumé (PDF)
          </a>
          {soundButton}
        </div>
      </nav>
      <main className={s.main} inert={!!sheet}>
        {STOPS.map((x, i) => {
          const c = all[x.id],
            chapterStop = x.id === "experience" || x.id === "projects";
          return (
            <section
              key={x.id}
              id={x.id}
              ref={(el) => {
                cards.current[i] = el;
              }}
              tabIndex={-1}
              aria-label={c.title}
              className={s.card}
              data-kind={x.id === "intro" ? "intro" : chapterStop ? "band" : "panel"}
              data-hall={x.chapter}
              data-id={x.id}
              data-on={i === now || undefined}
              onFocusCapture={(e) => {
                if (e.target !== e.currentTarget && i !== now && !flat && !line.current?.velocity) go(x.id);
              }}
            >
              {c.crumb && <p className={s.crumb}>{c.crumb}</p>}
              {c.body}
              <div className={s.do}>
                <button type="button" onClick={() => engine.current?.play()}>
                  {x.action}
                </button>
                {i === 0 && <span className={s.hint}>or drag one to the robot</span>}
                {c.more && (
                  <button
                    type="button"
                    className={s.moreBtn}
                    aria-haspopup="dialog"
                    onClick={(e) => open(x.id, e.currentTarget)}
                  >
                    Read more
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </main>
      {STOPS.map((x) => {
        const c = all[x.id];
        if (!c.more) return null;
        const on = sheet === x.id;
        return (
          <div
            key={x.id}
            className={s.sheet}
            data-hall={x.chapter}
            data-open={on || undefined}
            data-snap-pause={on ? "" : undefined}
            inert={!on && !flat}
            onClick={(e) => {
              if (e.target === e.currentTarget) closeSheet();
            }}
          >
            <div role="dialog" aria-modal="true" aria-label={c.title}>
              <header>
                <h2>{c.title}</h2>
                <button type="button" id={"v22-close-" + x.id} onClick={closeSheet}>
                  Close
                </button>
              </header>
              <div className={s.sheetBody}>{c.more}</div>
            </div>
          </div>
        );
      })}
      <p className={s.toast} role="status" data-show={toast ? "" : undefined}>
        {toast}
      </p>
    </div>
  );
}
