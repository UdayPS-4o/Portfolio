"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHAPTERS } from "../_shared/story";
import { STOPS, indexOf } from "./copy";
import s from "./headcount.module.css";

const useIsoLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The section titles as words. A small person walks along them to the section you are in. */
export default function Menu({ now, go }: { now: number; go: (i: number) => void }) {
  const [open, setOpen] = useState(false),
    [spot, setSpot] = useState({ x: 0, walking: false, left: false }),
    bar = useRef<HTMLOListElement>(null),
    toggle = useRef<HTMLButtonElement>(null);
  const stop = STOPS[now],
    label =
      stop.title === chapterTitle(stop.chapter)
        ? stop.title
        : `${chapterTitle(stop.chapter)} · ${stop.title}`;

  useIsoLayout(() => {
    const at = () => {
      const el = bar.current?.querySelector<HTMLElement>("[data-current]");
      if (!el) return;
      const x = el.offsetLeft + el.offsetWidth / 2;
      setSpot((o) => (Math.abs(o.x - x) < 1 ? o : { x, walking: o.x > 0, left: x < o.x }));
    };
    at();
    void document.fonts?.ready.then(at);
    addEventListener("resize", at);
    const t = setTimeout(() => setSpot((o) => ({ ...o, walking: false })), 950);
    return () => {
      removeEventListener("resize", at);
      clearTimeout(t);
    };
  }, [stop.chapter]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open]);
  const pick = (i: number) => {
    setOpen(false);
    go(i);
  };

  return (
    <nav className={s.menu} aria-label="Sections" data-open={open || undefined}>
      <button
        ref={toggle}
        type="button"
        className={s.where}
        aria-expanded={open}
        aria-controls="v21-sections"
        onClick={() => setOpen(!open)}
      >
        <span>{label}</span>
        <b>{open ? "Close" : "All sections"}</b>
      </button>
      <ol ref={bar} id="v21-sections" className={s.words} data-snap-pause={open ? "" : undefined}>
        {CHAPTERS.map((c) => {
          const i = indexOf(c.id),
            here = stop.chapter === c.id;
          return (
            <li key={c.id} data-current={here ? "" : undefined}>
              <button
                type="button"
                aria-current={now === i ? "step" : here ? "true" : undefined}
                onClick={() => pick(i)}
              >
                {c.title}
              </button>
              {c.items.length > 0 && (
                <ol className={s.items} data-show={here || undefined}>
                  {c.items.map((it) => {
                    const k = indexOf(it.id);
                    return (
                      <li key={it.id}>
                        <button
                          type="button"
                          aria-current={now === k ? "step" : undefined}
                          onClick={() => pick(k)}
                        >
                          {it.label}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
      <span
        className={s.walker}
        style={{ transform: `translateX(${spot.x}px) scaleX(${spot.left ? -1 : 1})` }}
        data-walking={spot.walking || undefined}
        aria-hidden="true"
      >
        <svg viewBox="0 0 20 30" width="20" height="30">
          <circle cx="10" cy="5.5" r="4.5" />
          <path d="M5.5 11.5h9l1 8h-11z" />
          <path className={s.legA} d="M6.5 18.5h3v11h-3z" />
          <path className={s.legB} d="M10.5 18.5h3v11h-3z" />
        </svg>
      </span>
    </nav>
  );
}
const chapterTitle = (id: string) => CHAPTERS.find((c) => c.id === id)!.title;
