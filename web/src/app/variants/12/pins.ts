import { role, SKILLS } from "../_shared/content";
import { PEAKS } from "./scene/terrain";
export type Pin = {
  stop: number;
  x: number;
  z: number;
  up: number;
  value: string;
  label: string;
  group?: number;
  kind?: "city" | "skill";
};
const m = (id: "akin" | "delivo" | "tradyon", i: number) => role(id).metrics[i];
const peak = (stop: number, p: number, x: { value: string; label: string }, up = 0.5): Pin => ({
  stop,
  x: PEAKS[p][0],
  z: PEAKS[p][1],
  up,
  value: x.value,
  label: x.label.split(":")[0],
});
/** Where each skill's tree stands: five groves in a ring, one kind of tree each. */
export const TREES = SKILLS.flatMap((g, gi) => {
  const a = -Math.PI / 2 + (gi - 2) * 1.12,
    cx = 32 + Math.cos(a) * 8.2,
    cz = 31.5 + Math.sin(a) * 6.4;
  return g.items.map((name, i) => {
    const t = i * 2.399,
      r = 1.35 * Math.sqrt(i + 0.35);
    return {
      g: gi,
      name,
      x: cx + Math.cos(t) * r * 1.25,
      z: cz + Math.sin(t) * r,
      s: 0.85 + ((i * 37) % 10) / 28,
    };
  });
});
export const PINS: Pin[] = [
  peak(2, 0, m("delivo", 1)),
  peak(2, 1, m("delivo", 0)),
  peak(3, 2, m("tradyon", 0), 4.4),
  peak(3, 3, m("tradyon", 1), 4.4),
  peak(4, 4, m("akin", 0)),
  peak(4, 5, m("akin", 1)),
  peak(4, 6, m("akin", 2)),
  ...(role("akin").cities ?? []).map((c, i): Pin => ({
    stop: 4,
    x: -9 + i * 4.1,
    z: -9.5 + (i % 2) * 2.2,
    up: 2.9,
    value: "",
    label: c,
    kind: "city",
  })),
  ...TREES.map((t): Pin => ({
    stop: 10,
    x: t.x,
    z: t.z,
    up: 2.9 * t.s,
    value: "",
    label: t.name,
    group: t.g,
    kind: "skill",
  })),
];
