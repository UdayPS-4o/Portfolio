import * as THREE from "three";
import { PROJECTS, ROLES, SKILLS } from "../_shared/content";
import { rng } from "../_shared/kit";
import { gloss, puff, type Air, type Draw } from "./puff";

export const C = {
  pink: "#ff4fa3",
  tang: "#ff8a1e",
  lemon: "#ffe15a",
  aqua: "#35c9d6",
  lime: "#9be15d",
  white: "#fffdf4",
  ink: "#47102f",
};
export const FLOOR = -3.1;
export type Toy = {
  g: THREE.Group;
  inner: THREE.Group;
  air?: Air;
  h: number;
  r: number;
  home: THREE.Vector3;
  p: THREE.Vector3;
  v: THREE.Vector3;
  rot: THREE.Vector3;
  w: THREE.Vector3;
  lean: THREE.Vector3;
  fill: number;
  fv: number;
  extra: number;
  loose: number;
  fly: number;
  leak: number;
  fixed: boolean;
  /** one of the balls in the pit: keeps its place by itself and pushes its neighbours */ pit: boolean;
  /** which skill group a ball belongs to */ group: number;
  /** toys that sit on each other bob together instead of one by one */ rides: boolean;
  name: string;
};
export type Stop = {
  g: THREE.Group;
  toys: Toy[];
  /** `still`: the visitor asked for less motion, so nothing moves by itself */
  tick?: (t: number, dt: number, air: number, still: boolean) => void;
  /** what a click on one toy does, besides the bounce */ poke?: (toy: Toy) => void;
  /** what the button on the card does; without it the first toy is poked */ trick?: () => void;
  /** camera: turned round the toy, and raised above it */ az?: number;
  el?: number;
  w: number;
  h: number;
  pw?: number;
  ph?: number;
  cy?: number;
};

const inner = (o: THREE.Object3D) => {
  const g = new THREE.Group();
  g.add(o);
  return g;
};
export function toy(
  o: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  h: number,
  r: number,
  k: Partial<Toy> = {},
): Toy {
  const g = new THREE.Group(),
    i = inner(o);
  g.add(i);
  const home = new THREE.Vector3(x, y, z);
  const t: Toy = {
    g,
    inner: i,
    h,
    r,
    home,
    p: home.clone(),
    v: new THREE.Vector3(),
    rot: new THREE.Vector3(),
    w: new THREE.Vector3(),
    lean: new THREE.Vector3(),
    fill: 0,
    fv: 0,
    extra: 0,
    loose: 0,
    fly: 0,
    leak: 0,
    fixed: false,
    pit: false,
    group: -1,
    rides: false,
    name: "",
    ...k,
  };
  g.userData.toy = t;
  return t;
}
const shade = (m: THREE.Mesh) => {
  m.castShadow = m.receiveShadow = true;
  return m;
};
const ball = new THREE.SphereGeometry(1, 40, 26),
  nozzle = new THREE.CylinderGeometry(0.1, 0.13, 0.22, 14),
  cap = new THREE.CylinderGeometry(0.14, 0.14, 0.07, 14);
export function valveMesh(c: string) {
  const g = new THREE.Group(),
    a = shade(new THREE.Mesh(nozzle, gloss({ color: C.white }))),
    b = shade(new THREE.Mesh(cap, gloss({ color: c })));
  b.position.y = 0.13;
  const reach = new THREE.Mesh(ball, b.material); // not drawn: makes the little valve easier to hit with a finger
  reach.visible = false;
  reach.scale.setScalar(0.36);
  g.add(a, b, reach);
  g.userData.valve = true;
  return g;
}
export const ring = (R: number, r: number, c: string, stripe?: string, n = 10) => {
  const m = gloss({ color: stripe ? "#ffffff" : c });
  if (stripe) {
    const cv = document.createElement("canvas");
    cv.width = 1024;
    cv.height = 8;
    const g = cv.getContext("2d")!;
    for (let i = 0; i < n * 2; i++) {
      g.fillStyle = i % 2 ? stripe : c;
      g.fillRect((i * 1024) / n / 2, 0, 1024 / n / 2 + 1, 8);
    }
    m.map = new THREE.CanvasTexture(cv);
    m.map.colorSpace = THREE.SRGBColorSpace;
  }
  return shade(new THREE.Mesh(new THREE.TorusGeometry(R, r, 22, 72), m));
};
const balloonGeo = (() => {
  const p: THREE.Vector2[] = [];
  for (let i = 0; i <= 26; i++) {
    const a = (i / 26) * Math.PI,
      y = -Math.cos(a),
      r = Math.sin(a) * (1 + 0.12 * y);
    p.push(new THREE.Vector2(Math.max(0.001, r * (y < 0 ? 1 - 0.16 * y * y : 1)), y * (y < 0 ? 1.28 : 1)));
  }
  p.unshift(new THREE.Vector2(0.001, -1.42), new THREE.Vector2(0.14, -1.42), new THREE.Vector2(0.05, -1.3));
  return new THREE.LatheGeometry(p, 30);
})();
export { balloonGeo };

export function buildStops(F: [string, string]): (() => Stop)[] {
  const M = F[0],
    N = F[1],
    T = (
      g: CanvasRenderingContext2D,
      s: string,
      x: number,
      y: number,
      size: number,
      c: string,
      f = M,
      stroke = 0,
      sc = "#fff",
    ) => {
      g.font = `${f === M ? 400 : 900} ${size}px ${f}`;
      if (stroke) {
        g.strokeStyle = sc;
        g.lineWidth = stroke;
        g.strokeText(s, x, y);
      }
      g.fillStyle = c;
      g.fillText(s, x, y);
    };
  const rr = (
    g: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    c: string,
  ) => {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const P = (
    w: number,
    h: number,
    base: string,
    d: Draw,
    x: number,
    y: number,
    z: number,
    o: Parameters<typeof puff>[4] & {
      valve?: [number, number, number?];
      r?: number;
      name?: string;
      rides?: boolean;
    } = {},
  ) => {
    const p = puff(w, h, base, d, o),
      t = toy(p.g, x, y, z, h, o.r ?? Math.min(w, h) * 0.46, {
        air: p.air,
        name: o.name ?? "",
        rides: o.rides ?? false,
      });
    if (o.valve) {
      const v = valveMesh(base === C.tang ? C.aqua : C.tang);
      v.position.set(o.valve[0], p.top(o.valve[0]) + 0.12, 0.05);
      v.rotation.z = o.valve[2] ?? 0;
      p.g.add(v);
    }
    return t;
  };
  const stop = (toys: Toy[], w: number, h: number, k: Partial<Stop> = {}): Stop => {
    const g = new THREE.Group();
    toys.forEach((t) => g.add(t.g));
    return { g, toys, w, h, ...k };
  };

  return [
    /* UDAY */ () => {
      const cols = [C.pink, C.tang, C.aqua, C.pink],
        xs = [-4.15, -1.35, 1.4, 4.15];
      const toys = [..."UDAY"].map((c, i) =>
        P(
          3.3,
          4.2,
          cols[i],
          (g) => T(g, c, 0, 22, 430, cols[i]),
          xs[i],
          -0.75 + (i % 2) * 0.35,
          (i % 2) * -0.5,
          { fat: 0.95, n: 104, valve: [[-0.85, -0.45, 0.05, 0.95][i], 0], r: 1.3, name: `The ${c}` },
        ),
      );
      return stop(toys, 12.6, 4.75, { pw: 11.6, ph: 5.6, cy: -0.7 });
    },
    /* a float ring and a pump */ () => {
      const r = ring(2, 0.82, C.pink, C.white, 7),
        v = valveMesh(C.aqua);
      v.position.set(0.6, 2.75, 0.2);
      const grp = new THREE.Group();
      grp.add(r, v);
      const a = toy(grp, -0.8, -0.3, 0, 5.6, 2.3, {
        name: "The float ring",
        lean: new THREE.Vector3(-0.25, 0.35, 0),
      });
      const pg = new THREE.Group(),
        base = shade(
          new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.25, 32), gloss({ color: C.tang })),
        ),
        body = shade(
          new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 2.4, 32), gloss({ color: C.aqua })),
        ),
        band = shade(
          new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.22, 32), gloss({ color: C.lemon })),
        ),
        rod = shade(
          new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.2, 14), gloss({ color: "#ffffff" })),
        ),
        bar = shade(new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 1.3, 8, 18), gloss({ color: C.pink })));
      base.position.y = -1.5;
      body.position.y = -0.2;
      band.position.y = 1;
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 1.1;
      const plunge = new THREE.Group();
      plunge.add(rod, bar);
      plunge.position.y = 1.6;
      pg.add(base, body, band, plunge);
      const pumpT = toy(pg, 3.4, FLOOR + 1.75, 1.1, 3.2, 1.1, { fixed: true, name: "The pump" });
      const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(3.4, FLOOR + 0.6, 1.7),
          new THREE.Vector3(2.4, FLOOR + 0.25, 2.8),
          new THREE.Vector3(0.6, FLOOR + 0.3, 2.7),
          new THREE.Vector3(-0.9, FLOOR + 0.2, 1.4),
        ]),
        hose = shade(new THREE.Mesh(new THREE.TubeGeometry(curve, 50, 0.12, 10), gloss({ color: C.lemon })));
      const spin = () => {
        a.rot.z += Math.PI * 2; // the spring unwinds it again: one full turn with some overshoot
        a.v.y += 3;
      };
      const s = stop([a, pumpT], 8.6, 7.2, { pw: 8.2, ph: 6.6, cy: -0.2, az: 0.14, trick: spin });
      s.g.add(hose);
      s.tick = (t, _d, air) => {
        plunge.position.y = 1.55 + (air > 1.02 || air < 0.96 ? Math.sin(t * 13) * 0.55 : 0);
      };
      return s;
    },
    /* Delivo ship */ () => {
      const ship = P(
        8,
        3.4,
        C.pink,
        (g) => {
          g.fillStyle = C.pink;
          g.beginPath();
          g.moveTo(-375, -20);
          g.quadraticCurveTo(-300, 10, -200, 10);
          g.lineTo(190, 10);
          g.quadraticCurveTo(290, 0, 378, -60);
          g.quadraticCurveTo(350, 120, 262, 148);
          g.lineTo(-268, 148);
          g.quadraticCurveTo(-350, 110, -375, -20);
          g.fill();
          g.save();
          g.globalCompositeOperation = "source-atop";
          rr(g, -400, 96, 800, 80, 0, C.white);
          for (let i = -4; i < 5; i++) {
            g.fillStyle = C.aqua;
            g.beginPath();
            g.arc(i * 78, 150, 42, 0, 7);
            g.fill();
          }
          T(g, ROLES.find((r) => r.id === "delivo")!.company, 20, 58, 92, "#fff");
          g.restore();
        },
        0,
        -1.55,
        0.3,
        { fat: 0.75, valve: [-3.4, 0.55, 0.3], r: 1.6, name: "The ship", rides: true },
      );
      const crate = (x: number, y: number, c: string) =>
        P(
          1.75,
          1.45,
          c,
          (g) => {
            rr(g, -76, -61, 152, 122, 22, c);
            g.fillStyle = "rgba(255,255,255,.5)";
            g.fillRect(-52, -61, 12, 122);
            g.fillRect(40, -61, 12, 122);
          },
          x,
          y,
          0,
          { n: 46, r: 0.72, name: "A crate", rides: true },
        );
      const cab = P(
        2,
        2.6,
        C.white,
        (g) => {
          rr(g, -84, -30, 168, 150, 26, C.white);
          rr(g, -50, -118, 72, 130, 22, C.tang);
          g.fillStyle = C.white;
          g.fillRect(-50, -88, 72, 20);
          for (const x of [-44, 8]) rr(g, x, 6, 38, 42, 12, C.aqua);
        },
        -2.3,
        -0.5,
        -0.1,
        { n: 56, r: 1, seam: "#ffd7ea", name: "The bridge", rides: true },
      );
      const lb = toy(ring(0.62, 0.24, C.tang, C.white, 4), 3.9, FLOOR + 0.9, 1.9, 1.7, 0.85, {
        name: "The life ring",
        lean: new THREE.Vector3(-0.5, -0.4, 0),
      });
      /* round puffs out of the funnel, thicker after the horn */
      const PUFFS = 6,
        smoke = new THREE.InstancedMesh(ball, gloss({ color: "#ffffff", roughness: 0.35 }), PUFFS),
        o = new THREE.Object3D();
      smoke.castShadow = true;
      smoke.frustumCulled = false;
      let puffT = 0,
        horn = 0;
      const crates = [
        crate(-0.4, -1.05, C.white),
        crate(1.15, -1.05, C.tang),
        crate(2.62, -0.98, C.lemon),
        crate(0.38, 0.2, C.lime),
        crate(1.9, 0.22, C.pink),
        crate(1.14, 1.45, C.aqua),
      ];
      const s = stop([ship, cab, ...crates, lb], 9.2, 6.9, {
        pw: 8.8,
        ph: 6.3,
        cy: -0.45,
        az: -0.24,
        el: 0.13,
        trick: () => {
          horn = 1;
          crates.forEach((c, i) => (c.v.y += 3 + (i % 3) * 1.4));
          cab.fv += 5;
        },
        tick: (_t, dt, air, still) => {
          horn *= Math.exp(-0.9 * dt);
          puffT += dt * (still ? horn : 0.28 + horn * 0.9);
          for (let i = 0; i < PUFFS; i++) {
            const k = (puffT + i / PUFFS) % 1,
              size = Math.sin(Math.PI * Math.min(1, k * 1.15)) * (0.3 + k * 0.5) * (0.8 + horn * 0.6);
            o.position.set(
              cab.p.x - 0.12 - k * k * 2.1,
              cab.p.y + 1.3 + k * 2.3,
              -0.1 + Math.sin(i * 2.4) * 0.25 * k,
            );
            o.scale.setScalar(still && horn < 0.05 ? 0 : Math.max(0, size) * Math.min(1, air));
            o.updateMatrix();
            smoke.setMatrixAt(i, o.matrix);
          }
          smoke.instanceMatrix.needsUpdate = true;
        },
      });
      s.g.add(smoke);
      return s;
    },
    /* Tradyon speech bubble and chart */ () => {
      const b = P(
        6.6,
        4.8,
        C.aqua,
        (g) => {
          g.fillStyle = C.aqua;
          g.beginPath();
          g.roundRect(-300, -215, 600, 340, 120);
          g.fill();
          g.beginPath();
          g.moveTo(-190, 90);
          g.quadraticCurveTo(-180, 190, -255, 222);
          g.quadraticCurveTo(-90, 210, -40, 100);
          g.fill();
          T(g, "Tradyon", 0, -118, 96, "#fff", M, 16, "#0b5f6e");
        },
        0,
        0.35,
        -0.5,
        { fat: 0.55, valve: [2.4, 2.02, -0.3], r: 2.1, name: "The speech bubble" },
      );
      const cs = [C.pink, C.lemon, C.tang, C.white],
        hs = [0.55, 1.05, 0.8, 1.5],
        bars = hs.map((h, i) => {
          const m = shade(
            new THREE.Mesh(new THREE.CapsuleGeometry(0.36, h, 10, 24), gloss({ color: cs[i] })),
          );
          return toy(m, -1.65 + i * 1.1, -0.75 + h / 2, 0.95, h + 0.72, 0.5, { name: "A chart tube" });
        });
      const want = [1, 1, 1, 1],
        size = [1, 1, 1, 1],
        speed = [0, 0, 0, 0];
      let deal = 0;
      return stop([b, ...bars], 7.6, 6.2, {
        pw: 7,
        ph: 5.8,
        cy: -0.35,
        az: 0.26,
        el: 0.14,
        trick: () => {
          deal++;
          bars.forEach((x, i) => {
            want[i] = deal % 4 ? 0.62 + ((i * 7 + deal * 5) % 9) * 0.1 : 1;
            x.v.y += 2 + i;
          });
        },
        tick: (_t, dt) =>
          bars.forEach((x, i) => {
            speed[i] += ((want[i] - size[i]) * 90 - speed[i] * 7) * Math.min(dt, 0.04);
            size[i] = Math.max(0.3, size[i] + speed[i] * Math.min(dt, 0.04));
            const m = x.inner.children[0];
            m.scale.y = size[i];
            m.position.y = ((size[i] - 1) * x.h) / 2;
          }),
      });
    },
    /* Akin beach balls */ () => {
      const cities = ROLES.find((r) => r.id === "akin")!.cities!,
        pal = [
          [C.pink, C.white],
          [C.tang, C.lemon],
          [C.aqua, C.white],
          [C.lemon, C.pink],
        ],
        at = [
          [-2.1, -1.5, 0.6, 1.6],
          [1.75, -1.35, 0.4, 1.72],
          [-1.25, 1.55, -0.3, 1.45],
          [2.05, 1.9, -0.4, 1.4],
        ];
      const toys = cities.map((c, i) => {
        const cv = document.createElement("canvas");
        cv.width = 1024;
        cv.height = 512;
        const g = cv.getContext("2d")!;
        g.textAlign = "center";
        g.textBaseline = "middle";
        for (let k = 0; k < 6; k++) {
          g.fillStyle = pal[i][k % 2];
          g.fillRect((k * 1024) / 6, 0, 171, 512);
          g.fillStyle = "rgba(255,255,255,.85)";
          g.fillRect((k * 1024) / 6 - 2, 0, 4, 512);
        }
        g.fillStyle = C.white;
        g.fillRect(0, 0, 1024, 34);
        g.fillRect(0, 478, 1024, 34);
        for (const x of [256, 768]) {
          rr(g, x - 158, 196, 316, 120, 60, C.white);
          T(g, c, x, 262, c.length > 6 ? 72 : 88, i === 2 ? "#00717d" : "#c4126b");
        }
        const m = gloss({ map: new THREE.CanvasTexture(cv) });
        m.map!.colorSpace = THREE.SRGBColorSpace;
        const b = shade(new THREE.Mesh(ball, m));
        b.rotation.y = -Math.PI * 1;
        b.scale.setScalar(at[i][3]);
        const v = valveMesh(C.tang);
        v.position.y = at[i][3];
        const q = new THREE.Group();
        q.add(b, v);
        return toy(q, at[i][0], at[i][1], at[i][2], at[i][3] * 2, at[i][3], { name: `The ${c} ball` });
      });
      return stop(toys, 8, 7, {
        pw: 7.4,
        ph: 6.7,
        cy: 0,
        trick: () => toys.forEach((x, i) => ((x.v.y += 7 + i * 1.6), (x.rot.y += Math.PI * 2))),
      });
    },
    /* Field ops: cartridge and phone, one hose */ () => {
      const cart = P(
        4.6,
        4.8,
        C.tang,
        (g) => {
          rr(g, -205, -218, 410, 436, 46, C.tang);
          rr(g, -160, -218, 320, 34, 8, "#e36d00");
          rr(g, -150, -150, 300, 210, 34, C.white);
          T(g, "FoxPro", 0, -76, 84, "#c4126b");
          T(g, "DBF files", 0, 6, 46, C.ink, N);
          for (let i = -3; i < 4; i++) rr(g, i * 44 - 13, 120, 26, 80, 10, C.lemon);
        },
        -1.6,
        -0.55,
        -0.2,
        { fat: 0.62, valve: [1.55, 2.24], name: "The cartridge" },
      );
      const ph = P(
        2.4,
        3.9,
        C.pink,
        (g) => {
          rr(g, -104, -178, 208, 356, 46, C.pink);
          rr(g, -80, -136, 160, 258, 24, C.white);
          rr(g, -66, -116, 100, 44, 20, C.aqua);
          rr(g, -34, -60, 100, 44, 20, C.lime);
          rr(g, -66, -4, 118, 44, 20, C.aqua);
          rr(g, -34, 52, 100, 44, 20, C.lime);
        },
        2.5,
        -0.9,
        0.7,
        { fat: 0.6, n: 66, valve: [-0.7, 1.86], name: "The phone" },
      );
      cart.lean.set(-0.05, 0.12, 0.05);
      ph.lean.set(-0.05, -0.2, -0.08);
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.2, -2.7, 0.5),
        new THREE.Vector3(-0.2, FLOOR + 0.25, 2.2),
        new THREE.Vector3(1.6, FLOOR + 0.25, 2.4),
        new THREE.Vector3(2.4, -2.6, 1),
      ]);
      /* messages run through the hose as bulges, from the phone to the old data files */
      const bulge = new THREE.InstancedMesh(ball, gloss({ color: C.pink }), 3),
        o = new THREE.Object3D(),
        run = [2, 2, 2];
      bulge.castShadow = true;
      bulge.frustumCulled = false;
      let wait = 1.5;
      const send = () => {
        const i = run.findIndex((x) => x > 1);
        if (i >= 0) run[i] = 0;
        ph.fv += 3;
      };
      const s = stop([cart, ph], 8.2, 6.3, {
        pw: 7.4,
        ph: 5.9,
        cy: -0.5,
        az: 0.24,
        trick: send,
        poke: (x) => x === ph && send(),
        tick: (_t, dt, air, still) => {
          if (!still && (wait -= dt) < 0) {
            wait = 3.4;
            send();
          }
          for (let i = 0; i < 3; i++) {
            const was = run[i];
            run[i] = Math.min(2, was + dt * 0.75);
            if (was < 1 && run[i] >= 1) cart.fv += 3.2;
            c.getPoint(1 - Math.min(1, run[i]), o.position);
            o.scale.setScalar(run[i] >= 1 ? 0 : 0.34 * Math.min(1, air));
            o.updateMatrix();
            bulge.setMatrixAt(i, o.matrix);
          }
          bulge.instanceMatrix.needsUpdate = true;
        },
      });
      s.g.add(
        shade(new THREE.Mesh(new THREE.TubeGeometry(c, 44, 0.15, 10), gloss({ color: C.lemon }))),
        bulge,
      );
      return s;
    },
    /* EHR: a padlock and the key that opens it */ () => {
      const lock = P(
        4.8,
        4,
        C.lemon,
        (g) => {
          rr(g, -215, -176, 430, 352, 100, C.lemon);
          g.fillStyle = "#c4126b";
          g.beginPath();
          g.arc(0, -36, 46, 0, 7);
          g.fill();
          g.beginPath();
          g.moveTo(-22, -20);
          g.lineTo(22, -20);
          g.lineTo(38, 86);
          g.lineTo(-38, 86);
          g.fill();
          g.fillStyle = "#fff";
          for (const x of [-160, 160]) {
            g.beginPath();
            g.arc(x, 110, 16, 0, 7);
            g.fill();
          }
        },
        -1.05,
        -1.05,
        0,
        { fat: 0.72, valve: [1.7, 1.55, -0.6], name: "The padlock", r: 1.9 },
      );
      const sh = new THREE.Group(),
        arc = shade(
          new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.42, 20, 44, Math.PI), gloss({ color: C.pink })),
        );
      arc.position.set(-1.25, 0.9, 0);
      sh.add(arc);
      for (const x of [0, -2.5]) {
        const l = shade(
          new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.1, 8, 20), gloss({ color: C.pink })),
        );
        l.position.set(x, 0.35, 0);
        sh.add(l);
      }
      sh.position.set(1.25, 1.45, -0.05);
      lock.inner.children[0].add(sh);
      const key = P(
        2,
        4,
        C.aqua,
        (g) => {
          g.lineWidth = 46;
          g.strokeStyle = C.aqua;
          g.beginPath();
          g.arc(0, -108, 58, 0, 7);
          g.stroke();
          rr(g, -24, -46, 48, 226, 22, C.aqua);
          rr(g, 0, 78, 74, 40, 16, C.aqua);
          rr(g, 0, 134, 62, 40, 16, C.aqua);
        },
        2.75,
        -0.75,
        1,
        { fat: 0.85, n: 70, valve: [0, 0], name: "The key", r: 1 },
      );
      const rest = key.home.clone(),
        hole = new THREE.Vector3(-1.05, 0.35, 1.75), // the tip of the key reaches the keyhole from here
        away = new THREE.Vector3(0, 0, -0.32);
      key.lean.copy(away);
      let open = 0,
        a = 0,
        job = -1; // seconds since the key was put in
      const turn = () => {
        if (job < 0) job = 0;
      };
      return stop([lock, key], 7.8, 7.2, {
        pw: 8.3,
        ph: 6.8,
        cy: 0.15,
        az: -0.22,
        el: 0.12,
        trick: turn,
        poke: turn,
        tick: (_t, dt, air) => {
          // dropping the key on the lock works too
          if (job < 0 && Math.abs(key.p.x - hole.x) < 1.1 && Math.abs(key.p.y - hole.y) < 2) turn();
          if (job >= 0) {
            const was = job;
            job += dt;
            key.loose = 0;
            key.home.copy(job < 1.5 ? hole : rest);
            key.lean.z = job < 0.45 ? 0 : job < 1.5 ? 1.57 * Math.min(1, (job - 0.45) / 0.3) : away.z;
            if (was < 0.8 && job >= 0.8) {
              open = 1 - open;
              lock.fv += 4;
            }
            if (job > 2.6) job = -1;
          }
          a += (open * 0.85 * Math.min(1, air) - a) * (1 - Math.exp(-7 * dt));
          sh.rotation.y = -a;
          sh.position.y = 1.2 + a * 0.75;
        },
      });
    },
    /* Checkout stopwatch */ () => {
      const w = P(
        5.2,
        6.2,
        C.aqua,
        (g) => {
          rr(g, -42, -292, 84, 90, 22, C.pink);
          g.save();
          g.rotate(0.62);
          rr(g, -28, -262, 56, 70, 18, C.pink);
          g.restore();
          g.fillStyle = C.aqua;
          g.beginPath();
          g.arc(0, 50, 236, 0, 7);
          g.fill();
          g.fillStyle = C.white;
          g.beginPath();
          g.arc(0, 50, 176, 0, 7);
          g.fill();
          g.fillStyle = C.ink;
          for (let i = 0; i < 12; i++) {
            g.save();
            g.translate(0, 50);
            g.rotate((i * Math.PI) / 6);
            g.beginPath();
            g.roundRect(-6, -160, 12, i % 3 ? 20 : 34, 6);
            g.fill();
            g.restore();
          }
          T(g, PROJECTS.find((p) => p.id === "ecommerce")!.metric.value, 0, 136, 88, "#c4126b");
        },
        0,
        -0.05,
        0,
        { fat: 0.42, valve: [2, 0.75, -0.9], name: "The stopwatch", r: 2.3 },
      );
      const hand = new THREE.Group(),
        n = shade(new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.95, 6, 12), gloss({ color: C.tang }))),
        hub = shade(new THREE.Mesh(ball, gloss({ color: C.tang })));
      n.position.y = 0.55;
      hub.scale.setScalar(0.22);
      hand.add(n, hub);
      hand.position.set(0, -0.5, 1.15);
      w.inner.children[0].add(hand);
      let lap = 1; // 1: the hand rests at twelve
      const start = () => {
        lap = 0;
      };
      return stop([w], 6.6, 7.2, {
        pw: 6,
        ph: 6.6,
        cy: 0.1,
        az: 0.3,
        el: 0.1,
        poke: start,
        trick: start,
        tick: (_t, dt, air) => {
          const was = lap;
          lap = Math.min(1, lap + dt / 1.9); // once round in just under two seconds
          if (was < 1 && lap >= 1) w.fv += 5;
          const e = lap < 1 ? lap : 1;
          hand.rotation.z = -Math.PI * 2 * e;
          hand.position.z = 0.15 + 1.02 * air;
        },
      });
    },
    /* Ticketing: a rope of 50 little balloons on one controller */ () => {
      const box = P(
        3.6,
        2.7,
        C.pink,
        (g) => {
          rr(g, -160, -114, 320, 228, 80, C.pink);
          T(g, "50", 0, 12, 190, "#fff");
        },
        0,
        -1.65,
        0.6,
        { fat: 0.8, valve: [-1.2, 1.1, 0.3], name: "The controller", r: 1.35 },
      );
      const im = new THREE.InstancedMesh(balloonGeo, gloss({ color: "#ffffff" }), 50),
        col = new THREE.Color(),
        o = new THREE.Object3D(),
        pal = [C.pink, C.tang, C.lemon, C.aqua, C.white];
      im.castShadow = true;
      im.frustumCulled = false;
      for (let i = 0; i < 50; i++) im.setColorAt(i, col.set(pal[i % 5]));
      const lp = new Float32Array(50 * 6),
        lg = new THREE.BufferGeometry();
      lg.setAttribute("position", new THREE.BufferAttribute(lp, 3));
      const ln = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#c4126b" }));
      ln.frustumCulled = false;
      let wave = 9; // where the wave is on its way from left (-7) to right (7)
      const s = stop([box], 9.6, 7.6, {
        pw: 9.4,
        ph: 7,
        cy: 0.2,
        az: -0.12,
        el: 0.06,
        poke: () => {
          wave = -7;
          box.fv += 5;
        },
        tick: (t, dt, air) => {
          wave = Math.min(9, wave + dt * 8);
          for (let i = 0; i < 50; i++) {
            const row = Math.floor(i / 10),
              k = (i % 10) - 4.5,
              u = Math.min(1.35, Math.max(0.12, air * 1.6 - (i / 50) * 0.6)),
              x = k * (0.86 + row * 0.03) + Math.sin(t * 0.8 + i) * 0.06,
              y =
                0.75 +
                row * 0.72 -
                k * k * 0.035 +
                Math.sin(t * 1.6 + k * 0.6 + row) * 0.09 +
                1.15 * Math.exp(-(k - wave) * (k - wave) * 0.55),
              yy = y * Math.min(1, u) + FLOOR * 0.6 * (1 - Math.min(1, u)),
              z = -0.4 - (row % 2) * 0.45;
            o.position.set(x, yy, z);
            o.scale.set(0.34 * u, 0.36 * u, 0.34 * u);
            o.rotation.set(0, 0, Math.sin(t + i) * 0.12 - k * 0.05);
            o.updateMatrix();
            im.setMatrixAt(i, o.matrix);
            lp[i * 6] = x;
            lp[i * 6 + 1] = yy - 0.45 * u;
            lp[i * 6 + 2] = z;
            lp[i * 6 + 3] = k * 0.08;
            lp[i * 6 + 4] = -0.5;
            lp[i * 6 + 5] = 0.4;
          }
          im.instanceMatrix.needsUpdate = true;
          lg.attributes.position.needsUpdate = true;
        },
      });
      s.g.add(im, ln);
      return s;
    },
    /* Copy trading: the second balloon does what the first one does */ () => {
      const mk = (c: string, s: string) => {
        const cv = document.createElement("canvas");
        cv.width = 1024;
        cv.height = 512;
        const g = cv.getContext("2d")!;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillStyle = c;
        g.fillRect(0, 0, 1024, 512);
        for (const x of [256, 768]) T(g, s, x, 215, 88, "#fff");
        const m = gloss({ map: new THREE.CanvasTexture(cv) });
        m.map!.colorSpace = THREE.SRGBColorSpace;
        const b = shade(new THREE.Mesh(balloonGeo, m));
        b.scale.setScalar(1.75);
        b.rotation.y = -Math.PI / 2;
        return b;
      };
      const face = new THREE.Vector3(0, 0.16, 0), // the words look at the camera, which stands a little to the side
        a = toy(mk(C.pink, "Target"), -2.25, 0.5, 0.2, 4.6, 1.75, { name: "The target", lean: face.clone() }),
        b = toy(mk("#12a7b6", "Copier"), 2.25, 0.5, 0.2, 4.6, 1.75, {
          name: "The copier",
          lean: face.clone(),
        }),
        pts = Array.from({ length: 5 }, () => new THREE.Vector3()),
        cv = new THREE.CatmullRomCurve3(pts),
        beads = new THREE.InstancedMesh(
          new THREE.SphereGeometry(0.13, 14, 10),
          gloss({ color: C.lemon }),
          34,
        ),
        o = new THREE.Object3D(),
        q = new THREE.Vector3();
      beads.castShadow = true;
      beads.frustumCulled = false;
      const s = stop([a, b], 8.8, 7, {
        pw: 8,
        ph: 6.6,
        cy: -0.1,
        az: 0.16,
        trick: () => {
          a.v.set(-4, 9, 0);
          a.w.z += 3;
          a.loose = 1.1;
        },
        tick: () => {
          pts[0].set(a.p.x, a.p.y - 2.5, 0.2);
          pts[4].set(b.p.x, b.p.y - 2.5, 0.2);
          pts[1].set(a.p.x + 0.5, FLOOR + 0.4, 1);
          pts[2].set((a.p.x + b.p.x) / 2, FLOOR + 0.25, 1.5);
          pts[3].set(b.p.x - 0.5, FLOOR + 0.4, 1);
          for (let i = 0; i < 34; i++) {
            cv.getPoint(i / 33, q);
            o.position.copy(q);
            o.updateMatrix();
            beads.setMatrixAt(i, o.matrix);
          }
          beads.instanceMatrix.needsUpdate = true;
        },
      });
      s.g.add(beads);
      return s;
    },
    /* Skills: the ball pit */ () => {
      const all = SKILLS.flatMap((k, gi) => k.items.map((n) => ({ n, gi }))),
        pal = [C.pink, C.tang, C.lemon, C.aqua, C.lime],
        ink = ["#fff", "#47102f", "#47102f", "#47102f", "#47102f"],
        G = 6,
        cv = document.createElement("canvas");
      const sharp = matchMedia("(pointer: coarse)").matches ? 1 : 1.5; // phones have less memory for pictures
      cv.width = cv.height = 2048 * sharp;
      const g = cv.getContext("2d")!;
      g.scale(sharp, sharp);
      g.textAlign = "center";
      g.textBaseline = "middle";
      const cw = 2048 / G;
      const m = gloss({ map: new THREE.CanvasTexture(cv) });
      m.map!.colorSpace = THREE.SRGBColorSpace;
      m.map!.anisotropy = 8;
      /* Colours are mixed like in a real pit. Six rows, each a step higher and further back; long names get big balls. */
      const EL = 0.4,
        ROWS = [5, 6, 6, 6, 6, 5],
        rnd = rng(9),
        mixed = all.map((_, i) => (i * 13) % all.length),
        label = (n: string) => {
          const words = n
            .replace(" (Expo)", "")
            .split(" ")
            .filter((x) => x !== "/");
          return words.length > 2 ? [words[0], words[1], words.slice(2).join(" ")] : words;
        },
        radius = (n: string) => {
          const l = label(n),
            long = Math.max(...l.map((x) => x.length));
          return long > 8 ? 0.94 : long > 6 || l.length > 1 ? 0.84 : 0.72;
        };
      const toys: Toy[] = [];
      let first = 0;
      ROWS.forEach((count, row) => {
        const ids = mixed.slice(first, first + count),
          gap = row % 2 ? 0.1 : 0.04;
        first += count;
        let x = -ids.reduce((sum, id) => sum + radius(all[id].n) * 2 + gap, 0) / 2 + (row % 2 ? 0.25 : -0.25);
        for (const id of ids) {
          const { n, gi } = all[id],
            cx = id % G,
            cy = Math.floor(id / G),
            r = radius(n),
            lines = label(n);
          g.fillStyle = pal[gi];
          g.fillRect(cx * cw, cy * cw, cw + 1, cw + 1);
          g.font = `900 100px ${N}`;
          const wide = Math.max(...lines.map((l) => g.measureText(l).width)) / 100,
            fs = Math.min(74, 200 / wide, 178 / lines.length);
          g.fillStyle = ink[gi];
          g.font = `900 ${fs}px ${N}`;
          lines.forEach((l, k) => {
            for (const half of [0.25, 0.75]) {
              g.save();
              g.translate((cx + half) * cw, (cy + 0.5) * cw + (k - (lines.length - 1) / 2) * fs * 0.92);
              g.scale(0.53, 1);
              g.fillText(l, 0, 0);
              g.restore();
            }
          });
          const geo = new THREE.SphereGeometry(r, 28, 20),
            uv = geo.attributes.uv;
          for (let k = 0; k < uv.count; k++)
            uv.setXY(
              k,
              (cx + 0.012 + uv.getX(k) * 0.976) / G,
              1 - (cy + 0.012 + (1 - uv.getY(k)) * 0.976) / G,
            );
          const b = shade(new THREE.Mesh(geo, m));
          b.rotation.y = Math.PI;
          x += r + gap / 2;
          toys.push(
            toy(b, x, FLOOR + 0.55 + r * 0.3 + row * 0.8, 3.1 - row * 1.1 + rnd() * 0.12, r * 2, r, {
              pit: true,
              group: gi,
              name: n,
              lean: new THREE.Vector3(-EL * 1.05, -x * 0.035, (rnd() - 0.5) * 0.16),
            }),
          );
          x += r + gap / 2;
        }
      });
      /* plain balls that fill the pit underneath the ones with names */
      const FILL = 96,
        fill = new THREE.InstancedMesh(ball, gloss({ color: "#ffffff" }), FILL),
        o = new THREE.Object3D(),
        tint = new THREE.Color();
      fill.castShadow = fill.receiveShadow = true;
      fill.frustumCulled = false;
      for (let i = 0; i < FILL; i++) {
        const a = i * 2.39996,
          d = Math.sqrt((i + 0.5) / FILL) * 5.3,
          z = Math.sin(a) * d;
        o.position.set(Math.cos(a) * d, 0.12 + Math.max(0, 2.2 - z) * 0.56 * (0.55 + rnd() * 0.4), z - 0.45);
        o.scale.setScalar(0.52 + rnd() * 0.16);
        o.updateMatrix();
        fill.setMatrixAt(i, o.matrix);
        fill.setColorAt(i, tint.set(pal[i % 5]));
      }
      fill.position.y = FLOOR;
      const s = stop(toys, 11.3, 8.5, {
        pw: 11.3,
        ph: 8,
        cy: -0.35,
        el: EL,
        tick: (_t, _d, air) => {
          fill.scale.y = Math.min(1, Math.max(0.05, air));
        },
      });
      s.g.add(fill);
      return s;
    },
    /* Contact: envelope and hot-air balloon */ () => {
      const e = P(
        5.6,
        4,
        C.white,
        (g) => {
          rr(g, -255, -172, 510, 344, 40, C.white);
          g.strokeStyle = C.pink;
          g.lineWidth = 16;
          g.beginPath();
          g.moveTo(-226, 142);
          g.lineTo(-60, 10);
          g.moveTo(226, 142);
          g.lineTo(60, 10);
          g.stroke();
          g.fillStyle = "#ffc2df";
          g.beginPath();
          g.moveTo(-236, -156);
          g.lineTo(0, 46);
          g.lineTo(236, -156);
          g.fill();
          g.stroke();
          g.fillStyle = C.tang;
          g.beginPath();
          g.arc(0, 26, 60, 0, 7);
          g.fill();
          T(g, "U", 0, 31, 88, "#fff", N);
        },
        -1.15,
        -1.05,
        0.6,
        { fat: 0.6, seam: C.pink, valve: [2.1, 1.75, -0.2], name: "The envelope", r: 1.9 },
      );
      const cv = document.createElement("canvas");
      cv.width = 1024;
      cv.height = 64;
      const g = cv.getContext("2d")!;
      const pal = [C.pink, C.white, C.tang, C.lemon, C.aqua, C.white];
      for (let i = 0; i < 12; i++) {
        g.fillStyle = pal[i % 6];
        g.fillRect((i * 1024) / 12, 0, 87, 64);
      }
      const m = gloss({ map: new THREE.CanvasTexture(cv) });
      m.map!.colorSpace = THREE.SRGBColorSpace;
      const q = new THREE.Group(),
        b = shade(new THREE.Mesh(balloonGeo, m)),
        bk = shade(
          new THREE.Mesh(
            new THREE.CylinderGeometry(0.42, 0.34, 0.55, 20),
            new THREE.MeshStandardMaterial({ color: "#d98a3d", roughness: 0.7 }),
          ),
        ),
        rim = ring(0.42, 0.08, C.white);
      b.scale.setScalar(1.55);
      b.position.y = 0.6;
      bk.position.y = -2.35;
      rim.rotation.x = Math.PI / 2;
      rim.position.y = -2.07;
      q.add(b, bk, rim);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.7,
          r = shade(
            new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 6), rim.material as THREE.Material),
          );
        r.position.set(Math.cos(a) * 0.4, -1.6, Math.sin(a) * 0.4);
        q.add(r);
      }
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 0.7, 14),
        new THREE.MeshBasicMaterial({ color: "#ffb02e" }),
      );
      flame.position.y = -1.55;
      q.add(flame);
      const flyer = toy(q, 2.75, 1.35, -0.8, 5, 1.6, { name: "The hot-air balloon" });
      let burn = 0;
      const lift = () => {
        burn = 2.6;
      };
      return stop([e, flyer], 9, 7.6, {
        pw: 8.2,
        ph: 7,
        cy: 0.2,
        az: -0.16,
        poke: (x) => x === flyer && lift(),
        trick: lift,
        tick: (t, dt) => {
          burn = Math.max(0, burn - dt);
          flyer.home.y = 1.35 + (burn > 0 ? 1.5 : 0);
          flyer.home.x = 2.75 - (burn > 0 ? 1.1 : 0);
          flame.scale.setScalar(burn > 0 ? 1 + Math.sin(t * 40) * 0.15 : 0.001);
        },
      });
    },
  ];
}
