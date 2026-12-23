import type { Build } from "../kit";
import { about } from "./about";
import { akin } from "./akin";
import { checkout } from "./checkout";
import { contact } from "./contact";
import { copyTrading } from "./copytrading";
import { delivo } from "./delivo";
import { education } from "./education";
import { ehr } from "./ehr";
import { experience } from "./experience";
import { fieldOps } from "./fieldops";
import { intro } from "./intro";
import { projects } from "./projects";
import { skills } from "./skills";
import { ticketing } from "./ticketing";
import { tradyon } from "./tradyon";

/** In the order of STOPS in copy.ts. */
export const STOP_BUILDERS: Build[] = [
  intro,
  about,
  experience,
  akin,
  tradyon,
  delivo,
  projects,
  fieldOps,
  ehr,
  checkout,
  ticketing,
  copyTrading,
  skills,
  education,
  contact,
];
