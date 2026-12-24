/* The journey: one entry per resting place, in the order a visitor meets them. */
import { PROJECTS, ROLES } from "../_shared/content";
import type { ChapterId } from "../_shared/story";

export type StopKind = "hero" | "chapter" | "card" | "wall";
export type Stop = { id: string; chapter: ChapterId; label: string; kind: StopKind; board: BoardId };
export type BoardId = "white" | "blue" | "green" | "red";

export const JOURNEY: Stop[] = [
  { id: "intro", chapter: "intro", label: "Intro", kind: "hero", board: "white" },
  { id: "about", chapter: "about", label: "About", kind: "card", board: "white" },
  { id: "experience", chapter: "experience", label: "Experience", kind: "chapter", board: "white" },
  ...ROLES.map(
    (r) => ({ id: r.id, chapter: "experience", label: r.company, kind: "card", board: "white" }) as Stop,
  ),
  { id: "projects", chapter: "projects", label: "Projects", kind: "chapter", board: "blue" },
  ...PROJECTS.map(
    (p) => ({ id: p.id, chapter: "projects", label: p.short, kind: "card", board: "blue" }) as Stop,
  ),
  { id: "skills", chapter: "skills", label: "Skills", kind: "wall", board: "green" },
  { id: "education", chapter: "education", label: "Education", kind: "card", board: "green" },
  { id: "contact", chapter: "contact", label: "Contact", kind: "card", board: "red" },
];
export const LAST = JOURNEY.length - 1;
export const STOPS = JOURNEY.map((_, i) => i / LAST);
export const BOARDS: Record<BoardId, { color: string; ink: string; label: string; page: string }> = {
  white: { color: "#f1f5f9", ink: "#17233f", label: "#17233f", page: "#f1f5f9" },
  blue: { color: "#1f56d6", ink: "#0a1c4d", label: "#ffffff", page: "#1f56d6" },
  green: { color: "#8fe0b4", ink: "#0b4a34", label: "#0b4a34", page: "#8fe0b4" },
  red: { color: "#d43a30", ink: "#4a0b0e", label: "#ffffff", page: "#d43a30" },
};

/** The part of the window that is left for the scene, in pixels. */
export type Layout = "desk" | "side" | "up";
export const layoutFor = (w: number, h: number): Layout =>
  w / h < 0.95 ? "up" : w >= 1024 && h >= 520 ? "desk" : "side";
export function freeRect(kind: StopKind, w: number, h: number, cardTop = 0) {
  const l = layoutFor(w, h);
  if (l === "up") {
    const top = 56;
    const end = cardTop > h * 0.3 ? cardTop : h * 0.45;
    return { x: 5, y: top, w: w - 10, h: end - top - 2 };
  }
  if (l === "side") {
    if (kind === "hero" || kind === "chapter") return { x: w * 0.46, y: 50, w: w * 0.53, h: h - 60 };
    return { x: 8, y: 50, w: w * 0.54, h: h - 60 };
  }
  const menu = 212;
  if (kind === "hero") return { x: menu - 4, y: 14, w: w - menu - 6, h: h - 262 };
  if (kind === "chapter") return { x: menu + 4, y: 40, w: w - menu - 34, h: h - 268 };
  if (kind === "wall") return { x: menu - 4, y: 88, w: w - menu - 14, h: h - 146 };
  return { x: menu - 14, y: 16, w: w - menu - 430, h: h - 32 };
}
