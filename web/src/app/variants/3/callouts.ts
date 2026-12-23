import { PROJECTS } from "../_shared/content";
import { CHIPS } from "./stops";

export type Callout = {
  on: string;
  i?: number;
  p: [number, number, number];
  t: string;
  /** shorter wording for phones */ tm?: string;
  /** label offset in px */ d: [number, number];
  /** phone-size offset, or false to hide */ m?: [number, number] | false;
};

export const CALLOUTS: Record<string, Callout[]> = {
  phone: [
    {
      on: "screw",
      i: 1,
      p: [0, 0, 0.08],
      t: "Hold a screw to undo it",
      d: [120, -34],
      tm: "Hold a screw",
      m: [26, 46],
    },
    { on: "frame", p: [1.62, 1.15, 0], t: "Press to sleep", d: [22, 214], tm: "Press", m: [24, 78] },
  ],
  about: [
    { on: "glass", p: [1.2, 2.3, 0.05], t: "Front glass", d: [60, -90] },
    { on: "screw", i: 3, p: [0, 0, 0.08], t: "Screw, one of four", d: [-60, 90] },
    { on: "back", p: [-1.55, -2.7, 0], t: "Back plate", d: [24, 74] },
  ],
  akin: [
    { on: "display", p: [-1.2, 0.8, 0.06], t: "Swipe the screen", d: [-110, -60], tm: "Swipe" },
    { on: "display", p: [-0.5, -3.3, 0], t: "Display flex", d: [-120, 20] },
  ],
  delivo: [
    { on: "battery", p: [0.95, 1.86, 0.1], t: "Press a cell", d: [80, -70] },
    { on: "battery", p: [1.1, -1.9, 0], t: "Nine cells, 9,000+ users", d: [40, 90] },
  ],
  tradyon: [
    {
      on: "conn",
      p: [0.4, 0, 0.1],
      t: "Pull the connector",
      tm: "Pull it sideways",
      d: [70, -50],
      m: [-70, 6],
    },
    { on: "flex", p: [0.86, -0.55, 0.22], t: "Question in", d: [110, 90] },
    { on: "flex", p: [-1.2, 0.3, 0.12], t: "Chart out", d: [-70, -120] },
  ],
  projects: [
    {
      on: "land",
      p: [1.12, 0.9, 0.2],
      t: "Click a shield can to look inside",
      d: [40, -130],
      tm: "Press a shield can",
    },
    { on: "land", p: [2.2, -0.5, 0.2], t: "Copper coil", d: [40, 120] },
  ],
  ...Object.fromEntries(
    PROJECTS.map((p, i) => [
      `project-${p.id}`,
      [
        {
          on: "land",
          p: [CHIPS[i].x + CHIPS[i].w / 2 - 0.15, CHIPS[i].y - CHIPS[i].h / 2 + 0.15, 0.12],
          t: `${p.metric.value} ${p.metric.label}`,
          d: [60, 120],
          m: false,
        } as Callout,
      ],
    ]),
  ),
  skills: [{ on: "tray", p: [1.6, -2.4, 0.1], t: "Drag to tilt, the screws roll", d: [-60, 70], m: false }],
  contact: [
    {
      on: "back",
      p: [1.02, 2.32, -0.25],
      t: "Spin it, there is a coil inside",
      d: [70, -60],
      tm: "Spin it",
      m: [46, 20],
    },
  ],
  ringing: [{ on: "display", p: [-1.05, -2.0, 0.06], t: "Tap the screen to write", d: [-96, 70], m: false }],
};
