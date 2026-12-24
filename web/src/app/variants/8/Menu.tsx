"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import { PERSON } from "../_shared/content";
import { CHAPTERS } from "../_shared/story";
import { STOPS, stopIndex } from "./stops";
import s from "./machine.module.css";

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
type Props = {
  now: number;
  open: boolean;
  onOpen: (v: boolean) => void;
  go: (i: number) => void;
};

/** The sections in words. On a wide window they stay in sight, and the marble stands under the current one. */
export function Menu({ now, open, onOpen, go }: Props) {
  const here = STOPS[now],
    chapter = CHAPTERS[here.chapter],
    bar = useRef<HTMLElement>(null),
    marble = useRef<HTMLSpanElement>(null),
    turned = useRef(0);
  useLayout(() => {
    const place = () => {
      const el = bar.current?.querySelector<HTMLElement>(`[data-chapter="${here.chapter}"]`),
        m = marble.current;
      if (!el || !m) return;
      const x = el.offsetLeft + el.offsetWidth / 2;
      turned.current = (x / 11) * 57.3; // it rolls, so it turns with the way
      m.style.transform = `translateX(${x - 11}px) rotate(${turned.current}deg)`;
    };
    place();
    void document.fonts?.ready.then(place);
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [here.chapter]);

  const link = (i: number, label: string, props: Record<string, unknown> = {}) => (
    <a
      href={`#${STOPS[i].id}`}
      aria-current={i === now ? "step" : undefined}
      onClick={(e) => {
        e.preventDefault();
        go(i);
      }}
      {...props}
    >
      {label}
    </a>
  );
  return (
    <header className={s.top}>
      <nav className={s.menu} aria-label="Sections" ref={bar}>
        <ul className={s.words}>
          {CHAPTERS.map((c, k) => (
            <li key={c.id} data-here={k === here.chapter || undefined}>
              {link(stopIndex(c.id), c.title, { "data-chapter": k })}
            </li>
          ))}
        </ul>
        <span className={s.groove} aria-hidden="true">
          <span ref={marble} className={s.bead} />
        </span>
      </nav>
      <a className={s.resume} href={PERSON.resume} target="_blank" rel="noreferrer">
        Résumé (PDF)
      </a>
      {chapter.items.length > 0 && (
        <nav className={s.sub2} aria-label={chapter.title} key={chapter.id}>
          <ul>
            {chapter.items.map((it) => (
              <li key={it.id}>{link(stopIndex(it.id), it.label)}</li>
            ))}
          </ul>
        </nav>
      )}

      <button
        type="button"
        className={s.where}
        aria-expanded={open}
        aria-controls="all-sections"
        onClick={() => onOpen(!open)}
      >
        <i aria-hidden="true" />
        <span>
          <b>{chapter.title}</b>
          {here.label !== chapter.title && <> · {here.label}</>}
        </span>
        <em>{open ? "Close" : "Menu"}</em>
      </button>
      <nav
        id="all-sections"
        className={s.list}
        aria-label="All sections"
        data-open={open || undefined}
        inert={!open}
      >
        <ul>
          {CHAPTERS.map((c) => (
            <li key={c.id}>
              {link(stopIndex(c.id), c.title)}
              {c.items.length > 0 && (
                <ul>
                  {c.items.map((it) => (
                    <li key={it.id}>{link(stopIndex(it.id), it.label)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          <li>
            <a href={PERSON.resume} target="_blank" rel="noreferrer">
              Résumé (PDF)
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
