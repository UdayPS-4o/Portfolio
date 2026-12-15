"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE from "three";
import { magnetize } from "@/lib/mythic/magnetic";

/* ------------------------------------------------------------------ */
/*  Real contact data (mirrors src/components/mythic/Contact.tsx)      */
/* ------------------------------------------------------------------ */
const EMAIL = "work@udayps.com";

const LINKS = [
  { label: "GitHub", href: "https://github.com/UdayPS-4o", external: true },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/uday-ps/", external: true },
  { label: "Résumé", href: "/Resume__Uday_PS.pdf", external: true },
  { label: "Call", href: "tel:+918819923334", external: false },
];

const CTA_WORD = "Let's talk";
const RING_TEXT = "WORK@UDAYPS.COM • RESPONSE TIME: FAST • OPEN FOR SELECT OPERATIONS • ";

/* ------------------------------------------------------------------ */
/*  Shaders                                                            */
/* ------------------------------------------------------------------ */
const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform float uTime;
uniform vec2  uRes;
uniform vec2  uMouse;     // smoothed, 0..1 uv space
uniform float uSpeed;     // cursor speed, 0..1
uniform float uHover;     // 0..1 when over the CTA
uniform float uPulse;     // 0..1 ripple progress (copy / click)
uniform vec2  uPulsePos;

const vec3 BG   = vec3(0.027, 0.027, 0.035);
const vec3 LIME = vec3(0.80, 1.00, 0.24);
const vec3 VIO  = vec3(0.486, 0.36, 1.00);
const vec3 PINK = vec3(1.00, 0.36, 0.486);

float ball(vec2 p, vec2 c, float r) {
  vec2 d = p - c;
  return (r * r) / (dot(d, d) + 1e-4);
}

vec3 pal(float i) {
  float k = mod(i, 3.0);
  if (k < 0.5) return VIO;
  if (k < 1.5) return PINK;
  return LIME;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  float asp = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(asp, 1.0);
  vec2 m = (uMouse - 0.5) * vec2(asp, 1.0);

  // liquid domain warp
  float t = uTime * 0.32;
  p += 0.025 * vec2(sin(p.y * 7.0 + t * 3.0), cos(p.x * 6.0 - t * 2.4));

  float f = 0.0;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    vec2 c = vec2(
      sin(t * (0.55 + fi * 0.13) + fi * 1.7) * 0.42 * asp,
      cos(t * (0.47 + fi * 0.11) + fi * 2.3) * 0.36
    );
    // blobs lean toward the cursor, each with its own appetite
    c = mix(c, m, 0.10 + 0.05 * mod(fi, 3.0));
    float r = 0.075 + 0.025 * sin(fi * 3.1 + t * 1.3);
    float b = ball(p, c, r);
    f += b;
    col += b * pal(fi);
  }

  // cursor blob: swells on speed and when hovering the CTA
  float mr = 0.10 + 0.05 * uSpeed + 0.07 * uHover;
  float mb = ball(p, m, mr);
  f += mb;
  col += mb * LIME;
  col /= max(f, 1e-3);

  float body = smoothstep(0.92, 1.06, f);
  float rim  = smoothstep(0.80, 1.0, f) - smoothstep(1.0, 1.35, f);
  float core = smoothstep(1.4, 5.0, f);

  vec3 c = BG;
  c = mix(c, col * 0.22 + BG, body);           // dim interior so text stays readable
  c += rim * col * 0.85;                        // glowing meniscus
  c += core * col * 0.18;                       // inner sheen
  c += smoothstep(0.35, 0.9, f) * (1.0 - body) * col * 0.06; // halo

  // ripple ring
  if (uPulse > 0.0 && uPulse < 1.0) {
    vec2 pp = (uPulsePos - 0.5) * vec2(asp, 1.0);
    float d = length((vUv - 0.5) * vec2(asp, 1.0) - pp);
    float rad = uPulse * 1.4;
    float ring = smoothstep(0.035, 0.0, abs(d - rad)) * (1.0 - uPulse);
    c += ring * LIME * 0.55;
  }

  // vignette + grain
  vec2 q = vUv - 0.5;
  c *= 1.0 - dot(q, q) * 0.9;
  c += (hash(vUv * uRes + fract(uTime)) - 0.5) * 0.025;

  gl_FragColor = vec4(c, 1.0);
}
`;

/* ------------------------------------------------------------------ */

export default function ContactA() {
  const rootRef = useRef<HTMLElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const ctaLabelRef = useRef<HTMLSpanElement>(null);
  const toastRef = useRef<HTMLDivElement>(null);
  const pulseRef = useRef<(x: number, y: number) => void>(() => {});
  const toastFxRef = useRef<() => void>(() => {});
  const copyTimer = useRef<number | undefined>(undefined);
  const [copied, setCopied] = useState(false);
  const [webgl, setWebgl] = useState(true);

  /* ---------------- WebGL metaball field + magnetic CTA ---------------- */
  useEffect(() => {
    const root = rootRef.current;
    const host = canvasHostRef.current;
    const cta = ctaRef.current;
    const ctaLabel = ctaLabelRef.current;
    if (!root || !host || !cta || !ctaLabel) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const cleanupExtra: Array<() => void> = [];

    /* --- three setup --- */
    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
    } catch {
      renderer = null;
    }
    if (!renderer) {
      setWebgl(false);
    }

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      uTime: { value: 0 },
      uRes: { value: new THREE.Vector2(1, 1) },
      uMouse: { value: new THREE.Vector2(0.7, 0.5) },
      uSpeed: { value: 0 },
      uHover: { value: 0 },
      uPulse: { value: 0 },
      uPulsePos: { value: new THREE.Vector2(0.5, 0.5) },
    };
    const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    if (renderer) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.domElement.className = "lab-contact-a-canvas";
      host.appendChild(renderer.domElement);
    }

    const resize = () => {
      const w = root.clientWidth;
      const h = root.clientHeight;
      if (renderer) renderer.setSize(w, h, false);
      uniforms.uRes.value.set(w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(root);

    /* --- pointer state --- */
    const target = { x: 0.7, y: 0.5 };
    const smooth = { x: 0.7, y: 0.5 };
    let lastX = 0;
    let lastY = 0;
    let speed = 0;
    let hoverTarget = 0;
    let px = -9999;
    let py = -9999;

    const onPointerMove = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      target.x = (e.clientX - r.left) / r.width;
      target.y = 1 - (e.clientY - r.top) / r.height;
      const v = Math.hypot(e.clientX - lastX, e.clientY - lastY);
      speed = Math.min(1, speed + v / 400);
      lastX = e.clientX;
      lastY = e.clientY;
      px = e.clientX;
      py = e.clientY;
    };
    const onPointerLeave = () => {
      px = -9999;
      py = -9999;
    };
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerleave", onPointerLeave);

    /* --- magnetic CTA spring (manual physics => natural wobble) --- */
    const spring = { x: 0, y: 0, vx: 0, vy: 0 };
    const updateCta = (dt: number) => {
      const r = cta.getBoundingClientRect();
      // subtract current offset to get the resting centre
      const cx = r.left + r.width / 2 - spring.x;
      const cy = r.top + r.height / 2 - spring.y;
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      const radius = r.width * 1.1;
      let tx = 0;
      let ty = 0;
      if (dist < radius) {
        const pull = 1 - dist / radius;
        tx = dx * 0.42 * (0.4 + pull * 0.6);
        ty = dy * 0.42 * (0.4 + pull * 0.6);
        hoverTarget = Math.min(1, pull * 1.6);
      } else {
        hoverTarget = 0;
      }
      const k = 140;
      const damp = 9;
      const step = Math.min(dt, 1 / 30);
      spring.vx += ((tx - spring.x) * k - spring.vx * damp) * step;
      spring.vy += ((ty - spring.y) * k - spring.vy * damp) * step;
      spring.x += spring.vx * step;
      spring.y += spring.vy * step;

      const sp = Math.hypot(spring.vx, spring.vy);
      const ang = Math.atan2(spring.vy, spring.vx);
      const stretch = Math.min(0.18, sp / 3500);
      // jelly: stretch along velocity direction
      cta.style.transform =
        `translate3d(${spring.x.toFixed(2)}px, ${spring.y.toFixed(2)}px, 0) ` +
        `rotate(${ang}rad) scale(${1 + stretch}, ${1 - stretch * 0.8}) rotate(${-ang}rad)`;
      ctaLabel.style.transform = `translate3d(${(spring.x * 0.35).toFixed(2)}px, ${(spring.y * 0.35).toFixed(2)}px, 0)`;
    };

    /* --- pulse trigger (exposed to handlers) --- */
    let pulseTween: gsap.core.Tween | null = null;
    pulseRef.current = (x: number, y: number) => {
      const r = root.getBoundingClientRect();
      uniforms.uPulsePos.value.set((x - r.left) / r.width, 1 - (y - r.top) / r.height);
      pulseTween?.kill();
      uniforms.uPulse.value = 0.001;
      pulseTween = gsap.to(uniforms.uPulse, {
        value: 1,
        duration: reduced ? 0.01 : 1.4,
        ease: "power2.out",
        onComplete: () => {
          uniforms.uPulse.value = 0;
          if (reduced) renderOnce();
        },
      });
      if (reduced) renderOnce();
    };

    /* --- render loop, paused off-screen --- */
    const renderOnce = () => {
      if (renderer) renderer.render(scene, camera);
    };

    let raf = 0;
    let visible = false;
    let last = performance.now();
    const clock0 = last;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = (now - last) / 1000;
      last = now;
      smooth.x += (target.x - smooth.x) * Math.min(1, dt * 4.5);
      smooth.y += (target.y - smooth.y) * Math.min(1, dt * 4.5);
      speed *= Math.pow(0.04, dt);
      uniforms.uMouse.value.set(smooth.x, smooth.y);
      uniforms.uSpeed.value += (speed - uniforms.uSpeed.value) * Math.min(1, dt * 6);
      uniforms.uHover.value += (hoverTarget - uniforms.uHover.value) * Math.min(1, dt * 6);
      uniforms.uTime.value = (now - clock0) / 1000;
      if (fine) updateCta(dt);
      renderOnce();
    };

    const start = () => {
      if (raf || reduced) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    let io: IntersectionObserver | null = null;
    if (reduced) {
      uniforms.uTime.value = 12.0;
      renderOnce();
      // keep the still frame correct on resize
      ro.disconnect();
      const roReduced = new ResizeObserver(() => {
        resize();
        renderOnce();
      });
      roReduced.observe(root);
      io = null;
      cleanupExtra.push(() => roReduced.disconnect());
    } else {
      io = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          if (visible) start();
          else stop();
        },
        { rootMargin: "100px" },
      );
      io.observe(root);
    }

    const onVis = () => {
      if (document.hidden) stop();
      else if (visible) start();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      stop();
      io?.disconnect();
      ro.disconnect();
      cleanupExtra.forEach((fn) => fn());
      document.removeEventListener("visibilitychange", onVis);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerleave", onPointerLeave);
      pulseTween?.kill();
      pulseRef.current = () => {};
      cta.style.transform = "";
      ctaLabel.style.transform = "";
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      }
    };
  }, []);

  /* ---------------- GSAP: reveals, letter wobble, link magnets, toast ---------------- */
  useEffect(() => {
    const root = rootRef.current;
    const toast = toastRef.current;
    const cta = ctaRef.current;
    if (!root || !toast || !cta) return;

    gsap.registerPlugin(ScrollTrigger);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const manual: Array<() => void> = [];
    let toastTl: gsap.core.Timeline | null = null;

    const ctx = gsap.context(() => {
      gsap.set(toast, { autoAlpha: 0 });

      if (!reduced) {
        gsap.from(".lab-contact-a-hchar", {
          yPercent: 115,
          rotate: 8,
          duration: 1.1,
          ease: "expo.out",
          stagger: 0.025,
          scrollTrigger: { trigger: root, start: "top 70%", once: true },
        });
        gsap.from(".lab-contact-a-fade", {
          y: 24,
          autoAlpha: 0,
          duration: 0.9,
          ease: "power3.out",
          stagger: 0.08,
          scrollTrigger: { trigger: root, start: "top 65%", once: true },
        });
        gsap.from(cta, {
          scale: 0.2,
          autoAlpha: 0,
          duration: 1.6,
          ease: "elastic.out(1, 0.45)",
          scrollTrigger: { trigger: root, start: "top 60%", once: true },
        });
      }
    }, root);

    /* letter wave on CTA hover */
    const letters = Array.from(cta.querySelectorAll<HTMLElement>(".lab-contact-a-ctachar"));
    if (!reduced && fine && letters.length) {
      const onEnter = () => {
        gsap.fromTo(
          letters,
          { y: 0 },
          {
            keyframes: { y: [0, -14, 6, 0] },
            duration: 0.7,
            ease: "power2.out",
            stagger: { each: 0.035, from: "center" },
            overwrite: "auto",
          },
        );
      };
      cta.addEventListener("pointerenter", onEnter);
      manual.push(() => cta.removeEventListener("pointerenter", onEnter));
    }

    /* magnetic secondary links */
    if (!reduced && fine) {
      root.querySelectorAll<HTMLElement>(".lab-contact-a-mag").forEach((el) => {
        manual.push(magnetize(el, 0.4));
      });
    }

    /* toast animation */
    const check = toast.querySelector<SVGPathElement>(".lab-contact-a-check");
    const tChars = Array.from(toast.querySelectorAll<HTMLElement>(".lab-contact-a-tchar"));
    toastFxRef.current = () => {
      toastTl?.kill();
      const tl = gsap.timeline();
      if (reduced) {
        tl.set(toast, { autoAlpha: 1, y: 0, scale: 1, rotate: 0 }).to(
          toast,
          { autoAlpha: 0, duration: 0.3 },
          "+=1.8",
        );
      } else {
        tl.fromTo(
          toast,
          { autoAlpha: 0, y: 60, scale: 0.4, rotate: -10, filter: "blur(8px)" },
          {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            rotate: 0,
            filter: "blur(0px)",
            duration: 0.9,
            ease: "elastic.out(1, 0.5)",
          },
        );
        if (check) {
          tl.fromTo(
            check,
            { strokeDashoffset: 24 },
            { strokeDashoffset: 0, duration: 0.45, ease: "power3.out" },
            0.15,
          );
        }
        if (tChars.length) {
          tl.fromTo(
            tChars,
            { yPercent: 110, autoAlpha: 0 },
            { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: "back.out(2)", stagger: 0.018 },
            0.2,
          );
        }
        tl.to(toast, { scale: 1.06, duration: 0.12, ease: "power1.out" }, 0.75)
          .to(toast, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.4)" })
          .to(
            toast,
            { autoAlpha: 0, y: -30, scale: 0.85, filter: "blur(6px)", duration: 0.45, ease: "power3.in" },
            "+=1.1",
          );
      }
      toastTl = tl;
    };

    return () => {
      toastTl?.kill();
      toastFxRef.current = () => {};
      manual.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const handleCopy = async (e: ReactMouseEvent<HTMLButtonElement>) => {
    const { clientX, clientY } = e;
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
    setCopied(true);
    pulseRef.current(clientX, clientY);
    toastFxRef.current();
    window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => setCopied(false), 2200);
  };

  const onCtaClick = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    pulseRef.current(e.clientX, e.clientY);
  };

  const headline = ["Got a strange,", "ambitious idea?"];

  return (
    <section
      ref={rootRef}
      aria-labelledby="lab-contact-a-title"
      className="lab-contact-a relative isolate flex min-h-screen flex-col justify-center overflow-hidden bg-bg py-[clamp(4rem,10vh,8rem)]"
      style={{ paddingLeft: "var(--pad, 1.5rem)", paddingRight: "var(--pad, 1.5rem)" }}
    >
      {/* WebGL liquid field */}
      <div
        ref={canvasHostRef}
        aria-hidden
        className={`lab-contact-a-bg pointer-events-none absolute inset-0 -z-10 ${webgl ? "" : "lab-contact-a-fallback"}`}
      />
      {/* legibility scrim */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-bg/80 via-bg/30 to-transparent"
      />

      <div className="relative grid items-center gap-[clamp(3rem,6vw,6rem)] lg:grid-cols-[1.15fr_.85fr]">
        {/* left: copy + links */}
        <div>
          <p className="lab-contact-a-fade mb-6 flex items-center gap-3 font-mono text-[.65rem] uppercase tracking-[.22em] text-muted">
            <span className="h-2 w-2 rounded-full bg-accent shadow-[0_0_14px_#ccff3d]" aria-hidden />
            06 / Contact — response time: fast
          </p>

          <h2
            id="lab-contact-a-title"
            className="font-display text-[clamp(2.6rem,7.2vw,7rem)] font-bold leading-[.95] tracking-[-.045em] text-text"
          >
            {headline.map((line, li) => (
              <span key={li} className="lab-contact-a-line">
                {line.split(" ").map((word, wi) => (
                  <span key={wi} className="lab-contact-a-word">
                    {Array.from(word).map((ch, ci) => (
                      <span key={ci} className={`lab-contact-a-hchar ${li === 1 ? "lab-contact-a-hl" : ""}`}>
                        {ch}
                      </span>
                    ))}
                    {wi < line.split(" ").length - 1 ? " " : null}
                  </span>
                ))}
              </span>
            ))}
          </h2>

          {/* email: click to copy */}
          <div className="lab-contact-a-fade mt-[clamp(2rem,5vh,3.5rem)]">
            <p className="mb-3 font-mono text-[.62rem] uppercase tracking-[.2em] text-faint">
              Primary channel — click to copy
            </p>
            <button
              type="button"
              onClick={handleCopy}
              data-cursor="hover"
              data-cursor-label={copied ? "COPIED" : "COPY"}
              aria-label={`Copy email address ${EMAIL} to clipboard`}
              className="lab-contact-a-mag lab-contact-a-link group relative inline-flex items-center gap-3 font-display text-[clamp(1.4rem,3.2vw,2.6rem)] font-semibold tracking-[-.02em] text-text focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-8 focus-visible:outline-accent"
            >
              <span>{EMAIL}</span>
              <span
                aria-hidden
                className="font-mono text-[.6rem] uppercase tracking-[.2em] text-muted transition-colors duration-300 group-hover:text-accent"
              >
                {copied ? "copied" : "copy"}
              </span>
              <span aria-hidden className="lab-contact-a-ul" />
            </button>
          </div>

          <ul className="lab-contact-a-fade mt-[clamp(1.6rem,4vh,2.6rem)] flex flex-wrap gap-x-10 gap-y-4">
            {LINKS.map((l) => (
              <li key={l.label}>
                <a
                  href={l.href}
                  target={l.external ? "_blank" : undefined}
                  rel={l.external ? "noopener noreferrer" : undefined}
                  data-cursor="hover"
                  className="lab-contact-a-mag lab-contact-a-link group relative inline-flex items-center gap-2 py-1 font-mono text-[.72rem] uppercase tracking-[.2em] text-muted transition-colors duration-300 hover:text-text focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-accent"
                >
                  <span>{l.label}</span>
                  <span
                    aria-hidden
                    className="inline-block text-accent transition-transform duration-500 ease-ease group-hover:-translate-y-0.5 group-hover:translate-x-1 group-hover:rotate-[-45deg]"
                  >
                    →
                  </span>
                  <span aria-hidden className="lab-contact-a-ul" />
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* right: giant magnetic gooey CTA */}
        <div className="flex items-center justify-center lg:justify-end">
          <a
            ref={ctaRef}
            href={`mailto:${EMAIL}`}
            onClick={onCtaClick}
            data-cursor="hover"
            data-cursor-label="SAY HI"
            aria-label={`Let's talk — email ${EMAIL}`}
            className="lab-contact-a-cta group relative grid aspect-square w-[clamp(15rem,30vw,27rem)] place-items-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-accent"
          >
            {/* rotating ring text */}
            <svg aria-hidden viewBox="0 0 200 200" className="lab-contact-a-ring absolute inset-[-9%] h-[118%] w-[118%]">
              <defs>
                <path id="lab-contact-a-circle" d="M100,100 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0" />
              </defs>
              <text className="fill-muted font-mono" style={{ fontSize: "7.2px", letterSpacing: "2.4px" }}>
                <textPath href="#lab-contact-a-circle">{RING_TEXT}</textPath>
              </text>
            </svg>

            <span aria-hidden className="lab-contact-a-blob absolute inset-0 rounded-full bg-accent" />
            <span aria-hidden className="lab-contact-a-fill absolute inset-0 rounded-full bg-text" />

            <span
              ref={ctaLabelRef}
              className="relative z-[1] flex flex-col items-center font-display text-[clamp(2.2rem,4.6vw,4.4rem)] font-bold leading-none tracking-[-.04em] text-bg"
            >
              <span aria-hidden className="flex">
                {Array.from(CTA_WORD).map((ch, i) => (
                  <span key={i} className="lab-contact-a-ctachar inline-block whitespace-pre">
                    {ch}
                  </span>
                ))}
              </span>
              <span
                aria-hidden
                className="mt-3 font-mono text-[.6rem] font-normal uppercase tracking-[.3em] text-bg/70"
              >
                open mail ↗
              </span>
            </span>
          </a>
        </div>
      </div>

      {/* copy toast */}
      <div
        ref={toastRef}
        aria-hidden
        className="lab-contact-a-toast pointer-events-none absolute bottom-[clamp(1.5rem,6vh,3.5rem)] left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-full border border-accent/40 bg-bg/85 py-2.5 pl-2.5 pr-5 opacity-0 shadow-[0_10px_60px_-10px_rgba(204,255,61,.45)] backdrop-blur-md"
      >
        <span className="grid h-7 w-7 place-items-center rounded-full bg-accent">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
            <path
              className="lab-contact-a-check"
              d="M5 12.5l4.2 4.2L19 7"
              stroke="#070709"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="24"
              strokeDashoffset="0"
            />
          </svg>
        </span>
        <span className="flex overflow-hidden font-mono text-[.68rem] uppercase tracking-[.2em] text-text">
          {Array.from("Email copied — talk soon").map((ch, i) => (
            <span key={i} className="lab-contact-a-tchar inline-block whitespace-pre">
              {ch}
            </span>
          ))}
        </span>
      </div>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Email copied to clipboard" : ""}
      </span>

      <style>{`
        .lab-contact-a-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
        .lab-contact-a-fallback {
          background:
            radial-gradient(40% 50% at 75% 50%, rgba(204,255,61,.16), transparent 70%),
            radial-gradient(35% 45% at 30% 70%, rgba(124,92,255,.18), transparent 70%),
            radial-gradient(30% 40% at 55% 25%, rgba(255,92,124,.12), transparent 70%);
        }
        .lab-contact-a-line { display: block; overflow: hidden; padding-bottom: .1em; margin-bottom: -.1em; }
        .lab-contact-a-word { display: inline-block; white-space: pre; }
        .lab-contact-a-hchar { display: inline-block; will-change: transform; }
        .lab-contact-a-hl {
          background: linear-gradient(90deg, #ccff3d, #7c5cff 55%, #ff5c7c);
          -webkit-background-clip: text; background-clip: text; color: transparent;
        }
        .lab-contact-a-ul {
          position: absolute; left: 0; right: 0; bottom: -4px; height: 1px;
          background: linear-gradient(90deg, #ccff3d, #7c5cff);
          transform: scaleX(0); transform-origin: right center;
          transition: transform .6s cubic-bezier(.22,1,.36,1);
        }
        .lab-contact-a-link:hover .lab-contact-a-ul,
        .lab-contact-a-link:focus-visible .lab-contact-a-ul { transform: scaleX(1); transform-origin: left center; }

        .lab-contact-a-cta { will-change: transform; }
        .lab-contact-a-blob {
          box-shadow: 0 0 0 1px rgba(204,255,61,.4), 0 30px 120px -20px rgba(204,255,61,.55);
          animation: lab-contact-a-morph 9s ease-in-out infinite;
        }
        .lab-contact-a-fill {
          transform: scale(0); transition: transform .7s cubic-bezier(.22,1,.36,1);
          animation: lab-contact-a-morph 9s ease-in-out infinite reverse;
        }
        .lab-contact-a-cta:hover .lab-contact-a-fill,
        .lab-contact-a-cta:focus-visible .lab-contact-a-fill { transform: scale(1); }
        .lab-contact-a-ring { animation: lab-contact-a-spin 22s linear infinite; }
        .lab-contact-a-cta:hover .lab-contact-a-ring { animation-duration: 7s; }
        .lab-contact-a-ring text { fill: #8a8a93; }
        .lab-contact-a-cta:hover .lab-contact-a-ring text { fill: #ccff3d; }

        @keyframes lab-contact-a-spin { to { transform: rotate(360deg); } }
        @keyframes lab-contact-a-morph {
          0%, 100% { border-radius: 50% 50% 50% 50% / 50% 50% 50% 50%; }
          25% { border-radius: 58% 42% 46% 54% / 46% 56% 44% 54%; }
          50% { border-radius: 44% 56% 58% 42% / 56% 44% 56% 44%; }
          75% { border-radius: 52% 48% 40% 60% / 42% 58% 48% 52%; }
        }

        @media (prefers-reduced-motion: reduce) {
          .lab-contact-a-blob, .lab-contact-a-fill, .lab-contact-a-ring { animation: none !important; }
          .lab-contact-a-ul, .lab-contact-a-fill { transition-duration: .01s !important; }
        }
      `}</style>
    </section>
  );
}
