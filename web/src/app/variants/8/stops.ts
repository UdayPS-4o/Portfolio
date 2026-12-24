import { CHAPTERS, PROJECT_FLOW, ROLE_FLOW, TIMELINE, chapter, type Step } from "../_shared/story";
import { CAPABILITIES, type ProjectId, type Role } from "../_shared/content";

export type StopKind =
  "intro" | "about" | "chapter" | "role" | "project" | "skills" | "education" | "contact";
export type Stop = {
  id: string;
  kind: StopKind;
  /** index into CHAPTERS */ chapter: number;
  /** what the menu and the card call this place */ label: string;
  /** "Experience, 2 of 3" */ place: string;
  /** the button that runs the machine */ action: string;
  /** what the machine does, in the order it does it */ steps: Step[];
};

const ACTION: Record<string, string> = {
  intro: "Drop a marble",
  about: "Open the next box",
  experience: "Knock them over",
  akin: "Book a ticket",
  tradyon: "Ask a question",
  delivo: "Send a shipment",
  projects: "Swing the letters",
  fieldops: "Send an order",
  ehr: "Book an appointment",
  ecommerce: "Restock the shelf",
  ticketing: "Open the sale",
  copytrading: "Make a trade",
  skills: "Drop a marble",
  education: "Roll through the years",
  contact: "Post a letter",
};

/** The years, one line each, for the track at Education. */
export const YEARS = ["2023", "2024", "2025", "2026", "2027"];
const yearSteps: Step[] = YEARS.map((y) => {
  const began = TIMELINE.filter((x) => x.at.endsWith(y) && x.kind !== "study").map((x) => x.label),
    study = y === "2023" ? ["B.Tech begins"] : y === "2027" ? ["B.Tech ends"] : [],
    going = y === "2026" ? ["Akin, and the B.Tech"] : [];
  return { name: y, does: [...study, ...began, ...going].join(", ") + "." };
});

/** Every place the page rests at, in order. Menu, cards, scene and snap points all follow this list. */
export const STOPS: Stop[] = CHAPTERS.flatMap((c, k): Stop[] => {
  const kind: StopKind = c.items.length ? "chapter" : (c.id as StopKind);
  const own: Stop = {
    id: c.id,
    kind,
    chapter: k,
    label: c.title,
    place: c.title,
    action: ACTION[c.id],
    steps:
      c.id === "about"
        ? CAPABILITIES.map((x) => ({ name: x.title, does: x.body }))
        : c.id === "education"
          ? yearSteps
          : [],
  };
  return [
    own,
    ...c.items.map((it, j): Stop => ({
      id: it.id,
      kind: c.id === "experience" ? "role" : "project",
      chapter: k,
      label: it.label,
      place: `${c.title}, ${j + 1} of ${c.items.length}`,
      action: ACTION[it.id],
      steps: c.id === "experience" ? ROLE_FLOW[it.id as Role["id"]] : PROJECT_FLOW[it.id as ProjectId],
    })),
  ];
});
export const LAST = STOPS.length - 1;
export const stopIndex = (id: string) => STOPS.findIndex((x) => x.id === id);
/** Resting places as fractions of the page. */
export const SNAPS = STOPS.map((_, i) => i / LAST);
export { chapter };
