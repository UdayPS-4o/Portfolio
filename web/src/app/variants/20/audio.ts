import { clamp } from "../_shared/kit";
import type { createSound } from "../_shared/kit";

export const LAYERS = ["Kick", "Hat", "Bass", "Chords", "Lead"] as const;
const ROOTS = [38, 43, 36, 33]; // D G C A
const CHORDS = [
  [62, 65, 69, 72],
  [62, 65, 67, 71],
  [60, 64, 67, 71],
  [60, 64, 67, 69],
];
const LEAD = [74, 77, 76, 72, 79, 77, 74, 69, 72, 74, 81, 79, 76, 74, 72, 69];
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

/** The band. Everything runs through one low-pass filter, which is what the big knob turns. */
export function createBand(S: ReturnType<typeof createSound>) {
  let filter: BiquadFilterNode | null = null,
    cut = 0.8,
    res = 0.35,
    length = 1,
    hiss: AudioBuffer | null = null;
  const freq = () => 180 * 2 ** (cut * 6.4);
  const peak = () => 0.7 + res * 12;
  const bus = () => {
    const c = S.ctx,
      out = S.out;
    if (!S.on || !c || !out || document.hidden || c.state !== "running") return null;
    if (!filter) {
      filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.Q.value = peak();
      filter.frequency.value = freq();
      const comp = c.createDynamicsCompressor();
      filter.connect(comp).connect(out);
      hiss = c.createBuffer(1, c.sampleRate * 0.3, c.sampleRate);
      const d = hiss.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return { c, f: filter };
  };
  const osc = (t: number, f: number, type: OscillatorType, g: number, dur: number, to?: number) => {
    const b = bus();
    if (!b || g < 0.002) return;
    const o = b.c.createOscillator(),
      v = b.c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.5);
    v.gain.setValueAtTime(0.0001, t);
    v.gain.linearRampToValueAtTime(g, t + 0.006);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v).connect(b.f);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  const noise = (t: number, f: number, g: number, dur: number) => {
    const b = bus();
    if (!b || !hiss || g < 0.002) return;
    const s = b.c.createBufferSource(),
      h = b.c.createBiquadFilter(),
      v = b.c.createGain();
    s.buffer = hiss;
    h.type = "highpass";
    h.frequency.value = f;
    v.gain.setValueAtTime(g, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(h).connect(v).connect(b.f);
    s.start(t);
    s.stop(t + dur + 0.02);
  };
  return {
    setCut(v: number) {
      cut = clamp(v);
      if (filter && S.ctx) filter.frequency.setTargetAtTime(freq(), S.ctx.currentTime, 0.03);
    },
    /** How much the filter whistles at its edge. */
    setRes(v: number) {
      res = clamp(v);
      if (filter && S.ctx) filter.Q.setTargetAtTime(peak(), S.ctx.currentTime, 0.03);
    },
    /** How long the notes ring. */
    setLength(v: number) {
      length = 0.4 + clamp(v);
    },
    play(layer: number, n: number, t: number, g: number) {
      const st = n % 16,
        bar = Math.floor(n / 16) % 4;
      if (layer === 0) {
        osc(t, 150, "sine", 0.75 * g, 0.32, 44);
        noise(t, 1800, 0.08 * g, 0.02);
      }
      if (layer === 1) noise(t, 7500, (st % 4 === 2 ? 0.2 : 0.12) * g, st % 4 === 2 ? 0.13 : 0.045);
      if (layer === 2) {
        const f = hz(ROOTS[bar] + (st % 8 === 6 ? 12 : st % 8 === 3 ? 7 : 0));
        osc(t, f, "sawtooth", 0.22 * g, 0.26 * length);
        osc(t, f, "sine", 0.3 * g, 0.26 * length);
      }
      if (layer === 3)
        CHORDS[bar].forEach((c, i) => osc(t, hz(c) * (1 + i * 0.0015), "triangle", 0.12 * g, 0.42 * length));
      if (layer === 4) {
        osc(t, hz(LEAD[(st + bar * 3) % 16]), "square", 0.06 * g, 0.24 * length);
        osc(t, hz(LEAD[(st + bar * 3) % 16] + 12), "sine", 0.05 * g, 0.4 * length);
      }
    },
    pad(i: number) {
      const t = S.ctx?.currentTime ?? 0;
      [0, 7, 12].forEach((k) => osc(t, hz([57, 60, 64, 67][i] + k), "triangle", 0.22, 0.6));
      noise(t, 1200, 0.18, 0.09);
    },
    click(f = 900) {
      S.tone(f, { dur: 0.05, gain: 0.12, type: "square" });
    },
  };
}
