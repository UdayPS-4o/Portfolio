"use client";
/* The menu is a stack of containers, one per section, with the words on their sides. */
import { useEffect, useRef } from "react";
import { PERSON } from "../_shared/content";
import { CHAPTERS } from "../_shared/story";
import { STOPS, indexOf } from "./stops";
import s from "./harbour.module.css";

type Props = {
  now: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  go: (id: string) => void;
  sound: boolean;
  toggleSound: () => void;
};

export default function Menu({ now, open, setOpen, go, sound, toggleSound }: Props) {
  const here = STOPS[now],
    title = CHAPTERS.find((c) => c.id === here.chapter)!.title;
  const bar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      bar.current?.focus({ preventScroll: true });
    };
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, [open, setOpen]);
  /** The list closes behind the visitor, so the keyboard goes back to the bar. */
  const pick = (id: string) => {
    if (open) bar.current?.focus({ preventScroll: true });
    go(id);
  };
  return (
    <nav className={s.menu} aria-label="Sections" data-open={open || undefined}>
      <button
        ref={bar}
        type="button"
        className={s.menuBar}
        aria-expanded={open}
        aria-controls="harbour-sections"
        style={{ "--paint": here.paint, "--on": here.on } as React.CSSProperties}
        onClick={() => setOpen(!open)}
      >
        <span>
          {title}
          {here.id !== here.chapter && <> · {here.label}</>}
        </span>
        <b>{open ? "Close" : "Menu"}</b>
      </button>
      <ul id="harbour-sections">
        {CHAPTERS.map((c) => {
          const stop = STOPS[indexOf(c.id)],
            inside = here.chapter === c.id;
          return (
            <li
              key={c.id}
              data-here={inside || undefined}
              style={{ "--paint": stop.paint, "--on": stop.on } as React.CSSProperties}
            >
              <button
                type="button"
                aria-current={here.id === c.id ? "page" : inside ? "true" : undefined}
                onClick={() => pick(c.id)}
              >
                {c.title}
              </button>
              {c.items.length > 0 && (
                <ul>
                  {c.items.map((it) => (
                    <li key={it.id}>
                      <button
                        type="button"
                        aria-current={here.id === it.id ? "page" : undefined}
                        onClick={() => pick(it.id)}
                      >
                        {it.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
        <li className={s.resume}>
          <a href={PERSON.resume} target="_blank" rel="noreferrer">
            Résumé
          </a>
        </li>
        <li className={s.sound}>
          <button type="button" aria-pressed={sound} onClick={toggleSound}>
            {sound ? "Sound on" : "Sound off"}
          </button>
        </li>
      </ul>
    </nav>
  );
}
