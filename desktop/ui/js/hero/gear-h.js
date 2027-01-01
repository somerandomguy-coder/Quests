// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { RED, P, circle, poly, join, move, wedge, hatch, groove, ridge, boss } from "./brush.js";
import { cubic, LONG } from "./gear-b.js";
import { gold, wire } from "./gear-f.js";

const DEEP = "#2c4653", MIST = "#8fa6b0";
const pair = (d, f) => { f(1); const all = [d.I, d.M, d.K]; for (const g of all) { g.save(); g.scale(-1, 1); } f(-1); for (const g of all) g.restore(); };

// ---------- An edge like the crests of waves ----------
/** Teeth of water along a curve, and all of them lean forwards. `h`: how far they reach out. Gives the points for a path, and a small curl for each. */
function crests(way, n, h, side = 1) {
  const f = cubic(way); let line = "", foam = ""; for (let i = 0; i < n; i++) {
    const [x, y, nx, ny] = f(i / n), [X, Y] = f((i + 1) / n), L = Math.hypot(X - x, Y - y), tx = (X - x) / L, ty = (Y - y) / L, k = h * (i % 2 ? 0.8 : 1), at = (u, v) => `${(x + tx * L * u + nx * k * v * side).toFixed(1)} ${(y + ty * L * u + ny * k * v * side).toFixed(1)}`;
    line += ` C${at(0.02, 0.5)} ${at(0.24, 1.02)} ${at(0.86, 1)} C${at(0.62, 0.86)} ${at(0.6, 0.34)} ${at(1, 0)}`;
    foam += `M${at(0.2, 0.36)} C${at(0.3, 0.72)} ${at(0.52, 0.72)} ${at(0.52, 0.46)} C${at(0.5, 0.28)} ${at(0.34, 0.32)} ${at(0.38, 0.48)} `;
  }
  return { line, foam, start: f(0), end: f(1) };
}
/** A strip of foam along such an edge: cream, with a thread of silver where it begins. */
function foamEdge(d, shape, way, n, h, side, t, deep) {
  const c = crests(way, n, h, side), f = cubic(way), inner = (q) => { const p = new Path2D(); for (let i = 0; i <= 20; i++) { const [x, y, nx, ny] = f(i / 20); p.lineTo(x - nx * q * side, y - ny * q * side); } return p; };
  d.clip(shape, () => { d.line(inner(0), deep * 2, CREAM); d.line(inner(deep), t * 2.6); wire(d, inner(deep), t * 1.5, "silver"); d.line(c.foam, t * 0.8); });
}
/** Small round scales in rows: silver, and blue-grey at the lower edge. `rows`: [y, left, right, half width, turn at the left, turn at the right]. */
function fishScales(d, shape, rows, t) {
  const one = P("M-1 -.5 C-1.06 .4 -.68 1 0 1 C.68 1 1.06 .4 1 -.5Z"), shade = P("M-.98 .02 C-.9 .66 -.56 1 0 1 C.56 1 .9 .66 .98 .02 C.78 .5 .46 .66 0 .66 C-.46 .66 -.78 .5 -.98 .02Z");
  d.clip(shape, () => [...rows].reverse().forEach(([y, l, r, s, a = 0, b = 0, sag = 0], i) => {
    const n = Math.max(1, Math.round((r - l) / (s * 1.8))), odd = (rows.length - i) % 2 ? 0.5 : 0, list = [[], []]; for (let k = -1; k <= n; k++) { const u = (k + 0.5 + odd) / n, x = l + (r - l) * u; list[(k + 2) % 2].push([x, y + sag * 4 * u * (1 - u), a + (b - a) * u]); }
    for (const some of list) { if (!some.length) continue; const all = (p, q = 1) => join(...[some.map(([x, Y, turn]) => move(p, x, Y, turn, s * q))]), p = all(one); d.metal(p, "silver", (g) => { ridge(g, p, s * 0.3); for (const [x, Y] of some) boss(g, x, Y + s * 0.2, s * 0.5); }, t); d.ink(all(shade), MIST); d.line(p, t); }
  }));
}
const rowsOf = (top, foot, s, edge) => { const out = []; for (let y = top; y < foot; y += s * 1.06) out.push([y, ...edge((y - top) / (foot - top))].flat()); return out; };

// ---------- A helmet with the moon on it ----------
/** Drawn around (cx, cy), the middle of the brow. The head is 232 wide. */
function moonHelmet(d, { cx, cy, size, turn = 0, t = 5, backside = false }) {
  d.at(cx, cy, turn, size, () => {
    const T = t / size, moon = "M-196 -172 C-192 -62 -96 -4 0 -4 C96 -4 192 -62 196 -172 C168 -104 92 -66 0 -66 C-92 -66 -168 -104 -196 -172Z";
    const crescent = () => { d.line(moon, T * 3.4, CREAM); d.metal(moon, "gold", (g) => { ridge(g, moon, 15); ridge(g, moon, 6); }, T); d.line("M-184 -142 C-160 -60 -84 -16 0 -16 C84 -16 160 -60 184 -142", T * 0.5); d.ink(wedge(-170, -116, -140, -58, -74, -34, T * 1.2, 0.5), CREAM); };
    // Five bands for the neck. They stand out to both sides, the lowest one furthest.
    const guard = () => pair(d, () => { for (let i = 4; i >= 0; i--) { const y = -6 + i * 19, out = 138 + i * 15, p = `M84 ${y - 8} C108 ${y - 6} ${out - 22} ${y} ${out} ${y + 21} C${out + 7} ${y + 29} ${out + 6} ${y + 40} ${out - 4} ${y + 42} C${out - 24} ${y + 24} 112 ${y + 18} 84 ${y + 16}Z`; d.line(p, T * 3.2, CREAM); d.metal(p, "silver", (g) => { ridge(g, p, 6); groove(g, `M88 ${y + 6} C112 ${y + 8} ${out - 20} ${y + 14} ${out - 4} ${y + 32}`, 3, 40); }, T * 0.9); d.line(Array.from({ length: 5 }, (_, k) => { const u = (k + 0.7) / 5.4, x = 92 + (out - 96) * u, Y = y + 2 + u * u * 20; return `M${x - 2.6} ${Y + 1} L${x + 2.6} ${Y + 8} M${x + 2.6} ${Y + 1} L${x - 2.6} ${Y + 8}`; }).join(" "), T * 0.62, DEEP); } });
    if (backside) crescent(); else guard();
    const foot = backside ? 46 : 6, dome = `M-118 ${foot} C-130 -74 -74 -134 0 -134 C74 -134 130 -74 118 ${foot} C72 ${foot - 18 + (backside ? 44 : 0)} -72 ${foot - 18 + (backside ? 44 : 0)} -118 ${foot}Z`, n = 15, rib = (i) => { const u = (i / n) * 2 - 1, x = 118 * Math.sin((u * Math.PI) / 2); return `M${x * 0.1} -132 C${x * 0.66} -124 ${x * 1.06} -74 ${x} ${foot + 6 + (backside ? 26 : -12) * (1 - u * u)}`; };
    d.line(dome, T * 3.4, CREAM); d.metal(dome, "silver", (g) => { ridge(g, dome, 8); for (let i = 1; i < n; i++) { ridge(g, rib(i), 8); } for (let i = 0; i < n; i++) groove(g, rib(i + 0.5), 4, 46); }, T); d.clip(dome, () => { d.line(Array.from({ length: n }, (_, i) => rib(i + 0.5)).join(" "), T * 0.5); d.ink(hatch(9, (i) => [124, -70 + i * 9, 100 - (i % 3) * 7, -66 + i * 9], T * 1.1)); }); d.ink(wedge(-98, -28, -102, -76, -58, -112, T * 1.2, 0.5), CREAM);
    const cap = Array.from({ length: 9 }, (_, i) => { const a = Math.PI + (i / 8) * Math.PI; return circle(Math.cos(a) * 21, -128 + Math.sin(a) * 7, 7.6); }); for (const p of cap) gold(d, p, { round: 4, line: T * 0.7 }); gold(d, "M-15 -130 C-15 -146 -6 -152 0 -164 C6 -152 15 -146 15 -130 C8 -124 -8 -124 -15 -130Z", { round: 4, line: T * 0.9 });
    if (backside) { for (let i = 4; i >= 0; i--) { const y = 46 + i * 17, w = 117 + i * 14, p = `M${-w} ${y - 6} C${-w * 0.5} ${y + 22} ${w * 0.5} ${y + 22} ${w} ${y - 6} C${w + 8} ${y} ${w + 12} ${y + 10} ${w + 10} ${y + 18} C${w * 0.5} ${y + 44} ${-w * 0.5} ${y + 44} ${-w - 10} ${y + 18} C${-w - 12} ${y + 10} ${-w - 8} ${y} ${-w} ${y - 6}Z`; d.metal(p, "silver", (g) => { ridge(g, p, 6); }, T * 0.9); d.line(Array.from({ length: 13 }, (_, k) => { const u = (k + 0.5) / 13, x = -w + 2 * w * u, Y = y + 2 + 4 * u * (1 - u) * 21; return `M${x - 3} ${Y} L${x + 3} ${Y + 8} M${x + 3} ${Y} L${x - 3} ${Y + 8}`; }).join(" "), T * 0.62, DEEP); } return; }
    // The brim: a short curved peak with a line of gold, and waves under it.
    const brim = "M-124 6 C-70 -24 70 -24 124 6 C128 16 126 26 119 33 C66 6 -66 6 -119 33 C-126 26 -128 16 -124 6Z"; d.line(brim, T * 3, CREAM); d.shape(brim, DEEP, T); d.clip(brim, () => { for (let i = 0; i < 9; i++) { const x = -104 + i * 26, y = 10 - 16 * (1 - ((x + 4) / 120) ** 2) + 6; for (const q of [11, 7, 3.2]) d.line(circle(x, y + 8, q), T * 0.56, CREAM); } }); wire(d, "M-118 31 C-66 5 66 5 118 31", 5); wire(d, "M-122 7 C-70 -21 70 -21 122 7", 4);
    crescent(); const c = circle(0, -34, 17); gold(d, c, { round: 7, line: T * 0.9, top: 226 }); d.shape(circle(0, -34, 9), DEEP, T * 0.6); d.ink(circle(-3, -37, 2.6), CREAM);
  });
}

// ---------- A coat of scales in the wind ----------
const CHEST = "M196 336 C168 362 146 410 140 468 L134 524 L342 524 L336 468 C330 410 308 362 284 336 C256 346 224 346 196 336Z";
/** The skirt, blown out to both sides: [where it begins, which way, how far]. */
const SIDES = [[238, 1, 0.94], [232, -1, 1]];
function skirt(d, t) {
  for (const [x, s, reach] of SIDES) { const all = [d.I, d.M, d.K]; for (const g of all) { g.save(); g.translate(x, 0); g.scale(s, 1); }
    const hem = [10, 738, 110 * reach, 742, 214 * reach, 722, 306 * reach, 620], c = crests(hem, 8, 22, -1), p = P(`M10 738${c.line} C${216 * reach} 606 126 574 106 516 L-4 516Z`);
    d.line(p, t * 3.4, CREAM); d.outline(p, t).ink(p, DEEP);
    fishScales(d, p, rowsOf(526, 764, 11.5, (v) => { const w = 118 + (306 * reach - 80) * Math.min(1, v * 1.35) ** 1.5; return [-14 + v * 16, w + 20, 11.5, 0, -14 - 40 * v, -30 * v]; }), t * 0.5);
    d.clip(p, () => { d.ink(join(wedge(30, 540, 40, 640, 38, 736, 6, 0.6), wedge(62, 548, 100, 650, 122, 726, 7, 0.6), wedge(92, 556, 170, 650, 224, 690, 6, 0.6))); }); foamEdge(d, p, hem, 8, 22, -1, t, 11); d.line(p, t); wire(d, "M2 524 L14 738", 5, "silver"); for (const g of all) g.restore(); }
}
/** Three short rows over the shoulder, each with an edge of water. Its middle is (0, 0), for the left side. */
function pauldron(d, x, y, turn, size, wide) {
  const t = wide / size; d.at(x, y, turn, size, () => { for (let i = 2; i >= 0; i--) { const y0 = -26 + i * 27, w = 44 + i * 7, way = [-w, y0 + 34, -w * 0.4, y0 + 52, w * 0.4, y0 + 52, w, y0 + 34], c = crests(way, 5, 13, -1), p = P(`M${-w} ${y0 + 34}${c.line} C${w + 2} ${y0 + 14} ${w - 4} ${y0 - 6} ${w * 0.7} ${y0 - 20} C${w * 0.3} ${y0 - 34} ${-w * 0.3} ${y0 - 34} ${-w * 0.7} ${y0 - 20} C${-w + 4} ${y0 - 6} ${-w - 2} ${y0 + 14} ${-w} ${y0 + 34}Z`); d.line(p, t * 3, CREAM); d.outline(p, t).ink(p, DEEP);
    fishScales(d, p, rowsOf(y0 - 30, y0 + 48, 10.5, () => [-w - 4, w + 4, 10.5, 0, 0, 12]), t * 0.5); foamEdge(d, p, way, 5, 13, -1, t * 0.9, 5); d.line(p, t); }
    d.metal(circle(0, -44, 11), "silver", (g) => boss(g, 0, -44, 11), t * 0.8); });
}

export const H = {
  "water-moon": {
    above: 44, frame: ["front", 20, -44, 444, 282],
    front: { head(d) { moonHelmet(d, { cx: 232, cy: 150, size: 1, t: 4.6 }); } },
    back: { head(d) { moonHelmet(d, { cx: 225, cy: 110, size: 1.02, t: 4.6, backside: true }); } },
    face: { head(d) { moonHelmet(d, { cx: 520, cy: 276, size: 2.72, turn: -3, t: 10 }); } },
  },
  "fish-coat": {
    room: 74, frame: ["front", -84, 300, 544, 776],
    front: {
      body(d) {
        d.line(CHEST, 12, CREAM); d.outline(CHEST, 4).ink(CHEST, DEEP); fishScales(d, CHEST, rowsOf(352, 530, 10.5, (v) => [136 + 20 * (1 - v), 344 - 20 * (1 - v), 10.5, 0, 0, 10]), 2); d.clip(CHEST, () => d.ink(hatch(9, (i) => [344, 392 + i * 13, 320 - (i % 3) * 6, 396 + i * 13], 5))); d.line(CHEST, 4);
        // It closes in front with three cords, and a high collar like a wave.
        wire(d, "M238 346 L236 520", 7, "silver"); for (const y of [398, 434, 470]) { d.line(`M206 ${y} L270 ${y}`, 8.5).line(`M206 ${y} L270 ${y}`, 4.4, CREAM); for (const x of [205, 271]) d.metal(circle(x, y, 7), "silver", (g) => boss(g, x, y, 7), 3); d.shape(circle(238, y, 5.6), RED, 2.4); }
      },
      shoulders(d) {
        skirt(d, 4); const sash = "M128 502 C180 518 292 518 348 502 L350 540 C292 556 182 556 126 540Z"; d.line(sash, 11, CREAM); d.shape(sash, DEEP, 4); d.clip(sash, () => d.line("M120 524 C140 510 152 510 166 524 C180 538 194 538 208 526 M268 528 C282 538 296 538 310 526 C324 512 338 512 354 524 M124 540 C142 528 156 530 168 540 M308 540 C322 528 338 530 352 538", 2.6, CREAM));
        const buckle = circle(238, 527, 25); d.line(buckle, 10, CREAM); d.metal(buckle, "silver", (g) => { ridge(g, circle(238, 527, 21), 6); ridge(g, whirl(238, 527, 17), 5); }, 4); d.line(whirl(238, 527, 15), 1.8);
        pauldron(d, 104, 372, 9, 0.98, 4.2); pauldron(d, 364, 368, -9, 0.92, 4.2);
      },
    },
    back: { shoulders(d, look) { const s = LONG.has(look.cloak?.id) ? 0.74 : 0.84; pauldron(d, 70, 348, 14, s, 4); pauldron(d, 400, 346, -14, s, 4); } },
    face: {
      body(d) { const p = P("M352 782 C450 812 620 812 726 776 L806 892 L274 892Z"); d.outline(p, 8).ink(p, DEEP); fishScales(d, p, rowsOf(800, 900, 27, () => [262, 818, 27, 0, 0, 14]), 4.4); d.line(p, 8); wire(d, "M542 806 L542 892", 16, "silver"); },
      shoulders(d) { pauldron(d, 158, 818, 12, 2.3, 8.4); pauldron(d, 876, 810, -12, 2.3, 8.4); },
    },
  },
};
function whirl(x, y, r) { const p = new Path2D(); for (let i = 0; i <= 30; i++) { const a = (i / 30) * 2 * TAU, k = r * (1 - (i / 30) * 0.86); p.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } return p; }
