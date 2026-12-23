export type ChapterId =
  | "deck"
  | "magician"
  | "chariot"
  | "oracle"
  | "lovers"
  | "emperor"
  | "hermit"
  | "wheel"
  | "tower"
  | "moon"
  | "minor"
  | "spread"
  | "world";

export type Chapter = { id: ChapterId; num: string; card: string; about: string; w: number };

/** One entry per stop, in the order the deck deals them. `w` is scroll length in viewport heights. */
export const CHAPTERS: Chapter[] = [
  { id: "deck", num: "", card: "The deck", about: "Start", w: 1 },
  { id: "magician", num: "I", card: "The Magician", about: "About", w: 1.8 },
  { id: "chariot", num: "VII", card: "The Chariot", about: "Delivo", w: 1.1 },
  { id: "oracle", num: "II", card: "The Oracle", about: "Tradyon", w: 1.1 },
  { id: "lovers", num: "VI", card: "The Lovers", about: "Akin", w: 1.1 },
  { id: "emperor", num: "IV", card: "The Emperor", about: "Field operations", w: 1 },
  { id: "hermit", num: "IX", card: "The Hermit", about: "EHR automation", w: 1 },
  { id: "wheel", num: "X", card: "The Wheel", about: "Checkout engine", w: 1 },
  { id: "tower", num: "XVI", card: "The Tower", about: "Ticketing", w: 1 },
  { id: "moon", num: "XVIII", card: "The Moon", about: "Copy trading", w: 1 },
  { id: "minor", num: "", card: "Minor arcana", about: "Skills", w: 1.3 },
  { id: "spread", num: "", card: "The spread", about: "Every card", w: 1 },
  { id: "world", num: "XXI", card: "The World", about: "Contact", w: 1 },
];

export const STARTS: number[] = CHAPTERS.map((_, i) => CHAPTERS.slice(0, i).reduce((s, c) => s + c.w, 0));
export const TOTAL = CHAPTERS.reduce((s, c) => s + c.w, 0);
/** Index of the first and last chapter dealt as a single reading card. */
export const FIRST = 1,
  LAST = 9,
  MINOR = 10,
  SPREAD = 11,
  WORLD = 12;

/** On wide screens every other reading is dealt to the right, so the table never repeats a composition. */
export const mirrored = (i: number) => i >= 3 && i <= LAST && i % 2 === 1;

/** Scroll fraction at which chapter i rests. */
export const restAt = (i: number) => {
  if (i === 0) return 0;
  if (i === WORLD) return 1;
  return (STARTS[i] + Math.min(0.42, CHAPTERS[i].w * 0.36)) / TOTAL;
};
export const chapterAt = (p: number) => {
  const x = p * TOTAL;
  for (let i = CHAPTERS.length - 1; i > 0; i--) if (x >= STARTS[i] - 0.14) return i;
  return 0;
};
/** Every resting view in order: one per chapter, plus the second page of The Magician. */
export const STOPS: number[] = [...CHAPTERS.map((_, i) => restAt(i)), (STARTS[1] + 1.04) / TOTAL].sort(
  (a, b) => a - b,
);
