import type { ReactNode } from "react";
import {
  ABOUT,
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
import { STOPS } from "./manifest";
import s from "./scan.module.css";

type Act = {
  on: number;
  open: boolean;
  setOpen(v: boolean): void;
  picked: string | null;
  pick(id: string | null): void;
  peek(id: string | null): void;
  go(i: number): void;
  copy(): void;
  copied: boolean;
  noGl: boolean;
};

/** Decorative bars, widths taken from the letters of the label. */
export function Bars({ text }: { text: string }) {
  let x = 0;
  const r: ReactNode[] = [];
  for (let i = 0; i < 34; i++) {
    const c = text.charCodeAt(i % text.length) + i * 7,
      w = 1 + (c % 4),
      g = 1 + (c % 3);
    r.push(<rect key={i} x={x} width={w} height="30" y="0" />);
    x += w + g;
  }
  return (
    <svg className={s.bars} viewBox={`0 0 ${x} 30`} preserveAspectRatio="none" aria-hidden="true">
      {r}
    </svg>
  );
}
const Metrics = ({ m }: { m: Metric[] }) => (
  <dl className={s.metrics}>
    {m.map((x) => (
      <div key={x.label}>
        <dt>{x.label}</dt>
        <dd>{x.value}</dd>
      </div>
    ))}
  </dl>
);
const Stack = ({ items }: { items: string[] }) => (
  <ul className={s.stack} aria-label="Stack">
    {items.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

function Inside({ i, a }: { i: number; a: Act }) {
  return (
    <div className={s.inside}>
      <h3>{STOPS[i].container}, containing</h3>
      <ul>
        {STOPS[i].things.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              aria-pressed={a.picked === t.id}
              onClick={() => a.pick(a.picked === t.id ? null : t.id)}
              onPointerEnter={(e) => e.pointerType === "mouse" && a.peek(t.id)}
              onPointerLeave={() => a.peek(null)}
              onFocus={() => a.peek(t.id)}
              onBlur={() => a.peek(null)}
            >
              {t.name}
            </button>
          </li>
        ))}
      </ul>
      {a.noGl && a.picked && STOPS[i].things.some((t) => t.id === a.picked) && (
        <p className={s.note} role="status">
          {STOPS[i].things.find((t) => t.id === a.picked)!.note}
        </p>
      )}
    </div>
  );
}
function Tag({
  i,
  a,
  head,
  children,
  more,
  fold = ["Read the full report", "Close the report"],
}: {
  i: number;
  a: Act;
  head: ReactNode;
  children: ReactNode;
  more?: ReactNode;
  /** small screens only: the button that opens the rest, open and close label */ fold?: [string, string];
}) {
  const on = a.on === i;
  return (
    <section
      id={STOPS[i].id}
      className={s.tag}
      data-on={on}
      data-open={on && a.open}
      aria-label={STOPS[i].nav}
      tabIndex={-1}
      inert={!on}
    >
      <div className={s.strip}>
        <span className={s.hole} aria-hidden="true" />
        <span>{STOPS[i].container}</span>
        <Bars text={STOPS[i].nav + STOPS[i].id} />
      </div>
      <div className={s.body}>
        {head}
        {children}
        <button
          type="button"
          className={s.more}
          aria-expanded={on && a.open}
          onClick={() => a.setOpen(!a.open)}
        >
          {fold[on && a.open ? 1 : 0]}
        </button>
        {more && <div className={s.full}>{more}</div>}
      </div>
    </section>
  );
}
function RoleTag({ i, id, a }: { i: number; id: Role["id"]; a: Act }) {
  const r = role(id);
  return (
    <Tag
      i={i}
      a={a}
      head={
        <header>
          <h2>{r.company}</h2>
          <p className={s.sub}>
            <b>{r.title}</b>, {r.place} ({r.mode.toLowerCase()})
          </p>
          <p className={s.route}>
            <time dateTime={r.startISO}>{r.start}</time>
            <i aria-hidden="true" />
            <span className={s.vh}>to</span>
            <time dateTime={r.endISO ?? undefined}>{r.end}</time>
          </p>
        </header>
      }
      more={
        <>
          <ul className={s.points}>
            {r.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
          <Stack items={r.stack} />
        </>
      }
    >
      <p className={s.line}>{r.line}</p>
      <Metrics m={r.metrics} />
      <Inside i={i} a={a} />
    </Tag>
  );
}
function ProjectTag({ i, id, a }: { i: number; id: ProjectId; a: Act }) {
  const p = project(id);
  return (
    <Tag
      i={i}
      a={a}
      head={
        <header>
          <h2 className={s.long}>{p.title}</h2>
          <p className={s.sub}>
            <b>{p.client}</b>
            {p.year ? `, ${p.year}` : ""}. {p.role}
          </p>
        </header>
      }
      more={
        <>
          <p>{p.summary}</p>
          <ul className={s.points}>
            {p.points.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <Stack items={p.stack} />
        </>
      }
    >
      <p className={s.line}>{p.tagline}</p>
      <Metrics m={[p.metric]} />
      <Inside i={i} a={a} />
    </Tag>
  );
}

export default function Panels(a: Act) {
  return (
    <main>
      <section
        id="start"
        className={s.hero}
        data-on={a.on === 0}
        tabIndex={-1}
        inert={a.on !== 0}
        aria-label="Introduction"
      >
        <h1>
          <span className={s.h1name}>{PERSON.name}</span>
          <span className={s.h1line}>{PERSON.headline}</span>
        </h1>
        <p>{PERSON.summary}</p>
        <p className={s.avail}>{PERSON.availability}</p>
        <div className={s.row}>
          <button type="button" className={s.primary} onClick={() => a.go(1)}>
            Scan the backpack
          </button>
          <a className={s.second} href={PERSON.resume} target="_blank" rel="noreferrer">
            Open resume PDF
          </a>
        </div>
        <p className={s.cue}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 3v16M5 12l7 7 7-7" />
          </svg>
          Scroll to run the belt
        </p>
      </section>

      <Tag
        i={1}
        a={a}
        fold={["Read more about me", "Show less"]}
        head={
          <header>
            <h2>About {PERSON.first}</h2>
            <p className={s.sub}>
              <b>{PERSON.location}</b>
            </p>
          </header>
        }
        more={
          <>
            <p>{ABOUT[1]}</p>
            <p>{ABOUT[2]}</p>
            <p className={s.edu}>
              <b>{EDUCATION.degree}</b>
              <br />
              {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
            </p>
          </>
        }
      >
        <p className={s.line}>{ABOUT[0]}</p>
        <Metrics m={HEADLINE_METRICS.slice(0, 2)} />
        <Inside i={1} a={a} />
      </Tag>
      <RoleTag i={2} id="delivo" a={a} />
      <RoleTag i={3} id="tradyon" a={a} />
      <RoleTag i={4} id="akin" a={a} />
      <ProjectTag i={5} id="fieldops" a={a} />
      <ProjectTag i={6} id="ehr" a={a} />
      <ProjectTag i={7} id="ecommerce" a={a} />
      <ProjectTag i={8} id="ticketing" a={a} />
      <ProjectTag i={9} id="copytrading" a={a} />

      <Tag
        i={10}
        a={a}
        fold={["List every skill", "Fold the list"]}
        head={
          <header>
            <h2>Skills</h2>
            <p className={s.sub}>Loose items go in trays. Pick one to lift it.</p>
          </header>
        }
      >
        <div className={s.trays}>
          {SKILLS.map((g) => (
            <div
              key={g.id}
              className={s.tray}
              data-hot={a.picked === g.id}
              onPointerEnter={(e) => e.pointerType === "mouse" && a.peek(g.id)}
              onPointerLeave={() => a.peek(null)}
            >
              <h3>
                <button
                  type="button"
                  aria-pressed={a.picked === g.id}
                  onClick={() => a.pick(a.picked === g.id ? null : g.id)}
                >
                  {g.title}
                </button>
              </h3>
              <ul>
                {g.items.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Tag>

      <section
        id="contact"
        className={s.pass}
        data-on={a.on === 11}
        tabIndex={-1}
        inert={a.on !== 11}
        aria-label="Contact"
      >
        <div className={s.passMain}>
          <div className={s.passHead}>
            <span>Boarding pass</span>
            <span>Remote</span>
          </div>
          <h2>Collect your belongings</h2>
          <p className={s.passAvail}>{PERSON.availability}</p>
          <dl className={s.fields}>
            <div>
              <dt>Name</dt>
              <dd>{PERSON.name}</dd>
            </div>
            <div className={s.wide}>
              <dt>Email</dt>
              <dd>
                <a href={PERSON.emailHref}>{PERSON.email}</a>
              </dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>
                <a href={PERSON.phoneHref}>{PERSON.phone}</a>
              </dd>
            </div>
            <div>
              <dt>From</dt>
              <dd>{PERSON.location}</dd>
            </div>
          </dl>
          <div className={s.links}>
            <a href={PERSON.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a href={PERSON.resume} target="_blank" rel="noreferrer">
              Resume PDF
            </a>
          </div>
        </div>
        <div className={s.stub} data-torn={a.copied}>
          <Bars text={PERSON.email} />
          <button type="button" className={s.primary} onClick={a.copy}>
            {a.copied ? "Email copied" : "Copy email"}
          </button>
          <span className={s.stamp} data-on={a.copied} aria-hidden="true">
            Cleared
          </span>
        </div>
      </section>
    </main>
  );
}
