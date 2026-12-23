import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ProjectId } from "../_shared/content";
import { PROJECTS, SKILLS } from "../_shared/content";
import { clamp, smooth } from "../_shared/kit";
import { M, box, mesh, strut, V } from "./rocket";
import type { Fonts } from "./textures";
import * as T from "./textures";

const add = (g: THREE.Group, parts: THREE.BufferGeometry[], m: THREE.Material) => {
  const o = mesh(mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!, m);
  g.add(o);
  return o;
};
const cyl = (r: number, h: number, x = 0, y = 0, z = 0, rx = 0) => {
  const g = new THREE.CylinderGeometry(r, r, h, 24);
  if (rx) g.rotateX(rx);
  g.translate(x, y, z);
  return g;
};

/** Thruster nozzle pointing along +y before it is turned. */
const nozzle = (x: number, y: number, z: number, rx: number, rz: number, s = 1) => {
  const g = new THREE.CylinderGeometry(0.045 * s, 0.1 * s, 0.17 * s, 14, 1, true);
  g.rotateX(rx);
  g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
};
const ball = (r: number, x: number, y: number, z: number) => {
  const g = new THREE.SphereGeometry(r, 12, 8);
  g.translate(x, y, z);
  return g;
};
const bowl = (r: number, x: number, y: number, z: number, rx: number, rz: number) => {
  const g = new THREE.SphereGeometry(r, 28, 10, 0, 7, 0, 0.95);
  g.translate(0, -r, 0);
  g.rotateX(Math.PI);
  g.rotateX(rx);
  g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
};

/** Five satellites, one silhouette each: foil bodies, solar cells, antennas, thrusters and a name plate front and back. */
export function buildSatellites(f: Fonts): Record<ProjectId, THREE.Group> {
  const mk = () => new THREE.Group();
  const foil = new THREE.MeshStandardMaterial({
    map: T.foilTexture(),
    roughness: 0.34,
    metalness: 0.55,
    flatShading: true,
  });
  const cells = new THREE.MeshStandardMaterial({
    map: T.cellTexture("#173f8c", "#4c8ae6", "#c9d3e2", 6, 4),
    roughness: 0.28,
    metalness: 0.3,
  });
  const both = new THREE.MeshStandardMaterial({ color: "#f2f2ee", side: THREE.DoubleSide, roughness: 0.5 });
  const label = (g: THREE.Group, id: ProjectId, y: number, z: number, w = 0.92) => {
    const m = new THREE.MeshLambertMaterial({
        map: T.plateTexture(PROJECTS.find((p) => p.id === id)!.short, f),
      }),
      geo = [0, 1].map((k) => {
        const q = new THREE.PlaneGeometry(w, w / 4);
        q.translate(0, 0, z + 0.022);
        if (k) q.rotateY(Math.PI);
        q.translate(0, y, 0);
        return q;
      });
    g.add(mesh(mergeGeometries(geo)!, m, false));
    add(
      g,
      [box(w + 0.06, w / 4 + 0.06, 0.035, 0, y, z), box(w + 0.06, w / 4 + 0.06, 0.035, 0, y, -z)],
      M.black,
    );
  };
  /** a wing of cells with its frame and yoke. dir is -1 or 1 */
  const wing = (dir: number, x0: number, len: number, h: number, y = 0, z = 0) => {
    const c = x0 + len / 2;
    return {
      cell: [box(len, h, 0.02, dir * c, y, z)],
      frame: [
        box(len + 0.04, 0.03, 0.04, dir * c, y + h / 2, z),
        box(len + 0.04, 0.03, 0.04, dir * c, y - h / 2, z),
        box(0.03, h, 0.04, dir * (x0 + len), y, z),
        box(0.03, h, 0.04, dir * x0, y, z),
        box(0.02, h, 0.045, dir * c, y, z),
      ],
      yoke: [
        strut(V(dir * (x0 - 0.22), y, z), V(dir * x0, y + h * 0.35, z), 0.03),
        strut(V(dir * (x0 - 0.22), y, z), V(dir * x0, y - h * 0.35, z), 0.03),
      ],
    };
  };
  const wings = (g: THREE.Group, ws: ReturnType<typeof wing>[]) => {
    add(
      g,
      ws.flatMap((w) => w.cell),
      cells,
    );
    add(
      g,
      ws.flatMap((w) => w.frame),
      M.white,
    );
    add(
      g,
      ws.flatMap((w) => w.yoke),
      M.metal,
    );
  };

  // field ops: an old computer terminal in orbit, with a phone on an arm and a dish
  const fieldops = mk();
  add(
    fieldops,
    [
      box(0.98, 0.78, 0.12, 0, 0.06, 0.32),
      box(0.86, 0.68, 0.5, 0, 0.06, 0.02),
      box(0.62, 0.5, 0.2, 0, 0.06, -0.3),
      box(0.62, 0.1, 0.5, 0, -0.38, 0.02),
    ],
    M.white,
  );
  add(
    fieldops,
    [
      box(0.88, 0.05, 0.02, 0, 0.42, 0.385),
      box(0.06, 0.06, 0.03, 0.36, -0.27, 0.385),
      box(0.06, 0.06, 0.03, 0.26, -0.27, 0.385),
    ],
    M.red,
  );
  add(fieldops, [box(0.46, 0.38, 0.12, 0, 0.06, -0.42)], foil);
  const crt = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.5),
    new THREE.MeshBasicMaterial({ map: T.screenTexture(false) }),
  );
  crt.position.set(0, 0.1, 0.386);
  fieldops.add(crt);
  const arm = new THREE.Group();
  arm.position.set(0.86, 0.12, 0.16);
  arm.rotation.y = -0.3;
  const ph = new THREE.Mesh(
    new THREE.PlaneGeometry(0.33, 0.64),
    new THREE.MeshBasicMaterial({ map: T.screenTexture(true) }),
  );
  ph.position.z = 0.032;
  arm.add(ph);
  add(arm, [box(0.38, 0.72, 0.05)], M.black);
  fieldops.add(arm);
  wings(fieldops, [wing(-1, 0.72, 0.9, 0.46, 0.06, -0.05)]);
  add(
    fieldops,
    [
      strut(V(0.4, 0.05, 0), V(0.82, 0.1, 0.1), 0.045),
      strut(V(0.18, 0.4, -0.1), V(0.24, 0.62, -0.1), 0.045),
      strut(V(-0.3, 0.4, 0), V(-0.46, 0.92, 0), 0.022),
      strut(V(-0.24, 0.4, 0), V(-0.1, 0.98, 0), 0.022),
      ball(0.035, -0.46, 0.92, 0),
      ball(0.035, -0.1, 0.98, 0),
      nozzle(0.3, -0.5, -0.12, 0, 0),
      nozzle(-0.3, -0.5, -0.12, 0, 0),
      strut(V(0.24, 0.62, -0.1), V(0.3, 0.8, 0.12), 0.02),
    ],
    M.metal,
  );
  fieldops.add(mesh(bowl(0.36, 0.24, 0.66, -0.06, 0.6, -0.3), both));
  label(fieldops, "fieldops", -0.55, 0.3);

  // ehr: a cross inside a turning ring
  const ehr = mk();
  add(ehr, [box(1.24, 0.42, 0.4), box(0.42, 1.24, 0.4)], M.white);
  add(
    ehr,
    [
      box(0.72, 0.2, 0.03, 0, 0, 0.21),
      box(0.2, 0.72, 0.03, 0, 0, 0.21),
      box(0.72, 0.2, 0.03, 0, 0, -0.21),
      box(0.2, 0.72, 0.03, 0, 0, -0.21),
    ],
    M.red,
  );
  add(
    ehr,
    [
      box(0.05, 0.36, 0.34, 0.63, 0, 0),
      box(0.05, 0.36, 0.34, -0.63, 0, 0),
      box(0.36, 0.05, 0.34, 0, 0.63, 0),
      box(0.34, 0.34, 0.1, 0.38, 0.38, 0),
      box(0.34, 0.34, 0.1, -0.38, 0.38, 0),
      box(0.34, 0.34, 0.1, 0.38, -0.38, 0),
      box(0.34, 0.34, 0.1, -0.38, -0.38, 0),
    ],
    foil,
  );
  add(
    ehr,
    [
      strut(V(0, 0.64, 0), V(0, 1.02, 0), 0.03),
      ball(0.05, 0, 1.04, 0),
      nozzle(0.12, -0.7, 0.1, 0, 0),
      nozzle(-0.12, -0.7, 0.1, 0, 0),
    ],
    M.metal,
  );
  const ring = mesh(new THREE.TorusGeometry(0.92, 0.045, 10, 56), M.metal);
  ring.name = "spin";
  ehr.add(ring);
  {
    const pods: THREE.BufferGeometry[] = [],
      cap: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 8; i++) {
      const an = i * 0.785 + 0.39,
        r = 0.92,
        b = i % 2 ? box(0.2, 0.12, 0.26) : box(0.12, 0.12, 0.12);
      b.rotateZ(an + 1.571);
      b.translate(Math.cos(an) * r, Math.sin(an) * r, 0);
      (i % 2 ? cap : pods).push(b);
    }
    ring.add(mesh(mergeGeometries(pods)!, M.black), mesh(mergeGeometries(cap)!, cells));
  }
  label(ehr, "ehr", -0.5, 0.29, 0.8);

  // e-commerce: a gold foil parcel with tape, a handle and two wings
  const ecommerce = mk();
  add(ecommerce, [box(0.86, 0.86, 0.86)], foil);
  add(
    ecommerce,
    [box(0.17, 0.88, 0.88), box(0.88, 0.02, 0.17, 0, 0.435, 0), box(0.88, 0.88, 0.02, 0, 0, 0)].slice(0, 2),
    M.red,
  );
  wings(ecommerce, [wing(1, 0.66, 0.78, 0.62), wing(-1, 0.66, 0.78, 0.62)]);
  const hd = mesh(new THREE.TorusGeometry(0.22, 0.035, 8, 28, Math.PI), M.metal);
  hd.position.y = 0.44;
  ecommerce.add(hd);
  ecommerce.add(mesh(bowl(0.2, 0.27, 0.47, 0.22, 0.3, -0.35), both));
  add(
    ecommerce,
    [
      strut(V(-0.3, 0.43, -0.28), V(-0.38, 0.86, -0.3), 0.022),
      ball(0.035, -0.38, 0.86, -0.3),
      nozzle(0.28, -0.5, 0.26, 0, 0),
      nozzle(-0.28, -0.5, 0.26, 0, 0),
      nozzle(0.28, -0.5, -0.26, 0, 0),
      nozzle(-0.28, -0.5, -0.26, 0, 0),
    ],
    M.metal,
  );
  label(ecommerce, "ecommerce", -0.2, 0.44, 0.8);

  // ticketing: a shell of tiles, all turning around one controller
  const ticketing = mk();
  const tiles: THREE.BufferGeometry[] = [],
    reds: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 50; i++) {
    const c = i % 10,
      r = Math.floor(i / 10),
      g = box(0.33, 0.17, 0.03);
    g.translate(0, 0, 0.84);
    g.rotateX(-(r - 2) * 0.27);
    g.rotateY((c / 10) * Math.PI * 2 + (r % 2) * 0.31);
    (i % 7 === 3 ? reds : tiles).push(g);
  }
  const shell = new THREE.Group();
  shell.name = "turn";
  shell.add(mesh(mergeGeometries(tiles)!, M.white), mesh(mergeGeometries(reds)!, M.red));
  ticketing.add(shell);
  const core = mesh(new THREE.IcosahedronGeometry(0.42, 1), foil);
  ticketing.add(core);
  add(
    ticketing,
    [
      strut(V(0, 0.4, 0), V(0, 1.12, 0), 0.05),
      strut(V(0, -0.4, 0), V(0, -0.86, 0), 0.05),
      ball(0.07, 0, 1.14, 0),
      cyl(0.3, 0.05, 0, 0.8),
      cyl(0.3, 0.05, 0, -0.8),
      nozzle(0, -1.18, 0, 0, 0, 1.3),
    ],
    M.metal,
  );
  ticketing.add(mesh(bowl(0.26, 0.16, 0.98, 0, 0.5, -0.5), both));
  label(ticketing, "ticketing", -0.98, 0.1);

  // copy trading: two identical bodies, one the mirror of the other
  const copytrading = mk();
  for (const s of [1, -1]) {
    const o = mesh(new THREE.OctahedronGeometry(0.42), s > 0 ? M.red : M.white);
    o.position.y = s * 0.55;
    o.scale.set(1, 1.05, 1);
    copytrading.add(o);
  }
  wings(
    copytrading,
    [1, -1].flatMap((s) => [wing(1, 0.6, 0.72, 0.36, s * 0.55), wing(-1, 0.6, 0.72, 0.36, s * 0.55)]),
  );
  add(
    copytrading,
    [
      cyl(0.05, 0.6),
      cyl(0.09, 0.08, 0, 0.12),
      cyl(0.09, 0.08, 0, -0.12),
      ...[1, -1].flatMap((s) => [
        strut(V(0, s * 0.95, 0), V(0, s * 1.22, 0), 0.025),
        ball(0.045, 0, s * 1.23, 0),
        strut(V(-0.42, s * 0.55, 0), V(0.42, s * 0.55, 0), 0.05),
      ]),
    ],
    M.metal,
  );
  add(copytrading, [cyl(0.3, 0.05, 0, 0.18), cyl(0.3, 0.05, 0, -0.18)], foil);
  label(copytrading, "copytrading", 0, 0.32, 0.86);
  return { fieldops, ehr, ecommerce, ticketing, copytrading };
}

export type Tile = { mesh: THREE.Mesh; group: number; item: string; lift: number; flip: number; hot: number };
/** Spacecraft bus with five accordion solar wings: one wing per skill group, one tile per skill. */
export function buildBus(f: Fonts) {
  const g = new THREE.Group();
  const body = mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 1.1, 10),
    new THREE.MeshStandardMaterial({
      map: T.foilTexture(),
      roughness: 0.34,
      metalness: 0.55,
      flatShading: true,
    }),
  );
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const c1 = mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.14, 30), M.white);
  c1.rotation.x = Math.PI / 2;
  c1.position.z = 0.52;
  g.add(c1);
  const r = mesh(new THREE.TorusGeometry(0.42, 0.07, 10, 36), M.metal);
  r.position.z = 0.64;
  g.add(r);
  add(
    g,
    [
      strut(V(0.3, 0.3, 0.5), V(0.62, 0.62, 0.95), 0.03),
      ball(0.05, 0.62, 0.62, 0.95),
      strut(V(-0.34, 0.26, 0.5), V(-0.6, 0.5, 0.9), 0.03),
      ball(0.05, -0.6, 0.5, 0.9),
    ],
    M.metal,
  );
  const cr = mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.2, 24), M.red);
  cr.rotation.x = Math.PI / 2;
  cr.position.z = 0.64;
  g.add(cr);
  const atlas = T.tileAtlas(f),
    back = new THREE.MeshStandardMaterial({ color: "#d3d5d8", roughness: 0.5 });
  const wings: { root: THREE.Group; tiles: Tile[]; mat: THREE.MeshStandardMaterial }[] = [];
  let n = 0;
  const TW = 1.42,
    TH = 0.66;
  SKILLS.forEach((s, gi) => {
    const root = new THREE.Group();
    root.rotation.z = Math.PI / 2 - (gi * Math.PI * 2) / 5;
    g.add(root);
    const flipText = Math.cos(root.rotation.z) < -0.01;
    const mat = new THREE.MeshStandardMaterial({
      map: atlas,
      roughness: 0.36,
      metalness: 0.15,
      emissive: "#ffffff",
      emissiveMap: atlas,
      emissiveIntensity: 0.18,
    });
    const mast = mesh(box(0.7, 0.07, 0.07, 0.75, 0, 0), M.metal);
    root.add(mast);
    const tiles = s.items.map((item) => {
      const geo = new THREE.BoxGeometry(TW, TH, 0.035),
        uv = geo.attributes.uv as THREE.BufferAttribute,
        cx = n % 6,
        cy = Math.floor(n / 6);
      for (let k = 0; k < uv.count; k++) {
        let u = uv.getX(k),
          v = uv.getY(k);
        if (flipText) {
          u = 1 - u;
          v = 1 - v;
        }
        uv.setXY(k, (cx + u) / 6, 1 - (cy + 1 - v) / 6);
      }
      geo.clearGroups();
      geo.addGroup(0, 24, 0);
      geo.addGroup(24, 6, 1);
      geo.addGroup(30, 6, 0); // two draw calls a tile instead of six
      const m = new THREE.Mesh(geo, [back, mat]);
      m.castShadow = false;
      m.userData.tile = n;
      root.add(m);
      n++;
      return { mesh: m, group: gi, item, lift: 0, flip: 0, hot: 0 } as Tile;
    });
    wings.push({ root, tiles, mat });
  });
  const unfold = (t: number) =>
    wings.forEach((w, wi) => {
      const open = clamp(t * 1.5 - wi * 0.1);
      let x = 1.05,
        z = 0;
      const rows = Math.ceil(w.tiles.length / 2);
      for (let row = 0; row < rows; row++) {
        const o = smooth(clamp((open * (rows + 1.5)) / 2.2 - row * 0.32));
        const a = (1 - o) * 1.45 * (row % 2 ? -1 : 1);
        const dx = Math.cos(a) * TW * 0.5,
          dz = -Math.sin(a) * TW * 0.5;
        x += dx;
        z += dz;
        for (let c = 0; c < 2; c++) {
          const tl = w.tiles[row * 2 + c];
          if (!tl) continue;
          const lone = row * 2 + 1 >= w.tiles.length;
          tl.mesh.position.set(x + row * 0.03, lone ? 0 : (c ? -1 : 1) * (TH / 2 + 0.015), z + tl.lift * 0.5);
          tl.mesh.rotation.set(tl.flip, a, 0);
        }
        x += dx;
        z += dz;
      }
      w.root.visible = t > 0.001;
    });
  return { group: g, wings, unfold };
}

/** The station we dock with. The port faces +z. */
export function buildStation(f: Fonts) {
  const g = new THREE.Group(),
    port = new THREE.Group();
  const node = mesh(
    new THREE.CylinderGeometry(1.5, 1.5, 3.4, 44),
    new THREE.MeshStandardMaterial({ map: T.stationTexture(f), roughness: 0.55 }),
  );
  node.rotation.x = Math.PI / 2;
  node.position.z = -2.4;
  g.add(node);
  const cone = mesh(new THREE.CylinderGeometry(1.5, 1.0, 0.6, 44), M.white);
  cone.rotation.x = -Math.PI / 2;
  cone.position.z = -0.4;
  g.add(cone);
  const hub = mesh(
    new THREE.CylinderGeometry(1.05, 1.05, 7, 36),
    new THREE.MeshStandardMaterial({ map: T.hubTexture(), roughness: 0.55 }),
  );
  hub.rotation.z = Math.PI / 2;
  hub.position.z = -4.6;
  g.add(hub);
  for (const x of [-3.5, 3.5]) {
    const c = mesh(new THREE.SphereGeometry(1.05, 28, 16), M.red);
    c.position.set(x, 0, -4.6);
    c.scale.x = 0.5;
    g.add(c);
  }
  // truss with four array pairs, sized so the whole station fits between the contact sheet and the gauge
  const tr: THREE.BufferGeometry[] = [];
  const X0 = -4.6,
    SEG = 0.92;
  for (let i = 0; i < 10; i++) {
    const x = X0 + i * SEG,
      x2 = x + SEG;
    for (const z of [-5.2, -4.7])
      tr.push(
        box(SEG, 0.07, 0.07, x + SEG / 2, 1.75, z),
        box(SEG, 0.07, 0.07, x + SEG / 2, 2.3, z),
        box(0.05, 0.55, 0.05, x, 2.02, z),
      );
    tr.push(
      i % 2
        ? strut(V(x, 1.75, -4.7), V(x2, 2.3, -4.7), 0.05)
        : strut(V(x, 2.3, -4.7), V(x2, 1.75, -4.7), 0.05),
      strut(V(x, 2.3, -4.7), V(x2, 2.3, -5.2), 0.045),
    );
  }
  tr.push(box(0.34, 1.1, 0.34, 0, 1.35, -4.8), box(0.05, 0.55, 0.05, -X0, 2.02, -4.7));
  add(g, tr, M.metal);
  const handr: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    handr.push(
      strut(
        V(Math.cos(a) * 1.25, Math.sin(a) * 1.25, -0.2),
        V(Math.cos(a) * 1.55, Math.sin(a) * 1.55, -0.72),
        0.045,
      ),
    );
  }
  for (const x of [-2.6, 2.6])
    handr.push(box(0.46, 0.34, 0.46, x, 1.12, -4), box(0.05, 0.6, 0.05, x, 1.5, -4));
  add(g, handr, M.black);
  const pv: THREE.BufferGeometry[] = [],
    fr: THREE.BufferGeometry[] = [];
  for (const x of [-4.35, -3.3, 3.3, 4.35])
    for (const s of [1, -1]) {
      const y0 = 2.02 + s * 0.42,
        H2 = s > 0 ? 2.9 : 3.5;
      pv.push(
        box(0.4, H2, 0.03, x - 0.23, y0 + (s * H2) / 2, -5),
        box(0.4, H2, 0.03, x + 0.23, y0 + (s * H2) / 2, -5),
      );
      fr.push(
        box(0.05, H2 + 0.1, 0.05, x, y0 + (s * H2) / 2, -4.98),
        box(0.94, 0.07, 0.07, x, y0, -5),
        box(0.94, 0.07, 0.07, x, y0 + s * H2, -5),
      );
    }
  add(
    g,
    pv,
    new THREE.MeshStandardMaterial({
      map: T.cellTexture("#d8842f", "#ffd694", "#ffe3b8", 3, 22),
      roughness: 0.34,
      metalness: 0.35,
    }),
  );
  add(g, fr, M.white);
  // two white radiators under the truss, a foil cargo module below the node, a cupola above
  add(
    g,
    [-1.75, 1.75].flatMap((x) =>
      [0, 1, 2].map((k) => box(0.78, 0.62, 0.03, x, 2.75 + k * 0.68, -5.1, 0, k % 2 ? 0.16 : -0.16)),
    ),
    M.white,
  );
  add(
    g,
    [-1.75, 1.75].map((x) => box(0.05, 2.1, 0.05, x, 3.2, -5.16)),
    M.metal,
  );
  const cargo = mesh(
    new THREE.CylinderGeometry(0.66, 0.66, 1.9, 28),
    new THREE.MeshStandardMaterial({ map: T.foilTexture(), roughness: 0.36, metalness: 0.5 }),
  );
  cargo.position.set(0, -2.3, -3.4);
  g.add(cargo);
  add(
    g,
    [cyl(0.72, 0.14, 0, -1.6, -3.4), cyl(0.72, 0.14, 0, -3.2, -3.4), cyl(0.4, 0.3, 0, -3.4, -3.4)],
    M.white,
  );
  // port: ring, petals, latches, target cross
  const ring = mesh(new THREE.TorusGeometry(0.86, 0.12, 14, 56), M.metal);
  port.add(ring);
  const hatch = new THREE.Group();
  hatch.position.set(-0.78, 0, 0.02);
  port.add(hatch);
  const inner = mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 40), M.black);
  inner.rotation.x = Math.PI / 2;
  inner.position.set(0.78, 0, -0.03);
  hatch.add(inner);
  // lit cabin behind the hatch, seen once it swings open
  const cabin = new THREE.Mesh(
    new THREE.CircleGeometry(0.8, 40),
    new THREE.MeshBasicMaterial({ map: T.cabinTexture() }),
  );
  cabin.position.z = -0.075;
  port.add(cabin);
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Shape();
    s.moveTo(-0.26, 0);
    s.lineTo(0.26, 0);
    s.lineTo(0.13, 0.36);
    s.lineTo(-0.13, 0.36);
    const p = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), M.metal);
    const a = (i * Math.PI * 2) / 3;
    p.position.set(Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0.1);
    p.rotation.set(0.5, 0, -a, "ZYX");
    port.add(p);
  }
  const la: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 12; i++) {
    const b = box(0.1, 0.16, 0.14, 0, 1.02, 0);
    b.rotateZ((i / 12) * 6.283);
    la.push(b);
  }
  port.add(mesh(mergeGeometries(la)!, M.red));
  const tgt = new THREE.Mesh(
    mergeGeometries([box(0.62, 0.05, 0.03), box(0.05, 0.62, 0.03)])!,
    new THREE.MeshBasicMaterial({ color: "#ffffff" }),
  );
  tgt.position.set(0.78, 0, 0.02);
  hatch.add(tgt);
  const tr2 = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.45, 40),
    new THREE.MeshBasicMaterial({ color: "#ffffff" }),
  );
  tr2.position.set(0.78, 0, 0.02);
  hatch.add(tr2);
  g.add(port);
  return { group: g, port, hatch };
}
