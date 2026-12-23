import * as THREE from "three";
import { rng } from "../../_shared/kit";
import { INK, type Kit } from "./kit";

export const TRAIN_W = 2.7,
  TRAIN_H = 3.05;
type Shape = { nose: boolean };

/** Rounded outline of the car body, from the floor on one side over the roof to the floor on the other. */
function outline(points = 44) {
  const w = TRAIN_W / 2,
    h = TRAIN_H,
    r = 0.62,
    rb = 0.28,
    p = new THREE.Path();
  p.moveTo(-w + rb, 0);
  p.quadraticCurveTo(-w, 0, -w - 0.02, rb);
  p.lineTo(-w + 0.04, h - r);
  p.quadraticCurveTo(-w + 0.08, h, -w + r + 0.1, h);
  p.lineTo(w - r - 0.1, h);
  p.quadraticCurveTo(w - 0.08, h, w - 0.04, h - r);
  p.lineTo(w + 0.02, rb);
  p.quadraticCurveTo(w, 0, w - rb, 0);
  p.closePath();
  return p.getSpacedPoints(points);
}

/** One car lofted along x. The front leans back and rounds off when `nose` is set. */
function carGeometry(len: number, { nose }: Shape) {
  const ring = outline(),
    M = ring.length,
    cy = TRAIN_H * 0.46;
  const rows: { x: number; k: number; lean: number }[] = [];
  const end = 0.16;
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * 1.5;
    rows.push({ x: end * (1 - Math.sin(a)), k: 1 - (end * (1 - Math.cos(a)) * 0.6) / 1.4, lean: 0 });
  }
  rows.sort((a, b) => a.x - b.x);
  const R = nose ? 0.75 : end,
    lean = nose ? 0.62 : 0;
  const body = nose ? 10 : 2;
  for (let i = 1; i <= body; i++) {
    const f = i / body,
      x = end + (len - R - end) * (nose ? 0.82 + 0.18 * f : f);
    rows.push({ x, k: 1, lean: nose ? lean * f * f * 0.45 : 0 });
  }
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * 1.42;
    rows.push({
      x: len - R + R * Math.sin(a),
      k: 1 - (R * (1 - Math.cos(a)) * (nose ? 0.42 : 0.6)) / 1.4,
      lean: nose ? lean * (0.45 + 0.55 * (i / 8)) : 0,
    });
  }
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  for (const r of rows)
    for (const p of ring) {
      const y = cy + (p.y - cy) * r.k,
        x = r.x - r.lean * Math.pow(y / TRAIN_H, 2) * 1.15;
      pos.push(x, y, p.x * r.k);
      uv.push(x / len, y / TRAIN_H);
    }
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < M - 1; j++) {
      const a = i * M + j,
        b = a + 1,
        c = a + M,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  shell.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shell.setIndex(idx);
  shell.computeVertexNormals();
  // the front face, slightly bulging
  const last = rows[rows.length - 1],
    P: number[] = [],
    U: number[] = [],
    I: number[] = [],
    S = 6;
  for (let s = 0; s <= S; s++)
    for (const p of ring) {
      const f = 1 - s / S,
        y = cy + (p.y - cy) * last.k * f,
        z = p.x * last.k * f;
      P.push(last.x - last.lean * Math.pow(y / TRAIN_H, 2) * 1.15 + (nose ? 0.2 : 0.02) * (1 - f * f), y, z);
      U.push(0.5 - z / TRAIN_W, y / TRAIN_H);
    }
  for (let s = 0; s < S; s++)
    for (let j = 0; j < M - 1; j++) {
      const a = s * M + j,
        b = a + 1,
        c = a + M,
        d = c + 1;
      I.push(a, c, b, b, c, d);
    }
  const face = new THREE.BufferGeometry();
  face.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  face.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  face.setIndex(I);
  face.computeVertexNormals();
  return { shell, face };
}

export type TrainOptions = {
  cars: number;
  len?: number;
  color: string;
  /** colour of the body between the bands */ body?: string;
  text?: string;
  /** real sliding doors on the first car */ doors?: boolean;
  seed?: number;
};

/** A complete train. The front points to +x and stands at x = 0; the cars follow behind it. */
export function createTrain(kit: Kit, o: TrainOptions) {
  const len = o.len ?? 13,
    g = new THREE.Group(),
    r = rng(o.seed ?? 4),
    body = o.body ?? "#f7f8f8";
  const doorAt = [0.2, 0.5, 0.8].map((f) => f * (len - 1.6)),
    doorW = 1.5;
  // only the train of the first screen is seen from close by
  const TW = o.doors ? 2048 : 1024,
    px = TW / len,
    H = Math.round(TRAIN_H * px);
  const draw = (g2: CanvasRenderingContext2D, rough: boolean) => {
    const X = (x: number) => x * px,
      Y = (y: number) => H - y * px;
    const rect = (x: number, y: number, w: number, h: number, rad: number, fill: string | CanvasGradient) => {
      g2.fillStyle = fill;
      g2.beginPath();
      g2.roundRect(X(x), Y(y + h), w * px, h * px, rad * px);
      g2.fill();
    };
    const gloss = "rgb(0,20,0)",
      satin = "rgb(0,88,0)";
    g2.fillStyle = rough ? satin : body;
    g2.fillRect(0, 0, TW, H);
    if (!rough) {
      g2.fillStyle = o.color;
      g2.fillRect(0, Y(0.78), TW, H);
      g2.fillRect(0, 0, TW, H - Y(0.36));
      g2.fillStyle = INK;
      g2.fillRect(0, Y(0.16), TW, H);
      g2.fillStyle = "rgba(20,32,58,.12)";
      g2.fillRect(0, Y(0.8), TW, 3);
    }
    const win = (x: number, w: number) => {
      if (rough) return rect(x, 1.12, w, 1.12, 0.16, gloss);
      rect(x - 0.05, 1.07, w + 0.1, 1.22, 0.2, "#10182b");
      const s = g2.createLinearGradient(0, Y(2.24), 0, Y(1.12));
      s.addColorStop(0, "#fff0c4");
      s.addColorStop(0.16, "#8db4cf");
      s.addColorStop(0.55, "#4c7598");
      s.addColorStop(1, "#2c4a69");
      rect(x, 1.12, w, 1.12, 0.16, s);
      g2.save();
      g2.beginPath();
      g2.roundRect(X(x), Y(2.24), w * px, 1.12 * px, 0.16 * px);
      g2.clip();
      // passengers behind the glass
      for (let k = 0.32; k < w; k += 0.62)
        if (r() < 0.6) {
          const cx = X(x + k),
            top = Y(1.72 + r() * 0.12);
          g2.fillStyle = ["#e0a981", "#8d5f45", "#f0c9a5"][Math.floor(r() * 3)];
          g2.beginPath();
          g2.arc(cx, top, 0.12 * px, 0, 7);
          g2.fill();
          g2.fillStyle = ["#f0b429", "#e2543f", "#2e64d8", "#1a9c74", "#ffffff"][Math.floor(r() * 5)];
          g2.beginPath();
          g2.roundRect(cx - 0.19 * px, top + 0.13 * px, 0.38 * px, px, 0.14 * px);
          g2.fill();
        }
      g2.fillStyle = "rgba(255,255,255,.17)";
      for (const k of [0.2, 0.62]) {
        g2.beginPath();
        g2.moveTo(X(x + w * k), Y(2.3));
        g2.lineTo(X(x + w * k + 0.28), Y(2.3));
        g2.lineTo(X(x + w * k - 0.24), Y(1));
        g2.lineTo(X(x + w * k - 0.52), Y(1));
        g2.fill();
      }
      g2.restore();
    };
    for (const d of doorAt) {
      if (o.doors) {
        const s = g2.createLinearGradient(0, Y(2.5), 0, Y(0.3));
        s.addColorStop(0, "#fff3cf");
        s.addColorStop(1, "#d99d4b");
        rect(d - doorW / 2, 0.16, doorW, 2.3, 0.1, rough ? satin : s);
        if (!rough) {
          g2.fillStyle = "#c47f36";
          g2.fillRect(X(d - doorW / 2), Y(0.34), doorW * px, 0.18 * px);
          g2.fillStyle = "#fff";
          g2.fillRect(X(d) - 5, Y(2.4), 9, 2.1 * px);
        }
      } else {
        rect(d - doorW / 2, 0.16, doorW, 2.3, 0.08, rough ? satin : o.color);
        for (const k of [-0.64, 0.1]) {
          rect(d + k, 1.02, 0.54, 1.2, 0.12, rough ? gloss : "#10182b");
          if (!rough) rect(d + k + 0.04, 1.06, 0.46, 1.12, 0.1, "#55809f");
        }
        if (!rough) {
          g2.fillStyle = "#10182b";
          g2.fillRect(X(d) - 2, Y(2.44), 4, 2.26 * px);
        }
      }
    }
    const edges = [0.35, ...doorAt.flatMap((d) => [d - doorW / 2 - 0.22, d + doorW / 2 + 0.22])];
    for (let i = 0; i < edges.length; i += 2) win(edges[i], edges[i + 1] - edges[i]);
    const lastDoor = doorAt[2] + doorW / 2 + 0.22;
    if (len - 1.35 - lastDoor > 0.4) win(lastDoor, len - 1.35 - lastDoor);
  };
  const map = kit.canvasTexture(TW, H, (c) => draw(c, false)),
    roughMap = kit.canvasTexture(TW, H, (c) => draw(c, true), false);
  const skin = new THREE.MeshStandardMaterial({
    map,
    roughnessMap: roughMap,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  let dest = o.text ?? "";
  const paintFace = (c: CanvasRenderingContext2D, lights: boolean) => {
    const W = 640,
      F = 720;
    c.fillStyle = lights ? "#000" : o.color;
    c.fillRect(0, 0, W, F);
    if (!lights) {
      c.fillStyle = body;
      c.beginPath();
      c.roundRect(0, 0, W, 160, 0);
      c.fill();
      c.fillStyle = INK;
      c.fillRect(0, F - 62, W, 62);
      c.fillStyle = "#0c1322";
      c.beginPath();
      c.roundRect(52, 58, W - 104, 412, [90, 90, 54, 54]);
      c.fill();
      const s = c.createLinearGradient(0, 150, 300, 450);
      s.addColorStop(0, "#6f9fbd");
      s.addColorStop(0.5, "#35597a");
      s.addColorStop(1, "#1e3450");
      c.fillStyle = s;
      c.beginPath();
      c.roundRect(84, 168, W - 168, 270, 44);
      c.fill();
      c.fillStyle = "rgba(255,255,255,.2)";
      c.beginPath();
      c.moveTo(180, 168);
      c.lineTo(262, 168);
      c.lineTo(150, 438);
      c.lineTo(84, 438);
      c.lineTo(84, 400);
      c.fill();
      c.fillStyle = "#0c1322";
      c.fillRect(W / 2 - 5, 168, 10, 270);
    }
    c.fillStyle = "#ffdf8a";
    let size = 58;
    c.font = `800 ${size}px ${kit.font}, sans-serif`;
    const w = c.measureText(dest).width;
    if (w > 400) c.font = `800 ${(size = (size * 400) / w)}px ${kit.font}, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(dest, W / 2, 118);
    for (const s of [0, 1]) {
      c.fillStyle = lights ? "#fff" : "#0c1322";
      const x = s ? W - 186 : 62;
      c.beginPath();
      c.roundRect(x - 8, 508, 140, 58, 29);
      if (!lights) c.fill();
      c.fillStyle = "#fffdf2";
      c.beginPath();
      c.roundRect(s ? x + 44 : x, 516, 80, 42, 21);
      c.fill();
      c.fillStyle = "#ff3b2a";
      c.beginPath();
      c.arc(s ? x + 20 : x + 104, 537, 15, 0, 7);
      c.fill();
    }
  };
  const faceMap = kit.canvasTexture(640, 720, (c) => paintFace(c, false)),
    lightMap = kit.canvasTexture(640, 720, (c) => paintFace(c, true));
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceMap,
    emissiveMap: lightMap,
    emissive: "#ffffff",
    emissiveIntensity: 1.1,
    roughness: 0.16,
    side: THREE.DoubleSide,
  });
  const dark = kit.mat("#2a3246", { rough: 0.6 }),
    frame = kit.mat("#8b96a5", { rough: 0.35, metal: 0.7 });
  const front = carGeometry(len, { nose: true }),
    rest = o.cars > 1 ? carGeometry(len, { nose: false }) : null;
  const leaves: { m: THREE.Object3D; x: number; dir: number }[] = [];
  for (let i = 0; i < o.cars; i++) {
    const car = new THREE.Group(),
      geo = i ? rest! : front;
    car.position.set(-i * (len + 0.35) - len, 0.62, 0);
    g.add(car);
    kit.mesh(car, geo.shell, skin);
    kit.mesh(car, geo.face, i ? dark : faceMat);
    kit.box(car, len - 1.7, 0.4, TRAIN_W - 0.5, dark, len / 2 - 0.3, -0.38, 0, 0.1);
    for (const x of [len * 0.17, len * 0.78]) {
      kit.box(car, 2.5, 0.26, TRAIN_W - 0.35, frame, x, -0.42, 0, 0.1);
      for (const dx of [-0.75, 0.75]) {
        const w = kit.cyl(car, 0.36, TRAIN_W - 0.55, dark, x + dx, -0.5 - (TRAIN_W - 0.55) / 2 + 0.24, 0, 22);
        w.rotation.x = Math.PI / 2;
      }
    }
    for (const x of [len * 0.24, len * 0.66])
      kit.box(car, len * 0.24, 0.24, 1.5, "#dfe4e8", x, TRAIN_H - 0.03, 0, 0.1);
    if (i) kit.box(car, 0.5, 2.3, 1.7, dark, len + 0.15, 0.3, 0, 0.1);
    if (o.doors)
      for (const d of doorAt)
        for (const s of [-1, 1]) {
          const leaf = new THREE.Group();
          kit.box(leaf, doorW / 2 - 0.01, 2.26, 0.08, kit.mat(o.color, { rough: 0.34 }), 0, 0, 0, 0.03);
          kit.box(leaf, 0.5, 1.2, 0.09, kit.mat("#10182b", { rough: 0.2 }), 0, 0.86, 0.008, 0.04);
          kit.box(leaf, 0.42, 1.12, 0.09, kit.mat("#6f9dbb", { rough: 0.06 }), 0, 0.9, 0.016, 0.03);
          leaf.position.set(d + s * (doorW / 4), 0.17, TRAIN_W / 2 + 0.03);
          car.add(leaf);
          leaves.push({ m: leaf, x: leaf.position.x, dir: s });
        }
  }
  return {
    g,
    len,
    doorAt: doorAt.map((d) => d - len),
    /** 0 shut, 1 open */ open(k: number) {
      for (const l of leaves) l.m.position.x = l.x + l.dir * 0.7 * k;
    },
    write(text: string) {
      dest = text;
      paintFace((faceMap.image as HTMLCanvasElement).getContext("2d")!, false);
      paintFace((lightMap.image as HTMLCanvasElement).getContext("2d")!, true);
      faceMap.needsUpdate = lightMap.needsUpdate = true;
    },
  };
}

/** The station cat. Sits facing +z; tail and ears move. */
export function createCat(kit: Kit, coat = "#f08a35") {
  const g = new THREE.Group(),
    fur = kit.mat(coat, { rough: 0.8 }),
    pale = kit.mat("#fff4e2", { rough: 0.8 }),
    black = kit.mat("#1b1614", { rough: 0.25 });
  const body = kit.mesh(g, new THREE.SphereGeometry(0.42, 24, 18), fur, 0, 0.42, -0.04);
  body.scale.set(0.86, 1.12, 0.92);
  const chest = kit.mesh(g, new THREE.SphereGeometry(0.25, 18, 14), pale, 0, 0.4, 0.21);
  chest.scale.set(0.85, 1.2, 0.72);
  const head = new THREE.Group();
  kit.place(g, head, 0, 1.0, 0.1);
  const skull = kit.mesh(head, new THREE.SphereGeometry(0.33, 24, 18), fur);
  skull.scale.set(1.12, 0.92, 0.95);
  const muzzle = kit.mesh(head, new THREE.SphereGeometry(0.13, 16, 12), pale, 0, -0.1, 0.27);
  muzzle.scale.set(1.35, 0.85, 0.75);
  kit.mesh(head, new THREE.SphereGeometry(0.035, 10, 8), kit.mat("#e2697a"), 0, -0.04, 0.375);
  const eyes: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    eyes.push(kit.mesh(head, new THREE.SphereGeometry(0.052, 12, 10), black, s * 0.14, 0.04, 0.29));
    const ear = kit.mesh(head, new THREE.ConeGeometry(0.13, 0.24, 4), fur, s * 0.21, 0.31, 0);
    ear.rotation.set(0, 0.78, -s * 0.24);
    const paw = kit.mesh(g, new THREE.SphereGeometry(0.12, 14, 10), pale, s * 0.16, 0.09, 0.3);
    paw.scale.set(1, 0.7, 1.3);
  }
  const tail = new THREE.Group();
  kit.place(g, tail, 0.3, 0.12, -0.18);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.34, 0.03, 0),
    new THREE.Vector3(0.52, 0.3, 0),
    new THREE.Vector3(0.42, 0.6, 0),
  ]);
  kit.mesh(tail, new THREE.TubeGeometry(curve, 20, 0.075, 10), fur);
  kit.mesh(tail, new THREE.SphereGeometry(0.078, 10, 8), pale, 0.42, 0.61, 0);
  // a generous, unseen target for the finger
  const target = new THREE.Mesh(
    new THREE.SphereGeometry(0.8, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  target.position.y = 0.7;
  g.add(target);
  let hop = 0,
    v = 0;
  return {
    g,
    target,
    jump() {
      v = 5.4;
    },
    update(t: number, dt: number, base: number) {
      v -= 17 * dt;
      hop += v * dt;
      if (hop < 0) {
        hop = 0;
        v = 0;
      }
      g.position.y = base + hop;
      tail.rotation.y = Math.sin(t * 2.1) * 0.5;
      head.rotation.y = Math.sin(t * 0.7) * 0.4;
      head.rotation.z = Math.sin(t * 0.9 + 1) * 0.09;
      const blink = t % 3.4 < 0.13 ? 0.1 : 1;
      eyes.forEach((e) => (e.scale.y = blink));
    },
  };
}
