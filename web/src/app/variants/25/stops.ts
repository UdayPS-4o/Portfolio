import { CHAPTERS, type ChapterId } from "../_shared/story";
import type { ProjectId, Role } from "../_shared/content";

export const LINE: Record<ChapterId, { color: string; ink: string }> = {
  intro: { color: "#d9301a", ink: "#ffffff" },
  about: { color: "#ffc21f", ink: "#14203a" },
  experience: { color: "#1c4fe0", ink: "#ffffff" },
  projects: { color: "#c9176a", ink: "#ffffff" },
  skills: { color: "#5c38d6", ink: "#ffffff" },
  education: { color: "#08794d", ink: "#ffffff" },
  contact: { color: "#d9301a", ink: "#ffffff" },
};
export type Stop = {
  id: string;
  chapter: ChapterId;
  title: string;
  /** 1-based place inside Experience or Projects */ place?: number;
  of?: number;
  opening?: boolean;
  role?: Role["id"];
  project?: ProjectId;
};
/** One stop per section; Experience and Projects open with a stop of their own. */
export const STOPS: Stop[] = CHAPTERS.flatMap((c): Stop[] => [
  { id: c.id, chapter: c.id, title: c.title, opening: c.items.length > 0 },
  ...c.items.map((it, i) => ({
    id: it.id,
    chapter: c.id,
    title: it.label,
    place: i + 1,
    of: c.items.length,
    role: c.id === "experience" ? (it.id as Role["id"]) : undefined,
    project: c.id === "projects" ? (it.id as ProjectId) : undefined,
  })),
]);
export const LAST = STOPS.length - 1;
export const SNAPS = STOPS.map((_, i) => i / LAST);
export const stopOf = (id: string) => STOPS.findIndex((s) => s.id === id);
/** Between these two stops the visitor changes lines: up the escalator, no train. */
export const ESCALATOR = stopOf("projects") - 1;
