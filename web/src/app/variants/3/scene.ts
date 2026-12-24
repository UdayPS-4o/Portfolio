/* The studio: one floor, one light, one camera that flies from stop to stop. Each stop is a Stage from ./sets. */
import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, smooth, span, type createSound } from "../_shared/kit";
import { createReflections, warmUp } from "../_shared/three";
import { createWorkshop, hump, type Label, type Stage } from "./build";
import { akinStage } from "./sets/akin";
import { experienceStage, projectsStage } from "./sets/chapters";
import { checkoutStage } from "./sets/checkout";
import { copytradingStage } from "./sets/copytrading";
import { delivoStage } from "./sets/delivo";
import { educationStage } from "./sets/education";
import { ehrStage } from "./sets/ehr";
import { fieldopsStage } from "./sets/fieldops";
import { aboutStage, buildPhone, contactStage, introStage, PHONE_POSE, type Pose } from "./sets/phone";
import { skillsStage, type SkillsStage } from "./sets/skills";
import { ticketingStage } from "./sets/ticketing";
import { tradyonStage } from "./sets/tradyon";
import { LAST, STOPS } from "./stops";

/** Free part of the screen, as fractions: centre and size. */
export type Region = { cx: number; cy: number; w: number; h: number };
export type SceneOptions = {
  canvas: HTMLCanvasElement;
  labels: HTMLElement;
  sans: string;
  reduced: boolean;
  sound: ReturnType<typeof createSound>;
  isPhone: () => boolean;
  regions: () => Region[];
  onStep: (stop: string, step: number) => void;
  onSkill: (name: string) => void;
  onOpen: (open: boolean) => void;
  onPhoto: (url: string) => void;
  goTo: (id: string) => void;
};

const FOV = 24;
/** seconds a finished scene stands still before its story runs again, and before it runs for the first time */
const REPLAY = 9,
  FIRST_LOOK = 4;
const TAN = Math.tan((FOV * Math.PI) / 360);
const pause = () => new Promise<void>((r) => setTimeout(r, 0));

/** Soft boxes around the objects: this is what metal and glass mirror. */
function softboxes(p: THREE.PMREMGenerator) {
  const s = new THREE.Scene();
  s.background = new THREE.Color("#b9bdc6");
  const add = (w: number, h: number, power: number, x: number, y: number, z: number, color = "#ffffff") => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  add(16, 10, 2.4, 0, 14, 2);
  add(4, 14, 3.6, -13, 4, 6);
  add(3, 14, 2.6, 13, 4, 5);
  add(1.6, 12, 4, 6, 5, 13);
  add(12, 3, 2, -4, 6, -13);
  add(7, 14, 0.12, -12, 0, -5, "#33405f");
  add(6, 14, 0.12, 12, -2, -6, "#33405f");
  add(4, 12, 0.12, -2, 0, 15, "#33405f");
  add(28, 28, 0.7, 0, -12, 0, "#ffffff");
  const t = p.fromScene(s, 0.03);
  s.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  return t;
}

/* where the next stop lies, seen from the one before it */
const WAY: [number, number][] = [
  [0, 0],
  [20, -9],
  [5, 24],
  [22, 5],
  [22, -14],
  [27, 4],
  [0, 26],
  [24, 0],
  [6, 24],
  [26, -5],
  [3, -26],
  [25, 7],
  [0, 23],
  [22, 8],
];
const PHONE_AT: Record<string, Pose | undefined> = PHONE_POSE;

function softwareRenderer() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    const x = gl?.getExtension("WEBGL_debug_renderer_info");
    const name = gl && x ? String(gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) : "";
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return /swiftshader|llvmpipe|software/i.test(name);
  } catch {
    return false;
  }
}

export async function createScene(o: SceneOptions) {
  const { canvas, reduced, sound } = o;
  const weak = softwareRenderer();
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: !weak,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const env = createReflections(renderer, softboxes, () => [scene]);
  scene.environment = env.texture;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 260);

  const key = new THREE.DirectionalLight("#fff6e8", 2.1);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(weak ? 1024 : 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.035;
  key.shadow.radius = 4;
  scene.add(key, key.target, new THREE.HemisphereLight("#ffffff", "#d9d6ec", 0.42));
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.ShadowMaterial({ opacity: 0.24, color: "#1a1440" }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.renderOrder = -1;
  scene.add(floor);

  /* ------------------------------------------------------------ stages --- */
  const w = createWorkshop(o.sans);
  const phone = buildPhone(w);
  scene.add(phone.root);
  const stages: (Stage | null)[] = STOPS.map(() => null);
  let skills: SkillsStage | null = null;
  const build: Record<string, () => Stage> = {
    intro: () => introStage(w),
    about: () => aboutStage(w, phone),
    experience: () => experienceStage(w),
    akin: () => akinStage(w),
    tradyon: () => tradyonStage(w),
    delivo: () => delivoStage(w),
    projects: () => projectsStage(w),
    fieldops: () => fieldopsStage(w),
    ehr: () => ehrStage(w),
    ecommerce: () => checkoutStage(w),
    ticketing: () => ticketingStage(w),
    copytrading: () => copytradingStage(w),
    skills: () => (skills = skillsStage(w, o.onSkill, o.isPhone)),
    education: () => educationStage(w),
    contact: () => contactStage(w),
  };
  const add = (i: number) => {
    const s = build[STOPS[i].id]();
    s.group.visible = false;
    s.pose(0, 0, 0.016, 1);
    scene.add(s.group);
    stages[i] = s;
  };

  /* ------------------------------------------------------------- state --- */
  let VW = 1,
    VH = 1,
    regions: Region[] = o.regions(),
    disposed = false,
    tick = 0,
    pair = -1; // the two stops of the last picture
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
      renderer.setSize(VW, VH, false);
    },
    { min: weak ? 0.6 : 0.8, max: weak ? 0.9 : 1.75 },
  );
  // the canvas is as tall as the window with the browser bars hidden, so bars that slide away never resize it
  const resize = () => {
    const cw = canvas.clientWidth || innerWidth,
      ch = canvas.clientHeight || innerHeight;
    regions = o.regions();
    if (cw === VW && ch === VH) return;
    VW = cw;
    VH = ch;
    camera.aspect = VW / VH;
    renderer.setSize(VW, VH, false);
  };
  resize();

  /** the running step of every stop's story */
  const clock = STOPS.map(() => ({ s: 0, rest: 0, on: false, sent: -1 }));
  let here = 0; // the stop we are at
  let openTo = 0, // the phone on the first screen: 1 apart
    open = 0,
    openV = 0,
    openAuto = true;
  const turn = { x: 0, y: 0, vx: 0, vy: 0 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, inside: false, moved: false };
  let grab: null | {
    x: number;
    y: number;
    lx: number;
    ly: number;
    way: number;
    hit: THREE.Object3D | null;
    t: number;
  } = null;
  let photo = false;

  const restart = (i: number) => {
    const c = clock[i];
    c.s = reduced ? (stages[i]?.beats.length ?? 0) : 0;
    c.rest = 0;
    stages[i]?.restart?.();
  };

  /* ------------------------------------------------------------- input --- */
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  /** the pickable part under a point, or null */
  const find = (x: number, y: number): THREE.Object3D | null => {
    ndc.set((x / VW) * 2 - 1, -(y / VH) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const id = STOPS[here].id;
    if (PHONE_AT[id]) {
      const h = ray.intersectObjects(phone.all, false).find((q) => q.object.parent?.visible);
      return h?.object ?? null;
    }
    const st = stages[here];
    if (!st?.picks?.length) return null;
    const h = ray.intersectObjects(st.picks, true)[0];
    if (!h) return null;
    let q: THREE.Object3D | null = h.object;
    while (q && !st.picks.includes(q)) q = q.parent;
    return q;
  };
  const click = (freq: number) => sound.tone(freq, { dur: 0.12, type: "triangle", gain: 0.16 });
  const act = (hit: THREE.Object3D | null = null) => {
    const id = STOPS[here].id,
      st = stages[here];
    if (!st) return;
    if (id === "intro") {
      if (hit && phone.lens.includes(hit as THREE.Mesh)) {
        photo = true;
        sound.noise({ dur: 0.06, freq: 3000, gain: 0.35 });
        return;
      }
      openAuto = false;
      openTo = openTo ? 0 : 1;
      o.onOpen(!!openTo);
      sound.noise({ dur: 0.1, freq: openTo ? 900 : 2200, to: openTo ? 2600 : 700, gain: 0.2 });
      return;
    }
    if (id === "about" && hit) {
      // a press on a layer tells about it
      const l = Object.values(phone.layer).findIndex((g) => g === hit.parent || g === hit.parent?.parent);
      const step = st.labels?.findIndex((q) => q.on === Object.values(phone.layer)[l]) ?? -1;
      if (step >= 0) clock[here].s = step;
      else if (l >= 0) phone.lift[l].v = 6;
      click(420 + l * 60);
      return;
    }
    if (id === "contact" && hit) {
      const uv = ray.intersectObject(hit, false)[0]?.uv;
      if (uv && uv.y < 0.28 && uv.y > 0.06)
        document
          .querySelector<HTMLElement>(
            `[data-ring="${uv.x < 0.36 ? "mail" : uv.x < 0.66 ? "call" : "resume"}"]`,
          )
          ?.click();
      return;
    }
    const goto = hit?.userData.goto as string | undefined;
    if (goto) {
      click(660);
      return o.goTo(goto);
    }
    const again = hit ? st.press?.(hit) : true;
    click(hit ? 560 : 480);
    if (again === false) return;
    if (reduced) {
      // without motion, every press shows the next step
      const c = clock[here];
      c.s = c.s >= st.beats.length ? 1 : c.s + 1;
    } else restart(here);
  };
  const down = (e: PointerEvent) => {
    if (e.button || !e.isPrimary) return;
    grab = {
      x: e.clientX,
      y: e.clientY,
      lx: e.clientX,
      ly: e.clientY,
      way: 0,
      hit: find(e.clientX, e.clientY),
      t: e.timeStamp,
    };
    turn.vx = turn.vy = 0;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* a synthetic pointer cannot be captured */
    }
    canvas.style.cursor = "grabbing";
  };
  const move = (e: PointerEvent) => {
    if (!e.isPrimary) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.inside = pointer.moved = true;
    if (!grab) return;
    const dx = e.clientX - grab.lx,
      dy = e.clientY - grab.ly;
    grab.lx = e.clientX;
    grab.ly = e.clientY;
    grab.t = e.timeStamp;
    grab.way += Math.abs(dx) + Math.abs(dy);
    if (grab.way < 7) return;
    const free = !!PHONE_AT[STOPS[here].id];
    turn.vy = dx * (free ? 0.42 : 0.2);
    turn.vx = e.pointerType === "touch" ? 0 : dy * (free ? 0.25 : 0.12);
    turn.y += dx * (free ? 0.0078 : 0.0042);
    turn.x += e.pointerType === "touch" ? 0 : dy * (free ? 0.004 : 0.0024);
  };
  const up = (e: PointerEvent) => {
    if (!e.isPrimary || !grab) return;
    const g = grab;
    grab = null;
    canvas.style.cursor = "";
    if (e.type === "pointercancel") {
      turn.vx = turn.vy = 0; // the finger scrolls the page instead
      return;
    }
    if (e.timeStamp - g.t > 90) turn.vx = turn.vy = 0;
    if (g.way < 7) {
      find(g.x, g.y); // sets the ray again for the parts that look at it
      if (g.hit) act(g.hit);
    }
  };
  const leave = () => {
    pointer.inside = false;
    stages[here]?.hover?.(null);
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", leave);
  addEventListener("resize", resize);

  /* ------------------------------------------------------------ labels --- */
  const tags = new Map<Label, HTMLElement>();
  const tagFor = (l: Label) => {
    let el = tags.get(l);
    if (!el) {
      el = document.createElement("div");
      el.textContent = l.text;
      o.labels.append(el);
      tags.set(l, el);
    }
    return el;
  };
  const placed: { x: number; y: number; w: number }[] = [];
  let shownStage = -1;

  /* ------------------------------------------------------------- frame --- */
  const look = new THREE.Vector3(),
    lookB = new THREE.Vector3(),
    v = new THREE.Vector3(),
    eul = new THREE.Euler(0, 0, 0, "YXZ"),
    pose: Pose = { ...PHONE_POSE.intro };
  const LIGHT = new THREE.Vector3(-7, 15, 9);
  const viewOf = (i: number) => {
    const s = stages[i]!,
      g = regions[i],
      small = o.isPhone(),
      fit = (small && s.fitPhone) || s.fit;
    return {
      yaw: (small && s.yawPhone) || s.yaw,
      pitch: (small && s.pitchPhone) || s.pitch,
      dist: Math.max(fit[1] / (2 * TAN * g.h), fit[0] / (2 * TAN * camera.aspect * g.w)),
    };
  };
  const poseOf = (id: string): Pose | undefined =>
    id === "intro" ? { ...PHONE_POSE.intro, open } : PHONE_AT[id];

  /** `k` of the way from stop `i` to stop `j`; they are neighbours unless the menu flies straight across */
  function frame(dt: number, t: number, i: number, j: number, k: number) {
    if (disposed) return;
    gov.sample(dt);
    const A = stages[i],
      B = stages[j];
    if (!A || !B) return;
    const e = reduced ? (k < 0.5 ? 0 : 1) : smooth(span(k, 0.06, 0.94));
    const was = here;
    here = k < 0.5 ? i : j;
    if (was !== here) {
      stages[was]?.hover?.(null);
      pointer.moved = true;
      turn.vx = turn.vy = 0;
    }

    // the next stop lies beside this one; only these two exist in the picture
    const lo = Math.min(i, j),
      sign = j > i ? 1 : -1,
      idA = STOPS[i].id,
      idB = STOPS[j].id,
      both = !!PHONE_AT[idA] && !!PHONE_AT[idB];
    const ox = both ? 0 : WAY[lo][0] * sign,
      oz = both ? 0 : WAY[lo][1] * sign;
    stages.forEach((s, n) => {
      if (s) s.group.visible = (n === i && e < 0.995) || (n === j && e > 0.005);
    });
    A.group.position.set(0, 0, 0);
    B.group.position.set(ox, 0, oz);

    phone.lift.forEach((l) => (l.to = 0)); // About slides one out again while it is in the picture

    // stories
    for (const n of [i, j]) {
      const c = clock[n],
        s = stages[n]!,
        near = n === i ? 1 - e : e,
        end = s.beats.length;
      if (near > 0.02 && !c.on) {
        c.on = true;
        if (s.playsOnArrival) restart(n);
        else {
          c.s = end; // met finished, so the scene explains itself before anything moves
          c.rest = REPLAY - FIRST_LOOK;
        }
      } else if (near <= 0.02 && c.on) {
        c.on = false;
        c.s = 0;
      }
      if (c.on && !reduced) {
        if (c.s < end) c.s = Math.min(end, c.s + dt / s.beats[Math.min(end - 1, Math.floor(c.s))]);
        else if (end > 1 && near > 0.98 && (c.rest += dt) > REPLAY) restart(n);
      }
      if (s.group.visible) s.pose(c.s, reduced ? 2 : t, dt, near);
      const step = Math.min(end - 1, Math.floor(c.s));
      if (n === here && step !== c.sent) {
        c.sent = step;
        o.onStep(STOPS[n].id, step);
      }
    }

    // the phone
    if (openAuto && idA === "intro" && e < 0.3 && t > 1.1 && !openTo) {
      openTo = 1;
      o.onOpen(true);
    }
    for (let n = 0; n < 2; n++) {
      openV += (-(open - openTo) * 46 - openV * 9.5) * Math.min(dt, 0.05) * 0.5;
      open += openV * Math.min(dt, 0.05) * 0.5;
    }
    if (reduced) open = openTo;
    const pa = poseOf(idA),
      pb = poseOf(idB);
    phone.root.visible = (!!pa && e < 0.995) || (!!pb && e > 0.005);
    if (phone.root.visible) {
      const from = pa ?? { ...pb!, open: 1.0 }, // on the way to Contact the layers close up
        to = pb ?? { ...pa!, open: Math.max(pa!.open, 0.55) };
      for (const q of Object.keys(pose) as (keyof Pose)[]) pose[q] = lerp(from[q], to[q], e);
      if (!pa) pose.x += ox;
      if (!pa) pose.z += oz;
      if (both) pose.y += hump(e, 0, 1) * 0.5;
      const spin = PHONE_AT[STOPS[here].id] ? 1 : 0;
      const idle = reduced ? 0 : 1;
      if (here === 1) pose.rz += turn.y * spin + Math.sin(t * 0.35) * 0.1 * idle;
      else {
        pose.ry += (turn.y + pointer.sx * 0.35 + Math.sin(t * 0.55) * 0.05 * idle) * spin;
        pose.rx += (turn.x + pointer.sy * 0.2) * spin;
      }
      pose.y += Math.sin(t * 1.1) * 0.09 * idle;
      if (here === LAST && k > 0.85 && idle) {
        const r = t % 2.4;
        if (r < 1.1) pose.rz += Math.sin(t * 70) * 0.014;
        if (r < dt) {
          sound.tone(880, { dur: 0.3, type: "triangle", gain: 0.1 });
          sound.tone(1175, { dur: 0.3, type: "triangle", gain: 0.1, delay: 0.18 });
        }
      }
      const seen = (e > 0.5 ? pb : pa) ? (e > 0.5 ? idB : idA) : pa ? idA : idB;
      phone.show(seen === "contact" ? "call" : "home");
      phone.arrange(pose, t, dt, reduced);
    }

    // turning by hand eases back
    if (!grab) {
      turn.y += turn.vy * dt;
      turn.x += turn.vx * dt;
      const slow = Math.exp(-3 * dt);
      turn.vx *= slow;
      turn.vy *= slow;
      const free = PHONE_AT[STOPS[here].id] && k < 0.02;
      const home = free ? 0.18 : 1.5;
      turn.x = damp(turn.x, 0, home, dt);
      turn.y = damp(turn.y, free ? Math.round(turn.y / (Math.PI * 2)) * Math.PI * 2 : 0, home, dt);
      if (!free) turn.y = damp(turn.y, turn.y % (Math.PI * 2), 20, dt);
    }
    turn.x = clamp(turn.x, -0.5, 0.5);
    pointer.sx = damp(pointer.sx, pointer.inside && !grab ? pointer.x / VW - 0.5 : 0, 4, dt);
    pointer.sy = damp(pointer.sy, pointer.inside && !grab ? pointer.y / VH - 0.5 : 0, 4, dt);

    // camera
    const va = viewOf(i),
      vb = viewOf(j);
    const orbit = PHONE_AT[STOPS[here].id] ? 0 : 1;
    const hold = clamp(1 - Math.min(e, 1 - e) * 4);
    const yaw = lerp(va.yaw, vb.yaw, e) - (clamp(turn.y, -0.8, 0.8) + pointer.sx * 0.12) * orbit * hold;
    const pitch = clamp(
      lerp(va.pitch, vb.pitch, e) + (turn.x + pointer.sy * 0.07) * orbit * hold + hump(e, 0, 1) * 0.1,
      0.04,
      1.45,
    );
    const far = both ? 0.12 : 0.5;
    const dist = lerp(va.dist, vb.dist, e) * (1 + hump(e, 0, 1) * far);
    look.set(A.look[0], A.look[1], A.look[2]);
    lookB.set(B.look[0] + ox, B.look[1], B.look[2] + oz);
    look.lerp(lookB, e);
    eul.set(-pitch, yaw, 0);
    camera.quaternion.setFromEuler(eul);
    camera.position.set(0, 0, dist).applyQuaternion(camera.quaternion).add(look);
    const ra = regions[i],
      rb = regions[j],
      cx = lerp(ra.cx, rb.cx, e),
      cy = lerp(ra.cy, rb.cy, e);
    camera.setViewOffset(VW, VH, (0.5 - cx) * VW, (0.5 - cy) * VH, VW, VH);
    camera.updateMatrixWorld();

    // light and shadow follow what is looked at
    key.target.position.copy(look);
    key.position.copy(look).add(LIGHT);
    key.target.updateMatrixWorld();
    const half =
      lerp(Math.max(A.fit[0], A.fit[1]), Math.max(B.fit[0], B.fit[1]), e) * (0.62 + hump(e, 0, 1) * 0.5);
    const sc = key.shadow.camera;
    if (Math.abs(sc.right - half) > 0.1) {
      sc.left = sc.bottom = -half;
      sc.right = sc.top = half;
      sc.near = 0.5;
      sc.far = 60;
      sc.updateProjectionMatrix();
    }
    floor.position.set(look.x, 0, look.z);

    // hover
    if (pointer.moved && pointer.inside && !grab && (k < 0.02 || k > 0.98)) {
      pointer.moved = false;
      const hit = find(pointer.x, pointer.y);
      canvas.style.cursor = hit ? "pointer" : "grab";
      stages[here]?.hover?.(hit);
    }

    // the stops trade places when the visitor moves on, and the shadows have to follow at once
    if (tick++ % (weak ? 3 : 1) === 0 || pair !== i * 100 + j) renderer.shadowMap.needsUpdate = true;
    pair = i * 100 + j;
    renderer.render(scene, camera);
    if (photo) {
      photo = false;
      o.onPhoto(canvas.toDataURL("image/png"));
    }

    /* labels */
    const rest = reduced ? 1 : smooth(1 - span(Math.min(k, 1 - k), 0.05, 0.16));
    if (shownStage !== here) {
      shownStage = here;
      tags.forEach((el) => (el.style.opacity = "0"));
    }
    const list = stages[here]?.labels ?? [],
      c = clock[here],
      G = regions[here],
      small = o.isPhone();
    const L = (G.cx - G.w / 2) * VW,
      R = (G.cx + G.w / 2) * VW,
      T = (G.cy - G.h / 2) * VH,
      Bt = (G.cy + G.h / 2) * VH;
    placed.length = 0;
    const last = stages[here]?.beats.length ?? 1;
    // the running step goes first; an older name that would cover another one stays away
    for (let n = 0; n < list.length * 2; n++) {
      const l = list[n % list.length],
        el = tagFor(l);
      const running = l.step === undefined || Math.min(c.s, last - 0.01) >> 0 === l.step;
      if (running !== n < list.length) continue;
      const now = running;
      const passed = l.step !== undefined && c.s >= l.step;
      const about = STOPS[here].id === "about";
      let there = true; // a part that has not come out yet, or has gone, needs no name
      for (let q: THREE.Object3D | null = l.on; q; q = q.parent) there &&= q.visible;
      const show = there ? rest * (now ? 1 : (passed || about) && !small ? 1 : 0) : 0;
      if (show < 0.01) {
        el.style.opacity = "0";
        continue;
      }
      el.toggleAttribute("data-now", now);
      const at = l.at ?? [0, 0, 0];
      v.set(at[0], at[1], at[2]).applyMatrix4(l.on.matrixWorld).project(camera);
      const lw = el.offsetWidth,
        lh = el.offsetHeight;
      const x = clamp((v.x * 0.5 + 0.5) * VW, L + lw / 2 - 14, R - lw / 2 + 14),
        y = clamp((-v.y * 0.5 + 0.5) * VH, T + lh - 6, Bt + 8);
      const hit = placed.some((q) => Math.abs(q.x - x) < (q.w + lw) / 2 + 4 && Math.abs(q.y - y) < lh + 3);
      el.style.opacity = hit ? "0" : show.toFixed(2);
      if (hit) continue;
      placed.push({ x, y, w: lw });
      el.style.transform = `translate(${(x - lw / 2).toFixed(1)}px, ${(y - lh).toFixed(1)}px)`;
    }
  }

  // build in pieces, so the page stays responsive while it loads
  add(0);
  add(1);
  await warmUp(renderer, scene, camera);
  const rest = (async () => {
    for (let n = 2; n <= LAST; n++) {
      await pause();
      if (disposed) return;
      add(n);
    }
    await pause();
    if (!disposed) await warmUp(renderer, scene, camera);
  })();

  /** for the interaction tests: where a part is on screen, and the state behind it */
  const probe = (n = 0) => {
    const p = stages[here]?.picks?.[n] ?? phone.root;
    new THREE.Box3().setFromObject(p).getCenter(v).project(camera);
    return {
      x: (v.x * 0.5 + 0.5) * VW,
      y: (-v.y * 0.5 + 0.5) * VH,
      stop: STOPS[here].id,
      s: clock[here].s,
      open,
      turn: turn.y,
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    };
  };
  const seek = (s: number) => {
    clock[here].s = s;
    clock[here].rest = -1e9;
  };
  const lensAt = () => {
    phone.lens[1].getWorldPosition(v).project(camera);
    const x = (v.x * 0.5 + 0.5) * VW,
      y = (-v.y * 0.5 + 0.5) * VH;
    const hit = find(x, y);
    return hit && phone.lens.includes(hit as THREE.Mesh) ? { x, y } : null;
  };
  Object.assign(canvas, { __probe: probe, __seek: seek, __lens: lensAt });

  return {
    /** every stop is built and compiled */ rest,
    frame,
    refit() {
      regions = o.regions();
    },
    /** run the story of the current stop, or open the phone */ act: () => act(),
    showGroup: (n: number) => skills?.show(n),
    hopSkill: (name: string) => skills?.hop(name),
    dispose() {
      disposed = true;
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("pointerleave", leave);
      removeEventListener("resize", resize);
      tags.forEach((el) => el.remove());
      scene.traverse((x) => {
        const m = x as THREE.Mesh;
        m.geometry?.dispose?.();
        for (const q of (Array.isArray(m.material)
          ? m.material
          : m.material
            ? [m.material]
            : []) as THREE.MeshStandardMaterial[]) {
          q.map?.dispose();
          q.dispose();
        }
      });
      env.dispose();
      renderer.dispose();
    },
  };
}
export type Scene3 = Awaited<ReturnType<typeof createScene>>;
