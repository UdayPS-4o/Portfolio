import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { smooth, span } from "../../_shared/kit";

export type V3 = [number, number, number];
/** Shared by every surface: the sky, so far floors dissolve into exactly the colour behind them. */
export const sky = {
  uTop: { value: new THREE.Color() },
  uBot: { value: new THREE.Color() },
  uRes: { value: new THREE.Vector2(1, 1) },
  uTime: { value: 0 },
  /** the pale disc behind the floor: centre as a share of the window, radius as a share of its short side */
  uSun: { value: new THREE.Vector3(0.7, 0.6, 0.3) },
};
export const SKY = /* glsl */ `uniform vec3 uTop; uniform vec3 uBot; uniform vec2 uRes; uniform vec3 uSun;
vec3 skyAt(vec2 f){
  float y=clamp(f.y/uRes.y,0.,1.), m=min(uRes.x,uRes.y), d=length(f-uSun.xy*uRes)/m, e=1.5/m;
  vec3 c=mix(uBot,uTop,smoothstep(0.,1.,y)), sun=vec3(1.,.97,.89);
  c=mix(c,sun,(1.-smoothstep(uSun.z*1.32-e,uSun.z*1.32+e,d))*.14);
  return mix(c,sun,(1.-smoothstep(uSun.z-e,uSun.z+e,d))*.3);
}`;

export function mist<T extends THREE.Material>(m: T, extra = 0): T {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, sky, { uExtra: { value: extra } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vWY;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
      vec4 mw=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      mw=instanceMatrix*mw;
      #endif
      vWY=(modelMatrix*mw).y;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vWY; uniform float uExtra; ${SKY}`)
      .replace(
        "#include <dithering_fragment>",
        `
      float mf=max(uExtra,max(smoothstep(-4.,-15.,vWY),smoothstep(15.,25.,vWY)));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,skyAt(gl_FragCoord.xy),mf);`,
      );
  };
  m.customProgramCacheKey = () => "mist";
  return m;
}

/** Collects coloured solids and melts them into one mesh. x/z are centres, y is the foot. */
export class Build {
  parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, c: string, m?: THREE.Matrix4) {
    const n = g.index ? g.toNonIndexed() : g;
    if (m) n.applyMatrix4(m);
    const k = new THREE.Color(c),
      l = n.attributes.position.count,
      a = new Float32Array(l * 3);
    for (let i = 0; i < l; i++) k.toArray(a, i * 3);
    n.setAttribute("color", new THREE.BufferAttribute(a, 3));
    n.deleteAttribute("uv");
    this.parts.push(n);
    return this;
  }
  at(g: THREE.BufferGeometry, x: number, y: number, z: number, c: string, ry = 0) {
    return this.add(g, c, new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: string) {
    return this.at(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, c);
  }
  cyl(x: number, y: number, z: number, r: number, h: number, c: string, r2 = r, n = 28) {
    return this.at(new THREE.CylinderGeometry(r2, r, h, n), x, y + h / 2, z, c);
  }
  dome(x: number, y: number, z: number, r: number, c: string) {
    return this.at(new THREE.SphereGeometry(r, 26, 12, 0, 7, 0, Math.PI / 2), x, y, z, c);
  }
  ball(x: number, y: number, z: number, r: number, c: string) {
    const [w, h] = r < 0.12 ? [8, 6] : r < 0.3 ? [12, 9] : [20, 14];
    return this.at(new THREE.SphereGeometry(r, w, h), x, y, z, c);
  }
  /** A box with softened edges, for loose things: parcels, tiles, slabs. */
  soft(x: number, y: number, z: number, w: number, h: number, d: number, c: string, r = 0.07) {
    return this.at(new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 3, h / 3, d / 3)), x, y + h / 2, z, c);
  }
  /** A flat outline pushed upwards: the shape lies in x/z, its foot at y. */
  slab(s: THREE.Shape, x: number, y: number, z: number, h: number, c: string) {
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 });
    return this.at(g.rotateX(-Math.PI / 2), x, y, z, c);
  }
  /** Paints the faces that look up in another colour. */
  tops(c: string) {
    const k = new THREE.Color(c);
    for (const p of this.parts)
      for (let i = 0; i < p.attributes.normal.count; i++)
        if (p.attributes.normal.getY(i) > 0.9) k.toArray(p.attributes.color.array as Float32Array, i * 3);
    return this;
  }
  /** Pointed-arch opening painted on a face that looks along +z or +x. */
  door(x: number, y: number, z: number, face: "x" | "z", w: number, h: number, c: string) {
    return this.at(
      new THREE.ShapeGeometry(archShape(w, h), 14),
      x + (face === "x" ? 0.015 : 0),
      y,
      z + (face === "z" ? 0.015 : 0),
      c,
      face === "x" ? Math.PI / 2 : 0,
    );
  }
  /** A wall pierced by n arches, thickness d, looking along +z or +x. */
  arcade(
    x: number,
    y: number,
    z: number,
    face: "x" | "z",
    w: number,
    h: number,
    d: number,
    n: number,
    c: string,
    aw = 0.66,
    ah = 0.76,
  ) {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    const p = w / n;
    for (let i = 0; i < n; i++) {
      const a = -w / 2 + p * (i + 0.5),
        r = (p * aw) / 2,
        t = h * ah - r;
      s.lineTo(a - r, 0);
      s.lineTo(a - r, t);
      s.absarc(a, t, r, Math.PI, 0, true);
      s.lineTo(a + r, 0);
    }
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h);
    s.lineTo(-w / 2, h);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 12 });
    g.translate(0, 0, -d / 2);
    return this.at(g, x, y, z, c, face === "x" ? Math.PI / 2 : 0);
  }
  /** Solid stairs that climb along dir from (x,y,z). */
  stairs(
    x: number,
    y: number,
    z: number,
    dir: V3,
    n: number,
    w: number,
    rise: number,
    run: number,
    c: string,
    base = y,
  ) {
    for (let i = 0; i < n; i++)
      this.box(
        x + dir[0] * run * (i + 0.5),
        base,
        z + dir[2] * run * (i + 0.5),
        dir[0] ? run : w,
        y - base + rise * (i + 1),
        dir[2] ? run : w,
        c,
      );
    return this;
  }
  battlement(x: number, y: number, z: number, w: number, d: number, c: string, s = 0.36) {
    for (let a = -w / 2 + s / 2; a <= w / 2; a += s * 1.9) {
      this.box(x + a, y, z + d / 2 - s / 2, s, s, s, c);
      this.box(x + a, y, z - d / 2 + s / 2, s, s, s, c);
    }
    for (let a = -d / 2 + s / 2; a <= d / 2; a += s * 1.9) {
      this.box(x + w / 2 - s / 2, y, z + a, s, s, s, c);
      this.box(x - w / 2 + s / 2, y, z + a, s, s, s, c);
    }
    return this;
  }
  mesh(m: THREE.Material) {
    const o = new THREE.Mesh(mergeGeometries(this.parts, false)!, m);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    o.castShadow = o.receiveShadow = true;
    return o;
  }
}
export function archShape(w: number, h: number) {
  const s = new THREE.Shape(),
    r = w / 2;
  s.moveTo(-r, 0);
  s.lineTo(r, 0);
  s.lineTo(r, h - r);
  s.absarc(0, h - r, r, 0, Math.PI, false);
  s.closePath();
  return s;
}

/** Flat pieces from raw corners (counter-clockwise quads or triangles). Used where a solid must have a side cut away. */
export function facets(list: V3[][]) {
  const p: number[] = [];
  for (const f of list) {
    p.push(...f[0], ...f[1], ...f[2]);
    if (f[3]) p.push(...f[0], ...f[2], ...f[3]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return g;
}

export function paint(w: number, h: number, f: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  f(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Letters cut into stone: dark cut, bright lower lip. */
export function carve(
  text: string,
  font: string,
  w: number,
  h: number,
  dark: string,
  light: string,
  weight = 400,
) {
  const t = paint(1024, Math.round((1024 * h) / w), (g) => {
    const H = g.canvas.height;
    let s = H * 0.86;
    g.font = `${weight} ${s}px ${font}`;
    const m = g.measureText(text).width;
    if (m > 980) {
      s *= 980 / m;
      g.font = `${weight} ${s}px ${font}`;
    }
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = light;
    g.fillText(text, 512 + 5, H / 2 + 6);
    g.fillStyle = dark;
    g.fillText(text, 512, H / 2);
  });
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    mist(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })),
  );
}

/** The small square tile drawn over whatever can be pulled along. */
export const handle = () =>
  paint(96, 96, (g) => {
    g.lineWidth = 6;
    g.fillStyle = "#fff8ea";
    g.strokeStyle = "#3a2b56";
    g.translate(48, 48);
    g.rotate(Math.PI / 4);
    g.beginPath();
    g.roundRect(-27, -27, 54, 54, 5);
    g.fill();
    g.stroke();
    g.rotate(-Math.PI / 4);
    g.lineJoin = g.lineCap = "round";
    for (const d of [-1, 1]) {
      g.beginPath();
      g.moveTo(d * 8, -9);
      g.lineTo(d * 18, 0);
      g.lineTo(d * 8, 9);
      g.stroke();
    }
  });

/** Eased share of a run between two moments. */
export const seg = (k: number, a: number, b: number) => smooth(span(k, a, b));
/** Up and down again between two moments. */
export const hop = (k: number, a: number, b: number) => Math.sin(span(k, a, b) * Math.PI);
/** Lands with a little overshoot. */
export const pop = (k: number, a: number, b: number) => {
  const x = span(k, a, b) - 1;
  return 1 + 2.4 * x * x * x + 1.4 * x * x;
};

export const roundRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(),
    x = -w / 2,
    y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
};

/** A name on a small paper tag. It keeps its size on screen however far the view zooms; w and h are in CSS pixels. */
export type Tag = THREE.Sprite & { userData: { w: number; h: number } };
export function tag(text: string, font: string, below = false): Tag {
  const q = 3,
    probe = document.createElement("canvas").getContext("2d")!;
  probe.font = `800 ${15 * q}px ${font}`;
  const w = Math.ceil(probe.measureText(text).width / q) + 20,
    h = 36;
  const map = paint(w * q, h * q, (g) => {
    g.scale(q, q);
    g.fillStyle = "#3a2b56";
    g.beginPath();
    g.moveTo(w / 2 - 7, below ? 10 : 26);
    g.lineTo(w / 2 + 7, below ? 10 : 26);
    g.lineTo(w / 2, below ? 0 : 36);
    g.fill();
    if (below) g.translate(0, 8);
    g.beginPath();
    g.roundRect(0, 0, w, 28, 5);
    g.fill();
    g.fillStyle = "#fffaf0";
    g.beginPath();
    g.roundRect(2, 2, w - 4, 24, 3.5);
    g.fill();
    g.fillStyle = "#3a2b56";
    g.font = `800 15px ${font}`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, 14.8);
  });
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }),
  ) as Tag;
  s.center.set(0.5, below ? 1 : 0);
  s.renderOrder = 15;
  s.userData.w = w;
  s.userData.h = h;
  return s;
}

/** A painted face, lit evenly so that its words stay readable. */
export function face(
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
  px = 100,
) {
  const map = paint(Math.round(w * px), Math.round(h * px), (g) => draw(g, w * px, h * px));
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    mist(new THREE.MeshBasicMaterial({ map, transparent: true })),
  );
}
/** A standing slab with a painted front. It looks along +z until it is turned. */
export function board(
  mat: THREE.Material,
  w: number,
  h: number,
  d: number,
  c: string,
  draw: (g: CanvasRenderingContext2D, w: number, h: number) => void,
) {
  const g = new THREE.Group(),
    f = face(w - 0.24, h - 0.24, draw);
  f.position.set(0, h / 2, d / 2 + 0.012);
  g.add(new Build().soft(0, 0, 0, w, h, d, c, 0.09).mesh(mat), f);
  return g;
}

/** Many copies of one small thing. */
export class Crowd {
  mesh: THREE.InstancedMesh;
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private s = new THREE.Vector3();
  private p = new THREE.Vector3();
  private c = new THREE.Color();
  constructor(b: Build, mat: THREE.Material, n: number) {
    const one = b.mesh(mat);
    this.mesh = new THREE.InstancedMesh(one.geometry, mat, n);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    for (let i = 0; i < n; i++) this.color(i, "#ffffff");
  }
  set(i: number, x: number, y: number, z: number, s = 1, ry = 0, rx = 0) {
    this.q.setFromEuler(this.e.set(rx, ry, 0));
    this.mesh.setMatrixAt(
      i,
      this.m.compose(this.p.set(x, y, z), this.q, this.s.setScalar(Math.max(s, 1e-4))),
    );
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  color(i: number, c: string) {
    this.mesh.setColorAt(i, this.c.set(c));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
/** A little person, white so that each copy can take its own colour. */
export const pawn = (h = 1) =>
  new Build()
    .cyl(0, 0, 0, 0.24 * h, 0.62 * h, "#ffffff", 0.09 * h, 14)
    .ball(0, 0.74 * h, 0, 0.17 * h, "#fff6ea");
