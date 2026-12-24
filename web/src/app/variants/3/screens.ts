/* What the phone shows: its home screen, and the call at the end. Every word restates content.ts. */
import { PERSON, PROJECTS, ROLES } from "../_shared/content";
import { pill, type Draw } from "./build";

const localTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: PERSON.timeZone,
  hour: "2-digit",
  minute: "2-digit",
});
const localDay = new Intl.DateTimeFormat("en-GB", {
  timeZone: PERSON.timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
});
export const indoreTime = () => localTime.format(new Date());

type Glyph = (c: CanvasRenderingContext2D) => void; // drawn in a 100 x 100 box around 0,0
const bar = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r = 4) => {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const GLYPH: Record<string, Glyph> = {
  akin: (c) => {
    c.beginPath();
    c.arc(0, -8, 25, Math.PI * 0.85, Math.PI * 2.15);
    c.lineTo(0, 36);
    c.closePath();
    c.fill();
    c.globalCompositeOperation = "destination-out";
    c.beginPath();
    c.arc(0, -8, 10, 0, 7);
    c.fill();
  },
  tradyon: (c) => {
    bar(c, -30, 4, 15, 26);
    bar(c, -8, -12, 15, 42);
    bar(c, 14, -30, 15, 60);
  },
  delivo: (c) => {
    bar(c, -30, -26, 60, 54, 6);
    c.globalCompositeOperation = "destination-out";
    bar(c, -8, -30, 16, 32, 0);
  },
  fieldops: (c) => {
    bar(c, -32, -28, 64, 46, 16);
    c.beginPath();
    c.moveTo(-20, 12);
    c.lineTo(-22, 34);
    c.lineTo(2, 14);
    c.fill();
  },
  ehr: (c) => {
    bar(c, -10, -32, 20, 64, 4);
    bar(c, -32, -10, 64, 20, 4);
  },
  ecommerce: (c) => {
    bar(c, -28, -14, 56, 46, 8);
    c.lineWidth = 8;
    c.beginPath();
    c.arc(0, -14, 15, Math.PI, 0);
    c.stroke();
  },
  ticketing: (c) => {
    c.rotate(-0.25);
    bar(c, -36, -20, 72, 40, 6);
    c.globalCompositeOperation = "destination-out";
    for (const y of [-14, -3, 8]) bar(c, 10, y, 5, 6, 1);
    for (const x of [-36, 36]) {
      c.beginPath();
      c.arc(x, 0, 8, 0, 7);
      c.fill();
    }
  },
  copytrading: (c) => {
    c.lineWidth = 9;
    for (const [x, y] of [
      [-10, -8],
      [12, 10],
    ]) {
      c.beginPath();
      c.arc(x, y, 20, 0, 7);
      c.stroke();
    }
  },
  mail: (c) => {
    bar(c, -32, -22, 64, 46, 7);
    c.globalCompositeOperation = "destination-out";
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-28, -16);
    c.lineTo(0, 6);
    c.lineTo(28, -16);
    c.stroke();
  },
  call: (c) => {
    c.rotate(-0.8);
    c.lineWidth = 17;
    c.lineCap = "round";
    c.beginPath();
    c.arc(0, -22, 36, Math.PI * 0.2, Math.PI * 0.8);
    c.stroke();
  },
  resume: (c) => {
    bar(c, -24, -32, 48, 64, 7);
    c.globalCompositeOperation = "destination-out";
    for (const y of [-16, -2, 12]) bar(c, -14, y, y > 0 ? 16 : 28, 6, 3);
  },
};

/** An icon on its own small canvas, so that cut-outs only cut the icon. */
export function icon(
  c: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  size: number,
  color: string,
) {
  const g = GLYPH[id];
  if (!g) return;
  const cv = document.createElement("canvas");
  cv.width = cv.height = Math.ceil(size);
  const k = cv.getContext("2d")!;
  k.translate(size / 2, size / 2);
  k.scale(size / 100, size / 100);
  k.fillStyle = k.strokeStyle = color;
  g(k);
  c.drawImage(cv, x - size / 2, y - size / 2);
}

const statusBar = (c: CanvasRenderingContext2D, w: number, sans: string, color: string) => {
  c.fillStyle = color;
  c.font = `700 30px ${sans}`;
  c.textAlign = "left";
  c.fillText(indoreTime(), 62, 66);
  for (let i = 0; i < 4; i++) bar(c, w - 158 + i * 12, 62 - i * 6, 8, 8 + i * 6, 2);
  bar(c, w - 100, 44, 46, 24, 7);
  pill(c, w / 2 - 78, 30, 156, 46, 23, "#05070d");
};

const TILE: Record<string, string> = {
  akin: "#ff5a7d",
  tradyon: "#19a974",
  delivo: "#f59a0b",
  fieldops: "#0f8a6a",
  ehr: "#2f6bea",
  ecommerce: "#e8402c",
  ticketing: "#6b48d8",
  copytrading: "#14203b",
};

/** Home screen: his time, and one app for every job and project. */
export const homeScreen =
  (sans: string): Draw =>
  (c, w, h) => {
    c.fillStyle = "#1b2f7a";
    c.fillRect(0, 0, w, h);
    const disc = (x: number, y: number, r: number, f: string) => {
      c.fillStyle = f;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fill();
    };
    disc(w * 0.86, h * 0.34, 330, "#2f55d4");
    disc(w * 0.92, h * 0.3, 235, "#ff8a5c");
    disc(w * 0.97, h * 0.27, 140, "#ffd166");
    disc(w * 0.1, h * 1.02, 420, "#23409e");
    statusBar(c, w, sans, "#fff");
    c.fillStyle = "#fff";
    c.textAlign = "left";
    c.font = `800 176px ${sans}`;
    c.fillText(indoreTime(), 40, 300);
    c.font = `600 34px ${sans}`;
    c.fillText(localDay.format(new Date()), 52, 154);
    c.fillText(PERSON.location, 52, 360);
    const apps = [
      ...ROLES.map((r) => ({ id: r.id as string, name: r.company })),
      ...PROJECTS.map((p) => ({ id: p.id as string, name: p.short })),
    ];
    const col = (w - 60) / 4;
    apps.forEach((a, i) => {
      const x = 30 + col * ((i % 4) + 0.5),
        y = 620 + Math.floor(i / 4) * 200;
      pill(c, x - 55, y - 55, 110, 110, 30, TILE[a.id]);
      icon(c, a.id, x, y, 84, "#fff");
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.font = `600 23px ${sans}`;
      c.fillText(a.name, x, y + 88);
    });
    pill(c, 28, h - 190, w - 56, 158, 46, "#ffffff");
    [
      ["mail", "#2f6bea"],
      ["call", "#19a974"],
      ["resume", "#ff5a1f"],
    ].forEach(([id, f], i) => {
      const x = w / 2 + (i - 1) * 150;
      pill(c, x - 53, h - 164, 106, 106, 30, f);
      icon(c, id, x, h - 111, 80, "#fff");
    });
  };

/** Contact: the phone rings. The three buttons are the same links as beside it. */
export const callScreen =
  (sans: string): Draw =>
  (c, w, h) => {
    c.fillStyle = "#fff4df";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffd166";
    c.beginPath();
    c.arc(w / 2, 430, 480, 0, 7);
    c.fill();
    c.fillStyle = "#ffb02e";
    c.beginPath();
    c.arc(w / 2, 430, 300, 0, 7);
    c.fill();
    statusBar(c, w, sans, "#14203b");
    c.fillStyle = "#ff5a1f";
    c.beginPath();
    c.arc(w / 2, 430, 170, 0, 7);
    c.fill();
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.font = `800 200px ${sans}`;
    c.fillText("U", w / 2, 500);
    c.fillStyle = "#14203b";
    c.font = `800 74px ${sans}`;
    c.fillText(PERSON.first, w / 2, 720);
    c.font = `600 33px ${sans}`;
    c.fillText("Open to remote contract", w / 2, 785);
    c.fillText("or full-time work", w / 2, 828);
    (
      [
        ["mail", "Email", "#2f6bea"],
        ["call", "Call", "#19a974"],
        ["resume", "Résumé", "#14203b"],
      ] as const
    ).forEach(([id, name, f], i) => {
      const x = w / 2 + (i - 1) * 190;
      c.fillStyle = f;
      c.beginPath();
      c.arc(x, 1040, 78, 0, 7);
      c.fill();
      icon(c, id, x, 1040, 100, "#fff");
      c.fillStyle = "#14203b";
      c.font = `700 32px ${sans}`;
      c.fillText(name, x, 1166);
    });
  };
