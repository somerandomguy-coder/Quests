// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { RED, P, circle, oval, poly, join, move, wedge, hatch, groove, ridge, emboss, boss } from "./brush.js";
import { NIB, SLIT, lantern } from "./gear-a.js";
import { cubic, along, lengthOf, greave, glove, LONG } from "./gear-b.js";

// ---------- Fitted plate ----------
const BREAST = "M198 336 C168 366 142 416 138 468 C137 492 146 508 160 518 L316 518 C331 508 340 492 338 468 C334 416 312 366 282 336 C256 345 224 345 198 336Z";
/** One shoulder of three plates, the top one a round cap. Its middle is (0, 0), and it's about 110 wide. */
function pauldron(d, x, y, turn, size, t, kind = "silver") {
  d.at(x, y, turn, size, () => {
    const T = t / size, lame = (o, w) => `M${-w} ${o} C${-w * 0.6} ${o + 19} ${w * 0.6} ${o + 19} ${w} ${o} L${w * 1.1} ${o + 31} C${w * 0.66} ${o + 54} ${-w * 0.66} ${o + 54} ${-w * 1.1} ${o + 31}Z`, all = [lame(38, 44), lame(14, 49)], cap = "M-54 22 C-60 -22 -34 -54 2 -54 C38 -54 60 -22 54 22 C34 42 -34 42 -54 22Z";
    for (const p of [...all, cap]) d.line(p, T * 3.4, CREAM);
    for (const [i, p] of all.entries()) { const o = i ? 14 : 38, w = i ? 49 : 44; d.metal(p, kind, (g) => { ridge(g, `M${-w * 1.08} ${o + 27} C${-w * 0.66} ${o + 49} ${w * 0.66} ${o + 49} ${w * 1.08} ${o + 27}`, 7); for (const s of [-1, 1]) boss(g, s * w * 0.9, o + 24, 3.6); }, T); d.clip(p, () => d.ink(hatch(4, (n) => [w * 1.12, o + 4 + n * 8, w * 0.72, o + 10 + n * 8], T))); }
    d.metal(cap, kind, (g) => { ridge(g, "M-52 17 C-33 35 33 35 52 17", 8); ridge(g, "M2 -54 C6 -20 6 10 2 36", 8); groove(g, "M-20 -48 C-34 -20 -36 8 -32 26 M24 -48 C36 -20 38 8 34 26", 2.6, 50); }, T);
    d.clip(cap, () => { d.ink(hatch(7, (n) => [60, -30 + n * 9, 40 - (n % 2) * 4, -25 + n * 9], T * 1.1)); d.ink(wedge(-44, 6, -48, -26, -16, -44, T * 1.1), CREAM); });
  });
}
/** Hoops that hang from the belt, each a little wider than the one above. */
function hoops(d, { cx, y, half, grow, n, tall, dip, t, kind = "silver" }) {
  for (let i = n - 1; i >= 0; i--) {
    const a = half + grow * i, b = half + grow * (i + 1), Y = y + i * tall, h = tall + 7, p = `M${cx - a} ${Y} C${cx - a * 0.5} ${Y + dip} ${cx + a * 0.5} ${Y + dip} ${cx + a} ${Y} L${cx + b} ${Y + h} C${cx + b * 0.5} ${Y + h + dip} ${cx - b * 0.5} ${Y + h + dip} ${cx - b} ${Y + h}Z`;
    d.metal(p, kind, (g) => { ridge(g, `M${cx - b} ${Y + h - 4} C${cx - b * 0.5} ${Y + h + dip - 4} ${cx + b * 0.5} ${Y + h + dip - 4} ${cx + b} ${Y + h - 4}`, 6); for (const s of [-1, 1]) boss(g, cx + s * b * 0.78, Y + h * 0.55 + dip * 0.4, 3.6); }, t);
    d.clip(p, () => d.ink(hatch(3, (k) => [cx + b * 1.01, Y + 4 + k * 8, cx + b * 0.82, Y + 9 + k * 8], t * 1.1)));
  }
}
const flutes = (g, cx, low, top, wide, w) => { for (const s of [-1, 1]) for (const [i, q] of [0.34, 0.66, 1].entries()) { const way = `M${cx + s * wide * 0.06 * (i + 1)} ${low} C${cx + s * wide * 0.2 * (i + 1)} ${low - (low - top) * 0.3} ${cx + s * wide * q * 0.94} ${low - (low - top) * 0.55} ${cx + s * wide * q} ${top + (low - top) * 0.1 * (i + 0.6)}`; ridge(g, way, w); groove(g, move(way, s * w * 0.9, 0), w * 0.36, 56); } };

// ---------- A cloak down to the ground ----------
/** A chain along a curve: links that lie and stand in turn. */
export function chain(d, way, size, t, kind = "silver") { const f = cubic(way), n = Math.round(lengthOf(way) / (size * 1.5)); for (let i = 0; i <= n; i++) { const [x, y, , , a] = f(i / n); d.metal(oval(x, y, size, size * (i % 2 ? 0.42 : 0.74), (a * Math.PI) / 180), kind, (g) => ridge(g, oval(x, y, size * 0.72, size * (i % 2 ? 0.2 : 0.46), (a * Math.PI) / 180), size * 0.4), t); if (i % 2 === 0) d.ink(oval(x, y, size * 0.4, size * 0.2, (a * Math.PI) / 180)); } }
export const clasp = (d, x, y, r, t) => { d.metal(circle(x, y, r), "silver", (g) => { ridge(g, circle(x, y, r * 0.82), r * 0.24); emboss(g, move(NIB, x, y + r * 0.34, 0, r * 0.95, r * 0.9), 220, 1); }, t); d.line(move(NIB, x, y + r * 0.34, 0, r * 0.95, r * 0.9), t * 0.5); };
/** The sign on its back: a nib with two wings. The wings are one unit wide. */
function wingedNib(d, x, y, s, t, kind = "silver") {
  for (const m of [-1, 1]) for (let i = 4; i >= 0; i--) { const a = m * (62 + i * 15), l = s * (1.06 - i * 0.13), p = move("M0 0 C.16 -.2 .17 -.62 .02 -1 C-.1 -.72 -.13 -.3 0 0Z", x + m * s * 0.1, y + s * (0.02 + i * 0.075), a, l * m, l); d.metal(p, kind, (g) => { groove(g, move("M.01 -.08 C.05 -.4 .05 -.6 .02 -.9", x + m * s * 0.1, y + s * (0.02 + i * 0.075), a, l * m, l), s * 0.012, 60); ridge(g, p, s * 0.022); }, t); }
  const nib = "M0 -1 C.2 -.72 .3 -.4 .24 -.1 C.2 .1 .12 .22 .09 .34 L-.09 .34 C-.12 .22 -.2 .1 -.24 -.1 C-.3 -.4 -.2 -.72 0 -1Z", at = (p) => move(p, x, y + s * 0.1, 180, s * 0.72);
  d.metal(at(nib), kind, (g) => { ridge(g, at(nib), s * 0.05); groove(g, at("M.12 .2 C.18 0 .2 -.3 .08 -.7 M-.12 .2 C-.18 0 -.2 -.3 -.08 -.7"), s * 0.014, 56); }, t); d.line(at("M0 -.96 L0 -.28"), t * 0.8); d.ink(at(circle(0, -0.24, 0.05)));
}
export const folds = (d, list, t) => d.ink(join(list.map(([x1, y1, x2, y2, x3, y3, w = 1, fat = 0.5]) => wedge(x1, y1, x2, y2, x3, y3, t * w, fat))), CREAM);
export const INSIDE = "M128 322 C66 470 2 690 -30 862 C40 880 130 884 236 872 C330 886 420 882 494 860 C468 690 410 470 348 322Z";

// ---------- A pen with a flag ----------
/** From the staff at (0, 0) to the right, about 180 long, with two points. */
const PENNON = "M0 -4 C40 -22 66 10 104 -4 C134 -16 156 -10 184 -18 C168 2 156 14 142 24 C158 30 172 42 182 60 C150 58 128 52 100 62 C62 74 40 52 0 72Z";
function pennon(d) {
  d.shape(PENNON, RED, 5);
  d.clip(PENNON, () => { d.ink(join(wedge(26, 84, 34, 50, 58, 22, 9, 0.3), wedge(84, 78, 96, 46, 122, 14, 9, 0.3), hatch(6, (i) => [64 + i * 7, 74, 72 + i * 7, 56 - (i % 2) * 6], 5), hatch(5, (i) => [128 + i * 8, 64, 134 + i * 8, 50], 5))); d.line("M0 4 C40 -14 66 18 104 4 C134 -8 156 -2 184 -10 M0 64 C40 44 62 66 100 54 C128 44 150 50 182 52", 2.6, CREAM); });
  const nib = "M0 -1 C.2 -.72 .3 -.4 .24 -.1 C.2 .1 .12 .22 .09 .34 L-.09 .34 C-.12 .22 -.2 .1 -.24 -.1 C-.3 -.4 -.2 -.72 0 -1Z", at = (p) => move(p, 46, 34, 86, 40); d.ink(at(nib), CREAM); d.line(at("M0 -.96 L0 -.3"), 2.6, RED); d.ink(at(circle(0, -0.26, 0.06)), RED); for (const [x, y] of [[20, 10], [20, 54]]) d.ink(circle(x, y, 3.4), CREAM);
}

// ---------- A scarf with two long ends ----------
/** An end of the scarf along a curve, with a hem of silver thread and a small bell. */
function tail(d, way, wide, t, bell = 0) {
  const w = (u) => wide * (0.62 + 0.38 * Math.min(1, u * 1.6)), body = along(way, (u) => w(u), (u) => -w(u)), f = cubic(way);
  d.line(body, t * 3.4, CREAM); d.shape(body, RED, t);
  d.clip(body, () => { const list = []; for (let i = 0; i < 9; i++) { const u = 0.1 + i * 0.085, [x, y, nx, ny] = f(u), [X, Y] = f(u + 0.07), q = -w(u); list.push(wedge(x + nx * q * 1.05, y + ny * q * 1.05, (x + X) / 2 + nx * q * 0.7, (y + Y) / 2 + ny * q * 0.7, X + nx * q * (0.3 - (i % 2) * 0.2), Y + ny * q * (0.3 - (i % 2) * 0.2), t * 1.1, 0.2)); } d.ink(join(list)); d.line(along(way, wide * 0.24, wide * 0.24), t * 0.5); });
  const end = (a, b) => { const p = new Path2D(), at = (u, q) => { const [x, y, nx, ny] = f(u); return [x + nx * q, y + ny * q]; }; p.moveTo(...at(a, w(a))); p.lineTo(...at(a, -w(a))); p.lineTo(...at(b, -w(b))); p.lineTo(...at(b, w(b))); p.closePath(); return p; };
  for (const [a, b] of [[0.74, 0.79], [0.83, 0.86]]) d.metal(end(a, b), "silver", (g) => ridge(g, end(a + 0.01, b - 0.01), t * 0.6), t * 0.45);
  d.metal(end(0.93, 1), "silver", (g) => { for (let i = 0; i < 6; i++) { const [x, y, nx, ny] = f(0.965), q = w(1) * (-0.84 + i * 0.336); boss(g, x + nx * q, y + ny * q, wide * 0.13); } }, t * 0.6);
  if (bell) { const [x, y, , , a] = f(1); d.at(x, y, a - 90, bell, () => { d.line("M0 0 L0 7", 3); d.metal("M-8 24 C-9 12 -6 7 0 7 C6 7 9 12 8 24 L11 28 L-11 28Z", "silver", (g) => ridge(g, "M-9 26 L9 26", 4), 3); d.ink(circle(0, 31, 3.4)); }); }
}

// ---------- Silver shins and shoes ----------
function wingedKnee(d, x, y) { for (const s of [-1, 1]) for (const i of [2, 1, 0]) { const p = move("M0 0 C.2 -.16 .34 -.6 .2 -1 C-.06 -.74 -.16 -.3 0 0Z", x + s * 6, y + 4 + i * 5, s * (28 + i * 24), (44 - i * 7) * s, 44 - i * 7); d.metal(p, "silver", (g) => ridge(g, p, 3), 3); } d.metal(circle(x, y, 16), "silver", (g) => { ridge(g, circle(x, y, 13), 5); boss(g, x, y, 7); }, 3.6); }
/** A shoe of plates with a long flat point. `s` is the side the toe points to. */
function sabaton(d, x, s, long) {
  const X = (v) => x + s * v, p = `M${X(-22)} 812 C${X(-4)} 800 ${X(26)} 804 ${X(40)} 824 C${X(64)} 840 ${X(long - 30)} 846 ${X(long)} 867 L${X(-26)} 867Z`;
  d.metal(p, "silver", (g) => { for (const v of [16, 34, 52, 70]) ridge(g, `M${X(v)} ${806 + v * 0.3} C${X(v + 10)} ${830 + v * 0.1} ${X(v + 10)} 852 ${X(v + 4)} 868`, 6); }, 4);
  for (const v of [22, 41, 60]) d.line(`M${X(v)} ${810 + v * 0.36} C${X(v + 9)} 836 ${X(v + 9)} 852 ${X(v + 5)} 866`, 2.2);
}

export const C = {
  "silver-plate": {
    frame: ["front", 34, 300, 436, 640],
    front: {
      body(d) {
        hoops(d, { cx: 236, y: 536, half: 98, grow: 5, n: 4, tall: 20, dip: 13, t: 4 });
        d.metal(BREAST, "silver", (g) => { flutes(g, 238, 512, 346, 84, 7); ridge(g, "M238 342 L238 518", 12); groove(g, "M204 348 C224 358 256 358 276 348", 3, 40); ridge(g, "M198 340 C224 351 256 351 282 340", 6); }, 4);
        d.clip(BREAST, () => { d.ink(hatch(11, (i) => [344, 394 + i * 11.5, 314 - (i % 3) * 6, 399 + i * 11], 6)); d.ink(wedge(152, 486, 154, 420, 192, 366, 7, 0.5), CREAM); }); d.line("M238 346 L238 514", 2.6);
        d.metal("M134 514 C180 526 290 526 342 514 L342 538 C290 551 180 551 134 538Z", "silver", (g) => { ridge(g, "M134 520 C180 532 290 532 342 520", 5); ridge(g, "M134 533 C180 545 290 545 342 533", 5); for (let i = 0; i < 9; i++) boss(g, 150 + i * 22, 529 + 6 - Math.abs(i - 4) ** 1.6 * 0.6, 4); }, 4);
      },
      shoulders(d) { pauldron(d, 106, 366, 13, 1.06, 5); pauldron(d, 360, 360, -14, 0.96, 5); },
    },
    back: { shoulders(d, look) { const s = LONG.has(look.cloak?.id) ? 0.74 : 0.86; pauldron(d, 78, 344, 20, s, 5); pauldron(d, 392, 342, -20, s, 5); } },
    face: {
      body(d) { const p = "M352 782 C450 812 620 812 726 776 L800 892 L280 892Z"; d.metal(p, "silver", (g) => { ridge(g, "M360 796 C460 826 612 826 722 790", 15); ridge(g, "M540 812 L540 892", 22); for (const s of [-1, 1]) for (const q of [60, 122]) ridge(g, `M${540 + s * q * 0.9} 892 C${540 + s * q} 866 ${540 + s * q * 1.16} 848 ${540 + s * q * 1.3} 836`, 14); }, 8); d.line("M540 824 L540 890", 5); d.ink(hatch(6, (i) => [770 + i * 5, 800 + i * 15, 704 - (i % 2) * 14, 808 + i * 15], 11)); },
      shoulders(d) { pauldron(d, 176, 884, 12, 2.5, 10); pauldron(d, 850, 876, -12, 2.5, 10); },
    },
  },
  "long-mantle": {
    room: 74, aside: 62, frame: ["back", -46, 270, 504, 866],
    front: {
      behind(d) {
        d.shape(INSIDE, CREAM, 5);
        d.clip(INSIDE, () => { d.ink(join(wedge(106, 874, 118, 700, 150, 560, 26, 0.3), wedge(232, 876, 226, 740, 234, 600, 34, 0.4), wedge(352, 880, 346, 720, 324, 560, 26, 0.3), wedge(420, 884, 404, 700, 362, 480, 12, 0.3), wedge(60, 880, 84, 700, 128, 500, 9, 0.3))); });
        const edge = "M348 322 C410 470 468 690 494 860 C482 865 468 869 452 872 C440 720 404 520 344 400Z"; d.ink(edge); folds(d, [[392, 470, 446, 660, 468, 850, 8]], 1);
      },
      cloak(d) {
        // The left side hangs to the ground, and its edge is turned back.
        const p = "M118 316 C72 372 16 560 -30 862 C-2 871 30 876 62 878 C78 740 104 560 156 404 L158 326Z"; d.erase("M-10 560 L116 560 L116 676 L-10 676Z"); d.line(p, 16, CREAM); d.ink(p); d.line(p, 5);
        folds(d, [[86, 430, 34, 640, 10, 840, 8, 0.6]], 1);
        const turned = "M158 330 C160 400 150 440 142 480 C112 590 92 730 84 876 L60 878 C76 740 102 560 148 420Z"; d.shape(turned, CREAM, 4); d.ink(hatch(13, (i) => [71 + i * 5.4, 862 - i * 30, 85 + i * 4.8, 850 - i * 30], 4));
      },
      strap(d) { chain(d, [156, 352, 196, 392, 276, 392, 316, 348], 8, 2.6); clasp(d, 150, 346, 15, 3.6); clasp(d, 322, 342, 14, 3.6); },
    },
    back: {
      cloak(d) {
        const p = "M104 290 C66 420 8 640 -16 806 C40 828 122 836 226 834 C332 836 414 828 470 806 C444 640 402 420 360 290Z"; d.erase("M-60 300 L530 300 L530 832 L-60 832Z"); d.shape("M-16 806 C40 828 122 836 226 834 C332 836 414 828 470 806 L474 820 C414 844 332 852 226 850 C122 852 40 844 -20 820Z", CREAM, 4.5); d.ink(p); d.line(p, 5);
        d.clip(p, () => folds(d, [[120, 400, 60, 620, 28, 812, 11], [158, 470, 122, 650, 104, 824, 9], [336, 470, 362, 650, 376, 822, 9], [352, 380, 420, 600, 446, 806, 12], [212, 740, 208, 790, 206, 830, 6, 0.7], [282, 720, 292, 780, 296, 830, 6, 0.7]], 1));
        d.metal(along([-11, 790, 92, 822, 362, 822, 464, 790], -2.4, 2.4), "silver", null, 2); wingedNib(d, 240, 520, 118, 4);
      },
    },
    face: {
      cloak(d) { for (const [p, h] of [["M244 772 C196 800 140 830 92 892 L300 892 C312 850 330 816 372 796Z", (i) => [120 + i * 24, 890 - i * 12, 152 + i * 22, 850 - i * 9]], ["M800 752 C850 780 900 820 934 892 L760 892 C752 850 740 810 706 790Z", (i) => [908 - i * 18, 880 - i * 14, 874 - i * 18, 850 - i * 10]]]) { d.shape(p, CREAM, 10); d.clip(p, () => d.ink(hatch(7, h, 11))); } },
      strap(d) { chain(d, [330, 838, 430, 896, 640, 896, 742, 826], 20, 6); clasp(d, 318, 826, 38, 8); clasp(d, 756, 814, 38, 8); },
    },
  },
  "pennon-pen": {
    above: 78, room: 74, frame: ["front", 384, -84, 646, 396],
    loose: { front: { slot: "pen", sort: "swing", x: 446, y: 214, box: [-12, -44, 204, 92], turn: 0, draw: (d) => pennon(d) } },
    front: { pen(d, look, live) {
      if (!live) d.at(446, 214, 0, 1, () => pennon(d));
      d.line("M446 300 C470 290 486 296 488 312", 5); d.at(488, 312, 0, 0.72, () => lantern(d, "silver"));
      const nib = "M435 -68 C452 -24 470 30 468 84 C466 118 456 142 450 160 L420 160 C414 142 404 118 402 84 C400 30 418 -24 435 -68Z"; d.line(nib, 15, CREAM);
      d.metal(nib, "silver", (g) => { ridge(g, nib, 6); groove(g, "M424 150 C412 120 424 112 416 92 C408 76 420 66 416 46 C414 30 424 20 424 4 M446 150 C458 120 446 112 454 92 C462 76 450 66 454 46 C456 30 446 20 446 4", 2.6, 34); for (const [x, y] of [[411, 108], [424, 80], [411, 56], [422, 30], [459, 108], [446, 80], [459, 56], [448, 30]]) boss(g, x, y, 4); }, 5);
      d.line("M424 150 C412 120 424 112 416 92 C408 76 420 66 416 46 C414 30 424 20 424 4 M446 150 C458 120 446 112 454 92 C462 76 450 66 454 46 C456 30 446 20 446 4", 1.5); d.line("M435 -60 L435 100", 3); d.ink(circle(435, 106, 7)); d.clip(nib, () => d.ink(hatch(8, (i) => [472, 60 + i * 11, 458 - i, 63 + i * 11], 5)));
      d.metal("M412 160 L458 160 L456 184 L414 184Z", "silver", (g) => { ridge(g, "M412 166 L458 166", 6); ridge(g, "M413 179 L457 179", 6); }, 4);
      for (const y of [214, 282]) d.metal(poly(411, y - 5, 450, y - 5, 450, y + 5, 411, y + 5), "silver", (g) => ridge(g, `M411 ${y} L450 ${y}`, 7), 2.6);
      d.metal("M411 842 L448 842 L440 896 L420 896Z", "silver", (g) => { ridge(g, "M410 849 L449 849", 8); ridge(g, "M430 858 L430 894", 6); }, 4);
    } },
  },
  "two-tailed-scarf": {
    tint: { color: RED }, frame: ["back", 10, 212, 380, 700],
    front: { scarf(d) { tail(d, [138, 306, 96, 318, 44, 372, -24, 352], 15, 4, 0.8); tail(d, [134, 316, 100, 352, 84, 420, 16, 452], 16, 4, 0.8); } },
    back: { scarf(d) { tail(d, [126, 276, 168, 380, 96, 470, 142, 640], 17, 4.5, 1); tail(d, [110, 276, 92, 380, 30, 440, 62, 610], 17, 4.5, 1); } },
    face: { scarf(d) { tail(d, [246, 640, 160, 560, 56, 650, -94, 566], 46, 10, 1.8); tail(d, [248, 716, 166, 720, 70, 836, -84, 782], 48, 10, 1.8); } },
  },
  "silver-greaves": {
    frame: ["front", 14, 600, 424, 896],
    front: { legs(d) { greave(d, 174, -11, "silver", wingedKnee); greave(d, 292, 11, "silver", wingedKnee); sabaton(d, 146, -1, 122); sabaton(d, 322, 1, 92); }, hand(d) { glove(d, 434, 408, 4, 0.98, "silver"); } },
    back: { legs(d) { for (const [x, l] of [[164, -12], [288, 12]]) { for (const y of [662, 742]) { d.line(`M${x - 40 + l * 0.6} ${y} L${x + 40 + l * 0.6} ${y}`, 15); d.line(`M${x - 40 + l * 0.6} ${y} L${x + 40 + l * 0.6} ${y}`, 2, CREAM); } for (const s of [-1, 1]) { const q = `M${x + s * 46} 628 C${x + s * 30} 640 ${x + s * 30} 740 ${x + l + s * 26} 790 L${x + l + s * 40} 780 C${x + s * 50} 730 ${x + s * 52} 680 ${x + s * 46} 628Z`; d.metal(q, "silver", (g) => ridge(g, q, 6), 3.6); } } }, hand(d, look) { if (!LONG.has(look.cloak?.id)) glove(d, 41, 584, 186, 0.96, "silver"); } },
  },
};
