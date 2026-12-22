"use client";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as RKE, type PointerEvent as RPE } from "react";
import { ABOUT, CAPABILITIES, EDUCATION, HEADLINE_METRICS, PERSON, PROJECTS, SKILLS, role, type ProjectId, type Role } from "../_shared/content";
import { clamp, copyText, createScrollTimeline, createSound, hasWebGL, isTouch, lerp, prefersReducedMotion, smooth, span, startLoop } from "../_shared/kit";
import { SIDE, STOPS, WINDOWS, altitude, telemetry, thrustAt } from "./plan";
import type { Liftoff3D } from "./scene";
import s from "./liftoff.module.css";

type Snd = ReturnType<typeof createSound>;
const cx = (...a: (string | false | undefined)[]) => a.filter(Boolean).join(" ");

function RoleSheet({ r, stage }: { r: Role; stage: string }) {
  return (
    <>
      <p className={s.kicker}>{stage}</p>
      <h2 className={s.h2}>{r.company}</h2>
      <p className={s.lead}>{r.title}</p>
      <p className={s.meta}><time dateTime={r.startISO}>{r.start}</time> to {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : r.end}<br />{r.place}, {r.mode.toLowerCase()}</p>
      <dl className={s.metrics}>{r.metrics.map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd></div>)}</dl>
      <ul className={s.points}>{r.points.map((p) => <li key={p}>{p}</li>)}</ul>
      <p className={s.stack}>{r.stack.join(", ")}</p>
    </>
  );
}

export default function Liftoff() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), api = useRef<Liftoff3D | null>(null), snd = useRef<Snd | null>(null);
  const sheets = useRef<Record<string, HTMLElement | null>>({}), marker = useRef<HTMLDivElement>(null), kmA = useRef<HTMLSpanElement>(null), kmB = useRef<HTMLSpanElement>(null), vel = useRef<HTMLSpanElement>(null);
  const lever = useRef<HTMLDivElement>(null), cross = useRef<HTMLDivElement>(null), port = useRef<HTMLButtonElement>(null), portDrag = useRef<{ x: number; y: number } | null>(null), cue = useRef<HTMLParagraphElement>(null), dockCtl = useRef<HTMLDivElement>(null), refocus = useRef(false), flash = useRef<HTMLDivElement>(null);
  const holdSt = useRef({ on: false, t: 0, t0: 0, tick: -1, fired: false, aborted: false }), pilot = useRef<null | { t: number; from: number; to: number; dur: number }>(null), tlRef = useRef<ReturnType<typeof createScrollTimeline> | null>(null);
  const [stop, setStop] = useState(0), [ready, setReady] = useState(false), [sound, setSound] = useState(false), [plan, setPlan] = useState(false);
  const [proj, setProj] = useState<ProjectId>(PROJECTS[0].id), [go, setGo] = useState([false, false, false, false]), [thr, setThr] = useState(75);
  const [hot, setHot] = useState(-1), [tile, setTile] = useState(""), [copied, setCopied] = useState(false), [docked, setDocked] = useState(false), [count, setCount] = useState<string | null>(null);

  const goTo = useCallback((p: number) => {
    const tl = tlRef.current; if (!tl) return; pilot.current = null; setPlan(false);
    if (Math.abs(p - tl.progress) > 0.16) { if (flash.current && !prefersReducedMotion()) { flash.current.getAnimations().forEach((a) => a.cancel()); flash.current.animate([{ transform: "translateY(-101%)" }, { transform: "translateY(0)", offset: 0.42 }, { transform: "translateY(0)", offset: 0.55 }, { transform: "translateY(101%)" }], { duration: 720, easing: "cubic-bezier(.7,0,.3,1)" }); window.setTimeout(() => { tl.goTo(p, "auto"); tl.progress = p; }, 330); } else { tl.goTo(p, "auto"); tl.progress = p; } }
    else tl.goTo(p);
    snd.current?.tone(880, { dur: 0.07, type: "square", gain: 0.05 });
  }, []);

  useEffect(() => {
    const el = root.current!, cv = canvas.current!, reduced = prefersReducedMotion(), sn = createSound("liftoff-sound", 0.5); snd.current = sn;
    const tl = createScrollTimeline({ lambda: 7 }); tlRef.current = tl;
    let dead = false, cur = -1, lastKm = "", lastV = "", cut = 0, prevP = tl.progress, engine: GainNode | null = null, engF: BiquadFilterNode | null = null;
    const H = holdSt.current;
    if (hasWebGL()) {
      (async () => {
        const st = getComputedStyle(el), worm = st.getPropertyValue("--lo-worm").trim() || "sans-serif", sans = st.getPropertyValue("--lo-sans").trim() || "sans-serif";
        const [mod] = await Promise.all([import("./scene"), document.fonts.load(`700 40px ${worm}`, "UDAY").catch(() => null), document.fonts.load(`700 40px ${sans}`, "React").catch(() => null)]);
        if (dead) return;
        const made = mod.createScene(cv, { worm, sans }, {
          onSelect: (id) => { setProj(id); sn.tone(520, { dur: 0.12, to: 780, gain: 0.12 }); },
          onTile: (item, g) => { setTile(item); setHot(g); api.current?.setHot(g, item); sn.tone(300 + g * 90, { dur: 0.2, type: "triangle", gain: 0.16 }); },
          onKick: () => { sn.noise({ dur: 0.25, freq: 300, gain: 0.4 }); sn.tone(130, { dur: 0.4, to: 60, gain: 0.25 }); },
          onCapture: () => { const a = document.activeElement; refocus.current = !!a && (a === port.current || !!dockCtl.current?.contains(a)); setDocked(true); sn.noise({ dur: 0.3, freq: 220, type: "lowpass", gain: 0.6 }); [660, 880, 1320].forEach((f, i) => sn.tone(f, { delay: 0.25 + i * 0.13, dur: 0.16, gain: 0.14 })); },
          onDock: (x, y, ok) => { const c = cross.current; if (c) { c.style.setProperty("--ok", ok.toFixed(2)); c.dataset.near = ok > 0.85 ? "1" : "0"; } if (port.current) port.current.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; },
        }, { reduced, touch: isTouch() });
        await made.ready; if (dead) return made.dispose();
        api.current = made; made.resize(); setReady(true);
      })().catch((e) => { console.warn("Liftoff scene unavailable", e); setReady(true); });
    } else { cv.style.display = "none"; setReady(true); }

    const cancelPilot = () => { pilot.current = null; };
    const resize = () => api.current?.resize();
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPlan(false);
      if (tl.progress > 0.92 && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { api.current?.nudge(e.key === "ArrowLeft" ? -0.55 : 0.55, 0); sn.noise({ dur: 0.12, freq: 2600, gain: 0.12 }); }
      if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(e.key)) cancelPilot();
    };
    window.addEventListener("wheel", cancelPilot, { passive: true }); window.addEventListener("touchmove", cancelPilot, { passive: true }); window.addEventListener("resize", resize); window.addEventListener("keydown", keys);

    const stopLoop = startLoop((dt) => {
      const P = pilot.current; if (P) { P.t += dt; const k = clamp(P.t / P.dur), e = k * k * (3 - 2 * k); tl.goTo(lerp(P.from, P.to, e), "auto"); if (k >= 1) pilot.current = null; }
      const p = tl.update(dt), A = api.current;
      // press and hold
      if (H.on) {
        H.t = (performance.now() - H.t0) / 1000; const n = Math.min(5, Math.floor(H.t / 0.42));
        if (n !== H.tick) { H.tick = n; setCount(n < 5 ? `T minus ${5 - n}` : "Release to launch"); if (n < 5) sn.tone(740, { dur: 0.08, type: "square", gain: 0.07 }); else { sn.tone(1180, { dur: 0.5, type: "square", gain: 0.07 }); sn.noise({ dur: 1.4, freq: 160, type: "lowpass", gain: 0.6 }); } }
        if (H.t > 4.6 && !H.aborted) { H.aborted = true; H.on = false; H.t = 0; H.tick = -1; A?.abort(); setCount("Abort. Held too long. The vehicle is coming back to the pad."); [440, 330, 440, 330].forEach((f, i) => sn.tone(f, { delay: i * 0.22, dur: 0.2, type: "sawtooth", gain: 0.08 })); window.setTimeout(() => { H.aborted = false; setCount(null); }, 5600); }
      }
      const h = H.on ? clamp(H.t / 2.1) : 0; A?.setHold(h); el.style.setProperty("--hold", h.toFixed(3));
      // sheets fall in from above and leave downward, because everything outside is falling too
      for (const id in WINDOWS) {
        const n = sheets.current[id]; if (!n) continue; const w = WINDOWS[id], i = smooth(span(p, w[0], w[1])), o = smooth(span(p, w[2], w[3])), vis = i > 0.002 && o < 0.998;
        if (n.dataset.v !== (vis ? "1" : "0")) { n.dataset.v = vis ? "1" : "0"; n.style.visibility = vis ? "visible" : "hidden"; }
        if (vis) { const over = n.scrollHeight - n.clientHeight; if (over > 2 && id !== "pad") { const st = STOPS.find((x) => x.id === id)!.p, y = Math.round(over * span(p, st + 0.002, id === "contact" ? 0.998 : lerp(st, w[2], 0.74))); if (n.dataset.y !== String(y)) { n.dataset.y = String(y); n.scrollTop = y; } if ((n.dataset.more === "1") !== y < over - 4) n.dataset.more = y < over - 4 ? "1" : "0"; } else if (n.dataset.more === "1") n.dataset.more = "0";
          if (reduced) { n.style.opacity = String(Math.min(i, 1 - o)); } else n.style.transform = `translate3d(0,${(-(1 - i) * 112 + o * 112).toFixed(2)}vh,0) rotate(${((1 - i) * -5 + o * 4).toFixed(2)}deg)`; }
      }
      let k = 0; for (let i = 0; i < STOPS.length; i++) if (p >= STOPS[i].p - (i ? (STOPS[i].p - STOPS[i - 1].p) * 0.45 : 0)) k = i;
      if (k !== cur) { cur = k; setStop(k); sn.tone(1240, { dur: 0.05, gain: 0.08 }); sn.tone(980, { dur: 0.05, gain: 0.06, delay: 0.09 }); }
      // marker climbs between evenly spaced ticks
      let m = 0; for (let i = 0; i < STOPS.length - 1; i++) m += span(p, STOPS[i].p, STOPS[i + 1].p); if (marker.current) marker.current.style.transform = `translateY(${-(m / (STOPS.length - 1)) * 100}%)`;
      const t = telemetry(p), km = t.km < 10 ? t.km.toFixed(1) : Math.round(t.km).toString(), vv = Math.round(t.kmh / 10) * 10 + ""; if (km !== lastKm) { lastKm = km; if (kmA.current) kmA.current.textContent = km; if (kmB.current) kmB.current.textContent = km; } if (vv !== lastV) { lastV = vv; if (vel.current) vel.current.textContent = Number(vv).toLocaleString("en-US"); }
      if (lever.current) { const on = p > 0.25 && p < 0.594 && !(p > 0.35 && p < 0.392); lever.current.dataset.on = on ? "1" : "0"; lever.current.dataset.side = p > 0.392 && p < 0.485 ? "l" : "r"; }
      if (cross.current) cross.current.dataset.on = p > 0.925 ? "1" : "0"; if (port.current) port.current.style.visibility = p > 0.925 && api.current ? "visible" : "hidden"; if (cue.current) cue.current.style.opacity = p < 0.02 ? "1" : "0";
      el.dataset.dark = p > 0.46 ? "1" : "0"; if (prevP < 0.352 && p >= 0.352) { sn.noise({ dur: 0.6, freq: 500, type: "lowpass", gain: 0.7 }); sn.tone(90, { dur: 0.5, to: 40, gain: 0.4 }); } prevP = p; cut = altitude(p); void cut;
      // engine rumble
      if (sn.on && sn.ctx && sn.out) { if (!engine) { const c = sn.ctx, b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.97 + (Math.random() * 2 - 1) * 0.12; d[i] = l; } const src = c.createBufferSource(); src.buffer = b; src.loop = true; engF = c.createBiquadFilter(); engF.type = "lowpass"; engine = c.createGain(); engine.gain.value = 0; src.connect(engF).connect(engine).connect(sn.out); src.start(); }
        const th = thrustAt(p); engine.gain.setTargetAtTime(Math.max(th.s1 * 0.9, th.s2 * 0.35, h * 0.5) * (0.4 + thrRef.current), sn.ctx.currentTime, 0.1); engF!.frequency.setTargetAtTime(180 + th.s1 * 500 * thrRef.current, sn.ctx.currentTime, 0.1); }
      A?.render(p, dt);
    });
    return () => { dead = true; stopLoop(); window.removeEventListener("wheel", cancelPilot); window.removeEventListener("touchmove", cancelPilot); window.removeEventListener("resize", resize); window.removeEventListener("keydown", keys); api.current?.dispose(); api.current = null; sn.dispose(); };
  }, []);
  const thrRef = useRef(0.75), pin = useRef(-1);
  // docking swaps the controls, so hand keyboard focus to the ones that took their place
  useEffect(() => { if (refocus.current) { refocus.current = false; dockCtl.current?.querySelector("button")?.focus({ preventScroll: true }); } }, [docked]);

  const press = () => { const H = holdSt.current; if (H.aborted || H.on) return; H.on = true; H.t = 0; H.t0 = performance.now(); H.tick = -1; };
  const release = () => {
    const H = holdSt.current; if (!H.on) return; H.on = false; H.t = (performance.now() - H.t0) / 1000; const ok = H.t >= 2.1; H.tick = -1; const tl = tlRef.current;
    if (!ok) { setCount("Hold it a little longer"); window.setTimeout(() => setCount(null), 2600); return; }
    setCount(null); if (!tl) return;
    if (prefersReducedMotion()) { tl.goTo(0.2, "auto"); return; }
    tl.goTo(0.184, "auto"); tl.progress = 0.184; pilot.current = { t: 0, from: 0.184, to: 0.296, dur: 11 };
  };
  const ignite = { onPointerDown: (e: RPE<HTMLButtonElement>) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic */ } press(); }, onPointerUp: release, onPointerCancel: release, onContextMenu: (e: { preventDefault(): void }) => e.preventDefault(), onKeyDown: (e: RKE) => { if ((e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) press(); } }, onKeyUp: (e: RKE) => { if (e.key === " " || e.key === "Enter") release(); }, onBlur: release };
  const flip = (i: number) => { const n = go.map((g, k) => (k === i ? !g : g)); setGo(n); api.current?.setGo(i, n[i]); snd.current?.noise({ dur: 0.04, freq: 1900, gain: 0.35 }); if (n[i]) snd.current?.tone(560 + i * 110, { dur: 0.14, gain: 0.12, delay: 0.04 }); };
  const choose = (id: ProjectId) => { setProj(id); api.current?.select(id); snd.current?.tone(520, { dur: 0.12, to: 780, gain: 0.12 }); };
  const light = (g: number, item = "") => { setHot(g); setTile(item); api.current?.setHot(g, item); };
  const nudge = (x: number, y: number) => { api.current?.nudge(x * 0.7, y * 0.7); snd.current?.noise({ dur: 0.12, freq: 2600, gain: 0.12 }); };
  const copy = async () => { if (await copyText(PERSON.email)) { setCopied(true); snd.current?.tone(990, { dur: 0.1, gain: 0.12 }); window.setTimeout(() => setCopied(false), 2600); } };
  const toggleSound = () => { const v = !sound; snd.current?.setOn(v); setSound(v); if (v) snd.current?.tone(1240, { dur: 0.1, gain: 0.1 }); };
  const ref = (id: string) => (n: HTMLElement | null) => { sheets.current[id] = n; };
  const cls = (id: string, extra?: string) => cx(s.sheet, SIDE[id] > 0 && s.right, extra);
  const allGo = go.every(Boolean);

  return (
    <div ref={root} className={s.root} data-variant="10" data-ready={ready ? "1" : "0"}>
      <div className={s.track} aria-hidden="true" />
      <main className={s.stage}>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />

        <section ref={ref("pad")} className={s.hero} aria-label="Launch pad">
          <h1 className={s.name}>Uday <span>Pratap Singh</span> <span>Parihar</span></h1>
          <p className={s.headline}>{PERSON.headline}</p>
          <p className={s.heroSum}>{PERSON.summary}</p>
          <div className={s.ignite}>
            <button type="button" className={s.igniteBtn} {...ignite} aria-describedby="ign"><i /><b>Ignite</b></button>
            <p id="ign" role="status">{count ?? "Press and hold to launch, or scroll. Scrolling down takes you up."}</p>
          </div>
        </section>

        <section ref={ref("about")} className={cls("about")} aria-labelledby="h-about">
          <h2 id="h-about" className={s.h2}>About Uday</h2>
          <div className={s.prose}>{ABOUT.map((a) => <p key={a}>{a}</p>)}</div>
          <dl className={s.metrics}>{HEADLINE_METRICS.slice(0, 2).map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd></div>)}</dl>
          <p className={s.avail}>{PERSON.availability} Based in {PERSON.location}.</p>
        </section>

        <section ref={ref("poll")} className={cls("poll")} aria-labelledby="h-poll">
          <h2 id="h-poll" className={s.h2}>Go / no-go</h2>
          <p className={s.sub}>What I can take on. Flip each switch to light a floodlight.</p>
          <ul className={s.poll}>{CAPABILITIES.map((c, i) => (
            <li key={c.id}><div><h3>{c.title}</h3><p>{c.body}</p></div>
              <button type="button" role="switch" aria-checked={go[i]} aria-label={`${c.title}: ${go[i] ? "go" : "no-go"}`} className={s.toggle} onClick={() => flip(i)}><i /><b>{go[i] ? "Go" : "Hold"}</b></button></li>))}
          </ul>
          <div className={cx(s.ignite, s.igniteRow)}><button type="button" className={s.igniteBtn} data-armed={allGo} {...ignite}><i /><b>Ignite</b></button><p>{count ?? (allGo ? "All stations are go. Hold to launch." : "Hold to launch when you are ready.")}</p></div>
        </section>

        <section ref={ref("delivo")} className={cls("delivo")} aria-label="Delivo"><RoleSheet r={role("delivo")} stage="First stage, the long burn" /></section>
        <section ref={ref("tradyon")} className={cls("tradyon")} aria-label="Tradyon"><RoleSheet r={role("tradyon")} stage="Interstage, a short precise burn" /></section>
        <section ref={ref("akin")} className={cls("akin")} aria-label="Akin"><RoleSheet r={role("akin")} stage="Second stage, burning now" /></section>

        <section ref={ref("projects")} className={cls("projects", s.projects)} aria-labelledby="h-proj">
          <h2 id="h-proj" className={s.h2}>Projects</h2>
          <div className={s.tabs} role="group" aria-label="Choose a satellite">{PROJECTS.map((p) => (
            <button key={p.id} type="button" aria-pressed={proj === p.id} onClick={() => choose(p.id)}><span className={s.full}>{p.title}</span><span className={s.short}>{p.short}</span><em>{p.client}</em></button>))}
          </div>
          {PROJECTS.map((p) => (
            <article key={p.id} hidden={proj !== p.id} className={s.detail}>
              <h3>{p.title}</h3>
              <p className={s.meta}>{p.role}{p.year ? `, ${p.year}` : ""}. {p.client}.</p>
              <p className={s.bigm}><b>{p.metric.value}</b> {p.metric.label}</p>
              <p>{p.summary}</p>
              <ul className={s.points}>{p.points.map((x) => <li key={x}>{x}</li>)}</ul>
              <p className={s.stack}>{p.stack.join(", ")}</p>
            </article>))}
        </section>

        <section ref={ref("skills")} className={cls("skills")} aria-labelledby="h-sk" onPointerLeave={(e) => { if (e.pointerType === "mouse") light(pin.current); }}>
          <h2 id="h-sk" className={s.h2}>Skills</h2>
          <p className={s.sub}>{tile ? <>Selected tile: <b>{tile}</b></> : "Five wings, one tile per skill. Pick a group to bring its wing closer, or press a tile to flip it."}</p>
          <ul className={s.wings}>{SKILLS.map((g, i) => (
            <li key={g.id} data-hot={hot === i}><button type="button" aria-pressed={hot === i} onClick={() => { pin.current = pin.current === i ? -1 : i; api.current?.setPin(pin.current); light(pin.current); if (pin.current >= 0) snd.current?.tone(300 + i * 90, { dur: 0.2, type: "triangle", gain: 0.16 }); }} onPointerEnter={(e) => { if (e.pointerType === "mouse") light(i); }}>{g.title}</button>
              <p>{g.items.map((it, k) => <span key={it} data-on={tile === it} onPointerEnter={(e) => { if (e.pointerType === "mouse") light(i, it); }}>{it}{k < g.items.length - 1 ? ", " : ""}</span>)}</p></li>))}
          </ul>
          <p className={s.avail}><b>{EDUCATION.degree}</b><br />{EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}</p>
        </section>

        <section ref={ref("contact")} className={cls("contact")} aria-labelledby="h-c">
          <h2 id="h-c" className={s.h2}>{docked ? "Docked. Say hello." : "Contact"}</h2>
          <p className={s.lead}>{PERSON.availability}</p>
          <div className={cx(s.mail, docked && s.mailOn)}><a href={PERSON.emailHref}>{PERSON.email}</a><button type="button" onClick={copy}>{copied ? "Copied" : "Copy email"}</button></div>
          <ul className={s.links}>
            <li><span>Phone</span><a href={PERSON.phoneHref}>{PERSON.phone}</a></li>
            <li><span>GitHub</span><a href={PERSON.github} target="_blank" rel="noreferrer">{PERSON.githubLabel}</a></li>
            <li><span>LinkedIn</span><a href={PERSON.linkedin} target="_blank" rel="noreferrer">{PERSON.linkedinLabel}</a></li>
            <li><span>Resume</span><a href={PERSON.resume} target="_blank" rel="noreferrer">Open the PDF</a></li>
          </ul>
          <div ref={dockCtl} className={s.dockCtl}>
            <p>{docked ? "Soft capture. The hatch is open." : "Dock by hand: drag the port onto the crosshair, or use the arrows."}</p>
            {docked ? <button type="button" className={s.plain} onClick={() => { refocus.current = true; api.current?.undock(); setDocked(false); }}>Undock and try again</button> :
              <div className={s.dpad} role="group" aria-label="Docking thrusters" onKeyDown={(e) => { const d = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0; if (d) { e.preventDefault(); nudge(0, d); } }}>
                {([["Move port left", -1, 0, 180], ["Move port up", 0, 1, -90], ["Move port down", 0, -1, 90], ["Move port right", 1, 0, 0]] as const).map(([l, x, y, a]) => <button key={l} type="button" aria-label={l} onClick={() => nudge(x, y)}><svg viewBox="0 0 20 20" style={{ rotate: `${a}deg` }} aria-hidden="true"><path d="M5 3l10 7-10 7z" /></svg></button>)}
              </div>}
          </div>
        </section>

        <div ref={cross} className={s.cross} data-on="0" data-docked={docked} data-cross="" aria-hidden="true"><svg viewBox="-100 -100 200 200"><circle r="62" /><circle r="92" strokeDasharray="4 10" /><path d="M-98 0h60M38 0h60M0-98v60M0 38v60M-9 0h18M0-9v18" /></svg></div>

        {!docked && <button ref={port} type="button" data-port="" className={s.port} aria-label="Station port. Drag it onto the crosshair, or move it with the arrow keys"
          onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* synthetic */ } portDrag.current = { x: e.clientX, y: e.clientY }; api.current?.dragPort(0, 0, true); }}
          onPointerMove={(e) => { const d = portDrag.current; if (!d) return; api.current?.dragPort(e.clientX - d.x, e.clientY - d.y, true); d.x = e.clientX; d.y = e.clientY; }}
          onPointerUp={() => { portDrag.current = null; api.current?.dragPort(0, 0, false); }} onPointerCancel={() => { portDrag.current = null; api.current?.dragPort(0, 0, false); }}
          onKeyDown={(e) => { const d = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0; if (d) { e.preventDefault(); nudge(0, d); } }} />}

        <div ref={lever} className={s.lever} data-on="0" data-side="r">
          <label htmlFor="thr">Throttle <b>{thr}%</b></label>
          <input id="thr" type="range" min={20} max={100} value={thr} style={{ ["--v" as string]: `${((thr - 20) / 80) * 100}%` }} onChange={(e) => { const v = +e.target.value; setThr(v); thrRef.current = v / 100; api.current?.setThrottle(v / 100); if (v % 10 === 0) snd.current?.noise({ dur: 0.02, freq: 2400, gain: 0.2 }); }} />
        </div>

        <nav className={cx(s.gauge, plan && s.open)} aria-label="Flight plan">
          <p className={s.alt}><span ref={kmA}>0.0</span> km<small><span ref={vel}>0</span> km/h</small></p>
          <div className={s.scale}>
            <div className={s.rail}><div ref={marker} className={s.marker}><svg viewBox="0 0 20 28" aria-hidden="true"><path d="M10 0c5 5 6 10 6 15v5l4 5h-7l-3 3-3-3H0l4-5v-5C4 10 5 5 10 0z" /></svg></div></div>
            <ol>{[...STOPS].map((x, i) => <li key={x.id}><button type="button" aria-current={stop === i ? "step" : undefined} onClick={() => goTo(x.p)}>{x.label}</button></li>).reverse()}</ol>
          </div>
          <button type="button" className={s.snd} aria-pressed={sound} onClick={toggleSound}>{sound ? "Sound on" : "Sound off"}</button>
        </nav>
        <div className={s.bar}><button type="button" aria-expanded={plan} onClick={() => setPlan(!plan)}>{plan ? "Close" : "Flight plan"} <span><span ref={kmB}>0.0</span> km</span></button></div>
        <div ref={flash} className={s.flash} aria-hidden="true" />
      </main>
    </div>
  );
}
