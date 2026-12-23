import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const C = {
  pink: "#f2b8c6",
  pinkDeep: "#e08ea3",
  burg: "#6e1423",
  red: "#a3283a",
  must: "#d9a441",
  blue: "#a9ccd6",
  blueDeep: "#5f95a6",
  cream: "#f8ebd9",
  purple: "#5b3a6b",
  skin: "#efc3a0",
  wood: "#8a4b2f",
  woodL: "#b9774a",
  green: "#6f9a7c",
  white: "#fffaf2",
  ink: "#3a1018",
};
export type Fonts = { lime: string; jos: string };
type G2 = CanvasRenderingContext2D;

export function tex(w: number, h: number, draw: (g: G2) => void, rx = 0, ry = 0) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rx) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry || rx);
  }
  return t;
}
export function motif(g: G2, x: number, y: number, s: number, col: string) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillStyle = col;
  g.strokeStyle = col;
  g.lineWidth = 0.05;
  for (const m of [1, -1]) {
    g.save();
    g.scale(m, 1);
    g.beginPath();
    g.moveTo(0, -1);
    g.bezierCurveTo(0.5, -0.6, 0.32, -0.2, 0, 0.05);
    g.bezierCurveTo(0.1, -0.3, 0.12, -0.6, 0, -1);
    g.fill();
    g.beginPath();
    g.moveTo(0.02, 0.1);
    g.bezierCurveTo(0.35, 0.05, 0.75, -0.2, 0.55, -0.5);
    g.bezierCurveTo(1, -0.2, 0.7, 0.4, 0.02, 0.35);
    g.fill();
    g.beginPath();
    g.moveTo(0.02, 0.45);
    g.bezierCurveTo(0.3, 0.5, 0.5, 0.75, 0.3, 0.95);
    g.bezierCurveTo(0.28, 0.75, 0.12, 0.7, 0, 0.75);
    g.fill();
    g.beginPath();
    g.arc(0.78, 0.45, 0.07, 0, 7);
    g.fill();
    g.restore();
  }
  g.restore();
}
export type Paper = "damask" | "stripe" | "fan" | "star" | "check" | "hex";
export function paper(kind: Paper, a: string, b: string, c: string, rx: number, ry: number) {
  return tex(
    256,
    256,
    (g) => {
      g.fillStyle = a;
      g.fillRect(0, 0, 256, 256);
      if (kind === "damask") {
        motif(g, 64, 64, 50, b);
        motif(g, 192, 192, 50, b);
        motif(g, 192, 64, 16, c);
        motif(g, 64, 192, 16, c);
      }
      if (kind === "stripe") {
        for (let i = 0; i < 4; i++) {
          g.fillStyle = b;
          g.fillRect(i * 64, 0, 32, 256);
          g.fillStyle = c;
          g.fillRect(i * 64 + 34, 0, 2, 256);
          g.fillRect(i * 64 + 60, 0, 2, 256);
        }
        for (let i = 0; i < 4; i++) {
          motif(g, i * 64 + 16, 64 + (i % 2) * 128, 11, c);
        }
      }
      if (kind === "fan")
        for (let y = 5; y >= -1; y--)
          for (let x = -1; x < 5; x++)
            for (let r = 4; r > 0; r--) {
              g.beginPath();
              g.arc(x * 64 + (y % 2 ? 32 : 0), 64 * (y + 0) + 32, r * 11 + 3, Math.PI, 0);
              g.fillStyle = r % 2 ? a : b;
              g.fill();
              g.strokeStyle = c;
              g.lineWidth = 1.5;
              g.stroke();
            }
      if (kind === "star")
        for (let i = 0; i < 32; i++) {
          const x = (i % 4) * 64 + (Math.floor(i / 4) % 2) * 32 + 16,
            y = Math.floor(i / 4) * 32 + 16;
          g.fillStyle = i % 3 ? b : c;
          g.beginPath();
          for (let k = 0; k < 8; k++) {
            const r = k % 2 ? 3 : 10,
              n = (k * Math.PI) / 4;
            g.lineTo(x + Math.sin(n) * r, y + Math.cos(n) * r);
          }
          g.fill();
        }
      if (kind === "check")
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            g.fillStyle = (i + j) % 2 ? b : a;
            g.fillRect(i * 64, j * 64, 64, 64);
            g.strokeStyle = c;
            g.globalAlpha = 0.25;
            g.beginPath();
            g.moveTo(i * 64 + 8, j * 64 + 50);
            g.bezierCurveTo(i * 64 + 20, j * 64 + 20, i * 64 + 40, j * 64 + 44, i * 64 + 58, j * 64 + 12);
            g.stroke();
            g.globalAlpha = 1;
          }
      if (kind === "hex")
        for (let y = 0; y < 5; y++)
          for (let x = 0; x < 5; x++) {
            const cx = x * 64 + (y % 2 ? 32 : 0),
              cy = y * 64;
            for (const [r, k] of [
              [36, b],
              [27, a],
              [18, c],
              [9, b],
            ] as [number, string][]) {
              g.fillStyle = k;
              g.beginPath();
              for (let n = 0; n < 6; n++)
                g.lineTo(cx + Math.sin((n * Math.PI) / 3) * r, cy + Math.cos((n * Math.PI) / 3) * r);
              g.fill();
            }
          }
    },
    rx,
    ry,
  );
}
/** A painted sign: text centred in a double rule. */
export function sign(
  text: string,
  font: string,
  o: { w?: number; h?: number; bg?: string; fg?: string; size?: number; rule?: boolean } = {},
) {
  const w = o.w ?? 512,
    h = o.h ?? 128;
  return tex(w, h, (g) => {
    if (o.bg) {
      g.fillStyle = o.bg;
      g.fillRect(0, 0, w, h);
    }
    const fg = o.fg ?? C.burg;
    g.strokeStyle = fg;
    g.fillStyle = fg;
    if (o.rule !== false) {
      g.lineWidth = 3;
      g.strokeRect(9, 9, w - 18, h - 18);
      g.lineWidth = 1.5;
      g.strokeRect(16, 16, w - 32, h - 32);
    }
    let s = o.size ?? h * 0.5;
    g.textAlign = "center";
    g.textBaseline = "middle";
    const lines = text.split("\n");
    do {
      g.font = `${s}px ${font}`;
      s -= 2;
    } while (
      s > 8 &&
      (lines.length * s * 1.15 > h - 4 || Math.max(...lines.map((l) => g.measureText(l).width)) > w - 56)
    );
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * s * 1.15 + s * 0.05));
  });
}

/** Collects coloured boxes, tubes and turned parts, then bakes them into two meshes. */
export class Kit {
  flat: THREE.BufferGeometry[] = [];
  gold: THREE.BufferGeometry[] = [];
  add(geo: THREE.BufferGeometry, col: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(1, 1, 1),
      ),
    );
    g.deleteAttribute("uv");
    if (col === "gold") {
      this.gold.push(g);
      return this;
    }
    const c = new THREE.Color(col),
      n = g.attributes.position.count,
      a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      a[i * 3] = c.r;
      a[i * 3 + 1] = c.g;
      a[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    this.flat.push(g);
    return this;
  }
  box(col: string, w: number, h: number, d: number, x: number, y: number, z: number, rz = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), col, x, y, z, 0, 0, rz);
  }
  /** Same box mirrored on both sides of the axis. */
  pair(col: string, w: number, h: number, d: number, x: number, y: number, z: number, rz = 0) {
    this.box(col, w, h, d, x, y, z, rz);
    return this.box(col, w, h, d, -x, y, z, -rz);
  }
  cyl(
    col: string,
    r0: number,
    r1: number,
    h: number,
    x: number,
    y: number,
    z: number,
    seg = 14,
    rx = 0,
    rz = 0,
  ) {
    return this.add(new THREE.CylinderGeometry(r0, r1, h, seg), col, x, y, z, rx, 0, rz);
  }
  ball(col: string, r: number, x: number, y: number, z: number, seg = 12) {
    return this.add(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 3)), col, x, y, z);
  }
  ring(col: string, r: number, t: number, x: number, y: number, z: number, rx = 0, arc = Math.PI * 2) {
    return this.add(new THREE.TorusGeometry(r, t, 7, 28, arc), col, x, y, z, rx);
  }
  lathe(col: string, pts: [number, number][], x: number, y: number, z: number) {
    return this.add(
      new THREE.LatheGeometry(
        pts.map(([a, b]) => new THREE.Vector2(a, b)),
        20,
      ),
      col,
      x,
      y,
      z,
    );
  }
  bake(m: Mats, shadow = true) {
    const g = new THREE.Group();
    if (this.flat.length) {
      const k = new THREE.Mesh(mergeGeometries(this.flat)!, m.flat);
      k.castShadow = k.receiveShadow = shadow;
      g.add(k);
    }
    if (this.gold.length) {
      const k = new THREE.Mesh(mergeGeometries(this.gold)!, m.gold);
      k.castShadow = shadow;
      g.add(k);
    }
    [...this.flat, ...this.gold].forEach((q) => q.dispose());
    this.flat = [];
    this.gold = [];
    return g;
  }
}
export type Mats = ReturnType<typeof makeMats>;
export function makeMats() {
  const goldCap = tex(256, 256, (g) => {
    const r = g.createRadialGradient(92, 78, 6, 128, 128, 140);
    r.addColorStop(0, "#fff6d2");
    r.addColorStop(0.18, "#f6d27c");
    r.addColorStop(0.5, "#cf9434");
    r.addColorStop(0.78, "#7d4a17");
    r.addColorStop(0.92, "#c98a3a");
    r.addColorStop(1, "#5a2f10");
    g.fillStyle = r;
    g.fillRect(0, 0, 256, 256);
    g.globalAlpha = 0.5;
    g.fillStyle = "#fff3c8";
    g.beginPath();
    g.ellipse(150, 196, 50, 9, -0.3, 0, 7);
    g.fill();
  });
  const glow = tex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    r.addColorStop(0, "rgba(255,214,140,.85)");
    r.addColorStop(0.25, "rgba(255,190,110,.35)");
    r.addColorStop(1, "rgba(255,170,90,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const shade = tex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    r.addColorStop(0, "rgba(50,8,20,.55)");
    r.addColorStop(0.6, "rgba(50,8,20,.22)");
    r.addColorStop(1, "rgba(50,8,20,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  return {
    flat: new THREE.MeshLambertMaterial({ vertexColors: true }),
    gold: new THREE.MeshMatcapMaterial({ matcap: goldCap }),
    glow: new THREE.MeshBasicMaterial({
      map: glow,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    shade: new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
    bulb: new THREE.MeshBasicMaterial({ color: "#fff0c4" }),
    glass: new THREE.MeshLambertMaterial({
      color: "#d9eef2",
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
    lam: (map: THREE.Texture, extra: THREE.MeshLambertMaterialParameters = {}) =>
      new THREE.MeshLambertMaterial({ map, ...extra }),
  };
}
/** Plane with occlusion baked toward its edges, so corners and ceilings sink. */
export function wall(w: number, h: number, mat: THREE.MeshLambertMaterial, ao = 0.42, reach = 1.4) {
  const g = new THREE.PlaneGeometry(w, h, Math.max(4, Math.ceil(w)), Math.max(4, Math.ceil(h * 1.5))),
    p = g.attributes.position,
    c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const e = Math.min(w / 2 - Math.abs(p.getX(i)), h / 2 - Math.abs(p.getY(i))),
      k = 1 - ao * Math.pow(1 - Math.min(1, e / reach), 1.6);
    c[i * 3] = k;
    c[i * 3 + 1] = k * (0.94 + 0.06 * k);
    c[i * 3 + 2] = k * (0.95 + 0.05 * k);
  }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  mat.vertexColors = true;
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}
export function put<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0, rx = 0) {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, 0);
  return o;
}
