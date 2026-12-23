"use client";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  PERSON,
  SKILLS,
  project,
  role,
  type ProjectId,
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
import { PINS } from "./pins";
import type { Engine, Tool } from "./scene/engine";
import s from "./atlas.module.css";

const ORDER: ProjectId[] = ["fieldops", "ehr", "ecommerce", "ticketing", "copytrading"];
const NAMES = [
  "The sheet",
  "About",
  "Delivo",
  "Tradyon",
  "Akin",
  ...ORDER.map((p) => project(p).short),
  "Skills",
  "Contact",
];
const DO = [
  "Raise the sheet",
  "Light the camp fire",
  "Roll a boulder down",
  "Light the beacon",
  "Plant four city flags",
  "Knock on the hut door",
  "Open the gate",
  "Start the stopwatch",
  "Hold back the 50 strands",
  "Raise one twin",
  "Shake the trees",
  "Turn the page",
];
const TOOLS: { id: Tool; name: string; d: string }[] = [
  { id: "raise", name: "Raise land", d: "M3 19 10 8l4 6 2-3 5 8zM10 5V1M8 3l2-2 2 2" },
  { id: "lower", name: "Lower land", d: "M2 8h5l5 10 5-10h5M12 2v8M9.500 7.500 12 10l2.500-2.500" },
  { id: "flag", name: "Plant a flag", d: "M6 22V3l12 4-12 5" },
  { id: "boulder", name: "Drop a boulder", d: "M7 20 3 14l2-7 7-3 7 4 2 7-5 5zM5 7l6 4 8-3M11 11l-2 9" },
];
/** Elevation profile: ground level under each stop, only a drawing. */
const PROFILE = [6, 12, 84, 34, 70, 18, 46, 14, 58, 62, 20, 96];
const line = PROFILE.map((h, i) => {
  const x = (i / 11) * 1100,
    y = 100 - h;
  if (!i) return `M0 ${y}`;
  const px = ((i - 1) / 11) * 1100,
    py = 100 - PROFILE[i - 1],
    dip = Math.min(96, Math.max(y, py) + 9);
  return `L${px + 28} ${(py + dip) / 2 - 4} ${px + 46} ${dip} ${px + 62} ${dip - 7} ${px + 78} ${(y + dip) / 2} ${x} ${y}`;
}).join("");

const Nums = ({ m }: { m: { value: string; label: string }[] }) => (
  <ul className={s.nums}>
    {m.map((x) => (
      <li key={x.label}>
        <b>{x.value}</b>
        <span>{x.label}</span>
      </li>
    ))}
  </ul>
);
const roleCard = (r: Role): [ReactNode, ReactNode] => [
  <>
    <h2>{r.company}</h2>
    <p className={s.sub}>
      {r.title}, {r.place} ({r.mode.toLowerCase()})<br />
      <time dateTime={r.startISO}>{r.start}</time> to{" "}
      {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : r.end.toLowerCase()}
    </p>
    <Nums m={r.metrics} />
  </>,
  <>
    <p className={`${s.lead} ${s.roomy}`}>{r.line}</p>
    <ul className={s.pts}>
      {r.points.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
    <p className={`${s.stack} ${s.deep}`}>
      <b>Built with</b> {r.stack.join(", ")}
    </p>
  </>,
];
const projectCard = (id: ProjectId): [ReactNode, ReactNode] => {
  const p = project(id);
  return [
    <>
      <h2>{p.title}</h2>
      <p className={s.sub}>
        {p.client}
        {p.year && `, ${p.year}`}
        <span className={s.what}>{p.role}</span>
      </p>
      <Nums m={[p.metric]} />
    </>,
    <>
      <p className={s.lead}>{p.tagline}</p>
      <p className={s.deep}>{p.summary}</p>
      <ul className={s.pts}>
        {p.points.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
      <p className={`${s.stack} ${s.deep}`}>
        <b>Built with</b> {p.stack.join(", ")}
      </p>
    </>,
  ];
};

/** The first sentence of About fits on a phone card; the rest waits for "Read it all" there. */
const cut = ABOUT[0].indexOf(". ") + 1;

export default function Atlas({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    pins = useRef<(HTMLElement | null)[]>([]),
    walker = useRef<HTMLElement>(null),
    dial = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sheet, setSheet] = useState(-1),
    [tool, setTool] = useState<Tool>("raise"),
    [grove, setGrove] = useState(0),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [sun, setSun] = useState(258),
    [msg, setMsg] = useState("");
  const openAt = useRef(-1),
    msgT = useRef(0),
    copyT = useRef(0),
    aim = useRef({ i: 0, t: -1e9, focus: false }), // the stop we are flying to
    sheetR = useRef(-1);
  const say = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(msgT.current);
    msgT.current = window.setTimeout(() => setMsg(""), 2600);
  }, []);
  const open = useCallback((i: number) => {
    const was = sheetR.current;
    sheetR.current = i;
    openAt.current = i < 0 ? -1 : (tl.current?.target ?? 0) * 11;
    setSheet(i);
    if (was >= 0 && i < 0) {
      const c = cards.current[was];
      c?.querySelector<HTMLElement>("[data-body]")?.scrollTo(0, 0);
      if (c?.contains(document.activeElement))
        c.querySelector<HTMLElement>("[data-more]")?.focus({ preventScroll: true });
    }
  }, []);
  const go = useCallback(
    (i: number, focus = true) => {
      open(-1);
      tl.current?.goTo(i / 11);
      aim.current = { i, t: performance.now(), focus };
    },
    [open],
  );

  useEffect(() => {
    const T = createScrollTimeline({ lambda: 5 }),
      sd = createSound("v12-sound", 0.5),
      reduced = prefersReducedMotion();
    tl.current = T;
    snd.current = sd;
    let dead = false,
      cur = 0;
    const stop = startLoop((dt, t) => {
      T.update(dt);
      const step = reduced ? Math.round(T.progress * 11) : T.progress * 11;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = step - i,
          k = smooth(span(Math.abs(d), 0.27, 0.46));
        el.style.setProperty("--k", k.toFixed(3));
        el.style.setProperty("--dir", d < 0 ? "1" : "-1");
        el.toggleAttribute("data-on", k < 0.4);
        el.style.visibility = k > 0.99 ? "hidden" : "visible";
      });
      // the card takes the focus on arrival: before that it is hidden and cannot
      const to = aim.current;
      if (to.focus && Math.abs(step - to.i) < 0.25) {
        to.focus = false;
        cards.current[to.i]?.focus({ preventScroll: true });
      } else if (to.focus && performance.now() - to.t > 6000) to.focus = false;
      walker.current?.style.setProperty("--p", String(T.progress));
      const n = clamp(Math.round(step), 0, 11);
      if (n !== cur) {
        cur = n;
        setNow(n);
        if (!sd.on) {
          /* quiet */
        } else sd.noise({ dur: 0.5, freq: 500, to: 1400, gain: 0.05 });
      }
      if (openAt.current >= 0 && Math.abs(T.target * 11 - openAt.current) > 0.15) open(-1);
      engine.current?.frame(step, dt, t);
    });
    void (async () => {
      if (!hasWebGL()) {
        setFlat(true);
        return;
      }
      try {
        const [{ createEngine }] = await Promise.all([import("./scene/engine"), document.fonts.ready]);
        if (dead || !root.current || !canvas.current) return;
        const cs = getComputedStyle(root.current),
          f: [string, string] = [cs.getPropertyValue("--alegreya"), cs.getPropertyValue("--alegreya-sans")];
        await Promise.all(
          [`700 40px ${f[0]}`, `italic 500 40px ${f[0]}`, `700 40px ${f[1]}`].map((x) =>
            document.fonts.load(x).catch(() => null),
          ),
        );
        const e = await createEngine(canvas.current, {
          fonts: f,
          reduced,
          sound: sd,
          say,
          pins: pins.current,
          dial: dial.current,
          alive: () => !dead,
        });
        if (!e) return;
        if (dead) return e.dispose();
        e.frame(T.progress * 11, 0, 0);
        engine.current = e;
        setReady(true);
      } catch (err) {
        console.warn("3D scene unavailable", err);
        if (!dead) setFlat(true);
      }
    })();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") open(-1);
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest?.("input")) return;
      // Chrome does not scroll the page with these keys while something in the fixed stage has the focus: let go of it first
      const space = e.key === " " && !(e.target as HTMLElement).closest?.("button,a");
      if ((space || /^(Page(Up|Down)|Home|End|Arrow(Up|Down))$/.test(e.key)) && sheetR.current < 0) {
        (document.activeElement as HTMLElement | null)?.blur();
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        // several quick presses count from the stop we are flying to
        const from = performance.now() - aim.current.t < 2500 ? aim.current.i : Math.round(T.target * 11);
        go(clamp(from + (e.key === "ArrowRight" ? 1 : -1), 0, 11));
      }
    };
    addEventListener("keydown", key);
    // a new window size keeps the visitor at the same stop; the folding toolbar of a phone or tablet is left alone
    let vw = innerWidth,
      vh = innerHeight;
    const keep = () => {
      const dh = Math.abs(innerHeight - vh);
      if (innerWidth === vw && (!dh || (dh < 140 && isTouch()))) return;
      vw = innerWidth;
      vh = innerHeight;
      T.goTo(T.target, "instant");
    };
    addEventListener("resize", keep);
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      removeEventListener("resize", keep);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
      clearTimeout(msgT.current);
      clearTimeout(copyT.current);
    };
  }, [go, open, say]);
  useEffect(() => {
    engine.current?.setTool(tool);
  }, [tool, ready]);
  useEffect(() => {
    engine.current?.setGrove(grove);
  }, [grove, ready]);
  useEffect(() => {
    engine.current?.setSun(sun);
  }, [sun, ready]);

  /* the dial: drag the rose to turn the view, drag the sun around the ring to move every shadow */
  const drag = useRef<{ id: number; sun: boolean; a: number } | null>(null);
  const angle = (e: React.PointerEvent) => {
    const b = dial.current!.getBoundingClientRect();
    return (
      (Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2)) * 180) / Math.PI
    );
  };
  const down = (e: React.PointerEvent) => {
    if (e.button || !e.isPrimary || drag.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const isSun = !!(e.target as HTMLElement).closest("[data-sun]");
    drag.current = { id: e.pointerId, sun: isSun, a: angle(e) };
    if (!isSun) engine.current?.compass(0, true);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const a = angle(e);
    if (d.sun) setSun(Math.round(a + 360) % 360);
    else engine.current?.compass(((a - d.a + 540) % 360) - 180, true);
    d.a = a;
  };
  const up = (e: React.PointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    if (drag.current && !drag.current.sun) engine.current?.compass(0, false);
    drag.current = null;
  };

  const pairs: [ReactNode, ReactNode][] = [
    [
      <>
        <h1>{PERSON.name}</h1>
        <p className={s.head}>{PERSON.headline}</p>
        <p className={s.sub}>{PERSON.summary}</p>
      </>,
      null,
    ],
    [
      <>
        <h2>About</h2>
        <p className={s.sub}>
          {PERSON.location}
          <br />
          {PERSON.availability}
        </p>
        <p className={s.lead}>
          {ABOUT[0].slice(0, cut)}
          <span className={s.wide}>{ABOUT[0].slice(cut)}</span>
        </p>
      </>,
      <>
        <p>{ABOUT[1]}</p>
        <p className={s.deep}>{ABOUT[2]}</p>
        <dl className={`${s.caps} ${s.deep}`}>
          {CAPABILITIES.map((c) => (
            <div key={c.id}>
              <dt>{c.title}</dt>
              <dd>{c.body}</dd>
            </div>
          ))}
        </dl>
        <p className={`${s.stack} ${s.deep}`}>
          <b>Education</b> {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
        </p>
      </>,
    ],
    roleCard(role("delivo")),
    roleCard(role("tradyon")),
    roleCard(role("akin")),
    ...ORDER.map(projectCard),
    [
      <>
        <h2>Skills</h2>
        <p className={s.sub}>Five groves, one tree for each skill.</p>
        <div className={s.groves}>
          {SKILLS.map((g, i) => (
            <button
              type="button"
              key={g.id}
              aria-pressed={grove === i}
              onClick={() => {
                setGrove(i);
                engine.current?.shake(i);
              }}
            >
              {g.title}
            </button>
          ))}
        </div>
      </>,
      <dl className={s.caps}>
        {SKILLS.map((g, i) => (
          <div key={g.id} data-hot={grove === i || undefined} className={grove === i ? undefined : s.deep}>
            <dt>{g.title}</dt>
            <dd>{g.items.join(", ")}</dd>
          </div>
        ))}
      </dl>,
    ],
    [
      <>
        <h2>Contact</h2>
        <p className={s.sub}>{PERSON.availability}</p>
        <p className={s.mail}>
          <a href={PERSON.emailHref}>{PERSON.email}</a>
          <button
            type="button"
            onClick={async () => {
              if (await copyText(PERSON.email)) {
                setCopied(true);
                clearTimeout(copyT.current);
                copyT.current = window.setTimeout(() => setCopied(false), 1800);
              } else say("Copying is blocked here: hold the address to copy it");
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
      </>,
      null,
    ],
  ];

  return (
    <div
      ref={root}
      data-variant="12"
      className={`${s.root} ${fonts}`}
      data-ready={ready || undefined}
      data-flat={flat || undefined}
      data-open={sheet >= 0 || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <div className={s.pins} aria-hidden="true">
          {PINS.map((p, i) => (
            <span
              key={i}
              ref={(el) => {
                pins.current[i] = el;
              }}
              data-kind={p.kind}
            >
              {p.value && <b>{p.value}</b>}
              {p.label}
            </span>
          ))}
        </div>
        <main>
          {pairs.map(([head, more], i) => (
            <section
              key={i}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={s.card}
              data-side={i % 2 ? "right" : "left"}
              data-i={i}
              data-sheet={sheet === i || undefined}
              tabIndex={-1}
              aria-label={NAMES[i]}
              style={{ visibility: i ? "hidden" : "visible" }}
              data-on={i ? undefined : ""}
            >
              <div className={s.paper}>
                <div className={s.body} data-body="">
                  <div className={s.cols}>
                    {head}
                    {more && <div className={s.more}>{more}</div>}
                  </div>
                </div>
                <div className={s.acts}>
                  <button
                    type="button"
                    className={s.act}
                    data-scene={i ? "" : undefined}
                    disabled={i > 0 && !ready}
                    onClick={() => {
                      if (!i) go(1);
                      else engine.current?.poke(i);
                    }}
                  >
                    {DO[i]}
                  </button>
                  {more && (
                    <button
                      type="button"
                      data-more=""
                      className={s.moreBtn}
                      aria-expanded={sheet === i}
                      onClick={() => open(sheet === i ? -1 : i)}
                    >
                      {sheet === i ? "Close" : "Read it all"}
                    </button>
                  )}
                  {i === 0 && (
                    <span className={s.cue}>Scroll to fly the red route. Press the land to push it up.</span>
                  )}
                </div>
              </div>
            </section>
          ))}
        </main>
        <div className={s.tools} role="group" aria-label="What a press on the land does">
          {TOOLS.map((t) => (
            <button
              type="button"
              key={t.id}
              aria-pressed={tool === t.id}
              title={t.name}
              aria-label={t.name}
              onClick={() => {
                setTool(t.id);
                say(`${t.name}: press the map`);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={t.d} />
              </svg>
            </button>
          ))}
          <button
            type="button"
            aria-pressed={sound}
            title="Sound"
            aria-label="Sound"
            onClick={() => {
              const v = !sound;
              snd.current?.setOn(v);
              setSound(v);
              snd.current?.tone(523, { dur: 0.4 });
              say(v ? "Sound on" : "Sound off");
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={
                  sound
                    ? "M4 9v6h4l6 5V4L8 9zM17 8q3 4 0 8M20 5q5 7 0 14"
                    : "M4 9v6h4l6 5V4L8 9zM17 9l5 6M22 9l-5 6"
                }
              />
            </svg>
          </button>
        </div>
        <div
          ref={dial}
          className={s.dial}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          onLostPointerCapture={up}
          title="Drag the rose to turn the view, drag the sun to move the shadows"
        >
          <svg viewBox="-50 -50 100 100" aria-hidden="true">
            <circle r="40" className={s.ring} />
            {Array.from({ length: 24 }, (_, i) => (
              <path
                key={i}
                d={`M0 -${i % 6 ? 37 : 34}V-40`}
                transform={`rotate(${i * 15})`}
                className={s.tick}
              />
            ))}
            <g data-rose="">
              <path d="M0-30 6-5 0 0-6-5zM0 0" fill="#d2321f" />
              <path d="M0 30 6 5 0 0-6 5z" fill="#3c4238" />
              <path d="M-22 0-4-4 0 0-4 4zM22 0 4-4 0 0 4 4z" fill="#a98f72" />
              <circle r="3" fill="#fffdf5" stroke="#3c4238" />
            </g>
          </svg>
          <i data-sun="" style={{ transform: `rotate(${sun}deg) translateY(calc(var(--d) * -0.4)) ` }}>
            <b />
          </i>
          <input
            type="range"
            min={0}
            max={359}
            value={sun}
            onChange={(e) => setSun(+e.target.value)}
            aria-label="Direction of the sun in degrees"
          />
        </div>
        <nav className={s.nav} aria-label="Elevation profile of the route">
          <svg viewBox="0 0 1100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d={`${line}V100H0z`} className={s.fill} />
            <path d={line} className={s.line} />
          </svg>
          <i ref={walker} className={s.walker} aria-hidden="true" />
          <ol>
            {NAMES.map((n, i) => (
              <li key={n}>
                <button
                  type="button"
                  aria-current={now === i ? "step" : undefined}
                  aria-label={n}
                  onClick={() => go(i)}
                >
                  <span>{n}</span>
                </button>
              </li>
            ))}
          </ol>
          <p className={s.here} aria-hidden="true">
            {NAMES[now]}
          </p>
        </nav>
        <button
          type="button"
          className={s.egg}
          data-on={now === 0 || undefined}
          tabIndex={now === 0 ? 0 : -1}
          disabled={!ready}
          onClick={() => engine.current?.serpent()}
        >
          Look at the unmapped corner
        </button>
        <p className={s.msg} role="status" data-on={msg ? "" : undefined}>
          {msg}
        </p>
      </div>
    </div>
  );
}
