import * as THREE from "three";

export const C = {
  gold: "#ffb400",
  red: "#d7001f",
  green: "#00843d",
  blue: "#0057b8",
  pink: "#ff4f9a",
  cream: "#fff4dc",
  tar: "#3a3740",
  ink: "#2a1420",
  brown: "#7a3b12",
};
export const HUES = [C.red, C.green, C.blue, C.pink, C.gold];
type X = CanvasRenderingContext2D;
export type Fonts = { shri: string; yatra: string; mukta: string };

export function canvas(w: number, h: number, draw: (g: X, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const disc = (g: X, x: number, y: number, r: number, f: string) => {
  g.fillStyle = f;
  g.beginPath();
  g.arc(x, y, r, 0, 7);
  g.fill();
};

export function petal(
  g: X,
  x: number,
  y: number,
  a: number,
  len: number,
  wid: number,
  fill: string,
  line = C.cream,
  lw = 2,
) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(len * 0.3, -wid, len * 0.75, -wid * 0.8, len, 0);
  g.bezierCurveTo(len * 0.75, wid * 0.8, len * 0.3, wid, 0, 0);
  g.fillStyle = fill;
  g.fill();
  if (lw) {
    g.strokeStyle = line;
    g.lineWidth = lw;
    g.stroke();
  }
  g.restore();
}
export function flower(g: X, x: number, y: number, r: number, n = 10, a = C.pink, b = C.red, mid = C.gold) {
  for (let i = 0; i < n; i++) petal(g, x, y, (i / n) * 6.283, r, r * 0.34, a, C.cream, r * 0.05);
  for (let i = 0; i < n; i++)
    petal(g, x, y, ((i + 0.5) / n) * 6.283, r * 0.66, r * 0.24, b, C.cream, r * 0.04);
  disc(g, x, y, r * 0.25, mid);
  disc(g, x, y, r * 0.12, C.red);
  for (let i = 0; i < 8; i++)
    disc(g, x + Math.cos(i * 0.785) * r * 0.19, y + Math.sin(i * 0.785) * r * 0.19, r * 0.03, C.cream);
}
export function lotus(g: X, x: number, y: number, r: number, a = C.pink) {
  petal(g, x, y + r * 0.1, 0.12, r * 1.25, r * 0.22, C.green, C.gold, r * 0.04);
  petal(g, x, y + r * 0.1, Math.PI - 0.12, r * 1.25, r * 0.22, C.green, C.gold, r * 0.04);
  for (const o of [1.25, -1.25, 0.85, -0.85, 0.42, -0.42, 0]) {
    petal(g, x, y, -Math.PI / 2 + o, r * (1.06 - Math.abs(o) * 0.08), r * 0.3, a, C.cream, r * 0.045);
    petal(g, x, y, -Math.PI / 2 + o, r * 0.6, r * 0.12, C.red, C.cream, 0);
  }
  disc(g, x, y, r * 0.12, C.gold);
}
export function peacock(g: X, x: number, y: number, s: number, flip = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s * flip, s);
  for (let ring = 3; ring >= 1; ring--)
    for (let i = 0; i < 5 + ring * 2; i++) {
      const n = 4 + ring * 2,
        a = Math.PI + 0.2 + (i / n) * (Math.PI * 0.72),
        L = 34 + ring * 34;
      petal(g, 0, 10, a, L, 13, ring % 2 ? C.green : "#0a9e6a", C.gold, 1.6);
      const ex = Math.cos(a) * (L - 13),
        ey = 10 + Math.sin(a) * (L - 13);
      disc(g, ex, ey, 8, C.gold);
      disc(g, ex, ey, 5.4, C.blue);
      disc(g, ex, ey, 2.4, C.pink);
    }
  g.fillStyle = C.blue;
  g.strokeStyle = C.cream;
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(-30, 26);
  g.bezierCurveTo(-16, 52, 34, 46, 36, 14);
  g.bezierCurveTo(38, -12, 22, -30, 32, -56);
  g.bezierCurveTo(40, -72, 60, -66, 58, -52);
  g.lineTo(72, -48);
  g.lineTo(57, -44);
  g.bezierCurveTo(48, -30, 62, 0, 54, 24);
  g.bezierCurveTo(44, 62, -10, 62, -30, 26);
  g.fill();
  g.stroke();
  disc(g, 48, -56, 5, C.cream);
  disc(g, 49, -56, 2.6, C.ink);
  for (let i = -1; i <= 1; i++) {
    g.strokeStyle = C.gold;
    g.beginPath();
    g.moveTo(44, -68);
    g.lineTo(44 + i * 10, -88);
    g.stroke();
    disc(g, 44 + i * 10, -90, 4, C.pink);
  }
  for (let i = 0; i < 6; i++)
    petal(g, -10 + i * 8, 28 - (i % 2) * 9, 2.6, 13, 5, i % 2 ? C.green : C.pink, C.gold, 1);
  g.strokeStyle = C.gold;
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(10, 54);
  g.lineTo(8, 78);
  g.lineTo(18, 80);
  g.moveTo(26, 52);
  g.lineTo(28, 78);
  g.lineTo(38, 80);
  g.stroke();
  g.restore();
}
export function eye(g: X, x: number, y: number, s: number, flip = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s * flip, s);
  g.fillStyle = C.cream;
  g.strokeStyle = C.ink;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(-44, 6);
  g.quadraticCurveTo(0, -40, 50, -4);
  g.quadraticCurveTo(0, 32, -44, 6);
  g.fill();
  g.stroke();
  disc(g, 2, -3, 15, C.brown);
  disc(g, 2, -3, 8, C.ink);
  disc(g, 6, -8, 3.5, "#fff");
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(-46, -20);
  g.quadraticCurveTo(0, -60, 56, -26);
  g.stroke();
  g.restore();
}
/** Painted letters: drop shadow, outline, fill, highlight. */
export function sign(
  g: X,
  txt: string,
  x: number,
  y: number,
  size: number,
  font: string,
  o: { fill?: string; line?: string; drop?: string; max?: number; align?: CanvasTextAlign } = {},
) {
  g.textAlign = o.align ?? "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.font = `${size}px ${font}`;
  if (o.max) {
    const w = g.measureText(txt).width;
    if (w > o.max) {
      size *= o.max / w;
      g.font = `${size}px ${font}`;
    }
  }
  const k = size * 0.055;
  g.fillStyle = g.strokeStyle = o.drop ?? C.ink;
  g.lineWidth = size * 0.13;
  for (let i = 1; i <= 3; i++) {
    g.strokeText(txt, x + k * i * 0.6, y + k * i * 0.6);
  }
  g.strokeStyle = o.line ?? C.cream;
  g.lineWidth = size * 0.12;
  g.strokeText(txt, x, y);
  g.fillStyle = o.fill ?? C.red;
  g.fillText(txt, x, y);
}
export function border(g: X, w: number, h: number, t: number, cols = [C.red, C.gold, C.green, C.cream]) {
  g.fillStyle = cols[0];
  g.fillRect(0, 0, w, t);
  g.fillRect(0, h - t, w, t);
  g.fillRect(0, 0, t, h);
  g.fillRect(w - t, 0, t, h);
  const tri = (len: number, f: (i: number, st: number) => void) => {
    const n = Math.round(len / t);
    for (let i = 0; i < n; i++) f(i, len / n);
  };
  const tr = (a: number[], col: string) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(a[2], a[3]);
    g.lineTo(a[4], a[5]);
    g.fill();
  };
  tri(w, (i, s) => {
    const x = i * s;
    tr([x, t * 0.88, x + s, t * 0.88, x + s / 2, t * 0.12], cols[1 + (i % 3)]);
    tr([x, h - t * 0.88, x + s, h - t * 0.88, x + s / 2, h - t * 0.12], cols[1 + (i % 3)]);
  });
  tri(h, (i, s) => {
    const y = i * s;
    tr([t * 0.88, y, t * 0.88, y + s, t * 0.12, y + s / 2], cols[1 + (i % 3)]);
    tr([w - t * 0.88, y, w - t * 0.88, y + s, w - t * 0.12, y + s / 2], cols[1 + (i % 3)]);
  });
  g.strokeStyle = C.cream;
  g.lineWidth = Math.max(2, t * 0.12);
  g.strokeRect(t, t, w - 2 * t, h - 2 * t);
  g.strokeStyle = C.ink;
  g.lineWidth = Math.max(1, t * 0.06);
  g.strokeRect(t * 1.16, t * 1.16, w - t * 2.32, h - t * 2.32);
}
export function burst(g: X, x: number, y: number, R: number, n: number, a: string, b: string) {
  for (let i = 0; i < n * 2; i++) {
    g.fillStyle = i % 2 ? a : b;
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, R, (i / n) * Math.PI, ((i + 1.03) / n) * Math.PI);
    g.fill();
  }
}
function wear(g: X, w: number, h: number) {
  let s = 7;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(60,30,20,${0.04 + r() * 0.09})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 9, 1 + r() * 2.5);
  }
}

/* ------------------------------------------------------------ truck art --- */
export const tailArt = (f: Fonts, end: boolean) =>
  canvas(1024, 1024, (g, w, h) => {
    g.fillStyle = end ? C.blue : C.gold;
    g.fillRect(0, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(50, 50, w - 100, h - 100);
    g.clip();
    if (end) burst(g, w / 2, 560, 900, 18, "#0063cf", C.blue);
    else burst(g, w / 2, 540, 900, 18, "#ffc331", C.gold);
    g.restore();
    g.fillStyle = C.red;
    g.beginPath();
    g.moveTo(60, 70);
    g.lineTo(964, 70);
    g.lineTo(964, 232);
    g.quadraticCurveTo(512, 296, 60, 232);
    g.fill();
    g.strokeStyle = C.cream;
    g.lineWidth = 8;
    g.stroke();
    sign(g, "Uday Pratap Singh", 512, 158, 98, f.shri, {
      fill: C.gold,
      line: C.ink,
      drop: "#7a0010",
      max: 830,
    });
    if (end) {
      sign(g, "फिर", 512, 420, 210, f.yatra, { fill: C.gold, line: C.ink, drop: C.red });
      sign(g, "मिलेंगे", 512, 650, 250, f.yatra, { fill: C.cream, line: C.red, drop: C.ink, max: 780 });
      lotus(g, 210, 440, 86);
      lotus(g, 814, 440, 86);
    } else {
      sign(g, "HORN", 290, 402, 158, f.shri, { fill: C.red, max: 400 });
      sign(g, "PLEASE", 734, 402, 150, f.shri, { fill: C.red, max: 400 });
      disc(g, 512, 600, 142, C.cream);
      disc(g, 512, 600, 130, C.green);
      for (let i = 0; i < 24; i++)
        disc(g, 512 + Math.cos(i * 0.2618) * 116, 600 + Math.sin(i * 0.2618) * 116, 7, C.gold);
      sign(g, "OK", 512, 602, 150, f.shri, { fill: C.gold, line: C.ink, drop: C.red });
      peacock(g, 226, 606, 1.18, 1);
      peacock(g, 798, 606, 1.18, -1);
    }
    g.fillStyle = C.green;
    g.fillRect(56, 762, 912, 206);
    g.strokeStyle = C.cream;
    g.lineWidth = 6;
    g.strokeRect(60, 766, 904, 198);
    eye(g, 160, 862, 1.15);
    eye(g, 864, 862, 1.15, -1);
    sign(g, end ? "शुभ यात्रा" : "बुरी नज़र वाले", 512, 826, 74, f.yatra, {
      fill: C.cream,
      line: C.ink,
      drop: C.red,
      max: 520,
    });
    sign(g, end ? "धन्यवाद" : "तेरा मुँह काला", 512, 912, 74, f.yatra, {
      fill: C.gold,
      line: C.ink,
      drop: C.red,
      max: 520,
    });
    border(g, w, h, 46);
    wear(g, w, h);
    g.fillStyle = C.ink;
    g.fillRect(509, 0, 6, h);
  });

export const sideArt = (f: Fonts) =>
  canvas(2048, 1024, (g, w, h) => {
    g.fillStyle = C.red;
    g.fillRect(0, 0, w, h);
    const pan = (x: number, y: number, pw: number, ph: number, bg: string) => {
      g.fillStyle = C.ink;
      g.fillRect(x - 8, y - 8, pw + 22, ph + 22);
      g.fillStyle = bg;
      g.fillRect(x, y, pw, ph);
    };
    // centre scene: sunrise, hills, river
    pan(620, 90, 808, 560, "#7fd0f0");
    g.save();
    g.beginPath();
    g.rect(620, 90, 808, 560);
    g.clip();
    burst(g, 1024, 400, 620, 16, "#ffd66b", "#ff9a3c");
    disc(g, 1024, 400, 118, C.cream);
    disc(g, 1024, 400, 104, C.red);
    g.fillStyle = "#0a6e8c";
    for (const [x, y, s] of [
      [700, 420, 190],
      [900, 440, 150],
      [1180, 430, 180],
      [1380, 410, 200],
    ]) {
      g.beginPath();
      g.moveTo(x - s, 480);
      g.lineTo(x, y - s * 0.8);
      g.lineTo(x + s, 480);
      g.fill();
      g.fillStyle = "#0b7f9f";
    }
    g.fillStyle = C.green;
    g.fillRect(620, 470, 808, 180);
    g.fillStyle = C.blue;
    g.beginPath();
    g.moveTo(980, 470);
    g.lineTo(1060, 470);
    g.lineTo(1240, 650);
    g.lineTo(840, 650);
    g.fill();
    g.strokeStyle = C.cream;
    g.lineWidth = 5;
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.moveTo(950 - i * 18, 505 + i * 30);
      g.quadraticCurveTo(1010, 490 + i * 30, 1050 + i * 22, 505 + i * 30);
      g.stroke();
    }
    for (const x of [690, 780, 1290, 1370]) {
      g.strokeStyle = C.brown;
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(x, 600);
      g.quadraticCurveTo(x + 14, 520, x + 4, 440);
      g.stroke();
      for (let i = 0; i < 8; i++) petal(g, x + 4, 440, i * 0.785 + 0.2, 72, 12, "#0a9e4a", C.gold, 2);
    }
    lotus(g, 940, 612, 34);
    lotus(g, 1120, 618, 34);
    g.restore();
    g.strokeStyle = C.gold;
    g.lineWidth = 12;
    g.strokeRect(620, 90, 808, 560);
    pan(90, 90, 490, 560, C.gold);
    burst(g, 335, 370, 240, 14, "#ffc53d", C.gold);
    peacock(g, 350, 420, 2.35, 1);
    pan(1468, 90, 490, 560, C.gold);
    burst(g, 1713, 370, 240, 14, "#ffc53d", C.gold);
    peacock(g, 1698, 420, 2.35, -1);
    g.fillStyle = C.blue;
    g.fillRect(70, 700, w - 140, 250);
    g.strokeStyle = C.gold;
    g.lineWidth = 10;
    g.strokeRect(80, 710, w - 160, 230);
    sign(g, "Uday Pratap Singh Parihar", 1024, 800, 112, f.shri, {
      fill: C.gold,
      line: C.ink,
      drop: C.red,
      max: 1280,
    });
    sign(g, "इंदौर, भारत", 1024, 898, 62, f.yatra, { fill: C.cream, line: C.ink, drop: C.red });
    flower(g, 200, 825, 88);
    flower(g, 1848, 825, 88);
    flower(g, 340, 825, 46, 8, C.gold, C.red);
    flower(g, 1708, 825, 46, 8, C.gold, C.red);
    border(g, w, h, 52, [C.green, C.gold, C.cream, C.pink]);
    wear(g, w, h);
  });

export const crownArt = (f: Fonts) =>
  canvas(1024, 512, (g, w, h) => {
    g.fillStyle = C.blue;
    g.fillRect(0, 0, w, h);
    burst(g, 512, 420, 700, 20, C.gold, C.red);
    g.fillStyle = C.green;
    g.fillRect(0, 330, w, 182);
    g.fillStyle = C.gold;
    g.fillRect(0, 318, w, 14);
    sign(g, "UdayPS", 512, 420, 150, f.shri, { fill: C.gold, line: C.ink, drop: C.red });
    lotus(g, 512, 270, 120);
    flower(g, 230, 240, 74);
    flower(g, 794, 240, 74);
    flower(g, 120, 420, 56);
    flower(g, 904, 420, 56);
  });
export const stripArt = (bg = C.blue) => {
  const t = canvas(512, 128, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      flower(g, 64 + i * 128, 64, 40, 8, i % 2 ? C.gold : C.pink, C.red);
      for (const y of [8, 120])
        for (let k = 0; k < 4; k++) disc(g, i * 128 + 16 + k * 32, y, 9, k % 2 ? C.cream : C.gold);
      petal(g, i * 128, 64, 0, 26, 9, C.green, C.cream, 2);
      petal(g, i * 128, 64, Math.PI, 26, 9, C.green, C.cream, 2);
    }
  });
  t.wrapS = THREE.RepeatWrapping;
  return t;
};
export const hubArt = () =>
  canvas(256, 256, (g) => {
    g.fillStyle = "#26242b";
    g.fillRect(0, 0, 256, 256);
    disc(g, 128, 128, 84, C.cream);
    disc(g, 128, 128, 78, C.red);
    flower(g, 128, 128, 70, 8, C.gold, C.green, C.cream);
  });
export const doorArt = (f: Fonts) =>
  canvas(512, 512, (g, w, h) => {
    g.fillStyle = C.green;
    g.fillRect(0, 0, w, h);
    burst(g, 256, 256, 200, 12, "#0a9e4a", C.green);
    lotus(g, 256, 250, 120);
    sign(g, "शुभ लाभ", 256, 400, 76, f.yatra, { fill: C.gold, line: C.ink, drop: C.red });
    border(g, w, h, 34);
  });

/** Inside of the cargo box: warm painted planks with a stencilled frieze. */
export const plankArt = (centre: boolean) =>
  canvas(768, 768, (g, w, h) => {
    const cols = ["#e08a2c", "#d97c22", "#e69434", "#cf7420"];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cols[(i * 3) % 4];
      g.fillRect(0, i * 96, w, 96);
      g.fillStyle = "rgba(80,30,10,.45)";
      g.fillRect(0, i * 96 + 91, w, 5);
      for (let k = 0; k < 9; k++) {
        g.fillStyle = "rgba(110,45,10,.14)";
        g.fillRect((k * 197 + i * 61) % w, i * 96 + 14 + ((k * 29) % 66), 150, 3);
      }
      for (const x of [18, w - 18]) disc(g, x, i * 96 + 46, 5, "#5a2a10");
    }
    if (centre) {
      g.save();
      g.globalAlpha = 0.9;
      burst(g, w / 2, 330, 250, 16, C.gold, "#ff8a1f");
      g.restore();
      disc(g, w / 2, 330, 150, C.red);
      lotus(g, w / 2, 370, 130);
    }
    g.fillStyle = C.blue;
    g.fillRect(0, 0, w, 104);
    g.fillStyle = C.cream;
    g.fillRect(0, 104, w, 8);
    for (let i = 0; i < 6; i++) flower(g, 64 + i * 128, 52, 42, 8, i % 2 ? C.pink : C.gold, C.red);
    wear(g, w, h);
  });

/* ------------------------------------------------------------ world art --- */
export const stoneArt = (f: Fonts, name: string, year: string) =>
  canvas(256, 384, (g, w, h) => {
    g.fillStyle = "#fffaf0";
    g.fillRect(0, 0, w, h);
    g.fillStyle = C.gold;
    g.fillRect(0, 0, w, 150);
    sign(g, year, 128, 96, 78, f.shri, { fill: C.ink, line: C.gold, drop: C.gold });
    sign(g, name, 128, 236, 74, f.shri, { fill: C.red, line: "#fff", drop: "#d9c9a8", max: 226 });
    flower(g, 128, 326, 34);
  });
export const archArt = (f: Fonts, name: string, sub: string, bg: string) =>
  canvas(1536, 320, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    burst(g, w / 2, h, 1000, 30, "rgba(255,255,255,.1)", "rgba(0,0,0,.05)");
    border(g, w, h, 34);
    sign(g, name, w / 2, 140, 170, f.shri, { fill: C.gold, line: C.ink, drop: C.ink });
    g.font = `700 46px ${f.mukta}`;
    g.fillStyle = C.cream;
    g.textAlign = "center";
    g.fillText(sub, w / 2, 258);
    lotus(g, 180, 200, 82);
    lotus(g, w - 180, 200, 82);
    flower(g, 330, 160, 44, 8, C.gold, C.red);
    flower(g, w - 330, 160, 44, 8, C.gold, C.red);
  });
export const boardArt = (
  f: Fonts,
  id: string,
  title: string,
  val: string,
  client: string,
  bg: string,
  i: number,
) =>
  canvas(1280, 768, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const pale = i % 2 ? "rgba(255,255,255,.10)" : "rgba(255,244,220,.16)";
    burst(g, 960, 420, 1100, 22, pale, "rgba(0,0,0,0)");
    disc(g, 965, 440, 226, C.cream);
    disc(g, 965, 440, 210, C.gold);
    const X = 965,
      Y = 440;
    g.lineWidth = 9;
    g.strokeStyle = C.ink;
    g.lineJoin = "round";
    const bx = (x: number, y: number, bw: number, bh: number, col: string) => {
      g.fillStyle = col;
      g.fillRect(X + x, Y + y, bw, bh);
      g.strokeRect(X + x, Y + y, bw, bh);
    };
    if (id === "fieldops") {
      bx(-140, -90, 150, 120, C.blue);
      bx(-126, -76, 122, 86, C.cream);
      bx(-90, 30, 50, 24, C.ink);
      bx(-160, 54, 190, 22, C.red);
      bx(50, -110, 100, 190, C.green);
      bx(62, -90, 76, 140, C.cream);
      for (let k = 0; k < 4; k++) {
        bx(74, -78 + k * 32, 52, 14, [C.pink, C.red, C.gold, C.blue][k]);
        bx(-114, -64 + k * 18, 98 - k * 16, 6, C.green);
      }
    }
    if (id === "ehr") {
      bx(-130, -110, 260, 230, C.cream);
      bx(-130, -110, 260, 56, C.red);
      for (let r = 0; r < 3; r++)
        for (let k = 0; k < 5; k++)
          bx(-112 + k * 48, -36 + r * 48, 32, 30, r === 1 && k === 2 ? C.green : "#ffe2a0");
      bx(-16, -160, 32, 60, C.ink);
      g.fillStyle = C.red;
      g.fillRect(X + 84, Y + 60, 32, 100);
      g.fillRect(X + 50, Y + 94, 100, 32);
    }
    if (id === "ecommerce") {
      bx(-120, -60, 240, 180, "#c8803c");
      bx(-120, -60, 240, 44, "#e0a05a");
      bx(-22, -60, 44, 180, C.cream);
      g.fillStyle = C.red;
      g.beginPath();
      for (const [a, b] of [
        [40, -170],
        [-60, 10],
        [0, 10],
        [-40, 150],
        [90, -40],
        [24, -40],
        [90, -170],
      ])
        g.lineTo(X + a, Y + b);
      g.closePath();
      g.fill();
      g.stroke();
    }
    if (id === "ticketing") {
      for (const [r, col] of [
        [-0.35, C.green],
        [-0.05, C.blue],
        [0.25, C.red],
      ] as [number, string][]) {
        g.save();
        g.translate(X, Y + 20);
        g.rotate(r);
        g.fillStyle = col;
        g.fillRect(-150, -56, 300, 112);
        g.strokeRect(-150, -56, 300, 112);
        disc(g, -150, 0, 20, C.gold);
        disc(g, 150, 0, 20, C.gold);
        g.setLineDash([12, 10]);
        g.beginPath();
        g.moveTo(70, -56);
        g.lineTo(70, 56);
        g.stroke();
        g.restore();
      }
      sign(g, "x50", X - 24, Y + 14, 96, f.shri, { fill: C.gold, line: C.ink });
    }
    if (id === "copytrading") {
      for (let k = 0; k < 3; k++) {
        bx(-160 + k * 112, 30 - k * 60, 84, 84, [C.blue, C.green, C.pink][k]);
        if (k < 2) {
          g.beginPath();
          g.moveTo(X - 74 + k * 112, Y + 60 - k * 60);
          g.lineTo(X - 48 + k * 112, Y + 40 - k * 60);
          g.stroke();
        }
      }
      g.strokeStyle = C.red;
      g.lineWidth = 18;
      g.beginPath();
      g.moveTo(X - 150, Y - 60);
      g.lineTo(X - 60, Y - 100);
      g.lineTo(X + 20, Y - 90);
      g.lineTo(X + 120, Y - 160);
      g.stroke();
    }
    g.fillStyle = C.ink;
    g.fillRect(40, 40, w - 80, 178);
    g.fillStyle = C.cream;
    g.fillRect(40, 214, w - 80, 8);
    sign(g, title, w / 2, 132, 124, f.shri, { fill: C.gold, line: C.red, drop: "#000", max: w - 160 });
    sign(g, val, 370, 400, 250, f.shri, { fill: C.cream, line: C.ink, drop: C.ink, max: 520 });
    g.fillStyle = C.ink;
    g.fillRect(80, 580, 600, 90);
    g.font = `700 52px ${f.mukta}`;
    g.fillStyle = C.cream;
    g.textAlign = "center";
    g.fillText(client, 380, 628);
    border(g, w, h, 38, [i % 2 ? C.red : C.green, C.gold, C.cream, C.pink]);
  });
export const sackArt = (f: Fonts, title: string, i: number) =>
  canvas(512, 512, (g, w, h) => {
    const crate = i % 2 === 1;
    g.fillStyle = crate ? HUES[i % 5] : "#e9cf9b";
    g.fillRect(0, 0, w, h);
    if (crate) {
      g.fillStyle = "rgba(0,0,0,.18)";
      for (let k = 1; k < 4; k++) g.fillRect(0, k * 128 - 4, w, 8);
      border(g, w, h, 30);
    } else {
      g.strokeStyle = "rgba(120,70,20,.25)";
      g.lineWidth = 2;
      for (let k = 0; k < w; k += 10) {
        g.beginPath();
        g.moveTo(k, 0);
        g.lineTo(k, h);
        g.moveTo(0, k);
        g.lineTo(w, k);
        g.stroke();
      }
      g.fillStyle = HUES[i % 5];
      g.fillRect(0, 60, w, 22);
      g.fillRect(0, 430, w, 22);
    }
    const parts = title.split(" & ");
    parts.forEach((t, k) =>
      sign(g, (k ? "& " : "") + t, 256, parts.length > 1 ? 190 + k * 110 : 220, 104, f.shri, {
        fill: crate ? C.gold : C.red,
        line: crate ? C.ink : C.cream,
        drop: C.ink,
        max: 420,
      }),
    );
    flower(g, 256, parts.length > 1 ? 386 : 350, 48);
  });
export const rangoliArt = () =>
  canvas(768, 768, (g) => {
    const c = 384;
    for (const [r, col] of [
      [380, C.cream],
      [366, C.blue],
      [330, C.cream],
      [320, C.pink],
    ] as [number, string][])
      disc(g, c, c, r, col);
    for (let i = 0; i < 24; i++)
      disc(g, c + Math.cos(i * 0.2618) * 348, c + Math.sin(i * 0.2618) * 348, 9, C.gold);
    flower(g, c, c, 312, 16, C.gold, C.red, C.cream);
    flower(g, c, c, 170, 12, C.cream, C.green, C.gold);
    flower(g, c, c, 88, 8, C.pink, C.blue, C.gold);
  });
export const cloudArt = () =>
  canvas(512, 256, (g) => {
    const puffs: [number, number, number][] = [
      [110, 170, 58],
      [190, 120, 72],
      [290, 100, 84],
      [380, 150, 66],
      [440, 180, 44],
      [250, 175, 70],
    ];
    for (const [x, y, r] of puffs) disc(g, x, y, r + 7, C.blue);
    for (const [x, y, r] of puffs) disc(g, x, y, r, "#fffaf0");
    g.strokeStyle = C.pink;
    g.lineWidth = 6;
    for (const [x, y, r] of puffs) {
      g.beginPath();
      for (let a = 0; a < 9; a += 0.3) {
        const q = r * 0.62 * (1 - a / 10);
        g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      g.stroke();
    }
    g.clearRect(0, 206, 512, 50);
  });
export const textBoard = (
  f: Fonts,
  txt: string,
  deva: boolean,
  bg: string,
  fill: string,
  w = 1024,
  h = 256,
) =>
  canvas(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    border(g, w, h, 26);
    sign(g, txt, w / 2, h / 2 + 4, h * 0.5, deva ? f.yatra : f.shri, {
      fill,
      line: C.ink,
      drop: C.ink,
      max: w - 120,
    });
  });
export const roadArt = () => {
  const t = canvas(256, 512, (g, w, h) => {
    g.fillStyle = "#4a4650";
    g.fillRect(0, 0, w, h);
    let s = 3;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 3000; i++) {
      g.fillStyle = r() > 0.5 ? "rgba(255,240,220,.07)" : "rgba(0,0,0,.1)";
      g.fillRect(r() * w, r() * h, 2, 3);
    }
    g.fillStyle = "rgba(20,16,24,.16)";
    for (const x of [44, 90, 150, 196]) g.fillRect(x, 0, 18, h);
    g.fillStyle = C.gold;
    g.fillRect(10, 0, 6, h);
    g.fillRect(w - 16, 0, 6, h);
    g.fillStyle = C.cream;
    g.fillRect(124, 40, 8, 230);
  });
  t.wrapT = THREE.RepeatWrapping;
  return t;
};
