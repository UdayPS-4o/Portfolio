import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, rng, smooth, span, type createSound } from "../../_shared/kit";
import { warmUp } from "../../_shared/three";
import { Build, SKY, handle, mist, sky } from "./lib";
import { LOOP, PAL, builders, type P, type Station } from "./stations";

const N = 12,
  H = 25,
  SX = Math.SQRT1_2,
  SY = 0.40825,
  UY = 0.8165,
  TAU = Math.PI * 2;
export type Frame = { left: number; right: number; top: number; bottom: number };
export type Engine = {
  ready: Promise<void>;
  frame: (step: number, dt: number, t: number) => void;
  poke: (i: number) => void;
  stroll: () => void;
  dispose: () => void;
};

/** How far the world has turned at a scroll step: rests on every floor, turns in between. */
export const turnAt = (step: number) => {
  const i = Math.floor(step);
  return i + smooth(span(step - i, 0.33, 0.67));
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
  },
): Promise<Engine> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    cam = new THREE.OrthographicCamera(-10, 10, 10, -10, 1, 700);
  cam.position.set(200, 200, 200);
  cam.lookAt(0, 0, 0);
  scene.add(new THREE.HemisphereLight("#ffffff", "#c9b4e6", 1.55));
  const sun = new THREE.DirectionalLight("#fff3dd", 2.45);
  sun.position.set(6, 34, 25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 4, far: 80 });
  scene.add(sun, sun.target);
  const mat = mist(new THREE.MeshLambertMaterial({ vertexColors: true })),
    far = mist(new THREE.MeshLambertMaterial({ vertexColors: true }), 0.72);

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
    stems: THREE.Mesh[] = [],
    solids: THREE.Mesh[][] = [], // everything on a floor that throws a shadow
    dark = Array<boolean>(N).fill(true),
    fars: [number, THREE.Mesh][] = [],
    fit: { x0: number; x1: number; y0: number; y1: number }[] = [],
    v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const s = builders[i](PAL[i], { mat, font: o.font, text: o.text });
    s.move(0, 0);
    s.g.updateMatrixWorld(true);
    const f = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
    s.g.traverse((m) => {
      const p = (m as THREE.Mesh).geometry?.attributes?.position;
      if (!p || (m as THREE.Mesh).material !== mat) return;
      for (let k = 0; k < p.count; k += 2) {
        v.fromBufferAttribute(p as THREE.BufferAttribute, k).applyMatrix4(m.matrixWorld);
        const x = (v.x - v.z) * SX,
          y = v.y * UY - (v.x + v.z) * SY;
        f.x0 = Math.min(f.x0, x);
        f.x1 = Math.max(f.x1, x);
        f.y0 = Math.min(f.y0, y);
        f.y1 = Math.max(f.y1, y);
      }
    });
    fit.push(f);
    const u = new Build(),
      base = i === 0 ? -3.5 : -1.3;
    if (i === 7)
      for (let k = 0; k < 4; k++)
        u.cyl(0, base - 1 - k * 1.2, 0, 4.6 - k * 1.1, 1.2, k % 2 ? PAL[i].b : PAL[i].a, 5.4 - k * 1.1, 40);
    else
      for (let k = 0; k < 4; k++) {
        const w = 10 - k * 2.4;
        u.box(
          0,
          base - 1 - k * 1.2,
          0,
          w,
          1.2,
          i === 0 ? Math.min(w, 5 - k) : w,
          k % 2 ? PAL[i].b : PAL[i].a,
        );
      }
    s.g.add(u.mesh(mat));
    const stem = new Build();
    stem.box(0, -13.4, 0, 1.6, 13.4, 1.6, PAL[i].a);
    const sm = stem.mesh(mat);
    sm.position.y = base - 4.6;
    s.g.add(sm);
    stems.push(sm);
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
  /* pale towers further off, all the way up */
  {
    const r = rng(19);
    for (let i = -1; i < N + 1; i++) {
      const b = new Build();
      for (let k = 0; k < 7; k++) {
        const a = r() * TAU,
          d = 19 + r() * 16;
        let x = Math.cos(a) * d,
          z = Math.sin(a) * d;
        const y = (r() - 0.5) * 16,
          w = 1.4 + r() * 1.8,
          h = 4 + r() * 7,
          c = PAL[clamp(i, 0, 11)];
        // on the first screen nothing may stand behind the words on the left
        if (i <= 0 && x < z) [x, z] = [z, x];
        b.box(x, y, z, w, h, w, c.a).box(x, y + h, z, w + 0.4, 0.3, w + 0.4, c.b);
        if (r() < 0.5) b.cyl(x, y + h + 0.3, z, w * 0.62, w, c.b, 0.02, 4);
        else b.dome(x, y + h + 0.3, z, w * 0.5, c.b);
        b.box(x, y - 1, z, w + 1.4, 1, w + 1.4, c.b).box(x, y - 2, z, w * 0.7, 1, w * 0.7, c.a);
      }
      const m = b.mesh(far);
      m.castShadow = m.receiveShadow = false;
      m.renderOrder = -5;
      fars.push([i, m]);
      world.add(m);
    }
    // whatever comes next is drawn over them, wherever they stand
    const wipe = new THREE.Mesh(
      new THREE.PlaneGeometry(0.01, 0.01),
      new THREE.MeshBasicMaterial({ colorWrite: false }),
    );
    wipe.renderOrder = -4;
    wipe.frustumCulled = false;
    wipe.onAfterRender = () => renderer.clearDepth();
    scene.add(wipe);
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
  const me = cloak("#3d2b5c", "#fff4e2"),
    twin = cloak("#8d3f5c", "#ffe0d6");
  scene.add(me, twin);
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
    next = new THREE.Vector3(),
    prev = new THREE.Vector3();
  let walk = 0.5,
    face = 0,
    goal = -1,
    near = 0,
    rounds = -1,
    crowOn = false,
    loopLens: number[] = [];

  /* parts that turn, slide or swing */
  const u = Array<number>(N).fill(0),
    vel = Array<number>(N).fill(0),
    rest = Array<number>(N).fill(0);
  let yaw = 0,
    yawV = 0,
    turning = false;
  const used = Array<boolean>(N).fill(false); // floors whose moving part the visitor has found
  const S = o.sound,
    notes = [392, 440, 523.25, 587.33, 659.25, 784, 880, 1046.5, 880, 784, 659.25, 1046.5];
  const chime = (i: number, g = 0.16) => {
    S.tone(notes[i], { dur: 1.2, gain: g, attack: 0.01 });
    S.tone(notes[i] * 1.5, { dur: 0.9, gain: g * 0.5, delay: 0.07 });
  };
  const bong = () =>
    [1, 2.01, 2.76, 5.4].forEach((m, k) => S.tone(330 * m, { dur: 2.6 / (k + 1), gain: 0.2 / (k + 1) }));
  const poke = (i: number) => {
    used[i] = true;
    if (i === 3) {
      vel[3] += 9;
      bong();
    } else if (st[i].turns) {
      rest[i] = Math.round(rest[i]) + 1;
      chime(i);
    } else {
      vel[i] += 11;
      S.tone(180, { dur: 0.5, to: 300, gain: 0.2, type: "triangle" });
    }
  };

  const ray = new THREE.Raycaster(),
    m2 = new THREE.Vector2();
  let pid = -1,
    part = false,
    over = false,
    sx = 0,
    sy = 0,
    lx = 0,
    ly = 0,
    moved = 0,
    slop = 5, // a press that travels less is a tap; a finger is never quite still
    from = 0,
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
    const r = canvas.getBoundingClientRect(),
      g = st[near].grip;
    spot.set(...g.at);
    g.on.localToWorld(spot).project(cam);
    return [((spot.x + 1) / 2) * r.width + r.left, ((1 - spot.y) / 2) * r.height + r.top];
  };
  const onPart = (e: PointerEvent) => {
    const a = cast(e, st[near].part),
      b = a && cast(e, st[near].g);
    if (a && a.distance < (b?.distance ?? 0) + 0.6) return true;
    const [x, y] = gripAt();
    return Math.hypot(x - e.clientX, y - e.clientY) < 30; // a near miss of the handle still counts
  };
  const down = (e: PointerEvent) => {
    if (pid >= 0 || (e.pointerType === "mouse" && e.button)) return;
    pid = e.pointerId;
    part = onPart(e);
    from = u[near];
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
    moved = Math.max(moved, Math.hypot(lx - sx, ly - sy));
    if (moved < slop) return;
    if (part) {
      const k = st[near].turns
        ? (dx - dy * 0.4) * 0.0035
        : near === 3
          ? dx * 0.012
          : clamp((dx * 0.6 - dy) * 0.03, -1, 1);
      const was = Math.floor(u[near] * 8);
      u[near] = st[near].turns ? u[near] + k : clamp(u[near] + k, -2.4, 3.2);
      vel[near] = k * 20;
      if (Math.floor(u[near] * 8) !== was) S.noise({ dur: 0.03, freq: 1800, q: 5, gain: 0.2 });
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
      // a fifth of a turn is enough: the part finishes the rest by itself, in the direction it was pushed
      const push = u[near] - from;
      rest[near] = st[near].turns ? Math.round(u[near] + Math.sign(push) * 0.3) : 0;
      // a swipe that turned out to scroll the page has not used the part
      if (ok) {
        used[near] = true;
        if (near === 3) bong();
        else chime(near);
      }
    }
    if (ok && moved < slop) {
      if (part) poke(near);
      else {
        const h = cast(e, st[near].g);
        if (h) {
          // the walker goes to the spot on its path that looks closest
          const want = h.point.clone().project(cam),
            s = st[near];
          let best = 0,
            bd = 1e9;
          for (let k = 0; k <= 60; k++) {
            at(s.path, lens[near], k / 60, next);
            s.g.localToWorld(next).project(cam);
            const d = Math.hypot((next.x - want.x) * cam.right, (next.y - want.y) * cam.top);
            if (d < bd) {
              bd = d;
              best = k / 60;
            }
          }
          goal = best;
          lit = 1;
          ring.position.copy(h.point).addScaledVector(new THREE.Vector3(1, 1, 1), 0.3);
          S.tone(620, { dur: 0.1, to: 820, gain: 0.14 });
        }
      }
    }
  };
  const up = (e: PointerEvent) => finish(e, true),
    cancel = (e: PointerEvent) => finish(e, false);
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", drag);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", cancel);
  canvas.addEventListener("lostpointercapture", cancel);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.55, 36).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: "#fffaf0", transparent: true, opacity: 0, depthTest: false }),
  );
  scene.add(ring);
  /* a small round handle that shows what can be moved; it goes once the visitor has moved it */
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
  const cols = PAL.map((p) => [p.top, p.bot].map((c) => new THREE.Color(c).convertLinearToSRGB())),
    dawn = ["#f3a9a6", "#fff0d6"].map((c) => new THREE.Color(c).convertLinearToSRGB()),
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
    near = clamp(Math.round(turn), 0, N - 1);
    const d = s0 - near,
      s = st[near];
    if (near !== lastNear) {
      if (lastNear >= 0) chime(near, 0.08);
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
    if (!turning) {
      yawV += (-yaw * 60 - yawV * 9) * dt;
      yaw += yawV * dt;
      if (Math.abs(yaw) < 1e-4 && Math.abs(yawV) < 1e-3) yaw = yawV = 0;
    } else yawV = 0;
    world.rotation.y = (-turn * Math.PI) / 2 + yaw;
    for (const [j, m] of fars) {
      m.position.y = (j - turn) * H;
      m.visible = Math.abs(j - turn) < 1.6;
    }
    // squeeze every floor into the free part of the window; halfway between two, use the whole window
    const ba = o.box(i),
      bb = o.box(i + 1),
      A = fit[i],
      B = fit[i + 1],
      left = lerp(ba.left, bb.left, f),
      right = lerp(ba.right, bb.right, f),
      top = lerp(ba.top, bb.top, f),
      bottom = lerp(ba.bottom, bb.bottom, f),
      x0 = lerp(A.x0, B.x0, f),
      x1 = lerp(A.x1, B.x1, f),
      y0 = lerp(A.y0, B.y0, f),
      y1 = lerp(A.y1, B.y1, f),
      open = Math.sin(Math.PI * f),
      px = lerp((left + right) / 2, W / 2, open * 0.85),
      py = lerp((top + bottom) / 2, o.height() / 2, open * 0.85),
      scale =
        Math.min((right - left) / (x1 - x0), (bottom - top) / (y1 - y0)) *
        (1 + (HT > W ? 0.14 : -0.24) * open),
      k = first || o.reduced ? 1 : 1 - Math.exp(-9 * dt);
    view.s = lerp(view.s, scale, k);
    view.x = lerp(view.x, (x0 + x1) / 2 - (px - W / 2) / view.s, k);
    view.y = lerp(view.y, (y0 + y1) / 2 + (py - HT / 2) / view.s, k);
    first = false;
    cam.left = view.x - W / 2 / view.s;
    cam.right = view.x + W / 2 / view.s;
    cam.top = view.y + HT / 2 / view.s;
    cam.bottom = view.y - HT / 2 / view.s;
    cam.updateProjectionMatrix();
    sky.uTop.value.lerpColors(cols[i][0], cols[i + 1][0], f);
    sky.uBot.value.lerpColors(cols[i][1], cols[i + 1][1], f);
    sky.uTop.value.lerp(dawn[0], open * 0.42); // a straight blend of two skies turns muddy halfway
    sky.uBot.value.lerp(dawn[1], open * 0.42);
    sky.uSun.value.set(
      px / W + Math.sin(turn * 1.7) * 0.05,
      1 - py / HT + 0.05 + Math.cos(turn * 2.1) * 0.04,
      0.3 + Math.sin(turn * 2.4) * 0.05,
    );
    for (let j = 0; j < N; j++) {
      const on = Math.abs(j - turn) < 1.3;
      st[j].g.visible = on;
      if (!on) continue;
      const q = j - turn;
      st[j].g.position.y = Math.sign(q) * H * Math.pow(Math.abs(q), 1.45); // floors pass each other closely, then spread out
      // the floor above must not darken the one the visitor is looking at
      if (dark[j] !== j - turn < 0.6) {
        dark[j] = !dark[j];
        for (const m of solids[j]) m.castShadow = dark[j];
      }
      stems[j].scale.y = 1e-3 + smooth(clamp(1 - (j - turn))); // the stem only grows once the floor is below the one above
      if (!(pid >= 0 && part && j === near && moved >= slop)) {
        // the bell swings for a while; with reduced motion everything settles without swinging back
        const pull = j === 3 ? 26 : st[j].turns ? 9 : 40,
          drag = o.reduced ? 2 * Math.sqrt(pull) : j === 3 ? 0.9 : st[j].turns ? 4.4 : 3.2;
        vel[j] += ((rest[j] - u[j]) * pull - vel[j] * drag) * dt;
        u[j] += vel[j] * dt;
      }
      st[j].move(u[j], t);
      st[j].tick?.(t, walk);
    }
    world.updateMatrixWorld(true);
    // scroll sets where the walker is; standing still it strolls a little
    const L = lens[near][lens[near].length - 1];
    let want =
      goal >= 0
        ? goal
        : clamp(span(d, -0.36, 0.36) + (o.reduced || Math.abs(d) > 0.2 ? 0 : Math.sin(t * 0.4) * 0.24));
    let path = s.path,
      l = lens[near];
    if (near === 11 && LOOP.length) {
      path = LOOP;
      if (!loopLens.length) loopLens = lens[11];
      l = loopLens;
      if (rounds >= 0) {
        walk += (dt * 9) / L;
        if (walk >= 1) {
          walk -= 1;
          rounds++;
          o.onRound(rounds);
          S.tone(notes[rounds % 6], { dur: 0.6, gain: 0.2 });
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
    }
    if (rounds < 0) {
      const mx = ((goal >= 0 ? 5 : 3.4) * dt) / L,
        far2 = Math.abs(want - walk);
      walk += clamp(want - walk, -Math.max(mx, far2 * 5 * dt), Math.max(mx, far2 * 5 * dt));
    }
    prev.copy(here);
    at(path, l, walk, here);
    const back2 = want < walk - 0.002;
    at(path, l, clamp(walk + (back2 ? -0.02 : 0.02)), next);
    const dx = next.x - here.x,
      dz = next.z - here.z,
      mv = clamp(Math.abs(want - walk) * L * 2);
    if (Math.hypot(dx, dz) > 0.01 && Math.hypot(dx, dz) < 3) {
      const a = Math.atan2(dx, dz);
      face += Math.atan2(Math.sin(a - face), Math.cos(a - face)) * (1 - Math.exp(-10 * dt));
    }
    const sc = 1.25 * (1 - smooth(span(Math.abs(d), 0.4, 0.5))) + 1e-4,
      bob = Math.abs(Math.sin(t * 9)) * 0.1 * mv;
    me.position.copy(here);
    me.position.y += bob;
    if (s.ride) me.position.applyMatrix4(s.part.matrix);
    s.g.localToWorld(me.position);
    if (near === 0)
      // nearer to the eye, same place on screen
      me.position.addScalar(10 * (1 - Math.min(1, Math.abs(yaw) * 4 + Math.abs(u[0] - rest[0]) * 8)));
    me.rotation.set(
      0,
      face + s.g.rotation.y + world.rotation.y + (s.ride ? s.part.rotation.y : 0),
      Math.sin(t * 9) * 0.06 * mv,
    );
    me.scale.setScalar(sc);
    if (near === 9) {
      twin.position.set(here.z, here.y + bob, here.x);
      s.g.localToWorld(twin.position);
      twin.rotation.y = Math.PI / 2 - face + s.g.rotation.y + world.rotation.y;
      twin.scale.setScalar(sc);
    } else twin.scale.setScalar(1e-4);
    // the crow circles the walker, or passes high above
    crow.visible = crowOn || !o.reduced; // it would hang still in the air
    const ca = t * (crowOn ? 1.7 : 0.35),
      cr = crowOn ? 1.1 : 9;
    crow.position.set(
      me.position.x + Math.cos(ca) * cr,
      crowOn ? me.position.y + 2.1 + Math.sin(t * 3) * 0.15 : 9 + Math.sin(t * 0.5),
      me.position.z + Math.sin(ca) * cr,
    );
    crow.rotation.y = -ca;
    const fl = Math.sin(t * 13) * 0.7;
    wl.rotation.z = fl;
    wr.rotation.z = Math.PI - fl;
    const grip = s.grip;
    shown = damp(shown, used[near] || Math.abs(d) > 0.22 || rounds >= 0 ? 0 : 1, 7, dt);
    grow = damp(grow, over || (pid >= 0 && part) ? 1.3 : 1 + Math.sin(t * 3) * 0.07, 12, dt);
    grip.on.localToWorld(knob.position.set(...grip.at));
    knob.position.addScalar(40); // nearer to the eye, same place on screen
    knob.material.opacity = shown;
    knob.scale.setScalar((36 * grow * (0.4 + 0.6 * shown)) / view.s);
    lit = damp(lit, 0, 3.2, dt);
    (ring.material as THREE.MeshBasicMaterial).opacity = lit;
    ring.scale.setScalar(1 + (1 - lit) * 1.2);
    renderer.render(scene, cam);
  };
  // lets a test ask where a part is and whether it moved
  Object.assign(canvas, {
    world: () => ({
      near,
      u: u.slice(),
      rest: rest.slice(),
      yaw,
      walk,
      goal,
      rounds,
      crowOn,
      grip: gripAt(),
    }),
  });
  return {
    ready: warmUp(renderer, scene, cam),
    frame,
    poke,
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
