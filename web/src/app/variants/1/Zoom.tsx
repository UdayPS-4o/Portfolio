"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPointer } from "react";
import { ABOUT, CAPABILITIES, EDUCATION, HEADLINE_METRICS, PERSON, PROJECTS, SKILLS, role, type Role } from "../_shared/content";
import { clamp, copyText, createSound, hasWebGL, isTouch, prefersReducedMotion, smooth } from "../_shared/kit";
import { HEIGHT_VH, HOLD, LAST, depthAt, holdAt, metres } from "./journey";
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
const CITY_IDS = ["Delhi", "Mumbai", "New York", "Dubai"], LINK_IDS = ["Email", "Phone", "GitHub", "LinkedIn", "Resume"], PHONE_TABS = ["Events", "Ticket", "Map", "Alerts"];
const HREF: Record<string, string> = { Email: PERSON.emailHref, Phone: PERSON.phoneHref, GitHub: PERSON.github, LinkedIn: PERSON.linkedin, Resume: PERSON.resume };

function RoleCard({ r }: { r: Role }) {
  return (
    <>
      <h2>{r.company}</h2>
      <p className={s.meta}><strong>{r.title}</strong><span>{r.place}, {r.mode.toLowerCase()}</span><span><time dateTime={r.startISO}>{r.start}</time> to {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : r.end.toLowerCase()}</span></p>
      <dl className={s.metrics}>{r.metrics.map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd></div>)}</dl>
      <ul className={s.points} data-steps="" data-now="1" data-of={r.points.length}>{r.points.map((p, i) => <li key={p} data-on={i === 0 ? "" : undefined}>{p}</li>)}</ul>
      <p className={s.stack}>{r.stack.join(", ")}</p>
    </>
  );
}

export default function Zoom({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), track = useRef<HTMLDivElement>(null), cursor = useRef<HTMLDivElement>(null), readout = useRef<HTMLSpanElement>(null), place = useRef<HTMLSpanElement>(null);
  const engine = useRef<Engine | null>(null), snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [stop, setStop] = useState(0), [proj, setProj] = useState<string>("fieldops"), [group, setGroup] = useState(""), [tab, setTab] = useState(0), [ptab, setPtab] = useState("Events"), [sound, setSound] = useState(false), [copied, setCopied] = useState(false), [gl, setGl] = useState<"wait" | "on" | "off">("wait"), [falls, setFalls] = useState(0);

  const copy = useCallback(async () => { if (await copyText(PERSON.email)) { setCopied(true); snd.current?.tone(740, { dur: 0.12 }); snd.current?.tone(990, { dur: 0.2, delay: 0.09 }); window.setTimeout(() => setCopied(false), 2200); } }, []);
  const goTo = useCallback((i: number, instant = false) => { const max = document.documentElement.scrollHeight - window.innerHeight; window.scrollTo({ top: HOLD(i) * max, behavior: instant || prefersReducedMotion() ? "instant" : "smooth" }); }, []);

  useEffect(() => {
    let dead = false, raf = 0; const el = root.current!, st = stage.current!, sound = createSound("v1-sound", 0.45); snd.current = sound;
    const cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]")), lists = Array.from(el.querySelectorAll<HTMLElement>("[data-steps]")).map((l) => ({ i: Number(l.closest<HTMLElement>("[data-card]")!.dataset.card), l, items: Array.from(l.children) as HTMLElement[], at: 0, auto: 0 }));
    const show = (l: (typeof lists)[number], n: number) => { l.items[l.at].removeAttribute("data-on"); l.items[n].setAttribute("data-on", ""); l.at = n; l.l.dataset.now = String(n + 1); };
    const taps = lists.map((l) => { const f = () => { show(l, (l.at + 1) % l.items.length); sound.tone(320, { dur: 0.1, to: 560 }); }; l.l.addEventListener("click", f); return () => l.l.removeEventListener("click", f); });
    let cur = -1, loops = 0; const reduced = prefersReducedMotion();
    const onFrame = (f: { depth: number; stop: number; progress: number; metres: number }) => {
      if (f.stop !== cur) { cur = f.stop; el.dataset.stop = String(cur); setStop(cur); if (cur === LAST && ++loops) setFalls(loops); }
      cards.forEach((c, i) => {
        const r = f.depth - i, inn = clamp((r + 0.2) / 0.13), out = clamp((0.2 - r) / 0.11), a = Math.min(inn, out), on = a > 0.01;
        c.style.visibility = on ? "visible" : "hidden"; if (!on) { c.style.opacity = "0"; return; } c.style.opacity = String(a); c.style.pointerEvents = a > 0.6 ? "auto" : "none";
        const z = reduced ? 1 : Math.pow(10, (Math.abs(r) < 0.075 ? 0 : (Math.abs(r) - 0.075) * Math.sign(r)) * 0.9); c.style.setProperty("--z", z.toFixed(4));
      });
      for (const l of lists) { if (Math.abs(f.depth - l.i) > 0.3) continue; const n = Math.min(l.items.length - 1, Math.floor(clamp((holdAt(f.progress, l.i) - 0.02) / 0.9) * l.items.length)); if (n !== l.auto) { l.auto = n; show(l, n); } }
      if (readout.current) readout.current.textContent = metres(f.metres); if (place.current) place.current.textContent = STOPS[f.stop % 8].scale;
      if (cursor.current) cursor.current.style.setProperty("--at", (f.depth <= 7 ? f.depth / 7 : 1 - smooth((f.depth - 7) / 0.9)).toFixed(4));
    };
    // the cards follow the scroll by themselves until the scene takes over, or for good without WebGL
    const run = () => { raf = requestAnimationFrame(run); const max = document.documentElement.scrollHeight - window.innerHeight, p = clamp(window.scrollY / max), d = depthAt(p); onFrame({ depth: d, stop: Math.round(d), progress: p, metres: Math.pow(10, 7 - d) }); }; run();
    const plain = () => setGl("off");
    const fail = (e: unknown) => { console.warn("scene unavailable", e); if (!dead) plain(); };
    if (!hasWebGL()) plain();
    else void Promise.all([import("./scene/engine"), document.fonts.ready.then(() => { const f = getComputedStyle(el).getPropertyValue("--jost"); return Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 40px ${f}`))).catch(() => null); })]).then(([m]) => {
      if (dead) return; const tagEls: Record<string, HTMLElement> = {}; el.querySelectorAll<HTMLElement>("[data-tag]").forEach((t) => { tagEls[t.dataset.tag!] = t; });
      engine.current = m.createEngine({ canvas: cv.current!, stage: st, frames: Array.from(el.querySelectorAll<HTMLElement>("[data-frame]")), tagEls, onFrame, ctx: {
        font: getComputedStyle(el).getPropertyValue("--jost") || "sans-serif", touch: isTouch(), reduced,
        sfx: { tick: () => sound.tone(1900, { dur: 0.03, type: "square", gain: 0.05 }), pop: () => sound.tone(320, { dur: 0.12, to: 640, gain: 0.16 }), thud: () => { sound.tone(130, { dur: 0.16, to: 60, gain: 0.35 }); sound.noise({ dur: 0.06, freq: 700, gain: 0.12 }); }, whoosh: () => sound.noise({ dur: 0.3, freq: 500, to: 2400, gain: 0.12 }), ping: (f = 520) => sound.tone(f, { dur: 0.5, gain: 0.12 }) },
        emit: (t, v) => { if (t === "project") setProj(v); if (t === "skill") setGroup(v); if (t === "phone") setPtab(v); if (t === "link") { const h = HREF[v]; if (v === "Email") void copy(); else if (h.startsWith("tel:")) window.location.href = h; else window.open(h, "_blank", "noopener"); } },
      } });
      const made = engine.current; (cv.current as HTMLCanvasElement & { probe?: Engine["probe"] }).probe = made.probe;
      return made.ready.then(() => { if (dead) return; cancelAnimationFrame(raf); setGl("on"); });
    }).catch(fail);
    return () => { dead = true; taps.forEach((f) => f()); cancelAnimationFrame(raf); engine.current?.dispose(); engine.current = null; sound.dispose(); };
  }, [copy]);

  // ruler: drag anywhere on it to zoom
  const dragging = useRef(false);
  const rule = (e: RPointer) => { const r = track.current!.getBoundingClientRect(), wide = r.width > r.height, u = clamp(wide ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height), d = clamp(u * 8 - 0.5, 0, 7), i = Math.min(6, Math.floor(d)), k = d - i, p = HOLD(i) + (HOLD(i + 1) - HOLD(i)) * k; window.scrollTo({ top: p * (document.documentElement.scrollHeight - window.innerHeight), behavior: "instant" }); };
  const toggle = () => { const v = !sound; snd.current?.setOn(v); setSound(v); if (v) snd.current?.tone(520, { dur: 0.3, to: 780 }); };
  const pick = (id: string) => { setProj(id); engine.current?.select(5, id); };

  return (
    <div ref={root} data-variant="1" data-stop="0" data-gl={gl} className={`${s.root} ${fonts}`} style={{ height: `${HEIGHT_VH}vh` } as CSSProperties}>
      <style>{`html:has([data-variant="1"]),html:has([data-variant="1"]) body{background:#0b1030}`}</style>
      <noscript><style>{`[data-variant="1"]{height:auto!important;background:#f3ead7}[data-variant="1"] [data-stage]{position:static!important;height:auto!important}[data-variant="1"] [data-card]{position:static!important;visibility:visible!important;opacity:1!important;margin:24px auto!important;transform:none!important}[data-variant="1"] [data-card] li{display:list-item!important}`}</style></noscript>
      <div ref={stage} className={s.stage} data-stage="">
        <canvas ref={cv} className={s.canvas} aria-hidden="true" />
        <div className={s.hud} aria-hidden="true">{[0, 1].map((i) => <div key={i} data-frame={i} className={s.frame}><i /><i /><i /><i /></div>)}</div>
        {CITY_IDS.map((c) => <button key={c} type="button" data-tag={c} className={s.tag} tabIndex={stop % 8 === 0 ? 0 : -1} onClick={() => engine.current?.select(0, c)}><span>{c}</span></button>)}
        {LINK_IDS.map((c) => <a key={c} href={HREF[c]} data-tag={c} className={`${s.tag} ${s.tagInk}`} tabIndex={-1} aria-hidden="true" {...(HREF[c].startsWith("http") || c === "Resume" ? { target: "_blank", rel: "noopener" } : {})}><span>{c}</span></a>)}

        <main>
          <section data-card="0" data-side="l" className={`${s.card} ${s.orbit}`} aria-label="Introduction">
            <h1>{PERSON.name}</h1>
            <p className={s.lead}>{PERSON.headline}</p>
            <p>{PERSON.summary}</p>
            <p className={s.avail}>{PERSON.availability}</p>
            <div className={s.row}><button type="button" className={s.go} onClick={() => goTo(1)}>Scroll to fall in<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /><circle cx="12" cy="12" r="2.4" /></svg></button><button type="button" className={s.ghost} onClick={() => goTo(7)}>Contact</button></div>
            <p className={s.hint}>Drag the globe to spin it. <span>The pins are the four cities with Akin events.</span></p>
          </section>
          <section data-card="1" data-side="r" className={`${s.card} ${s.chart}`} aria-label="Delivo"><RoleCard r={role("delivo")} /><p className={s.hint}>Press a depot to send out a batch of parcels.</p></section>
          <section data-card="2" data-side="l" className={`${s.card} ${s.sign}`} aria-label="About and education">
            <h2>{PERSON.location}</h2>
            <div className={s.tabs} role="group" aria-label="About">{["About", "What I do", "Education"].map((t, i) => <button key={t} type="button" aria-pressed={tab === i} onClick={() => { setTab(i); snd.current?.tone(320, { dur: 0.1, to: 560 }); }}>{t}</button>)}</div>
            <div hidden={tab !== 0} className={s.pane}><div className={s.paras} data-steps="" data-now="1" data-of={ABOUT.length}>{ABOUT.map((a, i) => <p key={a} data-on={i === 0 ? "" : undefined}>{a}</p>)}</div></div>
            <dl hidden={tab !== 1} className={`${s.pane} ${s.caps}`}>{CAPABILITIES.map((c) => <div key={c.id}><dt>{c.title}</dt><dd>{c.body}</dd></div>)}</dl>
            <div hidden={tab !== 2} className={s.pane}><h3>{EDUCATION.school}</h3><p>{EDUCATION.degree}</p><p>{EDUCATION.place}, {EDUCATION.years}</p><ul className={s.nums}>{HEADLINE_METRICS.slice(0, 2).map((m) => <li key={m.label}><b>{m.value}</b> {m.label}</li>)}</ul></div>
            <p className={s.hint}>Press the palace or the rooftops. Pull a kite.</p>
          </section>
          <section data-card="3" data-side="r" className={`${s.card} ${s.paper}`} aria-label="Tradyon"><RoleCard r={role("tradyon")} /><p className={s.hint}>Slide things around the desk. Click the laptop for another chart.</p></section>
          <section data-card="4" data-side="l" className={`${s.card} ${s.app}`} aria-label="Akin"><RoleCard r={role("akin")} />
            <div className={s.tabs} role="group" aria-label="Phone screen">{PHONE_TABS.map((t) => <button key={t} type="button" aria-pressed={ptab === t} onClick={() => engine.current?.select(4, t)}>{t}</button>)}</div>
          </section>
          <section data-card="5" data-side="r" className={`${s.card} ${s.die}`} aria-label="Projects">
            <h2>Projects</h2>
            <div className={s.tabs} role="group" aria-label="Choose a project">{PROJECTS.map((p) => <button key={p.id} type="button" aria-pressed={proj === p.id} onClick={() => pick(p.id)}>{p.short}</button>)}</div>
            {PROJECTS.map((p) => (
              <article key={p.id} hidden={proj !== p.id} className={s.pane}>
                <h3>{p.title}</h3><p className={s.meta}><strong>{p.client}</strong><span>{p.role}</span>{p.year ? <span>{p.year}</span> : null}</p>
                <p className={s.big}><b>{p.metric.value}</b><span>{p.metric.label}</span></p>
                <p className={s.sum}>{p.summary}</p><ul className={s.points} data-steps="" data-now="1" data-of={p.points.length}>{p.points.map((x, i) => <li key={x} data-on={i === 0 ? "" : undefined}>{x}</li>)}</ul><p className={s.stack}>{p.stack.join(", ")}</p>
              </article>
            ))}
          </section>
          <section data-card="6" data-side="l" className={`${s.card} ${s.spool}`} aria-label="Skills">
            <h2>Skills</h2>
            <div className={s.groups}>{SKILLS.map((g) => <div key={g.id} data-dim={group && group !== g.id ? "" : undefined} data-g={g.id}><h3><button type="button" aria-pressed={group === g.id} onClick={() => engine.current?.select(6, g.id)}><i aria-hidden="true" />{g.title}</button></h3><ul>{g.items.map((t) => <li key={t}>{t}</li>)}</ul></div>)}</div>
            <p className={s.hint}>Flick the packets. Press a heading to pick out its signals.</p>
          </section>
          <section data-card="7" data-side="r" className={`${s.card} ${s.field}`} aria-label="Contact">
            <h2>Contact</h2><p className={s.avail}>{PERSON.availability}</p>
            <div className={s.mail}><a href={PERSON.emailHref}>{PERSON.email}</a><button type="button" onClick={copy}>{copied ? "Copied" : "Copy email"}</button></div>
            <ul className={s.links}><li><a href={PERSON.phoneHref}>Phone <span>{PERSON.phone}</span></a></li><li><a href={PERSON.github} target="_blank" rel="noopener">GitHub <span>{PERSON.githubLabel}</span></a></li><li><a href={PERSON.linkedin} target="_blank" rel="noopener">LinkedIn <span>{PERSON.linkedinLabel}</span></a></li><li><a href={PERSON.resume} target="_blank" rel="noopener">Resume <span>PDF</span></a></li></ul>
            <p className={s.hint}>Drag an electron and let go. There is something inside the nucleus.</p>
          </section>
          <section data-card="8" data-side="l" className={`${s.card} ${s.orbit}`} aria-label="Back at the start">
            <h2>You are back where you started.</h2><p className={s.lead}>Inside the atom there was an Earth{falls > 1 ? `. You have now fallen through ${falls} times` : ""}.</p>
            <div className={s.row}><button type="button" className={s.go} onClick={() => goTo(0, true)}>Fall in again</button><a className={s.ghost} href={PERSON.emailHref}>Email Uday</a></div>
          </section>
        </main>

        <nav className={s.ruler} aria-label="Scales">
          <div ref={track} className={s.track} onPointerDown={(e) => { dragging.current = true; if (!(e.target as HTMLElement).closest("button")) { e.currentTarget.setPointerCapture(e.pointerId); rule(e); } }} onPointerMove={(e) => { if (dragging.current && (e.buttons || e.pointerType === "touch") && Math.abs(e.movementX) + Math.abs(e.movementY) > 0) { e.currentTarget.setPointerCapture(e.pointerId); rule(e); } }} onPointerUp={() => { dragging.current = false; }} onPointerCancel={() => { dragging.current = false; }}>
            {STOPS.map((x, i) => <button key={x.short} type="button" aria-current={stop % 8 === i ? "step" : undefined} aria-label={`${x.about}: ${x.scale.toLowerCase()}`} onClick={() => goTo(i)}><span>{x.short}</span></button>)}
            <div ref={cursor} className={s.cursor}><div className={s.read}><span ref={readout}>10,000 km</span><span ref={place}>The whole Earth</span></div></div>
          </div>
        </nav>
        <button type="button" className={s.sound} aria-pressed={sound} onClick={toggle}>{sound ? "Sound on" : "Sound off"}</button>
      </div>
    </div>
  );
}
