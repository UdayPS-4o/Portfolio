"use client";
/* The menu is a line too: it runs under the words and loops around the one you are at. */
import { useEffect, useRef, useState } from "react";
import { PERSON } from "../_shared/content";
import { CHAPTERS } from "../_shared/story";
import type { Stop } from "./stops";
import s from "./oneline.module.css";

type Props = { stop: Stop; go: (id: string) => void; sound: boolean; toggleSound: () => void };

export default function Menu({ stop, go, sound, toggleSound }: Props) {
  const [open, setOpen] = useState(false),
    bar = useRef<HTMLElement>(null),
    path = useRef<SVGPathElement>(null),
    button = useRef<HTMLButtonElement>(null);
  const here = CHAPTERS.find((c) => c.id === stop.chapter)!;

  useEffect(() => {
    const nav = bar.current,
      line = path.current;
    if (!nav || !line) return;
    let raf = 0,
      x = -1,
      w = 0;
    const draw = () => {
      raf = 0;
      const word = nav.querySelector<HTMLElement>("[data-word][aria-current]"),
        svg = line.ownerSVGElement!;
      if (!word || !word.offsetWidth) return;
      const box = svg.getBoundingClientRect(),
        q = word.getBoundingClientRect(),
        gx = q.left - box.left,
        gw = q.width;
      if (x < 0) [x, w] = [gx, gw];
      x += (gx - x) * 0.16;
      w += (gw - w) * 0.16;
      const T = 7,
        B = 45,
        r = 19,
        L = x + 2,
        R = x + w - 2;
      line.setAttribute(
        "d",
        `M-4 ${B + 8} H${Math.max(-4, L - 26)} C${L - 6} ${B + 8} ${L + 4} ${B} ${L + r} ${B} H${R - r} A${r} ${r} 0 0 0 ${R - r} ${T} H${L + r} A${r} ${r} 0 0 0 ${L + 5} ${B - 7} C${L + 14} ${B + 4} ${L + 26} ${B + 8} ${L + 46} ${B + 8} H${box.width + 4}`,
      );
      if (Math.abs(gx - x) + Math.abs(gw - w) > 0.2) raf = requestAnimationFrame(draw);
    };
    const again = () => (raf ||= requestAnimationFrame(draw));
    again();
    void document.fonts.ready.then(again);
    addEventListener("resize", again);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", again);
    };
  }, [stop.chapter]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [open]);

  const link = (id: string, label: string, word: boolean) => (
    <a
      href={`#${id}`}
      data-word={word || undefined}
      aria-current={(word ? stop.chapter === id : stop.id === id) ? (word ? "true" : "step") : undefined}
      onClick={(e) => {
        e.preventDefault();
        setOpen(false);
        go(id);
      }}
    >
      {label}
    </a>
  );
  const voice = (
    <button type="button" className={s.sound} aria-pressed={sound} onClick={toggleSound}>
      {sound ? "Sound on" : "Sound off"}
    </button>
  );
  const resume = (
    <a className={s.resume} href={PERSON.resume} target="_blank" rel="noreferrer">
      Résumé
    </a>
  );
  return (
    <>
      <nav className={s.menu} aria-label="Sections" ref={bar}>
        <svg aria-hidden="true">
          <path ref={path} />
        </svg>
        <ul>
          {CHAPTERS.map((c) => (
            <li key={c.id}>{link(c.id, c.title, true)}</li>
          ))}
        </ul>
        {resume}
        {voice}
        {here.items.length > 0 && (
          <ul className={s.sub} aria-label={here.title}>
            {here.items.map((q) => (
              <li key={q.id}>{link(q.id, q.label, false)}</li>
            ))}
          </ul>
        )}
      </nav>
      <div className={s.bar}>
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls="all-sections"
          onClick={() => setOpen(!open)}
        >
          <span>
            {here.title}
            {stop.id !== stop.chapter && <> · {stop.name}</>}
          </span>
          <b>{open ? "Close" : "Menu"}</b>
        </button>
        {resume}
      </div>
      <nav
        id="all-sections"
        className={s.all}
        aria-label="All sections"
        data-open={open || undefined}
        data-snap-pause={open ? "" : undefined}
        inert={!open}
      >
        <ul>
          {CHAPTERS.map((c) => (
            <li key={c.id}>
              {link(c.id, c.title, true)}
              {c.items.length > 0 && (
                <ul>
                  {c.items.map((q) => (
                    <li key={q.id}>{link(q.id, q.label, false)}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
        {voice}
      </nav>
    </>
  );
}
