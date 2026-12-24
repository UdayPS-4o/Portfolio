/* Skills on sticky notes, the years with the college, and the letter at the end. */
import * as THREE from "three";
import { EDUCATION, PERSON, PROJECTS, SKILLS } from "../../_shared/content";
import { TIMELINE } from "../../_shared/story";
import { clamp, lerp, rng } from "../../_shared/kit";
import { Geo, PAL, TAU, drawn, panel, poly, words } from "./lib";
import { Part, Stage, ease } from "./stage";
import { onFace } from "./work";

const MAGNETS = [PAL.red, PAL.blue, PAL.green, PAL.ink, PAL.orange];
export const NOTE_COLORS = ["#6fb4ff", "#ffd84a", "#ff9dbb", "#ffa45c", "#ffffff"];

/* --------------------------------------------------------------- skills --- */
export type Note = { part: Part; group: number; home: THREE.Vector2 };
export type SkillsStage = {
  notes: Note[];
  drop: (p: Part) => void;
  sorted: () => boolean;
  shuffle: () => void;
  tidy: () => void;
};
export function skills(s: Stage, upright: boolean): SkillsStage {
  const { hand } = s.ctx.fonts,
    r = rng(12),
    STEP = 2.42,
    ROW = upright ? 1.92 : 2.86,
    TALL = upright ? 1.8 : 2.28,
    notes: Note[] = [];
  /* every group is one row; on a phone the notes run on, six to a row, so that they stay large enough to read */
  const per = upright ? 6 : 9;
  let z = 0;
  const places: { x: number; z: number }[][] = [];
  const heads: THREE.Mesh[] = [];
  let placed = 0;
  const title = (t: string, at: number, gi: number) => {
    const m = s.word(t.replace("& ", "&\n"), 0.98, 0, at, "#0b4a34", 0.2 + gi * 0.05);
    m.position.x = -9.5 - m.geometry.parameters.width / 2;
    return m;
  };
  SKILLS.forEach((g, gi) => {
    if (upright) {
      places.push(
        g.items.map((_, i) => ({
          x: ((placed + i) % per) * STEP - 6.05,
          z: Math.floor((placed + i) / per) * ROW,
        })),
      );
      placed += g.items.length;
      z = Math.floor((placed - 1) / per) * ROW;
      return;
    }
    heads.push(title(g.title, gi * ROW, gi));
    places.push(g.items.map((_, i) => ({ x: -8.1 + i * STEP, z: gi * ROW })));
    z = gi * ROW;
  });
  const mid = z / 2;
  heads.forEach((h) => (h.position.z -= mid));
  const curl = new THREE.PlaneGeometry(2.28, TALL, 6, 6);
  const p = curl.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      d = Math.max(0, (-y * 2) / TALL) ** 2;
    p.setZ(i, d * (0.2 + 0.12 * (x + 0.93)));
  }
  curl.computeVertexNormals();
  curl.rotateX(-Math.PI / 2);
  const round = upright ? 0.19 : 0.27;
  SKILLS.forEach((g, gi) => {
    const magnet = new Geo().cyl(round, round * 1.12, 0.3, MAGNETS[gi], 0, 0, 0, 20).build();
    g.items.forEach((name, i) => {
      const at = places[gi][i],
        part = s.part(null, { x: at.x, z: at.z - mid, lay: "grow", delay: (gi + i) * 0.03, r: 0.9 }),
        cv = document.createElement("canvas"),
        high = Math.round((252 * TALL) / 2.28);
      cv.width = 252;
      cv.height = high;
      const c = cv.getContext("2d")!;
      c.fillStyle = NOTE_COLORS[gi];
      c.fillRect(0, 0, 252, high);
      c.fillStyle = "rgba(20,35,60,.07)";
      c.fillRect(0, 0, 252, 30);
      c.fillStyle = PAL.ink;
      c.textAlign = "center";
      c.textBaseline = "middle";
      const lines = name.replace("(Expo)", "Expo").split(/(?<=\/) | (?!\/)/);
      let px = lines.length > 2 ? 52 : 64;
      c.font = `400 ${px}px ${hand}`;
      while (Math.max(...lines.map((l) => c.measureText(l).width)) > 238 && px > 20)
        c.font = `400 ${--px}px ${hand}`;
      lines.forEach((l, k) => c.fillText(l, 126, high / 2 + 22 + (k - (lines.length - 1) / 2) * px * 0.95));
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      const m = new THREE.Mesh(
        curl,
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.85,
          side: THREE.DoubleSide,
          envMapIntensity: 0.3,
        }),
      );
      m.castShadow = m.receiveShadow = true;
      const hold = drawn(magnet, s.mats, true);
      hold.position.set((r() - 0.5) * 0.3, 0.03, 0.2 - TALL / 2);
      part.body.add(m, hold);
      part.body.rotation.y = (r() - 0.5) * 0.12;
      notes.push({ part, group: gi, home: new THREE.Vector2(at.x, at.z - mid) });
    });
  });
  const glide = (list: { n: Note; x: number; z: number }[]) => {
    s.stopTweens();
    list.forEach(({ n, x, z: tz }, i) => {
      const pos = n.part.root.position,
        fx = pos.x,
        fz = pos.z;
      s.tween(
        0.7,
        (k) => {
          pos.x = lerp(fx, x, k);
          pos.z = lerp(fz, tz, k);
          n.part.hop = Math.sin(k * Math.PI) * 1.6;
        },
        i * 0.012,
      );
    });
    s.ctx.sfx("whoosh");
  };
  let messy = false;
  const api: SkillsStage = {
    notes,
    /** A dropped note settles in the nearest place and swaps with whatever hangs there. */
    drop(part) {
      const n = notes.find((q) => q.part === part);
      if (!n) return;
      let best = notes[0],
        d = 1e9;
      for (const q of notes) {
        const e = Math.hypot(q.home.x - part.x, q.home.y - part.z);
        if (e < d) ((d = e), (best = q));
      }
      const here = notes.find(
          (q) => q !== n && Math.hypot(q.part.x - best.home.x, q.part.z - best.home.y) < 0.6,
        ),
        list = [{ n, x: best.home.x, z: best.home.y }];
      if (here) {
        const free = notes.find(
          (q) =>
            !notes.some(
              (o) => o !== n && o !== here && Math.hypot(o.part.x - q.home.x, o.part.z - q.home.y) < 0.6,
            ) && q !== best,
        );
        if (free) list.push({ n: here, x: free.home.x, z: free.home.y });
      }
      glide(list);
      const same = best.group === n.group;
      s.ctx.sfx(same ? "ok" : "pop");
      s.ctx.say(
        same ? `${SKILLS[n.group].title}: right group` : `That one belongs to ${SKILLS[n.group].title}`,
      );
    },
    sorted: () => !messy,
    shuffle() {
      messy = true;
      const homes = notes.map((n) => n.home),
        q = rng(Math.floor(performance.now()));
      for (let i = homes.length - 1; i > 0; i--) {
        const j = Math.floor(q() * (i + 1));
        [homes[i], homes[j]] = [homes[j], homes[i]];
      }
      glide(notes.map((n, i) => ({ n, x: homes[i].x, z: homes[i].y })));
    },
    tidy() {
      messy = false;
      glide(notes.map((n) => ({ n, x: n.home.x, z: n.home.y })));
      s.after(0.8, () => s.ctx.sfx("ok"));
    },
  };
  notes.forEach((n) => {
    n.part.o.onTap = () => {
      s.tween(0.5, (k) => (n.part.hop = Math.sin(k * Math.PI) * 1.2));
      s.ctx.say(
        `${SKILLS[n.group].items[notes.filter((q) => q.group === n.group).indexOf(n)]} · ${SKILLS[n.group].title}`,
      );
      s.ctx.sfx("pop");
    };
  });
  s.tick = () => {
    for (const n of notes) {
      const k = Math.max(0.001, n.part.k);
      n.part.body.scale.set(k, k, k);
    }
  };
  s.act = () => (messy ? api.tidy() : api.shuffle());
  s.every = 0;
  return api;
}

/* ------------------------------------------------------------ education --- */
const YEAR = /(\d{4})/,
  MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const when = (t: string, end = false) => {
  const y = Number(YEAR.exec(t)?.[1] ?? 2023),
    m = MONTHS.findIndex((x) => t.startsWith(x));
  return y + (m >= 0 ? (m + (end ? 1 : 0)) / 12 : 0);
};
export function education(s: Stage) {
  const U = 3.3,
    X = (y: number) => (y - 2025) * U;
  /* the college */
  const g = s
    .geo()
    .box(9.2, 0.45, 4.4, PAL.white, 0, 0, 0.3, 0.06)
    .box(8.6, 0.45, 3.9, PAL.white, 0, 0.45, 0.2, 0.06)
    .box(7.6, 4, 2.4, "#ffb27a", 0, 0.9, -0.3, 0.08)
    .box(8.4, 0.6, 3.4, PAL.white, 0, 4.8, 0.2, 0.08)
    .slab(
      poly([
        [-4.3, 0],
        [4.3, 0],
        [0, 2.1],
      ]),
      3.2,
      PAL.red,
      0,
      5.4,
      0.2,
      0.08,
    )
    .box(1.5, 2.6, 0.2, PAL.ink, 0, 0.9, 0.95, 0.1);
  for (const x of [-3.4, -2, 2, 3.4]) g.cyl(0.32, 0.38, 3.9, PAL.white, x, 0.9, 1.5, 18);
  const college = s.part(g, { x: -2.8, z: -5.4, ry: 0.12, r: 4, fixed: true }, true);
  onFace(s, college, EDUCATION.school, 0.95, 0, 5.98, 1.86, PAL.white);
  /* the cap */
  const cap = s.part(
    s
      .geo()
      .cyl(1.35, 1.2, 0.95, PAL.ink, 0, 0, 0, 28)
      .box(4.1, 0.26, 4.1, PAL.ink, 0, 0.9, 0, 0.08, Math.PI / 4)
      .ball(0.2, PAL.yellow, 0, 1.24, 0)
      .box(0.14, 0.1, 2.1, PAL.yellow, 0.9, 1.17, 0.9, 0.03, Math.PI / 4)
      .cyl(0.09, 0.26, 1.1, PAL.yellow, 1.75, 0.1, 1.75, 12),
    { x: 5.4, z: -5, lay: "grow", delay: 0.35, r: 2.3 },
    true,
  );
  /* the years, as bars that rise from the drawing */
  s.ink(
    [
      [X(2022.9), 5.9],
      [X(2025), 5.95],
      [X(2027.3), 5.85],
    ],
    "#0b4a34",
    0.17,
    true,
    0.1,
  );
  for (let y = 2023; y <= 2027; y++) {
    s.ink(
      [
        [X(y), 5.6],
        [X(y), 6.2],
      ],
      "#0b4a34",
      0.13,
      false,
      0.2,
    );
    s.word(String(y), 0.9, X(y), 6.95, "#0b4a34", 0.25);
  }
  const lane = { study: -1.3, work: 0.65, project: 2.6 } as const,
    tone = { study: PAL.orange, work: PAL.blue, project: PAL.yellow } as const,
    seen: Record<string, number> = {};
  const bars = TIMELINE.map((t, i) => {
    const a = when(t.at),
      n = (seen[t.at] = (seen[t.at] ?? 0) + (t.kind === "project" ? 1 : 0)),
      open = t.kind === "work" && !t.to,
      from = a,
      to = t.to ? when(t.to, t.kind === "work") : open ? 2027 : a + 1,
      w = Math.max(0.9, (to - from) * U - 0.12),
      h = t.kind === "study" ? 0.7 : t.kind === "work" ? 1 : 0.8,
      x = (X(from) + X(to)) / 2,
      p = s.part(
        s.geo().box(w, h, 1.35, tone[t.kind], 0, 0, 0, 0.14),
        {
          x,
          z: lane[t.kind] + (t.kind === "project" ? (n - 1) * 1.6 : 0),
          lay: "grow",
          delay: 0.15 + i * 0.07,
          r: w / 2,
          fixed: true,
        },
        true,
      );
    const name = PROJECTS.find((p) => p.id === t.id)?.short ?? t.label,
      size = 0.8,
      l = words(name, size, t.kind === "work" ? PAL.white : PAL.ink, s.ctx.fonts, 1.15),
      room = (w - 0.1) / l.geometry.parameters.width;
    const fit = Math.min(1, Math.max(0.62, room));
    l.scale.set(fit, 1.15 * Math.max(0.75, fit), 1);
    l.rotation.x = -Math.PI / 2;
    l.position.set(t.kind === "study" ? -w * 0.26 : 0, h + 0.012, 0);
    if (t.kind === "work" && w < 1.6) {
      // too short for its name: the name stands behind it on the board
      l.material.map!.dispose();
      const m = words(name, 0.78, PAL.ink, s.ctx.fonts);
      m.rotation.x = 0;
      m.position.set(0.95, 2.05, 0.09);
      const flag = s.solid(
        s
          .geo()
          .box(0.12, 1.6, 0.12, PAL.ink, 0, 0.9, 0, 0.04)
          .box(2.5, 0.95, 0.12, PAL.white, 0.95, 1.6, 0, 0.1),
      );
      p.body.add(flag, m);
    } else p.body.add(l);
    p.o.onTap = () => {
      s.tween(0.5, (k) => (p.hop = Math.sin(k * Math.PI) * 1.3));
      s.after(0.5, () => p.bump());
      s.ctx.say(`${t.label}: ${t.what}, ${t.at}${t.to ? ` to ${t.to}` : open ? " to now" : ""}`);
      s.ctx.sfx("pop");
    };
    return p;
  });
  const toss = () => {
    s.ctx.sfx("whoosh");
    s.tween(
      1.5,
      (k) => {
        cap.hop = Math.sin(k * Math.PI) * 5;
        cap.root.rotation.set(Math.sin(k * Math.PI) * 0.5, k * TAU, 0);
      },
      0,
      ease.line,
    );
    s.after(1.5, () => {
      cap.bump(1.6);
      s.ctx.sfx("thud");
    });
  };
  cap.o.onTap = college.o.onTap = toss;
  s.act = () => {
    bars.forEach((p, i) => {
      s.tween(0.45, (k) => (p.hop = Math.sin(k * Math.PI) * 0.9), i * 0.14);
      s.after(0.45 + i * 0.14, () => (p.bump(0.8), s.ctx.sfx("tick")));
    });
    s.after(1.2, toss);
  };
  s.every = 7;
}

/* -------------------------------------------------------------- contact --- */
export function contact(s: Stage) {
  const { hand } = s.ctx.fonts,
    W = 9.4,
    H = 5.6;
  const paper = s.geo();
  for (let i = 0; i < 12; i++)
    paper.box(0.46, 0.2, 0.1, i % 2 ? PAL.blue : PAL.red, -W / 2 + 0.55 + i * 0.56, 0.12, 0.69, 0.03, 0, 0.2);
  const env = s.part(
    paper
      .box(W, H, 0.3, "#f3c069", 0, 0, -0.45, 0.14)
      .slab(
        poly([
          [-W / 2, H],
          [-W / 2, 0],
          [0, H * 0.52],
        ]),
        0.34,
        "#ffd487",
        0.02,
        0,
        0.3,
        0.05,
      )
      .slab(
        poly([
          [W / 2, H],
          [0, H * 0.52],
          [W / 2, 0],
        ]),
        0.34,
        "#ffd487",
        -0.02,
        0,
        0.3,
        0.05,
      )
      .slab(
        poly([
          [-W / 2, 0],
          [W / 2, 0],
          [0.3, H * 0.6],
          [-0.3, H * 0.6],
        ]),
        0.4,
        "#ffe9bd",
        0,
        0,
        0.46,
        0.06,
      )
      .box(1.15, 1.3, 0.12, PAL.white, W / 2 - 1.05, 0.55, 0.68, 0.05)
      .box(0.85, 0.95, 0.12, PAL.green, W / 2 - 1.05, 0.72, 0.73, 0.05),
    { x: 0, z: 0.4, ry: -0.1, r: 4.6, delay: 0 },
    true,
  );
  const flap = new THREE.Group();
  flap.position.set(0, H, -0.35);
  flap.add(
    s.solid(
      s.geo().slab(
        poly([
          [-W / 2, 0],
          [W / 2, 0],
          [0.3, 3.1],
          [-0.3, 3.1],
        ]),
        0.26,
        "#ffd68a",
        0,
        0,
        0,
        0.06,
      ),
      true,
    ),
  );
  env.body.add(flap);
  const letter = new THREE.Group();
  letter.add(s.solid(s.geo().box(W - 1, 5.6, 0.16, PAL.white, 0, 0, 0, 0.06), true));
  const text = panel(W - 1.6, 3, 80, (c, w, h) => {
    c.textAlign = "center";
    c.fillStyle = PAL.ink;
    c.font = `400 ${h * 0.35}px ${hand}`;
    c.fillText("Write to me", w / 2, h * 0.36);
    c.fillStyle = PAL.blue;
    let px = h * 0.3;
    c.font = `400 ${px}px ${hand}`;
    while (c.measureText(PERSON.email).width > w * 0.95) c.font = `400 ${--px}px ${hand}`;
    c.fillText(PERSON.email, w / 2, h * 0.76);
  });
  text.position.set(0, 3.9, 0.1);
  letter.add(text);
  letter.position.set(0, 0.5, -0.08);
  env.body.add(letter);
  /* paper planes made of the next letters */
  const planeGeo = () => {
    const g = s.geo(),
      tri = (a: number[], b: number[], c: number[], col: string) => {
        const q = new THREE.BufferGeometry();
        const low = [a, b, c].map(([x, y, z]) => [x, y - 0.07, z + 0.02]);
        const [d, e, f] = low;
        const faces = [a, c, b, d, e, f, a, b, e, a, e, d, b, c, f, b, f, e, c, a, d, c, d, f];
        q.setAttribute("position", new THREE.Float32BufferAttribute(faces.flat(), 3));
        q.computeVertexNormals();
        g.put(q, col);
      };
    tri([2, 0.1, 0], [-1.6, 0.25, 1.5], [-1.3, 0, 0.16], PAL.white);
    tri([2, 0.1, 0], [-1.3, 0, -0.16], [-1.6, 0.25, -1.5], PAL.white);
    tri([2, 0.1, 0], [-1.3, 0, 0.16], [-1.2, -0.75, 0], PAL.sky);
    tri([2, 0.1, 0], [-1.2, -0.75, 0], [-1.3, 0, -0.16], PAL.sky);
    return g;
  };
  const planes = [0, 1, 2].map(() => {
    const m = s.solid(planeGeo());
    m.scale.setScalar(0.001);
    s.group.add(m);
    return m;
  });
  const path = new THREE.CatmullRomCurve3(
    [
      [-0.4, 5, 0],
      [4, 7.4, 1.5],
      [7.6, 5, -2],
      [4, 6.6, -6.5],
      [-4, 7.6, -6],
      [-8.4, 5.2, -1],
      [-7, 3.4, 4],
      [0, 2.6, 5.6],
      [8, 5, 4],
      [18, 10, -4],
    ].map(([x, y, z]) => new THREE.Vector3(x, y, z)),
  );
  s.ink(
    [
      [-8.6, 4.4],
      [-5, 5.6],
      [0, 5.2],
      [4.6, 5.9],
      [8.4, 4.6],
    ],
    PAL.white,
    0.17,
    true,
    0.4,
  );
  const a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    fly = [-1, -1, -1],
    up = { k: 1 };
  let nxt = 0;
  s.tick = (dt, t) => {
    flap.rotation.x = -0.25 - Math.sin(t * 0.9) * 0.05;
    letter.position.y = lerp(0.3, 2.9, up.k) + Math.sin(t * 1.2) * 0.07;
    planes.forEach((m, i) => {
      if (fly[i] < 0) return;
      fly[i] += dt / 5;
      const k = clamp(fly[i]);
      path.getPoint(k, a);
      path.getPoint(Math.min(1, k + 0.01), b);
      m.position.copy(a);
      m.rotation.set(
        Math.sin(t * 3 + i) * 0.25,
        Math.atan2(-(b.z - a.z), b.x - a.x),
        Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) * 0.8,
        "YZX",
      );
      m.scale.setScalar(Math.max(0.001, clamp(k * 14) * clamp((1 - k) * 8)) * 1.15);
      if (k >= 1) fly[i] = -1;
    });
  };
  s.act = () => {
    s.tween(0.35, (k) => (up.k = 1 - k), 0, ease.in);
    s.after(0.4, () => {
      env.bump(1.5);
      s.ctx.sfx("whoosh");
      fly[nxt++ % 3] = 0;
    });
    s.tween(0.8, (k) => (up.k = k), 0.9, ease.back);
  };
  env.o.onTap = s.act;
  s.every = 6;
}
