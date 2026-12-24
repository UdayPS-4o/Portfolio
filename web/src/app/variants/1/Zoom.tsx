"use client";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { PERSON, PROJECTS, role } from "../_shared/content";
import { clamp, copyText, createSound, hasWebGL, isTouch, prefersReducedMotion } from "../_shared/kit";
import { useSnap } from "../_shared/snap";
import { EXPERIENCE_ORDER, HEIGHT_VH, JOURNEY, STOPS, depthAt, stopOf } from "./journey";
import type { Engine } from "./scene/engine";
import {
  AboutCard,
  ChapterCard,
  ContactCard,
  EducationCard,
  HeroCard,
  ProjectCard,
  RoleCard,
  Sheet,
  SkillsCard,
} from "./ui/Cards";
import { Menu } from "./ui/Menu";
import s from "./v1.module.css";

const WITH_SHEET = JOURNEY.map((x, i) => ({ ...x, i })).filter(
  (x) => x.id === "about" || ((x.chapter === "experience" || x.chapter === "projects") && x.id !== x.chapter),
);

export default function Zoom({ fonts }: { fonts: string }) {
  const root = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    engine = useRef<Engine | null>(null),
    sound = useRef<ReturnType<typeof createSound> | null>(null);
  const [stop, setStop] = useState(0),
    [steps, setSteps] = useState<Record<number, number>>({}),
    [skill, setSkill] = useState(""),
    [sheet, setSheet] = useState(-1),
    [copied, setCopied] = useState(false),
    [audio, setAudio] = useState(false),
    [again, setAgain] = useState(false),
    [gl, setGl] = useState<"wait" | "on" | "off">("wait");
  const sheetNow = useRef(-1);
  sheetNow.current = sheet;
  useSnap(STOPS);

  const goTo = useCallback((i: number) => {
    const max = document.documentElement.scrollHeight - window.innerHeight,
      far = Math.abs(STOPS[i] * max - window.scrollY) > window.innerHeight * 3.2,
      calm = prefersReducedMotion();
    setSheet(-1);
    window.scrollTo({ top: STOPS[i] * max, behavior: calm || far ? "instant" : "smooth" });
    if (far) {
      // a long way: cut to just before the stop and fall the last bit
      if (!calm) {
        window.scrollTo({
          top: Math.max(0, STOPS[i] * max - (i ? window.innerHeight * 0.36 : 0)),
          behavior: "instant",
        });
        engine.current?.snap();
        window.scrollTo({ top: STOPS[i] * max, behavior: "smooth" });
      } else engine.current?.snap();
    }
    window.setTimeout(
      () => root.current?.querySelector<HTMLElement>(`[data-card="${i}"] h2`)?.focus({ preventScroll: true }),
      calm ? 60 : 1100,
    );
  }, []);
  const copy = useCallback(async () => {
    if (!(await copyText(PERSON.email))) return;
    setCopied(true);
    sound.current?.tone(740, { dur: 0.12 });
    sound.current?.tone(990, { dur: 0.2, delay: 0.09 });
    window.setTimeout(() => setCopied(false), 2200);
  }, []);
  const act = useCallback((i: number, step?: number | string) => {
    if (!engine.current) {
      if (typeof step === "string") setSkill((v) => (v === step ? "" : step));
      else if (step !== undefined) setSteps((v) => ({ ...v, [i]: step }));
      return;
    }
    sound.current?.tone(320, { dur: 0.12, to: 640, gain: 0.16 });
    engine.current.act(i, step);
  }, []);
  const closeSheet = useCallback(() => setSheet(-1), []);

  useEffect(() => {
    let dead = false,
      raf = 0,
      seen = -1,
      fraction = 0,
      page = document.documentElement.scrollHeight;
    const el = root.current!,
      snd = createSound("v1-sound", 0.45),
      reduced = prefersReducedMotion(),
      cards = Array.from(el.querySelectorAll<HTMLElement>("[data-card]"));
    sound.current = snd;
    // turning the phone or resizing the window keeps the visitor at the same place in the zoom
    const turned = () => {
      const h = document.documentElement.scrollHeight;
      if (h === page) return;
      page = h;
      window.scrollTo({ top: fraction * (h - window.innerHeight), behavior: "instant" });
    };
    window.addEventListener("resize", turned);
    const onFrame = (depth: number, progress: number) => {
      fraction = progress;
      const near = Math.min(JOURNEY.length - 1, Math.round(depth));
      if (near !== seen) {
        seen = near;
        setStop(near);
        if (near) setAgain(false);
      }
      if (sheetNow.current >= 0 && Math.abs(depth - sheetNow.current) > 0.3) setSheet(-1);
      cards.forEach((c, i) => {
        const r = depth - i,
          a = clamp((0.3 - Math.abs(r)) / 0.16);
        if (a <= 0.01) {
          if (c.style.visibility !== "hidden") c.style.cssText = "visibility:hidden;opacity:0";
          return;
        }
        c.style.visibility = "visible";
        c.style.opacity = String(a);
        c.style.pointerEvents = a > 0.6 ? "auto" : "none";
        c.style.transform =
          reduced || Math.abs(r) < 0.004 ? "none" : `scale(${Math.pow(10, r * 0.55).toFixed(4)})`;
      });
    };
    // the cards follow the scroll by themselves until the scene takes over, or for good without WebGL
    const plain = () => {
      raf = requestAnimationFrame(plain);
      const max = document.documentElement.scrollHeight - window.innerHeight,
        p = clamp(window.scrollY / Math.max(1, max));
      onFrame(depthAt(p), p);
    };
    plain();
    const give = (e?: unknown) => {
      if (e) console.warn("scene unavailable", e);
      if (!dead) setGl("off");
    };
    const HREF: Record<string, string> = {
      github: PERSON.github,
      linkedin: PERSON.linkedin,
      resume: PERSON.resume,
    };
    if (!hasWebGL()) give();
    else
      void (async () => {
        const font = getComputedStyle(el).getPropertyValue("--jost") || "sans-serif";
        const [m] = await Promise.all([
          import("./scene/engine"),
          Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 40px ${font}`))).catch(() => null),
        ]);
        if (dead) return;
        const made = m.createEngine({
          canvas: canvas.current!,
          stage: stage.current!,
          onFrame,
          ctx: {
            font,
            touch: isTouch(),
            reduced,
            sfx: {
              tick: () => snd.tone(1900, { dur: 0.03, type: "triangle", gain: 0.06 }),
              pop: () => snd.tone(320, { dur: 0.12, to: 640, gain: 0.16 }),
              thud: () => snd.tone(130, { dur: 0.16, to: 60, gain: 0.35 }),
              whoosh: () => snd.noise({ dur: 0.35, freq: 500, to: 2400, gain: 0.12 }),
              ping: (f = 520) => snd.tone(f, { dur: 0.5, gain: 0.12 }),
            },
            step: (i, k) => setSteps((v) => (v[i] === k ? v : { ...v, [i]: k })),
            goTo,
            pick: (i, id) => {
              if (JOURNEY[i].id === "skills") return setSkill(id);
              if (id === "email") return void copy();
              if (id === "phone") return void (window.location.href = PERSON.phoneHref);
              if (id === "nucleus")
                return engine.current?.dive(() => {
                  window.scrollTo({ top: 0, behavior: "instant" });
                  engine.current?.snap();
                  setAgain(true);
                });
              window.open(HREF[id], "_blank", "noopener");
            },
          },
        });
        engine.current = made;
        Object.assign(canvas.current!, { probe: made.probe });
        await made.ready;
        if (dead) return;
        cancelAnimationFrame(raf);
        setGl("on");
      })().catch(give);
    return () => {
      dead = true;
      window.removeEventListener("resize", turned);
      cancelAnimationFrame(raf);
      engine.current?.dispose();
      engine.current = null;
      snd.dispose();
    };
  }, [copy, goTo]);

  const toggleSound = () => {
    const on = !audio;
    sound.current?.setOn(on);
    setAudio(on);
    if (on) sound.current?.tone(520, { dur: 0.3, to: 780 });
  };
  const here = JOURNEY[stop];
  return (
    <div
      ref={root}
      data-variant="1"
      data-gl={gl}
      data-dark={here.dark ? "" : undefined}
      {...(gl === "wait" ? {} : { "data-ready": "" })}
      className={`${s.root} ${fonts}`}
      style={{ height: `${HEIGHT_VH}vh`, "--ground": here.ground } as CSSProperties}
    >
      <style>{`html:has([data-variant="1"]),html:has([data-variant="1"]) body{background:#1d36a0}`}</style>
      <noscript>
        <style>{`[data-variant="1"]{height:auto!important;background:#fff6e3!important}[data-variant="1"] [data-stage]{position:static!important;height:auto!important}[data-variant="1"] [data-card],[data-variant="1"] [data-sheet]{position:static!important;visibility:visible!important;opacity:1!important;margin:24px auto!important;transform:none!important;max-height:none!important;color:#1f2a44!important}`}</style>
      </noscript>
      <div ref={stage} className={s.stage} data-stage="">
        <canvas ref={canvas} className={s.canvas} aria-hidden="true" />
        <Menu stop={stop} goTo={goTo} sound={audio} toggleSound={toggleSound} />
        <main>
          <HeroCard goTo={goTo} />
          <AboutCard step={steps[1]} act={act} more={setSheet} />
          <ChapterCard id="experience" goTo={goTo} />
          {EXPERIENCE_ORDER.map((id) => (
            <RoleCard key={id} r={role(id)} step={steps[stopOf(id)]} act={act} more={setSheet} />
          ))}
          <ChapterCard id="projects" goTo={goTo} />
          {PROJECTS.map((p, n) => (
            <ProjectCard key={p.id} p={p} n={n} step={steps[stopOf(p.id)]} act={act} more={setSheet} />
          ))}
          <SkillsCard picked={skill} act={act} />
          <EducationCard act={act} />
          <ContactCard copy={copy} copied={copied} />
          {WITH_SHEET.map((x) => (
            <Sheet key={x.id} i={x.i} open={sheet === x.i} close={closeSheet} />
          ))}
        </main>
        <p className={s.scale} aria-hidden="true">
          {here.scale} <span>across</span>
        </p>
        <p className={s.again} role="status" data-on={again ? "" : undefined}>
          {again ? "There was an Earth inside the atom. You are back where you started." : ""}
        </p>
      </div>
    </div>
  );
}
