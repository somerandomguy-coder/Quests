// Drawings for the scene of level 100: a figure made of one single line, its dark shape, and a pen's nib from close by.
import { INK, CREAM, TAU, path, limb } from "./ink.js";

// ---------- One line, from the first point to the last ----------
// The figure stands around (0, -30). Each part goes on where the one before stopped. `w` is how wide the line is, `c` its colour: 0 light, 1 the scarf.
const PARTS = [
  // Two closed eyes, and up into the hair.
  { d: "M10.2,-58.2 C9.2,-55.6 5.4,-55.2 3.6,-57.6", w: 1.2 }, { d: "L-3.4,-57.4", w: 0 }, { d: "C-5,-55 -8.8,-55.2 -10,-57.8", w: 1.2 }, { d: "L-12.6,-65.2", w: 0 },
  { d: "C-13,-61.6 -12.8,-59.4 -12,-57.2 C-11.4,-60.6 -10.4,-63.2 -8.6,-65.4 C-8.4,-63.4 -7.6,-61.8 -6.2,-60.6 C-6.2,-62.8 -5.6,-64.4 -4.2,-65.7 C-3.8,-63.4 -2.2,-61.2 .4,-59.6 C-.2,-62.2 .2,-64.4 1.4,-66 C2,-64 3.2,-62.6 5,-61.8 C4.6,-63.6 5,-65 6,-66.4 C7,-63.4 9,-61 11.8,-59.6 C11,-62.4 11.2,-64.8 12.4,-66.9", w: 0.62 },
  // The brim, and over the top of the head.
  { d: "L21.6,-67.4 L18.2,-73.6 L-17.9,-71.1 C-17.4,-79.6 -10,-85 -.6,-85 C8.8,-85 16,-80.4 16.6,-73.5 L18.2,-73.6 L21.6,-67.4 L-20.2,-64.7 L-17.9,-71.1 L-20.2,-64.7 L-17,-64.9 C-17.4,-61 -17.2,-58 -15.6,-54.2", w: 1.05 },
  // Around the neck, up the other cheek and back, and out into the wind.
  { d: "C-9,-49.8 6,-49.4 14.6,-56", w: 1.2, c: 1 }, { d: "C16.8,-59 17.2,-62.6 17.1,-67 C17.2,-62.6 16.8,-59 14.6,-56", w: 1.05 },
  { d: "C18.8,-53 19.2,-48.2 15.4,-44.8 C8,-39 -8,-38.2 -15,-43 C-19.4,-46.6 -18.8,-51.6 -15.6,-54.2 C-22,-58.8 -29,-57.4 -35,-52.8 C-42,-47.6 -50,-48 -58,-56 L-55.4,-48.2 L-63.4,-46.4 C-54,-40 -43.6,-39.8 -35.4,-44.8 C-29,-48.6 -23,-50 -17.8,-48", w: 1.25, c: 1 },
  { d: "C-9,-43.6 6,-43.2 17.8,-49.6", w: 0.85, c: 1 }, { d: "C17.6,-47.4 16.8,-46 15.4,-44.8 L13.6,-43.6", w: 1.2, c: 1 },
  // The cloak: down on the right, along the hem with two folds, and up on the left. The wind comes from the right.
  { d: "C21.6,-38.4 25.6,-29 27.6,-17 C29.4,-5 31.4,7 36.4,18.4 C31.4,21.4 26.2,20 21.4,16.4", w: 1.15 }, { d: "C20,6 19.4,-3 20.4,-11 C19.4,-3 20,6 21.4,16.4", w: 0.6 }, { d: "C17.4,22 11.4,23 6.4,19.4 C1.6,16.2 -3,17.4 -6.6,20.4 C-11.6,24.4 -17.4,23.4 -21.6,17.6", w: 1.15 },
  { d: "C-21.6,7 -21.2,-2 -19.8,-9.6 C-21.2,-2 -21.6,7 -21.6,17.6", w: 0.6 }, { d: "C-27.4,23.4 -33.6,22.6 -38.4,17.2 C-43,20.4 -48.6,20.4 -54,15.8 C-43.4,9 -37,-3.4 -32.8,-17 C-29,-29.4 -23,-39 -13.6,-43.6", w: 1.15 },
  // Both sleeves, and the hands on the shaft.
  { d: "C-15.2,-36 -18.6,-29 -17.4,-22.4 C-15.2,-18 -10,-17.6 -4.8,-20.6 C-6.6,-25 -3.2,-28 .8,-26.8 C4.8,-25.4 5.2,-20.4 1.6,-18.6 C-1.6,-17 -5,-18 -4.8,-20.6 C-6.4,-14.8 -4.2,-10.8 -.2,-11 C4,-11.4 5.6,-15.4 4,-18.4 C9.6,-15.6 15.4,-16.8 17.6,-21.8 C19,-28.6 16,-36 13.6,-43.6", w: 1 },
  // And down the pen.
  { d: "C10,-40.6 5,-39.4 0,-39.4 L0,-2.6", w: 1.3 },
];
/** All parts as one row of points, close together: [x, y, how far along the line]. Asking the browser for points on a path takes it two seconds here, this takes it a few milliseconds. */
function unroll() {
  const P = [], marks = []; let x = 0, y = 0, l = 0; const to = (a, b) => { l += P.length ? Math.hypot(a - x, b - y) : 0; x = a; y = b; P.push([a, b, l]); };
  for (const p of PARTS) {
    for (const [, kind, numbers] of p.d.matchAll(/([MLC])([^MLC]*)/g)) {
      const v = numbers.match(/-?\d*\.?\d+/g).map(Number); if (kind === "M") { to(...v); continue; } const a = x, b = y;
      if (kind === "L") { const n = Math.ceil(Math.hypot(v[0] - a, v[1] - b) / 0.5); for (let i = 1; i <= n; i++) to(a + ((v[0] - a) * i) / n, b + ((v[1] - b) * i) / n); continue; }
      const n = Math.ceil((Math.hypot(v[0] - a, v[1] - b) + Math.hypot(v[2] - v[0], v[3] - v[1]) + Math.hypot(v[4] - v[2], v[5] - v[3])) / 0.12) + 4; for (let i = 1; i <= n; i++) { const t = i / n, s = 1 - t, [A, B, C, D] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; to(A * a + B * v[0] + C * v[2] + D * v[4], A * b + B * v[1] + C * v[3] + D * v[5]); }
    }
    marks.push({ to: l, w: p.w, c: p.c ?? 0 });
  }
  return { P, marks };
}
/** The line as points at equal steps: [x, y, width, colour]. */
export function trace(step = 0.55) {
  const { P, marks } = unroll(), all = marks.at(-1).to, n = Math.ceil(all / step), out = []; let m = 0, k = 0;
  for (let i = 0; i <= n; i++) { const l = (i / n) * all; while (k < P.length - 2 && P[k + 1][2] < l) k++; const A = P[k], B = P[k + 1], v = Math.min(1, (l - A[2]) / (B[2] - A[2] || 1)); while (m < marks.length - 1 && l > marks[m].to) m++; const a = marks[Math.max(0, m - 1)], b = marks[m], q = m ? Math.min(1, (l - a.to) / 2.5) : 1; out.push([A[0] + (B[0] - A[0]) * v, A[1] + (B[1] - A[1]) * v, a.w + (b.w - a.w) * q, a.c + (b.c - a.c) * q]); }
  return out;
}

// ---------- The same figure as a dark shape: 150 by 130, its point (0, 0) at (76, 92) ----------
const HEAD = "M-17.9,-71.1 C-17.4,-79.6 -10,-85 -.6,-85 C8.8,-85 16,-80.4 16.8,-73.5 L18.2,-73.6 L21.6,-67.4 L17.2,-67.1 C17.4,-62 17,-58.6 14.6,-56 L14,-48 L-14,-48 L-15.6,-54.2 C-17.2,-58 -17.4,-61 -17,-64.9 L-20.2,-64.7Z";
const SCARF = "M-15.6,-54.2 C-9,-49.8 6,-49.4 14.6,-56 C18.8,-53 19.2,-48.2 15.4,-44.8 C8,-39 -8,-38.2 -15,-43 C-16.4,-44.4 -17.4,-46 -17.8,-48 C-23,-50 -29,-48.6 -35.4,-44.8 C-43.6,-39.8 -54,-40 -63.4,-46.4 L-55.4,-48.2 L-58,-56 C-50,-48 -42,-47.6 -35,-52.8 C-29,-57.4 -22,-58.8 -15.6,-54.2Z";
const CLOAK = "M13.6,-45 C21.6,-38.4 25.6,-29 27.6,-17 C29.4,-5 31.4,7 36.4,18.4 C31.4,21.4 26.2,20 21.4,16.4 C17.4,22 11.4,23 6.4,19.4 C1.6,16.2 -3,17.4 -6.6,20.4 C-11.6,24.4 -17.4,23.4 -21.6,17.6 C-27.4,23.4 -33.6,22.6 -38.4,17.2 C-43,20.4 -48.6,20.4 -54,15.8 C-43.4,9 -37,-3.4 -32.8,-17 C-29,-29.4 -23,-39 -13.6,-45Z";
export function drawShape(g) { g.translate(76, 92); g.fillStyle = "#fff"; g.strokeStyle = "#fff"; g.lineJoin = "round"; g.lineWidth = 1; for (const d of [HEAD, SCARF, CLOAK]) { const p = path(d); g.fill(p); g.stroke(p); } g.fillRect(-1.5, -40, 3, 52); }

// ---------- The nib: 26 by 46, its point at (13, 45) ----------
const NIB = "M0,0 C-1.3,-4.6 -6.3,-11.4 -7.3,-19.6 C-7.7,-23.6 -6.4,-27.4 -4.9,-30.4 L4.9,-30.4 C6.4,-27.4 7.7,-23.6 7.3,-19.6 C6.3,-11.4 1.3,-4.6 0,0Z";
export function drawNib(k) {
  const [I, M] = [0, 1].map(() => { const c = document.createElement("canvas"); c.width = Math.round(26 * k); c.height = Math.round(46 * k); const g = c.getContext("2d", { willReadFrequently: true }); g.scale(k, k); g.lineJoin = g.lineCap = "round"; return g; });
  M.fillStyle = "#000"; M.fillRect(0, 0, 26, 46); for (const g of [I, M]) g.translate(13, 45);
  const high = (v) => `rgb(255,${Math.round(v)},120)`, line = (d, w, v) => { M.strokeStyle = high(v); M.lineWidth = w; M.stroke(typeof d === "string" ? path(d) : d); }, hole = (d) => { const p = typeof d === "string" ? path(d) : d; M.fillStyle = "#000"; M.fill(p); I.fillStyle = "#0b0a0c"; I.fill(p); };
  const p = path(NIB); I.strokeStyle = "#0b0a0c"; I.lineWidth = 0.9; I.stroke(p);
  // The body of the nib is round: high in the middle, low at both sides.
  M.save(); M.fillStyle = high(200); M.fill(p); M.clip(p);
  for (let y = -31; y < 0; y += 0.12) { const half = Math.max(0.05, y < -19.6 ? 7.5 : 7.5 * ((-y) / 19.6) ** 0.72), s = M.createLinearGradient(-half, 0, half, 0); for (const [o, v] of [[0, 78], [0.1, 116], [0.28, 166], [0.5, 196], [0.72, 166], [0.9, 116], [1, 78]]) s.addColorStop(o, high(v)); M.fillStyle = s; M.fillRect(-8, y, 16, 0.14); }
  // A second, lower field with a border, and lines that run to the point.
  const inner = "M0,-5.4 C-1.4,-9 -4.7,-13.6 -5.5,-19.8 C-5.8,-23 -5,-26 -3.9,-28.4 L3.9,-28.4 C5,-26 5.8,-23 5.5,-19.8 C4.7,-13.6 1.4,-9 0,-5.4Z"; line(inner, 0.62, 44); line(inner, 0.24, 236);
  M.save(); M.clip(path(inner)); for (let i = -7; i <= 7; i++) if (i) line(`M${i * 0.72},-29 C${i * 0.86},-20 ${i * 0.5},-12 0,-4`, 0.16, 84); M.restore();
  M.restore();
  // The hole is the small sun of the very first card, with its rays pressed in around it. From it a slit runs to the point.
  const Y = -20.4; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, c = Math.cos(a), s = Math.sin(a), l = i % 2 ? 3.1 : 3.9; line(`M${c * 2.5},${Y + s * 2.5} L${c * l},${Y + s * l}`, 0.34, 48); } const disc = new Path2D(); disc.arc(0, Y, 2, 0, TAU); line(disc, 0.7, 232); const eye = new Path2D(); eye.arc(0, Y, 1.45, 0, TAU); hole(eye); hole("M-.13,-19 L.13,-19 L.07,-.4 L-.07,-.4Z");
  // The collar: black, with two bands of gold.
  const collar = "M-5.3,-30 L5.3,-30 L4.5,-44 L-4.5,-44Z"; I.fillStyle = "#131114"; I.fill(path(collar)); M.fillStyle = "#000"; M.fill(path(collar));
  for (const [y, h, w] of [[-32.2, 2.2, 5.35], [-40.4, 1.6, 4.8]]) { const s = M.createLinearGradient(0, y, 0, y + h); for (const [o, v] of [[0, 60], [0.3, 200], [0.55, 236], [0.8, 170], [1, 50]]) s.addColorStop(o, high(v)); I.clearRect(-w, y, w * 2, h); M.fillStyle = s; M.fillRect(-w, y, w * 2, h); }
  I.fillStyle = "#4b4540"; I.fill(limb([[-3.3, -38.4], [-3.5, -36], [-3.8, -33.2]], [0.05, 0.42, 0.05])); return [I.canvas, M.canvas];
}
