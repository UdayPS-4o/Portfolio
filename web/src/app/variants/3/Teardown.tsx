"use client";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ABOUT,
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
  createScrollTimeline,
  createSound,
  hasWebGL,
  lerp,
  prefersReducedMotion,
  smooth,
  span,
  startLoop,
} from "../_shared/kit";
import type { Region, Scene3 } from "./scene";
import { LOW, NAV, STACK, STOPS, TOTAL, stopFrac } from "./stops";
import s from "./v3.module.css";

const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a),
    y = p(b);
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], k))).join(",")})`;
};
const jump = (id: string) => {
  const max = document.documentElement.scrollHeight - innerHeight;
  window.scrollTo({ top: stopFrac(id) * max, behavior: prefersReducedMotion() ? "auto" : "smooth" });
};
const near0 = (p: number, id: string) => Math.abs(p - stopFrac(id)) * TOTAL < 0.25;

const ICONS: ReactNode[] = [
  <rect key="a" x="7" y="3" width="10" height="18" rx="2.5" />,
  <path key="b" d="M8 3h9l-1 18H7z" />,
  <g key="c">
    <rect x="6" y="4" width="12" height="16" rx="1.5" />
    <path d="M9 8h6M9 11.500h4" />
  </g>,
  <g key="d">
    <rect x="4" y="8" width="15" height="8" rx="1.5" />
    <path d="M21 10.500v3M8 8v8M12 8v8" />
  </g>,
  <path key="e" d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.500v3" />,
  <g key="f">
    <rect x="7" y="7" width="10" height="10" rx="1" />
    <path d="M10 7V4M14 7V4M10 20v-3M14 20v-3M7 10H4M7 14H4M20 10h-3M20 14h-3" />
  </g>,
  <g key="g">
    <rect x="3" y="5" width="18" height="14" rx="1.5" />
    <path d="M12 5v14M3 12h18" />
  </g>,
  <g key="h">
    <rect x="7" y="3" width="10" height="18" rx="2.500" />
    <circle cx="14" cy="6.500" r="1.200" />
  </g>,
];

function CopyMail({ copied, onCopy }: { copied: boolean; onCopy: () => void }) {
  return (
    <button type="button" className={s.btn} onClick={onCopy}>
      <span className={copied ? s.tick : s.copyIcon} aria-hidden="true" />
      {copied ? "Copied" : "Copy email"}
    </button>
  );
}

/**
 * On phones the long text folds away so the part gets the room. Open, the panel becomes a sheet that scrolls inside;
 * the button, Escape or scrolling on closes it. On wide screens the text is always open and the button is not there.
 */
function Fold({
  label,
  onFold,
  peek,
  children,
}: {
  label: string;
  onFold: () => void;
  /** tall phones show the first paragraph */ peek?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = box.current?.closest<HTMLElement>("[data-stop]");
    if (!panel) return;
    panel.toggleAttribute("data-open", open);
    if (!open) panel.scrollTop = 0;
    onFold();
    if (!open) return;
    const from = scrollY;
    const go = () => {
      if (Math.abs(scrollY - from) > innerHeight * 0.12) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    addEventListener("scroll", go, { passive: true });
    addEventListener("keydown", esc);
    return () => {
      removeEventListener("scroll", go);
      removeEventListener("keydown", esc);
    };
  }, [open, onFold]);
  return (
    <>
      <div ref={box} id={id} className={`${s.fold} ${open ? s.open : ""} ${peek ? s.peek : ""}`}>
        {children}
      </div>
      <div className={s.foot}>
        <button
          type="button"
          className={s.more}
          aria-expanded={open}
          aria-controls={id}
          aria-label={open ? "Show less, the text is above this button" : undefined}
          onClick={() => setOpen(!open)}
        >
          <span aria-hidden="true" />
          {open ? "Show less" : label}
        </button>
      </div>
    </>
  );
}

function RoleText({ r, onFold }: { r: Role; onFold: () => void }) {
  return (
    <>
      <p className={s.when}>
        {r.title}, {r.place} ({r.mode.toLowerCase()}).{" "}
        <span>
          {r.start} to {r.end}
        </span>
      </p>
      <h2 className={s.h2}>{r.company}</h2>
      <p className={s.lede}>{r.line}</p>
      <dl className={s.metrics}>
        {r.metrics.map((m) => (
          <div key={m.label}>
            <dt>{m.label}</dt>
            <dd>{m.value}</dd>
          </div>
        ))}
      </dl>
      <Fold label="Read what I built" onFold={onFold}>
        <ul className={s.points}>
          {r.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <p className={s.stack}>{r.stack.join(", ")}</p>
      </Fold>
    </>
  );
}

export default function Teardown({ fontClass }: { fontClass: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    slider = useRef<HTMLInputElement>(null),
    gap = useRef<HTMLOutputElement>(null);
  const co = useRef<SVGSVGElement>(null),
    labels = useRef<HTMLDivElement>(null),
    h1 = useRef<HTMLHeadingElement>(null);
  const scene = useRef<Scene3 | null>(null);
  const snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [on, setOn] = useState(false),
    [copied, setCopied] = useState(false),
    [egg, setEgg] = useState(false),
    [cur, setCur] = useState(0),
    [ready, setReady] = useState(false),
    [gl, setGl] = useState(true),
    [say, setSay] = useState("");
  const copy = useCallback(async () => {
    if (await copyText(PERSON.email)) {
      setCopied(true);
      snd.current?.tone(880, { dur: 0.12, type: "triangle" });
      setTimeout(() => setCopied(false), 1800);
    }
  }, []);

  /** where the reader asked to go: the heading there takes the focus on arrival */ const arrive = useRef({
    id: "",
    until: 0,
  });
  const refit = useCallback(() => scene.current?.refit(), []);

  useEffect(() => {
    const el = root.current!;
    const reduced = prefersReducedMotion();
    const tl = createScrollTimeline({ lambda: 7 });
    const sound = createSound("v3-sound");
    snd.current = sound;
    const secs = STOPS.map((q) => el.querySelector<HTMLElement>(`[data-stop="${q.id}"]`)!);
    let regs: Region[] = [];
    let dead = false;
    const words = Array.from(h1.current!.querySelectorAll<HTMLElement>("span"));
    const stage = el.querySelector<HTMLElement>("[data-stage]")!,
      floorEl = el.querySelector<HTMLElement>("[data-floor]")!;
    const stackQ = matchMedia(STACK),
      lowQ = matchMedia(LOW);
    const measure = (): Region[] => {
      const W = stage.clientWidth,
        H = stage.clientHeight,
        mob = stackQ.matches,
        low = lowQ.matches;
      const floor = floorEl.offsetTop + floorEl.offsetHeight; // the part of the stage that is in view while the browser bars show
      regs = STOPS.map((q, i) => {
        const b = secs[i];
        if (low && b.scrollHeight > b.clientHeight + 4) b.tabIndex = 0;
        else b.removeAttribute("tabindex");
        const x = b.offsetLeft,
          y = b.offsetTop,
          w = b.offsetWidth,
          h = b.offsetHeight;
        if (mob) {
          const top = i === 0 ? h1.current!.offsetTop + h1.current!.offsetHeight + 4 : 64,
            bot = y - (i === 0 ? 10 : 18);
          return {
            cx: i === 0 ? 0.4 : 0.5,
            cy: (top + bot) / 2 / H,
            fw: 0.9,
            fh: Math.max(0.2, (bot - top) / H),
          };
        }
        const cy = low ? (floor - 56) / 2 / H : (0.47 * floor) / H,
          fh = low ? (floor - 84) / H : (0.84 * floor) / H;
        if (q.side === 0) return { cx: 0.5, cy, fw: low ? 0.205 : 0.253, fh };
        const l = q.side > 0 ? x + w + 36 : 24,
          r = q.side > 0 ? W - 84 : x - 36;
        return { cx: (l + r) / 2 / W, cy, fw: (r - l) / W, fh };
      });
      return regs;
    };
    measure();
    let last = -1;
    let expBusy = 0;
    let paper = "";
    const seen = secs.map(() => true);
    const page = document.documentElement;
    const sl = slider.current!;
    let want: number | null = null;
    /* moved before the model was there */ const onSl = () => {
      const x = +sl.value / 100;
      if (scene.current) scene.current.setExplode(x);
      else want = x;
      expBusy = 1;
    };
    sl.addEventListener("input", onSl);
    // the page is measured in screens: after turning the phone, go back to the same stop instead of the same pixel
    let long = page.scrollHeight;
    const onRs = () => {
      measure();
      if (page.scrollHeight !== long) {
        long = page.scrollHeight;
        window.scrollTo({ top: tl.target * (long - innerHeight), behavior: "instant" });
      }
    };
    if (!hasWebGL()) setGl(false);
    addEventListener("resize", onRs);

    const stop = startLoop((dt, t) => {
      const p = tl.update(dt),
        a = p * TOTAL;
      let i = 0;
      while (i < STOPS.length - 2 && a >= STOPS[i + 1].at) i++;
      const A = STOPS[i],
        B = STOPS[i + 1],
        k = clamp((a - A.at) / (B.at - A.at)),
        ke = reduced ? (k < 0.5 ? 0 : 1) : smooth(span(k, 0.3, 0.7));
      const pn = mix(A.paper, B.paper, ke);
      if (pn !== paper) {
        paper = pn;
        el.style.setProperty("--paper", pn);
        page.style.backgroundColor = pn;
      }
      el.style.setProperty("--ink", ke < 0.5 ? A.ink : B.ink);
      el.style.setProperty("--inv", ke < 0.5 ? A.paper : B.paper);
      el.style.setProperty(
        "--glow",
        lerp(A.ink === "#17191c" ? 0.5 : 0.1, B.ink === "#17191c" ? 0.5 : 0.1, ke).toFixed(3),
      );
      secs.forEach((b, n) => {
        const v =
          n === i
            ? reduced
              ? +(k < 0.5)
              : 1 - smooth(span(k, 0.3, 0.46))
            : n === i + 1
              ? reduced
                ? +(k >= 0.5)
                : smooth(stackQ.matches ? span(k, 0.58, 0.74) : span(k, 0.52, 0.7))
              : 0;
        const vis = v > 0.01;
        if (vis !== seen[n]) {
          seen[n] = vis;
          if (!vis) b.scrollTop = 0;
        }
        b.style.visibility = vis ? "visible" : "hidden";
        b.style.opacity = v.toFixed(3);
        if (!reduced) {
          const dir = n === i ? -1 : 1;
          b.style.transform = `perspective(1100px) translate3d(0,0,${((1 - v) * dir * -220).toFixed(1)}px) rotateY(${((1 - v) * dir * (STOPS[n].side >= 0 ? 10 : -10)).toFixed(2)}deg)`;
        }
      });
      const go = arrive.current;
      if (go.id && performance.now() < go.until) {
        const n = STOPS.findIndex((q) => q.id === go.id),
          at = document.activeElement;
        if (near0(p, go.id) && Math.abs(tl.velocity) < 0.02 && secs[n].style.visibility === "visible") {
          go.id = "";
          if (!at || at === document.body || at.closest("[data-stop]")) {
            const h = secs[n].querySelector<HTMLElement>("h2, h3") ?? h1.current!;
            h.tabIndex = -1;
            h.focus({ preventScroll: true });
          }
        }
      }
      const hv = clamp(a / 0.6);
      h1.current!.style.visibility = hv < 1 ? "visible" : "hidden";
      h1.current!.style.opacity = (1 - smooth(span(hv, 0.45, 1))).toFixed(3);
      if (!reduced)
        words.forEach((w, n) => {
          w.style.transform = `translate3d(${((n % 2 ? 1 : -1) * smooth(hv) * 26).toFixed(2)}vw,0,0)`;
        });
      const near = k < 0.5 ? i : i + 1;
      if (near !== last) {
        last = near;
        setEgg(false);
        const id = STOPS[near].id;
        const ni = id.startsWith("project") ? 5 : id === "ringing" ? 7 : NAV.findIndex((q) => q.id === id);
        setCur(ni);
      }
      const sc = scene.current;
      if (sc) {
        sc.frame(dt, t, p, tl.velocity);
        if (want !== null) {
          sc.setExplode(want);
          want = null;
        }
        if (document.activeElement !== sl || Math.abs(tl.velocity) > 0.002) expBusy = 0;
        if (!expBusy) sl.value = String(Math.round(sc.explode * 100));
        sl.style.setProperty("--v", String(sc.explode));
        if (gap.current) gap.current.textContent = `${(sc.explode * 38.4).toFixed(2)} mm`;
      }
    });

    (async () => {
      if (!hasWebGL()) return;
      const cs = getComputedStyle(el);
      const sans = cs.getPropertyValue("--v3-sans").trim() || "sans-serif",
        mono = cs.getPropertyValue("--v3-mono").trim() || "monospace";
      // the screen and stickers are drawn with the page's fonts; after four seconds the system font is fine
      const fonts = Promise.all([
        document.fonts.load(`800 40px ${sans.split(",")[0]}`),
        document.fonts.load(`500 40px ${mono.split(",")[0]}`),
      ])
        .then(() => document.fonts.ready)
        .catch(() => {});
      const poly = Array.from(co.current!.querySelectorAll("polyline")),
        dots = Array.from(co.current!.querySelectorAll("circle")),
        labs = Array.from(labels.current!.children) as HTMLElement[];
      try {
        const mod = await import("./scene");
        await Promise.race([fonts, new Promise((r) => setTimeout(r, 4000))]);
        if (dead) return;
        measure();
        const made = mod.createScene({
          canvas: canvas.current!,
          sans,
          mono,
          reduced,
          sound,
          regions: measure,
          goTo: jump,
          onEgg: () => setEgg(true),
          onSkill: setSay,
          onScrews: () => {},
          callouts: poly.map((g, n) => ({ g, dot: dots[n], label: labs[n] })),
        });
        await made.ready;
        if (dead) return made.dispose();
        scene.current = made;
        setReady(true);
      } catch (e) {
        console.warn("Teardown: 3D view unavailable", e);
        setGl(false);
      }
    })();
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setEgg(false);
    };
    addEventListener("keydown", esc);
    return () => {
      dead = true;
      stop();
      page.style.backgroundColor = "";
      sl.removeEventListener("input", onSl);
      removeEventListener("resize", onRs);
      removeEventListener("keydown", esc);
      scene.current?.dispose();
      scene.current = null;
      sound.dispose();
    };
  }, []);

  const open = (id: string) => {
    arrive.current = { id, until: performance.now() + 4000 };
    jump(id);
  };
  const toggle = () => {
    const v = !on;
    snd.current?.setOn(v);
    setOn(v);
    if (v) snd.current?.tone(660, { dur: 0.15, type: "triangle", delay: 0.05 });
  };
  const box = (id: string) => ({
    "data-stop": id,
    className: `${s.panel} ${(STOPS.find((q) => q.id === id)?.side ?? 1) >= 0 ? s.left : s.right}`,
  });
  const founding = HEADLINE_METRICS.slice(0, 2);

  return (
    <div
      ref={root}
      data-variant="3"
      className={`${s.root} ${fontClass}`}
      style={{ height: `${TOTAL * 100 + 100}vh` }}
    >
      <noscript>
        <style>{`[data-stop]{position:static!important;visibility:visible!important;opacity:1!important;width:auto!important;margin:40px 24px}[data-tool]{display:none!important}[data-stage]{position:static!important;height:auto!important;overflow:visible!important}`}</style>
      </noscript>
      <main className={s.stage} data-stage="">
        <h1 ref={h1} className={s.name}>
          {PERSON.name.split(" ").map((w, i) => (
            <span key={w}>
              {w}
              {i < 3 ? " " : ""}
            </span>
          ))}
        </h1>
        <canvas ref={canvas} className={`${s.canvas} ${ready ? s.on : ""}`} aria-hidden="true" />
        <svg ref={co} className={s.lines} aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <polyline />
              <circle r="3.5" />
            </g>
          ))}
        </svg>
        <div ref={labels} className={s.labels} aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} />
          ))}
        </div>

        <section data-stop="phone" className={`${s.panel} ${s.hero}`} aria-label="Introduction">
          <p className={s.headline}>{PERSON.headline}</p>
          <div>
            <Fold label="Read my summary" onFold={refit} peek>
              <p className={s.summary}>{PERSON.summary}</p>
            </Fold>
            <p className={s.cue}>
              <span className={s.driver} aria-hidden="true" />
              Scroll to take it apart.{gl ? " Drag to turn it." : ""}
            </p>
          </div>
        </section>

        <section {...box("about")} aria-labelledby="v3-about">
          <h2 id="v3-about" className={s.h2}>
            I open things up to see how they work
          </h2>
          <Fold label="Read about me" onFold={refit} peek>
            {ABOUT.map((q) => (
              <p key={q} className={s.body}>
                {q}
              </p>
            ))}
          </Fold>
          <dl className={s.metrics}>
            {founding.map((m) => (
              <div key={m.label}>
                <dt>{m.label}</dt>
                <dd>{m.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section {...box("akin")} aria-label="Akin">
          <RoleText r={role("akin")} onFold={refit} />
        </section>
        <section {...box("delivo")} aria-label="Delivo">
          <RoleText r={role("delivo")} onFold={refit} />
        </section>
        <section {...box("tradyon")} aria-label="Tradyon">
          <RoleText r={role("tradyon")} onFold={refit} />
        </section>

        <section {...box("projects")} aria-labelledby="v3-projects">
          <h2 id="v3-projects" className={s.h2}>
            Five chips, five projects
          </h2>
          <ul className={s.index}>
            {PROJECTS.map((p) => (
              <li key={p.id}>
                <button type="button" onClick={() => open(`project-${p.id}`)}>
                  <b>{p.title}</b>
                  <span>{p.client}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        {PROJECTS.map((p) => (
          <section
            key={p.id}
            data-stop={`project-${p.id}`}
            className={`${box(`project-${p.id}`).className} ${s.card}`}
            aria-label={p.title}
          >
            <p className={s.when}>
              {p.client}
              {p.year ? `, ${p.year}` : ""}. <span>{p.role}</span>
            </p>
            <h3 className={s.h3}>{p.title}</h3>
            <p className={s.lede}>{p.tagline}</p>
            <p className={s.one}>
              <b>{p.metric.value}</b> {p.metric.label}
            </p>
            <Fold label="Read what I built" onFold={refit}>
              <p className={`${s.body} ${s.sum}`}>{p.summary}</p>
              <ul className={s.points}>
                {p.points.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
              <p className={s.stack}>{p.stack.join(", ")}</p>
            </Fold>
          </section>
        ))}

        <section
          data-stop="skills"
          className={`${s.panel} ${s.right} ${s.skills}`}
          aria-labelledby="v3-skills"
        >
          <h2 id="v3-skills" className={s.h2}>
            Everything on the bench
          </h2>
          <p className={s.brief}>{SKILLS.map((g) => g.title).join(", ")}</p>
          <Fold label="Read every skill" onFold={refit}>
            {SKILLS.map((g) => (
              <div key={g.id} className={s.group}>
                <h3>{g.title}</h3>
                <ul>
                  {g.items.map((q) => (
                    <li key={q}>
                      <button
                        type="button"
                        onFocus={() => scene.current?.skillPop(q)}
                        onPointerEnter={() => scene.current?.skillPop(q)}
                        onClick={() => {
                          scene.current?.skillPop(q);
                          setSay(q);
                        }}
                      >
                        {q}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </Fold>
          <p className={s.edu}>
            <b>{EDUCATION.degree}</b>
            <br />
            {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </p>
        </section>

        <section {...box("contact")} aria-labelledby="v3-contact">
          <h2 id="v3-contact" className={s.h2}>
            Engraved on the back
          </h2>
          <p className={s.lede}>{PERSON.availability}</p>
          <a className={s.mail} href={PERSON.emailHref}>
            {PERSON.email}
          </a>
          <div className={s.row}>
            <CopyMail copied={copied} onCopy={copy} />
            <a className={s.btn} href={PERSON.resume} target="_blank" rel="noreferrer">
              Open resume (PDF)
            </a>
          </div>
          <ul className={s.links}>
            <li>
              <span>Phone</span>
              <a href={PERSON.phoneHref}>{PERSON.phone}</a>
            </li>
            <li>
              <span>GitHub</span>
              <a href={PERSON.github} target="_blank" rel="noreferrer">
                {PERSON.githubLabel}
              </a>
            </li>
            <li>
              <span>LinkedIn</span>
              <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
                {PERSON.linkedinLabel}
              </a>
            </li>
            <li>
              <span>Based in</span>
              {PERSON.location}
            </li>
          </ul>
        </section>

        <section {...box("ringing")} aria-labelledby="v3-ring">
          <h2 id="v3-ring" className={s.big}>
            Back together, and ringing
          </h2>
          <p className={s.lede}>{PERSON.availability}</p>
          <div className={s.row}>
            <a data-ring-mail="" className={`${s.btn} ${s.solid}`} href={PERSON.emailHref}>
              Email {PERSON.first}
            </a>
            <CopyMail copied={copied} onCopy={copy} />
          </div>
          <button type="button" className={s.again} onClick={() => open("phone")}>
            Take it apart again
          </button>
        </section>

        <nav className={s.rail} aria-label="Parts of the phone">
          {NAV.map((n, i) => (
            <button
              key={n.id}
              type="button"
              aria-label={n.label}
              aria-current={cur === i ? "true" : undefined}
              onClick={() => jump(n.id)}
            >
              <span className={s.tip}>{n.label}</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {ICONS[i]}
              </svg>
            </button>
          ))}
        </nav>

        <div className={s.tool} data-tool="">
          {gl && (
            <label className={s.caliper}>
              <span>Pull apart</span>
              <input
                ref={slider}
                type="range"
                min={0}
                max={100}
                defaultValue={0}
                aria-label="Pull apart the layers"
              />
              <output ref={gap} aria-live="off">
                0.00 mm
              </output>
            </label>
          )}
          {!gl && <input ref={slider} type="range" hidden readOnly />}
          <button type="button" className={s.sound} aria-pressed={on} onClick={toggle}>
            {on ? "Sound on" : "Sound off"}
          </button>
        </div>
        <div className={s.floor} data-floor="" aria-hidden="true" />
        <p className={s.sr} role="status">
          {copied ? "Email copied" : say}
        </p>
        {egg && (
          <div className={s.egg} role="dialog" aria-label="Hidden sticker">
            <p>You were not supposed to open this.</p>
            <p>Four screws, by hand. The sticker is under the glass.</p>
            <button type="button" onClick={() => setEgg(false)}>
              Close it back up
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
