"use client";
import { useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import { CHAPTERS } from "../_shared/story";
import { STOPS } from "./stops";
import s from "./v3.module.css";

type Props = { current: number; go: (id: string) => void; soundOn: boolean; onSound: () => void };

/** The sections as words. Wide screens show them all the time; phones show where you are and open the full list. */
export default function Menu({ current, go, soundOn, onSound }: Props) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const here = STOPS[current];
  const chapter = CHAPTERS.find((c) => c.id === here.chapter)!;
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  const pick = (id: string) => {
    setOpen(false);
    go(id);
  };
  const inItem = here.id !== here.chapter;
  return (
    <>
      <header className={s.bar}>
        <button type="button" className={s.home} onClick={() => pick("intro")}>
          {PERSON.shortName}
        </button>
        <nav className={s.words} aria-label="Sections">
          <ul>
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={c.id === here.chapter ? (inItem ? "true" : "page") : undefined}
                  onClick={() => pick(c.id)}
                >
                  {c.title}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <button
          ref={button}
          type="button"
          className={s.where}
          aria-expanded={open}
          aria-controls="v3-list"
          onClick={() => setOpen(!open)}
        >
          <span>
            <b>{chapter.title}</b>
            {inItem ? ` · ${here.label}` : ""}
          </span>
          <i>{open ? "Close" : "Menu"}</i>
        </button>
        <div className={s.side}>
          <button type="button" className={s.sound} aria-pressed={soundOn} onClick={onSound}>
            {soundOn ? "Sound on" : "Sound off"}
          </button>
          <a className={s.cv} href={PERSON.resume} target="_blank" rel="noreferrer">
            Résumé
          </a>
        </div>
      </header>
      {chapter.items.length > 0 && (
        <nav className={s.items} aria-label={chapter.title}>
          <span>{chapter.title}</span>
          <ul>
            {chapter.items.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  aria-current={i.id === here.id ? "page" : undefined}
                  onClick={() => pick(i.id)}
                >
                  {i.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {open && (
        <nav id="v3-list" className={s.list} aria-label="All sections" data-snap-pause="">
          <ul>
            {CHAPTERS.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={c.id === here.id ? "page" : undefined}
                  onClick={() => pick(c.id)}
                >
                  {c.title}
                </button>
                {c.items.length > 0 && (
                  <ul>
                    {c.items.map((i) => (
                      <li key={i.id}>
                        <button
                          type="button"
                          aria-current={i.id === here.id ? "page" : undefined}
                          onClick={() => pick(i.id)}
                        >
                          {i.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className={s.listFoot}>
            <a className={s.button} href={PERSON.resume} target="_blank" rel="noreferrer">
              Résumé (PDF)
            </a>
            <button type="button" className={s.button} aria-pressed={soundOn} onClick={onSound}>
              {soundOn ? "Sound on" : "Sound off"}
            </button>
          </div>
        </nav>
      )}
    </>
  );
}
