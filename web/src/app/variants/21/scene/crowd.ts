/* The crowd: up to nine thousand people in one draw call. Where they go is worked out here on the processor (so they
   can be called, parted and picked), how they walk is worked out in the vertex shader. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, rng, smooth } from "../../_shared/kit";
import type { Formation } from "./shapes";

export const MAX = 9000;
/** The one who always walks the other way. */
export const ROGUE = 0;
export const ITEM = { none: 0, parcel: 1, ticket: 2, sheet: 3, cap: 4, order: 5 } as const;
/** Direction the shadows fall, per metre of height. */
export const SUN = { x: 1.05, z: -0.42 };

const PART = { torso: 0, head: 1, legL: 2, legR: 3, armL: 4, armR: 5, item: 6, hair: 7 };

function personGeometry(fine: boolean) {
  const tag = (g: THREE.BufferGeometry, part: number) => {
    const n = g.attributes.position.count;
    g.setAttribute("part", new THREE.BufferAttribute(new Float32Array(n).fill(part), 1));
    g.deleteAttribute("uv");
    return g;
  };
  const seg = fine ? 8 : 5,
    at = (g: THREE.BufferGeometry, x: number, y: number, z = 0) => g.translate(x, y, z);
  const body = new THREE.LatheGeometry(
    [
      [0.13, 0.36],
      [0.175, 0.44],
      ...(fine ? [[0.17, 0.6]] : []),
      [0.19, 0.7],
      [0.12, 0.81],
      [0.0, 0.83],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    seg,
  ).scale(1, 1, 0.72);
  const limb = (r0: number, r1: number, h: number) =>
    new THREE.CylinderGeometry(r0, r1, h, fine ? 5 : 3, 1, true);
  const parts = [
    tag(body, PART.torso),
    tag(at(new THREE.SphereGeometry(0.135, fine ? 9 : 6, fine ? 6 : 4), 0, 0.95), PART.head),
    tag(at(limb(0.075, 0.06, 0.42), -0.085, 0.21), PART.legL),
    tag(at(limb(0.075, 0.06, 0.42), 0.085, 0.21), PART.legR),
    tag(at(limb(0.05, 0.045, 0.36), -0.215, 0.58), PART.armL),
    tag(at(limb(0.05, 0.045, 0.36), 0.215, 0.58), PART.armR),
    tag(new THREE.BoxGeometry(1, 1, 1), PART.item),
    tag(
      at(
        new THREE.SphereGeometry(0.15, fine ? 9 : 6, fine ? 3 : 2, 0, Math.PI * 2, 0, Math.PI * 0.52).rotateX(-0.35),
        0,
        0.965,
        -0.012,
      ),
      PART.hair,
    ),
  ];
  return mergeGeometries(parts)!;
}

const POSE = /* glsl */ `
attribute float part; attribute vec4 iPos; attribute vec4 iAnim; attribute float iItem; attribute float iSeed; attribute vec3 iCol;
uniform float uTime;
void turn(inout vec3 p, inout vec3 n, float a, float y0){ float c=cos(a), s=sin(a); p.y-=y0; p.yz=vec2(c*p.y-s*p.z, s*p.y+c*p.z); n.yz=vec2(c*n.y-s*n.z, s*n.y+c*n.z); p.y+=y0; }
void pose(inout vec3 p, inout vec3 n){
  float ph=iAnim.x, walk=iAnim.y, arm=iAnim.w;
  float sway=sin(uTime*1.7+iSeed*40.)*(1.-walk);
  if(part>1.5&&part<2.5) turn(p,n,sin(ph)*walk*.8,.42);
  else if(part>2.5&&part<3.5) turn(p,n,-sin(ph)*walk*.8,.42);
  else if(part>3.5&&part<4.5) turn(p,n,mix(-sin(ph)*walk*.7+sway*.05,-2.95+sway*.12,arm),.73);
  else if(part>4.5&&part<5.5) turn(p,n,mix(sin(ph)*walk*.7-sway*.05,-2.95-sway*.12,arm),.73);
  else if(part>5.5&&part<6.5){
    vec3 size=vec3(0.), at=vec3(0.,1.3,0.);
    if(iItem>.5&&iItem<1.5){ size=vec3(.5,.4,.44); at.y=1.32; }
    else if(iItem>1.5&&iItem<2.5){ size=vec3(.62,.36,.05); at.y=1.38; }
    else if(iItem>2.5&&iItem<3.5){ size=vec3(.5,.62,.05); at.y=1.45; }
    else if(iItem>3.5&&iItem<4.5){ size=vec3(.46,.05,.46); at.y=1.13; }
    else if(iItem>4.5){ size=vec3(.62,.62,.62); at.y=1.42; }
    p=p*size+at;
  }
  if(part<1.5||part>3.5) p.y+=abs(cos(ph))*walk*.05;
  p.x+=sway*.012*p.y;
  p*=iAnim.z*(.93+iSeed*.14);
  float c=cos(iPos.w), s=sin(iPos.w);
  p.xz=vec2(c*p.x+s*p.z, -s*p.x+c*p.z); n.xz=vec2(c*n.x+s*n.z, -s*n.x+c*n.z);
}`;

const VERT = /* glsl */ `${POSE}
uniform float uFar;
varying vec3 vCol; varying vec3 vN;
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
void main(){
  vec3 p=position, n=normal; pose(p,n);
  vec3 skin=iSeed<.3?vec3(.96,.76,.6):iSeed<.62?vec3(.78,.54,.38):vec3(.5,.32,.22);
  float h=fract(iSeed*7.31);
  vec3 legs=h<.3?vec3(.13,.15,.3):h<.55?vec3(.22,.22,.24):h<.8?vec3(.9,.86,.78):vec3(.3,.4,.62);
  float cap=fract(iSeed*13.7);
  vec3 hair=cap<.72?iCol*.96:cap<.9?vec3(.12,.09,.1):vec3(.45,.26,.14); // most wear a cap in the colour of their shirt
  vec3 c=iCol*(.9+.14*fract(iSeed*23.));
  if(part>.5&&part<1.5) c=skin; else if(part>1.5&&part<3.5) c=legs;
  else if(part>5.5&&part<6.5) c=iItem<1.5?vec3(.86,.62,.38):iItem<2.5?vec3(1.,.83,.22):iItem<3.5?vec3(1.,.99,.96):iItem<4.5?vec3(.1,.11,.2):vec3(1.,.83,.22);
  else if(part>6.5) c=hair;
  // seen from far away a person is a few pixels: let the shirt win, or a white crowd turns grey
  if(part<5.5||part>6.5) c=mix(c,iCol,uFar);
  vCol=lin(c); vN=n;
  gl_Position=projectionMatrix*viewMatrix*vec4(p+iPos.xyz,1.);
}`;
const FRAG = /* glsl */ `
varying vec3 vCol; varying vec3 vN;
void main(){
  vec3 n=normalize(vN);
  float sun=max(dot(n,normalize(vec3(-1.05,1.,.42))),0.);
  gl_FragColor=vec4(vCol*(mix(vec3(.5,.52,.66),vec3(.82,.82,.86),n.y*.5+.5)*.72+vec3(1.,.93,.8)*sun*.62),1.);
  #include <colorspace_fragment>
}`;
const SHADOW_VERT = /* glsl */ `${POSE}
void main(){
  vec3 p=position, n=normal; pose(p,n);
  p.x+=p.y*${SUN.x.toFixed(2)}; p.z+=p.y*${SUN.z.toFixed(2)}; p.y=.035;
  gl_Position=projectionMatrix*viewMatrix*vec4(p+iPos.xyz,1.);
}`;

export type Crowd = ReturnType<typeof createCrowd>;

export function createCrowd(o: { fine: boolean; origins: THREE.Vector3[]; forms: Formation[] }) {
  const N = MAX + 1,
    r = rng(2121);
  const pos = new Float32Array(N * 4),
    anim = new Float32Array(N * 4),
    item = new Float32Array(N),
    col = new Uint8Array(N * 3),
    seed = Float32Array.from({ length: N }, () => r()),
    lane = Float32Array.from({ length: N }, () => r() * 2 - 1);
  const dyn = <T extends THREE.InstancedBufferAttribute>(a: T) => {
    a.setUsage(THREE.DynamicDrawUsage);
    return a;
  };
  const shared = {
    iPos: dyn(new THREE.InstancedBufferAttribute(pos, 4)),
    iAnim: dyn(new THREE.InstancedBufferAttribute(anim, 4)),
    iItem: dyn(new THREE.InstancedBufferAttribute(item, 1)),
    iCol: dyn(new THREE.InstancedBufferAttribute(col, 3, true)),
    iSeed: new THREE.InstancedBufferAttribute(seed, 1),
  };
  const live = [shared.iPos, shared.iAnim, shared.iItem, shared.iCol];
  const instanced = (base: THREE.BufferGeometry) => {
    const g = new THREE.InstancedBufferGeometry();
    g.index = base.index;
    for (const k of ["position", "normal", "part"]) g.setAttribute(k, base.getAttribute(k));
    for (const [k, a] of Object.entries(shared)) g.setAttribute(k, a);
    return g;
  };
  const uTime = { value: 0 },
    uFar = { value: 0 };
  // small crowds get the rounder figure; from the height of a large one nobody could tell
  const plain = instanced(personGeometry(false)),
    round = o.fine ? instanced(personGeometry(true)) : plain;
  const people = new THREE.Mesh(
    round,
    new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime, uFar } }),
  );
  // every pixel is darkened once, however many shadows fall on it
  const shade = new THREE.Mesh(
    plain,
    new THREE.ShaderMaterial({
      vertexShader: SHADOW_VERT,
      fragmentShader: `uniform float uFar; void main(){gl_FragColor=vec4(.05,.03,.16,mix(.3,.17,uFar));}`,
      uniforms: { uTime, uFar },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      stencilWrite: true,
      stencilFunc: THREE.NotEqualStencilFunc,
      stencilRef: 1,
      stencilZPass: THREE.ReplaceStencilOp,
    }),
  );
  shade.renderOrder = 2;
  people.renderOrder = 3;
  people.frustumCulled = shade.frustumCulled = false;

  /* what the visitor does to them */
  const pointer = { on: false, x: 0, z: 0, r: 2.6 },
    call = { x: 0, z: 0, until: -1 },
    cheer = { x: 0, z: 0, at: -99 },
    slot = new Int32Array(N),
    line: { x: number; y: number; z: number }[] = [];
  let lineUntil = -1,
    now = 0,
    used = 1,
    fresh = true,
    rogueY = 0,
    rogueV = 0;

  const sample = { x: 0, y: 0, z: 0 };
  function update(dt: number, step: number, t: number) {
    now = t;
    uTime.value = t;
    const last = o.forms.length - 1,
      i = Math.min(last, Math.floor(step + 1e-4)),
      j = Math.min(last, i + 1),
      f = clamp(step - i),
      A = o.forms[i],
      B = o.forms[j],
      a0 = o.origins[i],
      b0 = o.origins[j],
      moving = f > 0.004;
    used = Math.max(A.n, moving ? B.n : 0) + 1;
    const lineOn = line.length > 0 && t < lineUntil,
      callOn = t < call.until;
    if (line.length && !lineOn) {
      line.length = 0;
      slot.fill(0);
    }
    const cheerT = t - cheer.at,
      rr = pointer.r;
    for (let k = 1; k < used; k++) {
      const q = k - 1,
        inA = q < A.n,
        inB = q < B.n,
        u = moving ? smooth((f - 0.08 - seed[k] * 0.3) / 0.54) : 0;
      let x: number, y: number, z: number, s: number, rot: number, arm: number, it: number;
      if (inA && inB && u > 0 && u < 1) {
        const ax = A.x[q] + a0.x,
          az = A.z[q] + a0.z,
          bend = Math.sin(u * Math.PI);
        x = ax + (B.x[q] + b0.x - ax) * u;
        z = az + (B.z[q] + b0.z - az) * u + lane[k] * bend * 9;
        y = A.y[q] + (B.y[q] - A.y[q]) * u;
        s = A.s[q] + (B.s[q] - A.s[q]) * u;
        rot = 0;
        arm = 0;
        it = u < 0.5 ? A.item[q] : B.item[q];
      } else {
        const useB = inB && (u >= 1 || !inA),
          F = useB ? B : A,
          c = useB ? b0 : a0;
        x = F.x[q] + c.x;
        z = F.z[q] + c.z;
        y = F.y[q];
        s = F.s[q] * (inA && inB ? 1 : useB ? u : 1 - u);
        rot = F.r[q];
        arm = F.arm[q];
        it = F.item[q];
      }
      const C = inB && (u >= 0.5 || !inA) ? B : A,
        ci = q * 3,
        o3 = k * 3;
      col[o3] = C.c[ci];
      col[o3 + 1] = C.c[ci + 1];
      col[o3 + 2] = C.c[ci + 2];
      const o4 = k * 4;
      let ease = 6.5 + seed[k] * 5;
      if (lineOn && slot[k]) {
        const L = line[slot[k] - 1];
        x = L.x;
        z = L.z;
        y = L.y;
        ease *= 0.6;
        arm = 0;
        s *= 1.45; // the line has to read against the crowd: taller, and in white
        col[o3] = col[o3 + 1] = col[o3 + 2] = 255;
      } else if (callOn) {
        const dx = x - call.x,
          dz = z - call.z,
          d = Math.hypot(dx, dz);
        if (d < 9) {
          const w = (1.2 + d * 0.34) / (d || 1);
          x = call.x + dx * w;
          z = call.z + dz * w;
          rot = Math.atan2(-dx, -dz);
          arm = 1;
          ease *= 0.7;
        }
      }
      if (pointer.on && !lineOn) {
        const dx = x - pointer.x,
          dz = z - pointer.z,
          d2 = dx * dx + dz * dz;
        if (d2 < rr * rr) {
          const d = Math.sqrt(d2) || 0.01,
            w = (rr - d) * 0.75;
          x += (dx / d) * w;
          z += (dz / d) * w;
        }
      }
      if (cheerT < 4.5) {
        const w = cheerT - Math.hypot(x - cheer.x, z - cheer.z) * 0.022;
        if (w > 0 && w < 2.4) {
          arm = 1;
          y += Math.abs(Math.sin(w * 7.5 + seed[k])) * 0.55 * (1 - w / 2.4);
        }
      }
      const snap = fresh || C.jump[q] === 1;
      if (C.jump[q]) C.jump[q] = 0;
      const e = snap ? 1 : 1 - Math.exp(-ease * dt),
        px = pos[o4],
        pz = pos[o4 + 2],
        nx = px + (x - px) * e,
        nz = pz + (z - pz) * e;
      const vx = nx - px,
        vz = nz - pz,
        v = snap ? 0 : Math.sqrt(vx * vx + vz * vz) / Math.max(dt, 0.004);
      pos[o4] = nx;
      pos[o4 + 1] += (y - pos[o4 + 1]) * (snap ? 1 : 1 - Math.exp(-14 * dt));
      pos[o4 + 2] = nz;
      const walk = clamp((v - 0.25) / 2.2),
        want = walk > 0.12 ? Math.atan2(vx, vz) : rot;
      let dr = want - pos[o4 + 3];
      dr -= Math.round(dr / 6.28318) * 6.28318;
      pos[o4 + 3] += dr * (snap ? 1 : 1 - Math.exp(-10 * dt));
      anim[o4] = (anim[o4] + Math.min(v, 5) * dt * 4.2 + (walk > 0 ? dt * 3 : 0)) % 6.28318;
      anim[o4 + 1] += (walk - anim[o4 + 1]) * (1 - Math.exp(-9 * dt));
      anim[o4 + 2] = s;
      anim[o4 + 3] += (arm - anim[o4 + 3]) * (snap ? 1 : 1 - Math.exp(-9 * dt));
      item[k] = it;
    }
    fresh = false;
    rogue(dt, i, f, a0, b0);
    people.geometry = used > 3400 ? plain : round;
    plain.instanceCount = round.instanceCount = used;
    for (const a of live) {
      a.clearUpdateRanges(); // only the people who are here have to be sent
      a.addUpdateRange(0, used * a.itemSize);
      a.needsUpdate = true;
    }
  }

  /* the one in lime who walks from right to left, whatever the others do */
  const path = { reach: 30, z: 14 };
  let along = 0.2;
  function rogue(dt: number, i: number, f: number, a0: THREE.Vector3, b0: THREE.Vector3) {
    along = (along + (dt * 2.6) / (path.reach * 2)) % 1;
    const e = smooth(f),
      cx = a0.x + (b0.x - a0.x) * e,
      cz = a0.z + (b0.z - a0.z) * e;
    rogueV -= 9 * dt;
    rogueY = Math.max(0, rogueY + rogueV * dt);
    pos[0] = cx + path.reach * (1 - along * 2);
    pos[1] = rogueY;
    pos[2] = cz + path.z + Math.sin(along * 19) * 0.5;
    pos[3] = -Math.PI / 2;
    anim[0] = (anim[0] + dt * 9) % 6.28318;
    anim[1] = 1;
    anim[2] = 1.7 * smooth(Math.min(along, 1 - along) * 14);
    anim[3] = rogueY > 0.02 ? 1 : 0;
    col[0] = 190;
    col[1] = 255;
    col[2] = 40;
  }

  const v = new THREE.Vector3();
  return {
    group: [shade, people],
    pos,
    pointer,
    path,
    /** How tall a person is on the screen, in pixels. */
    set height(px: number) {
      uFar.value = 0.8 * (1 - smooth((px - 8) / 14));
    },
    get used() {
      return used;
    },
    update,
    /** Everybody stands in place at once, without walking there. */
    settle() {
      fresh = true;
    },
    /** Everyone near this place comes running. */
    callTo(x: number, z: number) {
      Object.assign(call, { x, z, until: now + 1.9 });
    },
    /** Arms up and jumping, spreading outwards from a place. */
    cheerFrom(x: number, z: number) {
      Object.assign(cheer, { x, z, at: now });
    },
    /** People leave their places to stand on a drawn line. */
    drawTo(x: number, z: number, y = 0) {
      const before = line[line.length - 2];
      if (before && Math.hypot(before.x - x, before.z - z) < 0.55) return;
      if (line.length > 900) return;
      let nx = 0,
        nz = 0.3;
      if (before) {
        const d = Math.hypot(x - before.x, z - before.z);
        nx = (-(z - before.z) / d) * 0.3;
        nz = ((x - before.x) / d) * 0.3;
        const more = Math.min(90, Math.floor(d / 0.62));
        for (let m = 1; m < more; m++) {
          const c = m / more;
          place(before.x + (x - before.x) * c, before.z + (z - before.z) * c, nx, nz, c < 0.5 ? before.y : y);
        }
      }
      place(x, z, nx, nz, y);
    },
    release(after = 4.5) {
      lineUntil = now + after;
    },
    jumpRogue() {
      rogueV = 5.2;
      rogueY = 0.05;
    },
    /** Who is under this point of the screen (in -1..1)? Returns -1 when nobody is near. */
    pick(nx: number, ny: number, camera: THREE.Camera, w: number, h: number, reach = 20) {
      let best = reach * reach,
        who = -1;
      for (let k = 0; k < used; k++) {
        if (anim[k * 4 + 2] < 0.2) continue;
        v.set(pos[k * 4], pos[k * 4 + 1] + 0.6, pos[k * 4 + 2]).project(camera);
        const dx = ((v.x - nx) * w) / 2,
          dy = ((v.y - ny) * h) / 2,
          d = (dx * dx + dy * dy) * (k === ROGUE ? 0.2 : 1);
        if (d < best) {
          best = d;
          who = k;
        }
      }
      return who;
    },
    dispose() {
      plain.dispose();
      round.dispose();
      people.material.dispose();
      shade.material.dispose();
    },
  };
  function place(x: number, z: number, nx: number, nz: number, y: number) {
    for (const side of [1, -1]) {
      const X = x + nx * side,
        Z = z + nz * side;
      line.push({ x: X, y, z: Z });
      let best = 1e9,
        who = 0;
      for (let k = 1; k < used; k++) {
        if (slot[k]) continue;
        const d = (pos[k * 4] - X) ** 2 + (pos[k * 4 + 2] - Z) ** 2;
        if (d < best && anim[k * 4 + 2] > 0.5) {
          best = d;
          who = k;
        }
      }
      if (who) slot[who] = line.length;
    }
    lineUntil = now + 60;
  }
}
