// The place of the scene of level 55: rocks, the gate, spray, the boat and the one who stands in it.
import { INK, CREAM, RED, TAU, path, limb, stroke } from "./ink.js";
import { rng } from "./film.js";

const STONE = "#b9bcae", DARK = "#26302d";
/** Rocks at the left, 130 by 230. Their edge towards the water lies around x = 118. Turned around they're the right side. */
export function drawRocks(seed) {
  return (g) => {
    const r = rng(seed), edge = []; for (let y = -4; y <= 234; y += 9) edge.push([112 + Math.sin(y * 0.05 + seed) * 7 + (r() - 0.5) * 11 + (y > 190 ? (y - 190) * 0.25 : 0), y]);
    const rock = new Path2D(); rock.moveTo(-4, -4); for (const [x, y] of edge) rock.lineTo(x, y); rock.lineTo(-4, 234); rock.closePath(); g.fillStyle = "#1c2422"; g.fill(rock); g.save(); g.clip(rock);
    // Steps in the rock, each with a light top and strokes of shade.
    for (let i = 0; i < 34; i++) { const y = r() * 236, x = 118 - r() * 120, w = 16 + r() * 34, h = 12 + r() * 26; g.fillStyle = ["#2b3633", "#35423e", "#222c29"][Math.floor(r() * 3)]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.5, y - 3 - r() * 4); g.lineTo(x + w, y + r() * 4); g.lineTo(x + w * 0.9, y + h); g.lineTo(x + w * 0.1, y + h * 0.9); g.closePath(); g.fill(); g.strokeStyle = "#0d1211"; g.lineWidth = 0.8; g.stroke(); g.strokeStyle = "rgba(214,218,200,.55)"; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x + 1, y + 0.6); g.lineTo(x + w * 0.5, y - 2.4 - r() * 3); g.lineTo(x + w - 1, y + 1); g.stroke(); for (let j = 0; j < 6; j++) { const a = x + w * (0.45 + r() * 0.45); stroke(g, a, y + 3 + r() * h * 0.4, a - 2 - r() * 3, y + h * (0.6 + r() * 0.35), 0.7, "#0d1211"); } }
    g.restore(); g.strokeStyle = "#0b0f0e"; g.lineWidth = 2; g.lineJoin = "round"; g.beginPath(); edge.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    // Crooked pines on the edge.
    for (const [x, y, k, m] of [[100, 46, 1, 1], [108, 104, 0.72, 1], [84, 22, 0.8, -1]]) { g.save(); g.translate(x, y); g.scale(k * m, k); g.fillStyle = "#0e1413"; g.fill(limb([[0, 4], [5, -8], [3, -18], [11, -28]], [2.4, 1.9, 1.4, 0.5])); g.fill(limb([[4, -12], [12, -15], [20, -14]], [1.1, 0.9, 0.3])); for (const [a, b, w] of [[11, -30, 15], [1, -21, 12], [20, -16, 12], [6, -36, 10]]) { g.fillStyle = "#16211e"; g.strokeStyle = "#8fa093"; g.lineWidth = 0.6; const p = new Path2D(`M${a - w},${b + 2} C${a - w * 0.9},${b - 4} ${a - w * 0.3},${b - 7} ${a},${b - 6} C${a + w * 0.4},${b - 7.5} ${a + w * 0.9},${b - 3} ${a + w},${b + 2} C${a + w * 0.3},${b + 3.4} ${a - w * 0.4},${b + 3.4} ${a - w},${b + 2}Z`); g.fill(p); g.stroke(p); for (let i = 0; i < 9; i++) stroke(g, a - w * 0.8 + (i * w * 1.6) / 8, b + 1.4, a - w * 0.75 + (i * w * 1.5) / 8, b - 3.6, 0.5, "#5f7168"); } g.restore(); }
  };
}
/** The gate, 96 by 62: two pillars, two beams, a roof with lifted ends. Its feet stand at y = 60. */
export function drawGate(g) {
  const line = (p, w = 1.1) => { g.strokeStyle = "#0c1110"; g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.stroke(p); }, fill = (p, c) => { g.fillStyle = c; g.fill(p); line(p); };
  for (const m of [0, 1]) { g.save(); if (m) { g.translate(96, 0); g.scale(-1, 1); } fill(path("M15,60 L17.4,20 H25 L26.6,60Z"), STONE); fill(path("M12.4,62 L14,55 H27.6 L29,62Z"), "#8f968a"); g.fillStyle = "#7b847a"; g.fill(path("M21.6,20 H25 L26.6,55 H22.6Z")); for (const y of [28, 36, 44]) { g.strokeStyle = "#0c1110"; g.lineWidth = 0.7; g.beginPath(); g.moveTo(17.4 - (y - 20) * 0.06, y); g.lineTo(25 + (y - 20) * 0.03, y); g.stroke(); } for (let i = 0; i < 5; i++) stroke(g, 24.6, 24 + i * 6.4, 20.6, 26 + i * 6.4, 0.7, "#0c1110"); g.restore(); }
  fill(path("M10,27 H86 V31.6 H10Z"), RED); fill(path("M8,18.6 H88 L87,23.6 H9Z"), RED); g.fillStyle = "rgba(0,0,0,.28)"; g.fill(path("M9,21.6 H87 L87,23.6 H9Z M10,29.8 H86 V31.6 H10Z")); fill(path("M40,16.6 H56 V33.4 H40Z"), CREAM); g.strokeStyle = INK; g.lineWidth = 0.7; g.strokeRect(41.8, 18.4, 12.4, 13.2);
  // A drop on the sign: nothing else is needed.
  g.fillStyle = INK; g.fill(path("M48,20 C49.6,23.2 51.4,25 51.4,27 C51.4,29 49.9,30.2 48,30.2 C46.1,30.2 44.6,29 44.6,27 C44.6,25 46.4,23.2 48,20Z"));
  const roof = path("M1,13 C10,13.4 18,11 25,6.4 C33,3.2 41,2.4 48,2.4 C55,2.4 63,3.2 71,6.4 C78,11 86,13.4 95,13 C91,17.6 85,19.4 78,19.6 H18 C11,19.4 5,17.6 1,13Z"); fill(roof, DARK); g.save(); g.clip(roof); for (let i = 0; i < 27; i++) { const x = 6 + i * 3.25, t = (x - 48) / 42; stroke(g, 48 + t * 30, 1, x, 20, 0.8, "#8d9a8e", t * 3); } g.restore(); line(roof, 1.3); g.strokeStyle = STONE; g.lineWidth = 1.4; g.stroke(path("M26,5.8 C34,2.6 41,1.9 48,1.9 C55,1.9 62,2.6 70,5.8"));
}
/** Foam, 120 by 46: round waves with curls, their feet at the lower edge. */
export function drawFoam(seed, feet = true) {
  return (g) => {
    const r = rng(seed), puffs = []; for (let i = 0; i < 15; i++) puffs.push(feet ? [13 + i * 6.7 + (r() - 0.5) * 5, 36 - Math.sin((i / 14) * Math.PI) * 10 + (r() - 0.5) * 9, 6.4 + r() * 5] : [9 + i * 7.3, 25 + (r() - 0.5) * 7, 3.6 + Math.sin((i / 14) * Math.PI) * 4 + r() * 3]);
    g.fillStyle = INK; for (const [x, y, q] of puffs) { g.beginPath(); g.arc(x, y, q + 0.9, 0, TAU); g.fill(); } g.fillStyle = "#e9ece0"; for (const [x, y, q] of puffs) { g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); } if (feet) g.fillRect(9, 31, 102, 15);
    g.lineCap = "round"; for (const [x, y, q] of puffs) { g.strokeStyle = "#5e7770"; g.lineWidth = 0.8; g.beginPath(); for (let i = 0; i < 26; i++) { const a = -2.4 + i * 0.27, l = q * (0.82 - i * 0.026); g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * l, y + Math.sin(a) * l); } g.stroke(); }
    for (let i = 0; i < 26; i++) { const x = r() * 120, y = 4 + r() * 20, q = 0.5 + r() * 1.3; g.fillStyle = INK; g.beginPath(); g.arc(x, y, q + 0.45, 0, TAU); g.fill(); g.fillStyle = "#eef0e4"; g.beginPath(); g.arc(x, y, q, 0, TAU); g.fill(); }
    if (feet) { const e = g.createLinearGradient(0, 30, 0, 44); e.addColorStop(0, "rgba(0,0,0,0)"); e.addColorStop(1, "#000"); g.globalCompositeOperation = "destination-out"; g.fillStyle = e; g.fillRect(-2, 30, 124, 18); g.globalCompositeOperation = "source-over"; }
  };
}
/** The pool, 360 by 46. */
export function drawPool(g) {
  const s = g.createLinearGradient(0, 0, 0, 46); s.addColorStop(0, "#8ba39a"); s.addColorStop(0.35, "#4c655e"); s.addColorStop(1, "#1d2b28"); g.fillStyle = s; g.fillRect(0, 0, 360, 46); const r = rng(21);
  for (let i = 0; i < 90; i++) { const y = 2 + r() ** 1.3 * 42, w = 8 + y * 0.9 * r(), x = r() * 360; g.strokeStyle = i % 3 ? "#101917" : "#dfe5d8"; g.lineWidth = 0.5 + y * 0.018; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * 0.5, y - 1 - y * 0.05, x + w, y); g.stroke(); }
}
/** A long narrow boat, 84 by 22, its bow to the right. */
export function drawBoat(g) {
  const hull = path("M2,3 C10,9 20,11 34,11.4 C50,11.6 66,9 82,1 C78,10 70,18 58,20 H22 C12,18 5,11 2,3Z"); g.lineJoin = "round"; g.strokeStyle = CREAM; g.lineWidth = 2.4; g.stroke(hull); g.fillStyle = INK; g.fill(hull); g.strokeStyle = CREAM; g.lineWidth = 0.8; g.stroke(path("M7,8.6 C22,15.6 56,15.8 75,8.4")); g.stroke(path("M14,13.6 C26,18 52,18 66,13.6")); for (const x of [24, 36, 48, 60]) stroke(g, x, 11.6, x + 1.4, 18, 0.8, CREAM); g.fillStyle = RED; g.fill(path("M76.6,4.4 L82,1 L79.6,7.6Z"));
}
/** The one in the boat, 56 by 52, feet at (26, 50): a coat that flares in the wind, and a scarf. Without head and arm. */
export function drawCoat(g) {
  const edge = (p) => { g.strokeStyle = CREAM; g.lineWidth = 2; g.lineJoin = "round"; g.stroke(p); }, scarf = path("M24,12 C16,9 8,10 1,5 C4,11 6,13 2,17 C10,17 18,18 25,16Z"), coat = path("M22,11 C27,9 33,10 35,13 C38,19 38,25 40,30 C44,34 50,35 54,40 C50,40 49,43 46,42.4 C44,44 41,42 39,43.4 C36,42 35,44 32,42.6 L29,34 L24,43.6 C21,42.6 19,44.6 16.6,43 C13,44 12,42 8,43 C11,38 16,35 18,29 C19,22 19,15 22,11Z"), legs = path("M19,38 L17,50 H24 L26,40Z M30,38 L33,50 H40 L36.6,40Z");
  edge(legs); edge(coat); edge(scarf); g.fillStyle = INK; g.fill(legs); g.fill(coat); g.save(); g.clip(coat); g.strokeStyle = "#8fa3a0"; g.lineWidth = 0.6; for (let r = 0; r < 12; r++) for (let i = 0; i < 16; i++) { const x = 6 + i * 3.4 + (r % 2) * 1.7, y = 14 + r * 2.8; g.beginPath(); g.arc(x, y, 1.7, 0.2, Math.PI - 0.2); g.stroke(); } g.restore();
  g.fillStyle = INK; g.fill(path("M20,24 C26,27 33,27 38.6,24 L39,28 C33,30.6 25,30.6 19,28Z")); g.fillStyle = RED; g.fill(scarf); g.fill(path("M21,10 C27,13 33,13 37,10 L37,15 C32,18 26,18 21,15.4Z")); g.strokeStyle = INK; g.lineWidth = 0.7; g.stroke(path("M5,8 C12,12 18,12 24,13.6")); g.stroke(scarf);
}
/** The head, 44 by 30, its neck at (22, 27): a ribbed helmet, and on its brow a lying crescent. It looks to the upper right. */
export function drawHelm(g) {
  const edge = (p, w = 2) => { g.strokeStyle = CREAM; g.lineWidth = w; g.lineJoin = "round"; g.stroke(p); }, cap = path("M13,20 C12,11 17,6 23,6 C30,6 34.4,11 34,18 L30,25 H17Z"), guard = path("M14,17 C10,21 7,23 4,24 C8,27.4 14,28 20,27 L20,20Z"), moon = path("M12,3 C14,12 22,17 30,14.6 C36,12.6 40,7 40,0 C43,9 39,18 31,20 C21,22.6 12,14 12,3Z");
  edge(guard); edge(cap); edge(moon); g.fillStyle = INK; g.fill(guard); g.fill(cap); g.fillStyle = CREAM; g.fill(path("M25,19 L33,16.6 L31.6,23.6 C29.6,25.4 27,25 25.4,24Z")); g.fillStyle = INK; g.beginPath(); g.arc(30.2, 20, 0.95, 0, TAU); g.fill(); g.strokeStyle = "#a9b7b4"; g.lineWidth = 0.6; for (const x of [16, 19.5, 23, 26.6]) g.stroke(path(`M23,6.6 C${x},9 ${x - 1.4},14 ${x - 1},19`)); g.stroke(path("M7,23.4 C11,24 15,23 18,21")); g.fillStyle = "#e9bf63"; g.fill(moon); g.strokeStyle = INK; g.lineWidth = 0.7; g.stroke(moon);
}
/** An arm with the long pen, 24 by 96: the shoulder is at (12, 62), the nib at (12, 2). */
export function drawPen(g) {
  const edge = (p, w = 2) => { g.strokeStyle = CREAM; g.lineWidth = w; g.lineJoin = g.lineCap = "round"; g.stroke(p); }, staff = path("M11.2,16 H12.8 L13,94 H11Z"), nib = path("M12,1 C14.6,6 16,11 14.4,17 H9.6 C8,11 9.4,6 12,1Z"), arm = limb([[12, 62], [17, 56], [13, 48]], [3.2, 2.8, 2.2]);
  edge(staff, 1.8); edge(nib); g.fillStyle = INK; g.fill(staff); g.fill(nib); g.strokeStyle = CREAM; g.lineWidth = 0.6; g.stroke(path("M12,4 V11")); g.fillStyle = CREAM; g.beginPath(); g.arc(12, 11.6, 0.9, 0, TAU); g.fill(); g.fillStyle = RED; g.fill(path("M10.6,18 H13.4 V21.6 H10.6Z M10.6,44 H13.4 V53 H10.6Z")); edge(arm); g.fillStyle = INK; g.fill(arm);
}
/** The sky behind the gate: pale, with a few long clouds. 360 by 150. */
export function drawSky(g) {
  const s = g.createLinearGradient(0, 0, 0, 150); s.addColorStop(0, "#c9cdb8"); s.addColorStop(0.5, "#e4e2c8"); s.addColorStop(1, "#d6d8c2"); g.fillStyle = s; g.fillRect(0, 0, 360, 150); const r = rng(5); g.lineCap = "round";
  for (let i = 0; i < 16; i++) { const x = r() * 340, y = 10 + r() * 120, w = 30 + r() * 60; if (Math.abs(x + w / 2 - 180) < 50) continue; g.strokeStyle = "rgba(70,88,80,.5)"; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + w * 0.3, y - 3, x + w * 0.6, y + 2, x + w, y); g.stroke(); }
}
