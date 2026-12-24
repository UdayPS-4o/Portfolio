/* Renderer, light, camera and the journey between the stops. The miniatures live in ./sets. */
import * as THREE from "three";
import { clamp, createDprGovernor, damp, lerp, smooth, span } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { LAST, STOPS, stopIndex, type StopId } from "../stops";
import { arc, createKit } from "./kit";
import { createMachine, type Machine } from "./machine";
import { createPacks, type PackId } from "./packs";
import { createSpill } from "./spill";
import { createStreet, PLACE } from "./street";
import { createAbout } from "./sets/about";
import { createAkin } from "./sets/akin";
import { createCheckout } from "./sets/checkout";
import { createCopyTrading } from "./sets/copytrading";
import { createDelivo } from "./sets/delivo";
import { createEducation } from "./sets/education";
import { createEhr } from "./sets/ehr";
import { createFieldOps } from "./sets/fieldops";
import { createReceipt, type LinkKind } from "./sets/receipt";
import { createSkills, FLAVOURS } from "./sets/skills";
import { createTicketing } from "./sets/ticketing";
import { createTradyon } from "./sets/tradyon";
import { FLOOR } from "./stage";
import type { Pose, Sound, StageSet } from "./types";

/** The part of the window that belongs to the scene, in pixels. */
export type Free = { x: number; y: number; w: number; h: number };
export type EngineOptions = {
  fonts: { display: string; text: string };
  reduced: boolean;
  sound: Sound;
  free: (stop: number) => Free;
  onStep: (stop: StopId, line: number) => void;
  onPick: (stop: StopId) => void;
  onEgg: () => void;
  /** a contact object was pressed */ onLink: (kind: LinkKind) => void;
};
type View = { x: number; y: number; z: number; az: number; el: number; d: number; ox: number; oy: number };

const EXPERIENCE: PackId[] = ["akin", "tradyon", "delivo"];
const PROJECTS: PackId[] = ["fieldops", "ehr", "ecommerce", "ticketing", "copytrading"];
const PROJECT_SCALE = 1.42; // the packs in the yellow machine
const STAGE_Z = 17;
const FOV = 28;
const breathe = () => new Promise((r) => setTimeout(r, 0));

export async function createEngine(canvas: HTMLCanvasElement, o: EngineOptions) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.LinearToneMapping;
  renderer.toneMappingExposure = 0.7;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#8fd8ee");
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 260);
  const kit = createKit(o.fonts);
  const { mat } = kit;

  const env = createReflections(
    renderer,
    (pmrem) => {
      const room = new THREE.Scene();
      const put = (
        w: number,
        h: number,
        d: number,
        x: number,
        y: number,
        z: number,
        c: string,
        i = 1,
        side: THREE.Side = THREE.FrontSide,
      ) => {
        const b = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, d),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side }),
        );
        b.position.set(x, y, z);
        room.add(b);
      };
      put(40, 26, 40, 0, 2, 0, "#b9c9d2", 0.62, THREE.BackSide);
      put(40, 0.5, 40, 0, -10, 0, "#e6d3b4", 0.6);
      put(18, 0.5, 14, 0, 14, 2, "#ffffff", 1.7);
      put(7, 13, 0.5, -10, 3, 19, "#ffffff", 3);
      put(3, 13, 0.5, 2, 3, 19, "#fffaf0", 2.4);
      put(0.5, 9, 9, 19, 2, 4, "#ffffff", 2.4);
      return pmrem.fromScene(room, 0.03);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight("#fff1d6", 3.1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.0007;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 80 });
  scene.add(sun, sun.target, new THREE.HemisphereLight("#ffffff", "#f0d9c0", 0.6));

  /* ------------------------------------------------------------ the world */
  const street = createStreet(kit);
  scene.add(street);
  const packs = createPacks(kit);
  await breathe();
  const red = createMachine(kit, {
    w: 11,
    h: 18.2,
    d: 7,
    color: "#e8301f",
    dark: "#8f1710",
    trim: "#fff3dc",
    header: "UDAY",
    headerColor: "#e8301f",
    win: [-4.9, 1.9, 4.3, 14.3],
    rows: [
      {
        y: 11.1,
        title: "",
        big: true,
        slots: EXPERIENCE.map((id, i) => ({ x: (i - 1) * 2.15, pack: packs.make(id), scale: 0.98, tag: id })),
      },
      {
        y: 7.75,
        title: "SKILLS",
        slots: ["Front", "Back", "Data", "Cloud", "AI"].map((n, i) => ({
          x: (i - 2) * 1.28,
          pack: packs.flavour(i, n, FLAVOURS[i]),
          scale: 1.08,
          tag: "skills",
        })),
      },
      {
        y: 5.05,
        title: "ABOUT",
        slots: ["Product", "Automate", "Reverse", "LLM"].map((n, i) => ({
          x: (i - 1.5) * 1.6,
          pack: packs.flavour([1, 2, 1, 4][i], n, ["#ffd23e", "#19c6b0", "#ff7ab8", "#5b77ff"][i]),
          scale: 1.12,
          tag: "about",
        })),
      },
    ],
    keys: [
      { label: "About", color: "#fff3dc" },
      { label: "Experience", color: "#ffd23e" },
      { label: "Projects", color: "#fff3dc" },
      { label: "Skills", color: "#ffd23e" },
      { label: "Contact", color: "#fff3dc" },
    ],
  });
  red.group.position.x = PLACE.red;
  scene.add(red.group);
  // the word of the chapter stands on the shelf edge as solid letters
  const experience = kit.letters("EXPERIENCE", 0.78, 0.3, mat("#fff3dc", 0.35));
  experience.scale.multiplyScalar(Math.min(1, 6.35 / experience.userData.width));
  experience.position.set(-1.5, 10.27, -0.32);
  red.group.add(experience);
  await breathe();
  const yellow = createMachine(kit, {
    w: 20,
    h: 14.8,
    d: 7,
    color: "#ffc516",
    dark: "#a86a00",
    trim: "#ffffff",
    header: "PROJECTS",
    headerColor: "#2b4bff",
    headerSize: 0.66,
    screen: 0.6,
    win: [-9.1, 6.1, 4.6, 10.7],
    rows: [
      {
        y: 5.9,
        title: "",
        big: true,
        slots: [
          ...PROJECTS.map((id, i) => ({
            x: -6.05 + i * 2.72,
            pack: packs.make(id),
            scale: PROJECT_SCALE,
            tag: id as string,
          })),
          { x: 6.75, pack: new THREE.Group(), tag: "empty" },
        ],
      },
    ],
    keys: PROJECTS.map((id, i) => ({
      label: STOPS[stopIndex(id)].label,
      color: i % 2 ? "#ffffff" : "#ffe48a",
    })),
  });
  // a price tag with the name under every project
  for (const p of yellow.packs) {
    if (p.tag === "empty") continue;
    const name = STOPS[stopIndex(p.tag)].label;
    const label = kit.print(
      2.5,
      0.72,
      (c, w, h) => {
        kit.round(c, 0, 0, w, h, 14, "#ffffff");
        kit.words(c, name, w / 2, h * 0.54, h * 0.52, "#1b1a2e", { align: "center", max: w * 0.9 });
      },
      120,
    ).mesh;
    label.position.set(p.home.x, p.home.y - 0.56, -0.28);
    yellow.group.add(label);
  }
  yellow.group.position.x = PLACE.yellow;
  scene.add(yellow.group);
  const spill = createSpill(kit, new THREE.Vector3(PLACE.yellow + yellow.hatch.x, 2, 0.6));
  scene.add(spill.mesh);
  // what has already been bought: three packs on the pavement, each hops in turn
  const bought = (["ehr", "fieldops", "copytrading"] as PackId[]).map((id, i) => {
    const p = packs.make(id);
    p.scale.setScalar([1.75, 1.7, 1.75][i]);
    p.position.set([7.2, -7.7, 10][i], 0, [0.2, -2.2, 1.2][i]);
    p.rotation.y = [-0.2, 0.12, -0.35][i];
    p.userData.act = () => {
      hopAt[i] = 0;
      o.sound.tone(420 + i * 120, { dur: 0.15 });
    };
    scene.add(p);
    return p;
  });
  const hopAt = [9, 9, 9];
  const hopping = (step: number, dt: number, t: number) => {
    const near = step < 0.6,
      stay = 1 - smooth(span(step, 0.25, 0.6));
    bought.forEach((p, i) => {
      p.visible = near;
      if (!near) return;
      if (!o.reduced && Math.floor((t - dt) / 1.5) !== Math.floor(t / 1.5) && Math.floor(t / 1.5) % 3 === i)
        hopAt[i] = 0;
      hopAt[i] += dt;
      const k = clamp(hopAt[i] / 0.55),
        land = Math.max(0, 1 - Math.abs(hopAt[i] - 0.62) / 0.12),
        s = [1.75, 1.7, 1.75][i] * Math.max(0.001, stay);
      p.position.y = arc(k) * 1.1;
      p.rotation.z = Math.sin(k * Math.PI * 2) * 0.12;
      p.scale.set(s * (1 + land * 0.07), s * (1 - land * 0.1), s * (1 + land * 0.07));
    });
  };
  await breathe();

  /* ---------------------------------------------------- the miniatures */
  let active = -1; // the stop the visitor stands on, -1 while travelling
  const makers: [StopId, (c: Parameters<typeof createAkin>[0]) => StageSet, [number, number, number]?][] = [
    ["about", (c) => createAbout(c, PLACE.red - 5.5)],
    ["akin", createAkin, [PLACE.red, 0, STAGE_Z]],
    ["tradyon", createTradyon, [PLACE.red, 0, STAGE_Z]],
    ["delivo", createDelivo, [PLACE.red, 0, STAGE_Z]],
    ["fieldops", createFieldOps, [PLACE.yellow, 0, STAGE_Z]],
    ["ehr", createEhr, [PLACE.yellow, 0, STAGE_Z]],
    ["ecommerce", createCheckout, [PLACE.yellow, 0, STAGE_Z]],
    ["ticketing", createTicketing, [PLACE.yellow, 0, STAGE_Z]],
    ["copytrading", createCopyTrading, [PLACE.yellow, 0, STAGE_Z]],
    ["skills", (c) => createSkills(c, PLACE.skills)],
    ["education", (c) => createEducation(c, PLACE.education, packs)],
    ["contact", (c) => createReceipt(c, red, o.onLink)],
  ];
  const sets: (StageSet | undefined)[] = STOPS.map(() => undefined);
  const poses: Pose[] = STOPS.map(() => ({ at: [0, 0, 0], az: 0, el: 0, w: 1, h: 1 }));
  poses[0] = {
    at: [PLACE.red + 0.4, 9.2, 0],
    az: -0.3,
    el: 0.07,
    w: 14.6,
    h: 19.1,
    phone: { at: [PLACE.red, 9.2, 0], w: 12, h: 18.9, az: -0.36 },
  };
  poses[stopIndex("experience")] = {
    at: [PLACE.red - 1.5, 11.75, 0],
    az: 0.2,
    el: 0.04,
    w: 7.9,
    h: 5.4,
    phone: { w: 7.6, h: 5 },
  };
  poses[stopIndex("projects")] = {
    at: [PLACE.yellow + 0.1, 7.4, 0],
    az: -0.26,
    el: 0.07,
    w: 21.6,
    h: 15.8,
    phone: { w: 20.6, h: 15.6, at: [PLACE.yellow, 7.4, 0] },
  };
  for (const [id, make, at] of makers) {
    const i = stopIndex(id);
    const set = make({ kit, sound: o.sound, step: (n) => o.onStep(id, n) });
    if (at) {
      set.group.position.set(...at);
      const move = (p?: [number, number, number]): [number, number, number] | undefined =>
        p && [p[0] + at[0], p[1] + at[1], p[2] + at[2]];
      poses[i] = {
        ...set.pose,
        at: move(set.pose.at)!,
        phone: set.pose.phone && { ...set.pose.phone, at: move(set.pose.phone.at) },
      };
    } else poses[i] = set.pose;
    sets[i] = set;
    scene.add(set.group);
    await breathe();
  }

  /* -------------------------------------------------------------- camera */
  let W = 1,
    H = 1,
    upright = false;
  const view = (p: Pose, f: Free): View => {
    const q =
      upright && p.phone
        ? { ...p, ...Object.fromEntries(Object.entries(p.phone).filter(([, v]) => v !== undefined)) }
        : p;
    const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 2,
      perPx = t / H;
    const d = Math.max(q.w / (f.w * perPx), q.h / (f.h * perPx));
    return {
      x: q.at[0],
      y: q.at[1],
      z: q.at[2],
      az: q.az,
      el: q.el,
      d,
      ox: f.x + f.w / 2 - W / 2,
      oy: f.y + f.h / 2 - H / 2,
    };
  };
  let rest: View[] = [],
    via: (View | null)[] = [];
  /** For every stop with a product: its machine and the number of its slot. */
  const slots = STOPS.map((s): [Machine, number] | null => {
    if (!s.place) return null;
    const m = s.chapter === "projects" ? yellow : red;
    return [m, m.packs.findIndex((p) => p.tag === s.id)];
  });
  const compose = () => {
    rest = poses.map((p, i) => view(p, o.free(i)));
    // on the way to a product the camera looks up at its slot in the machine and follows it down
    via = STOPS.map((_, i) => {
      const hit = slots[i];
      if (!hit) return null;
      const [m, k] = hit,
        home = m.packs[k].home;
      return view(
        {
          at: [m.group.position.x + home.x * 0.7, home.y - 1.2, 0],
          az: k % 2 ? 0.22 : -0.22,
          el: 0.05,
          w: 9,
          h: 9,
        },
        o.free(i),
      );
    });
    fitWords();
  };
  const cam: View = { x: 0, y: 0, z: 0, az: 0, el: 0, d: 30, ox: 0, oy: 0 };
  const KEYS = Object.keys(cam) as (keyof View)[];
  const aim = (step: number) => {
    const i = Math.min(LAST - 1, Math.floor(step)),
      t = step - i,
      a = rest[i],
      b = rest[i + 1],
      q = via[i + 1];
    for (const k of KEYS) {
      if (q) {
        const c = 2 * q[k] - (a[k] + b[k]) / 2;
        cam[k] = (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * c + t * t * b[k];
      } else cam[k] = lerp(a[k], b[k], t);
    }
    if (!q) {
      const far = Math.min(1, Math.abs(a.x - b.x) / 30);
      cam.d += arc(t) * (3 + far * 22);
      cam.y += arc(t) * far * 3;
    } else cam.d = Math.max(cam.d, 16);
  };

  /** Puts the camera where a view asks for it. */
  const shoot = (v: View, az: number, el: number) => {
    camera.position.set(
      v.x + Math.sin(az) * Math.cos(el) * v.d,
      v.y + Math.sin(el) * v.d,
      v.z + Math.cos(az) * Math.cos(el) * v.d,
    );
    camera.lookAt(v.x, v.y, v.z);
    camera.setViewOffset(W, H, -v.ox, -v.oy, W, H);
  };
  /** Prints the names on the walls exactly into the free part of the window, so no card or edge cuts them. */
  const fitWords = () => {
    const eye = new THREE.Raycaster(),
      wall = new THREE.Plane(new THREE.Vector3(0, 0, 1), FLOOR.back - STAGE_Z);
    const hit = (x: number, y: number) => {
      eye.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), camera);
      return eye.ray.intersectPlane(wall, new THREE.Vector3());
    };
    sets.forEach((s, i) => {
      if (!s?.word) return;
      const { mesh, tall, span: part } = s.word,
        f = o.free(i),
        y = f.y + f.h * 0.035;
      shoot(rest[i], rest[i].az, rest[i].el);
      camera.updateMatrixWorld();
      const x0 = f.x + f.w * part[0],
        x1 = f.x + f.w * part[1],
        a = hit(x0, y),
        b = hit(x1, y);
      if (!a || !b) return;
      const wide = b.x - a.x,
        most = (f.h * 0.2 * wide) / (x1 - x0),
        k = Math.min(wide, most / tall);
      mesh.scale.set(k, k, 1);
      mesh.position.set(
        (a.x + b.x) / 2 - s.group.position.x,
        Math.min(a.y, b.y) - (k * tall) / 2 - 0.06,
        0.05,
      );
    });
  };

  /* -------------------------------------------------------------- size */
  const size = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    W = w;
    H = h;
    upright = W / H < 0.85;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    compose();
  };
  const gov = createDprGovernor(
    (d) => {
      renderer.setPixelRatio(d);
    },
    { min: 0.75, max: 1.75 },
  );
  size();
  let lastW = W,
    lastH = H;
  const resize = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const touch = matchMedia("(pointer: coarse)").matches;
    if (w === lastW && touch && Math.abs(h - lastH) < 120) return compose();
    lastW = w;
    lastH = h;
    size();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);

  /* ------------------------------------------------------ pointer & picks */
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2(),
    look = { x: 0, y: 0, tx: 0, ty: 0 };
  let turn = 0,
    turnTo = 0;
  red.group.userData.act = () => red.bump();
  red.keys.forEach(
    (k, i) =>
      (k.userData.act = () => {
        k.position.z = -0.16;
        o.sound.tone(500 + i * 60, { dur: 0.08 });
        o.onPick((["about", "experience", "projects", "skills", "contact"] as StopId[])[i]);
      }),
  );
  yellow.group.userData.act = () => yellow.bump(0.8);
  yellow.keys.forEach(
    (k, i) =>
      (k.userData.act = () => {
        k.position.z = -0.16;
        o.onPick(PROJECTS[i]);
      }),
  );
  for (const m of [red, yellow])
    m.packs.forEach((p, i) => {
      if (p.tag === "empty") p.coil.userData.act = egg;
      else
        p.obj.userData.act = () => {
          m.nudge(i);
          o.onPick(p.tag as StopId);
        };
    });
  const emptyBox = new THREE.Mesh(
    kit.keep(new THREE.BoxGeometry(2.1, 3.4, 2.4)),
    kit.keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })),
  );
  emptyBox.position.copy(yellow.packs[5].home).y += 1.7;
  emptyBox.userData.act = egg;
  yellow.group.add(emptyBox);
  function egg() {
    yellow.bump(1.6);
    yellow.push();
    spill.go();
    o.sound.noise({ dur: 1.4, freq: 900, gain: 0.25 });
    o.onEgg();
  }
  const pick = (x: number, y: number): (() => void) | null => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const roots = [
      sets[here]?.group.visible ? sets[here]!.group : null,
      red.group,
      yellow.group,
      ...bought,
    ].filter(Boolean) as THREE.Object3D[];
    for (const hit of ray.intersectObjects(roots, true)) {
      let n: THREE.Object3D | null = hit.object,
        seen = true;
      for (let p: THREE.Object3D | null = n; p; p = p.parent) if (!p.visible) seen = false;
      if (!seen) continue;
      while (n && !n.userData.act) n = n.parent;
      if (n) return n.userData.act as () => void;
    }
    return null;
  };

  /* --------------------------------------------------------------- frame */
  let here = 0,
    met = new Set<number>(),
    stay = 0,
    view0 = 0;
  let awake = 0,
    settled = -1; // with reduced motion a scene only moves for some seconds after it was pressed
  const amountOf = (i: number, step: number) => {
    const d = step - i;
    if (o.reduced) return Math.abs(d) < 0.5 ? 1 : 0;
    return d < 0 ? smooth(span(d, -0.42, -0.02)) : 1 - smooth(span(d, 0.02, 0.34));
  };
  const landing = new THREE.Vector3(0, 0.1, STAGE_Z - 1);
  const drop = (step: number) => {
    STOPS.forEach((s, i) => {
      const hit = slots[i];
      if (!hit) return;
      const [m, k] = hit,
        p = m.packs[k],
        t = clamp(step - (i - 1)),
        g = p.obj,
        h = m.hatch,
        big = s.chapter === "projects" ? PROJECT_SCALE : 0.98;
      // out of the coil, down behind the glass, through the hatch, onto the stage
      const push = smooth(span(t, 0.08, 0.3)),
        fall = span(t, 0.3, 0.46),
        hop = span(t, 0.5, 0.74),
        gone = span(t, 0.74, 0.82);
      g.visible = t < 0.82;
      if (!g.visible) return;
      if (t <= 0) {
        g.position.copy(p.home);
        g.scale.setScalar(big);
        g.rotation.x = 0;
        return;
      }
      const y0 = p.home.y,
        y1 = h.y + 0.1;
      g.position.set(
        lerp(p.home.x, h.x, fall * fall),
        lerp(y0, y1, fall * fall),
        p.home.z + push * 0.55 - fall * 1.2,
      );
      g.rotation.x = fall * 1.1 * (1 - hop);
      g.scale.setScalar(big * (1 + hop * 1.1) * (1 - gone * 0.999));
      if (hop > 0) {
        g.position.lerp(landing, smooth(hop));
        g.position.y += arc(hop) * 3.4;
        if (hop < 0.2) m.flap.rotation.x = -1.2 * (hop / 0.2);
      }
      p.coil.rotation.z = -push * Math.PI * 2;
    });
  };
  const api = {
    dispose() {
      watch.disconnect();
      env.dispose();
      kit.dispose();
      scene.traverse((x) => {
        const m = x as THREE.InstancedMesh;
        if (m.isInstancedMesh) m.dispose();
      });
      sun.shadow.dispose();
      renderer.dispose();
    },
    /** Runs the system of a stop once. */
    act(i: number, which?: number) {
      awake = 7;
      if (sets[i]) sets[i]!.act(which);
      else if (i === stopIndex("projects")) yellow.bump();
      else red.bump(i ? 0.7 : 1.2);
    },
    point(x: number, y: number) {
      look.tx = (x / W) * 2 - 1;
      look.ty = (y / H) * 2 - 1;
    },
    hover: (x: number, y: number) => !!pick(x, y),
    press(x: number, y: number) {
      const f = pick(x, y);
      if (f) awake = 7;
      f?.();
      return !!f;
    },
    turn(dx: number) {
      turnTo = clamp(turnTo - dx * 0.006, -0.5, 0.5);
    },
    release() {
      turnTo = 0;
    },
    frame(raw: number, dt: number, t: number) {
      gov.sample(dt);
      const step = o.reduced ? Math.round(raw) : raw;
      here = clamp(Math.round(step), 0, LAST);
      const still = Math.abs(step - here) < 0.03;
      stay = still && here === view0 ? stay + dt : 0;
      view0 = here;
      active = still ? here : -1;
      if (active >= 0 && stay > 0.35 && !met.has(here)) {
        met.add(here);
        if (sets[here] && !o.reduced && here !== LAST) sets[here]!.act(); // the receipt prints by itself, taking it is the visitor's part
      }
      // behind an opened pack nothing of the street can be seen, so it is not drawn either
      const covered = still && !!slots[here];
      street.visible = !covered;
      drop(step);
      hopping(step, dt, t);
      sets.forEach((s, i) => {
        if (!s) return;
        const a = amountOf(i, step),
          id = STOPS[i].id;
        if (id === "skills" || id === "education")
          s.group.visible =
            !covered &&
            (Math.abs(step - i) < 1.4 || (i > step && step > i - 3 && step > 10.2) || step > LAST - 1);
        else s.unfold(a);
        if (!s.group.visible) return;
        if (!o.reduced) return s.update(Math.min(dt, 0.066), t);
        if (i === here && settled !== here) {
          settled = here;
          awake = 0;
          for (let k = 0; k < 24; k++) s.update(0.066, 0);
        }
        s.update(awake > 0 ? Math.min(dt, 0.066) : 0, 0);
      });
      awake -= dt;
      // machines far behind the visitor are not drawn
      red.group.visible = !covered && (step < 6.6 || step > LAST - 0.9);
      yellow.group.visible = !covered && (step < 0.9 || (step > 5 && step < 12.6) || step > LAST - 0.9);
      red.update(Math.min(dt, 0.033));
      yellow.update(Math.min(dt, 0.033));
      spill.update(Math.min(dt, 0.05));

      aim(step);
      const k = o.reduced ? 1 : 1 - Math.exp(-5 * dt);
      look.x += (look.tx - look.x) * k;
      look.y += (look.ty - look.y) * k;
      turn = damp(turn, turnTo, turnTo ? 12 : 5, dt);
      const az = cam.az + turn + (o.reduced ? 0 : look.x * 0.035),
        el = Math.max(0.01, cam.el + (o.reduced ? 0 : look.y * 0.02));
      shoot(cam, az, el);
      // tags always face the visitor
      const s = sets[here];
      if (s) for (const f of faces(s)) f.rotation.y = az;
      sun.position.set(cam.x - 9, cam.y + 24, cam.z + 17);
      sun.target.position.set(cam.x, cam.y, cam.z);
      renderer.render(scene, camera);
    },
  };
  const cache = new Map<StageSet, THREE.Object3D[]>();
  const faces = (s: StageSet) => {
    let l = cache.get(s);
    if (!l) {
      l = [];
      s.group.traverse((x) => x.userData.face && !x.userData.fixed && l!.push(x));
      if (s === sets[stopIndex("education")]) l = [];
      cache.set(s, l);
    }
    return l;
  };
  aim(0);
  await warmUp(renderer, scene, camera, 5000);
  return api;
}
export type Engine = Awaited<ReturnType<typeof createEngine>>;
