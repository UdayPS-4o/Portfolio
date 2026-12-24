/* Where every scene stands, and how the camera looks at it when the page rests there. */
import type { StopId } from "../stops";
import { about, hero, whatIDo } from "./opening";
import { experienceWord, projectsWord } from "./chapters";
import { akin, delivo, tradyon } from "./roles";
import { copytrading, ecommerce, ehr, fieldops, ticketing } from "./projects";
import { contact, education, skills } from "./closing";
import type { SceneDef, Stage } from "./stage";

export type Pose = {
  /** the point it looks at, measured from the scene */ t: [number, number, number];
  az: number;
  el: number;
  /** what has to fit into the free part of the window */ w: number;
  h: number;
  /** on the way here: how much higher the camera goes, and how far it steps back */ lift?: number;
  pull?: number;
};
export type Site = {
  board: number;
  at: [number, number];
  pose: Pose;
  tall?: Partial<Pose>;
  /** a room of its own: horizon, height, desk */ sky?: [string, string, string];
  make: (s: Stage) => SceneDef;
};

/** The four keyboards stand around a square; the journey goes right, away, and left again. */
export const BOARDS: [number, number][] = [
  [0, 0],
  [60, 0],
  [60, -52],
  [0, -52],
];

export const SITES: Record<StopId, Site> = {
  intro: {
    board: 0,
    at: [-13, 3],
    make: hero,
    pose: { t: [0, 1.7, 1], az: -0.3, el: 0.52, w: 15.4, h: 9.4 },
    tall: { w: 15, h: 10.6 },
  },
  about: {
    board: 0,
    at: [3, 1],
    make: about,
    pose: { t: [0, 1.7, 0.4], az: 0.2, el: 0.5, w: 12.6, h: 8.6, lift: -0.2 },
  },
  whatido: {
    board: 0,
    at: [15, 3],
    make: whatIDo,
    sky: ["#ffdfe2", "#f29fb0", "#e9b0c0"],
    pose: { t: [-0.4, 3, 0], az: -0.24, el: 0.19, w: 17.4, h: 9.2, lift: 0.25 },
  },
  experience: {
    board: 1,
    at: [-9, 3],
    make: experienceWord,
    pose: { t: [0, 1, 0.9], az: 0, el: 0.66, w: 22.4, h: 8.6, lift: 0.1, pull: 0.5 },
    tall: { t: [0, 1, 1], el: 0.8 },
  },
  akin: {
    board: 1,
    at: [11, 2],
    make: akin,
    pose: { t: [0, 2.5, 0], az: 0.16, el: 0.36, w: 14.8, h: 9.8, lift: -0.1 },
  },
  tradyon: {
    board: 1,
    at: [-2, -2],
    make: tradyon,
    pose: { t: [-0.1, 2.1, 0], az: -0.28, el: 0.38, w: 15, h: 8.2, lift: 0.3 },
  },
  delivo: {
    board: 1,
    at: [-14, 1],
    make: delivo,
    pose: { t: [-0.3, 1.7, 0], az: 0.36, el: 0.52, w: 15.8, h: 9, lift: -0.15 },
  },
  projects: {
    board: 2,
    at: [-9, 4],
    make: projectsWord,
    pose: { t: [0, 1.7, 0.2], az: -0.1, el: 0.32, w: 22, h: 8, lift: 0.5, pull: 0.6 },
    tall: { t: [0, 1.7, 1.6], el: 0.56 },
  },
  fieldops: {
    board: 2,
    at: [12, 3],
    make: fieldops,
    pose: { t: [-0.25, 2.1, 0], az: -0.28, el: 0.5, w: 15.2, h: 9, lift: 0.1 },
  },
  ehr: {
    board: 2,
    at: [0, -2],
    make: ehr,
    pose: { t: [0, 2.1, 0.2], az: 0.2, el: 0.32, w: 14.8, h: 8, lift: 0.3 },
  },
  ecommerce: {
    board: 2,
    at: [-14, 1],
    make: ecommerce,
    pose: { t: [0, 2, 0], az: 0.44, el: 0.56, w: 15.6, h: 9, lift: 0.1 },
  },
  ticketing: {
    board: 2,
    at: [2, 2],
    make: ticketing,
    pose: { t: [0, 2.5, -0.9], az: -0.12, el: 0.46, w: 17, h: 11.4, lift: -0.1, pull: 0.1 },
  },
  copytrading: {
    board: 2,
    at: [14, 2],
    make: copytrading,
    pose: { t: [0, 2.9, 0], az: -0.4, el: 0.28, w: 14.6, h: 8.6, lift: 0.2 },
  },
  skills: {
    board: 3,
    at: [11, 0],
    make: skills,
    pose: { t: [0, 0.4, -0.7], az: 0.05, el: 1.02, w: 18.8, h: 12, lift: 0.1, pull: 0.4 },
    tall: { t: [0, 0.4, -0.2], w: 17.2 },
  },
  education: {
    board: 3,
    at: [-3, 1],
    make: education,
    pose: { t: [0, 1.2, 0], az: 0.2, el: 0.7, w: 15.6, h: 10, lift: -0.2 },
  },
  contact: {
    board: 3,
    at: [-15, 2],
    make: contact,
    pose: { t: [-0.4, 1.9, 0.3], az: -0.24, el: 0.5, w: 13.2, h: 9, lift: -0.2 },
  },
};
