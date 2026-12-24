"use client";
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
  project,
  role,
  type Metric,
  type ProjectId,
  type Role,
} from "../_shared/content";
import { PROJECT_FLOW, ROLE_FLOW, TIMELINE, chapter, type Step } from "../_shared/story";
import { copyText } from "../_shared/kit";
import { indexOf, type StopInfo } from "./copy";
import s from "./headcount.module.css";

export type CardTools = {
  go: (i: number) => void;
  act: (choice?: number) => void;
  openSheet: () => void;
};
type Props = { stop: StopInfo } & CardTools;

const Actions = ({ stop, act, openSheet, more = "Read more" }: Props & { more?: string }) => (
  <div className={s.actions}>
    {stop.act && (
      <button type="button" className={s.primary} data-act="" onClick={() => act()}>
        {stop.act}
      </button>
    )}
    <button type="button" className={s.quiet} data-more="" aria-haspopup="dialog" onClick={openSheet}>
      {more}
    </button>
  </div>
);
const Numbers = ({ list }: { list: Metric[] }) => (
  <dl className={s.numbers} data-count={list.length}>
    {list.map((m) => (
      <div key={m.label}>
        <dt>{m.label}</dt>
        <dd>{m.value}</dd>
      </div>
    ))}
  </dl>
);
const Flow = ({ steps }: { steps: Step[] }) => (
  <ol className={s.flow} aria-label="How it works">
    {steps.map((x) => (
      <li key={x.name}>{x.name}</li>
    ))}
  </ol>
);

function Intro({ go, act }: Props) {
  return (
    <>
      <h1>{PERSON.name}</h1>
      <div className={s.lede}>
        <div>
          <p className={s.headline}>{PERSON.headline}</p>
          <p className={s.available}>{PERSON.availability}</p>
        </div>
        <div className={s.actions}>
          <button type="button" className={s.primary} onClick={() => go(indexOf("projects"))}>
            Projects
          </button>
          <button
            type="button"
            className={s.primary}
            data-tone="light"
            onClick={() => go(indexOf("contact"))}
          >
            Contact
          </button>
          <a className={s.quiet} href={PERSON.resume} target="_blank" rel="noreferrer">
            Résumé (PDF)
          </a>
          <button type="button" className={s.quiet} data-act="" onClick={() => act()}>
            Start a wave
          </button>
        </div>
      </div>
      <p className={s.cue}>
        <span data-for="mouse">Scroll to walk on. Drag a line and people will stand on it.</span>
        <span data-for="touch">Swipe up to walk on. Tap the crowd to call them.</span>
      </p>
    </>
  );
}
function About({ stop, act, openSheet, go }: Props) {
  const [on, setOn] = useState(-1);
  return (
    <>
      <h2>{stop.title}</h2>
      <p className={s.line}>{PERSON.summary}</p>
      <ul className={s.choices} aria-label="What I do">
        {CAPABILITIES.map((c, i) => (
          <li key={c.id}>
            <button
              type="button"
              aria-pressed={on === i}
              onClick={() => {
                const next = on === i ? -1 : i; // pressing it again brings the giant back
                setOn(next);
                act(next);
              }}
            >
              {c.title}
            </button>
            {on === i && <p>{c.body}</p>}
          </li>
        ))}
      </ul>
      <Actions stop={stop} act={act} openSheet={openSheet} go={go} />
    </>
  );
}
function Chapter({ stop, go, act }: Props) {
  const c = chapter(stop.chapter);
  const lines =
    stop.id === "experience"
      ? ROLES.map((r) => ({ id: r.id, name: r.company, sub: r.title, when: `${r.start} to ${r.end}` }))
      : PROJECTS.map((p) => ({ id: p.id, name: p.short, sub: p.client, when: p.year ?? "" }));
  return (
    <>
      <header>
        <h2>{c.title}</h2>
        <p>{c.intro}</p>
        <button type="button" className={s.quiet} data-act="" onClick={() => act()}>
          {stop.act}
        </button>
      </header>
      <ul>
        {lines.map((l) => (
          <li key={l.id}>
            <button type="button" onClick={() => go(indexOf(l.id))}>
              <b>{l.name}</b>
              <span>{l.sub}</span>
              {l.when && <span>{l.when}</span>}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
function RoleCard(p: Props) {
  const r = role(p.stop.id as Role["id"]);
  return (
    <>
      <p className={s.place}>{p.stop.place}</p>
      <h2>{r.company}</h2>
      <p className={s.sub}>
        <b>{r.title}</b>
        <span>
          {r.start} to {r.end}
        </span>
        <span>
          {r.place}, {r.mode.toLowerCase()}
        </span>
      </p>
      <Numbers list={r.metrics} />
      <p className={s.line}>{r.line}</p>
      <Flow steps={ROLE_FLOW[r.id]} />
      <Actions {...p} />
    </>
  );
}
function ProjectCard(p: Props) {
  const x = project(p.stop.id as ProjectId);
  return (
    <>
      <p className={s.place}>{p.stop.place}</p>
      <h2>{x.title}</h2>
      <p className={s.sub}>
        <b>{x.client}</b>
        {x.year && <span>{x.year}</span>}
        <span>{x.role}</span>
      </p>
      <Numbers list={[x.metric]} />
      <p className={s.line}>{x.tagline}</p>
      <Flow steps={PROJECT_FLOW[x.id]} />
      <Actions {...p} />
    </>
  );
}
function Skills(p: Props) {
  const [on, setOn] = useState(0);
  return (
    <>
      <h2>{p.stop.title}</h2>
      <ul className={s.groups}>
        {SKILLS.map((g, i) => (
          <li key={g.id} data-on={on === i || undefined}>
            <button
              type="button"
              aria-pressed={on === i}
              onClick={() => {
                setOn(i);
                p.act(i);
              }}
            >
              {g.title}
            </button>
            <p>{g.items.join(", ")}</p>
          </li>
        ))}
      </ul>
      <div className={s.onlySmall}>
        <Actions {...p} more="See every skill" />
      </div>
    </>
  );
}
const when = (t: (typeof TIMELINE)[number]) =>
  t.to ? `${t.at} to ${t.to}` : t.id === "akin" ? `${t.at} to Present` : t.at;
const Years = () => (
  <ol className={s.years}>
    {TIMELINE.map((t) => (
      <li key={t.label} data-kind={t.kind}>
        <span>{when(t)}</span>
        <b>{t.label}</b>
      </li>
    ))}
  </ol>
);
function Education(p: Props) {
  return (
    <>
      <h2>{p.stop.title}</h2>
      <p className={s.sub}>
        <b>{EDUCATION.degree}</b>
        <span>{EDUCATION.school}</span>
        <span>{EDUCATION.place}</span>
        <span>{EDUCATION.years}</span>
      </p>
      <h3 className={s.onlyLarge}>The same years, at work</h3>
      <div className={s.onlyLarge}>
        <Years />
      </div>
      <Actions {...p} more="All the years" />
    </>
  );
}
function LocalTime() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", {
      timeZone: PERSON.timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    const tick = () => setT(f.format(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <p className={s.time}>
      <b>{t || "--:--:--"}</b> <span>now in {PERSON.location}</span>
    </p>
  );
}
function Contact(p: Props) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <h2>{p.stop.title}</h2>
      <p className={s.line}>{PERSON.availability}</p>
      <div className={s.mail}>
        <a href={PERSON.emailHref}>{PERSON.email}</a>
        <button
          type="button"
          className={s.quiet}
          onClick={async () => {
            if (!(await copyText(PERSON.email))) return;
            setCopied(true);
            setTimeout(() => setCopied(false), 2400);
          }}
        >
          <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
        </button>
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
      <LocalTime />
      <div className={s.actions}>
        <a className={s.primary} href={PERSON.resume} target="_blank" rel="noreferrer">
          Résumé (PDF)
        </a>
        <button type="button" className={s.quiet} data-act="" onClick={() => p.act()}>
          {p.stop.act}
        </button>
      </div>
    </>
  );
}
const VIEWS = {
  intro: Intro,
  about: About,
  chapter: Chapter,
  role: RoleCard,
  project: ProjectCard,
  skills: Skills,
  education: Education,
  contact: Contact,
};
export function Card(p: Props) {
  const View = VIEWS[p.stop.kind];
  return <View {...p} />;
}

/* ------------------------------------------------ the long version, in a sheet --- */
const Steps = ({ steps }: { steps: Step[] }) => (
  <>
    <h3>Step by step</h3>
    <ol className={s.steps}>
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
      {list.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  </>
);
/** Everything there is to say about a stop, or null when the card already says it all. */
export function details(stop: StopInfo): ReactNode {
  if (stop.kind === "role") {
    const r = role(stop.id as Role["id"]);
    return (
      <>
        <p className={s.place}>{stop.place}</p>
        <h2>{r.company}</h2>
        <p className={s.sub}>
          <b>{r.title}</b>
          <span>
            {r.start} to {r.end}
          </span>
          <span>
            {r.place}, {r.mode.toLowerCase()}
          </span>
        </p>
        <p className={s.line}>{r.line}</p>
        <Numbers list={r.metrics} />
        <Points title="What I did" list={r.points} />
        <Steps steps={ROLE_FLOW[r.id]} />
        <h3>Built with</h3>
        <p>{r.stack.join(", ")}</p>
      </>
    );
  }
  if (stop.kind === "project") {
    const x = project(stop.id as ProjectId);
    return (
      <>
        <p className={s.place}>{stop.place}</p>
        <h2>{x.title}</h2>
        <p className={s.sub}>
          <b>{x.client}</b>
          {x.year && <span>{x.year}</span>}
          <span>{x.role}</span>
        </p>
        <Numbers list={[x.metric]} />
        <p>{x.summary}</p>
        <Points title="What I did" list={x.points} />
        <Steps steps={PROJECT_FLOW[x.id]} />
        <h3>Built with</h3>
        <p>{x.stack.join(", ")}</p>
      </>
    );
  }
  if (stop.kind === "about")
    return (
      <>
        <h2>About</h2>
        {ABOUT.map((x) => (
          <p key={x}>{x}</p>
        ))}
        <h3>What I do</h3>
        <dl className={s.does}>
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
  if (stop.kind === "skills")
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
  if (stop.kind === "education")
    return (
      <>
        <h2>Education</h2>
        <p>
          {EDUCATION.degree}. {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}.
        </p>
        <h3>The same years, at work</h3>
        <Years />
      </>
    );
  return null;
}
