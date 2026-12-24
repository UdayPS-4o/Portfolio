/* The four boards on the studio floor, with their aluminium frames and pen trays. */
import * as THREE from "three";
import { BOARDS, type BoardId } from "../stops";
import { Geo, PAL } from "./lib";

type Area = { id: BoardId; x0: number; x1: number; z0: number; z1: number };
export const AREAS: Area[] = [
  { id: "white", x0: -44, x1: 122, z0: -26, z1: 66 },
  { id: "blue", x0: -64, x1: 142, z0: 98, z1: 262 },
  { id: "green", x0: -64, x1: 100, z0: 276, z1: 376 },
  { id: "red", x0: 128, x1: 262, z0: 270, z1: 376 },
];
/** Where each stop lies on its board. */
export const PLACES: [number, number][] = [
  [0, 0],
  [38, 0],
  [76, 0],
  [76, 35],
  [38, 35],
  [0, 35],
  [0, 172],
  [38, 172],
  [76, 172],
  [76, 207],
  [38, 207],
  [0, 207],
  [0, 340],
  [38, 340],
  [186, 340],
];

const boardShader = (color: string, grid: number, sheen: number) =>
  new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(color) }, uGrid: { value: grid }, uSheen: { value: sheen } },
    vertexShader: `varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec3 w; uniform vec3 uC; uniform float uGrid; uniform float uSheen;
      float line(float v, float px){ float f = abs(fract(v - .5) - .5); return 1. - smoothstep(px*.6, px*1.6, f); }
      void main(){
        vec3 V = normalize(w - cameraPosition);
        vec2 r = w.xz * .012 + V.xz / max(-V.y, .2) * .55;           // the ceiling lights, mirrored in the glossy board
        float a = r.x * 1.9 + r.y * 1.1;
        float band = smoothstep(.62, .8, sin(a * 2.)) * .55 + smoothstep(.93, .97, sin(a * 2. + 1.25)) * .35;
        vec3 c = mix(uC, vec3(1.), band * uSheen);
        if (uGrid > .5) {
          vec2 g = w.xz / 2., d = fwidth(g);
          float l = max(line(g.x, d.x), line(g.y, d.y)) * clamp(.2 / max(d.x, d.y), 0., 1.);
          c = mix(c, vec3(.75, .87, 1.), l * .085);
        }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });

export function createBoards(metal: THREE.Material) {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(1100, 1100),
    new THREE.MeshBasicMaterial({ color: "#c9d5e3" }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(100, -1.2, 160);
  group.add(floor);
  for (const a of AREAS) {
    const w = a.x1 - a.x0,
      d = a.z1 - a.z0,
      cx = (a.x0 + a.x1) / 2,
      cz = (a.z0 + a.z1) / 2;
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      boardShader(BOARDS[a.id].color, a.id === "blue" ? 1 : 0, a.id === "white" ? 0.5 : 0.06),
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(cx, 0, cz);
    const g = new Geo();
    const alu = "#dfe7f0",
      dark = "#9fb0c6";
    g.box(w + 2.4, 1.5, 1.2, alu, 0, -1, -d / 2 - 0.6, 0.2).box(
      w + 2.4,
      1.5,
      1.2,
      alu,
      0,
      -1,
      d / 2 + 0.6,
      0.2,
    );
    g.box(1.2, 1.5, d, alu, -w / 2 - 0.6, -1, 0, 0.2).box(1.2, 1.5, d, alu, w / 2 + 0.6, -1, 0, 0.2);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) g.box(2.2, 1.9, 2.2, dark, x * (w / 2 + 0.5), -1.1, z * (d / 2 + 0.5), 0.5);
    // the tray behind the top edge: pens and a felt eraser
    g.box(w * 0.7, 0.5, 5, alu, 0, -1, -d / 2 - 3.6, 0.2);
    for (let i = 0; i < Math.floor(w / 9); i++) {
      const x = -w * 0.32 + i * 6.4,
        c = [PAL.blue, PAL.red, PAL.ink, PAL.green][i % 4];
      if (i % 5 === 3)
        g.box(4, 1.1, 2, PAL.yellow, x, -0.1, -d / 2 - 3.2, 0.2).box(
          4,
          0.6,
          2,
          PAL.ink,
          x,
          -0.5,
          -d / 2 - 3.2,
          0.1,
        );
      else
        g.cyl(0.55, 0.55, 3.4, PAL.white, x, 0, -d / 2 - 3.2, 18, 0, Math.PI / 2).cyl(
          0.6,
          0.6,
          1.7,
          c,
          x + 2.4,
          0,
          -d / 2 - 3.2,
          18,
          0,
          Math.PI / 2,
        );
    }
    const frame = new THREE.Mesh(g.build(), metal);
    frame.position.set(cx, 0, cz);
    group.add(m, frame);
  }
  return group;
}
