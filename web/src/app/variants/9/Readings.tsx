import type { ReactNode } from "react";
import { ABOUT, CAPABILITIES, EDUCATION, PERSON, project, role, SKILLS, type ProjectId, type Role } from "../_shared/content";
import { CHAPTERS, mirrored } from "./chapters";
import s from "./arcana.module.css";

const card = (id: string) => CHAPTERS.find((c) => c.id === id)!;
export function Sheet({ id, children, wide, page }: { id: string; children: ReactNode; wide?: boolean; page?: string }) {
  return (
    <section className={`${s.sheet} ${wide ? s.wide : ""} ${mirrored(CHAPTERS.findIndex((c) => c.id === id)) ? s.left : ""}`} data-sheet={page ?? id} aria-label={card(id).about}>
      <svg className={s.corners} aria-hidden="true" viewBox="0 0 20 20"><path d="M10 0 L13 7 L20 10 L13 13 L10 20 L7 13 L0 10 L7 7Z" /></svg>
      <svg className={s.corners} aria-hidden="true" viewBox="0 0 20 20"><path d="M10 0 L13 7 L20 10 L13 13 L10 20 L7 13 L0 10 L7 7Z" /></svg>
      <div className={s.inner}>{children}</div>
    </section>
  );
}
const Title = ({ id }: { id: string }) => { const c = card(id); return <p className={s.arc}><span>{c.num}</span> {c.card}</p>; };

export function RoleSheet({ id, card: c }: { id: Role["id"]; card: string }) {
  const r = role(id);
  return (
    <Sheet id={c}>
      <Title id={c} />
      <h2>{r.company}</h2>
      <p className={s.meta}>{r.title}, {r.place} ({r.mode.toLowerCase()})<br /><time dateTime={r.startISO}>{r.start}</time> – {r.end}</p>
      <dl className={s.nums}>{r.metrics.map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd></div>)}</dl>
      <ul className={s.points}>{r.points.map((p) => <li key={p}>{p}</li>)}</ul>
      <ul className={s.stack} aria-label="Tools used">{r.stack.map((t) => <li key={t}>{t}</li>)}</ul>
    </Sheet>
  );
}
export function ProjectSheet({ id, card: c }: { id: ProjectId; card: string }) {
  const p = project(id);
  return (
    <Sheet id={c}>
      <Title id={c} />
      <h2>{p.title}</h2>
      <p className={s.meta}>{p.client}{p.year ? `, ${p.year}` : ""}<br />{p.role}</p>
      <p className={s.say}>{p.summary}</p>
      <dl className={s.nums}><div><dt>{p.metric.label}</dt><dd>{p.metric.value === "0" ? <>Zero<span className={s.sr}> (0)</span></> : p.metric.value}</dd></div></dl>
      <ul className={s.points}>{p.points.map((t) => <li key={t}>{t}</li>)}</ul>
      <ul className={s.stack} aria-label="Tools used">{p.stack.map((t) => <li key={t}>{t}</li>)}</ul>
    </Sheet>
  );
}
export function AboutSheets() {
  return (
    <>
      <Sheet id="magician">
        <Title id="magician" />
        <h2>How I work</h2>
        {ABOUT.map((t, i) => <p key={t} className={i ? s.body : s.lead}>{t}</p>)}
      </Sheet>
      <Sheet id="magician" page="magician2">
        <p className={s.arc}><span>I</span> Four tools on the table</p>
        <h2>What I do</h2>
        <dl className={s.caps}>{CAPABILITIES.map((c) => <div key={c.id}><dt>{c.title}</dt><dd>{c.body}</dd></div>)}</dl>
        <p className={s.edu}>{EDUCATION.degree}, {EDUCATION.school}, {EDUCATION.place}, {EDUCATION.years}</p>
      </Sheet>
    </>
  );
}
export function SkillSheet({ pick, active }: { pick: (i: number) => void; active: number }) {
  return (
    <Sheet id="minor">
      <p className={s.arc}>Minor arcana</p>
      <h2>Five suits of skill</h2>
      <div className={s.suits}>
        {SKILLS.map((g, i) => (
          <div key={g.id} data-on={i === active || undefined} onPointerEnter={() => pick(i)}>
            <h3><button type="button" onClick={() => pick(i)} onFocus={() => pick(i)} aria-pressed={i === active}>{g.title}</button></h3>
            <ul>{g.items.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        ))}
      </div>
    </Sheet>
  );
}
export function ContactSheet({ copied, copy, drawThree }: { copied: boolean; copy: () => void; drawThree: () => void }) {
  return (
    <Sheet id="world">
      <Title id="world" />
      <h2>Write to me</h2>
      <p className={s.lead}>{PERSON.availability}</p>
      <div className={s.mail}><a href={PERSON.emailHref}>{PERSON.email}</a><button type="button" onClick={copy}>{copied ? "Copied" : "Copy email"}</button></div>
      <ul className={s.links}>
        <li><span>Phone</span><a href={PERSON.phoneHref}>{PERSON.phone}</a></li>
        <li><span>GitHub</span><a href={PERSON.github} target="_blank" rel="noreferrer">{PERSON.githubLabel}</a></li>
        <li><span>LinkedIn</span><a href={PERSON.linkedin} target="_blank" rel="noreferrer">{PERSON.linkedinLabel}</a></li>
        <li><span>Resume</span><a href={PERSON.resume} target="_blank" rel="noreferrer">Open the PDF</a></li>
        <li><span>Based in</span><b>{PERSON.location}</b></li>
      </ul>
      <p className={s.edu}>The deck is not finished with you. <button type="button" onClick={drawThree}>Draw three</button></p>
    </Sheet>
  );
}
