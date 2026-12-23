"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as RPointer,
  type ReactNode,
} from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  HEADLINE_METRICS,
  PERSON,
  PROJECTS,
  SKILLS,
  role,
  type Role,
} from "../_shared/content";
import {
  clamp,
  copyText,
  createSound,
  hasWebGL,
  isTouch,
  lerp,
  prefersReducedMotion,
  smooth,
} from "../_shared/kit";
import { EXP, HEIGHT_VH, HOLD, LAST, depthAt, holdAt, metres } from "./journey";
import type { Engine } from "./scene/engine";
import s from "./v1.module.css";

const STOPS = [
  { short: "Earth", scale: "The whole Earth", about: "Introduction" },
  { short: "Coast", scale: "A subcontinent", about: "Delivo" },
  { short: "City", scale: "A city at dusk", about: "About and education" },
  { short: "Desk", scale: "A desk", about: "Tradyon" },
  { short: "Phone", scale: "A phone", about: "Akin" },
  { short: "Chip", scale: "A chip", about: "Projects" },
  { short: "Wire", scale: "Inside a wire", about: "Skills" },
  { short: "Atom", scale: "One atom", about: "Contact" },
];
const CITY_IDS = ["Delhi", "Mumbai", "New York", "Dubai"],
  LINK_IDS = ["Email", "Phone", "GitHub", "LinkedIn", "Resume"],
  PHONE_TABS = ["Events", "Ticket", "Map", "Alerts"];
const HREF: Record<string, string> = {
  Email: PERSON.emailHref,
  Phone: PERSON.phoneHref,
  GitHub: PERSON.github,
  LinkedIn: PERSON.linkedin,
  Resume: PERSON.resume,
};

function RoleCard({ r }: { r: Role }) {
  return (
    <>
      <h2>{r.company}</h2>
      <p className={s.meta}>
        <strong>{r.title}</strong>
        <span>
          {r.place}, {r.mode.toLowerCase()}
        </span>
        <span>
          <time dateTime={r.startISO}>{r.start}</time> to{" "}
          {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : r.end.toLowerCase()}
        </span>
      </p>
      <dl className={s.metrics}>
        {r.metrics.map((m) => (
          <div key={m.label}>
            <dt>{m.label}</dt>
            <dd>{m.value}</dd>
          </div>
        ))}
      </dl>
      <ul className={s.points} data-more="">
        {r.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <p className={s.stack} data-more="">
        {r.stack.join(", ")}
      </p>
    </>
  );
}

/** A surface that belongs to its world. On phones it shows the headline facts and opens into a sheet; wherever it is taller than its window it scrolls inside. */
function Card({
  i,
  side,
  cls,
  label,
  more,
  open,
  toggle,
  children,
}: {
  i: number;
  side: "l" | "r";
  cls: string;
  label: string;
  more?: [string, string];
  open?: boolean;
  toggle?: (i: number) => void;
  children: ReactNode;
}) {
  return (
    <section
      tabIndex={-1}
      data-card={i}
      data-side={side}
      data-open={open ? "" : undefined}
      className={`${s.card} ${cls}`}
      aria-label={label}
    >
      {more ? (
        <button
          type="button"
          className={s.toggle}
          aria-expanded={!!open}
          aria-controls={`v1-body-${i}`}
          aria-label={open ? `Close ${label}` : `${more[0]}${more[1]}`}
          onClick={() => toggle?.(i)}
        >
          {open ? "Close" : more[0]}
        </button>
      ) : null}
      <div id={`v1-body-${i}`} data-body="" className={s.body}>
        {children}
      </div>
    </section>
  );
}

export default function Zoom({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    cv = useRef<HTMLCanvasElement>(null),
    track = useRef<HTMLDivElement>(null),
    cursor = useRef<HTMLDivElement>(null),
    readout = useRef<HTMLSpanElement>(null),
    place = useRef<HTMLSpanElement>(null);
  const engine = useRef<Engine | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [stop, setStop] = useState(0),
    [proj, setProj] = useState<string>("fieldops"),
    [group, setGroup] = useState(""),
    [tab, setTab] = useState(0),
    [ptab, setPtab] = useState("Events"),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(false),
    [gl, setGl] = useState<"wait" | "on" | "off">("wait"),
    [falls, setFalls] = useState(0),
    [open, setOpen] = useState(-1);
  const sheet = useRef({ i: -1, y: 0 });
  const toggleCard = useCallback((i: number) => {
    const n = sheet.current.i === i ? -1 : i;
    sheet.current = { i: n, y: window.scrollY };
    setOpen(n);
    snd.current?.tone(n < 0 ? 520 : 320, { dur: 0.12, to: n < 0 ? 300 : 560 });
    if (n < 0) root.current?.querySelector(`[data-card="${i}"] [data-body]`)?.scrollTo(0, 0);
  }, []);
  // a card that is taller than its window says so: it fades at the cut edge and can be scrolled from the keyboard
  useEffect(() => {
    const bodies = Array.from(root.current!.querySelectorAll<HTMLElement>("[data-body]"));
    const fit = (b: HTMLElement) => {
      const over = b.scrollHeight > b.clientHeight + 7,
        end = b.scrollTop + b.clientHeight > b.scrollHeight - 6;
      b.toggleAttribute("data-over", over);
      b.toggleAttribute("data-end", over && end);
      if (over) b.tabIndex = 0;
      else b.removeAttribute("tabindex");
    };
    const all = () => bodies.forEach(fit),
      on = (e: Event) => fit(e.currentTarget as HTMLElement),
      ro = new ResizeObserver(all);
    bodies.forEach((b) => {
      ro.observe(b);
      b.addEventListener("scroll", on, { passive: true });
    });
    all();
    void document.fonts.ready.then(all);
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && sheet.current.i >= 0) toggleCard(sheet.current.i);
    };
    window.addEventListener("keydown", esc);
    return () => {
      ro.disconnect();
      window.removeEventListener("keydown", esc);
      bodies.forEach((b) => b.removeEventListener("scroll", on));
    };
  }, [open, proj, group, tab, toggleCard]);

  const copy = useCallback(async () => {
    if (await copyText(PERSON.email)) {
      setCopied(true);
      snd.current?.tone(740, { dur: 0.12 });
      snd.current?.tone(990, { dur: 0.2, delay: 0.09 });
      window.setTimeout(() => setCopied(false), 2200);
    }
  }, []);
  // after a jump the keyboard focus lands on the card that was asked for
  const want = useRef({ i: -1, until: 0 });
  const goTo = useCallback((i: number, instant = false) => {
    want.current = { i, until: performance.now() + 4000 };
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: HOLD(i) * max,
      behavior: instant || prefersReducedMotion() ? "instant" : "smooth",
    });
    if (instant) engine.current?.snap();
  }, []);

  useEffect(() => {
    let dead = false,
      raf = 0;
    const el = root.current!,
      st = stage.current!,
      sound = createSound("v1-sound", 0.45);
    snd.current = sound;
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    let cur = -1,
      loops = 0,
      prog = 0,
      page = document.documentElement.scrollHeight;
    const reduced = prefersReducedMotion();
    // turning the phone or resizing the window keeps the visitor at the same place in the zoom
    const turned = () => {
      const h = document.documentElement.scrollHeight;
      if (h === page) return;
      page = h;
      window.scrollTo({ top: prog * (h - window.innerHeight), behavior: "instant" });
    };
    window.addEventListener("resize", turned);
    const onFrame = (f: { depth: number; stop: number; progress: number; metres: number }) => {
      prog = f.progress;
      const sh = sheet.current;
      if (
        sh.i >= 0 &&
        (Math.abs(f.depth - sh.i) > 0.13 || Math.abs(window.scrollY - sh.y) > window.innerHeight * 0.3)
      )
        toggleCard(sh.i);
      if (f.stop !== cur) {
        cur = f.stop;
        el.dataset.stop = String(cur);
        setStop(cur);
        if (cur === LAST && ++loops) setFalls(loops);
      }
      cards.forEach((c, i) => {
        const r = f.depth - i,
          inn = clamp((r + 0.2) / 0.13),
          out = clamp((0.2 - r) / 0.11),
          a = Math.min(inn, out),
          on = a > 0.01;
        if (!on) {
          if (c.style.visibility !== "hidden") c.querySelector("[data-body]")?.scrollTo(0, 0);
          c.style.visibility = "hidden";
          c.style.opacity = "0";
          return;
        }
        c.style.visibility = "visible";
        c.style.opacity = String(a);
        c.style.pointerEvents = a > 0.6 ? "auto" : "none";
        const z = reduced
          ? 1
          : Math.pow(10, (Math.abs(r) < 0.075 ? 0 : (Math.abs(r) - 0.075) * Math.sign(r)) * 0.9);
        c.style.setProperty("--z", z.toFixed(4));
        if (want.current.i === i && a > 0.6) {
          if (performance.now() < want.current.until) c.focus({ preventScroll: true });
          want.current.i = -1;
        }
      });
      if (readout.current) readout.current.textContent = metres(f.metres);
      if (place.current) place.current.textContent = STOPS[f.stop % 8].scale;
      if (cursor.current)
        cursor.current.style.setProperty(
          "--at",
          (f.depth <= 7 ? f.depth / 7 : 1 - smooth((f.depth - 7) / 0.9)).toFixed(4),
        );
    };
    // the cards follow the scroll by themselves until the scene takes over, or for good without WebGL
    const run = () => {
      raf = requestAnimationFrame(run);
      const max = document.documentElement.scrollHeight - window.innerHeight,
        p = clamp(window.scrollY / max),
        d = depthAt(p),
        b = Math.min(LAST, Math.floor(d + 1e-6));
      onFrame({
        depth: d,
        stop: Math.round(d),
        progress: p,
        metres: Math.pow(10, lerp(EXP[b], EXP[Math.min(LAST, b + 1)], d - b)),
      });
    };
    run();
    const plain = () => setGl("off");
    const fail = (e: unknown) => {
      console.warn("scene unavailable", e);
      if (!dead) plain();
    };
    if (!hasWebGL()) plain();
    else
      void Promise.all([
        import("./scene/engine"),
        document.fonts.ready.then(() => {
          const f = getComputedStyle(el).getPropertyValue("--jost");
          return Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 40px ${f}`))).catch(
            () => null,
          );
        }),
      ])
        .then(([m]) => {
          if (dead) return;
          const tagEls: Record<string, HTMLElement> = {};
          el.querySelectorAll<HTMLElement>("[data-tag]").forEach((t) => {
            tagEls[t.dataset.tag!] = t;
          });
          engine.current = m.createEngine({
            canvas: cv.current!,
            stage: st,
            frames: Array.from(el.querySelectorAll<HTMLElement>("[data-frame]")),
            tagEls,
            onFrame,
            ctx: {
              font: getComputedStyle(el).getPropertyValue("--jost") || "sans-serif",
              touch: isTouch(),
              reduced,
              sfx: {
                tick: () => sound.tone(1900, { dur: 0.03, type: "square", gain: 0.05 }),
                pop: () => sound.tone(320, { dur: 0.12, to: 640, gain: 0.16 }),
                thud: () => {
                  sound.tone(130, { dur: 0.16, to: 60, gain: 0.35 });
                  sound.noise({ dur: 0.06, freq: 700, gain: 0.12 });
                },
                whoosh: () => sound.noise({ dur: 0.3, freq: 500, to: 2400, gain: 0.12 }),
                ping: (f = 520) => sound.tone(f, { dur: 0.5, gain: 0.12 }),
              },
              emit: (t, v) => {
                if (t === "project") setProj(v);
                if (t === "skill") setGroup(v);
                if (t === "phone") setPtab(v);
                if (t === "link") {
                  const h = HREF[v];
                  if (v === "Email") void copy();
                  else if (h.startsWith("tel:")) window.location.href = h;
                  else window.open(h, "_blank", "noopener");
                }
              },
            },
          });
          const made = engine.current;
          (cv.current as HTMLCanvasElement & { probe?: Engine["probe"] }).probe = made.probe;
          return made.ready.then(() => {
            if (dead) return;
            cancelAnimationFrame(raf);
            setGl("on");
          });
        })
        .catch(fail);
    return () => {
      dead = true;
      window.removeEventListener("resize", turned);
      cancelAnimationFrame(raf);
      engine.current?.dispose();
      engine.current = null;
      sound.dispose();
    };
  }, [copy, toggleCard]);

  // ruler: drag anywhere on it to zoom; a press on a name counts as a drag only once it has really moved
  const drag = useRef<{ x: number; y: number; on: boolean } | null>(null);
  const rule = (e: RPointer) => {
    const r = track.current!.getBoundingClientRect(),
      wide = r.width > r.height,
      u = clamp(wide ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height),
      d = clamp(u * 8 - 0.5, 0, 7),
      i = Math.min(6, Math.floor(d)),
      k = d - i,
      p = HOLD(i) + (HOLD(i + 1) - HOLD(i)) * k;
    window.scrollTo({
      top: p * (document.documentElement.scrollHeight - window.innerHeight),
      behavior: "instant",
    });
  };
  const toggle = () => {
    const v = !sound;
    snd.current?.setOn(v);
    setSound(v);
    if (v) snd.current?.tone(520, { dur: 0.3, to: 780 });
  };
  const pick = (id: string) => {
    setProj(id);
    engine.current?.select(5, id);
  };

  return (
    <div
      ref={root}
      data-variant="1"
      data-stop="0"
      data-gl={gl}
      className={`${s.root} ${fonts}`}
      style={{ height: `${HEIGHT_VH}vh` } as CSSProperties}
    >
      <style>{`html:has([data-variant="1"]),html:has([data-variant="1"]) body{background:#0b1030}`}</style>
      <noscript>
        <style>{`[data-variant="1"]{height:auto!important;background:#f3ead7}[data-variant="1"] [data-stage]{position:static!important;height:auto!important}[data-variant="1"] [data-card]{position:static!important;visibility:visible!important;opacity:1!important;margin:24px auto!important;transform:none!important}[data-variant="1"] [data-card],[data-variant="1"] [data-body]{max-height:none!important;height:auto!important;overflow:visible!important}[data-variant="1"] [data-more]{display:block!important}[data-variant="1"] [data-card]>button{display:none!important}`}</style>
      </noscript>
      <div ref={stage} className={s.stage} data-stage="">
        <canvas ref={cv} className={s.canvas} aria-hidden="true" />
        <div className={s.hud} aria-hidden="true">
          {[0, 1].map((i) => (
            <div key={i} data-frame={i} className={s.frame}>
              <i />
              <i />
              <i />
              <i />
            </div>
          ))}
        </div>
        {CITY_IDS.map((c) => (
          <button
            key={c}
            type="button"
            data-tag={c}
            className={s.tag}
            tabIndex={stop % 8 === 0 ? 0 : -1}
            onClick={() => engine.current?.select(0, c)}
          >
            <span>{c}</span>
          </button>
        ))}
        {LINK_IDS.map((c) => (
          <a
            key={c}
            href={HREF[c]}
            data-tag={c}
            className={`${s.tag} ${s.tagInk}`}
            tabIndex={-1}
            aria-hidden="true"
            {...(HREF[c].startsWith("http") || c === "Resume" ? { target: "_blank", rel: "noopener" } : {})}
          >
            <span>{c}</span>
          </a>
        ))}

        <main>
          <Card i={0} side="l" cls={s.orbit} label="Introduction">
            <h1>{PERSON.name}</h1>
            <p className={s.lead}>{PERSON.headline}</p>
            <p>{PERSON.summary}</p>
            <p className={s.avail}>{PERSON.availability}</p>
            <div className={s.row}>
              <button type="button" className={s.go} onClick={() => goTo(1)}>
                Scroll to fall in
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                  <circle cx="12" cy="12" r="2.4" />
                </svg>
              </button>
              <button type="button" className={s.ghost} onClick={() => goTo(7)}>
                Contact
              </button>
            </div>
            <p className={s.hint}>
              Drag the globe to spin it. <span>The pins are the four cities with Akin events.</span>
            </p>
          </Card>
          <Card
            i={1}
            side="r"
            cls={s.chart}
            label="Delivo"
            more={["Read what I built", " at Delivo"]}
            open={open === 1}
            toggle={toggleCard}
          >
            <RoleCard r={role("delivo")} />
            <p className={s.hint}>Press a depot to send out a batch of parcels.</p>
          </Card>
          <Card
            i={2}
            side="l"
            cls={s.sign}
            label="About and education"
            more={["Read it all", " about me"]}
            open={open === 2}
            toggle={toggleCard}
          >
            <h2>{PERSON.location}</h2>
            <div className={s.tabs} role="group" aria-label="About">
              {["About", "What I do", "Education"].map((t, i) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tab === i}
                  onClick={() => {
                    setTab(i);
                    snd.current?.tone(320, { dur: 0.1, to: 560 });
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
            <div hidden={tab !== 0} className={s.pane}>
              <div className={s.paras}>
                {ABOUT.map((a, i) => (
                  <p key={a} data-more={i ? "" : undefined}>
                    {a}
                  </p>
                ))}
              </div>
            </div>
            <dl hidden={tab !== 1} className={`${s.pane} ${s.caps}`}>
              {CAPABILITIES.map((c) => (
                <div key={c.id}>
                  <dt>{c.title}</dt>
                  <dd data-more="">{c.body}</dd>
                </div>
              ))}
            </dl>
            <div hidden={tab !== 2} className={s.pane}>
              <h3>{EDUCATION.school}</h3>
              <p>{EDUCATION.degree}</p>
              <p>
                {EDUCATION.place}, {EDUCATION.years}
              </p>
              <ul className={s.nums}>
                {HEADLINE_METRICS.slice(0, 2).map((m) => (
                  <li key={m.label}>
                    <b>{m.value}</b> {m.label}
                  </li>
                ))}
              </ul>
            </div>
            <p className={s.hint}>Press the palace or the rooftops. Pull a kite.</p>
          </Card>
          <Card
            i={3}
            side="r"
            cls={s.paper}
            label="Tradyon"
            more={["Read what I built", " at Tradyon"]}
            open={open === 3}
            toggle={toggleCard}
          >
            <RoleCard r={role("tradyon")} />
            <p className={s.hint}>Slide things around the desk. Click the laptop for another chart.</p>
          </Card>
          <Card
            i={4}
            side="l"
            cls={s.app}
            label="Akin"
            more={["Read what I built", " at Akin"]}
            open={open === 4}
            toggle={toggleCard}
          >
            <RoleCard r={role("akin")} />
            <div className={s.tabs} role="group" aria-label="Phone screen">
              {PHONE_TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={ptab === t}
                  onClick={() => engine.current?.select(4, t)}
                >
                  {t}
                </button>
              ))}
            </div>
          </Card>
          <Card
            i={5}
            side="r"
            cls={s.die}
            label="Projects"
            more={["Read the project", ""]}
            open={open === 5}
            toggle={toggleCard}
          >
            <h2>Projects</h2>
            <div className={s.tabs} role="group" aria-label="Choose a project">
              {PROJECTS.map((p) => (
                <button key={p.id} type="button" aria-pressed={proj === p.id} onClick={() => pick(p.id)}>
                  {p.short}
                </button>
              ))}
            </div>
            {PROJECTS.map((p) => (
              <article key={p.id} hidden={proj !== p.id} className={s.pane}>
                <h3>{p.title}</h3>
                <p className={s.meta}>
                  <strong>{p.client}</strong>
                  <span>{p.role}</span>
                  {p.year ? <span>{p.year}</span> : null}
                </p>
                <p className={s.big}>
                  <b>{p.metric.value}</b>
                  <span>{p.metric.label}</span>
                </p>
                <p className={s.sum} data-more="">
                  {p.summary}
                </p>
                <ul className={s.points} data-more="">
                  {p.points.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <p className={s.stack} data-more="">
                  {p.stack.join(", ")}
                </p>
              </article>
            ))}
          </Card>
          <Card
            i={6}
            side="l"
            cls={s.spool}
            label="Skills"
            more={["See all skills", ""]}
            open={open === 6}
            toggle={toggleCard}
          >
            <h2>Skills</h2>
            <div className={s.groups} data-any={group ? "" : undefined}>
              {SKILLS.map((g) => (
                <div
                  key={g.id}
                  data-dim={group && group !== g.id ? "" : undefined}
                  data-pick={group === g.id ? "" : undefined}
                  data-g={g.id}
                >
                  <h3>
                    <button
                      type="button"
                      aria-pressed={group === g.id}
                      onClick={() => {
                        if (engine.current) engine.current.select(6, g.id);
                        else setGroup((v) => (v === g.id ? "" : g.id));
                      }}
                    >
                      <i aria-hidden="true" />
                      {g.title}
                    </button>
                  </h3>
                  <ul>
                    {g.items.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className={s.hint}>Flick the packets. Press a heading to pick out its signals.</p>
          </Card>
          <Card i={7} side="r" cls={s.field} label="Contact">
            <h2>Contact</h2>
            <p className={s.avail}>{PERSON.availability}</p>
            <div className={s.mail}>
              <a href={PERSON.emailHref}>{PERSON.email}</a>
              <button type="button" onClick={copy}>
                {copied ? "Copied" : "Copy email"}
              </button>
            </div>
            <ul className={s.links}>
              <li>
                <a href={PERSON.phoneHref}>
                  Phone <span>{PERSON.phone}</span>
                </a>
              </li>
              <li>
                <a href={PERSON.github} target="_blank" rel="noopener">
                  GitHub <span>{PERSON.githubLabel}</span>
                </a>
              </li>
              <li>
                <a href={PERSON.linkedin} target="_blank" rel="noopener">
                  LinkedIn <span>{PERSON.linkedinLabel}</span>
                </a>
              </li>
              <li>
                <a href={PERSON.resume} target="_blank" rel="noopener">
                  Resume <span>PDF</span>
                </a>
              </li>
            </ul>
            <p className={s.hint}>Drag an electron and let go. There is something inside the nucleus.</p>
          </Card>
          <Card i={8} side="l" cls={s.orbit} label="Back at the start">
            <h2>You are back where you started.</h2>
            <p className={s.lead}>
              Inside the atom there was an Earth
              {falls > 1 ? `. You have now fallen through ${falls} times` : ""}.
            </p>
            <div className={s.row}>
              <button type="button" className={s.go} onClick={() => goTo(0, true)}>
                Fall in again
              </button>
              <a className={s.ghost} href={PERSON.emailHref}>
                Email Uday
              </a>
            </div>
          </Card>
        </main>

        <nav className={s.ruler} aria-label="Scales">
          <div
            ref={track}
            className={s.track}
            onPointerDown={(e) => {
              if (!e.isPrimary || e.button) return;
              const on = !(e.target as HTMLElement).closest("button");
              drag.current = { x: e.clientX, y: e.clientY, on };
              if (on) {
                e.currentTarget.setPointerCapture(e.pointerId);
                rule(e);
              }
            }}
            onPointerMove={(e) => {
              const g = drag.current;
              if (!g || !e.isPrimary || !e.buttons) return;
              if (!g.on) {
                if (Math.hypot(e.clientX - g.x, e.clientY - g.y) <= (e.pointerType === "touch" ? 9 : 4))
                  return;
                g.on = true;
                e.currentTarget.setPointerCapture(e.pointerId);
              }
              rule(e);
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          >
            {STOPS.map((x, i) => (
              <button
                key={x.short}
                type="button"
                aria-current={stop % 8 === i ? "step" : undefined}
                aria-label={`${x.about}: ${x.scale.toLowerCase()}${x.scale.toLowerCase().includes(x.short.toLowerCase()) ? "" : `, ${x.short.toLowerCase()}`}`}
                onClick={() => goTo(i)}
              >
                <span>{x.short}</span>
              </button>
            ))}
            <div ref={cursor} className={s.cursor}>
              <div className={s.read} data-read="">
                <span ref={readout}>10,000 km</span>
                <span ref={place}>The whole Earth</span>
              </div>
            </div>
          </div>
        </nav>
        <button type="button" className={s.sound} aria-pressed={sound} onClick={toggle}>
          {sound ? "Sound on" : "Sound off"}
        </button>
      </div>
    </div>
  );
}
