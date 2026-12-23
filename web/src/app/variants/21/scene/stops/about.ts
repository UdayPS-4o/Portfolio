import { CAPABILITIES } from "../../../_shared/content";
import { C, type Build } from "../kit";
import { formation, paint, stamp, type Spot } from "../shapes";

const COUNT = 1800;
/** One very large person made of 1,800 small ones. Each thing he does turns the crowd into its picture. */
export const about: Build = (kit, root) => {
  const round = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  const skin = "#d99a6c",
    armCount = 190;
  const body = stamp(
      34,
      50,
      (g) => {
        round(g, -8.6, 2, 7.6, 22, 3, C.cobalt);
        round(g, 1, 2, 7.6, 22, 3, C.cobalt);
        round(g, -10, -11, 20, 18, 5, C.coral);
        round(g, 10.6, -10.4, 5, 16, 2.5, C.coral);
        dot(g, 13.1, 6.4, 2.3, skin);
        dot(g, 0, -17.6, 6, skin);
        g.fillStyle = C.ink;
        g.beginPath();
        g.arc(0, -18.4, 6.4, Math.PI * 0.98, Math.PI * 2.02);
        g.fill();
        dot(g, -2.2, -16.6, 0.8, C.ink);
        dot(g, 2.2, -16.6, 0.8, C.ink);
      },
      { count: COUNT - armCount, seed: 2 },
    ),
    arm = stamp(
      8,
      40,
      (g) => {
        round(g, -2.5, -15, 5, 16, 2.5, C.coral);
        dot(g, 0, -17, 3, skin);
      },
      { count: armCount, seed: 3 },
    );
  const pictures: Spot[][] = [
    stamp(
      46,
      44,
      (g) => {
        round(g, -21, -17, 32, 24, 2, C.cobalt);
        round(g, -19, -13, 28, 18, 1, C.butter);
        round(g, -16, -10, 12, 5, 1, C.coral);
        round(g, -16, -3, 21, 2, 1, C.cobalt);
        round(g, -16, 1, 15, 2, 1, C.cobalt);
        g.clearRect(5, -8, 18, 30);
        round(g, 6.5, -7, 14, 27, 3, C.coral);
        round(g, 8.5, -3, 10, 18, 1, C.cream);
        round(g, 10, 5, 7, 3, 1, C.leaf);
      },
      { count: COUNT, seed: 4 },
    ),
    stamp(
      44,
      44,
      (g) => {
        g.fillStyle = C.leaf;
        for (let i = 0; i < 8; i++) {
          g.save();
          g.rotate((i / 8) * Math.PI * 2);
          g.fillRect(-3.4, -20.5, 6.8, 9);
          g.restore();
        }
        dot(g, 0, 0, 15, C.leaf);
        g.globalCompositeOperation = "destination-out";
        dot(g, 0, 0, 9, "#000");
        g.globalCompositeOperation = "source-over";
        g.fillStyle = C.coral;
        g.beginPath();
        g.moveTo(-3.4, -5);
        g.lineTo(5.2, 0);
        g.lineTo(-3.4, 5);
        g.fill();
      },
      { count: COUNT, seed: 5 },
    ),
    stamp(
      46,
      46,
      (g) => {
        g.lineCap = "round";
        g.strokeStyle = C.coral;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(9, 9);
        g.lineTo(18.5, 18.5);
        g.stroke();
        g.strokeStyle = C.ink;
        g.lineWidth = 4;
        g.beginPath();
        g.arc(-4, -4, 15, 0, 7);
        g.stroke();
        const rows = ["110100", "001011", "101101", "010010"];
        rows.forEach((row, j) =>
          [...row].forEach((b, i) => {
            if (b === "1") round(g, -14 + i * 3.5, -11 + j * 4, 2.8, 2.6, 0.4, j === 2 ? C.leaf : C.cobalt);
          }),
        );
      },
      { count: COUNT, seed: 6 },
    ),
    stamp(
      48,
      44,
      (g) => {
        round(g, -21, -18, 42, 28, 6, C.cobalt);
        g.beginPath();
        g.moveTo(-14, 8);
        g.lineTo(-14, 19);
        g.lineTo(-2, 8);
        g.fill();
        [6, 11, 8, 16].forEach((h, i) =>
          round(g, -13 + i * 7, 6 - h, 5, h, 0.8, [C.butter, C.coral, C.white, C.butter][i]),
        );
      },
      { count: COUNT, seed: 7 },
    ),
  ];
  const crowd = formation(COUNT);
  let shown = -1,
    since = 0,
    time = 0;
  const wear = (list: Spot[], from = 0) => list.forEach((p, i) => paint(crowd, from + i, p.c!));
  const greet = () => {
    wear(body);
    wear(arm, body.length);
  };
  greet();
  root.add(kit.flat(kit.disc(28), "#ffe9b8"));
  const names = CAPABILITIES.map((c) => {
    const m = kit.word(c.title, kit.portrait ? 4.4 : 3, C.ink);
    m.position.set(0, 0.06, kit.portrait ? 27 : 25.6);
    m.visible = false;
    root.add(m);
    return m;
  });
  const hello = kit.word("What Uday does", kit.portrait ? 4.4 : 3, C.ink);
  hello.position.set(0, 0.06, kit.portrait ? 27 : 25.6);
  root.add(hello);
  return {
    crowd,
    ground: "#fff3dc",
    cam: { at: [0, 0, 1.6], az: -0.1, el: 1.02, w: 54, h: 49 },
    rogue: { reach: 32, z: 30 },
    update({ t }) {
      time = t;
      if (shown >= 0 && t - since > 9) {
        shown = -1;
        greet();
      }
      names.forEach((m, i) => (m.visible = i === shown));
      hello.visible = shown < 0;
      if (shown < 0) {
        body.forEach((p, k) => {
          crowd.x[k] = p.x;
          crowd.z[k] = p.z;
        });
        const a = -0.72 + Math.sin(t * 4.4) * 0.34,
          c = Math.cos(a),
          s = Math.sin(a);
        arm.forEach((p, i) => {
          const k = body.length + i;
          crowd.x[k] = -10.4 + p.x * c - p.z * s;
          crowd.z[k] = -7.6 + p.x * s + p.z * c;
        });
      } else {
        const a = shown === 1 ? (t - since) * 0.35 : 0,
          c = Math.cos(a),
          s = Math.sin(a);
        pictures[shown].forEach((p, k) => {
          const turning = shown === 1 && Math.hypot(p.x, p.z) > 8.5;
          crowd.x[k] = turning ? p.x * c - p.z * s : p.x;
          crowd.z[k] = turning ? p.x * s + p.z * c : p.z;
        });
      }
    },
    act(choice = (shown + 1) % 4) {
      shown = choice;
      since = time;
      wear(pictures[choice]);
    },
    who: () => (shown < 0 ? "One of 1,800 people waving." : `Part of: ${CAPABILITIES[shown].title}.`),
  };
};
