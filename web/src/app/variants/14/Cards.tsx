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
import s from "./keys.module.css";

export const NAMES = [
  "Start",
  "About",
  "Under the hood",
  ...ROLES.map((r) => r.company),
  ...PROJECTS.map((p) => p.short),
  "Skills",
  "Contact",
];
export const PLAY = [
  "Send a wave",
  "Hit the space bar",
  "Press the switch",
  "Bounce the city",
  "Bounce the chart",
  "Sound the horn",
  ...PROJECTS.map(() => "Press the key"),
  "Play all keys",
  "Plug it in",
];
export const MORE = [
  "",
  "Full story",
  "What I do",
  "Full role",
  "Full role",
  "Full role",
  ...PROJECTS.map(() => "Full project"),
  "All skills",
  "",
];

/** On desktop the cards show everything but the parts in `s.extra`; the button in MORE brings those in too. */
export const EXTRA = NAMES.map((_, i) => i > 0 && i !== 2 && i < NAMES.length - 2);

const Nums = ({ m }: { m: Metric[] }) => (
  <dl className={s.nums} data-one={m.length === 1 || undefined} data-long={m.length > 4 || undefined}>
    {m.map((x) => (
      <div key={x.label}>
        <dt>{x.label}</dt>
        <dd>{x.value}</dd>
      </div>
    ))}
  </dl>
);
const Tags = ({ t }: { t: string[] }) => (
  <ul className={`${s.tags} ${s.extra}`} aria-label="Built with">
    {t.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);
const Pts = ({ p }: { p: string[] }) => (
  <ul className={s.pts}>
    {p.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

type Card = { head: ReactNode; more?: ReactNode };
/** `press` is missing on the page without 3D, where there is no key to press. */
export function cards(copy: ReactNode, press?: (name: string) => void): Card[] {
  return [
    {
      head: (
        <>
          <h1>{PERSON.name}</h1>
          <p className={s.lead}>{PERSON.headline}</p>
          <p>
            {PERSON.location}. {PERSON.availability}
          </p>
        </>
      ),
    },
    {
      head: (
        <>
          <h2>About</h2>
          <p>{PERSON.summary}</p>
        </>
      ),
      more: (
        <>
          <Nums m={HEADLINE_METRICS} />
          <h3>Education</h3>
          <p>
            {EDUCATION.degree}
            <br />
            {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </p>
          {ABOUT.map((p) => (
            <p key={p} className={s.extra}>
              {p}
            </p>
          ))}
        </>
      ),
    },
    {
      head: (
        <>
          <h2>Under the hood</h2>
          <p className={s.brief}>{CAPABILITIES.map((c) => c.title).join(". ")}.</p>
        </>
      ),
      more: (
        <dl className={s.caps}>
          {CAPABILITIES.map((c) => (
            <div key={c.id}>
              <dt>{c.title}</dt>
              <dd>{c.body}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    ...ROLES.map((r): Card => ({
      head: (
        <>
          <p className={s.meta}>
            <time dateTime={r.startISO}>{r.start}</time> to{" "}
            {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : r.end}
            <br />
            {r.place}, {r.mode.toLowerCase()}
          </p>
          <h2>{r.company}</h2>
          <p className={s.lead}>{r.title}</p>
          <Nums m={r.metrics} />
        </>
      ),
      more: (
        <>
          <p className={s.extra}>{r.line}</p>
          <Pts p={r.points} />
          <Tags t={r.stack} />
        </>
      ),
    })),
    ...PROJECTS.map((p): Card => ({
      head: (
        <>
          <p className={s.meta}>
            {p.client}
            {p.year ? `, ${p.year}` : ""}
          </p>
          <h2>{p.title}</h2>
          <p className={s.lead}>{p.role}</p>
          <Nums m={[p.metric]} />
        </>
      ),
      more: (
        <>
          <p>
            <strong>{p.tagline}</strong>
          </p>
          <p className={s.extra}>{p.summary}</p>
          <Pts p={p.points} />
          <Tags t={p.stack} />
        </>
      ),
    })),
    {
      head: (
        <>
          <h2>Skills</h2>
          <p className={s.brief}>{SKILLS.map((g) => g.title).join(", ")}.</p>
        </>
      ),
      more: (
        <div className={s.groups}>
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
      ),
    },
    {
      head: (
        <>
          <h2>{press ? "Press Enter" : "Contact"}</h2>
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
              <a href={PERSON.resume} target="_blank">
                Resume (PDF)
              </a>
            </li>
          </ul>
        </>
      ),
    },
  ];
}
