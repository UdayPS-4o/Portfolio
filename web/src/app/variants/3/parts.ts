import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PERSON, PROJECTS, SKILLS } from "../_shared/content";
import { isTouch, rng } from "../_shared/kit";
import { CHIPS } from "./stops";
import { SH, SW, rr } from "./screen";

export type Pick =
  { kind: "screw" | "cell" | "can" | "skill"; i: number } | { kind: "screen" | "connector" | "button" };

const W = 3.1,
  H = 6.5,
  R = 0.52;
export const SCREW_POS: [number, number][] = [
  [-1.24, 2.93],
  [1.24, 2.93],
  [1.24, -2.93],
  [-1.24, -2.93],
];

export function rrShape(
  w: number,
  h: number,
  r: number,
  S: typeof THREE.Shape | typeof THREE.Path = THREE.Shape,
) {
  const s = new S();
  const x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s as THREE.Shape;
}
const hole = (x: number, y: number, r: number) => {
  const p = new THREE.Path();
  p.absarc(x, y, r, 0, Math.PI * 2, true);
  return p;
};
function flatUV(g: THREE.BufferGeometry, w: number, h: number) {
  const p = g.attributes.position,
    uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = p.getX(i) / w + 0.5;
    uv[i * 2 + 1] = p.getY(i) / h + 0.5;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const c = cv.getContext("2d")!;
  draw(c);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
const extr = (s: THREE.Shape, depth: number, bevel: number, curve = 14) =>
  new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 4,
    curveSegments: curve,
  });
const cap = (m: THREE.Mesh, cast = true, recv = true) => {
  m.castShadow = cast;
  m.receiveShadow = recv;
  return m;
};

export function buildParts(sans: string, mono: string) {
  const M = {
    graphite: new THREE.MeshStandardMaterial({ color: "#54575c", metalness: 1, roughness: 0.3 }),
    dark: new THREE.MeshStandardMaterial({ color: "#1d1f22", metalness: 0.35, roughness: 0.42 }),
    steel: new THREE.MeshStandardMaterial({ color: "#d4d6d6", metalness: 1, roughness: 0.22 }),
    can: new THREE.MeshStandardMaterial({ color: "#c9cbc9", metalness: 1, roughness: 0.34 }),
    copper: new THREE.MeshStandardMaterial({ color: "#c97a3c", metalness: 1, roughness: 0.28 }),
    gold: new THREE.MeshStandardMaterial({ color: "#e0b14a", metalness: 1, roughness: 0.28 }),
    kapton: new THREE.MeshPhysicalMaterial({
      color: "#dd9a00",
      metalness: 0.25,
      roughness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.15,
      side: THREE.DoubleSide,
    }),
    cream: new THREE.MeshStandardMaterial({ color: "#efe6cf", roughness: 0.55 }),
    amber: new THREE.MeshStandardMaterial({ color: "#e09a10", metalness: 0.3, roughness: 0.35 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: "#eef4f2",
      transparent: true,
      opacity: 0.16,
      roughness: 0.02,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 2.2,
      depthWrite: false,
    }),
    bezel: new THREE.MeshStandardMaterial({
      color: "#121315",
      roughness: 0.24,
      metalness: 0.2,
      side: THREE.DoubleSide,
    }),
  };
  const pickables: THREE.Mesh[] = [];
  const pick = (m: THREE.Mesh, p: Pick) => {
    m.userData.pick = p;
    pickables.push(m);
    return m;
  };
  const G = (...c: THREE.Object3D[]) => {
    const g = new THREE.Group();
    g.add(...c);
    return g;
  };

  /* ---------------------------------------------------------- screws --- */
  const prof: THREE.Vector2[] = [new THREE.Vector2(0, -0.62), new THREE.Vector2(0.035, -0.56)];
  for (let i = 0; i < 11; i++) {
    const y = -0.54 + i * 0.045;
    prof.push(new THREE.Vector2(0.052, y), new THREE.Vector2(0.078, y + 0.022));
  }
  prof.push(
    new THREE.Vector2(0.06, -0.03),
    new THREE.Vector2(0.11, 0),
    new THREE.Vector2(0.142, 0.012),
    new THREE.Vector2(0.15, 0.03),
    new THREE.Vector2(0.142, 0.055),
    new THREE.Vector2(0.115, 0.075),
    new THREE.Vector2(0, 0.08),
  );
  const screwG = new THREE.LatheGeometry(prof, 28);
  screwG.rotateX(Math.PI / 2);
  const star = new THREE.Shape();
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * Math.PI * 2,
      r = 0.066 + 0.016 * Math.cos(a * 5);
    if (i) star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else star.moveTo(r, 0);
  }
  const starG = new THREE.ShapeGeometry(star);
  starG.translate(0, 0, 0.082);
  const ringG = new THREE.TorusGeometry(0.104, 0.006, 6, 30);
  ringG.translate(0, 0, 0.077);
  const black = new THREE.MeshBasicMaterial({ color: "#0b0b0c" });
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const screws = SCREW_POS.map((_, i) => {
    const hitR = isTouch() ? 0.55 : 0.3; // a thumb needs more than the screw itself
    const hit = pick(
      new THREE.Mesh(
        new THREE.CylinderGeometry(hitR, hitR, 0.8, 10).rotateX(Math.PI / 2).translate(0, 0, -0.2),
        hitMat,
      ),
      { kind: "screw", i },
    );
    return G(
      cap(new THREE.Mesh(screwG, M.steel)),
      new THREE.Mesh(starG, black),
      new THREE.Mesh(ringG, M.graphite),
      hit,
    );
  });

  /* ----------------------------------------------------------- glass --- */
  const gs = rrShape(W - 0.05, H - 0.05, R - 0.02);
  SCREW_POS.forEach(([x, y]) => gs.holes.push(hole(x, y, 0.165)));
  const glassG = extr(gs, 0.045, 0.014);
  const bz = rrShape(W - 0.08, H - 0.08, R - 0.03);
  SCREW_POS.forEach(([x, y]) => bz.holes.push(hole(x, y, 0.18)));
  bz.holes.push(rrShape(2.72, 5.36, 0.3, THREE.Path) as unknown as THREE.Path, hole(0.62, 2.95, 0.05));
  const bezel = cap(new THREE.Mesh(new THREE.ShapeGeometry(bz, 14), M.bezel));
  bezel.position.z = -0.006;
  const slit = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.07, 0.03, 3, 0.03), M.graphite);
  slit.position.set(0, 2.95, 0.046);
  const glassMesh = new THREE.Mesh(glassG, M.glass);
  glassMesh.renderOrder = 4;
  const stickerTex = canvasTex(512, 300, (c) => {
    c.fillStyle = "#e9a51c";
    rr(c, 6, 6, 500, 288, 26);
    c.fill();
    c.lineWidth = 8;
    c.strokeStyle = "#17191c";
    rr(c, 20, 20, 472, 260, 18);
    c.stroke();
    c.fillStyle = "#17191c";
    c.font = `800 52px ${sans}`;
    c.textAlign = "center";
    c.fillText("You were not", 256, 118);
    c.fillText("supposed to", 256, 176);
    c.fillText("open this", 256, 234);
  });
  const sticker = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 1.35),
    new THREE.MeshStandardMaterial({ map: stickerTex, transparent: true, roughness: 0.6 }),
  );
  sticker.position.set(0, 0.5, 0.075);
  sticker.rotation.z = -0.13;
  sticker.scale.setScalar(0.001);
  sticker.visible = false;
  const glass = G(glassMesh, bezel, slit);

  /* --------------------------------------------------------- display --- */
  const scv = document.createElement("canvas");
  scv.width = SW;
  scv.height = SH;
  const sctx = scv.getContext("2d")!;
  const stex = new THREE.CanvasTexture(scv);
  stex.colorSpace = THREE.SRGBColorSpace;
  stex.anisotropy = 8;
  const screenG = flatUV(new THREE.ShapeGeometry(rrShape(2.74, 5.42, 0.28), 12), 2.74, 5.42);
  const screen = pick(
    new THREE.Mesh(screenG, new THREE.MeshBasicMaterial({ map: stex, toneMapped: false })),
    { kind: "screen" },
  );
  screen.position.z = 0.055;
  const slab = cap(new THREE.Mesh(extr(rrShape(2.86, 5.56, 0.32), 0.05, 0.02), M.dark));
  slab.position.z = -0.02;
  const shieldB = cap(new THREE.Mesh(extr(rrShape(2.5, 4.9, 0.12), 0.012, 0.006), M.copper));
  shieldB.position.z = -0.05;
  const dflex = cap(new THREE.Mesh(new RoundedBoxGeometry(0.8, 1.0, 0.02, 2, 0.01), M.kapton));
  dflex.position.set(0, -0.45, 0);
  const dcon = cap(new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.18, 0.08, 2, 0.02), M.dark));
  dcon.position.set(0, -0.86, -0.02);
  const tail = G(dflex, dcon);
  tail.position.set(-0.5, -2.66, -0.055);
  const display = G(slab, screen, shieldB, tail, sticker);

  /* ----------------------------------------------------------- frame --- */
  const fs = rrShape(W, H, R);
  fs.holes.push(rrShape(W - 0.26, H - 0.26, R - 0.12, THREE.Path) as unknown as THREE.Path);
  const ring = cap(new THREE.Mesh(extr(fs, 0.32, 0.045, 18), M.graphite));
  ring.position.z = -0.2;
  const frame = G(ring);
  for (const [y, w, h] of [
    [2.48, 2.86, 0.07],
    [-1.32, 2.86, 0.07],
  ] as const) {
    const b = cap(new THREE.Mesh(new RoundedBoxGeometry(w, h, 0.16, 2, 0.02), M.graphite));
    b.position.set(0, y, -0.04);
    frame.add(b);
  }
  SCREW_POS.forEach(([x, y]) => {
    const p = cap(
      new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.28, 20).rotateX(Math.PI / 2), M.graphite),
    );
    p.position.set(x, y, -0.03);
    const ins = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 8, 22), M.gold);
    ins.position.set(x, y, 0.115);
    frame.add(p, ins);
  });
  const sideB = pick(cap(new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.78, 0.17, 4, 0.04), M.amber)), {
    kind: "button",
  });
  sideB.position.set(W / 2 + 0.03, 1.15, 0);
  // a thumb needs more than the button itself
  const sideHit = pick(new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.5, 0.5).translate(0.42, 0, 0), hitMat), {
    kind: "button",
  });
  sideB.add(sideHit);
  frame.add(sideB);
  for (const y of [1.5, 0.75]) {
    const v = cap(new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.56, 0.15, 4, 0.035), M.graphite));
    v.position.set(-W / 2 - 0.025, y, 0);
    frame.add(v);
  }

  /* --------------------------------------------------------- battery --- */
  const tray = rrShape(2.5, 4.5, 0.14);
  const bt = cap(new THREE.Mesh(extr(tray, 0.05, 0.02), M.dark));
  bt.position.z = -0.24;
  const rim = rrShape(2.5, 4.5, 0.14);
  rim.holes.push(rrShape(2.32, 4.32, 0.08, THREE.Path) as unknown as THREE.Path);
  const br = cap(new THREE.Mesh(extr(rim, 0.22, 0.02), M.dark));
  br.position.z = -0.2;
  const battery = G(bt, br);
  const cellG = new THREE.CylinderGeometry(0.205, 0.205, 1.72, 32).rotateZ(Math.PI / 2);
  const capG = mergeGeometries([
    new THREE.CylinderGeometry(0.2, 0.205, 0.08, 32).rotateZ(-Math.PI / 2).translate(0.9, 0, 0),
    new THREE.CylinderGeometry(0.09, 0.09, 0.1, 20).rotateZ(Math.PI / 2).translate(0.98, 0, 0),
  ])!;
  const endG = new THREE.CylinderGeometry(0.203, 0.203, 0.06, 32).rotateZ(Math.PI / 2).translate(-0.89, 0, 0);
  const cells = Array.from({ length: 9 }, (_, i) => {
    const map = canvasTex(512, 256, (c) => {
      c.fillStyle = "#f3ead4";
      c.fillRect(0, 0, 512, 256);
      c.save();
      c.translate(256, 128);
      c.rotate(-Math.PI / 2);
      c.translate(-128, -256);
      c.restore();
    });
    // the cylinder is wrapped u around, v along; draw rotated so the label reads along the axis
    const cv = map.image as HTMLCanvasElement;
    cv.width = 256;
    cv.height = 512;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#f3ead4";
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = "#17191c";
    c.fillRect(0, 440, 256, 30);
    c.fillStyle = "#dd9a00";
    c.fillRect(0, 410, 256, 22);
    for (const u of [0, 128, 256]) {
      c.save();
      c.translate(u, 70);
      c.rotate(Math.PI / 2);
      c.scale(1, 0.72);
      c.font = `800 60px ${sans}`;
      c.fillStyle = "#17191c";
      c.textBaseline = "middle";
      c.fillText("1,000 users", 0, 0);
      c.restore();
    }
    const body = pick(
      cap(
        new THREE.Mesh(
          cellG,
          new THREE.MeshStandardMaterial({
            map,
            roughness: 0.42,
            emissive: "#ffb020",
            emissiveMap: map,
            emissiveIntensity: 0,
          }),
        ),
      ),
      { kind: "cell", i },
    );
    const g = G(body, cap(new THREE.Mesh(capG, M.copper)), cap(new THREE.Mesh(endG, M.steel)));
    g.position.set(-0.05, 1.86 - i * 0.465, 0.05);
    battery.add(g);
    return { g, body, z: 0.05 };
  });
  const tab = cap(new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.7, 0.02, 2, 0.01), M.kapton));
  tab.position.set(0.7, 2.5, -0.1);
  battery.add(tab);
  const busG = new RoundedBoxGeometry(0.1, 4.1, 0.03, 2, 0.01);
  const bus = cap(new THREE.Mesh(busG, M.gold));
  bus.position.set(1.06, 0, 0.0);
  battery.add(bus);

  /* ------------------------------------------------------ speaker flex --- */
  const spk = cap(new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.72, 0.3, 5, 0.09), M.dark));
  spk.position.set(0, -0.55, 0);
  const grille = cap(new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.4, 0.04, 4, 0.02), M.steel));
  grille.position.set(-0.3, -0.55, 0.15);
  const pin = new THREE.InstancedMesh(new THREE.CircleGeometry(0.032, 12), black, 48);
  const mt = new THREE.Matrix4();
  for (let i = 0; i < 48; i++)
    pin.setMatrixAt(i, mt.makeTranslation(-0.96 + (i % 12) * 0.12, -0.67 + Math.floor(i / 12) * 0.08, 0.172));
  const mic = cap(
    new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 28).rotateX(Math.PI / 2), M.gold),
  );
  mic.position.set(0.86, -0.55, 0.17);
  const micH = new THREE.Mesh(new THREE.CircleGeometry(0.04, 14), black);
  micH.position.set(0.86, -0.55, 0.222);
  const RSEG = 26;
  const ribG = new THREE.PlaneGeometry(0.62, 1, 1, RSEG);
  const ribTex = canvasTex(128, 256, (c) => {
    c.fillStyle = "#e6a520";
    c.fillRect(0, 0, 128, 256);
    c.fillStyle = "#a8641c";
    for (let i = 0; i < 9; i++) c.fillRect(10 + i * 12.5, 0, 6, 256);
  });
  const ribM = M.kapton.clone();
  ribM.color.set("#ffffff");
  ribM.map = ribTex;
  const ribbon = cap(new THREE.Mesh(ribG, ribM));
  const conn = G(cap(new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.3, 0.14, 3, 0.035), M.dark)));
  const connHit = pick(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.8, 0.5), hitMat), { kind: "connector" });
  conn.add(connHit);
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.1, 0.02), M.gold);
    p.position.set(-0.31 + i * 0.088, 0, 0.075);
    conn.add(p);
  }
  const pcbS = new THREE.MeshStandardMaterial({ color: "#0e6b55", roughness: 0.45, metalness: 0.1 });
  const sockB = cap(new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.62, 0.07, 3, 0.03), pcbS));
  const sock = G(sockB);
  sock.position.set(0.86, 2.55, -0.1);
  const sockR = cap(new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.4, 0.08, 3, 0.03), M.cream));
  sockR.position.z = 0.06;
  sock.add(sockR);
  const BARS = 22;
  const bars = new THREE.InstancedMesh(
    new RoundedBoxGeometry(0.075, 1, 0.12, 3, 0.03),
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35, metalness: 0.15 }),
    BARS,
  );
  bars.castShadow = true;
  for (let i = 0; i < BARS; i++) {
    bars.setMatrixAt(i, mt.identity());
    bars.setColorAt(i, new THREE.Color(i % 4 === 3 ? "#0e5c4a" : "#f3ead4"));
  }
  bars.frustumCulled = false;
  const flex = G(spk, grille, pin, mic, micH, ribbon, conn, sock, bars);

  /* ----------------------------------------------------------- board --- */
  const BW = 5.9,
    BH = 2.7;
  const rand = rng(7);
  const boardTex = canvasTex(2048, 937, (c) => {
    const S = 2048 / BW,
      X = (x: number) => (x + BW / 2) * S,
      Y = (y: number) => (BH / 2 - y) * S;
    c.fillStyle = "#0f6a54";
    c.fillRect(0, 0, 2048, 937);
    c.lineCap = "round";
    c.lineJoin = "round";
    for (let n = 0; n < 34; n++) {
      // buses of parallel traces with 45 degree turns
      const k = 2 + Math.floor(rand() * 5),
        x0 = rand() * 2048,
        y0 = rand() * 937,
        dir = rand() > 0.5 ? 1 : -1,
        a = 90 + rand() * 300,
        d = 40 + rand() * 120,
        b = 90 + rand() * 360,
        vert = rand() > 0.6;
      c.strokeStyle = rand() > 0.5 ? "#2a8f76" : "#0a4d3e";
      c.lineWidth = 4;
      for (let j = 0; j < k; j++) {
        const o = j * 11;
        c.beginPath();
        if (vert) {
          c.moveTo(x0 + o, y0);
          c.lineTo(x0 + o, y0 + a);
          c.lineTo(x0 + o + d * dir, y0 + a + d);
          c.lineTo(x0 + o + d * dir, y0 + a + d + b);
        } else {
          c.moveTo(x0, y0 + o);
          c.lineTo(x0 + a, y0 + o);
          c.lineTo(x0 + a + d, y0 + o + d * dir);
          c.lineTo(x0 + a + d + b, y0 + o + d * dir);
        }
        c.stroke();
      }
    }
    for (let i = 0; i < 520; i++) {
      const x = rand() * 2048,
        y = rand() * 937;
      c.fillStyle = "#d9b25a";
      c.beginPath();
      c.arc(x, y, 4.6, 0, 7);
      c.fill();
      c.fillStyle = "#0a3d31";
      c.beginPath();
      c.arc(x, y, 2, 0, 7);
      c.fill();
    }
    CHIPS.forEach((p, i) => {
      const x = X(p.x - p.w / 2),
        y = Y(p.y + p.h / 2),
        w = p.w * S,
        h = p.h * S;
      c.fillStyle = "#0b4a3b";
      c.fillRect(x - 14, y - 14, w + 28, h + 28);
      c.strokeStyle = "#e0b14a";
      c.lineWidth = 9;
      c.strokeRect(x - 5, y - 5, w + 10, h + 10);
      c.fillStyle = "#f2efe2";
      c.font = `500 24px ${mono}`;
      c.textAlign = "left";
      c.fillText(PROJECTS[i].client, x, y - 22);
    });
    c.fillStyle = "#e0b14a";
    for (let i = 0; i < 30; i++) c.fillRect(1500 + i * 17, 905, 10, 32);
  });
  const bshape = rrShape(BW, BH, 0.16);
  for (const [x, y] of [
    [-2.78, 1.18],
    [2.78, 1.18],
    [2.78, -1.18],
    [-2.78, -1.18],
  ])
    bshape.holes.push(hole(x, y, 0.09));
  const bg = flatUV(extr(bshape, 0.06, 0.012, 10), BW, BH);
  const pcb = cap(
    new THREE.Mesh(bg, [
      new THREE.MeshPhysicalMaterial({
        map: boardTex,
        roughness: 0.42,
        metalness: 0.1,
        clearcoat: 0.5,
        clearcoatRoughness: 0.3,
      }),
      M.copper,
    ]),
  );
  pcb.position.z = -0.07;
  const board = new THREE.Group();
  const land = new THREE.Group();
  board.add(land);
  land.add(pcb);
  // small components, kept clear of the chips
  const free = (x: number, y: number, pad: number) =>
    CHIPS.every((p) => Math.abs(x - p.x) > p.w / 2 + pad || Math.abs(y - p.y) > p.h / 2 + pad) &&
    !(x > 1.95 && y < 0.95 && y > -0.95);
  const N = 420;
  const smd = new THREE.InstancedMesh(
    new RoundedBoxGeometry(1, 1, 1, 1, 0.08),
    new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.1 }),
    N,
  );
  const ends = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.steel, N * 2);
  const q = new THREE.Quaternion(),
    qz = new THREE.Vector3(0, 0, 1),
    pv = new THREE.Vector3(),
    sv = new THREE.Vector3(),
    col = new THREE.Color();
  const pal = ["#b8986a", "#b8986a", "#1a1b1d", "#1a1b1d", "#8c6b45", "#d8cfb6"];
  let made = 0;
  for (let tries = 0; tries < 6000 && made < N; tries++) {
    const cx = (rand() - 0.5) * (BW - 0.3),
      cy = (rand() - 0.5) * (BH - 0.25),
      vert = rand() > 0.5,
      run = 1 + Math.floor(rand() * 5),
      big = rand() > 0.86;
    const l = big ? 0.15 : 0.085,
      w = big ? 0.095 : 0.05,
      h = big ? 0.09 : 0.045,
      c0 = pal[Math.floor(rand() * pal.length)];
    for (let k = 0; k < run && made < N; k++) {
      const x = cx + (vert ? k * w * 1.7 : 0),
        y = cy + (vert ? 0 : k * w * 1.7);
      if (!free(x, y, 0.1) || Math.abs(x) > BW / 2 - 0.1 || Math.abs(y) > BH / 2 - 0.1) continue;
      q.setFromAxisAngle(qz, vert ? Math.PI / 2 : 0);
      smd.setMatrixAt(made, mt.compose(pv.set(x, y, h / 2), q, sv.set(l, w, h)));
      smd.setColorAt(made, col.set(c0));
      for (const s of [-1, 1])
        ends.setMatrixAt(
          made * 2 + (s > 0 ? 1 : 0),
          mt.compose(
            pv.set(x + (vert ? 0 : s * l * 0.44), y + (vert ? s * l * 0.44 : 0), h / 2),
            q,
            sv.set(l * 0.2, w * 1.06, h * 1.06),
          ),
        );
      made++;
    }
  }
  smd.count = made;
  ends.count = made * 2;
  smd.receiveShadow = true;
  land.add(smd, ends);
  // right end: camera connector, crystal, coil, coax sockets
  const camB = cap(new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.9, 0.2, 4, 0.05), M.dark));
  camB.position.set(2.45, 0.42, 0.1);
  const lens = cap(new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.05, 12, 36), M.steel));
  lens.position.set(2.45, 0.47, 0.21);
  const lensG = new THREE.Mesh(
    new THREE.SphereGeometry(0.19, 24, 12, 0, 7, 0, 1.1).rotateX(Math.PI / 2).translate(0, 0, -0.06),
    new THREE.MeshPhysicalMaterial({ color: "#10131c", roughness: 0.04, clearcoat: 1 }),
  );
  lensG.position.set(2.45, 0.47, 0.21);
  const coil = cap(
    new THREE.Mesh(
      mergeGeometries(
        [0, 1, 2, 3, 4].map((i) =>
          new THREE.TorusGeometry(0.2 - i * 0.012, 0.022, 6, 28).translate(0, 0, 0.03 + i * 0.035),
        ),
      )!,
      M.copper,
    ),
  );
  coil.position.set(2.2, -0.5, 0);
  const xtal = cap(new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.2, 0.13, 4, 0.06), M.steel));
  xtal.position.set(2.65, -0.38, 0.06);
  land.add(camB, lens, lensG, coil, xtal);
  for (const y of [-0.72, -0.9]) {
    const k = cap(new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.02, 8, 20), M.gold));
    k.position.set(2.7, y, 0.02);
    land.add(k);
  }

  const cans = CHIPS.map((p, i) => {
    const fence = rrShape(p.w, p.h, 0.05);
    fence.holes.push(rrShape(p.w - 0.07, p.h - 0.07, 0.03, THREE.Path) as unknown as THREE.Path);
    const fe = cap(
      new THREE.Mesh(new THREE.ExtrudeGeometry(fence, { depth: 0.1, bevelEnabled: false }), M.steel),
    );
    const floor = cap(new THREE.Mesh(new RoundedBoxGeometry(p.w - 0.1, p.h - 0.1, 0.04, 2, 0.015), M.dark));
    floor.position.z = 0.02;
    const count = [48, 35, 40, 50, 24][i];
    const guts = new THREE.InstancedMesh(
      new RoundedBoxGeometry(1, 1, 1, 2, 0.12),
      new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35, metalness: 0.25 }),
      count,
    );
    guts.castShadow = true;
    guts.frustumCulled = false;
    guts.visible = false;
    for (let k = 0; k < count; k++) {
      guts.setMatrixAt(k, mt.makeScale(0, 0, 0));
      guts.setColorAt(k, col.set("#f3ead4"));
    }
    const lidT = canvasTex(512, Math.round((512 * p.h) / p.w), (c) => {
      const w = 512,
        h = c.canvas.height;
      c.fillStyle = "#d3d5d2";
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) {
        c.fillStyle = `rgba(${y % 4 ? 255 : 0},${y % 4 ? 255 : 0},${y % 4 ? 255 : 0},${0.03 + rand() * 0.05})`;
        c.fillRect(0, y, w, 1);
      }
      c.fillStyle = "#26282b";
      c.font = `800 74px ${sans}`;
      c.textBaseline = "middle";
      const words = PROJECTS[i].short;
      const mw = c.measureText(words).width;
      c.font = `800 ${Math.min(92, (74 * 420) / mw)}px ${sans}`;
      c.fillText(words, 44, h * 0.5);
      c.font = `500 27px ${mono}`;
      c.fillText(PROJECTS[i].metric.value, 46, h * 0.76);
      c.beginPath();
      c.arc(54, h * 0.2, 13, 0, 7);
      c.fill();
    });
    const lid = new THREE.Group();
    lid.position.set(0, p.h / 2, 0.1);
    const lm = pick(
      cap(new THREE.Mesh(new RoundedBoxGeometry(p.w + 0.04, p.h + 0.04, 0.13, 4, 0.035), M.can)),
      { kind: "can", i },
    );
    lm.position.set(0, -p.h / 2, 0.02);
    const lp = new THREE.Mesh(
      new THREE.PlaneGeometry(p.w - 0.06, p.h - 0.06),
      new THREE.MeshStandardMaterial({ map: lidT, metalness: 0.75, roughness: 0.4 }),
    );
    lp.position.set(0, -p.h / 2, 0.093);
    lid.add(lm, lp);
    const g = G(fe, floor, guts, lid);
    g.position.set(p.x, p.y, 0);
    land.add(g);
    return { g, lid, guts, count, p };
  });

  /* ------------------------------------------------------------ back --- */
  const back = new THREE.Group();
  const backM = new THREE.MeshPhysicalMaterial({
    color: "#3f4348",
    metalness: 0.75,
    roughness: 0.42,
    clearcoat: 0.35,
    clearcoatRoughness: 0.3,
  });
  const bs = cap(new THREE.Mesh(extr(rrShape(W, H, R), 0.05, 0.03, 18), backM));
  bs.position.z = -0.05;
  back.add(bs);
  const engr = canvasTex(1024, 2147, (c) => {
    c.clearRect(0, 0, 1024, 2147);
    c.fillStyle = "#f3efe4";
    c.textAlign = "left";
    c.font = `800 108px ${sans}`;
    ["Uday Pratap", "Singh Parihar"].forEach((l, i) => c.fillText(l, 96, 1130 + i * 116));
    c.font = `500 46px ${mono}`;
    [PERSON.email, PERSON.phone, PERSON.githubLabel, PERSON.linkedinLabel].forEach((l, i) =>
      c.fillText(l, 96, 1390 + i * 80),
    );
    c.fillRect(96, 1730, 832, 4);
    c.font = `500 38px ${mono}`;
    c.fillText(PERSON.location, 96, 1800);
    c.fillText("Four screws. Please reseal.", 96, 1856);
  });
  const ep = new THREE.Mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshStandardMaterial({
      map: engr,
      transparent: true,
      roughness: 0.5,
      metalness: 0.2,
      emissive: "#ffffff",
      emissiveMap: engr,
      emissiveIntensity: 0.25,
    }),
  );
  ep.rotation.y = Math.PI;
  ep.position.z = -0.084;
  back.add(ep);
  const bump = cap(new THREE.Mesh(new RoundedBoxGeometry(1.32, 1.36, 0.16, 6, 0.075), backM));
  bump.position.set(0.72, 2.32, -0.13);
  back.add(bump);
  for (const [x, y] of [
    [0.42, 2.62],
    [0.42, 2.02],
    [1.02, 2.32],
  ]) {
    const r1 = cap(new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.035, 12, 40), M.steel));
    r1.position.set(x, y, -0.215);
    const lg = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 24, 12, 0, 7, 0, 1.0).rotateX(-Math.PI / 2).translate(0, 0, 0.1),
      lensG.material,
    );
    lg.position.set(x, y, -0.2);
    back.add(r1, lg);
  }
  const chg = cap(
    new THREE.Mesh(
      mergeGeometries(
        Array.from({ length: 9 }, (_, i) => new THREE.TorusGeometry(0.5 + i * 0.062, 0.026, 6, 64)),
      )!,
      M.copper,
    ),
  );
  chg.position.set(0, -0.3, 0.05);
  back.add(chg);

  /* ----------------------------------------------------- skills tray --- */
  const bin = new THREE.Group();
  const TW = 6.9,
    TH = 5.5;
  const boxes = [
    // x, y (top left), w, h, skill index
    [-3.3, 2.6, 3.25, 1.78, 0],
    [0.05, 2.6, 3.25, 1.78, 1],
    [-3.3, 0.72, 2.3, 1.32, 2],
    [-0.9, 0.72, 4.2, 1.32, 3],
    [-3.3, -0.7, 6.6, 1.3, 4],
  ] as const;
  const trayM = new THREE.MeshStandardMaterial({ color: "#83878a", roughness: 0.42, metalness: 0.7 }),
    padM = new THREE.MeshStandardMaterial({ color: "#1b1e21", roughness: 0.9 });
  const ts = rrShape(TW, TH, 0.2);
  for (const [x, y, w, h] of boxes) {
    const r = rrShape(w, h, 0.09, THREE.Path) as unknown as THREE.Path;
    const off = new THREE.Path(
      r.getPoints(6).map((p) => new THREE.Vector2(p.x + x + w / 2, p.y + y - h / 2)),
    );
    ts.holes.push(off);
  }
  const gut = new THREE.Path(
    rrShape(6.6, 0.5, 0.1)
      .getPoints(6)
      .map((p) => new THREE.Vector2(p.x, p.y - 2.37)),
  );
  ts.holes.push(gut);
  const tm = cap(new THREE.Mesh(extr(ts, 0.3, 0.025, 8), trayM));
  tm.position.z = -0.1;
  const tf = cap(new THREE.Mesh(new RoundedBoxGeometry(TW - 0.04, TH - 0.04, 0.08, 3, 0.03), padM));
  tf.position.z = -0.12;
  bin.add(tm, tf);
  const chips: { g: THREE.Group; x: number; y: number; name: string; gi: number }[] = [];
  const mc = document.createElement("canvas").getContext("2d")!;
  mc.font = `700 100px ${sans}`;
  const greenM = new THREE.MeshStandardMaterial({ color: "#07402f", roughness: 0.5, metalness: 0.05 });
  const bodies = [greenM, M.cream, M.copper, M.steel, M.amber];
  const inks = ["#f5f0e2", "#17191c", "#17191c", "#17191c", "#17191c"];
  for (const [bx, by, bw, , gi] of boxes) {
    const lt = canvasTex(512, 64, (c) => {
      c.fillStyle = "#f5f0e2";
      c.font = `600 44px ${sans}`;
      c.textBaseline = "middle";
      c.fillText(SKILLS[gi].title, 4, 34);
    });
    const lp = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.275),
      new THREE.MeshBasicMaterial({ map: lt, transparent: true }),
    );
    lp.position.set(bx + 1.22, by - 0.18, -0.07);
    bin.add(lp);
    let x = bx + 0.1,
      y = by - 0.58;
    SKILLS[gi].items.forEach((name) => {
      const tw = (mc.measureText(name).width / 100) * 0.15,
        w = tw + 0.2;
      if (x + w > bx + bw - 0.06) {
        x = bx + 0.1;
        y -= 0.415;
      }
      const map = canvasTex(Math.ceil(w * 180), 62, (c) => {
        c.fillStyle = inks[gi];
        c.font = `700 ${0.15 * 180}px ${sans}`;
        c.textBaseline = "middle";
        c.textAlign = "center";
        c.fillText(name, c.canvas.width / 2, 33);
      });
      const b = pick(cap(new THREE.Mesh(new RoundedBoxGeometry(w, 0.33, 0.16, 3, 0.03), bodies[gi])), {
        kind: "skill",
        i: chips.length,
      });
      const l = new THREE.Mesh(
        new THREE.PlaneGeometry(w, 0.344),
        new THREE.MeshBasicMaterial({ map, transparent: true }),
      );
      l.position.z = 0.0825;
      const nl = Math.max(3, Math.round(w / 0.16));
      const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.4, 0.03), M.steel, nl);
      for (let k = 0; k < nl; k++)
        legs.setMatrixAt(k, mt.makeTranslation(((k - (nl - 1) / 2) * (w - 0.14)) / (nl - 1), 0, -0.05));
      const g = G(b, l, legs);
      g.position.set(x + w / 2, y, 0.02);
      g.rotation.z = (rand() - 0.5) * 0.05;
      bin.add(g);
      chips.push({ g, x: x + w / 2, y, name, gi });
      x += w + 0.09;
    });
  }
  const rollers = [0, 1, 2, 3].map((i) => {
    const s = G(cap(new THREE.Mesh(screwG, M.steel)));
    s.scale.setScalar(0.66);
    s.children[0].rotation.set(-Math.PI / 2, 0, 0);
    s.children[0].position.y = 0.2;
    const g = G(s);
    g.position.set(-2 + i * 1.3, -2.3, 0.06);
    bin.add(g);
    return { g, s, x: -2 + i * 1.3, v: 0 };
  });

  const setRibbon = (dx: number, dy: number, dz: number) => {
    // from the speaker, a lazy S up to the connector
    const p = ribG.attributes.position as THREE.BufferAttribute;
    const ex = 0.86 + dx,
      ey = 2.4 + dy,
      ez = 0.02 + dz;
    for (let i = 0; i <= RSEG; i++) {
      const k = i / RSEG,
        s = k * k * (3 - 2 * k);
      const x = 0.86 + (ex - 0.86) * s + 0,
        y = -0.25 + (ey + 0.25) * k,
        z = -0.02 + ez * k + Math.sin(k * Math.PI * 2) * 0.16 + Math.sin(k * Math.PI) * 0.1;
      p.setXYZ(i * 2, x - 0.31, y, z);
      p.setXYZ(i * 2 + 1, x + 0.31, y, z);
    }
    p.needsUpdate = true;
    ribG.computeVertexNormals();
    conn.position.set(ex, 2.55 + dy, 0.09 + dz);
    conn.rotation.set(-dz * 0.7, 0, -dx * 0.35);
  };
  setRibbon(0, 0, 0);

  return {
    M,
    pickables,
    screws,
    glass,
    display,
    frame,
    battery,
    flex,
    board,
    land,
    back,
    bin,
    sticker,
    screen,
    stex,
    sctx,
    cells,
    cans,
    chips,
    rollers,
    bars,
    BARS,
    conn,
    sock,
    setRibbon,
    sideB,
    tail,
  };
}
export type Parts = ReturnType<typeof buildParts>;
