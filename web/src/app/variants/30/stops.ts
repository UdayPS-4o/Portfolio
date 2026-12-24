/* The resting places of the page, in the order of the portfolio. */
import { chapter, type ChapterId } from "../_shared/story";

export type StopId =
  | "intro"
  | "about"
  | "experience"
  | "akin"
  | "tradyon"
  | "delivo"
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
  /** the word in the menu */ label: string;
  /** what the button of the stop runs in the scene */ action: string;
  /** set for the items inside a chapter: "Experience, 1 of 3" */ place?: string;
};

const ACTIONS: Record<StopId, string> = {
  intro: "Shake the machine",
  about: "Open the next drawer",
  experience: "Shake the shelf",
  akin: "Book a ticket",
  tradyon: "Ask a question",
  delivo: "Send a shipment",
  projects: "Shake the shelf",
  fieldops: "Send a WhatsApp order",
  ehr: "Book an appointment",
  ecommerce: "Drop the stock",
  ticketing: "Open the sale",
  copytrading: "Make a trade",
  skills: "Next flavour",
  education: "Next year",
  contact: "Take the receipt",
};

const only = (id: ChapterId): Stop => ({
  id: id as StopId,
  chapter: id,
  label: chapter(id).title,
  action: ACTIONS[id as StopId],
});
const withItems = (id: "experience" | "projects"): Stop[] => {
  const c = chapter(id);
  return [
    only(id),
    ...c.items.map((it, i) => ({
      id: it.id as StopId,
      chapter: id,
      label: it.label,
      action: ACTIONS[it.id as StopId],
      place: `${c.title}, ${i + 1} of ${c.items.length}`,
    })),
  ];
};

export const STOPS: Stop[] = [
  only("intro"),
  only("about"),
  ...withItems("experience"),
  ...withItems("projects"),
  only("skills"),
  only("education"),
  only("contact"),
];
export const LAST = STOPS.length - 1;
export const SNAPS = STOPS.map((_, i) => i / LAST);
export const stopIndex = (id: string) => STOPS.findIndex((s) => s.id === id);
