// The land of the scene of level 100: everything on the way here, small, in black, with lines that the light finds. 360 by 100, its point (0, 0) at (180, 46).
import { TAU, path, limb } from "./ink.js";
import { rng } from "./film.js";

const BLACK = "#0e0c0d", press = (v, kind = 3) => `rgb(255,${Math.round(v)},${kind * 40})`;
/** Draws ink and gold at once: what's black hides the gold behind it. */
class Cut {
  constructor(w, h, k, x, y) { [this.i, this.p] = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const g = c.getContext("2d", { willReadFrequently: true }); g.scale(k, k); g.lineJoin = g.lineCap = "round"; return g; }); this.p.fillStyle = "#000"; this.p.fillRect(0, 0, w, h); for (const g of [this.i, this.p]) g.translate(x, y); }
  black(d) { const p = typeof d === "string" ? path(d) : d; this.i.fillStyle = BLACK; this.i.fill(p); this.p.fillStyle = "#000"; this.p.fill(p); return this; }
  /** A raised line of gold. */
  line(d, w = 0.6, kind = 3) { const p = typeof d === "string" ? path(d) : d; this.i.save(); this.i.globalCompositeOperation = "destination-out"; this.i.lineWidth = w * 0.9; this.i.stroke(p); this.i.restore(); for (const [q, v] of [[1, 150], [0.55, 205]]) { this.p.strokeStyle = press(v, kind); this.p.lineWidth = w * q; this.p.stroke(p); } return this; }
  /** A black line, for what stands in front of the sky. */
  pen(d, w = 0.6) { const p = typeof d === "string" ? path(d) : d; this.i.strokeStyle = BLACK; this.p.strokeStyle = "#000"; for (const g of [this.i, this.p]) { g.lineWidth = w; g.stroke(p); } return this; }
  /** Strokes that start broad and run out. */
  strokes(list, kind = 3) { const all = new Path2D(); for (const [x0, y0, x1, y1, w] of list) { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * w, ny = ((x1 - x0) / l) * w, bx = (x0 * 2 + x1) / 3, by = (y0 * 2 + y1) / 3; all.moveTo(x0, y0); all.quadraticCurveTo(bx + nx, by + ny, x1, y1); all.quadraticCurveTo(bx - nx, by - ny, x0, y0); } this.fill(all, 200, kind); return this; }
  fill(d, v = 200, kind = 3) { const p = typeof d === "string" ? path(d) : d; this.i.save(); this.i.globalCompositeOperation = "destination-out"; this.i.fill(p); this.i.restore(); this.p.fillStyle = press(v, kind); this.p.fill(p); return this; }
}
/** A hill from its ridge, `points`, down to the foot of the picture. Its lines run down on the side that looks to the middle. */
function hill(c, points, { gap = 1.5, long = 9, w = 0.34, edge = 0.55, seed = 1, foot = 60, kind = 3 } = {}) {
  const r = rng(seed), p = new Path2D(), n = points.length, at = (x) => { let i = 0; while (i < n - 2 && x > points[i + 1][0]) i++; const [a, b] = [points[i], points[i + 1]], q = (x - a[0]) / (b[0] - a[0] || 1), e = [points[Math.max(0, i - 1)], points[Math.min(n - 1, i + 2)]]; return 0.5 * (2 * a[1] + (b[1] - e[0][1]) * q + (2 * e[0][1] - 5 * a[1] + 4 * b[1] - e[1][1]) * q * q + (3 * a[1] - e[0][1] - 3 * b[1] + e[1][1]) * q ** 3); };
  const [x0, x1] = [points[0][0], points[n - 1][0]], ridge = new Path2D(); p.moveTo(x0, foot); for (let x = x0; x <= x1; x += 0.8) { const y = at(x); p.lineTo(x, y); x === x0 ? ridge.moveTo(x, y) : ridge.lineTo(x, y); } p.lineTo(x1, foot); p.closePath(); c.black(p); c.line(ridge, edge, kind);
  const list = []; for (let x = x0 + r() * gap; x < x1; x += gap * (0.7 + r() * 0.6)) { const y = at(x), slope = (at(x + 1) - at(x - 1)) / 2, side = x < 0 ? 1 : -1, sun = Math.max(0, slope * side), l = long * (0.16 + sun * 1.25) * (0.6 + r() * 0.8); if (l > long * 0.16) list.push([x, y + 0.9, x + side * l * 0.52 + slope * l * 0.1, y + 0.9 + l, w * (0.6 + sun * 0.8)]); } c.strokes(list, kind); return at;
}
const pine = (c, x, y, s) => { const d = `M${x},${y - 7.4 * s} L${x + 2.1 * s},${y - 2.8 * s} L${x + 1.1 * s},${y - 3 * s} L${x + 2.9 * s},${y} L${x - 2.9 * s},${y} L${x - 1.1 * s},${y - 3 * s} L${x - 2.1 * s},${y - 2.8 * s}Z`; c.black(d); c.pen(d, 0.5); c.line(x < 0 ? `M${x},${y - 7.4 * s} L${x + 2.1 * s},${y - 2.8 * s} M${x + 1.1 * s},${y - 3 * s} L${x + 2.9 * s},${y}` : `M${x},${y - 7.4 * s} L${x - 2.1 * s},${y - 2.8 * s} M${x - 1.1 * s},${y - 3 * s} L${x - 2.9 * s},${y}`, 0.42); };
const window_ = (c, x, y, w = 0.9, h = 1.3) => c.fill(`M${x - w / 2},${y} v${-h} h${w} v${h}Z`, 210);

export function* drawLand(k) {
  const c = new Cut(360, 100, k, 180, 46), r = rng(21);
  // Far away: mountains at the sides, and nothing in the middle, where the light comes from.
  hill(c, [[-190, -30], [-166, -37], [-150, -25], [-132, -33], [-112, -18], [-98, -24], [-82, -11], [-60, -7], [-34, -1.4], [0, 0.8], [6, 1]], { gap: 1.7, long: 13, w: 0.3, edge: 0.45, seed: 3 }); hill(c, [[0, 0.8], [30, -1], [54, -6.4], [72, -4], [92, -18], [108, -12], [126, -30], [146, -20], [168, -36], [190, -26]], { gap: 1.7, long: 13, w: 0.3, edge: 0.45, seed: 5 }); yield;
  // The falls on the left, and the gate on top of them.
  hill(c, [[-190, -12], [-160, -18], [-136, -14], [-112, -23], [-93, -27.4], [-86, -27.6], [-83, -25], [-79, -7], [-70, -3.6], [-52, 1.2], [-30, 3.6]], { gap: 1.25, long: 12, seed: 8 });
  c.black("M-94,-27 L-95.4,10 L-83.4,10 L-85,-27Z"); for (let i = 0; i < 6; i++) { const x = -93 + i * 1.5; c.line(`M${x},${-26.6 + (i % 2) * 0.5} C${x - 0.3},-15 ${x + (i % 2 ? 0.5 : -0.5)},-6 ${x - 0.2 + (i - 2.5) * 0.22},${4 + (i % 3)}`, i % 2 ? 0.36 : 0.6); }
  for (const [x, y, w] of [[-95, 6.4, 1], [-90.6, 7.6, 1.3], [-86, 6.6, 1]]) c.line(`M${x - 2.6 * w},${y} a${1.7 * w},${1.7 * w} 0 0 1 ${3 * w},-.8 a${1.5 * w},${1.5 * w} 0 0 1 ${2.6 * w},1`, 0.45);
  c.black("M-98.6,-27 V-39 H-96.8 V-27Z M-82,-27 V-39 H-80.2 V-27Z M-101.6,-41.2 C-96,-39 -83,-39 -77.2,-41.2 L-78.6,-37.4 H-100.2Z M-98.4,-36.4 H-80.4 V-34.6 H-98.4Z"); c.line("M-99.6,-39.9 C-95,-38.7 -84,-38.7 -79.2,-39.9 M-97.7,-28 V-34.4 M-81.1,-28 V-34.4", 0.42); yield;
  // The bridge, and it has an end now. Three arches over a cut in the hills.
  hill(c, [[-79, 2], [-72, -5], [-66, -8.4], [-61.4, -8.6], [-59.4, 1], [-56, 5]], { gap: 1, long: 8, seed: 12 }); hill(c, [[-34, 6], [-31.6, -7], [-27, -7.2], [-20, -2.6], [-10, 3.4], [-4, 5.4]], { gap: 1, long: 8, seed: 14 });
  const opens = "M-44.2,7 C-44.2,-.5 -42.6,-3.9 -39.6,-3.9 C-36.6,-3.9 -35,-.5 -35,7Z M-56,7 C-56,-.5 -54.4,-3.9 -51.4,-3.9 C-48.4,-3.9 -46.8,-.5 -46.8,7Z"; c.black("M-62.6,-8.9 H-30.4 V9 H-58.6 V-6.3 H-62.6Z"); c.fill(opens, 196); c.line("M-61,-6.9 H-31.6", 0.36);
  c.pen("M-62.6,-11 H-30.4", 0.5); for (let x = -62; x < -30; x += 2.6) c.pen(`M${x},-9 v-2`, 0.42); c.strokes([-57.4, -45.5, -33.8].flatMap((x) => [[x, -5.6, x, 3, 0.2], [x + 0.9, -4.8, x + 0.8, 1, 0.16]]));
  for (const [x, y, s] of [[-75, -2.8, 0.7], [-70, -5.6, 0.85], [-24, -4.4, 0.72], [-20, -1.6, 0.6], [-106, -20, 0.9], [-110, -20.6, 0.75], [-120, -17.6, 0.95], [-126, -14.6, 0.8]]) pine(c, x, y, s); yield;
  // The tower on the right, with its long flag, and the round gate behind it.
  hill(c, [[22, 4.6], [34, 2], [43, -7], [50, -11.6], [58, -11.8], [64, -6], [74, -2], [82, -5], [96, -8.4], [112, -4], [134, -12], [160, -8], [190, -15]], { gap: 1.2, long: 11, seed: 17 });
  c.black("M49,-11 L49.8,-28 H48.6 V-32 H50.3 V-30.6 H51.8 V-32 H53.4 V-30.6 H54.9 V-32 H56.6 V-28 H55.4 L56.4,-11Z"); c.line("M48.6,-27.9 V-32 H50.3 V-30.6 H51.8 V-32 H53.4 V-30.6 H54.9 V-32 H56.6 M48.6,-28 H56.6 M49.7,-27.4 L49,-11.6", 0.48); window_(c, 51.9, -22.6); window_(c, 53.7, -17.4); c.pen("M52.6,-31 V-40.9", 0.55); c.black("M52.5,-40.9 C48,-42.2 45,-38.6 40.6,-40.2 L42.8,-38.2 L40.4,-36.4 C45,-35.4 48,-38.4 52.5,-36.6Z"); c.strokes([[50.6, -24, 50.3, -13, 0.24], [51.4, -15, 51.2, -12, 0.2], [51.2, -26.6, 51, -24, 0.2]]);
  const D = [88.6, -11.6]; for (const q of [7.4]) { const p = new Path2D(); p.arc(...D, q, 0, TAU); c.black(p); } for (const [q, w] of [[7, 0.6], [5.3, 0.34], [2.1, 0.44]]) { const p = new Path2D(); p.arc(...D, q, 0, TAU); c.line(p, w); } c.strokes(Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU; return [D[0] + Math.cos(a) * 2.4, D[1] + Math.sin(a) * 2.4, D[0] + Math.cos(a) * 5, D[1] + Math.sin(a) * 5, 0.34]; }));
  for (const [x, y, s] of [[40, -4.6, 0.7], [37, -1.8, 0.6], [67, -4, 0.8], [71, -2.4, 0.65], [100, -7.4, 0.9], [105, -6, 0.8], [110, -4.4, 1], [122, -7, 0.9], [128, -9.6, 0.8]]) pine(c, x, y, s); yield;
  // Close by: soft hills, the village where it began, and the road that goes through all of it, to the light.
  hill(c, [[-190, 6], [-150, 1.4], [-118, 6], [-90, 9.6], [-60, 8.4], [-36, 11], [-12, 9], [0, 8.4], [14, 8.8], [40, 9.8], [66, 6.4], [92, 8.4], [120, 3], [150, 7], [190, 2]], { gap: 1.35, long: 9, w: 0.3, seed: 23 });
  for (const [x, y, s] of [[66, 8.2, 1], [74, 9.4, 1.15], [58.6, 10.2, 0.9]]) { const q = (d) => { const m = new Path2D(); m.addPath(path(d), new DOMMatrix().translate(x, y).scale(s)); return m; }; c.black(q("M-3.4,0 V-4 L-4.4,-3.6 L0,-7.4 L4.4,-3.6 L3.4,-4 V0Z")); c.line(q("M-4.4,-3.6 L0,-7.4 L4.4,-3.6 M-3.3,0 V-4"), 0.46); window_(c, x - 1, y - 1.2 * s, 1 * s, 1.4 * s); }
  hill(c, [[-190, 20], [-150, 15], [-112, 19], [-74, 15.4], [-40, 20], [-10, 18.4], [20, 20.4], [56, 15.8], [96, 18.6], [140, 13], [190, 18]], { gap: 1.9, long: 11, w: 0.36, edge: 0.6, seed: 31 });
  for (let i = 0; i < 90; i++) { const x = -176 + r() * 352, y = 25 + r() * 24; if (Math.abs(x + 4) > 16) c.strokes([[x, y, x + (x < 0 ? 1 : -1) * (3 + r() * 5), y + 1.2 + r() * 1.6, 0.26]]); }
  // The road is the only thing that's wide and bright.
  const road = limb([[0.4, 1.4], [1.6, 4], [-2.6, 7.4], [-5, 11], [4, 15], [10, 20], [-3, 27.6], [-20, 38], [-28, 56]], [0.18, 0.4, 0.7, 0.9, 1.3, 1.8, 2.7, 4.4, 7]); c.fill(road, 176); c.i.save(); c.i.strokeStyle = BLACK; c.i.lineWidth = 0.4; c.i.restore();
  for (const [x, y, s] of [[-58, 17.6, 1.5], [-66, 16.6, 1.25], [-51, 19.2, 1.2], [88, 18, 1.4], [96, 18.4, 1.7], [104, 17.6, 1.3], [-104, 18.6, 1.6], [-112, 18.8, 1.3]]) pine(c, x, y, s);
  return [c.i.canvas, c.p.canvas];
}
