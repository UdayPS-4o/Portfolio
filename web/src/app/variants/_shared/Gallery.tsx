"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { VARIANTS } from "./registry";
import { PERSON } from "./content";
import { clamp, damp, prefersReducedMotion, startLoop } from "./kit";
import s from "./gallery.module.css";

const COUNT = VARIANTS.length;
const KEY = "udayps:variant-shortlist";
const STEP = 34; // degrees between neighbours on the ring
const TALL = "(max-width: 900px) and (orientation: portrait)"; // tall phone cards; same query as gallery.module.css
const ADD = "Add to shortlist";
const ON_LIST = "On your shortlist";

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const GROUND = VARIANTS.map((v) => rgb(v.ground));
const INK = VARIANTS.map((v) => rgb(v.ink));
const luma = (c: number[]) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
const blend = (list: number[][], at: number) => {
  const i = Math.floor(clamp(at, 0, COUNT - 1));
  const j = Math.min(i + 1, COUNT - 1);
  const raw = clamp(at, 0, COUNT - 1) - i;
  const t = raw * raw * raw * (raw * (raw * 6 - 15) + 10);
  return list[i].map((c, k) => Math.round(c + (list[j][k] - c) * t));
};

/** No phone picture yet: fall back to the wide one. Neither: show the bare card. */
const missing = (img: HTMLImageElement) => {
  const tall = img.parentElement?.querySelector("source[srcset]");
  if (tall) tall.removeAttribute("srcset");
  else img.style.visibility = "hidden";
};

/**
 * All variants on a 3D ring. Native scroll turns it, the room takes the colour
 * of whichever variant faces you, and the card leans toward the pointer.
 */
export default function Gallery() {
  const root = useRef<HTMLElement>(null);
  const cards = useRef<Array<HTMLLIElement | null>>([]);
  const aim = useRef({ card: 0, time: 0 }); // where the last arrow key sent the ring
  const [active, setActive] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(saved)) setPicks(saved.filter((n) => VARIANTS.some((v) => v.n === n)));
    } catch {
      /* storage blocked: the shortlist just starts empty */
    }
    setFlat(prefersReducedMotion());
    // A picture that failed before this script ran has already sent its error event.
    root.current?.querySelectorAll("img").forEach((img) => {
      if (img.complete && img.currentSrc && !img.naturalWidth) missing(img);
    });
  }, []);

  const toggle = useCallback((n: number) => {
    setPicks((list) => {
      const next = list.includes(n) ? list.filter((x) => x !== n) : [...list, n].sort((a, b) => a - b);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* storage blocked */
      }
      return next;
    });
  }, []);

  const goTo = useCallback((i: number) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: (clamp(i, 0, COUNT - 1) / (COUNT - 1)) * max, behavior: "smooth" });
  }, []);

  useEffect(() => {
    const el = root.current;
    // Asked again here: `flat` is still false on the first pass, and one frame would leave its transforms on the list.
    if (!el || flat || prefersReducedMotion()) return;
    let at = -1.4; // starts one step back, so the ring turns into place on load
    let shown = -1;
    let px = 0,
      py = 0,
      tx = 0,
      ty = 0;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    let cardWidth = 0,
      tall = false;
    const measure = () => {
      cardWidth = cards.current[0]?.offsetWidth ?? 0;
      tall = window.matchMedia(TALL).matches;
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("pointermove", move, { passive: true });
    const stop = startLoop((dt) => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const raw = max > 0 ? (window.scrollY / max) * (COUNT - 1) : 0;
      // Soft detent: the ring dwells on each variant and hurries between them.
      const home = Math.round(raw);
      const off = raw - home;
      const target = home + Math.sign(off) * Math.pow(Math.abs(off) * 2, 2.6) * 0.5;
      at = damp(at, target, 6, dt);
      px = damp(px, tx, 5, dt);
      py = damp(py, ty, 5, dt);
      const g = blend(GROUND, at);
      el.style.setProperty("--ground", `rgb(${g})`);
      el.style.setProperty("--ink", `rgb(${blend(INK, at)})`);
      el.style.setProperty("--text", luma(g) > 0.45 ? "#141416" : "#ffffff");
      const width = window.innerWidth;
      // On phones the ring is sized from the card, so the neighbours always peek in. On very large screens the card
      // outgrows the ring, and a ring too tight for it would push the neighbours through the front card.
      const snug = cardWidth * 1.62;
      const radius = tall ? snug : Math.max(Math.min(width * 0.92, 1500), snug);
      for (let i = 0; i < COUNT; i++) {
        const c = cards.current[i];
        if (!c) continue;
        const d = i - at;
        const far = Math.abs(d);
        if (far > 3.2) {
          c.style.visibility = "hidden";
          continue;
        }
        c.style.visibility = "visible";
        const lean = Math.max(0, 1 - far);
        c.style.transform =
          `translate(-50%, -50%) translateZ(${-radius}px) rotateY(${d * STEP}deg) translateZ(${radius}px) translateY(${d * 34}px) ` +
          `rotateY(${px * 8 * lean}deg) rotateX(${-py * 6 * lean}deg) scale(${1 - Math.min(far, 1) * 0.16})`;
        c.style.opacity = String(clamp(3.2 - far));
        c.style.zIndex = String(100 - Math.round(far * 10));
      }
      const near = clamp(Math.round(at), 0, COUNT - 1);
      if (near !== shown) {
        shown = near;
        setActive(near);
        // Safari paints its bars and the area past the page's end in these colours.
        document.body.style.backgroundColor = VARIANTS[near].ground;
        document.querySelector('meta[name="theme-color"]')?.setAttribute("content", VARIANTS[near].ground);
      }
    });
    return () => {
      stop();
      document.body.style.backgroundColor = "";
      window.removeEventListener("pointermove", move);
      window.removeEventListener("resize", measure);
    };
  }, [flat]);

  useEffect(() => {
    if (flat) return;
    // Quick presses count from where the ring is heading, not from where it still is.
    const step = (d: number) => {
      const last = aim.current;
      const now = performance.now();
      const card = clamp((now - last.time < 900 ? last.card : active) + d, 0, COUNT - 1);
      aim.current = { card, time: now };
      goTo(card);
    };
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const turn = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (turn) {
        e.preventDefault();
        if (!e.repeat || performance.now() - aim.current.time > 300) step(turn); // a held key turns three cards a second
      }
      if (e.key.toLowerCase() === "s") toggle(VARIANTS[active].n);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [active, flat, goTo, toggle]);

  // Only the front card is a tab stop. If focus sits on a card when the ring turns, it moves to the new front card.
  useEffect(() => {
    if (flat || !cards.current.some((c) => c?.contains(document.activeElement))) return;
    cards.current[active]?.querySelector("a")?.focus({ preventScroll: true });
  }, [active, flat]);

  const v = VARIANTS[active];
  const picked = picks.includes(v.n);

  return (
    <main
      ref={root}
      className={s.root}
      data-flat={flat || undefined}
      style={
        {
          "--count": COUNT,
          "--ground": VARIANTS[0].ground,
          "--ink": VARIANTS[0].ink,
          "--text": "#fff",
        } as CSSProperties
      }
    >
      <div className={s.stage}>
        <header className={s.head}>
          <h1>{PERSON.shortName}</h1>
          <p>
            {COUNT} versions of one portfolio.{" "}
            {flat ? "Open the one you like." : "Scroll to turn the ring, open the one you like."}
          </p>
        </header>

        <ol className={s.ring}>
          {VARIANTS.map((x, i) => (
            <li
              key={x.n}
              ref={(el) => {
                cards.current[i] = el;
              }}
              className={s.card}
              data-active={i === active || undefined}
              style={{ "--card": x.ground, "--card-ink": x.ink } as CSSProperties}
            >
              <a
                href={`/variants/${x.n}`}
                aria-label={`${flat || i === active ? "Open" : "Show"} ${x.name}`}
                tabIndex={flat || i === active ? undefined : -1}
                onClick={(e) => {
                  if (flat || i === active || e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  goTo(i);
                }}
              >
                {/* Upright phones and tablets get a tall picture of the phone version, everything else the desktop frame. */}
                <picture>
                  <source
                    media={TALL}
                    srcSet={`/variants/previews/${x.n}-phone.webp`}
                    width={585}
                    height={1140}
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/variants/previews/${x.n}.webp`}
                    alt=""
                    width={1440}
                    height={810}
                    draggable={false}
                    loading={i < 3 ? "eager" : "lazy"}
                    onError={(e) => missing(e.currentTarget)}
                  />
                </picture>
              </a>
              <div className={s.flatText}>
                <h2>{x.name}</h2>
                <p>{x.line}</p>
                <p>Try this: {x.play}.</p>
                <button
                  type="button"
                  className={s.pick}
                  aria-pressed={picks.includes(x.n)}
                  onClick={() => toggle(x.n)}
                  aria-label={`${picks.includes(x.n) ? ON_LIST : ADD}: ${x.name}`}
                >
                  {picks.includes(x.n) ? ON_LIST : ADD}
                </button>
              </div>
            </li>
          ))}
        </ol>

        <div className={s.foot}>
          <div className={s.live} aria-live="polite">
            <div className={s.title} key={v.n}>
              <h2>{v.name}</h2>
              <p>{v.line}</p>
              <p className={s.play}>Try this: {v.play}.</p>
            </div>
          </div>
          <div className={s.actions}>
            <a className={s.open} href={`/variants/${v.n}`}>
              Open it
            </a>
            <button type="button" className={s.pick} aria-pressed={picked} onClick={() => toggle(v.n)}>
              {picked ? ON_LIST : ADD}
            </button>
          </div>
        </div>

        <nav className={s.index} aria-label="Variants">
          {VARIANTS.map((x, i) => (
            <button
              key={x.n}
              type="button"
              onClick={() => goTo(i)}
              aria-current={i === active || undefined}
              aria-label={`Show ${x.name}`}
              data-pick={picks.includes(x.n) || undefined}
            >
              <span>{x.name}</span>
            </button>
          ))}
        </nav>
      </div>
    </main>
  );
}
