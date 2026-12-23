import { PROJECTS, ROLES } from "../_shared/content";

export type Pattern = "ltr" | "centre" | "alternate" | "random" | "wave" | "split" | "rtl" | "edges";
export type Turn = { axis: "v" | "h"; pattern: Pattern };
export type Stop = { id: string; label: string; field: string; ink: string };

const FIELD: Record<string, [string, string]> = {
  akin: ["#ffd500", "#000"],
  tradyon: ["#0033a0", "#fff"],
  delivo: ["#f7a6c1", "#000"],
  fieldops: ["#00954c", "#000"],
  ehr: ["#fff", "#000"],
  ecommerce: ["#e30613", "#fff"],
  ticketing: ["#000", "#fff"],
  copytrading: ["#0033a0", "#fff"],
};

export const STOPS: Stop[] = [
  { id: "name", label: "Uday", field: "#e30613", ink: "#fff" },
  { id: "about", label: "About", field: "#fff", ink: "#000" },
  ...ROLES.map((r) => ({ id: r.id as string, label: r.company, field: FIELD[r.id][0], ink: FIELD[r.id][1] })),
  ...PROJECTS.map((p) => ({
    id: p.id as string,
    label: p.short,
    field: FIELD[p.id][0],
    ink: FIELD[p.id][1],
  })),
  { id: "skills", label: "Skills", field: "#fff", ink: "#000" },
  { id: "contact", label: "Contact", field: "#ffd500", ink: "#000" },
];

/** One choreography per turn, so no two reveals look the same. */
export const TURNS: Turn[] = [
  { axis: "v", pattern: "ltr" },
  { axis: "v", pattern: "centre" },
  { axis: "h", pattern: "ltr" },
  { axis: "v", pattern: "alternate" },
  { axis: "v", pattern: "random" },
  { axis: "h", pattern: "alternate" },
  { axis: "v", pattern: "wave" },
  { axis: "v", pattern: "edges" },
  { axis: "h", pattern: "centre" },
  { axis: "v", pattern: "split" },
  { axis: "v", pattern: "rtl" },
];

/** Phones and tablets held upright: object above, text below. Same query as in posters.module.css. */
export const PORTRAIT = "(max-width: 1100px) and (max-aspect-ratio: 1/1)";
/** Low or small windows on their side: object left, one scrolling text column right. */
export const LOW =
  "(max-height: 560px) and (min-aspect-ratio: 1001/1000), (max-width: 900px) and (min-aspect-ratio: 1001/1000)";
