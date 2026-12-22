import { clamp, damp, lerp, type createSound } from "../_shared/kit";

type Opts = { reduced: boolean; touch: boolean; sound: ReturnType<typeof createSound>; dirty: (posterId: string) => void };
type Piece = { poster: string; update: (dt: number, time: number) => void; enter?: () => void };
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/** Everything on the posters that answers the hand. Works on the live DOM only. */
export function createArt(live: HTMLElement, o: Opts) {
  const ac = new AbortController(), on = { signal: ac.signal }, pieces: Piece[] = [];
  const poster = (el: Element) => el.closest<HTMLElement>("[data-poster]")!.id;
  const local = (e: PointerEvent, el: Element, w: number, h: number, ox = 0, oy = 0) => { const b = el.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * w + ox, ((e.clientY - b.top) / b.height) * h + oy] as const; };

  /* --- solids: turn by hand, coast, click home ------------------------------ */
  type Solid = { rx: number; ry: number; vx: number; vy: number; hx: number; hy: number; held: boolean; body: HTMLElement; el: HTMLElement; snap: number; key: string; free: number };
  const solids: Solid[] = [];
  live.querySelectorAll<HTMLElement>("[data-solid]").forEach((el) => {
    const body = el.querySelector<HTMLElement>("[data-solid-body]")!, hx = Number(el.dataset.rx), hy = Number(el.dataset.ry);
    const st: Solid = { rx: hx, ry: hy, vx: 0, vy: 0, hx, hy, held: false, body, el, snap: Number(el.dataset.snap || 0), key: "", free: 0 };
    solids.push(st); let lx = 0, ly = 0, lt = 0;
    el.addEventListener("pointerdown", (e) => { if (e.button) return; st.held = true; el.setPointerCapture(e.pointerId); lx = e.clientX; ly = e.clientY; lt = performance.now(); st.vx = st.vy = 0; }, on);
    el.addEventListener("pointermove", (e) => {
      if (!st.held) return; const dx = e.clientX - lx, dy = e.clientY - ly, now = performance.now(), dt = Math.max(0.008, (now - lt) / 1000);
      st.ry += dx * 0.5; st.rx = clamp(st.rx - dy * 0.35, -80, 80); st.vy = lerp(st.vy, (dx * 0.5) / dt, 0.5); st.vx = lerp(st.vx, (-dy * 0.35) / dt, 0.5); lx = e.clientX; ly = e.clientY; lt = now;
    }, on);
    const end = () => { if (!st.held) return; st.held = false; st.free = 0; if (performance.now() - lt > 90) st.vx = st.vy = 0; o.sound.noise({ dur: 0.05, freq: 700, gain: 0.12 }); o.dirty(poster(el)); };
    el.addEventListener("pointerup", end, on); el.addEventListener("pointercancel", end, on);
    if (el.dataset.solid === "follow") {
      const lead = solids.find((x) => x.el.dataset.solid === "lead")!, hist: { t: number; rx: number; ry: number }[] = [];
      pieces.push({ poster: poster(el), update: (_dt, time) => {
        // The copy replays the target's motion one beat later, mirrored.
        hist.push({ t: time, rx: lead.rx, ry: lead.ry }); while (hist.length > 2 && hist[1].t < time - 0.42) hist.shift();
        if (!st.held) { st.rx = hist[0].rx; st.ry = -hist[0].ry; } else { lead.rx = st.rx; lead.ry = -st.ry; hist.length = 0; }
        paint(st);
      } });
      return;
    }
    pieces.push({ poster: poster(el), update: (dt, time) => {
      if (!st.held) {
        st.ry += st.vy * dt; st.rx += st.vx * dt; const f = Math.exp(-2.2 * dt); st.vy *= f; st.vx *= f; st.free += dt;
        st.rx = damp(st.rx, st.hx, 2.4, dt);
        if (st.snap && Math.abs(st.vy) < 70) { const g = Math.round((st.ry - st.hy) / st.snap) * st.snap + st.hy; st.ry = damp(st.ry, g, 7, dt); st.vy *= Math.exp(-8 * dt); }
        else if (!st.snap && !o.reduced && Math.abs(st.vy) < 14) st.ry = st.ry + Math.cos(time * 0.8) * dt * 3.2;
      }
      paint(st);
    } });
  });
  function paint(st: Solid) { const k = `rotateX(${st.rx.toFixed(1)}deg) rotateY(${wrap(st.ry).toFixed(1)}deg)`; if (k !== st.key) { st.key = k; st.body.style.transform = k; } }
  solids.forEach(paint);

  /* --- tradyon: bars rise under the hand ------------------------------------ */
  live.querySelectorAll<HTMLElement>("[data-bars]").forEach((el) => {
    const bars = [...el.querySelectorAll<HTMLElement>("[data-bar]")].map((b) => ({ b, h: 0, v: 0, base: Number(b.dataset.bar), up: 0 }));
    let mx = -1;
    el.addEventListener("pointermove", (e) => { mx = local(e, el, bars.length, 1)[0]; }, on);
    el.addEventListener("pointerleave", () => { mx = -1; }, on);
    pieces.push({ poster: poster(el), enter: () => { if (!o.reduced) bars.forEach((x) => { x.h = 0; x.v = 0; }); }, update: (dt, time) => bars.forEach((x, i) => {
      const lift = mx >= 0 ? Math.max(0, 1 - Math.abs(mx - i - 0.5) / 1.6) * 0.3 : 0, g = x.base + lift + (o.reduced ? 0 : Math.sin(time * 1.3 + i) * 0.02);
      const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let q = 0; q < n; q++) { x.v += ((g - x.h) * (130 - i * 9) - x.v * 10) * h; x.h += x.v * h; }
      if (o.reduced) x.h = g;
      x.b.style.transform = `translate3d(${(i - 3) * 118}%,0,0) scaleY(${Math.max(0.01, x.h).toFixed(3)})`;
    }) });
  });

  /* --- field ops: records cross from the old grid to the new one ------------ */
  live.querySelectorAll<SVGSVGElement>('[data-art="feed"]').forEach((svg) => {
    const old = [...svg.querySelectorAll<SVGElement>("[data-old]")], nw = [...svg.querySelectorAll<SVGElement>("[data-new]")], rows = [...svg.querySelectorAll<SVGElement>("[data-row]")];
    let my = -1, mx = 0; const heat = rows.map(() => 0);
    svg.addEventListener("pointermove", (e) => { [mx, my] = local(e, svg, 600, 600); }, on); svg.addEventListener("pointerleave", () => { my = -1; }, on);
    pieces.push({ poster: poster(svg), update: (dt, time) => {
      const auto = o.reduced ? -1 : Math.floor(time * 0.9) % 6;
      rows.forEach((r, i) => {
        const want = my >= 0 ? (Math.floor(my / 100) === i ? 1 : 0) : i === auto ? 0.75 : 0; heat[i] = damp(heat[i], want, 8, dt); const h = heat[i];
        r.setAttribute("transform", `translate(${(h * 9 * Math.sin(time * 9)).toFixed(1)} 0)`);
        for (let c = 0; c < 4; c++) {
          const k = i * 4 + c, near = my >= 0 ? clamp(1 - Math.abs(mx - (c * 62 + 28)) / 240) : 1, ph = Math.max(0, Math.sin(time * 5 - c * 0.9));
          old[k].setAttribute("transform", `translate(${(h * ph * 8).toFixed(1)} 0)`); old[k].style.transformOrigin = "center"; old[k].setAttribute("width", (48 - h * ph * 20 * near).toFixed(1));
          nw[k].setAttribute("r", (26 + h * Math.max(0, Math.sin(time * 5 - 3.4 - c * 0.9)) * 5 - (1 - h) * 0).toFixed(1));
        }
      });
    } });
  });

  /* --- EHR: pull the line, the circle opens --------------------------------- */
  live.querySelectorAll<SVGSVGElement>('[data-art="ring"]').forEach((svg) => {
    const ring = svg.querySelector<SVGElement>("[data-ring]")!, line = svg.querySelector<SVGElement>("[data-line]")!;
    let ang = -45, tAng = -45, gap = 0, tGap = 28, pull = 0, tPull = 0, vg = 0, held = false;
    const aim = (e: PointerEvent) => { const [x, y] = local(e, svg, 600, 600, -300, -300); const a = (Math.atan2(y, x) * 180) / Math.PI; tAng = tAng + wrap(a - tAng); return Math.hypot(x, y); };
    svg.addEventListener("pointerdown", (e) => { held = true; svg.setPointerCapture(e.pointerId); aim(e); o.sound.tone(180, { dur: 0.2, to: 340, type: "triangle" }); }, on);
    svg.addEventListener("pointermove", (e) => { const r = aim(e); if (held) { tPull = clamp(r / 2.2, 0, 150); tGap = clamp(28 + tPull * 0.9, 20, 170); } }, on);
    const end = () => { if (!held) return; held = false; tPull = 0; tGap = 28; o.dirty(poster(svg)); }; svg.addEventListener("pointerup", end, on); svg.addEventListener("pointercancel", end, on);
    svg.addEventListener("pointerleave", () => { tAng = tAng + wrap(-45 - tAng); }, on);
    pieces.push({ poster: poster(svg), enter: () => { gap = o.reduced ? 28 : 0; vg = 0; }, update: (dt) => {
      ang = damp(ang, tAng, 9, dt); pull = damp(pull, tPull, 12, dt);
      const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let q = 0; q < n; q++) { vg += ((tGap - gap) * 120 - vg * 9) * h; gap += vg * h; } if (o.reduced) gap = tGap;
      const g = clamp(gap, 0, 300); ring.setAttribute("stroke-dasharray", `${(360 - g).toFixed(1)} ${g.toFixed(1)}`); ring.setAttribute("transform", `rotate(${(ang + g / 2).toFixed(1)})`);
      line.setAttribute("transform", `rotate(${ang.toFixed(1)}) translate(${pull.toFixed(1)} 0)`);
    } });
  });

  /* --- checkout: an order, start to finish, inside two seconds --------------- */
  live.querySelectorAll<HTMLElement>('[data-art="arc"]').forEach((el) => {
    const arc = el.querySelector<SVGElement>("[data-arc]")!, hand = el.querySelector<SVGElement>("[data-hand]")!, label = el.querySelector<HTMLElement>("[data-arc-label]")!;
    let run = -1, a = 290, back = 0, tick = 0;
    const fire = () => { if (run >= 0) return; run = 0; tick = 0; label.textContent = "Ordering"; };
    el.addEventListener("click", fire, on); el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fire(); } }, on);
    pieces.push({ poster: poster(el), enter: () => { if (!o.reduced && run < 0) a = 0; }, update: (dt) => {
      if (run >= 0) {
        run += dt; a = Math.min(1, run / 1.9) * 342; const k = Math.floor(run * 10); if (k !== tick) { tick = k; o.sound.tone(900, { dur: 0.03, type: "square", gain: 0.06 }); }
        if (run > 1.9) { run = -1; back = 1.8; label.textContent = "Order placed"; o.sound.tone(660, { dur: 0.12, type: "triangle" }); o.sound.tone(990, { dur: 0.25, type: "triangle", delay: 0.09 }); }
      } else if (back > 0) { back -= dt; if (back <= 0) label.textContent = o.touch ? "Tap to order again" : "Press to order again"; } else a = o.reduced ? 290 : damp(a, 290, 4, dt);
      arc.setAttribute("stroke-dasharray", `${a.toFixed(1)} 360`); hand.setAttribute("transform", `rotate(${a.toFixed(1)})`);
    } });
  });

  /* --- ticketing: steer fifty lanes into one --------------------------------- */
  live.querySelectorAll<SVGSVGElement>('[data-art="fifty"]').forEach((svg) => {
    const lanes = [...svg.querySelectorAll<SVGPathElement>("[data-lane]")]; let x = 520, tx = 520, y = 330, ty = 330, vx = 0, bump = -99, mx = -99, key = "";
    const home = () => (innerWidth < 760 ? 760 : 500); x = tx = home();
    const p = svg.closest<HTMLElement>("[data-poster]")!;
    p.addEventListener("pointermove", (e) => { const [ax, ay] = local(e, svg, 1000, 600); if ((e.target as Element).closest("[data-graphic]")) { tx = clamp(ax, 60, innerWidth < 760 ? 940 : 560); ty = clamp(ay, 180, 460); mx = ax; } else mx = -99; }, on);
    let linger = 0; // a finger always leaves: keep the lanes where it steered them for a moment
    p.addEventListener("pointerleave", (e) => { linger = e.pointerType === "mouse" ? 0.01 : 2.4; mx = -99; }, on);
    p.addEventListener("pointerdown", () => { linger = 0; }, on);
    svg.addEventListener("pointerdown", () => { bump = 0; o.sound.noise({ dur: 0.3, freq: 300, to: 2400, gain: 0.2 }); }, on);
    pieces.push({ poster: poster(svg), update: (dt, time) => {
      if (linger > 0 && (linger -= dt) <= 0) { tx = home(); ty = 330; }
      const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let q = 0; q < n; q++) { vx += ((tx - x) * 60 - vx * 9) * h; x += vx * h; } y = damp(y, ty, 6, dt); if (bump > -50) bump = bump > 60 ? -99 : bump + dt * 60;
      const amb = o.reduced ? 0 : time, k = `${x.toFixed(1)}|${y.toFixed(1)}|${bump}|${mx.toFixed(0)}`; if (k === key && o.reduced) return; key = k;
      lanes.forEach((l, i) => {
        const X = 10 + i * 20, w = 5 + Math.max(0, 1 - Math.abs(X - mx) / 90) * 4 + (bump > -50 ? Math.max(0, 1 - Math.abs(Math.abs(i - 25) - bump) / 4) * 6 : 0), top = 150 + Math.sin(amb * 1.6 + i * 0.35) * 26, X2 = x + (i - 25) * 0.62;
        l.setAttribute("d", `M${X - w} 0H${X + w}V${top.toFixed(0)}C${X + w} ${(y + 60).toFixed(0)} ${(X2 + 0.7).toFixed(1)} ${(y - 40).toFixed(0)} ${(X2 + 0.7).toFixed(1)} 600H${(X2 - 0.7).toFixed(1)}C${(X2 - 0.7).toFixed(1)} ${(y - 40).toFixed(0)} ${X - w} ${(y + 60).toFixed(0)} ${X - w} ${top.toFixed(0)}Z`);
      });
    } });
  });

  /* --- skills: hover to set a word the size of the board --------------------- */
  let fitBig = () => {};
  const big = live.querySelector<HTMLElement>("[data-big] span");
  if (big) {
    const box = big.parentElement!, btns = [...live.querySelectorAll<HTMLElement>("[data-skill]")]; let now = "", sc = 1, v = 0, w = 100;
    const set = (t: string) => {
      if (t === now) return; now = t; big.textContent = t; big.style.fontSize = "100px"; big.style.fontStretch = "100%";
      const W = box.clientWidth, H = box.clientHeight, long = big.offsetWidth; const size = Math.min((W * 0.97 * 100) / long, H * 1.12);
      big.style.fontSize = `${size}px`; w = 62; v = 0; sc = 0.8; o.sound.tone(200 + t.length * 22, { dur: 0.05, type: "square", gain: 0.05 }); o.dirty("skills");
      btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.skill === t)));
    };
    fitBig = () => { const t = now || big.textContent!; now = ""; set(t); sc = 1; };
    btns.forEach((b) => { b.setAttribute("aria-pressed", "false"); const f = () => set(b.dataset.skill!); b.addEventListener("pointerenter", f, on); b.addEventListener("focus", f, on); b.addEventListener("click", f, on); });
    pieces.push({ poster: "skills", update: (dt) => {
      const n = Math.max(1, Math.ceil(dt / 0.016)), h = dt / n; for (let q = 0; q < n; q++) { v += ((1 - sc) * 240 - v * 14) * h; sc += v * h; } if (o.reduced) sc = 1; w = damp(w, 100, 10, dt);
      const tr = `scale(${sc.toFixed(3)},1)`; if (big.style.transform !== tr) big.style.transform = tr;
    } });
  }

  /* --- contact: every letter of the address is a three-sided slat ------------ */
  const mail = live.querySelector<HTMLElement>("[data-fit][href]");
  if (mail) {
    const cells = [...mail.querySelectorAll<HTMLElement>("[data-ltr]")].map((el) => ({ el, a: 0, v: 0, goal: 0, wait: 0, home: 0, key: "" }));
    const turn = (i: number, by: number, wait = 0) => { const c = cells[i]; if (!c) return; c.goal += by; c.wait = Math.max(c.wait, wait); c.home = 2.6 + wait; };
    let lastAt = -1;
    mail.addEventListener("pointermove", (e) => {
      const i = cells.findIndex((c) => c.el.contains(e.target as Node)); if (i < 0 || i === lastAt) return;
      const from = lastAt < 0 ? i : lastAt, dir = i >= from ? 1 : -1; // a fast hand turns every letter it passed
      for (let k = lastAt < 0 ? i : from + dir; dir > 0 ? k <= i : k >= i; k += dir) turn(k, 1);
      lastAt = i; o.sound.tone(240 + i * 28, { dur: 0.05, type: "square", gain: 0.05 });
    }, on);
    mail.addEventListener("pointerleave", () => { lastAt = -1; }, on);
    mail.addEventListener("focus", () => { if (mail.matches(":focus-visible")) cells.forEach((_, i) => turn(i, 1, i * 0.035)); }, on);
    pieces.push({ poster: "contact", enter: () => { if (!o.reduced) cells.forEach((c, i) => { c.goal = c.a = 0; turn(i, 3, 0.15 + i * 0.06); }); }, update: (dt) => cells.forEach((c) => {
      if (c.wait > 0) c.wait -= dt; else {
        if (c.home > 0 && (c.home -= dt) <= 0) c.goal = Math.ceil(c.goal / 3) * 3;
        if (o.reduced) { c.a = c.goal; } else { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let q = 0; q < n; q++) { c.v += ((c.goal - c.a) * 130 - c.v * 13) * h; c.a += c.v * h; } }
        if (Math.abs(c.goal - c.a) < 0.001 && Math.abs(c.v) < 0.01) { c.v = 0; c.a = c.goal = c.goal % 3; }
      }
      const k = `translateZ(calc(var(--ap) * -1)) rotateX(${(-120 * c.a).toFixed(1)}deg)`; if (k !== c.key) { c.key = k; c.el.style.transform = k; }
    }) });
  }

  let current = "";
  return {
    fit() { fitBig(); },
    enter(id: string) { if (id === current) return; current = id; for (const p of pieces) if (p.poster === id) p.enter?.(); },
    update(dt: number, time: number, _n: number, settled: boolean) { if (settled) for (const p of pieces) if (p.poster === current) p.update(dt, time); },
    dispose() { ac.abort(); },
  };
}
