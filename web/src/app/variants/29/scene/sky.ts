/* The evening behind the house: two colours, and stars near the roof. */
import * as THREE from "three";

export function createSky() {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mat = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { low: { value: new THREE.Color() }, high: { value: new THREE.Color() }, stars: { value: 0 } },
    vertexShader:
      "varying vec2 p; void main() { p = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }",
    fragmentShader: `varying vec2 p; uniform vec3 low, high; uniform float stars;
      float h(vec2 q) { return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); }
      void main() {
        vec3 c = mix(low, high, smoothstep(.05, .95, p.y));
        vec2 g = gl_FragCoord.xy / 46., i = floor(g), f = fract(g) - .5;
        float n = h(i), d = length(f - (vec2(h(i + 7.), h(i + 3.)) - .5) * .7);
        c += step(.72, n) * smoothstep(.07, .02, d) * stars * smoothstep(.35, .8, p.y) * .9;
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  const a = new THREE.Color(),
    b = new THREE.Color();
  return {
    mesh,
    set(from: [string, string], to: [string, string], k: number, stars: number) {
      mat.uniforms.low.value.copy(a.set(from[0]).lerp(b.set(to[0]), k));
      mat.uniforms.high.value.copy(a.set(from[1]).lerp(b.set(to[1]), k));
      mat.uniforms.stars.value = stars;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
