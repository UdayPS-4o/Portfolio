"use client";
/* The surprise: peel the page's top right corner far enough and the whole site turns over. */
import { useRef, useState } from "react";
import { CHAPTERS } from "../_shared/story";
import { keepFocus } from "./focus";
import { STOPS } from "./journey";
import s from "./site.module.css";

export function Corner({ onTurn }: { onTurn(): void }) {
  const [peel, setPeel] = useState(0),
    from = useRef<{ x: number; y: number } | null>(null);
  const end = () => {
    if (peel > 210) onTurn();
    from.current = null;
    setPeel(0);
  };
  return (
    <button
      type="button"
      className={s.corner}
      data-corner=""
      aria-label="Turn the page over"
      data-held={peel > 0 || undefined}
      style={peel ? { ["--peel" as string]: `${peel}px` } : undefined}
      onPointerDown={(e) => {
        from.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (from.current)
          setPeel(Math.max(0, Math.min(620, 46 + from.current.x - e.clientX + (e.clientY - from.current.y))));
      }}
      onPointerUp={end}
      onPointerCancel={() => {
        from.current = null;
        setPeel(0);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onTurn();
        }
      }}
    />
  );
}

export function Back({ now, go, close }: { now: number; go(id: string): void; close(): void }) {
  return (
    <div
      className={s.back}
      role="dialog"
      aria-modal="true"
      aria-label="The back of the site"
      data-snap-pause=""
      onKeyDown={keepFocus}
    >
      <h2>The back of the site</h2>
      <p>Everything you fly through, front to back. The number is its real z-index.</p>
      <ol>
        {STOPS.map((x, i) => (
          <li key={x.id}>
            <button
              type="button"
              onClick={() => go(x.id)}
              aria-current={i === now ? "page" : undefined}
              style={{ ["--deep" as string]: i }}
            >
              <b>{x.title}</b>
              <span>
                {CHAPTERS.find((c) => c.id === x.chapter)!.title === x.title
                  ? ""
                  : CHAPTERS.find((c) => c.id === x.chapter)!.title}
              </span>
              <i>{STOPS.length - i}</i>
            </button>
          </li>
        ))}
      </ol>
      <button type="button" className={s.main} onClick={close} autoFocus>
        Turn it back
      </button>
    </div>
  );
}
