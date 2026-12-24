import * as THREE from "three";
import { clamp, createDprGovernor, createSound, damp, lerp, smooth, span } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { LAST, STOPS } from "../stops";
import { Arm } from "./arm";
import { C, D, createKit, type XYZ } from "./lib";
import { buildRoom } from "./room";
import type { Bay, Ctx, Move } from "./types";
import { about, chapterPlate, contact, education, intro, skills, type Plate } from "./bays/general";
import { akin, delivo, tradyon } from "./bays/experience";
import { ehr } from "./bays/ehr";
import { checkout, copyTrading, fieldOps, ticketing } from "./bays/projects";

export type Rect = { x0: number; y0: number; x1: number; y1: number };
export type Engine = Awaited<ReturnType<typeof createEngine>>;
type Tween = { t: number; dur: number; fn: (v: number) => void; done?: () => void };
type Options = {
  fonts: { label: string; text: string };
  reduced: boolean;
  sound: ReturnType<typeof createSound>;
  /** the part of the window left free for the scene at each stop */ free: Rect[];
  onFlow(stop: number, step: number): void;
  say(s: string): void;
  go(id: string): void;
  alive(): boolean;
};
const pause = () => new Promise<void>((r) => setTimeout(r, 0));
const FOV = 28;
const DANCE_AFTER = 26;

export async function createEngine(canvas: HTMLCanvasElement, o: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.72;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#eef8f2");
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 220);
  const k = createKit(o.fonts, Math.min(8, renderer.capabilities.getMaxAnisotropy()));

  const env = createReflections(
    renderer,
    (pm) => {
      const room = new THREE.Scene(),
        lit = (c: string, i: number) =>
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) });
      room.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(40, 24, 40),
          new THREE.MeshBasicMaterial({ color: "#a9b8b6", side: THREE.BackSide }),
        ),
      );
      const put = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        room.add(b);
      };
      for (const x of [-10, 0, 10]) put(4, 0.4, 22, x, 11.5, 2, lit("#ffffff", 4.5));
      put(0.4, 12, 14, -19, 2, 4, lit("#fff6e8", 2.4));
      put(40, 0.4, 40, 0, -11.5, 0, lit("#d9c9a4", 0.9));
      return pm.fromScene(room, 0.03);
    },
    () => [scene],
  );
  scene.environment = env.texture;

  const sun = new THREE.DirectionalLight("#fff4df", 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 14, bottom: -12, near: 1, far: 60 });
  scene.add(sun, sun.target, new THREE.HemisphereLight("#ffffff", "#e6d8bd", 0.55));

  scene.add(buildRoom(k));
  const arm = new Arm(k, C.orange, C.white, "UDAY");
  scene.add(arm.g);
  await pause();

  /* ------------------------------------------------------ what a bay may use --- */
  let tweens: Tween[] = [],
    held: { o: THREE.Object3D; off: THREE.Vector3 } | null = null,
    shake = 0,
    current = 0;
  const picks: THREE.Object3D[] = [];
  const addTween = (dur: number, fn: (v: number) => void, delay = 0, done?: () => void) => {
    tweens.push({ t: -delay, dur: Math.max(dur, 0.001), fn, done });
  };
  const bayTip = new THREE.Vector3(); // the fingertips in the space of the current bay
  const sfx: Ctx["sfx"] = (kind) => {
    const s = o.sound;
    if (kind === "grab") s.noise({ dur: 0.05, freq: 2200, gain: 0.12 });
    else if (kind === "place") {
      s.tone(150, { dur: 0.12, to: 70, gain: 0.3 });
      s.noise({ dur: 0.05, freq: 900, gain: 0.14 });
    } else if (kind === "ok") {
      s.tone(660, { dur: 0.12, gain: 0.13 });
      s.tone(990, { dur: 0.22, gain: 0.13, delay: 0.09 });
    } else s.noise({ dur: 0.35, freq: 500, to: 1600, gain: 0.08 });
  };
  const ctx: Ctx = {
    k,
    arm,
    reduced: o.reduced,
    sound: o.sound,
    hold(obj, off) {
      held = obj ? { o: obj, off: off ? new THREE.Vector3(...off) : obj.position.clone().sub(bayTip) } : null;
      sfx(obj ? "grab" : "place");
    },
    move(obj, to, dur = 0.5, arc = 0, done) {
      const from = obj.position.clone(),
        end = new THREE.Vector3(...to);
      addTween(
        dur,
        (v) => {
          const e = smooth(v);
          obj.position.lerpVectors(from, end, e);
          obj.position.y += Math.sin(v * Math.PI) * arc;
        },
        0,
        done,
      );
    },
    tween: addTween,
    pop(obj, delay = 0, size = 1) {
      obj.visible = true;
      obj.scale.setScalar(0.001);
      addTween(
        0.55,
        (v) => obj.scale.setScalar(Math.max(0.001, size * (1 + 2.2 * (v - 1) ** 3 + 1.2 * (v - 1) ** 2))),
        delay,
      );
    },
    pick(obj, id, drag = false) {
      obj.userData.pick = { id, drag };
      picks.push(obj);
    },
    flow: (i) => o.onFlow(current, i),
    say: o.say,
    thump(power) {
      if (!o.reduced) shake = power;
      o.sound.tone(90, { dur: 0.35, to: 38, gain: 0.5 * power });
      o.sound.noise({ dur: 0.18, freq: 260, gain: 0.3 * power });
    },
    go: o.go,
    sfx,
  };

  const makers = [
    intro,
    about,
    chapterPlate("experience"),
    akin,
    tradyon,
    delivo,
    chapterPlate("projects"),
    fieldOps,
    ehr,
    checkout,
    ticketing,
    copyTrading,
    skills,
    education,
    contact,
  ];
  const bays: Bay[] = [];
  for (let i = 0; i < makers.length; i++) {
    const bay = makers[i](ctx);
    bay.g.position.x = i * D;
    scene.add(bay.g);
    bays.push(bay);
    await pause();
    if (!o.alive()) break;
  }

  /* ------------------------------------------------------------- the robot --- */
  const tip = new THREE.Vector3(1, 5, 4),
    goal = new THREE.Vector3(),
    rot = new THREE.Vector3(),
    rotGoal = new THREE.Vector3(),
    euler = new THREE.Euler(0, 0, 0, "YXZ"),
    from = new THREE.Vector3(),
    fromRot = new THREE.Vector3();
  let base = 0,
    baseOff = bays[0].base,
    baseGoal = bays[0].base,
    baseFrom = 0, // where the carriage stood when the current move began
    grip = 0,
    gripGoal = 0;
  const follow = () => {
    if (held) held.o.position.copy(bayTip).add(held.off);
  };
  let script: Move[] | null = null,
    at = 0,
    clock = 0,
    fired = false,
    calm = 0,
    active = -1;
  let blink = 3,
    asleep = 0,
    dancing = false,
    reach: THREE.Vector3 | null = null; // an object the visitor holds out
  const pointer = new THREE.Vector2(0, 0.1),
    look = new THREE.Vector2(0, 0.1);

  const stopTweens = () => {
    const list = tweens;
    tweens = [];
    for (const w of list) {
      w.fn(1);
      w.done?.();
    }
  };
  const begin = () => {
    clock = 0;
    fired = false;
    from.copy(tip).sub(bays[current].g.position);
    fromRot.copy(rot);
    baseFrom = baseOff;
  };
  /** Jumps through moves: everything ends up where it would have. */
  const finish = (list: Move[], quiet = false) => {
    for (const m of list) {
      if (m.p) bayTip.set(...m.p);
      follow();
      if (m.f !== undefined && !quiet) ctx.flow(m.f);
      m.on?.();
      for (let n = 0; n < 6 && tweens.length; n++) stopTweens();
    }
    held = null;
  };
  /** The visitor wants something else: put down what the robot carries first. */
  const interrupt = () => {
    if (!script) return;
    const rest = script.slice(fired ? at + 1 : at);
    script = null;
    if (dancing) dancing = false;
    else finish(rest, true);
  };
  const run = (list: Move[] | void | null) => {
    if (!list || !list.length) return;
    calm = 0;
    if (o.reduced) return finish(list); // no flights: every step takes effect at once
    script = list;
    at = 0;
    begin();
  };
  const runScript = (dt: number) => {
    const m = script![at],
      d = m.d ?? 0.6;
    clock += dt;
    const v = clamp(clock / d),
      e = smooth(v);
    if (m.p) {
      goal.set(...m.p);
      goal.lerpVectors(from, goal, e);
      goal.y += Math.sin(v * Math.PI) * (m.arc ?? 0);
    } else goal.copy(from);
    const r = m.r ?? ([0, 0, 0] as XYZ);
    rotGoal.set(lerp(fromRot.x, r[0], e), lerp(fromRot.y, r[1], e), lerp(fromRot.z, r[2], e));
    if (m.b !== undefined) baseGoal = lerp(baseFrom, m.b, e); // hand and carriage arrive together
    if (v >= 1 && !fired) {
      fired = true;
      if (m.g !== undefined) gripGoal = m.g;
      if (m.f !== undefined) ctx.flow(m.f);
      m.on?.();
    }
    if (clock >= d + (m.w ?? 0.12)) {
      at++;
      if (at >= script!.length) {
        script = null;
        calm = 0;
        baseGoal = bays[current].base;
        gripGoal = 0;
      } else begin();
    }
  };
  const leave = () => {
    script = null;
    held = null;
    stopTweens();
    baseGoal = 0;
    gripGoal = 0;
    reach = null;
    if (active >= 0) bays[active].reset?.();
    active = -1;
  };

  /* ------------------------------------------------------------ the picture --- */
  let W = 1,
    H = 1;
  const gov = createDprGovernor((d) => {
    renderer.setPixelRatio(d);
    renderer.setSize(W, H, false);
  });
  const resize = () => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    // a phone's address bar sliding away is no reason to draw at a new size
    if (w === W && Math.abs(h - H) < 120 && matchMedia("(pointer: coarse)").matches) return;
    W = w;
    H = h;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
  };
  resize();
  const target = new THREE.Vector3();
  const viewOf = (i: number) => {
    const b = bays[i],
      f = o.free[i] ?? { x0: 0, y0: 0, x1: W, y1: H },
      v = f.x1 - f.x0 < 500 && b.phone ? { ...b.view, ...b.phone } : b.view,
      fw = Math.max(80, f.x1 - f.x0),
      fh = Math.max(80, f.y1 - f.y0),
      tall = Math.max((v.w * H) / fw, (v.h * H) / fh);
    return {
      x: i * D + v.at[0],
      y: v.at[1],
      z: v.at[2],
      az: v.az,
      el: v.el,
      d: tall / (2 * Math.tan((FOV * Math.PI) / 360)),
      ox: W / 2 - (f.x0 + f.x1) / 2,
      oy: H / 2 - (f.y0 + f.y1) / 2,
    };
  };

  /* -------------------------------------------------------------- pointer --- */
  const ray = new THREE.Raycaster(),
    plane = new THREE.Plane(),
    hit = new THREE.Vector3(),
    armHit = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 6));
  armHit.visible = false;
  let drag: {
      o: THREE.Object3D;
      id: string;
      home: THREE.Vector3;
      pid: number;
      moved: number;
      x: number;
      y: number;
    } | null = null,
    hover: THREE.Object3D | null = null;
  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / W) * 2 - 1, -(((e.clientY - r.top) / H) * 2 - 1));
  };
  const find = (): THREE.Object3D | "robot" | null => {
    if (active < 0) return null;
    ray.setFromCamera(pointer, camera);
    const list = picks.filter((p) => {
      for (let q: THREE.Object3D | null = p; q; q = q.parent) {
        if (!q.visible) return false;
        if (q === bays[active].g) return true;
      }
      return false;
    });
    const h = ray.intersectObjects(list, true)[0];
    armHit.position.copy(arm.hand.position).add(arm.g.position);
    armHit.position.y -= 0.6;
    armHit.updateMatrixWorld();
    const a = ray.intersectObject(armHit)[0];
    if (a && (!h || a.distance < h.distance)) return "robot";
    if (!h) return null;
    let q: THREE.Object3D | null = h.object;
    while (q && !q.userData.pick) q = q.parent;
    return q;
  };
  const wake = () => {
    asleep = 0;
    if (dancing) {
      dancing = false;
      script = null;
      o.say("The robot was not dancing.");
      rot.set(0, 0.9, 0);
      calm = 0;
    }
  };
  const down = (e: PointerEvent) => {
    aim(e);
    wake();
    const f = find();
    if (!f || drag) return;
    if (f === "robot") return highFive();
    const p = f.userData.pick as { id: string; drag: boolean };
    if (!p.drag) return;
    interrupt();
    stopTweens();
    bays[active].grab?.(p.id);
    drag = {
      o: f,
      id: p.id,
      home: f.position.clone(),
      pid: e.pointerId,
      moved: 0,
      x: e.clientX,
      y: e.clientY,
    };
    drag.home.copy(f.position);
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer is already gone */
    }
    document.documentElement.toggleAttribute("data-snap-pause", true);
  };
  const moveTo = (e: PointerEvent) => {
    aim(e);
    wake();
    if (!drag || e.pointerId !== drag.pid) return;
    drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    ray.setFromCamera(pointer, camera);
    f3.set(0, 0, 1);
    plane.setFromNormalAndCoplanarPoint(f3, target.set(0, 0, drag.home.z + 0.4));
    if (ray.ray.intersectPlane(plane, hit)) {
      hit.sub(bays[active < 0 ? current : active].g.position);
      drag.o.position.set(clamp(hit.x, -9, 9), clamp(hit.y, 0.7, 8), drag.home.z + 0.4);
      reach = reach ?? new THREE.Vector3();
      reach.copy(drag.o.position);
    }
  };
  const f3 = new THREE.Vector3();
  const endDrag = (e: PointerEvent, cancelled: boolean) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag;
    drag = null;
    reach = null;
    document.documentElement.toggleAttribute("data-snap-pause", false);
    if (active < 0) return void d.o.position.copy(d.home);
    if (cancelled || d.moved < 6) {
      d.o.position.copy(d.home);
      if (!cancelled) run(bays[active].tap?.(d.id));
      return;
    }
    const next = bays[active].drop?.(d.id, d.o.position);
    if (next) run(next);
    else ctx.move(d.o, d.home.toArray(), 0.4, 0.6);
  };
  const up = (e: PointerEvent) => endDrag(e, false);
  const cancel = (e: PointerEvent) => endDrag(e, true);
  const click = (e: MouseEvent) => {
    aim(e as PointerEvent);
    const f = find();
    if (!f || f === "robot" || f.userData.pick.drag || active < 0) return;
    interrupt();
    run(bays[active].tap?.(f.userData.pick.id));
  };
  canvas.addEventListener("pointerdown", down);
  addEventListener("pointermove", moveTo, { passive: true });
  addEventListener("pointerup", up);
  addEventListener("pointercancel", cancel);
  canvas.addEventListener("click", click);
  addEventListener("keydown", wake);
  addEventListener("resize", resize);

  function highFive() {
    if (active < 0) return;
    interrupt();
    const b = bays[active].base;
    run([
      { p: [b + 1.2, 6.6, 3.2], r: [-2.5, 0, 0], d: 0.55, g: 0 },
      {
        p: [b + 1.2, 6.4, 5.0],
        r: [-2.2, 0, 0],
        d: 0.16,
        w: 0.1,
        on: () => {
          sfx("place");
          o.sound.noise({ dur: 0.08, freq: 1500, gain: 0.4 });
          o.say("High five.");
        },
      },
      { p: [b + 1.2, 6.8, 3.4], r: [-2.4, 0, 0.3], d: 0.25 },
      { p: [b + 1.2, 6.8, 3.4], r: [-2.4, 0, -0.3], d: 0.2 },
    ]);
  }
  const dance = (): Move[] => {
    const b = bays[active].base,
      out: Move[] = [];
    for (let n = 0; n < 8; n++) {
      const s = n % 2 ? 1 : -1;
      out.push({
        p: [b + s * 2.4, n % 4 < 2 ? 6.4 : 4.6, 3.2],
        r: [-0.4, s * 0.5, s * 0.6],
        b: b + s * 0.7,
        d: 0.4,
        w: 0.02,
        g: n % 2,
        on: () => o.sound.tone(n % 2 ? 330 : 247, { dur: 0.14, gain: 0.12, type: "triangle" }),
      });
    }
    return out;
  };

  const plates = [bays[2], bays[6]].map((b, n) => ({
    stop: n ? 6 : 2,
    plate: (b as Bay & { plate: Plate }).plate,
  }));
  let last = -1;

  const frame = (step: number, dt: number, t: number) => {
    const i = Math.min(LAST - 1, Math.floor(step)),
      f = step - i,
      e = smooth(span(f, 0.06, 0.94)),
      ax = i + e, // where the robot stands, in bays
      near = Math.round(step),
      off = Math.abs(step - near);

    if (active >= 0 && (near !== active || off > 0.09)) leave();
    if (active < 0 && off < 0.035) {
      active = current = near;
      asleep = 0;
      baseGoal = bays[near].base;
      calm = bays[near].loop - 0.5;
      o.onFlow(near, -1);
      if (o.reduced) run(bays[near].play());
    }
    if (last !== near) {
      last = near;
      bays.forEach((b, n) => (b.g.visible = Math.abs(n - step) < 1.2));
    }
    for (let n = Math.max(0, i - 1); n <= Math.min(LAST, i + 2); n++)
      bays[n].g.visible = Math.abs(n - step) < 1.2;

    // tweens
    for (let n = 0; n < tweens.length; n++) {
      const w = tweens[n];
      w.t += dt;
      if (w.t < 0) continue;
      const v = clamp(w.t / w.dur);
      w.fn(v);
      if (v >= 1) {
        tweens.splice(n--, 1);
        w.done?.();
      }
    }

    // carriage
    baseOff = damp(baseOff, baseGoal, script ? 14 : 5, dt);
    const lastBase = base;
    base = ax * D + baseOff;
    arm.g.position.x = base;
    const speed = dt > 0 ? (base - lastBase) / dt : 0;

    look.x = damp(look.x, pointer.x, 6, dt);
    look.y = damp(look.y, pointer.y, 6, dt);
    let lambda = 9;
    const origin = near * D;
    if (active >= 0) {
      const b = bays[active];
      if (!o.reduced) {
        asleep += dt;
        if (!script) calm += drag ? 0 : dt;
        if (!script && !drag) {
          if (asleep > DANCE_AFTER) {
            dancing = true;
            run(dance());
          } else if (b.loop && calm > b.loop) run(b.play());
        }
      }
      if (reach) {
        goal.copy(reach);
        goal.y += 1.1;
        goal.z -= 0.2;
        rotGoal.set(0, 0, 0);
        gripGoal = 0;
        baseGoal = clamp(reach.x * 0.6, -5, 6);
        lambda = 7;
      } else if (script) {
        runScript(dt);
        lambda = 22;
      } else {
        const breathe = o.reduced ? 0 : Math.sin(t * 1.3) * 0.1;
        goal.set(b.rest[0] + look.x * 0.7, b.rest[1] + look.y * 0.5 + breathe, b.rest[2]);
        rotGoal.set(
          -0.35 - look.y * 0.4,
          clamp(look.x * 0.7, -0.7, 0.7),
          o.reduced ? 0 : Math.sin(t * 0.8) * 0.05,
        );
        lambda = 5;
      }
      goal.x += origin;
    } else {
      goal.set(base + clamp(speed * 0.05, -1.4, 1.4), 5.0, 3.7);
      rotGoal.set(-0.3, clamp(speed * 0.02, -0.8, 0.8), clamp(-speed * 0.012, -0.4, 0.4));
      gripGoal = 0;
      lambda = 6;
    }
    // the chapter plates travel in the robot's hand
    for (const { stop, plate } of plates) {
      const grab = stop - 0.34,
        carrying = ax > grab && ax < stop - 0.012;
      plate.carry(ax * D - stop * D, carrying, ax < grab ? (grab - stop) * D : 0, dt);
      if (active < 0) {
        const m = smooth(span(ax, grab - 0.12, grab)) * (1 - smooth(span(ax, stop + 0.02, stop + 0.12)));
        if (m > 0) {
          f3.set(stop * D + plate.g.position.x, plate.g.position.y + plate.top, plate.g.position.z);
          goal.lerp(f3, m);
          rotGoal.multiplyScalar(1 - m);
          gripGoal = carrying ? 1 : 0;
          lambda = lerp(lambda, 30, m);
        }
      }
    }
    if (dt > 0) {
      if (active < 0) tip.x += base - lastBase; // ride along, then ease towards the goal
      tip.x = damp(tip.x, goal.x, lambda, dt);
      tip.y = damp(tip.y, goal.y, lambda, dt);
      tip.z = damp(tip.z, goal.z, lambda, dt);
      rot.set(
        damp(rot.x, rotGoal.x, lambda, dt),
        damp(rot.y, rotGoal.y, lambda, dt),
        damp(rot.z, rotGoal.z, lambda, dt),
      );
      grip = damp(grip, gripGoal, 14, dt);
    } else {
      tip.copy(goal);
      rot.copy(rotGoal);
    }
    arm.tip.copy(tip);
    arm.tip.x -= base;
    arm.quat.setFromEuler(euler.set(rot.x, rot.y, rot.z));
    arm.grip = grip;
    arm.pose();
    blink -= dt;
    if (blink < 0) blink = 2.4 + Math.random() * 3;
    arm.look(clamp(look.x), clamp(look.y, -1), o.reduced || blink > 0.13 ? 1 : 0.08);
    bayTip.copy(arm.reached);
    bayTip.x += base - origin;
    follow();
    for (let n = Math.max(0, near - 1); n <= Math.min(LAST, near + 1); n++)
      if (bays[n].g.visible) bays[n].tick?.(o.reduced ? 0 : t, o.reduced ? 0 : dt);

    // camera
    const a = viewOf(i),
      b = viewOf(i + 1),
      mid = Math.sin(Math.PI * e),
      mix = (x: number, y: number) => lerp(x, y, e);
    target.set(mix(a.x, b.x), mix(a.y, b.y), mix(a.z, b.z));
    const az = mix(a.az, b.az) + (o.reduced || drag || coarse ? 0 : look.x * 0.035),
      el = mix(a.el, b.el) + mid * 0.03,
      d = mix(a.d, b.d) * (1 + mid * 0.06);
    camera.position.set(
      target.x + Math.sin(az) * Math.cos(el) * d,
      Math.max(0.5, target.y + Math.sin(el) * d),
      target.z + Math.cos(az) * Math.cos(el) * d,
    );
    if (shake > 0.01) {
      camera.position.y += Math.sin(t * 70) * shake * 0.14;
      shake = damp(shake, 0, 7, dt);
    }
    camera.lookAt(target);
    camera.setViewOffset(W, H, mix(a.ox, b.ox), mix(a.oy, b.oy), W, H);
    sun.target.position.set(Math.round(target.x * 4) / 4, 2, 1);
    sun.position.set(sun.target.position.x - 9, 16, 21);
    if (dt > 0) gov.sample(dt);
    // hover
    if (!drag && !coarse && active >= 0 && (hoverTick = (hoverTick + 1) % 4) === 0) {
      const h = find();
      canvas.style.cursor = h ? (h !== "robot" && h.userData.pick.drag ? "grab" : "pointer") : "";
      hover = h === "robot" ? null : h;
    }
    if (drag) canvas.style.cursor = "grabbing";
    for (const p of picks) {
      const want = p === hover ? 1 : 0,
        now = (p.userData.lift as number) ?? 0;
      if (now !== want) {
        const v = Math.abs(now - want) < 0.01 ? want : damp(now, want, 14, dt);
        const child = p.children[0] ?? null;
        if (child) child.position.y += (v - now) * 0.09;
        p.userData.lift = v;
      }
    }
    renderer.render(scene, camera);
  };
  let hoverTick = 0;
  const coarse = matchMedia("(pointer: coarse)").matches;

  // make everything visible once so that every shader is compiled before the first frame
  bays.forEach((b) => (b.g.visible = true));
  await warmUp(renderer, scene, camera);

  return {
    frame,
    resize,
    /** the button of the current stop */
    play() {
      wake();
      if (active < 0) return;
      interrupt();
      run(bays[active].play());
    },
    /** a button that names a part of the current stop */
    tap(id: string) {
      wake();
      if (active < 0) return;
      interrupt();
      run(bays[active].tap?.(id));
    },
    highFive,
    /** the card the robot writes at Contact */
    write(name: string) {
      (bays[LAST] as Bay & { write(n: string): void }).write(name);
      if (active === LAST) interrupt();
      if (active === LAST) run((bays[LAST] as Bay & { pen(n: string): Move[] }).pen(name));
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", moveTo);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", cancel);
      canvas.removeEventListener("click", click);
      removeEventListener("keydown", wake);
      removeEventListener("resize", resize);
      document.documentElement.removeAttribute("data-snap-pause");
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose();
        for (const one of [m.material ?? []].flat()) {
          (one as THREE.MeshStandardMaterial).map?.dispose();
          one.dispose();
        }
      });
      k.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
