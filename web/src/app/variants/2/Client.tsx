"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  HEADLINE_METRICS,
  PERSON,
  PROJECTS,
  ROLES,
  SKILLS,
  type Project,
  type Role,
} from "../_shared/content";
import {
  copyText,
  createScrollTimeline,
  createSound,
  hasWebGL,
  prefersReducedMotion,
  startLoop,
} from "../_shared/kit";
import type { SceneApi, SceneState } from "./scene/main";
import { STOPS, boardAt } from "./scene/road";
import s from "./style.module.css";

/** Upright layout: the board sits below the scene. The same test as in style.module.css. */
const UPRIGHT = "(orientation: portrait), (max-width: 760px) and (min-height: 501px)";

const Bold = ({ v, l }: { v: string; l: string }) => (
  <li>
    <b>{v}</b>
    <span>{l}</span>
  </li>
);

function RoleBoard({ r }: { r: Role }) {
  return (
    <>
      <h2>{r.company}</h2>
      <p className={s.sub}>
        <strong>{r.title}</strong>
        <br />
        {r.start} to {r.end}, {r.place} ({r.mode.toLowerCase()})
      </p>
      <p className={`${s.lead} ${s.roomy}`}>{r.line}</p>
      <ul className={s.metrics}>
        {r.metrics.map((m) => (
          <Bold key={m.label} v={m.value} l={m.label} />
        ))}
      </ul>
      <ul className={`${s.points} ${s.rest}`}>
        {r.points.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <p className={`${s.stack} ${s.rest}`}>
        <b>Built with</b> {r.stack.join(", ")}
      </p>
    </>
  );
}
function ProjectBoard({ p }: { p: Project }) {
  return (
    <>
      <h2>{p.title}</h2>
      <p className={`${s.sub} ${s.oneline}`}>
        <strong>{p.client}</strong> <br />
        {p.role}
        {p.year ? `, ${p.year}` : ""}
      </p>
      <p className={s.big}>
        <b>{p.metric.value}</b>
        <span>{p.metric.label}</span>
      </p>
      <p className={`${s.lead} ${s.roomy}`}>{p.tagline}</p>
      <p className={s.rest}>{p.summary}</p>
      <details className={s.rest}>
        <summary>What I did</summary>
        <ul className={s.points}>
          {p.points.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </details>
      <p className={`${s.stack} ${s.rest}`}>
        <b>Built with</b> {p.stack.join(", ")}
      </p>
    </>
  );
}

export default function Client({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    cv = useRef<HTMLCanvasElement>(null),
    mini = useRef<HTMLSpanElement>(null);
  const boards = useRef<(HTMLElement | null)[]>([]);
  const api = useRef<SceneApi | null>(null),
    line = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [near, setNear] = useState(0),
    [flat, setFlat] = useState(false),
    [ready, setReady] = useState(false),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [pick, setPick] = useState(-1),
    [tall, setTall] = useState(-1);
  /** Upright layout: top and bottom, in px, of the part of the screen that each stop's board leaves free for the scene. */
  const free = useRef<{ on: boolean; at: [number, number][] }>({ on: false, at: STOPS.map(() => [0, 0]) });
  const [st, setSt] = useState<SceneState>({ doors: false, lights: false, dancing: false });

  useEffect(() => {
    const reduced = prefersReducedMotion(),
      tl = createScrollTimeline({ lambda: 5.5 }),
      so = createSound("v2-sound", 0.5);
    line.current = tl;
    snd.current = so;
    let dead = false,
      last = -1;
    const swing = STOPS.map(() => ({ a: 0, v: 0 }));
    const stop = startLoop((dt, t) => {
      let p = tl.update(dt),
        k = 0,
        best = 9;
      STOPS.forEach((x, i) => {
        const d = Math.abs(p - x.p);
        if (d < best) {
          best = d;
          k = i;
        }
      });
      if (reduced) p = STOPS[k].p;
      STOPS.forEach((_, i) => {
        const el = boards.current[i];
        if (!el) return;
        const o = boardAt(i, p),
          w = swing[i];
        w.v += ((1 - o) * (p < STOPS[i].p ? 60 : -60) - w.a - w.v * 0.13) * dt * 34;
        w.a += w.v * dt * 1.6;
        w.a = Math.max(-80, Math.min(80, w.a));
        const vis = o > 0.02;
        if (el.dataset.on !== String(vis)) {
          el.dataset.on = String(vis);
          el.inert = !vis;
        }
        if (vis) {
          el.style.opacity = String(Math.min(1, o * 1.6));
          el.style.setProperty("--sw", reduced ? "0deg" : `${w.a.toFixed(2)}deg`);
          el.style.setProperty("--up", `${((1 - o) * (reduced ? 0 : -46)).toFixed(1)}px`);
        }
      });
      if (k !== last) {
        last = k;
        setNear(k);
      }
      if (mini.current) mini.current.style.setProperty("--p", p.toFixed(4));
      api.current?.frame(dt, t, p, tl.velocity);
    });
    (async () => {
      if (!hasWebGL()) {
        setFlat(true);
        return;
      }
      if (!cv.current || !root.current) return;
      const cs = getComputedStyle(root.current),
        fam = (n: string) => cs.getPropertyValue(n).trim();
      const f = { shri: fam("--f-shri"), yatra: fam("--f-yatra"), mukta: fam("--f-mukta") };
      const ok = (x: Promise<unknown>) => x.catch(() => undefined);
      const [m] = await Promise.all([
        import("./scene/main"),
        ok(document.fonts.load(`80px ${f.shri}`, "Uday 0123+<")),
        ok(document.fonts.load(`80px ${f.yatra}`, "फिर मिलेंगे बुरी नज़र")),
        ok(document.fonts.load(`700 40px ${f.mukta}`, "Uday")),
      ]);
      if (dead || !cv.current) return;
      const a = await m.createScene(cv.current, f, so, {
        reduced,
        free: free.current,
        onState: setSt,
        onPick: setPick,
      });
      if (dead) return a.dispose();
      api.current = a;
      setReady(true);
    })().catch((e) => {
      setFlat(true);
      console.warn("Scene did not start", e);
    });
    return () => {
      dead = true;
      stop();
      api.current?.dispose();
      api.current = null;
      so.dispose();
    };
  }, []);

  const flying = useRef(0),
    aim = useRef(0),
    want = useRef(0),
    until = useRef(0);
  const go = useCallback((i: number) => {
    flying.current = 0;
    line.current?.goTo(STOPS[Math.max(0, Math.min(STOPS.length - 1, i))].p);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const k = e.key.toLowerCase();
      /* long scroll keys drive the page themselves, because a native one can be dropped while a stop is still being driven to */
      const inBoard = document.activeElement?.closest(`.${s.inner}`),
        room = document.documentElement.scrollHeight - window.innerHeight;
      if (!inBoard && ["PageDown", "PageUp", "Home", "End"].includes(e.key)) {
        const now = performance.now(),
          from = now < flying.current ? aim.current : window.scrollY,
          leap = window.innerHeight * 0.88;
        aim.current = Math.max(
          0,
          Math.min(
            room,
            e.key === "Home" ? 0 : e.key === "End" ? room : from + (e.key === "PageDown" ? leap : -leap),
          ),
        );
        flying.current = now + 700;
        e.preventDefault();
        window.scrollTo({ top: aim.current, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }
      if (k === "h") api.current?.horn();
      if (k === "l") api.current?.lights();
      if (k === "o") api.current?.doors();
      /* quick presses add up: until the truck has arrived, a step counts from the stop it is heading for */
      const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (step) {
        const now = performance.now();
        want.current = Math.max(
          0,
          Math.min(STOPS.length - 1, (now < until.current ? want.current : near) + step),
        );
        until.current = now + 900;
        go(want.current);
      }
      if (e.key === "Escape") {
        api.current?.pick(-1);
        setPick(-1);
        setTall(-1);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, near]);

  /* phones: a board that holds more than it shows gets a "Show all" tab */
  useEffect(() => {
    setTall(-1);
  }, [near]);
  useEffect(() => {
    const up = window.matchMedia(UPRIGHT);
    const check = () => {
      free.current.on = up.matches;
      boards.current.forEach((b, i) => {
        const el = b?.querySelector<HTMLElement>(`.${s.inner}`);
        if (!b || !el) return;
        const over = el.scrollHeight > el.clientHeight + 8;
        /* Safari does not put a scrolling box in the Tab order by itself */
        if (over) {
          el.tabIndex = 0;
          el.setAttribute("role", "region");
          el.setAttribute("aria-label", STOPS[i].label);
        } else {
          el.removeAttribute("tabindex");
          el.removeAttribute("role");
          el.removeAttribute("aria-label");
        }
        if (b.dataset.tall === "true") return;
        b.dataset.more = String(over);
        const h1 = i ? null : b.querySelector("h1"),
          plate = b.querySelector<HTMLElement>(`.${s.plate}`)!;
        free.current.at[i] = h1
          ? [b.offsetTop + h1.offsetTop + h1.offsetHeight, b.offsetTop + plate.offsetTop - 8]
          : [4, b.offsetTop - 6];
      });
    };
    const ro = new ResizeObserver(check);
    boards.current.forEach((b) => {
      const el = b?.querySelector(`.${s.inner}`);
      if (el) ro.observe(el);
    });
    const el = root.current;
    el?.addEventListener("toggle", check, true);
    document.fonts.ready.then(check);
    window.addEventListener("resize", check);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", check);
      el?.removeEventListener("toggle", check, true);
    };
  }, []);

  const toggleSound = () => {
    const v = !sound;
    snd.current?.setOn(v);
    setSound(v);
    if (v) snd.current?.tone(660, { dur: 0.2, gain: 0.2, delay: 0.05 });
  };
  const copy = async () => {
    if (await copyText(PERSON.email)) {
      setCopied(true);
      snd.current?.tone(990, { dur: 0.25, gain: 0.2 });
      window.setTimeout(() => setCopied(false), 3200);
    } else {
      const link = root.current?.querySelector("#contact a");
      if (link) window.getSelection()?.selectAllChildren(link);
    }
  };
  const choose = (i: number) => {
    const n = pick === i ? -1 : i;
    setPick(n);
    api.current?.pick(n);
  };

  const Board = (i: number, children: ReactNode, cls = "") => (
    <section
      key={STOPS[i].id}
      id={STOPS[i].id}
      ref={(el) => {
        boards.current[i] = el;
      }}
      className={`${s.board} ${STOPS[i].cam.side > 0 ? s.left : s.right} ${cls}`}
      data-on={i === 0 ? "true" : undefined}
      data-tall={tall === i || undefined}
    >
      <div className={s.plate}>
        <div className={s.inner}>{children}</div>
        <button
          type="button"
          className={s.pull}
          aria-expanded={tall === i}
          onClick={() => setTall(tall === i ? -1 : i)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={tall === i ? "M5 9l7 7 7-7" : "M5 15l7-7 7 7"} />
          </svg>
          {tall === i ? "Show less" : i > 1 && i < 10 ? "What I built" : "Show all"}
        </button>
      </div>
    </section>
  );
  const nav = STOPS.map((x, i) => ({ ...x, i })).filter((x, i) => i === 0 || STOPS[i - 1].group !== x.group);

  return (
    <main
      ref={root}
      className={`${fonts} ${s.root}`}
      data-variant="2"
      data-ready={ready || undefined}
      data-flat={flat || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <canvas ref={cv} className={s.canvas} aria-hidden="true" />
      <div className={s.stage}>
        <section
          id="start"
          ref={(el) => {
            boards.current[0] = el;
          }}
          className={s.hero}
          data-on="true"
        >
          <h1>
            <span>Uday Pratap</span> <span>Singh Parihar</span>
          </h1>
          <div className={`${s.plate} ${s.heroPlate}`}>
            <div className={s.inner}>
              <p className={s.lead}>{PERSON.headline}</p>
              <p>{PERSON.summary}</p>
              <p className={s.cue}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3v17M5 13l7 7 7-7" />
                </svg>
                Scroll to drive out of Indore.{!flat && " Drag to walk round the truck."}
              </p>
            </div>
          </div>
        </section>
        {Board(
          1,
          <>
            <h2>About Uday</h2>
            {ABOUT.map((x) => (
              <p key={x} className={s.rest}>
                {x}
              </p>
            ))}
            <ul className={`${s.metrics} ${s.three}`}>
              {HEADLINE_METRICS.slice(0, 2).map((m) => (
                <Bold key={m.label} v={m.value} l={m.label} />
              ))}
            </ul>
            <p className={s.stack}>
              <b>{EDUCATION.degree}</b>
              <br />
              {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
            </p>
          </>,
          s.wide,
        )}
        {(["delivo", "tradyon", "akin"] as const).map((id, k) =>
          Board(2 + k, <RoleBoard r={ROLES.find((r) => r.id === id)!} />),
        )}
        {PROJECTS.map((p, k) => Board(5 + k, <ProjectBoard p={p} />))}
        {Board(
          10,
          <>
            <h2>What the truck carries</h2>
            {!flat && <p>Pick a load to pull it out of the truck.</p>}
            <ul className={s.loads}>
              {SKILLS.map((g, i) => (
                <li
                  key={g.id}
                  style={
                    { "--h": ["#d7001f", "#00733a", "#0057b8", "#b01b62", "#8a4b00"][i] } as CSSProperties
                  }
                  data-pick={pick === i || undefined}
                >
                  <button type="button" aria-pressed={pick === i} onClick={() => choose(i)}>
                    {g.title}
                  </button>
                  <span>{g.items.join(", ")}</span>
                </li>
              ))}
            </ul>
            <details className={s.rest}>
              <summary>Where I use them</summary>
              <ul className={s.points}>
                {CAPABILITIES.map((c) => (
                  <li key={c.id}>
                    <b>{c.title}.</b> {c.body}
                  </li>
                ))}
              </ul>
            </details>
          </>,
          `${s.wide} ${s.stock}`,
        )}
        {Board(
          11,
          <>
            <h2>
              <span lang="hi" className={s.deva}>
                फिर मिलेंगे
              </span>{" "}
              <small>See you again</small>
            </h2>
            <p className={s.lead}>{PERSON.availability}</p>
            <p className={s.mail}>
              <a href={PERSON.emailHref}>{PERSON.email}</a>
              <button type="button" onClick={copy}>
                {copied ? "Copied" : "Copy email"}
              </button>
            </p>
            <ul className={s.links}>
              <li>
                <a href={PERSON.phoneHref}>
                  <b>Call</b>
                  <span>{PERSON.phone}</span>
                </a>
              </li>
              <li>
                <a href={PERSON.github} target="_blank" rel="noreferrer">
                  <b>GitHub</b>
                  <span>{PERSON.githubLabel}</span>
                </a>
              </li>
              <li>
                <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
                  <b>LinkedIn</b>
                  <span>{PERSON.linkedinLabel}</span>
                </a>
              </li>
              <li>
                <a href={PERSON.resume} target="_blank" rel="noreferrer">
                  <b>Resume</b>
                  <span>Open the PDF</span>
                </a>
              </li>
            </ul>
            <p aria-live="polite" className={s.sr}>
              {copied ? "Email address copied" : ""}
            </p>
            <button
              type="button"
              className={`${s.again} ${s.rest}`}
              onClick={() => {
                go(0);
                root.current
                  ?.querySelector<HTMLButtonElement>(`.${s.route} button`)
                  ?.focus({ preventScroll: true });
              }}
            >
              Drive back to the start
            </button>
          </>,
          s.contact,
        )}
      </div>

      <div className={s.dash} role="group" aria-label="Truck controls">
        <button
          type="button"
          disabled={!ready}
          className={s.horn}
          onClick={() => api.current?.horn()}
          aria-label="Press the horn (H)"
          title="Horn (H)"
        >
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M4 13v22l19-7v-8z" fill="#e2a93a" />
            <path d="M23 24h7" strokeWidth="5" />
            <circle cx="37" cy="24" r="8" fill="#2a1420" />
          </svg>
          <span>Horn</span>
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => api.current?.lights()}
          aria-pressed={st.lights}
          aria-label="Headlights, dipper (L)"
          title="Headlights (L)"
        >
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M23 11c-9 0-15 6-15 13s6 13 15 13z" fill={st.lights ? "#ffe06a" : "#fff"} />
            <path d="M29 14l12-3M29 24h13M29 34l12 3" />
          </svg>
          <span>Dipper</span>
        </button>
        <button
          type="button"
          disabled={!ready}
          onClick={() => api.current?.doors()}
          aria-pressed={st.doors}
          aria-label="Cargo doors (O)"
          title="Cargo doors (O)"
        >
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M14 9h20v30H14z" fill="#7a3b12" />
            <path
              d={st.doors ? "M14 9L4 14v30l10-5zM34 9l10 5v30l-10-5z" : "M14 9h10v30H14zM24 9h10v30H24z"}
              fill="#ffb400"
            />
          </svg>
          <span>Doors</span>
        </button>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={sound}
          aria-label={sound ? "Turn sound off" : "Turn sound on"}
          title="Sound"
        >
          <svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M8 18v12h8l11 9V9L16 18z" fill={sound ? "#ff4f9a" : "#fff"} />
            <path d={sound ? "M33 17q6 7 0 14M38 12q10 12 0 24" : "M33 18l10 12M43 18L33 30"} />
          </svg>
          <span>{sound ? "Sound on" : "Sound off"}</span>
        </button>
      </div>

      <nav className={s.route} aria-label="Stops on the highway">
        <span ref={mini} className={s.mini} aria-hidden="true">
          <svg viewBox="0 0 54 30">
            <path d="M2 4h32v19H2z" fill="#d7001f" />
            <path d="M6 8h24v10H6z" fill="#ffb400" />
            <path d="M35 9h10l6 7v7H35z" fill="#0057b8" />
            <path d="M39 12h5l4 5h-9z" fill="#fff4dc" />
            <circle cx="12" cy="24" r="5" />
            <circle cx="42" cy="24" r="5" />
          </svg>
        </span>
        <ol>
          {nav.map((x) => {
            const on = STOPS[near].group === x.group;
            return (
              <li key={x.id} style={{ "--x": x.p } as CSSProperties}>
                <button type="button" onClick={() => go(x.i)} aria-current={on ? "step" : undefined}>
                  <i aria-hidden="true" />
                  <span>{x.label}</span>
                </button>
                {/* the other projects: buttons for the keyboard and screen readers, seen while focused */}
                {x.group === "projects" &&
                  STOPS.map(
                    (y, i) =>
                      y.group === "projects" &&
                      i > x.i && (
                        <button
                          key={y.id}
                          type="button"
                          className={s.hop}
                          onClick={() => go(i)}
                          aria-current={near === i ? "step" : undefined}
                        >
                          {y.label}
                        </button>
                      ),
                  )}
              </li>
            );
          })}
        </ol>
        <p role="status" className={s.sr}>{`${STOPS[near].label}, stop ${near + 1} of ${STOPS.length}`}</p>
      </nav>
    </main>
  );
}
