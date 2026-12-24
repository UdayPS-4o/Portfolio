/* The way around: a checklist lettered on the board (wide windows) or a bar that says where you are (phones). */
import { useEffect, useRef } from "react";
import { CHAPTERS } from "../_shared/story";
import { JOURNEY } from "./stops";
import s from "./whiteboard.module.css";

const indexOf = (id: string) => JOURNEY.findIndex((j) => j.id === id);
type Props = { now: number; go: (i: number) => void };

/** A loop drawn by hand around the current word. */
const Ring = () => (
  <svg className={s.ring} viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
    <path pathLength={1} d="M22 14C60 2 150 0 184 16c22 12 12 34-34 38C96 60 20 58 8 38 0 22 40 6 120 8" />
  </svg>
);
const Tick = () => (
  <svg className={s.tick} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 5c5-1 11-1 15 0 1 4 1 10 0 14-5 1-11 1-15 0-1-4-1-9 0-14Z" />
    <path className={s.check} pathLength={1} d="m7 12 4 5L21 3" />
  </svg>
);

function List({ now, go, all = false }: Props & { all?: boolean }) {
  const here = JOURNEY[now];
  return (
    <ul>
      {CHAPTERS.map((c) => {
        const at = indexOf(c.id),
          inside = here.chapter === c.id,
          past = !inside && at < now;
        return (
          <li key={c.id} data-past={past ? "" : undefined}>
            <button
              type="button"
              aria-current={here.id === c.id ? "location" : inside ? "true" : undefined}
              onClick={() => go(at)}
            >
              <Tick />
              <span>
                {c.title}
                {inside && <Ring />}
              </span>
            </button>
            {c.items.length > 0 && (all || inside) && (
              <ul>
                {c.items.map((it) => {
                  const k = indexOf(it.id);
                  return (
                    <li key={it.id}>
                      <button
                        type="button"
                        aria-current={k === now ? "location" : undefined}
                        onClick={() => go(k)}
                      >
                        {it.label}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}
export function SideMenu(p: Props) {
  return (
    <nav className={s.menu} aria-label="Sections">
      <List {...p} />
    </nav>
  );
}
export function PhoneBar({
  now,
  go,
  open,
  setOpen,
  loud,
  setLoud,
}: Props & { open: boolean; setOpen: (v: boolean) => void; loud: boolean; setLoud: (v: boolean) => void }) {
  const here = JOURNEY[now],
    c = CHAPTERS.find((x) => x.id === here.chapter)!,
    n = c.items.findIndex((x) => x.id === here.id),
    button = useRef<HTMLButtonElement>(null),
    was = useRef(false);
  useEffect(() => {
    if (was.current && !open) button.current?.focus({ preventScroll: true });
    was.current = open;
  }, [open]);
  return (
    <nav className={s.bar} aria-label="Sections" data-open={open ? "" : undefined}>
      <button
        ref={button}
        type="button"
        className={s.barButton}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <b>{c.title}</b>
        {n >= 0 && <span>{here.label}</span>}
        {n >= 0 && (
          <em>
            {n + 1} of {c.items.length}
          </em>
        )}
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={open ? "M5 15l7-7 7 7" : "M5 9l7 7 7-7"} />
        </svg>
      </button>
      {open && (
        <div className={s.barList}>
          <List now={now} go={go} all />
          <button type="button" className={s.barSound} aria-pressed={loud} onClick={() => setLoud(!loud)}>
            Sound {loud ? "on" : "off"}
          </button>
        </div>
      )}
    </nav>
  );
}
