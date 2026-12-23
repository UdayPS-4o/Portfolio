import * as THREE from "three";
import { PERSON, SKILLS } from "../../_shared/content";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span, type createSound } from "../../_shared/kit";
import { warmUp } from "../../_shared/three";
import * as A from "./art";

const W = 3.3,
  D = 4.6,
  PI = Math.PI,
  LAST = 11,
  Z = new THREE.Vector3(0, 0, 1);
type Opts = {
  font: string;
  reduced: boolean;
  /** which side the text card of each spread is on: -1 left, 1 right */
  sides: number[];
  sound: ReturnType<typeof createSound>;
  onSector: (i: number) => void;
  onRibbon: () => void;
  /** closes the page list; true if it was open */
  closeMenu: () => boolean;
  onPulled: (i: number, on: boolean) => void;
  scrub: (step: number) => void;
  settle: (step: number) => void;
  cursor: (c: string) => void;
};
type Item = {
  k: number;
  v: number;
  amp: number;
  set: (aL: number, aR: number) => void;
  tick?: (dt: number, t: number, pull: number, phi: number) => void;
};
type Spread = {
  root: THREE.Group;
  items: Item[];
  pull: number;
  pv: number;
  to: number;
  art?: THREE.CanvasTexture;
};
const pause = () => new Promise<void>((r) => setTimeout(r, 0));

export async function createEngine(canvas: HTMLCanvasElement, o: Opts) {
  const small = Math.min(innerWidth, innerHeight) < 600,
    PX = small ? 1 : 1.55,
    f = o.font;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const ground = new THREE.Color("#a4d1c0");
  scene.background = ground;
  scene.fog = new THREE.Fog("#a4d1c0", 22, 50);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 120);
  const bin: { dispose(): void }[] = [],
    keep = <T extends { dispose(): void }>(x: T) => {
      bin.push(x);
      return x;
    };
  const sky = new THREE.HemisphereLight("#fffaf0", "#d3c0aa", 2.0);
  scene.add(sky);
  const lamp = new THREE.DirectionalLight("#ffe2b0", 2.05);
  lamp.position.set(-6, 10, 5.5);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(1024, 1024);
  lamp.shadow.radius = 5;
  lamp.shadow.bias = -0.0012;
  lamp.shadow.normalBias = 0.025;
  Object.assign(lamp.shadow.camera, { left: -6.5, right: 6.5, top: 6.5, bottom: -5, near: 1, far: 26 });
  scene.add(lamp);
  /** the light of the two evening spreads: the marquee and the stadium */
  const glow = new THREE.PointLight("#ffb970", 0, 14, 1.1);
  scene.add(glow);

  /* ---- card stock ---- */
  const hit: THREE.Object3D[] = [];
  /** smooth cut edges: the outline fades over exactly one pixel instead of ending in steps */
  const cleanCut = (sh: { fragmentShader: string }) => {
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <alphatest_fragment>",
        `diffuseColor.a = clamp((diffuseColor.a - 0.5) / max(fwidth(diffuseColor.a), 0.0001) + 0.5, 0.0, 1.0);
         if (diffuseColor.a <= 0.0) discard;`,
      )
      .replace("#include <opaque_fragment>", "gl_FragColor = vec4(outgoingLight, diffuseColor.a);");
  };
  const mat = (map: THREE.Texture | null, color = "#ffffff") =>
    keep(
      Object.assign(
        new THREE.MeshLambertMaterial({
          map,
          color,
          side: THREE.DoubleSide,
          alphaTest: map ? 0.5 : 0,
          alphaToCoverage: !!map,
        }),
        map ? { onBeforeCompile: cleanCut } : {},
      ),
    );
  const plain = (c: string) => keep(new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
  const tex = (w: number, h: number, d: (g: A.G) => void) => keep(A.sheet(w, h, PX, d));
  /** a flat piece with its base on y = 0; part -1 / 1 is the left / right half of the picture */
  const card = (map: THREE.Texture, w: number, h: number, part = 0) => {
    const g = keep(new THREE.PlaneGeometry(part ? w / 2 : w, h));
    g.translate(part ? (part * w) / 4 : 0, h / 2, 0);
    if (part) {
      const u = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < 4; i++) u.setX(i, u.getX(i) / 2 + (part > 0 ? 0.5 : 0));
    }
    const grp = new THREE.Group(),
      a = new THREE.Mesh(g, mat(map));
    a.castShadow = a.receiveShadow = true;
    grp.add(a);
    for (let i = 1; i < 3; i++) {
      const b = new THREE.Mesh(g, mat(map, "#e6dccb"));
      b.position.z = -0.014 * i;
      grp.add(b);
    }
    return grp;
  };
  /** soft round lights, added on top of what is behind them */
  const dot = keep(
    new THREE.CanvasTexture(
      (() => {
        const q = document.createElement("canvas");
        q.width = q.height = 64;
        const g = q.getContext("2d")!,
          r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        r.addColorStop(0, "#fff");
        r.addColorStop(0.17, "#fff");
        r.addColorStop(0.24, "rgba(255,255,255,.42)");
        r.addColorStop(1, "rgba(255,255,255,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, 64, 64);
        return q;
      })(),
    ),
  );
  const glowDots = (size: number) =>
    new THREE.PointsMaterial({
      map: dot,
      size,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
  const spreads: Spread[] = [],
    scenery = new THREE.Group();
  scene.add(scenery);
  const L = new THREE.Vector3(),
    R = new THREE.Vector3(),
    U = new THREE.Vector3(),
    X = new THREE.Vector3(),
    Y = new THREE.Vector3(),
    N = new THREE.Vector3(),
    a = new THREE.Vector3(),
    c = new THREE.Vector3(),
    n = new THREE.Vector3(),
    P = new THREE.Vector3();
  const mount = (s: Spread, item: Item, ...objs: THREE.Object3D[]) => {
    for (const x of objs) {
      x.matrixAutoUpdate = false;
      s.root.add(x);
      x.traverse((m) => {
        m.userData.item = item;
        m.userData.spread = s;
        if ((m as THREE.Mesh).isMesh) hit.push(m);
      });
    }
    s.items.push(item);
    return item;
  };
  /** A true V-fold: two stiff halves glued to both pages at an angle, so the page turn alone lifts them. */
  const vfold = (s: Spread, map: THREE.Texture, w: number, h: number, z: number, deg: number) => {
    const l = card(map, w, h, -1),
      r = card(map, w, h, 1),
      b = (deg * PI) / 180,
      cb = Math.cos(b),
      sb = Math.sin(b);
    const item: Item = {
      k: 0,
      v: 0,
      amp: 0.16,
      set(aL, aR) {
        L.set(Math.cos(aL), Math.sin(aL), 0);
        R.set(Math.cos(aR), Math.sin(aR), 0);
        const mid = (aL + aR) / 2;
        U.set(Math.cos(mid), Math.sin(mid), 0);
        const q = Math.atan2(sb * Math.cos((aL - aR) / 2), cb) + (cb > 0 ? PI / 2 : -PI / 2) + item.k * 0.7;
        c.copy(U).multiplyScalar(Math.sin(q)).addScaledVector(Z, Math.cos(q));
        a.copy(R).multiplyScalar(sb).addScaledVector(Z, cb);
        n.crossVectors(a, c);
        r.matrix.makeBasis(a, c, n).setPosition(0, 0.012, z);
        a.copy(L).multiplyScalar(-sb).addScaledVector(Z, -cb);
        n.crossVectors(a, c);
        l.matrix.makeBasis(a, c, n).setPosition(0, 0.012, z);
      },
    };
    mount(s, item, l, r);
    return Object.assign(item, { l, r });
  };
  /** A flap on a strut: hinged on one page, stands up as the book opens. */
  const flap = (s: Spread, obj: THREE.Object3D, x: number, z: number, top = 86, late = 0) => {
    const hold = new THREE.Group();
    hold.add(obj);
    const item: Item = {
      k: 0,
      v: 0,
      amp: 0.3,
      set(aL, aR) {
        const an = x > 0 ? aR : aL,
          si = x > 0 ? 1 : -1;
        X.set(Math.cos(an) * si, Math.sin(an) * si, 0);
        N.set(-X.y, X.x, 0);
        const lift = ((top * PI) / 180) * smooth(span(aL - aR, 0.5 + late, PI)) + item.k;
        Y.copy(N).multiplyScalar(Math.sin(lift)).addScaledVector(Z, -Math.cos(lift));
        n.crossVectors(X, Y);
        P.copy(X).multiplyScalar(x).addScaledVector(N, 0.015);
        P.z = z;
        hold.matrix.makeBasis(X, Y, n).setPosition(P);
      },
    };
    return mount(s, item, hold);
  };
  /** Boxes collapse flat: the lid follows the opening. */
  const solid = (s: Spread, w: number, h: number, d: number, col: string, x: number, z: number) => {
    const g = keep(new THREE.BoxGeometry(w, h, d));
    g.translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, plain(col)),
      e = new THREE.LineSegments(
        keep(new THREE.EdgesGeometry(g)),
        keep(new THREE.LineBasicMaterial({ color: "#fffdf6" })),
      );
    m.castShadow = m.receiveShadow = true;
    m.add(e);
    const hold = new THREE.Group();
    hold.add(m);
    let up = 1;
    const item: Item = {
      k: 0,
      v: 0,
      amp: 0.3,
      set(aL, aR) {
        const an = x > 0 ? aR : aL,
          si = x > 0 ? 1 : -1;
        X.set(Math.cos(an) * si, Math.sin(an) * si, 0);
        N.set(-X.y, X.x, 0);
        up = Math.max(0.01, smooth(span(aL - aR, 0.4, PI)) * (1 + item.k));
        P.copy(X).multiplyScalar(x);
        P.z = z;
        N.multiplyScalar(up);
        hold.matrix.makeBasis(X, N, Z).setPosition(P.addScaledVector(N, 0.01));
      },
    };
    mount(s, item, hold);
    return Object.assign(item, { mesh: m });
  };
  const make = (): Spread => {
    const root = new THREE.Group(),
      s = { root, items: [], pull: 0, pv: 0, to: 0 };
    scenery.add(root);
    spreads.push(s);
    if (spreads.length > 1) strew(s, spreads.length - 1);
    return s;
  };
  /** Bits of card that belong to the story slide out from under the book as it opens. */
  const strew = (s: Spread, i: number) => {
    const spots = [-4.6, 2.3, 4.5, 2.75, -2.4, 3.35, 1.1, 3.75, -4.9, -1.2, 4.9, -0.6, -3.7, -3.4, 3.6, -3.3],
      num = spots.length / 2,
      g = keep(new THREE.PlaneGeometry(1, 1)),
      im = new THREE.InstancedMesh(g.rotateX(-PI / 2), mat(tex(1, 0.9, (q) => A.scrap(q, i))), num),
      o3 = new THREE.Object3D(),
      r = rng(i * 13),
      turns = Array.from({ length: num }, () => (r() - 0.5) * 1.7);
    im.receiveShadow = true;
    im.frustumCulled = false;
    s.root.add(im);
    s.items.push({
      k: 0,
      v: 0,
      amp: 0,
      set() {},
      tick(_d, _t, _p, phi) {
        const u = smooth(span(phi, 0.9, PI));
        for (let k = 0; k < num; k++) {
          o3.position.set(
            spots[k * 2] * lerp(0.6, 1, u),
            -0.36 + k * 0.004,
            spots[k * 2 + 1] * lerp(0.55, 1, u),
          );
          o3.rotation.y = turns[k] + (1 - u) * 2;
          o3.scale.setScalar(Math.max(0.001, u * 1.15));
          o3.updateMatrix();
          im.setMatrixAt(k, o3.matrix);
        }
        im.instanceMatrix.needsUpdate = true;
      },
    });
  };

  /* ---- 0 cover letters ---- */
  let s = make();
  const cc = [A.C.coral, A.C.must, A.C.sea, A.C.cream];
  [...PERSON.first.toUpperCase()].forEach((ch, i) => {
    const t = tex(0.86, 1.4, (g) => {
      g.font = `900 158px ${f}`;
      g.textAlign = "center";
      g.lineWidth = 13;
      g.strokeStyle = A.C.white;
      g.strokeText(ch, 0, -16, 78);
      g.fillStyle = cc[i];
      g.fillText(ch, 0, -16, 78);
    });
    const p = card(t, 0.86, 1.4);
    flap(s, p, 0.55 + i * 0.735, 0.22 + (i % 2) * 0.12, 52).amp = 0.5;
  });
  await pause();
  /* ---- 1 a paper town ---- */
  s = make();
  {
    const su = card(tex(2, 2, A.sun), 2, 2);
    flap(s, su, 1.75, -2.05).tick = (_d, t, p) => {
      su.position.y = lerp(-0.3, 1.75, p);
      su.children.forEach((m) => (m.rotation.z = 0));
      su.position.x = Math.sin(t * 0.3) * 0.05;
    };
    vfold(s, tex(6, 3.05, A.palace), 6, 3.05, -1.25, 99);
    vfold(s, tex(5.9, 1.75, A.houses), 5.9, 1.75, 0.05, 80);
    vfold(
      s,
      tex(6, 0.75, (g) => A.bushes(g, 290, 62, 5, [A.C.deep, A.C.leaf, A.C.must], 60)),
      6,
      0.75,
      1.15,
      79,
    );
    const au = card(tex(1.3, 1.05, A.auto), 1.3, 1.05);
    flap(s, au, 1.4, 1.75).tick = (_d, t, p) => {
      au.position.x = lerp(0.9, -0.55, p);
      au.position.y = Math.abs(Math.sin(t * 6)) * 0.02;
    };
  }
  await pause();
  /* ---- 2 paper ship ---- */
  s = make();
  {
    for (const x of [-1, 1]) {
      const k = card(
          tex(2.3, 3.1, (g) => A.crane(g, -x)),
          2.3,
          3.1,
        ),
        cr = card(
          tex(0.8, 1.75, (g) => A.crate(g, x > 0 ? A.C.coral : A.C.sea)),
          0.8,
          1.75,
        );
      cr.position.set(-x * 0.78, 0.95, 0.05);
      k.add(cr);
      flap(s, k, x * 2.35, -1.35).tick = (_d, t, p) => {
        cr.position.y = lerp(0.95, 0.3, x > 0 ? p : 1 - p) + Math.sin(t * 1.3 + x) * 0.02;
        cr.rotation.z = Math.sin(t * 1.1 + x) * 0.05;
      };
    }
    vfold(
      s,
      tex(6, 1.1, (g) => A.waves(g, A.C.deep, 292, 52, 7)),
      6,
      1.1,
      -0.85,
      97,
    );
    const sh = card(tex(4.5, 2.5, A.ship), 4.5, 2.5),
      hs = flap(s, sh, 0.02, -0.15);
    hs.tick = (_d, t, p) => {
      sh.position.set(lerp(-0.45, 0.5, p), 0.22 + Math.sin(t * 1.2) * 0.05, 0);
      sh.rotation.z = Math.sin(t * 0.9) * 0.025;
    };
    vfold(
      s,
      tex(6, 0.95, (g) => A.waves(g, A.C.sea, 292, 40, 6, 6)),
      6,
      0.95,
      0.5,
      81,
    );
    vfold(
      s,
      tex(5.6, 0.7, (g) => A.waves(g, A.C.cream, 272, 22, 6)),
      5.6,
      0.7,
      1.15,
      80,
    );
    solid(s, 0.5, 0.42, 0.5, A.C.must, 2.5, 1.75);
    solid(s, 0.4, 0.62, 0.4, A.C.coral, -2.55, 1.7);
    solid(s, 0.42, 0.3, 0.42, A.C.deep, -2, 1.9);
  }
  await pause();
  /* ---- 3 bars and a bubble ---- */
  s = make();
  {
    vfold(s, tex(4.5, 3.05, A.bubble), 4.5, 3.05, -1.15, 100);
    const hs = [0.7, 1.15, 0.9, 1.5, 1.95],
      h2 = [1.35, 0.8, 1.7, 1.1, 1.5];
    [-2.55, -1.55, 0.62, 1.55, 2.5].forEach((x, i) => {
      const b = solid(
        s,
        0.62,
        1,
        0.5,
        [A.C.coral, A.C.must, A.C.deep, A.C.coral, A.C.must][i],
        x,
        0.35 + (i % 2) * 0.25,
      );
      b.tick = (_d, _t, p) => {
        b.mesh.scale.y = lerp(hs[i], h2[i], p) * 0.8;
      };
    });
    vfold(
      s,
      tex(5, 0.5, (g) => A.bushes(g, 240, 36, 9, [A.C.blush, A.C.coral])),
      5,
      0.5,
      1.5,
      80,
    );
  }
  await pause();
  /* ---- 4 marquee ---- */
  s = make();
  {
    vfold(s, tex(4.9, 3.05, A.tent), 4.9, 3.05, -0.75, 81);
    [
      ["Delhi", A.C.must, -2.55, 0.05],
      ["Mumbai", A.C.sea, -1.75, 1],
      ["New York", A.C.coral, 1.75, 1],
      ["Dubai", A.C.deep, 2.55, 0.05],
    ].forEach(([nm, col, x, z], i) => {
      const k = card(
        tex(1.65, 2.35, (g) => A.flag(g, f, nm as string, col as string)),
        1.65,
        2.35,
      );
      flap(s, k, x as number, z as number, 86, 0.3 * (i % 2)).tick = (_d, t, p) => {
        k.position.y = p * 0.42;
        k.scale.setScalar((z as number) < 0.5 ? 1.32 : 0.86);
        k.rotation.z = Math.sin(t * 1.4 + i * 1.7) * 0.035 + Math.sin(p * PI) * 0.2;
      };
    });
    vfold(s, tex(6, 0.8, A.crowd), 6, 0.8, 1.55, 80);
    /* strings of bulbs: from the big flag poles to the tent top, and down to the small poles */
    const ropes = [
        [-3.42, 2.72, 0.05, 0, 2.9, -0.7],
        [1.68, 2.72, 0.05, 0, 2.9, -0.7],
        [-3.42, 2.72, 0.05, -2.32, 1.82, 1],
        [1.68, 2.72, 0.05, 1.16, 1.82, 1],
      ],
      each = 9,
      pos = new THREE.BufferAttribute(new Float32Array(ropes.length * each * 3), 3),
      col = new THREE.BufferAttribute(new Float32Array(ropes.length * each * 3), 3),
      g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", pos);
    g.setAttribute("color", col);
    const bulbs = new THREE.Points(g, keep(glowDots(0.85)));
    bulbs.frustumCulled = false;
    const it: Item = {
      k: 0,
      v: 0,
      amp: 0,
      set(aL, aR) {
        const up = smooth(span(aL - aR, 0.7, PI)),
          lift = s0.pull * 0.4;
        ropes.forEach((q, i) => {
          for (let k = 0; k < each; k++) {
            const u = k / (each - 1),
              x = lerp(q[0], q[3], u),
              y = (lerp(q[1], q[4], u) + lift * (i < 2 ? 1 - u : 1) - Math.sin(u * PI) * 0.34) * up,
              an = x > 0 ? aR : aL,
              si = x > 0 ? 1 : -1;
            pos.setXYZ(
              i * each + k,
              Math.cos(an) * x * si - Math.sin(an) * y * si,
              Math.sin(an) * x * si + Math.cos(an) * y * si,
              lerp(q[2], q[5], u),
            );
          }
        });
        pos.needsUpdate = true;
      },
      tick(_d, t, _p, phi) {
        const on = smooth(span(phi, 1.8, PI));
        for (let i = 0; i < col.count; i++) {
          const b = on * (0.75 + 0.25 * Math.sin(t * 2.2 + i * 2.4));
          col.setXYZ(i, b, b * 0.66, b * 0.14);
        }
        col.needsUpdate = true;
      },
    };
    const s0 = s;
    s.root.add(bulbs);
    s.items.push(it);
  }
  await pause();
  /* ---- 5 terminal, paper chain, phone ---- */
  s = make();
  {
    vfold(s, tex(5.6, 2.95, A.parcels), 5.6, 2.95, -1.4, 99);
    const te = card(tex(2.4, 2.2, A.terminal), 2.4, 2.2),
      ph = card(tex(1.5, 2.5, A.phone), 1.5, 2.5),
      big = 1.16;
    te.scale.setScalar(big);
    ph.scale.setScalar(big);
    flap(s, te, -1.85, 0.4);
    flap(s, ph, 2.1, 0.4);
    const ring = keep(new THREE.TorusGeometry(0.2, 0.062, 6, 18));
    ring.scale(1, 0.8, 1);
    const N0 = 12,
      ch = new THREE.InstancedMesh(ring, plain("#ffffff"), N0),
      m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      p1 = new THREE.Vector3(),
      p2 = new THREE.Vector3(),
      sc = new THREE.Vector3();
    for (let i = 0; i < N0; i++)
      ch.setColorAt(i, new THREE.Color([A.C.coral, A.C.must, A.C.deep, A.C.cream][i % 4]));
    ch.castShadow = true;
    ch.frustumCulled = false;
    const it: Item = {
      k: 0,
      v: 0,
      amp: 0.8,
      set() {},
      tick(_d, t, p, phi) {
        const h1 = te.parent!,
          h2 = ph.parent!;
        p1.set(1.02 * big, 1.1 * big, 0.06).applyMatrix4(h1.matrix);
        p2.set(-0.68 * big, 1.4 * big, 0.06).applyMatrix4(h2.matrix);
        const sag = 0.75 * smooth(phi / PI);
        for (let i = 0; i < N0; i++) {
          const u = i / (N0 - 1),
            wave = Math.exp(-Math.pow((u - p * 1.4 + 0.2) * 7, 2));
          P.lerpVectors(p1, p2, u);
          P.y -= (1 - Math.pow(u * 2 - 1, 2)) * (sag + it.k * Math.sin(t * 14)) - wave * 0.3;
          e.set(i % 2 ? 1.35 : 0.2, 0, (u - 0.5) * 1.5 + Math.sin(t + i) * 0.06);
          m.compose(P, q.setFromEuler(e), sc.setScalar(1 + wave * 0.5));
          ch.setMatrixAt(i, m);
        }
        ch.instanceMatrix.needsUpdate = true;
      },
    };
    mount(s, it, ch);
    vfold(
      s,
      tex(6, 0.6, (g) => A.bushes(g, 290, 46, 12, [A.C.deep, A.C.leaf], 60)),
      6,
      0.6,
      1.6,
      80,
    );
  }
  await pause();
  /* ---- 6 clinic door and key ---- */
  s = make();
  {
    const v = vfold(s, tex(5, 2.6, A.clinic), 5, 2.6, -0.95, 81),
      pv = new THREE.Group(),
      d = card(tex(0.9, 1.4, A.door), 0.9, 1.4);
    d.position.set(0.45, 0, 0);
    pv.position.set(0.17, 0.01, 0.04);
    pv.add(d);
    v.r.add(pv);
    pv.traverse((x) => {
      x.userData.item = v;
      x.userData.spread = s;
      if ((x as THREE.Mesh).isMesh) hit.push(x);
    });
    v.tick = (_d, _t, p) => {
      pv.rotation.y = -p * 1.9;
    };
    const k = card(tex(1.1, 2.1, A.key), 1.1, 2.1);
    flap(s, k, -1.55, 0.95).tick = (_d, t, p) => {
      k.rotation.y = p * PI * 2 + Math.sin(t) * 0.12;
      k.position.set(p * 0.5, 0.12 + Math.sin(t * 1.5) * 0.05, 0);
    };
    vfold(
      s,
      tex(6, 0.7, (g) => A.bushes(g, 290, 52, 17, [A.C.leaf, A.C.coral, A.C.must], 100)),
      6,
      0.7,
      1.5,
      79,
    );
  }
  await pause();
  /* ---- 7 cart and stopwatch ---- */
  s = make();
  {
    vfold(s, tex(5.6, 2.7, A.shop), 5.6, 2.7, -1.2, 99);
    const k = card(tex(2.9, 2.35, A.cart), 2.9, 2.35),
      wa = card(
        tex(2.2, 2.5, (g) => A.watch(g, f)),
        2.2,
        2.5,
      ),
      hand = card(
        tex(0.2, 0.75, (g) => A.cut(g, A.C.ink, () => A.poly(g, -5, 0, 0, -68, 5, 0), 4)),
        0.2,
        0.75,
      );
    hand.position.set(0, 1.08, 0.05);
    wa.add(hand);
    flap(s, k, 1.55, 0.75).tick = (_d, t, p) => {
      k.position.x = lerp(0, -0.55, p);
      k.position.y = Math.abs(Math.sin(p * 12)) * 0.08;
      k.rotation.z = -Math.sin(p * PI) * 0.12 + Math.sin(t) * 0.01;
    };
    flap(s, wa, -1.75, 0.55).tick = (_d, t, p) => {
      hand.rotation.z = -t * 1.2 - p * PI * 4;
      wa.rotation.z = Math.sin(p * 40) * 0.05 * (1 - p) * p * 4;
    };
  }
  await pause();
  /* ---- 8 fifty strips ---- */
  s = make();
  {
    vfold(s, tex(5.5, 2.05, A.stand50), 5.5, 2.05, -1.62, 99);
    /* floodlights: a beam from each mast to the pitch */
    const beamT = keep(
        A.sheet(0.32, 1.28, 1, (g) => {
          const r = g.createLinearGradient(0, -128, 0, 0);
          r.addColorStop(0, "#fff");
          r.addColorStop(0.25, "#777");
          r.addColorStop(1, "#000");
          g.fillStyle = r;
          g.fillRect(-16, -128, 32, 128);
        }),
      ),
      beamM = keep(
        new THREE.MeshBasicMaterial({
          map: beamT,
          color: "#ffe9b0",
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          fog: false,
        }),
      ),
      headG = keep(new THREE.BufferGeometry()),
      headM = keep(glowDots(1.05));
    headM.vertexColors = false;
    headM.color.set("#ffd67a");
    headM.opacity = 0;
    headG.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(
        [0, 1, 2, 3, 4, 5].flatMap((i) => [((i % 3) - 1) * 0.27, 2.66 - Math.floor(i / 3) * 0.27, 0.06]),
        3,
      ),
    );
    for (const x of [-1, 1]) {
      const l = card(tex(1, 2.95, A.lamps), 1, 2.95),
        way = new THREE.Vector3(-x * 2.5, -2.55, 1.75),
        len = way.length(),
        cone = keep(new THREE.CylinderGeometry(0.3, 1.25, len, 28, 1, true));
      cone.translate(0, -len / 2, 0);
      const beam = new THREE.Mesh(cone, beamM);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), way.normalize());
      beam.position.set(0, 2.55, 0.05);
      l.add(beam, new THREE.Points(headG, headM));
      flap(s, l, x * 2.95, -1.5).tick = (_d, _t, _p, phi) => {
        const on = smooth(span(phi, 2, PI));
        beamM.opacity = on * 0.3;
        headM.opacity = on * 0.8;
      };
    }
    const g = keep(new THREE.BoxGeometry(0.38, 1, 0.035));
    g.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(g, mat(tex(0.4, 1, A.strip)), 50),
      m = new THREE.Matrix4(),
      f0 = new THREE.Matrix4(),
      b0 = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(0, 0, 0, "YXZ"),
      sc = new THREE.Vector3(1, 1, 1),
      pal = [A.C.coral, A.C.must, A.C.cream, A.C.deep, A.C.blush];
    for (let i = 0; i < 50; i++) im.setColorAt(i, new THREE.Color(pal[i % 5]));
    im.castShadow = im.receiveShadow = true;
    im.frustumCulled = false;
    let AL = PI,
      AR = 0;
    const it: Item = {
      k: 0,
      v: 0,
      amp: 0.6,
      set(aL, aR) {
        AL = aL;
        AR = aR;
      },
      tick(_d, t, p, phi) {
        const up = smooth(span(phi, 0.4, PI));
        for (let i = 0; i < 50; i++) {
          const row = i % 2,
            an = ((i + 0.5) / 50) * 2 * PI,
            cx = Math.cos(an) * (2.05 + row * 0.42),
            cz = 0.1 + Math.sin(an) * (1.32 + row * 0.38),
            pg = cx > 0 ? AR : AL,
            si = cx > 0 ? 1 : -1;
          X.set(Math.cos(pg) * si, Math.sin(pg) * si, 0);
          N.set(-X.y, X.x, 0);
          f0.makeBasis(X, N, Z);
          const wv =
            Math.max(0, Math.sin(an * 2 - t * 1.6)) * 0.12 +
            Math.exp(-Math.pow((an / (2 * PI) - p * 1.3 + 0.15) * 7, 2)) * 0.75;
          const h = (cz > 0.6 ? 0.42 : 0.95) + row * 0.35;
          e.set((1 - up) * 1.5 + 0.2 + it.k * 0.5, PI / 2 - an + PI, 0);
          P.set(cx, 0.02, cz);
          b0.compose(P, q.setFromEuler(e), sc.set(1, h + wv, 1));
          im.setMatrixAt(i, m.multiplyMatrices(f0, b0));
        }
        im.instanceMatrix.needsUpdate = true;
      },
    };
    mount(s, it, im);
    const tk = card(
      tex(2, 1.25, (g2) => A.ticket(g2, f)),
      2,
      1.25,
    );
    flap(s, tk, 0.02, 0.35).tick = (_d, t) => {
      tk.rotation.z = Math.sin(t * 0.9) * 0.03;
    };
  }
  await pause();
  /* ---- 9 mirrored see-saws ---- */
  s = make();
  {
    vfold(s, tex(5.4, 2.85, A.blocks), 5.4, 2.85, -1.35, 99);
    const lagged = [0, 0],
      beamG = keep(new THREE.BoxGeometry(3, 0.13, 0.42)),
      beamE = keep(new THREE.EdgesGeometry(beamG)),
      white = keep(new THREE.LineBasicMaterial({ color: "#fffdf6" })),
      coinG = keep(new THREE.CylinderGeometry(0.46, 0.46, 0.15, 36));
    coinG.rotateX(PI / 2).rotateZ(PI / 2);
    const coin = (col: string) => {
      const rim = plain(A.C.cream),
        face = keep(new THREE.MeshLambertMaterial({ map: tex(1.2, 1.2, (g) => A.coin(g, col)) })),
        m = new THREE.Mesh(coinG, [rim, face, face]);
      m.castShadow = m.receiveShadow = true;
      return m;
    };
    [-1.62, 1.62].forEach((x, i) => {
      const st = card(tex(1.3, 1.5, A.stand), 1.3, 1.5),
        pl = new THREE.Group(),
        beam = new THREE.Mesh(beamG, plain(A.C.cream)),
        one = coin(i ? A.C.deep : A.C.coral),
        two = coin(i ? A.C.coral : A.C.deep);
      beam.castShadow = beam.receiveShadow = true;
      beam.add(new THREE.LineSegments(beamE, white));
      one.position.set(-1.02, 0.52, 0);
      two.position.set(1.02, 0.52, 0);
      pl.add(beam, one, two);
      pl.position.set(0, 1.36, 0.02);
      st.add(pl);
      flap(s, st, x, 0.6).tick = (dt, t, p) => {
        const aim = Math.sin(t * 0.9) * 0.05 + lerp(0.2, -0.2, p);
        if (!i) lagged[0] = aim;
        else lagged[1] = damp(lagged[1], lagged[0], 2.6, dt);
        pl.rotation.z = i ? -lagged[1] : aim;
        // the coins roll a little toward the low end
        one.rotation.z = two.rotation.z = pl.rotation.z * 2;
        one.position.x = -1.02 - pl.rotation.z * 0.25;
        two.position.x = 1.02 - pl.rotation.z * 0.25;
      };
    });
    vfold(
      s,
      tex(6, 0.55, (g) => A.bushes(g, 290, 40, 27, [A.C.must, A.C.coral], 40)),
      6,
      0.55,
      1.6,
      80,
    );
  }
  await pause();
  /* ---- 10 volvelle ---- */
  s = make();
  const vol = { a: 0, v: 0, at: 0, drag: false, set: -1 };
  let volMesh: THREE.Object3D;
  let volHold: Item;
  {
    const drawSign = (i: number) => (g: A.G) => {
      A.cut(g, A.C.ink, () => A.box(g, -8, -60, 16, 60, 1), 4);
      A.cut(g, [A.C.coral, A.C.must, A.C.sea, A.C.blush, A.C.deep][i], () =>
        A.poly(g, -112, -176, 74, -176, 118, -112, 74, -48, -112, -48),
      );
      SKILLS[i].title
        .split(" & ")
        .forEach((w, k, all) =>
          A.text(
            g,
            f,
            k ? "& " + w : w,
            -10,
            -112 + (all.length > 1 ? (k - 0.5) * 42 : 4),
            all.length > 1 ? 40 : 50,
            i === 4 ? A.C.cream : A.C.ink,
            165,
          ),
        );
    };
    const sg = tex(2.6, 1.95, drawSign(0)),
      sign = card(sg, 2.6, 1.95);
    vol.set = 0;
    s.art = sg;
    const si = flap(s, sign, -1.75, 0.35);
    vfold(
      s,
      tex(5.8, 1.5, (g) => A.bushes(g, 280, 115, 33, [A.C.deep, A.C.leaf, A.C.sea], 0)),
      5.8,
      1.5,
      -1.6,
      98,
    );
    const wt = tex(3.1, 3.1, (g) =>
        A.wheel(
          g,
          f,
          SKILLS.map((x) => x.title),
        ),
      ),
      wh = card(wt, 3.1, 3.1),
      turn = new THREE.Group();
    wh.position.y = -1.55;
    turn.add(wh);
    turn.position.y = 1.6;
    volMesh = turn;
    const post = card(
      tex(0.7, 0.5, (g) => A.cut(g, A.C.coral, () => A.poly(g, -24, -44, 24, -44, 0, -8))),
      0.7,
      0.5,
    );
    post.position.set(0, 2.98, 0.06);
    const both = new THREE.Group();
    both.add(turn, post);
    volHold = flap(s, both, 1.62, 0.95, 64);
    volHold.tick = (dt) => {
      if (!vol.drag) {
        if (Math.abs(vol.v) > 0.6) {
          vol.a += vol.v * dt;
          vol.v *= Math.exp(-1.7 * dt);
          vol.at = Math.round(vol.a / ((2 * PI) / 5));
        } else {
          vol.v = 0;
          vol.a = damp(vol.a, vol.at * ((2 * PI) / 5), 7, dt);
        }
      }
      turn.rotation.z = vol.a;
      const i = ((Math.round(vol.a / ((2 * PI) / 5)) % 5) + 5) % 5;
      if (i !== vol.set) {
        vol.set = i;
        sg.paint(drawSign(i));
        si.v += 3;
        o.onSector(i);
        o.sound.tone(380 + i * 70, { dur: 0.05, type: "triangle" });
      }
    };
  }
  await pause();
  /* ---- 11 envelope ---- */
  s = make();
  {
    vfold(s, tex(6, 2.9, A.clouds), 6, 2.9, -1.35, 99);
    const e = new THREE.Group(),
      bk = card(tex(2.9, 1.95, A.envBack), 2.9, 1.95),
      fr = card(tex(2.9, 1.95, A.envFront), 2.9, 1.95),
      lt = card(
        tex(2.6, 1.85, (g) => A.letter(g, f)),
        2.6,
        1.85,
      ),
      fl = card(tex(2.9, 1.3, A.envFlap), 2.9, 1.3),
      fp = new THREE.Group();
    fp.position.set(0, 1.79, 0.16);
    fp.add(fl);
    fr.position.z = 0.13;
    lt.position.z = 0.065;
    e.add(bk, lt, fr, fp);
    flap(s, e, 1.45, 0.75, 80).tick = (_d, t, p) => {
      const op = smooth(p * 2),
        up = smooth(p * 2 - 1);
      fp.rotation.x = lerp(PI, -0.08, op);
      fp.position.z = lerp(0.16, -0.03, op);
      lt.position.y = 0.05 + up * 1.2;
      e.rotation.z = Math.sin(t * 0.8) * 0.012;
    };
    flap(s, card(tex(2.2, 2.25, A.postbox), 2.2, 2.25), -1.8, 0.7);
    vfold(
      s,
      tex(6, 0.6, (g) => A.bushes(g, 290, 46, 41, [A.C.leaf, A.C.must], 30)),
      6,
      0.6,
      1.65,
      80,
    );
  }
  await pause();

  /* ---- the book itself ---- */
  const grounds: THREE.CanvasTexture[] = [];
  for (let i = 1; i <= LAST; i++) {
    grounds.push(tex(W * 2, D, (g) => A.ground(g, i, W, D)));
    if (i % 3 === 0) await pause();
  }
  const coverT = tex(W, D, (g) =>
    A.cover(g, W, D, f, PERSON.shortName.replace(PERSON.first + " ", ""), "Full-stack engineer"),
  );
  const SEG = 14,
    pageG = (half: number) => {
      const g = keep(new THREE.PlaneGeometry(W, D, SEG, 1));
      const u = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < u.count; i++) u.setX(i, half < 0 ? u.getX(i) / 2 : u.getX(i) / 2 + 0.5);
      return g;
    };
  const flatPage = (half: number) => {
    const g = pageG(half);
    g.rotateX(-PI / 2);
    g.translate((half * W) / 2, 0, 0);
    const m = new THREE.Mesh(g, keep(new THREE.MeshLambertMaterial({ map: grounds[0] })));
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const pL = flatPage(-1),
    pR = flatPage(1);
  const frontG = pageG(1),
    backG = pageG(-1),
    coverG = keep(new THREE.PlaneGeometry(W, D, SEG, 1));
  const leafF = new THREE.Mesh(
      frontG,
      keep(new THREE.MeshLambertMaterial({ map: coverT, side: THREE.DoubleSide })),
    ),
    leafB = new THREE.Mesh(
      backG,
      keep(new THREE.MeshLambertMaterial({ map: grounds[0], side: THREE.DoubleSide })),
    );
  leafF.castShadow = leafF.receiveShadow = leafB.receiveShadow = true;
  leafF.frustumCulled = leafB.frustumCulled = false;
  scene.add(leafF, leafB);
  const bend = (al: number, curl: number) => {
    let x = 0,
      y = 0;
    const F = frontG.attributes.position as THREE.BufferAttribute,
      B = backG.attributes.position as THREE.BufferAttribute,
      CV = coverG.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i <= SEG; i++) {
      const an = al + curl * Math.max(0, i / SEG - 0.55),
        nx = -Math.sin(an) * 0.006,
        ny = Math.cos(an) * 0.006;
      for (const r of [0, SEG + 1]) {
        const z = r ? D / 2 : -D / 2;
        F.setXYZ(i + r, x + nx, y + ny, z);
        CV.setXYZ(i + r, x + nx, y + ny, z);
        B.setXYZ(SEG - i + r, x - nx, y - ny, z);
      }
      x += (Math.cos(an) * W) / SEG;
      y += (Math.sin(an) * W) / SEG;
    }
    for (const g of [frontG, backG, coverG]) {
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
    }
  };
  const edgeT = keep(
    new THREE.CanvasTexture(
      (() => {
        const q = document.createElement("canvas");
        q.width = 8;
        q.height = 64;
        const g = q.getContext("2d")!;
        for (let i = 0; i < 64; i++) {
          g.fillStyle = i % 5 === 0 ? "#cdbfa3" : i % 2 ? "#fff6e3" : "#efe4cc";
          g.fillRect(0, i, 8, 1);
        }
        return q;
      })(),
    ),
  );
  edgeT.colorSpace = THREE.SRGBColorSpace;
  const slab = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number) => {
    const b = new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, d)), m);
    b.position.set(x, y, 0);
    b.castShadow = b.receiveShadow = true;
    scene.add(b);
    return b;
  };
  const edge = keep(new THREE.MeshLambertMaterial({ map: edgeT })),
    board = plain(A.C.ink),
    TY = -0.42;
  slab(W - 0.03, 0.3, D - 0.03, edge, W / 2, -0.165);
  const sL = slab(W - 0.03, 0.3, D - 0.03, edge, -W / 2, -0.165);
  slab(W + 0.14, 0.07, D + 0.24, board, W / 2 + 0.05, -0.36);
  const bL = slab(W + 0.14, 0.07, D + 0.24, board, -W / 2 - 0.05, -0.36);
  const coverB = new THREE.Group(),
    cb = new THREE.Mesh(keep(new THREE.BoxGeometry(W, 0.05, D + 0.02)), board);
  cb.position.set(W / 2, -0.03, 0);
  cb.castShadow = true;
  coverB.add(cb);
  scene.add(coverB);
  /* ribbon: out of the front of the book, over the table */
  const rib = keep(new THREE.PlaneGeometry(0.24, 1.7, 1, 10));
  {
    const p = rib.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const v = 0.85 - p.getY(i),
        x = p.getX(i);
      p.setXYZ(
        i,
        x + Math.sin(v * 2) * 0.12,
        v < 0.2 ? -0.1 : Math.max(TY + 0.03, -0.1 - (v - 0.2) * 1.5) + Math.sin(v * 7) * 0.012,
        D / 2 - 0.1 + v * 0.8,
      );
    }
    rib.computeVertexNormals();
  }
  const ribbon = new THREE.Mesh(rib, plain(A.C.coral));
  ribbon.position.x = 0.25;
  ribbon.castShadow = true;
  ribbon.userData.ribbon = true;
  scene.add(ribbon);
  /* pull tab on the front edge */
  const tabG = new THREE.Group(),
    tb = card(
      tex(0.8, 0.62, (g) => {
        A.cut(g, A.C.coral, () => A.box(g, -36, -56, 72, 50, 14));
        A.text(g, f, "PULL", 6, -31, 26, A.C.cream);
      }),
      0.8,
      0.62,
    );
  tb.rotation.x = -PI / 2;
  /* a larger unseen box around it, so that a thumb finds it */
  const tabHit = new THREE.Mesh(keep(new THREE.BoxGeometry(1.15, 0.62, 0.95)), board);
  tabHit.position.z = -0.3;
  tabHit.visible = false;
  tabHit.userData.tab = true;
  hit.push(tabHit);
  if (small) tabG.scale.setScalar(1.25);
  tabG.add(tb, tabHit);
  tabG.position.set(2.1, -0.02, D / 2 - 0.1);
  tb.traverse((m) => {
    m.userData.tab = true;
    hit.push(m);
  });
  scene.add(tabG);
  hit.push(ribbon);
  /* the turned-up corner of the page that you can drag */
  const ear = new THREE.Group();
  {
    const e = 0.62,
      tri = (col: string, ...v: number[]) => {
        const g = keep(new THREE.BufferGeometry());
        g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
        g.computeVertexNormals();
        const m = new THREE.Mesh(g, plain(col));
        m.receiveShadow = true;
        return m;
      };
    const under = tri(A.C.coral, -e, 0.008, 0, 0, 0.008, 0, 0, 0.008, -e),
      over = tri(A.C.white, -e, 0.012, 0, 0, 0.012, -e, -e * 0.8, 0.2, -e * 0.8);
    over.castShadow = true;
    ear.add(under, over);
    ear.position.set(W, 0, D / 2);
    ear.scale.setScalar(0.001);
    scene.add(ear);
  }
  /* table: fibre card, scissors-cut scraps */
  const tt = keep(
    A.sheet(5.12, 5.12, 1, (g) => {
      g.fillStyle = "#ffffff"; // the colour comes from the hour of the spread
      g.fillRect(-256, -512, 512, 512);
    }),
  );
  tt.wrapS = tt.wrapT = THREE.RepeatWrapping;
  tt.repeat.set(26, 26);
  const tableM = keep(new THREE.MeshLambertMaterial({ map: tt })),
    table = new THREE.Mesh(keep(new THREE.PlaneGeometry(130, 130)), tableM);
  table.rotation.x = -PI / 2;
  table.position.y = TY;
  table.receiveShadow = true;
  scene.add(table);
  const rnd = rng(77),
    shapes = [
      new THREE.CircleGeometry(0.16, 20),
      new THREE.CircleGeometry(0.24, 3),
      new THREE.PlaneGeometry(0.16, 0.7),
      new THREE.RingGeometry(0.12, 0.2, 20),
      new THREE.CircleGeometry(0.26, 18, 0, PI),
    ];
  shapes.forEach((g, k) => {
    keep(g);
    const im = new THREE.InstancedMesh(g, plain("#ffffff"), 18),
      m = new THREE.Object3D();
    im.castShadow = im.receiveShadow = true;
    for (let i = 0; i < 18; i++) {
      let x = 0,
        z = 0;
      do {
        x = (rnd() - 0.5) * 30;
        z = (rnd() - 0.65) * 24;
      } while (Math.abs(x) < 4.6 && Math.abs(z) < 3.6);
      m.position.set(x, TY + 0.03 + rnd() * 0.04, z);
      m.rotation.set(-PI / 2 + (rnd() - 0.5) * 0.2, (rnd() - 0.5) * 0.2, rnd() * 6);
      m.scale.setScalar(0.8 + rnd() * 0.9);
      m.updateMatrix();
      im.setMatrixAt(i, m.matrix);
      im.setColorAt(i, new THREE.Color(cc[(i + k) % 4]));
    }
    scene.add(im);
  });
  const pencil = new THREE.Group();
  {
    const b = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.13, 0.13, 4, 6)), plain(A.C.must)),
      t = new THREE.Mesh(keep(new THREE.ConeGeometry(0.13, 0.45, 6)), plain(A.C.cream)),
      l = new THREE.Mesh(keep(new THREE.ConeGeometry(0.045, 0.16, 6)), plain(A.C.ink)),
      e = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.135, 0.135, 0.35, 12)), plain(A.C.coral));
    t.position.y = 2.22;
    l.position.y = 2.38;
    e.position.y = -2.1;
    pencil.add(b, t, l, e);
    pencil.traverse((m) => {
      m.castShadow = true;
    });
    pencil.rotation.set(PI / 2, 0, 0.35);
    pencil.position.set(5.1, TY + 0.13, -0.4);
    scene.add(pencil);
  }

  /* ---- the crane ---- */
  const crane = new THREE.Group(),
    wingL = new THREE.Group(),
    wingR = new THREE.Group();
  {
    const tri = (col: string, ...v: number[]) => {
      const g = keep(new THREE.BufferGeometry());
      g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, plain(col));
      m.castShadow = true;
      return m;
    };
    crane.add(
      tri(A.C.must, 0, 0.5, 0.5, 0.35, 0, 0, 0, -0.35, 0.7, 0, 0.5, 0.5, -0.35, 0, 0, 0, -0.35, 0.7),
      tri(A.C.coral, 0, 0.5, -0.5, 0.35, 0, 0, 0, -0.35, -0.7, 0, 0.5, -0.5, -0.35, 0, 0, 0, -0.35, -0.7),
      tri(A.C.must, 0, 0.5, 0.5, 0.35, 0, 0, 0, 0.5, -0.5, 0, 0.5, 0.5, -0.35, 0, 0, 0, 0.5, -0.5),
      tri(
        A.C.cream,
        0.14,
        0.05,
        0.5,
        0,
        1.5,
        1.55,
        0,
        -0.2,
        0.7,
        -0.14,
        0.05,
        0.5,
        0,
        1.5,
        1.55,
        0,
        -0.2,
        0.7,
      ),
      tri(A.C.brick, 0, 1.5, 1.55, 0, 1.2, 1.4, 0, 1.05, 2.05),
      tri(
        A.C.cream,
        0.14,
        0.05,
        -0.5,
        0,
        1.55,
        -1.9,
        0,
        -0.2,
        -0.7,
        -0.14,
        0.05,
        -0.5,
        0,
        1.55,
        -1.9,
        0,
        -0.2,
        -0.7,
      ),
    );
    wingL.add(
      tri(A.C.coral, 0, 0, 0.62, 2.1, 0.5, -0.1, 0, 0, 0),
      tri(A.C.must, 0, 0, 0, 2.1, 0.5, -0.1, 0, 0, -0.62),
    );
    wingR.add(
      tri(A.C.coral, 0, 0, 0.62, -2.1, 0.5, -0.1, 0, 0, 0),
      tri(A.C.must, 0, 0, 0, -2.1, 0.5, -0.1, 0, 0, -0.62),
    );
    wingL.position.y = wingR.position.y = 0.42;
    crane.add(wingL, wingR);
    crane.scale.setScalar(0.0001);
    scene.add(crane);
  }
  let flight = -1;

  /* ---- camera and size ---- */
  let vw = 0,
    vh = 0,
    aspect = 1;
  const touch = matchMedia("(pointer: coarse)").matches;
  const size = (force = false) => {
    const h = canvas.clientHeight || innerHeight,
      w = canvas.clientWidth || innerWidth;
    if (!force && w === vw && (h === vh || (touch && Math.abs(h - vh) < 120))) return;
    vw = w;
    vh = h;
    renderer.setSize(w, h, false);
    aspect = w / h;
  };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      size(true);
    },
    { min: 0.6, max: 1.75 },
  );
  const onSize = () => size();
  addEventListener("resize", onSize);
  /* turn, height angle, look height, distance (wide window), distance (upright phone) */
  const VIEW = [
    [0.16, 0.95, 0, 1, 1],
    [-0.14, 0.27, 1.1, 0.99, 1],
    [0.2, 0.36, 1, 0.96, 1],
    [-0.24, 0.56, 0.8, 1, 1.02],
    [0.1, 0.17, 1.3, 0.99, 1.09],
    [-0.2, 0.4, 0.95, 0.97, 1],
    [0.24, 0.32, 1, 1, 1],
    [-0.08, 0.46, 0.9, 0.96, 1],
    [0.18, 0.74, 0.45, 1.03, 1.08],
    [-0.2, 0.3, 1.1, 0.97, 1.02],
    [0.06, 0.66, 0.85, 0.97, 1],
    [-0.16, 0.36, 1.15, 0.97, 1],
  ];
  /* the hour of each spread: sky, table, light from above (colour, strength), lamp (colour, strength), evening light */
  const DAY = ["#a4d1c0", "#93c9c4", "#fffaf0", 2, "#ffe2b0", 2.05, 0] as const,
    COOL = ["#9fcfdc", "#83bcd2", "#f4faff", 2.05, "#fff0d2", 1.95, 0] as const,
    MOODS = [
      DAY,
      ["#c6e3d2", "#9ed6cb", "#fff6e6", 2, "#ffdca8", 2.2, 0],
      COOL,
      DAY,
      ["#2b4a6e", "#5078ab", "#93a9e0", 0.95, "#a9b8ff", 0.5, 25],
      ["#c6e3d2", "#9ed6cb", "#fff6e6", 2, "#ffdca8", 2.2, 0],
      COOL,
      ["#efd193", "#e6ba62", "#fff3dd", 2, "#ffe0b0", 2.05, 0],
      ["#2f5f6d", "#558fa3", "#9dc0dd", 1.15, "#b9ccff", 0.55, 19],
      COOL,
      DAY,
      ["#f6dcc6", "#eebd9f", "#fff0de", 1.95, "#ffd3a0", 2.15, 0],
    ].map((m) => ({
      sky: new THREE.Color(m[0]),
      table: new THREE.Color(m[1]),
      above: new THREE.Color(m[2]),
      up: m[3] as number,
      lamp: new THREE.Color(m[4]),
      sun: m[5] as number,
      glow: m[6] as number,
    }));
  const look = new THREE.Vector3(),
    ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  let step = 0;
  const place = (st: number, dt: number) => {
    const i = Math.min(LAST - 1, Math.floor(st)),
      u = smooth(span(st - i, 0.12, 0.88)),
      A0 = VIEW[i],
      B0 = VIEW[i + 1],
      wide = aspect > 0.95,
      low = wide && vh < 480, // a phone on its side: the card takes almost half of it
      turn = Math.sin(u * PI);
    ptr.sx = damp(ptr.sx, ptr.x, 4, dt);
    ptr.sy = damp(ptr.sy, ptr.y, 4, dt);
    const az = lerp(A0[0], B0[0], u) + ptr.sx * 0.07,
      el = lerp(A0[1], B0[1], u) + (o.reduced ? 0 : turn * 0.2) - ptr.sy * 0.04,
      open = smooth(span(st, 0, 0.9)),
      m0 = MOODS[i],
      m1 = MOODS[i + 1];
    ground.copy(m0.sky).lerpHSL(m1.sky, u); // around the colour circle, so that no turn passes through grey
    scene.fog!.color.copy(ground);
    tableM.color.copy(m0.table).lerpHSL(m1.table, u);
    sky.color.copy(m0.above).lerp(m1.above, u);
    sky.intensity = lerp(m0.up, m1.up, u);
    lamp.color.copy(m0.lamp).lerp(m1.lamp, u);
    lamp.intensity = lerp(m0.sun, m1.sun, u);
    glow.intensity = lerp(m0.glow, m1.glow, u);
    if (st < 6) glow.position.set(0, 1.5, 1.5);
    else glow.position.set(0, 3.1, 0.5);
    const tan = Math.tan((15 * PI) / 180),
      dist = wide
        ? Math.max(lerp(2.5, 4.15, open) / (tan * aspect * 0.6), lerp(11.2, 11.6, open))
        : Math.max(lerp(3.05, 3.65, open) / (tan * aspect), 13);
    const d =
      dist *
      lerp(A0[wide ? 3 : 4], B0[wide ? 3 : 4], u) *
      (low ? 1.2 : 1) *
      (1 + (o.reduced ? 0 : turn * 0.1) - (o.reduced ? 0 : 0.03 * Math.cos((st - Math.round(st)) * 2 * PI)));
    look.set(lerp(W / 2, 0, open), lerp(A0[2], B0[2], u), 0);
    camera.position.set(
      look.x + Math.sin(az) * Math.cos(el) * d,
      look.y + Math.sin(el) * d,
      Math.cos(az) * Math.cos(el) * d,
    );
    camera.aspect = aspect;
    camera.fov = 30;
    if (wide)
      camera.setViewOffset(
        vw,
        vh,
        vw * (low ? 0.225 : 0.175) * lerp(o.sides[i], o.sides[i + 1], u),
        0,
        vw,
        vh,
      );
    else camera.setViewOffset(vw, vh, 0, vh * (vw < 700 ? 0.26 : 0.22), vw, vh); // above the card
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  };
  const alpha = (st: number, j: number) => PI * smooth(span(st - j, 0.16, 0.84));
  let shown = -1;
  const update = (st: number, dt: number, t: number) => {
    const j = Math.min(LAST - 1, Math.floor(st)),
      al = alpha(st, j),
      moving = al > 0.001 && al < PI - 0.001;
    if (j !== shown) {
      shown = j;
      (leafF.material as THREE.MeshLambertMaterial).map = j ? grounds[j - 1] : coverT;
      leafF.geometry = j ? frontG : coverG;
      (leafB.material as THREE.MeshLambertMaterial).map = grounds[j];
      (pR.material as THREE.MeshLambertMaterial).map = grounds[j];
      if (j) (pL.material as THREE.MeshLambertMaterial).map = grounds[j - 1];
    }
    pL.visible = j > 0;
    bend(al, j ? Math.sin(al) * 1.05 * (o.reduced ? 0 : 1) : 0);
    const opened = j ? 1 : smooth(span(al, 1.9, PI));
    sL.scale.y = Math.max(0.01, opened);
    sL.position.y = lerp(-0.32, -0.165, opened);
    sL.visible = bL.visible = opened > 0.02;
    coverB.visible = j === 0 && al < 3;
    coverB.rotation.z = al;
    spreads.forEach((sp, i) => {
      const aL = i === j ? PI : al,
        aR = i === j ? al : 0,
        phi = aL - aR,
        on = (i === j || i === j + 1) && phi > 0.03;
      sp.root.visible = on;
      if (!on) {
        sp.pull = sp.to;
        return;
      }
      sp.pv += ((sp.to - sp.pull) * 26 - sp.pv * 8.5) * dt;
      sp.pull = o.reduced ? sp.to : clamp(sp.pull + sp.pv * dt, -0.06, 1.06); // slider with a little give
      for (const it of sp.items) {
        it.v += (-it.k * 130 - it.v * 6.5) * dt;
        it.k = o.reduced ? 0 : clamp(it.k + it.v * dt, -0.5, 0.5);
        it.set(aL, aR);
        it.tick?.(dt, o.reduced ? 0.4 : t, sp.pull, phi);
      }
    });
    const near = Math.round(st),
      sp = spreads[near];
    tabG.position.z = damp(
      tabG.position.z,
      near && !moving ? D / 2 + 0.6 + sp.pull * 0.4 : D / 2 - 0.05,
      9,
      dt,
    );
    ear.scale.setScalar(damp(ear.scale.x, near && near < LAST && !moving ? 1 : 0.001, 9, dt));
    if (flight >= 0) {
      flight += dt;
      const u = o.reduced ? 1.9 : flight, // without motion it simply stands there for a while
        g = smooth(u / 1.6) * smooth(span(st, LAST - 0.7, LAST - 0.2)), // it folds away if you turn the page
        fly = Math.max(0, u - 1.8);
      crane.scale.setScalar(Math.max(0.0001, g * 1.35));
      crane.position.set(
        1.3 - g * 1.9 - fly * fly * 0.4 + Math.sin(fly * 1.5) * 1.3,
        0.3 + g * 1.35 + fly * 0.32 + Math.sin(u * 5) * 0.08,
        1.5 + Math.sin(fly) * 0.8 - fly * fly * 0.35,
      );
      crane.rotation.set(-0.12, lerp(1.1, -1.1, smooth((fly - 0.5) / 1.6)), Math.sin(fly * 1.4) * 0.25);
      const fp = Math.sin(u * 7) * 0.62 * smooth(u - 0.8);
      wingL.rotation.z = lerp(1.35, 0, smooth((u - 0.4) / 1.0)) + fp;
      wingR.rotation.z = -wingL.rotation.z;
      if (flight > 6.5 || (g < 0.0001 && u > 0.5)) {
        flight = -1;
        crane.scale.setScalar(0.0001);
      }
    }
  };

  /* ---- hands ---- */
  const ray = new THREE.Raycaster(),
    v2 = new THREE.Vector2(),
    pagePlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
    pt = new THREE.Vector3();
  const aim = (e: { clientX: number; clientY: number }) => {
    const b = canvas.getBoundingClientRect();
    v2.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    ray.setFromCamera(v2, camera);
  };
  type Hit = { kind: "ribbon" | "tab" | "wheel" | "corner" | "pop" | "none"; item?: Item; side?: number };
  const find = (): Hit => {
    const live = Math.round(step),
      h = ray.intersectObjects(
        hit.filter((m) => !m.userData.spread || m.userData.spread === spreads[live]),
        false,
      )[0];
    if (h) {
      const u = h.object.userData;
      if (u.ribbon) return { kind: "ribbon" };
      if (u.tab) return { kind: live ? "tab" : "none" };
      if (u.item === volHold) return { kind: "wheel", item: u.item };
      return { kind: "pop", item: u.item };
    }
    if (
      ray.ray.intersectPlane(pagePlane, pt) &&
      Math.abs(pt.z) < D / 2 + 0.2 &&
      Math.abs(pt.x) < W + 0.3 &&
      Math.abs(pt.x) > W * 0.5
    ) {
      if (pt.x > 0 && live < LAST) return { kind: "corner", side: 1 };
      if (pt.x < 0 && live > 0) return { kind: "corner", side: -1 };
    }
    return { kind: "none" };
  };
  let grab: {
    h: Hit;
    id: number;
    x: number;
    y: number;
    a: number;
    from: number;
    moved: boolean;
    t: number;
  } | null = null;
  const hub = new THREE.Vector3(),
    angle = (e: PointerEvent) => {
      volMesh.getWorldPosition(hub).project(camera);
      const b = canvas.getBoundingClientRect();
      return Math.atan2(
        -(e.clientY - b.top - ((1 - hub.y) / 2) * b.height),
        e.clientX - b.left - ((hub.x + 1) / 2) * b.width,
      );
    };
  const waits: number[] = [];
  const kick = (it: Item, a2 = 1) => {
    it.v += it.amp * 14 * a2;
  };
  const pull = (i: number) => {
    const sp = spreads[i];
    if (!sp) return;
    if (i === 0) {
      sp.items.forEach((it, k) => waits.push(window.setTimeout(() => kick(it), k * 90)));
      [523, 659, 784, 1047].forEach((q, k) =>
        o.sound.tone(q, { delay: k * 0.09, type: "triangle", dur: 0.3 }),
      );
      return;
    }
    if (i === 10) {
      vol.v = 9 + Math.random() * 7;
      o.sound.noise({ dur: 0.5, freq: 900 });
      return;
    }
    sp.to = sp.to > 0.5 ? 0 : 1;
    sp.items.forEach((it, k) => {
      it.v += (k % 2 ? 1 : -1) * it.amp * 3;
    });
    o.sound.noise({ dur: 0.28, freq: 700, to: 2400, gain: 0.25 });
    o.sound.tone(sp.to ? 330 : 440, { to: sp.to ? 495 : 293, dur: 0.18, type: "triangle", delay: 0.12 });
    o.onPulled(i, sp.to > 0.5);
  };
  const down = (e: PointerEvent) => {
    if (grab || !e.isPrimary || e.button) return;
    aim(e);
    const h = find();
    if (h.kind !== "ribbon" && o.closeMenu()) return; // the first press beside the open list only closes it
    if (h.kind === "none") return;
    grab = {
      h,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      a: 0,
      from: Math.round(step),
      moved: false,
      t: performance.now(),
    };
    if (h.kind === "wheel") {
      grab.a = angle(e);
      vol.v = 0;
    }
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse" && !o.reduced) {
      ptr.x = (e.clientX / innerWidth) * 2 - 1;
      ptr.y = (e.clientY / innerHeight) * 2 - 1;
    }
    if (!grab || grab.id !== e.pointerId) {
      if (e.pointerType === "mouse" && !e.buttons) {
        aim(e);
        const k = find().kind;
        o.cursor(k === "none" ? "" : k === "corner" || k === "wheel" ? "grab" : "pointer");
      }
      return;
    }
    const dx = e.clientX - grab.x;
    if (Math.hypot(dx, e.clientY - grab.y) > 7) grab.moved = true;
    if (grab.h.kind === "wheel" && grab.moved) {
      vol.drag = true;
      const a1 = angle(e);
      let d = a1 - grab.a;
      if (d > PI) d -= 2 * PI;
      if (d < -PI) d += 2 * PI;
      const now = performance.now(),
        ms = Math.max(8, now - grab.t);
      vol.a += d;
      vol.v = lerp(vol.v, clamp((d / ms) * 1000, -14, 14), 0.4);
      grab.a = a1;
      grab.t = now;
    }
    /* a sideways drag that starts on a pop-up turns the page too */
    if (grab.h.kind === "pop" && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(e.clientY - grab.y)) {
      const to = dx < 0 ? 1 : -1;
      if (grab.from + to >= 0 && grab.from + to <= LAST) grab.h = { kind: "corner", side: to };
    }
    if (grab.h.kind === "corner" && grab.moved) {
      o.cursor("grabbing");
      const s1 = grab.h.side!,
        u = clamp((-dx * s1) / (vw * 0.42));
      o.scrub(grab.from + s1 * lerp(0.0, 1, u));
    }
  };
  const up = (e: PointerEvent) => {
    if (!grab || grab.id !== e.pointerId) return;
    const g = grab,
      gone = e.type === "pointercancel";
    grab = null;
    o.cursor("");
    if (g.h.kind === "wheel") {
      vol.drag = false;
      if (gone || performance.now() - g.t > 120) vol.v = 0; // held still before letting go: no throw
      if (!g.moved && !gone) pull(10);
      else if (Math.abs(vol.v) < 0.6) vol.at = Math.round(vol.a / ((2 * PI) / 5));
      return;
    }
    if (g.h.kind === "corner") {
      if (g.moved) {
        const dx = (e.clientX - g.x) * -g.h.side!;
        o.settle(gone || dx < vw * 0.1 ? g.from : g.from + g.h.side!);
      } else if (!gone) o.settle(g.from + g.h.side!);
      return;
    }
    if (gone) return;
    if (g.h.kind === "ribbon") o.onRibbon();
    else if (g.h.kind === "tab") pull(g.from);
    else if (g.h.item && !g.moved) {
      kick(g.h.item);
      o.sound.tone(500 + Math.random() * 200, { to: 260, dur: 0.16, type: "triangle", gain: 0.2 });
    }
  };
  /* for the tests: where a part can really be touched, and how far the parts have moved */
  Object.assign(canvas, {
    book: {
      find(kind: Hit["kind"], side = 0) {
        const is = (x: number, y: number) => {
          if (document.elementFromPoint(x, y) !== canvas) return false;
          aim({ clientX: x, clientY: y });
          const h = find();
          return h.kind === kind && (!side || h.side === side);
        };
        for (let y = innerHeight * 0.03; y < innerHeight; y += 9)
          for (let x = 5; x < innerWidth; x += 9)
            if (is(x, y) && is(x - 5, y) && is(x + 5, y) && is(x, y - 5) && is(x, y + 5)) return [x, y];
        return null;
      },
      probe: () => {
        const sp = spreads[Math.round(step)];
        return {
          step,
          pull: sp.pull,
          wheel: vol.a,
          flight,
          crane: crane.scale.x,
          spring: Math.max(...sp.items.map((it) => Math.abs(it.k))),
        };
      },
    },
  });
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);

  scenery.children.forEach((x) => (x.visible = true));
  spreads.forEach((x) =>
    x.items.forEach((it) => {
      it.set(PI, 0);
      it.tick?.(0, 0, 0, PI);
    }),
  );
  size(true);
  place(0, 1);
  await warmUp(renderer, scene, camera, 5000);
  update(0, 0.016, 0);
  let lastSnd = -1;
  return {
    frame(st: number, dt: number, t: number) {
      gov.sample(dt);
      step = o.reduced ? Math.round(st) : st;
      const k = Math.floor(step + 0.5);
      if (lastSnd >= 0 && k !== lastSnd) {
        o.sound.noise({ dur: 0.4, freq: 500, to: 2600, gain: 0.22 });
        spreads[k]?.items.forEach((it) => {
          it.v += 1.1 * it.amp;
        });
      }
      lastSnd = k;
      place(step, dt);
      update(step, Math.min(dt, 0.033), t);
      renderer.render(scene, camera);
    },
    pull,
    sector(i: number) {
      const cur = Math.round(vol.a / ((2 * PI) / 5)),
        m = ((cur % 5) + 5) % 5;
      let d = i - m;
      if (d > 2) d -= 5;
      if (d < -2) d += 5;
      vol.v = 0;
      vol.at = cur + d;
    },
    crane() {
      flight = 0;
      spreads[11].items.forEach((it) => kick(it, 0.4));
      [392, 494, 587, 784, 988].forEach((q, k) =>
        o.sound.tone(q, { delay: k * 0.13, dur: 0.5, type: "triangle" }),
      );
    },
    dispose() {
      waits.forEach(clearTimeout);
      removeEventListener("resize", onSize);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      scene.traverse((x) => {
        if ((x as THREE.InstancedMesh).isInstancedMesh) (x as THREE.InstancedMesh).dispose();
      });
      bin.forEach((x) => x.dispose());
      lamp.shadow.dispose();
      renderer.dispose();
    },
  };
}
export type Engine = Awaited<ReturnType<typeof createEngine>>;
