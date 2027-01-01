// Drawing tools for the scenes: ink with a cream edge, and plates for metal (red: how much, green: how high, 128 is flat).
export const INK = "#1d1916", CREAM = "#f6eedb", RED = "#8c1f1b", TAU = Math.PI * 2;

/** A canvas that counts in the scene's own units, `k` pixels each. */
export function sheet(w, h, k, paint, fill = null) {
  const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
  const g = c.getContext("2d", { willReadFrequently: true }); if (fill) { g.fillStyle = fill; g.fillRect(0, 0, c.width, c.height); }
  g.scale(k, k); paint(g, w, h); return c;
}
export const path = (d) => new Path2D(d);
export const high = (v) => `rgb(255,${Math.round(v)},0)`;
/** A raised line with soft sides. */
export function ridge(g, p, w, top = 235, foot = 84) { g.lineJoin = g.lineCap = "round"; for (const [k, v] of [[1, foot], [0.72, 128], [0.5, (128 + top) / 2], [0.24, top]]) { g.strokeStyle = high(v); g.lineWidth = w * k; g.stroke(p); } }
export function groove(g, p, w, v = 40) { g.lineJoin = g.lineCap = "round"; for (const [k, a] of [[1, (128 + v) / 2], [0.55, v]]) { g.strokeStyle = high(a); g.lineWidth = w * k; g.stroke(p); } }
/** A round nail head. */
export function nail(g, x, y, r) { const s = g.createRadialGradient(x, y, 0, x, y, r); for (const [o, v] of [[0, 236], [0.35, 224], [0.68, 176], [0.84, 120], [0.93, 48], [1, 128]]) s.addColorStop(o, high(v)); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
/** A ring whose height goes up and down between two radii. */
export function rim(g, cx, cy, r0, r1, stops) { const s = g.createRadialGradient(cx, cy, r0, cx, cy, r1); for (const [o, v] of stops) s.addColorStop(o, high(v)); g.fillStyle = s; g.beginPath(); g.arc(cx, cy, r1, 0, TAU); g.arc(cx, cy, r0, 0, TAU, true); g.fill(); }

/** Wedge-shaped strokes, as a brush pen leaves them. */
export function stroke(g, x0, y0, x1, y1, w, color, bend = 0) {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l, ny = (x1 - x0) / l, mx = (x0 + x1) / 2 + nx * bend, my = (y0 + y1) / 2 + ny * bend;
  g.fillStyle = color; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx + nx * w, my + ny * w, x1, y1); g.quadraticCurveTo(mx - nx * w * 0.35, my - ny * w * 0.35, x0, y0); g.fill();
}
/** A tapered limb through a few points. */
export function limb(points, widths) {
  const p = new Path2D(), L = [], R = [];
  points.forEach(([x, y], i) => { const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * widths[i], ny = ((b[0] - a[0]) / l) * widths[i]; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); });
  const all = [...L, ...R]; p.moveTo((all.at(-1)[0] + all[0][0]) / 2, (all.at(-1)[1] + all[0][1]) / 2);
  all.forEach((q, i) => { const n = all[(i + 1) % all.length]; p.quadraticCurveTo(q[0], q[1], (q[0] + n[0]) / 2, (q[1] + n[1]) / 2); }); p.closePath(); return p;
}
/** A closed, soft shape through points. */
export function blob(points) { const p = new Path2D(), n = points.length, mid = (i) => { const a = points[i % n], b = points[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; p.moveTo(...mid(n - 1)); points.forEach((q, i) => p.quadraticCurveTo(q[0], q[1], ...mid(i))); p.closePath(); return p; }
/** Where two straight bones of these lengths bend, so that they reach from a to b. */
export function knee([ax, ay], [bx, by], l1, l2, side = 1) { const dx = bx - ax, dy = by - ay, d = Math.min(Math.hypot(dx, dy) || 0.01, (l1 + l2) * 0.999), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)), ux = dx / (Math.hypot(dx, dy) || 1), uy = dy / (Math.hypot(dx, dy) || 1); return [ax + ux * a - uy * h * side, ay + uy * a + ux * h * side]; }
