/* Projects: each opened key holds a different machine, and each machine runs the steps of PROJECT_FLOW. */
import * as THREE from "three";
import { project } from "../../_shared/content";
import { clamp, damp, lerp, smooth, span } from "../../_shared/kit";
import { C, rr } from "./kit3d";
import { Flow, Spring, back, type SceneDef, type Stage } from "./stage";

/** Field Ops: a huge key with its lid open. Inside lie the original data files; messages become rows in them. */
export function fieldops(s: Stage): SceneDef {
  const { M, mesh, box, cap, group, key, sign, bubble, picture, write, lettering, slab } = s.kit,
    flow = new Flow(5, 1.15);
  s.deck(15, 6.6, M.mint, 0.8, 0.5);
  // the opened key
  const well = s.part(0.6, 0, 0.2, 2);
  mesh(box(5.6, 0.3, 4.6, 0.14), M.plum, well, 0, 0.16, 0);
  for (const [x, z, w, d] of [
    [0, 2.2, 5.6, 0.34],
    [0, -2.2, 5.6, 0.34],
    [2.65, 0, 0.34, 4.6],
    [-2.65, 0, 0.34, 4.6],
  ])
    mesh(box(w, 0.95, d, 0.14), M.sun, well, x, 0.5, z);
  const hinge = group(well, 0, 0.95, -2.3),
    lid = mesh(cap(5.6, 4.4, 1.1), M.cream, hinge, 0, 0, 2.2);
  // the inside of the lid faces the visitor, so that is where the name stands
  mesh(
    box(5, 0.3, 3.8, 0.12),
    s.kit.mat("#ffd884", 0.6, { emissive: "#ffae42", emissiveIntensity: 0.42 }),
    lid,
    0,
    0.12,
    0,
  );
  const name = lettering(["Field", "Ops"], 4.4, 3.4, C.plum, 0.86);
  name.rotation.x = Math.PI / 2;
  name.position.y = -0.04;
  lid.add(name);
  // the data files: rows of a table made of small keys
  const ROW = 6,
    COL = 5,
    grid = new THREE.InstancedMesh(cap(0.92, 0.6, 0.4), s.kit.mat("#ffffff"), ROW * COL),
    m4 = new THREE.Matrix4(),
    col = new THREE.Color();
  grid.castShadow = grid.receiveShadow = true;
  grid.frustumCulled = false;
  well.add(grid);
  sign("DBF files", well, [0.4, 0.05, 2.75], { yaw: s.yaw, pitch: -0.3, size: 0.46 });
  // where a message comes in, and who reads it
  const chat = s.part(-4.9, 0.55, 2, 1),
    talk = group(chat);
  talk.rotation.y = s.yaw;
  const talkBody = mesh(bubble(2.8, 1.35, 1), M.leaf, talk);
  const words = picture(2.6, 1.2, (c, W, H) =>
    write(c, "WhatsApp", W / 2, H / 2, 0.52, C.white, { max: W * 0.94 }),
  );
  words.position.set(0, 0.68, 0.34);
  talk.add(words);
  s.touch(talkBody, () => run());
  const agent = s.part(-3.6, 0, -0.9, 2),
    brain = key("", 1.9, 1.9, M.violet, C.plum, agent, [0, 0, 0], 0.9);
  const spark = mesh(
    slab(
      "spark",
      (q) => {
        q.moveTo(0, 0.75).quadraticCurveTo(0.12, 0.12, 0.75, 0).quadraticCurveTo(0.12, -0.12, 0, -0.75);
        q.quadraticCurveTo(-0.12, -0.12, -0.75, 0).quadraticCurveTo(-0.12, 0.12, 0, 0.75);
      },
      0.14,
      0.05,
    ),
    M.sun,
    agent,
    0,
    1.75,
    0,
  );
  sign("Gemini agent", agent, [-0.1, 2.75, 0.2], { yaw: s.yaw, size: 0.45 });
  // the screens that follow along
  const screens = s.part(5.55, 0, 0.3, 4);
  screens.rotation.y = s.yaw * 0.8;
  screens.scale.setScalar(1.18);
  mesh(box(3.1, 2.2, 0.2, 0.14), M.plum, screens, 0, 1.5, -0.8);
  mesh(box(1.1, 0.4, 0.5, 0.1), M.plum, screens, 0, 0.2, -0.8);
  mesh(box(1.25, 2.3, 0.2, 0.16), M.white, screens, 0.75, 1.2, 0.75);
  const table = (c: CanvasRenderingContext2D, W: number, H: number, fresh: boolean, head: string) => {
    rr(c, 0, 0, W, H, 0.1, C.white);
    rr(c, 0, 0, W, 0.5, 0.1, C.violet);
    write(c, head, W / 2, 0.28, 0.4, C.plum, { max: W * 0.92 });
    for (let i = 0; i < 4; i++)
      rr(c, 0.12, 0.64 + i * 0.33, W - 0.24, 0.22, 0.05, fresh && i === 1 ? C.coral : C.lilac);
  };
  const web = picture(2.85, 1.95, (c, W, H) => table(c, W, H, false, "Web")),
    mob = picture(1.05, 2.05, (c, W, H) => table(c, W, H, false, "Mobile"));
  web.position.set(0, 1.5, -0.69);
  mob.position.set(0.75, 1.2, 0.86);
  screens.add(web, mob);
  // the desktop software, which never notices
  const erp = s.part(-5.3, 0, -2.5, 5);
  erp.scale.setScalar(1.4);
  mesh(box(2.2, 1.6, 0.2, 0.1), M.plum, erp, -0.4, 2.25, 0);
  mesh(box(0.9, 1.5, 0.5, 0.1), M.violet, erp, -0.4, 0.75, 0);
  const old = picture(2, 1.4, (c, W, H) => {
    rr(c, 0, 0, W, H, 0.06, C.cream);
    write(c, "Desktop ERP", W / 2, 0.3, 0.34, C.plum, { max: W * 0.94 });
    for (let i = 0; i < 3; i++) rr(c, 0.14, 0.58 + i * 0.27, W - 0.28, 0.16, 0.02, C.sun);
  });
  old.position.set(-0.4, 2.25, 0.11);
  erp.add(old);
  const note = group(s.root);
  mesh(box(1.1, 0.75, 0.14, 0.12), M.coral, note);
  for (let i = 0; i < 2; i++) mesh(box(0.7, 0.09, 0.05, 0.02), M.cream, note, 0, 0.13 - i * 0.24, 0.09);
  let row = 2,
    seen = -9,
    pop = 0;
  const lit = new Float32Array(ROW).fill(0);
  const run = () => {
    row = (row + 2) % ROW;
    seen = -9;
    flow.start();
    s.host.chime([660, 880], 0.09);
  };
  const A = new THREE.Vector3(-4.9, 2.1, 2.3),
    B = new THREE.Vector3(-3.6, 1.7, -0.4),
    D = new THREE.Vector3(),
    E = new THREE.Vector3(5.4, 1.9, 0.6);
  return {
    foot: [15.6, 7.4],
    land: (dx, dz) => (dz < -3.6 ? 0.6 + (Math.round(dz) & 1 ? 0.55 : 0) : 0),
    flow,
    run,
    frame(dt, t, on, calm) {
      const u = flow.u,
        k = flow.step;
      if (k !== seen) {
        const fresh = k === 4 || k < 0;
        web.redraw((c, W, H) => table(c, W, H, fresh, "Web"));
        mob.redraw((c, W, H) => table(c, W, H, fresh, "Mobile"));
        if (flow.running && seen !== -9) s.host.click(0.8 + k * 0.12);
        seen = k;
      }
      hinge.rotation.x = -lerp(0, 1.28, back(clamp((on - 0.72) / 0.28))) + calm * Math.sin(t) * 0.015;
      talk.position.y = calm * Math.sin(t * 1.3) * 0.06;
      talk.scale.setScalar(1 + 0.14 * Math.sin(clamp(u * 1.6) * Math.PI));
      spark.rotation.y = t * 0.8 * calm + flow.at(1, 1) * Math.PI * 2;
      brain.position.y = -0.12 * Math.sin(clamp(u - 1) * Math.PI);
      D.set(0.6, 1.1, 0.2 + (row - 2.5) * 0.68);
      const a = smooth(span(u, 0.35, 1.1)),
        b = smooth(span(u, 1.7, 2.5)),
        e = smooth(span(u, 3.5, 4.2));
      if (e > 0) note.position.lerpVectors(D, E, e);
      else if (b > 0) note.position.lerpVectors(B, D, b);
      else note.position.lerpVectors(A, B, a);
      note.position.y +=
        Math.sin((e || b || a) * Math.PI) * 1.4 + Math.sin(clamp(u - 1.1, 0, 0.6) * 5) * 0.12;
      note.rotation.set(-0.5 * b, s.yaw, 0);
      note.visible = flow.running && u > 0.3 && e < 0.98 && !(b > 0.98 && e < 0.02) && on > 0.9;
      pop = clamp((u - 2.45) / 0.6);
      for (let r = 0; r < ROW; r++) {
        lit[r] = damp(lit[r], r === row && u > 2.45 ? 1 : 0, 9, dt || 1);
        for (let c = 0; c < COL; c++) {
          const i = r * COL + c,
            up = r === row ? Math.sin(clamp(pop * 1.6 - c * 0.12) * Math.PI) * 0.55 + lit[r] * 0.16 : 0;
          grid.setMatrixAt(i, m4.makeTranslation((c - 2) * 0.98, 0.32 + up, (r - 2.5) * 0.68));
          grid.setColorAt(i, col.set(c ? C.cream : C.mint).lerp(CORAL, lit[r]));
        }
      }
      grid.instanceMatrix.needsUpdate = true;
      grid.instanceColor!.needsUpdate = true;
    },
  };
}
const CORAL = new THREE.Color(C.coral);

/** EHR: what the closed web app sends is read, wrapped, and then books an appointment without a single screen. */
export function ehr(s: Stage): SceneDef {
  const { M, mesh, box, cyl, ball, cap, group, sign, picture, write } = s.kit,
    flow = new Flow(5, 1.15);
  s.deck(14.6, 5.4, M.coral, 0.8, 0.5);
  // the web app, closed to anyone without a browser
  const app = s.part(-4.9, 0, -0.9, 1);
  app.rotation.y = s.yaw + 0.25;
  mesh(box(4.4, 3.5, 0.26, 0.18), M.plum, app, 0, 1.95, 0);
  const form = picture(4.1, 3.2, (c, W, H) => {
    rr(c, 0, 0, W, H, 0.12, C.white);
    rr(c, 0, 0, W, 0.56, 0.12, C.lilac);
    write(c, "eClinicalWorks", W / 2, 0.31, 0.36, C.plum, { max: W * 0.8 });
    for (let i = 0; i < 3; i++) {
      rr(c, 0.3, 0.84 + i * 0.62, 1, 0.24, 0.06, C.lilac);
      rr(c, 1.45, 0.78 + i * 0.62, 2.3, 0.36, 0.08, "#efe8f7");
    }
    rr(c, 2.35, 2.66, 1.4, 0.38, 0.1, C.violet);
  });
  form.position.set(0, 1.95, 0.15);
  app.add(form);
  const lock = group(app, 0, 0.55, 0.42);
  mesh(box(1.15, 0.9, 0.4, 0.14), M.sun, lock, 0, 0.35, 0);
  mesh(
    s.kit.geo("shackle", () => new THREE.TorusGeometry(0.36, 0.09, 12, 28, Math.PI)),
    M.steel,
    lock,
    0,
    0.8,
    0,
  );
  mesh(box(0.14, 0.3, 0.06, 0.03), M.plum, lock, 0, 0.36, 0.2);
  // the wire: the only documentation there was
  const line = s.part(-0.8, 0, 1.5, 2);
  mesh(box(8.4, 0.16, 0.5, 0.07), M.plum, line, 0, 0.1, 0);
  const hex = ["7b", "22", "61", "70", "69"],
    plain = ["{", "who", ":", "day", "}"];
  const packets = hex.map((h, i) => {
    const g = group(s.root),
      a = mesh(box(0.86, 0.86, 0.86, 0.14), i % 2 ? M.violet : M.mint, g, 0, 0.43, 0);
    const back1 = picture(0.76, 0.76, (c, W, H) => write(c, h, W / 2, H / 2, 0.5, C.plum)),
      front = picture(0.76, 0.76, (c, W, H) =>
        write(c, plain[i], W / 2, H / 2, 0.5, C.plum, { max: W * 0.98 }),
      );
    back1.position.set(0, 0.43, 0.44);
    front.position.set(0, 0.87, 0);
    front.rotation.x = -Math.PI / 2;
    const spin = group(g, 0, 0.43, 0);
    a.position.y = 0;
    back1.position.y = 0;
    front.position.y = 0.44;
    spin.add(a, back1, front);
    return { g, spin };
  });
  // the wrapper: one key that does the talking
  const wrap = s.part(0.7, 0, 1.4, 3),
    tunnel = group(wrap);
  mesh(cap(2.5, 2.4, 0.7), M.sun, tunnel, 0, 1.35, 0);
  for (const z of [-0.95, 0.95]) mesh(box(2.3, 1.4, 0.3, 0.1), M.sun, tunnel, 0, 0.72, z);
  sign("API wrapper", tunnel, [0, 2.05, 0.2], { yaw: s.yaw, size: 0.46 });
  const thump = new Spring(230, 11);
  // the calendar the appointment lands in
  const cal = s.part(4.8, 0, -0.5, 4);
  cal.rotation.y = s.yaw * 0.7 - 0.2;
  const leaf = group(cal, 0, 0.1, 0);
  leaf.rotation.x = -0.16;
  mesh(box(4.6, 4.5, 0.36, 0.24), M.white, leaf, 0, 2.3, 0);
  mesh(box(4.62, 0.95, 0.42, 0.2), M.plum, leaf, 0, 4.1, 0);
  const title = picture(3.8, 0.7, (c, W, H) =>
    write(c, "Appointments", W / 2, H / 2, 0.52, C.cream, { max: W }),
  );
  title.position.set(0, 4.08, 0.23);
  leaf.add(title);
  for (const x of [-1.4, 1.4]) mesh(cyl(0.12, 0.6, 14), M.steel, leaf, x, 4.62, 0);
  const DAYS = 20,
    days = new THREE.InstancedMesh(cap(0.76, 0.76, 0.3), s.kit.mat("#ffffff"), DAYS),
    m4 = new THREE.Matrix4(),
    turn = new THREE.Matrix4().makeRotationX(Math.PI / 2),
    col = new THREE.Color(),
    mint = new THREE.Color("#cdeedd"),
    hot = new THREE.Color(C.coral);
  days.castShadow = days.receiveShadow = true;
  days.frustumCulled = false;
  leaf.add(days);
  const tick = picture(0.6, 0.6, (c) => {
    c.strokeStyle = C.white;
    c.lineWidth = 0.11;
    c.lineCap = c.lineJoin = "round";
    c.beginPath();
    c.moveTo(0.12, 0.32);
    c.lineTo(0.26, 0.45);
    c.lineTo(0.48, 0.16);
    c.stroke();
  });
  leaf.add(tick);
  // the patient, made by a call
  const who = group(s.root);
  mesh(box(1.7, 1.15, 0.16, 0.14), M.mint, who);
  mesh(ball(0.2), M.plum, who, -0.48, 0.16, 0.14);
  mesh(box(0.56, 0.3, 0.16, 0.12), M.plum, who, -0.48, -0.24, 0.14);
  for (const y of [0.2, -0.08])
    mesh(box(y > 0 ? 0.72 : 0.5, 0.12, 0.05, 0.02), M.plum, who, y > 0 ? 0.36 : 0.25, y, 0.1);
  const tag = sign("Patient", who, [0, 0.62, 0], { size: 0.4, bg: M.plum });
  let day = 7,
    last = -9;
  const run = () => {
    day = [7, 13, 3, 16, 11][(([7, 13, 3, 16, 11].indexOf(day) as number) + 1) % 5];
    last = -9;
    flow.start();
    s.host.click(0.8);
  };
  s.touch(tunnel.children[0], run);
  const slot = (i: number) => [((i % 5) - 2) * 0.86, 3.05 - ((i / 5) | 0) * 0.84] as const;
  const from = new THREE.Vector3(),
    to = new THREE.Vector3();
  return {
    foot: [15.2, 6.4],
    land: (dx, dz) => (dz < -3 ? (Math.round(dx) % 4 === 0 ? 1.7 : 0.4) : 0),
    flow,
    run,
    frame(dt, t, on, calm) {
      const u = flow.u,
        k = flow.step;
      if (k !== last) {
        if (flow.running && last !== -9 && k === 2) {
          thump.hit(-5);
          s.host.click(0.6);
        }
        if (flow.running && k === 4) s.host.chime([523, 659, 784], 0.08);
        last = k;
      }
      lock.rotation.z = Math.sin(t * 1.7) * 0.05 * calm;
      tunnel.position.y = clamp(thump.tick(dt), -0.35, 0.4);
      packets.forEach(({ g, spin }, i) => {
        // out of the app, along the wire, decoded, and into the wrapper
        const out = smooth(span(u, i * 0.09, 0.7 + i * 0.09)),
          go = smooth(span(u, 1.75 + (4 - i) * 0.1, 2.5 + (4 - i) * 0.1)),
          dec = smooth(span(u, 0.95 + i * 0.12, 1.35 + i * 0.12));
        const rest = -4.9 + i * 0.98;
        g.position.set(
          lerp(lerp(-5.4, rest, out), 0.7, go),
          0.18 + Math.sin(dec * Math.PI) * 0.7,
          lerp(-0.6, 1.5, out),
        );
        const idle = !flow.running;
        if (idle) g.position.set(rest, 0.18 + calm * Math.max(0, Math.sin(t * 2 - i * 0.7)) * 0.12, 1.5);
        spin.rotation.x = idle ? Math.PI / 2 : dec * (Math.PI / 2);
        g.scale.setScalar(Math.max(0.001, idle ? 1 : out * (1 - go * 0.999)));
        g.visible = on > 0.9 && (idle || go < 0.97);
      });
      const made = flow.at(2.9, 0.5),
        fly = flow.at(4, 0.6),
        [dx, dy] = slot(day);
      from.set(0.9, 2.9 + made * 0.6, 1.5);
      to.set(4.8 + dx * 0.95, dy + 0.2, 0.2);
      who.position.lerpVectors(from, to, fly);
      who.position.y += Math.sin(fly * Math.PI) * 1.1;
      who.rotation.set(0, s.yaw + fly * 0.2, 0);
      who.scale.setScalar(Math.max(0.001, back(made) * (1 - fly * 0.75)));
      tag.visible = fly < 0.1;
      who.visible = flow.running && u > 2.9 && fly < 0.99 && on > 0.9;
      const hit = clamp((u - 4.45) / 0.5);
      for (let i = 0; i < DAYS; i++) {
        const [x, y] = slot(i),
          z = 0.17 + (i === day ? back(hit) * 0.22 : 0);
        m4.copy(turn).setPosition(x, y, z);
        days.setMatrixAt(i, m4);
        days.setColorAt(i, col.copy(mint).lerp(hot, i === day ? hit : 0));
      }
      days.instanceMatrix.needsUpdate = true;
      days.instanceColor!.needsUpdate = true;
      const [x, y] = slot(day);
      tick.position.set(x, y, 0.72);
      tick.visible = hit > 0.5;
    },
  };
}

/** Checkout: stock appears on the shelf, and five hundred parcels run down the ramp at the same time. */
export function ecommerce(s: Stage): SceneDef {
  const { M, mesh, box, cyl, group, sign, picture, write, geo } = s.kit,
    flow = new Flow(5, 0.95),
    p0 = project("ecommerce");
  // the ramp with its ten lanes
  const ramp = s.part(0.4, 0, 0, 1),
    tilt = group(ramp, 0, 1.7, 0);
  tilt.rotation.z = -0.2;
  mesh(box(10, 0.4, 6.4, 0.2), M.violet, tilt, 0, 0, 0);
  for (let i = 0; i <= 10; i++) mesh(box(9.6, 0.16, 0.07, 0.03), M.cream, tilt, 0, 0.24, (i - 5) * 0.6);
  mesh(box(1.2, 2.6, 5.6, 0.2), M.plum, ramp, -3.6, 1.2, 0);
  mesh(box(1.2, 1.2, 5.6, 0.2), M.plum, ramp, 2.4, 0.5, 0);
  const NP = 500,
    LANES = 10,
    pack = new THREE.InstancedMesh(box(0.34, 0.3, 0.42, 0.05), s.kit.mat("#ffffff"), NP),
    m4 = new THREE.Matrix4(),
    col = new THREE.Color();
  pack.castShadow = true;
  pack.frustumCulled = false;
  for (let i = 0; i < NP; i++)
    pack.setColorAt(i, col.set([C.coral, C.sun, C.mint, C.cream][(i * 7 + ((i / LANES) | 0)) % 4]));
  tilt.add(pack);
  // the shelf that is watched
  const shelf = s.part(-5.7, 0, -0.2, 2);
  shelf.rotation.y = s.yaw + 0.5;
  mesh(box(3, 4.8, 0.5, 0.2), M.cream, shelf, 0, 2.7, -0.4);
  for (const y of [1.15, 2.6]) mesh(box(2.8, 0.18, 1.2, 0.07), M.sun, shelf, 0, y, 0);
  const shirt = geo("shirt", () => {
    const q = new THREE.Shape();
    q.moveTo(-0.3, 0.55)
      .quadraticCurveTo(0, 0.35, 0.3, 0.55)
      .lineTo(0.72, 0.3)
      .lineTo(0.55, -0.02)
      .lineTo(0.36, 0.08);
    q.lineTo(0.36, -0.6)
      .lineTo(-0.36, -0.6)
      .lineTo(-0.36, 0.08)
      .lineTo(-0.55, -0.02)
      .lineTo(-0.72, 0.3)
      .lineTo(-0.3, 0.55);
    return new THREE.ExtrudeGeometry(q, {
      depth: 0.12,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 3,
      curveSegments: 8,
    });
  });
  const goods = [0, 1, 2, 3].map((i) =>
    mesh(
      shirt,
      [M.coral, M.mint, M.violet, M.sun][i],
      shelf,
      (i % 2 ? 1 : -1) * 0.72,
      i < 2 ? 1.9 : 3.35,
      0.15,
    ),
  );
  const flip = group(shelf, 0, 4.75, 0.1);
  mesh(box(2.9, 0.95, 0.2, 0.12), M.plum, flip);
  const face = (text: string, bg: string, ink: string) =>
    picture(2.7, 0.78, (c, W, H) => {
      rr(c, 0, 0, W, H, 0.12, bg);
      write(c, text, W / 2, H / 2, 0.5, ink);
    });
  const sold = face("Sold out", C.plum, C.cream),
    stock = face("In stock", C.coral, C.plum);
  sold.position.z = 0.115;
  stock.position.z = -0.115;
  stock.rotation.x = Math.PI;
  flip.add(sold, stock);
  // the bag that catches everything
  const bag = s.part(6.1, 0, 0, 3),
    sack = group(bag);
  sack.rotation.y = s.yaw * 0.6;
  for (const [x, z, w, d] of [
    [0, 1.5, 2.9, 0.18],
    [0, -1.5, 2.9, 0.18],
    [1.4, 0, 0.18, 3],
    [-1.4, 0, 0.18, 3],
  ])
    mesh(box(w, z || x > 0 ? 2.7 : 1.5, d, 0.07), M.coral, sack, x, z || x > 0 ? 1.35 : 0.75, z);
  mesh(box(2.7, 0.12, 2.8, 0.05), M.plum, sack, 0, 0.1, 0);
  for (const z of [1.52, -1.52]) {
    mesh(
      geo("handle", () => new THREE.TorusGeometry(0.6, 0.09, 10, 24, Math.PI)),
      M.plum,
      sack,
      0,
      2.65,
      z,
    );
  }
  const orders = picture(2.4, 1, (c, W, H) => write(c, "Orders", W / 2, H / 2, 0.72, C.plum));
  orders.position.set(0, 1.35, 1.6);
  sack.add(orders);
  const pile = [0, 1, 2, 3, 4, 5, 6].map((i) =>
    mesh(
      box(0.8, 0.62, 0.8, 0.08),
      [M.sun, M.mint, M.cream, M.violet][i % 4],
      sack,
      ((i * 3) % 3) * 0.8 - 0.75,
      0,
      ((i / 3) | 0) * 0.85 - 0.8,
    ),
  );
  pile.forEach((q, i) => (q.position.x = ((i % 3) - 1) * 0.84));
  // what each order takes
  const plaque = sign(`${p0.metric.value} ${"per order"}`, s.part(1.4, 0, -3.1, 4), [0, 3.1, 0], {
    yaw: s.yaw,
    size: 0.62,
    post: 0,
    bg: M.sun,
    ink: C.plum,
  });
  mesh(box(0.14, 3.3, 0.14, 0.04), M.steel, plaque, 0, -1.5, 0);
  sign("500+ at a time", s.part(0.6, 0, 3.75, 4), [0, 0, 0], { yaw: s.yaw, pitch: -0.35, size: 0.5 });
  let swing = 0;
  const thud = new Spring(180, 9);
  let last = -9;
  const run = () => {
    last = -9;
    flow.start();
  };
  s.touch(shelf.children[0], run);
  return {
    foot: [15.4, 9],
    // the keys fall away towards the bag, like the ramp itself
    land: (dx, dz) => (dz < -4.4 ? clamp(1.5 - (dx + 8) * 0.12, 0, 2.4) : 0),
    flow,
    run,
    frame(dt, t, on, calm) {
      const u = flow.u,
        k = flow.step;
      if (k !== last) {
        if (flow.running && k === 1) s.host.chime([784, 1046], 0.07);
        if (flow.running && k === 2) s.host.whoosh(true);
        if (flow.running && k === 3) thud.hit(6);
        last = k;
      }
      const open = !flow.running || u > 1;
      swing = damp(swing, open ? Math.PI : 0, 11, dt || 1);
      flip.rotation.x = swing + calm * Math.sin(t * 1.8) * 0.03;
      goods.forEach((g, i) => {
        const r = open ? back(clamp(flow.running ? (u - 1 - i * 0.08) / 0.4 : 1)) : 0;
        g.scale.setScalar(Math.max(0.001, r));
        g.rotation.y = calm * Math.sin(t * 1.1 + i) * 0.12;
      });
      // all lanes start together; the whole crowd is through in under two seconds
      for (let i = 0; i < NP; i++) {
        const lane = i % LANES,
          n = (i / LANES) | 0;
        let x = -4.6 + (n / 50) * 8.9;
        if (flow.running) {
          const start = 1.55 + (50 - n) * 0.012 + ((lane * 7) % 5) * 0.02,
            r = span(u, start, start + 1.35);
          x = u < 1.2 ? 99 : lerp(-4.9 - (50 - n) * 0.02, 5.2, r * r);
          if (x < -4.7) x = 99;
        } else x = (((((n / 50) * 9.4 + t * 0.55 * calm) % 9.4) + 9.4) % 9.4) - 4.7;
        const vis = x < 4.95 && (flow.running || (i * 13) % 5 < 2);
        m4.makeScale(vis ? 1 : 0, vis ? 1 : 0, vis ? 1 : 0);
        m4.setPosition(vis ? x : 0, 0.37, (lane - 4.5) * 0.6);
        pack.setMatrixAt(i, m4);
      }
      pack.instanceMatrix.needsUpdate = true;
      pack.visible = on > 0.85;
      const full = flow.running ? smooth(span(u, 2.3, 3.6)) : 1;
      pile.forEach((q, i) => {
        q.position.y = 0.4 + full * (1.55 + (i % 2) * 0.22) - (1 - full) * 0.1;
        q.rotation.y = i * 0.7;
      });
      sack.scale.y = 1 + clamp(thud.tick(dt), -0.25, 0.25) * 0.5;
    },
  };
}

/** Ticketing: fifty browser windows on the terraces of a stadium, all pressed by one key. */
export function ticketing(s: Stage): SceneDef {
  const { M, mesh, box, cap, group, key, sign, picture, write } = s.kit,
    flow = new Flow(5, 0.95);
  const NS = 50,
    TIERS = 5,
    PER = 10;
  // the terraces
  const seats: { x: number; y: number; z: number; a: number; n: number }[] = [];
  for (let r = 0; r < TIERS; r++) {
    const p = s.part(0, 0, 1.6, 1 + r),
      R = 4.3 + r * 1.15,
      high = 0.35 + r * 0.72;
    for (let i = 0; i < PER; i++) {
      const a = ((i - (PER - 1) / 2) / PER) * 2.75;
      const step = mesh(
        box(((R + 0.55) * 2.75) / PER + 0.06, high, 1.2, 0.08),
        r % 2 ? M.violet : M.deep,
        p,
        Math.sin(a) * R,
        high / 2,
        -Math.cos(a) * R,
      );
      step.rotation.y = -a;
      seats.push({ x: Math.sin(a) * R, y: high, z: 1.6 - Math.cos(a) * R, a, n: seats.length });
    }
  }
  const wins = new THREE.InstancedMesh(box(1.02, 0.8, 0.16, 0.08), s.kit.mat("#ffffff"), NS),
    bars = new THREE.InstancedMesh(box(0.9, 0.15, 0.06, 0.03), M.plum, NS),
    m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    one = new THREE.Vector3(1, 1, 1),
    at = new THREE.Vector3(),
    eul = new THREE.Euler(0, 0, 0, "YXZ"),
    col = new THREE.Color(),
    idleC = new THREE.Color(C.cream),
    hot = new THREE.Color(C.coral),
    done = new THREE.Color(C.mint);
  for (const m of [wins, bars]) {
    m.castShadow = true;
    m.frustumCulled = false;
  }
  s.root.add(wins, bars);
  // the one place that starts everything
  const desk = s.part(0, 0, 1.55, 0);
  mesh(box(6.4, 0.55, 2.7, 0.24), M.mint, desk, 0, 0.27, 0);
  const push = new Spring(300, 13),
    big = key("Controller", 5, 1.9, M.coral, C.plum, desk, [0, 0.5, 0], 1, 0.72);
  s.touch(big.body, () => run());
  // the monitor
  const mon = s.part(0, 0, -4.6, 7);
  for (const x of [-2.5, 2.5]) mesh(box(0.24, 5.4, 0.24, 0.06), M.steel, mon, x, 2.7, 0);
  mesh(box(7, 2.7, 0.3, 0.2), M.plum, mon, 0, 6, 0);
  const view = picture(6.6, 2.35, () => {}, 150);
  view.position.set(0, 6, 0.17);
  mon.add(view);
  const draw = (n: number, k: number) =>
    view.redraw((c, W, H) => {
      rr(c, 0, 0, W, H, 0.1, C.white);
      write(c, "50 sessions", 0.25, 0.4, 0.5, C.plum, { align: "left" });
      write(
        c,
        ["Ready", "Open", "In queue", "Timing", "Seats"][k < 0 ? 4 : k],
        W - 0.25,
        0.4,
        0.44,
        "#b23a26",
        { align: "right" },
      );
      for (let i = 0; i < NS; i++)
        rr(
          c,
          0.25 + (i % 25) * 0.247,
          0.85 + ((i / 25) | 0) * 0.68,
          0.2,
          0.56,
          0.05,
          i < n ? C.leaf : k >= 1 ? C.coral : C.lilac,
        );
    });
  // the crowd that arrives in the same second
  const FILE = 32,
    CROWD = FILE * 9,
    crowd = new THREE.InstancedMesh(s.kit.cap(0.36, 0.36, 0.36), s.kit.mat("#ffffff"), CROWD);
  crowd.frustumCulled = false;
  crowd.castShadow = true;
  for (let i = 0; i < CROWD; i++)
    crowd.setColorAt(i, col.set([C.sun, C.cream, C.violet, C.mint][(i * 11) % 4]));
  s.root.add(crowd);
  sign("1M+ in the queue", s.part(-4.6, 0, 4.3, 6), [0, 0, 0], {
    yaw: s.yaw,
    pitch: -0.2,
    size: 0.52,
    post: 0.75,
    bg: M.sun,
    ink: C.plum,
  });
  let last = -9,
    seen = -1;
  const run = () => {
    last = -9;
    seen = -1;
    flow.start();
    push.hit(-15);
    s.host.click(0.55);
  };
  return {
    foot: [16.8, 12],
    // every key around the stadium goes down in the same moment
    land: (dx, dz) =>
      (dz < -5 ? 0.9 : 0) -
      (Math.hypot(dx, dz) > 6 ? 0.28 * Math.sin(clamp((flow.u - 0.6) * 1.4) * Math.PI) : 0),
    flow,
    run,
    frame(dt, t, on, calm) {
      const u = flow.u,
        k = flow.step;
      const got = flow.running ? Math.floor(span(u, 3.6, 4.9) * NS) : NS;
      if (k !== last || got !== seen) {
        if (flow.running && k !== last && k === 1) s.host.click(0.8);
        if (flow.running && k === 4 && k !== last) s.host.chime([523, 659, 784, 1046], 0.06);
        last = k;
        seen = got;
        draw(got, k);
      }
      big.position.y = 0.5 + clamp(push.tick(dt), -0.62, 0.3);
      const press = Math.sin(clamp((u - 0.75) / 0.5) * Math.PI), // all fifty, together
        wait = smooth(span(u, 1, 1.4));
      for (const w of seats) {
        const r = clamp(on * 1.9 - 0.75 - w.n * 0.003),
          mine = w.n < got ? 1 : 0,
          hop =
            flow.running && u > 2.8 && u < 3.8
              ? Math.max(0, Math.sin((u * 9 - (w.n % 10) * 0.35) * 1.4)) * 0.14
              : 0;
        eul.set(-0.3, -w.a, 0);
        q.setFromEuler(eul);
        at.set(
          w.x,
          w.y + 0.45 - press * 0.34 + hop + (mine ? 0.1 : 0) + calm * Math.sin(t * 1.4 + w.n) * 0.02,
          w.z,
        );
        one.setScalar(Math.max(0.001, back(r)));
        wins.setMatrixAt(w.n, m4.compose(at, q, one));
        wins.setColorAt(
          w.n,
          col
            .copy(idleC)
            .lerp(hot, wait)
            .lerp(done, flow.running ? mine : 1),
        );
        at.y += 0.26 * one.x;
        at.x -= Math.sin(w.a) * 0.09;
        at.z += Math.cos(w.a) * 0.09;
        bars.setMatrixAt(w.n, m4.compose(at, q, one));
      }
      wins.instanceMatrix.needsUpdate = bars.instanceMatrix.needsUpdate = true;
      wins.instanceColor!.needsUpdate = true;
      one.setScalar(1);
      // the queue pours in from the front and packs the floor
      const rush = flow.running ? smooth(span(u, 1.9, 2.9)) : 1;
      for (let i = 0; i < CROWD; i++) {
        const c = (i % FILE) - (FILE - 1) / 2,
          r = (i / FILE) | 0,
          x = c * 0.46 + Math.sin(i * 12.9) * 0.09,
          z = 1.75 + r * 0.44 + Math.sin(i * 7.7) * 0.07,
          late = clamp(rush * 1.5 - ((i * 7) % 13) / 26),
          blocked = Math.abs(x) < 3.5 && z < 3.1,
          s1 = blocked || on < 0.9 ? 0 : late > 0 ? 1 : 0;
        m4.makeScale(s1, s1, s1);
        m4.setPosition(
          x * (1 + (1 - late) * 0.6),
          0.02 + Math.abs(Math.sin(t * 5 + i)) * 0.16 * (flow.running ? 1 : calm * 0.4),
          z + (1 - late) * 7,
        );
        crowd.setMatrixAt(i, m4);
      }
      crowd.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Copy Trading: a trade lands in one block of the chain; its copies, each with their own share, land in the next. */
export function copytrading(s: Stage): SceneDef {
  const { M, mesh, box, cyl, cap, group, key, sign } = s.kit,
    flow = new Flow(4, 1.35),
    tag = s.kit.portrait ? 0.35 : 0.47; // signs grow on a phone, and here three of them stand close together
  s.deck(14.6, 5.9, M.cream, 0.8, 0.5);
  // the chain
  const BLOCKS = 6,
    GAP = 3.1,
    rail = s.part(0, 4.3, -1.1, 5),
    glass = s.kit.mat("#f4fff9", 0.15, {
      transparent: true,
      opacity: 0.32,
      envMapIntensity: 1,
      depthWrite: false,
    });
  const chain = Array.from({ length: BLOCKS }, (_, i) => {
    const g = group(rail);
    mesh(box(2.1, 2.1, 2.1, 0.2), glass, g).castShadow = false;
    for (const y of [-1, 1])
      for (const z of [-1, 1]) mesh(box(2.2, 0.14, 0.14, 0.05), i % 2 ? M.violet : M.mint, g, 0, y, z);
    for (const x of [-1.05, 1.05])
      for (const z of [-1, 1]) mesh(box(0.14, 2.1, 0.14, 0.05), i % 2 ? M.violet : M.mint, g, x, 0, z);
    mesh(box(1, 0.3, 0.3, 0.1), M.sun, g, 1.55, 0, 0);
    return g;
  });
  sign("Next block", s.part(GAP / 2 + 0.1, 0, -1.1, 6), [0, 5.75, 0.4], {
    yaw: s.yaw,
    size: tag,
    bg: M.mint,
    ink: C.plum,
  });
  sign("Block", s.part(-GAP / 2 + 0.1, 0, -1.1, 6), [0, 5.75, 0.4], {
    yaw: s.yaw,
    size: tag,
    bg: M.coral,
    ink: C.plum,
  });
  // the wallet that is followed
  const left = s.part(-4.5, 0, 0.9, 1),
    target = key(["Target", "wallet"], 3.4, 2.7, M.coral, C.plum, left, [0, 0, 0], 1, 0.8),
    push = new Spring(280, 12);
  s.touch(target.body, () => run());
  // the copiers, each with a share of its own
  const shares = [3, 1, 2];
  const copiers = shares.map((n, i) => {
    const p = s.part(0.9 + i * 2.35, 0, 0.9, 2 + i),
      k = key("", 2.15, 2.2, [M.mint, M.violet, M.sun][i], C.plum, p, [0, 0, 0], 0.8);
    // a phone has room for one sign, in front of the middle one
    if (!s.kit.portrait) sign(`Copier ${i + 1}`, p, [0.1, 0, 1.68], { yaw: s.yaw, pitch: -0.3, size: 0.39 });
    else if (i === 1) sign("Copiers", p, [0.6, 0, 1.75], { yaw: s.yaw, pitch: -0.3, size: 0.5 });
    const coins = Array.from({ length: n }, (_, c) =>
      mesh(cap(0.95, 0.95, 0.42), M.coral, k, 0, 0.75 + c * 0.42, -0.25),
    );
    return { k, coins, spr: new Spring(280, 12), n };
  });
  sign("Allocation", s.part(s.kit.portrait ? -1.1 : -1.5, 0.1, s.kit.portrait ? 0.3 : -0.4, 5), [0, 0, 0], {
    yaw: s.yaw,
    pitch: -0.35,
    size: tag,
  });
  // what the target did, taken apart
  const swap = group(s.root),
    halves = [-1, 1].map((q) => {
      const g = group(swap);
      mesh(cyl(0.62, 0.26, 36), q < 0 ? M.coral : M.sun, g).rotation.x = Math.PI / 2;
      return g;
    });
  const label = sign("Swap", swap, [0, -1.75, 0.9], { size: 0.44 });
  const drops = shares.map(() => {
    const g = group(s.root);
    mesh(cap(0.7, 0.7, 0.4), M.coral, g);
    return g;
  });
  let last = -9;
  const run = () => {
    last = -9;
    flow.start();
    push.hit(-11);
    s.host.click(0.7);
  };
  return {
    foot: [15.2, 7],
    // the keys on the right copy the ones on the left, one beat later
    land: (dx, dz, t) => {
      if (dz > -3) return 0;
      const late = dx > 0 ? 0.9 : 0;
      return (
        0.7 +
        0.7 * Math.max(0, Math.sin(Math.abs(Math.round(dx)) * 0.7 + Math.round(dz) * 0.5 - (t - late) * 1.3))
      );
    },
    flow,
    run,
    frame(dt, t, on, calm) {
      const u = flow.u,
        k = flow.step;
      if (k !== last) {
        if (flow.running && k === 1) s.host.click(1.2);
        if (flow.running && k === 3) {
          copiers.forEach((c, i) => setTimeout(() => c.spr.hit(-9), i * 30));
          s.host.chime([392, 494, 587], 0.03);
        }
        last = k;
      }
      target.position.y = clamp(push.tick(dt), -0.6, 0.3);
      // the chain moves on by one block while the copies are on their way
      const go = flow.running ? smooth(span(u, 0.1, 0.9)) : 0;
      chain.forEach((g, i) => {
        const x = (i - 2) * GAP - GAP / 2 + (1 - go) * (flow.running ? GAP : 0);
        g.position.set(x, calm * Math.sin(t * 1.1 + i * 0.8) * 0.08, 0);
        g.visible = Math.abs(x) < 7.6;
      });
      const up = flow.at(0.15, 0.75),
        cut = flow.at(1, 0.7);
      swap.position.set(
        lerp(-4.5, -GAP / 2, up),
        lerp(1.6, 4.3, up) + Math.sin(up * Math.PI) * 0.8,
        lerp(0.9, -1.1, up),
      );
      swap.rotation.y = s.yaw;
      halves.forEach((h, i) => {
        h.position.x = (i ? 1 : -1) * cut * 0.42;
        h.rotation.y = up * Math.PI * 2;
      });
      swap.visible = on > 0.9 && (up > 0.05 || !flow.running);
      label.scale.setScalar(Math.max(0.001, flow.running ? cut : 1));
      copiers.forEach((c, i) => {
        c.k.position.y = clamp(c.spr.tick(dt), -0.5, 0.3);
        c.coins.forEach((m, n) => {
          const r = flow.running ? back(clamp((u - 2 - n * 0.14 - i * 0.05) / 0.35)) : 1;
          m.scale.setScalar(Math.max(0.001, r));
        });
        const f = flow.at(2.75 + i * 0.05, 0.75),
          d = drops[i];
        d.position.set(
          lerp(0.9 + i * 2.35, GAP / 2 + (i - 1) * 0.62, f),
          lerp(1.6, 3.55 + (i === 1 ? 0.5 : 0), f) + Math.sin(f * Math.PI) * 1.2,
          lerp(0.7, -1.1 + 0.3 * (i - 1), f),
        );
        d.rotation.y = f * Math.PI * 2;
        d.scale.setScalar(0.65 + c.n * 0.17);
        d.visible = on > 0.9 && f > 0.02;
      });
    },
  };
}
