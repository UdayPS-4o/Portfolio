import { clamp, smooth, span } from "../_shared/kit";

/** The flight plan: every stop, bottom of the gauge to the top. */
export const STOPS = [
  { id: "pad", label: "Launch pad", p: 0 },
  { id: "about", label: "About", p: 0.088 },
  { id: "poll", label: "Go / no-go", p: 0.155 },
  { id: "ignition", label: "Liftoff", p: 0.2 },
  { id: "delivo", label: "Delivo", p: 0.297 },
  { id: "separation", label: "Separation", p: 0.372 },
  { id: "tradyon", label: "Tradyon", p: 0.436 },
  { id: "akin", label: "Akin", p: 0.54 },
  { id: "projects", label: "Projects", p: 0.7 },
  { id: "skills", label: "Skills", p: 0.832 },
  { id: "contact", label: "Contact", p: 0.985 },
] as const;
export type StopId = (typeof STOPS)[number]["id"];

/** in-start, in-end, out-start, out-end */
export const WINDOWS: Record<string, [number, number, number, number]> = {
  pad: [-1, -0.5, 0.03, 0.05],
  about: [0.052, 0.07, 0.106, 0.122],
  poll: [0.124, 0.14, 0.172, 0.184],
  delivo: [0.246, 0.264, 0.33, 0.346],
  tradyon: [0.396, 0.413, 0.462, 0.48],
  akin: [0.488, 0.508, 0.574, 0.592],
  projects: [0.632, 0.657, 0.748, 0.766],
  skills: [0.772, 0.798, 0.866, 0.884],
  contact: [0.9, 0.928, 2, 3],
};
/** -1 sheet sits left, 1 sheet sits right */
export const SIDE: Record<string, number> = {
  pad: -1,
  about: -1,
  poll: 1,
  delivo: -1,
  tradyon: 1,
  akin: -1,
  projects: -1,
  skills: 1,
  contact: -1,
};

/** Altitude in scene units: only ever goes up. */
export function altitude(p: number) {
  const t = clamp((p - 0.186) / 0.16);
  return t <= 0 ? 0 : 900 * Math.pow(t, 2.6) + 14 * smooth(t * 5);
}
/** Telemetry flavour. */
export function telemetry(p: number) {
  const t = clamp((p - 0.186) / 0.6);
  return { km: 408 * Math.pow(t, 1.7), kmh: 27600 * smooth(t) };
}
export const thrustAt = (p: number) => {
  const s1 = smooth(span(p, 0.178, 0.188)) * (1 - smooth(span(p, 0.344, 0.35)));
  const s2 = smooth(span(p, 0.384, 0.394)) * (1 - smooth(span(p, 0.588, 0.6)));
  return { s1, s2 };
};
