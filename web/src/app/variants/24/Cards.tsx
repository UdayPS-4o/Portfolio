/* What each stop says: the short card beside the scene, and the full text behind "Read more". */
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
import { PROJECT_FLOW, ROLE_FLOW, TIMELINE, chapter, type Step } from "../_shared/story";
import { indexOf, type Stop } from "./stops";
import s from "./harbour.module.css";

export type CardProps = {
  go: (id: string) => void;
  /** run this stop's scene, with an option */
  run: (choice?: number) => void;
  /** a link is pointed at: its container answers */
  point: (item: number) => void;
  /** step of the work the scene is acting out, -1 before, steps.length when done */
  step: number;
  picked: number;
  copied: boolean;
  copy: () => void;
  time: string;
};
type Card = {
  /** the words on the card */
  body: (p: CardProps) => ReactNode;
  /** the full text, opened on demand */
  more?: ReactNode;
  moreLabel?: string;
};

const Metrics = ({ list }: { list: readonly Metric[] }) => (
  <dl className={s.metrics}>
    {list.map((m) => (
      <div key={m.label}>
        <dt>{m.value}</dt>
        <dd>{m.label}</dd>
      </div>
    ))}
  </dl>
);
const Flow = ({ steps, step }: { steps: Step[]; step: number }) => (
  <div className={s.flow}>
    <ol>
      {steps.map((x, i) => (
        <li key={x.name} data-state={i === step ? "now" : i < step ? "done" : undefined}>
          {x.name}
        </li>
      ))}
    </ol>
    <p>{steps[Math.min(Math.max(step, 0), steps.length - 1)].does}</p>
  </div>
);
const FullFlow = ({ steps }: { steps: Step[] }) => (
  <>
    <h3>How it works</h3>
    <ol className={s.fullFlow}>
      {steps.map((x) => (
        <li key={x.name}>
          <b>{x.name}</b> {x.does}
        </li>
      ))}
    </ol>
  </>
);
const Points = ({ title, list }: { title: string; list: readonly string[] }) => (
  <>
    <h3>{title}</h3>
    <ul className={s.points}>
      {list.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
  </>
);
const Stack = ({ list }: { list: readonly string[] }) => (
  <>
    <h3>Built with</h3>
    <p>{list.join(", ")}</p>
  </>
);
const Choices = ({
  list,
  picked,
  run,
  title,
}: {
  list: readonly string[];
  picked: number;
  run: (i: number) => void;
  title: string;
}) => (
  <div className={s.choices} role="group" aria-label={title}>
    {list.map((c, i) => (
      <button key={c} type="button" aria-pressed={picked === i} onClick={() => run(i)}>
        {c}
      </button>
    ))}
  </div>
);
const Place = ({ stop }: { stop: Stop }) => <p className={s.place}>{stop.place}</p>;
const Resume = () => (
  <a className={s.button} data-quiet="" href={PERSON.resume} target="_blank" rel="noreferrer">
    Résumé (PDF)
  </a>
);

const chapterCard = (id: "experience" | "projects"): Card => ({
  body: ({ go, point }) => {
    const c = chapter(id);
    return (
      <>
        <h2>{c.title}</h2>
        <p className={s.lead}>{c.intro}</p>
        <ul className={s.links}>
          {c.items.map((it, i) => {
            const r = ROLES.find((x) => x.id === it.id),
              p = PROJECTS.find((x) => x.id === it.id);
            return (
              <li key={it.id}>
                <button
                  type="button"
                  onClick={() => go(it.id)}
                  onPointerEnter={() => point(i)}
                  onPointerLeave={() => point(-1)}
                  onFocus={() => point(i)}
                  onBlur={() => point(-1)}
                >
                  <b>{it.label}</b>
                  <span>{r ? `${r.start} – ${r.end}` : p?.client}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </>
    );
  },
});

const roleCards = Object.fromEntries(
  ROLES.map((r): [string, Card] => [
    r.id,
    {
      body: ({ step, run, picked }) => (
        <>
          <h2>{r.company}</h2>
          <p className={s.role}>
            {r.title}
            <span>
              {r.start} – {r.end} · {r.place} ({r.mode.toLowerCase()})
            </span>
          </p>
          <p className={s.line}>{r.line}</p>
          <Metrics list={r.metrics} />
          <Flow steps={ROLE_FLOW[r.id]} step={step} />
          {r.cities && <Choices title="City" list={r.cities} picked={picked} run={run} />}
          {r.id === "delivo" && <Choices title="Carrier" list={CARRIERS} picked={picked} run={run} />}
        </>
      ),
      more: (
        <>
          <p className={s.sheetMeta}>
            {r.title}, {r.place} ({r.mode.toLowerCase()}), {r.start} – {r.end}
          </p>
          <Points title="What I did" list={r.points} />
          <FullFlow steps={ROLE_FLOW[r.id]} />
          <Stack list={r.stack} />
        </>
      ),
    },
  ]),
);
const CARRIERS = ["Bluedart", "Bombino Exp", "Partner"];

const projectCards = Object.fromEntries(
  PROJECTS.map((p): [string, Card] => [
    p.id,
    {
      body: ({ step }) => (
        <>
          <h2>{p.title}</h2>
          <p className={s.role}>
            {p.client}
            {p.year ? `, ${p.year}` : ""}
            <span>{p.role}</span>
          </p>
          <p className={s.line}>{p.tagline}</p>
          <Metrics list={[p.metric]} />
          <Flow steps={PROJECT_FLOW[p.id]} step={step} />
        </>
      ),
      more: (
        <>
          <p className={s.sheetMeta}>
            {p.client}
            {p.year ? `, ${p.year}` : ""}. {p.role}
          </p>
          <p>{p.summary}</p>
          <Points title="What I did" list={p.points} />
          <FullFlow steps={PROJECT_FLOW[p.id]} />
          <Stack list={p.stack} />
        </>
      ),
    },
  ]),
);

export const CARDS: Record<string, Card> = {
  intro: {
    body: ({ go }) => (
      <>
        <h1>
          <span>Uday Pratap</span> <span>Singh Parihar</span>
        </h1>
        <p className={s.headline}>{PERSON.headline}</p>
        <p className={s.available}>{PERSON.availability}</p>
        <div className={s.buttons}>
          <button type="button" className={s.button} onClick={() => go("projects")}>
            See projects
          </button>
          <button type="button" className={s.button} data-second="" onClick={() => go("contact")}>
            Contact
          </button>
          <Resume />
        </div>
      </>
    ),
  },
  about: {
    body: ({ run, picked }) => (
      <>
        <h2>About</h2>
        <p className={s.line}>{PERSON.summary}</p>
        <h3>What I do</h3>
        <ul className={s.does}>
          {CAPABILITIES.map((c, i) => (
            <li key={c.id}>
              <button type="button" aria-pressed={picked === i} onClick={() => run(i)}>
                <b>{c.title}</b>
                <span>{c.body}</span>
              </button>
            </li>
          ))}
        </ul>
      </>
    ),
    more: (
      <>
        {ABOUT.map((a) => (
          <p key={a}>{a}</p>
        ))}
        <Metrics list={HEADLINE_METRICS} />
        <h3>What I do</h3>
        <ul className={s.points}>
          {CAPABILITIES.map((c) => (
            <li key={c.id}>
              <b>{c.title}.</b> {c.body}
            </li>
          ))}
        </ul>
      </>
    ),
  },
  experience: chapterCard("experience"),
  projects: chapterCard("projects"),
  ...roleCards,
  ...projectCards,
  skills: {
    body: () => (
      <>
        <h2>Skills</h2>
        <ul className={s.skills}>
          {SKILLS.map((g) => (
            <li key={g.id} data-group={g.id}>
              <h3>{g.title}</h3>
              <p>{g.items.join(", ")}</p>
            </li>
          ))}
        </ul>
      </>
    ),
  },
  education: {
    body: ({ go }) => (
      <>
        <h2>Education</h2>
        <p className={s.role}>
          {EDUCATION.degree}
          <span>
            {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </span>
        </p>
        <h3>Alongside the degree</h3>
        <ol className={s.years}>
          {TIMELINE.filter((t) => t.kind !== "study").map((t) => (
            <li key={t.label}>
              <span>{t.to ? `${t.at} – ${t.to}` : t.id === "akin" ? `${t.at} – now` : t.at}</span>
              <button type="button" onClick={() => t.id && indexOf(t.id) >= 0 && go(t.id)}>
                {t.label}
              </button>
            </li>
          ))}
        </ol>
      </>
    ),
  },
  contact: {
    body: ({ copy, copied, time }) => (
      <>
        <h2>Contact</h2>
        <p className={s.line}>{PERSON.availability}</p>
        <p className={s.mail}>
          <a href={PERSON.emailHref}>{PERSON.email}</a>
        </p>
        <div className={s.buttons}>
          <button type="button" className={s.button} onClick={copy}>
            {copied ? "Email copied" : "Copy email"}
          </button>
          <Resume />
        </div>
        <ul className={s.ways}>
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
          {PERSON.location} <b suppressHydrationWarning>{time}</b>
        </p>
      </>
    ),
  },
};

export const PlaceLine = Place;
