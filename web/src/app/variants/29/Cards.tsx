"use client";
/* The words of every stop: a short card beside the room, and a sheet with everything else. */
import type { ReactNode } from "react";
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
import { chapter, TIMELINE, type Step } from "../_shared/story";
import { placeOf, STOPS, stopIndex } from "./stops";
import s from "./house.module.css";

export type CardTools = {
  go: (i: number) => void;
  /** the step the scene is acting out right now */ step: number;
  copied: boolean;
  copy: () => void;
  clock: string;
};

const Numbers = ({ list }: { list: Metric[] }) => (
  <dl className={s.numbers}>
    {list.map((m) => (
      <div key={m.label}>
        <dt>{m.label}</dt>
        <dd>{m.value}</dd>
      </div>
    ))}
  </dl>
);

const Steps = ({ steps, step }: { steps: Step[]; step: number }) => (
  <div className={s.flow}>
    <ol>
      {steps.map((x, i) => (
        <li key={x.name} data-now={i === step || undefined} data-done={i < step || undefined}>
          {x.name}
        </li>
      ))}
    </ol>
    <p>
      <b>{steps[Math.min(step, steps.length - 1)]?.name}: </b>
      {steps[Math.min(step, steps.length - 1)]?.does}
    </p>
  </div>
);

const Stack = ({ items }: { items: readonly string[] }) => (
  <ul className={s.stack}>
    {items.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

const Links = ({ id, go }: { id: "experience" | "projects"; go: (i: number) => void }) => {
  const items = STOPS.map((x, i) => ({ ...x, i })).filter((x) => x.chapter === id && x.steps.length);
  return (
    <ul className={s.links} data-many={items.length > 3 || undefined}>
      {items.map((x) => {
        const r = ROLES.find((k) => k.id === x.id),
          p = PROJECTS.find((k) => k.id === x.id);
        return (
          <li key={x.id}>
            <button type="button" onClick={() => go(x.i)} style={{ ["--tint" as string]: x.tint }}>
              <b>{r?.company ?? p?.title}</b>
              <span>{r ? `${r.start} to ${r.end}` : p?.client}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
};

/** What stands on the card of stop `i`. */
export function cardBody(i: number, t: CardTools): ReactNode {
  const stop = STOPS[i];
  const role = ROLES.find((r) => r.id === stop.id),
    project = PROJECTS.find((p) => p.id === stop.id);
  if (role)
    return (
      <>
        <p className={s.place}>{placeOf(i)}</p>
        <h3>{role.company}</h3>
        <p className={s.what}>
          <b>{role.title}</b>
          <span>
            {role.start} to {role.end}
          </span>
          <span className={s.wide}>
            {role.place} ({role.mode.toLowerCase()})
          </span>
        </p>
        <p className={s.lead}>{role.line}</p>
        <Numbers list={role.metrics.slice(0, 2)} />
        <Steps steps={stop.steps} step={t.step} />
      </>
    );
  if (project)
    return (
      <>
        <p className={s.place}>{placeOf(i)}</p>
        <h3>{project.title}</h3>
        <p className={s.what}>
          <b>{project.client}</b>
          {project.year && <span>{project.year}</span>}
          <span className={s.wide}>{project.role}</span>
        </p>
        <p className={s.lead}>{project.tagline}</p>
        <Numbers list={[project.metric]} />
        <Steps steps={stop.steps} step={t.step} />
      </>
    );
  switch (stop.id) {
    case "intro":
      return (
        <>
          <h1>{PERSON.name}</h1>
          <p className={s.headline}>{PERSON.headline}</p>
          <p className={s.open}>{PERSON.availability}</p>
          <p className={s.lead + " " + s.wide}>{PERSON.summary}</p>
          <p className={s.pair}>
            <button type="button" className={s.main} onClick={() => t.go(stopIndex("projects"))}>
              Projects
            </button>
            <button type="button" className={s.second} onClick={() => t.go(stopIndex("contact"))}>
              Contact
            </button>
          </p>
        </>
      );
    case "about":
      return (
        <>
          <h2>About</h2>
          <p className={s.lead}>{PERSON.summary}</p>
          <ul className={s.can}>
            {CAPABILITIES.map((c, k) => (
              <li key={c.id} data-now={k === t.step || undefined}>
                <b>{c.title}</b>
                <span>{c.body}</span>
              </li>
            ))}
          </ul>
        </>
      );
    case "experience":
      return (
        <>
          <h2>Experience</h2>
          <p className={s.lead}>{chapter("experience").intro}</p>
          <Links id="experience" go={t.go} />
        </>
      );
    case "projects":
      return (
        <>
          <h2>Projects</h2>
          <p className={s.lead}>{chapter("projects").intro}</p>
          <Links id="projects" go={t.go} />
        </>
      );
    case "skills":
      return (
        <>
          <h2>Skills</h2>
          <dl className={s.skills}>
            {SKILLS.map((g, k) => (
              <div key={g.id} data-now={k === t.step || undefined}>
                <dt>{g.title}</dt>
                <dd>{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </>
      );
    case "education":
      return (
        <>
          <h2>Education</h2>
          <p className={s.degree}>{EDUCATION.degree}</p>
          <p className={s.lead}>
            {EDUCATION.school}, {EDUCATION.place}
            <br />
            {EDUCATION.years}
          </p>
          <p className={s.note + " " + s.wide}>
            I studied while I built. The board in the classroom shows the years side by side.
          </p>
        </>
      );
    default:
      return (
        <>
          <h2>Contact</h2>
          <p className={s.open}>{PERSON.availability}</p>
          <p className={s.mail}>
            <a href={PERSON.emailHref}>{PERSON.email}</a>
            <button type="button" className={s.second} onClick={t.copy}>
              {t.copied ? "Copied" : "Copy"}
            </button>
          </p>
          <ul className={s.reach}>
            <li>
              <a href={PERSON.phoneHref}>{PERSON.phone}</a>
            </li>
            <li>
              <a href={PERSON.github} target="_blank" rel="noreferrer">
                {PERSON.githubLabel}
              </a>
            </li>
            <li>
              <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
                {PERSON.linkedinLabel}
              </a>
            </li>
          </ul>
          <p className={s.now}>
            {PERSON.location}. My time now: <time suppressHydrationWarning>{t.clock || "–"}</time>
          </p>
          <p className={s.pair}>
            <a className={s.main} href={PERSON.resume} target="_blank" rel="noreferrer">
              Résumé (PDF)
            </a>
          </p>
        </>
      );
  }
}

/** The long version, for the sheet behind "Read more". Null where the card already says it all. */
export function sheetBody(i: number): ReactNode | null {
  const stop = STOPS[i];
  const role = ROLES.find((r) => r.id === stop.id),
    project = PROJECTS.find((p) => p.id === stop.id);
  const steps = (
    <>
      <h4>How it works, step by step</h4>
      <ol className={s.how}>
        {stop.steps.map((x) => (
          <li key={x.name}>
            <b>{x.name}</b> {x.does}
          </li>
        ))}
      </ol>
    </>
  );
  if (role)
    return (
      <>
        <h3>
          {role.company}, {role.title}
        </h3>
        <p>
          {role.start} to {role.end}. {role.place} ({role.mode.toLowerCase()}).
        </p>
        <ul className={s.points}>
          {role.points.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <Numbers list={role.metrics} />
        {steps}
        <h4>Built with</h4>
        <Stack items={role.stack} />
      </>
    );
  if (project)
    return (
      <>
        <h3>{project.title}</h3>
        <p>
          {project.client}
          {project.year ? `, ${project.year}` : ""}. {project.role}.
        </p>
        <p>{project.summary}</p>
        <ul className={s.points}>
          {project.points.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <Numbers list={[project.metric]} />
        {steps}
        <h4>Built with</h4>
        <Stack items={project.stack} />
      </>
    );
  if (stop.id === "about")
    return (
      <>
        <h3>About me</h3>
        {ABOUT.map((x) => (
          <p key={x}>{x}</p>
        ))}
        <h4>What I do</h4>
        <ul className={s.points}>
          {CAPABILITIES.map((c) => (
            <li key={c.id}>
              <b>{c.title}.</b> {c.body}
            </li>
          ))}
        </ul>
        <h4>In numbers</h4>
        <Numbers list={HEADLINE_METRICS} />
      </>
    );
  if (stop.id === "skills")
    return (
      <>
        <h3>Skills</h3>
        {SKILLS.map((g) => (
          <div key={g.id}>
            <h4>{g.title}</h4>
            <Stack items={g.items} />
          </div>
        ))}
      </>
    );
  if (stop.id === "education")
    return (
      <>
        <h3>The years</h3>
        <ol className={s.years}>
          {TIMELINE.map((x) => (
            <li key={x.label}>
              <b>
                {x.at}
                {x.to ? ` to ${x.to}` : x.kind === "work" ? " to now" : ""}
              </b>
              <span>{x.label}</span>
              <span>{x.what}</span>
            </li>
          ))}
        </ol>
      </>
    );
  return null;
}

/** Stops whose sheet exists, and the words on the button that opens it. */
export const moreLabel = (i: number): string | null =>
  STOPS[i].id === "education"
    ? "All the years"
    : STOPS[i].id === "skills"
      ? "All skills"
      : STOPS[i].steps.length || STOPS[i].id === "about"
        ? "Read more"
        : null;
