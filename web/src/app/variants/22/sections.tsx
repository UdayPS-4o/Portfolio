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
import { TIMELINE, chapter, type Step } from "../_shared/story";
import { STOPS } from "./stops";
import s from "./robot.module.css";

export type Actions = {
  step: number;
  go(id: string): void;
  tap(id: string): void;
  copy: ReactNode;
  clock: string;
  name: string;
  setName(v: string): void;
  write(): void;
};

const Metrics = ({ list }: { list: readonly Metric[] }) => (
  <ul className={s.metrics}>
    {list.map((m) => (
      <li key={m.label}>
        <b>{m.value}</b> <span>{m.label}</span>
      </li>
    ))}
  </ul>
);
const Points = ({ list }: { list: string[] }) => (
  <ul className={s.points}>
    {list.map((p) => (
      <li key={p}>{p}</li>
    ))}
  </ul>
);
/** The steps of a system; the one the robot is doing right now is marked. */
const Flow = ({ steps, at }: { steps: Step[]; at: number }) => {
  const now = steps[Math.min(steps.length - 1, Math.max(0, at))]; // `at` may still belong to a longer flow
  return (
    <div className={s.flow}>
      <ol>
        {steps.map((x, i) => (
          <li key={x.name} data-on={i === at || undefined} data-done={i < at || undefined}>
            <b>{x.name}</b>
            <span>{x.does}</span>
          </li>
        ))}
      </ol>
      <p>
        <b>{now.name}.</b> {now.does}
      </p>
    </div>
  );
};
const Steps = ({ steps }: { steps: Step[] }) => (
  <ol className={s.steps}>
    {steps.map((x) => (
      <li key={x.name}>
        <b>{x.name}</b> {x.does}
      </li>
    ))}
  </ol>
);
const Stack = ({ list }: { list: string[] }) => <p className={s.stack}>{list.join(", ")}</p>;

const Built = ({ list }: { list: string[] }) => (
  <p className={s.built}>
    <b>Built with</b> {list.join(", ")}
  </p>
);

export type Section = { crumb?: string; body: ReactNode; more?: ReactNode; title: string };

export function sections(a: Actions): Record<string, Section> {
  const out: Record<string, Section> = {};
  out.intro = {
    title: "Intro",
    body: (
      <>
        <h1>{PERSON.name}</h1>
        <p className={s.headline}>{PERSON.headline}</p>
        <p className={s.lead}>{PERSON.summary}</p>
        <p className={s.available}>{PERSON.availability}</p>
        <p className={s.heroLinks}>
          <a href="#projects" onClick={(e) => (e.preventDefault(), a.go("projects"))}>
            See projects
          </a>
          <a href="#contact" onClick={(e) => (e.preventDefault(), a.go("contact"))}>
            Contact
          </a>
        </p>
      </>
    ),
  };
  out.about = {
    title: "About",
    body: (
      <>
        <h2>About</h2>
        <p className={s.lead}>{ABOUT[2]}</p>
        <ul className={s.caps}>
          {CAPABILITIES.map((c, i) => (
            <li key={c.id} data-on={a.step === i || undefined}>
              <button type="button" onClick={() => a.tap(c.id)}>
                {c.title}
              </button>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
      </>
    ),
    more: (
      <>
        {ABOUT.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <h3>What I do</h3>
        <ul className={s.steps}>
          {CAPABILITIES.map((c) => (
            <li key={c.id}>
              <b>{c.title}</b> {c.body}
            </li>
          ))}
        </ul>
        <h3>In numbers</h3>
        <Metrics list={HEADLINE_METRICS} />
      </>
    ),
  };
  for (const id of ["experience", "projects"] as const) {
    const ch = chapter(id);
    out[id] = {
      title: ch.title,
      body: (
        <>
          <div>
            <h2>{ch.title}</h2>
            <p>{ch.intro}</p>
          </div>
          <ul className={s.links}>
            {ch.items.map((it) => {
              const r = ROLES.find((x) => x.id === it.id),
                p = PROJECTS.find((x) => x.id === it.id);
              return (
                <li key={it.id}>
                  <a href={`#${it.id}`} onClick={(e) => (e.preventDefault(), a.go(it.id))}>
                    <b>{it.label}</b>
                    <span>{r ? `${r.start} – ${r.end}` : p?.client}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      ),
    };
  }
  ROLES.forEach((r, i) => {
    out[r.id] = {
      title: r.company,
      crumb: `Experience, ${i + 1} of ${ROLES.length}`,
      body: (
        <>
          <h2>{r.company}</h2>
          <p className={s.meta}>
            <b>{r.title}</b>
            <span>
              {r.start} – {r.end}
            </span>
            <span>
              {r.place} ({r.mode.toLowerCase()})
            </span>
          </p>
          <p className={s.lead}>{r.line}</p>
          <Metrics list={r.metrics} />
          <Flow steps={FLOW(r.id)} at={a.step} />
          <Built list={r.stack} />
        </>
      ),
      more: (
        <>
          <p className={s.meta}>
            <b>{r.title}</b>
            <span>
              {r.start} – {r.end}
            </span>
          </p>
          <Points list={r.points} />
          <h3>How it works</h3>
          <Steps steps={FLOW(r.id)} />
          <h3>Built with</h3>
          <Stack list={r.stack} />
        </>
      ),
    };
  });
  PROJECTS.forEach((p, i) => {
    out[p.id] = {
      title: p.title,
      crumb: `Projects, ${i + 1} of ${PROJECTS.length}`,
      body: (
        <>
          <h2>{p.title}</h2>
          <p className={s.meta}>
            <b>{p.client}</b>
            {p.year && <span>{p.year}</span>}
            <span>{p.role}</span>
          </p>
          <p className={s.lead}>{p.tagline}</p>
          <Metrics list={[p.metric]} />
          <Flow steps={FLOW(p.id)} at={a.step} />
          <Built list={p.stack} />
        </>
      ),
      more: (
        <>
          <p>{p.summary}</p>
          <Points list={p.points} />
          <h3>How it works</h3>
          <Steps steps={FLOW(p.id)} />
          <h3>Built with</h3>
          <Stack list={p.stack} />
        </>
      ),
    };
  });
  const groups = (big: boolean) => (
    <dl className={big ? s.skillsBig : s.skills}>
      {SKILLS.map((g) => (
        <div key={g.id} data-g={g.id}>
          <dt>{g.title}</dt>
          <dd>
            {g.items.map((n) => (
              <button key={n} type="button" onClick={() => a.tap("skill:" + n)}>
                {n}
              </button>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
  out.skills = {
    title: "Skills",
    body: (
      <>
        <h2>Skills</h2>
        <p className={s.lead}>Pick one and the robot fetches it.</p>
        {groups(false)}
      </>
    ),
    more: groups(true),
  };
  const years = (
    <ol className={s.years}>
      {TIMELINE.map((t) => (
        <li key={t.label} data-kind={t.kind}>
          <span>
            {t.at}
            {t.to ? ` – ${t.to}` : t.id === "akin" ? " – now" : ""}
          </span>
          <b>{t.label}</b> <i>{t.what}</i>
        </li>
      ))}
    </ol>
  );
  out.education = {
    title: "Education",
    body: (
      <>
        <h2>Education</h2>
        <p className={s.meta}>
          <b>{EDUCATION.degree}</b>
          <span>{EDUCATION.school}</span>
          <span>{EDUCATION.years}</span>
          <span>{EDUCATION.place}</span>
        </p>
        <h3>The years so far</h3>
        {years}
      </>
    ),
    more: years,
  };
  out.contact = {
    title: "Contact",
    body: (
      <>
        <h2>Contact</h2>
        <p className={s.lead}>{PERSON.availability}</p>
        <p className={s.mail}>
          <a href={PERSON.emailHref}>{PERSON.email}</a>
          {a.copy}
        </p>
        <ul className={s.ways}>
          <li>
            <a href={PERSON.phoneHref}>{PERSON.phone}</a>
          </li>
          <li>
            <a href={PERSON.github}>GitHub</a>
          </li>
          <li>
            <a href={PERSON.linkedin}>LinkedIn</a>
          </li>
          <li>
            <a href={PERSON.resume}>Résumé (PDF)</a>
          </li>
        </ul>
        <p className={s.clock}>
          {PERSON.location}, local time <b suppressHydrationWarning>{a.clock}</b>
        </p>
        <form
          className={s.name}
          onSubmit={(e) => {
            e.preventDefault();
            a.write();
          }}
        >
          <label htmlFor="v22-name">Your name, for the robot to write</label>
          <span>
            <input
              id="v22-name"
              value={a.name}
              maxLength={18}
              autoComplete="given-name"
              onChange={(e) => a.setName(e.target.value)}
            />
            <button type="submit">Write it</button>
          </span>
        </form>
      </>
    ),
  };
  return out;
}

const FLOW = (id: string) => STOPS.find((x) => x.id === id)!.flow;
