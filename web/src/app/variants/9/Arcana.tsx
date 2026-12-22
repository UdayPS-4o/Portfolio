"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import { copyText, createScrollTimeline, createSound, hasWebGL, prefersReducedMotion, smooth, span, startLoop } from "../_shared/kit";
import { CHAPTERS, chapterAt, restAt, STARTS, STOPS, TOTAL, WORLD } from "./chapters";
import { AboutSheets, ContactSheet, ProjectSheet, RoleSheet, SkillSheet } from "./Readings";
import type { TableScene } from "./scene";
import s from "./arcana.module.css";

/** Opacity of each sheet from the distance travelled into its chapter. */
function sheetWindow(key: string): [number, number] {
  if (key === "deck") return [-9, 0.5];
  if (key === "magician2") return [STARTS[1] + 0.84, STARTS[1] + CHAPTERS[1].w - 0.28];
  if (key === "magician") return [STARTS[1] - 0.06, STARTS[1] + 0.72];
  const i = CHAPTERS.findIndex((c) => c.id === key), a = STARTS[i] - 0.06;
  return [a, i === WORLD ? 99 : STARTS[i] + CHAPTERS[i].w - 0.28];
}

const GLYPH: Record<string, string> = {
  deck: "M12 1 L15 9 L23 12 L15 15 L12 23 L9 15 L1 12 L9 9Z",
  minor: "M12 23 L3 7 L6 4 L12 14 L10 2 H14 L12 14 L18 4 L21 7Z",
  spread: "M10 1h4v6h-4z M10 17h4v6h-4z M1 10h6v4H1z M17 10h6v4h-6z M10 10h4v4h-4z",
};

export default function Arcana({ fontClass }: { fontClass: string }) {
  const root = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null);
  const scene = useRef<TableScene | null>(null), tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null);
  const sound = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0), [ready, setReady] = useState(false), [snd, setSnd] = useState(false), [copied, setCopied] = useState(false);
  const [suit, setSuit] = useState(0), [menu, setMenu] = useState(false), [three, setThree] = useState(false), [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    const el = root.current!, t = (tl.current = createScrollTimeline({ lambda: 6 })), snd0 = (sound.current = createSound("arcana-sound", 0.55));
    const sheets = [...el.querySelectorAll<HTMLElement>("[data-sheet]")].map((n) => ({ n, w: sheetWindow(n.dataset.sheet!), o: -1, inn: -1, out: -1 }));
    let cur = -1, dead = false; const reduced = prefersReducedMotion();
    el.dataset.live = "";
    const stop = startLoop((dt, time) => {
      const p = t.update(dt), x = p * TOTAL;
      for (const k of sheets) {
        const inn = smooth(span(x, k.w[0], k.w[0] + 0.12)), out = smooth(span(x, k.w[1], k.w[1] + 0.12)), o = reduced ? (x >= k.w[0] && x < k.w[1] + 0.1 ? 1 : 0) : Math.min(1, inn * 9) * Math.min(1, (1 - out) * 6);
        if (Math.abs(o - k.o) < 0.002 && Math.abs(inn - k.inn) < 0.0005 && Math.abs(out - k.out) < 0.0005) continue; k.o = o; k.inn = inn; k.out = out;
        k.n.style.opacity = String(o); k.n.style.visibility = o < 0.02 ? "hidden" : "visible";
        k.n.style.setProperty("--in", String(1 - inn)); k.n.style.setProperty("--out", String(out));
      }
      const c = chapterAt(p); if (c !== cur) { cur = c; setNow(c); setHint(null); setThree(false); }
      scene.current?.frame(dt, time, p);
    });
    if (hasWebGL()) void import("./scene").then(({ createTable }) => {
      if (dead) return;
      return createTable({ host: stage.current!, root: el, sound: snd0, goTo: (i) => t.goTo(restAt(i)), hint: setHint, suit: setSuit, three: () => setThree(true), ready: () => setReady(true) }).then((sc) => { if (dead) sc.dispose(); else scene.current = sc; });
    }).catch((e) => console.warn("Scene unavailable", e));
    return () => { dead = true; stop(); scene.current?.dispose(); scene.current = null; snd0.dispose(); };
  }, []);

  const go = useCallback((i: number) => { setMenu(false); setThree(false); tl.current?.goTo(restAt(i)); sound.current?.noise({ freq: 2600, dur: 0.07, gain: 0.25 }); }, []);
  const pick = useCallback((i: number) => { setSuit(i); scene.current?.pickSuit(i); }, []);
  const draw = useCallback(() => { setThree(true); scene.current?.drawThree(true); }, []);
  const back = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!three) { scene.current?.drawThree(false); return; }
    const was = document.activeElement as HTMLElement | null; back.current = was;
    return () => { requestAnimationFrame(() => { if (back.current?.isConnected && document.activeElement === document.body) back.current.focus({ preventScroll: true }); }); };
  }, [three]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setMenu(false); setThree(false); }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const at = tl.current!.target, r = e.key === "ArrowRight" ? 1 : -1, n = r > 0 ? STOPS.findIndex((q) => q > at + 0.004) : STOPS.findLastIndex((q) => q < at - 0.004); if (n >= 0) { setMenu(false); setThree(false); tl.current?.goTo(STOPS[n]); sound.current?.noise({ freq: 2600, dur: 0.07, gain: 0.25 }); } }
      if (e.key === "f") scene.current?.flip();
      if (e.key === "s") scene.current?.shuffle();
      if (e.key === "3") draw();
    };
    addEventListener("keydown", k); return () => removeEventListener("keydown", k);
  }, [go, draw]);
  const copy = async () => { if (await copyText(PERSON.email)) { setCopied(true); sound.current?.tone(880, { to: 1320, dur: 0.18 }); setTimeout(() => setCopied(false), 1800); } };
  const single = now >= 1 && now <= 9;

  return (
    <main ref={root} data-variant="9" data-now={CHAPTERS[now].id} data-three={three || undefined} className={`${s.root} ${fontClass}`} style={{ height: `${(TOTAL + 1) * 100}vh` }}>
      <div className={s.stage}>
        <div ref={stage} className={s.gl} data-ready={ready || undefined} aria-hidden="true" />
        <div className={s.vignette} aria-hidden="true" />

        <header className={s.hero} data-sheet="deck">
          <h1><span>Uday</span> <span>Pratap Singh</span> <span>Parihar</span></h1>
          <div className={s.calling}><p className={s.role}>{PERSON.headline}</p><p>{PERSON.summary}</p><p>{PERSON.availability}</p></div>
          <div className={s.heroAct}>
            <button type="button" className={s.wax} onClick={() => go(1)}>Deal the first card</button>
            <span>or keep scrolling. Drag the cards to spin them.</span>
          </div>
        </header>

        <AboutSheets />
        <RoleSheet id="delivo" card="chariot" /><RoleSheet id="tradyon" card="oracle" /><RoleSheet id="akin" card="lovers" />
        <ProjectSheet id="fieldops" card="emperor" /><ProjectSheet id="ehr" card="hermit" /><ProjectSheet id="ecommerce" card="wheel" />
        <ProjectSheet id="ticketing" card="tower" /><ProjectSheet id="copytrading" card="moon" />
        <SkillSheet pick={pick} active={suit} />
        <section className={s.spread} data-sheet="spread" aria-label="The spread">
          <h2>The whole spread</h2>
          <p>Nine cards, face up. Pick one to read it again.</p>
          <ol>{CHAPTERS.slice(1, 10).map((c, i) => <li key={c.id}><button type="button" onClick={() => go(i + 1)} onPointerEnter={() => scene.current?.lift(i + 1)} onPointerLeave={() => scene.current?.lift(-1)} onFocus={() => scene.current?.lift(i + 1)} onBlur={() => scene.current?.lift(-1)}><i>{c.num}</i>{c.card}<b>{c.about}</b></button></li>)}</ol>
        </section>
        <ContactSheet copied={copied} copy={copy} drawThree={draw} />

        {three && (
          <div className={s.three} role="dialog" aria-label="Three cards drawn">
            <p><b>Past</b>Delivo</p><p><b>Present</b>Akin</p><p><b>Future</b><a href={PERSON.emailHref}>{PERSON.email}</a></p>
            <button type="button" autoFocus onClick={() => setThree(false)}>Put them back</button>
          </div>
        )}

        <p className={s.hint} data-on={hint ? "" : undefined} aria-live="polite">{hint}</p>

        <div className={s.tools}>
          {single && <button type="button" onClick={() => scene.current?.flip()}>Turn over</button>}
          {!single && <button type="button" onClick={() => scene.current?.shuffle()}>Shuffle</button>}
          <button type="button" aria-pressed={snd} onClick={() => { sound.current?.setOn(!snd); setSnd(!snd); setTimeout(() => sound.current?.noise({ freq: 1800, dur: 0.12, gain: 0.4 }), 60); }}>{snd ? "Sound on" : "Sound off"}</button>
        </div>

        <nav className={s.hand} data-open={menu || undefined} aria-label="Cards">
          <button type="button" className={s.deckBtn} aria-expanded={menu} onClick={() => setMenu(!menu)}>{menu ? "Close" : "Cards"}</button>
          <ol>
            {CHAPTERS.map((c, i) => (
              <li key={c.id} style={{ ["--k" as string]: i - 6 }}>
                <button type="button" aria-current={i === now ? "step" : undefined} onClick={() => go(i)} aria-label={`${c.card}: ${c.about}`}>
                  <i>{c.num || <svg viewBox="0 0 24 24" aria-hidden="true"><path d={GLYPH[c.id]} /></svg>}</i><span>{c.card}<b>{c.about}</b></span>
                </button>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </main>
  );
}
