"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from "react";
import gsap from "gsap";
import SectionHeading from "@/components/mythic/SectionHeading";

/* real contact data (mirrors src/components/mythic/Contact.tsx) */
const EMAIL = "work@udayps.com";
const GITHUB = "https://github.com/UdayPS-4o";
const LINKEDIN = "https://www.linkedin.com/in/uday-ps/";
const RESUME = "/Resume__Uday_PS.pdf";
const PHONE = "tel:+918819923334";

const DIRECT = [
  { label: "EMAIL", value: EMAIL, href: `mailto:${EMAIL}`, external: false },
  { label: "GITHUB", value: "github.com/UdayPS-4o", href: GITHUB, external: true },
  { label: "LINKEDIN", value: "linkedin.com/in/uday-ps", href: LINKEDIN, external: true },
  { label: "RÉSUMÉ", value: "Resume__Uday_PS.pdf", href: RESUME, external: true },
  { label: "CALL", value: "+91 88199 23334", href: PHONE, external: false },
];

const COMMANDS = ["help", "email", "github", "linkedin", "resume", "call", "copy", "whoami", "clear"] as const;
type Cmd = (typeof COMMANDS)[number];
const CHIPS: Cmd[] = ["email", "github", "linkedin", "resume", "copy", "help"];

type Kind = "dim" | "sys" | "cmd" | "ok" | "err" | "out" | "link" | "signal" | "bar";
interface Line {
  id: number;
  kind: Kind;
  text: string;
  href?: string;
  external?: boolean;
}

const WAVE = "▁▂▃▄▅▆▇█";

function istNow(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}

export default function ContactB() {
  const rootRef = useRef<HTMLElement>(null);
  const winRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [lines, setLines] = useState<Line[]>([]);
  const [phase, setPhase] = useState<"idle" | "booting" | "ready">("idle");
  const [busy, setBusy] = useState(false);
  const [linked, setLinked] = useState(false);
  const [input, setInput] = useState("");
  const [announce, setAnnounce] = useState("");

  const idRef = useRef(0);
  const timers = useRef<Set<number>>(new Set());
  const alive = useRef(false);
  const reducedRef = useRef(false);
  const busyRef = useRef(false);
  const history = useRef<string[]>([]);
  const histIdx = useRef(-1);

  /* ---------- primitives (only touch refs + stable setters) ---------- */
  const wait = (ms: number) =>
    new Promise<void>((resolve) => {
      if (reducedRef.current || ms <= 0) {
        resolve();
        return;
      }
      const t = window.setTimeout(() => {
        timers.current.delete(t);
        resolve();
      }, ms);
      timers.current.add(t);
    });

  const push = (l: Omit<Line, "id">) => {
    const id = ++idRef.current;
    setLines((p) => [...p, { ...l, id }]);
    return id;
  };

  const patch = (id: number, text: string) =>
    setLines((p) => p.map((l) => (l.id === id ? { ...l, text } : l)));

  const typeLine = async (kind: Kind, full: string, speed = 16) => {
    if (reducedRef.current) {
      push({ kind, text: full });
      return;
    }
    const id = push({ kind, text: "" });
    for (let i = 1; i <= full.length; i++) {
      await wait(speed + Math.random() * speed * 0.8);
      if (!alive.current) return;
      patch(id, full.slice(0, i));
    }
  };

  const bar = async (label: string, dur = 720) => {
    const W = 22;
    const render = (p: number) => {
      const n = Math.round(p * W);
      return `${label.padEnd(20, " ")}[${"█".repeat(n)}${"░".repeat(W - n)}] ${String(Math.round(p * 100)).padStart(3, " ")}%`;
    };
    if (reducedRef.current) {
      push({ kind: "bar", text: render(1) });
      return;
    }
    const id = push({ kind: "bar", text: render(0) });
    const steps = 18;
    for (let i = 1; i <= steps; i++) {
      await wait((dur / steps) * (0.4 + Math.random() * 1.2));
      if (!alive.current) return;
      const t = i / steps;
      patch(id, render(1 - Math.pow(1 - t, 2.2)));
    }
  };

  const signal = async (dur = 1700) => {
    const W = 34;
    const frame = (phaseT: number, lock: number) =>
      Array.from({ length: W }, (_, i) => {
        const clean = Math.sin(i * 0.5 + phaseT) * 0.5 + 0.5;
        const noise = Math.random();
        const v = clean * lock + noise * (1 - lock);
        return WAVE[Math.min(WAVE.length - 1, Math.max(0, Math.floor(v * WAVE.length)))];
      }).join("");
    if (reducedRef.current) {
      push({ kind: "signal", text: `carrier  ${frame(0, 1)}  lock` });
      return;
    }
    const id = push({ kind: "signal", text: `carrier  ${frame(0, 0)}  ....` });
    const frames = Math.round(dur / 70);
    for (let f = 1; f <= frames; f++) {
      await wait(70);
      if (!alive.current) return;
      const lock = Math.min(1, f / (frames * 0.8));
      const dbm = Math.round(-92 + lock * 50);
      patch(id, `carrier  ${frame(f * 0.42, lock)}  ${lock >= 1 ? "lock" : `${dbm}dBm`}`);
    }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      return true;
    } catch {
      const ta = document.createElement("textarea");
      ta.value = EMAIL;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      ta.remove();
      return ok;
    }
  };

  /* ---------- handshake ---------- */
  const handshake = async () => {
    busyRef.current = true;
    setBusy(true);
    setPhase("booting");

    await typeLine("dim", "udayps-net :: secure channel bootstrap", 12);
    if (!alive.current) return;
    const rid = push({ kind: "sys", text: "> resolving udayps.com" });
    for (let i = 0; i < 6; i++) {
      await wait(90);
      if (!alive.current) return;
      patch(rid, `> resolving udayps.com${".".repeat(i + 1)}`);
    }
    patch(rid, "> resolving udayps.com...... ok");
    await bar("syn -> syn/ack", 620);
    if (!alive.current) return;
    await bar("exchanging keys", 900);
    if (!alive.current) return;
    await bar("verifying operator", 700);
    if (!alive.current) return;
    await signal();
    if (!alive.current) return;
    push({ kind: "ok", text: `[ ok ] connection established · IST ${istNow()}` });
    await wait(160);
    if (!alive.current) return;
    await typeLine("out", "status: open for select operations. response time: fast.", 11);
    if (!alive.current) return;
    push({ kind: "dim", text: "type `help` or tap a command. tab completes · ↑/↓ recalls history." });

    setLinked(true);
    setPhase("ready");
    busyRef.current = false;
    setBusy(false);
    setAnnounce("Connection established. Terminal ready for commands.");
  };

  /* ---------- commands ---------- */
  const run = async (raw: string, typed: boolean) => {
    if (busyRef.current) return;
    const cmd = raw.trim().toLowerCase();
    busyRef.current = true;
    setBusy(true);

    if (typed) push({ kind: "cmd", text: raw.trim() });
    else await typeLine("cmd", cmd, 34);
    if (!alive.current) return;

    if (cmd) {
      if (history.current[history.current.length - 1] !== cmd) history.current.push(cmd);
    }
    histIdx.current = -1;
    await wait(110);
    if (!alive.current) return;

    switch (cmd) {
      case "":
        break;
      case "help":
        push({ kind: "out", text: "available commands:" });
        push({ kind: "dim", text: "  email     open a mail to work@udayps.com" });
        push({ kind: "dim", text: "  github    source, experiments, the lot" });
        push({ kind: "dim", text: "  linkedin  the professional dossier" });
        push({ kind: "dim", text: "  resume    download the résumé (pdf)" });
        push({ kind: "dim", text: "  call      dial in directly" });
        push({ kind: "dim", text: "  copy      copy the email address" });
        push({ kind: "dim", text: "  whoami    inspect your session" });
        push({ kind: "dim", text: "  clear     wipe the screen" });
        setAnnounce("Listed available commands.");
        break;
      case "email":
        push({ kind: "out", text: `routing to primary channel -> ${EMAIL}` });
        push({ kind: "link", text: `mailto:${EMAIL}  ↗`, href: `mailto:${EMAIL}` });
        setAnnounce(`Email link ready: ${EMAIL}`);
        break;
      case "github":
        push({ kind: "out", text: "fetching remote: origin" });
        push({ kind: "link", text: `${GITHUB}  ↗`, href: GITHUB, external: true });
        setAnnounce("GitHub link ready.");
        break;
      case "linkedin":
        push({ kind: "out", text: "opening dossier" });
        push({ kind: "link", text: `${LINKEDIN}  ↗`, href: LINKEDIN, external: true });
        setAnnounce("LinkedIn link ready.");
        break;
      case "resume":
        await bar("decrypting resume.pdf", 520);
        if (!alive.current) return;
        push({ kind: "link", text: `${RESUME}  ↗`, href: RESUME, external: true });
        setAnnounce("Résumé link ready.");
        break;
      case "call":
        push({ kind: "out", text: "patching voice line" });
        push({ kind: "link", text: "+91 88199 23334  ↗", href: PHONE });
        setAnnounce("Phone link ready.");
        break;
      case "copy": {
        const ok = await copyEmail();
        if (!alive.current) return;
        if (ok) {
          push({ kind: "ok", text: `[ ok ] ${EMAIL} copied to clipboard` });
          setAnnounce("Email copied to clipboard.");
        } else {
          push({ kind: "err", text: `[ !! ] clipboard blocked. address: ${EMAIL}` });
          setAnnounce(`Clipboard unavailable. Email is ${EMAIL}`);
        }
        break;
      }
      case "whoami":
        push({ kind: "out", text: `visitor · guest session · encrypted · IST ${istNow()}` });
        break;
      case "clear":
        setLines([]);
        setAnnounce("Screen cleared.");
        break;
      default: {
        const guess = COMMANDS.find((c) => c.startsWith(cmd.slice(0, 2)));
        push({
          kind: "err",
          text: `command not found: ${cmd}${guess ? ` · did you mean \`${guess}\`?` : " · try `help`"}`,
        });
        setAnnounce(`Command not found: ${cmd}`);
      }
    }

    busyRef.current = false;
    setBusy(false);
  };

  /* ---------- boot when in view ---------- */
  useEffect(() => {
    alive.current = true;
    busyRef.current = false;
    reducedRef.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const win = winRef.current;
    if (!win) return;
    let started = false;
    let tl: gsap.core.Timeline | null = null;

    if (!reducedRef.current) {
      gsap.set(win, { clipPath: "inset(49% 0% 49% 0%)", opacity: 0.35 });
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (started || !entries.some((e) => e.isIntersecting)) return;
        started = true;
        io.disconnect();
        if (reducedRef.current) {
          void handshake();
          return;
        }
        tl = gsap
          .timeline()
          .to(win, { opacity: 1, duration: 0.18, ease: "power1.out" })
          .to(win, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.75, ease: "expo.inOut" })
          .call(() => {
            void handshake();
          });
      },
      { threshold: 0.35 },
    );
    io.observe(win);

    const pending = timers.current;
    return () => {
      alive.current = false;
      io.disconnect();
      tl?.kill();
      gsap.set(win, { clearProps: "clipPath,opacity" });
      pending.forEach((t) => window.clearTimeout(t));
      pending.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* keep the newest output in view (scrolls the terminal, never the page) */
  useEffect(() => {
    const b = bodyRef.current;
    if (b) b.scrollTop = b.scrollHeight;
  }, [lines]);

  /* ---------- input handling ---------- */
  const typedLower = input.trimStart().toLowerCase();
  const matches = typedLower ? COMMANDS.filter((c) => c.startsWith(typedLower)) : [];
  const completion = matches.find((c) => c !== typedLower);
  const ghost = completion && matches.length >= 1 ? completion.slice(typedLower.length) : "";
  const ready = phase === "ready";

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ready || busy) return;
    const v = input;
    setInput("");
    void run(v, true);
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab" && completion && !e.shiftKey) {
      e.preventDefault();
      setInput(completion);
      return;
    }
    if (e.key === "ArrowRight" && ghost && e.currentTarget.selectionStart === input.length) {
      e.preventDefault();
      setInput(completion ?? input);
      return;
    }
    const h = history.current;
    if (e.key === "ArrowUp" && h.length) {
      e.preventDefault();
      histIdx.current = histIdx.current < 0 ? h.length - 1 : Math.max(0, histIdx.current - 1);
      setInput(h[histIdx.current] ?? "");
      return;
    }
    if (e.key === "ArrowDown" && h.length) {
      e.preventDefault();
      if (histIdx.current < 0) return;
      histIdx.current += 1;
      if (histIdx.current >= h.length) {
        histIdx.current = -1;
        setInput("");
      } else {
        setInput(h[histIdx.current] ?? "");
      }
    }
  };

  /* user-initiated focus only: click empty terminal area */
  const onBodyClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!ready) return;
    if ((e.target as HTMLElement).closest("a,button")) return;
    const sel = window.getSelection();
    if (sel && sel.toString().length > 0) return;
    inputRef.current?.focus({ preventScroll: true });
  };

  const runChip = (c: Cmd) => {
    if (!ready || busy) return;
    setInput("");
    void run(c, false);
  };

  return (
    <section
      ref={rootRef}
      aria-labelledby="lab-contact-b-title"
      className="lab-contact-b pad-x relative overflow-hidden py-[clamp(3rem,10vh,8rem)]"
    >
      <div aria-hidden className="lab-contact-b-grid pointer-events-none absolute inset-0" />

      <div className="relative z-[1] mx-auto max-w-[1180px]">
        <SectionHeading index="06" title="CONTACT" sub="handshake protocol" />
        <h3 id="lab-contact-b-title" className="sr-only">
          Contact Uday: interactive terminal and direct links
        </h3>

        <div className="mt-[clamp(2rem,6vh,4rem)] grid gap-10 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:items-start">
          {/* ---------------- terminal ---------------- */}
          <div
            ref={winRef}
            className={`lab-contact-b-win relative border border-line bg-bg-soft font-mono ${linked ? "lab-contact-b-linked" : ""}`}
          >
            {/* title bar */}
            <div className="flex items-center gap-3 border-b border-line px-4 py-2.5 text-[.62rem] uppercase tracking-[.2em] text-muted">
              <span aria-hidden className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-accent3/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-accent2/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-accent/70" />
              </span>
              <span className="truncate">visitor@udayps — tty/contact</span>
              <span className="ml-auto flex items-center gap-2 whitespace-nowrap">
                <span
                  aria-hidden
                  className={`lab-contact-b-dot relative inline-block h-2 w-2 rounded-full ${
                    linked ? "bg-accent" : phase === "booting" ? "bg-accent2" : "bg-faint"
                  }`}
                />
                <span className={linked ? "text-accent" : ""}>
                  {linked ? "LINK ESTABLISHED" : phase === "booting" ? "HANDSHAKING" : "AWAITING CARRIER"}
                </span>
              </span>
            </div>

            {/* output */}
            <div
              ref={bodyRef}
              onClick={onBodyClick}
              role="log"
              aria-label="Terminal output"
              aria-busy={phase === "booting"}
              className="lab-contact-b-body relative h-[clamp(320px,52vh,440px)] overflow-y-auto px-4 py-4 text-[.74rem] leading-[1.75] sm:text-[.8rem]"
            >
              {phase === "idle" && (
                <div className="text-faint">
                  awaiting carrier<span className="lab-contact-b-caret" aria-hidden />
                </div>
              )}
              {lines.map((l) => (
                <div key={l.id} className={`lab-contact-b-line lab-contact-b-k-${l.kind}`}>
                  {l.kind === "cmd" && <span className="lab-contact-b-prompt">visitor@udayps:~$ </span>}
                  {l.kind === "link" && l.href ? (
                    <a
                      href={l.href}
                      target={l.external ? "_blank" : undefined}
                      rel={l.external ? "noopener noreferrer" : undefined}
                      data-cursor="hover"
                      className="lab-contact-b-link"
                    >
                      {l.text}
                    </a>
                  ) : (
                    <span>{l.text}</span>
                  )}
                </div>
              ))}

              {/* prompt */}
              {ready && (
                <form onSubmit={onSubmit} className="lab-contact-b-line mt-1 flex items-baseline">
                  <span className="lab-contact-b-prompt shrink-0">visitor@udayps:~$&nbsp;</span>
                  <span className="relative min-w-0 flex-1">
                    <span aria-hidden className="pointer-events-none absolute inset-0 whitespace-pre text-faint">
                      <span className="invisible">{input}</span>
                      {ghost}
                    </span>
                    <input
                      ref={inputRef}
                      value={input}
                      onChange={(e) => {
                        setInput(e.target.value);
                        histIdx.current = -1;
                      }}
                      onKeyDown={onKeyDown}
                      disabled={busy}
                      aria-label="Terminal command. Try help, email, github, linkedin, resume, call or copy."
                      autoComplete="off"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="go"
                      className="lab-contact-b-input relative w-full bg-transparent text-text outline-none"
                    />
                  </span>
                </form>
              )}
            </div>

            {/* autocomplete + command chips */}
            <div className="border-t border-line px-4 py-3">
              <div className="mb-2 flex min-h-[1.1rem] items-center gap-2 text-[.6rem] uppercase tracking-[.18em] text-faint">
                {ready && matches.length > 0 ? (
                  <>
                    <span>tab ↹</span>
                    {matches.map((m) => (
                      <span key={m} className={m === completion ? "text-accent" : "text-muted"}>
                        {m}
                      </span>
                    ))}
                  </>
                ) : (
                  <span>{ready ? "quick commands" : "commands unlock after handshake"}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {CHIPS.map((c, i) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => runChip(c)}
                    disabled={!ready || busy}
                    data-cursor="hover"
                    style={{ transitionDelay: ready ? `${i * 60}ms` : "0ms" }}
                    className={`lab-contact-b-chip border border-line px-3 py-1.5 text-[.66rem] uppercase tracking-[.16em] text-muted ${
                      ready ? "lab-contact-b-chip-on" : ""
                    }`}
                  >
                    <span className="text-accent">$</span> {c}
                  </button>
                ))}
              </div>
            </div>

            <div aria-hidden className="lab-contact-b-scan pointer-events-none absolute inset-0" />
            <div aria-hidden className="lab-contact-b-ring pointer-events-none absolute -inset-px" />
          </div>

          {/* ---------------- plain links (always visible, accessible) ---------------- */}
          <div className="font-mono">
            <p className="text-[.62rem] uppercase tracking-[.2em] text-muted">// direct lines — no terminal required</p>
            <ul className="mt-5 divide-y divide-line border-y border-line">
              {DIRECT.map((d) => (
                <li key={d.label}>
                  <a
                    href={d.href}
                    target={d.external ? "_blank" : undefined}
                    rel={d.external ? "noopener noreferrer" : undefined}
                    data-cursor="hover"
                    className="group flex items-baseline justify-between gap-4 py-3.5 text-muted transition-colors duration-300 hover:text-accent focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent"
                  >
                    <span className="text-[.62rem] uppercase tracking-[.22em] text-faint group-hover:text-accent">
                      {d.label}
                    </span>
                    <span className="truncate text-[.78rem] text-text group-hover:text-accent">
                      {d.value}
                      <span aria-hidden className="ml-2 inline-block transition-transform duration-300 group-hover:translate-x-1">
                        -&gt;
                      </span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-5 flex items-center gap-2 text-[.62rem] uppercase tracking-[.18em] text-muted">
              <span aria-hidden className="h-2 w-2 animate-pulse2 rounded-full bg-accent" />
              status: open for select operations
            </p>
          </div>
        </div>
      </div>

      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>

      <style>{`
        .lab-contact-b-grid {
          background-image:
            linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
          background-size: 48px 48px;
          mask-image: radial-gradient(ellipse at 35% 55%, #000 10%, transparent 70%);
          -webkit-mask-image: radial-gradient(ellipse at 35% 55%, #000 10%, transparent 70%);
        }
        .lab-contact-b-win {
          box-shadow: 0 0 0 1px rgba(204,255,61,0), 0 30px 80px -40px rgba(124,92,255,.45);
          transition: box-shadow .8s cubic-bezier(.22,1,.36,1), border-color .8s;
        }
        .lab-contact-b-win.lab-contact-b-linked {
          border-color: rgba(204,255,61,.35);
          box-shadow: 0 0 0 1px rgba(204,255,61,.12), 0 30px 90px -40px rgba(204,255,61,.35);
        }
        .lab-contact-b-body { scrollbar-width: thin; scrollbar-color: #54545c transparent; cursor: text; }
        .lab-contact-b-line { white-space: pre-wrap; word-break: break-word; animation: lab-contact-b-in .32s cubic-bezier(.22,1,.36,1) both; }
        .lab-contact-b-k-dim { color: #8a8a93; }
        .lab-contact-b-k-sys { color: #ededf0; }
        .lab-contact-b-k-cmd { color: #ededf0; }
        .lab-contact-b-k-out { color: #ededf0; }
        .lab-contact-b-k-bar { color: #7c5cff; }
        .lab-contact-b-k-signal { color: #ccff3d; text-shadow: 0 0 10px rgba(204,255,61,.45); letter-spacing: .02em; }
        .lab-contact-b-k-ok { color: #ccff3d; }
        .lab-contact-b-k-err { color: #ff5c7c; }
        .lab-contact-b-prompt { color: #ccff3d; }
        .lab-contact-b-link {
          color: #ccff3d; text-decoration: underline; text-decoration-color: rgba(204,255,61,.35);
          text-underline-offset: 3px; transition: text-decoration-color .3s, background-color .3s;
        }
        .lab-contact-b-link:hover, .lab-contact-b-link:focus-visible {
          text-decoration-color: #ccff3d; background: rgba(204,255,61,.08); outline: none;
        }
        .lab-contact-b-input { caret-color: #ccff3d; font: inherit; }
        .lab-contact-b-input:disabled { opacity: .5; }
        .lab-contact-b-caret {
          display: inline-block; width: .55em; height: 1.05em; margin-left: .25em; vertical-align: -.15em;
          background: #54545c; animation: lab-contact-b-blink 1.1s steps(1) infinite;
        }
        .lab-contact-b-chip {
          opacity: .35; transform: translateY(4px);
          transition: opacity .4s cubic-bezier(.22,1,.36,1), transform .4s cubic-bezier(.22,1,.36,1), color .25s, border-color .25s, background-color .25s;
        }
        .lab-contact-b-chip-on { opacity: 1; transform: none; }
        .lab-contact-b-chip:not(:disabled):hover, .lab-contact-b-chip:focus-visible {
          color: #070709; background: #ccff3d; border-color: #ccff3d; outline: none;
        }
        .lab-contact-b-chip:not(:disabled):hover span, .lab-contact-b-chip:focus-visible span { color: #070709; }
        .lab-contact-b-chip:disabled { cursor: not-allowed; }
        .lab-contact-b-scan {
          background: repeating-linear-gradient(to bottom, rgba(255,255,255,.025) 0 1px, transparent 1px 3px);
          mix-blend-mode: overlay;
        }
        .lab-contact-b-scan::after {
          content: ""; position: absolute; left: 0; right: 0; height: 22%; top: -22%;
          background: linear-gradient(to bottom, transparent, rgba(204,255,61,.05), transparent);
          animation: lab-contact-b-sweep 5.5s linear infinite;
        }
        .lab-contact-b-ring { border: 1px solid transparent; }
        .lab-contact-b-linked .lab-contact-b-ring { animation: lab-contact-b-flash 1.4s cubic-bezier(.22,1,.36,1) 1 both; }
        .lab-contact-b-linked .lab-contact-b-dot::after {
          content: ""; position: absolute; inset: 0; border-radius: 9999px;
          animation: lab-contact-b-ping 1.8s cubic-bezier(.22,1,.36,1) infinite;
        }
        @keyframes lab-contact-b-in { from { opacity: 0; transform: translateX(-6px); filter: blur(2px); } to { opacity: 1; transform: none; filter: none; } }
        @keyframes lab-contact-b-blink { 50% { opacity: 0; } }
        @keyframes lab-contact-b-sweep { to { top: 100%; } }
        @keyframes lab-contact-b-ping {
          0% { box-shadow: 0 0 0 0 rgba(204,255,61,.7); }
          80%, 100% { box-shadow: 0 0 0 10px rgba(204,255,61,0); }
        }
        @keyframes lab-contact-b-flash {
          0% { border-color: rgba(204,255,61,.9); box-shadow: 0 0 0 0 rgba(204,255,61,.55), inset 0 0 40px rgba(204,255,61,.18); }
          100% { border-color: rgba(204,255,61,0); box-shadow: 0 0 0 26px rgba(204,255,61,0), inset 0 0 0 rgba(204,255,61,0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .lab-contact-b-line, .lab-contact-b-caret, .lab-contact-b-scan::after,
          .lab-contact-b-linked .lab-contact-b-ring, .lab-contact-b-linked .lab-contact-b-dot::after { animation: none !important; }
          .lab-contact-b-chip, .lab-contact-b-win { transition: none !important; }
          .lab-contact-b-chip { transform: none; }
        }
      `}</style>
    </section>
  );
}
