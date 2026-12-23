/* Everything that stands on the map. Each prop is a small model with an origin on the ground. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { PERSON } from "../../_shared/content";
import { rng } from "../../_shared/kit";

export function createProps(serif: string) {
  const mats = new Map<string, THREE.MeshStandardMaterial>(),
    trash: { dispose(): void }[] = [];
  const mat = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => {
    const k = c + JSON.stringify(o);
    let m = mats.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, ...o });
      mats.set(k, m);
    }
    return m;
  };
  const put = (
    g: THREE.Object3D,
    geo: THREE.BufferGeometry,
    m: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => {
    trash.push(geo);
    const me = new THREE.Mesh(geo, m);
    me.position.set(x, y, z);
    me.rotation.set(rx, ry, rz);
    g.add(me);
    return me;
  };
  const box = (a: number, b: number, c: number) => new THREE.BoxGeometry(a, b, c),
    cyl = (a: number, b: number, h: number, n = 8) => new THREE.CylinderGeometry(a, b, h, n),
    cone = (r: number, h: number, n = 7) => new THREE.ConeGeometry(r, h, n);
  const wood = mat("#8a5a34"),
    dark = mat("#4a3626"),
    red = mat("#cf301c"),
    cream = mat("#f6ecd6"),
    stone = mat("#a8a298"),
    brass = mat("#d9a441", { metalness: 0.85, roughness: 0.28, flatShading: false }),
    steel = mat("#dfe3e2", { metalness: 0.8, roughness: 0.25, flatShading: false });
  /** Many small parts of one material as a single mesh. Each part is a geometry already moved into place. */
  const many = (g: THREE.Object3D, m: THREE.Material, parts: THREE.BufferGeometry[]) => {
    const all = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
    parts.forEach((p) => p.dispose());
    return put(g, all, m);
  };
  const prism = (w: number, h: number, d: number) => {
    const s = new THREE.Shape([
      new THREE.Vector2(-w / 2, 0),
      new THREE.Vector2(w / 2, 0),
      new THREE.Vector2(0, h),
    ]);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
    g.translate(0, 0, -d / 2);
    return g;
  };
  const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d")!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    trash.push(t);
    return t;
  };
  const lamp = (c: string) => new THREE.MeshBasicMaterial({ color: c });

  const camp = () => {
    const g = new THREE.Group();
    [
      ["#cf301c", -1.7, 0.2, 0.5],
      ["#e9b23f", 1.5, -0.7, -0.5],
      ["#f6ecd6", 0.1, -2, 0.1],
    ].forEach(([c, x, z, r]) => {
      const t = new THREE.Group();
      put(t, prism(1.9, 1.5, 2.3), mat(c as string));
      put(t, prism(0.75, 1.05, 0.05), dark, 0, 0, 1.16);
      put(t, cyl(0.04, 0.04, 1.9), wood, 0, 0.95, 1.2);
      t.position.set(x as number, 0, z as number);
      t.rotation.y = r as number;
      g.add(t);
    });
    for (let i = 0; i < 5; i++) put(g, cyl(0.09, 0.09, 1, 6), wood, 0.1, 0.12, 1.3, Math.PI / 2, 0, i * 1.26);
    for (let i = 0; i < 9; i++)
      put(
        g,
        new THREE.DodecahedronGeometry(0.15),
        stone,
        0.1 + Math.cos(i * 0.7) * 0.62,
        0.08,
        1.3 + Math.sin(i * 0.7) * 0.62,
      );
    const fire = new THREE.Group();
    fire.position.set(0.1, 0.1, 1.3);
    g.add(fire);
    put(fire, cone(0.34, 1.1, 6), lamp("#f08a24"), 0, 0.55);
    put(fire, cone(0.2, 0.75, 5), lamp("#ffe08a"), 0.03, 0.42, 0.12);
    return { g, fire };
  };
  const hut = () => {
    const g = new THREE.Group();
    put(g, box(4.2, 0.6, 3.2), stone, 0, 0.1);
    for (let i = 0; i < 6; i++)
      put(g, box(3.8, 0.33, 2.8), i % 2 ? wood : mat("#9a6840"), 0, 0.55 + i * 0.34);
    const gable = prism(2.8, 1.25, 3.7);
    gable.rotateY(Math.PI / 2);
    put(g, gable, wood, 0, 2.4);
    for (const s of [-1, 1]) put(g, box(4.6, 0.16, 2.35), mat("#b5402b"), 0, 3.02, s * 0.83, s * 0.72);
    put(g, box(0.55, 1.5, 0.55), stone, 1.2, 3.6, -0.5);
    put(g, box(0.75, 0.16, 0.75), dark, 1.2, 4.38, -0.5);
    // shingles in courses, a stack of firewood and a paling fence
    const tiles: THREE.BufferGeometry[] = [];
    for (const s of [-1, 1])
      for (let row = 0; row < 5; row++)
        for (let i = 0; i < 9; i++)
          tiles.push(
            box(0.47, 0.07, 0.46)
              .rotateX(-s * 0.05)
              .translate(
                (i - 4) * 0.51 + (row % 2) * 0.1 - 0.05,
                0.1 + (row % 2) * 0.01,
                -s * 0.94 + s * row * 0.45,
              )
              .rotateX(s * 0.72)
              .translate(0, 3.02, s * 0.83),
          );
    many(g, mat("#c8503a"), tiles);
    const logs: THREE.BufferGeometry[] = [];
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 5 - row; i++)
        logs.push(
          cyl(0.14, 0.14, 0.8, 7)
            .rotateX(Math.PI / 2)
            .translate(2.45 + (i + row / 2) * 0.29, 0.2 + row * 0.25, 0.9),
        );
    many(g, mat("#a9764a"), logs);
    const pales: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 9; i++)
      pales.push(box(0.1, 0.8, 0.06).translate(-5.6 + i * 0.36, 0.3 + (i % 3) * 0.03, 2.5));
    pales.push(
      box(3.1, 0.08, 0.05).translate(-4.16, 0.2, 2.46),
      box(3.1, 0.08, 0.05).translate(-4.16, 0.5, 2.46),
    );
    many(g, cream, pales);
    const win = lamp("#ffd97a");
    for (const x of [-1.25, 1.25]) {
      put(g, box(0.72, 0.7, 0.06), win, x, 1.55, 1.42);
      put(g, box(0.06, 0.7, 0.08), cream, x, 1.55, 1.45);
      put(g, box(0.72, 0.06, 0.08), cream, x, 1.55, 1.45);
    }
    put(g, box(0.86, 1.55, 0.05), win, 0, 1.15, 1.41);
    const door = new THREE.Group();
    door.position.set(-0.42, 1.15, 1.46);
    g.add(door);
    put(door, box(0.84, 1.52, 0.09), mat("#33553f"), 0.42);
    put(door, new THREE.SphereGeometry(0.06, 8, 6), brass, 0.72, 0, 0.08);
    put(g, box(1.3, 0.2, 0.8), stone, 0, 0.3, 1.9);
    const smoke = [0, 1, 2, 3].map(() =>
      put(g, new THREE.IcosahedronGeometry(0.3, 1), mat("#fffdf6"), 1.2, 4.6, -0.5),
    );
    return { g, door, win, smoke };
  };
  const gate = () => {
    const g = new THREE.Group();
    for (const s of [-1, 1]) {
      put(g, box(1.1, 3.6, 1.1), stone, s * 2.3, 1.8);
      put(g, box(1.4, 0.3, 1.4), cream, s * 2.3, 3.7);
      put(g, cone(1.02, 0.95, 4), red, s * 2.3, 4.3, 0, 0, Math.PI / 4);
      put(g, box(0.22, 0.62, 0.06), dark, s * 2.3, 2.75, 0.56);
      put(g, new THREE.SphereGeometry(0.11, 10, 8), brass, s * 2.3, 4.84);
      // courses of dressed stone, every other one turned
      const course: THREE.BufferGeometry[] = [];
      for (let row = 0; row < 6; row++)
        for (let i = 0; i < 2; i++) {
          const w = (row + i) % 2 ? 0.72 : 0.42;
          course.push(
            box(w, 0.5, 1.2).translate(s * 2.3 + (i ? 0.6 - w / 2 : w / 2 - 0.6), 0.3 + row * 0.57, 0),
          );
        }
      many(g, mat("#b7b0a3"), course);
    }
    put(g, box(0.34, 1.9, 0.34), dark, 1.72, 0.7, 0.7);
    const arm = new THREE.Group();
    arm.position.set(-1.7, 1.6, 0.7);
    g.add(arm);
    for (let i = 0; i < 8; i++) put(arm, box(0.48, 0.24, 0.16), i % 2 ? cream : red, i * 0.48 + 0.1);
    put(arm, box(0.6, 0.6, 0.4), dark, -0.35, 0, 0);
    return { g, arm };
  };
  const watch = () => {
    const g = new THREE.Group(),
      b = new THREE.Group();
    b.position.y = 2.7;
    b.rotation.x = -0.24;
    g.add(b);
    put(b, cyl(2, 2, 0.6, 48), brass, 0, 0, 0, Math.PI / 2);
    put(b, new THREE.TorusGeometry(1.98, 0.17, 10, 48), steel, 0, 0, 0.3);
    const top = put(b, cyl(0.3, 0.3, 0.55, 14), steel, 0, 2.45);
    put(b, cyl(0.17, 0.17, 0.5, 10), brass, 0, 2.1);
    put(b, new THREE.TorusGeometry(0.5, 0.08, 8, 24), steel, 0, 2.95);
    put(b, cyl(0.2, 0.2, 0.4, 10), steel, 1.55, 1.55, 0, 0, 0, -0.78);
    const face = canvasTex(512, 512, (c) => {
      c.fillStyle = "#fffdf3";
      c.fillRect(0, 0, 512, 512);
      c.translate(256, 256);
      c.fillStyle = "#cf301c";
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 236, -Math.PI / 2, -Math.PI / 2 + Math.PI / 2.5);
      c.globalAlpha = 0.2;
      c.fill();
      c.globalAlpha = 1;
      for (let i = 0; i < 50; i++) {
        c.save();
        c.rotate((i / 50) * Math.PI * 2);
        c.fillStyle = "#2f3329";
        c.fillRect(-2, -238, i % 5 ? 3 : 7, i % 5 ? 16 : 32);
        c.restore();
      }
      c.font = `700 62px ${serif}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        c.fillText(String(i), Math.sin(a) * 172, -Math.cos(a) * 172);
      }
    });
    const fg = new THREE.CircleGeometry(1.86, 48);
    put(b, fg, new THREE.MeshBasicMaterial({ map: face }), 0, 0, 0.32);
    const hand = new THREE.Group();
    hand.position.z = 0.4;
    b.add(hand);
    put(hand, box(0.09, 1.9, 0.05), red, 0, 0.7);
    put(hand, cyl(0.16, 0.16, 0.1, 14), red, 0, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) put(g, box(0.3, 1.6, 0.5), wood, s * 1, 0.6, 0, 0, 0, s * 0.32);
    put(g, new THREE.DodecahedronGeometry(1.2), stone, 0, -0.3);
    return { g, hand, top };
  };
  const rocks = () => {
    const g = new THREE.Group(),
      r = rng(5);
    for (let i = 0; i < 11; i++) {
      const s = 0.35 + r() * 0.5;
      put(
        g,
        new THREE.DodecahedronGeometry(s),
        stone,
        (r() - 0.5) * 10,
        0.05,
        (r() - 0.5) * 3.4,
        r() * 3,
        r() * 3,
      );
    }
    return g;
  };
  const flag = (c: string) => {
    const g = new THREE.Group();
    put(g, cyl(0.05, 0.05, 2.5, 6), dark, 0, 1.25);
    const f = new THREE.PlaneGeometry(1.3, 0.8, 6, 1);
    f.translate(0.65, 0, 0);
    const cloth = put(g, f, mat(c, { side: THREE.DoubleSide }), 0.04, 2.05);
    return { g, cloth };
  };
  const beacon = () => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++)
      put(
        g,
        cyl(0.07, 0.1, 2.2, 6),
        dark,
        Math.cos(i * 2.1) * 0.5,
        1,
        Math.sin(i * 2.1) * 0.5,
        Math.sin(i * 2.1) * -0.22,
        0,
        Math.cos(i * 2.1) * 0.22,
      );
    put(g, cyl(0.5, 0.35, 0.4, 10), brass, 0, 2.1);
    const fire = new THREE.Group();
    fire.position.y = 2.2;
    g.add(fire);
    put(fire, cone(0.42, 1.3, 6), lamp("#f08a24"), 0, 0.6);
    put(fire, cone(0.24, 0.9, 5), lamp("#ffe08a"), 0, 0.5, 0.18);
    const rings = [0, 1, 2].map(() => {
      const m = put(
        g,
        new THREE.TorusGeometry(1, 0.03, 6, 48),
        new THREE.MeshBasicMaterial({ color: "#cf301c", transparent: true, opacity: 0 }),
        0,
        2.6,
        0,
        Math.PI / 2,
      );
      return m;
    });
    return { g, fire, rings };
  };
  /** The lip of the falls: one brass wheel works fifty small boards. The boards are instanced; the engine lets them down. */
  const sluice = () => {
    const g = new THREE.Group();
    many(g, wood, [
      box(9.6, 0.3, 0.34).translate(0, 1.1, 0),
      box(9.6, 0.2, 0.3).translate(0, 0.62, -0.06),
      box(0.42, 2.6, 0.42).translate(-4.7, 0.3, 0),
      box(0.42, 2.6, 0.42).translate(4.7, 0.3, 0),
      box(0.3, 1.9, 0.3).rotateX(-0.6).translate(-4.7, 0.2, -0.7),
      box(0.3, 1.9, 0.3).rotateX(-0.6).translate(4.7, 0.2, -0.7),
    ]);
    many(g, dark, [
      box(0.56, 0.16, 0.56).translate(-4.7, 1.66, 0),
      box(0.56, 0.16, 0.56).translate(4.7, 1.66, 0),
    ]);
    const wheel = new THREE.Group();
    wheel.position.set(4.7, 1.15, 0.5);
    g.add(wheel);
    put(wheel, new THREE.TorusGeometry(0.85, 0.1, 8, 28), brass);
    put(wheel, cyl(0.17, 0.17, 0.6, 10), brass, 0, 0, -0.05, Math.PI / 2);
    many(
      wheel,
      brass,
      [0, 1, 2, 3].map((i) => box(0.09, 1.7, 0.09).rotateZ((i * Math.PI) / 4)),
    );
    put(wheel, new THREE.SphereGeometry(0.16, 10, 8), red, 0, 0.98, 0.05);
    const boards = new THREE.InstancedMesh(box(0.13, 0.85, 0.07), cream, 50);
    boards.frustumCulled = false;
    trash.push(boards.geometry, boards);
    g.add(boards);
    return { g, wheel, boards };
  };
  const book = () => {
    const g = new THREE.Group();
    put(g, box(1.8, 2.2, 0.35), wood, 0, 0.9, 0);
    put(g, box(3.9, 0.22, 2.8), dark, 0, 2.05, 0, 0.42);
    const b = new THREE.Group();
    b.position.set(0, 2.22, 0.04);
    b.rotation.x = 0.42;
    g.add(b);
    // a ruled page with a heading and a few written lines
    const page = (head: string, lines: string[]) => {
      const map = canvasTex(512, 700, (c) => {
        c.fillStyle = "#fbf4df";
        c.fillRect(0, 0, 512, 700);
        c.lineWidth = 2;
        c.strokeStyle = "#a9c6d2";
        for (let y = 190; y < 660; y += 54) {
          c.beginPath();
          c.moveTo(34, y);
          c.lineTo(478, y);
          c.stroke();
        }
        c.strokeStyle = "#cf301c";
        c.beginPath();
        c.moveTo(34, 128);
        c.lineTo(478, 128);
        c.stroke();
        c.fillStyle = "#2f3329";
        c.font = `700 64px ${serif}`;
        c.fillText(head, 34, 104, 444);
        c.fillStyle = "#24506a";
        lines.forEach((t, i) => {
          c.font = `italic 500 46px ${serif}`;
          c.fillText(t, 38, 180 + i * 54, 436);
        });
      });
      const m = new THREE.MeshBasicMaterial({ map });
      trash.push(m);
      return m;
    };
    const wrap = (t: string, n = 21) =>
      t.split(" ").reduce<string[]>((a, w) => {
        const l = a[a.length - 1];
        if (l !== undefined && (l + " " + w).length <= n) a[a.length - 1] = l + " " + w;
        else a.push(w);
        return a;
      }, []);
    const left = page(PERSON.first, wrap(PERSON.headline)),
      right = page(PERSON.email.split("@")[0], [PERSON.phone, ...wrap(PERSON.location)]),
      front = page("Contact", [PERSON.email, "", ...wrap(PERSON.availability)]),
      back = page("Links", [PERSON.githubLabel, PERSON.linkedinLabel, PERSON.site]);
    put(b, box(3.6, 0.12, 2.5), red);
    for (const s of [-1, 1]) {
      put(b, box(1.68, 0.2, 2.3), cream, s * 0.86, 0.12);
      put(b, new THREE.PlaneGeometry(1.66, 2.28), s < 0 ? left : right, s * 0.86, 0.23, 0, -Math.PI / 2);
    }
    const leaf = new THREE.Group();
    leaf.position.y = 0.25;
    b.add(leaf);
    const lg = new THREE.PlaneGeometry(1.66, 2.28, 8, 1);
    lg.rotateX(-Math.PI / 2);
    lg.translate(0.85, 0, 0);
    put(leaf, lg, front);
    const bg = new THREE.PlaneGeometry(1.66, 2.28, 8, 1);
    bg.rotateX(-Math.PI / 2)
      .rotateZ(Math.PI)
      .translate(0.85, 0, 0);
    put(leaf, bg, back);
    put(b, box(0.09, 0.02, 2.7), red, 0.02, 0.27, 0.2);
    put(g, cyl(0.05, 0.02, 1.3, 6), brass, 1.55, 2.9, -0.2, 0.3, 0, -0.5);
    return { g, leaf };
  };
  const balloon = () => {
    const g = new THREE.Group(),
      pts = [
        [0.42, -2],
        [0.75, -1.5],
        [1.35, -0.7],
        [1.75, 0.2],
        [1.7, 0.95],
        [1.25, 1.65],
        [0.6, 2],
        [0.01, 2.08],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      geo = new THREE.LatheGeometry(pts, 24).toNonIndexed();
    const col = new Float32Array(geo.attributes.position.count * 3),
      p = geo.attributes.position,
      A = new THREE.Color("#cf301c"),
      B = new THREE.Color("#fbf1da");
    for (let i = 0; i < p.count; i += 3) {
      const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3,
        z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3,
        c = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8) % 2 ? A : B;
      for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    put(
      g,
      geo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide }),
    );
    put(g, box(0.62, 0.5, 0.62), wood, 0, -3.1);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) put(g, cyl(0.02, 0.02, 1, 4), dark, x * 0.33, -2.45, z * 0.33, 0, 0, 0);
    return g;
  };
  const serpent = () => {
    const g = new THREE.Group(),
      skin = mat("#3f7f78"),
      belly = mat("#f0c65a"),
      humps = [0, 1, 2].map((i) => {
        const h = new THREE.Group();
        put(h, new THREE.TorusGeometry(2.1 - i * 0.35, 0.75 - i * 0.14, 9, 18, Math.PI), skin);
        for (let k = 1; k < 7; k++) {
          const a = (k / 7) * Math.PI,
            R = 2.1 - i * 0.35 + 0.72 - i * 0.12;
          put(h, cone(0.3, 0.75, 4), belly, Math.cos(a) * R, Math.sin(a) * R, 0, 0, 0, a - Math.PI / 2);
        }
        h.position.x = 4.3 + i * 4.3;
        g.add(h);
        return h;
      });
    const head = new THREE.Group();
    g.add(head);
    const neck = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.2, -1.4, 0),
      new THREE.Vector3(0.7, 1.6, 0),
      new THREE.Vector3(-0.5, 3.6, 0),
      new THREE.Vector3(-0.8, 5, 0),
      new THREE.Vector3(-1.9, 5.5, 0),
    ]);
    put(head, new THREE.TubeGeometry(neck, 20, 0.7, 9), skin);
    const sk = put(head, new THREE.SphereGeometry(1, 10, 8), skin, -2.4, 5.5);
    sk.scale.set(1.35, 0.8, 0.9);
    const jaw = put(head, box(1.5, 0.22, 1), belly, -3.1, 4.95, 0, 0, 0, 0.18);
    for (const s of [-1, 1]) {
      put(head, new THREE.SphereGeometry(0.27, 10, 8), mat("#fffdf0"), -2.8, 6.05, s * 0.6);
      put(head, new THREE.SphereGeometry(0.13, 8, 6), dark, -3.0, 6.1, s * 0.78);
      put(head, cone(0.2, 0.9, 5), belly, -1.8, 6.5, s * 0.4, 0, 0, -0.4);
    }
    return { g, head, humps, jaw };
  };
  /** Five kinds of tree, each merged into one geometry with painted colours. */
  const treeKinds = () => {
    const paint = (g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0) => {
      const n = g.index ? g.toNonIndexed() : g;
      n.translate(x, y, z);
      n.deleteAttribute("uv");
      const k = new THREE.Color(c),
        a = new Float32Array(n.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) k.toArray(a, i);
      n.setAttribute("color", new THREE.BufferAttribute(a, 3));
      return n;
    };
    const trunk = (h: number, r = 0.12, c = "#6d4a30") => paint(cyl(r * 0.8, r, h, 6), c, 0, h / 2),
      ico = (r: number) => new THREE.IcosahedronGeometry(r, 1);
    const list = [
      [
        trunk(0.7),
        paint(cone(0.95, 1.2), "#3f6b45", 0, 1.1),
        paint(cone(0.75, 1.1), "#4c7a50", 0, 1.75),
        paint(cone(0.5, 1), "#5d8c5c", 0, 2.4),
      ],
      [
        trunk(1.1, 0.14),
        paint(ico(0.85), "#7d9f6a", 0, 1.7),
        paint(ico(0.55), "#8fb077", 0.55, 1.4, 0.2),
        paint(ico(0.5), "#6f925e", -0.5, 1.4, -0.2),
      ],
      [trunk(0.6), paint(new THREE.SphereGeometry(0.5, 8, 7).scale(1, 2.5, 1), "#56794a", 0, 1.7)],
      [
        trunk(1.5, 0.1, "#efe9da"),
        paint(ico(0.6).scale(1, 1.4, 1), "#d9b04a", 0, 2),
        paint(ico(0.35), "#e6c469", 0.3, 1.45),
      ],
      [
        trunk(1.7, 0.13, "#8a5432"),
        paint(ico(1).scale(1.25, 0.42, 1.25), "#b9623a", 0, 1.9),
        paint(ico(0.6).scale(1.2, 0.45, 1.2), "#cb7a4b", 0.1, 2.35),
      ],
    ].map((parts) => {
      const g = mergeGeometries(parts)!;
      g.computeVertexNormals();
      trash.push(g);
      return g;
    });
    return { list, mat: mat("#ffffff", { vertexColors: true }) };
  };
  return {
    put,
    mat,
    camp,
    hut,
    gate,
    watch,
    rocks,
    flag,
    beacon,
    sluice,
    book,
    balloon,
    serpent,
    treeKinds,
    boulder: () => {
      const g = new THREE.Group();
      put(g, new THREE.DodecahedronGeometry(1.25, 0), mat("#8d8377"));
      put(g, new THREE.DodecahedronGeometry(0.8, 0), stone, 0.45, 0.35, 0.3, 0.6);
      return g;
    },
    dispose() {
      trash.forEach((t) => t.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
