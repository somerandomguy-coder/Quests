// Drawings for the scene of level 40, second half: morning, and four things that get their endings. Units as in s40.js.
import { INK, CREAM, RED, TAU, path, stroke } from "./ink.js";
import { rng } from "./film.js";

const STONE = "#cfcbbb", DECK = 20;
const fine = (g, d, t = 0.7, color = INK) => { g.strokeStyle = color; g.lineWidth = t; g.lineJoin = g.lineCap = "round"; const p = typeof d === "string" ? path(d) : d; g.stroke(p); return p; };
const shape = (g, d, fill = CREAM, t = 1) => { const p = typeof d === "string" ? path(d) : d; g.fillStyle = fill; g.fill(p); fine(g, p, t); return p; };

function stones(g, x0, x1, y0, y1, seed) { const r = rng(seed); for (let y = y0; y < y1; y += 4.6) for (let x = x0 - r() * 6; x < x1; x += 6 + r() * 6) if (r() < 0.62) fine(g, `M${x},${y + 4} h${3 + r() * 4} v${-2 - r() * 1.4}`, 0.4); }
/** One pier and the half arches beside it. */
function arch(g, x0, x1, seed) {
  const w = x1 - x0, mid = (x0 + x1) / 2, p = path(`M${x0 - 4},${DECK} H${x1 + 4} V74 H${x1 - 3} V${DECK + 26} C${x1 - 3},${DECK + 8} ${mid + w * 0.24},${DECK + 7} ${mid},${DECK + 7} C${mid - w * 0.24},${DECK + 7} ${x0 + 3},${DECK + 8} ${x0 + 3},${DECK + 26} V74 H${x0 - 4}Z`);
  shape(g, p, STONE, 0.9); g.save(); g.clip(p); stones(g, x0 - 4, x1 + 4, DECK + 1, 74, seed); g.fillStyle = "rgba(29,25,22,.16)"; g.fillRect(x0 - 4, DECK, 3, 60); g.fillRect(x1 - 3, DECK, 3, 60); g.restore();
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 + i / 8), x = mid + Math.cos(a) * (w / 2 - 3), y = DECK + 25 + Math.sin(a) * 18; fine(g, `M${x},${y} L${mid + Math.cos(a) * (w / 2 + 0.6)},${DECK + 25 + Math.sin(a) * 21.6}`, 0.45); }
}
function halfArch(g, x, side) { const p = path(`M${x - side * 4},${DECK} H${x + side * 31} L${x + side * 27},${DECK + 5.4} L${x + side * 24},${DECK + 8.6} C${x + side * 12},${DECK + 9} ${x + side * 3},${DECK + 12} ${x + side * 3},${DECK + 28} V74 H${x - side * 4}Z`); shape(g, p, STONE, 0.9); g.save(); g.clip(p); stones(g, Math.min(x - side * 4, x + side * 32), Math.max(x - side * 4, x + side * 32), DECK + 1, 74, x + 60); g.restore(); }
const rail = (g, x0, x1) => { shape(g, `M${x0},${DECK - 1.6} H${x1} V${DECK + 1.8} H${x0}Z`, CREAM, 0.9); for (let x = x0 + 2; x < x1 - 1; x += 5) shape(g, `M${x},${DECK - 1.6} v-5.4 h1.8 v5.4Z`, CREAM, 0.6); shape(g, `M${x0},${DECK - 8.4} H${x1} v2 H${x0}Z`, CREAM, 0.7); };

/** 360 by 210, the middle is (0, 0). */
export function drawValley(g) {
  g.translate(180, 105); const r = rng(23), s = g.createLinearGradient(0, -105, 0, 40); for (const [o, c] of [[0, "#9fb4c6"], [0.45, "#c9d6dd"], [0.8, "#f0ead8"], [1, "#f7e6c6"]]) s.addColorStop(o, c); g.fillStyle = s; g.fillRect(-180, -105, 360, 210);
  for (let i = 0; i < 15; i++) { const x = -176 + r() * 340, y = -92 + r() * 74, w = 18 + r() * 34; fine(g, `M${x},${y} c${w * 0.2},-3 ${w * 0.3},-3 ${w * 0.45},-.6 c${w * 0.15},-2 ${w * 0.35},-1.6 ${w * 0.55},.8`, 0.55, "rgba(29,25,22,.42)"); }
  for (const [y, a, c, seed] of [[-4, 15, "#b4c0c6", 1], [8, 11, "#93a4ab", 2], [22, 8, "#71858a", 3]]) { const q = rng(seed * 7), l = [q() * 9, q() * 9, q() * 9], top = (x) => y - a * (0.5 + 0.5 * Math.sin(x * 0.028 + l[0])) - a * 0.5 * Math.sin(x * 0.071 + l[1]) - a * 0.18 * Math.sin(x * 0.19 + l[2]), p = new Path2D(), t = new Path2D(); p.moveTo(-182, 110); for (let x = -182; x <= 182; x += 2) { p.lineTo(x, top(x)); t.lineTo(x, top(x)); } p.lineTo(182, 110); p.closePath(); g.fillStyle = c; g.fill(p); fine(g, t, 0.6, "rgba(29,25,22,.7)"); for (let i = 0; i < 40; i++) { const x = -180 + q() * 360; stroke(g, x, top(x) + 1, x + 3 + q() * 4, top(x) + 5 + q() * 7, 0.5, "rgba(29,25,22,.45)", 1); } }
  // The river.
  g.fillStyle = "#dfe7e4"; g.fillRect(-180, 62, 360, 45); for (let i = 0; i < 46; i++) { const x = -180 + r() * 350, y = 64 + r() * 38, w = 8 + r() * 24; fine(g, `M${x},${y} q${w / 2},-1.6 ${w},0`, 0.35 + r() * 0.5, "rgba(29,25,22,.6)"); }
  // The bridge, with a hole in its middle.
  for (const [a, b, n] of [[-180, -132, 1], [-132, -88, 2], [-88, -48, 3], [48, 88, 6], [88, 132, 7], [132, 180, 8]]) arch(g, a, b, n);
  halfArch(g, -48, 1); halfArch(g, 48, -1); rail(g, -182, -15); rail(g, 15, 182);
  for (const [x, y] of [[-15, 21], [-13.6, 24.6], [-15.6, 27]]) shape(g, `M${x},${y} l3.2,1 l-1,3 l-3,-1Z`, STONE, 0.6); for (const [x, y] of [[13, 22], [14.4, 26]]) shape(g, `M${x},${y} l3,-1 l1,3 l-3,1Z`, STONE, 0.6);
  // A tower on it.
  const t = shape(g, `M58,${DECK - 2} V-38 H84 V${DECK - 2}Z`, CREAM, 1); g.save(); g.clip(t); stones(g, 58, 84, -36, 16, 5); g.fillStyle = "rgba(29,25,22,.2)"; g.fillRect(77, -40, 8, 62); g.restore(); shape(g, "M54,-38 L71,-64 L88,-38Z", RED, 1); for (let i = 0; i < 5; i++) fine(g, `M${60 + i * 5},-39 L${68 + i * 1.4},-56`, 0.45); shape(g, "M66,-22 C66,-30 76,-30 76,-22 V-13 H66Z", INK, 0.8); fine(g, "M71,-64 v-9", 0.9); shape(g, "M71,-73 l9,2.6 l-9,3Z", CREAM, 0.7);
  // The bank in front.
  const bank = shape(g, "M-182,106 V78 C-150,70 -120,72 -94,76 C-70,80 -50,88 -20,92 C10,95 30,88 52,84 C90,78 140,74 182,80 V106Z", "#4c5f56", 1); g.save(); g.clip(bank); for (let i = 0; i < 150; i++) { const x = -180 + r() * 360, y = 76 + r() * 30; stroke(g, x, y, x + 1 - r() * 3, y - 3 - r() * 4, 0.6, INK, 1); } g.restore();
}

/** What was missing in the middle. Its middle is (0, 20). 44 by 40. */
export function drawSpan(g) { g.translate(22, -2); const p = shape(g, `M-22,${DECK} H22 V${DECK + 8.4} C14,${DECK + 6.2} 8,${DECK + 5.6} 0,${DECK + 5.6} C-8,${DECK + 5.6} -14,${DECK + 6.2} -22,${DECK + 8.4}Z`, CREAM, 0.9); g.save(); g.clip(p); for (let i = -4; i <= 4; i++) fine(g, `M${i * 4.6 - 0.6},${DECK} L${i * 4.2},${DECK + 9}`, 0.5); g.restore(); rail(g, -22, 22); }
/** It leans on the tower. 20 by 66, and the four rungs that were missing, 20 by 30. */
export function drawLadder(g) { for (const [a, b] of [[3, 7], [11, 15]]) shape(g, `M${a},64 L${b},3 h2 L${a + 2.2},64Z`, "#b98a52", 0.7); for (let i = 0; i < 7; i++) shape(g, `M${4.6 + i * 0.35},${59 - i * 5.3} h8.4 v1.9 h-8.4Z`, "#b98a52", 0.6); }
export function drawRungs(g) { for (let i = 0; i < 4; i++) shape(g, `M${7 + i * 0.36},${22 - i * 5.3} h8.4 v1.9 h-8.4Z`, CREAM, 0.6); }

/** An open book on a stone. 64 by 40. With `last`, only the line that was missing. */
export function drawBook(g, last) {
  g.translate(32, 22); if (last) { fine(g, "M6,-4.6 C9,-6.4 12,-3.6 14.4,-5.4 C17,-7 19,-4 21,-5.4 C22.6,-6.4 23.6,-5.4 24.6,-5.6", 1.3); g.fillStyle = INK; g.beginPath(); g.arc(26.6, -5, 1, 0, TAU); g.fill(); return; }
  shape(g, "M-30,16 C-26,8 -14,7 0,8 C14,7 26,8 30,16 Z", "#5d6e66", 0.9); shape(g, "M-29,9 L-28,-12 H28 L29,9 C18,7 8,8 0,11 C-8,8 -18,7 -29,9Z", RED, 1); shape(g, "M0,9 C-8,5 -18,4.6 -27,6.6 L-26,-13 C-17,-15 -7,-14.4 0,-10.6Z", CREAM, 0.9); shape(g, "M0,9 C8,5 18,4.6 27,6.6 L26,-13 C17,-15 7,-14.4 0,-10.6Z", CREAM, 0.9);
  for (let i = 0; i < 6; i++) fine(g, `M-23,${-10 + i * 2.9} C-17,${-11.6 + i * 2.9} -9,${-11 + i * 2.9} -3.4,${-8 + i * 2.9}`, 0.6); g.fillStyle = "rgba(29,25,22,.1)"; g.fill(path("M0,9 C3,7.4 6,6.4 8,5.8 L7,-13 C4,-12.6 2,-11.6 0,-10.6Z"));
}
/** A wooden frame for the bell. 48 by 62, the bell hangs from (24, 12). */
export function drawFrame(g) { shape(g, "M5,60 L8,9 h4 L10.6,60Z", "#8d6a41", 0.9); shape(g, "M43,60 L40,9 h-4 L37.4,60Z", "#8d6a41", 0.9); shape(g, "M2,5 H46 v5 H2Z", "#a67d4c", 0.9); fine(g, "M11,20 L18,10 M37,20 L30,10", 1.6, "#8d6a41"); fine(g, "M6,7 h16 M28,8 h14", 0.4); }
/** It hangs from (15, 0) of 30 by 36. */
export function drawBell(g, metal) {
  const p = path("M15,3 C20,3 22.6,7 23,13 C23.4,20 25,24 28,28 C24,30.4 6,30.4 2,28 C5,24 6.6,20 7,13 C7.4,7 10,3 15,3Z"); if (!metal) { g.strokeStyle = INK; g.lineWidth = 2; g.stroke(p); g.lineWidth = 1.4; g.beginPath(); g.arc(15, 2, 2, 0, TAU); g.stroke(); return; }
  g.fillStyle = "rgb(255,128,120)"; g.fill(p); g.save(); g.clip(p); const s = g.createLinearGradient(2, 0, 28, 0); for (const [o, v] of [[0, 70], [0.3, 200], [0.5, 220], [1, 70]]) s.addColorStop(o, `rgb(255,${v},120)`); g.fillStyle = s; g.fillRect(0, 0, 30, 36); for (const [y, v] of [[10, 60], [11.2, 230], [23, 60], [24.4, 235], [27.4, 60]]) { g.strokeStyle = `rgb(255,${v},120)`; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(15, y + 2.4, 30, y); g.stroke(); } g.restore();
}
export function drawClapper(g) { fine(g, "M5,8 V29", 1.2); g.fillStyle = INK; g.beginPath(); g.arc(5, 30, 2.6, 0, TAU); g.fill(); }
