import { PROJECTS, ROLES } from "../_shared/content";
import { CHAPTERS, type ChapterId } from "../_shared/story";

/** The places where the page rests, from the whole Earth down to one atom. The scale only ever falls. */
export type Stop = {
  id: string;
  chapter: ChapterId;
  label: string;
  /** What a screen this wide would span here. */ scale: string;
  /** Which edge the text sits on: the scene keeps the rest. */ side: "l" | "r" | "b";
  /** Ground colour of the scene, and the menu bar on top of it. */ ground: string;
  dark: boolean;
};

export const EXPERIENCE_ORDER = ["delivo", "tradyon", "akin"] as const; // oldest first: the zoom goes from sea to desk to phone

const company = (id: string) => ROLES.find((r) => r.id === id)!.company;
const short = (id: string) => PROJECTS.find((p) => p.id === id)!.short;

export const JOURNEY: Stop[] = [
  {
    id: "intro",
    chapter: "intro",
    label: "Intro",
    scale: "12,000 km",
    side: "l",
    ground: "#1d36a0",
    dark: true,
  },
  {
    id: "about",
    chapter: "about",
    label: "About",
    scale: "3,000 km",
    side: "l",
    ground: "#ffe0a6",
    dark: false,
  },
  {
    id: "experience",
    chapter: "experience",
    label: "Experience",
    scale: "100 km",
    side: "b",
    ground: "#27b3bd",
    dark: false,
  },
  {
    id: "delivo",
    chapter: "experience",
    label: company("delivo"),
    scale: "1 km",
    side: "r",
    ground: "#7cc7ee",
    dark: false,
  },
  {
    id: "tradyon",
    chapter: "experience",
    label: company("tradyon"),
    scale: "1 m",
    side: "l",
    ground: "#ffb199",
    dark: false,
  },
  {
    id: "akin",
    chapter: "experience",
    label: company("akin"),
    scale: "15 cm",
    side: "r",
    ground: "#f4523f",
    dark: true,
  },
  {
    id: "projects",
    chapter: "projects",
    label: "Projects",
    scale: "8 cm",
    side: "b",
    ground: "#0f5b48",
    dark: true,
  },
  {
    id: "fieldops",
    chapter: "projects",
    label: short("fieldops"),
    scale: "2 cm",
    side: "l",
    ground: "#f7bd3f",
    dark: false,
  },
  {
    id: "ehr",
    chapter: "projects",
    label: short("ehr"),
    scale: "1.5 cm",
    side: "r",
    ground: "#bfe7ea",
    dark: false,
  },
  {
    id: "ecommerce",
    chapter: "projects",
    label: short("ecommerce"),
    scale: "1 cm",
    side: "l",
    ground: "#ff8f7d",
    dark: false,
  },
  {
    id: "ticketing",
    chapter: "projects",
    label: short("ticketing"),
    scale: "5 mm",
    side: "r",
    ground: "#6d4fd0",
    dark: true,
  },
  {
    id: "copytrading",
    chapter: "projects",
    label: short("copytrading"),
    scale: "2 mm",
    side: "l",
    ground: "#a6d96a",
    dark: false,
  },
  {
    id: "skills",
    chapter: "skills",
    label: "Skills",
    scale: "100 µm",
    side: "l",
    ground: "#ffcf9e",
    dark: false,
  },
  {
    id: "education",
    chapter: "education",
    label: "Education",
    scale: "10 nm",
    side: "r",
    ground: "#d8ccf7",
    dark: false,
  },
  {
    id: "contact",
    chapter: "contact",
    label: "Contact",
    scale: "0.1 nm",
    side: "l",
    ground: "#ffb45e",
    dark: false,
  },
];

export const LAST = JOURNEY.length - 1;
export const STOPS = JOURNEY.map((_, i) => i / LAST);
export const HEIGHT_VH = LAST * 105 + 100;
export const stopOf = (id: string) => JOURNEY.findIndex((s) => s.id === id);

/** The menu: chapters in order, each with the stops inside it. */
export const MENU = CHAPTERS.map((c) => ({
  id: c.id,
  title: c.title,
  stop: stopOf(c.id),
  items: JOURNEY.map((s, i) => ({ ...s, i })).filter((s) => s.chapter === c.id && s.id !== c.id),
}));

/** Scroll fraction to depth. Depth n is stop n; it lingers a little around each one. */
export function depthAt(p: number) {
  const u = Math.min(1, Math.max(0, p)) * LAST,
    i = Math.min(LAST - 1, Math.floor(u)),
    f = u - i;
  return i + f * f * (3 - 2 * f) * 0.7 + f * 0.3;
}
