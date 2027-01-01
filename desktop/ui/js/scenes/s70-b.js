// Level 70: the page as a piece of paper, and the long red line.
import { lerp, clamp, ease, part } from "./film.js";
import { INK, sheet } from "./ink.js";

// ---------- The sheet on the page ----------
/** Where the character sheet lies, and the top line of its height chart, in window pixels from the window's middle. Null if it can't be seen well enough. */
export function sheetOnPage(card) {
  const s = document.querySelector("main.hero .h-sheet"), chart = s?.querySelector(".h-chart"), W = innerWidth, H = innerHeight; if (!chart || !card?.isConnected || !card.closest("main.hero")) return null;
  const r = s.getBoundingClientRect(), c = chart.getBoundingClientRect(), note = chart.querySelector(".h-note"), k = Math.max(1, Math.min(1.9, s.offsetWidth / 600)), line = c.top + 15, right = note ? chart.clientWidth - note.offsetWidth - 18 : chart.clientWidth;
  if (line < 84 || line > H * 0.56 || r.left < 0 || r.right > W + 1 || r.top < -2 || right < 120) return null;
  const X = W / 2, Y = H / 2; return { k, x: r.left - X, y: r.top - Y, w: r.width, h: line - r.top, line: line - Y, x0: c.left + 32 * k - X, x1: c.left + right - X, letter: c.left + 10 * k - X, node: s };
}
/** A drawing of what's on the page in this box (window pixels from the middle), without canvases: paper, frames, words. */
export function photo(at, [x, y, w, h], k, art) {
  const X = innerWidth / 2, Y = innerHeight / 2, box = [x + X, y + Y, w, h], hits = (r) => r.right > box[0] && r.left < box[0] + w && r.bottom > box[1] && r.top < box[1] + h;
  return sheet(w, h, k, (g) => {
    g.translate(-box[0], -box[1]); const tile = (img, size, x0, y0) => { const p = g.createPattern(img, "repeat"); p.setTransform(new DOMMatrix().translate(x0, y0).scale(size / img.width)); return p; };
    if (at) { const r = at.node.getBoundingClientRect(), p = new Path2D(); p.roundRect(r.left, r.top, r.width, r.height, 3); g.fillStyle = "#f6eedb"; g.fill(p); g.fillStyle = tile(art.stock, 256, r.left, r.top); g.fill(p); frames(g, at.node, hits); } const bar = at && document.querySelector("header"); if (!at) { g.fillStyle = "rgb(13,24,20)"; g.fillRect(...box); } if (bar) { frames(g, bar, hits); words(g, bar, hits); }
    if (at) { words(g, at.node, hits); g.font = `700 ${17 * at.k}px Brygada`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; g.letterSpacing = "0px"; g.fillText("S", at.letter + X, at.line + Y + 1); }
  });
}
function frames(g, root, hits) {
  for (const e of root.querySelectorAll("*")) {
    if (e.tagName === "CANVAS" || e.closest("svg")) continue; const q = e.getBoundingClientRect(); if (!q.width || !hits(q)) continue; const c = getComputedStyle(e), b = parseFloat(c.borderTopWidth) || 0, filled = !/rgba\(.*, 0\)|transparent/.test(c.backgroundColor); if (c.visibility === "hidden" || (!b && !filled)) continue;
    const o = new Path2D(), R = c.borderTopLeftRadius.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : parseFloat(v) / q.width)), rx = R[0] * q.width, ry = (R[1] ?? R[0]) * (c.borderTopLeftRadius.includes("%") ? q.height : q.width); o.roundRect(q.left + b / 2, q.top + b / 2, q.width - b, q.height - b, { x: Math.max(0, rx - b / 2), y: Math.max(0, ry - b / 2) });
    if (filled) { g.fillStyle = c.backgroundColor; g.fill(o); } if (b && c.borderTopStyle !== "none") { g.strokeStyle = c.borderTopColor; g.lineWidth = b; g.stroke(o); }
  }
}
function words(g, root, hits) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), range = document.createRange(); g.textAlign = "left"; g.textBaseline = "alphabetic";
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const e = n.parentElement, text = n.data; if (!text.trim() || e.closest("svg, script, style, .scene")) continue; range.selectNodeContents(n); if (!hits(range.getBoundingClientRect())) continue; const c = getComputedStyle(e); if (c.visibility === "hidden" || +c.opacity === 0) continue;
    g.font = `${c.fontStyle} ${c.fontWeight} ${c.fontSize} ${c.fontFamily}`; g.letterSpacing = c.letterSpacing === "normal" ? "0px" : c.letterSpacing; g.fillStyle = c.color; const m = g.measureText("x"), upper = c.textTransform === "uppercase";
    for (const w of text.matchAll(/\S+/g)) { range.setStart(n, w.index); range.setEnd(n, w.index + w[0].length); const r = range.getClientRects()[0]; if (!r || !hits(r)) continue; g.fillText(upper ? w[0].toUpperCase() : w[0], r.left, r.top + (r.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent); }
  }
}

/** The real page falls, `d` pixels. Null puts it back. */
let falling = null;
export function drop(d) {
  if (d === null) { if (!falling) return; for (const a of falling.all) a.cancel(); document.body.style.overflow = falling.was; falling = null; return; }
  if (!falling) { falling = { was: document.body.style.overflow, all: [...document.body.children].filter((e) => !e.classList.contains("scene") && e.getClientRects().length).map((e) => { const a = e.animate([{ transform: "translateY(0.01px)" }, { transform: "translateY(5000px)" }], { duration: 1000, fill: "both" }); a.pause(); return a; }) }; document.body.style.overflow = "clip"; }
  for (const a of falling.all) a.currentTime = Math.min(999, d / 5);
}

// ---------- The turned card, if there's no sheet to be seen ----------
/** The top of the sheet on a card, 100 by 168: letters and lines. The line of S is at y = 52. */
export const LINES = [52, 86, 120, 154];
export function drawTop(stock, u, arrow = 0) {
  return (g) => {
    const p = g.createPattern(stock, "repeat"); p.setTransform(new DOMMatrix().scale(0.5 / u)); g.fillStyle = "#f6eedb"; g.fillRect(0, 0, 100, 168); g.fillStyle = p; g.fillRect(0, 0, 100, 168);
    g.font = "700 7px Brygada"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; for (const [i, y] of LINES.entries()) { g.fillText("SABC"[i], 9.5, y + 0.4); if (i || arrow) g.fillRect(17, y - 0.35, 76, 0.7); }
    if (arrow) { const y = LINES[0], e = arrow; g.fillStyle = "#8c1f1b"; g.fillRect(17, y - 1.3 * e, 76, 2.6 * e); g.beginPath(); g.moveTo(17 - 10.5 * e, y); g.lineTo(17 + 2 * e, y - 7 * e); g.lineTo(17 + 2 * e, y + 7 * e); g.fill(); }
  };
}
/** The scrap that comes down at the end, 46 by 22: an S and a piece of its line. */
export function drawScrap(stock, u, next) {
  return (g) => {
    const e = []; for (let i = 0; i <= 15; i++) e.push([1.5 + i * 2.87, 3 + next() * 1.6]); for (let i = 1; i < 6; i++) e.push([44.4 - next() * 2.4, 3 + i * 3]); for (let i = 15; i >= 0; i--) e.push([1.5 + i * 2.87, 19 + next() * 2]); for (let i = 5; i > 0; i--) e.push([1.4 + next() * 2, 3 + i * 3]);
    const p = new Path2D(); e.forEach(([x, y], i) => p[i ? "lineTo" : "moveTo"](x, y)); p.closePath(); g.fillStyle = "#fffdf6"; g.fill(p); g.save(); g.clip(p); g.translate(23, 11.4); g.scale(0.95, 0.86); g.translate(-23, -11.4); g.fillStyle = "#f1e7cd"; g.fill(p); const q = g.createPattern(stock, "repeat"); q.setTransform(new DOMMatrix().scale(0.5 / u)); g.globalAlpha = 0.9; g.fillStyle = q; g.fill(p); g.globalAlpha = 1; g.restore();
    g.strokeStyle = "#8f7a4e"; g.lineWidth = 0.18; g.stroke(p); g.font = "700 8.4px Brygada"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; g.fillText("S", 22.4, 11.8); g.save(); g.clip(p); g.fillRect(29, 10.9, 18, 0.8); g.restore();
  };
}

/** What's left of the sheet: its torn upper edge, 200 by 40, with the next line on it. */
export function drawRest(stock, u, next) {
  return (g) => {
    const p = new Path2D(), q = new Path2D(); let y = 4; p.moveTo(0, 40); q.moveTo(0, 40); for (let x = 0; x <= 200; x += 0.8) { y += (4 - y) * 0.12 + (next() - 0.5) * 1.1; p.lineTo(x, y); q.lineTo(x, y + 1.5 + next() * 0.9 + Math.sin(x * 0.31) * 0.5); } for (const e of [p, q]) { e.lineTo(200, 40); e.closePath(); }
    g.fillStyle = "#fffdf6"; g.fill(p); g.fillStyle = "#f3ead3"; g.fill(q); const t = g.createPattern(stock, "repeat"); t.setTransform(new DOMMatrix().scale(0.7 / u)); g.globalAlpha = 0.9; g.fillStyle = t; g.fill(q); g.globalAlpha = 1; g.strokeStyle = "#a8925f"; g.lineWidth = 0.16; g.stroke(q);
  };
}
// ---------- The long red line ----------
/** A smooth way through points at their times: [t, x, y]. */
export function way(keys, t) {
  let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++; const a = keys[Math.max(0, i - 1)], b = keys[i], c = keys[i + 1], d = keys[Math.min(keys.length - 1, i + 2)], h = c[0] - b[0], q = clamp((t - b[0]) / h);
  return [1, 2].map((n) => { const m0 = ((c[n] - a[n]) / (c[0] - a[0] || 1)) * h, m1 = ((d[n] - b[n]) / (d[0] - b[0] || 1)) * h; return (2 * q ** 3 - 3 * q * q + 1) * b[n] + (q ** 3 - 2 * q * q + q) * m0 + (-2 * q ** 3 + 3 * q * q) * c[n] + (q ** 3 - q * q) * m1; });
}
/** How it hovers in the end, in units around the hero: [x, y, which side shows: 1 red, -1 cream]. First the end that comes last. It goes around the body from below, twice. */
const REST = [[31, 7, -1], [34, 1.5, -1], [40, 0.5, -0.5], [44, 6, 0.3], [43, 16, 0.9], [34, 25, 1], [18, 30, 1], [2, 30.5, 1], [-14, 26.5, 1], [-24, 20, 0.45], [-25.5, 14.5, -0.3], [-19, 11.5, -1], [-4, 13, -1], [12, 12.5, -1], [22, 7.5, -0.4], [23.5, 2, 0.35], [17, -0.5, 1], [5, 2.4, 1], [-6, 2.2, 1], [-17, -2.5, 1], [-30, -6, 0.9], [-40, -14, 0.4], [-42.5, -24, -0.4], [-36, -32, -1], [-27.5, -29.5, -0.8], [-26.5, -22.5, 0.5], [-32, -20, 1]];
/** From which to which of these it lies behind the hero. */
const BEHIND = [9.5, 14.6], FINE = 12;
export function restLine() {
  const keys = REST.map(([x, y], i) => [i, x, y]), out = []; for (let i = 0; i <= (REST.length - 1) * FINE; i++) { const q = i / FINE, j = Math.min(REST.length - 2, Math.floor(q)); out.push([...way(keys, q), lerp(REST[j][2], REST[j + 1][2], ease.soft(q - j)), q > BEHIND[0] && q < BEHIND[1] ? 1 : 0]); }
  return out;
}
export const long = (p) => { let s = 0; const out = [0]; for (let i = 1; i < p.length; i++) { s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); out.push(s); } return out; };

const N = 360, data = new Float32Array((N + 2) * 18);
/** Lays a band through `points` [x, y, side, width, dark]. Gives back how many there are. */
export function weave(film, points) {
  const n = Math.min(points.length, N); let s = 0, tx = 1, ty = 0;
  for (let i = 0; i < n; i++) {
    const p = points[i], a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 1e-3) { tx = (b[0] - a[0]) / l; ty = (b[1] - a[1]) / l; } if (i) s += Math.hypot(p[0] - a[0], p[1] - a[1]);
    const w = p[3], seen = w * Math.max(0.16, Math.abs(p[2])), o = i * 18; for (const [j, m] of [[0, -1], [9, 1]]) data.set([p[0] - ty * seen * 0.5 * m, p[1] + tx * seen * 0.5 * m, 0, s, m, p[2], seen, p[4] ?? 1, 1], o + j);
  }
  film.lay(data, n * 2); return n;
}
