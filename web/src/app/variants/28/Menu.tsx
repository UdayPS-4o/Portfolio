"use client";
/* The sections as index tabs along the bottom edge, one in front of the other. On phones: a bar at the top that opens
   the whole list. */
import { PERSON } from "../_shared/content";
import { CHAPTERS } from "../_shared/story";
import { STOPS } from "./journey";
import s from "./site.module.css";

type Props = {
  now: number;
  open: boolean;
  setOpen(v: boolean): void;
  go(id: string): void;
  sound: boolean;
  flip(): void;
  back(): void;
};

export function Tabs({ now, go }: Pick<Props, "now" | "go">) {
  const here = STOPS[now];
  return (
    <nav className={s.tabs} aria-label="Sections">
      <ul>
        {CHAPTERS.map((c, i) => {
          const on = c.id === here.chapter;
          return (
            <li key={c.id} data-on={on || undefined} style={{ zIndex: on ? 20 : 10 - i }}>
              <button type="button" onClick={() => go(c.id)} aria-current={on ? "true" : undefined}>
                {c.title}
              </button>
              {on && c.items.length > 0 && (
                <ul>
                  {c.items.map((x) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        onClick={() => go(x.id)}
                        aria-current={x.id === here.id ? "page" : undefined}
                      >
                        {x.label}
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
  );
}

export function PhoneBar({ now, open, setOpen, go, sound, flip, back }: Props) {
  const here = STOPS[now],
    c = CHAPTERS.find((x) => x.id === here.chapter)!;
  return (
    <nav className={s.bar} aria-label="Sections" data-open={open || undefined}>
      <button
        type="button"
        className={s.where}
        data-where=""
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span>
          <b>{c.title}</b>
          {here.title !== c.title && <> · {here.title}</>}
        </span>
        <span>{open ? "Close" : "Menu"}</span>
      </button>
      <a className={s.cv} href={PERSON.resume} target="_blank" rel="noreferrer">
        Résumé
      </a>
      {open && (
        <div className={s.list} data-snap-pause="">
          <ul>
            {CHAPTERS.map((x) => (
              <li key={x.id}>
                <button
                  type="button"
                  onClick={() => go(x.id)}
                  aria-current={x.id === here.id ? "page" : undefined}
                >
                  {x.title}
                </button>
                {x.items.length > 0 && (
                  <ul>
                    {x.items.map((y) => (
                      <li key={y.id}>
                        <button
                          type="button"
                          onClick={() => go(y.id)}
                          aria-current={y.id === here.id ? "page" : undefined}
                        >
                          {y.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
          <div className={s.extras}>
            <button type="button" onClick={flip} aria-pressed={sound}>
              {sound ? "Sound on" : "Sound off"}
            </button>
            <button type="button" onClick={back}>
              Turn the page over
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
