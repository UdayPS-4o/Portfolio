import { PROJECTS, ROLES, type ProjectId, type Role } from "../_shared/content";
import { CHAPTERS, type ChapterId } from "../_shared/story";

export type StopKind =
  "intro" | "about" | "chapter" | "role" | "project" | "skills" | "education" | "contact";
export type StopInfo = {
  id: string;
  kind: StopKind;
  chapter: ChapterId;
  title: string;
  /** "Experience, 2 of 3" */ place: string;
  /** ground colour and the ink that reads on it */ ground: string;
  ink: string;
  /** what the button does to the scene */ act?: string;
};

const ground = {
  coral: ["#ff6a48", "#17162b"],
  cream: ["#fff3dc", "#17162b"],
  cobalt: ["#2348e6", "#ffffff"],
  butter: ["#ffc736", "#17162b"],
  leaf: ["#17a05a", "#0a1420"],
  pink: ["#ffb7c9", "#17162b"],
};
/** Every job and project has its own ground, so that no two stops look alike: blues for work, bright ones for projects. */
const ROLE_GROUND: Record<Role["id"], string[]> = {
  akin: ["#5a36e0", "#ffffff"],
  tradyon: ["#0a68bd", "#ffffff"],
  delivo: ["#1f2f9c", "#ffffff"],
};
const PROJECT_GROUND: Record<ProjectId, string[]> = {
  fieldops: ["#ff9f45", "#17162b"],
  ehr: ["#8fd0ff", "#17162b"],
  ecommerce: ["#ff9dbb", "#17162b"],
  ticketing: ["#ffe14a", "#17162b"],
  copytrading: ["#bda8ff", "#17162b"],
};
const ROLE_ACT: Record<Role["id"], string> = {
  akin: "Book an event",
  tradyon: "Ask a question",
  delivo: "Send a shipment",
};
const PROJECT_ACT: Record<ProjectId, string> = {
  fieldops: "Send a message",
  ehr: "Book by API",
  ecommerce: "Open the sale",
  ticketing: "Start 50 sessions",
  copytrading: "Make a trade",
};
const make = (
  id: string,
  kind: StopKind,
  chapter: ChapterId,
  title: string,
  place: string,
  g: string[],
  act?: string,
): StopInfo => ({ id, kind, chapter, title, place, ground: g[0], ink: g[1], act });

/** One entry for each resting place, in the order of the page. scene/stops/index.ts builds them in the same order. */
export const STOPS: StopInfo[] = CHAPTERS.flatMap((c): StopInfo[] => {
  switch (c.id) {
    case "intro":
      return [make("intro", "intro", c.id, c.title, c.title, ground.coral, "Start a wave")];
    case "about":
      return [make("about", "about", c.id, c.title, c.title, ground.cream)];
    case "experience":
      return [
        make("experience", "chapter", c.id, c.title, c.title, ground.cobalt, "Scatter the letters"),
        ...ROLES.map((r, i) =>
          make(
            r.id,
            "role",
            c.id,
            r.company,
            `${c.title}, ${i + 1} of ${ROLES.length}`,
            ROLE_GROUND[r.id],
            ROLE_ACT[r.id],
          ),
        ),
      ];
    case "projects":
      return [
        make("projects", "chapter", c.id, c.title, c.title, ground.butter, "Toss the letters"),
        ...PROJECTS.map((p, i) =>
          make(
            p.id,
            "project",
            c.id,
            p.short,
            `${c.title}, ${i + 1} of ${PROJECTS.length}`,
            PROJECT_GROUND[p.id],
            PROJECT_ACT[p.id],
          ),
        ),
      ];
    case "skills":
      return [make("skills", "skills", c.id, c.title, c.title, ground.leaf)];
    case "education":
      return [make("education", "education", c.id, c.title, c.title, ground.pink, "Throw the caps")];
    default:
      return [make("contact", "contact", c.id, c.title, c.title, ground.coral, "Send the letter")];
  }
});
export const SNAPS = STOPS.map((_, i) => i / (STOPS.length - 1));
export const indexOf = (id: string) => STOPS.findIndex((s) => s.id === id);

/** Which part of the window the scene may use, so that it never sits behind a card. `edge` is where the
 * text begins (on a desk, for the first screen: where it ends). */
export function sceneRoom(i: number, w: number, h: number, edge = h * 0.46) {
  const s = STOPS[i],
    lying = w < 1024 && w > h * 1.15;
  if (lying) {
    const x = s.kind === "project" ? 12 : w * 0.5;
    return { x, y: 54, w: w * 0.5 - 12, h: h - 62 };
  }
  if (w < 1024) {
    return { x: 6, y: 56, w: w - 12, h: Math.max(120, edge - 56 - 12) };
  }
  if (s.kind === "intro") return { x: 24, y: edge + 8, w: w - 48, h: h - edge - 22 };
  if (s.kind === "chapter") return { x: 30, y: 104, w: w - 60, h: h - 104 - 226 };
  const card = 452,
    top = 100;
  return s.kind === "project"
    ? { x: 16, y: top, w: w - card - 28, h: h - top - 16 }
    : { x: card + 8, y: top - 10, w: w - card - 28, h: h - top - 50 };
}
