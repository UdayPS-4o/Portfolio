/* The menu. Wide windows: price tags clipped to the shelf rail at the foot of the window. Phones: a bar that opens a list. */
import type { RefObject } from "react";
import { PERSON } from "../_shared/content";
import { CHAPTERS } from "../_shared/story";
import { STOPS } from "./stops";
import s from "./vending.module.css";

type Props = {
  menuKey: RefObject<HTMLButtonElement | null>;
  now: number;
  go: (id: string) => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  sound: boolean;
  toggleSound: () => void;
};

export function Menu({ menuKey, now, go, open, setOpen, sound, toggleSound }: Props) {
  const here = STOPS[now],
    chapterTitle = CHAPTERS.find((c) => c.id === here.chapter)!.title;
  return (
    <>
      <nav className={s.rail} aria-label="Sections">
        <ul>
          {CHAPTERS.map((c) => {
            const inside = here.chapter === c.id;
            return (
              <li key={c.id} data-inside={(inside && c.items.length > 0) || undefined}>
                <button
                  type="button"
                  className={s.tag}
                  aria-current={here.id === c.id ? "page" : undefined}
                  data-current={inside || undefined}
                  onClick={() => go(c.id)}
                >
                  {c.title}
                </button>
                {inside && c.items.length > 0 && (
                  <ul>
                    {c.items.map((it) => (
                      <li key={it.id}>
                        <button
                          type="button"
                          className={s.subtag}
                          aria-current={here.id === it.id ? "page" : undefined}
                          onClick={() => go(it.id)}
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
        </ul>
      </nav>
      <nav className={s.bar} aria-label="Sections">
        <a className={s.barLink} href={PERSON.resume} target="_blank" rel="noreferrer">
          Résumé
        </a>
        <button
          ref={menuKey}
          type="button"
          className={s.barButton}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span>{here.place ? `${chapterTitle} · ${here.label}` : chapterTitle}</span>
          <b>{open ? "Close" : "Menu"}</b>
        </button>
        <div className={s.list} data-open={open || undefined} inert={!open}>
          <ul>
            {STOPS.map((x) => (
              <li key={x.id} data-item={x.place ? true : undefined}>
                <button
                  type="button"
                  aria-current={here.id === x.id ? "page" : undefined}
                  onClick={() => go(x.id)}
                >
                  {x.label}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className={s.key} onClick={toggleSound}>
            {sound ? "Turn sound off" : "Turn sound on"}
          </button>
        </div>
      </nav>
      <div
        className={s.corner}
        data-side={
          here.chapter === "projects" || here.id === "contact" || here.id === "intro" ? "right" : "left"
        }
      >
        <a href={PERSON.resume} target="_blank" rel="noreferrer">
          Résumé
        </a>
        <button type="button" aria-pressed={sound} onClick={toggleSound}>
          {sound ? "Sound on" : "Sound off"}
        </button>
      </div>
    </>
  );
}
