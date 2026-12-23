/* Contact: the machine prints a receipt with every way to reach him and the time in Indore right now. */
import * as THREE from "three";
import { PERSON, PROJECTS, ROLES } from "../../../_shared/content";
import { damp, smooth } from "../../../_shared/kit";
import { INK } from "../kit";
import type { Machine } from "../machine";
import type { Ctx, StageSet } from "../types";

const W = 2.75, LEN = 8.6, SEG = 60;

export function indoreTime(seconds = true) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: PERSON.timeZone, hour: "2-digit", minute: "2-digit", ...(seconds ? { second: "2-digit" } : {}) }).format(new Date());
}

export function createReceipt({ kit, sound, step }: Ctx, machine: Machine): StageSet {
  const { words, texture, keep } = kit;
  const group = new THREE.Group();
  const PXW = 640, PXH = Math.round((PXW * LEN) / W);
  const paint = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = "#f7f2e6";
    c.fillRect(0, 0, w, h);
    const mid = w / 2, dash = (y: number) => { c.strokeStyle = INK; c.lineWidth = 4; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(36, y); c.lineTo(w - 36, y); c.stroke(); c.setLineDash([]); };
    let y = 90;
    words(c, "CONTACT", mid, y, 104, "#e2301f", { align: "center", max: w - 80 });
    y += 100;
    words(c, "Uday Pratap Singh Parihar", mid, y, 44, INK, { align: "center", body: true, max: w - 70 });
    y += 58; dash(y); y += 62;
    for (const [k, v] of [["Email", PERSON.email], ["Phone", PERSON.phone], ["GitHub", PERSON.githubLabel.split("/")[1]], ["LinkedIn", "in/uday-ps"]]) {
      words(c, k, 40, y, 40, "#6b5f55", { body: true });
      words(c, v, w - 40, y, 54, INK, { align: "right", body: true, max: w - 230 });
      y += 88;
    }
    dash(y - 14); y += 68;
    words(c, "Indore", 40, y, 54, INK, { body: true });
    words(c, indoreTime(false), w - 40, y, 112, INK, { align: "right" });
    y += 88; dash(y); y += 62;
    for (const r of [...ROLES.map((r) => r.company), ...PROJECTS.map((p) => p.short)]) {
      words(c, r, 40, y, 48, INK, { body: true });
      words(c, "1 ×", w - 40, y, 48, INK, { body: true, align: "right" });
      y += 68;
    }
    dash(y); y += 70;
    words(c, "Open to remote", mid, y, 60, "#e2301f", { align: "center" });
    words(c, "contract or full-time", mid, y + 74, 50, INK, { align: "center", body: true });
  };
  const tex = texture(PXW, PXH, paint);
  const geo = keep(new THREE.PlaneGeometry(W, LEN, 1, SEG));
  const paper = new THREE.Mesh(geo, keep(new THREE.MeshStandardMaterial({ map: tex.tex, roughness: 0.7, side: THREE.DoubleSide })));
  paper.castShadow = paper.receiveShadow = true;
  paper.frustumCulled = false;
  paper.position.set(machine.px, 0, 0);
  paper.userData.act = () => act();
  group.add(paper);

  let out = 0, want = 1, taken = 0, clock = "", wave = 0;
  const p = geo.attributes.position;
  const y0 = machine.slotY + 0.16;
  /** The way of the paper: out of the slot, forward and down, then flat on a slope towards the visitor. */
  const at = (s: number, v: { y: number; z: number }) => {
    const bend = 0.9;
    if (s < bend) { const a = (s / bend) * 1.12; v.z = 0.15 + Math.sin(a) * 0.95; v.y = y0 - (1 - Math.cos(a)) * 0.95; return; }
    const k = s - bend, sy = y0 - (1 - Math.cos(1.12)) * 0.95, sz = 0.15 + Math.sin(1.12) * 0.95;
    const run = (sy - 0.12) / Math.sin(0.72);
    if (k < run) { v.y = sy - k * Math.sin(0.72); v.z = sz + k * Math.cos(0.72); return; }
    v.y = 0.12 + Math.sin((k - run) * 1.6) * 0.05; v.z = sz + run * Math.cos(0.72) + (k - run);
  };
  const v = { y: 0, z: 0 };
  const lay = (t: number) => {
    const len = LEN * out;
    for (let i = 0; i <= SEG; i++) {
      // the foot of the print leaves the slot first and travels furthest; the rest still waits inside
      const s = Math.max(0.02, (i / SEG) * LEN - LEN + len);
      at(s, v);
      for (let k = 0; k < 2; k++) {
        const n = i * 2 + k;
        p.setY(n, v.y + taken * (3 + i * 0.05) + Math.sin(i * 0.3 + t * 2) * 0.03 * Math.min(1, wave));
        p.setZ(n, v.z + taken * 5);
      }
    }
    p.needsUpdate = true;
    geo.computeVertexNormals();
  };
  const act = () => {
    if (taken > 0) return;
    taken = 0.001;
    step(1);
    sound.noise({ dur: 0.25, freq: 3000, gain: 0.3 });
  };
  lay(0);
  return {
    group,
    pose: { at: [machine.px - 0.1, 2.7, 3.7], az: 0.22, el: 0.58, w: 7, h: 9.1, phone: { w: 7, h: 9, at: [machine.px, 2.7, 3.7], el: 0.6, az: 0.2 } },
    unfold(k) { want = k > 0.4 ? 1 : 0; group.visible = k > 0.01 || out > 0.02; },
    act,
    update(dt, t) {
      wave = 0.5 + 0.5 * Math.sin(t);
      if (taken > 0) {
        taken += dt * 1.1;
        paper.rotation.z = smooth(taken) * 0.3;
        if (taken > 1) { taken = 0; out = 0; paper.rotation.z = 0; step(0); }
      }
      out = out < want ? Math.min(want, out + dt * 1.3) : damp(out, want, 5, dt);
      const now = indoreTime(false);
      if (now !== clock) { clock = now; tex.repaint(); }
      lay(t);
    },
  };
}
