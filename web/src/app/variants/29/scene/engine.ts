/* Puts the house together, walks the camera along the cut and lets visitors touch it. */
import * as THREE from "three";
import { PERSON } from "../../_shared/content";
import { clamp, createDprGovernor, damp, lerp, smooth, span, type createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { LAST, STOPS, stopIndex } from "../stops";
import { addBlind } from "./blind";
import { createBuilding } from "./building";
import { createCat } from "./cat";
import { createKit } from "./kit";
import { aboutRoom, akinRoom, delivoRoom, tradyonRoom } from "./lower";
import { ROOM, SPOTS, VIEWS, type View } from "./plan";
import { checkoutRoom, copyTradingRoom, ehrRoom, fieldOpsRoom, ticketingRoom } from "./projects";
import type { Room } from "./room";
import { createSky } from "./sky";
import { contactRoof, educationRoom, skillsRoom } from "./upper";

type Options = {
  signs: string;
  text: string;
  sound: ReturnType<typeof createSound>;
  reduced: boolean;
  onStep: (stop: number, step: number) => void;
  onFront: (closed: boolean) => void;
  say: (text: string) => void;
  go: (stop: number) => void;
  alive: () => boolean;
};
type Running = {
  room: Room;
  reveal: (open: number) => void;
  s: number;
  n: number;
  stop: number;
  seen: boolean;
  step: number;
  note: number;
};

/** short labels that stand still: they grow a little on narrow screens */
const fixedPlates = (house: THREE.Object3D) => {
  const list: THREE.Object3D[] = [];
  house.traverse((x) => {
    if (x.userData.label && x.userData.w < 2.3 && x.scale.x === 1) list.push(x);
  });
  return list;
};
const pause = () => new Promise<void>((r) => setTimeout(r, 0));

/** true where the processor has to draw the picture because there is no graphics card */
const drawnInSoftware = (gl: WebGLRenderingContext | WebGL2RenderingContext) => {
  const info = gl.getExtension("WEBGL_debug_renderer_info"),
    name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
  return /swiftshader|llvmpipe|software/i.test(name);
};

export async function createEngine(canvas: HTMLCanvasElement, o: Options) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(24, 1, 2, 520),
    kit = createKit(o.signs, o.text),
    sky = createSky();
  scene.add(sky.mesh);

  const env = createReflections(
    renderer,
    (pmrem) => {
      const room = new THREE.Scene();
      const flat = (c: string, k = 1) =>
        new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
      const block = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
        b.position.set(x, y, z);
        room.add(b);
      };
      block(40, 30, 40, 0, 0, 0, flat("#c9b9a6"));
      block(38, 0.4, 38, 0, -13, 0, flat("#d79a6a"));
      block(24, 0.4, 16, 0, 14, 4, flat("#ffffff", 2.4));
      block(10, 16, 0.4, -9, 2, 19, flat("#fff1d8", 3.4));
      block(0.4, 14, 14, 19, 0, 0, flat("#9ed0dc", 1.6));
      return pmrem.fromScene(room, 0.04);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  for (const m of [kit.paint, kit.gloss]) m.envMapIntensity = 0.62;
  const sun = new THREE.DirectionalLight("#fff0d6", 1.55),
    fill = new THREE.HemisphereLight("#fff7ea", "#c98f72", 0.3);
  sun.castShadow = true;
  const light = drawnInSoftware(renderer.getContext());
  sun.shadow.mapSize.setScalar(light ? 512 : matchMedia("(pointer: coarse)").matches ? 1024 : 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target, fill);

  /* ---- the house, one floor at a time so that the page stays responsive */
  const house = new THREE.Group();
  scene.add(house);
  await pause();
  const building = createBuilding(kit);
  house.add(building.group);
  const makers: [string, () => Room][] = [
    ["about", () => aboutRoom(kit)],
    ["delivo", () => delivoRoom(kit)],
    ["tradyon", () => tradyonRoom(kit)],
    ["akin", () => akinRoom(kit)],
    ["fieldops", () => fieldOpsRoom(kit)],
    ["ehr", () => ehrRoom(kit)],
    ["ecommerce", () => checkoutRoom(kit)],
    ["ticketing", () => ticketingRoom(kit)],
    ["copytrading", () => copyTradingRoom(kit)],
    ["skills", () => skillsRoom(kit)],
    ["education", () => educationRoom(kit)],
  ];
  const plays: (Running | undefined)[] = STOPS.map(() => undefined);
  const addRoom = (id: string, room: Room) => {
    const spot = SPOTS[id as keyof typeof SPOTS]!,
      stop = stopIndex(id);
    room.group.position.set(spot.x, spot.floor, -ROOM.d / 2);
    room.group.userData.stop = stop;
    house.add(room.group);
    room.pose(room.length, 1, 0);
    const reveal = addBlind(kit, room, STOPS[stop].tint, id === "contact" || id === "education");
    plays[stop] = { room, reveal, s: room.length, n: 1, stop, seen: false, step: 0, note: 99 };
  };
  for (const [id, make] of makers) {
    await pause();
    if (!o.alive()) return null;
    addRoom(id, make());
  }
  const roof = contactRoof(kit);
  addRoom("contact", roof);
  const cat = createCat(kit);
  house.add(cat.group);
  const clockFace = new Intl.DateTimeFormat("en-GB", {
    timeZone: PERSON.timeZone,
    hour: "2-digit",
    minute: "2-digit",
  });
  roof.clock(clockFace.format(new Date()));

  /* ------------------------------------------------------- framing --- */
  let W = 1,
    H = 1,
    portrait = false,
    boxes: { right: number; top: number }[] = [],
    menuLeft = innerWidth;
  const small = fixedPlates(house);
  const resize = () => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight;
    W = w;
    H = h;
    portrait = W / H < 0.9 && W <= 820;
    camera.aspect = W / H;
    renderer.setSize(W, H, false);
    // letters on plates stay readable on a narrow screen
    small.forEach((x) => x.scale.setScalar(portrait ? 1.3 : 1));
    for (const r of plays) r?.room.narrow?.(portrait);
  };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      resize();
    },
    { min: light ? 0.5 : 0.7, max: 1.75 },
  );
  let lastW = innerWidth,
    lastH = innerHeight;
  const onResize = () => {
    if (
      innerWidth === lastW &&
      Math.abs(innerHeight - lastH) < 120 &&
      matchMedia("(pointer: coarse)").matches
    )
      return;
    lastW = innerWidth;
    lastH = innerHeight;
    resize();
  };
  addEventListener("resize", onResize);

  type Shot = {
    x: number;
    y: number;
    z: number;
    az: number;
    el: number;
    d: number;
    sx: number;
    sy: number;
    size: number;
  };
  const views: View[] = STOPS.map((x) => VIEWS[x.id]),
    uprightViews: View[] = views.map((v) => ({ ...v, ...v.p }));
  const shot = (i: number, out: Shot): Shot => {
    const id = STOPS[i].id,
      v = (portrait ? uprightViews : views)[i],
      spot = SPOTS[id];
    let x0 = 0,
      x1 = W,
      y0 = 0,
      y1 = Math.min(H, innerHeight);
    const box = boxes[i];
    if (portrait) {
      y0 = 58;
      y1 = Math.max(y0 + 120, (box?.top ?? H * 0.55) - 4);
    } else {
      x0 = (box?.right ?? 420) + 8;
      x1 = menuLeft - 6;
      if (menuLeft > W - 10) y0 = 60;
    }
    // while the page is still being laid out the boxes can be nonsense; the house must stay in the picture
    if (!(x1 - x0 > 180)) [x0, x1] = [W * 0.3, W];
    if (!(y1 - y0 > 90)) [y0, y1] = [0, H];
    const scale = Math.min((x1 - x0) / v.w, (y1 - y0) / v.h);
    out.d = H / (2 * Math.tan((camera.fov * Math.PI) / 360) * scale);
    out.sx = (x0 + x1) / 2 - W / 2;
    out.sy = (y0 + y1) / 2 - H / 2;
    out.x = v.at[0] + (spot?.x ?? 0);
    out.y = v.at[1] + (spot?.floor ?? 0);
    out.z = v.at[2] + (spot ? -ROOM.d / 2 + v.out : 0);
    out.az = v.az;
    out.el = v.el;
    out.size = spot ? 13 : Math.max(v.h, v.w) * 0.62;
    return out;
  };
  const blank = (): Shot => ({ x: 0, y: 0, z: 0, az: 0, el: 0, d: 50, sx: 0, sy: 0, size: 20 });
  const A = blank(),
    B = blank(),
    C = blank(),
    SHOT_KEYS = Object.keys(C) as (keyof Shot)[];

  /* ---------------------------------------------------------- plays --- */
  let now = 0,
    front = 1, // the front starts closed and is pushed aside once
    frontGoal = 0,
    chapterRun = 9, // seconds since the chapter button
    liftY = 1.2;
  if (o.reduced) front = 0;
  building.setFront(front);
  const start = (r: Running, next: boolean) => {
    if (next) r.n++;
    r.s = o.reduced ? r.room.length : 0;
    r.note = 0;
    r.step = -1;
  };
  const play = (i: number) => {
    const r = plays[i];
    if (i === 0) {
      frontGoal = frontGoal ? 0 : 1;
      if (o.reduced) front = frontGoal;
      o.onFront(frontGoal === 1);
      o.sound.noise({ dur: 0.9, freq: 260, to: 900, gain: 0.16 });
    } else if (r) start(r, true);
    else chapterRun = 0;
  };

  /* -------------------------------------------------------- pointer --- */
  const ray = new THREE.Raycaster(),
    mouse = new THREE.Vector2(9, 9),
    look = { x: 0, y: 0, tx: 0, ty: 0 },
    drag = { on: false, id: -1, x: 0, y: 0, dx: 0, dy: 0, moved: 0, yaw: 0, pitch: 0 };
  const under = (e: PointerEvent): "cat" | "front" | "thing" | number => {
    const b = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    if (ray.intersectObject(cat.group, true).length) return "cat";
    const hit = ray.intersectObjects(house.children, true)[0];
    for (let x: THREE.Object3D | null = hit?.object ?? null; x; x = x.parent) {
      if (x === plays[now]?.room.grab?.mesh) return "thing";
      if (x === building.front) return "front";
      if (x.userData.stop !== undefined) return x.userData.stop as number;
    }
    return -1;
  };
  const wide = () => !SPOTS[STOPS[now].id];
  const tap = (e: PointerEvent) => {
    const hit = under(e);
    if (hit === "cat") {
      o.sound.tone(880, { dur: 0.25, gain: 0.2 });
      o.say(cat.found() ? "You found the house cat. It follows you from floor to floor now." : "Purr.");
    } else if (hit === "front" && now === 0) play(0);
    else if (typeof hit === "number" && hit >= 0) {
      if (wide() || hit !== now) o.go(hit);
      else play(now);
    }
  };
  /* picking something up in the room and putting it down at another place */
  const held = { on: false, plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), at: new THREE.Vector3() };
  const carry = () => {
    const r = plays[now],
      g = r?.room.grab;
    if (!r || !g) return;
    const origin = r.room.group.position;
    held.plane.constant = -(origin.y + g.lift);
    ray.setFromCamera(mouse, camera);
    if (!ray.ray.intersectPlane(held.plane, held.at)) return;
    held.at.sub(origin);
    held.at.set(clamp(held.at.x, -6.2, 6.2), g.lift, clamp(held.at.z, -2.6, 3));
  };
  const putDown = (cancelled: boolean) => {
    held.on = false;
    canvas.removeAttribute("data-snap-pause");
    const r = plays[now],
      g = r?.room.grab;
    if (!r || !g || cancelled) return;
    let best = 0;
    g.spots.forEach((q, i) => {
      if (
        Math.hypot(q.x - held.at.x, q.z - held.at.z) <
        Math.hypot(g.spots[best].x - held.at.x, g.spots[best].z - held.at.z)
      )
        best = i;
    });
    r.n = Math.floor(r.n / g.spots.length) * g.spots.length + best + 1;
    r.s = o.reduced ? r.room.length : g.s;
    r.note = (r.room.notes ?? []).filter((x) => x[0] < g.s).length;
    o.sound.tone(294, { dur: 0.18, gain: 0.2 });
  };
  const down = (e: PointerEvent) => {
    if (drag.on) return;
    if (under(e) === "thing") {
      held.on = true;
      canvas.setAttribute("data-snap-pause", "");
      carry();
    }
    Object.assign(drag, { on: true, id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, moved: 0 });
    if (e.pointerType !== "touch") canvas.setPointerCapture(e.pointerId);
  };
  let asked = 0;
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "touch") {
      look.tx = (e.clientX / innerWidth) * 2 - 1;
      look.ty = (e.clientY / innerHeight) * 2 - 1;
    }
    if (held.on && e.pointerId === drag.id) {
      const b = canvas.getBoundingClientRect();
      mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
      carry();
      canvas.style.cursor = "grabbing";
    } else if (drag.on && e.pointerId === drag.id) {
      drag.dx = e.clientX - drag.x;
      drag.dy = e.pointerType === "touch" ? 0 : e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
      if (drag.moved > 6) canvas.style.cursor = "grabbing";
    } else if (e.target === canvas && e.pointerType !== "touch" && performance.now() - asked > 90) {
      asked = performance.now();
      const hit = under(e);
      canvas.style.cursor =
        hit === "thing"
          ? "grab"
          : hit === "cat" || (typeof hit === "number" && hit >= 0) || (hit === "front" && now === 0)
            ? "pointer"
            : "default";
    }
  };
  const release = (e: PointerEvent) => {
    if (!drag.on || e.pointerId !== drag.id) return;
    drag.on = false;
    drag.dx = drag.dy = 0;
    canvas.style.cursor = "default";
    if (held.on) {
      putDown(e.type === "pointercancel" || drag.moved < 8);
      if (e.type === "pointerup" && drag.moved < 8) play(now);
      return;
    }
    if (e.type === "pointerup" && drag.moved < 8) tap(e);
  };
  canvas.addEventListener("pointerdown", down);
  addEventListener("pointermove", move);
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);

  /* ---------------------------------------------------------- frame --- */
  const P = new THREE.Vector3(),
    L = new THREE.Vector3();
  if (light) renderer.shadowMap.autoUpdate = false;
  let shadowSize = 0,
    drawn = 0,
    clockAt = 0;
  function frame(raw: number, dt: number, time: number) {
    const t = o.reduced ? 0 : time; // idle motion stands still for people who asked for that
    gov.sample(dt); // first: a new resolution empties the canvas
    const at = o.reduced ? Math.round(raw) : clamp(raw, 0, LAST),
      i = Math.min(LAST - 1, Math.floor(at)),
      f = at - i;
    now = Math.round(at);
    const e = smooth(f);
    shot(i, A);
    shot(i + 1, B);
    for (const k of SHOT_KEYS) C[k] = lerp(A[k], B[k], e);
    // step back between two rooms, so the way through the house can be seen
    const same = SPOTS[STOPS[i].id] && SPOTS[STOPS[i + 1].id];
    C.d =
      Math.exp(lerp(Math.log(A.d), Math.log(B.d), e)) * (1 + Math.sin(Math.PI * e) * (same ? 0.42 : 0.12));

    /* trays slide out for their own stop, and a little in the wide views */
    const about = (k: number) => 1 - smooth(span(Math.abs(at - k), 0.08, 0.66));
    const w0 = about(0),
      w2 = about(2),
      w6 = about(6);
    chapterRun += dt;
    for (const r of plays) {
      if (!r) continue;
      const v = VIEWS[STOPS[r.stop].id],
        near = about(r.stop);
      let out = v.out * near;
      const order = r.stop - (r.stop < 6 ? 3 : 7);
      if (STOPS[r.stop].id !== "contact" && STOPS[r.stop].id !== "education") {
        const open = 1 - span(front, 0, 0.12);
        out += w0 * (r.stop > 5 ? 1 : open) * (0.6 + ((r.stop * 5) % 3) * 0.9);
      }
      if (order >= 0 && order < 5) {
        const g = r.stop < 6 ? w2 : r.stop < 12 ? w6 : 0,
          a = o.reduced
            ? 0
            : span(chapterRun, order * 0.35, order * 0.35 + 0.6) -
              span(chapterRun, 2.6 + order * 0.12, 3.4 + order * 0.12);
        out += g * (0.8 + smooth(a) * 4.4);
      }
      r.room.group.position.z = -ROOM.d / 2 + out;
      const far = Math.abs(C.y - r.room.group.position.y);
      r.room.group.visible = far < 18 + (w0 + w2 + w6) * 80;
      const inView = Math.max(w0, r.stop < 6 ? w2 : w6) * 1.7;
      r.reveal(clamp(Math.max(inView, 1 - smooth(span(Math.abs(at - r.stop), 0.6, 0.95)))));
      if (Math.abs(at - r.stop) < 0.35 && !r.seen) {
        r.seen = true;
        start(r, false);
      }
      const alive = !o.reduced && Math.abs(at - r.stop) > 0.9 && w0 + (r.stop < 6 ? w2 : w6) > 0.6;
      if (alive) {
        // the whole house is at work while it is seen from outside
        r.s += dt;
        if (r.s > r.room.length + 1.5 + (r.stop % 4)) {
          r.s = 0;
          r.n++;
        }
        r.room.pose(Math.min(r.s, r.room.length), r.n, t);
        r.seen = false;
      }
      if (Math.abs(at - r.stop) < 0.9) {
        r.s = Math.min(r.room.length, r.s + dt);
        r.room.pose(r.s, r.n, t);
        if (held.on && r.stop === now) {
          const m = r.room.grab!.mesh;
          m.position.copy(held.at);
          m.position.y += Math.sin(t * 9) * 0.05;
          m.scale.setScalar(1.08);
        }
        let step = 0;
        r.room.marks.forEach((m, k) => {
          if (r.s >= m) step = k;
        });
        if (STOPS[r.stop].id === "about") step = (r.n - 1) % 4;
        if (STOPS[r.stop].id === "skills") step = (r.n - 1) % 5;
        if (step !== r.step) {
          r.step = step;
          o.onStep(r.stop, step);
        }
        const notes = r.room.notes ?? [];
        while (r.note < notes.length && r.s >= notes[r.note][0])
          o.sound.tone(notes[r.note++][1], { dur: 0.22, gain: 0.14 });
      }
    }
    /* front, letters, lift */
    if (at > 0.6 && frontGoal) {
      frontGoal = 0;
      o.onFront(false);
    }
    if (dt > 0) front += clamp(frontGoal - front, -dt / 1.9, dt / 1.9);
    building.setFront(front);
    if (Math.abs(at - 2) < 0.6) building.hop(0, o.reduced ? 1 : span(chapterRun, 0, 1.5));
    if (Math.abs(at - 6) < 0.6) building.hop(1, o.reduced ? 1 : span(chapterRun, 0, 1.5));
    const floorAt = (k: number) => SPOTS[STOPS[clamp(k, 0, LAST)].id]?.floor;
    let goal = lerp(floorAt(i) ?? floorAt(i + 1) ?? 1.2, floorAt(i + 1) ?? floorAt(i) ?? 1.2, e);
    if (w2 > 0.5 && chapterRun < 4.4)
      goal = [12.4, 20.1, 27.8, 12.4][Math.min(3, Math.floor(chapterRun / 1.1))];
    if (w0 > 0.5 && !o.reduced) goal = lerp(1.2, 55.5, 0.5 - 0.5 * Math.cos(t * 0.22));
    liftY = o.reduced ? goal : damp(liftY, Math.min(goal, 57), 3.2, dt);
    building.lift.position.y = liftY;
    building.cargo(now);
    cat.frame(now, t, dt, plays[now]?.room.group);
    if ((clockAt += dt) > 5) {
      clockAt = 0;
      roof.clock(clockFace.format(new Date()));
    }

    /* camera */
    look.x = damp(look.x, o.reduced ? 0 : look.tx, 3, dt);
    look.y = damp(look.y, o.reduced ? 0 : look.ty, 3, dt);
    drag.yaw = damp(drag.yaw, clamp(-drag.dx * 0.0042, -0.75, 0.75), drag.on ? 14 : 4.5, dt);
    drag.pitch = damp(drag.pitch, clamp(drag.dy * 0.003, -0.25, 0.35), drag.on ? 14 : 4.5, dt);
    const az = C.az + drag.yaw + look.x * (0.05 + w0 * 0.07) + (o.reduced ? 0 : Math.sin(t * 0.35) * 0.012),
      el = clamp(C.el + drag.pitch + look.y * 0.02, -0.3, 1.1);
    L.set(C.x, C.y, C.z);
    P.set(
      L.x + Math.sin(az) * Math.cos(el) * C.d,
      L.y + Math.sin(el) * C.d,
      L.z + Math.cos(az) * Math.cos(el) * C.d,
    );
    if (P.y < 1.4) P.y = 1.4; // never under the pavement
    camera.position.copy(P);
    camera.lookAt(L);
    camera.near = Math.max(1, C.d * 0.25);
    camera.far = C.d + 420;
    camera.setViewOffset(W, H, -C.sx, -C.sy, W, H);

    sun.position.set(L.x - 26, L.y + 46, L.z + 40);
    sun.target.position.copy(L);
    if (Math.abs(shadowSize - C.size) > 0.2) {
      shadowSize = C.size;
      Object.assign(sun.shadow.camera, {
        left: -C.size,
        right: C.size,
        top: C.size,
        bottom: -C.size,
        near: 1,
        far: 170,
      });
      sun.shadow.camera.updateProjectionMatrix();
    }
    const a = VIEWS[STOPS[i].id].sky,
      b = VIEWS[STOPS[i + 1].id].sky;
    sky.set(a, b, e, span(at, 11, 14));
    building.dusk(at);
    if (light && drawn++ % 3 === 0) renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }

  resize();
  camera.position.set(0, 30, 200);
  camera.lookAt(0, 30, 0);
  await warmUp(renderer, scene, camera);

  return {
    frame,
    play,
    frameTo(cards: { right: number; top: number }[], menu: number) {
      boxes = cards;
      menuLeft = menu;
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", release);
      removeEventListener("pointercancel", release);
      removeEventListener("resize", onResize);
      scene.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
      kit.dispose();
      sky.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
export type Engine = NonNullable<Awaited<ReturnType<typeof createEngine>>>;
