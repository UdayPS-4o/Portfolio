"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import {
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
import { CHAPTERS, chapterAt, restAt, STARTS, STOPS, TOTAL, WORLD } from "./chapters";
import { AboutSheets, ContactSheet, ProjectSheet, RoleSheet, SkillSheet } from "./Readings";
import type { TableScene } from "./scene";
import s from "./arcana.module.css";

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
type TiltEvent = { requestPermission?: () => Promise<string> };
const tiltAsk = () =>
  typeof window === "undefined"
    ? undefined
    : (window.DeviceOrientationEvent as unknown as TiltEvent | undefined)?.requestPermission;

/** Opacity of each sheet from the distance travelled into its chapter. */
function sheetWindow(key: string): [number, number] {
  if (key === "deck") return [-9, 0.5];
  if (key === "magician2") return [STARTS[1] + 0.84, STARTS[1] + CHAPTERS[1].w - 0.28];
  if (key === "magician") return [STARTS[1] - 0.06, STARTS[1] + 0.72];
  const i = CHAPTERS.findIndex((c) => c.id === key),
    a = STARTS[i] - 0.06;
  return [a, i === WORLD ? 99 : STARTS[i] + CHAPTERS[i].w - 0.28];
}

const GLYPH: Record<string, string> = {
  deck: "M12 1 L15 9 L23 12 L15 15 L12 23 L9 15 L1 12 L9 9Z",
  minor: "M12 23 L3 7 L6 4 L12 14 L10 2 H14 L12 14 L18 4 L21 7Z",
  spread: "M10 1h4v6h-4z M10 17h4v6h-4z M1 10h6v4H1z M17 10h6v4h-6z M10 10h4v4h-4z",
};

export default function Arcana({ fontClass }: { fontClass: string }) {
  const root = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const scene = useRef<TableScene | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null);
  const sound = useRef<ReturnType<typeof createSound> | null>(null);
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [snd, setSnd] = useState(false),
    [copied, setCopied] = useState(false);
  const [suit, setSuit] = useState(0),
    [menu, setMenu] = useState(false),
    [three, setThree] = useState(false),
    [hint, setHint] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null),
    [askTilt, setAskTilt] = useState(false),
    [flat, setFlat] = useState(false);
  const [said, setSaid] = useState(`${CHAPTERS[0].card}: ${CHAPTERS[0].about}`),
    aim = useRef(-1);
  const openRef = useRef<string | null>(null),
    openAt = useRef(0),
    tall = useRef<Record<string, number>>({});

  useEffect(() => {
    const el = root.current!,
      t = (tl.current = createScrollTimeline({ lambda: 6 })),
      snd0 = (sound.current = createSound("arcana-sound", 0.55));
    const sheets = [...el.querySelectorAll<HTMLElement>("[data-sheet]")].map((n) => ({
      n,
      w: sheetWindow(n.dataset.sheet!),
      i: Math.max(
        0,
        CHAPTERS.findIndex((c) => c.id === n.dataset.sheet!.replace("2", "")),
      ),
      o: -1,
      inn: -1,
      out: -1,
    }));
    // the scene frames each card in the space its sheet leaves free, whatever the window or the sheet is doing
    const ui = sheets[0].n.parentElement!; // as tall as what the browser's bars leave visible
    const measure = () => {
      const h = stage.current?.clientHeight || 1;
      for (const { n } of sheets) scene.current?.free(n.dataset.sheet!, n.offsetTop / h);
      scene.current?.free("ui", ui.clientHeight / h);
      for (const n of el.querySelectorAll<HTMLElement>("[data-scroll]")) edge(n);
    };
    // a sheet that scrolls inside fades at the edge that has more, and can be focused to scroll with the keys
    const edge = (n: HTMLElement) => {
      const left = n.scrollHeight - n.clientHeight;
      n.toggleAttribute("data-more", left - n.scrollTop > 5);
      if (left > 5) n.tabIndex = 0;
      else n.removeAttribute("tabindex");
    };
    const onEdge = (e: Event) => {
      const n = e.target as HTMLElement;
      if (n.dataset?.scroll !== undefined) edge(n);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(stage.current!);
    ro.observe(ui);
    for (const { n } of sheets) ro.observe(n);
    el.addEventListener("scroll", onEdge, { capture: true, passive: true });
    // offered in the Cards menu, never asked for out of the blue; not needed where motion already arrives
    setAskTilt(isTouch() && !!tiltAsk() && !prefersReducedMotion());
    const moves = (e: DeviceOrientationEvent) => {
      if (e.gamma === null) return;
      setAskTilt(false);
      removeEventListener("deviceorientation", moves);
    };
    addEventListener("deviceorientation", moves);
    // without a picture (no WebGL, or a phone that threw it away) every stretch of the page shows its sheet, with no travel between
    let lost = false;
    const onLost = (e: Event) => {
      lost = e.type === "webglcontextlost";
    };
    for (const k of ["webglcontextlost", "webglcontextrestored"])
      stage.current!.addEventListener(k, onLost, true);
    // turning the phone or zooming, resizing the window or going full screen keeps the reader on the same card; bars sliding away change nothing
    let seen = t.target,
      locked = 0,
      w0 = innerWidth,
      page = document.documentElement.scrollHeight;
    const keep = () =>
      scrollTo({ top: seen * (document.documentElement.scrollHeight - innerHeight), behavior: "instant" });
    const onSize = () => {
      const h = document.documentElement.scrollHeight,
        moved = innerWidth !== w0 || h !== page;
      w0 = innerWidth;
      page = h;
      if (!moved) return;
      locked = performance.now() + 700;
      keep();
      requestAnimationFrame(keep);
      setTimeout(keep, 320);
    };
    addEventListener("resize", onSize);
    let cur = -1,
      dead = false;
    const reduced = prefersReducedMotion();
    el.dataset.live = "";
    const stop = startLoop((dt, time) => {
      const p = t.update(dt),
        x = p * TOTAL,
        c = chapterAt(p),
        plain = reduced || lost || !scene.current;
      if (performance.now() > locked) seen = t.target;
      for (const k of sheets) {
        const inn = plain ? 1 : smooth(span(x, k.w[0], k.w[0] + 0.12)),
          out = plain ? 0 : smooth(span(x, k.w[1], k.w[1] + 0.12)),
          page2 = k.n.dataset.sheet === "magician2",
          o = plain
            ? k.i === c && (c !== 1 || page2 === x > STARTS[1] + 0.78)
              ? 1
              : 0
            : Math.min(1, inn * 9) * Math.min(1, (1 - out) * 6);
        if (Math.abs(o - k.o) < 0.002 && Math.abs(inn - k.inn) < 0.0005 && Math.abs(out - k.out) < 0.0005)
          continue;
        k.o = o;
        k.inn = inn;
        k.out = out;
        k.n.style.opacity = String(o);
        k.n.style.visibility = o < 0.02 ? "hidden" : "visible";
        k.n.style.setProperty("--in", String(1 - inn));
        k.n.style.setProperty("--out", String(out));
      }
      if (c !== cur) {
        cur = c;
        setNow(c);
        setHint(null);
        setThree(false);
        setOpen(null);
      }
      if (openRef.current && Math.abs(scrollY - openAt.current) > 70) setOpen(null);
      scene.current?.frame(dt, time, p);
    });
    if (!hasWebGL()) setFlat(true);
    else
      void import("./scene")
        .then(({ createTable }) => {
          if (dead) return;
          return createTable({
            host: stage.current!,
            root: el,
            sound: snd0,
            goTo: (i) => t.goTo(restAt(i)),
            hint: setHint,
            suit: setSuit,
            three: () => setThree(true),
            ready: () => setReady(true),
          }).then((sc) => {
            if (dead) {
              sc.dispose();
              return;
            }
            scene.current = sc;
            measure();
          });
        })
        .catch((e) => {
          console.warn("Scene unavailable", e);
          if (!dead) setFlat(true);
        });
    return () => {
      dead = true;
      stop();
      ro.disconnect();
      removeEventListener("resize", onSize);
      removeEventListener("deviceorientation", moves);
      el.removeEventListener("scroll", onEdge, { capture: true });
      scene.current?.dispose();
      scene.current = null;
      snd0.dispose();
    };
  }, []);

  // folding and unfolding: the paper grows from where it was, and the card above moves over for it
  const toggle = useCallback((key: string) => {
    const n = root.current?.querySelector<HTMLElement>(`[data-sheet="${key}"]`);
    if (n) tall.current[key] = n.offsetHeight;
    openAt.current = scrollY;
    setOpen((o) => (o === key ? null : key));
    sound.current?.noise({ freq: 1900, dur: 0.14, gain: 0.3 });
  }, []);
  useIsoLayout(() => {
    const was = openRef.current;
    openRef.current = open;
    for (const key of [was, open]) {
      const n = key && root.current?.querySelector<HTMLElement>(`[data-sheet="${key}"]`);
      if (!n || was === open) continue;
      n.querySelector("[data-scroll]")?.scrollTo(0, 0);
      const h = n.offsetHeight,
        h0 = tall.current[key] ?? h;
      tall.current[key] = h;
      if (h0 !== h && !prefersReducedMotion())
        n.animate([{ height: `${h0}px` }, { height: `${h}px` }], {
          duration: 420,
          easing: "cubic-bezier(0.22, 1, 0.3, 1)",
        });
    }
  }, [open]);
  const fold = { open, toggle };
  const tilt = async () => {
    const r = await tiltAsk()
      ?.call(window.DeviceOrientationEvent)
      .catch(() => "denied");
    if (r) setAskTilt(false);
    setMenu(false);
    setHint(r === "granted" ? "Tilt your phone to move the foil" : "Tilt is off. Drag the cards instead.");
    setTimeout(() => setHint(null), 2600);
  };

  const go = useCallback((i: number) => {
    aim.current = i;
    setMenu(false);
    setThree(false);
    tl.current?.goTo(restAt(i));
    sound.current?.noise({ freq: 2600, dur: 0.07, gain: 0.25 });
  }, []);
  // a new card is announced, and if the pressed button went away with its sheet the focus moves to the new heading
  useEffect(() => {
    const t = setTimeout(() => {
      setSaid(`${CHAPTERS[now].card}: ${CHAPTERS[now].about}`);
      if (aim.current !== now) return;
      aim.current = -1;
      const h = root.current?.querySelector<HTMLElement>(`[data-sheet="${CHAPTERS[now].id}"] :is(h1, h2)`);
      if (h && document.activeElement === document.body) {
        h.tabIndex = -1;
        h.focus({ preventScroll: true });
      }
    }, 500);
    return () => clearTimeout(t);
  }, [now]);
  const pick = useCallback((i: number) => {
    setSuit(i);
    scene.current?.pickSuit(i);
  }, []);
  const back = useRef<HTMLElement | null>(null);
  const draw = useCallback(() => {
    const a = document.activeElement as HTMLElement | null;
    if (!a?.closest('[role="dialog"]')) back.current = a;
    setThree(true);
    scene.current?.drawThree(true);
  }, []);
  useEffect(() => {
    if (!three) {
      scene.current?.drawThree(false);
      return;
    }
    return () => {
      requestAnimationFrame(() => {
        if (back.current?.isConnected && document.activeElement === document.body)
          back.current.focus({ preventScroll: true });
        back.current = null;
      });
    };
  }, [three]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        setThree(false);
        setOpen(null);
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const at = tl.current!.target,
          r = e.key === "ArrowRight" ? 1 : -1,
          n = r > 0 ? STOPS.findIndex((q) => q > at + 0.004) : STOPS.findLastIndex((q) => q < at - 0.004);
        if (n >= 0) {
          setMenu(false);
          setThree(false);
          tl.current?.goTo(STOPS[n]);
          sound.current?.noise({ freq: 2600, dur: 0.07, gain: 0.25 });
        }
      }
      if (e.key === "f") scene.current?.flip();
      if (e.key === "s") scene.current?.shuffle();
      if (e.key === "3") draw();
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [go, draw]);
  const copy = async () => {
    if (await copyText(PERSON.email)) {
      setCopied(true);
      sound.current?.tone(880, { to: 1320, dur: 0.18 });
      setTimeout(() => setCopied(false), 1800);
    }
  };
  const single = now >= 1 && now <= 9;

  return (
    <main
      ref={root}
      data-variant="9"
      data-now={CHAPTERS[now].id}
      data-three={three || undefined}
      className={`${s.root} ${fontClass}`}
      style={{ height: `${(TOTAL + 1) * 100}vh` }}
    >
      <div className={s.stage} onScroll={(e) => e.currentTarget.scrollTo(0, 0)}>
        <div ref={stage} className={s.gl} data-ready={ready || undefined} aria-hidden="true" />
        <div className={s.vignette} aria-hidden="true" />

        <div className={s.ui}>
          <header className={s.hero} data-sheet="deck" data-open={open === "deck" || undefined}>
            <h1>
              <span>Uday</span> <span>Pratap Singh</span> <span>Parihar</span>
            </h1>
            <div className={s.calling}>
              <p className={s.role}>{PERSON.headline}</p>
              <p className={s.sum}>{PERSON.summary}</p>
              <p>{PERSON.availability}</p>
            </div>
            <div className={s.heroAct}>
              <button type="button" className={s.wax} onClick={() => go(1)}>
                Deal the first card
              </button>
              <button
                type="button"
                className={s.sumBtn}
                aria-expanded={open === "deck"}
                onClick={() => toggle("deck")}
              >
                {open === "deck" ? "Show less" : "What I do"}
              </button>
              <span>or keep scrolling.{!flat && " Drag the cards to spin them."}</span>
            </div>
          </header>

          <AboutSheets fold={fold} />
          <RoleSheet id="delivo" card="chariot" fold={fold} />
          <RoleSheet id="tradyon" card="oracle" fold={fold} />
          <RoleSheet id="akin" card="lovers" fold={fold} />
          <ProjectSheet id="fieldops" card="emperor" fold={fold} />
          <ProjectSheet id="ehr" card="hermit" fold={fold} />
          <ProjectSheet id="ecommerce" card="wheel" fold={fold} />
          <ProjectSheet id="ticketing" card="tower" fold={fold} />
          <ProjectSheet id="copytrading" card="moon" fold={fold} />
          <SkillSheet pick={pick} active={suit} />
          <section className={s.spread} data-sheet="spread" aria-label="The spread">
            <h2>The whole spread</h2>
            <p>Nine cards, face up. Pick one to read it again.</p>
            <ol>
              {CHAPTERS.slice(1, 10).map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => go(i + 1)}
                    onPointerEnter={() => scene.current?.lift(i + 1)}
                    onPointerLeave={() => scene.current?.lift(-1)}
                    onFocus={() => scene.current?.lift(i + 1)}
                    onBlur={() => scene.current?.lift(-1)}
                  >
                    <i>{c.num}</i>
                    {c.card}
                    <b>{c.about}</b>
                  </button>
                </li>
              ))}
            </ol>
          </section>
          <ContactSheet copied={copied} copy={copy} drawThree={draw} />

          {three && (
            <div className={s.three} role="dialog" aria-label="Three cards drawn">
              <p>
                <b>Past</b>Delivo
              </p>
              <p>
                <b>Present</b>Akin
              </p>
              <p>
                <b>Future</b>
                <a href={PERSON.emailHref}>{PERSON.email}</a>
              </p>
              <button type="button" autoFocus onClick={() => setThree(false)}>
                Put them back
              </button>
            </div>
          )}

          <p className={s.hint} data-on={hint ? "" : undefined} aria-live="polite">
            {hint}
          </p>
          <p className={s.sr} role="status">
            {said}
          </p>

          <div className={s.tools}>
            {single && (
              <button type="button" hidden={!ready} onClick={() => scene.current?.flip()}>
                Turn over
              </button>
            )}
            {!single && (
              <button type="button" hidden={!ready} onClick={() => scene.current?.shuffle()}>
                Shuffle
              </button>
            )}
            <button
              type="button"
              aria-pressed={snd}
              onClick={() => {
                sound.current?.setOn(!snd);
                setSnd(!snd);
                setTimeout(() => sound.current?.noise({ freq: 1800, dur: 0.12, gain: 0.4 }), 60);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 9v6h4l5 4V5L7 9Z" />
                {snd ? (
                  <path d="M15 8q3 4 0 8M18 5q5 7 0 14" fill="none" stroke="currentColor" strokeWidth="1.8" />
                ) : (
                  <path d="M15.5 9l6 6M21.5 9l-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" />
                )}
              </svg>
              <span>{snd ? "Sound on" : "Sound off"}</span>
            </button>
          </div>

          <nav className={s.hand} data-open={menu || undefined} aria-label="Cards">
            <button type="button" className={s.deckBtn} aria-expanded={menu} onClick={() => setMenu(!menu)}>
              {menu ? "Close" : "Cards"}
            </button>
            <ol>
              {CHAPTERS.map((c, i) => (
                <li key={c.id} style={{ ["--k" as string]: i - 6 }}>
                  <button
                    type="button"
                    aria-current={i === now ? "step" : undefined}
                    onClick={() => go(i)}
                    aria-label={`${c.card}: ${c.about}`}
                  >
                    <i>
                      {c.num || (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d={GLYPH[c.id]} />
                        </svg>
                      )}
                    </i>
                    <span>
                      {c.card}
                      <b>{c.about}</b>
                    </span>
                  </button>
                </li>
              ))}
              {askTilt && (
                <li className={s.tilt}>
                  <button type="button" onClick={tilt}>
                    <i>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          d="M8 2h8v20H8zM3 7l-2 5 2 5M21 7l2 5-2 5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        />
                      </svg>
                    </i>
                    <span>
                      Tilt the cards<b>Use my phone's motion</b>
                    </span>
                  </button>
                </li>
              )}
            </ol>
          </nav>
        </div>
      </div>
    </main>
  );
}
