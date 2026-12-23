import * as THREE from "three";

export const CW = 1,
  CH = 1.72;
export const shared = {
  uTime: { value: 0 },
  uKey: { value: new THREE.Vector3(2, 5, 3) },
  uFill: { value: new THREE.Vector3() },
  uFlick: { value: 1 },
};
const VERT = /* glsl */ `
uniform float uBend; uniform vec2 uLift; varying vec2 vUv; varying vec3 vN, vT, vB, vW;
void main(){
  vUv = uv; vec3 p = position; vec2 q = uv - .5;
  p.z += uBend * (q.y*q.y*1.2 - .12 + q.x*q.y*.35);
  vec2 c = max(vec2(0.), (q * sign(uLift + 1e-5) - .06)); float l = c.x*c.x*c.y*c.y*length(uLift)*22.; p.z += l;
  vec3 n = normalize(vec3(-(uBend*.35*q.y) - l*2.6*sign(uLift.x+1e-5), -(uBend*(2.4*q.y+.35*q.x))/${CH} - l*1.9*sign(uLift.y+1e-5), 1.));
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
  #endif
  vec4 w = m * vec4(p,1.); vW = w.xyz; mat3 r = mat3(m);
  vN = normalize(r*n); vT = normalize(r*vec3(1.,0.,0.)); vB = normalize(r*vec3(0.,1.,0.));
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */ `
uniform sampler2D uFront, uBack; uniform float uTime, uFlick, uGlow; uniform vec3 uKey, uFill;
varying vec2 vUv; varying vec3 vN, vT, vB, vW;
float h2(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  vec2 a = (abs(vUv-.5) - vec2(.5-.055, .5-.055/${CH})) * vec2(1., ${CH});
  float cr = length(max(a,0.)); if (cr > .055) discard;
  bool f = gl_FrontFacing; vec2 uv = vec2(f ? vUv.x : 1.-vUv.x, 1.-vUv.y);
  vec4 t = f ? texture2D(uFront, uv) : texture2D(uBack, uv);
  vec3 base = pow(t.rgb, vec3(2.2)); float m = t.a;
  vec3 N = normalize(vN) * (f ? 1. : -1.), V = normalize(cameraPosition - vW), T = normalize(vT), B = normalize(vB);
  // embossing: the foil plate presses a ridge into the card
  float g = dFdx(m), k = dFdy(m); N = normalize(N + (T*g - B*k) * .55);
  vec3 L = normalize(uKey - vW), L2 = normalize(uFill - vW);
  float d = max(0., dot(N,L)*.75+.25), d2 = max(0., dot(N,L2)*.8+.2);
  vec3 lit = vec3(1.18,.9,.6)*d*.72*uFlick + vec3(1.,.93,.82)*d2*.62 + vec3(.1,.13,.12);
  vec3 col = base * lit;
  if (m > .02) {
    vec2 cell = floor(uv*vec2(150.,258.)); float r = h2(cell), r2 = h2(cell+7.3);
    float tilt = dot(V,T)*1.5 + dot(V,B)*1.1;
    float ph = tilt + (uv.x*.55+uv.y*.8) + r*.09;
    float w = .5+.5*cos(6.283*ph), w2 = .5+.5*cos(6.283*(ph+.36));
    vec3 gold = vec3(.92,.58,.17), rose = vec3(.95,.33,.27), teal = vec3(.13,.6,.52);
    vec3 fo = mix(mix(gold, rose, smoothstep(.55,1.,w)*.8), teal, smoothstep(.62,1.,w2)*.85);
    vec3 Nf = normalize(N + T*(r-.5)*.5 + B*(r2-.5)*.5), H = normalize(L+V), H2 = normalize(L2+V);
    float sp = pow(max(dot(N,H),0.),9.)*.9 + pow(max(dot(N,H2),0.),16.)*.55;
    float crawl = smoothstep(.93,1.,sin(uv.y*9. + uv.x*5. - uTime*1.1 + r*1.6));
    float fl = pow(max(dot(Nf,H2),0.),90.)*2.2 + crawl*step(.8,r2)*1.5;
    vec3 foil = fo*(.42 + sp*1.35) * mix(.75,1.15,uFlick) + (fo*.6+.4)*fl*.7 + vec3(1.,.85,.6)*sp*.13;
    col = mix(col, foil, m);
  }
  col *= 1. - smoothstep(.042,.055,cr)*.45;
  col += base*uGlow*vec3(.35,.26,.12);
  col = col/(1.+max(vec3(0.),col-.8)*.8);
  gl_FragColor = vec4(pow(max(col,0.), vec3(1./2.2)), 1.);
}`;
export function cardMaterial(front: THREE.Texture, back: THREE.Texture) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
    uniforms: {
      ...shared,
      uFront: { value: front },
      uBack: { value: back },
      uBend: { value: 0.12 },
      uLift: { value: new THREE.Vector2() },
      uGlow: { value: 0 },
    },
  });
}
export function plateTexture(p: { data: Uint8Array<ArrayBuffer>; w: number; h: number }, aniso: number) {
  const t = new THREE.DataTexture(p.data, p.w, p.h, THREE.RGBAFormat);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = aniso;
  t.unpackAlignment = 4;
  t.needsUpdate = true;
  return t;
}
