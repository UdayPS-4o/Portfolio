"use client";
/* The text of every stop: a short card beside the scene, and a longer sheet behind "Read more". */
import { useEffect, useState, type ReactNode } from "react";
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
  type Project,
  type Role,
} from "../_shared/content";
import { chapter, PROJECT_FLOW, ROLE_FLOW, TIMELINE, type Step } from "../_shared/story";
import { indoreTime } from "./screens";
import { STOPS } from "./stops";
import s from "./v3.module.css";

export type CardTools = {
  /** the scene is there, so its buttons make sense */ live: boolean;
  /** running step of each stop's story */ steps: Record<string, number>;
  act: () => void;
  go: (id: string) => void;
  read: (id: string) => void;
  phoneOpen: boolean;
  copied: boolean;
  copy: () => void;
  group: number;
  pickGroup: (n: number) => void;
  hop: (name: string) => void;
};

const ACTION: Record<string, string> = {
  akin: "Book an event",
  tradyon: "Ask a question",
  delivo: "Send a shipment",
  fieldops: "Send an order",
  ehr: "Book an appointment",
  ecommerce: "Drop the stock",
  ticketing: "Open the sale",
  copytrading: "Make a trade",
};
const place = (id: string) => STOPS.find((q) => q.id === id)!.place;

function Metrics({ items }: { items: readonly Metric[] }) {
  return (
    <dl className={s.metrics}>
      {items.map((m) => (
        <div key={m.label}>
          <dt>{m.label}</dt>
          <dd>{m.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The steps of a system, in time with the scene. */
function Flow({ steps, now }: { steps: Step[]; now: number }) {
  const step = steps[Math.min(now, steps.length - 1)];
  return (
    <div className={s.flow}>
      <ol>
        {steps.map((q, i) => (
          <li key={q.name} data-now={i === now ? "" : undefined} data-done={i < now ? "" : undefined}>
            {q.name}
          </li>
        ))}
      </ol>
      <p>
        <b>{step.name}. </b>
        {step.does}
      </p>
    </div>
  );
}

function Buttons({ id, t, more }: { id: string; t: CardTools; more: string }) {
  return (
    <div className={s.row}>
      {t.live && (
        <button type="button" className={`${s.button} ${s.main}`} onClick={t.act}>
          {ACTION[id]}
        </button>
      )}
      <button
        type="button"
        className={s.button}
        aria-haspopup="dialog"
        data-more={id}
        onClick={() => t.read(id)}
      >
        Read more<span className={s.sr}> about {more}</span>
      </button>
    </div>
  );
}

function RoleCard({ r, t }: { r: Role; t: CardTools }) {
  return (
    <>
      <p className={s.place}>{place(r.id)}</p>
      <h2 className={s.title}>{r.company}</h2>
      <p className={s.meta}>
        <b>{r.title}</b>
        <br />
        {r.start} – {r.end}, {r.place} ({r.mode.toLowerCase()})
      </p>
      <p className={s.line}>{r.line}</p>
      <Metrics items={r.metrics} />
      <Flow steps={ROLE_FLOW[r.id]} now={t.steps[r.id] ?? 0} />
      <Buttons id={r.id} t={t} more={r.company} />
    </>
  );
}
function ProjectCard({ p, t }: { p: Project; t: CardTools }) {
  return (
    <>
      <p className={s.place}>{place(p.id)}</p>
      <h2 className={s.title}>{p.title}</h2>
      <p className={s.meta}>
        <b>{p.client}</b>
        {p.year ? `, ${p.year}` : ""}
        <br />
        {p.role}
      </p>
      <p className={s.line}>{p.tagline}</p>
      <Metrics items={[p.metric]} />
      <Flow steps={PROJECT_FLOW[p.id]} now={t.steps[p.id] ?? 0} />
      <Buttons id={p.id} t={t} more={p.title} />
    </>
  );
}

function LocalTime() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(indoreTime());
    tick();
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, []);
  return <b className={s.time}>{now || "--:--"}</b>;
}

/** card contents by stop id */
export function card(id: string, t: CardTools): ReactNode {
  const r = ROLES.find((q) => q.id === id);
  if (r) return <RoleCard r={r} t={t} />;
  const p = PROJECTS.find((q) => q.id === id);
  if (p) return <ProjectCard p={p} t={t} />;
  switch (id) {
    case "intro":
      return (
        <>
          <h1 className={s.name}>
            <span>Uday Pratap</span> <span>Singh Parihar</span>
          </h1>
          <p className={s.headline}>{PERSON.headline}</p>
          <p className={s.available}>{PERSON.availability}</p>
          <div className={s.row}>
            <button type="button" className={`${s.button} ${s.main}`} onClick={() => t.go("projects")}>
              Projects
            </button>
            <button type="button" className={s.button} onClick={() => t.go("contact")}>
              Contact
            </button>
            {t.live && (
              <button type="button" className={`${s.button} ${s.quiet}`} onClick={t.act}>
                {t.phoneOpen ? "Put the phone together" : "Take the phone apart"}
              </button>
            )}
          </div>
        </>
      );
    case "about":
      return (
        <>
          <h2 className={s.title}>About</h2>
          <p className={s.line}>{PERSON.summary}</p>
          <Metrics items={HEADLINE_METRICS.slice(0, 2)} />
          <h3 className={s.sub}>What I do</h3>
          <ul className={s.can}>
            {CAPABILITIES.map((c, i) => (
              <li key={c.id} data-now={t.live && t.steps.about === i ? "" : undefined}>
                <b>{c.title}</b>
                <span>{c.body}</span>
              </li>
            ))}
          </ul>
          <div className={s.row}>
            <button
              type="button"
              className={s.button}
              aria-haspopup="dialog"
              data-more="about"
              onClick={() => t.read("about")}
            >
              Read more<span className={s.sr}> about me</span>
            </button>
          </div>
        </>
      );
    case "experience":
    case "projects": {
      const c = chapter(id);
      return (
        <>
          <div>
            <h2 className={s.title}>{c.title}</h2>
            <p className={s.line}>{c.intro}</p>
          </div>
          <ul className={s.index}>
            {(id === "experience"
              ? ROLES.map((q) => ({ id: q.id as string, name: q.company, note: `${q.start} – ${q.end}` }))
              : PROJECTS.map((q) => ({ id: q.id as string, name: q.short, note: q.client }))
            ).map((q) => (
              <li key={q.id}>
                <button type="button" onClick={() => t.go(q.id)}>
                  <b>{q.name}</b>
                  <span>{q.note}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      );
    }
    case "skills":
      return (
        <>
          <h2 className={s.title}>Skills</h2>
          <div className={s.tabs} role="group" aria-label="Skill groups">
            {SKILLS.map((g, i) => (
              <button key={g.id} type="button" aria-pressed={t.group === i} onClick={() => t.pickGroup(i)}>
                {g.title}
              </button>
            ))}
          </div>
          <div className={s.skills}>
            {SKILLS.map((g, i) => (
              <div key={g.id} data-active={t.group === i ? "" : undefined}>
                <h3 className={s.sub}>{g.title}</h3>
                <ul>
                  {g.items.map((q) => (
                    <li key={q}>
                      <button type="button" onPointerEnter={() => t.hop(q)} onClick={() => t.hop(q)}>
                        {q}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      );
    case "education":
      return (
        <>
          <div>
            <h2 className={s.title}>Education</h2>
            <p className={s.line}>
              <b>{EDUCATION.degree}</b>
              <br />
              {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
            </p>
          </div>
          <div className={s.row}>
            {t.live && (
              <button type="button" className={`${s.button} ${s.main}`} onClick={t.act}>
                Play the years
              </button>
            )}
            <button
              type="button"
              className={s.button}
              aria-haspopup="dialog"
              data-more="education"
              onClick={() => t.read("education")}
            >
              Read all dates
            </button>
          </div>
        </>
      );
    case "contact":
      return (
        <>
          <h2 className={s.title}>Contact</h2>
          <p className={s.line}>{PERSON.availability}</p>
          <a className={s.mail} href={PERSON.emailHref} data-ring="mail">
            {PERSON.email}
          </a>
          <div className={s.row}>
            <button type="button" className={`${s.button} ${s.main}`} onClick={t.copy}>
              {t.copied ? "Copied" : "Copy email"}
            </button>
            <a className={s.button} href={PERSON.resume} target="_blank" rel="noreferrer" data-ring="resume">
              Résumé (PDF)
            </a>
          </div>
          <ul className={s.links}>
            <li>
              <span>Phone</span>
              <a href={PERSON.phoneHref} data-ring="call">
                {PERSON.phone}
              </a>
            </li>
            <li>
              <span>GitHub</span>
              <a href={PERSON.github} target="_blank" rel="noreferrer">
                {PERSON.githubLabel}
              </a>
            </li>
            <li>
              <span>LinkedIn</span>
              <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
                {PERSON.linkedinLabel}
              </a>
            </li>
            <li>
              <span>Local time</span>
              <span>
                <LocalTime /> in {PERSON.location.split(",")[0]}
              </span>
            </li>
          </ul>
        </>
      );
  }
  return null;
}

const Steps = ({ steps }: { steps: Step[] }) => (
  <ol className={s.steps}>
    {steps.map((q) => (
      <li key={q.name}>
        <b>{q.name}</b> {q.does}
      </li>
    ))}
  </ol>
);

/** the long version, by stop id; null where the card already says everything */
export function details(id: string): { title: string; body: ReactNode } | null {
  const r = ROLES.find((q) => q.id === id);
  if (r)
    return {
      title: r.company,
      body: (
        <>
          <p className={s.meta}>
            <b>{r.title}</b>
            <br />
            {r.start} – {r.end}, {r.place} ({r.mode.toLowerCase()})
          </p>
          <p>{r.line}</p>
          <h3>What I did</h3>
          <ul className={s.points}>
            {r.points.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <h3>How it works, step by step</h3>
          <Steps steps={ROLE_FLOW[r.id]} />
          <h3>Built with</h3>
          <p>{r.stack.join(", ")}</p>
        </>
      ),
    };
  const p = PROJECTS.find((q) => q.id === id);
  if (p)
    return {
      title: p.title,
      body: (
        <>
          <p className={s.meta}>
            <b>{p.client}</b>
            {p.year ? `, ${p.year}` : ""}, {p.role}
          </p>
          <p>
            <b>{p.tagline}</b>
          </p>
          <p>{p.summary}</p>
          <h3>What I did</h3>
          <ul className={s.points}>
            {p.points.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <h3>How it works, step by step</h3>
          <Steps steps={PROJECT_FLOW[p.id]} />
          <h3>Built with</h3>
          <p>{p.stack.join(", ")}</p>
        </>
      ),
    };
  if (id === "about")
    return {
      title: "About",
      body: (
        <>
          <p>
            <b>{PERSON.summary}</b>
          </p>
          {ABOUT.map((q) => (
            <p key={q}>{q}</p>
          ))}
          <h3>What I do</h3>
          <ul className={s.points}>
            {CAPABILITIES.map((c) => (
              <li key={c.id}>
                <b>{c.title}.</b> {c.body}
              </li>
            ))}
          </ul>
          <h3>In numbers</h3>
          <Metrics items={HEADLINE_METRICS} />
        </>
      ),
    };
  if (id === "education")
    return {
      title: "Education and dates",
      body: (
        <>
          <p>
            <b>{EDUCATION.degree}</b>, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </p>
          <h3>The years so far</h3>
          <ul className={s.years}>
            {TIMELINE.map((q) => (
              <li key={q.label}>
                <span>{q.to ? `${q.at} – ${q.to}` : q.id === "akin" ? `${q.at} – Present` : q.at}</span>
                <b>{q.label}</b>
                {q.what}
              </li>
            ))}
          </ul>
        </>
      ),
    };
  return null;
}
