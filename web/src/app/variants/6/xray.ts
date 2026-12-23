import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** Two worlds occupy the same space. A fragment belongs to the X-ray world when it is
 *  between the portal plane (x = 0) and the exit plane (x = uExit), and the lens swaps the two. */
export const U = {
  uLens: { value: new THREE.Vector3(-999, -999, 0) },
  uOrg: { value: 1 },
  uMet: { value: 1 },
  uBW: { value: 0 },
  uTime: { value: 0 },
  uLine: { value: 1 },
  uExit: { value: 60 },
};
const MASK = /* glsl */ `
uniform vec3 uLens; uniform float uExit; varying vec3 vWP;
bool scanned(){ return (vWP.x > 0.0 && vWP.x < uExit) != (distance(gl_FragCoord.xy, uLens.xy) < uLens.z); }
`;
const WP = /* glsl */ `
vec4 wp6 = vec4(position,1.0);
#ifdef USE_INSTANCING
 wp6 = instanceMatrix * wp6;
#endif
vWP = (modelMatrix * wp6).xyz;`;

export type Cls = "o" | "g" | "m" | "d";
export type Mat = { c: string; x: Cls; k: number; r?: number; m?: number };
const TINT: Record<Cls, [number, number, number]> = {
  o: [0.955, 0.56, 0.16],
  g: [0.27, 0.66, 0.32],
  m: [0.13, 0.38, 0.77],
  d: [0.05, 0.13, 0.32],
};
const CI: Record<Cls, number> = { o: 0, g: 0.4, m: 1, d: 1 };

/** cut: outer skins. Over a scanned bag the lens saws the near half of the skin away, so the real contents show inside. */
const CUT = /* glsl */ `
float lens6 = distance(gl_FragCoord.xy, uLens.xy) / max(uLens.z, 1.0);
bool near6 = vWP.x > 0.0 && vWP.x < uExit && dot(vWP - vBag, cameraPosition - vBag) > 0.0;
if (near6 && lens6 < 0.82) discard;`;
export function patchReal(mat: THREE.MeshStandardMaterial, rm: boolean, cut = false) {
  const uHi = { value: 0 };
  mat.userData.uHi = uHi;
  mat.onBeforeCompile = (s) => {
    s.uniforms.uLens = U.uLens;
    s.uniforms.uExit = U.uExit;
    s.uniforms.uHi = uHi;
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vWP;${cut ? "varying vec3 vBag;" : ""}${rm ? "attribute vec2 aRM; varying vec2 vRM;" : ""}`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>\n${WP}${rm ? "vRM=aRM;" : ""}${cut ? "vBag = modelMatrix[3].xyz + vec3(0.0,0.9,0.0);" : ""}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uHi;${MASK}${rm ? "varying vec2 vRM;" : ""}${cut ? "varying vec3 vBag;" : ""}`,
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>\nif (scanned()) discard;${cut ? CUT : ""}`,
      )
      .replace(
        "#include <dithering_fragment>",
        `gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0,0.36,0.08), step(min(abs(vWP.x),abs(vWP.x-uExit)),0.022)*0.95);\ngl_FragColor.rgb += uHi*vec3(.22,.16,0.);${cut ? "if (near6 && lens6 < 0.86) gl_FragColor.rgb = vec3(1.0,0.36,0.08);" : ""}`,
      );
    if (rm)
      s.fragmentShader = s.fragmentShader
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vRM.x;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vRM.y;");
  };
  mat.customProgramCacheKey = () => (rm ? "v6rm" : "v6") + (cut ? "cut" : "");
  return mat;
}
export const realMat = (cut = false) =>
  patchReal(
    new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, envMapIntensity: 0.9 }),
    true,
    cut,
  );

const mult = {
  transparent: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.DstColorFactor,
  blendDst: THREE.ZeroFactor,
} as const;
export function xrayMat() {
  return new THREE.ShaderMaterial({
    ...mult,
    uniforms: { ...U, uHi: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute vec3 aAbs; attribute float aCls; varying vec3 vAbs; varying float vCls; varying vec3 vN; varying vec3 vV; varying vec3 vWP;
      void main(){ vAbs=aAbs; vCls=aCls; ${WP}
        vec3 n = normal;
        #ifdef USE_INSTANCING
          n = mat3(instanceMatrix)*n;
        #endif
        vN = normalize(normalMatrix*n); vec4 mv = viewMatrix*vec4(vWP,1.0); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: /* glsl */ `
      ${MASK}
      uniform float uOrg,uMet,uBW,uHi,uTime,uLine; varying vec3 vAbs; varying float vCls; varying vec3 vN; varying vec3 vV;
      void main(){
        if(!scanned()) discard;
        float f = 1.0-abs(dot(normalize(vN),normalize(vV)));
        float k = 0.42 + 1.15*pow(f,2.4);
        float w = mix(uOrg,uMet,smoothstep(0.0,1.0,vCls));
        k *= w*(1.0+uHi*(0.75+0.35*sin(uTime*7.0)));
        vec3 T = exp(-vAbs*k);
        if(uBW>0.5) T = vec3(exp(-dot(vAbs,vec3(.34,.33,.33))*k));
        gl_FragColor = vec4(T,1.0);
      }`,
  });
}

type V3 = [number, number, number];
const M4 = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  ONE = new THREE.Vector3(1, 1, 1);
/** Collects primitives and bakes them into one geometry that both worlds share. */
export class Kit {
  parts: THREE.BufferGeometry[] = [];
  add(g0: THREE.BufferGeometry, p: V3, mat: Mat, rot: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (g !== g0) g0.dispose();
    for (const n of Object.keys(g.attributes)) if (n !== "position" && n !== "normal") g.deleteAttribute(n);
    M4.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...rot)), ONE.clone().set(...s));
    g.applyMatrix4(M4);
    const n = g.attributes.position.count,
      col = new Float32Array(n * 3),
      ab = new Float32Array(n * 3),
      cl = new Float32Array(n),
      rm = new Float32Array(n * 2);
    const c = new THREE.Color(mat.c),
      t = TINT[mat.x];
    for (let i = 0; i < n; i++) {
      col.set([c.r, c.g, c.b], i * 3);
      ab.set([-Math.log(t[0]) * mat.k, -Math.log(t[1]) * mat.k, -Math.log(t[2]) * mat.k], i * 3);
      cl[i] = CI[mat.x];
      rm.set([mat.r ?? 0.7, mat.m ?? 0], i * 2);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("aAbs", new THREE.BufferAttribute(ab, 3));
    g.setAttribute("aCls", new THREE.BufferAttribute(cl, 1));
    g.setAttribute("aRM", new THREE.BufferAttribute(rm, 2));
    this.parts.push(g);
    return this;
  }
  box(w: number, h: number, d: number, p: V3, m: Mat, r = 0, rot?: V3) {
    return this.add(
      r > 0
        ? new RoundedBoxGeometry(w, h, d, r > 0.08 ? 4 : 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
        : new THREE.BoxGeometry(w, h, d),
      p,
      m,
      rot,
    );
  }
  cyl(r1: number, r2: number, h: number, p: V3, m: Mat, rot?: V3, seg = 24, open = false) {
    return this.add(new THREE.CylinderGeometry(r1, r2, h, seg, 1, open), p, m, rot);
  }
  sph(r: number, p: V3, m: Mat, s?: V3) {
    return this.add(new THREE.SphereGeometry(r, 28, 18), p, m, [0, 0, 0], s);
  }
  tor(r: number, t: number, p: V3, m: Mat, rot?: V3, arc = Math.PI * 2, s?: V3) {
    return this.add(new THREE.TorusGeometry(r, t, 8, 36, arc), p, m, rot, s);
  }
  tube(pts: V3[], r: number, m: Mat, closed = false) {
    return this.add(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          pts.map((q) => new THREE.Vector3(...q)),
          closed,
        ),
        pts.length * 10,
        r,
        8,
        closed,
      ),
      [0, 0, 0],
      m,
    );
  }
  ext(sh: THREE.Shape, d: number, p: V3, m: Mat, rot?: V3, bevel = 0) {
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: d,
      bevelEnabled: bevel > 0,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 14,
    });
    g.translate(0, 0, -d / 2);
    return this.add(g, p, m, rot);
  }
  geo() {
    const g = mergeGeometries(this.parts, false)!;
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    g.computeBoundingSphere();
    return g;
  }
  /** One object in both worlds. own=true gives it private highlight uniforms. */
  duo(shared?: { real: THREE.Material; xray: THREE.Material }): Duo {
    const g = this.geo(),
      group = new THREE.Group() as Duo["group"];
    const rm = shared?.real ?? realMat(),
      xm = shared?.xray ?? xrayMat();
    const real = new THREE.Mesh(g, rm),
      xray = new THREE.Mesh(g, xm);
    real.castShadow = true;
    real.receiveShadow = true;
    xray.renderOrder = 5;
    group.add(real, xray);
    return {
      group,
      real,
      xray,
      hi(v) {
        (rm.userData.uHi as { value: number }).value = v;
        (xm as THREE.ShaderMaterial).uniforms.uHi.value = v;
      },
    };
  }
}
export type Duo = { group: THREE.Group; real: THREE.Mesh; xray: THREE.Mesh; hi(v: number): void };

/** Printed ink: opaque print in the real world, metal-blue ink in the X-ray world. */
export function decal(cv: HTMLCanvasElement, w: number, h: number, cls: Cls = "m", k = 1): THREE.Group {
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const g = new THREE.PlaneGeometry(w, h),
    grp = new THREE.Group();
  const r = new THREE.Mesh(
    g,
    patchReal(
      new THREE.MeshStandardMaterial({
        map: tex,
        transparent: true,
        roughness: 1,
        envMapIntensity: 0.15,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
      false,
    ),
  );
  const t = TINT[cls].map((v) => -Math.log(v) * k) as V3;
  const x = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      ...mult,
      uniforms: { ...U, map: { value: tex }, uAbs: { value: new THREE.Vector3(...t) } },
      vertexShader: `varying vec2 vUv; varying vec3 vWP; void main(){ vUv=uv; ${WP} gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.0);} `,
      fragmentShader: `${MASK} uniform sampler2D map; uniform vec3 uAbs; uniform float uMet,uBW; varying vec2 vUv;
      void main(){ if(!scanned()) discard; float a=texture2D(map,vUv).a*uMet; vec3 T=exp(-uAbs*a); if(uBW>.5) T=vec3(exp(-dot(uAbs,vec3(.33))*a)); gl_FragColor=vec4(T,1.0);} `,
    }),
  );
  x.renderOrder = 6;
  r.renderOrder = 1;
  grp.add(r, x);
  return grp;
}
