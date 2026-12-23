/* Every place the page can rest, in order. The scene, the cards and the menu all read this list. */
import { PROJECTS, ROLES } from "../_shared/content";
import { CHAPTERS, type ChapterId } from "../_shared/story";

export type StopId = ChapterId | (typeof ROLES)[number]["id"] | (typeof PROJECTS)[number]["id"];
export type Stop = {
  id: StopId;
  chapter: ChapterId;
  /** the words in the menu */
  label: string;
  /** "Experience, 2 of 3" */
  place: string;
  /** paint of this stop: frame of its card, its container in the menu */
  paint: string;
  /** letters on that paint */
  on: string;
  /** the button that runs the scene */
  action: string;
  /** what else can be touched */
  hint: string;
};

const PAINT: Record<StopId, [string, string]> = {
  intro: ["#d92b24", "#ffffff"],
  about: ["#1c49cf", "#ffffff"],
  experience: ["#ffc21a", "#14283c"],
  akin: ["#d63a5f", "#ffffff"],
  tradyon: ["#0a7d76", "#ffffff"],
  delivo: ["#1c49cf", "#ffffff"],
  projects: ["#d92b24", "#ffffff"],
  fieldops: ["#1a7a45", "#ffffff"],
  ehr: ["#12776f", "#ffffff"],
  ecommerce: ["#c92163", "#ffffff"],
  ticketing: ["#4334c4", "#ffffff"],
  copytrading: ["#0b6a94", "#ffffff"],
  skills: ["#c4480c", "#ffffff"],
  education: ["#14283c", "#ffffff"],
  contact: ["#0a7d76", "#ffffff"],
};
const PLAY: Record<StopId, [string, string]> = {
  intro: ["Lift the container", "Or drag it along the crane, even into the sea."],
  about: ["Open the next one", "Tap a container to bring it forward."],
  experience: ["Stack the letters", "Tap a container to go there."],
  akin: ["Book an event", "Or tap a city in the lounge."],
  tradyon: ["Ask a question", "Tap the cubes to send another."],
  delivo: ["Send a shipment", "Or tap a truck to choose the carrier."],
  projects: ["Load the ship", "Tap a container to go there."],
  fieldops: ["Send a catalog message", "Or tap the phone outside the hatch."],
  ehr: ["Book an appointment", "Or tap the clinic doors."],
  ecommerce: ["Restock", "Or tap any locker."],
  ticketing: ["Open the sale", "Or tap the controller."],
  copytrading: ["Make a trade", "Or tap the lead boat."],
  skills: ["Mix up and sort", "Drag three crates of one colour onto the orange pallet."],
  education: ["Play the years", "Tap a container to go to that work."],
  contact: ["Open the container", "Drag it to make it swing."],
};

const make = (id: StopId, chapter: ChapterId, label: string, place = ""): Stop => ({
  id,
  chapter,
  label,
  place,
  paint: PAINT[id][0],
  on: PAINT[id][1],
  action: PLAY[id][0],
  hint: PLAY[id][1],
});

export const STOPS: Stop[] = CHAPTERS.flatMap((c) => [
  make(c.id, c.id, c.title),
  ...c.items.map((it, k) =>
    make(it.id as StopId, c.id, it.label, `${c.title}, ${k + 1} of ${c.items.length}`),
  ),
]);
export const LAST = STOPS.length - 1;
export const SNAPS = STOPS.map((_, i) => i / LAST);
export const indexOf = (id: string) => STOPS.findIndex((s) => s.id === id);
