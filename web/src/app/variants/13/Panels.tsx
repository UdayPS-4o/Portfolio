import type { ReactNode } from "react";
import { ABOUT, CAPABILITIES, EDUCATION, PROJECTS, ROLES, SKILLS, type Metric } from "../_shared/content";
import s from "./comic.module.css";

export type PanelData = {
  id: string;
  nav: string;
  kicker: string;
  title: string;
  sub?: string;
  numbers?: Metric[];
  lead?: ReactNode;
  more?: ReactNode;
  moreLabel?: string;
  play: string;
  star?: number;
  wide?: boolean;
  balloon?: string;
};
const VILLAIN = {
  fieldops: "The Untouchable Mainframe",
  ehr: "The Locked Clinic",
  ecommerce: "The Flash Crowd",
  ticketing: "The Endless Queue",
  copytrading: "The Second Block",
} as const;
const STAR: Record<number, number> = { 1: 0, 4: 1, 5: 2, 8: 3, 10: 4 };
const Stack = ({ items }: { items: string[] }) => (
  <ul className={s.stack} aria-label="Built with">
    {items.map((x) => (
      <li key={x}>{x}</li>
    ))}
  </ul>
);

export const PANELS: PanelData[] = [
  { id: "cover", nav: "Cover", kicker: "", title: "", play: "Tap the hero" },
  {
    id: "origin",
    nav: "Origin story",
    kicker: "Origin story",
    title: "How things actually work",
    wide: true,
    sub: `${EDUCATION.degree}, ${EDUCATION.school}, ${EDUCATION.place}, ${EDUCATION.years}`,
    play: "Turn the gears",
    balloon: "Throw the balloon",
    moreLabel: "Read the origin story",
    more: (
      <>
        {ABOUT.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <ul className={s.powers}>
          {CAPABILITIES.map((c) => (
            <li key={c.id}>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </li>
          ))}
        </ul>
      </>
    ),
  },
  ...ROLES.map((r, i): PanelData => ({
    id: r.id,
    nav: r.company,
    kicker: `Team-up ${i + 1} of 3`,
    title: r.company,
    sub: `${r.title}. ${r.start} to ${r.end}. ${r.place}, ${r.mode.toLowerCase()}`,
    numbers: r.metrics,
    lead: <p>{r.line}</p>,
    play: "Team up",
    moreLabel: "Read this chapter",
    more: (
      <>
        <ul className={s.points}>
          {r.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
        <Stack items={r.stack} />
      </>
    ),
  })),
  ...PROJECTS.map((p, i): PanelData => ({
    id: p.id,
    nav: p.short,
    kicker: `Villain ${i + 1} of 5: ${VILLAIN[p.id]}`,
    title: p.title,
    sub: [p.client, p.role, p.year].filter(Boolean).join(". "),
    numbers: [p.metric],
    lead: <p>{p.tagline}</p>,
    play: "Punch it",
    moreLabel: "How it was beaten",
    more: (
      <>
        <p>{p.summary}</p>
        <ul className={s.points}>
          {p.points.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <Stack items={p.stack} />
      </>
    ),
  })),
  {
    id: "belt",
    nav: "Gadget belt",
    kicker: "Gadget belt",
    title: "Everything on the belt",
    sub: "Five pouches. Press one and see what pops out.",
    play: "Open a pouch",
    moreLabel: "See every gadget",
  },
  {
    id: "letters",
    nav: "Letters page",
    kicker: "Letters page",
    title: "Write to the hero",
    play: "Open the mailbox",
    balloon: "Throw the balloon",
  },
].map((p, i) => ({ ...p, star: STAR[i] }));
export { SKILLS };
