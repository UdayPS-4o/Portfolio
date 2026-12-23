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
import type { Engine } from "./scene";
import s from "./tree.module.css";

const ORDER = ["delivo", "tradyon", "akin"].map((id) => ROLES.find((r) => r.id === id)!);
const STOPS = [
    "Roots",
    "About",
    ...ORDER.map((r) => r.company),
    ...PROJECTS.map((p) => p.short),
    "Skills",
    "Contact",
  ],
  LAST = STOPS.length - 1;
const PLAY = [
  "Wake the beetles",
  "Spin the rings",
  "Open a birdhouse",
  "Greet the parrot",
  "Push the swing",
  ...PROJECTS.map(() => "Knock on the door"),
  "Wake the owl",
  "Fold the letter",
];
const HINT = [
  "Scroll to climb",
  "Drag the slice to turn it, tap a ring for its year",
  "Drag a birdhouse and let go",
  "Tap the parrot",
  "Drag the swing, tap a lantern",
  ...PROJECTS.map(() => "Tap what is inside"),
  "Tap a leaf, then the owl",
  "Tap the letter",
];
const [Y0, Y1] = EDUCATION.years.split("–").map((y) => parseInt(y, 10));
const YEARS = Array.from({ length: Y1 - Y0 + 1 }, (_, i) => Y0 + i).map((year) => {
  const t = [
    ...ORDER.filter((r) => +r.startISO.slice(0, 4) === year).map((r) => `${r.company} from ${r.start}`),
    ...PROJECTS.filter((p) => p.year === String(year)).map((p) => p.title),
  ];
  if (year === Y0 || year === Y1) t.push(`${EDUCATION.degree}, ${EDUCATION.years}`);
  if (!t.length)
    t.push(
      ...ORDER.filter((r) => !r.endISO).map((r) => `${r.company}, ${r.start} to ${r.end.toLowerCase()}`),
    );
  return { year, text: t.join(" · ") };
});

const Nums = ({ m }: { m: readonly Metric[] }) => (
  <dl className={s.nums} data-one={m.length === 1 || undefined}>
    {m.map((x) => (
      <div key={x.label}>
        <dt>{x.label}</dt>
        <dd>{x.value}</dd>
      </div>
    ))}
  </dl>
);
const List = ({ t }: { t: string[] }) => (
  <ul className={s.points}>
    {t.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);
const Stack = ({ t, k }: { t: string[]; k?: number }) => (
  <ul className={s.leaves} data-k={k}>
    {t.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

type Panel = { head: ReactNode; more?: ReactNode; label?: string };
function panels(copy: ReactNode): Panel[] {
  return [
    {
      head: (
        <>
          <h1>{PERSON.name}</h1>
          <p className={s.lead}>{PERSON.headline}</p>
          <p className={s.avail}>{PERSON.availability}</p>
        </>
      ),
      more: (
        <>
          <p>{PERSON.summary}</p>
          <p>{PERSON.location}</p>
        </>
      ),
      label: "Read the summary",
    },
    {
      head: (
        <>
          <h2>About</h2>
          <p className={s.lead}>{ABOUT[2]}</p>
        </>
      ),
      more: (
        <>
          <p>{ABOUT[0]}</p>
          <p>{ABOUT[1]}</p>
          <h3>Education</h3>
          <p>
            {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </p>
          <h3>What the rings hold</h3>
          <dl className={s.years}>
            {YEARS.map((y) => (
              <div key={y.year}>
                <dt>{y.year}</dt>
                <dd>{y.text}</dd>
              </div>
            ))}
          </dl>
        </>
      ),
      label: "Read more",
    },
    ...ORDER.map((r) => ({
      head: (
        <>
          <h2>{r.company}</h2>
          <p className={s.lead}>{r.title}</p>
          <p className={s.meta}>
            {r.start} to {r.endISO ? r.end : r.end.toLowerCase()} · {r.place} · {r.mode}
          </p>
          <Nums m={r.metrics} />
        </>
      ),
      more: (
        <>
          <p>{r.line}</p>
          <List t={r.points} />
          <Stack t={r.stack} />
        </>
      ),
      label: `Read about ${r.company}`,
    })),
    ...PROJECTS.map((p) => ({
      head: (
        <>
          <h2>{p.title}</h2>
          <p className={s.meta}>{[p.client, p.year, p.role].filter(Boolean).join(" · ")}</p>
          <p className={s.lead}>{p.tagline}</p>
          <Nums m={[p.metric]} />
        </>
      ),
      more: (
        <>
          <p>{p.summary}</p>
          <List t={p.points} />
          <Stack t={p.stack} />
        </>
      ),
      label: "Read the project",
    })),
    {
      head: (
        <>
          <h2>Skills</h2>
          <p className={s.lead}>Five kinds of leaf, one name on each.</p>
        </>
      ),
      more: (
        <>
          {SKILLS.map((g, k) => (
            <div key={g.id} className={s.group}>
              <h3>{g.title}</h3>
              <Stack t={g.items} k={k} />
            </div>
          ))}
          <h3>What I do with them</h3>
          <dl className={s.caps}>
            {CAPABILITIES.map((c) => (
              <div key={c.id}>
                <dt>{c.title}</dt>
                <dd>{c.body}</dd>
              </div>
            ))}
          </dl>
        </>
      ),
      label: "Read every leaf",
    },
    {
      head: (
        <>
          <h2>Contact</h2>
          <p className={s.avail}>{PERSON.availability}</p>
          <p className={s.mail}>
            <a href={PERSON.emailHref}>{PERSON.email}</a>
            {copy}
          </p>
          <ul className={s.links}>
            <li>
              <a href={PERSON.phoneHref}>{PERSON.phone}</a>
            </li>
            <li>
              <a href={PERSON.github}>{PERSON.githubLabel}</a>
            </li>
            <li>
              <a href={PERSON.linkedin}>{PERSON.linkedinLabel}</a>
            </li>
            <li>
              <a href={PERSON.resume}>Resume (PDF)</a>
            </li>
          </ul>
        </>
      ),
      more: <Nums m={HEADLINE_METRICS} />,
      label: "See the numbers",
    },
  ];
}

export default function Tree({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    bug = useRef<HTMLSpanElement>(null),
    menuBtn = useRef<HTMLButtonElement>(null);
  const engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [menu, setMenu] = useState(false),
    [sheet, setSheet] = useState(-1),
    [toast, setToast] = useState(""),
    [acorns, setAcorns] = useState(0);
  const toastT = useRef(0),
    openAt = useRef(-1),
    shown = useRef(-1),
    copyT = useRef(0),
    aim = useRef({ i: 0, t: -1e9, focus: false });
  const say = useCallback((m: string) => {
    setToast(m);
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToast(""), 3800);
  }, []);
  const close = useCallback(() => {
    openAt.current = -1;
    setMenu(false);
    setSheet(-1);
    const card = cards.current[shown.current];
    shown.current = -1;
    card?.querySelector("[data-body]")?.scrollTo(0, 0);
    if (card?.contains(document.activeElement))
      card.querySelector<HTMLElement>("[data-more]")?.focus({ preventScroll: true });
    // offsetParent: the menu button only exists on phones
    if (document.activeElement?.closest("nav ol") && menuBtn.current?.offsetParent)
      menuBtn.current?.focus({ preventScroll: true });
  }, []);
  const go = useCallback(
    (i: number, focus = false) => {
      close();
      aim.current = { i, t: performance.now(), focus };
      tl.current?.goTo(i / LAST);
    },
    [close],
  );

  useEffect(() => {
    if (!hasWebGL()) {
      setFlat(true);
      return;
    }
    let dead = false,
      cur = 0;
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 6 }),
      sd = createSound("v16-sound", 0.5);
    tl.current = line;
    snd.current = sd;
    const layout = (step: number) => {
      const at = reduced ? Math.round(step) : step;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = at - i,
          k = smooth(span(Math.abs(d), 0.3, 0.46));
        el.style.opacity = String(1 - k);
        el.style.visibility = k > 0.995 ? "hidden" : "visible";
        el.style.transform = `translate3d(0,${Math.sign(d) * k * 46}px,0) rotate(${Math.sign(d) * k * -2.5}deg)`;
        el.style.pointerEvents = k < 0.4 ? "auto" : "none";
      });
      bug.current?.style.setProperty("--p", String(clamp(step / LAST)));
      const n = Math.round(step);
      if (n !== cur) {
        cur = n;
        setNow(n);
        // after an arrow key the next Tab continues on the card that has just arrived
        if (aim.current.focus && aim.current.i === n) {
          aim.current.focus = false;
          cards.current[n]?.focus({ preventScroll: true });
        }
      }
      if (openAt.current >= 0 && Math.abs(line.target * LAST - openAt.current) > 0.12) close();
    };
    // The track is measured in screen heights, so a new window size moves every stop. Stay at the one being read.
    // A phone toolbar folding away changes the height a little too: leave that alone, it happens in mid-swipe.
    const coarse = matchMedia("(pointer: coarse)").matches;
    let range = 0,
      wide = innerWidth;
    const holdPlace = () => {
      if ((visualViewport?.scale ?? 1) > 1.01) return; // zoomed in with two fingers: the page itself has not changed size
      const now = document.documentElement.scrollHeight - innerHeight;
      if (now === range) return;
      if (range && !(coarse && innerWidth === wide && Math.abs(now - range) < 140))
        scrollTo({ top: line.target * now, behavior: "instant" });
      range = now;
      wide = innerWidth;
    };
    const stop = startLoop((dt, t) => {
      holdPlace();
      const step = line.update(dt) * LAST;
      layout(step);
      engine.current?.frame(step, dt, t);
    });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const from =
          performance.now() - aim.current.t < 1500 ? aim.current.i : Math.round(line.target * LAST);
        go(clamp(from + (e.key === "ArrowRight" ? 1 : -1), 0, LAST), true);
      }
    };
    addEventListener("keydown", key);
    void (async () => {
      try {
        const [{ createEngine }] = await Promise.all([import("./scene"), document.fonts.ready]);
        if (dead || !root.current || !canvas.current) return;
        const cs = getComputedStyle(root.current),
          f: [string, string] = [cs.getPropertyValue("--goudy"), cs.getPropertyValue("--karla")];
        await Promise.all(
          [`400 40px ${f[0]}`, `700 40px ${f[1]}`].map((x) => document.fonts.load(x).catch(() => null)),
        );
        if (dead) return;
        const e = await createEngine(canvas.current, {
          fonts: f,
          reduced,
          sound: sd,
          say,
          years: YEARS,
          onAcorn: setAcorns,
        });
        if (dead) return e.dispose();
        e.frame(line.progress * LAST, 0, 0);
        engine.current = e;
        (canvas.current as HTMLCanvasElement & { tree?: Engine }).tree = e; // a handle for the tests
        setReady(true);
      } catch (e) {
        console.warn("3D scene unavailable", e);
        if (dead) return;
        // the page turns into plain cards: nothing left to steer
        stop();
        removeEventListener("keydown", key);
        setFlat(true);
      }
    })();
    // A card that cannot show everything gets a button that opens it wide.
    const fits = new ResizeObserver((list) => {
      for (const { target } of list) {
        const card = target.closest("section");
        if (card && !card.hasAttribute("data-open"))
          card.toggleAttribute("data-over", target.scrollHeight > target.clientHeight + 6);
      }
    });
    cards.current.forEach((c) => {
      const body = c?.querySelector("[data-body]");
      if (body) fits.observe(body);
    });
    return () => {
      dead = true;
      stop();
      fits.disconnect();
      removeEventListener("keydown", key);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
      clearTimeout(toastT.current);
      clearTimeout(copyT.current);
    };
  }, [close, go, say]);

  const open = (i: number) => {
    if (sheet === i) return close();
    openAt.current = (tl.current?.target ?? 0) * LAST;
    setMenu(false);
    shown.current = i;
    setSheet(i);
  };
  const toggleSound = () => {
    const v = !sound;
    snd.current?.setOn(v);
    setSound(v);
    if (v) snd.current?.tone(523, { dur: 0.4, gain: 0.2 });
  };
  const copy = (
    <button
      type="button"
      className={s.copy}
      onClick={async () => {
        const ok = await copyText(PERSON.email);
        setCopied(ok);
        if (ok) {
          snd.current?.tone(880, { dur: 0.12 });
          clearTimeout(copyT.current);
          copyT.current = window.setTimeout(() => setCopied(false), 1800);
        }
      }}
    >
      {copied ? "Copied" : "Copy email"}
    </button>
  );

  return (
    <div
      ref={root}
      data-variant="16"
      className={`${s.root} ${fonts}`}
      data-flat={flat || undefined}
      data-ready={ready || undefined}
    >
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <main className={s.main}>
          {panels(copy).map((p, i) => (
            <section
              key={STOPS[i]}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={s.card}
              tabIndex={-1}
              aria-label={STOPS[i]}
              data-open={sheet === i ? "" : undefined}
              style={{ opacity: i ? 0 : 1, visibility: i ? "hidden" : "visible" }}
            >
              <div className={s.body} data-body="">
                <div className={s.head}>{p.head}</div>
                <div className={s.more}>{p.more}</div>
              </div>
              {!flat && (
                <div className={s.play}>
                  <button type="button" disabled={!ready} onClick={() => engine.current?.poke(i)}>
                    {PLAY[i]}
                  </button>
                  <button
                    type="button"
                    data-more=""
                    className={s.read}
                    aria-expanded={sheet === i}
                    onClick={() => open(i)}
                  >
                    {sheet === i ? "Close" : p.label}
                  </button>
                </div>
              )}
            </section>
          ))}
        </main>
        {!flat && (
          <nav className={s.stem} aria-label="Places on the tree" data-open={menu || undefined}>
            <button
              ref={menuBtn}
              type="button"
              className={s.menuBtn}
              aria-expanded={menu}
              aria-label={`Places on the tree, now at ${STOPS[now]}`}
              onClick={() => {
                if (menu) return close();
                close();
                openAt.current = (tl.current?.target ?? 0) * LAST;
                setMenu(true);
              }}
            >
              <i aria-hidden="true" />
              {STOPS[now]}
            </button>
            <ol>
              {STOPS.map((n, i) => (
                <li key={n}>
                  <button type="button" aria-current={now === i ? "step" : undefined} onClick={() => go(i)}>
                    <span>{n}</span>
                    <i aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ol>
            <span ref={bug} className={s.bug} aria-hidden="true" />
          </nav>
        )}
        {!flat && (
          <div className={s.tools} role="group" aria-label="Play with the tree">
            <button type="button" disabled={!ready} onClick={() => engine.current?.shake()}>
              Shake<span> the tree</span>
            </button>
            <button type="button" disabled={!ready} onClick={() => engine.current?.acorn()}>
              <span>Drop an acorn</span>
              <em>Acorn</em>
              {acorns > 0 && <b>{Math.min(acorns, 10)}/10</b>}
            </button>
            <button type="button" aria-pressed={sound} onClick={toggleSound}>
              {sound ? "Sound on" : "Sound off"}
            </button>
            <p className={s.hint} data-first={now === 0 || undefined}>
              {HINT[now]}
            </p>
          </div>
        )}
        <p className={s.toast} role="status" data-show={toast ? "" : undefined}>
          {toast}
        </p>
      </div>
    </div>
  );
}
