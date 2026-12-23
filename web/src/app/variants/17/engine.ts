import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SKILLS } from "../_shared/content";
import { clamp, createDprGovernor, createSound, damp, lerp, rng, smooth, span } from "../_shared/kit";
import { createReflections, warmUp } from "../_shared/three";
import { HEX, MODELS, N, SKILL_COLS, SKILL_Z, skillX, type Brick, type Col } from "./models";

const UY = 1.2,
  GAP = 0.035,
  BG = "#cfe3ee";
export type Engine = Awaited<ReturnType<typeof createEngine>>;
type Opts = {
  font: string;
  reduced: boolean;
  sound: ReturnType<typeof createSound>;
  say: (m: string) => void;
  ow: (x: number, y: number) => void;
  count: (n: number) => void;
  /** a finished picture of the building table */
  photo: (png: Blob) => void;
  free: () => { left: number; bottom: number };
};
const pause = () => new Promise<void>((r) => setTimeout(r, 0));
const back = (t: number) => {
  const u = t - 1;
  return t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * u * u * u + 1.4 * u * u;
};

export async function createEngine(canvas: HTMLCanvasElement, o: Opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 60, 150);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 320);
  const env = createReflections(
    renderer,
    (pm) => {
      const room = new THREE.Scene(),
        put = (c: string, i: number, w: number, h: number, d: number, x: number, y: number, z: number) => {
          const m = new THREE.Mesh(
            new THREE.BoxGeometry(w, h, d),
            new THREE.MeshBasicMaterial({
              color: new THREE.Color(c).multiplyScalar(i),
              side: THREE.DoubleSide,
            }),
          );
          m.position.set(x, y, z);
          room.add(m);
        };
      put("#a9bcc8", 0.8, 40, 26, 40, 0, 0, 0);
      put("#ffffff", 3.4, 14, 0.4, 9, -3, 12, 4);
      put("#ffffff", 3, 0.4, 13, 7, -19, 3, 6);
      put("#fff3dd", 2.2, 8, 10, 0.4, 9, 4, 19);
      put("#e8eef2", 0.9, 40, 0.4, 40, 0, -12, 0);
      return pm.fromScene(room, 0.02);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight("#fff4e0", 2.05);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 100 });
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight("#ffffff", "#b9d0de", 0.72));

  /* one plastic for everything; bevels keep their size however long the brick is */
  const abs = new THREE.MeshStandardMaterial({ roughness: 0.24, metalness: 0, envMapIntensity: 0.62 });
  const body = abs.clone();
  body.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace(
      "#include <begin_vertex>",
      `vec3 transformed = position;
    #ifdef USE_INSTANCING
      vec3 sc = max(vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), vec3(1e-3));
      vec3 rr = vec3(min(0.07, 0.3 * min(sc.x, min(sc.y, sc.z)))) / sc;
      transformed = sign(position) * (0.5 - rr) + normal * rr;
    #endif`,
    );
  };
  const boxG = new RoundedBoxGeometry(1, 1, 1, 1, 0.07),
    studG = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14, 1);
  studG.translate(0, 0.1, 0);
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, cast = true) => {
    const x = new THREE.InstancedMesh(g, m, n);
    x.frustumCulled = false;
    x.castShadow = cast;
    x.receiveShadow = true;
    x.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    x.setColorAt(0, new THREE.Color(1, 1, 1));
    return x;
  };
  const colors = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, new THREE.Color(v)])) as Record<
    Col,
    THREE.Color
  >;

  /* where each model stands: the path weaves away from you */
  const POS = MODELS.map((_, i) => new THREE.Vector3((i % 2 ? 1 : -1) * 15, 0, -i * 46));
  type Prep = {
    bricks: Brick[];
    studs: { i: number; x: number; z: number }[];
    slot: number[];
    hop: Float32Array;
  };
  const prep: Prep[] = MODELS.map((m) => {
    const bricks = [...m.bricks].sort((a, b) => a.y - b.y || a.z - b.z),
      studs: Prep["studs"] = [];
    bricks.forEach((k, i) => {
      if (k.flat || k.w < 0.9 || k.d < 0.9) return;
      const nx = Math.max(1, Math.round(k.w)),
        nz = Math.max(1, Math.round(k.d)),
        top = k.y + k.h;
      for (let a = 0; a < nx; a++)
        for (let c = 0; c < nz; c++) {
          const lx = ((a + 0.5) / nx - 0.5) * k.w,
            lz = ((c + 0.5) / nz - 0.5) * k.d,
            x = k.x + k.w / 2 + lx,
            z = k.z + k.d / 2 + lz;
          if (
            !bricks.some(
              (q) =>
                q !== k &&
                !q.g &&
                Math.abs(q.y - top) < 0.06 &&
                x > q.x - 0.2 &&
                x < q.x + q.w + 0.2 &&
                z > q.z - 0.2 &&
                z < q.z + q.d + 0.2,
            )
          )
            studs.push({ i, x: lx, z: lz });
        }
    });
    const order = bricks
        .map((_, i) => i)
        .sort((a, b) => (bricks[a].c < bricks[b].c ? -1 : bricks[a].c > bricks[b].c ? 1 : a - b)),
      slot: number[] = [];
    order.forEach((bi, s) => (slot[bi] = s));
    return { bricks, studs, slot, hop: new Float32Array(bricks.length) };
  });
  const maxB = Math.max(...prep.map((p) => p.bricks.length)),
    maxS = 2 * Math.max(...prep.map((p) => p.studs.length));
  const bodies = inst(boxG, body, maxB),
    studs = inst(studG, abs, maxS);
  scene.add(bodies, studs);
  await pause();

  /* the instruction page itself: floor, step numerals, arrows, baseplates */
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 900),
    new THREE.ShadowMaterial({ color: "#0b4a7a", opacity: 0.3 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -0.4, -280);
  floor.receiveShadow = true;
  scene.add(floor);
  const turn: THREE.Group[] = [],
    garbage: { dispose(): void }[] = [],
    M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    P = new THREE.Vector3(),
    S = new THREE.Vector3(),
    E = new THREE.Euler();
  const arrowS = new THREE.Shape();
  [
    [-1, 0],
    [-1, 7],
    [-2.6, 7],
    [0, 11],
    [2.6, 7],
    [1, 7],
    [1, 0],
  ].forEach(([x, y], i) => (i ? arrowS.lineTo(x, y) : arrowS.moveTo(x, y)));
  arrowS.closePath();
  const arrowG = new THREE.ShapeGeometry(arrowS),
    arrowM = new THREE.MeshBasicMaterial({ color: "#ffcf00" }),
    white = new THREE.MeshBasicMaterial({ color: "#e8f3f9" }),
    print = new THREE.MeshBasicMaterial({ color: "#a9cde0" });
  garbage.push(arrowG, arrowM, white, print);
  // page numbers, printed on the floor beside the piles
  const digits = document.createElement("canvas");
  digits.width = 1024;
  digits.height = 1024;
  {
    const c = digits.getContext("2d")!;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#ffffff";
    c.font = `700 190px ${o.font}`;
    for (let i = 0; i < N; i++) c.fillText(String(i + 1), 128 + (i % 4) * 256, 138 + Math.floor(i / 4) * 256);
  }
  const digitT = new THREE.CanvasTexture(digits);
  digitT.anisotropy = 8;
  const digitM = new THREE.MeshBasicMaterial({
    map: digitT,
    color: "#86b9d6",
    alphaTest: 0.4,
    alphaToCoverage: true,
  });
  garbage.push(digitT, digitM);
  for (let i = 0; i < N; i++) {
    const m = MODELS[i],
      [bw, bd, bc] = m.base,
      g = new THREE.Group();
    g.position.copy(POS[i]);
    scene.add(g);
    turn.push(g);
    const plate = inst(boxG, body, 1);
    plate.setMatrixAt(0, M.compose(P.set(0, -0.2, 0), Q.identity(), S.set(bw, 0.4, bd)));
    plate.setColorAt(0, colors[bc]);
    g.add(plate);
    const cells: [number, number][] = [];
    for (let x = 0; x < bw; x++)
      for (let z = 0; z < bd; z++) {
        const cx = x - bw / 2 + 0.5,
          cz = z - bd / 2 + 0.5;
        if (
          !prep[i].bricks.some(
            (q) =>
              q.y < 0.05 &&
              !q.g &&
              cx > q.x - 0.25 &&
              cx < q.x + q.w + 0.25 &&
              cz > q.z - 0.25 &&
              cz < q.z + q.d + 0.25,
          )
        )
          cells.push([cx, cz]);
      }
    const st = inst(studG, abs, cells.length, false);
    st.frustumCulled = true;
    st.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 22);
    cells.forEach(([x, z], k) => {
      st.setMatrixAt(k, M.compose(P.set(x, 0, z), Q.identity(), S.set(1, 1, 1)));
      st.setColorAt(k, colors[bc]);
    });
    g.add(st);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(Math.hypot(bw, bd) / 2 + 3, 64), white);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(POS[i].x, -0.44, POS[i].z);
    scene.add(disc);
    const R = Math.hypot(bw, bd) / 2 + 3,
      ring = new THREE.Mesh(new THREE.RingGeometry(R - 1.05, R - 0.75, 96), print);
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(disc.position).setY(-0.43);
    scene.add(ring);
    garbage.push(disc.geometry, ring.geometry);
    if (i < N - 1) {
      const ar = new THREE.Mesh(arrowG, arrowM),
        d = POS[i + 1].clone().sub(POS[i]);
      ar.rotation.set(-Math.PI / 2, 0, -Math.atan2(d.x, -d.z));
      ar.position.copy(POS[i]).addScaledVector(d, 0.42).setY(-0.42);
      scene.add(ar);
      const num = new THREE.Mesh(new THREE.PlaneGeometry(17, 17), digitM),
        uv = num.geometry.getAttribute("uv");
      for (let v = 0; v < 4; v++)
        uv.setXY(v, (((i + 1) % 4) + uv.getX(v)) / 4, 1 - (Math.floor((i + 1) / 4) + 1 - uv.getY(v)) / 4);
      num.rotation.x = -Math.PI / 2;
      num.position.copy(POS[i]).addScaledVector(d, 0.5).setY(-0.43);
      num.position.x -= 18; // the side the text card has just left
      scene.add(num);
      garbage.push(num.geometry);
    }
    if (i % 4 === 3) await pause();
  }

  /* clouds of white bricks, so that the page has a sky */
  const clouds: THREE.Group[] = [];
  {
    const R = rng(29),
      puffs = [
        [0, 0, 6, 3],
        [-3, 0.2, 4, 2],
        [3.4, 0.2, 4, 2],
        [-0.6, 1, 4, 2],
        [1.2, 2, 2, 2],
      ],
      tint = new THREE.Color("#f4f9fc");
    let cb2!: THREE.InstancedMesh,
      cs2!: THREE.InstancedMesh,
      bi = 0,
      si = 0;
    for (let i = 0; i < 2 * N; i++) {
      if (i % 2 === 0) {
        cb2 = inst(boxG, body, 2 * puffs.length);
        cs2 = inst(studG, abs, 36, false);
        bi = si = 0;
        const g = new THREE.Group();
        g.add(cb2, cs2);
        scene.add(g);
        clouds.push(g);
      }
      // two for each stop, high up and well behind the model as seen from its camera
      const s = i >> 1,
        az = MODELS[s].az,
        far = 34 + R() * 16,
        off = (i % 2 ? 1 : -1) * (7 + R() * 12),
        x = POS[s].x - Math.sin(az) * far + Math.cos(az) * off,
        z = POS[s].z - Math.cos(az) * far - Math.sin(az) * off,
        y = 13 + R() * 5,
        k = 0.8 + R() * 0.4;
      for (const [px, py, w, d] of puffs) {
        cb2.setMatrixAt(
          bi,
          M.compose(P.set(x + px * k, y + (py + 0.5) * UY * k, z), Q.identity(), S.set(w * k, UY * k, d * k)),
        );
        cb2.setColorAt(bi++, tint);
        if (py < 0.2) continue;
        for (let a = 0; a < w; a++) {
          if (py === 1 && a > 0 && a < 3) continue;
          cs2.setMatrixAt(
            si,
            M.compose(P.set(x + (px - w / 2 + a + 0.5) * k, y + (py + 1) * UY * k, z), Q, S.setScalar(k)),
          );
          cs2.setColorAt(si++, tint);
        }
      }
      cs2.count = si;
    }
  }

  /* names printed on the inventory wall */
  const labels = new THREE.Group();
  {
    const cv = document.createElement("canvas"),
      cw = 384,
      chh = 68;
    cv.width = cw * 5;
    cv.height = chh * 9;
    const c = cv.getContext("2d")!;
    c.textAlign = "center";
    c.textBaseline = "middle";
    const pos: number[] = [],
      uv: number[] = [];
    SKILLS.forEach((s, g) =>
      s.items.forEach((t, k) => {
        let fs = 50;
        do {
          c.font = `600 ${fs}px ${o.font}`;
          fs -= 2;
        } while (c.measureText(t).width > cw - 26 && fs > 16);
        c.fillStyle = SKILL_COLS[g] === "y" || SKILL_COLS[g] === "w" ? "#17242e" : "#ffffff";
        const cut = t.lastIndexOf(" "),
          two = fs < 28 && cut > 0; // a long name goes on two lines
        if (two) c.font = `600 31px ${o.font}`;
        for (const [q, part] of (two ? [t.slice(0, cut), t.slice(cut + 1)] : [t]).entries())
          c.fillText(part, g * cw + cw / 2, k * chh + chh / 2 + (two ? (q ? 17 : -14) : 2));
        const x0 = skillX(g),
          x1 = x0 + 5.75,
          y0 = (s.items.length - 1 - k) * 1.06 * UY,
          y1 = y0 + 1.02 * UY,
          u0 = g / 5,
          u1 = (g + 1) / 5,
          v1 = 1 - k / 9,
          v0 = 1 - (k + 1) / 9;
        for (const [x, y, u, v] of [
          [x0, y0, u0, v0],
          [x1, y0, u1, v0],
          [x1, y1, u1, v1],
          [x0, y0, u0, v0],
          [x1, y1, u1, v1],
          [x0, y1, u0, v1],
        ]) {
          pos.push(x, y, SKILL_Z[g] + 1.01);
          uv.push(u, v);
        }
      }),
    );
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    garbage.push(geo, tex, mat);
    labels.add(new THREE.Mesh(geo, mat));
    turn[10].add(labels);
  }
  const labelM = (labels.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial;
  // each printed name rides along when its brick jumps
  const labelPos = (labels.children[0] as THREE.Mesh).geometry.getAttribute(
      "position",
    ) as THREE.BufferAttribute,
    labelY = Float32Array.from(labelPos.array),
    labelOf = SKILLS.flatMap((s, g) =>
      s.items.map((_, k) => prep[10].bricks.findIndex((b) => b.g === `s${g}_${k}`)),
    ),
    labelHop = new Float32Array(labelOf.length);
  await pause();

  /* the loose brick: click = step on it, drag = throw it */
  const loose = new THREE.Group(),
    lb = inst(boxG, body, 1),
    ls = inst(studG, abs, 8);
  lb.setMatrixAt(0, M.compose(P.set(0, 0, 0), Q.identity(), S.set(4, UY, 2)));
  lb.setColorAt(0, colors.r);
  for (let i = 0; i < 8; i++) {
    ls.setMatrixAt(
      i,
      M.compose(P.set((i % 4) - 1.5, UY / 2, i < 4 ? -0.5 : 0.5), Q.identity(), S.set(1, 1, 1)),
    );
    ls.setColorAt(i, colors.r);
  }
  loose.add(lb, ls);
  scene.add(loose);
  const lv = new THREE.Vector3(),
    lw = new THREE.Vector3();
  let looseAt = -1,
    held = false;
  const plane = new THREE.Plane(),
    hit = new THREE.Vector3(),
    prevHit = new THREE.Vector3();
  // where it lies, as a share of the baseplate's width: clear of the text card and of anything worth reading
  const LOOSE_X: Record<number, number> = { 1: 0.16, 10: -0.1, 11: -0.02, 12: 0.1 };
  const placeLoose = (i: number) => {
    looseAt = i;
    const m = MODELS[i],
      s = LOOSE_X[i] ?? 0.2;
    loose.position.set(m.base[0] * s, 7, m.base[1] / 2 + 2).add(POS[i]);
    lv.set(0, 0, 0);
    lw.set(2, 1, 1);
    loose.rotation.set(0.6, 0.35, 0.3);
  };

  /* free building */
  type Own = { x: number; z: number; y: number; w: number; d: number; c: Col };
  const own: Own[] = [],
    CAP = 160;
  let dirtyOwn = true,
    /** size at which the visitor's bricks were last drawn */ ownShow = -1,
    pop = 0;
  const ob = inst(boxG, body, CAP),
    os = inst(studG, abs, CAP * 8);
  ob.count = os.count = 0;
  turn[11].add(ob, os);
  const ghost = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: "#0b5fb0", transparent: true, opacity: 0.4, depthWrite: false }),
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(ghost.geometry),
    new THREE.LineBasicMaterial({ color: "#ffffff" }),
  );
  ghost.add(edges);
  garbage.push(edges.geometry, edges.material);
  ghost.scale.setScalar(0.001);
  turn[11].add(ghost);
  garbage.push(ghost.geometry, ghost.material as THREE.Material);
  const pick = { w: 2, d: 4, c: "r" as Col, x: -1, z: 3, show: false };
  const X0 = -8,
    X1 = 8,
    Z0 = -3,
    Z1 = 8;
  const snap = (x: number, z: number) => {
    pick.x = clamp(Math.round(x - pick.w / 2), X0, X1 - pick.w);
    pick.z = clamp(Math.round(z - pick.d / 2), Z0, Z1 - pick.d);
  };
  const heightAt = () =>
    own.reduce(
      (h, q) =>
        pick.x < q.x + q.w && pick.x + pick.w > q.x && pick.z < q.z + q.d && pick.z + pick.d > q.z
          ? Math.max(h, q.y + 1)
          : h,
      0,
    );
  const click = (f = 1) => {
    o.sound.tone(900 * f, { dur: 0.05, type: "square", gain: 0.09, to: 380 });
    o.sound.noise({ dur: 0.04, freq: 3200, gain: 0.25 });
  };
  const place = () => {
    if (own.length >= CAP) return o.say("The table is full. Undo a few bricks.");
    const y = heightAt();
    if (y > 11) return o.say("That tower is tall enough.");
    own.push({ x: pick.x, z: pick.z, y, w: pick.w, d: pick.d, c: pick.c });
    pop = 1;
    dirtyOwn = true;
    o.count(own.length);
    click(1 + y * 0.06);
  };
  // a small start, so the table explains itself: a duck and a tower
  (
    [
      [-6, 2, 0, 4, 2, "y"],
      [-7, 2, 1, 4, 2, "y"],
      [-7, 2, 2, 1, 1, "y"],
      [-7, 3, 2, 1, 1, "y"],
      [-4, 2, 2, 2, 2, "r"],
      [-5, 2, 3, 2, 2, "y"],
      [4, 3, 0, 2, 4, "w"],
      [4, 4, 1, 2, 2, "g"],
      [4, 4, 2, 2, 2, "y"],
      [4, 4, 3, 2, 2, "r"],
    ] as [number, number, number, number, number, Col][]
  ).forEach(([x, z, y, w, d, c]) => own.push({ x, z, y, w, d, c }));
  o.count(own.length);
  let shoot = false;

  /* sizes */
  let W = 1,
    H = 1,
    portrait = false,
    dpr = 1;
  const touch = matchMedia("(pointer: coarse)").matches;
  const size = (force = false) => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    if (!force && w === W && (h === H || (touch && Math.abs(h - H) < 120))) return;
    W = w;
    H = h;
    portrait = innerWidth / innerHeight < 0.95;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
  };
  size(true);
  const gov = createDprGovernor(
    (d) => {
      dpr = d;
      size(true);
    },
    { max: 1.75 },
  );
  const onSize = () => size();
  addEventListener("resize", onSize);

  /* state */
  const act = MODELS.map((m) =>
    Object.fromEntries(Object.keys(m.moves).map((k) => [k, { to: 0, k: 0, v: 0 }])),
  ) as Record<string, { to: number; k: number; v: number }>[];
  let step = 0,
    cur = 0,
    yaw = 0,
    yv = 0,
    dragging: null | "spin" | "loose" = null,
    moved = 0,
    lx = 0,
    sx = 0,
    sy = 0,
    hopCam = 0,
    lastSnap = 0,
    homing = false,
    /** seconds of waving left */ waving = 0,
    // phones: which skill column the camera stands at. -1 = let scrolling decide
    bay = -1,
    bayX = 0,
    bayAt = 0;
  const tally = { done: 0, of: 0 },
    timers = new Set<ReturnType<typeof setTimeout>>(),
    later = (f: () => void, ms: number) => {
      const t = setTimeout(() => {
        timers.delete(t);
        f();
      }, ms);
      timers.add(t);
    };
  const mats = {
    q: new THREE.Quaternion(),
    y: new THREE.Quaternion(),
    pv: new THREE.Vector3(),
    ax: { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) },
    up: new THREE.Vector3(0, 1, 0),
    s1: new THREE.Vector3(),
    c: new THREE.Color(),
    a: new THREE.Vector3(),
    b: new THREE.Vector3(),
    m: new THREE.Vector3(),
    qt: new THREE.Quaternion(),
  };
  const rand = rng(17),
    spinR = Float32Array.from({ length: maxB * 3 }, () => (rand() - 0.5) * 7);
  /** resting place of brick i of model m, in the world */
  const rest = (mi: number, i: number, out: THREE.Vector3, q: THREE.Quaternion, ang: number) => {
    const p = prep[mi],
      k = p.bricks[i],
      mv = k.g ? MODELS[mi].moves[k.g] : undefined;
    out.set(k.x + k.w / 2, (k.y + k.h / 2) * UY, k.z + k.d / 2);
    q.identity();
    if (mv) {
      const t = act[mi][k.g!].k;
      if (mv.ax) {
        mats.qt.setFromAxisAngle(mats.ax[mv.ax], (mv.a ?? 0) * t);
        if (!mv.self) {
          mats.pv.set(mv.p![0], mv.p![1] * UY, mv.p![2]);
          out.sub(mats.pv).applyQuaternion(mats.qt).add(mats.pv);
        }
        q.copy(mats.qt);
      }
      if (mv.s) {
        out.x += mv.s[0] * t;
        out.y += mv.s[1] * t * UY;
        out.z += mv.s[2] * t;
      }
    }
    out.y += Math.max(0, p.hop[i]) * 1;
    mats.y.setFromAxisAngle(mats.up, ang);
    out.applyQuaternion(mats.y).add(POS[mi]);
    q.premultiply(mats.y);
  };
  const cam = { t: new THREE.Vector3(), p: new THREE.Vector3(), ox: 0, oy: 0 },
    ca = { t: new THREE.Vector3(), p: new THREE.Vector3() },
    cb = { t: new THREE.Vector3(), p: new THREE.Vector3() };
  let view = { left: 0, bottom: 0 },
    viewT = 0;
  const camAt = (i: number, out: typeof ca) => {
    const m = MODELS[i],
      tan = Math.tan((camera.fov * Math.PI) / 360),
      fh = portrait ? (view.bottom - 58) / H : (innerHeight - 100) / H,
      fw = portrait ? 0.95 : 1 - view.left - 0.05;
    const close = portrait && W < 600 && i === 10, // a phone is too narrow for five columns: stand nearer and move along
      h = (close ? 12.6 : m.h) + Math.sin(m.el) * m.base[1] * 0.45,
      d = Math.max(h / (2 * tan * fh), (close ? 12.5 : m.w) / (2 * tan * (W / H) * fw)) + m.base[1] * 0.22;
    out.t.copy(POS[i]);
    if (close) out.t.x += bayX;
    out.t.y = m.y * UY * 0.9;
    out.p
      .set(Math.sin(m.az) * Math.cos(m.el), Math.sin(m.el), Math.cos(m.az) * Math.cos(m.el))
      .multiplyScalar(d)
      .add(out.t);
  };

  const frame = (st: number, dt: number, time: number) => {
    gov.sample(dt);
    step = o.reduced ? Math.round(st) : clamp(st, 0, N - 1);
    const a = Math.min(N - 2, Math.floor(step)),
      f = step - a,
      t = span(f, 0.2, 0.82),
      bI = a + 1,
      near = Math.round(step);
    if (near !== cur) {
      cur = near;
      bay = -1;
      yv = 0;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      homing = true;
    }
    if (looseAt !== near && Math.abs(step - near) < 0.2) placeLoose(near);
    viewT -= dt;
    if (viewT <= 0) {
      view = o.free();
      viewT = 0.4;
    }
    if (portrait && Math.abs(step - 10) < 1) {
      if (bay >= 0 && Math.abs(step - bayAt) > 0.1) bay = -1;
      const want = skillX(bay >= 0 ? bay : clamp((step - 9.84) / 0.34) * 4) + 2.875;
      bayX = o.reduced ? want : damp(bayX, want, 7, dt);
    }
    // turntable
    if (dragging !== "spin") {
      yaw += yv * dt;
      yv = damp(yv, 0, 2.2, dt);
      if (homing) {
        yaw = damp(yaw, 0, 4, dt);
        if (Math.abs(yaw) < 0.005) homing = false;
      }
    }
    const idle = o.reduced ? 0 : Math.sin(time * 0.45) * 0.07;
    const ang = (i: number) => {
      const base = yaw + idle;
      return base + clamp(step - i, -1, 1) * 0.9 * (o.reduced ? 0 : 1);
    };
    clouds.forEach((g, i) => {
      const gone = step - i; // once their page is over they float up, out of the way of the next model
      g.visible = gone > -1.7 && gone < 0.55;
      g.position.y = smooth(span(gone, 0.1, 0.5)) * 45;
    });
    turn.forEach((g, i) => {
      if (Math.abs(i - step) < 2.5) g.rotation.y = ang(i);
      g.visible = Math.abs(i - step) < 3.2;
    });
    if (waving > 0) {
      waving -= Math.min(dt, 0.05);
      act[1].a.to = waving > 0 && Math.floor(waving / 0.25) % 2 ? 1 : 0;
    }
    for (const m of [a, bI]) {
      for (const k in act[m]) {
        const s = act[m][k],
          n = Math.min(3, Math.ceil(dt / 0.016)),
          h = Math.min(dt, 0.05) / n;
        for (let q = 0; q < n; q++) {
          s.v += ((s.to - s.k) * 90 - s.v * 11) * h;
          s.k += s.v * h;
        }
      }
      const hp = prep[m].hop;
      for (let i = 0; i < hp.length; i++)
        if (hp[i] !== 0) {
          hp[i] -= dt * 2.6;
          if (hp[i] < 0.02) hp[i] = 0;
        }
    }
    // bricks
    const A = prep[a],
      B = prep[bI],
      nA = A.bricks.length,
      nB = B.bricks.length,
      n = Math.max(nA, nB),
      aa = ang(a),
      ab = ang(bI);
    let ns = 0,
      landed = 0;
    const midX = (POS[a].x + POS[bI].x) / 2,
      midZ = (POS[a].z + POS[bI].z) / 2 + 2,
      putStuds = (p: Prep, i: number, s: THREE.Vector3, k: Brick, from: number) => {
        let j = from;
        for (; j < p.studs.length && p.studs[j].i === i; j++) {
          const q = p.studs[j];
          M.compose(
            mats.m
              .set((q.x / k.w) * s.x, s.y / 2 - 0.01, (q.z / k.d) * s.z)
              .applyQuaternion(mats.q)
              .add(P),
            mats.q,
            S.setScalar(clamp(s.y / (k.h * UY))),
          );
          studs.setMatrixAt(ns, M);
          studs.setColorAt(ns++, mats.c);
        }
        return j;
      };
    let ja = 0,
      jb = 0;
    for (let i = 0; i < n; i++) {
      const ka = A.bricks[i],
        kb = B.bricks[i],
        ra = 1 - i / nA,
        rb = i / nB,
        u1 = t <= 0 ? 0 : smooth(span(t, ra * 0.2, ra * 0.2 + 0.24)),
        u2 = t >= 1 ? 1 : span(t, 0.48 + rb * 0.32, 0.48 + rb * 0.32 + 0.2),
        slot = kb ? B.slot[i] : i;
      const row = slot % 12,
        col = Math.floor(slot / 12) % 9,
        lay = Math.floor(slot / 108);
      mats.b.set(midX + (row - 5.5) * 2.1, lay * 1.3 + 0.2, midZ + (col - 4) * 2.1);
      const second = u2 > 0 || !ka,
        k = second ? kb : ka;
      if (!k) {
        M.makeScale(0, 0, 0);
        bodies.setMatrixAt(i, M);
        while (ja < A.studs.length && A.studs[ja].i === i) ja++;
        while (jb < B.studs.length && B.studs[jb].i === i) jb++;
        continue;
      }
      if (second) {
        rest(bI, i, mats.a, mats.q, ab);
        const e = smooth(u2),
          sn = back(u2);
        P.lerpVectors(mats.b, mats.a, e);
        if (u2 < 1)
          P.y = lerp(mats.b.y, mats.a.y, sn) + Math.sin(Math.PI * Math.min(1, u2 * 1.0)) * 7 * (1 - u2 * 0.6);
        if (u2 >= 1) landed++;
        const g = ka ? 1 : smooth(span(t, 0.2, 0.45)),
          z = smooth(span(u2, 0, 0.55));
        mats.s1.set(lerp(Math.min(k.w, 1.9), k.w, z) * g, k.h * UY * g, lerp(Math.min(k.d, 1.9), k.d, z) * g);
        mats.c.copy(colors[k.c]);
      } else {
        rest(a, i, mats.a, mats.q, aa);
        P.lerpVectors(mats.a, mats.b, u1);
        P.y += Math.sin(Math.PI * u1) * (5 + (i % 7));
        const g = kb ? 1 : 1 - smooth(span(t, 0.36, 0.48));
        mats.s1.set(
          lerp(k.w, Math.min(k.w, 1.9), u1) * g,
          k.h * UY * g,
          lerp(k.d, Math.min(k.d, 1.9), u1) * g,
        );
        mats.c.copy(colors[k.c]);
        if (kb) mats.c.lerp(colors[kb.c], smooth(span(t, 0.36, 0.48)));
      }
      const fl = second ? Math.sin(Math.PI * u2) * (u2 < 0.9 ? 1 : 0.4) : Math.sin(Math.PI * u1);
      if (fl > 0.001 && !(second && u2 >= 1)) {
        E.set(spinR[i * 3] * fl * 0.5, spinR[i * 3 + 1] * fl * 0.5, spinR[i * 3 + 2] * fl * 0.5);
        mats.q.multiply(mats.qt.setFromEuler(E));
      }
      if (k.flat || mats.s1.x < 0.8) S.copy(mats.s1);
      else S.set(mats.s1.x - GAP, mats.s1.y - GAP * 0.6, mats.s1.z - GAP);
      M.compose(P, mats.q, S);
      bodies.setMatrixAt(i, M);
      bodies.setColorAt(i, mats.c);
      if (second) {
        while (ja < A.studs.length && A.studs[ja].i === i) ja++;
        jb = putStuds(B, i, mats.s1, k, jb);
      } else {
        ja = putStuds(A, i, mats.s1, k, ja);
        while (jb < B.studs.length && B.studs[jb].i === i) jb++;
      }
    }
    bodies.count = n;
    studs.count = ns;
    tally.done = landed;
    tally.of = nB;
    bodies.instanceMatrix.needsUpdate = studs.instanceMatrix.needsUpdate = true;
    bodies.instanceColor!.needsUpdate = studs.instanceColor!.needsUpdate = true;
    if (Math.abs(landed - lastSnap) > 14) {
      lastSnap = landed;
      if (t > 0.5 && t < 1) click(0.8 + landed / n);
    }
    labelM.opacity = a === 9 ? smooth(span(t, 0.985, 1)) : a === 10 ? 1 - smooth(span(t, 0, 0.03)) : 0;
    if (labelM.opacity > 0)
      labelOf.forEach((bi, q) => {
        const h = prep[10].hop[bi];
        if (h === labelHop[q]) return;
        labelHop[q] = h;
        for (let v = q * 6; v < q * 6 + 6; v++)
          labelPos.setXYZ(v, labelY[v * 3], labelY[v * 3 + 1] + h, labelY[v * 3 + 2] + (h > 0 ? 0.05 : 0));
        labelPos.needsUpdate = true;
      });
    // own bricks
    const show = smooth(span(step, 10.75, 11)) * (1 - smooth(span(step, 11.05, 11.3)));
    pop = Math.max(0, pop - dt * 4);
    if (dirtyOwn || pop > 0 || show !== ownShow) {
      let sc = 0;
      dirtyOwn = pop > 0;
      ownShow = show;
      own.forEach((q, i) => {
        const lift = i === own.length - 1 ? pop * pop * 2.2 : 0,
          s = Math.max(0.001, show);
        P.set(q.x + q.w / 2, (q.y + 0.5) * UY * s + lift, q.z + q.d / 2);
        Q.identity();
        M.compose(P, Q, S.set((q.w - GAP) * s, (UY - 0.02) * s, (q.d - GAP) * s));
        ob.setMatrixAt(i, M);
        ob.setColorAt(i, colors[q.c]);
        for (let x = 0; x < q.w; x++)
          for (let z = 0; z < q.d; z++) {
            M.compose(mats.m.set(q.x + x + 0.5, (q.y + 1) * UY * s + lift, q.z + z + 0.5), Q, S.setScalar(s));
            os.setMatrixAt(sc, M);
            os.setColorAt(sc++, colors[q.c]);
          }
      });
      ob.count = own.length;
      os.count = sc;
      ob.instanceMatrix.needsUpdate = os.instanceMatrix.needsUpdate = true;
      if (ob.instanceColor) ob.instanceColor.needsUpdate = true;
      if (os.instanceColor) os.instanceColor.needsUpdate = true;
    }
    if (cur === 11 && show > 0.95 && !shoot) {
      ghost.position.set(pick.x + pick.w / 2, (heightAt() + 0.5) * UY, pick.z + pick.d / 2);
      ghost.scale.set(pick.w, UY, pick.d);
      (ghost.material as THREE.MeshBasicMaterial).color.copy(colors[pick.c]);
      (ghost.material as THREE.MeshBasicMaterial).opacity =
        0.62 + (o.reduced ? 0 : Math.sin(time * 4) * 0.12);
    } else ghost.scale.setScalar(0.001);
    // loose brick
    if (!held) {
      lv.y -= 42 * dt;
      loose.position.addScaledVector(lv, dt);
      loose.rotation.x += lw.x * dt;
      loose.rotation.y += lw.y * dt;
      loose.rotation.z += lw.z * dt;
      const fl = -0.4 + UY / 2;
      if (loose.position.y < fl) {
        loose.position.y = fl;
        if (lv.y < -5) {
          click(0.6);
          lv.y *= -0.38;
          lv.x *= 0.62;
          lv.z *= 0.62;
          lw.multiplyScalar(0.5);
        } else {
          lv.set(damp(lv.x, 0, 8, dt), 0, damp(lv.z, 0, 8, dt));
          lw.set(0, damp(lw.y, 0, 8, dt), 0);
          const tau = Math.PI * 2;
          loose.rotation.x = damp(loose.rotation.x, Math.round(loose.rotation.x / tau) * tau, 14, dt);
          loose.rotation.z = damp(loose.rotation.z, Math.round(loose.rotation.z / tau) * tau, 14, dt);
        }
      }
      if (loose.position.distanceTo(POS[looseAt] ?? POS[0]) > 42) placeLoose(near);
    }
    // camera: up and over the piles, then down to the next page
    camAt(a, ca);
    camAt(bI, cb);
    const e = smooth(span(f, 0.12, 0.88)),
      arc = Math.sin(Math.PI * e);
    cam.t.lerpVectors(ca.t, cb.t, e);
    cam.p.lerpVectors(ca.p, cb.p, e);
    cam.p.y += arc * 13;
    cam.p.z += arc * 2;
    cam.t.y -= arc * 3;
    cam.p.lerp(cam.t, arc * 0.16);
    hopCam = Math.max(0, hopCam - dt * 1.7);
    const hy = Math.abs(Math.sin(hopCam * Math.PI * 2)) * hopCam * 2.4;
    camera.position.copy(cam.p);
    camera.position.y += hy;
    cam.t.y += hy;
    camera.lookAt(cam.t);
    // the free part of the window; with the card away in mid flight, drift back towards the middle
    const cx = portrait ? 0 : ((view.left + 1 - 0.03) / 2 - 0.5) * (1 - 0.55 * arc),
      cy = portrait ? (58 + view.bottom) / 2 / H - 0.5 : (innerHeight / 2 + 6) / H - 0.5;
    camera.aspect = W / H;
    camera.setViewOffset(W, H, -cx * W, -cy * H, W, H);
    (scene.fog as THREE.Fog).near = cam.p.distanceTo(cam.t) + 14;
    (scene.fog as THREE.Fog).far = (scene.fog as THREE.Fog).near + 95;
    sun.target.position.copy(cam.t).setY(0);
    sun.position.copy(sun.target.position).add(P.set(-17, 40, 22));
    renderer.render(scene, camera);
    if (shoot) {
      shoot = false;
      savePhoto();
    }
  };
  /** Cuts the table out of the frame just drawn. Has to run before the browser clears the canvas. */
  const savePhoto = () => {
    const k = canvas.width / W,
      x = portrait ? 0 : view.left * W,
      y = portrait ? 58 : 80,
      w = W - x,
      h = (portrait ? view.bottom : H - 30) - y,
      c = document.createElement("canvas");
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    c.getContext("2d")!.drawImage(canvas, x * k, y * k, c.width, c.height, 0, 0, c.width, c.height);
    c.toBlob((b) => b && o.photo(b));
  };

  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  const aim = (e: { clientX: number; clientY: number }) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  };
  const toggle = (g: string) => {
    const s = act[cur][g],
      m = MODELS[cur].moves[g];
    if (!s) return;
    s.to = m.spin ? Math.round(s.to) + 1 : s.to > 0.5 ? 0 : 1;
    o.sound.tone(s.to ? 420 : 300, { dur: 0.18, type: "triangle", gain: 0.16, to: s.to ? 640 : 220 });
  };
  const wave = () => {
    const p = prep[cur];
    p.bricks.forEach((k, i) => {
      later(
        () => {
          p.hop[i] = 1.1;
          if (i % 9 === 0) click(1 + (k.x + 14) / 40);
        },
        (k.x + 16) * 26,
      );
    });
  };
  /** a skill jumps, and lifts everything standing on it */
  const jump = (g: string) => {
    const p = prep[10],
      from = p.bricks.find((k) => k.g === g);
    if (!from) return;
    p.bricks.forEach((k, i) => {
      const mid = k.x + k.w / 2;
      if (k.y >= from.y - 0.01 && mid > from.x && mid < from.x + from.w) p.hop[i] = 1;
    });
    click(1.3);
  };
  /** the block person waves three times and keeps the arm up */
  const hello = () => {
    waving = 1.5;
    o.sound.tone(520, { dur: 0.3, type: "triangle", gain: 0.16, to: 780 });
  };
  const ow = () => {
    hopCam = o.reduced ? 0 : 1;
    P.copy(loose.position)
      .setY(loose.position.y + 2)
      .project(camera);
    o.sound.tone(520, { dur: 0.3, type: "sawtooth", gain: 0.14, to: 190 });
    o.ow(((P.x + 1) / 2) * W, ((1 - P.y) / 2) * H);
  };
  const tableAt = () => {
    P.set(0, 1, 0);
    plane.setFromNormalAndCoplanarPoint(P, turn[11].position.clone().setY(0.1));
    if (!ray.ray.intersectPlane(plane, hit)) return false;
    turn[11].worldToLocal(hit);
    return hit.x > -9.5 && hit.x < 9.5 && hit.z > -4.5 && hit.z < 9.5;
  };
  const aimTable = () => {
    const h = ray.intersectObject(ob)[0];
    if (h?.instanceId !== undefined) {
      turn[11].worldToLocal(hit.copy(h.point));
      snap(hit.x, hit.z);
      return true;
    }
    if (tableAt()) {
      snap(hit.x, hit.z);
      return true;
    }
    return false;
  };
  let pid = -1,
    lt = 0;
  const down = (e: PointerEvent) => {
    if (e.button || pid !== -1) return;
    pid = e.pointerId;
    aim(e);
    moved = 0;
    homing = false;
    sx = lx = e.clientX;
    sy = e.clientY;
    if (ray.intersectObjects([lb]).length) {
      dragging = "loose";
      held = true;
      camera.getWorldDirection(P);
      plane.setFromNormalAndCoplanarPoint(P, loose.position);
      ray.ray.intersectPlane(plane, prevHit);
      lv.set(0, 0, 0);
      lt = e.timeStamp;
    } else dragging = "spin";
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* gone already */
    }
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pid) {
      if (cur === 11 && e.pointerType === "mouse") {
        aim(e);
        pick.show = aimTable();
      } else if (e.pointerType === "mouse") {
        aim(e);
        canvas.style.cursor = ray.intersectObjects([lb, bodies]).length ? "pointer" : "grab";
      }
      return;
    }
    moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy));
    if (dragging === "loose") {
      aim(e);
      if (ray.ray.intersectPlane(plane, hit)) {
        P.copy(hit).sub(prevHit);
        loose.position.add(P);
        loose.position.y = Math.max(0.3, loose.position.y);
        const d = Math.max(0.008, (e.timeStamp - lt) / 1000);
        lt = e.timeStamp;
        lv.lerp(P.divideScalar(d).clampLength(0, 46), 0.5);
        prevHit.copy(hit);
      }
    } else if (moved > 5) {
      const d = (e.clientX - lx) * 0.009;
      yaw += d;
      yv = lerp(yv, clamp(d * 60, -9, 9), 0.4);
    }
    lx = e.clientX;
  };
  const end = (e: PointerEvent, ok: boolean) => {
    if (e.pointerId !== pid) return;
    pid = -1;
    const k = dragging;
    dragging = null;
    const was = held;
    held = false;
    if (!ok) {
      lv.set(0, 0, 0);
      yv = 0;
      homing = true;
      return;
    }
    if (k === "loose" && was) {
      if (moved < 6) {
        lv.set(0, 0, 0);
        ow();
      } else {
        if (e.timeStamp - lt > 90) lv.set(0, 0, 0);
        lw.set(lv.z * 0.35, lv.x * 0.1, -lv.x * 0.35);
      }
      return;
    }
    if (moved > 5) return;
    aim(e);
    if (cur === 11) {
      if (aimTable()) return place();
    }
    const h = ray.intersectObject(bodies)[0];
    if (h?.instanceId !== undefined) {
      const p =
          Math.abs(step - Math.floor(step)) < 0.5
            ? Math.min(N - 2, Math.floor(step))
            : Math.min(N - 1, Math.floor(step) + 1),
        mi = step >= N - 1 ? N - 1 : p,
        br = prep[mi].bricks[h.instanceId];
      if (!br) return;
      if (mi === 10 && br.g) return jump(br.g);
      prep[mi].hop[h.instanceId] = 0.9;
      click(1.2);
      if (mi === 1 && br.g === "a") hello();
      else if (br.g && act[mi]?.[br.g]) toggle(br.g);
    }
  };
  const up = (e: PointerEvent) => end(e, true),
    cancel = (e: PointerEvent) => end(e, false);
  /** a finger on the loose brick holds the brick, so it can be thrown upwards; anywhere else it still scrolls */
  const grab = (e: TouchEvent) => {
    if (dragging === "loose" && e.cancelable) e.preventDefault();
  };
  canvas.addEventListener("touchstart", grab, { passive: false });
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("lostpointercapture", cancel);

  frame(0, 0, 0);
  await warmUp(renderer, scene, camera);
  return {
    frame,
    /** bricks already in place in the model that is being built */ tally,
    /** for the interaction tests: where to press brick group `g` of the current model, and how far its parts have moved */
    test: {
      state: () => ({
        cur,
        step,
        yaw,
        own: own.map((q) => [q.x, q.y, q.z]),
        pick: [pick.x, pick.z],
        moves: Object.fromEntries(Object.entries(act[cur]).map(([k, s]) => [k, s.k])),
        hops: Math.max(0, ...prep[cur].hop),
        loose: loose.position.toArray(),
        hopCam,
        bayX,
      }),
      at(x: number, y: number, z: number, world = false) {
        P.set(x, y, z);
        if (!world) turn[cur].localToWorld(P);
        P.project(camera);
        return [((P.x + 1) / 2) * W, ((1 - P.y) / 2) * H];
      },
      find(g: string) {
        const q = new THREE.Vector3();
        for (let i = 0; i < prep[cur].bricks.length; i++) {
          if (prep[cur].bricks[i].g !== g) continue;
          rest(cur, i, q, mats.q, turn[cur].rotation.y);
          q.project(camera);
          const x = ((q.x + 1) / 2) * W,
            y = ((1 - q.y) / 2) * H;
          aim({ clientX: x, clientY: y });
          const h = ray.intersectObjects([bodies, lb])[0];
          if (
            h?.object === bodies &&
            prep[cur].bricks[h.instanceId!]?.g === g &&
            document.elementFromPoint(x, y) === canvas
          )
            return [x, y];
        }
        return null;
      },
    },
    play(i: number) {
      if (i !== cur) return;
      if (i === 11) return place();
      if (i === 1) return hello();
      const ks = Object.keys(MODELS[i].moves);
      if (!ks.length) return wave();
      const on = MODELS[i].moves[ks[0]].spin || act[i][ks[0]].to < 0.5;
      ks.forEach((k, n) => {
        if (MODELS[i].moves[k].spin || act[i][k].to > 0.5 !== on) later(() => toggle(k), n * 140);
      });
    },
    poke: jump,
    /** phones: walk to one skill column */
    bay(g: number) {
      bay = g;
      bayAt = step;
      const n = SKILLS[g].items.length;
      later(() => jump(`s${g}_${n - 1}`), 350);
    },
    photo() {
      shoot = true;
      o.sound.noise({ dur: 0.08, freq: 5200, gain: 0.3 });
    },
    ow,
    toss() {
      lv.set((rand() - 0.5) * 14, 19, (rand() - 0.5) * 6);
      lw.set(9, 4, 7);
      click(1.5);
    },
    pick(w: number, d: number, c: Col) {
      pick.w = w;
      pick.d = d;
      pick.c = c;
      snap(pick.x + w / 2, pick.z + d / 2);
    },
    nudge(x: number, z: number) {
      snap(pick.x + pick.w / 2 + x, pick.z + pick.d / 2 + z);
    },
    undo() {
      if (own.pop()) {
        dirtyOwn = true;
        ob.count = 0;
        o.count(own.length);
        click(0.5);
      }
    },
    clear() {
      own.length = 0;
      dirtyOwn = true;
      ob.count = os.count = 0;
      o.count(0);
      click(0.4);
    },
    dispose() {
      timers.forEach(clearTimeout);
      removeEventListener("resize", onSize);
      canvas.removeEventListener("touchstart", grab);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("lostpointercapture", cancel);
      garbage.forEach((g) => g.dispose());
      [boxG, studG, abs, body, floor.geometry, floor.material as THREE.Material].forEach((x) => x.dispose());
      scene.traverse(
        (x) => (x as THREE.InstancedMesh).isInstancedMesh && (x as THREE.InstancedMesh).dispose(),
      );
      sun.shadow.map?.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
