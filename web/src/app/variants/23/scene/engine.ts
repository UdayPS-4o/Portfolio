/* One canvas, one light, one line. The page scroll says where along the line we are. */
import * as THREE from "three";
import { clamp, createDprGovernor, damp, isTouch, lerp, smooth, type createSound } from "../../_shared/kit";
import { createReflections, warmUp } from "../../_shared/three";
import { LAST, STOPS } from "../stops";
import { copies, oldProgram, orders, sessions, tradeBump, type Extra } from "./extras";
import { canWrite, word } from "./letters";
import { LEAD_Y, Pen, SPACING, leadIn, leadOut, through, type P } from "./pen";
import { Rope } from "./rope";
import { Tube } from "./tube";
import { SHAPES, build, type Dot } from "./shapes";

const FOV = 24,
  WALL = -4.4;
const pause = () => new Promise((r) => setTimeout(r, 0));
type Rect = { x: number; y: number; w: number; h: number };
/** Which step lights which word in the scene, where the two are not the same. */
const STEP_OF: Record<string, string> = {
  "Closed screens": "Watch",
  "API wrapper": "Wrap",
  Appointment: "Schedule",
  "Target wallet": "Watch",
  "Copier 1": "Mirror",
  "Copier 2": "Mirror",
  "Copier 3": "Mirror",
  "Copier 4": "Mirror",
};
type Options = {
  /** the names of the steps a stop goes through */ steps: (i: number) => string[];
  font: string;
  reduced: boolean;
  sound: ReturnType<typeof createSound>;
  labels: HTMLElement;
  /** where the picture may stand at a stop, in px */ room: (i: number) => Rect;
  /** a run has reached this fraction, 1 when it is over */ onRun: (stop: number, f: number) => void;
  onCursor: (c: string) => void;
  /** where the skill shelves are on the screen */ onShelves: (
    y: number[],
    left: number,
    right: number,
  ) => void;
};
export type Engine = Awaited<ReturnType<typeof createEngine>>;

export async function createEngine(canvas: HTMLCanvasElement, o: Options) {
  const touch = isTouch(),
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(FOV, 1, 1, 400);
  scene.background = new THREE.Color(STOPS[0].ground);

  /* a white studio with long window lights: they draw the sharp streaks on the lacquer */
  const env = createReflections(
    renderer,
    (pmrem) => {
      const room = new THREE.Scene(),
        glow = (v: number, c = "#ffffff") =>
          new THREE.MeshBasicMaterial({
            color: new THREE.Color(c).multiplyScalar(v),
            side: THREE.DoubleSide,
          });
      room.add(
        new THREE.Mesh(
          new THREE.BoxGeometry(40, 30, 40),
          new THREE.MeshBasicMaterial({ color: "#8a8784", side: THREE.BackSide }),
        ),
      );
      const put = (w: number, h: number, x: number, y: number, z: number, m: THREE.Material) => {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
        q.position.set(x, y, z);
        q.lookAt(0, 0, 0);
        room.add(q);
      };
      put(30, 5, -2, 13, 6, glow(9));
      put(5, 16, -17, 4, 8, glow(6));
      put(3, 12, 17, 2, 9, glow(4, "#fff2dd"));
      put(40, 12, 0, -14, 4, glow(0.75, "#ffe9dc"));
      return pmrem.fromScene(room, 0.012);
    },
    () => [scene],
  );
  scene.environment = env.texture;
  const sun = new THREE.DirectionalLight("#fff6ea", 1.45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(640, 640); // few pixels on purpose: the soft filter then blurs wide
  Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 13, bottom: -13, near: 1, far: 70 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target, new THREE.HemisphereLight("#ffffff", "#ffe4d8", 0.4));

  // without a graphics card every pixel is drawn by the processor: fewer pixels, simpler varnish
  const gl = renderer.getContext(),
    info = gl.getExtension("WEBGL_debug_renderer_info");
  const slow = /swiftshader|llvmpipe|software/i.test(
    String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ""),
  );
  const lacquer = slow
    ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, envMapIntensity: 0.8 })
    : new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.42,
        clearcoat: 1,
        clearcoatRoughness: 0.03,
        envMapIntensity: 0.72,
      });
  const satin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, envMapIntensity: 0.9 });

  /* walls: one flat colour per stop */
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(130, 90), new THREE.ShadowMaterial({ opacity: 0.3 }));
  shade.position.z = WALL + 0.02;
  shade.receiveShadow = true;
  scene.add(shade);
  STOPS.forEach((s, i) => {
    const more = i === 0 || i === LAST ? 60 : 0,
      m = new THREE.Mesh(
        new THREE.PlaneGeometry(SPACING + more, 120),
        new THREE.MeshBasicMaterial({ color: s.ground }),
      );
    m.position.set(i * SPACING + (i === 0 ? -more / 2 : i === LAST ? more / 2 : 0), 0, WALL);
    scene.add(m);
  });

  // a shadow is the wall's own colour, deeper
  const shadows = STOPS.map((s) => {
    const c = new THREE.Color(s.ground),
      q = { h: 0, s: 0, l: 0 };
    c.getHSL(q);
    return c.setHSL(q.h - 0.015, Math.min(1, q.s * 1.05), q.l * 0.32);
  });

  const groups: THREE.Group[] = [],
    ropes: Rope[] = [];
  for (let i = 0; i <= LAST; i++) {
    const group = new THREE.Group();
    group.position.x = i * SPACING;
    scene.add(group);
    groups.push(group);
    ropes.push(
      new Rope(SHAPES[i], build(SHAPES[i]), i === 0 ? 18 : 12, lacquer, STOPS[i].line, STOPS[i].spark, group),
    );
    await pause();
  }
  const at = (id: string) => STOPS.findIndex((s) => s.id === id);
  const FIELD = at("fieldops"),
    BAG = at("ecommerce"),
    TICKETS = at("ticketing"),
    COPY = at("copytrading"),
    SKILLS = at("skills");
  const extras: Record<number, Extra> = {
    [FIELD]: oldProgram(o.font),
    [BAG]: orders(),
    [TICKETS]: sessions(satin, STOPS[TICKETS].line, STOPS[TICKETS].spark),
    [COPY]: copies(lacquer),
  };
  for (const [i, e] of Object.entries(extras)) groups[+i].add(e.group);

  /* words beside the line */
  type Tag = {
    el: HTMLElement;
    at: number;
    dx: number;
    dy: number;
    fixed?: [number, number, number];
    shown: number;
  };
  const tags: Tag[][] = ropes.map((r, i) => {
    const add = (text: string, t: Omit<Tag, "el" | "shown">): Tag => {
      const el = document.createElement("span");
      el.textContent = text;
      el.style.color = STOPS[i].ink;
      el.style.setProperty("--ground", STOPS[i].ground);
      el.style.setProperty("--ink", STOPS[i].ink);
      if (i === SKILLS) el.dataset.shelf = ""; // only phones need these, wide screens have the real list there
      o.labels.append(el);
      return { el, shown: -1, ...t };
    };
    return [
      ...r.drawing.labels.map((l) => add(l.text, { at: l.at, dx: l.dx, dy: l.dy })),
      ...(extras[i]?.labels ?? []).map((l) =>
        add(l.text, { at: r.drawing.n - 1, dx: 0, dy: 0, fixed: l.at }),
      ),
    ];
  });

  /* the spark reaches a word in the same moment as its step is read out */
  const beats = tags.map((list, i) => {
    const names = o.steps(i),
      n = ropes[i].drawing.n,
      keys = [[0, 0.14 * n]];
    names.forEach((name, k) => {
      const t = list.find((q) => !q.fixed && (STEP_OF[q.el.textContent!] ?? q.el.textContent) === name);
      if (t && t.at > keys[keys.length - 1][1]) keys.push([(k + 0.5) / names.length, t.at]);
    });
    return [...keys, [1, Math.max(0.88 * n, keys[keys.length - 1][1] + 40)]];
  });
  const sparkAt = (i: number, f: number) => {
    const k = beats[i],
      j = Math.max(
        1,
        k.findIndex((q) => q[0] >= f),
      );
    return lerp(k[j - 1][1], k[j][1], (f - k[j - 1][0]) / (k[j][0] - k[j - 1][0]));
  };

  let W = 1,
    H = 1,
    view: { d: number; x: number; y: number }[] = [];
  const fit = () => {
    const tan = Math.tan(((FOV / 2) * Math.PI) / 180);
    view = STOPS.map((_, i) => {
      const s = SHAPES[i],
        r = o.room(i),
        unit = Math.min(r.w / s.w, r.h / s.h); // px per unit at the object
      // a word stands with its line on the lower edge of the room, right above the text
      const y =
        r.w > W * 0.8 && r.w > r.h * 1.7 && s.wide && STOPS[i].text === "below" && i !== SKILLS
          ? r.y + r.h - (s.y - LEAD_Y + 0.6) * unit
          : r.y + r.h / 2;
      return { d: H / unit / 2 / tan, x: r.x + r.w / 2 - W / 2, y: y - H / 2 };
    });
  };
  const resize = (w: number, h: number) => {
    [W, H] = [w, h];
    camera.aspect = W / H;
    renderer.setSize(W, H, false);
    fit();
  };
  resize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight);
  const gov = createDprGovernor(
    (dpr) => {
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
    },
    { max: slow ? 0.75 : touch ? 2 : 1.75, min: slow ? 0.6 : 0.75 },
  );

  let step = 0,
    time = 0,
    start = o.reduced ? 1 : 0,
    hover = -1,
    turn = 0,
    turnGoal = 0,
    turnSpeed = 0;
  const mouse = { x: 0, y: 0 },
    lean = { x: 0, y: 0 };
  const runs = STOPS.map(() => ({ f: 1, n: 0 })),
    extraPulses: { i: number; at: number; to: number }[] = [];
  const near = () => clamp(Math.round(step), 0, LAST);
  const v = new THREE.Vector3(),
    eye = new THREE.Vector3(),
    look = new THREE.Vector3();

  // one pair of numbers and one list, used again on every call, so a frame makes no garbage
  const spot = [0, 0],
    pulses: number[] = [],
    shelfY = [3.3, 1.55, -0.2, -1.95, -3.7],
    shelfPx = [0, 0, 0, 0, 0];
  const project = (i: number, x: number, y: number, z: number) => {
    v.set(x + i * SPACING, y, z).project(camera);
    spot[0] = ((v.x + 1) / 2) * W;
    spot[1] = ((1 - v.y) / 2) * H;
    return spot;
  };

  const frame = (now: number, dt: number) => {
    step = now;
    time += dt;
    gov.sample(dt);
    start = Math.min(1, start + dt / 2.1);
    if (backAt && time > backAt) {
      backAt = 0;
      writeName();
    }
    /* camera */
    const a = clamp(Math.floor(step), 0, LAST - 1),
      f = step - a,
      k = f * f * f * (f * (f * 6 - 15) + 10),
      A = view[a],
      B = view[a + 1];
    const far = lerp(A.d, B.d, k) + (o.reduced ? 0 : Math.sin(Math.PI * k) * Math.min(A.d, B.d) * 0.22);
    const mid = lerp(SHAPES[a].y, SHAPES[a + 1].y, k),
      tilt = lerp(SHAPES[a].tilt, SHAPES[a + 1].tilt, k);
    lean.x = damp(lean.x, o.reduced ? 0 : mouse.x, 3, dt);
    lean.y = damp(lean.y, o.reduced ? 0 : mouse.y, 3, dt);
    look.set((a + k) * SPACING, mid, 0);
    const el = tilt + lean.y * 0.05,
      az = lean.x * 0.07 + (o.reduced ? 0 : Math.sin(Math.PI * k) * 0.22);
    eye.set(
      look.x + Math.sin(az) * Math.cos(el) * far,
      mid + Math.sin(el) * far,
      Math.cos(az) * Math.cos(el) * far,
    );
    camera.position.copy(eye);
    camera.lookAt(look);
    camera.setViewOffset(W, H, -lerp(A.x, B.x, k), -lerp(A.y, B.y, k), W, H);
    camera.updateMatrixWorld();
    sun.position.set(look.x - 8, 13, 26);
    sun.target.position.set(look.x + 1, -1, 0);
    shade.position.x = look.x;
    (shade.material as THREE.ShadowMaterial).color.lerpColors(shadows[a], shadows[a + 1], k);
    const wide = clamp(far / 34, 1, 2.2),
      sc = sun.shadow.camera;
    if (Math.abs(sc.right - 21 * wide) > 0.6) {
      Object.assign(sc, {
        left: -21 * wide,
        right: 21 * wide,
        top: 13 * Math.min(wide, 1.4),
        bottom: -13 * Math.min(wide, 1.4),
      });
      sc.updateProjectionMatrix();
    }

    /* turning the sculpture by hand */
    if (turnGoal !== 0 || Math.abs(turn) > 1e-3 || Math.abs(turnSpeed) > 1e-3) {
      if (turnGoal !== 0) turn = damp(turn, turnGoal, 14, dt);
      else {
        turnSpeed += (-turn * 38 - turnSpeed * 5) * dt;
        turn += turnSpeed * dt;
      }
    }
    for (let i = 0; i <= LAST; i++) {
      const gap = step - i,
        on = Math.abs(gap) < 1.12;
      groups[i].visible = on;
      const run = runs[i],
        shape = SHAPES[i],
        rope = ropes[i];
      if (run.f < 1) {
        run.f = Math.min(1, run.f + dt / shape.takes);
        o.onRun(i, run.f);
      }
      if (!on) {
        for (const t of tags[i]) if (t.shown !== 0) t.el.style.opacity = String((t.shown = 0));
        continue;
      }
      const drawn = o.reduced ? 1 : i === 0 ? lerp(0.2, 1, smooth(start)) : clamp((gap + 0.86) / 0.82);
      const n = rope.drawing.n,
        own = i === near() ? 1 : 0;
      shape.move?.({ run: run.f, n: run.n, t: o.reduced ? 0 : time, set: rope.set });
      const yaw =
        shape.yaw +
        (o.reduced ? 0 : Math.sin(time * 0.45 + i) * 0.07 + lean.x * 0.16) +
        turn * own +
        (o.reduced ? 0 : clamp(gap, -1, 1) * -0.9 * smooth(Math.abs(gap)));
      pulses.length = 0;
      if (run.f < 1) pulses.push(sparkAt(i, run.f));
      else if (!o.reduced) pulses.push(((time * 0.11 + i * 0.37) % 1.25) * n);
      for (const p of extraPulses) if (p.i === i) pulses.push(p.at);
      if (i === COPY && run.f < 1) {
        // the target's own trade, on top of its springs
        const d = rope.drawing;
        for (let q = 0; q < n; q++)
          if (Math.abs(d.pos[q * 3 + 2] - 2) < 0.4)
            rope.off[q * 3 + 1] = tradeBump((d.pos[q * 3] + 5) / 10, run.f);
      }
      rope.frame(dt, drawn, yaw, pulses, own ? hover : -1);
      extras[i]?.frame({ dt, t: o.reduced ? 0 : time, run: run.f, n: run.n, drawn, yaw, rope });
      /* labels */
      const show = i === 0 && start < 1 ? 0 : 1 - smooth(clamp((Math.abs(gap) - 0.06) / 0.16)),
        P = rope.tube.points,
        c = Math.cos(yaw),
        s = Math.sin(yaw);
      const steps = o.steps(i),
        lit = run.f < 1 ? steps[Math.min(steps.length - 1, Math.floor(run.f * steps.length))] : "";
      for (const t of tags[i]) {
        const e = show * (drawn * n > t.at ? 1 : 0);
        if (Math.abs(e - t.shown) > 0.01 || (e === 0 && t.shown !== 0))
          t.el.style.opacity = String((t.shown = e));
        if (!e) continue;
        const [x, y] = t.fixed
          ? project(i, t.fixed[0] * c + t.fixed[2] * s, t.fixed[1], t.fixed[2] * c - t.fixed[0] * s)
          : project(i, P[t.at * 3] + t.dx * c, P[t.at * 3 + 1] + t.dy, P[t.at * 3 + 2] - t.dx * s);
        t.el.style.transform = `translate(${clamp(x, 48, W - 48).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
        t.el.toggleAttribute("data-lit", !!lit && (STEP_OF[t.el.textContent!] ?? t.el.textContent) === lit);
      }
      if (i === SKILLS && Math.abs(gap) < 0.3) {
        for (let q = 0; q < shelfY.length; q++) shelfPx[q] = project(i, 0, shelfY[q], 0)[1];
        o.onShelves(shelfPx, project(i, -9.2, 0, 0)[0], project(i, 9.7, 0, 0)[0]);
      }
    }
    for (let q = extraPulses.length - 1; q >= 0; q--)
      if ((extraPulses[q].at += dt * 420) > extraPulses[q].to) extraPulses.splice(q, 1);
    renderer.render(scene, camera);
  };

  /* ---- hands ---- */
  const pick = (px: number, py: number) => {
    const i = near(),
      P = ropes[i].tube.points,
      n = ropes[i].drawing.n;
    let best = -1,
      gap = touch ? 34 : 24;
    for (let k = 0; k < n; k += 3) {
      const [x, y] = project(i, P[k * 3], P[k * 3 + 1], P[k * 3 + 2]),
        g = Math.hypot(x - px, y - py);
      if (g < gap) [best, gap] = [k, g];
    }
    return best;
  };
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const note = (u: number, gain = 0.22) => {
    const hz = 196 * 2 ** (SCALE[clamp(Math.floor(u * SCALE.length), 0, SCALE.length - 1)] / 12);
    o.sound.tone(hz, { type: "triangle", dur: 1.1, gain });
    o.sound.tone(hz * 2.01, { type: "sine", dur: 0.5, gain: gain * 0.4 });
  };
  const pluck = (at: number, power = 1) => {
    const r = ropes[near()],
      n = r.drawing.n;
    r.pluck(at, 0, 13 * power, 9 * power);
    note((at / n - 0.15) / 0.7);
  };
  let grab: { id: number; at: number; x: number; y: number; moved: boolean; unit: number } | null = null;
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const down = (e: PointerEvent) => {
    if (e.button || grab) return;
    const [x, y] = local(e),
      at = pick(x, y);
    grab = {
      id: e.pointerId,
      at,
      x,
      y,
      moved: false,
      unit: (2 * view[near()].d * Math.tan(((FOV / 2) * Math.PI) / 180)) / H,
    };
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      /* the finger may already be gone */
    }
    if (at >= 0) o.onCursor("grabbing");
  };
  const move = (e: PointerEvent) => {
    const [x, y] = local(e);
    // two plain assignments: the production minifier turns a destructuring one into "[0,0]=…", which does not parse
    if (e.pointerType === "mouse") {
      mouse.x = (x / W) * 2 - 1;
      mouse.y = (y / H) * 2 - 1;
    }
    if (!grab) {
      if (e.pointerType !== "mouse") return;
      hover = pick(x, y);
      return o.onCursor(hover >= 0 ? "grab" : "");
    }
    if (e.pointerId !== grab.id) return;
    const dx = x - grab.x,
      dy = y - grab.y;
    if (Math.hypot(dx, dy) > 6) grab.moved = true;
    if (!grab.moved) return;
    if (grab.at < 0 && near() === 0 && e.type !== "pointercancel") {
      addPoint(x, y);
      if (stroke.length > 1) showTrail();
    } else if (grab.at >= 0)
      ropes[near()].hold(grab.at, clamp(dx * grab.unit, -5, 5), clamp(-dy * grab.unit, -5, 5), 0.6);
    else turnGoal = clamp((dx / W) * 3.4, -2.6, 2.6) || 1e-4;
  };
  const up = (e: PointerEvent) => {
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab;
    grab = null;
    turnGoal = 0;
    if (g.at < 0 && stroke.length) {
      if (e.type === "pointerup") followStroke();
      trail.mesh.visible = false;
      stroke.length = 0;
    }
    if (ropes[near()].holding) {
      ropes.forEach((r) => r.release());
      note((g.at / ropes[near()].drawing.n - 0.15) / 0.7, 0.3);
    } else if (e.type === "pointerup" && !g.moved && g.at >= 0) pluck(g.at);
    hover = -1;
    o.onCursor("");
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("lostpointercapture", up);

  /* on the first stop a stroke across the empty wall is a drawing: the line follows it once, then writes the name again */
  const trail = new Tube(1, 160, 10, lacquer),
    stroke: P[] = [],
    name = { d: ropes[0].drawing, r: SHAPES[0].r };
  trail.colour.set(STOPS[0].line);
  trail.mesh.visible = false;
  groups[0].add(trail.mesh);
  let backAt = 0;
  const showTrail = () => {
    const line = through(stroke, 4),
      m = trail.n;
    for (let i = 0; i < m; i++) {
      const f = (i / (m - 1)) * (line.length - 1),
        q = line[Math.floor(f)],
        w = line[Math.min(line.length - 1, Math.floor(f) + 1)],
        k = f % 1;
      trail.points.set([lerp(q[0], w[0], k), lerp(q[1], w[1], k), 1.6], i * 3);
      trail.radius[i] = 0.24 * Math.min(1, Math.sqrt(Math.min(i, m - 1 - i) / 3 + 0.02));
    }
    trail.update();
    trail.mesh.visible = true;
  };
  const addPoint = (px: number, py: number) => {
    const u = grab!.unit,
      [cx, cy] = project(0, 0, SHAPES[0].y, 0),
      q: P = [(px - cx) * u, SHAPES[0].y - (py - cy) * u],
      last = stroke[stroke.length - 1];
    if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 0.35) stroke.push(q);
  };
  const followStroke = () => {
    trail.mesh.visible = false;
    if (stroke.length < 6) return;
    const pen = new Pen(),
      a = stroke[0],
      b = stroke[stroke.length - 1],
      left = a[0] <= b[0];
    pen
      .line([-SPACING / 2, LEAD_Y])
      .curve(
        [-15, LEAD_Y],
        [left ? a[0] - 2.5 : -9, LEAD_Y],
        ...stroke,
        [left ? b[0] + 2.5 : 9, LEAD_Y],
        [14, LEAD_Y],
      );
    leadOut(pen);
    SHAPES[0].r = 0.34;
    ropes[0].redraw(pen.finish(name.d.n, 0.3, 0.7));
    start = 0;
    backAt = time + 6;
    [0, 3, 6, 8, 10].forEach((k, j) => setTimeout(() => note((k + 0.5) / 11, 0.16), j * 260));
  };
  const writeName = () => {
    SHAPES[0].r = name.r;
    ropes[0].redraw(name.d, SHAPES[0].dots);
    start = 0;
  };

  camera.position.set(0, 0, 60);
  groups.forEach((g) => (g.visible = true));
  await warmUp(renderer, scene, camera);

  return {
    frame,
    resize,
    fit,
    /** Run the system at a stop from the start. */
    play(i: number) {
      const r = runs[i];
      r.f = 0.0001;
      r.n++;
      [0, 2, 4, 5, 7].forEach((k, j) => setTimeout(() => note((k + 1) / 11, 0.14), j * 150));
      if (!SHAPES[i].move && i !== TICKETS && i !== COPY)
        ropes[i].strum(
          Math.round(ropes[i].drawing.n * 0.22),
          Math.round(ropes[i].drawing.n * 0.8),
          3.5,
          0.95,
        );
    },
    /** A pulse along one shelf of the skills. */
    shelf(row: number, u: number) {
      const r = ropes[SKILLS],
        n = r.drawing.n,
        x = lerp(-9.7, 9.7, u);
      let best = 0,
        gap = 1e9;
      for (let k = 0; k < n; k++) {
        const g = Math.abs(r.drawing.pos[k * 3 + 1] - shelfY[row]) * 4 + Math.abs(r.drawing.pos[k * 3] - x);
        if (g < gap) [best, gap] = [k, g];
      }
      r.pluck(best, 0, 6, 9, 18);
      extraPulses.push({ i: SKILLS, at: best, to: best + 260 });
      note((row * 2 + u * 2) / 11);
    },
    /** The line writes any word on the first stop. */
    write(text: string) {
      const letters = [...text]
        .filter((c) => canWrite(c) || canWrite(c.toLowerCase()) || c === " ")
        .join("")
        .slice(0, 12);
      if (!letters.trim()) return false;
      const probe = word(letters, 1),
        size = Math.min(3.05, (SHAPES[0].w - 1.4) / probe.width),
        w = word(letters, size),
        y = -0.85 * size;
      const lift = ([a, b]: P): P => [a, b + y],
        pen = new Pen(),
        first = lift(w.path[0]),
        end = lift(w.path[w.path.length - 1]);
      leadIn(pen);
      pen.curve([Math.min(first[0] - 1.6, -7), LEAD_Y], first).line(...w.path.map(lift));
      pen.curve([end[0] + 0.9, end[1] + 0.3], [Math.max(end[0] + 3, 7), LEAD_Y]);
      leadOut(pen);
      const thick = clamp(size * 0.165, 0.2, 0.5);
      SHAPES[0].r = thick;
      ropes[0].redraw(
        pen.finish(ropes[0].drawing.n, 0.09 * size, thick * 2.15),
        w.dots.map(([a, b]): Dot => [a, b + y]),
      );
      start = 0;
      backAt = 0;
      return true;
    },
    pluckAnywhere() {
      const n = ropes[near()].drawing.n;
      pluck(Math.round(n * (0.35 + Math.random() * 0.35)));
    },
    dispose() {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("lostpointercapture", up);
      o.labels.replaceChildren();
      ropes.forEach((r) => r.dispose());
      trail.dispose();
      scene.traverse((q) => {
        const m = q as THREE.Mesh;
        m.geometry?.dispose();
        for (const x of [m.material].flat() as THREE.MeshStandardMaterial[]) {
          x?.map?.dispose();
          x?.dispose();
        }
      });
      sun.shadow.dispose();
      env.dispose();
      renderer.dispose();
    },
  };
}
