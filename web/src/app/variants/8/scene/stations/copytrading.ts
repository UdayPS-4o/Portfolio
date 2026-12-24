import * as THREE from "three";
import { smooth, span } from "../../../_shared/kit";
import { PROJECT_FLOW } from "../../../_shared/story";
import { C, Cycle, Spring, V } from "../lib";
import { lightTags, type Ctx, type Pick, type Station } from "./types";

const MAX = 7,
  THICK = 0.5;

/** A coin lands on the wallet being watched. Three arcs carry the trade over, and each copier gets a coin of its own size. */
export function copytrading({ kit, sfx, burst, step, calm }: Ctx): Station {
  const { mats, add, box, ball, cyl, mesh } = kit,
    all = new THREE.Group(),
    g = new THREE.Group(), // everything that stands on the bench
    flow = PROJECT_FLOW.copytrading;
  const tags = flow.map((f, k) => kit.tag(f.name, { h: 0.95, w: [2.3, 2.5, 2.7, 2.3][k] }));

  g.position.y = 2.2;
  all.add(g);

  type Wallet = {
    x: number;
    z: number;
    r: number;
    coins: THREE.Group[];
    s: Spring;
    pad: THREE.Group;
    top: number;
  };
  const paints = [mats.cobalt, mats.tomato, mats.sun, mats.green],
    names = ["Target wallet", "Copier 1", "Copier 2", "Copier 3"];
  const wallets: Wallet[] = [
    [-6.6, 0.6, 1.65],
    [0.6, 0.9, 1.35],
    [4.2, 0.3, 1.1],
    [7.6, -0.3, 0.86],
  ].map(([x, z, r], k) => {
    const pad = new THREE.Group();
    add(pad, g, x, 0, z);
    const w = k ? 2.95 : 4.2;
    add(box(w, 1.7, 3.2, paints[k], 0.24), pad, 0, 1, 0);
    add(
      box(w + 0.12, 0.5, 3.3, kit.paint(["#1b459f", "#b8301d", "#d79c00", "#2f7a5e"][k], 0.4), 0.2),
      pad,
      0,
      1.75,
      0,
    );
    const l = kit.label(names[k], w - 0.35, 0.74, { bg: "#fffaf0", font: `800 1px ${kit.text}`, px: 62 });
    add(box(w - 0.2, 0.86, 0.12, mats.cream, 0.05), pad, 0, 0.85, 1.62);
    add(l, pad, 0, 0.85, 1.7);
    const coins = Array.from({ length: MAX }, (_, j) => {
      const o = new THREE.Group(),
        m = j % 2 ? mats.sun : mats.brass;
      o.add(cyl(r, r, THICK * 0.9, m, 44));
      const rim = mesh(new THREE.TorusGeometry(r * 0.72, 0.05, 6, 40), mats.cream);
      rim.rotation.x = Math.PI / 2;
      add(rim, o, 0, THICK * 0.46, 0);
      add(o, pad, 0, 0, 0);
      return o;
    });
    return { x, z, r, coins, s: new Spring(0, 0, 210, 11), pad, top: 2.05 };
  });

  /* the arcs */
  const arcs = [1, 2, 3].map((k) => {
    const a = wallets[0],
      b = wallets[k],
      high = [7.3, 9, 10.6][k - 1],
      pts = Array.from({ length: 21 }, (_, j) => {
        const f = j / 20,
          e = Math.pow(Math.sin(f * Math.PI), 0.62);
        return V(a.x + (b.x - a.x) * f, 1.6 + (high - 1.6) * e, -1.9 - (k - 1) * 0.5 + (b.z - a.z) * f * 0.5);
      }),
      curve = new THREE.CatmullRomCurve3(pts);
    g.add(mesh(new THREE.TubeGeometry(curve, 90, 0.34, 16), paints[k]));
    const pulse = add(ball([0.72, 0.6, 0.5][k - 1], mats.cream), g);
    return { curve, pulse };
  });
  add(tags[0].g, g, -8.6, 2.1, 1.9);
  tags[1].g.position.set(-2.9, 3.6, -1.9);
  g.add(tags[1].g);
  tags[2].g.position.set(0.7, 9.7, -2);
  g.add(tags[2].g);
  tags[3].g.position.set(8.9, 5.6, -2.6);
  g.add(tags[3].g);

  /* the chain underfoot: this block, and the next one */
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 128;
  const c = cv.getContext("2d")!,
    tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  let drawn = "";
  const draw = (n: number, on: number) => {
    const key = `${n}${on}`;
    if (key === drawn) return;
    drawn = key;
    c.fillStyle = "#fffaf0";
    c.fillRect(0, 0, 1024, 128);
    [0, 1].forEach((k) => {
      c.fillStyle = on === k ? (k ? C.tomato : C.cobalt) : "#eddcb8";
      c.beginPath();
      if (k) c.roundRect(436, 12, 576, 104, 22);
      else c.roundRect(12, 12, 330, 104, 22);
      c.fill();
      c.fillStyle = on === k ? "#fffaf0" : "#6d5f45";
      c.textAlign = "center";
      c.font = `800 62px ${kit.text}`;
      c.fillText(k ? `Block ${n + 1}: copies` : `Block ${n}`, k ? 724 : 177, 86);
    });
    c.fillStyle = "#23262b";
    c.fillRect(342, 58, 94, 12);
    tex.needsUpdate = true;
  };
  add(box(19.6, 2.2, 5.4, mats.birch, 0.12), all, 0.2, 1.1, -0.2);
  add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 1.2),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }),
    ),
    all,
    0.2,
    1.52,
    2.53,
  );

  let n = 3,
    dir = 1;
  const cyc = new Cycle(4.6, [0, 0.9, 1.7, 2.7], step, calm, 2.2);
  const trade = () => {
    cyc.play();
    sfx.pop();
  };
  /** every run is one trade: bought until the stacks are full, then sold again */
  const next = () => {
    if (n >= MAX) dir = -1;
    if (n <= 2) dir = 1;
    n += dir;
  };
  const picks: Pick[] = wallets.map((w, k) => ({
    obj: w.pad,
    cursor: "pointer",
    hover: () => w.s.kick(2),
    down: () => {
      if (k) w.s.kick(7);
      else trade();
      sfx.knock(260 + k * 60);
    },
  }));
  let runs = 0,
    hitA = false,
    hitB = false;
  return {
    g: all,
    picks,
    play: trade,
    probe: () => [n, cyc.step, cyc.n],
    update(_q, dt, _t, live) {
      const run = cyc.tick(dt, live);
      if (cyc.n !== runs) {
        runs = cyc.n;
        next();
      }
      lightTags(tags, live ? cyc.step : -1, dt);
      draw(cyc.n + 1, run < 0.5 ? -1 : run < 2.7 ? 0 : 1);
      const landA = span(run, 0.05, 0.7),
        landB = span(run, 2.45, 3.05);
      if (landA >= 1 !== hitA) {
        hitA = landA >= 1;
        if (hitA) {
          wallets[0].s.kick(-5);
          sfx.thud();
        }
      }
      if (landB >= 1 !== hitB) {
        hitB = landB >= 1;
        if (hitB) {
          wallets.slice(1).forEach((w, k) => w.s.kick(-5 - k));
          sfx.note(4);
          sfx.note(6);
          for (const w of wallets.slice(1)) burst(g.localToWorld(V(w.x, 5, w.z + 1)), 6, 0.5);
        }
      }
      wallets.forEach((w, k) => {
        const f = k ? landB : landA,
          sq = w.s.step(dt);
        w.pad.scale.set(1 - sq * 0.012, 1 + sq * 0.03, 1 - sq * 0.012);
        w.coins.forEach((o, j) => {
          const moving = dir > 0 ? j === n - 1 : j === n,
            there = j < (dir > 0 ? n - 1 : n);
          let y = w.top + THICK * (j + 0.5),
            s = there ? 1 : 0.001;
          if (moving) {
            const e = dir > 0 ? 1 - f * f : f * f; // falls in when bought, lifts off when sold
            y += e * 7;
            s = Math.max(0.001, dir > 0 ? smooth(f * 6) : 1 - smooth(span(f, 0.7, 1)));
            o.rotation.z = e * 1.2;
          } else o.rotation.z = 0;
          o.position.y = y;
          o.scale.setScalar(s);
        });
      });
      arcs.forEach((a, k) => {
        const u = span(run, 1.1 + k * 0.05, 2.5 + k * 0.05);
        a.curve.getPoint(smooth(u), a.pulse.position);
        a.pulse.scale.setScalar(u > 0 && u < 1 ? 1 + Math.sin(u * 20) * 0.06 : 0.001);
      });
    },
  };
}
