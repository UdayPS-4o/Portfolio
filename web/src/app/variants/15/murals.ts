/* The paint on the hall itself. Every room has one large flat shape that runs over the wall, the floor and the bench.
   It is thrown from the sweet spot like a slide, so it only closes into a clean shape where the shards do too. */
import * as THREE from "three";
import { clamp, smooth, span } from "../_shared/kit";
import { P } from "./figures";

/** one per room, in the order of FIGURES: first and second colour (the shapes are in the shader below) */
const COLORS: [string, string][] = [
  [P.pink, P.pink], // a disc behind the name
  [P.yellow, P.yellow], // rays round the eye
  [P.pink, P.yellow], // sea and sun
  [P.cobalt, P.cobalt], // a diagonal
  [P.green, P.yellow], // the blocks of a town map
  [P.yellow, P.yellow], // the tracks of a disk
  [P.pink, P.pink], // a keyhole
  [P.pink, P.vermilion], // speed lines
  [P.cobalt, P.cobalt], // a crowd of dots
  [P.pink, P.vermilion], // each arrow on the colour of the other
  [P.ink, P.ink], // a dark board
  [P.yellow, P.yellow], // a disc behind the letter
];

/* p is in metres on the drawing plane, seen from the sweet spot. x of the answer is the first colour, y the second. */
const SHAPES = /* glsl */ `
float cut(float d) { float w = fwidth(d) * 0.75 + 1e-5; return 1.0 - smoothstep(-w, w, d); }
float box(vec2 p, vec2 b) { vec2 q = abs(p) - b; return max(q.x, q.y); }
vec2 mural(int s, vec2 p) {
  if (s == 0) return vec2(cut(length(p - vec2(0.0, 0.1)) - 2.75), 0.0);
  if (s == 1) {
    float a = atan(p.y + 0.1, p.x) / 6.2831853 * 14.0, k = abs(fract(a) - 0.5) - 0.25;
    return vec2(cut(k) * step(0.6, length(p)), 0.0);
  }
  if (s == 2) return vec2(cut(p.y + 1.2), cut(length(p - vec2(1.75, 1.15)) - 1.15) * cut(-p.y - 1.2));
  if (s == 3) return vec2(cut(-p.x * 0.62 + p.y - 0.3), 0.0);
  if (s == 4) {
    vec2 q = mat2(0.978, 0.208, -0.208, 0.978) * p, c = floor(q / vec2(1.9, 1.5)), g = q - (c + 0.5) * vec2(1.9, 1.5);
    float b = cut(box(g, vec2(0.86, 0.66))) * step(abs(c.x + 0.5), 2.6) * step(abs(c.y + 0.5), 2.1);
    float y = step(abs(c.x - 1.0) + abs(c.y - 0.0), 0.1);
    return vec2(b * (1.0 - y), b * y);
  }
  if (s == 5) { float r = length(p); return vec2(cut(abs(fract(r / 0.92) - 0.5) - 0.27) * cut(r - 4.6), 0.0); }
  if (s == 6) {
    float stem = max(max(abs(p.x) - 0.85 + min(p.y - 0.4, 0.0) * 0.36, p.y - 0.4), -p.y - 2.75);
    return vec2(cut(min(length(p - vec2(0.0, 0.95)) - 1.95, stem)), 0.0);
  }
  if (s == 7) {
    float i = floor(p.y / 0.62), h = fract(sin(i * 91.7 + 4.0) * 437.5), f = abs(p.y / 0.62 - i - 0.5) - 0.3;
    float b = cut(f * 0.62) * cut(p.x - 1.2 - h * 2.6);
    float two = step(0.5, fract(i * 0.5));
    return vec2(b * (1.0 - two), b * two);
  }
  if (s == 8) { vec2 g = fract(p / 0.7 + 0.5) - 0.5; return vec2(cut(length(g) * 0.7 - 0.225) * cut(-p.y - 3.0), 0.0); }
  if (s == 9) return vec2(cut(-p.y), cut(p.y));
  if (s == 10) return vec2(cut(-p.x * 0.12 - p.y - 1.15) * cut(p.y - 1.6 - p.x * 0.12), 0.0);
  return vec2(cut(length(p - vec2(0.0, 0.25)) - 2.65), 0.0);
}
uniform vec3 uSpot[2]; uniform vec2 uTurn[2]; uniform int uShape[2]; uniform float uSpread[2]; uniform vec3 uOne[2]; uniform vec3 uTwo[2]; uniform float uCoat; uniform float uPlane;
varying vec3 vHall;
vec3 coat(vec3 base, int k) {
  if (uSpread[k] <= 0.0) return base;
  vec3 d = vHall - uSpot[k];
  float ahead = d.x * uTurn[k].y + d.z * uTurn[k].x; ahead = -ahead;
  if (ahead < 0.8) return base;
  vec2 p = vec2(d.x * uTurn[k].x - d.z * uTurn[k].y, d.y) / ahead * uPlane;
  vec2 m = mural(uShape[k], p) * cut(length(p) - uSpread[k]) * uCoat * (1.0 - smoothstep(24.0, 34.0, ahead));
  float wear = 0.62 + 0.46 * base.g; // joints and grain still show through the paint
  return mix(mix(base, uOne[k] * wear, m.x), uTwo[k] * wear, m.y);
}`;

export function createMurals(spots: THREE.Vector3[], heads: number[], plane: number) {
  const pair = <T>(f: (k: number) => T) => ({ value: [f(0), f(1)] });
  // rooms take turns in two places, so the one you leave and the one you reach can both be seen
  const u = {
    uSpot: pair(() => new THREE.Vector3()),
    uTurn: pair(() => new THREE.Vector2(1, 0)),
    uShape: pair(() => 0),
    uSpread: pair(() => 0),
    uOne: pair(() => new THREE.Color()),
    uTwo: pair(() => new THREE.Color()),
    uCoat: { value: 1 },
    uPlane: { value: plane },
  };
  const held = [-1, -1];
  return {
    /** lets a material of the hall take the paint */
    coat<M extends THREE.MeshStandardMaterial>(m: M) {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader
          .replace("void main() {", "varying vec3 vHall;\nvoid main() {")
          .replace(
            "#include <project_vertex>",
            "#include <project_vertex>\nvHall = (modelMatrix * vec4(transformed, 1.0)).xyz;",
          );
        s.fragmentShader = s.fragmentShader
          .replace("void main() {", `${SHAPES}\nvoid main() {`)
          .replace(
            "#include <map_fragment>",
            "#include <map_fragment>\ndiffuseColor.rgb = coat(coat(diffuseColor.rgb, 0), 1);",
          );
      };
      m.customProgramCacheKey = () => "v15-hall";
      return m;
    },
    update(st: number, dark: number, bloom: number) {
      const first = clamp(Math.floor(st), 0, spots.length - 2);
      for (let i = first; i <= first + 1; i++) {
        const k = i % 2,
          d = st - i;
        if (held[k] !== i) {
          held[k] = i;
          u.uSpot.value[k].copy(spots[i]);
          u.uTurn.value[k].set(Math.cos(heads[i]), Math.sin(heads[i]));
          u.uShape.value[k] = i;
          u.uOne.value[k].set(COLORS[i][0]);
          u.uTwo.value[k].set(COLORS[i][1]);
        }
        // the paint runs out from the middle as you arrive and draws back when you leave
        const g = smooth(bloom) * (d < 0 ? smooth(span(d, -0.62, -0.06)) : 1 - smooth(span(d, 0.1, 0.62)));
        u.uSpread.value[k] = (5 * g) / (1.002 - g);
      }
      u.uCoat.value = 1 - 0.85 * smooth(dark); // the shadow picture needs a pale wall
    },
  };
}
