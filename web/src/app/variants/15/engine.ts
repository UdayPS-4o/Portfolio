import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span, type createSound } from "../_shared/kit";
import { createReflections, warmUp } from "../_shared/three";
import { COUNT, FIGURES, HI, P, PAINTS, type Figure } from "./figures";
import { createMurals } from "./murals";

/** distance of the drawing plane, step between sweet spots, distance of the wall */
const D = 9,
  L = 13,
  FLOOR = -3.9,
  CEIL = 6.6,
  TURN = 0.61;
const wallAt = (i: number) => (i ? 17.5 : 21);
/** walking to the next picture, turned away from it, or standing right */
export type Aim = "walk" | "away" | "set";
export type Tool = "look" | "throw" | "paint";
type Rect = { x: number; y: number; w: number; h: number };
type Shard = {
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  home: THREE.Vector3;
  top: THREE.Vector3;
  x: number;
  z: number;
  vx: number;
  vz: number;
  spin: number;
  vs: number;
  seed: number;
  paint: { value: THREE.Color };
  mix: { value: number };
  goal: number;
  next: number;
  /** turn about the wire that shows only its edge */ edge: number;
};
type Bay = {
  group: THREE.Group;
  meshes: THREE.Object3D[];
  shards: Shard[];
  wire: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
  flat: { value: number };
  decal: THREE.MeshBasicMaterial | null;
};

export function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    font: string;
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    free: () => Rect;
    onMeter: (v: number, state: Aim) => void;
    say: (s: string) => void;
  },
) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    white = new THREE.Color("#f0f0ed"),
    night = new THREE.Color("#8f909a"),
    air = white.clone();
  scene.background = air;
  const fog = new THREE.Fog(air, 24, 74);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(35, 1, 0.12, 120);
  const env = createReflections(
    renderer,
    (pm) => {
      const r = new THREE.Scene();
      r.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(20, 12, 20),
          new THREE.MeshBasicMaterial({ color: "#c8c9ca", side: THREE.BackSide }),
        ),
      );
      const s = new THREE.Mesh(
        new THREE.BoxGeometry(12, 0.2, 12),
        new THREE.MeshBasicMaterial({ color: "#ffffff" }),
      );
      s.position.y = 5.8;
      r.add(s);
      return pm.fromScene(r, 0.05);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const hemi = new THREE.HemisphereLight("#ffffff", "#d6d8db", 1.15),
    sun = new THREE.DirectionalLight("#ffffff", 1.75);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.03;
  sun.shadow.radius = 1;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 48 });
  scene.add(hemi, sun, sun.target);
  const trash: { dispose(): void }[] = [],
    keep = <T extends { dispose(): void }>(x: T) => {
      trash.push(x);
      return x;
    };

  /* ---- where everything stands ---- */
  const heads = Array.from({ length: COUNT }, (_, i) => (i % 2 ? TURN : -TURN)),
    spots: THREE.Vector3[] = [],
    fwd = heads.map((a) => new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)));
  {
    const p = new THREE.Vector3();
    for (let i = 0; i < COUNT; i++) {
      spots.push(p.clone());
      p.addScaledVector(fwd[i], L);
    }
  }

  const murals = createMurals(spots, heads, D);

  const paper = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    f(c.getContext("2d", { willReadFrequently: true })!);
    return c;
  };
  const tex = (c: HTMLCanvasElement) => {
    const t = keep(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };

  /* ---- the hall ---- */
  const walls: THREE.Group[] = []; // partitions slide out of the floor for their room and sink again behind you
  const buildHall = () => {
    const r = rng(5),
      floor = tex(
        paper(1024, 1024, (g) => {
          g.fillStyle = "#d6d4ce";
          g.fillRect(0, 0, 1024, 1024);
          for (let i = 0; i < 50; i++) {
            const x = r() * 1024,
              y = r() * 1024,
              s = 40 + r() * 150,
              q = g.createRadialGradient(x, y, 0, x, y, s);
            q.addColorStop(0, r() > 0.5 ? "rgba(255,255,255,.05)" : "rgba(70,66,58,.03)");
            q.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = q;
            g.fillRect(x - s, y - s, s * 2, s * 2);
          }
          for (let i = 0; i < 5000; i++) {
            g.fillStyle = r() > 0.5 ? "rgba(255,255,255,.2)" : "rgba(50,48,44,.13)";
            g.fillRect(r() * 1024, r() * 1024, 1.6, 1.6);
          }
          g.fillStyle = "rgba(60,58,52,.34)";
          g.fillRect(0, 0, 1024, 4);
          g.fillRect(0, 0, 4, 1024);
        }),
      );
    floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
    floor.repeat.set(44, 60);
    const f = new THREE.Mesh(
      keep(new THREE.PlaneGeometry(220, 300)),
      murals.coat(
        keep(new THREE.MeshStandardMaterial({ map: floor, roughness: 0.62, envMapIntensity: 0.5 })),
      ),
    );
    f.renderOrder = -2; // the hall first, then the wires, then the shards: see the wires below
    f.rotation.x = -Math.PI / 2;
    f.position.set(0, FLOOR, -60);
    f.receiveShadow = true;
    scene.add(f);
    const box = keep(new THREE.BoxGeometry(1, 1, 1)),
      wm = murals.coat(
        keep(new THREE.MeshStandardMaterial({ color: "#ebebeb", roughness: 0.95, envMapIntensity: 0.4 })),
      ),
      dark = murals.coat(keep(new THREE.MeshStandardMaterial({ color: "#45454a", roughness: 0.7 }))),
      oak = murals.coat(keep(new THREE.MeshStandardMaterial({ color: "#c39a69", roughness: 0.6 }))),
      lamp = keep(new THREE.MeshBasicMaterial({ color: "#ffffff" }));
    const put = (
      g: THREE.Object3D,
      m: THREE.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      cast = true,
    ) => {
      const b = new THREE.Mesh(box, m);
      b.position.set(x, y, z);
      b.scale.set(w, h, d);
      b.receiveShadow = true;
      b.castShadow = cast;
      b.renderOrder = -2;
      g.add(b);
      return b;
    };
    for (let i = 0; i < COUNT; i++) {
      const g = new THREE.Group(),
        z = -wallAt(i);
      g.position.copy(spots[i]);
      g.rotation.y = heads[i];
      scene.add(g);
      const fix = new THREE.Group();
      fix.position.copy(g.position);
      fix.rotation.copy(g.rotation);
      scene.add(fix);
      walls.push(g);
      const cm = keep(new THREE.MeshStandardMaterial({ color: FIGURES[i].color, roughness: 0.9 }));
      put(g, wm, 0, 1.45, z - 0.4, 17, 10.5, 0.8, false);
      put(g, dark, 0, FLOOR + 0.06, z + 0.01, 17, 0.12, 0.1, false); // skirting gap
      put(g, cm, 8.56, 1.45, z - 0.4, 0.12, 10.5, 0.82, false);
      put(g, cm, -8.56, 1.45, z - 0.4, 0.12, 10.5, 0.82, false); // painted wall ends
      const side = i % 2 ? 1 : -1;
      put(g, oak, side * 6.3, FLOOR + 0.62, z + 3.4, 3.4, 0.16, 0.8);
      put(g, dark, side * 6.3 - 1.3, FLOOR + 0.28, z + 3.4, 0.1, 0.55, 0.6);
      put(g, dark, side * 6.3 + 1.3, FLOOR + 0.28, z + 3.4, 0.1, 0.55, 0.6); // bench
      for (const x of [-4.4, 0, 4.4]) put(fix, lamp, x, CEIL + 0.1, -9, 0.22, 0.08, 9, false); // light lines
      // the mark on the floor where you have to stand
      const mark = put(fix, cm, 0, FLOOR + 0.012, 0, 1.1, 0.02, 0.16, false),
        m2 = put(fix, cm, 0, FLOOR + 0.013, 0, 0.16, 0.02, 1.1, false);
      mark.rotation.y = m2.rotation.y = Math.PI / 4;
      if (!i) put(fix, wm, 0, 1.45, 7, 26, 10.5, 0.8, false);
    }
  };

  /* ---- cutting a drawing into shards ---- */
  const patch = (m: THREE.Material, u: Record<string, { value: unknown }>, depth: boolean, back: boolean) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace(
        "void main() {",
        "attribute vec3 proj; varying vec3 vProj;\nvoid main() { vProj = proj;",
      );
      s.fragmentShader = s.fragmentShader
        .replace(
          "void main() {",
          "varying vec3 vProj; uniform vec3 uPaint; uniform float uMix; uniform float uFlat;\nvoid main() {",
        )
        .replace(
          "#include <map_fragment>",
          `vec4 pic = texture2D(map, vProj.xy / vProj.z); ${depth ? "" : "pic.rgb /= max(pic.a, 0.02); pic.a = clamp((pic.a - 0.5) / max(fwidth(pic.a), 0.001) + 0.5, 0.0, 1.0);"} diffuseColor *= pic;${depth ? "" : ` diffuseColor.rgb = mix(diffuseColor.rgb, uPaint, uMix);${back ? "" : " if (!gl_FrontFacing) diffuseColor.rgb = vec3(0.8, 0.79, 0.76);"}`}`,
        );
      if (!depth)
        s.fragmentShader = s.fragmentShader.replace(
          "#include <opaque_fragment>",
          "outgoingLight = mix(outgoingLight, diffuseColor.rgb, uFlat);\n#include <opaque_fragment>",
        );
    };
    m.customProgramCacheKey = () => `v15-${depth}-${back}`;
  };
  const buildFigure = (fig: Figure, seed: number, near: number, far: number, dist: number, back = false) => {
    const r = rng(seed),
      { w, h } = fig,
      art = paper(w, h, (g) => fig.draw(g, o.font)),
      map = tex(art),
      sw = Math.ceil(w / 10),
      sh = Math.ceil(h / 10);
    map.premultiplyAlpha = true;
    const data = paper(sw, sh, (g) => g.drawImage(art, 0, 0, sw, sh))
        .getContext("2d")!
        .getImageData(0, 0, sw, sh).data,
      solid = (x: number, y: number) =>
        data[(clamp(Math.floor(y / 10), 0, sh - 1) * sw + clamp(Math.floor(x / 10), 0, sw - 1)) * 4 + 3] > 40;
    const cells: number[][] = [],
      { nx, ny, kind } = fig.cut;
    if (kind === "tri") {
      const pt = (i: number, j: number) => pts[j * (nx + 1) + i],
        pts: [number, number][] = [];
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++)
          pts.push([
            (i + (i && i < nx ? (r() - 0.5) * 0.66 : 0)) * (w / nx),
            (j + (j && j < ny ? (r() - 0.5) * 0.66 : 0)) * (h / ny),
          ]);
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const a = pt(i, j),
            b = pt(i + 1, j),
            c = pt(i + 1, j + 1),
            d = pt(i, j + 1);
          if (r() > 0.5) cells.push([...a, ...b, ...c], [...a, ...c, ...d]);
          else cells.push([...a, ...b, ...d], [...b, ...c, ...d]);
        }
    } else
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          const x = (i * w) / nx,
            X = ((i + 1) * w) / nx,
            y = (j * h) / ny,
            Y = ((j + 1) * h) / ny;
          cells.push([x, y, X, y, X, Y, x, Y]);
        }
    const flat = { value: 0 },
      group = new THREE.Group(),
      shards: Shard[] = [],
      k = fig.size / w;
    for (const c of cells) {
      const n = c.length / 2;
      let hit = 0;
      for (let a = 0; a <= 8; a++)
        for (let b = 0; b <= 8; b++) {
          const u = a / 8,
            v = b / 8;
          let x: number, y: number;
          if (n === 3) {
            if (u + v > 1) continue;
            x = c[0] + (c[2] - c[0]) * u + (c[4] - c[0]) * v;
            y = c[1] + (c[3] - c[1]) * u + (c[5] - c[1]) * v;
          } else {
            x = lerp(c[0], c[2], u);
            y = lerp(c[1], c[5], v);
          }
          if (solid(x, y)) hit++;
        }
      if (hit < 2) continue;
      let cx = 0,
        cy = 0;
      for (let i = 0; i < n; i++) {
        cx += c[i * 2] / n;
        cy += c[i * 2 + 1] / n;
      }
      // on a plane, 1/depth changes evenly across the picture: that keeps every shard flat and still exact
      const t0 = lerp(near, far, Math.pow(r(), 0.9)),
        ta = (r() - 0.5) * 0.15,
        tb = kind === "tri" ? (r() - 0.5) * 0.15 : 0,
        pos: number[] = [],
        proj: number[] = [],
        P3: THREE.Vector3[] = [],
        home = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const x = c[i * 2],
          y = c[i * 2 + 1],
          t = t0 / (1 + ta * (x - cx) * k + tb * (cy - y) * k),
          v = new THREE.Vector3(((x - w / 2) * k * t) / dist, ((h / 2 - y) * k * t) / dist, -t);
        P3.push(v);
        home.addScaledVector(v, 1 / n);
        proj.push((x / w) * t, (1 - y / h) * t, t);
      }
      for (const v of P3) pos.push(v.x - home.x, v.y - home.y, v.z - home.z);
      const g = keep(new THREE.BufferGeometry());
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("proj", new THREE.Float32BufferAttribute(proj, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(n * 2).fill(0), 2));
      g.setIndex(n === 3 ? [0, 2, 1] : [0, 2, 1, 0, 3, 2]);
      g.computeVertexNormals();
      const paint = { value: new THREE.Color(P.cobalt) },
        mix = { value: 0 },
        u = { uPaint: paint, uMix: mix, uFlat: flat };
      const mat = keep(
        new THREE.MeshStandardMaterial({
          map,
          alphaTest: 0.02,
          // the drawn edges are smoothed like the cut ones, and the canvas itself stays solid
          alphaToCoverage: true,
          blending: THREE.CustomBlending,
          blendSrc: THREE.OneFactor,
          blendDst: THREE.ZeroFactor,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneFactor,
          roughness: 0.88,
          envMapIntensity: 0.7,
          side: back ? THREE.FrontSide : THREE.DoubleSide,
        }),
      );
      patch(mat, u, false, back);
      const mesh = new THREE.Mesh(g, mat);
      mesh.position.copy(home);
      mesh.castShadow = !back;
      mesh.receiveShadow = !back;
      if (!back) {
        const dm = keep(
          new THREE.MeshDepthMaterial({
            depthPacking: THREE.RGBADepthPacking,
            map,
            alphaTest: 0.5,
            side: THREE.DoubleSide,
          }),
        );
        patch(dm, u, true, false);
        mesh.customDepthMaterial = dm;
      }
      const nrm = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, 0),
        A = nrm.x * home.x + nrm.z * home.z,
        B = nrm.z * home.x - nrm.x * home.z,
        mid = Math.atan2(B, A),
        half = Math.acos(clamp((-nrm.y * home.y) / Math.hypot(A, B), -1, 1));
      const wrap = (x: number) => Math.atan2(Math.sin(x), Math.cos(x)),
        e1 = wrap(mid + half),
        e2 = wrap(mid - half),
        edge = Math.abs(e1) < Math.abs(e2) ? e1 : e2;
      const top = P3.reduce((a, b) => (b.y > a.y ? b : a))
        .clone()
        .sub(home);
      group.add(mesh);
      shards.push({
        mesh,
        home,
        top,
        x: 0,
        z: 0,
        vx: 0,
        vz: 0,
        spin: 0,
        vs: 0,
        seed: r(),
        paint,
        mix,
        goal: 0,
        next: 0,
        edge,
      });
      mesh.userData.shard = shards.length - 1;
    }
    const wg = keep(new THREE.BufferGeometry());
    wg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(shards.length * 6), 3));
    const wire = new THREE.LineSegments(
      wg,
      // drawn after the hall and before every shard, so a wire never crosses in front of a picture
      keep(
        new THREE.LineBasicMaterial({
          color: "#5a5a60",
          opacity: 0.17,
          blending: THREE.CustomBlending,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneFactor, // the canvas itself stays solid
          depthWrite: false,
        }),
      ),
    );
    wire.renderOrder = -1;
    wire.frustumCulled = false;
    if (!back) group.add(wire);
    return { group, meshes: shards.map((s) => s.mesh), shards, wire, flat, decal: null } as Bay;
  };
  const bays: Bay[] = [];
  let hi: Bay | null = null;
  const addBay = (i: number) => {
    const b = buildFigure(FIGURES[i], 100 + i * 7, 5.4, 12.6, D);
    b.group.position.copy(spots[i]);
    b.group.rotation.y = heads[i];
    scene.add(b.group);
    const m = FIGURES[i].shadow,
      t = tex(
        paper(1024, 640, (g) => {
          g.filter = "blur(3px)";
          g.fillStyle = "#23232b";
          g.textAlign = "center";
          g.font = `900 430px ${o.font}`;
          const q = Math.min(1, 940 / g.measureText(m.value).width);
          g.save();
          g.translate(512, 420);
          g.scale(q, 1);
          g.fillText(m.value, 0, 0);
          g.restore();
          g.font = `800 82px ${o.font}`;
          const z = Math.min(1, 980 / g.measureText(m.label).width);
          g.translate(512, 560);
          g.scale(z, z);
          g.fillText(m.label, 0, 0);
        }),
      );
    b.decal = keep(new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false }));
    const pl = new THREE.Mesh(keep(new THREE.PlaneGeometry(12, 7.5)), b.decal);
    pl.position.set(0, 0.2, -wallAt(i) + 0.06);
    b.group.add(pl);
    bays[i] = b;
  };

  /* ---- state ---- */
  let W = 1,
    H = 1,
    free: Rect = { x: 0, y: 0, w: 1, h: 1 },
    step = 0,
    cur = 0,
    yaw = o.reduced ? 0 : 1.05,
    pitch = 0,
    tYaw = 0,
    tPitch = 0,
    held = false,
    dark = 0,
    lights = true,
    snapped = true,
    hiSeen = false,
    meter = -1,
    told: Aim | null = null,
    tool: Tool = "look",
    intro = !o.reduced,
    dead = false,
    paintIx = 0,
    bloom = o.reduced ? 1 : 0, // the first shape spreads while the first picture closes
    leanX = 0,
    leanY = 0,
    tLeanX = 0,
    tLeanY = 0,
    still = 0;
  const v = new THREE.Vector3(),
    c0 = new THREE.Vector3(),
    pos = new THREE.Vector3(),
    q = new THREE.Quaternion(),
    qa = new THREE.Quaternion(),
    qb = new THREE.Quaternion(),
    e = new THREE.Euler(0, 0, 0, "YXZ"),
    up = new THREE.Vector3(0, 1, 0),
    ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(W, H, false);
    },
    { max: 1.75, min: 0.7 },
  );
  const size = () => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    free = o.free();
    if (w === W && Math.abs(h - H) < 120 && matchMedia("(pointer: coarse)").matches) return;
    W = w;
    H = h;
    renderer.setSize(W, H, false);
  };
  size();
  addEventListener("resize", size);
  const focal = (i: number) => {
    const f = FIGURES[i],
      a = f.size,
      b = (f.size * f.h) / f.w;
    return Math.min(free.w / a, free.h / b) * D;
  };

  const shove = (s: Shard, x: number, z: number, spin: number) => {
    s.vx += x;
    s.vz += z;
    s.vs += spin;
    o.sound.tone(240 + s.seed * 500, { dur: 0.5, type: "triangle", gain: 0.13 });
  };
  const act = (s: Shard, x: number, z: number) => {
    if (tool === "paint") {
      s.next = paintIx;
      s.paint.value.set(PAINTS[s.next]);
      s.mix.value = 0.02;
      s.goal = 1;
      paintIx = (paintIx + 1) % 5;
      shove(s, x * 0.25, z * 0.25 - 0.8, 1);
      o.sound.noise({ freq: 900, dur: 0.16, gain: 0.16 });
    } else {
      shove(s, x, z, (s.seed - 0.5) * 16);
      // it takes the air with it: the shards around it swing too
      for (const near of bays[cur].shards) {
        const gap = Math.hypot(near.home.x - s.home.x, near.home.y - s.home.y),
          pull = near === s ? 0 : 0.5 * (1 - span(gap, 0.3, 2.4));
        near.vx += x * pull * (0.6 + near.seed * 0.8);
        near.vz += z * pull;
        near.vs += (near.seed - 0.5) * 9 * pull;
      }
    }
  };
  const pick = (px: number, py: number) => {
    const b = canvas.getBoundingClientRect();
    ndc.set(((px - b.left) / W) * 2 - 1, 1 - ((py - b.top) / H) * 2);
    ray.setFromCamera(ndc, camera);
    const h = bays[cur] && ray.intersectObjects(bays[cur].meshes, false)[0];
    return h ? bays[cur].shards[h.object.userData.shard as number] : null;
  };
  let id = -1,
    sx = 0,
    sy = 0,
    lx = 0,
    ly = 0,
    vx = 0,
    vy = 0,
    moved = 0,
    grabbed: Shard | null = null;
  const down = (ev: PointerEvent) => {
    if (id >= 0 || ev.button || ev.ctrlKey || !ev.isPrimary) return;
    id = ev.pointerId;
    sx = lx = ev.clientX;
    sy = ly = ev.clientY;
    moved = vx = vy = 0;
    intro = false;
    grabbed = tool === "look" ? null : pick(ev.clientX, ev.clientY);
    held = true;
    try {
      canvas.setPointerCapture(id);
    } catch {
      /* gone */
    }
  };
  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== id) {
      if (id < 0 && ev.pointerType === "mouse" && !o.reduced) {
        // leaning a little with the mouse opens the cracks; hold still and the picture closes again
        tLeanX = (ev.clientX / W - 0.5) * 0.11;
        tLeanY = (ev.clientY / H - 0.5) * 0.06;
        still = 0;
      }
      if (ev.pointerType === "mouse" && tool !== "look")
        canvas.style.cursor = pick(ev.clientX, ev.clientY) ? "pointer" : "grab";
      return;
    }
    const dx = ev.clientX - lx,
      dy = ev.clientY - ly;
    lx = ev.clientX;
    ly = ev.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    vx = lerp(vx, dx, 0.5);
    vy = lerp(vy, dy, 0.5);
    if (grabbed) {
      grabbed.x += (dx / W) * 7;
      grabbed.z += (dy / H) * 6;
      return;
    }
    tYaw -= (dx / Math.min(W, 900)) * 3.2;
    if (cur) tYaw = clamp(tYaw, -1, 1);
    else tYaw = clamp(tYaw, -Math.PI - 0.3, Math.PI + 0.3);
    tPitch = clamp(tPitch + (dy / H) * 0.9, -0.2, 0.32);
    snapped = false; // let go close to the spot and it slips back into place
  };
  const release = (ev: PointerEvent) => {
    if (ev.pointerId !== id) return;
    id = -1;
    held = false;
    const g = grabbed;
    grabbed = null;
    if (ev.type !== "pointerup") {
      if (g) g.vx = g.vz = 0;
      return;
    }
    if (g)
      act(
        g,
        moved < 8 ? (g.seed - 0.5) * 5 : clamp(vx * 0.55, -9, 9),
        moved < 8 ? -5 : clamp(vy * 0.55, -9, 9) - 1,
      );
    else if (moved < 8) {
      const s = pick(ev.clientX, ev.clientY);
      if (s) shove(s, (s.seed - 0.5) * 4, -4, 5);
    }
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);

  /* ---- every frame ---- */
  const PART = 4.7; // shards nearer to the visitor than this swing aside; at a sweet spot the nearest hangs at 5.4
  const animate = (b: Bay, d: number, dt: number) => {
    const live = Math.abs(d) < 0.985;
    b.group.visible = live;
    if (!live) return;
    const turn = smooth(dark),
      a = b.wire.geometry.attributes.position as THREE.BufferAttribute,
      { position: at, rotation } = b.group,
      cos = Math.cos(rotation.y),
      sin = Math.sin(rotation.y),
      wx = pos.x - at.x,
      wz = pos.z - at.z,
      ex = wx * cos - wz * sin,
      ey = pos.y - at.y,
      ez = wx * sin + wz * cos; // the visitor, seen from this room
    for (let i = 0; i < b.shards.length; i++) {
      const s = b.shards[i];
      if (s !== grabbed) {
        s.vx += (-26 * s.x - 1.1 * s.vx) * dt;
        s.vz += (-26 * s.z - 1.1 * s.vz) * dt;
        s.x += s.vx * dt;
        s.z += s.vz * dt;
      }
      s.vs += (-9 * s.spin - 1.6 * s.vs) * dt;
      s.spin += s.vs * dt;
      if (s.goal) s.mix.value = damp(s.mix.value, 1, 7, dt);
      const inn =
          d < 0
            ? smooth(span(d, -0.95 + s.seed * 0.3, -0.42 + s.seed * 0.3))
            : 1 - smooth(span(d, 0.62 + s.seed * 0.18, 0.96)),
        up1 = 1 - inn,
        m = s.mesh;
      m.position.set(s.home.x + s.x, s.home.y + up1 * 11 + (s.x * s.x + s.z * s.z) * 0.08, s.home.z + s.z);
      m.rotation.set(s.z * 0.13, s.spin + s.edge * turn + up1 * (3 + s.seed * 5), -s.x * 0.13);
      const ox = m.position.x - ex,
        oy = m.position.y - ey,
        gap = Math.hypot(ox, oy, m.position.z - ez);
      if (gap < PART) {
        const far = Math.hypot(ox, oy) || 1,
          push = (PART - gap) * 0.95;
        m.position.x += (ox / far) * push;
        m.position.y += (oy / far) * push * 0.6;
      }
      v.copy(s.top).applyEuler(m.rotation).add(m.position);
      a.setXYZ(i * 2, v.x, v.y, v.z);
      a.setXYZ(i * 2 + 1, m.position.x * 0.3 + s.home.x * 0.7, CEIL + 8, s.home.z);
    }
    a.needsUpdate = true;
    if (b.decal) b.decal.opacity = smooth(span(dark, 0.35, 1)) * 0.86;
  };
  let fpx = 1,
    trip = 0;
  const place = (st: number) => {
    const i = Math.min(COUNT - 2, Math.floor(st)),
      f = st - i,
      k = f * f * (3 - 2 * f),
      A = spots[i],
      B = spots[i + 1],
      T = L * 0.95,
      f2 = f * f,
      f3 = f2 * f;
    pos
      .copy(A)
      .multiplyScalar(2 * f3 - 3 * f2 + 1)
      .addScaledVector(fwd[i], T * (f3 - 2 * f2 + f))
      .addScaledVector(B, -2 * f3 + 3 * f2)
      .addScaledVector(fwd[i + 1], T * (f3 - f2));
    pos.y += Math.sin(f * Math.PI) * 0.5;
    qa.setFromAxisAngle(up, heads[i]);
    qb.setFromAxisAngle(up, heads[i + 1]);
    q.slerpQuaternions(qa, qb, smooth(span(f, 0.2, 0.96)));
    trip = Math.sin(f * Math.PI);
    fpx = lerp(focal(i), focal(i + 1), k) * (1 - 0.3 * trip);
  };
  const frame = (st: number, dt: number) => {
    if (dead) return;
    gov.sample(dt || 1 / 60);
    step = st;
    const n = Math.round(st);
    if (n !== cur) {
      cur = n;
      tYaw = tPitch = 0;
      snapped = true;
      grabbed = null;
    }
    const off = Math.abs(st - cur);
    if (off > 0.03 && !held) {
      tYaw = tPitch = 0;
    }
    if (!held && !snapped) {
      if (Math.abs(tYaw) < 0.12) {
        if (Math.abs(tYaw) > 0.02) {
          // a finger that only scrolled the page makes no sound
          o.sound.tone(660, { dur: 0.3, gain: 0.2 });
          o.sound.tone(990, { dur: 0.5, gain: 0.16, delay: 0.07 });
        }
        tYaw = tPitch = 0;
        snapped = true;
      } else if (Math.PI - Math.abs(tYaw) < 0.28 && !cur) {
        tYaw = Math.sign(tYaw) * Math.PI;
        tPitch = 0;
      }
    }
    if (o.reduced) {
      yaw = tYaw;
      pitch = tPitch;
    } else {
      const l = intro ? 2.3 : held ? 14 : 4.5;
      yaw = damp(yaw, tYaw, l, dt);
      pitch = damp(pitch, tPitch, l, dt);
    }
    if (Math.abs(yaw - tYaw) < 0.012 && !held) {
      yaw = tYaw;
      intro = false;
    }
    dark = o.reduced ? (lights ? 0 : 1) : clamp(dark + (lights ? -dt : dt) * 1.25);
    still += dt;
    if (still > 0.7 || held || off > 0.03) tLeanX = tLeanY = 0;
    leanX = Math.abs(leanX - tLeanX) < 2e-4 ? tLeanX : damp(leanX, tLeanX, tLeanX ? 5 : 3.4, dt);
    leanY = Math.abs(leanY - tLeanY) < 2e-4 ? tLeanY : damp(leanY, tLeanY, tLeanY ? 5 : 3.4, dt);
    place(st);
    const turned = Math.abs(yaw) / Math.PI,
      ry = yaw + leanX,
      rx = pitch + leanY;
    if (ry || rx) {
      c0.set(0, 0, -D).applyQuaternion(q).add(pos);
      e.set(-rx, ry, 0);
      q.multiply(qa.setFromEuler(e));
      pos
        .set(0, 0, lerp(D, 7.6, turned))
        .applyQuaternion(q)
        .add(c0);
      pos.y = Math.max(pos.y, FLOOR + 0.7);
    }
    camera.position.copy(pos);
    camera.quaternion.copy(q);
    camera.aspect = W / H;
    camera.fov = (2 * Math.atan(H / 2 / fpx) * 180) / Math.PI;
    const sh = 1 - 0.55 * trip;
    camera.setViewOffset(W, H, (W / 2 - free.x - free.w / 2) * sh, (H / 2 - free.y - free.h / 2) * sh, W, H);
    // paint goes flat the moment the picture locks
    const near = Math.max(0, 1 - (off * 9 + Math.abs(ry) * 1.4 + Math.abs(rx) * 1.4)),
      lock = smooth(span(near, 0.86, 1));
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i],
        d = st - i,
        sunk = d < 0 ? 1 - smooth(span(d, -0.92, -0.4)) : smooth(span(d, 0.45, 0.85));
      w.visible = sunk < 0.999;
      w.position.y = -sunk * 11;
    }
    bloom = Math.min(1, bloom + dt / 1.5);
    murals.update(st, dark, bloom);
    for (let i = 0; i < COUNT; i++) {
      const b = bays[i];
      if (!b) continue;
      const d = st - i;
      b.flat.value = Math.abs(d) < 0.5 ? lock * 0.6 * (1 - dark) : 0;
      b.wire.material.opacity = Math.abs(d) < 0.5 ? 0.17 - 0.08 * lock : 0.17;
      animate(b, d, dt);
    }
    if (hi) {
      hi.group.visible = cur === 0 && Math.abs(yaw) > 1.7;
      hi.flat.value = 0.6;
    }
    const hiNow = !cur && Math.abs(Math.abs(yaw) - Math.PI) < 0.1;
    if (hiNow && !hiSeen) {
      hiSeen = true;
      o.say("hi. You found the spot nobody marked.");
      o.sound.tone(523, { dur: 0.3 });
      o.sound.tone(784, { dur: 0.6, delay: 0.15 });
    }
    if (!hiNow) hiSeen = false;
    const mt = Math.round((hiNow ? 1 : near) * 100),
      aim: Aim = off > 0.03 ? "walk" : Math.abs(tYaw) > 0.1 ? "away" : "set";
    if (mt !== meter || aim !== told) {
      meter = mt;
      told = aim;
      o.onMeter(mt, aim);
    }
    const near1 = Math.min(COUNT - 1, Math.floor(st + 0.45));
    v.set(-3.2, 4.6, 3.5).applyAxisAngle(up, heads[near1]).add(spots[near1]);
    sun.position.copy(v);
    sun.target.position.copy(spots[near1]).addScaledVector(fwd[near1], 12);
    sun.target.position.y = -0.6;
    hemi.intensity = lerp(1.15, 0.62, dark);
    sun.intensity = lerp(1.75, 0.7, dark);
    air.copy(white).lerp(night, dark * 0.8);
    fog.color.copy(air);
    renderer.render(scene, camera);
  };

  const pause = () => new Promise<void>((r) => setTimeout(r, 0));
  const ready = (async () => {
    buildHall();
    await pause();
    for (let i = 0; i < COUNT; i++) {
      if (dead) return;
      addBay(i);
      await pause();
    }
    hi = buildFigure(HI, 77, 2.3, 3.7, 7.6, true);
    hi.group.position.copy(spots[0]).addScaledVector(fwd[0], D + 7.6);
    hi.group.rotation.y = heads[0] + Math.PI;
    scene.add(hi.group);
    camera.position.copy(spots[0]);
    await warmUp(renderer, scene, camera, 4000);
  })();
  return {
    ready,
    frame,
    size,
    tool(t: Tool) {
      tool = t;
      canvas.style.cursor = t === "look" ? "grab" : "pointer";
    },
    /** the same thing a pointer does, for keyboards */
    poke() {
      const b = bays[cur];
      if (!b) return;
      intro = false;
      if (tool === "look") {
        snapped = false;
        tYaw = tYaw > 0.3 ? -0.7 : 0.7;
        return;
      }
      for (let i = 0; i < 6; i++) {
        const s = b.shards[Math.floor(Math.random() * b.shards.length)];
        act(s, (Math.random() - 0.5) * 9, -4 - Math.random() * 4);
      }
    },
    align() {
      intro = false;
      tYaw = tPitch = 0;
      snapped = true;
    },
    hi() {
      intro = false;
      snapped = false;
      tYaw = Math.PI;
      tPitch = 0;
    },
    light(on: boolean) {
      lights = on;
      o.sound.noise({ freq: 2400, dur: 0.05, gain: 0.3 });
    },
    dispose() {
      dead = true;
      removeEventListener("resize", size);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", release);
      canvas.removeEventListener("lostpointercapture", release);
      trash.forEach((x) => x.dispose());
      env.dispose();
      renderer.dispose();
    },
  };
}
export type Engine = ReturnType<typeof createEngine>;
