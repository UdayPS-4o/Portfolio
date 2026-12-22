"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ABOUT, EDUCATION, HEADLINE_METRICS, PERSON, PROJECTS, ROLES, SKILLS, role } from "../_shared/content";
import { copyText, hasWebGL } from "../_shared/kit";
import { STOPS, stopIndex, type Rect, type StopId } from "./scene/plan";
import type { Hotel as Engine } from "./scene/engine";
import s from "./hotel.module.css";

const FLOORS: { title: string; ids: StopId[] }[] = [
  { title: "Ground floor", ids: ["facade", "lobby", "lift"] },
  { title: "Rooms: work", ids: ["delivo", "tradyon", "akin"] },
  { title: "Service corridor: projects", ids: ["fieldops", "ehr", "ecommerce", "ticketing", "copytrading"] },
  { title: "Reception", ids: ["keys", "desk"] },
];
const PLAY: Record<string, string> = { delivo: "Send every parcel", tradyon: "Connect all lines", akin: "Start the party" };
const ZONE: Record<string, number> = { delivo: 3, tradyon: 4, akin: 5 };
const label = (id: StopId) => STOPS.find((q) => q.id === id)!.label;

export default function Hotel() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), frame = useRef<HTMLDivElement>(null), hint = useRef<HTMLDivElement>(null), needle = useRef<SVGGElement>(null), fade = useRef<HTMLDivElement>(null), dlg = useRef<HTMLDialogElement>(null);
  const eng = useRef<Engine | null>(null), cur = useRef(0);
  const [at, setAt] = useState(0), [ready, setReady] = useState(false), [sound, setSound] = useState(false), [copied, setCopied] = useState(""), [key, setKey] = useState(-1), [guest, setGuest] = useState(""), [note, setNote] = useState("");

  const go = useCallback((id: StopId) => {
    dlg.current?.close(); const st = STOPS.find((q) => q.id === id)!; const max = document.documentElement.scrollHeight - innerHeight;
    const far = Math.abs(STOPS.indexOf(st) - cur.current) > 2, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (far || calm) { fade.current?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }], { duration: 900 }); setTimeout(() => scrollTo({ top: Math.max(0, st.rest - (far && !calm ? 0.012 : 0)) * max }), 320); }
    else scrollTo({ top: st.rest * max, behavior: "smooth" });
  }, []);
  const say = useCallback((t: string) => { setNote(t); setTimeout(() => setNote((n) => (n === t ? "" : n)), 4200); }, []);

  useEffect(() => {
    let dead = false; const el = root.current!; el.dataset.live = "";
    const panels = STOPS.map((q) => el.querySelector<HTMLElement>(`[data-panel="${q.id}"]`)!);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const last: number[] = [];
    const paint = (p: number) => {
      STOPS.forEach((q, i) => {
        const pad = 0.0105, v = Math.max(0, Math.min(1, Math.min(i ? (p - q.a + pad) / pad : 1, i < STOPS.length - 1 ? (q.b + pad - p) / pad : 1))), n = panels[i];
        const side = p < q.a ? 1 : p > q.b ? -1 : 0, seen = v * 2 + side * 8; if (last[i] === seen) return; last[i] = seen; n.style.opacity = String(v); n.style.visibility = v > 0.02 ? "visible" : "hidden"; n.style.setProperty("--off", calm ? "0" : String((1 - v) * side));
      });
      const i = stopIndex(p);
      if (i !== cur.current) { if (calm) fade.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450 }); cur.current = i; setAt(i); }
      needle.current?.setAttribute("transform", `rotate(${-80 + p * 160} 60 50)`);
    };
    const onFrame = (p: number, r: Rect) => { const f = frame.current!; f.style.width = `${r.w}px`; f.style.height = `${r.h}px`; f.style.transform = `translate(${r.x}px,${r.y}px)`; paint(p); };
    const g = new URLSearchParams(location.search).get("guest")?.replace(/[^\p{L}\p{N} .'-]/gu, "").slice(0, 24) ?? "";
    const plain = () => { const f = () => { const m = document.documentElement.scrollHeight - innerHeight; paint(m > 0 ? scrollY / m : 0); }; f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); };
    let off = plain();
    (async () => {
      if (!hasWebGL()) return;
      const cs = getComputedStyle(el), lime = cs.getPropertyValue("--v5-lime").trim(), jos = cs.getPropertyValue("--v5-jos").trim();
      await Promise.all([document.fonts.load(`40px ${lime}`), document.fonts.load(`40px ${jos}`)]).catch(() => {});
      const { createHotel } = await import("./scene/engine"); if (dead) return;
      off(); off = () => {};
      eng.current = createHotel(canvas.current!, { lime, jos, guest: g, onFrame, onHint: (t, x, y) => { const h = hint.current!; h.textContent = t; h.style.opacity = t ? "1" : "0"; h.style.transform = `translate(${x}px,${y}px) translate(-50%,${t === "Turn the knob" ? "-116px" : "-190%"})`; }, onEvent: (t, v) => {
        if (t === "key") setKey(v as number);
        if (t === "bell") say("You rang. The fastest way to reach Uday is email.");
        if (t === "lift") { const i = stopIndex(eng.current?.p ?? 0); go(STOPS[Math.min(5, Math.max(3, i + 1))].id); }
        if (t === "egg") { eng.current?.night(); go("lobby"); setTimeout(() => say("Haven’t you been here before?"), 900); }
      } });
      setReady(true);
    })();
    const keys = (e: KeyboardEvent) => { if (e.target instanceof HTMLInputElement || dlg.current?.open || e.metaKey || e.ctrlKey || e.altKey) return; const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); go(STOPS[Math.max(0, Math.min(STOPS.length - 1, cur.current + d))].id); } };
    addEventListener("keydown", keys);
    return () => { dead = true; off(); removeEventListener("keydown", keys); eng.current?.dispose(); eng.current = null; };
  }, [go, say]);

  const copy = async (t: string, k: string) => { if (await copyText(t)) { setCopied(k); eng.current?.snd.tone(1200, { dur: 0.1 }); setTimeout(() => setCopied(""), 1800); } };
  const invite = () => { const u = new URL(location.href); u.search = guest.trim() ? `?guest=${encodeURIComponent(guest.trim())}` : ""; u.hash = ""; void copy(u.toString(), "invite"); };
  let ki = -1;

  const Panel = ({ id, kind, children }: { id: StopId; kind: string; children: ReactNode }) => <section data-panel={id} aria-label={label(id)} className={`${s.panel} ${s[kind]}`}>{children}</section>;

  return (
    <main ref={root} data-variant="5" className={s.root} style={{ "--matte": STOPS[at].matte, ...(STOPS[at].matte === "#d9a441" ? { "--line": "#6e1423" } : {}) } as CSSProperties}>
      <noscript><style>{`[data-variant="5"] [data-panel]{position:relative!important;opacity:1!important;visibility:visible!important;inset:auto!important}`}</style></noscript>
      <div className={s.stage} data-dark={["#6e1423", "#4a2d59"].includes(STOPS[at].matte) || undefined}>
        <canvas ref={canvas} aria-hidden="true" className={s.canvas} data-on={ready || undefined} />
        <div className={s.matteHole} ref={frame} data-open={ready || undefined} aria-hidden="true"><i /><i /><i /><i /><b /><b /></div>
        <div ref={fade} className={s.fade} aria-hidden="true" />

        <header className={s.bar}>
          <a className={s.tab} href={PERSON.emailHref}>Email Uday</a>
          <button className={s.dial} onClick={() => dlg.current?.showModal()} aria-label={`Floor directory. You are at: ${STOPS[at].label}`}>
            <svg viewBox="0 0 120 56" aria-hidden="true"><path d="M6 52a54 50 0 0 1 108 0z" fill="#fff4dc" stroke="#c98f35" strokeWidth="4" />
              {STOPS.map((q, i) => { const a = ((-80 + q.rest * 160 - 90) * Math.PI) / 180; return <circle key={q.id} cx={(60 + Math.cos(a) * 41).toFixed(1)} cy={(50 + Math.sin(a) * 39).toFixed(1)} r={i === at ? 4 : 2.2} fill={i === at ? "#a3283a" : "#6e1423"} />; })}
              <g ref={needle} transform="rotate(-80 60 50)"><path d="M58.6 50 60 16l1.4 34z" fill="#a3283a" stroke="#a3283a" /></g><circle cx="60" cy="50" r="5" fill="#c98f35" /></svg>
            <span>Directory</span>
          </button>
          <button className={s.tab} aria-pressed={sound} onClick={() => { const v = !sound; setSound(v); eng.current?.snd.setOn(v); if (v) eng.current?.snd.tone(1568, { dur: 0.6 }); }}>{sound ? "Sound on" : "Sound off"}</button>
        </header>

        {Panel({ id: "facade", kind: "title", children: <>
          <h1>{PERSON.name}</h1>
          <p className={s.lead}>{PERSON.headline}</p>
          <button className={s.cue} onClick={() => go("lobby")}>Scroll to walk in<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v17M5 13l7 7 7-7" /></svg></button>
        </> })}

        {Panel({ id: "lobby", kind: "book", children: <>
          <div className={s.page}><h2>Guest book</h2><p className={s.big}>{PERSON.summary}</p><p>{PERSON.availability}</p>
            <ul className={s.nums}>{HEADLINE_METRICS.slice(0, 2).map((m) => <li key={m.label}><b>{m.value}</b> {m.label}</li>)}</ul>
            <p className={s.small}><b>{EDUCATION.degree}</b><br />{EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}</p></div>
          <div className={s.page}>{ABOUT.map((t) => <p key={t}>{t}</p>)}</div>
        </> })}

        {Panel({ id: "lift", kind: "sides", children: <>
          <div className={s.plain}><h2>Three rooms, three jobs</h2><p>Each floor is a year. Pull a lever in the lift, or pick a floor.</p></div>
          <div className={s.plain}><ol className={s.floors}>{[...ROLES].reverse().map((r) => <li key={r.id}><button onClick={() => { eng.current?.snd.tone(980, { dur: 0.5 }); go(r.id); }}><b>{r.endISO ? r.startISO.slice(0, 4) : "Now"}</b><span>{r.company}</span></button></li>)}</ol></div>
        </> })}

        {[role("delivo"), role("tradyon"), role("akin")].map((r) => <div key={r.id} className={s.contents}>{Panel({ id: r.id, kind: "sides", children: <>
          <article className={s.card}><h2>{r.company}</h2><p className={s.sub}>{r.title}</p><p>{r.start} – {r.end}<br />{r.place} · {r.mode}</p><p>{r.line}</p>
            <ul className={s.metrics}>{r.metrics.map((m) => <li key={m.label}><b>{m.value}</b><span>{m.label}</span></li>)}</ul>
            <button className={s.play} onClick={() => eng.current?.act(ZONE[r.id], "play")}>{PLAY[r.id]}</button></article>
          <article className={s.card}><h3>What I did</h3><ul className={s.points}>{r.points.map((t) => <li key={t}>{t}</li>)}</ul><p className={s.stack}>{r.stack.join(" · ")}</p></article>
        </> })}</div>)}

        {PROJECTS.map((q, i) => <div key={q.id} className={s.contents}>{Panel({ id: q.id, kind: "sides", children: <>
          <article className={s.card}><h2 className={s.h2s}>{q.title}</h2><p className={s.sub}>{q.client}{q.year ? `, ${q.year}` : ""}</p><p className={s.tag}>{q.tagline}</p>
            <ul className={s.metrics}><li><b>{q.metric.value}</b><span>{q.metric.label}</span></li></ul>
            <button className={s.play} onClick={() => eng.current?.act(6, "door", i)}>Open or shut the door</button></article>
          <article className={s.card}><h3>{q.role}</h3><p className={s.sum}>{q.summary}</p><ul className={s.points}>{q.points.map((t) => <li key={t}>{t}</li>)}</ul><p className={s.stack}>{q.stack.join(" · ")}</p></article>
        </> })}</div>)}

        {Panel({ id: "keys", kind: "ledger", children: <>
          <h2>Every key on the wall</h2>
          <div className={s.cols}>{SKILLS.map((g) => <div key={g.id}><h3>{g.title}</h3><ul>{g.items.map((n) => { ki++; const id = ki; return <li key={n}><button data-hot={key === id || undefined} onPointerEnter={() => eng.current?.act(7, "key", id)} onClick={() => eng.current?.act(7, "key", id)}>{n}</button></li>; })}</ul></div>)}</div>
        </> })}

        {Panel({ id: "desk", kind: "desk", children: <div className={s.letter}>
          <h2>Ring for Uday</h2>
          <p className={s.mail}><a href={PERSON.emailHref}>{PERSON.email}</a><button onClick={() => copy(PERSON.email, "mail")}>{copied === "mail" ? "Copied" : "Copy email"}</button></p>
          <p className={s.avail}>{PERSON.availability} {PERSON.location}.</p>
          <ul className={s.links}><li><a href={PERSON.phoneHref}>{PERSON.phone}</a></li><li><a href={PERSON.github} target="_blank" rel="noreferrer">GitHub</a></li><li><a href={PERSON.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li><li><a href={PERSON.resume} target="_blank" rel="noreferrer">Resume (PDF)</a></li><li><button onClick={() => eng.current?.act(7, "ring")}>Ring the bell</button></li></ul>
          <div className={s.invite}><label htmlFor="v5-guest">Send a friend here, with their name over the door</label><span><input id="v5-guest" value={guest} maxLength={24} placeholder="Friend’s name" onChange={(e) => setGuest(e.target.value)} /><button onClick={invite}>{copied === "invite" ? "Copied" : "Copy invitation"}</button></span></div>
        </div> })}

        <div ref={hint} className={s.hint} aria-hidden="true" />
        <p className={s.note} role="status" data-on={note ? "" : undefined}>{note}</p>
      </div>

      <dialog ref={dlg} className={s.directory} aria-label="Floor directory" onClick={(e) => { if (e.target === dlg.current) dlg.current.close(); }}>
        <div><h2>Directory</h2>
          <nav>{FLOORS.map((f) => <div key={f.title}><h3>{f.title}</h3><ul>{f.ids.map((id) => <li key={id}><button aria-current={STOPS[at].id === id ? "location" : undefined} onClick={() => go(id)}>{label(id)}</button></li>)}{f.title === "Reception" && <li><button className={s.blank} aria-label="A door with no number" onClick={() => { eng.current?.night(); go("lobby"); setTimeout(() => say("Haven’t you been here before?"), 900); }}>&nbsp;</button></li>}</ul></div>)}</nav>
          <button className={s.close} onClick={() => dlg.current?.close()}>Close directory</button></div>
      </dialog>
    </main>
  );
}
