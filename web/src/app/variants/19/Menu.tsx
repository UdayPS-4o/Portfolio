/* The menu: a wall of paper blocks with the plain names of the sections. On a phone it folds into one bar. */
import type { RefObject } from "react";
import { CHAPTERS } from "../_shared/story";
import { HUES, STOPS, stopOf } from "./journey";
import s from "./impossible.module.css";

export default function Menu(p: {
  now: number;
  open: boolean;
  button: RefObject<HTMLButtonElement | null>;
  onToggle: () => void;
  onGo: (i: number) => void;
}) {
  const here = STOPS[p.now],
    title = CHAPTERS.find((c) => c.id === here.chapter)!.title,
    place = here.item ? `${title} · ${here.label}` : title;
  const link = (i: number, label: string, current: boolean) => (
    <button
      type="button"
      data-stop={i}
      aria-current={current ? "step" : undefined}
      style={{ ["--hue" as string]: HUES[i] }}
      onClick={() => p.onGo(i)}
    >
      {label}
    </button>
  );
  return (
    <nav className={s.nav} aria-label="Sections" data-open={p.open || undefined}>
      <button
        ref={p.button}
        type="button"
        className={s.menu}
        aria-expanded={p.open}
        aria-label={`Sections, now at ${place}`}
        onClick={p.onToggle}
      >
        <span>{place}</span>
        <i aria-hidden="true" />
      </button>
      <ol>
        {CHAPTERS.map((c) => {
          const first = stopOf(c.id),
            inside = here.chapter === c.id;
          return (
            <li key={c.id} data-inside={inside || undefined}>
              {link(first, c.title, inside && !here.item)}
              {c.items.length > 0 && (
                <ol>
                  {c.items.map((x) => {
                    const i = stopOf(c.id, x.id);
                    return <li key={x.id}>{link(i, x.label, p.now === i)}</li>;
                  })}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
