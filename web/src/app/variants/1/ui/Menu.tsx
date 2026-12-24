"use client";
import { useEffect, useRef, useState } from "react";
import { PERSON } from "../../_shared/content";
import { JOURNEY, MENU } from "../journey";
import s from "../v1.module.css";

type Props = {
  stop: number;
  goTo: (i: number) => void;
  sound: boolean;
  toggleSound: () => void;
};

/** Where am I, and everything else there is, in plain words. A row on wide windows, a bar with a list on phones. */
export function Menu({ stop, goTo, sound, toggleSound }: Props) {
  const [open, setOpen] = useState(false),
    button = useRef<HTMLButtonElement>(null),
    here = JOURNEY[stop],
    chapter = MENU.find((m) => m.id === here.chapter)!;
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  const go = (i: number) => {
    setOpen(false);
    goTo(i);
  };
  const name = here.id === here.chapter ? chapter.title : `${chapter.title} · ${here.label}`;
  return (
    <header className={s.bar} data-bar="">
      <button
        ref={button}
        type="button"
        className={s.where}
        aria-expanded={open}
        aria-controls="v1-list"
        onClick={() => setOpen(!open)}
      >
        <span className={s.whereName}>{name}</span>
        <span className={s.whereMenu}>{open ? "Close" : "Menu"}</span>
      </button>
      <nav id="v1-list" className={s.menu} data-open={open ? "" : undefined} aria-label="Sections">
        <ul>
          {MENU.map((m) => (
            <li key={m.id} data-here={m.id === chapter.id ? "" : undefined}>
              <button
                type="button"
                className={s.section}
                aria-current={m.id === chapter.id ? "true" : undefined}
                onClick={() => go(m.stop)}
              >
                {m.title}
              </button>
              {m.items.length ? (
                <ul className={s.items} aria-label={m.title}>
                  {m.items.map((x) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        aria-current={x.i === stop ? "step" : undefined}
                        onClick={() => go(x.i)}
                      >
                        {x.label}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
        <div className={s.tools}>
          <button type="button" aria-pressed={sound} onClick={toggleSound}>
            {sound ? "Sound on" : "Sound off"}
          </button>
          <a href={PERSON.resume} target="_blank" rel="noopener">
            Résumé
          </a>
        </div>
      </nav>
    </header>
  );
}
