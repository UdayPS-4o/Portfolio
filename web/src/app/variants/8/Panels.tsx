import type { ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  HEADLINE_METRICS,
  PERSON,
  SKILLS,
  project,
  role,
  type Metric,
  type ProjectId,
  type Role,
} from "../_shared/content";
import { TIMELINE, chapter } from "../_shared/story";
import { STOPS, type Stop } from "./stops";
import s from "./machine.module.css";

const Metrics = ({ m }: { m: readonly Metric[] }) => (
  <ul className={s.metrics}>
    {m.map((x) => (
      <li key={x.label}>
        <b data-plain={x.value === "0" || undefined}>{x.value}</b>
        <span>{x.label}</span>
      </li>
    ))}
  </ul>
);
const Points = ({ list }: { list: readonly string[] }) => (
  <ul className={s.points}>
    {list.map((p) => (
      <li key={p}>{p}</li>
    ))}
  </ul>
);
const Steps = ({ stop }: { stop: Stop }) => (
  <>
    <h3>How it works, step by step</h3>
    <ol className={s.steps}>
      {stop.steps.map((x) => (
        <li key={x.name}>
          <strong>{x.name}.</strong> {x.does}
        </li>
      ))}
    </ol>
  </>
);
export const Links = ({ copy }: { copy: ReactNode }) => (
  <>
    <div className={s.mail}>
      <a href={PERSON.emailHref}>{PERSON.email}</a>
      {copy}
    </div>
    <ul className={s.links}>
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
  </>
);

export type Slots = {
  /** the copy-email button */ copy: ReactNode;
  /** the time in Indore, ticking */ clock: ReactNode;
  /** scrolls to a stop */ go: (id: string) => void;
};

/** An opening paragraph. A small phone shows its first sentence; the rest is on the About stop and in its sheet. */
const Lead = ({ text }: { text: string }) => {
  const end = text.indexOf(". ") + 1;
  return (
    <p className={s.lead}>
      {end ? text.slice(0, end) : text}
      {end > 0 && <span className={s.rest}>{text.slice(end)}</span>}
    </p>
  );
};

/** What stands on the card of a stop. */
export function Card({ stop, slots }: { stop: Stop; slots: Slots }) {
  if (stop.kind === "intro")
    return (
      <>
        <h1>{PERSON.name}</h1>
        <p className={s.headline}>{PERSON.headline}</p>
        <Lead text={PERSON.summary} />
        <p className={s.open}>{PERSON.availability}</p>
      </>
    );
  if (stop.kind === "about")
    return (
      <>
        <h2>About</h2>
        <Lead text={ABOUT[0]} />
        <Metrics m={HEADLINE_METRICS.slice(0, 2)} />
      </>
    );
  if (stop.kind === "chapter") {
    const c = chapter(stop.id as "experience" | "projects");
    return (
      <>
        <h2 className={s.chapterWord}>{c.title}</h2>
        <p className={s.lead}>{c.intro}</p>
        <ul className={s.items}>
          {c.items.map((it) => {
            const r = stop.id === "experience" ? role(it.id as Role["id"]) : null,
              p = r ? null : project(it.id as ProjectId);
            return (
              <li key={it.id}>
                <a
                  href={`#${it.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    slots.go(it.id);
                  }}
                >
                  <strong>{it.label}</strong>
                  <span>{r ? `${r.start} to ${r.end}` : `${p!.client}${p!.year ? `, ${p!.year}` : ""}`}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </>
    );
  }
  if (stop.kind === "role") {
    const r = role(stop.id as Role["id"]);
    return (
      <>
        <p className={s.place}>{stop.place}</p>
        <h2>{r.company}</h2>
        <p className={s.sub}>{r.title}</p>
        <p className={s.meta}>
          {r.start} to {r.end}. {r.place}, {r.mode.toLowerCase()}.
        </p>
        <p className={s.lead}>{r.line}</p>
        <Metrics m={r.metrics} />
      </>
    );
  }
  if (stop.kind === "project") {
    const p = project(stop.id as ProjectId);
    return (
      <>
        <p className={s.place}>{stop.place}</p>
        <h2>{p.title}</h2>
        <p className={s.sub}>
          {p.client}
          {p.year ? `, ${p.year}` : ""}
        </p>
        <p className={s.meta}>{p.role}</p>
        <p className={s.lead}>{p.tagline}</p>
        <Metrics m={[p.metric]} />
      </>
    );
  }
  if (stop.kind === "skills")
    return (
      <>
        <h2>Skills</h2>
        <dl className={s.skills}>
          {SKILLS.map((g) => (
            <div key={g.id} data-g={g.id}>
              <dt>{g.title}</dt>
              <dd>{g.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </>
    );
  if (stop.kind === "education")
    return (
      <>
        <h2>Education</h2>
        <p className={s.sub}>{EDUCATION.degree}</p>
        <p className={s.meta}>
          {EDUCATION.school}, {EDUCATION.place}
          <br />
          {EDUCATION.years}
        </p>
        <h3 className={s.wideBlock}>Alongside it</h3>
        <ul className={s.key}>
          <li data-k="study">Degree</li>
          <li data-k="work">Companies</li>
          <li data-k="project">Projects</li>
        </ul>
      </>
    );
  return (
    <>
      <h2>Contact</h2>
      <p className={s.sub}>{PERSON.availability}</p>
      <Links copy={slots.copy} />
      <p className={s.now}>
        {PERSON.location}. {slots.clock}
      </p>
    </>
  );
}

/** The long version, for the sheet. Empty where the card already says it all. */
export function sheetTitle(stop: Stop) {
  if (stop.kind === "role") return role(stop.id as Role["id"]).company;
  if (stop.kind === "project") return project(stop.id as ProjectId).title;
  if (stop.kind === "about" || stop.kind === "skills") return stop.label;
  if (stop.kind === "education") return "The years";
  return "";
}
export function Sheet({ stop }: { stop: Stop }) {
  if (stop.kind === "about")
    return (
      <>
        <p>{PERSON.summary}</p>
        {ABOUT.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <h3>What I do</h3>
        <ul className={s.points}>
          {CAPABILITIES.map((c) => (
            <li key={c.id}>
              <strong>{c.title}.</strong> {c.body}
            </li>
          ))}
        </ul>
        <h3>In numbers</h3>
        <Metrics m={HEADLINE_METRICS} />
      </>
    );
  if (stop.kind === "role") {
    const r = role(stop.id as Role["id"]);
    return (
      <>
        <p className={s.sub}>{r.title}</p>
        <p className={s.meta}>
          {r.start} to {r.end}. {r.place}, {r.mode.toLowerCase()}.
        </p>
        <p>{r.line}</p>
        <Metrics m={r.metrics} />
        <h3>What I did</h3>
        <Points list={r.points} />
        <Steps stop={stop} />
        <h3>Built with</h3>
        <p>{r.stack.join(", ")}</p>
      </>
    );
  }
  if (stop.kind === "project") {
    const p = project(stop.id as ProjectId);
    return (
      <>
        <p className={s.sub}>
          {p.client}
          {p.year ? `, ${p.year}` : ""}
        </p>
        <p className={s.meta}>{p.role}</p>
        <p>{p.summary}</p>
        <Metrics m={[p.metric]} />
        <h3>What I did</h3>
        <Points list={p.points} />
        <Steps stop={stop} />
        <h3>Built with</h3>
        <p>{p.stack.join(", ")}</p>
      </>
    );
  }
  if (stop.kind === "skills")
    return (
      <>
        {SKILLS.map((g) => (
          <div key={g.id}>
            <h3>{g.title}</h3>
            <p>{g.items.join(", ")}</p>
          </div>
        ))}
      </>
    );
  if (stop.kind === "education")
    return (
      <ol className={s.years}>
        {TIMELINE.map((t) => (
          <li key={t.label} data-k={t.kind}>
            <b>
              {t.at}
              {t.to ? ` to ${t.to}` : t.kind === "work" ? " to today" : ""}
            </b>
            <strong>{t.label}</strong>
            <span>{t.what}</span>
          </li>
        ))}
      </ol>
    );
  return null;
}
export const hasSheet = STOPS.map((x) => sheetTitle(x) !== "");
