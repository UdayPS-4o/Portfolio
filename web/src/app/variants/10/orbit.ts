import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ProjectId } from "../_shared/content";
import { SKILLS } from "../_shared/content";
import { clamp, smooth } from "../_shared/kit";
import { M, box, mesh, strut, V } from "./rocket";
import type { Fonts } from "./textures";
import * as T from "./textures";

const add = (g: THREE.Group, parts: THREE.BufferGeometry[], m: THREE.Material) => { const o = mesh(mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!, m); g.add(o); return o; };
const cyl = (r: number, h: number, x = 0, y = 0, z = 0, rx = 0) => { const g = new THREE.CylinderGeometry(r, r, h, 24); if (rx) g.rotateX(rx); g.translate(x, y, z); return g; };

/** Five satellites, one silhouette each. About 1.6 units across. */
export function buildSatellites(): Record<ProjectId, THREE.Group> {
  const mk = () => new THREE.Group();
  // field ops: an old CRT-like bus that carries a new phone-shaped panel and a dish
  const fieldops = mk();
  add(fieldops, [box(0.9, 0.72, 0.7), box(0.7, 0.16, 0.5, 0, -0.44, 0)], M.white); add(fieldops, [box(0.66, 0.44, 0.03, 0, 0.06, 0.36)], M.solar);
  add(fieldops, [box(0.36, 0.7, 0.05, 0.86, 0.1, 0.1, 0, -0.3)], M.black); add(fieldops, [box(0.3, 0.58, 0.02, 0.87, 0.1, 0.135, 0, -0.3)], M.red); add(fieldops, [strut(V(0.4, 0, 0), V(0.8, 0.05, 0.08), 0.05), strut(V(-0.3, 0.3, 0), V(-0.55, 0.75, 0), 0.05)], M.metal);
  const dish = mesh(new THREE.SphereGeometry(0.4, 24, 10, 0, 7, 0, 1), new THREE.MeshStandardMaterial({ color: "#f2f2ee", side: THREE.DoubleSide, roughness: 0.5 })); dish.rotation.z = 2.6; dish.position.set(-0.42, 0.62, 0); dish.position.x -= 0.02; fieldops.add(dish);
  // ehr: a cross with a ring
  const ehr = mk(); add(ehr, [box(1.3, 0.42, 0.42), box(0.42, 1.3, 0.42)], M.white); add(ehr, [box(0.7, 0.2, 0.04, 0, 0, 0.22), box(0.2, 0.7, 0.04, 0, 0, 0.22), box(0.7, 0.2, 0.04, 0, 0, -0.22), box(0.2, 0.7, 0.04, 0, 0, -0.22)], M.red);
  const ring = mesh(new THREE.TorusGeometry(0.92, 0.045, 10, 56), M.metal); ring.name = "spin"; ehr.add(ring); for (let i = 0; i < 4; i++) { const b = mesh(box(0.16, 0.16, 0.16), M.black); b.position.set(Math.cos(i * 1.571 + 0.785) * 0.92, Math.sin(i * 1.571 + 0.785) * 0.92, 0); ring.add(b); }
  // e-commerce: a parcel with tape, handle antenna, side panels
  const ecommerce = mk(); add(ecommerce, [box(0.86, 0.86, 0.86)], M.gold); add(ecommerce, [box(0.18, 0.88, 0.88), box(0.88, 0.02, 0.18, 0, 0.44, 0)], M.red);
  const hd = mesh(new THREE.TorusGeometry(0.24, 0.035, 8, 28, Math.PI), M.metal); hd.position.y = 0.44; ecommerce.add(hd); add(ecommerce, [box(0.62, 0.5, 0.03, 0.88, 0, 0), box(0.62, 0.5, 0.03, -0.88, 0, 0)], M.solar); add(ecommerce, [box(0.66, 0.03, 0.05, 0.88, 0.26, 0), box(0.66, 0.03, 0.05, 0.88, -0.26, 0), box(0.66, 0.03, 0.05, -0.88, 0.26, 0), box(0.66, 0.03, 0.05, -0.88, -0.26, 0)], M.white);
  // ticketing: 50 small tiles around one controller
  const ticketing = mk(); const tiles: THREE.BufferGeometry[] = [], reds: THREE.BufferGeometry[] = []; for (let i = 0; i < 50; i++) { const c = i % 10, r = Math.floor(i / 10), g = box(0.2, 0.15, 0.03); g.translate(0, 0, 0.86); g.rotateX(-(r - 2) * 0.24); g.rotateY((c / 10) * Math.PI * 2 + (r % 2) * 0.31); (i % 7 === 3 ? reds : tiles).push(g); }
  const shell = new THREE.Group(); shell.name = "spin"; shell.add(mesh(mergeGeometries(tiles)!, M.white), mesh(mergeGeometries(reds)!, M.red)); ticketing.add(shell); const core = mesh(new THREE.IcosahedronGeometry(0.4, 1), M.gold); ticketing.add(core);
  // copy trading: two identical bodies, mirrored
  const copytrading = mk(); for (const s of [1, -1]) { const o = mesh(new THREE.OctahedronGeometry(0.42), s > 0 ? M.red : M.white); o.position.y = s * 0.52; o.scale.set(1, 1.05, 1); copytrading.add(o); add(copytrading, [box(0.7, 0.34, 0.03, 0.72, s * 0.52, 0), box(0.7, 0.34, 0.03, -0.72, s * 0.52, 0)], M.solar); }
  add(copytrading, [cyl(0.05, 0.5), cyl(0.5, 0.03)], M.metal);
  return { fieldops, ehr, ecommerce, ticketing, copytrading };
}

export type Tile = { mesh: THREE.Mesh; group: number; item: string; lift: number; flip: number; hot: number };
/** Spacecraft bus with five accordion solar wings: one wing per skill group, one tile per skill. */
export function buildBus(f: Fonts) {
  const g = new THREE.Group();
  const body = mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.1, 10), M.gold); body.rotation.x = Math.PI / 2; g.add(body);
  const c1 = mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.14, 30), M.white); c1.rotation.x = Math.PI / 2; c1.position.z = 0.52; g.add(c1);
  const r = mesh(new THREE.TorusGeometry(0.42, 0.07, 10, 36), M.metal); r.position.z = 0.64; g.add(r); const cr = mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.2, 24), M.red); cr.rotation.x = Math.PI / 2; cr.position.z = 0.64; g.add(cr);
  const atlas = T.tileAtlas(f), back = new THREE.MeshStandardMaterial({ color: "#d3d5d8", roughness: 0.5 });
  const wings: { root: THREE.Group; tiles: Tile[]; mat: THREE.MeshStandardMaterial }[] = []; let n = 0;
  const TW = 1.42, TH = 0.66;
  SKILLS.forEach((s, gi) => {
    const root = new THREE.Group(); root.rotation.z = Math.PI / 2 - (gi * Math.PI * 2) / 5; g.add(root);
    const flipText = Math.cos(root.rotation.z) < -0.01;
    const mat = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.36, metalness: 0.15, emissive: "#ffffff", emissiveMap: atlas, emissiveIntensity: 0.18 });
    const mast = mesh(box(0.7, 0.07, 0.07, 0.75, 0, 0), M.metal); root.add(mast);
    const tiles = s.items.map((item) => {
      const geo = new THREE.BoxGeometry(TW, TH, 0.035), uv = geo.attributes.uv as THREE.BufferAttribute, cx = n % 6, cy = Math.floor(n / 6);
      for (let k = 0; k < uv.count; k++) { let u = uv.getX(k), v = uv.getY(k); if (flipText) { u = 1 - u; v = 1 - v; } uv.setXY(k, (cx + u) / 6, 1 - (cy + 1 - v) / 6); }
      const m = new THREE.Mesh(geo, [back, back, back, back, mat, back]); m.castShadow = false; m.userData.tile = n; root.add(m); n++;
      return { mesh: m, group: gi, item, lift: 0, flip: 0, hot: 0 } as Tile;
    });
    wings.push({ root, tiles, mat });
  });
  const unfold = (t: number) => wings.forEach((w, wi) => {
    const open = clamp(t * 1.5 - wi * 0.1); let x = 1.05, z = 0;
    const rows = Math.ceil(w.tiles.length / 2);
    for (let row = 0; row < rows; row++) {
      const o = smooth(clamp(open * (rows + 1.5) / 2.2 - row * 0.32)); const a = (1 - o) * 1.45 * (row % 2 ? -1 : 1);
      const dx = Math.cos(a) * TW * 0.5, dz = -Math.sin(a) * TW * 0.5;
      x += dx; z += dz;
      for (let c = 0; c < 2; c++) { const tl = w.tiles[row * 2 + c]; if (!tl) continue; const lone = row * 2 + 1 >= w.tiles.length; tl.mesh.position.set(x + row * 0.03, lone ? 0 : (c ? -1 : 1) * (TH / 2 + 0.015), z + tl.lift * 0.5); tl.mesh.rotation.set(tl.flip, a, 0); }
      x += dx; z += dz;
    }
    w.root.visible = t > 0.001;
  });
  return { group: g, wings, unfold };
}

/** The station we dock with. The port faces +z. */
export function buildStation(f: Fonts) {
  const g = new THREE.Group(), port = new THREE.Group();
  const node = mesh(new THREE.CylinderGeometry(1.5, 1.5, 3.4, 44), new THREE.MeshStandardMaterial({ map: T.stationTexture(f), roughness: 0.55 })); node.rotation.x = Math.PI / 2; node.position.z = -2.4; g.add(node);
  const cone = mesh(new THREE.CylinderGeometry(1.5, 1.0, 0.6, 44), M.white); cone.rotation.x = -Math.PI / 2; cone.position.z = -0.4; g.add(cone);
  const hub = mesh(new THREE.CylinderGeometry(1.05, 1.05, 10, 36), new THREE.MeshStandardMaterial({ map: T.hubTexture(), roughness: 0.55 })); hub.rotation.z = Math.PI / 2; hub.position.z = -4.6; g.add(hub);
  for (const x of [-5.1, 5.1]) { const c = mesh(new THREE.SphereGeometry(1.05, 28, 16), M.red); c.position.set(x, 0, -4.6); c.scale.x = 0.5; g.add(c); }
  // truss and wide arrays
  const tr: THREE.BufferGeometry[] = []; for (let i = -10; i < 10; i++) { const x = i * 1.1; tr.push(box(1.1, 0.08, 0.08, x + 0.55, 2.5, -5), box(1.1, 0.08, 0.08, x + 0.55, 3.2, -5), strut(V(x, 2.5, -5), V(x + 1.1, 3.2, -5), 0.06), box(0.06, 0.7, 0.06, x, 2.85, -5)); } tr.push(box(0.3, 2.4, 0.3, 0, 1.8, -4.8)); add(g, tr, M.metal); const handr: THREE.BufferGeometry[] = []; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; handr.push(strut(V(Math.cos(a) * 1.25, Math.sin(a) * 1.25, -0.2), V(Math.cos(a) * 1.55, Math.sin(a) * 1.55, -0.72), 0.045)); } for (const x of [-3.2, 3.2]) handr.push(box(0.5, 0.36, 0.5, x, 1.1, -4), box(0.05, 1.1, 0.05, x, 1.7, -4)); add(g, handr, M.black);
  const pv: THREE.BufferGeometry[] = [], fr: THREE.BufferGeometry[] = []; for (const x of [-10.2, -7.6, 7.6, 10.2]) for (const s of [1, -1]) for (let k = 0; k < 6; k++) { pv.push(box(1.9, 0.82, 0.04, x, 2.85 + s * (1.1 + k * 0.9), -5)); fr.push(box(2.0, 0.05, 0.08, x, 2.85 + s * (0.64 + k * 0.9), -5)); }
  add(g, pv, new THREE.MeshStandardMaterial({ color: "#e08a3c", roughness: 0.35, metalness: 0.3, side: THREE.DoubleSide })); add(g, fr, M.white);
  // port: ring, petals, latches, target cross
  const ring = mesh(new THREE.TorusGeometry(0.86, 0.12, 14, 56), M.metal); port.add(ring); const hatch = new THREE.Group(); hatch.position.set(-0.78, 0, 0.02); port.add(hatch); const inner = mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.06, 40), M.black); inner.rotation.x = Math.PI / 2; inner.position.set(0.78, 0, -0.03); hatch.add(inner);
  // lit cabin behind the hatch, seen once it swings open
  const cabin = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), new THREE.MeshBasicMaterial({ map: T.cabinTexture() })); cabin.position.z = -0.075; port.add(cabin);
  for (let i = 0; i < 3; i++) { const s = new THREE.Shape(); s.moveTo(-0.26, 0); s.lineTo(0.26, 0); s.lineTo(0.13, 0.36); s.lineTo(-0.13, 0.36); const p = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false }), M.metal); const a = (i * Math.PI * 2) / 3; p.position.set(Math.sin(a) * 0.8, Math.cos(a) * 0.8, 0.1); p.rotation.set(0.5, 0, -a, "ZYX"); port.add(p); }
  const la: THREE.BufferGeometry[] = []; for (let i = 0; i < 12; i++) { const b = box(0.1, 0.16, 0.14, 0, 1.02, 0); b.rotateZ((i / 12) * 6.283); la.push(b); } port.add(mesh(mergeGeometries(la)!, M.red));
  const tgt = new THREE.Mesh(mergeGeometries([box(0.62, 0.05, 0.03), box(0.05, 0.62, 0.03)])!, new THREE.MeshBasicMaterial({ color: "#ffffff" })); tgt.position.set(0.78, 0, 0.02); hatch.add(tgt);
  const tr2 = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.45, 40), new THREE.MeshBasicMaterial({ color: "#ffffff" })); tr2.position.set(0.78, 0, 0.02); hatch.add(tr2);
  g.add(port); return { group: g, port, hatch };
}
