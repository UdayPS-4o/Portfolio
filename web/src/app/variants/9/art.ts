import { C, CX, H, P, Plate, W, circle, pts, rect, type Fonts } from "./engrave";
import type { ChapterId } from "./chapters";

const AREA = rect(52, 112, W - 104, 846);
const sky = (p: Plate, col: string, dense = 0.5, gap = 8) => {
  p.fill(AREA, col);
  p.cut(AREA, { gap, s: (_x, y) => dense * (1 - (y - 112) / 760) });
};
const ground = (p: Plate, y: number, col: string) => {
  const g = P(`M52 ${y} Q180 ${y - 26} 320 ${y - 4} T588 ${y - 12} V958 H52Z`);
  p.knock(g);
  p.tint(g, col, 0);
  p.cut(g, { gap: 9, wave: 5, a: 0.04, s: (x, Y) => 0.25 + ((Y - y) / 300) * 0.8 + Math.sin(x / 41) * 0.12 });
  p.line(g, 4);
};

function magician(p: Plate) {
  sky(p, C.sage, 0.42);
  p.glory(CX, 430, 150, 620, 120, AREA);
  p.rays(CX, 430, 196, 268, 32);
  p.ball(CX, 430, 196, C.ox, { gap: 6 });
  p.gold(circle(CX, 430, 184), 4);
  const hand = P(
    "M252 640 C246 590 214 560 206 508 C198 470 176 444 164 414 C156 392 182 378 198 400 C212 420 222 438 236 452 C232 400 222 340 220 296 C219 268 252 264 257 292 C262 330 266 366 272 398 C272 350 268 300 270 258 C271 228 307 228 308 258 C310 304 310 350 312 394 C318 350 322 306 328 270 C332 242 366 246 365 274 C362 320 354 368 350 408 C360 380 372 346 384 322 C395 300 424 312 418 338 C406 390 398 436 396 482 C394 552 384 590 386 640 Z",
  );
  p.knock(hand);
  p.tint(hand, "#e9c9a4", 2);
  p.cut(hand, { a: 0.5, gap: 6, box: [150, 230, 280, 420], s: (x, y) => (x - 330) / 110 + (y - 560) / 260 });
  p.line(hand, 5);
  p.line(
    P(
      "M232 470 C270 440 330 440 372 462 M226 498 C270 486 300 520 296 600 M250 540 C300 520 350 500 384 506 M222 318 q16 6 34 0 M272 286 q18 6 34 0 M328 300 q18 7 34 2 M378 352 q14 10 30 8 M226 358 q14 5 36 0 M272 336 q18 6 36 0 M322 346 q18 6 34 2",
    ),
    2.2,
  );
  const eye = P("M262 520 Q318 470 374 520 Q318 562 262 520Z");
  p.knock(eye);
  p.line(eye, 4);
  p.leaf(circle(318, 517, 21), 2.5);
  p.fill(circle(318, 517, 10));
  p.glory(318, 517, 22, 40, 40);
  const cuff = P("M226 632 Q318 604 412 632 L430 742 Q318 776 210 742Z");
  p.knock(cuff);
  p.tint(cuff, C.green, 0);
  p.cut(cuff, { a: 1.57, gap: 8, box: [200, 600, 240, 180], s: (x) => 0.25 + Math.abs(x - CX) / 130 });
  p.line(cuff, 5);
  p.leaf(P("M224 636 Q318 608 414 636 L416 656 Q318 630 221 656Z"));
  p.leaf(P("M213 718 Q318 748 427 718 L430 742 Q318 776 210 742Z"));
  p.leaf(
    P(
      "M320 182 C290 140 214 140 214 182 C214 224 290 224 320 182 C350 140 426 140 426 182 C426 224 350 224 320 182 M320 182 C346 208 404 208 404 182 C404 156 346 156 320 182 C294 208 236 208 236 182 C236 156 294 156 320 182Z",
    ),
    2,
  );
  const t = P("M52 812 H588 V958 H52Z");
  p.knock(t);
  p.tint(t, C.ochre, 0);
  p.cut(t, { gap: 8, wave: 4, s: (x, y) => 0.2 + (y - 812) / 190 + Math.sin(x / 23) * 0.12 });
  p.line(t, 5);
  p.gold(P("M52 826 H588"), 3);
  // cup, sword, wand, coin: product, automation, reverse engineering, agents
  const cup = P("M84 742 H158 Q158 806 126 812 V846 L148 866 H94 L116 846 V812 Q84 806 84 742Z");
  p.knock(cup);
  p.leaf(cup, 3);
  p.line(P("M90 760 H152"), 2);
  p.at(238, 850, 0.0, 1, () => {
    const b = P("M-9 -126 L0 -146 L9 -126 V20 H-9Z");
    p.knock(b);
    p.tint(b, C.bone, 0);
    p.line(b, 3);
    p.line(P("M0 -126 V16"), 1.5);
    p.leaf(P("M-36 18 H36 V30 H-36Z M-6 30 H6 V66 H-6Z"));
    p.leaf(circle(0, 74, 9));
  });
  p.at(404, 842, 0.16, 1, () => {
    const b = P("M-8 -110 H8 V72 H-8Z");
    p.knock(b);
    p.tint(b, C.ox, 0);
    p.line(b, 3);
    p.leaf(circle(0, -118, 13));
    p.star(0, -118, 26, 8, 0.4);
    p.leaf(P("M-8 58 H8 V72 H-8Z"));
  });
  p.ball(520, 822, 44, C.ochre);
  p.leaf(circle(520, 822, 44), 3);
  p.line(circle(520, 822, 35), 2.4);
  p.star(520, 822, 30, 5, 0.42, false);
  for (const [x, y, r] of [
    [104, 180, 15],
    [536, 180, 15],
    [96, 330, 10],
    [548, 336, 10],
    [112, 600, 12],
    [530, 612, 12],
  ])
    p.star(x, y, r);
}
function wheelAt(p: Plate, x: number, y: number, r: number, sp: number) {
  const o = circle(x, y, r);
  p.knock(o);
  p.tint(o, C.ochre, 0);
  p.line(o, 5);
  const i = circle(x, y, r * 0.8);
  p.knock(i);
  p.tint(i, C.sage, 0);
  p.cut(i, { a: 0.8, gap: 6, box: [x - r, y - r, 2 * r, 2 * r], s: () => 0.45 });
  p.line(i, 4);
  p.gold(circle(x, y, r * 0.9), r * 0.07);
  for (let k = 0; k < sp; k++)
    p.at(x, y, (k / sp) * Math.PI * 2, 1, () => {
      const s = pts([
        [-r * 0.045, 0],
        [-r * 0.08, -r * 0.42],
        [-r * 0.045, -r * 0.8],
        [r * 0.045, -r * 0.8],
        [r * 0.08, -r * 0.42],
        [r * 0.045, 0],
      ]);
      p.knock(s);
      p.leaf(s, 2);
    });
  p.ball(x, y, r * 0.2, C.ox);
  p.leaf(circle(x, y, r * 0.09));
}
function chariot(p: Plate) {
  sky(p, C.rose, 0.4);
  p.rays(CX, 210, 60, 150, 24);
  p.ball(CX, 210, 60, C.ochre);
  p.face(CX, 206, 0.68);
  p.cloud(140, 300, 0.75);
  p.cloud(500, 300, 0.75, -1);
  ground(p, 880, C.ochre);
  const back = P("M196 402 H444 V760 H196Z");
  p.knock(back);
  p.tint(back, C.green, 0);
  p.cut(back, { a: 1.57, gap: 9, s: (x) => 0.35 + Math.abs(x - CX) / 220 });
  p.line(back, 4);
  const box = (x: number, y: number, w: number, h: number) => {
    const b = rect(x, y, w, h);
    p.knock(b);
    p.tint(b, "#dcb883", 1);
    p.cut(b, { a: 0.4, gap: 7, box: [x, y, w, h], s: (X) => (X - x) / w - 0.2 });
    p.line(b, 4);
    const s = P(`M${x + w / 2 - 5} ${y} h10 v${h} h-10Z M${x} ${y + h / 2 - 5} h${w} v10 h${-w}Z`);
    p.leaf(s, 1.5);
  };
  box(226, 610, 104, 100);
  box(330, 580, 92, 130);
  box(262, 520, 88, 90);
  const can = P(
    "M172 392 Q320 276 468 392 L468 430 Q443 456 419 430 Q394 456 369 430 Q345 456 320 430 Q295 456 271 430 Q246 456 221 430 Q197 456 172 430Z",
  );
  p.knock(can);
  p.tint(can, C.ox, 0);
  p.cut(can, {
    a: 1.57,
    gap: 7,
    box: [170, 280, 300, 180],
    s: (x) => 0.15 + Math.abs(Math.sin((x - 172) / 15.7)) * 0.5,
  });
  p.line(can, 5);
  p.gold(P("M172 398 Q320 284 468 398"), 5);
  for (const x of [214, 267, 320, 373, 426]) p.star(x, 398 - (1 - ((x - CX) / 150) ** 2) * 34, 12, 5, 0.42);
  p.star(CX, 316, 24);
  p.mirror(() => {
    const q = P("M192 420 h14 v300 h-14Z");
    p.knock(q);
    p.leaf(q, 2.5);
  });
  const body = P("M150 700 H490 L462 828 Q320 868 178 828Z");
  p.knock(body);
  p.tint(body, C.ox, 0);
  p.cut(body, { gap: 7, s: (x, y) => 0.15 + (y - 690) / 220 + Math.abs(x - CX) / 500 });
  p.line(body, 5);
  p.gold(P("M160 718 H480 M186 818 Q320 854 454 818"), 5);
  p.mirror(() => {
    const w = P(
      "M306 762 C270 716 206 722 178 748 C214 744 226 752 232 762 C214 762 204 768 198 778 C222 774 240 780 250 790 C270 798 294 792 306 776Z",
    );
    p.knock(w);
    p.leaf(w, 2.2);
    p.line(P("M296 768 C264 746 226 742 196 748 M292 778 C262 768 236 764 214 770"), 1.6);
  });
  p.ball(CX, 770, 21, C.ochre);
  wheelAt(p, 138, 800, 92, 10);
  wheelAt(p, 502, 800, 92, 10);
  p.mirror(() => {
    // horse, chess-knight profile
    const h = P(
      "M196 958 C186 890 222 852 220 806 C196 822 172 850 146 842 C126 834 126 812 140 798 C160 774 172 744 196 720 C200 706 206 690 214 680 L222 706 C264 716 296 760 300 822 C304 872 296 920 302 958Z",
    );
    p.knock(h);
    p.tint(h, C.bone, 1);
    p.cut(h, { a: 0.9, gap: 6, box: [120, 670, 190, 290], s: (x, y) => (x - 226) / 90 + (y - 850) / 380 });
    p.line(h, 5);
    for (let i = 0; i < 7; i++)
      p.line(P(`M${226 + i * 10} ${708 + i * 15} q26 ${4 + i} 26 34 q-4 18 14 26`), 4.5);
    p.fill(circle(192, 756, 6.5));
    p.line(P("M178 744 q14 -10 26 2 M140 822 q10 4 16 -2 M150 836 q14 -8 20 -18"), 3);
    p.gold(P("M152 838 L212 730 M172 800 L252 846 Q290 860 320 838"), 5);
  });
}
function oracle(p: Plate) {
  sky(p, C.dusk, 0.75, 7);
  p.glory(CX, 250, 60, 420, 90, AREA, true);
  const veil = P("M170 300 H470 V880 H170Z");
  p.knock(veil);
  p.tint(veil, C.rose, 0);
  p.cut(veil, { a: 1.57, gap: 8, wave: 3, s: (x) => 0.3 + 0.35 * Math.sin((x - 170) / 12) });
  p.line(veil, 4);
  for (const [x, y] of [
    [222, 380],
    [320, 420],
    [418, 380],
    [222, 520],
    [418, 520],
  ]) {
    p.ball(x, y, 21, C.ox, { gap: 5 });
    p.star(x, y - 26, 11, 5, 0.4);
  }
  p.mirror(() => {
    const c = P("M84 280 H176 V884 H84Z");
    p.knock(c);
    p.tint(c, C.bone, 0);
    p.cut(c, { a: 1.57, gap: 9, s: (x) => 0.1 + (x - 90) / 95 });
    p.line(c, 5);
    const cap = P("M68 236 H192 L176 284 H84Z");
    p.knock(cap);
    p.leaf(cap, 4);
    const b = P("M70 868 H190 V912 H70Z");
    p.knock(b);
    p.leaf(b, 4);
    p.gold(P("M84 320 L176 380 M84 420 L176 480 M84 520 L176 580 M84 620 L176 680 M84 720 L176 780"), 6);
  });
  p.leaf(P("M320 142 A72 72 0 1 0 392 214 A56 56 0 1 1 320 142Z"), 3);
  p.star(352, 180, 26, 8);
  ground(p, 902, C.ochre);
  p.rays(CX, 640, 150, 212, 28);
  const b = circle(CX, 640, 152);
  p.knock(b);
  p.tint(b, C.sage, 0);
  p.cut(b, {
    a: 0.7,
    gap: 6,
    box: [168, 488, 304, 304],
    s: (x, y) => {
      const d = Math.hypot(x - CX, y - 640) / 152;
      return d * d * 0.75 - (CX - x) / 700 - (640 - y) / 700;
    },
  });
  // trade routes and a chart rising in the glass
  const g = P(
    "M168 640 H472 M320 488 V792 M320 488 C230 560 230 720 320 792 M320 488 C410 560 410 720 320 792 M190 568 Q320 606 450 568 M190 712 Q320 674 450 712",
  );
  p.line(g, 2);
  [
    [236, 60],
    [272, 96],
    [308, 78],
    [344, 134],
    [380, 164],
  ].forEach(([x, h]) => {
    const r = rect(x - 6, 724 - h, 26, h);
    p.knock(r);
    p.leaf(r, 3);
  });
  p.line(b, 6);
  p.line(P("M206 590 Q232 528 288 512"), 7, C.bone);
  const st = P("M222 786 Q320 826 418 786 L440 842 H200Z");
  p.knock(st);
  p.tint(st, C.ox, 0);
  p.cut(st, { gap: 7, s: (x) => 0.2 + Math.abs(x - CX) / 170 });
  p.line(st, 5);
  p.gold(P("M218 800 Q320 838 422 800"), 5);
  p.leaf(P("M180 842 H460 V866 H180Z"), 3);
}
function lovers(p: Plate) {
  sky(p, "#dcae84", 0.32);
  p.glory(CX, 300, 100, 760, 150, AREA);
  p.rays(CX, 300, 96, 210, 32);
  p.ball(CX, 300, 98, C.ochre, { gap: 7 });
  p.gold(circle(CX, 300, 88), 4);
  p.face(CX, 294, 1.12);
  p.cloud(118, 190, 0.7);
  p.cloud(524, 190, 0.7, -1);
  const one = (col: string, rose: string) => {
    const f = P(
      "M52 958 V640 C64 548 128 486 196 494 C232 498 250 524 252 560 C252 576 262 590 274 608 C280 618 270 624 262 626 C266 636 266 642 260 646 C266 652 264 660 257 664 C258 684 248 694 226 692 C212 692 206 700 208 720 C216 754 268 770 288 818 C300 852 300 910 300 958Z",
    );
    p.knock(f);
    p.tint(f, col, 0);
    p.cut(f, {
      a: 0.55,
      gap: 7,
      box: [40, 480, 280, 480],
      s: (x, y) => 0.95 - (x - 60) / 230 + (y - 760) / 500,
    });
    p.line(f, 5);
    const h = P(
      "M52 610 C60 520 130 462 206 482 C236 490 252 510 250 528 C216 520 190 540 190 580 C190 610 168 620 168 652 C168 700 130 720 52 716Z",
    );
    p.knock(h);
    p.tint(h, rose, 0);
    p.cut(h, {
      a: -0.7,
      gap: 7,
      wave: 7,
      box: [40, 460, 230, 270],
      s: (x, y) => 0.4 + Math.sin((x + y) / 21) * 0.3,
    });
    p.line(h, 5);
    p.line(
      P(
        "M228 562 Q240 554 252 560 M230 576 Q238 568 248 574 Q240 582 230 576 M246 646 L260 646 M232 640 Q246 636 258 640",
      ),
      3.4,
    );
    p.fill(circle(241, 574, 3.6));
    p.leaf(circle(182, 640, 10), 2.5);
    p.leaf(circle(182, 664, 7), 2);
    p.gold(P("M206 722 C188 790 240 800 288 820 M150 958 C150 880 200 836 298 868"), 5);
  };
  one(C.bone, C.ox);
  for (const x of [p.c, p.g]) {
    x.save();
    x.translate(W, 0);
    x.scale(-1, 1);
  }
  one("#d9a27c", C.green);
  p.c.restore();
  p.g.restore();
  // one pin where they meet
  const pin = P("M320 860 C296 800 262 776 262 736 A58 58 0 1 1 378 736 C378 776 344 800 320 860Z");
  p.glory(CX, 736, 60, 128, 60);
  p.knock(pin);
  p.tint(pin, C.ox, 0);
  p.cut(pin, { a: 0.6, gap: 6, box: [260, 670, 120, 190], s: (x) => (x - 290) / 90 });
  p.line(pin, 5);
  p.leaf(P("M320 762 C284 736 294 706 320 722 C346 706 356 736 320 762Z"), 3);
  for (const [x, y] of [
    [188, 430],
    [452, 430],
    [268, 470],
    [372, 470],
  ])
    p.star(x, y, 17);
}
function emperor(p: Plate) {
  sky(p, C.ox, 0.55);
  p.glory(CX, 330, 140, 640, 110, AREA, true);
  p.mirror(() => {
    const m = P("M52 700 L110 560 L150 610 L196 520 L250 700Z");
    p.knock(m);
    p.tint(m, C.sage, 0);
    p.cut(m, { a: 1.1, gap: 8, s: (x) => (x % 90) / 120 });
    p.line(m, 4);
  });
  const th = P("M136 958 V300 Q136 226 200 226 H440 Q504 226 504 300 V958Z");
  p.knock(th);
  p.tint(th, C.bone, 0);
  p.cut(th, { gap: 9, s: (x) => 0.18 + Math.abs(x - CX) / 330 });
  p.line(th, 6);
  p.gold(P("M156 958 V306 Q156 246 206 246 H434 Q484 246 484 306 V958"), 6);
  p.mirror(() => wheelAt(p, 150, 262, 58, 8));
  const robe = P("M120 958 C120 760 176 640 254 610 H386 C464 640 520 760 520 958Z");
  p.knock(robe);
  p.tint(robe, C.green, 0);
  p.cut(robe, { a: 1.57, gap: 9, wave: 6, s: (x, y) => 0.4 + 0.3 * Math.sin(x / 23) + (y - 800) / 800 });
  p.line(robe, 6);
  const col = P("M196 650 Q320 800 444 650 L470 700 Q320 880 170 700Z");
  p.knock(col);
  p.leaf(col, 4);
  for (let i = 0; i < 9; i++) {
    const t = -1 + i / 4;
    p.fill(
      pts([
        [CX + t * 130 - 5, 756 - t * t * 78],
        [CX + t * 130 + 5, 756 - t * t * 78],
        [CX + t * 130, 782 - t * t * 78],
      ]),
    );
  }
  const beard = P("M218 430 C206 560 250 690 320 742 C390 690 434 560 422 430Z");
  p.knock(beard);
  p.tint(beard, "#d9cbb0", 0);
  p.cut(beard, {
    a: 1.57,
    gap: 8,
    wave: 5,
    box: [200, 420, 240, 330],
    s: (x, y) => 0.35 + Math.abs(x - CX) / 210 + Math.sin(y / 17) * 0.12,
  });
  p.line(beard, 5);
  const fc = P("M232 392 C228 480 250 540 320 566 C390 540 412 480 408 392Z");
  p.knock(fc);
  p.tint(fc, "#e9c9a4", 0);
  p.cut(fc, { a: 0.8, gap: 6, box: [230, 390, 180, 180], s: (x) => (x - 350) / 80 });
  p.line(fc, 4);
  p.face(CX, 462, 1.02);
  p.line(
    P(
      "M320 500 C290 496 268 510 250 534 M320 500 C350 496 372 510 390 534 M312 504 C290 504 276 514 262 536 M328 504 C350 504 364 514 378 536",
    ),
    4.5,
  );
  const cr = P(
    "M222 404 L206 286 L262 340 L288 262 L320 330 L352 262 L378 340 L434 286 L418 404 Q320 376 222 404Z",
  );
  p.knock(cr);
  p.leaf(cr, 5);
  p.line(P("M224 384 Q320 356 416 384"), 3);
  for (const [x, y] of [
    [206, 280],
    [288, 254],
    [352, 254],
    [434, 280],
  ])
    p.ball(x, y, 11, C.ox);
  p.ball(CX, 350, 12, C.ox);
  // tablet of old records in one hand, the sceptre in the other
  p.at(206, 850, -0.1, 1, () => {
    const b = rect(-52, -66, 104, 134);
    p.knock(b);
    p.tint(b, C.ochre, 1);
    p.line(b, 5);
    for (let i = 0; i < 6; i++) p.line(P(`M-38 ${-46 + i * 19} h${i % 2 ? 58 : 76}`), 4);
  });
  p.at(436, 830, 0.14, 1, () => {
    const s = P("M-8 -170 H8 V120 H-8Z");
    p.knock(s);
    p.leaf(s, 3);
    p.ball(0, -188, 26, C.ox);
    p.gold(P("M-26 -188 H26 M0 -214 V-162"), 5);
    p.star(0, -228, 18, 4, 0.36);
  });
}
function hermit(p: Plate) {
  sky(p, C.dusk, 0.95, 7);
  for (const [x, y, r] of [
    [110, 180, 14],
    [180, 250, 8],
    [92, 330, 9],
    [540, 170, 12],
    [250, 150, 9],
    [556, 260, 8],
  ])
    p.star(x, y, r);
  p.leaf(P("M470 150 A52 52 0 1 0 512 218 A42 42 0 1 1 470 150Z"), 2);
  const wall = P("M300 958 V420 Q300 262 436 262 Q588 262 588 420 V958Z");
  p.knock(wall);
  p.tint(wall, "#d8c39c", 0);
  p.cut(wall, { gap: 9, s: (x, y) => 0.25 + (x - 300) / 480 + (y % 60 < 9 ? 0.4 : 0) });
  p.line(wall, 6);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    p.line(
      P(
        `M${440 + Math.cos(a) * 104} ${430 + Math.sin(a) * 118} L${440 + Math.cos(a) * 140} ${430 + Math.sin(a) * 162}`,
      ),
      4,
    );
  }
  const door = P("M340 958 V430 Q340 312 440 312 Q544 312 544 430 V958Z");
  p.knock(door);
  p.tint(door, C.ox, 0);
  p.cut(door, {
    a: 1.57,
    gap: 8,
    wave: 2,
    s: (x, y) => 0.42 + ((x - 340) % 40 < 8 ? 0.6 : 0) - (160 / (60 + Math.hypot(x - 300, y - 560))) * 0.25,
  });
  p.line(door, 5);
  for (const y of [470, 640, 850]) {
    const s = rect(340, y, 204, 26);
    p.knock(s);
    p.leaf(s, 3);
    for (let x = 358; x < 540; x += 36) p.fill(circle(x, y + 13, 5));
  }
  const lk = circle(392, 744, 36);
  p.knock(lk);
  p.leaf(lk, 4);
  p.fill(P("M392 726 a11 11 0 0 1 6 20 l7 24 h-26 l7 -24 a11 11 0 0 1 6 -20Z"));
  ground(p, 924, C.sage);
  const cloak = P(
    "M112 958 C108 840 116 700 146 620 C150 560 172 506 216 500 C262 506 274 566 262 620 C300 690 310 850 312 958Z",
  );
  p.knock(cloak);
  p.tint(cloak, C.green, 0);
  p.cut(cloak, { a: 1.5, gap: 8, wave: 7, s: (x) => 1.02 - (x - 112) / 230 });
  p.line(cloak, 6);
  p.line(
    P(
      "M190 958 C186 840 196 720 212 640 M242 958 C246 860 240 760 228 650 M150 640 C176 668 230 668 262 622",
    ),
    4.5,
  );
  const hood = P("M212 540 C232 540 252 560 250 600 C236 626 212 624 200 604 C192 574 196 550 212 540Z");
  p.fill(hood);
  p.line(P("M236 566 q10 14 4 30"), 3, C.bone);
  const st = P("M92 430 q14 -8 14 8 L118 958 h-14 L92 440Z");
  p.knock(st);
  p.tint(st, C.ochre, 0);
  p.line(st, 4);
  const arm = P("M244 640 C276 610 296 580 300 548 L322 560 C318 616 296 668 258 700Z");
  p.knock(arm);
  p.tint(arm, C.green, 0);
  p.cut(arm, { a: 0.9, gap: 7, s: () => 0.45 });
  p.line(arm, 5);
  p.glory(312, 470, 56, 330, 84, AREA, true);
  p.rays(312, 470, 62, 124, 20);
  p.line(P("M312 380 V400 M296 400 a16 18 0 0 1 32 0"), 5);
  const l = P("M278 420 L292 400 H332 L346 420 V518 H278Z");
  p.knock(l);
  p.tint(l, "#f7dc97", 0);
  p.line(l, 5);
  p.leaf(P("M270 414 H354 V428 H270Z M270 512 H354 V530 H270Z"), 3);
  p.star(312, 470, 36, 6, 0.5);
  p.line(P("M300 428 V512 M324 428 V512"), 2.5);
}
function wheel(p: Plate) {
  sky(p, C.sage, 0.5);
  p.glory(CX, 540, 250, 700, 160, AREA);
  p.cloud(128, 206, 0.8);
  p.cloud(512, 206, 0.8, -1);
  p.cloud(128, 896, 0.8);
  p.cloud(512, 896, 0.8, -1);
  p.rays(CX, 540, 226, 262, 40);
  const o = circle(CX, 540, 230);
  p.knock(o);
  p.tint(o, C.ox, 0);
  p.cut(o, { a: 0.7, gap: 6, s: (x, y) => 0.4 + (x - CX + y - 540) / 800 });
  p.line(o, 6);
  p.gold(circle(CX, 540, 218), 6);
  const i = circle(CX, 540, 160);
  p.knock(i);
  p.tint(i, C.ochre, 0);
  p.cut(i, { a: -0.7, gap: 7, s: (x, y) => 0.25 + (x - CX + y - 540) / 700 });
  p.line(i, 5);
  p.gold(circle(CX, 540, 170), 5);
  ("XIIIIIIIVVVIVIIVIIIIXXXIXII");
  ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((s, k) =>
    p.at(CX, 540, (k / 12) * Math.PI * 2, 1, () => p.text(s, 0, -180, 32, { foil: true, col: "#e9c67c" })),
  );
  for (let k = 0; k < 8; k++)
    p.at(CX, 540, (k / 8) * Math.PI * 2, 1, () => {
      const s = P("M-7 -40 Q-20 -90 -6 -158 H6 Q20 -90 7 -40Z");
      p.knock(s);
      p.leaf(s, 3);
      p.ball(0, -104, 12, C.ox, { gap: 4 });
    });
  p.ball(CX, 540, 54, C.green);
  p.gold(circle(CX, 540, 44), 4);
  p.star(CX, 540, 40, 8, 0.34);
  // a cart rides the rim, a snake runs down the other side
  p.at(CX, 270, 0, 1, () => {
    const c = P("M-58 -52 H-40 L-30 12 H36 L50 -36 H-36Z");
    p.knock(c);
    p.tint(c, C.bone, 0);
    p.line(c, 6);
    p.line(P("M-20 -34 L-16 10 M2 -34 V10 M26 -34 L22 10"), 3);
    p.ball(-20, 28, 11, C.ox, { gap: 4 });
    p.ball(26, 28, 11, C.ox, { gap: 4 });
    p.star(6, -84, 24);
  });
  p.gold(P("M92 400 C60 470 120 520 86 590 C60 650 120 690 100 760"), 9);
  p.leaf(P("M92 400 q-18 -26 4 -40 q22 12 8 40Z"), 3);
  p.mirror(() => 0);
  p.gold(P("M548 760 C580 690 520 640 554 570 C580 510 520 470 540 400"), 9);
  p.leaf(P("M548 760 q-18 26 4 40 q22 -12 8 -40Z"), 3);
}
function tower(p: Plate) {
  sky(p, C.dusk, 1, 7);
  p.cloud(136, 250, 0.95);
  p.cloud(520, 210, 0.8, -1);
  const bolt = P("M566 118 L420 262 L476 270 L372 372 L548 246 L492 238 L588 146 V112Z");
  p.glory(380, 360, 30, 380, 70, AREA, true);
  p.knock(bolt);
  p.leaf(bolt, 4);
  ground(p, 780, C.ochre);
  const t = P("M212 800 L230 380 H410 L428 800Z");
  p.knock(t);
  p.tint(t, C.bone, 0);
  p.cut(t, { gap: 8, s: (x) => 0.08 + (x - 232) / 230 });
  p.line(t, 6);
  for (let r = 0; r < 14; r++)
    for (let k = 0; k < 6; k++)
      p.line(
        P(
          `M${228 + k * 34 + (r % 2) * 16} ${392 + r * 29} h24 M${252 + k * 34 + (r % 2) * 16} ${392 + r * 29} v14`,
        ),
        1.8,
      );
  const b = P("M208 330 h34 v24 h24 v-24 h36 v24 h36 v-24 h36 v24 h24 v-24 h34 v66 H208Z");
  p.knock(b);
  p.tint(b, C.rose, 0);
  p.cut(b, { gap: 6, s: (x) => (x - 220) / 230 });
  p.line(b, 5);
  p.at(256, 262, -0.42, 1, () => {
    const c = P("M-66 30 L-80 -36 L-42 -6 L-22 -56 L0 -12 L22 -56 L42 -6 L80 -36 L66 30Z");
    p.knock(c);
    p.leaf(c, 4.5);
  });
  for (const [x, y] of [
    [290, 470],
    [350, 470],
    [320, 570],
  ]) {
    const w = P(`M${x - 17} ${y + 34} V${y - 8} a17 20 0 0 1 34 0 V${y + 34}Z`);
    p.knock(w);
    p.fill(w, C.ox);
    p.line(w, 4);
    p.leaf(P(`M${x - 11} ${y + 33} q-4 -22 8 -30 q-2 -14 8 -24 q0 18 6 28 q6 12 0 26Z`), 1);
  }
  const gate = P("M262 800 V700 a58 58 0 0 1 116 0 V800Z");
  p.knock(gate);
  p.fill(gate);
  p.gold(gate, 6);
  for (let x = 280; x < 372; x += 20) p.gold(P(`M${x} 650 V800`), 3.4);
  p.gold(P("M262 706 H378 M262 746 H378"), 3.4);
  // the queue: a crowd to the horizon
  for (let row = 0; row < 7; row++) {
    const y = 806 + row * 25,
      s = 9 + row * 2.1,
      n = Math.floor(520 / (s * 1.75));
    for (let k = 0; k <= n; k++) {
      const x = 60 + k * s * 1.75 + (row % 2) * s * 0.8,
        yy = y + p.r() * 7,
        q = P(
          `M${x - s} ${yy + s * 3.6} Q${x - s} ${yy + s} ${x} ${yy + s * 0.9} Q${x + s} ${yy + s} ${x + s} ${yy + s * 3.6}Z`,
        );
      p.fill(q, [C.ox, C.green, C.ink, "#8f5b3a"][Math.floor(p.r() * 4)]);
      p.line(q, 2);
      const h = circle(x, yy, s * 0.72);
      p.fill(h, "#e9c9a4");
      p.line(h, 2.2);
      if (p.r() < 0.16)
        p.leaf(P(`M${x + s * 0.6} ${yy - s * 1.9} h${s * 1.2} v${s * 0.8} h${-s * 1.2}Z`), 1.5);
    }
  }
}
function moon(p: Plate) {
  sky(p, C.dusk, 0.95, 7);
  p.glory(CX, 330, 130, 520, 110, AREA, true);
  p.rays(CX, 330, 134, 200, 32);
  p.ball(CX, 330, 134, C.bone, { gap: 7, lx: 0.3 });
  p.face(CX - 20, 326, 1.2);
  const cres = P("M320 196 A134 134 0 1 1 246 442 A150 150 0 0 0 320 196Z");
  p.leaf(cres, 4);
  p.cut(cres, { a: 0.7, gap: 7, s: (x) => (x - 360) / 130 });
  for (const [x, y, r] of [
    [110, 190, 13],
    [530, 190, 13],
    [90, 420, 9],
    [552, 420, 9],
    [180, 150, 8],
    [460, 150, 8],
  ])
    p.star(x, y, r);
  p.mirror(() => {
    const h = P("M52 700 V560 Q120 540 180 590 Q230 640 320 660 V700Z");
    p.knock(h);
    p.tint(h, C.green, 0);
    p.cut(h, { a: 0.5, gap: 8, s: (_x, y) => 0.4 + (y - 600) / 160 });
    p.line(h, 5);
    const t = P("M92 640 V436 h16 v16 h18 v-16 h18 v16 h18 v-16 h16 V640Z");
    p.knock(t);
    p.tint(t, C.rose, 0);
    p.cut(t, { gap: 7, s: (x) => (x - 96) / 80 });
    p.line(t, 5);
    const w = P("M124 540 v-20 a11 13 0 0 1 22 0 v20Z");
    p.fill(w);
    p.leaf(P("M129 538 v-14 a6 8 0 0 1 12 0 v14Z"), 0);
  });
  const sea = rect(52, 690, W - 104, 268);
  p.knock(sea);
  p.tint(sea, C.dusk, 0);
  p.cut(sea, { gap: 8, wave: 5, s: (x, y) => 0.45 + Math.sin(y / 9) * 0.3 });
  p.line(P("M52 690 H588"), 6);
  // the reflection, one step behind: offset and broken into bands
  for (let i = 0; i < 15; i++) {
    const y = 712 + i * 15,
      d = (y - 822) / 108,
      w = Math.sqrt(Math.max(0, 1 - d * d)) * 112,
      x = 372 + Math.sin(i * 1.7) * 11;
    if (w < 8) continue;
    const b = P(`M${x - w} ${y} Q${x} ${y - 9} ${x + w} ${y} Q${x} ${y + 9} ${x - w} ${y}Z`);
    p.knock(b);
    p.leaf(b, 2.5);
  }
  p.gold(P("M320 520 C330 580 352 620 372 690"), 3);
  for (const [x, y] of [
    [110, 760],
    [180, 850],
    [96, 900],
    [540, 900],
  ])
    p.line(P(`M${x - 34} ${y} q17 -12 34 0 t34 0`), 4, C.bone);
}
function wreath(p: Plate, x: number, y: number, rx: number, ry: number, n: number) {
  for (let i = 0; i < n; i++)
    for (const s of [1, -1]) {
      const t = (i / n) * Math.PI * 2,
        a = Math.atan2(Math.cos(t) * ry, -Math.sin(t) * rx);
      p.at(x + Math.cos(t) * rx, y + Math.sin(t) * ry, a + s * 0.62, 1, () => {
        const l = P("M0 0 Q18 -17 50 0 Q18 17 0 0Z");
        p.knock(l);
        p.tint(l, C.green, 0);
        if ((i + (s > 0 ? 1 : 0)) % 2) p.leaf(l, 2.5);
        else {
          p.cut(l, { gap: 5, box: [0, -18, 50, 36], s: (_x, Y) => 0.5 + Y / 20 });
          p.line(l, 3);
        }
        p.line(P("M4 0 H42"), 1.6);
      });
    }
}
function world(p: Plate) {
  sky(p, C.sage, 0.4);
  p.glory(CX, 530, 60, 720, 180, AREA);
  p.cloud(130, 200, 0.85);
  p.cloud(510, 200, 0.85, -1);
  p.cloud(130, 900, 0.85);
  p.cloud(510, 900, 0.85, -1);
  const o = P(
    "M320 226 C500 226 520 420 520 530 C520 640 500 834 320 834 C140 834 120 640 120 530 C120 420 140 226 320 226Z",
  );
  p.knock(o);
  p.tint(o, C.dusk, 0);
  p.cut(o, { a: 0, gap: 7, s: (x, y) => Math.hypot(x - CX, y - 530) / 330 });
  wreath(p, CX, 530, 200, 304, 34);
  p.rays(CX, 530, 126, 184, 32);
  p.ball(CX, 530, 124, "#8fb0a4", { gap: 7 });
  const land = P(
    "M236 476 q26 -40 70 -44 q30 12 12 34 q-26 8 -20 30 q-20 18 -36 4 q-22 6 -26 -24Z M338 520 q36 -30 72 -8 q20 30 -4 54 q-26 40 -40 60 q-20 -14 -14 -46 q-26 -26 -14 -60Z M270 580 q22 -8 32 14 q-4 26 -20 34 q-22 -18 -12 -48Z M360 436 q28 4 42 30 q-26 12 -46 -6Z",
  );
  p.knock(land);
  p.leaf(land, 3);
  p.line(P("M196 530 H444 M320 406 C250 470 250 590 320 654 M320 406 C390 470 390 590 320 654"), 1.8);
  for (const y of [212, 848]) {
    p.at(CX, y, 0, 1, () => {
      const b = P("M0 0 C-30 -34 -78 -24 -60 0 C-78 24 -30 34 0 0 C30 -34 78 -24 60 0 C78 24 30 34 0 0Z");
      p.knock(b);
      p.tint(b, C.ox, 0);
      p.line(b, 4);
      p.leaf(circle(0, 0, 13), 3);
    });
  }
  for (const [x, y] of [
    [96, 420],
    [544, 420],
    [96, 660],
    [544, 660],
  ])
    p.star(x, y, 20);
}
export function backPlate(f: Fonts) {
  const p = new Plate(f, "#6a1719", W, H, 0.8),
    full = rect(0, 0, W, H);
  p.cut(full, { a: 0.8, gap: 9, col: "#3d0b0d", s: () => 0.42 });
  const inner = rect(52, 52, W - 104, H - 104);
  for (const q of [p.c, p.g]) {
    q.save();
    q.clip(inner);
  }
  const g = new Path2D();
  for (let i = -20; i < 40; i++) {
    g.moveTo(i * 58, 0);
    g.lineTo(i * 58 + 640, H);
    g.moveTo(i * 58, 0);
    g.lineTo(i * 58 - 640, H);
  }
  p.gold(g, 2);
  p.c.restore();
  p.g.restore();
  for (const y of [240, 860]) {
    p.fill(circle(CX, y, 112), "#4a0f11");
    p.leaf(P(`M${CX} ${y - 74} A74 74 0 1 0 ${CX + 74} ${y} A58 58 0 1 1 ${CX} ${y - 74}Z`), 2);
    p.star(CX + 24, y - 24, 34);
    p.gold(circle(CX, y, 112), 5);
  }
  p.fill(circle(CX, 550, 190), "#4a0f11");
  p.rays(CX, 550, 104, 188, 32);
  p.gold(circle(CX, 550, 192), 6);
  const e = P("M214 550 Q320 456 426 550 Q320 644 214 550Z");
  p.fill(e, C.bone);
  p.gold(e, 7);
  p.leaf(circle(CX, 550, 42), 4);
  p.fill(circle(CX, 550, 19));
  p.glory(CX, 550, 44, 74, 44);
  p.gold(rect(20, 20, W - 40, H - 40), 7);
  p.gold(rect(36, 36, W - 72, H - 72), 2.5);
  p.gold(inner, 5);
  for (const x of [84, W - 84]) for (const y of [84, H - 84]) p.star(x, y, 30);
  return p;
}
const DRAW: Partial<Record<ChapterId, (p: Plate) => void>> = {
  magician,
  chariot,
  oracle,
  lovers,
  emperor,
  hermit,
  wheel,
  tower,
  moon,
  world,
};
export function majorPlate(id: ChapterId, num: string, title: string, f: Fonts) {
  const p = new Plate(f);
  DRAW[id]?.(p);
  p.frame(num, title);
  return p;
}

/** The reverse of a dealt card: the one number that matters, set like a printer's specimen. */
export function numberPlate(value: string, label: string, f: Fonts) {
  const p = new Plate(f, C.bone, W, H, 0.6);
  p.glory(CX, 520, 190, 620, 150);
  p.rays(CX, 520, 226, 290, 40);
  const c = circle(CX, 520, 224);
  p.knock(c);
  p.gold(c, 7);
  p.line(circle(CX, 520, 212), 2.5);
  p.text(value, CX, value === "0" ? 600 : 566, value === "0" ? 330 : 150, {
    max: 370,
    font: f.sc,
    col: C.ox,
  });
  p.gold(P("M200 624 Q320 596 440 624"), 5);
  p.star(CX, 410, 30);
  const pl = rect(70, 860, W - 140, 150);
  p.knock(pl);
  p.line(pl, 3);
  const words = label.split(" "),
    L: string[] = [""];
  for (const w of words) {
    if ((L[L.length - 1] + " " + w).length > 25) L.push(w);
    else L[L.length - 1] = (L[L.length - 1] + " " + w).trim();
  }
  L.slice(0, 3).forEach((s, i) =>
    p.text(s, CX, 945 + (i - (Math.min(3, L.length) - 1) / 2) * 44 + 4, 42, { font: f.italic, max: 460 }),
  );
  p.gold(rect(20, 20, W - 40, H - 40), 6);
  p.line(rect(34, 34, W - 68, H - 68), 2.5);
  for (const x of [74, W - 74]) for (const y of [74, H - 74]) p.star(x, y, 26);
  return p;
}
function pip(p: Plate, suit: string, x: number, y: number, k: number) {
  p.at(x, y, 0, k, () => {
    if (suit === "frontend") {
      const o = P("M-34 40 V-10 A34 38 0 0 1 34 -10 V40Z");
      p.knock(o);
      p.tint(o, C.sage, 0);
      p.line(o, 5);
      p.gold(P("M0 -46 V40 M-34 0 H34"), 5);
      p.leaf(P("M-42 38 H42 V50 H-42Z"), 3);
    } else if (suit === "backend") {
      for (let i = 0; i < 8; i++) p.at(0, 0, (i * Math.PI) / 4, 1, () => p.leaf(rect(-8, -46, 16, 18), 2.5));
      p.ball(0, 0, 34, C.ochre, { gap: 5 });
      const h = circle(0, 0, 13);
      p.knock(h);
      p.leaf(h, 3);
    } else if (suit === "data") {
      const u = P("M-30 -30 Q0 -20 30 -30 Q44 10 14 34 H-14 Q-44 10 -30 -30Z");
      p.knock(u);
      p.tint(u, C.ox, 0);
      p.cut(u, { a: 1.57, gap: 6, box: [-44, -40, 88, 80], s: (X) => 0.3 + X / 60 });
      p.line(u, 4.5);
      p.leaf(P("M-36 -42 H36 V-28 H-36Z M-22 32 H22 V46 H-22Z"), 3);
    } else if (suit === "cloud") {
      p.cloud(0, 8, 0.42);
      p.star(16, -26, 20, 8);
    } else {
      const e = P("M-50 0 Q0 -46 50 0 Q0 46 -50 0Z");
      p.knock(e);
      p.line(e, 5);
      p.ball(0, 0, 20, C.green, { gap: 5 });
      p.leaf(circle(0, 0, 9), 2);
      p.gold(P("M0 -34 V-50 M-22 -30 L-30 -44 M22 -30 L30 -44"), 4);
    }
  });
}
export function suitPlate(id: string, title: string, items: string[], f: Fonts) {
  const p = new Plate(f),
    n = items.length,
    cols = n > 4 ? 2 : 1,
    rows = Math.ceil(n / cols);
  p.fill(AREA, "#ead9b4");
  p.glory(CX, 535, 30, 700, 120, AREA);
  p.cut(AREA, { a: 0.8, gap: 16, s: () => 0.1 });
  items.forEach((s, i) => {
    const last = i === n - 1 && n % cols === 1,
      x = cols === 1 || last ? CX : i % 2 ? 452 : 188,
      r = Math.floor(i / cols),
      y = 160 + ((r + 0.4) * 780) / rows,
      k = rows > 4 ? 0.95 : 1.25;
    pip(p, id, x, y, k);
    const b = rect(x - 122, y + 54 * k, 244, 44);
    p.knock(b);
    p.line(b, 2);
    p.text(s, x, y + 54 * k + 33, 33, { font: f.roman, max: 228 });
  });
  p.frame(String(n), title);
  return p;
}
export function blankPlate(f: Fonts) {
  const p = new Plate(f, C.bone, W, H, 0.7);
  p.cut(AREA, { gap: 14, s: () => 0.06 });
  p.text("yours?", CX, 580, 130, { font: f.italic });
  p.gold(P("M200 640 Q320 600 440 640"), 5);
  p.star(CX, 380, 52);
  p.gold(rect(20, 20, W - 40, H - 40), 6);
  p.line(rect(34, 34, W - 68, H - 68), 2.5);
  return p;
}
