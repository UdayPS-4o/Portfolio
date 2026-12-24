/* The fifteen places the page stops at, in order. The menu, the cards and the 3D scene all read this list. */
import { CHAPTERS, PROJECT_FLOW, ROLE_FLOW, type ChapterId, type Step } from "../_shared/story";
import { PROJECTS, ROLES, type ProjectId, type Role } from "../_shared/content";

export type StopId =
  "intro" | "about" | "experience" | Role["id"] | "projects" | ProjectId | "skills" | "education" | "contact";
/** Where the card sits on wide screens. The picture takes the rest. */
export type Side = "left" | "right" | "below";
export type Stop = {
  id: StopId;
  chapter: ChapterId;
  title: string;
  side: Side;
  ground: string;
  act: string;
  steps: Step[];
};

const ground: Record<StopId, string> = {
  intro: "#ffc62b",
  about: "#ffe3a1",
  experience: "#ffc62b",
  akin: "#ffcf4d",
  tradyon: "#ff8c69",
  delivo: "#ff9f4a",
  projects: "#2f6dff",
  fieldops: "#8fceff",
  ehr: "#3459d1",
  ecommerce: "#5aa2ff",
  ticketing: "#b9e0ff",
  copytrading: "#3b7cff",
  skills: "#fff0d2",
  education: "#ffc62b",
  contact: "#ff7a5a",
};
const act: Partial<Record<StopId, string>> = {
  about: "Pull the layers apart",
  akin: "Book an event",
  tradyon: "Ask a question",
  delivo: "Send a shipment",
  fieldops: "Send an order",
  ehr: "Book an appointment",
  ecommerce: "Open the sale",
  ticketing: "Start 50 sessions",
  copytrading: "Make a trade",
  skills: "Press them all",
  education: "Walk up the years",
};
const stop = (id: StopId, chapter: ChapterId, title: string, side: Side, steps: Step[] = []): Stop => ({
  id,
  chapter,
  title,
  side,
  ground: ground[id],
  act: act[id] ?? "",
  steps,
});
const title = (id: ChapterId) => CHAPTERS.find((c) => c.id === id)!.title;

export const STOPS: Stop[] = [
  stop("intro", "intro", title("intro"), "left"),
  stop("about", "about", title("about"), "left"),
  stop("experience", "experience", title("experience"), "below"),
  ...ROLES.map((r) => stop(r.id, "experience", r.company, "left", ROLE_FLOW[r.id])),
  stop("projects", "projects", title("projects"), "below"),
  ...PROJECTS.map((p) => stop(p.id, "projects", p.short, "right", PROJECT_FLOW[p.id])),
  stop("skills", "skills", title("skills"), "left"),
  stop("education", "education", title("education"), "right"),
  stop("contact", "contact", title("contact"), "left"),
];
export const LAST = STOPS.length - 1;
export const SNAPS = STOPS.map((_, i) => Math.round((i / LAST) * 1e5) / 1e5);
export const indexOf = (id: string) => STOPS.findIndex((s) => s.id === id);
