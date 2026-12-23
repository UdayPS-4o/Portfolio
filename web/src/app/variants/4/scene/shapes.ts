import { rng } from "../../_shared/kit";

/** Every formation is a cloud of N points in local space, about 48 x 30 units. w = accent colour amount. */
export const FORMS = [
  "uday",
  "murmur",
  "pin",
  "pins",
  "bubble",
  "bars",
  "ship",
  "shop",
  "pulse",
  "key",
  "cart",
  "queue",
  "queue2",
  "candles",
  "roost",
  "plane",
  "envelope",
] as const;
export type Form = (typeof FORMS)[number];
export const formIndex = (f: Form) => FORMS.indexOf(f);

const CW = 768,
  CH = 480,
  U = 48 / CW;
const INK = "#f00",
  ACC = "#ff0",
  OFF = "#000";
type C = CanvasRenderingContext2D;
const poly = (c: C, pts: number[][], close = true) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
};
const rr = (c: C, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath();
  if (typeof c.roundRect === "function") c.roundRect(x, y, w, h, r);
  else {
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  } // Safari 15
  c.fill();
};
const disc = (c: C, x: number, y: number, r: number) => {
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
};

function pin(c: C, x: number, tip: number, r: number) {
  c.fillStyle = INK;
  const cy = tip - r * 2.35;
  c.beginPath();
  c.arc(x, cy, r, Math.PI * 0.86, Math.PI * 2.14);
  c.quadraticCurveTo(x + r * 0.55, cy + r * 1.3, x, tip);
  c.quadraticCurveTo(x - r * 0.55, cy + r * 1.3, x - r * 0.9, cy + r * 0.42);
  c.fill();
  c.fillStyle = OFF;
  disc(c, x, cy, r * 0.46);
}

const DRAW: Partial<Record<Form, (c: C, font: string) => void>> = {
  uday(c, font) {
    c.font = `700 262px ${font}, Georgia, serif`;
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.fillStyle = INK;
    c.strokeStyle = INK;
    c.lineJoin = "round";
    c.lineWidth = 9;
    const letters = ["U", "D", "A", "Y"],
      ws = letters.map((l) => c.measureText(l).width);
    const gap = 4,
      sum = ws.reduce((a, b) => a + b, 0) + gap * 3,
      k = Math.min(1, 744 / sum);
    c.save();
    c.translate(CW / 2, 330);
    c.scale(k, 1);
    let x = -sum / 2;
    letters.forEach((l, i) => {
      c.fillText(l, x + ws[i] / 2, 0);
      c.strokeText(l, x + ws[i] / 2, 0);
      x += ws[i] + gap;
    });
    c.restore();
  },
  pin(c) {
    pin(c, 384, 412, 124);
    c.strokeStyle = ACC;
    c.lineWidth = 11;
    c.beginPath();
    c.ellipse(384, 424, 150, 34, 0, 0, 7);
    c.stroke();
  },
  pins(c) {
    [
      [110, 330],
      [292, 420],
      [476, 300],
      [658, 390],
    ].forEach(([x, y]) => {
      pin(c, x, y, 62);
      c.strokeStyle = ACC;
      c.lineWidth = 9;
      c.beginPath();
      c.ellipse(x, y + 7, 62, 15, 0, 0, 7);
      c.stroke();
    });
  },
  bubble(c) {
    c.fillStyle = INK;
    rr(c, 120, 70, 528, 270, 74);
    poly(c, [
      [210, 320],
      [330, 330],
      [190, 440],
    ]);
    c.fill();
    c.fillStyle = OFF;
    [264, 384, 504].forEach((x) => disc(c, x, 205, 42));
    c.fillStyle = ACC;
    [264, 384, 504].forEach((x) => disc(c, x, 205, 24));
  },
  bars(c) {
    c.fillStyle = INK;
    [110, 160, 135, 215, 270, 330].forEach((h, i) => c.fillRect(106 + i * 100, 420 - h, 62, h));
    c.fillRect(70, 432, 640, 12);
    c.strokeStyle = ACC;
    c.lineWidth = 10;
    c.lineJoin = "round";
    poly(
      c,
      [
        [136, 262],
        [236, 208],
        [336, 232],
        [436, 150],
        [536, 96],
        [648, 36],
      ],
      false,
    );
    c.stroke();
    c.fillStyle = ACC;
    poly(c, [
      [676, 18],
      [662, 66],
      [626, 30],
    ]);
    c.fill();
  },
  ship(c) {
    c.fillStyle = INK;
    poly(c, [
      [36, 300],
      [738, 300],
      [690, 392],
      [84, 392],
    ]);
    c.fill();
    c.fillRect(70, 150, 96, 150);
    c.fillRect(52, 138, 132, 20);
    c.fillRect(96, 92, 34, 50);
    c.fillStyle = OFF;
    [176, 212, 248].forEach((y) => c.fillRect(84, y, 68, 13));
    const rows = [
      [0, 7],
      [0, 7],
      [1, 6],
      [2, 5],
    ];
    rows.forEach(([a, b], r) => {
      for (let i = a; i < b; i++) {
        c.fillStyle = (i * 2 + r) % 3 === 0 ? ACC : INK;
        c.fillRect(200 + i * 70, 258 - r * 44, 62, 36);
      }
    });
    c.strokeStyle = ACC;
    c.lineWidth = 9;
    c.beginPath();
    for (let x = 10; x <= 758; x += 6) {
      const y = 420 + Math.sin(x / 26) * 9;
      if (x === 10) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
    c.fillStyle = INK;
    disc(c, 104, 62, 15);
    disc(c, 78, 40, 20);
    disc(c, 40, 24, 14);
  },
  shop(c) {
    c.fillStyle = INK;
    c.fillRect(96, 60, 420, 26);
    for (let i = 0; i < 7; i++) {
      c.fillStyle = i % 2 ? ACC : INK;
      const x = 96 + i * 60;
      c.fillRect(x + 2, 92, 56, 62);
      c.beginPath();
      c.arc(x + 30, 154, 28, 0, Math.PI);
      c.fill();
    }
    c.fillStyle = INK;
    c.fillRect(104, 176, 18, 262);
    c.fillRect(490, 176, 18, 262);
    for (let y = 196; y < 330; y += 23) c.fillRect(132, y, 348, 14);
    c.fillRect(270, 334, 72, 12);
    c.fillRect(132, 392, 348, 46);
    // the receipt
    c.fillStyle = INK;
    const pts: number[][] = [
      [556, 116],
      [712, 116],
      [712, 420],
    ];
    for (let i = 0; i <= 6; i++) pts.push([712 - i * 26, i % 2 ? 442 : 420]);
    poly(c, pts);
    c.fill();
    c.fillStyle = OFF;
    [
      [150, 92],
      [190, 112],
      [222, 74],
      [254, 104],
    ].forEach(([y, w]) => c.fillRect(578, y, w, 13));
    c.fillRect(578, 330, 112, 24);
  },
  pulse(c) {
    c.strokeStyle = INK;
    c.lineWidth = 24;
    c.lineJoin = "round";
    c.lineCap = "round";
    poly(
      c,
      [
        [24, 262],
        [190, 262],
        [226, 212],
        [262, 262],
        [306, 262],
        [340, 312],
        [396, 54],
        [450, 432],
        [490, 262],
        [548, 262],
        [592, 196],
        [636, 262],
        [744, 262],
      ],
      false,
    );
    c.stroke();
  },
  key(c) {
    c.fillStyle = INK;
    disc(c, 190, 240, 136);
    c.fillStyle = OFF;
    disc(c, 190, 240, 72);
    c.fillStyle = INK;
    c.fillRect(312, 214, 420, 52);
    c.fillRect(600, 262, 46, 88);
    c.fillRect(676, 262, 46, 118);
    c.fillRect(530, 262, 40, 52);
    c.strokeStyle = ACC;
    c.lineWidth = 14;
    c.beginPath();
    c.arc(190, 240, 104, 0, 7);
    c.stroke();
  },
  cart(c) {
    c.save();
    c.translate(40, 0);
    c.transform(1, 0, -0.1, 1, 40, 0);
    c.strokeStyle = INK;
    c.lineWidth = 22;
    c.lineCap = "round";
    c.lineJoin = "round";
    poly(
      c,
      [
        [168, 66],
        [236, 66],
        [312, 330],
        [600, 330],
      ],
      false,
    );
    c.stroke();
    c.fillStyle = INK;
    poly(c, [
      [262, 118],
      [664, 118],
      [606, 288],
      [310, 288],
    ]);
    c.fill();
    c.fillStyle = OFF;
    for (let i = 1; i < 6; i++) {
      poly(c, [
        [264 + i * 66, 134],
        [274 + i * 66, 134],
        [316 + i * 48, 274],
        [306 + i * 48, 274],
      ]);
      c.fill();
    }
    c.fillRect(270, 180, 390, 9);
    c.fillRect(280, 232, 350, 9);
    c.fillStyle = INK;
    [360, 566].forEach((x) => disc(c, x, 398, 38));
    c.fillStyle = ACC;
    [360, 566].forEach((x) => disc(c, x, 398, 17));
    c.restore();
    c.fillStyle = ACC;
    [
      [8, 150, 150],
      [48, 214, 130],
      [4, 278, 190],
      [70, 342, 130],
    ].forEach(([x, y, w]) => rr(c, x, y, w, 11, 5));
  },
  candles(c) {
    const hs = [
      [250, 90, 0],
      [214, 110, 0],
      [230, 70, 1],
      [160, 120, 0],
      [96, 130, 0],
    ];
    [-1, 1].forEach((s) =>
      hs.forEach(([y, h, dn], i) => {
        const x = 384 + s * (330 - i * 68) - 21;
        c.fillStyle = dn ? ACC : INK;
        c.fillRect(x, y, 42, h);
        c.fillRect(x + 17, y - 36, 8, h + 76);
      }),
    );
    c.fillStyle = ACC;
    for (let y = 40; y < 440; y += 34) c.fillRect(380, y, 8, 18);
    c.fillStyle = INK;
    c.fillRect(20, 424, 728, 9);
  },
  plane(c) {
    c.fillStyle = INK;
    poly(c, [
      [738, 60],
      [150, 206],
      [330, 270],
    ]);
    c.fill();
    poly(c, [
      [738, 72],
      [392, 292],
      [560, 372],
    ]);
    c.fill();
    c.fillStyle = ACC;
    poly(c, [
      [722, 74],
      [344, 284],
      [352, 400],
      [384, 300],
    ]);
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 9;
    c.setLineDash([26, 20]);
    c.beginPath();
    c.moveTo(310, 392);
    c.bezierCurveTo(230, 470, 130, 452, 140, 386);
    c.bezierCurveTo(152, 322, 236, 372, 178, 424);
    c.bezierCurveTo(130, 462, 60, 440, 12, 400);
    c.stroke();
    c.setLineDash([]);
  },
  envelope(c) {
    c.fillStyle = INK;
    rr(c, 134, 90, 500, 310, 16);
    c.strokeStyle = OFF;
    c.lineWidth = 15;
    c.lineJoin = "round";
    poly(
      c,
      [
        [134, 100],
        [384, 280],
        [634, 100],
      ],
      false,
    );
    c.stroke();
    poly(
      c,
      [
        [134, 398],
        [320, 240],
      ],
      false,
    );
    c.stroke();
    poly(
      c,
      [
        [634, 398],
        [448, 240],
      ],
      false,
    );
    c.stroke();
    c.fillStyle = OFF;
    disc(c, 384, 262, 50);
    c.fillStyle = ACC;
    disc(c, 384, 262, 36);
  },
};
const DEPTH: Partial<Record<Form, number>> = {
  uday: 1.4,
  ship: 2.6,
  bars: 2,
  candles: 1.8,
  key: 1.2,
  pin: 1.8,
  bubble: 1.6,
};

/** Even, sharp-edged fill: a jittered grid sized to the drawn area. */
function sample(
  px: Uint8ClampedArray,
  n: number,
  out: Float32Array,
  off: number,
  depth: number,
  r: () => number,
  stray: number,
) {
  let area = 0;
  for (let i = 0; i < CW * CH; i++) if (px[i * 4] > 128) area++;
  const want = Math.floor(n * (1 - stray));
  const pts: number[] = [];
  let step = Math.sqrt(area / want);
  for (let tries = 0; tries < 6; tries++) {
    pts.length = 0;
    let row = 0;
    for (let y = step / 2; y < CH; y += step, row++)
      for (let x = (row & 1 ? 0.75 : 0.25) * step; x < CW; x += step) {
        const jx = x + (r() - 0.5) * step * 0.6,
          jy = y + (r() - 0.5) * step * 0.6;
        const k = ((jy | 0) * CW + (jx | 0)) * 4;
        if (px[k] > 128) pts.push(jx, jy, px[k + 1] > 128 ? 1 : 0);
      }
    if (pts.length / 3 >= want) break;
    step *= 0.985;
  }
  const m = pts.length / 3,
    order = Array.from({ length: m }, (_, i) => i);
  for (let i = m - 1; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    const t = order[i];
    order[i] = order[j];
    order[j] = t;
  }
  for (let i = 0; i < n; i++) {
    const o = (off + i) * 4;
    if (r() < stray) {
      // a few birds always circle the shape
      const a = r() * 6.283,
        q = 1.02 + r() * 0.5;
      out[o] = Math.cos(a) * 26 * q;
      out[o + 1] = Math.sin(a) * 13 * q;
      out[o + 2] = (r() - 0.5) * 26;
      out[o + 3] = 0;
      continue;
    }
    const k = order[i % m] * 3;
    out[o] = (pts[k] - CW / 2) * U;
    out[o + 1] = (CH / 2 - pts[k + 1]) * U;
    out[o + 2] = (r() - 0.5) * 2 * depth;
    out[o + 3] = pts[k + 2];
  }
}

function queueSlot(s: number): [number, number, number] {
  // fifty sessions, five switchback rows of ten; the last row ends at the gate
  const row = Math.floor(s / 10),
    f = s - row * 10,
    x = -21.6 + f * 4.1;
  return [row % 2 ? -21.6 + 9 * 4.1 - (x + 21.6) : x, -13 + row * 5.05, (2 - row) * 1.6];
}

export function buildForms(
  n: number,
  width: number,
  font: string,
): { data: Float32Array<ArrayBuffer>; rows: number } {
  const rows = Math.ceil(n / width),
    per = rows * width;
  const data = new Float32Array(per * FORMS.length * 4);
  const cv = document.createElement("canvas");
  cv.width = CW;
  cv.height = CH;
  const c = cv.getContext("2d", { willReadFrequently: true })!;
  FORMS.forEach((f, fi) => {
    const off = fi * per,
      r = rng(f === "queue2" ? 77 + (fi - 1) * 13 : 77 + fi * 13);
    const draw = DRAW[f];
    if (draw) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = OFF;
      c.fillRect(0, 0, CW, CH);
      draw(c, font);
      sample(
        c.getImageData(0, 0, CW, CH).data,
        per,
        data,
        off,
        DEPTH[f] ?? 1,
        r,
        f === "cart" ? 0.015 : 0.03,
      );
      return;
    }
    for (let i = 0; i < per; i++) {
      const o = (off + i) * 4;
      if (f === "murmur" || f === "roost") {
        // a folded ribbon with one dense belly and thin torn ends
        const u = (r() + r() + r()) / 1.5 - 1,
          v = r() + r() - 1,
          w = r() - 0.5;
        const wide = 9 * (1 - u * u * 0.75);
        const x = u * 33 + v * 4,
          tw = u * 2.6 + 0.5;
        data[o] = x;
        data[o + 1] = Math.sin(u * 3.1) * 7 + Math.cos(tw) * v * wide + w * 1.6;
        data[o + 2] = Math.sin(tw) * v * wide * 1.5 + Math.cos(u * 4) * 5 + w * 3;
        data[o + 3] = 0;
        if (f === "roost") {
          data[o] *= 1.5;
          data[o + 1] *= 0.62;
        }
      } else if (f === "queue" || f === "queue2") {
        const gate = r() < 0.16;
        if (gate) {
          const a = r();
          const leg = r();
          const gx = 21.6,
            gy = 8.4;
          if (leg < 0.5) {
            data[o] = gx + (r() < 0.5 ? -3 : 3) + (r() - 0.5) * 0.9;
            data[o + 1] = gy - 3 + a * 6.2;
          } else {
            const an = a * Math.PI,
              rad = 3 + (r() - 0.5) * 0.9;
            data[o] = gx + Math.cos(an) * rad;
            data[o + 1] = gy + 3.2 + Math.sin(an) * rad;
          }
          data[o + 2] = -5 + (r() - 0.5) * 1.6;
          data[o + 3] = 1;
        } else {
          const who = (r() * 50) | 0,
            s = who + (f === "queue2" ? 1 : 0);
          const [x, y, z] = s >= 50 ? [21.6, 7.2, -5] : queueSlot(s);
          let px: number, py: number;
          if (r() < 0.26) {
            const a = r() * 6.283,
              q = Math.sqrt(r()) * 0.62;
            px = Math.cos(a) * q;
            py = 1.75 + Math.sin(a) * q;
          } else {
            py = (r() - 0.5) * 2.6 - 0.55;
            const wd = 0.8 * Math.sqrt(Math.max(0.1, 1 - Math.pow(Math.max(0, py - 0.1) / 1.1, 2)));
            px = (r() - 0.5) * 2 * wd;
          }
          data[o] = x + px * 0.8;
          data[o + 1] = y + py * 0.76;
          data[o + 2] = z + (r() - 0.5) * 0.8;
          data[o + 3] = 0;
        }
      }
    }
  });
  return { data, rows };
}
