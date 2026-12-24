/* The last three floors: five walls of coloured glass, the stair of years, and the light on its rock. */
import * as THREE from "three";
import { EDUCATION, PROJECTS, SKILLS } from "../../_shared/content";
import { rng, smooth } from "../../_shared/kit";
import { TIMELINE } from "../../_shared/story";
import { Build, carve, face, facets, hop, mist, paint, pop, seg, type V3 } from "./lib";
import { CREAM, GOLD, INK, ROSE, group, type Ctx, type P, type Pal, type Station } from "./station";

/** A small sailing boat that points along x. */
function boat(k: Ctx, hull: string, sail: string) {
  const b = new Build(),
    v = (x: number, y: number) => new THREE.Vector2(x, y),
    cut = (p: THREE.Vector2[], depth: number) =>
      new THREE.ExtrudeGeometry(new THREE.Shape(p), { depth, bevelEnabled: false }).translate(
        0,
        0,
        -depth / 2,
      );
  b.add(cut([v(-0.95, 0.42), v(-0.7, 0), v(0.65, 0), v(1.15, 0.42)], 0.8), hull);
  b.box(0, 0.42, 0, 1.5, 0.05, 0.6, "#fff4dd").cyl(0.1, 0.42, 0, 0.05, 2.3, INK);
  b.add(cut([v(0.2, 0.7), v(1, 0.7), v(0.2, 2.4)], 0.05), sail);
  b.add(cut([v(-0.8, 0.7), v(0, 0.7), v(0, 2.1)], 0.05), "#fff8ea");
  return group(b.mesh(k.mat));
}
/** Short waves on the two near sides of a square sea. */
function shoreWaves(b: Build, seed: number, from: number, to: number, c: string) {
  const r = rng(seed);
  for (let i = 0; i < 26; i++) {
    const a = (r() * 2 - 1) * (to - 0.4),
      e = from + r() * (to - from),
      l = 0.5 + r() * 0.7;
    if (i % 2) b.box(a, 0, e, l, 0.03, 0.09, c);
    else b.box(e, 0, a, 0.09, 0.03, l, c);
  }
}

/** A wall with a pointed top. */
function windowShape(w: number, h: number, arch: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h - arch);
  s.quadraticCurveTo(w / 2, h - arch * 0.3, 0, h);
  s.quadraticCurveTo(-w / 2, h - arch * 0.3, -w / 2, h - arch);
  s.closePath();
  return s;
}
const LEAD = "#3b2b56";
/** Rings of wedge-shaped glass around (x, y), like a rose window. */
function rose(
  q: CanvasRenderingContext2D,
  x: number,
  y: number,
  r0: number,
  r1: number,
  rings: number,
  cols: string[],
) {
  const step = (r1 - r0) / rings;
  q.lineWidth = 4;
  q.strokeStyle = LEAD;
  for (let i = 0; i < rings; i++) {
    const n = 12 + i * 4,
      a = r0 + step * i;
    for (let j = 0; j < n; j++) {
      const t0 = ((j + (i % 2) / 2) / n) * Math.PI * 2,
        t1 = t0 + (Math.PI * 2) / n;
      q.beginPath();
      q.arc(x, y, a, t0, t1);
      q.arc(x, y, a + step, t1, t0, true);
      q.closePath();
      q.fillStyle = cols[(j * 2 + i) % cols.length];
      q.fill();
      q.stroke();
    }
  }
  q.beginPath();
  q.arc(x, y, r0, 0, Math.PI * 2);
  q.fillStyle = "#fff3c9";
  q.fill();
  q.stroke();
}
/** One wall of coloured glass: a rose under the arch, the group title, then a pane for every name. */
function glass(k: Ctx, title: string, items: string[], w: number, h: number, arch: number, hues: string[]) {
  const s = 104,
    W = Math.round(w * s),
    H = Math.round(h * s);
  return paint(W, H, (q) => {
    const side = 22, // the strip of small tiles down each edge
      room = W - side * 2 - 26,
      small = 50;
    q.fillStyle = LEAD;
    q.fillRect(0, 0, W, H);
    rose(q, W / 2, arch * s, 26, W * 0.72, 6, hues);
    // a long name takes two lines rather than a smaller size
    q.font = `800 ${small}px ${k.text}`;
    const rows = items.map((n) => {
      const cut = n.lastIndexOf(" ");
      return q.measureText(n).width > room * 1.12 && cut > 0 ? [n.slice(0, cut), n.slice(cut + 1)] : [n];
    });
    const top = arch * s + 8,
      weight = rows.reduce((a, r) => a + (r.length > 1 ? 1.55 : 1), 1.25),
      unit = (H - top - 8) / weight;
    const line = (t: string, y: number, size: number, font: string) => {
      q.font = font.replace("#", `${size}px`);
      const m = q.measureText(t).width;
      if (m > room) q.font = font.replace("#", `${(size * room) / m}px`);
      q.fillText(t, W / 2, y + size * 0.05);
    };
    q.textAlign = "center";
    q.textBaseline = "middle";
    q.fillStyle = LEAD;
    q.fillRect(0, top - 8, W, unit * 1.25 + 8);
    q.fillStyle = "#fff0cf";
    line(title, top + unit * 0.6, Math.min(unit * 0.84, 74), `# ${k.font}`);
    let y = top + unit * 1.25;
    rows.forEach((r, i) => {
      const rh = unit * (r.length > 1 ? 1.55 : 1);
      q.fillStyle = hues[i % 3];
      q.fillRect(side + 5, y, W - side * 2 - 10, rh - 5);
      q.fillStyle = "rgba(255,255,255,.3)"; // light caught in the upper left of each pane
      q.beginPath();
      q.moveTo(side + 5, y);
      q.lineTo(W * 0.42, y);
      q.lineTo(W * 0.3, y + rh - 5);
      q.lineTo(side + 5, y + rh - 5);
      q.fill();
      const tiles = Math.round(rh / 26);
      for (let j = 0; j < tiles; j++)
        for (const x of [2, W - side]) {
          q.fillStyle = hues[(i * 2 + j + 1) % hues.length];
          q.fillRect(x, y + (j * rh) / tiles, side - 2, rh / tiles - 4);
        }
      q.fillStyle = "#2c1f44";
      const size = Math.min(unit * 0.62, small);
      r.forEach((t, j) =>
        line(t, y + (rh - 5) / 2 + (j - (r.length - 1) / 2) * size * 1.12, size, `800 # ${k.text}`),
      );
      y += rh;
    });
  });
}
/* 12. Skills. Five walls of coloured glass, one per group, every name in its own pane. */
export function skills(c: Pal, k: Ctx): Station {
  const b = new Build();
  b.box(0, -1.3, 0, 12.4, 1.3, 12.4, c.a).box(0, 0, 0, 11.9, 0.2, 11.9, "#fff1da");
  for (let i = 0; i < 11; i++) {
    const a = -5.4 + i * 1.08; // a border of tiles along the two near edges
    b.box(a, 0.2, 5.7, 0.9, 0.03, 0.3, i % 2 ? "#e58a9a" : "#f3c04f");
    b.box(5.7, 0.2, a, 0.3, 0.03, 0.9, i % 2 ? "#a9cbe8" : "#a8d5c2");
  }
  const hues = [
    ["#a8d5c2", "#d3eddd", "#83bfa8", "#f7dd9a", "#5fa58f"],
    ["#f7dd9a", "#fcefc4", "#efc565", "#f4b8a0", "#e59a5c"],
    ["#a9cbe8", "#d4e6f5", "#86b4db", "#f7dd9a", "#5b8fc6"],
    ["#f0a3ae", "#fad3d6", "#e58a9a", "#f7dd9a", "#c96580"],
    ["#c9b5e2", "#e5daf2", "#ad93cf", "#f4b8a0", "#8468ad"],
  ];
  // a room open towards the eye: two walls on each side of the far corner, a low one in front. x, z, width, height, arch, faces x
  const at = [
    [-5.4, 2.95, 5.2, 7.3, 1.5, 1],
    [-5.4, -2.45, 5.2, 8.4, 1.5, 1],
    [2, 2.7, 4.6, 4.7, 1.2, 0],
    [-2.45, -5.4, 5.2, 8.4, 1.5, 0],
    [2.95, -5.4, 5.2, 7.3, 1.5, 0],
  ];
  const g = group(),
    walls: THREE.Group[] = [],
    spin = SKILLS.map(() => 1);
  let last = 0;
  SKILLS.forEach((sk, i) => {
    const [x, z, w, h, arch, side] = at[i],
      map = glass(k, sk.title, sk.items, w, h, arch, hues[i]),
      frame = new Build(),
      pane = new THREE.ShapeGeometry(windowShape(w, h, arch), 16),
      uv = pane.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) / w + 0.5, uv.getY(j) / h);
    frame.add(
      new THREE.ExtrudeGeometry(windowShape(w + 0.34, h + 0.26, arch), {
        depth: 0.44,
        bevelEnabled: false,
        curveSegments: 16,
      }).translate(0, 0, -0.46),
      i % 2 ? "#d9727a" : c.a,
    );
    // lit from behind, so the glass keeps its colour whichever way the wall faces
    const face = new THREE.Mesh(pane, mist(new THREE.MeshBasicMaterial({ map }))),
      light = new THREE.Mesh(
        new THREE.PlaneGeometry(w, 3.4),
        mist(new THREE.MeshBasicMaterial({ map: spill(hues[i]), transparent: true, depthWrite: false })),
      );
    face.position.set(0, 0.05, 0.01);
    light.geometry.rotateX(-Math.PI / 2);
    light.position.set(0, 0.02 + i * 0.002, 1.72);
    const wg = group(frame.mesh(k.mat), face, light);
    wg.position.set(x, 0.2, z);
    wg.rotation.y = side ? Math.PI / 2 : 0;
    wg.userData.r = wg.rotation.y;
    walls.push(wg);
  });
  g.add(...walls);
  g.add(b.mesh(k.mat));
  const n = walls.length;
  return {
    g,
    dur: 4,
    marks: SKILLS.map((_, i) => (i / n) * 0.7),
    labels: [],
    tap: (hit) => {
      const i = walls.findIndex((w) => w === hit || w === hit.parent);
      if (i >= 0) spin[i] = 0;
      return i >= 0;
    },
    play: (p, t) => {
      const dt = Math.min(0.1, Math.max(0, t - last));
      last = t;
      walls.forEach((w, i) => {
        spin[i] = Math.min(1, spin[i] + dt * 0.75);
        const q = seg(p, (i / n) * 0.7, (i / n) * 0.7 + 0.3) + smooth(spin[i]);
        w.rotation.y = (w.userData.r as number) + q * Math.PI * 2;
      });
    },
    path: [
      [-3.6, 0.2, 5],
      [-3.4, 0.2, -3.2],
      [4.8, 0.2, -3.2],
      [4.9, 0.2, 1.4],
    ],
  };
}
/** The coloured light a wall of glass throws on the floor, fading out away from it. */
const spill = (hues: string[]) =>
  paint(256, 168, (q) => {
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 6; x++) {
        q.fillStyle = hues[(x * 2 + y * 3) % hues.length];
        q.fillRect(6 + x * 41, y * 33.6, 38, 31);
      }
    const g = q.createLinearGradient(0, 0, 0, 168);
    g.addColorStop(0, "rgba(0,0,0,.85)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    q.globalCompositeOperation = "destination-in";
    q.fillStyle = g;
    q.fillRect(0, 0, 256, 168);
  });

/* 13. Education and the years. A stair with one step for each year; the academy runs beside it from 2023 to 2027. */
export function years(c: Pal, k: Ctx): Station {
  const b = new Build(),
    g = group(),
    first = 2023,
    n = 5,
    deep = 2.7,
    rise = 1.15,
    zAt = (y: number) => 5.4 - (y - first) * deep, // the middle of a year's step
    yAt = (y: number) => 1.15 + (y - first) * rise;
  b.box(0, -1.2, 0, 13, 1.2, 14.2, c.a).box(0, -1.5, 0, 13.5, 0.45, 14.7, CREAM);
  const tread = ["#f7c873", "#f3a58d", "#8fc9b4", "#a9cbe8", "#c9b5e2"];
  for (let i = 0; i < n; i++) {
    const y = first + i;
    b.box(1.7, 0, zAt(y), 8.4, yAt(y), deep, "#fff4dd").box(
      1.7,
      yAt(y),
      zAt(y),
      8.6,
      0.14,
      deep + 0.06,
      tread[i],
    );
    const s = carve(String(y), k.text, 2.5, 0.98, INK, "#ffffff", 800);
    s.position.set(4.4, yAt(y) - 0.56, zAt(y) + deep / 2 + 0.05);
    g.add(s);
  }
  // the academy: one long arcade that climbs with the years
  for (let i = 0; i < n; i++) {
    const y = first + i,
      h = yAt(y) + 2.9;
    b.box(-5, 0, zAt(y), 2.2, h - 2.7, deep, "#d9727a");
    b.arcade(-3.98, h - 2.7, zAt(y), "x", deep, 2.5, 0.24, 2, "#e8899a", 0.62, 0.8);
    b.box(-5.6, h - 2.7, zAt(y), 1, 2.5, deep, "#c95f72").box(
      -5,
      h - 0.2,
      zAt(y),
      2.7,
      0.3,
      deep + 0.1,
      CREAM,
    );
  }
  g.add(b.mesh(k.mat));
  const flagAt = (y: number) => zAt(y);
  // the degree waits on the last step: a mortarboard on a pillar
  const cap = group(
    new Build()
      .cyl(0, 0, 0, 0.95, 0.7, INK, 1.02, 28)
      .add(new THREE.BoxGeometry(3, 0.16, 3).rotateY(Math.PI / 4).translate(0, 0.8, 0), INK)
      .ball(0, 0.92, 0, 0.14, GOLD)
      .box(1, 0.88, 0, 2, 0.05, 0.08, GOLD)
      .cyl(1.98, -0.1, 0, 0.13, 1, GOLD, 0.05, 10)
      .mesh(k.mat),
  );
  g.add(cap);
  // everything dated, standing on its year
  const spot: Record<string, [number, number]> = {
      delivo: [-1.2, 0.45],
      ecommerce: [0.9, 0.05],
      ticketing: [3, 0.3],
      copytrading: [1, 0.2],
      ehr: [-1.5, -0.1],
      tradyon: [0.7, 0.3],
      akin: [3, 0],
    },
    shape: Record<string, (q: Build) => Build> = {
      delivo: (q) =>
        q
          .soft(0, 0, 0, 1.5, 1.2, 1.2, "#d9a066", 0.06)
          .box(0, 1.2, 0, 0.26, 0.02, 1.2, "#f7e3bd")
          .box(0, 0.5, 0.61, 0.26, 0.7, 0.02, "#f7e3bd"),
      ecommerce: (q) =>
        q
          .soft(0, 0, 0, 1.1, 1.2, 0.8, ROSE, 0.06)
          .add(new THREE.TorusGeometry(0.26, 0.06, 6, 14, Math.PI).translate(0, 1.2, 0), INK),
      ticketing: (q) =>
        q
          .soft(0, 0, 0, 1.7, 1, 0.3, GOLD, 0.05)
          .box(0.35, 0.1, 0.16, 0.05, 0.8, 0.02, INK)
          .box(-0.3, 0.6, 0.16, 0.7, 0.12, 0.02, INK),
      copytrading: (q) =>
        q
          .soft(-0.7, 0, 0, 1, 1, 1, "#3f9c86", 0.07)
          .soft(0.7, 0, 0, 1, 1, 1, "#3f9c86", 0.07)
          .box(0, 0.36, 0, 0.6, 0.26, 0.3, INK),
      ehr: (q) =>
        q
          .soft(0, 0, 0, 1.3, 1.3, 0.5, "#fffaf0", 0.06)
          .box(0, 0.28, 0.26, 0.26, 0.76, 0.04, "#3f6fb5")
          .box(0, 0.53, 0.26, 0.76, 0.26, 0.04, "#3f6fb5"),
      tradyon: (q) =>
        [0.5, 0.9, 1.4].reduce(
          (m, h, i) => m.box(-0.45 + i * 0.45, 0, 0, 0.4, h, 0.5, ["#4d5fa8", "#4f9f98", GOLD][i]),
          q,
        ),
      akin: (q) =>
        q
          .soft(0, 0, 0, 1, 1.8, 0.24, INK, 0.06)
          .box(0, 0.14, 0.125, 0.82, 1.5, 0.02, "#f3a6b5")
          .box(0, 1.2, 0.14, 0.6, 0.26, 0.02, "#fffaf0"),
    };
  const dated = TIMELINE.filter((x) => x.id),
    things = dated.map((x) => {
      const m = shape[x.id!](new Build()).mesh(k.mat);
      g.add(m);
      return m;
    }),
    yearOf = (x: { at: string }) => Number(x.at.slice(-4));
  const ids = new Map(PROJECTS.map((p) => [p.id as string, p.short]));
  return {
    g,
    dur: 6,
    marks: TIMELINE.map((_, i) => 0.05 + i * 0.1),
    labels: [
      ...dated.map((x, i) => ({
        text: ids.get(x.id!) ?? x.label,
        at: [0, x.id === "akin" ? 2.05 : 1.55, 0] as V3,
        on: things[i],
        step: TIMELINE.indexOf(x),
      })),
      { text: EDUCATION.school, at: [-4.6, yAt(2024) + 3.1, zAt(2024)], step: 1 },
    ],
    path: [
      [5.2, yAt(2023) + 0.14, zAt(2023) + 0.6],
      [5.2, yAt(2024) + 0.14, zAt(2024) + 0.9],
      [5.2, yAt(2025) + 0.14, zAt(2025) + 0.9],
      [5.2, yAt(2026) + 0.14, zAt(2026) + 0.6],
    ],
    play: (p, t) => {
      things.forEach((m, i) => {
        const x = dated[i],
          y = yearOf(x),
          [dx, dz] = spot[x.id!],
          a = 0.05 + TIMELINE.indexOf(x) * 0.1,
          up = p < a ? 0 : pop(p, a, a + 0.14);
        m.position.set(
          1.2 + dx * 1.05,
          yAt(y) + 0.14 + (1 - Math.min(1, up)) * 2 * (p < a ? 0 : 1),
          flagAt(y) + dz,
        );
        m.scale.setScalar(Math.max(1e-3, up));
      });
      cap.position.set(1.6, yAt(2027) + 0.9 + Math.sin(t * 1.2) * 0.12 + hop(p, 0.84, 1) * 2.2, zAt(2027));
      cap.rotation.y = t * 0.3 + seg(p, 0.84, 1) * Math.PI * 2;
    },
  };
}

/** The endless stair: 14 steps up, and the last one meets the first. */
export const LOOP: P[] = [];
/* 14. Contact. The summit light on its rock, with the endless stair at its foot. */
export function contact(c: Pal, k: Ctx): Station {
  const b = new Build(),
    s = 1.4,
    r = (3 * s) / 14,
    ox = 1.5,
    oz = 1.5,
    y0 = 1.3;
  b.box(0, -1.3, 0, 13, 1.3, 13, "#46549a")
    .box(-0.35, 0, -0.35, 11.5, 0.07, 11.5, "#a9b8e8")
    .box(-0.35, 0, -0.35, 11.1, 0.3, 11.1, "#8f76a8")
    .box(-0.35, 0.3, -0.35, 10.9, 0.12, 10.9, "#d8c0d2");
  shoreWaves(b, 23, 5.55, 6.3, "#8fa3dd");
  // the rock and the tower, ring on ring
  const tx = -3.9,
    tz = -3.9,
    ty = 2.2,
    n = 6,
    seg = 1.15;
  b.box(tx, 0.4, tz, 4, 1.8, 4, "#a386b4").box(tx, ty, tz, 3.7, 0.15, 3.7, "#d8c0d2");
  b.box(tx + 2.4, 0.4, tz - 0.6, 1.2, 1, 2, "#8f76a8").box(tx - 0.6, 0.4, tz + 2.4, 2, 1, 1.2, "#8f76a8");
  for (let i = 0; i < n; i++) {
    const at = (q: number) => 1.45 - (q / n) * 0.5;
    b.cyl(tx, ty + 0.1 + i * seg, tz, at(i), seg, i % 2 ? c.b : c.a, at(i + 1), 36);
  }
  const deck = ty + 0.1 + n * seg;
  b.cyl(tx, deck, tz, 1.45, 0.28, c.c).cyl(tx, deck + 1.75, tz, 1.2, 1.2, c.b, 0.02);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785;
    b.cyl(tx + Math.cos(a) * 0.98, deck + 0.28, tz + Math.sin(a) * 0.98, 0.05, 1.5, c.c);
    b.cyl(tx + Math.cos(a) * 1.35, deck + 0.28, tz + Math.sin(a) * 1.35, 0.03, 0.5, c.a);
  }
  b.at(new THREE.TorusGeometry(1.35, 0.04, 6, 36).rotateX(Math.PI / 2), tx, deck + 0.78, tz, c.a);
  const lampY = deck + 1;
  for (const [y, z] of [
    [3.4, 1.42],
    [5.7, 1.26],
    [8, 1.09],
  ])
    b.door(tx, y, tz + z, "z", 0.42, 0.8, "#ffd97a").door(tx + z, y - 1.1, tz, "x", 0.42, 0.8, "#ffd97a");
  // the jetty where letters leave
  b.box(4.6, 0.3, -3.6, 1, 0.14, 3.6, "#c98f7a")
    .box(4.2, 0.42, -4.9, 0.5, 1.1, 0.5, c.c)
    .soft(4.2, 1.5, -4.9, 0.9, 0.7, 0.7, "#d9727a");
  // endless stair: -x 2, -z 2, +x 5, +z 5
  const dirs: [number, number, number][] = [
    [-1, 0, 2],
    [0, -1, 2],
    [1, 0, 5],
    [0, 1, 5],
  ];
  let x = ox,
    z = oz,
    i = 0;
  const steps: V3[] = [[x, y0, z]];
  for (const [dx, dz, n] of dirs)
    for (let j = 0; j < n; j++) {
      x += dx * s;
      z += dz * s;
      i++;
      steps.push([x, y0 + i * r, z]);
    }
  const tread = "#fff0dc",
    body = "#f0a898",
    lip = 0.2;
  for (let j = 0; j < 13; j++) {
    const [a, y, d] = steps[j];
    b.box(a, y - 1.1, d, s, 1.1 - lip, s, body).box(a, y - lip, d, s, lip, s, tread);
  }
  {
    const [a, y, d] = steps[13],
      e = s / 2;
    const side = (y0: number, y1: number): V3[] => [
      [a + e, y1, d + e],
      [a + e, y0, d + e],
      [a + e, y0, d - e],
      [a + e, y1, d - e],
    ];
    const flat: V3[] = [
      [a - e, y, d - e],
      [a - e, y, d + e],
      [a + e, y, d + e],
      [a + e, y, d - e],
    ];
    b.add(facets([flat, side(y - lip, y)]), tread).add(facets([side(y - 1.1, y - lip)]), body);
  }
  for (const j of [0, 4]) {
    const [a, y, d] = steps[j];
    b.box(a, 0, d, 0.55, y - 1.1, 0.55, "#8f76a8");
  }
  for (const j of [9, 12]) {
    const [a, y, d] = steps[j];
    b.box(a, 0, d, 0.55, y - 1.1, 0.55, "#8f76a8");
  }
  LOOP.length = 0;
  steps.slice(0, 14).forEach((p) => LOOP.push([...p] as P));
  LOOP.push([steps[0][0], steps[0][1], steps[0][2], 1]);
  const g = group(b.mesh(k.mat)),
    lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 20, 14),
      new THREE.MeshBasicMaterial({ color: "#fff0b8" }),
    );
  lamp.position.set(tx, lampY, tz);
  g.add(lamp);
  // the light thins out along the beam; it is brightest right at the lamp
  const fade = paint(4, 128, (q) => {
      const l = q.createLinearGradient(0, 128, 0, 0);
      l.addColorStop(0, "rgba(255,240,184,.62)");
      l.addColorStop(1, "rgba(255,240,184,0)");
      q.fillStyle = l;
      q.fillRect(0, 0, 4, 128);
    }),
    glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: paint(128, 128, (q) => {
          const l = q.createRadialGradient(64, 64, 4, 64, 64, 64);
          l.addColorStop(0, "rgba(255,236,170,.75)");
          l.addColorStop(1, "rgba(255,236,170,0)");
          q.fillStyle = l;
          q.fillRect(0, 0, 128, 128);
        }),
        depthWrite: false,
        depthTest: false,
      }),
    );
  glow.position.copy(lamp.position);
  glow.scale.setScalar(6);
  g.add(glow);
  const cone = (d: number) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(2, 0.35, 13, 28, 1, true).rotateZ(-Math.PI / 2).translate(6.9, 0, 0),
      new THREE.MeshBasicMaterial({
        map: fade,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.rotation.y = d;
    return m;
  };
  const beam = group(cone(0), cone(Math.PI)),
    moored = boat(k, "#d9727a", "#f7dd9a"),
    letter = group(new Build().soft(0, 0, 0, 2.2, 1.45, 0.16, "#fffaf0", 0.05).mesh(k.mat), flap());
  letter.children[1].position.set(0, 0.725, 0.09);
  g.add(moored, letter);
  beam.position.set(tx, lampY, tz);
  g.add(beam);
  return {
    g,
    dur: 3.4,
    marks: [],
    labels: [{ text: "work@udayps.com", at: [4.4, 2.4, -4.9] }],
    path: LOOP.slice(),
    play: (p, t) => {
      beam.rotation.y = t * 0.35 + 0.9;
      moored.position.set(-1.2 + Math.sin(t * 0.12) * 1.6, Math.sin(t * 1.3) * 0.05 - 0.05, 5.95);
      moored.rotation.z = Math.sin(t * 1.1) * 0.05;
      // a letter rises from the box, circles the light and is gone
      const a = p * Math.PI * 2.2 + 0.8,
        r = 7.6 - p * 4.4;
      letter.visible = p > 0 && p < 1;
      letter.position.set(tx + Math.sin(a) * r, 1.6 + p * 11, tz + Math.cos(a) * r * 0.2);
      letter.rotation.set(0.1, Math.PI / 4 + Math.sin(p * 9) * 0.4, Math.sin(p * 14) * 0.12);
      letter.scale.setScalar(
        Math.max(1e-3, Math.sin(Math.min(1, p * 1.15) * Math.PI) * 0.4 + 0.7) * (p > 0.9 ? (1 - p) * 10 : 1) +
          1e-3,
      );
    },
  };
}
/** The folded front of an envelope. */
const flap = () =>
  face(2, 1.28, (q, w, h) => {
    q.fillStyle = "#fffaf0";
    q.fillRect(0, 0, w, h);
    q.strokeStyle = "#d9727a";
    q.lineWidth = 9;
    q.strokeRect(5, 5, w - 10, h - 10);
    q.beginPath();
    q.moveTo(5, 5);
    q.lineTo(w / 2, h * 0.58);
    q.lineTo(w - 5, 5);
    q.stroke();
  });
