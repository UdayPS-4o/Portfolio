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
  type ProjectId,
  type Role,
} from "../_shared/content";
import s from "./machine.module.css";

export const STOPS = [
  "Start",
  "About",
  "Delivo",
  "Tradyon",
  "Akin",
  "Field ops",
  "EHR",
  "Ticketing",
  "Checkout",
  "Copy trading",
  "Skills",
  "Contact",
];
/** The control under each sign works the contraption without a pointer. */
export const PLAY: { do: string; hint: string }[] = [
  { do: "Pull the plunger", hint: "Or scroll to roll the marble." },
  { do: "Drop a spare marble", hint: "Or tap the funnel." },
  { do: "Stamp a parcel", hint: "Tap any parcel to make it jump." },
  { do: "Play the chart", hint: "Or run along the bars yourself." },
  { do: "Try a door", hint: "Tap the doors to open and close them." },
  { do: "Crank the gears", hint: "Drag any gear. Fling it." },
  { do: "Push a pin", hint: "Tap the pins, or the shackle." },
  { do: "Release all 50", hint: "Sweep across the lanes." },
  { do: "Start the stopwatch", hint: "Tap the clock face." },
  { do: "Tip the seesaw", hint: "Tap either one. The other follows a beat later." },
  { do: "Drop a marble", hint: "Tap anywhere on the board. Try twenty." },
  { do: "Ring the bell", hint: "Or grab it and swing." },
];

/** Small windows: the button beside it that opens the rest of the sign. */
export const MORE = [
  "",
  "Read more",
  "What I did",
  "What I did",
  "What I did",
  "How it works",
  "How it works",
  "How it works",
  "How it works",
  "How it works",
  "The full list",
  "",
];

const Metrics = ({ m }: { m: readonly { value: string; label: string }[] }) => (
  <ul className={s.metrics}>
    {m.map((x) => (
      <li key={x.label}>
        <b data-zero={x.value === "0" || undefined}>{x.value}</b>
        <span>{x.label}</span>
      </li>
    ))}
  </ul>
);
const More = ({ label, points, stack }: { label: string; points: string[]; stack: string[] }) => (
  <details className={s.more}>
    <summary>{label}</summary>
    <ul className={s.points}>
      {points.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ul>
    <p className={s.stack}>
      <strong>Built with</strong> {stack.join(", ")}
    </p>
  </details>
);
const RolePanel = ({ id }: { id: Role["id"] }) => {
  const r = role(id);
  return (
    <>
      <h2>{r.company}</h2>
      <p className={s.sub}>{r.title}</p>
      <p className={s.meta}>
        {r.start} to {r.end}. {r.place}, {r.mode.toLowerCase()}.
      </p>
      <p className={s.lead} data-lead="">
        {r.line}
      </p>
      <Metrics m={r.metrics} />
      <More label="What I did there" points={r.points} stack={r.stack} />
    </>
  );
};
const ProjectPanel = ({ id }: { id: ProjectId }) => {
  const p = project(id);
  return (
    <>
      <h2>{p.title}</h2>
      <div className={s.who}>
        <p className={s.sub}>
          {p.client}
          {p.year ? `, ${p.year}` : ""}
        </p>
        <p className={s.meta}>{p.role}</p>
      </div>
      <Metrics m={[p.metric]} />
      <p className={s.lead} data-lead="">
        {p.summary}
      </p>
      <More label="How it works" points={p.points} stack={p.stack} />
    </>
  );
};

export function panels(copy: ReactNode): ReactNode[] {
  return [
    <>
      <h1>{PERSON.name}</h1>
      <p className={s.sub}>{PERSON.headline}</p>
      <p>{PERSON.summary}</p>
    </>,
    <>
      <h2>About</h2>
      <p className={s.lead} data-lead="">
        {ABOUT[0]}
      </p>
      <details className={s.more}>
        <summary>Keep reading</summary>
        <p>{ABOUT[1]}</p>
        <p>{ABOUT[2]}</p>
        <ul className={s.points}>
          {CAPABILITIES.map((c) => (
            <li key={c.id}>
              <strong>{c.title}.</strong> {c.body}
            </li>
          ))}
        </ul>
      </details>
      <Metrics m={HEADLINE_METRICS.slice(0, 2)} />
      <p className={s.meta}>
        {EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}.
      </p>
    </>,
    <RolePanel key="d" id="delivo" />,
    <RolePanel key="t" id="tradyon" />,
    <RolePanel key="a" id="akin" />,
    <ProjectPanel key="f" id="fieldops" />,
    <ProjectPanel key="e" id="ehr" />,
    <ProjectPanel key="ti" id="ticketing" />,
    <ProjectPanel key="ec" id="ecommerce" />,
    <ProjectPanel key="c" id="copytrading" />,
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
    </>,
    <>
      <h2>Contact</h2>
      <p className={s.sub}>{PERSON.availability}</p>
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
        <li>
          <a href={PERSON.resume} target="_blank" rel="noreferrer">
            Resume (PDF)
          </a>
        </li>
      </ul>
      <p className={s.meta}>{PERSON.location}</p>
    </>,
  ];
}
