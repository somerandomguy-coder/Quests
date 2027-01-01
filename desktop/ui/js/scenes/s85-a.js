// What level 85 shows: a feather of dark metal, a star, a hair of light, a pen. And where 84 feathers are: in flight, folded, and open.
import { TAU, path, INK } from "./ink.js";
import { clamp, lerp, ease, part, rng } from "./film.js";

// ---------- One of each ----------
/** 20 by 90. Its root is at (10, 4), and it points down. Dark metal with a silver edge, and a silver nib at its end. */
export const FEATHER = [-10, -4, 20, 90];
const press = (v, kind) => `rgb(255,${Math.round(v)},${kind * 40})`;
const VANE = (W, S = 6, N = 69) => `M0,${S - 3} C${W * 0.95},${S + 2} ${W * 1.2},${S + 22} ${W * 1.04},${S + 40} C${W * 0.94},${S + 52} ${W * 0.6},${N - 4} 1.9,${N + 1} L-1.9,${N + 1} C${-W * 0.42},${N - 9} ${-W * 0.68},${S + 44} ${-W * 0.74},${S + 32} C${-W * 0.82},${S + 14} ${-W * 0.58},${S + 2} 0,${S - 3}Z`;
export function drawFeather(g, seed = 1, wide = 1) {
  const r = rng(seed), S = 6, N = 69, END = 84, W = 7.4 * wide; g.fillStyle = "rgb(0,0,200)"; g.fillRect(0, 0, 20, 90); g.translate(10, 4); g.lineJoin = g.lineCap = "round";
  const vane = path(VANE(W)); g.save(); g.fillStyle = press(130, 5); g.fill(vane); g.clip(vane);
  const s = g.createLinearGradient(-W * 0.8, 0, W * 1.1, 0); for (const [o, v] of [[0, 84], [0.26, 138], [0.4, 196], [0.48, 196], [0.7, 146], [1, 78]]) s.addColorStop(o, press(v, 5)); g.fillStyle = s; g.fillRect(-10, 0, 20, 80);
  // Few barbs, far apart: in the dark they're thin lines of light.
  for (const m of [-1, 1]) for (let y = S - 6; y < N + 2; y += 2.3) { const l = W * (1.35 + r() * 0.1), d = 11 + 3 * (y / N); for (const [v, w, o] of [[52, 0.42, 0], [226, 0.3, 0.6]]) { g.strokeStyle = press(v, 5); g.lineWidth = w + r() * 0.1; g.beginPath(); g.moveTo(0, y + o); g.quadraticCurveTo(m * l * 0.5, y + o + d * 0.3, m * l, y + o + d); g.stroke(); } }
  g.restore();
  // Here and there the barbs have come apart.
  g.fillStyle = "rgb(0,0,200)"; for (let i = 0; i < 3; i++) { const m = i % 2 ? 1 : -1, y = S + 20 + i * 12 + r() * 8, x = m * W * 1.3, d = 0.8 + r() * 0.7; g.beginPath(); g.moveTo(x, y + 4); g.quadraticCurveTo(m * W * 0.8, y, m * W * (0.4 + r() * 0.2), y - 6); g.quadraticCurveTo(m * W * 0.8, y + d, x, y + 5 + d * 1.6); g.fill(); }
  // The silver edge, drawn from the inside.
  g.save(); g.clip(vane); g.strokeStyle = press(60, 2); g.lineWidth = 1.5; g.stroke(vane); g.strokeStyle = press(190, 2); g.lineWidth = 0.9; g.stroke(vane); g.restore();
  for (const [w, v] of [[1.8, 24], [1.2, 130], [0.78, 210], [0.34, 246]]) { g.strokeStyle = press(v, 2); g.lineWidth = w; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, N); g.stroke(); }
  const nib = path(`M-1.9,${N - 1} C-3.5,${N + 4} -2.5,${N + 8} 0,${END} C2.5,${N + 8} 3.5,${N + 4} 1.9,${N - 1}Z`); g.strokeStyle = press(18, 2); g.lineWidth = 1; g.stroke(nib); const q = g.createLinearGradient(-3.2, 0, 3.2, 0); for (const [o, v] of [[0, 80], [0.35, 196], [0.6, 220], [1, 76]]) q.addColorStop(o, press(v, 2)); g.fillStyle = q; g.fill(nib);
  g.fillStyle = press(8, 2); g.beginPath(); g.arc(0, N + 5, 0.72, 0, TAU); g.fill(); g.strokeStyle = press(10, 2); g.lineWidth = 0.34; g.beginPath(); g.moveTo(0, N + 5); g.lineTo(0, END - 0.6); g.stroke(); g.fillStyle = press(232, 2); g.fillRect(-2.2, N - 2.4, 4.4, 1.7); g.fillStyle = press(20, 2); g.fillRect(-2.2, N - 0.7, 4.4, 0.4);
  // Each point is one metal or the other, nothing in between.
  const { width, height } = g.canvas, all = g.getImageData(0, 0, width, height), d = all.data; for (let i = 2; i < d.length; i += 4) d[i] = d[i] < 140 ? 80 : 200; g.putImageData(all, 0, 0);
}
/** What lies around a feather and darkens what's under it. */
export function drawHalo(g) { g.fillStyle = "#000"; g.fillRect(0, 0, 20, 90); g.filter = "blur(1.5px)"; g.translate(10, 4); g.fillStyle = "#f00"; g.fill(path(VANE(8.4))); }

const SPARK = (r, t = 0.16) => `M0 ${-r} C${r * t} ${-r * 0.3} ${r * 0.3} ${-r * t} ${r} 0 C${r * 0.3} ${r * t} ${r * t} ${r * 0.3} 0 ${r} C${-r * t} ${r * 0.3} ${-r * 0.3} ${r * t} ${-r} 0 C${-r * 0.3} ${-r * t} ${-r * t} ${-r * 0.3} 0 ${-r}Z`;
/** A star with four points, 24 by 24 around its middle. Sharp, and very bright in the middle. */
export function drawStar(g) { g.translate(12, 12); const a = g.createRadialGradient(0, 0, 0, 0, 0, 11); a.addColorStop(0, "#ffffff"); a.addColorStop(0.35, "#eef4ff"); a.addColorStop(1, "#a9c4ff"); g.fillStyle = a; g.fill(path(SPARK(11))); g.fillStyle = "#fff"; g.fill(path(SPARK(5, 0.3))); }
/** A thin line with soft sides: 16 by 4, the line itself is 1 wide. */
export function drawHair(g) { const a = g.createLinearGradient(0, 0, 0, 4); for (const [o, v] of [[0, 0], [0.3, 0], [0.44, 1], [0.56, 1], [0.7, 0], [1, 0]]) a.addColorStop(o, `rgba(255,255,255,${v})`); g.fillStyle = a; g.fillRect(0, 0, 16, 4); }
/** The long pen, 14 by 84. Its point is at (7, 2). First its ink, then its metal. */
const BLADE = "M7 2 C8.4 8 11.4 13 10.6 19 C10.2 22.4 8.8 24 8.3 26 H5.7 C5.2 24 3.8 22.4 3.4 19 C2.6 13 5.6 8 7 2Z";
export const drawPen = [
  (g) => { g.lineJoin = "round"; g.fillStyle = INK; g.fillRect(5.2, 25, 3.6, 59); g.fillStyle = "#a32a20"; g.fillRect(5.9, 25, 2.2, 59); g.fillStyle = "#c9493a"; g.fillRect(6.2, 25, 0.6, 59); g.strokeStyle = INK; g.lineWidth = 1.5; for (const p of [BLADE, "M4.6 26 H9.4 V30 H4.6Z"]) { g.stroke(path(p)); g.fillStyle = "#b98a3a"; g.fill(path(p)); } g.lineWidth = 0.5; g.stroke(path("M7 4 V15")); g.beginPath(); g.arc(7, 16, 0.9, 0, TAU); g.fillStyle = INK; g.fill(); },
  (g) => { const b = path(BLADE), a = g.createLinearGradient(3, 0, 11, 0); for (const [o, v] of [[0, 70], [0.4, 190], [0.5, 128], [0.6, 176], [1, 60]]) a.addColorStop(o, press(v, 3)); g.fillStyle = a; g.fill(b); g.fillStyle = press(170, 3); g.fill(path("M4.6 26 H9.4 V30 H4.6Z")); g.fillStyle = "#000"; g.beginPath(); g.arc(7, 16, 1.1, 0, TAU); g.fill(); g.fillRect(6.75, 3, 0.5, 13); },
];

// ---------- 84 feathers ----------
/** Three rows for each side, the longest behind. `q` is where a feather hangs on the arm: 0 at the shoulder, 1 at the tip. */
const ROWS = [{ n: 16, long: 1, wide: 1, tone: 0.86 }, { n: 14, long: 0.66, wide: 1.08, tone: 1 }, { n: 12, long: 0.38, wide: 1.3, tone: 1.16 }];
export const LIST = (() => { const r = rng(8), all = []; for (const [k, row] of ROWS.entries()) for (let i = 0; i < row.n; i++) for (const m of [-1, 1]) all.push({ ...row, k, i, m, q: lerp(k * 0.02, 1 - k * 0.035, i / (row.n - 1)), a: r(), b: r(), c: r() }); return all; })();
export const COUNT = LIST.length;

export const curve = (P, q) => { const v = q * (P.length - 1), i = Math.min(P.length - 2, Math.floor(v)), f = v - i, p = (k) => P[clamp(k, 0, P.length - 1)], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return a.map((_, n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f ** 3)); };
/** How a wing stands, for the right side. Each point: x, y, which way the feathers point there (0 is down, more is outwards), how long they are. Folded and closed are measured from the crown, in the size of the standing figure. The open wing is measured from the middle of the card, and it's as wide as the window. */
const HALF = [[4, 17, 0.02, 32], [13, 4, 0.1, 42], [20, -7, 0.22, 49], [25, -15, 0.46, 46]];
const SHUT = [[15, 11, -0.34, 32], [14, -3, -0.2, 46], [9, -13, -0.1, 56], [1.2, -20, -0.01, 62]];
const open = (X) => { const w = X - 30; return [[26, -4, 0.06, 92], [30 + w * 0.36, -46, 0.42, 96], [30 + w * 0.7, -66, 1.0, 92], [X + 4, -62, 1.72, 84]]; };
/** One feather, standing in a wing: [x and y of its root, its direction, its length, its roll]. */
export function standing(f, { half, C, Z, X }, spread, time, calm = 1) {
  const A = curve(HALF, f.q), B = curve(SHUT, f.q), c = A.map((v, i) => lerp(v, B[i], half)), sway = (Math.sin(time * 2.1 - f.q * 2.4 - f.k * 0.6) * 0.022 * (0.3 + f.q) + Math.sin(time * 3 + f.a * 9) * 0.007) * calm;
  let p = [C[0] + f.m * c[0] * Z, C[1] + c[1] * Z, c[2], c[3] * Z, lerp(0.34, 0.1, half)];
  if (spread !== 0) { const O = curve(open(X), f.q); p = [f.m * lerp(C[0] * f.m + c[0] * Z, O[0], spread), lerp(C[1] + c[1] * Z, O[1], spread), lerp(c[2], O[2], spread), lerp(c[3] * Z, O[3], clamp(spread)), lerp(p[4], -0.16, spread)]; }
  p[2] = f.m * (p[2] + (f.a - 0.5) * 0.045 + sway); p[3] *= f.long * (0.96 + 0.08 * f.b); p[4] += (f.b - 0.5) * 0.22 + sway * 2; return p;
}
/** Writes one of them into the list that `film.leaves` draws. `wide` is how wide it is for its length. */
export function put(data, n, f, [x, y, turn, long, roll], z, { wide = 1, alpha = 1, tone = 1, heat = 0 } = {}) {
  const d = n * 19, l = long / 84, w = l * 1.14 * f.wide * wide, c = Math.cos(turn), s = Math.sin(turn), cr = Math.cos(roll), sr = Math.sin(roll), m = f.m; // both sides show their front
  data[d] = c * cr * w; data[d + 1] = -s * cr * w; data[d + 2] = -m * sr * w; data[d + 3] = s * l; data[d + 4] = c * l; data[d + 5] = 0.04 * l; data[d + 6] = x; data[d + 7] = y; data[d + 8] = z;
  data[d + 9] = data[d + 10] = data[d + 11] = 0; data[d + 12] = 1; data[d + 13] = -1; data[d + 14] = 0; data[d + 15] = heat; data[d + 16] = alpha; data[d + 17] = f.a * 9 + f.i; data[d + 18] = tone * f.tone;
}
/** On its way from `a` to `b` along a bend: where its middle is, and which way it flies. */
export function bend(a, c1, c2, b, q) { const i = 1 - q, k = [i * i * i, 3 * i * i * q, 3 * i * q * q, q * q * q], d = [3 * i * i, 6 * i * q, 3 * q * q], at = (n) => a[n] * k[0] + c1[n] * k[1] + c2[n] * k[2] + b[n] * k[3], to = (n) => (c1[n] - a[n]) * d[0] + (c2[n] - c1[n]) * d[1] + (b[n] - c2[n]) * d[2]; return [at(0), at(1), Math.atan2(to(0), to(1))]; }
export const turned = (a, b, v) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return a + d * v; };

// ---------- The seven ----------
/** In the sky, measured from the crown's middle, in the size of the standing figure. */
export const SEVEN = [[-27, -18], [-41, -42], [-19, -58], [3, -82], [21, -60], [43, -50], [35, -21]];
/** And as a crown, as the drawing has them: x, y, size. */
export const CROWN = [-3, -2, -1, 0, 1, 2, 3].map((i) => { const a = (i * 25 * Math.PI) / 180, k = 0.0687; return [Math.sin(a) * 172 * k, ((i === 0 ? -14 : 4) - Math.cos(a) * 208 + (i % 2 ? -6 : 4)) * k, (i === 0 ? 38 : Math.abs(i) === 2 ? 26 : 19) * k]; });

// ---------- The dots ----------
/** 1500 of them, everywhere. The first seven are the large ones. Each: x, y, size, how near, when it lights up, colour, its own number, shape. */
export function dots(first, from) {
  const r = rng(85), all = SEVEN.map(([x, y], i) => [x, from + y, i === 3 ? 4.6 : i % 2 ? 3.7 : 3.1, 1, 99, 0.1, r(), 1]);
  for (let j = -11; j < 11; j++) for (let i = -21; i < 21; i++) for (let n = 0; n < (r() < 0.55 ? 2 : 1); n++) { const x = (i + r()) * 9.6, y = (j + r()) * 9.6, b = r(); if (SEVEN.some(([X, Y]) => Math.hypot(X - x, from + Y - y) < 7)) continue; all.push([x, y, 0.55 + 0.6 * b ** 3 + (b > 0.93 ? 0.6 : 0), 0.08 + 0.5 * r(), 99, r(), r(), b > 0.9 ? 1 : 0]); }
  return all;
}
