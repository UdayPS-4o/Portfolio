/* One studio, one sheet. The scenes take turns on the sheet: a scene folds flat, the sheet turns over in the air,
   and the next one folds up from its other side. */
import * as THREE from "three";
import { clamp, createDprGovernor, damp, isTouch, lerp, span } from "../../_shared/kit";
import { PROJECT_FLOW, ROLE_FLOW } from "../../_shared/story";
import { warmUp } from "../../_shared/three";
import {
  C,
  FONTS,
  captionStrip,
  ease,
  forgetPaper,
  paper,
  print,
  rect,
  sheet,
  type Frame,
  type Look,
  type StopScene,
  type Tag,
} from "./paper";
import { about, intro, type Intro } from "./opening";
import { akin, delivo, experience, tradyon } from "./experience";
import { ehr } from "./ehr";
import { checkout, copytrading, fieldops, projects, ticketing } from "./projects";
import { createFloor } from "./floor";
import { contact, education, skills } from "./closing";

export type Free = { x0: number; y0: number; x1: number; y1: number };
export type Stage = Awaited<ReturnType<typeof createStage>>;

const BUILD: (() => StopScene)[] = [
  intro,
  about,
  experience,
  akin,
  tradyon,
  delivo,
  projects,
  fieldops,
  ehr,
  checkout,
  ticketing,
  copytrading,
  skills,
  education,
  contact,
];
const LAST = BUILD.length - 1;
/** Scenes that wait to be asked instead of starting when the visitor arrives. */
const WAITS = new Set([0, 12, 14]);
const FLIPS = [
  [1, 0, 0],
  [0, 0, 1],
  [0.7071, 0, 0.7071],
  [0, 0, -1],
  [-0.7071, 0, 0.7071],
].map((v) => new THREE.Vector3(...v));

type Options = {
  fonts: { head: string; body: string };
  still: boolean;
  free: (i: number) => Free;
  onStep: (stop: number, step: number) => void;
  onPress: (name: string, stop: number) => void;
  onRustle: (kind: "turn" | "fold" | "press" | "fly") => void;
};

export async function createStage(canvas: HTMLCanvasElement, o: Options) {
  FONTS.head = o.fonts.head;
  FONTS.body = o.fonts.body;
  const touch = isTouch();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(25, 1, 1, 200),
    colour = new THREE.Color();
  scene.background = colour;
  const sky = new THREE.HemisphereLight("#ffffff", "#c9b8b0", 1.85),
    key = new THREE.DirectionalLight("#fff4e2", 2.15);
  key.position.set(-5.5, 9.5, 8.5);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  key.shadow.radius = 5;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -9.5, right: 9.5, top: 9, bottom: -9, near: 1, far: 34 });
  const floor = createFloor();
  const turntable = new THREE.Group(),
    leaf = new THREE.Group();
  turntable.add(leaf);
  scene.add(sky, key, key.target, ...floor.meshes, turntable);
  const mat = sheet(
    rect(1, 1, -0.5, -0.5),
    print(1, 1, C.white, () => {}),
    paper(C.white),
    0.05,
  );
  mat.rotation.order = "YXZ";
  mat.rotation.x = -Math.PI / 2;
  mat.position.y = -0.026;
  leaf.add(mat);

  /* scenes are made one after the other, so that the page never stands still for long */
  const made: {
    s: StopScene;
    top: THREE.Material;
    back: THREE.Color;
    tags: Tag[];
    press: THREE.Object3D[];
    extent: THREE.Vector3[];
    strip: THREE.Mesh | null;
  }[] = [];
  /** Points around everything in the finished scene, to frame it by. */
  const extentOf = (s: StopScene) => {
    const out: THREE.Vector3[] = [],
      m = new THREE.Matrix4();
    const toRoot = s.root.matrixWorld.clone().invert();
    const corners = (box: THREE.Box3, w: THREE.Matrix4) => {
      for (let c = 0; c < 8; c++)
        out.push(
          new THREE.Vector3(
            c & 1 ? box.max.x : box.min.x,
            c & 2 ? box.max.y : box.min.y,
            c & 4 ? box.max.z : box.min.z,
          ).applyMatrix4(w),
        );
    };
    for (const run of [...(s.look.moments ?? []), 99]) {
      s.update({ fold: 1, run, t: 0, dt: 0.1, still: true, pick: "", picks: 0, narrow: W < 760 });
      s.root.updateMatrixWorld(true);
      s.root.traverseVisible((x) => {
        const q = x as THREE.Mesh;
        if (!q.isMesh || q.userData.tag) return;
        q.geometry.computeBoundingBox();
        const many = x as THREE.InstancedMesh,
          base = new THREE.Matrix4().multiplyMatrices(toRoot, q.matrixWorld);
        if (many.isInstancedMesh)
          for (let i = 0; i < many.count; i++) {
            many.getMatrixAt(i, m);
            out.push(new THREE.Vector3().setFromMatrixPosition(m).applyMatrix4(base));
          }
        else corners(q.geometry.boundingBox!, base);
        q.geometry.boundingBox = null; // the folded shapes move, so this box is good for this pose only
      });
    }
    const look = lookOf(s),
      share = (W < 760 ? look.phoneMat : undefined) ?? look.mat ?? 0,
      e = (share * s.mat.size) / 2,
      a = THREE.MathUtils.degToRad(s.mat.turn ?? 0);
    if (e)
      for (const [x, z] of [
        [-e, -e],
        [e, -e],
        [e, e],
        [-e, e],
      ])
        out.push(new THREE.Vector3(x * Math.cos(a) - z * Math.sin(a), 0, x * Math.sin(a) + z * Math.cos(a)));
    return out;
  };
  const pictures = (s: THREE.Object3D) =>
    s.traverse((x) => {
      const m = (x as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      for (const q of Array.isArray(m) ? m : m ? [m] : []) {
        const map = (q as THREE.MeshStandardMaterial).map;
        if (map) renderer.initTexture(map);
      }
    });
  const need = (i: number) => {
    if (made[i]) return made[i];
    const s = BUILD[i](),
      tags: Tag[] = [],
      press: THREE.Object3D[] = [];
    s.root.traverse((x) => {
      if (x.userData.tag) tags.push(x as unknown as Tag);
      if (x.userData.press) press.push(x);
    });
    for (const t of tags) t.frustumCulled = false;
    const extent = extentOf(s);
    const flow = FLOWS[i],
      strip = flow ? captionStrip(flow, s.mat.size, isLight(s.mat.color) ? C.ink : C.white) : null;
    if (strip) s.root.add(strip);
    s.root.visible = false;
    leaf.add(s.root);
    const draw = s.mat.draw ?? (() => {});
    const top = print(s.mat.size, s.mat.size, s.mat.color, draw, Math.min(1.5, 1100 / (s.mat.size * 100)));
    return (made[i] = { s, top, back: new THREE.Color(s.back), tags, press, extent, strip });
  };

  /* size and quality */
  let W = 0,
    H = 0,
    dpr = 1;
  const fit = () => renderer.setSize(W, H, false);
  const gov = createDprGovernor(
    (d) => {
      dpr = d;
      renderer.setPixelRatio(dpr);
      if (W) fit();
    },
    { max: touch ? 1.75 : 2, min: 0.75 },
  );
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || (touch && w === W && Math.abs(h - H) < 120)) return;
    if (w === W && h === H) return;
    W = w;
    H = h;
    camera.aspect = w / h;
    fit();
  };

  /* state */
  const runs = BUILD.map(() => 99),
    live = BUILD.map(() => false),
    steps = BUILD.map(() => -1),
    pick = BUILD.map(() => ""),
    picks = BUILD.map(() => 0);
  let here = 0,
    first = true,
    time = 0,
    lastFlip = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let yaw = 0,
    yawTo = 0,
    drag: { x: number; y: number; id: number; name: string; moved: boolean; k: number; low: number } | null =
      null,
    handUntil = 0;

  const act = (i: number, name = "") => {
    pick[i] = name;
    picks[i]++;
    runs[i] = 0;
    steps[i] = -1;
    if (o.still && i === 0) {
      // without motion the button shows the other end of the fold: the flat sheet, or the crane
      const { hand } = made[0].s as Intro;
      hand.k = hand.on && hand.k < 0.5 ? 1 : 0;
      hand.on = true;
      handUntil = Infinity;
    }
    o.onRustle(i === 14 ? "fly" : "press");
  };

  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  let hover = "";
  const hit = (x: number, y: number) => {
    const m = made[here];
    if (!m || !m.s.root.visible) return "";
    ndc.set((x / W) * 2 - 1, 1 - (y / H) * 2);
    ray.setFromCamera(ndc, camera);
    const found = ray.intersectObjects(m.press, true).find((f) => f.object.visible);
    for (let q: THREE.Object3D | null = found?.object ?? null; q; q = q.parent)
      if (q.userData.press) return q.userData.press as string;
    return "";
  };
  const down = (e: PointerEvent) => {
    if (drag || e.button) return;
    const name = hit(e.offsetX, e.offsetY),
      c = made[0]?.s as Intro | undefined;
    drag = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      name,
      moved: false,
      k: here === 0 ? (c?.folded ?? 1) : 0,
      low: 1,
    };
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === "mouse") {
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = (e.clientY / innerHeight) * 2 - 1;
    }
    if (!drag) {
      if (e.pointerType === "mouse") {
        hover = hit(e.offsetX, e.offsetY);
        canvas.style.cursor = hover ? "pointer" : "grab";
      }
      return;
    }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 7) return;
    if (!drag.moved) {
      drag.moved = true;
      canvas.dataset.snapPause = "";
      canvas.style.cursor = "grabbing";
    }
    if (here === 0) {
      const c = made[0].s as Intro;
      c.hand.on = true;
      c.hand.k = clamp(drag.k + dx / 330);
      drag.low = Math.min(drag.low, c.hand.k);
      handUntil = Infinity;
    } else yawTo = clamp(dx / 260, -1.15, 1.15);
  };
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    release();
    if (e.type !== "pointerup") return;
    if (d.moved && here === 14 && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 40) return act(14, "plane");
    if (d.moved && here === 0) {
      const c = made[0].s as Intro;
      // folded all the way by hand: it has somewhere to be
      if (d.low < 0.5 && c.hand.k > 0.97) {
        c.flyOff();
        o.onRustle("fly");
      }
      return;
    }
    if (!d.moved && d.name) {
      o.onPress(d.name, here);
      if (!d.name.startsWith("go-")) act(here, d.name);
    }
  };
  const release = () => {
    drag = null;
    yawTo = 0;
    delete canvas.dataset.snapPause;
    canvas.style.cursor = "grab";
    handUntil = time + 2.2;
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  const leave = () => {
    hover = "";
    pointer.x = pointer.y = 0;
  };
  canvas.addEventListener("pointerleave", leave);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);

  /* camera */
  const eye = new THREE.Vector3(),
    aim = new THREE.Vector3(),
    qa = new THREE.Quaternion(),
    qb = new THREE.Quaternion(),
    world = new THREE.Vector3();
  const narrowLooks = new Map<StopScene, Look>();
  const lookOf = (s: StopScene): Look => {
    if (W >= 760 || !s.phone) return s.look;
    let l = narrowLooks.get(s);
    if (!l) narrowLooks.set(s, (l = { ...s.look, ...s.phone }));
    return l;
  };
  const right = new THREE.Vector3(),
    upwards = new THREE.Vector3(),
    ahead = new THREE.Vector3(),
    rel = new THREE.Vector3();
  const facing = (az: number, el: number) => {
    ahead.set(-Math.sin(az) * Math.cos(el), -Math.sin(el), -Math.cos(az) * Math.cos(el));
    right.set(Math.cos(az), 0, -Math.sin(az));
    upwards.crossVectors(right, ahead);
  };
  /** Where the camera aims and how far it stands, so that the finished scene just fills the free part of the window. */
  const shots: (
    { aim: THREE.Vector3; d: number; w: number; h: number; x0: number; x1: number; y1: number } | undefined
  )[] = [];
  const shot = (i: number) => {
    const m = need(i),
      l = lookOf(m.s),
      r = o.free(i),
      have = shots[i];
    if (have && have.w === W && have.h === H && have.x0 === r.x0 && have.x1 === r.x1 && have.y1 === r.y1)
      return have;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
      room = W < 760 ? 40 : 34, // for the labels
      hw = tan * ((x1of(r) - r.x0) / H) * (W < 760 ? 0.93 : 0.97),
      hh = tan * ((r.y1 - r.y0 - room) / H) * 0.97;
    facing(THREE.MathUtils.degToRad(l.az), THREE.MathUtils.degToRad(l.el));
    const to = new THREE.Vector3(0, l.y, 0);
    let d = 20;
    for (let n = 0; n < 9; n++) {
      let a = 9,
        b = -9,
        c = 9,
        e = -9;
      for (const q of m.extent) {
        rel.subVectors(q, to);
        const z = d + rel.dot(ahead),
          x = rel.dot(right) / z,
          y = rel.dot(upwards) / z;
        a = Math.min(a, x);
        b = Math.max(b, x);
        c = Math.min(c, y);
        e = Math.max(e, y);
      }
      to.addScaledVector(right, ((a + b) / 2) * d).addScaledVector(upwards, ((c + e) / 2) * d);
      d *= Math.max((b - a) / 2 / hw, (e - c) / 2 / hh);
    }
    to.addScaledVector(upwards, (room / H) * tan * d);
    return (shots[i] = { aim: to, d, w: W, h: H, x0: r.x0, x1: r.x1, y1: r.y1 });
  };
  const x1of = (r: Free) => Math.max(r.x1, r.x0 + 120);
  const place = (a: StopScene, b: StopScene, i: number, j: number, f: number) => {
    const t = ease(f),
      A = lookOf(a),
      B = lookOf(b),
      fa = o.free(i),
      fb = o.free(j),
      sa = shot(i),
      sb = shot(j);
    const x0 = lerp(fa.x0, fb.x0, t),
      x1 = lerp(fa.x1, fb.x1, t),
      y0 = lerp(fa.y0, fb.y0, t),
      y1 = lerp(fa.y1, fb.y1, t);
    const swing = Math.sin(f * Math.PI),
      az =
        THREE.MathUtils.degToRad(lerp(A.az, B.az, t) + swing * (i % 2 ? -26 : 26)) +
        (o.still ? 0 : pointer.sx * -0.07),
      el = THREE.MathUtils.degToRad(lerp(A.el, B.el, t) + swing * 6) + (o.still ? 0 : pointer.sy * 0.045);
    const d = lerp(sa.d, sb.d, t) * (1 + swing * 0.2);
    aim.lerpVectors(sa.aim, sb.aim, t);
    aim.y += swing * 0.6;
    eye
      .set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
      .multiplyScalar(d)
      .add(aim);
    camera.position.copy(eye);
    camera.lookAt(aim);
    camera.setViewOffset(W, H, W / 2 - (x0 + x1) / 2, H / 2 - (y0 + y1) / 2, W, H);
    camera.updateMatrixWorld();
  };

  const state: Frame = { fold: 1, run: 0, t: 0, dt: 0, still: o.still, pick: "", picks: 0, narrow: false };
  /** `p` counts stops. A jump folds straight from one stop into another one further away. */
  const frame = (
    p: number,
    dt: number,
    t: number,
    jump: { a: number; b: number; f: number } | null = null,
  ) => {
    resize();
    if (!W) return;
    gov.sample(dt);
    time = t;
    pointer.sx = damp(pointer.sx, pointer.x, 4, dt);
    pointer.sy = damp(pointer.sy, pointer.y, 4, dt);
    yaw = damp(yaw, yawTo, drag ? 14 : 5, dt);
    const at = o.still ? Math.round(p) : clamp(p, 0, LAST),
      i = jump ? jump.a : Math.min(LAST - 1, Math.floor(at + 1e-4)),
      j = jump ? jump.b : i + 1,
      f = jump ? jump.f : clamp(at - i);
    here = f < 0.5 ? i : j;
    const A = need(i),
      B = need(j);
    const flip = ease(span(f, 0.3, 0.7)),
      second = flip >= 0.5,
      now = second ? B : A,
      n = second ? j : i;
    if (Math.sign(flip - 0.5) !== Math.sign(lastFlip - 0.5) && !first) o.onRustle("turn");
    lastFlip = flip;
    // the sheet
    const axis = FLIPS[i % FLIPS.length],
      size = lerp(A.s.mat.size, B.s.mat.size, flip);
    leaf.quaternion.setFromAxisAngle(axis, second ? (flip - 1) * Math.PI : flip * Math.PI);
    leaf.position.y = Math.sin(flip * Math.PI) * (size * 0.52 + 0.5);
    turntable.rotation.y = yaw;
    mat.scale.set(size, size, 1);
    mat.rotation.y = THREE.MathUtils.degToRad(lerp(A.s.mat.turn ?? 0, B.s.mat.turn ?? 0, flip));
    const m = mat.material as THREE.Material[];
    m[0] = second ? B.top : A.top;
    m[1] = second ? A.top : B.top;
    m[2] = paper(now.s.mat.color);
    // the studio
    colour.lerpColors(A.back, B.back, ease(span(f, 0.28, 0.72)));
    floor.show(i, j, ease(span(f, 0.28, 0.72)), colour);
    sky.groundColor.copy(colour).lerp(WHITE, 0.72);
    // the scene on it
    for (const [q, x] of made.entries()) if (x) x.s.root.visible = q === n;
    const away = second ? 1 - f : f;
    if (!live[n] && away < 0.1) {
      live[n] = true;
      if (!o.still) runs[n] = WAITS.has(n) ? (first && n === 0 ? 2.1 : 99) : 0;
      steps[n] = -1;
    }
    for (let q = 0; q <= LAST; q++)
      if (q !== n) {
        live[q] = false;
        pick[q] = "";
        if (!o.still) runs[q] = WAITS.has(q) ? 99 : 0;
      }
    if (live[n]) runs[n] += dt;
    first = false;
    if (n === 0 && time > handUntil) {
      const c = A.s as Intro;
      if (c.hand.on) {
        c.hand.k = damp(c.hand.k, 1, 3, dt);
        if (c.hand.k > 0.995) c.hand.on = false;
      }
    }
    const fold = o.still ? 1 : second ? span(f, 0.62, 0.96) : 1 - span(f, 0.02, 0.36);
    // without motion a start is two pictures: how it was, and how it is afterwards
    const run = !o.still ? runs[n] : runs[n] < 0.9 ? 0 : 99;
    Object.assign(state, {
      fold,
      run,
      t: o.still ? 0 : t,
      dt,
      pick: pick[n],
      picks: picks[n],
      narrow: W < 760,
    });
    now.s.update(state);
    if (now.strip) {
      const seen = 1 - span(fold, 0.1, 0.42);
      now.strip.visible = seen > 0.01;
      (now.strip.material as THREE.MeshBasicMaterial).opacity = seen;
    }
    if (now.s.steps) {
      let s = -1;
      for (const x of now.s.steps) if (run >= x) s++;
      if (s !== steps[n] && live[n]) o.onStep(n, (steps[n] = s));
    }
    place(A.s, B.s, i, j, f);
    // labels face the camera and keep their size
    turntable.updateMatrixWorld();
    now.s.root.getWorldQuaternion(qa).invert();
    qb.copy(camera.quaternion).premultiply(qa);
    const px = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / H,
      zoom = W < 760 ? 0.8 : clamp(W / 1280, 0.9, 1.25);
    for (const q of now.tags) {
      const k = q.userData.k;
      q.visible = k > 0.02;
      if (!q.visible) continue;
      q.getWorldPosition(world);
      const depth = -world.applyMatrix4(camera.matrixWorldInverse).z,
        u = depth * px * zoom * k;
      q.quaternion.copy(qb);
      q.scale.set((q.userData as unknown as { wide: number }).wide * u, q.userData.tall * u, 1);
    }
    // what the pointer is on lifts off the sheet a little, for this picture only
    for (const q of now.press) {
      const u = (q.userData.lift = damp(
        q.userData.lift ?? 0,
        hover && !drag && q.userData.press === hover ? 1 : 0,
        11,
        dt,
      ));
      if (u > 0.004) q.position.y += u * 0.16;
    }
    renderer.render(scene, camera);
    for (const q of now.press) if (q.userData.lift > 0.004) q.position.y -= q.userData.lift * 0.16;
  };

  /* start with the scene in front of the visitor, then make the others in the pauses */
  let gone = false,
    warming: Promise<void> = Promise.resolve();
  const pause = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  resize();
  const later = async (from: number) => {
    const order = BUILD.map((_, i) => i).sort((a, b) => Math.abs(a - from) - Math.abs(b - from));
    for (const i of order) {
      if (gone) return;
      if (made[i]) continue;
      await pause(90);
      if (gone) return;
      const m = need(i);
      await pause(30);
      if (gone) return;
      pictures(m.s.root);
      renderer.initTexture(floor.picture(i));
      renderer.initTexture((m.top as THREE.MeshStandardMaterial).map!);
      await (warming = warmUp(renderer, scene, camera, 4000));
    }
  };
  return {
    act,
    frame,
    async prepare(i: number) {
      const a = Math.min(LAST - 1, i);
      need(a);
      await pause(16);
      need(a + 1);
      await pause(16);
      await (warming = warmUp(renderer, scene, camera, 5000));
      void later(i);
    },
    dispose() {
      gone = true;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      // shaders may still be compiling, and three.js asks their materials until they are done
      void warming.then(() => {
        scene.traverse((x) => {
          const q = x as THREE.Mesh;
          q.geometry?.dispose();
          for (const mt of Array.isArray(q.material) ? q.material : q.material ? [q.material] : []) {
            (mt as THREE.MeshStandardMaterial).map?.dispose();
            mt.dispose();
          }
        });
        for (const x of made)
          if (x) {
            (x.top as THREE.MeshStandardMaterial).map?.dispose();
            x.top.dispose();
          }
        floor.dispose();
        forgetPaper();
        renderer.dispose();
      });
    },
  };
}
const isLight = (hex: string) => {
  const c = new THREE.Color(hex);
  return c.r * 0.3 + c.g * 0.6 + c.b * 0.1 > 0.4;
};
const FLOWS: Record<number, { name: string }[]> = {
  3: ROLE_FLOW.akin,
  4: ROLE_FLOW.tradyon,
  5: ROLE_FLOW.delivo,
  7: PROJECT_FLOW.fieldops,
  8: PROJECT_FLOW.ehr,
  9: PROJECT_FLOW.ecommerce,
  10: PROJECT_FLOW.ticketing,
  11: PROJECT_FLOW.copytrading,
};
const WHITE = new THREE.Color("#ffffff");
