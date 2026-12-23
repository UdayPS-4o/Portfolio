"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  HEADLINE_METRICS,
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
  prefersReducedMotion,
  smooth,
  span,
  startLoop,
} from "../_shared/kit";
import type { Engine } from "./scene/engine";
import s from "./impossible.module.css";

const LAST = 11,
  HUES = [
    "#ee9a8a",
    "#a8d5c2",
    "#8fbce2",
    "#f4b8a0",
    "#e58a9a",
    "#b3a0cc",
    "#7fbfaa",
    "#e08394",
    "#a9cbe8",
    "#a8d5c2",
    "#f4b8a0",
    "#e58a9a",
  ];
const Nums = ({ m }: { m: Metric[] }) => (
  <dl className={s.nums}>
    {m.map((x) => (
      <div key={x.label}>
        <dt>{x.label}</dt>
        <dd>{x.value}</dd>
      </div>
    ))}
  </dl>
);
const List = ({ p }: { p: readonly string[] }) => (
  <ul className={s.points}>
    {p.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);
const Stack = ({ p }: { p: string[] }) => <p className={s.stack}>{p.join(", ")}</p>;
type Card = { nav: string; head: ReactNode; more: ReactNode; act: string; hint: string };

const roleCard = (id: "delivo" | "tradyon" | "akin", act: string, hint: string): Card => {
  const r = role(id);
  return {
    nav: r.company,
    act,
    hint,
    head: (
      <>
        <h2>{r.company}</h2>
        <p className={s.sub}>
          {r.title}, {r.place} ({r.mode.toLowerCase()})
        </p>
        <p className={s.dates}>
          {r.start} to {r.end}
        </p>
        <Nums m={r.metrics} />
      </>
    ),
    more: (
      <>
        <p>{r.line}</p>
        <List p={r.points} />
        <Stack p={r.stack} />
      </>
    ),
  };
};
const projectCard = (i: number, act: string, hint: string): Card => {
  const p = PROJECTS[i];
  return {
    nav: p.title,
    act,
    hint,
    head: (
      <>
        <h2>{p.title}</h2>
        <p className={s.sub}>
          {p.client}
          {p.year ? `, ${p.year}` : ""}. {p.role}
        </p>
        <Nums m={[p.metric]} />
        <p className={s.tag}>{p.tagline}</p>
      </>
    ),
    more: (
      <>
        <p>{p.summary}</p>
        <List p={p.points} />
        <Stack p={p.stack} />
      </>
    ),
  };
};

export default function Impossible({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]);
  const engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sound, setSound] = useState(false),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState(-1),
    [copied, setCopied] = useState(false),
    [toast, setToast] = useState(""),
    [rounds, setRounds] = useState(-1);
  const toastT = useRef(0),
    openAt = useRef(-1),
    menuBtn = useRef<HTMLButtonElement>(null),
    aimed = useRef(-1),
    nowRef = useRef(0);
  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToast(""), 2600);
  }, []);
  const go = useCallback((i: number, focus = true) => {
    const c = clamp(i, 0, LAST);
    setSheet(-1);
    setMenu(false);
    openAt.current = -1;
    tl.current?.goTo(c / LAST);
    aimed.current = c;
    const el = cards.current[c];
    if (el) el.style.visibility = "visible";
    if (focus) el?.focus({ preventScroll: true });
  }, []);
  const unfold = useCallback((i: number) => {
    openAt.current = i < 0 ? -1 : (tl.current?.target ?? 0) * LAST;
    setMenu(false);
    setSheet(i);
  }, []);

  useEffect(() => {
    let dead = false;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 6 }),
      sd = createSound("v19-sound", 0.5);
    tl.current = line;
    snd.current = sd;
    let cur = 0;
    if (!hasWebGL()) {
      setFlat(true);
      return () => sd.dispose();
    }
    const box = () => {
      const w = innerWidth,
        h = innerHeight;
      return w <= 860
        ? { left: 14, right: w - 14, top: 62, bottom: h * 0.47 }
        : { left: Math.min(w * 0.44, 640), right: w - 74, top: h * 0.07, bottom: h * 0.93 };
    };
    const layout = (step: number) => {
      const v = reduced ? Math.round(step) : step;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = v - i,
          k = smooth(span(Math.abs(d), 0.3, 0.45));
        el.style.opacity = String(1 - k);
        el.style.transform = `translate3d(${-k * 30}px, ${(d < 0 ? 1 : -1) * k * 46}px, 0)`;
        el.style.visibility = k > 0.99 && aimed.current !== i ? "hidden" : "visible";
        el.style.pointerEvents = k < 0.4 ? "auto" : "none";
      });
      const n = clamp(Math.round(step), 0, LAST);
      if (n !== cur) {
        cur = n;
        nowRef.current = n;
        setNow(n);
      }
      if (openAt.current >= 0 && Math.abs(line.target * LAST - openAt.current) > 0.2) {
        openAt.current = -1;
        setSheet(-1);
        setMenu(false);
      }
    };
    const stop = startLoop((dt, t) => {
      const step = line.update(dt) * LAST;
      layout(step);
      engine.current?.frame(step, dt, t);
    });
    void (async () => {
      try {
        const { createEngine } = await import("./scene/engine");
        if (dead || !root.current || !canvas.current) return;
        const font = getComputedStyle(root.current).getPropertyValue("--forum");
        await document.fonts.load(`40px ${font}`).catch(() => null);
        if (dead) return;
        const e = await createEngine(canvas.current, {
          font,
          reduced,
          sound: sd,
          box,
          say,
          onRound: setRounds,
        });
        if (dead) return e.dispose();
        await e.ready;
        if (dead) return e.dispose();
        e.frame(line.progress * LAST, 0, 0);
        engine.current = e;
        setReady(true);
      } catch (err) {
        console.warn("3D scene unavailable", err);
        if (!dead) setFlat(true);
      }
    })();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.activeElement?.closest("nav ol")) menuBtn.current?.focus({ preventScroll: true });
        setMenu(false);
        setSheet(-1);
        openAt.current = -1;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(Math.round(line.target * LAST) + (e.key === "ArrowRight" ? 1 : -1));
      }
    };
    addEventListener("keydown", key);
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
      clearTimeout(toastT.current);
    };
  }, [go, say]);

  const list: Card[] = [
    {
      nav: "Gate",
      act: "Turn the triangle",
      hint: "It only joins up from here.",
      head: (
        <>
          <h1>{PERSON.name}</h1>
          <p className={s.lead}>{PERSON.headline}</p>
          <p className={s.tag}>{PERSON.availability}</p>
        </>
      ),
      more: null,
    },
    {
      nav: "About",
      act: "Lift the tower",
      hint: "Or drag it.",
      head: (
        <>
          <h2>About</h2>
          <p className={s.lead2}>{PERSON.summary}</p>
          <Nums m={HEADLINE_METRICS.slice(0, 2)} />
        </>
      ),
      more: (
        <>
          {ABOUT.map((a) => (
            <p key={a}>{a}</p>
          ))}
          <h3>Education</h3>
          <p>
            {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </p>
        </>
      ),
    },
    roleCard("delivo", "Spin the water wheel", "The canal runs uphill to its own waterfall."),
    roleCard("tradyon", "Ring the bell", "Or pull it sideways."),
    roleCard("akin", "Open the doors", "In at one, out of the next."),
    projectCard(0, "Turn the gears", "The old room drives the new lift."),
    projectCard(1, "Turn the key", "The bridge is the key."),
    projectCard(2, "Swing the dial", "Drag the pointer around."),
    projectCard(3, "Send all fifty", "Fifty flights, one signal."),
    projectCard(4, "Slide the towers", "Move one and the other follows."),
    {
      nav: "Skills",
      act: "Turn the walls",
      hint: "Five walls, five groups.",
      head: (
        <>
          <h2>Skills</h2>
          <dl className={s.skills}>
            {SKILLS.map((g) => (
              <div key={g.id}>
                <dt>{g.title}</dt>
                <dd>{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </>
      ),
      more: (
        <>
          {CAPABILITIES.map((c) => (
            <div key={c.id}>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </div>
          ))}
        </>
      ),
    },
    {
      nav: "Contact",
      act: "Climb the endless stair",
      hint: rounds >= 0 && rounds < 4 ? `Times around: ${rounds}` : "Four times around, if you like.",
      head: (
        <>
          <h2>Contact</h2>
          <p className={s.lead2}>{PERSON.availability}</p>
          <p className={s.mail}>
            <a href={PERSON.emailHref}>{PERSON.email}</a>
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
          </p>
          <ul className={s.links}>
            <li>
              <a href={PERSON.phoneHref}>{PERSON.phone}</a>
            </li>
            <li>
              <a href={PERSON.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
            </li>
            <li>
              <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </li>
            <li>
              <a href={PERSON.resume} target="_blank" rel="noreferrer">
                Resume (PDF)
              </a>
            </li>
          </ul>
        </>
      ),
      more: null,
    },
  ];

  return (
    <div
      ref={root}
      data-variant="19"
      className={`${s.root} ${fonts}`}
      data-flat={flat || undefined}
      data-ready={ready || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
      <div className={s.stage}>
        <main>
          {list.map((c, i) => (
            <section
              key={c.nav}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={s.card}
              tabIndex={-1}
              aria-label={c.nav}
              data-hero={i === 0 ? "" : undefined}
              data-open={sheet === i ? "" : undefined}
              style={{ opacity: i && !flat ? 0 : 1, ["--hue" as string]: HUES[i] }}
              onFocusCapture={(e) => {
                if (e.target !== e.currentTarget && nowRef.current !== i && !flat) go(i, false);
              }}
            >
              <div className={s.scroll}>
                {c.head}
                {c.more && <div className={s.more}>{c.more}</div>}
              </div>
              {!flat && (
                <div className={s.acts}>
                  <button
                    type="button"
                    className={s.act}
                    disabled={!ready}
                    onClick={() => {
                      if (i === LAST) engine.current?.stroll();
                      else engine.current?.poke(i);
                    }}
                  >
                    {c.act}
                  </button>
                  {c.more && (
                    <button
                      type="button"
                      className={s.read}
                      aria-expanded={sheet === i}
                      onClick={() => unfold(sheet === i ? -1 : i)}
                    >
                      {sheet === i ? "Close" : "Read more"}
                    </button>
                  )}
                  <span className={s.hint}>
                    {i === 0 ? "Scroll to turn the world, or drag it sideways." : c.hint}
                  </span>
                </div>
              )}
            </section>
          ))}
        </main>
        <nav className={s.nav} aria-label="Floors" data-open={menu || undefined}>
          <button
            ref={menuBtn}
            type="button"
            className={s.menu}
            aria-expanded={menu}
            aria-label={`Floors, now at ${list[now].nav}`}
            onClick={() => {
              setSheet(-1);
              openAt.current = menu ? -1 : (tl.current?.target ?? 0) * LAST;
              setMenu(!menu);
            }}
          >
            <i aria-hidden="true" />
            {list[now].nav}
          </button>
          <ol>
            {list.map((c, i) => (
              <li key={c.nav}>
                <button
                  type="button"
                  aria-current={now === i ? "step" : undefined}
                  style={{ ["--hue" as string]: HUES[i] }}
                  onClick={() => go(i)}
                >
                  <span>{c.nav}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <button
          type="button"
          className={s.sound}
          aria-pressed={sound}
          onClick={() => {
            const v = !sound;
            snd.current?.setOn(v);
            setSound(v);
            if (v) snd.current?.tone(659, { dur: 0.6, gain: 0.2 });
          }}
        >
          {sound ? "Sound on" : "Sound off"}
        </button>
        <p className={s.toast} role="status" data-show={toast ? "" : undefined}>
          {toast}
        </p>
      </div>
    </div>
  );
}
