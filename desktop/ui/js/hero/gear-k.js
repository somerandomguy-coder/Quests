// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU } from "./ink.js";
import { circle, join, move, wedge, groove, ridge, high } from "./brush.js";
import { INSIDE } from "./gear-c.js";
import { gold, wire, track } from "./gear-f.js";
import { dayWings, HIGH, BIG } from "./gear-l.js";

const SPARK = "M0 -1 C.1 -.3 .3 -.1 1 0 C.3 .1 .1 .3 0 1 C-.1 .3 -.3 .1 -1 0 C-.3 -.1 -.1 -.3 0 -1Z";
/** A star with four points that gives light. */
function light(d, x, y, r, t) {
  d.glow((g) => { const a = g.createRadialGradient(x, y, 0, x, y, r * 2.1); a.addColorStop(0, "#fff0c4c0"); a.addColorStop(0.4, "#ffe6a850"); a.addColorStop(1, "#ffe6a800"); g.fillStyle = a; g.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4); });
  const p = move(SPARK, x, y, 0, r); d.line(p, t * 3.6, CREAM); d.metal(p, "daylight", (g) => ridge(g, p, r * 0.22), t);
}

// ---------- A hood of dark metal, and seven lights ----------
/** Where the seven stand, and how large they are. */
const crown = () => [-3, -2, -1, 0, 1, 2, 3].map((i) => { const a = (i * 25 * Math.PI) / 180; return [Math.sin(a) * 172, (i === 0 ? -14 : 4) - Math.cos(a) * 208 + (i % 2 ? -6 : 4), i === 0 ? 38 : Math.abs(i) === 2 ? 26 : 19]; });
function sevenLights(d, { cx, cy, size, turn = 0, t = 5, backside = false }) {
  d.at(cx, cy, turn, size, () => {
    const T = t / size, hood = backside
      ? "M-122 128 C-136 20 -130 -66 -84 -108 C-52 -134 -20 -142 4 -156 C22 -158 36 -150 48 -138 C96 -112 132 -62 122 20 C126 60 124 100 118 130 C60 152 -60 152 -122 128Z"
      : "M-124 92 C-138 20 -132 -62 -84 -106 C-52 -134 -20 -142 4 -156 C22 -158 36 -150 48 -138 C96 -112 132 -62 124 12 C126 48 122 72 116 92 C104 102 94 106 82 106 C98 70 102 34 90 4 C58 -20 -58 -20 -90 4 C-102 34 -98 70 -82 106 C-98 106 -112 102 -124 92Z";
    d.line(hood, T * 3.4, CREAM); const folds = backside ? [["M0 -150 C-44 -60 -60 40 -54 140", 15], ["M6 -150 C46 -60 64 40 58 140", 15], ["M2 -150 C0 -60 2 40 2 144", 13]] : [["M2 -152 C-50 -110 -96 -60 -112 60", 17], ["M8 -152 C60 -112 98 -60 110 60", 17], ["M4 -152 C-10 -110 -14 -70 -12 -20", 13], ["M12 -148 C40 -110 52 -70 50 -16", 11]];
    d.metal(hood, "star", (g) => { ridge(g, hood, 8); for (const [f, w] of folds) ridge(g, f, w); }, T); d.clip(hood, () => d.ink(join(wedge(4, -150, -40, -100, -56, backside ? 110 : -30, T * 1.5, 0.6), wedge(14, -148, 66, -96, 78, backside ? 100 : -26, T * 1.5, 0.6), wedge(-96, -70, -124, -20, -116, 60, T * 1.3, 0.6))));
    const edge = backside ? "M-119 120 C-60 142 60 142 116 122" : "M-86 102 C-102 68 -106 34 -93 7 C-60 -17 60 -17 93 7 C106 34 102 68 86 102"; d.line(edge, 5 + T * 1.5); wire(d, edge, 5, "silver");
    d.clip(hood, () => { for (const [x, y, r] of crown()) d.soft(x * 0.72, y * 0.72, r * 1.8, "#b4c6ff", 0.27); });
    // Seven lights over it. They touch nothing, and only a hair joins them.
    const all = crown(); d.bare(all.slice(0, -1).map(([x, y], i) => `M${x} ${y} L${all[i + 1][0]} ${all[i + 1][1]}`).join(" "));
    const hair = `M${all.map(([x, y]) => `${x} ${y}`).join(" L")}`; d.line(hair, T * 1.5, CREAM); d.line(hair, T * 0.5); for (const [x, y, r] of all) light(d, x, y, r, T * 0.9);
  });
}

// ---------- Wings of a thousand pens ----------
/** One feather: a quill, and its nib is silver. Its root is at (x, y) and it points down; `out` turns it outwards. */
function quill(d, x, y, out, long, wide, t) {
  d.at(x, y, -out, long / 100, () => {
    const s = 100 / long, T = t * s, W = wide * s, n = Math.min(1.5, 36 * s / 17), vane = `M0 1 C${W * 0.9} 7 ${W * 1.2} 28 ${W} 52 C${W * 0.9} 66 ${W * 0.62} 78 2.4 84 L-2.4 84 C${-W * 0.5} 77 ${-W * 0.78} 62 ${-W * 0.84} 46 C${-W * 0.9} 26 ${-W * 0.6} 7 0 1Z`, barbs = Array.from({ length: 7 }, (_, i) => { const y0 = 14 + i * 9.4; return `M0 ${y0} C${W * 0.5} ${y0 + 3} ${W * 0.8} ${y0 + 7} ${W} ${y0 + 13} M0 ${y0 + 4} C${-W * 0.4} ${y0 + 7} ${-W * 0.64} ${y0 + 10} ${-W * 0.8} ${y0 + 15}`; }).join(" ");
    d.metal(vane, "star", (g) => { ridge(g, vane, W * 0.5); groove(g, barbs, T * 1.3, 62); }, T); d.clip(vane, () => d.line(barbs, T * 0.42, d.tint ? "#9a6c24" : "#4b5a92"));
    const rim = `M0 1 C${W * 0.9} 7 ${W * 1.2} 28 ${W} 52 C${W * 0.9} 66 ${W * 0.62} 78 2.4 84`; d.clip(vane, () => wire(d, rim, T * 1.3, "silver")); wire(d, "M0 3 L0 84", T * 1.3, "silver");
    const nib = move("M-2.6 0 C-5.4 5 -4 10 0 18 C4 10 5.4 5 2.6 0Z", 0, 82, 0, n); d.metal(nib, "silver", (g) => ridge(g, nib, 1.6 * n), T); d.line(`M0 ${82 + 7 * n} L0 ${82 + 16 * n}`, T * 0.6); d.ink(circle(0, 82 + 6.4 * n, 1.05 * n));
  });
}
/** The right wing. `arm`: from the shoulder to the tip. Each row hangs from it, the longest one at the back. */
function* wing(d, arm, rows, t) {
  const way = track(arm); for (const { n, from, to, long, wide, fan } of rows) for (let i = 0; i < n; i++) { if (i % 4 === 3) yield; const q = from + ((to - from) * i) / (n - 1), [x, y] = way.at(way.long * q); quill(d, x, y, fan(q), long(q) * (1 + 0.025 * Math.sin(i * 2.7)), wide, t); }
  const bone = new Path2D(); for (let i = 0; i <= 40; i++) bone.lineTo(...way.at((way.long * i) / 40)); d.line(bone, t * 6).line(bone, t * 4.4, "#1a2038"); wire(d, bone, t * 2.2, "silver");
}
function* both(d, x, make) { for (const m of [1, -1]) { d.push(x, 0, 0, m, 1); yield* make(); d.pop(); yield; } }
const SLIM = [[56, 376], [140, 250], [204, 78], [188, -78], [128, -152]], HANG = (k) => (q) => k * (450 + 70 * q + 560 * q * (1 - q)), LEAN = (q) => -7 + 15 * q ** 1.4;
const ROWS = [{ n: 16, from: 0, to: 1, long: HANG(1), wide: 24, fan: LEAN }, { n: 14, from: 0.02, to: 0.97, long: HANG(0.62), wide: 23, fan: (q) => LEAN(q) + 2 }, { n: 12, from: 0, to: 0.95, long: HANG(0.33), wide: 21, fan: (q) => LEAN(q) + 5 }];
const OPEN = [[120, 260], [262, -150], [392, -470], [470, -560], [520, -500]], FAR = (k) => (q) => k * (700 + 260 * q * (1 - q) * 2 - 60 * q), WIDEN = (q) => 3 + 4 * q;
const SPREAD = [{ n: 16, from: 0, to: 1, long: FAR(1), wide: 40, fan: WIDEN }, { n: 14, from: 0.02, to: 0.98, long: FAR(0.62), wide: 39, fan: (q) => WIDEN(q) + 3 }, { n: 12, from: 0, to: 0.97, long: FAR(0.32), wide: 36, fan: (q) => WIDEN(q) + 7 }];

// ---------- A mantle that is the night ----------
const HOLE = "M-10 556 L117 556 L117 680 L-10 680Z";
/** By day it's the sky of a morning: light that runs down in folds, and small clouds of it along the hem. */
const morning = (g, t) => { for (let i = 0; i < 27; i++) { const a = ((i - 13) * 4.6 * Math.PI) / 180, x = 229 + Math.sin(a) * 40, l = i % 2 ? 660 : 620; const ray = wedge(x, 330, 229 + Math.sin(a) * l * 0.5, 330 + Math.cos(a) * l * 0.5, 229 + Math.sin(a) * l, 290 + Math.cos(a) * l * 0.9, t * (i % 2 ? 2.2 : 3.6), 0.3); g.fillStyle = high(i % 2 ? 196 : 244); g.fill(ray); groove(g, ray, t * 0.5, 60); } };
const folds = (d, t) => d.line(join(Array.from({ length: 14 }, (_, i) => { const a = ((i - 6.5) * 9.2 * Math.PI) / 180, x = 229 + Math.sin(a) * 40, l = 640; return `M${x + Math.sin(a) * 60} ${390} L${229 + Math.sin(a) * l} ${290 + Math.cos(a) * l * 0.9}`; })), t * 0.3, "#c79a48");
const night = (d, p, t) => { d.line(p, t * 3.2, CREAM); d.metal(p, "star", (g) => { if (d.tint && t < 7) morning(g, t); ridge(g, p, t * 2); }, t); if (d.tint && t < 7) d.clip(p, () => folds(d, t)); };
/** Some of the sky's own stars, and a few hairs between them. */
const few = (d, list, size, t) => { const all = join(list.map(([x, y], i) => move(SPARK, x, y, 0, size * (i % 3 ? 0.7 : 1.2)))); d.line(`M${list.map(([x, y]) => `${x} ${y}`).join(" L")}`, t, d.tint ? "#b07d2c" : "#8e9bd0"); if (d.tint) d.line(all, t * 2.4, "#7a5216"); d.ink(all, "#fff6dc"); };

// ---------- The signs on the wheel ----------
/** One for every stage so far, in a box from -1 to 1. `line`: drawn as a line. */
export const SIGNS = [
  "M-.8 .7 C-1 -.6 -.5 -1 0 -1 C.5 -1 1 -.6 .8 .7 L.45 .7 C.6 0 .4 -.3 0 -.3 C-.4 -.3 -.6 0 -.45 .7Z", "M0 -.8 L1 .5 C.4 .8 -.4 .8 -1 .5Z", { line: "M.85 0 A.85 .85 0 1 1 .84 -.01 M.42 0 A.42 .42 0 1 1 .41 -.01 M0 -.1 L0 .1" }, "M-.5 .9 C-.2 .2 -.6 -.5 .1 -1 C.9 -.8 .8 0 .1 .3 C-.1 .4 -.2 .6 -.3 .95Z",
  { line: "M0 .9 L0 .2 M0 .3 C-.5 .1 -.8 -.3 -.8 -.9 M-.66 -.2 L-.2 -.6 M0 .3 C.5 .1 .8 -.3 .8 -.9 M.66 -.2 L.2 -.6" }, "M-.25 .5 C-1 .4 -1.1 -.5 -.8 -1 C-.7 -.4 -.5 -.1 0 -.1 C.5 -.1 .7 -.4 .8 -1 C1.1 -.5 1 .4 .25 .5Z", "M-.95 -.45 C-.8 .5 -.3 .8 0 .8 C.3 .8 .8 .5 .95 -.45 C.6 .2 .3 .3 0 .3 C-.3 .3 -.6 .2 -.95 -.45Z", { line: "M-.8 .7 C-.2 1 .4 .6 0 .1 C-.35 -.3 -.3 -.85 .3 -.85 C.6 -.85 .7 -.6 .95 -.55 M.3 -.85 L.1 -1.05" },
  { line: "M.75 .1 C.75 -.8 -.75 -.8 -.7 .05 C-.66 .7 .4 .65 .36 .05 C.33 -.36 -.3 -.34 -.26 .04 M.75 .1 C1.05 .2 1 .6 .6 .62" }, "M-.95 -.7 C0 -1 .8 -.6 .9 .85 C.62 .5 .5 .4 .3 .52 C.2 .2 0 .1 -.2 .2 C-.3 -.1 -.6 -.2 -.95 -.7Z",
];

export const K = {
  "seven-lights": {
    above: 100, frame: ["front", 40, -98, 424, 262],
    front: { head(d) { sevenLights(d, { cx: 232, cy: 150, size: 1, t: 4.6 }); } },
    back: { head(d) { sevenLights(d, { cx: 225, cy: 118, size: 1.02, t: 4.6, backside: true }); } },
    face: { head(d) { sevenLights(d, { cx: 520, cy: 276, size: 2.72, turn: -3, t: 10 }); } },
  },
  "pen-wings": {
    above: 158, room: 96, beyond: 66, overHead: true, frame: ["back", -14, -196, 466, 812],
    front: { light0(d) { if (d.tint) return dayWings(d, 232, HIGH); return both(d, 232, () => wing(d, SLIM, ROWS, 3.2)); } },
    back: { back(d) { if (d.tint) return dayWings(d, 226, HIGH); return both(d, 226, function* () { d.push(-22, -28, 0, 0.97); yield* wing(d, SLIM, ROWS, 3.2); d.pop(); }); } },
    face: { beside(d) { if (d.tint) return dayWings(d, 500, BIG); return both(d, 500, () => wing(d, OPEN, SPREAD, 6)); } },
  },
  "night-mantle": {
    bare: true, room: 74, aside: 62, frame: ["back", -46, 262, 504, 850],
    front: {
      behind(d) { night(d, INSIDE, 5); few(d, [[300, 700], [338, 742], [330, 800], [378, 822], [420, 776]], 9, 1.6); wire(d, "M-26 858 C40 874 130 878 236 866 C330 880 420 876 490 856", 5, "silver"); },
      cloak(d) { const p = "M118 316 C72 372 16 560 -30 862 C-2 871 30 876 62 878 C78 740 104 560 156 404 L158 326Z"; d.clip(INSIDE, () => d.erase(HOLE)); d.clip(HOLE, () => d.metal(INSIDE, "star", d.tint ? (g) => morning(g, 5) : null, 0)); if (d.tint) d.clip(INSIDE, () => d.clip(HOLE, () => folds(d, 5))); d.line("M116 556 L116 678", 4); night(d, p, 5); few(d, [[92, 470], [70, 560], [30, 640], [44, 730], [10, 800]], 10, 1.8); wire(d, "M-26 857 C0 866 32 871 60 872", 6, "silver"); wire(d, "M153 330 C152 402 104 560 66 866", 4, "silver"); },
      strap(d) { for (const [x, y, r] of [[150, 346, 15], [322, 342, 14]]) light(d, x, y, r * 1.5, 3); d.line("M164 352 C200 386 272 386 308 348", 4).line("M164 352 C200 386 272 386 308 348", 1.6, CREAM); },
    },
    back: {
      cloak(d) { const p = "M104 290 C66 420 8 640 -16 806 C40 828 122 836 226 834 C332 836 414 828 470 806 C444 640 402 420 360 290Z"; d.erase("M-60 300 L530 300 L530 832 L-60 832Z"); night(d, p, 5); few(d, [[130, 420], [96, 520], [150, 590], [110, 690], [60, 740]], 11, 1.8); few(d, [[330, 400], [372, 490], [330, 560], [366, 660], [412, 740]], 11, 1.8); wire(d, "M-11 800 C40 821 122 829 226 827 C332 829 414 821 465 800", 6, "silver"); },
    },
    face: { cloak(d) { for (const [p, e] of [["M250 764 C196 796 136 832 84 904 L306 904 C316 856 334 820 376 798Z", "M372 802 C334 822 318 856 308 900"], ["M800 748 C856 780 908 822 946 904 L756 904 C748 856 736 814 704 790Z", "M708 794 C738 818 748 858 757 900"]]) { night(d, p, 9); wire(d, e, 8, "silver"); } few(d, [[140, 850], [206, 826], [250, 860]], 17, 3); few(d, [[800, 812], [850, 850], [900, 872]], 17, 3); } },
  },
};
