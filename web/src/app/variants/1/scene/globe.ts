import * as THREE from "three";
import { INDORE, INDIA, LAND } from "./geo";
import { canvasTexture } from "./kit3d";

/* The surface of the Earth, painted once by the graphics card: land and shelf from hand-made outlines with a
   noisy coast, mountains, deserts, forests, ice, and the lights people leave on at night. */

const RANGES: { w: number; k?: number; line: number[] }[] = [
  { w: 20, k: 1, line: [71, 36, 77, 34, 82, 30, 88, 28.3, 95, 29.5, 99, 27] },
  { w: 52, k: 0.5, line: [80, 34, 88, 33.5, 97, 33] },
  { w: 18, line: [70, 40, 78, 42, 86, 44, 92, 48] },
  { w: 9, line: [73.8, 19, 74.6, 15, 76.6, 10.5] },
  { w: 20, line: [-150, 63, -132, 58, -121, 50, -114, 45, -107, 39, -105, 30, -100, 20] },
  { w: 18, line: [-78, 6, -79, -3, -76, -11, -69, -18, -70, -30, -72, -42, -73, -50] },
  { w: 14, line: [6, 45, 10, 46.7, 15, 47] },
  { w: 12, line: [40, 43, 47, 41.5] },
  { w: 20, line: [44, 38, 51, 34, 57, 29] },
  { w: 10, line: [60, 66, 59, 58, 57, 52] },
  { w: 14, line: [-7, 31.5, 2, 35] },
  { w: 26, line: [38, 12, 37, 3, 34, -5, 32, -14, 29, -29] },
  { w: 12, line: [152, -28, 148, -36] },
  { w: 12, line: [137, 36, 141, 39] },
  { w: 16, line: [-45, 62, -38, 68] },
  { w: 14, line: [100, 25, 104, 30, 110, 33] },
  { w: 12, line: [7, 60, 14, 66] },
];
const LIGHTS = [
  77.2, 28.6, 72.9, 19.1, 77.6, 13, 80.2, 13.1, 88.3, 22.6, 78.5, 17.4, 72.6, 23, 55.3, 25.2, 46.7, 24.7,
  51.4, 35.7, 67, 24.9, 74.3, 31.5, 90.4, 23.8, 100.5, 13.7, 103.8, 1.4, 106.8, -6.2, 121, 14.6, 114.2, 22.3,
  121.5, 31.2, 116.4, 39.9, 127, 37.5, 139.7, 35.7, 135.5, 34.7, 106.6, 10.8, 104, 30.6, 151.2, -33.9, 145,
  -37.8, 37.6, 55.8, 30.5, 50.4, 29, 41, 31.2, 30, 36.8, -1.3, 3.4, 6.5, 28, -26.2, 18.4, -33.9, -0.1, 51.5,
  2.3, 48.9, 4.9, 52.4, 13.4, 52.5, 12.5, 41.9, -3.7, 40.4, 9.2, 45.5, 18, 59.3, -74, 40.7, -71, 42.3, -77,
  38.9, -87.6, 41.9, -79.4, 43.7, -95.4, 29.8, -96.8, 32.8, -80.2, 25.8, -118.2, 34, -122.4, 37.8, -122.3,
  47.6, -99.1, 19.4, -74.1, 4.7, -77, -12, -46.6, -23.5, -43.2, -22.9, -58.4, -34.6, -70.7, -33.4,
];

export function bakeGlobe(renderer: THREE.WebGLRenderer, soft: boolean) {
  const W = soft ? 1024 : 2048,
    H = W / 2;
  // red: land with a shallow shelf around it, green: mountains, blue: cities
  const mask = canvasTexture(2048, 1024, (g, w, h) => {
    const X = (lon: number) => ((lon + 180) / 360) * w,
      Y = (lat: number) => ((90 - lat) / 180) * h;
    const ring = (p: number[]) => {
      const n = p.length;
      g.beginPath();
      g.moveTo((X(p[n - 2]) + X(p[0])) / 2, (Y(p[n - 1]) + Y(p[1])) / 2);
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n;
        g.quadraticCurveTo(X(p[i]), Y(p[i + 1]), (X(p[i]) + X(p[j])) / 2, (Y(p[i + 1]) + Y(p[j + 1])) / 2);
      }
      g.closePath();
    };
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    g.lineJoin = g.lineCap = "round";
    for (const [width, red] of [
      [44, 26],
      [30, 54],
      [18, 84],
      [9, 110],
    ]) {
      g.lineWidth = width;
      g.strokeStyle = `rgb(${red},0,0)`;
      for (const p of LAND) {
        ring(p);
        g.stroke();
      }
    }
    g.fillStyle = "rgb(255,0,0)";
    for (const p of LAND) {
      ring(p);
      g.fill();
    }
    ring(INDIA);
    g.fill();
    g.globalCompositeOperation = "lighter";
    for (const { w: width, k: strength = 0.62, line } of RANGES)
      for (let k = 8; k > 0; k--) {
        g.lineWidth = (width * k) / 4.6;
        g.strokeStyle = `rgba(0,255,0,${0.125 * strength})`;
        g.beginPath();
        for (let i = 0; i < line.length; i += 2) g.lineTo(X(line[i]), Y(line[i + 1]));
        g.stroke();
      }
    const lamp = (lon: number, lat: number, r: number, a: number) => {
      const q = g.createRadialGradient(X(lon), Y(lat), 0, X(lon), Y(lat), r);
      q.addColorStop(0, `rgba(0,0,255,${a})`);
      q.addColorStop(0.25, `rgba(0,0,255,${a * 0.4})`);
      q.addColorStop(1, "rgba(0,0,255,0)");
      g.fillStyle = q;
      g.fillRect(X(lon) - r, Y(lat) - r, r * 2, r * 2);
    };
    for (let i = 0; i < LIGHTS.length; i += 2) lamp(LIGHTS[i], LIGHTS[i + 1], 15, 1);
    lamp(INDORE[0], INDORE[1], 13, 1);
  });
  mask.colorSpace = THREE.NoColorSpace;
  mask.wrapS = THREE.RepeatWrapping;
  const target = () => {
    const t = new THREE.WebGLRenderTarget(W, H, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    t.texture.wrapS = THREE.RepeatWrapping;
    t.texture.anisotropy = 8;
    return t;
  };
  const colour = target(),
    data = target();
  colour.texture.colorSpace = THREE.SRGBColorSpace;
  const paint = new THREE.ShaderMaterial({
    depthTest: false,
    uniforms: { mask: { value: mask }, mode: { value: 0 } },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform sampler2D mask;uniform int mode;varying vec2 u;
      float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
        return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
      float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+3.1;a*=.5;}return s;}
      void main(){
        float lon=(u.x-.5)*6.28318,lat=(u.y-.5)*3.14159,cl=cos(lat);
        vec3 p=vec3(cl*cos(lon),sin(lat),cl*sin(lon))*1.7+5.;
        vec2 wob=vec2(fbm(p*9.),fbm(p*9.+11.))-.5;vec2 fine=vec2(fbm(p*34.),fbm(p*34.+7.))-.5;
        vec2 q=u+(wob*.012+fine*.006)*vec2(1./max(cl,.25),2.)*.62;
        vec4 m=texture2D(mask,q);float land=smoothstep(.52,.66,m.r);
        float big=fbm(p*3.),mid=fbm(p*12.),tiny=fbm(p*46.);
        float ridge=1.-abs(2.*fbm(p*22.)-1.);
        float mt=clamp(texture2D(mask,u+wob*vec2(.016,.03)+fine*vec2(.008,.016)).g*1.2,0.,1.);
        float high=land*clamp(mt*(.15+ridge*1.05)+smoothstep(.52,.75,mid)*.2,0.,1.);
        float la=abs(lat)*57.2958,L=lon*57.2958,D=lat*57.2958;
        float dry=(1.-smoothstep(4.,15.,abs(la-22.)))*mix(.32,1.,max(smoothstep(-22.,-14.,L)*(1.-smoothstep(58.,76.,L+(big-.5)*24.))*step(0.,D),smoothstep(110.,120.,L)*(1.-smoothstep(138.,150.,L))*step(D,0.))); // Sahara to Thar, and Australia
        dry=max(dry,(1.-smoothstep(4.,12.,abs(D-41.)))*smoothstep(52.,62.,L)*(1.-smoothstep(104.,112.,L))*.8);
        dry=clamp(dry+(big-.5)*.9+(mid-.5)*.5,0.,1.);
        float ice=smoothstep(58.,72.,la+(mid-.5)*22.+high*14.);
        if(mode==0){
          float shelf=smoothstep(.02,.46,m.r+(mid-.5)*.12);
          vec3 sea=mix(vec3(.055,.29,.66),vec3(.10,.47,.80),shelf*.8+(big-.5)*.5);
          sea=mix(sea,vec3(.33,.80,.84),smoothstep(.55,1.,shelf));
          vec3 g=mix(vec3(.33,.64,.33),vec3(.58,.76,.36),smoothstep(.35,.62,mid));
          g=mix(g,vec3(.16,.47,.31),(1.-smoothstep(6.,20.,la))*smoothstep(.4,.55,big)*.8);
          vec3 c=mix(g,vec3(.97,.79,.45),smoothstep(.38,.62,dry));
          c=mix(c,vec3(.92,.60,.33),smoothstep(.66,.95,dry)*.6);
          c=mix(c,vec3(.72,.46,.30),smoothstep(.2,.5,high));
          c=mix(c,vec3(1.,.99,.97),smoothstep(.62,.8,high+(tiny-.5)*.3));
          c=mix(c,vec3(.97,.99,1.),ice);
          c*=.9+.22*tiny;
          c=mix(vec3(1.,.91,.68),c,smoothstep(.60,.78,m.r));
          c=mix(sea,c,land);
          c=mix(c,vec3(.93,.98,1.),smoothstep(74.,79.,la+(mid-.5)*14.));
          gl_FragColor=vec4(pow(c,vec3(2.2)),1.); // the target encodes to sRGB again
        }else{
          float glow=m.b;float sprinkle=smoothstep(.6,.74,fbm(p*70.))*smoothstep(.48,.66,big+(1.-dry)*.12)*(1.-ice);
          float lamps=land*clamp(glow*(.45+smoothstep(.42,.6,fbm(p*60.))*.9)+sprinkle*.55,0.,1.);
          gl_FragColor=vec4(land*(.30+high*.70*(.6+.4*tiny)),mix(.30,.92,land),lamps,1.);
        }
      }`,
  });
  const scene = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint));
  const bake = () => {
    for (const [i, t] of [colour, data].entries()) {
      paint.uniforms.mode.value = i;
      renderer.setRenderTarget(t);
      renderer.render(scene, cam);
    }
    renderer.setRenderTarget(null);
  };
  bake();
  renderer.domElement.addEventListener("webglcontextrestored", bake);
  return {
    colour: colour.texture,
    /** red: height, green: roughness, blue: city lights */ data: data.texture,
    dispose() {
      renderer.domElement.removeEventListener("webglcontextrestored", bake);
      colour.dispose();
      data.dispose();
      mask.dispose();
      paint.dispose();
    },
  };
}
export type Globe = ReturnType<typeof bakeGlobe>;

/** A ball with this surface: raised land, shining sea, and city lights on the side away from the sun, or everywhere with `dusk`. */
export function globeBall(maps: Globe, radius: number, relief: number, detail: number, dusk = 0) {
  const sunDir = { value: new THREE.Vector3(0, 0, 1) };
  const m = new THREE.MeshStandardMaterial({
    map: maps.colour,
    roughnessMap: maps.data,
    roughness: 1,
    displacementMap: maps.data,
    displacementScale: relief,
    bumpMap: maps.data,
    bumpScale: relief * 9,
  });
  m.onBeforeCompile = (s) => {
    s.uniforms.sunDir = sunDir;
    s.uniforms.dusk = { value: dusk };
    s.fragmentShader = s.fragmentShader
      .replace("void main() {", "uniform vec3 sunDir;uniform float dusk;\nvoid main() {")
      .replace(
        "#include <emissivemap_fragment>",
        `float shade=max(dusk,1.-smoothstep(-.12,.3,dot(normalize(vNormal),sunDir)));
         diffuseColor.rgb*=mix(vec3(1.),vec3(.16,.22,.5),dusk);
         float lamps=texture2D(roughnessMap,vRoughnessMapUv).b;
         totalEmissiveRadiance+=(vec3(1.,.72,.30)*pow(lamps,1.2)*2.4+vec3(.02,.05,.16))*shade;`,
      );
  };
  const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, detail, detail / 2), m);
  ball.rotation.y = -Math.PI / 2; // longitude 0 faces +Z
  ball.receiveShadow = true;
  return {
    ball,
    /** Tell the surface where the sun is, as the camera sees it. */
    aim(from: THREE.Vector3, cam: THREE.Camera) {
      sunDir.value.copy(from).normalize().transformDirection(cam.matrixWorldInverse);
    },
  };
}
export const onGlobe = (lon: number, lat: number, r: number) => {
  const a = (lon * Math.PI) / 180,
    b = (lat * Math.PI) / 180;
  return new THREE.Vector3(Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r, Math.cos(b) * Math.cos(a) * r);
};
/** Thin air: a rim of light inside the edge and a halo outside it. */
export function air(radius: number, color: string, strength = 1) {
  const g = new THREE.Group();
  const layer = (side: THREE.Side, s: number, frag: string) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(radius * s, 64, 40),
      new THREE.ShaderMaterial({
        side,
        transparent: true,
        depthWrite: false,
        uniforms: { c: { value: new THREE.Color(color) }, k: { value: strength } },
        vertexShader:
          "varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
        fragmentShader: `uniform vec3 c;uniform float k;varying vec3 n;varying vec3 v;void main(){${frag}\n#include <colorspace_fragment>\n}`,
      }),
    );
    g.add(m);
  };
  layer(
    THREE.BackSide,
    1.13,
    "float f=pow(clamp(-dot(n,v),0.,1.)*1.95,2.4);gl_FragColor=vec4(c,clamp(f*k*.8,0.,.85));",
  );
  layer(
    THREE.FrontSide,
    1.022,
    "float f=pow(1.-clamp(dot(n,v),0.,1.),2.6);gl_FragColor=vec4(c,clamp(f*k*.9,0.,1.));",
  );
  return g;
}
