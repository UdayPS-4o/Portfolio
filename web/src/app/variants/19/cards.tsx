/* What is written on each card. All words about Uday come from _shared/content.ts and _shared/story.ts. */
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
import { stopOf } from "./journey";
import s from "./impossible.module.css";

/** head: always on the card. main and more: behind "Read more"; About and Education show main where there is room. */
export type Card = {
  head: ReactNode;
  main?: ReactNode;
  more?: ReactNode;
  /** the button that runs the scene, and the line under it while nothing runs */
  act: string;
  hint: string;
  /** the sentences shown while the scene runs, one for each of its steps */
  steps: Step[];
};
type Go = (i: number) => void;

const Nums = ({ m }: { m: Metric[] }) => (
  <dl className={s.nums}>
    {m.map((x) => (
      <div key={x.label}>
        <dt>
          {x.label.split(": ")[0]}
          {x.label.includes(": ") && <span>: {x.label.split(": ")[1]}</span>}
        </dt>
        <dd>{x.value}</dd>
      </div>
    ))}
  </dl>
);
const List = ({ p }: { p: readonly string[] }) => (
  <ul className={s.points}>
    {p.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);
const Flow = ({ p }: { p: Step[] }) => (
  <>
    <h3>How it works</h3>
    <ol className={s.flow}>
      {p.map((x) => (
        <li key={x.name}>
          <b>{x.name}</b> {x.does}
        </li>
      ))}
    </ol>
  </>
);
const Stack = ({ p }: { p: string[] }) => (
  <>
    <h3>Built with</h3>
    <p className={s.stack}>{p.join(", ")}</p>
  </>
);

const roleCard = (id: (typeof ROLES)[number]["id"], act: string, hint: string): Card => {
  const r = ROLES.find((x) => x.id === id)!,
    n = ROLES.indexOf(r) + 1;
  return {
    act,
    hint,
    steps: ROLE_FLOW[id],
    head: (
      <>
        <p className={`${s.place} ${s.beside}`}>
          Experience, {n} of {ROLES.length}
        </p>
        <h2>{r.company}</h2>
        <p className={s.sub}>
          <b>{r.title}</b>,{" "}
          <span className={s.dates}>
            {r.start} to {r.end}
          </span>
          <br />
          {r.place} ({r.mode.toLowerCase()})
        </p>
        <Nums m={r.metrics} />
        <p className={s.tag}>{r.line}</p>
      </>
    ),
    main: <List p={r.points} />,
    more: (
      <>
        <Flow p={ROLE_FLOW[id]} />
        <Stack p={r.stack} />
      </>
    ),
  };
};
const projectCard = (id: (typeof PROJECTS)[number]["id"], act: string, hint: string): Card => {
  const p = PROJECTS.find((x) => x.id === id)!,
    n = PROJECTS.indexOf(p) + 1;
  return {
    act,
    hint,
    steps: PROJECT_FLOW[id],
    head: (
      <>
        <p className={s.place}>
          Projects, {n} of {PROJECTS.length}
        </p>
        <h2>{p.title}</h2>
        <p className={s.sub}>
          <b>{p.client}</b>
          {p.year ? `, ${p.year}` : ""}. {p.role}
        </p>
        <Nums m={[p.metric]} />
        <p className={s.tag}>{p.tagline}</p>
      </>
    ),
    main: <List p={p.points} />,
    more: (
      <>
        <p>{p.summary}</p>
        <Flow p={PROJECT_FLOW[id]} />
        <Stack p={p.stack} />
      </>
    ),
  };
};
const chapterCard = (id: "experience" | "projects", go: Go): Card => ({
  act: "Make the letters jump",
  hint: "",
  steps: [],
  head: (
    <>
      <div>
        <h2>{chapter(id).title}</h2>
        <p>{chapter(id).intro}</p>
      </div>
      <ul className={s.items}>
        {chapter(id).items.map((x) => {
          const r = ROLES.find((q) => q.id === x.id),
            p = PROJECTS.find((q) => q.id === x.id);
          return (
            <li key={x.id}>
              <button type="button" onClick={() => go(stopOf(id, x.id))}>
                <b>{x.label}</b>
                <span>{r ? `${r.start} to ${r.end}` : p?.client}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  ),
});

const Timeline = () => (
  <ol className={s.years}>
    {TIMELINE.map((x) => (
      <li key={x.label}>
        <span>
          {x.at}
          {x.to ? ` to ${x.to}` : x.kind === "work" ? " to now" : ""}
        </span>
        <b>{x.label}</b>
      </li>
    ))}
  </ol>
);

export function createCards(o: {
  go: Go;
  ready: boolean;
  copied: boolean;
  onCopy: () => void;
  onSpin: () => void;
  rounds: number;
  time: string;
}): Card[] {
  return [
    {
      act: "",
      hint: "",
      steps: [],
      head: (
        <>
          <h1>{PERSON.name}</h1>
          <p className={s.lead}>{PERSON.headline}</p>
          <p className={s.tag}>{PERSON.availability}</p>
          <div className={s.start}>
            <button type="button" className={s.act} onClick={() => o.go(stopOf("projects"))}>
              See projects
            </button>
            <button type="button" className={s.plain} onClick={() => o.go(stopOf("contact"))}>
              Contact
            </button>
            <button type="button" className={s.read} disabled={!o.ready} onClick={o.onSpin}>
              Turn the building
            </button>
          </div>
          <p className={s.cue}>Scroll to go on. Drag the building to see how the water does it.</p>
        </>
      ),
    },
    {
      act: "Open the rooms",
      hint: "Each room is one kind of work.",
      steps: CAPABILITIES.map((c) => ({ name: c.title, does: "" })),
      head: (
        <>
          <h2>About</h2>
          <p className={s.lead2}>{PERSON.summary}</p>
        </>
      ),
      main: (
        <dl className={s.does}>
          {CAPABILITIES.map((c) => (
            <div key={c.id}>
              <dt>{c.title}</dt>
              <dd>{c.body}</dd>
            </div>
          ))}
        </dl>
      ),
      more: (
        <>
          {ABOUT.map((a) => (
            <p key={a}>{a}</p>
          ))}
          <Nums m={HEADLINE_METRICS.slice(0, 2)} />
        </>
      ),
    },
    chapterCard("experience", o.go),
    roleCard("akin", "Book an event", "Every booking goes to the next city."),
    roleCard("tradyon", "Ask a question", "Watch what the stair turns into."),
    roleCard("delivo", "Send a shipment", "Or pull the parcel along yourself."),
    chapterCard("projects", o.go),
    projectCard("fieldops", "Send an order", "The old hall never changes."),
    projectCard("ehr", "Copy the pattern", "The gate has no handle, only a pattern."),
    projectCard("ecommerce", "Restock the shelf", "Every stair is used at once."),
    projectCard("ticketing", "Open the sale", "Fifty go in together. Everyone else queues."),
    projectCard("copytrading", "Make a trade", "The copiers trade one block later."),
    {
      act: "Turn the glass",
      hint: "Five walls, five groups. Tap one to turn it.",
      steps: SKILLS.map((g) => ({ name: g.title, does: g.items.join(", ") })),
      head: (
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
        </>
      ),
    },
    {
      act: "Build the years",
      hint: "One step is one year.",
      steps: TIMELINE.map((x) => ({
        name: x.label,
        does: `${x.what}, ${x.at}${x.to ? ` to ${x.to}` : x.kind === "work" ? " to now" : ""}`,
      })),
      head: (
        <>
          <h2>Education</h2>
          <p className={s.lead2}>
            <b>{EDUCATION.degree}</b>
            <br />
            {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
          </p>
        </>
      ),
      main: (
        <>
          <h3>All the years</h3>
          <Timeline />
        </>
      ),
    },
    {
      act: "Climb the endless stair",
      hint: o.rounds >= 0 && o.rounds < 4 ? `Times around: ${o.rounds}` : "Try four times around.",
      steps: [],
      head: (
        <>
          <h2>Contact</h2>
          <p className={s.lead2}>{PERSON.availability}</p>
          <p className={s.mail}>
            <a href={PERSON.emailHref}>{PERSON.email}</a>
            <button type="button" className={s.copy} onClick={o.onCopy}>
              {o.copied ? "Copied" : "Copy email"}
            </button>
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
            <li className={s.time}>
              {PERSON.location}
              <time suppressHydrationWarning>{o.time}</time>
            </li>
          </ul>
          <a className={s.resume} href={PERSON.resume} target="_blank" rel="noreferrer">
            Open the résumé (PDF)
          </a>
        </>
      ),
    },
  ];
}
