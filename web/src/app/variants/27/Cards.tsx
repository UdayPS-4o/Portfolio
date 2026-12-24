import { useEffect, useState, type ReactNode } from "react";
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
import { STOPS, indexOf, type StopId, type StopInfo } from "./stops";
import s from "./fold.module.css";

export type CardProps = {
  stop: StopInfo;
  /** the step of the flow the scene is showing */ step: number;
  picked: string;
  act: (name?: string) => void;
  more: () => void;
  go: (i: number) => void;
};

const ROLE_IDS = ["akin", "tradyon", "delivo"];
const isRole = (id: string): id is Role["id"] => ROLE_IDS.includes(id);
const isProject = (id: string): id is ProjectId => id in PROJECT_FLOW;

/** One panel of the leaflet. The panels fold open one after the other. */
const Panel = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <div className={`${s.panel} ${className}`}>{children}</div>
);
const Numbers = ({ of }: { of: readonly Metric[] }) => (
  <dl className={s.numbers}>
    {of.map((m) => (
      <div key={m.label}>
        <dt>{m.label}</dt>
        <dd>{m.value}</dd>
      </div>
    ))}
  </dl>
);
const Flow = ({ steps, at }: { steps: Step[]; at: number }) => (
  <ol className={s.flow} aria-label="How it works">
    {steps.map((x, i) => (
      <li key={x.name} data-done={i <= at || undefined} data-now={i === at || undefined}>
        {x.name}
      </li>
    ))}
  </ol>
);
function Buttons({
  stop,
  act,
  more,
  label = "Read more",
}: Pick<CardProps, "stop" | "act" | "more"> & { label?: string }) {
  return (
    <div className={s.buttons}>
      <button type="button" className={s.primary} onClick={() => act()}>
        {stop.action}
      </button>
      <button type="button" className={s.second} onClick={more}>
        {label}
      </button>
    </div>
  );
}

/** His time in Indore, right now. */
export function LocalTime() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", {
      timeZone: PERSON.timeZone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const tick = () => setNow(f.format(new Date()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <p className={s.time}>
      <time suppressHydrationWarning>{now || "--:--:--"}</time> in {PERSON.location}
    </p>
  );
}

/* ------------------------------------------------------------------ cards --- */
function Work({ stop, step, act, more }: CardProps) {
  const id = stop.id;
  if (isRole(id)) {
    const r = role(id);
    return (
      <>
        <Panel>
          <p className={s.place}>{stop.place}</p>
          <h2>{r.company}</h2>
          <p className={s.facts}>
            <b>{r.title}</b>
            <br />
            {r.start} – {r.end} · {r.place} ({r.mode.toLowerCase()})
          </p>
        </Panel>
        <Panel>
          <p className={s.line}>{r.line}</p>
          <Numbers of={r.metrics.map((m) => ({ ...m, label: m.label.replace(/^cities: .*/, "cities") }))} />
        </Panel>
        <Panel>
          <Flow steps={ROLE_FLOW[id]} at={step} />
          <Buttons stop={stop} act={act} more={more} />
        </Panel>
      </>
    );
  }
  const p = project(id as ProjectId);
  return (
    <>
      <Panel>
        <p className={s.place}>{stop.place}</p>
        <h2>{p.title}</h2>
        <p className={s.facts}>
          <b>{p.client}</b>
          {p.year ? ` · ${p.year}` : ""} · {p.role}
        </p>
      </Panel>
      <Panel>
        <p className={s.line}>{p.tagline}</p>
        <Numbers of={[p.metric]} />
      </Panel>
      <Panel>
        <Flow steps={PROJECT_FLOW[id as ProjectId]} at={step} />
        <Buttons stop={stop} act={act} more={more} />
      </Panel>
    </>
  );
}
function Chapter({ stop, go }: CardProps) {
  const c = chapter(stop.chapter);
  return (
    <>
      <Panel>
        <h2>{c.title}</h2>
        <p className={s.line}>{c.intro}</p>
      </Panel>
      <Panel>
        <ul className={s.list}>
          {c.items.map((x) => {
            const r = isRole(x.id) ? role(x.id) : null,
              p = isProject(x.id) ? project(x.id) : null;
            return (
              <li key={x.id}>
                <button type="button" onClick={() => go(indexOf(x.id))}>
                  <b>{r?.company ?? p?.title}</b>
                  <span>{r ? `${r.start} – ${r.end}` : p?.client}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>
    </>
  );
}
function About({ stop, picked, act, more }: CardProps) {
  const n = Number(/cap-(\d)/.exec(picked)?.[1] ?? 0);
  return (
    <>
      <Panel>
        <h2>About</h2>
        <p className={s.line}>{PERSON.summary}</p>
      </Panel>
      <Panel>
        <h3>What I do</h3>
        <ul className={s.tabs}>
          {CAPABILITIES.map((c, i) => (
            <li key={c.id}>
              <button type="button" aria-pressed={i === n} data-colour={i} onClick={() => act(`cap-${i}`)}>
                {c.title}
              </button>
            </li>
          ))}
        </ul>
        <div className={s.bodies}>
          {CAPABILITIES.map((c, i) => (
            <p key={c.id} data-on={i === n || undefined}>
              {c.body}
            </p>
          ))}
        </div>
      </Panel>
      <Panel>
        <Buttons stop={stop} act={act} more={more} />
      </Panel>
    </>
  );
}
function Skills({ stop, picked, act, more }: CardProps) {
  const n = Number(/fan-(\d)/.exec(picked)?.[1] ?? 0);
  return (
    <>
      <Panel>
        <h2>Skills</h2>
      </Panel>
      <Panel>
        <ul className={s.skills}>
          {SKILLS.map((g, i) => (
            <li key={g.id}>
              <button type="button" aria-pressed={i === n} onClick={() => act(`fan-${i}`)}>
                {g.title}
              </button>
              <p>{g.items.join(", ")}</p>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel className={s.phoneOnly}>
        <Buttons stop={stop} act={() => act(`fan-${(n + 1) % 5}`)} more={more} label="All skills" />
      </Panel>
    </>
  );
}
function Education({ stop, act, more }: CardProps) {
  return (
    <>
      <Panel>
        <h2>Education</h2>
        <p className={s.facts}>
          <b>{EDUCATION.degree}</b>
          <br />
          {EDUCATION.school}, {EDUCATION.place}
          <br />
          {EDUCATION.years}
        </p>
      </Panel>
      <Panel>
        <p className={s.line}>The strip puts the degree next to the jobs and projects of the same years.</p>
        <Buttons stop={stop} act={act} more={more} label="All years" />
      </Panel>
    </>
  );
}
function Contact({ stop, act, copy, copied }: CardProps & { copy: () => void; copied: boolean }) {
  return (
    <>
      <Panel>
        <h2>Contact</h2>
        <p className={s.line}>{PERSON.availability}</p>
        <LocalTime />
      </Panel>
      <Panel>
        <p className={s.mail}>
          <a href={PERSON.emailHref}>{PERSON.email}</a>
          <button type="button" onClick={copy}>
            {copied ? "Copied" : "Copy"}
          </button>
        </p>
        <ul className={s.links}>
          <li>
            <a href={PERSON.phoneHref}>{PERSON.phone}</a>
          </li>
          <li>
            <a href={PERSON.github}>GitHub</a>
          </li>
          <li>
            <a href={PERSON.linkedin}>LinkedIn</a>
          </li>
        </ul>
      </Panel>
      <Panel>
        <div className={s.buttons}>
          <a className={s.primary} href={PERSON.resume} target="_blank" rel="noreferrer">
            Résumé (PDF)
          </a>
          <button type="button" className={s.second} onClick={() => act()}>
            {stop.action}
          </button>
        </div>
      </Panel>
    </>
  );
}
function Intro({ stop, act, go }: CardProps) {
  return (
    <div className={s.hello}>
      <h1>
        <span>Uday Pratap</span> <span>Singh Parihar</span>
      </h1>
      <p className={s.headline}>{PERSON.headline}</p>
      <p className={s.open}>{PERSON.availability}</p>
      <div className={s.buttons}>
        <button type="button" className={s.primary} onClick={() => go(indexOf("projects"))}>
          Projects
        </button>
        <button type="button" className={s.primary} onClick={() => go(indexOf("contact"))}>
          Contact
        </button>
        <button type="button" className={s.second} onClick={() => act()}>
          {stop.action}
        </button>
      </div>
      <p className={s.hint}>Drag the crane to the left to unfold it. Scroll to fold the next thing.</p>
    </div>
  );
}
export function Card(props: CardProps & { copy: () => void; copied: boolean }) {
  switch (props.stop.id) {
    case "intro":
      return <Intro {...props} />;
    case "about":
      return <About {...props} />;
    case "experience":
    case "projects":
      return <Chapter {...props} />;
    case "skills":
      return <Skills {...props} />;
    case "education":
      return <Education {...props} />;
    case "contact":
      return <Contact {...props} />;
    default:
      return <Work {...props} />;
  }
}

/* ----------------------------------------------------- the long version --- */
export const hasMore = (id: StopId) => !["intro", "experience", "projects", "contact"].includes(id);
const Steps = ({ steps }: { steps: Step[] }) => (
  <ol className={s.steps}>
    {steps.map((x) => (
      <li key={x.name + x.does}>
        <b>{x.name}</b>
        <span>{x.does}</span>
      </li>
    ))}
  </ol>
);
const List = ({ items }: { items: readonly string[] }) => (
  <ul className={s.points}>
    {items.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);
export function More({ id }: { id: StopId }) {
  const place = STOPS[indexOf(id)].place;
  if (isRole(id)) {
    const r = role(id);
    return (
      <>
        <p className={s.place}>{place}</p>
        <h2>{r.company}</h2>
        <p className={s.facts}>
          <b>{r.title}</b>, {r.start} – {r.end}, {r.place} ({r.mode.toLowerCase()})
        </p>
        <h3>What I did</h3>
        <List items={r.points} />
        <h3>How it works</h3>
        <Steps steps={ROLE_FLOW[id]} />
        <Numbers of={r.metrics} />
        <h3>Built with</h3>
        <p>{r.stack.join(", ")}</p>
      </>
    );
  }
  if (isProject(id)) {
    const p = project(id);
    return (
      <>
        <p className={s.place}>{place}</p>
        <h2>{p.title}</h2>
        <p className={s.facts}>
          <b>{p.client}</b>
          {p.year ? `, ${p.year}` : ""}, {p.role}
        </p>
        <p>{p.summary}</p>
        <h3>What I did</h3>
        <List items={p.points} />
        <h3>How it works</h3>
        <Steps steps={PROJECT_FLOW[id]} />
        <Numbers of={[p.metric]} />
        <h3>Built with</h3>
        <p>{p.stack.join(", ")}</p>
      </>
    );
  }
  if (id === "about")
    return (
      <>
        <h2>About</h2>
        {ABOUT.map((x) => (
          <p key={x}>{x}</p>
        ))}
        <Numbers of={HEADLINE_METRICS} />
        <h3>What I do</h3>
        <Steps steps={CAPABILITIES.map((c) => ({ name: c.title, does: c.body }))} />
      </>
    );
  if (id === "skills")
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
  return (
    <>
      <h2>Education</h2>
      <p className={s.facts}>
        <b>{EDUCATION.degree}</b>, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
      </p>
      <h3>The years</h3>
      <Steps
        steps={TIMELINE.map((x) => ({
          name: `${x.at}${x.to ? ` – ${x.to}` : ""}`,
          does: `${x.label}: ${x.what}`,
        }))}
      />
    </>
  );
}
