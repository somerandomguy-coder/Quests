// One feather of the scene of level 100, and how a hundred of them make two wings. A feather is a quill: it ends in a nib.
import { TAU, path } from "./ink.js";
import { clamp, lerp, ease, part, rng } from "./film.js";

/** 20 by 90. Its root is at (10, 4), and it points down. `long` is how much of it is feather: the first row is slim, the last one short and round. */
export const FEATHER = [-10, -4, 20, 90];
const press = (v, kind) => `rgb(255,${Math.round(v)},${kind * 40})`;
export function drawFeather(g, seed = 1, wide = 1) {
  const r = rng(seed), S = 6, N = 69, END = 84, W = 7.2 * wide; g.fillStyle = "rgb(0,0,240)"; g.fillRect(0, 0, 20, 90); g.translate(10, 4); g.lineJoin = g.lineCap = "round";
  const vane = path(`M0,${S - 3} C${W * 0.9},${S + 3} ${W * 1.25},${S + 20} ${W * 1.06},${S + 38} C${W * 0.94},${S + 50} ${W * 0.62},${N - 5} 2.2,${N + 1} L-2.2,${N + 1} C${-W * 0.5},${N - 7} ${-W * 0.78},${S + 46} ${-W * 0.84},${S + 34} C${-W * 0.94},${S + 16} ${-W * 0.66},${S + 3} 0,${S - 3}Z`);
  g.save(); g.fillStyle = press(150, 6); g.fill(vane); g.clip(vane);
  const s = g.createLinearGradient(-W, 0, W, 0); for (const [o, v] of [[0, 92], [0.3, 140], [0.46, 196], [0.54, 196], [0.72, 150], [1, 88]]) s.addColorStop(o, press(v, 6)); g.fillStyle = s; g.fillRect(-10, 0, 20, 80);
  // Every barb is a line of its own.
  for (const m of [-1, 1]) for (let y = S - 4; y < N + 2; y += 1.25) { const l = W * (1.3 + r() * 0.1), d = 9 + 3 * (y / N); g.strokeStyle = press(66 + r() * 34, 6); g.lineWidth = 0.34 + r() * 0.16; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(m * l * 0.55, y + d * 0.35, m * l, y + d); g.stroke(); g.strokeStyle = press(214, 6); g.lineWidth = 0.22; g.beginPath(); g.moveTo(0, y + 0.55); g.quadraticCurveTo(m * l * 0.55, y + 0.55 + d * 0.35, m * l, y + 0.55 + d); g.stroke(); }
  g.restore(); g.save(); g.clip(vane); g.strokeStyle = press(20, 6); g.lineWidth = 1.5; g.stroke(vane); g.restore();
  // Here and there the barbs have come apart.
  g.fillStyle = "rgb(0,0,240)"; for (let i = 0; i < 4; i++) { const m = i % 2 ? 1 : -1, y = S + 16 + i * 10 + r() * 6, x = m * W * 1.25, d = 1 + r() * 0.8; g.beginPath(); g.moveTo(x, y + 3); g.quadraticCurveTo(m * W * 0.8, y - 1, m * W * (0.34 + r() * 0.2), y - 5); g.quadraticCurveTo(m * W * 0.8, y + d, x, y + 4 + d * 1.5); g.fill(); }
  // The quill, and the nib at its end.
  for (const [w, v] of [[1.9, 24], [1.25, 130], [0.8, 205], [0.36, 244]]) { g.strokeStyle = press(v, 3); g.lineWidth = w; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, N); g.stroke(); }
  const nib = path(`M-1.9,${N - 1} C-3.4,${N + 4} -2.6,${N + 8} 0,${END} C2.6,${N + 8} 3.4,${N + 4} 1.9,${N - 1}Z`); g.strokeStyle = press(18, 3); g.lineWidth = 1; g.stroke(nib); const q = g.createLinearGradient(-3.2, 0, 3.2, 0); for (const [o, v] of [[0, 90], [0.35, 190], [0.6, 214], [1, 84]]) q.addColorStop(o, press(v, 3)); g.fillStyle = q; g.fill(nib);
  g.fillStyle = press(8, 3); g.beginPath(); g.arc(0, N + 5, 0.72, 0, TAU); g.fill(); g.strokeStyle = press(10, 3); g.lineWidth = 0.34; g.beginPath(); g.moveTo(0, N + 5); g.lineTo(0, END - 0.6); g.stroke(); g.fillStyle = press(232, 3); g.fillRect(-2.2, N - 2.4, 4.4, 1.7); g.fillStyle = press(20, 3); g.fillRect(-2.2, N - 0.7, 4.4, 0.4);
  // Each point is one metal or the other, nothing in between.
  const { width, height } = g.canvas, all = g.getImageData(0, 0, width, height), d = all.data; for (let i = 2; i < d.length; i += 4) d[i] = d[i] < 180 ? 120 : 240; g.putImageData(all, 0, 0);
}
/** What lies around a feather and darkens what's under it. */
export function drawHalo(g) { g.fillStyle = "#000"; g.fillRect(0, 0, 20, 90); g.filter = "blur(1.6px)"; g.translate(10, 4); g.fillStyle = "#f00"; g.fill(path("M0,1 C9.4,8 10.4,26 9,46 C8,58 5.4,66 3.6,72 L0,86 L-3.6,72 C-5,66 -7.4,54 -8,42 C-8.8,24 -7.6,8 0,1Z")); }

// ---------- Two wings ----------
// Five rows, the longest at the back. In each, feather i hangs on the arm at q, from the shoulder (0) to the tip (1). The last two are small and lie along the arm, so that no root shows.
const ROWS = [
  { n: 21, long: 1, wide: 1, from: 0.04, to: 1, z: 0, tone: 0.84, lie: 0 }, { n: 18, long: 0.7, wide: 1.06, from: 0.02, to: 0.95, z: 1.6, tone: 0.93, lie: 0.05 }, { n: 16, long: 0.44, wide: 1.25, from: 0, to: 0.93, z: 3.2, tone: 1.02, lie: 0.16 },
  { n: 16, long: 0.27, wide: 1.5, from: 0, to: 0.95, z: 4.6, tone: 1.08, lie: 0.4 }, { n: 15, long: 0.17, wide: 1.9, from: 0, to: 0.97, z: 5.6, tone: 1.14, lie: 0.72 },
];
export const COUNT = 2 * ROWS.reduce((n, r) => n + r.n, 0);
const LIST = (() => { const r = rng(6), all = []; for (const [k, row] of ROWS.entries()) for (let i = 0; i < row.n; i++) all.push({ ...row, k, i, q: lerp(row.from, row.to, i / (row.n - 1)), a: r(), b: r() }); return all; })();
/** How a wing stands, for the right side: its arm (shoulder, elbow, wrist, tip), which way the feathers point at the shoulder and at the tip (0 is down, minus is outwards), how late that turn comes, and how long they are there. */
export const FOLDED = { arm: [[8, 4], [16, -30], [22, -58], [26, -40]], fan: [0.04, -0.1], late: 1, long: [0.8, 1] };
export const WIDE = { arm: [[10, 6], [30, -32], [54, -70], [90, -84]], fan: [0.1, -1.9], late: 1.2, long: [0.84, 1.12] };
export const REST = { arm: [[16, -40], [32, -86], [47, -109], [60, -99]], fan: [0.1, -0.24], late: 1.7, long: [1.05, 1.5] };
const mix = (a, b, v) => (typeof a === "number" ? lerp(a, b, v) : a.map((x, i) => mix(x, b[i], v))), both = (a, b, v) => ({ arm: mix(a.arm, b.arm, v), fan: mix(a.fan, b.fan, v), late: mix(a.late, b.late, v), long: mix(a.long, b.long, v) });
const along = (P, q) => { const v = q * (P.length - 1), i = Math.min(P.length - 2, Math.floor(v)), f = v - i, p = (k) => P[clamp(k, 0, P.length - 1)], [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; return [0, 1].map((n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * f + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * f * f + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * f ** 3)); };
/** Fills `data` with all feathers, back row first. `open(q)` says how far the wing is open at a place on the arm, 0 to 1, so that the tip can come later. `rest` is how far it has come to rest. */
export function wings(data, { open, rest = 0, size = 1, time = 0, alpha = 1, tone = 1, heat = 0, calm = 1 }) {
  let n = 0; const wide = both(WIDE, REST, rest);
  for (const f of LIST) {
    const o = open(f.q), P = both(FOLDED, wide, clamp(o, 0, 1.2)), [x, y] = along(P.arm, f.q), [x2, y2] = along(P.arm, Math.min(1, f.q + 0.03)), [x1, y1] = along(P.arm, Math.max(0, f.q - 0.03)), arm = Math.atan2(-(x2 - x1), y2 - y1), sway = (Math.sin(time * 1.9 - f.q * 2.6 - f.k * 0.5) * 0.02 * (0.3 + f.q) + Math.sin(time * 2.7 + f.a * 9) * 0.006) * calm;
    let fan = lerp(P.fan[0], P.fan[1], f.q ** P.late) + (f.a - 0.5) * 0.05 + sway; fan = lerp(fan, arm, f.lie * (0.55 + 0.45 * f.q));
    const long = (f.long * lerp(P.long[0], P.long[1], ease.soft(f.q)) * (f.k === 0 ? 1 - 0.1 * (1 - f.q) : 1) * 62 * size) / 84, w = long * 1.12 * f.wide, roll = (0.42 - 0.55 * clamp(o)) * (0.5 + f.q) + (f.b - 0.5) * 0.24 + sway * 2, c = Math.cos(fan), s = Math.sin(fan), cr = Math.cos(roll), sr = Math.sin(roll);
    for (const m of [-1, 1]) {
      const d = n++ * 19; data[d] = c * cr * w; data[d + 1] = m * s * cr * w; data[d + 2] = -m * sr * w; data[d + 3] = -m * s * long; data[d + 4] = c * long; data[d + 5] = 0.05 * long; data[d + 6] = m * x * size; data[d + 7] = y * size; data[d + 8] = f.z + f.q * 1.2;
      data[d + 9] = data[d + 10] = data[d + 11] = 0; data[d + 12] = 1; data[d + 13] = -1; data[d + 14] = 0; data[d + 15] = heat; data[d + 16] = alpha; data[d + 17] = f.a * 9 + f.i; data[d + 18] = tone * f.tone;
    }
  }
  return n;
}
