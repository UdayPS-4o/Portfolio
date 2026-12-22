"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import s from "./board.module.css";
import { STOPS } from "./stops";

export default function Board({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    void import("./engine").then(async ({ createBoard }) => {
      await document.fonts.ready;
      if (!dead && root.current) stop = createBoard(root.current, s as Record<string, string>);
    });
    return () => { dead = true; stop?.(); };
  }, []);
  return (
    <div ref={root}>
      <div className={s.track} style={{ height: `${STOPS.length * 108}vh` }} aria-hidden="true" />
      <main className={s.stage} data-stage="">
        <div className={s.camera} aria-hidden="true" data-camera="">
          <div className={s.wall} data-wall="">
            <div className={s.legs} style={{ left: "16%" }} /><div className={s.legs} style={{ right: "16%" }} />
            <div className={s.shadow} />
            <div className={s.pit} />
            <div className={`${s.side} ${s.sideT}`} /><div className={`${s.side} ${s.sideB}`} /><div className={`${s.side} ${s.sideL}`} /><div className={`${s.side} ${s.sideR}`} />
            {[14, 38, 62, 86].map((x) => <div key={x} className={s.lamp} style={{ left: `${x}%` }}><i /><b /><u /></div>)}
            <div className={s.frame} />
            <div className={s.rig} data-rig="v" />
            <div className={s.rig} data-rig="h" data-off="" />
          </div>
        </div>
        <div className={s.live} data-live="">{children}</div>
        <div className={s.grid} data-grid="" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ "--i": i } as CSSProperties} />)}</div>
      </main>
      <ol className={s.sheet} data-sheet="" id="v7-posters">
        {STOPS.map((x, i) => <li key={x.id}><button type="button" data-go={i} style={{ "--c": x.field, "--k": x.ink, "--i": i } as CSSProperties}>{x.label}</button></li>)}
      </ol>
      <nav className={s.bar} aria-label="Posters">
        <ol className={s.nav}>
          {STOPS.map((x, i) => <li key={x.id} style={{ display: "flex" }}><button type="button" data-go={i} aria-label={x.label} style={{ "--c": x.field } as CSSProperties} /></li>)}
        </ol>
        <span className={s.where} data-where="" aria-hidden="true">{STOPS[0].label}</span>
        <button type="button" className={s.open} data-open-sheet="" aria-expanded="false" aria-controls="v7-posters">Posters</button>
        <div className={s.keys}>
          <button type="button" data-k="grid" aria-pressed="false" title="Key: G">Grid</button>
          <button type="button" data-k="shuffle" title="Key: S">Shuffle</button>
          <button type="button" data-k="sound" aria-pressed="false">Sound off</button>
        </div>
      </nav>
      <p className={s.sr} role="status" data-status="" />
    </div>
  );
}
