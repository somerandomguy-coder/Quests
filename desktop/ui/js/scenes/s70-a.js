// Drawings for level 70: clouds, a gate, two guards.
import { INK, CREAM, RED, TAU, path, high, ridge, groove, nail, sheet, blob } from "./ink.js";
import { rng, lerp } from "./film.js";

// ---------- Clouds ----------
const coil = (p, x, y, r, way, from = 0.5, turns = 1.75) => { const n = Math.ceil(turns * 26); for (let i = 0; i <= n; i++) { const q = i / n, a = from * Math.PI + way * q * turns * TAU, l = r * (1 - q) ** 0.82 * 0.97; p[i ? "lineTo" : "moveTo"](x + Math.cos(a) * l, y + Math.sin(a) * l); } };
/** A bank of clouds, `w` by 46, as a list of heads: [x, y, size, which way it curls]. The ones at the back come first. */
function heads(seed, w) {
  const r = rng(seed), all = [], W = w - 34, lean = 0.3 + r() * 0.4;
  for (const [y0, size, gap, wide] of [[17, 8.4, 11.5, 0.56], [24.5, 7.4, 11, 0.8], [31.5, 6, 9.6, 1]]) { const n = Math.round((W * wide) / gap), x0 = w / 2 + (lean - 0.5) * W * (1 - wide) * 1.3; for (let i = 0; i < n; i++) { const q = n > 1 ? i / (n - 1) : 0.5, hill = Math.sin((0.12 + 0.76 * q) * Math.PI) ** 0.8; all.push([x0 + (q - 0.5) * W * wide + (r() - 0.5) * 5, y0 + (1 - hill) * 6 + (r() - 0.5) * 5, size * (0.5 + 0.56 * hill) * (0.78 + r() * 0.44), (q < lean) !== r() < 0.16 ? 1 : -1]); } }
  return all;
}
export const WISPS = [[-1, 29, 27, 25], [1, 27, 27, 25], [-1, 36, 30, 27], [1, 37, 32, 30]];
/** Ink and paper of a bank. `mist` is where its foot begins to fade. */
export function drawBank(seed, w = 120, mist = 30) {
  const all = heads(seed, w);
  return (g) => {
    g.lineJoin = g.lineCap = "round";
    const tail = (x, y, l, t) => { const p = new Path2D(); p.moveTo(x - l * 0.7, y + t * 0.3); p.bezierCurveTo(x - l * 0.3, y - t * 1.1, x + l * 0.4, y - t * 1.5, x + l, y - t * 0.2); p.bezierCurveTo(x + l * 0.6, y + t * 0.9, x + l * 0.1, y + t * 1.5, x - l * 0.7, y + t * 0.3); p.closePath(); return p; };
    for (const [m, y, x, l] of WISPS) { const p = tail(m < 0 ? x : w - x, y, l * m, 2.6); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(p); g.fillStyle = "#f3ead2"; g.fill(p); }
    for (const [x, y, r, way] of all) {
      const c = new Path2D(); c.arc(x, y, r, 0, TAU); g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 0.5, 0, TAU); g.fill();
      const s = g.createLinearGradient(x, y - r, x, y + r); s.addColorStop(0, "#fffaf0"); s.addColorStop(0.5, "#f7efdb"); s.addColorStop(1, "#dfd0a6"); g.fillStyle = s; g.fill(c);
      const p = new Path2D(); coil(p, x, y, r * 0.8, way); g.strokeStyle = INK; g.lineWidth = Math.max(0.3, r * 0.052); g.stroke(p); if (r > 5) { const h = new Path2D(); coil(h, x, y, r * 0.3, way, 0.5, 0.9); g.strokeStyle = "#c08a2e"; g.lineWidth = r * 0.085; g.stroke(h); }
      // Some are only half there: a few strokes of the brush at the shaded side.
      g.save(); g.clip(c); g.strokeStyle = "#b59a5c"; g.lineWidth = 0.34; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x - way * r * 0.1, y - r * 0.2, r * (0.9 + i * 0.1), 0.25 * Math.PI, (0.72 - i * 0.05) * Math.PI); g.stroke(); } g.restore();
    }
    const e = g.createLinearGradient(0, mist, 0, 46); e.addColorStop(0, "#0000"); e.addColorStop(1, "#000"); g.globalCompositeOperation = "destination-out"; g.fillStyle = e; g.fillRect(-2, mist, w + 4, 24); g.globalCompositeOperation = "source-over";
  };
}
/** The small one that carries somebody, 44 by 18. */
export function drawPerch(g) {
  g.lineJoin = g.lineCap = "round"; const all = [[9, 10, 4.6, 1], [35, 10.4, 4.4, -1], [16, 8.4, 5, 1], [28, 8.2, 5.2, -1], [22, 9.6, 5.6, 1], [12, 13, 3.6, -1], [31, 13, 3.6, 1]], tail = (x, l) => `M${x} 11 C${x + l * 0.5} 10 ${x + l * 0.8} 12.6 ${x + l} 11.4 C${x + l * 0.7} 15 ${x + l * 0.3} 15.6 ${x} 14.6Z`;
  for (const p of [path(tail(8, -8)), path(tail(36, 8))]) { g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke(p); g.fillStyle = "#f3ead2"; g.fill(p); }
  for (const [x, y, r] of all) { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r + 0.45, 0, TAU); g.fill(); }
  for (const [x, y, r, way] of all) { const s = g.createLinearGradient(x, y - r, x, y + r); s.addColorStop(0, "#fffaf0"); s.addColorStop(1, "#dccd9f"); g.fillStyle = s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); const p = new Path2D(); coil(p, x, y, r * 0.78, way, 0.5, 1.5); g.strokeStyle = INK; g.lineWidth = 0.34; g.stroke(p); }
}

// ---------- The gate ----------
// 150 by 198, the middle at x = 75, its foot at y = 166, its top at -28.
const roof = (y, w, h, top, lift) => { // eaves at y, half as wide as `w`, `h` high, `top` is half the ridge
  const L = (s) => 75 + s * w, p = new Path2D(); p.moveTo(L(-1), y - lift); p.bezierCurveTo(L(-0.86), y + 1.5, L(-0.6), y + 3, 75, y + 3); p.bezierCurveTo(L(0.6), y + 3, L(0.86), y + 1.5, L(1), y - lift); p.bezierCurveTo(L(0.74), y - h * 0.24, 75 + top + w * 0.12, y - h * 0.5, 75 + top, y - h); p.lineTo(75 - top, y - h); p.bezierCurveTo(75 - top - w * 0.12, y - h * 0.5, L(-0.74), y - h * 0.24, L(-1), y - lift); p.closePath(); return p;
};
const eave = (q, y, lift) => y + 3 - Math.abs(q) ** 5 * (lift + 3) - 0.4 * q * q; // how deep the edge hangs at q, -1 to 1
const ROOFS = [[92, 70, 25, 34, 9], [44, 54, 24, 25, 8], [6, 40, 20, 18, 7]];
const PILLARS = [[-46, 97, 160, 4.1], [-24, 97, 160, 4.5], [24, 97, 160, 4.5], [46, 97, 160, 4.1], [-34, 50, 70, 3], [-14, 50, 70, 3], [14, 50, 70, 3], [34, 50, 70, 3], [-25, 6, 26, 2.3], [-9, 6, 26, 2.3], [9, 6, 26, 2.3], [25, 6, 26, 2.3]];
export function drawGate(g) {
  g.translate(0, 28);
  g.lineJoin = g.lineCap = "round"; const line = (p, w = 0.8, c = INK) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(p); }, fill = (p, c) => { g.fillStyle = c; g.fill(p); }, rect = (x, y, w, h) => { const p = new Path2D(); p.rect(x, y, w, h); return p; };
  // Steps, wider and wider.
  for (let i = 0; i < 4; i++) { const p = rect(75 - 52 - i * 5, 157 + i * 3.2, 104 + i * 10, 3.6); fill(p, ["#fbf4e2", "#f1e7cb", "#e7dab6", "#dbcb9f"][i]); line(p, 0.5); }
  // The walls: what's between the pillars, with the open door in the middle.
  for (const s of [-1, 1]) { const w = rect(s < 0 ? 29 : 99, 100, 22, 57); fill(w, "#f6edd6"); line(w, 0.6); for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) { const q = rect((s < 0 ? 31.5 : 101.5) + x * 6.2, 104 + y * 8.4, 4.8, 7); fill(q, "#e9d9ae"); line(q, 0.4); line(path(`M${(s < 0 ? 31.5 : 101.5) + x * 6.2} ${104 + y * 8.4} l4.8 7 m0 -7 l-4.8 7`), 0.28); } }
  for (const [x, y0, y1, r] of PILLARS) { const p = rect(75 + x - r, y0, r * 2, y1 - y0), s = g.createLinearGradient(75 + x - r, 0, 75 + x + r, 0); s.addColorStop(0, "#6d1613"); s.addColorStop(0.32, "#a92a22"); s.addColorStop(1, "#57100e"); fill(p, s); line(p, 0.8); }
  // Beams with small clouds painted on them.
  for (const [y, w, h] of [[94, 54, 7], [47, 40, 5.4], [9, 29, 4]]) { const p = rect(75 - w, y, w * 2, h); fill(p, "#234a4f"); line(p, 0.8); const n = Math.round(w / 5.2); for (let i = 0; i < n * 2; i++) { const x = 75 - w + ((i + 0.5) * w) / n, c = new Path2D(); coil(c, x, y + h / 2, h * 0.34, i % 2 ? 1 : -1, 0.5, 1.3); line(c, 0.42, "#f3ead2"); } }
  for (const [y, w, h, top, lift] of ROOFS) {
    const p = roof(y, w, h, top, lift); line(p, 3, CREAM); line(p, 1.1);
    // Under the eaves: the ends of the rafters.
    for (let i = -11; i <= 11; i++) { const q = i / 11.6, x = 75 + q * w, e = eave(q, y, lift); g.fillStyle = "#234a4f"; g.fillRect(x - 0.9, e + 0.6, 1.8, 2.6); g.strokeStyle = INK; g.lineWidth = 0.35; g.strokeRect(x - 0.9, e + 0.6, 1.8, 2.6); }
    g.save(); g.clip(p); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.fillRect(0, y - h - 6, 150, h + 12); g.restore(); // here its metal shows
  }
  // A board over the door, and nothing is written on it: only a cloud.
  const b = rect(65, 101, 20, 11); line(b, 2.6, CREAM); fill(b, "#234a4f"); line(b, 0.9); const c = new Path2D(); coil(c, 72.6, 106.8, 2.4, -1, 0.5, 1.5); coil(c, 78, 106, 3.2, 1, 0.5, 1.6); line(c, 0.6, "#f3d98a");
}
export function pressGate(g) {
  g.translate(0, 28);
  for (const [y, w, h, top, lift] of ROOFS) {
    const p = roof(y, w, h, top, lift); g.fillStyle = high(120); g.fill(p); g.save(); g.clip(p);
    const n = Math.round(w / 3.1); for (let i = -n; i <= n; i++) { const q = i / n, x0 = 75 + q * w, x1 = 75 + q * top, y0 = eave(q, y, lift), t = new Path2D(); t.moveTo(x1, y - h); t.bezierCurveTo(lerp(x1, x0, 0.22), y - h * 0.5, lerp(x1, x0, 0.66), y - h * 0.22, x0, y0); ridge(g, t, 2.5, 232, 70); }
    for (let j = 1; j < 6; j++) { const q = j / 6, l = new Path2D(); l.moveTo(75 - lerp(top, w, q ** 1.4), y - h * (1 - q) ** 1.3); l.quadraticCurveTo(75, y - h * (1 - q) ** 1.3 + 3, 75 + lerp(top, w, q ** 1.4), y - h * (1 - q) ** 1.3); groove(g, l, 0.5, 60); }
    g.restore(); const e = new Path2D(); for (let i = -24; i <= 24; i++) { const q = i / 24; e[i === -24 ? "moveTo" : "lineTo"](75 + q * w, eave(q, y, lift) - 0.6); } ridge(g, e, 2.8);
    const r = new Path2D(); r.moveTo(75 - top - 2, y - h); r.lineTo(75 + top + 2, y - h); ridge(g, r, 4); for (const s of [-1, 1]) { const t = new Path2D(); coil(t, 75 + s * (top + 2), y - h - 2.6, 3, s, 0.5, 1); ridge(g, t, 1.6); const k = new Path2D(); coil(k, 75 + s * (w - 0.5), y - lift - 2, 2.2, s, 0.5, 0.9); ridge(g, k, 1.3); }
  }
  for (const [x, y0, y1, r] of PILLARS) for (const y of [y0 + 1.4, y1 - 2.6]) { const p = new Path2D(); p.moveTo(75 + x - r - 0.5, y); p.lineTo(75 + x + r + 0.5, y); ridge(g, p, 3); }
  for (const s of [-1, 1]) for (let y = 0; y < 4; y++) nail(g, 75 + s * 17.4, 118 + y * 9, 1.1);
}

// ---------- The guards ----------
/** One of the two giants, 84 by 128, from the knees up, looking to the right. Pale, as if the sky shone through. */
export function drawGuard(g) {
  g.lineJoin = g.lineCap = "round"; const LINE = "#6f8a94", fill = (d, c = "#f4f1e4d0") => { const p = typeof d === "string" ? path(d) : d; g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; g.fill(p); g.globalCompositeOperation = "source-over"; g.fillStyle = c; g.fill(p); g.strokeStyle = LINE; g.lineWidth = 0.85; g.stroke(p); }, line = (d, w = 0.5) => { g.strokeStyle = LINE; g.lineWidth = w; g.stroke(typeof d === "string" ? path(d) : d); };
  const curl = (x, y, r, way, t = 1.5) => { const p = new Path2D(); coil(p, x, y, r, way, 0.5, t); line(p, 0.5); };
  // Two long bands that hover behind it.
  fill("M30 46 C14 36 4 48 7 64 C10 78 2 88 3 100 C7 92 15 84 13 70 C11 58 18 50 30 56Z"); fill("M50 44 C66 30 76 36 78 50 C79 60 74 66 80 76 C72 72 69 64 71 54 C72 46 62 46 52 54Z");
  // Coat, skirt and the long front.
  fill("M20 128 C18 104 22 88 28 78 L56 78 C64 90 68 106 68 128Z"); for (const x of [26, 34, 52, 60]) line(`M${x + (42 - x) * 0.3} 82 C${x} 98 ${x - 1} 112 ${x - 2} 128`);
  fill("M37 78 L49 78 L51 128 L35 128Z", "#fffaecd8"); for (let i = 0; i < 5; i++) { const p = new Path2D(); p.moveTo(36, 88 + i * 9); p.quadraticCurveTo(39.5, 84 + i * 9, 43, 88 + i * 9); p.quadraticCurveTo(46.5, 92 + i * 9, 50, 88 + i * 9); line(p); }
  // Chest: two round mirrors on plates.
  fill("M25 44 C32 40 52 40 59 44 C62 58 60 70 57 80 L27 80 C23 70 22 56 25 44Z"); g.save(); g.clip(path("M25 44 C32 40 52 40 59 44 C62 58 60 70 57 80 L27 80 C23 70 22 56 25 44Z")); for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { const X = 22 + x * 5 + (y % 2) * 2.5, Y = 44 + y * 5; line(`M${X} ${Y} v2.6 l-2.3 1.5 M${X} ${Y + 2.6} l2.3 1.5`, 0.36); } g.restore();
  for (const [r, c] of [[9, "#fffdf4ee"], [6.6, "#f4f1e4ee"]]) { const p = new Path2D(); p.arc(42, 62, r, 0, TAU); fill(p, c); } curl(42, 62, 4, 1, 1.4); fill("M26 74 C36 78 48 78 58 74 L58 79 C48 83 36 83 26 79Z", "#fffaecee");
  // Arms: the left one rests, the right one holds.
  fill("M24 48 C14 54 11 66 15 78 L23 80 C23 70 25 62 29 58Z"); fill("M14 77 C12 82 14 88 19 88 C24 88 25 82 23 78Z", "#fffdf4ee"); fill("M58 48 C68 52 73 60 73 70 L66 75 C64 67 60 62 55 60Z"); fill("M65 69 C63 75 66 80 71 79 C76 78 77 72 74 68Z", "#fffdf4ee"); line("M67 72 L75 71 M67 75 L75 74");
  // Shoulders like clouds.
  for (const [x, y, r, w] of [[19, 50, 6, 1], [25, 45.5, 7.4, 1], [65, 50, 6, -1], [59, 45.5, 7.4, -1]]) { const p = new Path2D(); p.arc(x, y, r, 0, TAU); fill(p, "#fffaecf0"); curl(x, y, r * 0.76, w); }
  // The head: a calm face with closed eyes, a long thin beard, a helmet that runs to a point.
  fill("M35 30 C35 41 38 46 43 46 C48 46 51 41 51 30Z", "#fffdf4f4"); fill("M31 26 C25 28 21 26 20 20 C18 30 22 38 32 38 C34 34 34 30 34 27Z", "#fffaecf0"); fill("M55 26 C61 28 65 26 66 20 C68 30 64 38 54 38 C52 34 52 30 52 27Z", "#fffaecf0"); curl(25, 30, 3, 1, 1.2); curl(61, 30, 3, -1, 1.2);
  line("M37.4 34.6 C38.6 36 40.4 36 41.4 34.8 M45 34.8 C46 36 48 36 49 34.6", 0.75); line("M37 31.6 C38.6 30.6 40.4 30.8 41.6 31.8 M44.8 31.8 C46 30.8 48 30.6 49.4 31.6", 0.6); line("M43.2 34 C43 36.4 42.6 38 42.2 38.6 C43 39.2 43.8 39 44.2 38.6"); line("M41.4 41.6 C42.6 42.3 44 42.3 45.2 41.6", 0.6);
  fill("M40.6 43.6 C42 47 41.4 55 43.2 62 C45 55 44.6 47 46 43.6 C44.4 44.6 42.2 44.6 40.6 43.6Z", "#fffdf4ee"); line("M42.4 46 C42.8 50 42.8 54 43.1 58 M44.3 46 C44 50 43.9 53 43.5 57", 0.35); line("M41 40.6 C38 41 35.6 44 34.8 48 M45.6 40.6 C48.6 41 51 44 51.8 48", 0.5);
  fill("M30 29 C30 17 36 12 40.6 7 L43 1 L45.4 7 C50 12 56 17 56 29 C48 25.4 38 25.4 30 29Z", "#fffaecf4"); for (const x of [-9, -4.6, 0, 4.6, 9]) line(`M${43 + x} ${26.6 + Math.abs(x) * 0.14} C${43 + x * 0.9} 18 ${43 + x * 0.4} 12 43 7`, 0.45); fill("M29 29.6 C38 25.8 48 25.8 57 29.6 L56.4 33 C48 29.4 38 29.4 29.6 33Z", "#fffdf4fa");
  const e = g.createLinearGradient(0, 92, 0, 126); e.addColorStop(0, "#0000"); e.addColorStop(1, "#000"); g.globalCompositeOperation = "destination-out"; g.fillStyle = e; g.fillRect(-2, 92, 90, 40); g.globalCompositeOperation = "source-over";
}
/** Its lance, 14 by 130, held at (7, 78). */
export function drawLance(g) {
  g.lineJoin = "round"; const LINE = "#6f8a94", fill = (d, c) => { const p = path(d); g.fillStyle = c; g.fill(p); g.strokeStyle = LINE; g.lineWidth = 0.8; g.stroke(p); };
  fill("M6 30 H8 L8.2 128 H5.8Z", "#fffaecee"); fill("M7 1 C9 8 12 13 11.4 20 C11 25 9 27 8.4 30 H5.6 C5 27 3 25 2.6 20 C2 13 5 8 7 1Z", "#fffdf4f4"); g.strokeStyle = LINE; g.lineWidth = 0.5; g.stroke(path("M7 5 V26")); fill("M4.6 30 H9.4 V34 H4.6Z", "#fffaecf4");
  fill("M8 36 C14 38 13 46 10 52 C11 46 9 42 7.6 41Z", "#f1b8a4e0");
}
