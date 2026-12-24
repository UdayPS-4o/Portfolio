/* The section drawing in numbers: where every room sits in the house, and how the camera looks at it. */
import type { StopId } from "../stops";

export const ROOM = { w: 14, d: 7, h: 6.6 };
export const SLAB = 1.1;
/** the middle of the left and right column; the shaft with lift and stairs is at x = 0 */
export const LEFT = -9.5,
  RIGHT = 9.5;
/** underside of the two chapter bands */
export const BAND_EXPERIENCE = { y: 8.3, h: 3 },
  BAND_PROJECTS = { y: 34.4, h: 4.6 };

export type Spot = { x: number; floor: number };
export const SPOTS: Partial<Record<StopId, Spot>> = {
  about: { x: RIGHT, floor: 1.2 },
  delivo: { x: RIGHT, floor: 12.4 },
  tradyon: { x: RIGHT, floor: 20.1 },
  akin: { x: RIGHT, floor: 27.8 },
  fieldops: { x: LEFT, floor: 40.1 },
  ehr: { x: RIGHT, floor: 40.1 },
  ecommerce: { x: RIGHT, floor: 47.8 },
  ticketing: { x: LEFT, floor: 47.8 },
  copytrading: { x: LEFT, floor: 55.5 },
  skills: { x: RIGHT, floor: 55.5 },
  education: { x: LEFT, floor: 63.2 },
  contact: { x: RIGHT, floor: 63.2 },
};
export const ROOF = 63.2;

/**
 * One view per stop. `at` is measured from the room's floor middle (or from the ground for the three wide views),
 * `w` x `h` is what has to fit into the free part of the window, `out` is how far the room slides out of the house.
 */
export type View = {
  at: [number, number, number];
  az: number;
  el: number;
  w: number;
  h: number;
  out: number;
  sky: [string, string];
  /** upright screens */ p?: Partial<Pick<View, "at" | "az" | "el" | "w" | "h">>;
};
export const VIEWS: Record<StopId, View> = {
  intro: {
    at: [-1.5, 34.6, 0],
    az: -0.36,
    el: 0.03,
    w: 44,
    h: 76,
    out: 1.5,
    sky: ["#ffe3b3", "#f6a77c"],
    p: { w: 42, h: 76 },
  },
  about: { at: [0, 2.5, 0], az: -0.12, el: 0.3, w: 16.4, h: 9.4, out: 9, sky: ["#fff0cf", "#f9c589"] },
  experience: {
    at: [7.6, 19.5, 0],
    az: -0.42,
    el: -0.1,
    w: 24,
    h: 31,
    out: 0,
    sky: ["#ffe1b8", "#f3a27c"],
    p: { w: 21, h: 28 },
  },
  delivo: { at: [0, 2.2, 0], az: 0.42, el: 0.5, w: 17.2, h: 11, out: 10, sky: ["#ffe6c4", "#f3b08c"] },
  tradyon: { at: [0, 2.7, 0], az: -0.5, el: 0.24, w: 16.6, h: 9.6, out: 9, sky: ["#ffdcc0", "#ee9d86"] },
  akin: { at: [0, 1.7, 0], az: 0.06, el: 0.72, w: 15.8, h: 11.4, out: 10, sky: ["#ffd9c4", "#ec9484"] },
  projects: {
    at: [0, 50.4, 0],
    az: 0.4,
    el: -0.2,
    w: 38,
    h: 35.5,
    out: 2.2,
    sky: ["#d5f0ea", "#6fbec4"],
    p: { w: 37, h: 33 },
  },
  fieldops: { at: [0, 2.5, 0], az: 0.1, el: 0.42, w: 16.2, h: 10.2, out: 9.5, sky: ["#d9f0e6", "#7cc3bf"] },
  ehr: { at: [0, 1.6, 0], az: 0.52, el: 0.68, w: 17.6, h: 11.6, out: 10, sky: ["#cfe9ea", "#66b2c2"] },
  ecommerce: {
    at: [0, 2.8, 0],
    az: -0.42,
    el: 0.32,
    w: 17.4,
    h: 10.4,
    out: 9.5,
    sky: ["#c5e2ea", "#5aa2be"],
  },
  ticketing: { at: [0, 2.6, 0], az: 0.2, el: 0.5, w: 16.4, h: 11, out: 10, sky: ["#bcd9e8", "#5490b6"] },
  copytrading: { at: [0, 2.8, 0], az: 0.5, el: 0.2, w: 17.2, h: 10, out: 9, sky: ["#b7d0e4", "#4b80ab"] },
  skills: { at: [0, 3, 0], az: -0.08, el: 0.3, w: 15.6, h: 9.4, out: 10, sky: ["#cfcfe6", "#5c7fae"] },
  education: { at: [0, 2.6, 0], az: -0.42, el: 0.36, w: 16.8, h: 10.6, out: 3, sky: ["#f2c9a2", "#4d6f9d"] },
  contact: { at: [0, 4.4, 0], az: 0.26, el: 0.17, w: 18, h: 13, out: 0, sky: ["#f0a66b", "#2f5480"] },
};
