import type { ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  PERSON,
  PROJECTS,
  ROLES,
  type Metric,
  type Project,
  type Role,
} from "../_shared/content";
import s from "./v4.module.css";

export type SheetProps = { flipped: string | null; onFlip(id: string): void };

/** A page pegged to the wire. Front holds the headline, back holds the detail. */
function Sheet({
  id,
  side,
  front,
  back,
  extra,
  turn,
  label,
  flipped,
  onFlip,
}: SheetProps & {
  id: string;
  label: string;
  side: "left" | "right";
  front: ReactNode;
  back?: ReactNode;
  extra?: ReactNode;
  turn?: ReactNode;
}) {
  const on = flipped === id;
  return (
    <section className={s.sheet} data-scene={id} data-side={side} tabIndex={-1} aria-label={label}>
      <div className={s.swing} data-swing="">
        <div className={s.flip} data-flip="" data-on={on || undefined}>
          <div className={s.page} data-face="front" inert={on}>
            <i className={s.string} aria-hidden="true" />
            <i className={s.string} aria-hidden="true" />
            <div className={s.body} data-body="">
              {front}
            </div>
            {back && (
              <div className={s.foot}>
                {extra}
                <button
                  type="button"
                  data-turn=""
                  aria-expanded={on}
                  className={s.turn}
                  onClick={() => onFlip(id)}
                >
                  {turn}
                </button>
              </div>
            )}
          </div>
          {back && (
            <div className={`${s.page} ${s.back}`} data-face="back" inert={!on}>
              <i className={s.string} aria-hidden="true" />
              <i className={s.string} aria-hidden="true" />
              <div className={s.body} data-body="">
                {back}
              </div>
              <div className={s.foot}>
                <button
                  type="button"
                  data-turn=""
                  aria-expanded={on}
                  className={s.turn}
                  onClick={() => onFlip(id)}
                >
                  Turn back
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
const Metrics = ({ list }: { list: Metric[] }) => (
  <dl className={s.metrics} data-one={list.length === 1 || undefined}>
    {list.map((m) => (
      <div key={m.label}>
        <dt>{m.label}</dt>
        <dd>{m.value}</dd>
      </div>
    ))}
  </dl>
);
const Points = ({ list }: { list: string[] }) => (
  <ul className={s.points}>
    {list.map((p) => (
      <li key={p}>{p}</li>
    ))}
  </ul>
);

export function AboutSheet(p: SheetProps) {
  return (
    <Sheet
      id="about"
      label="About"
      side="left"
      {...p}
      turn="Turn over for what I do"
      front={
        <>
          <h2>About</h2>
          <p>{ABOUT[0]}</p>
          <p className={s.line}>{ABOUT[1]}</p>
          <p className={`${s.quiet} ${s.last}`}>{ABOUT[2]}</p>
        </>
      }
      back={
        <>
          <h3 className={s.againLast}>More about me</h3>
          <p className={s.again}>{ABOUT[1]}</p>
          <p className={s.againLast}>{ABOUT[2]}</p>
          <h3>What I do</h3>
          <dl className={s.caps}>
            {CAPABILITIES.map((c) => (
              <div key={c.id}>
                <dt>{c.title}</dt>
                <dd>{c.body}</dd>
              </div>
            ))}
          </dl>
          <p className={s.stack}>
            <b>Education</b> {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </p>
        </>
      }
    />
  );
}
export function RoleSheet({ role, side, ...p }: SheetProps & { role: Role; side: "left" | "right" }) {
  return (
    <Sheet
      id={role.id}
      label={role.company}
      side={side}
      {...p}
      turn="Turn over for the work"
      front={
        <>
          <h2>{role.company}</h2>
          <p className={s.meta}>
            <b>{role.title}</b>
            <br />
            {role.start} to {role.end}
            <br />
            {role.place}, {role.mode.toLowerCase()}
          </p>
          <p className={s.line}>{role.line}</p>
          <Metrics list={role.metrics} />
        </>
      }
      back={
        <>
          <h3>{role.company}: the work</h3>
          <p className={s.again}>{role.line}</p>
          <Points list={role.points} />
          <p className={s.stack}>{role.stack.join(", ")}</p>
        </>
      }
    />
  );
}
export function ProjectSheet({
  project,
  side,
  next,
  onNext,
  ...p
}: SheetProps & { project: Project; side: "left" | "right"; next: string; onNext(): void }) {
  return (
    <Sheet
      id={project.id}
      label={project.title}
      side={side}
      {...p}
      turn={
        <>
          Turn over<span className={s.rest}> for details</span>
        </>
      }
      front={
        <>
          <h2 className={s.long}>{project.title}</h2>
          <p className={s.meta}>
            <b>{project.client}</b>
            {project.year ? `, ${project.year}` : ""}. {project.role}
          </p>
          <p>{project.tagline}</p>
          <Metrics list={[project.metric]} />
        </>
      }
      extra={
        <button type="button" className={s.next} onClick={onNext}>
          Next: {next}
        </button>
      }
      back={
        <>
          <h3>{project.short}: how it works</h3>
          <p>{project.summary}</p>
          <Points list={project.points} />
          <p className={s.stack}>{project.stack.join(", ")}</p>
        </>
      }
    />
  );
}
export function ContactSheet({ copied, onCopy, ...p }: SheetProps & { copied: boolean; onCopy(): void }) {
  return (
    <Sheet
      id="contact"
      label="Contact"
      side="left"
      {...p}
      front={
        <>
          <h2>Write to me</h2>
          <p>{PERSON.availability}</p>
          <p className={s.mail}>
            <a href={PERSON.emailHref}>{PERSON.email}</a>
            <button type="button" onClick={onCopy} aria-live="polite">
              {copied ? "Copied" : "Copy email"}
            </button>
          </p>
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
            <li>
              <a href={PERSON.resume} target="_blank" rel="noreferrer">
                Resume (PDF)
              </a>
            </li>
          </ul>
          <p className={s.quiet}>
            {PERSON.location}. {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.years}.
          </p>
        </>
      }
    />
  );
}
export { PROJECTS, ROLES };
