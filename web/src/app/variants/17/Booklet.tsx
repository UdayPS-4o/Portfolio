"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  HEADLINE_METRICS,
  PERSON,
  SKILLS,
  project,
  role,
  type Metric,
  type ProjectId,
  type Role,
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
import type { Engine } from "./engine";
import type { Col } from "./models";
import s from "./booklet.module.css";

const COLS: { c: Col; name: string }[] = [
  { c: "r", name: "Red" },
  { c: "y", name: "Yellow" },
  { c: "b", name: "Blue" },
  { c: "g", name: "Green" },
  { c: "w", name: "White" },
];
const SHAPES: [number, number][] = [
  [1, 1],
  [2, 2],
  [2, 4],
  [4, 2],
];
const SKILL_C: Col[] = ["r", "y", "b", "g", "w"];
const PROJ: ProjectId[] = ["fieldops", "ehr", "ecommerce", "ticketing", "copytrading"];
const STOPS = [
  "Uday",
  "About",
  "Delivo",
  "Tradyon",
  "Akin",
  ...PROJ.map((p) => project(p).short),
  "Skills",
  "Free building",
  "Contact",
];
const PLAY = [
  "Rattle the bricks",
  "Wave back",
  "Lift the containers",
  "Point at the chart",
  "Open the doors",
  "Send the messages",
  "Open the lock",
  "Start the stopwatch",
  "Turn all 50 turnstiles",
  "Swing both cranes",
  "",
  "",
  "Open the mailbox",
];
const LAST = STOPS.length - 1;
/** One line about the next page, shown while its bricks are in the air. */
const NEXT: string[] = [
  PERSON.headline,
  PERSON.headline,
  role("delivo").line,
  role("tradyon").line,
  role("akin").line,
  ...PROJ.map((p) => project(p).tagline),
  SKILLS.map((g) => g.title).join(", "),
  "",
  PERSON.availability,
];
const RAIL_C: Col[] = ["r", "y", "b", "g"];

/** A numbers box drawn like the parts callout in a building booklet. */
function Parts({ items, tone = 0 }: { items: readonly Metric[]; tone?: number }) {
  return (
    <ul className={s.parts}>
      {items.map((m, i) => (
        <li key={m.label}>
          <i className={s.chip} data-c={SKILL_C[(i + tone) % 4]} aria-hidden="true" />
          <b>{m.value}</b>
          <span>{m.label}</span>
        </li>
      ))}
    </ul>
  );
}
const Stack = ({ items }: { items: string[] }) => (
  <ul className={s.stack} aria-label="Built with">
    {items.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);
const Points = ({ items }: { items: string[] }) => (
  <ul className={s.points}>
    {items.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);

type Page = { short: ReactNode; full?: ReactNode; extra?: ReactNode; more?: string };
const rolePage = (id: Role["id"], tone: number): Page => {
  const r = role(id);
  return {
    short: (
      <>
        <h2>{r.company}</h2>
        <p className={s.meta}>
          <b>{r.title}</b>
          <span>
            {r.start} – {r.end} · {r.place} · {r.mode}
          </span>
        </p>
        <Parts items={r.metrics} tone={tone} />
      </>
    ),
    full: (
      <>
        <p>{r.line}</p>
        <Points items={r.points} />
        <Stack items={r.stack} />
      </>
    ),
    more: "Full role",
  };
};
const projectPage = (id: ProjectId, tone: number): Page => {
  const p = project(id);
  return {
    short: (
      <>
        <h2>{p.title}</h2>
        <p className={s.meta}>
          <b>{p.client}</b>
          <span>
            {p.role}
            {p.year ? ` · ${p.year}` : ""}
          </span>
        </p>
        <Parts items={[p.metric]} tone={tone} />
      </>
    ),
    full: (
      <>
        <p>{p.summary}</p>
        <Points items={p.points} />
        <Stack items={p.stack} />
      </>
    ),
    extra: <p className={s.tag}>{p.tagline}</p>,
    more: "Full project",
  };
};

export default function Booklet({ font }: { font: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    eng = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    openAt = useRef(0),
    menuBtn = useRef<HTMLButtonElement>(null),
    T = useRef(0),
    sheetRef = useRef(-1),
    nowRef = useRef(0),
    focusAt = useRef(-1),
    next = useRef<HTMLDivElement>(null),
    shown = useRef({ to: -1, n: -1 });
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sheet, setSheet] = useState(-1),
    [menu, setMenu] = useState(false),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [toast, setToast] = useState(""),
    [ow, setOw] = useState<{ x: number; y: number; k: number } | null>(null);
  const [shape, setShape] = useState(2),
    [col, setCol] = useState<Col>("r"),
    [count, setCount] = useState(0);
  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(T.current);
    T.current = window.setTimeout(() => setToast(""), 2200);
  }, []);
  const closeSheet = useCallback((refocus = true) => {
    const i = sheetRef.current;
    if (i < 0) return;
    const c = cards.current[i];
    const sc = c?.querySelector("[data-scroll]");
    if (sc) sc.scrollTop = 0;
    setSheet(-1);
    if (refocus) c?.querySelector<HTMLElement>("[data-more]")?.focus({ preventScroll: true });
  }, []);
  const go = useCallback(
    (i: number, focus = true) => {
      setMenu(false);
      closeSheet(false);
      if (root.current?.hasAttribute("data-flat")) {
        // without 3D the cards are an ordinary page, one under the other
        cards.current[i]?.focus({ preventScroll: true });
        cards.current[i]?.scrollIntoView({ block: "start" });
        return;
      }
      tl.current?.goTo(i / LAST);
      focusAt.current = focus ? i : -1; // the card is still hidden: focus moves there on arrival
    },
    [closeSheet],
  );
  const openSheet = (i: number) => {
    openAt.current = window.scrollY;
    setSheet(i);
    requestAnimationFrame(() =>
      cards.current[i]?.querySelector<HTMLElement>("[data-scroll]")?.focus({ preventScroll: true }),
    );
    // wide cards already show the full text, so bring the newly opened part into view
    if (innerWidth / innerHeight > 0.95)
      setTimeout(() => {
        const sc = cards.current[i]?.querySelector<HTMLElement>("[data-scroll]"),
          ex = sc?.querySelector<HTMLElement>("[data-extra-text]");
        if (sc && ex)
          sc.scrollTo({
            top: sc.scrollTop + ex.getBoundingClientRect().top - sc.getBoundingClientRect().top,
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          });
      }, 60);
  };
  useEffect(() => {
    sheetRef.current = sheet;
  }, [sheet]);

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 6 }),
      sd = createSound("v17-sound", 0.5);
    tl.current = line;
    snd.current = sd;
    /** between two pages: what is being built, and how many bricks are in place */
    const fly = (st: number) => {
      const el = next.current,
        e = eng.current;
      if (!el) return;
      const a = Math.min(LAST - 1, Math.floor(st)),
        f = st - a,
        up = e ? smooth(span(f, 0.3, 0.42)) * (1 - smooth(span(f, 0.62, 0.72))) : 0;
      el.style.visibility = up < 0.02 ? "hidden" : "visible";
      if (up < 0.02 || !e) return;
      el.style.setProperty("--u", up.toFixed(3));
      const old = shown.current,
        [name, tallyEl, line] = el.querySelectorAll<HTMLElement>("[data-t]");
      if (old.to !== a + 1) {
        old.to = a + 1;
        old.n = -1;
        name.textContent = STOPS[a + 1];
        line.textContent = NEXT[a + 1];
      }
      if (old.n !== e.tally.done) {
        old.n = e.tally.done;
        tallyEl.textContent = `${e.tally.done} of ${e.tally.of} bricks`;
        el.style.setProperty("--p", (e.tally.done / e.tally.of).toFixed(3));
      }
    };
    const layout = (st: number) => {
      const near = Math.round(st);
      if (near !== nowRef.current) {
        nowRef.current = near;
        setNow(near);
      }
      if (focusAt.current === near && Math.abs(st - near) < 0.1) {
        focusAt.current = -1;
        const card = cards.current[near];
        if (card && !card.contains(document.activeElement)) {
          card.style.visibility = "visible";
          card.focus({ preventScroll: true });
        }
      }
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = (reduced ? near : st) - i,
          k = smooth(span(Math.abs(d), 0.24, 0.42));
        if (reduced) el.style.opacity = String(1 - k);
        el.style.visibility = k > 0.98 ? "hidden" : "visible";
        el.style.pointerEvents = k < 0.4 ? "auto" : "none";
        el.style.setProperty("--k", reduced ? "0" : k.toFixed(4));
        el.style.setProperty("--t", reduced ? "0" : (k * (d < 0 ? 1 : -1)).toFixed(4));
      });
      if (!reduced) fly(st);
      if (sheetRef.current >= 0 && Math.abs(window.scrollY - openAt.current) > 50) closeSheet(false);
    };
    layout(line.progress * LAST);
    let tall = document.documentElement.scrollHeight,
      at = line.target;
    const stop = startLoop((dt, t) => {
      // a new window size keeps the page you were on; a folding phone toolbar leaves the document as tall as it was
      if (tall !== document.documentElement.scrollHeight) {
        tall = document.documentElement.scrollHeight;
        line.goTo(at, "auto");
        line.progress = at;
        openAt.current = window.scrollY;
      } else at = line.target;
      const st = line.update(dt) * LAST;
      layout(st);
      eng.current?.frame(st, dt, t);
    });
    void (async () => {
      try {
        const [{ createEngine }] = await Promise.all([import("./engine"), document.fonts.ready]);
        if (dead || !root.current || !canvas.current) return;
        const f = getComputedStyle(root.current).getPropertyValue("--lex");
        await Promise.all([document.fonts.load(`600 40px ${f}`), document.fonts.load(`700 40px ${f}`)]).catch(
          () => null,
        );
        if (dead || !canvas.current) return;
        const made = await createEngine(canvas.current, {
          font: f,
          reduced,
          sound: sd,
          say,
          count: setCount,
          ow: (x, y) =>
            setOw({
              x: clamp(x, 70, innerWidth - 70),
              y: clamp(y, 120, innerHeight - 40),
              k: performance.now(),
            }),
          photo: (png) => {
            const a = document.createElement("a");
            a.href = URL.createObjectURL(png);
            a.download = "my-build.png";
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 4000);
            say("Picture saved.");
          },
          free: () => {
            const c = cards.current[nowRef.current],
              r = c?.getBoundingClientRect(),
              up = innerWidth / innerHeight < 0.95;
            return up
              ? {
                  left: 0,
                  bottom: clamp(
                    sheetRef.current >= 0 || !c ? innerHeight * 0.47 : c.offsetTop,
                    innerHeight * 0.38,
                    innerHeight * 0.62,
                  ),
                }
              : { left: r ? (c!.offsetLeft + c!.offsetWidth) / innerWidth : 0.4, bottom: innerHeight };
          },
        });
        if (dead) return made.dispose();
        eng.current = made;
        Object.assign(canvas.current, { bricks: made.test }); // read by the interaction tests
        setReady(true);
      } catch (e) {
        if (dead) return;
        console.warn("3D scene unavailable", e);
        stop();
        setFlat(true);
      }
    })();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeSheet();
        setMenu((m) => {
          if (m) menuBtn.current?.focus({ preventScroll: true });
          return false;
        });
      }
      if (root.current?.hasAttribute("data-flat")) return;
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement)?.closest?.("[data-place]")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(clamp(Math.round(line.target * LAST) + (e.key === "ArrowRight" ? 1 : -1), 0, LAST));
      }
    };
    addEventListener("keydown", key);
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      eng.current?.dispose();
      eng.current = null;
      sd.dispose();
      clearTimeout(T.current);
    };
  }, [say, go, closeSheet]);
  useEffect(() => {
    if (!ow) return;
    const t = setTimeout(() => setOw(null), 1500);
    return () => clearTimeout(t);
  }, [ow]);

  const choose = (i: number, c: Col) => {
    setShape(i);
    setCol(c);
    eng.current?.pick(...SHAPES[i], c);
  };
  const pages: Page[] = [
    {
      short: (
        <>
          <h1>{PERSON.name}</h1>
          <p className={s.lede}>{PERSON.headline}</p>
          <p>{PERSON.summary}</p>
          <p className={s.cue} data-3d="">
            Scroll to build. Drag to turn it.
          </p>
        </>
      ),
    },
    {
      short: (
        <>
          <h2>About</h2>
          <p>{ABOUT[0]}</p>
        </>
      ),
      full: (
        <>
          <p>{ABOUT[1]}</p>
          <p>{ABOUT[2]}</p>
        </>
      ),
      extra: (
        <>
          <h3>What I do</h3>
          <dl className={s.caps}>
            {CAPABILITIES.map((c) => (
              <div key={c.id}>
                <dt>{c.title}</dt>
                <dd>{c.body}</dd>
              </div>
            ))}
          </dl>
          <h3>In numbers</h3>
          <Parts items={HEADLINE_METRICS} />
          <h3>Education</h3>
          <p>
            {EDUCATION.degree}
            <br />
            {EDUCATION.school}, {EDUCATION.place}
            <br />
            {EDUCATION.years}
          </p>
        </>
      ),
      more: "More about me",
    },
    rolePage("delivo", 0),
    rolePage("tradyon", 1),
    rolePage("akin", 2),
    ...PROJ.map((p, i) => projectPage(p, i)),
    {
      short: (
        <>
          <h2>Skills</h2>
          <p data-3d="">One part for each skill. Press a part and it jumps.</p>
          <div className={s.bays} role="group" aria-label="Go to a group of skills">
            {SKILLS.map((g, i) => (
              <button key={g.id} type="button" data-c={SKILL_C[i]} onClick={() => eng.current?.bay(i)}>
                {g.title}
              </button>
            ))}
          </div>
        </>
      ),
      full: (
        <div className={s.groups}>
          {SKILLS.map((g, i) => (
            <div key={g.id}>
              <h3>
                <i className={s.chip} data-c={SKILL_C[i]} aria-hidden="true" />
                {g.title}
              </h3>
              <ul>
                {g.items.map((t, k) => (
                  <li key={t}>
                    <button type="button" data-c={SKILL_C[i]} onClick={() => eng.current?.poke(`s${i}_${k}`)}>
                      {t}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ),
      more: "Parts list",
    },
    {
      short: (
        <>
          <h2>Free building</h2>
          <p className={s.wide}>Pick a brick, then press the table to snap it down.</p>
          <div className={s.shapes} role="group" aria-label="Brick size">
            {SHAPES.map(([w, d], i) => (
              <button key={i} type="button" aria-pressed={shape === i} onClick={() => choose(i, col)}>
                <svg viewBox="0 0 44 44" aria-hidden="true">
                  <rect x={22 - w * 5} y={22 - d * 5} width={w * 10} height={d * 10} rx="1.5" data-c={col} />
                  {Array.from({ length: w * d }, (_, k) => (
                    <circle
                      key={k}
                      cx={22 - w * 5 + 5 + (k % w) * 10}
                      cy={22 - d * 5 + 5 + Math.floor(k / w) * 10}
                      r="3"
                    />
                  ))}
                </svg>
                <span className={s.sr}>
                  {w} by {d}
                </span>
              </button>
            ))}
          </div>
          <div className={s.swatches} role="group" aria-label="Brick colour">
            {COLS.map((c) => (
              <button
                key={c.c}
                type="button"
                data-c={c.c}
                aria-pressed={col === c.c}
                aria-label={c.name}
                onClick={() => choose(shape, c.c)}
              />
            ))}
          </div>
          <div className={s.row}>
            <button
              type="button"
              className={s.play}
              data-place=""
              disabled={!ready}
              title="Arrow keys move the brick"
              onClick={() => eng.current?.play(11)}
              onKeyDown={(e) => {
                const d = (
                  { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<
                    string,
                    number[]
                  >
                )[e.key];
                if (d) {
                  e.preventDefault();
                  eng.current?.nudge(d[0], d[1]);
                }
              }}
            >
              Place brick
            </button>
            <button
              type="button"
              className={s.ghost}
              disabled={!ready || !count}
              onClick={() => eng.current?.undo()}
            >
              Undo
            </button>
            <button
              type="button"
              className={s.ghost}
              disabled={!ready || !count}
              onClick={() => eng.current?.clear()}
            >
              Clear
            </button>
            <button
              type="button"
              className={s.ghost}
              disabled={!ready || !count}
              onClick={() => eng.current?.photo()}
            >
              Save picture
            </button>
          </div>
          <p className={s.small} aria-live="polite">
            {ready ? `${count} ${count === 1 ? "brick" : "bricks"} on the table.` : ""}
            <span className={s.keys}> With Place brick focused, the arrow keys move it.</span>
          </p>
        </>
      ),
    },
    {
      short: (
        <>
          <h2>Contact</h2>
          <p>{PERSON.availability}</p>
          <p className={s.mail}>
            <a href={PERSON.emailHref}>{PERSON.email}</a>
            <button
              type="button"
              className={s.ghost}
              onClick={async () => {
                if (await copyText(PERSON.email)) {
                  setCopied(true);
                  snd.current?.tone(900, { dur: 0.1, gain: 0.15 });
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
                Resume PDF
              </a>
            </li>
          </ul>
        </>
      ),
      full: <p className={s.loc}>{PERSON.location}</p>,
    },
  ];

  return (
    <div
      ref={root}
      data-variant="17"
      className={`${s.root} ${font}`}
      data-ready={ready || undefined}
      data-flat={flat || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} data-build={now === 11 || undefined} aria-hidden="true" />
        {!ready && !flat && (
          <p className={s.load} role="status">
            Sorting the bricks
          </p>
        )}
      </div>
      <div className={s.over}>
        <header className={s.head}>
          <a
            className={s.logo}
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              go(0);
            }}
          >
            <i className={s.chip} data-c="r" aria-hidden="true" />
            {PERSON.shortName}
          </a>
          <button
            type="button"
            className={s.top}
            aria-pressed={sound}
            onClick={() => {
              const v = !sound;
              snd.current?.setOn(v);
              setSound(v);
              if (v) snd.current?.tone(660, { dur: 0.2, gain: 0.2 });
            }}
          >
            Sound <span>{sound ? "on" : "off"}</span>
          </button>
          <button
            ref={menuBtn}
            type="button"
            className={s.top}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            Page {now + 1}
            <span> of {LAST + 1}</span>
          </button>
        </header>
        <nav className={s.menu} data-open={menu || undefined} aria-label="Pages">
          <ol>
            {STOPS.map((t, i) => (
              <li key={t}>
                <button type="button" aria-current={now === i ? "step" : undefined} onClick={() => go(i)}>
                  <b>{i + 1}</b>
                  {t}
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <nav className={s.rail} aria-label="Steps">
          <ol>
            {STOPS.map((t, i) => (
              <li key={t}>
                <button
                  type="button"
                  data-c={RAIL_C[i % 4]}
                  data-done={i <= now || undefined}
                  aria-label={t}
                  aria-current={now === i ? "step" : undefined}
                  onClick={() => go(i)}
                >
                  <span>{t}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div ref={next} className={s.next} aria-hidden="true">
          <p>
            <b data-t="" />
            <span data-t="" />
          </p>
          <i />
          <p data-t="" />
        </div>
        <main>
          {pages.map((p, i) => (
            <section
              key={STOPS[i]}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={s.card}
              data-i={i}
              data-open={sheet === i || undefined}
              tabIndex={-1}
              aria-label={STOPS[i]}
              style={i ? { visibility: "hidden" } : undefined}
              onFocusCapture={(e) => {
                if (e.target !== e.currentTarget && nowRef.current !== i && !flat) go(i, false);
              }}
            >
              <span className={s.num} aria-hidden="true">
                {i + 1}
              </span>
              <div className={s.scroll} data-scroll="" tabIndex={sheet === i ? 0 : undefined}>
                {p.short}
                {p.full && (
                  <div className={s.full} data-solo={!p.more || undefined}>
                    {p.full}
                  </div>
                )}
                {p.extra && (
                  <div className={s.extra} data-extra-text="">
                    {p.extra}
                  </div>
                )}
              </div>
              {i !== 11 && (
                <div className={s.row}>
                  {p.more && (
                    <button
                      type="button"
                      data-more=""
                      data-extra={(p.extra && i === 1) || undefined}
                      className={s.more}
                      aria-expanded={sheet === i}
                      onClick={() => (sheet === i ? closeSheet() : openSheet(i))}
                    >
                      {sheet === i ? "Close" : p.more}
                    </button>
                  )}
                  {PLAY[i] && (
                    <button
                      type="button"
                      className={s.play}
                      disabled={!ready}
                      onClick={() => eng.current?.play(i)}
                    >
                      {PLAY[i]}
                    </button>
                  )}
                  {(i === 0 || i === LAST) && (
                    <button
                      type="button"
                      className={s.ghost}
                      disabled={!ready}
                      onClick={() => (i ? eng.current?.ow() : eng.current?.toss())}
                    >
                      {i ? "Step on a brick" : "Toss a brick"}
                    </button>
                  )}
                </div>
              )}
            </section>
          ))}
        </main>
        <p className={s.toast} role="status" data-on={toast ? "" : undefined}>
          {toast}
        </p>
        {ow && (
          <div key={ow.k} className={s.ow} style={{ left: ow.x, top: ow.y }} role="status">
            ow
          </div>
        )}
      </div>
    </div>
  );
}
