import { PERSON } from "../_shared/content";

export const SW = 512,
  SH = 1016;
export type ScreenMode = "lock" | "akin" | "ring";

const CITIES = [
  { n: "New York", x: 142, y: 306, d: "Dinner" },
  { n: "Dubai", x: 296, y: 372, d: "Rooftop" },
  { n: "Delhi", x: 384, y: 330, d: "Supper" },
  { n: "Mumbai", x: 366, y: 420, d: "Walk" },
];

/* Coarse dot map: rows of [start, end] runs on a 32 px grid. Recognisable, not cartographic. */
const LAND: [number, number, number][] = [
  [0, 1, 6],
  [0, 8, 9],
  [0, 14, 30],
  [1, 1, 8],
  [1, 13, 30],
  [2, 2, 8],
  [2, 13, 29],
  [3, 3, 7],
  [3, 13, 28],
  [4, 3, 6],
  [4, 13, 27],
  [5, 4, 5],
  [5, 13, 18],
  [5, 20, 26],
  [6, 5, 6],
  [6, 13, 19],
  [6, 22, 23],
  [6, 26, 27],
  [7, 6, 9],
  [7, 14, 19],
  [7, 26, 28],
  [8, 6, 10],
  [8, 16, 19],
  [9, 7, 10],
  [9, 16, 18],
  [9, 27, 30],
  [10, 7, 9],
  [10, 16, 18],
  [10, 27, 30],
  [11, 7, 8],
  [11, 17, 17],
  [12, 7, 7],
];

export function drawScreen(
  c: CanvasRenderingContext2D,
  sans: string,
  mode: ScreenMode,
  page: number,
  t: number,
  ringK: number,
) {
  const f = (w: number, s: number) => {
    c.font = `${w} ${s}px ${sans}`;
  };
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  if (mode === "akin") {
    c.fillStyle = "#f4efe3";
    c.fillRect(0, 0, SW, SH);
    c.fillStyle = "#17191c";
    f(800, 46);
    c.fillText("Akin", 34, 84);
    f(500, 22);
    c.fillStyle = "#5a5a54";
    c.fillText("Invite-only events", 34, 118);
    c.save();
    c.beginPath();
    c.rect(0, 140, SW, 770);
    c.clip();
    for (let i = 0; i < 3; i++) {
      const ox = (i - page) * SW;
      if (Math.abs(ox) >= SW) continue;
      c.save();
      c.translate(ox, 0);
      if (i === 0) {
        c.fillStyle = "#0e5c4a";
        rr(c, 20, 150, 472, 520, 34);
        c.fill();
        c.save();
        rr(c, 20, 150, 472, 520, 34);
        c.clip();
        c.fillStyle = "rgba(245,240,226,.3)";
        for (const [r, a, b] of LAND)
          for (let x = a; x <= b; x++) {
            c.beginPath();
            c.arc(32 + x * 15, 232 + r * 28, 4.6, 0, 7);
            c.fill();
          }
        c.restore();
        CITIES.forEach((k, j) => {
          const pulse = (t * 0.6 + j * 0.25) % 1;
          c.strokeStyle = `rgba(255,196,64,${1 - pulse})`;
          c.lineWidth = 4;
          c.beginPath();
          c.arc(k.x, k.y, 10 + pulse * 34, 0, 7);
          c.stroke();
          c.fillStyle = "#ffc440";
          c.beginPath();
          c.arc(k.x, k.y, 11, 0, 7);
          c.fill();
          f(700, 23);
          c.fillStyle = "#fff8e6";
          c.textAlign = "center";
          c.fillText(k.n, k.x + (j === 2 ? 26 : 0), k.y + (j === 3 ? 44 : -24));
          c.textAlign = "left";
        });
        c.fillStyle = "#17191c";
        f(800, 40);
        c.fillText("Four cities", 34, 736);
        f(500, 25);
        c.fillStyle = "#4a4a45";
        c.fillText("Swipe to see a ticket", 34, 776);
        CITIES.forEach((k, j) => {
          c.fillStyle = j === Math.floor(t * 0.8) % 4 ? "#dd9a00" : "#ddd6c4";
          rr(c, 34 + j * 112, 806, 102, 62, 18);
          c.fill();
          c.fillStyle = "#17191c";
          f(700, 18);
          c.textAlign = "center";
          c.fillText(k.n, 85 + j * 112, 844);
          c.textAlign = "left";
        });
      } else if (i === 1) {
        c.fillStyle = "#dd9a00";
        rr(c, 34, 160, 444, 700, 36);
        c.fill();
        c.fillStyle = "#f4efe3";
        c.beginPath();
        c.arc(34, 520, 24, 0, 7);
        c.arc(478, 520, 24, 0, 7);
        c.fill();
        c.strokeStyle = "#17191c";
        c.setLineDash([10, 12]);
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(70, 520);
        c.lineTo(442, 520);
        c.stroke();
        c.setLineDash([]);
        c.fillStyle = "#17191c";
        f(600, 26);
        c.fillText("Digital ticket", 72, 224);
        f(850, 84);
        c.fillText("Mumbai", 68, 322);
        f(600, 28);
        c.fillText("Invite only", 72, 372);
        f(500, 25);
        c.fillText("Show this at the door", 72, 464);
        let s = 9;
        for (let y = 0; y < 13; y++)
          for (let x = 0; x < 13; x++) {
            s = (s * 73 + 41) % 997;
            const e = (x < 4 && y < 4) || (x > 8 && y < 4) || (x < 4 && y > 8);
            if (e ? !(x % 9 === 1 && y % 9 === 1) : s % 2) c.fillRect(152 + x * 16, 574 + y * 16, 16, 16);
          }
        const sw = (t * 0.35) % 1;
        c.fillStyle = "rgba(255,255,255,.55)";
        c.fillRect(140, 566 + sw * 224, 232, 5);
      } else {
        c.fillStyle = "#17191c";
        f(800, 40);
        c.fillText("Notifications", 34, 204);
        [
          "Your booking is confirmed",
          "Your ticket is ready",
          "New event near you",
          "Sign-in code sent",
        ].forEach((m, j) => {
          const a = Math.min(1, Math.max(0, (t % 6) * 1.6 - j * 0.6));
          c.globalAlpha = 0.25 + 0.75 * a;
          c.fillStyle = "#fffdf6";
          rr(c, 30, 240 + j * 142 + (1 - a) * 20, 452, 122, 28);
          c.fill();
          c.fillStyle = ["#0e5c4a", "#dd9a00", "#b87333", "#17191c"][j];
          c.beginPath();
          c.arc(84, 301 + j * 142 + (1 - a) * 20, 28, 0, 7);
          c.fill();
          c.fillStyle = "#17191c";
          f(650, 26);
          c.fillText(m, 130, 310 + j * 142 + (1 - a) * 20);
          c.globalAlpha = 1;
        });
      }
      c.restore();
    }
    c.restore();
    for (let i = 0; i < 3; i++) {
      const o = Math.max(0, 1 - Math.abs(i - page));
      c.fillStyle = o > 0.5 ? "#17191c" : "#bdb6a4";
      rr(c, 220 + i * 28 - o * 6, 940, 14 + o * 12, 14, 7);
      c.fill();
    }
    return;
  }
  const g = c.createLinearGradient(0, 0, 340, SH);
  if (mode === "ring") {
    g.addColorStop(0, "#0e5c4a");
    g.addColorStop(1, "#07392e");
  } else {
    g.addColorStop(0, "#f0c04e");
    g.addColorStop(0.5, "#dd9a00");
    g.addColorStop(1, "#b8652c");
  }
  c.fillStyle = g;
  c.fillRect(0, 0, SW, SH);
  // concentric machined arcs, slowly turning
  c.lineWidth = 20;
  for (let i = 0; i < 9; i++) {
    c.strokeStyle = `rgba(255,244,214,${0.05 + (i % 3) * 0.05})`;
    c.beginPath();
    const a = t * (0.05 + i * 0.012) * (i % 2 ? -1 : 1) + i;
    c.arc(420, 760, 80 + i * 52, a, a + 3.4 + (i % 4) * 0.5);
    c.stroke();
  }
  c.textAlign = "center";
  c.fillStyle = "#fffaf0";
  if (mode === "lock") {
    const now = new Intl.DateTimeFormat("en-GB", {
      timeZone: PERSON.timeZone,
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());
    c.fillStyle = "#17191c";
    f(600, 30);
    c.fillText(PERSON.location, SW / 2, 150);
    f(800, 158);
    c.fillText(now, SW / 2, 296);
    c.fillStyle = "rgba(255,250,238,.95)";
    rr(c, 34, 700, 444, 150, 32);
    c.fill();
    c.textAlign = "left";
    c.fillStyle = "#17191c";
    f(750, 29);
    c.fillText("Open for work", 66, 758);
    f(500, 25);
    c.fillText("Remote contract or full-time", 66, 802);
  } else {
    f(600, 30);
    c.fillText("Incoming", SW / 2, 150);
    f(800, 64);
    c.fillText("New message", SW / 2, 236);
    f(500, 28);
    c.fillText(PERSON.email, SW / 2, 288);
    const cy = 540;
    for (let i = 0; i < 3; i++) {
      const q = (t * 0.7 + i / 3) % 1;
      c.strokeStyle = `rgba(255,196,64,${(1 - q) * ringK})`;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(SW / 2, cy, 84 + q * 130, 0, 7);
      c.stroke();
    }
    c.fillStyle = "#ffc440";
    c.beginPath();
    c.arc(SW / 2, cy, 84, 0, 7);
    c.fill();
    c.strokeStyle = "#17191c";
    c.lineWidth = 7;
    c.lineJoin = "round";
    c.strokeRect(SW / 2 - 40, cy - 27, 80, 54);
    c.beginPath();
    c.moveTo(SW / 2 - 40, cy - 25);
    c.lineTo(SW / 2, cy + 8);
    c.lineTo(SW / 2 + 40, cy - 25);
    c.stroke();
    c.fillStyle = "#fffaf0";
    rr(c, 60, 820, 392, 104, 52);
    c.fill();
    c.fillStyle = "#0e5c4a";
    f(750, 36);
    c.fillText("Tap to write", SW / 2, 884);
  }
}

export function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath(); // roundRect needs Safari 16
}
