"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import { clamp, copyText, createScrollTimeline, createSound, hasWebGL, prefersReducedMotion, smooth, span, startLoop } from "../_shared/kit";
import { PLAY, STOPS, panels } from "./Panels";
import type { Engine } from "./scene/engine";
import s from "./machine.module.css";

export default function Machine({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), bead = useRef<HTMLSpanElement>(null);
  const signs = useRef<(HTMLElement | null)[]>([]), engine = useRef<Engine | null>(null), tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null), snd = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0), [sound, setSound] = useState(false), [copied, setCopied] = useState(false), [flat, setFlat] = useState(false), [ready, setReady] = useState(false), [menu, setMenu] = useState(false), [toast, setToast] = useState("");
  const toastT = useRef(0);
  const say = useCallback((m: string) => { setToast(m); clearTimeout(toastT.current); toastT.current = window.setTimeout(() => setToast(""), 1900); }, []);
  const go = useCallback((i: number) => { tl.current?.goTo(i / 11); setMenu(false); }, []);

  useEffect(() => {
    if (!hasWebGL()) { setFlat(true); return; }
    let dead = false; const reduced = prefersReducedMotion(), line = createScrollTimeline({ lambda: 6 }), sd = createSound("v8-sound", 0.5);
    tl.current = line; snd.current = sd; let cur = 0;
    const layout = (step: number) => {
      signs.current.forEach((el, i) => {
        if (!el) return; const d = (reduced ? Math.round(step) : step) - i, a = Math.abs(d), k = smooth(span(a, 0.33, 0.47)), on = k < 0.99;
        // signs hang on rods: they drop in, overshoot and swing with the scroll
        const drop = k * k * (1.9 - 0.9 * k), dir = d < 0 ? 1 : -1;
        el.style.setProperty("--y", `${-drop * 118}%`); el.style.setProperty("--yb", `${drop * 118}%`); el.style.setProperty("--r", `${dir * Math.sin(k * 5) * 5}deg`);
        el.style.opacity = on ? "1" : "0"; el.style.pointerEvents = k < 0.3 ? "auto" : "none"; el.toggleAttribute("data-on", k < 0.3);
      });
      if (bead.current) { bead.current.style.setProperty("--p", String(clamp(step / 11))); }
      const n = Math.round(step); if (n !== cur) { cur = n; setNow(n); }
    };
    const stop = startLoop((dt, t) => { const step = line.update(dt) * 11; layout(step); engine.current?.frame(step, dt, t); });
    void (async () => {
      const [{ createEngine }] = await Promise.all([import("./scene/engine"), document.fonts.ready]);
      if (dead || !root.current || !canvas.current) return;
      const cs = getComputedStyle(root.current), f: [string, string] = [cs.getPropertyValue("--bagel"), cs.getPropertyValue("--fig")];
      await Promise.all(f.map((x) => document.fonts.load(`700 40px ${x}`).catch(() => null)));
      if (dead) return;
      try { const made = createEngine(canvas.current, { fonts: f, reduced, sound: sd, launch: () => setTimeout(() => { if (line.target < 0.05) line.goTo(1 / 11); }, 260), say, onCursor: (c) => { if (canvas.current) canvas.current.style.cursor = c; } }); await made.ready; if (dead) return made.dispose(); engine.current = made; setReady(true); } catch (e) { console.warn("3D scene unavailable", e); setFlat(true); }
    })();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setMenu(false); const a = document.activeElement; if (a?.closest("nav ol")) a.closest("nav")?.querySelector<HTMLElement>("[aria-expanded]")?.focus({ preventScroll: true }); }
      if ((e.target as HTMLElement)?.closest?.("input,textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); line.goTo(clamp(Math.round(line.target * 11) + (e.key === "ArrowRight" ? 1 : -1), 0, 11) / 11); }
    };
    addEventListener("keydown", key);
    return () => { dead = true; stop(); removeEventListener("keydown", key); engine.current?.dispose(); engine.current = null; sd.dispose(); clearTimeout(toastT.current); };
  }, [say]);

  const toggleSound = () => { const v = !sound; snd.current?.setOn(v); setSound(v); if (v) snd.current?.tone(784, { dur: 0.4, gain: 0.2 }); };
  const copy = <button type="button" className={s.copy} onClick={async () => { if (await copyText(PERSON.email)) { setCopied(true); setTimeout(() => setCopied(false), 1800); } }}>{copied ? "Copied" : "Copy email"}</button>;
  const play = (i: number) => engine.current?.poke(i);

  return (
    <div ref={root} data-variant="8" className={`${s.root} ${fonts}`} data-flat={flat || undefined} data-ready={ready || undefined}>
      <div className={s.track} aria-hidden="true" />
      <div className={s.stage}>
        <div className={s.blocks} aria-hidden="true">{[...PERSON.first.toUpperCase()].map((c, i) => <b key={i}>{c}</b>)}</div>
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <main>
          {panels(copy).map((p, i) => (
            <section key={STOPS[i]} ref={(el) => { signs.current[i] = el; }} className={s.sign} data-side={i % 2 ? "right" : "left"} data-i={i} data-on={i === 0 ? "" : undefined} style={{ opacity: i ? 0 : 1 }} aria-label={STOPS[i]}
              onFocusCapture={(e) => { if (!e.currentTarget.hasAttribute("data-on") && !flat) go(i); }}>
              <span className={s.rods} aria-hidden="true" />
              <div className={s.board}><i className={s.screws} aria-hidden="true" />
                <div className={s.body}>{p}</div>
                {!flat && <div className={s.play}><button type="button" onClick={() => play(i)}>{PLAY[i].do}</button><span>{PLAY[i].hint}</span></div>}
              </div>
            </section>
          ))}
        </main>
        <nav className={s.rail} aria-label="Stops on the machine" data-open={menu || undefined}>
          <button type="button" className={s.menuBtn} aria-expanded={menu} onClick={() => setMenu(!menu)}><i aria-hidden="true" />{STOPS[now]}</button>
          <ol>{STOPS.map((n, i) => <li key={n}><button type="button" aria-current={now === i ? "step" : undefined} onClick={() => go(i)}><span>{n}</span></button></li>)}</ol>
          <span ref={bead} className={s.bead} aria-hidden="true" />
        </nav>
        <button type="button" className={s.sound} aria-pressed={sound} onClick={toggleSound}>{sound ? "Sound on" : "Sound off"}</button>
        <p className={s.toast} role="status" data-show={toast ? "" : undefined}>{toast}</p>
      </div>
    </div>
  );
}
