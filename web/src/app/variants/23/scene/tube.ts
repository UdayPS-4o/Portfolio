/* A round tube around a list of points, rebuilt on the processor so the line can bend into anything at any moment. */
import * as THREE from "three";

export class Tube {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  readonly points: Float32Array;
  readonly radius: Float32Array;
  readonly tint: Float32Array;
  private pos: THREE.BufferAttribute;
  private nor: THREE.BufferAttribute;
  private col: THREE.BufferAttribute;
  private cos: number[] = [];
  private sin: number[] = [];
  readonly colour = new THREE.Color();
  readonly spark = new THREE.Color();

  /** `lines` separate tubes of `n` samples each share one mesh. */
  constructor(
    readonly lines: number,
    readonly n: number,
    readonly sides: number,
    material: THREE.Material,
  ) {
    const total = lines * n,
      verts = total * sides;
    this.points = new Float32Array(total * 3);
    this.radius = new Float32Array(total);
    this.tint = new Float32Array(total);
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      this.cos.push(Math.cos(a));
      this.sin.push(Math.sin(a));
    }
    const dyn = (a: THREE.BufferAttribute) => a.setUsage(THREE.DynamicDrawUsage) as THREE.BufferAttribute;
    this.pos = dyn(new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
    this.nor = dyn(new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
    this.col = dyn(new THREE.BufferAttribute(new Float32Array(verts * 3), 3));
    const index = new Uint32Array(lines * (n - 1) * sides * 6);
    let q = 0;
    for (let l = 0; l < lines; l++)
      for (let i = 0; i < n - 1; i++)
        for (let k = 0; k < sides; k++) {
          const a = (l * n + i) * sides + k,
            b = (l * n + i) * sides + ((k + 1) % sides),
            c = a + sides,
            d = b + sides;
          index.set([a, b, c, b, d, c], q);
          q += 6;
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", this.pos);
    g.setAttribute("normal", this.nor);
    g.setAttribute("color", this.col);
    g.setIndex(new THREE.BufferAttribute(index, 1));
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }

  /** How many samples of the (single) line are drawn so far. */
  reveal(samples: number) {
    this.mesh.geometry.setDrawRange(0, Math.max(0, samples - 1) * this.sides * 6);
  }

  update() {
    const { points: p, n, sides, cos, sin, radius, tint, colour: A, spark: B } = this;
    const P = this.pos.array as Float32Array,
      N = this.nor.array as Float32Array,
      C = this.col.array as Float32Array;
    for (let l = 0; l < this.lines; l++) {
      let nx = 0,
        ny = 0,
        nz = 1;
      for (let i = 0; i < n; i++) {
        const at = l * n + i,
          a = (l * n + Math.max(0, i - 1)) * 3,
          b = (l * n + Math.min(n - 1, i + 1)) * 3;
        let tx = p[b] - p[a],
          ty = p[b + 1] - p[a + 1],
          tz = p[b + 2] - p[a + 2];
        const tl = Math.hypot(tx, ty, tz) || 1;
        tx /= tl;
        ty /= tl;
        tz /= tl;
        // carry the frame along: take the last normal and remove what points down the line
        let d = nx * tx + ny * ty + nz * tz;
        nx -= d * tx;
        ny -= d * ty;
        nz -= d * tz;
        let nl = Math.hypot(nx, ny, nz);
        if (nl < 1e-3) {
          nx = ty;
          ny = -tx;
          nz = 0.01;
          d = nx * tx + ny * ty + nz * tz;
          nx -= d * tx;
          ny -= d * ty;
          nz -= d * tz;
          nl = Math.hypot(nx, ny, nz) || 1;
        }
        nx /= nl;
        ny /= nl;
        nz /= nl;
        const bx = ty * nz - tz * ny,
          by = tz * nx - tx * nz,
          bz = tx * ny - ty * nx,
          r = radius[at],
          f = tint[at];
        const cr = A.r + (B.r - A.r) * f,
          cg = A.g + (B.g - A.g) * f,
          cb = A.b + (B.b - A.b) * f;
        let v = at * sides * 3;
        for (let k = 0; k < sides; k++, v += 3) {
          const c = cos[k],
            s = sin[k],
            ox = nx * c + bx * s,
            oy = ny * c + by * s,
            oz = nz * c + bz * s;
          N[v] = ox;
          N[v + 1] = oy;
          N[v + 2] = oz;
          P[v] = p[at * 3] + ox * r;
          P[v + 1] = p[at * 3 + 1] + oy * r;
          P[v + 2] = p[at * 3 + 2] + oz * r;
          C[v] = cr;
          C[v + 1] = cg;
          C[v + 2] = cb;
        }
      }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = this.col.needsUpdate = true;
  }
  dispose() {
    this.mesh.geometry.dispose();
  }
}
