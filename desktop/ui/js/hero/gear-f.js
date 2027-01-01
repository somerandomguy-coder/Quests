// SPOILERS. Nam, please close this file: it draws what waits for you on the hero page.
import { INK, CREAM, TAU, rng } from "./ink.js";
import { RED, METALS, P, circle, oval, poly, join, move, wedge, hatch, groove, ridge, emboss, boss } from "./brush.js";
import { cubic, along, greave, LONG } from "./gear-b.js";
import { tiles, talons } from "./gear-d.js";

// ---------- Small tools ----------
/** A raised piece of gold with a soft round edge, as wide as `round`. */
export const gold = (d, p, { round = 3, top = 205, line = 1.2, kind = "gold" } = {}) => d.metal(p, kind, (g) => { g.fillStyle = `rgb(255,${top},0)`; g.fill(P(p)); g.lineJoin = g.lineCap = "round"; for (const [w, v] of [[2, 0.93], [1.5, 0.82], [1, 0.66], [0.55, 0.46]]) { g.strokeStyle = `rgb(255,${Math.round(top * v)},0)`; g.lineWidth = round * w; g.stroke(P(p)); } }, line);
/** A thin raised line of metal on ink. */
export function wire(d, p, w = 1, kind = "gold") {
  d.metalUsed = true; p = P(p); const line = (g, color, t, how) => { g.save(); if (how) g.globalCompositeOperation = how; g.strokeStyle = color; g.lineWidth = t; g.lineJoin = g.lineCap = "round"; g.stroke(p); g.restore(); };
  line(d.I, "#000", w, "destination-out"); for (const [k, v] of [[1, 130], [0.6, 180], [0.25, 225]]) line(d.M, `rgb(255,${v},0)`, w * k); line(d.K, `rgb(0,0,${40 * METALS[d.tint?.[kind] ?? kind]})`, w);
}
/** A lock of hair like a flame, from (0, 0) to the right: `l` long, `w` wide at its foot, its point bent up by `b`. */
export const flame = (l, w, b = 0) => `M0,${-w / 2} C${l * 0.28},${-w * 0.72 - b * 0.1} ${l * 0.62},${-w * 0.5 - b * 0.75} ${l},${-b} C${l * 0.7},${-b * 0.32} ${l * 0.52},${w * 0.34} 0,${w / 2}Z`;
/** A tapered limb through a few points. */
function limb(points, widths) {
  const p = new Path2D(), L = [], R = [];
  points.forEach(([x, y], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * widths[i], ny = ((b[0] - a[0]) / l) * widths[i]; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); });
  const all = [...L, ...R]; p.moveTo((all.at(-1)[0] + all[0][0]) / 2, (all.at(-1)[1] + all[0][1]) / 2); all.forEach((q, i) => { const n = all[(i + 1) % all.length]; p.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2); }); p.closePath(); return p;
}

// ---------- A long body ----------
/** A smooth way through points. `at(l)` gives the place after l units: x, y, the normal, and the direction. */
export function track(points) {
  const P0 = (i) => points[Math.max(0, Math.min(points.length - 1, i))], all = [];
  for (let i = 0; i < points.length - 1; i++) { const [a, b, c, e] = [P0(i - 1), P0(i), P0(i + 1), P0(i + 2)]; for (let j = 0; j < 20; j++) { const u = j / 20, f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u * u * u); all.push([f(0), f(1)]); } }
  all.push(points.at(-1)); const far = [0]; for (let i = 1; i < all.length; i++) far.push(far[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
  const long = far.at(-1), spot = (l) => { l = Math.max(0, Math.min(long, l)); let i = Math.min(far.length - 2, Math.floor((l / long) * (far.length - 1))); while (i > 0 && far[i] > l) i--; while (i < far.length - 2 && far[i + 1] < l) i++; const u = (l - far[i]) / (far[i + 1] - far[i] || 1); return [all[i][0] + (all[i + 1][0] - all[i][0]) * u, all[i][1] + (all[i + 1][1] - all[i][1]) * u]; };
  return { long, at(l) { const [x, y] = spot(l), [a, b] = [spot(l - 5), spot(l + 5)], dx = b[0] - a[0], dy = b[1] - a[1], q = Math.hypot(dx, dy) || 1; return [x, y, dy / q, -dx / q, Math.atan2(dy, dx)]; } };
}
const rad = Math.PI / 180, near = (list, u) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] < u) i++; const [[a, v], [b, w]] = [list[i], list[i + 1] ?? list[i]], q = Math.max(0, Math.min(1, (u - a) / (b - a || 1))); return v + (w - v) * q * q * (3 - 2 * q); };
/** A dragon's body along a way: black scales with gold edges, a gold mane along the back and gold plates below.
 *  `solid`: a body of gold with dark lines instead. `lines`: only thin lines of gold, this wide.
 *  `wide` and `roll` are lists of [part of the way, value]: half the width, and where the back is (90: on the left of the way, 0: towards you, -90: on the right). */
export function serpent(d, way, { from = 0, to = 1, wide, roll, t = 3, kind = "gold", mane = 1, halo = true, seed = 3, solid = false, lines = 0 }) {
  const a = from * way.long, b = to * way.long, W = (l) => near(wide, l / way.long), R = (l) => near(roll, l / way.long), next = rng(seed);
  const on = (l, q) => { const [x, y, nx, ny] = way.at(l); return [x + nx * q, y + ny * q]; }, edge = (f, g, step = 6) => { const p = new Path2D(); for (let l = a; l < b; l += step) p.lineTo(...on(l, f(l))); p.lineTo(...on(b, f(b))); if (g) { p.lineTo(...on(b, g(b))); for (let l = b - step; l > a; l -= step) p.lineTo(...on(l, g(l))); p.lineTo(...on(a, g(a))); p.closePath(); } return p; };
  const skin = edge(W, (l) => -W(l));
  // The mane: behind the body where it stands up, over it where the back is turned to you.
  const locks = [[], []], over = [[], []], cuts = []; let n = 0;
  for (let l = a + 4; l < b - 4; n++) { const w = W(l), r = R(l), s = Math.sin(r * rad), [x, y, , , turn] = way.at(l), up = Math.abs(s), long = w * (1.35 + (n % 2) * 0.28 + next() * 0.1) * mane, lean = (0.2 + 0.34 * up) * (s < 0 ? 1 : -1), [X, Y] = on(l, w * s * 0.86), q = s < 0 ? -1 : 1;
    const p = move(flame(1, 0.62, 0.26), X, Y, (turn + lean) / rad, long, long * q); (up > 0.55 ? locks : over)[n % 2].push(p); cuts.push([up > 0.55, move("M.22 .02 C.44 .02 .62 -.06 .8 -.17", X, Y, (turn + lean) / rad, long, long * q)]); l += w * 0.92; }
  const hair = (list, high) => {
    if (lines) { for (const some of list) if (some.length) { const p = join(some); d.ink(p); wire(d, p, lines, kind); } return; }
    for (const some of list) if (some.length) { const p = join(some); if (halo) d.line(p, t * 3.4, CREAM); } for (const some of list) if (some.length) gold(d, join(some), { round: W(a) * 0.2, line: t, kind }); d.line(join(cuts.filter((c) => c[0] === high).map((c) => c[1])), t * 0.5); };
  if (halo && !lines) d.line(skin, t * 3.4, CREAM); hair(locks, true); if (lines) { d.ink(skin); wire(d, skin, lines, kind); } else if (solid) d.metal(skin, kind, (g) => ridge(g, edge(() => 0), W(a) * 1.9), t); else d.outline(skin, t).ink(skin).bare(skin);
  // Scales, as if around a pipe: what lies to the side gets narrower.
  const scales = new Path2D(), ring = 28, half = 112; let row = 0;
  for (let l = a; l < b; row++) { const w = W(l), r = R(l), long = w * 0.62; for (let k = -5; k <= 5; k++) { const v = k * ring + (row % 2) * ring * 0.5; if (Math.abs(v) > half) continue; const f = r + v; if (Math.cos(f * rad) < 0.12) continue; const q0 = w * Math.sin(Math.max(-90, f - ring * 0.44) * rad), q1 = w * Math.sin(Math.min(90, f + ring * 0.44) * rad), m = (q0 + q1) / 2; scales.moveTo(...on(l, q0)); scales.bezierCurveTo(...on(l + long, q0 + (m - q0) * 0.1), ...on(l + long, q1 + (m - q1) * 0.1), ...on(l, q1)); } l += w * 0.56; }
  if (solid) { const g = d.M; d.clip(skin, () => { groove(g, scales, W(a) * 0.16, 30); d.line(scales, t * 0.5); }); } else d.clip(skin, () => wire(d, scales, lines || W(a) * 0.08, kind));
  // The plates below.
  const low = (l) => { const c = R(l) + (R(l) >= 0 ? -180 : 180), s = R(l) >= 0 ? 1 : -1, v = c + s * 68; return v * s <= -90 ? null : W(l) * Math.sin(v * rad); }, rim = (l) => (R(l) >= 0 ? -1 : 1) * W(l);
  let part = []; const runs = []; for (let l = a; l <= b; l += 4) { if (low(l) === null) { if (part.length > 2) runs.push(part); part = []; } else part.push(l); } if (part.length > 2) runs.push(part);
  for (const some of runs) {
    const p = new Path2D(), inner = new Path2D(); for (const l of some) { p.lineTo(...on(l, low(l))); inner.lineTo(...on(l, low(l))); } for (const l of [...some].reverse()) p.lineTo(...on(l, rim(l))); p.closePath();
    const cross = [], bumps = []; for (let l = some[0]; l < some.at(-1); ) { const w = W(l), [x1, y1] = on(l, low(l)), [x3, y3] = on(l - w * 0.1, rim(l) * 1.02), [x2, y2] = on(l + w * 0.14, (low(l) + rim(l)) / 2), c = new Path2D(); c.moveTo(x1, y1); c.quadraticCurveTo(x2, y2, x3, y3); cross.push(c); const e = new Path2D(), g = w * 0.22; e.moveTo(...on(l + g, low(l))); e.quadraticCurveTo(...on(l + g + w * 0.14, (low(l) + rim(l)) / 2), ...on(l + g - w * 0.1, rim(l) * 1.02)); bumps.push(e); l += w * 0.5; }
    if (lines) { d.ink(p); wire(d, join(p, ...cross), lines, kind); continue; }
    d.metal(p, kind, (g) => { ridge(g, join(bumps), W(some[0]) * 0.4); groove(g, join(cross), W(some[0]) * 0.1, 30); }, 0); d.line(join(cross), t * 0.55); d.line(inner, t * 0.9); d.line(p, t * 0.5);
  }
  hair(over, false); return d;
}
/** The end of a tail, or any bundle of flames, from (x, y) in the direction `turn`. */
export function brushTail(d, x, y, turn, size, t, kind = "gold") { d.at(x, y, turn, size, () => { const T = t / size, all = [[-0.62, 34, 9, 7], [0.6, 34, 9, -7], [-0.28, 42, 10, 5], [0.3, 42, 10, -5], [0, 50, 12, 2]].map(([a, l, w, b]) => [move(flame(l, w, b), 0, 0, a / rad), a, l, b]); d.line(join(all.map((q) => q[0])), T * 3.4, CREAM); for (const [p, a, l, b] of all) { gold(d, p, { round: 2.4, line: T, kind }); d.line(move(`M8 0 C${l * 0.4} ${-b * 0.1} ${l * 0.6} ${-b * 0.4} ${l * 0.8} ${-b * 0.66}`, 0, 0, a / rad), T * 0.5); } d.ink("M-6 -8 C4 -8 9 -3 11 0 C9 3 4 8 -6 8Z"); }); }
/** A short leg, fixed at (x, y), that reaches down and holds on to something. */
export function leg(d, x, y, turn, size, t, s = 1, kind = "gold") {
  d.at(x, y, turn, size * s, () => {
    const T = t / size; const arm = "M0 0 C9 3 12 10 8 17 C6 20 4 22 4 24", claws = [[1, 24, 2.5], [3.6, 26, 1.95], [7, 26, 1.35], [9.4, 23.4, 0.75]].map(([X, Y, a]) => [move("M-3,-2.6 C1,-3 4,-2 5.4,0 C4,2.4 0,3 -3,2.6Z", X, Y, a / rad), move("M3.2,-2.4 C7.4,-2.3 11,0 12,4 C9,2.6 6,2.5 3,2.5Z", X, Y, a / rad)]), lock = move(flame(15, 8, 3), 11, 8, -28);
    d.line(arm, 9.6 + T * 3, CREAM); d.line(join([...claws.flat(), lock]), T * 3.2, CREAM); gold(d, lock, { round: 2, line: T }); d.line(arm, 9.6); d.ink(oval(-2, -3, 9.4, 8.4, 0.3)); wire(d, "M-9 2 C-10 -5 -4 -9.8 2 -9 C6.4 -8.4 8.6 -5 9.4 -1 M1.5 3.6 C5.5 5 7.6 8.8 6.4 13 M5 2.2 C9.6 4.6 11.6 9 10.2 13.8 M3.4 16 C5.6 17 7 17.6 8.6 17", 1.1, kind);
    for (const [toe, nail] of claws) { gold(d, nail, { round: 1.1, line: T * 0.8, kind }); d.ink(toe); }
  }, size);
}

// ---------- Its head ----------
export const LOOK = [[-21, 0, 13.6], [21, 0, 13.6]];
const locks = (d, x, y, a, l, w, b, T, round = 3.6) => { const p = move(flame(l, w, b), x, y, a / rad); gold(d, p, { round, line: T }); d.line(move(`M6 0 C${l * 0.35} ${-b * 0.08} ${l * 0.6} ${-b * 0.4} ${l * 0.84} ${-b * 0.7}`, x, y, a / rad), T * 0.5); };
/** The face from the front, 180 wide, with its middle between the eyes. `gaze` is where it looks. */
export function visage(d, x, y, turn, size, t, gaze = [0, 0]) {
  d.at(x, y, turn, size, () => {
    const T = t / size, r = rng(8), pair = (f) => { for (const m of [-1, 1]) d.at(0, 0, 0, m, () => f(m), 1); };
    // The mane in two rows, behind everything.
    const far = [], close = []; for (let i = 0; i < 9; i++) { const a = -1.32 + i * 0.315; far.push([Math.cos(a) * 26, -2 + Math.sin(a) * 30, a, 56 - Math.abs(i - 4) * 2.2 + (i % 2) * 6, 21, (i < 4 ? 11 : -11) * (0.7 + r() * 0.5)]); } for (let i = 0; i < 8; i++) { const a = -1.05 + i * 0.3; close.push([Math.cos(a) * 25, 2 + Math.sin(a) * 30, a, 38 + (i % 2) * 6, 17, (i < 3 ? 8 : -8) * (0.7 + r() * 0.5)]); }
    const whole = join(far.map(([X, Y, a, l, w, b]) => move(flame(l, w, b), X, Y, a / rad))); pair(() => d.line(whole, T * 3.4, CREAM));
    // Whiskers: long and thin, each with a drop of ink at its end.
    for (const q of far) pair(() => locks(d, ...q, T, 4.4)); for (const q of close) pair(() => locks(d, ...q, T));
    locks(d, 0, 48, 1.57, 34, 15, 0, T); pair(() => { locks(d, 8, 47, 1.32, 30, 13, -5, T); locks(d, 17, 44, 1.02, 27, 12, -6, T); });
    // Horns with one branch, and ears.
    pair(() => { const beam = limb([[12, -26], [17, -44], [28, -58], [46, -69]], [6, 5, 3.8, 0.8]), twig = limb([[19, -47], [18, -61], [24, -76]], [3.5, 2.7, 0.7]), both = join(beam, twig); d.line(both, T * 4.4, CREAM).outline(both, T * 1.05).ink(both, CREAM); d.line("M8.6,-36 C12,-38.6 18,-38.4 21,-36.6 M12,-43 C15,-45.4 20,-45.4 23,-43 M17,-50 C20,-52.6 25,-52 28,-49.6", T * 0.6); });
    pair(() => { d.ink("M33,-22 C42,-34 54,-38 62,-36 C60,-25 50,-14 37,-11Z"); gold(d, "M38,-20 C44,-28 51,-32 57,-32.6 C54,-25 47,-18 39.6,-15.6Z", { round: 2, line: 0.4 }); });
    const face = "M0,-36 C18,-38 34,-30 38,-16 C41,-4 37,8 30,16 C32,24 32,34 25,41 C18,48 8,50 0,50 C-8,50 -18,48 -25,41 C-32,34 -32,24 -30,16 C-37,8 -41,-4 -38,-16 C-34,-30 -18,-38 0,-36Z"; d.line(face, Math.max(2.4, T * 1.1), CREAM); d.ink(face).bare(face);
    const brow = []; for (let row = 0; row < 3; row++) for (let i = -3; i <= 3; i++) { const X = i * 8 + (row % 2) * 4, Y = -31 + row * 5.4 + X * X * 0.006; if (Math.abs(X) < 24 - row * 5) brow.push(`M${X - 4},${Y - 1} C${X - 3.4},${Y + 4.4} ${X + 3.4},${Y + 4.4} ${X + 4},${Y - 1}`); } wire(d, join(brow), 1.1);
    for (const [X, Y, q] of LOOK) { d.ink(circle(X, Y, q), CREAM); d.ink(circle(X + gaze[0] * q * 0.42, Y + gaze[1] * q * 0.42, q * 0.5)); }
    pair(() => { gold(d, "M5,-9 C8,-17 16,-21 25,-19 C34,-17 41,-21 47,-33 C51,-18 44,-7 33,-9 C25,-11 15,-13.6 5,-9Z", { round: 3, line: Math.min(1.4, T * 0.8) }); wire(d, "M35.6,8 C33,14 28.6,17 23,18 M36.4,-6 C38,1 37,5 35.6,8", 1.2); });
    for (const [Y, w] of [[-2, 4], [5, 4.8], [12, 6]]) gold(d, `M${-w},${Y} C${-w * 0.5},${Y - 3} ${w * 0.5},${Y - 3} ${w},${Y} C${w * 0.6},${Y + 4.2} ${-w * 0.6},${Y + 4.2} ${-w},${Y}Z`, { round: 1.8, line: 0.6 });
    gold(d, "M0,18 C7,15.6 14,18 20,23 C25,27 23,33 17,33 C12,33 11,29.6 7.4,29 C4,28.4 2,30.6 0,30.6 C-2,30.6 -4,28.4 -7.4,29 C-11,29.6 -12,33 -17,33 C-23,33 -25,27 -20,23 C-14,18 -7,15.6 0,18Z", { round: 3.4, line: 0.8 }); pair(() => d.ink("M10.6,25.6 C13,22.6 18,23.6 19,27 C17,29.6 12.6,29.6 10.6,25.6Z"));
    // A quiet smile, and two small teeth.
    wire(d, "M-27,31 C-24,38 -14,41.6 0,39.6 C14,41.6 24,38 27,31", 1.7); pair(() => { d.ink("M13,40.2 L18.6,38.6 L16.8,45Z", CREAM); wire(d, "M27,31 C29.6,30 30.4,27.6 29.6,25.4", 1.4); wire(d, "M7,45.4 C11,46 15,45 18.6,43", 0.9); });
  });
}
/** The face from the side, looking to the left, in thin lines of gold. The neck joins at (0, 0) and is 16 high there. */
export function profile(d, x, y, turn, size, w, flip = 1) {
  d.at(x, y, turn, size, () => d.at(-74, -42, 0, 1, () => {
    const lw = w / size, draw = (p, q = lw) => { d.ink(p); wire(d, p, q); }, lock = (X, Y, a, l, b, c) => { draw(move(flame(l, b, c), X, Y, a / rad)); wire(d, move(`M4 0 C${l * 0.4} ${-c * 0.1} ${l * 0.6} ${-c * 0.4} ${l * 0.8} ${-c * 0.66}`, X, Y, a / rad), lw * 0.8); };
    for (const q of [[60, 29, -0.62, 34, 10, 6], [63, 34, -0.3, 32, 10, 6], [60, 54, 0.62, 32, 10, -6], [63, 49, 0.28, 32, 10, -5], [38, 57, 1.35, 15, 6, -3], [46, 57, 1.1, 20, 7, -4], [54, 56, 0.85, 26, 8, -5]]) lock(...q);
    for (const [X, Y, a, k] of [[60, 23, 0.16, 0.86], [53, 20, 0, 1]]) { const m = new DOMMatrix().translate(X, Y).rotate(a / rad).scale(k), p = new Path2D(); p.addPath(join(limb([[0, 4], [3, -5], [10, -12], [24, -17]], [3.2, 2.8, 2, 0.5]), limb([[5, -7], [6, -13], [11, -20]], [2, 1.5, 0.4])), m); d.ink(p, CREAM); }
    draw(P("M82,33 C72,27 62,21 51,20 C43,19.4 39,23 34,26.5 C27,29 18,27.6 10.6,29.6 C4.6,31.4 3.4,37.6 7.4,40.6 C14,44 26,43 35,45 C42,47 44,52 54,53 C64,53.6 74,52 82,50Z")); draw(P("M50,48 C42,50.4 30,49 21,46.4 C15,45 11,46 10.4,48.6 C13,54 25,57.6 37,58.2 C50,58.6 60,56 68,49Z"));
    d.ink("M12,43.4 C22,45.6 34,46 44,50 C33,50.6 21,48.6 12,46.2Z", RED); for (const X of [14.5, 19.6]) d.ink(`M${X},42.4 l2.8,.6 l-1.7,4.6Z`, CREAM);
    wire(d, "M30,30.4 C25,32.6 20,32.2 15,32 M32,33.8 C26,36 21,35.8 17,35.6 M11,42 C22,44.4 33,44 41,47.6 C45,50 49,51.4 54,51", lw); wire(d, join([[58, 34], [64, 36], [70, 38.5], [61, 41], [67, 43.5], [56, 46], [73, 45]].map(([X, Y]) => `M${X - 1.6},${Y - 2.5} C${X + 3.4},${Y - 2.2} ${X + 3.4},${Y + 2.2} ${X - 1.6},${Y + 2.5}`)), lw);
    draw(P("M12.4,29.6 C8.6,26.4 4,29 4.6,33 C6.4,31.6 9,32 9.8,34.4 C12.4,34.4 14.4,32 12.4,29.6Z")); d.ink(circle(43.4, 31.4, 6.6)).ink(circle(43.4, 31.4, 5.6), CREAM).ink(circle(41.4, 31.9, 2.7)); draw(P("M33.6,27 C36.6,21.6 43,20 49,22.6 C55,25 60,22 64,14 C65,24 59,30 51,28.4 C45,27 39.6,24.6 33.6,27Z"));
    for (const way of [[9, 33, -14, 24, -20, 48, -34, 40], [10, 37, -8, 44, -6, 66, -24, 70]]) { const p = along(way, (u) => 1.3 * (1 - u) + 0.3, (u) => -1.3 * (1 - u) - 0.3, 24); d.line(p, 1.6); wire(d, along(way, 0, 0), lw * 1.1); }
  }), size * flip);
}
/** Two long whiskers from its nose, and a drop of ink at each end. `ways`: curves of four points. */
export function whiskers(d, ways, w, t) {
  for (const way of ways) { const p = along(way, (u) => w * (1 - u * 0.7), (u) => -w * (1 - u * 0.7), 30), [x, y] = way.slice(6), q = move("M0 -1.5 C.5 -.7 .9 -.3 .9 .2 C.9 .8 .5 1.1 0 1.1 C-.5 1.1 -.9 .8 -.9 .2 C-.9 -.3 -.5 -.7 0 -1.5Z", x, y + w * 4, 0, w * 3.4); d.line(join(p, q), t * 3, CREAM); gold(d, p, { round: w * 0.5, line: t * 0.7 }); d.ink(q); d.ink(circle(x - w * 1, y + w * 3.6, w * 0.7), CREAM); }
}

// ---------- A helmet like a dragon's brow ----------
/** A pearl: cream, with a soft shade, a light spot and a ring of its own. */
export function pearl(d, x, y, r, t) {
  const g = d.I, p = circle(x, y, r), s = g.createRadialGradient(x - r * 0.34, y - r * 0.4, r * 0.05, x, y, r * 1.05); for (const [k, c] of [[0, "#fffdf6"], [0.45, "#f8eeda"], [0.78, "#dcc9a8"], [1, "#b89d78"]]) s.addColorStop(k, c); d.outline(p, t).ink(p, s);
  d.ink(oval(x - r * 0.36, y - r * 0.42, r * 0.2, r * 0.13, -0.7), "#fff"); d.ink(wedge(x + r * 0.62, y + r * 0.5, x + r * 0.3, y + r * 0.86, x - r * 0.3, y + r * 0.8, r * 0.1, 0.5), "#a3875f");
}
const mirror = (way) => way.map((v, i) => (i % 2 ? v : -v)), FEELER = [100, -22, 196, 8, 214, -104, 160, -208];
/** One long thin whisker of gold, with a cream edge so that it can be seen on everything. */
function feeler(d, way, w, t) { const p = along(way, (u) => w * (1 - u) ** 0.6 + 1, (u) => -w * (1 - u) ** 0.6 - 1, 36), [x, y] = way.slice(6), tip = circle(x, y, w * 0.62); d.line(join(p, tip), t * 3.2, CREAM); gold(d, p, { round: w * 0.7, line: t, top: 225 }); gold(d, tip, { round: w * 0.5, line: t * 0.9, top: 230 }); }
/** A tongue of fire that hangs: a row of them makes a cheek plate. */
const tongue = (d, x, y, a, l, w, b, T) => { const p = move(flame(l, w, b), x, y, a); gold(d, p, { round: w * 0.22, line: T, top: 215 }); d.line(move(`M${l * 0.1} 0 C${l * 0.4} ${-b * 0.1} ${l * 0.6} ${-b * 0.4} ${l * 0.84} ${-b * 0.7}`, x, y, a), T * 0.45); };
/** Made like the other helmets: 232 wide at x = 0, and the face stays free. */
function dragonBrow(d, { cx, cy, size, turn = 0, t = 5, backside = false, gem = false }) {
  d.at(cx, cy, turn, size, () => {
    const T = t / size, sides = (f) => { for (const s of [1, -1]) d.at(0, 0, 0, s, () => f(s), 1); };
    // The high knot, on a collar like a flower.
    const knot = "M0 -214 C6 -192 26 -178 26 -156 C26 -140 15 -130 0 -130 C-15 -130 -26 -140 -26 -156 C-26 -178 -6 -192 0 -214Z", cup = "M-34 -140 C-24 -134 -12 -132 0 -138 C12 -132 24 -134 34 -140 C34 -122 24 -108 0 -106 C-24 -108 -34 -122 -34 -140Z"; d.line(join(knot, cup), T * 3.4, CREAM);
    gold(d, knot, { round: 7, line: T, top: 225 }); d.line("M0 -204 C-4 -184 -14 -172 -13 -152 M0 -204 C4 -184 14 -172 13 -152", T * 0.45); gold(d, cup, { round: 4, line: T }); d.line("M-12 -134 C-12 -124 -8 -114 -4 -108 M12 -134 C12 -124 8 -114 4 -108", T * 0.45);
    const dome = backside ? "M-119 34 C-130 -50 -84 -116 0 -116 C84 -116 130 -50 119 34 C80 58 -80 58 -119 34Z" : "M-117 20 C-128 -62 -84 -116 0 -116 C84 -116 128 -62 117 20 C80 6 -80 6 -117 20Z"; d.metal(dome, "gold", (g) => ridge(g, dome, 8), T);
    const rows = []; for (let y = -112; y < (backside ? 46 : 16); y += 19) { const e = 122 * Math.sqrt(Math.max(0.05, 1 - ((y + 2) / -122) ** 2 * (y < 0 ? 1 : 0))); rows.push([y, -e, e, 14.5]); } tiles(d, dome, rows, { kind: "gold", rim: null, t: T * 0.62, lean: 26 });
    d.clip(dome, () => d.ink(hatch(11, (i) => [128, -66 + i * 11, 102 - (i % 3) * 6, -62 + i * 11], T * 1.15))); d.line(dome, T * 0.9);
    const crest = "M-11 -118 L11 -118 L15 -44 L-15 -44Z"; d.metal(crest, "gold", (g) => { ridge(g, "M0 -122 L0 -44", 13); for (let y = -106; y < -48; y += 14) groove(g, `M-16 ${y} L16 ${y}`, 2.4, 40); }, T * 0.9); d.line("M-12 -104 L12 -104 M-12.6 -90 L12.6 -90 M-13.4 -76 L13.4 -76 M-14 -62 L14 -62", T * 0.45);
    if (backside) {
      // A neck guard in three rows, laced with red, and the cord in a bow.
      for (let i = 2; i >= 0; i--) { const y = 30 + i * 26, w = 118 + i * 9, p = `M${-w} ${y} C${-w * 0.5} ${y + 26} ${w * 0.5} ${y + 26} ${w} ${y} L${w + 9} ${y + 30} C${w * 0.5} ${y + 60} ${-w * 0.5} ${y + 60} ${-w - 9} ${y + 30}Z`, f = cubic([-w - 4, y + 15, -w * 0.5, y + 43, w * 0.5, y + 43, w + 4, y + 15]); d.metal(p, "gold", (g) => { ridge(g, p, 5); for (let k = 1; k < 17; k++) { const [x, Y] = f(k / 17); groove(g, `M${x} ${Y - 20} L${x * 1.02} ${Y + 20}`, 2.6, 34); } }, T * 0.9);
        const lace = []; for (let k = 0; k < 17; k++) { const [x, Y] = f((k + 0.5) / 17); lace.push(`M${x} ${Y - 11} L${x} ${Y + 3}`); } d.line(join(lace), T * 1.5); d.line(join(lace), T * 0.95, RED); }
      for (const s of [-1, 1]) d.shape(`M0 62 C${s * 16} 40 ${s * 44} 38 ${s * 46} 54 C${s * 46} 70 ${s * 18} 76 0 66Z`, RED, T * 0.7).shape(`M${s * 3} 68 C${s * 12} 88 ${s * 10} 104 ${s * 22} 120 L${s * 8} 122 C${s * 2} 104 ${s * 2} 88 ${s * -3} 70Z`, RED, T * 0.7); d.shape(oval(0, 65, 9, 8), RED, T * 0.7);
      return sides((s) => { feeler(d, FEELER, 6.4, T * 0.8); d.metal(oval(104, -22, 15, 20, 0.2), "gold", (g) => { ridge(g, oval(104, -22, 11, 16, 0.2), 6); boss(g, 104, -22, 7); }, T * 0.8); });
    }
    sides(() => {
      // A cheek plate of fire.
      for (const q of [[112, 10, 62, 84, 30, -12], [104, 24, 84, 100, 30, 10], [93, 16, 101, 74, 26, 12], [116, -8, 40, 58, 26, -12]]) d.line(move(flame(...q.slice(3)), q[0], q[1], q[2]), T * 3, CREAM);
      for (const q of [[116, -8, 40, 58, 26, -12], [112, 10, 62, 84, 30, -12], [93, 16, 101, 74, 26, 12], [104, 24, 84, 100, 30, 10]]) tongue(d, ...q, T * 0.9);
      feeler(d, FEELER, 6.4, T * 0.8);
      // The brow itself: heavy, curled, and it rises at the end like a flame.
      const lash = "M16 10 C34 -10 56 -14 78 -8 C98 -3 112 -14 124 -46 C140 -14 134 22 110 30 C88 36 64 20 46 22 C34 23 26 26 18 26Z"; gold(d, lash, { round: 6, line: T, top: 222 }); d.line("M30 14 C50 2 66 4 84 10 C102 14 116 4 124 -18 M40 20 C54 12 68 14 84 20", T * 0.5);
      gold(d, "M18 -14 C28 -38 52 -52 82 -46 C96 -42 104 -52 106 -66 C120 -48 114 -26 94 -22 C74 -20 54 -30 38 -14 C32 -8 24 -6 18 -4Z", { round: 5, line: T * 0.9, top: 212 }); d.line("M30 -14 C44 -34 62 -38 84 -32 C98 -30 106 -38 109 -50", T * 0.45);
      d.metal(oval(106, -24, 14, 18, 0.3), "gold", (g) => { ridge(g, oval(106, -24, 10, 14, 0.3), 6); boss(g, 106, -24, 6); }, T * 0.8);
      // A red cord with a tassel hangs from it.
      d.line("M110 -10 C114 4 113 16 111 26", T * 1.9).line("M110 -10 C114 4 113 16 111 26", T * 0.9, RED); d.shape("M105 24 C109 20 114 20 117 24 L122 66 L115 62 L111 68 L106 62 L100 65Z", RED, T * 0.8); d.line("M109 34 L108 58 M114 34 L116 58", T * 0.45); d.line("M104 30 L118 30", T * 0.9, CREAM);
    });
    // The nose, and above it the place that waits for something round.
    gold(d, "M0 0 C10 2 18 8 22 18 C26 30 16 38 8 32 C5 29 -5 29 -8 32 C-16 38 -26 30 -22 18 C-18 8 -10 2 0 0Z", { round: 4, line: T * 0.9, top: 222 }); d.ink(join(oval(-13, 25, 4, 3, 0.4), oval(13, 25, 4, 3, -0.4)));
    for (const [a, l] of [[-90, 50], [-132, 40], [-48, 40], [-166, 32], [-14, 32]]) { const r = (a * Math.PI) / 180; tongue(d, Math.cos(r) * 16, -32 + Math.sin(r) * 16, a, l - 6, 17, a < -90 ? 4 : a > -90 ? -4 : 0, T * 0.8); }
    d.metal(circle(0, -32, 26), "gold", (g) => { ridge(g, circle(0, -32, 21.5), 8); for (let i = 0; i < 12; i++) boss(g, Math.cos((i / 12) * TAU) * 21.5, -32 + Math.sin((i / 12) * TAU) * 21.5, 2.4); }, T * 0.9);
    if (gem) pearl(d, 0, -32, 15.5, T * 0.6); else { d.ink(circle(0, -32, 16)); d.ink(wedge(-10, -22, -14, -32, -6, -43, 2.6, 0.5), CREAM); }
  });
}
// ---------- Armour made of pages ----------
/** One row of small upright plates between two edges. `sag`: how much lower its middle hangs. */
function leaves(d, { y, h, l, r, sag = 0, n }, t, lines = true) {
  const f = (u) => [l + (r - l) * u, y + 4 * sag * u * (1 - u)], w = (r - l) / n, all = [], cuts = [], words = []; d.metalUsed = true;
  for (let i = 0; i < n; i++) { const [x, Y] = f((i + 0.5) / n), lean = Math.atan2(4 * sag * (1 - 2 * ((i + 0.5) / n)), r - l) / rad, q = move(`M-.47 -.5 C-.47 -.62 .47 -.62 .47 -.5 L.47 .5 C.47 .56 -.47 .56 -.47 .5Z`, x, Y, lean, w, h); all.push(q); if (lines) words.push(move("M-.24 -.2 L.24 -.2 M-.24 .06 L.14 .06", x, Y, lean, w, h)); cuts.push([x, Y, lean]); }
  const whole = join(all); d.metal(whole, "gold", (g) => { g.lineCap = "butt"; for (const [k, v] of [[0.9, 92], [0.66, 168], [0.36, 205]]) { g.strokeStyle = `rgb(255,${v},0)`; g.lineWidth = w * k; g.beginPath(); for (const [x, Y] of cuts) { g.moveTo(x, Y - h); g.lineTo(x, Y + h); } g.stroke(); } if (lines) groove(g, join(words), w * 0.09, 40); }, t); if (lines) d.line(join(words), Math.min(t * 0.42, w * 0.1));
  return cuts;
}
/** Rows from the top down, joined with red cord, on cream cloth. `edge(v)` gives both sides at each height. */
function pages(d, { top, foot, rows, edge, sag = 0, plate = 13, t = 2.4, lines = true }) {
  const step = (foot - top) / rows, h = step * 0.74, at = (i) => { const [l, r] = edge((i + 0.5) / rows); return { y: top + step * (i + 0.5), h, l, r, sag, n: Math.max(2, Math.round((r - l) / plate)) }; };
  for (let i = rows - 1; i >= 0; i--) { const row = at(i), spots = leaves(d, row, t, lines); if (i === rows - 1) continue; const lace = []; for (const [x, y] of spots) for (const s of [-0.17, 0.17]) lace.push(`M${x + s * plate} ${y + h * 0.3} L${x + s * plate} ${y + h * 0.62 + step * 0.34}`); d.line(join(lace), plate * 0.25 + t * 0.5); d.line(join(lace), plate * 0.25, RED); }
}
/** A large square board of the same for a shoulder, 92 wide and 138 high, its upper edge at (0, 0). */
function board(d, x, y, turn, size, t, s = 1, rows = 5) {
  d.at(x, y, turn, size * s, () => {
    const T = t / size, long = 20 + rows * 23.5, back = `M-44 6 L44 6 L50 ${long} L-50 ${long}Z`; d.line(back, T * 3.4, CREAM); d.shape(back, CREAM, T); pages(d, { top: 18, foot: long - 2, rows, edge: (v) => [-43 - v * 4, 43 + v * 4], plate: 12.4, t: T * 0.5 });
    const cap = "M-50 -4 C-24 -16 24 -16 50 -4 L50 18 C24 8 -24 8 -50 18Z"; d.line(cap, T * 3, CREAM); d.metal(cap, "gold", (g) => { ridge(g, cap, 6); boss(g, -32, 3, 5); boss(g, 32, 3, 5); boss(g, 0, -1, 6); }, T); d.clip(back, () => d.ink(hatch(7, (i) => [54, 40 + i * 14, 38 - (i % 2) * 4, 44 + i * 14], T * 0.9)));
  }, size);
}
// ---------- A pen with a dragon around it ----------
/** The nib and the head that holds it. Its throat is at (0, 0), the point of the nib 236 above. */
function dragonNib(d, t) {
  const nib = "M0 -236 C8 -196 38 -150 37 -98 C36 -66 22 -46 18 -16 L-18 -16 C-22 -46 -36 -66 -37 -98 C-38 -150 -8 -196 0 -236Z", curls = [1, -1].map((s) => `M${s * 10} -40 C${s * 26} -58 ${s * 30} -84 ${s * 22} -98 C${s * 16} -108 ${s * 6} -100 ${s * 10} -92 C${s * 13} -88 ${s * 18} -90 ${s * 17} -95 M${s * 7} -128 C${s * 20} -124 ${s * 28} -112 ${s * 28} -100 M${s * 4} -196 C${s * 12} -172 ${s * 24} -148 ${s * 27} -126`).join(" ");
  const mane = [[16, 20, 62, 46, 16, -8], [26, 12, 34, 44, 15, -8], [32, 2, 8, 36, 13, -6], [-14, 22, 116, 42, 15, 8], [-25, 12, 146, 34, 13, 6], [2, 26, 90, 50, 17, -4]].map(([x, y, a, ...f]) => [move(flame(...f), x, y, a), move(`M6 0 C${f[0] * 0.4} ${-f[2] * 0.1} ${f[0] * 0.6} ${-f[2] * 0.4} ${f[0] * 0.84} ${-f[2] * 0.7}`, x, y, a)]);
  const upper = "M-4 30 C16 34 38 22 40 2 C41 -10 37 -20 41 -32 C45 -42 42 -56 31 -55 C21 -54 19 -44 21 -34 C22 -18 14 -6 0 -2Z", lower = "M4 30 C-16 32 -34 20 -35 2 C-36 -10 -39 -16 -36 -26 C-32 -36 -22 -34 -21 -24 C-20 -12 -12 -4 0 -2Z";
  d.line(join(nib, upper, lower, ...mane.map((m) => m[0])), t * 3, CREAM);
  for (const [p, q] of mane) { gold(d, p, { round: 3.4, line: t * 0.8 }); d.line(q, t * 0.4); }
  const horns = join(limb([[26, 8], [46, 10], [61, 24], [67, 50]], [6.4, 5.4, 3.8, 0.9]), limb([[48, 12], [63, 6], [79, 12]], [3.6, 2.8, 0.7])); d.line(horns, t * 3.4, CREAM).outline(horns, t * 0.8).ink(horns, CREAM).line("M36 4 L35 13 M42 5 L40 14", t * 0.5);
  d.shape("M-24 -30 C-18 -4 16 -2 24 -38 L30 8 L-28 8Z", RED, t * 0.6);
  d.metal(nib, "gold", (g) => { ridge(g, nib, 8); groove(g, curls, 2.6, 40); groove(g, "M0 -226 L0 -112", 4, 24); }, t); d.line("M0 -222 L0 -114", t * 0.55); d.line(curls, t * 0.36); d.ink(circle(0, -108, 6.5)); d.clip(nib, () => d.ink(hatch(9, (i) => [42, -142 + i * 10, 26 - i * 1.4, -138 + i * 10], t))); d.ink(wedge(-29, -100, -27, -150, -7, -196, t * 0.9), CREAM);
  for (const [p, x] of [[lower, -1], [upper, 1]]) { gold(d, p, { round: 6, line: t, top: 220 }); d.ink(`M${x * 22} -28 L${x * 11} -34 L${x * 20} -18Z`, CREAM).line(`M${x * 22} -28 L${x * 11} -34 L${x * 20} -18Z`, t * 0.45); }
  d.line("M30 -48 C26 -47 25 -43 27 -40 M36 -24 C33 -12 32 -4 27 6 M-30 -20 C-31 -8 -28 4 -18 14 M8 20 C18 18 27 10 30 0", t * 0.5); d.ink(circle(35, -47, 2.6));
  d.ink(circle(23, -3, 9.6), INK).ink(circle(23, -3, 7.8), CREAM).ink(circle(24, -6, 3.8)); gold(d, "M9 5 C10 -10 20 -19 35 -19 C31 -12 29 -12 22 -11 C16 -9 13 -4 9 5Z", { round: 2, line: t * 0.6, top: 225 });
}
/** A long red tassel, hanging from (0, 0). About 30 x 128. */
function tassel(d) {
  d.line("M0 0 L0 26", 3.6, RED); d.metal(circle(0, 30, 10), "gold", (g) => boss(g, 0, 30, 9), 3); const p = "M-7 38 L7 38 C10 66 14 96 17 122 L10 116 L6 126 L0 118 L-6 127 L-10 116 L-17 123 C-14 96 -10 66 -7 38Z"; d.shape(p, RED, 3); d.line("M-3 50 C-5 76 -7 96 -9 112 M1 50 L0 114 M5 52 C7 76 9 96 10 108", 1.6); d.metal("M-9 38 L9 38 L10 48 L-10 48Z", "gold", (g) => ridge(g, "M-10 43 L10 43", 7), 2.4);
}
/** A way that winds around a staff at x, and the parts of it that lie in front. */
function winding(x, y, tall, turns, r = 25) {
  const way = track(Array.from({ length: Math.ceil(turns * 14) }, (_, i, all = Math.ceil(turns * 14) - 1) => [x + r * Math.sin((i / all) * turns * TAU + 0.7), y + (i / all) * tall])), front = [];
  for (let i = 0; i < turns + 1; i++) { const [a, b] = [0.25 + i, 0.75 + i].map((q) => Math.max(0, Math.min(1, (q - 0.7 / TAU) / turns)) * way.long); if (b <= a) continue; const p = new Path2D(), side = (s) => Array.from({ length: 15 }, (_, k) => { const [X, Y, nx, ny] = way.at(a + ((b - a) * (s > 0 ? k : 14 - k)) / 14); return [X + nx * s * 30, Y + ny * s * 30]; }); for (const q of [...side(1), ...side(-1)]) p.lineTo(...q); p.closePath(); front.push(p); }
  return { way, front: join(front) };
}
const WIND = winding(431.5, 196, 404, 3.66), SHORT = winding(0, 30, 250, 2.1);
const WOUND = { wide: [[0, 12], [0.66, 10.5], [1, 3]], roll: [[0, 60], [1, 60]], t: 2.8, halo: false, mane: 0.9, solid: true };

const VEST = "M196 336 C168 362 144 410 138 468 L138 512 L338 512 L338 468 C332 410 308 362 284 336 C256 346 224 346 196 336Z";

// ---------- Golden claws ----------
/** A cloud that rolls itself up: three small discs around a large one. */
export function cloud(d, x, y, r, t, s = 1, kind = "gold") {
  const roll = (X, Y, q) => { const p = new Path2D(); for (let i = 0; i <= 26; i++) { const a = (i / 26) * 2.1 * TAU, k = q * (0.84 - (i / 26) * 0.72); p.lineTo(X + Math.cos(a) * k * s, Y + Math.sin(a) * k); } return p; };
  for (const [X, Y, q] of [[x - s * r * 1.05, y + r * 0.34, r * 0.62], [x + s * r * 1.02, y + r * 0.3, r * 0.66], [x, y, r]]) { const c = circle(X, Y, q); d.metal(c, kind, (g) => { ridge(g, c, q * 0.34); ridge(g, roll(X, Y, q * 0.94), q * 0.24); }, t); d.line(roll(X, Y, q * 0.8), t * 0.5); }
}
/** A hand around the staff: four fingers of gold with long nails, and a cuff of clouds. */
function paw(d, x, y, turn = 0, size = 1) {
  d.at(x, y, turn, size, () => {
    const cuff = "M-28 26 L32 26 L42 62 C24 72 -20 72 -40 62Z"; d.line(cuff, 9, CREAM); d.metal(cuff, "gold", (g) => ridge(g, cuff, 6), 4); cloud(d, 1, 54, 15, 2.6); d.ink(hatch(4, (i) => [40, 36 + i * 7, 30, 37 + i * 7], 3));
    d.metal("M-20 -30 C0 -40 24 -38 35 -22 C41 -4 40 16 32 30 L-18 30Z", "gold", (g) => ridge(g, "M30 -28 C36 -8 36 12 28 28", 8), 4);
    for (const i of [3, 2, 1, 0]) {
      const Y = -21 + i * 14.5, k = 1 - Math.abs(i - 1.2) * 0.06, nail = `M${-30 * k} ${Y - 7} C${-44 * k} ${Y - 7} ${-56 * k} ${Y} ${-63 * k} ${Y + 15} C${-50 * k} ${Y + 9} ${-40 * k} ${Y + 8} ${-30 * k} ${Y + 7}Z`, p = `M28 ${Y - 8} L${-16 * k} ${Y - 9} C${-32 * k} ${Y - 9} ${-38 * k} ${Y - 4} ${-38 * k} ${Y} C${-38 * k} ${Y + 6} ${-30 * k} ${Y + 9} ${-16 * k} ${Y + 8} L28 ${Y + 7}Z`;
      d.shape(nail, CREAM, 3); d.metal(p, "gold", (g) => { ridge(g, `M26 ${Y} L${-34 * k} ${Y}`, 9); for (const X of [-14, 8]) groove(g, `M${X} ${Y - 9} L${X} ${Y + 9}`, 3, 24); }, 3); d.line(`M-14 ${Y - 7} L-14 ${Y + 7} M8 ${Y - 7} L8 ${Y + 7}`, 1.4);
    }
    d.ink(hatch(5, (i) => [39, -16 + i * 9, 27, -14 + i * 9], 3.6));
  });
}
/** The knee: a dragon's nose without its dragon, or a cloud, as you like. */
const cloudKnee = (d, x, y) => { const p = `M${x - 28} ${y - 16} C${x - 12} ${y - 28} ${x + 12} ${y - 28} ${x + 28} ${y - 16} C${x + 28} ${y + 10} ${x + 12} ${y + 24} ${x} ${y + 36} C${x - 12} ${y + 24} ${x - 28} ${y + 10} ${x - 28} ${y - 16}Z`; d.metal(p, "gold", (g) => ridge(g, p, 6), 4); cloud(d, x, y - 2, 12, 2.2); };

const later = ({ head: g }) => !!g?.later && g.name === g.later.name;

// Around the hero on the sheet: behind the shoulders to the right, down, in front of the knees to the left, and a curl at the foot.
const LOOP = track([[-34, 262], [30, 296], [140, 330], [290, 346], [430, 340], [536, 364], [598, 442], [596, 532], [530, 604], [420, 642], [280, 656], [130, 650], [0, 660], [-84, 712], [-98, 788], [-48, 846], [16, 828], [22, 780]]), LOOPED = { wide: [[0, 24], [0.1, 28], [0.6, 28], [0.8, 20], [1, 7]], roll: [[0, 74], [0.36, 72], [0.47, 0], [0.56, -74], [1, -74]], t: 3.4 };
// The part that lies in front of the hero. To the right of it the body is the same in both layers, so nothing shows where they meet.
const FORE = "M548 300 L700 300 L700 920 L-200 920 L-200 574 L548 574Z";
// On the card: an arch over the shoulder, from behind the hero's head.
const ARCH = track([[330, 560], [250, 430], [140, 352], [30, 378], [-20, 480], [10, 590], [90, 690]]), ARCHED = { wide: [[0, 56], [1, 48]], roll: [[0, -70], [0.6, -66], [1, -40]] };

export const F = {
  "golden-claws": {
    frame: ["front", -34, 600, 500, 900],
    front: { legs(d) { greave(d, 174, -11, "gold", cloudKnee); greave(d, 292, 11, "gold", cloudKnee); talons(d, 146, -1, 118, "gold"); talons(d, 322, 1, 92, "gold"); cloud(d, 128, 796, 13, 2.4, -1); cloud(d, 336, 796, 13, 2.4); }, hand(d) { paw(d, 436, 406, 2, 0.94); } },
    back: {
      legs(d) { for (const [x, l] of [[164, -12], [288, 12]]) { for (const y of [662, 742]) { d.line(`M${x - 40 + l * 0.6} ${y} L${x + 40 + l * 0.6} ${y}`, 15); d.line(`M${x - 40 + l * 0.6} ${y} L${x + 40 + l * 0.6} ${y}`, 2, CREAM); } for (const s of [-1, 1]) { const q = `M${x + s * 46} 628 C${x + s * 30} 640 ${x + s * 30} 740 ${x + l + s * 26} 790 L${x + l + s * 40} 780 C${x + s * 50} 730 ${x + s * 52} 680 ${x + s * 46} 628Z`; d.metal(q, "gold", (g) => ridge(g, q, 6), 3.6); } } },
      hand(d, look) { if (!LONG.has(look.cloak?.id)) paw(d, 41, 584, 186, 0.9); },
    },
  },
  "dragon-pen": {
    above: 74, room: 20, frame: ["front", 352, -90, 528, 330],
    loose: { front: { slot: "pen", sort: "swing", x: 486, y: 196, box: [-26, -8, 26, 136], draw: (d) => tassel(d) } },
    front: { pen(d, look, live) {
      const staff = poly(414, 168, 449, 168, 448, 846, 413, 846); serpent(d, WIND.way, WOUND); d.shape(staff, RED, 4); d.clip(staff, () => { d.ink(hatch(34, (i) => [451, 176 + i * 20, 432, 184 + i * 20], 5)); d.line("M420 170 L419 846", 3, CREAM); });
      d.clip(WIND.front, () => serpent(d, WIND.way, WOUND)); d.line("M446 186 C466 176 484 180 486 196", 4); if (!live) d.at(486, 196, 0, 1, () => tassel(d)); d.at(432, 162, 0, 1, () => dragonNib(d, 4.4));
      d.metal("M409 836 L452 836 L446 872 L431 900 L416 872Z", "gold", (g) => { ridge(g, "M408 845 L453 845", 9); ridge(g, "M431 856 L431 896", 7); }, 4);
    } },
    face: { behind(d) { d.at(984, 440, 9, 1.62, () => { const staff = poly(-17, 20, 17, 20, 17, 400, -17, 400), look = { ...WOUND, t: 3.6 }; serpent(d, SHORT.way, look); d.shape(staff, RED, 4.6); d.line("M-11 20 L-11 400", 3, CREAM); d.clip(SHORT.front, () => serpent(d, SHORT.way, look)); dragonNib(d, 5); }); } },
  },
  "thousand-leaves": {
    frame: ["front", 26, 300, 438, 652],
    front: {
      body(d) {
        // The skirt first: four hanging parts.
        for (const [x, a, w] of [[152, 9, 62], [324, -9, 62], [204, 3, 58], [272, -3, 58]]) d.at(x, 522, a, 1, () => { const p = `M${-w / 2} 0 L${w / 2} 0 L${w / 2 + 7} 116 L${-w / 2 - 7} 116Z`; d.shape(p, CREAM, 4); pages(d, { top: 8, foot: 113, rows: 4, edge: (v) => [-w / 2 + 2 - v * 6, w / 2 - 2 + v * 6], plate: 12.6, t: 2 }); });
        d.shape(VEST, CREAM, 4); d.clip(VEST, () => pages(d, { top: 346, foot: 510, rows: 6, edge: (v) => [212 - Math.min(1, v * 1.5) ** 0.7 * 72, 264 + Math.min(1, v * 1.5) ** 0.7 * 72], sag: 9, plate: 13.4, t: 2.2 })); d.line(VEST, 4); d.clip(VEST, () => d.ink(hatch(9, (i) => [340, 398 + i * 12.6, 316 - (i % 3) * 6, 402 + i * 12.4], 5)));
        // A sash, tied in front.
        const sash = "M132 502 C180 516 292 516 344 502 L346 532 C292 546 182 546 130 532Z"; d.shape(sash, RED, 4); d.ink(join(wedge(140, 522, 184, 534, 226, 532, 3), wedge(250, 522, 296, 526, 338, 514, 3), wedge(150, 512, 176, 518, 200, 518, 2.4)));
        for (const s of [-1, 1]) d.shape(`M${238 + s * 6} 526 C${238 + s * 20} 552 ${238 + s * 18} 584 ${238 + s * 30} 612 L${238 + s * 10} 616 C${238 + s * 2} 584 ${238 + s * 4} 552 ${238 - s * 4} 530Z`, RED, 3.4); d.metal(circle(238, 523, 17), "gold", (g) => { ridge(g, circle(238, 523, 13), 6); boss(g, 238, 523, 7); }, 3.4);
      },
      shoulders(d) { board(d, 102, 346, 9, 0.98, 4.4, 1, 5); board(d, 362, 342, -8, 0.9, 4.4, -1, 5); },
    },
    back: { shoulders(d, look) { const s = LONG.has(look.cloak?.id) ? 0.8 : 0.9; board(d, 66, 326, 12, s, 4.4, -1, 5); board(d, 402, 324, -12, s, 4.4, 1, 5); } },
    face: {
      body(d) { const p = "M352 782 C450 812 620 812 726 776 L806 892 L274 892Z"; d.shape(p, CREAM, 8); d.clip(p, () => pages(d, { top: 790, foot: 938, rows: 2.5 | 0, edge: () => [306, 774], sag: 24, plate: 33, t: 5 })); d.line(p, 8); },
      shoulders(d) { board(d, 168, 836, 8, 2.35, 9, 1, 2); board(d, 866, 826, -7, 2.35, 9, -1, 2); },
    },
  },
  "dragon-brow": {
    above: 96, frame: ["front", 14, -78, 450, 300],
    front: { head(d, look) { dragonBrow(d, { cx: 232, cy: 150, size: 1, t: 4.6, gem: later(look) }); } },
    back: { head(d) { dragonBrow(d, { cx: 225, cy: 114, size: 1.02, t: 4.6, backside: true }); } },
    face: { head(d, look) { dragonBrow(d, { cx: 520, cy: 276, size: 2.74, turn: -3, t: 10, gem: later(look) }); } },
  },
  "blot-dragon": {
    reach: 150, wraps: true, room: 126, frame: ["front", -160, 160, 668, 890],
    pupils: LOOK, lid: "#c8933a", eyes: { front: [[-38, 254, -7, 1.1]], face: [[112, 706, -9, 2.14]] },
    front: {
      behind(d) { serpent(d, LOOP, LOOPED); },
      near(d) {
        leg(d, 74, 664, 24, 1.9, 2.6, -1); d.clip(FORE, () => serpent(d, LOOP, LOOPED)); leg(d, 394, 656, -14, 2, 2.6); leg(d, 52, 316, -30, 1.7, 2.6);
        const [x, y, , , a] = LOOP.at(LOOP.long * 0.995); brushTail(d, x, y, a / rad, 0.95, 3);
        whiskers(d, [[-52, 280, -92, 298, -122, 330, -130, 368], [-22, 278, 12, 308, 6, 350, 26, 384]], 1.8, 2); visage(d, -38, 254, -7, 1.1, 2.6);
      },
    },
    face: {
      behind(d) { serpent(d, ARCH, { ...ARCHED, t: 7 }); },
      near(d) { whiskers(d, [[84, 758, -20, 792, -50, 752, -66, 812], [140, 754, 220, 812, 250, 762, 286, 820]], 3.4, 4.4); visage(d, 112, 706, -9, 2.14, 5.4, [0.9, -0.5]); },
    },
  },
};
