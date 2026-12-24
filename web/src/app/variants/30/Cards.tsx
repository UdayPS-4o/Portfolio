/* The back of every pack: who, when, what is inside and how it works. All words come from the shared content. */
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
  type Metric,
  type ProjectId,
  type Role,
} from "../_shared/content";
import { PROJECT_FLOW, ROLE_FLOW, TIMELINE, chapter, type Step } from "../_shared/story";
import { STOPS, type Stop } from "./stops";
import s from "./vending.module.css";

/** Colour of each label's top band and of its words. */
const BAND: Record<string, [string, string]> = {
  about: ["#ffd23e", "#1b1a2e"],
  experience: ["#e8301f", "#ffffff"],
  akin: ["#ff5ba6", "#1b1a2e"],
  tradyon: ["#19b981", "#1b1a2e"],
  delivo: ["#ff8a35", "#1b1a2e"],
  projects: ["#2b4bff", "#ffffff"],
  fieldops: ["#1c3d6e", "#ffffff"],
  ehr: ["#6c4dff", "#ffffff"],
  ecommerce: ["#16bfd0", "#1b1a2e"],
  ticketing: ["#ffd23e", "#1b1a2e"],
  copytrading: ["#7b4dff", "#ffffff"],
  skills: ["#c93318", "#ffffff"],
  education: ["#ffd23e", "#1b1a2e"],
  contact: ["#e8301f", "#ffffff"],
};
export type CardProps = {
  stop: Stop;
  index: number;
  on: boolean;
  /** runs the system of a stop; `which` picks a part of it */ act: (i: number, which?: number) => void;
  more: (id: string) => void;
  go: (id: string) => void;
  clock: string;
  copied: boolean;
  copy: () => void;
};

const Flow = ({ steps }: { steps: Step[] }) => (
  <>
    <h3 className={s.small}>How it works</h3>
    <ol className={s.flow}>
      {steps.map((f, i) => (
        <li key={f.name} data-line={i} data-run={i === 0 || undefined}>
          <b>{f.name}</b>
          <span>{f.does}</span>
        </li>
      ))}
    </ol>
  </>
);
const Numbers = ({ list }: { list: Metric[] }) => (
  <dl className={s.numbers}>
    {list.map((m) => (
      <div key={m.label}>
        <dt>{m.label}</dt>
        <dd>{m.value}</dd>
      </div>
    ))}
  </dl>
);
const Contents = ({ stack }: { stack: readonly string[] }) => (
  <p className={s.contents}>
    <b>Contents:</b> {stack.join(", ")}.
  </p>
);
const years = (r: Role) => `${r.start} to ${r.end === "Present" ? "present" : r.end}`;

function body(p: CardProps): ReactNode {
  const { id } = p.stop;
  if (id === "about")
    return (
      <>
        <h2>About</h2>
        <p className={s.lead}>{PERSON.summary}</p>
        <h3 className={s.small}>What I do</h3>
        <ul className={`${s.flow} ${s.wide} ${s.fold}`}>
          {CAPABILITIES.map((c, i) => (
            <li key={c.id} data-line={i} data-run={i === 0 || undefined}>
              <button type="button" onClick={() => p.act(p.index, i)}>
                {c.title}
              </button>
              <span>{c.body}</span>
            </li>
          ))}
        </ul>
      </>
    );
  if (id === "experience" || id === "projects") {
    const c = chapter(id);
    return (
      <>
        <h2>{c.title}</h2>
        <p className={s.lead}>{c.intro}</p>
        <ul className={s.items}>
          {c.items.map((it) => {
            const r = id === "experience" ? role(it.id as Role["id"]) : null,
              q = r ? null : project(it.id as ProjectId);
            return (
              <li key={it.id}>
                <button type="button" onClick={() => p.go(it.id)}>
                  <b>{it.label}</b>
                  <span>
                    {r ? `${r.title}, ${years(r)}` : [q!.client, q!.year].filter(Boolean).join(", ")}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </>
    );
  }
  if (id === "akin" || id === "tradyon" || id === "delivo") {
    const r = role(id);
    return (
      <>
        <h2>{r.company}</h2>
        <p className={s.meta}>
          <b>{r.title}</b>, {years(r)}
          <br />
          {r.place}, {r.mode.toLowerCase()}
        </p>
        <p className={s.line}>{r.line}</p>
        <Numbers list={r.metrics.slice(0, 2)} />
        <Flow steps={ROLE_FLOW[id]} />
      </>
    );
  }
  if (id === "skills")
    return (
      <>
        <h2>Skills</h2>
        <ul className={`${s.flow} ${s.wide} ${s.groups}`}>
          {SKILLS.map((g, i) => (
            <li key={g.id} data-line={i} data-run={i === 0 || undefined}>
              <button type="button" onClick={() => p.act(p.index, i)}>
                {g.title}
              </button>
              <span>{g.items.join(", ")}</span>
            </li>
          ))}
        </ul>
      </>
    );
  if (id === "education")
    return (
      <>
        <h2>Education</h2>
        <p className={s.meta}>
          <b>{EDUCATION.degree}</b>
          <br />
          {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
        </p>
        <h3 className={s.small}>The years so far</h3>
        <ol className={`${s.flow} ${s.years}`}>
          {TIMELINE.filter((t) => t.kind !== "study").map((t) => (
            <li
              key={t.label}
              data-line={Number(t.at.slice(-4)) - 2023}
              data-run={t.at.endsWith("2023") || undefined}
            >
              <b>{t.to ? `${t.at} to ${t.to}` : t.at}</b>
              <span>
                {t.label}, {t.what}
              </span>
            </li>
          ))}
        </ol>
      </>
    );
  if (id === "contact")
    return (
      <>
        <h2>Contact</h2>
        <p className={s.line}>{PERSON.availability}</p>
        <ul className={s.links}>
          <li>
            <b>Email</b>
            <a data-link="email" href={PERSON.emailHref}>
              {PERSON.email}
            </a>
            <button type="button" className={s.copy} onClick={p.copy}>
              {p.copied ? "Copied" : "Copy"}
            </button>
          </li>
          <li>
            <b>Phone</b>
            <a data-link="phone" href={PERSON.phoneHref}>
              {PERSON.phone}
            </a>
          </li>
          <li>
            <b>GitHub</b>
            <a href={PERSON.github} target="_blank" rel="noreferrer">
              {PERSON.githubLabel}
            </a>
          </li>
          <li>
            <b>LinkedIn</b>
            <a href={PERSON.linkedin} target="_blank" rel="noreferrer">
              {PERSON.linkedinLabel}
            </a>
          </li>
          <li>
            <b>Indore</b>
            <span className={s.clock} suppressHydrationWarning>
              {p.clock || "--:--:--"}
            </span>
          </li>
        </ul>
        <a
          data-link="resume"
          className={`${s.key} ${s.primary}`}
          href={PERSON.resume}
          target="_blank"
          rel="noreferrer"
        >
          Open résumé (PDF)
        </a>
      </>
    );
  const q = project(id as ProjectId);
  return (
    <>
      <h2>{q.title}</h2>
      <p className={s.meta}>
        <b>{q.client}</b>
        {q.year ? `, ${q.year}` : ""}. {q.role}
      </p>
      <p className={s.line}>{q.tagline}</p>
      <div className={s.single}>
        <Numbers list={[q.metric]} />
      </div>
      <Flow steps={PROJECT_FLOW[q.id]} />
    </>
  );
}

const hasSheet = (stop: Stop) =>
  !!stop.place || stop.id === "about" || stop.id === "skills" || stop.id === "education";

export function Card(p: CardProps) {
  const { stop, index } = p,
    band = BAND[stop.id];
  return (
    <section
      id={`stop-${stop.id}`}
      className={s.card}
      data-on={p.on || undefined}
      data-kind={stop.place ? "item" : stop.id}
      data-side={stop.chapter === "projects" || stop.id === "contact" ? "left" : "right"}
      aria-label={stop.place ? `${stop.place}: ${stop.label}` : stop.label}
      tabIndex={-1}
      style={{ "--band": band[0], "--on-band": band[1] } as React.CSSProperties}
    >
      <p className={s.place}>{stop.place ?? stop.label}</p>
      <div className={s.inner}>{body(p)}</div>
      <div className={s.actions}>
        <button type="button" className={`${s.key} ${s.act}`} onClick={() => p.act(index)}>
          {stop.action}
        </button>
        {hasSheet(stop) && (
          <button
            type="button"
            className={`${s.key} ${s.read}`}
            data-only={stop.place || stop.id === "about" ? undefined : "phone"}
            onClick={() => p.more(stop.id)}
            aria-haspopup="dialog"
          >
            Read more
          </button>
        )}
      </div>
    </section>
  );
}

/** Everything about one stop, in a sheet that opens over the scene. */
export function Sheet({ stop, open, close }: { stop: Stop; open: boolean; close: () => void }) {
  if (!hasSheet(stop)) return null;
  const { id } = stop,
    band = BAND[id];
  const r = stop.chapter === "experience" ? role(id as Role["id"]) : null,
    q = stop.chapter === "projects" ? project(id as ProjectId) : null;
  const flow = r ? ROLE_FLOW[r.id] : q ? PROJECT_FLOW[q.id] : null;
  const title = r?.company ?? q?.title ?? stop.label;
  return (
    <div
      className={s.veil}
      data-open={open || undefined}
      data-snap-pause={open || undefined}
      inert={!open}
      onClick={(e) => e.target === e.currentTarget && close()}
    >
      <div
        className={s.sheet}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ "--band": band[0], "--on-band": band[1] } as React.CSSProperties}
      >
        <div className={s.sheetTop}>
          <p>{stop.place ?? stop.label}</p>
          <button type="button" className={s.close} onClick={close} data-close={id}>
            Close
          </button>
        </div>
        <div className={s.sheetBody}>
          <p className={s.sheetTitle}>{title}</p>
          {r && (
            <p className={s.meta}>
              <b>{r.title}</b>, {years(r)}. {r.place}, {r.mode.toLowerCase()}
            </p>
          )}
          {q && (
            <>
              <p className={s.meta}>
                <b>{q.client}</b>
                {q.year ? `, ${q.year}` : ""}. {q.role}
              </p>
              <p>{q.summary}</p>
            </>
          )}
          {(r ?? q) && (
            <ul className={s.points}>
              {(r ?? q)!.points.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
          {r && <Numbers list={r.metrics} />}
          {q && <Numbers list={[q.metric]} />}
          {flow && <Flow steps={flow} />}
          {(r ?? q) && <Contents stack={(r ?? q)!.stack} />}
          {id === "about" && (
            <>
              {ABOUT.map((x) => (
                <p key={x.slice(0, 20)}>{x}</p>
              ))}
              <Numbers list={HEADLINE_METRICS} />
              <h3 className={s.small}>What I do</h3>
              <ul className={`${s.flow} ${s.wide}`}>
                {CAPABILITIES.map((c) => (
                  <li key={c.id}>
                    <b>{c.title}</b>
                    <span>{c.body}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          {id === "skills" &&
            SKILLS.map((g) => (
              <div key={g.id}>
                <h3 className={s.small}>{g.title}</h3>
                <ul className={s.packs}>
                  {g.items.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ))}
          {id === "education" && (
            <>
              <p className={s.meta}>
                <b>{EDUCATION.degree}</b>, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}
              </p>
              <ol className={`${s.flow} ${s.years}`}>
                {TIMELINE.map((t) => (
                  <li key={t.label}>
                    <b>{t.to ? `${t.at} to ${t.to}` : t.at}</b>
                    <span>
                      {t.label}, {t.what}
                    </span>
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
export const SHEETS = STOPS.filter(hasSheet);
