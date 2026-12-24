/* The last board: every skill on a key of its own, the years as a ruler of keys, and the biggest Enter key. */
import * as THREE from "three";
import { EDUCATION, PERSON, SKILLS } from "../../_shared/content";
import { clamp, damp } from "../../_shared/kit";
import { TIMELINE } from "../../_shared/story";
import { C, rr } from "./kit3d";
import { Spring, type SceneDef, type Stage } from "./stage";

/** Breaks a long name at its last space. */
const twoLines = (x: string) => [x.slice(0, x.lastIndexOf(" ")), x.slice(x.lastIndexOf(" ") + 1)];

export function skills(s: Stage): SceneDef & { press: (name: string) => void } {
  const { M, key } = s.kit,
    mats = [M.coral, M.mint, M.violet, M.sun, M.cream],
    all: { name: string; k: THREE.Group; spr: Spring; c: number; r: number }[] = [];
  SKILLS.forEach((g, c) => {
    const x = (c - 2) * 3.3;
    key(
      g.title.length > 12 ? twoLines(g.title) : g.title,
      3.2,
      1.5,
      M.plum,
      C.cream,
      s.part(x, 0, -5.6, c),
      [0, 0, 0],
      1.05,
      0.84,
    );
    g.items.forEach((name, r) => {
      const p = s.part(x, 0, -4.2 + r * 1.14, c + r * 0.6),
        k = key(
          name.length > 16 ? twoLines(name) : name,
          3.16,
          1.08,
          mats[c],
          C.plum,
          p,
          [0, 0, 0],
          KEY,
          name.length > 16 ? 0.95 : 0.6,
        ),
        spr = new Spring(240, 9),
        it = { name, k, spr, c, r };
      s.touch(k.body, () => hit(it));
      all.push(it);
    });
  });
  const hit = (it: (typeof all)[number]) => {
    it.spr.hit(-9);
    s.host.click(0.8 + it.c * 0.08 + it.r * 0.05);
    s.host.say(it.name);
  };
  return {
    foot: [17, 13],
    inside: (dx, dz) => {
      const g = SKILLS[Math.floor(dx / 3.3 + 2.5)];
      return !!g && dz > -6.5 && dz < -4.4 + g.items.length * 1.14 && Math.abs(dx) < 8.4;
    },
    land: (dx, dz) => (dz < -6.5 ? 1 : 0),
    run() {
      all.forEach((k) => setTimeout(() => k.spr.hit(7), k.c * 90 + k.r * 45));
      s.host.chime([262, 330, 392, 523, 659], 0.09);
    },
    press(name) {
      const k = all.find((x) => x.name === name);
      if (k) hit(k);
    },
    frame(dt, t, _, calm) {
      for (const k of all)
        k.k.position.y =
          clamp(k.spr.tick(dt), -0.5, 1.4) +
          0.12 +
          calm * (0.12 + 0.12 * Math.sin(k.r * 0.55 + k.c * 0.9 - t * 1.1));
    },
  };
}
const KEY = 0.72;

/** From "Jan 2023" or "2023" to years since the start of 2023. */
const MONTHS = "JanFebMarAprMayJunJulAugSepOctNovDec";
const years = (text: string, end = false) => {
  const y = Number(text.slice(-4)) - 2023,
    m = text.length > 4 ? MONTHS.indexOf(text.slice(0, 3)) / 3 : end ? 11 : 0;
  return y + (m + (end ? 1 : 0)) / 12;
};

/** The years as a row of keys, everything he did lying above them, and a graduation cap to throw. */
export function education(s: Stage): SceneDef {
  const { M, mesh, box, cyl, key, group, sign } = s.kit,
    YEAR = 2.75,
    x0 = -2.5 * YEAR,
    at = (v: number) => x0 + v * YEAR;
  s.deck(15.4, 8.6, M.violet, 0.8, 0.5);
  [2023, 2024, 2025, 2026, 2027].map((y, i) =>
    key(String(y), YEAR - 0.1, 1.5, M.plum, C.cream, s.part(at(i + 0.5), 0, 3.2, i), [0, 0, 0], 0.7, 0.95),
  );
  const now = new Date().getFullYear() - 2023 + new Date().getMonth() / 12;
  const springs: { g: THREE.Group; spr: Spring }[] = [];
  const bar = (
    label: string,
    a: number,
    b: number,
    z: number,
    m: THREE.Material,
    order: number,
    ink = C.plum,
  ) => {
    const w = Math.max(0.8, (b - a) * YEAR - 0.08),
      p = s.part(at(a) + w / 2, 0, z, order),
      k = key(
        w <= 1.1 ? "" : w < 3 && label.includes(" ") ? twoLines(label) : label,
        w,
        1.3,
        m,
        ink,
        p,
        [0, 0, 0],
        0.7,
        0.82,
      ),
      spr = new Spring(220, 9);
    if (w <= 1.1) sign(label, k, [0, 0.72, 0], { yaw: s.yaw, size: 0.42 });
    s.touch(k.body, () => {
      spr.hit(8);
      s.host.click(1);
      s.host.say(label);
    });
    springs.push({ g: k, spr });
  };
  const study = TIMELINE.find((x) => x.kind === "study")!;
  bar(`${study.what}, ${study.label}`, years(study.at), years(study.to!, true), 1.65, M.mint, 5);
  TIMELINE.filter((x) => x.kind === "work").forEach((x, i) =>
    bar(
      x.label,
      years(x.at),
      x.to ? years(x.to, true) : Math.min(5, Math.max(now, years(x.at) + 0.6)),
      0.25,
      [M.coral, M.sun, M.coral][i],
      6 + i,
    ),
  );
  const count: Record<string, number> = {};
  const short: Record<string, string> = {
    ecommerce: "Checkout",
    ticketing: "Ticketing",
    copytrading: "Copy Trading",
    ehr: "EHR",
  };
  TIMELINE.filter((x) => x.kind === "project").forEach((x, i) => {
    const y = Number(x.at) - 2023,
      n = (count[x.at] = (count[x.at] ?? 0) + 1) - 1; // two projects of one year stand behind each other
    bar(short[x.id!], y, y + 1, -1.15 - n * 1.38, M.cream, 8 + i);
  });
  // the graduation cap is a key cap with a board on it
  const stand = s.part(3.1, 0, -2.9, 10),
    hat = group(stand);
  mesh(s.kit.cap(2.5, 2.5, 1.25), M.plum, hat, 0, 0, 0);
  const top = mesh(box(4, 0.22, 4, 0.08), M.plum, hat, 0, 1.32, 0);
  top.rotation.y = Math.PI / 4;
  mesh(cyl(0.2, 0.16, 20), M.sun, hat, 0, 1.5, 0);
  const cord = group(hat, 0, 1.47, 0);
  mesh(box(2.6, 0.08, 0.12, 0.03), M.sun, cord, 1.3, 0.02, 0);
  const tassel = group(cord, 2.6, 0, 0);
  mesh(cyl(0.05, 0.7, 8), M.sun, tassel, 0, -0.35, 0);
  mesh(cyl(0.2, 0.75, 16, 0.1), M.coral, tassel, 0, -0.95, 0);
  cord.rotation.y = -0.6;
  let y = 0,
    v = 0,
    spin = 0,
    air = false;
  const toss = () => {
    v = 14;
    air = true;
    s.host.whoosh(true);
    s.host.say(`${EDUCATION.degree}, ${EDUCATION.school}`);
  };
  s.touch(top, toss);
  return {
    foot: [16.4, 9.4],
    land: (dx, dz) => (dz < -4.6 ? clamp((dx + 8) * 0.13, 0, 2.2) : 0),
    run: toss,
    frame(dt, t, _, calm) {
      for (const k of springs) k.g.position.y = clamp(k.spr.tick(dt), -0.3, 1.2);
      if (air) {
        v -= 24 * dt;
        y += v * dt;
        spin += dt * 7;
        if (y <= 0 && v < 0) {
          y = 0;
          if (v < -5) {
            v *= -0.28;
            s.host.click(0.6);
          } else {
            air = false;
            v = 0;
          }
        }
      } else spin = damp(spin, Math.round(spin / (Math.PI * 2)) * Math.PI * 2, 8, dt);
      hat.position.y = 0.05 + y + calm * Math.abs(Math.sin(t * 0.9)) * 0.06;
      hat.rotation.set(Math.sin(spin) * 0.5 + 0.2, -0.35 + spin, 0.08);
      tassel.rotation.z = calm * Math.sin(t * 1.7) * 0.18 + clamp(v * 0.05, -0.8, 0.8);
    },
  };
}

/** Enter: press it and the letter goes up. His time of day stands beside it, on keys. */
export function contact(s: Stage): SceneDef {
  const { M, mesh, box, group, slab, lettering, picture, write, sign, cap } = s.kit;
  s.deck(12.8, 8.4, M.mint, 0.8, 0.5);
  // the tall Enter key of a European keyboard, with its corner cut out
  const p = s.part(1.7, 0, 0.7, 1),
    enter = group(p),
    shape = (r: number) => (q: THREE.Shape) => {
      const L = -3.1 + r,
        R = 3.1 - r,
        T = 3 - r,
        B = -3 + r,
        I = -1.7 + r,
        N = 0.1 + r;
      q.moveTo(L, T).lineTo(R, T).lineTo(R, B).lineTo(I, B).lineTo(I, N).lineTo(L, N).lineTo(L, T);
    };
  const low = mesh(slab("enterLow", shape(0.32), 0.7, 0.3), M.coral, enter);
  low.rotation.x = -Math.PI / 2;
  low.position.y = 0.3;
  const high = mesh(slab("enterTop", shape(0.75), 0.22, 0.22), s.kit.mat("#ff8a72"), enter);
  high.rotation.x = -Math.PI / 2;
  high.position.y = 1.15;
  const word = lettering("Enter", 3.7, 1.5, C.plum, 0.95);
  word.rotation.x = -Math.PI / 2;
  word.position.set(0.1, 1.6, -1.55);
  enter.add(word);
  const arrow = group(enter, 0.75, 1.62, 1.1);
  mesh(box(2.5, 0.12, 0.34, 0.05), M.plum, arrow, 0, 0, 0.35);
  mesh(box(0.34, 0.12, 1.6, 0.05), M.plum, arrow, 1.08, 0, -0.3);
  for (const q of [1, -1]) {
    const a = mesh(box(1, 0.12, 0.34, 0.05), M.plum, arrow, -0.92, 0, 0.35 + q * 0.3);
    a.rotation.y = q * -0.75;
  }
  const push = new Spring(230, 11);
  // the letter
  const mail = s.part(-3.6, 1.3, -1.6, 4),
    letter = group(mail);
  mesh(box(4.1, 2.7, 0.2, 0.12), M.white, letter);
  const front = picture(3.9, 2.5, (c, W, H) => {
    c.strokeStyle = C.lilac;
    c.lineWidth = 0.07;
    c.lineJoin = "round";
    c.beginPath();
    c.moveTo(0.1, 0.1);
    c.lineTo(W / 2, H * 0.5);
    c.lineTo(W - 0.1, 0.1);
    c.stroke();
    rr(c, W / 2 - 0.35, H * 0.3, 0.7, 0.62, 0.12, C.coral);
    write(c, "@", W / 2, H * 0.3 + 0.28, 0.5, C.plum);
    write(c, PERSON.email, W / 2, H * 0.77, 0.4, C.plum, { max: W * 0.92 });
  });
  front.position.z = 0.11;
  letter.add(front);
  let up = 0,
    vy = 0,
    turn = 0;
  const run = () => {
    push.hit(-13);
    vy = 11;
    s.host.click(0.5);
    s.host.whoosh(true);
    s.host.wave();
    s.host.say(PERSON.email);
  };
  s.touch(low, run, (on) => (rest = on ? -0.2 : 0));
  s.touch(high, run);
  s.touch(letter.children[0], run);
  let rest = 0;
  // the clock
  const clock = s.part(-3.7, 0, 2.3, 6),
    faces = [0, 1, 2, 3].map((i) => {
      const g = group(clock, (i - 1.5) * 1.2 + (i > 1 ? 0.34 : 0), 0, 0);
      mesh(cap(1.16, 1.5, 0.75), M.plum, g);
      const f = picture(0.9, 1.1, () => {});
      f.rotation.x = -Math.PI / 2;
      f.position.y = 0.74;
      g.add(f);
      return { g, f, spr: new Spring(260, 10) };
    });
  for (const z of [-0.22, 0.22]) mesh(box(0.17, 0.17, 0.17, 0.05), M.coral, clock, 0, 0.6, z);
  sign(PERSON.location.split(",")[0], clock, [0, 0.95, -1], {
    yaw: s.yaw,
    size: 0.44,
    bg: M.sun,
    ink: C.plum,
  });
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: PERSON.timeZone,
  });
  let shown = "",
    next = 0;
  return {
    foot: [13.6, 9.2],
    land: (dx, dz) => (dz < -4.4 ? 0.8 + 0.8 * Math.sin(dx * 0.7) : 0),
    run,
    frame(dt, t, _, calm) {
      enter.position.y = clamp(push.tick(dt, rest), -0.7, 0.4);
      vy += (-up * 34 - vy * 3.2) * dt;
      up += vy * dt;
      turn = damp(turn, vy > 2 ? 1 : 0, 5, dt);
      letter.position.y = 0.9 + Math.max(-0.4, up) + calm * Math.sin(t * 1.2) * 0.1;
      letter.rotation.set(-0.16, s.yaw * 0.8 + up * 0.35, calm * Math.sin(t * 0.8) * 0.05 + turn * 0.2);
      if ((next -= dt) < 0) {
        next = 1;
        const now = time.format(new Date()).replace(":", "");
        faces.forEach((x, i) => {
          if (now[i] === shown[i]) return;
          x.f.redraw((c, W, H) => write(c, now[i], W / 2, H / 2, 1.05, C.cream));
          x.spr.hit(-5);
        });
        shown = now;
      }
      for (const x of faces) x.g.position.y = clamp(x.spr.tick(dt), -0.4, 0.3);
    },
  };
}
