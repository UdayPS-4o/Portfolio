import type { CSSProperties, RefObject } from "react";
import { PERSON } from "../_shared/content";
import { CHAPTERS } from "../_shared/story";
import { LINE, STOPS, stopOf } from "./stops";
import s from "./metro.module.css";

/** The menu: the line diagram above the train doors, in words. On phones it is a bar that opens the full list. */
export function LineMap({
  now,
  open,
  setOpen,
  go,
  marker,
  noise,
  toggleNoise,
}: {
  now: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  go: (stop: number) => void;
  marker: RefObject<HTMLSpanElement | null>;
  noise: boolean;
  toggleNoise: () => void;
}) {
  const here = STOPS[now],
    title = CHAPTERS.find((c) => c.id === here.chapter)!.title;
  const word = (id: string, label: string, sub: boolean) => {
    const i = stopOf(id);
    return (
      <button
        type="button"
        data-word=""
        className={sub ? s.item : s.title}
        aria-current={i === now ? "page" : undefined}
        onClick={() => go(i)}
      >
        {label}
      </button>
    );
  };
  return (
    <>
      <nav className={s.map} aria-label="Sections" data-open={open || undefined}>
        <button type="button" className={s.bar} aria-expanded={open} onClick={() => setOpen(!open)}>
          <span>
            {title}
            {here.place ? (
              <>
                <i>·</i>
                {here.title}
              </>
            ) : null}
          </span>
          <b>{open ? "Close" : "Menu"}</b>
        </button>
        <ol className={s.stations}>
          {CHAPTERS.map((c) => (
            <li
              key={c.id}
              data-here={c.id === here.chapter || undefined}
              style={{ "--line": LINE[c.id].color, "--on-line": LINE[c.id].ink } as CSSProperties}
            >
              {word(c.id, c.title, false)}
              {c.items.length > 0 && (
                <ol>
                  {c.items.map((it) => (
                    <li key={it.id}>{word(it.id, it.label, true)}</li>
                  ))}
                </ol>
              )}
            </li>
          ))}
          <li className={s.trainAt} aria-hidden="true">
            <span ref={marker} />
          </li>
        </ol>
      </nav>
      <a
        className={s.resume}
        data-open={open || undefined}
        href={PERSON.resume}
        target="_blank"
        rel="noreferrer"
      >
        Résumé
      </a>
      <button
        type="button"
        className={s.sound}
        data-open={open || undefined}
        aria-pressed={noise}
        onClick={toggleNoise}
      >
        {noise ? "Sound on" : "Sound off"}
      </button>
    </>
  );
}
