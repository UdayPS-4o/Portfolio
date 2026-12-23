import { PROJECTS } from "../_shared/content";

export type LayerId =
  "screws" | "glass" | "display" | "frame" | "battery" | "flex" | "board" | "back" | "tray";

export type Stop = {
  id: string;
  /** position on the timeline, in viewport heights */ at: number;
  /** which side the object sits on (text takes the other side) */ side: -1 | 0 | 1;
  paper: string;
  ink: string;
  yaw: number;
  pitch: number;
  /** how far apart the layers are, 0..1 */ explode: number;
  /** world size that has to fit the region: the stack */ stack: [number, number];
  focus?: LayerId;
  /** world size of the presented part */ fit: [number, number];
  rot: [number, number, number];
  /** local point of the part that sits at the centre */ anchor: [number, number, number];
};

const GREY = "#d4d2ca",
  SILVER = "#c3cacc",
  AMBER = "#e2a31c",
  COPPER = "#d3925a",
  GREEN = "#0e5c4a",
  CREAM = "#e9e2cf";
const DARK = "#17191c",
  LIGHT = "#f5f0e2";

/** Chip centres on the logic board, in its own landscape space. Order follows PROJECTS. */
export const CHIPS: { x: number; y: number; w: number; h: number }[] = [
  { x: -2.0, y: 0.55, w: 1.3, h: 1.0 },
  { x: -0.4, y: 0.66, w: 1.15, h: 0.86 },
  { x: 1.12, y: 0.5, w: 1.2, h: 1.06 },
  { x: -1.12, y: -0.72, w: 1.3, h: 0.84 },
  { x: 0.72, y: -0.8, w: 1.42, h: 0.76 },
];

const PROJ_AT = [6.95, 7.75, 8.55, 9.35, 10.15];
/* five arrivals, five pictures: three-quarter, almost flat from above, skimming the board, turned so the lid opens sideways, and a tilted wide view */
const PROJ: { side: -1 | 1; rot: [number, number, number]; fit: [number, number]; up: number }[] = [
  { side: 1, rot: [-0.5, 0.42, 0.1], fit: [2.7, 2.5], up: 0.22 },
  { side: -1, rot: [-0.2, -0.16, 0.3], fit: [2.0, 1.9], up: 0.14 },
  { side: 1, rot: [-1.02, -0.3, -0.3], fit: [2.5, 2.2], up: 0.1 },
  { side: -1, rot: [-0.5, 0.36, 1.28], fit: [2.6, 2.4], up: 0.2 },
  { side: 1, rot: [-0.62, -0.62, -0.5], fit: [3.5, 3.1], up: 0.2 },
];

/** Object on top, text below: phones, upright tablets and narrow windows. Keep in step with v3.module.css. */
export const STACK =
  "(max-width: 1100px) and (max-aspect-ratio: 1/1), (max-width: 799px) and (min-height: 561px)";
/** Low windows, such as a phone on its side: the text is a box that scrolls. Keep in step with v3.module.css. */
export const LOW =
  "(max-height: 560px) and (min-aspect-ratio: 1001/1000), (max-height: 640px) and (min-width: 800px) and (max-width: 1100px)";

export const STOPS: Stop[] = [
  {
    id: "phone",
    at: 0,
    side: 0,
    paper: GREY,
    ink: DARK,
    yaw: -0.42,
    pitch: 0.1,
    explode: 0,
    stack: [3.6, 6.7],
    fit: [1, 1],
    rot: [0, 0, 0],
    anchor: [0, 0, 0],
  },
  {
    id: "about",
    at: 1.25,
    side: 1,
    paper: GREY,
    ink: DARK,
    yaw: -0.95,
    pitch: 0.22,
    explode: 0.62,
    stack: [8.4, 7.6],
    fit: [1, 1],
    rot: [0, 0, 0],
    anchor: [0, 0, 0],
  },
  {
    id: "akin",
    at: 2.5,
    side: -1,
    paper: SILVER,
    ink: DARK,
    yaw: 0.95,
    pitch: 0.16,
    explode: 1,
    stack: [10.5, 9],
    focus: "display",
    fit: [3.6, 6.8],
    rot: [0.02, 0.36, -0.03],
    anchor: [0, -0.32, 0],
  },
  {
    id: "delivo",
    at: 3.75,
    side: 1,
    paper: AMBER,
    ink: DARK,
    yaw: -0.8,
    pitch: 0.32,
    explode: 1,
    stack: [11, 10],
    focus: "battery",
    fit: [3.3, 4.9],
    rot: [-0.32, -0.5, 0.16],
    anchor: [0, 0, 0],
  },
  {
    id: "tradyon",
    at: 5,
    side: -1,
    paper: COPPER,
    ink: DARK,
    yaw: 1.3,
    pitch: 0.2,
    explode: 1,
    stack: [11, 9.5],
    focus: "flex",
    fit: [3.7, 4.4],
    rot: [-0.12, 0.48, 0.02],
    anchor: [0, 0.75, 0],
  },
  {
    id: "projects",
    at: 6.1,
    side: 1,
    paper: GREEN,
    ink: LIGHT,
    yaw: -0.5,
    pitch: 0.5,
    explode: 1,
    stack: [13, 11],
    focus: "board",
    fit: [6.3, 3.8],
    rot: [-0.62, -0.28, 0.12],
    anchor: [0, 0, 0],
  },
  ...PROJECTS.map((p, i): Stop => ({
    id: `project-${p.id}`,
    at: PROJ_AT[i],
    side: PROJ[i].side,
    paper: GREEN,
    ink: LIGHT,
    yaw: -0.5 + i * 0.12,
    pitch: 0.5,
    explode: 1,
    stack: [13, 11],
    focus: "board",
    fit: PROJ[i].fit,
    rot: PROJ[i].rot,
    anchor: [CHIPS[i].x, CHIPS[i].y + PROJ[i].up, 0.25],
  })),
  {
    id: "skills",
    at: 11.4,
    side: -1,
    paper: CREAM,
    ink: DARK,
    yaw: 0.4,
    pitch: 0.9,
    explode: 1,
    stack: [15, 13],
    focus: "tray",
    fit: [7.3, 6.0],
    rot: [-0.24, 0.17, -0.02],
    anchor: [0, 0, 0],
  },
  {
    id: "contact",
    at: 12.7,
    side: 1,
    paper: SILVER,
    ink: DARK,
    yaw: 2.35,
    pitch: 0.18,
    explode: 0.8,
    stack: [10.5, 9],
    focus: "back",
    fit: [3.7, 6.8],
    rot: [0.04, 2.8, 0.05],
    anchor: [0, 0, 0],
  },
  {
    id: "ringing",
    at: 14,
    side: 1,
    paper: GREY,
    ink: DARK,
    yaw: -0.26,
    pitch: 0.04,
    explode: 0,
    stack: [3.6, 6.9],
    fit: [1, 1],
    rot: [0, 0, 0],
    anchor: [0, 0, 0],
  },
];

export const TOTAL = STOPS[STOPS.length - 1].at;
export const stopFrac = (id: string) => (STOPS.find((s) => s.id === id)?.at ?? 0) / TOTAL;

/** Parts rail: one entry per layer. */
export const NAV: { id: string; label: string; part: string }[] = [
  { id: "phone", label: "Uday", part: "Assembled" },
  { id: "about", label: "About", part: "Glass" },
  { id: "akin", label: "Akin", part: "Display" },
  { id: "delivo", label: "Delivo", part: "Battery" },
  { id: "tradyon", label: "Tradyon", part: "Speaker flex" },
  { id: "projects", label: "Projects", part: "Logic board" },
  { id: "skills", label: "Skills", part: "Parts tray" },
  { id: "contact", label: "Contact", part: "Back plate" },
];
