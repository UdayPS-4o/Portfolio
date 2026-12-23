/* All colour is authored in display space and written straight out: this is paint, not physics. */
export const SKY = /* glsl */ `
uniform vec3 uTop, uMid, uHor, uGlow, uSunDir; uniform float uNight;
vec3 skyBase(vec3 d){
  float y = max(d.y, 0.0);
  vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.24, y));
  c = mix(c, uTop, smoothstep(0.12, 0.72, y));
  float s = max(dot(d, uSunDir), 0.0);
  return mix(c, uGlow, pow(s, 5.0) * 0.28 + pow(s, 34.0) * 0.4);
}
vec3 haze(vec3 c, vec3 d, float dist, float k){ d.y = max(d.y, 0.012); return mix(skyBase(normalize(d)), c, exp(-dist * k)); }
`;

export const skyVert = /* glsl */ `
varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`;
export const skyFrag = /* glsl */ `
precision highp float; varying vec3 vD; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uCloud, uSunCol;
${SKY}
void main(){
  vec3 d = normalize(vD); vec3 c = skyBase(d);
  float y = max(d.y, 0.0);
  // brushed cloud bands: two stretched layers of painted noise, lit from the sun side
  float az = atan(d.x, -d.z);
  vec2 q = vec2(az * 0.42 + uTime * 0.0012, y * 2.3);
  float warp = texture2D(uNoise, q * vec2(0.8, 0.6)).g - 0.5;
  float n1 = texture2D(uNoise, q * vec2(1.0, 2.6) + warp * 0.10).r;
  float n2 = texture2D(uNoise, q * vec2(2.6, 9.0) + vec2(0.3, 0.1) + warp * 0.2).b;
  float band = smoothstep(0.02, 0.1, y) * (1.0 - smoothstep(0.38, 0.8, y));
  float cl = smoothstep(0.5, 0.74, n1 * 0.78 + n2 * 0.28) * band;
  float s = max(dot(d, uSunDir), 0.0);
  vec3 lit = mix(uCloud, uGlow, pow(s, 3.0) * 0.75);
  float under = texture2D(uNoise, q * vec2(1.0, 2.6) + warp * 0.10 + vec2(0.0, 0.035)).r;
  lit = mix(lit, uMid * 0.86, smoothstep(-0.02, 0.09, under - n1) * 0.55);
  c = mix(c, lit, cl * 0.62);
  c += (n2 - 0.5) * 0.035; // canvas tooth
  // stars
  if (uNight > 0.02) {
    vec3 g = d * 150.0; vec3 id = floor(g); float h = fract(sin(dot(id, vec3(12.98, 78.23, 37.71))) * 43758.5);
    float st = step(0.9945, h) * smoothstep(0.42, 0.0, length(fract(g) - 0.5));
    c += vec3(1.0, 0.94, 0.86) * st * uNight * smoothstep(0.08, 0.4, y) * (0.55 + 0.45 * sin(uTime * 1.6 + h * 900.0)) * (1.0 - cl);
  }
  // the sun by day, the moon by night: a disc with a hand-cut edge
  float ang = acos(clamp(dot(d, uSunDir), -1.0, 1.0));
  float edge = 0.052 + (texture2D(uNoise, d.xy * 3.0).r - 0.5) * 0.004;
  float disc = 1.0 - smoothstep(edge - 0.0022, edge, ang);
  float crater = smoothstep(0.52, 0.7, texture2D(uNoise, d.xy * 4.2 + 0.2).r) * 0.13 * uNight;
  c = mix(c, uSunCol * (1.0 - crater), disc * (1.0 - cl * 0.35));
  gl_FragColor = vec4(c, 1.0);
}`;

export const LAKES = /* glsl */ `
uniform vec4 uLake[2];
float lakeAt(vec2 p){ float a = -1.0; for (int i = 0; i < 2; i++) { vec2 q = (p - uLake[i].xy) / uLake[i].zw; a = max(a, 1.0 - length(q) + 0.05 * sin(p.x * 0.05) * sin(p.y * 0.07)); } return a; }
`;

export const groundVert = /* glsl */ `
varying vec3 vW; uniform vec3 uCam;
void main(){ vec3 p = position; p.xz += uCam.xz; vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`;
export const groundFrag = /* glsl */ `
precision highp float; varying vec3 vW; uniform vec3 uCam, uLand, uSunCol; uniform sampler2D uNoise; uniform float uTime; uniform vec4 uShade; uniform float uField;
${SKY}${LAKES}
void main(){
  vec3 v = vW - uCam; float dist = length(v); vec3 d = v / dist;
  float n = texture2D(uNoise, vW.xz * 0.004).r, n2 = texture2D(uNoise, vW.xz * 0.021).g;
  vec3 c = uLand * (0.72 + n * 0.5 + (n2 - 0.5) * 0.35);
  // field strips
  float strip = texture2D(uNoise, vec2(vW.x * 0.012 + vW.z * 0.003, 0.3)).b;
  c = mix(c, mix(uLand, uMid, 0.45) * (0.7 + strip * 0.6), 0.55 * uField);
  // light from the low sun raking across
  c = mix(c, uGlow, pow(max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0), 8.0) * 0.16);
  // the flock's own shadow
  float sh = 1.0 - smoothstep(0.0, 1.0, length((vW.xz - uShade.xy) / vec2(26.0, 15.0)));
  c *= 1.0 - sh * 0.34 * uShade.z;
  float lk = lakeAt(vW.xz);
  float w = smoothstep(0.0, 0.012, lk);
  if (w > 0.0) {
    vec2 r = vec2(texture2D(uNoise, vW.xz * vec2(0.02, 0.05) + uTime * 0.006).r, texture2D(uNoise, vW.xz * vec2(0.03, 0.08) - uTime * 0.008).g) - 0.5;
    vec3 rd = normalize(vec3(d.x + r.x * 0.12, -d.y + abs(r.y) * 0.16 + 0.01, d.z));
    vec3 wc = skyBase(rd) * 0.86;
    vec2 a = normalize(uSunDir.xz), b = normalize(d.xz);
    float path = pow(max(dot(a, b), 0.0), 420.0) ;
    float gl = smoothstep(0.08, 0.2, r.x + r.y * 0.6);
    wc = mix(wc, uSunCol, path * (0.25 + gl * 0.7) * 0.8);
    wc *= 1.0 - sh * 0.2 * uShade.z;
    wc = mix(wc, uLand * 0.6, (1.0 - smoothstep(0.012, 0.03, lk)) * 0.6);
    c = mix(c, wc, w);
    gl_FragColor = vec4(haze(c, d, dist, mix(0.0052, 0.0022, w)), 1.0); return;
  }
  gl_FragColor = vec4(haze(c, d, dist, 0.0052), 1.0);
}`;

/* City: one instanced box (and one dome, one tree) wrapped around the camera so it never ends. */
export const cityVert = /* glsl */ `
attribute vec4 iPos; attribute vec4 iDim; // x,z,yaw,seed / w,h,d,base
uniform vec3 uCam, uCityBox; uniform float uMirror, uField, uKind; uniform vec4 uClear;
varying vec3 vW, vN, vL; varying float vSeed, vH;
${LAKES}
void main(){
  vec2 L = uCityBox.xy; vec2 q = mod(iPos.xy - uCam.xz + L * 0.5, L) - L * 0.5 + uCam.xz;
  float keep = 1.0 - smoothstep(-0.10, -0.03, lakeAt(q));
  keep *= uKind > 1.5 ? smoothstep(66.0, 100.0, length(q - uCam.xz)) : smoothstep(38.0, 66.0, length(q - uCam.xz));
  if (uKind < 1.5) keep *= 1.0 - uField;
  float cs = cos(iPos.z), sn = sin(iPos.z);
  vec3 p = position * iDim.xyz; p.y = (p.y + iDim.w) * keep; p.xz *= step(0.02, keep);
  p.xz = mat2(cs, -sn, sn, cs) * p.xz; vec3 n = normal; n.xz = mat2(cs, -sn, sn, cs) * n.xz;
  vL = position * iDim.xyz; vH = iDim.y; vSeed = iPos.w; vN = n;
  vW = vec3(q.x, 0.0, q.y) + p; vW.y = mix(vW.y, -vW.y, uMirror);
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
export const cityFrag = /* glsl */ `
precision highp float; varying vec3 vW, vN, vL; varying float vSeed, vH; uniform vec3 uCam, uLand, uWall; uniform float uLamps, uMirror, uKind, uTime; uniform sampler2D uNoise;
${SKY}${LAKES}
void main(){
  vec3 v = vW - uCam; float dist = length(v); vec3 d = v / dist;
  if (uMirror > 0.5) { vec2 g = uCam.xz + v.xz * uCam.y / (uCam.y - vW.y); if (lakeAt(g) < 0.012) discard; if (fract(vW.y * 1.7 + sin(g.y * 2.0 + uTime) * 0.4) < 0.22) discard; }
  float l = max(dot(normalize(vN), uSunDir), 0.0);
  vec3 base = uKind > 1.5 ? mix(uLand * 0.55, uMid * 0.6, vSeed * 0.35) : mix(uWall, uLand, vSeed * 0.75);
  vec3 c = base * (0.62 + 0.25 * max(vN.y, 0.0)) + uGlow * l * (uKind > 1.5 ? 0.16 : 0.42);
  c *= 0.7 + 0.3 * smoothstep(0.0, 7.0, abs(vW.y));
  if (uKind > 1.5) { // leaves: ragged outline, dappled light, dark skirts
    vec3 leaf = texture2D(uNoise, vL.xy * 0.045 + vL.z * 0.03 + vSeed).rgb; float n = leaf.g;
    if (uMirror < 0.5 && dot(normalize(vN), -d) < n * 0.62 - 0.02) discard;
    c *= 0.66 + n * 0.62; c = mix(c * 0.62, c, smoothstep(0.35, 1.7, vL.y / max(vH, 0.1)));
  }
  if (uKind < 0.5 && abs(vN.y) < 0.5) {
    vec2 g = vec2(abs(vN.x) > 0.5 ? vL.z : vL.x, vL.y) / vec2(1.15, 1.7); vec2 f = fract(g), id = floor(g);
    float win = step(0.28, f.x) * step(f.x, 0.74) * step(0.3, f.y) * step(f.y, 0.78) * step(0.6, vL.y) * step(vL.y, vH - 0.5);
    float h = fract(sin(dot(id + vSeed * 91.0, vec2(12.9898, 78.233))) * 43758.5453);
    c = mix(c, base * 0.42, win * 0.6);
    c = mix(c, mix(vec3(1.0, 0.78, 0.44), vec3(1.0, 0.9, 0.7), h), win * step(1.0 - uLamps * 0.62, h));
  }
  c = haze(c, d, dist, uKind < 1.5 ? 0.0044 : 0.0052);
  if (uMirror > 0.5) c = mix(c, skyBase(vec3(d.x, abs(d.y), d.z)) * 0.8, 0.42);
  gl_FragColor = vec4(c, 1.0);
}`;

/* The flock. Two rows of a position texture are blended per bird, then disturbed. */
export const birdVert = (tw: number) => /* glsl */ `
precision highp float; precision highp sampler2D;
attribute float aWing; attribute float aId; attribute vec4 aSeed;
uniform sampler2D uPos; uniform float uRows, uTime, uT, uBulge, uFA, uFB, uFO, uO, uBall, uSpin, uTilt, uSize, uMirror, uTv, uCalm, uSway;
uniform vec3 uCA, uCB, uCO, uBallPos, uCam; uniform vec2 uRA, uRB, uRO; uniform vec2 uLoose; uniform float uScA, uScB, uTurnA, uTurnB;
uniform vec3 uRayO, uRayD[3]; uniform float uFear[3];
varying vec3 vN, vW; varying float vAcc, vSeed;
vec4 cell(float form){ int id = int(aId); return texelFetch(uPos, ivec2(id % ${tw}, id / ${tw} + int(form * uRows + 0.5)), 0); }
vec3 flow(vec3 p, float t){
  return vec3(sin(p.y * 0.21 + t * 0.9 + p.z * 0.13) + sin(p.z * 0.17 - t * 0.6),
              sin(p.x * 0.16 - t * 0.7 + p.z * 0.11) + 0.6 * sin(p.x * 0.33 + t * 1.1),
              sin(p.x * 0.19 + t * 0.8) + sin(p.y * 0.23 - t * 0.5));
}
vec3 seat(vec3 q, vec3 c, vec2 r, float loose, float sc, float turn, float t){
  q *= sc; q += flow(q, t * 0.8) * loose * (0.7 + aSeed.x * 0.6);
  q += vec3(sin(t * 2.1 + aSeed.y * 40.0), cos(t * 1.7 + aSeed.z * 40.0), sin(t * 1.3 + aSeed.x * 40.0)) * 0.09 * uCalm;
  float a = uSpin * (1.0 - min(loose, 1.0) * 0.5) + turn, cs = cos(a), sn = sin(a);
  q.xz = vec2(cs * q.x + sn * q.z, -sn * q.x + cs * q.z);
  float ct = cos(uTilt), st = sin(uTilt); q.yz = vec2(ct * q.y - st * q.z, st * q.y + ct * q.z);
  q.xy += vec2(-sin(uSway) * q.y, sin(uSway) * q.x);
  return c + vec3(r.x * q.x + r.y * q.z, q.y, -r.y * q.x + r.x * q.z);
}
vec3 where(float t, float tt, vec4 a, vec4 b, vec4 o){
  float dl = aSeed.x * 0.42; float e = smoothstep(dl, dl + 0.58, tt);
  vec3 p = mix(seat(a.xyz, uCA, uRA, uLoose.x, uScA, uTurnA, t), seat(b.xyz, uCB, uRB, uLoose.y, uScB, uTurnB, t), e);
  float k = 4.0 * e * (1.0 - e);
  float an = aSeed.y * 6.283 + t * 0.35 + e * 2.4; float rad = (3.5 + aSeed.z * aSeed.z * 30.0) * uBulge;
  p += (vec3(uRA.x, 0.0, -uRA.y) * cos(an) * rad + vec3(0.0, sin(an) * rad * 0.62, 0.0)) * k;
  p += flow(p * 0.9, t * 1.5) * k * mix(0.9, 3.0, uBulge);
  if (uO > 0.001) { float q = uBulge < 0.01 ? uO : smoothstep(aSeed.w * 0.35, aSeed.w * 0.35 + 0.65, uO); p = mix(p, seat(o.xyz, uCO, uRO, 0.02, uScB, 0.0, t), q); p += flow(p, t * 2.0) * 1.6 * 4.0 * q * (1.0 - q) * uBulge; }
  if (abs(uBall) > 0.002) {
    float a1 = aSeed.y * 6.283 + t * (1.2 + aSeed.x), z = aSeed.z * 2.0 - 1.0, s = sqrt(1.0 - z * z);
    vec3 bp = uBallPos + vec3(cos(a1) * s, z, sin(a1) * s) * (3.2 + 3.4 * pow(aSeed.w, 0.4));
    p = mix(p, bp, uBall * (0.72 + 0.28 * aSeed.x));
  }
  return p;
}
vec3 fear(vec3 p){
  for (int i = 0; i < 3; i++) {
    vec3 v = p - uRayO; float along = dot(v, uRayD[i]); vec3 off = v - uRayD[i] * along; float l = length(off) + 0.001;
    float R = along * 0.115 + 1.0; float f = max(0.0, 1.0 - l / R); 
    p += (off / l * f * R * 0.9 - uRayD[i] * f * f * R * (aSeed.w - 0.3) * 1.4) * uFear[i];
  }
  vec3 c = p - uCam; float dc = length(c); p += c / dc * max(0.0, 3.4 - dc);
  return p;
}
void main(){
  vec4 a = cell(uFA), b = cell(uFB), o = uO > 0.001 ? cell(uFO) : b;
  vec3 p = fear(where(uTime, uT, a, b, o));
#ifdef SOFT
  vec3 vel = (uCB - uCA) * uTv;
#else
  vec3 vel = (fear(where(uTime + 0.06, uT + uTv * 0.06, a, b, o)) - p) / 0.06;
#endif
  float sp = length(vel);
  vec3 rest = vec3(uRB.x, 0.12 * sin(uTime * 0.6 + aSeed.y * 9.0), -uRB.y) + vec3(-uRB.y, 0.0, -uRB.x) * (aSeed.z - 0.5) * 0.8;
  vec3 fw = normalize(vel * 0.16 + rest * 1.0);
  vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0)) + 0.0001); vec3 up = cross(rt, fw);
  float bank = clamp(dot(vel, rt) * 0.03, -0.8, 0.8) + (aSeed.x - 0.5) * 0.7;
  float rate = 7.0 + aSeed.w * 4.0 + min(sp, 30.0) * 0.25;
  float glide = smoothstep(0.25, 0.75, 0.5 + 0.5 * sin(uTime * 0.9 + aSeed.y * 30.0));
  float w = abs(aWing), ph = uTime * rate + aSeed.y * 50.0;
  float flap = (sin(ph - w * 1.6) * (0.35 + 0.65 * glide) + 0.22) * uCalm + 0.3 * (1.0 - uCalm);
  vec3 q = position; q.y += w * w * flap * 1.35; q.x *= 1.0 - 0.18 * abs(flap);
  vec3 n = normalize(vec3(-sign(aWing) * flap * 0.9, 1.0, 0.0));
  float cb = cos(bank), sb = sin(bank); q.xy = vec2(cb * q.x - sb * q.y, sb * q.x + cb * q.y); n.xy = vec2(cb * n.x - sb * n.y, sb * n.x + cb * n.y);
  float size = uSize * (0.82 + 0.36 * aSeed.w);
  // tilt every bird a little towards the viewer so its wings always read
  vec3 toCam = normalize(uCam - p); up = normalize(up + toCam * 0.75); rt = normalize(cross(fw, up)); fw = cross(up, rt);
  vec3 wp = p + (rt * q.x + up * q.y + fw * q.z) * size;
  vN = rt * n.x + up * n.y; 
  if (uMirror > 0.5) wp.y = -wp.y;
  vW = wp; vAcc = mix(a.w, b.w, smoothstep(0.3, 0.7, uT)); if (uO > 0.5) vAcc = o.w; vSeed = aSeed.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;
export const birdFrag = /* glsl */ `
precision highp float; varying vec3 vN, vW; varying float vAcc, vSeed;
uniform vec3 uCam, uInk, uPale, uAccent; uniform float uTone, uMirror, uTime;
${SKY}${LAKES}
void main(){
  vec3 v = vW - uCam; float dist = length(v); vec3 d = v / dist;
  if (uMirror > 0.5) { vec2 g = uCam.xz + v.xz * uCam.y / (uCam.y - vW.y); if (vW.y > 0.0 || lakeAt(g) < 0.012) discard; if (fract(vW.y * 0.9 + sin(g.y * 1.3 + uTime * 1.4) * 0.35) < 0.3) discard; }
  float l = abs(dot(normalize(vN), uSunDir));
  vec3 ink = mix(uInk, uPale, uTone) * (0.86 + vSeed * 0.24);
  vec3 c = mix(ink, uAccent, vAcc * 0.92);
  c += uGlow * pow(l, 5.0) * mix(0.34, 0.12, uTone);
  c = haze(c, d, dist, 0.0021);
  if (uMirror > 0.5) c = mix(c, skyBase(vec3(d.x, abs(d.y), d.z)) * 0.86, 0.45);
  gl_FragColor = vec4(c, 1.0);
}`;

/* Close-up birds: the falcon under your pointer, the starlings on the wires, poles and wires. */
export const propVert = /* glsl */ `
attribute float aFlap; attribute vec4 iPos; attribute vec4 iPose; // xyz+scale / yaw, lean, open, seed
uniform float uTime; uniform vec3 uCam; varying vec3 vN, vW, vP; varying float vF, vSeed;
void main(){
  vec3 q = position; vec3 n = normal; float w = abs(aFlap);
  if (w > 0.0) {
    float f = sin(uTime * (15.0 + iPose.w * 5.0) - w * 1.2 + iPose.w * 40.0) * 0.8 + 0.25;
    q.y += w * f * iPose.z; q.x *= mix(0.12, 1.0, iPose.z); q.yz = mix(vec2(q.y * 0.4 + 0.02, q.z), q.yz, iPose.z);
  }
  float cl = cos(iPose.y), sl = sin(iPose.y); q.yz = vec2(cl * q.y - sl * q.z, sl * q.y + cl * q.z); n.yz = vec2(cl * n.y - sl * n.z, sl * n.y + cl * n.z);
  float cy = cos(iPose.x), sy = sin(iPose.x); q.xz = vec2(cy * q.x + sy * q.z, -sy * q.x + cy * q.z); n.xz = vec2(cy * n.x + sy * n.z, -sy * n.x + cy * n.z);
  vP = position; vN = n; vF = w; vSeed = iPose.w; vW = iPos.xyz + q * iPos.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
export const propFrag = /* glsl */ `
precision highp float; varying vec3 vN, vW, vP; varying float vF, vSeed; uniform vec3 uCam, uBody, uSheen; uniform float uSpeck;
${SKY}
void main(){
  vec3 d = normalize(vW - uCam); vec3 n = normalize(vN); if (dot(n, d) > 0.0) n = -n;
  float l = max(dot(n, normalize(uSunDir + vec3(0.0, 0.25, 0.0))), 0.0), rim = pow(1.0 - max(dot(n, -d), 0.0), 3.0);
  vec3 c = uBody * (0.75 + 0.5 * max(n.y, 0.0));
  c = mix(c, uSheen, pow(max(dot(n, normalize(vec3(0.2, 0.9, 0.3) - d)), 0.0), 7.0) * 0.55 * step(0.1, uSpeck));
  vec3 g = vP * 17.0; vec3 id = floor(g); float h = fract(sin(dot(id, vec3(12.98, 78.23, 37.71))) * 43758.5);
  c = mix(c, vec3(0.96, 0.85, 0.7), step(0.8, h) * smoothstep(0.42, 0.2, length(fract(g) - 0.5)) * uSpeck * step(vP.z, 0.27));
  if (uSpeck > 0.1 && vP.z > 0.47) c = vec3(0.93, 0.68, 0.32);
  c += uGlow * (l * 0.34 + rim * 0.42);
  gl_FragColor = vec4(c, 1.0);
}`;
export const wireVert = /* glsl */ `
varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const wireFrag = /* glsl */ `
precision highp float; varying vec3 vW; uniform vec3 uCam, uBody;
${SKY}
void main(){ vec3 v = vW - uCam; float dist = length(v); gl_FragColor = vec4(haze(mix(uBody, uGlow, 0.08), v / dist, dist, 0.002), 1.0); }`;
