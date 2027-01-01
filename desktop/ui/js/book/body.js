// The book itself, seen from above: a red leather cover, two stacks of pages with gilt edges, and the two open pages that bend into the fold.
// The left stack is as thick as the work that's left, and the right one grows with every finished quest.
import { el } from "../card.js";
import { foil } from "../foil.js";
import { get } from "./paint.js";

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const thick = (n) => clamp(4.5 + Math.sqrt(n) * 1.15, 5, 17);

/** Where everything is, in pixels from the corner of the cover. */
export function measure(W, H, open, finished, s) {
  const pad = Math.round(9 * s), tl = Math.round(thick(open) * s), tr = Math.round(thick(finished) * s), tb = Math.round(9 * s), G = Math.round(W / 2);
  return { W, H, s, pad, tl, tr, tb, G, L: pad + tl, R: W - pad - tr, T: pad, B: H - pad - tb };
}
/** How a page bends: flat at the outside, a low hill near the fold, then down into it. `u` is the distance from the fold. */
const bend = (u, s) => 9 * s * Math.exp(-u / (8 * s)) - 6 * s * Math.exp(-(((u - 56 * s) / (64 * s)) ** 2));
/** The outline of a page, or with `f` up to 1 of the pages under it. */
function leaf(m, side, f = 0) {
  const { G, T, B, tb, s } = m, x1 = side < 0 ? m.L - m.tl * f : m.R + m.tr * f, far = Math.abs(x1 - G), p = new Path2D(), r = 3 * s, n = Math.ceil(far / 5);
  for (let i = 0; i <= n; i++) { const u = Math.min(far - r, (far * i) / n); p.lineTo(G + side * u, T + bend(u, s)); }
  p.lineTo(x1, T + r);
  for (let i = n; i >= 0; i--) { const u = Math.min(far - r, (far * i) / n); p.lineTo(G + side * u, B + bend(u, s) + tb * f * (1 - Math.exp(-u / (46 * s)))); if (i === n) p.lineTo(x1 - side * r, B + tb * f); }
  p.closePath(); return p;
}
const SHEETS = 9;

async function paintBody(canvas, m, k, lines) {
  const vellum = await get("vellum"), { W, H, G, T, B, s, pad } = m, g = canvas.getContext("2d"); canvas.width = W * k; canvas.height = H * k; g.scale(k, k);
  // Cover
  const cover = new Path2D(); cover.roundRect(.5, .5, W - 1, H - 1, 9 * s); const leather = g.createLinearGradient(0, 0, 0, H); leather.addColorStop(0, "#5b1814"); leather.addColorStop(.5, "#4b1210"); leather.addColorStop(1, "#330b0a"); g.fillStyle = leather; g.fill(cover);
  g.strokeStyle = "#8f3a30"; g.lineWidth = 1; g.stroke(cover); g.strokeStyle = "#c0913f"; g.lineWidth = 1.1; const line = new Path2D(); line.roundRect(4 * s, 4 * s, W - 8 * s, H - 8 * s, 6 * s); g.stroke(line);
  g.save(); g.shadowColor = "#000c"; g.shadowBlur = 7 * k * s; g.shadowOffsetY = 2 * k; g.fillStyle = "#7d5a23"; g.fill(leaf(m, -1, 1)); g.fill(leaf(m, 1, 1)); g.restore();
  for (const side of [-1, 1]) {
    // The pages underneath. The gilt edge lies on top of this, so here it's only its shadow side.
    for (let i = SHEETS; i > 0; i--) { g.fillStyle = i % 2 ? "#a87a30" : "#7a5520"; g.fill(leaf(m, side, i / SHEETS)); }
    const page = leaf(m, side), x1 = side < 0 ? m.L : m.R, far = Math.abs(x1 - G); g.save(); g.clip(page);
    g.fillStyle = "#eee4cb"; g.fillRect(0, 0, W, H);
    if (vellum) { const d = 620 * s, x0 = side < 0 ? m.L - 40 * s : G, y0 = side < 0 ? 0 : -260 * s; for (let y = y0; y < H; y += d) for (let x = x0; x < W; x += d) { // every other tile is turned over, so no seam shows
      const fx = Math.round((x - x0) / d) % 2, fy = Math.round((y - y0) / d) % 2; g.save(); g.translate(x + d / 2, y + d / 2); g.scale(fx ? -1 : 1, fy ? -1 : 1); g.drawImage(vellum, -d / 2 - .5, -d / 2 - .5, d + 1, d + 1); g.restore(); } }
    const fold = g.createLinearGradient(G, 0, x1, 0); for (const [u, c] of [[0, "rgb(38 20 8 / .74)"], [7, "rgb(58 34 14 / .46)"], [20, "rgb(84 54 24 / .25)"], [44, "rgb(110 76 38 / .10)"], [74, "rgb(255 250 232 / .16)"], [120, "rgb(255 250 232 / .10)"], [190, "rgb(255 250 232 / 0)"]]) fold.addColorStop(clamp((u * s) / far, 0, 1), c); fold.addColorStop(.965, "rgb(90 60 28 / 0)"); fold.addColorStop(1, "rgb(90 60 28 / .17)"); g.fillStyle = fold; g.fillRect(0, 0, W, H);
    const down = g.createLinearGradient(0, T, 0, B); down.addColorStop(0, "rgb(70 44 18 / .03)"); down.addColorStop(.55, "rgb(70 44 18 / .04)"); down.addColorStop(1, "rgb(70 44 18 / .15)"); g.fillStyle = down; g.fillRect(0, 0, W, H);
    // Ruled by hand before any writing, and ruled a little too far
    g.strokeStyle = "rgb(140 31 27 / .30)"; g.lineWidth = .9; for (const x of lines[side < 0 ? 0 : 1]) { g.beginPath(); g.moveTo(x, T - 8); g.lineTo(x + .8, B + 12); g.stroke(); }
    g.restore(); g.strokeStyle = "rgb(96 66 30 / .55)"; g.lineWidth = .8; g.stroke(page);
  }
  const deep = g.createLinearGradient(G - 5 * s, 0, G + 5 * s, 0); deep.addColorStop(0, "#1a0d0500"); deep.addColorStop(.5, "#1a0d05c8"); deep.addColorStop(1, "#1a0d0500"); g.fillStyle = deep; g.fillRect(G - 5 * s, T + 6 * s, 10 * s, B - T + 4 * s); void pad;
}

/** The gilt edges: three narrow strips of metal, scored with the lines of single pages. */
function strips(m) {
  const { G, T, B, tb, s, W } = m, K = 2, hill = Math.ceil(8 * s);
  return [[m.pad, T, m.tl + 2, B + tb - T], [m.R - 2, T, m.tr + 2, B + tb - T], [m.pad, B - hill, W - 2 * m.pad, tb + hill * 2]].map(([x, y, w, h]) => {
    const plate = document.createElement("canvas"); plate.width = w * K; plate.height = h * K; const g = plate.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, w * K, h * K); g.scale(K, K); g.translate(-x, -y);
    for (const side of [-1, 1]) for (let i = SHEETS; i > 0; i--) { const p = leaf(m, side, i / SHEETS); g.fillStyle = `rgb(255,${i % 2 ? 172 : 96},0)`; g.fill(p); }
    g.fillStyle = g.strokeStyle = "#000"; g.lineWidth = 1; for (const side of [-1, 1]) { g.fill(leaf(m, side)); g.stroke(leaf(m, side)); }
    if (h > w) { g.fillRect(x, B - 1, w, tb + 2); } // the corner belongs to the lower strip
    return { plate, x, y, w, h };
  });
}
/** A strip on the page, lit by the lamp. */
function gilt({ plate, x, y, w, h }) {
  const c = el("canvas", { className: "foil", css: { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` } });
  foil(c, { plate, w, h, seed: x / 7, metal: 3 }).lift = .06; return c;
}

let last = { key: "" };
/** The pictures of one book. The same ones are used again until its size or its thickness changes. */
function made(m, lines) {
  const k = Math.min(2, devicePixelRatio || 1), key = JSON.stringify([m, lines, k]);
  if (last.key !== key) { const canvas = el("canvas", { className: "cover", css: { width: `${m.W}px`, height: `${m.H}px` } }); last = { key, canvas, strips: null, gilt: null, painted: paintBody(canvas, m, k, lines) }; }
  return last;
}
/** Paints the book ahead. */
export const ahead = (m, lines) => made(m, lines).painted;
/** The plates of its gilt edges. */
export const edges = (m, lines) => { const b = made(m, lines); return (b.strips ??= strips(m)).map((s) => s.plate); };
/** The book as elements. */
export function body(m, lines) { edges(m, lines); last.gilt ??= last.strips.map(gilt); return [last.canvas, ...last.gilt]; }
/** Metal that isn't on screen is forgotten by foil.js, so it's made again next time. */
export const shut = () => { last.gilt = null; };
