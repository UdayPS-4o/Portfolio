import { CHAPTERS } from "../_shared/story";
import { STOPS, indexOf } from "./stops";
import s from "./fold.module.css";

type Props = {
  now: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  go: (i: number) => void;
  /** a sheet lies over it */ covered: boolean;
};

/** The contents as a folded strip: words on every panel, the current one pulled down. On phones a bar that opens the list. */
export default function Menu({ now, open, setOpen, go, covered }: Props) {
  const here = STOPS[now],
    chapter = CHAPTERS.find((c) => c.id === here.chapter)!;
  const where = here.id === here.chapter ? chapter.title : `${chapter.title} · ${here.label}`;
  return (
    <nav className={s.menu} aria-label="Sections" data-open={open || undefined} inert={covered}>
      <button
        type="button"
        className={s.where}
        aria-expanded={open}
        aria-controls="fold-contents"
        onClick={() => setOpen(!open)}
      >
        <span>{where}</span>
        <b>{open ? "Close" : "Menu"}</b>
      </button>
      <ol id="fold-contents" className={s.strip}>
        {CHAPTERS.map((c) => {
          const on = c.id === chapter.id;
          return (
            <li key={c.id} data-on={on || undefined}>
              <button
                type="button"
                onClick={() => go(indexOf(c.id))}
                aria-current={here.id === c.id ? "true" : undefined}
              >
                {c.title}
              </button>
              {c.items.length > 0 && (
                <ol className={s.items}>
                  {c.items.map((x) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        onClick={() => go(indexOf(x.id))}
                        aria-current={here.id === x.id ? "true" : undefined}
                      >
                        {x.label}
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
