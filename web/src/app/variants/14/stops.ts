/* The one list of stops: order, menu, camera side and the words that can be typed to get there. */
import { PROJECTS, ROLES } from "../_shared/content";
import { CHAPTERS, type ChapterId } from "../_shared/story";

export type StopId =
  | "intro"
  | "about"
  | "whatido"
  | "experience"
  | (typeof ROLES)[number]["id"]
  | "projects"
  | (typeof PROJECTS)[number]["id"]
  | "skills"
  | "education"
  | "contact";

export type StopInfo = {
  id: StopId;
  chapter: ChapterId;
  /** what the menu and the phone bar call it */
  label: string;
  /** typing one of these flies here */
  words: string[];
  /** where the card stands on a wide window; the scene takes the other side */
  side: "left" | "right" | "bottom";
};

const plain = (x: string) => x.toUpperCase().replace(/[^A-Z]/g, "");
const title = (id: ChapterId) => CHAPTERS.find((c) => c.id === id)!.title;

export const STOP_LIST: StopInfo[] = [
  { id: "intro", chapter: "intro", label: title("intro"), words: ["INTRO", "HOME"], side: "left" },
  { id: "about", chapter: "about", label: title("about"), words: ["ABOUT"], side: "right" },
  { id: "whatido", chapter: "about", label: "What I do", words: ["WHATIDO"], side: "left" },
  {
    id: "experience",
    chapter: "experience",
    label: title("experience"),
    words: ["EXPERIENCE", "WORK"],
    side: "bottom",
  },
  ...ROLES.map((r): StopInfo => ({
    id: r.id,
    chapter: "experience",
    label: r.company,
    words: [plain(r.company)],
    side: "left",
  })),
  { id: "projects", chapter: "projects", label: title("projects"), words: ["PROJECTS"], side: "bottom" },
  ...PROJECTS.map((p): StopInfo => ({
    id: p.id,
    chapter: "projects",
    label: p.short,
    words: [plain(p.short.split(" ")[0])],
    side: "right",
  })),
  { id: "skills", chapter: "skills", label: title("skills"), words: ["SKILLS"], side: "left" },
  { id: "education", chapter: "education", label: title("education"), words: ["EDUCATION"], side: "right" },
  { id: "contact", chapter: "contact", label: title("contact"), words: ["CONTACT", "EMAIL"], side: "left" },
];
export const LAST = STOP_LIST.length - 1;
/** Resting scroll fractions, one per stop. */
export const STOPS = STOP_LIST.map((_, i) => i / LAST);
export const stopIndex = (id: string) => STOP_LIST.findIndex((s) => s.id === id);

/** "Experience, 2 of 3" for the items of a chapter. */
export const placeOf = (i: number) => {
  const { chapter, id } = STOP_LIST[i];
  const c = CHAPTERS.find((x) => x.id === chapter)!,
    n = c.items.findIndex((x) => x.id === id);
  return n < 0 ? c.title : `${c.title}, ${n + 1} of ${c.items.length}`;
};

/** What has been typed so far, matched against the words above. */
export function matchTyped(buffer: string): { stop: number; done: boolean; word: string } | null {
  for (let from = 0; from < buffer.length; from++) {
    const tail = buffer.slice(from);
    if (tail.length < 2) return null;
    for (let i = 0; i < STOP_LIST.length; i++)
      for (const word of STOP_LIST[i].words)
        if (word.startsWith(tail)) return { stop: i, done: word === tail, word };
  }
  return null;
}
