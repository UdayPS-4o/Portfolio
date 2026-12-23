/* The way a menu word takes the page to its stop: one eased flight that any wheel, touch or key ends at once.
   Snapping waits meanwhile, or a slow computer would be caught halfway and settle on a stop in between. */
import { clamp, prefersReducedMotion } from "../_shared/kit";

export function createJump(root: HTMLElement) {
  let raf = 0;
  const end = () => {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
    root.removeAttribute("data-snap-pause");
    dispatchEvent(new Event("scroll")); // lets the snapping notice where the page stands now
  };
  const to = (fraction: number) => {
    end();
    const top = clamp(fraction) * (document.documentElement.scrollHeight - innerHeight),
      from = scrollY,
      way = top - from;
    if (prefersReducedMotion() || Math.abs(way) < 2) return scrollTo({ top, behavior: "instant" });
    const ms = Math.min(2300, 900 + (Math.abs(way) / innerHeight) * 130),
      start = performance.now();
    root.setAttribute("data-snap-pause", "");
    const step = (now: number) => {
      const t = clamp((now - start) / ms),
        e = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      scrollTo({ top: from + way * e, behavior: "instant" });
      if (t < 1) raf = requestAnimationFrame(step);
      else end();
    };
    raf = requestAnimationFrame(step);
  };
  const events = ["wheel", "touchstart", "keydown"] as const;
  events.forEach((e) => addEventListener(e, end, { passive: true }));
  return {
    to,
    dispose() {
      end();
      events.forEach((e) => removeEventListener(e, end));
    },
  };
}
