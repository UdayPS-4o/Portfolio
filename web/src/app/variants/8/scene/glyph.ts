import * as THREE from "three";

/* Which cell sides an outline joins, by the corners that lie inside the letter (1 top left, 2 top right, 4 bottom
   right, 8 bottom left). The inside is always on the left hand. */
const JOIN: Record<number, string[]> = {
  1: ["LT"],
  2: ["TR"],
  3: ["LR"],
  4: ["RB"],
  5: ["LT", "RB"],
  6: ["TB"],
  7: ["LB"],
  8: ["BL"],
  9: ["BT"],
  10: ["TR", "BL"],
  11: ["BR"],
  12: ["RL"],
  13: ["RT"],
  14: ["TL"],
};

/** Follows the outline of a painted letter and pushes it into a solid with rounded edges. */
export function extrudeGlyph(ch: string, font: string, size: number, depth: number) {
  const PX = 120,
    W = 190,
    H = 180,
    base = 140,
    c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.font = `${PX}px ${font}`;
  g.textAlign = "center";
  g.fillText(ch, W / 2, base);
  const px = g.getImageData(0, 0, W, H).data,
    v = (x: number, y: number) => px[(y * W + x) * 4 + 3] / 255;
  const next = new Map<string, string>(),
    at = new Map<string, THREE.Vector2>();
  const cross = (a: number, b: number) => (Math.abs(b - a) < 1e-6 ? 0.5 : (0.5 - a) / (b - a));
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const a = v(x, y),
        b = v(x + 1, y),
        d = v(x + 1, y + 1),
        e = v(x, y + 1);
      const k = (a > 0.5 ? 1 : 0) | (b > 0.5 ? 2 : 0) | (d > 0.5 ? 4 : 0) | (e > 0.5 ? 8 : 0);
      if (!JOIN[k]) continue;
      const side = (s: string) => {
        const [key, X, Y] =
          s === "T"
            ? [`h${x},${y}`, x + cross(a, b), y]
            : s === "B"
              ? [`h${x},${y + 1}`, x + cross(e, d), y + 1]
              : s === "L"
                ? [`v${x},${y}`, x, y + cross(a, e)]
                : [`v${x + 1},${y}`, x + 1, y + cross(b, d)];
        if (!at.has(key as string)) at.set(key as string, new THREE.Vector2(X as number, Y as number));
        return key as string;
      };
      for (const j of JOIN[k]) next.set(side(j[0]), side(j[1]));
    }
  const loops: THREE.Vector2[][] = [];
  while (next.size) {
    const first = next.keys().next().value as string,
      loop: THREE.Vector2[] = [];
    let k: string | undefined = first;
    while (k !== undefined && next.has(k)) {
      const n: string = next.get(k)!;
      next.delete(k);
      loop.push(at.get(k)!);
      k = n;
    }
    if (loop.length < 12) continue;
    // every third point, each averaged with its neighbours, is smooth enough and light
    const n = loop.length,
      out: THREE.Vector2[] = [];
    for (let i = 0; i < n - 1; i += 3) {
      const p = loop[(i + n - 1) % n],
        q = loop[i],
        r = loop[(i + 1) % n];
      out.push(
        new THREE.Vector2(
          (((p.x + q.x * 2 + r.x) / 4 - W / 2) / PX) * size * 1.38,
          ((base - (p.y + q.y * 2 + r.y) / 4) / PX) * size * 1.38,
        ),
      );
    }
    loops.push(out);
  }
  loops.sort((a, b) => Math.abs(THREE.ShapeUtils.area(b)) - Math.abs(THREE.ShapeUtils.area(a)));
  const sign = loops.length ? Math.sign(THREE.ShapeUtils.area(loops[0])) : 1,
    solid: THREE.Shape[] = [];
  for (const l of loops) {
    if (Math.sign(THREE.ShapeUtils.area(l)) === sign) solid.push(new THREE.Shape(l));
    else solid[0]?.holes.push(new THREE.Path(l));
  }
  const bevel = Math.min(size * 0.035, depth * 0.3),
    geo = new THREE.ExtrudeGeometry(solid, {
      depth: Math.max(0.01, depth - bevel * 2),
      bevelEnabled: true,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelOffset: -bevel * 0.4,
      bevelSegments: 2,
      curveSegments: 4,
    });
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  geo.translate(-(bb.max.x + bb.min.x) / 2, 0, -depth / 2 + bevel);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 6, uv.getY(i) / 6);
  return { geo, w: bb.max.x - bb.min.x };
}
