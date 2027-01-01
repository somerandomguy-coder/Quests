// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { RED, P, circle, oval, poly, join, move, wedge, hatch, groove, ridge, emboss, boss } from "./brush.js";
import { NIB, lantern, eyes } from "./gear-a.js";
import { cubic, along, greave, LONG } from "./gear-b.js";
import { chain, INSIDE } from "./gear-c.js";

/** Deep under the edge of what comes next. In iron that's where the embers are. Only where there's metal already. */
const deep = (d, path, wide, v = 8) => { const g = d.M; g.save(); g.globalCompositeOperation = "source-atop"; groove(g, path, wide, v); g.restore(); };

// ---------- Horns ----------
/** A horn along a curve, with rings that get closer towards the tip. `side`: which edge lies in the shade. */
function horn(d, way, wide, t, side = 1, kind = "iron") {
  const f = cubic(way), w = (u) => wide * (1 - u) ** 0.66 + 0.6, body = along(way, w, (u) => -w(u), 40), us = Array.from({ length: 10 }, (_, i) => 0.07 + 0.74 * (1 - (1 - i / 10) ** 1.25));
  const ring = (u, q = 1.1) => { const [x, y, nx, ny] = f(u), [X, Y] = f(u + 0.045), r = w(u) * q, p = new Path2D(); p.moveTo(x + nx * r, y + ny * r); p.quadraticCurveTo(X + (X - x) * 0.5, Y + (Y - y) * 0.5, x - nx * r, y - ny * r); return p; };
  d.line(body, t * 3.4, CREAM);
  d.metal(body, kind, (g) => { ridge(g, along(way, (u) => w(u) * 0.2 * side, (u) => w(u) * 0.1 * side), wide * 0.16); for (const u of us) { ridge(g, ring(u), w(u) * 0.42); groove(g, ring(u + 0.026), Math.max(2.4, w(u) * 0.2), 6); } }, t);
  d.clip(body, () => d.ink(join(us.map((u) => { const [x, y, nx, ny] = f(u + 0.02), [X, Y] = f(u + 0.05), q = -side * w(u); return wedge(x + nx * q * 1.1, y + ny * q * 1.1, (x + X) / 2 + nx * q * 0.7, (y + Y) / 2 + ny * q * 0.7, X + nx * q * 0.3, Y + ny * q * 0.3, t * 1.1, 0.15); }))));
}
const HORN = [90, -54, 158, -50, 232, -96, 176, -262], flip = (way) => way.map((v, i) => (i % 2 ? v : -v));
/** A close iron cap with a scowl. Made like the other helmets: 232 wide at x = 0, and the face stays free. */
function hunter(d, { cx, cy, size, turn = 0, t = 5, backside = false }) {
  d.at(cx, cy, turn, size, () => {
    const T = t / size, horns = () => { horn(d, HORN, 31, T, 1); horn(d, flip(HORN), 31, T, 1); };
    if (backside) {
      const dome = "M-121 60 C-130 -40 -84 -120 0 -120 C84 -120 130 -40 121 60 L128 108 L96 124 L72 112 L44 130 L20 116 L0 134 L-20 116 L-44 130 L-72 112 L-96 124 L-128 108Z";
      d.metal(dome, "iron", (g) => { ridge(g, "M-130 62 C-80 84 80 84 130 62", 9); groove(g, "M-130 76 C-80 98 80 98 130 76", 4, 8); for (const s of [-1, 1]) groove(g, `M${s * 46} -112 C${s * 84} -50 ${s * 84} 20 ${s * 76} 66`, 3.4, 20); for (let i = 0; i < 9; i++) boss(g, -100 + i * 25, 96 - Math.abs(i - 4) * 2.4, 4.6); }, T);
      d.clip(dome, () => d.ink(hatch(12, (i) => [132, -40 + i * 13, 100 - (i % 3) * 6, -36 + i * 13], 6))); d.ink(wedge(-98, 50, -104, -40, -52, -98, 6), CREAM);
      deep(d, "M-13 -130 L-9 84 L9 84 L13 -130", 20); d.metal("M-13 -128 C-8 -136 8 -136 13 -128 L9 70 L0 92 L-9 70Z", "iron", (g) => ridge(g, "M0 -134 L0 90", 13), T * 0.8); horns();
      for (const s of [-1, 1]) d.metal(oval(s * 92, -54, 22, 36, s * 0.2), "iron", (g) => { ridge(g, oval(s * 92, -54, 18, 31, s * 0.2), 7); groove(g, oval(s * 92, -54, 9, 20, s * 0.2), 4, 8); }, T * 0.8); return;
    }
    const shell = "M-118 92 C-134 20 -128 -118 0 -120 C128 -118 134 20 118 92 L102 134 L82 104 C93 70 91 38 80 20 L0 6 L-80 20 C-91 38 -93 70 -82 104 L-102 134Z";
    d.metal(shell, "iron", (g) => { for (const s of [-1, 1]) { groove(g, `M${s * 44} -112 C${s * 78} -72 ${s * 92} -40 ${s * 96} -6`, 3.4, 20); ridge(g, `M${s * 84} 100 C${s * 96} 70 ${s * 94} 38 ${s * 84} 22`, 7); groove(g, `M${s * 106} 34 L${s * 102} 116`, 3.6, 10); for (let i = 0; i < 2; i++) boss(g, s * 112, 72 - i * 24, 3.6); } }, T);
    d.clip(shell, () => d.ink(hatch(12, (i) => [130, -52 + i * 13, 102 - (i % 3) * 5, -48 + i * 13], 6))); d.ink(wedge(-106, 62, -118, -10, -86, -72, 5.5), CREAM);
    horns(); for (const s of [-1, 1]) d.metal(oval(s * 92, -54, 21, 34, s * 0.25), "iron", (g) => { ridge(g, oval(s * 92, -54, 17, 29, s * 0.25), 7); groove(g, oval(s * 92, -54, 9, 18, s * 0.25), 4, 8); }, T * 0.8);
    const ridgeline = "M-12 -128 C-7 -136 7 -136 12 -128 L15 -50 L-15 -50Z"; deep(d, ridgeline, 20); d.metal(ridgeline, "iron", (g) => ridge(g, "M0 -134 L0 -50", 13), T * 0.8);
    // The brow: two heavy plates that come down in the middle, torn along the edge.
    for (const s of [-1, 1]) { const p = `M${s * 126} 0 L${s * 74} -26 L${s * 8} -44 L0 30 L${s * 14} 36 L${s * 24} 20 L${s * 44} 32 L${s * 58} 18 L${s * 80} 30 L${s * 94} 16 L${s * 116} 22Z`; deep(d, p, 18); d.metal(p, "iron", (g) => { ridge(g, p, 6); groove(g, `M${s * 108} 4 L${s * 66} -12 L${s * 22} -22`, 4.4, 6); }, T); }
    d.clip("M0 -50 L130 -10 L130 40 L0 40Z", () => d.ink(hatch(7, (i) => [122 - i * 9, 26 + (i % 2) * 5, 112 - i * 9, 6 - i * 2], 4.5)));
    // A plate like an eye that's shut, with the light behind it.
    const lid = "M0 -86 C20 -66 27 -40 19 -14 L0 12 L-19 -14 C-27 -40 -20 -66 0 -86Z"; deep(d, lid, 18); d.metal(lid, "iron", (g) => { ridge(g, lid, 9); groove(g, "M0 -62 C3 -46 3 -30 0 -12", 7, 4); }, T * 0.9);
  });
}

// ---------- Torn iron ----------
/** A plate that ends in a torn point. It hangs from (x, y), and `turn` swings the point. */
const shard = (x, y, turn, l, w) => move("M-1 -.02 C-.6 -.12 .6 -.12 1 -.02 L.9 .44 L.62 .56 L.56 .72 L.3 .78 L0 1 L-.3 .7 L-.44 .74 L-.58 .54 L-.92 .4Z", x, y, turn, w, l);
function torn(d, x, y, turn, l, w, t, kind = "iron") {
  const p = shard(x, y, turn, l, w); deep(d, p, t * 2 + 11);
  d.metal(p, kind, (g) => { ridge(g, p, 6); ridge(g, move("M0 -.1 L0 .92", x, y, turn, w, l), 6); boss(g, ...spot(x, y, turn, 0.68 * w, 0.1 * l), 3.4); boss(g, ...spot(x, y, turn, -0.68 * w, 0.1 * l), 3.4); }, t);
  d.clip(p, () => d.ink(hatch(3, (i) => [...spot(x, y, turn, w * 1.02, l * (0.16 + i * 0.13)), ...spot(x, y, turn, w * 0.5, l * (0.24 + i * 0.13))], t)));
}
const spot = (x, y, turn, X, Y) => { const a = (turn * Math.PI) / 180; return [x + X * Math.cos(a) - Y * Math.sin(a), y + X * Math.sin(a) + Y * Math.cos(a)]; };
const spike = (x, y, turn, l, w) => move("M-1 .12 C-.7 -.3 -.3 -.72 .06 -1 C.24 -.68 .7 -.28 1 .12Z", x, y, turn, w, l);
function spikes(d, list, t, kind = "iron") { for (const [x, y, turn, l, w] of list) { const p = spike(x, y, turn, l, w); d.line(p, t * 3.2, CREAM); d.metal(p, kind, (g) => { ridge(g, move("M0 .1 C0 -.3 .02 -.7 .06 -1", x, y, turn, w, l), w * 0.7); groove(g, move("M-.8 0 L.8 0", x, y, turn, w, l), 4, 8); }, t); } }
/** A shoulder with three spikes, the longest on top. The outside is to the right, or to the left with `s` = -1. */
function spaulder(d, x, y, turn, size, t, s = 1) {
  d.at(x, y, turn, size * s, () => {
    const T = t / size; spikes(d, [[46, -4, 80, 50, 11], [34, -28, 48, 66, 12], [8, -42, 16, 84, 13]], T);
    const cap = "M-52 18 C-58 -24 -32 -52 4 -52 C40 -50 62 -20 58 16 L42 30 L32 18 L14 36 L0 20 L-16 34 L-28 20 L-44 30Z"; d.line(cap, T * 3.2, CREAM);
    torn(d, 4, 40, -12, 62, 42, T); torn(d, 4, 12, -8, 62, 47, T); deep(d, cap, 20);
    d.metal(cap, "iron", (g) => { ridge(g, cap, 7); groove(g, "M-38 -6 C-22 -30 22 -34 46 -4", 4.4, 6); ridge(g, "M4 -52 L2 16", 7); for (const X of [-28, 32]) boss(g, X, 2, 4.4); }, T);
    d.clip(cap, () => d.ink(s > 0 ? hatch(6, (n) => [64, -28 + n * 9, 46 - (n % 2) * 4, -23 + n * 9], T * 1.1) : hatch(6, (n) => [-60, -28 + n * 9, -42 + (n % 2) * 4, -23 + n * 9], T * 1.1)));
  }, size);
}
const CHEST = "M198 336 C168 366 142 416 138 468 C137 492 146 508 160 520 L316 520 C331 508 340 492 338 468 C334 416 312 366 282 336 C256 345 224 345 198 336Z";

// ---------- Hands and feet with claws ----------
/** Four fingers around the staff, each with a point, and a cuff with spikes. */
function claw(d, x, y, turn = 0, size = 1, kind = "iron") {
  d.at(x, y, turn, size, () => {
    spikes(d, [[36, 50, 104, 34, 8], [39, 66, 118, 26, 7]], 3.6, kind); const cuff = "M-29 28 L32 28 L44 68 L26 62 L14 76 L0 64 L-14 76 L-26 62 L-42 68Z"; d.metal(cuff, kind, (g) => { ridge(g, cuff, 6); groove(g, "M-32 42 L36 42", 4, 8); }, 4);
    d.metal("M-20 -30 C0 -40 24 -38 35 -22 C41 -4 40 16 32 30 L-18 30Z", kind, (g) => ridge(g, "M30 -28 C36 -8 36 12 28 28", 8), 4);
    for (const i of [3, 2, 1, 0]) { const Y = -21 + i * 14.5, k = 1 - Math.abs(i - 1.2) * 0.06, p = `M28 ${Y - 8} L${-14 * k} ${Y - 9} C${-32 * k} ${Y - 9} ${-46 * k} ${Y - 1} ${-58 * k} ${Y + 13} C${-42 * k} ${Y + 9} ${-28 * k} ${Y + 9} ${-14 * k} ${Y + 8} L28 ${Y + 7}Z`; d.metal(p, kind, (g) => { ridge(g, `M26 ${Y} L${-16 * k} ${Y} C${-34 * k} ${Y} ${-46 * k} ${Y + 4} ${-56 * k} ${Y + 12}`, 7); for (const X of [-14, 8]) groove(g, `M${X} ${Y - 9} L${X} ${Y + 9}`, 3, 8); }, 3); }
    d.ink(hatch(5, (i) => [39, -16 + i * 9, 27, -14 + i * 9], 3.6));
  });
}
/** A boot of five bands with three claws in front. `s` is the side the toes point to. */
export function talons(d, x, s, long, kind = "iron") {
  const X = (v) => x + s * v, p = `M${X(-24)} 808 C${X(-4)} 794 ${X(26)} 798 ${X(42)} 820 C${X(62)} 836 ${X(long - 40)} 842 ${X(long - 20)} 867 L${X(-28)} 867Z`;
  d.metal(p, kind, (g) => { for (const v of [8, 24, 40, 56]) { ridge(g, `M${X(v)} ${800 + v * 0.3} C${X(v + 10)} ${826 + v * 0.1} ${X(v + 10)} 850 ${X(v + 4)} 868`, 6); groove(g, `M${X(v + 5)} ${803 + v * 0.3} C${X(v + 15)} ${828 + v * 0.1} ${X(v + 15)} 850 ${X(v + 9)} 868`, 3, 8); } }, 4);
  for (const v of [12, 30, 48]) d.line(`M${X(v)} ${804 + v * 0.36} C${X(v + 9)} 832 ${X(v + 9)} 852 ${X(v + 5)} 866`, 2);
  for (const [v, y, l] of [[long - 78, 838, 62], [long - 52, 846, 60], [long - 26, 856, 50]]) { const c = `M${X(v - 8)} ${y - 13} C${X(v + l * 0.5)} ${y - 12} ${X(v + l * 0.92)} ${y} ${X(v + l)} 874 C${X(v + l * 0.66)} ${y + 12} ${X(v + l * 0.3)} ${y + 13} ${X(v - 8)} ${y + 13}Z`; d.line(c, 9, CREAM); d.metal(c, kind, (g) => ridge(g, `M${X(v - 4)} ${y} C${X(v + l * 0.5)} ${y - 3} ${X(v + l * 0.8)} ${y + 4} ${X(v + l)} 871`, 8), 3.4); }
}
export const spikedKnee = (kind) => (d, x, y) => { const p = poly(x - 27, y - 14, x, y - 26, x + 27, y - 14, x + 18, y + 14, x, y + 40, x - 18, y + 14); d.metal(p, kind, (g) => { ridge(g, p, 6); ridge(g, `M${x} ${y - 24} L${x} ${y + 36}`, 7); groove(g, `M${x - 17} ${y - 6} L${x} ${y + 4} L${x + 17} ${y - 6}`, 3.6, 8); }, 4); };
function shins(kind) {
  return {
    front: { legs(d) { greave(d, 174, -11, kind, spikedKnee(kind)); greave(d, 292, 11, kind, spikedKnee(kind)); talons(d, 146, -1, 118, kind); talons(d, 322, 1, 92, kind); }, hand(d) { claw(d, 436, 406, 2, 0.94, kind); } },
    back: { legs(d) { for (const [x, l] of [[164, -12], [288, 12]]) { for (const y of [662, 742]) { d.line(`M${x - 40 + l * 0.6} ${y} L${x + 40 + l * 0.6} ${y}`, 15); d.line(`M${x - 40 + l * 0.6} ${y} L${x + 40 + l * 0.6} ${y}`, 2, CREAM); } for (const s of [-1, 1]) { const q = `M${x + s * 46} 628 C${x + s * 30} 640 ${x + s * 30} 740 ${x + l + s * 26} 790 L${x + l + s * 40} 780 C${x + s * 50} 730 ${x + s * 52} 680 ${x + s * 46} 628Z`; d.metal(q, kind, (g) => ridge(g, q, 6), 3.6); } } }, hand(d, look) { if (!LONG.has(look.cloak?.id)) claw(d, 41, 584, 186, 0.9, kind); } },
  };
}

// ---------- A nib as large as a door ----------
/** Its foot is at (0, 0), it's 310 high and 168 wide. */
function greatNib(d, t) {
  const blade = "M-20 0 C-22 -30 -78 -54 -84 -112 C-88 -158 -64 -196 -64 -276 L66 -310 C66 -272 67 -250 70 -232 L58 -220 L73 -200 C80 -172 86 -148 84 -112 C78 -54 22 -30 20 0Z", edge = "M-64 -276 L66 -310 L66 -280 L-65 -246Z"; d.line(blade, t * 3, CREAM);
  d.metal(blade, "iron", (g) => { ridge(g, blade, 9); groove(g, "M-50 -226 C-52 -180 -68 -150 -66 -112 C-62 -72 -24 -52 -12 -28 M50 -248 C50 -190 68 -150 66 -112 C62 -72 24 -52 12 -28", 4, 8); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) groove(g, `M${s * (28 + i * 9)} ${-92 - i * 9} C${s * (30 + i * 9)} -150 ${s * (16 + i * 8)} -190 ${s * (14 + i * 8)} ${-232 - s * i * 2}`, 2.2, 70); groove(g, "M0 -130 L0 -290", 6, 6); }, t);
  d.metal(edge, "gold", (g) => { ridge(g, "M-66 -249 L68 -284", 6); groove(g, "M0 -258 L0 -296", 5, 20); }, t * 0.6); d.line("M0 -128 L0 -291", t * 0.5);
  const heart = "M0 -86 C-14 -100 -25 -110 -22 -123 C-18 -135 -4 -134 0 -121 C4 -134 18 -135 22 -123 C25 -110 14 -100 0 -86Z"; d.erase(heart).line(heart, t * 0.9);
  d.clip(blade, () => d.ink(hatch(12, (i) => [90, -176 + i * 11, 66 - (i % 3) * 4 - i * 2.2, -171 + i * 11], t * 1.1))); d.ink(wedge(-72, -118, -72, -160, -56, -214, t * 1.1), CREAM);
  const collar = "M-27 -14 L27 -14 L23 20 L-23 20Z"; d.metal(collar, "iron", (g) => { ridge(g, "M-28 -7 L28 -7", 7); ridge(g, "M-25 13 L25 13", 7); groove(g, "M-26 3 L26 3", 4, 6); }, t * 0.9);
}

// ---------- One routine for every scale ----------
/** The shapes of a scale: one unit is half its width, and it hangs from (0, 0). */
const TILES = { dragon: "M-1 -.3 C-1.04 .3 -.62 .8 0 1.28 C.62 .8 1.04 .3 1 -.3Z" };
/** Covers a shape with rows of scales, from the lowest row up, so that each row lies on the one below. `rows`: for each row [y, left end, right end, half width of a scale]. */
export function tiles(d, shape, rows, { tile = "dragon", kind = "iron", rim = "gold", t = 2.4, lean = 0, press = null } = {}) {
  const face = (g, at, s, x, y, turn) => { ridge(g, move("M0 -.2 L0 1.02", x, y, turn, s), s * 0.3); press?.(g, at, s); };
  d.clip(shape, () => [...rows].reverse().forEach(([y, l, r, s], i) => {
    const n = Math.max(1, Math.round((r - l) / (s * 1.72))), odd = (rows.length - i) % 2;
    for (let k = odd ? 0 : -1; k < n + (odd ? 0 : 1); k++) {
      const u = (k + (odd ? 0.5 : 1)) / n, x = l + (r - l) * u, turn = -(u - 0.5) * lean, at = (q, dy = 0) => move(TILES[tile], x, y + dy, turn, s * q), p = at(1);
      deep(d, p, t * 2 + s * 0.3);
      if (rim) { d.metal(p, rim, (g) => ridge(g, p, s * 0.16), t); d.metal(at(0.8, -s * 0.04), kind, (g) => face(g, at, s, x, y, turn), t * 0.5); } else d.metal(p, kind, (g) => face(g, at, s, x, y, turn), t);
    }
  }));
}
/** Rows for a shape that hangs: `edge(v)` gives both sides at each height, and the scales go from `big` to `small`. */
const hang = (top, foot, edge, big, small) => { const out = []; for (let y = top; y < foot; ) { const v = (y - top) / (foot - top), s = big + (small - big) * v; out.push([y, ...edge(v), s]); y += s * 0.92; } return out; };
const bend = (a, b, c) => (v) => (1 - v) * (1 - v) * a + 2 * v * (1 - v) * b + v * v * c;

// ---------- The bones of a wing ----------
/** A folded wing on the right. The shoulder is at (0, 0), the claw far above it, and four fingers hang down. */
function wing(d, t, s = 1) {
  const T = t, wrist = [92, -388], tips = [[190, -60, 150, 30], [206, 96, 128, 90], [168, 214, 96, 150], [104, 268, 60, 190]], finger = ([x, y, cx, cy]) => [wrist[0], wrist[1], wrist[0] + cx * 0.72, wrist[1] + 70, x + 24, y - 170, x, y];
  // Skin between the fingers, torn at the lower edge and with holes in it.
  const skin = new Path2D(); skin.moveTo(0, 0); skin.lineTo(wrist[0], wrist[1]); const f0 = cubic(finger(tips[0])); for (let i = 1; i <= 12; i++) skin.lineTo(...f0(i / 12).slice(0, 2)); const low = tips.map((q) => [q[0], q[1]]); low.push([24, 210]);
  for (let i = 1; i < low.length; i++) { const [a, b] = [low[i - 1], low[i]], X = (u) => a[0] + (b[0] - a[0]) * u, Y = (u, up) => a[1] + (b[1] - a[1]) * u - up; skin.lineTo(X(0.22), Y(0.22, 62)); skin.lineTo(X(0.34), Y(0.34, 40)); skin.lineTo(X(0.5), Y(0.5, 88)); skin.lineTo(X(0.68), Y(0.68, 46)); skin.lineTo(X(0.8), Y(0.8, 66)); skin.lineTo(...b); } skin.closePath();
  d.line(skin, T * 3, CREAM).ink(skin); d.clip(skin, () => { d.ink(join(wedge(128, -270, 176, -190, 184, -96, 7), wedge(112, -260, 160, -150, 172, 40, 6), wedge(88, -230, 124, -100, 126, 110, 6), wedge(60, -160, 84, -40, 74, 130, 5)), CREAM); for (const [x, y, a, b, q] of [[168, -52, 7, 20, 0.2], [134, 20, 8, 26, 0.1], [98, 84, 6, 18, 0], [150, 74, 5, 13, 0.3]]) d.erase(oval(x, y, a, b, q)).line(oval(x, y, a, b, q), T * 0.7); });
  for (const q of [...tips].reverse()) { const way = finger(q), w = (u) => 8.4 * (1 - u) ** 0.5 + 2.2, p = along(way, w, (u) => -w(u), 30), f = cubic(way); d.metal(p, "iron", (g) => { ridge(g, p, 6); for (const u of [0.3, 0.62]) { const [x, y] = f(u); boss(g, x, y, 7); } }, T * 0.8); for (const u of [0.3, 0.62]) { const [x, y, , , a] = f(u); d.metal(oval(x, y, 9, 11, ((a - 90) * Math.PI) / 180), "gold", (g) => boss(g, x, y, 9), T * 0.6); } }
  const arm = [0, 20, 26, -130, 40, -270, wrist[0], wrist[1]], a = along(arm, (u) => 17 - u * 5, (u) => -17 + u * 5); d.line(a, T * 3, CREAM); d.metal(a, "iron", (g) => { ridge(g, a, 9); ridge(g, along(arm, 1, -1), 7); for (const u of [0.24, 0.5, 0.76]) { const [x, y, nx, ny] = cubic(arm)(u); groove(g, `M${x + nx * 20} ${y + ny * 20} L${x - nx * 20} ${y - ny * 20}`, 5, 6); } }, T);
  const c = `M${wrist[0] - 16} ${wrist[1] + 20} C${wrist[0] - 34} ${wrist[1] - 24} ${wrist[0] - 22} ${wrist[1] - 74} ${wrist[0] + 30} ${wrist[1] - 92} C${wrist[0] + 2} ${wrist[1] - 56} ${wrist[0] + 8} ${wrist[1] - 26} ${wrist[0] + 18} ${wrist[1] + 6}Z`; d.line(c, T * 3, CREAM); d.metal(c, "gold", (g) => { ridge(g, c, 8); ridge(g, `M${wrist[0] - 4} ${wrist[1] + 10} C${wrist[0] - 14} ${wrist[1] - 30} ${wrist[0] - 6} ${wrist[1] - 66} ${wrist[0] + 26} ${wrist[1] - 90}`, 8); }, T);
  const root = circle(2, 14, 27); d.line(root, T * 3, CREAM); d.metal(root, "iron", (g) => { ridge(g, circle(2, 14, 22), 8); groove(g, circle(2, 14, 13), 4, 6); boss(g, 2, 14, 9); }, T);
  d.metal(circle(wrist[0], wrist[1] + 8, 19), "iron", (g) => { ridge(g, circle(wrist[0], wrist[1] + 8, 15), 7); boss(g, wrist[0], wrist[1] + 8, 9); }, T);
}

// ---------- A carp of gold ----------
/** Its middle is (0, 0), it looks to the right and is about 230 long. The eyes are where the small fish had them. */
function carp(d, look = [0, 0]) {
  const body = "M-92 2 C-62 -36 -24 -46 14 -40 C40 -36 54 -18 58 0 C54 20 38 36 10 40 C-26 44 -64 30 -92 2Z", tail = "M-84 2 C-108 -14 -130 -44 -168 -52 C-154 -30 -152 -16 -136 2 C-152 18 -156 34 -166 58 C-130 48 -106 20 -84 2Z", back = "M-58 -24 C-50 -56 -18 -72 20 -66 C12 -58 14 -50 16 -38 C-10 -46 -36 -40 -58 -24Z", low = "M-16 36 C-26 52 -22 66 -6 76 C-2 60 8 50 20 36Z M-58 20 C-70 30 -72 42 -64 54 C-56 42 -46 36 -36 30Z";
  for (const p of [tail, back, low, body]) d.line(p, 11, CREAM);
  for (const p of [tail, back, low]) d.metal(p, "gold", (g) => ridge(g, p, 5), 3.6);
  d.ink(join(wedge(-92, 0, -124, -18, -154, -42, 4, 0.3), wedge(-94, 3, -120, 0, -138, 2, 3.4, 0.3), wedge(-92, 6, -124, 24, -154, 46, 4, 0.3), wedge(-40, -34, -30, -52, -16, -62, 3, 0.3), wedge(-16, -40, -6, -54, 6, -62, 3, 0.3), wedge(-8, 40, -12, 54, -8, 66, 3, 0.3)));
  d.metal(body, "gold", (g) => ridge(g, body, 7), 4);
  d.at(0, 0, 90, 1, () => tiles(d, move("M-92 2 C-62 -36 -24 -46 2 -41 C-10 -14 -10 16 0 40 C-28 42 -64 30 -92 2Z", 0, 0, -90), [-4, 9, 22, 35, 48, 61, 74, 87].map((y) => [y, -48, 48, 11.5]), { kind: "gold", rim: null, t: 1.1 })); d.ink(wedge(-70, -14, -40, -36, -6, -35, 5, 0.5), CREAM).ink(wedge(8, -31, 30, -31, 44, -17, 4.5, 0.4), CREAM);
  d.line("M2 -40 C-10 -14 -10 16 0 39", 3); d.line("M52 12 C62 18 66 30 62 42 M44 20 C48 30 46 40 38 48", 2.6); d.line("M57 2 C50 6 44 8 38 8", 2.4);
  d.at(18, 30, 0, 0.9, () => eyes(d, look));
}
const drops = (d, list) => { for (const [x, y, s, turn] of list) { const p = move("M0 -1.5 C.5 -.7 .9 -.3 .9 .2 C.9 .8 .5 1.1 0 1.1 C-.5 1.1 -.9 .8 -.9 .2 C-.9 -.3 -.5 -.7 0 -1.5Z", x, y, turn, s); d.line(p, 7, CREAM); d.shape(p, CREAM, 2.6); d.ink(move(wedge(0.1, 0.8, 0.7, 0.6, 0.6, -0.1, 0.4), x, y, turn, s)); } };

export const D = {
  "hunter-horns": {
    above: 132,
    front: { head(d) { hunter(d, { cx: 232, cy: 150, size: 1, t: 5 }); } },
    back: { head(d) { hunter(d, { cx: 225, cy: 120, size: 1.02, t: 5, backside: true }); } },
    face: { head(d) { hunter(d, { cx: 520, cy: 288, size: 2.78, turn: -3, t: 11 }); } },
  },
  "black-plate": {
    frame: ["front", 6, 262, 466, 640],
    front: {
      body(d) {
        for (const [x, turn, l] of [[162, 14, 84], [312, -14, 84], [200, 6, 92], [276, -6, 92]]) torn(d, x, 544, turn, l, 30, 4); torn(d, 238, 540, 0, 78, 30, 4);
        d.metal(CHEST, "iron", (g) => ridge(g, CHEST, 7), 4); for (const y of [458, 418, 376]) for (const s of [-1, 1]) torn(d, 238 + s * (y > 430 ? 54 : y > 400 ? 50 : 42), y, -s * 20, 76, y > 430 ? 46 : 42, 3.4);
        const seam = "M226 338 L250 338 L247 500 L238 520 L229 500Z"; deep(d, seam, 16); d.metal(seam, "iron", (g) => { ridge(g, "M229 338 L232 500", 5); ridge(g, "M247 338 L244 500", 5); groove(g, "M238 344 L238 508", 7, 4); }, 3);
        const belt = "M134 514 C180 526 290 526 342 514 L342 540 C290 553 180 553 134 540Z"; d.metal(belt, "iron", (g) => { ridge(g, "M134 520 C180 532 290 532 342 520", 6); ridge(g, "M134 535 C180 547 290 547 342 535", 6); }, 4);
        const buckle = poly(238, 506, 268, 534, 238, 566, 208, 534); deep(d, buckle, 16); d.metal(buckle, "iron", (g) => { ridge(g, buckle, 8); groove(g, "M238 520 C241 530 241 540 238 552", 6, 4); }, 4);
      },
      shoulders(d) { spaulder(d, 106, 366, -6, 1, 5, -1); spaulder(d, 360, 360, 6, 0.9, 5, 1); },
    },
    back: { shoulders(d, look) { const s = LONG.has(look.cloak?.id) ? 0.78 : 0.86; spaulder(d, 76, 346, -12, s, 5, -1); spaulder(d, 394, 344, 12, s, 5, 1); } },
    face: {
      body(d) { const p = "M352 782 C450 812 620 812 726 776 L800 892 L280 892Z"; d.metal(p, "iron", (g) => { ridge(g, "M360 796 C460 826 612 826 722 790", 15); groove(g, "M540 824 L540 892", 16, 4); for (const s of [-1, 1]) ridge(g, `M${540 + s * 26} 822 L${540 + s * 30} 892`, 14); }, 8); for (const s of [-1, 1]) torn(d, 540 + s * 124, 806, -s * 16, 150, 92, 7); },
      shoulders(d) { spaulder(d, 176, 892, -4, 2.3, 10, -1); spaulder(d, 856, 884, 6, 2.3, 10, 1); },
    },
  },
  "great-nib": {
    above: 172, room: 20, frame: ["front", 342, -176, 548, 400],
    loose: { front: { slot: "pen", sort: "swing", x: 488, y: 232, box: [-44, -14, 44, 134], size: 0.8, draw: (d) => lantern(d, "iron") } },
    front: { pen(d, look, live) {
      const staff = poly(413, 168, 450, 168, 449, 846, 412, 846); d.shape(staff, RED, 4); d.clip(staff, () => { d.ink(hatch(34, (i) => [452, 176 + i * 20, 410, 190 + i * 20], 7)); d.line("M420 170 L419 846", 3, CREAM); });
      d.line("M446 220 C470 208 486 214 488 232", 5); if (!live) d.at(488, 232, 0, 0.8, () => lantern(d, "iron")); d.at(432, 156, 0, 1, () => greatNib(d, 5));
      for (const y of [214, 366, 456]) d.metal(poly(409, y - 6, 453, y - 6, 453, y + 6, 409, y + 6), "iron", (g) => ridge(g, `M409 ${y} L453 ${y}`, 8), 2.6);
      d.metal("M409 840 L452 840 L446 872 L431 900 L416 872Z", "iron", (g) => { ridge(g, "M408 848 L453 848", 8); ridge(g, "M431 858 L431 896", 7); }, 4);
    } },
    face: { behind(d) { d.at(904, 150, 6, 1.85, () => { const staff = poly(-18, 0, 18, 0, 18, 460, -18, 460); d.shape(staff, RED, 4); d.clip(staff, () => d.ink(hatch(22, (i) => [20, 16 + i * 20, -20, 30 + i * 20], 7))); greatNib(d, 4.6); }); } },
  },
  "scale-cloak": {
    room: 74, aside: 62, beyond: 24, frame: ["back", -46, 270, 504, 866], ripples: true,
    front: {
      behind(d) {
        d.shape(INSIDE, RED, 5); d.clip(INSIDE, () => d.ink(join(wedge(106, 874, 118, 700, 150, 560, 30, 0.3), wedge(232, 876, 226, 740, 234, 600, 40, 0.4), wedge(352, 880, 346, 720, 324, 560, 30, 0.3), wedge(420, 884, 404, 700, 362, 480, 14, 0.3), wedge(290, 880, 288, 800, 280, 700, 12, 0.3), wedge(178, 880, 184, 800, 196, 700, 12, 0.3))));
        d.ink("M342 322 C404 470 452 690 476 862 L424 862 C410 690 372 480 342 400Z"); tiles(d, "M340 318 L420 318 L540 920 L420 920Z", hang(330, 850, (v) => [344 + bend(0, 60, 82)(v), 356 + bend(0, 90, 142)(v)], 30, 24));
      },
      cloak(d) { const p = "M118 306 C66 372 6 560 -44 900 L70 900 C84 740 104 560 160 404 L164 316Z"; d.erase("M-10 560 L116 560 L116 676 L-10 676Z"); d.clip(INSIDE, () => d.ink("M0 556 L118 556 L118 680 L0 680Z", RED)); tiles(d, p, hang(322, 856, (v) => [bend(100, 24, -34)(v), bend(168, 108, 74)(v)], 32, 24)); },
      strap(d) { chain(d, [156, 352, 196, 392, 276, 392, 316, 348], 8, 2.6, "iron"); for (const [x, y, s] of [[146, 346, 1], [326, 342, -1]]) for (const a of [-34, 0, 34]) { const c = move("M-.34 -.5 C-.3 .1 -.12 .7 .1 1.1 C.3 .6 .36 .1 .34 -.5Z", x, y, a * s, 24); d.metal(c, "gold", (g) => ridge(g, c, 5), 3); } },
    },
    back: {
      cloak(d) {
        d.erase("M-60 300 L530 300 L530 832 L-60 832Z"); d.ink("M104 290 C66 420 -4 640 -30 812 L484 812 C458 640 410 420 360 290Z");
        tiles(d, "M90 286 L372 286 C420 420 470 640 540 900 L-90 900 C-4 640 46 420 90 286Z", hang(300, 812, (v) => [bend(104, 40, -14)(v), bend(360, 424, 466)(v)], 42, 27), { lean: 10 });
        for (let i = 10; i >= 0; i--) { const y = 322 + i * 46, s = 25 - i * 0.7, p = move("M0 -1.2 C.34 -.5 .5 .3 .22 1.3 L0 1.9 L-.22 1.3 C-.5 .3 -.34 -.5 0 -1.2Z", 232, y, 0, s); deep(d, p, 14); d.metal(p, "gold", (g) => { ridge(g, p, 5); ridge(g, `M232 ${y - s} L232 ${y + s * 1.7}`, 7); }, 3.4); }
      },
    },
    face: { cloak(d) { tiles(d, "M250 740 C196 790 130 830 70 940 L310 940 C316 870 334 826 380 800Z", hang(770, 960, (v) => [250 - 190 * v, 380 - 60 * v], 56, 50), { t: 6, lean: -30 }); tiles(d, "M796 730 C856 770 910 820 960 940 L750 940 C746 860 734 810 700 788Z", hang(758, 960, (v) => [700 + 50 * v, 810 + 160 * v], 56, 50), { t: 6, lean: -30 }); } },
  },
  "wing-bones": {
    above: 150, room: 60, beyond: 44, frame: ["front", -130, -160, 600, 640],
    front: { behind(d) { d.at(346, 362, 0, 1, () => wing(d, 5)); d.at(122, 366, 0, -1, () => wing(d, 5), 1); } },
    back: { back(d) { d.at(302, 322, 0, 0.98, () => wing(d, 5)); d.at(162, 322, 0, -0.98, () => wing(d, 5), 0.98); } },
    face: { behind(d) { d.at(852, 838, 4, 1.06, () => wing(d, 9.3)); d.at(166, 846, -3, -1.16, () => wing(d, 8.5), 1.16); } },
  },
  "golden-carp": {
    reach: 140, eyes: { front: [[-22, 704, -12, 0.7], [18, 30, 0, 0.9]], face: [[136, 744, -12, 1.24], [18, 30, 0, 0.9]] }, frame: ["front", -150, 636, 40, 776],
    loose: { front: { slot: "companion", sort: "swim", x: -22, y: 704, box: [-130, -66, 56, 66], turn: -12, size: 0.7, draw: (d) => carp(d) } },
    front: { near(d, look, live) { drops(d, [[-126, 768, 7, 60], [-104, 786, 9, 75], [-76, 794, 6, 84]]); if (!live) d.at(-22, 704, -12, 0.7, () => carp(d)); } },
    face: { near(d) { drops(d, [[-62, 690, 11, 205], [-32, 664, 15, 195], [4, 650, 10, 185]]); d.at(136, 744, -12, 1.24, () => carp(d, [0.9, -0.5])); } },
  },
  "iron-claws": { frame: ["front", 14, 600, 424, 896], ...shins("iron") },
};
