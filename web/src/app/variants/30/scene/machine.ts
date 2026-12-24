/* A vending machine: rounded shell with a window cut into it, lit shelves with coils, a touch panel and a hatch. */
import * as THREE from "three";
import { damp, isTouch } from "../../_shared/kit";
import type { Kit } from "./kit";

export type Slot = { x: number; pack: THREE.Object3D; scale?: number; tag: string };
export type Row = { y: number; title: string; slots: Slot[]; big?: boolean };
export type MachineOptions = {
  w: number;
  h: number;
  d: number;
  color: string;
  dark: string;
  trim: string;
  header: string;
  headerColor: string;
  /** height of the letters, as a part of the header (default 0.56) */ headerSize?: number;
  /** height of the touch panel, as a part of its width (default 1.25) */ screen?: number;
  /** window: left, right, bottom, top (from the middle of the foot) */ win: [number, number, number, number];
  rows: Row[];
  keys: { label: string; color: string }[];
};

const roundedRect = (
  p: THREE.Path | THREE.Shape,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  r: number,
) => {
  p.moveTo(x0 + r, y0);
  p.lineTo(x1 - r, y0);
  p.quadraticCurveTo(x1, y0, x1, y0 + r);
  p.lineTo(x1, y1 - r);
  p.quadraticCurveTo(x1, y1, x1 - r, y1);
  p.lineTo(x0 + r, y1);
  p.quadraticCurveTo(x0, y1, x0, y1 - r);
  p.lineTo(x0, y0 + r);
  p.quadraticCurveTo(x0, y0, x0 + r, y0);
  return p;
};

export function createMachine(kit: Kit, o: MachineOptions) {
  const { mat, mesh, box, print, keep, words } = kit;
  const { w, h, d } = o,
    [l, r, b, top] = o.win;
  const group = new THREE.Group(),
    paint = mat(o.color, 0.28, 0.05, { envMapIntensity: 1.1 }),
    dark = mat(o.dark, 0.4);
  const foot = 0.5,
    hatch: [number, number, number, number] = [l + 0.3, r - 0.3, 1.25, 3.1];

  // the shell
  const s = new THREE.Shape();
  roundedRect(s, -w / 2, foot, w / 2, h, 1.1);
  s.holes = [
    roundedRect(new THREE.Path(), l, b, r, top, 0.4) as THREE.Path,
    roundedRect(new THREE.Path(), hatch[0], hatch[2], hatch[1], hatch[3], 0.35) as THREE.Path,
  ];
  const shell = keep(
    new THREE.ExtrudeGeometry(s, {
      depth: d - 0.5,
      bevelEnabled: true,
      bevelThickness: 0.25,
      bevelSize: 0.22,
      bevelOffset: -0.22,
      bevelSegments: 5,
      curveSegments: 10,
    }),
  );
  shell.translate(0, 0, -d + 0.25);
  group.add(mesh(shell, paint));
  group.add(box(w - 1.2, foot, d - 1, dark, 0, 0, -d / 2, 0.05));
  // a pale trim around the window and a stripe across the foot
  const f = new THREE.Shape();
  roundedRect(f, l - 0.22, b - 0.22, r + 0.22, top + 0.22, 0.6);
  f.holes = [roundedRect(new THREE.Path(), l, b, r, top, 0.4) as THREE.Path];
  const frame = keep(
    new THREE.ExtrudeGeometry(f, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
  );
  group.add(mesh(frame, mat(o.trim, 0.3), 0, 0, 0.02));

  // inside: a white, lit box
  const ww = r - l,
    wh = top - b,
    cx = (l + r) / 2;
  const glow = mat("#ffffff", 0.7, 0, { emissive: "#fff4e0", emissiveIntensity: 0.42 });
  const back = mesh(kit.boxGeo(ww + 0.6, wh + 0.6, 0.2, 0), glow, cx, (b + top) / 2, -d + 1.1);
  back.castShadow = false;
  group.add(back);
  for (const x of [l - 0.05, r + 0.05])
    group.add(mesh(kit.boxGeo(0.2, wh, d - 1.3, 0), glow, x, (b + top) / 2, -d / 2 + 0.1));
  group.add(mesh(kit.boxGeo(ww, 0.2, d - 1.3, 0), glow, cx, top + 0.05, -d / 2 + 0.1));
  group.add(mesh(kit.boxGeo(ww + 0.5, 0.2, d - 1.3, 0), mat("#f3ead9", 0.6), cx, b - 0.05, -d / 2 + 0.1));
  const lamp = mesh(
    kit.boxGeo(ww - 0.6, 0.14, 0.3, 0.05),
    keep(new THREE.MeshBasicMaterial({ color: "#fffdf4" })),
    cx,
    top - 0.16,
    -0.6,
  );
  lamp.castShadow = false;
  group.add(lamp);

  // shelves, coils, price rail, packs
  const turns = Array.from({ length: 81 }, (_, i) => {
    const a = (i / 80) * Math.PI * 2 * 5;
    return new THREE.Vector3(Math.cos(a) * 0.62, 0.62 + Math.sin(a) * 0.6, (-i / 80) * 3);
  });
  const coil = keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(turns), 110, 0.035, 5));
  const steel = mat("#c4ccd6", 0.22, 0.9);
  const front = -0.6;
  const packs: {
    obj: THREE.Object3D;
    home: THREE.Vector3;
    tilt: number;
    v: number;
    coil: THREE.Object3D;
    tag: string;
  }[] = [];
  const signs: THREE.Mesh[] = [];
  for (const row of o.rows) {
    group.add(box(ww, 0.14, d - 2.2, mat("#ffffff", 0.4), cx, row.y - 0.14, -d / 2 + 0.05, 0.04));
    const railH = row.big ? 1.15 : 0.56;
    group.add(
      box(
        ww,
        railH,
        0.12,
        mat(row.big ? o.color : o.trim, 0.35),
        cx,
        row.y - railH + 0.02,
        front + 0.24,
        0.05,
      ),
    );
    if (!row.big) {
      const sign = print(
        Math.min(ww * 0.9, 5.4),
        0.5,
        (c, W, H) => words(c, row.title, W / 2, H * 0.54, H * 0.82, o.dark, { align: "center", max: W }),
        130,
        false,
      ).mesh;
      sign.position.set(cx, row.y - railH / 2 + 0.02, front + 0.32);
      group.add(sign);
      signs.push(sign);
    }
    for (const slot of row.slots) {
      const spring = mesh(coil, steel, cx + slot.x, row.y, front - 0.1);
      spring.castShadow = false;
      if (slot.scale) spring.scale.setScalar(Math.max(0.7, slot.scale));
      group.add(spring);
      slot.pack.position.set(cx + slot.x, row.y, front - 0.35);
      if (slot.scale) slot.pack.scale.setScalar(slot.scale);
      group.add(slot.pack);
      packs.push({
        obj: slot.pack,
        home: slot.pack.position.clone(),
        tilt: 0,
        v: 0,
        coil: spring,
        tag: slot.tag,
      });
    }
  }

  // the glass: only its reflections are drawn
  const glass = new THREE.Mesh(
    kit.boxGeo(ww + 0.1, wh + 0.1, 0.05, 0),
    keep(
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.04,
        metalness: 0,
        transparent: true,
        opacity: 0.07,
        envMapIntensity: 2.4,
        depthWrite: false,
      }),
    ),
  );
  glass.position.set(cx, (b + top) / 2, -0.06);
  glass.renderOrder = 4;
  group.add(glass);
  const shineTex = kit.texture(256, 256, (c, W, H) => {
    c.fillStyle = "rgba(255,255,255,.22)";
    c.beginPath();
    c.moveTo(W * 0.62, 0);
    c.lineTo(W * 0.86, 0);
    c.lineTo(W * 0.4, H);
    c.lineTo(W * 0.16, H);
    c.fill();
    c.beginPath();
    c.moveTo(W * 0.92, 0);
    c.lineTo(W * 0.96, 0);
    c.lineTo(W * 0.5, H);
    c.lineTo(W * 0.46, H);
    c.fill();
  });
  const shine = new THREE.Mesh(
    keep(new THREE.PlaneGeometry(ww, wh)),
    keep(new THREE.MeshBasicMaterial({ map: shineTex.tex, transparent: true, depthWrite: false })),
  );
  shine.position.set(cx, (b + top) / 2, 0);
  shine.renderOrder = 5;
  glass.raycast = shine.raycast = () => {}; // presses go through the glass to the packs
  group.add(shine);

  // header: a light box with the name on it
  const headH = h - top - 0.9;
  const head = box(w - 1.3, headH, 0.3, mat(o.trim, 0.35), 0, top + 0.5, 0.1, 0.25);
  group.add(head);
  const letterH = headH * (o.headerSize ?? 0.56);
  const title = kit.letters(o.header, letterH, o.headerSize ? 0.5 : 0.22, mat(o.headerColor, 0.3));
  const fit = Math.min(1, (w - 2.1) / title.userData.width);
  title.scale.setScalar(fit);
  title.position.set(0, top + 0.5 + (headH - letterH * fit) / 2, 0.26);
  group.add(title);

  // hatch with a flap, and the panel with flat square keys
  group.add(
    mesh(
      kit.boxGeo(hatch[1] - hatch[0] + 0.4, hatch[3] - hatch[2] + 0.4, 0.2, 0),
      mat("#2a1a22", 0.8),
      (hatch[0] + hatch[1]) / 2,
      (hatch[2] + hatch[3]) / 2,
      -2.6,
    ),
  );
  const flap = new THREE.Group();
  flap.position.set((hatch[0] + hatch[1]) / 2, hatch[3] - 0.05, -0.1);
  const flapFace = box(
    hatch[1] - hatch[0] - 0.12,
    hatch[3] - hatch[2] - 0.12,
    0.12,
    dark,
    0,
    -(hatch[3] - hatch[2]) + 0.08,
    0,
    0.2,
  );
  const push = print(
    2.2,
    0.6,
    (c, W, H) => words(c, "PUSH", W / 2, H * 0.55, H * 0.8, o.trim, { align: "center" }),
    100,
  ).mesh;
  push.position.set(0, -(hatch[3] - hatch[2]) / 2, 0.08);
  flap.add(flapFace, push);
  group.add(flap);

  const px = (r + w / 2) / 2 + 0.1,
    pw = w / 2 - r - 0.75,
    sh = pw * (o.screen ?? 1.25);
  const screen = print(pw, sh, (c, W, H) => paintPanel(kit, c, W, H), 150, false);
  const screenY = top - sh / 2 - pw * 0.075;
  group.add(box(pw + 0.24, sh + 0.24, 0.16, mat("#1b1a2e", 0.3), px, screenY - sh / 2 - 0.12, 0.02, 0.16));
  screen.mesh.position.set(px, screenY, 0.12);
  group.add(screen.mesh);
  const keys = o.keys.map((k, i) => {
    const n = o.keys.length,
      gap = o.screen ? 0.3 : 0.62,
      kh = Math.min(0.62, (screenY - sh / 2 - gap - b) / n - 0.14);
    const key = new THREE.Group();
    key.position.set(px, screenY - sh / 2 - gap - (i + 0.5) * (kh + 0.14), 0.02);
    key.add(box(pw, kh, 0.26, k.color, 0, -kh / 2, 0.02, 0.1));
    const face = print(
      pw * 0.94,
      kh * 0.9,
      (c, W, H) =>
        words(c, k.label, W / 2, H * 0.54, H * 0.56, "#1b1a2e", { align: "center", max: W * 0.94 }),
      170,
    ).mesh;
    face.position.z = 0.16;
    key.add(face);
    group.add(key);
    return key;
  });
  // the slot the receipt comes out of
  const slotY = b - 0.6;
  group.add(box(pw, 0.34, 0.2, mat("#1b1a2e", 0.35), px, slotY, 0.04, 0.08));

  let shake = 0,
    shakeV = 0,
    flapV = 0;
  return {
    group,
    packs,
    keys,
    title,
    flap,
    screen,
    px,
    pw,
    slotY,
    hatch: new THREE.Vector3((hatch[0] + hatch[1]) / 2, hatch[2], 0.2),
    bump(power = 1) {
      shakeV += 2.4 * power;
      for (const p of packs) p.v += (Math.random() - 0.5) * 7 * power;
    },
    nudge(i: number) {
      packs[i].v += 5;
    },
    push() {
      flapV = -9;
    },
    update(dt: number) {
      shakeV += (-150 * shake - 7 * shakeV) * dt;
      shake += shakeV * dt;
      group.rotation.z = shake * 0.09;
      for (const p of packs) {
        p.v += (-130 * p.tilt - 5 * p.v) * dt;
        p.tilt += p.v * dt;
        p.obj.rotation.z = p.tilt;
      }
      flapV += (-90 * flap.rotation.x - 6 * flapV) * dt;
      flap.rotation.x = Math.min(0.02, flap.rotation.x + flapV * dt);
      for (const k of keys) k.position.z = damp(k.position.z, 0.02, 10, dt);
    },
  };
}
export type Machine = ReturnType<typeof createMachine>;

export function paintPanel(kit: Kit, c: CanvasRenderingContext2D, W: number, H: number) {
  kit.round(c, 0, 0, W, H, 18, "#fff6dc");
  const finger = isTouch() ? "Tap" : "Press",
    wide = W > H * 1.3;
  kit.words(c, finger, W / 2, H * (wide ? 0.27 : 0.24), W * (wide ? 0.15 : 0.19), "#1b1a2e", {
    align: "center",
  });
  kit.words(c, "a pack", W / 2, H * (wide ? 0.62 : 0.46), W * (wide ? 0.15 : 0.19), "#e2301f", {
    align: "center",
    max: W * 0.9,
  });
  if (wide) return;
  c.fillStyle = "#1b1a2e";
  c.beginPath();
  c.moveTo(W * 0.62, H * 0.64);
  c.lineTo(W * 0.62, H * 0.88);
  c.lineTo(W * 0.36, H * 0.76); // towards the window
  c.fill();
}
