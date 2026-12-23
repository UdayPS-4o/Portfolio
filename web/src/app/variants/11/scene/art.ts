/* Everything printed or cut from card: drawn on canvases, 100 units = 1 world unit, origin at the bottom centre. */
import * as THREE from "three";
import { rng } from "../../_shared/kit";

export const C = {
  sea: "#8fc6c2",
  deep: "#3f8587",
  coral: "#ef6f5e",
  must: "#e9b44c",
  ink: "#27345c",
  cream: "#fff6e3",
  blush: "#f6b59f",
  sky: "#d3e8e0",
  leaf: "#6aa87c",
  brick: "#c94f45",
  white: "#fffdf6",
};
export type G = CanvasRenderingContext2D;
let fibre: HTMLCanvasElement | null = null;
function fibres() {
  if (fibre) return fibre;
  const c = document.createElement("canvas"),
    g = c.getContext("2d")!,
    r = rng(7);
  c.width = c.height = 512;
  for (let i = 0; i < 2600; i++) {
    const x = r() * 512,
      y = r() * 512,
      a = r() * 6.3,
      l = 3 + r() * 13;
    g.strokeStyle =
      r() > 0.5 ? `rgba(255,255,255,${0.05 + r() * 0.16})` : `rgba(50,35,20,${0.03 + r() * 0.09})`;
    g.lineWidth = 0.5 + r();
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(
      x + Math.cos(a) * l * 0.6 + 2,
      y + Math.sin(a) * l * 0.6,
      x + Math.cos(a) * l,
      y + Math.sin(a) * l,
    );
    g.stroke();
  }
  return (fibre = c);
}
export function sheet(w: number, h: number, px: number, draw: (g: G) => void) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * 100 * px);
  c.height = Math.round(h * 100 * px);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const paint = (d: (g: G) => void) => {
    const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.setTransform(px, 0, 0, px, c.width / 2, c.height);
    g.lineJoin = g.lineCap = "round";
    d(g);
    g.setTransform(px * 0.7, 0, 0, px * 0.7, 0, 0);
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = g.createPattern(fibres(), "repeat")!;
    g.fillRect(0, 0, c.width * 3, c.height * 3);
    g.globalCompositeOperation = "source-over";
    t.needsUpdate = true;
  };
  paint(draw);
  return Object.assign(t, { paint });
}
/** A cut piece of card: white core around the edge, soft shadow on what lies beneath. */
export function cut(g: G, fill: string, path: () => void, edge = 5) {
  g.save();
  g.beginPath();
  path();
  g.shadowColor = "rgba(30,34,60,.42)";
  g.shadowBlur = 14;
  g.shadowOffsetY = 6;
  g.strokeStyle = C.white;
  g.fillStyle = C.white;
  g.lineWidth = edge;
  g.stroke();
  g.fill();
  g.shadowColor = "transparent";
  g.fillStyle = fill;
  g.fill();
  g.restore();
}
export const poly = (g: G, ...p: number[]) => {
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
};
export const circ = (g: G, x: number, y: number, r: number) => {
  g.moveTo(x + r, y);
  g.arc(x, y, r, 0, 7);
};
export const box = (g: G, x: number, y: number, w: number, h: number, r = 3) => g.roundRect(x, y, w, h, r);
export const arch = (g: G, x: number, y: number, w: number, h: number) => {
  g.moveTo(x - w / 2, y);
  g.lineTo(x - w / 2, y - h + w * 0.4);
  g.quadraticCurveTo(x - w * 0.4, y - h + w * 0.12, x, y - h);
  g.quadraticCurveTo(x + w * 0.4, y - h + w * 0.12, x + w / 2, y - h + w * 0.4);
  g.lineTo(x + w / 2, y);
  g.closePath();
};
export const text = (
  g: G,
  f: string,
  s: string,
  x: number,
  y: number,
  size: number,
  col: string,
  max = 999,
  w = 900,
) => {
  g.font = `${w} ${size}px ${f}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(s, x, y, max);
};
export const waves = (g: G, col: string, w: number, h: number, n: number, off = 0) =>
  cut(g, col, () => {
    g.moveTo(-w, 0);
    g.lineTo(-w, -h);
    const s = (w * 2) / n;
    for (let i = 0; i < n; i++) {
      const x = -w + i * s;
      g.bezierCurveTo(x + s * 0.35, -h - 34 - off, x + s * 0.62, -h - 26, x + s * 0.55, -h - 6);
      g.quadraticCurveTo(x + s * 0.75, -h + 10, x + s, -h);
    }
    g.lineTo(w, 0);
    g.closePath();
  });
export const bushes = (g: G, w: number, h: number, seed: number, cols: string[], gap = 0) => {
  const r = rng(seed);
  for (let k = 0; k < cols.length; k++)
    cut(
      g,
      cols[k],
      () => {
        g.moveTo(-w, 0);
        let x = -w;
        const base = h * (1 - k * 0.3);
        while (x < w - 1) {
          const s = Math.min(26 + r() * 34, w - x),
            m = Math.abs(x + s / 2) < gap ? 0.35 : 1,
            y = -base * (0.55 + r() * 0.4) * m;
          g.lineTo(x, y);
          g.bezierCurveTo(x, y - s * 0.75, x + s, y - s * 0.75, x + s, y);
          x += s;
        }
        g.lineTo(w, 0);
        g.closePath();
      },
      4,
    );
};

export const palace = (g: G) => {
  cut(g, C.blush, () => {
    g.moveTo(-292, 0);
    g.lineTo(-292, -120);
    g.quadraticCurveTo(-180, -190, 0, -165);
    g.quadraticCurveTo(180, -190, 292, -120);
    g.lineTo(292, 0);
    g.closePath();
  });
  const tier = (y: number, w: number, h: number, col: string, n: number) => {
    cut(g, col, () => box(g, -w, y - h, w * 2, h, 2));
    cut(g, C.cream, () => box(g, -w - 9, y - h - 10, w * 2 + 18, 14, 4), 3);
    const s = (w * 2 - 14) / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = C.ink;
      g.beginPath();
      arch(g, -w + 7 + s * (i + 0.5), y - 6, s * 0.56, h * 0.74);
      g.fill();
      g.fillStyle = "rgba(233,180,76,.8)";
      g.beginPath();
      arch(g, -w + 7 + s * (i + 0.5), y - 6, s * 0.3, h * 0.45);
      g.fill();
    }
  };
  tier(0, 205, 62, C.must, 9);
  tier(-68, 160, 52, C.coral, 7);
  tier(-126, 118, 46, C.must, 5);
  tier(-178, 74, 40, C.coral, 3);
  for (const x of [-185, 185, -140, 140]) {
    const y = Math.abs(x) > 150 ? -72 : -130;
    cut(g, C.cream, () => box(g, x - 13, y - 34, 26, 36, 2), 3);
    cut(
      g,
      C.deep,
      () => {
        g.moveTo(x - 18, y - 33);
        g.bezierCurveTo(x - 22, y - 62, x - 4, y - 62, x, y - 76);
        g.bezierCurveTo(x + 4, y - 62, x + 22, y - 62, x + 18, y - 33);
        g.closePath();
      },
      3,
    );
  }
  cut(g, C.deep, () => {
    g.moveTo(-50, -226);
    g.bezierCurveTo(-62, -268, -12, -272, 0, -294);
    g.bezierCurveTo(12, -272, 62, -268, 50, -226);
    g.closePath();
  });
};
export const houses = (g: G) => {
  const r = rng(11),
    cols = [C.coral, C.cream, C.sea, C.must, C.blush, C.deep];
  for (const s of [-1, 1])
    for (let i = 4; i >= 0; i--) {
      const x = s * (92 + i * 40),
        h = 62 + r() * 62,
        w = 48,
        col = cols[(i + (s > 0 ? 2 : 0)) % 6];
      cut(g, col, () => box(g, x - w / 2, -h, w, h, 2));
      const roof = [C.brick, C.ink, C.must][Math.floor(r() * 3)];
      if (r() > 0.4)
        cut(g, roof, () => poly(g, x - w / 2 - 7, -h, x, -h - 26 - r() * 12, x + w / 2 + 7, -h), 4);
      else cut(g, C.cream, () => box(g, x - w / 2 - 5, -h - 9, w + 10, 12, 2), 3);
      for (let a = 0; a < 2; a++)
        for (let b = 0; b < Math.floor(h / 32); b++) {
          g.fillStyle = r() > 0.4 ? "#ffd987" : C.ink;
          g.beginPath();
          arch(g, x - 11 + a * 22, -h + 30 + b * 28, 11, 18);
          g.fill();
        }
    }
};
export const auto = (g: G) => {
  cut(g, C.must, () => {
    g.moveTo(-52, -16);
    g.lineTo(-52, -76);
    g.quadraticCurveTo(-50, -92, -34, -92);
    g.lineTo(24, -92);
    g.quadraticCurveTo(40, -80, 44, -52);
    g.lineTo(56, -44);
    g.lineTo(56, -16);
    g.closePath();
  });
  cut(g, C.leaf, () => box(g, -52, -44, 108, 28, 6), 3);
  g.fillStyle = C.sky;
  g.fillRect(-40, -80, 32, 28);
  g.fillRect(2, -80, 26, 28);
  for (const x of [-30, 36]) {
    cut(g, C.ink, () => circ(g, x, -14, 13), 3);
    g.fillStyle = C.cream;
    g.beginPath();
    circ(g, x, -14, 5);
    g.fill();
  }
};
export const sun = (g: G) => {
  cut(g, C.must, () => {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * 6.283,
        r = i % 2 ? 92 : 68;
      g.lineTo(Math.cos(a) * r, -95 + Math.sin(a) * r);
    }
    g.closePath();
  });
  cut(g, C.coral, () => circ(g, 0, -95, 52));
};
export const ship = (g: G) => {
  const cc = [C.must, C.sea, C.coral, C.cream, C.blush, C.deep];
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 6 - row; i++) {
      const x = -150 + i * 46 + row * 10,
        y = -92 - row * 32;
      cut(g, cc[(i * 2 + row * 3) % 6], () => box(g, x, y - 30, 43, 30, 1), 3);
      g.strokeStyle = "rgba(39,52,92,.28)";
      g.lineWidth = 1.5;
      for (let k = 1; k < 6; k++) {
        g.beginPath();
        g.moveTo(x + k * 7.2, y - 26);
        g.lineTo(x + k * 7.2, y - 4);
        g.stroke();
      }
    }
  cut(g, C.cream, () => poly(g, 118, -90, 118, -196, 176, -196, 190, -90));
  g.fillStyle = C.ink;
  for (let i = 0; i < 3; i++) {
    g.fillRect(126 + i * 17, -184, 12, 14);
    g.fillRect(126 + i * 17, -154, 12, 10);
  }
  cut(g, C.coral, () => box(g, 132, -240, 28, 46, 2));
  g.fillStyle = C.ink;
  g.fillRect(132, -230, 28, 9);
  cut(g, C.ink, () => {
    g.moveTo(-216, -98);
    g.lineTo(222, -98);
    g.quadraticCurveTo(210, -30, 176, 0);
    g.lineTo(-170, 0);
    g.quadraticCurveTo(-200, -40, -216, -98);
    g.closePath();
  });
  g.fillStyle = C.coral;
  g.beginPath();
  g.moveTo(-196, -32);
  g.lineTo(200, -32);
  g.lineTo(176, -3);
  g.lineTo(-170, -3);
  g.fill();
};
export const crane = (g: G, s: number) => {
  cut(g, C.must, () => {
    poly(g, -16 * s, 0, -10 * s, -300, 10 * s, -300, 16 * s, 0);
  });
  g.strokeStyle = C.brick;
  g.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    g.beginPath();
    g.moveTo(-11, -12 - i * 34);
    g.lineTo(11, -46 - i * 34);
    g.stroke();
  }
  cut(g, C.must, () => poly(g, -58 * s, -262, -58 * s, -240, 110 * s, -262, 110 * s, -274));
  cut(g, C.ink, () => box(g, s > 0 ? -66 : 36, -264, 30, 34, 2));
  cut(g, C.coral, () => box(g, -20, -250, 40, 36, 3));
  g.fillStyle = C.sky;
  g.fillRect(-12, -243, 24, 15);
};
export const crate = (g: G, col = C.coral) => {
  g.strokeStyle = C.ink;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, -170);
  g.lineTo(0, -62);
  g.moveTo(-24, -44);
  g.lineTo(0, -64);
  g.lineTo(24, -44);
  g.stroke();
  cut(g, col, () => box(g, -32, -46, 64, 42, 2));
  g.strokeStyle = "rgba(39,52,92,.35)";
  g.lineWidth = 2;
  for (let i = -2; i < 3; i++) {
    g.beginPath();
    g.moveTo(i * 11, -40);
    g.lineTo(i * 11, -10);
    g.stroke();
  }
};
export const bubble = (g: G) => {
  cut(g, C.cream, () => {
    box(g, -210, -285, 420, 210, 34);
  });
  cut(g, C.cream, () => poly(g, -46, -82, 30, 0, 52, -82));
  g.fillStyle = C.cream;
  g.fillRect(-44, -96, 94, 22);
  g.strokeStyle = "rgba(39,52,92,.18)";
  g.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.moveTo(-175, -115 - i * 42);
    g.lineTo(175, -115 - i * 42);
    g.stroke();
  }
  const p = [-172, -125, -110, -170, -50, -150, 10, -205, 75, -190, 168, -252];
  cut(g, C.sea, () => {
    g.moveTo(-172, -108);
    for (let i = 0; i < 12; i += 2) g.lineTo(p[i], p[i + 1]);
    g.lineTo(168, -108);
    g.closePath();
  });
  g.strokeStyle = C.coral;
  g.lineWidth = 9;
  g.beginPath();
  for (let i = 0; i < 12; i += 2) g.lineTo(p[i], p[i + 1]);
  g.stroke();
  for (let i = 0; i < 12; i += 2) cut(g, C.must, () => circ(g, p[i], p[i + 1], 9), 4);
};
export const tent = (g: G) => {
  const n = 12,
    W = 215;
  for (let i = 0; i < n; i++) {
    const a = -W + (i * W * 2) / n,
      b = a + (W * 2) / n;
    g.fillStyle = i % 2 ? C.cream : C.brick;
    g.fillRect(a, -120, b - a + 0.5, 120);
  }
  cut(g, C.ink, () => {
    g.moveTo(-54, 0);
    g.quadraticCurveTo(-34, -60, 0, -118);
    g.quadraticCurveTo(34, -60, 54, 0);
    g.closePath();
  });
  g.fillStyle = "#ffd987";
  for (let i = 0; i < 7; i++) {
    g.beginPath();
    circ(g, -24 + i * 8, -14 - ((i * 13) % 30), 3);
    g.fill();
  }
  cut(g, C.coral, () => {
    g.moveTo(-W - 22, -112);
    g.quadraticCurveTo(-60, -170, 0, -262);
    g.quadraticCurveTo(60, -170, W + 22, -112);
    g.closePath();
  });
  g.save();
  g.beginPath();
  g.moveTo(-W - 20, -113);
  g.quadraticCurveTo(-60, -170, 0, -260);
  g.quadraticCurveTo(60, -170, W + 20, -113);
  g.clip();
  g.fillStyle = C.cream;
  for (let i = 0; i < 6; i++) {
    const a = -W - 22 + i * 80;
    g.beginPath();
    g.moveTo(0, -262);
    g.lineTo(a, -108);
    g.lineTo(a + 40, -108);
    g.fill();
  }
  g.restore();
  for (let i = 0; i < 12; i++)
    cut(
      g,
      i % 2 ? C.must : C.cream,
      () => {
        const x = -W - 22 + (i * (W * 2 + 44)) / 12;
        g.moveTo(x, -116);
        g.lineTo(x + 39, -116);
        g.lineTo(x + 39, -100);
        g.arc(x + 19.5, -100, 19.5, 0, Math.PI);
        g.closePath();
      },
      3,
    );
  g.strokeStyle = C.ink;
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(0, -256);
  g.lineTo(0, -292);
  g.stroke();
  cut(g, C.must, () => poly(g, 0, -294, 38, -283, 0, -270), 3);
};
export const flag = (g: G, f: string, name: string, col: string) => {
  cut(g, C.ink, () => box(g, -72, -215, 9, 215, 3), 3);
  cut(g, C.must, () => circ(g, -67, -218, 8), 3);
  cut(g, col, () => {
    g.moveTo(-64, -208);
    g.quadraticCurveTo(-20, -222, 10, -206);
    g.quadraticCurveTo(46, -192, 76, -206);
    g.lineTo(60, -176);
    g.lineTo(76, -142);
    g.quadraticCurveTo(46, -130, 10, -144);
    g.quadraticCurveTo(-20, -158, -64, -146);
    g.closePath();
  });
  text(g, f, name, 0, -174, 33, col === C.ink || col === C.deep ? C.cream : C.ink, 108);
};
export const crowd = (g: G) => {
  const r = rng(4),
    cc = [C.ink, C.coral, C.must, C.deep, C.cream, C.blush];
  for (let i = 0; i < 17; i++) {
    const x = -250 + i * 31,
      h = 40 + r() * 16;
    if (Math.abs(x) < 55) continue;
    const c = cc[i % 6];
    cut(
      g,
      c,
      () => {
        g.moveTo(x - 15, 0);
        g.lineTo(x - 13, -h + 10);
        g.quadraticCurveTo(x, -h - 6, x + 13, -h + 10);
        g.lineTo(x + 15, 0);
        g.closePath();
      },
      3,
    );
    cut(g, ["#8d5a3c", "#c98d63", "#6b4330"][i % 3], () => circ(g, x, -h - 10, 11), 3);
  }
  cut(g, C.leaf, () => box(g, -290, -10, 580, 12, 1), 3);
};
export const terminal = (g: G) => {
  cut(g, C.blush, () => poly(g, -110, 0, -92, -36, 92, -36, 110, 0));
  g.fillStyle = C.cream;
  for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) g.fillRect(-84 + i * 15.5, -29 + r * 12, 12, 8);
  cut(g, C.cream, () => box(g, -96, -206, 192, 160, 14));
  cut(g, C.must, () => box(g, -30, -50, 60, 16, 2), 3);
  cut(g, C.ink, () => box(g, -78, -190, 156, 116, 10), 4);
  const cc = [C.sea, C.must, C.coral];
  for (let i = 0; i < 6; i++) {
    g.fillStyle = cc[i % 3];
    g.fillRect(-66, -178 + i * 16, 22, 7);
    g.fillStyle = C.sea;
    g.fillRect(-38, -178 + i * 16, 40 + ((i * 37) % 60), 7);
  }
  cut(g, C.coral, () => circ(g, 74, -60, 6), 2);
};
export const phone = (g: G) => {
  cut(g, C.ink, () => box(g, -62, -234, 124, 234, 18));
  g.fillStyle = C.sky;
  g.beginPath();
  box(g, -52, -220, 104, 206, 10);
  g.fill();
  const b = (y: number, side: number, w: number, c: string) =>
    cut(g, c, () => box(g, side < 0 ? -44 : 44 - w, y, w, 30, 9), 3);
  b(-206, -1, 66, C.cream);
  b(-166, 1, 72, C.leaf);
  b(-126, -1, 54, C.cream);
  b(-86, 1, 80, C.leaf);
  g.fillStyle = C.ink;
  g.fillRect(-36, -194, 44, 5);
  g.fillRect(-20, -154, 50, 5);
  g.fillRect(-36, -114, 32, 5);
  g.fillStyle = C.cream;
  g.fillRect(-28, -76, 58, 5);
  g.fillRect(-28, -66, 38, 5);
  cut(g, C.coral, () => circ(g, 0, -34, 13), 3);
};
/** Warehouse racking: neat shelves of taped parcels under a pitched roof. */
export const parcels = (g: G) => {
  const r = rng(8),
    cc = [C.must, "#d49a55", C.blush, C.coral, C.cream];
  cut(g, C.deep, () => poly(g, -262, 0, -262, -196, 0, -262, 262, -196, 262, 0));
  g.fillStyle = "rgba(39,52,92,.28)";
  g.fillRect(-244, -186, 488, 186);
  for (let row = 0; row < 3; row++) {
    const y = -12 - row * 60;
    for (let i = 0; i < 8; i++) {
      const x = -236 + i * 60,
        h = 34 + Math.floor(r() * 3) * 6;
      if ((i * 5 + row * 3) % 7 === 0) continue;
      cut(g, cc[Math.floor(r() * 5)], () => box(g, x, y - h, 48, h, 2), 3);
      g.fillStyle = "rgba(255,246,227,.8)";
      g.fillRect(x + 20, y - h, 9, h);
      g.fillStyle = "rgba(39,52,92,.5)";
      g.fillRect(x + 5, y - 11, 11, 5);
    }
    cut(g, C.cream, () => box(g, -246, y, 492, 8, 2), 3);
  }
  for (const x of [-246, -84, 78, 238]) cut(g, C.ink, () => box(g, x, -190, 8, 190, 1), 3);
  cut(g, C.coral, () => poly(g, -276, -192, 0, -264, 276, -192, 276, -210, 0, -284, -276, -210), 4);
};
export const clinic = (g: G) => {
  cut(g, C.sky, () => box(g, -235, -170, 470, 170, 4));
  cut(g, C.cream, () => box(g, -130, -238, 260, 238, 4));
  cut(g, C.coral, () => box(g, -144, -250, 288, 22, 4));
  for (const x of [-196, -160, 160, 196])
    for (const y of [-140, -80]) {
      cut(g, C.must, () => box(g, x - 14, y, 28, 40, 2), 4);
      g.strokeStyle = C.white;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y + 40);
      g.moveTo(x - 14, y + 20);
      g.lineTo(x + 14, y + 20);
      g.stroke();
    }
  cut(g, C.coral, () => circ(g, -58, -178, 34));
  g.fillStyle = C.white;
  g.fillRect(-66, -200, 16, 44);
  g.fillRect(-80, -186, 44, 16);
  cut(g, C.must, () => box(g, -100, -120, 78, 60, 3));
  g.fillStyle = C.ink;
  g.fillRect(-92, -112, 62, 44);
  cut(g, C.ink, () => box(g, 16, -140, 92, 140, 3));
  g.fillStyle = "#ffd987";
  g.beginPath();
  poly(g, 24, 0, 40, -132, 84, -132, 100, 0);
  g.fill();
  cut(g, C.deep, () => {
    g.moveTo(4, -146);
    g.lineTo(120, -146);
    g.lineTo(134, -122);
    g.lineTo(-10, -122);
    g.closePath();
  });
};
export const door = (g: G) => {
  cut(g, C.deep, () => box(g, -42, -134, 84, 134, 3), 4);
  for (const y of [-124, -62]) {
    g.fillStyle = C.sea;
    g.fillRect(-30, y, 60, 50);
  }
  cut(g, C.must, () => circ(g, 28, -66, 8), 3);
};
export const key = (g: G) => {
  cut(
    g,
    C.must,
    () => {
      box(g, -10, -124, 20, 122, 3);
      box(g, 8, -30, 32, 14, 2);
      box(g, 8, -56, 24, 14, 2);
      circ(g, 0, -158, 44);
    },
    8,
  );
  cut(g, C.cream, () => circ(g, 0, -162, 19), 5);
};
export const cart = (g: G) => {
  const cc = [C.coral, C.sea, C.must, C.blush];
  for (let i = 0; i < 4; i++) cut(g, cc[i], () => box(g, -66 + i * 38, -188 - (i % 2) * 26, 44, 80, 3));
  cut(g, C.ink, () => {
    poly(g, -96, -152, 118, -152, 92, -66, -74, -66);
  });
  g.fillStyle = C.cream;
  for (let i = 0; i < 6; i++) g.fillRect(-72 + i * 28, -142, 17, 28);
  for (let i = 0; i < 5; i++) g.fillRect(-62 + i * 28, -106, 17, 28);
  g.strokeStyle = C.white;
  g.lineWidth = 17;
  g.beginPath();
  g.moveTo(-134, -194);
  g.lineTo(-110, -190);
  g.lineTo(-74, -40);
  g.lineTo(92, -40);
  g.stroke();
  g.strokeStyle = C.coral;
  g.lineWidth = 11;
  g.stroke();
  for (const x of [-54, 74]) {
    cut(g, C.ink, () => circ(g, x, -20, 19), 4);
    cut(g, C.must, () => circ(g, x, -20, 7), 2);
  }
};
export const watch = (g: G, f: string) => {
  cut(g, C.must, () => box(g, -15, -236, 30, 30, 4));
  cut(g, C.coral, () => circ(g, 0, -108, 104));
  cut(g, C.cream, () => circ(g, 0, -108, 82));
  g.strokeStyle = C.ink;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    g.lineWidth = i % 3 ? 3 : 7;
    g.beginPath();
    g.moveTo(Math.sin(a) * 72, -108 - Math.cos(a) * 72);
    g.lineTo(Math.sin(a) * 60, -108 - Math.cos(a) * 60);
    g.stroke();
  }
  g.fillStyle = C.blush;
  g.beginPath();
  g.moveTo(0, -108);
  g.arc(0, -108, 54, -1.57, -0.2);
  g.fill();
  text(g, f, "<2s", 0, -72, 34, C.ink);
};
export const shop = (g: G) => {
  cut(g, C.blush, () => box(g, -240, -216, 480, 216, 4));
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 11; i++) {
      const cc = [C.deep, C.cream, C.coral, C.must];
      const h = 32 + ((i * 17 + r * 9) % 22);
      cut(g, cc[(i + r) % 4], () => box(g, -218 + i * 40, -92 - r * 72 + 64 - h, 30, h, i % 3 ? 3 : 12), 3);
    }
    cut(g, C.must, () => box(g, -230, -28 - r * 72, 460, 8, 1), 3);
  }
  for (let i = 0; i < 12; i++)
    cut(
      g,
      i % 2 ? C.cream : C.coral,
      () => {
        const x = -258 + i * 43;
        g.moveTo(x, -238);
        g.lineTo(x + 43, -238);
        g.lineTo(x + 43, -190);
        g.arc(x + 21.5, -190, 21.5, 0, Math.PI);
        g.closePath();
      },
      3,
    );
};
export const lamps = (g: G) => {
  cut(g, C.ink, () => poly(g, -8, 0, -5, -230, 5, -230, 8, 0));
  cut(g, C.cream, () => box(g, -44, -282, 88, 58, 4));
  for (let i = 0; i < 6; i++) {
    g.fillStyle = "#ffd05a";
    g.beginPath();
    circ(g, -27 + (i % 3) * 27, -266 + Math.floor(i / 3) * 27, 10);
    g.fill();
  }
};
export const ticket = (g: G, f: string) => {
  cut(g, C.coral, () => {
    box(g, -92, -118, 184, 100, 8);
  });
  g.strokeStyle = C.white;
  g.setLineDash([6, 7]);
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(44, -112);
  g.lineTo(44, -24);
  g.stroke();
  g.setLineDash([]);
  text(g, f, "50", -22, -66, 78, C.cream);
  g.save();
  g.translate(68, -68);
  g.rotate(-1.57);
  text(g, f, "SESSIONS", 0, 0, 20, C.ink);
  g.restore();
  cut(g, C.ink, () => box(g, -10, -20, 20, 20, 1), 3);
};
export const stand = (g: G) => {
  cut(g, C.ink, () => poly(g, -52, 0, -9, -128, 9, -128, 52, 0));
  cut(g, C.must, () => circ(g, 0, -122, 14), 4);
};
/** A dark board with the chain across it. The last block is still an outline: the next one. */
export const blocks = (g: G) => {
  const cc = [C.sea, C.must, C.blush, C.coral];
  cut(g, C.ink, () => {
    g.moveTo(-262, 0);
    g.lineTo(-262, -236);
    for (let i = 0; i < 8; i++) g.arc(-229.25 + i * 65.5, -236, 32.75, Math.PI, 0);
    g.lineTo(262, 0);
    g.closePath();
  });
  g.strokeStyle = "rgba(143,198,194,.2)";
  g.lineWidth = 2;
  for (let y = 20; y < 236; y += 36) {
    g.beginPath();
    g.moveTo(-252, -y);
    g.lineTo(252, -y);
    g.stroke();
  }
  g.strokeStyle = C.cream;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(-200, -212);
  g.lineTo(150, -212);
  g.stroke();
  for (let i = 0; i < 4; i++) {
    const x = -232 + i * 99;
    cut(g, cc[i], () => box(g, x, -242, 66, 60, 6));
    g.fillStyle = "rgba(39,52,92,.6)";
    for (let k = 0; k < 3; k++) g.fillRect(x + 11, -229 + k * 14, [44, 28, 36][(k + i) % 3], 6);
  }
  g.strokeStyle = C.cream;
  g.lineWidth = 5;
  g.setLineDash([9, 8]);
  g.beginPath();
  box(g, 166, -242, 66, 60, 6);
  g.stroke();
  g.setLineDash([]);
};
/** One face of a trading coin. */
export const coin = (g: G, col: string) => {
  g.fillStyle = col;
  g.fillRect(-60, -120, 120, 120);
  g.strokeStyle = C.white;
  g.lineWidth = 6;
  g.beginPath();
  g.arc(0, -60, 45, 0, 7);
  g.stroke();
  g.fillStyle = C.white;
  g.beginPath();
  poly(g, -25, -58, 0, -91, 25, -58, 9, -58, 9, -31, -9, -31, -9, -58);
  g.fill();
};
/** The curved stand behind the fifty: arches, rows of seats, a rail of bunting. */
export const stand50 = (g: G) => {
  cut(g, C.deep, () => {
    g.moveTo(-268, 0);
    g.lineTo(-268, -128);
    g.quadraticCurveTo(0, -196, 268, -128);
    g.lineTo(268, 0);
    g.closePath();
  });
  const top = (x: number) => -160 + (x / 268) ** 2 * 32;
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 34; i++) {
      const x = -254 + i * 15.4;
      g.fillStyle = [C.cream, C.must, C.blush, C.coral, C.sea][(i * 7 + row * 3) % 5];
      g.beginPath();
      circ(g, x, top(x) + 22 + row * 17, 4.6);
      g.fill();
    }
  for (let i = 0; i < 9; i++) cut(g, C.ink, () => arch(g, -232 + i * 58, 0, 34, 48), 3);
  for (let i = 0; i < 18; i++) {
    const x = -252 + i * 29.6;
    cut(
      g,
      i % 2 ? C.must : C.coral,
      () => poly(g, x - 11, top(x) - 4, x + 11, top(x) - 4, x, top(x) + 15),
      2,
    );
  }
};
/** One of the fifty strips: a little browser window. White, so that each copy can take its own colour. */
export const strip = (g: G) => {
  g.fillStyle = "#ffffff";
  g.fillRect(-20, -100, 40, 100);
  g.fillStyle = "rgba(39,52,92,.82)";
  g.fillRect(-20, -100, 40, 13);
  g.fillStyle = C.white;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.ellipse(-13 + i * 7, -93.5, 2.2, 2.2, 0, 0, 7);
    g.fill();
  }
  g.fillStyle = "rgba(39,52,92,.3)";
  for (let i = 0; i < 3; i++) g.fillRect(-13, -78 + i * 11, [26, 18, 22][i], 4);
};
/** What lies on the table around each spread. */
export const scrap = (g: G, i: number) => {
  if (i === 1) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283;
      cut(g, k % 2 ? C.must : "#f0a24a", () => circ(g, Math.cos(a) * 23, -45 + Math.sin(a) * 23, 15), 3);
    }
    cut(g, C.brick, () => circ(g, 0, -45, 13), 3);
  } else if (i === 2) {
    cut(g, C.cream, () => poly(g, 0, -82, 24, -36, -24, -36), 4);
    cut(g, C.white, () => poly(g, -44, -40, 44, -40, 28, -8, -28, -8), 4);
    cut(g, C.blush, () => poly(g, -44, -40, 0, -8, -28, -8), 2);
  } else if (i === 3) {
    cut(g, C.must, () => box(g, -42, -78, 84, 48, 12), 4);
    cut(g, C.must, () => poly(g, -20, -34, 4, -34, -16, -12), 2);
    for (let k = 0; k < 3; k++) cut(g, C.ink, () => circ(g, -20 + k * 20, -54, 6), 2);
  } else if (i === 4 || i === 8) {
    const c = i === 4 ? C.must : C.coral;
    cut(g, c, () => box(g, -44, -70, 88, 44, 6), 4);
    g.fillStyle = C.white;
    for (let k = 0; k < 5; k++) g.fillRect(20, -66 + k * 8, 3, 5);
    g.beginPath();
    poly(g, -14, -60, -7, -50, 4, -48, -5, -41, -3, -31, -14, -37, -25, -31, -23, -41, -32, -48, -21, -50);
    g.fill();
  } else if (i === 5) {
    cut(g, C.must, () => box(g, -36, -80, 72, 66, 3), 4);
    g.fillStyle = C.cream;
    g.fillRect(-7, -80, 14, 66);
    g.fillStyle = C.ink;
    g.fillRect(12, -30, 17, 9);
  } else if (i === 6) {
    cut(g, C.blush, () => box(g, -46, -62, 92, 32, 16), 4);
    cut(g, C.cream, () => box(g, -16, -60, 32, 28, 3), 2);
    g.fillStyle = C.coral;
    g.fillRect(-3, -55, 6, 18);
    g.fillRect(-9, -49, 18, 6);
  } else if (i === 7) {
    cut(g, C.must, () => poly(g, -40, -46, -16, -70, 44, -70, 44, -22, -16, -22), 4);
    cut(g, C.ink, () => circ(g, -18, -46, 5), 3);
    g.fillStyle = C.ink;
    for (let k = 0; k < 8; k++) g.fillRect(-2 + k * 5, -60, k % 3 ? 2 : 3.5, 28);
  } else if (i === 9) {
    cut(g, C.must, () => circ(g, 0, -45, 36), 5);
    g.strokeStyle = C.cream;
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, -45, 26, 0, 7);
    g.stroke();
    cut(g, C.cream, () => poly(g, -11, -36, 0, -62, 11, -36), 2);
  } else if (i === 10) {
    cut(g, C.coral, () => poly(g, -40, -64, 22, -64, 44, -45, 22, -26, -40, -26), 4);
    cut(g, C.cream, () => circ(g, -22, -45, 6), 2);
  } else {
    cut(g, C.white, () => box(g, -36, -84, 72, 78, 2), 4);
    cut(g, C.sea, () => box(g, -27, -75, 54, 60, 1), 0.5);
    cut(g, C.coral, () => poly(g, -20, -40, 22, -62, 4, -24, -2, -36), 2);
  }
};
export const wheel = (g: G, f: string, names: string[]) => {
  const cc = [C.coral, C.must, C.sea, C.blush, C.deep];
  g.translate(0, -155);
  cut(g, C.cream, () => circ(g, 0, 0, 148));
  names.forEach((n, i) => {
    const a = (i / 5) * 6.283 - 1.5708;
    cut(
      g,
      cc[i],
      () => {
        g.moveTo(0, 0);
        g.arc(0, 0, 138, a - 0.615, a + 0.615);
        g.closePath();
      },
      4,
    );
    g.save();
    g.rotate(a + 1.5708);
    n.split(" & ").forEach((w, k, all) =>
      text(
        g,
        f,
        k ? "& " + w : w,
        0,
        -106 + k * 27 + (all.length > 1 ? -4 : 6),
        30,
        i === 4 ? C.cream : C.ink,
        k ? 88 : 112,
      ),
    );
    g.fillStyle = C.white;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      circ(g, -14 + k * 14, -50, 4);
      g.fill();
    }
    g.restore();
  });
  cut(g, C.ink, () => circ(g, 0, 0, 27));
  cut(g, C.must, () => circ(g, 0, 0, 11), 4);
};
export const envBack = (g: G) => {
  cut(g, C.brick, () => box(g, -140, -182, 280, 182, 4));
};
export const envFront = (g: G) => {
  cut(g, C.coral, () => poly(g, -140, 0, -140, -178, 0, -72, 140, -178, 140, 0));
  cut(g, C.blush, () => poly(g, -139, 0, 0, -104, 139, 0));
};
export const envFlap = (g: G) => {
  cut(g, C.coral, () => poly(g, -138, -4, 0, -112, 138, -4));
  cut(g, C.must, () => circ(g, 0, -88, 17), 4);
};
export const letter = (g: G, f: string) => {
  cut(g, C.cream, () => box(g, -122, -172, 244, 172, 3));
  text(g, f, "work@udayps.com", 0, -122, 35, C.ink, 220);
  g.strokeStyle = C.sea;
  g.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.moveTo(-96, -88 + i * 20);
    g.lineTo(96 - i * 30, -88 + i * 20);
    g.stroke();
  }
};
export const postbox = (g: G) => {
  cut(g, C.ink, () => box(g, -13, -92, 26, 92, 2));
  cut(g, C.coral, () => {
    g.moveTo(-68, -84);
    g.lineTo(-68, -152);
    g.arc(0, -152, 68, Math.PI, 0);
    g.lineTo(68, -84);
    g.closePath();
  });
  cut(g, C.ink, () => box(g, -42, -160, 84, 14, 5), 4);
  cut(
    g,
    C.must,
    () => {
      box(g, 66, -206, 9, 68, 2);
      box(g, 66, -210, 38, 24, 3);
    },
    4,
  );
  cut(g, C.cream, () => box(g, -30, -132, 60, 30, 3), 3);
};
export const clouds = (g: G) => {
  const cl = (x: number, y: number, s: number, c: string) =>
    cut(g, c, () => {
      g.moveTo(x - 70 * s, y);
      g.bezierCurveTo(x - 95 * s, y - 45 * s, x - 45 * s, y - 60 * s, x - 34 * s, y - 42 * s);
      g.bezierCurveTo(x - 20 * s, y - 92 * s, x + 32 * s, y - 80 * s, x + 32 * s, y - 42 * s);
      g.bezierCurveTo(x + 62 * s, y - 62 * s, x + 92 * s, y - 30 * s, x + 70 * s, y);
      g.closePath();
    });
  cut(g, C.deep, () => {
    g.moveTo(-292, 0);
    g.lineTo(-292, -150);
    g.quadraticCurveTo(-170, -240, -60, -150);
    g.quadraticCurveTo(60, -250, 180, -160);
    g.quadraticCurveTo(240, -140, 292, -190);
    g.lineTo(292, 0);
    g.closePath();
  });
  cl(-160, -176, 1, C.cream);
  cl(120, -200, 1.1, C.white);
  cut(g, C.leaf, () => {
    g.moveTo(-292, 0);
    g.lineTo(-292, -70);
    g.quadraticCurveTo(-120, -160, 40, -80);
    g.quadraticCurveTo(180, -140, 292, -80);
    g.lineTo(292, 0);
    g.closePath();
  });
};

const GROUND: [string, string][] = [
  [C.sky, C.leaf],
  [C.sky, C.deep],
  [C.cream, C.sea],
  ["#f9d9a8", C.coral],
  [C.cream, C.must],
  [C.sky, C.leaf],
  ["#f9d9c8", C.coral],
  [C.leaf, C.deep],
  [C.cream, C.blush],
  ["#dceae0", C.must],
  [C.sky, C.leaf],
];
/** The printed ground of spread i (1..11), both pages in one picture. */
export const ground = (g: G, i: number, W: number, D: number) => {
  const [a, b] = GROUND[i - 1],
    w = W * 100,
    d = D * 100,
    r = rng(i * 31);
  g.fillStyle = C.cream;
  g.fillRect(-w, -d, w * 2, d);
  g.fillStyle = a;
  g.fillRect(-w + 16, -d + 16, w * 2 - 32, d - 32);
  g.save();
  g.beginPath();
  g.rect(-w + 16, -d + 16, w * 2 - 32, d - 32);
  g.clip();
  g.globalAlpha = 0.55;
  g.fillStyle = b;
  if (i === 2 || i === 11) {
    g.lineWidth = 9;
    g.strokeStyle = b;
    for (let y = 0; y < 9; y++) {
      g.beginPath();
      for (let x = -w; x <= w; x += 12) g.lineTo(x, -d + 40 + y * 52 + Math.sin(x * 0.05 + y) * 9);
      g.stroke();
    }
  } else if (i === 8) {
    g.globalAlpha = 1;
    g.beginPath();
    g.ellipse(0, -d / 2 - 8, 178, 112, 0, 0, 7);
    g.fillStyle = C.white;
    g.fill();
    g.beginPath();
    g.ellipse(0, -d / 2 - 8, 170, 104, 0, 0, 7);
    g.fillStyle = "#83bd7c";
    g.fill();
    g.fillStyle = "#eacb93";
    g.fillRect(-16, -d / 2 - 44, 32, 72);
  } else if (i === 3 || i === 5 || i === 9) {
    g.strokeStyle = b;
    g.lineWidth = 3;
    for (let x = -w; x < w; x += 46) {
      g.beginPath();
      g.moveTo(x, -d);
      g.lineTo(x, 0);
      g.stroke();
    }
    for (let y = 0; y < d; y += 46) {
      g.beginPath();
      g.moveTo(-w, -y);
      g.lineTo(w, -y);
      g.stroke();
    }
  } else if (i === 4 || i === 7 || i === 10) {
    for (let k = 0; k < 24; k++) {
      const t = (k / 24) * 6.283;
      g.beginPath();
      g.moveTo(0, -d * 0.55);
      g.lineTo(Math.cos(t) * 700, -d * 0.55 + Math.sin(t) * 700);
      g.lineTo(Math.cos(t + 0.13) * 700, -d * 0.55 + Math.sin(t + 0.13) * 700);
      g.fill();
    }
  } else {
    g.fillRect(-w, -d * 0.62, w * 2, d);
    g.globalAlpha = 1;
    g.fillStyle = "#f3dcae";
    g.beginPath();
    g.moveTo(-46, -d * 0.5);
    g.lineTo(46, -d * 0.5);
    g.lineTo(130, 0);
    g.lineTo(-130, 0);
    g.fill();
    g.fillRect(-w, -112, w * 2, 58);
    g.fillStyle = C.white;
    for (let x = -w; x < w; x += 62) g.fillRect(x, -85, 32, 5);
    for (let k = 0; k < 40; k++) {
      g.fillStyle = [C.coral, C.must, C.white][k % 3];
      g.beginPath();
      circ(g, (r() - 0.5) * w * 2, -r() * 45, 4);
      g.fill();
    }
  }
  g.restore();
  const s = g.createLinearGradient(-46, 0, 46, 0);
  s.addColorStop(0, "rgba(50,35,40,0)");
  s.addColorStop(0.5, "rgba(50,35,40,.34)");
  s.addColorStop(1, "rgba(50,35,40,0)");
  g.fillStyle = s;
  g.fillRect(-46, -d, 92, d);
};
export const cover = (g: G, W: number, D: number, f: string, name: string, line: string) => {
  const w = W * 100,
    d = D * 100;
  g.translate(0, 0);
  g.fillStyle = C.ink;
  g.fillRect(-w / 2, -d, w, d);
  g.strokeStyle = C.must;
  g.lineWidth = 5;
  g.strokeRect(-w / 2 + 16, -d + 16, w - 32, d - 32);
  g.fillStyle = C.brick;
  g.fillRect(-w / 2, -d, 14, d);
  g.save();
  g.beginPath();
  g.rect(-w / 2 + 19, -d + 19, w - 38, d - 38);
  g.clip();
  cut(g, C.must, () => circ(g, 70, -d + 120, 62));
  bushes(g, w / 2, 96, 3, [C.deep, C.sea, C.coral]);
  g.restore();
  cut(g, C.cream, () => box(g, -128, -184, 256, 78, 4));
  text(g, f, name, 0, -156, 31, C.ink, 236);
  text(g, f, line, 0, -127, 17, C.brick, 236, 400);
};
