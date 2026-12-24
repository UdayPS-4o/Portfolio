"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { card, details, type CardTools } from "./cards";
import Menu from "./Menu";
import type { Region, Scene3 } from "./scene";
import { FRACTIONS, GAP, indexOf, LAST, LOW, STACK, STOPS } from "./stops";
import s from "./v3.module.css";

const FLIGHT = 1.35; // seconds of a direct flight from the menu

export default function Teardown({ fontClass }: { fontClass: string }) {
  useSnap(FRACTIONS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    labels = useRef<HTMLDivElement>(null),
    sheet = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene3 | null>(null);
  const sound = useRef<ReturnType<typeof createSound> | null>(null);
  const flight = useRef<{ from: number; to: number; t: number } | null>(null);
  const [current, setCurrent] = useState(0),
    [shown, setShown] = useState(false),
    [ready, setReady] = useState(false),
    [live, setLive] = useState(true),
    [steps, setSteps] = useState<Record<string, number>>({}),
    [phoneOpen, setPhoneOpen] = useState(false),
    [soundOn, setSoundOn] = useState(false),
    [copied, setCopied] = useState(false),
    [group, setGroup] = useState(0),
    [reading, setReading] = useState<string | null>(null),
    [said, setSaid] = useState(""),
    [photo, setPhoto] = useState<string | null>(null);
  const at = useRef(0),
    focusTimer = useRef(0),
    photoBox = useRef<HTMLDivElement>(null);

  /** Straight to a stop: the page jumps there while the camera makes one flight. */
  const go = useCallback((id: string) => {
    const to = indexOf(id);
    if (to < 0) return;
    setReading(null);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (to !== at.current) flight.current = { from: at.current, to, t: 0 };
    scrollTo({ top: FRACTIONS[to] * max, behavior: "instant" });
    // the reader asked for this section, so its heading takes the focus once it is there
    clearTimeout(focusTimer.current);
    focusTimer.current = window.setTimeout(
      () => {
        const h = root.current?.querySelector<HTMLElement>(`[data-stop="${id}"] :is(h1, h2)`);
        if (!h || at.current !== to) return;
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      },
      prefersReducedMotion() ? 150 : FLIGHT * 1000 + 150,
    );
  }, []);
  const copy = useCallback(async () => {
    if (!(await copyText(PERSON.email))) return;
    setCopied(true);
    setSaid("Email copied");
    sound.current?.tone(880, { dur: 0.12, type: "triangle" });
    setTimeout(() => setCopied(false), 1800);
  }, []);
  const tools: CardTools = {
    live,
    steps,
    act: () => scene.current?.act(),
    go,
    read: setReading,
    phoneOpen,
    copied,
    copy,
    group,
    pickGroup: (n) => {
      setGroup(n);
      scene.current?.showGroup(n);
    },
    hop: (name) => scene.current?.hopSkill(name),
  };

  useEffect(() => {
    const el = root.current!,
      page = document.documentElement;
    const reduced = prefersReducedMotion();
    const timeline = createScrollTimeline({ lambda: 5 });
    const snd = (sound.current = createSound("v3-sound"));
    const cards = STOPS.map((q) => el.querySelector<HTMLElement>(`[data-stop="${q.id}"]`)!);
    const stage = el.querySelector<HTMLElement>("[data-stage]")!,
      drop = el.querySelector<HTMLElement>("[data-drop]")!,
      visible = el.querySelector<HTMLElement>("[data-visible]")!;
    const stacked = matchMedia(STACK),
      low = matchMedia(LOW);
    let dead = false,
      last = -1,
      paper = "";

    /** the part of the screen each card leaves free for its scene */
    const regions = (): Region[] => {
      const W = stage.clientWidth,
        H = stage.clientHeight,
        inView = visible.offsetHeight; // without what the browser's bars cover
      return STOPS.map((q, i) => {
        const c = cards[i],
          l = c.offsetLeft,
          t = c.offsetTop,
          w = c.offsetWidth,
          items = q.chapter === "experience" || q.chapter === "projects";
        const head = stacked.matches || low.matches ? 58 : items ? 118 : 72;
        let x0 = 24,
          x1 = W - 24,
          y0 = head,
          y1 = inView - 24;
        const side = low.matches && q.card === "bottom" ? "left" : q.card;
        if (stacked.matches || side === "bottom") y1 = t - 12;
        else if (side === "left") x0 = l + w + 24;
        else x1 = l - 24;
        if (stacked.matches) {
          x0 = 8;
          x1 = W - 8;
        }
        return {
          cx: (x0 + x1) / 2 / W,
          cy: (y0 + y1) / 2 / H,
          w: Math.max(0.2, (x1 - x0) / W),
          h: Math.max(0.12, (y1 - y0) / H),
        };
      });
    };

    const stop = startLoop((dt, t) => {
      const a = timeline.update(dt) * LAST;
      let i = clamp(Math.floor(a), 0, LAST - 1),
        j = i + 1,
        k = clamp(a - i);
      const f = flight.current;
      if (f) {
        f.t += reduced ? 1 : dt / FLIGHT;
        timeline.progress = timeline.target;
        i = f.from;
        j = f.to;
        k = clamp(f.t);
        if (f.t >= 1) flight.current = null;
      }
      const e = reduced ? +(k >= 0.5) : smooth(span(k, 0.06, 0.94));
      // the next ground spreads out from under the scene as one flat drop of colour
      const ground = STOPS[e > 0.99 ? j : i].paper;
      if (ground !== paper) {
        paper = ground;
        el.style.setProperty("--paper", ground);
        page.style.backgroundColor = ground;
      }
      const spread = e > 0.99 ? 0 : Math.pow(e, 1.25);
      drop.style.transform = `scale(${spread.toFixed(4)})`;
      drop.style.visibility = spread > 0.0005 ? "visible" : "hidden";
      drop.style.backgroundColor = STOPS[j].paper;
      el.style.setProperty("--ink", e < 0.5 ? STOPS[i].ink : STOPS[j].ink);
      cards.forEach((c, n) => {
        const v = reduced
          ? n === (k < 0.5 ? i : j)
            ? 1
            : 0
          : n === i
            ? 1 - smooth(span(k, 0.04, 0.3))
            : n === j
              ? smooth(span(k, 0.66, 0.92))
              : 0;
        const on = v > 0.01;
        c.style.visibility = on ? "visible" : "hidden";
        if (!on) return;
        c.style.opacity = v.toFixed(3);
        c.style.pointerEvents = v > 0.6 ? "" : "none";
        c.style.transform =
          v > 0.995 || reduced
            ? "none"
            : `translate3d(0, ${((1 - v) * (n === i ? -34 : 34)).toFixed(1)}px, 0)`;
      });
      const near = k < 0.5 ? i : j;
      if (near !== last) {
        last = at.current = near;
        setCurrent(near);
        setPhoto(null);
      }
      scene.current?.frame(dt, t, i, j, k);
    });

    // Home and End make one flight, like the menu, instead of running past every stop
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if ((e.key !== "Home" && e.key !== "End") || document.querySelector("[data-snap-pause]")) return;
      e.preventDefault();
      go(STOPS[e.key === "Home" ? 0 : LAST].id);
    };
    addEventListener("keydown", onKey);
    const onResize = () => scene.current?.refit();
    addEventListener("resize", onResize);
    (async () => {
      if (!hasWebGL()) {
        setLive(false);
        setReady(true);
        return;
      }
      const sans = getComputedStyle(el).getPropertyValue("--v3-sans").trim() || "sans-serif";
      const fonts = Promise.all(
        [600, 700, 800].map((q) => document.fonts.load(`${q} 40px ${sans.split(",")[0]}`)),
      )
        .then(() => document.fonts.ready)
        .catch(() => {});
      try {
        const mod = await import("./scene");
        await Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]);
        if (dead) return;
        const made = await mod.createScene({
          canvas: canvas.current!,
          labels: labels.current!,
          sans,
          reduced,
          sound: snd,
          isPhone: () => stacked.matches,
          regions,
          onStep: (id, step) => setSteps((q) => (q[id] === step ? q : { ...q, [id]: step })),
          onSkill: setSaid,
          onOpen: setPhoneOpen,
          onPhoto: setPhoto,
          goTo: go,
        });
        if (dead) return made.dispose();
        scene.current = made;
        setShown(true);
        await made.rest;
        if (!dead) setReady(true);
      } catch (error) {
        console.warn("Teardown: the 3D view is not available", error);
        setLive(false);
        setReady(true);
      }
    })();
    return () => {
      dead = true;
      stop();
      page.style.backgroundColor = "";
      removeEventListener("resize", onResize);
      removeEventListener("keydown", onKey);
      clearTimeout(focusTimer.current);
      scene.current?.dispose();
      scene.current = null;
      snd.dispose();
    };
  }, [go]);

  // the sheet: Escape, the backdrop, the button or scrolling on closes it, and the focus goes back
  useEffect(() => {
    if (!reading) return;
    const opener = root.current?.querySelector<HTMLElement>(`[data-more="${reading}"]`);
    sheet.current?.focus({ preventScroll: true });
    const from = scrollY;
    const close = () => setReading(null);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      const f = sheet.current!.querySelectorAll<HTMLElement>("button, a[href]");
      if (!f.length) return;
      e.preventDefault();
      f[0].focus();
    };
    const scroll = () => Math.abs(scrollY - from) > innerHeight * 0.15 && close();
    addEventListener("keydown", key);
    addEventListener("scroll", scroll, { passive: true });
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("scroll", scroll);
      opener?.focus({ preventScroll: true });
    };
  }, [reading]);
  useEffect(() => {
    if (!photo) return;
    const before = document.activeElement as HTMLElement | null;
    photoBox.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPhoto(null);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      before?.focus({ preventScroll: true });
    };
  }, [photo]);

  const toggleSound = () => {
    const v = !soundOn;
    sound.current?.setOn(v);
    setSoundOn(v);
    if (v) sound.current?.tone(660, { dur: 0.15, type: "triangle", delay: 0.05 });
  };
  const sheets = useMemo(
    () => STOPS.map((q) => ({ id: q.id, place: q.place, d: details(q.id) })).filter((q) => q.d),
    [],
  );

  return (
    <div
      ref={root}
      data-variant="3"
      data-ready={ready ? "" : undefined}
      className={`${s.root} ${live ? s.live : ""} ${fontClass}`}
      style={{ height: `${LAST * GAP * 100 + 100}vh` }}
    >
      <noscript>
        <style>{`[data-stop]{position:static!important;visibility:visible!important;opacity:1!important;width:auto!important;margin:24px}[data-stage]{position:static!important;height:auto!important;overflow:visible!important}[data-sheet]{display:block!important;position:static!important}`}</style>
      </noscript>
      <main className={s.stage} data-stage="">
        <div className={s.drop} data-drop="" aria-hidden="true" />
        <canvas ref={canvas} className={`${s.canvas} ${shown ? s.on : ""}`} aria-hidden="true" />
        <div ref={labels} className={s.labels} aria-hidden="true" />
        <div className={s.visible} data-visible="" aria-hidden="true" />
        {STOPS.map((q, i) => (
          <section
            key={q.id}
            data-stop={q.id}
            aria-label={q.label}
            className={`${s.card} ${s[q.card]} ${q.id === "intro" ? s.hero : ""} ${q.id === "skills" ? s.wide : ""}`}
            style={i ? { visibility: "hidden" } : undefined}
          >
            {card(q.id, tools)}
          </section>
        ))}
        <Menu current={current} go={go} soundOn={soundOn} onSound={toggleSound} />
      </main>
      {sheets.map((q) => (
        <div
          key={q.id}
          className={s.backdrop}
          data-sheet=""
          data-snap-pause={reading === q.id ? "" : undefined}
          hidden={reading !== q.id}
          onClick={(e) => e.target === e.currentTarget && setReading(null)}
        >
          <div
            ref={reading === q.id ? sheet : undefined}
            className={s.sheet}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`v3-sheet-${q.id}`}
            tabIndex={-1}
          >
            <div className={s.sheetHead}>
              <div>
                {q.place && <p className={s.place}>{q.place}</p>}
                <h2 id={`v3-sheet-${q.id}`}>{q.d!.title}</h2>
              </div>
              <button type="button" className={s.button} onClick={() => setReading(null)}>
                Close
              </button>
            </div>
            <div className={s.sheetBody}>{q.d!.body}</div>
          </div>
        </div>
      ))}
      {photo && (
        <div
          ref={photoBox}
          tabIndex={-1}
          data-snap-pause=""
          className={s.photo}
          role="dialog"
          aria-label="A photo from the phone"
        >
          <i aria-hidden="true" />
          <figure>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo}
              alt="The scene as the phone's camera saw it"
              style={{ background: STOPS[0].paper }}
            />
            <figcaption>You found the shutter. The camera works.</figcaption>
          </figure>
          <div className={s.row}>
            <a className={`${s.button} ${s.main}`} href={photo} download="teardown.png">
              Save the photo
            </a>
            <button type="button" className={s.button} onClick={() => setPhoto(null)}>
              Close
            </button>
          </div>
        </div>
      )}
      <p className={s.sr} role="status">
        {said}
      </p>
    </div>
  );
}
