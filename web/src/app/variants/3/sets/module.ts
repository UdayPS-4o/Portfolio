/* Every project is one shielded module on a circuit board: a steel rim, and a lid that opens its own way. */
import * as THREE from "three";
import { clamp } from "../../_shared/kit";
import { ease, roundedShape, type Workshop } from "../build";
import { traces } from "./chapters";

export type LidMove = "hinge" | "slide" | "fly" | "split" | "step";

export function boardModule(
  w: Workshop,
  o: { width: number; depth: number; name: string; trace: string; floor: string; lid: LidMove; seed: number },
) {
  const g = w.group();
  // copper traces on the board around the module, fading out towards the edge
  const art = w.print(34, 24, 0.01, 44, (c, W, H) => {
    traces(c, W, H, o.trace, o.seed, 90);
    c.globalCompositeOperation = "destination-in";
    const f = c.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.5);
    f.addColorStop(0, "#000");
    f.addColorStop(0.7, "rgba(0,0,0,.7)");
    f.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = f;
    c.fillRect(0, 0, W, H);
  });
  art.mesh.rotation.x = -Math.PI / 2;
  art.mesh.position.y = 0.004;
  (art.mesh.material as THREE.Material).depthWrite = false;
  art.mesh.renderOrder = -2;
  g.add(art.mesh);

  const steel = w.metal("#e3e8ef", 0.3);
  const outline = roundedShape(o.width, o.depth, 0.5);
  outline.holes.push(roundedShape(o.width - 0.36, o.depth - 0.36, 0.36, new THREE.Path()));
  const rim = w.cut(outline, 0.62, steel, 0.06);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = 0.31;
  const floor = w.mesh(
    new THREE.ShapeGeometry(roundedShape(o.width - 0.2, o.depth - 0.2, 0.4)),
    w.mat(o.floor, 0.7),
  );
  floor.castShadow = false;
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.03;
  g.add(rim, floor);

  // the lid, one or two plates, with the project's name pressed into it
  const halves = o.lid === "split" ? 2 : 1;
  const lids = Array.from({ length: halves }, (_, i) => {
    const lw = o.width / halves;
    const pivot = w.group();
    const plate = w.slab(lw - 0.02, o.depth, 0.16, 0.45, steel, 0.05);
    const text = w.words(halves === 2 ? (i ? "eting" : "Tick") : o.name, 1.1, "#2a3550", 800);
    text.position.z = 0.09;
    if (o.lid === "step") {
      text.scale.setScalar(0.72); // in front of what will stand on it
      text.position.y = -o.depth / 2 + 0.52;
    }
    const flat = w.group(plate, text);
    if (o.lid === "hinge") {
      const inner = w.words(o.name, 1.3, "#5a6785", 800); // on the inside, upright once the lid is open
      inner.rotation.x = Math.PI;
      inner.position.set(0, -o.depth / 2 + 1.35, -0.09);
      flat.add(inner);
    }
    flat.rotation.x = -Math.PI / 2;
    pivot.add(flat);
    pivot.userData.flat = flat;
    g.add(pivot);
    return pivot;
  });
  const user = { closed: false };
  let shown = 0;
  /** opens on arrival; a press on the lid closes and opens it */
  const lid = (near: number, dt: number) => {
    const to = user.closed ? 0 : ease(near, 0.3, 0.96);
    shown += (to - shown) * Math.min(1, dt * 7);
    const k = near > 0.995 || user.closed ? shown : (shown = to);
    const e = clamp(k);
    lids.forEach((p, i) => {
      const flat = p.userData.flat as THREE.Group;
      const y = 0.72;
      p.visible = true;
      if (o.lid === "hinge") {
        p.position.set(0, y + Math.sin(e * Math.PI) * 0.4, -o.depth / 2);
        flat.position.z = o.depth / 2;
        p.rotation.x = -e * 2.72;
      } else if (o.lid === "slide") {
        p.position.set(0, y + Math.sin(e * Math.PI) * 0.9 - e * 0.62, -e * (o.depth + 0.6));
        p.rotation.x = 0;
      } else if (o.lid === "fly") {
        p.position.set(e * 3, y + e * 11, -e * 7);
        p.rotation.set(-e * 1.2, 0, e * 0.5);
        p.visible = e < 0.98;
      } else if (o.lid === "split") {
        const side = i ? 1 : -1;
        p.position.set((side * o.width) / 4 + side * e * (o.width / 2 + 1.1), y - e * 1.1, 0);
        p.visible = e < 0.98; // slid away under the stands
        p.rotation.z = -side * Math.sin(e * Math.PI) * 0.35;
      } else {
        // turns over once and becomes the step in front
        p.position.set(0, y + Math.sin(e * Math.PI) * 2.6 - e * 0.6, e * (o.depth + 1.0));
        p.rotation.x = e * Math.PI * 2;
      }
    });
  };
  return { group: g, lids, lid, user, rim };
}
