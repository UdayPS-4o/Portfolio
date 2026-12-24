import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, smooth, span, type createSound } from "../../_shared/kit";
import { warmUp } from "../../_shared/three";
import { Build, SKY, handle, mist, sky, tag, type Tag } from "./lib";
import type { P, Station } from "./station";
import { FLOORS } from "./stations";
import { LOOP } from "./closing";

const N = FLOORS.length,
  LAST = N - 1,
  APART = 27, // how far the floors lie above each other
  ISO = Math.asin(Math.tan(Math.PI / 6)), // the height of the eye from which the impossible joins close
  NOTES = [392, 440, 523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
/** The free part of the window for a floor. `labels`: how wide its name tags may be drawn (1 is 15px type). */
export type Frame = { left: number; right: number; top: number; bottom: number };
export type Engine = {
  ready: Promise<void>;
  frame: (step: number, dt: number, t: number) => void;
  /** run the system of a floor once more */
  poke: (i: number) => void;
  /** turn the first building, to show how the trick is done */
  spin: () => void;
  stroll: () => void;
  dispose: () => void;
};

/** How far the world has turned at a scroll step: rests on every floor, turns in between. */
export const turnAt = (step: number) => {
  const i = Math.floor(step);
  return i + smooth(span(step - i, 0.16, 0.84));
};

export async function createEngine(
  canvas: HTMLCanvasElement,
  o: {
    font: string;
    text: string;
    reduced: boolean;
    sound: ReturnType<typeof createSound>;
    /** the part of the window the floor may fill, and the height that is always visible */
    box: (i: number) => Frame;
    height: () => number;
    say: (s: string) => void;
    onRound: (n: number) => void;
    /** which step of a floor's system is running; -1 when it rests */
    onStep: (floor: number, step: number) => void;
  },
): Promise<Engine> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 1, 700),
    eye = new THREE.Vector3(); // from the floor to the eye
  const aim = (el: number) => {
    eye.set(Math.cos(el) * Math.SQRT1_2, Math.sin(el), Math.cos(el) * Math.SQRT1_2);
    cam.position.copy(eye).multiplyScalar(346);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
  };
  aim(ISO);
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9b4e6", 1.5));
  const sun = new THREE.DirectionalLight("#fff3dd", 2.55);
  sun.position.set(6, 34, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(matchMedia("(pointer: coarse)").matches ? 1024 : 2048);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 4, far: 80 });
  scene.add(sun, sun.target);
  const mat = mist(new THREE.MeshLambertMaterial({ vertexColors: true })),
    sea = mist(new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }));

  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: sky,
      vertexShader: "void main(){gl_Position=vec4(position.xy,1.,1.);}",
      // the sky, a few slow stars on the dark floors, and a little grain against banding
      fragmentShader: `${SKY} uniform float uTime;
        float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        void main(){
          vec3 c=skyAt(gl_FragCoord.xy);
          float night=1.-smoothstep(.3,.5,dot(uTop,vec3(.3,.59,.11)));
          vec2 g=gl_FragCoord.xy/uRes.y*15., id=floor(g), at=vec2(hash(id),hash(id+7.))*.7+.15;
          float on=step(.62,hash(id+3.)), size=.03+.045*hash(id+5.);
          float star=on*(1.-smoothstep(size*.5,size,length(fract(g)-at)))*(.55+.45*sin(uTime*(.6+hash(id))+hash(id)*40.));
          c+=star*night*smoothstep(.25,.8,gl_FragCoord.y/uRes.y)*vec3(1.,.92,.78)*.8;
          c+=(hash(gl_FragCoord.xy)-.5)/200.;
          gl_FragColor=vec4(c,1.);
        }`,
    }),
  );
  back.frustumCulled = false;
  back.renderOrder = -10;
  scene.add(back);
  const world = new THREE.Group();
  scene.add(world);

  /* the floors, one at a time so the page stays responsive */
  const st: Station[] = [],
    stems: THREE.Object3D[] = [],
    solids: THREE.Mesh[][] = [], // everything on a floor that throws a shadow
    tags: {
      s: Tag;
      at: THREE.Vector3;
      on: THREE.Object3D;
      step: number;
      only: boolean;
      k: number;
      lift: number;
    }[][] = [],
    dark = Array<boolean>(N).fill(true),
    fit: { x0: number; x1: number; y0: number; y1: number }[] = [],
    v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const F = FLOORS[i],
      s = F.build(F, { mat, sea, font: o.font, text: o.text });
    s.play(1, 0, 0);
    s.g.updateMatrixWorld(true);
    // how much of the picture the floor takes, seen from its own eye
    const f = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 },
      az = s.az ?? 0,
      ca = Math.cos(az),
      sa = Math.sin(az),
      el = s.el ?? ISO;
    s.g.traverse((m) => {
      const p = (m as THREE.Mesh).geometry?.attributes?.position;
      if (!p || (m as THREE.Mesh).material !== mat || (m as THREE.InstancedMesh).isInstancedMesh) return;
      const big = m.getWorldScale(v).x;
      if (big < 0.1) return;
      for (let k = 0; k < p.count; k += 2) {
        v.fromBufferAttribute(p as THREE.BufferAttribute, k).applyMatrix4(m.matrixWorld);
        if (F.sea && v.y < -0.98) continue; // waves and foam may run out of the picture
        const wx = v.x * ca + v.z * sa,
          wz = -v.x * sa + v.z * ca,
          x = (wx - wz) * Math.SQRT1_2,
          y = v.y * Math.cos(el) - (wx + wz) * Math.SQRT1_2 * Math.sin(el);
        f.x0 = Math.min(f.x0, x);
        f.x1 = Math.max(f.x1, x);
        f.y0 = Math.min(f.y0, y);
        f.y1 = Math.max(f.y1, y);
      }
    });
    fit.push(f);
    // under the floor: a stepped foot on a tall stem, or open water in the chapter of projects
    const under = new Build();
    if (F.sea) {
      const wide = i === 6 ? 19 : 13.5; // the word needs more water
      under.cyl(0, -1.6, 0, wide, 0.5, F.sea, wide, 72).cyl(0, -2, 0, wide - 0.9, 0.4, F.a, wide - 0.9, 72);
      const m = under.mesh(mat);
      s.g.add(m);
      stems.push(m);
    } else {
      const wide = i === 2 ? [15, 5] : i === 5 ? [0, 0] : [9.5, 9.5],
        base = i === 0 ? -2.75 : i === 2 ? -1.35 : -1.3;
      if (wide[0])
        for (let k = 0; k < 4; k++)
          under.box(
            0,
            base - 1 - k * 1.2,
            0,
            wide[0] * (1 - k * 0.24),
            1.2,
            wide[1] * (1 - k * 0.22),
            k % 2 ? F.b : F.a,
          );
      if (wide[0]) s.g.add(under.mesh(mat));
      const stem = new Build().box(0, -14, 0, 1.6, 14, 1.6, F.a).mesh(mat);
      stem.position.y = base - 4.6;
      stem.visible = !!wide[0];
      s.g.add(stem);
      stems.push(stem);
    }
    tags.push(
      s.labels.map((l) => {
        const q = tag(l.text, o.text, l.below);
        scene.add(q);
        q.visible = false;
        return {
          s: q,
          at: new THREE.Vector3(...l.at),
          on: l.on ?? s.g,
          step: l.step ?? -1,
          only: !!l.only,
          k: 0,
          lift: 0,
        };
      }),
    );
    const solid: THREE.Mesh[] = [];
    s.g.traverse((m) => {
      if (m.castShadow) solid.push(m as THREE.Mesh);
    });
    solids.push(solid);
    s.g.rotation.y = (i * Math.PI) / 2;
    world.add(s.g);
    st.push(s);
    await new Promise((r) => setTimeout(r, 0));
  }

  /* the walker: a plum cloak, a pale hood, a rose scarf and a lantern */
  const cloak = (a: string, h: string) => {
    const b = new Build();
    b.cyl(0, 0, 0, 0.36, 0.95, a, 0.13, 18)
      .ball(0, 1.04, 0, 0.23, h)
      .cyl(0, 1.12, -0.04, 0.2, 0.42, h, 0.01, 14)
      .ball(0, 1.02, 0.12, 0.15, "#ffe9d2")
      .cyl(0, 0.8, 0, 0.2, 0.12, "#e5586f", 0.18)
      .box(0.05, 0.42, -0.24, 0.12, 0.42, 0.05, "#e5586f")
      .cyl(0.4, 0, 0.12, 0.025, 1.35, "#fff6e0")
      .ball(0.4, 1.36, 0.12, 0.11, "#ffd45c");
    return b.mesh(mat);
  };
  const me = cloak("#3d2b5c", "#fff4e2");
  scene.add(me);
  const cb = new Build();
  cb.ball(0, 0, 0, 0.2, "#241a38")
    .add(new THREE.ConeGeometry(0.07, 0.24, 8).rotateX(Math.PI / 2).translate(0, 0.02, 0.26), "#f3c04f")
    .add(new THREE.ConeGeometry(0.13, 0.42, 6).rotateX(-Math.PI / 2).translate(0, 0, -0.28), "#241a38");
  const crow = cb.mesh(mat),
    wing = () => {
      const b = new Build();
      b.box(0.24, 0, 0, 0.48, 0.04, 0.24, "#33264d");
      return b.mesh(mat);
    },
    wl = wing(),
    wr = wing();
  crow.add(wl, wr);
  crow.scale.setScalar(1.5);
  crow.position.set(0, 40, 0);
  scene.add(crow);

  /* walking */
  const lens = st.map((s) => {
    let t = 0;
    const l = [0];
    for (let i = 1; i < s.path.length; i++) {
      const a = s.path[i - 1],
        b = s.path[i];
      t += b[3] ? 0.001 : Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      l.push(t);
    }
    return l;
  });
  const at = (path: P[], l: number[], u: number, out: THREE.Vector3) => {
    const d = u * l[l.length - 1];
    let i = 1;
    while (i < l.length - 1 && l[i] < d) i++;
    const a = path[i - 1],
      b = path[i],
      f = b[3] ? (d >= l[i] ? 1 : 0) : clamp((d - l[i - 1]) / (l[i] - l[i - 1] || 1));
    return out.set(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f));
  };
  const here = new THREE.Vector3(),
    next = new THREE.Vector3();
  let walk = 0.5,
    face = 0,
    goal = -1,
    near = 0,
    rounds = -1,
    crowOn = false;

  /* the systems: k runs from 0 to 1 and rests there */
  const k = Array<number>(N).fill(1),
    runs = Array<number>(N).fill(0),
    seen = Array<boolean>(N).fill(false), // ran by itself once
    used = Array<boolean>(N).fill(false); // the visitor has found its handle
  let frozen = -1,
    step1 = -1,
    still = 0,
    yaw = 0,
    yawV = 0,
    spinTo = 0,
    turning = false;
  const S = o.sound,
    note = (i: number, g = 0.16) => {
      const f = NOTES[((i % NOTES.length) + NOTES.length) % NOTES.length];
      S.tone(f, { dur: 1.1, gain: g, attack: 0.008 });
      S.tone(f * 1.5, { dur: 0.8, gain: g * 0.45, delay: 0.06 });
    };
  const poke = (i: number) => {
    used[i] = true;
    seen[i] = true;
    runs[i]++;
    k[i] = 0;
    note(i);
  };

  const ray = new THREE.Raycaster(),
    m2 = new THREE.Vector2(),
    pointer = new THREE.Vector2(9, 9); // where the mouse is, for the crow
  let pid = -1,
    part = false,
    over = false,
    sx = 0,
    sy = 0,
    lx = 0,
    ly = 0,
    moved = 0,
    slop = 5, // a press that travels less is a tap; a finger is never quite still
    lit = 0;
  const cast = (e: PointerEvent, obj: THREE.Object3D) => {
    const r = canvas.getBoundingClientRect();
    m2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(m2, cam);
    return ray.intersectObject(obj, true)[0];
  };
  const spot = new THREE.Vector3();
  /** Where the handle of the current floor is on the page. */
  const gripAt = () => {
    const g = st[near].grip;
    if (!g) return null;
    const r = canvas.getBoundingClientRect();
    spot.set(...g.at);
    g.on.localToWorld(spot).project(cam);
    return [((spot.x + 1) / 2) * r.width + r.left, ((1 - spot.y) / 2) * r.height + r.top];
  };
  const onPart = (e: PointerEvent) => {
    const s = st[near];
    if (!s.part) return false;
    const p = gripAt();
    if (p && Math.hypot(p[0] - e.clientX, p[1] - e.clientY) < 30) return true; // a near miss of the handle still counts
    const a = cast(e, s.part),
      b = a && cast(e, s.g);
    return !!a && a.distance < (b?.distance ?? 0) + 0.6;
  };
  const down = (e: PointerEvent) => {
    if (pid >= 0 || (e.pointerType === "mouse" && e.button)) return;
    pid = e.pointerId;
    part = onPart(e);
    sx = lx = e.clientX;
    sy = ly = e.clientY;
    moved = 0;
    slop = e.pointerType === "mouse" ? 5 : 9;
    try {
      canvas.setPointerCapture(pid);
    } catch {
      /* gone already */
    }
    canvas.style.cursor = "grabbing";
  };
  const drag = (e: PointerEvent) => {
    if (e.pointerType === "mouse") {
      const r = canvas.getBoundingClientRect();
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    }
    if (e.pointerId !== pid) {
      if (pid < 0 && e.pointerType === "mouse") {
        over = onPart(e);
        canvas.style.cursor = over ? "grab" : "default";
      }
      return;
    }
    const dx = e.clientX - lx,
      dy = e.clientY - ly;
    lx = e.clientX;
    ly = e.clientY;
    const was = moved;
    moved = Math.max(moved, Math.hypot(lx - sx, ly - sy));
    if (moved < slop) return;
    if (part) {
      if (was < slop && k[near] >= 1) {
        // a new pull starts a new run, and the hand decides how far it goes
        runs[near]++;
        k[near] = 0.001;
      }
      const q = Math.floor(k[near] * 24);
      k[near] = clamp(k[near] + (dx - dy * 0.35) / 420, 0.001, 0.995);
      if (Math.floor(k[near] * 24) !== q) S.noise({ dur: 0.03, freq: 1800, q: 5, gain: 0.2 });
    } else {
      turning = true;
      yaw = clamp(yaw + dx * 0.007, -2.6, 2.6);
    }
  };
  const finish = (e: PointerEvent, ok: boolean) => {
    if (e.pointerId !== pid) return;
    pid = -1;
    canvas.style.cursor = "default";
    turning = false;
    if (part && moved >= slop) {
      if (ok) {
        used[near] = seen[near] = true;
        note(near);
      } else k[near] = 1;
    }
    if (ok && moved < slop) {
      if (part) return poke(near);
      const h = cast(e, st[near].g);
      if (!h) return;
      if (st[near].tap?.(h.object)) return note(Math.floor(Math.random() * 8));
      // the walker goes to the spot on its path that looks closest
      const want = h.point.clone().project(cam),
        s = st[near];
      let best = 0,
        bd = 1e9;
      for (let j = 0; j <= 60; j++) {
        at(s.path, lens[near], j / 60, next);
        s.g.localToWorld(next).project(cam);
        const d = Math.hypot((next.x - want.x) * cam.right, (next.y - want.y) * cam.top);
        if (d < bd) {
          bd = d;
          best = j / 60;
        }
      }
      goal = best;
      lit = 1;
      ring.position.copy(h.point).addScaledVector(eye, 0.5);
      S.tone(620, { dur: 0.1, to: 820, gain: 0.14 });
    }
  };
  const up = (e: PointerEvent) => finish(e, true),
    cancel = (e: PointerEvent) => finish(e, false),
    leave = () => pointer.set(9, 9);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", drag);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("lostpointercapture", cancel);
  canvas.addEventListener("pointerleave", leave);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.55, 36).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#fffaf0", transparent: true, opacity: 0, depthTest: false }),
  );
  scene.add(ring);
  /* a small tile with arrows shows what can be pulled; it goes once the visitor has pulled it */
  const knob = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: handle(), transparent: true, depthTest: false, depthWrite: false }),
  );
  knob.renderOrder = 20;
  scene.add(knob);
  let shown = 0,
    grow = 1;

  /* size */
  let W = 1,
    HT = 1,
    dpr = 1;
  const touch = matchMedia("(pointer: coarse)").matches;
  const size = () => {
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, HT, false);
    renderer.getDrawingBufferSize(sky.uRes.value);
  };
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (touch && w === W && Math.abs(h - HT) < 120) return;
    W = w;
    HT = h;
    size();
  };
  W = canvas.clientWidth;
  HT = canvas.clientHeight;
  const gov = createDprGovernor(
    (d) => {
      dpr = d;
      size();
    },
    { max: 1.75 },
  );
  addEventListener("resize", resize);
  const cols = FLOORS.map((p) => [p.top, p.bot].map((c) => new THREE.Color(c).convertLinearToSRGB())),
    suns = FLOORS.map((p) => new THREE.Color(p.sun ?? "#fff3dd")),
    dawn = ["#f9c0a8", "#fff0d6"].map((c) => new THREE.Color(c).convertLinearToSRGB()),
    paper = new THREE.Color("#ffffff"),
    gold = new THREE.Color("#ffcf4d"),
    screenUp = new THREE.Vector3(),
    screenRight = new THREE.Vector3(),
    placed: { x: number; y: number; w: number; h: number }[] = [], // name tags already on the screen
    view = { x: 0, y: 0, s: 40 };
  let first = true,
    lastNear = -1;

  const frame = (step: number, dt: number, t: number) => {
    gov.sample(dt);
    if (o.reduced) t = 0; // nothing moves by itself then
    sky.uTime.value = t;
    const s0 = o.reduced ? Math.round(step) : step,
      turn = o.reduced ? s0 : turnAt(s0),
      i = clamp(Math.floor(turn), 0, N - 2),
      f = turn - i;
    near = clamp(Math.round(turn), 0, LAST);
    const d = s0 - near,
      s = st[near];
    if (near !== lastNear) {
      if (lastNear >= 0) note(near, 0.08);
      if (lastNear >= 0) k[lastNear] = 1;
      o.onStep(near, -1);
      step1 = -1;
      still = 0;
      lastNear = near;
      over = false;
      goal = -1;
      walk = d < 0 ? 0 : 1;
      if (first) walk = 0.5;
      if (rounds >= 0) o.onRound((rounds = -1)); // the climb ends when the visitor leaves
      if (pid >= 0) {
        // the floor under the finger has changed, so the drag is over
        pid = -1;
        turning = false;
      }
    }
    // a floor stands finished when the page arrives; after a moment it shows its system once by itself
    still = Math.abs(d) < 0.04 ? still + dt : 0;
    if (still > 2.6 && pid < 0 && !seen[near] && !o.reduced && near > 0 && near < LAST) {
      seen[near] = true;
      if (st[near].marks.length || near === 2 || near === 6) k[near] = 0;
    }
    const held = pid >= 0 && part && moved >= slop;
    if (frozen >= 0) k[near] = frozen;
    else if (k[near] < 1 && !held) k[near] = Math.min(1, k[near] + dt / s.dur);
    let on = -1;
    if (k[near] < 1)
      s.marks.forEach((m, j) => {
        if (k[near] >= m && (on < 0 || m >= s.marks[on])) on = j;
      });
    if (on !== step1) {
      step1 = on;
      o.onStep(near, on);
      if (on >= 0) note(on + 1, 0.1);
    }

    if (!turning) {
      yawV += ((spinTo - yaw) * (spinTo ? 7 : 40) - yawV * (spinTo ? 4.6 : 9)) * dt;
      yaw += yawV * dt;
      if (spinTo && Math.abs(yaw - spinTo) < 0.02) {
        yaw -= spinTo;
        spinTo = 0;
      }
      if (Math.abs(yaw) < 1e-4 && Math.abs(yawV) < 1e-3) yaw = yawV = 0;
    } else {
      yawV = 0;
      spinTo = 0;
    }
    const A = fit[i],
      B = fit[i + 1],
      open = Math.sin(Math.PI * f);
    aim(lerp(st[i].el ?? ISO, st[i + 1].el ?? ISO, f));
    world.rotation.y = (-turn * Math.PI) / 2 + lerp(st[i].az ?? 0, st[i + 1].az ?? 0, f) + yaw;
    // squeeze every floor into the free part of the window; halfway between two, use the whole window
    const ba = o.box(i),
      bb = o.box(i + 1),
      left = lerp(ba.left, bb.left, f),
      right = lerp(ba.right, bb.right, f),
      top = lerp(ba.top, bb.top, f),
      bottom = lerp(ba.bottom, bb.bottom, f),
      x0 = lerp(A.x0, B.x0, f),
      x1 = lerp(A.x1, B.x1, f),
      y0 = lerp(A.y0, B.y0, f),
      y1 = lerp(A.y1, B.y1, f),
      px = lerp((left + right) / 2, W / 2, open * 0.8),
      py = lerp((top + bottom) / 2, o.height() / 2, open * 0.8),
      scale =
        Math.min((right - left) / (x1 - x0), (bottom - top) / (y1 - y0)) *
        (1 + (HT > W ? 0.1 : -0.26) * open),
      q = first || o.reduced ? 1 : 1 - Math.exp(-10 * dt);
    view.s = lerp(view.s, scale, q);
    view.x = lerp(view.x, (x0 + x1) / 2 - (px - W / 2) / view.s, q);
    view.y = lerp(view.y, (y0 + y1) / 2 + (py - HT / 2) / view.s, q);
    first = false;
    cam.left = view.x - W / 2 / view.s;
    cam.right = view.x + W / 2 / view.s;
    cam.top = view.y + HT / 2 / view.s;
    cam.bottom = view.y - HT / 2 / view.s;
    cam.updateProjectionMatrix();
    sky.uTop.value.lerpColors(cols[i][0], cols[i + 1][0], f);
    sky.uBot.value.lerpColors(cols[i][1], cols[i + 1][1], f);
    // a straight blend of two skies turns muddy halfway, most of all between the chapters
    const glow = open * (!FLOORS[i].sea === !FLOORS[i + 1].sea ? 0.35 : 0.68);
    sky.uTop.value.lerp(dawn[0], glow);
    sky.uBot.value.lerp(dawn[1], glow);
    sun.color.lerpColors(suns[i], suns[i + 1], f);
    sky.uSun.value.set(px / W, 1 - py / HT + 0.04, 0.32 + Math.sin(turn * 2.4) * 0.05);
    for (let j = 0; j < N; j++) {
      const q2 = j - turn,
        vis = Math.abs(q2) < 0.985;
      st[j].g.visible = vis;
      if (!vis) continue;
      st[j].g.position.y = Math.sign(q2) * APART * Math.pow(Math.abs(q2), 1.3);
      // the floor above must not darken the one the visitor is looking at
      if (dark[j] !== q2 < 0.6) {
        dark[j] = !dark[j];
        for (const m of solids[j]) m.castShadow = dark[j];
      }
      if (!FLOORS[j].sea) stems[j].scale.y = 1e-3 + smooth(clamp(1 - q2)); // it only grows once the floor is below the one above
      st[j].play(j === near ? k[j] : 1, t, runs[j]);
    }
    world.updateMatrixWorld(true);

    // name tags: they keep their size, sit above everything and show the step that is running
    const small = W < 700 ? 0.86 : W > 1700 ? 1.15 : 1;
    const room = o.box(near);
    screenUp.setFromMatrixColumn(cam.matrixWorld, 1);
    screenRight.setFromMatrixColumn(cam.matrixWorld, 0);
    for (let j = 0; j < N; j++) {
      const show = j === near ? 1 - smooth(span(Math.abs(d), 0.1, 0.22)) : 0;
      placed.length = 0;
      // the running step first, so that the others make room for it
      for (let pass = 0; pass < 2; pass++)
        for (const g of tags[j]) {
          const active = j === near && g.step >= 0 && g.step === step1;
          if (active === !!pass) continue;
          let want = show * (g.only && !active ? 0 : 1) * (g.on.scale.x < 0.4 ? 0 : 1),
            lift = 0;
          if (want < 0.02 && g.k < 0.02) {
            g.k = 0;
            g.s.visible = false;
            continue;
          }
          g.s.position.copy(g.at);
          g.on.localToWorld(g.s.position);
          spot.copy(g.s.position).project(cam);
          const w = g.s.userData.w * small,
            h = g.s.userData.h * small,
            aside = ((spot.x + 1) / 2) * W,
            x = clamp(aside, w / 2 + Math.max(6, room.left - 14), Math.min(W - 6, room.right + 14) - w / 2), // never under the card
            y = ((1 - spot.y) / 2) * HT + (g.s.center.y ? h : 0);
          if (want > 0) {
            for (let turns = 0; turns < 3; turns++)
              for (const r of placed)
                if (Math.abs(x - r.x) < (w + r.w) / 2 && y - lift > r.y - r.h && y - lift - h < r.y - 7)
                  lift = Math.max(lift, y - (r.y - r.h) + 1);
            if (lift > (W < 700 ? 30 : 62))
              want = 0; // too far from its own thing: leave it out until its step comes
            else placed.push({ x, y: y - lift, w, h });
          }
          g.k = o.reduced ? want : damp(g.k, want, 11, dt);
          g.lift = o.reduced ? lift : damp(g.lift, lift, 9, dt);
          g.s.visible = g.k > 0.02;
          g.s.position
            .addScaledVector(screenUp, g.lift / view.s)
            .addScaledVector(screenRight, (x - aside) / view.s)
            .addScaledVector(eye, 60);
          g.s.material.opacity = Math.min(1, g.k * 1.3);
          g.s.material.color.copy(active ? gold : paper);
          const z = (small * (0.7 + 0.3 * g.k) * (active ? 1.1 : 1)) / view.s;
          g.s.scale.set(g.s.userData.w * z, g.s.userData.h * z, 1);
          g.s.renderOrder = active ? 17 : 15;
        }
    }

    // scroll sets where the walker is; standing still it strolls a little
    const l = lens[near],
      path = near === LAST ? LOOP : s.path,
      L = l[l.length - 1];
    let want =
      goal >= 0
        ? goal
        : clamp(span(d, -0.36, 0.36) + (o.reduced || Math.abs(d) > 0.2 ? 0 : Math.sin(t * 0.4) * 0.3));
    if (near === LAST && rounds >= 0) {
      walk += (dt * 9) / L;
      if (walk >= 1) {
        walk -= 1;
        rounds++;
        o.onRound(rounds);
        note(rounds + 2, 0.2);
        if (rounds === 4) {
          crowOn = true;
          rounds = -1;
          o.say("A crow has joined the walk");
          S.tone(300, { dur: 0.2, type: "sawtooth", gain: 0.09, to: 210 });
          S.tone(290, { dur: 0.24, type: "sawtooth", gain: 0.09, to: 190, delay: 0.3 });
        }
      }
      want = walk;
    }
    if (rounds < 0) {
      const mx = ((goal >= 0 ? 5 : 3.4) * dt) / L,
        far = Math.abs(want - walk);
      walk += clamp(want - walk, -Math.max(mx, far * 5 * dt), Math.max(mx, far * 5 * dt));
    }
    at(path, l, walk, here);
    at(path, l, clamp(walk + (want < walk - 0.002 ? -0.02 : 0.02)), next);
    const dx = next.x - here.x,
      dz = next.z - here.z,
      mv = clamp(Math.abs(want - walk) * L * 2);
    if (Math.hypot(dx, dz) > 0.01 && Math.hypot(dx, dz) < 3) {
      const a = Math.atan2(dx, dz);
      face += Math.atan2(Math.sin(a - face), Math.cos(a - face)) * (1 - Math.exp(-10 * dt));
    }
    const sc = 1.3 * (1 - smooth(span(Math.abs(d), 0.4, 0.5))) + 1e-4;
    me.position.copy(here);
    me.position.y += Math.abs(Math.sin(t * 9)) * 0.1 * mv;
    s.g.localToWorld(me.position);
    me.rotation.set(0, face + s.g.rotation.y + world.rotation.y, Math.sin(t * 9) * 0.06 * mv);
    me.scale.setScalar(sc);
    // the crow comes to the pointer on the first floor, circles a walker who has climbed the stair, or passes high above
    const calls = near === 0 && Math.abs(pointer.x) < 2 && Math.abs(d) < 0.2;
    crow.visible = crowOn || !o.reduced; // it would hang still in the air
    if (calls) spot.set(pointer.x, pointer.y, 0).unproject(cam).addScaledVector(eye, -290);
    else {
      const ca = t * (crowOn ? 1.7 : 0.35),
        cr = crowOn ? 1.1 : 9;
      spot.set(
        me.position.x + Math.cos(ca) * cr,
        crowOn ? me.position.y + 2.1 + Math.sin(t * 3) * 0.15 : 9 + Math.sin(t * 0.5),
        me.position.z + Math.sin(ca) * cr,
      );
    }
    const cx = crow.position.x,
      cz = crow.position.z;
    crow.position.lerp(spot, 1 - Math.exp(-(calls ? 3.2 : 6) * dt));
    const vx = crow.position.x - cx,
      vz = crow.position.z - cz;
    if (Math.hypot(vx, vz) > 0.002) crow.rotation.y = Math.atan2(vx, vz);
    const fl = Math.sin(t * 13) * 0.7;
    wl.rotation.z = fl;
    wr.rotation.z = Math.PI - fl;

    const grip = s.grip;
    shown = damp(shown, !grip || used[near] || k[near] < 1 || Math.abs(d) > 0.12 ? 0 : 1, 7, dt);
    grow = damp(grow, over || held ? 1.3 : 1 + Math.sin(t * 3) * 0.07, 12, dt);
    knob.visible = shown > 0.02;
    if (grip && knob.visible) {
      grip.on.localToWorld(knob.position.set(...grip.at));
      knob.position.addScaledVector(eye, 70); // nearer to the eye, same place on screen
      knob.material.opacity = shown;
      knob.scale.setScalar((38 * grow * (0.4 + 0.6 * shown)) / view.s);
    }
    lit = damp(lit, 0, 3.2, dt);
    (ring.material as THREE.MeshBasicMaterial).opacity = lit;
    ring.scale.setScalar(1 + (1 - lit) * 1.2);
    renderer.render(scene, cam);
  };
  // lets a test ask where a part is and whether it moved
  Object.assign(canvas, {
    /** holds a floor at one moment of its run; without a number everything goes on */
    pose: (at?: number) => (frozen = at ?? -1),
    world: () => ({
      near,
      k: k.slice(),
      runs: runs.slice(),
      step: step1,
      yaw,
      walk,
      goal,
      rounds,
      crowOn,
      grip: gripAt(),
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
  });
  return {
    ready: warmUp(renderer, scene, cam),
    frame,
    poke,
    spin: () => {
      spinTo = Math.PI * 2;
      note(5);
    },
    stroll: () => {
      rounds = 0;
      crowOn = false;
      walk = 0;
      o.onRound(0);
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", drag);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("lostpointercapture", cancel);
      canvas.removeEventListener("pointerleave", leave);
      removeEventListener("resize", resize);
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        const a = m.material as (THREE.Material & { map?: THREE.Texture }) | undefined;
        a?.map?.dispose();
        a?.dispose?.();
      });
      renderer.dispose();
    },
  };
}
