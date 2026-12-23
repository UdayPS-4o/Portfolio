import * as THREE from "three";
import { clamp, damp } from "../_shared/kit";
import { PERSON } from "../_shared/content";

/* The small stuff that makes the box worth a close look: the corner of the panel around the speaker, and one little
   machine in front of every cartridge. Both live in world units of the panel (x to the right, z towards the visitor). */

type Materials = Record<
  "body" | "cream" | "org" | "navy" | "rubber" | "steel" | "brass",
  THREE.MeshStandardMaterial
>;
export type Kit = {
  box: THREE.Group;
  M: Materials;
  std: (color: string, rough?: number, metal?: number) => THREE.MeshStandardMaterial;
  mesh: (
    g: THREE.BufferGeometry,
    m: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent?: THREE.Object3D,
  ) => THREE.Mesh;
  rb: (w: number, h: number, d: number, r?: number) => THREE.BufferGeometry;
  tag: (m: THREE.Object3D, kind: string, i?: number) => THREE.Object3D;
  paint: (
    w: number,
    h: number,
    f: (g: CanvasRenderingContext2D) => void,
  ) => { t: THREE.Texture; g: CanvasRenderingContext2D };
  dot: string;
};
export type Beat = {
  dt: number;
  /** position in sixteenth steps, always growing */ pos: number;
  moving: boolean;
  kick: number;
};

const SPK = { x: -14, z: -5.5 },
  LEDS = 48;
const AMBER = "#ffb22e",
  HOT = "#ffc247",
  PINK = "#ff9fb0",
  SKY = "#7fb2ff",
  ORANGE = "#ff6a2b";

/* ------------------------------------------------- around the speaker --- */

/** Punched holes in the corners the round speaker leaves free, printed on the panel texture. */
export function paintGrille(c: CanvasRenderingContext2D) {
  for (let row = 0; row < 30; row++)
    for (let k = 0; k < 29; k++) {
      const x = -21.15 + k * 0.52 + (row % 2) * 0.26,
        z = -13.15 + row * 0.5;
      if (x > -6.95 || Math.hypot(x - SPK.x, z - SPK.z) < 7.8) continue;
      if (Math.hypot(Math.abs(x) - 21.2, Math.abs(z) - 13.2) < 0.8) continue; // the corner screw
      if (x > -11 && z < -12.1) continue; // the name plate
      if (x < -18.9 && z > -0.55) continue; // the sound switch
      c.fillStyle = "rgba(150,175,255,.55)";
      c.beginPath();
      c.arc(x, z + 0.035, 0.155, 0, 7);
      c.fill();
      c.fillStyle = "#0b1140";
      c.beginPath();
      c.arc(x, z, 0.145, 0, 7);
      c.fill();
    }
}

/** A ring of 48 lamps that walks through the bar, a name plate, real screws and a switch for the sound. */
export function buildSpeakerCorner({ box, M, std, mesh, rb, tag, paint, dot }: Kit) {
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    one = new THREE.Vector3(1, 1, 1),
    p = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);
  const leds = new THREE.InstancedMesh(
    rb(0.2, 0.2, 0.46, 0.07),
    new THREE.MeshBasicMaterial({ color: "#ffffff" }),
    LEDS,
  );
  leds.frustumCulled = false;
  const off = new THREE.Color("#4a2a1c"),
    mark = new THREE.Color("#a35a22"),
    on = new THREE.Color("#ffd27a"),
    c = new THREE.Color();
  for (let i = 0; i < LEDS; i++) {
    const a = (i / LEDS) * Math.PI * 2;
    q.setFromAxisAngle(up, -a);
    p.set(SPK.x + Math.sin(a) * 7.2, 0.1, SPK.z - Math.cos(a) * 7.2);
    leds.setMatrixAt(i, m4.compose(p, q, one));
    leds.setColorAt(i, off);
  }
  box.add(leds);

  /* screws with a real slot, in the four corners of the box */
  const head = new THREE.CylinderGeometry(0.34, 0.38, 0.2, 24),
    slot = new THREE.BoxGeometry(0.5, 0.05, 0.09);
  [
    [-21.2, -13.2],
    [21.2, -13.2],
    [-21.2, 13.2],
    [21.2, 13.2],
  ].forEach(([x, z], i) => {
    mesh(head, M.steel, x, 0.1, z);
    mesh(slot, M.navy, x, 0.2, z).rotation.y = 0.5 + i * 0.7;
  });

  /* name plate */
  const plate = paint(512, 128, (g) => {
    g.fillStyle = "#f4e6d3";
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#111a4e";
    g.font = `84px ${dot}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(PERSON.handle, 256, 68);
  });
  mesh(rb(3.5, 0.16, 1, 0.07), M.steel, -8.95, 0.06, -12.75);
  const face = mesh(
    new THREE.PlaneGeometry(3.2, 0.8),
    new THREE.MeshStandardMaterial({ map: plate.t, roughness: 0.4 }),
    -8.95,
    0.15,
    -12.75,
  );
  face.rotation.x = -Math.PI / 2;
  face.castShadow = false;

  /* the sound switch: a rocker in a well, with its lamp */
  mesh(rb(1.9, 0.3, 1.5, 0.14), M.navy, -20.15, 0.06, 0.72);
  const rocker = mesh(rb(1.3, 0.62, 0.95, 0.16), M.org, -20.15, 0.3, 0.72);
  tag(rocker, "switch");
  const lampM = std("#4a2a1c", 0.4);
  lampM.emissive.set(AMBER);
  lampM.emissiveIntensity = 0;
  mesh(new THREE.SphereGeometry(0.17, 18, 12), lampM, -18.75, 0.1, 0.72);

  let last = -1;
  return ({ dt, pos, moving, kick }: Beat, kicks: boolean[], sound: boolean) => {
    const now = moving ? Math.floor(pos) & 15 : -1;
    if (now !== last || kick > 0.02) {
      last = now;
      for (let i = 0; i < LEDS; i++) {
        const s = Math.floor(i / 3);
        c.copy(kicks[s] ? mark : off);
        if (kicks[s]) c.lerp(on, Math.min(0.5, kick * 0.5));
        if (s === now) c.copy(on);
        else if (now >= 0 && s === ((now + 15) & 15)) c.lerp(on, 0.35); // a short tail
        leds.setColorAt(i, c);
      }
      leds.instanceColor!.needsUpdate = true;
    }
    rocker.rotation.z = damp(rocker.rotation.z, sound ? -0.2 : 0.2, 16, dt);
    lampM.emissiveIntensity = damp(lampM.emissiveIntensity, sound ? 1.4 : 0, 12, dt);
  };
}

/* ------------------------------------------- one machine per project --- */

/** Little machines on the shelf in front of the cartridges. Each one starts when its cartridge is in the slot. */
export function buildMachines({ box, M, std, mesh, rb, tag }: Kit, xs: number[]) {
  const Z = -0.72,
    m4 = new THREE.Matrix4(),
    white = "#ffffff";
  const many = (g: THREE.BufferGeometry, n: number, color: (i: number) => string, i: number) => {
    const e = new THREE.InstancedMesh(g, std(white, 0.45), n);
    e.castShadow = e.receiveShadow = true;
    e.frustumCulled = false;
    const c = new THREE.Color();
    for (let k = 0; k < n; k++) {
      e.setMatrixAt(k, m4.makeTranslation(xs[i], 0, Z));
      e.setColorAt(k, c.set(color(k)));
    }
    box.add(e);
    tag(e, "machine", i);
    return e;
  };
  xs.forEach((x, i) =>
    tag(mesh(rb(2.95, 0.26, 1.72, 0.12), i % 2 ? M.cream : M.navy, x, 0.08, Z), "machine", i),
  );

  /* Field Ops: the old desktop computer stays as it is, a phone talks to it */
  const f = xs[0];
  tag(mesh(rb(1.15, 0.9, 0.85, 0.1), M.cream, f - 0.75, 0.72, Z - 0.1), "machine", 0);
  const crt = std("#170c08", 0.3);
  crt.emissive.set(AMBER);
  mesh(rb(0.82, 0.56, 0.06, 0.03), crt, f - 0.75, 0.76, Z + 0.34);
  mesh(rb(1.15, 0.1, 0.4, 0.04), M.steel, f - 0.75, 0.26, Z + 0.62);
  const phone = mesh(rb(0.5, 0.95, 0.1, 0.05), M.org, f + 0.95, 0.72, Z + 0.1);
  phone.rotation.set(-0.25, -0.3, 0);
  mesh(rb(0.4, 0.76, 0.04, 0.02), crt, 0, 0.02, 0.05, phone);
  const mails = many(rb(0.17, 0.17, 0.17, 0.05), 4, (k) => (k % 2 ? HOT : SKY), 0);

  /* EHR: a month of appointment keys, booked one after the other */
  const days = many(rb(0.36, 0.3, 0.4, 0.07), 18, () => "#dfe6ff", 1);
  const free = new THREE.Color("#fff6e6"),
    booked = new THREE.Color(ORANGE),
    c = new THREE.Color();

  /* Checkout: parcels shoot through the gate */
  const g = xs[2];
  mesh(rb(2.7, 0.1, 0.72, 0.04), M.rubber, g, 0.25, Z);
  for (const z of [-0.52, 0.52]) tag(mesh(rb(0.2, 1.1, 0.16, 0.05), M.org, g, 0.72, Z + z), "machine", 2);
  tag(mesh(rb(0.3, 0.2, 1.24, 0.07), M.org, g, 1.3, Z), "machine", 2);
  const parcels = many(rb(0.42, 0.4, 0.46, 0.05), 5, (k) => [HOT, PINK, SKY, HOT, "#fff1dc"][k], 2);

  /* Ticketing: fifty sessions, one controller */
  const pins = many(
    new THREE.CylinderGeometry(0.085, 0.1, 0.36, 12),
    50,
    (k) => (k % 10 < 5 ? SKY : "#fff1dc"),
    3,
  );
  const boss = mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.3, 28), M.org, xs[3] + 1.12, 0.32, Z);
  tag(boss, "machine", 3);

  /* Copy Trading: one row of blocks, and a second row that does the same one beat later */
  const y = xs[4];
  for (const z of [-0.4, 0.4]) mesh(rb(2.7, 0.08, 0.14, 0.03), M.brass, y, 0.24, Z + z);
  const blocks = many(rb(0.4, 0.4, 0.4, 0.08), 12, (k) => (k < 6 ? ORANGE : "#5d86ff"), 4);

  const awake = [0, 0, 0, 0, 0],
    burst = [0, 0, 0, 0, 0],
    clock = [0, 0, 0, 0, 0];
  const bump = (p: number) => (p > 0 && p < 1 ? Math.sin(p * Math.PI) : 0);
  return {
    burst(i: number) {
      burst[i] = 1;
    },
    energy: () => [...burst],
    /** `slotted` runs from 0 (cartridge out) to 1 (in). `near` skips the machines nobody can see. */
    update({ dt, moving }: Beat, tempo: number, slotted: (i: number) => number, near: boolean) {
      for (let i = 0; i < 5; i++) {
        awake[i] = damp(awake[i], clamp(slotted(i)), 6, dt);
        burst[i] = Math.max(0, burst[i] - dt * 0.7);
        if (moving || burst[i] > 0) clock[i] += ((dt * tempo) / 60) * (awake[i] + burst[i] * 3);
      }
      if (!near) return;
      crt.emissiveIntensity = 0.25 + awake[0] * 0.65 + bump((clock[0] * 2) % 1) * awake[0] * 0.25;
      for (let k = 0; k < 4; k++) {
        const t = (clock[0] * 0.35 + k / 4) % 1,
          s = k % 2 ? t : 1 - t; // two each way
        m4.makeTranslation(f - 0.35 + s * 1.2, 0.95 + bump(s) * 0.62, Z + 0.05 + (k % 2 ? 0.16 : -0.16));
        mails.setMatrixAt(k, m4);
      }
      mails.instanceMatrix.needsUpdate = true;

      const day = Math.floor(clock[1] * 2),
        inDay = (clock[1] * 2) % 1;
      for (let k = 0; k < 18; k++) {
        const order = (k * 7) % 18,
          full = order < day % 19,
          press = order === (day % 19) - 1 ? bump(inDay) : 0;
        m4.makeTranslation(
          xs[1] - 1.1 + (k % 6) * 0.44,
          0.33 - press * 0.12 + burst[1] * 0.12,
          Z - 0.5 + Math.floor(k / 6) * 0.5,
        );
        days.setMatrixAt(k, m4);
        days.setColorAt(k, c.copy(full ? booked : free));
      }
      days.instanceMatrix.needsUpdate = true;
      days.instanceColor!.needsUpdate = true;

      for (let k = 0; k < 5; k++) {
        const t = (clock[2] * 0.6 + k / 5) % 1,
          e = t < 0.5 ? t * 0.7 : 0.35 + (t - 0.5) * 1.3; // faster once through the gate
        parcels.setMatrixAt(k, m4.makeTranslation(g - 1.15 + e * 2.3, 0.5 + bump(t * 3 - 1.4) * 0.12, Z));
      }
      parcels.instanceMatrix.needsUpdate = true;

      for (let k = 0; k < 50; k++) {
        const cx = k % 10,
          cz = Math.floor(k / 10),
          w = Math.sin(clock[3] * 3.4 - (9 - cx) * 0.55 - Math.abs(cz - 2) * 0.35);
        m4.makeTranslation(
          xs[3] - 1.32 + cx * 0.225,
          0.32 + Math.max(0, w) * 0.26 * awake[3] + burst[3] * 0.25,
          Z - 0.6 + cz * 0.3,
        );
        pins.setMatrixAt(k, m4);
      }
      pins.instanceMatrix.needsUpdate = true;
      boss.position.y = 0.32 - Math.max(0, Math.sin(clock[3] * 3.4)) * 0.1 * awake[3];

      const beat = clock[4] % 8;
      for (let k = 0; k < 12; k++) {
        const col = k % 6,
          late = k < 6 ? 0 : 1;
        const hop = bump(beat - late - col) * 0.52;
        blocks.setMatrixAt(k, m4.makeTranslation(y - 1.13 + col * 0.45, 0.48 + hop, Z + (late ? 0.4 : -0.4)));
      }
      blocks.instanceMatrix.needsUpdate = true;
    },
  };
}
