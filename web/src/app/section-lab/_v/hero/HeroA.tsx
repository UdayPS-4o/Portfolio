"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE from "three";

/* ------------------------------------------------------------------ */
/* Real content (mirrors HeroSchematic)                                */
/* ------------------------------------------------------------------ */
const FULL_NAME = "Uday Pratap Singh Parihar";
const ROLES = "FULL-STACK · RPA & AUTOMATION · REVERSE ENGINEERING";
const COPY =
  "I build production features and ruthless automation: LLM-powered products, agentic workflows, and tools that thrive where the documentation runs out.";

const GLYPHS = "!<>-_\\/[]{}=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

type Mode = "init" | "gl" | "static";

/* ------------------------------------------------------------------ */
/* Shaders                                                             */
/* ------------------------------------------------------------------ */
const VERT = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  attribute float aSpeed;
  attribute float aAlpha;
  uniform float uPixelRatio;
  uniform float uTime;
  varying float vSpeed;
  varying float vSeed;
  varying float vAlpha;
  void main() {
    vSpeed = aSpeed;
    vSeed = aSeed;
    vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float tw = 0.85 + 0.15 * sin(uTime * 2.3 + aSeed * 40.0);
    gl_PointSize = aSize * uPixelRatio * tw * (1.0 + clamp(aSpeed, 0.0, 1.5) * 0.7);
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  uniform vec3 uBase;
  uniform vec3 uAccent;
  uniform vec3 uAccent2;
  uniform float uOpacity;
  varying float vSpeed;
  varying float vSeed;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float a = smoothstep(0.5, 0.05, d);
    vec3 col = mix(uBase, uAccent2, step(0.93, vSeed) * 0.75);
    col = mix(col, uAccent, clamp(vSpeed * 1.4, 0.0, 1.0));
    gl_FragColor = vec4(col, a * vAlpha * uOpacity);
  }
`;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Rasterise the name to an offscreen canvas and return world-space targets. */
function sampleName(w: number, h: number, family: string, target: number): Float32Array {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.floor(w));
  c.height = Math.max(1, Math.floor(h));
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return new Float32Array(0);

  const narrow = w < 640;
  const lines = narrow ? ["UDAY", "PS"] : ["UDAY PS"];
  let fs = narrow ? Math.min(w * 0.34, h * 0.24) : Math.min(w * 0.2, h * 0.36);
  g.font = `800 ${fs}px ${family}`;
  const widest = Math.max(...lines.map((l) => g.measureText(l).width));
  const maxW = w * (narrow ? 0.86 : 0.88);
  if (widest > maxW) fs *= maxW / widest;
  g.font = `800 ${fs}px ${family}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#fff";

  const cy = h * (narrow ? 0.34 : 0.4);
  const lh = fs * 0.92;
  lines.forEach((l, i) => {
    g.fillText(l, w / 2, cy + (i - (lines.length - 1) / 2) * lh);
  });

  const data = g.getImageData(0, 0, c.width, c.height).data;
  let filled = 0;
  for (let y = 0; y < c.height; y += 2) {
    for (let x = 0; x < c.width; x += 2) {
      if (data[(y * c.width + x) * 4 + 3] > 128) filled += 4;
    }
  }
  const step = Math.max(1.6, Math.sqrt(filled / target));
  const out: number[] = [];
  for (let y = 0; y < c.height; y += step) {
    for (let x = 0; x < c.width; x += step) {
      const jx = x + (Math.random() - 0.5) * step * 0.8;
      const jy = y + (Math.random() - 0.5) * step * 0.8;
      const ix = Math.min(c.width - 1, Math.max(0, Math.round(jx)));
      const iy = Math.min(c.height - 1, Math.max(0, Math.round(jy)));
      if (data[(iy * c.width + ix) * 4 + 3] > 128) {
        out.push(jx - w / 2, h / 2 - jy);
      }
    }
  }
  return new Float32Array(out);
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */
/**
 * HeroA — "Particle Signal".
 * ~11k GPU points assemble the name from a scattered field in a left→right
 * sweep, spring-held to rasterised glyph targets. The cursor is a vortex:
 * it repels + swirls particles (and drags them along with its velocity),
 * fast particles heat to accent. Click/tap fires a shockwave. After the
 * assembly the role line scramble-decodes, copy + CTAs rise in. Scrolling
 * away dissolves the name into drifting dust with depth parallax.
 */
export default function HeroA() {
  const root = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const roleRef = useRef<HTMLParagraphElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const fpsRef = useRef<HTMLSpanElement>(null);
  const [mode, setMode] = useState<Mode>("init");

  useEffect(() => {
    const section = root.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setMode("static");
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setMode("static");
      return;
    }
    setMode("gl");

    gsap.registerPlugin(ScrollTrigger);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1000, 1000);
    camera.position.z = 10;

    const makeMaterial = (opacity: number) =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uPixelRatio: { value: dpr },
          uTime: { value: 0 },
          uOpacity: { value: opacity },
          uBase: { value: new THREE.Color("#dcdce4") },
          uAccent: { value: new THREE.Color("#ccff3d") },
          uAccent2: { value: new THREE.Color("#7c5cff") },
        },
      });

    const nameMat = makeMaterial(0.9);
    const dustMat = makeMaterial(0.55);

    /* ---------------- sizing ---------------- */
    let W = section.clientWidth;
    let H = section.clientHeight;
    const fit = () => {
      W = section.clientWidth;
      H = section.clientHeight;
      renderer.setSize(W, H, false);
      camera.left = -W / 2;
      camera.right = W / 2;
      camera.top = H / 2;
      camera.bottom = -H / 2;
      camera.updateProjectionMatrix();
    };
    fit();

    /* ---------------- name particles ---------------- */
    let N = 0;
    let pos = new Float32Array(0);
    let vel = new Float32Array(0);
    let tgt: Float32Array = new Float32Array(0);
    let dir = new Float32Array(0); // dissolve direction per particle
    let delay = new Float32Array(0);
    let seed = new Float32Array(0);
    let speedAttr = new Float32Array(0);
    let alphaAttr = new Float32Array(0);
    let geo = new THREE.BufferGeometry();
    const points = new THREE.Points(geo, nameMat);
    points.frustumCulled = false;
    scene.add(points);

    const family = (() => {
      const v = getComputedStyle(document.body).getPropertyValue("--font-display").trim();
      return v ? `${v}, ui-sans-serif, system-ui, sans-serif` : "ui-sans-serif, system-ui, sans-serif";
    })();

    const build = (intro: boolean) => {
      const budget = W < 768 ? 4800 : 11000;
      const t2 = sampleName(W, H, family, budget);
      const n = t2.length / 2;
      const oldPos = pos;
      const oldN = N;
      N = n;
      pos = new Float32Array(n * 3);
      vel = new Float32Array(n * 2);
      tgt = t2;
      dir = new Float32Array(n * 2);
      delay = new Float32Array(n);
      seed = new Float32Array(n);
      speedAttr = new Float32Array(n);
      alphaAttr = new Float32Array(n);
      const sizes = new Float32Array(n);

      let minX = Infinity;
      let maxX = -Infinity;
      for (let i = 0; i < n; i++) {
        minX = Math.min(minX, t2[i * 2]);
        maxX = Math.max(maxX, t2[i * 2]);
      }
      const span = Math.max(1, maxX - minX);

      for (let i = 0; i < n; i++) {
        const s = Math.random();
        seed[i] = s;
        sizes[i] = 1.1 + Math.random() * 1.7 + (s > 0.97 ? 1.6 : 0);
        alphaAttr[i] = 0.55 + Math.random() * 0.45;
        const ang = Math.random() * Math.PI * 2;
        dir[i * 2] = Math.cos(ang) * (0.4 + Math.random());
        dir[i * 2 + 1] = Math.sin(ang) * (0.4 + Math.random()) + 0.6;
        if (intro) {
          // scattered field, wider than viewport
          pos[i * 3] = (Math.random() - 0.5) * W * 1.5;
          pos[i * 3 + 1] = (Math.random() - 0.5) * H * 1.5;
          const nx = (t2[i * 2] - minX) / span;
          delay[i] = 0.25 + nx * 1.1 + Math.random() * 0.45;
        } else if (i < oldN) {
          pos[i * 3] = oldPos[i * 3];
          pos[i * 3 + 1] = oldPos[i * 3 + 1];
        } else {
          pos[i * 3] = t2[i * 2] + (Math.random() - 0.5) * 80;
          pos[i * 3 + 1] = t2[i * 2 + 1] + (Math.random() - 0.5) * 80;
        }
      }

      geo.dispose();
      geo = new THREE.BufferGeometry();
      const pAttr = new THREE.BufferAttribute(pos, 3);
      pAttr.setUsage(THREE.DynamicDrawUsage);
      const sAttr = new THREE.BufferAttribute(speedAttr, 1);
      sAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute("position", pAttr);
      geo.setAttribute("aSpeed", sAttr);
      geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
      geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
      geo.setAttribute("aAlpha", new THREE.BufferAttribute(alphaAttr, 1));
      points.geometry = geo;
      if (countRef.current) countRef.current.textContent = n.toLocaleString("en-US");
    };

    /* ---------------- ambient dust (depth layer) ---------------- */
    const DUST = W < 768 ? 220 : 520;
    const dustGeo = new THREE.BufferGeometry();
    {
      const p = new Float32Array(DUST * 3);
      const sz = new Float32Array(DUST);
      const sd = new Float32Array(DUST);
      const sp = new Float32Array(DUST);
      const al = new Float32Array(DUST);
      for (let i = 0; i < DUST; i++) {
        p[i * 3] = (Math.random() - 0.5) * 2600;
        p[i * 3 + 1] = (Math.random() - 0.5) * 1800;
        sz[i] = 0.8 + Math.random() * 1.4;
        sd[i] = Math.random();
        al[i] = 0.15 + Math.random() * 0.4;
      }
      dustGeo.setAttribute("position", new THREE.BufferAttribute(p, 3));
      dustGeo.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
      dustGeo.setAttribute("aSeed", new THREE.BufferAttribute(sd, 1));
      dustGeo.setAttribute("aSpeed", new THREE.BufferAttribute(sp, 1));
      dustGeo.setAttribute("aAlpha", new THREE.BufferAttribute(al, 1));
    }
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    scene.add(dust);

    /* ---------------- input ---------------- */
    const mouse = { x: 99999, y: 99999, vx: 0, vy: 0, active: false, nx: 0, ny: 0 };
    let lastMX = 0;
    let lastMY = 0;
    const onMove = (e: PointerEvent) => {
      const r = section.getBoundingClientRect();
      const x = e.clientX - r.left - W / 2;
      const y = H / 2 - (e.clientY - r.top);
      if (mouse.active) {
        mouse.vx = mouse.vx * 0.5 + (x - lastMX) * 0.5;
        mouse.vy = mouse.vy * 0.5 + (y - lastMY) * 0.5;
      }
      lastMX = x;
      lastMY = y;
      mouse.x = x;
      mouse.y = y;
      mouse.active = true;
      mouse.nx = x / (W / 2);
      mouse.ny = y / (H / 2);
    };
    const onLeave = () => {
      mouse.active = false;
      mouse.x = 99999;
      mouse.y = 99999;
    };
    const onDown = (e: PointerEvent) => {
      const tgtEl = e.target as HTMLElement | null;
      if (tgtEl && tgtEl.closest("a,button")) return;
      onMove(e);
      const R = Math.min(W, H) * 0.55;
      for (let i = 0; i < N; i++) {
        const dx = pos[i * 3] - mouse.x;
        const dy = pos[i * 3 + 1] - mouse.y;
        const d = Math.sqrt(dx * dx + dy * dy) + 0.001;
        if (d < R) {
          const f = (1 - d / R) * 26;
          vel[i * 2] += (dx / d) * f;
          vel[i * 2 + 1] += (dy / d) * f;
        }
      }
    };
    section.addEventListener("pointermove", onMove);
    section.addEventListener("pointerleave", onLeave);
    section.addEventListener("pointerdown", onDown);

    /* ---------------- scroll ---------------- */
    let scrollP = 0;

    /* ---------------- loop ---------------- */
    let raf = 0;
    let running = true;
    let inView = true;
    let last = performance.now();
    let simT = 0;
    let fpsAcc = 0;
    let fpsN = 0;
    let dustX = 0;
    let dustY = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dtRaw = Math.min(0.05, (now - last) / 1000);
      last = now;
      simT += dtRaw;
      const f = dtRaw * 60;

      fpsAcc += dtRaw;
      fpsN++;
      if (fpsAcc > 0.5) {
        if (fpsRef.current) fpsRef.current.textContent = String(Math.round(fpsN / fpsAcc));
        fpsAcc = 0;
        fpsN = 0;
      }

      const dis = smooth(0.04, 0.8, scrollP);
      const spread = Math.max(W, H) * 0.55;
      const R = Math.max(90, Math.min(W, H) * 0.17);
      const R2 = R * R;
      const k = 0.05 * f;
      const damp = Math.pow(0.86, f);
      const mx = mouse.x;
      const my = mouse.y;
      const mvx = mouse.vx;
      const mvy = mouse.vy;
      mouse.vx *= Math.pow(0.85, f);
      mouse.vy *= Math.pow(0.85, f);

      for (let i = 0; i < N; i++) {
        const i2 = i * 2;
        const i3 = i * 3;
        let x = pos[i3];
        let y = pos[i3 + 1];
        let vx = vel[i2];
        let vy = vel[i2 + 1];
        const s = seed[i];

        if (simT < delay[i]) {
          // pre-assembly drift
          vx += Math.sin(simT * 0.9 + s * 31) * 0.04 * f;
          vy += Math.cos(simT * 0.7 + s * 17) * 0.04 * f;
          vx *= Math.pow(0.97, f);
          vy *= Math.pow(0.97, f);
        } else {
          // idle shimmer + dissolve offset
          const sh = 1.2;
          const tx =
            tgt[i2] + Math.sin(simT * 1.3 + s * 50) * sh + dir[i2] * dis * spread * (0.4 + s);
          const ty =
            tgt[i2 + 1] +
            Math.cos(simT * 1.1 + s * 70) * sh +
            dir[i2 + 1] * dis * spread * (0.4 + s) +
            Math.sin(simT * 0.6 + s * 9) * dis * 40;
          vx += (tx - x) * k;
          vy += (ty - y) * k;
          vx *= damp;
          vy *= damp;
        }

        // cursor vortex: repel + tangential swirl + velocity drag
        const dx = x - mx;
        const dy = y - my;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const d = Math.sqrt(d2) + 0.001;
          const q = 1 - d / R;
          const fr = q * q * 7 * f;
          const nx = dx / d;
          const ny = dy / d;
          vx += nx * fr - ny * fr * 0.8;
          vy += ny * fr + nx * fr * 0.8;
          vx += mvx * q * 0.12 * f;
          vy += mvy * q * 0.12 * f;
        }

        x += vx * f;
        y += vy * f;
        pos[i3] = x;
        pos[i3 + 1] = y;
        vel[i2] = vx;
        vel[i2 + 1] = vy;
        speedAttr[i] = Math.min(1.5, Math.sqrt(vx * vx + vy * vy) / 9);
      }

      const pa = geo.getAttribute("position") as THREE.BufferAttribute | undefined;
      const sa = geo.getAttribute("aSpeed") as THREE.BufferAttribute | undefined;
      if (pa) pa.needsUpdate = true;
      if (sa) sa.needsUpdate = true;

      // depth parallax: name lags the scroll, dust lags less and follows cursor
      points.position.y = -scrollP * H * 0.35;
      nameMat.uniforms.uOpacity.value = 0.9 * (1 - dis * 0.85);
      const dtx = mouse.active ? -mouse.nx * 24 : 0;
      const dty = mouse.active ? -mouse.ny * 16 : 0;
      dustX += (dtx - dustX) * 0.04 * f;
      dustY += (dty - dustY) * 0.04 * f;
      dust.position.x = dustX;
      dust.position.y = dustY - scrollP * H * 0.12 + Math.sin(simT * 0.15) * 6;
      dust.rotation.z = simT * 0.004;

      nameMat.uniforms.uTime.value = simT;
      dustMat.uniforms.uTime.value = simT;
      renderer.render(scene, camera);
    };

    const setRunning = () => {
      const should = inView && !document.hidden;
      if (should && !running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      } else if (!should && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        setRunning();
      },
      { threshold: 0 },
    );
    io.observe(section);
    const onVis = () => setRunning();
    document.addEventListener("visibilitychange", onVis);

    let resizeTimer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        const pw = W;
        const ph = H;
        fit();
        if (Math.abs(pw - W) > 2 || Math.abs(ph - H) > 60) build(false);
      }, 140);
    });

    /* ---------------- choreography ---------------- */
    let disposed = false;
    const ctx = gsap.context(() => {
      const reveal = section.querySelectorAll<HTMLElement>(".lab-hero-a-reveal");
      gsap.set(reveal, { autoAlpha: 0, y: 18 });

      const tl = gsap.timeline({ delay: 0.15 });
      tl.to(section.querySelectorAll(".lab-hero-a-hud"), {
        autoAlpha: 1,
        y: 0,
        duration: 0.8,
        stagger: 0.08,
        ease: "power3.out",
      })
        .add(() => {
          const el = roleRef.current;
          if (!el) return;
          gsap.set(el, { autoAlpha: 1, y: 0 });
          const proxy = { p: 0 };
          gsap.to(proxy, {
            p: 1,
            duration: 1.5,
            ease: "power2.inOut",
            onUpdate: () => {
              const n = ROLES.length;
              const shown = Math.floor(proxy.p * n);
              const lead = Math.min(n, shown + 8);
              let out = ROLES.slice(0, shown);
              for (let i = shown; i < lead; i++) {
                const ch = ROLES[i];
                out += ch === " " || ch === "·" ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0];
              }
              el.textContent = out;
            },
            onComplete: () => {
              el.textContent = ROLES;
            },
          });
        }, 1.55)
        .to(
          section.querySelectorAll(".lab-hero-a-rise"),
          { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1, ease: "power3.out" },
          2.15,
        );

      if (contentRef.current) {
        gsap.to(contentRef.current, {
          y: -80,
          autoAlpha: 0.0,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: "bottom 25%",
            scrub: true,
          },
        });
      }

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom top",
        onUpdate: (self) => {
          scrollP = self.progress;
        },
      });
    }, section);

    const start = () => {
      if (disposed) return;
      build(true);
      ro.observe(section);
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    // wait for the display font so the rasterised glyphs match the brand face
    const fontsReady: Promise<unknown> =
      "fonts" in document && document.fonts ? document.fonts.ready : Promise.resolve();
    const fontTimeout = new Promise<void>((r) => window.setTimeout(r, 900));
    void Promise.race([fontsReady, fontTimeout]).then(start, start);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      ctx.revert();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      section.removeEventListener("pointerdown", onDown);
      scene.remove(points);
      scene.remove(dust);
      geo.dispose();
      dustGeo.dispose();
      nameMat.dispose();
      dustMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    };
  }, []);

  const isStatic = mode === "static";

  return (
    <section
      ref={root}
      data-mode={mode}
      aria-label="Introduction"
      className="lab-hero-a-root relative isolate min-h-screen w-full overflow-hidden bg-bg text-text"
    >
      <style>{`
        .lab-hero-a-root[data-mode="init"] .lab-hero-a-reveal,
        .lab-hero-a-root[data-mode="gl"] .lab-hero-a-reveal { opacity: 0; visibility: hidden; }
        .lab-hero-a-vignette {
          background:
            radial-gradient(120% 80% at 50% 38%, transparent 40%, rgba(7,7,9,.85) 100%),
            radial-gradient(40% 30% at 50% 40%, rgba(124,92,255,.08), transparent 70%);
        }
        .lab-hero-a-grain {
          background-image: repeating-linear-gradient(0deg, rgba(255,255,255,.018) 0 1px, transparent 1px 3px);
          mix-blend-mode: overlay;
        }
        .lab-hero-a-static-name {
          font-size: clamp(4.5rem, 19vw, 18rem);
          line-height: .86;
          letter-spacing: -.04em;
          background: linear-gradient(180deg, #ededf0 30%, rgba(237,237,240,.35));
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .lab-hero-a-cta-fill::before {
          content: ""; position: absolute; inset: 0; background: #ccff3d;
          transform: scaleX(1); transform-origin: left;
          transition: transform .5s cubic-bezier(.22,1,.36,1);
        }
        .lab-hero-a-cta-fill:hover::before { transform: scaleX(0); transform-origin: right; }
        .lab-hero-a-dot { animation: lab-hero-a-pulse 1.8s ease-in-out infinite; }
        @keyframes lab-hero-a-pulse { 0%,100% { opacity: 1 } 50% { opacity: .25 } }
        @media (prefers-reduced-motion: reduce) { .lab-hero-a-dot { animation: none; } }
      `}</style>

      {/* WebGL field */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full ${isStatic ? "hidden" : "block"}`}
      />
      <div aria-hidden="true" className="lab-hero-a-vignette pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="lab-hero-a-grain pointer-events-none absolute inset-0" />

      {/* accessible heading — the particles are decorative */}
      <h1 className="sr-only">{FULL_NAME} — Uday PS</h1>

      {/* static fallback name (reduced motion / no WebGL) */}
      {isStatic && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[22%] flex justify-center px-6 text-center md:top-[26%]"
        >
          <span className="lab-hero-a-static-name font-display font-extrabold">UDAY PS</span>
        </div>
      )}

      {/* HUD corners */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between px-[var(--pad,1.5rem)] pt-24 font-mono text-[.62rem] uppercase tracking-[.24em] text-muted md:pt-28">
        <div className="lab-hero-a-reveal lab-hero-a-hud flex items-center gap-2">
          <span className="lab-hero-a-dot inline-block h-1.5 w-1.5 rounded-full bg-accent" />
          00 / Signal
        </div>
        <div className="lab-hero-a-reveal lab-hero-a-hud hidden text-right md:block">
          <div>
            Particles <span ref={countRef} className="text-text">—</span>
          </div>
          <div className="mt-1 text-faint">
            <span ref={fpsRef}>—</span> fps · WebGL
          </div>
        </div>
      </div>

      {/* content */}
      <div
        ref={contentRef}
        className="relative z-10 flex min-h-screen flex-col justify-end px-[var(--pad,1.5rem)] pb-14 md:pb-16"
      >
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-7">
            <p className="lab-hero-a-reveal lab-hero-a-hud mb-4 font-mono text-[.66rem] uppercase tracking-[.28em] text-faint">
              {FULL_NAME}
            </p>
            <p
              ref={roleRef}
              aria-label={ROLES}
              className="lab-hero-a-reveal min-h-[1.5em] font-mono text-[.72rem] uppercase tracking-[.2em] text-accent md:text-[.82rem]"
            >
              {ROLES}
            </p>
            <p className="lab-hero-a-reveal lab-hero-a-rise mt-5 max-w-[46ch] text-[1.02rem] leading-relaxed text-muted md:text-[1.12rem]">
              {COPY}
            </p>
          </div>

          <div className="flex flex-col gap-4 md:col-span-5 md:items-end">
            <div className="flex gap-3 max-md:flex-col">
              <a
                href="#projects"
                data-cursor="hover"
                className="lab-hero-a-reveal lab-hero-a-rise lab-hero-a-cta-fill group relative inline-flex items-center justify-center overflow-hidden border border-accent px-7 py-4 font-mono text-[.66rem] uppercase tracking-[.24em]"
              >
                <span className="relative z-10 text-bg transition-colors duration-500 group-hover:text-accent">
                  View case files
                </span>
              </a>
              <a
                href="#contact"
                data-cursor="hover"
                className="lab-hero-a-reveal lab-hero-a-rise inline-flex items-center justify-center border border-line px-7 py-4 font-mono text-[.66rem] uppercase tracking-[.24em] text-muted transition-colors duration-300 hover:border-accent hover:text-accent"
              >
                Transmit
              </a>
            </div>
            {!isStatic && (
              <p className="lab-hero-a-reveal lab-hero-a-rise hidden font-mono text-[.6rem] uppercase tracking-[.24em] text-faint md:block">
                Move to disturb · click to pulse · scroll to dissolve
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
