import * as THREE from "three";
import { rng, smooth } from "../../../_shared/kit";
import { ITEM } from "../crowd";
import { C, place, type Build } from "../kit";
import { formation, paint } from "../shapes";
import { bump } from "./motion";

const BLOCKS = 5,
  BEAT = 1.5,
  SIZES = [16, 36, 64, 100];
const WHITE = new THREE.Color("#ffffff");
/** A leader steps from block to block. Four groups of different size make the same step one block later. */
export const copyTrading: Build = (kit, root) => {
  const az = -0.42,
    r = rng(111),
    total = SIZES.reduce((a, b) => a + b, 0),
    crowd = formation(1 + total);
  const gap = 11.4,
    colors = [C.cobalt, C.leaf, C.coral, C.ink],
    laneZ = [4.5, -3.2, -12, -22.6],
    laneD = [5.2, 6.4, 8.2, 10],
    leaderZ = 14.5;
  const tiles: {
    m: THREE.Mesh;
    mat: THREE.MeshStandardMaterial;
    lane: number;
    b: number;
    on: THREE.Color;
    off: THREE.Color;
  }[] = [];
  const tile = (lane: number, b: number, z: number, d: number, color: string) => {
    const m = kit.slab(kit.rrect(9.6, d, 1), 1.3, C.white, 0.2),
      mat = kit.keep(
        new THREE.MeshStandardMaterial({ color: C.white, roughness: 0.55, envMapIntensity: 0.35 }),
      );
    m.material = mat;
    m.position.set((b - (BLOCKS - 1) / 2) * gap, 0, z);
    root.add(m);
    tiles.push({
      m,
      mat,
      lane,
      b,
      on: new THREE.Color(color),
      off: new THREE.Color(color).lerp(WHITE, 0.72),
    });
    if (b) {
      const link = kit.block(2.6, 0.5, 1.1, C.navy, 0.12);
      link.position.set(m.position.x - gap / 2, 0.5, z);
      root.add(link);
    }
  };
  for (let b = 0; b < BLOCKS; b++) {
    tile(-1, b, leaderZ, 7.6, C.butter);
    laneZ.forEach((z, i) => tile(i, b, z, laneD[i], ["#8fa6ff", "#7fdcab", "#ff9d88", "#a5a3cf"][i]));
    const n = kit.word(b ? `Block +${b}` : "Block", kit.portrait ? 2.6 : 2, C.ink);
    n.position.set((b - (BLOCKS - 1) / 2) * gap, 0.06, leaderZ + 6);
    root.add(n);
  }
  // the two signs walk along with the people they name
  const target = kit.sign("Target wallet", { bg: C.tomato, fg: C.white, size: 1.9, post: 5.2 }),
    copiers = kit.sign("Copier wallets", { bg: C.cobalt, fg: C.white, size: 1.9, post: 5.6 });
  root.add(place(target, 0, null, leaderZ - 1.6, az), place(copiers, 0, null, -27.4, az));
  crowd.s.fill(1.22);
  paint(crowd, 0, C.tomato);
  crowd.s[0] = 4;
  const lane: number[] = [],
    off: [number, number][] = [];
  SIZES.forEach((n, i) => {
    const side = Math.sqrt(n);
    for (let q = 0; q < n; q++) {
      lane.push(i);
      off.push([
        ((q % side) - (side - 1) / 2) * 0.92 + (r() - 0.5) * 0.1,
        (Math.floor(q / side) - (side - 1) / 2) * 0.92,
      ]);
      paint(crowd, lane.length, colors[i]);
    }
  });
  // there and back again: 0 1 2 3 4 3 2 1
  const block = (beat: number) => {
    const c = ((beat % (BLOCKS * 2 - 2)) + BLOCKS * 2 - 2) % (BLOCKS * 2 - 2);
    return c < BLOCKS ? c : BLOCKS * 2 - 2 - c;
  };
  const xOf = (b: number) => (b - (BLOCKS - 1) / 2) * gap;
  let clock = 0,
    rush = 0;
  return {
    crowd,
    cam: { at: [-1.4, 2.4, -3.4], az, el: 0.76, w: 78, h: 57 },
    rogue: { reach: 40, z: 24 },
    update({ dt, t }) {
      rush = Math.max(0, rush - dt);
      clock += dt * (rush > 0 ? 1.7 : 1);
      const beat = Math.floor(clock / BEAT),
        f = (clock / BEAT) % 1,
        step = (n: number, late: number) => {
          const u = smooth((f - late) / 0.42);
          return {
            x: xOf(block(n - 1)) + (xOf(block(n)) - xOf(block(n - 1))) * u,
            hop: bump((f - late) / 0.42),
          };
        };
      const lead = step(beat, 0);
      crowd.x[0] = lead.x;
      crowd.z[0] = leaderZ;
      crowd.y[0] = 1.3 + lead.hop * 2.2;
      crowd.arm[0] = f > 0.4 && f < 0.85 ? 1 : 0;
      crowd.item[0] = crowd.arm[0] ? ITEM.order : 0;
      crowd.r[0] = (block(beat) >= block(beat - 1) ? 1 : -1) * 1.2;
      target.position.set(lead.x, 1.3 + lead.hop * 1.6, leaderZ - 1.8);
      const last = step(beat - 1, 0.24);
      copiers.position.set(last.x, 1.3 + last.hop, -26.6);
      for (let q = 0; q < total; q++) {
        const k = q + 1,
          i = lane[q],
          s = step(beat - 1, 0.04 + i * 0.05);
        crowd.x[k] = s.x + off[q][0];
        crowd.z[k] = laneZ[i] + off[q][1];
        crowd.y[k] = 1.3 + s.hop * 1.3;
        crowd.arm[k] = f > 0.5 && f < 0.95 ? 1 : 0;
        crowd.item[k] = crowd.arm[k] && q % 4 === 0 ? ITEM.order : 0;
        crowd.r[k] = (block(beat - 1) >= block(beat - 2) ? 1 : -1) * 1.2;
      }
      for (const x of tiles) {
        const lit = x.b === block(x.lane < 0 ? beat : beat - 1) && f > 0.34;
        x.mat.color.lerp(lit ? x.on : x.off, 1 - Math.exp(-10 * dt));
        x.m.position.y = lit ? -0.22 * bump((f - 0.34) / 0.3) : 0;
      }
      void t;
    },
    act() {
      rush = 6;
      clock = (Math.floor(clock / BEAT) + 1) * BEAT;
      return "The target trades. Every copier lands one block later.";
    },
    who: (k) =>
      k === 0
        ? "The target wallet. Everyone copies this one."
        : `Copier wallet ${lane[k - 1] + 1}, with its own allocation.`,
  };
};
