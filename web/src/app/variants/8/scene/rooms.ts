import * as THREE from "three";
import { rng } from "../../_shared/kit";
import { STOPS, stopIndex } from "../stops";
import { D, V, woodTexture, type Kit } from "./lib";
import { N, type Track } from "./track";

type Paint = (g: CanvasRenderingContext2D, w: number, h: number) => void;
type Room = { floor: string; wall: string; paint?: Paint };
export const WALL_Z = -13;

/* What is painted on the wall behind each machine. Everything belongs to the subject of that stop. */
const stripes =
  (c: string): Paint =>
  (g, w, h) => {
    g.fillStyle = c;
    for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 64, h);
  };
const lines =
  (c: string, step: number, wide: number, both = false): Paint =>
  (g, w, h) => {
    g.fillStyle = c;
    for (let y = step; y < h; y += step) g.fillRect(0, y, w, wide);
    if (both) for (let x = step; x < w; x += step) g.fillRect(x, 0, wide, h);
  };
const rays =
  (c: string): Paint =>
  (g, w, h) => {
    g.fillStyle = c;
    for (let k = 0; k < 24; k += 2) {
      const a = (k / 24) * 6.2832,
        b = ((k + 1) / 24) * 6.2832;
      g.beginPath();
      g.moveTo(w / 2, h * 0.72);
      g.lineTo(w / 2 + Math.cos(a) * w, h * 0.72 + Math.sin(a) * w);
      g.lineTo(w / 2 + Math.cos(b) * w, h * 0.72 + Math.sin(b) * w);
      g.fill();
    }
  };
/** roofs of a town, for the evenings out */
const town =
  (c: string, lit: string): Paint =>
  (g, w, h) => {
    const r = rng(12);
    for (let x = 0; x < w;) {
      const bw = 90 + r() * 90,
        bh = 210 + r() * 300;
      g.fillStyle = c;
      g.fillRect(x, h - bh, bw - 10, bh);
      g.fillStyle = lit;
      for (let y = h - bh + 26; y < h - 40; y += 52)
        for (let q = x + 18; q < x + bw - 34; q += 36) if (r() > 0.45) g.fillRect(q, y, 16, 24);
      x += bw;
    }
  };
/** long routes across a chart of the sea, for freight */
const routes =
  (c: string): Paint =>
  (g, w, h) => {
    g.strokeStyle = c;
    g.lineWidth = 9;
    g.setLineDash([26, 20]);
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.arc(w * (0.14 + k * 0.19), h * 1.02, w * (0.16 + (k % 3) * 0.07), Math.PI, 0);
      g.stroke();
    }
  };
/** shelves, for the stock room */
const shelves =
  (c: string, box: string): Paint =>
  (g, w, h) => {
    const r = rng(5);
    for (let y = 190; y < h; y += 200) {
      g.fillStyle = c;
      g.fillRect(0, y, w, 16);
      g.fillStyle = box;
      for (let x = 10; x < w - 90;) {
        const bw = 60 + r() * 80,
          bh = 60 + r() * 70;
        if (r() > 0.25) g.fillRect(x, y - bh, bw, bh);
        x += bw + 14;
      }
    }
  };
const crosses =
  (c: string): Paint =>
  (g, w, h) => {
    g.fillStyle = c;
    for (let y = 60, k = 0; y < h; y += 130, k++)
      for (let x = k % 2 ? 60 : 125; x < w; x += 130) {
        g.fillRect(x - 24, y - 8, 48, 16);
        g.fillRect(x - 8, y - 24, 16, 48);
      }
  };
const blocks =
  (c: string): Paint =>
  (g, w, h) => {
    g.strokeStyle = c;
    g.lineWidth = 8;
    for (let y = 60, k = 0; y < h; y += 170, k++)
      for (let x = k % 2 ? 30 : 140; x < w; x += 220) {
        g.strokeRect(x, y, 110, 90);
        g.beginPath();
        g.moveTo(x + 110, y + 45);
        g.lineTo(x + 220, y + 45);
        g.stroke();
      }
  };

const ROOMS: Record<string, Room> = {
  intro: { floor: "#eec184", wall: "#d3e8dc", paint: stripes("#c4dfd0") },
  about: { floor: "#9ccbb8", wall: "#fbe2ae", paint: rays("#f8d791") },
  // Experience: one warm room
  experience: { floor: "#ffd796", wall: "#ee6a51", paint: rays("#e75c42") },
  akin: { floor: "#f3b98d", wall: "#f9c9ae", paint: town("#f4b797", "#ffe9bd") },
  tradyon: { floor: "#f7dba4", wall: "#f08f6e", paint: lines("#f4a184", 86, 5, true) },
  delivo: { floor: "#8dbba6", wall: "#fbd593", paint: routes("#f2bd68") },
  // Projects: through the wall into a cool one
  projects: { floor: "#f8c02f", wall: "#2a5ccb", paint: stripes("#2553bb") },
  fieldops: { floor: "#e6cfa1", wall: "#9dbdf0", paint: shelves("#86a9e4", "#8fb2ea") },
  ehr: { floor: "#5fb0a8", wall: "#cdeae5", paint: crosses("#b4ddd6") },
  ecommerce: { floor: "#f07a5c", wall: "#2f66d0", paint: lines("#3b73dc", 120, 60) },
  ticketing: { floor: "#58a97f", wall: "#1f4396", paint: rays("#274fa9") },
  copytrading: { floor: "#f4cf77", wall: "#bcd6fa", paint: blocks("#a5c5f3") },
  skills: { floor: "#efc78c", wall: "#3a8f70", paint: stripes("#348567") },
  education: { floor: "#7fb99e", wall: "#fdf1d6", paint: lines("#c9dcf0", 70, 5) },
  contact: { floor: "#e9604a", wall: "#f9c53b", paint: rays("#f6b91f") },
};
/** Walls with a round hole in them, between one chapter and the next. */
const DOORS: [string, string][] = [
  ["about", "#f0765c"],
  ["delivo", "#3a6bd8"],
  ["copytrading", "#47a081"],
];

export function buildRooms(track: Track, kit: Kit) {
  const groups = Array.from({ length: N }, () => new THREE.Group()),
    root = new THREE.Group(),
    grain = woodTexture("#ffffff", "#8f8274", 21);
  root.add(...groups);
  grain.repeat.set(0.06, 0.06);
  STOPS.forEach((stop, i) => {
    const look = ROOMS[stop.id],
      x0 = i ? -D / 2 : -70,
      x1 = i < N - 1 ? D / 2 : 70,
      w = x1 - x0,
      mid = i * D + (x0 + x1) / 2;
    const geo = new THREE.BoxGeometry(w, 60, 60),
      p = geo.attributes.position,
      n = geo.attributes.normal,
      uv = geo.attributes.uv;
    for (let k = 0; k < p.count; k++)
      uv.setXY(
        k,
        Math.abs(n.getX(k)) > 0.5 ? p.getZ(k) : p.getX(k),
        Math.abs(n.getY(k)) > 0.5 ? p.getZ(k) : p.getY(k),
      );
    const floor = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: look.floor, map: grain, roughness: 0.7 }),
    );
    floor.position.set(mid, track.T[i] - 30, 30 + WALL_Z);
    floor.receiveShadow = true;
    groups[i].add(floor);
    const art = kit.canvas(1024, 768, (g) => {
      g.fillStyle = look.wall;
      g.fillRect(0, 0, 1024, 768);
      look.paint?.(g, 1024, 768);
    });
    art.wrapS = THREE.MirroredRepeatWrapping;
    art.wrapT = THREE.ClampToEdgeWrapping;
    const TALL = 30,
      plain = new THREE.MeshStandardMaterial({ map: art, roughness: 0.95 });
    const wg = new THREE.PlaneGeometry(w, TALL),
      wu = wg.attributes.uv;
    for (let k = 0; k < wu.count; k++) wu.setX(k, 0.5 + ((wu.getX(k) - 0.5) * w + (x0 + x1) / 2) / 40);
    const wall = new THREE.Mesh(wg, plain);
    wall.position.set(mid, track.T[i] + TALL / 2, WALL_Z);
    wall.receiveShadow = true;
    groups[i].add(wall);
    // the same paint, up to the ceiling
    const upper = new THREE.Mesh(
      new THREE.PlaneGeometry(w, 60),
      new THREE.MeshStandardMaterial({ color: look.wall, roughness: 0.95 }),
    );
    upper.position.set(mid, track.T[i] + TALL + 30, WALL_Z - 0.05);
    groups[i].add(upper);
    kit.add(kit.box(w, 0.9, 0.35, kit.mats.birch, 0.08), groups[i], mid, track.T[i] + 0.45, WALL_Z + 0.2);
  });

  const pt = V();
  for (const [id, color] of DOORS) {
    const i = stopIndex(id),
      x = (i + 0.5) * D;
    // where the channel crosses this wall
    let lo = track.b[i],
      hi = track.a[i + 1];
    for (let k = 0; k < 40; k++) {
      const m = (lo + hi) / 2;
      if (track.point(m, pt).x < x) lo = m;
      else hi = m;
    }
    const cy = pt.y + 0.5,
      cz = pt.z,
      low = track.T[i + 1] - 1,
      top = track.T[i] + 17,
      zA = WALL_Z,
      zB = 7.5;
    // drawn as (-z, y), then turned to stand across the room
    const s = new THREE.Shape();
    s.moveTo(-zA, low);
    s.lineTo(-zA, top);
    s.lineTo(-zB + 2, top);
    s.quadraticCurveTo(-zB, top, -zB, top - 2);
    s.lineTo(-zB, low);
    s.closePath();
    const hole = new THREE.Path();
    hole.absarc(-cz, cy, 2.3, 0, Math.PI * 2, true);
    s.holes.push(hole);
    const geo = new THREE.ExtrudeGeometry(s, {
      depth: 1.1,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 2,
      curveSegments: 40,
    });
    geo.rotateY(Math.PI / 2);
    const o = kit.mesh(
      geo,
      new THREE.MeshStandardMaterial({ color, roughness: 0.85, emissive: color, emissiveIntensity: 0.22 }),
    );
    o.castShadow = false;
    o.position.set(x - 0.55, 0, 0);
    const ring = kit.mesh(new THREE.TorusGeometry(2.36, 0.26, 12, 48), kit.mats.sun);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(x, cy, cz);
    ring.scale.z = 4;
    const both = new THREE.Group();
    both.add(o, ring);
    both.userData.at = i + 0.5;
    root.add(both);
  }
  return {
    root,
    show(step: number) {
      groups.forEach((g, i) => (g.visible = Math.abs(step - i) < 1.7));
      for (const o of root.children) if (o.userData.at) o.visible = Math.abs(step - o.userData.at) < 1.6;
    },
  };
}

/** Dominoes beside the channel on the way to the next stop. They fall as the marble comes by, and get up again when it rolls back. */
export function buildDominoes(track: Track, kit: Kit) {
  const list: { o: THREE.Group; s: number; i: number }[] = [],
    root = new THREE.Group(),
    p = V(),
    t = V();
  const mats = [kit.mats.tomato, kit.mats.sun, kit.mats.cobalt, kit.mats.cream, kit.mats.green];
  for (const id of ["intro", "akin", "tradyon", "fieldops", "ecommerce"]) {
    const i = stopIndex(id),
      s0 = track.b[i] + 1,
      s1 = track.a[i + 1] - 1;
    for (let k = 0; k < 22; k++) {
      const s = s0 + ((s1 - s0) * k) / 21;
      track.point(s, p);
      track.tangent(s, t, 0.6);
      const j = Math.round(p.x / D);
      if (Math.abs(p.x / D - i - 0.5) < 0.03) continue;
      const o = new THREE.Group();
      o.position.set(p.x, track.T[j], p.z + 2.1);
      o.rotation.y = Math.atan2(-t.z, t.x);
      kit.add(kit.box(0.26, 1.7, 0.95, mats[k % 5], 0.06), o, 0.13, 0.85, 0);
      root.add(o);
      list.push({ o, s, i });
    }
  }
  return {
    root,
    update(s: number, tick: () => void) {
      for (const d of list) {
        d.o.visible = Math.abs(d.s - s) < 60;
        if (!d.o.visible) continue;
        const f = Math.max(0, Math.min(1, (s - d.s + 1.4) / 2)),
          z = -1.08 * f * f;
        if (d.o.rotation.z > -0.6 && z <= -0.6) tick();
        d.o.rotation.z = z;
      }
    },
  };
}
