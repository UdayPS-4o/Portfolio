/* The fifteen resting places, from the street to the roof. Text, menu and scene all read this list. */
import { PROJECTS, ROLES } from "../_shared/content";
import { PROJECT_FLOW, ROLE_FLOW, type ChapterId, type Step } from "../_shared/story";

export type StopId =
  | "intro"
  | "about"
  | "experience"
  | "delivo"
  | "tradyon"
  | "akin"
  | "projects"
  | "fieldops"
  | "ehr"
  | "ecommerce"
  | "ticketing"
  | "copytrading"
  | "skills"
  | "education"
  | "contact";

export type Stop = {
  id: StopId;
  chapter: ChapterId;
  /** plain words for menus and labels */ name: string;
  /** wall colour of the room, reused on the card */ tint: string;
  /** what the button does */ run: string;
  steps: Step[];
  /** what can be picked up in the room */ hint?: string;
};

const company = (id: string) => ROLES.find((r) => r.id === id)!.company;
const short = (id: string) => PROJECTS.find((p) => p.id === id)!.short;

/** The building grew from the ground up, so Experience runs oldest first. */
export const STOPS: Stop[] = [
  {
    id: "intro",
    chapter: "intro",
    name: "Intro",
    tint: "#1f6b52",
    run: "Close the front",
    hint: "Drag the house to look round the corner.",
    steps: [],
  },
  { id: "about", chapter: "about", name: "About", tint: "#efb634", run: "Next desk", steps: [] },
  {
    id: "experience",
    chapter: "experience",
    name: "Experience",
    tint: "#1f6b52",
    run: "Call the lift",
    steps: [],
  },
  {
    id: "delivo",
    chapter: "experience",
    name: company("delivo"),
    tint: "#5fa8d3",
    run: "Send a shipment",
    hint: "Or drag the parcel to a carrier.",
    steps: ROLE_FLOW.delivo,
  },
  {
    id: "tradyon",
    chapter: "experience",
    name: company("tradyon"),
    tint: "#a5476a",
    run: "Ask a question",
    steps: ROLE_FLOW.tradyon,
  },
  {
    id: "akin",
    chapter: "experience",
    name: company("akin"),
    tint: "#f0715a",
    run: "Book a ticket",
    hint: "Or drag the guest in red to a city.",
    steps: ROLE_FLOW.akin,
  },
  {
    id: "projects",
    chapter: "projects",
    name: "Projects",
    tint: "#e4502e",
    run: "Pull out all five",
    steps: [],
  },
  {
    id: "fieldops",
    chapter: "projects",
    name: short("fieldops"),
    tint: "#4fb58e",
    run: "Send a message",
    steps: PROJECT_FLOW.fieldops,
  },
  {
    id: "ehr",
    chapter: "projects",
    name: short("ehr"),
    tint: "#58b7c4",
    run: "Book by API",
    steps: PROJECT_FLOW.ehr,
  },
  {
    id: "ecommerce",
    chapter: "projects",
    name: short("ecommerce"),
    tint: "#f2b92c",
    run: "Restock the shelf",
    steps: PROJECT_FLOW.ecommerce,
  },
  {
    id: "ticketing",
    chapter: "projects",
    name: short("ticketing"),
    tint: "#3b57a6",
    run: "Open the sale",
    steps: PROJECT_FLOW.ticketing,
  },
  {
    id: "copytrading",
    chapter: "projects",
    name: short("copytrading"),
    tint: "#2f7d5b",
    run: "Make a trade",
    steps: PROJECT_FLOW.copytrading,
  },
  { id: "skills", chapter: "skills", name: "Skills", tint: "#8d86c9", run: "Next skill group", steps: [] },
  {
    id: "education",
    chapter: "education",
    name: "Education",
    tint: "#7c9a4b",
    run: "Draw the years",
    steps: [],
  },
  {
    id: "contact",
    chapter: "contact",
    name: "Contact",
    tint: "#e4502e",
    run: "Throw a paper plane",
    steps: [],
  },
];

export const LAST = STOPS.length - 1;
export const SNAPS = STOPS.map((_, i) => i / LAST);
export const stopIndex = (id: string) => STOPS.findIndex((s) => s.id === id);

/** "Experience, 2 of 3" */
export const placeOf = (i: number): string => {
  const c = STOPS[i].chapter;
  const inside = STOPS.filter((s) => s.chapter === c && s.steps.length > 0);
  const at = inside.indexOf(STOPS[i]);
  return `${c === "experience" ? "Experience" : "Projects"}, ${at + 1} of ${inside.length}`;
};
