/* The first board: his name as four working switches, his numbers, and the four things he does. */
import * as THREE from "three";
import { CAPABILITIES, HEADLINE_METRICS } from "../../_shared/content";
import { clamp, damp } from "../../_shared/kit";
import { C, rr } from "./kit3d";
import { Spring, type SceneDef, type Stage } from "./stage";

/** Breaks a text into lines of at most `most` letters. */
const wrap = (text: string, most: number) => {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.length - 1;
    if (last >= 0 && `${lines[last]} ${word}`.length <= most) lines[last] += ` ${word}`;
    else lines.push(word);
  }
  return lines;
};

/** Four giant caps floating over their switches. They type U D A Y by themselves and give way under the pointer. */
export function hero(s: Stage): SceneDef {
  const { M, box, cyl, mesh, group, key, geo, lettering } = s.kit;
  const helix = geo("helix", () => {
    const turns = 7,
      n = 91,
      pts = Array.from({ length: n }, (_, i) => {
        const a = (i / (n - 1)) * Math.PI * 2 * turns;
        return new THREE.Vector3(Math.cos(a) * 0.5, i / (n - 1), Math.sin(a) * 0.5);
      });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 170, 0.055, 7);
  });
  s.deck(14.2, 4.4, M.violet, 0.8, 0.4);
  const caps = [M.coral, M.cream, M.mint, M.plum],
    stems = [M.sun, M.coral, M.coral, M.mint];
  const switches = [..."UDAY"].map((ch, i) => {
    const p = s.part((i - 1.5) * 3.4, 0, -0.2, i + 1);
    mesh(box(3, 0.24, 3, 0.12), M.cream, p, 0, 0.12, 0);
    mesh(box(2.3, 0.62, 2.3, 0.18), M.plum, p, 0, 0.5, 0);
    mesh(box(2.55, 0.14, 2.55, 0.06), M.deep, p, 0, 0.84, 0);
    for (const x of [-0.62, 0.62]) mesh(box(0.2, 0.9, 0.07, 0.03), M.gold, p, x, 1.05, -0.86);
    for (const x of [-0.62, 0.62]) mesh(box(0.2, 0.6, 0.07, 0.03), M.gold, p, x, 0.95, 0.98);
    const spring = mesh(helix, M.steel, p, 0, 0.9, 0);
    const stem = group(p);
    mesh(box(1.1, 0.62, 0.95, 0.13), stems[i], stem, 0, 0, 0);
    mesh(box(0.62, 0.66, 0.2, 0.05), stems[i], stem, 0, 0.55, 0);
    mesh(box(0.2, 0.66, 0.62, 0.05), stems[i], stem, 0, 0.55, 0);
    const collar = group(p);
    mesh(box(2.2, 0.62, 2.2, 0.2), M.glass, collar).castShadow = false;
    mesh(box(2.34, 0.12, 2.34, 0.06), caps[(i + 2) % 4], collar, 0, -0.32, 0);
    const lid = group(p),
      body = mesh(s.kit.cap(3.1, 3.1, 1.45), caps[i], lid);
    const l = lettering(ch, 2.2, 2.2, i === 3 ? C.cream : C.plum, 1.02);
    l.rotation.x = -Math.PI / 2;
    l.position.y = 1.44;
    lid.add(l);
    const spr = new Spring(210, 9);
    const it = { spring, stem, collar, lid, spr, want: 0, ch };
    s.touch(
      body,
      () => hit(i),
      (on) => (it.want = on ? -0.3 : 0),
    );
    return it;
  });
  // the rest of the name, on ordinary caps in front
  const words: [string, number, number, THREE.Material][] = [
    ["PRATAP", -6.1, 2.95, M.violet],
    ["SINGH", 1.15, 2.95, M.sun],
    ["PARIHAR", -3.3, 4.1, M.cream],
  ];
  const letters = words.flatMap(([w, x, z, m], k) =>
    [...w].map((ch, i) => {
      const p = s.part(x + i * 1.12 + 0.3, 0.02, z, 4 + (i + k * 5) * 0.18),
        cap = key(ch, 1.08, 1.08, m, C.plum, p, [0, 0, 0], 0.66, 0.95),
        spr = new Spring(260, 11);
      s.touch(cap.body, () => {
        spr.hit(-6);
        s.host.click(1.1);
        s.host.type(ch);
      });
      return { cap, spr };
    }),
  );
  const hit = (i: number) => {
    switches[i].spr.hit(-17);
    s.host.click(0.72 + i * 0.07);
    s.host.type(switches[i].ch);
  };
  let clock = 0.4,
    next = 0;
  return {
    foot: [15, 7.4],
    land: (dx, dz) => (dz < -4 ? clamp((-dz - 4) * 0.12, 0, 0.7) : 0),
    run: () => s.host.wave(),
    frame(dt, t, on, calm) {
      if (calm && on > 0.95 && (clock -= dt) < 0) {
        switches[next].spr.hit(-13);
        letters.forEach((l, i) => i % 4 === next && l.spr.hit(-2.6));
        next = (next + 1) % 4;
        clock = next ? 0.5 : 2.1;
      }
      switches.forEach((w, i) => {
        const p = clamp(w.spr.tick(dt, w.want), -1.15, 0.5),
          e = 1 + p * 0.78, // 1 when it floats, near 0 when it is pressed home
          bob = calm * Math.sin(t * 1.3 + i * 0.9) * 0.06;
        w.spring.scale.y = 0.55 + e * 0.85;
        w.stem.position.y = 1.15 + e * 1.05;
        w.collar.position.y = 1.2 + e * 0.55;
        w.lid.position.y = 1.75 + e * 1.75 + bob;
        w.lid.rotation.x = 0.34 * Math.max(0, e);
        w.lid.rotation.z = calm * Math.sin(t * 0.9 + i) * 0.03;
      });
      for (const l of letters) l.cap.position.y = clamp(l.spr.tick(dt), -0.4, 0.8);
    },
  };
}

/** His numbers as a flight of keys. The space bar in front throws them all up. */
export function about(s: Stage): SceneDef {
  const { M, mesh, cap, picture, write, box, group, portrait } = s.kit;
  const looks: [THREE.Material, string, string][] = [
    [M.coral, C.plum, C.plum],
    [M.plum, C.cream, C.sun],
    [M.mint, C.plum, C.plum],
    [M.sun, C.plum, C.plum],
    [M.violet, C.plum, C.plum],
    [M.cream, C.plum, "#c23f28"],
    [M.coral, C.plum, C.plum],
  ];
  // two lines, or three when the words are long, so that every caption can be large
  const split = (text: string) =>
    wrap(text, text.length > 28 ? 14 : Math.max(11, Math.ceil(text.length / 2) + 1));
  const rows = [
    [0, 1, 2, 3],
    [4, 5, 6],
  ];
  const tiles = rows.flatMap((row, r) =>
    row.map((n, i) => {
      const w = r ? 3.5 : 2.65,
        d = 2.3,
        m = HEADLINE_METRICS[n],
        high = r ? 0.7 : 2.7,
        p = s.part((i - (row.length - 1) / 2) * (w + 0.12), 0, r ? 0.35 : -2.1, n + 1);
      mesh(box(w - 0.5, high, d - 0.6, 0.12), M.white, p, 0, high / 2, 0);
      const g = group(p, 0, high, 0),
        body = mesh(cap(w, d, 0.8), looks[n][0], g),
        face = picture(w - 0.7, d - 0.65, (c, W, H) => {
          const lines = portrait ? [] : split(m.label),
            long = lines.length > 2;
          write(
            c,
            m.value,
            W / 2,
            portrait ? H * 0.5 : H * (long ? 0.25 : 0.32),
            portrait ? 1.3 : long ? 0.82 : 0.98,
            looks[n][2],
            { max: W * 0.96, weight: 900 },
          );
          lines.forEach((line, k) =>
            write(c, line, W / 2, H * (long ? 0.55 : 0.67) + k * 0.31, 0.32, looks[n][1], { max: W }),
          );
        });
      face.rotation.x = -Math.PI / 2;
      face.position.y = 0.79;
      g.add(face);
      const spr = new Spring(150, 6);
      s.touch(body, () => {
        spr.hit(9);
        s.host.click(1 + n * 0.06);
        s.host.say(`${m.value} ${m.label}`);
      });
      return { g, spr, high, n };
    }),
  );
  const bar = s.part(0, 0, 3.1, 8),
    space = s.kit.key("Space", 9.6, 1.5, M.violet, C.plum, bar, [0, 0, 0], 0.8, 0.8),
    push = new Spring(300, 14);
  const run = () => {
    push.hit(-9);
    s.host.click(0.6);
    tiles.forEach((x) => setTimeout(() => x.spr.hit(11), 70 + x.n * 70));
    s.host.chime([262, 330, 392, 523], 0.09);
  };
  s.touch(space.body, run);
  return {
    foot: [12, 8],
    land: (dx, dz) =>
      Math.abs(dx) > 6 && dz < 3 ? clamp((Math.abs(dx) - 5) * 0.28, 0, 1.5) : dz < -4 ? 1.1 : 0,
    run,
    frame(dt, t, on, calm) {
      space.position.y = clamp(push.tick(dt), -0.5, 0.3);
      for (const x of tiles) {
        const y = Math.max(-0.2, x.spr.tick(dt));
        x.g.position.y = x.high + y + calm * Math.sin(t * 1.2 + x.n) * 0.03;
        x.g.rotation.x = 0.42 - y * 0.25;
      }
    },
  };
}

/** A staircase of four tall keys seen from low down, one for each thing he does, with a model of it on top. */
export function whatIDo(s: Stage): SceneDef {
  const { M, mesh, cap, box, cyl, ball, group, picture, write, lettering, bubble, geo } = s.kit;
  const looks = [M.coral, M.mint, M.sun, M.violet];
  const keys = looks.map((m, i) => {
    const high = 1.75 + i * 0.8,
      p = s.part((i - 1.5) * 3.95, -0.2, 0.9 - i * 0.5, i + 1),
      g = group(p),
      body = mesh(box(3.6, high, 3.4, 0.2), m, g, 0, high / 2, 0),
      lid = mesh(cap(3.75, 3.55, 0.8), m, g, 0, high, 0),
      name = wrap(CAPABILITIES[i].title, 11),
      front = lettering(name, 3.4, name.length * 0.6 + 0.2, C.plum, 0.76);
    front.position.set(0, high - 0.1 - name.length * 0.3, 1.72);
    g.add(front);
    const spr = new Spring(200, 10),
      top = group(g, 0, high + 0.76, 0.1);
    top.scale.setScalar(1.22);
    s.touch(body, () => press(i));
    s.touch(lid, () => press(i));
    return { g, spr, top, on: 0 };
  });
  // product: a page and a phone that carry the same product
  const web = group(keys[0].top, -0.45, 0, -0.3);
  mesh(box(2.3, 1.7, 0.16, 0.1), M.plum, web, 0, 0.95, 0);
  const page = picture(2.1, 1.5, (c, W, H) => {
    rr(c, 0, 0, W, H, 0.08, C.white);
    rr(c, 0, 0, W, 0.24, 0.08, C.violet);
    rr(c, 0.12, 0.38, 0.85, 0.95, 0.08, C.mint);
    rr(c, 1.1, 0.42, 0.85, 0.16, 0.06, C.plum);
    rr(c, 1.1, 0.7, 0.7, 0.11, 0.05, C.lilac);
    rr(c, 1.1, 0.9, 0.8, 0.11, 0.05, C.lilac);
    rr(c, 1.1, 1.12, 0.5, 0.22, 0.08, C.coral);
  });
  page.position.set(0, 0.95, 0.09);
  web.add(page);
  const phone = group(keys[0].top, 1.05, 0, 0.25);
  mesh(box(0.86, 1.55, 0.16, 0.12), M.white, phone, 0, 0.82, 0);
  const app = picture(0.72, 1.36, (c, W, H) => {
    rr(c, 0, 0, W, H, 0.1, C.plum);
    rr(c, 0.08, 0.14, W - 0.16, 0.5, 0.06, C.mint);
    rr(c, 0.08, 0.74, W - 0.16, 0.12, 0.05, C.cream);
    rr(c, 0.08, 0.96, 0.32, 0.22, 0.06, C.coral);
  });
  app.position.set(0, 0.82, 0.09);
  phone.add(app);
  // automation: a pad of twelve keys that press themselves
  const pad = group(keys[1].top, 0, 1, 0);
  pad.rotation.x = 1.18;
  mesh(box(3, 0.24, 2.2, 0.1), M.plum, pad, 0, -0.1, 0);
  const bots = Array.from({ length: 12 }, (_, i) =>
    mesh(
      cap(0.66, 0.62, 0.34),
      ((i % 4) + ((i / 4) | 0)) % 2 ? M.white : M.coral,
      pad,
      ((i % 4) - 1.5) * 0.7,
      0,
      (((i / 4) | 0) - 1) * 0.67,
    ),
  );
  // reverse engineering: a lens that turns raw bytes into words
  const strip = group(keys[2].top, 0, 0.35, 0);
  mesh(box(3, 0.9, 0.14, 0.06), M.plum, strip, 0, 0.5, -0.1);
  const bytes = picture(2.9, 0.8, (c, W, H) =>
    write(c, "7b 22 69 64 22", W / 2, H / 2, 0.44, C.mint, { max: W * 0.92 }),
  );
  bytes.position.set(0, 0.5, -0.02);
  strip.add(bytes);
  const lens = group(keys[2].top, 0, 0.9, 0.2);
  mesh(
    geo("rim", () => new THREE.TorusGeometry(0.62, 0.1, 14, 40)),
    M.coral,
    lens,
  );
  const handle = mesh(cyl(0.1, 0.85, 16), M.coral, lens, 0.75, -0.62, 0);
  handle.rotation.z = 0.86;
  const seen = picture(1.16, 1.16, (c, W, H) => {
    c.fillStyle = C.white;
    c.beginPath();
    c.arc(W / 2, H / 2, W / 2, 0, 7);
    c.fill();
    write(c, '{"id"}', W / 2, H / 2, 0.4, C.plum);
  });
  seen.position.z = 0.02;
  lens.add(seen);
  // language models: an answer with a chart in it
  const talk = group(keys[3].top, 0, 0.5, 0);
  mesh(bubble(2.5, 1.5, -1, 0.16), M.white, talk, 0, 0, -0.1);
  const bars = [0.4, 0.7, 0.55, 1].map((h, i) => {
    const b = mesh(
      box(0.34, 1, 0.12, 0.05),
      [M.mint, M.sun, M.violet, M.coral][i],
      talk,
      (i - 1.5) * 0.48,
      0,
      0.2,
    );
    return { b, h };
  });
  mesh(ball(0.1), M.coral, talk, -0.95, 1.22, 0.16);
  let next = 0;
  const press = (i: number) => {
    keys[i].spr.hit(-13);
    keys[i].on = 1;
    s.host.click(0.8 + i * 0.12);
    s.host.picked(i);
  };
  return {
    foot: [16.4, 5.8],
    // the keys behind climb in the same four steps
    land: (dx, dz) => (dz < -3 ? clamp(Math.floor((dx + 8) / 4), 0, 3) * 0.55 : 0),
    run: () => {
      press(next);
      next = (next + 1) % 4;
    },
    pick: press,
    frame(dt, t, on, calm) {
      keys.forEach((k) => {
        k.on = damp(k.on, 0, 0.8, dt);
        k.g.position.y = clamp(k.spr.tick(dt), -0.8, 0.6) + k.on * 0.5;
      });
      const life = (i: number) => calm * 0.6 + keys[i].on * 2;
      phone.position.y = 0.05 + Math.abs(Math.sin(t * 2.2)) * 0.12 * life(0);
      web.rotation.y = Math.sin(t * 0.8) * 0.08 * life(0);
      const n = Math.floor(t * 6) % bots.length;
      bots.forEach(
        (b, i) => (b.position.y = damp(b.position.y, i === n && life(1) > 0.1 ? -0.14 : 0.06, 18, dt)),
      );
      lens.position.x = Math.sin(t * 0.9) * 0.95 * Math.min(1, life(2) + 0.001);
      bars.forEach(({ b, h }, i) => {
        const y = h * (0.75 + 0.25 * Math.sin(t * 2 + i * 1.4) * Math.min(1, life(3)));
        b.scale.y = y;
        b.position.y = 0.16 + y / 2;
      });
    },
  };
}
