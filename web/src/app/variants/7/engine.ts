import {
  clamp,
  copyText,
  createScrollTimeline,
  createSound,
  damp,
  isTouch,
  lerp,
  prefersReducedMotion,
  rng,
  smooth,
  span,
  startLoop,
} from "../_shared/kit";
import { createArt } from "./art";
import { PORTRAIT, STOPS, TURNS, type Pattern } from "./stops";

type Css = Record<string, string>;
type Slat = {
  el: HTMLElement;
  faces: HTMLElement[];
  shades: HTMLElement[];
  glints: HTMLElement[];
  has: number[];
  at: number;
  size: number;
  a: number;
  v: number;
  pos: number;
  pv: number;
  home: number;
  flip: number;
  flipT: number;
  ring: boolean;
};
type Rig = { axis: "v" | "h"; el: HTMLElement; slats: Slat[]; apothem: number };

const N = STOPS.length,
  LAST = N - 1;
const mod = (n: number, m: number) => ((n % m) + m) % m;
const HOLD = 0.3; // each stop owns this much of the interval on either side

/** Start delay (0..1) of slat k of n for a choreography. */
function delays(pattern: Pattern, n: number): number[] {
  const r = rng(7 + n),
    d: number[] = [];
  for (let k = 0; k < n; k++) {
    const u = k / (n - 1),
      c = Math.abs(u - 0.5) * 2;
    d.push(
      pattern === "ltr"
        ? u
        : pattern === "rtl"
          ? 1 - u
          : pattern === "centre"
            ? c
            : pattern === "edges"
              ? 1 - c
              : pattern === "alternate"
                ? k % 2
                  ? 0.75 + u * 0.25
                  : u * 0.25
                : pattern === "wave"
                  ? 0.5 + 0.5 * Math.sin(u * Math.PI * 2.5 - 1.2)
                  : pattern === "split"
                    ? (u < 0.5 ? u * 2 : (1 - u) * 2) * 0.4 + (k % 2 ? 0.6 : 0)
                    : r(),
    );
  }
  return d;
}

export function createBoard(root: HTMLElement, s: Css): () => void {
  const $ = <T extends HTMLElement = HTMLElement>(q: string) => root.querySelector(q) as T;
  const stage = $("[data-stage]"),
    camera = $("[data-camera]"),
    wall = $("[data-wall]"),
    live = $("[data-live]"),
    grid = $("[data-grid]"),
    ground = $("[data-ground]"),
    sheet = $("[data-sheet]"),
    where = $("[data-where]"),
    status = $("[data-status]"),
    openSheet = $("[data-open-sheet]");
  const posters = [...live.querySelectorAll<HTMLElement>("[data-poster]")];
  const scrollers = posters.map((p) => [...p.querySelectorAll<HTMLElement>("[data-scroll]")]);
  const scrolled = new Set<number>();
  const goBtns = [...root.querySelectorAll<HTMLElement>("[data-go]")];
  const reduced = prefersReducedMotion(),
    touch = isTouch();
  const sound = createSound("v7-sound", 0.55),
    tl = createScrollTimeline({ lambda: 9 });
  const ac = new AbortController(),
    on = { signal: ac.signal };
  const upright = matchMedia(PORTRAIT);
  let W = 1,
    H = 1,
    cur = -1,
    settled = false,
    manual = 0,
    dragOff = 0,
    wallWd = -1,
    visible: Rig,
    camE = 0,
    lastClack = 0,
    wasAway = false;
  let jump: { from: number; to: number; t: number; dir: number } | null = null;
  let idle = 0,
    heading = 1,
    lastTarget = -1,
    fingers = 0;
  let solving = 0,
    solveT = 0,
    cooldown = 0;
  const tpl: (HTMLTemplateElement | null)[] = STOPS.map(() => null),
    cullBox: (DOMRect[] | null)[] = STOPS.map(() => null);
  let shown = 0; // the poster that stood here last
  const zoomed = () => (window.visualViewport?.scale ?? 1) > 1.02; // enlarged with two fingers: the board holds still
  const rigs: Record<"v" | "h", Rig> = {
    v: { axis: "v", el: $('[data-rig="v"]'), slats: [], apothem: 0 },
    h: { axis: "h", el: $('[data-rig="h"]'), slats: [], apothem: 0 },
  };
  visible = rigs.v;
  const art = createArt(live, {
    reduced,
    touch,
    sound,
    dirty: (id) => markDirty(posters.findIndex((p) => p.id === id)),
  });

  /* The moving parts carry a number, so that their copies on the slats can take over the pose they have right now. */
  const PARTS = [
    "solid-body",
    "bar",
    "tilt",
    "cast",
    "old",
    "new",
    "row",
    "old-cast",
    "new-cast",
    "ring",
    "line",
    "arc",
    "hand",
    "lane",
    "arc-label",
  ]
    .map((k) => `[data-${k}]`)
    .join();
  const POSE = ["style", "transform", "d", "width", "r", "stroke-dasharray"];
  const parts = posters.map((p) => [...p.querySelectorAll<HTMLElement>(PARTS)]);
  parts.forEach((l) =>
    l.forEach((x, i) => {
      x.dataset.k7 = String(i);
    }),
  );
  function pose(strip: Element, n: number) {
    strip.querySelectorAll<HTMLElement>("[data-k7]").forEach((c) => {
      const from = parts[n][Number(c.dataset.k7)];
      if (!from) return;
      for (const a of POSE) {
        const v = from.getAttribute(a);
        if (v !== null && v !== c.getAttribute(a)) c.setAttribute(a, v);
      }
      if (from.dataset.arcLabel !== undefined && c.textContent !== from.textContent)
        c.textContent = from.textContent;
    });
  }

  /* ------------------------------------------------ clones on the faces --- */
  function template(n: number) {
    let t = tpl[n];
    if (t) return t;
    const src = posters[n];
    // Clones are pictures of the poster: no headings, links, ids or buttons inside them.
    const html = src.innerHTML
      .replace(/<(h[1-6]|main|section|header|nav)\b/g, "<div")
      .replace(/<\/(h[1-6]|main|section|header|nav)>/g, "</div>")
      .replace(/<(a|button)\b/g, "<span")
      .replace(/<\/(a|button)>/g, "</span>")
      .replace(/ (id|href|target|rel|type|role|tabindex|aria-[a-z]+)="[^"]*"/g, "");
    t = document.createElement("template");
    t.innerHTML = `<div class="${src.className}"${src.hasAttribute("data-open") ? ' data-open=""' : ""} style="--fs:${src.style.getPropertyValue("--fs") || "0px"};--flow:${src.style.getPropertyValue("--flow") || "0px"}">${html}</div>`;
    t.content.querySelectorAll("[data-live-only]").forEach((x) => x.remove());
    t.content.querySelector("[data-big-body]")?.removeAttribute("style");
    return (tpl[n] = t);
  }
  function fill(rig: Rig, sl: Slat, slot: number, n: number) {
    if (sl.has[slot] === n) return false;
    sl.has[slot] = n;
    const face = sl.faces[slot],
      strip = document.createElement("div");
    strip.className = s.strip;
    strip.style.cssText =
      rig.axis === "v"
        ? `left:${-sl.at}px;top:0;width:${W}px;height:${H}px`
        : `left:0;top:${-sl.at}px;width:${W}px;height:${H}px`;
    strip.appendChild(template(n).content.cloneNode(true));
    face.style.background = STOPS[n].field;
    const old = face.firstElementChild;
    if (old && old !== sl.shades[slot]) old.remove();
    // Drop heavy 3D objects from strips they do not touch.
    const boxes = (cullBox[n] ??= [...posters[n].querySelectorAll("[data-cull]")].map((c) =>
      c.getBoundingClientRect(),
    ));
    strip.querySelectorAll<HTMLElement>("[data-cull]").forEach((c, i) => {
      const b = boxes[i];
      if (!b) return;
      const a0 = rig.axis === "v" ? b.left : b.top,
        a1 = rig.axis === "v" ? b.right : b.bottom;
      if (a1 + 40 < sl.at || a0 - 40 > sl.at + sl.size) c.replaceChildren();
    });
    pose(strip, n);
    face.insertBefore(strip, sl.shades[slot]);
    syncScroll(strip, n);
    return true;
  }
  /** Text that was scrolled inside its poster keeps its place on the slats. */
  function syncScroll(strip: Element, n: number) {
    if (!scrolled.has(n)) return;
    const from = scrollers[n];
    strip.querySelectorAll("[data-scroll]").forEach((x, i) => {
      if (from[i]) x.scrollTop = from[i].scrollTop;
    });
  }
  /** Soft edge where a text column goes on below. */
  const markCut = (x: HTMLElement) =>
    x.toggleAttribute("data-cut", x.scrollHeight - x.clientHeight - x.scrollTop > 6);
  const setOpen = (p: HTMLElement, v: boolean) => {
    const m = p.querySelector<HTMLElement>("[data-more]");
    if (!m) return;
    p.toggleAttribute("data-open", v);
    m.setAttribute("aria-expanded", String(v));
    m.querySelector("[data-more-label]")!.textContent = v ? "Close details" : "Read the details";
    const i = posters.indexOf(p);
    scrollers[i].forEach((x) => {
      x.scrollTop = 0;
      markCut(x);
    });
    markDirty(i);
  };
  /** Once another poster stands, the ones left behind go back to their first view. */
  function tidy() {
    posters.forEach((p, i) => {
      if (i !== cur && (p.hasAttribute("data-open") || scrollers[i].some((x) => x.scrollTop > 0)))
        setOpen(p, false);
    });
  }
  function markDirty(n: number) {
    if (n < 0) return;
    tpl[n] = cullBox[n] = null;
    for (const r of [rigs.v, rigs.h])
      for (const sl of r.slats) for (let k = 0; k < 3; k++) if (sl.has[k] === n) sl.has[k] = -1;
  }
  const need = (rig: Rig, n: number, slot = mod(n, 3)) => {
    const m = mod(n, N);
    for (const sl of rig.slats) fill(rig, sl, slot, m);
  };
  /** Fill what will be needed next, one slat per frame. */
  function idleFill(n: number) {
    const want: [Rig, number][] = [[visible, n]];
    want.push([n < LAST ? rigs[TURNS[n].axis] : rigs.v, n], [n < LAST ? rigs[TURNS[n].axis] : rigs.v, n + 1]);
    want.push(
      [n > 0 ? rigs[TURNS[n - 1].axis] : rigs.v, n],
      [n > 0 ? rigs[TURNS[n - 1].axis] : rigs.v, n - 1],
    );
    let budget = 2;
    for (const [r, m] of want)
      for (const sl of r.slats) if (fill(r, sl, mod(m, 3), mod(m, N)) && --budget <= 0) return;
  }

  /* ------------------------------------------------------- build the wall --- */
  function build() {
    const b = stage.getBoundingClientRect();
    W = Math.round(b.width);
    H = Math.round(b.height);
    const up = upright.matches;
    for (const rig of [rigs.v, rigs.h]) {
      const v = rig.axis === "v",
        L = v ? W : H,
        n = v ? (up && W < 760 ? 8 : 16) : up ? 12 : 9;
      rig.el.replaceChildren();
      rig.slats = [];
      const w0 = L / n;
      rig.apothem = w0 / (2 * Math.sqrt(3));
      for (let k = 0; k < n; k++) {
        const at = Math.round(k * w0),
          size = Math.round((k + 1) * w0) - at,
          ap = size / (2 * Math.sqrt(3)),
          el = document.createElement("div");
        el.className = s.slat;
        el.style.cssText = v
          ? `left:${at}px;top:0;width:${size}px;height:${H}px`
          : `left:0;top:${at}px;width:${W}px;height:${size}px`;
        const faces: HTMLElement[] = [],
          shades: HTMLElement[] = [],
          glints: HTMLElement[] = [];
        for (let f = 0; f < 3; f++) {
          const face = document.createElement("div"),
            sh = document.createElement("div");
          face.className = s.face;
          sh.className = s.shade;
          face.style.transform = `${v ? "rotateY" : "rotateX"}(${f * 120}deg) translateZ(${ap}px)`;
          const gl = document.createElement("div");
          gl.className = v ? s.glint : `${s.glint} ${s.glintH}`;
          face.append(sh, gl);
          el.appendChild(face);
          faces.push(face);
          shades.push(sh);
          glints.push(gl);
        }
        for (let c = 0; c < 2; c++) {
          // triangular end caps
          const cap = document.createElement("div");
          cap.className = s.cap;
          const ht = size * 0.866,
            end = c ? 1 : -1;
          cap.style.cssText = v
            ? `left:0;top:${(c ? H : 0) - ht / 2}px;width:${size}px;height:${ht}px;clip-path:polygon(0 100%,100% 100%,50% 0);transform:translate3d(0,${c ? -1 : 1}px,${ap - ht / 2 - 3}px) rotateX(90deg) scale(.96)`
            : `top:0;left:${(c ? W : 0) - ht / 2}px;height:${size}px;width:${ht}px;clip-path:polygon(0 0,0 100%,100% 50%);transform:translate3d(${c ? -1 : 1}px,0,${ap - ht / 2 - 3}px) rotateY(90deg) scale(.96)`;
          cap.dataset.end = String(end);
          el.appendChild(cap);
        }
        rig.el.appendChild(el);
        rig.slats.push({
          el,
          faces,
          shades,
          glints,
          has: [-1, -1, -1],
          at,
          size,
          a: Math.max(0, cur),
          v: 0,
          pos: at,
          pv: 0,
          home: k,
          flip: 0,
          flipT: 0,
          ring: false,
        });
      }
    }
    wall.style.setProperty("--dz", `${Math.ceil((W / rigs.v.slats.length) * 0.92)}px`);
    fit();
    STOPS.forEach((_, n) => markDirty(n));
    wallWd = -1;
  }
  /** Size display lines: each asks for a share of the board's width (--fw) and a multiple of its height (--fh); the smaller wins. */
  function fit() {
    // upright: how much of the poster its closed text sheet takes, so the picture can stand on it
    posters.forEach((p, i) => {
      const x = scrollers[i][0];
      if (!x) return;
      const open = p.hasAttribute("data-open");
      p.removeAttribute("data-open");
      p.style.setProperty("--flow", `${x.offsetHeight}px`);
      p.toggleAttribute("data-open", open);
    });
    live.querySelectorAll<HTMLElement>("[data-fit]").forEach((el) => {
      const cs = getComputedStyle(el),
        num = (k: string) => parseFloat(cs.getPropertyValue(k)) || 9;
      el.style.setProperty("--wd", "1");
      el.style.fontSize = "100px";
      let size = (Math.min(W * num("--fw"), H * num("--fh")) / el.offsetWidth) * 100;
      const text = el.closest("[data-poster]")!.querySelector<HTMLElement>("[data-scroll]");
      if (cs.getPropertyValue("--stack").trim() === "1" && text)
        size = Math.min(
          size,
          (text.offsetTop - (el.closest("h1")!.parentElement as HTMLElement).offsetTop + H * 0.012) / 1.7,
        ); // two lines above the text
      el.style.fontSize = `${size}px`;
      el.parentElement!.style.setProperty("--fs", `${size}px`);
      el.style.removeProperty("--wd");
    });
    live.querySelectorAll<HTMLElement>("[data-fith]").forEach((el) => {
      el.style.setProperty("--wd", "1");
      el.style.fontSize = "100px";
      const w = (el.firstElementChild as HTMLElement).offsetWidth,
        size = ((H * Number(el.dataset.fith)) / w) * 100;
      el.style.fontSize = `${size}px`;
      el.parentElement!.style.setProperty("--fs", `${size}px`);
      el.style.removeProperty("--wd");
    });
    art.fit();
    scrollers.flat().forEach(markCut);
  }

  /* --------------------------------------------------------- navigation --- */
  const nearest = () => clamp(Math.round(tl.target * LAST), 0, LAST);
  function go(n: number) {
    n = clamp(n, 0, LAST);
    closeSheet();
    const from = cur;
    if (n === from && !jump) {
      tl.goTo(n / LAST);
      return;
    }
    tl.goTo(n / LAST, "auto");
    tl.update(0);
    tl.progress = n / LAST;
    manual = 0;
    if (reduced) return;
    resetSlats();
    jump = { from, to: n, t: 0, dir: n > from ? 1 : -1 };
  }
  function resetSlats() {
    for (const r of [rigs.v, rigs.h])
      for (const sl of r.slats) {
        sl.flip = 0;
        sl.flipT = 0;
      }
  }
  function closeSheet() {
    const a = document.activeElement,
      was = sheet.hasAttribute("data-on"),
      inside = a === document.body || sheet.contains(a);
    delete sheet.dataset.on;
    openSheet.setAttribute("aria-expanded", "false");
    if (was && inside) openSheet.focus({ preventScroll: true });
  }
  function arrive(n: number) {
    const first = cur < 0;
    cur = n;
    posters.forEach((p, i) => p.toggleAttribute("data-now", i === n));
    goBtns.forEach((b) => b.setAttribute("aria-current", String(Number(b.dataset.go) === n)));
    where.textContent = STOPS[n].label;
    if (!first) status.textContent = STOPS[n].label;
    art.enter(posters[n].id);
  }

  /* --------------------------------------------------------- play: hands --- */
  function clack(vol = 1) {
    const t = performance.now();
    if (t - lastClack < 26) return;
    lastClack = t;
    sound.noise({ dur: 0.035, freq: 1500 + Math.random() * 900, q: 1.4, gain: 0.28 * vol });
    sound.tone(150 + Math.random() * 40, { dur: 0.06, type: "triangle", gain: 0.22 * vol, to: 80 });
  }
  const slatAt = (x: number, y: number) => {
    const q = visible.axis === "v" ? x : y;
    return visible.slats.find((sl) => q >= sl.at && q < sl.at + sl.size);
  };
  const busyTarget = (t: EventTarget | null) =>
    !!(t as Element | null)?.closest?.("a,button,[data-graphic],[data-copy]");
  let down: {
      x: number;
      y: number;
      t: number;
      drag: boolean;
      id: number;
      text: boolean;
      from: number;
    } | null = null,
    px = -1,
    py = -1,
    pt = 0;
  stage.addEventListener(
    "pointermove",
    (e) => {
      const now = performance.now(),
        dt = Math.max(4, now - pt),
        dx = e.clientX - px,
        dy = e.clientY - py,
        had = px >= 0;
      px = e.clientX;
      py = e.clientY;
      pt = now;
      if (down && e.pointerType === "mouse" && !(e.buttons & 1)) {
        down = null;
        dragOff = 0;
        delete stage.dataset.drag;
      } // let go where we could not hear it
      if (down && e.pointerId === down.id) {
        const tx = e.clientX - down.x,
          ty = e.clientY - down.y;
        if (!down.drag && !down.text && Math.abs(tx) > 8 && Math.abs(tx) > Math.abs(ty) * 1.2) {
          down.drag = true;
          stage.dataset.drag = "";
          stage.setPointerCapture(e.pointerId);
        }
        if (down.drag) {
          const m = clamp(-tx / (W * 0.55), -1, 1),
            am = Math.abs(m),
            o = Math.sign(m) * (am < 0.08 ? (am / 0.08) * 0.28 : lerp(0.28, 0.74, (am - 0.08) / 0.92));
          dragOff = (down.from === 0 && o < 0) || (down.from === LAST && o > 0) ? o * 0.25 : o;
        }
        return;
      }
      if (reduced || touch || !had || dt > 180 || jump || e.pointerType === "touch" || busyTarget(e.target))
        return;
      const v = visible.axis === "v" ? dx / dt : dy / dt,
        speed = Math.abs(v);
      if (speed < 0.4) return;
      // every slat the hand passed over, not only the one it stopped on
      const a = visible.axis === "v" ? e.clientX : e.clientY,
        b = a - (visible.axis === "v" ? dx : dy),
        lo = Math.min(a, b),
        hi = Math.max(a, b);
      for (const sl of visible.slats)
        if (sl.at + sl.size > lo && sl.at < hi) {
          sl.v += Math.sign(v) * Math.min(4.6, 1.2 + speed * 1.1) * (visible.axis === "v" ? 1 : -1);
          sl.ring = true;
          clack(0.35);
        }
    },
    on,
  );
  stage.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button || !e.isPrimary || busyTarget(e.target) || reduced || zoomed()) return;
      down = {
        x: e.clientX,
        y: e.clientY,
        t: performance.now(),
        drag: false,
        id: e.pointerId,
        text: e.pointerType === "mouse" && !!(e.target as Element).closest("p,li"),
        from: cur,
      };
      dragOff = 0;
      px = e.clientX;
      py = e.clientY;
    },
    on,
  );
  const up = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    const d = down;
    down = null;
    delete stage.dataset.drag;
    if (d.drag) {
      const off = dragOff;
      dragOff = 0;
      manual = off;
      if (Math.abs(off) > 0.4) {
        const n = clamp(d.from + Math.sign(off), 0, LAST),
          was = tl.progress * LAST + off;
        tl.goTo(n / LAST, "auto");
        tl.update(0);
        tl.progress = n / LAST;
        manual = was - n;
      }
    } else if (
      e.type === "pointerup" &&
      !d.text &&
      performance.now() - d.t < 400 &&
      Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8 &&
      !window.getSelection()?.toString()
    ) {
      const sl = slatAt(e.clientX, e.clientY);
      if (sl && !jump) {
        need(visible, cur + 1);
        sl.flip = sl.flip ? 0 : 1;
        sl.flipT = sl.flip ? 3 : 0;
        sl.ring = true;
        clack();
      }
    }
  };
  window.addEventListener("pointerup", up, on);
  window.addEventListener("pointercancel", up, on);

  /* ------------------------------------------------------------ shuffle --- */
  function shuffle() {
    if (reduced || jump || solving) return;
    const sl = visible.slats,
      order = sl.map((_, i) => i),
      r = Math.random;
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    need(visible, cur + 1);
    need(visible, cur + 2);
    sl.forEach((x, i) => {
      x.home = order[i];
      x.flip = Math.floor(r() * 3) - 1;
      x.flipT = 0;
      x.ring = true;
    });
    solving = 1;
    solveT = 1.5;
    status.textContent = "Shuffled. The board will solve itself.";
    for (let i = 0; i < 9; i++) sound.noise({ dur: 0.05, freq: 900 + i * 160, gain: 0.18, delay: i * 0.045 });
  }
  function solveStep() {
    const sl = visible.slats,
      k = sl.findIndex((x, i) => x.home !== i);
    if (k >= 0) {
      const o = sl.find((x) => x.home === k)!;
      o.home = sl[k].home;
      sl[k].home = k;
      sl[k].flip = 0;
      sl[k].ring = o.ring = true;
      clack();
      solveT = 0.13;
      return;
    }
    const f = sl.find((x) => x.flip);
    if (f) {
      f.flip = 0;
      f.ring = true;
      clack();
      solveT = 0.06;
      return;
    }
    solving = 0;
    sound.tone(520, { dur: 0.18, type: "triangle", gain: 0.2 });
    sound.tone(780, { dur: 0.3, type: "triangle", gain: 0.2, delay: 0.1 });
  }

  /* ---------------------------------------------------------- UI events --- */
  function toggleGrid() {
    const v = grid.toggleAttribute("data-on");
    root.querySelector('[data-k="grid"]')?.setAttribute("aria-pressed", String(v));
    sound.tone(v ? 660 : 440, { dur: 0.08, type: "square", gain: 0.05 });
  }
  root.addEventListener(
    "click",
    async (e) => {
      const t = e.target as Element;
      const g = t.closest<HTMLElement>("[data-go]");
      if (g) {
        go(Number(g.dataset.go));
        return;
      }
      if (t.closest("[data-open-sheet]")) {
        const v = sheet.toggleAttribute("data-on");
        openSheet.setAttribute("aria-expanded", String(v));
        if (v) sheet.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true });
        return;
      }
      const k = t.closest<HTMLElement>("[data-k]");
      if (k?.dataset.k === "grid") toggleGrid();
      if (k?.dataset.k === "shuffle") shuffle();
      if (k?.dataset.k === "sound") {
        sound.setOn(!sound.on);
        k.textContent = sound.on ? "Sound on" : "Sound off";
        k.setAttribute("aria-pressed", String(sound.on));
        clack();
      }
      const m = t.closest<HTMLElement>("[data-more]");
      if (m) {
        const p = m.closest<HTMLElement>("[data-poster]")!;
        setOpen(p, !p.hasAttribute("data-open"));
        if (!settled && !reduced) need(visible, cur);
        clack();
      }
      const c = t.closest<HTMLElement>("[data-copy]");
      if (c) {
        const ok = await copyText(c.dataset.copy!),
          was = "Copy email";
        c.textContent = ok ? "Copied" : "Press Ctrl+C";
        status.textContent = ok ? "Email address copied" : "Could not copy";
        window.setTimeout(() => {
          c.textContent = was;
        }, 2200);
        if (ok && !reduced && !jump) {
          const rig = visible,
            sl = rig.slats[Math.floor(rig.slats.length * 0.62)],
            slot = mod(cur + 1, 3),
            box = document.createElement("div");
          box.className = s.copied;
          box.innerHTML = "<b>Copied</b>";
          const face = sl.faces[slot],
            old = face.firstElementChild;
          if (old && old !== sl.shades[slot]) old.remove();
          face.insertBefore(box, sl.shades[slot]);
          sl.has[slot] = -2;
          sl.flip = 1;
          sl.flipT = 1.7;
          sl.ring = true;
          clack();
        }
      }
    },
    on,
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "g" || e.key === "G") toggleGrid();
      if (e.key === "s" || e.key === "S") shuffle();
      if (e.key === "Escape") {
        closeSheet();
        posters[cur]?.querySelector<HTMLElement>("[data-more][aria-expanded='true']")?.click();
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        go(nearest() + 1);
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(nearest() - 1);
      }
    },
    on,
  );
  // Tabbing into a poster that is turned away brings it round.
  live.addEventListener(
    "focusin",
    (e) => {
      const n = posters.indexOf((e.target as Element).closest<HTMLElement>("[data-poster]")!);
      if (n >= 0 && n !== cur && (e.target as Element).matches(":focus-visible")) go(n);
    },
    on,
  );
  for (const [type, sign] of [
    ["touchstart", 1],
    ["touchend", 0],
    ["touchcancel", 0],
  ] as const)
    window.addEventListener(
      type,
      (e) => {
        fingers = sign || e.touches.length;
      },
      { ...on, passive: true },
    );
  // Turning the phone or resizing the window keeps the poster; a phone's bars sliding away changes nothing.
  let rs = 0,
    ww = innerWidth,
    wh = innerHeight;
  live.addEventListener(
    "scroll",
    (e) => {
      const x = e.target as HTMLElement;
      if (x.dataset?.scroll !== undefined) {
        markCut(x);
        scrolled.add(posters.indexOf(x.closest<HTMLElement>("[data-poster]")!));
      }
    },
    { ...on, capture: true, passive: true },
  );
  window.addEventListener(
    "resize",
    () => {
      if (!zoomed() && (innerWidth !== ww || Math.abs(innerHeight - wh) > 150)) {
        ww = innerWidth;
        wh = innerHeight;
        const at = tl.progress;
        tl.goTo(at, "auto");
      }
      clearTimeout(rs);
      rs = window.setTimeout(() => {
        const b = stage.getBoundingClientRect();
        if (Math.round(b.width) !== W || Math.abs(b.height - H) > 1) {
          jump = null;
          solving = 0;
          build();
        }
      }, 160);
    },
    on,
  );

  /* --------------------------------------------------------------- frame --- */
  function frame(dt: number, time: number) {
    if (!zoomed()) tl.update(dt);
    if (!down?.drag) manual = Math.abs(manual) < 0.001 ? 0 : damp(manual, 0, 7, dt);
    const base = tl.progress * LAST,
      pos = clamp(base + (down?.drag ? dragOff : manual), 0, LAST);
    const stopN = clamp(Math.round(pos), 0, LAST);
    if (reduced) {
      if (stopN !== cur) {
        arrive(stopN);
        tidy();
        ground.style.backgroundColor = STOPS[stopN].field;
      }
      live.dataset.settled = "";
      art.update(dt, time, cur, true);
      return;
    }
    let from: number,
      to: number,
      t: number,
      pattern: Pattern,
      rig: Rig,
      slotFrom: number,
      dir = 1;
    if (jump) {
      jump.t += dt / 1.05;
      const j = jump;
      from = j.from;
      to = j.to;
      dir = j.dir;
      t = clamp(j.t);
      pattern = dir > 0 ? "ltr" : "rtl";
      rig = rigs.v;
      slotFrom = from;
      if (rig !== visible) swap(rig);
      need(rig, from);
      need(rig, to, mod(from + dir, 3));
      if (j.t > 1.45) {
        // land: re-seat the angles on the poster we reached
        jump = null;
        for (const r of [rigs.v, rigs.h])
          for (const sl of r.slats) {
            sl.a = to;
            sl.v = 0;
          }
        arrive(to);
        need(visible, to);
        return;
      }
      if (j.t > 0.5 && cur !== to) {
        cur = to;
        arrive(to);
      }
    } else {
      const i = clamp(Math.floor(pos), 0, LAST - 1),
        f = pos - i;
      from = i;
      to = i + 1;
      slotFrom = i;
      t = span(f, HOLD, 1 - HOLD);
      const turn = TURNS[i];
      pattern = turn.pattern;
      rig = rigs[turn.axis];
      if (rig !== visible && !solving && visible.slats.every((x) => !x.flip)) swap(rig);
      else rig = visible;
      if (stopN !== cur) {
        arrive(stopN);
        solving = 0;
        for (const r of [rigs.v, rigs.h])
          r.slats.forEach((x, k) => {
            x.flip = 0;
            x.home = k;
          });
      }
      if (t > 0 && t < 1) {
        need(rig, from);
        need(rig, to);
      }
    }
    const n = rig.slats.length,
      ds = cachedDelays(pattern, n),
      S = 1.5;
    if (solving && (solveT -= dt) <= 0) solveStep();

    /* springs: scroll sets the target, mass and friction do the rest */
    let rest = true;
    const steps = Math.max(1, Math.ceil(dt / 0.008)),
      h = dt / steps;
    for (let k = 0; k < n; k++) {
      const sl = rig.slats[k];
      if (sl.flipT > 0 && (sl.flipT -= dt) <= 0) {
        sl.flip = 0;
        sl.ring = true;
        clack();
        if (sl.has.includes(-2)) cooldown = 0.8;
      }
      const local = smooth(clamp(t * (1 + S) - ds[k] * S)),
        goal = slotFrom + dir * local + sl.flip;
      const slot = rig.slats[sl.home],
        px0 = slot.at;
      for (let q = 0; q < steps; q++) {
        sl.v += ((goal - sl.a) * 210 - sl.v * 15) * h;
        sl.a += sl.v * h;
        sl.pv += ((px0 - sl.pos) * 190 - sl.pv * 21) * h;
        sl.pos += sl.pv * h;
      }
      const err = Math.abs(goal - sl.a),
        moving = err > 0.0025 || Math.abs(sl.v) > 0.03 || Math.abs(sl.pos - sl.at) > 0.4 || sl.flip !== 0;
      if (moving) {
        rest = false;
        if (err > 0.12) sl.ring = true;
      } else if (!sl.flip) {
        sl.a = goal;
        sl.v = 0;
        if (Math.abs(sl.pos - sl.at) <= 0.4) {
          sl.pos = sl.at;
          sl.pv = 0;
        }
      }
      if (sl.ring && err < 0.02 && local % 1 === 0) {
        sl.ring = false;
        clack(0.8);
      }
      draw(rig, sl);
    }
    /* A board left half turned finishes its turn, the way the visitor was heading. */
    if (tl.target !== lastTarget) {
      if (lastTarget >= 0) heading = tl.target > lastTarget ? 1 : 0;
      lastTarget = tl.target;
      idle = 0;
    } else if (!jump && !down && !fingers && !manual && t > 0 && t < 1 && (idle += dt) > 1.3) {
      idle = -3;
      tl.goTo((from + heading) / LAST);
    }
    const inHold = !jump && (t === 0 || t === 1);
    const ok = inHold && rest && !solving;
    if (cooldown > 0 && (cooldown -= dt) <= 0)
      for (const sl of rig.slats) for (let q = 0; q < 3; q++) if (sl.has[q] === -2) sl.has[q] = -1;
    if (ok !== settled) {
      settled = ok;
      live.toggleAttribute("data-settled", ok);
      ground.style.backgroundColor = ok ? STOPS[cur].field : "";
      if (ok) {
        tidy();
        shown = cur;
      } else
        for (const r of [rigs.v, rigs.h])
          for (const sl of r.slats)
            sl.faces.forEach((f, q) => {
              if (sl.has[q] === shown) {
                pose(f, shown);
                syncScroll(f, shown);
              }
            });
    }

    /* type breathes: full width at rest, condensed as the slats start to go */
    const d = Math.abs(pos - stopN),
      wd = jump
        ? Math.max(1 - smooth(span(jump.t, 0, 0.3)), smooth(span(jump.t, 1.05, 1.36)))
        : 1 - smooth(span(d, 0.1, HOLD - 0.02));
    const p = posters[cur];
    if (p) {
      const q = Math.round(wd * 60) / 60;
      setVar(p, "--wd", q);
      setVar(p, "--trk", Math.round(clamp(Math.abs(tl.velocity) * 0.35, 0, 0.05) * 200) / 200);
      if (!ok) {
        const wq = jump ? Math.round(wd * 6) / 6 : inHold ? Math.round(wd * 12) / 12 : 0;
        if (wq !== wallWd) {
          wallWd = wq;
          wall.style.setProperty("--wd", String(wq));
        }
      }
    }
    if (ok) {
      need(rig, stopN);
      idleFill(stopN);
    }

    /* the board steps back and swings while it works */
    const e = jump ? Math.sin(Math.PI * clamp(jump.t / 1.25)) : Math.sin(Math.PI * t);
    camE = damp(camE, solving ? 1.15 : e, 9, dt);
    if (camE < 0.002) camE = 0;
    const away = camE > 0.04;
    if (away !== wasAway) {
      wasAway = away;
      wall.toggleAttribute("data-away", away);
    }
    const side = jump ? dir : from % 2 ? 1 : -1,
      ax = rig.axis === "v";
    wall.style.transform = camE
      ? `translateZ(${(-W * 0.2 * camE).toFixed(1)}px) rotateY(${(side * (ax ? 15 : 7) * camE).toFixed(2)}deg) rotateX(${((ax ? 5 : -9) * camE).toFixed(2)}deg)`
      : "none";
    art.update(dt, time, cur, ok);
  }
  const vars = new WeakMap<HTMLElement, Record<string, number>>();
  function setVar(el: HTMLElement, k: string, v: number) {
    let m = vars.get(el);
    if (!m) vars.set(el, (m = {}));
    if (m[k] !== v) {
      m[k] = v;
      el.style.setProperty(k, String(v));
    }
  }
  const dc = new Map<string, number[]>();
  function cachedDelays(p: Pattern, n: number) {
    const key = p + n;
    let d = dc.get(key);
    if (!d) dc.set(key, (d = delays(p, n)));
    return d;
  }
  function swap(rig: Rig) {
    visible.el.dataset.off = "";
    delete rig.el.dataset.off;
    visible = rig;
    for (const sl of rig.slats) {
      sl.a = jump ? jump.from : cur < 0 ? 0 : cur;
      sl.v = 0;
      sl.pos = sl.at;
      sl.pv = 0;
      sl.flip = 0;
    }
    if (cur >= 0) need(rig, jump ? jump.from : cur);
  }
  const last = new WeakMap<Slat, string>();
  function draw(rig: Rig, sl: Slat) {
    const v = rig.axis === "v",
      ap = sl.size / (2 * Math.sqrt(3)),
      off = sl.pos - sl.at,
      lift = Math.min(160, Math.abs(sl.pv) * 0.12);
    const key = `${sl.a.toFixed(4)}|${off.toFixed(1)}|${lift.toFixed(1)}`;
    if (last.get(sl) === key) return;
    last.set(sl, key);
    sl.el.style.transform = `translate3d(${v ? off.toFixed(2) : 0}px,${v ? 0 : off.toFixed(2)}px,${(lift - ap).toFixed(2)}px) ${v ? "rotateY" : "rotateX"}(${(-120 * sl.a).toFixed(3)}deg)`;
    for (let f = 0; f < 3; f++) {
      let phi = mod((f - sl.a) * 120 + 180, 360) - 180;
      const lit = v ? phi < 0 : phi > 0;
      phi = Math.abs(phi);
      const o = phi > 100 ? 0.8 : Math.sin((Math.min(90, phi) * Math.PI) / 180) * (lit ? 0.3 : 0.78);
      sl.shades[f].style.opacity = o.toFixed(3);
      // a lamp runs across each face once as it swings through the light
      const g = phi > 4 && phi < 84 ? Math.sin(((phi - 4) / 80) * Math.PI) : 0,
        q = ((phi / 84) * 240 - 90) * (lit ? 1 : -1) + (lit ? 0 : 60);
      sl.glints[f].style.opacity = (g * (lit ? 0.85 : 0.4)).toFixed(3);
      if (g)
        sl.glints[f].style.transform = v ? `translateX(${q.toFixed(1)}%)` : `translateY(${q.toFixed(1)}%)`;
    }
  }

  build();
  arrive(nearest());
  shown = cur;
  ground.style.backgroundColor = STOPS[cur].field;
  if (document.fonts.status !== "loaded")
    void document.fonts.ready.then(() => {
      if (!ac.signal.aborted) {
        jump = null;
        solving = 0;
        build();
      }
    }); // a slow font: measure again
  for (const r of [rigs.v, rigs.h]) for (const sl of r.slats) sl.a = cur;
  live.dataset.ready = "";
  if (reduced) {
    live.dataset.reduced = "";
    live.dataset.settled = "";
    camera.style.display = "none";
  } else {
    // opening gesture: a hand runs along the blinds
    const i = clamp(Math.floor(tl.progress * LAST), 0, LAST - 1);
    if (TURNS[i].axis !== "v") swap(rigs.h);
    need(visible, cur);
    live.dataset.settled = "";
    settled = true;
    visible.slats.forEach((sl, k) =>
      window.setTimeout(
        () => {
          if (cur === 0 && !ac.signal.aborted) {
            sl.v += 7;
            sl.ring = true;
          }
        },
        350 + k * 45,
      ),
    );
  }
  const stop = startLoop(frame);
  return () => {
    stop();
    ac.abort();
    clearTimeout(rs);
    art.dispose();
    sound.dispose();
    rigs.v.el.replaceChildren();
    rigs.h.el.replaceChildren();
    delete live.dataset.ready;
    delete live.dataset.settled;
  };
}
