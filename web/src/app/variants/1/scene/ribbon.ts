import * as THREE from "three";
import { SKILLS } from "../../_shared/content";
import {
  INK,
  RED,
  TEAL,
  YELLOW,
  BLUE,
  box,
  clamp,
  damp,
  group,
  light,
  mesh,
  own,
  paint,
  sign,
  touchable,
  type Ctx,
  type World,
} from "./kit3d";

const COLORS = [RED, BLUE, TEAL, "#fff3dc", YELLOW],
  TEXT = ["#ffffff", "#ffffff", "#ffffff", INK, INK];
const LEN = 24,
  WIDE = 1.24,
  SEG = 110,
  PROFILE = 8,
  TALL = 0.66; // height of the lettering

/** Skills: inside the cable. Five wires, one for each group, and the names run along them as light. */
export function ribbon(ctx: Ctx): World {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#ffcf9e");
  const sun = light(scene, { sky: "#fffaf2", ground: "#e8a868", hemi: 1.6, power: 2.5, pos: [-4, 10, 5] });
  const floor = mesh(new THREE.PlaneGeometry(90, 90), own("#ffcf9e", { roughness: 0.9 }), 0, -1.3, 0, false);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const wires = SKILLS.map((g, i) => {
    const px = 110,
      c = document.createElement("canvas"),
      q = c.getContext("2d")!,
      font = `700 ${px * 0.6}px ${ctx.font}`;
    q.font = font;
    const gap = 150,
      widths = g.items.map((s) => q.measureText(s).width + gap),
      one = widths.reduce((a, b) => a + b, 0);
    // repeated until it is longer than what the window shows
    const min = (13.5 / TALL) * px,
      times = Math.max(1, Math.ceil(min / one));
    c.width = Math.min(8192, Math.round(one * times));
    c.height = px;
    q.fillStyle = COLORS[i];
    q.fillRect(0, 0, c.width, c.height);
    q.font = font;
    q.textBaseline = "middle";
    let x = 60;
    for (let k = 0; k < times; k++)
      g.items.forEach((s, n) => {
        q.fillStyle = TEXT[i];
        q.fillText(s, x, px * 0.54);
        // the spark between two names
        q.beginPath();
        q.roundRect(x + widths[n] - gap + 48, px * 0.44, 54, 16, 8);
        q.globalAlpha = 0.55;
        q.fill();
        q.globalAlpha = 1;
        x += widths[n];
      });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 16;
    const units = (c.width / px) * TALL;
    const pos = new Float32Array((SEG + 1) * (PROFILE + 1) * 3),
      uv = new Float32Array((SEG + 1) * (PROFILE + 1) * 2),
      idx: number[] = [];
    for (let a = 0; a <= SEG; a++)
      for (let b = 0; b <= PROFILE; b++) {
        const n = a * (PROFILE + 1) + b,
          v = b / PROFILE;
        uv[n * 2] = ((a / SEG) * LEN) / units;
        uv[n * 2 + 1] = (1 - v - 0.5) * (WIDE / TALL) + 0.5;
        if (a < SEG && b < PROFILE)
          idx.push(n, n + 1, n + PROFILE + 1, n + 1, n + PROFILE + 2, n + PROFILE + 1);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const m = touchable(
      mesh(geo, own("#ffffff", { map: tex, roughness: 0.42, side: THREE.DoubleSide })),
      () => {
        world.act!(0, g.id);
      },
      g.title,
    );
    m.frustumCulled = false;
    scene.add(m);
    const s = sign(ctx, g.title, { h: 0.5, bg: COLORS[i], fg: TEXT[i] });
    s.rotation.set(-0.5, 0, 0);
    scene.add(s);
    return { id: g.id, m, geo, pos, tex, s, z: (i - 2) * (WIDE + 0.12), lift: 0, run: 0, kick: 0, units };
  });
  // the plug the five wires come out of, and the copper under them
  const plug = group(scene, -6.4, 0.2, 0);
  plug.add(
    box(1.5, 1.35, 7.5, paint(INK, 0.45), 0, 0, 0, 0.24),
    box(0.5, 0.9, 6.9, paint("#ff8f5a", 0.45), 0.72, 0, 0, 0.14),
  );
  const copper = own("#e88a45", { metalness: 0.7, roughness: 0.32 });
  for (let i = 0; i < 8; i++)
    scene.add(
      mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 26, 16).rotateZ(Math.PI / 2),
        copper,
        0,
        -1.12,
        -3.6 + i * 0.95,
      ),
    );

  let picked = "",
    hold = 0,
    bumpX = 0,
    bump = 0,
    vel = 0,
    held = false;
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4),
    hit = new THREE.Vector3();
  const world: World = {
    scene,
    sun,
    shade: 8,
    poses: [{ at: [-2.0, 0.25, 0.15], yaw: 0.1, pitch: 0.86, box: [12.2, 8.0] }],
    tall: [{ box: [9, 6.2], at: [-3.1, 0.25, 0.1] }],
    exit: [2.4, 0.4, 0],
    hits: () => wires.map((w) => w.m),
    act(_l, id) {
      picked =
        typeof id === "string"
          ? id
          : SKILLS[(SKILLS.findIndex((g) => g.id === picked) + 1) % SKILLS.length].id;
      hold = 5;
      const w = wires.find((x) => x.id === picked);
      if (w) w.kick = 7;
      ctx.pick(12, picked);
    },
    update(dt, t) {
      hold -= dt;
      if (hold < 0 && picked) {
        picked = "";
        ctx.pick(12, "");
      }
      vel += ((held ? 0.9 : 0) - bump) * 120 * dt;
      vel *= Math.exp(-7 * dt);
      bump += vel * dt;
      wires.forEach((w, i) => {
        w.lift = damp(w.lift, picked === w.id ? 1 : 0, 6, dt);
        w.kick = damp(w.kick, 0, 1.6, dt);
        if (!ctx.reduced) w.run += (0.32 + (i % 2) * 0.1 + w.kick) * dt;
        w.tex.offset.x = -(w.run / w.units) % 1;
        const T = ctx.reduced ? 1 : t;
        for (let a = 0, n = 0; a <= SEG; a++) {
          const x = -6.6 + (a / SEG) * LEN,
            free = clamp((x + 5.4) / 3),
            y =
              0.2 +
              free * (Math.sin(x * 0.62 - T * 1.1 + i * 0.75) * 0.26 + w.lift * 0.62) +
              bump * Math.exp(-((x - bumpX) ** 2) * 0.35) * (1 - Math.abs(i - 2) * 0.12),
            z = w.z + free * Math.sin(x * 0.4 + 1) * 0.12;
          for (let b = 0; b <= PROFILE; b++, n += 3) {
            const v = (b / PROFILE) * 2 - 1;
            w.pos[n] = x;
            w.pos[n + 1] = y + 0.24 * Math.pow(Math.max(0, 1 - v ** 4), 0.5);
            w.pos[n + 2] = z + (v * WIDE) / 2;
          }
        }
        w.geo.attributes.position.needsUpdate = true;
        w.geo.computeVertexNormals();
        if (!w.geo.boundingSphere) w.geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 40);
        w.s.position.set(-7.2 + (w.s.userData.width as number) / 2, 0.9, w.z + 0.1);
        w.s.scale.setScalar(1 + w.lift * 0.18);
      });
    },
    grab: {
      down(_l, ray) {
        held = !!ray.ray.intersectPlane(plane, hit);
        bumpX = hit.x;
        return held;
      },
      move(ray) {
        if (ray.ray.intersectPlane(plane, hit)) bumpX = hit.x;
      },
      up() {
        held = false;
      },
    },
  };
  return world;
}
