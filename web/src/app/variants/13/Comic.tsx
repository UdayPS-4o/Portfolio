"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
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
import { PANELS, SKILLS } from "./Panels";
import type { Engine } from "./scene/engine";
import s from "./comic.module.css";

const LAST = PANELS.length - 1,
  STARS = 5;
const Star = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" className={on ? s.starOn : s.star} aria-hidden="true">
    <path d="M12 1.8l3 6.7 7.3.7-5.5 4.9 1.6 7.2L12 17.5l-6.4 3.8 1.6-7.2L1.7 9.2 9 8.5z" />
  </svg>
);

export default function Comic({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    cards = useRef<(HTMLElement | null)[]>([]),
    poster = useRef<HTMLDialogElement>(null),
    mapBtn = useRef<HTMLButtonElement>(null),
    dog = useRef<HTMLButtonElement>(null);
  const engine = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    openAt = useRef(0),
    aim = useRef({ i: 0, t: -1e9 }),
    cur = useRef(0),
    carry = useRef(false),
    copyT = useRef(0);
  const [now, setNow] = useState(0),
    [ready, setReady] = useState(false),
    [flat, setFlat] = useState(false),
    [sound, setSound] = useState(false),
    [open, setOpen] = useState(-1),
    [map, setMap] = useState(false),
    [pouch, setPouch] = useState(0),
    [stars, setStars] = useState<number[]>([]),
    [copied, setCopied] = useState(false),
    [hits, setHits] = useState<Record<number, number>>({}),
    [say, setSay] = useState(""),
    [photo, setPhoto] = useState("");

  const go = useCallback((i: number) => {
    const n = clamp(i, 0, LAST);
    aim.current = { i: n, t: performance.now() };
    setMap(false);
    setOpen(-1);
    tl.current?.goTo(n / LAST);
  }, []);
  const turn = useCallback(
    (d: number) =>
      go(
        (performance.now() - aim.current.t < 1800
          ? aim.current.i
          : Math.round((tl.current?.target ?? 0) * LAST)) + d,
      ),
    [go],
  );

  useEffect(() => {
    const reduced = prefersReducedMotion(),
      line = createScrollTimeline({ lambda: 6 }),
      sd = createSound("v13-sound", 0.5);
    tl.current = line;
    snd.current = sd;
    let dead = false;
    const layout = (raw: number) => {
      const step = reduced ? Math.round(raw) : raw;
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = step - i,
          k = smooth(span(Math.abs(d), 0.2, 0.36)),
          on = k < 0.98;
        // whoever was in the card that leaves (keyboard or screen reader) lands in the one that arrives
        if (!on && el.style.visibility !== "hidden" && el.contains(document.activeElement))
          carry.current = true;
        el.style.opacity = on ? "1" : "0";
        el.style.visibility = on ? "visible" : "hidden";
        el.style.transform =
          k > 0
            ? `translate3d(${(i % 2 ? -1 : 1) * -k * 60}px, ${(d < 0 ? 1 : -1) * k * 70}px, 0) rotate(${(d < 0 ? 1 : -1) * k * 7}deg) scale(${1 - k * 0.25})`
            : "";
        el.toggleAttribute("data-on", k < 0.4);
        if (carry.current && k < 0.4) {
          carry.current = false;
          if (document.activeElement === document.body) el.focus({ preventScroll: true });
        }
      });
      const n = Math.round(step);
      if (n !== cur.current) {
        cur.current = n;
        setNow(n);
      }
      if (openAt.current >= 0 && Math.abs(line.target * LAST - openAt.current) > 0.15) {
        openAt.current = -1;
        setOpen(-1);
        setMap(false);
      }
    };
    // a new window size changes the length of the page: stay in the same panel
    let tall = document.documentElement.scrollHeight;
    const stay = () => {
      const h = document.documentElement.scrollHeight;
      if (h === tall) return;
      tall = h;
      line.goTo(line.target, "instant");
    };
    addEventListener("resize", stay);
    const stop = startLoop((dt, t) => {
      const st = line.update(dt) * LAST;
      layout(st);
      engine.current?.frame(st, dt, t);
    });
    if (!hasWebGL()) setFlat(true);
    else
      void (async () => {
        try {
          const { createEngine } = await import("./scene/engine");
          if (dead || !root.current || !canvas.current) return;
          const font = getComputedStyle(root.current).getPropertyValue("--bang");
          await document.fonts.load(`80px ${font}`, "POW! 0123456789").catch(() => null);
          if (dead) return;
          const made = await createEngine(
            canvas.current,
            {
              font,
              reduced,
              names: PANELS.map((x) => x.nav),
              sound: sd,
              onPouch: setPouch,
              onStar: (i) => {
                setStars((a) => (a.includes(i) ? a : [...a, i]));
                setSay("Star collected");
              },
              onHit: (i, n) => setHits((h) => ({ ...h, [i]: n })),
              onCursor: (c) => {
                if (canvas.current) canvas.current.style.cursor = c;
              },
            },
            () => dead,
          );
          if (dead) return made.dispose();
          engine.current = made;
          made.frame(line.progress * LAST, 0, 0);
          if (process.env.NODE_ENV !== "production") Object.assign(canvas.current, { comic: made });
          setReady(true);
        } catch (e) {
          console.warn("3D scene unavailable", e);
          setFlat(true);
        }
      })();
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || poster.current?.open) return;
      if (e.key === "Escape") {
        setOpen(-1);
        setMap((m) => {
          if (m) mapBtn.current?.focus({ preventScroll: true });
          return false;
        });
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        turn(1);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        turn(-1);
      }
    };
    addEventListener("keydown", key);
    return () => {
      dead = true;
      stop();
      removeEventListener("keydown", key);
      removeEventListener("resize", stay);
      clearTimeout(copyT.current);
      engine.current?.dispose();
      engine.current = null;
      sd.dispose();
    };
  }, [turn]);

  // five stars: the back cover unrolls
  useEffect(() => {
    if (stars.length < STARS) return;
    setPhoto(engine.current?.groupPhoto() ?? "");
    const t = setTimeout(() => {
      if (!poster.current?.open) poster.current?.showModal();
    }, 900);
    return () => clearTimeout(t);
  }, [stars]);

  const show = (i: number) => {
    openAt.current = (tl.current?.target ?? 0) * LAST;
    setOpen((o) => (o === i ? -1 : i));
  };
  const toggleSound = () => {
    const v = !sound;
    snd.current?.setOn(v);
    setSound(v);
    if (v) snd.current?.tone(660, { dur: 0.2, to: 990, type: "triangle" });
  };
  const press = (i: number) => {
    setPouch(i);
    engine.current?.pouch(i);
  };

  // page corner: pull it far enough and the page turns
  const pull = useRef<{ x: number; y: number; id: number; far: number; dragged: boolean } | null>(null);
  const setFold = (v: number) => dog.current?.style.setProperty("--fold", `${v}px`);
  const endPull = (e: React.PointerEvent) => {
    const p = pull.current;
    if (!p || p.id !== e.pointerId) return;
    pull.current = null;
    dog.current?.style.removeProperty("--fold");
    dog.current?.removeAttribute("data-pull");
    if (e.type === "pointerup" && p.far > 70) turn(now === LAST ? -LAST : 1);
  };

  const playButtons = (i: number) => {
    const p = PANELS[i];
    return (
      <div className={s.play}>
        <button type="button" className={s.hit} disabled={!ready} onClick={() => engine.current?.punch(i)}>
          {p.play}
        </button>
        {p.balloon && (
          <button
            type="button"
            className={s.hit}
            disabled={!ready}
            onClick={() => engine.current?.throwIt(i)}
          >
            {p.balloon}
          </button>
        )}
        {p.star !== undefined && !stars.includes(p.star) && (
          <button
            type="button"
            className={s.secret}
            disabled={!ready}
            onClick={(e) => {
              (e.currentTarget.parentElement?.querySelector("button") as HTMLElement | null)?.focus({
                preventScroll: true,
              });
              engine.current?.collect(p.star!);
            }}
          >
            Collect the star hidden in this panel
          </button>
        )}
        {hits[i] >= 3 && i > 4 && i < 10 && <span className={s.ko}>K.O.</span>}
      </div>
    );
  };

  return (
    <div ref={root} data-variant="13" className={`${s.root} ${fonts}`} data-flat={flat || undefined}>
      <div className={s.track} aria-hidden="true" />
      <canvas
        ref={canvas}
        className={s.canvas}
        aria-hidden="true"
        onMouseDown={(e) => e.preventDefault()}
        data-ready={ready || undefined}
      />
      <main className={s.stage}>
        {PANELS.map((p, i) => {
          const ref = (el: HTMLElement | null) => {
            cards.current[i] = el;
          };
          if (i === 0)
            return (
              <section
                key={p.id}
                ref={ref}
                tabIndex={-1}
                className={`${s.card} ${s.cover}`}
                aria-label="Cover"
              >
                <h1 className={s.logo}>
                  <span>Uday Pratap</span> <span>Singh Parihar</span>
                </h1>
                <p className={s.strap}>{PERSON.headline}</p>
                <p className={s.blurb}>{PERSON.summary}</p>
                <div className={s.price}>
                  <b>Issue No. 1</b>
                  <span>{PERSON.availability}</span>
                </div>
                <div className={s.play}>
                  <button type="button" className={s.next} onClick={() => go(1)}>
                    Scroll to leap in
                  </button>
                  <button
                    type="button"
                    className={s.hit}
                    disabled={!ready}
                    onClick={() => engine.current?.punch(0)}
                  >
                    {p.play}
                  </button>
                </div>
              </section>
            );
          return (
            <section
              key={p.id}
              ref={ref}
              tabIndex={-1}
              aria-labelledby={`h-${p.id}`}
              className={`${s.card} ${i % 2 ? s.right : s.left}`}
              data-open={open === i || undefined}
              data-wide={p.wide}
              data-villain={(i > 4 && i < 10) || undefined}
            >
              <p className={s.kicker}>{p.kicker}</p>
              <div className={s.scroll} tabIndex={open === i ? 0 : undefined}>
                <h2 id={`h-${p.id}`}>{p.title}</h2>
                {p.sub && <p className={s.sub}>{p.sub}</p>}
                {p.lead && <div className={s.lead}>{p.lead}</div>}
                {p.numbers && (
                  <ul className={s.numbers}>
                    {p.numbers.map((m) => (
                      <li key={m.label}>
                        <b>{m.value}</b>
                        <span>{m.label}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {p.id === "belt" && (
                  <>
                    <div className={s.tabs} role="group" aria-label="Pouches">
                      {SKILLS.map((g, j) => (
                        <button key={g.id} type="button" aria-pressed={pouch === j} onClick={() => press(j)}>
                          {g.title}
                        </button>
                      ))}
                    </div>
                    <p className={s.found} aria-live="polite">
                      <b>{SKILLS[pouch].title}:</b> {SKILLS[pouch].items.join(", ")}
                    </p>
                  </>
                )}
                {p.id === "letters" && (
                  <>
                    <p className={s.lead}>
                      {PERSON.availability} {PERSON.location}.
                    </p>
                    <div className={s.mail}>
                      <a href={PERSON.emailHref}>{PERSON.email}</a>
                      <button
                        type="button"
                        onClick={async () => {
                          if (await copyText(PERSON.email)) {
                            setCopied(true);
                            snd.current?.tone(880, { dur: 0.2 });
                            clearTimeout(copyT.current);
                            copyT.current = window.setTimeout(() => setCopied(false), 1800);
                          }
                        }}
                      >
                        {copied ? "Copied!" : "Copy"}
                      </button>
                    </div>
                    <ul className={s.links}>
                      <li>
                        <a href={PERSON.phoneHref}>{PERSON.phone}</a>
                      </li>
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
                )}
                {p.more && <div className={s.more}>{p.more}</div>}
                {p.id === "belt" && (
                  <dl className={`${s.more} ${s.all}`}>
                    {SKILLS.map((g) => (
                      <div key={g.id} data-now={pouch === SKILLS.indexOf(g) || undefined}>
                        <dt>{g.title}</dt>
                        <dd>{g.items.join(", ")}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
              <div className={s.foot}>
                {p.moreLabel && (
                  <button type="button" className={s.read} aria-expanded={open === i} onClick={() => show(i)}>
                    {open === i ? "Close" : p.moreLabel}
                  </button>
                )}
                {playButtons(i)}
              </div>
            </section>
          );
        })}
      </main>

      <nav className={s.nav} aria-label="Panels" data-map={map || undefined}>
        <button
          ref={mapBtn}
          type="button"
          className={s.mapBtn}
          aria-expanded={map}
          onClick={() => {
            openAt.current = (tl.current?.target ?? 0) * LAST;
            setMap((m) => !m);
          }}
        >
          {map ? "Close" : `Panel ${now + 1} / ${PANELS.length}`}
        </button>
        <ol className={s.map}>
          {PANELS.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                aria-current={now === i ? "step" : undefined}
                data-ko={(hits[i] >= 3 && i > 4 && i < 10) || undefined}
                onClick={() => {
                  go(i);
                  mapBtn.current?.focus({ preventScroll: true });
                }}
              >
                <i aria-hidden="true">{i + 1}</i>
                <span>{p.nav}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className={s.tools}>
        <button type="button" className={s.tool} aria-pressed={sound} onClick={toggleSound}>
          {sound ? "Sound on" : "Sound off"}
        </button>
        <button
          type="button"
          className={s.tool}
          disabled={stars.length < STARS}
          aria-label={`${stars.length} of ${STARS} hidden stars found${stars.length < STARS ? "" : ". Open the back cover"}`}
          onClick={() => poster.current?.showModal()}
        >
          {Array.from({ length: STARS }, (_, i) => (
            <Star key={i} on={i < stars.length} />
          ))}
        </button>
      </div>
      <button
        ref={dog}
        type="button"
        className={s.corner}
        aria-label={now === LAST ? "Back to the cover" : "Turn to the next panel"}
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0 || e.ctrlKey) return;
          e.currentTarget.removeAttribute("data-skip");
          pull.current = { x: e.clientX, y: e.clientY, id: e.pointerId, far: 0, dragged: false };
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.setAttribute("data-pull", "");
        }}
        onPointerMove={(e) => {
          const p = pull.current;
          if (!p || p.id !== e.pointerId) return;
          p.far = Math.hypot(e.clientX - p.x, e.clientY - p.y);
          if (p.far > 6) p.dragged = true;
          setFold(clamp(64 + p.far * 0.8, 64, 330));
        }}
        onPointerUp={(e) => {
          if (pull.current?.id !== e.pointerId) return;
          const d = pull.current?.dragged;
          endPull(e);
          e.currentTarget.toggleAttribute("data-skip", !!d);
        }}
        onPointerCancel={endPull}
        onLostPointerCapture={endPull}
        onClick={(e) => {
          // the click that ends a drag has done its work already; Enter and Space always count
          if (e.detail && e.currentTarget.hasAttribute("data-skip")) {
            e.currentTarget.removeAttribute("data-skip");
            return;
          }
          turn(now === LAST ? -LAST : 1);
        }}
      >
        <span>{now === LAST ? "Cover" : "Next"}</span>
      </button>
      <p className={s.sr} role="status">
        {say && stars.length ? `${say}: ${stars.length} of ${STARS}` : ""}
      </p>

      <dialog
        ref={poster}
        className={s.poster}
        aria-label="Back cover poster"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className={s.sheet}>
          <p className={s.posterTop}>You found all five stars</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {photo && <img src={photo} alt="The hero on his roof, with all five villains seeing stars" />}
          <p className={s.posterBig}>To be continued</p>
          <p className={s.posterSub}>{PERSON.availability}</p>
          <a className={s.next} href={PERSON.emailHref}>
            {PERSON.email}
          </a>
          <div className={s.posterEnd}>
            {photo && (
              <a className={s.hit} href={photo} download="issue-no-1.jpg">
                Save the picture
              </a>
            )}
            <button type="button" className={s.hit} onClick={() => poster.current?.close()}>
              Close
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
