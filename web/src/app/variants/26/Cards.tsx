"use client";
/* What is written beside each scene. All words come from the shared content files. */
import { memo, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  HEADLINE_METRICS,
  PERSON,
  PROJECTS,
  ROLES,
  SKILLS,
  type Metric,
} from "../_shared/content";
import { PROJECT_FLOW, ROLE_FLOW, TIMELINE, chapter, type Step } from "../_shared/story";
import { JOURNEY, type Stop } from "./stops";
import s from "./whiteboard.module.css";

export type Desk = {
  go: (i: number) => void;
  /** the machine lies flat, as it was before it was built */ flat: boolean;
  setFlat: (on: boolean) => void;
  run: () => void;
  mixed: boolean;
  openSheet: (on: boolean) => void;
  copy: () => void;
};
type ViewProps = { stop: Stop; on: boolean; step: number; sheet: boolean; desk: Desk };
const at = (id: string) => JOURNEY.findIndex((j) => j.id === id);
const firstSentence = (t: string) => t.slice(0, t.indexOf(". ") + 1);

/** The words on the button that runs each system. */
const RUN: Record<string, string> = {
  about: "Show the next one",
  akin: "Book a ticket",
  tradyon: "Ask a question",
  delivo: "Send a shipment",
  fieldops: "Send an order",
  ehr: "Book an appointment",
  ecommerce: "Drop the stock",
  ticketing: "Open the sale",
  copytrading: "Make a trade",
  education: "Walk through the years",
};
const HINT: Record<string, string> = {
  akin: "Or tap a city pin. Every part can be dragged.",
  tradyon: "Every part can be dragged, the arrows follow.",
  delivo: "Tap the plane or the truck to choose the carrier.",
  fieldops: "Every part can be dragged, the arrows follow.",
  ehr: "Tap the yellow blocks to decode them.",
  ecommerce: "500 parcels, each one a separate checkout.",
  ticketing: "Fifty windows, one push.",
  copytrading: "Tap the red wallet to trade again.",
};

/** Only the stop in view, or one that comes or goes, is drawn again. */
export const StopView = memo(StopBody, (a, b) => !a.on && !b.on && !a.sheet && !b.sheet);
function StopBody(p: ViewProps) {
  const { stop, on } = p,
    ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.inert = !on;
  }, [on]);
  return (
    <section
      ref={ref}
      className={s.stop}
      data-kind={stop.kind}
      data-on={on ? "" : undefined}
      aria-label={stop.label}
    >
      {stop.id === "intro" ? (
        <Hero {...p} />
      ) : stop.kind === "chapter" ? (
        <ChapterView {...p} />
      ) : stop.id === "about" ? (
        <About {...p} />
      ) : stop.chapter === "experience" ? (
        <RoleCard {...p} />
      ) : stop.chapter === "projects" ? (
        <ProjectCard {...p} />
      ) : stop.id === "skills" ? (
        <SkillsWall {...p} />
      ) : stop.id === "education" ? (
        <Education {...p} />
      ) : (
        <Contact {...p} />
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- pieces --- */
function Card({ children }: { children: ReactNode }) {
  return (
    <article className={s.card} data-panel="">
      <i className={s.magnet} aria-hidden="true" />
      <i className={s.magnet} aria-hidden="true" />
      {children}
    </article>
  );
}
function Place({ children, side }: { children: ReactNode; side?: ReactNode }) {
  return (
    <p className={s.place}>
      <span>{children}</span>
      {side && <span>{side}</span>}
    </p>
  );
}
function Numbers({ list }: { list: Metric[] }) {
  return (
    <ul className={s.numbers}>
      {list.map((m) => (
        <li key={m.label}>
          <b>{m.value}</b> {m.label}
        </li>
      ))}
    </ul>
  );
}
function Flow({ steps, step }: { steps: Step[]; step: number }) {
  return (
    <ol className={s.flow}>
      {steps.map((x, i) => (
        <li
          key={x.name}
          data-n={i + 1}
          data-now={i === step || (step < 0 && !i) ? "" : undefined}
          data-done={i < step ? "" : undefined}
        >
          <b>{x.name}</b> <span>{x.does}</span>
        </li>
      ))}
    </ol>
  );
}
function Tabs({ job, desk }: { job: string; desk: Desk }) {
  return (
    <div className={s.tabs} role="group" aria-label="Before and after">
      <button type="button" aria-pressed={desk.flat} onClick={() => desk.setFlat(true)}>
        {job}
      </button>
      <button type="button" aria-pressed={!desk.flat} onClick={() => desk.setFlat(false)}>
        What I built
      </button>
    </div>
  );
}
function Actions({ id, desk }: { id: string; desk: Desk }) {
  return (
    <div className={s.actions}>
      <button type="button" className={s.primary} onClick={desk.run}>
        {RUN[id]}
      </button>
      <button type="button" className={s.second} onClick={() => desk.openSheet(true)}>
        Read more
      </button>
    </div>
  );
}
function Sheet({
  open,
  title,
  desk,
  children,
}: {
  open: boolean;
  title: string;
  desk: Desk;
  children: ReactNode;
}) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, [open]);
  return (
    <div
      className={s.sheet}
      data-open={open ? "" : undefined}
      role="dialog"
      aria-label={title}
      aria-hidden={!open}
    >
      <header>
        <h3>{title}</h3>
        <button ref={close} type="button" tabIndex={open ? 0 : -1} onClick={() => desk.openSheet(false)}>
          Close
        </button>
      </header>
      <div className={s.sheetBody}>{children}</div>
    </div>
  );
}
const Points = ({ list }: { list: readonly string[] }) => (
  <ul className={s.points}>
    {list.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);
const Tags = ({ list }: { list: readonly string[] }) => (
  <ul className={s.tags}>
    {list.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

/* ----------------------------------------------------------------- stops --- */
function Hero({ desk }: ViewProps) {
  return (
    <div className={s.hero} data-panel="">
      <h1>{PERSON.name}</h1>
      <div className={s.heroRow}>
        <p className={s.headline}>
          {PERSON.headline}
          <small>
            {PERSON.location}. {PERSON.availability}
          </small>
        </p>
        <div className={s.heroLinks}>
          <button type="button" className={s.primary} onClick={() => desk.go(at("projects"))}>
            See the projects
          </button>
          <button type="button" className={s.second} onClick={() => desk.go(at("contact"))}>
            Contact
          </button>
          <a className={s.second} href={PERSON.resume} target="_blank" rel="noreferrer">
            Résumé
          </a>
        </div>
      </div>
    </div>
  );
}
function ChapterView({ stop, desk }: ViewProps) {
  const c = chapter(stop.chapter),
    side = (id: string) => {
      const r = ROLES.find((x) => x.id === id);
      return r ? (
        <>
          {r.title} <i>{`${r.start} to ${r.end}`}</i>
        </>
      ) : (
        PROJECTS.find((x) => x.id === id)!.client
      );
    };
  return (
    <div className={s.chapter} data-panel="">
      <h2>{c.title}</h2>
      <p>{c.intro}</p>
      <ul data-n={c.items.length}>
        {c.items.map((it) => (
          <li key={it.id}>
            <button type="button" onClick={() => desk.go(at(it.id))}>
              <b>{it.label}</b>
              <span>{side(it.id)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
function About({ step, sheet, desk }: ViewProps) {
  return (
    <>
      <Card>
        <Place side={PERSON.location}>About</Place>
        <h2>What I do</h2>
        <p className={s.lead}>{PERSON.summary}</p>
        <ul className={s.can}>
          {CAPABILITIES.map((c, i) => (
            <li key={c.id} data-now={i === Math.max(0, step) ? "" : undefined}>
              <b>{c.title}</b>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
        <Actions id="about" desk={desk} />
      </Card>
      <Sheet open={sheet} title="About" desk={desk}>
        {ABOUT.map((x) => (
          <p key={x}>{x}</p>
        ))}
        <Numbers list={HEADLINE_METRICS} />
      </Sheet>
    </>
  );
}
function RoleCard({ stop, step, sheet, desk }: ViewProps) {
  const i = ROLES.findIndex((r) => r.id === stop.id),
    r = ROLES[i];
  return (
    <>
      <Card>
        <Place side={`${r.start} to ${r.end}`}>
          Experience, {i + 1} of {ROLES.length}
        </Place>
        <h2>{r.company}</h2>
        <p className={s.role}>
          <b>{r.title}</b>, {r.place}
          <span className={s.wide}>, {r.mode.toLowerCase()}</span>
        </p>
        <Tabs job="The job" desk={desk} />
        {desk.flat ? <p className={s.job}>{r.line}</p> : <Flow steps={ROLE_FLOW[r.id]} step={step} />}
        <Numbers list={r.metrics} />
        <Actions id={r.id} desk={desk} />
        <p className={s.hint}>{HINT[r.id]}</p>
      </Card>
      <Sheet open={sheet} title={r.company} desk={desk}>
        <p>
          {r.title}, {r.place} ({r.mode}). {r.start} to {r.end}.
        </p>
        <p>{r.line}</p>
        <Numbers list={r.metrics} />
        <Points list={r.points} />
        <h4>Step by step</h4>
        <Flow steps={ROLE_FLOW[r.id]} step={99} />
        <h4>Built with</h4>
        <Tags list={r.stack} />
      </Sheet>
    </>
  );
}
function ProjectCard({ stop, step, sheet, desk }: ViewProps) {
  const i = PROJECTS.findIndex((p) => p.id === stop.id),
    p = PROJECTS[i],
    hard = p.id === "ehr" || p.id === "ticketing";
  return (
    <>
      <Card>
        <Place side={p.year}>
          Projects, {i + 1} of {PROJECTS.length}
        </Place>
        <h2>{p.title}</h2>
        <p className={s.role}>
          <b>{p.client}</b>, {p.role}
        </p>
        <Tabs job={hard ? "The problem" : "The job"} desk={desk} />
        {desk.flat ? (
          <p className={s.job}>{hard ? firstSentence(p.summary) : p.tagline}</p>
        ) : (
          <Flow steps={PROJECT_FLOW[p.id]} step={step} />
        )}
        <Numbers list={[p.metric]} />
        <Actions id={p.id} desk={desk} />
        <p className={s.hint}>{HINT[p.id]}</p>
      </Card>
      <Sheet open={sheet} title={p.title} desk={desk}>
        <p>
          <b>{p.tagline}</b>
        </p>
        <p>{p.summary}</p>
        <Numbers list={[p.metric]} />
        <Points list={p.points} />
        <h4>Step by step</h4>
        <Flow steps={PROJECT_FLOW[p.id]} step={99} />
        <h4>Built with</h4>
        <Tags list={p.stack} />
      </Sheet>
    </>
  );
}
function SkillsWall({ sheet, desk }: ViewProps) {
  return (
    <>
      <div className={s.wall} data-panel="">
        <h2>Skills</h2>
        <p>Move a note anywhere. It sticks, and says which group it belongs to.</p>
        <ul className={s.legend}>
          {SKILLS.map((g) => (
            <li key={g.id} data-group={g.id}>
              {g.title}
            </li>
          ))}
        </ul>
        <div className={s.actions}>
          <button type="button" className={s.primary} onClick={desk.run}>
            {desk.mixed ? "Sort the notes" : "Mix the notes"}
          </button>
          <button type="button" className={s.second} onClick={() => desk.openSheet(true)}>
            Read as a list
          </button>
        </div>
      </div>
      <Sheet open={sheet} title="Skills" desk={desk}>
        {SKILLS.map((g) => (
          <div key={g.id}>
            <h4>{g.title}</h4>
            <Tags list={g.items} />
          </div>
        ))}
      </Sheet>
    </>
  );
}
const Years = () => (
  <ol className={s.years}>
    {TIMELINE.map((t) => (
      <li key={t.label} data-k={t.kind}>
        <b>
          {t.at}
          {t.to ? ` to ${t.to}` : t.kind === "work" ? " to now" : ""}
        </b>
        <span>
          {t.label}
          <em>, {t.what}</em>
        </span>
      </li>
    ))}
  </ol>
);
function Education({ sheet, desk }: ViewProps) {
  return (
    <>
      <Card>
        <Place side={EDUCATION.years}>Education</Place>
        <h2>{EDUCATION.school}</h2>
        <p className={s.role}>
          <b>{EDUCATION.degree}</b>, {EDUCATION.place}
        </p>
        <h3 className={s.sub}>The years, side by side</h3>
        <ul className={s.keys}>
          <li data-k="study">Study</li>
          <li data-k="work">Work</li>
          <li data-k="project">Projects</li>
        </ul>
        <Years />
        <Actions id="education" desk={desk} />
        <p className={s.hint}>Tap a bar for its dates, or the cap to throw it.</p>
      </Card>
      <Sheet open={sheet} title="Education and years" desk={desk}>
        <Years />
      </Sheet>
    </>
  );
}
/** His own clock, so a visitor knows whether he is awake. */
function LocalTime() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        timeZone: PERSON.timeZone,
      }),
      tick = () => setTime(f.format(new Date()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <p className={s.time}>
      <b suppressHydrationWarning>{time || "--:--:--"}</b> in {PERSON.location} right now
    </p>
  );
}
function Contact({ desk }: ViewProps) {
  return (
    <Card>
      <Place>Contact</Place>
      <h2>{PERSON.shortName}</h2>
      <p className={s.role}>{PERSON.availability}</p>
      <div className={s.mail}>
        <a href={PERSON.emailHref}>{PERSON.email}</a>
        <button type="button" onClick={desk.copy}>
          Copy
        </button>
      </div>
      <ul className={s.links}>
        <li>
          <span>Phone</span> <a href={PERSON.phoneHref}>{PERSON.phone}</a>
        </li>
        <li>
          <span>GitHub</span>{" "}
          <a href={PERSON.github} target="_blank" rel="noreferrer">
            <span className={s.wide}>{PERSON.githubLabel}</span>
            <span className={s.slim}>GitHub</span>
          </a>
        </li>
        <li>
          <span>LinkedIn</span>{" "}
          <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
            <span className={s.wide}>{PERSON.linkedinLabel}</span>
            <span className={s.slim}>LinkedIn</span>
          </a>
        </li>
      </ul>
      <LocalTime />
      <div className={s.actions}>
        <a className={s.primary} href={PERSON.resume} target="_blank" rel="noreferrer">
          Open the résumé
        </a>
        <button type="button" className={s.second} onClick={desk.run}>
          Post a letter
        </button>
      </div>
    </Card>
  );
}
