/* The products on the shelves. Every piece of work has a pack of its own shape and material. All stand on y = 0. */
import * as THREE from "three";
import { INK, type Kit, type Paint } from "./kit";

export type PackId =
  "akin" | "tradyon" | "delivo" | "fieldops" | "ehr" | "ecommerce" | "ticketing" | "copytrading";

/** A foil bag: two sheets, blown up in the middle, with flat crimped ends. */
export function pouchGeometry(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, 0.02, 18, 24, 1),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / (w / 2),
      y = p.getY(i) / (h / 2),
      side = Math.sign(p.getZ(i));
    const end = Math.min(1, Math.max(0, (0.86 - Math.abs(y)) / 0.5)),
      puff = Math.sqrt(Math.max(0, 1 - x * x)) * Math.sqrt(end * (2 - end));
    const crease = Math.sin(x * 21) * 0.018 * (1 - end) + Math.sin(x * 9 + y * 3) * 0.02 * end;
    p.setZ(i, side * (puff * d * 0.5 + 0.012) + crease);
    p.setX(i, p.getX(i) * (1 - 0.06 * puff));
  }
  g.translate(0, h / 2, 0);
  g.computeVertexNormals();
  return g;
}

export function createPacks(kit: Kit) {
  const { mat, mesh, box, cyl, print, words, round, keep } = kit;
  const front = (g: THREE.Group, w: number, h: number, y: number, z: number, draw: Paint) => {
    const f = print(w, h, draw, 110).mesh;
    f.position.set(0, y + h / 2, z);
    g.add(f);
    return f;
  };
  const make: Record<PackId, () => THREE.Group> = {
    akin() {
      const g = new THREE.Group(),
        art = kit.texture(256, 384, (c, W, H) => {
          c.fillStyle = "#ff3f93";
          c.fillRect(0, 0, W, H);
          const dots = ["#ffd23e", "#ffffff", "#2b4bff", "#19c6b0"];
          for (let i = 0; i < 46; i++) {
            c.fillStyle = dots[i % 4];
            c.save();
            c.translate((i * 71) % W, 40 + ((i * 113) % (H - 80)));
            c.rotate(i);
            c.fillRect(-5, -9, 10, 18);
            c.restore();
          }
          round(c, 18, H * 0.34, W - 36, H * 0.3, 60, "#fff");
          words(c, "AKIN", W / 2, H * 0.49, 74, "#ff3f93", { align: "center", max: W - 60 });
          c.fillStyle = "#ffd23e";
          c.fillRect(0, 0, W, 24);
          c.fillRect(0, H - 24, W, 24);
        });
      const m = keep(new THREE.MeshStandardMaterial({ map: art.tex, roughness: 0.26, metalness: 0.25 }));
      g.add(mesh(keep(pouchGeometry(1.75, 2.6, 1.05)), m));
      return g;
    },
    tradyon() {
      const g = new THREE.Group(),
        green = mat("#0f9d6c", 0.45);
      g.add(box(1.4, 1.75, 1.3, green, 0, 0, 0, 0.04));
      const s = new THREE.Shape([
        new THREE.Vector2(-0.65, 0),
        new THREE.Vector2(0.65, 0),
        new THREE.Vector2(0.03, 0.62),
        new THREE.Vector2(-0.03, 0.62),
      ]);
      const roof = keep(new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false }));
      roof.translate(0, 0, -0.7);
      roof.rotateY(Math.PI / 2);
      g.add(mesh(roof, mat("#ffffff", 0.45), 0, 1.75, 0), box(1.4, 0.3, 0.08, "#ffd23e", 0, 2.32, 0, 0.03));
      front(g, 1.34, 1.66, 0.04, 0.665, (c, W, H) => {
        words(c, "TRADYON", W / 2, H * 0.2, H * 0.15, "#fff", { align: "center", max: W * 0.9 });
        const col = ["#ffd23e", "#fff", "#ff7a3d", "#9ff0cf"];
        [0.28, 0.5, 0.38, 0.62].forEach((k, i) =>
          round(c, W * (0.12 + i * 0.2), H * (0.96 - k), W * 0.15, H * k, 8, col[i]),
        );
      });
      return g;
    },
    delivo() {
      const g = new THREE.Group(),
        kraft = mat("#cf9a5f", 0.85);
      g.add(
        box(1.9, 1.55, 1.4, kraft, 0, 0, 0, 0.05),
        box(0.36, 1.57, 1.42, mat("#ff7a1f", 0.4), -0.45, 0, 0, 0.05),
      );
      front(g, 1.1, 0.95, 0.3, 0.722, (c, W, H) => {
        round(c, 0, 0, W, H, 10, "#fff");
        words(c, "DELIVO", W / 2, H * 0.26, H * 0.24, INK, { align: "center", max: W * 0.9 });
        for (let i = 0, x = W * 0.12; x < W * 0.86; i++) {
          const b = 3 + ((i * 7) % 5);
          c.fillRect(x, H * 0.48, b, H * 0.4);
          x += b + 3 + ((i * 5) % 4);
        }
      }).position.x = 0.32;
      return g;
    },
    fieldops() {
      const g = new THREE.Group(),
        metal = mat("#d9d3c0", 0.25, 0.75);
      const art = kit.texture(1024, 340, (c, W, H) => {
        c.fillStyle = "#1c3d6e";
        c.fillRect(0, 0, W, H);
        c.fillStyle = "#f4e7c5";
        c.fillRect(0, H * 0.12, W, 8);
        c.fillRect(0, H * 0.85, W, 8);
        for (const x of [0.25, 0.75]) {
          round(c, W * x - 150, H * 0.22, 300, H * 0.54, 24, "#f4e7c5");
          words(c, "FIELD OPS", W * x, H * 0.42, 48, "#1c3d6e", { align: "center", max: 268 });
          words(c, "FoxPro ERP", W * x, H * 0.62, 36, "#c2402c", { align: "center", body: true });
        }
      });
      const side = keep(new THREE.CylinderGeometry(0.88, 0.88, 1.75, 48, 1, true));
      const m = mesh(
        side,
        keep(new THREE.MeshStandardMaterial({ map: art.tex, roughness: 0.35, metalness: 0.2 })),
        0,
        0.98,
        0,
      );
      m.rotation.y = Math.PI * 1.5;
      g.add(
        m,
        cyl(0.93, 0.93, 0.14, metal, 0, 0, 0, 48),
        cyl(0.95, 0.95, 0.3, metal, 0, 1.78, 0, 48),
        cyl(0.8, 0.86, 0.08, metal, 0, 2.08, 0, 48),
      );
      return g;
    },
    ehr() {
      const g = new THREE.Group(),
        foil = mat("#dfe3ee", 0.2, 0.85);
      g.add(box(1.75, 2.5, 0.09, foil, 0, 0, 0, 0.04));
      front(g, 1.7, 0.6, 1.86, 0.055, (c, W, H) => {
        round(c, 0, 0, W, H, 16, "#7a5cff");
        words(c, "EHR", W / 2, H * 0.54, H * 0.7, "#fff", { align: "center" });
      });
      const cap = keep(new THREE.CapsuleGeometry(0.17, 0.2, 6, 14));
      cap.rotateZ(Math.PI / 2);
      for (let i = 0; i < 6; i++)
        g.add(
          mesh(
            cap,
            mat(i % 2 ? "#ff5a4d" : "#7a5cff", 0.18),
            -0.42 + (i % 2) * 0.84,
            0.38 + Math.floor(i / 2) * 0.58,
            0.16,
          ),
        );
      return g;
    },
    ecommerce() {
      const g = new THREE.Group(),
        cols = ["#12b9c9", "#ffffff", "#ff7a3d"];
      for (let y = 0; y < 5; y++)
        for (let x = 0; x < 4; x++)
          g.add(box(0.44, 0.44, 1.25, mat(cols[(x + y) % 3], 0.4), -0.69 + x * 0.46, y * 0.46, 0, 0.05));
      front(g, 1.88, 0.86, 0.72, 0.66, (c, W, H) => {
        c.fillStyle = INK;
        c.fillRect(0, 0, W, H);
        words(c, "×500", W / 2, H * 0.4, H * 0.56, "#ffd23e", { align: "center" });
        words(c, "Checkout", W / 2, H * 0.79, H * 0.25, "#fff", { align: "center", body: true });
      });
      return g;
    },
    ticketing() {
      const g = new THREE.Group();
      for (let i = 0; i < 9; i++) {
        const t = box(1.8, 0.07, 1.15, mat(i % 2 ? "#ffffff" : "#ff4b3e", 0.6), 0, i * 0.075, 0, 0.03);
        t.rotation.y = Math.sin(i * 1.7) * 0.05;
        g.add(t);
      }
      for (let i = 0; i < 3; i++) {
        const t = box(1.55, 0.62, 0.05, mat("#ff4b3e", 0.55), 0, 0.66 + i * 0.6, i % 2 ? -0.07 : 0.07, 0.03);
        t.rotation.x = i % 2 ? 0.2 : -0.2;
        const f = print(
          1.45,
          0.54,
          (c, W, H) => {
            words(c, i === 1 ? "50 AT ONCE" : "TICKETING", W / 2, H * 0.52, H * 0.36, "#fff", {
              align: "center",
              max: W * 0.8,
            });
            c.fillStyle = "#fff";
            for (let k = 0; k < 6; k++)
              (c.fillRect(W * 0.05, H * (0.1 + k * 0.14), 5, 7),
                c.fillRect(W * 0.93, H * (0.1 + k * 0.14), 5, 7));
          },
          110,
        ).mesh;
        f.position.set(0, 0, 0.035);
        t.add(f);
        g.add(t);
      }
      return g;
    },
    copytrading() {
      const g = new THREE.Group();
      const pts = [
        [0, 0],
        [0.4, 0],
        [0.45, 0.06],
        [0.45, 1.25],
        [0.38, 1.55],
        [0.2, 1.8],
        [0.17, 2.05],
        [0.17, 2.12],
        [0, 2.12],
      ].map(([x, y]) => new THREE.Vector2(x, y));
      const bottle = keep(new THREE.LatheGeometry(pts, 36));
      (["#ffd21f", "#7b4dff"] as const).forEach((c, i) => {
        const x = i ? 0.47 : -0.47;
        g.add(
          mesh(bottle, mat(c, 0.16), x, 0, 0),
          cyl(0.21, 0.21, 0.24, i ? "#ffd21f" : "#7b4dff", x, 2.08, 0),
        );
      });
      const band = box(1.96, 0.78, 0.98, mat("#ffffff", 0.5), 0, 0.42, 0, 0.3);
      g.add(band);
      front(g, 1.5, 0.66, 0.48, 0.497, (c, W, H) => {
        words(c, "COPY", W / 2, H * 0.3, H * 0.42, "#7b4dff", { align: "center" });
        words(c, "TRADING", W / 2, H * 0.72, H * 0.34, INK, { align: "center", max: W * 0.95 });
      });
      return g;
    },
  };
  const flavour = (i: number, name: string, color: string) => {
    const g = new THREE.Group();
    const lab = (w: number, h: number, y: number, z: number) =>
      front(g, w, h, y, z, (c, W, H) => {
        round(c, 0, 0, W, H, 12, "#fff");
        words(c, name, W / 2, H * 0.54, H * 0.5, INK, { align: "center", max: W * 0.88 });
      });
    if (i === 0)
      (g.add(mesh(keep(pouchGeometry(1.15, 1.8, 0.7)), mat(color, 0.28, 0.2))), lab(0.94, 0.42, 0.62, 0.4));
    else if (i === 1) (g.add(box(1, 1.7, 0.7, color, 0, 0, 0, 0.05)), lab(0.86, 0.42, 0.7, 0.36));
    else if (i === 2)
      (g.add(cyl(0.46, 0.46, 1.3, color, 0, 0.06, 0), cyl(0.44, 0.44, 1.42, mat("#dfe3ee", 0.25, 0.8))),
        lab(0.7, 0.42, 0.5, 0.48));
    else if (i === 3)
      (g.add(
        cyl(0.4, 0.42, 1.25, mat(color, 0.15)),
        cyl(0.17, 0.38, 0.35, mat(color, 0.15), 0, 1.25),
        cyl(0.2, 0.2, 0.2, "#fff", 0, 1.6),
      ),
        lab(0.72, 0.42, 0.44, 0.43));
    else (g.add(box(1.02, 1.45, 0.34, color, 0, 0, 0, 0.16)), lab(0.86, 0.42, 0.55, 0.18));
    return g;
  };
  return { make: (id: PackId) => make[id](), flavour };
}
export type Packs = ReturnType<typeof createPacks>;
