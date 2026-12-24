/* Copy Trading: a coin goes into one block, and its copies are in the next one. */
import * as THREE from "three";
import { PROJECT_FLOW } from "../../_shared/story";
import { C, ease, hump, pop, type Stage, type Workshop } from "../build";
import { boardModule } from "./module";

const SHARE = [0.5, 0.3, 0.2];
const TOP = 2.62; // upper side of the blocks
const WALLET = ["#e8402c", "#2450e0", "#12936a"];

function wallet(w: Workshop, color: string, size: number, name: string) {
  const g = w.group();
  const back = w.box(2.4 * size, 1.6 * size, 0.34 * size, w.mat(color, 0.55), 0.14);
  const flap = w.box(2.4 * size, 0.72 * size, 0.44 * size, w.mat(color, 0.4), 0.14);
  flap.position.y = 0.46 * size;
  const clasp = w.cylinder(0.15 * size, 0.1, w.metal(C.gold, 0.25), 24);
  clasp.rotation.x = Math.PI / 2;
  clasp.position.set(0.82 * size, 0.2 * size, 0.24 * size);
  g.add(back, flap, clasp);
  const t = w.words(name, 0.42 * Math.max(0.8, size), "#fff", 800);
  t.position.set(-0.1 * size, -0.36 * size, 0.18 * size + 0.01);
  g.add(t);
  return g;
}
function coin(w: Workshop, r: number, ringColor = "#d98a12") {
  const g = w.group();
  const d = w.cylinder(r, r * 0.26, w.metal("#ffc23a", 0.24), 48);
  d.rotation.x = Math.PI / 2;
  const rim = w.mesh(new THREE.TorusGeometry(r * 0.8, r * 0.06, 8, 48), w.metal(ringColor, 0.3));
  rim.position.z = r * 0.13;
  const s = r * 0.62;
  const mark = w.slab(s, s, 0.04, 0.05, w.metal(ringColor, 0.3), 0.01);
  mark.rotation.z = Math.PI / 4;
  mark.position.z = r * 0.13;
  g.add(d, rim, mark);
  return g;
}

export function copytradingStage(w: Workshop): Stage {
  const flow = PROJECT_FLOW.copytrading;
  const mod = boardModule(w, {
    width: 12.8,
    depth: 3.6,
    name: "Copy Trading",
    trace: "#d3921a",
    floor: "#b97c12",
    lid: "step",
    seed: 47,
  });
  const g = w.group(mod.group);
  mod.group.position.z = -1.8;

  // the chain
  const GAP = 3.9,
    SIZE = 1.18;
  const blocks = Array.from({ length: 4 }, (_, i) => {
    const b = w.group();
    const mt = new THREE.MeshStandardMaterial({
      color: C.ink,
      roughness: 0.3,
      emissive: "#12936a",
      emissiveIntensity: 0,
    });
    const c = w.box(2.1, 2.1, 2.1, mt, 0.24);
    const slot = w.box(1.3, 0.1, 0.42, w.mat("#05070d", 0.6), 0.04);
    slot.position.y = 1.03;
    b.add(c, slot);
    const face = w.print(1.5, 1.2, 0.14, 90, (k, W) => {
      for (let i = 0; i < 4; i++) {
        k.fillStyle = "#4a5f96";
        k.beginPath();
        k.roundRect(0, i * 28, W * (1 - (i % 3) * 0.2), 15, 7);
        k.fill();
      }
    });
    face.mesh.position.set(0, -0.1, 1.06);
    b.add(face.mesh);
    const l1 = w.mesh(new THREE.TorusGeometry(0.36, 0.11, 12, 32), w.metal("#ffffff", 0.22));
    l1.scale.x = 1.55;
    l1.position.x = GAP / 2 / SIZE;
    if (i < 3) b.add(l1);
    b.userData.mat = mt;
    g.add(b);
    return b;
  });

  const START = new THREE.Vector3(-4.3, 2.6, 2.9); // above the target wallet
  const target = wallet(w, "#7a55e0", 1.25, "Target");
  target.position.set(START.x, 1.2, START.z);
  target.rotation.set(-0.22, 0.18, 0);
  g.add(target);
  const copiers = SHARE.map((s, i) => {
    const size = 0.72 + s * 0.62;
    const c = wallet(w, WALLET[i], size, `Copier ${i + 1}`);
    c.position.set(0.45 + i * 2.5, 0.82 * size + 0.2, 3.0 - i * 0.12);
    c.rotation.set(-0.22, -0.06 - i * 0.05, 0);
    g.add(c);
    return c;
  });

  const lead = coin(w, 0.72);
  const swap = coin(w, 0.72, "#0d6a4c");
  (swap.children[0] as THREE.Mesh).material = w.metal("#4fd596", 0.26);
  const copies = SHARE.map((s) => {
    const c = coin(w, 0.34 + s * 0.52, "#0d6a4c");
    (c.children[0] as THREE.Mesh).material = w.metal("#4fd596", 0.26);
    g.add(c);
    return c;
  });
  g.add(lead, swap);

  const at = new THREE.Vector3(),
    to = new THREE.Vector3();
  return {
    group: g,
    look: [0.4, 2.15, 0.4],
    fit: [14.3, 8.6],
    fitPhone: [14.4, 9.4],
    yaw: -0.28,
    pitch: 0.42,
    beats: [1.5, 1.6, 1.6, 1.8],
    labels: [
      { text: flow[0].name, on: target, at: [-1.0, 0.95, 0], step: 0 },
      { text: flow[1].name, on: swap, at: [0.3, 0.75, 0], step: 1 },
      { text: flow[2].name, on: copiers[2], at: [0.6, 0.75, 0], step: 2 },
      { text: "Next block", on: blocks[3], at: [0.1, 2.15, 0], step: 3 },
      { text: "Block", on: blocks[2], at: [0, 2.15, 0], step: 0 },
    ],
    picks: [target, ...blocks],
    press: () => true,
    pose: (s, t, dt, near) => {
      mod.lid(near, dt);
      // block 2 takes the target's trade; block 3 is the next one and drops in later
      blocks.forEach((b, i) => {
        b.position.set((i - 2) * GAP - 0.2, 1.34, -1.8);
        const hot = i === 2 ? ease(s, 0.6, 0.9) : i === 3 ? ease(s, 3.5, 3.8) : 0;
        (b.userData.mat as THREE.MeshStandardMaterial).emissiveIntensity = hot * 0.75;
        const hop = i === 2 ? hump(s, 0.6, 0.95) : i === 3 ? hump(s, 3.5, 3.95) : 0;
        b.scale.set(1 + hop * 0.07, 1 - hop * 0.07, 1 + hop * 0.07).multiplyScalar(SIZE);
        if (i === 3) b.position.y += (1 - pop(s, 2.55, 3)) * 1.7;
        if (!i) b.visible = false; // it only held up the chain
      });
      const inB = blocks[2].position,
        outB = blocks[3].position;
      // the target's coin goes in
      const a = ease(s, 0.1, 0.65);
      to.set(inB.x, 2.7, inB.z);
      lead.position.lerpVectors(START, to, a);
      lead.position.y += hump(s, 0.1, 0.65) * 2 - ease(s, 0.6, 0.8) * 1.4;
      lead.rotation.y = a * Math.PI * 3;
      lead.visible = s < 0.82 || s > 2.5;
      lead.scale.setScalar(1);
      if (s > 2.5) {
        // once it is copied, the original stands on its block, and the copies on the next one
        const back = pop(s, 2.5, 2.9);
        lead.position.set(inB.x, TOP + 0.72 * back, inB.z + 0.3);
        lead.rotation.y = 0.25;
        lead.scale.setScalar(Math.max(0.001, back));
      }
      // it is read: what came out of the swap floats above the block
      const d = pop(s, 1, 1.5),
        part = ease(s, 1.95, 2.35);
      swap.visible = s > 1 && part < 0.95;
      swap.position.set(inB.x + 0.2, 2.6 + d * 1.35, inB.z + 0.6);
      swap.rotation.y = s * 5 + t * 0.4;
      swap.scale.setScalar(Math.max(0.001, d * 1.15 * (1 - part)));
      copies.forEach((c, i) => {
        const go = ease(s, 2 + i * 0.12, 2.6 + i * 0.12),
          up = ease(s, 3.02 + i * 0.1, 3.5 + i * 0.1);
        const p = copiers[i].position;
        c.visible = s > 2;
        at.set(inB.x + 0.2, 3.95, inB.z + 0.6);
        to.set(p.x, p.y + 1.35, p.z);
        c.position.lerpVectors(at, to, go);
        c.position.y += hump(s, 2 + i * 0.12, 2.6 + i * 0.12) * 0.9;
        to.set(outB.x + [-0.72, 0.36, 1.12][i], TOP + 0.34 + SHARE[i] * 0.52, outB.z + 0.3);
        c.position.lerp(to, up);
        c.position.y += hump(s, 3.02 + i * 0.1, 3.5 + i * 0.1) * 2.4;
        c.rotation.y = (go + up) * Math.PI * 2 + (1 - up) * Math.sin(t * 1.5 + i) * 0.3 + up * 0.2;
        copiers[i].scale.setScalar(1 + hump(s, 2.5 + i * 0.12, 2.85 + i * 0.12) * 0.12);
      });
    },
  };
}
