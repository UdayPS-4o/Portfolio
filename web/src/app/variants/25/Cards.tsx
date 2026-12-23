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
  project,
  role,
  type Metric,
} from "../_shared/content";
import { PROJECT_FLOW, ROLE_FLOW, TIMELINE, chapter, type Step } from "../_shared/story";
import { stopOf, type Stop } from "./stops";
import s from "./metro.module.css";

/** What the button of each stop does to its scene. */
export const ACTIONS: Record<string, string> = {
  intro: "Open the doors",
  about: "Turn the next sign",
  experience: "Bring in the trains",
  akin: "Book a ticket",
  tradyon: "Ask a question",
  delivo: "Send a shipment",
  projects: "Raise the gates",
  fieldops: "Send a message",
  ehr: "Book an appointment",
  ecommerce: "Drop the stock",
  ticketing: "Open the sale",
  copytrading: "Make a trade",
  skills: "Light the next line",
  education: "Next year",
};

export type CardTools = {
  /** the step, sign, line or year the scene shows right now */ step: number;
  pick: (n: number) => void;
  go: (stop: number) => void;
  copied: boolean;
  copy: () => void;
  time: string;
  visitor: string;
  setVisitor: (v: string) => void;
};
type Card = { place?: string; title: ReactNode; sub?: ReactNode; body: ReactNode; more?: ReactNode };

const Metrics = ({ list }: { list: Metric[] }) => (
  <dl className={s.metrics}>
    {list.map((m) => (
      <div key={m.label}>
        <dt>{m.label}</dt>
        <dd>{m.value}</dd>
      </div>
    ))}
  </dl>
);
const Flow = ({ steps, at }: { steps: Step[]; at: number }) => (
  <div className={s.flow}>
    <ol>
      {steps.map((x, i) => (
        <li key={x.name} data-now={i === at || undefined} data-done={i < at || undefined}>
          {x.name}
        </li>
      ))}
    </ol>
    <p>
      <b>{steps[Math.min(at, steps.length - 1)].name}.</b>{" "}
      {steps[Math.min(at, steps.length - 1)].does}
    </p>
  </div>
);
const FlowLong = ({ steps }: { steps: Step[] }) => (
  <>
    <h3>How it works</h3>
    <ol className={s.long}>
      {steps.map((x) => (
        <li key={x.name}>
          <b>{x.name}</b> {x.does}
        </li>
      ))}
    </ol>
  </>
);
const Points = ({ list }: { list: string[] }) => (
  <ul className={s.points}>
    {list.map((p) => (
      <li key={p}>{p}</li>
    ))}
  </ul>
);
const Years = ({ only }: { only?: string }) => (
  <ul className={s.years}>
    {TIMELINE.filter((t) => !only || t.at.includes(only)).map((t) => (
      <li key={t.label}>
        <span>{t.to ? `${t.at} – ${t.to}` : t.kind === "work" ? `${t.at} – now` : t.at}</span>
        <b>{t.label}</b>
        <i>{t.what}</i>
      </li>
    ))}
  </ul>
);

const cards: Record<string, (t: CardTools) => Card> = {
  intro: ({ go }) => ({
    title: PERSON.name,
    sub: PERSON.headline,
    body: (
      <>
        <p className={s.summary}>{PERSON.summary}</p>
        <p className={s.open}>{PERSON.availability}</p>
        <div className={s.doors}>
          <button type="button" className={s.solid} onClick={() => go(stopOf("projects"))}>
            Projects
          </button>
          <button type="button" className={s.solid} onClick={() => go(stopOf("contact"))}>
            Contact
          </button>
          <a className={s.plain} href={PERSON.resume} target="_blank" rel="noreferrer">
            Résumé (PDF)
          </a>
        </div>
      </>
    ),
    more: (
      <>
        <p>{PERSON.summary}</p>
        <h3>In numbers</h3>
        <Metrics list={HEADLINE_METRICS} />
        <h3>Based in</h3>
        <p>{PERSON.location}</p>
      </>
    ),
  }),
  about: ({ step, pick }) => ({
    title: "About",
    sub: "What I do, in four directions",
    body: (
      <>
        <ul className={s.signs}>
          {CAPABILITIES.map((c, i) => (
            <li key={c.id} data-now={i === step % 4 || undefined}>
              <button type="button" aria-pressed={i === step % 4} onClick={() => pick(i)}>
                {c.title}
              </button>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
        <div className={s.wide}>
          <Metrics list={HEADLINE_METRICS.slice(0, 2)} />
        </div>
      </>
    ),
    more: (
      <>
        {ABOUT.map((p) => (
          <p key={p.slice(0, 20)}>{p}</p>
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
        <Metrics list={HEADLINE_METRICS} />
      </>
    ),
  }),
  experience: ({ go }) => ({
    title: "Experience",
    sub: chapter("experience").intro,
    body: (
      <ul className={s.links}>
        {ROLES.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => go(stopOf(r.id))}>
              <b>{r.company}</b>
              <span>{r.title}</span>
              <i>
                {r.start} – {r.end}
              </i>
            </button>
          </li>
        ))}
      </ul>
    ),
  }),
  projects: ({ go }) => ({
    title: "Projects",
    sub: chapter("projects").intro,
    body: (
      <ul className={s.links}>
        {PROJECTS.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => go(stopOf(p.id))}>
              <b>{p.short}</b>
              <span>{p.client}</span>
              <i>{p.year}</i>
            </button>
          </li>
        ))}
      </ul>
    ),
  }),
  skills: ({ step, pick }) => ({
    title: "Skills",
    sub: "Five lines, every skill a stop",
    body: (
      <>
        <ul className={s.skills}>
          {SKILLS.map((g, i) => (
            <li key={g.id} data-now={i === step || undefined} data-line={i}>
              <button type="button" aria-pressed={i === step} onClick={() => pick(i)}>
                {g.title}
              </button>
              <p>{g.items.join(", ")}</p>
            </li>
          ))}
        </ul>
        <p className={s.lit}>{SKILLS[Math.min(step, SKILLS.length - 1)].items.join(", ")}</p>
      </>
    ),
    more: (
      <>
        {SKILLS.map((g) => (
          <div key={g.id}>
            <h3>{g.title}</h3>
            <p>{g.items.join(", ")}</p>
          </div>
        ))}
        <h3>Where I used them</h3>
        <ul className={s.points}>
          {ROLES.map((r) => (
            <li key={r.id}>
              <b>{r.company}.</b> {r.stack.join(", ")}
            </li>
          ))}
          {PROJECTS.map((p) => (
            <li key={p.id}>
              <b>{p.short}.</b> {p.stack.join(", ")}
            </li>
          ))}
        </ul>
      </>
    ),
  }),
  education: ({ step }) => ({
    title: EDUCATION.school,
    sub: `${EDUCATION.degree}, ${EDUCATION.years}, ${EDUCATION.place}`,
    body: (
      <>
        <div className={s.wide}>
          <p className={s.lead}>The degree and the work, year by year:</p>
          <Years />
        </div>
        <div className={s.narrow}>
          <p className={s.lead}>{2023 + step}, on the side of the degree:</p>
          {step < 3 ? <Years only={String(2023 + step)} /> : <p>The degree runs to 2027.</p>}
        </div>
      </>
    ),
    more: (
      <>
        <p>
          {EDUCATION.degree} at {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}.
        </p>
        <h3>The years</h3>
        <Years />
      </>
    ),
  }),
  contact: ({ copied, copy, time, visitor, setVisitor }) => ({
    title: "Contact",
    sub: PERSON.availability,
    body: (
      <>
        <div className={s.mail}>
          <a href={PERSON.emailHref}>{PERSON.email}</a>
          <button type="button" className={s.solid} onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <ul className={s.reach}>
          <li>
            <a href={PERSON.phoneHref}>
              Phone<span>{PERSON.phone}</span>
            </a>
          </li>
          <li>
            <a href={PERSON.github} target="_blank" rel="noreferrer">
              GitHub<span>{PERSON.githubLabel.replace("github.com", "")}</span>
            </a>
          </li>
          <li>
            <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
              LinkedIn<span>{PERSON.linkedinLabel.replace("linkedin.com/in", "")}</span>
            </a>
          </li>
          <li>
            <a href={PERSON.resume} target="_blank" rel="noreferrer">
              Résumé<span>PDF</span>
            </a>
          </li>
        </ul>
        <p className={s.time}>
          {PERSON.location} <b suppressHydrationWarning>{time}</b> <span>local time</span>
        </p>
        <label className={s.name}>
          <span>Put your name on the board</span>
          <input
            type="text"
            maxLength={18}
            autoComplete="off"
            placeholder="Your name"
            value={visitor}
            onChange={(e) => setVisitor(e.target.value)}
          />
        </label>
      </>
    ),
  }),
};

function roleCard(stop: Stop, t: CardTools): Card {
  const r = role(stop.role!);
  return {
    title: r.company,
    sub: (
      <>
        {r.title}
        <br />
        {r.start} – {r.end}, {r.place} ({r.mode.toLowerCase()})
      </>
    ),
    body: (
      <>
        <p>{r.line}</p>
        <Metrics list={r.metrics} />
        <Flow steps={ROLE_FLOW[r.id]} at={t.step} />
      </>
    ),
    more: (
      <>
        <Metrics list={r.metrics} />
        <h3>What I did</h3>
        <Points list={r.points} />
        <FlowLong steps={ROLE_FLOW[r.id]} />
        <h3>Built with</h3>
        <p>{r.stack.join(", ")}</p>
      </>
    ),
  };
}
function projectCard(stop: Stop, t: CardTools): Card {
  const p = project(stop.project!);
  return {
    title: p.title,
    sub: [p.client, p.role, p.year].filter(Boolean).join(", "),
    body: (
      <>
        <p>{p.tagline}</p>
        <Metrics list={[p.metric]} />
        <Flow steps={PROJECT_FLOW[p.id]} at={t.step} />
      </>
    ),
    more: (
      <>
        <p>{p.summary}</p>
        <Metrics list={[p.metric]} />
        <h3>What I did</h3>
        <Points list={p.points} />
        <FlowLong steps={PROJECT_FLOW[p.id]} />
        <h3>Built with</h3>
        <p>{p.stack.join(", ")}</p>
      </>
    ),
  };
}
export function cardOf(stop: Stop, tools: CardTools): Card {
  const card = stop.role
    ? roleCard(stop, tools)
    : stop.project
      ? projectCard(stop, tools)
      : cards[stop.id](tools);
  const chapterTitle = chapter(stop.chapter).title;
  return {
    ...card,
    place: stop.place
      ? `${chapterTitle}, ${stop.place} of ${stop.of}`
      : stop.id === "education"
        ? "Education"
        : undefined,
  };
}
