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
  type Role,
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
import type { Engine, Rect } from "./engine";
import s from "./groovebox.module.css";

const STOPS = [
  "Start",
  "About",
  "Delivo",
  "Tradyon",
  "Akin",
  ...PROJECTS.map((p) => p.short),
  "What I do",
  "Skills",
  "Contact",
];
const N = STOPS.length - 1;
const LAYER = ["", "Kick in", "Hat in", "Bass in", "Chords in", "Lead in"];

const Nums = ({ list }: { list: Metric[] }) => (
  <ul className={s.nums}>
    {list.map((m) => (
      <li key={m.label}>
        <b>{m.value}</b> <span>{m.label}</span>
      </li>
    ))}
  </ul>
);
const Tags = ({ list }: { list: string[] }) => (
  <ul className={s.tags} aria-label="Built with">
    {list.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);

export default function Groovebox({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]);
  const eng = useRef<Engine | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null);
  const [now, setNow] = useState(0),
    [sound, setSound] = useState(false),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState(-1),
    [toast, setToast] = useState(""),
    [cut, setCut] = useState(0.8),
    [tempo, setTempo] = useState(104),
    [copied, setCopied] = useState(false),
    /** the kick pattern, kept in step with the 3D panel by the engine */ [row, setRow] = useState<boolean[]>(
      () => Array.from({ length: 16 }, (_, i) => [0, 4, 8, 12, 14].includes(i)),
    );
  const toastT = useRef(0),
    copiedT = useRef(0),
    sheetFrom = useRef(0),
    sheetRef = useRef(-1),
    menuBtn = useRef<HTMLButtonElement>(null);
  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToast(""), 2000);
  }, []);
  const openSheet = useCallback((i: number) => {
    sheetRef.current = i;
    sheetFrom.current = tl.current?.target ?? 0;
    setSheet(i);
    if (i < 0)
      cards.current.forEach((c) => {
        const b = c?.querySelector("[data-body]");
        if (b) b.scrollTop = 0;
      });
  }, []);
  const go = useCallback(
    (i: number, focus = true) => {
      tl.current?.goTo(i / N);
      setMenu(false);
      openSheet(-1);
      if (!focus) return;
      // on phones the list folds away, so the focus goes back to the button that opened it
      if (menuBtn.current?.offsetParent) menuBtn.current.focus({ preventScroll: true });
      else cards.current[i]?.focus({ preventScroll: true });
    },
    [openSheet],
  );
  const copy = useCallback(async () => {
    if (await copyText(PERSON.email)) {
      setCopied(true);
      say("Email copied");
      clearTimeout(copiedT.current);
      copiedT.current = window.setTimeout(() => setCopied(false), 1800);
    } else say("Copying is blocked here: select the address");
  }, [say]);
  const toggle = useCallback(() => {
    const S = snd.current;
    if (!S) return;
    S.setOn(!S.on);
    setSound(S.on);
  }, []);

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false,
      cur = 0;
    const line = createScrollTimeline({ lambda: 6 }),
      S = createSound("v20-sound", 0.5),
      reduced = prefersReducedMotion();
    tl.current = line;
    snd.current = S;
    /* the same tests as in the style sheet */
    const sideways = () => innerHeight <= 500 && innerWidth / innerHeight >= 1.25;
    const portrait = () => (innerWidth < 700 && !sideways()) || innerWidth / innerHeight < 0.85;
    /* cards slide in and out of the side of the screen like cartridges; on phones they come up from the bottom */
    const shown: number[] = [];
    const place = (step: number) => {
      const tall = portrait(),
        at = reduced ? Math.round(step) : step;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = at - i,
          k = smooth(span(Math.abs(d), 0.27, 0.5)),
          key = k * (d < 0 ? -1 : 1) + (tall ? 10 : 0);
        if (shown[i] === key) return;
        shown[i] = key;
        el.style.transform = !k
          ? "none"
          : tall
            ? `translate3d(0,${k * 118}%,0) rotate(${k * (i % 2 ? 5 : -5)}deg)`
            : i
              ? `translate3d(${(i % 2 ? 1 : -1) * k * 118}%,0,0) rotate(${k * (i % 2 ? 7 : -7)}deg)`
              : `translate3d(0,${-k * 160}%,0)`;
        el.style.visibility = k > 0.99 ? "hidden" : "visible";
        el.toggleAttribute("data-on", k < 0.4);
      });
      const n = Math.round(step);
      if (n !== cur) {
        cur = n;
        setNow(n);
        setMenu(false);
      }
      if (sheetRef.current >= 0 && Math.abs(line.target - sheetFrom.current) * N > 0.24) {
        const c = cards.current[sheetRef.current];
        if (c?.contains(document.activeElement))
          c.querySelector<HTMLElement>("[data-more]")?.focus({ preventScroll: true });
        openSheet(-1);
      }
    };
    /* where the machine may stand: beside the card, or above it on phones */
    const region = (i: number): Rect => {
      const w = innerWidth,
        c = cards.current[i],
        open = sheetRef.current === i; // an open sheet is bigger than the card, so it does not count
      if (portrait()) {
        // the cards hang from the small screen height, which stays the same while Safari folds its toolbar
        const h = (cards.current[0]?.offsetTop ?? innerHeight - 10) + 10,
          card = c && !open ? c.offsetHeight : 260;
        return { x: 8, y: 58, w: w - 16, h: Math.max(150, h - card - (i ? 60 : 46) - 66) };
      }
      const h = innerHeight;
      if (!i) {
        const flat = sideways(),
          t = h * (flat ? 0.49 : 0.3);
        return { x: 24, y: t, w: w - 48, h: h - t - (flat ? 12 : 78) };
      }
      const cw = (c && !open ? c.offsetWidth : 440) + 70;
      return { x: i % 2 ? 20 : cw, y: 74, w: w - cw - 20, h: h - 156 };
    };
    const stop = startLoop((dt, t) => {
      const p = line.update(dt) * N;
      place(p);
      eng.current?.frame(p, dt, t);
    });
    void (async () => {
      try {
        const { createEngine } = await import("./engine");
        if (dead || !root.current || !canvas.current) return;
        const cs = getComputedStyle(root.current),
          f: [string, string] = [cs.getPropertyValue("--dot"), cs.getPropertyValue("--text")];
        await Promise.all([
          document.fonts.load(`16px ${f[0]}`),
          ...[700, 800, 900].map((w) => document.fonts.load(`${w} 40px ${f[1]}`)),
        ]).catch(() => null);
        if (dead) return;
        const e = createEngine(canvas.current, {
          fonts: f,
          reduced,
          sound: S,
          region,
          say,
          copy: () => void copy(),
          toggleSound: toggle,
          onKicks: setRow,
          onCut: setCut,
          onTempo: setTempo,
        });
        await e.ready;
        if (dead) return e.dispose();
        eng.current = e;
        setReady(true);
      } catch (err) {
        console.warn("3D scene unavailable", err);
        setFlat(true);
      }
    })();
    let aimed = 0,
      aimT = 0;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (sheetRef.current >= 0) {
          cards.current[sheetRef.current]
            ?.querySelector<HTMLElement>("[data-more]")
            ?.focus({ preventScroll: true });
          openSheet(-1);
        }
        setMenu((m) => {
          if (m) menuBtn.current?.focus({ preventScroll: true });
          return false;
        });
      }
      const t = e.target as HTMLElement;
      if (t.closest?.("input") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key >= "1" && e.key <= "4" && !e.repeat) eng.current?.pad(+e.key - 1);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        // while the page still travels to the last goal, count on from there, so quick presses add up
        const from = performance.now() < aimT ? aimed : Math.round(line.target * N);
        aimed = clamp(from + (e.key === "ArrowRight" ? 1 : -1), 0, N);
        aimT = performance.now() + 1200;
        go(aimed);
      }
      if (e.key === "Tab" && !e.shiftKey && document.activeElement === document.body)
        cards.current[cur]?.focus({ preventScroll: true });
    };
    addEventListener("keydown", key);
    /* a new window size keeps the visitor at the same stop; only a phone toolbar folding away is left alone */
    let ww = innerWidth,
      wh = innerHeight;
    const keep = () => {
      const bar = isTouch() && innerWidth === ww && Math.abs(innerHeight - wh) < 120;
      if (bar || (innerWidth === ww && innerHeight === wh)) return;
      ww = innerWidth;
      wh = innerHeight;
      line.goTo(line.target, "instant");
    };
    addEventListener("resize", keep);
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      removeEventListener("resize", keep);
      eng.current?.dispose();
      eng.current = null;
      S.dispose();
      clearTimeout(toastT.current);
      clearTimeout(copiedT.current);
    };
  }, [go, say, copy, openSheet, toggle]);

  const btn = (label: string, f: (e: Engine) => void, cls = s.btn) => (
    <button type="button" className={cls} disabled={!ready} onClick={() => eng.current && f(eng.current)}>
      {label}
    </button>
  );
  const more = (i: number) => (
    <button
      type="button"
      data-more=""
      className={`${s.btn} ${s.more}`}
      aria-expanded={sheet === i}
      onClick={() => openSheet(sheet === i ? -1 : i)}
    >
      {sheet === i ? "Close" : "Read more"}
    </button>
  );
  const job = (r: Role, i: number, play: ReactNode) => ({
    head: (
      <>
        <div className={s.title}>
          <h2>{r.company}</h2>
          <p className={s.kick}>
            {r.start} – {r.end}
          </p>
        </div>
        <p className={s.sub}>
          {r.title} · {r.place} · {r.mode}
        </p>
        <Nums list={r.metrics} />
        <p className={`${s.lead} ${s.extra}`}>{r.line}</p>
      </>
    ),
    full: (
      <>
        <ul className={s.pts}>
          {r.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <div className={s.extra}>
          <Tags list={r.stack} />
        </div>
      </>
    ),
    play,
  });
  const list: { head: ReactNode; full?: ReactNode; play: ReactNode }[] = [
    {
      head: (
        <>
          <h1>{PERSON.name}</h1>
          <div>
            <p className={s.lead}>{PERSON.headline}</p>
            <p className={s.sum}>{PERSON.summary}</p>
          </div>
        </>
      ),
      play: (
        <>
          <button type="button" className={s.btn} onClick={toggle}>
            {sound ? "Stop the music" : "Play with sound"}
          </button>
          <button type="button" className={`${s.btn} ${s.ghost}`} onClick={() => go(1)}>
            Start the tour
          </button>
        </>
      ),
    },
    {
      head: (
        <>
          <div className={s.title}>
            <h2>About</h2>
            <p className={s.kick}>{PERSON.location}</p>
          </div>
          <p className={s.lead}>{ABOUT[0]}</p>
        </>
      ),
      full: (
        <>
          <div className={s.extra}>
            {ABOUT.slice(1).map((a) => (
              <p key={a}>{a}</p>
            ))}
          </div>
          <h3>Education</h3>
          <p>
            {EDUCATION.degree}
            <br />
            {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </p>
        </>
      ),
      play: btn("Thump the speaker", (e) => e.thump()),
    },
    job(
      role("delivo"),
      2,
      <>
        <div className={s.strip} role="group" aria-label="Kick pattern, 16 steps">
          {row.map((on, i) => (
            <button
              type="button"
              key={i}
              disabled={!ready}
              aria-pressed={on}
              aria-label={`Kick step ${i + 1}`}
              onClick={() => eng.current?.kickStep(i)}
            />
          ))}
        </div>
        {btn("New pattern", (e) => e.shuffle())}
      </>,
    ),
    job(
      role("tradyon"),
      3,
      <label className={s.range}>
        <span>Filter</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={cut}
          disabled={!ready}
          onChange={(e) => eng.current?.setCut(+e.target.value)}
        />
      </label>,
    ),
    job(
      role("akin"),
      4,
      <div className={s.pads} role="group" aria-label="Pads">
        {role("akin").cities!.map((c, i) => (
          <button type="button" key={c} disabled={!ready} onClick={() => eng.current?.pad(i)}>
            <b>{i + 1}</b>
            {c}
          </button>
        ))}
      </div>,
    ),
    ...PROJECTS.map((p, i) => ({
      head: (
        <>
          <p className={s.kick}>
            {p.client}
            {p.year ? ` · ${p.year}` : ""}
          </p>
          <h2 className={s.long}>{p.title}</h2>
          <p className={s.sub}>{p.role}</p>
          <Nums list={[p.metric]} />
          <p className={s.lead}>{p.tagline}</p>
          <p className={s.extra}>{p.summary}</p>
        </>
      ),
      full: (
        <>
          <ul className={s.pts}>
            {p.points.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <div className={s.extra}>
            <Tags list={p.stack} />
          </div>
        </>
      ),
      play: btn("Pop the cartridge", (e) => e.cart(i)),
    })),
    {
      head: (
        <>
          <h2>What I do</h2>
          <ul className={s.caps}>
            {CAPABILITIES.map((c) => (
              <li key={c.id}>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </li>
            ))}
          </ul>
        </>
      ),
      play: btn("Drop the mix", (e) => e.drop()),
    },
    {
      head: (
        <>
          <h2>Skills</h2>
          <ul className={s.skills}>
            {SKILLS.map((g) => (
              <li key={g.id} data-g={g.id}>
                <h3>{g.title}</h3>
                <p>{g.items.join(", ")}</p>
              </li>
            ))}
          </ul>
        </>
      ),
      play: btn("Patch a cable", (e) => e.patch()),
    },
    {
      head: (
        <>
          <h2>Contact</h2>
          <p className={s.lead}>{PERSON.availability}</p>
          <p>
            <a className={s.mail} href={PERSON.emailHref}>
              {PERSON.email}
            </a>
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
      play: (
        <button
          type="button"
          className={`${s.btn} ${s.rec}`}
          onClick={() => {
            eng.current?.record();
            void copy();
          }}
        >
          {copied ? "Copied" : "Copy email"}
        </button>
      ),
    },
  ];

  const tempoKeys = (
    <span className={s.tempo}>
      <button
        type="button"
        aria-label="Slower"
        disabled={!ready}
        onClick={() => eng.current?.setTempo(tempo - 8)}
      >
        –
      </button>
      <b>{tempo} bpm</b>
      <button
        type="button"
        aria-label="Faster"
        disabled={!ready}
        onClick={() => eng.current?.setTempo(tempo + 8)}
      >
        +
      </button>
    </span>
  );

  return (
    <div
      ref={root}
      data-variant="20"
      className={`${s.root} ${fonts}`}
      data-flat={flat || undefined}
      data-ready={ready || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <main>
          {list.map((c, i) => (
            <section
              key={STOPS[i]}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={i ? s.card : s.hero}
              tabIndex={-1}
              aria-label={STOPS[i]}
              data-side={i % 2 ? "right" : "left"}
              data-full={c.full ? "" : undefined}
              data-sheet={sheet === i ? "" : undefined}
              style={{ visibility: i ? "hidden" : "visible" }}
            >
              <div className={s.body} data-body="">
                <div className={s.head}>{c.head}</div>
                {c.full && <div className={s.full}>{c.full}</div>}
              </div>
              <div className={s.play}>
                {c.play}
                {(c.full || i === N - 2 || i === N - 1) && more(i)}
              </div>
            </section>
          ))}
        </main>
        <header className={s.bar}>
          <button type="button" className={s.pill} aria-pressed={sound} onClick={toggle}>
            <i aria-hidden="true" />
            {sound ? "Sound on" : "Sound off"}
          </button>
          {tempoKeys}
        </header>
        <nav className={s.nav} aria-label="Stops" data-open={menu || undefined}>
          <button
            type="button"
            ref={menuBtn}
            className={s.menu}
            aria-expanded={menu}
            aria-label={`Stops, now at ${STOPS[now]}`}
            onClick={() => {
              openSheet(-1);
              setMenu(!menu);
            }}
          >
            {STOPS[now]}
            <span aria-hidden="true">{menu ? "×" : "☰"}</span>
          </button>
          <ol>
            {STOPS.map((n, i) => (
              <li key={n}>
                <button
                  type="button"
                  aria-current={now === i ? "step" : undefined}
                  data-past={i < now || undefined}
                  onClick={() => go(i)}
                >
                  <i aria-hidden="true" />
                  <span>{n}</span>
                </button>
              </li>
            ))}
            <li className={s.phoneTempo}>{tempoKeys}</li>
          </ol>
        </nav>
        <p className={s.toast} role="status" data-show={toast ? "" : undefined}>
          {toast || LAYER[now]}
        </p>
      </div>
    </div>
  );
}
