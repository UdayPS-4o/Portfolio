/** Every published variant, in gallery order. `ground` and `ink` colour each gallery card. */
export type VariantMeta = { n: number; name: string; line: string; scroll: string; ground: string; ink: string };

export const VARIANTS: VariantMeta[] = [
  { n: 1, name: "Powers of Ten", line: "One unbroken zoom from orbit to an atom", scroll: "Zooms", ground: "#0b1030", ink: "#f3ead7" },
  { n: 2, name: "Horn OK Please", line: "A painted truck drives the career highway", scroll: "Drives", ground: "#ffb400", ink: "#a4001f" },
  { n: 3, name: "Teardown", line: "A phone comes apart, layer by layer", scroll: "Explodes", ground: "#d9d8d2", ink: "#17191c" },
  { n: 4, name: "Murmuration", line: "Thousands of starlings draw each chapter at dusk", scroll: "Flocks", ground: "#e9a184", ink: "#1b1733" },
  { n: 5, name: "The Undocumented Hotel", line: "Every job is a room, every project a door", scroll: "Checks in", ground: "#f2b8c6", ink: "#6e1423" },
  { n: 6, name: "Baggage Scan", line: "The work goes through the X-ray", scroll: "Conveys", ground: "#fdfefe", ink: "#1f5fbf" },
  { n: 7, name: "Trivision", line: "A billboard of turning slats that never scrolls", scroll: "Turns", ground: "#e30613", ink: "#ffffff" },
  { n: 8, name: "Chain Reaction", line: "One marble sets off the whole machine", scroll: "Rolls", ground: "#dde8df", ink: "#2456c7" },
  { n: 9, name: "Arcana", line: "A foil deck deals the story", scroll: "Deals", ground: "#1c2f2a", ink: "#e7c778" },
  { n: 10, name: "Liftoff", line: "Scroll down, go up", scroll: "Climbs", ground: "#f7f7f5", ink: "#fc3d21" },
];
