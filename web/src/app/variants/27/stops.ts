/* The journey: one entry for every place the scroll comes to rest, in the order of the menu. */
import { CHAPTERS, type ChapterId } from "../_shared/story";

export type StopId =
  | ChapterId
  | "akin"
  | "tradyon"
  | "delivo"
  | "fieldops"
  | "ehr"
  | "ecommerce"
  | "ticketing"
  | "copytrading";
export type StopInfo = {
  id: StopId;
  chapter: ChapterId;
  /** the words in the menu */ label: string;
  /** "Experience, 2 of 3" */ place: string;
  /** backdrop, the same as in the scene */ back: string;
  /** what the button starts */ action: string;
};

const BACKS: Record<StopId, string> = {
  intro: "#e8553d",
  about: "#bfe3c8",
  experience: "#f4b638",
  akin: "#bfe1ee",
  tradyon: "#f7c6bb",
  delivo: "#fbe3a1",
  projects: "#223185",
  fieldops: "#4fae79",
  ehr: "#2f8f9b",
  ecommerce: "#f58f78",
  ticketing: "#6d92e4",
  copytrading: "#f2ad33",
  skills: "#f7d3da",
  education: "#d3e6a2",
  contact: "#7cc7e6",
};
const ACTIONS: Record<StopId, string> = {
  intro: "Refold the crane",
  about: "Snap the paper",
  experience: "",
  akin: "Book a ticket",
  tradyon: "Ask a question",
  delivo: "Send a shipment",
  projects: "",
  fieldops: "Send an order",
  ehr: "Book an appointment",
  ecommerce: "Open the sale",
  ticketing: "Start all 50",
  copytrading: "Make a trade",
  skills: "Open the next fan",
  education: "Hats off",
  contact: "Throw the plane",
};

export const STOPS: StopInfo[] = CHAPTERS.flatMap((c) => {
  const stop = (id: string, label: string, place: string): StopInfo => ({
    id: id as StopId,
    chapter: c.id,
    label,
    place,
    back: BACKS[id as StopId],
    action: ACTIONS[id as StopId],
  });
  return [
    stop(c.id, c.title, ""),
    ...c.items.map((x, i) => stop(x.id, x.label, `${c.title}, ${i + 1} of ${c.items.length}`)),
  ];
});
export const LAST = STOPS.length - 1;
export const FRACTIONS = STOPS.map((_, i) => i / LAST);
export const indexOf = (id: string) => STOPS.findIndex((s) => s.id === id);
