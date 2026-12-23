/* Print shop: halftone toon shading, ink outlines, burst rooms and lettering. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const C = {
  cyan: "#00aeef",
  mag: "#ec008c",
  yel: "#ffde00",
  ink: "#111111",
  paper: "#f6efdc",
  white: "#fffdf5",
  sky: "#9fe0f6",
  pink: "#ff9dcb",
  red: "#ee2a24",
  green: "#12a656",
  skin: "#c98855",
  blue: "#1b4fa8",
  grey: "#c9c4b4",
};
export type V3 = [number, number, number];

const raw = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

const DOTS = `float dots(vec2 p, float size){ p = mat2(.7071,-.7071,.7071,.7071) * p / size; vec2 q = fract(p) - .5; return length(q); }`;
const WAVE = `uniform float uT; uniform float uWave; vec3 wave(vec3 p){ if (uWave == 0.) return p; float k = (.5 - p.y) * uWave; p.z += sin(p.y * 6. + p.x * 3. - uT * 3.2) * .9 * k * 4. - k * 5.; p.x *= .62 + k * .55; return p; }`;

export function createInk() {
  const trash: { dispose(): void }[] = [],
    keep = <T extends { dispose(): void }>(x: T) => {
      trash.push(x);
      return x;
    };
  const shared = { uT: { value: 0 }, uDot: { value: 7 }, uAspect: { value: 1.6 } };
  const mats = new Map<string, THREE.ShaderMaterial>(),
    hulls = new Map<THREE.BufferGeometry, THREE.BufferGeometry>(),
    inks = new Map<string, THREE.ShaderMaterial>();

  const toon = (hex: string, wave = 0) => {
    const id = hex + wave;
    let m = mats.get(id);
    if (m) return m;
    m = keep(
      new THREE.ShaderMaterial({
        uniforms: {
          ...shared,
          uC: { value: raw(hex) },
          uWave: { value: wave },
          // faces get lighter dots, or they read as stubble
          uDark: { value: hex === C.skin ? 0.45 : 1 },
        },
        vertexShader: `${WAVE} varying vec3 vN; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix * vec4(wave(position),1.); vP = mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }`,
        fragmentShader: `uniform vec3 uC; uniform float uDot; uniform float uDark; varying vec3 vN; varying vec3 vP; ${DOTS}
        void main(){ ${wave ? "vec3 n = normalize(cross(dFdx(vP), dFdy(vP)));" : "vec3 n = normalize(vN);"} if(!gl_FrontFacing) n = -n; vec3 L = normalize(vec3(-.55,.72,.55)); float l = dot(n,L);
          vec3 shade = uC * mix(vec3(.45,.4,.62), vec3(.62), .25); float r = clamp((.52 - l) * .95, 0., .78) * uDark;
          float d = dots(gl_FragCoord.xy, uDot); vec3 c = mix(uC, shade, 1. - smoothstep(r - .07, r + .07, d));
          float g = dot(n, normalize(L + normalize(-vP))); c = mix(c, vec3(1.,.995,.96), smoothstep(.975,.982,g) * .92);
          gl_FragColor = vec4(c,1.); }`,
        side: wave ? THREE.DoubleSide : THREE.FrontSide,
      }),
    );
    mats.set(id, m);
    return m;
  };
  const ink = (w: number, wave = 0) => {
    const id = `${w}/${wave}`;
    let m = inks.get(id);
    if (m) return m;
    m = keep(
      new THREE.ShaderMaterial({
        uniforms: { ...shared, uW: { value: w }, uWave: { value: wave } },
        side: THREE.BackSide,
        vertexShader: `${WAVE} uniform float uW; uniform float uAspect; void main(){ vec4 c = projectionMatrix * modelViewMatrix * vec4(wave(position),1.); vec3 n = normalMatrix * normal; vec2 e = normalize(n.xy + 1e-5); c.xy += e * vec2(1./uAspect,1.) * uW * min(c.w,11.) * .0062; if (uWave > 0.) c.z += .003 * c.w; gl_Position = c; }`,
        fragmentShader: `void main(){ gl_FragColor = vec4(.067,.067,.067,1.); }`,
      }),
    );
    inks.set(id, m);
    return m;
  };
  const hull = (g: THREE.BufferGeometry) => {
    let h = hulls.get(g);
    if (h) return h;
    const c = g.clone();
    c.deleteAttribute("normal");
    if (c.getAttribute("uv")) c.deleteAttribute("uv");
    h = keep(mergeVertices(c, 1e-3));
    h.computeVertexNormals();
    c.dispose();
    hulls.set(g, h);
    return h;
  };

  const G = {
    box: keep(new RoundedBoxGeometry(1, 1, 1, 2, 0.07) as THREE.BufferGeometry),
    ball: keep(new THREE.SphereGeometry(0.5, 28, 18)),
    cyl: keep(new THREE.CylinderGeometry(0.5, 0.5, 1, 28)),
    cone: keep(new THREE.ConeGeometry(0.5, 1, 24)),
    tor: keep(new THREE.TorusGeometry(0.5, 0.13, 10, 30)),
    cap: keep(new THREE.CapsuleGeometry(0.5, 1, 6, 16)),
    chest: keep(new THREE.CylinderGeometry(0.62, 0.36, 1, 20)),
    cloth: keep(new THREE.BoxGeometry(1, 1, 0.03, 10, 20, 1)),
    plane: keep(new THREE.PlaneGeometry(1, 1)),
    star: keep(starGeo(5, 0.5, 0.23, 0.16)),
    bolt: keep(
      polyGeo(
        [
          [0.12, 1],
          [-0.55, -0.12],
          [-0.08, -0.12],
          [-0.3, -1],
          [0.55, 0.2],
          [0.1, 0.2],
          [0.45, 1],
        ],
        0.32,
      ),
    ),
    gear: keep(starGeo(10, 0.5, 0.39, 0.2)),
  };
  const add = (
    parent: THREE.Object3D,
    g: keyof typeof G | THREE.BufferGeometry,
    color: string,
    p: V3 = [0, 0, 0],
    sc: V3 | number = 1,
    r: V3 = [0, 0, 0],
    o: { line?: number; wave?: number } = {},
  ) => {
    const geo = typeof g === "string" ? G[g] : g,
      m = new THREE.Mesh(geo, toon(color, o.wave));
    m.position.set(...p);
    m.rotation.set(...r);
    if (typeof sc === "number") m.scale.setScalar(sc);
    else m.scale.set(...sc);
    const line = o.line ?? 1;
    if (line) {
      const h = new THREE.Mesh(hull(geo), ink(line, o.wave));
      h.raycast = () => {};
      m.add(h);
    }
    parent.add(m);
    return m;
  };
  const group = (parent: THREE.Object3D, p: V3 = [0, 0, 0], sc = 1, r: V3 = [0, 0, 0]) => {
    const g = new THREE.Group();
    g.position.set(...p);
    g.scale.setScalar(sc);
    g.rotation.set(...r);
    parent.add(g);
    return g;
  };

  const picture = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    draw(cv.getContext("2d")!);
    const t = keep(new THREE.CanvasTexture(cv));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  const decal = (
    parent: THREE.Object3D,
    t: THREE.Texture,
    w: number,
    h: number,
    p: V3,
    r: V3 = [0, 0, 0],
    top = false,
  ) => {
    const m = new THREE.Mesh(
      G.plane,
      keep(
        new THREE.MeshBasicMaterial({
          map: t,
          transparent: true,
          alphaTest: top ? 0 : 0.4,
          toneMapped: false,
          depthTest: !top,
          side: THREE.DoubleSide,
        }),
      ),
    );
    m.scale.set(w, h, 1);
    m.position.set(...p);
    m.rotation.set(...r);
    if (top) m.renderOrder = 50;
    parent.add(m);
    return m;
  };
  /** One wall of a panel room. mode 0 = rays from the middle, 1 = plain with dots that grow with depth */
  const wall = (
    parent: THREE.Object3D,
    a: string,
    b: string,
    mode: 0 | 1,
    p: V3,
    w: number,
    h: number,
    r: V3 = [0, 0, 0],
    eye: [number, number] = [0, 0],
  ) => {
    const m = new THREE.Mesh(
      G.plane,
      keep(
        new THREE.ShaderMaterial({
          uniforms: {
            ...shared,
            uA: { value: raw(a) },
            uB: { value: raw(b) },
            uS: { value: new THREE.Vector2(w, h) },
            uE: { value: new THREE.Vector2(...eye) },
          },
          vertexShader: `varying vec2 vU; uniform vec2 uS; void main(){ vU = (uv - .5) * uS; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
          fragmentShader: `uniform vec3 uA; uniform vec3 uB; uniform vec2 uS; uniform vec2 uE; uniform float uT; varying vec2 vU; ${DOTS}
        void main(){ ${
          mode
            ? `float r = clamp(.62 * (vU.y / uS.y + .5), 0., .7); float d = dots(vU, .42); vec3 c = mix(uB, uA, (1. - smoothstep(r-.05,r+.05,d)) );`
            : `vec2 q = vU - uE; float a = atan(q.y,q.x) + uT * .02; float s = step(0., sin(a * 13.)); float l = length(q); float r = clamp((l - 1.6) * .13, 0., .72); float d = dots(vU, .34); float k = 1. - smoothstep(r-.05,r+.05,d); vec3 c = mix(uA, uB, s); c = mix(c, mix(uB, uA, s), k * .75); c = mix(vec3(1.,.99,.93), c, smoothstep(.3, 3.6, l + s * .5));`
        }
          gl_FragColor = vec4(c,1.); }`,
        }),
      ),
    );
    m.position.set(...p);
    m.rotation.set(...r);
    m.scale.set(w, h, 1);
    parent.add(m);
    return m;
  };
  const shadowMat = keep(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 vU; void main(){ vU = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 vU; ${DOTS} void main(){ float l = length(vU) * 2.; float r = (1. - l) * 1.15; float d = dots(vU, .036); if (d > r) discard; gl_FragColor = vec4(.067,.067,.067,.9); }`,
    }),
  );
  const shadow = (parent: THREE.Object3D, p: V3, w: number, d: number) => {
    const m = new THREE.Mesh(G.plane, shadowMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(...p);
    m.scale.set(w, d, 1);
    m.raycast = () => {};
    parent.add(m);
    return m;
  };
  return {
    shared,
    G,
    keep,
    add,
    group,
    picture,
    decal,
    wall,
    shadow,
    toon,
    dispose() {
      trash.forEach((x) => x.dispose());
    },
  };
}
export type Ink = ReturnType<typeof createInk>;

function polyGeo(pts: number[][], depth: number) {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.03,
    bevelThickness: 0.03,
    bevelSegments: 2,
  });
  g.translate(0, 0, -depth / 2);
  return g as THREE.BufferGeometry;
}
function starGeo(n: number, R: number, r: number, depth: number) {
  const p: number[][] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / n,
      k = i % 2 ? r : R;
    p.push([Math.cos(a) * k, Math.sin(a) * k]);
  }
  return polyGeo(p, depth);
}
/** Jagged burst with a word in it. */
export function paintBurst(
  c: CanvasRenderingContext2D,
  word: string,
  font: string,
  fill = C.yel,
  back = C.mag,
  seed = 1,
) {
  const W = c.canvas.width,
    H = c.canvas.height,
    path = (k: number, ox: number, oy: number) => {
      c.beginPath();
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2,
          j = i % 2 ? 0.66 : 0.88 + 0.12 * Math.sin(i * 7.3 + seed);
        c.lineTo(W / 2 + ox + Math.cos(a) * W * 0.47 * j * k, H / 2 + oy + Math.sin(a) * H * 0.47 * j * k);
      }
      c.closePath();
    };
  c.lineJoin = "round";
  path(1, 8, 9);
  c.fillStyle = C.ink;
  c.fill();
  path(1, 0, 0);
  c.fillStyle = back;
  c.fill();
  c.lineWidth = 9;
  c.strokeStyle = C.ink;
  c.stroke();
  path(0.8, 0, 0);
  c.fillStyle = fill;
  c.fill();
  c.stroke();
  c.translate(W / 2, H / 2);
  c.rotate(-0.12);
  c.textAlign = "center";
  c.textBaseline = "middle";
  let px = 170;
  c.font = `${px}px ${font}`;
  px *= Math.min(1.2, (W * 0.58) / c.measureText(word).width);
  c.font = `${px}px ${font}`;
  c.lineWidth = 22;
  c.fillStyle = C.ink;
  c.strokeText(word, 7, 9);
  c.strokeText(word, 0, 0);
  c.fillStyle = C.white;
  c.fillText(word, 0, 0);
}
