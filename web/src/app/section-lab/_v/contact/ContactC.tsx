"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const EMAIL = "work@udayps.com";
const COPIED = "copied ✓";

const SOCIALS = [
  { label: "GitHub", tag: "01 / CODE", href: "https://github.com/UdayPS-4o", external: true },
  { label: "LinkedIn", tag: "02 / NETWORK", href: "https://www.linkedin.com/in/uday-ps/", external: true },
  { label: "Résumé", tag: "03 / PDF", href: "/Resume__Uday_PS.pdf", external: true },
  { label: "Call", tag: "04 / VOICE", href: "tel:+918819923334", external: false },
];

const LINES = ["LET'S BUILD", "SOMETHING."];

function Chars({ text, cls }: { text: string; cls: string }) {
  return (
    <>
      {Array.from(text).map((c, i) => (
        <span key={i} className={cls} aria-hidden>
          {c === " " ? " " : c}
        </span>
      ))}
    </>
  );
}

export default function ContactC() {
  const rootRef = useRef<HTMLElement>(null);
  const emailBtnRef = useRef<HTMLButtonElement>(null);
  const copyFx = useRef<((on: boolean) => void) | null>(null);
  const copyTimer = useRef<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [clock, setClock] = useState<string | null>(null);

  /* live IST clock — mount only, so SSR markup stays stable */
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const tick = () => setClock(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const btn = emailBtnRef.current;
    if (!root || !btn) return;
    gsap.registerPlugin(ScrollTrigger);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const cleanups: Array<() => void> = [];

    /* cursor spotlight — writes CSS vars consumed by the mask */
    const spot = { x: 50, y: 40 };
    const paint = () => {
      root.style.setProperty("--lab-cc-mx", `${spot.x.toFixed(2)}%`);
      root.style.setProperty("--lab-cc-my", `${spot.y.toFixed(2)}%`);
    };
    const qOpts = { duration: reduced ? 0.01 : 0.6, ease: "power3.out", onUpdate: paint };
    const setX = gsap.quickTo(spot, "x", qOpts);
    const setY = gsap.quickTo(spot, "y", qOpts);
    const onMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      setX(((e.clientX - r.left) / r.width) * 100);
      setY(((e.clientY - r.top) / r.height) * 100);
    };
    root.addEventListener("pointermove", onMove);
    cleanups.push(() => root.removeEventListener("pointermove", onMove));

    const ctx = gsap.context(() => {
      const heads = gsap.utils.toArray<HTMLElement>(".lab-contact-c-hch");
      const cards = gsap.utils.toArray<HTMLElement>(".lab-contact-c-card");
      const emailChars = gsap.utils.toArray<HTMLElement>(".lab-contact-c-ech");
      const copiedChars = gsap.utils.toArray<HTMLElement>(".lab-contact-c-cch");

      gsap.set(copiedChars, { rotateX: -90, autoAlpha: 0, yPercent: 40 });

      if (reduced) {
        gsap.set(".lab-contact-c-fade", { autoAlpha: 1 });
      } else {
        /* headline: scrubbed 3D letter assembly */
        gsap.fromTo(
          heads,
          {
            autoAlpha: 0,
            rotateX: () => gsap.utils.random(-120, 120),
            rotateY: () => gsap.utils.random(-90, 90),
            rotateZ: () => gsap.utils.random(-30, 30),
            z: () => gsap.utils.random(-600, 200),
            yPercent: () => gsap.utils.random(-120, 120),
            xPercent: () => gsap.utils.random(-80, 80),
          },
          {
            autoAlpha: 1,
            rotateX: 0,
            rotateY: 0,
            rotateZ: 0,
            z: 0,
            yPercent: 0,
            xPercent: 0,
            ease: "power3.out",
            stagger: { each: 0.04, from: "random" },
            scrollTrigger: {
              trigger: ".lab-contact-c-head",
              start: "top 95%",
              end: "top 30%",
              scrub: 1,
            },
          },
        );

        gsap.fromTo(
          ".lab-contact-c-fade",
          { autoAlpha: 0, y: 30 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.9,
            ease: "expo.out",
            stagger: 0.12,
            scrollTrigger: { trigger: ".lab-contact-c-email", start: "top 88%", once: true },
          },
        );

        /* socials: stacked deck fans out into a spread */
        const n = cards.length;
        gsap.fromTo(
          cards,
          {
            x: (i: number) => (n / 2 - i - 0.5) * 120,
            y: 60,
            rotate: (i: number) => (i - (n - 1) / 2) * 2,
            autoAlpha: 0,
          },
          {
            x: 0,
            y: (i: number) => Math.abs(i - (n - 1) / 2) * 14,
            rotate: (i: number) => (i - (n - 1) / 2) * 5,
            autoAlpha: 1,
            ease: "back.out(1.6)",
            duration: 1.1,
            stagger: 0.08,
            scrollTrigger: { trigger: ".lab-contact-c-deck", start: "top 90%", once: true },
          },
        );

        /* card hover lift */
        if (fine) {
          cards.forEach((card) => {
            const enter = () =>
              gsap.to(card, { y: -18, rotate: 0, scale: 1.05, duration: 0.45, ease: "power3.out", overwrite: "auto" });
            const leave = () => {
              const i = cards.indexOf(card);
              gsap.to(card, {
                y: Math.abs(i - (n - 1) / 2) * 14,
                rotate: (i - (n - 1) / 2) * 5,
                scale: 1,
                duration: 0.6,
                ease: "elastic.out(1,0.6)",
                overwrite: "auto",
              });
            };
            card.addEventListener("pointerenter", enter);
            card.addEventListener("pointerleave", leave);
            cleanups.push(() => {
              card.removeEventListener("pointerenter", enter);
              card.removeEventListener("pointerleave", leave);
            });
          });
        }

        /* email: per-letter hover wave radiating from the hovered letter */
        if (fine) {
          emailChars.forEach((ch, idx) => {
            const onEnter = () => {
              emailChars.forEach((other, j) => {
                const d = Math.abs(j - idx);
                if (d > 4) return;
                const f = 1 - d / 5;
                gsap
                  .timeline({ delay: d * 0.035 })
                  .to(other, { yPercent: -28 * f, rotateX: 25 * f, color: "#ccff3d", duration: 0.18, ease: "power2.out", overwrite: "auto" })
                  .to(other, { yPercent: 0, rotateX: 0, color: "#ededf0", duration: 0.6, ease: "elastic.out(1,0.4)" });
              });
            };
            ch.addEventListener("pointerenter", onEnter);
            cleanups.push(() => ch.removeEventListener("pointerenter", onEnter));
          });
        }
      }

      /* copy morph: email flips away, "copied ✓" flips in (and back) */
      copyFx.current = (on: boolean) => {
        const out = on ? emailChars : copiedChars;
        const inn = on ? copiedChars : emailChars;
        if (reduced) {
          gsap.set(out, { autoAlpha: 0 });
          gsap.set(inn, { autoAlpha: 1, rotateX: 0, yPercent: 0 });
          return;
        }
        gsap.to(out, {
          rotateX: 90,
          yPercent: -40,
          autoAlpha: 0,
          duration: 0.35,
          ease: "power2.in",
          stagger: { each: 0.018, from: "center" },
          overwrite: true,
        });
        gsap.fromTo(
          inn,
          { rotateX: -90, yPercent: 40, autoAlpha: 0 },
          {
            rotateX: 0,
            yPercent: 0,
            autoAlpha: 1,
            duration: 0.55,
            ease: "back.out(2)",
            stagger: { each: 0.025, from: "center" },
            delay: 0.2,
            overwrite: true,
          },
        );
      };
    }, root);

    return () => {
      copyFx.current = null;
      cleanups.forEach((fn) => fn());
      ctx.revert();
      gsap.killTweensOf(spot);
    };
  }, []);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = EMAIL;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* clipboard unavailable — address remains visible */
      }
      ta.remove();
    }
    if (!copied) copyFx.current?.(true);
    setCopied(true);
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => {
      copyFx.current?.(false);
      setCopied(false);
    }, 1900);
  };

  return (
    <section
      ref={rootRef}
      id="contact-lab-c"
      className="lab-contact-c-root pad-x relative flex min-h-screen flex-col justify-center overflow-hidden bg-bg py-[clamp(4rem,12vh,9rem)] text-text"
    >
      {/* dim base pattern + spotlight-revealed pattern */}
      <div aria-hidden className="lab-contact-c-pattern lab-contact-c-pattern--base pointer-events-none absolute inset-0" />
      <div aria-hidden className="lab-contact-c-pattern lab-contact-c-pattern--lit pointer-events-none absolute inset-0" />
      <div aria-hidden className="lab-contact-c-glow pointer-events-none absolute inset-0" />

      <div className="relative z-[1] mx-auto w-full max-w-[1600px]">
        <div className="flex flex-wrap items-center justify-between gap-4 font-mono text-[.65rem] uppercase tracking-[.2em] text-muted">
          <span>06 / CONTACT — FINALE</span>
          <span className="flex items-center gap-3">
            <span aria-hidden className="lab-contact-c-pulse relative inline-block h-2 w-2 rounded-full bg-accent" />
            <span className="text-text">Currently available</span>
            <span className="text-faint">/</span>
            <span>
              IST{" "}
              <span className="tabular-nums text-text" suppressHydrationWarning>
                {clock ?? "--:--:--"}
              </span>
            </span>
          </span>
        </div>

        {/* giant headline */}
        <h2
          className="lab-contact-c-head mt-[clamp(2rem,6vh,4rem)] font-display font-bold uppercase leading-[.86] tracking-[-.045em]"
          aria-label="Let's build something."
        >
          {LINES.map((line, li) => (
            <span
              key={line}
              className={`lab-contact-c-line block whitespace-nowrap text-[clamp(3rem,12.5vw,13rem)] ${li === 1 ? "lab-contact-c-line--accent" : ""}`}
            >
              <Chars text={line} cls="lab-contact-c-hch" />
            </span>
          ))}
        </h2>

        {/* email */}
        <div className="lab-contact-c-email lab-contact-c-fade mt-[clamp(2.5rem,7vh,5rem)]">
          <p className="mb-4 font-mono text-[.65rem] uppercase tracking-[.2em] text-muted">
            Primary channel — click to copy
          </p>
          <button
            ref={emailBtnRef}
            type="button"
            onClick={handleCopy}
            data-cursor="hover"
            data-cursor-label="COPY"
            aria-label={`Copy email address ${EMAIL} to clipboard`}
            className="lab-contact-c-ebtn relative block max-w-full text-left font-display text-[clamp(2rem,8vw,8.5rem)] font-bold leading-[1] tracking-[-.04em] focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-8 focus-visible:outline-accent"
          >
            <span className="lab-contact-c-eline block whitespace-nowrap">
              <Chars text={EMAIL} cls="lab-contact-c-ech" />
            </span>
            <span className="lab-contact-c-cline absolute inset-0 flex items-center whitespace-nowrap text-accent">
              <Chars text={COPIED} cls="lab-contact-c-cch" />
            </span>
          </button>
          <span className="sr-only" role="status">
            {copied ? "Email copied to clipboard" : ""}
          </span>
        </div>

        {/* social deck */}
        <div className="lab-contact-c-deck mt-[clamp(3rem,8vh,5.5rem)] flex flex-wrap justify-center gap-4 md:flex-nowrap md:justify-start md:gap-0">
          {SOCIALS.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target={s.external ? "_blank" : undefined}
              rel={s.external ? "noopener noreferrer" : undefined}
              data-cursor="hover"
              className="lab-contact-c-card group relative flex h-[clamp(9rem,18vw,13rem)] w-[clamp(9rem,17vw,14rem)] flex-col justify-between border border-line bg-surface/80 p-4 backdrop-blur-sm transition-colors duration-300 hover:border-accent/60 focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent md:-ml-3 md:first:ml-0"
            >
              <span className="font-mono text-[.6rem] uppercase tracking-[.2em] text-muted">{s.tag}</span>
              <span className="flex items-end justify-between gap-2">
                <span className="font-display text-[clamp(1.2rem,2vw,1.8rem)] font-bold tracking-[-.03em] text-text transition-colors duration-300 group-hover:text-accent">
                  {s.label}
                </span>
                <span
                  aria-hidden
                  className="font-mono text-sm text-muted transition-transform duration-300 ease-ease group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-accent"
                >
                  ↗
                </span>
              </span>
            </a>
          ))}
        </div>
      </div>

      <style>{`
        .lab-contact-c-root { --lab-cc-mx: 50%; --lab-cc-my: 40%; }
        .lab-contact-c-pattern {
          background-image:
            radial-gradient(circle at 1px 1px, currentColor 1px, transparent 1.5px),
            repeating-linear-gradient(45deg, transparent 0 22px, currentColor 22px 23px);
          background-size: 26px 26px, 64px 64px;
        }
        .lab-contact-c-pattern--base { color: rgba(255,255,255,.035); }
        .lab-contact-c-pattern--lit {
          color: rgba(204,255,61,.55);
          -webkit-mask-image: radial-gradient(circle 260px at var(--lab-cc-mx) var(--lab-cc-my), #000 0%, rgba(0,0,0,.4) 45%, transparent 75%);
                  mask-image: radial-gradient(circle 260px at var(--lab-cc-mx) var(--lab-cc-my), #000 0%, rgba(0,0,0,.4) 45%, transparent 75%);
        }
        .lab-contact-c-glow {
          background: radial-gradient(circle 520px at var(--lab-cc-mx) var(--lab-cc-my), rgba(124,92,255,.14), transparent 70%);
        }
        .lab-contact-c-head, .lab-contact-c-ebtn { perspective: 900px; }
        .lab-contact-c-line, .lab-contact-c-eline, .lab-contact-c-cline { transform-style: preserve-3d; }
        .lab-contact-c-hch, .lab-contact-c-ech, .lab-contact-c-cch {
          display: inline-block;
          transform-origin: 50% 60%;
          backface-visibility: hidden;
          will-change: transform;
        }
        .lab-contact-c-line--accent {
          -webkit-text-stroke: 1.5px #ccff3d;
          color: transparent;
        }
        .lab-contact-c-pulse::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          background: #ccff3d;
          animation: lab-contact-c-ping 1.8s cubic-bezier(0,0,.2,1) infinite;
        }
        @keyframes lab-contact-c-ping {
          0% { transform: scale(1); opacity: .7; }
          80%, 100% { transform: scale(3.2); opacity: 0; }
        }
        .lab-contact-c-card { transform-origin: 50% 100%; box-shadow: 0 20px 40px -20px rgba(0,0,0,.8); }
        @media (prefers-reduced-motion: reduce) {
          .lab-contact-c-pulse::after { animation: none; }
          .lab-contact-c-hch, .lab-contact-c-ech, .lab-contact-c-cch { will-change: auto; }
        }
      `}</style>
    </section>
  );
}
