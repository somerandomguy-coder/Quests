// Level 28: what stands around, and what's left in the snow.
import { INK, CREAM, TAU, stroke, blob } from "./ink.js";
import { rng, lerp } from "./film.js";

/** A birch, 16 by 196, its foot at 190. Pale bark with dark scars. */
export const drawBirch = (seed, wide = 5) => (g) => {
  const next = rng(seed), lean = (next() - 0.5) * 3, side = (y, m) => 8 + lean * (y / 190 - 0.5) + m * (wide / 2) * (0.72 + 0.34 * (y / 190) + (y > 176 ? ((y - 176) / 14) ** 2 * 0.45 : 0)) + Math.sin(y * 0.11 + seed + m) * 0.16, L = [], R = [];
  for (let y = -4; y <= 192; y += 4) { L.push([side(y, -1), y]); R.unshift([side(y, 1), y]); }
  const p = new Path2D(); for (const [x, y] of [...L, ...R]) p.lineTo(x, y); p.closePath(); g.fillStyle = "#e9ebe6"; g.fill(p); g.save(); g.clip(p);
  // Shade on one side, and the scars.
  g.fillStyle = "#b9c4c8"; const s = new Path2D(); for (let y = -4; y <= 192; y += 4) s.lineTo(side(y, 1) - wide * (0.3 + 0.08 * Math.sin(y * 0.4 + seed)), y); s.lineTo(20, 192); s.lineTo(20, -4); s.closePath(); g.fill(s);
  for (let y = 4 + next() * 6; y < 188; y += 3 + next() * 9) { const m = next() < 0.5 ? -1 : 1, l = wide * (0.25 + next() * 0.6), x = side(y, m); stroke(g, x - m * -0.4, y, x - m * l, y + (next() - 0.5) * 0.8, 0.35 + next() * 0.9, INK, (next() - 0.5) * 0.6); }
  for (let i = 0; i < 4; i++) { const y = 20 + i * 42 + next() * 22, m = i % 2 ? 1 : -1, x = side(y, m); g.fillStyle = INK; g.fill(blob([[x + m * 0.6, y - 3.4], [x - m * wide * 0.5, y - 0.8], [x - m * wide * 0.56, y + 0.6], [x + m * 0.6, y + 3]])); }
  g.restore(); g.strokeStyle = INK; g.lineWidth = 0.55; g.stroke(p);
  // Its foot is in the snow.
  const w = wide * 1.35, heap = new Path2D(`M${8 - w} 196 C${8 - w * 0.9} 190 ${8 - w * 0.5} 187.6 ${8 - w * 0.1} 188 C${8 + w * 0.5} 187 ${8 + w * 0.8} 190.4 ${8 + w} 196Z`); g.fillStyle = "#fbfaf3"; g.fill(heap); g.globalCompositeOperation = "destination-out"; const f = g.createLinearGradient(0, 190, 0, 196); f.addColorStop(0, "#0000"); f.addColorStop(1, "#000"); g.fillStyle = f; g.fillRect(0, 190, 16, 6); g.globalCompositeOperation = "source-over";
};
/** One step in the snow, 16 by 12: two drops side by side, and the edge that was pushed up. */
export function drawStep(g) {
  g.translate(8, 6); for (const s of [-1, 1]) {
    const drop = new Path2D(`M${s * 0.5} 3.6 C${s * 0.2} 1 ${s * 0.3} -2 ${s * 1.1} -3.9 C${s * 2.9} -2.4 ${s * 3.5} 1.2 ${s * 2.5} 3.5 C${s * 1.9} 4.4 ${s * 0.9} 4.4 ${s * 0.5} 3.6Z`);
    g.strokeStyle = "#cfd9dd"; g.lineWidth = 1.5; g.lineJoin = "round"; g.stroke(drop); g.fillStyle = "#6f808b"; g.fill(drop); g.save(); g.clip(drop); g.translate(0, 1.05); g.fillStyle = "#a3b2ba"; g.fill(drop); g.restore(); g.strokeStyle = INK; g.lineWidth = 0.42; g.stroke(drop);
  }
  for (const [x, y, r] of [[-5, 2.4, 0.42], [5.2, 1, 0.34], [-4.4, -2.6, 0.28], [4.7, 3.6, 0.5], [0.2, 5, 0.3]]) { g.fillStyle = "#b5c2c9"; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
}
/** Snow that has settled on every edge that looks up. Takes a drawing, gives back one of the same size. */
export function settled(ink, deep, seed = 3) {
  const W = ink.width, H = ink.height, fresh = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c.getContext("2d", { willReadFrequently: true }); }, a = fresh(), next = rng(seed);
  a.drawImage(ink, 0, 0); a.globalCompositeOperation = "destination-out"; for (const [x, y] of [[0, 1], [-0.35, 0.94], [0.35, 0.94]]) a.drawImage(ink, x * deep, y * deep); // what's left is the upper edge of everything
  const d = a.getImageData(0, 0, W, H).data, out = fresh(), p = new Path2D();
  for (let x = 0; x < W; x += Math.max(1, Math.round(deep * 0.16))) for (let y = 0, run = 0; y < H; y++) { const on = d[(y * W + x) * 4 + 3] > 120; if (on) run++; if ((!on || y === H - 1) && run) { if (run > deep * 0.45) { const r = Math.min(run, deep) * (0.34 + next() * 0.2), cy = y - run + r * 0.55; p.moveTo(x + r, cy); p.arc(x, cy, r, 0, TAU); } run = 0; } }
  out.fillStyle = INK; out.strokeStyle = INK; out.lineWidth = deep * 0.16; out.stroke(p); out.fillStyle = "#f3f6f5"; out.fill(p); return out.canvas;
}

/** Its plain shape, without the light edge of `r` pixels around it. Half as large, because it's only seen through snow. */
export function shade({ ink, plate }, r) {
  const W = Math.round(ink.width / 2), H = Math.round(ink.height / 2), fresh = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c.getContext("2d", { willReadFrequently: true }); }, a = fresh(), b = fresh(), c = fresh();
  a.drawImage(ink, 0, 0, W, H); if (plate) { const m = fresh(); m.drawImage(plate, 0, 0, W, H); const d = m.getImageData(0, 0, W, H); for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = d.data[i]; m.putImageData(d, 0, 0); a.drawImage(m.canvas, 0, 0); }
  b.fillRect(0, 0, W, H); b.globalCompositeOperation = "destination-out"; b.drawImage(a.canvas, 0, 0); c.drawImage(a.canvas, 0, 0); c.globalCompositeOperation = "destination-out"; for (let i = 0; i < 14; i++) c.drawImage(b.canvas, Math.cos((i / 14) * TAU) * r / 2, Math.sin((i / 14) * TAU) * r / 2); return c.canvas;
}
/** The outline of a drawing as one long line, from the point nearest to `from`, as [x, y] in its own units. `way` 1 or -1 is the direction. */
export function outline(canvas, k, [ox, oy], from, way = 1) {
  const W = canvas.width, H = canvas.height, d = canvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 127;
  let sx = -1, sy = -1; for (let y = 0; y < H && sx < 0; y++) for (let x = 0; x < W; x++) if (on(x, y)) { sx = x; sy = y; break; } if (sx < 0) return [];
  // Around the edge with one hand on the wall.
  const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], P = []; let x = sx, y = sy, dir = 0; for (let n = 0; n < 60000; n++) { P.push([x, y]); let i = 0; for (; i < 8; i++) { const e = (dir + 6 + i) % 8; if (on(x + D[e][0], y + D[e][1])) { x += D[e][0]; y += D[e][1]; dir = e; break; } } if (i === 8 || (x === sx && y === sy && n > 2)) break; }
  let Q = P; for (let pass = 0; pass < 3; pass++) { const n = Q.length, r = 3; Q = Q.map((_, i) => { let a = 0, b = 0; for (let j = -r; j <= r; j++) { const q = Q[(i + j + n) % n]; a += q[0]; b += q[1]; } return [a / (2 * r + 1), b / (2 * r + 1)]; }); }
  const all = Q.filter((_, i) => i % 3 === 0).map(([a, b]) => [(a + 0.5) / k + ox, (b + 0.5) / k + oy]); let best = 0, far = 1e9; all.forEach(([a, b], i) => { const l = Math.hypot(a - from[0], b - from[1]); if (l < far) { far = l; best = i; } });
  const turned = [...all.slice(best), ...all.slice(0, best)]; if (way < 0) turned.reverse(); turned.push(turned[0]);
  let long = 0; return turned.map((q, i) => { if (i) long += Math.hypot(q[0] - turned[i - 1][0], q[1] - turned[i - 1][1]); return [...q, long]; });
}
/** Draws that line up to a length. Thick on the way down, thin on the way up, as a pen leaves it. Gives back where the pen is. */
export function write(g, L, upto, { w = 0.55, color = INK } = {}) {
  let n = L.findIndex((q) => q[2] >= upto); if (n < 0) n = L.length - 1; if (n < 1) return L[0]; const a = [], b = [], end = L[n][2];
  for (let i = 0; i <= n; i++) { const p = L[Math.max(0, i - 2)], q = L[Math.min(L.length - 1, i + 2)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, r = (w / 2) * (0.72 + 0.5 * Math.max(0, dy / l) + 0.24 * Math.sin(L[i][2] * 0.07)) * Math.min(1, (L[i][2] + 0.6) / 4, (end - L[i][2] + 1.5) / 5); a.push([L[i][0] - (dy / l) * r, L[i][1] + (dx / l) * r]); b.push([L[i][0] + (dy / l) * r, L[i][1] - (dx / l) * r]); }
  g.fillStyle = color; for (let i = 0; i < n; i += 60) { const e = Math.min(n, i + 61); g.beginPath(); for (let j = i; j <= e; j++) g.lineTo(...a[j]); for (let j = e; j >= i; j--) g.lineTo(...b[j]); g.fill(); }
  return L[n];
}
