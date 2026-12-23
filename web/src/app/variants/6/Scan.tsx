"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as RK,
  type PointerEvent as RP,
} from "react";
import { PERSON } from "../_shared/content";
import {
  clamp,
  copyText,
  createScrollTimeline,
  createSound,
  hasWebGL,
  prefersReducedMotion,
  startLoop,
} from "../_shared/kit";
import type { Engine, Free, Picked } from "./engine";
import { N, STOPS } from "./manifest";
import Panels from "./Panels";
import s from "./scan.module.css";

const SPEEDS = ["Stopped", "Slow", "Normal", "Fast"],
  RATE = [0, 0.055, 0.12, 0.26];
const ICON: Record<string, string> = {
  start: "M3 20V5h18v15M7 20V9h10v11",
  about: "M6 20V9a6 6 0 0 1 12 0v11zM9 20v-6h6v6M10 4h4",
  delivo: "M3 7h18v13H3zM3 11h18M3 16h18M8 7v13M16 7v13",
  tradyon: "M3 8h18v12H3zM9 8V5h6v3M3 13h18",
  akin: "M6 7h12v13H6zM9 7V3h6v4M10 7v13M14 7v13",
  fieldops: "M3 7l9-4 9 4v13H3zM3 7h18M12 7v5",
  ehr: "M5 9h14l2 11H3zM9 9V6h6v3M12 12v5M9.5 14.5h5",
  ecommerce: "M5 8h14l1 12H4zM9 11V6a3 3 0 0 1 6 0v5",
  ticketing: "M3 7h18v13H3zM3 11h18M7 9v4M17 9v4",
  copytrading: "M3 7h18v12H3zM15 11h6v4h-6z",
  skills: "M2 10h20l-2 9H4zM7 10V7h4v3M14 10V6h3v4",
  contact: "M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM15 7v10",
};

const Key = ({ l, v, act }: { l: string; v: boolean; act(): void }) => (
  <button type="button" className={s.key} aria-pressed={v} onClick={act}>
    <i aria-hidden="true" />
    {l}
  </button>
);

export default function Scan({ font }: { font: string }) {
  const cv = useRef<HTMLCanvasElement>(null),
    label = useRef<HTMLDivElement>(null),
    ring = useRef<HTMLDivElement>(null),
    marker = useRef<HTMLElement>(null),
    list = useRef<HTMLOListElement>(null),
    egg = useRef<HTMLDivElement>(null);
  const eng = useRef<Engine | null>(null),
    tl = useRef<ReturnType<typeof createScrollTimeline> | null>(null),
    snd = useRef<ReturnType<typeof createSound> | null>(null),
    speed = useRef(0);
  const [on, setOn] = useState(0),
    [open, setOpen] = useState(false),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [gone, setGone] = useState(false);
  const [hov, setHov] = useState<Picked>(null),
    [pk, setPk] = useState<Picked>(null),
    [mode, setMode] = useState({
      filter: "all" as "all" | "organic" | "metal",
      bw: false,
      invert: false,
      zoom: false,
    });
  const [sound, setSound] = useState(false),
    [dial, setDial] = useState(0),
    [menu, setMenu] = useState(false),
    [desk, setDesk] = useState(false),
    [copied, setCopied] = useState(false),
    [screening, setScreening] = useState(0),
    [touched, setTouched] = useState(false);

  const drag = useRef<{ dx: number; dy: number; x: number; y: number; moved: boolean } | null>(null);
  const click = useCallback(() => {
    snd.current?.noise({ dur: 0.03, freq: 2600, gain: 0.25 });
    snd.current?.tone(190, { dur: 0.05, type: "square", gain: 0.06 });
  }, []);
  const follow = useRef(-1);
  const go = useCallback((i: number) => {
    const el = document.getElementById(STOPS[i].id),
      inside = follow.current >= 0 || !!document.activeElement?.closest('main, ol[data-open="true"]');
    if (inside && el?.dataset.on === "true") {
      follow.current = -1;
      el.focus({ preventScroll: true });
    } else follow.current = inside ? i : -1;
    speed.current = 0;
    setDial(0);
    setMenu(false);
    tl.current?.goTo(clamp(i, 0, N - 1) / (N - 1));
  }, []);
  const screen = useCallback(() => setScreening((v) => v + 1), []);

  useEffect(() => {
    const t = (tl.current = createScrollTimeline({ lambda: 6 })),
      S = (snd.current = createSound("v6-sound", 0.5));
    let dead = false,
      goal = 0,
      goalT = -1e9,
      last = -1,
      carry = 0,
      rollT = 0,
      seat = 0,
      free: Free[] | null = null;
    const upright = () => innerWidth / innerHeight < 0.85,
      small = () => upright() || innerWidth <= 820 || innerHeight <= 480;
    // what each closed card leaves free; an open report covers the bag on purpose and must not move the camera
    const card = () => {
      const top = (document.querySelector<HTMLElement>(`.${s.nav} [aria-current]`)?.offsetHeight || 48) + 9,
        up = upright(),
        old = free;
      free = small()
        ? STOPS.map((x, i) => {
            const el = document.getElementById(x.id);
            return !el || (old && el.dataset.open === "true")
              ? (old?.[i] ?? { x0: 0, y0: top, x1: innerWidth, y1: innerHeight * 0.45 })
              : {
                  x0: 0,
                  y0: top,
                  x1: up ? innerWidth : el.offsetLeft,
                  y1: up ? el.offsetTop - 6 : innerHeight - 10,
                };
          })
        : null;
      eng.current?.fit(free);
    };
    const L = ring.current!,
      lens = { x: 0, y: 0, r: 0, tr: 0, free: false };
    // until someone grabs it, the lens rests somewhere worth looking at
    const home = (i: number, k: number) => {
      const f = free?.[i],
        r = f
          ? clamp((f.y1 - f.y0) * 0.17, 38, i ? clamp(innerWidth * 0.15, 58, 104) : 58)
          : clamp(innerHeight * 0.125, 72, 124),
        q = eng.current?.spot(i);
      const hx = clamp(q?.x ?? innerWidth * 0.3, r + 4, f ? f.x1 - r - 14 : innerWidth * 0.6),
        hy = clamp(
          q?.y ?? innerHeight * 0.42,
          f ? f.y0 + r + 8 : 170,
          f ? f.y1 - r - 12 : innerHeight * 0.68,
        );
      lens.x += (hx - lens.x) * k;
      lens.y += (hy - lens.y) * k;
      lens.tr = r;
    };
    card();
    home(0, 1);
    const wh = () => {
      lens.x = clamp(lens.x, 30, window.innerWidth - 30);
      lens.y = clamp(lens.y, 60, window.innerHeight - 40);
      card();
    };
    window.addEventListener("resize", wh);
    (L as HTMLDivElement & { lens?: typeof lens }).lens = lens;
    if (!hasWebGL()) setFailed(true);
    else
      void Promise.all([import("./engine"), document.fonts.load(`700 40px ${font}`).catch(() => null)])
        .then(async ([m]) => {
          if (dead) return;
          try {
            const made = m.createEngine(cv.current!, {
              font,
              reduced: prefersReducedMotion(),
              label: label.current!,
              edge: () =>
                document.querySelector<HTMLElement>(
                  `.${s.root} [data-on="true"][inert="false"], .${s.root} section[data-on="true"]`,
                )?.offsetLeft ?? innerWidth * 0.6,
              onHover: setHov,
              onPick: setPk,
              onLamp: screen,
              thud(k) {
                if (k === "roll") {
                  const n = performance.now();
                  if (n - rollT > 170) {
                    rollT = n;
                    S.noise({ dur: 0.16, freq: 210, q: 2, gain: 0.16 });
                  }
                } else if (k === "curtain") S.noise({ dur: 0.34, freq: 520, to: 160, q: 0.8, gain: 0.35 });
                else if (k === "alarm") {
                  S.tone(880, { dur: 0.13, type: "square", gain: 0.05 });
                  S.tone(660, { dur: 0.16, type: "square", gain: 0.05, delay: 0.14 });
                } else if (k === "clink")
                  for (let i = 0; i < 5; i++)
                    S.tone(1900 + Math.random() * 2400, {
                      dur: 0.16,
                      type: "triangle",
                      gain: 0.07,
                      delay: i * 0.035,
                    });
                else {
                  S.tone(1240, { dur: 0.09, gain: 0.12 });
                  S.tone(120, { dur: 0.12, gain: 0.25 });
                }
              },
            });
            await made.compiled;
            if (dead) return made.dispose();
            eng.current = made;
            setPk(null);
            setReady(true);
            card();
          } catch (e) {
            console.warn(e);
            if (!dead) setFailed(true);
          }
        })
        .catch(() => {
          if (!dead) setFailed(true);
        });
    const stop = startLoop((dt, time) => {
      if (speed.current) {
        carry +=
          (RATE[speed.current] / (N - 1)) * 2.2 * dt * (document.documentElement.scrollHeight - innerHeight);
        const px = Math.floor(carry);
        carry -= px;
        if (px) window.scrollBy({ top: px, behavior: "instant" });
        if (t.target > 0.999) {
          speed.current = 0;
          setDial(0);
        }
      }
      const p = t.update(dt),
        q = p * (N - 1),
        near = Math.round(q),
        shown = Math.abs(q - near) < 0.36 || prefersReducedMotion() ? near : -1;
      if (shown !== last) {
        last = shown;
        setOn(shown);
        setOpen(false);
        if (!speed.current) setDesk(false);
      }
      if (near !== seat) {
        seat = near;
        card();
        if (!drag.current) lens.free = false;
      } // left where it was dropped until the next bag comes
      const ol = list.current;
      if (marker.current && ol) {
        const c = (i: number) => {
            const l = ol.children[Math.min(N - 1, i)] as HTMLElement;
            return l.offsetLeft + l.offsetWidth / 2;
          },
          k = Math.floor(q);
        marker.current.style.transform = `translateX(${c(k) + (c(k + 1) - c(k)) * (q - k)}px)`;
      }
      const e = eng.current;
      if (e) {
        if (!lens.free) home(near, prefersReducedMotion() ? 1 : 1 - Math.exp(-5 * dt));
        lens.r += (lens.tr - lens.r) * (1 - Math.exp(-7 * dt));
        e.lens.x = lens.x;
        e.lens.y = lens.y;
        e.lens.r = lens.r;
        L.style.transform = `translate3d(${lens.x}px,${lens.y}px,0)`;
        L.style.setProperty("--r", `${lens.r}px`);
        e.frame(dt, time, p);
      }
    });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (document.activeElement?.closest('ol[data-open="true"]'))
          document.querySelector<HTMLElement>(`.${s.manifest}`)?.focus();
        setMenu(false);
        setDesk(false);
        setOpen(false);
        eng.current?.pick(Math.max(1, last), null);
        eng.current?.peek(Math.max(1, last), null);
        setPk(null);
        setHov(null);
        setScreening(0);
        return;
      }
      const el = e.target as HTMLElement;
      if (e.altKey || e.metaKey || e.ctrlKey || el.closest("[data-keys]")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const now = performance.now(),
          from = now - goalT < 1200 ? goal : Math.round(t.target * (N - 1));
        goal = clamp(from + (e.key === "ArrowRight" ? 1 : -1), 0, N - 1);
        goalT = now;
        go(goal);
      }
    };
    const away = (e: PointerEvent) => {
      follow.current = -1;
      const el = e.target as HTMLElement;
      if (el.closest?.(`.${s.desk}`)) return;
      setDesk(false);
      if (speed.current && (e.pointerType !== "mouse" || el.closest?.("main"))) {
        speed.current = 0;
        setDial(0);
      } // a hand on the page stops the belt
    };
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", away);
    return () => {
      dead = true;
      stop();
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", wh);
      eng.current?.dispose();
      eng.current = null;
      S.dispose();
    };
  }, [font, go, screen]);

  useEffect(() => {
    eng.current?.setMode(mode);
  }, [mode, ready]);
  // a jump from inside a card or the menu takes the focus along; `on` passes other stops on the way
  useEffect(() => {
    if (on < 0 || on !== follow.current) return;
    follow.current = -1;
    document.getElementById(STOPS[on].id)?.focus({ preventScroll: true });
  }, [on]);
  useEffect(() => {
    if (on < 1 || open) return;
    const el = document.getElementById(STOPS[on].id);
    el?.scrollTo(0, 0);
    el?.lastElementChild?.scrollTo(0, 0);
  }, [on, open]);
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => setGone(true), 2200);
    return () => clearTimeout(id);
  }, [ready]);
  useEffect(() => {
    if (!screening) return;
    const el = egg.current;
    const at = (x: number, y: number) => {
        if (!el) return;
        el.style.transform = `translate3d(${x}px,${y}px,0)`;
        el.style.setProperty("--dx", `${Math.min(0, innerWidth - 304 - x)}px`);
      },
      mv = (e: PointerEvent) => at(e.clientX, e.clientY);
    at(innerWidth * 0.4, innerHeight * 0.45);
    window.addEventListener("pointermove", mv);
    [0, 0.5, 1].forEach((d) =>
      snd.current?.tone(520 + d * 300, { dur: 0.4, type: "sawtooth", gain: 0.05, delay: d }),
    );
    const id = setTimeout(() => setScreening(0), 7000);
    return () => {
      clearTimeout(id);
      window.removeEventListener("pointermove", mv);
    };
  }, [screening]);

  const copy = async () => {
    if (await copyText(PERSON.email)) {
      setCopied(true);
      snd.current?.tone(90, { dur: 0.2, gain: 0.5 });
      snd.current?.noise({ dur: 0.08, freq: 400, gain: 0.4 });
      setTimeout(() => setCopied(false), 6000);
    }
  };
  type LensT = { x: number; y: number; free: boolean };
  const lensOf = () => (ring.current as (HTMLDivElement & { lens?: LensT }) | null)?.lens;
  const lDown = (e: RP) => {
    if (e.button || e.ctrlKey) return;
    const l = lensOf();
    if (!l) return;
    drag.current = { dx: l.x - e.clientX, dy: l.y - e.clientY, x: e.clientX, y: e.clientY, moved: false };
    ring.current!.setPointerCapture(e.pointerId);
    ring.current!.dataset.held = "1";
    click();
  };
  const lMove = (e: RP) => {
    const l = lensOf(),
      d = drag.current;
    if (!l) return;
    if (!d) {
      if (e.pointerType === "mouse") eng.current?.hoverAt(e.clientX, e.clientY);
      return;
    }
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      d.moved = l.free = true;
      setTouched(true);
    }
    l.x = clamp(e.clientX + d.dx, 20, innerWidth - 20);
    l.y = clamp(e.clientY + d.dy, 40, innerHeight - 20);
  };
  const lUp = (e: RP) => {
    const d = drag.current;
    drag.current = null;
    if (ring.current) ring.current.dataset.held = "0";
    if (d && e.type === "pointercancel") {
      const l = lensOf();
      if (l) l.free = false;
    } // the finger was scrolling the page
    if (d && !d.moved && e.type === "pointerup")
      eng.current?.tap(e.clientX, e.clientY, e.pointerType === "touch");
  };
  const lKey = (e: RK) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const l = lensOf(),
      d = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key];
    if (!l || !d) return;
    e.preventDefault();
    l.free = true;
    l.x = clamp(l.x + d[0], 20, innerWidth - 20);
    l.y = clamp(l.y + d[1], 40, innerHeight - 20);
    setTouched(true);
  };

  const setSpeed = (v: number) => {
    const n = clamp(v, 0, 3);
    speed.current = n;
    setDial(n);
    click();
  };
  const dl = useRef<{ x: number; v: number; moved: boolean } | null>(null);
  const dDown = (e: RP) => {
    if (e.button || e.ctrlKey) return;
    dl.current = { x: e.clientX - e.clientY, v: dial, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const dMove = (e: RP) => {
    if (!dl.current) return;
    const d = e.clientX - e.clientY - dl.current.x;
    if (Math.abs(d) > 5) dl.current.moved = true;
    const v = clamp(Math.round(dl.current.v + d / 26), 0, 3);
    if (dl.current.moved && v !== dial) setSpeed(v);
  };
  const dUp = () => {
    if (dl.current && !dl.current.moved) setSpeed((dial + 1) % 4);
    dl.current = null;
  };
  const dKey = (e: RK) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const d = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key];
    if (d) {
      e.preventDefault();
      setSpeed(dial + d);
    }
  };

  const f = hov ?? pk,
    thing = f ? STOPS[f.stop].things.find((t) => t.id === f.id) : null;
  const flip = (m: Partial<typeof mode>) => {
    setMode((o) => ({ ...o, ...m }));
    click();
  };

  return (
    <div
      className={s.root}
      data-variant="6"
      data-gl={ready ? "on" : failed ? "off" : "wait"}
      data-invert={mode.invert}
    >
      <div className={s.stage}>
        <canvas ref={cv} className={s.canvas} aria-hidden="true" />
        {!(ready && gone) && (
          <div className={s.pre} data-on={on === 0 || on === -1} aria-hidden="true">
            <div className={s.world}>
              <i className={s.pSky} />
              <i className={s.pBelt} />
              <i className={s.pPost} />
              <i className={s.pHead} />
              <i className={s.pGap} />
              {(["signWide", "signTall"] as const).map((k) => (
                <svg
                  key={k}
                  className={`${s.pSign} ${s[k]}`}
                  viewBox={k === "signWide" ? "0 0 940 116" : "0 0 410 235"}
                >
                  {k === "signWide" ? (
                    <text x="470" y="64" textLength="874" lengthAdjust="spacingAndGlyphs">
                      {PERSON.name}
                    </text>
                  ) : (
                    ["Uday", "Pratap Singh", "Parihar"].map((l, i) => (
                      <text key={l} x="205" y={(i + 0.55) * 78.3}>
                        {l}
                      </text>
                    ))
                  )}
                </svg>
              ))}
            </div>
            {on > 0 && (
              <svg key={on} className={s.flat} viewBox="0 0 24 24">
                <path d={ICON[STOPS[on].id]} />
              </svg>
            )}
          </div>
        )}
      </div>
      <nav className={s.nav} aria-label="Baggage on the belt">
        <button
          type="button"
          className={s.manifest}
          aria-expanded={menu}
          onClick={() => {
            setMenu(!menu);
            click();
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={ICON[STOPS[Math.max(0, on)].id]} />
          </svg>
          {on >= 0 ? STOPS[on].nav : "On the belt"}
          <span>{menu ? "Close" : "All bags"}</span>
        </button>
        <ol ref={list} data-open={menu}>
          {STOPS.map((x, i) => (
            <li key={x.id}>
              <button
                type="button"
                aria-current={on === i ? "step" : undefined}
                onClick={() => {
                  go(i);
                  click();
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={ICON[x.id]} />
                </svg>
                {x.nav}
              </button>
            </li>
          ))}
        </ol>
        <i ref={marker} className={s.marker} aria-hidden="true" />
      </nav>

      <Panels
        on={on}
        open={open}
        setOpen={setOpen}
        picked={pk?.id ?? null}
        noGl={!ready}
        pick={(id) => {
          setOpen(false);
          eng.current?.pick(on, id);
          if (!eng.current) setPk(id ? { stop: on, id } : null);
        }}
        peek={(id) => eng.current?.peek(on, id)}
        go={go}
        copy={copy}
        copied={copied}
      />

      <div ref={label} className={s.label} data-on={!!thing && ready} data-pin={!!pk} role="status">
        {thing && (
          <div>
            <b>{thing.name}</b>
            {pk && !(hov && hov.id !== pk.id) && <p>{thing.note}</p>}
          </div>
        )}
      </div>

      <div
        ref={ring}
        className={s.lens}
        role="group"
        tabIndex={0}
        data-keys
        aria-label="X-ray lens. Drag it, or move it with the arrow keys"
        onPointerDown={lDown}
        onPointerMove={lMove}
        onPointerUp={lUp}
        onPointerCancel={lUp}
        onPointerLeave={() => {
          if (!drag.current) eng.current?.leave();
        }}
        onKeyDown={lKey}
      >
        <span className={s.grip} aria-hidden="true" />
        {!touched && on === 0 && <em>Drag this lens</em>}
      </div>

      <div className={s.desk} data-open={desk}>
        <button
          type="button"
          className={s.deskBtn}
          aria-expanded={desk}
          onClick={() => {
            setDesk(!desk);
            click();
          }}
        >
          {desk ? "Close controls" : "Scanner controls"}
        </button>
        <div className={s.keys} role="group" aria-label="Scanner controls">
          <div className={s.dialBox}>
            <div
              className={s.dial}
              style={{ rotate: `${-120 + dial * 80}deg` }}
              role="slider"
              tabIndex={0}
              data-keys
              aria-label="Belt speed"
              aria-valuemin={0}
              aria-valuemax={3}
              aria-valuenow={dial}
              aria-valuetext={SPEEDS[dial]}
              onPointerDown={dDown}
              onPointerMove={dMove}
              onPointerUp={dUp}
              onPointerCancel={() => {
                dl.current = null;
              }}
              onKeyDown={dKey}
            >
              <i />
            </div>
            <span>Belt: {SPEEDS[dial].toLowerCase()}</span>
          </div>
          <div className={s.grid}>
            <Key
              l="Organic only"
              v={mode.filter === "organic"}
              act={() => flip({ filter: mode.filter === "organic" ? "all" : "organic" })}
            />
            <Key
              l="Metal only"
              v={mode.filter === "metal"}
              act={() => flip({ filter: mode.filter === "metal" ? "all" : "metal" })}
            />
            <Key l="Invert" v={mode.invert} act={() => flip({ invert: !mode.invert })} />
            <Key l="Black and white" v={mode.bw} act={() => flip({ bw: !mode.bw })} />
            <Key l="Zoom" v={mode.zoom} act={() => flip({ zoom: !mode.zoom })} />
            <Key
              l={sound ? "Sound on" : "Sound off"}
              v={sound}
              act={() => {
                snd.current?.setOn(!sound);
                setSound(!sound);
                setTimeout(click, 60);
              }}
            />
          </div>
          <button
            type="button"
            className={s.lampBtn}
            onClick={() => {
              eng.current?.flash();
              screen();
              setDesk(false);
            }}
            aria-label="Alarm lamp"
          >
            <i />
          </button>
        </div>
      </div>

      {screening > 0 && (
        <div className={s.eggWrap} role="status">
          <div className={s.beam} aria-hidden="true" />
          <div ref={egg} className={s.egg}>
            <svg viewBox="0 0 120 150" aria-hidden="true">
              <path
                d="M10 6v112l28-26 20 48 22-9-20-46h38z"
                fill="#f08a24"
                fillOpacity=".45"
                stroke="#1f5fbf"
                strokeWidth="5"
              />
              <circle
                cx="36"
                cy="66"
                r="13"
                fill="none"
                stroke="#1f5fbf"
                strokeWidth="7"
                strokeDasharray="6 4"
              />
              <circle
                cx="54"
                cy="84"
                r="8"
                fill="none"
                stroke="#0b1e4a"
                strokeWidth="5"
                strokeDasharray="4 3"
              />
              <path d="M22 40v18M58 100l14 32" stroke="#3fa34d" strokeWidth="6" />
            </svg>
            <p>
              <b>Random additional screening</b>One cursor. Two gears, one spring, no liquids. You may
              proceed.
            </p>
          </div>
        </div>
      )}
      <div className={s.track} aria-hidden="true" />
    </div>
  );
}
