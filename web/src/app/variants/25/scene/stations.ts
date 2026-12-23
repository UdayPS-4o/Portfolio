import type { Builder } from "./kit";
import { about, experience, intro } from "./stations/opening";
import { akin, delivo, tradyon } from "./stations/roles";
import { ehr, fieldops, projects } from "./stations/projects";
import { checkout, copytrading, ticketing } from "./stations/scale";
import { contact, education, skills } from "./stations/closing";

/** One station per stop, in the order of STOPS. */
export const BUILDERS: Builder[] = [
  intro,
  about,
  experience,
  akin,
  tradyon,
  delivo,
  projects,
  fieldops,
  ehr,
  checkout,
  ticketing,
  copytrading,
  skills,
  education,
  contact,
];
