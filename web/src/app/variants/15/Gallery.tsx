"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  HEADLINE_METRICS,
  PERSON,
  PROJECTS,
  ROLES,
  SKILLS,
  type Metric,
} from "../_shared/content";
import {
  clamp,
  copyText,
  createScrollTimeline,
  createSound,
  hasWebGL,
  isTouch,
  prefersReducedMotion,
  smooth,
  span,
  startLoop,
} from "../_shared/kit";
import type { Aim, Engine, Tool } from "./engine";
import s from "./gallery.module.css";

const roles = [...ROLES].reverse();
const STOPS = [
  PERSON.first,
  "About",
  ...roles.map((r) => r.company),
  ...PROJECTS.map((p) => p.short),
  "Skills",
  "Contact",
];
const TINT = [
  "#f03a1f",
  "#00875a",
  "#1b2cc1",
  "#ffc800",
  "#ff8fb1",
  "#f03a1f",
  "#00875a",
  "#1b2cc1",
  "#ffc800",
  "#f03a1f",
  "#ff8fb1",
  "#1b2cc1",
];
const N = STOPS.length,
  LAST = N - 1;
const Numbers = ({ m }: { m: readonly Metric[] }) => (
  <dl className={s.nums}>
    {m.map((x) => (
      <div key={x.label}>
        <dt>{x.label}</dt>
        <dd>{x.value}</dd>
      </div>
    ))}
  </dl>
);
const Stack = ({ items }: { items: string[] }) => (
  <p className={s.stack}>
    <b>Built with</b> {items.join(", ")}
  </p>
);

type Plate = { head: ReactNode; full: ReactNode };
const plates = (copy: ReactNode): Plate[] => [
  {
    head: (
      <>
        <h1>{PERSON.name}</h1>
        <p className={s.lead}>{PERSON.headline}</p>
      </>
    ),
    full: (
      <>
        <p>{PERSON.summary}</p>
        <p>
          {PERSON.availability} {PERSON.location}.
        </p>
        <p className={s.links}>
          <a href={PERSON.resume} target="_blank" rel="noreferrer">
            Resume
          </a>
          <a href={PERSON.emailHref}>Email</a>
        </p>
        <Numbers m={HEADLINE_METRICS.slice(0, 4)} />
      </>
    ),
  },
  {
    head: (
      <>
        <h2>About</h2>
        <p className={s.sub}>
          {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.years}
        </p>
      </>
    ),
    full: (
      <>
        {ABOUT.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <p className={s.sub}>{EDUCATION.place}</p>
      </>
    ),
  },
  ...roles.map((r) => ({
    head: (
      <>
        <h2>{r.company}</h2>
        <p className={s.lead}>{r.title}</p>
        <p className={s.sub}>
          {r.start} – {r.end} · {r.place} · {r.mode}
        </p>
        <Numbers m={r.metrics} />
      </>
    ),
    full: (
      <>
        <p>
          <b>{r.line}</b>
        </p>
        <ul>
          {r.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <Stack items={r.stack} />
      </>
    ),
  })),
  ...PROJECTS.map((p) => ({
    head: (
      <>
        <h2>{p.title}</h2>
        <p className={s.sub}>
          {p.client}
          {p.year ? ` · ${p.year}` : ""} · {p.role}
        </p>
        <Numbers m={[p.metric]} />
      </>
    ),
    full: (
      <>
        <p>
          <b>{p.tagline}</b>
        </p>
        <p>{p.summary}</p>
        <ul>
          {p.points.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <Stack items={p.stack} />
      </>
    ),
  })),
  {
    head: <h2>Skills</h2>,
    full: (
      <>
        <dl className={s.skills}>
          {SKILLS.map((g) => (
            <div key={g.id}>
              <dt>{g.title}</dt>
              <dd>{g.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
        <div className={s.uses}>
          <h3>What I do with them</h3>
          {CAPABILITIES.map((c) => (
            <p key={c.id}>
              <b>{c.title}</b>
              {c.body}
            </p>
          ))}
        </div>
      </>
    ),
  },
  {
    head: (
      <>
        <h2>Contact</h2>
        <p className={s.lead}>{PERSON.availability}</p>
        <p className={s.links}>
          <a href={PERSON.emailHref}>{PERSON.email}</a>
          {copy}
        </p>
      </>
    ),
    full: (
      <ul className={s.contact}>
        <li>
          <a href={PERSON.phoneHref}>{PERSON.phone}</a>
        </li>
        <li>
          <a href={PERSON.github} target="_blank" rel="noreferrer">
            <span className={s.phone}>GitHub</span>
            <span className={s.desk}>{PERSON.githubLabel}</span>
          </a>
        </li>
        <li>
          <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
            <span className={s.phone}>LinkedIn</span>
            <span className={s.desk}>{PERSON.linkedinLabel}</span>
          </a>
        </li>
        <li>
          <a href={PERSON.resume} target="_blank" rel="noreferrer">
            Resume (PDF)
          </a>
        </li>
        <li>{PERSON.location}</li>
      </ul>
    ),
  },
];
/** Each stop holds still for a while, then the camera swings to the next. */
const toStep = (p: number) => {
  const x = p * LAST,
    i = Math.min(LAST - 1, Math.floor(x));
  return i + smooth(span(x - i, 0.2, 0.8));
};
const TOOLS: [Tool, string, string][] = [
  ["look", "Look", "Drag to look round"],
  ["throw", "Throw", "Flick a shard"],
  ["paint", "Paint", "Tap a shard"],
];

export default function Gallery({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    frame = useRef<HTMLDivElement>(null),
    meter = useRef<HTMLDivElement>(null),
    pct = useRef<HTMLSpanElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]),
    engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    openAt = useRef(-1),
    want = useRef(-1),
    menuBtn = useRef<HTMLButtonElement>(null);
  const [now, setNow] = useState(0),
    [sheet, setSheet] = useState(-1),
    [menu, setMenu] = useState(false),
    [sound, setSound] = useState(false),
    [tool, setTool] = useState<Tool>("look"),
    [lights, setLights] = useState(true),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [aim, setAim] = useState<Aim>("set"),
    [copied, setCopied] = useState(false),
    [toast, setToast] = useState("");
  const ct = useRef(0),
    tt = useRef(0),
    say = useCallback((m: string) => {
      setToast(m);
      clearTimeout(tt.current);
      tt.current = window.setTimeout(() => setToast(""), 4000);
    }, []);
  const close = useCallback(() => {
    // what had the focus is about to be hidden: hand it to the button that opened the panel
    const on = document.activeElement as HTMLElement | null;
    if (on?.closest("nav")) menuBtn.current?.focus({ preventScroll: true });
    else if (openAt.current >= 0)
      on?.closest("section")?.querySelector<HTMLElement>("[aria-expanded]")?.focus({ preventScroll: true });
    openAt.current = -1;
    setSheet(-1);
    setMenu(false);
  }, []);
  const go = useCallback(
    (i: number) => {
      close();
      tl.current?.goTo(i / LAST);
      want.current = i;
    },
    [close],
  );

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false,
      cur = 0,
      at = 0,
      typed = "";
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 6 }),
      sd = createSound("v15-sound", 0.45);
    tl.current = line;
    snd.current = sd;
    const stop = startLoop((dt) => {
      const p = line.update(dt);
      at = line.target;
      const st = reduced ? Math.round(p * LAST) : toStep(p),
        n = Math.round(st);
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = st - i,
          k = smooth(span(Math.abs(d), 0.1, 0.4));
        el.style.setProperty("--k", String(k * (d < 0 ? 1 : -1)));
        el.style.visibility = k > 0.98 ? "hidden" : "visible";
        el.style.pointerEvents = k < 0.4 ? "auto" : "none";
      });
      if (n !== cur) {
        cur = n;
        setNow(n);
      }
      if (want.current >= 0 && Math.abs(st - want.current) < 0.2) {
        cards.current[want.current]?.focus({ preventScroll: true });
        want.current = -1;
      } // once the plate can be seen
      if (openAt.current >= 0 && Math.abs(line.target * LAST - openAt.current) > 0.16) close();
      engine.current?.frame(st, dt);
    });
    // a new window size changes the height of the page: stay with the same picture. Folding browser bars do not count.
    let wide = innerWidth,
      tall = innerHeight;
    const resize = () => {
      const bars = innerWidth === wide && Math.abs(innerHeight - tall) < 120 && isTouch();
      if (!bars) line.goTo(at, "instant");
      wide = innerWidth;
      tall = innerHeight;
    };
    addEventListener("resize", resize);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(clamp(Math.round(line.target * LAST) + (e.key === "ArrowRight" ? 1 : -1), 0, LAST));
      }
      typed = (typed + e.key.toLowerCase()).slice(-2);
      if (typed === "hi" && cur === 0) engine.current?.hi();
    };
    addEventListener("keydown", key);
    const quiet = () => {
      removeEventListener("keydown", key);
      removeEventListener("resize", resize);
    };
    void (async () => {
      try {
        const { createEngine } = await import("./engine");
        if (dead || !root.current || !canvas.current) return;
        const font = getComputedStyle(root.current).getPropertyValue("--big");
        await Promise.all(
          [800, 900].map((w) => document.fonts.load(`${w} 40px ${font}`, "UDAY50").catch(() => null)),
        );
        if (dead) return;
        const made = createEngine(canvas.current, {
          font,
          reduced,
          sound: sd,
          say,
          free: () => {
            const b = frame.current!.getBoundingClientRect();
            return { x: b.left, y: b.top, w: b.width, h: b.height };
          },
          onMeter: (v, state) => {
            meter.current?.style.setProperty("--m", String(v / 100));
            if (pct.current) pct.current.textContent = `${v}%`;
            setAim(state);
          },
        });
        await made.ready;
        if (dead) return made.dispose();
        made.frame(reduced ? Math.round(line.progress * LAST) : toStep(line.progress), 0);
        engine.current = made;
        setReady(true);
      } catch (e) {
        console.warn("3D scene unavailable", e);
        if (dead) return;
        stop(); // the plates become an ordinary page
        quiet();
        setFlat(true);
      }
    })();
    return () => {
      dead = true;
      stop();
      quiet();
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
      clearTimeout(tt.current);
      clearTimeout(ct.current);
    };
  }, [say, go, close]);

  const copy = (
    <button
      type="button"
      onClick={async () => {
        if (await copyText(PERSON.email)) {
          setCopied(true);
          clearTimeout(ct.current);
          ct.current = window.setTimeout(() => setCopied(false), 1800);
        } else say(`Could not copy. The address is ${PERSON.email}`);
      }}
    >
      {copied ? "Copied" : "Copy email"}
    </button>
  );
  return (
    <div
      ref={root}
      data-variant="15"
      className={`${s.root} ${fonts}`}
      data-flat={flat || undefined}
      data-dark={!lights || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} data-ready={ready || undefined} aria-hidden="true" />
        <div ref={frame} className={s.frame} aria-hidden="true">
          {!ready && !flat && <span>{PERSON.first}</span>}
        </div>
        <main>
          {plates(copy).map((p, i) => (
            <section
              key={STOPS[i]}
              ref={(el) => {
                cards.current[i] = el;
              }}
              tabIndex={-1}
              aria-label={STOPS[i]}
              className={s.plate}
              data-sheet={sheet === i || undefined}
              data-flip={i === LAST - 1 || undefined}
              data-all={i === LAST || undefined}
              data-peek={i === 1 || i === LAST - 1 || undefined}
              style={
                {
                  "--tint": TINT[i],
                  visibility: i ? "hidden" : "visible",
                } as React.CSSProperties
              }
            >
              <div className={s.body}>
                {p.head}
                <div className={s.full}>{p.full}</div>
              </div>
              <button
                type="button"
                className={s.more}
                aria-expanded={sheet === i}
                onClick={() => {
                  if (sheet === i) close();
                  else {
                    setMenu(false);
                    openAt.current = (tl.current?.target ?? 0) * LAST;
                    setSheet(i);
                  }
                }}
              >
                {sheet === i ? (
                  "Close"
                ) : i === LAST - 1 ? (
                  <>
                    <span className={s.phone}>Read more</span>
                    <span className={s.desk}>What I do with them</span>
                  </>
                ) : (
                  "Read more"
                )}
              </button>
            </section>
          ))}
        </main>
        <header className={s.top}>
          <button type="button" className={s.name} onClick={() => (flat ? scrollTo({ top: 0 }) : go(0))}>
            {PERSON.shortName}
          </button>
          <button
            type="button"
            className={s.sound}
            aria-pressed={sound}
            onClick={() => {
              snd.current?.setOn(!sound);
              if (!sound) snd.current?.tone(660, { dur: 0.4 });
              setSound(!sound);
            }}
          >
            {sound ? "Sound on" : "Sound off"}
          </button>
          <button
            ref={menuBtn}
            type="button"
            className={s.menuBtn}
            aria-expanded={menu}
            onClick={() => {
              const m = !menu;
              close();
              if (m) {
                openAt.current = (tl.current?.target ?? 0) * LAST;
                setMenu(true);
              }
            }}
          >
            {menu ? "Close" : "Rooms"}
          </button>
        </header>
        <nav className={s.plan} data-open={menu || undefined} aria-label="Gallery plan">
          <svg viewBox="0 0 1100 40" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={STOPS.map((_, i) => `${i * 100},${i % 2 ? 34 : 6}`).join(" ")} />
          </svg>
          <ol>
            {STOPS.map((n, i) => (
              <li key={n} style={{ "--tint": TINT[i] } as React.CSSProperties}>
                <button type="button" aria-current={now === i ? "step" : undefined} onClick={() => go(i)}>
                  <i aria-hidden="true" />
                  <span>{n}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className={s.tools} role="group" aria-label="Play with the shards">
          {TOOLS.map(([t, n, hint]) => (
            <button
              key={t}
              type="button"
              disabled={!ready}
              title={hint}
              aria-pressed={tool === t}
              onClick={(e) => {
                engine.current?.tool(t);
                if (tool !== t) say(hint);
                setTool(t);
                if (e.detail === 0) engine.current?.poke();
              }}
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            className={s.lights}
            disabled={!ready}
            aria-pressed={!lights}
            aria-label="Lights off"
            onClick={() => {
              engine.current?.light(!lights);
              setLights(!lights);
            }}
          >
            <i aria-hidden="true" />
            <span>Lights</span>
          </button>
          <div ref={meter} className={s.meter}>
            {aim === "away" ? (
              <button type="button" onClick={() => engine.current?.align()}>
                Line it up
              </button>
            ) : (
              <span>{aim === "walk" ? "Walking" : "Aligned"}</span>
            )}
            <span ref={pct} aria-hidden="true">
              0%
            </span>
            <i aria-hidden="true" />
          </div>
        </div>
        <p className={s.cue} data-show={(now === 0 && sheet < 0 && !menu) || undefined}>
          <span className={s.desk}>Scroll to walk to the next picture. Drag to look round.</span>
          <span className={s.phone}>Scroll to walk on.</span>
          <span className={s.phone}>Drag to look round.</span>
        </p>
        <p className={s.toast} role="status" data-show={toast || undefined}>
          {toast}
        </p>
      </div>
    </div>
  );
}
