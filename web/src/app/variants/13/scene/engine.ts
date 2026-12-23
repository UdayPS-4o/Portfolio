/* The page in space: paper with cut-out panels, a toon room behind every hole, and the camera that leaps between them. */
import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, smooth, span, type createSound } from "../../_shared/kit";
import { warmUp } from "../../_shared/three";
import { CAST, FLOOR, type Pick, type Room } from "./cast";
import { C, createInk, paintBurst } from "./ink";

type Opts = {
  font: string;
  reduced: boolean;
  names: string[];
  sound: ReturnType<typeof createSound>;
  onPouch: (i: number) => void;
  onStar: (i: number) => void;
  onHit: (i: number, n: number) => void;
  onCursor: (c: string) => void;
};
export type Engine = Awaited<ReturnType<typeof createEngine>>;
const PX = 18,
  PY = 10.4,
  HW = 7.6,
  TOP = 5,
  DEPTH = 11;
const cell = (i: number) => {
  const row = Math.floor(i / 4),
    c = i % 4;
  return new THREE.Vector3((row % 2 ? 3 - c : c) * PX, -row * PY, 0);
};
/* How the camera rests in each panel, one angle per scene: low and tilted for the villains, level where you read most.
   [sideways, up, closer, pitch, yaw, roll] */
const SHOTS = [
  [0, -0.75, 0.2, 0.085, 0, -0.035],
  [0, 0.25, 0, -0.03, 0, 0.02],
  [0, 0, 0, 0, 0, -0.03],
  [0, 0.3, 0, -0.03, 0, 0.03],
  [0, 0.7, 0, -0.075, 0, -0.03],
  [0, -0.95, 0.2, 0.075, 0, 0.045],
  [0, 0.1, 0, -0.01, 0, -0.05],
  [0, -0.6, 0.05, 0.045, 0, 0.045],
  [0, 1, 0.2, -0.1, 0, -0.045],
  [0, -0.8, 0.2, 0.06, 0, 0.05],
  [0, 0.7, 0, -0.07, 0, 0],
  [0, 0, 0, 0, 0, 0.025],
];
/* Where the figures stand: [x, y, size] on a wide window, then on a phone, where the card covers the lower half. */
const FIT = CAST.map((_, i) => {
  const wide = [0, 0, 0.92],
    phone = [0, 0, 0.84];
  if (i === 0) phone.splice(0, 3, 0.75, 0, 0.6);
  if (i === 1) {
    wide.splice(0, 3, -0.15, 0.05, 0.84);
    phone[2] = 0.74;
  }
  if (i === 10) phone.splice(1, 2, 0.8, 0.74);
  if (i === 11) phone.splice(1, 2, 1.05, 0.72);
  return { wide, phone };
});
const pause = () => new Promise<void>((r) => setTimeout(r, 0));

export async function createEngine(canvas: HTMLCanvasElement, o: Opts, dead: () => boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(C.cyan);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(45, 1, 0.1, 160),
    k = createInk();
  scene.add(camera);
  const centers = CAST.map((_, i) => cell(i)),
    rooms: Room[] = [];

  // paper
  const skew = (i: number) => [
    Math.sin(i * 5.1) * 0.55,
    Math.sin(i * 3.7 + 1) * 0.55,
    Math.sin(i * 2.3 + 2) * 0.55,
    Math.sin(i * 4.9 + 3) * 0.55,
  ];
  const corners = (i: number, m = 0) => {
    const s = skew(i),
      c = centers[i];
    return [
      [c.x - HW + s[0] - m, c.y + FLOOR - 0.15 - m],
      [c.x + HW + s[1] + m, c.y + FLOOR - 0.15 - m],
      [c.x + HW + s[2] + m, c.y + TOP + s[0] * 0.5 + m],
      [c.x - HW + s[3] - m, c.y + TOP + s[1] * 0.5 + m],
    ];
  };
  const trace = (p: THREE.Path, pts: number[][]) => {
    pts.forEach(([x, y], j) => (j ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    return p;
  };
  const page = new THREE.Shape();
  trace(page, [
    [-11, -2 * PY - 6.5],
    [3 * PX + 11, -2 * PY - 6.5],
    [3 * PX + 11, 11],
    [-11, 11],
  ]);
  centers.forEach((_, i) => page.holes.push(trace(new THREE.Path(), corners(i))));
  k.add(
    scene,
    k.keep(new THREE.ExtrudeGeometry(page, { depth: 0.25, bevelEnabled: false })) as THREE.BufferGeometry,
    C.paper,
    [0, 0, 0],
    1,
    [0, 0, 0],
    { line: 0 },
  );
  centers.forEach((_, i) => {
    const f = trace(new THREE.Shape(), corners(i, 0.24)) as THREE.Shape;
    f.holes.push(trace(new THREE.Path(), corners(i)));
    k.add(
      scene,
      k.keep(new THREE.ExtrudeGeometry(f, { depth: 0.36, bevelEnabled: false })) as THREE.BufferGeometry,
      C.ink,
      [0, 0, 0],
      1,
      [0, 0, 0],
      { line: 0 },
    );
  });
  k.wall(scene, C.mag, C.pink, 1, [1.5 * PX, -PY, -30], 200, 120);

  // a caption under every panel, so you can see where each leap goes
  centers.forEach((c, i) => {
    const t = k.picture(640, 96, (g) => {
      g.font = `58px ${o.font}`;
      const w = Math.min(600, g.measureText(o.names[i]).width);
      g.fillStyle = C.ink;
      g.fillRect(0, 4, w + 44, 88);
      g.fillStyle = i > 4 && i < 10 ? C.mag : C.yel;
      g.fillRect(6, 10, w + 32, 76);
      g.fillStyle = i > 4 && i < 10 ? C.white : C.ink;
      g.textBaseline = "middle";
      g.fillText(o.names[i], 22, 52, 600);
    });
    k.decal(scene, t, 8, 1.2, [c.x - HW + 4.5, c.y + FLOOR - 0.35, 0.62], [0, 0, 0.02]).raycast = () => {};
  });

  // rooms, one at a time so the page never freezes
  for (let i = 0; i < CAST.length; i++) {
    const cast = CAST[i],
      g = new THREE.Group();
    g.position.copy(centers[i]);
    scene.add(g);
    const main = k.group(g, [0, FLOOR, -7]),
      room: Room = { group: g, main, picks: [], word: cast.word, colors: cast.colors };
    const [a, b, fl] = cast.colors,
      W = 17.4,
      H = 8.9,
      cy = FLOOR + H / 2 - 0.2;
    k.wall(g, a, b, 0, [0, cy, -DEPTH], W, H, [0, 0, 0], [0, -0.6]);
    k.wall(g, b, a, 1, [-W / 2, cy, -DEPTH / 2], DEPTH, H, [0, Math.PI / 2, 0]);
    k.wall(g, b, a, 1, [W / 2, cy, -DEPTH / 2], DEPTH, H, [0, -Math.PI / 2, 0]);
    k.wall(g, b, a, 1, [0, cy + H / 2, -DEPTH / 2], W, DEPTH, [Math.PI / 2, 0, 0]);
    k.wall(
      g,
      fl === C.ink ? "#3a3440" : fl,
      fl === C.ink ? C.ink : C.white,
      1,
      [0, FLOOR, -DEPTH / 2],
      W,
      DEPTH,
      [-Math.PI / 2, 0, 0],
    );
    k.shadow(g, [0, FLOOR + 0.02, -6.9], 6.4, 4.2);
    cast.build(k, room, o.font);
    room.picks.push({ obj: main, kind: "main", id: i });
    rooms.push(room);
    await pause();
    if (dead()) break;
  }

  // POW
  const words = ["POW!", "BAM!", "KA-POW!"],
    burstTex = [...new Set([...rooms.map((r) => r.word), ...words])].map(
      (w, i) =>
        [
          w,
          k.picture(512, 420, (c) =>
            paintBurst(c, w, o.font, i % 3 === 1 ? C.cyan : C.yel, i % 3 === 1 ? C.yel : C.mag, i),
          ),
        ] as const,
    );
  const texOf = new Map(burstTex),
    pow = k.decal(scene, burstTex[0][1], 1, 1, [0, 0, 0], [0, 0, 0], true);
  pow.visible = false;
  pow.raycast = () => {};
  let powT = 9;
  const bits = Array.from({ length: 12 }, (_, i) => {
    const m = k.add(scene, "star", [C.yel, C.mag, C.cyan, C.white][i % 4], [0, -99, 0], 0.3);
    m.raycast = () => {};
    return { m, v: new THREE.Vector3(), life: 9 };
  });

  // speed lines, right in front of the lens
  const speed = new THREE.Mesh(
    k.G.plane,
    k.keep(
      new THREE.ShaderMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { ...k.shared, uP: { value: 0 } },
        vertexShader: `varying vec2 vU; void main(){ vU = position.xy * 2.; gl_Position = vec4(position.xy * 2., 0., 1.); }`,
        fragmentShader: `varying vec2 vU; uniform float uP; uniform float uT; uniform float uAspect; float h(float n){ return fract(sin(n * 91.7) * 4375.3); }
      void main(){ vec2 q = vU * vec2(uAspect, 1.); float a = atan(q.y, q.x) * 26., id = floor(a), f = abs(fract(a) - .5) * 2.; float l = length(q) / length(vec2(uAspect,1.)); float s = .34 + h(id + floor(uT * 12.) * 3.) * .5; float w = (l - s) * 1.5 * uP; if (f > w || uP < .03) discard; gl_FragColor = h(id) > .55 ? vec4(1.,.995,.96,1.) : vec4(.067,.067,.067,1.); }`,
      }),
    ),
  );
  speed.frustumCulled = false;
  speed.renderOrder = 90;
  speed.raycast = () => {};
  scene.add(speed);

  // size
  let W = 1,
    H = 1,
    tall = false,
    coverDrop = 0,
    lift = 1,
    slim = 1;
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      k.shared.uDot.value = 6.2 * d;
    },
    { max: 1.75, min: 0.75 },
  );
  const touch = matchMedia("(pointer: coarse)").matches;
  const size = () => {
    const r = canvas.getBoundingClientRect(),
      w = Math.round(r.width),
      h = Math.round(r.height);
    if (!w || !h || (touch && w === W && Math.abs(h - H) < 120)) return;
    W = w;
    H = h;
    tall = W / H < 0.85;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.fov = tall ? 52 : 36;
    k.shared.uAspect.value = W / H;
    // On an upright cover the hero fills the gap between the title and the text: on a taller screen he stands lower
    // and grows. The numbers are the heights of the title and the text blocks in comic.module.css.
    const title = 74 + 1.6 * Math.min(0.184 * W, 0.135 * H);
    coverDrop = Math.max(0, H - 310 - 0.565 * H);
    FIT[0].phone[2] = clamp(
      (0.565 * H + coverDrop - title) / (0.472 * H),
      0.5,
      0.8 + Math.max(0, W / H - 0.46),
    );
    // short screens lift the belt and the mailbox above the card
    lift = clamp((900 - H) / 236);
    // a squarish window (a tablet on its side) leaves less room next to the card
    slim = clamp(W / H / 1.6, 0.8, 1);
  };

  // state per room
  const st = rooms.map(() => ({ ry: 0, vy: 0, sq: 0, sv: 0, hit: 0, n: 0, koT: 0, x: 0, xv: 0 })),
    taken = new Set<number>(),
    homes = rooms.map((r) => r.picks.filter((p) => p.kind === "throw").map((p) => p.obj.position.clone()));
  const fly = rooms.map(() => ({ v: new THREE.Vector3(), held: false }));
  const stars = rooms.flatMap((r) =>
    r.picks.filter((p) => p.kind === "star").map((p) => ({ o: p.obj, at: p.obj.position.clone() })),
  );
  /** Where a word balloon hangs when nobody throws it: on a phone nearer the middle, clear of the buttons. */
  const restX = (n: number, home: THREE.Vector3) => home.x + (tall ? (n === 1 ? 1.7 : 0.25) : 0),
    restY = (n: number, home: THREE.Vector3) => home.y * (tall ? (n === 1 ? 0.78 : 0.68) : 1);
  const place = () => {
    const was = tall;
    size();
    if (tall !== was)
      rooms.forEach((r, n) =>
        r.picks
          .filter((p) => p.kind === "throw")
          .forEach((p, j) => p.obj.position.set(restX(n, homes[n][j]), restY(n, homes[n][j]), homes[n][j].z)),
      );
    stars.forEach((q) => q.o.position.set(q.at.x * (tall ? 0.8 : slim), q.at.y * (tall ? 0.5 : 1), q.at.z));
  };
  place();
  addEventListener("resize", place);
  let near = 0,
    busy = false;
  const ray = new THREE.Raycaster(),
    ptr = new THREE.Vector2(),
    look = new THREE.Vector2(),
    v = new THREE.Vector3(),
    plane = new THREE.Plane(new THREE.Vector3(0, 0, 1)),
    hp = new THREE.Vector3();
  const burst = (word: string, at: THREE.Vector3, big = 3.1) => {
    const t = texOf.get(word);
    if (!t) return;
    (pow.material as THREE.MeshBasicMaterial).map = t;
    pow.position.copy(at);
    pow.userData.s = big;
    powT = 0;
    pow.visible = true;
    bits.forEach((b, i) => {
      b.m.position.copy(at);
      const a = (i / 12) * 6.28;
      b.v.set(Math.cos(a) * (3 + (i % 3)), Math.sin(a) * 4 + 2.5, 2 - (i % 4));
      b.life = 0;
    });
  };
  const punch = (i: number) => {
    const s = st[i],
      r = rooms[i];
    s.n++;
    s.sv = -7;
    s.xv = r.eyes ? 5 : 0;
    s.vy += r.eyes ? (s.n % 2 ? 7 : -7) : 3;
    s.hit = 1;
    if (r.eyes) s.koT = s.n % 3 === 0 ? 2.4 : 0.55;
    // beside the head, not over the face, and on the side where no card stands
    const side = tall ? (s.n % 2 ? 1.1 : -1.1) : i % 2 ? -1.15 : 1.25;
    v.copy(r.group.position).add(hp.set(side, tall ? 1 : s.n % 2 ? 1.3 : -0.35, -4.6));
    burst(
      r.eyes && s.n % 3 ? ["POW!", "BAM!"][s.n % 2] : r.eyes && s.n % 6 === 0 ? "KA-POW!" : r.word,
      v,
      tall ? 1.7 : 2,
    );
    o.sound.noise({ dur: 0.16, freq: 900, to: 120, gain: 0.5, q: 0.7 });
    o.sound.tone(170, { to: 48, dur: 0.28, type: "square", gain: 0.22 });
    if (s.n % 3 === 0)
      [523, 659, 784, 1047].forEach((f, j) =>
        o.sound.tone(f, { delay: 0.12 + j * 0.07, dur: 0.16, type: "triangle", gain: 0.18 }),
      );
    o.onHit(i, s.n);
  };
  const pouch = (j: number) => {
    rooms[10].pouches?.forEach((p, i) => {
      if (i === j && p.up) p.v = -9; // open already: the gadget ducks and pops out again
      p.up = i === j ? 1 : 0;
    });
    st[10].hit = 1;
    o.sound.tone(320, { to: 900, dur: 0.18, type: "triangle", gain: 0.25 });
    o.onPouch(j);
  };
  const collect = (id: number) => {
    if (taken.has(id)) return;
    taken.add(id);
    rooms.forEach((r) =>
      r.picks.forEach((p) => {
        if (p.kind === "star" && p.id === id) {
          p.obj.getWorldPosition(v);
          v.z += 1;
          burst("BAM!", v, 1.4);
          p.obj.visible = false;
        }
      }),
    );
    [784, 988, 1319].forEach((f, j) =>
      o.sound.tone(f, { delay: j * 0.07, dur: 0.25, type: "triangle", gain: 0.2 }),
    );
    o.onStar(id);
  };
  const cast = (x: number, y: number): Pick | null => {
    const b = canvas.getBoundingClientRect();
    ptr.set(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2);
    ray.setFromCamera(ptr, camera);
    let best: Pick | null = null,
      bd = 1e9;
    for (const p of rooms[near].picks) {
      if (!p.obj.visible) continue;
      const h = ray.intersectObject(p.obj, true)[0];
      const d = h ? h.distance - (p.kind === "main" ? 0 : 3) : 1e9;
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    return best;
  };
  // pointer: drag turns, tap hits, balloons fly
  let grab: {
    p: Pick;
    room: number;
    id: number;
    x: number;
    y: number;
    lx: number;
    ly: number;
    moved: boolean;
    t: number;
  } | null = null;
  const down = (e: PointerEvent) => {
    // Control and click on a Mac opens the menu, and the release then never arrives
    if (!e.isPrimary || e.button !== 0 || e.ctrlKey || grab || busy) return;
    const p = cast(e.clientX, e.clientY);
    if (!p) return;
    grab = {
      p,
      room: near,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lx: e.clientX,
      ly: e.clientY,
      moved: false,
      t: performance.now(),
    };
    canvas.setPointerCapture(e.pointerId);
    if (p.kind === "throw") fly[near].held = true;
    if (p.kind === "main") st[near].sv -= 1.2;
    o.onCursor("grabbing");
  };
  let hoverT = 0;
  const move = (e: PointerEvent) => {
    look.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2);
    if (!grab) {
      if (e.pointerType === "mouse" && performance.now() - hoverT > 70) {
        hoverT = performance.now();
        const p = busy ? null : cast(e.clientX, e.clientY);
        o.onCursor(p ? (p.kind === "throw" ? "grab" : "pointer") : "");
      }
      return;
    }
    if (e.pointerId !== grab.id) return;
    const dx = e.clientX - grab.lx;
    if (Math.hypot(e.clientX - grab.x, e.clientY - grab.y) > 7) grab.moved = true;
    grab.lx = e.clientX;
    grab.ly = e.clientY;
    if (grab.p.kind === "main" && grab.moved) {
      st[grab.room].ry += dx * 0.011;
      st[grab.room].vy = dx * 0.5;
    }
    if (grab.p.kind === "throw") {
      const ob = grab.p.obj,
        g = rooms[grab.room].group.position;
      ptr.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2);
      ray.setFromCamera(ptr, camera);
      plane.constant = -(g.z + ob.position.z);
      if (ray.ray.intersectPlane(plane, hp)) {
        hp.sub(g);
        hp.x = clamp(hp.x, -6, 6);
        hp.y = clamp(hp.y, -2, 4.5);
        const f = fly[grab.room].v;
        f.set((hp.x - ob.position.x) * 14, (hp.y - ob.position.y) * 14, 0).clampLength(0, 22);
        ob.position.x = hp.x;
        ob.position.y = hp.y;
      }
    }
  };
  const up = (e: PointerEvent) => {
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab;
    grab = null;
    fly[g.room].held = false;
    o.onCursor("");
    if (e.type !== "pointerup") return; // the browser took the pointer away: let go, do nothing
    if (g.p.kind === "throw") {
      if (!g.moved) fly[g.room].v.set(5, 7, 0);
      o.sound.noise({ dur: 0.25, freq: 500, to: 2400, gain: 0.18 });
      return;
    }
    if (g.moved) return;
    if (g.p.kind === "main") punch(g.p.id);
    if (g.p.kind === "pouch") pouch(g.p.id);
    if (g.p.kind === "star") collect(g.p.id);
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);

  let lastStep = 0,
    whoosh = -1,
    px = 0,
    py = 0;
  const frame = (raw: number, dt: number, t: number) => {
    gov.sample(dt);
    if (o.reduced) t = 0;
    const step = o.reduced ? Math.round(raw) : clamp(raw, 0, 11),
      i = Math.min(10, Math.floor(step)),
      f = step - i,
      q = smooth(span(f, 0.24, 0.76));
    near = Math.round(step);
    busy = q > 0.12 && q < 0.88;
    const out = smooth(span(q, 0, 0.42)) * (1 - smooth(span(q, 0.58, 1))),
      side = smooth(span(q, 0.2, 0.8)),
      A = centers[i],
      B = centers[i + 1],
      hz = tall ? 3.9 : 2.6;
    const vel = dt > 0 ? Math.abs(step - lastStep) / dt : 0;
    lastStep = step;
    if (busy && whoosh !== i) {
      whoosh = i;
      o.sound.noise({ dur: 0.45, freq: 300, to: 2600, gain: 0.2, q: 0.6 });
    }
    if (!busy) whoosh = -1;
    const still = busy || o.reduced;
    px = damp(px, still ? 0 : look.x, 4, dt);
    py = damp(py, still ? 0 : look.y, 4, dt);
    // a phone sees more floor: the camera must not go lower there, or it looks out under the frame
    const shot = (j: number) =>
      lerp(SHOTS[i][j], SHOTS[i + 1][j], side) * (1 - out) * (tall ? (j === 1 || j === 3 ? 0 : 0.45) : 1);
    camera.position.set(
      lerp(A.x, B.x, side) + shot(0) + px * 0.35,
      lerp(A.y, B.y, side) + 0.35 + shot(1) + out * 0.9 + py * 0.18,
      hz - shot(2) + out * (tall ? 27 : 23),
    );
    camera.rotation.set(
      -0.012 + shot(3) - py * 0.012,
      shot(4) + px * 0.035 + (B.x - A.x) * out * 0.006 * (0.5 - side) * 2,
      shot(5) + Math.sin(q * Math.PI) * (i % 2 ? 0.13 : -0.13),
    );
    const sgn = (n: number) => (n % 2 ? -1 : 1),
      sx = lerp(sgn(i), sgn(i + 1), side) * (1 - out);
    if (tall) camera.setViewOffset(W, H, 0, (H * 0.245 - (i ? 0 : coverDrop * (1 - side))) * (1 - out), W, H);
    else camera.setViewOffset(W, H, -W * 0.215 * sx, 0, W, H);
    (speed.material as THREE.ShaderMaterial).uniforms.uP.value = o.reduced
      ? 0
      : clamp(out * (0.55 + vel * 0.35));
    speed.visible = out > 0.02;
    k.shared.uT.value = t;
    rooms.forEach((r, n) => {
      const c = centers[n],
        vis =
          q <= 0
            ? n === i
            : q >= 1
              ? n === i + 1
              : Math.abs(c.x - camera.position.x) < 27 && Math.abs(c.y - camera.position.y) < 17;
      r.group.visible = vis;
      if (!vis) return;
      const s = st[n],
        held = grab?.p.kind === "main" && grab.room === n && grab.moved;
      s.hit = damp(s.hit, 0, 3.2, dt);
      const h = Math.min(dt, 0.04);
      if (!held) {
        s.vy += (-s.ry * 34 - s.vy * 4.2) * h;
        s.ry += s.vy * h;
      }
      s.sv += (-s.sq * 210 - s.sv * 9) * h;
      s.sq += s.sv * h;
      s.xv += (-s.x * 90 - s.xv * 7) * h;
      s.x += s.xv * h;
      s.koT -= dt;
      const d = Math.abs(step - n),
        fit = tall ? FIT[n].phone : FIT[n].wide,
        full = fit[2] * (tall || !n ? 1 : slim),
        pop = o.reduced ? full : full * (0.72 + 0.28 * smooth(1 - span(d, 0.1, 0.42))),
        idle = o.reduced ? 0 : Math.sin(t * 2.4 + n) * 0.012;
      r.main.rotation.y = s.ry + (o.reduced ? 0 : Math.sin(t * 0.6 + n) * 0.1) + px * 0.12;
      r.main.position.set(fit[0], FLOOR + fit[1] * (tall ? lift : 1), -7 - s.x);
      const sy = pop * (1 + clamp(s.sq, -0.45, 0.45) + idle);
      r.main.scale.set(pop * (1 - clamp(s.sq, -0.45, 0.45) * 0.6 - idle), sy, pop);
      if (r.ko && r.eyes) {
        const k0 = s.koT > 0;
        r.ko.visible = k0;
        r.eyes.visible = !k0;
        r.main.rotation.z = s.koT > 0.8 ? Math.sin(t * 9) * 0.07 : 0;
      }
      r.tick?.(t, dt, s.hit);
      if (r.ring && r.pouches) {
        const open = r.pouches.findIndex((p) => p.up);
        r.ring.rotation.y = damp(
          r.ring.rotation.y,
          open < 0 ? 0 : (2 - open) * 0.36,
          o.reduced ? 1e3 : 5,
          dt,
        );
      }
      r.pouches?.forEach((p) => {
        p.v += ((p.up - p.toy.userData.y || 0) * 130 - p.v * 9) * h;
        p.toy.userData.y = (p.toy.userData.y ?? 0) + p.v * h;
        const y = Math.max(0, p.toy.userData.y);
        p.toy.position.set(0, 0.05 + y * 1.3, y * 0.45);
        p.toy.scale.setScalar(0.35 + y * 0.95);
        p.toy.rotation.y = Math.sin(t * 1.6) * 0.5 * y;
        p.toy.visible = y > 0.03;
        p.lid.rotation.x = -y * 1.7;
      });
      let j = 0;
      for (const p of r.picks) {
        if (p.kind === "star") {
          p.obj.rotation.y = t * 1.4;
          p.obj.rotation.z = Math.sin(t * 2) * 0.15;
        }
        if (p.kind === "throw") {
          const fl = fly[n],
            home = homes[n][j++];
          if (!fl.held) {
            const ob = p.obj.position;
            fl.v.x += (restX(n, home) - ob.x) * 9 * h;
            fl.v.y += (restY(n, home) - ob.y) * 9 * h;
            fl.v.multiplyScalar(1 - 1.5 * h);
            ob.addScaledVector(fl.v, h);
            if (Math.abs(ob.x) > 6.4) {
              ob.x = Math.sign(ob.x) * 6.4;
              fl.v.x *= -0.75;
            }
            if (ob.y > 4.7 || ob.y < -1.9) {
              ob.y = clamp(ob.y, -1.9, 4.7);
              fl.v.y *= -0.75;
            }
          }
          p.obj.rotation.z = clamp(-fl.v.x * 0.05, -0.8, 0.8) + (o.reduced ? 0 : Math.sin(t * 1.3) * 0.05);
        }
      }
    });
    if (pow.visible) {
      powT += dt;
      const e = powT < 0.3 ? 1.25 * smooth(powT / 0.16) - 0.25 * smooth(span(powT, 0.16, 0.3)) : 1;
      const z = powT > 0.75 ? 1 - smooth(span(powT, 0.75, 0.95)) : 1;
      const s = pow.userData.s * e * z;
      pow.scale.set(s * 1.22, s, 1);
      pow.rotation.z = Math.sin(powT * 26) * 0.09 * (1 - span(powT, 0, 0.5));
      if (powT > 0.95 || busy) pow.visible = false;
    }
    bits.forEach((b) => {
      b.life += dt;
      if (b.life > 1.1) {
        b.m.visible = false;
        return;
      }
      b.m.visible = true;
      b.v.y -= 13 * dt;
      b.m.position.addScaledVector(b.v, dt);
      b.m.rotation.z += dt * 7;
      b.m.scale.setScalar(0.34 * (1 - b.life / 1.1));
    });
    renderer.render(scene, camera);
  };
  rooms.forEach((r) => (r.group.visible = true));
  await warmUp(renderer, scene, camera);
  return {
    frame,
    punch: (i: number) => {
      if (i === 10) {
        const ps = rooms[10].pouches ?? [],
          open = ps.findIndex((p) => p.up);
        pouch((open + 1) % Math.max(1, ps.length));
      } else punch(i);
    },
    pouch,
    collect,
    throwIt: (i: number) => {
      fly[i].v.set(9, 9, 0);
      o.sound.noise({ dur: 0.25, freq: 500, to: 2400, gain: 0.18 });
    },
    /** The reward for all five stars: everybody in one picture, on the roof from the cover. */
    groupPhoto: () => {
      const home = rooms[0].group,
        crew = rooms.slice(5, 10),
        spots = [
          [-3.05, 0, -6.2, 0.52],
          [3.1, 0, -6.2, 0.5],
          [0.25, 1.75, -8.6, 0.78],
          [-1.75, 0.2, -7.6, 0.6],
          [1.85, 0.2, -7.6, 0.56],
        ],
        dpr = renderer.getPixelRatio(),
        dot = k.shared.uDot.value;
      crew.forEach((r, j) => {
        const [x, y, z, s] = spots[j];
        home.add(r.main);
        r.main.position.set(x, FLOOR + y, z);
        r.main.rotation.set(0, -x * 0.09, (j % 2 ? 1 : -1) * 0.05);
        r.main.scale.setScalar(s);
        if (r.ko && r.eyes) {
          r.ko.visible = true;
          r.eyes.visible = false;
        }
      });
      rooms.forEach((r) => (r.group.visible = r === rooms[0]));
      home.visible = true;
      rooms[0].main.position.set(0, FLOOR, -5.6);
      rooms[0].main.rotation.set(0, 0, 0);
      rooms[0].main.scale.setScalar(0.62);
      pow.visible = speed.visible = false;
      renderer.setPixelRatio(1);
      renderer.setSize(1000, 750, false);
      k.shared.uDot.value = 7;
      k.shared.uAspect.value = 4 / 3;
      camera.clearViewOffset();
      camera.aspect = 4 / 3;
      camera.fov = 36;
      camera.position.copy(centers[0]).add(hp.set(0, -0.6, 2.2));
      camera.rotation.set(0.035, 0, -0.02);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const url = canvas.toDataURL("image/jpeg", 0.9);
      // everyone home again; the next frame puts the poses and the camera right
      crew.forEach((r) => r.group.add(r.main));
      renderer.setPixelRatio(dpr);
      k.shared.uDot.value = dot;
      W = 0;
      size();
      return url;
    },
    /** For the tests: how far things have moved, and where on the screen they are. */
    probe: (i: number) => ({
      turn: st[i].ry,
      squash: st[i].sq,
      hits: st[i].n,
      dizzy: st[i].koT > 0,
      open: rooms[i].pouches?.findIndex((p) => p.up) ?? -1,
      balloon: rooms[i].picks.find((p) => p.kind === "throw")?.obj.position.toArray(),
      busy,
    }),
    spot: (i: number, kind: string, id?: number) => {
      const p = rooms[i].picks.find((x) => x.kind === kind && (id === undefined || x.id === id));
      if (!p) return null;
      new THREE.Box3().setFromObject(p.obj).getCenter(v).project(camera);
      return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
    },
    dispose() {
      removeEventListener("resize", place);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      k.dispose();
      renderer.dispose();
    },
  };
}
