/* What the front slab of every stop says, and the longer sheet behind "Read more". All copy comes from _shared. */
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
  type ProjectId,
  type Role,
} from "../_shared/content";
import { TIMELINE, chapter } from "../_shared/story";
import type { Stop, StopId } from "./journey";
import s from "./site.module.css";

export type Acts = {
  go(id: string): void;
  act(id: StopId): void;
  more(id: StopId): void;
  copy(): void;
  copied: boolean;
  clock: string;
  /** the step the scene is showing */ step: number;
};

const roleOf = (id: string) => ROLES.find((r) => r.id === id) as Role;
const projectOf = (id: string) => PROJECTS.find((p) => p.id === id)!;
export const isWork = (id: string) =>
  ROLES.some((r) => r.id === id) || PROJECTS.some((p) => p.id === (id as ProjectId));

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
const Flow = ({ stop, step }: { stop: Stop; step: number }) => (
  <ol className={s.flow} aria-label="How it works">
    {stop.steps.map((x, i) => (
      <li key={x.name} data-now={i === step || undefined}>
        {x.name}
      </li>
    ))}
  </ol>
);
const Buttons = ({
  stop,
  a,
  more = true,
  children,
}: {
  stop: Stop;
  a: Acts;
  more?: boolean;
  children?: ReactNode;
}) => (
  <div className={s.buttons}>
    {stop.act && (
      <button type="button" className={s.main} onClick={() => a.act(stop.id)}>
        {stop.act}
      </button>
    )}
    {children}
    {more && (
      <button type="button" className={s.quiet} onClick={() => a.more(stop.id)} aria-haspopup="dialog">
        Read more
      </button>
    )}
  </div>
);
const Years = ({ full = false }: { full?: boolean }) => (
  <ul className={s.years}>
    {TIMELINE.map((t) => (
      <li key={t.label}>
        <span>{t.to ? `${t.at} – ${t.to}` : t.at === "Dec 2025" ? `${t.at} – Present` : t.at}</span>
        <span>
          <b>{t.label}</b>
          {full && <>, {t.what}</>}
        </span>
      </li>
    ))}
  </ul>
);

export function Card({ stop, a }: { stop: Stop; a: Acts }) {
  const id = stop.id;
  if (id === "intro")
    return (
      <>
        <h1>{PERSON.name}</h1>
        <p className={s.lead}>{PERSON.headline}</p>
        <p className={s.wide}>{PERSON.summary}</p>
        <p className={s.open}>{PERSON.availability}</p>
        <div className={s.buttons}>
          <button type="button" className={s.main} onClick={() => a.go("projects")}>
            See projects
          </button>
          <button type="button" className={s.second} onClick={() => a.go("contact")}>
            Contact
          </button>
          <a className={s.quiet} href={PERSON.resume} target="_blank" rel="noreferrer">
            Résumé
          </a>
        </div>
      </>
    );
  if (id === "about")
    return (
      <>
        <h2>About</h2>
        <p>{PERSON.summary}</p>
        <Numbers list={HEADLINE_METRICS.slice(0, 2)} />
        <ul className={s.caps}>
          {CAPABILITIES.map((c, i) => (
            <li key={c.id} data-now={i === a.step || undefined}>
              {c.title}
            </li>
          ))}
        </ul>
        <Buttons stop={stop} a={a} />
      </>
    );
  if (id === "experience" || id === "projects") {
    const c = chapter(id);
    return (
      <>
        <div>
          <h2>{c.title}</h2>
          <p>{c.intro}</p>
        </div>
        <ul className={s.doors}>
          {c.items.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => a.go(x.id)}>
                <b>{x.label}</b>
                <span>
                  {id === "experience"
                    ? `${roleOf(x.id).start} – ${roleOf(x.id).end}`
                    : projectOf(x.id).client}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (stop.chapter === "experience") {
    const r = roleOf(id);
    return (
      <>
        <p className={s.place} data-place="">
          Experience, {ROLES.indexOf(r) + 1} of {ROLES.length}
        </p>
        <h2>{r.company}</h2>
        <p className={s.meta}>
          <b>{r.title}</b>
          <span>
            {r.start} – {r.end}
          </span>
          <span className={s.wide}>
            {r.place} ({r.mode.toLowerCase()})
          </span>
        </p>
        <p>{r.line}</p>
        <Numbers list={r.metrics.slice(0, 2)} />
        <Flow stop={stop} step={a.step} />
        <Buttons stop={stop} a={a} />
      </>
    );
  }
  if (stop.chapter === "projects") {
    const p = projectOf(id);
    return (
      <>
        <p className={s.place} data-place="">
          Projects, {PROJECTS.indexOf(p) + 1} of {PROJECTS.length}
        </p>
        <h2>{p.title}</h2>
        <p className={s.meta}>
          <b>{p.client}</b>
          {p.year && <span>{p.year}</span>}
          <span className={s.wide}>{p.role}</span>
        </p>
        <p>{p.tagline}</p>
        <Numbers list={[p.metric]} />
        <Flow stop={stop} step={a.step} />
        <Buttons stop={stop} a={a} />
      </>
    );
  }
  if (id === "skills")
    return (
      <>
        <h2>Skills</h2>
        <dl className={s.skills}>
          {SKILLS.map((g) => (
            <div key={g.id}>
              <dt>{g.title}</dt>
              <dd>{g.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
        <Buttons stop={stop} a={a} more={false}>
          <button
            type="button"
            className={`${s.quiet} ${s.phoneOnly}`}
            onClick={() => a.more("skills")}
            aria-haspopup="dialog"
          >
            Full list
          </button>
        </Buttons>
      </>
    );
  if (id === "education")
    return (
      <>
        <h2>Education</h2>
        <p className={s.lead}>{EDUCATION.degree}</p>
        <p className={s.meta}>
          <b>{EDUCATION.school}</b>
          <span>{EDUCATION.place}</span>
          <span>{EDUCATION.years}</span>
        </p>
        <h3 className={s.wide}>The years so far</h3>
        <div className={s.wide}>
          <Years />
        </div>
        <Buttons stop={stop} a={a} more={false}>
          <button
            type="button"
            className={`${s.quiet} ${s.phoneOnly}`}
            onClick={() => a.more("education")}
            aria-haspopup="dialog"
          >
            All years
          </button>
        </Buttons>
      </>
    );
  return (
    <>
      <h2>Contact</h2>
      <p>{PERSON.availability}</p>
      <a className={s.mail} href={PERSON.emailHref}>
        {PERSON.email}
      </a>
      <div className={s.buttons}>
        <button type="button" className={s.main} onClick={a.copy}>
          {a.copied ? "Email copied" : "Copy email"}
        </button>
        <a className={s.second} href={PERSON.resume} target="_blank" rel="noreferrer">
          Résumé (PDF)
        </a>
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
      <p className={s.clock}>
        {PERSON.location}
        {a.clock && <>, now {a.clock}</>}
      </p>
    </>
  );
}

/** The long version. */
export function More({ stop }: { stop: Stop }) {
  if (stop.id === "about")
    return (
      <>
        <h2>About</h2>
        {ABOUT.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <h3>What I do</h3>
        <dl className={s.steps}>
          {CAPABILITIES.map((c) => (
            <div key={c.id}>
              <dt>{c.title}</dt>
              <dd>{c.body}</dd>
            </div>
          ))}
        </dl>
        <h3>In numbers</h3>
        <Numbers list={HEADLINE_METRICS} />
      </>
    );
  if (stop.id === "skills")
    return (
      <>
        <h2>Skills</h2>
        {SKILLS.map((g) => (
          <div key={g.id}>
            <h3>{g.title}</h3>
            <p>{g.items.join(", ")}</p>
          </div>
        ))}
      </>
    );
  if (stop.id === "education")
    return (
      <>
        <h2>The years so far</h2>
        <Years full />
      </>
    );
  const w = stop.chapter === "experience" ? roleOf(stop.id) : projectOf(stop.id);
  if (!w) return null; // the intro, the two chapter openings and the contact card say everything already
  const isRole = "company" in w;
  return (
    <>
      <h2>{isRole ? w.company : w.title}</h2>
      <p className={s.meta}>
        <b>{isRole ? w.title : w.client}</b>
        <span>{isRole ? `${w.start} – ${w.end}` : [w.year, w.role].filter(Boolean).join(", ")}</span>
        {isRole && <span>{`${w.place} (${w.mode.toLowerCase()})`}</span>}
      </p>
      {!isRole && <p>{w.summary}</p>}
      <h3>What I did</h3>
      <ul className={s.points}>
        {w.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <h3>How it works</h3>
      <dl className={s.steps}>
        {stop.steps.map((x) => (
          <div key={x.name}>
            <dt>{x.name}</dt>
            <dd>{x.does}</dd>
          </div>
        ))}
      </dl>
      <Numbers list={isRole ? w.metrics : [w.metric]} />
      <h3>Built with</h3>
      <p>{w.stack.join(", ")}</p>
    </>
  );
}
