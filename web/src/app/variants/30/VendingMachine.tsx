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
import { Card, Sheet, SHEETS } from "./Cards";
import { Menu } from "./Menu";
import type { Engine, Free } from "./scene/engine";
import { LAST, SNAPS, STOPS, stopIndex } from "./stops";
import s from "./vending.module.css";

const clockNow = () =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: PERSON.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date());

/** The part of the window the scene may use at a stop: what the card, the rail and the phone's bar leave over. */
function freeSpace(i: number): Free {
  const w = innerWidth,
    h = innerHeight;
  if (w / h < 0.85)
    return {
      x: 4,
      y: 58,
      w: w - 8,
      h: Math.max(180, h * (i === 0 || STOPS[i].id === "skills" ? 0.55 : 0.46) - 62),
    };
  const rail = w >= 1024 ? 66 : 62,
    top = w >= 1024 && (i === 0 || i === 2) ? 14 : 58;
  if (i === 0) return { x: w * 0.45, y: top, w: w * 0.5, h: h - rail - top };
  const card = Math.min(430, Math.max(330, w * 0.32)) + 40,
    left = STOPS[i].chapter === "projects" || STOPS[i].id === "contact";
  return { x: left ? card : 14, y: top, w: w - card - 14, h: h - rail - top };
}

export default function VendingMachine({ fonts }: { fonts: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    shutter = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const queued = useRef(-1),
    nowRef = useRef(0),
    opener = useRef<HTMLElement | null>(null),
    arriving = useRef(""),
    menuKey = useRef<HTMLButtonElement>(null),
    goRef = useRef<(id: string) => void>(() => {});
  const [now, setNow] = useState(0),
    [on, setOn] = useState(true),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false);
  const [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState(""),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [clock, setClock] = useState(""),
    [note, setNote] = useState("");

  const go = useCallback((id: string) => {
    const i = stopIndex(id),
      l = line.current;
    if (i < 0) return;
    setMenu(false);
    setSheet("");
    arriving.current = id;
    if (!l) return scrollTo({ top: (document.documentElement.scrollHeight - innerHeight) * SNAPS[i] });
    const from = l.progress * LAST;
    if (Math.abs(i - from) <= 1.2 || prefersReducedMotion()) {
      l.goTo(SNAPS[i]);
      return;
    }
    // further than one stop: the shutter comes down, and opens just before the place
    const el = shutter.current;
    el?.setAttribute("data-down", "");
    setTimeout(() => {
      l.goTo(SNAPS[i], "instant" as ScrollBehavior);
      l.progress = (i - Math.sign(i - from) * 0.42) / LAST;
      setTimeout(() => el?.removeAttribute("data-down"), 90);
    }, 270);
  }, []);
  goRef.current = go;

  // the section takes the focus once its label is readable; a closed sheet gives it back to its button
  useEffect(() => {
    if (!on || arriving.current !== STOPS[now].id) return;
    arriving.current = "";
    document.getElementById(`stop-${STOPS[now].id}`)?.focus({ preventScroll: true });
  }, [on, now]);
  useEffect(() => {
    if (sheet || !opener.current) return;
    opener.current.focus({ preventScroll: true });
    opener.current = null;
  }, [sheet]);

  useEffect(() => {
    const id = setInterval(() => setClock(clockNow()), 1000);
    setClock(clockNow());
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const reduced = prefersReducedMotion(),
      l = createScrollTimeline({ lambda: 4.6 }),
      sd = createSound("v30-sound", 0.45);
    line.current = l;
    snd.current = sd;
    let dead = false,
      shown = true;
    const stop = startLoop((dt, t) => {
      const step = l.update(dt) * LAST,
        n = Math.round(step),
        rest = Math.abs(step - n) < 0.36;
      if (n !== nowRef.current) {
        nowRef.current = n;
        setNow(n);
        setMenu(false);
      }
      if (rest !== shown) {
        shown = rest;
        setOn(rest);
      }
      engine.current?.frame(step, dt, t);
    });
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenu((was) => {
        if (was) menuKey.current?.focus({ preventScroll: true });
        return false;
      });
      setSheet("");
    };
    addEventListener("keydown", key);
    if (!hasWebGL()) setFlat(true);
    else
      void (async () => {
        try {
          const { createEngine } = await import("./scene/engine");
          if (dead || !root.current || !canvas.current) return;
          const css = getComputedStyle(root.current),
            display = css.getPropertyValue("--dela"),
            text = css.getPropertyValue("--zen");
          await Promise.all(
            [`400 40px ${display}`, `500 40px ${text}`, `900 40px ${text}`].map((f) =>
              document.fonts.load(f).catch(() => null),
            ),
          );
          if (dead) return;
          let toast = 0;
          const made = await createEngine(canvas.current, {
            fonts: { display, text },
            reduced,
            sound: sd,
            free: freeSpace,
            onStep: (id, n) =>
              document
                .querySelectorAll(`#stop-${id} [data-line]`)
                .forEach((x) => x.toggleAttribute("data-run", x.getAttribute("data-line") === String(n))),
            onPick: (id) => setTimeout(() => goRef.current(id), 260),
            onLink: (kind) =>
              root.current?.querySelector<HTMLAnchorElement>(`#stop-contact [data-link="${kind}"]`)?.click(),
            onEgg: () => {
              setNote("The empty slot was not empty.");
              clearTimeout(toast);
              toast = window.setTimeout(() => setNote(""), 5000);
            },
          });
          if (dead) return made.dispose();
          made.frame(l.progress * LAST, 0.016, 0);
          engine.current = made;
          setReady(true);
          if (queued.current >= 0) made.act(queued.current);
        } catch (e) {
          console.warn("3D scene unavailable", e);
          setFlat(true);
        }
      })();
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
    };
  }, []);

  /* press, turn and hover on the scene itself */
  useEffect(() => {
    const c = canvas.current!;
    let id = -1,
      x0 = 0,
      y0 = 0,
      last = 0,
      moved = false;
    const down = (e: PointerEvent) => {
      if (id >= 0) return;
      id = e.pointerId;
      x0 = last = e.clientX;
      y0 = e.clientY;
      moved = false;
    };
    const move = (e: PointerEvent) => {
      const g = engine.current;
      if (!g) return;
      if (e.pointerType === "mouse") {
        g.point(e.clientX, e.clientY);
        if (id < 0) c.style.cursor = g.hover(e.clientX, e.clientY) ? "pointer" : "grab";
      }
      if (e.pointerId !== id) return;
      if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) {
        moved = true;
        c.setAttribute("data-snap-pause", "");
        if (e.pointerType === "mouse") {
          c.setPointerCapture(id);
          c.style.cursor = "grabbing";
        }
      }
      if (moved) g.turn(e.clientX - last);
      last = e.clientX;
    };
    const end = (e: PointerEvent) => {
      if (e.pointerId !== id) return;
      id = -1;
      c.removeAttribute("data-snap-pause");
      c.style.cursor = "";
      engine.current?.release();
      if (e.type === "pointerup" && !moved) engine.current?.press(e.clientX, e.clientY);
    };
    c.addEventListener("pointerdown", down);
    addEventListener("pointermove", move);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
    return () => {
      c.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
    };
  }, []);

  const act = useCallback((i: number, which?: number) => {
    if (engine.current) engine.current.act(i, which);
    else queued.current = i;
  }, []);
  const more = useCallback((id: string) => {
    opener.current = document.activeElement as HTMLElement | null;
    setSheet(id);
    setTimeout(
      () => document.querySelector<HTMLElement>(`[data-close="${id}"]`)?.focus({ preventScroll: true }),
      60,
    );
  }, []);
  const close = useCallback(() => setSheet(""), []);
  const copy = useCallback(async () => {
    if (await copyText(PERSON.email)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    }
  }, []);
  const toggleSound = useCallback(
    () =>
      setSound((v) => {
        snd.current?.setOn(!v);
        if (!v) snd.current?.tone(660, { dur: 0.3 });
        return !v;
      }),
    [],
  );

  return (
    <div
      ref={root}
      data-variant="30"
      data-ready={ready || undefined}
      data-flat={flat || undefined}
      className={`${s.root} ${fonts}`}
    >
      <div className={s.track} style={{ height: `calc(${LAST * 110}vh + 100vh)` }} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <main className={s.stage} inert={!!sheet}>
        <section
          id="stop-intro"
          className={s.intro}
          data-on={(on && now === 0) || undefined}
          tabIndex={-1}
          aria-label="Intro"
        >
          <h1>{PERSON.name}</h1>
          <p className={s.headline}>{PERSON.headline}</p>
          <p className={s.avail}>{PERSON.availability}</p>
          <div className={s.introKeys}>
            <button type="button" className={`${s.key} ${s.primary}`} onClick={() => go("projects")}>
              See projects
            </button>
            <button type="button" className={s.key} onClick={() => go("contact")}>
              Contact
            </button>
            <button type="button" className={`${s.key} ${s.quiet}`} onClick={() => act(0)}>
              {STOPS[0].action}
            </button>
          </div>
        </section>
        {STOPS.map(
          (stop, i) =>
            i > 0 && (
              <Card
                key={stop.id}
                stop={stop}
                index={i}
                on={on && now === i}
                act={act}
                more={more}
                go={go}
                clock={clock}
                copied={copied}
                copy={copy}
              />
            ),
        )}
      </main>
      <Menu
        menuKey={menuKey}
        now={now}
        go={go}
        open={menu}
        setOpen={setMenu}
        sound={sound}
        toggleSound={toggleSound}
      />
      {SHEETS.map((x) => (
        <Sheet key={x.id} stop={x} open={sheet === x.id} close={close} />
      ))}
      <div ref={shutter} className={s.shutter} aria-hidden="true" />
      <p className={s.note} role="status" data-on={note ? true : undefined}>
        {note}
      </p>
    </div>
  );
}
