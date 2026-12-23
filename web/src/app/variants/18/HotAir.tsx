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
  prefersReducedMotion,
  smooth,
  span,
  startLoop,
} from "../_shared/kit";
import type { Engine } from "./engine";
import s from "./hotair.module.css";

const ORDER = ["delivo", "tradyon", "akin"].map((id) => ROLES.find((r) => r.id === id)!);
const STOPS = [
    "Start",
    "About",
    ...ORDER.map((r) => r.company),
    ...PROJECTS.map((p) => p.short),
    "Skills",
    "Contact",
  ],
  LAST = STOPS.length - 1;
const Nums = ({ list }: { list: readonly Metric[] }) => (
  <ul className={s.nums} data-one={list.length === 1 || undefined}>
    {list.map((m) => (
      <li key={m.label}>
        <b>{m.value}</b> <span>{m.label}</span>
      </li>
    ))}
  </ul>
);
const Stack = ({ list }: { list: string[] }) => (
  <ul className={s.stack} aria-label="Built with">
    {list.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

/** head: always there. full: the rest. On tall windows the card shows it too, except for the parts marked `only`,
    which wait for the button. trick: what the button beside it makes the inflatable do. */
type Panel = { head: ReactNode; full?: ReactNode; more?: string; trick?: string };
const TRICK: Record<string, string> = {
  delivo: "Blow the horn",
  tradyon: "Shuffle the chart",
  akin: "Bounce the balls",
  fieldops: "Send a message",
  ehr: "Turn the key",
  ecommerce: "Run the clock",
  ticketing: "Send a wave",
  copytrading: "Toss the target",
};
function panels(copy: ReactNode, hop: (group: number) => void): Panel[] {
  return [
    {
      head: (
        <>
          <h1>{PERSON.name}</h1>
          <p className={s.lead}>{PERSON.headline}</p>
          <p>{PERSON.summary}</p>
          <p className={s.go}>Scroll to float up and inflate the next one. Drag a letter to throw it.</p>
        </>
      ),
    },
    {
      head: (
        <>
          <h2>About</h2>
          <p>{ABOUT[0]}</p>
        </>
      ),
      more: "Read more about Uday",
      trick: "Spin the ring",
      full: (
        <>
          <Nums list={HEADLINE_METRICS.slice(0, 2)} />
          {ABOUT.slice(1).map((t) => (
            <p key={t} className={s.only}>
              {t}
            </p>
          ))}
          <ul className={`${s.caps} ${s.only}`}>
            {CAPABILITIES.map((c) => (
              <li key={c.id}>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </li>
            ))}
          </ul>
          <p>
            <b>Education.</b> {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </p>
        </>
      ),
    },
    ...ORDER.map((r) => ({
      head: (
        <>
          <h2>{r.company}</h2>
          <p className={s.lead}>{r.title}</p>
          <p className={s.meta}>
            {r.start} to {r.end}, {r.place}, {r.mode.toLowerCase()}
          </p>
          <Nums list={r.metrics} />
        </>
      ),
      more: `Read about ${r.company}`,
      trick: TRICK[r.id],
      full: (
        <>
          <p className={s.only}>{r.line}</p>
          <ul className={s.points}>
            {r.points.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <Stack list={r.stack} />
        </>
      ),
    })),
    ...PROJECTS.map((p) => ({
      head: (
        <>
          <h2>{p.title}</h2>
          <p className={s.meta}>
            {p.client}
            {p.year ? `, ${p.year}` : ""}. {p.role}
          </p>
          <Nums list={[p.metric]} />
          <p className={s.lead}>{p.tagline}</p>
        </>
      ),
      more: "Read the full story",
      trick: TRICK[p.id],
      full: (
        <>
          <p className={s.only}>{p.summary}</p>
          <ul className={s.points}>
            {p.points.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <Stack list={p.stack} />
        </>
      ),
    })),
    {
      head: (
        <>
          <h2>Skills</h2>
          <p className={s.go}>Every ball in the pit is one of these. Press a colour and its balls jump.</p>
          <dl className={s.skills}>
            {SKILLS.map((g, i) => (
              <div key={g.id} data-c={i}>
                <dt>
                  <button type="button" onClick={() => hop(i)}>
                    {g.title}
                  </button>
                </dt>
                <dd>{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </>
      ),
      more: "List all skills",
    },
    {
      head: (
        <>
          <h2>Get in touch</h2>
          <p>{PERSON.availability}</p>
          <p className={s.mail}>
            <a href={PERSON.emailHref}>{PERSON.email}</a>
            <a href={PERSON.phoneHref}>{PERSON.phone}</a>
          </p>
          <p className={s.acts}>{copy}</p>
          <ul className={s.links}>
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
    },
  ];
}

export default function HotAir({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    gauge = useRef<HTMLSpanElement>(null),
    moreBtns = useRef<(HTMLButtonElement | null)[]>([]);
  const engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    nowRef = useRef(0),
    openAt = useRef(-1),
    openRef = useRef(-1),
    menuBtn = useRef<HTMLButtonElement>(null),
    toastT = useRef(0),
    copyT = useRef(0),
    nav = useRef<HTMLElement>(null);
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sound, setSound] = useState(false),
    [open, setOpen] = useState(-1),
    [menu, setMenu] = useState(false),
    [toast, setToast] = useState(""),
    [told, setTold] = useState(false), // the message is on screen; its words stay while it slides away
    [copied, setCopied] = useState(false);
  const say = useCallback((m: string) => {
    setToast(m);
    setTold(true);
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setTold(false), 2400);
  }, []);
  const sheet = useCallback((i: number, refocus = true) => {
    const was = openRef.current;
    openRef.current = i;
    openAt.current = i < 0 ? -1 : (tl.current?.target ?? 0);
    setOpen(i);
    if (i < 0 && was >= 0) {
      cards.current[was]?.querySelector("[data-body]")?.scrollTo(0, 0);
      if (refocus && cards.current[was]?.contains(document.activeElement))
        moreBtns.current[was]?.focus({ preventScroll: true });
    }
  }, []);
  const go = useCallback(
    (i: number, focus = true) => {
      sheet(-1, false);
      setMenu(false);
      if (tl.current) tl.current.goTo(i / LAST);
      else window.scrollTo({ top: (i / LAST) * (document.documentElement.scrollHeight - innerHeight) });
      if (focus) cards.current[i]?.focus({ preventScroll: true });
    },
    [sheet],
  );

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 6 }),
      sd = createSound("v18-sound", 0.5);
    tl.current = line;
    snd.current = sd;
    const stop = startLoop((dt, t) => {
      const step = line.update(dt) * LAST;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = (reduced ? Math.round(step) : step) - i,
          k = smooth(span(Math.abs(d), 0.3, 0.46));
        el.style.setProperty("--k", String(1 - k));
        el.style.setProperty("--dy", `${d < 0 ? -k * 90 : k * 90}px`);
        el.style.visibility = k > 0.985 ? "hidden" : "visible";
        el.toggleAttribute("data-on", k < 0.4);
      });
      const n = Math.round(step);
      if (n !== nowRef.current) {
        nowRef.current = n;
        setNow(n);
      }
      if (openRef.current >= 0 && Math.abs(line.target - openAt.current) * LAST > 0.12) sheet(-1);
      const e = engine.current;
      if (e) {
        e.frame(step, dt, t);
        gauge.current?.style.setProperty("--air", String(clamp(e.pressure() / 1.6)));
      }
    });
    void (async () => {
      try {
        const { createEngine } = await import("./engine");
        if (dead || !root.current || !canvas.current) return;
        const cs = getComputedStyle(root.current),
          f: [string, string] = [cs.getPropertyValue("--modak"), cs.getPropertyValue("--nunito")];
        await Promise.all(
          [document.fonts.load(`400 40px ${f[0]}`), document.fonts.load(`800 40px ${f[1]}`)].map((p) =>
            p.catch(() => null),
          ),
        );
        if (dead) return;
        const e = await createEngine(canvas.current, { fonts: f, reduced, sound: sd, say, dead: () => dead });
        if (!e) return;
        if (dead) return e.dispose();
        engine.current = e;
        Object.assign(canvas.current, { air: e }); // the tests look things up here
        setReady(true);
      } catch (err) {
        console.warn("3D scene unavailable", err);
        if (!dead) setFlat(true);
      }
    })();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        sheet(-1);
        setMenu((m) => {
          if (m) menuBtn.current?.focus({ preventScroll: true });
          return false;
        });
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(clamp(Math.round(line.target * LAST) + (e.key === "ArrowRight" ? 1 : -1), 0, LAST));
      }
    };
    addEventListener("keydown", key);
    /* a new window size changes how tall the page is: stay at the same stop. The folding toolbar of a phone does not count. */
    let ww = innerWidth,
      wh = innerHeight;
    const resize = () => {
      if (innerWidth === ww && Math.abs(innerHeight - wh) < 150) return;
      ww = innerWidth;
      wh = innerHeight;
      line.goTo(Math.round(line.target * LAST) / LAST, "auto");
    };
    addEventListener("resize", resize);
    const outside = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setMenu(false);
    };
    addEventListener("pointerdown", outside);
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      removeEventListener("resize", resize);
      removeEventListener("pointerdown", outside);
      clearTimeout(copyT.current);
      engine.current?.dispose();
      engine.current = null;
      tl.current = null;
      sd.dispose();
      clearTimeout(toastT.current);
    };
  }, [say, sheet, go]);

  const hop = (group: number) => engine.current?.hop(group);
  const pump = (v: boolean) => engine.current?.pump(v);
  const copy = (
    <button
      type="button"
      className={s.copy}
      onClick={async () => {
        if (await copyText(PERSON.email)) {
          setCopied(true);
          engine.current?.nudge();
          clearTimeout(copyT.current);
          copyT.current = window.setTimeout(() => setCopied(false), 1800);
        }
      }}
    >
      {copied ? "Copied" : "Copy email"}
    </button>
  );
  const contact = (
    <>
      {copy}
      {!flat && (
        <button type="button" className={s.trick} disabled={!ready} onClick={() => engine.current?.trick()}>
          Fly the balloon
        </button>
      )}
    </>
  );
  return (
    <div
      ref={root}
      data-variant="18"
      className={`${s.root} ${fonts}`}
      data-flat={flat || undefined}
      data-ready={ready || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <div className={s.poster} data-off={now > 0 || undefined} aria-hidden="true">
          {PERSON.first.toUpperCase()}
        </div>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <main>
          {panels(contact, hop).map((p, i) => (
            <section
              key={STOPS[i]}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={s.card}
              tabIndex={-1}
              aria-label={STOPS[i]}
              data-i={i}
              data-side={i === 0 ? "low" : i % 2 ? "left" : "right"}
              data-stop={STOPS[i]}
              data-open={open === i || undefined}
              style={i ? { visibility: flat ? "visible" : "hidden" } : undefined}
              onFocusCapture={(e) => {
                if (e.target !== e.currentTarget && !flat && nowRef.current !== i) go(i, false);
              }}
            >
              <i className={s.valve} aria-hidden="true" />
              <div className={s.body} data-body="">
                {p.head}
                {p.full && <div className={s.full}>{p.full}</div>}
              </div>
              {!flat && (p.more || p.trick) && (
                <div className={s.foot}>
                  {p.more && (
                    <button
                      ref={(el) => {
                        moreBtns.current[i] = el;
                      }}
                      type="button"
                      className={s.more}
                      aria-expanded={open === i}
                      onClick={() => sheet(open === i ? -1 : i)}
                    >
                      {open === i ? "Close" : p.more}
                    </button>
                  )}
                  {p.trick && (
                    <button
                      type="button"
                      className={s.trick}
                      disabled={!ready}
                      onClick={() => engine.current?.trick()}
                    >
                      {p.trick}
                    </button>
                  )}
                </div>
              )}
            </section>
          ))}
        </main>
        {!flat && (
          <div className={s.tools} role="group" aria-label="Play with the inflatable">
            <button
              type="button"
              className={s.pump}
              disabled={!ready}
              onPointerDown={(e) => {
                if (e.button || !e.isPrimary) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                pump(true);
              }}
              onPointerUp={() => pump(false)}
              onPointerCancel={() => pump(false)}
              onLostPointerCapture={() => pump(false)}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  if (!e.repeat) pump(true);
                }
              }}
              onKeyUp={() => pump(false)}
              onBlur={() => pump(false)}
            >
              <span ref={gauge} className={s.gauge} aria-hidden="true" />
              <em>Hold to pump</em>
            </button>
            <button type="button" disabled={!ready} onClick={() => engine.current?.valve()}>
              Open valve
            </button>
            <button type="button" disabled={!ready} onClick={() => engine.current?.pop()}>
              Pop one
            </button>
          </div>
        )}
        <button
          type="button"
          className={s.sound}
          aria-pressed={sound}
          onClick={() => {
            const v = !sound;
            snd.current?.setOn(v);
            setSound(v);
            if (v) snd.current?.tone(420, { to: 760, dur: 0.25, gain: 0.2 });
          }}
        >
          {sound ? "Sound on" : "Sound off"}
        </button>
        <nav ref={nav} className={s.nav} aria-label="Stops" data-open={menu || undefined}>
          <button
            ref={menuBtn}
            type="button"
            className={s.menuBtn}
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            {menu ? "Close" : STOPS[now]}
          </button>
          <ol>
            {STOPS.map((x, i) => (
              <li key={x}>
                <button type="button" aria-current={now === i ? "step" : undefined} onClick={() => go(i)}>
                  <i aria-hidden="true" />
                  <span>{x}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <p className={s.toast} role="status" data-show={told || undefined}>
          {toast}
        </p>
      </div>
    </div>
  );
}
