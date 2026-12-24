/* Skills: a component library, every skill a part that can be pressed. Education: the years as stairs, a degree on top.
   Contact: a letter coming out of its envelope. */
import * as THREE from "three";
import { PERSON, SKILLS } from "../../../_shared/content";
import { C } from "../look";
import { ease, hop, pop, type Builder } from "../set";

/** Every group has its own kind of part: pills, keys, rows, tabs, bubbles. */
const SHAPE = [0.5, 0.12, 0.02, 0.3, 0.42];

export const skills: Builder = (k) => {
  const { slab, text, sign, measure } = k.look;
  k.floor(19, 8, "#ffdf9f", -1);
  const tray = [C.tomato, C.sky, C.sun, C.ink, C.blue],
    chip = [C.white, C.ink, C.white, C.sun, C.white],
    wide = 17.6,
    left = 4.05,
    size = 46,
    row = 1.02;
  const all: THREE.Object3D[] = [];
  const shelves = SKILLS.map((g) => {
    // fill the rows from left to right, as text would
    const rows: { s: string; w: number }[][] = [[]];
    let x = 0;
    g.items.forEach((s) => {
      const w = (measure(s, size) + size * 1.2) / 100;
      if (x + w > wide - left - 0.35) {
        rows.push([]);
        x = 0;
      }
      rows[rows.length - 1].push({ s, w });
      x += w + 0.16;
    });
    return rows;
  });
  const tall = (rows: unknown[]) => rows.length * row + 0.3;
  let y = shelves.reduce((sum, r) => sum + tall(r) + 0.16, 0.2);
  SKILLS.forEach((g, i) => {
    const rows = shelves[i],
      h = tall(rows);
    const z = i * 0.62 - 1.6;
    const lay = k.layer(g.title, [0, y - h / 2, z], [i % 2 ? 17 : -17, 0, 0], z);
    k.put(
      lay,
      slab(wide, h, {
        color: tray[i],
        d: 0.4,
        r: 0.28,
        paint: (p, _, H) => {
          const dark = i === 3 || i === 4;
          const lines =
            g.title === "AI & Integrations"
              ? ["AI &", "Integrations"]
              : g.title === "Cloud & DevOps"
                ? ["Cloud &", "DevOps"]
                : [g.title];
          lines.forEach((s, n) =>
            text(p, s, 34, H / 2 + 20 + (n - (lines.length - 1) / 2) * 56, 54, dark ? C.white : C.ink, 800),
          );
        },
      }),
    );
    rows.forEach((r, n) => {
      let cx = -wide / 2 + left;
      r.forEach(({ s, w }) => {
        const m = sign(s, { size, w, color: chip[i], d: 0.36, r: SHAPE[i] });
        k.put(lay, m, cx + w / 2, h / 2 - 0.15 - row * (n + 0.5), 0.4);
        const hit = k.hit(m, () => k.play("land", all.indexOf(m)));
        m.userData.own = hit;
        all.push(m);
        cx += w + 0.16;
      });
    });
    y -= h + 0.16;
  });
  k.run.total = 2.4;
  let last = -1,
    pressing = false;
  return {
    cam: { at: [0, 5.7, 0], az: -0.2, el: 0.08, w: 18.6, h: 12.2 },
    tall: { at: [0, 5.7, 0], az: -0.12, el: 0.06, w: 17.4, h: 12 },
    act: () => {
      last = -1;
      pressing = true;
    },
    update() {
      const n = Math.floor((k.run.t / 2.2) * all.length);
      if (!pressing) return;
      while (last < n && last < all.length - 1) {
        last++;
        all[last].userData.own.v = -7;
        if (last % 3 === 0) k.play("land", last / 3);
      }
    },
    probe: () => k.hits.map((h) => h.z),
  };
};

export const education: Builder = (k) => {
  const { slab, text, sign, plain, edgeOf } = k.look;
  k.floor(19, 17, "#ffd866", -3);
  const years = ["2023", "2024", "2025", "2026", "2027"],
    rise = 1.25,
    deep = 2.5,
    tint = [C.white, C.sky, C.white, C.sky, C.white];
  const step = (i: number) => ({ y: 0.15 + rise * (i + 1), z: 4 - deep * i });
  const stairs = years.map((s, i) => {
    const h = rise * (i + 1),
      g = k.layer(s, [0, 0, 0], [i % 2 ? 16 : -16, 0, 0], 0);
    const m = slab(16, h, {
      color: tint[i],
      d: deep,
      r: 0.12,
      ppu: 60,
      paint: (p) => text(p, s, 34, 104, 104, C.ink, 850),
    });
    k.put(g, m, 0, 0.15 + h / 2, step(i).z);
    k.hit(m);
    // the runner of the degree climbs every step
    const run = slab(3, deep + 0.02, { color: C.tomato, d: 0.14, r: 0.04 });
    run.rotation.x = -Math.PI / 2;
    k.put(g, run, 0.3, step(i).y + 0.05, step(i).z);
    k.put(
      g,
      slab(3, rise, { color: C.tomato, d: 0.14, r: 0.04 }),
      0.3,
      step(i).y - rise / 2 + 0.06,
      step(i).z + deep / 2 + 0.05,
    );
    return g;
  });
  const plaques: THREE.Object3D[] = [];
  const stand = (label: string, i: number, x: number, color: string, id: string) => {
    const m = sign(label, { size: 51, color, d: 0.34 });
    k.put(stairs[i], m, x, step(i).y + m.h / 2 + 0.05, step(i).z + 0.35);
    k.hit(m, () => k.go(id));
    plaques.push(m);
  };
  stand("Delivo", 0, -2.9, C.sun, "delivo");
  stand("Checkout", 0, 3.5, C.ink, "ecommerce");
  stand("Ticketing", 0, 6.45, C.ink, "ticketing");
  stand("Copy Trading", 1, 4.1, C.ink, "copytrading");
  stand("Tradyon", 2, -2.95, C.sun, "tradyon");
  stand("EHR", 2, 3, C.ink, "ehr");
  stand("Akin", 2, 5.6, C.sun, "akin");
  k.put(
    stairs[0],
    slab(2.8, 1.02, {
      color: C.tomato,
      d: 0.1,
      r: 0.05,
      ppu: 110,
      paint: (p, w) => text(p, "B.Tech", w / 2, 72, 62, C.white, 800, "center"),
    }),
    0.3,
    step(0).y - rise / 2 + 0.06,
    step(0).z + deep / 2 + 0.12,
  );

  /* the mortarboard */
  const hat = new THREE.Group();
  const board = slab(4.6, 4.6, { color: C.ink, d: 0.34, r: 0.12 });
  board.rotation.set(-Math.PI / 2, 0, Math.PI / 4);
  board.position.y = 1.5;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.62, 1.35, 40), plain("#2b2d50"));
  cap.position.y = 0.75;
  cap.castShadow = true;
  const cord = slab(0.16, 2.35, { color: C.sun, d: 0.1, r: 0.05 });
  cord.rotation.set(-Math.PI / 2, 0, 1.15);
  cord.position.set(1.02, 1.72, 0.45);
  const tassel = slab(0.5, 1.5, { color: C.sun, d: 0.3, r: 0.1, edge: edgeOf(C.sun) });
  tassel.position.set(2.1, 1.05, 0.95);
  hat.add(board, cap, cord, tassel);
  k.put(stairs[4], hat, 0.3, step(4).y + 0.1, step(4).z);
  k.hit(hat, () => k.start());

  k.run.total = 3;
  return {
    cam: { at: [0, 5, -1.4], az: 0.3, el: 0.3, w: 19.6, h: 14 },
    tall: { at: [0, 4.9, -1.4], az: 0.24, el: 0.3, w: 18.8, h: 13.4 },
    update(_, t) {
      const r = k.run.t;
      stairs.forEach((g, i) => (k.layers[i].base.y = 0.5 * hop(r, 0.1 + i * 0.32, 0.65 + i * 0.32)));
      const up = hop(r, 1.7, 2.9);
      hat.position.y = step(4).y + 0.1 + up * 3.4;
      hat.rotation.set(0.12 + up * 0.4, 0.35 + ease(r, 1.7, 2.9) * Math.PI * 2, 0);
      tassel.rotation.z = (k.reduced ? 0 : 0.12 * Math.sin(t * 2)) + up * 0.6;
    },
    probe: () => [hat.position.y],
  };
};

export const contact: Builder = (k) => {
  const { slab, text, extrude, plain, edgeOf, sign } = k.look;
  k.floor(17, 12, "#ff9c80");
  /* envelope */
  const W = 10.4,
    H = 6;
  const behind = k.layer("Envelope", [0, H / 2 + 0.3, -1.1], [-15, 0, 0], -1.6);
  k.put(behind, slab(W, H, { color: "#ffe9b8", edge: "#e3cf9f", d: 0.3, r: 0.25 }));
  const flapShape = new THREE.Shape();
  flapShape.moveTo(-W / 2 + 0.1, 0);
  flapShape.lineTo(W / 2 - 0.1, 0);
  flapShape.lineTo(0.5, 3.5);
  flapShape.quadraticCurveTo(0, 3.85, -0.5, 3.5);
  flapShape.closePath();
  const flapGeo = extrude(flapShape, 0.2);
  k.look.own.push(flapGeo);
  const flap = new THREE.Mesh(flapGeo, [plain(C.sun), plain(edgeOf(C.sun))]);
  flap.castShadow = flap.receiveShadow = true;
  const hinge = new THREE.Group();
  hinge.position.set(0, H / 2 - 0.05, 0);
  hinge.add(flap);
  behind.add(hinge);

  const paper = k.layer("Letter", [0, 0, -0.5], [15, 4, 0], -0.4);
  const letter = k.put(
    paper,
    slab(9.2, 5.6, {
      d: 0.2,
      r: 0.18,
      ppu: 110,
      paint: (g, w) => {
        text(g, "Write to Uday", 50, 104, 62, C.ink, 850);
        text(g, PERSON.email, 50, 222, 92, "#c22d14", 850, "left", w - 100);
        text(g, PERSON.phone, 50, 304, 50, C.ink, 650);
      },
    }),
  );
  k.hit(letter, () => k.copy());

  const front = k.layer("Pocket", [0, H / 2 + 0.3, 0.1], [0, -9, 0], 0.8);
  const pocketShape = new THREE.Shape();
  pocketShape.moveTo(-W / 2, H / 2 - 0.2);
  pocketShape.lineTo(-0.5, -0.35);
  pocketShape.quadraticCurveTo(0, -0.75, 0.5, -0.35);
  pocketShape.lineTo(W / 2, H / 2 - 0.2);
  pocketShape.lineTo(W / 2, -H / 2);
  pocketShape.lineTo(-W / 2, -H / 2);
  pocketShape.closePath();
  const pocketGeo = extrude(pocketShape, 0.28);
  k.look.own.push(pocketGeo);
  const pocket = new THREE.Mesh(pocketGeo, [plain(C.white), plain("#d3d0e4")]);
  pocket.castShadow = pocket.receiveShadow = true;
  front.add(pocket);

  /* buttons as big as doors */
  const keys = k.layer("Buttons", [0, 0, 2.1], [0, -8, 4], 1.6);
  const big = k.put(
    keys,
    slab(4.7, 1.5, {
      color: C.blue,
      d: 0.8,
      r: 0.35,
      ppu: 110,
      paint: (g, w, h) => text(g, "Copy email", w / 2, h / 2 + 23, 66, C.white, 800, "center"),
    }),
    -3.5,
    1,
    0.2,
  );
  k.hit(big, () => k.copy());
  (
    [
      ["Résumé", PERSON.resume, 0.25, C.tomato],
      ["GitHub", PERSON.github, 2.65, C.ink],
      ["LinkedIn", PERSON.linkedin, 5.1, C.sky],
    ] as const
  ).forEach(([s, url, x, color]) => {
    const m = sign(s, { size: 54, color, d: 0.6, w: 2.25 });
    k.put(keys, m, x, 0.8, 0.2);
    k.hit(m, () => k.open(url));
  });

  k.run.total = 2.4;
  let up = 0;
  return {
    cam: { at: [0, 5, 0], az: -0.32, el: 0.14, w: 13.2, h: 11.6 },
    tall: { at: [0, 4.9, 0], az: -0.2, el: 0.12, w: 12, h: 11.2 },
    update(_, t) {
      const r = k.run.t;
      hinge.rotation.x = Math.PI * (1 - ease(r, 0.1, 0.9)) * 0.98;
      up = pop(r, 0.7, 1.7);
      letter.position.y = 3.2 + up * 3.55 + (k.reduced ? 0 : 0.07 * Math.sin(t * 1.5) * up);
      letter.rotation.z = k.reduced ? 0 : 0.03 * Math.sin(t * 0.9) * up;
    },
    probe: () => [up],
  };
};
