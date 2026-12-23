/* The fifteen stops: colours, side of the text, and what the button does. */
import { CHAPTERS, type ChapterId } from "../_shared/story";

export type Stop = {
  id: string;
  chapter: ChapterId;
  name: string;
  /** wall, line, spark that runs through the line, words */ ground: string;
  line: string;
  spark: string;
  ink: string;
  text: "left" | "right" | "below";
  action: string;
};
const look = {
  intro: ["#f8b2c0", "#e01030", "#ffb39e", "#520a1a", "below", "Write a word"],
  about: ["#fbe3b8", "#1b50e0", "#ff7a4d", "#12205c", "left", "Untangle the knot"],
  experience: ["#0a5a5f", "#ffc21a", "#ffffff", "#fff4d8", "below", "Pluck the word"],
  akin: ["#93d6f7", "#1450d6", "#ffe15a", "#0a1c5e", "left", "Book an event"],
  tradyon: ["#b4ead0", "#f2402c", "#ffe15a", "#093a30", "right", "Ask a question"],
  delivo: ["#1c58d4", "#ffa21f", "#ffffff", "#ffffff", "left", "Send a shipment"],
  projects: ["#ff7d22", "#fff0d2", "#ffd078", "#3a1300", "below", "Bounce the letters"],
  fieldops: ["#ffcb45", "#0b7a48", "#ffffff", "#10301f", "right", "Send a catalog message"],
  ehr: ["#ffd6c6", "#00857f", "#ffd23c", "#083a3c", "left", "Book by API"],
  ecommerce: ["#ff5c8e", "#fff0a8", "#ffffff", "#38000f", "right", "Drop the stock"],
  ticketing: ["#1dbdb2", "#fff6e2", "#e2152f", "#04302e", "left", "Open the sale"],
  copytrading: ["#cdea6c", "#152a6b", "#ff6a1f", "#12210a", "right", "Make a trade"],
  skills: ["#2338c6", "#ffaec0", "#ffffff", "#ffffff", "below", ""],
  education: ["#0f5c3d", "#ffd47e", "#ffffff", "#fff6e0", "left", "Toss the cap"],
  contact: ["#d4152c", "#ffc3cd", "#ffffff", "#ffffff", "right", "Fold it and send"],
} as const;

export const STOPS: Stop[] = CHAPTERS.flatMap((c) =>
  [{ id: c.id as string, label: c.title }, ...c.items].map(({ id, label }): Stop => {
    const [ground, line, spark, ink, text, action] = look[id as keyof typeof look];
    return { id, chapter: c.id, name: label, ground, line, spark, ink, text, action };
  }),
);
export const LAST = STOPS.length - 1;
export const SNAPS = STOPS.map((_, i) => i / LAST);
export const indexOf = (id: string) => STOPS.findIndex((s) => s.id === id);
