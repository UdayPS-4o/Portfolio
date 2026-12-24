/* Every floor in the order of the journey, with its colours: warm stone for Experience, deep water for Projects. */
import type { Ctx, Pal, Station } from "./station";
import { rooms, waterfall } from "./intro";
import { experienceWord, projectsWord } from "./letters";
import { akin, delivo, tradyon } from "./experience";
import { checkout, copyTrading, ehr, fieldOps, ticketing } from "./projects";
import { contact, skills, years } from "./closing";

/** a and b: the stone. c: carved names. top and bot: the sky. sea: water all round instead of a stem. sun: the light. */
export type Floor = Pal & { build: (c: Pal, k: Ctx) => Station; sea?: string; sun?: string };
export const FLOORS: Floor[] = [
  { build: waterfall, a: "#ee9a8a", b: "#fbe0b8", c: "#4a3a63", top: "#f9b49b", bot: "#fdebcf" },
  { build: rooms, a: "#a8d5c2", b: "#f7dd9a", c: "#3f6f68", top: "#f7dc8c", bot: "#fdf4dc" },
  {
    build: experienceWord,
    a: "#e27f63",
    b: "#fbd9a4",
    c: "#7a2f3f",
    top: "#ef8263",
    bot: "#fcd29c",
    sun: "#ffe2b0",
  },
  { build: akin, a: "#e58a9a", b: "#fbeed3", c: "#6d3a5e", top: "#f49fb0", bot: "#fde2dc", sun: "#ffeed8" },
  {
    build: tradyon,
    a: "#ef9a5c",
    b: "#fbe6b8",
    c: "#4a3a63",
    top: "#f4bd5a",
    bot: "#fdeabd",
    sun: "#fff0cf",
  },
  { build: delivo, a: "#c98bb4", b: "#e9b9cf", c: "#4a3a63", top: "#c99bd0", bot: "#fbdfe2", sun: "#ffeede" },
  {
    build: projectsWord,
    a: "#1f6f86",
    b: "#58b3bb",
    c: "#0f3f55",
    top: "#0d5a73",
    bot: "#2a8f9f",
    sea: "#1b7c91",
    sun: "#fff6e2",
  },
  {
    build: fieldOps,
    a: "#4aa69c",
    b: "#eef3dd",
    c: "#1f4f55",
    top: "#1f7f84",
    bot: "#8fd0c2",
    sea: "#2f9a9a",
    sun: "#fff6e2",
  },
  {
    build: ehr,
    a: "#5b86c9",
    b: "#dfeaf8",
    c: "#23406f",
    top: "#2f62b0",
    bot: "#9cc4ec",
    sea: "#3f7fca",
    sun: "#fffaf0",
  },
  {
    build: checkout,
    a: "#d9603f",
    b: "#ffd9b0",
    c: "#7a2f2a",
    top: "#d8492f",
    bot: "#f59a63",
    sea: "#e56a45",
    sun: "#fff0d8",
  },
  {
    build: ticketing,
    a: "#b34a72",
    b: "#ffc9b8",
    c: "#5a2350",
    top: "#6b2a5e",
    bot: "#d8708c",
    sea: "#a8456f",
    sun: "#ffe6cc",
  },
  {
    build: copyTrading,
    a: "#2f8f74",
    b: "#bfe6d0",
    c: "#17473f",
    top: "#176a56",
    bot: "#74c49c",
    sea: "#2a8a6e",
    sun: "#fff6e2",
  },
  { build: skills, a: "#7b6399", b: "#f4b8a0", c: "#3b2b56", top: "#f4c08d", bot: "#fbe7c4" },
  { build: years, a: "#7ba7d9", b: "#fbeed3", c: "#3b2b56", top: "#8fc4ee", bot: "#eef7fc" },
  {
    build: contact,
    a: "#fbe6cf",
    b: "#e58a9a",
    c: "#4a3a63",
    top: "#2c2447",
    bot: "#9a6a92",
    sun: "#ffe9dc",
  },
];
