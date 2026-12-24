"use client";

import { useEffect, useRef } from "react";
import { clamp, prefersReducedMotion } from "./kit";

/**
 * Snap points for the native page scroll. The visitor scrolls freely; when the scroll comes to rest between two stops,
 * the page glides on to the next one in the direction of travel. The wheel is never blocked, and any new input ends a
 * glide at once.
 *
 * One push is one stop: a wheel notch, a swipe, Page Down, Space or an arrow key all arrive at the neighbouring stop.
 * A longer scroll passes as many stops as it covers.
 *
 * Off with ?snap=off in the address, or while an element with data-snap-pause is on the page (an open sheet, a drag).
 */
export function createSnap(getStops: () => readonly number[]) {
  if (new URLSearchParams(location.search).get("snap") === "off") return () => {};
  const max = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const nearest = (p: number, s: readonly number[]) =>
    s.reduce((b, v, i) => (Math.abs(v - p) < Math.abs(s[b] - p) ? i : b), 0);
  let rest = nearest(scrollY / max(), getStops()), // the stop the visitor last stood on
    timer = 0,
    raf = 0,
    look = 0,
    wrote = -1, // the position of our own last step, to tell it from the visitor's
    touching = false,
    keys = 0; // page keys pressed since the last rest, signed

  const halt = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  const glide = (to: number) => {
    halt();
    const from = scrollY,
      way = to - from;
    if (Math.abs(way) < 1.5) return;
    if (prefersReducedMotion()) return scrollTo({ top: to, behavior: "instant" });
    const ms = clamp(520 + (Math.abs(way) / innerHeight) * 560, 520, 1250),
      t0 = performance.now();
    const step = (now: number) => {
      // someone else moved the page (a scrollbar, a link): let them
      if (wrote >= 0 && Math.abs(scrollY - wrote) > 3) {
        halt();
        return later();
      }
      const t = clamp((now - t0) / ms),
        e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      scrollTo({ top: from + way * e, behavior: "instant" });
      wrote = scrollY;
      raf = t < 1 ? requestAnimationFrame(step) : 0;
    };
    wrote = -1;
    raf = requestAnimationFrame(step);
  };
  /** Slow frames leave long gaps between scroll events, so a quiet moment is not yet rest: watch three frames too. */
  const check = (y: number, still: number) => {
    look = requestAnimationFrame(() => {
      if (raf || touching) return;
      if (Math.abs(scrollY - y) > 0.5) later();
      else if (still < 3) check(y, still + 1);
      else settle();
    });
  };
  const settle = () => {
    if (touching || raf) return;
    if (document.querySelector("[data-snap-pause]")) return;
    const s = getStops();
    if (s.length < 2) return;
    const p = scrollY / max(),
      near = nearest(p, s);
    if (Math.abs(s[near] - p) * max() < 2) {
      rest = near;
      keys = 0;
      return;
    }
    const home = clamp(rest, 0, s.length - 1),
      dir = Math.sign(p - s[home]) || 1;
    let to = near;
    if (keys) to = clamp(home + keys, 0, s.length - 1);
    else {
      const next = clamp(home + dir, 0, s.length - 1),
        part = (p - s[home]) / (s[next] - s[home] || dir);
      // short of the neighbour: a small push is enough to mean it. Past it: whichever is closer.
      if (part < 1) to = Math.abs(p - s[home]) * max() > 36 ? next : home;
    }
    rest = to;
    keys = 0;
    glide(s[to] * max());
  };
  const later = (ms = 130) => {
    clearTimeout(timer);
    cancelAnimationFrame(look);
    timer = window.setTimeout(() => check(scrollY, 0), ms);
  };
  const scroll = () => {
    if (!raf) later();
  };
  const user = () => {
    if (raf) {
      halt();
      later();
    }
  };
  const down = () => {
    touching = true;
    halt();
  };
  const up = (e: TouchEvent) => {
    touching = e.touches.length > 0;
    if (!touching) later();
  };
  const key = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.target as HTMLElement | null;
    if (el?.closest?.("input, textarea, select, [contenteditable]")) return;
    const press = !!el?.closest?.("button, a, summary, [role=button]");
    const d =
      e.key === "PageDown" || e.key === "ArrowDown" || (e.key === " " && !e.shiftKey && !press)
        ? 1
        : e.key === "PageUp" || e.key === "ArrowUp" || (e.key === " " && e.shiftKey && !press)
          ? -1
          : 0;
    if (e.key === "Home" || e.key === "End") {
      halt();
      keys = 0;
    }
    if (!d) return;
    halt();
    keys = e.repeat ? 0 : keys + d; // a key held down scrolls freely
  };
  const size = () => later(260);
  addEventListener("scroll", scroll, { passive: true });
  addEventListener("wheel", user, { passive: true });
  addEventListener("touchstart", down, { passive: true });
  addEventListener("touchend", up, { passive: true });
  addEventListener("touchcancel", up, { passive: true });
  addEventListener("keydown", key);
  addEventListener("resize", size);
  later(600);
  return () => {
    clearTimeout(timer);
    cancelAnimationFrame(look);
    halt();
    removeEventListener("scroll", scroll);
    removeEventListener("wheel", user);
    removeEventListener("touchstart", down);
    removeEventListener("touchend", up);
    removeEventListener("touchcancel", up);
    removeEventListener("keydown", key);
    removeEventListener("resize", size);
  };
}

/** The same as a hook. `stops` are scroll fractions in rising order, the first 0 and the last 1. */
export function useSnap(stops: readonly number[]) {
  const ref = useRef(stops);
  ref.current = stops;
  useEffect(() => createSnap(() => ref.current), []);
}

/** For a page without a client component of its own at hand. */
export function SnapStops({ stops }: { stops: readonly number[] }) {
  useSnap(stops);
  return null;
}
