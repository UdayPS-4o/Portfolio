"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  PERSON,
  PROJECTS,
  SKILLS,
  role,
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
import type { Engine } from "./scene/engine";
import s from "./book.module.css";

const NAMES = [
    "Cover",
    "About",
    "Delivo",
    "Tradyon",
    "Akin",
    ...PROJECTS.map((p) => p.short),
    "Skills",
    "Contact",
  ],
  LAST = NAMES.length - 1,
  /** which side of the book each card stands on: -1 left, 1 right */
  SIDES = [-1, -1, 1, -1, 1, -1, 1, -1, 1, -1, 1, -1];
const PULL: [string, string][] = [
  ["Spring the letters", ""],
  ["Raise the sun", "Lower the sun"],
  ["Work the cranes", "Swing them back"],
  ["Redraw the bars", "Fold them back"],
  ["Raise the flags", "Lower the flags"],
  ["Send it down the chain", "Send it back"],
  ["Turn the key", "Lock the door"],
  ["Start the stopwatch", "Roll the cart back"],
  ["Start a wave", "Send it round again"],
  ["Tip the see-saws", "Tip them back"],
  ["Spin the wheel", ""],
  ["Open the envelope", "Close the envelope"],
];
const Nums = ({ m }: { m: Metric[] }) => (
  <dl className={s.nums} data-count={m.length}>
    {m.map((x) => (
      <div key={x.label}>
        <dt>{x.label}</dt>
        <dd>{x.value}</dd>
      </div>
    ))}
  </dl>
);
const Tags = ({ t }: { t: readonly string[] }) => (
  <ul className={s.tags}>
    {t.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

export default function Book({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    ribbon = useRef<HTMLButtonElement>(null);
  const [now, setNow] = useState(0),
    [flat, setFlat] = useState(false),
    [ready, setReady] = useState(false),
    [menu, setMenu] = useState(false),
    [open, setOpen] = useState(-1),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [sector, setSector] = useState(0),
    [pulled, setPulled] = useState<boolean[]>([]),
    [flew, setFlew] = useState(false);
  const openRef = useRef(-1),
    menuRef = useRef(false),
    openAt = useRef(0),
    nowRef = useRef(0),
    copyTimer = useRef(0),
    goal = useRef({ page: 0, at: -1e4 });
  const refocus = (i: number) =>
    cards.current[i]?.querySelector<HTMLElement>("[data-more]")?.focus({ preventScroll: true });
  const showSheet = useCallback((i: number) => {
    const was = openRef.current;
    openRef.current = i;
    openAt.current = (tl.current?.target ?? 0) * LAST;
    setOpen(i);
    if (i < 0 && was >= 0) {
      const c = cards.current[was];
      c?.querySelector("[data-body]")?.scrollTo(0, 0);
      if (c?.contains(document.activeElement)) refocus(was);
    }
  }, []);
  const showMenu = useCallback((v: boolean) => {
    menuRef.current = v;
    openAt.current = (tl.current?.target ?? 0) * LAST;
    setMenu(v);
  }, []);
  const go = useCallback((i: number) => {
    const page = clamp(i, 0, LAST);
    goal.current = { page, at: performance.now() };
    tl.current?.goTo(page / LAST);
  }, []);
  /** One page on or back. While a turn is still running it counts from where that turn ends, so quick presses add up. */
  const turn = useCallback(
    (by: number) => {
      const running = performance.now() - goal.current.at < 900;
      go((running ? goal.current.page : Math.round((tl.current?.target ?? 0) * LAST)) + by);
    },
    [go],
  );

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 6 }),
      sd = createSound("v11-sound", 0.5);
    tl.current = line;
    snd.current = sd;
    let place = line.target;
    const stop = startLoop((dt, t) => {
      const st = line.update(dt) * LAST;
      place = line.target;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = (reduced ? Math.round(st) : st) - i,
          k = smooth(span(Math.abs(d), 0.2, 0.42));
        el.style.setProperty("--fold", `${(d < 0 ? 1 : -1) * k * 96}deg`); // the style sheet decides around which edge
        el.style.opacity = k > 0.985 ? "0" : "1";
        el.style.pointerEvents = k < 0.3 ? "auto" : "none";
        el.toggleAttribute("data-on", k < 0.5);
      });
      const n = Math.round(st);
      if (n !== nowRef.current) {
        nowRef.current = n;
        setNow(n);
      }
      if ((openRef.current >= 0 || menuRef.current) && Math.abs(line.target * LAST - openAt.current) > 0.17) {
        if (openRef.current >= 0) showSheet(-1);
        if (menuRef.current) {
          if (document.activeElement?.closest("nav ol")) ribbon.current?.focus({ preventScroll: true });
          showMenu(false);
        }
      }
      engine.current?.frame(st, dt, t);
    });
    void (async () => {
      try {
        const { createEngine } = await import("./scene/engine");
        await document.fonts.ready;
        if (dead || !root.current || !canvas.current) return;
        const font = getComputedStyle(root.current).getPropertyValue("--londrina");
        await Promise.all([900, 400].map((w) => document.fonts.load(`${w} 40px ${font}`).catch(() => null)));
        if (dead || !canvas.current) return;
        const e = await createEngine(canvas.current, {
          font,
          reduced,
          sides: SIDES,
          sound: sd,
          onSector: setSector,
          onRibbon: () => {
            showMenu(!menuRef.current);
          },
          closeMenu: () => {
            const was = menuRef.current;
            if (was) showMenu(false);
            return was;
          },
          onPulled: (i, v) =>
            setPulled((p) => {
              const q = [...p];
              q[i] = v;
              return q;
            }),
          scrub: (x) => {
            const max = document.documentElement.scrollHeight - innerHeight;
            scrollTo({ top: clamp(x / LAST) * max, behavior: "instant" as ScrollBehavior });
          },
          settle: go,
          cursor: (c) => {
            if (canvas.current) canvas.current.style.cursor = c;
          },
        });
        if (dead) return e.dispose();
        engine.current = e;
        setReady(true);
      } catch (e) {
        console.warn("The 3D book could not open", e);
        if (!dead) {
          release();
          setFlat(true);
        }
      }
    })();
    /* A new window size changes the length of the page: stay on the same spread. A folding phone toolbar only
       changes the height a little and is left alone. */
    const slack = isTouch() ? 120 : 1;
    let w = innerWidth,
      h = innerHeight;
    const resize = () => {
      if (innerWidth === w && Math.abs(innerHeight - h) < slack) return;
      w = innerWidth;
      h = innerHeight;
      const max = document.documentElement.scrollHeight - h;
      scrollTo({ top: place * max, behavior: "instant" as ScrollBehavior });
    };
    const outside = (e: PointerEvent) => {
      if (menuRef.current && !(e.target as Element).closest("nav, canvas")) showMenu(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (openRef.current >= 0) showSheet(-1);
        if (menuRef.current) {
          showMenu(false);
          ribbon.current?.focus({ preventScroll: true });
        }
      }
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        if (!e.repeat) turn(e.key === "ArrowRight" ? 1 : -1);
      }
    };
    addEventListener("keydown", key);
    addEventListener("resize", resize);
    addEventListener("pointerdown", outside);
    function release() {
      stop();
      removeEventListener("keydown", key);
      removeEventListener("resize", resize);
      removeEventListener("pointerdown", outside);
    }
    return () => {
      dead = true;
      release();
      clearTimeout(copyTimer.current);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
    };
  }, [go, turn, showMenu, showSheet]);

  const more = (x: ReactNode) => <div className={s.more}>{x}</div>;
  const bodies: ReactNode[] = [
    <>
      <h1>{PERSON.name}</h1>
      <p className={s.role}>{PERSON.headline}</p>
      <p className={s.lead}>{PERSON.summary}</p>
      <p className={s.meta}>
        {PERSON.location}. {PERSON.availability}
      </p>
    </>,
    <>
      <h2>About</h2>
      <p className={s.meta}>{PERSON.location}</p>
      <p className={s.lead}>{ABOUT[0]}</p>
      {more(
        <>
          {ABOUT.slice(1).map((x) => (
            <p key={x}>{x}</p>
          ))}
          <h3>Education</h3>
          <p>
            {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.place}. {EDUCATION.years}
          </p>
        </>,
      )}
    </>,
    ...(["delivo", "tradyon", "akin"] as const).map((id) => {
      const r = role(id);
      return (
        <>
          <h2>{r.company}</h2>
          <p className={s.role}>{r.title}</p>
          <p className={s.meta}>
            <time dateTime={r.startISO}>{r.start}</time> to{" "}
            {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : r.end}. {r.place}, {r.mode.toLowerCase()}
          </p>
          <p className={s.lead}>{r.line}</p>
          <Nums m={r.metrics} />
          <div className={s.peek}>
            <Tags t={r.stack} />
          </div>
          {more(
            <>
              <ul>
                {r.points.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>,
          )}
        </>
      );
    }),
    ...PROJECTS.map((p) => (
      <>
        <h2>{p.title}</h2>
        <p className={s.role}>{p.client}</p>
        <p className={s.meta}>
          {p.role}
          {p.year ? `, ${p.year}` : ""}
        </p>
        <p className={s.lead}>{p.tagline}</p>
        <Nums m={[p.metric]} />
        <div className={s.peek}>
          <Tags t={p.stack} />
        </div>
        {more(
          <>
            <p>{p.summary}</p>
            <ul>
              {p.points.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </>,
        )}
      </>
    )),
    <>
      <h2>Skills</h2>
      <div className={s.sectors} role="group" aria-label="Turn the wheel to a skill group">
        {SKILLS.map((g, i) => (
          <button
            key={g.id}
            type="button"
            aria-pressed={sector === i}
            onClick={() => {
              if (engine.current) engine.current.sector(i);
              else setSector(i);
            }}
          >
            {g.title}
          </button>
        ))}
      </div>
      {SKILLS.map((g, i) => (
        <div key={g.id} className={s.group} data-now={sector === i ? "" : undefined}>
          <h3>{g.title}</h3>
          <Tags t={g.items} />
        </div>
      ))}
      {more(
        CAPABILITIES.map((c) => (
          <div key={c.id}>
            <h3>{c.title}</h3>
            <p>{c.body}</p>
          </div>
        )),
      )}
    </>,
    <>
      <h2>Contact</h2>
      <p className={s.lead}>{PERSON.availability}</p>
      <p className={s.mail}>
        <a href={PERSON.emailHref}>{PERSON.email}</a>
        <button
          type="button"
          onClick={async () => {
            if (await copyText(PERSON.email)) {
              setCopied(true);
              clearTimeout(copyTimer.current);
              copyTimer.current = window.setTimeout(() => setCopied(false), 1800);
            }
          }}
        >
          {copied ? "Copied" : "Copy email"}
        </button>
      </p>
      <ul className={s.links}>
        <li>
          <a href={PERSON.phoneHref}>{PERSON.phone}</a>
        </li>
        <li>
          <a href={PERSON.github} target="_blank" rel="noreferrer">
            {PERSON.githubLabel}
          </a>
        </li>
        <li>
          <a href={PERSON.resume} target="_blank" rel="noreferrer">
            Resume (PDF)
          </a>
        </li>
        <li>
          <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
            {PERSON.linkedinLabel}
          </a>
        </li>
      </ul>
    </>,
  ];
  return (
    <div
      ref={root}
      data-variant="11"
      className={`${s.root} ${fonts}`}
      data-flat={flat || undefined}
      data-ready={ready || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <main>
          {bodies.map((b, i) => (
            <section
              key={NAMES[i]}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={s.card}
              aria-label={NAMES[i]}
              data-i={i}
              data-side={SIDES[i] > 0 ? "right" : "left"}
              data-sheet={open === i ? "" : undefined}
              data-on={i ? undefined : ""}
              style={{ opacity: i ? 0 : 1 }}
              onFocusCapture={(e) => {
                if (!flat && !e.currentTarget.hasAttribute("data-on")) go(i);
              }}
            >
              <div className={s.body} data-body="">
                {b}
              </div>
              <div className={s.acts}>
                {!flat && (
                  <button
                    type="button"
                    className={s.pull}
                    disabled={!ready}
                    onClick={() => engine.current?.pull(i)}
                  >
                    {PULL[i][pulled[i] ? 1 : 0] || PULL[i][0]}
                  </button>
                )}
                {i > 0 && i < LAST && (
                  <button
                    type="button"
                    className={s.moreBtn}
                    data-more=""
                    aria-expanded={open === i}
                    onClick={() => showSheet(open === i ? -1 : i)}
                  >
                    {open === i ? "Close" : i === 10 ? "What I do" : "Read more"}
                  </button>
                )}
                {i === 0 && (
                  <button type="button" className={s.moreBtn} onClick={() => go(1)}>
                    Open the book
                  </button>
                )}
                {i === LAST && !flat && (
                  <button
                    type="button"
                    className={s.moreBtn}
                    disabled={!ready}
                    onClick={() => {
                      engine.current?.crane();
                      setFlew(true);
                    }}
                  >
                    {flew ? "Another crane" : "Unfold the last page"}
                  </button>
                )}
              </div>
            </section>
          ))}
        </main>
        <nav className={s.nav} aria-label="Pages" data-open={menu || undefined}>
          <button
            ref={ribbon}
            type="button"
            className={s.ribbon}
            aria-expanded={menu}
            onClick={() => showMenu(!menu)}
          >
            <span>Contents</span>
          </button>
          <ol>
            {NAMES.map((n, i) => (
              <li key={n}>
                <button
                  type="button"
                  aria-current={now === i ? "page" : undefined}
                  onClick={() => {
                    go(i);
                    ribbon.current?.focus({ preventScroll: true });
                    showMenu(false);
                  }}
                >
                  <b>{i || "·"}</b>
                  {n}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className={s.turn}>
          <button type="button" aria-label="Previous page" disabled={now === 0} onClick={() => turn(-1)}>
            ←
          </button>
          <span aria-live="polite">{NAMES[now]}</span>
          <button type="button" aria-label="Next page" disabled={now === LAST} onClick={() => turn(1)}>
            →
          </button>
        </div>
        <button
          type="button"
          className={s.sound}
          aria-pressed={sound}
          onClick={() => {
            const v = !sound;
            snd.current?.setOn(v);
            setSound(v);
            if (v) snd.current?.tone(660, { dur: 0.3, type: "triangle" });
          }}
        >
          {sound ? "Sound on" : "Sound off"}
        </button>
      </div>
    </div>
  );
}
