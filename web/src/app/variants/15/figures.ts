/* The flat drawings. Each one is cut into shards by engine.ts and only joins up again from its sweet spot. */
import { PERSON, SKILLS, project, role, type Metric } from "../_shared/content";
export const P = {
  cobalt: "#1b2cc1",
  vermilion: "#f03a1f",
  yellow: "#ffc800",
  green: "#00875a",
  pink: "#ff8fb1",
  ink: "#17171c",
  white: "#ffffff",
};
export const PAINTS = [P.cobalt, P.vermilion, P.yellow, P.green, P.pink];
type G = CanvasRenderingContext2D;
export type Cut = { kind: "tri" | "strips" | "columns"; nx: number; ny: number };
export type Figure = {
  w: number;
  h: number;
  /** width in metres at the drawing plane */ size: number;
  cut: Cut;
  color: string;
  draw: (g: G, font: string) => void;
  shadow: Metric;
};
const cutout = (g: G, f: () => void) => {
  g.save();
  g.globalCompositeOperation = "destination-out";
  f();
  g.restore();
};
const disc = (g: G, x: number, y: number, r: number) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
};
const poly = (g: G, p: number[]) => {
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
};
const rr = (g: G, x: number, y: number, w: number, h: number, r: number | number[]) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const word = (g: G, font: string, t: string, x: number, y: number, h: number, maxW: number) => {
  g.font = `900 ${h}px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  const m = g.measureText(t),
    k = maxW / m.width,
    cap = m.actualBoundingBoxAscent;
  g.save();
  g.translate(x, y);
  g.scale(k, h / cap);
  g.fillText(t, 0, 0);
  g.restore();
};
const sum = SKILLS.reduce((a, s) => a + s.items.length, 0);

export const FIGURES: Figure[] = [
  {
    w: 1400,
    h: 700,
    size: 7,
    cut: { kind: "tri", nx: 11, ny: 6 },
    color: P.vermilion,
    shadow: { value: "3+", label: "years shipping" },
    draw(g, f) {
      g.fillStyle = P.vermilion;
      word(g, f, PERSON.first.toUpperCase(), 700, 680, 660, 1380);
    },
  },
  {
    w: 1200,
    h: 800,
    size: 6.2,
    cut: { kind: "tri", nx: 9, ny: 6 },
    color: P.green,
    shadow: { value: "2×", label: "founding engineer" },
    draw(g) {
      const lid = (o: number) => {
        g.beginPath();
        g.moveTo(20 + o, 430);
        g.quadraticCurveTo(600, -70 + o * 1.5, 1180 - o, 430);
        g.quadraticCurveTo(600, 930 - o * 1.5, 20 + o, 430);
        g.fill();
      };
      g.fillStyle = P.green;
      lid(0);
      cutout(g, () => lid(95));
      g.fillStyle = P.green;
      disc(g, 600, 430, 205);
      g.fillStyle = P.ink;
      disc(g, 600, 430, 104);
      cutout(g, () => disc(g, 672, 352, 50));
      g.strokeStyle = P.green;
      g.lineWidth = 44;
      for (const [a, b, c, d] of [
        [180, 190, 118, 104],
        [385, 86, 352, 10],
        [600, 60, 600, -30],
        [815, 86, 848, 10],
        [1020, 190, 1082, 104],
      ]) {
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(c, d);
        g.stroke();
      }
    },
  },
  {
    w: 1200,
    h: 900,
    size: 6.2,
    cut: { kind: "tri", nx: 9, ny: 7 },
    color: P.cobalt,
    shadow: role("delivo").metrics[1],
    draw(g) {
      g.fillStyle = P.cobalt;
      poly(g, [30, 560, 1170, 560, 1050, 780, 170, 780]);
      rr(g, 180, 300, 170, 230, 8);
      rr(g, 205, 180, 70, 100, 6);
      cutout(g, () => {
        rr(g, 212, 340, 44, 44, 4);
        rr(g, 276, 340, 44, 44, 4);
      });
      const c = [P.vermilion, P.yellow, P.cobalt, P.pink, P.green, P.vermilion, P.yellow];
      let k = 0;
      for (const [x, y] of [
        [380, 420],
        [600, 420],
        [820, 420],
        [380, 295],
        [600, 295],
        [820, 295],
        [600, 170],
      ]) {
        g.fillStyle = c[k++];
        rr(g, x, y, 205, 112, 4);
        cutout(g, () => {
          for (let i = 1; i < 6; i++) g.fillRect(x + i * 34 - 3, y + 18, 7, 76);
        });
      }
      g.strokeStyle = P.cobalt;
      g.lineWidth = 34;
      g.lineCap = "round";
      g.beginPath();
      for (let x = 40; x <= 1160; x += 8) g.lineTo(x, 852 + Math.sin((x - 40) / 44.6) * 20);
      g.stroke();
      cutout(g, () => {
        for (let i = 0; i < 3; i++) disc(g, 290 + i * 100, 660, 25);
      });
    },
  },
  {
    w: 1100,
    h: 950,
    size: 5.6,
    cut: { kind: "tri", nx: 8, ny: 7 },
    color: P.yellow,
    shadow: role("tradyon").metrics[0],
    draw(g) {
      g.fillStyle = P.yellow;
      rr(g, 30, 30, 1040, 700, 90);
      poly(g, [190, 700, 480, 700, 200, 930]);
      g.fillStyle = P.ink;
      [150, 250, 200, 350, 460].forEach((h, i) => rr(g, 170 + i * 160, 630 - h, 112, h, 6));
      g.strokeStyle = P.vermilion;
      g.lineWidth = 36;
      g.lineJoin = "round";
      g.lineCap = "round";
      g.beginPath();
      [
        [160, 410],
        [386, 290],
        [546, 340],
        [720, 190],
        [890, 105],
      ].forEach(([x, y]) => g.lineTo(x, y));
      g.stroke();
    },
  },
  {
    w: 800,
    h: 1100,
    size: 4,
    cut: { kind: "tri", nx: 7, ny: 9 },
    color: P.pink,
    shadow: role("akin").metrics[0],
    draw(g) {
      g.fillStyle = P.pink;
      g.beginPath();
      g.moveTo(400, 1080);
      g.bezierCurveTo(330, 860, 30, 700, 30, 400);
      g.arc(400, 390, 370, Math.PI, 0);
      g.bezierCurveTo(770, 700, 470, 860, 400, 1080);
      g.fill();
      g.fillStyle = P.vermilion;
      disc(g, 400, 390, 215);
      cutout(g, () => disc(g, 400, 390, 98));
    },
  },
  {
    w: 1000,
    h: 1000,
    size: 5,
    cut: { kind: "tri", nx: 8, ny: 8 },
    color: P.vermilion,
    shadow: project("fieldops").metric,
    draw(g) {
      g.fillStyle = P.vermilion;
      g.beginPath();
      g.moveTo(60, 30);
      g.lineTo(810, 30);
      g.lineTo(970, 190);
      g.lineTo(970, 970);
      g.lineTo(30, 970);
      g.lineTo(30, 30);
      g.fill();
      cutout(g, () => {
        rr(g, 170, 500, 660, 410, 14);
        rr(g, 250, 30, 470, 300, [0, 0, 14, 14]);
      });
      g.fillStyle = P.ink;
      rr(g, 285, 30, 400, 265, [0, 0, 8, 8]);
      cutout(g, () => rr(g, 555, 75, 80, 175, 6));
      g.fillStyle = P.vermilion;
      for (let i = 0; i < 3; i++) g.fillRect(235, 590 + i * 100, i === 2 ? 330 : 530, 36);
    },
  },
  {
    w: 1300,
    h: 620,
    size: 6.6,
    cut: { kind: "tri", nx: 11, ny: 5 },
    color: P.green,
    shadow: project("ehr").metric,
    draw(g) {
      g.fillStyle = P.green;
      disc(g, 300, 310, 285);
      rr(g, 520, 245, 750, 130, 12);
      rr(g, 960, 330, 90, 210, 8);
      rr(g, 1120, 330, 110, 260, 8);
      cutout(g, () => disc(g, 235, 310, 118));
      g.fillStyle = P.yellow;
      g.fillRect(455, 292, 740, 36);
    },
  },
  {
    w: 900,
    h: 1080,
    size: 4.4,
    cut: { kind: "tri", nx: 7, ny: 9 },
    color: P.cobalt,
    shadow: project("ecommerce").metric,
    draw(g) {
      g.fillStyle = P.cobalt;
      rr(g, 355, 15, 190, 86, 12);
      rr(g, 410, 85, 80, 110, 0);
      g.save();
      g.translate(775, 250);
      g.rotate(0.72);
      rr(g, -52, -62, 104, 100, 10);
      g.restore();
      disc(g, 450, 640, 425);
      cutout(g, () => disc(g, 450, 640, 330));
      g.fillStyle = P.yellow;
      g.beginPath();
      g.moveTo(450, 640);
      g.arc(450, 640, 290, -Math.PI / 2, -0.12);
      g.fill();
      g.fillStyle = P.cobalt;
      for (let i = 0; i < 12; i++) {
        g.save();
        g.translate(450, 640);
        g.rotate((i * Math.PI) / 6);
        g.fillRect(-12, -318, 24, i % 3 ? 34 : 66);
        g.restore();
      }
      g.save();
      g.translate(450, 640);
      g.rotate(1.45);
      g.fillStyle = P.vermilion;
      rr(g, -19, -285, 38, 340, 19);
      g.restore();
      g.fillStyle = P.ink;
      disc(g, 450, 640, 44);
    },
  },
  {
    w: 1300,
    h: 660,
    size: 6.6,
    cut: { kind: "strips", nx: 50, ny: 1 },
    color: P.yellow,
    shadow: project("ticketing").metric,
    draw(g, f) {
      g.fillStyle = P.yellow;
      rr(g, 15, 40, 1270, 580, 26);
      cutout(g, () => {
        disc(g, 15, 330, 74);
        disc(g, 1285, 330, 74);
        for (let y = 82; y < 610; y += 56) rr(g, 926, y, 14, 32, 7);
      });
      g.fillStyle = P.ink;
      word(g, f, "50", 510, 520, 380, 560);
      for (let i = 0, x = 1000; x < 1170; i++) {
        const w = [16, 8, 26, 10, 18][i % 5];
        g.fillRect(x, 130, w, 400);
        x += w + 12;
      }
      g.strokeStyle = P.ink;
      g.lineWidth = 12;
      g.strokeRect(120, 90, 770, 480);
    },
  },
  {
    w: 1100,
    h: 940,
    size: 5.6,
    cut: { kind: "tri", nx: 9, ny: 8 },
    color: P.vermilion,
    shadow: project("copytrading").metric,
    draw(g) {
      g.fillStyle = P.vermilion;
      poly(g, [40, 145, 690, 145, 690, 10, 1070, 230, 690, 450, 690, 315, 40, 315]);
      g.fillStyle = P.pink;
      poly(g, [1060, 625, 410, 625, 410, 490, 30, 710, 410, 930, 410, 795, 1060, 795]);
    },
  },
  {
    w: 1300,
    h: 960,
    size: 6.4,
    cut: { kind: "columns", nx: 5, ny: 11 },
    color: P.pink,
    shadow: { value: String(sum), label: "tools on the plate" },
    draw(g, f) {
      const c = [P.cobalt, P.vermilion, P.yellow, P.green, P.pink],
        most = Math.max(...SKILLS.map((x) => x.items.length));
      // a column is as tall as the number of tools in its group
      SKILLS.forEach((x, i) => {
        const name = x.id === "ai" ? "AI" : x.id.toUpperCase(),
          tall = (960 * x.items.length) / most;
        g.fillStyle = c[i];
        g.fillRect(i * 260 + 12, 960 - tall, 236, tall);
        g.save();
        g.translate(i * 260 + 130, 960 - tall / 2);
        g.rotate(-Math.PI / 2);
        g.fillStyle = i === 2 || i === 4 ? P.ink : P.white;
        word(g, f, name, 0, 84, 168, Math.min(tall - 70, 140 + name.length * 75));
        g.restore();
      });
    },
  },
  {
    w: 1200,
    h: 980,
    size: 5.7,
    cut: { kind: "tri", nx: 9, ny: 7 },
    color: P.cobalt,
    shadow: { value: "@", label: PERSON.email },
    draw(g) {
      // a letter halfway out of its envelope
      g.fillStyle = P.cobalt;
      poly(g, [20, 420, 600, 40, 1180, 420]);
      g.fillStyle = P.pink;
      rr(g, 150, 110, 900, 640, 10);
      g.fillStyle = P.ink;
      rr(g, 235, 190, 330, 34, 6);
      for (let i = 0; i < 3; i++) rr(g, 235, 270 + i * 66, i === 2 ? 520 : 730, 20, 6);
      g.fillStyle = P.cobalt;
      poly(g, [20, 420, 600, 760, 1180, 420, 1180, 960, 20, 960]);
      cutout(g, () => {
        g.strokeStyle = "#000";
        g.lineWidth = 20;
        g.beginPath();
        g.moveTo(20, 960);
        g.lineTo(470, 684);
        g.moveTo(1180, 960);
        g.lineTo(730, 684);
        g.stroke();
      });
      g.fillStyle = P.vermilion;
      disc(g, 600, 735, 118);
      g.fillStyle = P.white;
      word(g, "sans-serif", "@", 600, 786, 108, 120);
    },
  },
];
export const HI: Figure = {
  w: 900,
  h: 700,
  size: 3.4,
  cut: { kind: "tri", nx: 7, ny: 5 },
  color: P.cobalt,
  shadow: { value: "", label: "" },
  draw(g, f) {
    g.fillStyle = P.cobalt;
    word(g, f, "hi", 450, 670, 640, 640);
  },
};
export const COUNT = FIGURES.length;
