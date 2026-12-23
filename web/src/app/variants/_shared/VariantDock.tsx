"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { VARIANTS } from "./registry";
import s from "./dock.module.css";

/**
 * Previous / next / all, in the bottom-right corner of every variant.
 * Plain links on purpose: a full page load gives each variant a clean WebGL
 * context, clean global CSS and a clean scroll position.
 * Keys: [ and ]. A variant that needs those keys sets data-dock-keys="off".
 */
export default function VariantDock() {
  const path = usePathname() || "";
  const n = Number(path.match(/\/variants\/(\d+)/)?.[1] || 0);
  const here = VARIANTS.findIndex((v) => v.n === n);
  const prev = VARIANTS[(here - 1 + VARIANTS.length) % VARIANTS.length];
  const next = VARIANTS[(here + 1) % VARIANTS.length];
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (here < 0) return;
    let t = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(t);
      t = window.setTimeout(() => setIdle(true), 3200);
    };
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (document.querySelector('[data-dock-keys="off"]')) return;
      if (e.key === "[") window.location.href = `/variants/${prev.n}`;
      if (e.key === "]") window.location.href = `/variants/${next.n}`;
    };
    wake();
    window.addEventListener("pointermove", wake, { passive: true });
    window.addEventListener("pointerdown", wake, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", key);
    };
  }, [here, prev, next]);

  if (here < 0) return null;

  return (
    <nav className={s.dock} data-idle={idle || undefined} aria-label="Portfolio variants">
      <a href={`/variants/${prev.n}`} aria-label={`Previous variant: ${prev.name}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M10 3 5 8l5 5" />
        </svg>
      </a>
      <a
        href="/variants"
        className={s.count}
        aria-label={`All variants. You are on ${here + 1} of ${VARIANTS.length}`}
      >
        {here + 1}
        <i>/</i>
        {VARIANTS.length}
      </a>
      <a href={`/variants/${next.n}`} aria-label={`Next variant: ${next.name}`}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m6 3 5 5-5 5" />
        </svg>
      </a>
    </nav>
  );
}
