"use client";
/* The house directory. On wide screens a board on the right, in reading order: Intro on top, Contact at the bottom. On phones a bar at the top edge that says where you are and opens the full list. */
import { CHAPTERS } from "../_shared/story";
import { STOPS } from "./stops";
import s from "./house.module.css";

type Props = {
  now: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  go: (i: number) => void;
  /** a sheet lies on top */ behind: boolean;
};

export default function Directory({ now, open, setOpen, go, behind }: Props) {
  const here = STOPS[now],
    title = CHAPTERS.find((c) => c.id === here.chapter)!.title;
  return (
    <nav className={s.directory} aria-label="Sections" data-open={open || undefined} inert={behind}>
      <button type="button" className={s.where} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>
          {title}
          {here.steps.length > 0 && <> · {here.name}</>}
        </span>
        <b>{open ? "Close" : "All sections"}</b>
      </button>
      <ol>
        {CHAPTERS.map((c) => {
          const at = STOPS.findIndex((x) => x.chapter === c.id),
            on = c.id === here.chapter,
            items = STOPS.map((x, i) => ({ x, i })).filter(
              ({ x }) => x.chapter === c.id && x.steps.length > 0,
            );
          return (
            <li key={c.id} data-on={on || undefined}>
              <button type="button" aria-current={now === at ? "true" : undefined} onClick={() => go(at)}>
                {c.title}
              </button>
              {items.length > 0 && (
                <ol>
                  {items.map(({ x, i }) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        aria-current={now === i ? "true" : undefined}
                        onClick={() => go(i)}
                      >
                        {x.name}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
