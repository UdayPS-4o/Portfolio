"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  ABOUT,
  EDUCATION,
  HEADLINE_METRICS,
  PERSON,
  PROJECTS,
  ROLES,
  SKILLS,
  role,
} from "../_shared/content";
import { copyText, hasWebGL } from "../_shared/kit";
import { cardHeight, frameAt, modeOf, STOPS, stopIndex, type Rect, type StopId } from "./scene/plan";
import type { Hotel as Engine } from "./scene/engine";
import s from "./hotel.module.css";

const FLOORS: { title: string; ids: StopId[] }[] = [
  { title: "Ground floor", ids: ["facade", "lobby", "lift"] },
  { title: "Rooms: work", ids: ["delivo", "tradyon", "akin"] },
  { title: "Service corridor: projects", ids: ["fieldops", "ehr", "ecommerce", "ticketing", "copytrading"] },
  { title: "Reception", ids: ["keys", "desk"] },
];
const PLAY: Record<string, string> = {
  delivo: "Send every parcel",
  tradyon: "Connect all lines",
  akin: "Start the party",
};
const ZONE: Record<string, number> = { delivo: 3, tradyon: 4, akin: 5 };
const label = (id: StopId) => STOPS.find((q) => q.id === id)!.label;

export default function Hotel() {
  const root = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    frame = useRef<HTMLDivElement>(null),
    hint = useRef<HTMLDivElement>(null),
    needle = useRef<SVGGElement>(null),
    fade = useRef<HTMLDivElement>(null),
    dlg = useRef<HTMLDialogElement>(null);
  const eng = useRef<Engine | null>(null),
    cur = useRef(0),
    want = useRef({ i: 0, t: 0 });
  const [flip, setFlip] = useState(false),
    [flat, setFlat] = useState(false);
  const [at, setAt] = useState(0),
    [ready, setReady] = useState(false),
    [sound, setSound] = useState(false),
    [copied, setCopied] = useState(""),
    [key, setKey] = useState(-1),
    [row, setRow] = useState(0),
    [guest, setGuest] = useState(""),
    [note, setNote] = useState("");

  const go = useCallback((id: StopId) => {
    dlg.current?.close();
    const st = STOPS.find((q) => q.id === id)!;
    const max = document.documentElement.scrollHeight - innerHeight;
    const far = Math.abs(STOPS.indexOf(st) - cur.current) > 2,
      calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (far || calm) {
      fade.current?.animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }],
        { duration: 900 },
      );
      setTimeout(() => scrollTo({ top: st.rest * max }), 320);
    } else scrollTo({ top: st.rest * max, behavior: "smooth" });
  }, []);
  /* After a jump from inside a card, focus follows to the heading of the stop. A hidden heading cannot take it, so keep trying until the card is up. */
  const land = useCallback((id: StopId, n = 0) => {
    const h = root.current?.querySelector<HTMLElement>(`[data-panel="${id}"] :is(h1, h2)`);
    if (!h) return;
    h.tabIndex = -1;
    h.focus({ preventScroll: true });
    if (document.activeElement !== h && n < 30) setTimeout(() => land(id, n + 1), 100);
  }, []);
  /* Upright phones and tablets: the picture gets whatever the card below leaves free. */
  const measure = useCallback(() => {
    const el = root.current,
      st = canvas.current?.parentElement;
    if (!el || !st || modeOf(st.clientWidth, st.clientHeight) !== "stack") return;
    for (const q of STOPS) {
      const n = el.querySelector<HTMLElement>(`[data-panel="${q.id}"]`);
      if (n && !n.dataset.flip) cardHeight[q.id] = n.offsetHeight;
    }
  }, []);
  useEffect(() => {
    measure();
    if (flat) dispatchEvent(new Event("scroll"));
  }, [flip, flat, measure]);
  const say = useCallback((t: string) => {
    setNote(t);
    setTimeout(() => setNote((n) => (n === t ? "" : n)), 4200);
  }, []);

  useEffect(() => {
    let dead = false;
    const el = root.current!;
    el.dataset.live = "";
    const panels = STOPS.map((q) => el.querySelector<HTMLElement>(`[data-panel="${q.id}"]`)!);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const last: number[] = [];
    let blind = false; // no 3D to watch on the way, so the nearest stop's card always stays up
    const paint = (p: number) => {
      const here = blind ? stopIndex(p) : -1;
      STOPS.forEach((q, i) => {
        const pad = 0.0105,
          v0 = Math.max(
            0,
            Math.min(
              1,
              Math.min(i ? (p - q.a + pad) / pad : 1, i < STOPS.length - 1 ? (q.b + pad - p) / pad : 1),
            ),
          );
        const v = blind ? +(i === here) : v0,
          n = panels[i];
        const side = p < q.a ? 1 : p > q.b ? -1 : 0,
          seen = v * 2 + side * 8;
        if (last[i] === seen) return;
        last[i] = seen;
        n.style.opacity = String(Math.min(1, v * 3));
        n.style.setProperty("--out", calm ? "0" : String((1 - v) ** 1.6));
        n.style.visibility = v > 0.02 ? "visible" : "hidden";
        n.style.setProperty("--off", calm ? "0" : String((1 - v) * side));
      });
      const i = stopIndex(p);
      if (i !== cur.current) {
        if (calm) fade.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450 });
        cur.current = i;
        setAt(i);
        setFlip(false);
      }
      needle.current?.setAttribute("transform", `rotate(${-80 + p * 160} 60 50)`);
    };
    const onFrame = (p: number, r: Rect) => {
      const f = frame.current!;
      f.style.width = `${r.w}px`;
      f.style.height = `${r.h}px`;
      f.style.transform = `translate(${r.x}px,${r.y}px)`;
      paint(p);
    };
    const g =
      new URLSearchParams(location.search)
        .get("guest")
        ?.replace(/[^\p{L}\p{N} .'-]/gu, "")
        .slice(0, 24) ?? "";
    const plain = () => {
      const r: Rect = { x: 0, y: 0, w: 0, h: 0 },
        st = canvas.current!.parentElement!,
        f = () => {
          const m = document.documentElement.scrollHeight - innerHeight,
            p = m > 0 ? Math.min(1, Math.max(0, scrollY / m)) : 0;
          frameAt(p, st.clientWidth, st.clientHeight, r);
          onFrame(p, r);
        };
      f();
      addEventListener("scroll", f, { passive: true });
      addEventListener("resize", f);
      return () => {
        removeEventListener("scroll", f);
        removeEventListener("resize", f);
      };
    };
    measure();
    addEventListener("resize", measure);
    void document.fonts.ready.then(() => {
      if (!dead) {
        measure();
        dispatchEvent(new Event("scroll"));
      }
    });
    let off = plain();
    (async () => {
      if (!hasWebGL()) {
        blind = true;
        setFlat(true);
        dispatchEvent(new Event("scroll"));
        return;
      }
      const cs = getComputedStyle(el),
        lime = cs.getPropertyValue("--v5-lime").trim(),
        jos = cs.getPropertyValue("--v5-jos").trim();
      await Promise.all([
        document.fonts.load(`40px ${lime.split(",")[0]}`),
        document.fonts.load(`40px ${jos.split(",")[0]}`),
      ]).catch(() => {});
      const { createHotel } = await import("./scene/engine");
      if (dead) return;
      measure();
      eng.current = createHotel(canvas.current!, {
        lime,
        jos,
        guest: g,
        onFrame,
        onHint: (t, x, y) => {
          const h = hint.current!;
          h.textContent = t;
          h.style.opacity = t ? "1" : "0";
          h.style.transform = `translate(${x}px,${y}px) translate(-50%,${t === "Turn the knob" ? "-116px" : "-190%"})`;
        },
        onEvent: (t, v) => {
          if (t === "key") setKey(v as number);
          if (t === "row" && (v as number) >= 0) setRow(v as number);
          if (t === "bell") say("You rang. My email is on the card.");
          if (t === "lift") {
            const i = stopIndex(eng.current?.p ?? 0);
            go(STOPS[Math.min(5, Math.max(3, i + 1))].id);
          }
          if (t === "egg") {
            eng.current?.night();
            go("lobby");
            setTimeout(() => say("Haven’t you been here before?"), 900);
          }
        },
      });
      await eng.current.ready;
      if (dead) return;
      off();
      off = () => {};
      setReady(true);
    })().catch((e) => {
      console.warn("3D scene unavailable", e);
      blind = true;
      setFlat(true);
      dispatchEvent(new Event("scroll"));
    });
    const cv = canvas.current!,
      lost = () => {
        blind = true;
      },
      found = () => {
        blind = false;
      };
    cv.addEventListener("webglcontextlost", lost);
    cv.addEventListener("webglcontextrestored", found);
    const keys = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || dlg.current?.open || e.metaKey || e.ctrlKey || e.altKey)
        return;
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (e.key === "Escape") {
        const b = panels[cur.current].querySelector<HTMLElement>('[data-turn="front"]');
        if (panels[cur.current].dataset.flip && b) b.click();
        return;
      }
      if (d) {
        e.preventDefault();
        const inside = !!document.activeElement?.closest("[data-panel]");
        const now = performance.now(),
          from = now - want.current.t < 1500 ? want.current.i : cur.current,
          i = Math.max(0, Math.min(STOPS.length - 1, from + d));
        want.current = { i, t: now };
        go(STOPS[i].id);
        if (inside) land(STOPS[i].id);
      }
    };
    addEventListener("keydown", keys);
    return () => {
      dead = true;
      off();
      removeEventListener("resize", measure);
      cv.removeEventListener("webglcontextlost", lost);
      cv.removeEventListener("webglcontextrestored", found);
      removeEventListener("keydown", keys);
      eng.current?.dispose();
      eng.current = null;
    };
  }, [go, say, land, measure]);

  const copy = async (t: string, k: string) => {
    if (await copyText(t)) {
      setCopied(k);
      eng.current?.snd.tone(1200, { dur: 0.1 });
      setTimeout(() => setCopied(""), 1800);
    }
  };
  const invite = () => {
    const u = new URL(location.href);
    u.search = guest.trim() ? `?guest=${encodeURIComponent(guest.trim())}` : "";
    u.hash = "";
    void copy(u.toString(), "invite");
  };
  let ki = -1;
  /* On phones the two cards of a stop are the two sides of one card. */
  const turn = (e: MouseEvent<HTMLButtonElement>) => {
    const p = e.currentTarget.closest("section"),
      to = e.currentTarget.dataset.turn === "back";
    setFlip(to);
    eng.current?.snd.noise({ freq: 1600, dur: 0.12, gain: 0.12 });
    setTimeout(() => {
      const first = p?.children[to ? 1 : 0]?.firstElementChild as HTMLElement | null | undefined;
      if (first) {
        first.tabIndex = -1;
        first.focus({ preventScroll: true });
      }
    }, 60);
  };
  const over = (text: string) => (
    <button className={s.turn} data-turn="back" aria-expanded={flip} onClick={turn}>
      {text}
    </button>
  );
  const back = (
    <button className={s.turn} data-turn="front" onClick={turn}>
      Turn back
    </button>
  );

  const Panel = ({
    id,
    kind,
    door,
    children,
  }: {
    id: StopId;
    kind: string;
    door?: boolean;
    children: ReactNode;
  }) => (
    <section
      data-panel={id}
      data-flip={flip || undefined}
      aria-label={label(id)}
      data-door={door || undefined}
      className={`${s.panel} ${s[kind]}`}
    >
      {children}
    </section>
  );

  return (
    <main
      ref={root}
      data-variant="5"
      className={s.root}
      data-flat={flat || undefined}
      style={
        {
          "--matte": STOPS[at].matte,
          ...(STOPS[at].matte === "#d9a441" ? { "--line": "#6e1423" } : {}),
        } as CSSProperties
      }
    >
      <noscript>
        <style>{`[data-variant="5"] [data-panel]{position:relative!important;opacity:1!important;visibility:visible!important;inset:auto!important;transform:none!important;max-height:none!important;width:auto!important}[data-variant="5"] [data-panel]>*{position:static!important;transform:none!important;visibility:visible!important;max-height:none!important}[data-variant="5"],[data-variant="5"]>div{height:auto!important;position:static!important;overflow:visible!important}[data-variant="5"] [aria-hidden],[data-variant="5"] [data-turn],[data-variant="5"] [data-dup]{display:none!important}[data-variant="5"] header{position:static!important}`}</style>
      </noscript>
      <div className={s.stage} data-dark={["#6e1423", "#4a2d59"].includes(STOPS[at].matte) || undefined}>
        <canvas ref={canvas} aria-hidden="true" className={s.canvas} data-on={ready || undefined} />
        <div className={s.matteHole} ref={frame} data-open={ready || undefined} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
          <b />
          <b />
        </div>
        <div ref={fade} className={s.fade} aria-hidden="true" />

        <header className={s.bar}>
          <a className={s.tab} href={PERSON.emailHref}>
            Email Uday
          </a>
          <button
            className={s.dial}
            onClick={() => dlg.current?.showModal()}
            aria-label={`Floor directory. You are at: ${STOPS[at].label}`}
          >
            <svg viewBox="0 0 120 56" aria-hidden="true">
              <path d="M6 52a54 50 0 0 1 108 0z" fill="#fff4dc" stroke="#c98f35" strokeWidth="4" />
              {STOPS.map((q, i) => {
                const a = ((-80 + q.rest * 160 - 90) * Math.PI) / 180;
                return (
                  <circle
                    key={q.id}
                    cx={(60 + Math.cos(a) * 41).toFixed(1)}
                    cy={(50 + Math.sin(a) * 39).toFixed(1)}
                    r={i === at ? 4 : 2.2}
                    fill={i === at ? "#a3283a" : "#6e1423"}
                  />
                );
              })}
              <g ref={needle} transform="rotate(-80 60 50)">
                <path d="M58.6 50 60 16l1.4 34z" fill="#a3283a" stroke="#a3283a" />
              </g>
              <circle cx="60" cy="50" r="5" fill="#c98f35" />
            </svg>
            <span>Directory</span>
          </button>
          <button
            className={s.tab}
            style={{ visibility: ready ? undefined : "hidden" }}
            aria-pressed={sound}
            onClick={() => {
              const v = !sound;
              setSound(v);
              eng.current?.snd.setOn(v);
              if (v) eng.current?.snd.tone(1568, { dur: 0.6 });
            }}
          >
            {sound ? "Sound on" : "Sound off"}
          </button>
        </header>

        {Panel({
          id: "facade",
          kind: "title",
          children: (
            <>
              <h1>{PERSON.name}</h1>
              <p className={s.lead}>{PERSON.headline}</p>
              <button
                className={s.cue}
                onClick={() => {
                  go("lobby");
                  land("lobby");
                }}
              >
                Scroll to walk in
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3v17M5 13l7 7 7-7" />
                </svg>
              </button>
            </>
          ),
        })}

        {Panel({
          id: "lobby",
          kind: "book",
          children: (
            <>
              <div className={s.page}>
                <h2>Guest book</h2>
                <p className={s.big}>{PERSON.summary}</p>
                <p>{PERSON.availability}</p>
                <ul className={s.nums}>
                  {HEADLINE_METRICS.slice(0, 2).map((m) => (
                    <li key={m.label}>
                      <b>{m.value}</b> {m.label}
                    </li>
                  ))}
                </ul>
                <p className={`${s.small} ${s.atWide}`}>
                  <b>{EDUCATION.degree}</b>
                  <br />
                  {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
                </p>
                {over("Turn the page")}
              </div>
              <div className={s.page}>
                {ABOUT.map((t) => (
                  <p key={t}>{t}</p>
                ))}
                <p data-dup="" className={`${s.small} ${s.atOne}`}>
                  <b>{EDUCATION.degree}</b>
                  <br />
                  {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
                </p>
                {back}
              </div>
            </>
          ),
        })}

        {Panel({
          id: "lift",
          kind: "sides",
          children: (
            <>
              <div className={s.plain}>
                <h2>Three rooms, three jobs</h2>
                <p>
                  {flat
                    ? "Each floor is a year. Pick one."
                    : "Each floor is a year. Tap a lever in the lift, or pick a floor."}
                </p>
              </div>
              <div className={s.plain}>
                <ol className={s.floors}>
                  {[...ROLES].reverse().map((r) => (
                    <li key={r.id}>
                      <button
                        onClick={() => {
                          eng.current?.snd.tone(980, { dur: 0.5 });
                          go(r.id);
                          land(r.id);
                        }}
                      >
                        <b>{r.endISO ? r.startISO.slice(0, 4) : "Now"}</b>
                        <span>{r.company}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            </>
          ),
        })}

        {[role("delivo"), role("tradyon"), role("akin")].map((r) => (
          <div key={r.id} className={s.contents}>
            {Panel({
              id: r.id,
              kind: "sides",
              children: (
                <>
                  <article className={s.card}>
                    <h2>{r.company}</h2>
                    <p className={s.sub}>{r.title}</p>
                    <p className={s.when}>
                      <span>
                        {r.start} – {r.end}
                      </span>
                      <i> · </i>
                      <span>
                        {r.place} · {r.mode}
                      </span>
                    </p>
                    <p>{r.line}</p>
                    <ul className={s.metrics}>
                      {r.metrics.map((m) => (
                        <li key={m.label}>
                          <b>{m.value}</b>
                          <span>{m.label}</span>
                        </li>
                      ))}
                    </ul>
                    <div className={s.acts}>
                      <button className={s.play} onClick={() => eng.current?.act(ZONE[r.id], "play")}>
                        {PLAY[r.id]}
                      </button>
                      {over("What I did")}
                    </div>
                  </article>
                  <article className={s.card}>
                    <h3>What I did</h3>
                    <ul className={s.points}>
                      {r.points.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <p className={s.stack}>{r.stack.join(" · ")}</p>
                    {back}
                  </article>
                </>
              ),
            })}
          </div>
        ))}

        {PROJECTS.map((q, i) => (
          <div key={q.id} className={s.contents}>
            {Panel({
              id: q.id,
              kind: "sides",
              door: true,
              children: (
                <>
                  <article className={s.card}>
                    <h2 className={s.h2s}>{q.title}</h2>
                    <p className={s.sub}>
                      {q.client}
                      {q.year ? `, ${q.year}` : ""}
                    </p>
                    <p className={s.tag}>{q.tagline}</p>
                    <ul className={s.metrics}>
                      <li>
                        <b data-zero={q.metric.value === "0" || undefined}>{q.metric.value}</b>
                        <span>{q.metric.label}</span>
                      </li>
                    </ul>
                    <div className={s.acts}>
                      <button className={s.play} onClick={() => eng.current?.act(6, "door", i)}>
                        Open or shut the door
                      </button>
                      {over("How it works")}
                    </div>
                  </article>
                  <article className={s.card}>
                    <h3>{q.role}</h3>
                    <p className={s.sum}>{q.summary}</p>
                    <ul className={s.points}>
                      {q.points.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                    <p className={s.stack}>{q.stack.join(" · ")}</p>
                    {back}
                  </article>
                </>
              ),
            })}
          </div>
        ))}

        {Panel({
          id: "keys",
          kind: "ledger",
          children: (
            <>
              <h2>Every key on the wall</h2>
              <p className={s.wide}>Drag the wall, or tap a skill to find its key.</p>
              <div className={s.tags} role="group" aria-label="Bring a row of keys forward">
                {SKILLS.map((g, i) => (
                  <button
                    key={g.id}
                    aria-pressed={row === i}
                    onClick={() => {
                      setRow(i);
                      eng.current?.act(7, "row", i);
                    }}
                  >
                    {g.title}
                  </button>
                ))}
              </div>
              <div className={s.cols}>
                {SKILLS.map((g, gi) => (
                  <div key={g.id} data-on={row === gi || undefined}>
                    <h3>{g.title}</h3>
                    <ul>
                      {g.items.map((n) => {
                        ki++;
                        const id = ki;
                        return (
                          <li key={n}>
                            <button
                              disabled={flat}
                              data-hot={key === id || undefined}
                              onPointerEnter={() => eng.current?.act(7, "key", id)}
                              onClick={() => eng.current?.act(7, "key", id)}
                            >
                              {n}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </>
          ),
        })}

        {Panel({
          id: "desk",
          kind: "desk",
          children: (
            <div className={s.letter}>
              <h2>Ring for Uday</h2>
              <p className={s.mail}>
                <a href={PERSON.emailHref}>{PERSON.email}</a>
                <button onClick={() => copy(PERSON.email, "mail")}>
                  {copied === "mail" ? "Copied" : "Copy email"}
                </button>
              </p>
              <p className={s.avail}>
                {PERSON.availability} {PERSON.location}.
              </p>
              <ul className={s.links}>
                <li>
                  <a href={PERSON.phoneHref}>{PERSON.phone}</a>
                </li>
                <li>
                  <a href={PERSON.github} target="_blank" rel="noreferrer">
                    GitHub
                  </a>
                </li>
                <li>
                  <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
                    LinkedIn
                  </a>
                </li>
                <li>
                  <a href={PERSON.resume} target="_blank" rel="noreferrer">
                    Resume (PDF)
                  </a>
                </li>
                <li className={s.gl}>
                  <button onClick={() => eng.current?.act(7, "ring")}>Ring the bell</button>
                </li>
              </ul>
              <div className={s.invite}>
                <label htmlFor="v5-guest">Invite a friend, with their name over the door</label>
                <span>
                  <input
                    id="v5-guest"
                    value={guest}
                    maxLength={24}
                    placeholder="Friend’s name"
                    onChange={(e) => setGuest(e.target.value)}
                  />
                  <button onClick={invite}>{copied === "invite" ? "Copied" : "Copy invitation"}</button>
                </span>
              </div>
            </div>
          ),
        })}

        <div ref={hint} className={s.hint} aria-hidden="true" />
        <p className={s.note} role="status" data-on={note ? "" : undefined}>
          {note}
        </p>
      </div>

      <dialog
        ref={dlg}
        className={s.directory}
        aria-label="Floor directory"
        onClick={(e) => {
          if (e.target === dlg.current) dlg.current.close();
        }}
      >
        <div>
          <h2>Directory</h2>
          <nav>
            {FLOORS.map((f) => (
              <div key={f.title}>
                <h3>{f.title}</h3>
                <ul>
                  {f.ids.map((id) => (
                    <li key={id}>
                      <button
                        aria-current={STOPS[at].id === id ? "location" : undefined}
                        onClick={() => go(id)}
                      >
                        {label(id)}
                      </button>
                    </li>
                  ))}
                  {f.title === "Reception" && (
                    <li>
                      <button
                        className={s.blank}
                        aria-label="A door with no number"
                        onClick={() => {
                          eng.current?.night();
                          go("lobby");
                          setTimeout(() => say("Haven’t you been here before?"), 900);
                        }}
                      >
                        &nbsp;
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </nav>
          <button className={s.close} onClick={() => dlg.current?.close()}>
            Close directory
          </button>
        </div>
      </dialog>
    </main>
  );
}
