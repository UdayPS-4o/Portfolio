import * as THREE from "three";
import { canvas } from "./util";

/** Canvas-drawn app screens, shared by the desk (small) and the phone (large). */
export const TABS = ["Events", "Ticket", "Map", "Alerts"] as const;
export type Tab = (typeof TABS)[number];
const rr = (
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  c: string,
) => {
  g.fillStyle = c;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
};
const scene = (g: CanvasRenderingContext2D, city: string, x: number, y: number, w: number, h: number) => {
  g.save();
  g.beginPath();
  g.roundRect(x, y, w, h, 26);
  g.clip();
  g.translate(x, y);
  const c = {
    Delhi: ["#f2a65a", "#c8553d", "#7c2d2d"],
    Mumbai: ["#8fc7c4", "#2f7f86", "#174a55"],
    "New York": ["#f3c9a8", "#c96f6f", "#4b3550"],
    Dubai: ["#f7dc9a", "#e0a13c", "#9a5a22"],
  }[city]!;
  g.fillStyle = c[0];
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff3d6";
  g.beginPath();
  g.arc(w * 0.76, h * 0.36, h * 0.17, 0, 7);
  g.fill();
  const b = (px: number, bw: number, bh: number, k: number) => {
    g.fillStyle = c[k];
    g.fillRect(px * w, h - bh * h, bw * w, bh * h);
  };
  if (city === "Delhi") {
    b(0, 1, 0.16, 2);
    g.fillStyle = c[1];
    g.beginPath();
    g.arc(w * 0.34, h * 0.56, h * 0.2, 0, 7);
    g.fill();
    b(0.18, 0.32, 0.42, 1);
    g.fillStyle = c[0];
    g.beginPath();
    g.arc(w * 0.34, h * 0.74, h * 0.1, 0, 7);
    g.fill();
    b(0.3, 0.08, 0.26, 0);
    b(0.12, 0.02, 0.7, 1);
    b(0.54, 0.02, 0.7, 1);
  }
  if (city === "Mumbai") {
    b(0, 1, 0.22, 2);
    b(0.12, 0.44, 0.62, 1);
    g.fillStyle = c[0];
    for (const [a, k] of [
      [0.34, 0.09],
      [0.19, 0.045],
      [0.49, 0.045],
    ]) {
      g.beginPath();
      g.arc(a * w, h * 0.62, k * w, Math.PI, 0);
      g.fill();
      g.fillRect((a - k) * w, h * 0.62, k * 2 * w, h * 0.17);
    }
    for (const a of [0.12, 0.23, 0.42, 0.53]) b(a, 0.03, 0.74, 1);
  }
  if (city === "New York")
    for (let i = 0; i < 13; i++) b(i * 0.08, 0.07, 0.25 + ((i * 37) % 11) / 22, 1 + (i % 2));
  if (city === "Dubai") {
    for (let i = 0; i < 9; i++) b(i * 0.12, 0.08, 0.18 + ((i * 23) % 7) / 24, 1);
    g.fillStyle = c[2];
    g.beginPath();
    g.moveTo(w * 0.37, h);
    g.lineTo(w * 0.415, h * 0.08);
    g.lineTo(w * 0.46, h);
    g.fill();
  }
  g.restore();
};
export function drawPhone(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  font: string,
  tab: Tab,
  city: string,
  t = 1,
) {
  const f = (s: number, w = 500) => {
    g.font = `${w} ${s}px ${font}`;
  };
  g.fillStyle = "#fbf4e6";
  g.fillRect(0, 0, W, H);
  g.textBaseline = "alphabetic";
  g.textAlign = "left";
  g.fillStyle = "#1f2536";
  f(64, 700);
  g.fillText("Akin", 44, 142);
  rr(g, W - 116, 88, 72, 72, 36, "#d7352b");
  rr(g, W - 92, 104, 24, 24, 12, "#fff");
  rr(g, W - 100, 132, 40, 18, 9, "#fff");
  const cities = ["Delhi", "Mumbai", "New York", "Dubai"];
  if (tab === "Events") {
    f(30);
    g.fillStyle = "#5c5f6e";
    g.fillText("Invite-only events", 44, 196);
    cities.forEach((c, i) => {
      const y = 226 + i * 218,
        on = c === city;
      rr(g, 34, y, W - 68, 202, 30, on ? "#1f2536" : "#fffdf7");
      scene(g, c, 48, y + 14, 210, 174);
      g.fillStyle = on ? "#fff6e0" : "#1f2536";
      f(42, 700);
      g.fillText(c, 284, y + 78);
      f(27);
      g.fillStyle = on ? "#e8c98b" : "#676a78";
      g.fillText(on ? "Selected" : "Tap to open", 284, y + 122);
    });
  } else if (tab === "Ticket") {
    f(30);
    g.fillStyle = "#5c5f6e";
    g.fillText("Digital ticket", 44, 196);
    rr(g, 34, 232, W - 68, 830, 40, "#d7352b");
    scene(g, city, 62, 260, W - 124, 300);
    g.fillStyle = "#fff6e0";
    f(70, 700);
    g.fillText(city, 66, 646);
    f(30);
    g.fillText("Invite-only event", 68, 694);
    g.fillStyle = "#fbf4e6";
    for (const x of [34, W - 34]) {
      g.beginPath();
      g.arc(x, 738, 26, 0, 7);
      g.fill();
    }
    g.strokeStyle = "#fbf4e6";
    g.lineWidth = 4;
    g.setLineDash([12, 12]);
    g.beginPath();
    g.moveTo(76, 738);
    g.lineTo(W - 76, 738);
    g.stroke();
    g.setLineDash([]);
    rr(g, W / 2 - 128, 776, 256, 256, 18, "#fff6e0");
    g.fillStyle = "#1f2536";
    for (let y = 0; y < 15; y++)
      for (let x = 0; x < 15; x++) {
        const cr = (a: number, b: number) => x >= a && x < a + 4 && y >= b && y < b + 4;
        if (
          cr(0, 0) || cr(11, 0) || cr(0, 11)
            ? !((x % 11 === 1 || x % 11 === 2) && (y % 11 === 1 || y % 11 === 2)) || false
            : (x * 7 + y * 13 + x * y) % 5 < 2
        )
          g.fillRect(W / 2 - 113 + x * 15, 791 + y * 15, 14, 14);
      }
  } else if (tab === "Map") {
    f(30);
    g.fillStyle = "#5c5f6e";
    g.fillText(`Members near you, ${city}`, 44, 196);
    g.save();
    g.beginPath();
    g.roundRect(34, 232, W - 68, 850, 40);
    g.clip();
    g.fillStyle = "#dfe8d2";
    g.fillRect(0, 200, W, 900);
    g.fillStyle = "#a9d0d2";
    g.beginPath();
    g.moveTo(0, 860);
    g.quadraticCurveTo(260, 760, W, 960);
    g.lineTo(W, 1100);
    g.lineTo(0, 1100);
    g.fill();
    g.strokeStyle = "#fffdf7";
    for (let i = 0; i < 9; i++) {
      g.lineWidth = i % 3 ? 12 : 26;
      g.beginPath();
      g.moveTo(-50 + i * 96, 200);
      g.lineTo(60 + i * 88, 1100);
      g.moveTo(0, 270 + i * 92);
      g.lineTo(W, 230 + i * 100);
      g.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const x = 110 + ((i * 173) % 430),
        y = 330 + ((i * 271) % 610),
        p = 1 + 0.14 * Math.sin(t * 4 + i);
      g.fillStyle = "rgba(215,53,43,.18)";
      g.beginPath();
      g.arc(x, y, 60 * p, 0, 7);
      g.fill();
      g.fillStyle = ["#d7352b", "#27324a", "#e8a02b"][i % 3];
      g.beginPath();
      g.arc(x, y, 30, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(x, y - 7, 9, 0, 7);
      g.arc(x, y + 15, 15, Math.PI, 0);
      g.fill();
    }
    g.restore();
  } else {
    f(30);
    g.fillStyle = "#5c5f6e";
    g.fillText("Push notifications", 44, 196);
    ["Booking confirmed", "Your ticket is ready", "New event in " + city, "Update installed"].forEach(
      (s, i) => {
        const y = 234 + i * 158;
        rr(g, 34, y, W - 68, 138, 32, i ? "#fffdf7" : "#ffe3ad");
        rr(g, 58, y + 32, 74, 74, 22, ["#d7352b", "#27324a", "#2f7f86", "#e8a02b"][i]);
        g.strokeStyle = "#fff";
        g.lineWidth = 7;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(78, y + 70);
        g.lineTo(91, y + 83);
        g.lineTo(114, y + 56);
        g.stroke();
        g.fillStyle = "#1f2536";
        f(33, 600);
        g.fillText(s, 158, y + 81);
      },
    );
  }
  rr(g, 22, H - 140, W - 44, 112, 40, "#1f2536");
  g.textAlign = "center";
  TABS.forEach((s, i) => {
    const x = 22 + ((i + 0.5) * (W - 44)) / 4;
    if (s === tab) rr(g, x - 68, H - 122, 136, 76, 30, "#e8b04b");
    g.fillStyle = s === tab ? "#1f2536" : "#f3ead7";
    f(30, 600);
    g.fillText(s, x, H - 74);
  });
  g.textAlign = "left";
}
export const phoneTexture = (font: string) =>
  canvas(620, 1240, (g, w, h) => drawPhone(g, w, h, font, "Events", "Mumbai"));

/** The laptop: a chat whose answer draws itself as charts. t loops 0..1, kind picks the chart. */
export function drawChat(
  g: CanvasRenderingContext2D,
  W: number,
  H: number,
  font: string,
  t: number,
  kind: number,
) {
  const f = (s: number, w = 500) => {
    g.font = `${w} ${s}px ${font}`;
  };
  g.fillStyle = "#fffaf0";
  g.fillRect(0, 0, W, H);
  rr(g, 0, 0, 210, H, 0, "#23413b");
  g.fillStyle = "#fff3d6";
  f(34, 700);
  g.fillText("Trade chat", 26, 58);
  ["Bars", "Trend", "Share"].forEach((s, i) => {
    rr(g, 18, 90 + i * 62, 174, 48, 14, i === kind ? "#e8b04b" : "#2f554d");
    g.fillStyle = i === kind ? "#23413b" : "#e9f0e4";
    f(25, 600);
    g.fillText(s, 40, 123 + i * 62);
  });
  const q = ["Compare by country", "How did it move?", "Who has the share?"][kind],
    n = Math.floor(Math.min(1, t * 5) * q.length);
  rr(g, W - 420, 30, 390, 64, 26, "#d7352b");
  g.fillStyle = "#fff";
  f(30, 600);
  g.fillText(q.slice(0, n), W - 396, 72);
  if (t < 0.2) return;
  rr(g, 240, 116, W - 270, H - 146, 26, "#f1e6cc");
  const k = Math.min(1, (t - 0.24) * 2.6),
    e = Math.max(0, 1 - Math.pow(1 - Math.max(0, k), 3)),
    x0 = 280,
    y0 = H - 70,
    cw = W - 350,
    ch = H - 260;
  g.fillStyle = "#23413b";
  f(27, 600);
  g.fillText("Answer from trade data", 270, 158);
  const cs = ["#d7352b", "#e8a02b", "#2f7f86", "#23413b", "#c98d4e", "#7c9c6b"];
  if (kind === 0)
    [0.55, 0.92, 0.7, 0.42, 0.8, 0.6].forEach((v, i) => {
      const h = v * ch * Math.min(1, Math.max(0, e * 1.6 - i * 0.12));
      rr(g, x0 + (i * cw) / 6, y0 - h, cw / 6 - 22, h + 1, 8, cs[i]);
    });
  if (kind === 1)
    for (let s = 0; s < 2; s++) {
      g.strokeStyle = cs[s * 2];
      g.lineWidth = 9;
      g.lineJoin = "round";
      g.beginPath();
      for (let i = 0; i <= 40 * e; i++) {
        const u = i / 40,
          y = y0 - ch * (0.2 + 0.55 * u * (s ? 0.7 : 1.1) + 0.13 * Math.sin(u * 9 + s * 2));
        if (i) g.lineTo(x0 + u * cw, y);
        else g.moveTo(x0, y);
      }
      g.stroke();
    }
  if (kind === 2) {
    let a = -Math.PI / 2;
    [0.34, 0.24, 0.18, 0.14, 0.1].forEach((v, i) => {
      const b = a + v * Math.PI * 2 * e;
      g.strokeStyle = cs[i];
      g.lineWidth = 54;
      g.lineCap = "butt";
      g.beginPath();
      g.arc(x0 + cw / 2, y0 - ch / 2 + 6, ch * 0.4, a, b);
      g.stroke();
      a = b;
    });
  }
  g.strokeStyle = "#23413b";
  g.lineWidth = 3;
  if (kind < 2) {
    g.beginPath();
    g.moveTo(x0 - 6, y0);
    g.lineTo(x0 + cw, y0);
    g.stroke();
  }
}
export type Mapd = THREE.CanvasTexture;
