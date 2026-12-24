import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ABOUT,
  CAPABILITIES,
  EDUCATION,
  HEADLINE_METRICS,
  PERSON,
  PROJECTS,
  SKILLS,
  role,
  type Metric,
  type Project,
  type Role,
} from "../../_shared/content";
import { PROJECT_FLOW, ROLE_FLOW, TIMELINE, chapter, type Step } from "../../_shared/story";
import { EXPERIENCE_ORDER, JOURNEY, stopOf } from "../journey";
import s from "../v1.module.css";

export type Act = (stop: number, step?: number | string) => void;
type Common = { step?: number; act: Act; more: (stop: number) => void };

const RUN: Record<string, string> = {
  delivo: "Send a shipment",
  tradyon: "Ask a question",
  akin: "Run the app",
  fieldops: "Send an order",
  ehr: "Book an appointment",
  ecommerce: "Restock the shelf",
  ticketing: "Open the sale",
  copytrading: "Make a trade",
};

/** The text of one stop. The engine measures it and frames the scene in the space that is left. */
export function Card({ i, wide, children }: { i: number; wide?: boolean; children: ReactNode }) {
  const stop = JOURNEY[i];
  return (
    <section
      data-card={i}
      data-side={stop.side}
      className={`${s.card} ${i === 0 ? s.hero : ""} ${wide ? s.strip : ""}`}
      aria-label={stop.label}
    >
      {children}
    </section>
  );
}

const Figures = ({ list }: { list: Metric[] }) => (
  <dl className={s.figures}>
    {list.map((m) => (
      <div key={m.label}>
        <dt>{m.label}</dt>
        <dd>{m.value}</dd>
      </div>
    ))}
  </dl>
);

/** How the system works. The step that the scene is acting out is marked; pressing one plays it. */
function Steps({ steps, now, play }: { steps: Step[]; now: number; play: (k: number) => void }) {
  const k = Math.min(now, steps.length - 1);
  return (
    <div className={s.flow}>
      <ol>
        {steps.map((x, i) => (
          <li key={x.name}>
            <button type="button" aria-current={i === k ? "step" : undefined} onClick={() => play(i)}>
              {x.name}
            </button>
          </li>
        ))}
      </ol>
      <p>
        <b>{steps[k].name}</b> {steps[k].does}
      </p>
    </div>
  );
}

const Actions = ({
  i,
  run,
  act,
  more,
  what,
}: {
  i: number;
  run: string;
  act: Act;
  more?: (i: number) => void;
  what?: string;
}) => (
  <div className={s.actions}>
    <button type="button" className={s.primary} onClick={() => act(i, 0)}>
      {run}
    </button>
    {more ? (
      <button
        type="button"
        className={s.quiet}
        aria-haspopup="dialog"
        aria-label={`Read more: ${what}`}
        onClick={() => more(i)}
      >
        Read more
      </button>
    ) : null}
  </div>
);

const When = ({ r }: { r: Role }) => (
  <>
    <time dateTime={r.startISO}>{r.start}</time> to{" "}
    {r.endISO ? <time dateTime={r.endISO}>{r.end}</time> : r.end.toLowerCase()}
  </>
);

export function RoleCard({ r, step = 0, act, more }: Common & { r: Role }) {
  const i = stopOf(r.id);
  return (
    <Card i={i}>
      <p className={s.place}>
        Experience, {EXPERIENCE_ORDER.indexOf(r.id) + 1} of {EXPERIENCE_ORDER.length}
      </p>
      <h2 tabIndex={-1}>{r.company}</h2>
      <p className={s.meta}>
        <strong>{r.title}</strong>
        <span>
          <When r={r} />
        </span>
        <span>
          {r.place}, {r.mode.toLowerCase()}
        </span>
      </p>
      <p className={s.line}>{r.line}</p>
      <Figures list={r.metrics} />
      <Steps steps={ROLE_FLOW[r.id]} now={step} play={(k) => act(i, k)} />
      <Actions i={i} run={RUN[r.id]} act={act} more={more} what={r.company} />
    </Card>
  );
}

export function ProjectCard({ p, n, step = 0, act, more }: Common & { p: Project; n: number }) {
  const i = stopOf(p.id);
  return (
    <Card i={i}>
      <p className={s.place}>
        Projects, {n + 1} of {PROJECTS.length}
      </p>
      <h2 tabIndex={-1}>{p.title}</h2>
      <p className={s.meta}>
        <strong>{p.client}</strong>
        <span>{p.role}</span>
        {p.year ? <span>{p.year}</span> : null}
      </p>
      <p className={s.line}>{p.tagline}</p>
      <Figures list={[p.metric]} />
      <Steps steps={PROJECT_FLOW[p.id]} now={step} play={(k) => act(i, k)} />
      <Actions i={i} run={RUN[p.id]} act={act} more={more} what={p.title} />
    </Card>
  );
}

export function HeroCard({ goTo }: { goTo: (i: number) => void }) {
  return (
    <Card i={0}>
      <h1>{PERSON.name}</h1>
      <p className={s.lead}>{PERSON.headline}</p>
      <p className={s.summary}>{PERSON.summary}</p>
      <p className={s.open}>{PERSON.availability}</p>
      <div className={s.actions}>
        <button type="button" className={s.primary} onClick={() => goTo(stopOf("projects"))}>
          Projects
        </button>
        <button type="button" className={s.quiet} onClick={() => goTo(stopOf("contact"))}>
          Contact
        </button>
      </div>
      <p className={s.cue}>
        Scroll to fall in, from the whole Earth to one atom. <span>Drag the globe to spin it.</span>
      </p>
    </Card>
  );
}

export function AboutCard({ step = 0, act, more }: Common) {
  const t = TIMELINE[Math.min(step, TIMELINE.length - 1)];
  return (
    <Card i={1}>
      <h2 tabIndex={-1}>About</h2>
      <p className={s.line}>{PERSON.summary}</p>
      <h3>What I do</h3>
      <ul className={s.caps}>
        {CAPABILITIES.map((c) => (
          <li key={c.id}>{c.title}</li>
        ))}
      </ul>
      <Figures list={HEADLINE_METRICS.slice(0, 2)} />
      <p className={s.year}>
        <b>{t.to ? `${t.at} – ${t.to}` : t.at}</b> {t.label}, {t.what}
      </p>
      <Actions i={1} run="Play the years" act={act} more={more} what="about Uday" />
    </Card>
  );
}

export function ChapterCard({ id, goTo }: { id: "experience" | "projects"; goTo: (i: number) => void }) {
  const c = chapter(id),
    list =
      id === "experience"
        ? EXPERIENCE_ORDER.map((r) => ({
            id: r as string,
            label: role(r).company,
            sub: `${role(r).title}, ${role(r).start} – ${role(r).end}`,
          }))
        : PROJECTS.map((p) => ({ id: p.id as string, label: p.short, sub: p.client }));
  return (
    <Card i={stopOf(id)} wide>
      <div>
        <h2 tabIndex={-1}>{c.title}</h2>
        <p>{c.intro}</p>
      </div>
      <ul>
        {list.map((x) => (
          <li key={x.id}>
            <button type="button" onClick={() => goTo(stopOf(x.id))}>
              <b>{x.label}</b>
              <span>{x.sub}</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function SkillsCard({ picked, act }: { picked: string; act: Act }) {
  const i = stopOf("skills");
  return (
    <Card i={i}>
      <h2 tabIndex={-1}>Skills</h2>
      <div className={s.groups} data-any={picked ? "" : undefined}>
        {SKILLS.map((g) => (
          <div key={g.id} data-g={g.id} data-on={picked === g.id ? "" : undefined}>
            <h3>
              <button type="button" aria-pressed={picked === g.id} onClick={() => act(i, g.id)}>
                {g.title}
              </button>
            </h3>
            <p>{g.items.join(", ")}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function EducationCard({ act }: { act: Act }) {
  const i = stopOf("education");
  return (
    <Card i={i}>
      <p className={s.place}>Education</p>
      <h2 tabIndex={-1}>{EDUCATION.school}</h2>
      <p className={s.meta}>
        <strong>{EDUCATION.degree}</strong>
        <span>{EDUCATION.years}</span>
        <span>{EDUCATION.place}</span>
      </p>
      <Actions i={i} run="Throw the cap" act={act} />
    </Card>
  );
}

/** The time where he is, as digits, kept up to date. */
function LocalTime() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", {
        timeZone: PERSON.timeZone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
      tick = () => setNow(f.format(new Date()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <p className={s.clock}>
      {PERSON.location} <time>{now || "--:--:--"}</time>
    </p>
  );
}

export function ContactCard({ copy, copied }: { copy: () => void; copied: boolean }) {
  return (
    <Card i={stopOf("contact")}>
      <h2 tabIndex={-1}>Contact</h2>
      <p className={s.open}>{PERSON.availability}</p>
      <div className={s.mail}>
        <a href={PERSON.emailHref}>{PERSON.email}</a>
        <button type="button" onClick={copy} aria-live="polite">
          {copied ? "Copied" : "Copy email"}
        </button>
      </div>
      <ul className={s.links}>
        <li>
          <a href={PERSON.phoneHref}>
            <b>Phone</b> <span>{PERSON.phone}</span>
          </a>
        </li>
        <li>
          <a href={PERSON.github} target="_blank" rel="noopener">
            <b>GitHub</b> <span>{PERSON.githubLabel}</span>
          </a>
        </li>
        <li>
          <a href={PERSON.linkedin} target="_blank" rel="noopener">
            <b>LinkedIn</b> <span>{PERSON.linkedinLabel}</span>
          </a>
        </li>
      </ul>
      <div className={s.last}>
        <a className={s.primary} href={PERSON.resume} target="_blank" rel="noopener">
          Open résumé
        </a>
        <LocalTime />
      </div>
    </Card>
  );
}

const List = ({ of }: { of: string[] }) => (
  <ul className={s.points}>
    {of.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);
const FlowList = ({ of }: { of: Step[] }) => (
  <ol className={s.how}>
    {of.map((x) => (
      <li key={x.name}>
        <b>{x.name}</b> {x.does}
      </li>
    ))}
  </ol>
);

/** Everything there is to say about a stop. Always in the page, on screen when asked for. */
export function Sheet({ i, open, close }: { i: number; open: boolean; close: () => void }) {
  const box = useRef<HTMLDivElement>(null),
    shut = useRef<HTMLButtonElement>(null),
    stop = JOURNEY[i],
    r = EXPERIENCE_ORDER.find((x) => x === stop.id),
    p = PROJECTS.find((x) => x.id === stop.id);
  useEffect(() => {
    if (!open) return;
    const from = document.activeElement as HTMLElement | null;
    shut.current?.focus({ preventScroll: true });
    if (box.current) box.current.scrollTop = 0;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      const way = { PageDown: 0.85, PageUp: -0.85, ArrowDown: 0.12, ArrowUp: -0.12 }[e.key];
      if (!way || !box.current) return;
      e.preventDefault(); // the page behind the open sheet stays where it is
      box.current.scrollBy({ top: way * box.current.clientHeight });
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      from?.focus?.({ preventScroll: true });
    };
  }, [open, close]);
  return (
    <div
      className={s.sheet}
      data-sheet=""
      data-open={open ? "" : undefined}
      {...(open ? { "data-snap-pause": "" } : {})}
      role="dialog"
      aria-label={stop.label}
      aria-hidden={!open}
    >
      <button ref={shut} type="button" className={s.close} onClick={close}>
        Close
      </button>
      <div ref={box} className={s.sheetBody}>
        {r ? (
          <>
            <h2>{role(r).company}</h2>
            <p className={s.meta}>
              <strong>{role(r).title}</strong>
              <span>
                <When r={role(r)} />
              </span>
              <span>
                {role(r).place}, {role(r).mode.toLowerCase()}
              </span>
            </p>
            <p>{role(r).line}</p>
            <h3>What I did</h3>
            <List of={role(r).points} />
            <h3>How it works</h3>
            <FlowList of={ROLE_FLOW[r]} />
            <h3>Built with</h3>
            <p>{role(r).stack.join(", ")}</p>
          </>
        ) : p ? (
          <>
            <h2>{p.title}</h2>
            <p className={s.meta}>
              <strong>{p.client}</strong>
              <span>{p.role}</span>
              {p.year ? <span>{p.year}</span> : null}
            </p>
            <p>
              <strong>{p.tagline}</strong>
            </p>
            <p>{p.summary}</p>
            <h3>What I built</h3>
            <List of={p.points} />
            <h3>How it works</h3>
            <FlowList of={PROJECT_FLOW[p.id]} />
            <h3>Built with</h3>
            <p>{p.stack.join(", ")}</p>
          </>
        ) : (
          <>
            <h2>About</h2>
            {ABOUT.map((a) => (
              <p key={a}>{a}</p>
            ))}
            <h3>What I do</h3>
            <dl className={s.what}>
              {CAPABILITIES.map((c) => (
                <div key={c.id}>
                  <dt>{c.title}</dt>
                  <dd>{c.body}</dd>
                </div>
              ))}
            </dl>
            <h3>In numbers</h3>
            <Figures list={HEADLINE_METRICS} />
            <h3>The years</h3>
            <ol className={s.how}>
              {TIMELINE.map((t) => (
                <li key={t.label}>
                  <b>{t.to ? `${t.at} – ${t.to}` : t.at}</b> {t.label}, {t.what}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
