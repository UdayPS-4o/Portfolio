import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clamp, smooth } from "../../_shared/kit";
import { check } from "./desk";
import { TABS, drawPhone, type Tab } from "./screen";
import { canvas, lights, mesh, onPlane, std, type Ctx, type World } from "./util";

export function phone(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#e9a79a");
  lights(scene, {
    sky: "#ffffff",
    ground: "#ffd9b8",
    hemi: 1.45,
    sun: "#fff0d4",
    power: 2.1,
    pos: [-6, 6, 9],
    shadow: 7,
    soft: 8,
  });
  const ck = check();
  ck.wrapS = ck.wrapT = THREE.RepeatWrapping;
  ck.repeat.set(4.2, 4.2);
  const cl = mesh(
      new THREE.PlaneGeometry(30, 30, 60, 60),
      std("#ffffff", { map: ck, roughness: 1 }),
      0,
      0,
      0,
      false,
    ),
    cp = cl.geometry.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 0.9 + cp.getY(i) * 0.5) * 0.05 - 0.05);
  cl.geometry.computeVertexNormals();
  cl.rotation.z = 0.12;
  scene.add(cl);
  const W = 2.86,
    H = 5.72,
    body = new THREE.Group();
  scene.add(body);
  body.position.z = 0.35;
  body.add(
    mesh(
      new RoundedBoxGeometry(W + 0.28, H + 0.28, 0.42, 8, 0.2),
      std("#27324a", { roughness: 0.3, metalness: 0.45 }),
      0,
      0,
      0,
    ),
  );
  body.add(
    mesh(
      new RoundedBoxGeometry(W + 0.18, H + 0.18, 0.4, 8, 0.19),
      std("#12151f", { roughness: 0.2 }),
      0,
      0,
      0.025,
      false,
    ),
  );
  for (const [y, h] of [
    [1.5, 0.6],
    [0.7, 0.6],
  ])
    body.add(
      mesh(
        new RoundedBoxGeometry(0.08, h, 0.14, 3, 0.03),
        std("#d9a94a", { metalness: 0.6, roughness: 0.3 }),
        W / 2 + 0.15,
        y,
        0,
      ),
    );
  const c = document.createElement("canvas");
  c.width = 620;
  c.height = 1240;
  const g = c.getContext("2d")!,
    tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  const al = canvas(310, 620, (q) => {
    q.fillStyle = "#000";
    q.fillRect(0, 0, 310, 620);
    q.fillStyle = "#fff";
    q.beginPath();
    q.roundRect(1, 1, 308, 618, 26);
    q.fill();
  });
  const scr = mesh(
    new THREE.PlaneGeometry(W, H),
    new THREE.MeshBasicMaterial({ map: tx, alphaMap: al, transparent: true }),
    0,
    0,
    0.229,
    false,
  );
  body.add(scr);
  body.add(
    mesh(
      new THREE.CapsuleGeometry(0.075, 0.5, 6, 16).rotateZ(Math.PI / 2),
      std("#12151f", { roughness: 0.2 }),
      0,
      H / 2 - 0.22,
      0.2,
      false,
    ),
  );
  // cable, ticket stubs, earbuds, coin
  const curve = new THREE.CatmullRomCurve3(
    [
      [0, -3, 0.33],
      [0.1, -3.9, 0.3],
      [1.4, -4.6, 0.14],
      [3.4, -3.6, 0.12],
      [3.7, -1.9, 0.12],
      [5.2, -1.6, 0.12],
      [7, -3, 0.12],
      [10, -3, 0.12],
    ].map((p) => new THREE.Vector3(...(p as [number, number, number]))),
  );
  scene.add(mesh(new THREE.TubeGeometry(curve, 90, 0.085, 10), std("#fbf4e6", { roughness: 0.6 })));
  scene.add(
    mesh(
      new RoundedBoxGeometry(0.46, 0.62, 0.2, 4, 0.06),
      std("#fbf4e6", { roughness: 0.5 }),
      0,
      -3.24,
      0.33,
    ),
  );
  const stubs: { m: THREE.Mesh; v: number; a: number; vx: number; vy: number }[] = [];
  [
    ["Delhi", "#e8a02b", -3.2, 2.1, 0.35],
    ["Mumbai", "#2f7f86", -3.6, -1.2, -0.3],
    ["New York", "#c96f6f", 2.95, 1.75, -0.25],
    ["Dubai", "#27324a", 2.85, -0.55, 0.22],
  ].forEach(([n, col, x, y, a]) => {
    const t = canvas(420, 200, (q) => {
      q.fillStyle = col as string;
      q.fillRect(0, 0, 420, 200);
      q.fillStyle = "#fff6e0";
      q.font = `700 62px ${ctx.font}`;
      q.fillText(n as string, 30, 92);
      q.font = `500 32px ${ctx.font}`;
      q.fillText("Invite-only event", 32, 146);
      q.strokeStyle = "#fff6e0";
      q.lineWidth = 4;
      q.setLineDash([9, 9]);
      q.beginPath();
      q.moveTo(338, 0);
      q.lineTo(338, 200);
      q.stroke();
      q.setLineDash([]);
      for (let i = 0; i < 12; i++) q.fillRect(362, 24 + i * 13, 34, 3 + ((i * 7) % 7));
    });
    const e = std(col as string),
      m = mesh(
        new THREE.BoxGeometry(2.1, 1, 0.05),
        [e, e, e, e, std("#ffffff", { map: t, roughness: 0.8 }), e],
        x as number,
        y as number,
        0.06,
      );
    m.rotation.z = a as number;
    m.userData.city = n;
    scene.add(m);
    stubs.push({ m, v: 0, a: 0, vx: 0, vy: 0 });
  });
  let tab: Tab = "Events",
    city = "Mumbai",
    rx = 0,
    ry = 0,
    vx = 0,
    vy = 0,
    drag = false,
    press = 0,
    pv = 0,
    mt = 0,
    dirty = true,
    stub: (typeof stubs)[0] | null = null;
  const w = new THREE.Vector3(),
    of = new THREE.Vector3();
  const set = (t: Tab, cy = city) => {
    tab = t;
    city = cy;
    dirty = true;
    pv -= 2.4;
    ctx.sfx.pop();
    ctx.emit("phone", t);
  };
  return {
    scene,
    dist: 11.4,
    tilt: 0.42,
    yaw: 0.24,
    update(dt, t, rel) {
      mt += dt;
      if (dirty || (tab === "Map" && mt > 0.08)) {
        drawPhone(g, 620, 1240, ctx.font, tab, city, t);
        tx.needsUpdate = true;
        dirty = false;
        mt = 0;
      }
      const lock = smooth((Math.abs(rel) - 0.14) / 0.3);
      if (!drag) {
        vx += -rx * 90 * dt;
        vy += -ry * 90 * dt;
        vx *= Math.exp(-5 * dt);
        vy *= Math.exp(-5 * dt);
        rx += vx * dt;
        ry += vy * dt;
      }
      pv += -press * 260 * dt;
      pv *= Math.exp(-11 * dt);
      press += pv * dt;
      body.rotation.set(
        (rx + Math.sin(t * 0.6) * 0.02) * (1 - lock),
        (ry + Math.cos(t * 0.5) * 0.025) * (1 - lock),
        0,
      );
      body.position.z = 0.4 + press + (drag ? 0.25 : 0) + Math.abs(rx) * 1.2;
      for (const s of stubs) {
        s.a += ((s === stub ? 0.4 : 0) - s.a) * Math.min(1, dt * 12);
        if (s !== stub) {
          s.vx *= Math.exp(-4 * dt);
          s.vy *= Math.exp(-4 * dt);
          s.m.position.x = clamp(s.m.position.x + s.vx * dt, -5.4, 5.4);
          s.m.position.y = clamp(s.m.position.y + s.vy * dt, -3, 3.4);
        }
        s.m.position.z = 0.06 + s.a;
      }
    },
    probe: () => [
      { id: "screen", p: scr.localToWorld(new THREE.Vector3(0.7, 1.4, 0)), s: ry },
      { id: "tab", p: scr.localToWorld(new THREE.Vector3(1.05, -2.5, 0)), s: TABS.indexOf(tab) },
      ...stubs.map((a, i) => ({
        id: `stub:${i}`,
        p: a.m.position.clone(),
        s: a.m.position.x + a.m.position.y,
      })),
    ],
    hover(ray) {
      const h = ray.intersectObjects([scr, ...stubs.map((s) => s.m)])[0];
      return !h ? null : h.object === scr ? "pointer" : "grab";
    },
    down(ray) {
      const h = ray.intersectObjects([...body.children, ...stubs.map((s) => s.m)])[0];
      if (!h) return false;
      const s = stubs.find((q) => q.m === h.object);
      if (s) {
        stub = s;
        onPlane(ray, 0.4, w);
        of.copy(s.m.position).sub(w);
        ctx.sfx.tick();
        return true;
      }
      drag = true;
      const uv = ray.intersectObject(scr)[0]?.uv;
      pend = uv ? [uv.x, 1 - uv.y] : null;
      return true;
    },
    move(ray, dx, dy) {
      if (stub) {
        if (onPlane(ray, 0.4, w)) {
          stub.m.position.x = w.x + of.x;
          stub.m.position.y = w.y + of.y;
          stub.vx = dx * 0.4;
          stub.vy = -dy * 0.4;
          stub.m.rotation.z -= dx * 0.002;
        }
        return;
      }
      if (drag) {
        ry = clamp(ry + dx * 0.004, -0.6, 0.6);
        rx = clamp(rx + dy * 0.004, -0.5, 0.5);
        vx = vy = 0;
      }
    },
    up(m) {
      if (stub) {
        if (m < 6) set("Ticket", stub.m.userData.city);
        stub = null;
        ctx.sfx.thud();
      }
      if (drag && m < 6 && pend) {
        const [u, v] = pend;
        if (v > 0.87) set(TABS[clamp(Math.floor(u * 4), 0, 3)]);
        else if (tab === "Events" && v > 0.18)
          set(
            "Ticket",
            ["Delhi", "Mumbai", "New York", "Dubai"][clamp(Math.floor((v * 1240 - 226) / 218), 0, 3)],
          );
        else set(TABS[(TABS.indexOf(tab) + 1) % 4]);
      }
      drag = false;
      pend = null;
    },
    select(id) {
      if ((TABS as readonly string[]).includes(id)) set(id as Tab);
      else set("Ticket", id);
    },
  };
}
let pend: [number, number] | null = null;
