"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import * as THREE from "three";
import { PROJECTS } from "@/lib/projects";
import { prefersReduced } from "@/lib/mythic/motion";

/**
 * Projects — variant C: a WebGL cylinder gallery.
 * Cards (textures drawn from public/assets/project-*.svg) sit on a curved
 * carousel. Drag / scroll rotates it with inertia and snapping; the front card
 * grows and an HTML dossier animates in beside it. Hover lifts and bends a card.
 * Falls back to a 2D grid when WebGL is unavailable.
 */

const N = PROJECTS.length;
const COPIES = N < 6 ? 2 : 1; // fill the ring when there are only a few projects
const SLOTS = N * COPIES;
const STEP = (Math.PI * 2) / SLOTS;
const CARD_W = 1.6;
const CARD_H = 1.0;
const RADIUS = Math.max(2.2, (CARD_W * 1.18) / (2 * Math.sin(STEP / 2)));
const ACCENT = "#ccff3d";

const mod = (a: number, n: number) => ((a % n) + n) % n;
const pad2 = (n: number) => String(n).padStart(2, "0");

const VERT = /* glsl */ `
  uniform float uBend;
  uniform float uHalfW;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float nx = p.x / uHalfW;
    p.z -= uBend * nx * nx;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform float uDim;
  uniform float uHover;
  uniform float uFront;
  uniform vec3 uAccent;
  varying vec2 vUv;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    vec3 base = mix(vec3(0.06, 0.06, 0.08), t.rgb, uHasMap);
    vec3 col = base * uDim;
    // scanline sheen on the front card
    col += uFront * 0.035 * sin(vUv.y * 380.0);
    vec2 d = min(vUv, 1.0 - vUv);
    float edge = 1.0 - smoothstep(0.0, 0.012, min(d.x, d.y * 1.6));
    col = mix(col, uAccent, edge * clamp(0.18 + uHover * 0.8 + uFront * 0.5, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Paint a card face: the project SVG plus an index/title band, into a canvas. */
function paintCard(
  canvas: HTMLCanvasElement,
  idx: number,
  img: HTMLImageElement | null,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  const p = PROJECTS[idx];
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#15151b");
  g.addColorStop(1, "#0a0a0d");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (img && img.naturalWidth !== 0) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const iw = img.naturalWidth * s;
    const ih = img.naturalHeight * s;
    ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
  } else if (img) {
    ctx.drawImage(img, 0, 0, W, H);
  }
  const band = ctx.createLinearGradient(0, H * 0.55, 0, H);
  band.addColorStop(0, "rgba(5,5,7,0)");
  band.addColorStop(1, "rgba(5,5,7,0.92)");
  ctx.fillStyle = band;
  ctx.fillRect(0, H * 0.55, W, H * 0.45);
  ctx.fillStyle = ACCENT;
  ctx.font = "600 30px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.fillText(`${pad2(idx + 1)} / ${pad2(N)}  ·  ${p.year}`, 44, H - 108);
  ctx.fillStyle = "#f4f4f5";
  ctx.font = "700 58px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(p.title, 44, H - 46);
}

export default function ProjectsC() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const go = useRef<(delta: number) => void>(() => {});
  const goTo = useRef<(idx: number) => void>(() => {});
  const [active, setActive] = useState(0);
  const [gl, setGl] = useState<boolean | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    setGl(hasWebGL());
  }, []);

  /* ---------------- WebGL carousel ---------------- */
  useEffect(() => {
    if (!gl) return;
    const host = stage.current;
    const section = root.current;
    if (!host || !section) return;
    gsap.registerPlugin(ScrollTrigger);
    const reduced = prefersReduced();

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.className = "lab-proj-c-canvas";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0.35, 4.6);
    camera.lookAt(0, 0, -0.4);

    const ring = new THREE.Group();
    ring.position.z = -RADIUS;
    scene.add(ring);

    const geometry = new THREE.PlaneGeometry(CARD_W, CARD_H, 32, 1);
    const textures: THREE.Texture[] = [];
    const materials: THREE.ShaderMaterial[] = [];
    const meshes: THREE.Mesh[] = [];
    const hoverAmt = new Float32Array(SLOTS);
    const images: HTMLImageElement[] = [];
    const accent = new THREE.Color(ACCENT);

    // one texture per project, shared across ring copies
    const projTex = PROJECTS.map((p, idx) => {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 640;
      paintCard(c, idx, null);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      textures.push(tex);
      if (p.image) {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          paintCard(c, idx, img);
          tex.needsUpdate = true;
        };
        img.src = p.image;
        images.push(img);
      }
      return tex;
    });

    for (let i = 0; i < SLOTS; i++) {
      const mat = new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        side: THREE.DoubleSide,
        uniforms: {
          uMap: { value: projTex[i % N] },
          uHasMap: { value: 1 },
          uDim: { value: 1 },
          uHover: { value: 0 },
          uFront: { value: 0 },
          uBend: { value: 0.1 },
          uHalfW: { value: CARD_W / 2 },
          uAccent: { value: accent },
        },
      });
      materials.push(mat);
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.userData.slot = i;
      ring.add(mesh);
      meshes.push(mesh);
    }

    /* --- motion state --- */
    let pos = 0; // current ring position, in slots
    let target = 0;
    let vel = 0;
    let isDown = false;
    let moved = 0;
    let lastX = 0;
    let lastT = 0;
    let hovered = -1;
    let lastActive = 0;
    let visible = true;
    let raf = 0;
    let snapTimer: ReturnType<typeof setTimeout> | undefined;
    const ease = reduced ? 1 : 0.085;

    go.current = (delta: number) => {
      target = Math.round(target) + delta;
      vel = 0;
    };
    goTo.current = (idx: number) => {
      const cur = Math.round(target);
      const curIdx = mod(cur, N);
      let d = idx - curIdx;
      if (d > N / 2) d -= N;
      if (d < -N / 2) d += N;
      target = cur + d;
      vel = 0;
    };

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // pull the camera back on narrow screens so the front card fits
      camera.position.z = w / h < 1 ? 6.4 : 4.6;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pick = (e: PointerEvent): number => {
      const r = renderer.domElement.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const hit = raycaster.intersectObjects(meshes, false)[0];
      return hit ? (hit.object.userData.slot as number) : -1;
    };

    const pxPerSlot = () => Math.max(160, host.clientWidth * 0.32);

    const onDown = (e: PointerEvent) => {
      isDown = true;
      moved = 0;
      lastX = e.clientX;
      lastT = performance.now();
      vel = 0;
      renderer.domElement.setPointerCapture(e.pointerId);
      setDragging(true);
    };
    const onMove = (e: PointerEvent) => {
      if (isDown) {
        const now = performance.now();
        const dx = e.clientX - lastX;
        moved += Math.abs(dx);
        const ds = -dx / pxPerSlot();
        pos += ds;
        target = pos;
        const dt = Math.max(1, now - lastT);
        vel = vel * 0.6 + (ds / dt) * 16 * 0.4; // slots per frame
        lastX = e.clientX;
        lastT = now;
      } else if (e.pointerType === "mouse") {
        hovered = pick(e);
        renderer.domElement.style.cursor = hovered >= 0 ? "pointer" : "grab";
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!isDown) return;
      isDown = false;
      setDragging(false);
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
      if (moved < 6) {
        // treat as click: bring the clicked card to the front
        const slot = pick(e);
        if (slot >= 0) {
          const theta = mod(slot - pos + SLOTS / 2, SLOTS) - SLOTS / 2;
          target = Math.round(pos + theta);
        }
        vel = 0;
        return;
      }
      // inertia: fling, then snap to the nearest card
      const fling = reduced ? 0 : vel * 14;
      target = Math.round(pos + fling);
      vel = 0;
    };
    const onLeave = () => {
      hovered = -1;
    };

    const cvs = renderer.domElement;
    cvs.addEventListener("pointerdown", onDown);
    cvs.addEventListener("pointermove", onMove);
    cvs.addEventListener("pointerup", onUp);
    cvs.addEventListener("pointercancel", onUp);
    cvs.addEventListener("pointerleave", onLeave);

    // scroll drives the ring through the projects while the section passes
    let st: ScrollTrigger | null = null;
    if (!reduced) {
      let lastProg = 0;
      st = ScrollTrigger.create({
        trigger: section,
        start: "top 70%",
        end: "bottom 30%",
        onUpdate: (self) => {
          if (isDown) return;
          const d = (self.progress - lastProg) * (N - 1);
          lastProg = self.progress;
          target += d;
          if (snapTimer) clearTimeout(snapTimer);
          snapTimer = setTimeout(() => {
            target = Math.round(target);
          }, 160);
        },
      });
    }

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(tick);
      },
      { rootMargin: "120px" },
    );
    io.observe(host);

    const clock = new THREE.Clock();
    function tick() {
      raf = 0;
      if (!visible) return;
      const t = clock.getElapsedTime();
      if (!isDown) pos += (target - pos) * ease;
      if (Math.abs(target - pos) < 0.0005) pos = target;

      for (let i = 0; i < SLOTS; i++) {
        const mesh = meshes[i];
        const mat = materials[i];
        const theta = (i - pos) * STEP;
        const front = Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(theta), Math.cos(theta))) / STEP);
        const h = hoverAmt[i] + ((hovered === i ? 1 : 0) - hoverAmt[i]) * (reduced ? 1 : 0.12);
        hoverAmt[i] = h;
        const scale = 1 + front * 0.32 + h * 0.04;
        mesh.position.set(Math.sin(theta) * RADIUS, h * 0.14 + (reduced ? 0 : Math.sin(t * 0.8 + i) * 0.015), Math.cos(theta) * RADIUS);
        mesh.rotation.set(0, theta, 0);
        mesh.scale.setScalar(scale);
        const facing = Math.cos(theta);
        mat.uniforms.uDim.value = 0.18 + 0.82 * Math.max(0, facing) * (0.55 + 0.45 * front);
        mat.uniforms.uHover.value = h;
        mat.uniforms.uFront.value = front;
        mat.uniforms.uBend.value = 0.08 + h * 0.16 - front * 0.04;
      }
      ring.rotation.x = reduced ? 0 : Math.sin(t * 0.3) * 0.015;
      renderer.render(scene, camera);

      const act = mod(Math.round(pos), N);
      if (act !== lastActive) {
        lastActive = act;
        setActive(act);
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      visible = false;
      if (snapTimer) clearTimeout(snapTimer);
      st?.kill();
      io.disconnect();
      ro.disconnect();
      cvs.removeEventListener("pointerdown", onDown);
      cvs.removeEventListener("pointermove", onMove);
      cvs.removeEventListener("pointerup", onUp);
      cvs.removeEventListener("pointercancel", onUp);
      cvs.removeEventListener("pointerleave", onLeave);
      images.forEach((img) => {
        img.onload = null;
      });
      geometry.dispose();
      materials.forEach((m) => m.dispose());
      textures.forEach((tx) => tx.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      cvs.remove();
      go.current = () => {};
      goTo.current = () => {};
    };
  }, [gl]);

  /* ---------------- details panel transition ---------------- */
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const items = el.querySelectorAll<HTMLElement>("[data-lab-anim]");
    if (prefersReduced()) {
      gsap.set(items, { opacity: 1, y: 0, filter: "none" });
      return;
    }
    const ctx = gsap.context(() => {
      gsap.fromTo(
        items,
        { opacity: 0, y: 22, filter: "blur(6px)" },
        { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.7, stagger: 0.055, ease: "expo.out" },
      );
      gsap.fromTo(
        el.querySelector(".lab-proj-c-bar"),
        { scaleX: 0 },
        { scaleX: 1, duration: 0.9, ease: "expo.out", transformOrigin: "0% 50%" },
      );
    }, el);
    return () => ctx.revert();
  }, [active, gl]);

  /* ---------------- section intro ---------------- */
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReduced()) return;
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.from(".lab-proj-c-head > *", {
        y: 40,
        opacity: 0,
        duration: 0.9,
        stagger: 0.08,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 78%", once: true },
      });
      gsap.from(".lab-proj-c-stage", {
        opacity: 0,
        scale: 0.94,
        duration: 1.2,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 70%", once: true },
      });
    }, el);
    return () => ctx.revert();
  }, [gl]);

  const p = PROJECTS[active];

  return (
    <section
      ref={root}
      aria-labelledby="lab-proj-c-title"
      className="lab-proj-c relative overflow-hidden py-24 md:py-32"
      style={{ paddingInline: "var(--pad)" }}
    >
      <style>{`
        .lab-proj-c { color: #f4f4f5; }
        .lab-proj-c-stage { position: relative; height: clamp(360px, 62vh, 640px); touch-action: pan-y; }
        .lab-proj-c-stage::before {
          content: ""; position: absolute; inset: 10% 8% 0; pointer-events: none;
          background: radial-gradient(60% 50% at 50% 60%, rgba(124,92,255,.18), transparent 70%),
                      radial-gradient(40% 30% at 50% 85%, rgba(204,255,61,.08), transparent 70%);
          filter: blur(20px);
        }
        .lab-proj-c-floor {
          position: absolute; left: 0; right: 0; bottom: 4%; height: 38%; pointer-events: none;
          background-image: linear-gradient(rgba(255,255,255,.06) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(255,255,255,.06) 1px, transparent 1px);
          background-size: 48px 48px;
          transform: perspective(500px) rotateX(62deg); transform-origin: 50% 100%;
          mask-image: linear-gradient(to top, #000 0%, transparent 85%);
          -webkit-mask-image: linear-gradient(to top, #000 0%, transparent 85%);
        }
        .lab-proj-c-canvas { position: absolute; inset: 0; width: 100% !important; height: 100% !important; cursor: grab; display: block; }
        .lab-proj-c-stage[data-dragging="true"] .lab-proj-c-canvas { cursor: grabbing; }
        .lab-proj-c-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .14em; text-transform: uppercase; }
        .lab-proj-c-desc strong { color: var(--accent, #ccff3d); font-weight: 600; }
        .lab-proj-c-btn {
          display: inline-grid; place-items: center; width: 44px; height: 44px; border-radius: 999px;
          border: 1px solid rgba(255,255,255,.16); transition: border-color .3s var(--ease), background .3s var(--ease), transform .3s var(--ease);
        }
        .lab-proj-c-btn:hover { border-color: var(--accent, #ccff3d); background: rgba(204,255,61,.08); }
        .lab-proj-c-btn:active { transform: scale(.94); }
        .lab-proj-c-btn:focus-visible, .lab-proj-c-dot:focus-visible { outline: 2px solid var(--accent, #ccff3d); outline-offset: 3px; }
        .lab-proj-c-dot { height: 4px; border-radius: 4px; background: rgba(255,255,255,.18); transition: width .5s var(--ease), background .5s var(--ease); }
        .lab-proj-c-dot[aria-current="true"] { background: var(--accent, #ccff3d); }
        .lab-proj-c-bar { height: 1px; background: linear-gradient(90deg, var(--accent, #ccff3d), transparent); }
        .lab-proj-c-card { transition: transform .5s var(--ease), border-color .5s var(--ease); }
        .lab-proj-c-card:hover { transform: translateY(-6px); border-color: rgba(204,255,61,.5); }
      `}</style>

      <div className="lab-proj-c-head mb-10 flex flex-wrap items-end justify-between gap-6 md:mb-14">
        <div>
          <p className="lab-proj-c-mono mb-3 text-xs" style={{ color: "var(--accent)" }}>
            03 — Selected work
          </p>
          <h2 id="lab-proj-c-title" className="text-4xl font-semibold leading-[1.02] tracking-tight md:text-6xl">
            Systems that <span style={{ color: "var(--accent)" }}>shouldn&apos;t</span> work.
          </h2>
        </div>
        {gl && (
          <p className="lab-proj-c-mono max-w-xs text-[11px] text-white/45">
            Drag the ring, scroll the page, or tap a card to bring it forward.
          </p>
        )}
      </div>

      {gl === false ? (
        /* ---------- 2D fallback ---------- */
        <div className="grid gap-6 md:grid-cols-2">
          {PROJECTS.map((proj, i) => (
            <article
              key={proj.title}
              className="lab-proj-c-card overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
            >
              {proj.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={proj.image} alt="" className="aspect-[16/10] w-full object-cover" loading="lazy" />
              )}
              <div className="p-6">
                <p className="lab-proj-c-mono mb-2 text-[11px] text-white/50">
                  {pad2(i + 1)} · {proj.client} · {proj.year}
                </p>
                <h3 className="mb-3 text-2xl font-semibold">{proj.title}</h3>
                <p
                  className="lab-proj-c-desc mb-4 text-sm leading-relaxed text-white/65"
                  dangerouslySetInnerHTML={{ __html: proj.desc }}
                />
                <p className="mb-4 text-sm" style={{ color: "var(--accent)" }}>
                  {proj.highlight}
                </p>
                <ul className="flex flex-wrap gap-2">
                  {proj.stack.map((s) => (
                    <li key={s} className="lab-proj-c-mono rounded-full border border-white/12 px-3 py-1 text-[10px] text-white/60">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      ) : (
        /* ---------- 3D gallery + dossier ---------- */
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-14">
          <div>
            <div ref={stage} className="lab-proj-c-stage" data-dragging={dragging ? "true" : "false"}>
              <div className="lab-proj-c-floor" aria-hidden="true" />
            </div>
            <div className="mt-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2" role="tablist" aria-label="Projects">
                {PROJECTS.map((proj, i) => (
                  <button
                    key={proj.title}
                    type="button"
                    role="tab"
                    aria-selected={i === active}
                    aria-current={i === active ? "true" : "false"}
                    aria-label={proj.title}
                    className="lab-proj-c-dot"
                    style={{ width: i === active ? 40 : 14 }}
                    onClick={() => goTo.current(i)}
                  />
                ))}
              </div>
              <div className="flex items-center gap-3">
                <span className="lab-proj-c-mono text-xs text-white/50">
                  <span style={{ color: "var(--accent)" }}>{pad2(active + 1)}</span> / {pad2(N)}
                </span>
                <button type="button" className="lab-proj-c-btn" aria-label="Previous project" onClick={() => go.current(-1)}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
                <button type="button" className="lab-proj-c-btn" aria-label="Next project" onClick={() => go.current(1)}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div ref={panel} key={active} aria-live="polite" className="relative">
            <p data-lab-anim className="lab-proj-c-mono mb-4 text-[11px] text-white/50">
              {p.client} <span className="mx-2 text-white/25">/</span> {p.role}
            </p>
            <h3 data-lab-anim className="mb-3 text-3xl font-semibold leading-tight md:text-4xl">
              {p.title}
            </h3>
            {p.tagline && (
              <p data-lab-anim className="mb-5 text-lg text-white/70">
                {p.tagline}
              </p>
            )}
            <div className="lab-proj-c-bar mb-5" />
            <p
              data-lab-anim
              className="lab-proj-c-desc mb-6 text-[15px] leading-relaxed text-white/60"
              dangerouslySetInnerHTML={{ __html: p.desc }}
            />
            <dl data-lab-anim className="mb-6 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-white/10 bg-white/10">
              {[
                ["Year", p.year],
                ["Moves", String(p.bullets?.length ?? 0)],
                ["Stack", String(p.stack.length)],
              ].map(([k, v]) => (
                <div key={k} className="bg-[#0b0b0e] px-4 py-3">
                  <dt className="lab-proj-c-mono text-[10px] text-white/40">{k}</dt>
                  <dd className="mt-1 text-xl font-semibold tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
            <p data-lab-anim className="mb-6 flex items-start gap-3 text-sm" style={{ color: "var(--accent)" }}>
              <span aria-hidden="true" className="mt-[7px] inline-block h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: "var(--accent)" }} />
              {p.highlight}
            </p>
            <ul data-lab-anim className="flex flex-wrap gap-2">
              {p.stack.map((s) => (
                <li key={s} className="lab-proj-c-mono rounded-full border border-white/12 px-3 py-1 text-[10px] text-white/65">
                  {s}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
