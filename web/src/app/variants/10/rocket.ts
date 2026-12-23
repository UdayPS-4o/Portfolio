import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Fonts } from "./textures";
import * as T from "./textures";

export const M = {
  white: new THREE.MeshStandardMaterial({ color: "#f2f2ee", roughness: 0.55, metalness: 0.05 }),
  red: new THREE.MeshStandardMaterial({ color: "#fc3d21", roughness: 0.5 }),
  black: new THREE.MeshStandardMaterial({ color: "#1a1a1b", roughness: 0.6 }),
  metal: new THREE.MeshStandardMaterial({ color: "#a9adb3", roughness: 0.32, metalness: 0.85 }),
  bell: new THREE.MeshStandardMaterial({
    color: "#6d625b",
    roughness: 0.38,
    metalness: 0.8,
    side: THREE.DoubleSide,
  }),
  gold: new THREE.MeshStandardMaterial({
    color: "#d79a3a",
    roughness: 0.36,
    metalness: 0.65,
    flatShading: true,
  }),
  grey: new THREE.MeshStandardMaterial({ color: "#a7a9ac", roughness: 0.8 }),
  concrete: new THREE.MeshStandardMaterial({ color: "#d8cdbf", roughness: 0.95 }),
  solar: new THREE.MeshStandardMaterial({
    color: "#1b4fa3",
    roughness: 0.3,
    metalness: 0.35,
    side: THREE.DoubleSide,
  }),
};

export const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, rz = 0, ry = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rz) g.rotateZ(rz);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return g;
};
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], sh = true) => {
  const o = new THREE.Mesh(g, m);
  o.castShadow = sh;
  o.receiveShadow = sh;
  return o;
};
/** A strut between two points. */
export function strut(a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const d = b.clone().sub(a),
    g = new THREE.BoxGeometry(r, d.length(), r);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  const c = a.clone().add(b).multiplyScalar(0.5);
  g.translate(c.x, c.y, c.z);
  return g;
}
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function bell(r: number, h: number) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    pts.push(new THREE.Vector2(r * (0.32 + 0.68 * Math.pow(t, 0.62)), -h * t));
  }
  const g = new THREE.LatheGeometry(pts, 28);
  return g;
}
function bellRings(r: number, h: number) {
  const gs: THREE.BufferGeometry[] = [];
  for (const t of [0.3, 0.62, 0.99]) {
    const g = new THREE.TorusGeometry(r * (0.32 + 0.68 * Math.pow(t, 0.62)) + 0.012, 0.022, 6, 28);
    g.rotateX(Math.PI / 2);
    g.translate(0, -h * t, 0);
    gs.push(g);
  }
  return mergeGeometries(gs)!;
}

const PLUME_V = `varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vP=mv.xyz; gl_Position=projectionMatrix*mv; }`;
const PLUME_F = `varying vec2 vUv; varying vec3 vN; varying vec3 vP; uniform float t; uniform float power; uniform float vac; uniform vec3 hot; uniform vec3 cool;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float d=1.-vUv.y; float f=abs(dot(normalize(vN),normalize(-vP)));
 float ns=n(vec2(vUv.x*18.,d*7.-t*9.))*.6+n(vec2(vUv.x*40.,d*16.-t*16.))*.4;
 float a=pow(f,mix(1.3,2.2,vac))*pow(1.-d,mix(.9,1.5,vac))*smoothstep(0.,.03,d+.02);
 a*=mix(.62+ns*.75,.5+ns*.25,vac);
 float shock=pow(.5+.5*cos(d*mix(46.,20.,vac)),8.)*exp(-d*5.)*(1.-vac);
 vec3 c=mix(cool,hot,clamp(pow(1.-d,2.6)*f*1.5+shock,0.,1.));
 gl_FragColor=vec4(c,clamp(a*power*mix(1.25,.95,vac)+shock*.3*power,0.,1.)); }`;
export function plume(r0: number, r1: number, len: number, vac: number, hot: string, cool: string) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    pts.push(
      new THREE.Vector2(
        vac
          ? r0 + (r1 - r0) * Math.pow(t, 0.6)
          : (r0 + (r1 - r0) * Math.sin(t * Math.PI * 0.62)) * (1 - t * t * 0.55),
        -len * t,
      ),
    );
  }
  const g = new THREE.LatheGeometry(pts, 32);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  const m = new THREE.ShaderMaterial({
    vertexShader: PLUME_V,
    fragmentShader: PLUME_F,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      t: { value: 0 },
      power: { value: 0 },
      vac: { value: vac },
      hot: { value: new THREE.Color(hot) },
      cool: { value: new THREE.Color(cool) },
    },
  });
  const o = new THREE.Mesh(g, m);
  o.frustumCulled = false;
  o.visible = false;
  return o;
}

/* The engine flame. One quad that turns around the thrust axis to face the camera, so it stays round from any side.
   air: 1 at sea level (tight, shock diamonds) .. 0 in vacuum (wide, thin). Output is premultiplied: bright parts cover the sky, edges only add light. */
const BURN_V = `varying vec2 q; uniform float wide; void main(){ vec4 o=modelViewMatrix*vec4(0.,position.y,0.,1.); vec3 ax=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz); vec3 sd=normalize(cross(ax,normalize(-o.xyz))+vec3(1e-4,0.,0.)); float k=length((modelMatrix*vec4(1.,0.,0.,0.)).xyz); q=vec2(position.x*2.,-position.y); o.xyz+=sd*position.x*2.*wide*k; gl_Position=projectionMatrix*o; }`;
const BURN_F = `varying vec2 q; uniform float t; uniform float power; uniform float air; uniform float wide; uniform float r0; uniform float cells;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ float d=clamp(q.y,0.,1.), x=q.x*wide;
 float w1=n(vec2(x*2.2/r0*.6+3.,d*9.-t*7.)), w2=n(vec2(x*5./r0*.6,d*24.-t*15.));
 float turb=(w1*.65+w2*.35-.5);
 float rs=r0*(1.+.55*sin(min(d*2.4,1.57))+d*.5), rv=r0*(1.+5.2*pow(d,.62));
 float r=mix(rv,rs,air); float s=abs(x+turb*r*.5*d)/r;
 float body=1.-smoothstep(mix(.1,.42,air),1.02+turb*.35,s);
 float tail=pow(1.-d,mix(1.6,.85,air)); tail*=smoothstep(0.,.35,(1.-d)+turb*1.1*air);
 float core=(1.-smoothstep(.0,.78-d*.35,abs(x)/(r0*(1.+.35*d))))*pow(1.-d,mix(5.,1.7,air));
 float u=fract(d*cells+.12), m=1.-abs(2.*u-1.), sx=abs(x)/r0;
 float dia=smoothstep(0.,.3,m*.82-sx)*exp(-d*mix(9.,3.1,air))*step(.02,d);
 float disk=smoothstep(.16,0.,abs(u-.0)+abs(sx)*.1)*smoothstep(.62,.3,sx)*exp(-d*mix(9.,3.4,air));
 float heat=clamp(core*1.05+dia*.95+disk*.7,0.,1.);
 vec3 rim=mix(vec3(1.,.36,.1),vec3(1.,.27,.05),air), mid=mix(vec3(1.,.66,.34),vec3(1.,.63,.16),air);
 vec3 c=mix(rim,mid,smoothstep(.25,.95,body*tail)); c=mix(c,vec3(1.,.93,.72),smoothstep(.2,.62,heat)); c=mix(c,vec3(1.),smoothstep(.6,1.,heat));
 heat*=smoothstep(1.,.8,abs(q.x)); body*=smoothstep(1.,.75,abs(q.x));
 float a=clamp(body*tail*mix(.62,1.05,air)+heat,0.,1.)*clamp(power,0.,1.)*(.94+.06*sin(t*41.));
 gl_FragColor=vec4(c*a,a*mix(.72,.88,max(air,heat))); }`;
export function burner(r0: number, len: number, wide: number, cells: number) {
  const g = new THREE.PlaneGeometry(1, 1, 1, 12);
  g.translate(0, -0.5, 0);
  const m = new THREE.ShaderMaterial({
    vertexShader: BURN_V,
    fragmentShader: BURN_F,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      t: { value: 0 },
      power: { value: 0 },
      air: { value: 1 },
      wide: { value: wide },
      r0: { value: r0 },
      cells: { value: cells },
    },
  });
  const o = new THREE.Mesh(g, m);
  o.scale.y = len;
  o.userData.len = len;
  o.frustumCulled = false;
  o.visible = false;
  o.renderOrder = 3;
  return o;
}
/** Soft light around a hot point: additive, always facing the camera. */
export function glow(size: number, color: string) {
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      c: { value: new THREE.Color(color).convertLinearToSRGB() },
      k: { value: 0 },
      size: { value: size },
    },
    vertexShader:
      "varying vec2 q; uniform float size; void main(){ q=position.xy*2.; vec4 o=modelViewMatrix*vec4(0.,0.,0.,1.); o.xy+=position.xy*size; gl_Position=projectionMatrix*o; }",
    fragmentShader:
      "varying vec2 q; uniform vec3 c; uniform float k; void main(){ float r=length(q); float a=pow(max(0.,1.-r),2.6)+.5*pow(max(0.,1.-r*2.4),2.); gl_FragColor=vec4(c*a*k,1.); }",
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  o.frustumCulled = false;
  o.visible = false;
  o.renderOrder = 4;
  return o;
}

/** The vehicle. y = 0 is the engine plane, about 20 units tall. */
export function buildRocket(f: Fonts) {
  const root = new THREE.Group(),
    stage1 = new THREE.Group(),
    stage2 = new THREE.Group();
  const paint = (map: THREE.Texture) =>
    new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.04 });

  // bells glow from the lip upwards while they burn
  const heat = T.heatTexture(),
    hotBell = () =>
      Object.assign(M.bell.clone(), {
        emissive: new THREE.Color("#ffffff"),
        emissiveMap: heat,
        emissiveIntensity: 0,
      }),
    bell1 = hotBell(),
    bell2 = hotBell();
  // --- first stage, 1.3 .. 9.3
  const b1 = mesh(new THREE.CylinderGeometry(1, 1, 8, 56, 1, true), paint(T.stage1Texture(f)));
  b1.position.y = 5.3;
  b1.rotation.y = Math.PI;
  stage1.add(b1);
  const skirt = mesh(new THREE.CylinderGeometry(1, 1.16, 0.7, 48), M.black);
  skirt.position.y = 1.05;
  stage1.add(skirt);
  const plate = mesh(new THREE.CylinderGeometry(1.1, 1.0, 0.16, 48), M.metal);
  plate.position.y = 0.66;
  stage1.add(plate);
  const bells: THREE.BufferGeometry[] = [],
    rings: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4,
      r = i === 4 ? 0 : 0.66;
    for (const [src, dst] of [
      [bell(0.36, 0.86), bells],
      [bellRings(0.36, 0.86), rings],
    ] as const) {
      src.translate(Math.cos(a) * r, 0.62, Math.sin(a) * r);
      dst.push(src);
    }
  }
  stage1.add(mesh(mergeGeometries(bells)!, bell1), mesh(mergeGeometries(rings)!, M.metal));
  // fins
  const fs = new THREE.Shape();
  fs.moveTo(0, 0);
  fs.lineTo(0.95, -0.55);
  fs.lineTo(0.95, 0.25);
  fs.lineTo(0, 1.9);
  const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.07, bevelEnabled: false });
  fg.translate(1.0, 0.85, -0.035);
  for (let i = 0; i < 4; i++) {
    const m = mesh(fg, i % 2 ? M.red : M.white);
    m.rotation.y = (i * Math.PI) / 2 + Math.PI / 4;
    stage1.add(m);
  }
  // interstage and grid fins
  const inter = mesh(
    new THREE.CylinderGeometry(1, 1, 1.3, 48, 1, true),
    new THREE.MeshStandardMaterial({ map: T.interstageTexture(), roughness: 0.7, side: THREE.DoubleSide }),
  );
  inter.position.y = 9.95;
  stage1.add(inter);
  const cap = mesh(new THREE.SphereGeometry(0.98, 36, 12, 0, 7, 0, Math.PI / 2), M.metal);
  cap.scale.y = 0.42;
  cap.position.y = 9.3;
  stage1.add(cap);
  const grid: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 5; k++) {
    grid.push(box(0.05, 0.9, 0.09, 1.2 + k * 0.17, 0, 0), box(0.72, 0.04, 0.09, 1.54, -0.42 + k * 0.21, 0));
  }
  const gg = mergeGeometries(grid)!;
  const gridFins: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const m = mesh(gg, M.metal);
    m.position.y = 8.95;
    m.rotation.y = (i * Math.PI) / 2;
    stage1.add(m);
    gridFins.push(m);
  }
  // --- second stage 10.6 .. 14.6
  const b2 = mesh(new THREE.CylinderGeometry(1, 1, 4, 56, 1, true), paint(T.stage2Texture(f)));
  b2.position.y = 12.6;
  b2.rotation.y = Math.PI;
  stage2.add(b2);
  const dome = mesh(new THREE.SphereGeometry(1, 36, 12, 0, 7, Math.PI / 2, Math.PI / 2), M.metal);
  dome.scale.y = 0.4;
  dome.position.y = 10.6;
  stage2.add(dome);
  const vb = mesh(bell(0.56, 1.15), bell2),
    vr = mesh(bellRings(0.56, 1.15), M.metal);
  vb.position.y = vr.position.y = 10.3;
  stage2.add(vb, vr);
  const top = mesh(new THREE.CylinderGeometry(1.06, 1.0, 0.16, 48), M.metal);
  top.position.y = 14.62;
  stage2.add(top);
  const tanks: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 8; i++) {
    const g = new THREE.SphereGeometry(0.15, 12, 10);
    g.translate(Math.cos((i / 8) * 6.283) * 0.72, 10.32, Math.sin((i / 8) * 6.283) * 0.72);
    tanks.push(g);
  }
  stage2.add(mesh(mergeGeometries(tanks)!, M.gold));
  // cold gas pods
  for (let i = 0; i < 4; i++) {
    const p = mesh(box(0.2, 0.34, 0.16), M.black);
    const a = (i * Math.PI) / 2 + 0.4;
    p.position.set(Math.cos(a) * 1.05, 14.1, Math.sin(a) * 1.05);
    p.rotation.y = -a;
    stage2.add(p);
  }
  // --- fairing halves 14.7 .. 19.9
  const prof: THREE.Vector2[] = [
    new THREE.Vector2(1.02, 0),
    new THREE.Vector2(1.28, 0.42),
    new THREE.Vector2(1.28, 2.5),
  ];
  for (let i = 1; i <= 16; i++) {
    const t = i / 16;
    prof.push(new THREE.Vector2(1.28 * Math.sqrt(Math.max(0, 1 - Math.pow(t, 1.9))), 2.5 + 2.7 * t));
  }
  const halves = [0, 1].map((k) => {
    const piv = new THREE.Group();
    const g = new THREE.LatheGeometry(prof, 28, k * Math.PI + Math.PI / 2, Math.PI);
    const mat = paint(T.fairingTexture(k));
    const o = mesh(g, mat);
    const inner = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({ color: "#c9b27c", roughness: 0.6, side: THREE.BackSide }),
    );
    o.add(inner);
    piv.add(o);
    piv.position.y = 14.7;
    stage2.add(piv);
    return piv;
  });
  const p1 = burner(0.98, 17, 5.5, 6);
  p1.position.y = -0.12;
  stage1.add(p1);
  const p2 = burner(0.46, 9, 4.6, 5);
  p2.position.y = 9.22;
  stage2.add(p2);
  const g1 = glow(15, "#ff7a2a"),
    g2 = glow(5.5, "#ff8a40");
  g1.position.y = -0.9;
  g2.position.y = 9;
  stage1.add(g1);
  stage2.add(g2);
  root.add(stage1, stage2);
  return { root, stage1, stage2, halves, gridFins, p1, p2, g1, g2, bell1, bell2 };
}

/** Pad, tower, clamps, horizon furniture. */
export function buildPad() {
  const g = new THREE.Group();
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(700, 48),
    new THREE.MeshStandardMaterial({ map: T.groundTexture(), roughness: 1 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -3.2;
  ground.receiveShadow = true;
  g.add(ground);
  // the launch site itself, drawn sharp enough for the camera that looks straight down on it
  const near = new THREE.Mesh(
    new THREE.CircleGeometry(130, 64),
    new THREE.MeshStandardMaterial({ map: T.siteTexture(), roughness: 1, transparent: true }),
  );
  near.rotation.x = -Math.PI / 2;
  near.position.y = -3.17;
  near.receiveShadow = true;
  near.renderOrder = -5;
  near.material.polygonOffset = true;
  near.material.polygonOffsetFactor = -1;
  near.material.polygonOffsetUnits = -6;
  g.add(near);
  // firelight thrown on the pad
  const burn = new THREE.Mesh(
    new THREE.CircleGeometry(30, 40),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { k: { value: 0 } },
      vertexShader:
        "varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader:
        "varying vec2 q; uniform float k; void main(){ float r=length(q); gl_FragColor=vec4(vec3(1.,.45,.12)*pow(max(0.,1.-r),2.)*k,1.); }",
    }),
  );
  burn.rotation.x = -Math.PI / 2;
  burn.position.y = -2.6;
  burn.visible = false;
  g.add(burn);
  const deck = mergeGeometries([
    box(4.6, 2.2, 16, -4.1, -2, 0),
    box(4.6, 2.2, 16, 4.1, -2, 0),
    box(12.8, 1.6, 4, 0, -2.4, -7),
    box(24, 0.7, 24, 0, -3, 0),
  ])!;
  g.add(mesh(deck, M.concrete));
  const flat = (a: THREE.BufferGeometry[], m: THREE.Material) => {
    const o = mesh(mergeGeometries(a)!, m);
    g.add(o);
    return o;
  };
  // launch table with hold-downs
  const table: THREE.BufferGeometry[] = [
    box(5, 0.35, 0.8, 0, -1, 1.7),
    box(5, 0.35, 0.8, 0, -1, -1.7),
    box(0.8, 0.35, 4, 1.9, -1, 0),
    box(0.8, 0.35, 4, -1.9, -1, 0),
  ];
  flat(table, M.grey);
  const stripes: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) stripes.push(box(0.26, 0.37, 0.06, -2.2 + i * 0.55, -1, 2.1, 0.5));
  flat(stripes, M.black);
  const clamps: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Group(),
      a = (i * Math.PI) / 2;
    const c = mesh(
      mergeGeometries([
        box(0.3, 1.9, 0.36, 0, 0.9, 0),
        box(0.5, 0.22, 0.4, -0.18, 1.8, 0),
        box(0.16, 1.2, 0.2, 0.3, 0.5, 0, 0.5),
      ])!,
      M.red,
    );
    p.add(c);
    p.position.set(Math.cos(a) * 1.75, -0.9, Math.sin(a) * 1.75);
    p.rotation.y = -a;
    g.add(p);
    clamps.push(p);
  }
  // tower lattice
  const tw: THREE.BufferGeometry[] = [],
    X = -5.2,
    Z = -2.4,
    s = 1.15,
    L = 14,
    H = 1.6;
  const corners = [
    [-s, -s],
    [s, -s],
    [s, s],
    [-s, s],
  ];
  for (const [x, z] of corners) tw.push(box(0.2, L * H, 0.2, X + x, -1 + (L * H) / 2, Z + z));
  for (let i = 0; i <= L; i++)
    for (let c = 0; c < 4; c++) {
      const [x, z] = corners[c],
        [x2, z2] = corners[(c + 1) % 4],
        y = -1 + i * H;
      tw.push(strut(V(X + x, y, Z + z), V(X + x2, y, Z + z2), 0.11));
      if (i < L)
        tw.push(
          strut(
            V(X + (i % 2 ? x : x2), y, Z + (i % 2 ? z : z2)),
            V(X + (i % 2 ? x2 : x), y + H, Z + (i % 2 ? z2 : z)),
            0.075,
          ),
        );
    }
  tw.push(box(0.1, 1.7, 0.1, X, -1 + L * H + 0.85, Z));
  flat(tw, M.red);
  const floors: THREE.BufferGeometry[] = [];
  for (let i = 1; i <= L; i += 2) floors.push(box(2.6, 0.07, 2.6, X, -1 + i * H, Z));
  floors.push(box(0.9, L * H, 0.9, X, -1 + (L * H) / 2, Z));
  flat(floors, M.grey);
  // swing arms
  const arms: THREE.Group[] = [];
  for (const [y, len] of [
    [8.8, 3.9],
    [13.4, 3.9],
    [17.2, 3.6],
  ]) {
    const p = new THREE.Group();
    p.position.set(X + s, y, Z + s);
    const parts = [
      box(len, 0.09, 0.09, len / 2, 0.55, 0.32),
      box(len, 0.09, 0.09, len / 2, 0.55, -0.32),
      box(len, 0.09, 0.7, len / 2, -0.1, 0),
      box(0.35, 0.95, 0.9, len, 0.2, 0),
    ];
    for (let i = 0; i < 6; i++) {
      parts.push(
        strut(V((i * len) / 6, -0.1, 0.32), V(((i + 1) * len) / 6, 0.55, 0.32), 0.05),
        box(0.05, 0.65, 0.05, (i * len) / 6, 0.22, -0.32),
      );
    }
    p.add(mesh(mergeGeometries(parts)!, M.white));
    p.rotation.y = -0.2;
    g.add(p);
    arms.push(p);
  }
  // floodlight masts, one per poll station
  const lamps: THREE.Mesh[] = [];
  for (const [x, z] of [
    [0.5, -13],
    [3.8, -12.5],
    [10.5, -11],
    [13.6, -12],
  ]) {
    flat(
      [
        strut(V(x - 0.5, -2.8, z), V(x, 9, z), 0.12),
        strut(V(x + 0.5, -2.8, z), V(x, 9, z), 0.12),
        box(1.9, 0.9, 0.16, x, 9.3, z),
      ],
      M.grey,
    );
    const l = new THREE.Mesh(
      mergeGeometries(
        [0, 1, 2].flatMap((i) => [
          box(0.46, 0.32, 0.1, x - 0.6 + i * 0.6, 9.5, z + (z > 0 ? -0.12 : 0.12)),
          box(0.46, 0.32, 0.1, x - 0.6 + i * 0.6, 9.1, z + (z > 0 ? -0.12 : 0.12)),
        ]),
      )!,
      new THREE.MeshBasicMaterial({ color: "#8c7f74" }),
    );
    g.add(l);
    lamps.push(l);
  }
  // water tower, tanks and assembly building
  const wt = mesh(new THREE.SphereGeometry(1.7, 24, 16), M.white);
  wt.position.set(21, 6.8, -26);
  g.add(wt);
  flat(
    [0, 1, 2, 3].map((i) =>
      strut(
        V(21 + Math.cos(i * 1.57) * 2, -3, -26 + Math.sin(i * 1.57) * 2),
        V(21 + Math.cos(i * 1.57) * 1.1, 6, -26 + Math.sin(i * 1.57) * 1.1),
        0.16,
      ),
    ),
    M.white,
  );
  // propellant tanks, far out by the assembly building so they never sit behind the button
  const tk = [0, 1].flatMap((i) => {
    const x = 46 + i * 7,
      z = -112,
      c = new THREE.SphereGeometry(2.6, 24, 16);
    c.translate(x, 1.4, z);
    const b = new THREE.CylinderGeometry(2.72, 2.72, 0.3, 24);
    b.translate(x, 1.4, z);
    return [
      c,
      b,
      ...[0, 1, 2, 3].map((k) =>
        strut(
          V(x + Math.cos(k * 1.57 + 0.6) * 2.5, -3.2, z + Math.sin(k * 1.57 + 0.6) * 2.5),
          V(x + Math.cos(k * 1.57 + 0.6) * 2.3, 1.2, z + Math.sin(k * 1.57 + 0.6) * 2.3),
          0.22,
        ),
      ),
    ];
  });
  flat(
    tk.map((p) => (p.index ? p.toNonIndexed() : p)),
    M.white,
  );
  flat([box(26, 24, 18, 78, 9, -120), box(12, 9, 12, 58, 1, -116)], M.concrete);
  flat([box(4, 20, 0.4, 72, 7, -110.8), box(4, 20, 0.4, 84, 7, -110.8)], M.black);
  flat([box(5, 5, 0.3, 78, 15, -110.7)], M.red);
  const fence: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 40; i++) fence.push(box(0.07, 1.4, 0.07, -39 + i * 2, -2.5, 17));
  fence.push(box(80, 0.05, 0.05, 0, -1.9, 17), box(80, 0.05, 0.05, 0, -2.4, 17));
  flat(fence, M.grey);
  return { group: g, arms, clamps, lamps, burn };
}
