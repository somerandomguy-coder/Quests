// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { RED, P, circle, oval, poly, join, move, wedge, hatch, groove, ridge, emboss, boss } from "./brush.js";
import { cubic, along } from "./gear-b.js";
import { C, INSIDE, folds, clasp } from "./gear-c.js";

// ---------- Antlers ----------
// The right half, as if the head were 232 wide at x = 0: the beam, and four tines that grow from it. Both halves are the same, like branches.
const BEAM = [70, -22, 84, -128, 206, -168, 154, -298], TINES = [[0.26, [22, -14, 58, -14, 78, -62], 9], [0.46, [-8, -36, -34, -66, -28, -108], 9.5], [0.62, [30, -10, 56, -32, 58, -80], 9.5], [0.8, [-14, -20, -38, -40, -40, -78], 8]];
const antler = (s) => {
  const f = cubic(BEAM), taper = (w) => (u) => w * (1 - u) ** 0.55 + 0.8, side = (way) => way.map((v, i) => (i % 2 ? v : v * s)), all = [[side(BEAM), 14]];
  for (const [u, [a, b, c, e, g, h], w] of TINES) { const [x, y] = f(u); all.push([side([x, y, x + a, y + b, x + c, y + e, x + g, y + h]), w]); }
  return all.map(([way, w]) => ({ way, w, path: along(way, taper(w), (u) => -taper(w)(u), 30) }));
};
const LEAF = "M0 0 C.34 .22 .46 .6 0 1.2 C-.46 .6 -.34 .22 0 0Z";
function antlers(d, t, leaves = true) {
  for (const s of [1, -1]) {
    const all = antler(s), whole = join(all.map((a) => a.path)); d.line(whole, t * 3.2, CREAM); d.outline(whole, t).ink(whole, CREAM);
    for (const { way, w } of all) { // shade along the lower edge, and a few long lines of the grain
      const f = cubic(way), n = w > 12 ? 11 : 4;
      d.clip(whole, () => d.ink(join(Array.from({ length: n }, (_, i) => { const u = 0.06 + (i / n) * 0.74, [x, y, nx, ny] = f(u), [X, Y] = f(u + 0.06), q = (nx * 0.5 + ny > 0 ? 1 : -1) * w * (1 - u) ** 0.55; return wedge(x + nx * q * 1.1, y + ny * q * 1.1, (x + X) / 2 + nx * q * 0.6, (y + Y) / 2 + ny * q * 0.6, X + nx * q * 0.05, Y + ny * q * 0.05, t * 0.95, 0.15); }))));
      if (w > 12) d.clip(whole, () => d.line(along(way, -w * 0.12, -w * 0.12), t * 0.34));
    }
  }
  // Leaves of silver that still hang on them: two on one side, one on the other.
  const tip = (side, n, u) => { const [x, y] = cubic(antler(side)[n].way)(u); return [x, y]; };
  if (leaves) for (const [[x, y], turn, l] of [[tip(1, 1, 0.62), -6, 30], [tip(1, 4, 0.5), 8, 25], [tip(-1, 3, 0.5), 6, 29]]) { const Y = y + 20, q = move(LEAF, x, Y, turn, l); d.line(`M${x} ${y + 3} L${x} ${Y + 3}`, t * 0.5); d.line(q, t * 2.6, CREAM); d.metal(q, "silver", (g) => { ridge(g, q, 4); groove(g, move("M0 .1 L0 1.05", x, Y, turn, l), 2.2, 40); }, t * 0.7); d.line(move("M0 .12 L0 .95", x, Y, turn, l), t * 0.3); }
}
/** A plain band of silver around the hood, with a pointed leaf over the brow. */
function crown(d, { cx, cy, size, turn = 0, t, backside = false }) {
  d.at(cx, cy, turn, size, () => {
    const T = t / size, band = backside ? "M-119 -30 C-70 -4 70 -4 119 -30 L121 -2 C72 26 -72 26 -121 -2Z" : "M-117 -42 C-72 -14 72 -14 117 -42 L121 -14 C74 18 -74 18 -121 -14Z", mid = backside ? "M-120 -16 C-71 11 71 11 120 -16" : "M-119 -28 C-73 2 73 2 119 -28";
    antlers(d, T, true);
    d.metal(band, "silver", (g) => { ridge(g, band, 6); ridge(g, mid, 6); }, T); d.clip(band, () => d.ink(hatch(6, (i) => [124 - i * 5, 8 - (backside ? -6 : 0), 112 - i * 8, -12], T * 0.9)));
    if (backside) { const knot = poly(-13, -12, 0, -20, 13, -12, 13, 18, 0, 28, -13, 18); return d.metal(knot, "silver", (g) => { ridge(g, knot, 6); boss(g, 0, 4, 6); }, T); }
    const brow = "M0 -66 C22 -44 25 -18 0 34 C-25 -18 -22 -44 0 -66Z", sides = [-1, 1].map((s) => `M${s * 10} -14 C${s * 26} -36 ${s * 46} -42 ${s * 64} -38 C${s * 54} -18 ${s * 34} -4 ${s * 10} 0Z`);
    for (const p of sides) d.metal(p, "silver", (g) => ridge(g, p, 5), T * 0.9); for (const s of [-1, 1]) d.line(`M${s * 14} -8 C${s * 28} -20 ${s * 42} -30 ${s * 56} -35`, T * 0.4);
    d.metal(brow, "silver", (g) => { ridge(g, brow, 6); groove(g, "M0 -58 L0 26 M0 -18 L-12 -32 M0 -18 L12 -32 M0 -2 L-13 -16 M0 -2 L13 -16", 2.4, 44); }, T); d.line("M0 -56 L0 24", T * 0.5);
  });
}

// ---------- Fur ----------
/** One ring of fur: a whole piece with soft points all along its edge, and hair drawn into it. It's a part of an ellipse. */
function ruff(d, cx, cy, [a, b, deep, n], from, to, t, next, edge) {
  const at = (u, q, k = 1) => [cx + Math.cos(u) * (a * k + q), cy + Math.sin(u) * (b * k + q * 0.94)], p = new Path2D(), step = (to - from) / n, tips = [];
  p.moveTo(...at(from, 0));
  for (let i = 0; i < n; i++) { const u = from + i * step, long = deep * (0.78 + next() * 0.44), sway = (Math.cos(u + step / 2) > 0 ? -1 : 1) * step * 0.16, tip = at(u + step * 0.5 + sway, long); tips.push([u + step * 0.5 + sway, long]); p.quadraticCurveTo(...at(u + step * 0.04, long * 0.62), ...tip); p.quadraticCurveTo(...at(u + step * 0.94, long * 0.5), ...at(u + step, deep * (next() * 0.12))); }
  for (let i = 20; i >= 0; i--) p.lineTo(...at(from + ((to - from) * i) / 20, 0, 0.3)); p.closePath();
  if (edge) d.line(p, t * 3, CREAM); d.shape(p, CREAM, t);
  const hair = []; for (const [u, l] of tips) hair.push(wedge(...at(u - step * 0.1, l * 0.1), ...at(u, l * 0.42), ...at(u + step * 0.02, l * 0.78), t * 0.7, 0.3), wedge(...at(u - step * 0.52, -deep * 0.34), ...at(u - step * 0.5, -deep * 0.1), ...at(u - step * 0.48, deep * 0.1), t * 0.95, 0.75));
  d.clip(p, () => d.ink(join(hair)));
}
/** Thick fur around the shoulders, in rings, the lowest one first. */
const fur = (d, cx, cy, rings, from, to, t, seed = 5) => { const next = rng(seed); rings.forEach((r, i) => ruff(d, cx, cy, r, from, to, t, next, !i)); };
/** Two drops side by side: the track of a hart. */
const track = (d, x, y, turn, l, t) => { for (const s of [-1, 1]) { const p = move("M0 -1 C.5 -.3 .52 .5 .08 .9 C-.3 .5 -.34 -.3 0 -1Z", x + Math.cos((turn * Math.PI) / 180) * s * l * 0.34, y + Math.sin((turn * Math.PI) / 180) * s * l * 0.34, turn + s * 7, l * 0.5 * -s, l * 0.62); d.metal(p, "silver", (g) => ridge(g, p, l * 0.16), t); } };
/** A white hem with soft points along its upper edge. `way` is the lower edge, and `tall` how high the white reaches. */
function hem(d, way, tall, t, n, seed = 9) {
  const f = cubic(way), next = rng(seed), at = (u, q) => { const [x, y, nx, ny] = f(Math.max(0, Math.min(1, u))); return [x + nx * q, y + ny * q]; }, p = new Path2D(), hair = []; p.moveTo(...at(0, 0)); p.lineTo(...at(0, tall * 0.7));
  for (let i = 0; i < n; i++) { const u = i / n, e = 1 / n, h = tall * (0.95 + next() * 0.4); p.quadraticCurveTo(...at(u + e * 0.14, h * 0.86), ...at(u + e * 0.56, h)); p.quadraticCurveTo(...at(u + e * 0.82, h * 0.8), ...at(u + e, tall * (0.58 + next() * 0.14))); hair.push(wedge(...at(u + e * 0.5, tall * 0.34), ...at(u + e * 0.5, h * 0.6), ...at(u + e * 0.55, h * 0.84), t * 0.7, 0.3), wedge(...at(u + e * 0.2, tall * 0.08), ...at(u + e * 0.22, tall * 0.2), ...at(u + e * 0.2, tall * (0.3 + next() * 0.16)), t * 0.7, 0.3)); }
  for (let i = 24; i >= 0; i--) p.lineTo(...at(i / 24, 0)); p.closePath(); d.line(p, t * 1.6).ink(p, CREAM); d.line(along(way, 0, 0), t); d.ink(join(hair)); return f;
}

const mantle = C["long-mantle"];
export const E = {
  antlers: {
    above: 176,
    front: { head(d) { crown(d, { cx: 232, cy: 150, size: 1, t: 5 }); } },
    back: { head(d) { crown(d, { cx: 225, cy: 110, size: 1.02, t: 5, backside: true }); } },
    face: { head(d) { crown(d, { cx: 520, cy: 266, size: 2.72, turn: -3, t: 11 }); } },
  },
  "winter-mantle": {
    room: 74, aside: 62, frame: ["back", -46, 236, 504, 866],
    front: {
      behind(d, look) { mantle.front.behind(d, look); d.clip(INSIDE, () => hem(d, [-40, 872, 120, 892, 360, 892, 500, 868], 34, 4, 13)); },
      cloak(d, look) { mantle.front.cloak(d, look); const way = [-31, 864, -4, 872, 30, 878, 62, 879]; hem(d, way, 46, 4, 4); for (const [x, y, a] of [[-2, 798, 8], [20, 742, 10], [14, 690, 12]]) track(d, x, y, a, 23, 2); },
      strap(d) { fur(d, 236, 318, [[150, 72, 40, 13], [116, 46, 34, 11]], -0.42, Math.PI + 0.42, 4.6); clasp(d, 236, 386, 21, 4); },
    },
    back: {
      cloak(d) {
        const p = "M104 290 C66 420 8 640 -16 806 C40 828 122 836 226 834 C332 836 414 828 470 806 C444 640 402 420 360 290Z"; d.erase("M-60 300 L530 300 L530 832 L-60 832Z"); d.ink(p); d.line(p, 5);
        d.clip(p, () => folds(d, [[120, 400, 60, 620, 28, 812, 11], [352, 380, 420, 600, 446, 806, 12], [330, 480, 352, 650, 366, 800, 7], [150, 520, 122, 650, 108, 800, 6]], 1)); hem(d, [-20, 814, 110, 846, 344, 846, 474, 814], 56, 4.5, 14);
        // The tracks come in from the left, and climb up to the collar.
        const path = [70, 752, 250, 740, 320, 560, 226, 424], f = cubic(path); for (let i = 0; i < 9; i++) { const [x, y, nx, ny, a] = f(i / 8.4), q = i % 2 ? 9 : -9; track(d, x + nx * q, y + ny * q, a + 90, 33, 2.8); }
      },
      strap(d) { fur(d, 228, 292, [[168, 78, 42, 14], [130, 50, 36, 12]], -0.4, Math.PI + 0.4, 4.8, 8); },
    },
    face: { strap(d) { fur(d, 530, 704, [[446, 176, 100, 15], [356, 104, 84, 13]], -0.3, Math.PI + 0.3, 10); clasp(d, 540, 846, 46, 9); } },
  },
};
