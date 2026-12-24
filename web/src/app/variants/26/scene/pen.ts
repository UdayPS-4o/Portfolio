/* The visitor's marker: the big pen, the lines it leaves, and what happens when a line closes on itself. */
import * as THREE from "three";
import { clamp, damp, smooth } from "../../_shared/kit";
import { Geo, PAL, createMats, drawn, type Mats } from "./lib";
import { ease } from "./stage";

const MAX = 420;
type Stroke = { mesh: THREE.Mesh; pts: THREE.Vector2[]; pos: THREE.BufferAttribute; width: number };
type Solid = { root: THREE.Group; hinge: THREE.Group; t: number; depth: number; landed: boolean };

export function createPen(scene: THREE.Scene, sfx: (k: "pop" | "tick" | "thud" | "whoosh" | "ok") => void) {
  const mats: Mats = createMats("#ffffff", PAL.ink);
  mats.u.uFill.value = 1;
  mats.u.uReveal.value = 1e5;
  const holder = new THREE.Group(),
    pen = new THREE.Group(),
    caps = [PAL.blue, PAL.red, PAL.green, PAL.yellow].map((c) => {
      const g = new Geo()
        .put(new THREE.CylinderGeometry(0.2, 0.05, 0.5, 14), c, 0, 0.25, 0)
        .cyl(0.34, 0.26, 0.55, PAL.ink, 0, 0.45, 0, 20)
        .cyl(0.62, 0.42, 0.75, c, 0, 0.98, 0, 28)
        .cyl(0.7, 0.66, 4.6, PAL.white, 0, 1.7, 0, 32)
        .cyl(0.715, 0.7, 0.9, c, 0, 2.3, 0, 32)
        .cyl(0.72, 0.72, 0.16, c, 0, 5.3, 0, 32)
        .cyl(0.72, 0.7, 1.25, c, 0, 6.3, 0, 32)
        .cyl(0.5, 0.68, 0.26, c, 0, 7.55, 0, 28);
      const m = drawn(g.build(), mats, true);
      pen.add(m);
      return m;
    });
  holder.add(pen);
  pen.rotation.set(0.34, 0, -0.36);
  holder.visible = false;
  scene.add(holder);
  const strokes: Stroke[] = [],
    solids: Solid[] = [];
  let live: Stroke | null = null,
    hue = 0,
    size = 0,
    lift = 1;
  const at = new THREE.Vector3(),
    colors = [PAL.blue, PAL.red, PAL.green, PAL.yellow];
  const lay = (s: Stroke) => {
    const { pts, pos, width } = s;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)],
        l = Math.hypot(b.x - a.x, b.y - a.y) || 1,
        w = (width / 2) * (0.85 + 0.22 * Math.sin(i * 0.7)),
        nx = (-(b.y - a.y) / l) * w,
        nz = ((b.x - a.x) / l) * w;
      pos.setXYZ(i * 2, pts[i].x + nx, 0.02, pts[i].y + nz);
      pos.setXYZ(i * 2 + 1, pts[i].x - nx, 0.02, pts[i].y - nz);
    }
    pos.needsUpdate = true;
    s.mesh.geometry.setDrawRange(0, Math.max(0, pts.length - 1) * 6);
  };
  const drop = (o: THREE.Object3D) => {
    scene.remove(o);
    o.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
  };
  const raise = (pts: THREE.Vector2[], color: string) => {
    let x0 = 1e9,
      x1 = -1e9,
      z1 = -1e9;
    for (const p of pts) ((x0 = Math.min(x0, p.x)), (x1 = Math.max(x1, p.x)), (z1 = Math.max(z1, p.y)));
    const cx = (x0 + x1) / 2,
      few = pts.filter((_, i) => i % Math.max(1, Math.floor(pts.length / 60)) === 0),
      shape = new THREE.Shape(few.map((p) => new THREE.Vector2(p.x - cx, z1 - p.y))),
      depth = clamp((x1 - x0) * 0.22, 0.5, 1.4),
      root = new THREE.Group(),
      hinge = new THREE.Group();
    const g = new Geo().slab(shape, depth, color, 0, 0, depth / 2, 0.06).build();
    hinge.add(drawn(g, mats, true));
    hinge.rotation.x = -Math.PI / 2;
    root.position.set(cx, 0.03, z1);
    root.add(hinge);
    scene.add(root);
    solids.push({ root, hinge, t: 0, depth, landed: false });
    if (solids.length > 6) drop(solids.shift()!.root);
  };
  return {
    pen: holder,
    get count() {
      return strokes.length + solids.length;
    },
    setHue(i: number) {
      hue = i;
      sfx("tick");
    },
    begin(x: number, z: number) {
      const g = new THREE.BufferGeometry(),
        pos = new THREE.BufferAttribute(new Float32Array(MAX * 6), 3),
        idx: number[] = [];
      for (let i = 0; i < MAX - 1; i++)
        idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      g.setAttribute("position", pos);
      g.setIndex(idx);
      const mesh = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({
          color: colors[hue],
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        }),
      );
      mesh.frustumCulled = false;
      scene.add(mesh);
      live = { mesh, pts: [new THREE.Vector2(x, z)], pos, width: 0.3 };
      strokes.push(live);
      lay(live);
      if (strokes.length > 24) drop(strokes.shift()!.mesh);
    },
    move(x: number, z: number) {
      if (!live || live.pts.length >= MAX) return;
      const p = live.pts[live.pts.length - 1];
      if (Math.hypot(x - p.x, z - p.y) < 0.12) return;
      live.pts.push(new THREE.Vector2(x, z));
      lay(live);
    },
    /** Ends the line. A closed one turns into a solid; true if that happened. */
    end() {
      const s = live;
      live = null;
      if (!s) return false;
      let len = 0;
      for (let i = 1; i < s.pts.length; i++) len += s.pts[i].distanceTo(s.pts[i - 1]);
      if (
        s.pts.length < 6 ||
        len < 4 ||
        s.pts[0].distanceTo(s.pts[s.pts.length - 1]) > Math.max(1, len * 0.16)
      )
        return false;
      raise(s.pts, colors[hue]);
      sfx("whoosh");
      return true;
    },
    /** The touch became a page scroll: take the started line away again. */
    cancel() {
      if (live) drop(strokes.splice(strokes.indexOf(live), 1)[0].mesh);
      live = null;
    },
    get drawing() {
      return !!live;
    },
    wipe() {
      for (const s of strokes.splice(0)) drop(s.mesh);
      for (const s of solids.splice(0)) drop(s.root);
      live = null;
      sfx("whoosh");
    },
    /** x, z: where the tip belongs. show: is the pen in the picture. down: does it touch the board. */
    update(dt: number, x: number, z: number, show: boolean, down: boolean, scale: number) {
      size = damp(size, show ? scale : 0, 9, dt);
      lift = damp(lift, down ? 0 : 0.5, 12, dt);
      holder.visible = size > 0.02;
      if (size < 0.05) at.set(x, 0, z);
      at.x = damp(at.x, x, 13, dt);
      at.z = damp(at.z, z, 13, dt);
      holder.position.set(at.x, 0.05 + lift, at.z);
      holder.scale.setScalar(Math.max(0.001, size));
      pen.rotation.x = 0.34 + clamp((z - at.z) * 0.05, -0.2, 0.2);
      pen.rotation.z = -0.36 + clamp((x - at.x) * -0.05, -0.25, 0.25);
      caps.forEach((c, i) => (c.visible = i === hue));
      for (const s of solids) {
        s.t += dt;
        const t = s.t,
          grow = ease.back(clamp(t / 0.45)),
          up = ease.back(clamp((t - 0.45) / 0.6)),
          tip = clamp((t - 1.9) / 0.65);
        s.hinge.scale.z = Math.max(0.03, grow);
        // stands up, sways, and falls over on its face
        const fall = tip ** 2.4,
          bounce = t > 2.55 ? Math.abs(Math.sin((t - 2.55) * 11)) * Math.exp(-(t - 2.55) * 6) * 0.22 : 0;
        s.hinge.rotation.x =
          (-Math.PI / 2) * (1 - up) +
          Math.sin(t * 9) * 0.05 * smooth(up) * (1 - tip) +
          (fall * Math.PI) / 2 -
          bounce;
        s.hinge.position.y = fall * s.depth;
        if (t > 2.55 && !s.landed) {
          s.landed = true;
          sfx("thud");
        }
      }
    },
    dispose() {
      mats.dispose();
    },
  };
}
