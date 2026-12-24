import { PROJECTS, ROLES } from "../_shared/content";
import { chapter, type ChapterId } from "../_shared/story";

export type Stop = {
  id: string;
  chapter: ChapterId;
  /** what the menu calls it */ label: string;
  /** "Experience, 2 of 3" */ place: string;
  /** ground colour of the whole page */ paper: string;
  /** text colour that reads on that ground */ ink: string;
  /** where the card sits on wide screens; the scene takes the rest */ card: "left" | "right" | "bottom";
};

const DARK = "#14203b",
  LIGHT = "#ffffff";

const ROLE_PAPER = { akin: "#f8cdd8", tradyon: "#c3e6d6", delivo: "#fbd27a" } as const;
/* circuit boards really come in these colours, so every project gets its own */
const BOARD_PAPER = {
  fieldops: "#0f6a52",
  ehr: "#2257b8",
  ecommerce: "#d8412f",
  ticketing: "#5a3aa6",
  copytrading: "#f4b92f",
} as const;

export const STOPS: Stop[] = [
  { id: "intro", chapter: "intro", label: "Intro", place: "", paper: "#dbe8f3", ink: DARK, card: "left" },
  { id: "about", chapter: "about", label: "About", place: "", paper: "#fbe6a6", ink: DARK, card: "right" },
  {
    id: "experience",
    chapter: "experience",
    label: chapter("experience").title,
    place: "",
    paper: "#f25c3b",
    ink: DARK,
    card: "bottom",
  },
  ...ROLES.map((r, i): Stop => ({
    id: r.id,
    chapter: "experience",
    label: r.company,
    place: `Experience, ${i + 1} of ${ROLES.length}`,
    paper: ROLE_PAPER[r.id],
    ink: DARK,
    card: i % 2 ? "right" : "left",
  })),
  {
    id: "projects",
    chapter: "projects",
    label: chapter("projects").title,
    place: "",
    paper: "#0b4a3b",
    ink: LIGHT,
    card: "bottom",
  },
  ...PROJECTS.map((p, i): Stop => ({
    id: p.id,
    chapter: "projects",
    label: p.short,
    place: `Projects, ${i + 1} of ${PROJECTS.length}`,
    paper: BOARD_PAPER[p.id],
    ink: p.id === "copytrading" ? DARK : LIGHT,
    card: i % 2 ? "right" : "left",
  })),
  { id: "skills", chapter: "skills", label: "Skills", place: "", paper: "#f3ecdf", ink: DARK, card: "right" },
  {
    id: "education",
    chapter: "education",
    label: "Education",
    place: "",
    paper: "#cddcf6",
    ink: DARK,
    card: "bottom",
  },
  {
    id: "contact",
    chapter: "contact",
    label: "Contact",
    place: "",
    paper: "#2f55d4",
    ink: LIGHT,
    card: "right",
  },
];

/** Screens of scrolling between two stops. */
export const GAP = 1.1;
export const LAST = STOPS.length - 1;
/** Resting scroll fractions, for the snapping. */
export const FRACTIONS = STOPS.map((_, i) => +(i / LAST).toFixed(5));
export const indexOf = (id: string) => STOPS.findIndex((s) => s.id === id);

/** Object on top, card below: phones and upright tablets. Keep in step with v3.module.css. */
export const STACK = "(max-width: 860px) and (min-height: 521px), (max-aspect-ratio: 1/1)";
/** A phone on its side: every card stands at the side and scrolls. */
export const LOW = "(max-height: 520px) and (min-aspect-ratio: 1001/1000)";
