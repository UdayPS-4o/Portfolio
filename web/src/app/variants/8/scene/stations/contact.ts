import * as THREE from "three";
import { PERSON } from "../../../_shared/content";
import { clamp, smooth, span } from "../../../_shared/kit";
import { C, Spring, V } from "../lib";
import type { Ctx, Pick, Station } from "./types";

const { PI } = Math;

/** The last thing the marble sets off: a letterbox. The number blocks beside it show the time where he lives. */
export function contact({ kit, sfx, burst, say, calm }: Ctx): Station {
  const { mats, add, box, mesh, canvas } = kit,
    g = new THREE.Group();

  /* the letterbox, a rounded barrel lying on a post */
  const MX = 3.9,
    MY = 4.2;
  add(box(1.3, 4.2, 1.3, mats.birch, 0.14), g, MX, 2.1, -0.6);
  add(box(4.4, 0.5, 3.6, mats.birch, 0.14), g, MX, 0.25, -0.4);
  const prof = (w: number, h: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w, 0);
    s.lineTo(-w, h);
    s.absarc(0, h, w, PI, 0, true);
    s.lineTo(w, 0);
    s.closePath();
    return s;
  };
  const shell = prof(2.5, 2.4);
  shell.holes.push(
    new THREE.Path(
      prof(2.2, 2.35)
        .getPoints(24)
        .map((p) => new THREE.Vector2(p.x, p.y + 0.28)),
    ),
  );
  const cobalt = kit.paint(C.cobalt, 0.28),
    body = mesh(
      new THREE.ExtrudeGeometry(shell, {
        depth: 6,
        bevelEnabled: true,
        bevelSize: 0.07,
        bevelThickness: 0.07,
        bevelSegments: 2,
        curveSegments: 36,
      }),
      cobalt,
    );
  const box3 = new THREE.Group();
  add(box3, g, MX, MY, -0.5);
  box3.rotation.y = -0.42;
  add(body, box3, 0, 0, -3.2);
  add(
    mesh(
      new THREE.ExtrudeGeometry(prof(2.4, 2.4), { depth: 0.2, bevelEnabled: false, curveSegments: 36 }),
      mats.steel,
    ),
    box3,
    0,
    0.02,
    -3.1,
  );
  const door = new THREE.Group();
  add(door, box3, 0, 0.05, 2.9);
  add(
    mesh(
      new THREE.ExtrudeGeometry(prof(2.42, 2.4), {
        depth: 0.24,
        bevelEnabled: true,
        bevelSize: 0.05,
        bevelThickness: 0.05,
        bevelSegments: 2,
        curveSegments: 36,
      }),
      cobalt,
    ),
    door,
  );
  add(kit.label("Uday", 3, 1.1, { bg: C.cobalt, fg: "#fff8ea" }), door, 0, 2.5, 0.31);
  add(box(1.1, 0.26, 0.3, mats.sun, 0.1), door, 0, 4.1, 0.35);
  const flag = new THREE.Group();
  add(flag, box3, 2.66, 2.3, 0.7);
  add(box(0.16, 3, 0.34, mats.tomato, 0.05), flag, 0, 1.4, 0);
  add(box(0.18, 1.1, 1.5, mats.tomato, 0.06), flag, 0, 2.5, -0.6);

  /* the letter */
  const front = canvas(512, 336, (c) => {
      c.fillStyle = "#fffaf0";
      c.fillRect(0, 0, 512, 336);
      c.fillStyle = "#23262b";
      c.textAlign = "center";
      c.font = `60px ${kit.display}`;
      c.fillText("Hello Uday", 226, 176, 380);
      c.font = `800 36px ${kit.text}`;
      c.fillText(PERSON.email, 226, 240, 390);
      c.fillStyle = C.tomato;
      c.fillRect(420, 24, 68, 82);
      c.fillStyle = C.sun;
      c.fillRect(434, 38, 40, 54);
    }),
    back = canvas(512, 336, (c) => {
      c.fillStyle = "#f3e3c2";
      c.fillRect(0, 0, 512, 336);
      c.fillStyle = "#fffaf0";
      c.strokeStyle = "#cdb283";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(256, 200);
      c.lineTo(512, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = C.tomato;
      c.fillRect(220, 160, 72, 72);
    }),
    sheet = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.7 }),
    paper = [mats.cream, mats.cream, mats.cream, mats.cream, sheet(front), sheet(back)];
  const letters = Array.from({ length: 4 }, (_, k) => {
    const o = mesh(new THREE.BoxGeometry(3.5, 2.3, 0.12), paper);
    g.add(o);
    return { o, t: k === 0 ? 0 : -1 };
  });
  const home = (out: THREE.Vector3) => out.set(-5.3, 7.6, 0.2);

  /* number blocks: the time in Indore, now */
  const DIG = [-8.05, -6.35, -3.95, -2.25],
    tone = [C.tomato, C.sun, "#3f9a78", C.cream],
    ink = ["#fff8ea", "#23262b", "#fff8ea", C.tomato];
  add(box(8.6, 0.45, 2.4, mats.birch, 0.1), g, -5.15, 0.22, 0.7);
  const digits = DIG.map((x, k) => {
    const o = new THREE.Group();
    add(o, g, x, 1.28, 0.7);
    add(box(1.62, 1.62, 1.62, mats.birch, 0.16), o);
    const cv = document.createElement("canvas");
    cv.width = cv.height = 160;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
    for (let f = 0; f < 4; f++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.36), m);
      p.rotation.x = (f * PI) / 2;
      p.position.set(0, -Math.sin((f * PI) / 2) * 0.82, Math.cos((f * PI) / 2) * 0.82);
      o.add(p);
    }
    return { o, cv, tex, k, s: new Spring(0, 0, 90, 9), now: "" };
  });
  for (const y of [0.98, 1.6]) add(kit.ball(0.17, mats.steel), g, -5.15, y, 1.2);
  const place = kit.tag("Time in Indore", { h: 0.95, w: 4.6 });
  add(place.g, g, -5.15, 2.2, 0.5);
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: PERSON.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  let check = 9;
  const clock = () => {
    const s = fmt.format(new Date()).replace(/\D/g, "").padStart(4, "0");
    digits.forEach((d) => {
      if (d.now === s[d.k]) return;
      d.now = s[d.k];
      const c = d.cv.getContext("2d")!;
      c.fillStyle = tone[d.k];
      c.fillRect(0, 0, 160, 160);
      c.fillStyle = ink[d.k];
      c.textAlign = "center";
      c.font = `900 138px ${kit.text}`;
      c.fillText(d.now, 80, 129);
      d.tex.needsUpdate = true;
      d.s.target += 1;
      sfx.tick();
    });
  };
  /* a stand for the letter that waits */
  add(box(0.5, 6.4, 0.5, mats.birch, 0.08), g, -5.3, 3.5, -1.2);
  add(box(4.2, 0.35, 1.2, mats.tomato, 0.08), g, -5.3, 6.2, -0.2);

  const lid = new Spring(0, 0, 90, 9),
    up = new Spring(0, 0, 70, 6),
    bump = new Spring(0, 0, 160, 8);
  let sent = 0,
    next = 0,
    auto = false;
  const post = () => {
    const l = letters[next++ % letters.length];
    l.t = 0.001;
    sent++;
    sfx.pop();
  };
  const a = V(),
    b = V(),
    c3 = V(),
    picks: Pick[] = [
      { obj: box3, cursor: "pointer", down: post },
      ...letters.map((l) => ({ obj: l.o, cursor: "pointer", down: post })),
      ...digits.map((d) => ({
        obj: d.o,
        cursor: "pointer",
        down: () => {
          d.s.target += 1;
          sfx.knock(300 + d.k * 60);
        },
      })),
    ];
  return {
    g,
    picks,
    play: post,
    probe: () => [sent, up.x, up.target],
    update(q, dt, t, live) {
      check += dt;
      if (check > 1) {
        check = 0;
        clock();
      }
      place.step(dt);
      if (live && q > 0.42 && !auto) {
        auto = true;
        if (!calm) post();
      }
      let open = 0;
      letters.forEach((l, k) => {
        const idle = l.t <= 0;
        if (!idle) l.t += dt;
        const f = clamp((l.t - 0.15) / 1.1),
          e = smooth(f);
        home(a);
        b.set(0, 1.9, 5)
          .applyAxisAngle(V(0, 1, 0), box3.rotation.y)
          .add(box3.position);
        c3.set(0, 1.9, -0.4)
          .applyAxisAngle(V(0, 1, 0), box3.rotation.y)
          .add(box3.position);
        l.o.position.lerpVectors(a, b, e);
        l.o.position.y += Math.sin(e * PI) * 2.6 + (idle && !calm ? Math.sin(t * 2) * 0.06 : 0);
        const slide = smooth(span(l.t, 1.25, 1.6));
        l.o.position.lerp(c3, slide);
        l.o.rotation.set(-0.06, e * (box3.rotation.y + PI * 2), Math.sin(e * PI) * 0.35);
        if (l.t > 0.6 && l.t < 1.75) open = 1;
        const front1 = idle && k === next % letters.length;
        l.o.visible = !idle ? l.t < 1.7 : front1;
        l.o.scale.setScalar(front1 ? 1 : 1 - slide * 0.12);
        if (l.t > 1.75) {
          l.t = -1;
          bump.kick(5);
          up.target = 1;
          sfx.thud();
          sfx.bell();
          burst(g.localToWorld(V(MX + 1.5, 9, 1)), 46, 1.2);
          if (sent === 3) say("Better make it a real one: work@udayps.com");
        }
      });
      lid.target = open;
      door.rotation.x = clamp(lid.step(dt), -0.05, 1.1) * 1.45;
      flag.rotation.x = -PI / 2 + up.step(dt) * (PI / 2);
      const w = bump.step(dt);
      box3.scale.set(1 + w * 0.02, 1 - w * 0.03, 1 + w * 0.02);
      digits.forEach((d) => (d.o.rotation.x = (d.s.step(dt) * PI) / 2));
    },
  };
}
