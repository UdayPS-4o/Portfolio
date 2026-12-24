import * as THREE from "three";
import { SKILLS } from "../../../_shared/content";
import { damp, rng } from "../../../_shared/kit";
import { C, type Build } from "../kit";
import { formation, paint, stamp } from "../shapes";

const PER = 260;
/** Five groups, each with its signs. The group you call comes to the front and holds them up. */
export const skills: Build = (kit, root) => {
  const az = -0.12,
    r = rng(121),
    items = SKILLS.flatMap((g, i) => g.items.map((text, j) => ({ text, i, j, of: g.items.length }))),
    crowd = formation(SKILLS.length * PER + items.length);
  const tones = [C.coral, C.butter, C.white, C.cobalt, C.pink],
    inkOn = [C.white, C.ink, C.ink, C.white, C.ink],
    centre: [number, number][] = [
      [kit.portrait ? -24 : -29, -9],
      [-15, -20],
      [0, -25],
      [kit.portrait ? 13 : 17, -21],
      [kit.portrait ? 22 : 28, -9],
    ];
  root.add(kit.flat(kit.disc(37, 0, 3), "#23b269"));
  SKILLS.forEach((g, i) => {
    const [cx, cz] = centre[i];
    stamp(
      13,
      13,
      (c) => {
        c.beginPath();
        c.arc(0, 0, 5.3, 0, 7);
        c.fill();
      },
      { count: PER, seed: 130 + i },
    ).forEach((p, q) => {
      const k = i * PER + q;
      crowd.x[k] = cx + p.x;
      crowd.z[k] = cz + p.z;
      paint(crowd, k, r() < 0.16 ? C.white : tones[i]);
    });
    const banner = kit.sign(g.title, {
      bg: tones[i],
      fg: inkOn[i],
      size: (i === 4 ? 1.9 : 2.2) / (kit.portrait ? 1.6 : 1),
      post: [4, 4, 4, 9, 9.5][i],
    });
    banner.position.set(cx, 0, cz - 4.6);
    banner.rotation.y = az;
    root.add(banner);
  });
  /* the signs */
  const cols = 3,
    boards = items.map((it) => {
      const lines = wrap(it.text),
        w = 460,
        h = 190;
      const art = kit.canvas(w, h, (g) => {
        g.fillStyle = tones[it.i];
        g.fillRect(0, 0, w, h);
        g.fillStyle = inkOn[it.i];
        let px = lines.length > 1 ? 72 : 84;
        kit.type(g, px);
        while (Math.max(...lines.map((l) => g.measureText(l).width)) > w - 40) kit.type(g, --px);
        lines.forEach((l, q) => g.fillText(l, w / 2, h / 2 + 4 + (q - (lines.length - 1) / 2) * px * 1.02));
      });
      const g = new THREE.Group(),
        b = kit.block(10.6, 4.4, 0.4, tones[it.i], 0.2),
        f = new THREE.Mesh(
          kit.keep(new THREE.PlaneGeometry(10.1, 4)),
          kit.keep(new THREE.MeshBasicMaterial({ map: art.t, toneMapped: false })),
        );
      b.position.y = 0;
      f.position.z = 0.22;
      const post = kit.block(0.34, 9, 0.34, C.cream, 0.08);
      post.position.set(0, -5, -0.1);
      g.add(b, f, post);
      root.add(g);
      const rows = Math.ceil(it.of / cols),
        row = Math.floor(it.j / cols),
        inRow = row === rows - 1 ? it.of - row * cols : cols,
        front = {
          x: ((it.j % cols) - (inRow - 1) / 2) * 13.6,
          y: 4 + (rows - 1 - row) * 6.2,
          z: 13 - (rows - 1 - row) * 2.4,
          s: 1.17,
        },
        [cx, cz] = centre[it.i],
        rest = {
          x: cx + ((it.j % 3) - 1) * 3.4,
          y: 2 + Math.floor(it.j / 3) * 1.4,
          z: cz + 3.6 - Math.floor(it.j / 3) * 2.4,
          s: 0,
        };
      g.position.set(rest.x, rest.y, rest.z);
      g.rotation.y = az;
      return { g, front, rest };
    });
  items.forEach((it, q) => paint(crowd, SKILLS.length * PER + q, tones[it.i]));
  const home = new Float32Array(crowd.n * 2);
  for (let k = 0; k < crowd.n; k++) home.set([crowd.x[k], crowd.z[k]], k * 2);
  let shown = 0,
    since = 0,
    time = 0;
  const call = (i: number) => {
    shown = i;
    since = time;
  };
  return {
    crowd,
    cam: { at: [0, 4.6, -1.4], az, el: 0.56, w: 68, h: 49 },
    rogue: { reach: 34, z: 23 },
    update({ t, dt }) {
      time = t;
      boards.forEach((b, q) => {
        const it = items[q],
          up = it.i === shown && t - since > it.j * 0.07,
          w = up ? b.front : b.rest,
          l = up ? 5 : 7,
          p = b.g.position;
        p.x = damp(p.x, w.x, l, dt);
        p.y = damp(p.y, w.y + Math.sin(t * 2.4 + q) * (up ? 0.16 : 0.05), l, dt);
        p.z = damp(p.z, w.z, l, dt);
        b.g.scale.setScalar(Math.max(1e-3, damp(b.g.scale.x, w.s, l, dt)));
        b.g.visible = b.g.scale.x > 0.02; // the groups at the back keep their signs down
        b.g.rotation.z = Math.sin(t * 1.9 + q * 1.3) * 0.03;
        const k = SKILLS.length * PER + q;
        crowd.x[k] = w.x;
        crowd.z[k] = w.z;
        crowd.arm[k] = 1;
        crowd.s[k] = up ? 2.2 : 1;
      });
      for (let k = 0; k < SKILLS.length * PER; k++) {
        const mine = Math.floor(k / PER) === shown,
          q = k % PER;
        crowd.x[k] = mine ? ((q % 52) - 25.5) * 0.84 + home[k * 2] * 0.03 : home[k * 2];
        crowd.z[k] = mine ? 15.4 + Math.floor(q / 52) * 1.05 : home[k * 2 + 1];
        crowd.s[k] = mine ? 1.25 : 1;
        crowd.arm[k] = mine && (k * 13 + Math.floor(t * 2)) % 3 === 0 ? 1 : 0;
        crowd.y[k] = mine ? Math.abs(Math.sin(t * 5 + k * 0.7)) * 0.3 : 0;
      }
    },
    act(choice = (shown + 1) % SKILLS.length) {
      call(choice);
    },
    who: (k) =>
      k < SKILLS.length * PER
        ? `${SKILLS[Math.floor(k / PER)].title}.`
        : `Holding up ${items[k - SKILLS.length * PER].text}.`,
  };
};
function wrap(text: string): string[] {
  if (text.length < 12) return [text];
  const cut = text.split(" ");
  if (cut.length === 1) return [text];
  if (cut.length === 2) return cut;
  return [cut.slice(0, -1).join(" "), cut[cut.length - 1]];
}
