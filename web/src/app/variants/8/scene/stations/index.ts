import { STOPS } from "../../stops";
import { about } from "./about";
import { akin } from "./akin";
import { checkout } from "./checkout";
import { contact } from "./contact";
import { copytrading } from "./copytrading";
import { delivo } from "./delivo";
import { education } from "./education";
import { ehr } from "./ehr";
import { fieldops } from "./fieldops";
import { intro } from "./intro";
import { experience, projects } from "./openers";
import { skills } from "./skills";
import { ticketing } from "./ticketing";
import { tradyon } from "./tradyon";
import type { Ctx, Station } from "./types";

const MACHINES: Record<string, (c: Ctx) => Station> = {
  intro,
  about,
  experience,
  akin,
  tradyon,
  delivo,
  projects,
  fieldops,
  ehr,
  ecommerce: checkout,
  ticketing,
  copytrading,
  skills,
  education,
  contact,
};
/** One machine for each stop, in the order of the page. */
export const builders = STOPS.map((s) => MACHINES[s.id]);
export type { Ctx, Hit, Pick, Sfx, Station } from "./types";
