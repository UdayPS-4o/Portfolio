import { PROJECTS, ROLES } from "../_shared/content";
import { CHAPTERS, PROJECT_FLOW, ROLE_FLOW, type ChapterId, type Step } from "../_shared/story";

export type Stop = {
  id: string;
  chapter: ChapterId;
  /** what the menu calls it */ label: string;
  /** the button that runs this stop's work */ action: string;
  flow: Step[];
};
const head = (id: ChapterId, action: string): Stop => ({
  id,
  chapter: id,
  label: CHAPTERS.find((c) => c.id === id)!.title,
  action,
  flow: [],
});
const ROLE_ACTION = { akin: "Send a ticket", tradyon: "Ask a question", delivo: "Send a shipment" };
const PROJECT_ACTION = {
  fieldops: "Send an order",
  ehr: "Make the key",
  ecommerce: "Open the sale",
  ticketing: "Start all 50",
  copytrading: "Make a trade",
};

/** Every place the page comes to rest, in the fixed order of the portfolio. */
export const STOPS: Stop[] = [
  head("intro", "Stack a block"),
  head("about", "Stack the blocks"),
  head("experience", "Lift the sign"),
  ...ROLES.map((r) => ({
    id: r.id,
    chapter: "experience" as const,
    label: r.company,
    action: ROLE_ACTION[r.id],
    flow: ROLE_FLOW[r.id],
  })),
  head("projects", "Lift the sign"),
  ...PROJECTS.map((p) => ({
    id: p.id,
    chapter: "projects" as const,
    label: p.short,
    action: PROJECT_ACTION[p.id],
    flow: PROJECT_FLOW[p.id],
  })),
  head("skills", "Fetch a tool"),
  head("education", "Put the cap on"),
  head("contact", "High five"),
];
export const LAST = STOPS.length - 1;
/** Resting scroll fractions, evenly spaced. */
export const SNAPS = STOPS.map((_, i) => i / LAST);
export const indexOf = (id: string) => STOPS.findIndex((x) => x.id === id);
