import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span, type createSound } from "../_shared/kit";
import { warmUp } from "../_shared/three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ROLES, SKILLS, PERSON } from "../_shared/content";

type Opts = {
  fonts: [string, string];
  reduced: boolean;
  sound: ReturnType<typeof createSound>;
  say: (m: string) => void;
  years: { year: number; text: string }[];
  onAcorn: (n: number) => void;
};
export type Engine = Awaited<ReturnType<typeof createEngine>>;

const Y = [-3.3, 10, 21, 32, 43, 54, 62, 70, 78, 86, 97, 111];
// how far the camera stands to the side and steps in at each stop, so no two hollows are seen the same way
const YAW = [0, 0, 0.05, -0.06, 0.05, -0.17, 0.15, -0.14, 0.17, -0.16, 0, 0],
  // on phones the view tips up a little where the menu button would cover something
  TIP = [0, 0, 0, 0, 0.35, 0, 0, 0, 0, 0, 0.95, 0.75],
  NEARER = [0, 0, 0, 0, 0, 1.6, 0.2, 0.9, 0.2, 1.6, 0, 0];
const N = Y.length,
  TURN = 0.85,
  TOP = 108;
const rough = (y: number) =>
  lerp(5, 3.3, clamp(y / 90)) - 1.7 * smooth(span(y, 90, TOP)) + 2.6 * Math.exp(-Math.max(y, 0) / 2.6);
const at = (arr: number[], s: number) => {
  const i = Math.min(N - 2, Math.floor(s));
  return lerp(arr[i], arr[i + 1], s - i);
};
const C = (h: string) => new THREE.Color(h);
// one entry per season: height, sky top, horizon, leaves
const SEASONS = [
  { y: -4, top: C("#c98f98"), low: C("#f3d3c6"), page: "#fbeee9" },
  { y: 12, top: C("#cf9fa8"), low: C("#f7ddd0"), page: "#fbf0ea" },
  { y: 28, top: C("#a9cdd6"), low: C("#f3e3d4"), page: "#f4f7e8" },
  { y: 50, top: C("#7dbcdc"), low: C("#dcefe6"), page: "#eff6e4" },
  { y: 82, top: C("#69afdd"), low: C("#f2ead0"), page: "#fbf3da" },
  { y: 112, top: C("#6fb0dd"), low: C("#ffd2a4"), page: "#fff0d6" },
];
// toadstools in the soil: x, y, size
const TOADS: [number, number, number][] = [
  [-3.55, -7.55, 1.1],
  [-3.05, -7.65, 0.75],
  [-2.6, -7.5, 0.9],
  [5.2, -6.6, 1.15],
  [5.75, -6.75, 0.8],
  [4.75, -6.8, 0.65],
  [2.7, -7.7, 0.8],
  [3.15, -7.6, 1],
  [6.35, -4.35, 0.8],
];
const LEAF: [number, string[]][] = [
  [0, ["#e8e4de", "#cdb9a5"]],
  [14, ["#f3b9c4", "#f8d5d8", "#b5cf7a", "#e79fb0"]],
  [34, ["#8db255", "#a9c868", "#739a45", "#c4d67e"]],
  [60, ["#7fa84c", "#8db255", "#5f8a3f", "#b3c55c"]],
  [84, ["#e6a93c", "#d9822b", "#c4b04a", "#f0c55a"]],
  [104, ["#e0852b", "#c9562c", "#f0b43e", "#e8a035"]],
];

export async function createEngine(canvas: HTMLCanvasElement, o: Opts) {
  const R = rng(16),
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(38, 1, 0.5, 260);
  scene.fog = new THREE.Fog("#f3d3c6", 24, 105);
  const hemi = new THREE.HemisphereLight("#fff6ea", "#9b8466", 1.9),
    sun = new THREE.DirectionalLight("#fff0d2", 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.002;
  sun.shadow.normalBias = 0.08;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
  scene.add(hemi, sun, sun.target);
  const breath = () => new Promise<void>((r) => setTimeout(r, 0));

  /* ------------------------------------------------------------ helpers --- */
  const mats = new Map<string, THREE.MeshLambertMaterial>();
  const M = (c: string, glow = 0) => {
    const k = c + glow;
    let m = mats.get(k);
    if (!m)
      mats.set(k, (m = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: glow })));
    return m;
  };
  const put = (
    p: THREE.Object3D,
    g: THREE.BufferGeometry,
    m: THREE.Material | string,
    x = 0,
    y = 0,
    z = 0,
    sx = 1,
    sy = sx,
    sz = sx,
  ) => {
    const q = new THREE.Mesh(g, typeof m === "string" ? M(m) : m);
    q.position.set(x, y, z);
    q.scale.set(sx, sy, sz);
    q.castShadow = q.receiveShadow = true;
    p.add(q);
    return q;
  };
  const box = new THREE.BoxGeometry(1, 1, 1),
    ball = new THREE.SphereGeometry(1, 20, 14),
    cyl = new THREE.CylinderGeometry(1, 1, 1, 20),
    cone = new THREE.ConeGeometry(1, 1, 20),
    ico = new THREE.IcosahedronGeometry(1, 2),
    pyr = new THREE.ConeGeometry(1, 1, 4);
  /** Many copies of one shape in a single draw call. Each entry places the shared helper object. */
  const many = (
    p: THREE.Object3D,
    g: THREE.BufferGeometry,
    m: THREE.Material | string,
    n: number,
    f: (d: THREE.Object3D, i: number) => string | void,
  ) => {
    const im = new THREE.InstancedMesh(g, typeof m === "string" ? M(m) : m, n),
      d = new THREE.Object3D(),
      c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const tint = f(d, i);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
      if (tint) im.setColorAt(i, c.set(tint));
    }
    im.castShadow = im.receiveShadow = true;
    p.add(im);
    return im;
  };
  const V = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
  const tube = (pts: THREE.Vector3[], r0: number, r1: number, seg = 28, rad = 9, wob = 0.12) => {
    const c = new THREE.CatmullRomCurve3(pts),
      g = new THREE.TubeGeometry(c, seg, 1, rad),
      p = g.attributes.position as THREE.BufferAttribute,
      v = new THREE.Vector3(),
      q = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) {
      c.getPointAt(i / seg, q);
      const r = lerp(r0, r1, i / seg);
      for (let j = 0; j <= rad; j++) {
        const k = i * (rad + 1) + j;
        v.fromBufferAttribute(p, k)
          .sub(q)
          .multiplyScalar(r * (1 + wob * Math.sin(j * 2.8 + i * 0.7) * (j === rad ? 0 : 1)));
        if (j === rad) v.fromBufferAttribute(p, k - rad).sub(q);
        p.setXYZ(k, q.x + v.x, q.y + v.y, q.z + v.z);
      }
    }
    g.computeVertexNormals();
    return g;
  };
  const paint = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    f(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const [goudy, karla] = o.fonts;

  /* ---------------------------------------------------------------- sky --- */
  const skyU = {
    top: { value: C("#c98f98") },
    low: { value: C("#f3d3c6") },
    t: { value: 0 },
    sunD: { value: new THREE.Vector3(0, 0, 1) },
    sunK: { value: 0 },
  };
  {
    // the low sun stands behind the nest, seen from the last stop
    const a = 11 * TURN;
    skyU.sunD.value.set(-Math.sin(a), -0.085, -Math.cos(a)).normalize();
  }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(200, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyU,
      vertexShader:
        "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 d;uniform vec3 top,low,sunD;uniform float t,sunK;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){vec3 q=normalize(d);float a=smoothstep(-.05,.55,q.y);vec3 c=mix(low,top,a);vec2 u=vec2(atan(q.x,q.z)*3.,q.y*9.);float f=n(u+t*.01)*.55+n(u*2.3)*.28+n(u*5.)*.17;c=mix(c,vec3(1.,.985,.96),smoothstep(.5,.78,f)*.62*smoothstep(-.2,.1,q.y));float m=dot(q,sunD);c=mix(c,vec3(1.,.72,.34),smoothstep(.8,.985,m)*.5*sunK);c=mix(c,vec3(1.,.93,.66),smoothstep(.9712,.9726,m)*sunK);gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
    }),
  );
  sky.renderOrder = -1;
  sky.frustumCulled = false;
  scene.add(sky);

  /* -------------------------------------------------------------- trunk --- */
  const barkTex = paint(512, 512, (g) => {
    g.fillStyle = "#b9a48d";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const x = R() * 512,
        y = R() * 512,
        l = 40 + R() * 170,
        w = 1 + R() * 7;
      g.strokeStyle =
        R() < 0.55 ? `rgba(70,46,30,${0.12 + R() * 0.3})` : `rgba(255,236,208,${0.1 + R() * 0.25})`;
      g.lineWidth = w;
      g.lineCap = "round";
      for (const dx of [-512, 0, 512])
        for (const dy of [-512, 0]) {
          g.beginPath();
          g.moveTo(x + dx, y + dy);
          g.bezierCurveTo(
            x + dx + 12,
            y + dy + l * 0.3,
            x + dx - 14,
            y + dy + l * 0.6,
            x + dx + 5,
            y + dy + l,
          );
          g.stroke();
        }
    }
  });
  barkTex.wrapS = barkTex.wrapT = THREE.RepeatWrapping;
  const barkMat = new THREE.MeshLambertMaterial({ map: barkTex, vertexColors: true }),
    barkPlain = new THREE.MeshLambertMaterial({ map: barkTex, color: "#b28a66" });
  const HW = 2.15,
    HH = 2.4;
  {
    const seg = 110,
      rows = 380,
      y0 = -1.5,
      pos: number[] = [],
      col: number[] = [],
      uv: number[] = [],
      idx: number[] = [],
      c = new THREE.Color(),
      bark = C("#a5764f"),
      dark = C("#6b4a2f"),
      moss = C("#a4c763"),
      snow = C("#fff6f2"),
      warm = C("#c08a55");
    const hole = (th: number, y: number) => {
      for (let i = 5; i <= 9; i++) {
        let d = th - i * TURN;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        const x = (Math.sin(d) * rough(y)) / HW,
          v = (y - Y[i]) / HH;
        if (Math.cos(d) > 0 && x * x + v * v < 1.1) return true;
      }
      return false;
    };
    for (let r = 0; r <= rows; r++) {
      const y = lerp(y0, TOP, r / rows);
      for (let s = 0; s <= seg; s++) {
        const th = (s / seg) * Math.PI * 2,
          tw = th + y * 0.03,
          ridge =
            Math.sin(tw * 11 + Math.sin(y * 0.35) * 1.2) * 0.12 +
            Math.sin(tw * 23 + y * 0.5) * 0.06 +
            Math.sin(tw * 5) * 0.55 * Math.exp(-Math.max(y, 0) / 4),
          rad = rough(y) + ridge;
        pos.push(Math.sin(th) * rad, y, Math.cos(th) * rad);
        uv.push((s / seg) * 5, y / 9);
        c.copy(dark).lerp(bark, clamp(0.55 + ridge * 3));
        const m =
          Math.sin(tw * 3 + y * 0.21) * 0.5 +
          Math.sin(y * 0.63 + th * 2) * 0.35 +
          Math.sin(th * 13 + y * 1.7) * 0.12;
        c.lerp(
          moss,
          clamp((m - 0.2) * 1.8) * 0.85 * smooth(span(y, 4, 22)) * (1 - 0.6 * smooth(span(y, 80, 100))),
        );
        c.lerp(warm, 0.35 * smooth(span(y, 80, 104)));
        c.lerp(snow, clamp(m * 1.7) * (1 - smooth(span(y, 3, 13))));
        col.push(c.r, c.g, c.b);
      }
    }
    for (let r = 0; r < rows; r++)
      for (let s = 0; s < seg; s++) {
        const y = lerp(y0, TOP, (r + 0.5) / rows),
          th = ((s + 0.5) / seg) * Math.PI * 2;
        if (hole(th, y)) continue;
        const a = r * (seg + 1) + s,
          b = a + seg + 1;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const t = new THREE.Mesh(g, barkMat);
    t.castShadow = t.receiveShadow = true;
    t.frustumCulled = false;
    scene.add(t);
  }
  await breath();

  /* ------------------------------------------------------------- leaves --- */
  const sway = { t: { value: 0 }, s: { value: 1 } };
  const leafMat = new THREE.MeshLambertMaterial({
    side: THREE.DoubleSide,
    emissive: "#ffffff",
    emissiveIntensity: 0.03,
  });
  leafMat.onBeforeCompile = (sh) => {
    sh.uniforms.uT = sway.t;
    sh.uniforms.uS = sway.s;
    sh.vertexShader =
      "uniform float uT,uS;\n" +
      sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
    #ifdef USE_INSTANCING
    float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].y*1.3; transformed.x+=sin(uT*1.7+ph)*.16*position.y*uS; transformed.z+=cos(uT*1.3+ph)*.13*position.y*uS;
    #endif`,
      );
  };
  const leafGeo = new THREE.BufferGeometry();
  leafGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      [
        0, 0, 0, -0.24, 0.32, 0.1, 0, 0.42, -0.03, 0.24, 0.32, 0.1, -0.2, 0.68, 0.08, 0.2, 0.68, 0.08, 0, 1,
        0.02,
      ],
      3,
    ),
  );
  leafGeo.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 5, 2, 6, 4, 2, 5, 6]);
  leafGeo.computeVertexNormals();
  const pal = (y: number) => {
    let k = 0;
    while (k < LEAF.length - 1 && LEAF[k + 1][0] <= y + (R() - 0.5) * 12) k++;
    return LEAF[k][1];
  };
  const D = new THREE.Object3D(),
    tmpC = new THREE.Color();
  const lump = (() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    return mergeVertices(g, 1e-3); // shared corners, so the clumps shade softly instead of in facets
  })();
  {
    const p = lump.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i),
        k =
          0.88 + 0.13 * Math.sin(x * 7 + y * 4) * Math.cos(z * 6 - y * 5) + 0.07 * Math.sin(y * 13 + z * 11);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    lump.computeVertexNormals();
  }
  const foliage = (
    parent: THREE.Object3D,
    spots: THREE.Vector3[],
    per: number,
    y: number,
    spread: number,
    size = 1,
  ) => {
    const im = new THREE.InstancedMesh(leafGeo, leafMat, spots.length * (per = Math.round(per * 1.7))),
      bl = new THREE.InstancedMesh(lump, M("#ffffff"), spots.length);
    let n = 0;
    spots.forEach((s, i) => {
      const p = pal(y);
      D.position.copy(s);
      D.rotation.set(R() * 3, R() * 3, 0);
      D.scale.set(spread * 0.72, spread * 0.6, spread * 0.7);
      D.updateMatrix();
      bl.setMatrixAt(i, D.matrix);
      bl.setColorAt(i, tmpC.set(p[i % p.length]).multiplyScalar(0.9));
      for (let k = 0; k < per; k++) {
        const a = R() * 6.28,
          b = Math.acos(R() * 2 - 1),
          r = spread * (0.5 + R() * 0.6);
        D.position.set(
          s.x + Math.sin(b) * Math.cos(a) * r,
          s.y + Math.cos(b) * r * 0.75,
          s.z + Math.sin(b) * Math.sin(a) * r,
        );
        D.rotation.set(R() * 6, R() * 6, R() * 6);
        D.scale.setScalar((0.5 + R() * 0.5) * size);
        D.updateMatrix();
        im.setMatrixAt(n, D.matrix);
        im.setColorAt(n++, tmpC.set(p[Math.floor(R() * p.length)]));
      }
    });
    im.castShadow = bl.castShadow = bl.receiveShadow = true;
    im.receiveShadow = false;
    parent.add(bl, im);
    return im;
  };
  type Grow = { g: THREE.Group; y: number; k: number; v: number };
  const grows: Grow[] = [];
  for (let y = 7, i = 0; y < 103; y += 3.1, i++) {
    const s = (() => {
      for (let k = 0; k < N - 1; k++) if (y < Y[k + 1]) return k + span(y, Y[k], Y[k + 1]);
      return N - 1;
    })();
    const side = i % 2 ? 1 : -1,
      a = s * TURN + side * (1.35 + R() * 1.1),
      g = new THREE.Group(),
      L = 7 + R() * 5 - (y > 95 ? 2.5 : 0),
      up = 1.5 + R() * 2.5;
    g.position.set(Math.sin(a) * (rough(y) - 0.7), y, Math.cos(a) * (rough(y) - 0.7));
    g.rotation.y = a;
    const bend = (R() - 0.5) * 4,
      pts = [V(0, 0), V(bend * 0.2, up * 0.25, L * 0.35), V(bend * 0.6, up * 0.7, L * 0.7), V(bend, up, L)];
    put(g, tube(pts, 0.75, 0.1, 20, 7), barkPlain);
    const tw = V(bend + 2.2, up + 1.6, L * 0.8);
    put(g, tube([pts[2], V(bend + 1.1, up * 0.8 + 0.9, L * 0.75), tw], 0.26, 0.07, 8, 5), barkPlain);
    if (y > 11)
      foliage(
        g,
        [
          pts[3],
          tw,
          V(bend * 0.7 - 1.6, up + 0.8, L * 0.72),
          V(bend, up + 1.5, L * 0.55),
          V(bend + 0.6, up * 0.6 - 0.6, L * 0.85),
        ],
        y < 18 ? 34 : 60,
        y,
        1.55,
      );
    scene.add(g);
    grows.push({ g, y, k: 0, v: 0 });
    if (i % 6 === 5) await breath();
  }

  /* ---------------------------------------------- distance: other trees --- */
  {
    const n = 46,
      tr = new THREE.InstancedMesh(cyl, M("#a98a78"), n),
      cr = new THREE.InstancedMesh(ico, M("#ffffff"), n * 6);
    let k = 0;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + R() * 0.1,
        d = 46 + R() * 42,
        h = 22 + R() * 72;
      D.rotation.set(0, 0, 0);
      D.position.set(Math.sin(a) * d, h / 2 - 6, Math.cos(a) * d);
      D.scale.set(1.2, h + 12, 1.2);
      D.updateMatrix();
      tr.setMatrixAt(i, D.matrix);
      const p = pal(h * 0.95);
      for (let j = 0; j < 6; j++) {
        const s = 3 + R() * 4;
        D.position.set(
          Math.sin(a) * d + (R() - 0.5) * 11,
          h - j * h * 0.075 + R() * 3,
          Math.cos(a) * d + (R() - 0.5) * 11,
        );
        D.scale.set(s * 1.25, s * 0.8, s);
        D.updateMatrix();
        cr.setMatrixAt(k, D.matrix);
        cr.setColorAt(k++, tmpC.set(p[j % p.length]));
      }
    }
    tr.frustumCulled = cr.frustumCulled = false;
    scene.add(tr, cr);
  }

  /* ------------------------------------------------------ roots and soil --- */
  const FACE = 8.4,
    under = new THREE.Group();
  scene.add(under);
  const soilTex = paint(1024, 512, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "#7a5638");
    gr.addColorStop(0.16, "#5d412c");
    gr.addColorStop(0.5, "#45311f");
    gr.addColorStop(1, "#2c2117");
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, 512);
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      const y = 60 + k * 70;
      g.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 32)
        g.lineTo(x, y + Math.sin(x * 0.0123 * ((k % 3) + 1) + k) * 16 + R() * 5);
      g.lineTo(1024, y + 34);
      g.lineTo(0, y + 34);
      g.fillStyle = `rgba(${k % 2 ? "160,112,70" : "24,15,9"},.16)`;
      g.fill();
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = R() < 0.5 ? `rgba(20,12,7,${R() * 0.35})` : `rgba(214,170,120,${R() * 0.28})`;
      g.beginPath();
      g.ellipse(R() * 1024, R() * 512, 0.6 + R() * 3.4, 0.6 + R() * 2.4, R() * 3, 0, 7);
      g.fill();
    }
  });
  soilTex.wrapS = THREE.RepeatWrapping;
  soilTex.repeat.x = 5;
  put(
    under,
    new THREE.PlaneGeometry(150, 26),
    new THREE.MeshLambertMaterial({ map: soilTex }),
    0,
    -13,
    FACE,
  ).castShadow = false;
  const ground = put(under, new THREE.PlaneGeometry(150, 150), "#f7e9e4", 0, 0, FACE - 75);
  ground.rotation.x = -Math.PI / 2;
  ground.castShadow = false;
  {
    // snow lip, stones, bulbs
    const lip = new THREE.InstancedMesh(ball, M("#fff7f3"), 90),
      st = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), M("#ffffff"), 70);
    for (let i = 0; i < 90; i++) {
      D.rotation.set(0, 0, 0);
      D.position.set(-34 + i * 0.76, 0.02 + R() * 0.12, FACE - 0.1 + R() * 0.3);
      D.scale.set(0.8 + R() * 0.5, 0.26 + R() * 0.24, 0.6);
      D.updateMatrix();
      lip.setMatrixAt(i, D.matrix);
    }
    for (let i = 0; i < 70; i++) {
      D.position.set((R() - 0.5) * 42, -1.4 - R() * 13, FACE);
      D.rotation.set(R() * 3, R() * 3, R() * 3);
      const s = 0.12 + R() * R() * 0.65;
      D.scale.set(s * 1.3, s * 0.85, s * 0.7);
      D.updateMatrix();
      st.setMatrixAt(i, D.matrix);
      st.setColorAt(i, tmpC.set(["#a48b78", "#8a7263", "#c2a68c", "#75604f"][i % 4]));
    }
    lip.receiveShadow = st.castShadow = st.receiveShadow = true;
    under.add(lip, st);
  }
  const rootMat = new THREE.MeshLambertMaterial({ map: barkTex, color: "#c39a70" }),
    nameMat = new THREE.MeshLambertMaterial({
      map: barkTex,
      color: "#ffe0b0",
      emissive: "#a66a35",
      emissiveIntensity: 0.32,
    });
  for (let i = 0; i < 17; i++) {
    const x = -15 + i * 1.9 + R(),
      d = 3 + R() * 8;
    put(
      under,
      tube(
        [
          V(x * 0.42, 0.5, FACE - 1.6),
          V(x * 0.55, -0.7, FACE + 0.35),
          V(x * 0.85 + R(), -d * 0.45, FACE + 0.15),
          V(x * 1.1 + R() * 2 - 1, -d, FACE + 0.05),
        ],
        0.55 + R() * 0.3,
        0.05,
        26,
        8,
      ),
      rootMat,
    );
  }
  const word = new THREE.Group();
  word.scale.setScalar(0.84);
  word.position.set(-4.9, -5.1, FACE + 0.75);
  under.add(word);
  const letters: [number, [number, number][][]][] = [
    [
      0,
      [
        [
          [0.2, 3.9],
          [0.1, 2.6],
          [0.15, 1.1],
          [0.95, 0.1],
          [2, 0.5],
          [2.5, 1.6],
          [2.55, 2.8],
          [2.7, 4],
        ],
        [
          [2.5, 1.6],
          [2.6, 0.7],
          [2.95, 0],
        ],
      ],
    ],
    [
      3.6,
      [
        [
          [1.7, 1.9],
          [0.9, 2.2],
          [0.1, 1.6],
          [0.1, 0.6],
          [0.8, 0],
          [1.6, 0.5],
          [1.85, 1.4],
        ],
        [
          [1.9, 5.2],
          [1.95, 3.4],
          [1.85, 1.6],
          [1.95, 0.5],
          [2.4, -0.05],
        ],
      ],
    ],
    [
      6.5,
      [
        [
          [1.7, 1.9],
          [0.9, 2.2],
          [0.1, 1.6],
          [0.1, 0.6],
          [0.8, 0],
          [1.6, 0.5],
          [1.85, 1.4],
        ],
        [
          [1.9, 2.25],
          [1.85, 1.2],
          [1.95, 0.4],
          [2.45, -0.05],
        ],
      ],
    ],
    [
      9.3,
      [
        [
          [0, 2.3],
          [0.15, 1.1],
          [0.8, 0.5],
          [1.5, 0.9],
          [1.85, 1.8],
          [1.95, 2.4],
        ],
        [
          [1.9, 2.3],
          [1.8, 0.8],
          [1.45, -0.7],
          [0.6, -1.5],
          [-0.5, -1.35],
          [-1.6, -1.7],
        ],
      ],
    ],
  ];
  const glyphs = letters.map(([x, st]) => {
    const g = new THREE.Group();
    g.position.x = x;
    word.add(g);
    st.forEach((l, k) =>
      put(
        g,
        tube(
          l.map(([a, b]) => V(a, b, Math.sin(a * 3 + b) * 0.12)),
          k ? 0.3 : 0.36,
          k ? 0.07 : 0.3, // the second stroke runs out into a fine root
          44,
          14,
          0.07,
        ),
        nameMat,
      ),
    );
    st.forEach((l, k) => {
      for (const [a, b] of k ? [l[0]] : [l[0], l[l.length - 1]])
        put(g, ball, nameMat, a, b, Math.sin(a * 3 + b) * 0.12, k ? 0.3 : 0.34);
    });
    for (let q = 0; q < 5; q++) {
      const a = st[0][q % st[0].length],
        dx = (R() - 0.5) * 1.6;
      put(
        g,
        tube(
          [V(a[0], a[1]), V(a[0] + dx * 0.5, a[1] - 0.45), V(a[0] + dx, a[1] - 0.8 - R() * 0.7, -0.3)],
          0.09,
          0.02,
          8,
          5,
        ),
        nameMat,
      );
    }
    return g;
  });
  // the feeder roots that turn into the letters
  [
    [0.2, 3.9],
    [2.7, 4],
    [5.5, 5.2],
    [8.4, 2.25],
    [9.3, 2.3],
    [11.25, 2.4],
  ].forEach(([x, y], i) =>
    put(
      word,
      tube(
        [V(x, y - 0.05), V(x + (i % 2 ? 0.3 : -0.2), lerp(y, 5.6, 0.5)), V(lerp(x, 5.2, 0.4), 6.3, -1.6)],
        0.28,
        0.42,
        16,
        8,
      ),
      nameMat,
    ),
  );

  // life in the soil: glowing toadstools and a worm that looks out now and then
  many(under, cyl, M("#fff0d2", 0.25), 9, (d, i) => {
    const [x, y, k] = TOADS[i];
    d.position.set(x, y + 0.28 * k, FACE + 0.45);
    d.rotation.z = (i % 3) * 0.16 - 0.16;
    d.scale.set(0.09 * k, 0.56 * k, 0.09 * k);
  });
  many(under, new THREE.SphereGeometry(1, 20, 8, 0, 6.3, 0, 1.6), M("#ffb277", 0.55), 9, (d, i) => {
    const [x, y, k] = TOADS[i];
    d.position.set(x - Math.sin((i % 3) * 0.16 - 0.16) * 0.56 * k, y + 0.54 * k, FACE + 0.45);
    d.rotation.z = (i % 3) * 0.16 - 0.16;
    d.scale.set(0.36 * k, 0.28 * k, 0.36 * k);
  });
  const worm = new THREE.Group();
  worm.position.set(5.75, -1.95, FACE + 0.1);
  under.add(worm);
  put(
    worm,
    tube(
      [V(0, 0, -0.5), V(-0.1, 0.05, 0.25), V(-0.42, 0.3, 0.55), V(-0.75, 0.68, 0.62)],
      0.21,
      0.19,
      24,
      12,
      0.03,
    ),
    "#e99a8c",
  );
  put(worm, ball, "#e99a8c", -0.75, 0.7, 0.62, 0.23);
  for (const x of [-0.86, -0.66]) put(worm, ball, "#2c1a0c", x, 0.78, 0.82, 0.045);
  put(worm, new THREE.TorusGeometry(0.3, 0.12, 8, 18), "#3a2716", 0, 0, -0.02);

  /* --------------------------------------------------------- stop frames --- */
  const stops = Y.map((y, i) => {
    const g = new THREE.Group(),
      a = i * TURN,
      r = i ? (i === 11 ? 0 : rough(y)) : FACE;
    g.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    g.rotation.y = a;
    scene.add(g);
    return g;
  });
  type Pend = { o: THREE.Object3D; a: number; v: number; k: number; stop: number; x: number };
  const pends: Pend[] = [];
  const pend = (stop: number, x: number, y: number, z: number, k = 9) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    stops[stop].add(g);
    const p = { o: g, a: 0, v: 0, k, stop, x };
    pends.push(p);
    return p;
  };
  type Hit = { o: THREE.Object3D; stop: number; act: (h?: THREE.Intersection) => void; drag?: "spin" | Pend };
  const hits: Hit[] = [];
  const spr: { x: number; v: number; to: number; k: number; c: number; f: (x: number) => void }[] = [];
  const spring = (f: (x: number) => void, x = 0, k = 90, c = 9) => {
    const s = { x, v: 0, to: x, k, c, f };
    spr.push(s);
    f(x);
    return s;
  };
  const snd = o.sound,
    knock = (f = 180) => {
      snd.tone(f, { dur: 0.12, type: "triangle", gain: 0.35, to: f * 0.7 });
      snd.noise({ dur: 0.05, freq: 900, gain: 0.2 });
    };
  const rope = (p: THREE.Object3D, l: number, x = 0, z = 0) =>
    put(p, cyl, "#d8bf94", x, -l / 2, z, 0.045, l, 0.045);

  // beetles with letters
  const beetles = [...PERSON.first.toUpperCase()].map((ch, i) => {
    const g = new THREE.Group();
    g.position.set(-4 + i * 2.5, -4.2, 0.85);
    stops[0].add(g);
    const shell = ["#7f3b2c", "#3f6b52", "#355a75", "#a5672a"][i];
    put(g, ball, shell, 0, 0.3, 0, 0.55, 0.34, 0.36);
    put(g, ball, "#3a2a20", 0.52, 0.24, 0, 0.2);
    put(g, box, "#2c2117", -0.02, 0.62, 0, 0.7, 0.03, 0.04);
    for (let k = 0; k < 6; k++) {
      const l = put(g, cyl, "#2c2117", -0.3 + (k % 3) * 0.3, 0.05, k < 3 ? 0.3 : -0.3, 0.03, 0.36, 0.03);
      l.rotation.x = k < 3 ? -0.6 : 0.6;
    }
    const t = paint(128, 128, (c) => {
      c.fillStyle = "#f3d9a6";
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = "#4a2f1b";
      c.font = `96px ${goudy}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(ch, 64, 70);
    });
    const s = put(
      g,
      new THREE.BoxGeometry(0.85, 0.85, 0.12),
      new THREE.MeshLambertMaterial({ map: t }),
      0,
      1.02,
      0,
    );
    s.rotation.z = -0.1 + i * 0.07;
    const b = { g, s, x: g.position.x, hop: 0, run: 0 };
    hits.push({
      o: g,
      stop: 0,
      act: () => {
        b.hop = 1;
        b.run = 1;
        snd.noise({ dur: 0.18, freq: 3200, gain: 0.12 });
        snd.tone(520 + i * 90, { dur: 0.1, type: "square", gain: 0.04 });
      },
    });
    return b;
  });
  let duck = 0;
  hits.push({
    o: worm,
    stop: 0,
    act: () => {
      duck = 1;
      snd.tone(420, { dur: 0.22, to: 180, gain: 0.12 });
    },
  });
  await breath();

  /* rings */
  const YRS = o.years.map((y) => y.year),
    ringTex = paint(1024, 1024, (g) => {
      const gr = g.createRadialGradient(512, 512, 20, 512, 512, 512);
      gr.addColorStop(0, "#b9793f");
      gr.addColorStop(0.55, "#e6b878");
      gr.addColorStop(0.92, "#f3d3a0");
      gr.addColorStop(0.93, "#6b4a2f");
      g.fillStyle = gr;
      g.fillRect(0, 0, 1024, 1024);
      const ring = (r: number, w: number, c: string) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        for (let a = 0; a <= 6.3; a += 0.05) {
          const q = r + Math.sin(a * 3 + 1) * r * 0.018 + Math.sin(a * 7) * r * 0.008;
          g.lineTo(512 + Math.cos(a) * q, 512 + Math.sin(a) * q);
        }
        g.stroke();
      };
      for (let r = 14; r < 470; r += 8 + R() * 6)
        ring(r, 1 + R() * 2.6, `rgba(122,72,34,${0.2 + R() * 0.35})`);
      g.strokeStyle = "rgba(90,50,24,.5)";
      for (let k = 0; k < 9; k++) {
        const a = k * 0.7 + 0.3;
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(512 + Math.cos(a) * 200, 512 + Math.sin(a) * 200);
        g.lineTo(512 + Math.cos(a) * 470, 512 + Math.sin(a) * 470);
        g.stroke();
      }
      YRS.forEach((y, i) => {
        const r = 95 + i * 88;
        ring(r, 9, i % 2 ? "#5f8a3f" : "#a3472a");
        g.fillStyle = "#fff6e2";
        g.beginPath();
        g.roundRect(512 - 62, 512 - r - 29, 124, 58, 26);
        g.fill();
        g.fillStyle = "#3a2716";
        g.font = `52px ${goudy}`;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.fillText(String(y), 512, 512 - r + 4);
      });
    });
  const slice = new THREE.Group();
  slice.position.set(0, 0.2, 2.6);
  slice.rotation.set(-0.1, -0.28, 0);
  stops[1].add(slice);
  const wheel = new THREE.Group();
  slice.add(wheel);
  {
    const g = new THREE.CylinderGeometry(3.7, 3.7, 0.9, 72, 1);
    g.rotateX(Math.PI / 2);
    const cap = new THREE.CircleGeometry(3.7, 72);
    put(wheel, g, barkPlain);
    put(wheel, cap, new THREE.MeshLambertMaterial({ map: ringTex }), 0, 0, 0.46);
    const pg = tube([V(0, -0.5, -3), V(0, -0.2, -1.2), V(0, 0, -0.2)], 1.5, 0.7, 10, 10);
    put(slice, pg, barkPlain);
    for (const [x, y] of [
      [-2.9, 2.7],
      [3.2, 2.2],
      [2.9, -2.8],
    ]) {
      const sh = put(wheel, new THREE.SphereGeometry(0.55, 16, 8, 0, 6.3, 0, 1.5), "#e6836b", x, y, 0.1);
      sh.rotation.z = Math.atan2(-x, y);
    }
  }
  let spin = 0,
    spinV = 0;
  hits.push({
    o: wheel,
    stop: 1,
    drag: "spin",
    act: (h) => {
      if (h?.uv) {
        const r = Math.hypot(h.uv.x - 0.5, h.uv.y - 0.5) * 1024,
          i = clamp(Math.round((r - 95) / 88), 0, YRS.length - 1);
        o.say(`${YRS[i]}: ${o.years[i].text}`);
        knock(260 + i * 60);
      }
      spinV += 0.8;
    },
  });

  /* role branches */
  const limb = (i: number, y: number, z = 2.2) => {
    put(
      stops[i],
      tube(
        [
          V(-1.6, y - 1.2, -1.5),
          V(-3.2, y - 0.2, z * 0.7),
          V(-0.8, y + 0.15, z),
          V(2.4, y, z + 0.1),
          V(5.2, y + 0.5, z - 0.3),
        ],
        0.65,
        0.16,
        36,
        9,
      ),
      barkPlain,
    );
  };
  limb(2, 3.1);
  foliage(stops[2], [V(5, 3.7, 1.6), V(-4.4, 3.4, 1), V(1.2, 3.9, 1.2)], 60, 24, 1.15, 0.85);
  const houses = [
    ["#d9654c", -2.9, 1.7],
    ["#5c94b0", 0.2, 2.6],
    ["#e2a83f", 3.2, 1.6],
  ].map(([c, x, l], i) => {
    const p = pend(2, x as number, 3.1, 2.3, 8),
      len = l as number,
      g = new THREE.Group();
    rope(p.o, len);
    g.position.y = -len - 1.2;
    p.o.add(g);
    put(g, box, c as string, 0, 0, 0, 1.7, 1.8, 1.4);
    const r1 = put(g, box, "#6b4a2f", -0.58, 1.12, 0, 1.55, 0.16, 1.8),
      r2 = put(g, box, "#7d5838", 0.58, 1.12, 0, 1.55, 0.16, 1.8);
    r1.rotation.z = 0.72;
    r2.rotation.z = -0.72;
    put(g, box, c as string, 0, 1.02, 0, 0.9, 0.5, 1.36);
    const hole = put(g, new THREE.CylinderGeometry(0.5, 0.5, 0.05, 28), "#2c2117", 0, 0.12, 0.7);
    hole.rotation.x = Math.PI / 2;
    const rim = put(g, new THREE.TorusGeometry(0.52, 0.08, 8, 28), "#fbe9c8", 0, 0.12, 0.73);
    rim.castShadow = false;
    put(g, cyl, "#6b4a2f", 0, -0.6, 0.95, 0.06, 0.6, 0.06).rotation.x = Math.PI / 2;
    const pk = new THREE.Group();
    g.add(pk);
    put(pk, box, "#cf9b62", 0, 0, 0, 0.66, 0.56, 0.56);
    put(pk, box, "#fbe9c8", 0, 0, 0, 0.12, 0.58, 0.58);
    put(pk, box, "#a3472a", 0, 0.05, 0.285, 0.3, 0.2, 0.02);
    const s = spring(
      (x) => {
        pk.position.set(0, 0.1 - Math.sin(clamp(x) * 3.14) * -0.3 - x * 0.35, 0.2 + x * 1.0);
        pk.rotation.y = x * 0.7;
      },
      0,
      60,
      7,
    );
    s.to = i === 1 ? 1 : 0;
    const act = () => {
      s.to = s.to ? 0 : 1;
      p.v += 1.4;
      knock(240 + i * 50);
    };
    hits.push({ o: g, stop: 2, act, drag: p });
    return act;
  });
  // a pile of parcels on a shelf fungus
  const shelf = (st: number, x: number, y: number, z: number, r: number, c = "#e9a07c") => {
    const q = put(
      stops[st],
      new THREE.SphereGeometry(1, 26, 8, 0, 6.3, 0, 1.57),
      c,
      x,
      y,
      z,
      r,
      r * 0.22,
      r * 0.75,
    );
    put(stops[st], cyl, "#fbe3cb", x, y - 0.04, z, r * 0.98, 0.1, r * 0.73);
    return q;
  };
  shelf(2, 0.6, -3.4, 0.7, 2.6);
  [
    [-0.6, 0.45, 0.9],
    [0.75, 0.38, 0.75],
    [0.1, 1.2, 0.66],
    [1.6, 0.3, 0.55],
  ].forEach(([x, y, s], i) => {
    const p = new THREE.Group();
    p.position.set(0.6 + x, -2.85 + y - 0.05, 1.1);
    p.rotation.y = i * 0.5 - 0.4;
    stops[2].add(p);
    put(p, box, ["#cf9b62", "#bf8350", "#e0b47c"][i % 3], 0, 0, 0, s, s * 0.8, s);
    put(p, box, "#fbe9c8", 0, 0, 0, s * 0.16, s * 0.82, s * 1.02);
  });

  // parrot and shoots
  limb(3, -1.5, 2.5);
  foliage(stops[3], [V(6.6, -1.6, 0.8), V(-4.2, -1.3, 1.2)], 60, 40, 1.1, 0.85);
  const stalk = new THREE.CylinderGeometry(0.88, 1, 1, 16),
    sproutMat = new THREE.MeshLambertMaterial({
      side: THREE.DoubleSide,
      emissive: "#8db255",
      emissiveIntensity: 0.35,
    });
  const shoots = [1.3, 2.1, 1.7, 3.1, 4.2].map((h, i) => {
    const g = new THREE.Group();
    g.position.set(0.45 + i * 0.84, -1.3 + Math.max(0, i - 2) * 0.08, 2.5);
    stops[3].add(g);
    const seg = Math.round(h / 0.52),
      len = h / seg;
    many(g, stalk, "#ffffff", seg, (d, k) => {
      d.position.set(0, (k + 0.5) * len, 0);
      d.scale.set(0.31 - k * 0.008, len * 0.97, 0.31 - k * 0.008);
      return ["#d3cf6a", "#c2c558"][(k + i) % 2];
    });
    many(g, cyl, "#93a83f", seg, (d, k) => {
      d.position.set(0, (k + 1) * len, 0);
      d.scale.set(0.335 - k * 0.008, 0.05, 0.335 - k * 0.008);
    });
    put(g, ball, "#e6e08c", 0, h, 0, 0.27, 0.12, 0.27);
    many(g, leafGeo, sproutMat, 4, (d, k) => {
      d.position.set(0, h, 0);
      d.rotation.set(0, k * 1.57 + i, k ? 0.5 : 0.08, "YXZ");
      d.scale.setScalar(k ? 0.85 : 1.15);
      return ["#a9c868", "#8db255"][k % 2];
    });
    many(g, leafGeo, sproutMat, seg - 1, (d, k) => {
      const up = (k + 1) * len;
      d.position.set(0, up, 0);
      d.rotation.set(0.5, k * 2.2 + i, k % 2 ? -1.05 : 1.05);
      d.scale.setScalar(0.78 + (k % 3) * 0.12);
      return ["#a9c868", "#8db255", "#c4d67e"][k % 3];
    });
    return spring((x) => g.scale.set(1, Math.max(0.02, x), 1), 0.02, 70 - i * 7, 7);
  });
  const parrot = new THREE.Group();
  parrot.position.set(-1.9, -0.95, 2.6);
  parrot.rotation.y = 0.45;
  stops[3].add(parrot);
  put(parrot, ball, "#d8432f", 0, 1.15, 0, 0.72, 1.1, 0.66).rotation.z = 0.12;
  put(parrot, ball, "#f0b43e", 0.1, 0.95, 0.28, 0.5, 0.75, 0.45);
  const phead = new THREE.Group();
  phead.position.set(-0.05, 2.35, 0.05);
  parrot.add(phead);
  put(phead, ball, "#d8432f", 0, 0, 0, 0.62);
  put(phead, ball, "#fff6e2", 0.2, 0.02, 0.38, 0.32, 0.32, 0.26);
  put(phead, ball, "#2c2117", 0.26, 0.06, 0.63, 0.09);
  put(phead, ball, "#fff6e2", 0.46, 0.05, -0.2, 0.25);
  const bk = put(phead, cone, "#3a2a20", 0.68, -0.12, 0.1, 0.24, 0.62, 0.2);
  bk.rotation.z = -2.5;
  put(phead, cone, "#f0b43e", -0.25, 0.7, 0, 0.13, 0.6, 0.13).rotation.z = 0.5;
  put(parrot, box, "#355a75", -0.55, -0.6, -0.15, 0.36, 2, 0.12).rotation.z = -0.28;
  put(parrot, box, "#d8432f", -0.42, -0.5, 0, 0.24, 2.2, 0.12).rotation.z = -0.2;
  const wings = [1, -1].map((s) => {
    const g = new THREE.Group();
    g.position.set(-0.1, 1.7, s * 0.55);
    parrot.add(g);
    put(g, ball, "#3a7ca5", -0.15, -0.65, 0, 0.42, 0.95, 0.14);
    put(g, ball, "#e2a83f", -0.08, -0.25, s * 0.05, 0.36, 0.45, 0.14);
    return g;
  });
  let flap = 0;
  const parrotAct = () => {
    flap = 1;
    shoots.forEach((s) => {
      s.v = -5;
    });
    [880, 1240, 990].forEach((f, i) =>
      snd.tone(f, { dur: 0.13, delay: i * 0.13, to: f * 1.3, type: "sawtooth", gain: 0.07 }),
    );
  };
  hits.push({ o: parrot, stop: 3, act: parrotAct });
  await breath();

  // Akin: treehouse, lanterns, swing
  limb(4, 3.2, 2.4);
  foliage(stops[4], [V(5.2, 4, 1.7), V(-4.3, 3.7, 1.2), V(0.2, 4.2, 0.8)], 60, 48, 1.2, 0.85);
  {
    const h = new THREE.Group();
    h.position.set(-1.2, -1.4, 0.9);
    stops[4].add(h);
    put(h, box, "#8a6040", 0, -1.55, 0.5, 5.2, 0.24, 3.4);
    for (let i = 0; i < 6; i++)
      put(h, box, i % 2 ? "#c58d5b" : "#b67c4c", -1.5 + i * 0.6, 0, 0, 0.57, 2.9, 2);
    const rf = put(h, pyr, "#a3472a", 0, 2.25, 0.1, 3.1, 1.7, 2.3);
    rf.rotation.y = Math.PI / 4;
    rf.scale.set(3, 1.7, 2.3);
    put(h, box, "#4a2f1b", -0.8, -0.5, 1.02, 1, 1.9, 0.06);
    put(h, ball, "#f0b43e", -0.45, -0.5, 1.09, 0.07);
    put(h, box, M("#ffd98a", 0.75), 0.85, 0.15, 1.02, 0.95, 0.95, 0.05);
    put(h, box, "#6b4a2f", 0.85, 0.15, 1.05, 0.08, 1, 0.06);
    put(h, box, "#6b4a2f", 0.85, 0.15, 1.05, 1, 0.08, 0.06);
    for (let i = 0; i < 7; i++) put(h, cyl, "#6b4a2f", -2.5 + i * 0.83, -1, 2.1, 0.06, 0.95, 0.06);
    put(h, box, "#8a6040", 0, -0.52, 2.1, 5.2, 0.1, 0.12);
    for (let i = 0; i < 9; i++) {
      const f = put(
        h,
        new THREE.ConeGeometry(0.22, 0.42, 3),
        ["#e2a83f", "#d9654c", "#8db255", "#5c94b0"][i % 4],
        -2.3 + i * 0.57,
        1.35 - Math.sin((i / 8) * 3.14) * 0.35,
        1.35,
      );
      f.rotation.x = Math.PI;
    }
  }
  const lamps: { to: number }[] = [];
  const lanterns = (ROLES[0].cities ?? []).map((city, i) => {
    const p = pend(4, -3.3 + i * 2.08, 3.2, 2.9, 10),
      l = [1.1, 0.7, 1.4, 0.8][i % 4],
      m = new THREE.MeshLambertMaterial({ color: "#f6b04a", emissive: "#ffb347", emissiveIntensity: 0.75 });
    rope(p.o, l);
    const t = paint(1024, 220, (g) => {
      g.fillStyle = "#ffd488";
      g.fillRect(0, 0, 1024, 220);
      g.fillStyle = "#5a2c12";
      g.font = `bold 82px ${karla}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(city, 768, 114);
      g.fillText(city, 256, 114);
    });
    m.map = t;
    m.emissiveMap = t;
    m.color.set("#ffffff");
    m.emissive.set("#ffffff");
    m.emissiveIntensity = 0.45;
    const b = put(p.o, new THREE.CylinderGeometry(0.82, 0.68, 1.05, 24, 1, true, 0), m, 0, -l - 0.6);
    b.rotation.y = Math.PI / 2;
    put(p.o, cyl, "#6b4a2f", 0, -l - 0.05, 0, 0.84, 0.1, 0.84);
    put(p.o, cyl, "#6b4a2f", 0, -l - 1.16, 0, 0.7, 0.1, 0.7);
    let on = true;
    const s = spring(
      (x) => {
        m.emissiveIntensity = Math.max(0, x) * 0.45;
        m.color.setScalar(0.55 + 0.45 * clamp(x));
      },
      1,
      120,
      8,
    );
    const act = () => {
      on = !on;
      s.to = on ? 1 : 0;
      s.v += on ? 12 : 0;
      p.v += 1;
      snd.tone(on ? 660 : 440, { dur: 0.3, gain: 0.12 });
    };
    lamps.push(s);
    hits.push({ o: p.o, stop: 4, act, drag: p });
    return act;
  });
  const swing = pend(4, 3.75, 3.2, 3, 5);
  rope(swing.o, 5.4, -0.75);
  rope(swing.o, 5.4, 0.75);
  put(swing.o, box, "#d9654c", 0, -5.4, 0, 2.1, 0.18, 0.75);
  {
    // the ropes are thin and the seat moves: an unseen panel between them makes it easy to grab
    const grip = new THREE.MeshBasicMaterial({ visible: false });
    put(swing.o, box, grip, 0, -2.9, 0, 2.3, 5.6, 0.5).castShadow = false;
  }
  hits.push({
    o: swing.o,
    stop: 4,
    drag: swing,
    act: () => {
      swing.v += 2.4;
      snd.noise({ dur: 0.4, freq: 300, gain: 0.12 });
    },
  });

  /* project hollows */
  const G = (c: string) => M(c, 0.4),
    rooms = ["#f2b96b", "#a8d5cf", "#f3a48c", "#e9c763", "#b9cc7c"],
    paints = ["#6f9a5b", "#5c94b0", "#c9573f", "#d99a35", "#7d8f4a"],
    sides = [1, -1, 1, -1, 1], // which side the door hangs on
    rimMat = new THREE.MeshLambertMaterial({ map: barkTex, color: "#c49a72" }),
    doors: { s: ReturnType<typeof spring>; toy: THREE.Group; j: number; shut: number }[] = [];
  const plankTex = (c: string) =>
    paint(256, 256, (g) => {
      g.fillStyle = c;
      g.fillRect(0, 0, 256, 256);
      for (let k = 0; k < 7; k++) {
        g.fillStyle = k % 2 ? "rgba(255,245,220,.12)" : "rgba(44,26,12,.1)";
        g.fillRect(k * 37, 0, 37, 256);
        g.fillStyle = "rgba(44,26,12,.45)";
        g.fillRect(k * 37 - 1, 0, 3, 256);
      }
      for (let k = 0; k < 150; k++) {
        g.fillStyle = R() < 0.6 ? `rgba(44,26,12,${R() * 0.22})` : `rgba(255,248,228,${R() * 0.3})`;
        g.fillRect(R() * 256, R() * 256, 1 + R() * 2, 8 + R() * 46);
      }
      g.strokeStyle = "rgba(255,246,226,.75)";
      g.lineWidth = 7;
      g.beginPath();
      g.arc(128, 128, 111, 0, 7);
      g.stroke();
    });
  const bulbs: THREE.InstancedMesh[] = [];
  /** What grows or hangs around each hollow, so the five read as five different places. */
  function dress(g: THREE.Group, i: number, z: (x: number) => number) {
    const ring = (t: number, k: number) => {
      const x = Math.cos(t) * HW * k;
      return V(x, Math.sin(t) * HH * k, z(Math.min(HW * 1.6, Math.abs(x))) + 0.3);
    };
    if (i === 5) {
      // bracket fungus with a few parcels for the round
      for (const [x, y, w] of [
        [-2.5, -2.75, 1.05],
        [-1.2, -3.35, 1.3],
        [2.55, 2.6, 0.8],
      ] as const) {
        put(
          g,
          new THREE.SphereGeometry(1, 26, 8, 0, 6.3, 0, 1.57),
          "#e6836b",
          x,
          y,
          z(Math.abs(x)) + 0.2,
          w,
          w * 0.32,
          w * 0.85,
        );
        put(g, cyl, "#fbe3cb", x, y - 0.04, z(Math.abs(x)) + 0.2, w * 0.97, 0.09, w * 0.82);
      }
      many(g, box, "#ffffff", 3, (d, k) => {
        d.position.set(-1.5 + k * 0.55, [-2.72, -2.76, -2.32][k], z(1.2) + 0.35);
        d.rotation.y = k * 0.6 - 0.3;
        d.scale.set(0.46, 0.4, 0.42);
        return ["#cf9b62", "#e0b47c", "#bf8350"][k];
      });
    } else if (i === 6 || i === 9) {
      // a garland: flowering ivy in summer, turned leaves in autumn
      const n = 74,
        autumn = i === 9;
      many(g, leafGeo, leafMat, n, (d, k) => {
        const t = autumn ? Math.PI * (0.02 + 0.96 * (k / n)) : 0.5 + (k / n) * 4.1,
          p = ring(t, 1.12 + R() * 0.2);
        d.position.copy(p);
        d.rotation.set(R() * 0.9, R() * 1.2 - 0.6, t + R() * 1.6 - 0.8);
        d.scale.setScalar(0.5 + R() * 0.42);
        return (autumn ? ["#e0852b", "#f0b43e", "#c9562c"] : ["#6f9a43", "#8db255", "#4c6b24"])[k % 3];
      });
      many(g, ball, "#ffffff", 16, (d, k) => {
        const p = ring(autumn ? Math.PI * (0.05 + 0.9 * (k / 16)) : 0.55 + (k / 16) * 4, 1.2);
        d.position.set(p.x + R() * 0.2, p.y + R() * 0.2, p.z + 0.24);
        d.scale.setScalar(autumn ? 0.1 : 0.15);
        return autumn ? "#a3472a" : k % 3 ? "#fff6f2" : "#f3b9c4";
      });
    } else if (i === 7) {
      // a shop awning
      const n = 9;
      many(g, box, "#ffffff", n, (d, k) => {
        const x = (k - (n - 1) / 2) * 0.62;
        d.position.set(x, 2.72, z(Math.abs(x)) + 0.95);
        d.rotation.set(0.62, 0, 0);
        d.scale.set(0.61, 0.08, 1.7);
        return k % 2 ? "#fff6e2" : "#c9573f";
      });
      const flap = new THREE.CylinderGeometry(0.305, 0.305, 0.08, 18, 1, false, Math.PI / 2, Math.PI);
      flap.rotateX(Math.PI / 2);
      many(g, flap, "#ffffff", n, (d, k) => {
        const x = (k - (n - 1) / 2) * 0.62;
        d.position.set(x, 2.24, z(Math.abs(x)) + 1.64);
        d.rotation.z = 0;
        return k % 2 ? "#fff6e2" : "#c9573f";
      });
    } else {
      // show lights round the way in
      const lit = new THREE.MeshBasicMaterial({ color: "#ffffff" });
      bulbs.push(
        many(g, ball, lit, 26, (d, k) => {
          const p = ring((k / 26) * 6.283, 1.2);
          d.position.set(p.x, p.y, p.z + 0.2);
          d.scale.setScalar(0.13);
          return "#ffe9a8";
        }),
      );
      many(g, cyl, "#6b4a2f", 26, (d, k) => {
        const p = ring((k / 26) * 6.283, 1.2);
        d.position.set(p.x, p.y, p.z + 0.06);
        d.rotation.x = Math.PI / 2;
        d.scale.set(0.12, 0.14, 0.12);
      });
    }
  }
  const screen = (f: (g: CanvasRenderingContext2D) => void) =>
    new THREE.MeshBasicMaterial({ map: paint(256, 192, f) });
  for (let i = 5; i <= 9; i++) {
    const g = stops[i],
      r = rough(Y[i]),
      z = (x: number) => Math.sqrt(Math.max(0.1, r * r - x * x)) - r,
      pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * 6.283;
      pts.push(V(Math.cos(a) * HW * 1.03, Math.sin(a) * HH * 1.03, z(Math.cos(a) * HW) + 0.12));
    }
    put(g, tube(pts, 0.4, 0.4, 90, 12, 0.07), rimMat);
    const wall = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      map: paint(128, 256, (c) => {
        const q = c.createRadialGradient(64, 90, 10, 64, 120, 150);
        q.addColorStop(0, "#fff3cf");
        q.addColorStop(0.45, rooms[i - 5]);
        q.addColorStop(1, "#6b4a2f");
        c.fillStyle = q;
        c.fillRect(0, 0, 128, 256);
      }),
    });
    const w = put(g, box, wall, 0, 0, -2.6, HW * 2.1, HH * 2.1, 3.3);
    w.castShadow = w.receiveShadow = false;
    put(g, box, G("#b07a48"), 0, -1.68, -1.95, HW * 1.5, 0.2, 2.8);
    put(g, cyl, "#3a2a20", 0, 2.1, -1.2, 0.03, 0.7, 0.03);
    put(g, ball, M("#fff0b8", 0.9), 0, 1.65, -1.2, 0.2);
    const toy = new THREE.Group();
    toy.position.set(0, -1.58, -1.5);
    toy.scale.setScalar(1.14);
    {
      // the same furniture in every room, in that room's colours: a shelf of books and a plant
      const q = i - 5;
      put(g, box, G("#8a6040"), -0.95, 0.55, -3.4, 1.7, 0.1, 0.6);
      many(g, box, M("#ffffff", 0.2), 7, (d, k) => {
        const tall = 0.42 + ((k * 7 + q * 3) % 4) * 0.07;
        d.position.set(-1.6 + k * 0.19, 0.6 + tall / 2, -3.4);
        d.rotation.z = k === 6 ? -0.22 : 0;
        d.scale.set(0.15, tall, 0.4);
        return ["#a3472a", "#fff6e2", "#355a75", "#8db255", "#e2a83f"][(k + q) % 5];
      });
      put(g, cyl, G("#d9654c"), 1.25, 0.72, -3.4, 0.2, 0.34, 0.2);
      put(g, box, G("#8a6040"), 1.25, 0.5, -3.4, 0.8, 0.1, 0.5);
      many(g, leafGeo, leafMat, 7, (d, k) => {
        d.position.set(1.25, 0.86, -3.4);
        d.rotation.set(0.5, k * 0.9, (k - 3) * 0.28);
        d.scale.setScalar(0.55);
        return ["#8db255", "#6f9a43"][k % 2];
      });
    }
    g.add(toy);
    dress(g, i, z);
    const hinge = new THREE.Group(),
      hs = sides[i - 5];
    hinge.position.set(hs * (HW + 0.12), 0, z(HW) + 0.3);
    g.add(hinge);
    const dg = new THREE.CylinderGeometry(1, 1, 0.22, 48);
    dg.rotateX(Math.PI / 2);
    const planks = new THREE.MeshLambertMaterial({ map: plankTex(paints[i - 5]) });
    const leaf = new THREE.Mesh(dg, [barkPlain, planks, planks]);
    leaf.position.x = -hs * HW;
    leaf.scale.set(HW, HH, 1);
    leaf.castShadow = leaf.receiveShadow = true;
    hinge.add(leaf);
    for (const yy of [-1.1, 1.1])
      for (const zz of [0.13, -0.13]) put(hinge, box, "#3a2a20", -hs * HW * 0.7, yy, zz, 2.2, 0.17, 0.06);
    for (const zz of [0.22, -0.2]) put(hinge, ball, "#e2a83f", -hs * HW * 1.72, 0, zz, 0.17);
    put(hinge, new THREE.TorusGeometry(0.3, 0.06, 8, 20), "#e2a83f", -hs * HW, 0.2, 0.2);
    put(hinge, ball, "#e2a83f", -hs * HW, 0.52, 0.16, 0.12);
    const d = {
      s: spring(
        (x) => {
          hinge.rotation.y = hs * x * 2.05;
        },
        0,
        42,
        6.5,
      ),
      toy,
      j: 0,
      shut: 0,
    };
    doors.push(d);
    hits.push(
      { o: hinge, stop: i, act: () => poke(i) },
      {
        o: toy,
        stop: i,
        act: () => {
          d.j = 1;
          knock(420);
        },
      },
      { o: w, stop: i, act: () => poke(i) },
    );
    const t = toy;
    if (i === 5) {
      put(t, box, G("#e7dcc4"), -0.55, 0.85, 0, 1.65, 1.35, 1);
      put(t, box, G("#cbbd9f"), -0.55, 0.1, 0.1, 1.85, 0.2, 1.3);
      const m = screen((c) => {
        c.fillStyle = "#24503f";
        c.fillRect(0, 0, 256, 192);
        c.fillStyle = "#b9e38a";
        for (let k = 0; k < 7; k++) c.fillRect(18, 18 + k * 23, 60 + ((k * 53) % 140), 10);
      });
      put(t, new THREE.PlaneGeometry(1.3, 0.95), m, -0.55, 0.9, 0.51);
      put(t, box, G("#355a75"), 1.15, 0.72, 0.4, 0.72, 1.4, 0.1);
      const m2 = screen((c) => {
        c.fillStyle = "#f4fbe8";
        c.fillRect(0, 0, 256, 192);
        c.fillStyle = "#8db255";
        c.fillRect(14, 12, 150, 44);
        c.fillStyle = "#e2a83f";
        c.fillRect(90, 72, 150, 44);
        c.fillStyle = "#8db255";
        c.fillRect(14, 132, 120, 44);
      });
      put(t, new THREE.PlaneGeometry(0.6, 1.15), m2, 1.15, 0.75, 0.46);
      put(
        t,
        tube(
          [V(0.3, 0.15, 0.3), V(0.6, 0.05, 0.7), V(0.95, 0.1, 0.6), V(1.15, 0.05, 0.4)],
          0.06,
          0.06,
          14,
          6,
          0,
        ),
        G("#d9654c"),
      );
    }
    if (i === 6) {
      put(t, box, G("#fff6e2"), -0.3, 1.1, 0, 1.75, 2.1, 0.12).rotation.x = -0.12;
      put(t, box, G("#6b4a2f"), -0.3, 1.1, -0.1, 1.95, 2.3, 0.1).rotation.x = -0.12;
      put(t, box, G("#d9654c"), -0.3, 1.7, 0.02, 0.2, 0.62, 0.08);
      put(t, box, G("#d9654c"), -0.3, 1.7, 0.02, 0.62, 0.2, 0.08);
      for (let k = 0; k < 3; k++) put(t, box, G("#5c94b0"), -0.3, 1.15 - k * 0.28, 0.14, 1.2, 0.09, 0.04);
      const kg = new THREE.Group();
      kg.position.set(1.15, 0.95, 0.5);
      kg.rotation.z = -0.4;
      t.add(kg);
      put(kg, new THREE.TorusGeometry(0.28, 0.09, 10, 24), G("#f0b43e"), 0, 0.5);
      put(kg, cyl, G("#f0b43e"), 0, -0.2, 0, 0.08, 0.95, 0.08);
      put(kg, box, G("#f0b43e"), 0.15, -0.5, 0, 0.3, 0.12, 0.1);
      put(kg, box, G("#f0b43e"), 0.13, -0.28, 0, 0.24, 0.1, 0.1);
    }
    if (i === 7) {
      put(t, box, G("#4a3a30"), 0, 0.3, 0.1, 3.6, 0.2, 1.1);
      for (let k = 0; k < 6; k++) {
        const q = put(t, cyl, G("#8a7263"), -1.5 + k * 0.6, 0.12, 0.1, 0.13, 1.1, 0.13);
        q.rotation.x = Math.PI / 2;
      }
      ["#355a75", "#8db255", "#f0b43e"].forEach((c, k) => {
        const b = new THREE.Group();
        b.name = "bag";
        b.position.set(-1.1 + k * 1.1, 0.4, 0.15);
        t.add(b);
        put(b, box, G(c), 0, 0.42, 0, 0.72, 0.84, 0.42);
        put(b, new THREE.TorusGeometry(0.17, 0.035, 8, 16, 3.15), G("#fff6e2"), 0, 0.85, 0.1);
      });
      put(t, cyl, G("#fff6e2"), 0.9, 2.05, -0.3, 0.55, 0.16, 0.55).rotation.x = Math.PI / 2;
      const hd = put(t, box, G("#a3472a"), 0.9, 2.05, -0.18, 0.06, 0.8, 0.05);
      hd.name = "hand";
      put(t, new THREE.TorusGeometry(0.56, 0.07, 8, 30), G("#d9654c"), 0.9, 2.05, -0.22);
    }
    if (i === 8) {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.27, 0.22, 0.08), M("#ffffff", 0.25), 50);
      for (let k = 0; k < 50; k++) {
        D.position.set(-1.5 + (k % 10) * 0.333, 1.05 + Math.floor(k / 10) * 0.31, -0.5);
        D.rotation.set(0, 0, 0);
        D.scale.setScalar(1);
        D.updateMatrix();
        im.setMatrixAt(k, D.matrix);
        im.setColorAt(k, tmpC.set(["#e87a5f", "#5c94b0", "#fff6e2", "#8db255"][(k * 7) % 4]));
      }
      im.name = "wall";
      t.add(im);
      put(t, box, G("#6b4a2f"), 0, 0.35, 0.2, 2, 0.6, 0.7);
      put(t, box, G("#8a6040"), 0, 0.68, 0.2, 2.2, 0.1, 0.9);
      const lv = new THREE.Group();
      lv.position.set(-0.5, 0.7, 0.25);
      lv.rotation.z = 0.35;
      t.add(lv);
      put(lv, cyl, G("#3a2a20"), 0, 0.22, 0, 0.05, 0.45, 0.05);
      put(lv, ball, G("#d8432f"), 0, 0.48, 0, 0.14);
      const tk = put(t, box, G("#f3d9a6"), 0.5, 0.95, 0.35, 0.85, 0.42, 0.04);
      tk.rotation.z = 0.15;
      put(t, box, G("#a3472a"), 0.62, 0.97, 0.375, 0.05, 0.36, 0.03).rotation.z = 0.15;
    }
    if (i === 9)
      for (let k = 0; k < 2; k++)
        for (let q = 0; q < 4; q++) {
          const cb = new THREE.Group();
          cb.name = "blk" + k;
          cb.position.set(-1.3 + q * 0.87, 0.62 + k * 1.35, k ? -0.25 : 0.25);
          t.add(cb);
          put(cb, box, G(k ? "#5c94b0" : "#e2a83f"), 0, 0, 0, 0.58);
          put(cb, box, G("#fff6e2"), 0, 0, 0.3, 0.26, 0.26, 0.03);
          if (q < 3)
            put(t, box, G("#6b4a2f"), -0.865 + q * 0.87, 0.62 + k * 1.35, k ? -0.25 : 0.25, 0.32, 0.1, 0.1);
          if (!k) put(t, cyl, G("#8db255"), -1.3 + q * 0.87, 1.3, 0, 0.035, 0.75, 0.035);
        }
    await breath();
  }

  /* skills: named leaves + owl */
  const names = SKILLS.flatMap((g, k) => g.items.map((t) => ({ t, k }))),
    LC = ["#8db255", "#e2a83f", "#e87a5f", "#c4b04a", "#d9822b"],
    tags: { m: THREE.Mesh; r: number; v: number }[] = [];
  const atlas = paint(2048, 2048, (g) => {
    names.forEach(({ t, k }, i) => {
      const x = (i % 4) * 512,
        y = Math.floor(i / 4) * 227;
      g.save();
      g.translate(x + 256, y + 113);
      // half the height of the leaf at t, from stalk to tip: willow, beech, linden, oak, maple
      const half = (t: number) => {
        const b = Math.sin(Math.PI * t);
        if (k === 0) return 98 * Math.pow(b, 0.72);
        if (k === 1) return 94 * Math.pow(b, 0.6) + ((t * 17) % 1) * 11 * b;
        if (k === 2) return 106 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.6)), 0.66);
        if (k === 3) return Math.pow(b, 0.5) * (92 + 13 * Math.cos(t * 31.4));
        return Math.pow(b, 0.55) * (84 + 24 * Math.abs(Math.sin(t * 12.6)));
      };
      const edge = () => {
        g.beginPath();
        for (let q = 0; q <= 90; q++) g.lineTo(-216 + (q / 90) * 462, -half(q / 90));
        for (let q = 90; q >= 0; q--) g.lineTo(-216 + (q / 90) * 462, half(q / 90));
        g.closePath();
      };
      const shade = g.createLinearGradient(0, -104, 0, 104);
      shade.addColorStop(0, "#fff3c4");
      shade.addColorStop(0.42, LC[k]);
      shade.addColorStop(1, LC[k]);
      g.strokeStyle = "#6b4a2f";
      g.lineCap = "round";
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(-250, 14);
      g.quadraticCurveTo(-232, 2, -205, 0);
      g.stroke();
      g.fillStyle = shade;
      edge();
      g.fill();
      g.save();
      edge();
      g.clip();
      g.strokeStyle = "rgba(60,35,15,.4)";
      g.lineWidth = 9;
      edge();
      g.stroke();
      g.strokeStyle = "rgba(60,35,15,.24)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(-216, 0);
      g.lineTo(236, 0);
      for (let q = -3; q < 5; q++)
        for (const s of [-1, 1]) {
          g.moveTo(q * 50 - 20, 0);
          g.lineTo(q * 50 + 34, s * 96);
        }
      g.stroke();
      g.restore();
      // as large as the leaf allows, in one line or two
      const w = t.split(" "),
        cut = Math.ceil(w.length / 2),
        lines = t.length > 13 ? [w.slice(0, cut).join(" "), w.slice(cut).join(" ")] : [t],
        most = lines.length > 1 ? 66 : 92;
      g.font = `bold 100px ${karla}`;
      const wide = Math.max(...lines.map((l) => g.measureText(l).width)) / 100,
        px = Math.min(most, (lines.length > 1 ? 330 : 372) / wide);
      g.font = `bold ${px}px ${karla}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineJoin = "round";
      g.lineWidth = 13;
      g.strokeStyle = LC[k];
      g.fillStyle = "#2c1a0c";
      lines.forEach((l, j) => {
        const ly = 5 + (j - (lines.length - 1) / 2) * px * 0.98;
        g.strokeText(l, 10, ly);
        g.fillText(l, 10, ly);
      });
      g.restore();
    });
  });
  const tagMat = new THREE.MeshLambertMaterial({
    map: atlas,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    emissive: "#ffffff",
    emissiveMap: atlas,
    emissiveIntensity: 0.22,
  });
  for (let k = 0; k < 5; k++) {
    const a = [2.62, 2.05, 1.5, 0.95, 0.45][k],
      e = V(Math.cos(a) * 5, Math.sin(a) * 3.6 - 0.2, 2.1);
    put(
      stops[10],
      tube([V(0, -2.5, -0.4), V(e.x * 0.45, e.y * 0.35 - 0.8, 1.6), e], 0.42, 0.08, 20, 7),
      barkPlain,
    );
  }
  // rows of five and four that interlock like shingles, and part around the owl at the foot
  const wideRow = [-3.4, -1.7, 0, 1.7, 3.4],
    gapRow = [-2.55, -0.85, 0.85, 2.55],
    spots = [
      wideRow,
      gapRow,
      wideRow,
      gapRow,
      wideRow,
      gapRow,
      [-3.4, -1.7, 1.85, 3.5],
      [-2.7, 2.0, 3.6],
    ].flatMap((row, q) => row.map((x) => [x, 3.75 - q * 0.77 - x * x * 0.032]));
  names.forEach((_, i) => {
    const [sx, sy] = spots[i],
      g = new THREE.PlaneGeometry(1.9, 0.86, 6, 1),
      uv = g.attributes.uv as THREE.BufferAttribute,
      x0 = (i % 4) / 4,
      y0 = Math.floor(i / 4) * 227;
    for (let k = 0; k < uv.count; k++)
      uv.setXY(k, x0 + uv.getX(k) / 4, 1 - (y0 + (1 - uv.getY(k)) * 227) / 2048);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) p.setZ(k, -Math.pow(p.getX(k), 2) * 0.12);
    g.computeVertexNormals();
    const m = put(stops[10], g, tagMat, sx, sy + Math.sin(i * 2.1) * 0.05, 2.5 + Math.sin(i * 1.7) * 0.3);
    m.scale.setScalar(0.9);
    m.rotation.set(0.05, Math.sin(i) * 0.18, -sx * 0.035 + Math.sin(i * 2.7) * 0.07);
    const q = { m, r: m.rotation.z, v: 0 };
    tags.push(q);
    hits.push({
      o: m,
      stop: 10,
      act: () => {
        q.v += 9;
        snd.tone(500 + i * 18, { dur: 0.2, gain: 0.12 });
      },
    });
  });
  const owl = new THREE.Group();
  owl.position.set(-0.2, -4.05, 2.9);
  stops[10].add(owl);
  limb(10, -4.15, 2.7);
  put(owl, ball, "#8a6040", 0, 0.85, 0, 0.85, 1.05, 0.75);
  put(owl, ball, "#e6c79a", 0, 0.75, 0.28, 0.6, 0.8, 0.55);
  const oh = new THREE.Group();
  oh.position.y = 1.75;
  owl.add(oh);
  put(oh, ball, "#8a6040", 0, 0, 0, 0.78, 0.62, 0.68);
  for (const s of [-1, 1]) {
    put(oh, cone, "#6b4a2f", s * 0.5, 0.55, 0, 0.18, 0.5, 0.14).rotation.z = -s * 0.4;
    put(oh, ball, "#fff6e2", s * 0.3, 0.05, 0.5, 0.3, 0.3, 0.2);
    put(oh, ball, "#2c1a0c", s * 0.28, 0.05, 0.68, 0.13, 0.15, 0.07);
  }
  put(oh, cone, "#f0b43e", 0, -0.15, 0.72, 0.1, 0.24, 0.1).rotation.x = 2.8;
  const lids = [-1, 1].map((s) =>
    put(
      oh,
      new THREE.SphereGeometry(0.33, 18, 10, 0, 6.3, 0, 1.62),
      "#a5764f",
      s * 0.3,
      0.05,
      0.5,
      1,
      1,
      0.78,
    ),
  );
  const lid = spring(
      (x) =>
        lids.forEach((l) => {
          l.rotation.x = lerp(1.15, -0.45, x);
        }),
      0,
      80,
      9,
    ),
    turn = spring(
      (x) => {
        oh.rotation.y = x;
      },
      0,
      50,
      5,
    );
  let owlT = 0;
  const wake = () => {
    lid.to = 1;
    owlT = 4;
    turn.v += 9;
    snd.tone(330, { dur: 0.35, gain: 0.25, to: 280, attack: 0.05 });
    snd.tone(330, { dur: 0.6, gain: 0.25, to: 260, delay: 0.42, attack: 0.05 });
  };
  hits.push({ o: owl, stop: 10, act: wake });

  /* crown: clouds, nest, letter */
  {
    // lit from above by the shader itself: scene lights turned their undersides brown
    const cloudMat = new THREE.ShaderMaterial({
      uniforms: { low: skyU.low },
      vertexShader:
        "varying float up,far;void main(){vec3 n=normalize(mat3(instanceMatrix)*(normal/vec3(1.,.4,1.)));up=n.y;vec4 v=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);far=-v.z;gl_Position=projectionMatrix*v;}",
      fragmentShader: `varying float up,far;uniform vec3 low;void main(){vec3 c=mix(vec3(.82,.5,.42),vec3(1.,.95,.88),smoothstep(-.5,.75,up));c=mix(c,low,clamp((far-34.)/120.,0.,.72));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
    });
    const cl = new THREE.InstancedMesh(ball, cloudMat, 170);
    for (let i = 0; i < 170; i++) {
      let a = R() * 6.28;
      const d = 15 + R() * 58,
        off = Math.atan2(Math.sin(a - 10 * TURN), Math.cos(a - 10 * TURN));
      if (Math.abs(off) < 0.75 || (d < 45 && off > 0 && off < 1.6)) a += Math.PI;
      const s = 2.5 + R() * 4.5 + d * 0.04;
      D.position.set(Math.sin(a) * d, 100.5 + R() * 2.5 - d * 0.02, Math.cos(a) * d);
      D.rotation.set(0, 0, 0);
      D.scale.set(s * 1.5, s * 0.6, s);
      D.updateMatrix();
      cl.setMatrixAt(i, D.matrix);
    }
    cl.frustumCulled = false;
    scene.add(cl);
    const g = stops[11];
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * 6.28 + 0.35,
        L = 4 + (k % 3),
        q = [
          V(0, -4, 0),
          V(Math.sin(a) * L * 0.45, -2.4, Math.cos(a) * L * 0.45),
          V(Math.sin(a) * L, -1.4 + (k % 2), Math.cos(a) * L),
        ];
      put(g, tube(q, 0.7, 0.12, 16, 7), barkPlain);
      if (Math.cos(a) < 0.55) foliage(g, [q[2], V(q[2].x * 0.72, q[2].y + 1.1, q[2].z * 0.72)], 70, 110, 1.6);
      else foliage(g, [V(q[2].x, q[2].y - 1.2, q[2].z)], 60, 110, 1.3);
    }
    const tw = new THREE.InstancedMesh(cyl, M("#ffffff"), 240);
    for (let i = 0; i < 240; i++) {
      const a = R() * 6.28,
        lv = R(),
        r = 1.75 + lv * 0.75 + R() * 0.3;
      D.position.set(Math.sin(a) * r, -2.6 + lv * 1.5, Math.cos(a) * r);
      D.rotation.set((R() - 0.5) * 0.7, a, Math.PI / 2 + (R() - 0.5) * 0.7, "YXZ");
      D.scale.set(0.06, 1.7 + R(), 0.06);
      D.updateMatrix();
      tw.setMatrixAt(i, D.matrix);
      tw.setColorAt(i, tmpC.set(["#a5764f", "#6b4a2f", "#d3a871", "#8a6040"][i % 4]));
    }
    D.rotation.order = "XYZ";
    tw.castShadow = tw.receiveShadow = true;
    g.add(tw);
    put(g, ball, "#6b4a2f", 0, -2.2, 0, 2.2, 0.9, 2.2);
    [
      [-1.05, 0.7],
      [1.15, 0.5],
      [0.95, -0.6],
    ].forEach(([x, z]) => put(g, ball, "#8fc4d6", x, -1.1, z, 0.5, 0.64, 0.5));
  }
  const env = new THREE.Group();
  env.position.set(0, 0.05, 0.5);
  env.scale.setScalar(1.18);
  env.rotation.set(-0.12, 0, 0.05);
  stops[11].add(env);
  hits.push({ o: env, stop: 11, act: () => poke(11) });
  const airmail = paint(660, 420, (g) => {
    g.fillStyle = "#fff6e2";
    g.fillRect(0, 0, 660, 420);
    for (let k = -30; k < 60; k++) {
      g.fillStyle = k % 2 ? "#c9573f" : "#6f9a43";
      g.beginPath();
      g.moveTo(k * 34, 420);
      g.lineTo(k * 34 + 24, 420);
      g.lineTo(k * 34 + 24 + 420, 0);
      g.lineTo(k * 34 + 420, 0);
      g.fill();
    }
    g.fillStyle = "#fbe8c6";
    g.fillRect(20, 20, 620, 380);
  });
  put(env, box, new THREE.MeshLambertMaterial({ map: airmail }), 0, 0, 0, 3.3, 2.1, 0.05);
  {
    const s = new THREE.Shape();
    s.moveTo(-1.65, -1.05);
    s.lineTo(1.65, -1.05);
    s.lineTo(1.65, 1.0);
    s.lineTo(0, -0.15);
    s.lineTo(-1.65, 1.0);
    const front = new THREE.ShapeGeometry(s),
      uv = front.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 3.3 + 0.5, uv.getY(k) / 2.1 + 0.5);
    put(env, front, new THREE.MeshLambertMaterial({ map: airmail, color: "#fff6e6" }), 0, 0, 0.17);
  }
  const flapH = new THREE.Group();
  flapH.position.set(0, 1.04, 0.05);
  env.add(flapH);
  {
    const s = new THREE.Shape();
    s.moveTo(-1.65, 0);
    s.lineTo(1.65, 0);
    s.lineTo(0, -1.3);
    put(
      flapH,
      new THREE.ShapeGeometry(s),
      new THREE.MeshLambertMaterial({ color: "#edcf9d", side: THREE.DoubleSide }),
      0,
      0,
      0.14,
    );
    put(flapH, cyl, "#a3472a", 0, -1.12, 0.17, 0.26, 0.08, 0.26).rotation.x = Math.PI / 2;
  }
  const note = put(
      env,
      new THREE.PlaneGeometry(2.9, 1.9),
      new THREE.MeshLambertMaterial({
        map: paint(768, 512, (g) => {
          g.fillStyle = "#fffdf6";
          g.fillRect(0, 0, 768, 512);
          g.strokeStyle = "#8db255";
          g.lineWidth = 5;
          g.strokeRect(22, 22, 724, 468);
          g.fillStyle = "#3a2716";
          g.textAlign = "center";
          g.font = `86px ${goudy}`;
          g.fillText(PERSON.shortName, 384, 142, 680);
          g.fillStyle = "#a3472a";
          g.font = `bold 72px ${karla}`;
          g.fillText(PERSON.email, 384, 252, 680);
        }),
      }),
      0,
      0,
      0.1,
    ),
    letter = spring(
      (x) => {
        flapH.rotation.x = -clamp(x * 1.6, 0, 1.05) * 3.3;
        note.position.y = Math.max(0, x - 0.35) * 2.2;
      },
      0,
      34,
      7,
    );

  /* loose leaves, acorns, sapling, seasonal drift */
  const drift = new THREE.InstancedMesh(
    leafGeo,
    new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: "#ffffff", emissiveIntensity: 0.12 }),
    230,
  );
  drift.frustumCulled = false;
  scene.add(drift);
  const dr = Array.from({ length: 230 }, (_, i) => ({
      p: V(0, 0, 0),
      v: V(0, 0, 0),
      l: i < 90 ? 1e9 : 0,
      r: R() * 6,
      s: R(),
      amb: i < 90,
    })),
    driftC = [C("#ffffff"), C("#f6c3cf"), C("#d4e39a"), C("#f3cf66"), C("#e0852b")];
  let nextLeaf = 90;
  const ac = Array.from({ length: 10 }, () => {
    const g = new THREE.Group();
    put(g, ball, "#c98a45", 0, 0, 0, 0.3, 0.4, 0.3);
    put(g, ball, "#6b4a2f", 0, 0.2, 0, 0.35, 0.22, 0.35);
    put(g, cyl, "#6b4a2f", 0, 0.48, 0, 0.04, 0.24, 0.04);
    g.scale.setScalar(0.001);
    scene.add(g);
    return { g, v: V(0, 0, 0), n: 9, y: 0 };
  });
  let acN = 0;
  const sap = new THREE.Group();
  scene.add(sap);
  put(sap, new THREE.SphereGeometry(1, 20, 8, 0, 6.3, 0, 1.57), "#e9a07c", 0, -0.05, 0, 1.15, 0.24, 0.9);
  put(sap, tube([V(0, 0), V(0.08, 0.5), V(0, 1.1)], 0.17, 0.11, 8, 7), barkPlain);
  const sh = new THREE.Group();
  sh.position.y = 1.75;
  sap.add(sh);
  put(sh, ico, "#a9c868", 0, 0, 0, 0.95, 0.88, 0.85);
  foliage(sh, [V(0, 0.15, -0.3)], 60, 40, 0.95, 0.6);
  for (const s of [-1, 1]) {
    put(sh, ball, "#2c1a0c", s * 0.3, 0.1, 0.8, 0.09, 0.13, 0.06);
    put(sh, ball, "#f3a48c", s * 0.52, -0.13, 0.7, 0.14, 0.09, 0.06);
    const l = put(sh, leafGeo, "#8db255", s * 0.1, 0.75, 0, 1);
    l.rotation.z = -s * 0.7;
  }
  put(sh, new THREE.TorusGeometry(0.17, 0.035, 8, 18, 3.14), "#2c1a0c", 0, -0.08, 0.85).rotation.z = Math.PI;
  const sapS = spring((x) => sap.scale.setScalar(Math.max(0.0001, x * 0.78)), 0, 55, 5);
  let sapStop = -1;
  const shed = (stop: number, n: number) => {
    const s = stops[stop],
      w = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const d = dr[nextLeaf];
      nextLeaf = nextLeaf + 1 >= 230 ? 90 : nextLeaf + 1;
      w.set((Math.random() - 0.5) * 10, 3 + Math.random() * 3, 2 + Math.random() * 3.5);
      s.localToWorld(w);
      d.p.copy(w);
      d.v.set((Math.random() - 0.5) * 2, -Math.random() * 2, (Math.random() - 0.5) * 2);
      d.l = 5;
    }
  };

  const timers = new Set<number>(),
    later = (f: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        f();
      }, ms);
      timers.add(id);
    };
  let cur = 0,
    shakeK = 0;
  function shake() {
    shakeK = 1;
    shed(cur, 70);
    for (const p of pends) if (p.stop === cur) p.v += (Math.random() - 0.5) * 7;
    snd.noise({ dur: 0.7, freq: 2600, to: 900, gain: 0.25 });
    if (cur === 10)
      tags.forEach((t) => {
        t.v += (Math.random() - 0.5) * 14;
      });
  }
  function acorn() {
    const a = ac[acN++ % 10],
      w = V((Math.random() - 0.5) * 3.5, 5.2, 4.2);
    stops[cur].localToWorld(w);
    a.g.position.copy(w);
    a.g.scale.setScalar(1);
    a.v.set((Math.random() - 0.5) * 2, -1, (Math.random() - 0.5) * 1.2);
    a.n = 0;
    a.y = Y[cur] - 2.6;
    if (acN === 10) {
      later(() => {
        sapStop = cur;
        place();
        sapS.to = 1;
        o.say("A sapling took root. It seems pleased.");
        [523, 659, 784, 1046].forEach((f, i) => snd.tone(f, { dur: 0.35, delay: i * 0.1, gain: 0.15 }));
      }, 900);
    }
    o.onAcorn(acN);
  }
  const place = () => {
    const w = V(portrait ? 2.6 : 3.1, portrait ? -3.1 : -4.3, cur === 0 ? 1.6 : 3.4);
    stops[cur].localToWorld(w);
    sap.position.copy(w);
    sap.rotation.y = cur * TURN - 0.15;
  };
  let hp = 0;
  function poke(i: number) {
    if (i === 0)
      beetles.forEach((b, k) =>
        later(() => {
          b.hop = 1;
          b.run = 1;
          snd.tone(520 + k * 90, { dur: 0.1, type: "square", gain: 0.04 });
        }, k * 90),
      );
    else if (i === 1) {
      spinV += 7;
      snd.noise({ dur: 0.6, freq: 400, gain: 0.15 });
    } else if (i === 2) houses[hp++ % 3]();
    else if (i === 3) parrotAct();
    else if (i === 4) {
      swing.v += 3;
      lanterns[hp++ % lanterns.length]?.();
    } else if (i <= 9) {
      const d = doors[i - 5];
      d.shut = d.shut > 0 ? 0 : 1.1;
      knock(170);
      later(() => knock(150), 170);
      d.j = 1;
    } else if (i === 10) wake();
    else {
      letter.to = letter.to ? 0 : 1;
      snd.noise({ dur: 0.25, freq: 3500, gain: 0.12 });
    }
  }

  /* ------------------------------------------------------------- pointer --- */
  const ray = new THREE.Raycaster(),
    m2 = new THREE.Vector2();
  let drag: {
      h: Hit;
      x: number;
      y: number;
      a: number;
      moved: number;
      id: number;
      hit: THREE.Intersection;
      last: number;
      lastX: number;
    } | null = null,
    hover: { x: number; y: number } | null = null,
    looked = 0;
  const pick = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    m2.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m2, cam);
    let best: { h: Hit; i: THREE.Intersection } | null = null;
    for (const h of hits) {
      if (h.stop !== cur) continue;
      const i = ray.intersectObject(h.o, true)[0];
      if (i && (!best || i.distance < best.i.distance)) best = { h, i };
    }
    return best;
  };
  const centre = () => {
    const w = slice.getWorldPosition(new THREE.Vector3()).project(cam),
      r = canvas.getBoundingClientRect();
    return [r.left + ((w.x + 1) / 2) * r.width, r.top + ((1 - w.y) / 2) * r.height];
  };
  const down = (e: PointerEvent) => {
    // one finger or the left button, and one thing at a time
    if ((drag && drag.id !== e.pointerId) || !e.isPrimary || e.button) return;
    drag = null;
    const p = pick(e.clientX, e.clientY);
    if (!p) return;
    const [cx, cy] = centre();
    drag = {
      h: p.h,
      x: e.clientX,
      y: e.clientY,
      a: Math.atan2(e.clientY - cy, e.clientX - cx),
      moved: 0,
      id: e.pointerId,
      hit: p.i,
      last: performance.now(),
      lastX: e.clientX,
    };
    canvas.setPointerCapture(e.pointerId); // so that letting go over a card still counts as letting go
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse") hover = { x: e.clientX, y: e.clientY };
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag,
      dx = e.clientX - d.x;
    d.moved = Math.max(d.moved, Math.hypot(dx, e.clientY - d.y));
    if (d.h.drag === "spin") {
      const [cx, cy] = centre(),
        a = Math.atan2(e.clientY - cy, e.clientX - cx);
      let k = a - d.a;
      k = Math.atan2(Math.sin(k), Math.cos(k));
      // near the middle an angle means little, so there the slice simply follows the hand sideways
      if (Math.hypot(e.clientX - cx, e.clientY - cy) < 50) k = (e.clientX - d.lastX) / 90;
      d.a = a;
      d.lastX = e.clientX;
      spin -= k;
      const n = performance.now();
      spinV = clamp(lerp(spinV, -k / Math.max(0.008, (n - d.last) / 1000), 0.4), -14, 14);
      d.last = n;
    } else if (d.h.drag && d.moved > 6) {
      d.h.drag.a = clamp(dx / 170, -1.1, 1.1);
      d.h.drag.v = 0;
    }
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (canvas.style.cursor === "grabbing") canvas.style.cursor = "";
    if (e.type === "pointerup" && d.moved < 8) d.h.act(d.hit);
  };
  const leave = () => {
    hover = null;
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", leave);

  /* -------------------------------------------------------------- resize --- */
  let W = 0,
    H = 0,
    portrait = false,
    dist = 16;
  const size = (force = false) => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (
      !w ||
      !h ||
      (!force && w === W && (h === H || (matchMedia("(pointer: coarse)").matches && Math.abs(h - H) < 120)))
    )
      return;
    W = w;
    H = h;
    portrait = w / h < 0.85;
    // hanging things move closer together on a narrow screen
    for (const p of pends) p.o.position.x = p.x * (portrait ? 0.87 : 1);
    for (const q of tags) {
      const b = (q.m.userData.at ??= q.m.position.clone()) as THREE.Vector3;
      if (portrait) q.m.position.set(b.x * 0.9, b.y * 0.9 - 0.45, b.z);
      else q.m.position.set(b.x - 0.3, b.y, b.z);
      q.m.scale.setScalar(portrait ? 0.82 : 0.9);
    }
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.fov = 38;
    dist = portrait ? Math.max(24, 9.8 / (0.689 * (w / h))) : Math.max(15.5, 11.5 / (0.689 * (w / h) * 0.6));
    slice.scale.setScalar(portrait ? 0.86 : 1);
    slice.position.y = portrait ? -0.25 : 0.2;
    if (portrait) cam.setViewOffset(w, h, 0, h * 0.245, w, h);
    else cam.setViewOffset(w, h, -w * 0.165, 0, w, h);
    cam.updateProjectionMatrix();
  };
  const onSize = () => size();
  addEventListener("resize", onSize);
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      if (W) renderer.setSize(W, H, false);
    },
    { max: 1.75 },
  );
  size(true);
  const root = canvas.closest<HTMLElement>("[data-variant]"),
    look = new THREE.Vector3(),
    v3 = new THREE.Vector3(),
    par = { x: 0, y: 0 };
  const shedColours = LEAF.map(([, p]) => p.map(C)),
    lampOn = C("#fff0b0"),
    lampOff = C("#c98a35");
  let lastPage = "",
    greeted = false,
    alive = true;

  const frame = (raw: number, dt: number, t: number) => {
    if (!alive) return;
    gov.sample(dt);
    const tt = o.reduced ? 0 : t,
      near = Math.round(raw),
      base = Math.floor(raw),
      f = raw - base,
      s = o.reduced ? near : clamp(base + smooth(span(f, 0.16, 0.84)), 0, N - 1);
    if (near !== cur) {
      cur = near;
      if (sapStop >= 0) {
        sapS.x = 0;
        place();
      }
    }
    const y = at(Y, s),
      a = s * TURN,
      mid = Math.sin((s - Math.floor(s)) * Math.PI);
    par.x = damp(par.x, hover && !portrait && !o.reduced ? hover.x / W - 0.5 : 0, 4, dt);
    par.y = damp(par.y, hover && !portrait && !o.reduced ? hover.y / H - 0.5 : 0, 4, dt);
    const r = s < 1 ? lerp(FACE, rough(Y[1]), s) : s > 10 ? lerp(rough(Y[10]), 0, s - 10) : rough(y),
      rd =
        r +
        dist +
        mid * 5 +
        (s < 1 ? (1 - s) * 2.6 : 0) -
        (portrait
          ? at(NEARER, s) * 0.5
          : at(NEARER, s) + 1.7 * smooth(span(s, 4, 5)) * (1 - smooth(span(s, 9, 10)))),
      lift = s < 1 ? 0.3 : lerp(0.9, 2.4, span(s, 10, 11)),
      ca = a + at(YAW, s) + par.x * 0.12 + Math.sin(tt * 0.25) * 0.012;
    look.set(Math.sin(a) * r, y + (portrait ? at(TIP, s) : 0), Math.cos(a) * r);
    skyU.sunK.value = smooth(span(s, 10.15, 10.9));
    cam.position.set(Math.sin(ca) * rd, y + lift - par.y * 1.1 + mid * 1.4, Math.cos(ca) * rd);
    cam.lookAt(look);
    sky.position.copy(cam.position);
    under.visible = y < 40;
    sun.target.position.copy(look);
    sun.position.set(look.x + Math.sin(a - 0.75) * 22, look.y + 21, look.z + Math.cos(a - 0.75) * 22);
    let k = 0;
    while (k < SEASONS.length - 2 && y > SEASONS[k + 1].y) k++;
    const A = SEASONS[k],
      B = SEASONS[k + 1],
      q = span(y, A.y, B.y);
    skyU.top.value.copy(A.top).lerp(B.top, q);
    skyU.low.value.copy(A.low).lerp(B.low, q);
    skyU.t.value = tt;
    const fog = scene.fog as THREE.Fog;
    fog.color.copy(skyU.low.value);
    fog.near = dist + 10;
    fog.far = dist + 95;
    const pg = q < 0.5 ? A.page : B.page;
    if (pg !== lastPage) {
      lastPage = pg;
      root?.style.setProperty("--page", pg);
    }
    shakeK = damp(shakeK, 0, 1.8, dt);
    sway.t.value = tt + shakeK * Math.sin(t * 22) * 0.25;
    sway.s.value = 1 + shakeK * 3;
    for (const g of grows) {
      const show = Math.abs(g.y - y) < 27;
      g.g.visible = show;
      if (!show) {
        g.k = g.y < y ? 1 : 0;
        continue;
      }
      const to = g.y < y + 9 ? 1 : 0.25;
      if (o.reduced) g.k = 1;
      else {
        g.v += ((to - g.k) * 16 - g.v * 5) * dt;
        g.k += g.v * dt;
      }
      g.g.scale.setScalar(Math.max(0.05, g.k));
      g.g.rotation.x = Math.sin(tt * 0.6 + g.y) * 0.012 + shakeK * Math.sin(t * 19 + g.y) * 0.03;
    }
    stops.forEach((g, i) => {
      g.visible = Math.abs(i - s) < 1.6;
    });
    const h = Math.min(dt, 0.033),
      st = Math.min(4, Math.max(1, Math.ceil(dt / 0.033)));
    for (let n = 0; n < st; n++) {
      for (const p of spr) {
        p.v += ((p.to - p.x) * p.k - p.v * p.c) * h;
        p.x += p.v * h;
      }
      for (const p of pends)
        if (!(drag && drag.h.drag === p && drag.moved > 6)) {
          p.v += (-p.a * p.k - p.v * 0.7) * h;
          p.a += p.v * h;
        }
      for (const q of tags) {
        q.v += ((q.r - q.m.rotation.z) * 60 - q.v * 5) * h;
        q.m.rotation.z += q.v * h;
      }
    }
    for (const p of spr) p.f(p.x);
    for (const p of pends) p.o.rotation.z = p.a + Math.sin(tt * 0.9 + p.o.position.x) * 0.03;
    beetles.forEach((b, i) => {
      b.hop = Math.max(0, b.hop - dt * 1.6);
      b.run = damp(b.run, 0, 0.9, dt);
      const w = Math.sin(tt * 0.35 + i * 1.7) * 0.7 + Math.sin((1 - b.run) * 6.28 + i) * b.run;
      b.g.position.x = b.x + w;
      b.g.position.y = -4.75 + Math.sin(b.hop * 3.14) * 0.9;
      b.g.rotation.z = Math.sin(tt * 14 + i) * 0.03 + b.hop * 0.5 * (i % 2 ? 1 : -1);
      b.s.rotation.x = Math.sin(tt * 9 + i) * 0.05;
    });
    duck = Math.max(0, duck - dt * 0.4);
    const peek = (o.reduced ? 1 : smooth(1 + Math.sin(tt * 0.5) * 1.1)) * (1 - smooth(duck * 3));
    worm.scale.setScalar(0.3 + 0.7 * peek);
    worm.rotation.z = Math.sin(tt * 1.7) * 0.1 * peek;
    glyphs.forEach((g, i) => {
      g.rotation.z = Math.sin(tt * 0.7 + i) * 0.012;
    });
    if (!(drag && drag.h.drag === "spin")) {
      spin += spinV * dt;
      spinV = damp(spinV, 0, 1.1, dt);
      if (Math.abs(spinV) < 1.4) {
        const to = Math.round(spin / 6.2832) * 6.2832;
        spin = damp(spin, to, 2.2, dt);
      }
    }
    wheel.rotation.z = spin;
    flap = Math.max(0, flap - dt * 0.75);
    wings.forEach((w, i) => {
      w.rotation.x = (i ? 1 : -1) * (0.08 + Math.abs(Math.sin(flap * 26)) * 1.6 * Math.min(1, flap * 2));
    });
    parrot.position.y = -0.95 + Math.sin(flap * 3.14) * 1.1;
    phead.rotation.z = Math.sin(tt * 1.3) * 0.08;
    phead.rotation.y = Math.sin(tt * 0.6) * 0.35 - 0.3;
    const grown = Math.abs(s - 3) < 0.75 ? 1 : 0.02;
    shoots.forEach((x) => {
      x.to = grown;
    });
    doors.forEach((d, i) => {
      d.shut = Math.max(0, d.shut - dt);
      d.s.to = Math.abs(s - 5 - i) < 0.42 && d.shut <= 0 ? 1 : 0;
      d.j = Math.max(0, d.j - dt * 1.2);
      d.toy.position.y = -1.58 + Math.abs(Math.sin(d.j * 6.28)) * 0.35 * d.j;
      if (Math.abs(i + 5 - s) < 1)
        for (const c of d.toy.children) {
          if (c.name === "bag") {
            if (!o.reduced) c.position.x = ((c.position.x + 1.7 + dt * 0.5) % 3.4) - 1.7;
          } else if (c.name === "hand") c.rotation.z = -tt * 3;
          else if (c.name === "blk0") c.rotation.y = Math.sin(tt * 1.4 + c.position.x * 2) * 0.5;
          else if (c.name === "blk1") c.rotation.y = Math.sin((tt - 0.35) * 1.4 + c.position.x * 2) * 0.5;
        }
    });
    if (owlT > 0) {
      owlT -= dt;
      turn.to = Math.sin(owlT * 2) * 0.7;
      if (owlT <= 0) {
        lid.to = 0;
        turn.to = 0;
      }
    }
    owl.scale.y = 1 + Math.sin(tt * 1.5) * 0.015;
    // the letter opens once on arrival, after that it is the visitor's to fold
    if (s < 10.4) {
      letter.to = 0;
      greeted = false;
    } else if (s > 10.85 && !greeted) {
      letter.to = 1;
      greeted = true;
    }
    const ci = clamp(span(y, 0, 105) * 4, 0, 3.999),
      c0 = Math.floor(ci);
    tmpC.copy(driftC[c0]).lerp(driftC[c0 + 1], ci - c0);
    dr.forEach((d, i) => {
      if (d.amb) {
        if (!o.reduced) {
          d.p.y -= dt * (0.6 + d.s * 0.6);
          d.p.x += Math.sin(tt + i) * dt * 0.4;
        }
        v3.copy(d.p).sub(cam.position);
        if (v3.lengthSq() > 30 * 30 || Math.abs(d.p.y - y) > 11) {
          const an = a + (Math.random() - 0.5) * 1.6,
            rr = r + 2 + Math.random() * (dist - 5);
          d.p.set(Math.sin(an) * rr, y + (Math.random() - 0.5) * 20, Math.cos(an) * rr);
        }
      } else if (d.l > 0) {
        d.l -= dt;
        d.v.y = Math.max(-2.6, d.v.y - 4 * dt);
        d.p.addScaledVector(d.v, dt);
        d.p.x += Math.sin(t * 3 + i) * dt * 1.2;
      }
      D.position.copy(d.p);
      if (!o.reduced || !d.amb) d.r += dt * (1 + d.s);
      D.rotation.set(d.r, d.r * 0.7, i);
      D.scale.setScalar(
        d.p.distanceToSquared(cam.position) < 70
          ? 0.0001
          : d.amb
            ? y < 14
              ? 0.13
              : 0.26 + d.s * 0.12
            : d.l > 0
              ? 0.65
              : 0.0001,
      );
      if (s < 0.6 && d.p.y < 0.2) D.scale.setScalar(0.0001);
      D.updateMatrix();
      drift.setMatrixAt(i, D.matrix);
      if (d.amb) drift.setColorAt(i, tmpC);
    });
    let season = LEAF.length - 1;
    while (season > 0 && LEAF[season][0] > y) season--;
    const shedC = shedColours[season];
    for (let i = 90; i < 230; i++) drift.setColorAt(i, shedC[i % shedC.length]);
    for (const b of bulbs)
      if (stops[8].visible) {
        // the lights run round the hollow two in three at a time; with reduced motion they simply stay on
        const step = o.reduced ? 0 : Math.floor(t * 5);
        for (let i = 0; i < b.count; i++) b.setColorAt(i, o.reduced || (i + step) % 3 ? lampOn : lampOff);
        if (b.instanceColor) b.instanceColor.needsUpdate = true;
      }
    drift.instanceMatrix.needsUpdate = true;
    if (drift.instanceColor) drift.instanceColor.needsUpdate = true;
    for (const x of ac)
      if (x.n < 9) {
        x.v.y -= 13 * dt;
        x.g.position.addScaledVector(x.v, dt);
        x.g.rotation.x += dt * 5;
        x.g.rotation.z += dt * 3;
        if (x.n < 3 && x.g.position.y < x.y && x.v.y < 0) {
          x.g.position.y = x.y;
          x.v.y *= -0.62;
          x.n++;
          knock(300 + x.n * 70);
        }
        if (x.g.position.y < x.y - 9) {
          x.n = 9;
          x.g.scale.setScalar(0.001);
        }
      }
    sh.rotation.z = Math.sin(tt * 2.1) * 0.09;
    // looking for something under the pointer costs a ray through the scene: five times a second is plenty
    if (drag) canvas.style.cursor = "grabbing";
    else if (hover && t - looked > 0.2) {
      looked = t;
      const under = pick(hover.x, hover.y);
      canvas.style.cursor = under ? (under.h.drag ? "grab" : "pointer") : "";
    }
    renderer.render(scene, cam);
  };
  stops.forEach((g) => {
    g.visible = true;
  });
  size(true);
  await warmUp(renderer, scene, cam);
  /** A pixel where the k-th thing to touch at this stop can really be touched, or null. */
  const find = (k: number) => {
    const h = hits.filter((q) => q.stop === cur)[k];
    if (!h) return null;
    const b = new THREE.Box3().setFromObject(h.o),
      r = canvas.getBoundingClientRect(),
      v = new THREE.Vector3();
    for (let n = 0; n < 60; n++) {
      const j = (q: number) => 0.5 + (n ? (((n * q) % 1) - 0.5) * 0.9 : 0);
      v.set(
        lerp(b.min.x, b.max.x, j(0.618)),
        lerp(b.min.y, b.max.y, j(0.755)),
        lerp(b.min.z, b.max.z, j(0.57)),
      ).project(cam);
      const x = r.left + ((v.x + 1) / 2) * r.width,
        y = r.top + ((1 - v.y) / 2) * r.height;
      if (x < 4 || y < 4 || x > innerWidth - 4 || y > innerHeight - 4) continue;
      if (document.elementFromPoint(x, y) === canvas && pick(x, y)?.h === h) return [x, y];
    }
    return null;
  };
  /** How far the moving parts are from rest. */
  const probe = () => ({
    stop: cur,
    spin,
    worm: worm.scale.x,
    beetles: beetles.map((b) => b.hop),
    houses: spr.slice(0, 3).map((q) => q.to),
    pends: pends.filter((p) => p.stop === cur).map((p) => p.a),
    flap,
    lamps: lamps.map((q) => q.to),
    doors: doors.map((d) => d.s.x),
    toys: doors.map((d) => d.j),
    tags: tags.map((q) => q.m.rotation.z - q.r),
    owl: lid.x,
    letter: letter.x,
    falling: dr.filter((d) => !d.amb && d.l > 0).length,
    acorns: acN,
    sapling: sapS.x,
  });
  return {
    frame,
    find,
    probe,
    poke,
    shake,
    acorn,
    dispose() {
      alive = false;
      timers.forEach((id) => clearTimeout(id));
      removeEventListener("resize", onSize);
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
      scene.traverse((q) => {
        const m = q as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of [m.material].flat() as THREE.MeshLambertMaterial[])
          if (x) {
            x.map?.dispose();
            x.dispose();
          }
      });
      sun.shadow.map?.dispose();
      renderer.dispose();
    },
  };
}
