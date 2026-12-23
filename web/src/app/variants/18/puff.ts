import * as THREE from "three";

export type Air = { uAir: { value: number }; uPoke: { value: THREE.Vector3 } };
type G = CanvasRenderingContext2D;
/** All the 2D drawings use 100 units per metre, origin in the middle, y down. */
export type Draw = (g: G) => void;

const HEAD = `uniform float uAir; uniform vec3 uPoke; attribute float aEdge;
vec3 wrinkle(vec2 p, float e){ // height and slope of the creases: loose folds when flat, small puckers along the seam when tight
  float loose = clamp(1.0-uAir,0.0,1.0), a = 0.13*loose, b = 0.022*exp(-e*5.0)*(1.6-min(uAir,1.4));
  vec2 k1=vec2(3.1,4.7),k2=vec2(-5.3,2.2),k3=vec2(13.0,9.0),k4=vec2(-10.0,14.0);
  float s1=dot(p,k1)+1.7*sin(p.x*1.9),s2=dot(p,k2)+1.3*sin(p.y*2.3),s3=dot(p,k3),s4=dot(p,k4);
  return vec3(a*(sin(s1)+0.7*sin(s2))+b*(sin(s3)+sin(s4)), a*(cos(s1)*k1+0.7*cos(s2)*k2)+b*(cos(s3)*k3+cos(s4)*k4));
}`;
/** Teaches a glossy material to breathe: thickness follows uAir, a finger leaves a dent at uPoke. */
function breathe(m: THREE.Material, air: Air) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uAir = air.uAir;
    sh.uniforms.uPoke = air.uPoke;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace(
        "#include <beginnormal_vertex>",
        `vec3 wr = wrinkle(position.xy, aEdge); vec2 pd = position.xy-uPoke.xy; float pe = uPoke.z*exp(-dot(pd,pd)/0.4), pf = 1.0-pe;
        float nz = abs(normal.z)<0.02 ? 0.02*sign(normal.z+1e-6) : normal.z;
        vec3 objectNormal = normalize(vec3(normal.xy*uAir*pf - nz*(position.z*uAir*pe*pd*5.0 + wr.yz), nz));`,
      )
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = vec3(position.xy*(1.0+0.05*(uAir-1.0)), position.z*uAir*pf + wr.x);",
      );
  };
  m.customProgramCacheKey = () => "breathe";
}

export function gloss(o: THREE.MeshPhysicalMaterialParameters = {}) {
  return new THREE.MeshPhysicalMaterial({ roughness: 0.16, ior: 1.75, metalness: 0, ...o });
}

/** Cuts a drawing out of two sheets of vinyl, welds the edge and works out the shape it takes when full of air. */
export function puff(
  w: number,
  h: number,
  base: string,
  draw: Draw,
  o: { fat?: number; n?: number; seam?: string; flange?: number } = {},
) {
  const n = o.n ?? 78,
    cell = Math.max(w, h) / n,
    nx = Math.ceil(w / cell) + 1,
    ny = Math.ceil(h / cell) + 1,
    K = 4,
    fl = o.flange ?? 0.1;
  const mk = (px: number) => {
    const c = document.createElement("canvas");
    c.width = Math.round((w / cell) * px);
    c.height = Math.round((h / cell) * px);
    const g = c.getContext("2d", { willReadFrequently: px === K })!;
    g.translate(c.width / 2, c.height / 2);
    g.scale(px / cell / 100, px / cell / 100);
    g.lineJoin = g.lineCap = "round";
    g.textAlign = "center";
    g.textBaseline = "middle";
    return { c, g };
  };
  const mask = mk(K);
  draw(mask.g);
  const W = mask.c.width,
    H = mask.c.height,
    px = mask.g.getImageData(0, 0, W, H).data;
  // distance to the edge, inside positive
  const dist = (inside: boolean) => {
    const d = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) d[i] = px[i * 4 + 3] > 127 === inside ? 1e6 : 0;
    const t = (i: number, x: number, y: number, c: number) => {
      const v = x < 0 || y < 0 || x >= W || y >= H ? (inside ? 0 : 1e6) : d[y * W + x];
      if (v + c < d[i]) d[i] = v + c;
    };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (d[i]) {
          t(i, x - 1, y, 1);
          t(i, x, y - 1, 1);
          t(i, x - 1, y - 1, 1.38);
          t(i, x + 1, y - 1, 1.38);
        }
      }
    for (let y = H - 1; y >= 0; y--)
      for (let x = W - 1; x >= 0; x--) {
        const i = y * W + x;
        if (d[i]) {
          t(i, x + 1, y, 1);
          t(i, x, y + 1, 1);
          t(i, x + 1, y + 1, 1.38);
          t(i, x - 1, y + 1, 1.38);
        }
      }
    return d;
  };
  const di = dist(true),
    dOut = dist(false),
    at = (x: number, y: number) => {
      const a = Math.min(W - 1, Math.max(0, Math.round(x))),
        b = Math.min(H - 1, Math.max(0, Math.round(y))),
        i = b * W + a;
      return ((di[i] - dOut[i]) * cell) / K;
    };
  const sd = new Float32Array(nx * ny);
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      let s = 0;
      for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += at(x * K + a * 1.5, y * K + b * 1.5);
      sd[y * nx + x] = s / 9;
    }
  // soap-film pressure: solve for the bulge, its square root is the profile of a filled sheet
  const f = new Float32Array(nx * ny),
    c2 = cell * cell;
  for (let it = 0; it < 170; it++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const i = y * nx + x;
        if (sd[i] > 0) f[i] += 1.78 * ((f[i - 1] + f[i + 1] + f[i - nx] + f[i + nx] + c2) / 4 - f[i]);
      }
  const build = (off: number, flat: boolean) => {
    const pos: number[] = [],
      uv: number[] = [],
      edge: number[] = [],
      idx: number[] = [],
      id = new Int32Array(nx * ny).fill(-1);
    const v = (x: number, y: number) => {
      const i = y * nx + x;
      if (id[i] >= 0) return id[i];
      let gx = x,
        gy = y;
      const d = sd[i] + off;
      if (d <= 0) {
        const l = sd[y * nx + Math.max(0, x - 1)],
          r = sd[y * nx + Math.min(nx - 1, x + 1)],
          u = sd[Math.max(0, y - 1) * nx + x],
          b = sd[Math.min(ny - 1, y + 1) * nx + x],
          q = Math.hypot(r - l, b - u) || 1,
          m = Math.min(1.5, -d / cell);
        gx += ((r - l) / q) * m;
        gy += ((b - u) / q) * m;
      }
      id[i] = pos.length / 3;
      pos.push(
        gx * cell - w / 2,
        h / 2 - gy * cell,
        flat || d <= 0 ? 0 : Math.sqrt(2 * f[i]) * (o.fat ?? 0.85),
      );
      uv.push((gx * cell) / w, 1 - (gy * cell) / h);
      edge.push(Math.max(0, d));
      return id[i];
    };
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const i = y * nx + x,
          any = Math.max(sd[i], sd[i + 1], sd[i + nx], sd[i + nx + 1]) + off;
        if (any <= 0) continue;
        const a = v(x, y),
          b = v(x + 1, y),
          c = v(x + 1, y + 1),
          d = v(x, y + 1);
        if ((x + y) % 2) idx.push(a, d, b, b, d, c);
        else idx.push(a, d, c, a, c, b);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute("aEdge", new THREE.Float32BufferAttribute(edge, 1));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const front = build(0, false),
    back = front.clone();
  {
    const p = back.attributes.position,
      m = back.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      p.setZ(i, -p.getZ(i));
      m.setZ(i, -m.getZ(i));
    }
    const ix = back.index!;
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i);
      ix.setX(i, ix.getX(i + 1));
      ix.setX(i + 1, a);
    }
  }
  const paint = mk(Math.max(6, Math.round(620 / n)));
  paint.g.save();
  paint.g.setTransform(1, 0, 0, 1, 0, 0);
  paint.g.fillStyle = base;
  paint.g.fillRect(0, 0, paint.c.width, paint.c.height);
  paint.g.restore();
  draw(paint.g);
  const map = new THREE.CanvasTexture(paint.c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const air: Air = { uAir: { value: 1 }, uPoke: { value: new THREE.Vector3() } };
  const skin = gloss({ map }),
    rim = gloss({ color: o.seam ?? "#ffffff", side: THREE.DoubleSide, roughness: 0.3 });
  breathe(skin, air);
  breathe(rim, air);
  const g = new THREE.Group(),
    a = new THREE.Mesh(front, skin),
    b = new THREE.Mesh(back, skin),
    r = new THREE.Mesh(build(fl, true), rim);
  a.castShadow = r.castShadow = true;
  a.receiveShadow = true;
  g.add(a, b, r);
  /** Height of the upper edge at x, so a valve can sit exactly on it. */
  const top = (x: number) => {
    const c = Math.round((x + w / 2) / cell);
    for (let y = 0; y < ny; y++) if (sd[y * nx + c] > 0) return h / 2 - y * cell;
    return 0;
  };
  return { g, air, w, h, top };
}
