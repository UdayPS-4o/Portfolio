export const RISE = /* glsl */ `
uniform sampler2D uLand, uPush; uniform float uRise; uniform vec4 uBump;
const vec2 HALF = vec2(80., 53.);
float rise(vec2 p){ vec2 d = p - uBump.xy; return uRise + (1. - uRise) * uBump.z * exp(-dot(d, d) / uBump.w); }
/** Two corners of the paper lift off the table while the sheet still lies flat. */
float curl(vec2 p){ float a = max(0., p.x / HALF.x + p.y / HALF.y - 1.52), b = max(0., -p.x / HALF.x - p.y / HALF.y - 1.6); return (a * a * 46. + b * b * 40.) * (1. - uRise); }
float raw(vec2 p){ vec2 u = p / HALF * .5 + .5; return texture2D(uLand, u).r + texture2D(uPush, u).r; }
float land(vec2 p){ return max(raw(p), 0.) * rise(p); }`;
export const LAND_V = /* glsl */ `${RISE}
varying vec3 vP; varying float vFog;
void main(){ vec3 p = vec3(position.x, 0., position.z); p.y = land(p.xz); vP = p; p.y += curl(p.xz); vec4 mv = modelViewMatrix * vec4(p, 1.); vFog = -mv.z; gl_Position = projectionMatrix * mv; }`;
export const LAND_F = /* glsl */ `${RISE}
uniform sampler2D uInk; uniform vec3 uSun, uHaze; uniform float uTime, uFar; uniform vec4 uBrush;
varying vec3 vP; varying float vFog;
vec3 lin(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
void main(){
  vec2 p = vP.xz, uv = p / HALF * .5 + .5; vec4 t = texture2D(uLand, uv); float h = t.r + texture2D(uPush, uv).r, r = rise(p), e = .32;
  float relief = max(r, .3);
  vec3 n = normalize(vec3((raw(p - vec2(e, 0.)) - raw(p + vec2(e, 0.))) * relief, 2. * e, (raw(p - vec2(0., e)) - raw(p + vec2(0., e))) * relief));
  float water = 1. - smoothstep(-.02, .05, h), slope = 1. - n.y;
  vec3 col = mix(lin(222., 234., 206.), lin(240., 232., 200.), smoothstep(1.5, 5., h));
  col = mix(col, lin(150., 182., 126.), t.b * .75);
  vec3 rock = mix(lin(190., 178., 160.), lin(150., 146., 142.), fract(h * .9) * .5 + .2);
  col = mix(col, rock, smoothstep(.2, .46, slope) * smoothstep(1.6, 4.6, h) * .8);
  col = mix(col, lin(253., 251., 244.), smoothstep(6.8, 8.6, h + n.y * 1.6) * smoothstep(.62, .3, slope));
  // contour lines, straight from the height, with a heavier one every fifth
  float c = h * 2.5, w = fwidth(c) + 1e-4, a = abs(fract(c - .5) - .5) / w, b = abs(fract(c / 5. - .5) - .5) / (w / 5.);
  float ink = max((1. - smoothstep(.5, 1.3, a)) * .5 * (1. - smoothstep(.35, .8, w)), (1. - smoothstep(.9, 1.9, b)) * .8 * (1. - smoothstep(1.2, 3., w)));
  ink *= 1. - .5 * smoothstep(90., 170., vFog); // from high above, the lines step back behind the names
  col = mix(col, lin(156., 90., 40.), ink * step(.06, h));
  // light, and shadows found by walking towards the sun
  float sh = 1.; vec3 q = vec3(p.x, h * r, p.y); float st = .35;
  if (r > .02) for (int i = 0; i < 18; i++) { q += uSun * st; st *= 1.16; vec2 hu = q.xz / HALF * .5 + .5; float o = land(q.xz) + texture2D(uLand, hu).g * r; sh = min(sh, 1. - clamp((o - q.y) * 2.6, 0., 1.)); if (q.y > 16.) break; }
  float df = max(dot(n, uSun), 0.) / max(uSun.y, .25); df = mix(1., df, .82);
  vec3 lit = mix(vec3(.43, .5, .66), vec3(1.1, 1.0, .84), clamp(min(df, 1.35) * mix(.12, 1., sh), 0., 1.25));
  // water keeps its printed shore lines and moves a little
  vec3 wc = mix(lin(111., 168., 196.), lin(160., 204., 220.), smoothstep(-1.6, 0., h));
  float shore = abs(fract(h * 3.2 - uTime * .12) - .5) / (fwidth(h * 3.2) + 1e-4); wc = mix(wc, lin(70., 125., 158.), (1. - smoothstep(.4, 1.3, shore)) * .55 * smoothstep(-2., -.2, h));
  float fo = sin(p.x * 2.3 + sin(p.y * 3.1) * 1.3 + uTime * 5.) * sin(p.y * 5. + p.x * .8 + sin(uTime * 2. + p.x) ); wc = mix(wc, vec3(1.), smoothstep(.15, .6, fo) * t.a * .9);
  vec3 hv = normalize(cameraPosition - vP + uSun * 60.); wc += pow(max(hv.y, 0.), 60.) * .1;
  col = mix(col, wc, water); lit = mix(lit, mix(vec3(.62, .7, .8), vec3(1.), sh), water);
  vec4 ov = texture2D(uInk, vec2(uv.x, 1. - uv.y)); col = mix(col, ov.rgb / max(ov.a, .001), ov.a);
  col *= lit * (1. - min(curl(p) * .035, .3));
  float ring = abs(length(p - uBrush.xy) - uBrush.z); col = mix(col, lin(195., 42., 24.), (1. - smoothstep(.04, .04 + fwidth(ring) * 1.5, ring)) * uBrush.w);
  col = mix(col, uHaze, smoothstep(uFar * .45, uFar * 1.9, vFog) * .82);
  gl_FragColor = vec4(col, 1.);
  #include <colorspace_fragment>
}`;
export const SKY_V = `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const SKY_F = `uniform vec3 uSun; varying vec3 vD; void main(){ vec3 d = normalize(vD); float y = d.y; vec3 hz = vec3(.94,.79,.6), up = vec3(.56,.7,.72), g = vec3(.82,.72,.56);
 vec3 c = mix(hz, vec3(.9,.83,.7), smoothstep(0., .16, y)); c = mix(c, up, smoothstep(.1, .6, y)); c = mix(c, g, smoothstep(0., -.25, y));
 float s = max(dot(normalize(vec3(d.x, d.y, d.z)), normalize(vec3(uSun.x, .22, uSun.z))), 0.); c += vec3(1., .7, .35) * (pow(s, 12.) * .22 + pow(s, 700.) * 1.4); gl_FragColor = vec4(c, 1.);
 #include <colorspace_fragment>
}`;
/* The falls: fifty separate strands. Each has its own speed, width and place in the pattern, so no strand mirrors the next. */
export const FALL_V = `attribute float aI; uniform float uTime, uHold; varying float vY, vI, vX, vR; void main(){ vY = position.y; vI = aI; vX = position.x * 20.; vR = fract(sin(aI * 91.7) * 4375.85); float t = position.y; float wide = .85 + vR * .75 + t * .5; vec3 p = vec3((aI * 8.4 - 4.2) * (1. + t * .07) + position.x * wide + sin(aI * 91.) * .04 + sin(t * 9. - uTime * 3. + vR * 40.) * .03 * t, 9.5 - t * t * (9.4 + vR * .5), .2 + t * (1.75 + vR * .7)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`;
export const FALL_F = `uniform float uTime, uHold; varying float vY, vI, vX, vR; void main(){ float gate = clamp(uHold * 1.8 - vI * .8, 0., 1.); if (vY < gate - .001) discard; float q = vY * (1.15 - vY * .4), u = uTime * (.55 + vR * .35); float s = sin((q * 3.1 - u) * 6.283 + vR * 31.) * .55 + sin((q * 7.3 - u * 1.7) * 6.283 + vR * 77.) * .45; vec3 c = mix(vec3(.2,.44,.6), vec3(.62,.82,.9), smoothstep(-.9, .1, s)); c = mix(c, vec3(1.), smoothstep(.1, .75, s + vY * .55)); c *= 1. - .28 * vX * vX * (1. - vY * .6); gl_FragColor = vec4(c, 1. - smoothstep(.93, 1., vY) * .8);
 #include <colorspace_fragment>
}`;
