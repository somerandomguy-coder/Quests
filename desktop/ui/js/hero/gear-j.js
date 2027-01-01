// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { RED, P, circle, poly, join, move, wedge, hatch, groove, ridge, boss } from "./brush.js";
import { cubic } from "./gear-b.js";
import { gold, wire } from "./gear-f.js";

/** What the sky looks like right now: how many stars have come up in it, and the quests that are finished. The page sets this before it draws. */
export const sky = { stars: 0, easy: 0, medium: 0, hard: 0 };

// ---------- The stars, ten for each figure ----------
/** Ten points each, in a square of 100, in the order in which they come up. Then the lines between them. */
const FIGURES = [
  [[50, 12], [28, 26], [20, 54], [2, 66], [22, 78], [50, 84], [78, 78], [98, 66], [80, 54], [72, 26], "0123456789082"],
  [[50, 8], [84, 16], [94, 34], [78, 48], [50, 54], [22, 48], [6, 34], [16, 16], [30, 92], [70, 92], "0123456705 83 894"],
  [[44, 96], [48, 74], [40, 56], [50, 40], [34, 32], [62, 30], [44, 18], [70, 14], [58, 4], [84, 24], "0123465 3578 79"],
  [[50, 96], [38, 74], [62, 74], [50, 58], [36, 42], [64, 42], [20, 26], [80, 26], [10, 6], [90, 6], "0123 102 34 35 468 579"],
  [[2, 42], [18, 56], [36, 64], [54, 66], [72, 62], [88, 52], [98, 38], [24, 78], [52, 88], [80, 78], "0123456 17 38 59"],
  [[6, 50], [26, 32], [50, 26], [70, 38], [82, 52], [66, 66], [44, 72], [22, 64], [98, 32], [98, 74], "012345670 489"],
  [[4, 14], [96, 14], [18, 26], [82, 26], [22, 44], [78, 44], [22, 70], [78, 70], [20, 94], [80, 94], "01 23 2468 3579 45"],
  [[4, 30], [18, 14], [34, 26], [30, 48], [46, 64], [64, 54], [62, 32], [78, 20], [92, 36], [88, 60], "0123456789"],
  [[50, 66], [36, 44], [22, 24], [4, 14], [16, 52], [64, 44], [78, 24], [96, 14], [84, 52], [50, 90], "01234 10 0567 85 09"],
  [[2, 76], [98, 76], [26, 76], [34, 54], [50, 44], [66, 54], [74, 76], [50, 18], [18, 32], [82, 32], "0261 23456 47 38 59"],
  [[50, 4], [40, 26], [24, 46], [18, 68], [32, 88], [50, 94], [68, 88], [82, 68], [76, 46], [60, 26], "01234567890"],
  [[30, 98], [34, 80], [46, 66], [40, 50], [50, 38], [60, 26], [56, 14], [70, 4], [70, 98], [62, 80], "01234567 892"],
];
const SPARK = "M0 -1 C.1 -.3 .3 -.1 1 0 C.3 .1 .1 .3 0 1 C-.1 .3 -.3 .1 -1 0 C-.3 -.1 -.1 -.3 0 -1Z";
/** All the stars that are up. `place(u, v)` says where a spot of the sky lies, from 0 to 1 each way; `cols` and `rows` are where the twelve figures go. */
function stars(d, place, cols, rows, size, t, cell = 0.78) {
  const n = Math.min(120, sky.stars), spot = (i) => { const f = Math.floor(i / 10), [x, y] = FIGURES[f][i % 10], c = f % cols, r = Math.floor(f / cols); return place((c + 0.5 + (x / 100 - 0.5) * cell) / cols, (r + 0.5 + (y / 100 - 0.5) * cell) / rows); };
  for (let f = 0; f < Math.floor(n / 10); f++) { const p = new Path2D(); for (const part of FIGURES[f][10].split(" ")) [...part].forEach((q, i) => p[i ? "lineTo" : "moveTo"](...spot(f * 10 + +q))); d.line(p, t * 0.5, "#d9b870"); }
  const all = []; for (let i = 0; i < n; i++) { const newest = i === n - 1, [x, y] = spot(i), s = size * (newest ? 2.9 : [1, 0.72, 0.86, 1.16][(i * 7) % 4]); all.push(move(SPARK, x, y, newest ? 0 : (i * 23) % 40, s), circle(x, y, s * 0.24)); if (newest) d.glow((g) => { const a = g.createRadialGradient(x, y, 0, x, y, s * 1.7); a.addColorStop(0, "#fff3cfaa"); a.addColorStop(1, "#fff3cf00"); g.fillStyle = a; g.fillRect(x - s * 2, y - s * 2, s * 4, s * 4); }); }
  if (all.length) d.ink(join(all), "#fff6dc");
}

// ---------- A cloak with the sky inside ----------
/** The inside of the cloak: dark metal, and soft folds that run from the neck to the hem. */
function inside(d, shape, folds, t) { d.metal(shape, "star", (g) => { ridge(g, shape, t * 2.4); for (const [f, w] of folds) ridge(g, f, w); }, t); }
const outside = (d, shape, lines, t) => { d.line(shape, t * 3.2, CREAM); d.ink(shape); d.line(shape, t); d.clip(shape, () => d.ink(join(lines.map(([a, b, c, e, f, g, w]) => wedge(a, b, c, e, f, g, w, 0.5))), CREAM)); };
const SAIL = P("M214 320 C150 318 40 306 -60 262 C-120 236 -170 206 -226 214 C-196 280 -252 344 -226 430 C-206 500 -246 552 -212 636 C-170 604 -120 612 -84 650 C-44 690 10 664 44 640 C84 612 120 640 150 660 L190 560Z");
const FRONT = (u, v) => { const a = [150 - 352 * u, 356 - 92 * u + 20 * Math.sin(u * 3)], b = [120 - 316 * u, 628 - 20 * u]; return [a[0] + (b[0] - a[0]) * v - 12 * Math.sin(v * 3) * u, a[1] + (b[1] - a[1]) * v]; };
const sail = (d) => {
  d.line(SAIL, 13, CREAM); inside(d, SAIL, [["M190 330 C90 380 -60 400 -214 380", 26], ["M180 360 C100 450 -40 520 -200 560", 30], ["M176 400 C130 500 40 590 -70 630", 26], ["M176 460 C160 540 130 600 96 624", 18]], 4.6);
  d.clip(SAIL, () => d.ink(join(wedge(176, 346, 60, 420, -214, 470, 7, 0.7), wedge(172, 392, 60, 520, -140, 606, 7, 0.7), wedge(168, 440, 110, 560, 20, 650, 6, 0.7))));
  d.clip(SAIL, () => stars(d, FRONT, 4, 3, 5.4, 2.6, 0.84));
  // Two corners have turned over: there you see the outside, which is only ink.
  outside(d, "M-226 214 C-196 280 -252 344 -226 430 C-216 400 -204 372 -190 350 C-172 322 -176 268 -150 232 C-176 214 -200 210 -226 214Z", [[-176, 234, -204, 290, -208, 372, 6]], 4.6);
  outside(d, "M-212 636 C-170 604 -120 612 -84 650 C-104 596 -150 566 -196 560 C-212 582 -222 606 -212 636Z", [[-194, 612, -168, 590, -126, 612, 5]], 4.6);
};
/** Where the cloak hung on the left in the old drawing, and everything to the left of the body. */
const HUNG = "M110 288 L198 336 L189 347 L176 384 L160 430 L146 478 L136 520 L130 557 L122 562 L105 658 L0 672 L0 288Z", BESIDE = "M-300 0 L216 0 L216 322 L198 336 L189 347 L176 384 L160 430 L146 478 L136 520 L130 557 L132 606 L136 700 L-300 800Z";
function arm(d) {
  const sleeve = "M200 336 C166 334 142 352 130 388 C114 436 96 496 84 548 L130 562 C142 518 154 480 166 444 C178 404 190 372 206 350Z"; d.line(sleeve, 13, CREAM); d.shape(sleeve, CREAM, 5);
  d.clip(sleeve, () => { d.line("M126 392 C142 404 158 408 176 406 M112 440 C128 452 146 456 164 452 M98 490 C116 502 132 506 150 502", 4); d.ink(hatch(9, (i) => [188 - i * 7, 372 + i * 20, 172 - i * 7 - (i % 2) * 5, 374 + i * 20], 4.6)); });
  const cuff = "M82 544 L132 558 L127 582 L76 568Z", hand = "M78 568 L125 581 C128 602 122 622 106 627 C86 630 72 614 73 594Z"; d.line(join(cuff, hand), 11, CREAM); d.shape(hand, CREAM, 4.6); d.line("M87 602 L85 615 M97 604 L97 620 M108 603 L109 617", 2.8); d.ink(cuff).line(cuff, 4); d.line("M82 557 L127 569", 2.2, CREAM);
}
const WIDE = P("M720 240 C660 20 440 -200 190 -262 C90 -272 20 -330 -76 -322 C-30 -226 -108 -120 -64 0 C-26 110 -104 230 -66 350 C-36 450 -96 540 -58 640 C0 596 70 612 110 664 C150 716 230 720 300 770 L640 700Z");
const HIGH = (u, v) => { const x = 2 + (222 + 250 * (1 - v) ** 3) * u; return [x - 12 * Math.sin(v * 9), -196 + 800 * v + 60 * u * (1 - v) ** 2]; };

// ---------- A pen of light ----------
/** A rod of dark glass with a thread of light in it, from a to b. */
function glass(d, a, b, w, t) {
  const turn = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90, long = Math.hypot(b[0] - a[0], b[1] - a[1]); d.at(a[0], a[1], turn, 1, () => {
    const rod = `M${-w} 0 L${w} 0 L${w * 0.82} ${long} L${-w * 0.82} ${long}Z`; d.line(rod, t * 3.2, CREAM); d.metal(rod, "star", (g) => { ridge(g, rod, w * 0.7); ridge(g, `M0 0 L0 ${long}`, w * 0.7); }, t); d.line(`M0 ${w} L0 ${long - w}`, t * 1.5, "#e9c98a").line(`M0 ${w} L0 ${long - w}`, t * 0.7, "#fff8e2"); d.ink(wedge(-w * 0.62, w * 3, -w * 0.62, long * 0.3, -w * 0.5, long * 0.56, t * 0.7, 0.5), "#8ea0d8");
    for (const q of [0.3, 0.62, 0.985]) { const y = long * q, c = `M${-w - t} ${y - w * 0.5} L${w + t} ${y - w * 0.5} L${w + t} ${y + w * 0.5} L${-w - t} ${y + w * 0.5}Z`; gold(d, c, { round: w * 0.3, line: t * 0.8 }); }
  });
}
/** The nib is light, with a dark line around it. Its foot is at (0, 0) and it's 176 high. */
function lightNib(d, t) {
  const nib = "M-21 0 C-24 -28 -38 -46 -38 -72 C-37 -106 -12 -140 0 -176 C12 -140 37 -106 38 -72 C38 -46 24 -28 21 0Z";
  d.glow((g) => { const a = g.createRadialGradient(0, -84, 8, 0, -84, 128); a.addColorStop(0, "#ffe9b0b8"); a.addColorStop(0.45, "#ffe2a04a"); a.addColorStop(1, "#ffe2a000"); g.fillStyle = a; g.fillRect(-140, -224, 280, 280); });
  d.line(nib, t * 3.2, CREAM); d.metal(nib, "daylight", (g) => { ridge(g, nib, 9); ridge(g, "M-20 -16 C-28 -44 -24 -92 -4 -136 M20 -16 C28 -44 24 -92 4 -136", 6); }, t * 1.15); d.line("M0 -62 L0 -164", t * 0.7); d.shape(circle(0, -56, 7), INK, 0.01);
  const collar = "M-24 -6 L24 -6 L21 20 L-21 20Z"; d.metal(collar, "star", (g) => { ridge(g, "M-25 1 L25 1", 6); ridge(g, "M-22 14 L22 14", 6); }, t * 0.9); wire(d, "M-23 7 L23 7", t * 0.9);
}
/** Five stars beside it, joined by a fine line that begins at the tip: the nib again, drawn on the dark. */
function fiveStars(d, tip, list, size, t) {
  const [a, b, c, e, f] = list; d.bare?.(P(`M${tip} L${a}`)); const lines = `M${tip} L${a} L${b} L${e} L${c} L${a} M${e} L${f}`; d.line(lines, t * 2.6, CREAM); d.line(lines, t); list.forEach(([x, y], i) => { const s = size * (i === 3 ? 1.5 : 1.1), p = move(SPARK, x, y, 0, s); d.line(p, t * 4, CREAM); d.metal(p, "daylight", (g) => ridge(g, p, s * 0.2), t * 0.9); });
}

export const J = {
  "every-sky": {
    reach: 236, beyond: 128, room: 26, aside: 0, frame: ["front", -240, 196, 226, 672],
    front: {
      cloak(d, look) { if (!look.body) return sail(d); d.erase(HUNG); d.clip(BESIDE, () => sail(d)); arm(d); },
    },
    back: {
      cloak(d) {
        d.erase("M334 540 L480 540 L480 660 L334 660Z"); const open = "M312 282 C380 284 450 262 510 228 C546 208 572 196 600 202 C584 262 616 330 598 410 C584 476 610 540 588 612 C556 584 524 590 500 620 C470 656 430 640 404 616 C372 590 342 612 318 636Z";
        outside(d, open, [[362, 330, 450, 372, 560, 350, 8], [360, 384, 440, 470, 566, 520, 9], [360, 446, 410, 540, 480, 610, 8], [358, 520, 372, 566, 400, 602, 6]], 5); d.ink("M298 280 L350 284 L352 560 L334 628 L318 638 L298 600Z");
        const curl = "M600 202 C584 262 616 330 598 410 C588 372 574 348 562 330 C546 304 552 250 536 214 C558 202 580 196 600 202Z"; d.line(curl, 11, CREAM); inside(d, curl, [["M566 214 C566 270 586 320 592 384", 12]], 4.4); d.clip(curl, () => d.ink(join(...[[574, 244], [586, 300], [572, 322], [590, 352], [560, 226]].map(([x, y], i) => move(SPARK, x, y, 0, i % 2 ? 4 : 6))), "#fff6dc"));
      },
    },
    face: {
      behind(d) {
        d.line(WIDE, 26, CREAM); inside(d, WIDE, [["M600 20 C400 -110 120 -210 -60 -190", 60], ["M420 120 C260 20 100 -20 -70 20", 64], ["M360 300 C220 240 80 230 -60 300", 64], ["M320 520 C220 440 80 430 -50 500", 60]], 9);
        d.clip(WIDE, () => d.ink(join(wedge(420, 20, 180, -110, -60, -100, 15, 0.6), wedge(330, 260, 160, 120, -70, 130, 14, 0.6), wedge(300, 560, 180, 370, -66, 400, 14, 0.6))));
        d.clip(WIDE, () => stars(d, HIGH, 2, 6, 11, 5, 0.86));
        outside(d, "M-76 -322 C-30 -226 -108 -120 -64 0 C-44 -60 -16 -94 4 -130 C34 -184 20 -244 62 -294 C14 -320 -30 -326 -76 -322Z", [[10, -290, -44, -220, -40, -96, 13]], 9);
      },
      cloak(d, look) {
        if (!look.body) return; const shoulder = "M262 744 C204 772 148 818 112 904 L344 904 L380 790Z"; d.line(shoulder, 24, CREAM); d.shape(shoulder, CREAM, 9.5); d.clip(shoulder, () => { d.line("M176 812 C226 824 280 832 352 828", 9); d.ink(hatch(4, (i) => [350 - i * 2, 846 + i * 16, 312 - (i % 2) * 14, 848 + i * 16], 11)); });
      },
    },
  },
  "star-pen": {
    above: 190, frame: ["front", 378, -196, 490, 420],
    front: { pen(d) { glass(d, [434, 176], [427, 900], 10.5, 4); d.at(434, 172, 0.4, 1, () => lightNib(d, 4)); fiveStars(d, [436, -14], [[440, -44], [414, -92], [470, -84], [446, -142], [480, -176]], 15, 2.6); } },
    face: { by(d, look) { d.at(look.head?.id === "seven-lights" ? 30 : 0, 0, 0, 1, () => { glass(d, [962, 96], [1034, 900], 27, 8.4); d.at(962, 92, -5, 2.5, () => lightNib(d, 3.6)); fiveStars(d, [922, -350], [[914, -392], [846, -440], [972, -452], [896, -520], [950, -566]], 30, 5.4); }); } },
  },
};
