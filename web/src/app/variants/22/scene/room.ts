import * as THREE from "three";
import { STOPS } from "../stops";
import { C, D, Parts, drum, rbox, type Kit } from "./lib";

/** Wall, floor and wall lettering of each bay. Experience is a yellow hall, Projects a blue one. */
export const PAINT: { wall: string; floor: string; word: string }[] = [
  { wall: "#eef8f2", floor: "#a9e0c8", word: "#d5ecdf" },
  { wall: "#cdeedd", floor: "#a9e0c8", word: "#b2e0c9" },
  { wall: "#ffe9a8", floor: "#ffc21f", word: "#ffdc7d" },
  { wall: "#ffdccf", floor: "#ffc21f", word: "#ffc5b1" },
  { wall: "#cfe6ff", floor: "#ffc21f", word: "#aed4fd" },
  { wall: "#fff3cf", floor: "#ffc21f", word: "#ffe39b" },
  { wall: "#2c60ea", floor: "#1f4fd8", word: "#3f71f2" },
  { wall: "#d4e4ff", floor: "#2f62ea", word: "#b6cffc" },
  { wall: "#ffd3de", floor: "#2f62ea", word: "#fdb9ca" },
  { wall: "#ffe2a3", floor: "#2f62ea", word: "#ffd379" },
  { wall: "#16389f", floor: "#2f62ea", word: "#2348b8" },
  { wall: "#c5efdc", floor: "#2f62ea", word: "#a0e0c4" },
  { wall: "#fdf6e6", floor: "#ff9a85", word: "#f5e7c8" },
  { wall: "#ffb6a5", floor: "#ff9a85", word: "#ffa28d" },
  { wall: "#ffd152", floor: "#a9e0c8", word: "#ffc21f" },
];
const WALL_Z = -6.5;

export function buildRoom(k: Kit) {
  const g = new THREE.Group(),
    wall = new Parts(),
    floor = new Parts(),
    last = PAINT.length - 1;
  PAINT.forEach((p, i) => {
    const x0 = i ? i * D - D / 2 : -60,
      x1 = i < last ? i * D + D / 2 : last * D + 60,
      cx = (x0 + x1) / 2,
      w = x1 - x0,
      dark = "#" + new THREE.Color(p.wall).multiplyScalar(0.86).getHexString();
    wall.add(new THREE.BoxGeometry(w, 34, 1), p.wall, [cx, 17, WALL_Z - 0.5]);
    wall.add(new THREE.BoxGeometry(w, 0.7, 0.24), dark, [cx, 0.35, WALL_Z + 0.1]);
    wall.add(new THREE.BoxGeometry(w, 0.16, 0.12), dark, [cx, 12.6, WALL_Z + 0.02]);
    floor.add(new THREE.BoxGeometry(w, 1, 60), p.floor, [cx, -0.5, 20]);
    const deep = "#" + new THREE.Color(p.floor).multiplyScalar(0.88).getHexString();
    for (let n = Math.ceil(x0 / 7.5); n * 7.5 < x1; n++) floor.add(new THREE.BoxGeometry(0.05, 0.01, 60), deep, [n * 7.5, 0.004, 20]);
    for (const z of [-3, 8, 16]) floor.add(new THREE.BoxGeometry(w, 0.01, 0.05), deep, [cx, 0.004, z]);
  });
  // the walls between the halls, with a gate for the robot
  for (const [at, c] of [
    [1.5, "#ffc21f"],
    [5.5, "#1f4fd8"],
    [11.5, "#ff7a68"],
  ] as const) {
    const x = at * D;
    wall.add(rbox(0.9, 13, 3.4, 0.1), c, [x, 6.5, WALL_Z + 1.7]);
    wall.add(rbox(0.9, 2.4, 9, 0.1), c, [x, 11.8, 1]);
    wall.add(rbox(0.9, 13, 1.1, 0.1), c, [x, 6.5, 5]);
  }
  const put = (p: Parts, cast: boolean, m0: THREE.Material = k.painted) => {
    const m = new THREE.Mesh(p.geometry(), m0);
    m.receiveShadow = true;
    m.castShadow = cast;
    g.add(m);
  };
  put(wall, false);
  const ground = k.painted.clone(); // little sheen, so that the strong colours stay themselves
  ground.envMapIntensity = 0.45;
  ground.roughness = 0.8;
  put(floor, false, ground);

  // the rail runs through every hall
  const rail = new Parts(),
    a = -40,
    b = last * D + 40,
    mid = (a + b) / 2;
  for (const z of [-0.95, 0.95]) {
    rail.add(new THREE.BoxGeometry(b - a, 0.12, 0.5), C.dark, [mid, 0.06, z]);
    rail.add(new THREE.BoxGeometry(b - a, 0.24, 0.2), "#e6edf2", [mid, 0.22, z]);
  }
  put(rail, true);
  const sleepers = new THREE.InstancedMesh(rbox(0.4, 0.09, 2.7, 0.03), k.mat(C.ink), Math.floor((b - a) / 1.5)),
    m = new THREE.Matrix4();
  for (let i = 0; i < sleepers.count; i++) sleepers.setMatrixAt(i, m.makeTranslation(a + i * 1.5, 0.045, 0));
  sleepers.receiveShadow = true;
  sleepers.frustumCulled = false;
  g.add(sleepers);

  // the name of every section, painted on its wall
  const words: THREE.Mesh[] = STOPS.map((s, i) => {
    // left out where a sign or the word itself already stands there
    const t = ["intro", "experience", "delivo", "projects", "ecommerce", "ticketing", "skills"].includes(s.id) ? "" : s.label;
    const l = k.board(20, 6.4, (c, w, h) => { c.fillStyle = PAINT[i].wall; c.fillRect(0, 0, w, h); if (t) k.line(c, t, 10, 3.2, 7, PAINT[i].word, { weight: 800, max: 18 }); }, [i * D, 8.4, WALL_Z + 0.03], g, 48);
    const map = (l.mesh.material as THREE.MeshBasicMaterial).map;
    l.mesh.material = new THREE.MeshStandardMaterial({ map, roughness: 0.38 });
    l.mesh.receiveShadow = true;
    l.mesh.visible = !!t;
    l.mesh.userData.off = !t;
    return l.mesh;
  });
  return { g, words };
}
export { drum };
