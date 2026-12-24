/* The house itself: street, green tiled block with its sliding front, chapter bands, steel frame, stairs and lift. */
import * as THREE from "three";
import { smooth, span } from "../../_shared/kit";
import { STOPS, type StopId } from "../stops";
import { Parts, type Kit } from "./kit";
import { BAND_EXPERIENCE, BAND_PROJECTS, RIGHT, ROOF, SPOTS } from "./plan";

const LOAD: Partial<Record<StopId, string>> = {
  delivo: "Parcel",
  tradyon: "Question",
  akin: "Ticket",
  fieldops: "Order",
  ehr: "Patient",
  ecommerce: "Restock",
  ticketing: "Seat",
  copytrading: "Trade",
};
const RED = "#e4502e",
  WHITE = "#fffaf0";

function tiles(kit: Kit) {
  const t = kit.texture(512, 512, (g, W) => {
    const tones = ["#1f7056", "#1a634b", "#24795e", "#1d6a51", "#17594390"];
    g.fillStyle = "#124434";
    g.fillRect(0, 0, W, W);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 8; x++) {
        g.fillStyle = tones[(x * 7 + y * 5 + ((x * y) % 3)) % 5];
        g.fillRect(x * 64 + (y % 2) * 32 + 1.5, y * 32 + 1.5, 61, 29);
        if (y % 2 && x === 7) g.fillRect(-32 + 1.5, y * 32 + 1.5, 61, 29);
        g.fillStyle = "rgba(255,255,255,.1)";
        g.fillRect(x * 64 + (y % 2) * 32 + 3, y * 32 + 3, 58, 4);
      }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return kit.keep(new THREE.MeshStandardMaterial({ map: t, roughness: 0.3, envMapIntensity: 0.9 }));
}
/** a block whose tile picture keeps its size, whatever the size of the block */
function tiled(
  kit: Kit,
  mat: THREE.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) {
  const g = kit.keep(new THREE.BoxGeometry(w, h, d)),
    p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++)
    uv.setXY(
      i,
      (Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i)) / 6,
      (Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i)) / 6,
    );
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function createBuilding(kit: Kit) {
  const group = new THREE.Group(),
    p = new Parts(),
    tile = tiles(kit);

  /* ---- street */
  p.slab(70, 0.35, 26, 0, 0, 3, "#f3dcb8");
  p.slab(70, 0.4, 0.8, 0, 0, 16.2, WHITE);
  for (let i = 0; i < 7; i++) p.slab(1.6, 0.05, 7, -27 + i * 3, 0.02, 22, WHITE);
  // the post van that Delivo's parcels leave in
  const vx = 23,
    vz = 10.5;
  p.box(7.2, 3.4, 3.4, vx, 0.9, vz, WHITE, { r: 0.3 }).box(2.6, 2.3, 3.3, vx + 4.6, 0.9, vz, RED, { r: 0.4 });
  p.box(1.4, 1.1, 3.34, vx + 5.1, 2, vz, "#29424a", { r: 0.1 }).box(7.24, 0.5, 3.44, vx, 1.7, vz, RED, {
    r: 0.05,
  });
  for (const x of [-2.2, 4.4])
    for (const z of [-1.5, 1.5]) p.tube(0.8, 0.8, 0.5, vx + x, 0.65, vz + z, "#23292b", { rx: Math.PI / 2 });
  p.person(-20, 0.35, 7, { shirt: "#f2b92c", ry: 0.8 }).person(-9.5, 0.35, 9, { shirt: "#5fa8d3", ry: -0.7 });
  // two street lamps
  for (const x of [-31, 33])
    p.tube(0.22, 0.14, 11, x, 0.3, 8, "#20413a").box(2.6, 0.3, 0.7, x + (x < 0 ? 1 : -1), 11.2, 8, "#20413a");

  /* ---- the rest of the city, as plain blocks of a site model */
  const town = new Parts();
  const lots: [number, number, number, number, number][] = [
    [-62, -34, 20, 26, 16],
    [-39, -40, 18, 38, 16],
    [-24, -58, 16, 50, 14],
    [34, -36, 18, 30, 16],
    [54, -40, 20, 22, 18],
    [40, -62, 16, 46, 14],
    [73, -58, 18, 36, 16],
    [-82, -56, 20, 42, 16],
    [94, -50, 20, 26, 16],
    [-104, -48, 20, 28, 16],
    [14, -74, 22, 34, 14],
    [118, -70, 24, 44, 16],
  ];
  lots.forEach(([x, z, w, h, d], i) => {
    const c = i % 2 ? "#ffffff" : "#ececec";
    town.slab(w, h, d, x, 0, z, c).slab(w + 0.8, 0.8, d + 0.8, x, h, z, "#ffffff");
    if (i % 3 === 0) town.slab(w * 0.4, 4, d * 0.4, x + 2, h, z, c);
    for (let a = 0; a < Math.floor(w / 4); a++)
      for (let b = 0; b < Math.floor(h / 6); b++)
        town.slab(
          1.7,
          2.8,
          0.2,
          x - w / 2 + 2.6 + a * 4,
          3 + b * 6,
          z + d / 2,
          (a * 3 + b * 5 + i) % 4 ? "#c2b6b0" : "#ffffff",
        );
  });
  town.slab(420, 1, 300, 0, -1, -60, "#ececec");
  const cityPaint = kit.keep(
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, envMapIntensity: 0.6 }),
    ),
    city = town.mesh(cityPaint);
  city.castShadow = city.receiveShadow = false;
  group.add(city);

  /* ---- backs and sides: what is behind the rooms when they slide out */
  p.slab(20.4, 34.4, 0.5, 6.7, 0, -7.6, "#6a4a3e");
  p.slab(33.6, 24.5, 0.5, 0, 39, -7.6, "#38596a");
  group.add(
    tiled(kit, tile, 0.7, 34.4, 8.1, 16.95, 0, -3.75),
    tiled(kit, tile, 0.7, 34.4, 8.1, -2.85, 0, -3.75),
  );
  for (const x of [-2.85, 16.95])
    p.slab(0.72, 34.4, 0.34, x, 0, 0.42, WHITE).slab(0.26, 34.4, 0.1, x, 0, 0.58, "#d8734f");

  /* ---- the green front, cut off and pushed aside like a sliding door */
  const front = new THREE.Group(),
    f = new Parts(),
    fw = 19.6,
    fh = 33.8,
    cols = [-7, -2.35, 2.35, 7],
    rows = [12.9, 20.6, 28.3];
  // the wall is built from strips, so its windows are real openings
  const wall = (x0: number, x1: number, y0: number, y1: number) =>
    front.add(tiled(kit, tile, x1 - x0, y1 - y0, 0.8, (x0 + x1) / 2, y0, 0));
  const ww = 3,
    wh = 4.6;
  let y0 = 7.6;
  for (const y of [...rows, fh]) {
    wall(-fw / 2, fw / 2, y0, y);
    if (y === fh) break;
    let x0 = -fw / 2;
    for (const c of [...cols, fw / 2 + ww / 2]) {
      wall(x0, c - ww / 2, y, y + wh);
      x0 = c + ww / 2;
    }
    y0 = y + wh;
  }
  wall(-fw / 2, -2.1, 0.4, 7.6);
  wall(2.1, fw / 2, 0.4, 7.6);
  f.slab(fw + 0.5, 0.5, 1.3, 0, fh, 0, WHITE).slab(fw + 0.2, 0.55, 1.1, 0, 7.4, 0.05, WHITE);
  const curtains = ["#f2b92c", "#f0715a", "#8fc7d6", "#fff2cf"];
  rows.forEach((y, r) =>
    cols.forEach((x, c) => {
      f.box(ww + 0.5, 0.3, 1.5, x, y - 0.2, 0.2, WHITE).box(ww + 0.3, 0.34, 1, x, y + wh - 0.1, 0.1, WHITE);
      f.slab(0.2, wh, 0.5, x - ww / 2 + 0.1, y, 0, WHITE).slab(0.2, wh, 0.5, x + ww / 2 - 0.1, y, 0, WHITE);
      f.slab(0.14, wh, 0.2, x, y, 0, WHITE).slab(ww, 0.14, 0.2, x, y + wh * 0.62, 0, WHITE);
      const col = curtains[(r * 3 + c) % 4];
      f.box(0.7, wh - 0.3, 0.12, x - 0.95, y + 0.1, -0.25, col).box(
        0.7,
        wh - 0.3,
        0.12,
        x + 0.95,
        y + 0.1,
        -0.25,
        col,
      );
      if ((r + c) % 2) {
        f.box(2.4, 0.5, 0.6, x, y + 0.05, 0.75, "#d8734f");
        for (let k = 0; k < 6; k++)
          f.ball(
            0.3,
            x - 1 + k * 0.4,
            y + 0.75 + (k % 2) * 0.16,
            0.75,
            ["#4c9a63", "#f6d6e0", "#3f8757"][k % 3],
          );
      }
    }),
  );
  f.slab(0.24, 6.9, 1, -2, 0.4, 0.1, WHITE)
    .slab(0.24, 6.9, 1, 2, 0.4, 0.1, WHITE)
    .box(1.84, 6.2, 0.24, -0.95, 0.5, 0, RED)
    .box(1.84, 6.2, 0.24, 0.95, 0.5, 0, RED);
  f.box(1.1, 2.2, 0.1, -0.95, 3.6, 0.13, "#ffe7a8").box(1.1, 2.2, 0.1, 0.95, 3.6, 0.13, "#ffe7a8");
  f.box(5.6, 0.3, 2.4, 0, 7, 1.2, WHITE);
  front.add(f.mesh(kit.paint));
  const glow = new THREE.Mesh(
    kit.keep(new THREE.PlaneGeometry(fw - 0.4, 21.6)),
    kit.solid("#ffdf9b", { emissive: "#ffc76a", emissiveIntensity: 0.75 }),
  );
  glow.position.set(0, 23.2, -0.36);
  front.add(glow);
  const uday = kit.letters(
    "UDAY",
    3.7,
    0.9,
    kit.solid("#ffd98a", { roughness: 0.35, emissive: "#ffb648", emissiveIntensity: 0.18 }),
    1.08,
  );
  uday.group.position.set(0, 8.35, 0.4);
  front.add(uday.group);
  front.position.z = 1.1;
  group.add(front);

  /* ---- shaft: landings, stairs, lift */
  const shaftFloors = [1.2, 12.4, 20.1, 27.8, 40.1, 47.8, 55.5];
  for (let k = 0; k < shaftFloors.length; k++) {
    const y = shaftFloors[k],
      top = shaftFloors[k + 1] ?? ROOF,
      steps = 9;
    p.slab(4.9, 0.5, 2.6, 0, y - 0.5, -6, "#efe3cd");
    for (let i = 0; i < steps * 2; i++) {
      const up = i < steps,
        a = up ? i : i - steps;
      p.slab(
        0.4,
        0.2,
        1.1,
        up ? -1.7 + a * 0.4 : 1.7 - a * 0.4,
        y + ((i + 1) / (steps * 2)) * (top - y) - 0.25,
        up ? -4.4 : -5.7,
        WHITE,
      );
    }
  }
  p.slab(5, 62, 0.2, 0, 1, -7.2, "#f0c69a");
  p.slab(0.14, 62, 0.14, -2.1, 1, 0.1, WHITE).slab(0.14, 62, 0.14, 2.1, 1, 0.1, WHITE);
  const lift = new THREE.Group(),
    l = new Parts();
  l.slab(3.8, 0.24, 2.6, 0, 0, 0, RED).slab(3.8, 0.24, 2.6, 0, 4, 0, RED);
  for (const x of [-1.8, 1.8]) for (const z of [-1.2, 1.2]) l.slab(0.14, 4, 0.14, x, 0.1, z, WHITE);
  l.slab(3.6, 3.8, 0.08, 0, 0.2, -1.2, "#ffe2a6").person(-0.9, 0.24, -0.3, { shirt: RED });
  lift.add(l.mesh(kit.paint));
  lift.position.set(0, 1.2, -1.5);
  group.add(lift);
  // what the lift brings to each floor
  const loads = STOPS.map((stop) => {
    const word = LOAD[stop.id];
    if (!word) return null;
    const m = kit.plate(word, { size: 0.5, bg: "#fffdf6", edge: stop.tint, w: 2.1, flat: true });
    m.position.set(0.55, 1.9, 0.7);
    m.visible = false;
    lift.add(m);
    return m;
  });

  /* ---- chapter bands: a storey-high slab with the word on it */
  const band = (
    x0: number,
    x1: number,
    b: { y: number; h: number },
    color: string,
    word: string,
    size: number,
    ink: string,
  ) => {
    const w = x1 - x0,
      x = (x0 + x1) / 2;
    p.slab(w, b.h, 8.6, x, b.y, -3.3, color)
      .slab(w + 0.4, 0.3, 9.2, x, b.y - 0.1, -3.2, WHITE)
      .slab(w + 0.4, 0.3, 9.2, x, b.y + b.h - 0.2, -3.2, WHITE);
    const made = kit.letters(word, size, 0.9, kit.solid(ink, { roughness: 0.35 }), 1.03);
    made.group.position.set(x, b.y + (b.h - size) / 2 + 0.02, 1);
    group.add(made.group);
    return made.items;
  };
  const experience = band(-3.2, 17.3, BAND_EXPERIENCE, "#174f3d", "EXPERIENCE", 2.3, "#ffc93c");
  const projects = band(-17, 17, BAND_PROJECTS, RED, "PROJECTS", 3.3, "#ffffff");

  /* ---- steel frame of the upper block */
  const steel = (x: number, y: number, z: number, h: number) =>
    p
      .slab(0.9, h, 0.2, x, y, z - 0.35, RED)
      .slab(0.9, h, 0.2, x, y, z + 0.35, RED)
      .slab(0.2, h, 0.6, x, y, z, "#c43f20");
  for (const x of [-17, 17]) for (const z of [0.1, -7]) steel(x, 39, z, 24.2);
  for (const x of [-17, 17])
    for (let k = 0; k < 3; k++) {
      const y = 39.2 + k * 7.7;
      p.slab(0.3, 0.6, 7, x, y + 7, -3.4, RED);
      p.slab(0.24, Math.hypot(7, 6.8), 0.4, x, y + 3.5 - Math.hypot(7, 6.8) / 2, -3.4, RED, {
        rx: Math.PI / 4,
      });
      p.slab(0.24, Math.hypot(7, 6.8), 0.4, x + 0.02, y + 3.5 - Math.hypot(7, 6.8) / 2, -3.4, RED, {
        rx: -Math.PI / 4,
      });
    }
  // the props that carry the overhang on the left
  for (const z of [-0.6, -6.4]) {
    p.slab(0.9, 34, 0.9, -16, 0.4, z, WHITE);
    p.slab(0.55, 17, 0.55, -10, 18, z, WHITE, { rz: -0.96 });
  }
  p.slab(5, 0.5, 7, 0, 62.6, -3.6, WHITE);
  group.add(p.mesh(kit.paint));

  const tint = new THREE.Color();
  let frontAt = 0; // 0 pushed aside, 1 in place
  const bounce = [new Float32Array(10), new Float32Array(8)];
  return {
    group,
    front,
    city,
    lift,
    experience,
    projects,
    /** shows what the lift carries at this stop */
    cargo(stop: number) {
      loads.forEach((m, i) => m && (m.visible = i === stop));
    },
    /** the town takes the colour of the hour: warm by the street, cool higher up, blue at the roof */
    dusk(at: number) {
      const hours: [number, string][] = [
        [0, "#f5c294"],
        [5, "#f0b08e"],
        [6, "#a8d3d3"],
        [11, "#7fa9c4"],
        [13, "#7088ab"],
        [14, "#4c6a94"],
      ];
      const i = Math.max(0, hours.findIndex((x) => x[0] >= at) - 1),
        [a, from] = hours[i],
        [b, to] = hours[i + 1];
      cityPaint.color.set(from).lerp(tint.set(to), Math.min(1, Math.max(0, (at - a) / (b - a))));
    },
    /** 0 = pushed aside, 1 = closed */
    setFront(v: number) {
      frontAt = v;
      const k = smooth(v);
      front.position.x = -13 + (RIGHT - 2.4 + 13) * k;
      front.position.z = 1.1 + smooth(span(v, 0, 0.16)) * 1.5; // clear of the letters of the band
      front.rotation.y = Math.sin(Math.PI * k) * 0.05;
    },
    get frontAt() {
      return frontAt;
    },
    /** the letters of a chapter word hop, one after the other; `v` runs 0..1 */
    hop(which: 0 | 1, v: number) {
      const items = which ? projects : experience;
      items.forEach((m, i) => {
        const a = span(v, i * 0.06, i * 0.06 + 0.4),
          y = Math.sin(Math.PI * a) * 0.55;
        bounce[which][i] = y;
        m.position.y = y;
        m.rotation.x = -y * 0.25;
      });
    },
    floorOf: (id: keyof typeof SPOTS) => SPOTS[id]?.floor ?? 1.2,
  };
}
export type Building = ReturnType<typeof createBuilding>;
