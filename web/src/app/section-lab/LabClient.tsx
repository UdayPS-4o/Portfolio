"use client";

import dynamic from "next/dynamic";
import React, { useCallback, useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type Key = "hero" | "about" | "capabilities" | "experience" | "projects" | "skills" | "contact";
type Variant = "A" | "B" | "C";
type Choice = Record<Key, Variant>;

const KEYS: Key[] = ["hero", "about", "capabilities", "experience", "projects", "skills", "contact"];
const VARIANTS: Variant[] = ["A", "B", "C"];

const CONCEPTS: Record<Key, Record<Variant, string>> = {
  hero: { A: "WebGL particle name, cursor swirl", B: "Cinematic pinned title sequence", C: "Kinetic magnetic variable type + terminal" },
  about: { A: "Scroll-scrubbed word-lighting manifesto", B: "3D classified dossier card stack", C: "Flow-field portrait split-screen + counters" },
  capabilities: { A: "Horizontal pinned scroll w/ self-drawing schematics", B: "Interactive system node graph", C: "Living bento w/ micro-demos" },
  experience: { A: "Scroll-drawn timeline with comet", B: "Pinned 3D stacking cards", C: "Interactive git-log commit graph" },
  projects: { A: "Full-screen iris-wipe showcase", B: "Editorial hover list w/ cursor preview", C: "Three.js 3D carousel" },
  skills: { A: "Physics playground bubbles", B: "Radar HUD sweep", C: "3D tag sphere + velocity marquee" },
  contact: { A: "Gooey shader + magnetic CTA", B: "Interactive terminal handshake", C: "Big-type finale + copy email" },
};

class Boundary extends React.Component<{ children: React.ReactNode; label: string }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() {
    return { err: true };
  }
  componentDidCatch(e: unknown) {
    console.error("[section-lab]", this.props.label, e);
  }
  render() {
    if (this.state.err)
      return (
        <div className="grid min-h-[40vh] place-items-center border border-dashed border-[#ff5c7c]/50 font-mono text-sm text-[#ff5c7c]">
          {this.props.label}: variant failed to render
        </div>
      );
    return this.props.children;
  }
}

const Loading = () => <div className="grid min-h-[40vh] place-items-center font-mono text-xs text-[#54545c]">loading variant...</div>;

const COMPONENTS: Record<Key, Record<Variant, ComponentType>> = {
  hero: {
    A: dynamic(() => import("./_v/hero/HeroA"), { ssr: false, loading: Loading }),
    B: dynamic(() => import("./_v/hero/HeroB"), { ssr: false, loading: Loading }),
    C: dynamic(() => import("./_v/hero/HeroC"), { ssr: false, loading: Loading }),
  },
  about: {
    A: dynamic(() => import("./_v/about/AboutA"), { ssr: false, loading: Loading }),
    B: dynamic(() => import("./_v/about/AboutB"), { ssr: false, loading: Loading }),
    C: dynamic(() => import("./_v/about/AboutC"), { ssr: false, loading: Loading }),
  },
  capabilities: {
    A: dynamic(() => import("./_v/capabilities/CapabilitiesA"), { ssr: false, loading: Loading }),
    B: dynamic(() => import("./_v/capabilities/CapabilitiesB"), { ssr: false, loading: Loading }),
    C: dynamic(() => import("./_v/capabilities/CapabilitiesC"), { ssr: false, loading: Loading }),
  },
  experience: {
    A: dynamic(() => import("./_v/experience/ExperienceA"), { ssr: false, loading: Loading }),
    B: dynamic(() => import("./_v/experience/ExperienceB"), { ssr: false, loading: Loading }),
    C: dynamic(() => import("./_v/experience/ExperienceC"), { ssr: false, loading: Loading }),
  },
  projects: {
    A: dynamic(() => import("./_v/projects/ProjectsA"), { ssr: false, loading: Loading }),
    B: dynamic(() => import("./_v/projects/ProjectsB"), { ssr: false, loading: Loading }),
    C: dynamic(() => import("./_v/projects/ProjectsC"), { ssr: false, loading: Loading }),
  },
  skills: {
    A: dynamic(() => import("./_v/skills/SkillsA"), { ssr: false, loading: Loading }),
    B: dynamic(() => import("./_v/skills/SkillsB"), { ssr: false, loading: Loading }),
    C: dynamic(() => import("./_v/skills/SkillsC"), { ssr: false, loading: Loading }),
  },
  contact: {
    A: dynamic(() => import("./_v/contact/ContactA"), { ssr: false, loading: Loading }),
    B: dynamic(() => import("./_v/contact/ContactB"), { ssr: false, loading: Loading }),
    C: dynamic(() => import("./_v/contact/ContactC"), { ssr: false, loading: Loading }),
  },
};

const DEFAULTS: Choice = { hero: "A", about: "A", capabilities: "A", experience: "A", projects: "A", skills: "A", contact: "A" };
const LS = "section-lab-choice";

const isVariant = (v: unknown): v is Variant => v === "A" || v === "B" || v === "C";

function Variantview({ k, v }: { k: Key; v: Variant }) {
  const C = COMPONENTS[k][v];
  return (
    <Boundary label={`${k} ${v}`}>
      <C />
    </Boundary>
  );
}

/** Mounts children only once near the viewport (and keeps them mounted). */
function LazyMount({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          setOn(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref}>{on ? children : <Loading />}</div>;
}

export default function LabClient() {
  const [choice, setChoice] = useState<Choice>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"compose" | "compare">("compose");
  const [cmpKey, setCmpKey] = useState<Key>("hero");
  const [open, setOpen] = useState(true);
  const [toast, setToast] = useState<string | null>(null);
  const [rev, setRev] = useState<Record<Key, number>>({ hero: 0, about: 0, capabilities: 0, experience: 0, projects: 0, skills: 0, contact: 0 });

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const next: Choice = { ...DEFAULTS };
    try {
      const saved = JSON.parse(localStorage.getItem(LS) || "{}") as Record<string, unknown>;
      KEYS.forEach((k) => isVariant(saved[k]) && (next[k] = saved[k] as Variant));
    } catch {}
    const q = new URLSearchParams(window.location.search);
    KEYS.forEach((k) => {
      const v = q.get(k)?.toUpperCase();
      if (isVariant(v)) next[k] = v;
    });
    setChoice(next);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(LS, JSON.stringify(choice));
    const q = new URLSearchParams();
    KEYS.forEach((k) => q.set(k, choice[k]));
    window.history.replaceState(null, "", `?${q.toString()}`);
  }, [choice, ready]);

  const pick = useCallback((k: Key, v: Variant) => {
    setChoice((c) => ({ ...c, [k]: v }));
    setRev((r) => ({ ...r, [k]: r[k] + 1 }));
    setTimeout(() => ScrollTrigger.refresh(), 150);
  }, []);

  const jump = useCallback((k: Key) => {
    document.getElementById(`lab-${k}`)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 7 && mode === "compose") jump(KEYS[n - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, jump]);

  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 200);
    return () => clearTimeout(t);
  }, [mode, cmpKey]);

  const copy = async () => {
    const text = KEYS.map((k) => `${k}=${choice[k]}`).join(" ");
    try {
      await navigator.clipboard.writeText(text);
      setToast("Copied: " + text);
    } catch {
      setToast("Copy failed");
    }
    setTimeout(() => setToast(null), 2200);
  };

  const btn = (active: boolean) =>
    `rounded px-2 py-1 font-mono text-[11px] transition-colors ${
      active ? "bg-[#ccff3d] text-black" : "bg-white/5 text-white/70 hover:bg-white/15"
    }`;

  return (
    <main className="bg-[#07070a] text-white">
      <div className="fixed bottom-4 left-4 z-[9999] max-w-[calc(100vw-2rem)] rounded-xl border border-white/10 bg-black/70 text-white shadow-2xl backdrop-blur-xl">
        <div className="flex items-center gap-2 px-3 py-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-[#ccff3d]">Section Lab</span>
          <button className={btn(mode === "compose")} onClick={() => setMode("compose")}>Compose</button>
          <button className={btn(mode === "compare")} onClick={() => setMode("compare")}>Compare</button>
          <button className={btn(false)} onClick={() => setOpen((o) => !o)} aria-label="Toggle panel">
            {open ? "–" : "+"}
          </button>
        </div>
        {open && (
          <div className="space-y-1 border-t border-white/10 px-3 py-2">
            {KEYS.map((k, i) => (
              <div key={k} className="flex items-center gap-2">
                <button
                  className={`w-24 text-left font-mono text-[11px] uppercase ${mode === "compare" && cmpKey === k ? "text-[#ccff3d]" : "text-white/60"} hover:text-white`}
                  onClick={() => (mode === "compare" ? setCmpKey(k) : jump(k))}
                  title={mode === "compare" ? "Compare this section" : "Jump to section"}
                >
                  {i + 1} {k}
                </button>
                {VARIANTS.map((v) => (
                  <button key={v} className={btn(choice[k] === v)} title={`${k.toUpperCase()} ${v}: ${CONCEPTS[k][v]}`} onClick={() => pick(k, v)}>
                    {v}
                  </button>
                ))}
              </div>
            ))}
            <button className={`${btn(false)} mt-1 w-full`} onClick={copy}>Copy selection</button>
          </div>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-4 right-4 z-[9999] max-w-[80vw] rounded-lg border border-[#ccff3d]/40 bg-black/80 px-3 py-2 font-mono text-xs text-[#ccff3d] backdrop-blur">
          {toast}
        </div>
      )}

      {!ready ? (
        <Loading />
      ) : mode === "compose" ? (
        KEYS.map((k) => (
          <div id={`lab-${k}`} key={`${k}-${choice[k]}-${rev[k]}`}>
            <Variantview k={k} v={choice[k]} />
          </div>
        ))
      ) : (
        <div>
          {VARIANTS.map((v) => (
            <div key={`${cmpKey}-${v}`}>
              <div className="sticky top-0 z-[9000] border-y border-white/10 bg-black/80 px-6 py-5 backdrop-blur">
                <div className="font-mono text-2xl uppercase tracking-wide md:text-4xl">
                  {cmpKey} <span className="text-[#ccff3d]">· {v}</span> <span className="text-white/60">— {CONCEPTS[cmpKey][v]}</span>
                </div>
              </div>
              <LazyMount>
                <Variantview k={cmpKey} v={v} />
              </LazyMount>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
