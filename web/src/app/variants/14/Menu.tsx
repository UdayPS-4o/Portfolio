import { useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import { CHAPTERS } from "../_shared/story";
import { STOP_LIST } from "./stops";
import s from "./keys.module.css";

type Props = { now: number; go: (id: string) => void; sound: boolean; onSound: () => void };

/** The sections as a row of key caps, always in words. On a phone the row folds into one bar that says where you are. */
export default function Menu({ now, go, sound, onSound }: Props) {
  const [open, setOpen] = useState(false),
    nav = useRef<HTMLElement>(null),
    bar = useRef<HTMLButtonElement>(null);
  const here = STOP_LIST[now],
    chapter = CHAPTERS.find((c) => c.id === here.chapter)!,
    inItem = here.id !== here.chapter;
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
        if (e.key !== "Escape") return;
        setOpen(false);
        bar.current?.focus({ preventScroll: true });
      },
      away = (e: PointerEvent) => {
        if (!nav.current?.contains(e.target as Node)) setOpen(false);
      };
    addEventListener("keydown", key);
    addEventListener("pointerdown", away);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", away);
    };
  }, [open]);
  useEffect(() => setOpen(false), [now]);
  const jump = (id: string) => {
    setOpen(false);
    go(id);
  };
  return (
    <header className={s.bar} data-open={open || undefined}>
      <nav ref={nav} aria-label="Sections">
        <button
          ref={bar}
          type="button"
          className={s.where}
          aria-expanded={open}
          aria-controls="v14-menu"
          onClick={() => setOpen(!open)}
        >
          <span>
            {chapter.title}
            {inItem && <b> · {here.label}</b>}
          </span>
          <i aria-hidden="true" />
        </button>
        <ol id="v14-menu" className={s.menu}>
          {CHAPTERS.map((c) => (
            <li key={c.id} data-now={c.id === chapter.id || undefined}>
              <button
                type="button"
                aria-current={c.id === chapter.id ? "true" : undefined}
                onClick={() => jump(c.id)}
              >
                {c.title}
              </button>
              {c.items.length > 0 && (
                <ol className={s.sub}>
                  {c.items.map((x) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        aria-current={x.id === here.id ? "step" : undefined}
                        onClick={() => jump(x.id)}
                      >
                        {x.label}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          ))}
          <li className={s.foldedOnly}>
            <a href={PERSON.resume} target="_blank">
              Résumé (PDF)
            </a>
          </li>
        </ol>
      </nav>
      <div className={s.tools}>
        <a href={PERSON.resume} target="_blank">
          Résumé
        </a>
        <button type="button" aria-pressed={sound} onClick={onSound}>
          {sound ? "Sound on" : "Sound off"}
        </button>
      </div>
    </header>
  );
}
