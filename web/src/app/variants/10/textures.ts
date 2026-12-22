import * as THREE from "three";
import { rng } from "../_shared/kit";
import { SKILLS } from "../_shared/content";

const RED = "#fc3d21", WHITE = "#f7f7f5", BLACK = "#141414";
export type Fonts = { worm: string; sans: string };

function make(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function panels(g: CanvasRenderingContext2D, w: number, h: number, rows: number, cols: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const v = r(); g.fillStyle = `rgba(60,64,72,${v * 0.045})`; g.fillRect((j * w) / cols, (i * h) / rows, w / cols, h / rows);
  }
  g.strokeStyle = "rgba(40,42,48,.32)"; g.lineWidth = 2;
  for (let i = 1; i < rows; i++) { const y = Math.round((i * h) / rows); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = "rgba(40,42,48,.2)";
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const x = ((j + (i % 2) * 0.5) * w) / cols; g.beginPath(); g.moveTo(x, (i * h) / rows); g.lineTo(x, ((i + 1) * h) / rows); g.stroke();
  }
  g.fillStyle = "rgba(40,42,48,.4)";
  for (let i = 1; i < rows; i++) for (let k = 0; k < 90; k++) g.fillRect((k * w) / 90, (i * h) / rows - 6, 2, 2);
}
/** Frost streaks around the cryogenic tanks. */
function frost(g: CanvasRenderingContext2D, w: number, y0: number, y1: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < 240; i++) {
    const x = r() * w, y = y0 + r() * (y1 - y0), l = 20 + r() * 90;
    const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, "rgba(214,232,242,.5)"); gr.addColorStop(1, "rgba(214,232,242,0)");
    g.fillStyle = gr; g.fillRect(x, y, 2 + r() * 7, l);
  }
}
const vertical = (g: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, fill: string, spacing = "0px") => {
  g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.font = font; g.fillStyle = fill; g.textAlign = "center"; g.textBaseline = "middle";
  (g as unknown as { letterSpacing: string }).letterSpacing = spacing; g.fillText(s, 0, 0); g.restore();
};

export function stage1Texture(f: Fonts) {
  return make(1024, 1536, (g, w, h) => {
    g.fillStyle = WHITE; g.fillRect(0, 0, w, h); panels(g, w, h, 9, 8, 3); frost(g, w, 120, 1100, 5);
    g.fillStyle = BLACK; g.fillRect(0, h - 92, w, 92);
    for (let i = 0; i < 4; i++) g.fillRect(i * 256, h - 230, 128, 140);
    g.fillStyle = RED; g.fillRect(0, h - 260, w, 18); g.fillRect(0, 26, w, 34);
    // name, twice, so it reads from either side
    for (const x of [512, 0, 1024]) {
      vertical(g, "UDAY", x, 660, `700 262px ${f.worm}`, RED, "-14px");
    }
    for (const x of [256, 768]) {
      // tricolour decal
      const W = 120, H = 27, X = x - 60, Y = 180;
      g.fillStyle = "#ff8a2b"; g.fillRect(X, Y, W, H); g.fillStyle = "#fff"; g.fillRect(X, Y + H, W, H); g.fillStyle = "#1a8a3c"; g.fillRect(X, Y + 2 * H, W, H);
      g.strokeStyle = "#1c3f94"; g.lineWidth = 3; g.beginPath(); g.arc(x, Y + 1.5 * H, 10, 0, 7); g.stroke();
      g.strokeStyle = "rgba(20,20,20,.35)"; g.lineWidth = 1.5; g.strokeRect(X, Y, W, 3 * H);
      g.fillStyle = BLACK; g.fillRect(x - 8, 330, 16, 780); // raceway
      g.fillStyle = "#d9dadc"; g.fillRect(x - 3, 330, 6, 780);
    }
  });
}
export function stage2Texture(f: Fonts) {
  return make(1024, 670, (g, w, h) => {
    g.fillStyle = WHITE; g.fillRect(0, 0, w, h); panels(g, w, h, 5, 8, 9); frost(g, w, 80, 400, 12);
    g.fillStyle = RED; g.fillRect(0, h - 74, w, 40); g.fillStyle = BLACK; g.fillRect(0, h - 26, w, 26);
    for (const x of [512, 0, 1024]) {
      g.font = `700 58px ${f.worm}`; g.fillStyle = BLACK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("PARIHAR", x, 262);
      g.fillStyle = RED; g.fillRect(x - 168, 312, 336, 12);
    }
    for (const x of [256, 768]) { // hatch
      g.fillStyle = "#e4e4e0"; g.strokeStyle = "rgba(20,20,20,.7)"; g.lineWidth = 4; g.beginPath(); g.roundRect(x - 60, 170, 120, 170, 34); g.fill(); g.stroke();
      g.beginPath(); g.arc(x, 226, 24, 0, 7); g.fillStyle = "#26303c"; g.fill(); g.stroke();
      g.fillStyle = RED; g.fillRect(x - 32, 292, 64, 8);
    }
  });
}
export function interstageTexture() {
  return make(1024, 200, (g, w, h) => {
    g.fillStyle = "#1b1b1c"; g.fillRect(0, 0, w, h); g.strokeStyle = "#55575b"; g.lineWidth = 4;
    for (let i = -4; i < 34; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 100, h); g.moveTo(i * 32 + 100, 0); g.lineTo(i * 32, h); g.stroke(); }
    g.fillStyle = "#8d9095"; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
  });
}
export function fairingTexture(half: number) {
  return make(512, 768, (g, w, h) => {
    g.fillStyle = WHITE; g.fillRect(0, 0, w, h); panels(g, w, h, 7, 4, 20 + half);
    g.fillStyle = RED; g.fillRect(0, h - 120, w, 54); g.fillStyle = BLACK; g.fillRect(0, h - 54, w, 14);
    g.fillStyle = "rgba(20,20,20,.7)"; g.fillRect(0, 0, 4, h); g.fillRect(w - 4, 0, 4, h);
  });
}
/** Soft sprite made of overlapping puffs. */
export function puffTexture(seed: number, wide: boolean) {
  const r = rng(seed);
  return make(256, wide ? 128 : 256, (g, w, h) => {
    const n = wide ? 46 : 26;
    for (let i = 0; i < n; i++) {
      const a = r() * 7, d = Math.sqrt(r()), R = (wide ? 16 + r() * 22 : 34 + r() * 34);
      const x = w / 2 + Math.cos(a) * d * (w / 2 - R - 2), y = h * (wide ? 0.58 : 0.5) + Math.sin(a) * d * (h / 2 - R - 2) * (wide ? 0.8 : 1);
      const gr = g.createRadialGradient(x, y - R * 0.2, 0, x, y, R);
      const lit = 255 - Math.max(0, (y / h - 0.45) * 90);
      gr.addColorStop(0, `rgba(${lit},${lit},${Math.min(255, lit + 6)},${wide ? 0.5 : 0.42})`); gr.addColorStop(1, `rgba(${lit},${lit},${lit},0)`);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  });
}
export function groundTexture() {
  const r = rng(77);
  return make(1024, 1024, (g, w, h) => {
    g.fillStyle = "#c9b08a"; g.fillRect(0, 0, w, h);
    // marsh and scrub
    for (let i = 0; i < 1500; i++) { g.fillStyle = ["rgba(122,132,82,.28)", "rgba(160,140,96,.3)", "rgba(96,116,84,.24)"][i % 3]; const x = r() * w, y = r() * h, s = 5 + r() * 32; g.beginPath(); g.ellipse(x, y, s, s * (0.3 + r() * 0.5), r() * 3, 0, 7); g.fill(); }
    // lagoons
    g.fillStyle = "#7fa8b8"; for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h; if (Math.hypot(x - 512, y - 512) < 110) continue; g.beginPath(); g.ellipse(x, y, 14 + r() * 50, 8 + r() * 18, r() * 3, 0, 7); g.fill(); }
    // sea and beach
    g.fillStyle = "#efdcb8"; g.beginPath(); g.moveTo(0, 250); for (let x = 0; x <= w; x += 32) g.lineTo(x, 292 + Math.sin(x * 0.013) * 26 + r() * 6); g.lineTo(w, 0); g.lineTo(0, 0); g.fill();
    g.fillStyle = "#5f9fb8"; g.beginPath(); g.moveTo(0, 230); for (let x = 0; x <= w; x += 32) g.lineTo(x, 272 + Math.sin(x * 0.013) * 26); g.lineTo(w, 0); g.lineTo(0, 0); g.fill();
    // crawlerway and roads
    g.strokeStyle = "#e3d6bf"; g.lineWidth = 9; g.beginPath(); g.moveTo(512, 512); g.lineTo(560, 760); g.lineTo(720, 1024); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(512, 512, 62, 0, 7); g.moveTo(450, 512); g.lineTo(150, 620); g.lineTo(0, 610); g.stroke();
  });
}
/** Tileable fractal noise; the earth shader builds sea, land and weather from it. */
export function noiseTexture() {
  const N = 256, out = new Uint8Array(N * N * 4), r = rng(404), acc = new Float32Array(N * N * 2);
  for (let c = 0; c < 2; c++) { let amp = 0.5; for (let f = 4; f <= 128; f *= 2) { const g = Float32Array.from({ length: f * f }, () => r()); const st = N / f;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const gx = x / st, gy = y / st, x0 = Math.floor(gx), y0 = Math.floor(gy); let u = gx - x0, v = gy - y0; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const x1 = (x0 + 1) % f, y1 = (y0 + 1) % f; acc[(y * N + x) * 2 + c] += amp * ((g[y0 * f + x0] * (1 - u) + g[y0 * f + x1] * u) * (1 - v) + (g[y1 * f + x0] * (1 - u) + g[y1 * f + x1] * u) * v); } amp *= 0.55; } }
  for (let i = 0; i < N * N; i++) { out[i * 4] = Math.min(255, acc[i * 2] * 235); out[i * 4 + 1] = Math.min(255, acc[i * 2 + 1] * 235); out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
/** One atlas holding every solar tile label. 6 x 6 cells. */
export function tileAtlas(f: Fonts) {
  const flat = SKILLS.flatMap((s, gi) => s.items.map((it) => ({ it, gi })));
  return make(2048, 1024, (g, w, h) => {
    const cw = w / 6, ch = h / 6;
    flat.forEach(({ it }, i) => {
      const x = (i % 6) * cw, y = Math.floor(i / 6) * ch;
      g.fillStyle = "#12356f"; g.fillRect(x, y, cw, ch);
      g.strokeStyle = "rgba(140,180,235,.4)"; g.lineWidth = 1.5;
      for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(x + (k * cw) / 8, y); g.lineTo(x + (k * cw) / 8, y + ch); g.stroke(); }
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x, y + (k * ch) / 4); g.lineTo(x + cw, y + (k * ch) / 4); g.stroke(); }
      g.strokeStyle = "#dfe3e8"; g.lineWidth = 9; g.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
      let size = 54; const words = it.replace(" reverse engineering", " RE").replace("React Native (Expo)", "React Native");
      do { size -= 2; g.font = `700 ${size}px ${f.sans}`; } while (g.measureText(words).width > cw - 44);
      g.fillStyle = "#12356f"; const tw = g.measureText(words).width; g.fillRect(x + cw / 2 - tw / 2 - 8, y + ch / 2 - size * 0.6, tw + 16, size * 1.2);
      g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(words, x + cw / 2, y + ch / 2 + 3);
    });
  });
}
export function hubTexture() {
  return make(1024, 1024, (g, w, h) => {
    g.fillStyle = "#ecece8"; g.fillRect(0, 0, w, h); panels(g, w, h, 14, 10, 51);
    for (const y of [180, 380, 644, 844]) for (const x of [100, 256, 412, 612, 768, 924]) { g.fillStyle = "#2a3440"; g.strokeStyle = "#8d9095"; g.lineWidth = 7; g.beginPath(); g.ellipse(x, y, 26, 18, 0, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = RED; g.fillRect(0, 60, w, 22); g.fillRect(0, h - 82, w, 22); g.fillStyle = "#b9bbbe"; g.fillRect(0, 270, w, 12); g.fillRect(0, h - 282, w, 12);
  });
}
export function stationTexture(f: Fonts) {
  return make(1024, 512, (g, w, h) => {
    g.fillStyle = "#eeeeea"; g.fillRect(0, 0, w, h); panels(g, w, h, 6, 12, 33);
    g.fillStyle = RED; g.fillRect(0, 60, w, 26); g.fillStyle = BLACK; g.fillRect(0, 96, w, 8);
    g.font = `700 74px ${f.worm}`; g.textAlign = "center"; for (const x of [256, 768]) g.fillText("CONTACT", x, 330);
  });
}

/** The lit cabin behind the docking hatch: rings running back to a bright window. */
export function cabinTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  const rings: [number, string][] = [[128, "#7d5a3c"], [118, "#c98f58"], [104, "#f2c98d"], [100, "#a76f43"], [88, "#f6d6a2"], [74, "#fc3d21"], [68, "#ffe6bd"], [54, "#d79a5f"], [50, "#fff2d8"], [30, "#ffffff"]];
  for (const [r, col] of rings) { g.fillStyle = col; g.beginPath(); g.arc(128, 128, r, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(90,50,20,.35)"; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; g.beginPath(); g.moveTo(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52); g.lineTo(128 + Math.cos(a) * 126, 128 + Math.sin(a) * 126); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
