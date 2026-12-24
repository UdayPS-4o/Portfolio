"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PERSON, PROJECTS, ROLES, SKILLS } from "../_shared/content";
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
import { chapter } from "../_shared/story";
import Menu from "./Menu";
import { More, Panel, hasMore, stepsOf, type Help } from "./Panels";
import type { Engine } from "./scene/engine";
import { LAST, SNAPS, STOPS, indexOf, type Stop } from "./stops";
import s from "./oneline.module.css";

const same = (a: string) =>
  a
    .toLowerCase()
    .replace(/\(.*\)|\.js/g, "")
    .trim();
/** Where a skill shows up in the stacks of his jobs and projects. */
const usedAt = (skill: string, group: string) => {
  const found = [
    ...ROLES.map((r) => ({ name: r.company, stack: r.stack })),
    ...PROJECTS.map((p) => ({ name: p.short, stack: p.stack })),
  ]
    .filter((w) =>
      w.stack.some((q) =>
        same(q)
          .split(/\s*\/\s*/)
          .join(" ")
          .includes(
            same(skill)
              .split(/\s*\/\s*/)
              .pop()!,
          ),
      ),
    )
    .map((w) => w.name);
  return found.length ? `${skill}: ${found.join(", ")}` : `${skill}: listed under ${group}`;
};
const place = (stop: Stop) => {
  const c = chapter(stop.chapter),
    k = c.items.findIndex((q) => q.id === stop.id);
  return k < 0 ? "" : `${c.title}, ${k + 1} of ${c.items.length}`;
};

/** Rides along the line to a stop. Snapping waits until we are there, and any input of the visitor ends the ride. */
let ride = 0,
  endRide = () => {};
function travel(i: number, pause: HTMLElement | null) {
  const from = scrollY,
    to = (i / LAST) * (document.documentElement.scrollHeight - innerHeight),
    far = Math.abs(to - from) / innerHeight;
  endRide();
  if (prefersReducedMotion() || far < 0.02) return scrollTo({ top: to, behavior: "instant" });
  const ms = clamp(700 + far * 190, 900, 2400),
    t0 = performance.now(),
    stops = ["wheel", "touchstart", "keydown"];
  const end = () => {
    cancelAnimationFrame(ride);
    pause?.removeAttribute("data-snap-pause");
    stops.forEach((e) => removeEventListener(e, end));
  };
  endRide = end;
  const step = (now: number) => {
    const t = clamp((now - t0) / ms);
    scrollTo({ top: from + (to - from) * smooth(smooth(t)), behavior: "instant" });
    if (t < 1) ride = requestAnimationFrame(step);
    else end();
  };
  pause?.setAttribute("data-snap-pause", "");
  stops.forEach((e) => addEventListener(e, end, { passive: true }));
  ride = requestAnimationFrame(step);
}

const names = STOPS.map((q) => stepsOf(q.id).map((x) => x.name));

export default function OneLine({ fonts }: { fonts: string }) {
  useSnap(SNAPS);
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    labels = useRef<HTMLDivElement>(null),
    probe = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLElement | null)[]>([]),
    engine = useRef<Engine | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sound, setSound] = useState(false),
    [sheet, setSheet] = useState(-1);
  const [caption, setCaption] = useState({ stop: -1, step: -1 }),
    [copied, setCopied] = useState(false),
    [clock, setClock] = useState(""),
    [skill, setSkill] = useState("");
  const [writing, setWriting] = useState(false),
    opener = useRef<HTMLElement | null>(null),
    typed = useRef({ text: "", at: 0 });

  const go = useCallback((id: string) => {
    const i = indexOf(id);
    if (i < 0) return;
    setSheet(-1);
    travel(i, root.current);
    panels.current[i]?.focus({ preventScroll: true });
  }, []);
  const play = useCallback((i: number) => engine.current?.play(i), []);

  useEffect(() => {
    const tick = () =>
      setClock(
        new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          timeZone: PERSON.timeZone,
        }).format(new Date()),
      );
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let dead = false,
      cur = 0;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 4.6 }),
      sd = createSound("v23-sound", 0.5);
    snd.current = sd;
    if (!hasWebGL()) setFlat(true);
    const layout = (step: number) => {
      const n = clamp(Math.round(reduced ? line.target * LAST : step), 0, LAST);
      panels.current.forEach((el, i) => {
        if (!el) return;
        const d = step - i,
          show = reduced ? +(i === n) : 1 - smooth(span(Math.abs(d), 0.1, 0.36));
        el.style.opacity = String(show);
        el.style.visibility = show > 0.01 ? "visible" : "hidden";
        el.style.transform = reduced ? "" : `translate3d(${(-d * 170).toFixed(1)}px,0,0)`;
        el.toggleAttribute("data-on", show > 0.6);
      });
      if (n !== cur) {
        cur = n;
        setNow(n);
        setSheet(-1);
        setSkill("");
      }
    };
    layout(line.progress * LAST);
    const stop = startLoop((dt) => {
      const step = line.update(dt) * LAST;
      layout(step);
      engine.current?.frame(step, dt);
    });

    /* where the picture stands: beside the words, or above them on phones and on the word stops */
    const room = (i: number) => {
      const W = innerWidth,
        H = probe.current?.offsetHeight ?? innerHeight,
        t = STOPS[i].text,
        id = STOPS[i].id;
      if (W < 860 && W < H * 1.15 && id === "skills") return { x: 10, y: 56, w: W - 20, h: H * 0.33 - 62 };
      if (W < 860 && W < H * 1.15) return { x: 10, y: 60, w: W - 20, h: H * 0.45 - 66 };
      // phones on their side: less height for everything
      if (H < 480) {
        if (id === "skills") return { x: 8, y: 80, w: W - 16, h: H - 84 };
        if (t === "below") return { x: W * 0.08, y: 44, w: W * 0.84, h: H * 0.54 - 44 };
        return { x: t === "right" ? 10 : W * 0.45, y: 50, w: W * 0.53, h: H - (t === "right" ? 60 : 100) };
      }
      if (id === "skills") return { x: 30, y: 150, w: W - 60, h: H - 172 };
      if (id === "intro") return { x: W * 0.03, y: 70, w: W * 0.94, h: H * 0.7 - 70 };
      if (t === "below") return { x: W * 0.03, y: 92, w: W * 0.94, h: H * 0.68 - 92 };
      const w = W * 0.585;
      return { x: t === "left" ? W - w - W * 0.015 : W * 0.015, y: 96, w, h: H - 116 };
    };
    let W = innerWidth,
      H = innerHeight;
    const resize = () => {
      const c = canvas.current;
      if (!c) return;
      if (matchMedia("(pointer: coarse)").matches && innerWidth === W && Math.abs(innerHeight - H) < 120)
        return;
      [W, H] = [innerWidth, innerHeight];
      engine.current?.resize(c.clientWidth, c.clientHeight);
    };
    addEventListener("resize", resize);

    if (hasWebGL())
      void (async () => {
        try {
          const [{ createEngine }] = await Promise.all([import("./scene/engine"), document.fonts.ready]);
          const font = getComputedStyle(root.current!).getPropertyValue("--outfit");
          await document.fonts.load(`600 40px ${font}`).catch(() => null);
          if (dead || !canvas.current || !labels.current) return;
          const made = await createEngine(canvas.current, {
            font,
            reduced,
            sound: sd,
            labels: labels.current,
            room,
            steps: (i) => names[i],
            onCursor: (c) => canvas.current && (canvas.current.style.cursor = c),
            onRun: (i, f) => {
              const n = stepsOf(STOPS[i].id).length,
                k = f >= 1 ? -1 : Math.min(n - 1, Math.floor(f * n));
              setCaption((o) => (o.stop === i && o.step === k ? o : { stop: i, step: k }));
            },
            onShelves: (ys, left, right) => {
              const el = panels.current[indexOf("skills")];
              if (!el) return;
              ys.forEach((y, k) => el.style.setProperty(`--shelf${k}`, `${y.toFixed(1)}px`));
              el.style.setProperty("--left", `${left.toFixed(1)}px`);
              el.style.setProperty("--wide", `${(right - left).toFixed(1)}px`);
            },
          });
          if (dead) return made.dispose();
          engine.current = made;
          made.frame(line.progress * LAST, 0);
          setReady(true);
        } catch (e) {
          console.warn("3D scene unavailable", e);
          setFlat(true);
        }
      })();

    /* the secret: type any word on the first stop and the line writes it */
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSheet(-1);
        setWriting(false);
        opener.current?.focus({ preventScroll: true });
        opener.current = null;
      }
      if (
        cur !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        !/^[a-zA-Z]$/.test(e.key) ||
        (e.target as HTMLElement).closest?.("input")
      )
        return;
      const q = typed.current,
        t = performance.now();
      q.text = (t - q.at > 1600 ? "" : q.text) + e.key;
      q.at = t;
      setTimeout(() => {
        if (typed.current.at === t && q.text.length > 1) engine.current?.write(q.text);
      }, 700);
    };
    addEventListener("keydown", key);
    return () => {
      dead = true;
      endRide();
      stop();
      removeEventListener("resize", resize);
      removeEventListener("keydown", key);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
    };
  }, []);

  const copy = async () => {
    if (!(await copyText(PERSON.email))) return;
    setCopied(true);
    play(LAST);
    setTimeout(() => setCopied(false), 3000);
  };
  const toggleSound = () => {
    snd.current?.setOn(!sound);
    setSound(!sound);
    if (!sound) setTimeout(() => engine.current?.pluckAnywhere(), 60);
  };
  const wordField = writing ? (
    <form
      className={s.write}
      onSubmit={(e) => {
        e.preventDefault();
        const field = e.currentTarget.elements.namedItem("word") as HTMLInputElement;
        engine.current?.write(field.value || "Uday");
        field.blur();
        setWriting(false);
      }}
    >
      <input
        name="word"
        aria-label="A word for the line to write"
        placeholder="Any word"
        maxLength={12}
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      <button type="submit" className={s.solid}>
        Write it
      </button>
    </form>
  ) : (
    <button type="button" className={s.quiet} data-play="" onClick={() => setWriting(true)}>
      Write a word
    </button>
  );

  const at = STOPS[now];
  return (
    <div
      ref={root}
      className={`${s.root} ${fonts}`}
      data-variant="23"
      data-ready={ready || undefined}
      data-flat={flat || undefined}
      style={{ "--ground": at.ground, "--ink": at.ink, "--line": at.line } as React.CSSProperties}
    >
      <div className={s.track} aria-hidden="true" />
      <div ref={probe} className={s.probe} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <div ref={labels} className={s.labels} aria-hidden="true" />
      <Menu stop={at} go={go} sound={sound} toggleSound={toggleSound} />
      <main>
        {STOPS.map((stop, i) => {
          const steps = stepsOf(stop.id),
            k = caption.stop === i ? caption.step : -1;
          const help: Help = {
            go,
            copy,
            copied,
            clock,
            skill,
            word: wordField,
            step: k >= 0 ? steps[k] : null,
            play: () => play(i),
            pickSkill: (name, row, u) => {
              setSkill(usedAt(name, SKILLS[row].title));
              engine.current?.shelf(row, u);
            },
          };
          return (
            <section
              key={stop.id}
              ref={(el) => void (panels.current[i] = el)}
              className={s.panel}
              data-stop={stop.id}
              data-chapter={stop.chapter}
              data-text={stop.text}
              aria-label={stop.name}
              tabIndex={-1}
              style={
                {
                  "--ground": stop.ground,
                  "--ink": stop.ink,
                  "--line": stop.line,
                  opacity: i ? 0 : 1,
                } as React.CSSProperties
              }
              onFocusCapture={(e) => {
                if (e.target !== e.currentTarget && !e.currentTarget.hasAttribute("data-on") && !flat)
                  go(stop.id);
              }}
            >
              {place(stop) && <p className={s.place}>{place(stop)}</p>}
              <Panel stop={stop} help={help} />
              {stop.action && stop.id !== "intro" && (
                <div className={s.row}>
                  <button
                    type="button"
                    className={stop.id === "contact" ? s.quiet : s.solid}
                    data-play=""
                    onClick={() => play(i)}
                  >
                    {stop.action}
                  </button>
                  {hasMore(stop) && (
                    <button
                      type="button"
                      className={s.quiet}
                      aria-expanded={sheet === i}
                      onClick={(e) => {
                        opener.current = e.currentTarget;
                        setSheet(i);
                      }}
                    >
                      Read more
                    </button>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </main>
      {STOPS.map((stop, i) =>
        hasMore(stop) ? (
          <aside
            key={stop.id}
            className={s.sheet}
            data-open={sheet === i || undefined}
            data-snap-pause={sheet === i ? "" : undefined}
            inert={sheet !== i}
            role="dialog"
            aria-label={`More about ${stop.name}`}
            style={{ "--ground": stop.ground, "--ink": stop.ink, "--line": stop.line } as React.CSSProperties}
          >
            <button
              type="button"
              className={s.close}
              onClick={() => {
                setSheet(-1);
                opener.current?.focus({ preventScroll: true });
              }}
            >
              Close
            </button>
            <h2>{stop.chapter === "projects" ? PROJECTS.find((p) => p.id === stop.id)!.title : stop.name}</h2>
            <More stop={stop} />
          </aside>
        ) : null,
      )}
    </div>
  );
}
