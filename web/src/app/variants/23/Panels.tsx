/* The words of every stop. All facts come from _shared/content.ts and _shared/story.ts. */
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
import { PROJECT_FLOW, ROLE_FLOW, TIMELINE, chapter, type Step } from "../_shared/story";
import type { Stop } from "./stops";
import s from "./oneline.module.css";

export type Help = {
  go: (id: string) => void;
  play: () => void;
  copy: () => void;
  copied: boolean;
  clock: string;
  skill: string;
  pickSkill: (name: string, row: number, u: number) => void;
  word: ReactNode;
  /** the step that is running right now */ step: Step | null;
};

/** A number; its +, < sits in the text face, where the serif would draw it hair thin. */
const Figure = ({ value }: { value: string }) => (
  <b>{value.split(/([+<])/).map((q, i) => (i % 2 ? <i key={i}>{q}</i> : q))}</b>
);

const Numbers = ({ list }: { list: Metric[] }) => (
  <ul className={s.numbers}>
    {list.map((m) => (
      <li key={m.label}>
        <Figure value={m.value} /> <span>{m.label}</span>
      </li>
    ))}
  </ul>
);
/** The numbers; while the system runs, the current step takes their place. */
const Proof = ({ list, step }: { list: Metric[]; step: Step | null }) => (
  <div className={s.proof} data-running={step ? "" : undefined}>
    <Numbers list={list} />
    <p aria-live="polite">
      {step && (
        <>
          <b>{step.name}</b> {step.does}
        </>
      )}
    </p>
  </div>
);
const Flow = ({ steps }: { steps: Step[] }) => (
  <>
    <h3>How it works</h3>
    <ol className={s.flow}>
      {steps.map((q) => (
        <li key={q.name}>
          <b>{q.name}</b> <span>{q.does}</span>
        </li>
      ))}
    </ol>
  </>
);
const Stack = ({ items }: { items: string[] }) => (
  <>
    <h3>Built with</h3>
    <p>{items.join(", ")}</p>
  </>
);
const when = (r: Role) => `${r.start} to ${r.end}`;

/** The years as a list. */
const Years = () => (
  <ul className={s.years}>
    {[...TIMELINE].reverse().map((q) => (
      <li key={q.label}>
        <span>{q.to ? `${q.at} to ${q.to}` : q.at}</span> <b>{q.label}</b> <i>{q.what}</i>
      </li>
    ))}
  </ul>
);

export function Panel({ stop, help }: { stop: Stop; help: Help }): ReactNode {
  const { go } = help;
  switch (stop.id) {
    case "intro":
      return (
        <div className={s.hello}>
          <h1>{PERSON.name}</h1>
          <div>
            <p className={s.lead}>{PERSON.headline}</p>
            <p>{PERSON.availability}</p>
            <div className={s.row}>
              <a className={s.solid} href="#projects" onClick={(e) => (e.preventDefault(), go("projects"))}>
                See the projects
              </a>
              <a className={s.open} href="#contact" onClick={(e) => (e.preventDefault(), go("contact"))}>
                Contact
              </a>
              {help.word}
            </div>
            <p className={s.cue}>Scroll to follow the line. Pull it, or draw your own.</p>
          </div>
        </div>
      );
    case "about":
      return (
        <>
          <h2>About</h2>
          <p>{PERSON.summary}</p>
          <ul className={s.does}>
            {CAPABILITIES.map((c) => (
              <li key={c.id}>{c.title}</li>
            ))}
          </ul>
        </>
      );
    case "experience":
    case "projects": {
      const c = chapter(stop.chapter);
      return (
        <div className={s.opening}>
          <h2>
            <span className={s.hidden}>{c.title}. </span>
            {c.intro}
          </h2>
          <ul>
            {c.items.map(({ id, label }) => {
              const r = stop.id === "experience" ? role(id as Role["id"]) : null;
              return (
                <li key={id}>
                  <a href={`#${id}`} onClick={(e) => (e.preventDefault(), go(id))}>
                    <b>{label}</b> <span>{r ? r.title : project(id as ProjectId).client}</span>
                    {r && <span>{when(r)}</span>}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      );
    }
    case "akin":
    case "tradyon":
    case "delivo": {
      const r = role(stop.id);
      return (
        <>
          <h2>{r.company}</h2>
          <p className={s.meta}>
            {r.title}, {when(r)}
            <br />
            {r.place}, {r.mode.toLowerCase()}
          </p>
          <p>{r.line}</p>
          <Proof list={r.metrics} step={help.step} />
        </>
      );
    }
    case "skills":
      return (
        <>
          <div className={s.skillHead}>
            <h2>Skills</h2>
            <p aria-live="polite">{help.skill || "Press a skill to see where I used it."}</p>
          </div>
          <ul className={s.shelves}>
            {SKILLS.map((g, row) => (
              <li key={g.id} data-shelf={row}>
                <h3>{g.title}</h3>
                <ul>
                  {g.items.map((q, k) => (
                    <li key={q}>
                      <button
                        type="button"
                        onClick={() => help.pickSkill(q, row, (k + 1.5) / (g.items.length + 1.5))}
                      >
                        {q}
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      );
    case "education":
      return (
        <>
          <h2>Education</h2>
          <p className={s.lead}>{EDUCATION.degree}</p>
          <p className={s.meta}>
            {EDUCATION.school}, {EDUCATION.place}
            <br />
            {EDUCATION.years}
          </p>
          <div className={s.yearsHere}>
            <h3>The years</h3>
            <Years />
          </div>
        </>
      );
    case "contact":
      return (
        <>
          <h2>Contact</h2>
          <p>{PERSON.availability}</p>
          <p className={s.mail}>
            <a href={PERSON.emailHref}>{PERSON.email}</a>
          </p>
          <div className={s.row}>
            <button type="button" className={s.solid} onClick={help.copy}>
              {help.copied ? "Copied" : "Copy email"}
            </button>
            <a className={s.open} href={PERSON.resume} target="_blank" rel="noreferrer">
              Résumé (PDF)
            </a>
          </div>
          <ul className={s.links}>
            <li>
              <a href={PERSON.phoneHref}>{PERSON.phone}</a>
            </li>
            <li>
              <a href={PERSON.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
            </li>
            <li>
              <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </li>
          </ul>
          <p className={s.meta}>
            {PERSON.location}
            {help.clock && (
              <>
                , <time>{help.clock}</time> there now
              </>
            )}
          </p>
        </>
      );
    default: {
      const p = project(stop.id as ProjectId);
      return (
        <>
          <h2>{p.title}</h2>
          <p className={s.meta}>{[p.client, p.year].filter(Boolean).join(", ")}</p>
          <p>{p.tagline}</p>
          <Proof list={[p.metric]} step={help.step} />
        </>
      );
    }
  }
}

/** The long version, for the sheet. */
export function More({ stop }: { stop: Stop }): ReactNode {
  switch (stop.id) {
    case "about":
      return (
        <>
          {ABOUT.map((t) => (
            <p key={t}>{t}</p>
          ))}
          <h3>What I do</h3>
          <ul className={s.flow}>
            {CAPABILITIES.map((c) => (
              <li key={c.id}>
                <b>{c.title}</b> <span>{c.body}</span>
              </li>
            ))}
          </ul>
          <h3>In numbers</h3>
          <Numbers list={HEADLINE_METRICS} />
        </>
      );
    case "akin":
    case "tradyon":
    case "delivo": {
      const r = role(stop.id);
      return (
        <>
          <p className={s.meta}>
            {r.title}, {when(r)}. {r.place}, {r.mode.toLowerCase()}.
          </p>
          <ul className={s.points}>
            {r.points.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <Flow steps={ROLE_FLOW[r.id]} />
          <Stack items={r.stack} />
        </>
      );
    }
    case "education":
      return (
        <>
          <p>
            {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}.
          </p>
          <h3>The years</h3>
          <Years />
        </>
      );
    default: {
      const p = project(stop.id as ProjectId);
      return (
        <>
          <p className={s.meta}>{[p.client, p.year, p.role].filter(Boolean).join(", ")}</p>
          <p>{p.summary}</p>
          <ul className={s.points}>
            {p.points.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <Flow steps={PROJECT_FLOW[p.id]} />
          <Stack items={p.stack} />
        </>
      );
    }
  }
}
export const hasMore = (stop: Stop) =>
  !["intro", "experience", "projects", "skills", "contact"].includes(stop.id);
/** The steps read out under the picture while a run goes on. */
export const stepsOf = (id: string): Step[] =>
  id in ROLE_FLOW ? ROLE_FLOW[id as Role["id"]] : id in PROJECT_FLOW ? PROJECT_FLOW[id as ProjectId] : [];
