import * as THREE from "three";
import { rng } from "../_shared/kit";
import { SKILLS } from "../_shared/content";

const RED = "#fc3d21",
  WHITE = "#f7f7f5",
  BLACK = "#141414";
export type Fonts = { worm: string; sans: string };

function make(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
function panels(g: CanvasRenderingContext2D, w: number, h: number, rows: number, cols: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const v = r();
      g.fillStyle = `rgba(60,64,72,${v * 0.045})`;
      g.fillRect((j * w) / cols, (i * h) / rows, w / cols, h / rows);
    }
  g.strokeStyle = "rgba(40,42,48,.32)";
  g.lineWidth = 2;
  for (let i = 1; i < rows; i++) {
    const y = Math.round((i * h) / rows);
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.stroke();
  }
  g.strokeStyle = "rgba(40,42,48,.2)";
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < cols; j++) {
      const x = ((j + (i % 2) * 0.5) * w) / cols;
      g.beginPath();
      g.moveTo(x, (i * h) / rows);
      g.lineTo(x, ((i + 1) * h) / rows);
      g.stroke();
    }
  g.fillStyle = "rgba(40,42,48,.4)";
  for (let i = 1; i < rows; i++)
    for (let k = 0; k < 90; k++) g.fillRect((k * w) / 90, (i * h) / rows - 6, 2, 2);
}
/** Frost streaks around the cryogenic tanks. */
function frost(g: CanvasRenderingContext2D, w: number, y0: number, y1: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < 240; i++) {
    const x = r() * w,
      y = y0 + r() * (y1 - y0),
      l = 20 + r() * 90;
    const gr = g.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, "rgba(214,232,242,.5)");
    gr.addColorStop(1, "rgba(214,232,242,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, 2 + r() * 7, l);
  }
}
const vertical = (
  g: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  font: string,
  fill: string,
  spacing = "0px",
) => {
  g.save();
  g.translate(x, y);
  g.rotate(-Math.PI / 2);
  g.font = font;
  g.fillStyle = fill;
  g.textAlign = "center";
  g.textBaseline = "middle";
  (g as unknown as { letterSpacing: string }).letterSpacing = spacing;
  g.fillText(s, 0, 0);
  g.restore();
};

export function stage1Texture(f: Fonts) {
  return make(1024, 1536, (g, w, h) => {
    g.fillStyle = WHITE;
    g.fillRect(0, 0, w, h);
    panels(g, w, h, 9, 8, 3);
    frost(g, w, 120, 1100, 5);
    g.fillStyle = BLACK;
    g.fillRect(0, h - 92, w, 92);
    for (let i = 0; i < 4; i++) g.fillRect(i * 256, h - 230, 128, 140);
    g.fillStyle = RED;
    g.fillRect(0, h - 260, w, 18);
    g.fillRect(0, 26, w, 34);
    // name, twice, so it reads from either side
    for (const x of [512, 0, 1024]) {
      vertical(g, "UDAY", x, 660, `700 262px ${f.worm}`, RED, "-14px");
    }
    for (const x of [256, 768]) {
      // tricolour decal
      const W = 120,
        H = 27,
        X = x - 60,
        Y = 180;
      g.fillStyle = "#ff8a2b";
      g.fillRect(X, Y, W, H);
      g.fillStyle = "#fff";
      g.fillRect(X, Y + H, W, H);
      g.fillStyle = "#1a8a3c";
      g.fillRect(X, Y + 2 * H, W, H);
      g.strokeStyle = "#1c3f94";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(x, Y + 1.5 * H, 10, 0, 7);
      g.stroke();
      g.strokeStyle = "rgba(20,20,20,.35)";
      g.lineWidth = 1.5;
      g.strokeRect(X, Y, W, 3 * H);
      g.fillStyle = BLACK;
      g.fillRect(x - 8, 330, 16, 780); // raceway
      g.fillStyle = "#d9dadc";
      g.fillRect(x - 3, 330, 6, 780);
    }
  });
}
export function stage2Texture(f: Fonts) {
  return make(1024, 670, (g, w, h) => {
    g.fillStyle = WHITE;
    g.fillRect(0, 0, w, h);
    panels(g, w, h, 5, 8, 9);
    frost(g, w, 80, 400, 12);
    g.fillStyle = RED;
    g.fillRect(0, h - 74, w, 40);
    g.fillStyle = BLACK;
    g.fillRect(0, h - 26, w, 26);
    for (const x of [512, 0, 1024]) {
      g.font = `700 58px ${f.worm}`;
      g.fillStyle = BLACK;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText("PARIHAR", x, 262);
      g.fillStyle = RED;
      g.fillRect(x - 168, 312, 336, 12);
    }
    for (const x of [256, 768]) {
      // hatch
      g.fillStyle = "#e4e4e0";
      g.strokeStyle = "rgba(20,20,20,.7)";
      g.lineWidth = 4;
      g.beginPath();
      if (g.roundRect) g.roundRect(x - 60, 170, 120, 170, 34);
      else g.rect(x - 60, 170, 120, 170);
      g.fill();
      g.stroke();
      g.beginPath();
      g.arc(x, 226, 24, 0, 7);
      g.fillStyle = "#26303c";
      g.fill();
      g.stroke();
      g.fillStyle = RED;
      g.fillRect(x - 32, 292, 64, 8);
    }
  });
}
export function interstageTexture() {
  return make(1024, 200, (g, w, h) => {
    g.fillStyle = "#1b1b1c";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#55575b";
    g.lineWidth = 4;
    for (let i = -4; i < 34; i++) {
      g.beginPath();
      g.moveTo(i * 32, 0);
      g.lineTo(i * 32 + 100, h);
      g.moveTo(i * 32 + 100, 0);
      g.lineTo(i * 32, h);
      g.stroke();
    }
    g.fillStyle = "#8d9095";
    g.fillRect(0, 0, w, 10);
    g.fillRect(0, h - 10, w, 10);
  });
}
export function fairingTexture(half: number) {
  return make(512, 768, (g, w, h) => {
    g.fillStyle = WHITE;
    g.fillRect(0, 0, w, h);
    panels(g, w, h, 7, 4, 20 + half);
    g.fillStyle = RED;
    g.fillRect(0, h - 120, w, 54);
    g.fillStyle = BLACK;
    g.fillRect(0, h - 54, w, 14);
    g.fillStyle = "rgba(20,20,20,.7)";
    g.fillRect(0, 0, 4, h);
    g.fillRect(w - 4, 0, 4, h);
  });
}
/** Soft sprite made of overlapping puffs. */
export function puffTexture(seed: number, wide: boolean) {
  const r = rng(seed);
  return make(256, wide ? 128 : 256, (g, w, h) => {
    const n = wide ? 46 : 26;
    for (let i = 0; i < n; i++) {
      const a = r() * 7,
        d = Math.sqrt(r()),
        R = wide ? 16 + r() * 22 : 34 + r() * 34;
      const x = w / 2 + Math.cos(a) * d * (w / 2 - R - 2),
        y = h * (wide ? 0.58 : 0.5) + Math.sin(a) * d * (h / 2 - R - 2) * (wide ? 0.8 : 1);
      const gr = g.createRadialGradient(x, y - R * 0.2, 0, x, y, R);
      const lit = 255 - Math.max(0, (y / h - 0.45) * 90);
      gr.addColorStop(0, `rgba(${lit},${lit},${Math.min(255, lit + 6)},${wide ? 0.5 : 0.42})`);
      gr.addColorStop(1, `rgba(${lit},${lit},${lit},0)`);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }
  });
}
export function groundTexture() {
  const r = rng(77);
  return make(1024, 1024, (g, w, h) => {
    g.fillStyle = "#c9b08a";
    g.fillRect(0, 0, w, h);
    // marsh and scrub
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = ["rgba(122,132,82,.28)", "rgba(160,140,96,.3)", "rgba(96,116,84,.24)"][i % 3];
      const x = r() * w,
        y = r() * h,
        s = 5 + r() * 32;
      g.beginPath();
      g.ellipse(x, y, s, s * (0.3 + r() * 0.5), r() * 3, 0, 7);
      g.fill();
    }
    // lagoons
    g.fillStyle = "#7fa8b8";
    for (let i = 0; i < 26; i++) {
      const x = r() * w,
        y = r() * h;
      if (Math.hypot(x - 512, y - 512) < 110) continue;
      g.beginPath();
      g.ellipse(x, y, 14 + r() * 50, 8 + r() * 18, r() * 3, 0, 7);
      g.fill();
    }
    // sea and beach
    g.fillStyle = "#efdcb8";
    g.beginPath();
    g.moveTo(0, 250);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, 292 + Math.sin(x * 0.013) * 26 + r() * 6);
    g.lineTo(w, 0);
    g.lineTo(0, 0);
    g.fill();
    g.fillStyle = "#5f9fb8";
    g.beginPath();
    g.moveTo(0, 230);
    for (let x = 0; x <= w; x += 32) g.lineTo(x, 272 + Math.sin(x * 0.013) * 26);
    g.lineTo(w, 0);
    g.lineTo(0, 0);
    g.fill();
    // crawlerway and roads
    g.strokeStyle = "#e3d6bf";
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(512, 512);
    g.lineTo(560, 760);
    g.lineTo(720, 1024);
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    g.arc(512, 512, 62, 0, 7);
    g.moveTo(450, 512);
    g.lineTo(150, 620);
    g.lineTo(0, 610);
    g.stroke();
  });
}
/** The site from above: pad, crawlerway, roads, scrub, ponds. 260 units across, laid over the wide ground. */
export function siteTexture() {
  const r = rng(91),
    N = 2048;
  return make(N, N, (g) => {
    const C = N / 2,
      U = N / 260;
    g.fillStyle = "#c9b08a";
    g.fillRect(0, 0, N, N);
    for (let i = 0; i < 260; i++) {
      g.fillStyle = ["rgba(122,132,82,.2)", "rgba(168,146,100,.28)", "rgba(96,116,84,.18)"][i % 3];
      const s = 60 + r() * 190;
      g.beginPath();
      g.ellipse(r() * N, r() * N, s, s * (0.35 + r() * 0.5), r() * 3, 0, 7);
      g.fill();
    }
    // ponds with a pale shore
    for (let i = 0; i < 15; i++) {
      const a = r() * 6.283,
        d = 420 + r() * 560,
        x = C + Math.cos(a) * d,
        y = C + Math.sin(a) * d,
        w = 40 + r() * 90,
        ang = r() * 3;
      for (const [k, c] of [
        [1.16, "#e9d9b6"],
        [1, "#6fa3b4"],
        [0.72, "#5b93a8"],
      ] as const) {
        g.fillStyle = c;
        g.beginPath();
        for (let j = 0; j <= 28; j++) {
          const t = (j / 28) * 6.283,
            q = k * (1 + 0.16 * Math.sin(t * 3 + i) + 0.09 * Math.sin(t * 5 + i * 2)),
            px = Math.cos(t) * w * q,
            py = Math.sin(t) * w * 0.55 * q;
          g.lineTo(x + px * Math.cos(ang) - py * Math.sin(ang), y + px * Math.sin(ang) + py * Math.cos(ang));
        }
        g.fill();
      }
    }
    // scrub: small bushes, each with a shadow
    for (let i = 0; i < 5200; i++) {
      const a = r() * 6.283,
        d = 190 + Math.sqrt(r()) * 850,
        x = C + Math.cos(a) * d,
        y = C + Math.sin(a) * d,
        s = 1.6 + r() * 5;
      g.fillStyle = "rgba(70,60,40,.28)";
      g.beginPath();
      g.arc(x + s * 0.5, y + s * 0.5, s, 0, 7);
      g.fill();
      g.fillStyle = ["#7d8a56", "#8f935c", "#69794e", "#a19a62"][i % 4];
      g.beginPath();
      g.arc(x, y, s, 0, 7);
      g.fill();
    }
    // roads and the crawlerway
    const road = (w: number, c: string, pts: number[][]) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineJoin = "round";
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(C + x * U, C + y * U) : g.moveTo(C + x * U, C + y * U)));
      g.stroke();
    };
    const crawl = [
        [0, 8],
        [5, 60],
        [12, 85],
        [40, 130],
      ],
      west = [
        [-24, 0],
        [-60, 12],
        [-130, 38],
      ],
      east = [
        [24, -4],
        [70, -30],
        [130, -34],
      ];
    for (const p of [west, east]) {
      road(26, "#b39b76", p);
      road(20, "#8d8781", p);
      road(1.6, "#efe9dc", p);
    }
    road(76, "#b8a27d", crawl);
    road(66, "#dccfb8", crawl);
    road(4, "#bfae90", crawl);
    g.strokeStyle = "#b39b76";
    g.lineWidth = 24;
    g.beginPath();
    g.arc(C, C, 27 * U, 0, 7);
    g.stroke();
    g.strokeStyle = "#8d8781";
    g.lineWidth = 18;
    g.beginPath();
    g.arc(C, C, 27 * U, 0, 7);
    g.stroke();
    g.strokeStyle = "#efe9dc";
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(C, C, 27 * U, 0, 7);
    g.stroke();
    // apron with slab joints and scorch
    g.fillStyle = "#d9cfbe";
    g.beginPath();
    g.arc(C, C, 21 * U, 0, 7);
    g.fill();
    g.strokeStyle = "rgba(110,96,76,.45)";
    g.lineWidth = 1.5;
    for (let i = -20; i <= 20; i += 4) {
      const h = Math.sqrt(441 - i * i) * U;
      g.beginPath();
      g.moveTo(C + i * U, C - h);
      g.lineTo(C + i * U, C + h);
      g.moveTo(C - h, C + i * U);
      g.lineTo(C + h, C + i * U);
      g.stroke();
    }
    const sc = g.createRadialGradient(C, C, 0, C, C, 20 * U);
    sc.addColorStop(0, "rgba(60,44,34,.55)");
    sc.addColorStop(1, "rgba(60,44,34,0)");
    g.fillStyle = sc;
    g.fillRect(0, 0, N, N);
    // service buildings and parking
    for (const [x, y, w, h, c] of [
      [-46, -12, 14, 8, "#ece6da"],
      [-46, -2, 9, 5, "#e2d4bf"],
      [48, 6, 12, 16, "#ece6da"],
      [50, 26, 8, 8, "#dcd3c4"],
      [-30, 44, 16, 6, "#ece6da"],
      [66, -14, 10, 7, "#ece6da"],
    ] as const) {
      g.fillStyle = "rgba(60,48,36,.4)";
      g.fillRect(C + (x + 1.6) * U, C + (y + 1.6) * U, w * U, h * U);
      g.fillStyle = c;
      g.fillRect(C + x * U, C + y * U, w * U, h * U);
      g.strokeStyle = "rgba(40,30,20,.35)";
      g.lineWidth = 2;
      g.strokeRect(C + x * U + 5, C + y * U + 5, w * U - 10, h * U - 10);
    }
    // feather into the wide ground
    g.globalCompositeOperation = "destination-in";
    const e = g.createRadialGradient(C, C, N * 0.36, C, C, N * 0.5);
    e.addColorStop(0, "#000");
    e.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = e;
    g.fillRect(0, 0, N, N);
  });
}
/** Heat on an engine bell: white at the lip, dark at the throat. */
export const heatTexture = () =>
  make(4, 128, (g, w, h) => {
    const e = g.createLinearGradient(0, 0, 0, h);
    e.addColorStop(0, "#ffd9a0");
    e.addColorStop(0.25, "#ff8a30");
    e.addColorStop(0.7, "#c22d08");
    e.addColorStop(1, "#200400");
    g.fillStyle = e;
    g.fillRect(0, 0, w, h);
  });
/** Crinkled gold foil. */
export const foilTexture = () =>
  make(256, 256, (g, w, h) => {
    const r = rng(6);
    g.fillStyle = "#d99a34";
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const x = r() * w,
        y = r() * h,
        s = 8 + r() * 34;
      g.fillStyle = [
        "rgba(255,226,150,.55)",
        "rgba(120,66,12,.4)",
        "rgba(240,176,70,.6)",
        "rgba(255,246,214,.5)",
        "rgba(168,98,24,.45)",
      ][i % 5];
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * s * 2, y + (r() - 0.5) * s * 2);
      g.lineTo(x + (r() - 0.5) * s * 2, y + (r() - 0.5) * s * 2);
      g.fill();
    }
  });
/** Solar cells with silver contact lines. */
export const cellTexture = (base: string, hi: string, line: string, nx: number, ny: number) =>
  make(256, 256, (g, w, h) => {
    const r = rng(15),
      cw = w / nx,
      ch = h / ny;
    g.fillStyle = line;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const e = g.createLinearGradient(i * cw, j * ch, (i + 1) * cw, (j + 1) * ch);
        e.addColorStop(0, hi);
        e.addColorStop(0.35 + r() * 0.4, base);
        e.addColorStop(1, base);
        g.fillStyle = e;
        g.fillRect(i * cw + 2, j * ch + 2, cw - 4, ch - 4);
        g.fillStyle = "rgba(255,255,255,.2)";
        g.fillRect(i * cw + cw * 0.33, j * ch + 2, 1, ch - 4);
        g.fillRect(i * cw + cw * 0.66, j * ch + 2, 1, ch - 4);
      }
  });
/** A name plate screwed to a satellite. */
export const plateTexture = (label: string, f: Fonts) =>
  make(512, 128, (g, w, h) => {
    g.fillStyle = WHITE;
    g.fillRect(0, 0, w, h);
    g.fillStyle = RED;
    g.fillRect(0, 0, w, 16);
    g.fillStyle = "#9a9da1";
    for (const x of [16, w - 16]) {
      g.beginPath();
      g.arc(x, h / 2 + 8, 6, 0, 7);
      g.fill();
    }
    g.fillStyle = BLACK;
    g.textAlign = "center";
    g.textBaseline = "middle";
    let s = 74;
    do {
      s -= 2;
      g.font = `800 ${s}px ${f.sans}`;
    } while (g.measureText(label).width > w - 76);
    g.fillText(label, w / 2, h / 2 + 11);
  });
/** An old green table on a CRT, or a phone order list. Shapes only, no words. */
export const screenTexture = (phone: boolean) =>
  make(phone ? 128 : 256, phone ? 256 : 180, (g, w, h) => {
    const r = rng(phone ? 3 : 8);
    g.fillStyle = phone ? "#f7f7f5" : "#0d2a1c";
    g.fillRect(0, 0, w, h);
    if (phone) {
      g.fillStyle = RED;
      g.fillRect(0, 0, w, 44);
      g.fillStyle = "#fff";
      g.fillRect(14, 18, 60, 9);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = "#dfe1e2";
        g.fillRect(12, 58 + i * 40, w - 24, 32);
        g.fillStyle = BLACK;
        g.fillRect(20, 66 + i * 40, 34 + r() * 40, 6);
        g.fillStyle = "#8a8d90";
        g.fillRect(20, 78 + i * 40, 26 + r() * 40, 5);
      }
      g.fillStyle = BLACK;
      g.fillRect(12, 220, w - 24, 24);
    } else {
      g.fillStyle = "#58e08a";
      g.fillRect(12, 12, w - 24, 16);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i === 3 ? "#eafff1" : "#3fae69";
        for (const [x, m] of [
          [12, 40],
          [70, 60],
          [150, 34],
          [200, 40],
        ])
          g.fillRect(x, 42 + i * 16, m * (0.5 + r() * 0.5), 7);
      }
    }
  });
/** Launch smoke: a crisp cauliflower head, lit from above. */
export function billowTexture() {
  const r = rng(21);
  return make(256, 256, (g, w, h) => {
    const bl = Array.from({ length: 64 }, () => {
      const a = r() * 6.283,
        d = Math.sqrt(r()) * 74;
      return { x: w / 2 + Math.cos(a) * d, y: h / 2 + Math.sin(a) * d * 0.9, R: 22 + r() * 30 };
    }).sort((a, b) => b.R - a.R || a.y - b.y);
    for (const b of bl) {
      const lit = 1 - Math.max(0, Math.min(1, (b.y - 60) / 150)),
        e = g.createRadialGradient(b.x - b.R * 0.25, b.y - b.R * 0.4, b.R * 0.05, b.x, b.y, b.R),
        hi = Math.round(226 + lit * 29),
        lo = Math.round(186 + lit * 50);
      e.addColorStop(0, `rgba(${hi},${hi},${hi},.8)`);
      e.addColorStop(0.55, `rgba(${(hi + lo) >> 1},${(hi + lo) >> 1},${(hi + lo) >> 1},.5)`);
      e.addColorStop(1, `rgba(${lo},${lo},${lo},0)`);
      g.fillStyle = e;
      g.fillRect(b.x - b.R, b.y - b.R, b.R * 2, b.R * 2);
    }
  });
}
/** Tileable fractal noise; the earth shader builds sea, land and weather from it. */
export function noiseTexture() {
  const N = 256,
    out = new Uint8Array(N * N * 4),
    r = rng(404),
    acc = new Float32Array(N * N * 2);
  for (let c = 0; c < 2; c++) {
    let amp = 0.5;
    for (let f = 4; f <= 128; f *= 2) {
      const g = Float32Array.from({ length: f * f }, () => r());
      const st = N / f;
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const gx = x / st,
            gy = y / st,
            x0 = Math.floor(gx),
            y0 = Math.floor(gy);
          let u = gx - x0,
            v = gy - y0;
          u = u * u * (3 - 2 * u);
          v = v * v * (3 - 2 * v);
          const x1 = (x0 + 1) % f,
            y1 = (y0 + 1) % f;
          acc[(y * N + x) * 2 + c] +=
            amp *
            ((g[y0 * f + x0] * (1 - u) + g[y0 * f + x1] * u) * (1 - v) +
              (g[y1 * f + x0] * (1 - u) + g[y1 * f + x1] * u) * v);
        }
      amp *= 0.55;
    }
  }
  for (let i = 0; i < N * N; i++) {
    out[i * 4] = Math.min(255, acc[i * 2] * 235);
    out[i * 4 + 1] = Math.min(255, acc[i * 2 + 1] * 235);
    out[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(out, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
/** One atlas holding every solar tile label. 6 x 6 cells. */
export function tileAtlas(f: Fonts) {
  const flat = SKILLS.flatMap((s, gi) => s.items.map((it) => ({ it, gi })));
  return make(2048, 1024, (g, w, h) => {
    const cw = w / 6,
      ch = h / 6;
    flat.forEach(({ it }, i) => {
      const x = (i % 6) * cw,
        y = Math.floor(i / 6) * ch;
      const gr = g.createLinearGradient(x, y, x + cw, y + ch);
      gr.addColorStop(0, "#2f6fd0");
      gr.addColorStop(0.45, "#1b4796");
      gr.addColorStop(1, "#143a80");
      g.fillStyle = gr;
      g.fillRect(x, y, cw, ch);
      g.strokeStyle = "rgba(140,180,235,.4)";
      g.lineWidth = 1.5;
      for (let k = 1; k < 8; k++) {
        g.beginPath();
        g.moveTo(x + (k * cw) / 8, y);
        g.lineTo(x + (k * cw) / 8, y + ch);
        g.stroke();
      }
      for (let k = 1; k < 4; k++) {
        g.beginPath();
        g.moveTo(x, y + (k * ch) / 4);
        g.lineTo(x + cw, y + (k * ch) / 4);
        g.stroke();
      }
      g.strokeStyle = "#dfe3e8";
      g.lineWidth = 9;
      g.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
      let size = 54;
      const words = it.replace(" reverse engineering", " RE").replace("React Native (Expo)", "React Native");
      do {
        size -= 2;
        g.font = `700 ${size}px ${f.sans}`;
      } while (g.measureText(words).width > cw - 44);
      g.fillStyle = "#163f88";
      const tw = g.measureText(words).width;
      g.fillRect(x + cw / 2 - tw / 2 - 8, y + ch / 2 - size * 0.6, tw + 16, size * 1.2);
      g.fillStyle = "#fff";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(words, x + cw / 2, y + ch / 2 + 3);
    });
  });
}
export function hubTexture() {
  return make(1024, 1024, (g, w, h) => {
    g.fillStyle = "#ecece8";
    g.fillRect(0, 0, w, h);
    panels(g, w, h, 14, 10, 51);
    for (const y of [180, 380, 644, 844])
      for (const x of [100, 256, 412, 612, 768, 924]) {
        g.fillStyle = "#2a3440";
        g.strokeStyle = "#8d9095";
        g.lineWidth = 7;
        g.beginPath();
        g.ellipse(x, y, 26, 18, 0, 0, 7);
        g.fill();
        g.stroke();
      }
    g.fillStyle = RED;
    g.fillRect(0, 60, w, 22);
    g.fillRect(0, h - 82, w, 22);
    g.fillStyle = "#b9bbbe";
    g.fillRect(0, 270, w, 12);
    g.fillRect(0, h - 282, w, 12);
  });
}
export function stationTexture(f: Fonts) {
  return make(1024, 512, (g, w, h) => {
    g.fillStyle = "#eeeeea";
    g.fillRect(0, 0, w, h);
    panels(g, w, h, 6, 12, 33);
    g.fillStyle = RED;
    g.fillRect(0, 60, w, 26);
    g.fillStyle = BLACK;
    g.fillRect(0, 96, w, 8);
    g.font = `700 74px ${f.worm}`;
    g.textAlign = "center";
    for (const x of [256, 768]) g.fillText("CONTACT", x, 330);
  });
}

/** The lit cabin behind the docking hatch: rings running back to a bright window. */
export function cabinTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const rings: [number, string][] = [
    [128, "#7d5a3c"],
    [118, "#c98f58"],
    [104, "#f2c98d"],
    [100, "#a76f43"],
    [88, "#f6d6a2"],
    [74, "#fc3d21"],
    [68, "#ffe6bd"],
    [54, "#d79a5f"],
    [50, "#fff2d8"],
    [30, "#ffffff"],
  ];
  for (const [r, col] of rings) {
    g.fillStyle = col;
    g.beginPath();
    g.arc(128, 128, r, 0, 7);
    g.fill();
  }
  g.strokeStyle = "rgba(90,50,20,.35)";
  g.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.39;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52);
    g.lineTo(128 + Math.cos(a) * 126, 128 + Math.sin(a) * 126);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
