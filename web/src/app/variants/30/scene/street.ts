/* The street the machines stand on. Every chapter has its own stretch of wall and pavement in its own colour. */
import * as THREE from "three";
import type { Kit } from "./kit";

/** x of the machines and sets along the street */
export const PLACE = { red: 0, yellow: 27, skills: 62, education: 106 };
const WALL_Z = -7.6;

export function createStreet(kit: Kit) {
  const { mat, box, keep, texture } = kit;
  const group = new THREE.Group();
  const zone = (x0: number, x1: number, wall: THREE.Material, floor: THREE.Material) => {
    const w = x1 - x0,
      cx = (x0 + x1) / 2;
    const a = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, 46)), wall);
    a.position.set(cx, 23, WALL_Z);
    const b = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, 90)), floor);
    b.rotation.x = -Math.PI / 2;
    b.position.set(cx, 0, WALL_Z + 45);
    a.receiveShadow = b.receiveShadow = true;
    group.add(a, b);
    return { w, cx };
  };
  const tiled = (
    color: string,
    line: string,
    high: string,
    unit: number,
    w: number,
    h: number,
    rough: number,
  ) => {
    const t = texture(256, 256, (c, W) => {
      c.fillStyle = line;
      c.fillRect(0, 0, W, W);
      for (let y = 0; y < 2; y++)
        for (let x = 0; x < 2; x++) {
          c.fillStyle = (x + y) % 2 ? color : high;
          c.beginPath();
          c.roundRect(x * 128 + 3, y * 128 + 3, 122, 122, 10);
          c.fill();
        }
    }).tex;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(w / unit, h / unit);
    return keep(new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: 0.02 }));
  };
  // swimming-pool tiles and warm paving behind the red machine
  zone(
    -70,
    13.5,
    tiled("#74cdea", "#a6e2f4", "#6cc6e5", 3.2, 83.5, 46, 0.32),
    tiled("#e6d2b0", "#cdb68f", "#ebd9ba", 6, 83.5, 90, 0.85),
  );
  // a white gallery for the yellow one
  zone(13.5, 44, mat("#f3f0ea", 0.85), mat("#ece8df", 0.6));
  // peach for the snack shelf, school green for the stairs
  zone(44, 86, mat("#ffb48f", 0.85), mat("#ffc6a6", 0.8));
  zone(86, 180, mat("#23936a", 0.85), mat("#2ba477", 0.8));
  group.add(
    box(83.5, 0.7, 0.4, mat("#3a9cc4", 0.4), -28.25, 0, WALL_Z + 0.2, 0.05),
    box(0.9, 46, 0.7, mat("#ffc21f", 0.4), 13.5, 0, WALL_Z + 0.3, 0.1),
    box(0.9, 46, 0.7, mat("#ffffff", 0.5), 44, 0, WALL_Z + 0.3, 0.1),
    box(0.9, 46, 0.7, mat("#ffffff", 0.5), 86, 0, WALL_Z + 0.3, 0.1),
  );
  return group;
}
