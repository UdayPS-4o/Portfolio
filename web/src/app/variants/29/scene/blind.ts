/* Roller blinds: the rooms nobody is visiting pull theirs down, so that only one workplace shows at a time. */
import * as THREE from "three";
import { Parts, type Kit } from "./kit";
import { ROOM } from "./plan";
import type { Room } from "./room";

const WHITE = "#fffaf0";
const mix = (a: string, b: string, k: number) =>
  `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

/** Hangs from the top of the cut and grows downwards when it is scaled. */
function makeBlind(kit: Kit, color: string) {
  const w = ROOM.w - 0.94,
    h = ROOM.h - 0.3,
    slats = 11,
    step = (h - 0.3) / slats,
    p = new Parts();
  for (let i = 0; i < slats; i++) {
    p.slab(
      w,
      step - 0.05,
      0.12,
      0,
      -(i + 1) * step + 0.05,
      i % 2 ? 0 : 0.03,
      mix(color, WHITE, i % 2 ? 0.16 : 0.26),
    );
    p.slab(w, 0.06, 0.06, 0, -(i + 1) * step, 0, mix(color, "#1d2f28", 0.3));
  }
  p.box(w, 0.3, 0.3, 0, -h, 0, WHITE, { r: 0.08 });
  const mesh = p.mesh(kit.paint);
  mesh.position.set(0, h + 0.05, ROOM.d / 2 + 0.14);
  return mesh;
}

/**
 * Splits a room into its shell (floor, walls, furniture) and what is set out in it, and gives it a blind.
 * `open` goes from 0 (shut, contents put away) to 1. Roof rooms have no blind: their contents fold up out of the floor.
 */
export function addBlind(kit: Kit, room: Room, color: string, roof: boolean) {
  const size = (o: THREE.Object3D) =>
      (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).geometry.attributes.position.count : 0,
    parts = [...room.group.children],
    name = parts[0],
    shell = parts.reduce((a, b) =>
      size(b) > size(a) && !(b as THREE.InstancedMesh).isInstancedMesh ? b : a,
    ),
    contents = new THREE.Group();
  for (const x of parts) if (x !== name && x !== shell) contents.add(x);
  room.group.add(contents);
  const blind = roof ? null : makeBlind(kit, color);
  if (blind) room.group.add(blind);
  return (open: number) => {
    contents.visible = open > 0.01;
    if (blind) {
      blind.visible = open < 0.985;
      blind.scale.y = Math.max(0.04, 1 - open);
    } else contents.scale.y = Math.max(0.01, open);
  };
}
