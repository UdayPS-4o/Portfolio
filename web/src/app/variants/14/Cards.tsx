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
} from "../_shared/content";
import { PROJECT_FLOW, ROLE_FLOW, TIMELINE, chapter, type Step } from "../_shared/story";
import { placeOf, stopIndex } from "./stops";
import s from "./keys.module.css";

/** What the main button of each stop does to the scene. */
export const RUN: Record<string, string> = {
  about: "Hit the space bar",
  akin: "Book an event",
  tradyon: "Ask a question",
  delivo: "Send a shipment",
  fieldops: "Send a WhatsApp order",
  ehr: "Book an appointment",
  ecommerce: "Restock the shelf",
  ticketing: "Open the sale",
  copytrading: "Make a trade",
  skills: "Play all keys",
  education: "Toss the cap",
  contact: "Press Enter",
};

const Nums = ({ m }: { m: Metric[] }) => (
  <dl className={s.nums} data-one={m.length === 1 || undefined}>
    {m.map((x) => (
      <div key={x.label}>
        <dt>
          {m.length > 1 && x.label.includes(":") ? (
            <>
              {x.label.split(":")[0]}
              <span className={s.wide}>:{x.label.split(":")[1]}</span>
            </>
          ) : (
            x.label
          )}
        </dt>
        <dd>{x.value}</dd>
      </div>
    ))}
  </dl>
);
const Points = ({ p }: { p: readonly string[] }) => (
  <ul className={s.points}>
    {p.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);
const Tags = ({ t }: { t: readonly string[] }) => (
  <>
    <h3>Built with</h3>
    <ul className={s.tags}>
      {t.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  </>
);
/** The system on the card. The step that the scene is acting out lies pressed down, and its sentence stands below. */
const Flow = ({ steps, now }: { steps: Step[]; now: number }) => {
  const at = now < 0 ? steps.length - 1 : Math.min(now, steps.length - 1);
  return (
    <div className={s.flow}>
      <ol>
        {steps.map((x, i) => (
          <li key={x.name} data-now={i === now || undefined} data-done={now < 0 || i < now || undefined}>
            {x.name}
          </li>
        ))}
      </ol>
      <p>
        <b>{steps[at].name}.</b> {steps[at].does}
      </p>
    </div>
  );
};
const HowItWorks = ({ steps }: { steps: Step[] }) => (
  <>
    <h3>How it works</h3>
    <ol className={s.how}>
      {steps.map((x) => (
        <li key={x.name}>
          <b>{x.name}.</b> {x.does}
        </li>
      ))}
    </ol>
  </>
);
const Place = ({ id }: { id: string }) => <p className={s.place}>{placeOf(stopIndex(id))}</p>;

/** The time where he is, in digits. Empty until the page runs, because the server cannot know it. */
export function IndoreTime() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone: PERSON.timeZone,
      }),
      tick = () => setNow(f.format(new Date()));
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, []);
  return (
    <p className={s.time}>
      <b>{now || "--:--"}</b> in {PERSON.location}
    </p>
  );
}

export type Card = {
  head: ReactNode;
  more?: ReactNode;
  moreLabel?: string;
  /** the card already says it all on a wide window */ moreOnPhone?: boolean;
};
export type CardProps = {
  go: (id: string) => void;
  copy: ReactNode;
  /** the step the scene of this stop is acting out; -1 at rest */ step: (id: string) => number;
  picked: number;
  /** missing on the page without 3D, where there is nothing to press */ press?: (skill: string) => void;
  pick?: (n: number) => void;
};

const opening = (id: "experience" | "projects", go: CardProps["go"]): Card => {
  const c = chapter(id);
  return {
    head: (
      <div className={s.opening}>
        <div>
          <h2>{c.title}</h2>
          <p>{c.intro}</p>
        </div>
        <ul>
          {c.items.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => go(x.id)}>
                {x.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    ),
  };
};

/** One card for every stop, by id. */
export function cards({ go, copy, step, picked, press, pick }: CardProps): Record<string, Card> {
  const out: Record<string, Card> = {
    intro: {
      head: (
        <>
          <h1>{PERSON.name}</h1>
          <p className={s.lead}>{PERSON.headline}</p>
          <p>
            {PERSON.location}. {PERSON.availability}
          </p>
          <div className={s.start}>
            <button type="button" onClick={() => go("projects")}>
              See the projects
            </button>
            <button type="button" className={s.alt} onClick={() => go("contact")}>
              Contact
            </button>
            <a href={PERSON.resume} target="_blank">
              Résumé
            </a>
          </div>
        </>
      ),
    },
    about: {
      head: (
        <>
          <h2>About</h2>
          <p className={s.lead}>{PERSON.summary}</p>
          <p className={s.wide}>{ABOUT[1]}</p>
        </>
      ),
      moreLabel: "Read more",
      more: (
        <>
          <h2>About</h2>
          {ABOUT.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <h3>In numbers</h3>
          <Nums m={HEADLINE_METRICS} />
        </>
      ),
    },
    whatido: {
      head: (
        <>
          <p className={s.place}>About</p>
          <h2>What I do</h2>
          <ul className={s.caps}>
            {CAPABILITIES.map((c, i) => (
              <li key={c.id} data-now={picked === i || undefined}>
                <button type="button" disabled={!pick} onClick={() => pick?.(i)}>
                  {c.title}
                </button>
                <p>{c.body}</p>
              </li>
            ))}
          </ul>
        </>
      ),
    },
    experience: opening("experience", go),
    projects: opening("projects", go),
    skills: {
      head: (
        <>
          <h2>Skills</h2>
          <p className={s.brief}>{SKILLS.map((g) => g.title).join(", ")}.</p>
          <div className={`${s.groups} ${s.wide}`}>
            {SKILLS.map((g, i) => (
              <div key={g.id} data-c={i}>
                <h3>{g.title}</h3>
                <ul>
                  {g.items.map((x) => (
                    <li key={x}>
                      <button type="button" disabled={!press} onClick={() => press?.(x)}>
                        {x}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      ),
      moreLabel: "All skills",
      moreOnPhone: true,
      more: (
        <>
          <h2>Skills</h2>
          {SKILLS.map((g) => (
            <div key={g.id}>
              <h3>{g.title}</h3>
              <ul className={s.tags}>
                {g.items.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ))}
        </>
      ),
    },
    education: {
      head: (
        <>
          <h2>Education</h2>
          <p className={s.lead}>{EDUCATION.degree}</p>
          <p>
            {EDUCATION.school}, {EDUCATION.place}
            <br />
            {EDUCATION.years}
          </p>
          <div className={`${s.wide} ${s.short}`}>
            <Years />
          </div>
        </>
      ),
      moreLabel: "All the years",
      more: (
        <>
          <h2>The years</h2>
          <Years />
        </>
      ),
    },
    contact: {
      head: (
        <>
          <h2>Contact</h2>
          <p>{PERSON.availability}</p>
          <p className={s.mail}>
            <a href={PERSON.emailHref}>{PERSON.email}</a>
            {copy}
          </p>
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
            <li>
              <a className={s.resume} href={PERSON.resume} target="_blank">
                Résumé (PDF)
              </a>
            </li>
          </ul>
          <IndoreTime />
        </>
      ),
    },
  };
  for (const r of ROLES)
    out[r.id] = {
      head: (
        <>
          <Place id={r.id} />
          <h2>{r.company}</h2>
          <p className={s.lead}>{r.title}</p>
          <p className={s.meta}>
            <time dateTime={r.startISO}>{r.start}</time> to{" "}
            {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : r.end}
            <span className={s.wide}>
              {r.place}, {r.mode.toLowerCase()}
            </span>
          </p>
          <p className={s.wide}>{r.line}</p>
          <Nums m={r.metrics} />
          <Flow steps={ROLE_FLOW[r.id]} now={step(r.id)} />
        </>
      ),
      moreLabel: "Read more",
      more: (
        <>
          <Place id={r.id} />
          <h2>{r.company}</h2>
          <p className={s.lead}>{r.line}</p>
          <Points p={r.points} />
          <HowItWorks steps={ROLE_FLOW[r.id]} />
          <Tags t={r.stack} />
        </>
      ),
    };
  for (const p of PROJECTS)
    out[p.id] = {
      head: (
        <>
          <Place id={p.id} />
          <h2>{p.title}</h2>
          <p className={s.meta}>
            {p.client}
            {p.year ? `, ${p.year}` : ""}
            <span>{p.role}</span>
          </p>
          <p className={s.wide}>{p.tagline}</p>
          <Nums m={[p.metric]} />
          <Flow steps={PROJECT_FLOW[p.id]} now={step(p.id)} />
        </>
      ),
      moreLabel: "Read more",
      more: (
        <>
          <Place id={p.id} />
          <h2>{p.title}</h2>
          <p className={s.lead}>{p.tagline}</p>
          <p>{p.summary}</p>
          <Points p={p.points} />
          <HowItWorks steps={PROJECT_FLOW[p.id]} />
          <Tags t={p.stack} />
        </>
      ),
    };
  return out;
}

const Years = () => (
  <ol className={s.years}>
    {TIMELINE.map((x) => (
      <li key={x.label} data-kind={x.kind}>
        <span>
          {x.at}
          {x.to ? ` to ${x.to}` : x.kind === "work" ? " to now" : ""}
        </span>
        <b>{x.label}</b>
        <span className={s.what}>{x.what}</span>
      </li>
    ))}
  </ol>
);
