/**
 * Every published variant, in gallery order. `play` finishes the sentence "Try this: …", `scroll` says what scrolling
 * does, `ground` and `ink` colour the gallery card.
 */
export type VariantMeta = { n: number; name: string; line: string; play: string; scroll: string; ground: string; ink: string };

export const VARIANTS: VariantMeta[] = [
  { n: 1, name: "Powers of Ten", line: "One unbroken zoom from orbit to an atom", play: "spin the globe, pull a kite, burst the nucleus", scroll: "Zooms", ground: "#0b1030", ink: "#f3ead7" },
  { n: 2, name: "Horn OK Please", line: "A painted truck drives the career highway", play: "press the horn, light the headlamps, open the cargo doors", scroll: "Drives", ground: "#ffb400", ink: "#a4001f" },
  { n: 3, name: "Teardown", line: "A phone comes apart, layer by layer", play: "hold a screw to undo it, pull the connector, tip the parts tray", scroll: "Explodes", ground: "#d9d8d2", ink: "#17191c" },
  { n: 4, name: "Murmuration", line: "Thousands of starlings draw each chapter at dusk", play: "hold to gather the birds, drag the sun, pluck a wire", scroll: "Flocks", ground: "#e9a184", ink: "#1b1733" },
  { n: 5, name: "The Undocumented Hotel", line: "Every job is a room, every project a door", play: "spin the revolving door, plug in the switchboard, ring the bell", scroll: "Checks in", ground: "#f2b8c6", ink: "#6e1423" },
  { n: 6, name: "Baggage Scan", line: "The work goes through the X-ray", play: "drag the lens over a bag, press a desk key, run the belt", scroll: "Conveys", ground: "#fdfefe", ink: "#1f5fbf" },
  { n: 7, name: "Trivision", line: "A billboard of turning slats that never scrolls", play: "sweep across the slats, spin a cube, press Shuffle", scroll: "Turns", ground: "#e30613", ink: "#ffffff" },
  { n: 8, name: "Chain Reaction", line: "One marble sets off the whole machine", play: "pull the plunger, play the xylophone, ring the bell", scroll: "Rolls", ground: "#dde8df", ink: "#2456c7" },
  { n: 9, name: "Arcana", line: "A foil deck deals the story", play: "spin a card, snuff a candle, toss a coin", scroll: "Deals", ground: "#1c2f2a", ink: "#e7c778" },
  { n: 10, name: "Liftoff", line: "Scroll down, go up", play: "hold Ignite, push the throttle, dock by hand", scroll: "Climbs", ground: "#f7f7f5", ink: "#fc3d21" },
  { n: 11, name: "Pop-Up", line: "A paper book that stands up as pages turn", play: "pull a tab, spin the paper wheel, turn a page", scroll: "Turns pages", ground: "#8fc6c2", ink: "#27345c" },
  { n: 12, name: "Terra Incognita", line: "A flat map rises into mountains", play: "push up a peak, drag the sun, plant a flag", scroll: "Flies", ground: "#e6eedf", ink: "#9c5a28" },
  { n: 13, name: "Issue No. 1", line: "Fly panel to panel through a comic", play: "punch a villain, pull a word balloon, tear a page corner", scroll: "Leaps", ground: "#00aeef", ink: "#111111" },
  { n: 14, name: "Keys", line: "A giant keyboard that hears your real one", play: "type anything, pull off a keycap, play a chord", scroll: "Types", ground: "#cfc6e2", ink: "#3b2a4a" },
  { n: 15, name: "Anamorph", line: "Shards that only make sense from one spot", play: "drag to find the angle, throw a shard, flip the light", scroll: "Aligns", ground: "#f4f4f2", ink: "#1b2cc1" },
  { n: 16, name: "Root Access", line: "Climb a tree from its roots to its crown", play: "shake a branch, spin the growth rings, wake the owl", scroll: "Grows", ground: "#8db255", ink: "#2c2117" },
  { n: 17, name: "Instructions Not Included", line: "Every section is built brick by brick", play: "snap bricks together, throw one, build your own", scroll: "Builds", ground: "#cfe3ee", ink: "#d01012" },
  { n: 18, name: "Hot Air", line: "Inflatable letters you can throw and pop", play: "pump a letter, throw it, pop it", scroll: "Inflates", ground: "#ff4fa3", ink: "#fff3b0" },
  { n: 19, name: "Impossible", line: "Turn the world until the path connects", play: "turn a crank, slide a tower, rotate the world", scroll: "Rotates", ground: "#f4b8a0", ink: "#4a3a63" },
  { n: 20, name: "Groovebox", line: "Scrolling builds a song you can play", play: "tap the pads, turn a knob, patch a cable", scroll: "Plays", ground: "#ffd3bf", ink: "#1f3fd8" },
];
