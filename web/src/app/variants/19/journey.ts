/* The stops of the journey in scroll order, and where each chapter of the menu begins. */
import { CHAPTERS, type ChapterId } from "../_shared/story";

export type Stop = {
  chapter: ChapterId;
  /** a job or a project; empty for the stop that opens a chapter */ item?: string;
  label: string;
};
export const STOPS: Stop[] = CHAPTERS.flatMap((c) => [
  { chapter: c.id, label: c.title },
  ...c.items.map((x) => ({ chapter: c.id, item: x.id, label: x.label })),
]);
export const LAST = STOPS.length - 1;
/** Scroll fractions at which the page rests. */
export const RESTS = STOPS.map((_, i) => i / LAST);
export const stopOf = (chapter: ChapterId, item?: string) =>
  STOPS.findIndex((s) => s.chapter === chapter && s.item === item);
/** One colour for each stop: the side of its card and its place in the menu. */
export const HUES = [
  "#ee9a8a",
  "#8fc9b4",
  "#a63f36",
  "#e58a9a",
  "#ef9a5c",
  "#b77aa8",
  "#0f4a60",
  "#3a9a96",
  "#4a7cc6",
  "#c8452f",
  "#a8456f",
  "#2f8f74",
  "#f0a985",
  "#7ba7d9",
  "#e58a9a",
];
